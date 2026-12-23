/**
 * Kenar AI 2.0 — Sahte Profil Temizliği, Ajan Komutları, Site Bilgisi ve Edebi Araçlar Testi
 * Kullanım: node scripts/test-ai.js
 */
import assert from 'assert';
import {
  INITIAL_USERS,
  INITIAL_BOOKS,
  INITIAL_USER_BOOKS,
  INITIAL_USER_FOLDERS,
  INITIAL_ROOMS,
  INITIAL_MESSAGES,
  INITIAL_POSTS,
  INITIAL_REVIEWS,
  INITIAL_NOTIFICATIONS,
  INITIAL_READING_SESSIONS,
  INITIAL_FRIEND_REQUESTS
} from '../src/data/initialData.js';
import { BOOKS_CATALOG_100 } from '../src/data/booksCatalog100.js';
import {
  RICH_ADDITIONAL_USERS,
  RICH_ADDITIONAL_POSTS,
  RICH_ADDITIONAL_ROOMS,
  RICH_ADDITIONAL_MESSAGES,
  INITIAL_STORIES
} from '../src/data/richContentData.js';
import {
  askKenarAI,
  semanticSearchBooks,
  generateRoomAIHelp,
  analyzeReadingHabits,
  generateReadingPlanWithAI,
  saveAIConfig
} from '../src/services/aiService.js';
import {
  generateInitialsAvatar,
  getUserAvatar
} from '../src/utils/avatarUtils.js';
import {
  requestEmailVerification,
  verifyEmailCode
} from '../src/services/emailVerificationService.js';

const allBooks = [...INITIAL_BOOKS, ...BOOKS_CATALOG_100];
const allRooms = [...INITIAL_ROOMS, ...RICH_ADDITIONAL_ROOMS];

// Yalnızca test bağlamı için yerel mock fikstürler (üretim verisi tamamen temiz!)
const mockUser = {
  id: 'mock-real-1',
  username: 'ayseyilmaz',
  firstName: 'Ayşe',
  lastName: 'Yılmaz',
  fullName: 'Ayşe Yılmaz',
  role: 'user',
  isStarUser: false,
  roomCredit: 0,
  streak: 14,
  totalReadingSeconds: 174960,
  todayReadingSeconds: 1560,
  todayGoalMinutes: 30,
  readingGoal: 30,
  favoriteGenre: 'Roman',
  friends: ['mock-real-2'],
  followers: ['mock-real-2'],
  following: ['mock-real-2']
};
const mockFriend = {
  id: 'mock-real-2',
  username: 'zeynepd',
  firstName: 'Zeynep',
  lastName: 'Demir',
  fullName: 'Zeynep Demir',
  role: 'user',
  favoriteGenre: 'Fantastik',
  friends: ['mock-real-1'],
  followers: [],
  following: []
};
const mockAuthor = {
  id: 'mock-author-1',
  username: 'yazar_test',
  firstName: 'Elif',
  lastName: 'Yazar',
  fullName: 'Elif Yazar',
  role: 'author',
  bio: 'Test yazarı',
  friends: [],
  followers: [],
  following: []
};

const mockUserBooks = [
  { id: 'mub-1', userId: 'mock-real-1', bookId: 'book-1', status: 'reading', currentPage: 248 },
  { id: 'mub-2', userId: 'mock-real-1', bookId: 'book-2', status: 'read', currentPage: 352 },
  { id: 'mub-3', userId: 'mock-real-1', bookId: 'book-wc-2', status: 'read', currentPage: 688 },
  { id: 'mub-4', userId: 'mock-real-1', bookId: 'book-3', status: 'to_read', currentPage: 0 }
];
const mockFolders = [
  { id: 'mf-1', userId: 'mock-real-1', name: 'Dünya Klasikleri Seçkim', bookIds: ['book-wc-2'] }
];
const mockSessions = [
  { id: 'ms-1', userId: 'mock-real-1', bookId: 'book-1', date: '2026-12-20', durationSeconds: 2100, pagesRead: 35 }
];
const mockMessages = [
  { id: 'mm-1', roomId: 'room-tr-classics', userId: 'mock-real-1', text: 'Saatleri Ayarlama Enstitüsü çok derin bir hiciv.', isSpoiler: false }
];
const mockNotifications = [
  { id: 'mn-1', userId: 'mock-real-1', text: 'Hoş geldiniz!', time: 'Az önce', read: false }
];

const context = {
  books: allBooks,
  userBooks: mockUserBooks,
  currentUser: mockUser,
  readingSessions: mockSessions,
  rooms: allRooms,
  messages: mockMessages,
  posts: [],
  stories: [],
  reviews: [],
  users: [mockUser, mockFriend, mockAuthor],
  userFolders: mockFolders,
  readingCalendarLogs: [
    { userId: 'mock-real-1', date: '2026-12-20', bookId: 'book-1', pagesRead: 35, note: 'Giriş' }
  ],
  savedPostIds: [],
  notifications: mockNotifications,
  friendRequests: [],
  theme: 'dark',
  activeAmbient: 'rain',
  timerState: { isRunning: false, seconds: 0 },
  betaStatus: { appVersion: '0.1.0-beta', restrictedMode: false },
  activeTab: 'ai'
};

let passed = 0;
let failed = 0;

async function check(title, fn) {
  try {
    await fn();
    console.log(`✓ ${title}`);
    passed++;
  } catch (err) {
    console.error(`✗ ${title} -> ${err.message}`);
    failed++;
  }
}

async function main() {
  console.log('=== KENAR AI 2.0 & TEMİZ PROFİL DOĞRULAMA TESTİ ===\n');

  const memStorage = new Map();
  globalThis.localStorage = {
    getItem: (k) => (memStorage.has(k) ? memStorage.get(k) : null),
    setItem: (k, v) => memStorage.set(k, String(v)),
    removeItem: (k) => memStorage.delete(k)
  };
  await saveAIConfig({ provider: 'builtin' });

  // 0. Üretim verisinde sıfır sahte profil/gönderi/hikaye/mesaj kontrolü
  await check('Üretim seed verisinde hiç sahte profil, gönderi, hikaye veya mesaj yok', () => {
    assert.strictEqual(INITIAL_USERS.length, 0, 'INITIAL_USERS boş olmalı');
    assert.strictEqual(RICH_ADDITIONAL_USERS.length, 0, 'RICH_ADDITIONAL_USERS boş olmalı');
    assert.strictEqual(INITIAL_POSTS.length, 0, 'INITIAL_POSTS boş olmalı');
    assert.strictEqual(RICH_ADDITIONAL_POSTS.length, 0, 'RICH_ADDITIONAL_POSTS boş olmalı');
    assert.strictEqual(INITIAL_STORIES.length, 0, 'INITIAL_STORIES boş olmalı');
    assert.strictEqual(INITIAL_MESSAGES.length, 0, 'INITIAL_MESSAGES boş olmalı');
    assert.strictEqual(RICH_ADDITIONAL_MESSAGES.length, 0, 'RICH_ADDITIONAL_MESSAGES boş olmalı');
    assert.strictEqual(INITIAL_REVIEWS.length, 0, 'INITIAL_REVIEWS boş olmalı');
    assert.strictEqual(INITIAL_USER_BOOKS.length, 0, 'INITIAL_USER_BOOKS boş olmalı');
    assert.strictEqual(INITIAL_USER_FOLDERS.length, 0, 'INITIAL_USER_FOLDERS boş olmalı');
    assert.strictEqual(INITIAL_READING_SESSIONS.length, 0, 'INITIAL_READING_SESSIONS boş olmalı');
    assert.strictEqual(INITIAL_FRIEND_REQUESTS.length, 0, 'INITIAL_FRIEND_REQUESTS boş olmalı');
    assert.strictEqual(INITIAL_NOTIFICATIONS.length, 0, 'INITIAL_NOTIFICATIONS boş olmalı');
    allRooms.forEach(r => {
      assert.strictEqual(r.members.length, 0, `${r.id} odasında sahte üye olmamalı`);
      assert.strictEqual(r.adminId, null, `${r.id} odasında sahte adminId olmamalı`);
    });
  });

  // 1. Gürültü reddi ve doğru semantik arama
  await check('Semantik arama site sorusu için rastgele kitap eşleştirmiyor', () => {
    const res = semanticSearchBooks('bu sitede nasıl kitap odası açarım', allBooks, 5);
    assert.strictEqual(res.length, 0, `Beklenen 0, dönen: ${res.map(r => r.book.title).join(', ')}`);
  });

  await check('Semantik arama gerçek kitap/ruh hali sorgusunda doğru sonuç dönüyor', () => {
    const res = semanticSearchBooks('kısa hüzünlü türk romanı', allBooks, 5);
    assert.ok(res.length > 0, 'Hiç kitap bulunamadı');
    assert.ok(
      res.some(r => r.book.author.includes('Sabahattin') || r.book.title.includes('Madonna') || (r.book.genre || '').includes('Türk')),
      `Beklenen Türk edebiyatı eşleşmesi yok: ${res.map(r => r.book.title).join(', ')}`
    );
  });

  // 2. Kenar AI 2.0: Canlı Ajan Komutları
  await check('Ajan komutu: istek sepetine kitap ekleme', async () => {
    const r = await askKenarAI("Dune'u istek sepetime ekle", context);
    assert.strictEqual(r.agentCommand?.type, 'book_status');
    assert.strictEqual(r.agentCommand?.status, 'to_read');
    assert.strictEqual(r.agentCommand?.bookId, 'book-1');
  });

  await check('Ajan komutu: okudum olarak işaretleme', async () => {
    const r = await askKenarAI("1984'ü bitirdim olarak işaretle", context);
    assert.strictEqual(r.agentCommand?.type, 'book_status');
    assert.strictEqual(r.agentCommand?.status, 'read');
    assert.strictEqual(r.agentCommand?.bookId, 'book-2');
  });

  await check('Ajan komutu: sayfa ilerlemesi güncelleme', async () => {
    const r = await askKenarAI("Dune'da 310. sayfadayım", context);
    assert.strictEqual(r.agentCommand?.type, 'update_page');
    assert.strictEqual(r.agentCommand?.page, 310);
  });

  await check('Ajan komutu: kronometreyi başlatma', async () => {
    const r = await askKenarAI('Kronometreyi başlat', context);
    assert.strictEqual(r.agentCommand?.type, 'start_timer');
    assert.strictEqual(r.agentCommand?.bookId, 'book-1');
  });

  await check('Ajan komutu: karanlık / aydınlık tema değiştirme', async () => {
    const dark = await askKenarAI('Karanlık moda geç', context);
    assert.strictEqual(dark.agentCommand?.type, 'set_theme');
    assert.strictEqual(dark.agentCommand?.theme, 'dark');
    const light = await askKenarAI('Aydınlık moda geç', context);
    assert.strictEqual(light.agentCommand?.type, 'set_theme');
    assert.strictEqual(light.agentCommand?.theme, 'light');
  });

  await check('Ajan komutu: yağmur sesi açma / kapatma', async () => {
    const open = await askKenarAI('Yağmur sesini aç', context);
    assert.strictEqual(open.agentCommand?.type, 'ambient_sound');
    assert.strictEqual(open.agentCommand?.sound, 'rain');
    const off = await askKenarAI('Ortam sesini kapat', context);
    assert.strictEqual(off.agentCommand?.type, 'ambient_sound');
    assert.strictEqual(off.agentCommand?.sound, 'off');
  });

  await check('Ajan komutu: yıllık okuma hedefi güncelleme', async () => {
    const r = await askKenarAI('Yıllık okuma hedefimi 40 kitap yap', context);
    assert.strictEqual(r.agentCommand?.type, 'set_goal');
    assert.strictEqual(r.agentCommand?.goal, 40);
  });

  await check('Ajan komutu: 3D klasör oluşturma', async () => {
    const r = await askKenarAI('Felsefe Seçkim adında klasör oluştur', context);
    assert.strictEqual(r.agentCommand?.type, 'create_folder');
    assert.ok(r.agentCommand?.name.includes('Felsefe'));
  });

  // 3. Çoklu Kitap Karşılaştırma & Okuma Süresi Hesaplayıcı
  await check('Çoklu kitap karşılaştırma: Dune ile 1984', async () => {
    const r = await askKenarAI("Dune ile 1984'ü karşılaştır hangisinden başlayayım?", context);
    assert.ok(r.reply.includes('Karşılaştırması') && r.reply.includes('Dune') && r.reply.includes('1984'));
    assert.strictEqual(r.recommendedBooks.length, 2);
  });

  await check('Okuma süresi & hız hesaplayıcı: Günde 30 sayfa Dune', async () => {
    const r = await askKenarAI('Günde 30 sayfa okursam Dune kaç günde biter?', context);
    assert.ok(r.reply.includes('Okuma Süresi Hesabı') && r.reply.includes('gün'));
    assert.strictEqual(r.recommendedBooks.length, 1);
  });

  // 4. Duygusal empati + tekrar etmeyen "Başka öner" hafızası
  await check('Duygusal öneri + tekrar etmeyen "başka öner" hafızası', async () => {
    const q1 = await askKenarAI('Canım çok sıkkın ne okuyayım?', context);
    assert.ok(q1.recommendedBooks.length > 0);
    const firstIds = new Set(q1.recommendedBooks.map(x => x.book.id));

    const history = [
      { role: 'user', text: 'Canım çok sıkkın ne okuyayım?' },
      { role: 'assistant', text: q1.reply, recommendedBooks: q1.recommendedBooks }
    ];
    const q2 = await askKenarAI('Başka öner', { ...context, conversationHistory: history });
    assert.ok(q2.recommendedBooks.length > 0);
    q2.recommendedBooks.forEach(x => {
      assert.ok(!firstIds.has(x.book.id), `Tekrar eden kitap önerildi: ${x.book.title}`);
    });
  });

  // 5. Okuma planı atölyesi fonksiyonu
  await check('generateReadingPlanWithAI gün gün plan üretiyor', () => {
    const plan = generateReadingPlanWithAI({ book: allBooks[0], pagesPerDay: 50, daysPerWeek: 5 });
    assert.ok(plan.readingDaysNeeded > 0 && plan.schedule.length > 0);
  });

  // 6. Site bilgisi & kurallar
  await check('Site tanıtım, oda kuralları, DM, güvenlik ve OpenRouter/Groq bilgisi', async () => {
    const overview = await askKenarAI('Bu site ne işe yarıyor?', context);
    assert.ok(overview.reply.includes('Kenar') && overview.reply.includes('Kitap Odaları'));
    const rooms = await askKenarAI('Nasıl kitap odası açarım? Yıldızlı okur şartı nedir?', context);
    assert.ok(rooms.reply.includes('900 dakika') && rooms.reply.includes('2 kitap'));
    const dm = await askKenarAI('Arkadaşıma birebir özel mesaj DM atabilir miyim?', context);
    assert.ok(dm.reply.includes('kapalıdır') && dm.reply.includes('Kitap Odaları'));
    const sec = await askKenarAI('Verilerim nasıl korunuyor, şifreli kasa ve yedekleme nasıl çalışır?', context);
    assert.ok(sec.reply.includes('AES-256-GCM') && sec.reply.includes('.kenar.enc'));
    const aiInfo = await askKenarAI('OpenRouter veya Groq API anahtarımı nasıl bağlarım?', context);
    assert.ok(aiInfo.reply.includes('OpenRouter') && aiInfo.reply.includes('Groq'));
  });

  await check('Günlük konuşma soruları doğru & kitapsız yanıtlanıyor', async () => {
    const cases = [
      { q: 'burda neler yapiliyor', fn: (r) => r.reply.includes('Kenar') && r.reply.includes('Kitap Odaları') },
      { q: 'hesabimi nasil silerim', fn: (r) => r.reply.includes('localStorage') || r.reply.includes('Çıkış Yap') },
      { q: 'kac kisi var sitede', fn: (r) => r.reply.includes('sahte/örnek') && r.reply.includes('kayıtlı') },
      { q: 'kitap yukleyebilir miyim kendi kitabimi ekleyebilir miyim', fn: (r) => r.reply.includes('PDF') && r.reply.includes('Okuma Takvimi') },
      { q: 'eposta onay kodu gelmedi', fn: (r) => r.reply.includes('EmailJS') && r.reply.includes('Sanal Gelen Kutusu') }
    ];
    for (const tc of cases) {
      const r = await askKenarAI(tc.q, context);
      assert.strictEqual(r.recommendedBooks.length, 0, `${tc.q} için kitap beklenmiyordu`);
      assert.ok(tc.fn(r), `${tc.q} yanıtı eksik: ${r.reply.slice(0, 120)}`);
    }
  });

  // 7. Kişisel canlı hesap & sıfır kullanıcı istatistikleri
  await check('Kişisel canlı kitaplık ve istatistik sorguları', async () => {
    const cur = await askKenarAI('Şu an hangi kitabı okuyorum ve kaçıncı sayfadayım?', context);
    assert.ok(cur.reply.includes('Dune') && cur.reply.includes('248'));
    const wish = await askKenarAI('İstek sepetimde hangi kitap var?', context);
    assert.ok(wish.reply.includes('Saatleri Ayarlama Enstitüsü'));
    const done = await askKenarAI('Bitirdiğim kitaplar neler?', context);
    assert.ok(done.reply.includes('1984') && done.reply.includes('Suç ve Ceza'));
    const folders = await askKenarAI('Klasörlerimde neler var?', context);
    assert.ok(folders.reply.includes('Dünya Klasikleri Seçkim'));
    const friends = await askKenarAI('Arkadaşlarım kimler?', context);
    assert.ok(friends.reply.includes('Zeynep Demir'));
  });

  await check('Yeni kullanıcı istatistikleri tamamen sıfır (14 gün / 34 sf/sa yok)', async () => {
    const newUser = {
      id: 'user-fresh-1',
      firstName: 'Deniz',
      fullName: 'Deniz Test',
      username: 'deniz_test',
      role: 'user',
      streak: 0,
      totalReadingSeconds: 0,
      todayReadingSeconds: 0,
      readingGoal: 12,
      favoriteGenre: 'Roman'
    };
    const report = analyzeReadingHabits(newUser, [], allBooks, []);
    assert.strictEqual(report.streak, 0);
    assert.strictEqual(report.totalMinutes, 0);
    assert.strictEqual(report.avgPagesPerHour, 0);
    assert.ok(!report.coachSummary.includes('14') && !report.coachSummary.includes('34'));

    const aiReport = await askKenarAI('Okuma istatistiklerim nasıl?', {
      ...context,
      currentUser: newUser,
      userBooks: [],
      readingSessions: []
    });
    assert.ok(aiReport.reply.includes('0 gün') && aiReport.reply.includes('Henüz ölçülmedi'));
  });

  // 8. Anlamsız girdi rastgele kitap döndürmez
  await check('Anlamsız soruda rastgele kitap döndürmüyor', async () => {
    const r = await askKenarAI('xyzqwertypoiuy12345', context);
    assert.strictEqual(r.recommendedBooks.length, 0);
    assert.ok(r.reply.includes('rastgele'));
  });

  // 9. Oda AI özeti ve deterministik soru üretimi
  await check('Oda AI özeti ve tartışma sorusu rastgele değil', async () => {
    const trRoom = allRooms.find(r => r.id === 'room-tr-classics');
    const sum = await generateRoomAIHelp({ mode: 'summary', room: trRoom, messages: mockMessages, users: context.users });
    assert.ok(sum.text.includes('Saatleri Ayarlama Enstitüsü'));
    const qA = await generateRoomAIHelp({ mode: 'question', room: trRoom, messages: mockMessages, book: allBooks.find(b => b.id === trRoom.bookId), previousAiCount: 0 });
    const qB = await generateRoomAIHelp({ mode: 'question', room: trRoom, messages: mockMessages, book: allBooks.find(b => b.id === trRoom.bookId), previousAiCount: 1 });
    assert.notStrictEqual(qA.text, qB.text);
  });

  // 10. Baş harf avatarı ve E-posta OTP testi
  await check('generateInitialsAvatar ve getUserAvatar SVG data URI üretiyor', () => {
    const svgUri = generateInitialsAvatar('Mehmet Demir', 'mehmet_d');
    assert.ok(svgUri.startsWith('data:image/svg+xml;utf8,'));
    assert.ok(decodeURIComponent(svgUri).includes('>MD<'));
    assert.ok(!svgUri.includes('unsplash'));
    const fallback = getUserAvatar({ fullName: 'Ahmet Kaya', username: 'akaya', avatar: '' });
    assert.ok(fallback.startsWith('data:image/svg+xml;utf8,'));
  });

  await check('E-posta OTP doğrulama akışı (yanlış ret, doğru onay)', async () => {
    const email = 'yeniokur@ornek.com';
    const sendRes = await requestEmailVerification({ email, fullName: 'Yeni Okur', force: true });
    assert.strictEqual(sendRes.ok, true);
    assert.ok(/^\d{6}$/.test(sendRes.previewCode));
    const wrongCode = sendRes.previewCode === '000000' ? '111111' : '000000';
    assert.strictEqual((await verifyEmailCode({ email, code: wrongCode })).ok, false);
    assert.strictEqual((await verifyEmailCode({ email, code: sendRes.previewCode })).ok, true);
    assert.strictEqual((await verifyEmailCode({ email, code: sendRes.previewCode })).ok, false);
  });

  console.log(`\nSONUÇ: ${passed} / ${passed + failed} test geçti.`);
  if (failed > 0) process.exit(1);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
