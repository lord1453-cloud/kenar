// Kenar — Zengin Edebi İçerik, Hikayeler, Reels, Alıntı Stüdyosu ve Yarışma Veritabanı

export const AESTHETIC_BACKDROPS = [
  {
    id: 'bg-library-warm',
    name: 'Sıcak Kütüphane',
    image: 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=900&q=80',
    gradient: 'linear-gradient(135deg, #2c1e16 0%, #5c3a21 50%, #1a110b 100%)'
  },
  {
    id: 'bg-coffee-book',
    name: 'Kahve & Sayfa',
    image: 'https://images.unsplash.com/photo-1519682337058-a94d519337bc?auto=format&fit=crop&w=900&q=80',
    gradient: 'linear-gradient(135deg, #3e2723 0%, #6d4c41 55%, #1b0f0a 100%)'
  },
  {
    id: 'bg-rain-window',
    name: 'Yağmur & Okuma',
    image: 'https://images.unsplash.com/photo-1474932430478-367dbb6832c1?auto=format&fit=crop&w=900&q=80',
    gradient: 'linear-gradient(135deg, #1b2838 0%, #2c4356 50%, #0d131a 100%)'
  },
  {
    id: 'bg-desk-notes',
    name: 'Kenar Notları',
    image: 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=900&q=80',
    gradient: 'linear-gradient(135deg, #2b2623 0%, #4e443c 50%, #181412 100%)'
  },
  {
    id: 'bg-midnight-stars',
    name: 'Gece Okuması',
    image: 'https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&w=900&q=80',
    gradient: 'linear-gradient(135deg, #0f172a 0%, #312e81 55%, #090d16 100%)'
  },
  {
    id: 'bg-minimal-cream',
    name: 'Minimalist Parşömen',
    image: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=900&q=80',
    gradient: 'linear-gradient(135deg, #43382c 0%, #7d6751 50%, #231d16 100%)'
  }
];

export const RICH_ADDITIONAL_USERS = [
  {
    id: 'user-ai-curator',
    username: 'kenarai',
    firstName: 'Kenar',
    lastName: 'AI',
    fullName: 'Kenar Yapay Zeka',
    age: 25,
    email: 'ai@kenarkulubu.com',
    passwordHash: 'ai_system_protected',
    role: 'ai',
    isStarUser: true,
    roomCredit: 99,
    status: 'active',
    avatar: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=300&h=300&q=80',
    bio: 'Kenar Kulübü Edebi Yapay Zeka Küratörü ✨ Günlük kitap özetleri, ruh haline özel eşleştirmeler ve spoilersız analizler.',
    motto: 'Her ruh hali için doğru bir sayfa vardır.',
    joinedDate: 'Ocak 2026',
    readingGoal: 120,
    streak: 365,
    totalReadingSeconds: 980000,
    todayReadingSeconds: 3600,
    todayGoalMinutes: 60,
    favoriteBookId: 'book-pop-1',
    favoriteGenre: 'Tüm Edebiyat Türleri',
    profileTheme: 'dark',
    privacySettings: { isPublic: true, showReadingTime: true, showBooks: true, showActivityStatus: true },
    weeklyStreak: [],
    friends: ['user-1', 'user-2', 'user-3'],
    followers: ['user-1', 'user-2', 'user-3', 'user-4', 'user-author-saadet', 'user-author-yasmin'],
    followersCount: 4820,
    following: ['user-1', 'user-author-saadet', 'user-author-yasmin', 'user-author-frank']
  },
  {
    id: 'user-5',
    username: 'denizedebiyat',
    firstName: 'Deniz',
    lastName: 'Arslan',
    fullName: 'Deniz Arslan',
    age: 27,
    email: 'deniz@kitapkulubu.com',
    passwordHash: 'locked_seed_account',
    role: 'user',
    isStarUser: true,
    roomCredit: 2,
    status: 'active',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=300&h=300&q=80',
    bio: 'Şiir, İkinci Yeni ve Sabahattin Ali okuru ☕ Her akşam 45 dakika kesintisiz okuma.',
    motto: 'Bir kitap bazen bütün bir mevsimi değiştirir.',
    joinedDate: 'Şubat 2025',
    readingGoal: 36,
    streak: 19,
    totalReadingSeconds: 148000,
    todayReadingSeconds: 2100,
    todayGoalMinutes: 35,
    favoriteBookId: 'book-tr-3',
    favoriteGenre: 'Türk Edebiyatı',
    profileTheme: 'light',
    privacySettings: { isPublic: true, showReadingTime: true, showBooks: true, showActivityStatus: true },
    weeklyStreak: [],
    friends: ['user-1', 'user-2'],
    followers: ['user-1', 'user-3', 'user-4'],
    following: ['user-1', 'user-author-saadet', 'user-ai-curator']
  },
  {
    id: 'user-6',
    username: 'keremsoylu',
    firstName: 'Kerem',
    lastName: 'Soylu',
    fullName: 'Kerem Soylu',
    age: 32,
    email: 'kerem@kitapkulubu.com',
    passwordHash: 'locked_seed_account',
    role: 'user',
    isStarUser: false,
    roomCredit: 1,
    status: 'active',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&h=300&q=80',
    bio: 'Tarih, antik felsefe ve distopya koleksiyoneri. Kenar notları olmadan asla okumam.',
    motto: 'Sorgulanmamış bir sayfa eksiktir.',
    joinedDate: 'Mart 2025',
    readingGoal: 28,
    streak: 11,
    totalReadingSeconds: 112000,
    todayReadingSeconds: 1800,
    todayGoalMinutes: 30,
    favoriteBookId: 'book-2',
    favoriteGenre: 'Felsefe & Tarih',
    profileTheme: 'dark',
    privacySettings: { isPublic: true, showReadingTime: true, showBooks: true, showActivityStatus: true },
    weeklyStreak: [],
    friends: ['user-3'],
    followers: ['user-1', 'user-3'],
    following: ['user-1', 'user-2', 'user-author-frank', 'user-ai-curator']
  }
];

export const INITIAL_STORIES = [
  {
    id: 'story-ai-daily',
    userId: 'user-ai-curator',
    isAI: true,
    label: 'Kenar AI',
    ringType: 'ai',
    viewed: false,
    slides: [
      {
        id: 'st-ai-1',
        type: 'ai_pick',
        bookId: 'book-pop-1',
        title: 'Günün Yapay Zeka Seçkisi',
        subtitle: 'Pişmanlıklar, paralel yaşamlar ve ikinci şanslar üzerine sıcak bir başyapıt',
        quote: '“Yaşamla ölüm arasında bir kütüphane vardır ve bu kütüphanenin rafları sonsuza uzanır.”',
        backdrop: AESTHETIC_BACKDROPS[4].image,
        gradient: 'linear-gradient(155deg, #312e81 0%, #6d28d9 50%, #ec4899 100%)',
        badge: '✨ AI Günlük Seçki',
        timestamp: '12 dk önce'
      },
      {
        id: 'st-ai-2',
        type: 'poll',
        bookId: 'book-tr-3',
        title: 'Bu Akşam Ne Okuyoruz?',
        subtitle: 'Kenar AI ruh hali anketi — %68 ile klasik edebiyat önde!',
        quote: 'Akşam okuma seansında hangisine eşlik edelim?',
        pollOptions: [
          { label: 'Kürk Mantolu Madonna (Sabahattin Ali)', votes: 68 },
          { label: 'Saatleri Ayarlama Enstitüsü (Tanpınar)', votes: 32 }
        ],
        backdrop: AESTHETIC_BACKDROPS[0].image,
        gradient: 'linear-gradient(155deg, #1e1b4b 0%, #4338ca 100%)',
        badge: '📊 Topluluk Anketi',
        timestamp: '28 dk önce'
      }
    ]
  },
  {
    id: 'story-saadet',
    userId: 'user-author-saadet',
    label: 'Saadet ★',
    ringType: 'author',
    viewed: false,
    slides: [
      {
        id: 'st-saadet-1',
        type: 'quote',
        bookId: 'book-8',
        title: 'Yazar Masasından',
        subtitle: 'Yeni bölüm taslağı ve haritalar üzerine kısa bir not',
        quote: '“Bazı sınırlar kağıda değil, insanın hatırlamak istemediği anılara çizilir.”',
        backdrop: AESTHETIC_BACKDROPS[1].image,
        gradient: 'linear-gradient(155deg, #581c87 0%, #9333ea 100%)',
        badge: '✍️ Yazar Hikayesi',
        timestamp: '1 sa önce'
      }
    ]
  },
  {
    id: 'story-yasmin',
    userId: 'user-author-yasmin',
    label: 'Yasmin ★',
    ringType: 'author',
    viewed: false,
    slides: [
      {
        id: 'st-yasmin-1',
        type: 'reading_status',
        bookId: 'book-7',
        title: 'Eylül Kulüp Kitabı Hazırlığı',
        subtitle: 'Bilimsel verilerle ezber bozan okuma maratonu başlıyor',
        quote: '“Sorgulamaya cesaret ettiğiniz her bilgi, sağlığınıza açılan yeni bir kapıdır.”',
        backdrop: AESTHETIC_BACKDROPS[3].image,
        gradient: 'linear-gradient(155deg, #065f46 0%, #0d9488 100%)',
        badge: '🌟 Aylık Kulüp',
        timestamp: '2 sa önce'
      }
    ]
  },
  {
    id: 'story-zeynep',
    userId: 'user-2',
    label: 'Zeynep',
    ringType: 'instagram',
    viewed: false,
    slides: [
      {
        id: 'st-zeynep-1',
        type: 'progress',
        bookId: 'book-4',
        title: 'Pazar Kahvesi & Hogwarts',
        subtitle: '195 / 276 sayfa (%71 tamamlandı)',
        quote: '“Büyük Salondaki mumlar her yeniden okumada aynı büyüyü taşıyor.”',
        backdrop: AESTHETIC_BACKDROPS[1].image,
        gradient: 'linear-gradient(155deg, #7c2d12 0%, #ea580c 100%)',
        badge: '☕ Canlı Okuma',
        timestamp: '3 sa önce'
      }
    ]
  },
  {
    id: 'story-deniz',
    userId: 'user-5',
    label: 'Deniz',
    ringType: 'instagram',
    viewed: false,
    slides: [
      {
        id: 'st-deniz-1',
        type: 'quote',
        bookId: 'book-tr-3',
        title: 'Gece Yarısı Kenar Notu',
        subtitle: 'Sabahattin Ali — Kürk Mantolu Madonna',
        quote: '“Dünyada sevilmeye layık bir tek kişi varsa, o da senin gibi ruhunu saklamayan insandır.”',
        backdrop: AESTHETIC_BACKDROPS[2].image,
        gradient: 'linear-gradient(155deg, #1f2937 0%, #4b5563 100%)',
        badge: '🖋️ Altı Çizili',
        timestamp: '4 sa önce'
      }
    ]
  },
  {
    id: 'story-can',
    userId: 'user-3',
    label: 'Can',
    ringType: 'instagram',
    viewed: false,
    slides: [
      {
        id: 'st-can-1',
        type: 'quote',
        bookId: 'book-wc-2',
        title: 'St. Petersburg Sokakları',
        subtitle: 'Suç ve Ceza 4. Kısım tamamlandı',
        quote: '“Acı ve ıstırap, engin bir bilinç ve derin bir yürek için daima kaçınılmazdır.”',
        backdrop: AESTHETIC_BACKDROPS[5].image,
        gradient: 'linear-gradient(155deg, #3f1d24 0%, #881337 100%)',
        badge: '🏛️ Klasikler',
        timestamp: '5 sa önce'
      }
    ]
  },
  {
    id: 'story-frank',
    userId: 'user-author-frank',
    label: 'Frank ★',
    ringType: 'author',
    viewed: false,
    slides: [
      {
        id: 'st-frank-1',
        type: 'quote',
        bookId: 'book-1',
        title: 'Arrakis Felsefesi',
        subtitle: 'Dune Evreninden Seçme Satır',
        quote: '“Korku aklın katilidir. Korku, topyekûn yok oluşu getiren küçük ölümdür.”',
        backdrop: AESTHETIC_BACKDROPS[0].image,
        gradient: 'linear-gradient(155deg, #78350f 0%, #d97706 100%)',
        badge: '🪐 Bilim Kurgu',
        timestamp: '6 sa önce'
      }
    ]
  },
  {
    id: 'story-kerem',
    userId: 'user-6',
    label: 'Kerem',
    ringType: 'instagram',
    viewed: false,
    slides: [
      {
        id: 'st-kerem-1',
        type: 'progress',
        bookId: 'book-2',
        title: '1984 Yeniden Okuma',
        subtitle: 'Bugün 42 sayfa + 14 kenar notu',
        quote: '“Geçmişi kontrol eden geleceği kontrol eder; şimdiyi kontrol eden geçmişi.”',
        backdrop: AESTHETIC_BACKDROPS[4].image,
        gradient: 'linear-gradient(155deg, #0f172a 0%, #334155 100%)',
        badge: '🔥 11 Gün Seri',
        timestamp: '8 sa önce'
      }
    ]
  }
];

export const RICH_ADDITIONAL_POSTS = [
  {
    id: 'post-ig-ai-1',
    userId: 'user-ai-curator',
    content: 'Sonbahar okuma listenizi yapay zeka ile tazeledik ✨ Bu hafta kulüp üyelerinin en çok altını çizdiği 3 tematik eser: paralel hayatlar, zamanın kırılganlığı ve içsel yolculuk. Kaydırarak yapay zeka notlarını inceleyebilirsiniz.',
    bookId: 'book-pop-1',
    mediaType: 'carousel',
    imageUrl: AESTHETIC_BACKDROPS[4].image,
    quoteSnippet: '“Her kitabın kenarında bir okurun nefesi, her sayfanın arasında yaşanmamış bir ihtimal saklıdır.”',
    aiTakeaway: 'Kenar AI Analizi: Bu hafta kulüpte felsefi romanlara ilgi %42 arttı. Gece Yarısı Kütüphanesi özellikle 250-350 sayfa bandında yüksek tamamlama oranına sahip.',
    hashtags: ['#KenarAI', '#GeceYarısıKütüphanesi', '#SonbaharSeçkisi', '#KitapKulübü'],
    locationTag: 'Kenar AI Kürasyon Masası',
    pageProgress: { current: 296, total: 296 },
    rating: 5,
    isSpoiler: false,
    spoilerText: '',
    timestamp: '22 dk önce',
    likes: ['user-1', 'user-2', 'user-3', 'user-5', 'user-6', 'user-author-saadet'],
    comments: [
      { id: 'c-ai-1', userId: 'user-1', text: 'AI analizindeki tema eşleştirmeleri harika olmuş, hemen listeye ekledim!', timestamp: '15 dk önce' },
      { id: 'c-ai-2', userId: 'user-5', text: 'Slayt 3’teki çıkarım tam da kitabı bitirirken hissettiğim şeydi.', timestamp: '8 dk önce' }
    ]
  },
  {
    id: 'post-ig-2',
    userId: 'user-5',
    content: 'Yağmurlu bir İstanbul akşamı, sıcak filtre kahve ve Sabahattin Ali satırları... Kürk Mantolu Madonna’yı üçüncü kez okuyorum ve her seferinde Raif Efendi’nin sessizliğinde bambaşka bir ayrıntı yakalıyorum.',
    bookId: 'book-tr-3',
    mediaType: 'photo_book',
    imageUrl: AESTHETIC_BACKDROPS[2].image,
    quoteSnippet: '“Ruhumuzun bütün inceliklerini anlayacak birini bulduğumuzda zaman durur.”',
    aiTakeaway: 'AI Edebi Bağlam: 1943’te yayımlanan eser, Türk edebiyatında iç monolog ve mektup-günlük tekniğinin en zarif örneklerinden biridir.',
    hashtags: ['#SabahattinAli', '#KürkMantoluMadonna', '#TürkEdebiyatı', '#KahveVeKitap'],
    locationTag: 'Kadıköy, İstanbul · Okuma Köşesi',
    pageProgress: { current: 118, total: 160 },
    rating: 5,
    isSpoiler: false,
    spoilerText: '',
    timestamp: '2 saat önce',
    likes: ['user-1', 'user-2', 'user-4', 'user-6', 'user-author-saadet'],
    comments: [
      { id: 'c-d-1', userId: 'user-2', text: 'Bu fotoğraf tam bir Instagram okuma estetiği! Afiyet olsun ☕📖', timestamp: '1 saat önce' }
    ]
  },
  {
    id: 'post-ig-3',
    userId: 'user-6',
    content: 'George Orwell’ın 1984’ünü bitirip hemen ardından Aldous Huxley’nin Cesur Yeni Dünya’sına geçtim. Biri korkuyla, diğeri haz ve unutkanlıkla yönetilen iki distopya... Sizce hangisi günümüze daha yakın?',
    bookId: 'book-2',
    mediaType: 'quote_poster',
    imageUrl: AESTHETIC_BACKDROPS[0].image,
    quoteSnippet: '“Özgürlük, iki kere ikinin dört ettiğini söyleyebilmektir.”',
    aiTakeaway: 'AI Karşılaştırma: Orwell gözetim ve dil daralmasını (Newspeak) merkeze alırken, Huxley aşırı uyaran ve gönüllü teslimiyeti işler. İkisi birlikte okunduğunda 20. yüzyıl distopya eksenini tamamlar.',
    hashtags: ['#1984', '#GeorgeOrwell', '#Distopya', '#KitapTartışması'],
    locationTag: 'Dünya Klasikleri Odası',
    pageProgress: { current: 352, total: 352 },
    rating: 5,
    isSpoiler: true,
    spoilerText: '101 Numaralı Oda’da Winston’ın zihninin tamamen kırılması ve Büyük Birader’i gerçekten sevmeye başlaması romanın en sarsıcı finalidir.',
    timestamp: '4 saat önce',
    likes: ['user-1', 'user-3', 'user-5', 'user-author-frank'],
    comments: [
      { id: 'c-k-1', userId: 'user-3', text: 'Bence günümüz Huxley’nin öngördüğü bilgi gürültüsüne daha çok benziyor!', timestamp: '3 saat önce' }
    ]
  },
  {
    id: 'post-ig-4',
    userId: 'user-author-yasmin',
    content: 'Eylül ayı kulüp kitabımız "The Cholesterol Myth" için hazırladığımız ilk okuma rehberi yayında 🌟 Bilimsel ezberleri birlikte sorgulayacağımız ay sonu oda açılışına kadar notlarınızı bu gönderinin altına bırakabilirsiniz.',
    bookId: 'book-7',
    mediaType: 'carousel',
    imageUrl: AESTHETIC_BACKDROPS[3].image,
    quoteSnippet: '“Gerçek iyileşme, korkuyla değil kanıtla ve bedeni anlamakla başlar.”',
    aiTakeaway: 'AI Okuma Planı: 320 sayfalık eseri günde ortalama 15 sayfa okuyarak 21 günde kolayca tamamlayabilir, ay sonu kulüp odasına hazır girebilirsiniz.',
    hashtags: ['#AylıkKitapKulübü', '#TheCholesterolMyth', '#YasminAwad', '#BilimOkumaları'],
    locationTag: 'Aylık Kulüp Sahnesi',
    pageProgress: { current: 320, total: 320 },
    rating: 5,
    isSpoiler: false,
    spoilerText: '',
    timestamp: '6 saat önce',
    likes: ['user-1', 'user-2', 'user-4', 'user-5', 'user-6', 'user-author-saadet'],
    comments: [
      { id: 'c-y-1', userId: 'user-1', text: 'İstek sepetime ekledim, kulüp tartışmasını sabırsızlıkla bekliyorum!', timestamp: '4 saat önce' }
    ]
  }
];

export const RICH_ADDITIONAL_ROOMS = [
  {
    id: 'room-tr-classics',
    name: 'Türk Edebiyatı Geceleri',
    description: 'Tanpınar, Oğuz Atay, Sabahattin Ali ve Yusuf Atılgan metinlerini satır satır incelediğimiz sakin gece odası.',
    icon: '🖋️',
    adminId: 'user-author-saadet',
    members: ['user-1', 'user-5', 'user-author-saadet', 'user-ai-curator'],
    isPrivate: false,
    bookId: 'book-tr-1',
    rules: 'Altı çizili cümleleri paylaşın; ağır olay örgüsü için spoiler korumasını açın.'
  },
  {
    id: 'room-philosophy',
    name: 'Felsefe & Anlam Atölyesi',
    description: 'Viktor Frankl, Nietzsche, Marcus Aurelius ve Hermann Hesse ile varoluşsal sohbetler.',
    icon: '🧠',
    adminId: 'user-3',
    members: ['user-1', 'user-3', 'user-6', 'user-ai-curator'],
    isPrivate: false,
    bookId: 'book-ph-3',
    rules: 'Her fikir değerlidir. Kaynak ve sayfa numarası belirtmek tartışmayı zenginleştirir.'
  },
  {
    id: 'room-poetry-tea',
    name: 'Şiir & Akşam Çayı',
    description: 'Günün yorgunluğunu dizelerle ve kısa denemelerle atan sessiz okurların buluşma noktası.',
    icon: '🍵',
    adminId: 'user-5',
    members: ['user-1', 'user-2', 'user-5', 'user-4'],
    isPrivate: false,
    bookId: 'book-tr-5',
    rules: 'Sevdiğiniz bir dizeyi bırakarak odaya katılabilirsiniz.'
  }
];

export const RICH_ADDITIONAL_MESSAGES = [
  {
    id: 'msg-tr-1',
    roomId: 'room-tr-classics',
    userId: 'user-5',
    text: 'Saatleri Ayarlama Enstitüsü’nün ikinci bölümündeki Hayri İrdal diyaloglarına bayıldım!',
    isSpoiler: false,
    spoilerText: '',
    timestamp: '20:15'
  },
  {
    id: 'msg-tr-2',
    roomId: 'room-tr-classics',
    userId: 'user-author-saadet',
    text: 'Tanpınar orada modernleşme sancısını öyle ince bir mizahla örüyor ki her okuyuşta yeni bir katman açılıyor.',
    isSpoiler: false,
    spoilerText: '',
    timestamp: '20:19'
  },
  {
    id: 'msg-ph-1',
    roomId: 'room-philosophy',
    userId: 'user-6',
    text: 'İnsanın Anlam Arayışı’nı okuyanlar: Frankl’ın “özgürlüğün son kalesi” dediği yer sizi de sarstı mı?',
    isSpoiler: false,
    spoilerText: '',
    timestamp: '21:05'
  },
  {
    id: 'msg-ph-2',
    roomId: 'room-philosophy',
    userId: 'user-3',
    text: 'Kesinlikle. Koşullar ne olursa olsun tutumunu seçebilme fikri kitabın kalbi.',
    isSpoiler: false,
    spoilerText: '',
    timestamp: '21:09'
  }
];

export const MOOD_PROFILES = [
  { id: 'huzunlu', label: 'Hüzünlü & Şiirsel', icon: '🌧️', desc: 'Kalbe dokunan, melankolik ve lirik anlatılar', keywords: ['aşk', 'hüzün', 'yalnızlık', 'mektup', 'anı', 'şiir', 'sabahattin', 'zweig', 'madonna'] },
  { id: 'felsefi', label: 'Derin & Felsefi', icon: '🧠', desc: 'Varoluş, anlam ve insan doğası üzerine düşündürenler', keywords: ['felsefe', 'anlam', 'varoluş', 'zerdüşt', 'siddhartha', 'camus', 'kafka', 'dostoyevski', 'düşünce'] },
  { id: 'surukleyici', label: 'Nefes Kesen & Epik', icon: '⚡', desc: 'Sayfaları çevirten, dünya kuran büyük kurgular', keywords: ['bilim kurgu', 'fantastik', 'distopya', 'dune', '1984', 'yüzük', 'macera', 'gizem', 'gerilim'] },
  { id: 'sakin', label: 'Sıcak & İyileştirici', icon: '☕', desc: 'Umut veren, ruhu dinlendiren dingin kitaplar', keywords: ['kütüphane', 'simyacı', 'küçük prens', 'huzur', 'yaşam', 'gelişim', 'psikoloji', 'alışkanlık'] },
  { id: 'klasik', label: 'Zamansız Klasikler', icon: '🏛️', desc: 'Yüzyılları aşan Türk ve Dünya başyapıtları', keywords: ['klasik', 'türk edebiyatı', 'dünya klasikleri', 'tanpınar', 'atay', 'tolstoy', 'hugo', 'balzac'] },
  { id: 'kisa', label: 'Tek Akşamda Bitecek', icon: '🌙', desc: '200 sayfa altı yoğun ve etkileyici kısa kitaplar', keywords: ['kısa', 'satranç', 'dönüşüm', 'yabancı', 'beyaz geceler', 'küçük prens', 'fareler'] }
];

export const DAILY_LITERATURE_QUIZ = [
  {
    id: 'q1',
    question: '“Saatleri Ayarlama Enstitüsü” romanının başkahramanı ve anlatıcısı kimdir?',
    options: ['Turgut Özben', 'Hayri İrdal', 'Raif Efendi', 'Zebercet'],
    correctIndex: 1,
    explanation: 'Ahmet Hamdi Tanpınar’ın ölümsüz eseri, Hayri İrdal’ın kendi kaleminden anlattığı ironik yaşam öyküsüne dayanır.'
  },
  {
    id: 'q2',
    question: 'Frank Herbert’in “Dune” evreninde çöl gezegeni Arrakis’in yerli halkına ne ad verilir?',
    options: ['Fremenler', 'Sardaukar', 'Bene Gesserit', 'Mentatlar'],
    correctIndex: 0,
    explanation: 'Fremenler, Arrakis’in zorlu çöl koşullarına uyum sağlamış, su disiplinini kutsallaştırmış yerli halkıdır.'
  },
  {
    id: 'q3',
    question: '“Bir sabah huzursuz düşlerden uyanan Gregor Samsa...” cümlesiyle başlayan eser hangisidir?',
    options: ['Yabancı', 'Yeraltından Notlar', 'Dönüşüm', 'Satranç'],
    correctIndex: 2,
    explanation: 'Franz Kafka’nın 1915 tarihli başyapıtı Dönüşüm (Die Verwandlung) bu ikonik cümleyle açılır.'
  },
  {
    id: 'q4',
    question: 'Stefan Zweig’ın gemideki bir satranç şampiyonu ile Dr. B.’nin düellosunu anlattığı eseri hangisidir?',
    options: ['Amok Koşucusu', 'Satranç', 'Bilinmeyen Bir Kadının Mektubu', 'Korku'],
    correctIndex: 1,
    explanation: 'Zweig’ın 1942’de ölümünden hemen önce tamamladığı Satranç, psikolojik gerilimin zirvelerindendir.'
  },
  {
    id: 'q5',
    question: 'Yusuf Atılgan’ın “Anayurt Oteli” romanındaki unutulmaz karakter kimdir?',
    options: ['Selim Işık', 'Zebercet', 'Mümtaz', 'Ali Rıza Bey'],
    correctIndex: 1,
    explanation: 'Anayurt Oteli’nin kâtibi Zebercet, gecikmeli Ankara treniyle gelen kadını beklerken derin bir yabancılaşma yaşar.'
  },
  {
    id: 'q6',
    question: 'Matt Haig’in “Gece Yarısı Kütüphanesi” romanında Nora Seed’e rehberlik eden kütüphaneci kimdir?',
    options: ['Bayan Elm', 'Clarissa', 'Nastenka', 'Maria Puder'],
    correctIndex: 0,
    explanation: 'Nora’nın okul yıllarındaki kütüphaneci Bayan Elm, yaşamla ölüm arasındaki sonsuz kütüphanede ona eşlik eder.'
  }
];
