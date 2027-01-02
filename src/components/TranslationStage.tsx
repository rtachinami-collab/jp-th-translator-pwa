import { Volume2, VolumeX, Sparkles, Home } from 'lucide-react';
import type { Language, RecorderStatus, TranslationItem } from '../types';

interface TranslationStageProps {
  status: RecorderStatus;
  activeLang: Language | null;
  audioLevel: number;
  elapsedSec: number;
  liveTranscript: string;
  isFreeMode: boolean;
  currentItem: TranslationItem | null;
  isPlaying: boolean;
  onReplay: (item: TranslationItem) => void;
  onStopSpeaking: () => void;
  onGoHome: () => void;
}

const WAVE_WEIGHTS = [0.35, 0.65, 0.9, 1.0, 0.8, 1.0, 0.85, 0.6, 0.4];

export function TranslationStage({
  status,
  activeLang,
  audioLevel,
  elapsedSec,
  liveTranscript,
  isFreeMode,
  currentItem,
  isPlaying,
  onReplay,
  onStopSpeaking,
  onGoHome,
}: TranslationStageProps) {
  if (status === 'recording' && activeLang) {
    const isJa = activeLang === 'ja';
    const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
    const ss = String(elapsedSec % 60).padStart(2, '0');

    return (
      <section
        className={`stage-card stage-centered ${isJa ? 'recording-ja' : 'recording-th'}`}
        aria-live="polite"
      >
        <div className="live-state">
          <span className={`lang-badge ${isJa ? 'jp-to-th' : 'th-to-jp'}`}>
            {isJa ? '🇯🇵 日本語を聞き取り中...' : '🇹🇭 タイ語を聞き取り中...'}
          </span>

          <div className="waveform" aria-hidden="true">
            {WAVE_WEIGHTS.map((weight, idx) => {
              const fallbackPulse = isFreeMode
                ? 0.35 + ((elapsedSec + idx) % 3) * 0.2
                : audioLevel;
              const dynamic = Math.max(0.18, fallbackPulse * weight);
              const heightPx = Math.round(10 + dynamic * 32);
              return (
                <div
                  key={idx}
                  className={`wave-bar ${activeLang}`}
                  style={{ height: `${heightPx}px` }}
                />
              );
            })}
          </div>

          <div className="timer-pill">
            ● REC {mm}:{ss}
          </div>

          {liveTranscript ? (
            <p className="live-transcript-box">「{liveTranscript}」</p>
          ) : (
            <p className="live-title">
              {isJa
                ? 'そのまま日本語で話してください'
                : 'พูดภาษาไทยได้เลยครับ / ค่ะ'}
            </p>
          )}
          <p className="live-sub">
            話し終わって約1秒待つと自動で翻訳＆音声再生します
          </p>
        </div>
      </section>
    );
  }

  if (status === 'processing') {
    const isJa = activeLang === 'ja';
    return (
      <section className="stage-card stage-centered" aria-live="polite">
        <div className="live-state">
          <div className="spinner-ring" aria-hidden="true" />
          <p className="live-title">翻訳＆カタカナ発音を作成中...</p>
          <p className="live-sub">
            {isJa
              ? '日本語をタイ語に翻訳しています'
              : 'タイ語を日本語に翻訳しています'}
          </p>
        </div>
      </section>
    );
  }

  if (!currentItem) {
    return (
      <section className="stage-card stage-centered">
        <div className="welcome-box">
          <h2 className="welcome-title">ボタンを押して話すだけ 🎙️</h2>
          <p className="welcome-desc">
            下の「日本語で話す」または「タイ語で話す」を押すと、翻訳結果とカタカナ発音を大きく表示して自動で読み上げます。
          </p>
        </div>
      </section>
    );
  }

  const isJpToTh = currentItem.sourceLang === 'ja';

  return (
    <section className="stage-card stage-result" aria-live="polite">
      <div className="stage-top-row">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span className={`lang-badge ${isJpToTh ? 'jp-to-th' : 'th-to-jp'}`}>
            {isJpToTh ? '🇯🇵 日本語 → 🇹🇭 タイ語' : '🇹🇭 タイ語 → 🇯🇵 日本語'}
          </span>
          {currentItem.isDemo && <span className="demo-chip">DEMO</span>}
        </div>
        <button
          type="button"
          className="stage-home-btn"
          onClick={onGoHome}
          title="TOP画面に戻る"
        >
          <Home size={13} />
          <span>TOPへ</span>
        </button>
      </div>

      <p className="stage-original">{currentItem.originalText}</p>

      <p className={`stage-translated lang-${currentItem.targetLang}`}>
        {currentItem.translatedText}
      </p>

      {currentItem.thaiKatakana && (
        <div className="katakana-box">
          <div className="katakana-label">
            <Sparkles size={12} />
            <span>タイ語 カタカナ発音ガイド</span>
          </div>
          <p className="katakana-text">{currentItem.thaiKatakana}</p>
        </div>
      )}

      <div className="stage-actions">
        <button
          type="button"
          className={`speak-primary-btn ${isPlaying ? 'playing' : ''}`}
          onClick={() =>
            isPlaying ? onStopSpeaking() : onReplay(currentItem)
          }
        >
          {isPlaying ? <VolumeX size={18} /> : <Volume2 size={18} />}
          <span>{isPlaying ? '読み上げを停止' : 'もう一度読み上げる'}</span>
        </button>
      </div>
    </section>
  );
}
