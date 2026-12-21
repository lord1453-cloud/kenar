import React, { useState, useMemo } from 'react';
import {
  Search,
  Sparkles,
  Grid,
  Folder,
  BookOpen,
  Star,
  Heart,
  Plus,
  Check
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { FEATURED_COVERS } from '../../data/featuredBooksCovers';
import { BookCover } from '../common/BookCover';
import { semanticSearchBooks } from '../../services/aiService';

export const ResearchView = () => {
  const { openFolder, books, posts, setSelectedBookId, addToWishlist, isInWishlist, setActiveTab } = useApp();

  const [viewMode, setViewMode] = useState('explore'); // 'explore' | 'folders'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChip, setSelectedChip] = useState('all');

  const folderCategories = [
    {
      id: 'top100',
      name: 'Bu Yılın En Çok Okunanları',
      count: '100 kitap',
      tabColor: '#F6D3D9',
      flapColor: '#F6D3D9',
      books: [
        { cover: FEATURED_COVERS.gece_yarisi.cover, title: FEATURED_COVERS.gece_yarisi.title },
        { cover: FEATURED_COVERS.atomik_aliskanliklar.cover, title: FEATURED_COVERS.atomik_aliskanliklar.title },
        { cover: FEATURED_COVERS.simyaci.cover, title: FEATURED_COVERS.simyaci.title }
      ]
    },
    {
      id: 'turk',
      name: 'Türk Edebiyatı',
      count: '64 kitap',
      tabColor: '#CFE0D2',
      flapColor: '#CFE0D2',
      books: [
        { cover: FEATURED_COVERS.saatleri_ayarlama.cover, title: FEATURED_COVERS.saatleri_ayarlama.title },
        { cover: FEATURED_COVERS.kurk_mantolu.cover, title: FEATURED_COVERS.kurk_mantolu.title },
        { cover: FEATURED_COVERS.tutunamayanlar.cover, title: FEATURED_COVERS.tutunamayanlar.title }
      ]
    },
    {
      id: 'dunya',
      name: 'Dünya Klasikleri',
      count: '87 kitap',
      tabColor: '#F5DEC0',
      flapColor: '#F5DEC0',
      books: [
        { cover: FEATURED_COVERS.suc_ve_ceza.cover, title: FEATURED_COVERS.suc_ve_ceza.title },
        { cover: FEATURED_COVERS.kayip_zaman.cover, title: FEATURED_COVERS.kayip_zaman.title },
        { cover: FEATURED_COVERS.george_1984.cover, title: FEATURED_COVERS.george_1984.title }
      ]
    },
    {
      id: 'scifi',
      name: 'Bilim Kurgu & Fantastik',
      count: '52 kitap',
      tabColor: '#CFE3F2',
      flapColor: '#CFE3F2',
      books: [
        { cover: FEATURED_COVERS.dune.cover, title: FEATURED_COVERS.dune.title },
        { cover: FEATURED_COVERS.george_1984.cover, title: FEATURED_COVERS.george_1984.title },
        { cover: FEATURED_COVERS.korluk.cover, title: FEATURED_COVERS.korluk.title }
      ]
    },
    {
      id: 'gelisim',
      name: 'Kişisel Gelişim',
      count: '31 kitap',
      tabColor: '#F5E7B8',
      flapColor: '#F5E7B8',
      books: [
        { cover: FEATURED_COVERS.atomik_aliskanliklar.cover, title: FEATURED_COVERS.atomik_aliskanliklar.title },
        { cover: FEATURED_COVERS.simyaci.cover, title: FEATURED_COVERS.simyaci.title },
        { cover: FEATURED_COVERS.gece_yarisi.cover, title: FEATURED_COVERS.gece_yarisi.title }
      ]
    },
    {
      id: 'siir',
      name: 'Felsefe & Şiir',
      count: '28 kitap',
      tabColor: '#E7D6F2',
      flapColor: '#E7D6F2',
      books: [
        { cover: FEATURED_COVERS.sessiz_ev.cover, title: FEATURED_COVERS.sessiz_ev.title },
        { cover: FEATURED_COVERS.beyaz_gece.cover, title: FEATURED_COVERS.beyaz_gece.title },
        { cover: FEATURED_COVERS.donusum.cover, title: FEATURED_COVERS.donusum.title }
      ]
    }
  ];

  // Akıllı AI doğal dil araması veya kategori filtresi
  const aiSearchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return semanticSearchBooks(searchQuery, books, 18);
  }, [searchQuery, books]);

  const displayedBooks = useMemo(() => {
    if (searchQuery.trim()) {
      return aiSearchResults.map(r => ({ ...r.book, aiReason: r.reason }));
    }
    const seen = new Set();
    return books
      .filter(b => {
        const key = (b.title || '').toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);

        if (selectedChip === 'all') return true;
        const txt = `${b.genre || ''} ${b.category || ''}`.toLowerCase();
        if (selectedChip === 'turk') return txt.includes('türk');
        if (selectedChip === 'klasik') return txt.includes('klasik');
        if (selectedChip === 'scifi') return txt.includes('bilim') || txt.includes('distopya') || txt.includes('fantastik');
        if (selectedChip === 'felsefe') return txt.includes('felsef') || txt.includes('psikoloji');
        if (selectedChip === 'kisa') return (b.pages || 300) <= 180;
        return true;
      })
      .slice(0, 24);
  }, [books, searchQuery, aiSearchResults, selectedChip]);

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto', padding: '16px 14px 84px' }}>
      {/* 1. Instagram Keşfet Arama Çubuğu (Yapay Zeka Destekli) */}
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '14px' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
          <Search size={17} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: 'var(--ig-text-2)' }} />
          <input
            type="text"
            placeholder='Doğal dille ara: "kısa hüzünlü türk romanı", "dune", "felsefe"...'
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '10px 14px 10px 42px',
              borderRadius: '12px',
              background: 'var(--ig-surface-alt)',
              border: '1px solid var(--ig-border)'
            }}
          />
        </div>

        <button
          onClick={() => setActiveTab('ai')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '10px 14px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #06b6d4, #6366f1)',
            color: '#fff',
            border: 'none',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          <Sparkles size={15} />
          <span>AI Kitap Falı</span>
        </button>
      </div>

      {/* 2. Görünüm Değiştirici & Kategori Çipleri */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '16px' }}>
        <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '2px' }}>
          {[
            { id: 'all', label: 'Tümü' },
            { id: 'turk', label: 'Türk Edebiyatı' },
            { id: 'klasik', label: 'Dünya Klasikleri' },
            { id: 'scifi', label: 'Bilim Kurgu & Distopya' },
            { id: 'felsefe', label: 'Felsefe & Psikoloji' },
            { id: 'kisa', label: 'Tek Akşamlık (<180 sf)' }
          ].map(chip => (
            <button
              key={chip.id}
              onClick={() => {
                setSelectedChip(chip.id);
                setViewMode('explore');
              }}
              style={{
                padding: '6px 13px',
                borderRadius: '999px',
                border: '1px solid var(--ig-border)',
                background: selectedChip === chip.id && viewMode === 'explore' ? 'var(--ig-text)' : 'var(--ig-elevated)',
                color: selectedChip === chip.id && viewMode === 'explore' ? 'var(--ig-bg)' : 'var(--ig-text)',
                fontSize: '12.5px',
                fontWeight: 700,
                whiteSpace: 'nowrap',
                cursor: 'pointer'
              }}
            >
              {chip.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '6px', background: 'var(--ig-surface-alt)', padding: '3px', borderRadius: '10px', border: '1px solid var(--ig-border)' }}>
          <button
            onClick={() => setViewMode('explore')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '6px 11px',
              borderRadius: '8px',
              background: viewMode === 'explore' ? 'var(--ig-elevated)' : 'transparent',
              color: 'var(--ig-text)',
              fontSize: '12px',
              fontWeight: 700,
              border: 'none'
            }}
          >
            <Grid size={14} /> Mozaik
          </button>
          <button
            onClick={() => setViewMode('folders')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '6px 11px',
              borderRadius: '8px',
              background: viewMode === 'folders' ? 'var(--ig-elevated)' : 'transparent',
              color: 'var(--ig-text)',
              fontSize: '12px',
              fontWeight: 700,
              border: 'none'
            }}
          >
            <Folder size={14} /> 3D Klasörler
          </button>
        </div>
      </div>

      {/* AI Arama Eşleşme Başlığı */}
      {searchQuery.trim() && (
        <div style={{ marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#6366f1', fontWeight: 700 }}>
          <Sparkles size={15} />
          <span>
            Kenar Semantik Arama "{searchQuery}" için {displayedBooks.length} sonuç buldu
          </span>
        </div>
      )}

      {/* MOD A: INSTAGRAM KEŞFET 3-SÜTUN MOZAİK IZGARASI */}
      {viewMode === 'explore' && (
        <div className="ig-explore-mosaic">
          {displayedBooks.map((book, idx) => {
            const inWish = isInWishlist(book.id);
            const matchingPost = posts.find(p => p.bookId === book.id);
            return (
              <div
                key={book.id}
                className="ig-explore-tile"
                onClick={() => setSelectedBookId(book.id)}
                title={`${book.title} — ${book.author}`}
              >
                <BookCover
                  src={book.cover}
                  title={book.title}
                  alt={book.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />

                {/* Alt okuma rozeti */}
                <div
                  style={{
                    position: 'absolute',
                    left: '8px',
                    right: '8px',
                    bottom: '8px',
                    background: 'rgba(0,0,0,0.68)',
                    backdropFilter: 'blur(6px)',
                    borderRadius: '8px',
                    padding: '6px 8px',
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '6px'
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '11.5px', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {book.title}
                    </div>
                    <div style={{ fontSize: '10px', opacity: 0.8, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {book.aiReason || book.author}
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      addToWishlist(book.id);
                    }}
                    style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '50%',
                      border: 'none',
                      background: inWish ? '#10b981' : '#0095f6',
                      color: '#fff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0
                    }}
                    title="İstek Sepetine Ekle"
                  >
                    {inWish ? <Check size={12} /> : <Plus size={13} />}
                  </button>
                </div>

                {/* Hover Overlay */}
                <div className="ig-explore-tile-overlay">
                  <div style={{ fontWeight: 800, fontSize: '14px' }}>{book.title}</div>
                  <div style={{ fontSize: '12px', opacity: 0.85 }}>{book.author}</div>
                  <div style={{ display: 'flex', gap: '14px', fontSize: '12.5px', fontWeight: 700, marginTop: '4px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <Star size={14} fill="#fbbf24" color="#fbbf24" /> {book.rating || 4.7}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <BookOpen size={14} /> {book.pages} sf
                    </span>
                    {matchingPost && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Heart size={14} fill="#fff" /> {matchingPost.likes.length}
                      </span>
                    )}
                  </div>
                  {idx < 3 && (
                    <span style={{ fontSize: '10.5px', background: 'rgba(99,102,241,0.85)', padding: '3px 8px', borderRadius: '999px', marginTop: '4px' }}>
                      ✨ Öne Çıkan
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MOD B: 3D KLASİK CEP KLASÖRLERİ */}
      {viewMode === 'folders' && (
        <div>
          <div className="ai-note" style={{ marginBottom: '20px' }}>
            <span className="badge badge-blue">
              <Sparkles size={13} />
              Yapay zekâ 100+ eseri edebi klasörlere otomatik olarak yerleştirdi
            </span>
          </div>

          <div className="folder-grid">
            {folderCategories.map(f => (
              <button key={f.id} className="folder-card" onClick={() => openFolder(f.name)}>
                <div className="folder-visual">
                  <div className="f-items">
                    {f.books.map((b, idx) => (
                      <BookCover key={idx} src={b.cover} title={b.title} alt={b.title} className="fi" />
                    ))}
                  </div>
                  <div className="f-tab" style={{ background: f.tabColor }} />
                  <div className="f-flap" style={{ background: f.flapColor }} />
                </div>
                <div className="folder-caption">{f.name}</div>
                <div className="folder-count">{f.count}</div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
