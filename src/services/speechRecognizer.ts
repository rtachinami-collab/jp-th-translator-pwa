import type { Language } from '../types';

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionResultList {
  readonly length: number;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionEvent extends Event {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent extends Event {
  readonly error: string;
  readonly message?: string;
}

interface BrowserSpeechRecognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((ev: SpeechRecognitionEvent) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isWebSpeechSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export class FreeSpeechRecognizer {
  private recognition: BrowserSpeechRecognition | null = null;
  private finalTranscript = '';
  private interimTranscript = '';
  private stoppedManually = false;
  private silenceTimer: number | null = null;
  private resolveStop: ((text: string) => void) | null = null;

  private clearSilenceTimer(): void {
    if (this.silenceTimer !== null) {
      clearTimeout(this.silenceTimer);
      this.silenceTimer = null;
    }
  }

  start(params: {
    lang: Language;
    silenceMs?: number;
    onTranscript: (text: string) => void;
    onAutoEnd?: (finalText: string) => void;
    onError: (message: string) => void;
  }): void {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      throw new Error(
        'このブラウザは無料の音声認識（Web Speech API）に非対応です。Chrome / Safari / Edge をお使いください。'
      );
    }

    this.cancel();
    this.finalTranscript = '';
    this.interimTranscript = '';
    this.stoppedManually = false;
    this.resolveStop = null;

    const silenceMs = params.silenceMs ?? 1200;

    const isIOS =
      typeof navigator !== 'undefined' &&
      /iPad|iPhone|iPod/.test(navigator.userAgent);

    const rec = new Ctor();
    rec.lang = params.lang === 'ja' ? 'ja-JP' : 'th-TH';
    // iOS Safari handles continuous=false much more reliably
    rec.continuous = !isIOS;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    this.recognition = rec;

    rec.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const text = res[0]?.transcript ?? '';
        if (res.isFinal) {
          this.finalTranscript += text;
        } else {
          interim += text;
        }
      }
      this.interimTranscript = interim;
      const combined = (this.finalTranscript + this.interimTranscript).trim();
      params.onTranscript(combined);

      // Auto-finish after `silenceMs` of pause once the user has spoken
      if (combined && silenceMs > 0) {
        this.clearSilenceTimer();
        this.silenceTimer = window.setTimeout(() => {
          this.silenceTimer = null;
          if (!this.stoppedManually && this.recognition) {
            try {
              this.recognition.stop();
            } catch {
              // ignore
            }
          }
        }, silenceMs);
      }
    };

    rec.onerror = (event) => {
      this.clearSilenceTimer();
      if (event.error === 'aborted' && this.stoppedManually) return;
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        params.onError(
          'マイクの使用が許可されていません。ブラウザの設定でマイクを許可してください。'
        );
      } else if (event.error === 'no-speech') {
        params.onError('音声が聞き取れませんでした。もう一度お話しください。');
      } else if (event.error === 'network') {
        params.onError('音声認識サーバーへの接続に失敗しました。通信環境をご確認ください。');
      } else {
        params.onError(`音声認識エラー (${event.error})`);
      }
    };

    rec.onend = () => {
      this.clearSilenceTimer();
      const combined = (this.finalTranscript + this.interimTranscript).trim();
      this.recognition = null;
      if (this.resolveStop) {
        const resolver = this.resolveStop;
        this.resolveStop = null;
        resolver(combined);
      } else if (!this.stoppedManually) {
        params.onAutoEnd?.(combined);
      }
    };

    rec.start();
  }

  stop(): Promise<string> {
    this.stoppedManually = true;
    this.clearSilenceTimer();
    const currentText = (this.finalTranscript + this.interimTranscript).trim();

    if (!this.recognition) {
      return Promise.resolve(currentText);
    }

    return new Promise<string>((resolve) => {
      const timeout = window.setTimeout(() => {
        this.resolveStop = null;
        resolve((this.finalTranscript + this.interimTranscript).trim());
      }, 900);

      this.resolveStop = (text) => {
        clearTimeout(timeout);
        resolve(text);
      };

      try {
        this.recognition?.stop();
      } catch {
        clearTimeout(timeout);
        this.resolveStop = null;
        resolve(currentText);
      }
    });
  }

  cancel(): void {
    this.stoppedManually = true;
    this.clearSilenceTimer();
    this.resolveStop = null;
    if (this.recognition) {
      try {
        this.recognition.abort();
      } catch {
        // ignore
      }
      this.recognition = null;
    }
  }
}
