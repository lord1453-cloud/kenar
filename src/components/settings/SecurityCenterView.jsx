import React, { useState } from 'react';
import {
  ShieldCheck,
  Lock,
  Unlock,
  KeyRound,
  Download,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  ShieldAlert
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  encryptAESGCM,
  decryptAESGCM,
  evaluatePasswordStrength
} from '../../services/securityService';

const VAULT_STORAGE_KEY = 'kenar_encrypted_notes_vault';

export const SecurityCenterView = () => {
  const { currentUser, userBooks, userFolders, readingCalendarLogs, changeUserPassword, showToast } = useApp();

  // 1. AES-256-GCM Şifreli Okuma Kasası
  const [storedCipher, setStoredCipher] = useState(() => localStorage.getItem(VAULT_STORAGE_KEY) || '');
  const [vaultPassphrase, setVaultPassphrase] = useState('');
  const [vaultPlaintext, setVaultPlaintext] = useState('');
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [vaultError, setVaultError] = useState('');
  const [vaultBusy, setVaultBusy] = useState(false);
  const [showCipherPreview, setShowCipherPreview] = useState(false);

  // 2. Parola Değiştirme
  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [passMsg, setPassMsg] = useState(null);
  const [passLoading, setPassLoading] = useState(false);

  // 3. Şifreli Yedekleme
  const [backupPass, setBackupPass] = useState('');

  const strength = evaluatePasswordStrength(newPass);

  const handleLockAndEncryptVault = async (e) => {
    e.preventDefault();
    setVaultError('');
    if (!vaultPassphrase || vaultPassphrase.length < 4) {
      setVaultError('Anahtar parola en az 4 karakter olmalıdır.');
      return;
    }
    setVaultBusy(true);
    try {
      const cipher = await encryptAESGCM(vaultPlaintext || 'Henüz gizli okuma notu girilmedi.', vaultPassphrase);
      localStorage.setItem(VAULT_STORAGE_KEY, cipher);
      setStoredCipher(cipher);
      setVaultPlaintext('');
      setVaultPassphrase('');
      setIsUnlocked(false);
      showToast('Okuma kasanız AES-256-GCM ile şifrelendi ve kilitlendi!', '🔐');
    } catch (err) {
      setVaultError(err.message || 'Şifreleme başarısız oldu.');
    } finally {
      setVaultBusy(false);
    }
  };

  const handleUnlockVault = async (e) => {
    e.preventDefault();
    setVaultError('');
    if (!storedCipher) return;
    setVaultBusy(true);
    try {
      const plain = await decryptAESGCM(storedCipher, vaultPassphrase);
      setVaultPlaintext(plain);
      setIsUnlocked(true);
      showToast('Kasa kilidi AES-GCM doğrulamasıyla açıldı!', '🔓');
    } catch {
      setVaultError('Anahtar parola hatalı veya şifreli veri bütünlüğü doğrulanamadı.');
    } finally {
      setVaultBusy(false);
    }
  };

  const handleExportEncryptedBackup = async () => {
    if (!backupPass || backupPass.length < 6) {
      showToast('Yedek dosyası için en az 6 karakterlik şifre girin.', '⚠️');
      return;
    }
    try {
      const payload = JSON.stringify({
        exportedAt: new Date().toISOString(),
        username: currentUser?.username,
        userBooks,
        userFolders,
        readingCalendarLogs
      });
      const encrypted = await encryptAESGCM(payload, backupPass);
      const blob = new Blob([encrypted], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `kenar-yedek-${currentUser?.username || 'okur'}.kenar.enc`;
      a.click();
      URL.revokeObjectURL(url);
      setBackupPass('');
      showToast('Şifreli (.kenar.enc) yedeğiniz indirildi!', '💾');
    } catch (err) {
      showToast(err.message || 'Yedek oluşturulamadı.', '❌');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPassMsg(null);
    if (!currPass || !newPass) return;
    setPassLoading(true);
    try {
      const res = await changeUserPassword(currPass, newPass);
      if (res.success) {
        setPassMsg({ type: 'success', text: 'Parolanız PBKDF2-HMAC-SHA256 (100.000 tur) ile güncellendi!' });
        setCurrPass('');
        setNewPass('');
      } else {
        setPassMsg({ type: 'error', text: res.error || 'Parola güncellenemedi.' });
      }
    } finally {
      setPassLoading(false);
    }
  };

  const principles = [
    {
      title: 'AES-256-GCM Veri Şifreleme',
      desc: 'Özel okuma notları, API anahtarları ve oda şifreli mesajları Web Crypto API AES-256-GCM + rastgele 12-byte IV ile şifrelenir.',
      status: 'Aktif'
    },
    {
      title: 'PBKDF2 & Scrypt Parola Özeti',
      desc: 'Parolalar düz metin tutulmaz; rastgele tuz (salt) ile 100.000 iterasyonlu PBKDF2 / Scrypt uygulanır ve timing-safe doğrulanır.',
      status: 'Aktif'
    },
    {
      title: 'XSS & URL Enjeksiyon Koruması',
      desc: 'Tüm gönderiler, yorumlar ve bağlantılar DOM’a yazılmadan önce zararlı HTML/script ve javascript: URL’lerinden arındırılır.',
      status: 'Aktif'
    },
    {
      title: 'En Az Yetki & Güvenlik Başlıkları',
      desc: 'CSP, X-Frame-Options: DENY, nosniff, hız sınırlayıcı (rate-limit) ve HMAC-SHA256 imzalı oturum belirteçleri devrede.',
      status: 'Aktif'
    }
  ];

  return (
    <div style={{ maxWidth: '880px', margin: '0 auto', padding: '18px 16px 84px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Üst Başlık */}
      <div
        style={{
          borderRadius: '16px',
          padding: '20px 22px',
          background: 'linear-gradient(135deg, #064e3b 0%, #0f172a 100%)',
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px'
        }}
      >
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '4px 10px', borderRadius: '999px', background: 'rgba(16, 185, 129, 0.22)', color: '#6ee7b7', fontSize: '11.5px', fontWeight: 700, marginBottom: '6px' }}>
            <ShieldCheck size={14} /> TEMEL GÜVENLİK İLKELERİ & ŞİFRELEME
          </div>
          <h1 style={{ margin: 0, fontSize: '21px', fontWeight: 800, color: '#fff' }}>
            Güvenlik ve Şifreleme Merkezi
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '13.5px', color: 'rgba(255,255,255,0.82)' }}>
            Kenar verilerinizi modern kriptografi standartlarıyla koruyun, şifreli kasa ve yedek oluşturun.
          </p>
        </div>
      </div>

      {/* 1. Temel Güvenlik İlkeleri Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
        {principles.map(p => (
          <div
            key={p.title}
            style={{
              background: 'var(--ig-elevated)',
              border: '1px solid var(--ig-border)',
              borderRadius: '14px',
              padding: '14px 16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 800, fontSize: '13.5px' }}>{p.title}</span>
              <span style={{ fontSize: '11px', fontWeight: 700, padding: '2px 8px', borderRadius: '999px', background: 'rgba(16, 185, 129, 0.14)', color: '#10b981' }}>
                {p.status}
              </span>
            </div>
            <p style={{ margin: 0, fontSize: '12.5px', color: 'var(--ig-text-2)', lineHeight: 1.45 }}>{p.desc}</p>
          </div>
        ))}
      </div>

      {/* 2. AES-256-GCM Şifreli Okuma Kasası */}
      <div
        style={{
          background: 'var(--ig-elevated)',
          border: '1px solid var(--ig-border)',
          borderRadius: '16px',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {storedCipher && !isUnlocked ? <Lock size={19} color="#f59e0b" /> : <Unlock size={19} color="#10b981" />}
            <div>
              <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>Şifreli Okuma Kasası (AES-256-GCM)</h2>
              <div style={{ fontSize: '12.5px', color: 'var(--ig-text-2)' }}>
                Kişisel kitap notlarınızı yalnızca sizin bildiğiniz bir parolayla şifreli olarak saklayın.
              </div>
            </div>
          </div>

          {storedCipher && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowCipherPreview(s => !s)}
            >
              {showCipherPreview ? <EyeOff size={14} /> : <Eye size={14} />}
              <span>{showCipherPreview ? 'Şifreli Metni Gizle' : 'Şifreli Paketi Gör'}</span>
            </button>
          )}
        </div>

        {showCipherPreview && storedCipher && (
          <div
            style={{
              padding: '10px 12px',
              borderRadius: '10px',
              background: 'var(--ig-surface-alt)',
              fontFamily: 'monospace',
              fontSize: '11.5px',
              wordBreak: 'break-all',
              color: '#10b981'
            }}
          >
            {storedCipher}
          </div>
        )}

        {vaultError && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '10px 12px', borderRadius: '10px', background: 'rgba(239, 68, 68, 0.14)', color: '#ef4444', fontSize: '13px' }}>
            <AlertCircle size={15} />
            <span>{vaultError}</span>
          </div>
        )}

        {storedCipher && !isUnlocked ? (
          <form onSubmit={handleUnlockVault} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <input
              type="password"
              placeholder="Kasayı açmak için anahtar parolanızı girin..."
              value={vaultPassphrase}
              onChange={(e) => setVaultPassphrase(e.target.value)}
              style={{ flex: 1, minWidth: '220px' }}
              required
            />
            <button type="submit" className="btn btn-primary" disabled={vaultBusy}>
              <Unlock size={15} /> {vaultBusy ? 'Çözülüyor...' : 'Kasayı Çöz ve Aç'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleLockAndEncryptVault} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <textarea
              rows={3}
              placeholder="Şifrelenmesini istediğiniz özel kitap notunuzu veya günlüğünüzü buraya yazın..."
              value={vaultPlaintext}
              onChange={(e) => setVaultPlaintext(e.target.value)}
              style={{ width: '100%' }}
            />
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <input
                type="password"
                placeholder="Kasa şifreleme anahtarı (en az 4 karakter)"
                value={vaultPassphrase}
                onChange={(e) => setVaultPassphrase(e.target.value)}
                style={{ flex: 1, minWidth: '220px' }}
                required
              />
              <button type="submit" className="btn btn-primary" disabled={vaultBusy}>
                <Lock size={15} /> {vaultBusy ? 'Şifreleniyor...' : 'AES-256-GCM ile Şifrele ve Kilitle'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* 3. Parola Güncelleme & Şifreli Yedekleme */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
        <form
          onSubmit={handleChangePassword}
          style={{
            background: 'var(--ig-elevated)',
            border: '1px solid var(--ig-border)',
            borderRadius: '16px',
            padding: '18px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '15px' }}>
            <KeyRound size={17} color="var(--ig-blue)" />
            <span>Parolayı Güçlendir (PBKDF2)</span>
          </div>

          {passMsg && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 10px', borderRadius: '8px', fontSize: '12.5px', background: passMsg.type === 'success' ? 'rgba(16,185,129,0.14)' : 'rgba(239,68,68,0.14)', color: passMsg.type === 'success' ? '#10b981' : '#ef4444' }}>
              {passMsg.type === 'success' ? <CheckCircle2 size={14} /> : <ShieldAlert size={14} />}
              <span>{passMsg.text}</span>
            </div>
          )}

          <input
            type="password"
            placeholder="Mevcut parola"
            value={currPass}
            onChange={(e) => setCurrPass(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Yeni parola (en az 6 karakter)"
            value={newPass}
            onChange={(e) => setNewPass(e.target.value)}
            required
          />
          {newPass && (
            <div style={{ fontSize: '12px', color: strength.score >= 4 ? '#10b981' : strength.score === 3 ? '#f59e0b' : '#ef4444', fontWeight: 700 }}>
              Parola Gücü: {strength.label} ({strength.score}/5)
            </div>
          )}
          <button type="submit" className="btn btn-primary btn-sm" disabled={passLoading}>
            {passLoading ? 'Özetleniyor...' : 'Parolayı Güvenle Güncelle'}
          </button>
        </form>

        <div
          style={{
            background: 'var(--ig-elevated)',
            border: '1px solid var(--ig-border)',
            borderRadius: '16px',
            padding: '18px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '15px' }}>
            <Download size={17} color="#10b981" />
            <span>Şifreli Kütüphane Yedeği (.kenar.enc)</span>
          </div>
          <p style={{ margin: 0, fontSize: '12.5px', color: 'var(--ig-text-2)', lineHeight: 1.45 }}>
            Kitaplığınızı, 3D klasörlerinizi ve okuma takviminizi belirlediğiniz parolayla AES-256-GCM şifreli dosya olarak indirin.
          </p>
          <input
            type="password"
            placeholder="Yedek şifreleme parolası (en az 6 karakter)"
            value={backupPass}
            onChange={(e) => setBackupPass(e.target.value)}
          />
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleExportEncryptedBackup}>
            <Download size={14} /> Şifreli Yedek İndir
          </button>
        </div>
      </div>
    </div>
  );
};
