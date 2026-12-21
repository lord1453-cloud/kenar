import React, { useState } from 'react';
import {
  Heart,
  MessageCircle,
  Send,
  Bookmark,
  Eye,
  EyeOff,
  Star,
  AlertTriangle,
  Plus,
  Check,
  Pin,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  MapPin
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BookCover } from '../common/BookCover';
import { generatePostAIInsight } from '../../services/aiService';

export const PostCard = ({ post }) => {
  const {
    users,
    books,
    currentUser,
    toggleLikePost,
    addComment,
    setSelectedBookId,
    setViewingUserId,
    setActiveTab,
    showToast,
    addToWishlist,
    isInWishlist,
    toggleSavePost,
    isPostSaved,
    stories,
    setActiveStoryId
  } = useApp();

  const [showSpoiler, setShowSpoiler] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [slideIdx, setSlideIdx] = useState(0);
  const [heartPop, setHeartPop] = useState(false);
  const [aiInsight, setAiInsight] = useState(post.aiTakeaway || '');
  const [showAiPanel, setShowAiPanel] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  const author = users.find(u => u.id === post.userId) || {
    fullName: 'Anonim Okur',
    username: 'anonim',
    avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&h=100&q=80'
  };

  const attachedBook = post.bookId ? books.find(b => b.id === post.bookId) : null;
  const isLiked = (post.likes || []).includes(currentUser?.id);
  const isSaved = isPostSaved(post.id);
  const inWishlist = attachedBook ? isInWishlist(attachedBook.id) : false;

  const isAdminAuthor = author.role === 'admin' || author.role === 'founder';
  const isAIAuthor = author.role === 'ai';
  const isAdminPost = post.isAnnouncement || post.isAdminNotice;

  const authorStory = stories.find(s => s.userId === author.id);

  // Instagram Çoklu Slayt Oluşturucu
  const slides = [];
  if (post.imageUrl || post.quoteSnippet || attachedBook) {
    slides.push({
      kind: 'visual',
      imageUrl:
        post.imageUrl ||
        'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=900&q=80',
      quote: post.quoteSnippet || post.content
    });
  }
  if (attachedBook) {
    slides.push({
      kind: 'book',
      book: attachedBook
    });
  }
  if (post.aiTakeaway) {
    slides.push({
      kind: 'ai',
      text: post.aiTakeaway
    });
  }

  const handleAuthorClick = () => {
    if (isAdminAuthor && (!currentUser || currentUser.id !== author.id)) {
      showToast('Yönetici profili gizlidir. Yöneticiler yalnızca ana akışta ve bildirilerde görünür.', '🛡️');
      return;
    }
    setViewingUserId(author.id);
    setActiveTab('profile');
  };

  const handleAvatarClick = () => {
    if (authorStory) {
      setActiveStoryId(authorStory.id);
    } else {
      handleAuthorClick();
    }
  };

  const handleDoubleTap = () => {
    if (isAdminPost) return;
    if (!isLiked) {
      toggleLikePost(post.id);
    }
    setHeartPop(true);
    setTimeout(() => setHeartPop(false), 850);
  };

  const handleTriggerAIInsight = async () => {
    if (showAiPanel && aiInsight) {
      setShowAiPanel(false);
      return;
    }
    setShowAiPanel(true);
    if (!aiInsight) {
      setAiLoading(true);
      try {
        const res = await generatePostAIInsight(post, attachedBook);
        setAiInsight(res.text);
      } finally {
        setAiLoading(false);
      }
    }
  };

  const handleCommentSubmit = (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    addComment(post.id, commentText);
    setCommentText('');
    setShowComments(true);
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(`${window.location.origin}/#post-${post.id}`);
      showToast('Gönderi bağlantısı kopyalandı!', '🔗');
    }
  };

  const ringClass = isAIAuthor ? 'ai' : author.role === 'author' ? 'author' : '';
  const firstLiker = post.likes?.length > 0 ? users.find(u => u.id === post.likes[0]) : null;

  return (
    <article className="ig-post-card">
      {/* Sabitlenmiş Duyuru Şeridi */}
      {post.isAnnouncement && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '8px 14px',
            background: 'rgba(245, 158, 11, 0.12)',
            borderBottom: '1px solid rgba(245, 158, 11, 0.22)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#d97706', fontSize: '12px', fontWeight: 700 }}>
            <Pin size={13} />
            <span>Kulüp Duyurusu & Topluluk Kuralı</span>
          </div>
          <span className="badge-announcement">Sabitlendi</span>
        </div>
      )}

      {/* 1. Instagram Post Header */}
      <div className="ig-post-header">
        <div className="ig-post-user">
          <div
            className={`ig-post-avatar-ring ${ringClass}`}
            onClick={handleAvatarClick}
            title={authorStory ? 'Hikayeyi izle' : author.fullName}
          >
            <img
              src={
                author.avatar ||
                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&h=200&q=80'
              }
              alt={author.fullName}
              style={{ filter: author.isBlurred ? 'blur(5px)' : 'none' }}
            />
          </div>

          <div style={{ minWidth: 0 }} onClick={handleAuthorClick}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 700, fontSize: '13.5px', color: 'var(--ig-text)' }}>
                {author.username || author.fullName}
              </span>

              {author.role === 'author' && (
                <span className="badge-author" style={{ fontSize: '10.5px', padding: '2px 6px' }}>
                  ★ Yazar
                </span>
              )}
              {isAIAuthor && (
                <span
                  style={{
                    fontSize: '10.5px',
                    fontWeight: 700,
                    padding: '2px 7px',
                    borderRadius: '999px',
                    background: 'linear-gradient(135deg, #06b6d4, #6366f1)',
                    color: '#fff'
                  }}
                >
                  ✨ AI Küratör
                </span>
              )}
              {isAdminAuthor && (
                <span className="badge-admin" style={{ fontSize: '10.5px', padding: '2px 6px' }}>
                  ★ {author.role === 'founder' ? 'Kurucu' : 'Yönetici'}
                </span>
              )}

              <span style={{ fontSize: '12px', color: 'var(--ig-text-2)' }}>• {post.timestamp}</span>
            </div>

            {(post.locationTag || attachedBook) && (
              <div
                style={{
                  fontSize: '11.5px',
                  color: 'var(--ig-text-2)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}
              >
                <MapPin size={11} />
                <span>{post.locationTag || `${attachedBook?.title} • ${attachedBook?.author}`}</span>
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          {post.isSpoiler && (
            <span className="badge badge-spoiler" style={{ fontSize: '11px', padding: '3px 8px' }}>
              <AlertTriangle size={11} /> Spoiler
            </span>
          )}
          <button
            className="ig-action-icon-btn"
            onClick={() => (attachedBook ? setSelectedBookId(attachedBook.id) : handleShare())}
            title="Seçenekler / Kitap Detayı"
          >
            <MoreHorizontal size={18} />
          </button>
        </div>
      </div>

      {/* 2. Instagram Visual Media Stage (Carousel + Double-tap Heart) */}
      {slides.length > 0 && !isAdminPost && (
        <div className="ig-post-media" onDoubleClick={handleDoubleTap}>
          {heartPop && (
            <div className="ig-double-tap-heart">
              <Heart size={92} fill="#ff3040" color="#ff3040" />
            </div>
          )}

          {/* SLAYT 1: Görsel + Alıntı Estetiği */}
          {slides[slideIdx]?.kind === 'visual' && (
            <div style={{ position: 'relative', width: '100%', height: '100%' }}>
              <img
                src={slides[slideIdx].imageUrl}
                alt={attachedBook?.title || 'Okuma gönderisi'}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background:
                    'linear-gradient(180deg, rgba(0,0,0,0.18) 0%, rgba(0,0,0,0.38) 45%, rgba(0,0,0,0.86) 100%)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  padding: '18px'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  {attachedBook ? (
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedBookId(attachedBook.id);
                      }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                        background: 'rgba(0,0,0,0.58)',
                        backdropFilter: 'blur(10px)',
                        padding: '6px 10px 6px 6px',
                        borderRadius: '10px',
                        border: '1px solid rgba(255,255,255,0.2)',
                        cursor: 'pointer',
                        color: '#fff'
                      }}
                    >
                      <BookCover
                        src={attachedBook.cover}
                        title={attachedBook.title}
                        style={{ width: '26px', height: '38px', borderRadius: '4px' }}
                      />
                      <div style={{ textAlign: 'left' }}>
                        <div style={{ fontSize: '12px', fontWeight: 700, lineHeight: 1.2 }}>{attachedBook.title}</div>
                        <div style={{ fontSize: '10.5px', opacity: 0.8 }}>{attachedBook.author}</div>
                      </div>
                    </div>
                  ) : (
                    <span />
                  )}

                  {post.rating && (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '5px 10px',
                        borderRadius: '999px',
                        background: 'rgba(0,0,0,0.62)',
                        color: '#fbbf24',
                        fontSize: '12px',
                        fontWeight: 700
                      }}
                    >
                      <Star size={12} fill="#fbbf24" color="#fbbf24" />
                      {post.rating}.0
                    </span>
                  )}
                </div>

                {/* Alıntı Tipografisi */}
                <div
                  style={{
                    background: 'rgba(15, 15, 20, 0.56)',
                    backdropFilter: 'blur(12px)',
                    border: '1px solid rgba(255, 255, 255, 0.16)',
                    borderRadius: '16px',
                    padding: '16px 18px',
                    color: '#fff'
                  }}
                >
                  <p
                    style={{
                      margin: 0,
                      fontFamily: 'var(--font-serif)',
                      fontSize: '15.5px',
                      lineHeight: 1.55,
                      fontStyle: 'italic'
                    }}
                  >
                    {slides[slideIdx].quote}
                  </p>
                  {post.pageProgress && (
                    <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '11.5px', opacity: 0.9 }}>
                      <div style={{ flex: 1, height: '4px', background: 'rgba(255,255,255,0.22)', borderRadius: '999px', overflow: 'hidden' }}>
                        <div
                          style={{
                            width: `${Math.min(100, Math.round((post.pageProgress.current / post.pageProgress.total) * 100))}%`,
                            height: '100%',
                            background: 'linear-gradient(90deg, #f59e0b, #10b981)'
                          }}
                        />
                      </div>
                      <span>
                        {post.pageProgress.current}/{post.pageProgress.total} sf.
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* SLAYT 2: Kitap Vitrini */}
          {slides[slideIdx]?.kind === 'book' && (
            <div
              style={{
                width: '100%',
                height: '100%',
                background: 'linear-gradient(145deg, #18181b 0%, #27272a 60%, #1e1b4b 100%)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '24px',
                color: '#fff',
                textAlign: 'center',
                gap: '14px'
              }}
            >
              <BookCover
                src={slides[slideIdx].book.cover}
                title={slides[slideIdx].book.title}
                style={{
                  width: '140px',
                  height: '205px',
                  borderRadius: '10px',
                  boxShadow: '0 18px 40px rgba(0,0,0,0.55)',
                  cursor: 'pointer'
                }}
                onClick={() => setSelectedBookId(slides[slideIdx].book.id)}
              />
              <div>
                <div style={{ fontSize: '11.5px', opacity: 0.72, textTransform: 'uppercase', letterSpacing: '0.6px' }}>
                  {slides[slideIdx].book.genre} • {slides[slideIdx].book.pages} Sayfa
                </div>
                <h4 style={{ margin: '4px 0 2px', fontSize: '18px', fontWeight: 800, color: '#fff' }}>
                  {slides[slideIdx].book.title}
                </h4>
                <div style={{ fontSize: '13.5px', opacity: 0.85 }}>{slides[slideIdx].book.author}</div>
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    addToWishlist(slides[slideIdx].book.id);
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 14px',
                    borderRadius: '999px',
                    background: inWishlist ? '#10b981' : '#0095f6',
                    color: '#fff',
                    border: 'none',
                    fontWeight: 700,
                    fontSize: '12.5px'
                  }}
                >
                  {inWishlist ? <Check size={14} /> : <Plus size={14} />}
                  {inWishlist ? 'İstek Sepetinde' : 'Sepete Ekle'}
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedBookId(slides[slideIdx].book.id);
                  }}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '999px',
                    background: 'rgba(255,255,255,0.16)',
                    color: '#fff',
                    border: '1px solid rgba(255,255,255,0.25)',
                    fontWeight: 600,
                    fontSize: '12.5px'
                  }}
                >
                  Detay & AI Özet
                </button>
              </div>
            </div>
          )}

          {/* SLAYT 3: Yapay Zeka Edebi İçgörü */}
          {slides[slideIdx]?.kind === 'ai' && (
            <div
              style={{
                width: '100%',
                height: '100%',
                background: 'linear-gradient(145deg, #0f172a 0%, #312e81 55%, #581c87 100%)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                padding: '28px',
                color: '#fff',
                gap: '14px'
              }}
            >
              <span
                style={{
                  alignSelf: 'flex-start',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '5px 12px',
                  borderRadius: '999px',
                  background: 'rgba(56, 189, 248, 0.2)',
                  border: '1px solid rgba(56, 189, 248, 0.4)',
                  color: '#7dd3fc',
                  fontSize: '12px',
                  fontWeight: 700
                }}
              >
                <Sparkles size={14} /> Kenar AI Edebi İçgörü
              </span>
              <p style={{ margin: 0, fontSize: '16px', lineHeight: 1.6, fontWeight: 500 }}>
                {slides[slideIdx].text}
              </p>
              <div style={{ fontSize: '12px', opacity: 0.72 }}>
                Kitap kataloğu, temalar ve okur eğilimlerinden otomatik derlendi.
              </div>
            </div>
          )}

          {/* Carousel Navigasyon Okları & Noktalar */}
          {slides.length > 1 && (
            <>
              {slideIdx > 0 && (
                <button
                  className="ig-carousel-arrow prev"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSlideIdx(i => i - 1);
                  }}
                >
                  <ChevronLeft size={17} />
                </button>
              )}
              {slideIdx < slides.length - 1 && (
                <button
                  className="ig-carousel-arrow next"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSlideIdx(i => i + 1);
                  }}
                >
                  <ChevronRight size={17} />
                </button>
              )}
              <div className="ig-carousel-dots">
                {slides.map((_, i) => (
                  <span key={i} className={`ig-carousel-dot ${i === slideIdx ? 'active' : ''}`} />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Spoiler Korumalı Metin Alanı (varsa) */}
      {post.isSpoiler && (
        <div className="spoiler-container" style={{ margin: '10px 14px 4px' }}>
          <div className={!showSpoiler ? 'spoiler-blurred' : ''} style={{ padding: '10px', fontSize: '13.5px' }}>
            {post.spoilerText || 'Kitabın dönüm noktaları hakkında kritik detaylar içerir.'}
          </div>
          {!showSpoiler && (
            <div className="spoiler-overlay-card">
              <span className="spoiler-warning-title">
                <AlertTriangle size={16} /> Spoiler içeriyor
              </span>
              <button className="btn btn-secondary btn-sm" onClick={() => setShowSpoiler(true)}>
                <Eye size={14} /> Göster
              </button>
            </div>
          )}
          {showSpoiler && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowSpoiler(false)}>
                <EyeOff size={13} /> Gizle
              </button>
            </div>
          )}
        </div>
      )}

      {/* 3. Instagram Aksiyon Çubuğu */}
      <div className="ig-post-actions">
        {isAdminPost ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: 'var(--ig-text-2)' }}>
            <span className="badge-admin" style={{ fontSize: '11px', padding: '3px 8px' }}>Resmi Bildiri</span>
            <span>Yoruma kapalıdır</span>
          </div>
        ) : (
          <div className="ig-post-actions-left">
            <button
              className={`ig-action-icon-btn ${isLiked ? 'liked' : ''}`}
              onClick={() => toggleLikePost(post.id)}
              aria-label="Beğen"
            >
              <Heart size={23} fill={isLiked ? '#ff3040' : 'none'} color={isLiked ? '#ff3040' : 'currentColor'} />
            </button>

            <button
              className="ig-action-icon-btn"
              onClick={() => setShowComments(prev => !prev)}
              aria-label="Yorum Yap"
            >
              <MessageCircle size={23} />
            </button>

            <button className="ig-action-icon-btn" onClick={handleShare} aria-label="Paylaş">
              <Send size={21} />
            </button>

            <button
              onClick={handleTriggerAIInsight}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '4px 10px',
                borderRadius: '999px',
                background: showAiPanel ? 'linear-gradient(135deg, #06b6d4, #6366f1)' : 'var(--ig-surface-alt)',
                color: showAiPanel ? '#fff' : 'var(--ig-text)',
                fontSize: '11.5px',
                fontWeight: 700,
                border: '1px solid var(--ig-border-soft)'
              }}
              title="Yapay Zeka ile Analiz Et"
            >
              <Sparkles size={13} />
              <span>AI Analiz</span>
            </button>
          </div>
        )}

        <button
          className="ig-action-icon-btn"
          onClick={() => toggleSavePost(post.id)}
          aria-label="Kaydet"
          title={isSaved ? 'Kaydedilenlerden çıkar' : 'Koleksiyona kaydet'}
        >
          <Bookmark size={22} fill={isSaved ? 'currentColor' : 'none'} />
        </button>
      </div>

      {/* 4. Beğeni Özeti, Açıklama, Etiketler & AI Paneli */}
      <div className="ig-post-body">
        {!isAdminPost && (
          <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--ig-text)' }}>
            {firstLiker ? (
              <span>
                <strong>{firstLiker.username}</strong>
                {post.likes.length > 1 ? ` ve ${(post.likes.length - 1).toLocaleString('tr-TR')} diğer kişi` : ''} beğendi
              </span>
            ) : (
              <span>{(post.likes || []).length} beğeni</span>
            )}
          </div>
        )}

        <div style={{ fontSize: '13.8px', lineHeight: 1.5, color: 'var(--ig-text)' }}>
          <strong style={{ marginRight: '6px', cursor: 'pointer' }} onClick={handleAuthorClick}>
            {author.username || author.fullName}
          </strong>
          <span>{post.content}</span>
        </div>

        {/* Hashtags */}
        {post.hashtags && post.hashtags.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '2px' }}>
            {post.hashtags.map((tag, i) => (
              <span key={i} style={{ fontSize: '12.5px', color: 'var(--ig-blue)', fontWeight: 500 }}>
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Anlık AI Analiz Kutusu */}
        {showAiPanel && (
          <div
            style={{
              marginTop: '6px',
              padding: '10px 12px',
              borderRadius: '12px',
              background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.1), rgba(99, 102, 241, 0.12))',
              border: '1px solid rgba(99, 102, 241, 0.28)',
              fontSize: '12.8px',
              lineHeight: 1.5,
              color: 'var(--ig-text)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, color: '#6366f1', marginBottom: '4px' }}>
              <Sparkles size={13} />
              <span>Kenar Yapay Zeka Yorumu</span>
            </div>
            {aiLoading ? 'Edebi bağlam analiz ediliyor...' : aiInsight}
          </div>
        )}

        {/* Yorumları Aç */}
        {!isAdminPost && (
          <button
            onClick={() => setShowComments(prev => !prev)}
            style={{
              background: 'none',
              border: 'none',
              padding: '2px 0',
              textAlign: 'left',
              color: 'var(--ig-text-2)',
              fontSize: '13px',
              cursor: 'pointer'
            }}
          >
            {post.comments.length > 0
              ? showComments
                ? 'Yorumları gizle'
                : `${post.comments.length} yorumun tümünü gör`
              : 'İlk yorumu ekle'}
          </button>
        )}

        {!isAdminPost && showComments && post.comments.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '4px' }}>
            {post.comments.map(comment => {
              const cu = users.find(u => u.id === comment.userId) || { fullName: 'Okur', username: 'okur' };
              return (
                <div key={comment.id} style={{ fontSize: '13px', lineHeight: 1.4 }}>
                  <strong
                    style={{ marginRight: '6px', cursor: 'pointer' }}
                    onClick={() => {
                      setViewingUserId(cu.id);
                      setActiveTab('profile');
                    }}
                  >
                    {cu.username || cu.fullName}
                  </strong>
                  <span>{comment.text}</span>
                  <span style={{ fontSize: '11px', color: 'var(--ig-text-2)', marginLeft: '6px' }}>
                    {comment.timestamp}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 5. Instagram Satır İçi Yorum Çubuğu */}
      {!isAdminPost && (
        <form className="ig-comment-bar" onSubmit={handleCommentSubmit}>
          <input
            type="text"
            placeholder="Yorum ekle..."
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
          />
          <button type="submit" className="ig-comment-submit" disabled={!commentText.trim()}>
            Paylaş
          </button>
        </form>
      )}
    </article>
  );
};
