import React, { useState } from 'react';
import {
  UserPlus,
  UserCheck,
  Edit3,
  Shield,
  Lock,
  FolderPlus,
  Calendar as CalendarIcon,
  BookOpen,
  Grid,
  Folder,
  ArrowLeft,
  Sparkles,
  Bookmark,
  Heart,
  MessageCircle,
  Plus,
  Trash2,
  FolderOpen,
  Flame
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BookCover } from '../common/BookCover';
import { ReadingGoalCalendar } from './ReadingGoalCalendar';
import { FollowListModal } from './FollowListModal';
import { PostCard } from '../feed/PostCard';
import { APPLE_FOLDER_COLORS } from './ProfileFoldersModal';
import { Modal } from '../common/Modal';
import '../../styles/research-folders.css';

export const ProfileView = () => {
  const {
    users,
    currentUser,
    viewingUserId,
    setViewingUserId,
    followUser,
    sendFriendRequest,
    setIsFoldersModalOpen,
    openBook,
    userFolders,
    books,
    userBooks,
    posts,
    savedPostIds,
    stories,
    setActiveStoryId,
    setIsEditProfileOpen,
    setIsPrivacyOpen,
    setIsCreatePostOpen,
    removeUserBook,
    removeFromWishlist
  } = useApp();

  const targetUser = viewingUserId ? users.find(u => u.id === viewingUserId) || currentUser : currentUser;
  const isOwnProfile = !viewingUserId || viewingUserId === currentUser?.id;

  const isFollowing = (currentUser?.following || []).includes(targetUser?.id);
  const isFriend = (currentUser?.friends || []).includes(targetUser?.id);

  // Instagram Profil Sekmeleri: 'posts' | 'shelves' | 'books' | 'calendar' | 'saved'
  const [activeSubTab, setActiveSubTab] = useState('posts');
  const [selectedGridPost, setSelectedGridPost] = useState(null);
  const [showBetaSwitcher, setShowBetaSwitcher] = useState(false);

  const [followModal, setFollowModal] = useState({
    isOpen: false,
    title: '',
    userIds: []
  });

  const formatReadingDuration = (totalSeconds) => {
    if (!totalSeconds || totalSeconds <= 0) return '0 dk';
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    if (hours > 0) return `${hours} sa ${minutes > 0 ? `${minutes} dk` : ''}`;
    return `${minutes} dk`;
  };

  const targetUserFolders = (userFolders || []).filter(f => f.userId === targetUser?.id);
  const userReadingRecords = (userBooks || []).filter(ub => ub.userId === targetUser?.id);

  const currentlyReadingList = userReadingRecords
    .filter(ub => ub.status === 'reading')
    .map(ub => ({ ...ub, book: books.find(b => b.id === ub.bookId) }))
    .filter(item => Boolean(item.book));

  const completedBooksList = userReadingRecords
    .filter(ub => ub.status === 'read' || ub.status === 'completed')
    .map(ub => ({ ...ub, book: books.find(b => b.id === ub.bookId) }))
    .filter(item => Boolean(item.book));

  const wishlistItems = userReadingRecords
    .filter(ub => ub.status === 'to_read')
    .map(ub => ({ ...ub, book: books.find(b => b.id === ub.bookId) }))
    .filter(item => Boolean(item.book));

  const userPosts = (posts || []).filter(p => p.userId === targetUser?.id || p.author?.id === targetUser?.id);
  const savedPosts = (posts || []).filter(p => (savedPostIds || []).includes(p.id));
  const userStory = (stories || []).find(s => s.userId === targetUser?.id);

  const avatarUrl =
    targetUser?.avatar ||
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&h=300&q=80';

  const getRoleBadge = () => {
    if (targetUser?.role === 'founder') {
      return <span className="badge badge-orange" style={{ padding: '3px 9px', fontSize: '11.5px' }}>👑 Kurucu Okur</span>;
    }
    if (targetUser?.role === 'author') {
      return <span className="badge" style={{ background: '#5856D6', color: '#fff', padding: '3px 9px', fontSize: '11.5px' }}>★ Onaylı Yazar</span>;
    }
    if (targetUser?.role === 'ai') {
      return <span className="badge" style={{ background: 'linear-gradient(135deg, #06b6d4, #6366f1)', color: '#fff', padding: '3px 9px', fontSize: '11.5px' }}>✨ Yapay Zeka</span>;
    }
    if (targetUser?.role === 'admin') {
      return <span className="badge badge-purple" style={{ padding: '3px 9px', fontSize: '11.5px' }}>🛡️ Yönetici</span>;
    }
    if (targetUser?.isStarUser) {
      return <span className="badge badge-green" style={{ padding: '3px 9px', fontSize: '11.5px' }}>⭐ Yıldızlı Okur</span>;
    }
    return null;
  };

  if ((targetUser?.role === 'admin' || targetUser?.role === 'founder') && !isOwnProfile) {
    return (
      <div
        className="content wide"
        style={{
          maxWidth: '580px',
          margin: '40px auto',
          textAlign: 'center',
          padding: '44px 24px',
          background: 'var(--ig-elevated)',
          borderRadius: '16px',
          border: '1px solid var(--ig-border)'
        }}
      >
        <Shield size={36} color="#f59e0b" style={{ margin: '0 auto 14px' }} />
        <h3 style={{ fontSize: '20px', fontWeight: 800, margin: '0 0 8px' }}>Yönetici Profili Gizlidir</h3>
        <p style={{ color: 'var(--ig-text-2)', fontSize: '14px', maxWidth: '420px', margin: '0 auto 20px' }}>
          Yöneticinin yalnızca kendine açık bir profili bulunmaktadır. Yöneticileri ana akışta ve resmi bildirilerde görebilirsiniz.
        </p>
        <button className="btn btn-primary" onClick={() => setViewingUserId(null)}>
          <ArrowLeft size={16} /> Kendi Profilime Dön
        </button>
      </div>
    );
  }

  const highlights = [
    { id: 'shelves', label: '3D Klasörler', icon: '🗂️', ring: 'linear-gradient(135deg, #007AFF, #5856D6)' },
    { id: 'books', label: 'Okuma Listesi', icon: '📚', ring: 'linear-gradient(135deg, #FF9500, #FF3B30)' },
    { id: 'calendar', label: 'Okuma Takvimi', icon: '📅', ring: 'linear-gradient(135deg, #34C759, #00C7BE)' },
    { id: 'saved', label: 'Kaydedilenler', icon: '🔖', ring: 'linear-gradient(135deg, #AF52DE, #FF2D55)' }
  ];

  return (
    <div className="ig-profile-wrap">
      {/* Üst Profil Gezici Bar (Kompakt Açılır) */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', gap: '10px', flexWrap: 'wrap' }}>
        {!isOwnProfile ? (
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => setViewingUserId(null)}
            style={{ borderRadius: '999px' }}
          >
            <ArrowLeft size={15} /> Kendi Profilime Dön
          </button>
        ) : (
          <span />
        )}

        <button
          onClick={() => setShowBetaSwitcher(p => !p)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '5px 12px',
            borderRadius: '999px',
            border: '1px solid var(--ig-border)',
            background: 'var(--ig-elevated)',
            color: 'var(--ig-text-2)',
            fontSize: '12px',
            fontWeight: 600,
            cursor: 'pointer'
          }}
        >
          <Sparkles size={13} color="#6366f1" />
          <span>{showBetaSwitcher ? 'Profil Geçicisini Gizle' : 'Hızlı Profil İncele'}</span>
        </button>
      </div>

      {showBetaSwitcher && (
        <div className="profile-beta-switcher-box" style={{ marginBottom: '20px' }}>
          <div className="profile-beta-scroll-row">
            {(users || []).map(u => (
              <button
                key={u.id}
                className={`profile-beta-user-pill ${targetUser?.id === u.id ? 'active' : ''}`}
                onClick={() => setViewingUserId(u.id)}
              >
                <img
                  src={u.avatar}
                  alt={u.fullName}
                  style={{ width: '20px', height: '20px', borderRadius: '50%', objectFit: 'cover' }}
                />
                <span>{u.username}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 1. INSTAGRAM PROFİL BAŞLIĞI */}
      <header className="ig-profile-header-grid">
        {/* Sol Avatar (Varsa Story Halkasıyla) */}
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <div
            onClick={() => {
              if (userStory) setActiveStoryId(userStory.id);
            }}
            style={{
              width: '132px',
              height: '132px',
              maxWidth: '100%',
              aspectRatio: '1 / 1',
              borderRadius: '50%',
              padding: '4px',
              background: userStory ? 'var(--ig-story-ring)' : 'var(--ig-border)',
              cursor: userStory ? 'pointer' : 'default'
            }}
            title={userStory ? 'Hikayeyi izle' : targetUser?.fullName}
          >
            <div style={{ width: '100%', height: '100%', borderRadius: '50%', background: 'var(--ig-bg)', padding: '3px' }}>
              <img
                src={avatarUrl}
                alt={targetUser?.fullName}
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  filter: targetUser?.isBlurred ? 'blur(10px)' : 'none'
                }}
              />
            </div>
          </div>
        </div>

        {/* Sağ Kullanıcı Bilgileri & İstatistikler */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: 'var(--ig-text)' }}>
              {targetUser?.username}
            </h1>
            {getRoleBadge()}

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginLeft: 'auto' }}>
              {isOwnProfile ? (
                <>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => setIsEditProfileOpen(true)}
                    style={{ borderRadius: '8px', fontWeight: 700 }}
                  >
                    <Edit3 size={14} /> Profili Düzenle
                  </button>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => setIsFoldersModalOpen(true)}
                    style={{ borderRadius: '8px', fontWeight: 700 }}
                  >
                    <FolderPlus size={14} /> Klasörler
                  </button>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => setIsPrivacyOpen(true)}
                    style={{ borderRadius: '8px' }}
                    title="Gizlilik"
                  >
                    <Lock size={14} />
                  </button>
                </>
              ) : (
                <>
                  <button
                    className={`btn btn-sm ${isFollowing ? 'btn-secondary' : 'btn-primary'}`}
                    onClick={() => followUser(targetUser.id)}
                    style={{ borderRadius: '8px', background: isFollowing ? undefined : 'var(--ig-blue)', border: 'none' }}
                  >
                    {isFollowing ? <><UserCheck size={14} /> Takipte</> : <><UserPlus size={14} /> Takip Et</>}
                  </button>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => sendFriendRequest(targetUser.id)}
                    disabled={isFriend}
                    style={{ borderRadius: '8px' }}
                  >
                    {isFriend ? '🤝 Arkadaş' : 'Arkadaş Ekle'}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Instagram 3'lü Sayı Satırı: Gönderi · Takipçi · Takip */}
          <div style={{ display: 'flex', gap: '28px', flexWrap: 'wrap', fontSize: '15px' }}>
            <span>
              <strong>{userPosts.length}</strong> gönderi
            </span>
            <span
              style={{ cursor: 'pointer' }}
              onClick={() =>
                setFollowModal({
                  isOpen: true,
                  title: `${targetUser?.fullName} — Takipçiler`,
                  userIds: targetUser?.followers || []
                })
              }
            >
              <strong>{targetUser?.followersCount || (targetUser?.followers || []).length}</strong> takipçi
            </span>
            <span
              style={{ cursor: 'pointer' }}
              onClick={() =>
                setFollowModal({
                  isOpen: true,
                  title: `${targetUser?.fullName} — Takip Edilenler`,
                  userIds: targetUser?.following || []
                })
              }
            >
              <strong>{(targetUser?.following || []).length}</strong> takip
            </span>
            <span>
              <strong>{completedBooksList.length}</strong> kitap
            </span>
          </div>

          {/* İsim, Motto & Biyografi */}
          <div style={{ fontSize: '14px', lineHeight: 1.5 }}>
            <div style={{ fontWeight: 700 }}>{targetUser?.fullName}</div>
            {targetUser?.motto && (
              <div style={{ fontStyle: 'italic', color: 'var(--ig-text-2)', marginTop: '2px' }}>
                “{targetUser.motto}”
              </div>
            )}
            <div style={{ marginTop: '3px', color: 'var(--ig-text)' }}>
              {targetUser?.bio || 'Sakin okumalar ve kenar notları.'}
            </div>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '8px', fontSize: '12px', color: 'var(--ig-text-2)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '3px 9px', borderRadius: '999px', background: 'var(--ig-surface-alt)' }}>
                <Flame size={12} color="#f59e0b" /> {targetUser?.streak || 14} gün seri
              </span>
              <span style={{ padding: '3px 9px', borderRadius: '999px', background: 'var(--ig-surface-alt)' }}>
                ⏱️ {formatReadingDuration(targetUser?.totalReadingSeconds || 174960)} okuma
              </span>
              {targetUser?.favoriteGenre && (
                <span style={{ padding: '3px 9px', borderRadius: '999px', background: 'var(--ig-surface-alt)' }}>
                  📚 {targetUser.favoriteGenre}
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* 2. INSTAGRAM ÖNE ÇIKANLAR (Story Highlights Row) */}
      <div style={{ display: 'flex', gap: '18px', overflowX: 'auto', padding: '6px 4px 12px' }}>
        {highlights.map(h => (
          <button
            key={h.id}
            onClick={() => setActiveSubTab(h.id)}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '6px',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              flexShrink: 0,
              color: 'var(--ig-text)'
            }}
          >
            <div
              style={{
                width: '66px',
                height: '66px',
                borderRadius: '50%',
                padding: '2.5px',
                background: activeSubTab === h.id ? h.ring : 'var(--ig-border)'
              }}
            >
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: '50%',
                  background: 'var(--ig-elevated)',
                  border: '2px solid var(--ig-bg)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '24px'
                }}
              >
                {h.icon}
              </div>
            </div>
            <span style={{ fontSize: '12px', fontWeight: activeSubTab === h.id ? 700 : 500 }}>{h.label}</span>
          </button>
        ))}
      </div>

      {/* 3. INSTAGRAM PROFİL SEKMELERİ */}
      <nav className="ig-profile-tabs">
        <button className={`ig-profile-tab ${activeSubTab === 'posts' ? 'active' : ''}`} onClick={() => setActiveSubTab('posts')}>
          <Grid size={13} /> Gönderiler ({userPosts.length})
        </button>
        <button className={`ig-profile-tab ${activeSubTab === 'shelves' ? 'active' : ''}`} onClick={() => setActiveSubTab('shelves')}>
          <Folder size={13} /> Klasörler ({targetUserFolders.length})
        </button>
        <button className={`ig-profile-tab ${activeSubTab === 'books' ? 'active' : ''}`} onClick={() => setActiveSubTab('books')}>
          <BookOpen size={13} /> Kitaplık
        </button>
        <button className={`ig-profile-tab ${activeSubTab === 'calendar' ? 'active' : ''}`} onClick={() => setActiveSubTab('calendar')}>
          <CalendarIcon size={13} /> Takvim
        </button>
        <button className={`ig-profile-tab ${activeSubTab === 'saved' ? 'active' : ''}`} onClick={() => setActiveSubTab('saved')}>
          <Bookmark size={13} /> Kaydedilenler ({savedPosts.length})
        </button>
      </nav>

      {/* SEKME 1: 3 SÜTUNLU INSTAGRAM GÖNDERİ IZGARASI */}
      {activeSubTab === 'posts' && (
        <div>
          {userPosts.length > 0 ? (
            <div className="ig-profile-posts-grid">
              {userPosts.map(p => {
                const postBook = p.bookId ? books.find(b => b.id === p.bookId) : null;
                return (
                  <div
                    key={p.id}
                    className="ig-explore-tile"
                    onClick={() => setSelectedGridPost(p)}
                  >
                    {p.imageUrl ? (
                      <img src={p.imageUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : postBook ? (
                      <BookCover src={postBook.cover} title={postBook.title} style={{ width: '100%', height: '100%' }} />
                    ) : (
                      <div
                        style={{
                          width: '100%',
                          height: '100%',
                          background: 'linear-gradient(135deg, #1e1b4b, #581c87)',
                          color: '#fff',
                          padding: '14px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          textAlign: 'center',
                          fontSize: '12.5px',
                          fontStyle: 'italic'
                        }}
                      >
                        {p.content.slice(0, 80)}...
                      </div>
                    )}
                    <div className="ig-explore-tile-overlay">
                      <div style={{ display: 'flex', gap: '14px', fontSize: '14px', fontWeight: 800 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <Heart size={16} fill="#fff" /> {(p.likes || []).length}
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <MessageCircle size={16} fill="#fff" /> {(p.comments || []).length}
                        </span>
                      </div>
                      {postBook && <span style={{ fontSize: '11.5px', opacity: 0.85 }}>{postBook.title}</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--ig-text-2)' }}>
              <div style={{ fontSize: '36px', marginBottom: '10px' }}>📷</div>
              <h4 style={{ margin: '0 0 6px' }}>Henüz Gönderi Yok</h4>
              {isOwnProfile && (
                <button className="btn btn-primary btn-sm" style={{ marginTop: '8px' }} onClick={() => setIsCreatePostOpen(true)}>
                  <Plus size={14} /> İlk Gönderini Paylaş
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* SEKME 2: 3D KLASÖRLER */}
      {activeSubTab === 'shelves' && (
        <div style={{ marginTop: '18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <span style={{ fontSize: '13.5px', color: 'var(--ig-text-2)' }}>{targetUserFolders.length} / 12 Klasör Tanımlı</span>
            {isOwnProfile && targetUserFolders.length < 12 && (
              <button className="btn btn-primary btn-sm" onClick={() => setIsFoldersModalOpen(true)}>
                <Plus size={14} /> Yeni Klasör
              </button>
            )}
          </div>
          {targetUserFolders.length > 0 ? (
            <div className="folders-grid" style={{ padding: '10px 0', gap: '24px' }}>
              {targetUserFolders.map((folder, idx) => {
                const folderColorObj =
                  APPLE_FOLDER_COLORS.find(c => c.hex.toLowerCase() === (folder.color || '').toLowerCase()) ||
                  APPLE_FOLDER_COLORS[idx % APPLE_FOLDER_COLORS.length];
                const folderBooks = (folder.bookIds || []).map(bId => books.find(b => b.id === bId)).filter(Boolean);
                return (
                  <div
                    key={folder.id}
                    className="folder-card"
                    onClick={() => setIsFoldersModalOpen(true)}
                    style={{ '--folder-front-color': folderColorObj.hex, '--folder-back-color': folderColorObj.backHex }}
                  >
                    <div className="folder-stage">
                      <div className="folder-back"><div className="folder-tab" /></div>
                      <div className="folder-tucked-books">
                        {folderBooks.slice(0, 3).map(b => (
                          <BookCover key={b.id} src={b.cover} title={b.title} className="tucked-book-cover" />
                        ))}
                      </div>
                      <div className="folder-front"><span className="folder-front-badge">{folderBooks.length} Kitap</span></div>
                    </div>
                    <span className="folder-label">{folder.name}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '40px', border: '1px dashed var(--ig-border)', borderRadius: '14px' }}>
              <FolderOpen size={36} color="var(--ig-blue)" style={{ marginBottom: '10px' }} />
              <p style={{ margin: 0, color: 'var(--ig-text-2)' }}>Henüz özel kitap klasörü oluşturulmamış.</p>
            </div>
          )}
        </div>
      )}

      {/* SEKME 3: KİTAPLIK & İLERLEME */}
      {activeSubTab === 'books' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', marginTop: '18px' }}>
          {[
            { title: 'Şu Anda Okunanlar', items: currentlyReadingList, type: 'reading' },
            { title: 'Tamamlananlar', items: completedBooksList, type: 'read' },
            { title: 'İstek Sepeti', items: wishlistItems, type: 'wish' }
          ].map(group => (
            <div key={group.title}>
              <h3 style={{ fontSize: '15.5px', fontWeight: 800, marginBottom: '12px' }}>
                {group.title} ({group.items.length})
              </h3>
              {group.items.length > 0 ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '12px' }}>
                  {group.items.map(item => (
                    <div
                      key={item.id}
                      onClick={() => openBook(item.book)}
                      style={{
                        display: 'flex',
                        gap: '12px',
                        padding: '12px',
                        borderRadius: '12px',
                        background: 'var(--ig-elevated)',
                        border: '1px solid var(--ig-border)',
                        cursor: 'pointer'
                      }}
                    >
                      <BookCover src={item.book.cover} title={item.book.title} style={{ width: '54px', height: '80px', borderRadius: '6px', flexShrink: 0 }} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: '13.5px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {item.book.title}
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--ig-text-2)' }}>{item.book.author}</div>
                        {group.type === 'reading' && (
                          <div style={{ fontSize: '11.5px', color: 'var(--ig-blue)', fontWeight: 700, marginTop: '6px' }}>
                            {item.currentPage} / {item.book.pages} sayfa
                          </div>
                        )}
                      </div>
                      {isOwnProfile && (
                        <button
                          className="btn-ghost btn-sm"
                          style={{ color: '#ef4444', alignSelf: 'flex-start' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (group.type === 'wish') removeFromWishlist(item.book.id);
                            else removeUserBook(item.book.id);
                          }}
                          title="Listeden kaldır"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ padding: '18px', borderRadius: '12px', background: 'var(--ig-elevated)', border: '1px solid var(--ig-border)', color: 'var(--ig-text-2)', fontSize: '13px' }}>
                  Bu rafta henüz kitap bulunmuyor.
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* SEKME 4: OKUMA TAKVİMİ */}
      {activeSubTab === 'calendar' && (
        <div style={{ marginTop: '18px' }}>
          <ReadingGoalCalendar user={targetUser} />
        </div>
      )}

      {/* SEKME 5: KAYDEDİLENLER */}
      {activeSubTab === 'saved' && (
        <div style={{ marginTop: '18px', maxWidth: '600px', marginInline: 'auto' }}>
          {savedPosts.length > 0 ? (
            savedPosts.map(p => <PostCard key={p.id} post={p} />)
          ) : (
            <div style={{ textAlign: 'center', padding: '44px 20px', color: 'var(--ig-text-2)' }}>
              <Bookmark size={36} style={{ opacity: 0.4, margin: '0 auto 10px' }} />
              <p style={{ margin: 0 }}>Kaydedilen gönderi yok. Akıştaki kaydet ikonuna dokunarak koleksiyon oluşturabilirsin.</p>
            </div>
          )}
        </div>
      )}

      {/* Grid Gönderi Detay Modalı */}
      <Modal
        isOpen={!!selectedGridPost}
        onClose={() => setSelectedGridPost(null)}
        title="Gönderi Detayı"
        maxWidth="620px"
      >
        {selectedGridPost && <PostCard post={selectedGridPost} />}
      </Modal>

      <FollowListModal
        isOpen={followModal.isOpen}
        onClose={() => setFollowModal(prev => ({ ...prev, isOpen: false }))}
        title={followModal.title}
        userIds={followModal.userIds}
      />
    </div>
  );
};
