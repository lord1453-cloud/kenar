import crypto from 'crypto';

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
