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

// Yalnızca gerçek kayıtlı kullanıcılar tutulur — sahte/örnek profil, hikaye, gönderi ve mesaj yok
export const RICH_ADDITIONAL_USERS = [];

export const INITIAL_STORIES = [];

export const RICH_ADDITIONAL_POSTS = [];

export const RICH_ADDITIONAL_ROOMS = [
  {
    id: 'room-tr-classics',
    name: 'Türk Edebiyatı Geceleri',
    description: 'Tanpınar, Oğuz Atay, Sabahattin Ali ve Yusuf Atılgan metinlerini satır satır incelediğimiz sakin gece odası.',
    icon: '🖋️',
    adminId: null,
    members: [],
    isPrivate: false,
    bookId: 'book-tr-1',
    rules: 'Altı çizili cümleleri paylaşın; ağır olay örgüsü için spoiler korumasını açın.'
  },
  {
    id: 'room-philosophy',
    name: 'Felsefe & Anlam Atölyesi',
    description: 'Viktor Frankl, Nietzsche, Marcus Aurelius ve Hermann Hesse ile varoluşsal sohbetler.',
    icon: '🧠',
    adminId: null,
    members: [],
    isPrivate: false,
    bookId: 'book-ph-3',
    rules: 'Her fikir değerlidir. Kaynak ve sayfa numarası belirtmek tartışmayı zenginleştirir.'
  },
  {
    id: 'room-poetry-tea',
    name: 'Şiir & Akşam Çayı',
    description: 'Günün yorgunluğunu dizelerle ve kısa denemelerle atan sessiz okurların buluşma noktası.',
    icon: '🍵',
    adminId: null,
    members: [],
    isPrivate: false,
    bookId: 'book-tr-5',
    rules: 'Sevdiğiniz bir dizeyi bırakarak odaya katılabilirsiniz.'
  }
];

export const RICH_ADDITIONAL_MESSAGES = [];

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
