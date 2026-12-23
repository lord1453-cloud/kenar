/**
 * Kitap Kulübü — Kapsamlı API Güvenlik ve Sızma Testi Senaryoları (Security Audit Test Suite)
 * 
 * Kullanım:
 *   node scripts/security-audit.js
 */

const BASE_URL = process.env.API_BASE_URL || 'http://localhost:5000';
const FOUNDER_EMAIL = process.env.FOUNDER_EMAIL || 'kurucu@kitapkulubu.com';
const FOUNDER_PASSWORD = process.env.FOUNDER_PASSWORD || 'FounderAudit!2026';

async function runSecurityAudit() {
  console.log('╔═════════════════════════════════════════════════════════════════════╗');
  console.log('║   KİTAP KULÜBÜ — KAPSAMLI API GÜVENLİK VE SERTLEŞTİRME TESTİ       ║');
  console.log('╚═════════════════════════════════════════════════════════════════════╝\n');

  let passed = 0;
  let failed = 0;

  async function secTest(code, title, fn) {
    try {
      process.stdout.write(`[SEC-${code}] ${title}... `);
      await fn();
      console.log('✅ GÜVENLİ (ENGELLENDİ / KORUNDU)');
      passed++;
    } catch (e) {
      console.log('❌ AÇIK / HATA:', e.message);
      failed++;
    }
  }

  // 1. Header Spoofing (x-user-id ile Kurucu rolünü taklit etme testi)
  await secTest('01', 'Kimlik Taklidi Testi: Token olmadan x-user-id: user-1 ile admin endpoint çağrısı', async () => {
    const res = await fetch(`${BASE_URL}/api/admin/stats`, {
      headers: { 'x-user-id': 'user-1' }
    });
    if (res.status === 200) {
      throw new Error('KRİTİK AÇIK: Sahte x-user-id kabul edildi ve 200 döndü!');
    }
    if (res.status !== 401) {
      throw new Error(`Beklenen 401, alınan: ${res.status}`);
    }
  });

  // 2. Korumasız Kurucu Profilini Değiştirme Testi (Account Takeover)
  await secTest('02', 'Hesap Ele Geçirme: Yetkisiz PATCH /api/auth/founder-profile çağrısı', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/founder-profile`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'hacker@saldirgan.com', password: 'pwned_password' })
    });
    if (res.status === 200) {
      throw new Error('KRİTİK AÇIK: Kurucu profili şifresiz/yetkisiz değiştirilebildi!');
    }
    if (res.status !== 401 && res.status !== 403) {
      throw new Error(`Beklenen 401/403, alınan: ${res.status}`);
    }
  });

  // 3. Genel Kullanıcı Listesi İfşası (Public Scraping Testi)
  await secTest('03', 'Veri Sızıntısı: Giriş yapmadan GET /api/auth/users çağrısı', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/users`);
    if (res.status === 200) {
      throw new Error('AÇIK: Tüm kullanıcı listesi yetkisiz şekilde çekilebiliyor!');
    }
    if (res.status !== 401) {
      throw new Error(`Beklenen 401, alınan: ${res.status}`);
    }
  });

  // 4. Okuma Seansları Veri Sızıntısı Testi
  await secTest('04', 'Kişisel Veri Korunumu: Giriş yapmadan GET /api/sessions çağrısı', async () => {
    const res = await fetch(`${BASE_URL}/api/sessions`);
    if (res.status === 200) {
      throw new Error('AÇIK: Tüm kullanıcıların okuma seansları yetkisiz ifşa ediliyor!');
    }
    if (res.status !== 401) {
      throw new Error(`Beklenen 401, alınan: ${res.status}`);
    }
  });

  // 5. Özel Oda Mesajlarını Dinleme Testi
  await secTest('05', 'Gizlilik Testi: Giriş yapmadan GET /api/rooms/room-1/messages çağrısı', async () => {
    const res = await fetch(`${BASE_URL}/api/rooms/room-1/messages`);
    if (res.status === 200) {
      throw new Error('AÇIK: Oda mesajları oturumsuz kullanıcılara açık!');
    }
    if (res.status !== 401) {
      throw new Error(`Beklenen 401, alınan: ${res.status}`);
    }
  });

  // 6. Bilgi İfşası Testi: GET /api/beta/status yanıtında gizli e-posta var mı?
  await secTest('06', 'Bilgi İfşası: GET /api/beta/status içinde designatedTesterEmail sızıntısı', async () => {
    const res = await fetch(`${BASE_URL}/api/beta/status`);
    const data = await res.json();
    if (data.designatedTesterEmail) {
      throw new Error(`AÇIK: Özel testçi e-postası genel API'de sızdırılıyor: ${data.designatedTesterEmail}`);
    }
  });

  // 7. Geçerli Kurucu Girişi ve Token Alımı
  let founderToken = null;
  await secTest('07', 'Kimlik Doğrulama: Kurucu girişi ve kriptografik Bearer token alımı', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: FOUNDER_EMAIL, password: FOUNDER_PASSWORD })
    });
    const data = await res.json();
    if (!data.success || !data.token) {
      throw new Error('Geçerli token üretilemedi: ' + (data.error || 'Token yok'));
    }
    founderToken = data.token;
  });

  // 7b. Kurucu hesabında eski 123456 ve hash_sha256_kurucu2026 arka kapılarının kapalı olduğu testi
  await secTest('14', 'Kurucu Hesap Koruması: 123456 ve eski demo hash ile Kurucu girişi engelli', async () => {
    for (const badPass of ['123456', 'hash_sha256_kurucu2026']) {
      const badRes = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: FOUNDER_EMAIL, password: badPass })
      });
      if (badRes.status === 200) {
        throw new Error(`KRİTİK AÇIK: Kurucu hesabına "${badPass}" ile giriş yapılabildi!`);
      }
    }
  });

  // 8. Doğrulanmış Token ile Yetkili Erişim
  await secTest('08', 'Yetki Doğrulaması: Kriptografik Bearer token ile Admin API çağrısı', async () => {
    const res = await fetch(`${BASE_URL}/api/admin/stats`, {
      headers: { 'Authorization': `Bearer ${founderToken}` }
    });
    if (res.status !== 200) {
      throw new Error(`Geçerli token reddedildi! Durum: ${res.status}`);
    }
  });

  // 9. Güvenli Kullanıcı Listeleme (Maskeleme Testi)
  await secTest('09', 'Hassas Veri Maskeleme: GET /api/auth/users yanıtında passwordHash olmamalı', async () => {
    const res = await fetch(`${BASE_URL}/api/auth/users`, {
      headers: { 'Authorization': `Bearer ${founderToken}` }
    });
    const users = await res.json();
    if (!Array.isArray(users) || users.length === 0) {
      throw new Error('Kullanıcı listesi alınamadı');
    }
    const hasHash = users.some(u => u.passwordHash !== undefined);
    if (hasHash) {
      throw new Error('AÇIK: Kullanıcı listesinde passwordHash alanı sızıyor!');
    }
  });

  // 10. HTTP Güvenlik Başlıkları Testi
  await secTest('10', 'Güvenlik Başlıkları: nosniff, DENY, XSS koruma başlıkları', async () => {
    const res = await fetch(`${BASE_URL}/health`);
    const nosniff = res.headers.get('x-content-type-options');
    const xframe = res.headers.get('x-frame-options');
    if (nosniff !== 'nosniff') throw new Error('X-Content-Type-Options: nosniff başlığı eksik!');
    if (xframe !== 'DENY') throw new Error('X-Frame-Options: DENY başlığı eksik!');
  });

  // 11. Scrypt Tuzlu Parola Doğrulama & Evrensel '123456' Arka Kapısının Kapatılması
  let inviteCode = null;
  await secTest('11', 'Parola Politikası: Evrensel 123456 arka kapısı kapalı & scrypt doğrulama aktif', async () => {
    const betaRes = await fetch(`${BASE_URL}/api/beta/testers`, {
      headers: { 'Authorization': `Bearer ${founderToken}` }
    });
    const betaData = await betaRes.json();
    inviteCode = betaData.activeInviteCodes?.[0] || 'KENAR-2026';

    const uniqueEmail = `audit_sec11_${Date.now()}@test.kenar`;
    const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        firstName: 'Denetim',
        lastName: 'Okuru',
        age: 25,
        email: uniqueEmail,
        password: 'StrongPassword!2026',
        inviteCode
      })
    });
    const regData = await regRes.json();
    if (!regRes.ok || !regData.success) {
      throw new Error(`Kayıt başarısız: ${regData.error || regRes.status}`);
    }

    const backdoorRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: uniqueEmail, password: '123456' })
    });
    if (backdoorRes.status === 200) {
      throw new Error('KRİTİK AÇIK: Yeni kullanıcı hesabına 123456 arka kapısı ile giriş yapılabildi!');
    }

    const validRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: uniqueEmail, password: 'StrongPassword!2026' })
    });
    const validData = await validRes.json();
    if (!validRes.ok || !validData.token) {
      throw new Error('Scrypt ile hashlenmiş doğru parola kabul edilmedi!');
    }
  });

  // 12. Derinlemesine Savunma (CSP, Referrer-Policy, COOP Başlıkları)
  await secTest('12', 'Savunma Başlıkları: CSP, Referrer-Policy ve COOP aktif olmalı', async () => {
    const res = await fetch(`${BASE_URL}/health`);
    const csp = res.headers.get('content-security-policy');
    const refPolicy = res.headers.get('referrer-policy');
    const coop = res.headers.get('cross-origin-opener-policy');
    if (!csp || !csp.includes("frame-ancestors 'none'")) {
      throw new Error('Content-Security-Policy frame-ancestors none eksik!');
    }
    if (refPolicy !== 'strict-origin-when-cross-origin') {
      throw new Error(`Referrer-Policy hatalı: ${refPolicy}`);
    }
    if (coop !== 'same-origin') {
      throw new Error(`Cross-Origin-Opener-Policy hatalı: ${coop}`);
    }
  });

  // 13. Kayıt Anında Veri Maskeleme & XSS Temizliği
  await secTest('13', 'Kayıt Güvenliği: /register yanıtında passwordHash maskeli ve XSS etiketleri temiz', async () => {
    const xssEmail = `audit_xss_${Date.now()}@test.kenar`;
    const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        firstName: '<script>alert(1)</script>Ayse',
        lastName: 'Okur',
        age: 22,
        email: xssEmail,
        password: 'XssGuard!Password1',
        inviteCode
      })
    });
    const regData = await regRes.json();
    if (!regRes.ok || !regData.user) {
      throw new Error(`XSS test kaydı başarısız: ${regData.error || regRes.status}`);
    }
    if (regData.user.passwordHash !== undefined) {
      throw new Error('AÇIK: /register yanıtında passwordHash ifşa edildi!');
    }
    if (String(regData.user.firstName).toLowerCase().includes('<script')) {
      throw new Error('AÇIK: Kayıt adındaki <script> etiketi temizlenmedi!');
    }
  });

  console.log('\n═════════════════════════════════════════════════════════════════════');
  console.log(`GÜVENLİK TESTİ SONUCU: ${passed} / ${passed + failed} KONTROL BAŞARILI`);
  if (failed === 0) {
    console.log('🛡️  TÜM AÇIK APİ VE GÜVENLİK ZAFİYETLERİ BAŞARIYLA KAPATILDI!');
  } else {
    console.log(`⚠️  ${failed} GÜVENLİK TESTİ BAŞARISIZ OLDU.`);
  }
  console.log('═════════════════════════════════════════════════════════════════════\n');

  if (failed > 0) process.exit(1);
}

runSecurityAudit().catch(err => {
  console.error('Güvenlik denetimi sırasında hata:', err);
  process.exit(1);
});
