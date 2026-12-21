import React from 'react';
import { Home, Search, PlusSquare, BookOpen } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const BottomNav = () => {
  const { activeTab, setActiveTab, setViewingUserId, setIsCreatePostOpen, currentUser } = useApp();

  const handleNav = (id) => {
    if (id === 'create') {
      setIsCreatePostOpen(true);
      return;
    }
    if (id === 'profile') {
      setViewingUserId(null);
    }
    setActiveTab(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const avatarUrl =
    currentUser?.avatar ||
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150&q=80';

  return (
    <nav className="ig-bottom-nav" aria-label="Alt Navigasyon">
      <button
        className={`ig-bottom-btn ${activeTab === 'feed' ? 'active' : ''}`}
        onClick={() => handleNav('feed')}
        aria-label="Ana Sayfa"
      >
        <Home size={24} strokeWidth={activeTab === 'feed' ? 2.5 : 1.9} />
      </button>

      <button
        className={`ig-bottom-btn ${activeTab === 'research' || activeTab === 'folder_detail' ? 'active' : ''}`}
        onClick={() => handleNav('research')}
        aria-label="Keşfet"
      >
        <Search size={24} strokeWidth={activeTab === 'research' ? 2.5 : 1.9} />
      </button>

      <button
        className="ig-bottom-btn"
        onClick={() => handleNav('create')}
        aria-label="Oluştur"
      >
        <PlusSquare size={24} strokeWidth={1.9} />
      </button>

      <button
        className={`ig-bottom-btn ${activeTab === 'library' ? 'active' : ''}`}
        onClick={() => handleNav('library')}
        aria-label="Kitaplığım"
      >
        <BookOpen size={24} strokeWidth={activeTab === 'library' ? 2.5 : 1.9} />
      </button>

      <button
        className={`ig-bottom-btn ${activeTab === 'profile' ? 'active' : ''}`}
        onClick={() => handleNav('profile')}
        aria-label="Profil"
      >
        <img
          src={avatarUrl}
          alt={currentUser?.fullName || 'Profil'}
          style={{
            width: '26px',
            height: '26px',
            borderRadius: '50%',
            objectFit: 'cover',
            border: activeTab === 'profile' ? '2px solid var(--ig-text)' : '1.5px solid var(--ig-border)'
          }}
        />
      </button>
    </nav>
  );
};
