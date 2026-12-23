/**
 * Kenar AI — Çift Motorlu (Dual-Engine) Site-Farkındalıklı & Edebi Yapay Zeka Servisi
 * 1. Canlı LLM Modu: Gemini API, OpenAI API veya Backend (/api/ai/chat) yapılandırıldığında tam site bilgisi + canlı kullanıcı bağlamıyla LLM çağrısı yapar.
 * 2. Sıfır Yapılandırma Kenar Site Zekası: API anahtarı girilmeden de sitenin tüm özellikleri, kuralları, kullanıcının canlı verileri ve 110+ benzersiz kitap kataloğu hakkında eksiksiz yanıt verir.
 */

import { MOOD_PROFILES } from '../data/richContentData.js';
import {
  saveEncryptedLocalSecret,
  loadEncryptedLocalSecret,
  sanitizeText
} from './securityService.js';
import { getRuntimeApiBase } from './api.js';
import {
  normalizeTurkish,
  SEARCH_STOPWORDS,
  deduplicateBooks,
  buildSiteContextSnapshot,
  buildLLMSystemPrompt,
  answerSiteQuestionLocally
} from './siteKnowledge.js';

const STORAGE_KEYS = {
  PROVIDER: 'kenar_ai_provider', // 'auto' | 'gemini' | 'openai' | 'groq' | 'builtin'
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
  const defaultModel =
    provider === 'openai'
      ? 'gpt-4o-mini'
      : provider === 'groq'
      ? 'llama-3.3-70b-versatile'
      : 'gemini-2.0-flash';
  const model = savedModel || defaultModel;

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

const norm = (str = '') => normalizeTurkish(str);

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const containsWordToken = (haystack, token) => {
  if (!haystack || !token) return false;
  if (token.length <= 4) {
    const rx = new RegExp(`(?:^|\\s)${escapeRegex(token)}(?:lar|ler|da|de|ta|te|dan|den|ya|ye|yi|yu|si|su|m|n)?(?:\\s|$)`);
    return rx.test(haystack);
  }
  return haystack.includes(token);
};

/**
 * Gerçek LLM (Gemini / OpenAI / Backend Proxy) üzerinden sohbet geçmişiyle metin üretimi dener.
 * Başarısız olursa veya anahtar yoksa null döner ve yerleşik akıllı motor devreye girer.
 */
async function tryLiveLLM(systemPrompt, userPrompt, history = []) {
  const cfg = getAIConfig();
  if (cfg.provider === 'builtin') return null;

  const recentHistory = Array.isArray(history)
    ? history
        .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string' && m.text.trim())
        .slice(-6)
    : [];

  // 1. Kullanıcının kendi tarayıcıda girdiği API anahtarı varsa doğrudan çağır
  if (cfg.hasLiveKey) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      if (cfg.provider === 'openai' || cfg.provider === 'groq') {
        const endpoint =
          cfg.provider === 'groq'
            ? 'https://api.groq.com/openai/v1/chat/completions'
            : 'https://api.openai.com/v1/chat/completions';
        const fallbackModel = cfg.provider === 'groq' ? 'llama-3.3-70b-versatile' : 'gpt-4o-mini';
        const openAiMessages = [
          { role: 'system', content: systemPrompt },
          ...recentHistory.map(m => ({ role: m.role, content: m.text.slice(0, 1200) })),
          { role: 'user', content: userPrompt }
        ];
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${cfg.apiKey}`
          },
          body: JSON.stringify({
            model: cfg.model || fallbackModel,
            messages: openAiMessages,
            temperature: 0.4,
            max_tokens: 900
          }),
          signal: controller.signal
        });
        if (res.ok) {
          const data = await res.json();
          const text = data?.choices?.[0]?.message?.content;
          if (text) return { text, source: cfg.provider };
        }
      } else {
        const modelName = cfg.model || 'gemini-2.0-flash';
        const contents = [
          ...recentHistory.map(m => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.text.slice(0, 1200) }]
          })),
          {
            role: 'user',
            parts: [{ text: userPrompt }]
          }
        ];
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents,
              generationConfig: { temperature: 0.65, maxOutputTokens: 900 }
            }),
            signal: controller.signal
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
    } finally {
      clearTimeout(timer);
    }
  }

  // 2. İsteğe bağlı ortak backend (/api/ai/chat) varsa dene
  const apiBase = getRuntimeApiBase();
  if (apiBase) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    try {
      const res = await fetch(`${apiBase}/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemPrompt,
          prompt: userPrompt,
          history: recentHistory.map(m => ({ role: m.role, text: m.text.slice(0, 800) }))
        }),
        signal: controller.signal
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.reply) return { text: data.reply, source: data.source || 'server-ai' };
      }
    } catch {
      // Backend çalışmıyorsa sorunsuz yerel motora geç
    } finally {
      clearTimeout(timer);
    }
  }

  return null;
}

/**
 * Doğal dil sorgusuyla 110+ benzersiz kitaplık katalogda gürültüsüz semantik eşleştirme
 */
export function semanticSearchBooks(query, books = [], limit = 6) {
  const qNorm = norm(query).trim();
  if (!qNorm || !books.length) return [];

  const uniqueBooks = deduplicateBooks(books);
  const allTokens = qNorm.split(/\s+/).filter(Boolean);
  const tokens = allTokens.filter(t => t.length >= 3 && !SEARCH_STOPWORDS.has(t));

  const wantsShort = allTokens.some(t => ['kisa', 'ince', 'cabuk', 'aksam'].includes(t));
  const wantsLong = allTokens.some(t => ['uzun', 'destan', 'kalin', 'kapsamli', 'seruven'].includes(t));
  const wantsTurkish = allTokens.some(t => ['turk', 'turkiye', 'yerli', 'anadolu', 'istanbul'].includes(t));
  const wantsSad = allTokens.some(t => ['huzun', 'huzunlu', 'aglamak', 'melankoli', 'ask', 'duygusal'].includes(t));
  const wantsDeep = allTokens.some(t => ['felsefe', 'felsefi', 'derin', 'anlam', 'varolus', 'psikoloji', 'zihin'].includes(t));
  const wantsSciFi = allTokens.some(t => ['uzay', 'bilim', 'distopya', 'gelecek', 'fantastik', 'buyu'].includes(t));
  const wantsClassic = allTokens.some(t => ['klasik', 'klasikler'].includes(t));
  const wantsPoetry = allTokens.some(t => ['siir', 'dize', 'sair'].includes(t));
  const wantsHistory = allTokens.some(t => ['tarih', 'tarihi', 'osmanli', 'savas'].includes(t));

  const scored = uniqueBooks.map(book => {
    const title = norm(book.title);
    const author = norm(book.author);
    const genre = norm(book.genre || '');
    const cat = norm(book.category || '');
    const desc = norm(book.description || '');
    const combined = `${title} ${author} ${genre} ${cat} ${desc}`;

    let lexicalScore = 0;
    const reasons = [];

    if (qNorm.length >= 3 && title.includes(qNorm) && !SEARCH_STOPWORDS.has(qNorm)) {
      lexicalScore += 60;
      reasons.push('Başlık eşleşmesi');
    }
    if (qNorm.length >= 3 && author.includes(qNorm) && !SEARCH_STOPWORDS.has(qNorm)) {
      lexicalScore += 50;
      reasons.push('Yazar eşleşmesi');
    }

    tokens.forEach(tok => {
      if (containsWordToken(title, tok)) lexicalScore += 22;
      if (containsWordToken(author, tok)) lexicalScore += 18;
      if (containsWordToken(genre, tok) || containsWordToken(cat, tok)) lexicalScore += 14;
      if (containsWordToken(desc, tok)) lexicalScore += 9;
    });

    if (wantsTurkish && (cat.includes('turk') || genre.includes('turk') || combined.includes('istanbul') || combined.includes('anadolu'))) {
      lexicalScore += 20;
      reasons.push('Türk Edebiyatı');
    }
    if (wantsSad && (combined.includes('ask') || combined.includes('huzun') || combined.includes('mektup') || combined.includes('yalniz'))) {
      lexicalScore += 18;
      reasons.push('Duygusal & lirik atmosfer');
    }
    if (wantsDeep && (combined.includes('felsef') || combined.includes('varolus') || combined.includes('psikoloj') || combined.includes('anlam'))) {
      lexicalScore += 18;
      reasons.push('Felsefi & psikolojik derinlik');
    }
    if (wantsSciFi && (combined.includes('bilim') || combined.includes('distopya') || combined.includes('fantastik') || combined.includes('uzay'))) {
      lexicalScore += 18;
      reasons.push('Spekülatif kurgu');
    }
    if (wantsClassic && (cat.includes('klasik') || genre.includes('klasik'))) {
      lexicalScore += 18;
      reasons.push('Klasik eser');
    }
    if (wantsPoetry && (cat.includes('siir') || genre.includes('siir'))) {
      lexicalScore += 18;
      reasons.push('Şiir & Lirik');
    }
    if (wantsHistory && (cat.includes('tarih') || genre.includes('tarih'))) {
      lexicalScore += 16;
      reasons.push('Tarihi anlatı');
    }

    // Uzunluk tercihi sadece başka anlamlı bir eşleşme varsa veya açıkça kısa/uzun kitap isteniyorsa uygula
    if (wantsShort && book.pages && book.pages <= 200) {
      lexicalScore += 18;
      reasons.push(`Kısa soluklu (${book.pages} sayfa)`);
    }
    if (wantsLong && book.pages && book.pages >= 380) {
      lexicalScore += 16;
      reasons.push(`Kapsamlı eser (${book.pages} sayfa)`);
    }

    // Anlamlı eşleşme yoksa puan bonusu vererek rastgele kitap çıkarma
    const totalScore = lexicalScore >= 18 ? lexicalScore + (book.rating || 4.5) * 1.2 : 0;

    return {
      book,
      lexicalScore,
      score: totalScore,
      reason: reasons[0] || `${book.genre || book.category || 'Edebiyat'} • ${book.rating || 4.7} ★`
    };
  });

  return scored
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score)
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
  const uniqueBooks = deduplicateBooks(books);
  const combinedQuery = `${moodObj.keywords.join(' ')} ${freeText}`;
  const tokens = norm(combinedQuery).split(/\s+/).filter(t => t.length >= 3 && !SEARCH_STOPWORDS.has(t));

  const scored = uniqueBooks.map(book => {
    const text = norm(`${book.title} ${book.author} ${book.genre || ''} ${book.category || ''} ${book.description || ''}`);
    let score = 0;

    tokens.forEach(tok => {
      if (containsWordToken(text, tok)) score += 12;
    });

    if (lengthPref === 'short' && book.pages <= 220) score += 22;
    if (lengthPref === 'medium' && book.pages > 220 && book.pages <= 380) score += 20;
    if (lengthPref === 'long' && book.pages > 380) score += 22;

    if (!readBookIds.has(book.id)) score += 6;
    score += (book.rating || 4.5) * 2;

    return { book, score };
  });

  const top3 = scored
    .sort((a, b) => b.score - a.score)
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
    intro: live?.text || `${moodObj.icon} "${moodObj.label}" ruh haline göre kütüphanemizdeki ${uniqueBooks.length} eser arasından senin için en uyumlu 3 kitabı seçtim:`,
    recommendations: top3,
    mode: live ? live.source : 'kenar-site-ai'
  };
}

/**
 * Kitap Detayında Spoilersız Derin AI Analizi
 */
export async function analyzeBookWithAI(book, allBooks = [], reviews = []) {
  if (!book) return null;

  const estimatedHours = Math.max(1, Math.round((book.pages || 250) / 38));
  const genreNorm = norm(`${book.genre || ''} ${book.category || ''}`);

  const similar = deduplicateBooks(allBooks)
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
    mode: live ? live.source : 'kenar-site-ai'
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
    mode: 'kenar-site-ai'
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
      mode: 'kenar-site-ai'
    };
  }
  return {
    text: '✨ Kenar AI Yorumu: Bu okuma notu topluluktaki sakin düşünce ve paylaşım kültürünü harika yansıtıyor. İlgili kitap odasında tartışmaya açmaya değer!',
    mode: 'kenar-site-ai'
  };
}

/**
 * Kitap Odası Sohbet Özeti & Bağlamsal Tartışma Sorusu Üretici (Rastgele değil, gerçek oda/kitap verisine dayalı)
 */
export async function generateRoomAIHelp({
  mode = 'question',
  room,
  messages = [],
  book = null,
  users = [],
  previousAiCount = 0
}) {
  const roomName = room?.title || room?.name || 'Kitap Odası';
  const unencryptedMsgs = messages.filter(
    m => !(m.isEncrypted || (typeof m.text === 'string' && m.text.startsWith('kenar_aes256gcm$v1$')))
  );
  const encryptedCount = messages.length - unencryptedMsgs.length;
  const spoilerCount = unencryptedMsgs.filter(m => m.isSpoiler).length;
  const visibleRecent = unencryptedMsgs.filter(m => !m.isSpoiler).slice(-6);
  const recentText = visibleRecent.map(m => m.text).join(' | ');

  const live = await tryLiveLLM(
    'Sen Kenar kitap kulübü odasının yapay zeka moderatörüsün. Türkçe, samimi ve düşündürücü yanıt ver (en fazla 3 cümle).',
    mode === 'summary'
      ? `"${roomName}" odasındaki son mesajları özetle (${messages.length} mesaj, ${encryptedCount} E2EE şifreli, ${spoilerCount} spoiler): ${recentText || 'Henüz açık mesaj yok.'}`
      : `"${roomName}" odası için (${book?.title ? `${book.title} - ${book.author}` : room?.description || roomName}) spoilersız düşündürücü bir kulüp tartışma sorusu öner. Son mesajlar: ${recentText || 'Yok'}`
  );

  if (live?.text) {
    return { text: live.text, source: live.source };
  }

  if (mode === 'summary') {
    if (messages.length === 0) {
      return {
        text: `🤖 "${roomName}" odası yeni açıldı. İlk okuma notunu bırakarak sohbeti başlatabilirsiniz!`,
        source: 'kenar-site-ai'
      };
    }

    const participants = Array.from(
      new Set(
        messages
          .map(m => users.find(u => u.id === m.userId)?.firstName)
          .filter(Boolean)
      )
    );
    const participantText = participants.length > 0 ? `${participants.join(', ')} dahil ` : '';
    const lastVisible = visibleRecent[visibleRecent.length - 1];
    const lastSnippet = lastVisible
      ? ` Son odak: "${lastVisible.text.slice(0, 85)}${lastVisible.text.length > 85 ? '...' : ''}".`
      : '';
    const encNote = encryptedCount > 0 ? ` (${encryptedCount} mesaj E2EE şifreli olduğu için içeriği gizli tutuldu.)` : '';
    const spoilerNote = spoilerCount > 0 ? ` ${spoilerCount} mesaj spoiler kalkanı altında.` : '';

    return {
      text: `🤖 Oda Özeti (${messages.length} mesaj): "${roomName}" odasında ${participantText}${(room?.members || []).length} üye bulunuyor.${lastSnippet}${spoilerNote}${encNote}`,
      source: 'kenar-site-ai'
    };
  }

  // Bağlamsal & deterministik tartışma soruları
  const targetTitle = book?.title || roomName;
  const targetAuthor = book?.author ? ` (${book.author})` : '';
  const questionPool = [
    `🤖 Kenar AI Tartışma Sorusu: "${targetTitle}"${targetAuthor} dünyasında sizi en çok durup düşündüren sahne veya cümle hangisiydi?`,
    book?.description
      ? `🤖 Kenar AI Tartışma Sorusu: "${targetTitle}" metninde ${book.genre || 'bu tür'} çerçevesinde işlenen ana çatışma (${book.description.split('.')[0].slice(0, 80)}...) sizce bugünün okuruna ne anlatıyor?`
      : `🤖 Kenar AI Tartışma Sorusu: "${roomName}" oda temasında okuduğunuz son kitapta karakterin en zor seçimi sizce doğru muydu?`,
    `🤖 Kenar AI Tartışma Sorusu: "${targetTitle}" anlatıcı bakış açısı başka bir karaktere geçseydi okuduğunuz en kritik bölüm nasıl değişirdi?`,
    `🤖 Kenar AI Tartışma Sorusu: "${targetTitle}" kitabından tek bir cümleyi altını çizip bir arkadaşınıza hediye edecek olsanız hangisini seçerdiniz?`
  ];

  const idx = (messages.length + previousAiCount) % questionPool.length;
  return {
    text: questionPool[idx],
    source: 'kenar-site-ai'
  };
}

/**
 * Kullanıcı Okuma Alışkanlıkları AI Koçu Analizi
 */
export function analyzeReadingHabits(user, userBooks = [], books = [], readingSessions = []) {
  const myUBs = userBooks.filter(ub => ub.userId === user?.id);
  const readCount = myUBs.filter(ub => ub.status === 'read' || ub.status === 'completed').length;
  const readingList = myUBs.filter(ub => ub.status === 'reading');
  const totalMinutes = Math.round((user?.totalReadingSeconds ?? 0) / 60);
  const totalPages = myUBs.reduce((acc, ub) => {
    const b = books.find(x => x.id === ub.bookId);
    if (!b) return acc;
    return acc + (ub.status === 'read' || ub.status === 'completed' ? b.pages : ub.currentPage || 0);
  }, 0);

  const genreMap = {};
  myUBs.forEach(ub => {
    const b = books.find(x => x.id === ub.bookId);
    if (b?.genre) genreMap[b.genre] = (genreMap[b.genre] || 0) + 1;
  });
  const topGenre = Object.entries(genreMap).sort((a, b) => b[1] - a[1])[0]?.[0] || user?.favoriteGenre || 'Edebiyat';

  const rawSpeed = totalMinutes > 0 && totalPages > 0
    ? Math.min(85, Math.max(18, Math.round((totalPages / totalMinutes) * 60)))
    : 0;
  const avgPagesPerHour = rawSpeed;
  const streak = user?.streak ?? 0;

  const isBrandNew = totalMinutes === 0 && readCount === 0 && readingList.length === 0;
  const coachSummary = isBrandNew
    ? `Henüz kaydedilmiş okuma seansın veya bitirdiğin kitap yok. İlk kitabını Keşfet’ten seçip okuma kronometresini başlattığında hızın ve kişisel analizlerin burada gerçek verilerle hesaplanacak.`
    : streak > 0
    ? `${streak} günlük okuma serinle düzenli ilerliyorsun. En yoğun ilgin "${topGenre}" türünde; ${avgPagesPerHour > 0 ? `saatlik ortalama okuma tempon ~${avgPagesPerHour} sayfa.` : 'okuma hızının hesaplanması için kronometreyle sayfa kaydetmeye devam et.'}`
    : `Şu ana kadar ${totalMinutes} dk okuma ve ${readCount} tamamlanan kitap kaydın var. En yoğun ilgin "${topGenre}" türünde; her gün kısa bir seansla okuma serini başlatabilirsin.`;

  return {
    readCount,
    activeCount: readingList.length,
    totalMinutes,
    totalPages,
    topGenre,
    avgPagesPerHour,
    streak,
    sessionsCount: readingSessions.filter(s => s.userId === user?.id).length,
    coachSummary,
    nextChallenge:
      readingList.length > 0
        ? `Şu an okuduğun "${books.find(b => b.id === readingList[0].bookId)?.title || 'kitapta'}" günde 20 sayfa ile bu haftayı tamamlamayı hedefle!`
        : 'Kütüphanenden 150-250 sayfalık bir klasik seçip yeni 7 günlük seri başlat!'
  };
}

/**
 * Anahtarsız Bulut RAG Yedek Motoru (Yalnızca yerel güven skoru 'low' olduğunda çağrılır)
 */
async function tryZeroKeyCloudRAG(systemPrompt, userPrompt, history = []) {
  const cfg = getAIConfig();
  if (cfg.provider === 'builtin') return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const recentHistory = Array.isArray(history)
      ? history
          .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string' && m.text.trim())
          .slice(-4)
      : [];
    const strictPrompt = `${systemPrompt}\n\nKRİTİK KURAL: Eğer sorunun cevabı yukarıdaki gerçek verilerde yoksa ASLA özellik veya kitap uydurma; dürüstçe bilmediğini söyle ve kullanıcıyı ilgili menüye yönlendir. Kısa, net ve Türkçe yanıt ver.`;
    const res = await fetch('https://text.pollinations.ai/openai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model: 'openai',
        messages: [
          { role: 'system', content: strictPrompt },
          ...recentHistory.map(m => ({ role: m.role, content: m.text.slice(0, 600) })),
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.25
      })
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content;
    if (text && typeof text === 'string' && text.trim().length > 8) {
      return { text: text.trim(), source: 'kenar-cloud-ai' };
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Ana Kenar AI Sohbet Asistanı — Site Hakkındaki Her Soruyu & Katalog/Hesap Sorgusunu Yanıtlar
 */
export async function askKenarAI(prompt, context = {}) {
  const cfg = getAIConfig();
  const snapshot = buildSiteContextSnapshot(context);
  const localResult = answerSiteQuestionLocally(prompt, context, semanticSearchBooks);
  const matchedBooks = localResult.recommendedBooks || [];

  const live = await tryLiveLLM(
    buildLLMSystemPrompt(snapshot, matchedBooks),
    prompt,
    context.conversationHistory || []
  );

  if (live?.text) {
    return {
      reply: live.text,
      recommendedBooks: matchedBooks,
      actions: localResult.actions || [],
      followUps: localResult.followUps || [
        'Bu sitede neler yapabilirim?',
        'Şu anki okuma istatistiklerim ne?',
        'Kısa ve hüzünlü bir klasik öner'
      ],
      mode: live.source,
      confidence: 'high'
    };
  }

  // Yerleşik motor yüksek güvenle eşleştiyse deterministik ve anında yanıt ver
  if (localResult.confidence === 'high') {
    return localResult;
  }

  // Düşük güvende ve çevrimdışı mod seçili değilse anahtarsız bulut RAG dene
  if (cfg.provider !== 'builtin') {
    const cloud = await tryZeroKeyCloudRAG(
      buildLLMSystemPrompt(snapshot, []),
      prompt,
      context.conversationHistory || []
    );
    if (cloud?.text) {
      return {
        reply: cloud.text,
        recommendedBooks: [],
        actions: localResult.actions || [],
        followUps: localResult.followUps || [
          'Bu sitede neler yapabilirim?',
          'Şu anki okuma durumum ne?',
          'Aktif kitap odaları neler?'
        ],
        mode: 'kenar-cloud-ai',
        confidence: 'medium'
      };
    }
  }

  return localResult;
}
