import React, { useState } from 'react';
import { Sparkles, Image, BookOpen } from 'lucide-react';
import { Modal } from '../common/Modal';
import { useApp } from '../../context/AppContext';
import { AESTHETIC_BACKDROPS } from '../../data/richContentData';
import { generatePostWithAI } from '../../services/aiService';

export const CreateStoryModal = ({ isOpen, onClose }) => {
  const { books, addStory } = useApp();
  const [selectedBookId, setSelectedBookId] = useState(books[0]?.id || '');
  const [title, setTitle] = useState('Bugünkü Okuma Molam');
  const [quote, setQuote] = useState('');
  const [backdropIdx, setBackdropIdx] = useState(0);
  const [aiLoading, setAiLoading] = useState(false);

  const selectedBook = books.find(b => b.id === selectedBookId);
  const backdrop = AESTHETIC_BACKDROPS[backdropIdx] || AESTHETIC_BACKDROPS[0];

  const handleAIGenerate = async () => {
    setAiLoading(true);
    try {
      const res = await generatePostWithAI({
        book: selectedBook,
        tone: 'siirsel',
        promptHint: title
      });
      if (res?.quote) setQuote(res.quote);
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    addStory({
      bookId: selectedBookId || null,
      title: title.trim() || 'Okuma Hikayesi',
      subtitle: selectedBook ? `${selectedBook.title} · ${selectedBook.author}` : 'Kenar Okuma Günlüğü',
      quote: quote.trim() || '“Sayfaların arasında sakin bir nefes.”',
      backdrop: backdrop.image,
      gradient: backdrop.gradient
    });
    setQuote('');
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Yeni Okuma Hikayesi Paylaş" maxWidth="520px">
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {/* Canlı Önizleme Kartı */}
        <div
          style={{
            position: 'relative',
            borderRadius: '16px',
            padding: '22px',
            minHeight: '190px',
            background: backdrop.gradient,
            color: '#fff',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between'
          }}
        >
          <img
            src={backdrop.image}
            alt=""
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.35 }}
          />
          <div style={{ position: 'relative', zIndex: 1 }}>
            <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 9px', borderRadius: '999px', background: 'rgba(255,255,255,0.2)' }}>
              📖 Hikaye Önizleme
            </span>
            <h4 style={{ margin: '8px 0 4px', color: '#fff', fontSize: '17px' }}>{title || 'Hikaye Başlığı'}</h4>
            {selectedBook && (
              <div style={{ fontSize: '12px', opacity: 0.85 }}>{selectedBook.title} — {selectedBook.author}</div>
            )}
          </div>
          <div style={{ position: 'relative', zIndex: 1, fontFamily: 'var(--font-serif)', fontStyle: 'italic', fontSize: '14.5px', background: 'rgba(0,0,0,0.35)', padding: '12px', borderRadius: '12px' }}>
            {quote || '“Alıntı veya kenar notunuz burada görünecek...”'}
          </div>
        </div>

        {/* Arka Plan Seçici */}
        <div>
          <label style={{ fontSize: '12.5px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
            <Image size={14} /> Atmosfer Teması Seç
          </label>
          <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
            {AESTHETIC_BACKDROPS.map((bg, idx) => (
              <button
                type="button"
                key={bg.id}
                onClick={() => setBackdropIdx(idx)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '999px',
                  fontSize: '12px',
                  fontWeight: 600,
                  border: idx === backdropIdx ? '2px solid var(--ig-blue, #0095F6)' : '1px solid var(--ig-border)',
                  background: idx === backdropIdx ? 'rgba(0, 149, 246, 0.12)' : 'var(--bg-surface-elevated)',
                  color: 'var(--text-main)',
                  whiteSpace: 'nowrap'
                }}
              >
                {bg.name}
              </button>
            ))}
          </div>
        </div>

        {/* Kitap Seçimi */}
        <div>
          <label style={{ fontSize: '12.5px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
            <BookOpen size={14} /> İlgili Kitap
          </label>
          <select value={selectedBookId} onChange={(e) => setSelectedBookId(e.target.value)} style={{ width: '100%' }}>
            <option value="">-- Kitap seçilmedi --</option>
            {books.slice(0, 60).map(b => (
              <option key={b.id} value={b.id}>{b.title} — {b.author}</option>
            ))}
          </select>
        </div>

        <input
          type="text"
          placeholder="Hikaye başlığı (örn: Gece Okuması)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
            <label style={{ fontSize: '12.5px', fontWeight: 600 }}>Alıntı veya Düşünce</label>
            <button
              type="button"
              onClick={handleAIGenerate}
              disabled={aiLoading}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '12px',
                fontWeight: 700,
                padding: '4px 10px',
                borderRadius: '999px',
                background: 'linear-gradient(135deg, #06b6d4, #6366f1)',
                color: '#fff',
                border: 'none'
              }}
            >
              <Sparkles size={13} />
              {aiLoading ? 'AI Yazıyor...' : 'AI ile Alıntı Üret'}
            </button>
          </div>
          <textarea
            rows={3}
            placeholder="Altını çizdiğin bir cümleyi yaz..."
            value={quote}
            onChange={(e) => setQuote(e.target.value)}
            style={{ width: '100%' }}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>İptal</button>
          <button type="submit" className="btn btn-primary">Hikayeyi Paylaş</button>
        </div>
      </form>
    </Modal>
  );
};
