/**
 * Kenar — Kapsamlı Site Bilgi Tabanı, Canlı Durum Özetleyici ve Akıllı Soru-Cevap Motoru
 * Kullanıcının siteyle, özelliklerle, kendi hesabıyla, odalarla, kitaplarla ve kurallarla ilgili
 * her sorusuna gerçek kod ve canlı uygulama verilerine dayanarak yanıt üretir.
 */

export const normalizeTurkish = (str = '') =>
  String(str)
    .toLowerCase()
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/i̇/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/â/g, 'a')
    .replace(/î/g, 'i')
    .replace(/û/g, 'u')
    .replace(/['’"“”`.,!?;:()[\]{}…/\\|<>@#$%^&*_+=~-]+/g, ' ')
    .replace(/\bburda\b/g, 'burada')
    .replace(/\borda\b/g, 'orada')
    .replace(/\bsurda\b/g, 'surada')
    .replace(/\bbisey\b/g, 'bir sey')
    .replace(/\bnapabilirim\b/g, 'ne yapabilirim')
    .replace(/\bfoto\b/g, 'fotograf')
    .replace(/\beposta\b/g, 'email')
    .replace(/\bmail\b/g, 'email')
    .replace(/\s+/g, ' ')
    .trim();

export const SEARCH_STOPWORDS = new Set([
  've', 'veya', 'ya', 'da', 'de', 'ile', 'icin', 'gibi', 'kadar', 'ama', 'fakat', 'ancak', 'lakin',
  'bu', 'su', 'o', 'bunlar', 'sunlar', 'onlar', 'burada', 'surada', 'orada', 'burasi', 'neresi',
  'burda', 'orda', 'surda',
  'ne', 'nedir', 'neler', 'nelerdir', 'nasil', 'neden', 'niye', 'nicin', 'kim', 'kime', 'kimi', 'kimin', 'kac', 'tane',
  'nerede', 'nereye', 'nereden', 'hangi', 'hangisi', 'hangileri',
  'ben', 'sen', 'biz', 'siz', 'bana', 'sana', 'bize', 'size', 'benim', 'senin', 'bizim',
  'kendi', 'kendim', 'kisi', 'insan', 'insanlar',
  'mi', 'mu', 'misin', 'musun', 'midir', 'mudur', 'var', 'yok', 'olur', 'oldu', 'oluyor',
  'olarak', 'olan', 'olmak', 'yapilir', 'yapiliyor', 'yapar', 'yapabilirim', 'napabilirim', 'yapiyor', 'yapiyo', 'edilir', 'acilir', 'bulunur',
  'okurum', 'okunur', 'yukle', 'yukleyebilir', 'ekleyebilir', 'silerim', 'silinir', 'degistir',
  'fotograf', 'resim', 'hesap', 'hesabim', 'profil', 'profilim',
  'eposta', 'email', 'mail', 'onay', 'dogrulama', 'kod', 'kodu',
  'unuttum', 'sifremi', 'parolami', 'mesaj', 'atarim', 'atilir', 'yorum', 'begeni',
  'kurucu', 'kurdu', 'yapti', 'sacma', 'sorun', 'bozuk', 'calismiyor', 'ornek', 'rastgele',
  'bir', 'iki', 'uc', 'en', 'cok', 'az', 'daha', 'hem', 'her', 'hic', 'sey', 'seyler', 'biraz',
  'hakkinda', 'uzerine', 'konusunda', 'ilgili', 'gore', 'lutfen', 'acaba', 'peki', 'yani', 'evet', 'hayir',
  'site', 'sitede', 'siteyi', 'sitenin', 'platform', 'uygulama', 'kenar', 'luku', 'ai', 'yapay', 'zeka',
  'kitap', 'kitabi', 'kitabim', 'kitaplar', 'kitaplari', 'kitaplik', 'kulup', 'kulubu',
  'oda', 'odasi', 'odalar', 'odalari', 'odada', 'acarim', 'acabilir', 'olusturulur',
  'kullanilir', 'calisir', 'eklenir', 'degistirilir',
  'soru', 'cevap', 'yardim', 'merhaba', 'selam', 'istiyorum', 'bilgi', 'ver', 'anlat', 'soyle', 'goster'
]);

const escapeRegExp = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const hasWholeWordOrStem = (normalizedText, term) => {
  const cleanTerm = normalizeTurkish(term);
  if (!cleanTerm) return false;
  if (cleanTerm.includes(' ')) {
    return normalizedText.includes(cleanTerm);
  }
  if (cleanTerm.length <= 4) {
    const pattern = new RegExp(`(?:^|\\s)${escapeRegExp(cleanTerm)}(?:lar|ler|da|de|ta|te|dan|den|ya|ye|yi|yu|si|su|m|n|in|un|lik|luk)?(?:\\s|$)`);
    return pattern.test(normalizedText);
  }
  const pattern = new RegExp(`(?:^|\\s)${escapeRegExp(cleanTerm)}[a-z0-9]*(?:\\s|$)`);
  return pattern.test(normalizedText);
};

export function deduplicateBooks(books = []) {
  const seen = new Set();
  const out = [];
  for (const b of books) {
    if (!b || !b.title) continue;
    const key = normalizeTurkish(b.title);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(b);
  }
  return out;
}

/**
 * Kullanıcının kütüphane, istatistik, oda ve topluluk verilerinden canlı özet üretir.
 */
export function buildSiteContextSnapshot(context = {}) {
  const {
    books = [],
    userBooks = [],
    currentUser = null,
    readingSessions = [],
    rooms = [],
    messages = [],
    posts = [],
    stories = [],
    reviews = [],
    users = [],
    userFolders = [],
    readingCalendarLogs = [],
    savedPostIds = [],
    notifications = [],
    friendRequests = [],
    theme = 'light',
    activeAmbient = null,
    timerState = null,
    betaStatus = null,
    activeTab = 'ai'
  } = context;

  const uniqueBooks = deduplicateBooks(books);
  const myUBs = currentUser ? userBooks.filter(ub => ub.userId === currentUser.id) : [];
  const resolveBook = (id) => books.find(b => b.id === id) || null;

  const readingBooks = myUBs
    .filter(ub => ub.status === 'reading')
    .map(ub => ({ ...ub, book: resolveBook(ub.bookId) }))
    .filter(x => x.book);

  const completedBooks = myUBs
    .filter(ub => ub.status === 'read' || ub.status === 'completed')
    .map(ub => ({ ...ub, book: resolveBook(ub.bookId) }))
    .filter(x => x.book);

  const wishlistBooks = myUBs
    .filter(ub => ub.status === 'to_read')
    .map(ub => ({ ...ub, book: resolveBook(ub.bookId) }))
    .filter(x => x.book);

  const totalPagesRead = myUBs.reduce((acc, ub) => {
    const b = resolveBook(ub.bookId);
    if (!b) return acc;
    if (ub.status === 'read' || ub.status === 'completed') return acc + (b.pages || 0);
    if (ub.status === 'reading') return acc + (ub.currentPage || 0);
    return acc;
  }, 0);

  const totalSeconds = currentUser?.totalReadingSeconds ?? 0;
  const totalMinutes = Math.round(totalSeconds / 60);
  const todayMinutes = Math.round((currentUser?.todayReadingSeconds ?? 0) / 60);
  const avgPagesPerHour = totalMinutes > 0 && totalPagesRead > 0
    ? Math.min(85, Math.max(18, Math.round((totalPagesRead / totalMinutes) * 60)))
    : 0;

  const genreMap = {};
  myUBs.forEach(ub => {
    const b = resolveBook(ub.bookId);
    if (b?.genre) genreMap[b.genre] = (genreMap[b.genre] || 0) + 1;
  });
  const topGenre =
    Object.entries(genreMap).sort((a, b) => b[1] - a[1])[0]?.[0] ||
    currentUser?.favoriteGenre ||
    'Edebiyat';

  const myFolders = currentUser ? userFolders.filter(f => f.userId === currentUser.id) : [];
  const mySessions = currentUser ? readingSessions.filter(s => s.userId === currentUser.id) : [];
  const myFriends = currentUser
    ? (currentUser.friends || []).map(id => users.find(u => u.id === id)).filter(Boolean)
    : [];
  const pendingRequests = currentUser
    ? friendRequests.filter(r => r.toUserId === currentUser.id && r.status === 'pending')
    : [];
  const unreadNotifs = (notifications || []).filter(n => !n.read);

  const categoryCounts = {};
  uniqueBooks.forEach(b => {
    const cat = b.category || b.genre || 'Diğer';
    categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
  });

  const authors = users.filter(u => u.role === 'author');
  const isViewerAdmin = currentUser?.role === 'admin' || currentUser?.role === 'founder';
  const visibleReaders = users.filter(u => isViewerAdmin || (u.role !== 'admin' && u.role !== 'founder'));

  const monthlyClubRoom = rooms.find(r => r.isMonthlyClub) || null;
  const unreadSafeMessages = (roomId) =>
    messages.filter(
      m => m.roomId === roomId && !(typeof m.text === 'string' && m.text.startsWith('kenar_aes256gcm$v1$'))
    );

  return {
    activeTab,
    theme,
    activeAmbient,
    timerState,
    betaStatus,
    currentUser,
    readingBooks,
    completedBooks,
    wishlistBooks,
    totalPagesRead,
    totalMinutes,
    todayMinutes,
    avgPagesPerHour,
    topGenre,
    myFolders,
    mySessions,
    myFriends,
    pendingRequests,
    readingCalendarLogs,
    savedPostIds,
    unreadNotifs,
    notifications,
    books,
    uniqueBooks,
    categoryCounts,
    rooms,
    messages,
    unreadSafeMessages,
    monthlyClubRoom,
    posts,
    stories,
    reviews,
    users,
    authors,
    visibleReaders
  };
}

/**
 * Kenar'ın tüm sayfaları, kuralları ve özellikleri için doğrulanmış bilgi tabanı
 */
export const SITE_KNOWLEDGE_TOPICS = [
  {
    id: 'platform_overview',
    title: 'Kenar Nedir ve Neler Yapılabilir?',
    phrases: [
      'bu site ne', 'bu site nedir', 'site ne ise yarar', 'kenar nedir', 'kenar ne',
      'burada ne var', 'burada neler yapiliyor', 'ne yapiliyor', 'neler yapiliyor',
      'neler yapabilirim', 'ne yapabilirim', 'site hakkinda', 'siteyi tanit',
      'bana siteyi anlat', 'siteyi anlat', 'luku nedir',
      'ozellikleri neler', 'ne ise yariyor', 'nasil calisiyor', 'yardim', 'rehber'
    ],
    keywords: ['kenar nedir', 'site rehberi', 'neler yapiliyor', 'siteyi anlat', 'luku nedir', 'ozellikleri neler'],
    answer: (s) =>
      `**Kenar** (Kitap Kulübü), Instagram estetiğinde tasarlanmış, dikkat dağıtmayan sosyal bir **edebiyat ve okuma topluluğu** platformudur.\n\n**Sitede yapabileceklerin:**\n• **Ana Sayfa (Akış):** Kitap alıntıları, okuma fotoğrafları, AI seçkileri ve 24 saatlik **Okuma Hikayeleri** (anketli/alıntılı) paylaşabilir, gönderileri beğenip kaydedebilirsin.\n• **Keşfet & Kitap Ara:** Şu anda katalogda **${s.uniqueBooks.length} benzersiz eser** (${s.books.length} kayıt) yer alır; doğal dil araması ve **6 kategori klasörü** ile kitap bulabilirsin.\n• **Kitaplığım & 3D Klasörler:** Kitaplarını *Okuyorum / Okudum / Okuyacağım (İstek Sepeti)* raflarında tutabilir, profilinde en fazla **12 adet Apple iOS renkli 3D klasör** ve **Okuma Takvimi** oluşturabilirsin.\n• **Kitap Odaları:** Tür ve kitap bazlı grup sohbet odalarında **Spoiler Kalkanı**, **AI Moderatör** ve isteğe bağlı **AES-256-GCM E2EE şifreleme** ile tartışabilirsin.\n• **Kronometre, Canlı Okuma & Ortam Sesleri:** Okuma süreni ölçebilir, arkadaşlarının canlı sayfalarını görebilir, yağmur/şömine/kütüphane sesi açabilirsin.\n• **Güvenlik & Temalar:** AES-256-GCM şifreli okuma kasası, \`.kenar.enc\` şifreli yedekleme ve **17+ tema** seçeneği bulunur.`,
    actions: [
      { label: 'Keşfet & Kitap Ara', tab: 'research' },
      { label: 'Kitap Odaları', tab: 'rooms' },
      { label: 'Kitaplığım', tab: 'library' }
    ],
    followUps: [
      'Nasıl kitap odası açarım?',
      'Şu anki okuma durumum ve istatistiklerim ne?',
      'Güvenlik ve şifreleme nasıl çalışır?',
      'Birebir özel mesaj (DM) var mı?'
    ]
  },
  {
    id: 'navigation_pages',
    title: 'Sayfalar ve Menü Haritası',
    phrases: [
      'hangi sayfalar var', 'menude ne var', 'nerede bulabilirim', 'sekmeler neler',
      'sol menu', 'daha fazla menusu', 'ust bar', 'navigasyon'
    ],
    keywords: ['menu', 'sekme', 'sayfa', 'nerede', 'navigasyon', 'daha fazla', 'sidebar'],
    answer: () =>
      `**Kenar Menü ve Sayfa Haritası:**\n\n**Sol Ana Menü (Masaüstü) / Alt Bar (Mobil):**\n• **Ana Sayfa:** Hikaye şeridi, filtreli akış (*Sizin İçin, Takip Edilenler, ★ Yazarlar, ✨ Kenar AI Seçkisi*) ve gönderi kartları.\n• **Keşfet & Kitap Ara:** Doğal dil arama, kategori çipleri ve 6 tematik kitap klasörü.\n• **Kitaplığım:** *Okuyorum*, *Okudum* ve *Okuyacağım* rafları.\n• **Kitap Odaları:** Grup tartışma odaları ve Aylık Kitap Kulübü.\n• **Kenar AI:** Sohbet, Ruh Hali Eşleştirici (Kitap Falı), Edebiyat Quiz & Koç ve API Motoru.\n• **Bildirimler / Oluştur / Profil:** Kalp ikonundan bildirimler, **+** ikonundan yeni gönderi stüdyosu, avatarından profilin açılır.\n\n**“Daha Fazla” Menüsü (Sol alt):**\n• **Canlı Okuma & Sesler**, **Okuma İstatistiklerim**, **Okur & Yazar Rehberi**, **Güvenlik & Şifreleme**, **Aydınlık/Karanlık Mod**, **Ayarlar & Temalar**, **Geri Bildirim Gönder** ve yöneticiler için **Yönetim Paneli**.\n\n**Üst Bar:** Hızlı arama modalı, aktif kronometre çipi, ortam sesi (yağmur) aç/kapat ve tema değiştirici bulunur.`,
    actions: [
      { label: 'Ana Sayfa', tab: 'feed' },
      { label: 'Keşfet', tab: 'research' },
      { label: 'Ayarlar & Temalar', tab: 'settings' }
    ],
    followUps: [
      'Okuma kronometresi nerede?',
      'Güvenlik merkezi nerede?',
      '3D klasörleri nereden açarım?'
    ]
  },
  {
    id: 'rooms_create_star',
    title: 'Kitap Odaları, Oda Açma Hakkı ve Yıldızlı Okur (★)',
    phrases: [
      'oda nasil acilir', 'nasil kitap odasi acarim', 'oda olustur', 'neden oda acamiyorum',
      'oda hakki', 'oda kredisi', 'yildizli okur', 'yildizli kullanici', 'aylik kitap kulubu',
      'kilitli oda', 'oda ozellestir', 'kitap odalari nedir', 'kitap odasi'
    ],
    keywords: ['oda', 'odasi', 'odalar', 'kulup', 'yildizli', 'kredi', 'kilitli', 'oda hakki'],
    answer: (s) => {
      const credit = s.currentUser?.roomCredit ?? 0;
      const isAdmin = s.currentUser?.role === 'admin' || s.currentUser?.role === 'founder';
      const starText = s.currentUser?.isStarUser ? 'Evet (★ Yıldızlı Okur)' : 'Henüz değil';
      const clubInfo = s.monthlyClubRoom
        ? `\n• **Mevcut Aylık Kulüp Odası:** "${s.monthlyClubRoom.name}" (${s.monthlyClubRoom.isLocked ? `Kilitli — Açılış: ${s.monthlyClubRoom.unlockDate || `${s.monthlyClubRoom.countdownDays} gün sonra`}` : 'Tartışmaya Açık'}).`
        : '';

      return `**Kitap Odaları ve Oda Açma Kuralları:**\n\n• **Nasıl Kullanılır?** Sol menüden **Kitap Odaları** sekmesine girerek açık odalara katılabilir, mesaj yazabilir ve üstteki **AI Soru** / **Özetle** butonlarıyla yapay zeka moderatöründen destek alabilirsin.\n• **Kimler Yeni Oda Açabilir?**\n  - **Admin / Kurucu (Founder):** Kredi kısıtlaması olmadan sınırsız oda açabilir.\n  - **Normal Okurlar:** Oda açmak için **Yıldızlı Kullanıcı (★)** olup en az **1 oda kredisi** kazanmalıdır. Her yeni oda **1 kredi** harcar.\n• **Yıldızlı Okur (★) Şartı Nedir?** Aylık değerlendirmede **en az 900 dakika (15 saat) okuma** ve **en az 2 kitap tamamlama** kriterini sağlayan okurlara ★ rozeti ve **+1 oda açma hakkı** tanımlanır (aynı ay içinde mükerrer verilmez).\n• **Aylık Kitap Kulübü:** Yönetici tarafından seçilen ayın kitabı için açılır; okuma süresi boyunca oda **kilitli** kalır, ay sonunda (veya yönetici kilidi açtığında) tüm üyelerin tartışmasına açılır.\n• **Oda Özelleştirme:** Oda başlığı, ikonu, kapağı, açıklaması ve kuralları sağ üstteki ayar ikonundan düzenlenebilir.${clubInfo}\n\n**Senin Mevcut Durumun:** Rolün **${s.currentUser?.role || 'user'}** · Yıldızlı Okur: **${starText}** · Oda Kredin: **${isAdmin ? 'Sınırsız (Yönetici)' : credit}**`;
    },
    actions: [
      { label: 'Kitap Odalarına Git', tab: 'rooms' }
    ],
    followUps: [
      'Şu an hangi odalar var?',
      'Oda içi şifreleme (E2EE) nasıl açılır?',
      'Neden birebir özel mesaj (DM) yok?'
    ]
  },
  {
    id: 'dm_friends_policy',
    title: 'Özel Mesajlaşma (DM) Politikası ve Arkadaşlar',
    phrases: [
      'ozel mesaj var mi', 'dm var mi', 'dm atabilir miyim', 'mesajlasma var mi',
      'nasil mesaj atarim', 'mesaj atabilir miyim', 'mesaj nasil atilir', 'birine mesaj',
      'birebir mesaj', 'arkadasima mesaj', 'neden dm yok', 'arkadas ekle', 'takip et'
    ],
    keywords: ['dm', 'ozel mesaj', 'direkt mesaj', 'birebir', 'mesaj', 'arkadas', 'takip', 'istek'],
    answer: (s) =>
      `**Özel Mesaj (DM) Politikası & Arkadaşlık Sistemi:**\n\n• **Birebir DM Neden Yok?** Kenar'da dikkat dağıtan birebir özel mesajlaşma **bilinçli olarak kapalıdır** (*FriendsView* topluluk kuralı). Tüm edebi sohbetler ve kitap değerlendirmeleri yalnızca **Kitap Odaları** içinde toplulukla paylaşılır. Üstteki mesaj/kağıt uçak ikonu da doğrudan Kitap Odalarına açılır.\n• **Arkadaşlık & Takip:** **Daha Fazla > Okur & Yazar Rehberi** üzerinden okur ve yazarları bulup takip edebilir, profillerinden arkadaşlık isteği gönderebilirsin. Birbirini arkadaş ekleyenler **Canlı Okuma** ekranında birbirinin okuduğu kitabı ve sayfasını görebilir (gizlilik izni açıksa).\n\n**Senin Sosyal Durumun:** **${s.myFriends.length} arkadaş** · **${(s.currentUser?.followers || []).length} takipçi** · **${(s.currentUser?.following || []).length} takip** · Bekleyen **${s.pendingRequests.length}** arkadaşlık isteği.`,
    actions: [
      { label: 'Kitap Odalarına Git', tab: 'rooms' },
      { label: 'Okur & Yazar Rehberi', tab: 'profiles' }
    ],
    followUps: [
      'Şu an hangi odalar var?',
      'Canlı okuma nasıl çalışır?',
      'Gizlilik ayarlarımı nasıl değiştiririm?'
    ]
  },
  {
    id: 'feed_posts_stories',
    title: 'Ana Sayfa Akışı, Gönderi Oluşturma ve Hikayeler',
    phrases: [
      'nasil gonderi paylasilir', 'gonderi olustur', 'post nasil atilir', 'hikaye nasil eklenir',
      'story ekle', 'anketli hikaye', 'akis filtreleri', 'gonderi kaydet', 'alinti karti',
      'telif filtresi', 'tam sayfa tarama'
    ],
    keywords: ['akis', 'gonderi', 'post', 'paylas', 'hikaye', 'story', 'alinti', 'begeni', 'yorum', 'kaydet'],
    answer: (s) =>
      `**Ana Sayfa Akışı, Gönderiler ve Hikayeler:**\n\n• **Hikayeler (Stories):** Ana sayfa akışının en üstündeki yuvarlaklardan **Kenar AI**, yazarlar ve okurların hikayelerini izleyebilir, anketlere oy verebilirsin. En soldaki **Hikayen (+)** butonuna basarak atmosfer arka planı, ilgili kitap ve AI alıntısıyla kendi hikayeni paylaşabilirsin.\n• **Gönderi Oluşturma (+ Oluştur):** Sol menüdeki **Oluştur** butonuna veya akıştaki paylaşım kutusuna tıkla. İlgili kitabı, sayfa ilerlemeni, yıldız puanını, görsel arka planı, hashtag'leri ve konumu seçebilir; **AI Taslak Üreticisi** ile *Instagram Samimi, Şiirsel, Eleştirel* veya *Spoilersız* tonda metin hazırlatabilirsin.\n• **Etkileşim & Kaydetme:** Gönderiye çift tıklayarak beğenebilir, yorum yazabilir, sağdaki yer imi ikonuyla **Kaydedilenler** koleksiyonuna alabilir ve gönderi altından **Anlık AI Yorumu** üretebilirsin.\n• **Telif Moderasyonu:** Kitapların tam sayfa taramasını/korsan içeriğini (\`tam_sayfa\`, \`pdf_scan\` vb.) içeren görseller otomatik olarak engellenip yönetim moderasyon günlüğüne düşürülür.\n\n**Canlı Durum:** Akışta şu an **${s.posts.length} gönderi** ve **${s.stories.length} hikaye** bulunuyor; kayıtlı **${s.savedPostIds.length}** gönderin var.`,
    actions: [
      { label: 'Yeni Gönderi Oluştur', action: 'open_create_post' },
      { label: 'Ana Sayfaya Git', tab: 'feed' }
    ],
    followUps: [
      'Spoiler kalkanı nasıl çalışır?',
      'Yazar hesaplarının özellikleri neler?',
      'Kaydettiğim gönderileri nerede görürüm?'
    ]
  },
  {
    id: 'spoiler_shield',
    title: 'Spoiler (Sürprizbozan) Kalkanı ve Otomatik Tespit',
    phrases: [
      'spoiler nedir', 'spoiler kalkani', 'spoiler korumasi', 'surprizbozan',
      'spoiler nasil gizlenir', 'spoiler uyarisi'
    ],
    keywords: ['spoiler', 'surprizbozan', 'kalkan', 'bulanik', 'gizle'],
    answer: () =>
      `**Spoiler Kalkanı Nasıl Çalışır?**\n\n• **Gerçek Zamanlı AI Tespit (\`detectSpoilerRisk\`):** Hem gönderi oluştururken hem de Kitap Odalarında mesaj yazarken metninde *"finalde, sonunda, ölüyor, katil, ihanet, meğer, aslında, hayatta kalıyor"* gibi sürprizbozan ifadeler geçerse Kenar AI anında sarı bir uyarı çıkarır ve tek tıkla **Spoiler İşaretle** seçeneği sunar.\n• **Gönderi & İncelemelerde:** Spoiler olarak işaretlenen kısımlar kartlarda gizli/kalkanlı görünür; yalnızca okur isterse **"Spoiler İçeriği Göster"** butonuna basarak okuyabilir.\n• **Kitap Odalarında:** Spoiler işaretli mesajlar gizli baloncuk olarak gelir, tıklayan üye mesajı açar.\n• **Kitap Detayı AI Özeti:** Kitap detay modalındaki **Kenar AI Analizi** ise her zaman **spoilersız** çalışacak şekilde tasarlanmıştır.`,
    actions: [
      { label: 'Kitap Odalarına Git', tab: 'rooms' },
      { label: 'Yeni Gönderi Oluştur', action: 'open_create_post' }
    ],
    followUps: [
      'Oda içi mesajları nasıl şifrelerim?',
      'Telif moderasyonu nedir?'
    ]
  },
  {
    id: 'library_wishlist',
    title: 'Kişisel Kitaplığım, Raflar ve İstek Sepeti',
    phrases: [
      'kitapligim nerede', 'kitap nasil eklerim', 'sayfa nasil guncellenir', 'ilerleme kaydet',
      'istek sepeti', 'wishlist', 'okuyacagim listesi', 'raflar', 'okuduklarim'
    ],
    keywords: ['kitapligim', 'kitaplik', 'raf', 'istek sepeti', 'wishlist', 'ilerleme', 'sayfa guncelle'],
    answer: (s) =>
      `**Kişisel Kitaplığım & İstek Sepeti:**\n\n• **3 Ana Raf:** Sol menüdeki **Kitaplığım** sekmesinde kitapların **Okuyorum**, **Okudum** ve **Okuyacağım (İstek Sepeti)** olarak ayrılır. Tür filtresi, arama ve sıralama (isim, sayfa sayısı, puan) yapabilirsin.\n• **Kitap Ekleme & İstek Sepeti:** Keşfet'ten, akıştaki gönderilerden, bildirimlerden veya Kenar AI öneri kartlarından tek tıkla **Sepet / İstek Listene Ekle** diyerek bir kitabı *Okuyacağım* rafına alabilir, kitap detayından *Okuyorum* veya *Okudum* durumuna geçirebilirsin.\n• **Sayfa İlerlemesi Güncelleme:** *Okuyorum* rafındaki bir kitabın kartından **Sayfa Güncelle**'ye tıklayarak yeni sayfanı girebilir, istersen ilerlemeni otomatik gönderi olarak akışta paylaşabilirsin. Son sayfaya ulaştığında kitap otomatik **Okudum** rafına taşınır.\n\n**Senin Kitaplığın:** **${s.readingBooks.length}** okunuyor · **${s.completedBooks.length}** tamamlandı · **${s.wishlistBooks.length}** istek sepetinde.`,
    actions: [
      { label: 'Kitaplığıma Git', tab: 'library' },
      { label: 'Keşfet & Kitap Ara', tab: 'research' }
    ],
    followUps: [
      'Kitaplığımda şu an hangi kitaplar var?',
      'Profildeki 3D klasörler nasıl kullanılır?'
    ]
  },
  {
    id: 'profile_folders_calendar',
    title: 'Profil, 3D Kitap Klasörleri (Maks. 12) ve Okuma Takvimi',
    phrases: [
      '3d klasor', 'klasor nasil olusturulur', 'kac klasor', 'klasorler nerede',
      'okuma takvimi', 'takvim nasil kullanilir', 'profilimi nasil duzenlerim',
      'profil duzenle', 'kullanici adi degistir', 'ismimi degistir', 'hedefimi degistir',
      'avatar degistir', 'profil sekmeleri', 'kaydedilenler nerede'
    ],
    keywords: ['profil', 'klasor', '3d', 'takvim', 'kaydedilenler', 'avatar', 'bio', 'motto'],
    answer: (s) =>
      `**Profil, 3D Klasörler ve Okuma Takvimi:**\n\n• **Profil Sekmeleri:** Profilinde **Gönderiler**, **3D Klasörler**, **Okuma Listesi**, **Okuma Takvimi** ve **Kaydedilenler** sekmeleri bulunur.\n• **3D Kitap Klasörleri (Maks. 12 Adet):** Apple iOS renk paletinden (**12 renk**) seçim yaparak en fazla **12 adet özel klasör** oluşturabilir, okuduğun veya okumakta olduğun kitapları klasörlere ekleyip klasörler arasında taşıyabilirsin.\n• **Okuma Takvimi:** Profil > **Okuma Takvimi** sekmesinde ayın günlerine tıklayarak o gün okuduğun kitabı, sayfa sayısını ve günlük okuma notunu kaydedebilirsin (kitaplara özel renklerle işaretlenir).\n• **Profil Düzenleme & Avatar Moderasyonu:** **Profili Düzenle** ile ad, kullanıcı adı, motto, biyografi, yıllık hedef ve avatarını güncelleyebilirsin. Cihazdan yüklenen avatarlar otomatik içerik/güvenlik taramasından geçer.\n\n**Senin Profilin:** **${s.myFolders.length}/12** özel klasör · **${s.readingCalendarLogs.length}** takvim kaydı · **${s.savedPostIds.length}** kaydedilen gönderi.`,
    actions: [
      { label: 'Profilime Git', tab: 'profile' },
      { label: '3D Klasörleri Yönet', action: 'open_folders' }
    ],
    followUps: [
      'Klasörlerimde hangi kitaplar var?',
      'Gizlilik ayarlarımı nasıl değiştiririm?'
    ]
  },
  {
    id: 'timer_live_ambient',
    title: 'Okuma Kronometresi, Canlı Okuma ve Ortam Sesleri',
    phrases: [
      'kronometre nerede', 'kronometre nasil baslatilir', 'sayac', 'okuma suresi olc',
      'canli okuma nedir', 'arkadaslarim ne okuyor', 'ortam sesi', 'yagmur sesi',
      'somine sesi', 'kutuphane sesi', 'muzik'
    ],
    keywords: ['kronometre', 'sayac', 'timer', 'zamanlayici', 'okuma suresi', 'seans', 'canli okuma', 'ortam', 'yagmur', 'somine', 'ses'],
    answer: (s) => {
      const runningInfo = s.timerState?.isRunning
        ? `Şu an kronometre aktif (${Math.floor((s.timerState.seconds || 0) / 60)} dk ${(s.timerState.seconds || 0) % 60} sn).`
        : 'Şu an çalışan bir kronometre yok.';
      const ambientMap = { rain: 'Yağmur Sesi', fire: 'Şömine Çıtırtısı', night: 'Sakin Kütüphane' };
      const ambientText = s.activeAmbient ? `Açık (${ambientMap[s.activeAmbient] || s.activeAmbient})` : 'Kapalı';

      return `**Okuma Kronometresi, Canlı Okuma ve Ortam Sesleri:**\n\n• **Okuma Kronometresi:** Kitaplığım'dan, Ana Sayfa sağ kartından, Kitap Detayı'ndan veya **Canlı Okuma** ekranından istediğin kitabı seçip kronometreyi başlatabilirsin. Sayfayı yenilesen bile geçen süre korunur! Bitirdiğinde son sayfanı ve seans notunu girerek seansı **Okuma İstatistikleri**ne kaydedersin.\n• **Canlı Okuma (\`Daha Fazla > Canlı Okuma & Sesler\`):** Kendi senkronize kronometreni yönetir ve gizlilik izni açık olan arkadaşlarının şu an hangi kitabın kaçıncı sayfasında olduğunu canlı görürsün.\n• **Ortam Sesleri (Web Audio):** Hiçbir harici ses dosyasına ihtiyaç duymadan tarayıcıda üretilen **Yağmur Sesi**, **Şömine Çıtırtısı** ve **Sakin Kütüphane** atmosferlerini üst bardaki hoparlör butonundan veya canlı okuma alanından açıp kapatabilirsin.\n\n**Anlık Durum:** ${runningInfo} · Ortam Sesi: **${ambientText}**.`;
    },
    actions: [
      { label: 'Kronometreyi Aç', action: 'open_timer' },
      { label: 'Canlı Okumaya Git', tab: 'live_reading' },
      { label: 'Yağmur Sesini Aç/Kapat', action: 'toggle_ambient_rain' }
    ],
    followUps: [
      'Okuma istatistiklerim nasıl?',
      'Bugün ne kadar okudum?'
    ]
  },
  {
    id: 'stats_goals',
    title: 'Okuma İstatistikleri ve Yıllık Hedef',
    phrases: [
      'istatistikler nerede', 'istatistiklerim nerede', 'okuma hizi', 'yillik hedef',
      'seri nasil hesaplanir', 'grafikler', 'okuma analizi'
    ],
    keywords: ['istatistik', 'grafik', 'hedef', 'seri', 'streak', 'hiz', 'performans'],
    answer: (s) =>
      `**Okuma İstatistikleri (` + '`Daha Fazla > Okuma İstatistiklerim`' + `):**\n\n• **Zaman Kartları:** Bugünkü, bu haftaki, bu ayki ve toplam okuma süren ile en uzun okuma seansını gösterir.\n• **Grafikler:** Son 7 günlük okuma süreleri çubuk grafiği, **2026 Yıllık Kitap Hedefi** tamamlama yüzdesi ve en çok okuduğun edebi tür dağılımı yer alır.\n• **AI Okuma Koçu:** Kenar AI > *Edebiyat Quiz & Koç* sekmesinde saatlik ortalama sayfa okuma hızını ve sana özel haftalık meydan okumayı görebilirsin.\n\n**Senin Özetin:** Bugün **${s.todayMinutes} dk** · Toplam **${Math.round(s.totalMinutes / 60)} sa ${s.totalMinutes % 60} dk** · Seri **${s.currentUser?.streak || 0} gün** · Tamamlanan **${s.completedBooks.length}/${s.currentUser?.readingGoal || 30} kitap**.`,
    actions: [
      { label: 'İstatistiklere Git', tab: 'stats' }
    ],
    followUps: [
      'Okuma alışkanlığımı detaylı analiz et',
      'Bana 7 günlük okuma planı oluştur'
    ]
  },
  {
    id: 'security_encryption',
    title: 'Güvenlik, AES-256-GCM Şifreleme ve Yedekleme Merkezi',
    phrases: [
      'guvenlik merkezi', 'verilerim nasil korunuyor', 'sifreleme', 'aes 256',
      'sifreli kasa', 'okuma kasasi', 'parola degistir', 'pbkdf2', 'yedek nasil alinir',
      'kenar enc', 'oda sifreleme', 'e2ee', 'api anahtari guvende mi', 'xss'
    ],
    keywords: ['guvenlik', 'sifreleme', 'sifre', 'kasa', 'aes', 'pbkdf2', 'yedek', 'e2ee', 'xss', 'brute'],
    answer: () =>
      `**Güvenlik & Şifreleme Merkezi (` + '`Daha Fazla > Güvenlik & Şifreleme`' + `):**\n\n• **Şifreli Okuma Kasası (AES-256-GCM):** Kişisel gizli kitap notlarını yalnızca senin belirlediğin parolayla Web Crypto API üzerinden **AES-256-GCM + rastgele 12-byte IV** ile yerel olarak şifreleyip saklar; yanlış parolada kasa açılmaz.\n• **Oda İçi Uçtan Uca Şifreleme (E2EE):** Kitap Odaları'ndaki **Şifrele** butonundan odaya özel parola girerek mesajların ` + '`kenar_aes256gcm$v1$...`' + ` formatında şifreli gönderilmesini sağlayabilirsin.\n• **Şifreli Kütüphane Yedeği (` + '`.kenar.enc`' + `):** Kitaplığını, 3D klasörlerini ve okuma takvimini parolanla şifrelenmiş tek dosya olarak indirebilirsin.\n• **Parola & Hesap Güvenliği:** Parolalar **PBKDF2-HMAC-SHA256 (100.000 tur)** veya sunucuda Scrypt ile tuzlanarak özetlenir; 5 hatalı girişte **60 saniye** kilit uygulanır. Ayrıca DOM öncesi XSS temizliği, ` + '`javascript:`' + ` URL engelleme ve CSP/nosniff/DENY güvenlik başlıkları devrededir.\n• **AI Anahtar Kasası:** Tarayıcıya girdiğin Gemini/OpenAI anahtarı da cihaz içi AES-256-GCM kasasında şifreli tutulur.`,
    actions: [
      { label: 'Güvenlik Merkezini Aç', tab: 'security' }
    ],
    followUps: [
      'Gizlilik ayarlarımı nasıl yönetirim?',
      'Verilerim sunucuda mı tarayıcıda mı tutuluyor?'
    ]
  },
  {
    id: 'themes_appearance',
    title: 'Temalar, Karanlık Mod ve Renk Paletleri',
    phrases: [
      'tema nasil degisir', 'hangi temalar var', 'karanlik mod', 'koyu mod', 'aydinlik mod',
      'ozel renk', 'renk paleti', 'gorunum ayarlari', 'sepia', 'midnight'
    ],
    keywords: ['tema', 'karanlik', 'koyu', 'aydinlik', 'renk', 'palet', 'gorunum', 'sepia', 'midnight'],
    answer: (s) =>
      `**Temalar ve Görünüm Özelleştirme:**\n\n• **Hızlı Aydınlık / Karanlık Mod:** Üst bardaki Güneş/Ay ikonundan veya sol alttaki *Daha Fazla* menüsünden tek tıkla geçiş yapabilirsin.\n• **5 Tasarım Renk Paleti (\`Ayarlar & Temalar\`):** *Ana Tema (Ayçiçeği & Pudra)*, *Ana Tema Koyu Gece*, *Güneş & Mercan*, *Pastel Gökyüzü & Kum*, *Vintage Edebiyat & Toprak*.\n• **12 Klasik Okuma Teması:** *Minimal Light, Minimal Dark, Sepia, Paper, Midnight (OLED), Forest, Ocean, Lavender, Rose, Coffee, Monochrome, High Contrast*.\n• **Özel Tema:** Koyu zemin üzerinde istediğin **HEX vurgu rengini** seçerek kişisel temanı uygulayabilirsin.\n\n**Şu An Aktif Tema:** \`${s.theme}\``,
    actions: [
      { label: 'Ayarlar & Temalara Git', tab: 'settings' }
    ],
    followUps: [
      'Gizlilik ayarları nerede?',
      'Ortam sesleri nasıl açılır?'
    ]
  },
  {
    id: 'privacy_admin_visibility',
    title: 'Gizlilik Ayarları ve Yönetici Profili Kuralı',
    phrases: [
      'gizlilik ayarlari', 'profilimi gizle', 'okuma suremi gizle', 'canli durumu kapat',
      'yonetici profili neden gizli', 'admin profili gorunmuyor'
    ],
    keywords: ['gizlilik', 'gizle', 'gorunurluk', 'mahremiyet', 'yonetici profili'],
    answer: () =>
      `**Gizlilik Ayarları & Profil Görünürlüğü:**\n\n• **4 Gizlilik Kontrolü (\`Ayarlar > Gizlilik Ayarlarını Aç\` veya Profil > Kalkan ikonu):**\n  1. **Herkese Açık Profil** (kapatılırsa yalnızca takipçilerin profilini görür)\n  2. **Okuma Süremi Göster**\n  3. **Kütüphane Raflarımı Paylaş**\n  4. **Canlı Okuma Durumu** (arkadaşlarına anlık okuma rozetinin görünüp görünmeyeceği)\n• **Yönetici / Kurucu Profili Kuralı:** Kurucu ve yönetici hesaplarının profilleri diğer okurlara kapalıdır; okur rehberinde listelenmezler ve yalnızca ana akışta/resmi bildirilerde görünürler.`,
    actions: [
      { label: 'Gizlilik Ayarlarını Aç', action: 'open_privacy' },
      { label: 'Ayarlara Git', tab: 'settings' }
    ],
    followUps: [
      'Güvenlik & Şifreleme Merkezinde neler var?',
      'Roller (Kurucu, Admin, Yazar) nasıl çalışır?'
    ]
  },
  {
    id: 'beta_auth_invites',
    title: 'Kayıt, Giriş, Kurucu Hesabı ve Kapalı Beta Modu',
    phrases: [
      'kapali beta', 'davet kodu', 'nasil kayit olunur', 'nasil uye olunur', 'yas siniri',
      '18 yas', 'cikis yaparsam ne olur', 'nasil cikis yapilir', 'oturumu kapat', 'hesaptan cik', 'giris yap', 'beta basvuru'
    ],
    keywords: ['beta', 'davet', 'kayit', 'uye', 'giris', 'cikis', 'oturum', 'yas'],
    answer: (s) =>
      `**Kayıt, Giriş ve Hesap Güvenliği:**\n\n• **Detaylı Kayıt Paneli:** İlk açılışta herkesi **Kayıt Ol / Giriş Yap** ekranı karşılar (otomatik kurucu girişi veya demo ` + '`123456`' + ` şifresi kesinlikle kapalıdır). Kayıtta ad-soyad, kullanıcı adı, **18+ yaş**, e-posta, şifre tekrarı, parola gücü ölçümü, favori tür ve yıllık kitap hedefi seçilir.\n• **Kriptografik Parola Koruması:** Tüm şifreler istemcide **PBKDF2-HMAC-SHA256 (100.000 tur)**, sunucuda **Scrypt** ile tuzlanarak saklanır; 5 hatalı girişte geçici hesap kilidi uygulanır.\n• **Kurucu & Kapalı Beta Modu:** Kurucu hesabı ` + '`npm run create-founder`' + ` komutuyla güvenli şekilde yapılandırılır. Yönetici isterse Yönetim Paneli’nden *Kapalı Beta Kısıtlı Modu* açarak kayıtları yalnızca davet koduyla sınırlandırabilir.\n• **Çıkış & Geri Bildirim:** *Daha Fazla > Çıkış Yap* ile oturum kapatılır; hata veya öneriler *Daha Fazla > Geri Bildirim Gönder* üzerinden iletilir.\n\n**Sistem Durumu:** Sürüm \`${s.betaStatus?.appVersion || '0.1.0-beta'}\` · Mod: **${s.betaStatus?.restrictedMode ? 'Kapalı Beta (Davet Kodlu)' : 'Açık Normal Kayıt'}**.`,
    actions: [
      { label: 'Geri Bildirim Gönder', action: 'open_feedback' }
    ],
    followUps: [
      'Roller ve yönetim panelinde neler var?',
      'Verilerim nerede saklanıyor?'
    ]
  },
  {
    id: 'roles_authors_admin',
    title: 'Roller: Kurucu, Admin, Onaylı Yazar ve Yönetim Paneli',
    phrases: [
      'roller neler', 'kurucu nedir', 'founder', 'admin paneli', 'yonetim paneli',
      'yazar hesabi', 'onayli yazar', '1000 takipci', '100 begeni', 'yazar nasil olunur'
    ],
    keywords: ['rol', 'kurucu', 'founder', 'admin', 'yonetim', 'yazar', 'onayli'],
    answer: (s) => {
      const isAdmin = s.currentUser?.role === 'admin' || s.currentUser?.role === 'founder';
      return `**Kenar Rol Sistemi & Yönetim Paneli:**\n\n• **Rol Hiyerarşisi:** **Kurucu (Founder) > Admin (Yönetici) > Onaylı Yazar (★) > Yıldızlı Okur (★) > Okur**.\n• **Onaylı Yazar (` + '`author`' + `) Avantajları:** Yönetici tarafından yazar profili açılan veya yazarlığa yükseltilen hesaplara otomatik **1.000 takipçi** tanımlanır, kitap detayındaki yorumları ★ rozetiyle **en üstte** sabitlenir ve paylaştıkları yazar gönderilerine otomatik **100 beğeni** gelir.\n• **Yönetim Paneli (` + '`admin`' + `):** Yalnızca Admin ve Kurucu erişebilir. Kullanıcı askıya alma/aktifleştirme, oda yönetimi ve kilitli **Aylık Kitap Kulübü** başlatma, telif moderasyon kayıtlarını inceleme, yazar profili oluşturma, beta davet kodu üretme, beta geri bildirimlerini yönetme ve (sadece Kurucu için) admin atama/çıkarma işlemleri yapılır.\n\n**Senin Rolün:** \`${s.currentUser?.role || 'user'}\` ${isAdmin ? '(Yönetim Paneline erişimin açık).' : '(Standart/Okur erişimi).'}`;
    },
    actions: [],
    followUps: [
      'Sitedeki onaylı yazarlar kimler?',
      'Yıldızlı okur nasıl olunur?'
    ]
  },
  {
    id: 'community_founder_info',
    title: 'Topluluk Sayısı ve Site Kurucusu',
    phrases: [
      'kac kisi var', 'kac uye var', 'sitede kac kisi', 'siteyi kim yapti',
      'kurucusu kim', 'kim kurdu', 'kim yapti', 'sahibi kim', 'gelistiricisi kim',
      'kac okur var', 'toplulukta kac kisi'
    ],
    keywords: ['kac kisi', 'kac uye', 'kurucusu', 'kim yapti', 'kim kurdu', 'sahibi'],
    answer: (s) => {
      const otherCount = Math.max(0, s.users.length - 1);
      return `**Topluluk & Kurucu Bilgisi:**\n\n• **Gerçek Kayıtlı Hesaplar:** Platformdaki tüm sahte/örnek profiller kalıcı olarak kaldırılmıştır. Şu anda sistemde yalnızca gerçek kayıtlı **${s.users.length} hesap** (${otherCount} diğer okur, **${s.authors.length} onaylı yazar**) ve **${s.rooms.length} kitap odası** bulunuyor.\n• **Kurucu Hesabı:** Kenar’ın kurucusu gizlilik kuralı gereği herkese açık okur rehberinde listelenmez; yalnızca **Kurucu (Founder)** yetkili hesapta ve resmi duyurularda görünür (\`npm run create-founder\` ile yapılandırılır).\n• **İletişim / Geri Bildirim:** Hata veya öneri iletmek için **Daha Fazla > Geri Bildirim Gönder** menüsünü kullanabilirsin.`;
    },
    actions: [
      { label: 'Okur & Yazar Rehberi', tab: 'profiles' },
      { label: 'Geri Bildirim Gönder', action: 'open_feedback' }
    ],
    followUps: ['Bu sitede neler yapabilirim?', 'Onaylı yazarlar kimler?']
  },
  {
    id: 'upload_reading_books',
    title: 'Kitap Okuma ve Kendi Kitabını Ekleme',
    phrases: [
      'kitap nasil okurum', 'nasil kitap okurum', 'kitap yukleyebilir miyim',
      'kendi kitabimi ekleyebilir miyim', 'kitap ekleyebilir miyim', 'pdf yukle',
      'pdf var mi', 'ebook', 'e kitap', 'buradan kitap okunuyor mu', 'tam metin',
      'kitap indir'
    ],
    keywords: ['yukle', 'yukleyebilir', 'pdf', 'ebook', 'tam metin', 'okurum', 'ekleyebilir'],
    answer: (s) =>
      `**Kenar’da Kitap Okuma & Kendi Kitabını Takip Etme:**\n\n• **Tam Metin / PDF Yükleme Var mı?** **Hayır.** Kenar telif haklarına uyumlu bir **sosyal okuma takip ve kulüp** platformudur; içine korsan/telifli PDF veya tam kitap metni yüklenmez ve tarayıcıdan tam kitap okunmaz.\n• **Gerçek Kitabını Nasıl Takip Edersin?**\n  1. **Keşfet & Kitap Ara** ekranındaki **${s.uniqueBooks.length} benzersiz eserden** kitabını seçip *Okuyorum* rafına alabilirsin.\n  2. **Kronometre** ile gerçek okuma süreni ölçüp sayfa ilerlemeni kaydedebilirsin.\n  3. Katalogda olmayan bir kitabı okuyorsan **Profil > Okuma Takvimi** sekmesinde istediğin güne tıklayıp **kendi kitap adını serbestçe yazarak** sayfa ve not kaydı düşebilirsin!`,
    actions: [
      { label: 'Keşfet & Kitap Ara', tab: 'research' },
      { label: 'Profil & Takvim', tab: 'profile' }
    ],
    followUps: ['Katalogda kaç kitap var?', 'Okuma kronometresi nerede?']
  },
  {
    id: 'email_verification_flow',
    title: 'E-posta Doğrulama (OTP) ve Gerçek Mail Gönderimi',
    phrases: [
      'eposta onay', 'email onay', 'onay kodu', 'dogrulama kodu', 'kod gelmedi',
      'email dogrulama', 'emailjs', 'resend', 'eposta gelmedi', 'onay gonder'
    ],
    keywords: ['onay', 'dogrulama', 'emailjs', 'resend', 'otp', 'gelen kutusu'],
    answer: () =>
      `**E-posta Doğrulama Sistemi Nasıl Çalışır?**\n\n• **2 Adımlı Kayıt:** Yeni hesap açarken önce bilgileriniz ve benzersiz kullanıcı adınız kontrol edilir, ardından e-posta adresinize **6 haneli tek kullanımlık doğrulama kodu** oluşturulur (10 dk geçerli, 5 deneme limiti, 45 sn yeniden gönderim beklemesi).\n• **Gerçek E-posta Gönderimi:**\n  - **GitHub Pages (Statik Web):** Doğrulama adımındaki **⚙ E-posta Servisi** panelinden kendi **EmailJS** (*Service ID, Template ID, Public Key*) bilgilerinizi girdiğinizde gerçek e-posta gönderilir.\n  - **Backend Modu (\`server/\`):** \`RESEND_API_KEY\` veya \`EMAILJS_*\` ortam değişkenleri tanımlandığında sunucu gerçek e-posta gönderir.\n• **Anahtar Girilmemişse:** Sistem sahte "gönderildi" mesajı vermez; dürüstçe **Sanal Gelen Kutusu (Test Önizleme)** uyarısı göstererek doğrulama kodunu ekranda sunar.`,
    actions: [],
    followUps: ['Hesabım nasıl oluşturulur?', 'Güvenlik & şifreleme nasıl çalışır?']
  },
  {
    id: 'account_recovery_deletion_clean_profile',
    title: 'Şifre Sıfırlama, Hesap Silme ve Temiz Profil Politikası',
    phrases: [
      'sifremi unuttum', 'sifre unuttum', 'parolami unuttum', 'hesabimi nasil silerim',
      'hesap silme', 'hesabi sil', 'ornek profil', 'rastgele profil', 'rastgele fotograf',
      'profil fotografi', 'bos profil', 'sifir profil', 'hesaba giris yapamiyorum'
    ],
    keywords: ['unuttum', 'hesap sil', 'silme', 'silerim', 'ornek profil', 'rastgele', 'bos profil'],
    answer: () =>
      `**Şifre Kurtarma, Hesap Silme ve Temiz Profil Kuralı:**\n\n• **Temiz Başlangıç (Örnek / Rastgele Profil Yok):** Yeni açılan **hiçbir hesaba** başkasının stok fotoğrafı, örnek biyografi, sahte okuma serisi veya sahte kitap atanmaz. Her yeni kullanıcı **kendi seçtiği kullanıcı adı**, **0 günlük seri / 0 dk okuma** ve **kendi baş harflerinden üretilen kişisel SVG avatar** ile başlar (dilerse kendi fotoğrafını yükler).\n• **Şifremi Unuttum:** Giriş yapmışsan **Güvenlik & Şifreleme** merkezinden şifreni PBKDF2-HMAC-SHA256 ile değiştirebilirsin. Statik (GitHub Pages) modunda merkezi sunucu olmadığı için şifresini tamamen unutan kullanıcılar tarayıcı verilerini temizleyip yeniden kayıt olabilir veya kurucuyla iletişime geçebilir.\n• **Hesap Silme:** Çıkış için **Daha Fazla > Çıkış Yap** kullanılır. Tüm yerel hesap/kütüphane verilerini kalıcı silmek için tarayıcıda site verilerini (localStorage) temizleyebilir; sunucu modunda yöneticiden kalıcı silme talep edebilirsin.`,
    actions: [
      { label: 'Güvenlik & Şifreleme', tab: 'security' },
      { label: 'Profilime Git', tab: 'profile' }
    ],
    followUps: ['Profilimi nasıl düzenlerim?', 'E-posta doğrulama nasıl çalışır?']
  },
  {
    id: 'ai_studio_api',
    title: 'Kenar AI 2.0: Akıllı Ajan, Karşılaştırma ve API Motoru',
    phrases: [
      'kenar ai nasil calisir', 'yapay zeka nasil calisir', 'api anahtari', 'gemini bagla',
      'openai bagla', 'groq bagla', 'openrouter bagla', 'api motoru', 'kitap fali nedir', 'ruh hali eslestirici', 'edebiyat quiz',
      'rastgele cevap', 'sacma cevap', 'neden sacma', 'ai duzelt', 'ai bozuk', 'sen kimsin', 'neler yapabiliyorsun', 'komutlar'
    ],
    keywords: ['kenar ai', 'api', 'gemini', 'openai', 'groq', 'openrouter', 'kitap fali', 'quiz', 'yarisma', 'sacma cevap'],
    answer: () =>
      `**Kenar AI 2.0 — Akıllı Ajan & Edebiyat Stüdyosu:**\n\n• **Canlı Site Komutları (Ajan Modu):** Sohbetten doğrudan işlem yaptırabilirsin:\n  - *"Dune'u istek sepetime ekle"* / *"1984'ü okudum olarak işaretle"*\n  - *"Dune'da 120. sayfadayım"* / *"Kronometreyi başlat"*\n  - *"Karanlık moda geç"* / *"Yağmur sesini aç"* / *"Hedefimi 40 kitap yap"*\n  - *"Felsefe Seçkim adında klasör oluştur"*\n• **Edebiyat Araçları:** Çoklu kitap karşılaştırma (*"Dune ile 1984'ü karşılaştır"*), okuma süresi hesaplayıcı (*"Günde 30 sayfayla Dune kaç günde biter?"*), tekrar etmeyen kitap önerileri, **Alıntı & Plan Atölyesi** ve çoklu sohbet geçmişi.\n• **Canlı LLM Bağlantısı (\`API Motoru\`):** **OpenRouter (ücretsiz \`:free\` modeller)**, **Groq (Llama 3.3 70B ücretsiz katman)**, **Google Gemini** veya **OpenAI** anahtarını ekleyebilirsin (AES-256-GCM şifreli saklanır).`,
    actions: [
      { label: 'Kitap Falını Dene', action: 'ai_tab_mood' },
      { label: 'Alıntı & Plan Atölyesi', action: 'ai_tab_workshop' },
      { label: 'API Motorunu Aç', action: 'ai_tab_settings' }
    ],
    followUps: [
      'Dune ile 1984\'ü karşılaştır',
      'Günde 25 sayfayla Dune kaç günde biter?',
      'Yağmur sesini aç'
    ]
  },
  {
    id: 'mobile_backend_storage',
    title: 'Mobil Uygulama, Veri Saklama ve Teknik Altyapı',
    phrases: [
      'mobil uygulama var mi', 'telefon', 'android', 'ios', 'apk', 'expo',
      'veriler nerede tutuluyor', 'localstorage', 'backend var mi', 'sunucu',
      'ucretli mi', 'ucretsiz mi', 'github pages', 'internetsiz'
    ],
    keywords: ['mobil', 'android', 'ios', 'telefon', 'apk', 'expo', 'backend', 'sunucu', 'localstorage', 'veri', 'ucret', 'statik'],
    answer: () =>
      `**Mobil Uygulama, Veri Saklama ve Altyapı:**\n\n• **Ücretsiz mi?** Evet, Kenar açık/kapalı beta yapısında tamamen ücretsiz bir okuma kulübüdür; ücretli abonelik veya ödeme duvarı yoktur.\n• **Mobil Uygulama (\`mobile/\`):** Projede **Expo / React Native** ile geliştirilmiş iOS & Android uygulaması da bulunur (Ana Akış, Düşünceler, Canlı Okuma, Kitaplık, Profil, Odalar ve Beta Kapısı ekranlarıyla).\n• **Veriler Nerede Saklanıyor?**\n  - **GitHub Pages / Statik Web Modunda:** Sunucuya ihtiyaç duymadan tüm kullanıcı, kitaplık, klasör, gönderi, oda ve seans verilerin tarayıcındaki ` + '`localStorage`' + ` içinde (hassas notlar ve AI anahtarları **AES-256-GCM** şifreli olarak) saklanır; verilerini Güvenlik Merkezi'nden ` + '`.kenar.enc`' + ` olarak dışa aktarabilirsin.\n  - **Backend Modunda (\`server/\`):** Express API (` + '`/api/auth`, `/api/beta`, `/api/rooms`, `/api/ai/chat`' + `) ile web ve mobil istemciler ortak veritabanında senkronize çalışabilir.`,
    actions: [
      { label: 'Güvenlik & Yedekleme', tab: 'security' }
    ],
    followUps: [
      'Şifreli yedek nasıl indirilir?',
      'API Motoru ayarları nasıl yapılır?'
    ]
  },
  {
    id: 'notifications_feedback_reviews',
    title: 'Bildirimler, Kitap İncelemeleri ve Beta Geri Bildirim',
    phrases: [
      'bildirimler nerede', 'bildirim ayar', 'tumunu okundu say',
      'geri bildirim', 'hata bildir', 'sorun bildir', 'bug bildir',
      'kitap nasil puanlanir', 'kitaba puan ver', 'inceleme nasil yazilir', 'yorum nasil yazilir'
    ],
    keywords: ['bildirim', 'geri bildirim', 'hata', 'bug', 'inceleme', 'puanla', 'degerlendirme'],
    answer: (s) =>
      `**Bildirimler, Kitap Değerlendirmeleri ve Geri Bildirim:**\n\n• **Bildirimler:** Sol menüdeki kalp/zil alanından (mobilde üst bar kalp ikonu) takip, beğeni, yorum, arkadaşlık isteği ve Aylık Kitap Kulübü bildirimlerini görürsün. Kitap bildirimlerinden tek tıkla **İstek Listene Ekle** yapabilir veya *Tümünü Okundu Say* diyebilirsin (şu an **${s.unreadNotifs.length}** okunmamış bildirimin var).\n• **Kitap Puanlama & İnceleme:** Herhangi bir kitaba tıklayıp **İncelemeler** sekmesinden yıldız puanı ve spoilersız/spoilerlı yorum ekleyebilirsin. Onaylı yazarların değerlendirmeleri en üstte sabitlenir.\n• **Hata & Geri Bildirim Gönderme:** *Daha Fazla > Geri Bildirim Gönder* menüsünden ekran seçerek ve isteğe bağlı ekran görüntüsü ekleyerek doğrudan kurucuya/yöneticiye rapor iletebilirsin.`,
    actions: [
      { label: 'Geri Bildirim Gönder', action: 'open_feedback' },
      { label: 'Keşfet & Kitap Ara', tab: 'research' }
    ],
    followUps: ['Bu sitede neler yapabilirim?', 'Bildirimlerim neler?']
  },
  {
    id: 'discover_research_folders',
    title: 'Keşfet, Doğal Dil Arama ve Kategori Klasörleri',
    phrases: [
      'kesfet nasil calisir', 'kitap nasil aranir', 'arastirma klasorleri',
      'kategori klasorleri', 'dogal dil arama', 'kitap detayi'
    ],
    keywords: ['kesfet', 'ara', 'arama', 'kategori', 'arastirma', 'benzer kitaplar'],
    answer: (s) =>
      `**Keşfet & Kitap Arama (` + '`research`' + `):**\n\n• **Doğal Dil Arama:** Üstteki arama çubuğuna sadece kitap/yazar adı değil; *"kısa hüzünlü türk romanı"*, *"felsefe"* veya *"uzay"* gibi tarifler yazabilirsin.\n• **Kategori Çipleri:** *Tümü, Türk Edebiyatı, Dünya Klasikleri, Bilim Kurgu & Distopya, Felsefe & Psikoloji* ve *Tek Akşamlık (<180 sf)*.\n• **6 Büyük Kategori Klasörü:** *Klasör Görünümü*ne geçerek *Bu Yılın En Çok Okunanları, Türk Edebiyatı, Dünya Klasikleri, Bilim Kurgu & Fantastik, Kişisel Gelişim* ve *Felsefe & Şiir* raflarını açabilirsin.\n• **Kitap Detayı:** Her kitapta sayfa sayısı, puan, tahmini okuma saati, spoilersız AI analizi, tartışma soruları, benzer 3 kitap önerisi ve okur/yazar yorumları yer alır.\n\n**Katalog Özeti:** Toplam **${s.uniqueBooks.length}** farklı kitap.`,
    actions: [
      { label: 'Keşfet Ekranına Git', tab: 'research' }
    ],
    followUps: [
      'Sitede hangi tür kitaplar var?',
      'En yüksek puanlı kitaplar hangileri?'
    ]
  }
];

/**
 * Canlı LLM'e (Gemini / OpenAI / Server) gönderilecek tam site + canlı durum promptunu üretir
 */
export function buildLLMSystemPrompt(snapshot, matchedBooks = []) {
  const user = snapshot.currentUser;
  const readingSummary = snapshot.readingBooks.length > 0
    ? snapshot.readingBooks.map(x => `${x.book.title} (${x.currentPage || 0}/${x.book.pages} sf.)`).join(', ')
    : 'Yok';
  const completedSummary = snapshot.completedBooks.length > 0
    ? snapshot.completedBooks.slice(0, 8).map(x => x.book.title).join(', ')
    : 'Yok';
  const wishlistSummary = snapshot.wishlistBooks.length > 0
    ? snapshot.wishlistBooks.slice(0, 6).map(x => x.book.title).join(', ')
    : 'Yok';
  const roomSummary = snapshot.rooms.slice(0, 8)
    .map(r => `${r.name || r.title} (${(r.members || []).length} üye${r.isLocked ? ', Kilitli' : ''})`)
    .join('; ');
  const folderSummary = snapshot.myFolders.length > 0
    ? snapshot.myFolders.map(f => `${f.name} (${(f.bookIds || []).length} kitap)`).join(', ')
    : 'Yok';
  const catSummary = Object.entries(snapshot.categoryCounts)
    .map(([k, v]) => `${k}: ${v}`)
    .join(', ');
  const matchedCatalog = matchedBooks.length > 0
    ? matchedBooks.map(m => `${m.book.title} - ${m.book.author} (${m.book.pages} sf., ${m.book.genre}, ★${m.book.rating}): ${m.book.description || ''}`).join(' | ')
    : 'Doğrudan kitap araması yok';

  return `Sen Kenar Kitap Kulübünün resmi yapay zeka asistanısın ("Kenar AI").
Kullanıcının siteyle, özelliklerle, kendi hesabıyla, odalarla, kitaplarla ve kurallarla ilgili HER sorusuna yalnızca aşağıdaki GERÇEK bilgilere dayanarak net, doğru, samimi ve Türkçe yanıt ver. Bilmediğin bir özelliği asla uydurma.

[KENAR SİTE MİMARİSİ & KURALLAR]
- Platform: Instagram tarzı görsel/sosyal kitap kulübü (Web React+Vite + opsiyonel Express backend + Expo React Native mobil app). Ücretsizdir.
- Sekmeler: Ana Sayfa (feed: Hikayeler + anketler + gönderiler + AI yorumları + kaydetme), Keşfet & Kitap Ara (research: doğal dil arama + 6 araştırma klasörü), Kitaplığım (library: Okuyorum/Okudum/Okuyacağım rafları), Kitap Odaları (rooms), Kenar AI (ai: Sohbet, Ruh Hali Eşleştirici/Kitap Falı, Edebiyat Quiz & Koç, API Motoru), Profil (profile: Gönderiler, 3D Klasörler maks 12 adet Apple iOS renkli, Okuma Listesi, Okuma Takvimi, Kaydedilenler), Canlı Okuma (live_reading), Okuma İstatistiklerim (stats), Okur & Yazar Rehberi (profiles), Güvenlik & Şifreleme (security), Ayarlar & Temalar (settings: 5 doküman paleti + 12 klasik tema + özel hex renk), Yönetim Paneli (admin: sadece admin/founder).
- Özel Mesaj (DM) Yoktur: Dikkat dağıtmamak için birebir DM kapalıdır; tüm sohbetler Kitap Odalarında yapılır.
- Oda Açma & Yıldızlı Okur (★): Admin/Founder sınırsız oda açabilir. Normal okurlar aylık en az 900 dk (15 saat) okuma ve 2 kitap bitirme şartıyla Yıldızlı Kullanıcı (★) olup +1 oda kredisi kazanmalıdır. Aylık Kulüp Odaları okuma süresi boyunca kilitli olur.
- Güvenlik: AES-256-GCM şifreli okuma kasası, oda içi isteğe bağlı E2EE şifreleme, .kenar.enc şifreli kütüphane yedeği, PBKDF2-HMAC-SHA256 (100.000 tur) parola özeti, 5 hatalı girişte 60 sn kilit, XSS/URL temizliği, otomatik Spoiler Kalkanı ve tam sayfa tarama telif moderasyonu.
- Kronometre & Ortam Sesleri: Kitap okuma kronometresi seansları ve sayfa ilerlemesini kaydeder; üst barda Web Audio API ile Yağmur, Şömine ve Kütüphane sesleri sentezlenir.
- Kayıt & Güvenlik: İlk açılışta detaylı normal Kayıt Ol / Giriş Yap ekranı açılır (18+ yaş, PBKDF2/Scrypt parola özeti; demo/123456 girişleri ve otomatik kurucu oturumu kapalıdır). Yönetici isterse Kapalı Beta davet kodu kısıtlamasını açabilir. Onaylı Yazar hesaplarına otomatik 1.000 takipçi ve gönderilerine 100 beğeni tanımlanır. Yönetici/Kurucu profilleri gizlidir.

[CANLI KULLANICI & TOPLULUK DURUMU]
- Aktif Kullanıcı: ${user?.fullName || 'Okur'} (@${user?.username || 'okur'}), Rol: ${user?.role || 'user'}, Yıldızlı Okur: ${user?.isStarUser ? 'Evet' : 'Hayır'}, Oda Kredisi: ${user?.roomCredit ?? 0}, Seri: ${user?.streak || 0} gün, Yıllık Hedef: ${snapshot.completedBooks.length}/${user?.readingGoal || 30} kitap, Bugün: ${snapshot.todayMinutes} dk (Hedef ${user?.todayGoalMinutes || 30} dk), Toplam Okuma: ${snapshot.totalMinutes} dk, Hız: ~${snapshot.avgPagesPerHour} sf/saat.
- Şu An Okuyor: ${readingSummary}
- Tamamlanan Kitaplar (${snapshot.completedBooks.length}): ${completedSummary}
- İstek Sepeti (${snapshot.wishlistBooks.length}): ${wishlistSummary}
- Özel 3D Klasörler (${snapshot.myFolders.length}/12): ${folderSummary}
- Takvim Kayıtları: ${snapshot.readingCalendarLogs.length}, Kaydedilen Gönderi: ${snapshot.savedPostIds.length}, Okunmamış Bildirim: ${snapshot.unreadNotifs.length}, Arkadaş: ${snapshot.myFriends.length}
- Aktif Tema: ${snapshot.theme}, Ortam Sesi: ${snapshot.activeAmbient || 'Kapalı'}, Kronometre: ${snapshot.timerState?.isRunning ? 'Çalışıyor' : 'Duraklatıldı/Kapalı'}.
- Katalog: ${snapshot.uniqueBooks.length} benzersiz kitap (${catSummary}).
- Odalar (${snapshot.rooms.length}): ${roomSummary}
- İlgili Katalog Eşleşmeleri: ${matchedCatalog}`;
}

/**
 * Katalogda doğrudan kitap başlığı veya yazar adı eşleştirmesi yapar (stopword temizlenmiş)
 */
export function findCatalogEntities(query, books = []) {
  const qNorm = normalizeTurkish(query);
  if (!qNorm || !books.length) return { matchedByTitle: [], matchedByAuthor: [], authorName: null };

  const uniqueBooks = deduplicateBooks(books);
  const queryTokens = qNorm
    .split(' ')
    .filter(t => t.length >= 2 && !SEARCH_STOPWORDS.has(t));

  // Önce yazar eşleşmesi kontrol et
  const authorCounts = new Map();
  for (const b of uniqueBooks) {
    const aNorm = normalizeTurkish(b.author);
    if (!aNorm) continue;
    // Tam yazar adı soruda geçiyorsa (en az 2 kelimelik yazar adı veya tekil soyad/ad)
    const aParts = aNorm.split(' ').filter(p => p.length >= 4);
    const fullMatch = aNorm.length >= 4 && qNorm.includes(aNorm);
    const strongPartMatch =
      aParts.length >= 2 &&
      aParts.some(part => hasWholeWordOrStem(qNorm, part) && part.length >= 5);

    if (fullMatch || strongPartMatch) {
      authorCounts.set(b.author, (authorCounts.get(b.author) || 0) + (fullMatch ? 10 : 5));
    }
  }

  let matchedAuthorName = null;
  let matchedByAuthor = [];
  if (authorCounts.size > 0) {
    matchedAuthorName = [...authorCounts.entries()].sort((a, b) => b[1] - a[1])[0][0];
    matchedByAuthor = uniqueBooks.filter(b => b.author === matchedAuthorName);
  }

  // Kitap başlığı eşleşmesi
  const titleHits = [];
  for (const b of uniqueBooks) {
    const tNorm = normalizeTurkish(b.title);
    if (!tNorm) continue;

    let score = 0;
    if (tNorm.length >= 3 && hasWholeWordOrStem(qNorm, tNorm)) {
      score = tNorm.length >= 6 ? 100 : 80;
    } else {
      const titleTokens = tNorm.split(' ').filter(t => t.length >= 3 && !SEARCH_STOPWORDS.has(t));
      if (titleTokens.length >= 2) {
        const hitCount = titleTokens.filter(tt => queryTokens.some(qt => qt === tt || (qt.length >= 5 && tt.startsWith(qt.slice(0, 5))))).length;
        if (hitCount === titleTokens.length) {
          score = 85;
        } else if (hitCount >= 2 && hitCount >= Math.ceil(titleTokens.length * 0.6)) {
          score = 55;
        }
      }
    }

    // "yabanci" gibi tek kelimelik başlıkların "yabanci yazarlar / yabanci kitaplar" cümlesinde yanlış tetiklenmesini engelle
    if (tNorm === 'yabanci' && (qNorm.includes('yabanci yazar') || qNorm.includes('yabanci edebiyat') || qNorm.includes('yabanci kitap')) && !qNorm.includes('camus')) {
      score = 0;
    }
    if (tNorm === 'korluk' && qNorm.includes('korluk') === false) {
      score = 0;
    }

    if (score > 0) {
      titleHits.push({ book: b, score });
    }
  }

  titleHits.sort((a, b) => b.score - a.score);
  return {
    matchedByTitle: titleHits.slice(0, 5).map(h => h.book),
    matchedByAuthor: matchedByAuthor.slice(0, 8),
    authorName: matchedAuthorName
  };
}

function formatBookDetailsReply(book, snapshot) {
  const ub = snapshot.currentUser
    ? (snapshot.readingBooks.find(x => x.book.id === book.id) ||
       snapshot.completedBooks.find(x => x.book.id === book.id) ||
       snapshot.wishlistBooks.find(x => x.book.id === book.id))
    : null;

  let userStatusText = 'Henüz kitaplığında değil (aşağıdaki karttan İstek Sepetine ekleyebilir veya İncele diyebilirsin).';
  if (ub) {
    if (ub.status === 'reading') userStatusText = `Şu an okuyorsun (${ub.currentPage || 0} / ${book.pages} sayfa).`;
    else if (ub.status === 'read' || ub.status === 'completed') userStatusText = 'Bu kitabı tamamladın (Okudum rafında).';
    else if (ub.status === 'to_read') userStatusText = 'İstek sepetinde (Okuyacağım rafında).';
  }

  const bookReviews = (snapshot.reviews || []).filter(r => r.bookId === book.id && !r.isSpoiler);
  const estHours = Math.max(1, Math.round((book.pages || 250) / 38));
  const reviewSnippet = bookReviews.length > 0
    ? `\n• **Kulüp Yorumu:** "${bookReviews[0].content}"`
    : '';

  return `📖 **${book.title}** — *${book.author}*\n\n• **Tür / Kategori:** ${book.genre || book.category || 'Edebiyat'}\n• **Sayfa & Okuma Süresi:** ${book.pages || '?'} sayfa (~${estHours} saat)\n• **Kulüp Puanı:** ★ ${book.rating || 4.7} (${(book.readersCount || 0).toLocaleString('tr-TR')} okur)\n• **Konu (Spoilersız):** ${book.description || 'Katalog açıklaması bulunmuyor.'}\n• **Kitaplığındaki Durumu:** ${userStatusText}${reviewSnippet}`;
}

function resolvePreviousBookFromHistory(history = [], books = []) {
  if (!Array.isArray(history) || history.length === 0) return null;
  for (let i = history.length - 1; i >= 0; i--) {
    const msg = history[i];
    if (msg.recommendedBooks && msg.recommendedBooks.length === 1) {
      return msg.recommendedBooks[0].book || msg.recommendedBooks[0];
    }
    if (msg.role === 'assistant' && msg.text) {
      const entities = findCatalogEntities(msg.text, books);
      if (entities.matchedByTitle.length === 1) return entities.matchedByTitle[0];
    }
  }
  return null;
}

function matchSiteKnowledgeTopics(qNorm) {
  const scored = [];

  for (const topic of SITE_KNOWLEDGE_TOPICS) {
    let score = 0;
    let phraseMatched = false;

    for (const phrase of topic.phrases) {
      const pNorm = normalizeTurkish(phrase);
      if (pNorm && qNorm.includes(pNorm)) {
        phraseMatched = true;
        score += 35 + pNorm.split(' ').length * 6;
      }
    }

    let keywordHits = 0;
    for (const kw of topic.keywords) {
      if (hasWholeWordOrStem(qNorm, kw)) {
        keywordHits += 1;
        score += kw.length >= 5 ? 14 : 10;
      }
    }

    // Tek kelimelik zayıf eşleşmelerin alakasız sohbet sorularını ele geçirmesini önle
    if (phraseMatched || (keywordHits >= 2 && score >= 28)) {
      scored.push({ topic, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored;
}

function collectSeenBookIds(history = []) {
  const seen = new Set();
  if (!Array.isArray(history)) return seen;
  for (const msg of history) {
    if (Array.isArray(msg?.recommendedBooks)) {
      for (const item of msg.recommendedBooks) {
        const id = item?.book?.id || item?.id;
        if (id) seen.add(id);
      }
    }
  }
  return seen;
}

/**
 * Doğal Türkçe komutları canlı site aksiyonlarına dönüştüren Akıllı Ajan Ayrıştırıcısı
 */
function detectAgentCommand(rawPrompt, qNorm, snapshot, catalogEntities) {
  const primaryBook = catalogEntities.matchedByTitle[0] || null;
  const activeBook = snapshot.readingBooks[0]?.book || null;

  // A) Tema değiştirme
  const asksThemeChange =
    qNorm.includes('mod') || qNorm.includes('tema') || qNorm.includes('gorunum');
  const wantsSwitch =
    qNorm.includes('gec') || qNorm.includes('ac') || qNorm.includes('yap') || qNorm.includes('uygula') || qNorm.includes('degistir');
  if (asksThemeChange && wantsSwitch && !qNorm.includes('nasil') && !qNorm.includes('hangi')) {
    const themeMap = [
      { keys: ['karanlik', 'koyu', 'dark'], value: 'dark', label: 'Karanlık Mod' },
      { keys: ['aydinlik', 'acik', 'light'], value: 'light', label: 'Aydınlık Mod' },
      { keys: ['sepia', 'sepya'], value: 'sepia', label: 'Sepia Okuma Teması' },
      { keys: ['midnight', 'gece oled', 'oled'], value: 'midnight', label: 'Midnight (OLED) Teması' },
      { keys: ['forest', 'orman'], value: 'forest', label: 'Forest (Orman) Teması' },
      { keys: ['ocean', 'okyanus'], value: 'ocean', label: 'Ocean (Okyanus) Teması' },
      { keys: ['paper', 'kagit'], value: 'paper', label: 'Paper (Kağıt) Teması' },
      { keys: ['coffee', 'kahve'], value: 'coffee', label: 'Coffee (Kahve) Teması' }
    ];
    for (const t of themeMap) {
      if (t.keys.some(k => qNorm.includes(k))) {
        return {
          reply: `🎨 **${t.label}** hemen etkinleştirildi! Görünümü dilediğin zaman *Ayarlar & Temalar* sekmesinden de değiştirebilirsin.`,
          recommendedBooks: [],
          actions: [{ label: 'Ayarlar & Temalar', tab: 'settings' }],
          agentCommand: { type: 'set_theme', theme: t.value, label: t.label },
          executedSummary: `Tema değiştirildi: ${t.label}`,
          followUps: ['Aydınlık moda geç', 'Yağmur sesini aç', 'Okuma raporumu göster'],
          mode: 'kenar-agent-ai',
          confidence: 'high'
        };
      }
    }
  }

  // B) Ortam sesi aç / kapat
  if (
    (qNorm.includes('yagmur') || qNorm.includes('somine') || qNorm.includes('kutuphane ses') || qNorm.includes('ortam ses')) &&
    (qNorm.includes('ac') || qNorm.includes('kapat') || qNorm.includes('baslat') || qNorm.includes('durdur')) &&
    !qNorm.includes('nasil') &&
    !qNorm.includes('nerede')
  ) {
    if (qNorm.includes('kapat') || qNorm.includes('durdur')) {
      return {
        reply: '🔇 Ortam sesi kapatıldı. Sessiz okumanın tadını çıkar!',
        recommendedBooks: [],
        actions: [{ label: 'Canlı Okuma', tab: 'live_reading' }],
        agentCommand: { type: 'ambient_sound', sound: 'off', label: 'Ortam sesi kapatıldı' },
        executedSummary: 'Ortam sesi kapatıldı',
        followUps: ['Yağmur sesini aç', 'Şömine sesini aç'],
        mode: 'kenar-agent-ai',
        confidence: 'high'
      };
    }
    const soundObj = qNorm.includes('somine')
      ? { id: 'fire', label: 'Şömine Çıtırtısı' }
      : qNorm.includes('kutuphane')
      ? { id: 'night', label: 'Sakin Kütüphane' }
      : { id: 'rain', label: 'Yağmur Sesi' };
    return {
      reply: `🎧 **${soundObj.label}** başlatıldı! İstersen üst bardaki hoparlör simgesinden de kontrol edebilirsin.`,
      recommendedBooks: [],
      actions: [{ label: 'Canlı Okuma', tab: 'live_reading' }],
      agentCommand: { type: 'ambient_sound', sound: soundObj.id, label: soundObj.label },
      executedSummary: `${soundObj.label} açıldı`,
      followUps: ['Ortam sesini kapat', 'Kronometreyi başlat'],
      mode: 'kenar-agent-ai',
      confidence: 'high'
    };
  }

  // C) Yıllık okuma hedefi güncelleme
  const goalMatch = qNorm.match(/(?:yillik\s+)?(?:okuma\s+)?hedef(?:imi|im)?\s+(\d{1,3})\s*(?:kitap)?\s*(?:yap|olsun|olarak|guncelle|ayarla)/);
  if (goalMatch) {
    const goalNum = Math.min(365, Math.max(1, parseInt(goalMatch[1], 10)));
    return {
      reply: `🎯 Yıllık okuma hedefin **${goalNum} kitap** olarak güncellendi! İstatistikler ekranında ilerlemeni anlık takip edebilirsin.`,
      recommendedBooks: [],
      actions: [{ label: 'İstatistiklerime Git', tab: 'stats' }],
      agentCommand: { type: 'set_goal', goal: goalNum },
      executedSummary: `Yıllık hedef: ${goalNum} kitap`,
      followUps: ['Okuma istatistiklerim ne?', 'Bana kitap öner'],
      mode: 'kenar-agent-ai',
      confidence: 'high'
    };
  }

  // D) 3D klasör oluşturma
  const folderMatch = rawPrompt.match(/["'“”]?([^"'“”\n]{2,36}?)["'“”]?\s+(?:ad[iı]nda|[iİ]sminde)\s+(?:bir\s+)?(?:3d\s+)?klas[oö]r[uü]?\s*(?:olu[sş]tur|a[cç]|ekle)/i)
    || rawPrompt.match(/["'“”]?([A-Za-zÇĞİÖŞÜçğıöşü0-9\s-]{2,28}?)["'“”]?\s+klas[oö]r[uü]\s*(?:olu[sş]tur|a[cç])/i);
  if (folderMatch && !qNorm.includes('nasil') && !qNorm.includes('kac')) {
    const folderName = folderMatch[1].trim().replace(/^(yeni\s+|bir\s+)/i, '');
    if (folderName.length >= 2) {
      return {
        reply: `🗂️ **"${folderName}"** adlı yeni 3D kitap klasörün oluşturuldu! Profil > *3D Klasörler* sekmesinden içine kitap ekleyebilirsin.`,
        recommendedBooks: [],
        actions: [{ label: '3D Klasörleri Yönet', action: 'open_folders' }],
        agentCommand: { type: 'create_folder', name: folderName },
        executedSummary: `Klasör oluşturuldu: "${folderName}"`,
        followUps: ['Klasörlerimde neler var?', 'Kitap öner'],
        mode: 'kenar-agent-ai',
        confidence: 'high'
      };
    }
  }

  // E) Okuma kronometresi başlatma
  if (
    (qNorm.includes('kronometre') || qNorm.includes('sayac') || qNorm.includes('timer')) &&
    (qNorm.includes('baslat') || qNorm.includes('ac')) &&
    !qNorm.includes('nasil') &&
    !qNorm.includes('nerede')
  ) {
    const target = primaryBook || activeBook;
    if (!target) {
      return {
        reply: '⏱️ Kronometreyi başlatabilmem için önce *Okuyorum* rafında bir kitap seçmen gerekiyor. İstersen **"Dune\'u okuyorum olarak işaretle"** ya da **"Dune için sayacı başlat"** diyebilirsin!',
        recommendedBooks: [],
        actions: [{ label: 'Keşfet & Kitap Ara', tab: 'research' }],
        followUps: ['Dune için sayacı başlat', 'Kısa bir klasik öner'],
        mode: 'kenar-agent-ai',
        confidence: 'high'
      };
    }
    return {
      reply: `⏱️ **${target.title}** için okuma kronometresi başlatıldı! Odaklanmak istersen *"Yağmur sesini aç"* diyebilirsin.`,
      recommendedBooks: [{ book: target, reason: 'Kronometre başlatıldı' }],
      actions: [{ label: 'Kronometreyi Göster', action: 'open_timer' }],
      agentCommand: { type: 'start_timer', bookId: target.id, bookTitle: target.title },
      executedSummary: `Kronometre başlatıldı: ${target.title}`,
      followUps: ['Yağmur sesini aç', 'Günde 25 sayfayla kaç günde biter?'],
      mode: 'kenar-agent-ai',
      confidence: 'high'
    };
  }

  // F) Sayfa ilerlemesi güncelleme
  const pageMatch = qNorm.match(/(\d{1,4})\s*\.?\s*sayfadayim|sayfami\s*(\d{1,4})|(\d{1,4})\s*\.?\s*sayfaya\s*geldim/);
  if (pageMatch && !qNorm.includes('kac sayfa')) {
    const pageNum = parseInt(pageMatch[1] || pageMatch[2] || pageMatch[3], 10);
    const target = primaryBook || activeBook;
    if (target && pageNum >= 0) {
      const clamped = Math.min(pageNum, target.pages || pageNum);
      return {
        reply: `📖 **${target.title}** ilerlemen **${clamped} / ${target.pages} sayfa** (%${Math.min(100, Math.round((clamped / (target.pages || 1)) * 100))}) olarak güncellendi!`,
        recommendedBooks: [{ book: target, reason: `${clamped}/${target.pages} sf.` }],
        actions: [{ label: 'Kitaplığıma Git', tab: 'library' }],
        agentCommand: { type: 'update_page', bookId: target.id, bookTitle: target.title, page: clamped },
        executedSummary: `${target.title}: ${clamped}. sayfa kaydedildi`,
        followUps: ['Kronometreyi başlat', 'Okuma raporumu göster'],
        mode: 'kenar-agent-ai',
        confidence: 'high'
      };
    }
  }

  // G) Kitaplığa ekleme / okuma durumu değiştirme
  if (primaryBook && !qNorm.includes('nasil') && !qNorm.includes('nerede')) {
    const wantsWishlist =
      (qNorm.includes('sepet') || qNorm.includes('istek') || qNorm.includes('okuyacagim') || qNorm.includes('listem') || qNorm.includes('kitapligim')) &&
      (qNorm.includes('ekle') || qNorm.includes('at') || qNorm.includes('al') || qNorm.includes('kaydet'));
    const wantsReading =
      (qNorm.includes('okuyorum') && (qNorm.includes('isaretle') || qNorm.includes('ekle') || qNorm.includes('al') || qNorm.includes('yap'))) ||
      qNorm.includes('okumaya basladim');
    const wantsRead =
      (qNorm.includes('okudum') || qNorm.includes('bitirdim')) &&
      (qNorm.includes('isaretle') || qNorm.includes('ekle') || qNorm.includes('al') || qNorm.includes('kaydet') || qNorm.includes('yap') || qNorm.includes('bitirdim'));

    if (wantsWishlist || wantsReading || wantsRead) {
      const status = wantsRead ? 'read' : wantsReading ? 'reading' : 'to_read';
      const labelMap = {
        to_read: 'İstek Sepeti (Okuyacağım)',
        reading: 'Okuyorum',
        read: 'Okudum (Tamamlananlar)'
      };
      return {
        reply: `✅ **${primaryBook.title}** (*${primaryBook.author}*) kitabını **${labelMap[status]}** rafına ekledim!`,
        recommendedBooks: [{ book: primaryBook, reason: `${labelMap[status]} rafında` }],
        actions: [
          { label: 'Kitaplığıma Git', tab: 'library' },
          { label: 'Kitap Detayını Aç', bookId: primaryBook.id }
        ],
        agentCommand: { type: 'book_status', bookId: primaryBook.id, bookTitle: primaryBook.title, status },
        executedSummary: `${primaryBook.title} → ${labelMap[status]}`,
        followUps: status === 'reading'
          ? [`${primaryBook.title} için sayacı başlat`, `Günde 25 sayfayla ${primaryBook.title} kaç günde biter?`]
          : ['Benzer kitaplar öner', 'Kitaplığımda neler var?'],
        mode: 'kenar-agent-ai',
        confidence: 'high'
      };
    }
  }

  return null;
}

/**
 * İki kitabı yan yana karşılaştıran ve okura göre tavsiye veren motor
 */
function buildBookComparisonReply(bookA, bookB, snapshot) {
  const hoursA = Math.max(1, Math.round((bookA.pages || 250) / 35));
  const hoursB = Math.max(1, Math.round((bookB.pages || 250) / 35));
  const shorter = (bookA.pages || 0) <= (bookB.pages || 0) ? bookA : bookB;
  const higherRated = (bookA.rating || 0) >= (bookB.rating || 0) ? bookA : bookB;
  const userFavNorm = normalizeTurkish(snapshot.topGenre || '');
  const prefBook =
    userFavNorm && normalizeTurkish(bookA.genre || '').includes(userFavNorm)
      ? bookA
      : userFavNorm && normalizeTurkish(bookB.genre || '').includes(userFavNorm)
      ? bookB
      : shorter;

  return {
    reply: `⚖️ **Kitap Karşılaştırması: ${bookA.title} vs ${bookB.title}**\n\n` +
      `• **${bookA.title}** — *${bookA.author}*\n` +
      `  Tür: ${bookA.genre || bookA.category} · **${bookA.pages} sf.** (~${hoursA} saat) · ★ **${bookA.rating}**\n` +
      `  Konu: ${(bookA.description || '').slice(0, 140)}\n\n` +
      `• **${bookB.title}** — *${bookB.author}*\n` +
      `  Tür: ${bookB.genre || bookB.category} · **${bookB.pages} sf.** (~${hoursB} saat) · ★ **${bookB.rating}**\n` +
      `  Konu: ${(bookB.description || '').slice(0, 140)}\n\n` +
      `**Hangisinden Başlamalı?**\n` +
      `• Daha hızlı bitirmek istersen: **${shorter.title}** (${shorter.pages} sf.)\n` +
      `• Daha yüksek kulüp puanı arıyorsan: **${higherRated.title}** (★ ${higherRated.rating})\n` +
      `• Sana göre ilk önerim: **${prefBook.title}** — tek tıkla sepetine ekleyip başlayabilirsin!`,
    recommendedBooks: [
      { book: bookA, reason: `${bookA.pages} sf. • ★ ${bookA.rating}` },
      { book: bookB, reason: `${bookB.pages} sf. • ★ ${bookB.rating}` }
    ],
    actions: [
      { label: `${bookA.title} İncele`, bookId: bookA.id },
      { label: `${bookB.title} İncele`, bookId: bookB.id }
    ],
    followUps: [
      `${prefBook.title} kitabını istek sepetime ekle`,
      `Günde 25 sayfayla ${shorter.title} kaç günde biter?`,
      'Buna benzer başka kitap öner'
    ],
    mode: 'kenar-agent-ai',
    confidence: 'high'
  };
}

/**
 * Günlük sayfa veya dakika hızına göre kitap bitirme süresi hesaplayıcısı
 */
function buildReadingPaceReply(qNorm, catalogEntities, snapshot) {
  const asksPace =
    qNorm.includes('kac gunde') ||
    qNorm.includes('ne kadar surede') ||
    qNorm.includes('kac saatte') ||
    (qNorm.includes('biter') && (qNorm.includes('gunde') || qNorm.includes('sayfa') || qNorm.includes('dakika')));
  if (!asksPace) return null;

  const targetBook = catalogEntities.matchedByTitle[0] || snapshot.readingBooks[0]?.book || null;
  const explicitPagesMatch = qNorm.match(/(\d{2,4})\s*sayfalik/);
  const totalPages = targetBook ? (targetBook.pages || 250) : explicitPagesMatch ? parseInt(explicitPagesMatch[1], 10) : 0;
  if (!totalPages) return null;

  const currentPage = targetBook
    ? (snapshot.readingBooks.find(x => x.book.id === targetBook.id)?.currentPage || 0)
    : 0;
  const remainingPages = Math.max(1, totalPages - currentPage);

  const dailyPagesMatch = qNorm.match(/gunde\s*(\d{1,3})\s*sayfa/);
  const dailyMinMatch = qNorm.match(/gunde\s*(\d{1,3})\s*(?:dk|dakika)/);

  const pagesPerHour = snapshot.avgPagesPerHour > 0 ? snapshot.avgPagesPerHour : 35;
  const pagesPerDay = dailyPagesMatch
    ? Math.max(1, parseInt(dailyPagesMatch[1], 10))
    : dailyMinMatch
    ? Math.max(1, Math.round((parseInt(dailyMinMatch[1], 10) / 60) * pagesPerHour))
    : 25;

  const daysNeeded = Math.ceil(remainingPages / pagesPerDay);
  const totalHours = (remainingPages / pagesPerHour).toFixed(1).replace('.', ',');
  const titleText = targetBook ? `**${targetBook.title}** (${remainingPages}/${totalPages} sf. kaldı)` : `**${totalPages} sayfalık kitap**`;

  return {
    reply: `⏱️ **Okuma Süresi Hesabı — ${titleText}**\n\n` +
      `• **Hesaplanan Tempo:** Günde **${pagesPerDay} sayfa** (~${Math.round((pagesPerDay / pagesPerHour) * 60)} dk/gün)\n` +
      `• **Tahmini Bitiş Süresi:** **${daysNeeded} gün**\n` +
      `• **Toplam Okuma Süresi:** ~**${totalHours} saat** (${pagesPerHour} sf/sa hız baz alındı)\n\n` +
      `💡 Her gün aynı saatte kronometre ve **Yağmur Sesi** ile okursan hedefine çok rahat ulaşırsın.`,
    recommendedBooks: targetBook ? [{ book: targetBook, reason: `${daysNeeded} günde biter` }] : [],
    actions: [
      ...(targetBook ? [{ label: 'Kronometreyi Başlat', action: 'open_timer' }] : []),
      { label: 'Okuma Takvimim', tab: 'profile' }
    ],
    followUps: [
      `Günde 40 sayfayla kaç günde biter?`,
      targetBook ? `${targetBook.title} kitabını istek sepetime ekle` : 'Kısa bir klasik öner'
    ],
    mode: 'kenar-agent-ai',
    confidence: 'high'
  };
}

/**
 * Yerleşik (Zero-Config) Site-Bilgili & Canlı-Durum Farkındalıklı Soru-Cevap Motoru
 */
export function answerSiteQuestionLocally(prompt, context = {}, semanticSearchFn = null) {
  const snapshot = buildSiteContextSnapshot(context);
  const qNorm = normalizeTurkish(prompt);
  const history = context.conversationHistory || [];

  if (!qNorm) {
    return {
      reply: 'Bir soru yazarsan Kenar sitesi, hesabın, kitap odaları, güvenlik ya da kitap kataloğu hakkında hemen yardımcı olabilirim.',
      recommendedBooks: [],
      actions: [],
      followUps: ['Bu sitede neler yapabilirim?', 'Nasıl kitap odası açarım?', 'Şu an ne okuyorum?'],
      mode: 'kenar-site-ai',
      confidence: 'high'
    };
  }

  // 0. Takip sorusu (önceki kitaba gönderme yapan kısa sorular)
  const prevBook = resolvePreviousBookFromHistory(history, snapshot.books);
  const isFollowUpAboutBook =
    prevBook &&
    (qNorm.includes('kac sayfa') ||
      qNorm.includes('sayfasi kac') ||
      qNorm.includes('yazari kim') ||
      qNorm.includes('kim yazdi') ||
      qNorm.includes('turu ne') ||
      qNorm.includes('puani kac') ||
      qNorm.includes('konusu ne') ||
      qNorm.includes('ozetle') ||
      qNorm.includes('benzer') ||
      qNorm.includes('inceleme') ||
      qNorm.includes('bunun') ||
      qNorm.includes('onun') ||
      qNorm.includes('kitapligima'));

  if (isFollowUpAboutBook && !findCatalogEntities(prompt, snapshot.books).matchedByTitle.length) {
    if (qNorm.includes('benzer')) {
      const sim = semanticSearchFn ? semanticSearchFn(`${prevBook.genre || ''} ${prevBook.category || ''}`, snapshot.books, 4)
        .filter(x => normalizeTurkish(x.book.title) !== normalizeTurkish(prevBook.title))
        .slice(0, 3) : [];
      return {
        reply: sim.length > 0
          ? `📚 **${prevBook.title}** kitabına benzer katalog eserleri:\n${sim.map(x => `• **${x.book.title}** — ${x.book.author} (${x.book.pages} sf., ★ ${x.book.rating})`).join('\n')}`
          : `**${prevBook.title}** ile aynı türde (${prevBook.genre}) katalogda başka öne çıkan eserler için Keşfet sayfasını inceleyebilirsin.`,
        recommendedBooks: sim,
        actions: [{ label: 'Keşfet & Kitap Ara', tab: 'research' }],
        followUps: ['Kısa ve hüzünlü bir klasik öner', 'Kitaplığımda neler var?'],
        mode: 'kenar-site-ai',
        confidence: 'high'
      };
    }
    return {
      reply: formatBookDetailsReply(prevBook, snapshot),
      recommendedBooks: [{ book: prevBook, reason: `${prevBook.genre || 'Edebiyat'} • ${prevBook.pages} sf. • ★ ${prevBook.rating}` }],
      actions: [{ label: 'Kitap Detayını Aç', bookId: prevBook.id }],
      followUps: [
        `Benzer kitaplar öner`,
        `Bu kitabı istek sepetime nasıl eklerim?`,
        `Okuma kronometresini nasıl başlatırım?`
      ],
      mode: 'kenar-site-ai',
      confidence: 'high'
    };
  }

  // 0.5. CANLI AJAN KOMUTLARI (İstek sepeti, sayfa güncelleme, tema, ortam sesi, kronometre, hedef, klasör)
  const preCatalogEntities = findCatalogEntities(prompt, snapshot.books);
  const agentRes = detectAgentCommand(prompt, qNorm, snapshot, preCatalogEntities);
  if (agentRes) return agentRes;

  // 0.6. İKİ KİTAP KARŞILAŞTIRMA MOTORU
  const asksCompare =
    preCatalogEntities.matchedByTitle.length >= 2 &&
    (qNorm.includes('karsilastir') ||
      qNorm.includes('farki') ||
      qNorm.includes('hangisi') ||
      qNorm.includes('mi yoksa') ||
      qNorm.includes('arasinda') ||
      qNorm.includes('ile'));
  if (asksCompare) {
    return buildBookComparisonReply(
      preCatalogEntities.matchedByTitle[0],
      preCatalogEntities.matchedByTitle[1],
      snapshot
    );
  }

  // 0.7. OKUMA SÜRESİ & HIZ HESAPLAYICI
  const paceRes = buildReadingPaceReply(qNorm, preCatalogEntities, snapshot);
  if (paceRes) return paceRes;

  // 1. KİŞİSEL CANLI HESAP, KİTAPLIK, İSTATİSTİK, KLASÖR, TAKVİM, BİLDİRİM SORGULARI
  const asksHowToOrRule =
    qNorm.includes('nasil ') ||
    qNorm.includes('neden ') ||
    qNorm.includes('niye ') ||
    qNorm.includes('nerede') ||
    qNorm.includes('nereden') ||
    qNorm.includes('sarti') ||
    qNorm.includes('kurali') ||
    qNorm.includes('var mi') ||
    qNorm.includes('olunur') ||
    qNorm.includes('atabilir miyim') ||
    qNorm.includes('yapabilir miyim') ||
    qNorm.includes('yukleyebilir miyim') ||
    qNorm.includes('ekleyebilir miyim') ||
    qNorm.includes('silerim') ||
    qNorm.includes('unuttum') ||
    qNorm.includes('acarim') ||
    qNorm.includes('olusturulur');

  const asksPersonal =
    !asksHowToOrRule &&
    (qNorm.includes('benim') ||
      qNorm.includes('ben ') ||
      qNorm.startsWith('ben') ||
      qNorm.includes('su an ne okuyorum') ||
      qNorm.includes('ne okuyorum') ||
      qNorm.includes('okudugum kitap') ||
      qNorm.includes('hangi kitabi okuyorum') ||
      qNorm.includes('hangi sayfadayim') ||
      qNorm.includes('okuduklarim') ||
      qNorm.includes('bitirdigim kitap') ||
      qNorm.includes('istek sepetim') ||
      qNorm.includes('okuyacagim kitap') ||
      qNorm.includes('klasorlerim') ||
      qNorm.includes('kac klasorum') ||
      qNorm.includes('takvimim') ||
      qNorm.includes('seanslarim') ||
      qNorm.includes('bildirimlerim') ||
      qNorm.includes('kaydedilenlerim') ||
      qNorm.includes('kaydettigim') ||
      qNorm.includes('arkadaslarim kim') ||
      qNorm.includes('arkadas listem') ||
      qNorm.includes('kac arkadasim') ||
      qNorm.includes('istatistiklerim') ||
      qNorm.includes('okuma aliskanligim') ||
      qNorm.includes('aliskanlik') ||
      qNorm.includes('performansim') ||
      qNorm.includes('okuma hizim') ||
      qNorm.includes('bugun ne kadar') ||
      qNorm.includes('kredim') ||
      qNorm.includes('hesabim') ||
      qNorm.includes('rolum') ||
      qNorm.includes('yildizli okur muyum'));

  if (asksPersonal) {
    // 1a. İstatistik / Alışkanlık / Performans
    if (
      qNorm.includes('istatistik') ||
      qNorm.includes('aliskanlik') ||
      qNorm.includes('performans') ||
      qNorm.includes('hiz') ||
      qNorm.includes('bugun ne kadar') ||
      qNorm.includes('analiz') ||
      qNorm.includes('kac saat') ||
      qNorm.includes('kac dakika') ||
      qNorm.includes('seri')
    ) {
      const nextGoal = snapshot.readingBooks.length > 0
        ? `Şu an okuduğun **${snapshot.readingBooks[0].book.title}** (${snapshot.readingBooks[0].currentPage || 0}/${snapshot.readingBooks[0].book.pages} sf.) kitabında günde 20 sayfa ile haftayı tamamlayabilirsin.`
        : 'Kitaplığından 150-250 sayfalık bir klasik seçip kronometreyle yeni seans başlatabilirsin.';
      return {
        reply: `📊 **Kişisel Okuma Raporun (${snapshot.currentUser?.fullName || 'Okur'})**\n\n• **Bugünkü Okuma:** ${snapshot.todayMinutes} dk (Günlük hedef: ${snapshot.currentUser?.todayGoalMinutes || 30} dk)\n• **Toplam Süre:** ${Math.floor(snapshot.totalMinutes / 60)} saat ${snapshot.totalMinutes % 60} dk\n• **Okuma Serisi:** ${snapshot.currentUser?.streak ?? 0} gün kesintisiz 🔥\n• **Tamamlanan Kitap:** ${snapshot.completedBooks.length} / ${snapshot.currentUser?.readingGoal || 30} yıllık hedef (${snapshot.totalPagesRead.toLocaleString('tr-TR')} sayfa)\n• **Favori Tür & Tempo:** ${snapshot.topGenre} • ${snapshot.avgPagesPerHour > 0 ? `Saatte ~${snapshot.avgPagesPerHour} sayfa` : 'Henüz ölçülmedi'}\n\n💡 **Öneri:** ${nextGoal}`,
        recommendedBooks: [],
        actions: [
          { label: 'Detaylı İstatistiklere Git', tab: 'stats' },
          { label: 'Kronometreyi Başlat', action: 'open_timer' }
        ],
        followUps: [
          'Şu an hangi kitabı okuyorum?',
          'Bana 7 günlük okuma planı oluştur',
          `${snapshot.topGenre} türünde kitap öner`
        ],
        mode: 'kenar-site-ai',
        confidence: 'high'
      };
    }

    // 1b. Kimim / Hesabım / Rolüm / Kredim
    if (qNorm.includes('ben kimim') || qNorm.includes('hesabim') || qNorm.includes('rolum') || qNorm.includes('kredim') || qNorm.includes('yildizli')) {
      const u = snapshot.currentUser;
      return {
        reply: `👤 **Hesap Özeti — ${u?.fullName || 'Okur'} (@${u?.username || 'okur'})**\n\n• **Rol:** \`${u?.role || 'user'}\` ${u?.isStarUser ? '· ★ Yıldızlı Okur' : ''}\n• **Oda Açma Kredisi:** ${u?.role === 'founder' || u?.role === 'admin' ? 'Sınırsız (Yönetici yetkisi)' : (u?.roomCredit ?? 0)}\n• **Seri & Hedef:** ${u?.streak || 0} gün seri · Yıllık ${snapshot.completedBooks.length}/${u?.readingGoal || 30} kitap\n• **Sosyal:** ${snapshot.myFriends.length} arkadaş · ${(u?.followers || []).length} takipçi · ${(u?.following || []).length} takip\n• **Kitaplık:** ${snapshot.readingBooks.length} okunuyor · ${snapshot.completedBooks.length} okundu · ${snapshot.wishlistBooks.length} istek sepetinde`,
        recommendedBooks: [],
        actions: [
          { label: 'Profilimi Aç', tab: 'profile' },
          { label: 'Kitaplığım', tab: 'library' }
        ],
        followUps: ['Şu an hangi kitabı okuyorum?', 'Klasörlerimde neler var?', 'İstatistiklerim ne?'],
        mode: 'kenar-site-ai'
      };
    }

    // 1c. Klasörlerim
    if (qNorm.includes('klasor')) {
      const list = snapshot.myFolders.length > 0
        ? snapshot.myFolders.map(f => `• **${f.name}** (${(f.bookIds || []).length} kitap)`).join('\n')
        : 'Henüz özel bir 3D klasör oluşturmamışsın.';
      return {
        reply: `🗂️ **Özel 3D Kitap Klasörlerin (${snapshot.myFolders.length} / 12)**\n\n${list}\n\nProfil > **3D Klasörler** sekmesinden yeni klasör oluşturabilir veya kitapları klasörler arasında taşıyabilirsin.`,
        recommendedBooks: [],
        actions: [
          { label: '3D Klasörleri Yönet', action: 'open_folders' },
          { label: 'Profilime Git', tab: 'profile' }
        ],
        followUps: ['Kitaplığımda neler var?', 'Keşfet’teki kategori klasörleri neler?'],
        mode: 'kenar-site-ai'
      };
    }

    // 1d. Takvimim / Seanslarım / Bildirimlerim / Kaydedilenlerim / Arkadaşlarım
    if (qNorm.includes('takvim')) {
      const logs = snapshot.readingCalendarLogs.slice(-5).map(l => {
        const b = snapshot.books.find(x => x.id === l.bookId);
        return `• **${l.date}:** ${l.customBookTitle || b?.title || 'Kitap'} — ${l.pagesRead} sf.${l.note ? ` (*${l.note}*)` : ''}`;
      });
      return {
        reply: `📅 **Okuma Takvimi Kayıtların (${snapshot.readingCalendarLogs.length} gün)**\n\n${logs.length > 0 ? logs.join('\n') : 'Henüz takvim kaydı yok.'}\n\nProfil > **Okuma Takvimi** sekmesinden herhangi bir güne tıklayıp sayfa ve not ekleyebilirsin.`,
        recommendedBooks: [],
        actions: [{ label: 'Profil & Takvime Git', tab: 'profile' }],
        followUps: ['Okuma seanslarım neler?', 'İstatistiklerimi göster'],
        mode: 'kenar-site-ai'
      };
    }

    if (qNorm.includes('seans')) {
      const sess = snapshot.mySessions.slice(0, 5).map(sItem => {
        const b = snapshot.books.find(x => x.id === sItem.bookId);
        return `• **${sItem.date}** (${sItem.startTime || ''}–${sItem.endTime || ''}): ${b?.title || 'Kitap'} — ${Math.round((sItem.durationSeconds || 0) / 60)} dk (+${sItem.pagesRead || 0} sf.)`;
      });
      return {
        reply: `⏱️ **Kayıtlı Okuma Seansların (${snapshot.mySessions.length} seans)**\n\n${sess.length > 0 ? sess.join('\n') : 'Henüz kaydedilmiş kronometre seansın yok.'}`,
        recommendedBooks: [],
        actions: [{ label: 'Kronometreyi Aç', action: 'open_timer' }],
        followUps: ['Kronometre nasıl çalışır?', 'İstatistiklerimi göster'],
        mode: 'kenar-site-ai'
      };
    }

    if (qNorm.includes('bildirim')) {
      const notifs = (snapshot.notifications || []).slice(0, 5).map(n => `• ${n.read ? '✓' : '🔵'} ${n.text || n.message} (*${n.time || ''}*)`);
      return {
        reply: `🔔 **Bildirimlerin (${snapshot.unreadNotifs.length} okunmamış / ${(snapshot.notifications || []).length} toplam)**\n\n${notifs.length > 0 ? notifs.join('\n') : 'Şu an bildirimin bulunmuyor.'}`,
        recommendedBooks: [],
        actions: [],
        followUps: ['Aylık kitap kulübü kitabı nedir?', 'Arkadaşlarım kimler?'],
        mode: 'kenar-site-ai'
      };
    }

    if (qNorm.includes('kaydedilen') || qNorm.includes('kaydettigim')) {
      const saved = snapshot.posts.filter(p => snapshot.savedPostIds.includes(p.id));
      return {
        reply: `🔖 **Kaydedilen Gönderilerin (${saved.length} adet)**\n\n${saved.length > 0 ? saved.slice(0, 5).map(p => `• "${p.content.slice(0, 90)}${p.content.length > 90 ? '...' : ''}"`).join('\n') : 'Henüz kaydettiğin gönderi yok.'}\n\nTümüne Profil > **Kaydedilenler** sekmesinden ulaşabilirsin.`,
        recommendedBooks: [],
        actions: [{ label: 'Profilime Git', tab: 'profile' }],
        followUps: ['Akışta son neler paylaşıldı?'],
        mode: 'kenar-site-ai'
      };
    }

    if (qNorm.includes('arkadas')) {
      return {
        reply: `👥 **Arkadaşların (${snapshot.myFriends.length} kişi)**\n\n${snapshot.myFriends.length > 0 ? snapshot.myFriends.map(f => `• **${f.fullName}** (@${f.username}) — Favori tür: ${f.favoriteGenre || 'Edebiyat'}`).join('\n') : 'Henüz arkadaş eklemedin.'}\n\nBekleyen arkadaşlık isteği: **${snapshot.pendingRequests.length}**.`,
        recommendedBooks: [],
        actions: [{ label: 'Okur & Yazar Rehberi', tab: 'profiles' }],
        followUps: ['Neden birebir DM yok?', 'Canlı okuma nasıl çalışır?'],
        mode: 'kenar-site-ai'
      };
    }

    // 1e. Kitaplığım / Okuduğum / İstek Sepetim
    const wantsReading = qNorm.includes('su an') || qNorm.includes('okuyorum') || qNorm.includes('sayfadayim');
    const wantsCompleted = qNorm.includes('bitirdigim') || qNorm.includes('okudum') || qNorm.includes('okuduklarim');
    const wantsWish = qNorm.includes('istek') || qNorm.includes('sepet') || qNorm.includes('okuyacagim');

    if (wantsWish && !wantsReading && !wantsCompleted) {
      return {
        reply: `🛒 **İstek Sepetin (Okuyacağım — ${snapshot.wishlistBooks.length} kitap)**\n\n${snapshot.wishlistBooks.length > 0 ? snapshot.wishlistBooks.map(x => `• **${x.book.title}** — ${x.book.author} (${x.book.pages} sf.)`).join('\n') : 'İstek sepetin şu an boş.'}`,
        recommendedBooks: snapshot.wishlistBooks.slice(0, 3).map(x => ({ book: x.book, reason: 'İstek Sepetinde' })),
        actions: [{ label: 'Kitaplığıma Git', tab: 'library' }],
        followUps: ['Şu an hangi kitabı okuyorum?', 'Bana yeni bir kitap öner'],
        mode: 'kenar-site-ai'
      };
    }

    if (wantsCompleted && !wantsReading) {
      return {
        reply: `✅ **Tamamladığın Kitaplar (${snapshot.completedBooks.length} kitap)**\n\n${snapshot.completedBooks.length > 0 ? snapshot.completedBooks.slice(0, 10).map(x => `• **${x.book.title}** — ${x.book.author} (${x.book.pages} sf.)`).join('\n') : 'Henüz tamamladığın kitap bulunmuyor.'}`,
        recommendedBooks: snapshot.completedBooks.slice(0, 3).map(x => ({ book: x.book, reason: 'Tamamlandı ✓' })),
        actions: [{ label: 'Kitaplığıma Git', tab: 'library' }],
        followUps: ['Okuma istatistiklerimi göster', 'Şu an hangi kitabı okuyorum?'],
        mode: 'kenar-site-ai'
      };
    }

    if (wantsReading || qNorm.includes('kitapligim') || qNorm.includes('kitapligimda')) {
      const currText = snapshot.readingBooks.length > 0
        ? snapshot.readingBooks.map(x => `• **${x.book.title}** (${x.book.author}) — ${x.currentPage || 0} / ${x.book.pages} sf. (%${Math.min(100, Math.round(((x.currentPage || 0) / (x.book.pages || 1)) * 100))})`).join('\n')
        : '• Şu an aktif *Okuyorum* rafında kitap yok.';
      return {
        reply: `📚 **Kişisel Kitaplık Durumun**\n\n**Şu An Okudukların (${snapshot.readingBooks.length}):**\n${currText}\n\n• **Tamamlanan (Okudum):** ${snapshot.completedBooks.length} kitap\n• **İstek Sepeti (Okuyacağım):** ${snapshot.wishlistBooks.length} kitap\n• **Özel Klasörler:** ${snapshot.myFolders.length}/12`,
        recommendedBooks: snapshot.readingBooks.slice(0, 3).map(x => ({ book: x.book, reason: `${x.currentPage || 0}/${x.book.pages} sf. okunuyor` })),
        actions: [
          { label: 'Kitaplığıma Git', tab: 'library' },
          { label: 'Kronometreyi Başlat', action: 'open_timer' }
        ],
        followUps: ['Okuduğum kitapların listesi ne?', 'İstek sepetimde neler var?', 'Okuma istatistiklerimi göster'],
        mode: 'kenar-site-ai'
      };
    }
  }

  // 2. CANLI TOPLULUK / KATALOG / ODA LİSTESİ / YAZARLAR / AKIŞ SORGULARI
  if (qNorm.includes('kac kitap') || qNorm.includes('toplam kitap') || qNorm.includes('katalogda neler') || qNorm.includes('hangi kitaplar var')) {
    const cats = Object.entries(snapshot.categoryCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([cat, count]) => `• **${cat}:** ${count} kitap`)
      .join('\n');
    const topRated = [...snapshot.uniqueBooks].sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 3);
    return {
      reply: `📚 **Kenar Kütüphane Kataloğu**\n\nSitede şu anda **${snapshot.uniqueBooks.length} benzersiz eser** (toplam ${snapshot.books.length} katalog kaydı) bulunuyor.\n\n**Kategori Dağılımı:**\n${cats}\n\n**En Yüksek Puanlı Öne Çıkanlar:** ${topRated.map(b => `**${b.title}** (★ ${b.rating})`).join(', ')}.`,
      recommendedBooks: topRated.map(book => ({ book, reason: `★ ${book.rating} · ${book.genre || book.category}` })),
      actions: [{ label: 'Keşfet & Kitap Ara', tab: 'research' }],
      followUps: ['En kısa kitaplar hangileri?', 'Türk edebiyatından kitap öner', 'En uzun kitap hangisi?'],
      mode: 'kenar-site-ai'
    };
  }

  if (qNorm.includes('hangi turler') || qNorm.includes('turler neler') || qNorm.includes('kategoriler neler')) {
    const cats = Object.entries(snapshot.categoryCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([cat, count]) => `• **${cat}** (${count} kitap)`)
      .join('\n');
    return {
      reply: `🏷️ **Sitedeki Ana Kategoriler ve Türler:**\n\n${cats}\n\nAyrıca Keşfet ekranında *Türk Edebiyatı, Dünya Klasikleri, Bilim Kurgu & Distopya, Felsefe & Psikoloji* ve *Tek Akşamlık (<180 sf)* hızlı filtreleri bulunur.`,
      recommendedBooks: [],
      actions: [{ label: 'Keşfet’e Git', tab: 'research' }],
      followUps: ['Kısa bir klasik öner', 'Bilim kurgu öner', 'Felsefe kitapları neler?'],
      mode: 'kenar-site-ai'
    };
  }

  if (qNorm.includes('en kisa kitap') || qNorm.includes('en ince kitap')) {
    const shortest = [...snapshot.uniqueBooks]
      .filter(b => b.pages > 0)
      .sort((a, b) => a.pages - b.pages)
      .slice(0, 3);
    return {
      reply: `⚡ **Katalogdaki En Kısa Kitaplar:**\n\n${shortest.map(b => `• **${b.title}** (${b.author}) — **${b.pages} sayfa** · ★ ${b.rating}`).join('\n')}`,
      recommendedBooks: shortest.map(book => ({ book, reason: `${book.pages} sayfa • ${book.genre || 'Kısa Eser'}` })),
      actions: [{ label: 'Keşfet’e Git', tab: 'research' }],
      followUps: ['En uzun kitap hangisi?', 'Bu akşamlık bir roman öner'],
      mode: 'kenar-site-ai'
    };
  }

  if (qNorm.includes('en uzun kitap') || qNorm.includes('en kalin kitap')) {
    const longest = [...snapshot.uniqueBooks]
      .filter(b => b.pages > 0)
      .sort((a, b) => b.pages - a.pages)
      .slice(0, 3);
    return {
      reply: `🏔️ **Katalogdaki En Kapsamlı (Uzun) Eserler:**\n\n${longest.map(b => `• **${b.title}** (${b.author}) — **${b.pages} sayfa** · ★ ${b.rating}`).join('\n')}`,
      recommendedBooks: longest.map(book => ({ book, reason: `${b.pages} sayfa • ${book.genre || 'Kapsamlı'}` })),
      actions: [{ label: 'Keşfet’e Git', tab: 'research' }],
      followUps: ['En kısa kitap hangisi?', 'En yüksek puanlı kitaplar neler?'],
      mode: 'kenar-site-ai'
    };
  }

  if (qNorm.includes('en yuksek puanli') || qNorm.includes('en iyi kitap') || qNorm.includes('en populer')) {
    const top = [...snapshot.uniqueBooks]
      .sort((a, b) => (b.rating || 0) - (a.rating || 0))
      .slice(0, 4);
    return {
      reply: `⭐ **Kulüp Puanı En Yüksek Kitaplar:**\n\n${top.map(b => `• **${b.title}** (${b.author}) — ★ **${b.rating}** · ${b.pages} sf.`).join('\n')}`,
      recommendedBooks: top.slice(0, 3).map(book => ({ book, reason: `★ ${book.rating} • ${book.genre || ''}` })),
      actions: [{ label: 'Keşfet’e Git', tab: 'research' }],
      followUps: ['Türk edebiyatından kitap öner', 'En kısa kitaplar hangileri?'],
      mode: 'kenar-site-ai'
    };
  }

  // Belirli bir oda veya aktif odalar soruluyorsa
  const asksMonthlyBook =
    qNorm.includes('ayin kitabi') ||
    qNorm.includes('kulup kitabi') ||
    qNorm.includes('bu ayki kitap') ||
    (qNorm.includes('aylik kitap kulubu') && (qNorm.includes('hangi kitap') || qNorm.includes('kitabi ne') || qNorm.includes('durumu') || qNorm.includes('ne zaman')));

  const matchedSpecificRoom = !asksHowToOrRule && snapshot.rooms.find(r => {
    const rNorm = normalizeTurkish(r.name || r.title || '');
    const tokens = rNorm.split(' ').filter(t => t.length >= 4 && !SEARCH_STOPWORDS.has(t));
    const hitTokens = tokens.filter(tok => hasWholeWordOrStem(qNorm, tok));
    const hasRoomCue = qNorm.includes('oda') || qNorm.includes('konusul') || qNorm.includes('mesaj') || qNorm.includes('uye');
    return hitTokens.length >= 2 || (hitTokens.length === 1 && hasRoomCue);
  });

  if (
    qNorm.includes('hangi odalar') ||
    qNorm.includes('aktif odalar') ||
    qNorm.includes('odalar neler') ||
    qNorm.includes('mevcut odalar') ||
    asksMonthlyBook ||
    matchedSpecificRoom
  ) {
    const targetRoom = matchedSpecificRoom || (asksMonthlyBook ? snapshot.monthlyClubRoom : null);
    if (targetRoom && !qNorm.includes('hangi odalar') && !qNorm.includes('tum odalar')) {
      const rMsgs = snapshot.unreadSafeMessages(targetRoom.id);
      const lastTwo = rMsgs.slice(-2).map(m => {
        const sender = snapshot.users.find(u => u.id === m.userId);
        return `• **${sender?.fullName || 'Okur'}:** "${m.isSpoiler ? '(Spoiler işaretli mesaj)' : m.text}"`;
      });
      const linkedBook = targetRoom.bookId ? snapshot.books.find(b => b.id === targetRoom.bookId) : null;
      return {
        reply: `${targetRoom.icon || '📖'} **${targetRoom.name || targetRoom.title}**\n\n• **Açıklama:** ${targetRoom.description}\n• **Durum:** ${targetRoom.isLocked ? `Kilitli (${targetRoom.unlockDate || `${targetRoom.countdownDays} gün sonra`} açılacak)` : 'Tartışmaya Açık'} · **${(targetRoom.members || []).length} üye** · **${rMsgs.length} mesaj**\n${linkedBook ? `• **Kulüp Kitabı:** ${linkedBook.title} (${linkedBook.author})\n` : ''}• **Kurallar:** ${targetRoom.rules || 'Standart spoiler koruması aktif.'}\n\n${lastTwo.length > 0 ? `**Son Sohbet:**\n${lastTwo.join('\n')}` : 'Bu odada henüz açık mesaj yok.'}`,
        recommendedBooks: linkedBook ? [{ book: linkedBook, reason: 'Odanın Kulüp Kitabı' }] : [],
        actions: [{ label: 'Odayı Aç', tab: 'rooms' }],
        followUps: ['Şu an hangi odalar var?', 'Nasıl yeni oda açarım?'],
        mode: 'kenar-site-ai'
      };
    }

    const roomLines = snapshot.rooms.map(r =>
      `• ${r.icon || '📖'} **${r.name || r.title}** — ${(r.members || []).length} üye ${r.isLocked ? '🔒 (Kilitli)' : '🟢 (Açık)'}`
    );
    return {
      reply: `💬 **Aktif Kitap Odaları (${snapshot.rooms.length} oda)**\n\n${roomLines.join('\n')}\n\nİstediğin odaya katılıp tartışabilir, üstteki **AI Soru** ve **Özetle** butonlarını kullanabilirsin.`,
      recommendedBooks: [],
      actions: [{ label: 'Kitap Odalarına Git', tab: 'rooms' }],
      followUps: ['Nasıl kendi odamı açarım?', 'Oda içi şifreleme nasıl çalışır?', 'Neden birebir DM yok?'],
      mode: 'kenar-site-ai'
    };
  }

  // Kimler yazar / üyeler kimler?
  if (qNorm.includes('kimler yazar') || qNorm.includes('onayli yazarlar') || qNorm.includes('hangi yazarlar var') || qNorm.includes('uyeler kim') || qNorm.includes('okurlar kim')) {
    const authorList = snapshot.authors.map(a => `• ★ **${a.fullName}** (@${a.username}) — ${a.bio || 'Onaylı Yazar'}`);
    const readerList = snapshot.visibleReaders
      .filter(u => u.role !== 'author' && u.role !== 'ai')
      .slice(0, 6)
      .map(r => `• **${r.fullName}** (@${r.username}) — Favori: ${r.favoriteGenre || 'Edebiyat'}`);
    const authorText = authorList.length > 0 ? authorList.join('\n') : '• Henüz onaylı yazar hesabı bulunmuyor.';
    const readerText = readerList.length > 0 ? readerList.join('\n') : '• Şu anda başka kayıtlı okur bulunmuyor (sahte/örnek profiller kaldırılmıştır).';
    return {
      reply: `👥 **Kenar Topluluğu — Gerçek Kayıtlı Hesaplar (${snapshot.users.length})**\n\n**★ Onaylı Yazarlar (${snapshot.authors.length}):**\n${authorText}\n\n**Kayıtlı Okurlar:**\n${readerText}`,
      recommendedBooks: [],
      actions: [{ label: 'Okur & Yazar Rehberi', tab: 'profiles' }],
      followUps: ['Yazar hesaplarının avantajları neler?', 'Yönetici profilleri neden görünmüyor?'],
      mode: 'kenar-site-ai',
      confidence: 'high'
    };
  }

  // Akışta son paylaşımlar / hikayeler neler?
  if (qNorm.includes('akista ne var') || qNorm.includes('son gonderiler') || qNorm.includes('hikayelerde ne var') || qNorm.includes('son paylasimlar')) {
    const latestPosts = snapshot.posts.slice(0, 3).map(p => {
      const u = snapshot.users.find(usr => usr.id === p.userId);
      const b = p.bookId ? snapshot.books.find(bk => bk.id === p.bookId) : null;
      return `• **${u?.fullName || 'Okur'}**${b ? ` (${b.title})` : ''}: "${p.content.slice(0, 95)}${p.content.length > 95 ? '...' : ''}"`;
    });
    const storyNames = snapshot.stories.map(st => st.label).join(', ');
    return {
      reply: `📰 **Ana Sayfa Akışı & Hikayeler Özeti**\n\n**Hikaye Şeridindekiler (${snapshot.stories.length}):** ${storyNames}\n\n**Son Gönderilerden:**\n${latestPosts.join('\n')}`,
      recommendedBooks: [],
      actions: [{ label: 'Ana Sayfaya Git', tab: 'feed' }],
      followUps: ['Nasıl gönderi veya hikaye paylaşırım?', 'Spoiler kalkanı nasıl çalışır?'],
      mode: 'kenar-site-ai'
    };
  }

  // 3. DOĞRUDAN KİTAP / YAZAR ARAMA (Katalogdaki gerçek eser veya yazar sorulduğunda)
  const catalogEntities = findCatalogEntities(prompt, snapshot.books);
  const asksSiteFeatureOnly =
    qNorm.includes('nasil acilir') ||
    qNorm.includes('nasil olusturulur') ||
    qNorm.includes('nasil degisir') ||
    qNorm.includes('nasil alinir') ||
    qNorm.includes('nerede');

  if (!asksSiteFeatureOnly && (catalogEntities.matchedByTitle.length > 0 || catalogEntities.matchedByAuthor.length > 0)) {
    if (catalogEntities.matchedByTitle.length > 0) {
      const primary = catalogEntities.matchedByTitle[0];
      const extra = catalogEntities.matchedByTitle.slice(1);
      const extraText = extra.length > 0
        ? `\n\n**Eşleşen Diğer Kitaplar:** ${extra.map(b => `**${b.title}** (${b.author}, ${b.pages} sf.)`).join(', ')}`
        : '';
      return {
        reply: `${formatBookDetailsReply(primary, snapshot)}${extraText}`,
        recommendedBooks: catalogEntities.matchedByTitle.slice(0, 3).map(book => ({
          book,
          reason: `${book.genre || book.category || 'Edebiyat'} • ${book.pages} sf. • ★ ${book.rating}`
        })),
        actions: [{ label: `"${primary.title}" Detayını Aç`, bookId: primary.id }],
        followUps: [
          'Buna benzer kitaplar öner',
          'Bu kitabı nasıl kitaplığıma eklerim?',
          'Okuma kronometresi nasıl başlatılır?'
        ],
        mode: 'kenar-site-ai'
      };
    }

    if (catalogEntities.matchedByAuthor.length > 0) {
      const authorBooks = catalogEntities.matchedByAuthor;
      return {
        reply: `✍️ **${catalogEntities.authorName}** — Katalogdaki Eserleri (${authorBooks.length} kitap):\n\n${authorBooks.map(b => `• **${b.title}** — ${b.pages} sf. · ${b.genre || b.category} · ★ ${b.rating}`).join('\n')}\n\nHerhangi bir kitabın adına ya da kartına tıklayıp spoilersız analizini ve okur yorumlarını açabilirsin.`,
        recommendedBooks: authorBooks.slice(0, 3).map(book => ({
          book,
          reason: `${book.pages} sf. • ★ ${book.rating}`
        })),
        actions: [{ label: 'Keşfet’te Ara', tab: 'research' }],
        followUps: [
          `${authorBooks[0].title} hakkında bilgi ver`,
          'Türk edebiyatından başka öneriler ver'
        ],
        mode: 'kenar-site-ai'
      };
    }
  }

  // 4. SİTE ÖZELLİĞİ / NASIL YAPILIR / KURAL / TEKNİK BİLGİ TABANI EŞLEŞTİRME
  const topicMatches = matchSiteKnowledgeTopics(qNorm);
  if (topicMatches.length > 0) {
    const best = topicMatches[0].topic;
    const second = topicMatches[1] && topicMatches[1].score >= 28 && topicMatches[1].topic.id !== best.id
      ? topicMatches[1].topic
      : null;

    const replyParts = [best.answer(snapshot)];
    if (second) {
      replyParts.push(`---\n**${second.title}:**\n${second.answer(snapshot)}`);
    }

    const combinedActions = [...(best.actions || []), ...(second?.actions || [])].slice(0, 3);
    return {
      reply: replyParts.join('\n\n'),
      recommendedBooks: [],
      actions: combinedActions,
      followUps: best.followUps || ['Bu sitede başka neler var?', 'İstatistiklerim ne?'],
      mode: 'kenar-site-ai',
      confidence: 'high'
    };
  }

  // 5. OKUMA PLANI İSTEĞİ
  if (qNorm.includes('plan') || qNorm.includes('program')) {
    const activeBook = snapshot.readingBooks[0]?.book;
    const targetText = activeBook
      ? `Şu an okuduğun **${activeBook.title}** (${snapshot.readingBooks[0].currentPage || 0}/${activeBook.pages} sf.) için`
      : 'Bu haftaki okuma rutinin için';
    return {
      reply: `🗓️ **7 Günlük Akıllı Kenar Okuma Planı**\n\n${targetText} özel tempo önerim:\n1. **Pazartesi – Çarşamba:** Akşamları 25 dk (yaklaşık 20 sayfa) — Üst bardan **Yağmur/Şömine sesi** + **Okuma Kronometresi** aç.\n2. **Perşembe – Cuma:** Altı çizili 1 cümleyi **Hikaye** veya **Gönderi** olarak paylaş ve ilgili **Kitap Odası**nda tartış.\n3. **Hafta Sonu:** 45 dk kesintisiz derin okuma + Profil > **Okuma Takvimi**ne günlük notunu işle.`,
      recommendedBooks: snapshot.readingBooks.slice(0, 2).map(x => ({ book: x.book, reason: 'Aktif Kitabın' })),
      actions: [
        { label: 'Kronometreyi Başlat', action: 'open_timer' },
        { label: 'Okuma Takvimine Git', tab: 'profile' }
      ],
      followUps: ['İstatistiklerimi analiz et', 'Kısa ve sürükleyici bir kitap öner'],
      mode: 'kenar-site-ai'
    };
  }

  // 6. KİTAP ÖNERİSİ / DUYGUDURUM EMPATİSİ / TEKRAR ETMEYEN "BAŞKA ÖNER" HAFIZASI
  const seenBookIds = collectSeenBookIds(history);
  const wantsAnother =
    qNorm.includes('baska oner') ||
    qNorm.includes('farkli oner') ||
    qNorm.includes('baska kitap') ||
    qNorm.includes('farkli bir sey') ||
    qNorm.includes('daha kisa') ||
    qNorm.includes('peki turk');

  const empathyPresets = [
    {
      keys: ['canim sikkin', 'canim cok sikkin', 'sikkin', 'moralsiz', 'uzgunum', 'kotu hissediyorum', 'stresli', 'yorgunum', 'bunaldim', 'keyifsiz'],
      search: 'kisa sicak huzur kutuphane simyaci kucuk prens',
      intro: 'Zor ya da yorucu bir gün geçiyorsa seni yormadan içine alacak, ruhunu dinlendiren 3 kitap seçtim:'
    },
    {
      keys: ['uyuyamiyorum', 'gece okumasi', 'uyku'],
      search: 'kisa siirsel gece mektup zweig',
      intro: 'Gece dinginliğine eşlik edecek, tek oturuşta içine çeken akıcı eserler:'
    },
    {
      keys: ['kafami dagit', 'tatil', 'akici', 'bir solukta', 'cok sikildim', 'eglenceli', 'heyecan'],
      search: 'surukleyici bilim kurgu fantastik macera gizem',
      intro: 'Zihnini hemen başka bir dünyaya taşıyacak sürükleyici seçkim:'
    },
    {
      keys: ['aglatacak', 'duygusal', 'derin iz'],
      search: 'huzunlu ask mektup sabahattin zweig',
      intro: 'Uzun süre etkisinden çıkamayacağın, kalbe dokunan lirik eserler:'
    },
    {
      keys: ['motivasyon', 'aliskanlik kazan', 'gelisim', 'disiplin', 'odaklan'],
      search: 'aliskanlik psikoloji anlam gelisim',
      intro: 'Yeni bir okuma ve yaşam ritmi kurmana destek olacak güçlü kitaplar:'
    }
  ];
  const matchedEmpathy = empathyPresets.find(p => p.keys.some(k => qNorm.includes(k)));

  const wantsBookRec =
    Boolean(matchedEmpathy) ||
    wantsAnother ||
    qNorm.includes('oner') ||
    qNorm.includes('tavsiye') ||
    qNorm.includes('ne okuyayim') ||
    qNorm.includes('kitap sec') ||
    qNorm.includes('huzunlu') ||
    qNorm.includes('surukleyici') ||
    qNorm.includes('akici') ||
    qNorm.includes('kisa kitap') ||
    qNorm.includes('uzun kitap') ||
    qNorm.includes('roman') ||
    qNorm.includes('klasik') ||
    qNorm.includes('bilim kurgu') ||
    qNorm.includes('distopya') ||
    qNorm.includes('fantastik') ||
    qNorm.includes('felsefe') ||
    qNorm.includes('psikoloji') ||
    qNorm.includes('siir') ||
    qNorm.includes('tarih');

  if (wantsBookRec && semanticSearchFn) {
    let effectiveQuery = matchedEmpathy ? matchedEmpathy.search : prompt;
    if (wantsAnother && !matchedEmpathy) {
      if (qNorm.includes('turk')) effectiveQuery = 'turk edebiyati roman klasik';
      else if (qNorm.includes('kisa')) effectiveQuery = 'kisa ince klasik roman';
      else {
        const lastUserText = [...history].reverse().find(m => m.role === 'user')?.text || '';
        effectiveQuery = `${lastUserText} ${snapshot.topGenre || 'roman klasik'}`;
      }
    }

    let matched = semanticSearchFn(effectiveQuery, snapshot.books, 3, wantsAnother ? seenBookIds : new Set());
    if (matched.length === 0 && wantsAnother) {
      // Tüm aynı tür kitaplar tüketildiyse yüksek puanlı görülmemiş kitaplara geç
      matched = snapshot.uniqueBooks
        .filter(b => !seenBookIds.has(b.id))
        .sort((a, b) => (b.rating || 0) - (a.rating || 0))
        .slice(0, 3)
        .map(book => ({
          book,
          reason: `${book.genre || book.category || 'Edebiyat'} • ★ ${book.rating} • ${book.pages} sf.`
        }));
    }

    if (matched.length > 0) {
      const lead = matchedEmpathy
        ? `💛 ${matchedEmpathy.intro}`
        : wantsAnother
        ? '✨ Önceki önerilerden farklı, henüz göstermediğim 3 yeni eser seçtim:'
        : `✨ İsteğine göre **${snapshot.uniqueBooks.length} kitaplık** Kenar kataloğunu taradım ve en uygun eşleşmeleri çıkardım:`;
      return {
        reply: `${lead}\n\n${matched.map(m => `• **${m.book.title}** — *${m.book.author}* (${m.book.pages} sf., ★ ${m.book.rating}) — ${m.reason}`).join('\n')}\n\nKartlardan **İncele** veya **Sepet** butonuna basabilir, ya da doğrudan *"${matched[0].book.title} kitabını istek sepetime ekle"* yazabilirsin!`,
        recommendedBooks: matched,
        actions: [{ label: 'Keşfet’te Daha Fazla Gör', tab: 'research' }],
        followUps: [
          'Başka öner',
          matched.length >= 2 ? `${matched[0].book.title} ile ${matched[1].book.title}'ı karşılaştır` : 'Bunlardan en kısa olanı hangisi?',
          `${matched[0].book.title} kitabını istek sepetime ekle`
        ],
        mode: 'kenar-agent-ai',
        confidence: 'high'
      };
    }
  }

  // 7. SELAMLAŞMA / TEŞEKKÜR / GENEL SOHBET
  const isGreeting =
    /^(merhaba|selam|selamlar|slm|mrb|gunaydin|iyi aksamlar|iyi geceler|hey|hi|hello)(\s|$)/.test(qNorm) ||
    qNorm.includes('nasilsin') ||
    qNorm.includes('tesekkur') ||
    qNorm.includes('sag ol') ||
    qNorm.includes('eyvallah');

  if (isGreeting) {
    return {
      reply: `Merhaba ${snapshot.currentUser?.firstName || 'Okur'}! ✨ Ben **Kenar AI**.\n\nSana **Kenar sitesinin her özelliği** hakkında (odalar, kredi/yıldızlı okur şartı, kronometre, 3D klasörler, güvenlik kasası, temalar, DM kuralı), **kendi hesabının canlı verileri** hakkında ya da **${snapshot.uniqueBooks.length} kitaplık katalog** hakkında yardımcı olabilirim. Ne sormak istersin?`,
      recommendedBooks: [],
      actions: [],
      followUps: [
        'Bu sitede neler yapabilirim?',
        'Şu anki okuma durumum ve istatistiklerim ne?',
        'Nasıl kitap odası açarım?',
        'Yağmurlu bir akşam için roman öner'
      ],
      mode: 'kenar-site-ai'
    };
  }

  // 8. TEMİZ & DÜRÜST FALLBACK (ASLA RASTGELE KİTAP UYDURMAZ)
  return {
    reply: `Sorunu site özellikleri, hesabın veya kitap kataloğundaki başlıklarla kesin olarak eşleştiremedim — rastgele kitap veya tahmin üretmek istemiyorum.\n\nBana **Kenar hakkında** şunları doğrudan sorabilirsin:\n• **Site kullanımı & kurallar:** *"Burada neler yapılıyor?", "Oda nasıl açılır?", "Nasıl mesaj atarım?", "Kitap yükleyebilir miyim?", "E-posta onay kodu nasıl çalışır?"*\n• **Kendi verilerin:** *"Şu an ne okuyorum?", "İstatistiklerim ne?", "İstek sepetimde neler var?", "Aktif odalar hangileri?"*\n• **Kitap & Yazarlar:** *"Dune hakkında bilgi ver", "Sabahattin Ali kitapları", "Kısa ve hüzünlü bir klasik öner"*\n\n💡 Site dışı genel konularda serbest sohbet için **API Motoru** sekmesinden Gemini, OpenAI veya Groq anahtarını da bağlayabilirsin.`,
    recommendedBooks: [],
    actions: [
      { label: 'API Motoru Ayarları', action: 'ai_tab_settings' }
    ],
    followUps: [
      'Burada neler yapılıyor?',
      'Şu anki okuma durumum ne?',
      'Aktif kitap odaları neler?',
      'Güvenlik merkezi ne işe yarıyor?'
    ],
    mode: 'kenar-site-ai',
    confidence: 'low'
  };
}
