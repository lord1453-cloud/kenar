import React, { createContext, useContext, useState, useEffect } from 'react';
import { api, getAuthToken, getRuntimeApiBase } from '../services/api';
import { 
  LEGACY_SEED_USER_IDS,
  LEGACY_SEED_EMAILS,
  INITIAL_BOOKS, 
  INITIAL_ROOMS
} from '../data/initialData';
import { BOOKS_CATALOG_100 } from '../data/booksCatalog100';
import { getRealBookCover } from '../data/bookCoversMap';
import {
  RICH_ADDITIONAL_ROOMS
} from '../data/richContentData';
import { ambientAudio } from '../services/ambientAudio';
import { hydrateEncryptedAIConfig } from '../services/aiService';
import {
  hashPasswordPBKDF2,
  verifyPasswordPBKDF2,
  evaluatePasswordStrength,
  sanitizeText,
  sanitizeSafeUrl,
  generateSecureId
} from '../services/securityService';
import { generateInitialsAvatar } from '../utils/avatarUtils';

const AppContext = createContext();

export const AppProvider = ({ children }) => {
  // Theme state: 'light' | 'dark'
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('kk_theme');
    if (!saved || saved === 'main' || saved === 'main_dark') return 'light';
    return saved;
  });

  const [customAccent, setCustomAccent] = useState(() => {
    return localStorage.getItem('kk_custom_accent') || '#F6D883';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('kk_theme', theme);
    document.documentElement.style.setProperty('--custom-accent', customAccent);
    document.documentElement.style.setProperty('--custom-accent-hover', customAccent);
  }, [theme, customAccent]);

  const setAppTheme = (themeName) => {
    setTheme(themeName);
    localStorage.setItem('kk_theme', themeName);
    // Also sync to currentUser profile
    setUsers(prev => prev.map(u => u.id === currentUserId ? { ...u, profileTheme: themeName } : u));
    showToast(`Tema uygulandı: ${themeName}`, '🎨');
  };

  const updateCustomAccent = (hexColor) => {
    setCustomAccent(hexColor);
    localStorage.setItem('kk_custom_accent', hexColor);
    setTheme('custom');
    localStorage.setItem('kk_theme', 'custom');
    showToast('Özel tema rengi güncellendi', '🎨');
  };

  // Yalnızca gerçek kayıtlı kullanıcıları koru — tüm sahte/örnek seed profillerini temizle
  const envFounderEmail =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_FOUNDER_EMAIL
      ? import.meta.env.VITE_FOUNDER_EMAIL.trim().toLowerCase()
      : '';
  const envFounderName =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_FOUNDER_NAME
      ? import.meta.env.VITE_FOUNDER_NAME.trim()
      : '';
  const envFounderHash =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_FOUNDER_PASSWORD_HASH
      ? import.meta.env.VITE_FOUNDER_PASSWORD_HASH.trim()
      : '';

  const isRealRegisteredUser = (u) => {
    if (!u || typeof u !== 'object' || !u.id || !u.email) return false;
    const hash = typeof u.passwordHash === 'string' ? u.passwordHash : '';
    const hasRealHash = hash.startsWith('pbkdf2_sha256$') || hash.startsWith('scrypt$');
    if (!hasRealHash) return false;
    const emailLow = String(u.email).trim().toLowerCase();
    const isFounderEnvMatch = Boolean(envFounderEmail && emailLow === envFounderEmail);
    if (isFounderEnvMatch) return true;
    if (LEGACY_SEED_EMAILS.includes(emailLow)) return false;
    if (LEGACY_SEED_USER_IDS.includes(u.id)) return false;
    return true;
  };

  const [users, setUsers] = useState(() => {
    let parsed = [];
    try {
      const saved = localStorage.getItem('kk_users');
      parsed = saved ? JSON.parse(saved) : [];
      if (!Array.isArray(parsed)) parsed = [];
    } catch {
      parsed = [];
    }

    let list = parsed.filter(isRealRegisteredUser);

    if (envFounderHash.startsWith('pbkdf2_sha256$')) {
      const founderIdx = list.findIndex(u => u.role === 'founder');
      if (founderIdx !== -1) {
        const parts = (envFounderName || list[founderIdx].fullName || 'Kenar Kurucusu').split(/\s+/);
        list[founderIdx] = {
          ...list[founderIdx],
          passwordHash: envFounderHash,
          ...(envFounderEmail ? { email: envFounderEmail } : {}),
          ...(envFounderName
            ? {
                fullName: envFounderName,
                firstName: parts[0] || envFounderName,
                lastName: parts.slice(1).join(' ') || 'Kurucu'
              }
            : {})
        };
      } else {
        const displayName = envFounderName || 'Kenar Kurucusu';
        const parts = displayName.split(/\s+/);
        const founderEmailFinal = envFounderEmail || 'founder@kenar.local';
        list.unshift({
          id: 'user-founder',
          username: 'kurucu',
          firstName: parts[0] || 'Kenar',
          lastName: parts.slice(1).join(' ') || 'Kurucusu',
          fullName: displayName,
          age: 28,
          email: founderEmailFinal,
          emailVerified: true,
          passwordHash: envFounderHash,
          role: 'founder',
          isStarUser: true,
          roomCredit: 99,
          status: 'active',
          avatar: generateInitialsAvatar(displayName, 'kurucu'),
          bio: '',
          motto: '',
          joinedDate: new Date().toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }),
          readingGoal: 30,
          streak: 0,
          totalReadingSeconds: 0,
          todayReadingSeconds: 0,
          todayGoalMinutes: 30,
          favoriteBookId: null,
          favoriteGenre: 'Roman',
          profileTheme: 'dark',
          privacySettings: { isPublic: true, showReadingTime: true, showBooks: true, showActivityStatus: true },
          weeklyStreak: [],
          friends: [],
          followers: [],
          following: []
        });
      }
    }

    const realIds = new Set(list.map(u => u.id));
    list = list.map(u => ({
      ...u,
      friends: (u.friends || []).filter(id => realIds.has(id)),
      followers: (u.followers || []).filter(id => realIds.has(id)),
      following: (u.following || []).filter(id => realIds.has(id))
    }));

    try {
      localStorage.setItem('kk_users', JSON.stringify(list));
    } catch {
      // ignore storage quota errors
    }
    return list;
  });

  const realUserIdSet = new Set(users.map(u => u.id));

  const [currentUserId, setCurrentUserId] = useState(() => {
    const savedId = localStorage.getItem('kk_current_user_id');
    if (!savedId) return null;
    try {
      const savedUsers = JSON.parse(localStorage.getItem('kk_users') || '[]');
      const matched = savedUsers.find(u => u.id === savedId);
      const hasVerifiedAuth =
        Boolean(getAuthToken()) ||
        Boolean(matched?.passwordHash?.startsWith('pbkdf2_sha256$')) ||
        Boolean(matched?.passwordHash?.startsWith('scrypt$'));
      if (!matched || !hasVerifiedAuth) {
        localStorage.removeItem('kk_current_user_id');
        localStorage.removeItem('kk_beta_unlocked');
        return null;
      }
      return savedId;
    } catch {
      return null;
    }
  });

  // Kullanıcı ve oturum bilgilerini kalıcı olarak sakla
  useEffect(() => {
    localStorage.setItem('kk_users', JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    if (currentUserId) {
      localStorage.setItem('kk_current_user_id', currentUserId);
    }
  }, [currentUserId]);

  const [books, setBooks] = useState(() => {
    const saved = localStorage.getItem('kk_books');
    let list = saved ? JSON.parse(saved) : INITIAL_BOOKS;
    INITIAL_BOOKS.forEach(ib => {
      if (!list.some(b => b.id === ib.id)) {
        list.push(ib);
      }
    });
    // 100+ Kitaplık Luku Zengin Kataloğunu Otomatik Yükle
    BOOKS_CATALOG_100.forEach(cb => {
      if (!list.some(b => b.id === cb.id)) {
        list.push(cb);
      }
    });
    // Kitap kapaklarını 1:1 orijinal gerçek kapaklarla senkronize et (eski localStorage cache'ini temizle)
    list = list.map(b => {
      const realCover = getRealBookCover(b.title);
      if (realCover) {
        return { ...b, cover: realCover };
      }
      if (b.cover && (b.cover.includes('openlibrary.org') || b.cover.includes('archive.org') || b.cover.includes('google.com/books'))) {
        return { ...b, cover: null };
      }
      return b;
    });
    return list;
  });

  useEffect(() => {
    localStorage.setItem('kk_books', JSON.stringify(books));
  }, [books]);

  const [userBooks, setUserBooks] = useState(() => {
    try {
      const saved = localStorage.getItem('kk_user_books');
      const list = saved ? JSON.parse(saved) : [];
      return Array.isArray(list) ? list.filter(ub => realUserIdSet.has(ub.userId)) : [];
    } catch {
      return [];
    }
  });

  // Kullanıcı Özel Kitap Klasörleri (Maksimum 12 Adet) — Yalnızca gerçek kayıtlar
  const [userFolders, setUserFolders] = useState(() => {
    try {
      const saved = localStorage.getItem('luku_user_folders');
      const list = saved ? JSON.parse(saved) : [];
      return Array.isArray(list) ? list.filter(f => realUserIdSet.has(f.userId)) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('luku_user_folders', JSON.stringify(userFolders));
  }, [userFolders]);

  const [readingSessions, setReadingSessions] = useState(() => {
    try {
      const saved = localStorage.getItem('kk_reading_sessions');
      const list = saved ? JSON.parse(saved) : [];
      return Array.isArray(list) ? list.filter(s => realUserIdSet.has(s.userId)) : [];
    } catch {
      return [];
    }
  });

  const [rooms, setRooms] = useState(() => {
    const topicRooms = [...INITIAL_ROOMS, ...RICH_ADDITIONAL_ROOMS];
    let list = [];
    try {
      const saved = localStorage.getItem('kk_rooms');
      list = saved ? JSON.parse(saved) : [];
      if (!Array.isArray(list)) list = [];
    } catch {
      list = [];
    }
    // Eski sahte aylık kulüp odasını temizle (gerçek admin oluşturmadıysa)
    list = list.filter(r => r.id !== 'room-monthly-club' || realUserIdSet.has(r.adminId));
    topicRooms.forEach(ir => {
      if (!list.some(r => r.id === ir.id)) {
        list.push({ ...ir, members: [] });
      }
    });
    return list.map(r => ({
      ...r,
      adminId: r.adminId && realUserIdSet.has(r.adminId) ? r.adminId : null,
      members: (r.members || []).filter(id => realUserIdSet.has(id))
    }));
  });

  const [messages, setMessages] = useState(() => {
    try {
      const saved = localStorage.getItem('kk_messages');
      const list = saved ? JSON.parse(saved) : [];
      return Array.isArray(list) ? list.filter(m => realUserIdSet.has(m.userId)) : [];
    } catch {
      return [];
    }
  });

  const [posts, setPosts] = useState(() => {
    try {
      const saved = localStorage.getItem('kk_posts');
      const list = saved ? JSON.parse(saved) : [];
      if (!Array.isArray(list)) return [];
      return list
        .filter(p => realUserIdSet.has(p.userId))
        .map(p => ({
          ...p,
          likes: (p.likes || []).filter(id => realUserIdSet.has(id)),
          comments: (p.comments || []).filter(c => realUserIdSet.has(c.userId))
        }));
    } catch {
      return [];
    }
  });

  // Instagram Hikayeler (Stories) State — Yalnızca gerçek kullanıcı hikayeleri
  const [stories, setStories] = useState(() => {
    try {
      const saved = localStorage.getItem('kenar_stories');
      const list = saved ? JSON.parse(saved) : [];
      return Array.isArray(list) ? list.filter(s => realUserIdSet.has(s.userId)) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('kenar_stories', JSON.stringify(stories));
  }, [stories]);

  const [activeStoryId, setActiveStoryId] = useState(null);

  // Şifrelenmiş AI anahtarını uygulama başlangıcında belleğe çöz
  useEffect(() => {
    hydrateEncryptedAIConfig().catch(() => {});
  }, []);

  // Kaydedilen Gönderiler (Instagram Bookmark) — Kullanıcı bazlı izole, sahte seed yok
  const [savedPostsByUser, setSavedPostsByUser] = useState(() => {
    try {
      const savedV2 = localStorage.getItem('kenar_saved_posts_by_user_v2');
      if (savedV2) {
        const parsed = JSON.parse(savedV2) || {};
        const cleaned = {};
        Object.keys(parsed).forEach(uid => {
          if (realUserIdSet.has(uid) && Array.isArray(parsed[uid])) {
            cleaned[uid] = parsed[uid];
          }
        });
        return cleaned;
      }
    } catch {
      // ignore corrupted storage
    }
    return {};
  });

  useEffect(() => {
    localStorage.setItem('kenar_saved_posts_by_user_v2', JSON.stringify(savedPostsByUser));
  }, [savedPostsByUser]);

  const savedPostIds = currentUserId ? (savedPostsByUser[currentUserId] || []) : [];

  // Ortam Sesi State (Web Audio Engine)
  const [activeAmbient, setActiveAmbient] = useState(null);
  const toggleAmbientSound = (type) => {
    const next = ambientAudio.toggle(type);
    setActiveAmbient(next);
    if (next) {
      const names = { rain: 'Yağmur Sesi', fire: 'Şömine Çıtırtısı', night: 'Sakin Kütüphane' };
      showToast(`${names[next] || 'Ortam Sesi'} açıldı`, '🎧');
    } else {
      showToast('Ortam sesi kapatıldı', '🔇');
    }
  };

  const [reviews, setReviews] = useState(() => {
    try {
      const saved = localStorage.getItem('kk_reviews');
      const list = saved ? JSON.parse(saved) : [];
      return Array.isArray(list) ? list.filter(r => realUserIdSet.has(r.userId)) : [];
    } catch {
      return [];
    }
  });

  const [rawNotifications, setNotifications] = useState(() => {
    try {
      const saved = localStorage.getItem('kk_notifications');
      const list = saved ? JSON.parse(saved) : [];
      if (!Array.isArray(list)) return [];
      return list.filter(n => (n.isGlobal && realUserIdSet.has(n.actorId)) || realUserIdSet.has(n.userId));
    } catch {
      return [];
    }
  });

  const [friendRequests, setFriendRequests] = useState(() => {
    try {
      const saved = localStorage.getItem('kk_friend_requests');
      const list = saved ? JSON.parse(saved) : [];
      return Array.isArray(list)
        ? list.filter(r => realUserIdSet.has(r.fromUserId) && realUserIdSet.has(r.toUserId))
        : [];
    } catch {
      return [];
    }
  });

  const [monthlyUserStats, setMonthlyUserStats] = useState(() => {
    try {
      const saved = localStorage.getItem('kk_monthly_user_stats');
      const list = saved ? JSON.parse(saved) : [];
      return Array.isArray(list) ? list.filter(m => realUserIdSet.has(m.userId)) : [];
    } catch {
      return [];
    }
  });

  const [moderationLogs, setModerationLogs] = useState(() => {
    try {
      const saved = localStorage.getItem('kk_moderation_logs');
      const list = saved ? JSON.parse(saved) : [];
      return Array.isArray(list) ? list.filter(m => realUserIdSet.has(m.userId)) : [];
    } catch {
      return [];
    }
  });

  // Reading Goal Calendar Logs — Kullanıcı bazlı izole, sahte seed yok
  const [readingCalendarLogs, setReadingCalendarLogs] = useState(() => {
    try {
      const saved = localStorage.getItem('kk_calendar_logs');
      const list = saved ? JSON.parse(saved) : [];
      return Array.isArray(list)
        ? list.filter(entry => entry.userId && realUserIdSet.has(entry.userId))
        : [];
    } catch {
      return [];
    }
  });

  // Navigation and active UI tabs
  // 'feed' | 'thoughts' | 'live_reading' | 'friends' | 'library' | 'rooms' | 'profile' | 'settings' | 'admin' | 'room_detail' | 'folder_detail' | 'book_detail'
  const [activeTab, setActiveTab] = useState('feed');
  const [viewingUserId, setViewingUserId] = useState(null);

  // Prototype Screen States
  const [activeRoomData, setActiveRoomData] = useState({
    title: 'Kayıp Zamanın İzinde',
    author: 'Elif Demir',
    cover: 'linear-gradient(155deg,#8B4A34,#5b3527)',
    members: '412 üye · Eylül seçkisi'
  });

  const [activeFolderName, setActiveFolderName] = useState('Dünya Klasikleri');

  const [activeBookData, setActiveBookData] = useState({
    id: 'book-1',
    title: 'Kayıp Zamanın İzinde',
    author: 'Elif Demir',
    genre: 'Roman · Edebiyat',
    rating: 4.4,
    reviewsCount: '1.284',
    cover: 'linear-gradient(155deg,#8B4A34,#5b3527)',
    summary: 'Hafızanın kırılganlığını ve zamanın akışkanlığını konu alan bu roman, bir ailenin üç kuşak boyunca taşıdığı sessiz sırları yavaş, sabırlı bir anlatımla ele alıyor.'
  });

  const openRoom = (room) => {
    if (typeof room === 'string') {
      setActiveRoomData(prev => ({ ...prev, title: room }));
    } else if (room && typeof room === 'object') {
      setActiveRoomData(prev => ({ ...prev, ...room }));
    }
    setActiveTab('room_detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // --- ODA PROFİLİ ÖZELLEŞTİRME SİSTEMİ ---
  const [isCustomizeRoomOpen, setIsCustomizeRoomOpen] = useState(false);
  const [customizingRoom, setCustomizingRoom] = useState(null);

  const openCustomizeRoom = (room) => {
    setCustomizingRoom(room || activeRoomData);
    setIsCustomizeRoomOpen(true);
  };

  const closeCustomizeRoom = () => {
    setIsCustomizeRoomOpen(false);
    setCustomizingRoom(null);
  };

  const updateRoomProfile = (roomIdOrTitle, updatedData) => {
    setActiveRoomData(prev => {
      const match = !roomIdOrTitle || prev.id === roomIdOrTitle || prev.title === roomIdOrTitle || prev.name === roomIdOrTitle;
      if (match) {
        const next = { ...prev, ...updatedData };
        localStorage.setItem('kk_active_room', JSON.stringify(next));
        return next;
      }
      return prev;
    });

    setRooms(prev => {
      const exists = prev.some(r => r.id === roomIdOrTitle || r.name === roomIdOrTitle || r.title === roomIdOrTitle);
      if (exists) {
        return prev.map(r => {
          if (r.id === roomIdOrTitle || r.name === roomIdOrTitle || r.title === roomIdOrTitle) {
            return { ...r, ...updatedData };
          }
          return r;
        });
      } else {
        const newRoom = {
          id: `room-${Date.now()}`,
          name: updatedData.title || updatedData.name || 'Yeni Kitap Odası',
          title: updatedData.title || updatedData.name || 'Yeni Kitap Odası',
          author: updatedData.author || 'Edebi Topluluk',
          description: updatedData.description || 'Kitap değerlendirme ve sakin okuma odası.',
          icon: updatedData.icon || '📖',
          cover: updatedData.cover || 'linear-gradient(135deg,#8B4A34,#5b3527)',
          coverImage: updatedData.coverImage || updatedData.cover,
          members: [currentUserId || 'user-1'],
          isPrivate: false,
          rules: updatedData.rules || 'Otomatik filtre aktif.',
          ...updatedData
        };
        return [newRoom, ...prev];
      }
    });

    setIsCustomizeRoomOpen(false);
    setCustomizingRoom(null);
    showToast(`"${updatedData.title || updatedData.name || 'Oda'}" profili güncellendi!`, '🎨');
  };

  const openFolder = (folderName) => {
    setActiveFolderName(folderName || 'Bu Yılın En Çok Okunanları');
    setActiveTab('folder_detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openBook = (book) => {
    if (typeof book === 'string') {
      setActiveBookData(prev => ({ ...prev, title: book }));
    } else if (book && typeof book === 'object') {
      setActiveBookData(prev => ({ ...prev, ...book }));
    }
    setActiveTab('book_detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Modals
  const [selectedBookId, setSelectedBookId] = useState(null);
  const [selectedRoomId, setSelectedRoomId] = useState(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isCreatePostOpen, setIsCreatePostOpen] = useState(false);
  const [isCreateRoomOpen, setIsCreateRoomOpen] = useState(false);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [isFoldersModalOpen, setIsFoldersModalOpen] = useState(false);
  const [updatingProgressBook, setUpdatingProgressBook] = useState(null);
  const [toasts, setToasts] = useState([]);

  // --- KULLANICI PROFİLİ KİTAP KLASÖRLERİ YÖNETİMİ (MAKSİMUM 12 ADET) ---
  const getUserFolders = (userId = currentUserId) => {
    return userFolders.filter(f => f.userId === userId);
  };

  const createUserFolder = ({ name, color }) => {
    const existing = userFolders.filter(f => f.userId === currentUserId);
    if (existing.length >= 12) {
      showToast('En fazla 12 adet özel klasör oluşturabilirsiniz!', '⚠️');
      return { success: false, error: 'Maksimum 12 klasör sınırına ulaşıldı.' };
    }
    const newFolder = {
      id: `uf-${Date.now()}`,
      userId: currentUserId,
      name: (name || 'Yeni Klasör').trim(),
      color: color || '#007AFF',
      bookIds: [],
      createdAt: new Date().toISOString().split('T')[0]
    };
    setUserFolders(prev => [...prev, newFolder]);
    showToast(`"${newFolder.name}" klasörü oluşturuldu!`, '📁');
    return { success: true, folder: newFolder };
  };

  const updateUserFolder = (folderId, { name, color }) => {
    setUserFolders(prev => prev.map(f => {
      if (f.id === folderId) {
        return {
          ...f,
          name: name !== undefined ? name.trim() : f.name,
          color: color || f.color
        };
      }
      return f;
    }));
    showToast('Klasör güncellendi.', '✓');
    return { success: true };
  };

  const deleteUserFolder = (folderId) => {
    setUserFolders(prev => prev.filter(f => f.id !== folderId));
    showToast('Klasör silindi.', '🗑️');
    return { success: true };
  };

  const addBookToUserFolder = (folderId, bookId) => {
    setUserFolders(prev => prev.map(f => {
      if (f.id === folderId) {
        if (f.bookIds.includes(bookId)) return f;
        return { ...f, bookIds: [...f.bookIds, bookId] };
      }
      return f;
    }));
    showToast('Kitap klasöre eklendi!', '📖');
  };

  const removeBookFromUserFolder = (folderId, bookId) => {
    setUserFolders(prev => prev.map(f => {
      if (f.id === folderId) {
        return { ...f, bookIds: f.bookIds.filter(id => id !== bookId) };
      }
      return f;
    }));
    showToast('Kitap klasörden çıkarıldı.', '🗑️');
  };

  const moveBookToFolder = (fromFolderId, toFolderId, bookId) => {
    if (!toFolderId || fromFolderId === toFolderId) {
      showToast('Lütfen farklı bir hedef klasör seçin.', '⚠️');
      return;
    }
    setUserFolders(prev => {
      const updated = prev.map(f => {
        if (f.id === fromFolderId) {
          return { ...f, bookIds: f.bookIds.filter(id => id !== bookId) };
        }
        if (f.id === toFolderId) {
          if (f.bookIds.includes(bookId)) return f;
          return { ...f, bookIds: [...f.bookIds, bookId] };
        }
        return f;
      });
      localStorage.setItem('kk_user_folders', JSON.stringify(updated));
      return updated;
    });
    showToast('Kitap başarıyla diğer klasöre taşındı! 📁', '✓');
  };

  // --- ÖZEL BETA TEST SİSTEMİ STATE'LERİ ---
  const [isBetaFeedbackOpen, setIsBetaFeedbackOpen] = useState(false);
  const [isFounderSettingsOpen, setIsFounderSettingsOpen] = useState(false);
  const [betaFeedbacks, setBetaFeedbacks] = useState([]);
  const [betaTestersData, setBetaTestersData] = useState(null);
  const [betaStatus, setBetaStatus] = useState({
    environment: 'beta',
    appVersion: '0.1.0-beta',
    buildNumber: 1,
    restrictedMode: false,
    detectedPlatform: 'web'
  });
  const [isBetaUnlocked, setIsBetaUnlocked] = useState(() => {
    const saved = localStorage.getItem('kk_beta_unlocked');
    const savedUid = localStorage.getItem('kk_current_user_id');
    return saved === 'true' && Boolean(savedUid);
  });

  useEffect(() => {
    localStorage.setItem('kk_beta_unlocked', isBetaUnlocked ? 'true' : 'false');
  }, [isBetaUnlocked]);

  // Beta Durumunu Sunucudan Çek
  useEffect(() => {
    api.getBetaStatus().then(status => {
      if (status) setBetaStatus(status);
    });
  }, []);

  // --- OKUMA KRONOMETRESİ MOTORU (Reading Stopwatch Engine) ---
  const [timerEngine, setTimerEngine] = useState(() => {
    const saved = localStorage.getItem('kk_timer_engine');
    if (saved) {
      try {
        const p = JSON.parse(saved);
        if (p.isRunning && p.sessionStartTime) {
          const now = Date.now();
          const paused = p.pausedDuration || 0;
          const actualElapsed = Math.max(0, Math.floor((now - p.sessionStartTime - paused) / 1000));
          return {
            ...p,
            seconds: actualElapsed,
            lastTick: now
          };
        }
        return p;
      } catch (e) {
        console.error(e);
      }
    }
    return {
      bookId: null,
      isRunning: false,
      seconds: 0,
      startPage: 0,
      sessionStartTime: null,
      pausedDuration: 0,
      lastPausedAt: null,
      lastTick: null
    };
  });

  const [isTimerModalOpen, setIsTimerModalOpen] = useState(false);
  const [completedSession, setCompletedSession] = useState(null);

  // Timer Tick Interval with Precision
  useEffect(() => {
    let interval = null;
    if (timerEngine.isRunning && timerEngine.sessionStartTime) {
      interval = setInterval(() => {
        const now = Date.now();
        const paused = timerEngine.pausedDuration || 0;
        const actualElapsed = Math.max(0, Math.floor((now - timerEngine.sessionStartTime - paused) / 1000));

        setTimerEngine(prev => {
          const updated = {
            ...prev,
            seconds: actualElapsed,
            lastTick: now
          };
          localStorage.setItem('kk_timer_engine', JSON.stringify(updated));
          return updated;
        });
      }, 1000);
    } else {
      localStorage.setItem('kk_timer_engine', JSON.stringify(timerEngine));
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [timerEngine.isRunning, timerEngine.sessionStartTime, timerEngine.pausedDuration]);

  // Sync state to LocalStorage
  useEffect(() => {
    localStorage.setItem('kk_users', JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    if (currentUserId) {
      localStorage.setItem('kk_current_user_id', currentUserId);
    } else {
      localStorage.removeItem('kk_current_user_id');
    }
  }, [currentUserId]);

  useEffect(() => {
    localStorage.setItem('kk_books', JSON.stringify(books));
  }, [books]);

  useEffect(() => {
    localStorage.setItem('kk_user_books', JSON.stringify(userBooks));
  }, [userBooks]);

  useEffect(() => {
    localStorage.setItem('kk_reading_sessions', JSON.stringify(readingSessions));
  }, [readingSessions]);

  useEffect(() => {
    localStorage.setItem('kk_rooms', JSON.stringify(rooms));
  }, [rooms]);

  useEffect(() => {
    localStorage.setItem('kk_messages', JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    localStorage.setItem('kk_posts', JSON.stringify(posts));
  }, [posts]);

  useEffect(() => {
    localStorage.setItem('kk_reviews', JSON.stringify(reviews));
  }, [reviews]);

  useEffect(() => {
    localStorage.setItem('kk_notifications', JSON.stringify(rawNotifications));
  }, [rawNotifications]);

  useEffect(() => {
    localStorage.setItem('kk_friend_requests', JSON.stringify(friendRequests));
  }, [friendRequests]);

  useEffect(() => {
    localStorage.setItem('kk_monthly_user_stats', JSON.stringify(monthlyUserStats));
  }, [monthlyUserStats]);

  useEffect(() => {
    localStorage.setItem('kk_moderation_logs', JSON.stringify(moderationLogs));
  }, [moderationLogs]);

  // Helper: Toast alerts
  const showToast = (message, icon = '•') => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, message, icon }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3200);
  };

  // Helper: Current User object (Tek hesap modeli: oturum açılmamışsa null)
  const currentUser = currentUserId ? (users.find(u => u.id === currentUserId) || null) : null;

  // Kullanıcıya özel bildirim filtresi
  const notifications = rawNotifications.filter(
    n => n.isGlobal === true || (currentUserId && n.userId === currentUserId)
  );

  // --- ROL TABANLI YETKİLENDİRME SİSTEMİ (Founder > Admin > User) ---
  const getUserRole = (user) => user?.role || 'user';
  const isFounder = (user = currentUser) => getUserRole(user) === 'founder';
  const isAdminUser = (user = currentUser) => getUserRole(user) === 'admin' || getUserRole(user) === 'founder';
  const isRegularUser = (user = currentUser) => getUserRole(user) === 'user';

  // Authorization middleware simulations
  const requireAdmin = (caller = currentUser) => {
    if (!isAdminUser(caller)) {
      return { authorized: false, error: '403 Forbidden: Bu işlem yalnızca yöneticiler tarafından gerçekleştirilebilir.' };
    }
    return { authorized: true };
  };

  const requireFounder = (caller = currentUser) => {
    if (!isFounder(caller)) {
      return { authorized: false, error: '403 Forbidden: Bu işlem yalnızca Kurucu (Founder) tarafından gerçekleştirilebilir.' };
    }
    return { authorized: true };
  };

  // --- ADMIN LOG SİSTEMİ ---
  const [adminLogs, setAdminLogs] = useState(() => {
    try {
      const saved = localStorage.getItem('kk_admin_logs');
      const list = saved ? JSON.parse(saved) : [];
      return Array.isArray(list) ? list.filter(a => realUserIdSet.has(a.actorId)) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('kk_admin_logs', JSON.stringify(adminLogs));
  }, [adminLogs]);

  const addAdminLog = (action, targetUserId, details) => {
    const logEntry = {
      id: `alog-${Date.now()}`,
      actorId: currentUserId,
      actorRole: getUserRole(currentUser),
      action,
      targetUserId,
      details,
      timestamp: new Date().toLocaleString('tr-TR')
    };
    setAdminLogs(prev => [logEntry, ...prev]);
  };

  // --- FOUNDER: ADMIN YÖNETİMİ ---
  const promoteToAdmin = (userId) => {
    const auth = requireFounder();
    if (!auth.authorized) {
      showToast(auth.error, '🚫');
      return { success: false, error: auth.error };
    }
    const target = users.find(u => u.id === userId);
    if (!target) return { success: false, error: 'Kullanıcı bulunamadı.' };
    if (target.role === 'founder') {
      showToast('Kurucu hesabının rolü değiştirilemez.', '🚫');
      return { success: false, error: 'Kurucu hesabının rolü değiştirilemez.' };
    }
    if (target.role === 'admin') {
      showToast('Bu kullanıcı zaten admin.', 'ℹ️');
      return { success: false, error: 'Bu kullanıcı zaten admin.' };
    }

    setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: 'admin' } : u));
    addAdminLog('promote_to_admin', userId, `${target.fullName} hesabı admin olarak yetkilendirildi.`);
    showToast(`${target.fullName} admin olarak yetkilendirildi.`, '🛡️');
    return { success: true };
  };

  const demoteFromAdmin = (userId) => {
    const auth = requireFounder();
    if (!auth.authorized) {
      showToast(auth.error, '🚫');
      return { success: false, error: auth.error };
    }
    const target = users.find(u => u.id === userId);
    if (!target) return { success: false, error: 'Kullanıcı bulunamadı.' };
    if (target.role === 'founder') {
      showToast('Kurucu hesabının rolü değiştirilemez.', '🚫');
      return { success: false, error: 'Kurucu hesabının rolü değiştirilemez.' };
    }
    if (target.role === 'user') {
      showToast('Bu kullanıcı zaten normal kullanıcı.', 'ℹ️');
      return { success: false, error: 'Bu kullanıcı zaten normal kullanıcı.' };
    }

    setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: 'user' } : u));
    addAdminLog('demote_from_admin', userId, `${target.fullName} hesabından admin yetkisi kaldırıldı.`);
    showToast(`${target.fullName} admin yetkisi kaldırıldı.`, '🛡️');
    return { success: true };
  };

  // --- YAZAR PROFİLİ YÖNETİMİ (Gerçek takipçilerle) ---
  const promoteToAuthor = (userId) => {
    const target = users.find(u => u.id === userId);
    if (!target) return { success: false, error: 'Kullanıcı bulunamadı.' };

    setUsers(prev => {
      const updated = prev.map(u => {
        if (u.id === userId) {
          return {
            ...u,
            role: 'author'
          };
        }
        return u;
      });
      localStorage.setItem('kk_users', JSON.stringify(updated));
      return updated;
    });

    addAdminLog('promote_author', userId, `"${target.fullName}" kullanıcısına Yazar rozeti tanımlandı.`);
    showToast(`"${target.fullName}" kullanıcısına Onaylı Yazar rolü verildi! ✍️`, '👑');
    return { success: true };
  };

  const createAuthorProfile = ({ fullName, username, bio, avatar }) => {
    const newAuthorId = `author-${Date.now()}`;
    const cleanName = sanitizeText(fullName, 80);
    const cleanUsername = sanitizeText(username, 30).toLowerCase().replace(/[^a-z0-9_.]/g, '');
    const newAuthor = {
      id: newAuthorId,
      fullName: cleanName,
      username: cleanUsername || `yazar_${Date.now()}`,
      email: `${cleanUsername || newAuthorId}@kenar.local`,
      bio: sanitizeText(bio || '', 180),
      motto: '',
      role: 'author',
      avatar: sanitizeSafeUrl(avatar) || generateInitialsAvatar(cleanName, cleanUsername),
      followers: [],
      following: [],
      friends: [],
      streak: 0,
      totalReadingSeconds: 0,
      todayReadingSeconds: 0,
      joinedDate: new Date().toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }),
      status: 'active'
    };

    setUsers(prev => {
      const updated = [newAuthor, ...prev];
      localStorage.setItem('kk_users', JSON.stringify(updated));
      return updated;
    });
    addAdminLog('create_author', newAuthorId, `Yeni Yazar hesabı açıldı: "${cleanName}".`);
    showToast(`"${cleanName}" için yazar hesabı oluşturuldu! ✍️`, '✨');
    return newAuthor;
  };

  // Helper: Format seconds to duration
  const formatDuration = (totalSeconds) => {
    if (!totalSeconds || totalSeconds <= 0) return '0 dk';
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (hours > 0) {
      return `${hours} sa ${minutes > 0 ? `${minutes} dk` : ''}`;
    }
    if (minutes > 0) {
      return `${minutes} dk ${seconds > 0 ? `${seconds} sn` : ''}`;
    }
    return `${seconds} sn`;
  };

  const formatClock = (totalSeconds) => {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return [
      hours.toString().padStart(2, '0'),
      minutes.toString().padStart(2, '0'),
      seconds.toString().padStart(2, '0')
    ].join(':');
  };

  // Tek hesap geçişi (geriye dönük uyumluluk için, doğrudan oturum atar)
  const switchUser = (userId) => {
    setCurrentUserId(userId);
    setViewingUserId(null);
  };

  // --- TEK HESAP: BİRLEŞİK GİRİŞ (Kriptografik PBKDF2 + Brute-Force Korumalı) ---
  const [loginFailures, setLoginFailures] = useState({ count: 0, lockedUntil: 0 });

  const loginUser = async (email, password) => {
    const now = Date.now();
    if (loginFailures.lockedUntil && now < loginFailures.lockedUntil) {
      const waitSec = Math.ceil((loginFailures.lockedUntil - now) / 1000);
      return {
        success: false,
        error: `Çok fazla hatalı giriş denemesi. Güvenlik için ${waitSec} saniye bekleyiniz.`
      };
    }

    const emailNorm = sanitizeText(email, 160).toLowerCase();

    // 1. Sunucu API üzerinden login dene
    try {
      const serverRes = await api.login(emailNorm, password);
      if (serverRes.success && serverRes.user) {
        let matched = users.find(u => u.email.toLowerCase() === emailNorm || u.id === serverRes.user.id);
        if (!matched) {
          matched = serverRes.user;
          setUsers(prev => [matched, ...prev]);
        }
        setLoginFailures({ count: 0, lockedUntil: 0 });
        setCurrentUserId(matched.id);
        setIsBetaUnlocked(true);
        localStorage.setItem('kk_current_user_id', matched.id);
        localStorage.setItem('kk_beta_unlocked', 'true');
        showToast(`Hoş geldiniz, ${matched.fullName}!`, matched.role === 'founder' ? '👑' : '👋');
        return { success: true, user: matched };
      }
    } catch (e) {
      console.warn('API login offline fallback', e);
    }

    // 2. Yerel kullanıcı listesinden yalnızca gerçek PBKDF2-HMAC-SHA256 doğrulaması (123456/eski demo şifreleri kapalı)
    const matched = users.find(u => u.email.toLowerCase() === emailNorm);
    if (!matched) {
      return { success: false, error: 'E-posta adresi veya şifre hatalı.' };
    }

    let isValidPass = false;
    if (matched.passwordHash && matched.passwordHash.startsWith('pbkdf2_sha256$')) {
      isValidPass = await verifyPasswordPBKDF2(password, matched.passwordHash);
    }

    if (!isValidPass) {
      setLoginFailures(prev => {
        const nextCount = prev.count + 1;
        return {
          count: nextCount,
          lockedUntil: nextCount >= 5 ? Date.now() + 60 * 1000 : 0
        };
      });
      return { success: false, error: 'E-posta adresi veya şifre hatalı.' };
    }

    setLoginFailures({ count: 0, lockedUntil: 0 });
    setCurrentUserId(matched.id);
    setIsBetaUnlocked(true);
    localStorage.setItem('kk_current_user_id', matched.id);
    localStorage.setItem('kk_beta_unlocked', 'true');
    showToast(`Hoş geldiniz, ${matched.fullName}!`, matched.role === 'founder' ? '👑' : '👋');
    return { success: true, user: matched };
  };

  // --- GÜVENLİ PAROLA DEĞİŞTİRME (PBKDF2-HMAC-SHA256) ---
  const changeUserPassword = async (currentPassword, newPassword) => {
    if (!currentUser) return { success: false, error: 'Aktif oturum bulunamadı.' };
    const strength = evaluatePasswordStrength(newPassword);
    if (!newPassword || newPassword.length < 6) {
      return { success: false, error: 'Yeni parola en az 6 karakter olmalıdır.' };
    }
    if (!strength.isAcceptable) {
      return { success: false, error: 'Parolanız en az harf ve rakam/sembol kombinasyonu içermelidir.' };
    }

    let currentValid = false;
    if (currentUser.passwordHash?.startsWith('pbkdf2_sha256$')) {
      currentValid = await verifyPasswordPBKDF2(currentPassword, currentUser.passwordHash);
    }

    if (!currentValid) {
      return { success: false, error: 'Mevcut parolanız doğrulanamadı.' };
    }

    const nextHash = await hashPasswordPBKDF2(newPassword);
    setUsers(prev => prev.map(u => (u.id === currentUser.id ? { ...u, passwordHash: nextHash } : u)));
    showToast('Parolanız PBKDF2-HMAC-SHA256 ile güvenli şekilde güncellendi.', '🔐');
    return { success: true };
  };

  // --- TEK HESAP: ÇIKIŞ YAP ---
  const logoutUser = () => {
    api.logout();
    setCurrentUserId(null);
    setIsBetaUnlocked(false);
    localStorage.removeItem('kk_current_user_id');
    localStorage.removeItem('kk_beta_unlocked');
    localStorage.removeItem('kk_beta_code');
    showToast('Oturum güvenle kapatıldı.', '🔒');
  };

  // --- KAYIT ÖNCESİ BENZERSİZLİK KONTROLÜ ---
  const checkRegistrationAvailability = ({ email, username }) => {
    const normalizedEmail = sanitizeText(email || '', 160).toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!normalizedEmail || !emailRegex.test(normalizedEmail)) {
      return { ok: false, error: 'Lütfen geçerli bir e-posta adresi girin.' };
    }
    if (users.some(u => (u.email || '').toLowerCase() === normalizedEmail)) {
      return {
        ok: false,
        error: 'Bu e-posta adresi ile kayıtlı bir hesap zaten bulunmaktadır. Lütfen Giriş Yap sekmesini kullanınız.'
      };
    }

    const normalizedUsername = sanitizeText(username || '', 30).toLowerCase().trim();
    if (!normalizedUsername || !/^[a-z0-9_.]{3,24}$/.test(normalizedUsername)) {
      return {
        ok: false,
        error: 'Kullanıcı adı 3–24 karakter olmalı ve yalnızca küçük harf, rakam, nokta (.) veya alt çizgi (_) içermelidir.'
      };
    }
    if (users.some(u => (u.username || '').toLowerCase() === normalizedUsername)) {
      return {
        ok: false,
        error: 'Bu kullanıcı adı zaten alınmış. Lütfen farklı bir kullanıcı adı seçin.'
      };
    }

    return { ok: true, normalizedEmail, normalizedUsername };
  };

  // --- KAYIT SİSTEMİ (18+ YAŞ, GÜÇLÜ PAROLA, TEMİZ PROFİL & E-POSTA DOĞRULAMA) ---
  const registerUser = async ({
    firstName,
    lastName,
    username: requestedUsername,
    age,
    email,
    password,
    favoriteGenre = 'Roman',
    readingGoal = 24,
    bio = '',
    inviteCode = '',
    avatar = '',
    emailVerified = false,
    emailVerifiedAt = null
  }) => {
    const numAge = parseInt(age, 10);

    // 1. 18 yaş kontrolü
    if (isNaN(numAge) || numAge < 18) {
      return {
        success: false,
        error: 'Platform kuralları gereği yalnızca 18 yaş ve üzeri okurlar kayıt olabilir.'
      };
    }

    // 2. Parola gücü kontrolü
    const strength = evaluatePasswordStrength(password || '');
    if (!password || password.length < 6 || !strength.isAcceptable) {
      return {
        success: false,
        error: 'Güvenlik için şifreniz en az 6 karakter olmalı ve harf + rakam/sembol içermelidir.'
      };
    }

    // 3. Kısıtlı Kapalı Beta modu açıksa davet kodu doğrula
    const codeClean = (inviteCode || '').trim().toUpperCase();
    if (betaStatus?.restrictedMode) {
      if (!codeClean) {
        return {
          success: false,
          error: 'Kapalı Beta modu aktif olduğu için geçerli bir Davet Kodu girmelisiniz.'
        };
      }
      if (getRuntimeApiBase()) {
        try {
          const verifyRes = await api.verifyBetaCode(codeClean, email.trim());
          if (!verifyRes.success) {
            return {
              success: false,
              error: verifyRes.error || 'Geçersiz veya süresi dolmuş Beta Davet Kodu.'
            };
          }
        } catch {
          return {
            success: false,
            error: 'Davet kodu doğrulanamadı.'
          };
        }
      }
    }

    // 4. Benzersiz e-posta ve kullanıcı adı kontrolü
    const cleanFirst = sanitizeText(firstName, 40);
    const cleanLast = sanitizeText(lastName, 40);
    const emailNormalized = sanitizeText(email, 160).toLowerCase();
    const existing = users.find(u => u.email.toLowerCase() === emailNormalized);
    if (existing) {
      return {
        success: false,
        error: 'Bu e-posta adresi ile kayıtlı bir hesap zaten bulunmaktadır. Lütfen Giriş Yap sekmesini kullanınız.'
      };
    }

    let finalUsername = '';
    if (requestedUsername !== undefined && requestedUsername !== null && String(requestedUsername).trim() !== '') {
      const candidate = sanitizeText(requestedUsername, 30).toLowerCase().trim();
      if (!/^[a-z0-9_.]{3,24}$/.test(candidate)) {
        return {
          success: false,
          error: 'Kullanıcı adı 3–24 karakter olmalı ve yalnızca küçük harf, rakam, nokta (.) veya alt çizgi (_) içermelidir.'
        };
      }
      finalUsername = candidate;
    } else {
      // Programatik/legacy çağrılar için deterministik slug üretimi (rastgele ek yok)
      const slugBase = `${cleanFirst}${cleanLast}`
        .toLowerCase()
        .replace(/ğ/g, 'g')
        .replace(/ü/g, 'u')
        .replace(/ş/g, 's')
        .replace(/ı/g, 'i')
        .replace(/ö/g, 'o')
        .replace(/ç/g, 'c')
        .replace(/[^a-z0-9]/g, '')
        .slice(0, 20);
      const baseCandidate = slugBase.length >= 3 ? slugBase : 'okur';
      finalUsername = baseCandidate;
      let suffix = 2;
      while (users.some(u => (u.username || '').toLowerCase() === finalUsername)) {
        finalUsername = `${baseCandidate.slice(0, 20)}${suffix}`;
        suffix += 1;
      }
    }

    if (users.some(u => (u.username || '').toLowerCase() === finalUsername)) {
      return {
        success: false,
        error: 'Bu kullanıcı adı zaten alınmış. Lütfen farklı bir kullanıcı adı seçin.'
      };
    }

    const cleanBio = sanitizeText(bio, 180);
    const cleanGenre = sanitizeText(favoriteGenre, 40) || 'Roman';
    const goalNum = Math.min(365, Math.max(1, parseInt(readingGoal, 10) || 24));

    // 5. Backend varsa sunucuya kaydet
    if (getRuntimeApiBase()) {
      try {
        const apiReg = await api.register({
          firstName: cleanFirst,
          lastName: cleanLast,
          username: finalUsername,
          age: numAge,
          email: emailNormalized,
          password,
          favoriteGenre: cleanGenre,
          readingGoal: goalNum,
          bio: cleanBio,
          inviteCode: codeClean || undefined
        });
        if (apiReg && apiReg.success === false && apiReg.error) {
          return { success: false, error: apiReg.error };
        }
      } catch (e) {
        console.warn('Backend register sync warning', e);
      }
    }

    const passwordHash = await hashPasswordPBKDF2(password);
    const fullNameClean = `${cleanFirst} ${cleanLast}`.trim();
    const safeAvatar = sanitizeSafeUrl(avatar);
    const newUserId = generateSecureId('user', 6);

    const newUser = {
      id: newUserId,
      username: finalUsername,
      firstName: cleanFirst,
      lastName: cleanLast,
      fullName: fullNameClean,
      age: numAge,
      email: emailNormalized,
      emailVerified: Boolean(emailVerified),
      emailVerifiedAt: emailVerified ? (emailVerifiedAt || new Date().toISOString()) : null,
      passwordHash,
      role: 'user',
      isStarUser: false,
      roomCredit: 0,
      status: 'active',
      avatar: safeAvatar || generateInitialsAvatar(fullNameClean, finalUsername),
      bio: cleanBio,
      motto: '',
      joinedDate: new Date().toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }),
      readingGoal: goalNum,
      streak: 0,
      totalReadingSeconds: 0,
      todayReadingSeconds: 0,
      todayGoalMinutes: 30,
      favoriteBookId: null,
      favoriteGenre: cleanGenre,
      profileTheme: 'dark',
      privacySettings: {
        isPublic: true,
        showReadingTime: true,
        showBooks: true,
        showActivityStatus: true
      },
      weeklyStreak: [],
      friends: [],
      followers: [],
      following: []
    };

    const welcomeNotif = {
      id: generateSecureId('notif', 6),
      userId: newUserId,
      type: 'welcome',
      title: 'Kenar’a Hoş Geldiniz',
      message: `Hoş geldiniz ${cleanFirst}! Profiliniz tamamen boş ve size özel oluşturuldu. İlk kitabınızı Keşfet’ten seçip okuma serinizi başlatabilirsiniz.`,
      text: `Hoş geldiniz ${cleanFirst}! Profiliniz tamamen boş ve size özel oluşturuldu. İlk kitabınızı Keşfet’ten seçip okuma serinizi başlatabilirsiniz.`,
      time: 'Az önce',
      read: false
    };

    setUsers(prev => [newUser, ...prev]);
    setNotifications(prev => [welcomeNotif, ...prev]);
    setCurrentUserId(newUser.id);
    setIsBetaUnlocked(true);
    localStorage.setItem('kk_current_user_id', newUser.id);
    localStorage.setItem('kk_beta_unlocked', 'true');
    if (codeClean) localStorage.setItem('kk_beta_code', codeClean);
    setIsRegisterOpen(false);
    showToast(`🎉 Hoş geldiniz, ${newUser.fullName}! Hesabınız oluşturuldu.`, '✨');
    return { success: true, user: newUser };
  };

  // --- ARKADAŞLIK SİSTEMİ ---
  const sendFriendRequest = (targetUserId) => {
    if (targetUserId === currentUserId) return;
    if ((currentUser.friends || []).includes(targetUserId)) {
      showToast('Zaten arkadaşsınız.', 'ℹ️');
      return;
    }

    const existingReq = friendRequests.find(
      r => r.fromUserId === currentUserId && r.toUserId === targetUserId && r.status === 'pending'
    );
    if (existingReq) {
      showToast('Arkadaşlık isteği zaten gönderilmiş.', 'ℹ️');
      return;
    }

    const newReq = {
      id: `freq-${Date.now()}`,
      fromUserId: currentUserId,
      toUserId: targetUserId,
      status: 'pending',
      date: new Date().toLocaleDateString('tr-TR')
    };

    const target = users.find(u => u.id === targetUserId);
    const newNotif = {
      id: `notif-${Date.now()}`,
      userId: targetUserId,
      type: 'friend_request',
      title: 'Yeni Arkadaşlık İsteği',
      message: `${currentUser?.fullName || 'Bir okur'} size arkadaşlık isteği gönderdi.`,
      fromUserId: currentUserId,
      time: 'Az önce',
      read: false
    };

    setFriendRequests(prev => [newReq, ...prev]);
    setNotifications(prev => [newNotif, ...prev]);
    showToast(`${target?.fullName || 'Okura'} arkadaşlık isteği iletildi.`, '✉️');
  };

  const acceptFriendRequest = (requestId) => {
    const req = friendRequests.find(r => r.id === requestId);
    if (!req) return;

    setFriendRequests(prev => prev.map(r => r.id === requestId ? { ...r, status: 'accepted' } : r));

    setUsers(prev => prev.map(u => {
      if (u.id === req.toUserId) {
        const friends = u.friends || [];
        return { ...u, friends: friends.includes(req.fromUserId) ? friends : [...friends, req.fromUserId] };
      }
      if (u.id === req.fromUserId) {
        const friends = u.friends || [];
        return { ...u, friends: friends.includes(req.toUserId) ? friends : [...friends, req.toUserId] };
      }
      return u;
    }));

    const sender = users.find(u => u.id === req.fromUserId);
    const acceptNotif = {
      id: `notif-${Date.now()}`,
      userId: req.fromUserId,
      type: 'friend_accept',
      title: 'Arkadaşlık İsteği Kabul Edildi',
      message: `${currentUser?.fullName || 'Bir okur'} arkadaşlık isteğinizi kabul etti! Artık arkadaşsınız.`,
      fromUserId: currentUserId,
      time: 'Az önce',
      read: false
    };
    setNotifications(prev => [acceptNotif, ...prev]);

    showToast(`${sender?.fullName || 'Okur'} ile artık arkadaşsınız!`, '🤝');
  };

  const rejectFriendRequest = (requestId) => {
    setFriendRequests(prev => prev.map(r => r.id === requestId ? { ...r, status: 'rejected' } : r));
    showToast('Arkadaşlık isteği reddedildi.', '✕');
  };

  const removeFriend = (friendUserId) => {
    setUsers(prev => prev.map(u => {
      if (u.id === currentUserId) {
        return { ...u, friends: (u.friends || []).filter(id => id !== friendUserId) };
      }
      if (u.id === friendUserId) {
        return { ...u, friends: (u.friends || []).filter(id => id !== currentUserId) };
      }
      return u;
    }));
    showToast('Arkadaşlıktan çıkarıldı.', 'ℹ️');
  };

  // --- TAKİP ET / BIRAK SİSTEMİ ---
  const followUser = (targetUserId) => {
    if (!currentUser || targetUserId === currentUserId) return;
    const targetUser = users.find(u => u.id === targetUserId);
    if (!targetUser) return;

    const myFollowing = currentUser.following || [];
    const isCurrentlyFollowing = myFollowing.includes(targetUserId);

    setUsers(prev => prev.map(u => {
      if (u.id === currentUserId) {
        const following = u.following || [];
        const nextFollowing = isCurrentlyFollowing 
          ? following.filter(id => id !== targetUserId)
          : [...following, targetUserId];
        return { ...u, following: nextFollowing };
      }
      if (u.id === targetUserId) {
        const followers = u.followers || [];
        const nextFollowers = isCurrentlyFollowing
          ? followers.filter(id => id !== currentUserId)
          : [...followers, currentUserId];
        return { ...u, followers: nextFollowers };
      }
      return u;
    }));

    if (isCurrentlyFollowing) {
      showToast(`${targetUser.fullName} takipten çıkarıldı.`, 'ℹ️');
    } else {
      const followNotif = {
        id: `notif-${Date.now()}`,
        userId: targetUserId,
        type: 'follow',
        title: 'Yeni Takipçi',
        message: `${currentUser?.fullName || 'Bir okur'} sizi takip etmeye başladı.`,
        fromUserId: currentUserId,
        time: 'Az önce',
        read: false
      };
      setNotifications(prev => [followNotif, ...prev]);
      showToast(`${targetUser.fullName} takip ediliyor!`, '👥');
    }
  };

  // --- PROFİL GÜNCELLEME SİSTEMİ ---
  const updateProfile = (updatedData) => {
    if (!currentUser) return;
    const safeUpdates = {
      ...updatedData,
      fullName: updatedData.fullName ? sanitizeText(updatedData.fullName, 80) : undefined,
      bio: updatedData.bio !== undefined ? sanitizeText(updatedData.bio, 300) : undefined,
      motto: updatedData.motto !== undefined ? sanitizeText(updatedData.motto, 180) : undefined,
      avatar: updatedData.avatar ? sanitizeSafeUrl(updatedData.avatar) || currentUser.avatar : undefined
    };
    Object.keys(safeUpdates).forEach(k => safeUpdates[k] === undefined && delete safeUpdates[k]);

    setUsers(prev => {
      const updatedList = prev.map(u => {
        if (u.id === currentUserId) {
          return {
            ...u,
            ...safeUpdates,
            readingGoal: updatedData.readingGoal !== undefined 
              ? (parseInt(updatedData.readingGoal, 10) || u.readingGoal) 
              : u.readingGoal,
            id: u.id,
            role: u.role,
            email: safeUpdates.email || u.email
          };
        }
        return u;
      });
      localStorage.setItem('kk_users', JSON.stringify(updatedList));
      return updatedList;
    });

    if (currentUser?.role === 'founder') {
      api.updateFounderProfile(safeUpdates).catch(() => {});
    }

    setIsEditProfileOpen(false);
    showToast('Profil bilgileriniz güvenle güncellendi.', '✓');
  };

  // --- GİZLİLİK AYARLARI SİSTEMİ ---
  const updatePrivacySettings = (newSettings) => {
    if (!currentUser) return;
    setUsers(prev => prev.map(u => {
      if (u.id === currentUserId) {
        return {
          ...u,
          privacySettings: {
            ...(u.privacySettings || {}),
            ...newSettings
          }
        };
      }
      return u;
    }));
    setIsPrivacyOpen(false);
    showToast('Gizlilik tercihleriniz kaydedildi.', '🛡️');
  };

  // --- YILDIZLI KULLANICI & AYLIK DEĞERLENDİRME ALGORİTMASI ---
  const evaluateMonthlyStarStatus = (userId, targetMonth = '2026-08') => {
    const user = users.find(u => u.id === userId);
    if (!user) return false;

    // Kullanıcının mevcut istatistikleri
    const userSessions = readingSessions.filter(s => s.userId === userId);
    const totalMinutes = Math.round(userSessions.reduce((acc, s) => acc + s.durationSeconds, 0) / 60) + Math.round((user.totalReadingSeconds || 0) / 60);
    const readBooksCount = userBooks.filter(ub => ub.userId === userId && ub.status === 'read').length;
    const consistencyDays = (user.weeklyStreak || []).filter(d => d.completed).length * 4;

    // Kriterler: En az 900 dakika (15 saat) okuma ve en az 2 kitap tamamlama
    const qualifies = totalMinutes >= 900 && readBooksCount >= 2;

    const existingRecord = monthlyUserStats.find(m => m.userId === userId && m.month === targetMonth);
    if (existingRecord && existingRecord.roomCreditAwarded) {
      return false; // Aynı ay için mükerrer hak verilmez
    }

    const newStatsRecord = {
      id: `mus-${Date.now()}`,
      userId,
      month: targetMonth,
      readingMinutes: totalMinutes,
      booksCompleted: readBooksCount,
      consistencyDays,
      qualified: qualifies,
      roomCreditAwarded: qualifies
    };

    setMonthlyUserStats(prev => [newStatsRecord, ...prev.filter(m => !(m.userId === userId && m.month === targetMonth))]);

    if (qualifies) {
      setUsers(prev => prev.map(u => {
        if (u.id === userId) {
          return {
            ...u,
            isStarUser: true,
            roomCredit: (u.roomCredit || 0) + 1
          };
        }
        return u;
      }));
      showToast(`Tebrikler! ${user.fullName} Yıldızlı Kullanıcı (★) oldu ve +1 Oda Açma Hakkı kazandı!`, '★');
      return true;
    }
    return false;
  };

  // --- ODA OLUŞTURMA & YÖNETİMİ ---
  const createRoom = ({ name, description, icon = '📖', rules = '' }) => {
    const hasAdminPrivilege = isAdminUser();
    const roomCredit = currentUser.roomCredit || 0;

    if (!hasAdminPrivilege && roomCredit < 1) {
      showToast('Oda açma hakkınız bulunmamaktadır. Yıldızlı Kullanıcı olarak hak kazanabilirsiniz.', '⚠️');
      return { success: false, error: 'Oda açabilmek için aylık okuma hedeflerini tamamlayarak Yıldızlı Kullanıcı (★) olmalısınız.' };
    }

    // Normal kullanıcıdan kredi düşülür, admin/founder'dan düşülmez
    if (!hasAdminPrivilege) {
      setUsers(prev => prev.map(u => u.id === currentUserId ? { ...u, roomCredit: Math.max(0, (u.roomCredit || 1) - 1) } : u));
    }

    const newRoom = {
      id: `room-${Date.now()}`,
      name: name.trim(),
      description: description.trim(),
      icon,
      rules: rules.trim() || 'Sakin ve saygılı okuma tartışmaları.',
      adminId: currentUserId,
      members: [currentUserId],
      isPrivate: false
    };

    setRooms(prev => [newRoom, ...prev]);
    showToast(`"${newRoom.name}" odası oluşturuldu.`, '🏛️');
    setIsCreateRoomOpen(false);
    return { success: true };
  };

  const closeRoom = (roomId) => {
    const targetRoom = rooms.find(r => r.id === roomId);
    if (!targetRoom) return;
    if (currentUser.id !== targetRoom.adminId && !isAdminUser()) {
      showToast('Bu odayı kapatma yetkiniz yok.', '✕');
      return;
    }

    setRooms(prev => prev.filter(r => r.id !== roomId));
    addAdminLog('close_room', null, `"${targetRoom.name}" odası kapatıldı.`);
    showToast(`"${targetRoom.name}" odası kapatıldı.`, 'ℹ️');
  };

  const unlockRoom = (roomId) => {
    const targetRoom = rooms.find(r => r.id === roomId);
    if (!targetRoom) return;
    if (!isAdminUser()) {
      showToast('Bu odayı açma yetkiniz yok.', '✕');
      return;
    }
    setRooms(prev => {
      const updated = prev.map(r => r.id === roomId ? { ...r, isLocked: false, countdownDays: 0 } : r);
      localStorage.setItem('kk_rooms', JSON.stringify(updated));
      return updated;
    });
    addAdminLog('unlock_room', null, `"${targetRoom.name}" kilitli kulüp odası erken erişime açıldı.`);
    showToast(`"${targetRoom.name}" odası tartışmaya açıldı! 🔓`, '🎉');
  };

  // --- GÖRSEL VE GÖNDERİ MODERASYON FİLTRESİ (Telif & Sayfa Taraması Kontrolü) ---
  const moderateAndCreatePost = ({
    content,
    bookId = null,
    pageProgress = null,
    rating = null,
    isSpoiler = false,
    spoilerText = '',
    imageUrl = null,
    mediaType = 'quote_poster',
    quoteSnippet = '',
    hashtags = [],
    locationTag = '',
    aiTakeaway = ''
  }) => {
    // Görsel telif ve tam sayfa tarama kontrolü simülasyonu
    if (imageUrl) {
      const lowerText = (content + ' ' + imageUrl).toLowerCase();
      const forbiddenPatterns = ['tam_sayfa', 'full_page_scan', 'sayfa_tarama', 'telifli_kitap', 'korsan', 'pdf_scan'];
      const isInfringing = forbiddenPatterns.some(p => lowerText.includes(p));

      if (isInfringing) {
        const log = {
          id: `mod-${Date.now()}`,
          userId: currentUserId,
          userName: currentUser.fullName,
          postContent: content,
          imageUrl,
          reason: 'Telif ihlali riski: Kitap sayfalarının tam taranması veya yetkisiz içerik şüphesi.',
          status: 'blocked',
          timestamp: new Date().toLocaleString('tr-TR'),
          adminReviewed: false
        };
        setModerationLogs(prev => [log, ...prev]);
        showToast('Bu görsel topluluk ve telif kurallarımıza uygun olmadığı için paylaşım kaldırıldı.', '⚠️');
        return { success: false, error: 'Bu görsel topluluk ve telif kurallarımıza uygun olmadığı için paylaşım kaldırıldı.' };
      }
    }

    const isAuthor = currentUser?.role === 'author';
    const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'founder';

    const cleanContent = sanitizeText(content, 2000);
    const cleanQuote = sanitizeText(quoteSnippet, 500);
    const cleanSpoiler = sanitizeText(spoilerText, 800);
    const cleanLocation = sanitizeText(locationTag, 80);
    const safeImageUrl = sanitizeSafeUrl(imageUrl);
    const safeTags = Array.isArray(hashtags)
      ? hashtags.slice(0, 8).map(t => sanitizeText(t, 36)).filter(Boolean)
      : [];

    // Gönderiyi oluştur (Yeni gönderiler en üste gelir)
    const newPost = {
      id: generateSecureId('post', 6),
      userId: currentUserId,
      content: cleanContent,
      bookId,
      pageProgress,
      rating,
      isSpoiler,
      spoilerText: cleanSpoiler,
      imageUrl: safeImageUrl || null,
      mediaType: mediaType || (safeImageUrl ? 'photo_book' : 'quote_poster'),
      quoteSnippet: cleanQuote,
      hashtags: safeTags,
      locationTag: cleanLocation,
      aiTakeaway: sanitizeText(aiTakeaway, 600),
      timestamp: 'Az önce',
      isAnnouncement: isAdmin && !bookId && !safeImageUrl && !cleanQuote,
      isAdminNotice: false,
      likes: [],
      comments: []
    };

    setPosts(prev => [newPost, ...prev]);
    showToast(isAuthor ? 'Yazar gönderiniz akışta paylaşıldı! ✍️' : 'Gönderiniz akışta paylaşıldı!', '✨');
    setIsCreatePostOpen(false);
    return { success: true, post: newPost };
  };

  // --- HİKAYE & KAYDETME AKSİYONLARI ---
  const addStory = ({ bookId = null, title = '', subtitle = '', quote = '', backdrop = '', gradient = '' }) => {
    if (!currentUser) return;
    const newSlide = {
      id: generateSecureId('st-slide', 5),
      type: 'quote',
      bookId,
      title: sanitizeText(title, 80) || 'Okuma Hikayesi',
      subtitle: sanitizeText(subtitle, 100) || `${currentUser.fullName} okuyor`,
      quote: sanitizeText(quote, 400) || '“İyi bir kitap, günün en güzel molasıdır.”',
      backdrop: sanitizeSafeUrl(backdrop) || 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=900&q=80',
      gradient: gradient || 'linear-gradient(155deg, #4f46e5 0%, #ec4899 100%)',
      badge: '📖 Hikaye',
      timestamp: 'Az önce'
    };

    setStories(prev => {
      const existing = prev.find(s => s.userId === currentUser.id);
      if (existing) {
        return prev.map(s =>
          s.userId === currentUser.id
            ? { ...s, viewed: false, slides: [...s.slides, newSlide] }
            : s
        );
      }
      const newStory = {
        id: `story-${currentUser.id}-${Date.now()}`,
        userId: currentUser.id,
        label: 'Sen',
        ringType: 'instagram',
        viewed: false,
        slides: [newSlide]
      };
      return [newStory, ...prev];
    });
    showToast('Hikayen paylaşıldı!', '📸');
  };

  const markStoryViewed = (storyId) => {
    setStories(prev => prev.map(s => (s.id === storyId ? { ...s, viewed: true } : s)));
  };

  const voteStoryPoll = (storyId, slideId, optionIndex) => {
    setStories(prev =>
      prev.map(s => {
        if (s.id !== storyId) return s;
        return {
          ...s,
          slides: s.slides.map(sl => {
            if (sl.id !== slideId || !sl.pollOptions) return sl;
            return {
              ...sl,
              userVotedIndex: optionIndex,
              pollOptions: sl.pollOptions.map((opt, idx) =>
                idx === optionIndex ? { ...opt, votes: (opt.votes || 0) + 1 } : opt
              )
            };
          })
        };
      })
    );
    showToast('Anket oyun kaydedildi!', '📊');
  };

  const toggleSavePost = (postId) => {
    if (!currentUserId) return;
    setSavedPostsByUser(prev => {
      const currentList = prev[currentUserId] || [];
      const exists = currentList.includes(postId);
      const nextList = exists ? currentList.filter(id => id !== postId) : [postId, ...currentList];
      showToast(exists ? 'Gönderi kaydedilenlerden çıkarıldı.' : 'Gönderi koleksiyonuna kaydedildi!', exists ? '🗑️' : '🔖');
      return { ...prev, [currentUserId]: nextList };
    });
  };

  const isPostSaved = (postId) => savedPostIds.includes(postId);

  const createPost = (data) => {
    return moderateAndCreatePost(data);
  };

  const reviewModerationLog = (logId, action) => {
    setModerationLogs(prev => prev.map(log => {
      if (log.id === logId) {
        return {
          ...log,
          adminReviewed: true,
          status: action === 'restore' ? 'restored' : 'confirmed_blocked'
        };
      }
      return log;
    }));
    showToast(action === 'restore' ? 'İçerik onaylandı ve geri yüklendi.' : 'Engelleme teyit edildi.', '🛡️');
  };

  // Kullanıcı hesap durumunu değiştirme (Admin/Founder)
  const toggleUserStatus = (userId) => {
    const auth = requireAdmin();
    if (!auth.authorized) return;

    const target = users.find(u => u.id === userId);
    if (!target) return;

    // Founder koruma: Admin, founder hesabını askıya alamaz
    if (target.role === 'founder' && !isFounder()) {
      showToast('Kurucu hesabı üzerinde işlem yapma yetkiniz yok.', '🚫');
      return;
    }

    setUsers(prev => prev.map(u => {
      if (u.id === userId) {
        const nextStatus = u.status === 'suspended' ? 'active' : 'suspended';
        showToast(`${u.fullName} hesabı ${nextStatus === 'suspended' ? 'askıya alındı' : 'aktifleştirildi'}.`, '🛡️');
        return { ...u, status: nextStatus };
      }
      return u;
    }));
    addAdminLog('toggle_user_status', userId, `${target.fullName} hesabı ${target.status === 'suspended' ? 'aktifleştirildi' : 'askıya alındı'}.`);
  };

  // Sosyal Beğeni / Yorum
  const toggleLikePost = (postId) => {
    setPosts(prev => prev.map(p => {
      if (p.id === postId) {
        const isLiked = p.likes.includes(currentUserId);
        const newLikes = isLiked
          ? p.likes.filter(id => id !== currentUserId)
          : [...p.likes, currentUserId];
        return { ...p, likes: newLikes };
      }
      return p;
    }));
  };

  const addComment = (postId, text) => {
    const clean = sanitizeText(text, 600);
    if (!clean) return;
    const newComment = {
      id: generateSecureId('c', 5),
      userId: currentUserId,
      text: clean,
      timestamp: 'Az önce'
    };

    setPosts(prev => prev.map(p => {
      if (p.id === postId) {
        return { ...p, comments: [...p.comments, newComment] };
      }
      return p;
    }));
    showToast('Yorum eklendi.', '💬');
  };

  // --- KRONOMETRE AKSİYONLARI ---
  const startTimer = (bookId) => {
    const book = books.find(b => b.id === bookId) || books[0];
    const existingUB = userBooks.find(ub => ub.bookId === book.id && ub.userId === currentUserId);
    if (!existingUB) {
      updateBookStatus(book.id, 'reading');
    }

    const currentBookPage = existingUB?.currentPage || 0;
    const now = Date.now();

    setTimerEngine({
      bookId: book.id,
      isRunning: true,
      seconds: timerEngine.bookId === book.id ? timerEngine.seconds : 0,
      startPage: currentBookPage,
      sessionStartTime: now,
      pausedDuration: 0,
      lastPausedAt: null,
      lastTick: now
    });

    setIsTimerModalOpen(true);
    showToast(`"${book.title}" için okuma süresi ölçülüyor.`, '⏱️');
  };

  const pauseTimer = () => {
    setTimerEngine(prev => ({
      ...prev,
      isRunning: false,
      lastPausedAt: Date.now(),
      lastTick: Date.now()
    }));
  };

  const resumeTimer = () => {
    setTimerEngine(prev => {
      const additionalPaused = prev.lastPausedAt ? Date.now() - prev.lastPausedAt : 0;
      return {
        ...prev,
        isRunning: true,
        pausedDuration: (prev.pausedDuration || 0) + additionalPaused,
        lastPausedAt: null,
        lastTick: Date.now()
      };
    });
  };

  const finishTimer = (endPageInput = null, sessionNotes = '') => {
    const { bookId, seconds, startPage, sessionStartTime } = timerEngine;
    if (!bookId || seconds <= 0) {
      setTimerEngine({ bookId: null, isRunning: false, seconds: 0, startPage: 0, sessionStartTime: null, pausedDuration: 0, lastPausedAt: null, lastTick: null });
      localStorage.removeItem('kk_timer_engine');
      setIsTimerModalOpen(false);
      return;
    }

    const book = books.find(b => b.id === bookId);
    const existingUB = userBooks.find(ub => ub.bookId === bookId && ub.userId === currentUserId);
    const prevPage = startPage || existingUB?.currentPage || 0;
    const finalPage = endPageInput !== null ? Math.min(book?.pages || 999, Math.max(0, parseInt(endPageInput, 10) || prevPage)) : prevPage;
    const pagesRead = Math.max(0, finalPage - prevPage);

    const nowObj = new Date();
    const endTimeStr = `${nowObj.getHours().toString().padStart(2, '0')}:${nowObj.getMinutes().toString().padStart(2, '0')}`;
    const startObj = sessionStartTime ? new Date(sessionStartTime) : new Date(Date.now() - seconds * 1000);
    const startTimeStr = `${startObj.getHours().toString().padStart(2, '0')}:${startObj.getMinutes().toString().padStart(2, '0')}`;
    const todayDateStr = nowObj.toISOString().split('T')[0];

    // 1. ReadingSession kaydı
    const newSession = {
      id: `rs-${Date.now()}`,
      userId: currentUserId,
      bookId,
      date: todayDateStr,
      startTime: startTimeStr,
      endTime: endTimeStr,
      durationSeconds: seconds,
      startPage: prevPage,
      endPage: finalPage,
      pagesRead,
      notes: sessionNotes
    };

    setReadingSessions(prev => [newSession, ...prev]);

    // 2. Kullanıcı istatistik güncellemesi
    setUsers(prev => prev.map(u => {
      if (u.id === currentUserId) {
        const newTotalSeconds = (u.totalReadingSeconds || 0) + seconds;
        const newTodaySeconds = (u.todayReadingSeconds || 0) + seconds;
        return {
          ...u,
          totalReadingSeconds: newTotalSeconds,
          todayReadingSeconds: newTodaySeconds
        };
      }
      return u;
    }));

    // 3. Kullanıcı Kitabı güncellemesi
    setUserBooks(prev => prev.map(ub => {
      if (ub.bookId === bookId && ub.userId === currentUserId) {
        return {
          ...ub,
          totalReadingSeconds: (ub.totalReadingSeconds || 0) + seconds,
          currentPage: finalPage,
          status: (finalPage >= (book?.pages || 999)) ? 'read' : 'reading'
        };
      }
      return ub;
    }));

    // Backend API'ye otomatik eşzamanla (Çapraz platform senkronizasyonu)
    api.saveSession({
      bookId,
      durationSeconds: seconds,
      startPage: prevPage,
      endPage: finalPage,
      notes: sessionNotes
    }, currentUserId);

    setCompletedSession({
      book,
      seconds,
      previousPage: prevPage,
      newPage: finalPage,
      pagesRead
    });

    setTimerEngine({
      bookId: null,
      isRunning: false,
      seconds: 0,
      startPage: 0,
      sessionStartTime: null,
      pausedDuration: 0,
      lastPausedAt: null,
      lastTick: null
    });
    localStorage.removeItem('kk_timer_engine');
    setIsTimerModalOpen(false);
  };

  // Kitaplık Durum Değiştirme
  const updateBookStatus = (bookId, status) => {
    const book = books.find(b => b.id === bookId);
    const today = new Date().toISOString().split('T')[0];

    setUserBooks(prev => {
      const existing = prev.find(ub => ub.bookId === bookId && ub.userId === currentUserId);
      if (existing) {
        return prev.map(ub => {
          if (ub.id === existing.id) {
            return {
              ...ub,
              status,
              currentPage: status === 'read' ? (book?.pages || ub.currentPage) : (status === 'to_read' ? 0 : ub.currentPage),
              finishDate: status === 'read' ? today : null,
              startDate: status === 'reading' && !ub.startDate ? today : ub.startDate
            };
          }
          return ub;
        });
      } else {
        return [...prev, {
          id: `ub-${Date.now()}`,
          userId: currentUserId,
          bookId,
          status,
          currentPage: status === 'read' ? (book?.pages || 0) : 0,
          totalReadingSeconds: 0,
          startDate: status === 'reading' ? today : null,
          finishDate: status === 'read' ? today : null,
          userRating: null,
          notes: ''
        }];
      }
    });

    const statusLabels = { reading: 'Okunuyor', read: 'Okundu', to_read: 'Okunacak' };
    showToast(`"${book?.title}" ${statusLabels[status]} listesine alındı.`, '📚');
  };

  // --- İSTEK SEPETİ (WİSHLİST) FONKSİYONLARI (Doküman Paragraf 9) ---
  const addToWishlist = (bookId) => {
    const book = books.find(b => b.id === bookId);
    if (!book) return;
    const existing = userBooks.find(ub => ub.bookId === bookId && ub.userId === currentUserId);
    if (existing && existing.status === 'to_read') {
      showToast(`"${book.title}" zaten istek sepetinizde.`, 'ℹ️');
      return;
    }
    updateBookStatus(bookId, 'to_read');
    showToast(`"${book.title}" istek sepetinize eklendi! ✨`, '🛒');
  };

  const removeFromWishlist = (bookId) => {
    setUserBooks(prev => {
      const updated = prev.filter(ub => !(ub.userId === currentUserId && ub.bookId === bookId && ub.status === 'to_read'));
      localStorage.setItem('kk_user_books', JSON.stringify(updated));
      return updated;
    });
    showToast('Kitap istek sepetinden çıkarıldı.', '🗑️');
  };

  const removeUserBook = (bookId) => {
    setUserBooks(prev => {
      const updated = prev.filter(ub => !(ub.userId === currentUserId && ub.bookId === bookId));
      localStorage.setItem('kk_user_books', JSON.stringify(updated));
      return updated;
    });
    showToast('Kitap listenizden silindi.', '🗑️');
  };

  const isInWishlist = (bookId) => {
    return userBooks.some(ub => ub.userId === currentUserId && ub.bookId === bookId && ub.status === 'to_read');
  };

  // --- AYLIK KİTAP KULÜBÜ BAŞLATMA (Doküman Paragraf 23) ---
  const launchMonthlyBookClub = ({ bookId, description, unlockDays = 30 }) => {
    const book = books.find(b => b.id === bookId);
    if (!book) return;

    const unlockDate = new Date();
    unlockDate.setDate(unlockDate.getDate() + unlockDays);
    const unlockDateStr = unlockDate.toISOString().split('T')[0];

    const newRoom = {
      id: `room-monthly-${Date.now()}`,
      name: `Aylık Kitap Kulübü: ${book.title}`,
      description: description || `Admin tarafından seçilen bu ayın kulüp kitabı: ${book.title}. 1 ay boyunca okuyoruz, ay sonunda erişime açılacak ve derinlemesine tartışacağız.`,
      icon: '🌟',
      adminId: currentUserId,
      members: [currentUserId],
      isPrivate: false,
      isMonthlyClub: true,
      isLocked: true,
      countdownDays: unlockDays,
      unlockDate: unlockDateStr,
      bookId: book.id,
      isPopular: true,
      rules: 'Kulüp okuması süresince oda kilitlidir; ay sonunda tüm üyelerin katılımına açılacaktır.'
    };

    setRooms(prev => {
      const updated = [newRoom, ...prev];
      localStorage.setItem('kk_rooms', JSON.stringify(updated));
      return updated;
    });

    const newNotif = {
      id: `notif-monthly-${Date.now()}`,
      userId: currentUserId,
      isGlobal: true,
      actorId: currentUserId,
      type: 'monthly_book_club',
      bookId: book.id,
      text: `Yönetici yeni ayın kulüp kitabını seçti: "${book.title}" (${book.author}). Tartışma odası 1 ay sonra açılacaktır. Hemen istek sepetinize ekleyin!`,
      time: 'Az önce',
      read: false
    };

    setNotifications(prev => {
      const updated = [newNotif, ...prev];
      localStorage.setItem('kk_notifications', JSON.stringify(updated));
      return updated;
    });

    showToast(`"${book.title}" ayı için kulüp odası kilitli olarak açıldı ve bildirim iletildi! 🌟`, '📢');
  };

  // --- AYLIK OKUMA HEDEFİ TAKVİMİ (Doküman Paragraf 25) ---
  const logCalendarReading = ({ date, bookId, pagesRead, note = '', customBookTitle = '' }) => {
    if (!currentUserId) return;
    setReadingCalendarLogs(prev => {
      const filtered = prev.filter(item => !(item.date === date && (item.userId || 'user-1') === currentUserId));
      const updated = [
        ...filtered,
        { userId: currentUserId, date, bookId, customBookTitle, pagesRead: Number(pagesRead) || 0, note }
      ];
      localStorage.setItem('kk_calendar_logs', JSON.stringify(updated));
      return updated;
    });
    showToast('Okuma günlüğü takviminize işlendi! 📅', '✨');
  };

  const deleteCalendarReading = (dateStr) => {
    if (!currentUserId) return;
    setReadingCalendarLogs(prev => {
      const updated = prev.filter(item => !(item.date === dateStr && (item.userId || 'user-1') === currentUserId));
      localStorage.setItem('kk_calendar_logs', JSON.stringify(updated));
      return updated;
    });
    showToast('Okuma kaydı takvimden silindi.', '🗑️');
  };

  // --- KİTAP KAPAĞI EŞLEŞTİRİCİ (Rastgele stok kapak yok) ---
  const aiSearchBookCover = (bookId) => {
    const book = books.find(b => b.id === bookId);
    if (!book) return;
    const realCover = getRealBookCover(book.title) || null;
    setBooks(prev => {
      const updated = prev.map(b => b.id === bookId ? { ...b, cover: realCover } : b);
      localStorage.setItem('kk_books', JSON.stringify(updated));
      return updated;
    });
    showToast(
      realCover
        ? `"${book.title}" için doğrulanmış kitap kapağı eşleştirildi.`
        : `"${book.title}" için doğrulanmış kapak bulunamadı; tipografik kitap kapağı kullanılıyor.`,
      realCover ? '🖼️' : '📘'
    );
  };

  const getUserBook = (bookId, userId = currentUserId) => {
    return userBooks.find(ub => ub.bookId === bookId && ub.userId === userId) || null;
  };

  const updatePageProgress = (bookId, newPage, shouldShare = false) => {
    const book = books.find(b => b.id === bookId);
    if (!book) return;

    const clampedPage = Math.min(Math.max(0, parseInt(newPage, 10) || 0), book.pages);
    const isCompleted = clampedPage >= book.pages;

    setUserBooks(prev => prev.map(ub => {
      if (ub.bookId === bookId && ub.userId === currentUserId) {
        return {
          ...ub,
          currentPage: clampedPage,
          status: isCompleted ? 'read' : 'reading',
          finishDate: isCompleted ? new Date().toLocaleDateString('tr-TR') : ub.finishDate
        };
      }
      return ub;
    }));

    if (shouldShare) {
      const postContent = isCompleted
        ? `"${book.title}" (${book.author}) kitabını tamamladım! 📖🎉`
        : `"${book.title}" kitabında ${clampedPage}. sayfaya ulaştım. (Toplam ${book.pages} sf.)`;
      moderateAndCreatePost({
        bookId: book.id,
        content: postContent,
        page: clampedPage
      });
    }

    showToast(`Sayfa güncellendi: ${clampedPage} / ${book.pages}`, '📖');
    setUpdatingProgressBook(null);

    // Ortak veritabanına arka planda yaz (iOS & Android anında görsün)
    const targetUB = userBooks.find(ub => ub.bookId === bookId && ub.userId === currentUserId);
    if (targetUB) {
      api.updateProgress(targetUB.id, clampedPage, isCompleted ? 'completed' : 'reading', currentUserId);
    }
  };

  // --- BETA FEEDBACK VE TESTÇİ YÖNETİM METODLARI ---
  const submitBetaFeedback = async (feedbackData) => {
    const res = await api.sendBetaFeedback(feedbackData, currentUserId);
    if (res && res.feedback) {
      setBetaFeedbacks(prev => [res.feedback, ...prev]);
    }
    return res;
  };

  const refreshBetaFeedbacks = async () => {
    const list = await api.getBetaFeedbacks(currentUserId);
    if (Array.isArray(list)) setBetaFeedbacks(list);
    return list;
  };

  const updateFeedbackStatus = async (id, status) => {
    const res = await api.updateFeedbackStatus(id, status, currentUserId);
    if (res && res.feedback) {
      setBetaFeedbacks(prev => prev.map(f => f.id === id ? res.feedback : f));
      showToast('Geri bildirim durumu güncellendi.', '✓');
    }
    return res;
  };

  const refreshBetaTesters = async () => {
    const data = await api.getBetaTesters(currentUserId);
    if (data) setBetaTestersData(data);
    return data;
  };

  const addBetaTesterOrCode = async (testerData) => {
    const res = await api.addBetaTesterOrCode(testerData, currentUserId);
    if (res) {
      await refreshBetaTesters();
      showToast(testerData.generateCode ? `Yeni davet kodu üretildi: ${res.inviteCode}` : 'Beta testçisi tanımlandı.', '🎟️');
    }
    return res;
  };

  const toggleRestrictedMode = async () => {
    const nextMode = !betaStatus.restrictedMode;
    const res = await api.updateBetaSettings({ restrictedMode: nextMode }, currentUserId);
    if (res && res.settings) {
      setBetaStatus(res.settings);
      showToast(nextMode ? 'Kapalı Beta Modu Aktif (Özel İzinli)' : 'Genel Erişim Açıldı (Kısıtlama Kapalı)', '🔒');
    } else {
      setBetaStatus(prev => ({ ...prev, restrictedMode: nextMode }));
      showToast(nextMode ? 'Kapalı Beta Modu Aktif (Yerel)' : 'Genel Erişim Açık (Yerel)', '🔒');
    }
  };

  // Oda İçi Mesajlaşma (XSS Korumalı & E2EE Şifreli Mesaj Destekli)
  const sendRoomMessage = (roomId, { text, isSpoiler = false, spoilerText = '', isEncrypted = false }) => {
    if (!text.trim() && !spoilerText.trim()) return;
    const now = new Date();
    const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

    const newMsg = {
      id: generateSecureId('msg', 5),
      roomId,
      userId: currentUserId,
      text: isEncrypted ? text.trim() : sanitizeText(text, 1500),
      isSpoiler,
      isEncrypted: Boolean(isEncrypted),
      spoilerText: sanitizeText(spoilerText, 600),
      timestamp: timeStr
    };

    setMessages(prev => [...prev, newMsg]);

    // Odaya otomatik üye yap (henüz üye değilse)
    setRooms(prev => prev.map(r => {
      if (r.id === roomId && !r.members.includes(currentUserId)) {
        return { ...r, members: [...r.members, currentUserId] };
      }
      return r;
    }));
  };

  const joinRoom = (roomId) => {
    setRooms(prev => prev.map(r => {
      if (r.id === roomId) {
        const isMember = r.members.includes(currentUserId);
        const newMembers = isMember
          ? r.members.filter(id => id !== currentUserId)
          : [...r.members, currentUserId];
        showToast(isMember ? 'Odadan ayrıldınız.' : `"${r.name}" odasına katıldınız.`, isMember ? '👋' : '🚪');
        return { ...r, members: newMembers };
      }
      return r;
    }));
  };

  const markAllNotificationsRead = () => {
    setNotifications(prev =>
      prev.map(n =>
        n.isGlobal === true || (currentUserId && n.userId === currentUserId)
          ? { ...n, read: true }
          : n
      )
    );
    showToast('Tüm bildirimler okundu.', '✓');
  };

  return (
    <AppContext.Provider
      value={{
        theme,
        setAppTheme,
        customAccent,
        updateCustomAccent,
        users,
        currentUser,
        currentUserId,
        switchUser,
        loginUser,
        logoutUser,
        checkRegistrationAvailability,
        registerUser,
        isRegisterOpen,
        setIsRegisterOpen,
        friendRequests,
        sendFriendRequest,
        acceptFriendRequest,
        rejectFriendRequest,
        removeFriend,
        followUser,
        monthlyUserStats,
        evaluateMonthlyStarStatus,
        moderationLogs,
        reviewModerationLog,
        toggleUserStatus,
        // Rol tabanlı yetkilendirme
        getUserRole,
        isFounder,
        isAdminUser,
        isRegularUser,
        requireAdmin,
        requireFounder,
        // Founder: Admin yönetimi
        promoteToAdmin,
        demoteFromAdmin,
        // Admin işlem logları
        adminLogs,
        addAdminLog,
        books,
        userBooks,
        getUserBook,
        updateBookStatus,
        updatePageProgress,
        // İstek Sepeti (Wishlist - Doküman Paragraf 9)
        addToWishlist,
        removeFromWishlist,
        isInWishlist,
        removeUserBook,
        // Aylık Kulüp & Kilitli Oda (Doküman Paragraf 23)
        launchMonthlyBookClub,
        // Aylık Okuma Takvimi (Doküman Paragraf 25)
        readingCalendarLogs,
        logCalendarReading,
        deleteCalendarReading,
        // Yazar Yönetimi
        promoteToAuthor,
        createAuthorProfile,
        // Yapay Zeka Kapak Bulucu (Doküman Paragraf 13)
        aiSearchBookCover,
        rooms,
        createRoom,
        closeRoom,
        unlockRoom,
        joinRoom,
        messages,
        sendRoomMessage,
        posts,
        createPost,
        moderateAndCreatePost,
        toggleLikePost,
        addComment,
        reviews,
        notifications,
        markAllNotificationsRead,
        activeTab,
        setActiveTab,
        activeRoomData,
        setActiveRoomData,
        activeFolderName,
        setActiveFolderName,
        activeBookData,
        setActiveBookData,
        openRoom,
        openFolder,
        openBook,
        viewingUserId,
        setViewingUserId,
        selectedBookId,
        setSelectedBookId,
        selectedRoomId,
        setSelectedRoomId,
        isSearchOpen,
        setIsSearchOpen,
        isNotifOpen,
        setIsNotifOpen,
        isCreatePostOpen,
        setIsCreatePostOpen,
        isCreateRoomOpen,
        setIsCreateRoomOpen,
        isCustomizeRoomOpen,
        setIsCustomizeRoomOpen,
        customizingRoom,
        openCustomizeRoom,
        closeCustomizeRoom,
        updateRoomProfile,
        isEditProfileOpen,
        setIsEditProfileOpen,
        updateProfile,
        isPrivacyOpen,
        setIsPrivacyOpen,
        updatePrivacySettings,
        // Profil Kitap Klasörleri (Maksimum 12 Adet)
        isFoldersModalOpen,
        setIsFoldersModalOpen,
        userFolders,
        setUserFolders,
        getUserFolders,
        createUserFolder,
        updateUserFolder,
        deleteUserFolder,
        addBookToUserFolder,
        removeBookFromUserFolder,
        moveBookToFolder,
        updatingProgressBook,
        setUpdatingProgressBook,
        toasts,
        showToast,
        // Kronometre & Seanslar
        timerState: timerEngine,
        isTimerModalOpen,
        setIsTimerModalOpen,
        startTimer,
        pauseTimer,
        resumeTimer,
        finishTimer,
        completedSession,
        setCompletedSession,
        readingSessions,
        formatDuration,
        formatClock,
        // Özel Beta Test & Feedback Sistemi
        isBetaFeedbackOpen,
        setIsBetaFeedbackOpen,
        isBetaUnlocked,
        setIsBetaUnlocked,
        isFounderSettingsOpen,
        setIsFounderSettingsOpen,
        submitBetaFeedback,
        betaFeedbacks,
        refreshBetaFeedbacks,
        updateFeedbackStatus,
        betaTestersData,
        refreshBetaTesters,
        addBetaTesterOrCode,
        betaStatus,
        setBetaStatus,
        toggleRestrictedMode,
        setUsers,
        changeUserPassword,
        // Instagram Stories, Kaydedilenler & Ortam Sesi
        stories,
        activeStoryId,
        setActiveStoryId,
        addStory,
        markStoryViewed,
        voteStoryPoll,
        savedPostIds,
        toggleSavePost,
        isPostSaved,
        activeAmbient,
        toggleAmbientSound
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
