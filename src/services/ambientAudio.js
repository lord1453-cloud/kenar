/**
 * Kenar — Web Audio API Tabanlı Ortam Sesi Sentezleyici
 * Harici ses dosyası bağımlılığı olmadan yağmur, kütüphane ve şömine atmosferi üretir.
 */

class AmbientAudioEngine {
  constructor() {
    this.ctx = null;
    this.source = null;
    this.gainNode = null;
    this.activeType = null;
  }

  start(type = 'rain') {
    this.stop();
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      this.ctx = new AudioCtx();
      const bufferSize = this.ctx.sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);

      // Kahverengi / pembe gürültü üretimi
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= type === 'fire' ? 2.8 : 2.1;
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      const filter = this.ctx.createBiquadFilter();
      if (type === 'rain') {
        filter.type = 'bandpass';
        filter.frequency.value = 950;
        filter.Q.value = 0.6;
      } else if (type === 'fire') {
        filter.type = 'lowpass';
        filter.frequency.value = 420;
      } else {
        filter.type = 'lowpass';
        filter.frequency.value = 680;
      }

      this.gainNode = this.ctx.createGain();
      this.gainNode.gain.value = 0.14;

      noise.connect(filter);
      filter.connect(this.gainNode);
      this.gainNode.connect(this.ctx.destination);
      noise.start();

      this.source = noise;
      this.activeType = type;
    } catch {
      this.activeType = null;
    }
  }

  stop() {
    try {
      if (this.source) {
        this.source.stop();
        this.source.disconnect();
      }
      if (this.ctx) {
        this.ctx.close();
      }
    } catch {
      // ignore cleanup errors
    }
    this.source = null;
    this.ctx = null;
    this.gainNode = null;
    this.activeType = null;
  }

  toggle(type = 'rain') {
    if (this.activeType === type) {
      this.stop();
      return null;
    }
    this.start(type);
    return type;
  }
}

export const ambientAudio = new AmbientAudioEngine();
