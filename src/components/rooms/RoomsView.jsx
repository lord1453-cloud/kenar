import React, { useState, useRef, useEffect } from 'react';
import {
  Plus,
  Send,
  Sparkles,
  AlertTriangle,
  Eye,
  Lock,
  Unlock,
  Sliders,
  ArrowLeft,
  ShieldCheck,
  Search
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BookCover } from '../common/BookCover';
import { generateRoomAIHelp, detectSpoilerRisk } from '../../services/aiService';
import { encryptAESGCM, decryptAESGCM } from '../../services/securityService';

export const RoomsView = () => {
  const {
    rooms,
    messages,
    sendRoomMessage,
    users,
    books,
    currentUser,
    openCustomizeRoom,
    setViewingUserId,
    setActiveTab,
    showToast
  } = useApp();

  const [selectedId, setSelectedId] = useState(rooms[1]?.id || rooms[0]?.id || 'room-1');
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [searchRoom, setSearchRoom] = useState('');
  const [inputText, setInputText] = useState('');
  const [isSpoiler, setIsSpoiler] = useState(false);
  const [revealedMsgSpoilers, setRevealedMsgSpoilers] = useState({});
  const [aiTyping, setAiTyping] = useState(false);
  const [aiFeedNotes, setAiFeedNotes] = useState({});

  // E2EE Oda Şifreleme Anahtarı (AES-256-GCM)
  const [roomKeys, setRoomKeys] = useState({});
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [keyDraft, setKeyDraft] = useState('');
  const [decryptedTexts, setDecryptedTexts] = useState({});

  const messagesEndRef = useRef(null);

  const activeRoom = rooms.find(r => r.id === selectedId) || rooms[0];
  const roomMessages = messages.filter(m => m.roomId === activeRoom?.id);
  const activeBook = activeRoom?.bookId ? books.find(b => b.id === activeRoom.bookId) : null;
  const activeRoomKey = activeRoom ? roomKeys[activeRoom.id] || '' : '';
  const spoilerWarning = detectSpoilerRisk(inputText);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [roomMessages.length, selectedId]);

  // Şifreli mesajları oda anahtarı girildiğinde AES-256-GCM ile çöz
  useEffect(() => {
    let active = true;
    if (!activeRoomKey) return;
    roomMessages.forEach(async msg => {
      if (msg.isEncrypted && typeof msg.text === 'string' && msg.text.startsWith('kenar_aes256gcm$v1$')) {
        try {
          const plain = await decryptAESGCM(msg.text, activeRoomKey);
          if (active) {
            setDecryptedTexts(prev => ({ ...prev, [msg.id]: plain }));
          }
        } catch {
          if (active) {
            setDecryptedTexts(prev => {
              const copy = { ...prev };
              delete copy[msg.id];
              return copy;
            });
          }
        }
      }
    });
    return () => {
      active = false;
    };
  }, [activeRoomKey, roomMessages.length, selectedId]);

  const filteredRooms = (rooms || []).filter(
    r =>
      (r.name || r.title || '').toLowerCase().includes(searchRoom.toLowerCase()) ||
      (r.description || '').toLowerCase().includes(searchRoom.toLowerCase())
  );

  const handleSelectRoom = (roomId) => {
    setSelectedId(roomId);
    setMobileChatOpen(true);
    setShowKeyInput(false);
  };

  const handleSaveRoomKey = (e) => {
    e.preventDefault();
    if (!activeRoom) return;
    if (!keyDraft.trim()) {
      setRoomKeys(prev => {
        const copy = { ...prev };
        delete copy[activeRoom.id];
        return copy;
      });
      setShowKeyInput(false);
      showToast('Oda E2E şifreleme anahtarı kapatıldı.', '🔓');
      return;
    }
    if (keyDraft.trim().length < 4) {
      showToast('Şifreleme anahtarı en az 4 karakter olmalıdır.', '⚠️');
      return;
    }
    setRoomKeys(prev => ({ ...prev, [activeRoom.id]: keyDraft.trim() }));
    setKeyDraft('');
    setShowKeyInput(false);
    showToast('Bu odada AES-256-GCM uçtan uca şifreleme etkinleştirildi!', '🔐');
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!inputText.trim() || !activeRoom) return;
    if (activeRoom.isLocked) {
      showToast('Bu aylık kulüp odası okuma süresi boyunca kilitlidir.', '🔒');
      return;
    }

    if (activeRoomKey) {
      try {
        const cipher = await encryptAESGCM(inputText.trim(), activeRoomKey);
        sendRoomMessage(activeRoom.id, { text: cipher, isSpoiler, isEncrypted: true });
      } catch {
        showToast('Mesaj şifrelenirken hata oluştu.', '❌');
        return;
      }
    } else {
      sendRoomMessage(activeRoom.id, { text: inputText, isSpoiler, isEncrypted: false });
    }

    setInputText('');
    setIsSpoiler(false);
  };

  const handleAskRoomAI = async (mode) => {
    if (!activeRoom || aiTyping) return;
    setAiTyping(true);
    try {
      const res = await generateRoomAIHelp({
        mode,
        room: activeRoom,
        messages: roomMessages,
        book: activeBook,
        users,
        previousAiCount: (aiFeedNotes[activeRoom.id] || []).length
      });
      setAiFeedNotes(prev => ({
        ...prev,
        [activeRoom.id]: [
          ...(prev[activeRoom.id] || []),
          { id: `ai-r-${(prev[activeRoom.id] || []).length + 1}`, text: res.text }
        ]
      }));
    } finally {
      setAiTyping(false);
    }
  };

  return (
    <div style={{ padding: '0 10px' }}>
      <div className="ig-dm-shell">
        <aside
          style={{
            borderRight: '1px solid var(--ig-border)',
            display: mobileChatOpen ? 'none' : 'flex',
            flexDirection: 'column',
            background: 'var(--ig-bg)',
            minHeight: 0
          }}
          className="ig-dm-list-pane"
        >
          <div style={{ padding: '16px', borderBottom: '1px solid var(--ig-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: '16px', color: 'var(--ig-text)' }}>
                {currentUser?.username || 'okur'}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--ig-text-2)' }}>Kitap Odaları & Sohbetler</div>
            </div>
            <button
              onClick={() =>
                openCustomizeRoom({
                  title: 'Yeni Kitap Kulübü',
                  author: '',
                  icon: '📖',
                  description: 'Bu odada hep birlikte okuyoruz.'
                })
              }
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                border: '1px solid var(--ig-border)',
                background: 'var(--ig-surface-alt)',
                color: 'var(--ig-text)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
              title="Yeni Oda Oluştur"
            >
              <Plus size={18} />
            </button>
          </div>

          <div style={{ padding: '10px 14px' }}>
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--ig-text-2)' }} />
              <input
                type="text"
                placeholder="Oda veya kulüp ara..."
                value={searchRoom}
                onChange={(e) => setSearchRoom(e.target.value)}
                style={{ width: '100%', padding: '7px 12px 7px 34px', borderRadius: '10px', fontSize: '13px' }}
              />
            </div>
          </div>

          <div style={{ flex: 1, overflowY: 'auto' }}>
            {filteredRooms.map(room => {
              const isSelected = room.id === activeRoom?.id;
              const lastMsg = messages.filter(m => m.roomId === room.id).slice(-1)[0];
              const roomBook = room.bookId ? books.find(b => b.id === room.bookId) : null;
              const hasKey = Boolean(roomKeys[room.id]);

              return (
                <button
                  key={room.id}
                  onClick={() => handleSelectRoom(room.id)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '12px 16px',
                    background: isSelected ? 'var(--ig-hover)' : 'transparent',
                    border: 'none',
                    borderBottom: '1px solid var(--ig-border-soft)',
                    textAlign: 'left',
                    cursor: 'pointer',
                    color: 'var(--ig-text)'
                  }}
                >
                  <div style={{ position: 'relative', flexShrink: 0 }}>
                    {roomBook ? (
                      <BookCover
                        src={roomBook.cover}
                        title={roomBook.title}
                        style={{ width: '46px', height: '46px', borderRadius: '50%' }}
                      />
                    ) : (
                      <div
                        style={{
                          width: '46px',
                          height: '46px',
                          borderRadius: '50%',
                          background: 'var(--ig-surface-alt)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '20px'
                        }}
                      >
                        {room.icon || '📖'}
                      </div>
                    )}
                    <span
                      style={{
                        position: 'absolute',
                        bottom: 0,
                        right: 0,
                        width: '12px',
                        height: '12px',
                        borderRadius: '50%',
                        background: room.isLocked ? '#f59e0b' : hasKey ? '#6366f1' : '#10b981',
                        border: '2px solid var(--ig-bg)'
                      }}
                    />
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <span style={{ fontWeight: 700, fontSize: '13.5px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {room.name || room.title}
                      </span>
                      {(room.isLocked || hasKey) && <Lock size={12} color={hasKey ? '#10b981' : '#f59e0b'} />}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--ig-text-2)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: '2px' }}>
                      {lastMsg ? (lastMsg.isEncrypted ? '🔐 Şifreli mesaj' : lastMsg.text) : room.description}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        <section
          style={{
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
            background: 'var(--ig-elevated)'
          }}
          className={mobileChatOpen ? 'ig-dm-chat-active' : 'ig-dm-chat-desktop'}
        >
          {activeRoom && (
            <>
              <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--ig-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', background: 'var(--ig-bg)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                  <button
                    onClick={() => setMobileChatOpen(false)}
                    style={{ background: 'none', border: 'none', color: 'var(--ig-text)', padding: '4px', display: mobileChatOpen ? 'inline-flex' : 'none' }}
                    title="Odalara Dön"
                  >
                    <ArrowLeft size={20} />
                  </button>
                  <div style={{ fontSize: '24px' }}>{activeRoom.icon || '📖'}</div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: '14.5px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {activeRoom.name || activeRoom.title}
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--ig-text-2)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <ShieldCheck size={12} color="#10b981" />
                      <span>
                        {(activeRoom.members || []).length} üye •{' '}
                        {activeRoomKey ? 'AES-256-GCM E2E Şifreli' : 'Spoiler Koruması Aktif'}
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                  <button
                    onClick={() => setShowKeyInput(s => !s)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '6px 10px',
                      borderRadius: '999px',
                      background: activeRoomKey ? 'rgba(16, 185, 129, 0.16)' : 'var(--ig-surface-alt)',
                      color: activeRoomKey ? '#10b981' : 'var(--ig-text)',
                      border: '1px solid var(--ig-border)',
                      fontSize: '11.5px',
                      fontWeight: 700
                    }}
                    title="Oda Uçtan Uca Şifreleme Anahtarı (AES-256-GCM)"
                  >
                    {activeRoomKey ? <Lock size={13} /> : <Unlock size={13} />}
                    <span>{activeRoomKey ? 'E2EE Aktif' : 'Şifrele'}</span>
                  </button>

                  <button
                    onClick={() => handleAskRoomAI('question')}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '6px 10px',
                      borderRadius: '999px',
                      background: 'linear-gradient(135deg, #06b6d4, #6366f1)',
                      color: '#fff',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      border: 'none'
                    }}
                  >
                    <Sparkles size={13} />
                    <span>AI Soru</span>
                  </button>
                  <button
                    onClick={() => handleAskRoomAI('summary')}
                    style={{
                      padding: '6px 10px',
                      borderRadius: '999px',
                      background: 'var(--ig-surface-alt)',
                      color: 'var(--ig-text)',
                      border: '1px solid var(--ig-border)',
                      fontSize: '11.5px',
                      fontWeight: 700
                    }}
                  >
                    Özetle
                  </button>
                  <button
                    onClick={() => openCustomizeRoom(activeRoom)}
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '50%',
                      background: 'var(--ig-surface-alt)',
                      color: 'var(--ig-text)',
                      border: '1px solid var(--ig-border)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                    title="Odayı Özelleştir"
                  >
                    <Sliders size={14} />
                  </button>
                </div>
              </div>

              {/* Oda E2EE Anahtar Çubuğu */}
              {showKeyInput && (
                <form
                  onSubmit={handleSaveRoomKey}
                  style={{
                    padding: '10px 16px',
                    background: 'rgba(16, 185, 129, 0.1)',
                    borderBottom: '1px solid rgba(16, 185, 129, 0.25)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    flexWrap: 'wrap'
                  }}
                >
                  <Lock size={14} color="#10b981" />
                  <input
                    type="password"
                    placeholder="Oda AES-256-GCM anahtarını girin (boş bırakırsanız kapanır)"
                    value={keyDraft}
                    onChange={(e) => setKeyDraft(e.target.value)}
                    style={{ flex: 1, minWidth: '200px', padding: '6px 10px', fontSize: '12.5px' }}
                  />
                  <button type="submit" className="btn btn-primary btn-sm">
                    Anahtarı Uygula
                  </button>
                </form>
              )}

              <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ textAlign: 'center', fontSize: '12px', color: 'var(--ig-text-2)', padding: '6px 12px', background: 'var(--ig-surface-alt)', borderRadius: '10px', alignSelf: 'center', maxWidth: '500px' }}>
                  {activeRoom.description}
                </div>

                {roomMessages.map(msg => {
                  const sender = users.find(u => u.id === msg.userId) || { fullName: 'Okur', username: 'okur', avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&h=100&q=80' };
                  const isMe = msg.userId === currentUser?.id;
                  const isRevealed = !!revealedMsgSpoilers[msg.id];
                  const isEncMsg = msg.isEncrypted || (typeof msg.text === 'string' && msg.text.startsWith('kenar_aes256gcm$v1$'));
                  const resolvedText = isEncMsg ? decryptedTexts[msg.id] : msg.text;

                  return (
                    <div key={msg.id} style={{ display: 'flex', flexDirection: isMe ? 'row-reverse' : 'row', gap: '10px', alignItems: 'flex-end' }}>
                      <img
                        src={sender.avatar}
                        alt={sender.fullName}
                        onClick={() => {
                          setViewingUserId(sender.id);
                          setActiveTab('profile');
                        }}
                        style={{ width: '30px', height: '30px', borderRadius: '50%', objectFit: 'cover', cursor: 'pointer', flexShrink: 0 }}
                      />
                      <div style={{ maxWidth: '72%', display: 'flex', flexDirection: 'column', alignItems: isMe ? 'flex-end' : 'flex-start', gap: '3px' }}>
                        <span style={{ fontSize: '11px', color: 'var(--ig-text-2)' }}>
                          {sender.fullName} · {msg.timestamp} {isEncMsg ? '🔐' : ''}
                        </span>
                        <div
                          style={{
                            padding: '10px 14px',
                            borderRadius: isMe ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                            background: isMe ? 'var(--ig-blue)' : 'var(--ig-surface-alt)',
                            color: isMe ? '#fff' : 'var(--ig-text)',
                            fontSize: '13.8px',
                            lineHeight: 1.45
                          }}
                        >
                          {isEncMsg && !resolvedText ? (
                            <span style={{ fontSize: '12.5px', opacity: 0.9 }}>
                              🔒 AES-256-GCM Şifreli Mesaj (Çözmek için yukarıdan oda anahtarını girin)
                            </span>
                          ) : msg.isSpoiler && !isRevealed ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                              <span style={{ fontSize: '12px', fontWeight: 700, color: isMe ? '#fef08a' : '#ef4444', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <AlertTriangle size={13} /> Spoiler Mesajı
                              </span>
                              <button
                                onClick={() => setRevealedMsgSpoilers(p => ({ ...p, [msg.id]: true }))}
                                style={{ padding: '4px 10px', borderRadius: '999px', border: 'none', background: 'rgba(0,0,0,0.25)', color: '#fff', fontSize: '11.5px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                              >
                                <Eye size={12} /> Göster
                              </button>
                            </div>
                          ) : (
                            <>
                              <div>{resolvedText}</div>
                              {msg.spoilerText && (
                                <div style={{ marginTop: '6px', paddingLeft: '8px', borderLeft: '2px solid currentColor', fontStyle: 'italic', opacity: 0.9 }}>
                                  {msg.spoilerText}
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}

                {(aiFeedNotes[activeRoom.id] || []).map(note => (
                  <div
                    key={note.id}
                    style={{
                      alignSelf: 'center',
                      maxWidth: '88%',
                      padding: '10px 14px',
                      borderRadius: '14px',
                      background: 'linear-gradient(135deg, rgba(6, 182, 212, 0.14), rgba(99, 102, 241, 0.16))',
                      border: '1px solid rgba(99, 102, 241, 0.35)',
                      fontSize: '13px',
                      lineHeight: 1.5
                    }}
                  >
                    {note.text}
                  </div>
                ))}

                {aiTyping && (
                  <div style={{ fontSize: '12px', color: '#6366f1', alignSelf: 'center' }}>
                    ✨ Kenar AI oda sohbetini inceliyor...
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {spoilerWarning.isRisk && !isSpoiler && (
                <div style={{ padding: '7px 14px', background: 'rgba(245, 158, 11, 0.14)', borderTop: '1px solid rgba(245, 158, 11, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', fontSize: '12px' }}>
                  <span>⚠️ AI Uyarısı: Mesajınız spoiler içerebilir ({spoilerWarning.matchedTerms.join(', ')}).</span>
                  <button
                    type="button"
                    onClick={() => setIsSpoiler(true)}
                    style={{ padding: '4px 10px', borderRadius: '999px', background: '#f59e0b', color: '#000', border: 'none', fontWeight: 700, fontSize: '11px' }}
                  >
                    Spoiler İşaretle
                  </button>
                </div>
              )}

              <form
                onSubmit={handleSend}
                style={{
                  padding: '10px 14px',
                  borderTop: '1px solid var(--ig-border)',
                  background: 'var(--ig-bg)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px'
                }}
              >
                <button
                  type="button"
                  onClick={() => setIsSpoiler(s => !s)}
                  style={{
                    padding: '6px 10px',
                    borderRadius: '999px',
                    border: isSpoiler ? '1px solid #ef4444' : '1px solid var(--ig-border)',
                    background: isSpoiler ? 'rgba(239, 68, 68, 0.14)' : 'var(--ig-surface-alt)',
                    color: isSpoiler ? '#ef4444' : 'var(--ig-text-2)',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    flexShrink: 0
                  }}
                >
                  <AlertTriangle size={13} />
                  <span>Spoiler</span>
                </button>

                <input
                  type="text"
                  disabled={activeRoom.isLocked}
                  placeholder={
                    activeRoom.isLocked
                      ? 'Bu oda ay sonuna kadar kilitlidir...'
                      : activeRoomKey
                      ? '🔐 AES-256-GCM şifreli mesaj yaz...'
                      : 'Mesaj yaz...'
                  }
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  style={{ flex: 1, borderRadius: '999px', padding: '9px 14px', fontSize: '13.5px' }}
                />

                <button
                  type="submit"
                  disabled={!inputText.trim() || activeRoom.isLocked}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: inputText.trim() ? 'var(--ig-blue)' : 'var(--ig-text-3)',
                    fontWeight: 700,
                    fontSize: '13.5px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    cursor: 'pointer'
                  }}
                >
                  <Send size={17} />
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
};
