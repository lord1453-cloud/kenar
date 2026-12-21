import React from 'react';
import {
  Search,
  Sparkles,
  Heart,
  Send,
  Sun,
  Moon,
  Clock,
  Volume2,
  VolumeX
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { KenarLogo } from './KenarLogo';

export const Header = () => {
  const {
    activeTab,
    setActiveTab,
    setViewingUserId,
    currentUser,
    theme,
    setAppTheme,
    setIsSearchOpen,
    setIsNotifOpen,
    notifications,
    timerState,
    setIsTimerModalOpen,
    formatClock,
    activeAmbient,
    toggleAmbientSound
  } = useApp();

  const unreadNotifs = (notifications || []).filter(n => !n.read).length;

  const getTitle = () => {
    const map = {
      feed: 'Akış',
      research: 'Keşfet & Kitap Ara',
      folder_detail: 'Klasör İçeriği',
      book_detail: 'Kitap İncelemesi',
      rooms: 'Mesajlar & Odalar',
      room_detail: 'Kitap Odası',
      ai: 'Kenar Yapay Zeka',
      profile: 'Profil',
      profiles: 'Okur & Yazar Rehberi',
      library: 'Kişisel Kitaplığım',
      live_reading: 'Canlı Okuma',
      stats: 'Okuma İstatistikleri',
      settings: 'Görünüm & Ayarlar',
      security: 'Güvenlik & Şifreleme',
      admin: 'Yönetim Paneli'
    };
    return map[activeTab] || 'Kenar';
  };

  return (
    <>
      {/* Masaüstü Instagram Üst Yardımcı Bar */}
      <header className="ig-desktop-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flex: 1 }}>
          <span style={{ fontWeight: 700, fontSize: '15px', color: 'var(--ig-text)' }}>
            {getTitle()}
          </span>

          <button className="ig-search-pill" onClick={() => setIsSearchOpen(true)}>
            <Search size={16} />
            <span>Kitap, yazar, okur veya AI ile ara...</span>
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {/* Aktif Kronometre Çipi */}
          {timerState?.seconds > 0 && (
            <button
              onClick={() => setIsTimerModalOpen(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: '999px',
                background: timerState.isRunning ? 'rgba(16, 185, 129, 0.14)' : 'var(--ig-surface-alt)',
                color: timerState.isRunning ? '#10b981' : 'var(--ig-text)',
                fontSize: '12.5px',
                fontWeight: 700,
                border: '1px solid var(--ig-border)'
              }}
              title="Okuma Kronometresini Aç"
            >
              <Clock size={14} />
              <span>{formatClock(timerState.seconds)}</span>
            </button>
          )}

          {/* Ortam Sesi Hızlı Aç/Kapat */}
          <button
            className="icon-btn"
            onClick={() => toggleAmbientSound(activeAmbient || 'rain')}
            title={activeAmbient ? 'Okuma ortam sesini kapat' : 'Yağmur ortam sesini aç'}
            style={{
              background: activeAmbient ? 'rgba(99, 102, 241, 0.16)' : 'var(--ig-surface-alt)',
              color: activeAmbient ? '#6366f1' : 'var(--ig-text)'
            }}
          >
            {activeAmbient ? <Volume2 size={17} /> : <VolumeX size={17} />}
          </button>

          {/* Kenar AI Hızlı Buton */}
          <button
            onClick={() => setActiveTab('ai')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '999px',
              background: 'linear-gradient(135deg, #06b6d4, #6366f1, #ec4899)',
              color: '#fff',
              fontSize: '12.5px',
              fontWeight: 700,
              border: 'none',
              cursor: 'pointer'
            }}
          >
            <Sparkles size={14} />
            <span>Kenar AI</span>
          </button>

          {/* Tema Geçiş */}
          <button
            className="icon-btn"
            onClick={() => setAppTheme(theme === 'dark' ? 'light' : 'dark')}
            title={theme === 'dark' ? 'Aydınlık Mod' : 'Karanlık Mod'}
            style={{ background: 'var(--ig-surface-alt)', color: 'var(--ig-text)' }}
          >
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>

          {/* Profil Avatarı */}
          <button
            className="icon-btn topbar-avatar"
            onClick={() => {
              setViewingUserId(null);
              setActiveTab('profile');
            }}
            title="Profilim"
          >
            <img
              src={
                currentUser?.avatar ||
                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150&q=80'
              }
              alt={currentUser?.fullName || 'Profil'}
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                objectFit: 'cover',
                border: '1.5px solid var(--ig-border)'
              }}
            />
          </button>
        </div>
      </header>

      {/* Mobil Instagram Üst Barı */}
      <header className="ig-mobile-topbar">
        <div onClick={() => setActiveTab('feed')} style={{ cursor: 'pointer' }}>
          <KenarLogo size={28} showText={true} />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            onClick={() => setActiveTab('ai')}
            aria-label="Kenar AI"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '5px 10px',
              borderRadius: '999px',
              background: 'linear-gradient(135deg, #06b6d4, #6366f1)',
              color: '#fff',
              fontSize: '12px',
              fontWeight: 700,
              border: 'none'
            }}
          >
            <Sparkles size={13} />
            <span>AI</span>
          </button>

          <button
            onClick={() => setAppTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label="Tema"
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--ig-text)',
              padding: '6px'
            }}
          >
            {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
          </button>

          <button
            onClick={() => setIsNotifOpen(true)}
            aria-label="Bildirimler"
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--ig-text)',
              padding: '6px',
              position: 'relative'
            }}
          >
            <Heart size={22} />
            {unreadNotifs > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: '4px',
                  right: '4px',
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: '#ff3040'
                }}
              />
            )}
          </button>

          <button
            onClick={() => setActiveTab('rooms')}
            aria-label="Mesajlar ve Odalar"
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--ig-text)',
              padding: '6px',
              position: 'relative'
            }}
          >
            <Send size={21} />
          </button>
        </div>
      </header>
    </>
  );
};
