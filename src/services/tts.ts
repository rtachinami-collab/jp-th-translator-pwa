import type { Language } from '../types';

let cachedVoices: SpeechSynthesisVoice[] = [];
let pendingSpeakTimer: number | null = null;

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
 * Call inside a direct user gesture (button tap) to unlock mobile Safari/Chrome TTS
 */
export function unlockSpeechSynthesis(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    loadVoices();
    const synth = window.speechSynthesis;
    if (synth.paused) {
      synth.resume();
    }
    const silent = new SpeechSynthesisUtterance(' ');
    silent.volume = 0;
    silent.rate = 10;
    synth.speak(silent);
  } catch {
    // ignore
  }
}

export function stopSpeaking(): void {
  if (pendingSpeakTimer !== null) {
    clearTimeout(pendingSpeakTimer);
    pendingSpeakTimer = null;
  }
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const synth = window.speechSynthesis;
  if (synth.speaking || synth.pending) {
    synth.cancel();
  }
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

  if (pendingSpeakTimer !== null) {
    clearTimeout(pendingSpeakTimer);
    pendingSpeakTimer = null;
  }

  const synth = window.speechSynthesis;
  const wasActive = synth.speaking || synth.pending;
  if (wasActive) {
    synth.cancel();
  }

  const doSpeak = () => {
    pendingSpeakTimer = null;
    if (synth.paused) {
      synth.resume();
    }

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

    synth.speak(utterance);
  };

  // Avoid iOS Safari bug where cancel() immediately followed by speak() drops the utterance
  if (wasActive) {
    pendingSpeakTimer = window.setTimeout(doSpeak, 65);
  } else {
    doSpeak();
  }

  return true;
}
