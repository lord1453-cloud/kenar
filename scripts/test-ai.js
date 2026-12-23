/**
 * Kenar AI — Site Bilgisi, Canlı Bağlam, Semantik Arama ve Soru-Cevap Doğrulama Testleri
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
  generateRoomAIHelp
} from '../src/services/aiService.js';

const allBooks = [...INITIAL_BOOKS, ...BOOKS_CATALOG_100];
const allUsers = [...INITIAL_USERS, ...RICH_ADDITIONAL_USERS];
const allRooms = [...INITIAL_ROOMS, ...RICH_ADDITIONAL_ROOMS];
const allMessages = [...INITIAL_MESSAGES, ...RICH_ADDITIONAL_MESSAGES];
const allPosts = [...INITIAL_POSTS, ...RICH_ADDITIONAL_POSTS];

const context = {
  books: allBooks,
  userBooks: INITIAL_USER_BOOKS,
  currentUser: allUsers[0],
  readingSessions: INITIAL_READING_SESSIONS,
  rooms: allRooms,
  messages: allMessages,
  posts: allPosts,
  stories: INITIAL_STORIES,
  reviews: INITIAL_REVIEWS,
  users: allUsers,
  userFolders: INITIAL_USER_FOLDERS,
  readingCalendarLogs: [
    { date: '2026-09-01', bookId: 'book-1', pagesRead: 35, note: 'Giriş ve gezegen tasvirleri' }
  ],
  savedPostIds: ['post-ig-ai-1', 'post-1'],
  notifications: INITIAL_NOTIFICATIONS,
  friendRequests: INITIAL_FRIEND_REQUESTS,
  theme: 'dark',
  activeAmbient: 'rain',
  timerState: { isRunning: false, seconds: 0 },
  betaStatus: { appVersion: '0.1.0-beta', restrictedMode: true },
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
  console.log('=== KENAR AI SİTE SORU-CEVAP DOĞRULAMA TESTİ ===\n');

  // 1. Gürültü reddi (eski bug: alakasız sorulara 3 rastgele kitap dönüyordu)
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

  // 2. Site geneli ve navigasyon soruları
  await check('Site tanıtım sorusuna doğru yanıt (rastgele kitap yok)', async () => {
    const r = await askKenarAI('Bu site ne işe yarıyor?', context);
    assert.ok(r.reply.includes('Kenar') && r.reply.includes('Kitap Odaları'));
    assert.strictEqual(r.recommendedBooks.length, 0);
  });

  await check('Menü/sayfa haritası sorusu', async () => {
    const r = await askKenarAI('Sitede hangi sayfalar ve menüler var?', context);
    assert.ok(r.reply.includes('Ana Sayfa') && r.reply.includes('Kitaplığım'));
  });

  // 3. Odalar, Yıldızlı Okur & DM politikası
  await check('Kitap odası açma ve yıldızlı okur kuralları', async () => {
    const r = await askKenarAI('Nasıl kitap odası açarım? Yıldızlı okur şartı nedir?', context);
    assert.ok(r.reply.includes('900 dakika') && r.reply.includes('2 kitap'));
    assert.strictEqual(r.recommendedBooks.length, 0);
  });

  await check('DM / özel mesaj politikası sorusu', async () => {
    const r = await askKenarAI('Arkadaşıma birebir özel mesaj DM atabilir miyim?', context);
    assert.ok(r.reply.includes('kapalıdır') && r.reply.includes('Kitap Odaları'));
  });

  // 4. Spoiler, Kitaplık, 3D Klasör, Kronometre, Ses, Güvenlik, Tema, Gizlilik, Beta, Roller, Mobil
  await check('Spoiler kalkanı açıklaması', async () => {
    const r = await askKenarAI('Spoiler kalkanı nasıl çalışır?', context);
    assert.ok(r.reply.includes('Spoiler') && r.reply.includes('detectSpoilerRisk'));
  });

  await check('3D klasör limiti (12) açıklaması', async () => {
    const r = await askKenarAI('Profilde 3D klasör nasıl oluştururum, kaç tane hakkım var?', context);
    assert.ok(r.reply.includes('12'));
  });

  await check('Kronometre ve ortam sesi açıklaması', async () => {
    const r = await askKenarAI('Okuma kronometresi nerede ve yağmur sesi nasıl açılır?', context);
    assert.ok(r.reply.includes('Kronometresi') && r.reply.includes('Yağmur Sesi'));
  });

  await check('Güvenlik ve AES-256-GCM açıklaması', async () => {
    const r = await askKenarAI('Verilerim nasıl korunuyor, şifreli kasa ve yedekleme nasıl çalışır?', context);
    assert.ok(r.reply.includes('AES-256-GCM') && r.reply.includes('.kenar.enc') && r.reply.includes('PBKDF2'));
  });

  await check('Temalar ve aktif tema bilgisi', async () => {
    const r = await askKenarAI('Hangi temalar var, karanlık moda nasıl geçerim?', context);
    assert.ok(r.reply.includes('Sepia') && r.reply.includes('dark'));
  });

  await check('Gizlilik ayarları ve yönetici profili kuralı', async () => {
    const r = await askKenarAI('Gizlilik ayarları nerede, yönetici profili neden görünmüyor?', context);
    assert.ok(r.reply.includes('Herkese Açık Profil') && r.reply.includes('kapalıdır'));
  });

  await check('Kayıt, giriş, kurucu ve kapalı beta kuralları', async () => {
    const r = await askKenarAI('Kapalı beta nedir, kayıt ve yaş sınırı nasıl çalışır?', context);
    assert.ok(r.reply.includes('18+ yaş') && r.reply.includes('PBKDF2'));
  });

  await check('Roller ve yazar hesabı avantajları', async () => {
    const r = await askKenarAI('Yazar hesabının avantajları ve yönetim paneli nedir?', context);
    assert.ok(r.reply.includes('1.000 takipçi') && r.reply.includes('100 beğeni'));
  });

  await check('Mobil uygulama ve veri saklama (localStorage) açıklaması', async () => {
    const r = await askKenarAI('Mobil uygulama var mı, verilerim nerede tutuluyor?', context);
    assert.ok(r.reply.includes('React Native') && r.reply.includes('localStorage'));
  });

  await check('API Motoru ve Gemini/OpenAI bağlama sorusu', async () => {
    const r = await askKenarAI('Gemini veya OpenAI API anahtarımı nasıl bağlarım?', context);
    assert.ok(r.reply.includes('API Motoru') && r.reply.includes('AES-256-GCM'));
  });

  await check('Geri bildirim / hata bildirme sorusu', async () => {
    const r = await askKenarAI('Sitede hata buldum nereye geri bildirim gönderirim?', context);
    assert.ok(r.reply.includes('Geri Bildirim Gönder'));
  });

  // 5. Kişisel canlı hesap & kitaplık verileri
  await check('Şu an ne okuyorum canlı bilgisi', async () => {
    const r = await askKenarAI('Şu an hangi kitabı okuyorum ve kaçıncı sayfadayım?', context);
    assert.ok(r.reply.includes('Dune') && r.reply.includes('248'));
  });

  await check('İstek sepeti canlı listesi', async () => {
    const r = await askKenarAI('İstek sepetimde hangi kitap var?', context);
    assert.ok(r.reply.includes('Saatleri Ayarlama Enstitüsü'));
  });

  await check('Tamamlanan kitaplar canlı listesi', async () => {
    const r = await askKenarAI('Bitirdiğim kitaplar neler?', context);
    assert.ok(r.reply.includes('1984') && r.reply.includes('Suç ve Ceza'));
  });

  await check('Özel 3D klasörlerim canlı listesi', async () => {
    const r = await askKenarAI('Klasörlerimde neler var?', context);
    assert.ok(r.reply.includes('Dünya Klasikleri Seçkim') && r.reply.includes('4 / 12'));
  });

  await check('Kişisel istatistiklerim canlı raporu', async () => {
    const r = await askKenarAI('Okuma istatistiklerim ve performansım nasıl?', context);
    assert.ok(r.reply.includes('Ayşe Yılmaz') && r.reply.includes('14 gün'));
  });

  await check('Takvim, seans, bildirim ve arkadaşlarım canlı sorguları', async () => {
    const cal = await askKenarAI('Okuma takvimimde ne var?', context);
    assert.ok(cal.reply.includes('2026-09-01'));
    const sess = await askKenarAI('Okuma seanslarım neler?', context);
    assert.ok(sess.reply.includes('Dune'));
    const notif = await askKenarAI('Bildirimlerim neler?', context);
    assert.ok(notif.reply.includes('Bildirimlerin'));
    const friends = await askKenarAI('Arkadaşlarım kimler?', context);
    assert.ok(friends.reply.includes('Zeynep Demir'));
  });

  // 6. Katalog istatistikleri, aktif odalar, kitap & yazar sorguları ve takip sorusu
  await check('Katalogda kaç kitap var ve en kısa kitap sorguları', async () => {
    const countRes = await askKenarAI('Sitede toplam kaç kitap var?', context);
    assert.ok(countRes.reply.includes('110 benzersiz eser'));
    const shortRes = await askKenarAI('Katalogdaki en kısa kitap hangisi?', context);
    assert.ok(shortRes.reply.includes('64 sayfa'));
  });

  await check('Aktif odalar, aylık kulüp kitabı ve belirli oda sorgusu', async () => {
    const roomsRes = await askKenarAI('Şu an hangi odalar var?', context);
    assert.ok(roomsRes.reply.includes('Bilim Kurgu ve Gelecek') && roomsRes.reply.includes('Türk Edebiyatı Geceleri'));
    const sciRoomRes = await askKenarAI('Bilim kurgu odasında ne konuşuluyor?', context);
    assert.ok(sciRoomRes.reply.includes('Bilim Kurgu ve Gelecek'));
    const monthlyRes = await askKenarAI('Bu ayın kulüp kitabı nedir?', context);
    assert.ok(monthlyRes.reply.includes('The Cholesterol Myth'));
  });

  await check('Ek kullanım soruları (kitap ekleme, profil düzenleme, çıkış yapma)', async () => {
    const addBookRes = await askKenarAI('Kitaplığıma nasıl kitap eklerim?', context);
    assert.ok(addBookRes.reply.includes('Kitaplığım') && addBookRes.reply.includes('İstek Sepeti'));
    const editProfRes = await askKenarAI('Profilimi ve biyografimi nasıl düzenlerim?', context);
    assert.ok(editProfRes.reply.includes('Profili Düzenle'));
    const logoutRes = await askKenarAI('Oturumu nasıl kapatırım?', context);
    assert.ok(logoutRes.reply.includes('Çıkış Yap'));
  });

  await check('Kitap sorgusu + sohbet geçmişi takip sorusu', async () => {
    const q1 = await askKenarAI('Dune hakkında bilgi ver', context);
    assert.ok(q1.reply.includes('Frank Herbert') && q1.reply.includes('712'));
    const history = [
      { role: 'user', text: 'Dune hakkında bilgi ver' },
      { role: 'assistant', text: q1.reply, recommendedBooks: q1.recommendedBooks }
    ];
    const q2 = await askKenarAI('Buna benzer kitaplar öner', { ...context, conversationHistory: history });
    assert.ok(q2.recommendedBooks.length > 0);
    assert.ok(!q2.recommendedBooks.some(x => x.book.title === 'Dune'));
  });

  await check('Yazar sorgusu (Sabahattin Ali)', async () => {
    const r = await askKenarAI('Sabahattin Ali’nin hangi kitapları var?', context);
    assert.ok(r.reply.includes('Kürk Mantolu Madonna') || r.reply.includes('İçimizdeki Şeytan'));
  });

  // 7. Anlamsız / kapsam dışı girdi için rastgele kitap uydurmama
  await check('Anlamsız soruda rastgele kitap döndürmüyor', async () => {
    const r = await askKenarAI('xyzqwertypoiuy12345', context);
    assert.strictEqual(r.recommendedBooks.length, 0);
    assert.ok(r.reply.includes('rastgele'));
  });

  // 8. Oda AI özeti ve deterministik soru üretimi
  await check('Oda AI özeti ve tartışma sorusu rastgele değil', async () => {
    const trRoom = allRooms.find(r => r.id === 'room-tr-classics');
    const trMsgs = allMessages.filter(m => m.roomId === 'room-tr-classics');
    const sum = await generateRoomAIHelp({ mode: 'summary', room: trRoom, messages: trMsgs, users: allUsers });
    assert.ok(sum.text.includes('Saatleri Ayarlama Enstitüsü') || sum.text.includes('Tanpınar'));
    const qA = await generateRoomAIHelp({ mode: 'question', room: trRoom, messages: trMsgs, book: allBooks.find(b => b.id === trRoom.bookId), previousAiCount: 0 });
    const qB = await generateRoomAIHelp({ mode: 'question', room: trRoom, messages: trMsgs, book: allBooks.find(b => b.id === trRoom.bookId), previousAiCount: 1 });
    assert.notStrictEqual(qA.text, qB.text);
  });

  console.log(`\nSONUÇ: ${passed} / ${passed + failed} test geçti.`);
  if (failed > 0) process.exit(1);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
