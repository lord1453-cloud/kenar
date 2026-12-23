import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Heart,
  BookOpen,
  Sparkles,
  Send,
  Pause,
  Play
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BookCover } from '../common/BookCover';
import { generateInitialsAvatar } from '../../utils/avatarUtils';

const StoryContent = ({ activeStory, storyIndex, stories, onClose, onSelectStory }) => {
  const {
    users,
    books,
    markStoryViewed,
    voteStoryPoll,
    setSelectedBookId,
    setViewingUserId,
    setActiveTab,
    showToast
  } = useApp();

  const [slideIdx, setSlideIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [likedSlides, setLikedSlides] = useState({});

  const activeSlide = activeStory?.slides?.[slideIdx] || null;

  const handleNextSlide = useCallback(() => {
    if (!activeStory) return;
    if (slideIdx < activeStory.slides.length - 1) {
      setSlideIdx(prev => prev + 1);
      setProgress(0);
    } else if (storyIndex < stories.length - 1) {
      onSelectStory(stories[storyIndex + 1].id);
    } else {
      onClose();
    }
  }, [activeStory, slideIdx, storyIndex, stories, onSelectStory, onClose]);

  const handlePrevSlide = useCallback(() => {
    if (slideIdx > 0) {
      setSlideIdx(prev => prev - 1);
      setProgress(0);
    } else if (storyIndex > 0) {
      onSelectStory(stories[storyIndex - 1].id);
    }
  }, [slideIdx, storyIndex, stories, onSelectStory]);

  useEffect(() => {
    if (activeStory && !activeStory.viewed) {
      markStoryViewed(activeStory.id);
    }
  }, [activeStory, markStoryViewed]);

  useEffect(() => {
    if (!activeStory || !activeSlide || isPaused) return;
    const interval = setInterval(() => {
      setProgress(prev => Math.min(100, prev + 2));
    }, 110);
    return () => clearInterval(interval);
  }, [activeStory, activeSlide, isPaused]);

  useEffect(() => {
    if (progress >= 100) {
      const t = setTimeout(() => {
        handleNextSlide();
      }, 60);
      return () => clearTimeout(t);
    }
  }, [progress, handleNextSlide]);

  if (!activeStory || !activeSlide) return null;

  const storyAuthor = users.find(u => u.id === activeStory.userId) || {
    fullName: activeStory.label || 'Okur',
    username: 'okur',
    avatar: generateInitialsAvatar(activeStory.label || 'Okur', 'okur')
  };
  const attachedBook = activeSlide.bookId ? books.find(b => b.id === activeSlide.bookId) : null;
  const totalVotes = (activeSlide.pollOptions || []).reduce((sum, o) => sum + (o.votes || 0), 0);

  const handleReplySubmit = (e) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    showToast(`${storyAuthor.fullName} kullanıcısına yanıtın iletildi!`, '💌');
    setReplyText('');
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        background: 'rgba(0, 0, 0, 0.94)',
        backdropFilter: 'blur(14px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px'
      }}
      onClick={onClose}
    >
      <button
        onClick={(e) => {
          e.stopPropagation();
          handlePrevSlide();
        }}
        style={{
          position: 'fixed',
          left: '16px',
          top: '50%',
          transform: 'translateY(-50%)',
          width: '40px',
          height: '40px',
          borderRadius: '50%',
          background: 'rgba(255,255,255,0.16)',
          color: '#fff',
          border: 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 20
        }}
      >
        <ChevronLeft size={22} />
      </button>

      <button
        onClick={(e) => {
          e.stopPropagation();
          handleNextSlide();
        }}
        style={{
          position: 'fixed',
          right: '16px',
          top: '50%',
          transform: 'translateY(-50%)',
          width: '40px',
          height: '40px',
          borderRadius: '50%',
          background: 'rgba(255,255,255,0.16)',
          color: '#fff',
          border: 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 20
        }}
      >
        <ChevronRight size={22} />
      </button>

      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '410px',
          height: '86vh',
          maxHeight: '740px',
          borderRadius: '20px',
          overflow: 'hidden',
          position: 'relative',
          background: activeSlide.gradient || 'linear-gradient(155deg, #1e1b4b 0%, #312e81 100%)',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.7)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          color: '#fff'
        }}
      >
        {activeSlide.backdrop && (
          <img
            src={activeSlide.backdrop}
            alt=""
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              opacity: 0.32
            }}
          />
        )}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(180deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.22) 45%, rgba(0,0,0,0.84) 100%)'
          }}
        />

        <div style={{ position: 'relative', zIndex: 10, padding: '12px 14px 0' }}>
          <div style={{ display: 'flex', gap: '4px', marginBottom: '12px' }}>
            {activeStory.slides.map((sl, i) => (
              <div
                key={sl.id}
                style={{
                  flex: 1,
                  height: '3px',
                  borderRadius: '999px',
                  background: 'rgba(255, 255, 255, 0.3)',
                  overflow: 'hidden'
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: i < slideIdx ? '100%' : i === slideIdx ? `${progress}%` : '0%',
                    background: '#fff',
                    transition: i === slideIdx ? 'width 0.1s linear' : 'none'
                  }}
                />
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div
              style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}
              onClick={() => {
                onClose();
                setViewingUserId(storyAuthor.id);
                setActiveTab('profile');
              }}
            >
              <img
                src={storyAuthor.avatar}
                alt={storyAuthor.fullName}
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  border: '2px solid #fff'
                }}
              />
              <div>
                <div style={{ fontWeight: 700, fontSize: '13.5px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <span>{storyAuthor.username || storyAuthor.fullName}</span>
                  {activeStory.isAI && <Sparkles size={13} color="#38bdf8" />}
                </div>
                <div style={{ fontSize: '11px', opacity: 0.8 }}>{activeSlide.timestamp || 'Az önce'}</div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button
                onClick={() => setIsPaused(p => !p)}
                style={{ background: 'rgba(255,255,255,0.16)', border: 'none', borderRadius: '50%', width: '32px', height: '32px', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                title={isPaused ? 'Devam Et' : 'Duraklat'}
              >
                {isPaused ? <Play size={15} /> : <Pause size={15} />}
              </button>
              <button
                onClick={onClose}
                style={{ background: 'rgba(255,255,255,0.16)', border: 'none', borderRadius: '50%', width: '32px', height: '32px', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                title="Kapat"
              >
                <X size={18} />
              </button>
            </div>
          </div>
        </div>

        <div style={{ position: 'relative', zIndex: 10, padding: '16px 22px', margin: 'auto 0', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <span
            style={{
              alignSelf: 'flex-start',
              padding: '5px 12px',
              borderRadius: '999px',
              background: 'rgba(255, 255, 255, 0.16)',
              backdropFilter: 'blur(8px)',
              fontSize: '12px',
              fontWeight: 700
            }}
          >
            {activeSlide.badge || '📖 Hikaye'}
          </span>

          <div>
            <h3 style={{ margin: 0, fontSize: '21px', fontWeight: 800, color: '#fff', lineHeight: 1.25 }}>
              {activeSlide.title}
            </h3>
            <p style={{ margin: '6px 0 0', fontSize: '13.5px', color: 'rgba(255,255,255,0.85)' }}>
              {activeSlide.subtitle}
            </p>
          </div>

          <div
            style={{
              padding: '18px',
              borderRadius: '16px',
              background: 'rgba(255, 255, 255, 0.12)',
              backdropFilter: 'blur(12px)',
              border: '1px solid rgba(255, 255, 255, 0.22)',
              fontFamily: 'var(--font-serif)',
              fontSize: '16px',
              lineHeight: 1.55,
              fontStyle: 'italic'
            }}
          >
            {activeSlide.quote}
          </div>

          {activeSlide.pollOptions && activeSlide.pollOptions.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {activeSlide.pollOptions.map((opt, idx) => {
                const pct = totalVotes > 0 ? Math.round(((opt.votes || 0) / totalVotes) * 100) : 50;
                const voted = activeSlide.userVotedIndex === idx;
                return (
                  <button
                    key={idx}
                    onClick={() => voteStoryPoll(activeStory.id, activeSlide.id, idx)}
                    style={{
                      position: 'relative',
                      padding: '10px 14px',
                      borderRadius: '12px',
                      border: voted ? '1.5px solid #38bdf8' : '1px solid rgba(255,255,255,0.28)',
                      background: 'rgba(0,0,0,0.4)',
                      color: '#fff',
                      textAlign: 'left',
                      overflow: 'hidden',
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '13px',
                      fontWeight: 600
                    }}
                  >
                    <div
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        bottom: 0,
                        width: `${pct}%`,
                        background: voted ? 'rgba(56, 189, 248, 0.35)' : 'rgba(255, 255, 255, 0.14)',
                        transition: 'width 0.3s ease'
                      }}
                    />
                    <span style={{ position: 'relative', zIndex: 1 }}>{opt.label}</span>
                    <span style={{ position: 'relative', zIndex: 1, fontWeight: 800 }}>%{pct}</span>
                  </button>
                );
              })}
            </div>
          )}

          {attachedBook && (
            <div
              onClick={() => {
                onClose();
                setSelectedBookId(attachedBook.id);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '10px 12px',
                borderRadius: '14px',
                background: 'rgba(0, 0, 0, 0.52)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                cursor: 'pointer'
              }}
            >
              <BookCover
                src={attachedBook.cover}
                title={attachedBook.title}
                alt={attachedBook.title}
                style={{ width: '40px', height: '58px', borderRadius: '6px', flexShrink: 0 }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: '13.5px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {attachedBook.title}
                </div>
                <div style={{ fontSize: '12px', opacity: 0.78 }}>{attachedBook.author}</div>
              </div>
              <span
                style={{
                  fontSize: '11.5px',
                  fontWeight: 700,
                  padding: '6px 10px',
                  borderRadius: '999px',
                  background: '#fff',
                  color: '#000',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <BookOpen size={13} /> İncele
              </span>
            </div>
          )}
        </div>

        <form
          onSubmit={handleReplySubmit}
          style={{
            position: 'relative',
            zIndex: 10,
            padding: '12px 14px 16px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}
        >
          <input
            type="text"
            placeholder={`${storyAuthor.firstName || 'Okura'} yanıt gönder...`}
            value={replyText}
            onFocus={() => setIsPaused(true)}
            onBlur={() => setIsPaused(false)}
            onChange={(e) => setReplyText(e.target.value)}
            style={{
              flex: 1,
              borderRadius: '999px',
              background: 'rgba(255, 255, 255, 0.12)',
              border: '1px solid rgba(255, 255, 255, 0.35)',
              color: '#fff',
              padding: '9px 16px',
              fontSize: '13.5px'
            }}
          />
          <button
            type="button"
            onClick={() => {
              setLikedSlides(prev => ({ ...prev, [activeSlide.id]: !prev[activeSlide.id] }));
              showToast('Hikayeye kalp gönderildi!', '❤️');
            }}
            style={{ background: 'none', border: 'none', color: likedSlides[activeSlide.id] ? '#ff3040' : '#fff', padding: '6px' }}
          >
            <Heart size={24} fill={likedSlides[activeSlide.id] ? '#ff3040' : 'none'} />
          </button>
          <button
            type="submit"
            disabled={!replyText.trim()}
            style={{ background: 'none', border: 'none', color: '#fff', padding: '6px', opacity: replyText.trim() ? 1 : 0.4 }}
          >
            <Send size={21} />
          </button>
        </form>
      </div>
    </div>
  );
};

export const StoryViewerModal = () => {
  const { stories, activeStoryId, setActiveStoryId } = useApp();
  const storyIndex = stories.findIndex(s => s.id === activeStoryId);
  const activeStory = storyIndex >= 0 ? stories[storyIndex] : null;

  if (!activeStory) return null;

  return (
    <StoryContent
      key={activeStory.id}
      activeStory={activeStory}
      storyIndex={storyIndex}
      stories={stories}
      onClose={() => setActiveStoryId(null)}
      onSelectStory={(id) => setActiveStoryId(id)}
    />
  );
};
