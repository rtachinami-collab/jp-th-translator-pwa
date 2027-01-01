import { Settings } from 'lucide-react';

interface HeaderProps {
  onGoHome: () => void;
  onOpenSettings: () => void;
}

export function Header({ onGoHome, onOpenSettings }: HeaderProps) {
  return (
    <header className="app-header">
      <button
        type="button"
        className="brand brand-btn"
        onClick={onGoHome}
        title="TOP画面に戻る"
      >
        <div className="brand-icon" aria-hidden="true">
          あ⇔ก
        </div>
        <div className="brand-text">
          <h1>SawadeeTalk</h1>
          <span className="brand-sub">日本語 ⇔ タイ語 音声翻訳</span>
        </div>
      </button>

      <button
        type="button"
        className="icon-btn"
        onClick={onOpenSettings}
        aria-label="設定を開く"
        title="設定"
      >
        <Settings size={20} />
      </button>
    </header>
  );
}
