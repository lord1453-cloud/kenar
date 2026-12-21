/**
 * Kenar — Temel Güvenlik İlkeleri & Kriptografi Servisi (Web Crypto API)
 * - AES-256-GCM kimlik doğrulamalı şifreleme (Authenticated Encryption)
 * - PBKDF2-HMAC-SHA256 (100.000 iterasyon) parola özetleme & anahtar türetme
 * - XSS, HTML Injection ve Tehlikeli URL (javascript:/data:) engelleme
 * - Hassas kullanıcı verisi maskeleme & CSPRNG rastgele üretim
 */

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

function getCrypto() {
  if (typeof globalThis !== 'undefined' && globalThis.crypto) {
    return globalThis.crypto;
  }
  return null;
}

function toHex(uint8) {
  return Array.from(uint8)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

function fromHex(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function toBase64(uint8) {
  let binary = '';
  for (let i = 0; i < uint8.length; i++) {
    binary += String.fromCharCode(uint8[i]);
  }
  return btoa(binary);
}

function fromBase64(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Sabit zamanlı string karşılaştırması (Timing Attack koruması)
 */
export function constantTimeEqual(a = '', b = '') {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * CSPRNG güvenli rastgele tanımlayıcı / davet kodu üretici
 */
export function generateSecureId(prefix = 'id', byteLength = 8) {
  const c = getCrypto();
  if (c?.getRandomValues) {
    const arr = new Uint8Array(byteLength);
    c.getRandomValues(arr);
    return `${prefix}-${toHex(arr)}`;
  }
  return `${prefix}-${Date.now()}`;
}

/**
 * PBKDF2-HMAC-SHA256 ile Tuzlu Parola Özetleme (100.000 iterasyon)
 * Format: pbkdf2_sha256$100000$<saltHex>$<hashHex>
 */
export async function hashPasswordPBKDF2(password, existingSaltHex = null) {
  const c = getCrypto();
  if (!c?.subtle) {
    throw new Error('Web Crypto API desteklenmiyor.');
  }

  const salt = existingSaltHex
    ? fromHex(existingSaltHex)
    : c.getRandomValues(new Uint8Array(16));

  const keyMaterial = await c.subtle.importKey(
    'raw',
    textEncoder.encode(String(password)),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );

  const derivedBits = await c.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    256
  );

  const hashHex = toHex(new Uint8Array(derivedBits));
  return `pbkdf2_sha256$100000$${toHex(salt)}$${hashHex}`;
}

/**
 * PBKDF2 Parola Doğrulama
 */
export async function verifyPasswordPBKDF2(password, storedHash) {
  if (!password || !storedHash || typeof storedHash !== 'string') return false;
  if (!storedHash.startsWith('pbkdf2_sha256$')) return false;

  const parts = storedHash.split('$');
  if (parts.length !== 4) return false;
  const [, iterStr, saltHex] = parts;
  if (iterStr !== '100000' || !saltHex) return false;

  try {
    const computed = await hashPasswordPBKDF2(password, saltHex);
    return constantTimeEqual(computed, storedHash);
  } catch {
    return false;
  }
}

/**
 * Parola Gücü Ölçer (Temel Güvenlik Politikası)
 */
export function evaluatePasswordStrength(password = '') {
  const rules = {
    minLength: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasDigit: /[0-9]/.test(password),
    hasSymbol: /[^A-Za-z0-9]/.test(password)
  };
  const score = Object.values(rules).filter(Boolean).length;
  const label = score <= 2 ? 'Zayıf' : score === 3 ? 'Orta' : score === 4 ? 'Güçlü' : 'Çok Güçlü';
  return { score, label, rules, isAcceptable: password.length >= 6 && score >= 2 };
}

/**
 * AES-256-GCM Kimlik Doğrulamalı Şifreleme
 * Çıktı: kenar_aes256gcm$v1$<saltB64>$<ivB64>$<cipherB64>
 */
export async function encryptAESGCM(plaintext, passphrase) {
  const c = getCrypto();
  if (!c?.subtle) {
    throw new Error('AES-256-GCM için Web Crypto API gerekli.');
  }
  if (!passphrase || passphrase.length < 4) {
    throw new Error('Şifreleme anahtarı en az 4 karakter olmalıdır.');
  }

  const salt = c.getRandomValues(new Uint8Array(16));
  const iv = c.getRandomValues(new Uint8Array(12));

  const baseKey = await c.subtle.importKey(
    'raw',
    textEncoder.encode(passphrase),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  const aesKey = await c.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt']
  );

  const encrypted = await c.subtle.encrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    textEncoder.encode(String(plaintext))
  );

  return `kenar_aes256gcm$v1$${toBase64(salt)}$${toBase64(iv)}$${toBase64(new Uint8Array(encrypted))}`;
}

/**
 * AES-256-GCM Şifre Çözme (Yanlış anahtar veya kurcalanmış veride hata fırlatır)
 */
export async function decryptAESGCM(payload, passphrase) {
  const c = getCrypto();
  if (!c?.subtle) {
    throw new Error('AES-256-GCM için Web Crypto API gerekli.');
  }
  if (!payload || typeof payload !== 'string' || !payload.startsWith('kenar_aes256gcm$v1$')) {
    throw new Error('Geçersiz şifreli veri formatı.');
  }

  const parts = payload.split('$');
  if (parts.length !== 5) {
    throw new Error('Bozulmuş şifreli paket.');
  }

  const salt = fromBase64(parts[2]);
  const iv = fromBase64(parts[3]);
  const ciphertext = fromBase64(parts[4]);

  const baseKey = await c.subtle.importKey(
    'raw',
    textEncoder.encode(passphrase),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  const aesKey = await c.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );

  const decrypted = await c.subtle.decrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    ciphertext
  );

  return textDecoder.decode(decrypted);
}

/**
 * Cihaz Bazlı Yerel Kasa Anahtarı (API anahtarı gibi yerel sırları şifrelemek için)
 */
function getLocalDeviceSecret() {
  if (typeof localStorage === 'undefined') return 'kenar-ephemeral-device-key';
  const KEY_NAME = 'kenar_device_vault_seed';
  let seed = localStorage.getItem(KEY_NAME);
  if (!seed) {
    seed = generateSecureId('kdv', 16);
    localStorage.setItem(KEY_NAME, seed);
  }
  return seed;
}

export async function saveEncryptedLocalSecret(storageKey, secretValue) {
  if (typeof localStorage === 'undefined') return;
  if (!secretValue || !secretValue.trim()) {
    localStorage.removeItem(storageKey);
    return;
  }
  const encrypted = await encryptAESGCM(secretValue.trim(), getLocalDeviceSecret());
  localStorage.setItem(storageKey, encrypted);
}

export async function loadEncryptedLocalSecret(storageKey) {
  if (typeof localStorage === 'undefined') return '';
  const raw = localStorage.getItem(storageKey);
  if (!raw) return '';
  if (!raw.startsWith('kenar_aes256gcm$v1$')) {
    // Eski düz metin değer varsa okuyup otomatik şifreli formata yükselt
    await saveEncryptedLocalSecret(storageKey, raw);
    return raw;
  }
  try {
    return await decryptAESGCM(raw, getLocalDeviceSecret());
  } catch {
    return '';
  }
}

/**
 * XSS & HTML Injection Girdi Temizleyici (DOM'a yazmadan önce)
 */
export function sanitizeText(input, maxLength = 2000) {
  if (typeof input !== 'string') return '';
  return input
    .replace(/\u0000/g, '')
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .replace(/[<>]/g, ch => (ch === '<' ? '‹' : '›'))
    .trim()
    .slice(0, maxLength);
}

/**
 * Güvenli URL Doğrulayıcı (javascript:, vbscript:, data:text/html engeller)
 */
export function sanitizeSafeUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('./') || trimmed.startsWith('/covers/')) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) return trimmed;
  return '';
}

/**
 * Kullanıcı objesinden hassas alanları temizleme (Least Privilege / Veri Minimizasyonu)
 */
export function sanitizeUserPublic(user) {
  if (!user || typeof user !== 'object') return user;
  const { passwordHash: _ph, ...safeUser } = user;
  return safeUser;
}
