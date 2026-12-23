// Eski sahte/örnek kullanıcı kimlikleri ve e-postaları (yalnızca localStorage/store temizliği için)
export const LEGACY_SEED_USER_IDS = [
  'user-1',
  'user-2',
  'user-3',
  'user-4',
  'user-5',
  'user-6',
  'user-author-yasmin',
  'user-author-saadet',
  'user-author-frank',
  'user-ai-curator'
];

export const LEGACY_SEED_EMAILS = [
  'kurucu@kitapkulubu.com',
  'zeynep@kitapkulubu.com',
  'can@kitapkulubu.com',
  'elif@kitapkulubu.com',
  'yasmin@kitapkulubu.com',
  'saadet@kitapkulubu.com',
  'frank@dune.org',
  'ai@kenarkulubu.com',
  'deniz@kitapkulubu.com',
  'kerem@kitapkulubu.com'
];

// Yalnızca gerçek kayıtlı kullanıcılar tutulur — sahte/örnek profil yok
export const INITIAL_USERS = [];

export const INITIAL_USER_FOLDERS = [];

export const INITIAL_FRIEND_REQUESTS = [];

export const INITIAL_MONTHLY_USER_STATS = [];

export const INITIAL_MODERATION_LOGS = [];

export const INITIAL_BOOKS = [
  {
    id: 'book-1',
    title: 'Dune',
    author: 'Frank Herbert',
    cover: 'https://img.kitapyurdu.com/v1/getImage/fn:11494736/wi:400/wh:9d3c3c37e',
    pages: 712,
    genre: 'Bilim Kurgu',
    rating: 4.8,
    readersCount: 1420,
    description: 'Modern bilim kurgunun zirve noktası kabul edilen Dune, çöl gezegeni Arrakis ve Paul Atreides\'in destansı yolculuğunu anlatır.'
  },
  {
    id: 'book-2',
    title: '1984',
    author: 'George Orwell',
    cover: 'https://img.kitapyurdu.com/v1/getImage/fn:11484453/wi:400/wh:394670a5c',
    pages: 352,
    genre: 'Distopya',
    rating: 4.9,
    readersCount: 2840,
    description: 'Büyük Birader\'in gözetimindeki Okyanusya\'da hakikati arayan Winston Smith\'in unutulmaz hikayesi.'
  },
  {
    id: 'book-3',
    title: 'Saatleri Ayarlama Enstitüsü',
    author: 'Ahmet Hamdi Tanpınar',
    cover: 'https://img.kitapyurdu.com/v1/getImage/fn:11964184/wi:400/wh:fa194c3f1',
    pages: 400,
    genre: 'Klasik',
    rating: 4.7,
    readersCount: 890,
    description: 'Doğu ile Batı arasında bocalayan modernleşme maceramızın en derin ve incelikli hicvi.'
  },
  {
    id: 'book-4',
    title: 'Harry Potter ve Felsefe Taşı',
    author: 'J.K. Rowling',
    cover: 'https://img.kitapyurdu.com/v1/getImage/fn:1109383/wi:400/wh:3772411d9',
    pages: 276,
    genre: 'Fantastik',
    rating: 4.8,
    readersCount: 3410,
    description: 'Hogwarts Cadılık ve Büyücülük Okulu\'na adım atan Harry Potter\'ın büyülü dünyadaki ilk yılı.'
  },
  {
    id: 'book-5',
    title: 'Yabancı',
    author: 'Albert Camus',
    cover: 'https://img.kitapyurdu.com/v1/getImage/fn:11398685/wi:400/wh:d2b829b49',
    pages: 110,
    genre: 'Felsefe',
    rating: 4.6,
    readersCount: 1650,
    description: 'Meursault\'un cezayir güneşinde işlediği bir cinayet ve ardından gelen absürt yabancılaşma.'
  },
  {
    id: 'book-6',
    title: 'Bilinmeyen Bir Kadının Mektubu',
    author: 'Stefan Zweig',
    cover: 'https://img.kitapyurdu.com/v1/getImage/fn:1021523/wi:400/wh:8dbc96fc8',
    pages: 64,
    genre: 'Klasik',
    rating: 4.7,
    readersCount: 2190,
    description: 'Bütün bir ömrü tek bir insana adanmış tutkulu ve karşılıksız bir aşkın mektuplarda yankılanışı.'
  },
  {
    id: 'book-7',
    title: 'The Cholesterol Myth',
    author: 'Yasmin Awad',
    cover: './covers/the-cholesterol-myth.jpg',
    pages: 320,
    genre: 'Health | Low Carb',
    rating: 4.55,
    readersCount: 426321,
    description: "You've been told that cholesterol is the villain behind heart disease, stroke, and early death but what if you've been lied to all along? Eat the Damn Butter. End the War on Fat. Remember What Healing Feels Like."
  },
  {
    id: 'book-8',
    title: "The Mapmaker's Lament",
    author: 'Celeste Anwar',
    cover: './covers/the-mapmakers-lament.jpg',
    pages: 384,
    genre: 'Fantastik & Macera',
    rating: 4.75,
    readersCount: 84200,
    description: 'Bilinmeyen coğrafyaların büyülü haritalarını çizen yalnız bir kartografın, kadim bir imparatorluğun silinen sınırlarını arayış destanı.'
  }
];

export const INITIAL_USER_BOOKS = [];

export const INITIAL_READING_SESSIONS = [];

// Gerçek kullanıcıların katılacağı konu bazlı kitap odaları (sahte üye yok)
export const INITIAL_ROOMS = [
  {
    id: 'room-1',
    name: 'Bilim Kurgu ve Gelecek',
    description: 'Dune, Vakıf, Üç Cisim Problemi gibi eserleri derinlemesine tartıştığımız sakin okuma odası.',
    icon: '🪐',
    adminId: null,
    members: [],
    isPrivate: false,
    rules: 'Saygı çerçevesinde tartışalım. Spoiler içeren mesajlara spoiler etiketi ekleyelim.'
  },
  {
    id: 'room-2',
    name: 'Dünya Klasikleri ve Felsefe',
    description: 'Camus, Kafka, Dostoyevski ve Tanpınar satırlarında düşünce yolculukları.',
    icon: '🏛️',
    adminId: null,
    members: [],
    isPrivate: false,
    rules: 'Metin analizi ve düşünce paylaşımı ön plandadır.'
  },
  {
    id: 'room-3',
    name: 'Fantastik Edebiyat Kulübü',
    description: 'Orta Dünya\'dan Büyücülük Dünyası\'na uzanan fantastik okuma topluluğu.',
    icon: '🧙',
    adminId: null,
    members: [],
    isPrivate: false,
    rules: 'Kitap ve evren lore tartışmaları serbesttir.'
  }
];

export const INITIAL_MESSAGES = [];

export const INITIAL_POSTS = [];

export const INITIAL_REVIEWS = [];

export const INITIAL_NOTIFICATIONS = [];

export const INITIAL_ADMIN_LOGS = [];

