import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Sparkles,
  Send,
  Compass,
  Trophy,
  KeyRound,
  Plus,
  Check,
  CheckCircle2,
  XCircle,
  BarChart3,
  RefreshCw,
  ArrowRight,
  RotateCcw
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BookCover } from '../common/BookCover';
import { MOOD_PROFILES, DAILY_LITERATURE_QUIZ } from '../../data/richContentData';
import {
  askKenarAI,
  matchBooksByMood,
  analyzeReadingHabits,
  getAIConfig,
  saveAIConfig,
  hydrateEncryptedAIConfig
} from '../../services/aiService';

const MODE_LABELS = {
  'kenar-site-ai': 'Kenar Site Zekası',
  'kenar-semantic-ai': 'Kenar Site Zekası',
  'kenar-cloud-ai': 'Kenar Bulut AI',
  gemini: 'Google Gemini',
  openai: 'OpenAI',
  groq: 'Groq (Llama 3.3)',
  'server-gemini': 'Sunucu Gemini',
  'server-openai': 'Sunucu OpenAI',
  'server-ai': 'Sunucu AI'
};

export const KenarAIView = () => {
  const {
    books,
    userBooks,
    currentUser,
    readingSessions,
    rooms,
    messages: roomMessages,
    posts,
    stories,
    reviews,
    users,
    userFolders,
    readingCalendarLogs,
    savedPostIds,
    notifications,
    friendRequests,
    theme,
    activeAmbient,
    timerState,
    betaStatus,
    activeTab,
    setActiveTab,
    setSelectedBookId,
    setIsTimerModalOpen,
    setIsCreatePostOpen,
    setIsFoldersModalOpen,
    setIsPrivacyOpen,
    setIsBetaFeedbackOpen,
    toggleAmbientSound,
    addToWishlist,
    isInWishlist,
    showToast
  } = useApp();

  const [subTab, setSubTab] = useState('chat'); // 'chat' | 'mood' | 'quiz' | 'settings'

  const createWelcomeMessage = useCallback(
    () => ({
      id: 'ai-welcome',
      role: 'assistant',
      mode: 'kenar-site-ai',
      text: `Merhaba ${currentUser?.firstName || 'Okur'}! ✨ Ben **Kenar AI**.\n\nSadece kitap önermekle kalmıyor; **Kenar sitesindeki her özellik ve kural** hakkında (oda açma, yıldızlı okur şartı, neden DM olmadığı, kronometre, 3D klasörler, güvenlik kasası, temalar), **kendi hesabının canlı verileri** hakkında ve **110+ kitaplık katalog** hakkında doğrudan doğru yanıtlar veriyorum. Ne sormak istersin?`,
      recommendedBooks: [],
      actions: [],
      followUps: [
        'Bu sitede neler yapabilirim?',
        'Nasıl kitap odası açarım?',
        'Şu anki okuma durumum ve istatistiklerim ne?',
        'Yağmurlu bir akşam için hüzünlü bir roman öner'
      ]
    }),
    [currentUser?.firstName]
  );

  // 1. Sohbet State
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [messages, setMessages] = useState(() => [createWelcomeMessage()]);
  const [pendingPrefill, setPendingPrefill] = useState(() => {
    try {
      const val = sessionStorage.getItem('kenar_ai_prefill') || '';
      if (val.trim()) sessionStorage.removeItem('kenar_ai_prefill');
      return val.trim();
    } catch {
      return '';
    }
  });
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  // 2. Ruh Hali Eşleştirici State
  const [selectedMood, setSelectedMood] = useState(MOOD_PROFILES[0].id);
  const [lengthPref, setLengthPref] = useState('any');
  const [moodNote, setMoodNote] = useState('');
  const [moodResult, setMoodResult] = useState(null);
  const [moodLoading, setMoodLoading] = useState(false);

  // 3. Quiz State
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  // 4. AI Ayarları State
  const initialCfg = getAIConfig();
  const [aiProvider, setAiProvider] = useState(initialCfg.provider);
  const [aiKey, setAiKey] = useState(initialCfg.apiKey);
  const [aiModel, setAiModel] = useState(initialCfg.model);

  useEffect(() => {
    let active = true;
    hydrateEncryptedAIConfig()
      .then((decryptedKey) => {
        if (active && decryptedKey) {
          setAiKey(decryptedKey);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const habitReport = analyzeReadingHabits(currentUser, userBooks, books, readingSessions);

  // Zengin metin ayrıştırıcı (**kalın**, *italik*, `kod`)
  const renderRichText = (txt = '') => {
    return txt.split('\n').map((line, lIdx) => {
      const segments = line.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
      return (
        <div key={lIdx} style={{ minHeight: line ? undefined : '8px' }}>
          {segments.map((seg, sIdx) => {
            if (seg.startsWith('**') && seg.endsWith('**')) {
              return <strong key={sIdx}>{seg.slice(2, -2)}</strong>;
            }
            if (seg.startsWith('`') && seg.endsWith('`')) {
              return (
                <code
                  key={sIdx}
                  style={{
                    padding: '1px 5px',
                    borderRadius: '5px',
                    background: 'rgba(99, 102, 241, 0.14)',
                    fontSize: '0.9em',
                    fontFamily: 'monospace'
                  }}
                >
                  {seg.slice(1, -1)}
                </code>
              );
            }
            if (seg.startsWith('*') && seg.endsWith('*') && seg.length > 2) {
              return <em key={sIdx}>{seg.slice(1, -1)}</em>;
            }
            return <span key={sIdx}>{seg}</span>;
          })}
        </div>
      );
    });
  };

  const handleSendChat = useCallback(
    async (customText = null) => {
      const query = (customText ?? chatInput).trim();
      if (!query || chatLoading) return;

      const uid = `u-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const userMsg = { id: uid, role: 'user', text: query };
      const historySnapshot = messages;
      setMessages(prev => [...prev, userMsg]);
      if (!customText) setChatInput('');
      setChatLoading(true);

      try {
        const res = await askKenarAI(query, {
          books,
          userBooks,
          currentUser,
          readingSessions,
          rooms,
          messages: roomMessages,
          posts,
          stories,
          reviews,
          users,
          userFolders,
          readingCalendarLogs,
          savedPostIds,
          notifications,
          friendRequests,
          theme,
          activeAmbient,
          timerState,
          betaStatus,
          activeTab,
          conversationHistory: historySnapshot
        });
        const aid = `a-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        setMessages(prev => [
          ...prev,
          {
            id: aid,
            role: 'assistant',
            text: res.reply,
            recommendedBooks: res.recommendedBooks || [],
            actions: res.actions || [],
            followUps: res.followUps || [],
            mode: res.mode
          }
        ]);
      } finally {
        setChatLoading(false);
      }
    },
    [
      chatInput,
      chatLoading,
      messages,
      books,
      userBooks,
      currentUser,
      readingSessions,
      rooms,
      roomMessages,
      posts,
      stories,
      reviews,
      users,
      userFolders,
      readingCalendarLogs,
      savedPostIds,
      notifications,
      friendRequests,
      theme,
      activeAmbient,
      timerState,
      betaStatus,
      activeTab
    ]
  );

  // Arama modalından "AI'ya Sor" ile gelindiyse otomatik soruyu gönder
  useEffect(() => {
    if (!pendingPrefill) return undefined;
    const timer = setTimeout(() => {
      const q = pendingPrefill;
      setPendingPrefill('');
      handleSendChat(q);
    }, 0);
    return () => clearTimeout(timer);
  }, [pendingPrefill, handleSendChat]);

  const handleActionClick = (act) => {
    if (!act) return;
    if (act.tab) {
      setActiveTab(act.tab);
      return;
    }
    if (act.bookId) {
      setSelectedBookId(act.bookId);
      return;
    }
    switch (act.action) {
      case 'open_timer':
        setIsTimerModalOpen(true);
        break;
      case 'open_create_post':
        setIsCreatePostOpen(true);
        break;
      case 'open_folders':
        setIsFoldersModalOpen(true);
        break;
      case 'open_privacy':
        setIsPrivacyOpen(true);
        break;
      case 'open_feedback':
        setIsBetaFeedbackOpen(true);
        break;
      case 'toggle_ambient_rain':
        toggleAmbientSound('rain');
        break;
      case 'ai_tab_mood':
        setSubTab('mood');
        break;
      case 'ai_tab_quiz':
        setSubTab('quiz');
        break;
      case 'ai_tab_settings':
        setSubTab('settings');
        break;
      default:
        break;
    }
  };

  const handleResetChat = () => {
    setMessages([createWelcomeMessage()]);
    setChatInput('');
  };

  const handleRunMoodMatch = async () => {
    setMoodLoading(true);
    try {
      const res = await matchBooksByMood(
        { moodId: selectedMood, lengthPref, freeText: moodNote },
        books,
        userBooks.filter(ub => ub.userId === currentUser?.id)
      );
      setMoodResult(res);
    } finally {
      setMoodLoading(false);
    }
  };

  const currentQuestion = DAILY_LITERATURE_QUIZ[quizIndex];

  const handleAnswerQuiz = (optIdx) => {
    if (selectedOption !== null) return;
    setSelectedOption(optIdx);
    if (optIdx === currentQuestion.correctIndex) {
      setQuizScore(s => s + 1);
    }
  };

  const handleNextQuestion = () => {
    if (quizIndex < DAILY_LITERATURE_QUIZ.length - 1) {
      setQuizIndex(i => i + 1);
      setSelectedOption(null);
    } else {
      setQuizFinished(true);
    }
  };

  const handleRestartQuiz = () => {
    setQuizIndex(0);
    setSelectedOption(null);
    setQuizScore(0);
    setQuizFinished(false);
  };

  const handleProviderChange = (nextProvider) => {
    setAiProvider(nextProvider);
    if (nextProvider === 'openai' && (!aiModel || aiModel.startsWith('gemini') || aiModel.startsWith('llama'))) {
      setAiModel('gpt-4o-mini');
    } else if (nextProvider === 'groq' && (!aiModel || aiModel.startsWith('gemini') || aiModel.startsWith('gpt'))) {
      setAiModel('llama-3.3-70b-versatile');
    } else if (nextProvider === 'gemini' && (!aiModel || aiModel.startsWith('gpt') || aiModel.startsWith('llama'))) {
      setAiModel('gemini-2.0-flash');
    }
  };

  const handleSaveAISettings = async (e) => {
    e.preventDefault();
    await saveAIConfig({ provider: aiProvider, apiKey: aiKey, model: aiModel });
    showToast('Yapay zeka ayarlarınız AES-256-GCM ile şifrelenerek kaydedildi!', '🔐');
  };

  return (
    <div style={{ maxWidth: '940px', margin: '0 auto', padding: '18px 16px 80px' }}>
      {/* Üst AI Hero Banner */}
      <div
        style={{
          borderRadius: '18px',
          padding: '20px 22px',
          background: 'linear-gradient(135deg, #0f172a 0%, #312e81 55%, #581c87 100%)',
          color: '#fff',
          marginBottom: '18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '14px'
        }}
      >
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 10px', borderRadius: '999px', background: 'rgba(56, 189, 248, 0.2)', color: '#7dd3fc', fontSize: '11.5px', fontWeight: 700, marginBottom: '6px' }}>
            <Sparkles size={13} />
            <span>KENAR YAPAY ZEKA STÜDYOSU</span>
          </div>
          <h1 style={{ margin: 0, fontSize: '22px', fontWeight: 800, color: '#fff' }}>
            Site & Edebiyat Yapay Zeka Asistanın
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '13.5px', color: 'rgba(255,255,255,0.82)' }}>
            Site kullanımı, canlı hesabın, kitap odaları, güvenlik, kitap eşleştirme ve kişisel okuma koçu.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {[
            { id: 'chat', label: 'AI Sohbet', icon: Sparkles },
            { id: 'mood', label: 'Ruh Hali Eşleştirici', icon: Compass },
            { id: 'quiz', label: 'Edebiyat Quiz & Koç', icon: Trophy },
            { id: 'settings', label: 'API Motoru', icon: KeyRound }
          ].map(tab => {
            const Icon = tab.icon;
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setSubTab(tab.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 13px',
                  borderRadius: '999px',
                  border: '1px solid rgba(255,255,255,0.24)',
                  background: active ? '#fff' : 'rgba(255,255,255,0.1)',
                  color: active ? '#1e1b4b' : '#fff',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* SEKME 1: AI SOHBET */}
      {subTab === 'chat' && (
        <div
          style={{
            background: 'var(--ig-elevated)',
            border: '1px solid var(--ig-border)',
            borderRadius: '16px',
            display: 'flex',
            flexDirection: 'column',
            height: '600px',
            overflow: 'hidden'
          }}
        >
          {/* Sohbet Üst Durum Çubuğu */}
          <div
            style={{
              padding: '10px 16px',
              borderBottom: '1px solid var(--ig-border)',
              background: 'var(--ig-bg)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              fontSize: '12px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--ig-text-2)' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', display: 'inline-block' }} />
              <span>
                Canlı Bağlam Aktif · {books.length > 0 ? 'Katalog' : ''} · Kitaplık · Odalar · Güvenlik · İstatistik
              </span>
            </div>
            <button
              type="button"
              onClick={handleResetChat}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '4px 10px',
                borderRadius: '999px',
                border: '1px solid var(--ig-border)',
                background: 'var(--ig-surface-alt)',
                color: 'var(--ig-text-2)',
                fontSize: '11.5px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
              title="Sohbeti Sıfırla"
            >
              <RotateCcw size={12} />
              <span>Yeni Sohbet</span>
            </button>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: '18px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {messages.map(msg => (
              <div
                key={msg.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start',
                  gap: '10px'
                }}
              >
                <div
                  style={{
                    maxWidth: '86%',
                    padding: '12px 16px',
                    borderRadius: msg.role === 'user' ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                    background:
                      msg.role === 'user'
                        ? 'var(--ig-blue)'
                        : 'var(--ig-surface-alt)',
                    color: msg.role === 'user' ? '#fff' : 'var(--ig-text)',
                    fontSize: '14px',
                    lineHeight: 1.55
                  }}
                >
                  {renderRichText(msg.text)}
                  {msg.role === 'assistant' && msg.mode && (
                    <div style={{ marginTop: '6px', fontSize: '10.5px', color: 'var(--ig-text-2)', opacity: 0.8 }}>
                      ⚡ {MODE_LABELS[msg.mode] || msg.mode}
                    </div>
                  )}
                </div>

                {/* Doğrudan Sayfa / Araç Aksiyon Butonları */}
                {msg.actions && msg.actions.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {msg.actions.map((act, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleActionClick(act)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          padding: '6px 12px',
                          borderRadius: '999px',
                          border: '1px solid rgba(99, 102, 241, 0.35)',
                          background: 'rgba(99, 102, 241, 0.12)',
                          color: 'var(--ig-text)',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        <span>{act.label}</span>
                        <ArrowRight size={12} />
                      </button>
                    ))}
                  </div>
                )}

                {/* Önerilen / İlgili Kitap Kartları */}
                {msg.recommendedBooks && msg.recommendedBooks.length > 0 && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px', width: '100%', maxWidth: '720px' }}>
                    {msg.recommendedBooks.map(({ book, reason }) => {
                      const inWish = isInWishlist(book.id);
                      return (
                        <div
                          key={book.id}
                          style={{
                            display: 'flex',
                            gap: '10px',
                            padding: '10px',
                            borderRadius: '12px',
                            background: 'var(--ig-bg)',
                            border: '1px solid var(--ig-border)',
                            alignItems: 'center'
                          }}
                        >
                          <BookCover
                            src={book.cover}
                            title={book.title}
                            style={{ width: '48px', height: '70px', borderRadius: '6px', flexShrink: 0, cursor: 'pointer' }}
                            onClick={() => setSelectedBookId(book.id)}
                          />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div
                              onClick={() => setSelectedBookId(book.id)}
                              style={{ fontWeight: 700, fontSize: '13px', cursor: 'pointer', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                            >
                              {book.title}
                            </div>
                            <div style={{ fontSize: '11.5px', color: 'var(--ig-text-2)' }}>{book.author}</div>
                            <div style={{ fontSize: '11px', color: '#6366f1', fontWeight: 600, marginTop: '3px' }}>{reason}</div>
                            <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
                              <button
                                onClick={() => setSelectedBookId(book.id)}
                                style={{ fontSize: '11px', padding: '4px 8px', borderRadius: '6px', background: 'var(--ig-surface-alt)', color: 'var(--ig-text)', border: 'none', fontWeight: 600 }}
                              >
                                İncele
                              </button>
                              <button
                                onClick={() => addToWishlist(book.id)}
                                style={{ fontSize: '11px', padding: '4px 8px', borderRadius: '6px', background: inWish ? '#10b981' : 'var(--ig-blue)', color: '#fff', border: 'none', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '3px' }}
                              >
                                {inWish ? <Check size={11} /> : <Plus size={11} />}
                                {inWish ? 'Sepette' : 'Sepet'}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Hızlı Takip İstemleri */}
                {msg.followUps && msg.followUps.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {msg.followUps.map((f, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSendChat(f)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '999px',
                          border: '1px solid var(--ig-border)',
                          background: 'var(--ig-bg)',
                          color: 'var(--ig-text)',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {chatLoading && (
              <div style={{ fontSize: '13px', color: 'var(--ig-text-2)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Sparkles size={15} color="#6366f1" />
                <span>Kenar AI site verilerini ve kataloğu inceliyor...</span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendChat();
            }}
            style={{
              padding: '12px 14px',
              borderTop: '1px solid var(--ig-border)',
              display: 'flex',
              gap: '10px',
              background: 'var(--ig-bg)'
            }}
          >
            <input
              type="text"
              placeholder="Site hakkında her şeyi sor: örn. Nasıl oda açarım? Şu an ne okuyorum? Dune kaç sayfa?"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              style={{ flex: 1, borderRadius: '999px', padding: '10px 16px' }}
            />
            <button
              type="submit"
              disabled={!chatInput.trim() || chatLoading}
              className="btn btn-primary"
              style={{ borderRadius: '999px', background: 'linear-gradient(135deg, #06b6d4, #6366f1)', border: 'none' }}
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      )}

      {/* SEKME 2: RUH HALİ EŞLEŞTİRİCİ (KİTAP FALI) */}
      {subTab === 'mood' && (
        <div
          style={{
            background: 'var(--ig-elevated)',
            border: '1px solid var(--ig-border)',
            borderRadius: '16px',
            padding: '22px',
            display: 'flex',
            flexDirection: 'column',
            gap: '18px'
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 800 }}>Bugün Ruh Halin Nasıl?</h2>
            <p style={{ margin: '4px 0 0', fontSize: '13.5px', color: 'var(--ig-text-2)' }}>
              Duygu durumunu ve sayfa tercihini seç, Kenar AI 110+ eserlik arşivden sana özel 3 kitap reçetesi hazırlasın.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: '10px' }}>
            {MOOD_PROFILES.map(m => {
              const active = selectedMood === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => setSelectedMood(m.id)}
                  style={{
                    padding: '12px 14px',
                    borderRadius: '12px',
                    border: active ? '2px solid #6366f1' : '1px solid var(--ig-border)',
                    background: active ? 'rgba(99, 102, 241, 0.12)' : 'var(--ig-bg)',
                    textAlign: 'left',
                    color: 'var(--ig-text)',
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ fontSize: '20px', marginBottom: '4px' }}>{m.icon}</div>
                  <div style={{ fontWeight: 700, fontSize: '14px' }}>{m.label}</div>
                  <div style={{ fontSize: '12px', color: 'var(--ig-text-2)', marginTop: '2px' }}>{m.desc}</div>
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
            <select value={lengthPref} onChange={(e) => setLengthPref(e.target.value)} style={{ minWidth: '180px' }}>
              <option value="any">Sayfa Uzunluğu: Fark Etmez</option>
              <option value="short">Kısa (220 sayfa altı)</option>
              <option value="medium">Orta (220 - 380 sayfa)</option>
              <option value="long">Kapsamlı (380+ sayfa)</option>
            </select>

            <input
              type="text"
              placeholder="Ek tema veya yazar ipucu (isteğe bağlı, örn: İstanbul, uzay, psikoloji)"
              value={moodNote}
              onChange={(e) => setMoodNote(e.target.value)}
              style={{ flex: 1, minWidth: '220px' }}
            />

            <button
              onClick={handleRunMoodMatch}
              disabled={moodLoading}
              className="btn btn-primary"
              style={{ background: 'linear-gradient(135deg, #06b6d4, #6366f1)', border: 'none' }}
            >
              <Sparkles size={15} />
              <span>{moodLoading ? 'Eşleştiriliyor...' : 'Kitapları Eşleştir'}</span>
            </button>
          </div>

          {moodResult && (
            <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ padding: '12px 16px', borderRadius: '12px', background: 'rgba(99, 102, 241, 0.1)', fontSize: '14px', fontWeight: 600 }}>
                {moodResult.intro}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '14px' }}>
                {moodResult.recommendations.map(({ book, why }) => (
                  <div
                    key={book.id}
                    onClick={() => setSelectedBookId(book.id)}
                    style={{
                      padding: '14px',
                      borderRadius: '14px',
                      border: '1px solid var(--ig-border)',
                      background: 'var(--ig-bg)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ display: 'flex', gap: '12px' }}>
                      <BookCover src={book.cover} title={book.title} style={{ width: '64px', height: '94px', borderRadius: '6px', flexShrink: 0 }} />
                      <div>
                        <div style={{ fontWeight: 800, fontSize: '14.5px' }}>{book.title}</div>
                        <div style={{ fontSize: '12.5px', color: 'var(--ig-text-2)' }}>{book.author}</div>
                        <div style={{ fontSize: '12px', color: '#f59e0b', fontWeight: 700, marginTop: '4px' }}>★ {book.rating} · {book.pages} sf.</div>
                      </div>
                    </div>
                    <p style={{ margin: 0, fontSize: '12.5px', color: 'var(--ig-text-2)', lineHeight: 1.45 }}>{why}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SEKME 3: EDEBİYAT QUİZ & AI OKUMA KOÇU */}
      {subTab === 'quiz' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '18px' }}>
          {/* Kişisel AI Okuma Koçu Kartı */}
          <div style={{ background: 'var(--ig-elevated)', border: '1px solid var(--ig-border)', borderRadius: '16px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '16px' }}>
              <BarChart3 size={18} color="#10b981" />
              <span>AI Okuma Koçu Analizin</span>
            </div>
            <p style={{ margin: 0, fontSize: '13.5px', lineHeight: 1.55, color: 'var(--ig-text-2)' }}>
              {habitReport.coachSummary}
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div style={{ padding: '12px', borderRadius: '12px', background: 'var(--ig-surface-alt)' }}>
                <div style={{ fontSize: '11.5px', color: 'var(--ig-text-2)' }}>Toplam Sayfa</div>
                <div style={{ fontSize: '20px', fontWeight: 800 }}>{habitReport.totalPages.toLocaleString('tr-TR')}</div>
              </div>
              <div style={{ padding: '12px', borderRadius: '12px', background: 'var(--ig-surface-alt)' }}>
                <div style={{ fontSize: '11.5px', color: 'var(--ig-text-2)' }}>Okuma Hızı</div>
                <div style={{ fontSize: '20px', fontWeight: 800 }}>
                  {habitReport.avgPagesPerHour > 0 ? `~${habitReport.avgPagesPerHour} sf/sa` : '0 sf/sa'}
                </div>
              </div>
            </div>
            <div style={{ padding: '12px', borderRadius: '12px', background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.28)', fontSize: '13px', fontWeight: 600 }}>
              🎯 Haftalık Meydan Okuma: {habitReport.nextChallenge}
            </div>
          </div>

          {/* Günün Edebiyat Yarışması */}
          <div style={{ background: 'var(--ig-elevated)', border: '1px solid var(--ig-border)', borderRadius: '16px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '16px' }}>
                <Trophy size={18} color="#f59e0b" />
                <span>Günün Edebiyat Bilgisi</span>
              </div>
              <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--ig-text-2)' }}>
                Skor: {quizScore} / {DAILY_LITERATURE_QUIZ.length}
              </span>
            </div>

            {quizFinished ? (
              <div style={{ textAlign: 'center', padding: '20px 10px', display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'center' }}>
                <div style={{ fontSize: '36px' }}>🏆</div>
                <h3 style={{ margin: 0 }}>Tebrikler!</h3>
                <p style={{ margin: 0, color: 'var(--ig-text-2)', fontSize: '14px' }}>
                  {DAILY_LITERATURE_QUIZ.length} sorudan <strong>{quizScore}</strong> tanesini doğru bildin.
                </p>
                <button className="btn btn-primary btn-sm" onClick={handleRestartQuiz}>
                  <RefreshCw size={14} /> Tekrar Oyna
                </button>
              </div>
            ) : (
              <>
                <div style={{ fontSize: '12px', color: 'var(--ig-blue)', fontWeight: 700 }}>
                  Soru {quizIndex + 1} / {DAILY_LITERATURE_QUIZ.length}
                </div>
                <div style={{ fontSize: '15px', fontWeight: 700, lineHeight: 1.45 }}>
                  {currentQuestion.question}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {currentQuestion.options.map((opt, idx) => {
                    const isPicked = selectedOption === idx;
                    const isCorrect = idx === currentQuestion.correctIndex;
                    let bg = 'var(--ig-bg)';
                    let border = 'var(--ig-border)';
                    if (selectedOption !== null) {
                      if (isCorrect) {
                        bg = 'rgba(16, 185, 129, 0.16)';
                        border = '#10b981';
                      } else if (isPicked) {
                        bg = 'rgba(239, 68, 68, 0.16)';
                        border = '#ef4444';
                      }
                    }
                    return (
                      <button
                        key={idx}
                        onClick={() => handleAnswerQuiz(idx)}
                        style={{
                          padding: '10px 14px',
                          borderRadius: '10px',
                          border: `1.5px solid ${border}`,
                          background: bg,
                          color: 'var(--ig-text)',
                          textAlign: 'left',
                          fontSize: '13.5px',
                          fontWeight: 600,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          cursor: 'pointer'
                        }}
                      >
                        <span>{opt}</span>
                        {selectedOption !== null && isCorrect && <CheckCircle2 size={16} color="#10b981" />}
                        {selectedOption !== null && isPicked && !isCorrect && <XCircle size={16} color="#ef4444" />}
                      </button>
                    );
                  })}
                </div>
                {selectedOption !== null && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '4px' }}>
                    <div style={{ fontSize: '12.5px', color: 'var(--ig-text-2)', background: 'var(--ig-surface-alt)', padding: '10px', borderRadius: '10px' }}>
                      {currentQuestion.explanation}
                    </div>
                    <button className="btn btn-primary btn-sm" onClick={handleNextQuestion}>
                      {quizIndex < DAILY_LITERATURE_QUIZ.length - 1 ? 'Sonraki Soru →' : 'Sonucu Gör'}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* SEKME 4: YAPAY ZEKA API MOTORU AYARLARI */}
      {subTab === 'settings' && (
        <form
          onSubmit={handleSaveAISettings}
          style={{
            background: 'var(--ig-elevated)',
            border: '1px solid var(--ig-border)',
            borderRadius: '16px',
            padding: '22px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            maxWidth: '620px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '16px' }}>
            <KeyRound size={18} color="#6366f1" />
            <span>Hibrit Yapay Zeka Motoru Ayarları</span>
          </div>
          <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--ig-text-2)', lineHeight: 1.5 }}>
            Kenar, sıfır yapılandırma gerektiren yerleşik <strong>Kenar Site Zekası</strong> motoruyla site özelliklerini, hesabını ve kataloğu her zaman yanıtlar. İstersen kendi <strong>Gemini</strong> veya <strong>OpenAI</strong> API anahtarını ekleyerek bulut tabanlı canlı LLM yanıtlarını da etkinleştirebilirsin.
          </p>

          <div>
            <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>Sağlayıcı Modu</label>
            <select value={aiProvider} onChange={(e) => handleProviderChange(e.target.value)} style={{ width: '100%' }}>
              <option value="auto">Otomatik (Anahtar varsa Canlı LLM, yoksa Yerleşik + Bulut Yedek)</option>
              <option value="gemini">Google Gemini API</option>
              <option value="openai">OpenAI API</option>
              <option value="groq">Groq API (Hızlı & Ücretsiz Katman)</option>
              <option value="builtin">Yalnızca Yerleşik Çevrimdışı Kenar AI</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>API Anahtarı (Tarayıcınızda yerel saklanır)</label>
            <input
              type="password"
              placeholder="İsteğe bağlı: AIza... veya sk-..."
              value={aiKey}
              onChange={(e) => setAiKey(e.target.value)}
              style={{ width: '100%' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>Model Adı</label>
            <input
              type="text"
              placeholder="gemini-2.0-flash, gpt-4o-mini veya llama-3.3-70b-versatile"
              value={aiModel}
              onChange={(e) => setAiModel(e.target.value)}
              style={{ width: '100%' }}
            />
          </div>

          <div>
            <button type="submit" className="btn btn-primary">Ayarları Kaydet</button>
          </div>
        </form>
      )}
    </div>
  );
};
