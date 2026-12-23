import React, { useState } from 'react';
import {
  Sparkles,
  Plus,
  BookOpen,
  Clock,
  Flame,
  ArrowRight,
  Play,
  Wand2
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PostCard } from './PostCard';
import { StoryViewerModal } from './StoryViewerModal';
import { CreateStoryModal } from './CreateStoryModal';
import { getUserAvatar } from '../../utils/avatarUtils';

export const FeedView = () => {
  const {
    posts,
    users,
    currentUser,
    setViewingUserId,
    setActiveTab,
    setIsCreatePostOpen,
    stories,
    setActiveStoryId,
    followUser,
    startTimer,
    books,
    userBooks,
    timerState
  } = useApp();

  const [feedFilter, setFeedFilter] = useState('all'); // 'all' | 'following' | 'authors' | 'ai'
  const [isCreateStoryOpen, setIsCreateStoryOpen] = useState(false);

  const handleOpenProfile = (userId) => {
    setViewingUserId(userId);
    setActiveTab('profile');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Filtrelenmiş ve sıralanmış gönderiler
  const sortedPosts = [...(posts || [])]
    .filter(post => {
      if (feedFilter === 'following') {
        const following = currentUser?.following || [];
        return following.includes(post.userId) || post.userId === currentUser?.id;
      }
      if (feedFilter === 'authors') {
        const u = users.find(usr => usr.id === post.userId);
        return u?.role === 'author';
      }
      if (feedFilter === 'ai') {
        return Boolean(post.aiTakeaway);
      }
      return true;
    })
    .sort((a, b) => {
      if (a.isAnnouncement && !b.isAnnouncement) return -1;
      if (!a.isAnnouncement && b.isAnnouncement) return 1;
      return 0;
    });

  // Sağ sütun önerilen okurlar
  const suggestedReaders = (users || [])
    .filter(u => u.id !== currentUser?.id && u.role !== 'founder')
    .slice(0, 4);

  const currentReadingUB = (userBooks || []).find(ub => ub.userId === currentUser?.id && ub.status === 'reading');
  const currentReadingBook = currentReadingUB
    ? books.find(b => b.id === currentReadingUB.bookId) || null
    : null;

  const todayMinutes = Math.round((currentUser?.todayReadingSeconds ?? 0) / 60);
  const goalMinutes = currentUser?.todayGoalMinutes || 30;
  const goalPct = Math.min(100, Math.round((todayMinutes / goalMinutes) * 100));

  return (
    <div className="ig-feed-layout">
      {/* SOL / MERKEZ INSTAGRAM AKIŞ SÜTUNU */}
      <div>
        {/* 1. INSTAGRAM HİKAYE ŞERİDİ (Stories Tray) */}
        <div className="ig-stories-tray">
          {/* Kullanıcının Kendi Hikaye Ekle Butonu */}
          <button
            className="ig-story-item"
            onClick={() => setIsCreateStoryOpen(true)}
            title="Okuma Hikayesi Paylaş"
          >
            <div className="ig-story-ring">
              <div className="ig-story-inner">
                <img
                  src={getUserAvatar(currentUser)}
                  alt="Hikayen"
                  className="ig-story-avatar"
                />
              </div>
              <span className="ig-story-add-badge">
                <Plus size={13} strokeWidth={3} />
              </span>
            </div>
            <span className="ig-story-name" style={{ fontWeight: 600 }}>
              Hikayen
            </span>
          </button>

          {/* Topluluk & AI Hikayeleri */}
          {stories.map(story => {
            const stUser = users.find(u => u.id === story.userId);
            const ringClass = story.viewed
              ? 'viewed'
              : story.isAI
              ? 'ai'
              : story.ringType === 'author'
              ? 'author'
              : '';
            return (
              <button
                key={story.id}
                className="ig-story-item"
                onClick={() => setActiveStoryId(story.id)}
                title={`${stUser?.fullName || story.label} hikayesini izle`}
              >
                <div className={`ig-story-ring ${ringClass}`}>
                  <div className="ig-story-inner">
                    <img
                      src={getUserAvatar(stUser || { fullName: story.label, username: story.label })}
                      alt={story.label}
                      className="ig-story-avatar"
                    />
                  </div>
                </div>
                <span className="ig-story-name">{story.label}</span>
              </button>
            );
          })}
        </div>

        {/* 2. AKIŞ FİLTRE ÇİPLERİ */}
        <div
          style={{
            display: 'flex',
            gap: '8px',
            overflowX: 'auto',
            padding: '4px 12px 12px',
            scrollbarWidth: 'none'
          }}
        >
          {[
            { id: 'all', label: 'Sizin İçin' },
            { id: 'following', label: 'Takip Edilenler' },
            { id: 'authors', label: '★ Yazarlar' },
            { id: 'ai', label: '✨ Kenar AI Seçkisi' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setFeedFilter(tab.id)}
              style={{
                padding: '6px 14px',
                borderRadius: '999px',
                border: '1px solid var(--ig-border)',
                background:
                  feedFilter === tab.id ? 'var(--ig-text)' : 'var(--ig-elevated)',
                color: feedFilter === tab.id ? 'var(--ig-bg)' : 'var(--ig-text)',
                fontSize: '12.5px',
                fontWeight: 700,
                whiteSpace: 'nowrap',
                cursor: 'pointer'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* 3. HIZLI GÖNDERİ PAYLAŞIM KUTUSU */}
        <div
          onClick={() => setIsCreatePostOpen(true)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            background: 'var(--ig-elevated)',
            border: '1px solid var(--ig-border)',
            borderRadius: '12px',
            padding: '12px 14px',
            margin: '0 0 18px',
            cursor: 'pointer'
          }}
        >
          <img
            src={getUserAvatar(currentUser)}
            alt={currentUser?.fullName || 'Kullanıcı'}
            style={{ width: '36px', height: '36px', borderRadius: '50%', objectFit: 'cover' }}
          />
          <div
            style={{
              flex: 1,
              padding: '8px 14px',
              borderRadius: '999px',
              background: 'var(--ig-surface-alt)',
              color: 'var(--ig-text-2)',
              fontSize: '13.5px'
            }}
          >
            Bugün hangi kitaptasın? Alıntı, fotoğraf veya AI notu paylaş...
          </div>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '7px 14px',
              borderRadius: '999px',
              background: 'var(--ig-blue)',
              color: '#fff',
              fontSize: '12.5px',
              fontWeight: 700
            }}
          >
            <Wand2 size={13} />
            Paylaş
          </span>
        </div>

        {/* 4. INSTAGRAM GÖNDERİ AKIŞI */}
        <div>
          {sortedPosts.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '48px 20px',
                background: 'var(--ig-elevated)',
                borderRadius: '12px',
                border: '1px solid var(--ig-border)',
                color: 'var(--ig-text-2)'
              }}
            >
              <BookOpen size={36} style={{ opacity: 0.4, margin: '0 auto 12px' }} />
              <p style={{ margin: 0, fontWeight: 700 }}>Bu filtrede henüz gönderi bulunmuyor.</p>
              <p style={{ fontSize: '13px', margin: '4px 0 14px' }}>
                Yukarıdan yeni bir kenar notu paylaşabilir veya diğer kayıtlı okurları takip edebilirsin.
              </p>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => setIsCreatePostOpen(true)}
                style={{ borderRadius: '999px' }}
              >
                <Plus size={14} /> İlk Gönderiyi Paylaş
              </button>
            </div>
          ) : (
            sortedPosts.map(post => <PostCard key={post.id} post={post} />)
          )}
        </div>
      </div>

      {/* SAĞ MASAÜSTÜ ÖNERİ & AI SÜTUNU (Classic Instagram Right Rail) */}
      <aside className="ig-right-rail">
        {/* Mevcut Profil Özet Satırı */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 2px' }}>
          <div
            style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}
            onClick={() => handleOpenProfile(currentUser?.id)}
          >
            <img
              src={getUserAvatar(currentUser)}
              alt={currentUser?.fullName}
              style={{ width: '46px', height: '46px', borderRadius: '50%', objectFit: 'cover' }}
            />
            <div>
              <div style={{ fontWeight: 700, fontSize: '13.5px', color: 'var(--ig-text)' }}>
                {currentUser?.username}
              </div>
              <div style={{ fontSize: '12.5px', color: 'var(--ig-text-2)' }}>
                {currentUser?.fullName}
              </div>
            </div>
          </div>
          <button
            onClick={() => handleOpenProfile(currentUser?.id)}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--ig-blue)',
              fontWeight: 700,
              fontSize: '12px',
              cursor: 'pointer'
            }}
          >
            Profilim
          </button>
        </div>

        {/* Kenar AI Hızlı Asistan Kartı */}
        <div
          className="ig-rail-card"
          style={{
            background: 'linear-gradient(145deg, rgba(6, 182, 212, 0.1), rgba(99, 102, 241, 0.14))',
            borderColor: 'rgba(99, 102, 241, 0.28)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 800, fontSize: '13.5px' }}>
              <Sparkles size={15} color="#6366f1" />
              <span>Kenar AI Asistan</span>
            </div>
            <span style={{ fontSize: '11px', fontWeight: 700, color: '#6366f1' }}>Aktif</span>
          </div>
          <p style={{ margin: '0 0 12px', fontSize: '12.5px', color: 'var(--ig-text-2)', lineHeight: 1.45 }}>
            Ruh haline göre kitap bul, okuma alışkanlıklarını analiz et veya AI ile alıntı tasarla.
          </p>
          <button
            onClick={() => setActiveTab('ai')}
            style={{
              width: '100%',
              padding: '9px 12px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #06b6d4, #6366f1)',
              color: '#fff',
              border: 'none',
              fontWeight: 700,
              fontSize: '12.5px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              cursor: 'pointer'
            }}
          >
            <Sparkles size={14} />
            <span>AI Stüdyosunu Aç</span>
            <ArrowRight size={14} />
          </button>
        </div>

        {/* Günlük Okuma Hedefi & Canlı Kronometre Widget */}
        <div className="ig-rail-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '13px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Flame size={15} color="#f59e0b" />
              Bugünkü Okuma
            </span>
            <span style={{ fontSize: '12px', fontWeight: 700, color: '#10b981' }}>
              {currentUser?.streak ?? 0} gün seri
            </span>
          </div>

          <div style={{ fontSize: '12px', color: 'var(--ig-text-2)', marginBottom: '8px' }}>
            {todayMinutes} / {goalMinutes} dk hedef (%{goalPct})
          </div>
          <div style={{ height: '6px', borderRadius: '999px', background: 'var(--ig-surface-alt)', overflow: 'hidden', marginBottom: '12px' }}>
            <div style={{ width: `${goalPct}%`, height: '100%', background: 'linear-gradient(90deg, #f59e0b, #10b981)' }} />
          </div>

          {currentReadingBook ? (
            <button
              onClick={() => startTimer(currentReadingBook.id)}
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: '10px',
                background: 'var(--ig-surface-alt)',
                border: '1px solid var(--ig-border)',
                color: 'var(--ig-text)',
                fontSize: '12.5px',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px'
              }}
            >
              {timerState?.isRunning ? <Clock size={14} color="#10b981" /> : <Play size={14} fill="currentColor" />}
              <span>{currentReadingBook.title} — Sayaç Başlat</span>
            </button>
          ) : (
            <button
              onClick={() => setActiveTab('research')}
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: '10px',
                background: 'var(--ig-surface-alt)',
                border: '1px solid var(--ig-border)',
                color: 'var(--ig-text)',
                fontSize: '12.5px',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                cursor: 'pointer'
              }}
            >
              <BookOpen size={14} />
              <span>Keşfet&apos;ten İlk Kitabını Seç</span>
            </button>
          )}
        </div>

        {/* Senin İçin Önerilen Okurlar (Classic IG Suggestions) */}
        <div className="ig-rail-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
            <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--ig-text-2)' }}>
              Diğer kayıtlı okurlar
            </span>
            <button
              onClick={() => setActiveTab('profiles')}
              style={{ background: 'none', border: 'none', fontSize: '12px', fontWeight: 700, color: 'var(--ig-text)', cursor: 'pointer' }}
            >
              Tümünü Gör
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {suggestedReaders.length === 0 ? (
              <div style={{ fontSize: '12.5px', color: 'var(--ig-text-2)', lineHeight: 1.45, padding: '6px 0' }}>
                Henüz başka kayıtlı okur bulunmuyor. İlk okurlardan birisin!
              </div>
            ) : suggestedReaders.map(u => {
              const isFollowing = (currentUser?.following || []).includes(u.id);
              return (
                <div key={u.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                  <div
                    style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', minWidth: 0 }}
                    onClick={() => handleOpenProfile(u.id)}
                  >
                    <img
                      src={getUserAvatar(u)}
                      alt={u.fullName}
                      style={{ width: '36px', height: '36px', borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '13px', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {u.username}
                      </div>
                      <div style={{ fontSize: '11.5px', color: 'var(--ig-text-2)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {u.role === 'author' ? '★ Onaylı Yazar' : u.role === 'ai' ? '✨ Yapay Zeka' : u.favoriteGenre || 'Aktif Okur'}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => followUser(u.id)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: isFollowing ? 'var(--ig-text-2)' : 'var(--ig-blue)',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      flexShrink: 0
                    }}
                  >
                    {isFollowing ? 'Takipte' : 'Takip Et'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Hikaye Görüntüleyici & Hikaye Oluşturucu Modallar */}
      <StoryViewerModal />
      <CreateStoryModal isOpen={isCreateStoryOpen} onClose={() => setIsCreateStoryOpen(false)} />
    </div>
  );
};
