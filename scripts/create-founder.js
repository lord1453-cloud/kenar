#!/usr/bin/env node
/**
 * Kenar — Kurucu (Founder) Hesabı Güvenli Yapılandırma Komutu
 *
 * Kullanım:
 *   npm run create-founder
 *
 * Açık kaynak repoya düz metin şifre veya sabit demo şifresi koymadan:
 * 1. Ön yüz (Vite) için `.env.local` dosyasına PBKDF2-HMAC-SHA256 (100.000 tur) özeti yazar.
 * 2. Backend (`server/db/store.json`) için Scrypt tuzlu özeti yazar.
 * Her iki dosya da `.gitignore` ile GitHub'dan hariç tutulur.
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { createInterface } from 'readline';
import crypto from 'crypto';
import { hashPasswordScrypt } from '../server/utils/password.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT_DIR = resolve(__dirname, '..');
const ENV_LOCAL_PATH = resolve(ROOT_DIR, '.env.local');
const STORE_PATH = resolve(ROOT_DIR, 'server', 'db', 'store.json');

function hashPBKDF2Sync(password) {
  const salt = crypto.randomBytes(16);
  const derived = crypto.pbkdf2Sync(String(password), salt, 100000, 32, 'sha256');
  return `pbkdf2_sha256$100000$${salt.toString('hex')}$${derived.toString('hex')}`;
}

function isStrongEnough(password) {
  if (!password || password.length < 6) return false;
  return /[A-Za-z]/.test(password) && (/[0-9]/.test(password) || /[^A-Za-z0-9]/.test(password));
}

function ask(rl, question) {
  return new Promise(res => rl.question(question, res));
}

function upsertEnvLocal(updates) {
  let existing = existsSync(ENV_LOCAL_PATH) ? readFileSync(ENV_LOCAL_PATH, 'utf8') : '';
  const lines = existing.split(/\r?\n/).filter(Boolean);
  const map = new Map();
  for (const line of lines) {
    const idx = line.indexOf('=');
    if (idx > 0) {
      map.set(line.slice(0, idx).trim(), line.slice(idx + 1));
    }
  }
  for (const [k, v] of Object.entries(updates)) {
    map.set(k, v);
  }
  const output = Array.from(map.entries())
    .map(([k, v]) => `${k}=${v}`)
    .join('\n') + '\n';
  writeFileSync(ENV_LOCAL_PATH, output, 'utf8');
}

function upsertServerStoreFounder({ email, firstName, lastName, fullName, scryptHash }) {
  mkdirSync(dirname(STORE_PATH), { recursive: true });
  let store = { users: [] };
  if (existsSync(STORE_PATH)) {
    try {
      store = JSON.parse(readFileSync(STORE_PATH, 'utf8'));
    } catch {
      store = { users: [] };
    }
  }
  if (!Array.isArray(store.users)) store.users = [];

  const idx = store.users.findIndex(u => u.role === 'founder');
  if (idx !== -1) {
    store.users[idx] = {
      ...store.users[idx],
      email,
      firstName,
      lastName,
      fullName,
      passwordHash: scryptHash,
      status: 'active'
    };
  } else {
    store.users.unshift({
      id: 'user-1',
      username: firstName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'kurucu',
      firstName,
      lastName,
      fullName,
      age: 28,
      email,
      passwordHash: scryptHash,
      role: 'founder',
      isStarUser: true,
      roomCredit: 99,
      status: 'active',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&h=300&q=80',
      bio: 'Kenar Kurucusu.',
      joinedDate: new Date().toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }),
      readingGoal: 50,
      streak: 1,
      totalReadingSeconds: 0,
      todayReadingSeconds: 0,
      todayGoalMinutes: 30,
      favoriteBookId: null,
      favoriteGenre: 'Roman',
      profileTheme: 'dark',
      privacySettings: { isPublic: true, showReadingTime: true, showBooks: true, showActivityStatus: true },
      weeklyStreak: [],
      friends: [],
      followers: [],
      following: []
    });
  }
  writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
}

async function main() {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    console.log('\n╔══════════════════════════════════════════════════════╗');
    console.log('║   KENAR — KURUCU (FOUNDER) GÜVENLİ KURULUM ARACI    ║');
    console.log('╚══════════════════════════════════════════════════════╝\n');

    const firstName = (process.env.FOUNDER_FIRST_NAME || (await ask(rl, 'Kurucu Adı: '))).trim();
    const lastName = (process.env.FOUNDER_LAST_NAME || (await ask(rl, 'Kurucu Soyadı: '))).trim();
    const email = (process.env.FOUNDER_EMAIL || (await ask(rl, 'Kurucu E-posta: '))).trim().toLowerCase();
    const password = (process.env.FOUNDER_PASSWORD || (await ask(rl, 'Güçlü Kurucu Şifresi (en az 6 karakter, harf + rakam/sembol): '))).trim();

    if (!firstName || !lastName || !email.includes('@')) {
      console.error('HATA: Geçerli ad, soyad ve e-posta zorunludur.');
      process.exit(1);
    }
    if (!isStrongEnough(password)) {
      console.error('HATA: Şifre en az 6 karakter olmalı ve harf + rakam/sembol içermelidir.');
      process.exit(1);
    }

    const fullName = `${firstName} ${lastName}`;
    const pbkdf2Hash = hashPBKDF2Sync(password);
    const scryptHash = hashPasswordScrypt(password);

    upsertEnvLocal({
      VITE_FOUNDER_EMAIL: email,
      VITE_FOUNDER_NAME: fullName,
      VITE_FOUNDER_PASSWORD_HASH: pbkdf2Hash
    });

    upsertServerStoreFounder({
      email,
      firstName,
      lastName,
      fullName,
      scryptHash
    });

    console.log('\n✓ Kurucu hesabı güvenle yapılandırıldı!');
    console.log(`  • Ad Soyad : ${fullName}`);
    console.log(`  • E-posta  : ${email}`);
    console.log('  • Ön yüz   : .env.local (PBKDF2-HMAC-SHA256 100.000 tur — gitignore korumalı)');
    console.log('  • Backend  : server/db/store.json (Scrypt tuzlu özet — gitignore korumalı)');
    console.log('  • Düz metin şifre hiçbir dosyaya kaydedilmedi.\n');
  } finally {
    rl.close();
  }
}

main().catch(err => {
  console.error('Kurulum hatası:', err.message);
  process.exit(1);
});
