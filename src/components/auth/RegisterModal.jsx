import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { useApp } from '../../context/AppContext';
import { UserCheck, AlertCircle } from 'lucide-react';
import { GENRES } from '../../data/genres';
import { evaluatePasswordStrength } from '../../services/securityService';

export const RegisterModal = () => {
  const { isRegisterOpen, setIsRegisterOpen, registerUser, betaStatus } = useApp();
  const isRestrictedBeta = Boolean(betaStatus?.restrictedMode);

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

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const strength = evaluatePasswordStrength(formData.password);

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.firstName.trim() || !formData.lastName.trim() || !formData.age || !formData.email.trim() || !formData.password) {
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

    setLoading(true);
    try {
      const res = await registerUser({
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        username: formData.username.trim() || undefined,
        age: formData.age,
        email: formData.email.trim(),
        password: formData.password,
        favoriteGenre: formData.favoriteGenre,
        readingGoal: parseInt(formData.readingGoal, 10) || 24,
        inviteCode: formData.inviteCode.trim()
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
      title="Yeni Okur Kaydı"
      maxWidth="460px"
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', margin: 0 }}>
          Kenar okuma topluluğuna katılmak için bilgilerinizi eksiksiz doldurunuz.
        </p>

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
              Kullanıcı Adı
            </label>
            <input
              type="text"
              name="username"
              placeholder="ornek_okur"
              value={formData.username}
              onChange={handleChange}
              style={{ width: '100%', padding: '8px 10px', fontSize: '0.88rem' }}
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
            <UserCheck size={14} /> {loading ? 'Kaydediliyor...' : 'Kaydı Tamamla'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
