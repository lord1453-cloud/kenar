import React, { useState } from 'react';
import {
  ShieldCheck,
  KeyRound,
  UserPlus,
  LogIn,
  Send,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Lock,
  Eye,
  EyeOff,
  BookOpen,
  AtSign,
  Target
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { api } from '../../services/api';
import { GENRES } from '../../data/genres';
import { evaluatePasswordStrength } from '../../services/securityService';
import { KenarLogo } from '../common/KenarLogo';

export const ClosedBetaGateModal = () => {
  const {
    isBetaUnlocked,
    currentUser,
    registerUser,
    loginUser,
    betaStatus
  } = useApp();

  const isRestrictedBeta = Boolean(betaStatus?.restrictedMode);
  const [tab, setTab] = useState('register'); // 'register' | 'login' | 'apply'

  // 1. Detaylı Normal Kayıt Formu State'leri
  const [registerData, setRegisterData] = useState({
    firstName: '',
    lastName: '',
    username: '',
    age: '',
    email: '',
    password: '',
    confirmPassword: '',
    favoriteGenre: 'Roman',
    readingGoal: '24',
    bio: '',
    inviteCode: ''
  });
  const [showRegPass, setShowRegPass] = useState(false);
  const [registerError, setRegisterError] = useState('');
  const [registerLoading, setRegisterLoading] = useState(false);

  // 2. Giriş Formu State'leri (Demo butonları ve sabit şifreler kaldırıldı)
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // 3. Kapalı Beta Aktifse Davet Başvurusu Formu
  const [applyName, setApplyName] = useState('');
  const [applyEmail, setApplyEmail] = useState('');
  const [applyDevice, setApplyDevice] = useState('web');
  const [applyNote, setApplyNote] = useState('');
  const [applyStatus, setApplyStatus] = useState(null);
  const [applyLoading, setApplyLoading] = useState(false);

  if (isBetaUnlocked && currentUser) {
    return null;
  }

  const passStrength = evaluatePasswordStrength(registerData.password);
  const strengthColors = ['#ef4444', '#ef4444', '#f59e0b', '#3b82f6', '#10b981', '#10b981'];

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setRegisterError('');

    if (!registerData.firstName.trim() || !registerData.lastName.trim()) {
      setRegisterError('Lütfen ad ve soyadınızı giriniz.');
      return;
    }

    const cleanUsername = registerData.username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (registerData.username.trim() && cleanUsername.length < 3) {
      setRegisterError('Kullanıcı adı en az 3 karakter olmalı (sadece harf, rakam ve _).');
      return;
    }

    const ageNum = parseInt(registerData.age, 10);
    if (isNaN(ageNum) || ageNum < 18) {
      setRegisterError('Platform kuralları gereği yalnızca 18 yaş ve üzeri okurlar kayıt olabilir.');
      return;
    }

    if (!registerData.email.trim() || !registerData.email.includes('@')) {
      setRegisterError('Lütfen geçerli bir e-posta adresi giriniz.');
      return;
    }

    if (!registerData.password || registerData.password.length < 6) {
      setRegisterError('Şifreniz en az 6 karakter olmalıdır.');
      return;
    }

    if (!passStrength.isAcceptable) {
      setRegisterError('Güvenlik için şifreniz en az harf ve rakam/sembol kombinasyonu içermelidir.');
      return;
    }

    if (registerData.password !== registerData.confirmPassword) {
      setRegisterError('Girdiğiniz şifreler birbiriyle eşleşmiyor.');
      return;
    }

    if (isRestrictedBeta && !registerData.inviteCode.trim()) {
      setRegisterError('Kapalı Beta modu aktif olduğu için geçerli bir Davet Kodu gereklidir.');
      return;
    }

    setRegisterLoading(true);
    try {
      const res = await registerUser({
        firstName: registerData.firstName.trim(),
        lastName: registerData.lastName.trim(),
        username: cleanUsername || undefined,
        age: ageNum,
        email: registerData.email.trim(),
        password: registerData.password,
        favoriteGenre: registerData.favoriteGenre,
        readingGoal: parseInt(registerData.readingGoal, 10) || 24,
        bio: registerData.bio.trim() || undefined,
        inviteCode: registerData.inviteCode.trim().toUpperCase()
      });

      if (!res.success) {
        setRegisterError(res.error || 'Kayıt işlemi gerçekleştirilemedi.');
      }
    } catch {
      setRegisterError('Kayıt sırasında bağlantı hatası oluştu.');
    } finally {
      setRegisterLoading(false);
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');

    if (!loginEmail.trim() || !loginPassword.trim()) {
      setLoginError('Lütfen e-posta adresinizi ve şifrenizi giriniz.');
      return;
    }

    setLoginLoading(true);
    try {
      const res = await loginUser(loginEmail.trim(), loginPassword);
      if (!res.success) {
        setLoginError(res.error || 'E-posta veya şifre hatalı.');
      }
    } catch {
      setLoginError('Giriş yapılırken bağlantı hatası oluştu.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    setApplyStatus(null);
    if (!applyEmail.trim() || !applyEmail.includes('@')) {
      setApplyStatus({ type: 'error', message: 'Lütfen geçerli bir e-posta adresi giriniz.' });
      return;
    }
    setApplyLoading(true);
    try {
      const res = await api.applyBeta({
        name: applyName.trim(),
        email: applyEmail.trim(),
        device: applyDevice,
        note: applyNote.trim()
      });
      if (res.success) {
        setApplyStatus({ type: 'success', message: res.message || 'Başvurunuz iletildi.' });
        setApplyName('');
        setApplyEmail('');
        setApplyNote('');
      } else {
        setApplyStatus({ type: 'error', message: res.error || 'Başvuru gönderilemedi.' });
      }
    } catch {
      setApplyStatus({ type: 'error', message: 'Başvuru gönderilirken bir hata oluştu.' });
    } finally {
      setApplyLoading(false);
    }
  };

  const genreOptions = [
    'Roman',
    'Türk Edebiyatı',
    'Dünya Klasikleri',
    ...GENRES.map(g => g.name)
  ].filter((v, idx, arr) => arr.indexOf(v) === idx);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 99999,
        backgroundColor: 'rgba(9, 11, 17, 0.94)',
        backdropFilter: 'blur(20px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        overflowY: 'auto'
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '580px',
          backgroundColor: 'var(--bg-surface)',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border-subtle)',
          boxShadow: '0 24px 70px rgba(0,0,0,0.65)',
          overflow: 'hidden',
          margin: 'auto'
        }}
      >
        {/* Üst Marka Başlığı */}
        <div
          style={{
            padding: '24px 24px 18px',
            textAlign: 'center',
            borderBottom: '1px solid var(--border-subtle)',
            background: 'radial-gradient(ellipse at top, rgba(99, 102, 241, 0.16) 0%, transparent 72%)'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '10px' }}>
            <KenarLogo size={38} showText={true} />
          </div>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 12px',
              borderRadius: '999px',
              background: isRestrictedBeta ? 'rgba(245, 158, 11, 0.15)' : 'rgba(16, 185, 129, 0.14)',
              color: isRestrictedBeta ? '#f59e0b' : '#10b981',
              fontSize: '0.74rem',
              fontWeight: 700,
              marginBottom: '8px'
            }}
          >
            {isRestrictedBeta ? <Lock size={12} /> : <ShieldCheck size={13} />}
            <span>{isRestrictedBeta ? 'KAPALI BETA • DAVETİYELİ ERİŞİM' : 'PBKDF2 & AES-256-GCM KORUMALI OKUR KULÜBÜ'}</span>
          </div>

          <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--text-main)', margin: '0 0 6px', letterSpacing: '-0.3px' }}>
            Edebi Sosyal Okuma Topluluğuna Hoş Geldin
          </h2>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>
            Kendi kişisel okur profilini oluşturarak kitap raflarını, 3D klasörlerini, kitap odalarını ve Kenar AI asistanını kullanmaya başla.
          </p>
        </div>

        {/* Sekme Seçici */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isRestrictedBeta ? '1.1fr 1fr 1fr' : '1fr 1fr',
            borderBottom: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-surface-elevated)'
          }}
        >
          <button
            type="button"
            onClick={() => setTab('register')}
            style={{
              padding: '13px 10px',
              fontSize: '0.84rem',
              fontWeight: tab === 'register' ? 700 : 500,
              background: 'transparent',
              border: 'none',
              borderBottom: tab === 'register' ? '2px solid var(--color-primary)' : '2px solid transparent',
              color: tab === 'register' ? 'var(--color-primary)' : 'var(--text-dim)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px'
            }}
          >
            <UserPlus size={15} />
            <span>Kayıt Ol</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('login')}
            style={{
              padding: '13px 10px',
              fontSize: '0.84rem',
              fontWeight: tab === 'login' ? 700 : 500,
              background: 'transparent',
              border: 'none',
              borderBottom: tab === 'login' ? '2px solid var(--color-primary)' : '2px solid transparent',
              color: tab === 'login' ? 'var(--color-primary)' : 'var(--text-dim)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px'
            }}
          >
            <LogIn size={15} />
            <span>Giriş Yap</span>
          </button>

          {isRestrictedBeta && (
            <button
              type="button"
              onClick={() => setTab('apply')}
              style={{
                padding: '13px 10px',
                fontSize: '0.82rem',
                fontWeight: tab === 'apply' ? 700 : 500,
                background: 'transparent',
                border: 'none',
                borderBottom: tab === 'apply' ? '2px solid var(--color-primary)' : '2px solid transparent',
                color: tab === 'apply' ? 'var(--color-primary)' : 'var(--text-dim)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px'
              }}
            >
              <Send size={14} />
              <span>Davet İste</span>
            </button>
          )}
        </div>

        {/* Form Alanları */}
        <div style={{ padding: '22px 24px 24px' }}>
          {/* 1. DETAYLI NORMAL KAYIT FORMU */}
          {tab === 'register' && (
            <form onSubmit={handleRegisterSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {registerError && (
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-xs)',
                    background: 'var(--color-danger-light)',
                    border: '1px solid var(--color-danger)',
                    color: 'var(--color-danger)',
                    fontSize: '0.82rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                >
                  <AlertCircle size={15} style={{ flexShrink: 0 }} />
                  <span>{registerError}</span>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px', color: 'var(--text-main)' }}>
                    Ad *
                  </label>
                  <input
                    type="text"
                    placeholder="Örn: Zeynep"
                    value={registerData.firstName}
                    onChange={(e) => setRegisterData(p => ({ ...p, firstName: e.target.value }))}
                    style={{ width: '100%', padding: '9px 12px', fontSize: '0.88rem', borderRadius: 'var(--radius-sm)' }}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px', color: 'var(--text-main)' }}>
                    Soyad *
                  </label>
                  <input
                    type="text"
                    placeholder="Örn: Kaya"
                    value={registerData.lastName}
                    onChange={(e) => setRegisterData(p => ({ ...p, lastName: e.target.value }))}
                    style={{ width: '100%', padding: '9px 12px', fontSize: '0.88rem', borderRadius: 'var(--radius-sm)' }}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px', color: 'var(--text-main)' }}>
                    <AtSign size={12} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '3px' }} />
                    Kullanıcı Adı (İsteğe bağlı)
                  </label>
                  <input
                    type="text"
                    placeholder="ornek_okur"
                    value={registerData.username}
                    onChange={(e) => setRegisterData(p => ({ ...p, username: e.target.value }))}
                    style={{ width: '100%', padding: '9px 12px', fontSize: '0.88rem', borderRadius: 'var(--radius-sm)' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px', color: 'var(--text-main)' }}>
                    Yaş (18+) *
                  </label>
                  <input
                    type="number"
                    min="18"
                    max="120"
                    placeholder="22"
                    value={registerData.age}
                    onChange={(e) => setRegisterData(p => ({ ...p, age: e.target.value }))}
                    style={{ width: '100%', padding: '9px 12px', fontSize: '0.88rem', borderRadius: 'var(--radius-sm)' }}
                    required
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px', color: 'var(--text-main)' }}>
                  E-posta Adresi *
                </label>
                <input
                  type="email"
                  placeholder="okur@eposta.com"
                  value={registerData.email}
                  onChange={(e) => setRegisterData(p => ({ ...p, email: e.target.value }))}
                  style={{ width: '100%', padding: '9px 12px', fontSize: '0.88rem', borderRadius: 'var(--radius-sm)' }}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px', color: 'var(--text-main)' }}>
                    Şifre (En az 6 karakter) *
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showRegPass ? 'text' : 'password'}
                      placeholder="Harf + rakam/sembol"
                      value={registerData.password}
                      onChange={(e) => setRegisterData(p => ({ ...p, password: e.target.value }))}
                      style={{ width: '100%', padding: '9px 36px 9px 12px', fontSize: '0.88rem', borderRadius: 'var(--radius-sm)' }}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPass(s => !s)}
                      style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', padding: '4px' }}
                      aria-label="Şifreyi Göster/Gizle"
                    >
                      {showRegPass ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px', color: 'var(--text-main)' }}>
                    Şifre Tekrar *
                  </label>
                  <input
                    type={showRegPass ? 'text' : 'password'}
                    placeholder="Şifreni doğrula"
                    value={registerData.confirmPassword}
                    onChange={(e) => setRegisterData(p => ({ ...p, confirmPassword: e.target.value }))}
                    style={{ width: '100%', padding: '9px 12px', fontSize: '0.88rem', borderRadius: 'var(--radius-sm)' }}
                    required
                  />
                </div>
              </div>

              {registerData.password && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div style={{ display: 'flex', gap: '4px', height: '4px' }}>
                    {[1, 2, 3, 4, 5].map(step => (
                      <div
                        key={step}
                        style={{
                          flex: 1,
                          borderRadius: '999px',
                          background: step <= passStrength.score ? strengthColors[passStrength.score] : 'var(--border-subtle)'
                        }}
                      />
                    ))}
                  </div>
                  <div style={{ fontSize: '0.73rem', color: strengthColors[passStrength.score], fontWeight: 600 }}>
                    Şifre Gücü: {passStrength.label} ({passStrength.score}/5)
                  </div>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px', color: 'var(--text-main)' }}>
                    <BookOpen size={12} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} />
                    Favori Edebiyat Türün
                  </label>
                  <select
                    value={registerData.favoriteGenre}
                    onChange={(e) => setRegisterData(p => ({ ...p, favoriteGenre: e.target.value }))}
                    style={{ width: '100%', padding: '9px 10px', fontSize: '0.86rem', borderRadius: 'var(--radius-sm)' }}
                  >
                    {genreOptions.map(g => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px', color: 'var(--text-main)' }}>
                    <Target size={12} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} />
                    Yıllık Kitap Hedefi
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="365"
                    value={registerData.readingGoal}
                    onChange={(e) => setRegisterData(p => ({ ...p, readingGoal: e.target.value }))}
                    style={{ width: '100%', padding: '9px 12px', fontSize: '0.88rem', borderRadius: 'var(--radius-sm)' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '4px', color: 'var(--text-main)' }}>
                  Kısa Okur Notu / Biyografi (İsteğe bağlı)
                </label>
                <input
                  type="text"
                  maxLength={160}
                  placeholder="Örn: Akşam kahvesi eşliğinde klasikler ve kenar notları."
                  value={registerData.bio}
                  onChange={(e) => setRegisterData(p => ({ ...p, bio: e.target.value }))}
                  style={{ width: '100%', padding: '9px 12px', fontSize: '0.86rem', borderRadius: 'var(--radius-sm)' }}
                />
              </div>

              {isRestrictedBeta && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '4px', color: 'var(--color-primary)' }}>
                    <KeyRound size={12} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '4px' }} />
                    Davet Kodu *
                  </label>
                  <input
                    type="text"
                    placeholder="Davet kodunuzu girin"
                    value={registerData.inviteCode}
                    onChange={(e) => setRegisterData(p => ({ ...p, inviteCode: e.target.value }))}
                    style={{ width: '100%', padding: '9px 12px', fontSize: '0.9rem', fontFamily: 'monospace', borderRadius: 'var(--radius-sm)' }}
                    required
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={registerLoading}
                className="btn btn-primary"
                style={{
                  width: '100%',
                  padding: '12px',
                  fontWeight: 700,
                  fontSize: '0.94rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  marginTop: '4px'
                }}
              >
                <UserPlus size={17} />
                <span>{registerLoading ? 'Hesap Şifreleniyor...' : 'Okur Hesabımı Oluştur'}</span>
              </button>

              <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', textAlign: 'center', lineHeight: 1.4 }}>
                Parolanız PBKDF2-HMAC-SHA256 (100.000 tur) ile özetlenerek korunur. Zaten hesabın var mı?{' '}
                <button
                  type="button"
                  onClick={() => setTab('login')}
                  style={{ background: 'none', border: 'none', color: 'var(--color-primary)', fontWeight: 700, cursor: 'pointer', padding: 0, textDecoration: 'underline' }}
                >
                  Giriş Yap
                </button>
              </div>
            </form>
          )}

          {/* 2. GÜVENLİ GİRİŞ FORMU */}
          {tab === 'login' && (
            <form onSubmit={handleLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.45 }}>
                Kayıtlı okur veya yönetici hesabınla güvenli oturum aç.
              </p>

              {loginError && (
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-xs)',
                    background: 'var(--color-danger-light)',
                    border: '1px solid var(--color-danger)',
                    color: 'var(--color-danger)',
                    fontSize: '0.82rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                >
                  <AlertCircle size={15} style={{ flexShrink: 0 }} />
                  <span>{loginError}</span>
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '6px', color: 'var(--text-main)' }}>
                  E-posta Adresi *
                </label>
                <input
                  type="email"
                  placeholder="eposta@adresiniz.com"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', fontSize: '0.9rem', borderRadius: 'var(--radius-sm)' }}
                  required
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, marginBottom: '6px', color: 'var(--text-main)' }}>
                  Şifre *
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showLoginPass ? 'text' : 'password'}
                    placeholder="Şifreniz"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    style={{ width: '100%', padding: '10px 38px 10px 14px', fontSize: '0.9rem', borderRadius: 'var(--radius-sm)' }}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPass(s => !s)}
                    style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', padding: '4px' }}
                    aria-label="Şifreyi Göster/Gizle"
                  >
                    {showLoginPass ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loginLoading}
                className="btn btn-primary"
                style={{
                  width: '100%',
                  padding: '12px',
                  fontWeight: 700,
                  fontSize: '0.92rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  marginTop: '4px'
                }}
              >
                <LogIn size={17} />
                <span>{loginLoading ? 'Doğrulanıyor...' : 'Güvenli Oturum Aç'}</span>
              </button>

              <div style={{ textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                Henüz hesabın yok mu?{' '}
                <button
                  type="button"
                  onClick={() => setTab('register')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--color-primary)',
                    fontWeight: 600,
                    cursor: 'pointer',
                    textDecoration: 'underline',
                    padding: 0
                  }}
                >
                  Hemen Kayıt Ol
                </button>
              </div>
            </form>
          )}

          {/* 3. DAVET İSTE (Yalnızca Kapalı Beta Kısıtlı Modda) */}
          {isRestrictedBeta && tab === 'apply' && (
            <form onSubmit={handleApplySubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.4 }}>
                Kapalı Beta erişim talebinizi buradan iletebilirsiniz:
              </p>

              {applyStatus && (
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: 'var(--radius-xs)',
                    background: applyStatus.type === 'success' ? 'var(--color-success-light)' : 'var(--color-danger-light)',
                    color: applyStatus.type === 'success' ? 'var(--color-success)' : 'var(--color-danger)',
                    fontSize: '0.82rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                >
                  {applyStatus.type === 'success' ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
                  <span>{applyStatus.message}</span>
                </div>
              )}

              <input
                type="text"
                placeholder="Ad Soyad"
                value={applyName}
                onChange={(e) => setApplyName(e.target.value)}
                style={{ width: '100%', padding: '9px 12px', fontSize: '0.88rem', borderRadius: 'var(--radius-sm)' }}
              />
              <input
                type="email"
                placeholder="eposta@adresiniz.com"
                value={applyEmail}
                onChange={(e) => setApplyEmail(e.target.value)}
                style={{ width: '100%', padding: '9px 12px', fontSize: '0.88rem', borderRadius: 'var(--radius-sm)' }}
                required
              />
              <select
                value={applyDevice}
                onChange={(e) => setApplyDevice(e.target.value)}
                style={{ width: '100%', padding: '9px 12px', fontSize: '0.88rem', borderRadius: 'var(--radius-sm)' }}
              >
                <option value="web">Web Tarayıcısı (Masaüstü)</option>
                <option value="ios">Apple iPhone (iOS)</option>
                <option value="android">Android Cihaz</option>
              </select>
              <textarea
                rows={2}
                placeholder="Okuma alışkanlıklarınız ve notunuz (isteğe bağlı)"
                value={applyNote}
                onChange={(e) => setApplyNote(e.target.value)}
                style={{ width: '100%', padding: '9px 12px', fontSize: '0.84rem', borderRadius: 'var(--radius-sm)', resize: 'vertical' }}
              />
              <button type="submit" disabled={applyLoading} className="btn btn-secondary" style={{ width: '100%', padding: '11px', fontWeight: 600 }}>
                <Sparkles size={15} />
                <span>{applyLoading ? 'Gönderiliyor...' : 'Davet Talebini Gönder'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
