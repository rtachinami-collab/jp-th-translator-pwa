import { useState } from 'react';
import {
  Volume2,
  Copy,
  Check,
  Maximize2,
  Sparkles,
  Settings,
  Play,
  VolumeX,
  Home,
} from 'lucide-react';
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
  onShowFullscreen: (item: TranslationItem) => void;
  onEnableDemo: () => void;
  onOpenSettings: () => void;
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
  onShowFullscreen,
  onEnableDemo,
  onOpenSettings,
  onGoHome,
}: TranslationStageProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  if (status === 'recording' && activeLang) {
    const isJa = activeLang === 'ja';
    const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
    const ss = String(elapsedSec % 60).padStart(2, '0');

    return (
      <section
        className={`stage-card ${isJa ? 'recording-ja' : 'recording-th'}`}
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
          <p className="live-sub">話し終わったら下のボタンをもう一度タップ</p>
        </div>
      </section>
    );
  }

  if (status === 'processing') {
    const isJa = activeLang === 'ja';
    return (
      <section className="stage-card" aria-live="polite">
        <div className="live-state">
          <div className="spinner-ring" aria-hidden="true" />
          <p className="live-title">翻訳＆カタカナ発音を作成中...</p>
          <p className="live-sub">
            {isJa
              ? '日本語をタイ語に翻訳して発音ガイドを生成しています'
              : 'タイ語を日本語に翻訳しています'}
          </p>
        </div>
      </section>
    );
  }

  if (!currentItem) {
    return (
      <section className="stage-card">
        <div className="welcome-box">
          <h2 className="welcome-title">ボタンを押して話すだけ 🎙️</h2>
          <p className="welcome-desc">
            <strong>APIキー不要・完全無料</strong>で今すぐ使えます。下の「日本語で話す」「タイ語で話す」ボタンを押すと、音声をリアルタイム翻訳してカタカナ発音付きで自動読み上げします。
          </p>
          <div className="welcome-actions">
            <button
              type="button"
              className="welcome-cta primary"
              onClick={onEnableDemo}
            >
              <Play size={15} />
              <span>デモ会話で試す</span>
            </button>
            <button
              type="button"
              className="welcome-cta"
              onClick={onOpenSettings}
            >
              <Settings size={15} />
              <span>詳細・AI設定</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  const isJpToTh = currentItem.sourceLang === 'ja';

  return (
    <section className="stage-card" aria-live="polite">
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

        <button
          type="button"
          className="stage-secondary-btn"
          onClick={() => onShowFullscreen(currentItem)}
          title="相手に大きく見せる"
        >
          <Maximize2 size={16} />
        </button>

        <button
          type="button"
          className="stage-secondary-btn"
          onClick={() => handleCopy(currentItem.translatedText)}
          title="翻訳結果をコピー"
        >
          {copied ? <Check size={16} color="#6ee7b7" /> : <Copy size={16} />}
        </button>
      </div>
    </section>
  );
}
