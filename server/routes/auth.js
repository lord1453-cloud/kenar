import express from 'express';
import crypto from 'crypto';
import { db } from '../db/database.js';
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

/**
 * Node crypto.scryptSync ile Tuzlu Kriptografik Parola Özeti (N=16384, 64 byte)
 * Format: scrypt$<saltHex>$<derivedHex>
 */
export function hashPasswordScrypt(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

/**
 * Zamanlama saldırılarına karşı güvenli (timingSafeEqual) parola doğrulama
 */
export function verifyPasswordScrypt(password, storedHash) {
  if (!password || !storedHash || typeof storedHash !== 'string') return false;
  if (!storedHash.startsWith('scrypt$')) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3) return false;
  const [, salt, originalHex] = parts;
  if (!salt || !originalHex) return false;

  try {
    const derivedBuf = crypto.scryptSync(String(password), salt, 64);
    const origBuf = Buffer.from(originalHex, 'hex');
    if (derivedBuf.length !== origBuf.length) return false;
    return crypto.timingSafeEqual(derivedBuf, origBuf);
  } catch {
    return false;
  }
}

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

  let isMatch = false;
  if (user.passwordHash && user.passwordHash.startsWith('scrypt$')) {
    isMatch = verifyPasswordScrypt(password, user.passwordHash);
  } else if (user.passwordHash) {
    // Eski tohum (legacy seed) hesapların yalnızca kendi kayıtlı hash/parola eşleşmesiyle otomatik yükseltilmesi
    const legacyB64 = `hash_${Buffer.from(String(password)).toString('base64').slice(0, 16)}`;
    const passBuf = Buffer.from(String(password));
    const storedBuf = Buffer.from(String(user.passwordHash));
    const b64Buf = Buffer.from(legacyB64);

    if (
      (storedBuf.length === b64Buf.length && crypto.timingSafeEqual(storedBuf, b64Buf)) ||
      (storedBuf.length === passBuf.length && crypto.timingSafeEqual(storedBuf, passBuf))
    ) {
      isMatch = true;
      const upgraded = hashPasswordScrypt(password);
      db.update('users', u => u.id === user.id, u => ({ ...u, passwordHash: upgraded }));
    }
  }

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

// Yeni Okur Kaydı (18+ kontrolü & Kapalı Beta Davet Kodu Doğrulaması)
router.post('/register', authLimiter, (req, res) => {
  const { firstName, lastName, age, email, password, inviteCode } = req.body || {};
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

  const username = `${cleanFirst.toLowerCase().replace(/[^a-z0-9]/g, '')}${crypto.randomInt(100, 999)}`;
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
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&h=200&q=80',
    bio: 'Kitap Kulübü yeni okuru.',
    joinedDate: new Date().toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }),
    readingGoal: 20,
    streak: 0,
    totalReadingSeconds: 0,
    todayReadingSeconds: 0,
    todayGoalMinutes: 30,
    favoriteBookId: null,
    favoriteGenre: 'Roman',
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
