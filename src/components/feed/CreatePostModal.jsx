import React, { useState } from 'react';
import { Book, Star, AlertTriangle, Sparkles, Image, MapPin } from 'lucide-react';
import { Modal } from '../common/Modal';
import { useApp } from '../../context/AppContext';
import { AESTHETIC_BACKDROPS } from '../../data/richContentData';
import { generatePostWithAI, detectSpoilerRisk } from '../../services/aiService';
import { getUserAvatar } from '../../utils/avatarUtils';

export const CreatePostModal = () => {
  const {
    isCreatePostOpen,
    setIsCreatePostOpen,
    createPost,
    books,
    userBooks,
    currentUser
  } = useApp();

  const [content, setContent] = useState('');
  const [quoteSnippet, setQuoteSnippet] = useState('');
  const [selectedBookId, setSelectedBookId] = useState('');
  const [includeProgress, setIncludeProgress] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [rating, setRating] = useState(0);
  const [isSpoiler, setIsSpoiler] = useState(false);
  const [spoilerText, setSpoilerText] = useState('');
  const [backdropUrl, setBackdropUrl] = useState(AESTHETIC_BACKDROPS[0].image);
  const [locationTag, setLocationTag] = useState('');
  const [hashtagsText, setHashtagsText] = useState('#KenarOkumaları #KitapKulübü');
  const [aiTone, setAiTone] = useState('instagram');
  const [aiLoading, setAiLoading] = useState(false);

  const selectedBook = books.find(b => b.id === selectedBookId);
  const spoilerScan = detectSpoilerRisk(content);

  const handleBookChange = (bookId) => {
    setSelectedBookId(bookId);
    if (bookId) {
      const ub = userBooks.find(u => u.bookId === bookId && u.userId === currentUser.id);
      if (ub && ub.currentPage) {
        setCurrentPage(ub.currentPage);
        setIncludeProgress(true);
      }
    } else {
      setIncludeProgress(false);
    }
  };

  const handleAIGenerate = async () => {
    setAiLoading(true);
    try {
      const draft = await generatePostWithAI({
        book: selectedBook,
        tone: aiTone,
        promptHint: content
      });
      setContent(draft.caption);
      if (draft.quote) setQuoteSnippet(draft.quote);
      if (draft.hashtags?.length) setHashtagsText(draft.hashtags.join(' '));
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!content.trim() && !spoilerText.trim()) return;

    const hashtags = hashtagsText
      .split(/\s+/)
      .filter(Boolean)
      .map(t => (t.startsWith('#') ? t : `#${t}`));

    createPost({
      content,
      bookId: selectedBookId || null,
      imageUrl: backdropUrl.trim() || null,
      mediaType: 'carousel',
      quoteSnippet: quoteSnippet.trim(),
      hashtags,
      locationTag: locationTag.trim(),
      pageProgress:
        selectedBookId && includeProgress && selectedBook
          ? { current: Math.min(currentPage, selectedBook.pages), total: selectedBook.pages }
          : null,
      rating: rating > 0 ? rating : null,
      isSpoiler,
      spoilerText: isSpoiler ? spoilerText : ''
    });

    setContent('');
    setQuoteSnippet('');
    setSelectedBookId('');
    setIncludeProgress(false);
    setRating(0);
    setIsSpoiler(false);
    setSpoilerText('');
    setLocationTag('');
  };

  return (
    <Modal
      isOpen={isCreatePostOpen}
      onClose={() => setIsCreatePostOpen(false)}
      title="Yeni Instagram Gönderisi & AI Stüdyosu"
      maxWidth="590px"
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {/* Yazar Önizleme + AI Ton Seçici */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <img
              src={getUserAvatar(currentUser)}
              alt={currentUser?.fullName}
              style={{ width: '38px', height: '38px', borderRadius: '50%', objectFit: 'cover' }}
            />
            <div>
              <div style={{ fontWeight: 700, fontSize: '14px' }}>{currentUser?.username}</div>
              <div style={{ fontSize: '11.5px', color: 'var(--ig-text-2)' }}>Kenar Akışı</div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <select
              value={aiTone}
              onChange={(e) => setAiTone(e.target.value)}
              style={{ padding: '6px 10px', fontSize: '12px', borderRadius: '999px' }}
            >
              <option value="instagram">Instagram Samimi</option>
              <option value="siirsel">Şiirsel & Lirik</option>
              <option value="elestirel">Eleştirel Analiz</option>
              <option value="spoilersiz">Spoilersız Tavsiye</option>
            </select>

            <button
              type="button"
              onClick={handleAIGenerate}
              disabled={aiLoading}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '7px 12px',
                borderRadius: '999px',
                background: 'linear-gradient(135deg, #06b6d4, #6366f1)',
                color: '#fff',
                border: 'none',
                fontSize: '12px',
                fontWeight: 700
              }}
            >
              <Sparkles size={13} />
              <span>{aiLoading ? 'AI Yazıyor...' : 'AI ile Oluştur'}</span>
            </button>
          </div>
        </div>

        {/* Kitap Seçimi */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label style={{ fontSize: '12.5px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Book size={15} color="var(--ig-blue)" /> Kitap Bağla
          </label>
          <select value={selectedBookId} onChange={(e) => handleBookChange(e.target.value)} style={{ width: '100%' }}>
            <option value="">-- Bir kitap seçin (isteğe bağlı) --</option>
            {books.slice(0, 80).map(b => (
              <option key={b.id} value={b.id}>
                {b.title} — {b.author}
              </option>
            ))}
          </select>
        </div>

        {/* Görsel Atmosfer Seçici */}
        <div>
          <label style={{ fontSize: '12.5px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
            <Image size={15} /> Görsel Kart Arka Planı
          </label>
          <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
            {AESTHETIC_BACKDROPS.map(bg => (
              <button
                type="button"
                key={bg.id}
                onClick={() => setBackdropUrl(bg.image)}
                style={{
                  padding: '5px 11px',
                  borderRadius: '999px',
                  fontSize: '12px',
                  fontWeight: 600,
                  border: backdropUrl === bg.image ? '2px solid var(--ig-blue)' : '1px solid var(--ig-border)',
                  background: backdropUrl === bg.image ? 'rgba(0, 149, 246, 0.12)' : 'var(--ig-surface-alt)',
                  color: 'var(--ig-text)',
                  whiteSpace: 'nowrap'
                }}
              >
                {bg.name}
              </button>
            ))}
          </div>
        </div>

        {/* Açıklama Metni */}
        <textarea
          rows={3}
          placeholder="Bugün ne okuyorsun? Düşüncelerini, hislerini paylaş..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          style={{ width: '100%', resize: 'vertical' }}
        />

        {/* Canlı AI Spoiler Risk Uyarısı */}
        {spoilerScan.isRisk && !isSpoiler && (
          <div
            style={{
              padding: '9px 12px',
              borderRadius: '10px',
              background: 'rgba(245, 158, 11, 0.14)',
              border: '1px solid rgba(245, 158, 11, 0.35)',
              fontSize: '12.5px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px'
            }}
          >
            <span>✨ {spoilerScan.suggestion}</span>
            <button
              type="button"
              onClick={() => setIsSpoiler(true)}
              style={{
                padding: '5px 10px',
                borderRadius: '999px',
                background: '#f59e0b',
                color: '#000',
                fontWeight: 700,
                fontSize: '11.5px',
                border: 'none',
                whiteSpace: 'nowrap'
              }}
            >
              Kalkanı Aç
            </button>
          </div>
        )}

        {/* Görsel Kart Üstü Alıntı & Konum */}
        <input
          type="text"
          placeholder="Görsel kartın üzerinde vurgulanacak alıntı cümlesi (isteğe bağlı)"
          value={quoteSnippet}
          onChange={(e) => setQuoteSnippet(e.target.value)}
        />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div style={{ position: 'relative' }}>
            <MapPin size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--ig-text-2)' }} />
            <input
              type="text"
              placeholder="Konum (örn: Kadıköy Okuma Köşesi)"
              value={locationTag}
              onChange={(e) => setLocationTag(e.target.value)}
              style={{ width: '100%', paddingLeft: '30px', fontSize: '13px' }}
            />
          </div>
          <input
            type="text"
            placeholder="#etiketler"
            value={hashtagsText}
            onChange={(e) => setHashtagsText(e.target.value)}
            style={{ width: '100%', fontSize: '13px' }}
          />
        </div>

        {/* Seçili Kitap İlerleme & Puan */}
        {selectedBook && (
          <div style={{ background: 'var(--ig-surface-alt)', padding: '10px 12px', borderRadius: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px' }}>
              <input
                type="checkbox"
                checked={includeProgress}
                onChange={(e) => setIncludeProgress(e.target.checked)}
              />
              Okuma ilerlememi göster
            </label>
            {includeProgress && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px' }}>
                <span>Sayfa:</span>
                <input
                  type="number"
                  min={1}
                  max={selectedBook.pages}
                  value={currentPage}
                  onChange={(e) => setCurrentPage(parseInt(e.target.value, 10) || 0)}
                  style={{ width: '80px', padding: '5px 8px' }}
                />
                <span>/ {selectedBook.pages}</span>
              </div>
            )}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '13px' }}>Puan:</span>
              {[1, 2, 3, 4, 5].map(star => (
                <Star
                  key={star}
                  size={18}
                  fill={star <= rating ? '#f59e0b' : 'transparent'}
                  color={star <= rating ? '#f59e0b' : 'var(--ig-text-2)'}
                  onClick={() => setRating(star === rating ? 0 : star)}
                  style={{ cursor: 'pointer' }}
                />
              ))}
            </div>
          </div>
        )}

        {/* Spoiler Koruması */}
        <div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', color: isSpoiler ? '#ef4444' : 'var(--ig-text-2)' }}>
            <input
              type="checkbox"
              checked={isSpoiler}
              onChange={(e) => setIsSpoiler(e.target.checked)}
            />
            <AlertTriangle size={15} />
            Spoiler (sürprizbozan) içeriyor
          </label>
          {isSpoiler && (
            <textarea
              rows={2}
              placeholder="Bulanıklaştırılacak spoiler metni..."
              value={spoilerText}
              onChange={(e) => setSpoilerText(e.target.value)}
              style={{ width: '100%', marginTop: '8px', borderColor: '#ef4444' }}
            />
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          <button type="button" className="btn btn-secondary" onClick={() => setIsCreatePostOpen(false)}>
            İptal
          </button>
          <button type="submit" className="btn btn-primary" disabled={!content.trim() && !spoilerText.trim()}>
            Gönderiyi Paylaş
          </button>
        </div>
      </form>
    </Modal>
  );
};
