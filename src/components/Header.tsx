import { Settings, Gauge, Sparkles } from 'lucide-react';
import type { AppSettings } from '../types';

interface HeaderProps {
  settings: AppSettings;
  onToggleSpeed: () => void;
  onOpenSettings: () => void;
}

export function Header({
  settings,
  onToggleSpeed,
  onOpenSettings,
}: HeaderProps) {
  const isSlow = settings.speechRate <= 0.8;
  const hasKey = settings.apiKey.trim().length > 0;

  let statusClass = 'status-free';
  let statusLabel = '無料モード';
  if (settings.demoMode) {
    statusClass = 'status-demo';
    statusLabel = 'デモモード';
  } else if (hasKey) {
    statusClass = 'status-ready';
    statusLabel = 'Gemini AI';
  }

  return (
    <header className="app-header">
      <div className="brand">
        <div className="brand-icon" aria-hidden="true">
          あ⇔ก
        </div>
        <div className="brand-text">
          <h1>SawadeeTalk</h1>
          <span className="brand-sub">日本語 ⇔ タイ語 音声翻訳</span>
        </div>
      </div>

      <div className="header-actions">
        <button
          type="button"
          className="pill-btn"
          onClick={onToggleSpeed}
          title="読み上げ速度を切り替え"
        >
          <Gauge size={14} />
          <span>{isSlow ? '0.75x' : '1.0x'}</span>
        </button>

        <button
          type="button"
          className={`pill-btn ${statusClass}`}
          onClick={onOpenSettings}
          title="翻訳モード・設定を開く"
        >
          <Sparkles size={13} />
          <span>{statusLabel}</span>
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={onOpenSettings}
          aria-label="設定を開く"
        >
          <Settings size={18} />
        </button>
      </div>
    </header>
  );
}
