import { getRuntimeApiBase } from './api.js';
import { hashPasswordPBKDF2, verifyPasswordPBKDF2, sanitizeText } from './securityService.js';

const EMAILJS_CONFIG_STORAGE_KEY = 'kenar_emailjs_config_v1';
const RESEND_COOLDOWN_MS = 45 * 1000;
const CODE_EXPIRY_MS = 10 * 60 * 1000;
const MAX_VERIFY_ATTEMPTS = 5;

const pendingVerifications = new Map();

const hasLocalStorage = () => typeof localStorage !== 'undefined';

const getEnvValue = (key) => {
  if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env[key]) {
    return String(import.meta.env[key]).trim();
  }
  return '';
};

const normalizeEmail = (email = '') => sanitizeText(String(email || ''), 160).toLowerCase().trim();

const generateSixDigitCode = () => {
  const arr = new Uint32Array(1);
  // Rejection sampling to avoid modulo bias
  const limit = 4294000000;
  let value = limit;
  while (value >= limit) {
    globalThis.crypto.getRandomValues(arr);
    value = arr[0];
  }
  return String(100000 + (value % 900000));
};

export const getEmailServiceConfig = () => {
  let saved = {};
  if (hasLocalStorage()) {
    try {
      saved = JSON.parse(localStorage.getItem(EMAILJS_CONFIG_STORAGE_KEY) || '{}') || {};
    } catch {
      saved = {};
    }
  }

  const serviceId = getEnvValue('VITE_EMAILJS_SERVICE_ID') || String(saved.serviceId || '').trim();
  const templateId = getEnvValue('VITE_EMAILJS_TEMPLATE_ID') || String(saved.templateId || '').trim();
  const publicKey = getEnvValue('VITE_EMAILJS_PUBLIC_KEY') || String(saved.publicKey || '').trim();

  return {
    serviceId,
    templateId,
    publicKey,
    configured: Boolean(serviceId && templateId && publicKey)
  };
};

export const saveEmailServiceConfig = ({ serviceId = '', templateId = '', publicKey = '' } = {}) => {
  const clean = {
    serviceId: String(serviceId || '').trim(),
    templateId: String(templateId || '').trim(),
    publicKey: String(publicKey || '').trim()
  };

  if (hasLocalStorage()) {
    if (clean.serviceId || clean.templateId || clean.publicKey) {
      localStorage.setItem(EMAILJS_CONFIG_STORAGE_KEY, JSON.stringify(clean));
    } else {
      localStorage.removeItem(EMAILJS_CONFIG_STORAGE_KEY);
    }
  }

  return getEmailServiceConfig();
};

const sendViaEmailJS = async ({ config, email, fullName, code }) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch('https://api.emailjs.com/api/v1/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        service_id: config.serviceId,
        template_id: config.templateId,
        user_id: config.publicKey,
        template_params: {
          to_email: email,
          email,
          to_name: fullName || 'Okur',
          verification_code: code,
          passcode: code,
          code,
          app_name: 'Kenar',
          expires_minutes: 10
        }
      })
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return { ok: false, error: errText || `HTTP ${res.status}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err?.message || 'Ağ hatası' };
  } finally {
    clearTimeout(timer);
  }
};

export const requestEmailVerification = async ({ email, fullName = '', force = false } = {}) => {
  const normalizedEmail = normalizeEmail(email);
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!normalizedEmail || !emailRegex.test(normalizedEmail)) {
    return { ok: false, error: 'Lütfen geçerli bir e-posta adresi girin.' };
  }

  const now = Date.now();
  const existing = pendingVerifications.get(normalizedEmail);
  if (!force && existing && now - existing.lastSentAt < RESEND_COOLDOWN_MS) {
    const waitSec = Math.ceil((RESEND_COOLDOWN_MS - (now - existing.lastSentAt)) / 1000);
    return {
      ok: false,
      retryAfterSeconds: waitSec,
      error: `Yeni doğrulama kodu istemeden önce lütfen ${waitSec} saniye bekleyin.`
    };
  }

  // 1. Backend varsa sunucudan gönder
  const apiBase = getRuntimeApiBase();
  if (apiBase) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(`${apiBase}/auth/send-verification`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-client-platform': 'web'
        },
        signal: controller.signal,
        body: JSON.stringify({ email: normalizedEmail, fullName: sanitizeText(fullName, 80) })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        pendingVerifications.set(normalizedEmail, {
          hash: null,
          expiresAt: now + CODE_EXPIRY_MS,
          attemptsLeft: MAX_VERIFY_ATTEMPTS,
          lastSentAt: now,
          channel: 'server'
        });
        return {
          ok: true,
          deliveredViaEmail: Boolean(data.deliveredViaEmail),
          channel: 'server',
          previewCode: data.deliveredViaEmail ? undefined : data.previewCode,
          expiresInSeconds: data.expiresInSeconds || 600,
          retryAfterSeconds: 45,
          notice:
            data.notice ||
            (data.deliveredViaEmail
              ? `${normalizedEmail} adresine 6 haneli doğrulama kodu gönderildi.`
              : 'Sunucuda e-posta sağlayıcısı yapılandırılmadığı için kod sanal gelen kutusunda gösterilmektedir.')
        };
      }
      if (res.status === 429 && data.error) {
        return { ok: false, error: data.error, retryAfterSeconds: data.retryAfterSeconds || 45 };
      }
    } catch {
      // Backend çevrimdışıysa istemci EmailJS / local-preview akışına geç
    } finally {
      clearTimeout(timer);
    }
  }

  // 2. CSPRNG 6 haneli doğrulama kodu üret & PBKDF2 ile özetle
  const code = generateSixDigitCode();
  const hash = await hashPasswordPBKDF2(`${normalizedEmail}:${code}`);
  const config = getEmailServiceConfig();

  // 3. EmailJS yapılandırılmışsa gerçek e-posta gönder
  let deliveredViaEmail = false;
  let channel = 'local-preview';
  let notice =
    'Canlı e-posta servisi (EmailJS / SMTP) yapılandırılmadığı için gerçek e-posta gönderilemedi. Doğrulama için kod aşağıda sanal gelen kutusunda gösterilmektedir.';

  if (config.configured) {
    const emailRes = await sendViaEmailJS({
      config,
      email: normalizedEmail,
      fullName: sanitizeText(fullName, 80),
      code
    });
    if (emailRes.ok) {
      deliveredViaEmail = true;
      channel = 'emailjs';
      notice = `${normalizedEmail} adresine 6 haneli doğrulama kodu gönderildi. Lütfen gelen kutunuzu (ve spam klasörünü) kontrol edin.`;
    } else {
      notice = `EmailJS gönderimi başarısız oldu (${emailRes.error}). Kaydınızı tamamlayabilmeniz için kod geçici olarak sanal gelen kutusunda gösterilmektedir.`;
    }
  }

  pendingVerifications.set(normalizedEmail, {
    hash,
    expiresAt: now + CODE_EXPIRY_MS,
    attemptsLeft: MAX_VERIFY_ATTEMPTS,
    lastSentAt: now,
    channel
  });

  return {
    ok: true,
    deliveredViaEmail,
    channel,
    previewCode: deliveredViaEmail ? undefined : code,
    expiresInSeconds: 600,
    retryAfterSeconds: 45,
    notice
  };
};

export const verifyEmailCode = async ({ email, code } = {}) => {
  const normalizedEmail = normalizeEmail(email);
  const cleanCode = String(code || '').replace(/\D/g, '').trim();

  if (!normalizedEmail || !cleanCode || cleanCode.length !== 6) {
    return { ok: false, error: 'Lütfen 6 haneli sayısal doğrulama kodunu girin.' };
  }

  const entry = pendingVerifications.get(normalizedEmail);
  if (!entry) {
    return { ok: false, error: 'Aktif doğrulama kodu bulunamadı. Lütfen yeni kod talep edin.' };
  }

  if (Date.now() > entry.expiresAt) {
    pendingVerifications.delete(normalizedEmail);
    return { ok: false, error: 'Doğrulama kodunun süresi doldu. Lütfen yeni kod gönderin.' };
  }

  if (entry.attemptsLeft <= 0) {
    pendingVerifications.delete(normalizedEmail);
    return { ok: false, error: 'Çok fazla hatalı deneme yapıldı. Lütfen yeni kod gönderin.' };
  }

  if (entry.channel === 'server') {
    const apiBase = getRuntimeApiBase();
    if (apiBase) {
      try {
        const res = await fetch(`${apiBase}/auth/verify-email`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-client-platform': 'web'
          },
          body: JSON.stringify({ email: normalizedEmail, code: cleanCode })
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok) {
          pendingVerifications.delete(normalizedEmail);
          return { ok: true, verifiedAt: data.verifiedAt || new Date().toISOString() };
        }
        return { ok: false, error: data.error || 'Doğrulama kodu hatalı.' };
      } catch {
        return { ok: false, error: 'Doğrulama sunucusuna ulaşılamadı.' };
      }
    }
  }

  const matched = await verifyPasswordPBKDF2(`${normalizedEmail}:${cleanCode}`, entry.hash);
  if (!matched) {
    entry.attemptsLeft -= 1;
    if (entry.attemptsLeft <= 0) {
      pendingVerifications.delete(normalizedEmail);
      return { ok: false, error: 'Çok fazla hatalı deneme yapıldı. Lütfen yeni doğrulama kodu isteyin.' };
    }
    pendingVerifications.set(normalizedEmail, entry);
    return {
      ok: false,
      remainingAttempts: entry.attemptsLeft,
      error: `Doğrulama kodu hatalı. Kalan deneme hakkı: ${entry.attemptsLeft}`
    };
  }

  pendingVerifications.delete(normalizedEmail);
  return { ok: true, verifiedAt: new Date().toISOString() };
};

export const clearEmailVerification = (email = '') => {
  pendingVerifications.delete(normalizeEmail(email));
};
