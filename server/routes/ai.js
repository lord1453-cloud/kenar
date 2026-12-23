import express from 'express';
import { createRateLimiter, sanitizeInput } from '../middleware/authAndPlatform.js';

const router = express.Router();

const aiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 30,
  message: 'Yapay zeka hız sınırı: Lütfen bir dakika sonra tekrar deneyiniz.'
});

router.get('/status', (req, res) => {
  const hasGemini = Boolean(process.env.GEMINI_API_KEY);
  const hasOpenAI = Boolean(process.env.OPENAI_API_KEY);
  res.json({
    ok: true,
    liveLLMConfigured: hasGemini || hasOpenAI,
    provider: hasGemini ? 'gemini' : hasOpenAI ? 'openai' : 'client-semantic-fallback'
  });
});

router.post('/chat', aiLimiter, async (req, res) => {
  const { prompt, systemPrompt, history } = req.body || {};
  if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
    return res.status(400).json({ error: 'İstek metni boş olamaz.' });
  }

  const cleanPrompt = sanitizeInput(prompt, 2000);
  const sys = sanitizeInput(
    systemPrompt || 'Sen Kenar Kitap Kulübü edebi yapay zeka asistanısın. Türkçe, sıcak ve kısa yanıt ver.',
    10000
  );
  const cleanHistory = Array.isArray(history)
    ? history
        .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string' && m.text.trim())
        .slice(-6)
        .map(m => ({ role: m.role, text: sanitizeInput(m.text, 1000) }))
    : [];

  try {
    if (process.env.GEMINI_API_KEY) {
      const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
      const contents = [
        ...cleanHistory.map(m => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.text }]
        })),
        { role: 'user', parts: [{ text: cleanPrompt }] }
      ];
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: sys }] },
            contents,
            generationConfig: { temperature: 0.65, maxOutputTokens: 900 }
          })
        }
      );
      if (r.ok) {
        const data = await r.json();
        const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (reply) return res.json({ reply, source: 'server-gemini' });
      }
    }

    if (process.env.OPENAI_API_KEY) {
      const openAiMsgs = [
        { role: 'system', content: sys },
        ...cleanHistory.map(m => ({ role: m.role, content: m.text })),
        { role: 'user', content: cleanPrompt }
      ];
      const r = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
          messages: openAiMsgs,
          temperature: 0.6,
          max_tokens: 900
        })
      });
      if (r.ok) {
        const data = await r.json();
        const reply = data?.choices?.[0]?.message?.content;
        if (reply) return res.json({ reply, source: 'server-openai' });
      }
    }

    return res.json({ reply: null, source: 'fallback' });
  } catch (err) {
    console.warn('AI proxy fallback:', err?.message);
    return res.json({ reply: null, source: 'fallback' });
  }
});

export default router;
