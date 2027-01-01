import { Mic, Square } from 'lucide-react';
import type { Language, RecorderStatus } from '../types';

interface ControlDockProps {
  status: RecorderStatus;
  activeLang: Language | null;
  onPressTalk: (lang: Language) => void;
}

export function ControlDock({
  status,
  activeLang,
  onPressTalk,
}: ControlDockProps) {
  const isRecordingJa = status === 'recording' && activeLang === 'ja';
  const isRecordingTh = status === 'recording' && activeLang === 'th';
  const isProcessing = status === 'processing';

  return (
    <div className="control-dock">
      <div className="dock-buttons">
        <button
          type="button"
          className={`talk-btn jp ${isRecordingJa ? 'recording' : ''}`}
          disabled={isProcessing || isRecordingTh}
          onClick={() => onPressTalk('ja')}
        >
          <span className="talk-btn-icon">
            {isRecordingJa ? (
              <Square size={20} fill="currentColor" />
            ) : (
              <Mic size={24} />
            )}
          </span>
          <span className="talk-btn-label">
            {isRecordingJa ? '停止して翻訳' : '日本語で話す'}
          </span>
          <span className="talk-btn-sub">
            {isRecordingJa ? 'タップで翻訳開始' : '🇯🇵 → 🇹🇭'}
          </span>
        </button>

        <button
          type="button"
          className={`talk-btn th ${isRecordingTh ? 'recording' : ''}`}
          disabled={isProcessing || isRecordingJa}
          onClick={() => onPressTalk('th')}
        >
          <span className="talk-btn-icon">
            {isRecordingTh ? (
              <Square size={20} fill="currentColor" />
            ) : (
              <Mic size={24} />
            )}
          </span>
          <span className="talk-btn-label">
            {isRecordingTh ? '停止して翻訳' : 'タイ語で話す'}
          </span>
          <span className="talk-btn-sub">
            {isRecordingTh ? 'แตะเพื่อหยุดและแปล' : '🇹🇭 → 🇯🇵'}
          </span>
        </button>
      </div>
    </div>
  );
}
