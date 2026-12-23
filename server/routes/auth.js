import express from 'express';
import crypto from 'crypto';
import { db } from '../db/database.js';
import { hashPasswordScrypt, verifyPasswordScrypt } from '../utils/password.js';
import {
  generateSessionToken,
  requireAuth,
  requireFounder,
  createRateLimiter,
  sanitizeInput
} from '../middleware/authAndPlatform.js';

const router = express.Router();

// Giriş ve kayıt işlemleri için Brute-force koruması (15 dakikada en fazla 25 istek)
const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: 'Güvenlik uyarısı: Çok fazla deneme yapıldı. Lütfen 15 dakika sonra tekrar deneyiniz.'
});

// Hesap bazlı başarısız giriş kilit takipçisi (5 hatalı deneme -> 5 dk bekleme)
const failedLoginTracker = new Map();

// E-posta OTP doğrulama deposu (10 dk geçerlilik, 5 deneme, 45 sn cooldown)
const emailOtpStore = new Map();
const OTP_COOLDOWN_MS = 45 * 1000;
const OTP_EXPIRY_MS = 10 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;

async function deliverOtpEmail({ email, fullName, code }) {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const resendFrom = process.env.RESEND_FROM_EMAIL?.trim() || 'Kenar <onboarding@resend.dev>';
  if (resendKey) {
    try {
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${resendKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: resendFrom,
          to: [email],
          subject: `Kenar E-posta Doğrulama Kodunuz: ${code}`,
          html: `<div style="font-family:sans-serif;padding:20px;color:#111"><h2>Kenar'a Hoş Geldiniz${fullName ? `, ${sanitizeInput(fullName, 60)}` : ''}</h2><p>Hesabınızı doğrulamak için 6 haneli kodunuz:</p><p style="font-size:28px;font-weight:800;letter-spacing:6px;background:#f4f4f5;display:inline-block;padding:12px 20px;border-radius:10px">${code}</p><p style="color:#666;font-size:13px">Bu kod 10 dakika boyunca geçerlidir.</p></div>`
        })
      });
      if (resp.ok) return { delivered: true, provider: 'resend' };
    } catch {
      // fall through
    }
  }

  const ejService = process.env.EMAILJS_SERVICE_ID?.trim();
  const ejTemplate = process.env.EMAILJS_TEMPLATE_ID?.trim();
  const ejPublic = process.env.EMAILJS_PUBLIC_KEY?.trim();
  const ejPrivate = process.env.EMAILJS_PRIVATE_KEY?.trim();
  if (ejService && ejTemplate && ejPublic) {
    try {
      const payload = {
        service_id: ejService,
        template_id: ejTemplate,
        user_id: ejPublic,
        template_params: {
          to_email: email,
          email,
          to_name: sanitizeInput(fullName || 'Okur', 60),
          verification_code: code,
          passcode: code,
          code,
          app_name: 'Kenar'
        }
      };
      if (ejPrivate) payload.accessToken = ejPrivate;
      const resp = await fetch('https://api.emailjs.com/api/v1/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (resp.ok) return { delivered: true, provider: 'emailjs' };
    } catch {
      // fall through
    }
  }

  return { delivered: false, provider: 'local-preview' };
}

function isAccountLocked(email) {
  const entry = failedLoginTracker.get(email);
  if (!entry) return false;
  if (entry.lockedUntil && Date.now() < entry.lockedUntil) return true;
  if (entry.lockedUntil && Date.now() >= entry.lockedUntil) {
    failedLoginTracker.delete(email);
  }
  return false;
}

function recordLoginFailure(email) {
  const entry = failedLoginTracker.get(email) || { count: 0, lockedUntil: 0 };
  const nextCount = entry.count + 1;
  failedLoginTracker.set(email, {
    count: nextCount,
    lockedUntil: nextCount >= 5 ? Date.now() + 5 * 60 * 1000 : 0
  });
}

function clearLoginFailures(email) {
  failedLoginTracker.delete(email);
}

// Parola özeti yardımcıları ../utils/password.js modülünden alınır.

function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash: _ph, ...safeUser } = user;
  return safeUser;
}

// Giriş Yap (Web, iOS ve Android için ortak)
router.post('/login', authLimiter, (req, res) => {
  const { email, password } = req.body || {};
  const platform = req.clientPlatform;

  if (!email || !password) {
    return res.status(400).json({ error: 'E-posta ve şifre zorunludur.' });
  }

  const cleanEmail = sanitizeInput(email, 160).toLowerCase().trim();
  if (isAccountLocked(cleanEmail)) {
    return res.status(429).json({
      error: 'Çok fazla hatalı giriş denemesi. Güvenlik nedeniyle hesabınız geçici olarak kilitlendi.'
    });
  }

  const users = db.get('users');
  const user = users.find(u => u.email.toLowerCase() === cleanEmail);

  if (!user) {
    recordLoginFailure(cleanEmail);
    return res.status(401).json({ error: 'E-posta adresi veya şifre hatalı.' });
  }

  // Yalnızca gerçek Scrypt tuzlu parola özeti doğrulanır (eski düz metin/demo geçişi tamamen kapalı)
  const isMatch = Boolean(user.passwordHash && user.passwordHash.startsWith('scrypt$') && verifyPasswordScrypt(password, user.passwordHash));

  if (!isMatch) {
    recordLoginFailure(cleanEmail);
    return res.status(401).json({ error: 'E-posta adresi veya şifre hatalı.' });
  }

  if (user.status === 'suspended') {
    return res.status(403).json({ error: 'Hesabınız yönetici tarafından askıya alınmıştır.' });
  }

  clearLoginFailures(cleanEmail);

  db.update('users', u => u.id === user.id, u => ({
    ...u,
    lastPlatform: platform,
    lastLoginAt: new Date().toISOString()
  }));

  const token = generateSessionToken(user.id, user.role);

  const beta = db.getBetaSettings();
  const testers = db.get('betaTesters');
  const isBetaTester =
    user.role === 'founder' ||
    user.role === 'admin' ||
    user.email === beta.designatedTesterEmail ||
    testers.some(t => t.email.toLowerCase() === user.email.toLowerCase() && t.status === 'active');

  return res.json({
    success: true,
    token,
    user: {
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
      isStarUser: user.isStarUser,
      roomCredit: user.roomCredit,
      isBetaTester,
      lastPlatform: platform
    },
    platform,
    environment: beta.environment,
    appVersion: beta.appVersion
  });
});

// E-posta Doğrulama Kodu Gönder (Resend / EmailJS veya dürüst local-preview)
router.post('/send-verification', authLimiter, async (req, res) => {
  const { email, fullName } = req.body || {};
  const cleanEmail = sanitizeInput(email || '', 160).toLowerCase().trim();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ ok: false, error: 'Lütfen geçerli bir e-posta adresi girin.' });
  }

  const now = Date.now();
  const prev = emailOtpStore.get(cleanEmail);
  if (prev && now - prev.lastSentAt < OTP_COOLDOWN_MS) {
    const waitSec = Math.ceil((OTP_COOLDOWN_MS - (now - prev.lastSentAt)) / 1000);
    return res.status(429).json({
      ok: false,
      retryAfterSeconds: waitSec,
      error: `Yeni kod istemeden önce lütfen ${waitSec} saniye bekleyin.`
    });
  }

  const code = String(crypto.randomInt(100000, 1000000));
  const hash = hashPasswordScrypt(`${cleanEmail}:${code}`);
  emailOtpStore.set(cleanEmail, {
    hash,
    expiresAt: now + OTP_EXPIRY_MS,
    attemptsLeft: OTP_MAX_ATTEMPTS,
    lastSentAt: now
  });

  const delivery = await deliverOtpEmail({ email: cleanEmail, fullName: fullName || '', code });

  return res.json({
    ok: true,
    deliveredViaEmail: delivery.delivered,
    channel: delivery.provider,
    previewCode: delivery.delivered ? undefined : code,
    expiresInSeconds: 600,
    retryAfterSeconds: 45,
    notice: delivery.delivered
      ? `${cleanEmail} adresine 6 haneli doğrulama kodu gönderildi.`
      : 'Sunucuda Resend / EmailJS yapılandırılmadığı için gerçek e-posta gönderilemedi. Kod sanal gelen kutusunda gösterilmektedir.'
  });
});

// E-posta Doğrulama Kodunu Onayla
router.post('/verify-email', authLimiter, (req, res) => {
  const { email, code } = req.body || {};
  const cleanEmail = sanitizeInput(email || '', 160).toLowerCase().trim();
  const cleanCode = String(code || '').replace(/\D/g, '').trim();

  if (!cleanEmail || cleanCode.length !== 6) {
    return res.status(400).json({ ok: false, error: 'Geçerli bir e-posta ve 6 haneli kod girin.' });
  }

  const entry = emailOtpStore.get(cleanEmail);
  if (!entry) {
    return res.status(400).json({ ok: false, error: 'Aktif doğrulama kodu bulunamadı.' });
  }
  if (Date.now() > entry.expiresAt) {
    emailOtpStore.delete(cleanEmail);
    return res.status(400).json({ ok: false, error: 'Doğrulama kodunun süresi doldu.' });
  }
  if (entry.attemptsLeft <= 0) {
    emailOtpStore.delete(cleanEmail);
    return res.status(429).json({ ok: false, error: 'Çok fazla hatalı deneme yapıldı.' });
  }

  const matched = verifyPasswordScrypt(`${cleanEmail}:${cleanCode}`, entry.hash);
  if (!matched) {
    entry.attemptsLeft -= 1;
    if (entry.attemptsLeft <= 0) {
      emailOtpStore.delete(cleanEmail);
      return res.status(400).json({ ok: false, error: 'Çok fazla hatalı deneme. Yeni kod isteyin.' });
    }
    emailOtpStore.set(cleanEmail, entry);
    return res.status(400).json({
      ok: false,
      remainingAttempts: entry.attemptsLeft,
      error: `Doğrulama kodu hatalı. Kalan deneme hakkı: ${entry.attemptsLeft}`
    });
  }

  emailOtpStore.delete(cleanEmail);
  return res.json({ ok: true, verifiedAt: new Date().toISOString() });
});

// Yeni Okur Kaydı (18+ kontrolü & Kapalı Beta Davet Kodu Doğrulaması)
router.post('/register', authLimiter, (req, res) => {
  const { firstName, lastName, username: requestedUsername, age, email, password, inviteCode, favoriteGenre, readingGoal, bio } = req.body || {};
  const platform = req.clientPlatform;

  if (!firstName || !lastName || !age || !email || !password) {
    return res.status(400).json({ error: 'Tüm alanların doldurulması zorunludur.' });
  }

  if (String(password).length < 6) {
    return res.status(400).json({ error: 'Parola güvenliği için en az 6 karakter gereklidir.' });
  }

  const numericAge = parseInt(age, 10);
  if (isNaN(numericAge) || numericAge < 18) {
    return res.status(400).json({ error: 'Platform kuralları gereği yalnızca 18 yaş ve üzeri okurlar kayıt olabilir.' });
  }

  const beta = db.getBetaSettings();
  if (beta.restrictedMode) {
    if (!inviteCode) {
      return res.status(403).json({ error: 'Kapalı Beta sürecinde kayıt olabilmek için geçerli bir Beta Davet Kodu gereklidir.' });
    }
    const cleanCode = String(inviteCode).trim().toUpperCase();
    if (!beta.activeInviteCodes.includes(cleanCode)) {
      return res.status(403).json({ error: 'Girdiğiniz Beta Davet Kodu geçersiz veya süresi dolmuş.' });
    }
  }

  const cleanEmail = sanitizeInput(email, 160).toLowerCase().trim();
  const cleanFirst = sanitizeInput(firstName, 40);
  const cleanLast = sanitizeInput(lastName, 40);

  const users = db.get('users');
  const existing = users.find(u => u.email.toLowerCase() === cleanEmail);
  if (existing) {
    return res.status(400).json({ error: 'Bu e-posta adresi ile zaten kayıtlı bir hesap var.' });
  }

  let username = '';
  if (requestedUsername && String(requestedUsername).trim()) {
    const cleanRequested = sanitizeInput(requestedUsername, 30).toLowerCase().trim();
    if (!/^[a-z0-9_.]{3,24}$/.test(cleanRequested)) {
      return res.status(400).json({ error: 'Kullanıcı adı 3–24 karakter olmalı ve yalnızca küçük harf, rakam, nokta veya alt çizgi içermelidir.' });
    }
    if (users.some(u => (u.username || '').toLowerCase() === cleanRequested)) {
      return res.status(400).json({ error: 'Bu kullanıcı adı zaten alınmış.' });
    }
    username = cleanRequested;
  } else {
    username = `${cleanFirst.toLowerCase().replace(/[^a-z0-9]/g, '')}${crypto.randomInt(100, 999)}`;
  }

  const cleanBio = sanitizeInput(bio || '', 180);
  const cleanGenre = sanitizeInput(favoriteGenre || 'Roman', 40) || 'Roman';
  const cleanGoal = Math.min(365, Math.max(1, parseInt(readingGoal, 10) || 24));

  const newUser = {
    id: `user-${crypto.randomBytes(6).toString('hex')}`,
    username,
    firstName: cleanFirst,
    lastName: cleanLast,
    fullName: `${cleanFirst} ${cleanLast}`,
    age: numericAge,
    email: cleanEmail,
    passwordHash: hashPasswordScrypt(password),
    role: 'user',
    isStarUser: false,
    roomCredit: 0,
    status: 'active',
    avatar: '',
    bio: cleanBio,
    motto: '',
    joinedDate: new Date().toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }),
    readingGoal: cleanGoal,
    streak: 0,
    totalReadingSeconds: 0,
    todayReadingSeconds: 0,
    todayGoalMinutes: 30,
    favoriteBookId: null,
    favoriteGenre: cleanGenre,
    profileTheme: 'dark',
    privacySettings: {
      isPublic: true,
      showReadingTime: true,
      showBooks: true,
      showActivityStatus: true
    },
    weeklyStreak: [
      { day: 'Pzt', name: 'Pazartesi', completed: false, minutes: 0 },
      { day: 'Sal', name: 'Salı', completed: false, minutes: 0 },
      { day: 'Çar', name: 'Çarşamba', completed: false, minutes: 0 },
      { day: 'Per', name: 'Perşembe', completed: false, minutes: 0 },
      { day: 'Cum', name: 'Cuma', completed: false, minutes: 0 },
      { day: 'Cmt', name: 'Cumartesi', completed: false, minutes: 0 },
      { day: 'Paz', name: 'Pazar', completed: false, minutes: 0 }
    ],
    friends: [],
    followers: [],
    following: [],
    registeredPlatform: platform,
    lastPlatform: platform,
    createdAt: new Date().toISOString()
  };

  db.insert('users', newUser);

  const testers = db.get('betaTesters');
  if (!testers.some(t => t.email.toLowerCase() === newUser.email)) {
    db.insert('betaTesters', {
      id: `bt-${crypto.randomBytes(5).toString('hex')}`,
      email: newUser.email,
      name: newUser.fullName,
      device: platform,
      status: 'active',
      invitedAt: new Date().toISOString(),
      inviteCode: (inviteCode || 'BETA-KITAP-2026').trim().toUpperCase(),
      platform
    });
  }

  const token = generateSessionToken(newUser.id, newUser.role);

  return res.json({
    success: true,
    token,
    user: sanitizeUser(newUser),
    message: 'Kapalı Beta kaydınız başarıyla oluşturuldu! Hoş geldiniz.'
  });
});

// Oturumdaki kullanıcıyı al (passwordHash kesinlikle maskelenir)
router.get('/me', requireAuth, (req, res) => {
  const beta = db.getBetaSettings();
  const testers = db.get('betaTesters');
  const isBetaTester =
    req.user.role === 'founder' ||
    req.user.role === 'admin' ||
    req.user.email === beta.designatedTesterEmail ||
    testers.some(t => t.email.toLowerCase() === req.user.email.toLowerCase() && t.status === 'active');

  return res.json({
    user: {
      ...sanitizeUser(req.user),
      isBetaTester
    },
    platform: req.clientPlatform
  });
});

// Tüm kullanıcılar (hassas alanlar maskeli)
router.get('/users', requireAuth, (req, res) => {
  const users = db.get('users').map(u => ({
    id: u.id,
    username: u.username,
    fullName: u.fullName,
    role: u.role,
    avatar: u.avatar,
    bio: u.bio,
    isStarUser: u.isStarUser,
    favoriteGenre: u.favoriteGenre,
    readingGoal: u.readingGoal,
    joinedDate: u.joinedDate
  }));
  res.json(users);
});

// Kurucu Hesabı Bilgilerini Güncelle — Yalnızca Giriş Yapmış Kurucu (Founder)
router.patch('/founder-profile', requireAuth, requireFounder, (req, res) => {
  const { fullName, email, password } = req.body || {};
  const founder = req.user;

  const updates = {};
  if (fullName && fullName.trim()) {
    const cleanName = sanitizeInput(fullName, 80);
    updates.fullName = cleanName;
    updates.firstName = cleanName.split(' ')[0];
    updates.lastName = cleanName.split(' ').slice(1).join(' ') || 'Kurucu';
  }
  if (email && email.trim()) {
    const cleanEmail = sanitizeInput(email, 160).toLowerCase().trim();
    if (!cleanEmail.includes('@')) {
      return res.status(400).json({ error: 'Geçersiz e-posta formatı.' });
    }
    updates.email = cleanEmail;
  }
  if (password && password.trim()) {
    if (password.trim().length < 6) {
      return res.status(400).json({ error: 'Şifre güvenliği için en az 6 karakter gereklidir.' });
    }
    updates.passwordHash = hashPasswordScrypt(password.trim());
  }

  const updated = db.update('users', u => u.id === founder.id, u => ({
    ...u,
    ...updates,
    updatedAt: new Date().toISOString()
  }));

  res.json({
    success: true,
    message: 'Kurucu hesabı bilgileri başarıyla güncellendi.',
    user: {
      id: updated.id,
      fullName: updated.fullName,
      email: updated.email,
      role: updated.role,
      avatar: updated.avatar
    }
  });
});

export default router;
