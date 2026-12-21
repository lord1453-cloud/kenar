import React, { useState, useRef, useEffect } from 'react';
import {
  Home,
  Compass,
  BookOpen,
  MessageCircle,
  Sparkles,
  Heart,
  PlusSquare,
  Menu,
  Radio,
  BarChart3,
  Users,
  Settings,
  Sun,
  Moon,
  Shield,
  ShieldCheck,
  MessageSquarePlus,
  LogOut
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { KenarLogo } from './KenarLogo';

export const Sidebar = () => {
  const {
    activeTab,
    setActiveTab,
    currentUser,
    setViewingUserId,
    setIsNotifOpen,
    setIsCreatePostOpen,
    notifications,
    rooms,
    theme,
    setAppTheme,
    setIsBetaFeedbackOpen,
    isAdminUser,
    logoutUser
  } = useApp();

  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (moreRef.current && !moreRef.current.contains(e.target)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadNotifs = (notifications || []).filter(n => !n.read).length;
  const avatarUrl =
    currentUser?.avatar ||
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&h=300&q=80';

  const handleNavClick = (tabId) => {
    if (tabId === 'profile') {
      setViewingUserId(null);
    }
    setActiveTab(tabId);
    setMoreOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navItems = [
    { id: 'feed', label: 'Ana Sayfa', icon: Home, activeMatch: activeTab === 'feed' },
    {
      id: 'research',
      label: 'Keşfet & Kitap Ara',
      icon: Compass,
      activeMatch: activeTab === 'research' || activeTab === 'folder_detail' || activeTab === 'book_detail'
    },
    {
      id: 'library',
      label: 'Kitaplığım',
      icon: BookOpen,
      activeMatch: activeTab === 'library'
    },
    {
      id: 'rooms',
      label: 'Kitap Odaları',
      icon: MessageCircle,
      activeMatch: activeTab === 'rooms' || activeTab === 'room_detail',
      badge: (rooms || []).length > 0 ? (rooms || []).length : null
    },
    {
      id: 'ai',
      label: 'Kenar AI',
      icon: Sparkles,
      activeMatch: activeTab === 'ai',
      isAI: true
    }
  ];

  return (
    <aside className="ig-sidebar">
      <div className="ig-sidebar-brand" onClick={() => handleNavClick('feed')} title="Kenar Ana Sayfa">
        <KenarLogo size={34} showText={true} />
      </div>

      <nav className="ig-nav-list">
        {navItems.map(item => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              className={`ig-nav-btn ${item.activeMatch ? 'active' : ''}`}
              onClick={() => handleNavClick(item.id)}
              title={item.label}
            >
              <span className="ig-nav-icon-wrap">
                <Icon
                  size={23}
                  strokeWidth={item.activeMatch ? 2.5 : 1.9}
                  color={item.isAI ? '#6366f1' : 'currentColor'}
                />
                {item.badge && <span className="ig-nav-badge">{item.badge}</span>}
              </span>
              <span className="ig-nav-label">{item.label}</span>
              {item.isAI && <span className="ig-ai-pill-tag">YAPAY ZEKA</span>}
            </button>
          );
        })}

        <button className="ig-nav-btn" onClick={() => setIsNotifOpen(true)} title="Bildirimler">
          <span className="ig-nav-icon-wrap">
            <Heart size={23} strokeWidth={1.9} />
            {unreadNotifs > 0 && <span className="ig-nav-badge">{unreadNotifs}</span>}
          </span>
          <span className="ig-nav-label">Bildirimler</span>
        </button>

        <button
          className="ig-nav-btn"
          onClick={() => setIsCreatePostOpen(true)}
          title="Yeni Kitap Gönderisi veya Alıntı Oluştur"
        >
          <span className="ig-nav-icon-wrap">
            <PlusSquare size={23} strokeWidth={1.9} />
          </span>
          <span className="ig-nav-label">Oluştur</span>
        </button>

        <button
          className={`ig-nav-btn ${activeTab === 'profile' ? 'active' : ''}`}
          onClick={() => handleNavClick('profile')}
          title="Profilim"
        >
          <span className="ig-nav-icon-wrap">
            <img
              src={avatarUrl}
              alt={currentUser?.fullName || 'Profil'}
              style={{
                width: '26px',
                height: '26px',
                borderRadius: '50%',
                objectFit: 'cover',
                border: activeTab === 'profile' ? '2px solid var(--ig-text)' : '1px solid var(--ig-border)'
              }}
            />
          </span>
          <span className="ig-nav-label">Profil</span>
        </button>
      </nav>

      <div className="ig-sidebar-footer" ref={moreRef}>
        {moreOpen && (
          <div className="ig-more-popover">
            <button className="ig-more-item" onClick={() => handleNavClick('live_reading')}>
              <Radio size={18} color="#10b981" />
              <span>Canlı Okuma & Sesler</span>
            </button>
            <button className="ig-more-item" onClick={() => handleNavClick('stats')}>
              <BarChart3 size={18} color="#f59e0b" />
              <span>Okuma İstatistiklerim</span>
            </button>
            <button className="ig-more-item" onClick={() => handleNavClick('profiles')}>
              <Users size={18} />
              <span>Okur & Yazar Rehberi</span>
            </button>

            <div className="ig-more-divider" />

            <button className="ig-more-item" onClick={() => handleNavClick('security')}>
              <ShieldCheck size={18} color="#10b981" />
              <span>Güvenlik & Şifreleme</span>
            </button>
            <button
              className="ig-more-item"
              onClick={() => {
                setAppTheme(theme === 'dark' ? 'light' : 'dark');
                setMoreOpen(false);
              }}
            >
              {theme === 'dark' ? <Sun size={18} color="#fbbf24" /> : <Moon size={18} />}
              <span>{theme === 'dark' ? 'Aydınlık Moda Geç' : 'Karanlık Moda Geç'}</span>
            </button>
            <button className="ig-more-item" onClick={() => handleNavClick('settings')}>
              <Settings size={18} />
              <span>Ayarlar & Temalar</span>
            </button>
            <button
              className="ig-more-item"
              onClick={() => {
                setIsBetaFeedbackOpen(true);
                setMoreOpen(false);
              }}
            >
              <MessageSquarePlus size={18} />
              <span>Geri Bildirim Gönder</span>
            </button>

            {isAdminUser() && (
              <button className="ig-more-item" onClick={() => handleNavClick('admin')}>
                <Shield size={18} color="#f59e0b" />
                <span>Yönetim Paneli</span>
              </button>
            )}

            <div className="ig-more-divider" />

            <button
              className="ig-more-item"
              style={{ color: 'var(--ig-like)' }}
              onClick={() => {
                setMoreOpen(false);
                logoutUser();
              }}
            >
              <LogOut size={18} />
              <span>Çıkış Yap</span>
            </button>
          </div>
        )}

        <button
          className={`ig-nav-btn ${moreOpen ? 'active' : ''}`}
          onClick={() => setMoreOpen(prev => !prev)}
          title="Daha fazla araç ve güvenlik"
        >
          <span className="ig-nav-icon-wrap">
            <Menu size={23} strokeWidth={2} />
          </span>
          <span className="ig-nav-label">Daha Fazla</span>
        </button>
      </div>
    </aside>
  );
};
