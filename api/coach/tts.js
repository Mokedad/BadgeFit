/* Hayden's voice (BadgeFit): the server turns a short line into speech with the Gemini key the
 * admin connected, and the phone plays it as an audio file. Safari on iPhone blocks or mutes its
 * own speech synthesis in too many ways (no tap, silent switch, right after the microphone), and
 * an audio file plays where that does not. One voice for everyone: a fixed, natural Gemini voice.
 * No voice options by design.
 *
 * Gemini only, since Claude has no voice: the Gemini key is used when the Coach runs on Gemini, and
 * also when it runs on another provider (Claude, for BadgeFit's Hayden) while a Gemini key is still
 * saved on the admin page, since keys are kept per provider. With no Gemini key the route answers
 * 501 and the phone falls back to its own speech synthesis. What leaves: only the line to be spoken (the words the phone would
 * say out loud anyway), never training data. Bounded per profile and cached by text, since the
 * workout cues repeat. */
import crypto from 'node:crypto';
import * as cfgStore from './config.js';
import { baseUrlFor } from './core/providers.js';

// Algenib: Gemini's low, gravelly male voice, the deepest of them (Orus read too bright, Puck too
// light), no accent asked for; COACH_TTS_VOICE picks another (Charon, Orus and Alnilam are male).
export const TTS_VOICE = process.env.COACH_TTS_VOICE || 'Algenib';
export const TTS_MODELS = (process.env.COACH_TTS_MODEL || 'gemini-2.5-flash-preview-tts,gemini-2.5-pro-preview-tts')
  .split(',').map(s => s.trim()).filter(Boolean);
export const STYLE = 'Say this in a deep, low, warm male voice, like a calm and confident personal trainer talking to one person standing next to him: natural and unhurried, with real warmth, never shouting, never like reading a script. Say exactly these words and nothing else:';
export const MAX_CHARS = 700;
const PER_WINDOW = 60, WINDOW_MS = 10 * 60 * 1000, CACHE_MAX = 300, TIMEOUT_MS = 30000;

/** The line as it will be spoken: plain text, one line, bounded; '' when there is nothing. */
export function cleanSpeech(text) {
  if (typeof text !== 'string') return '';
  return text.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/[*_#`>|~]/g, '').replace(/\s+/g, ' ').trim().slice(0, MAX_CHARS);
}

/** 16-bit mono PCM (what Gemini returns) wrapped in a WAV header, so any browser plays it. */
export function pcmToWav(pcm, rate = 24000) {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVE', 8);
  h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

const rateOf = mime => { const m = /rate=(\d+)/.exec(mime || ''); return m ? Number(m[1]) : 24000; };

/** The Gemini key the admin connected, or null (no Gemini key saved, per-profile without a key...). */
export function geminiKey(uid) {
  const cfg = cfgStore.load();
  if (cfg.provider === 'gemini') {
    const cred = cfgStore.credentialFor(uid);
    return cred.ok && cred.auth && cred.auth.token ? { key: cred.auth.token, base: baseUrlFor('gemini', cfg) } : null;
  }
  // Another provider answers (Claude for Hayden's words): the voice can still use the instance's
  // saved Gemini API key. Instance mode only, and an API key only: a per-profile setup has no
  // shared key to borrow, and nothing personal is spent on someone else's behalf.
  if (cfg.authMode !== 'instance') return null;
  const rec = cfgStore.authFor(cfg, 'gemini');
  if (!rec || rec.type !== 'apikey') return null;
  const auth = cfgStore.decrypt(rec.data);
  return auth && auth.token ? { key: auth.token, base: baseUrlFor('gemini', cfg) } : null;
}

/**
 * makeSpeaker() → { speak(uid, text) }: { ok: true, wav } or { ok: false, status, error }.
 * `fetchImpl`, `keyFor` and `now` are injectable for the tests.
 */
export function makeSpeaker({ fetchImpl = globalThis.fetch, keyFor = geminiKey, now = Date.now } = {}) {
  const cache = new Map(); // text → wav, oldest first
  const hits = new Map(); // uid → [times]
  let workingModel = null;

  async function speak(uid, raw) {
    const text = cleanSpeech(raw);
    if (!text) return { ok: false, status: 400, error: 'nothing to say' };
    const cached = cache.get(text);
    if (cached) { cache.delete(text); cache.set(text, cached); return { ok: true, wav: cached }; }
    const t = now();
    const mine = (hits.get(uid) || []).filter(x => t - x < WINDOW_MS);
    if (mine.length >= PER_WINDOW) return { ok: false, status: 429, error: 'Hayden has talked a lot just now. Give it a few minutes.' };
    const cred = keyFor(uid);
    if (!cred) return { ok: false, status: 501, error: 'the server voice needs a Google Gemini key' };
    mine.push(t); hits.set(uid, mine);

    let lastError = 'no voice model answered';
    for (const model of workingModel ? [workingModel, ...TTS_MODELS.filter(m => m !== workingModel)] : TTS_MODELS) {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
      try {
        const res = await fetchImpl(`${cred.base}/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
          method: 'POST',
          signal: ctl.signal,
          headers: { 'content-type': 'application/json', 'x-goog-api-key': cred.key },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `${STYLE} ${text}` }] }],
            generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: TTS_VOICE } } } },
          }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) { lastError = (data && data.error && data.error.message) || `HTTP ${res.status}`; if (res.status === 404 || res.status === 400) continue; break; }
        const part = (((data && data.candidates) || [])[0]?.content?.parts || []).find(p => p.inlineData && p.inlineData.data);
        if (!part) { lastError = 'the voice model sent no audio'; continue; }
        const wav = pcmToWav(Buffer.from(part.inlineData.data, 'base64'), rateOf(part.inlineData.mimeType));
        workingModel = model;
        cache.set(text, wav);
        while (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
        return { ok: true, wav };
      } catch (e) {
        lastError = e && e.name === 'AbortError' ? 'the voice took too long' : 'the voice could not be reached';
      } finally { clearTimeout(timer); }
    }
    return { ok: false, status: 502, error: lastError };
  }
  return { speak };
}

export const textHash = text => crypto.createHash('sha256').update(text).digest('hex').slice(0, 16);
