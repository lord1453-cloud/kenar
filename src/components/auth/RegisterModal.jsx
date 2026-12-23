import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { useApp } from '../../context/AppContext';
import { AlertCircle, Mail, ArrowLeft, RefreshCw, CheckCircle2 } from 'lucide-react';
import { GENRES } from '../../data/genres';
import { evaluatePasswordStrength } from '../../services/securityService';
import { generateInitialsAvatar } from '../../utils/avatarUtils';
import {
  requestEmailVerification,
  verifyEmailCode
} from '../../services/emailVerificationService';

export const RegisterModal = () => {
  const { isRegisterOpen, setIsRegisterOpen, checkRegistrationAvailability, registerUser, betaStatus } = useApp();
  const isRestrictedBeta = Boolean(betaStatus?.restrictedMode);

  const [step, setStep] = useState('details'); // 'details' | 'verify'
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    username: '',
    age: '',
    email: '',
    password: '',
    confirmPassword: '',
    favoriteGenre: 'Roman',
    readingGoal: '24',
    inviteCode: ''
  });

  const [otpCode, setOtpCode] = useState('');
  const [verificationMeta, setVerificationMeta] = useState(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setInterval(() => setResendCooldown(p => (p > 0 ? p - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [resendCooldown]);

  const strength = evaluatePasswordStrength(formData.password);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'username' ? value.toLowerCase().replace(/[^a-z0-9_.]/g, '') : value
    }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.firstName.trim() || !formData.lastName.trim() || !formData.username.trim() || !formData.age || !formData.email.trim() || !formData.password) {
      setError('Lütfen tüm zorunlu alanları doldurunuz.');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Girdiğiniz şifreler eşleşmiyor.');
      return;
    }

    if (!strength.isAcceptable) {
      setError('Güvenlik için şifreniz en az 6 karakter ve harf + rakam/sembol içermelidir.');
      return;
    }

    const avail = checkRegistrationAvailability({
      email: formData.email.trim(),
      username: formData.username.trim()
    });
    if (!avail.ok) {
      setError(avail.error);
      return;
    }

    setLoading(true);
    try {
      const sent = await requestEmailVerification({
        email: avail.normalizedEmail,
        fullName: `${formData.firstName.trim()} ${formData.lastName.trim()}`
      });
      if (!sent.ok) {
        setError(sent.error || 'Doğrulama kodu gönderilemedi.');
        return;
      }
      setVerificationMeta(sent);
      setOtpCode('');
      setResendCooldown(sent.retryAfterSeconds || 45);
      setStep('verify');
      setError('');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0) return;
    setLoading(true);
    try {
      const sent = await requestEmailVerification({
        email: formData.email.trim(),
        fullName: `${formData.firstName.trim()} ${formData.lastName.trim()}`
      });
      if (!sent.ok) {
        setError(sent.error || 'Kod yeniden gönderilemedi.');
        return;
      }
      setVerificationMeta(sent);
      setResendCooldown(sent.retryAfterSeconds || 45);
      setError('');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndFinish = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const vRes = await verifyEmailCode({
        email: formData.email.trim(),
        code: otpCode.trim()
      });
      if (!vRes.ok) {
        setError(vRes.error || 'Doğrulama kodu hatalı.');
        return;
      }

      const res = await registerUser({
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        username: formData.username.trim(),
        age: formData.age,
        email: formData.email.trim(),
        password: formData.password,
        favoriteGenre: formData.favoriteGenre,
        readingGoal: parseInt(formData.readingGoal, 10) || 24,
        inviteCode: formData.inviteCode.trim(),
        emailVerified: true,
        emailVerifiedAt: vRes.verifiedAt
      });
      if (!res.success) {
        setError(res.error || 'Kayıt başarısız oldu.');
      } else {
        setFormData({
          firstName: '',
          lastName: '',
          username: '',
          age: '',
          email: '',
          password: '',
          confirmPassword: '',
          favoriteGenre: 'Roman',
          readingGoal: '24',
          inviteCode: ''
        });
        setOtpCode('');
        setStep('details');
        setVerificationMeta(null);
        setError('');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isRegisterOpen}
      onClose={() => {
        setIsRegisterOpen(false);
        setError('');
      }}
      title={step === 'verify' ? 'E-posta Doğrulama' : 'Yeni Okur Kaydı'}
      maxWidth="460px"
    >
      {step === 'verify' ? (
        <form onSubmit={handleVerifyAndFinish} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              setStep('details');
              setError('');
            }}
            style={{ alignSelf: 'flex-start', padding: '4px 8px', fontSize: '0.78rem' }}
          >
            <ArrowLeft size={14} /> Bilgileri Düzenle
          </button>

          <div
            style={{
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              background: verificationMeta?.deliveredViaEmail ? 'rgba(16, 185, 129, 0.12)' : 'rgba(245, 158, 11, 0.12)',
              border: `1px solid ${verificationMeta?.deliveredViaEmail ? 'rgba(16, 185, 129, 0.35)' : 'rgba(245, 158, 11, 0.35)'}`,
              fontSize: '0.82rem'
            }}
          >
            <div>{verificationMeta?.notice}</div>
            {!verificationMeta?.deliveredViaEmail && verificationMeta?.previewCode && (
              <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                <strong style={{ fontFamily: 'monospace', fontSize: '1.15rem', letterSpacing: '3px', color: 'var(--color-primary)' }}>
                  {verificationMeta.previewCode}
                </strong>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setOtpCode(verificationMeta.previewCode)}
                >
                  Kodu Doldur
                </button>
              </div>
            )}
          </div>

          {error && (
            <div style={{ background: 'var(--color-danger-light)', border: '1px solid var(--color-danger)', borderRadius: 'var(--radius-xs)', padding: '10px 12px', color: 'var(--color-danger)', fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            placeholder="000000"
            value={otpCode}
            onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            style={{ width: '100%', padding: '10px', fontSize: '1.2rem', letterSpacing: '6px', textAlign: 'center', fontFamily: 'monospace' }}
            required
          />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
            <button type="button" className="btn btn-ghost btn-sm" disabled={resendCooldown > 0 || loading} onClick={handleResend}>
              <RefreshCw size={13} /> {resendCooldown > 0 ? `(${resendCooldown} sn)` : 'Tekrar Gönder'}
            </button>
            <button type="submit" disabled={loading || otpCode.length !== 6} className="btn btn-primary btn-sm">
              <CheckCircle2 size={14} /> {loading ? 'Doğrulanıyor...' : 'Doğrula ve Kaydı Aç'}
            </button>
          </div>
        </form>
      ) : (
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <img
            src={generateInitialsAvatar(`${formData.firstName} ${formData.lastName}`.trim(), formData.username)}
            alt="Avatar önizleme"
            style={{ width: '36px', height: '36px', borderRadius: '50%', border: '1.5px solid var(--color-primary)' }}
          />
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0 }}>
            Profiliniz tamamen boş ve kişisel baş harf avatarınızla oluşturulur.
          </p>
        </div>

        {error && (
          <div
            style={{
              background: 'var(--color-danger-light)',
              border: '1px solid var(--color-danger)',
              borderRadius: 'var(--radius-xs)',
              padding: '10px 12px',
              color: 'var(--color-danger)',
              fontSize: '0.84rem',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '4px' }}>
              Ad *
            </label>
            <input
              type="text"
              name="firstName"
              placeholder="Adınız"
              value={formData.firstName}
              onChange={handleChange}
              style={{ width: '100%', padding: '8px 10px', fontSize: '0.88rem' }}
              required
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '4px' }}>
              Soyad *
            </label>
            <input
              type="text"
              name="lastName"
              placeholder="Soyadınız"
              value={formData.lastName}
              onChange={handleChange}
              style={{ width: '100%', padding: '8px 10px', fontSize: '0.88rem' }}
              required
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '10px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '4px' }}>
              Kullanıcı Adı *
            </label>
            <input
              type="text"
              name="username"
              placeholder="ornek_okur"
              value={formData.username}
              onChange={handleChange}
              style={{ width: '100%', padding: '8px 10px', fontSize: '0.88rem' }}
              required
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '4px' }}>
              Yaş (18+) *
            </label>
            <input
              type="number"
              name="age"
              placeholder="24"
              min="18"
              value={formData.age}
              onChange={handleChange}
              style={{ width: '100%', padding: '8px 10px', fontSize: '0.88rem' }}
              required
            />
          </div>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '4px' }}>
            E-posta *
          </label>
          <input
            type="email"
            name="email"
            placeholder="ornek@eposta.com"
            value={formData.email}
            onChange={handleChange}
            style={{ width: '100%', padding: '8px 10px', fontSize: '0.88rem' }}
            required
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '4px' }}>
              Şifre *
            </label>
            <input
              type="password"
              name="password"
              placeholder="En az 6 karakter"
              value={formData.password}
              onChange={handleChange}
              style={{ width: '100%', padding: '8px 10px', fontSize: '0.88rem' }}
              required
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '4px' }}>
              Şifre Tekrar *
            </label>
            <input
              type="password"
              name="confirmPassword"
              placeholder="Doğrulayın"
              value={formData.confirmPassword}
              onChange={handleChange}
              style={{ width: '100%', padding: '8px 10px', fontSize: '0.88rem' }}
              required
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '10px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '4px' }}>
              Favori Tür
            </label>
            <select
              name="favoriteGenre"
              value={formData.favoriteGenre}
              onChange={handleChange}
              style={{ width: '100%', padding: '8px 10px', fontSize: '0.86rem' }}
            >
              <option value="Roman">Roman</option>
              {GENRES.map(g => (
                <option key={g.id} value={g.name}>{g.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-main)', marginBottom: '4px' }}>
              Yıllık Hedef
            </label>
            <input
              type="number"
              name="readingGoal"
              min="1"
              max="365"
              value={formData.readingGoal}
              onChange={handleChange}
              style={{ width: '100%', padding: '8px 10px', fontSize: '0.88rem' }}
            />
          </div>
        </div>

        {isRestrictedBeta && (
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--color-primary)', marginBottom: '4px' }}>
              Beta Davet Kodu *
            </label>
            <input
              type="text"
              name="inviteCode"
              placeholder="Davet kodu"
              value={formData.inviteCode}
              onChange={handleChange}
              style={{ width: '100%', padding: '8px 10px', fontSize: '0.9rem', fontFamily: 'monospace' }}
              required
            />
          </div>
        )}

        <span style={{ fontSize: '0.74rem', color: 'var(--text-dim)' }}>
          * Yalnızca 18 yaş ve üzeri okurlar kayıt olabilir. Parolanız PBKDF2-HMAC-SHA256 ile korunur.
        </span>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setIsRegisterOpen(false)}
          >
            Vazgeç
          </button>
          <button type="submit" disabled={loading} className="btn btn-primary btn-sm">
            <Mail size={14} /> {loading ? 'Kod Gönderiliyor...' : 'Onay Kodu Gönder'}
          </button>
        </div>
      </form>
      )}
    </Modal>
  );
};
