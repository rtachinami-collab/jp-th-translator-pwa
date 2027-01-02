export type Language = 'ja' | 'th';

export type ThaiPoliteness = 'male' | 'female' | 'neutral';

export interface TranslationItem {
  id: string;
  sourceLang: Language;
  targetLang: Language;
  originalText: string;
  translatedText: string;
  /** Katakana pronunciation guide for the Thai sentence */
  thaiKatakana: string;
  timestamp: number;
  isDemo?: boolean;
}

export interface AppSettings {
  apiKey: string;
  model: string;
  politeness: ThaiPoliteness;
  speechRate: number;
  autoSpeak: boolean;
  demoMode: boolean;
  /** Milliseconds of silence after speaking before auto-translating */
  silenceMs: number;
}

export type RecorderStatus = 'idle' | 'recording' | 'processing' | 'error';
