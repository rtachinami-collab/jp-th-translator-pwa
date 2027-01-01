import type { Language } from '../types';

let cachedVoices: SpeechSynthesisVoice[] = [];

function loadVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return [];
  }
  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) {
    cachedVoices = voices;
  }
  return cachedVoices;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = () => {
    loadVoices();
  };
}

function pickVoice(lang: Language): SpeechSynthesisVoice | null {
  const voices = loadVoices();
  const targetPrefix = lang === 'th' ? 'th' : 'ja';
  const targetExact = lang === 'th' ? 'th-th' : 'ja-jp';

  // Prefer native/natural voices (Google, Apple Kanya/Kyoko/O-Ren, Microsoft Premwadee/Nanami)
  const matching = voices.filter((v) =>
    v.lang.toLowerCase().replace('_', '-').startsWith(targetPrefix)
  );
  if (matching.length === 0) return null;

  const preferredKeywords =
    lang === 'th'
      ? ['google', 'premwadee', 'kanya', 'narisa', 'niwat']
      : ['google', 'nanami', 'kyoko', 'o-ren', 'haruka'];

  for (const kw of preferredKeywords) {
    const found = matching.find((v) => v.name.toLowerCase().includes(kw));
    if (found) return found;
  }

  const exact = matching.find(
    (v) => v.lang.toLowerCase().replace('_', '-') === targetExact
  );
  return exact ?? matching[0];
}

/**
 * Call inside a direct user gesture (button tap) to unlock mobile Safari TTS
 */
export function unlockSpeechSynthesis(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    loadVoices();
    const silent = new SpeechSynthesisUtterance('');
    silent.volume = 0;
    window.speechSynthesis.speak(silent);
  } catch {
    // ignore
  }
}

export function stopSpeaking(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
}

export function speakText(params: {
  text: string;
  lang: Language;
  rate?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    params.onError?.();
    return false;
  }

  const trimmed = params.text.trim();
  if (!trimmed) {
    params.onEnd?.();
    return false;
  }

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(trimmed);
  utterance.lang = params.lang === 'th' ? 'th-TH' : 'ja-JP';
  utterance.rate = params.rate ?? 0.95;
  utterance.pitch = 1.0;

  const voice = pickVoice(params.lang);
  if (voice) {
    utterance.voice = voice;
  }

  utterance.onstart = () => params.onStart?.();
  utterance.onend = () => params.onEnd?.();
  utterance.onerror = () => params.onError?.();

  window.speechSynthesis.speak(utterance);
  return true;
}
