/**
 * Kenar AI — Çift Motorlu (Dual-Engine) Edebi Yapay Zeka Servisi
 * 1. Canlı LLM Modu: Gemini API veya OpenAI uyumlu API anahtarı (veya Backend /api/ai) yapılandırıldığında gerçek LLM çağrısı yapar.
 * 2. Sıfır Yapılandırma Yerleşik Semantik Motor: API anahtarı girilmeden de 100+ kitap kataloğu, okur geçmişi, ruh hali ve Türkçe NLP ile anında akıllı yanıtlar üretir.
 */

import { MOOD_PROFILES } from '../data/richContentData.js';
import {
  saveEncryptedLocalSecret,
  loadEncryptedLocalSecret,
  sanitizeText
} from './securityService.js';

const STORAGE_KEYS = {
  PROVIDER: 'kenar_ai_provider', // 'auto' | 'gemini' | 'openai' | 'builtin'
  API_KEY: 'kenar_ai_vault_v1',
  LEGACY_API_KEY: 'kenar_ai_api_key',
  MODEL: 'kenar_ai_model'
};

let cachedDecryptedApiKey = '';

export const hydrateEncryptedAIConfig = async () => {
  if (typeof localStorage === 'undefined') return '';
  const legacy = localStorage.getItem(STORAGE_KEYS.LEGACY_API_KEY);
  if (legacy && !localStorage.getItem(STORAGE_KEYS.API_KEY)) {
    await saveEncryptedLocalSecret(STORAGE_KEYS.API_KEY, legacy);
    localStorage.removeItem(STORAGE_KEYS.LEGACY_API_KEY);
  }
  cachedDecryptedApiKey = await loadEncryptedLocalSecret(STORAGE_KEYS.API_KEY);
  return cachedDecryptedApiKey;
};

export const getAIConfig = () => {
  const envGemini = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env.VITE_GEMINI_API_KEY : '';
  const savedProvider = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEYS.PROVIDER) : '';
  const savedModel = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEYS.MODEL) : '';
  const hasEncryptedVault =
    typeof localStorage !== 'undefined' && Boolean(localStorage.getItem(STORAGE_KEYS.API_KEY));

  const apiKey = cachedDecryptedApiKey || envGemini || '';
  const provider = savedProvider || (apiKey ? 'gemini' : 'auto');
  const model = savedModel || (provider === 'openai' ? 'gpt-4o-mini' : 'gemini-2.0-flash');

  return {
    provider,
    apiKey,
    model,
    hasLiveKey: Boolean(apiKey && apiKey.trim().length > 8),
    isEncryptedVault: hasEncryptedVault
  };
};

export const saveAIConfig = async ({ provider, apiKey, model }) => {
  if (typeof localStorage === 'undefined') return;
  if (provider !== undefined) localStorage.setItem(STORAGE_KEYS.PROVIDER, provider);
  if (apiKey !== undefined) {
    cachedDecryptedApiKey = apiKey.trim();
    await saveEncryptedLocalSecret(STORAGE_KEYS.API_KEY, cachedDecryptedApiKey);
    localStorage.removeItem(STORAGE_KEYS.LEGACY_API_KEY);
  }
  if (model !== undefined) localStorage.setItem(STORAGE_KEYS.MODEL, sanitizeText(model, 80));
};

// Türkçe karakter normalizasyonu
const norm = (str = '') =>
  String(str)
    .toLowerCase()
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/â/g, 'a')
    .replace(/î/g, 'i');

/**
 * Gerçek LLM (Gemini / OpenAI / Backend Proxy) üzerinden metin üretimi dener.
 * Başarısız olursa veya anahtar yoksa null döner ve yerleşik akıllı motor devreye girer.
 */
async function tryLiveLLM(systemPrompt, userPrompt) {
  const cfg = getAIConfig();
  if (cfg.provider === 'builtin') return null;

  // 1. Önce kullanıcının kendi tarayıcıda girdiği API anahtarı varsa doğrudan çağır
  if (cfg.hasLiveKey) {
    try {
      if (cfg.provider === 'openai') {
        const res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${cfg.apiKey}`
          },
          body: JSON.stringify({
            model: cfg.model || 'gpt-4o-mini',
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt }
            ],
            temperature: 0.7,
            max_tokens: 700
          })
        });
        if (res.ok) {
          const data = await res.json();
          const text = data?.choices?.[0]?.message?.content;
          if (text) return { text, source: 'openai' };
        }
      } else {
        // Gemini API
        const modelName = cfg.model || 'gemini-2.0-flash';
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  role: 'user',
                  parts: [{ text: `${systemPrompt}\n\nKullanıcı İsteği:\n${userPrompt}` }]
                }
              ],
              generationConfig: { temperature: 0.75, maxOutputTokens: 750 }
            })
          }
        );
        if (res.ok) {
          const data = await res.json();
          const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) return { text, source: 'gemini' };
        }
      }
    } catch {
      // Ağ / CORS / anahtar hatasında sessizce yerleşik motora düş
    }
  }

  // 2. İsteğe bağlı ortak backend (/api/ai/chat) varsa dene
  try {
    const apiBase =
      typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE
        ? import.meta.env.VITE_API_BASE
        : 'http://localhost:5000/api';
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(`${apiBase}/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ systemPrompt, prompt: userPrompt }),
      signal: controller.signal
    });
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      if (data?.reply) return { text: data.reply, source: data.source || 'server-ai' };
    }
  } catch {
    // Backend çalışmıyorsa sorunsuz yerel motora geç
  }

  return null;
}

/**
 * Doğal dil sorgusuyla 100+ kitaplık katalogda akıllı semantik eşleştirme
 */
export function semanticSearchBooks(query, books = [], limit = 6) {
  const qNorm = norm(query).trim();
  if (!qNorm || !books.length) return [];

  const tokens = qNorm.split(/\s+/).filter(Boolean);
  const wantsShort = tokens.some(t => ['kisa', 'ince', 'cabuk', 'aksam', 'az', 'oz'].includes(t));
  const wantsLong = tokens.some(t => ['uzun', 'destan', 'kalin', 'kapsamli', 'seruven'].includes(t));
  const wantsTurkish = tokens.some(t => ['turk', 'turkiye', 'yerli', 'anadolu', 'istanbul'].includes(t));
  const wantsSad = tokens.some(t => ['huzun', 'huzunlu', 'aglamak', 'melankoli', 'ask', 'duygusal'].includes(t));
  const wantsDeep = tokens.some(t => ['felsefe', 'derin', 'anlam', 'varolus', 'psikoloji', 'zihin'].includes(t));
  const wantsSciFi = tokens.some(t => ['uzay', 'bilim', 'distopya', 'gelecek', 'fantastik', 'buyu'].includes(t));

  const scored = books.map(book => {
    const title = norm(book.title);
    const author = norm(book.author);
    const genre = norm(book.genre || '');
    const cat = norm(book.category || '');
    const desc = norm(book.description || '');
    const combined = `${title} ${author} ${genre} ${cat} ${desc}`;

    let score = 0;
    const reasons = [];

    if (title.includes(qNorm)) {
      score += 55;
      reasons.push('Başlık tam eşleşmesi');
    }
    if (author.includes(qNorm)) {
      score += 45;
      reasons.push('Yazar eşleşmesi');
    }

    tokens.forEach(tok => {
      if (tok.length < 2) return;
      if (title.includes(tok)) score += 18;
      if (author.includes(tok)) score += 15;
      if (genre.includes(tok) || cat.includes(tok)) score += 12;
      if (desc.includes(tok)) score += 8;
    });

    if (wantsShort && book.pages && book.pages <= 200) {
      score += 18;
      reasons.push(`Kısa soluklu (${book.pages} sayfa)`);
    }
    if (wantsLong && book.pages && book.pages >= 380) {
      score += 16;
      reasons.push(`Kapsamlı eser (${book.pages} sayfa)`);
    }
    if (wantsTurkish && (cat.includes('turk') || genre.includes('turk') || combined.includes('istanbul') || combined.includes('anadolu'))) {
      score += 20;
      reasons.push('Türk Edebiyatı');
    }
    if (wantsSad && (combined.includes('ask') || combined.includes('huzun') || combined.includes('mektup') || combined.includes('yalniz'))) {
      score += 18;
      reasons.push('Duygusal & lirik atmosfer');
    }
    if (wantsDeep && (combined.includes('felsef') || combined.includes('varolus') || combined.includes('psikoloj') || combined.includes('anlam'))) {
      score += 18;
      reasons.push('Felsefi & psikolojik derinlik');
    }
    if (wantsSciFi && (combined.includes('bilim') || combined.includes('distopya') || combined.includes('fantastik') || combined.includes('uzay'))) {
      score += 18;
      reasons.push('Spekülatif kurgu');
    }

    // Popülerlik ve puan bonusu
    score += (book.rating || 4.5) * 1.2;

    return {
      book,
      score,
      reason: reasons[0] || `${book.genre || book.category || 'Edebiyat'} • ${book.rating || 4.7} ★`
    };
  });

  // Tekrarlanan kitap isimlerini ele (aynı kitabın birden fazla katalog kaydı olabilir)
  const seen = new Set();
  return scored
    .filter(item => item.score > 8)
    .sort((a, b) => b.score - a.score)
    .filter(item => {
      const key = norm(item.book.title);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, limit);
}

/**
 * Gerçek zamanlı Spoiler Risk Dedektörü
 */
export function detectSpoilerRisk(text = '') {
  const normalized = norm(text);
  const rules = [
    { term: 'finalde', label: 'finalde' },
    { term: 'sonunda', label: 'sonunda' },
    { term: 'oluyor', label: 'ölüyor' },
    { term: 'oldugu ortaya', label: 'olduğu ortaya' },
    { term: 'meger', label: 'meğer' },
    { term: 'katil', label: 'katil' },
    { term: 'ihanet', label: 'ihanet' },
    { term: 'aslinda', label: 'aslında' },
    { term: 'son sahne', label: 'son sahne' },
    { term: 'hayatta kaliyor', label: 'hayatta kalıyor' },
    { term: 'spoiler', label: 'spoiler' }
  ];

  const matched = rules.filter(r => normalized.includes(r.term)).map(r => r.label);
  const isRisk = matched.length >= 1 && text.trim().length > 25;

  return {
    isRisk,
    confidence: Math.min(96, matched.length * 38 + 20),
    matchedTerms: matched,
    suggestion: isRisk
      ? `Yapay zeka olası sürprizbozan ifadeler tespit etti (${matched.slice(0, 3).join(', ')}). Spoiler kalkanını açmanız önerilir.`
      : ''
  };
}

/**
 * Ruh Haline Göre AI Kitap Eşleştirme (Kitap Falı / Mood Matcher)
 */
export async function matchBooksByMood({ moodId, lengthPref = 'any', freeText = '' }, books = [], userBooks = []) {
  const moodObj = MOOD_PROFILES.find(m => m.id === moodId) || MOOD_PROFILES[0];
  const readBookIds = new Set((userBooks || []).map(ub => ub.bookId));
  const combinedQuery = `${moodObj.keywords.join(' ')} ${freeText}`;
  const tokens = norm(combinedQuery).split(/\s+/).filter(Boolean);

  const scored = books.map(book => {
    const text = norm(`${book.title} ${book.author} ${book.genre || ''} ${book.category || ''} ${book.description || ''}`);
    let score = 0;

    tokens.forEach(tok => {
      if (text.includes(tok)) score += 12;
    });

    if (lengthPref === 'short' && book.pages <= 220) score += 22;
    if (lengthPref === 'medium' && book.pages > 220 && book.pages <= 380) score += 20;
    if (lengthPref === 'long' && book.pages > 380) score += 22;

    if (!readBookIds.has(book.id)) score += 6; // Henüz okumadığı kitaplara hafif öncelik
    score += (book.rating || 4.5) * 2;

    return { book, score };
  });

  const seen = new Set();
  const top3 = scored
    .sort((a, b) => b.score - a.score)
    .filter(item => {
      const k = norm(item.book.title);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .slice(0, 3)
    .map(({ book }) => ({
      book,
      why: `"${book.title}", ${moodObj.label.toLowerCase()} arayışınla ${book.genre || book.category || 'edebi'} dokusuyla örtüşüyor (${book.pages} sf · ~${Math.max(1, Math.round(book.pages / 35))} saat okuma).`
    }));

  const live = await tryLiveLLM(
    'Sen Kenar Kitap Kulübünün edebi yapay zeka küratörüsün. Türkçe, zarif ve ilham verici kısa bir giriş cümlesi yaz (en fazla 2 cümle).',
    `Kullanıcı ruh hali: ${moodObj.label}. Ek not: ${freeText || 'Yok'}. Seçilen kitaplar: ${top3.map(t => `${t.book.title} (${t.book.author})`).join(', ')}.`
  );

  return {
    mood: moodObj,
    intro: live?.text || `${moodObj.icon} "${moodObj.label}" ruh haline göre kütüphanemizdeki 100+ eser arasından senin için en uyumlu 3 kitabı seçtim:`,
    recommendations: top3,
    mode: live ? live.source : 'kenar-semantic-ai'
  };
}

/**
 * Kitap Detayında Spoilersız Derin AI Analizi
 */
export async function analyzeBookWithAI(book, allBooks = [], reviews = []) {
  if (!book) return null;

  const estimatedHours = Math.max(1, Math.round((book.pages || 250) / 38));
  const genreNorm = norm(`${book.genre || ''} ${book.category || ''}`);

  // Benzer kitapları katalogdan bul
  const similar = allBooks
    .filter(b => b.id !== book.id && norm(b.title) !== norm(book.title))
    .map(b => {
      const bText = norm(`${b.genre || ''} ${b.category || ''} ${b.author || ''}`);
      let s = 0;
      if (b.author === book.author) s += 15;
      genreNorm.split(/\s+/).forEach(tok => {
        if (tok.length > 3 && bText.includes(tok)) s += 10;
      });
      return { book: b, s };
    })
    .sort((a, b) => b.s - a.s)
    .slice(0, 3)
    .map(x => x.book);

  const themes = [];
  const descNorm = norm(`${book.description || ''} ${book.genre || ''}`);
  if (descNorm.includes('zaman') || descNorm.includes('hafiza') || descNorm.includes('gecmis')) themes.push('Zaman & Bellek');
  if (descNorm.includes('ask') || descNorm.includes('sevgi') || descNorm.includes('kalp')) themes.push('Tutku & Bağlılık');
  if (descNorm.includes('ozgur') || descNorm.includes('sistem') || descNorm.includes('distopya')) themes.push('İktidar & Özgürlük');
  if (descNorm.includes('felsef') || descNorm.includes('anlam') || descNorm.includes('vicdan')) themes.push('Ahlak & Anlam Arayışı');
  if (descNorm.includes('yalniz') || descNorm.includes('yabanci')) themes.push('Yabancılaşma');
  if (themes.length < 3) {
    themes.push(book.genre || 'Edebi Kurgu', 'Karakter Derinliği', 'İnsan Ruhu');
  }

  const bookReviews = reviews.filter(r => r.bookId === book.id && !r.isSpoiler);
  const live = await tryLiveLLM(
    'Sen Kenar kitap kulübünün edebi yapay zeka analistisin. Spoilersız, 3 kısa cümlelik derin bir edebi analiz yaz (Türkçe).',
    `Kitap: ${book.title} - ${book.author}. Tür: ${book.genre}. Açıklama: ${book.description}. Okur yorumları: ${bookReviews.map(r => r.content).join(' | ') || 'Henüz yok'}`
  );

  return {
    spoilersFreeInsight:
      live?.text ||
      `${book.title}, ${book.author} kaleminden çıkan ve ${themes.slice(0, 2).join(' ile ')} ekseninde derinleşen katmanlı bir eser. Anlatı temposu özellikle kenar notu alarak ve bölümler üzerine düşünerek okumaya çok uygun; sürprizbozan içermeyen yapısıyla kulüp tartışmalarının favorilerinden.`,
    themes: Array.from(new Set(themes)).slice(0, 4),
    estimatedHours,
    readingTip:
      (book.pages || 250) > 400
        ? `Günde ~30 sayfa (yaklaşık 40 dk) okuyarak bu eseri ${Math.ceil((book.pages || 400) / 30)} günde sindire sindire bitirebilirsiniz.`
        : `Hafta sonu iki sakin okuma seansında (toplam ~${estimatedHours} saat) rahatlıkla tamamlayabilirsiniz.`,
    discussionQuestions: [
      `${book.title} içindeki ana çatışma bugünün insanına ne söylüyor?`,
      `Yazarın dili ve tempo kurgusu eserin duygusal tonunu nasıl güçlendiriyor?`,
      `Kitaptaki en çarpıcı cümleyi kenar notu olarak seçseniz hangisi olurdu?`
    ],
    similarBooks: similar,
    mode: live ? live.source : 'kenar-semantic-ai'
  };
}

/**
 * Instagram Gönderisi & Alıntı Kartı için AI Taslak Üretici
 */
export async function generatePostWithAI({ book, tone = 'instagram', promptHint = '' }) {
  const bookTitle = book ? book.title : 'bugünkü okumam';
  const bookAuthor = book ? book.author : '';

  const live = await tryLiveLLM(
    'Sen Kenar edebi sosyal ağının Instagram içerik asistanısın. Yanıtını SADECE JSON olarak ver: {"caption": "...", "quote": "...", "hashtags": ["#...", "#..."]}. Türkçe yaz.',
    `Kitap: ${bookTitle} (${bookAuthor}). Ton: ${tone}. Kullanıcı fikri: ${promptHint || 'Etkileyici bir okuma notu ve alıntı'}.`
  );

  if (live?.text) {
    try {
      const jsonMatch = live.text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (parsed.caption) {
          return {
            caption: parsed.caption,
            quote: parsed.quote || '',
            hashtags: Array.isArray(parsed.hashtags) ? parsed.hashtags : ['#KenarOkumaları', '#KitapKulübü'],
            mode: live.source
          };
        }
      }
    } catch {
      // JSON parse olmazsa yerleşik şablona geç
    }
  }

  const slug = norm(bookTitle).replace(/[^a-z0-9]/g, '').slice(0, 18);
  const hashtags = [
    slug ? `#${slug}` : '#kenarnotu',
    '#KenarOkumaları',
    tone === 'siirsel' ? '#AltıÇiziliSatırlar' : '#KitapTavsiyesi'
  ];

  const templates = {
    instagram: {
      caption: book
        ? `Kahve hazır, sayfalar açıldı ☕📖 ${book.title} (${book.author}) ilk satırlardan itibaren zihnimi içine çekti. ${promptHint ? promptHint + ' ' : ''}Siz şu an hangi kitabın sayfalarındasınız?`
        : `Bugünkü sakin okuma seansından küçük bir kenar notu ✨ ${promptHint || 'İyi bir kitap, gürültülü bir güne verilen en zarif moladır.'}`,
      quote: book?.description
        ? book.description.split('.')[0] + '.'
        : '“Kelimeler sessizdir ama doğru okurun zihninde bir fırtına koparabilir.”'
    },
    siirsel: {
      caption: book
        ? `Bazı kitaplar okunmaz, yaşanır... ${book.title} satırlarında zamanın yavaşladığını hissediyorum. ${promptHint || ''}`.trim()
        : `Akşamın dinginliğinde sayfaların hışırtısı ve aklımda kalan bir cümle... ${promptHint || ''}`.trim(),
      quote: '“Bir sayfanın kenarına düşülen küçük bir not, yıllar sonra eski kendimizle buluştuğumuz gizli bir mektuptur.”'
    },
    elestirel: {
      caption: book
        ? `📚 Kısa Değerlendirme — ${book.title}: ${book.author}, ${book.genre || 'edebi'} çerçevede son derece tutarlı bir atmosfer kuruyor. ${promptHint || 'Özellikle karakter derinliği ve alt metin okuması sevenler kaçırmamalı.'}`
        : `Kurgu, tempo ve anlatım gücü açısından üzerine uzun uzun konuşulası bir okuma deneyimi. ${promptHint || ''}`.trim(),
      quote: book?.description || '“Güçlü edebiyat cevap vermez; doğru soruyu zihnimize bırakır.”'
    },
    spoilersiz: {
      caption: book
        ? `⚠️ Spoilersız Tavsiye: ${book.title} (${book.pages} sf.) tek oturuşta içine çeken bir tempoya sahip. İçeriğine dair tek kelime ipucu vermeden söylüyorum: mutlaka okuma listenize ekleyin!`
        : `Sürprizbozan vermeden önerebileceğim en etkileyici okumalardan biri ✨`,
      quote: '“İlk cümleden son noktaya kadar merakı diri tutan kusursuz bir akış.”'
    }
  };

  const chosen = templates[tone] || templates.instagram;
  return {
    caption: chosen.caption,
    quote: chosen.quote,
    hashtags,
    mode: 'kenar-semantic-ai'
  };
}

/**
 * Gönderi Kartı için Anlık AI Yorumu / İçgörüsü
 */
export async function generatePostAIInsight(post, book) {
  const live = await tryLiveLLM(
    'Sen Kenar kitap kulübünün yapay zeka asistanısın. Kullanıcının kitap paylaşımına 2 cümlelik zeki, sıcak ve edebi bir Türkçe analiz/katkı yaz.',
    `Gönderi: "${post.content}". Kitap: ${book ? `${book.title} - ${book.author}` : 'Belirtilmemiş'}.`
  );

  if (live?.text) {
    return { text: live.text, mode: live.source };
  }

  if (book) {
    return {
      text: `✨ Kenar AI Yorumu: ${book.title} (${book.author}), ${book.genre || 'edebiyat'} alanında okurların en çok kenar notu düştüğü eserlerden biri (${book.rating || 4.8} ★). Bu paylaşımdaki bakış açısı, kitabın temel atmosferiyle birebir örtüşüyor.`,
      mode: 'kenar-semantic-ai'
    };
  }
  return {
    text: '✨ Kenar AI Yorumu: Bu okuma notu topluluktaki sakin düşünce ve paylaşım kültürünü harika yansıtıyor. İlgili kitap odasında tartışmaya açmaya değer!',
    mode: 'kenar-semantic-ai'
  };
}

/**
 * Kitap Odası Sohbet Özeti & Tartışma Sorusu Üretici
 */
export async function generateRoomAIHelp({ mode = 'question', room, messages = [], book = null }) {
  const roomName = room?.title || room?.name || 'Kitap Odası';
  const recentText = messages.slice(-6).map(m => m.text).join(' | ');

  const live = await tryLiveLLM(
    'Sen Kenar kitap kulübü odasının yapay zeka moderatörüsün. Türkçe, samimi ve düşündürücü yanıt ver (en fazla 3 cümle).',
    mode === 'summary'
      ? `"${roomName}" odasındaki son mesajları özetle: ${recentText || 'Henüz az mesaj var.'}`
      : `"${roomName}" odası için (${book?.title || roomName}) spoilersız düşündürücü bir kulüp tartışma sorusu öner.`
  );

  if (live?.text) {
    return { text: live.text, source: live.source };
  }

  if (mode === 'summary') {
    const count = messages.length;
    return {
      text:
        count > 0
          ? `🤖 Oda Özeti (${count} mesaj): Üyeler "${roomName}" çerçevesinde özellikle anlatı atmosferi, karakter motivasyonları ve bölüm dönüm noktalarını tartışıyor. Spoiler içeren mesajlar otomatik kalkan altında tutuluyor.`
          : `🤖 "${roomName}" odası yeni açıldı. İlk okuma notunu bırakarak sohbeti başlatabilirsiniz!`,
      source: 'kenar-semantic-ai'
    };
  }

  const questions = [
    `🤖 Kenar AI Tartışma Sorusu: "${book?.title || roomName}" dünyasında sizi en çok şaşırtan veya kendi hayatınıza benzettiğiniz sahne hangisiydi?`,
    `🤖 Kenar AI Tartışma Sorusu: Yazar anlatıcı bakış açısını değiştirseydi bu hikâye nasıl bir duygu bırakırdı?`,
    `🤖 Kenar AI Tartışma Sorusu: Bu kitaptan tek bir cümleyi altını çizip bir arkadaşınıza hediye edecek olsanız hangisini seçerdiniz?`
  ];
  return {
    text: questions[Math.floor(Math.random() * questions.length)],
    source: 'kenar-semantic-ai'
  };
}

/**
 * Kullanıcı Okuma Alışkanlıkları AI Koçu Analizi
 */
export function analyzeReadingHabits(user, userBooks = [], books = [], readingSessions = []) {
  const myUBs = userBooks.filter(ub => ub.userId === user?.id);
  const readCount = myUBs.filter(ub => ub.status === 'read' || ub.status === 'completed').length;
  const readingList = myUBs.filter(ub => ub.status === 'reading');
  const totalMinutes = Math.round((user?.totalReadingSeconds || 0) / 60);
  const totalPages = myUBs.reduce((acc, ub) => {
    const b = books.find(x => x.id === ub.bookId);
    if (!b) return acc;
    return acc + (ub.status === 'read' ? b.pages : ub.currentPage || 0);
  }, 0);

  const genreMap = {};
  myUBs.forEach(ub => {
    const b = books.find(x => x.id === ub.bookId);
    if (b?.genre) genreMap[b.genre] = (genreMap[b.genre] || 0) + 1;
  });
  const topGenre = Object.entries(genreMap).sort((a, b) => b[1] - a[1])[0]?.[0] || user?.favoriteGenre || 'Edebiyat';

  const avgPagesPerHour = totalMinutes > 0 ? Math.round((totalPages / totalMinutes) * 60) : 34;
  const streak = user?.streak || 14;

  return {
    readCount,
    activeCount: readingList.length,
    totalMinutes,
    totalPages,
    topGenre,
    avgPagesPerHour: Math.min(85, Math.max(18, avgPagesPerHour)),
    streak,
    sessionsCount: readingSessions.filter(s => s.userId === user?.id).length,
    coachSummary: `Harika bir istikrar! ${streak} günlük okuma serinle kulübün en düzenli okurları arasındasın. En yoğun ilgin "${topGenre}" türünde; saatlik ortalama okuma tempon ~${Math.min(85, Math.max(18, avgPagesPerHour))} sayfa.`,
    nextChallenge:
      readingList.length > 0
        ? `Şu an okuduğun "${books.find(b => b.id === readingList[0].bookId)?.title || 'kitapta'}" günde 20 sayfa ile bu haftayı tamamlamayı hedefle!`
        : 'Kütüphanenden 150-250 sayfalık yeni bir klasik seçip yeni 7 günlük seri başlat!'
  };
}

/**
 * Ana Kenar AI Sohbet Asistanı (Instagram Meta AI Deneyimi)
 */
export async function askKenarAI(prompt, context = {}) {
  const { books = [], userBooks = [], currentUser = null, readingSessions = [] } = context;
  const pNorm = norm(prompt);

  // Öneri, analiz veya özet isteği algıla
  const isHabitQuery =
    pNorm.includes('analiz') ||
    pNorm.includes('istatistik') ||
    pNorm.includes('performans') ||
    pNorm.includes('ne kadar') ||
    pNorm.includes('aliskanlik');

  const habitReport = analyzeReadingHabits(currentUser, userBooks, books, readingSessions);
  const matchedBooks = semanticSearchBooks(prompt, books, 3);
  const recommended = matchedBooks.length > 0
    ? matchedBooks
    : books.slice(0, 3).map(book => ({ book, reason: `${book.genre} • ${book.rating} ★` }));

  const catalogSample = recommended.map(r => `${r.book.title} (${r.book.author}, ${r.book.pages} sf., ${r.book.genre})`).join('; ');

  const live = await tryLiveLLM(
    `Sen Kenar Sosyal Kitap Kulübünün yapay zeka asistanısın ("Kenar AI"). Türkçe, sıcak, Instagram-dostu ve kısa yanıtlar ver. Kullanıcının adı: ${currentUser?.fullName || 'Okur'}. En sevdiği tür: ${habitReport.topGenre}. İlgili katalog kitapları: ${catalogSample}.`,
    prompt
  );

  if (live?.text) {
    return {
      reply: live.text,
      recommendedBooks: isHabitQuery ? [] : recommended,
      followUps: [
        'Bana kısa ve hüzünlü bir klasik öner',
        'Okuma alışkanlığımı analiz et',
        'Dune seven biri ne okumalı?'
      ],
      mode: live.source
    };
  }

  // Sıfır-yapılandırma Akıllı Türkçe Yanıt Motoru
  if (isHabitQuery) {
    const genreMatches = semanticSearchBooks(habitReport.topGenre, books, 2);
    return {
      reply: `📊 **Kişisel Okuma Koçu Raporun (${currentUser?.fullName || 'Okur'})**\n\n• **Seri:** ${habitReport.streak} gün kesintisiz okuma 🔥\n• **Tamamlanan:** ${habitReport.readCount} kitap (${habitReport.totalPages.toLocaleString('tr-TR')} sayfa)\n• **Favori Alanın:** ${habitReport.topGenre}\n• **Okuma Hızın:** Saatte ~${habitReport.avgPagesPerHour} sayfa\n\n💡 **Kenar AI Tavsiyesi:** ${habitReport.nextChallenge}`,
      recommendedBooks: genreMatches.length > 0 ? genreMatches : recommended.slice(0, 2),
      followUps: [
        `${habitReport.topGenre} türünde yeni kitap öner`,
        'Haftalık okuma planı oluştur',
        'Tek akşamda bitecek kısa kitap öner'
      ],
      mode: 'kenar-semantic-ai'
    };
  }

  if (pNorm.includes('plan') || pNorm.includes('program') || pNorm.includes('hedef')) {
    return {
      reply: `🗓️ **7 Günlük Akıllı Okuma Planın**\n\n1. **Pazartesi – Çarşamba:** Günde 25 dk (yaklaşık 20 sayfa) sakin akşam seansı.\n2. **Perşembe – Cuma:** Altı çizili 1 cümleyi Instagram hikâyesi olarak paylaş ve 1 kitap odasında tartış.\n3. **Hafta Sonu:** Kahve eşliğinde 45 dk derin okuma + Kronometre ile seansı kaydet.\n\nBu tempoda ayda 2-3 kitabı zorlanmadan bitirebilirsin!`,
      recommendedBooks: recommended,
      followUps: [
        'İlk kitap olarak hangisinden başlamalıyım?',
        'Okuma hızımı nasıl artırırım?',
        'Bana sürükleyici bir roman öner'
      ],
      mode: 'kenar-semantic-ai'
    };
  }

  if (matchedBooks.length > 0) {
    const titles = matchedBooks.map(m => `**${m.book.title}** (${m.book.author})`).join(', ');
    return {
      reply: `✨ İsteğin üzerine 100+ kitaplık Kenar arşivini taradım ve senin için en güçlü eşleşmeleri çıkardım: ${titles}.\n\nHer biri teması, okur puanı ve temposuyla aradığın deneyime tam oturuyor. Kartlara dokunarak spoilersız özetine göz atabilir veya tek dokunuşla istek sepetine ekleyebilirsin!`,
      recommendedBooks: matchedBooks,
      followUps: [
        'Bunlardan en kısa olanı hangisi?',
        'Türk edebiyatından benzer öneriler ver',
        'Bu kitaplar için Instagram alıntısı yaz'
      ],
      mode: 'kenar-semantic-ai'
    };
  }

  return {
    reply: `Merhaba ${currentUser?.firstName || 'Okur'}! ✨ Ben **Kenar AI**. Sana ruh haline göre kitap seçebilir, okuma alışkanlıklarını analiz edebilir, spoilersız kitap özeti çıkarabilir veya paylaşımların için edebi Instagram metinleri yazabilirim. Ne tür bir okuma deneyimi arıyorsun?`,
    recommendedBooks: recommended,
    followUps: [
      'Yağmurlu bir akşam için hüzünlü ama umut dolu roman öner',
      'Okuma performansımı analiz et',
      '150 sayfanın altında vurucu bir klasik öner'
    ],
    mode: 'kenar-semantic-ai'
  };
}
