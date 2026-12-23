import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { hashPasswordScrypt } from '../utils/password.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = process.env.KENAR_DB_PATH
  ? path.resolve(process.env.KENAR_DB_PATH)
  : path.join(__dirname, 'store.json');

function sanitizeSeedUsers(users = []) {
  return users.filter(u => {
    const hash = u?.passwordHash;
    return typeof hash === 'string' && hash.startsWith('scrypt$');
  });
}

function applyFounderEnvConfig(data) {
  const founderEmail = process.env.FOUNDER_EMAIL ? process.env.FOUNDER_EMAIL.trim().toLowerCase() : '';
  const founderPassword = process.env.FOUNDER_PASSWORD ? process.env.FOUNDER_PASSWORD.trim() : '';
  const founderName = process.env.FOUNDER_NAME ? process.env.FOUNDER_NAME.trim() : '';
  if (!founderPassword || founderPassword.length < 6) return;

  const scryptHash = hashPasswordScrypt(founderPassword);
  const users = data.users || [];
  const idx = users.findIndex(u => u.role === 'founder');
  if (idx !== -1) {
    const existing = users[idx];
    const parts = founderName ? founderName.split(/\s+/) : null;
    users[idx] = {
      ...existing,
      ...(founderEmail ? { email: founderEmail } : {}),
      ...(founderName
        ? {
            fullName: founderName,
            firstName: parts[0] || founderName,
            lastName: parts.slice(1).join(' ') || 'Kurucu'
          }
        : {}),
      passwordHash: scryptHash
    };
  } else {
    const displayName = founderName || 'Kenar Kurucusu';
    const parts = displayName.split(/\s+/);
    users.unshift({
      id: 'user-1',
      username: 'kurucu',
      firstName: parts[0] || 'Kenar',
      lastName: parts.slice(1).join(' ') || 'Kurucusu',
      fullName: displayName,
      age: 28,
      email: founderEmail || 'kurucu@kitapkulubu.com',
      passwordHash: scryptHash,
      role: 'founder',
      isStarUser: true,
      roomCredit: 99,
      status: 'active',
      avatar: '',
      bio: '',
      motto: '',
      joinedDate: new Date().toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }),
      readingGoal: 30,
      streak: 0,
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
  data.users = users;
}

// İlk verileri `src/data/initialData.js` dosyasından okuyarak başlat
async function loadInitialSeed() {
  const initialDataPath = path.resolve(__dirname, '..', '..', 'src', 'data', 'initialData.js');
  try {
    const fileUrl = 'file:///' + initialDataPath.replace(/\\/g, '/');
    const mod = await import(fileUrl);
    return {
      users: sanitizeSeedUsers(mod.INITIAL_USERS || []),
      books: mod.INITIAL_BOOKS || [],
      userBooks: mod.INITIAL_USER_BOOKS || [],
      readingSessions: mod.INITIAL_READING_SESSIONS || [],
      rooms: mod.INITIAL_ROOMS || [],
      messages: mod.INITIAL_MESSAGES || [],
      posts: mod.INITIAL_POSTS || [],
      reviews: mod.INITIAL_REVIEWS || [],
      notifications: mod.INITIAL_NOTIFICATIONS || [],
      friendRequests: mod.INITIAL_FRIEND_REQUESTS || [],
      monthlyUserStats: mod.INITIAL_MONTHLY_USER_STATS || [],
      moderationLogs: mod.INITIAL_MODERATION_LOGS || [],
      adminLogs: mod.INITIAL_ADMIN_LOGS || [],
      betaSettings: {
        environment: 'beta',
        appVersion: '0.1.0-beta',
        buildNumber: 1,
        restrictedMode: process.env.BETA_RESTRICTED === 'true',
        designatedTesterEmail: process.env.BETA_TESTER_EMAIL || 'beta@kitapkulubu.com',
        activeInviteCodes: ['BETA-KITAP-2026', 'KK-FOUNDER-BETA']
      },
      betaTesters: [],
      betaFeedbacks: [],
      platformLogs: []
    };
  } catch (err) {
    console.warn('initialData.js dinamik yüklenemedi, varsayılan şablonla başlatılıyor:', err.message);
    return {
      users: [],
      books: [],
      userBooks: [],
      readingSessions: [],
      rooms: [],
      messages: [],
      posts: [],
      reviews: [],
      notifications: [],
      friendRequests: [],
      monthlyUserStats: [],
      moderationLogs: [],
      adminLogs: [],
      betaSettings: {
        environment: 'beta',
        appVersion: '0.1.0-beta',
        buildNumber: 1,
        restrictedMode: process.env.BETA_RESTRICTED === 'true',
        designatedTesterEmail: process.env.BETA_TESTER_EMAIL || 'beta@kitapkulubu.com',
        activeInviteCodes: ['BETA-KITAP-2026']
      },
      betaTesters: [],
      betaFeedbacks: [],
      platformLogs: []
    };
  }
}

class Database {
  constructor() {
    this.data = null;
  }

  async init() {
    if (fs.existsSync(DB_PATH)) {
      try {
        const raw = fs.readFileSync(DB_PATH, 'utf-8');
        this.data = JSON.parse(raw);
        this.data.users = sanitizeSeedUsers(this.data.users || []);
        if (!this.data.betaFeedbacks) this.data.betaFeedbacks = [];
        if (!this.data.betaTesters) this.data.betaTesters = [];
        if (!this.data.betaSettings) {
          this.data.betaSettings = {
            environment: 'beta',
            appVersion: '0.1.0-beta',
            buildNumber: 1,
            restrictedMode: process.env.BETA_RESTRICTED === 'true',
            designatedTesterEmail: process.env.BETA_TESTER_EMAIL || 'beta@kitapkulubu.com',
            activeInviteCodes: ['BETA-KITAP-2026']
          };
        }
        if (!this.data.platformLogs) this.data.platformLogs = [];
        applyFounderEnvConfig(this.data);
        this.persist();
        console.log('✓ Mevcut veritabanı yüklendi ve parola güvenliği doğrulandı.');
        return;
      } catch (e) {
        console.error('Veritabanı bozuk, yeniden oluşturuluyor:', e.message);
      }
    }

    this.data = await loadInitialSeed();
    applyFounderEnvConfig(this.data);
    this.persist();
    console.log('✓ Yeni veritabanı initialData ile güvenli olarak başlatıldı.');
  }

  persist() {
    try {
      fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
      fs.writeFileSync(DB_PATH, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (e) {
      console.error('Veritabanı diske yazılamadı:', e);
    }
  }

  get(collection) {
    return this.data[collection] || [];
  }

  set(collection, items) {
    this.data[collection] = items;
    this.persist();
  }

  update(collection, finderFn, updaterFn) {
    const list = this.data[collection] || [];
    const index = list.findIndex(finderFn);
    if (index !== -1) {
      list[index] = updaterFn(list[index]);
      this.data[collection] = list;
      this.persist();
      return list[index];
    }
    return null;
  }

  insert(collection, item) {
    if (!this.data[collection]) {
      this.data[collection] = [];
    }
    this.data[collection].unshift(item);
    this.persist();
    return item;
  }

  delete(collection, finderFn) {
    const list = this.data[collection] || [];
    this.data[collection] = list.filter(item => !finderFn(item));
    this.persist();
  }

  getBetaSettings() {
    return this.data.betaSettings;
  }

  updateBetaSettings(newSettings) {
    this.data.betaSettings = { ...this.data.betaSettings, ...newSettings };
    this.persist();
    return this.data.betaSettings;
  }

  logPlatformAccess(userId, platform, pathName) {
    if (!this.data.platformLogs) this.data.platformLogs = [];
    this.data.platformLogs.unshift({
      userId,
      platform: platform || 'unknown',
      path: pathName,
      timestamp: new Date().toISOString()
    });
    if (this.data.platformLogs.length > 500) {
      this.data.platformLogs = this.data.platformLogs.slice(0, 500);
    }
    this.persist();
  }
}

export const db = new Database();
