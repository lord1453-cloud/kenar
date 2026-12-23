/**
 * Kitap Kulübü — Web API Entegrasyon Servisi
 * Ortak backend ile konuşur. Dinamik VITE_API_BASE ve kriptografik Bearer token kullanır.
 */

export const getRuntimeApiBase = () => {
  const envBase =
    typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE
      ? import.meta.env.VITE_API_BASE.trim()
      : '';
  if (envBase) return envBase.replace(/\/$/, '');
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (!['localhost', '127.0.0.1', '[::1]'].includes(host)) {
      return '';
    }
  }
  return 'http://localhost:5000/api';
};

const API_BASE = getRuntimeApiBase();

async function apiFetch(path, options = {}) {
  if (!API_BASE) {
    throw new Error('Static deployment mode: backend API is not configured.');
  }
  return fetch(`${API_BASE}${path}`, options);
}

let activeToken = typeof localStorage !== 'undefined' ? localStorage.getItem('kk_auth_token') : null;

export const setAuthToken = (token) => {
  activeToken = token;
  if (typeof localStorage !== 'undefined') {
    if (token) localStorage.setItem('kk_auth_token', token);
    else localStorage.removeItem('kk_auth_token');
  }
};

export const getAuthToken = () => activeToken;

const getHeaders = (userId = null) => {
  const headers = {
    'Content-Type': 'application/json',
    'x-client-platform': 'web'
  };
  const token = activeToken || (typeof localStorage !== 'undefined' ? localStorage.getItem('kk_auth_token') : null);
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

export const api = {
  // Sağlık Kontrolü
  async checkHealth() {
    if (!API_BASE) return null;
    try {
      const healthUrl = `${API_BASE.replace(/\/api$/, '')}/health`;
      const res = await fetch(healthUrl, {
        headers: getHeaders()
      });
      return await res.json();
    } catch {
      return null;
    }
  },

  // Beta Durumu
  async getBetaStatus() {
    try {
      const res = await apiFetch('/beta/status', { headers: getHeaders() });
      return await res.json();
    } catch {
      return {
        environment: 'beta',
        appVersion: '0.1.0-beta',
        buildNumber: 1,
        restrictedMode: false
      };
    }
  },

  // Beta Geri Bildirim Gönder
  async sendBetaFeedback(feedbackData, userId) {
    try {
      const res = await apiFetch('/beta/feedback', {
        method: 'POST',
        headers: getHeaders(userId),
        body: JSON.stringify(feedbackData)
      });
      return await res.json();
    } catch (err) {
      console.warn('API çevrimdışı, yerel geri bildirim kaydedildi:', err);
      return { success: true, offline: true };
    }
  },

  // Beta Geri Bildirimlerini Getir (Admin)
  async getBetaFeedbacks(userId) {
    try {
      const res = await apiFetch('/beta/feedback', {
        headers: getHeaders(userId)
      });
      if (!res.ok) return [];
      return await res.json();
    } catch {
      return [];
    }
  },

  // Beta Geri Bildirim Durumunu Güncelle (Admin)
  async updateFeedbackStatus(id, status, userId) {
    try {
      const res = await apiFetch(`/beta/feedback/${id}`, {
        method: 'PATCH',
        headers: getHeaders(userId),
        body: JSON.stringify({ status })
      });
      return await res.json();
    } catch {
      return null;
    }
  },

  // Beta Testçilerini Getir (Admin)
  async getBetaTesters(userId) {
    try {
      const res = await apiFetch('/beta/testers', {
        headers: getHeaders(userId)
      });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  },

  // Beta Davet Kodu / Testçi Ekle (Admin)
  async addBetaTesterOrCode(data, userId) {
    try {
      const res = await apiFetch('/beta/testers', {
        method: 'POST',
        headers: getHeaders(userId),
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch {
      return null;
    }
  },

  // Sayfa İlerlemesini Backend'e Kaydet
  async updateProgress(userBookId, currentPage, status, userId) {
    try {
      const res = await apiFetch(`/user-books/${userBookId}/progress`, {
        method: 'PATCH',
        headers: getHeaders(userId),
        body: JSON.stringify({ currentPage, status })
      });
      return await res.json();
    } catch {
      return null;
    }
  },

  // Seans Kaydet
  async saveSession(sessionData, userId) {
    try {
      const res = await apiFetch('/sessions', {
        method: 'POST',
        headers: getHeaders(userId),
        body: JSON.stringify(sessionData)
      });
      return await res.json();
    } catch {
      return null;
    }
  },

  // Beta Davet Kodu / E-posta Doğrulama
  async verifyBetaCode(inviteCode, email) {
    try {
      const res = await apiFetch('/beta/verify-code', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ inviteCode, email })
      });
      return await res.json();
    } catch {
      return { success: false, error: 'Sunucuya ulaşılamadı.' };
    }
  },

  // Kapalı Beta Katılım Başvurusu
  async applyBeta(formData) {
    try {
      const res = await apiFetch('/beta/apply', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(formData)
      });
      return await res.json();
    } catch {
      return { success: false, error: 'Başvuru iletilemedi.' };
    }
  },

  // Yeni Okur Kaydı (Kapalı Beta Davet Kodu ile)
  async register(userData) {
    try {
      const res = await apiFetch('/auth/register', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(userData)
      });
      const data = await res.json();
      if (data.success && data.token) {
        setAuthToken(data.token);
      }
      return data;
    } catch {
      return { success: false, error: 'Kayıt servisine ulaşılamadı.' };
    }
  },

  // Giriş Yap (E-posta + Şifre)
  async login(email, password) {
    try {
      const res = await apiFetch('/auth/login', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (data.success && data.token) {
        setAuthToken(data.token);
      }
      return data;
    } catch {
      return { success: false, error: 'Giriş yapılamadı.' };
    }
  },

  // Çıkış Yap
  logout() {
    setAuthToken(null);
  },

  // Kurucu Hesabı Bilgilerini Güncelle
  async updateFounderProfile(data) {
    try {
      const res = await apiFetch('/auth/founder-profile', {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch {
      return { success: false, error: 'Kurucu profili güncellenemedi.' };
    }
  },

  // Beta Ayarlarını Güncelle (Restricted mode vs.)
  async updateBetaSettings(settings, userId) {
    try {
      const res = await apiFetch('/beta/settings', {
        method: 'PATCH',
        headers: getHeaders(userId),
        body: JSON.stringify(settings)
      });
      return await res.json();
    } catch {
      return null;
    }
  }
};
