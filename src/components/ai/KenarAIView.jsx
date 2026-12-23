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
  Trash2,
  Copy,
  Wand2,
  CalendarDays,
  Zap,
  MessageSquare
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BookCover } from '../common/BookCover';
import { MOOD_PROFILES, DAILY_LITERATURE_QUIZ } from '../../data/richContentData';
import {
  askKenarAI,
  matchBooksByMood,
  analyzeReadingHabits,
  generatePostWithAI,
  generateReadingPlanWithAI,
  getAIConfig,
  saveAIConfig,
  hydrateEncryptedAIConfig
} from '../../services/aiService';

const MODE_LABELS = {
  'kenar-agent-ai': 'Kenar AI 2.0 Ajan',
  'kenar-site-ai': 'Kenar AI 2.0',
  'kenar-semantic-ai': 'Kenar AI 2.0',
  gemini: 'Google Gemini',
  openai: 'OpenAI',
  groq: 'Groq (Llama 3.3 70B)',
  openrouter: 'OpenRouter',
  'server-gemini': 'Sunucu Gemini',
  'server-openai': 'Sunucu OpenAI',
  'server-ai': 'Sunucu AI'
};

const QUICK_COMMANDS = [
  'Dune ile 1984\'ü karşılaştır',
  'Günde 25 sayfayla Dune kaç günde biter?',
  'Canım çok sıkkın ne okuyayım?',
  'Kürk Mantolu Madonna\'yı sepetime ekle',
  'Yağmur sesini aç',
  'Karanlık moda geç',
  'Okuma raporumu göster'
];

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
    setAppTheme,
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
    updateBookStatus,
    updatePageProgress,
    startTimer,
    updateProfile,
    createUserFolder,
    createPost,
    showToast
  } = useApp();

  const [subTab, setSubTab] = useState('chat'); // 'chat' | 'workshop' | 'mood' | 'quiz' | 'settings'
  const threadStorageKey = `kenar_ai_threads_v2_${currentUser?.id || 'guest'}`;

  const createWelcomeMessage = useCallback(
    () => ({
      id: 'ai-welcome',
      role: 'assistant',
      mode: 'kenar-agent-ai',
      text: `Merhaba ${currentUser?.firstName || 'Okur'}! ✨ Ben **Kenar AI 2.0**.\n\nArtık sadece soruları yanıtlamıyor; **canlı site komutlarını doğrudan uyguluyorum**:\n• *Kitap işlemleri:* **"Dune'u istek sepetime ekle"**, **"1984'ü okudum olarak işaretle"**, **"Dune'da 120. sayfadayım"**\n• *Ortam & ayar:* **"Karanlık moda geç"**, **"Yağmur sesini aç"**, **"Hedefimi 40 kitap yap"**, **"Felsefe Seçkim adında klasör oluştur"**\n• *Edebiyat araçları:* **"Dune ile 1984'ü karşılaştır"**, **"Günde 25 sayfayla Dune kaç günde biter?"**, **"Canım çok sıkkın ne okuyayım?"**`,
      recommendedBooks: [],
      actions: [],
      followUps: [
        'Dune ile 1984\'ü karşılaştır',
        'Canım çok sıkkın ne okuyayım?',
        'Günde 25 sayfayla Dune kaç günde biter?',
        'Bu sitede neler yapabilirim?'
      ]
    }),
    [currentUser?.firstName]
  );

  const loadThreads = useCallback(() => {
    try {
      const raw = localStorage.getItem(threadStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore corrupted storage
    }
    return [
      {
        id: 'thread-default',
        title: 'Yeni Sohbet',
        updatedAt: Date.now(),
        messages: [createWelcomeMessage()]
      }
    ];
  }, [threadStorageKey, createWelcomeMessage]);

  // 1. Çoklu Sohbet Geçmişi State
  const [threads, setThreads] = useState(() => loadThreads());
  const [activeThreadId, setActiveThreadId] = useState(() => {
    const initial = loadThreads();
    return initial[0]?.id || 'thread-default';
  });
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [copiedMsgId, setCopiedMsgId] = useState(null);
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

  const activeThread = threads.find(t => t.id === activeThreadId) || threads[0];
  const messages = activeThread?.messages || [];

  useEffect(() => {
    try {
      localStorage.setItem(threadStorageKey, JSON.stringify(threads.slice(0, 15)));
    } catch {
      // ignore quota errors
    }
  }, [threads, threadStorageKey]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeThreadId]);

  // 2. Alıntı & Okuma Planı Atölyesi State
  const [workshopBookId, setWorkshopBookId] = useState(books[0]?.id || '');
  const [workshopTone, setWorkshopTone] = useState('instagram');
  const [workshopHint, setWorkshopHint] = useState('');
  const [workshopPagesPerDay, setWorkshopPagesPerDay] = useState(25);
  const [workshopDaysPerWeek, setWorkshopDaysPerWeek] = useState(5);
  const [workshopDraft, setWorkshopDraft] = useState(null);
  const [workshopPlan, setWorkshopPlan] = useState(null);
  const [workshopLoading, setWorkshopLoading] = useState(false);

  // 3. Ruh Hali Eşleştirici State
  const [selectedMood, setSelectedMood] = useState(MOOD_PROFILES[0].id);
  const [lengthPref, setLengthPref] = useState('any');
  const [moodNote, setMoodNote] = useState('');
  const [moodResult, setMoodResult] = useState(null);
  const [moodLoading, setMoodLoading] = useState(false);

  // 4. Quiz State
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);

  // 5. AI Ayarları State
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

  // Canlı Ajan Komut Yürütücüsü
  const executeAgentCommand = useCallback(
    (cmd) => {
      if (!cmd || !cmd.type) return null;
      try {
        switch (cmd.type) {
          case 'book_status':
            updateBookStatus(cmd.bookId, cmd.status);
            return cmd.status === 'to_read'
              ? `${cmd.bookTitle} → İstek Sepetine eklendi`
              : cmd.status === 'reading'
              ? `${cmd.bookTitle} → Okuyorum rafına alındı`
              : `${cmd.bookTitle} → Okudum olarak işaretlendi`;
          case 'update_page': {
            const existing = (userBooks || []).find(ub => ub.userId === currentUser?.id && ub.bookId === cmd.bookId);
            if (!existing) {
              updateBookStatus(cmd.bookId, 'reading');
            }
            updatePageProgress(cmd.bookId, cmd.page, false);
            return `${cmd.bookTitle}: ${cmd.page}. sayfa kaydedildi`;
          }
          case 'start_timer':
            startTimer(cmd.bookId);
            return `Kronometre başlatıldı: ${cmd.bookTitle}`;
          case 'set_theme':
            setAppTheme(cmd.theme);
            return `Tema güncellendi: ${cmd.label || cmd.theme}`;
          case 'ambient_sound':
            if (cmd.sound === 'off') {
              if (activeAmbient) toggleAmbientSound(activeAmbient);
              return 'Ortam sesi kapatıldı';
            }
            if (activeAmbient !== cmd.sound) {
              toggleAmbientSound(cmd.sound);
            }
            return `${cmd.label || 'Ortam sesi'} açıldı`;
          case 'set_goal':
            updateProfile({ readingGoal: cmd.goal });
            return `Yıllık hedef: ${cmd.goal} kitap`;
          case 'create_folder': {
            const res = createUserFolder({ name: cmd.name });
            return res?.success ? `3D klasör oluşturuldu: "${cmd.name}"` : res?.error || 'Klasör oluşturulamadı';
          }
          default:
            return null;
        }
      } catch {
        return null;
      }
    },
    [
      activeAmbient,
      createUserFolder,
      currentUser?.id,
      setAppTheme,
      startTimer,
      toggleAmbientSound,
      updateBookStatus,
      updatePageProgress,
      updateProfile,
      userBooks
    ]
  );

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

  const appendMessagesToThread = useCallback((threadId, newMsgs, titleCandidate = null) => {
    setThreads(prev =>
      prev.map(t => {
        if (t.id !== threadId) return t;
        const shouldRename = titleCandidate && (t.title === 'Yeni Sohbet' || t.messages.length <= 1);
        return {
          ...t,
          title: shouldRename ? titleCandidate.slice(0, 34) + (titleCandidate.length > 34 ? '…' : '') : t.title,
          updatedAt: Date.now(),
          messages: [...t.messages, ...newMsgs]
        };
      })
    );
  }, []);

  const handleSendChat = useCallback(
    async (customText = null) => {
      const query = (customText ?? chatInput).trim();
      if (!query || chatLoading || !activeThread) return;

      const uid = `u-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const userMsg = { id: uid, role: 'user', text: query };
      const historySnapshot = activeThread.messages || [];
      appendMessagesToThread(activeThread.id, [userMsg], query);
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

        let executedBadge = null;
        if (res.agentCommand) {
          executedBadge = executeAgentCommand(res.agentCommand) || res.executedSummary || null;
        }

        const aid = `a-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        appendMessagesToThread(activeThread.id, [
          {
            id: aid,
            role: 'assistant',
            text: res.reply,
            recommendedBooks: res.recommendedBooks || [],
            actions: res.actions || [],
            followUps: res.followUps || [],
            executedBadge,
            mode: res.mode
          }
        ]);
      } finally {
        setChatLoading(false);
      }
    },
    [
      activeThread,
      appendMessagesToThread,
      chatInput,
      chatLoading,
      executeAgentCommand,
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

  useEffect(() => {
    if (!pendingPrefill) return undefined;
    const timer = setTimeout(() => {
      const q = pendingPrefill;
      setPendingPrefill('');
      handleSendChat(q);
    }, 0);
    return () => clearTimeout(timer);
  }, [pendingPrefill, handleSendChat]);

  const handleNewThread = () => {
    const newThread = {
      id: `thread-${Date.now()}`,
      title: 'Yeni Sohbet',
      updatedAt: Date.now(),
      messages: [createWelcomeMessage()]
    };
    setThreads(prev => [newThread, ...prev]);
    setActiveThreadId(newThread.id);
    setChatInput('');
  };

  const handleDeleteThread = (threadId) => {
    setThreads(prev => {
      const next = prev.filter(t => t.id !== threadId);
      if (next.length === 0) {
        const fresh = {
          id: `thread-${Date.now()}`,
          title: 'Yeni Sohbet',
          updatedAt: Date.now(),
          messages: [createWelcomeMessage()]
        };
        setActiveThreadId(fresh.id);
        return [fresh];
      }
      if (activeThreadId === threadId) {
        setActiveThreadId(next[0].id);
      }
      return next;
    });
  };

  const handleCopyMessage = (msgId, text) => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedMsgId(msgId);
      setTimeout(() => setCopiedMsgId(null), 1600);
    }).catch(() => {});
  };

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
      case 'ai_tab_workshop':
        setSubTab('workshop');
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

  const handleRunWorkshop = async () => {
    const targetBook = books.find(b => b.id === workshopBookId) || null;
    setWorkshopLoading(true);
    try {
      const draft = await generatePostWithAI({
        book: targetBook,
        tone: workshopTone,
        promptHint: workshopHint
      });
      const plan = generateReadingPlanWithAI({
        book: targetBook,
        pagesPerDay: workshopPagesPerDay,
        daysPerWeek: workshopDaysPerWeek
      });
      setWorkshopDraft({ ...draft, book: targetBook });
      setWorkshopPlan(plan);
    } finally {
      setWorkshopLoading(false);
    }
  };

  const handleShareWorkshopPost = () => {
    if (!workshopDraft) return;
    const res = createPost({
      content: workshopDraft.caption,
      bookId: workshopDraft.book?.id || null,
      quoteSnippet: workshopDraft.quote || '',
      hashtags: workshopDraft.hashtags || ['#KenarAI'],
      aiTakeaway: workshopPlan
        ? `Okuma Planı: Günde ${workshopPagesPerDay} sayfa ile ${workshopPlan.readingDaysNeeded} günde tamamlama hedefi.`
        : ''
    });
    if (res?.success) {
      showToast('AI taslağı akışta paylaşıldı!', '✨');
      setActiveTab('feed');
    }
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
    if (nextProvider === 'openai') setAiModel('gpt-4o-mini');
    else if (nextProvider === 'groq') setAiModel('llama-3.3-70b-versatile');
    else if (nextProvider === 'openrouter') setAiModel('meta-llama/llama-3.3-70b-instruct:free');
    else if (nextProvider === 'gemini') setAiModel('gemini-2.0-flash');
  };

  const handleSaveAISettings = async (e) => {
    e.preventDefault();
    await saveAIConfig({ provider: aiProvider, apiKey: aiKey, model: aiModel });
    showToast('Yapay zeka ayarlarınız AES-256-GCM ile şifrelenerek kaydedildi!', '🔐');
  };

  return (
    <div style={{ maxWidth: '980px', margin: '0 auto', padding: '18px 16px 80px' }}>
      {/* Üst AI 2.0 Hero Banner */}
      <div
        style={{
          borderRadius: '18px',
          padding: '20px 22px',
          background: 'linear-gradient(135deg, #0f172a 0%, #312e81 55%, #581c87 100%)',
          color: '#fff',
          marginBottom: '18px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 10px', borderRadius: '999px', background: 'rgba(56, 189, 248, 0.2)', color: '#7dd3fc', fontSize: '11.5px', fontWeight: 700, marginBottom: '6px' }}>
              <Zap size={13} />
              <span>KENAR AI 2.0 • AKILLI AJAN & EDEBİYAT STÜDYOSU</span>
            </div>
            <h1 style={{ margin: 0, fontSize: '22px', fontWeight: 800, color: '#fff' }}>
              Canlı Komut Yürüten Kitap & Site Asistanın
            </h1>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px', fontSize: '11.5px', color: 'rgba(255,255,255,0.88)' }}>
              <span>⚡ Canlı Site Komutları</span>
              <span>•</span>
              <span>⚖️ Kitap Karşılaştırma</span>
              <span>•</span>
              <span>🧠 Çoklu Sohbet Hafızası</span>
              <span>•</span>
              <span>📚 110+ Eser Analizi</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '7px', flexWrap: 'wrap' }}>
            {[
              { id: 'chat', label: 'AI Sohbet', icon: Sparkles },
              { id: 'workshop', label: 'Alıntı & Plan Atölyesi', icon: Wand2 },
              { id: 'mood', label: 'Kitap Falı', icon: Compass },
              { id: 'quiz', label: 'Quiz & Koç', icon: Trophy },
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
                    padding: '7px 12px',
                    borderRadius: '999px',
                    border: '1px solid rgba(255,255,255,0.24)',
                    background: active ? '#fff' : 'rgba(255,255,255,0.1)',
                    color: active ? '#1e1b4b' : '#fff',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  <Icon size={13} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* SEKME 1: AI SOHBET (Çoklu Konuşma Hafızası + Canlı Komutlar) */}
      {subTab === 'chat' && (
        <div
          style={{
            background: 'var(--ig-elevated)',
            border: '1px solid var(--ig-border)',
            borderRadius: '16px',
            display: 'flex',
            flexDirection: 'column',
            height: '640px',
            overflow: 'hidden'
          }}
        >
          {/* Sohbet Thread Seçici Çubuğu */}
          <div
            style={{
              padding: '9px 14px',
              borderBottom: '1px solid var(--ig-border)',
              background: 'var(--ig-bg)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              overflowX: 'auto'
            }}
          >
            <button
              type="button"
              onClick={handleNewThread}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '5px 11px',
                borderRadius: '999px',
                border: '1px solid rgba(99, 102, 241, 0.45)',
                background: 'rgba(99, 102, 241, 0.14)',
                color: 'var(--ig-text)',
                fontSize: '11.5px',
                fontWeight: 700,
                whiteSpace: 'nowrap',
                cursor: 'pointer',
                flexShrink: 0
              }}
            >
              <Plus size={12} />
              <span>Yeni Sohbet</span>
            </button>

            {threads.map(t => {
              const isSelected = t.id === activeThread?.id;
              return (
                <div
                  key={t.id}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 10px',
                    borderRadius: '999px',
                    border: isSelected ? '1px solid var(--ig-blue)' : '1px solid var(--ig-border)',
                    background: isSelected ? 'var(--ig-surface-alt)' : 'transparent',
                    color: 'var(--ig-text)',
                    fontSize: '11.5px',
                    fontWeight: isSelected ? 700 : 500,
                    whiteSpace: 'nowrap',
                    flexShrink: 0
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setActiveThreadId(t.id)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      background: 'none',
                      border: 'none',
                      color: 'inherit',
                      font: 'inherit',
                      cursor: 'pointer',
                      padding: 0
                    }}
                  >
                    <MessageSquare size={11} />
                    <span>{t.title}</span>
                  </button>
                  {threads.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteThread(t.id)}
                      title="Sohbeti sil"
                      style={{ background: 'none', border: 'none', color: 'var(--ig-text-2)', cursor: 'pointer', padding: '0 2px', display: 'inline-flex' }}
                    >
                      <Trash2 size={11} />
                    </button>
                  )}
                </div>
              );
            })}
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
                    background: msg.role === 'user' ? 'var(--ig-blue)' : 'var(--ig-surface-alt)',
                    color: msg.role === 'user' ? '#fff' : 'var(--ig-text)',
                    fontSize: '14px',
                    lineHeight: 1.55
                  }}
                >
                  {msg.executedBadge && (
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        marginBottom: '8px',
                        padding: '4px 10px',
                        borderRadius: '999px',
                        background: 'rgba(16, 185, 129, 0.16)',
                        border: '1px solid rgba(16, 185, 129, 0.4)',
                        color: '#10b981',
                        fontSize: '11.5px',
                        fontWeight: 700
                      }}
                    >
                      <CheckCircle2 size={13} />
                      <span>Komut Uygulandı: {msg.executedBadge}</span>
                    </div>
                  )}

                  {renderRichText(msg.text)}

                  {msg.role === 'assistant' && (
                    <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', fontSize: '10.5px', color: 'var(--ig-text-2)', opacity: 0.85 }}>
                      <span>⚡ {MODE_LABELS[msg.mode] || msg.mode || 'Kenar AI 2.0'}</span>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          type="button"
                          onClick={() => handleCopyMessage(msg.id, msg.text)}
                          style={{ background: 'none', border: 'none', color: 'var(--ig-text-2)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '11px', padding: 0 }}
                        >
                          {copiedMsgId === msg.id ? <Check size={11} color="#10b981" /> : <Copy size={11} />}
                          <span>{copiedMsgId === msg.id ? 'Kopyalandı' : 'Kopyala'}</span>
                        </button>
                        {msg.recommendedBooks?.length > 0 && (
                          <button
                            type="button"
                            onClick={() => handleSendChat('Başka öner')}
                            style={{ background: 'none', border: 'none', color: '#6366f1', cursor: 'pointer', fontWeight: 700, fontSize: '11px', padding: 0 }}
                          >
                            Başka Öner ↻
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>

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
                <span>Kenar AI 2.0 düşünüyor ve komutu hazırlıyor...</span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Hızlı Ajan Komut Çipleri */}
          <div
            style={{
              padding: '8px 14px',
              borderTop: '1px solid var(--ig-border)',
              background: 'var(--ig-bg)',
              display: 'flex',
              gap: '6px',
              overflowX: 'auto'
            }}
          >
            {QUICK_COMMANDS.map((cmd, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSendChat(cmd)}
                style={{
                  padding: '5px 10px',
                  borderRadius: '999px',
                  border: '1px solid var(--ig-border)',
                  background: 'var(--ig-surface-alt)',
                  color: 'var(--ig-text)',
                  fontSize: '11.5px',
                  fontWeight: 600,
                  whiteSpace: 'nowrap',
                  cursor: 'pointer',
                  flexShrink: 0
                }}
              >
                {cmd}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendChat();
            }}
            style={{
              padding: '11px 14px',
              borderTop: '1px solid var(--ig-border)',
              display: 'flex',
              gap: '10px',
              background: 'var(--ig-bg)'
            }}
          >
            <input
              type="text"
              placeholder='Komut veya soru yaz: örn. "Dune ile 1984 karşılaştır", "Yağmur sesini aç", "Hedefimi 40 kitap yap"'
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

      {/* SEKME 2: ALINTI & OKUMA PLANI ATÖLYESİ */}
      {subTab === 'workshop' && (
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
            <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Wand2 size={18} color="#6366f1" />
              Alıntı & Kişisel Okuma Planı Atölyesi
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '13.5px', color: 'var(--ig-text-2)' }}>
              Bir kitap seç; tek tıkla akışta paylaşılabilir alıntı gönderisi ve gün gün kişiselleştirilmiş okuma takvimi üret.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '5px' }}>Kitap Seç</label>
              <select value={workshopBookId} onChange={(e) => setWorkshopBookId(e.target.value)} style={{ width: '100%' }}>
                {books.slice(0, 120).map(b => (
                  <option key={b.id} value={b.id}>
                    {b.title} — {b.author} ({b.pages} sf.)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '5px' }}>Yazım Tonu</label>
              <select value={workshopTone} onChange={(e) => setWorkshopTone(e.target.value)} style={{ width: '100%' }}>
                <option value="instagram">Samimi Akış Notu</option>
                <option value="siirsel">Şiirsel & Lirik</option>
                <option value="elestirel">Eleştirel Analiz</option>
                <option value="spoilersiz">Spoilersız Tavsiye</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '5px' }}>Günlük Hedef (Sayfa)</label>
              <input
                type="number"
                min="5"
                max="200"
                value={workshopPagesPerDay}
                onChange={(e) => setWorkshopPagesPerDay(Number(e.target.value) || 25)}
                style={{ width: '100%' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, marginBottom: '5px' }}>Haftada Kaç Gün?</label>
              <input
                type="number"
                min="1"
                max="7"
                value={workshopDaysPerWeek}
                onChange={(e) => setWorkshopDaysPerWeek(Number(e.target.value) || 5)}
                style={{ width: '100%' }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <input
              type="text"
              placeholder="İsteğe bağlı vurgu veya his (örn: yağmurlu akşam, karakter çatışması)"
              value={workshopHint}
              onChange={(e) => setWorkshopHint(e.target.value)}
              style={{ flex: 1, minWidth: '220px' }}
            />
            <button
              type="button"
              onClick={handleRunWorkshop}
              disabled={workshopLoading}
              className="btn btn-primary"
              style={{ background: 'linear-gradient(135deg, #06b6d4, #6366f1)', border: 'none' }}
            >
              <Sparkles size={15} />
              <span>{workshopLoading ? 'Üretiliyor...' : 'Taslak & Plan Oluştur'}</span>
            </button>
          </div>

          {workshopDraft && workshopPlan && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
              {/* Üretilen Gönderi Kartı */}
              <div style={{ padding: '16px', borderRadius: '14px', border: '1px solid var(--ig-border)', background: 'var(--ig-bg)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ fontWeight: 800, fontSize: '14px', color: '#6366f1' }}>✨ Paylaşılabilir Gönderi Taslağı</div>
                <p style={{ margin: 0, fontSize: '13.5px', lineHeight: 1.55 }}>{workshopDraft.caption}</p>
                {workshopDraft.quote && (
                  <blockquote style={{ margin: 0, padding: '10px 12px', borderLeft: '3px solid #6366f1', background: 'var(--ig-surface-alt)', borderRadius: '8px', fontStyle: 'italic', fontSize: '13px' }}>
                    {workshopDraft.quote}
                  </blockquote>
                )}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', fontSize: '12px', color: 'var(--ig-blue)' }}>
                  {(workshopDraft.hashtags || []).map((tag, i) => (
                    <span key={i}>{tag}</span>
                  ))}
                </div>
                <button type="button" className="btn btn-primary btn-sm" onClick={handleShareWorkshopPost} style={{ alignSelf: 'flex-start', marginTop: '4px' }}>
                  <Send size={13} /> Akışta Paylaş
                </button>
              </div>

              {/* Gün Gün Okuma Planı */}
              <div style={{ padding: '16px', borderRadius: '14px', border: '1px solid var(--ig-border)', background: 'var(--ig-bg)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ fontWeight: 800, fontSize: '14px', display: 'flex', alignItems: 'center', gap: '6px', color: '#10b981' }}>
                  <CalendarDays size={15} />
                  <span>{workshopPlan.title} — {workshopPlan.readingDaysNeeded} Okuma Günü (~{workshopPlan.estHours} sa)</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', maxHeight: '240px', overflowY: 'auto' }}>
                  {workshopPlan.schedule.map(item => (
                    <div key={item.step} style={{ padding: '8px 10px', borderRadius: '8px', background: 'var(--ig-surface-alt)', fontSize: '12.5px' }}>
                      <strong>{item.step}. Gün ({item.day}):</strong> {item.range} ({item.pages} sf.) — <span style={{ color: 'var(--ig-text-2)' }}>{item.tip}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SEKME 3: RUH HALİ EŞLEŞTİRİCİ (KİTAP FALI) */}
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
              Duygu durumunu ve sayfa tercihini seç, Kenar AI 2.0 arşivden sana özel 3 kitap reçetesi hazırlasın.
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

      {/* SEKME 4: EDEBİYAT QUİZ & AI OKUMA KOÇU */}
      {subTab === 'quiz' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '18px' }}>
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

      {/* SEKME 5: API MOTORU */}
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
            maxWidth: '640px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '16px' }}>
            <KeyRound size={18} color="#6366f1" />
            <span>Kenar AI 2.0 Motor Ayarları</span>
          </div>
          <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--ig-text-2)', lineHeight: 1.5 }}>
            Canlı site komutları, kitap karşılaştırma, okuma hızı hesabı ve site rehberi hiçbir anahtar gerektirmeden anında çalışır. Serbest sohbet için kendi ücretsiz <strong>OpenRouter (<code>:free</code>)</strong>, <strong>Groq</strong>, <strong>Gemini</strong> veya <strong>OpenAI</strong> anahtarını ekleyebilirsin (tarayıcında AES-256-GCM şifreli tutulur).
          </p>

          <div>
            <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>Sağlayıcı Modu</label>
            <select value={aiProvider} onChange={(e) => handleProviderChange(e.target.value)} style={{ width: '100%' }}>
              <option value="auto">Otomatik (Anahtar varsa Canlı LLM, yoksa Yerleşik Kenar AI 2.0)</option>
              <option value="openrouter">OpenRouter API (Ücretsiz :free Modeller Destekli)</option>
              <option value="groq">Groq API (Ücretsiz &amp; Ultra Hızlı Llama 3.3 70B)</option>
              <option value="gemini">Google Gemini API</option>
              <option value="openai">OpenAI API</option>
              <option value="builtin">Yalnızca Yerleşik Kenar AI 2.0 (Çevrimdışı)</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>API Anahtarı (Cihaz içi AES-256-GCM kasasında saklanır)</label>
            <input
              type="password"
              placeholder="İsteğe bağlı: sk-or-..., gsk_..., AIza... veya sk-..."
              value={aiKey}
              onChange={(e) => setAiKey(e.target.value)}
              style={{ width: '100%' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>Model Adı</label>
            <input
              type="text"
              placeholder="meta-llama/llama-3.3-70b-instruct:free, llama-3.3-70b-versatile, gemini-2.0-flash"
              value={aiModel}
              onChange={(e) => setAiModel(e.target.value)}
              style={{ width: '100%' }}
            />
          </div>

          <div>
            <button type="submit" className="btn btn-primary">Ayarları Şifreleyerek Kaydet</button>
          </div>
        </form>
      )}
    </div>
  );
};
