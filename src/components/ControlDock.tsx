import { useState } from 'react';
import { Mic, Square, Keyboard, Send, X } from 'lucide-react';
import type { Language, RecorderStatus } from '../types';

interface ControlDockProps {
  status: RecorderStatus;
  activeLang: Language | null;
  demoMode: boolean;
  hasApiKey: boolean;
  onPressTalk: (lang: Language) => void;
  onSubmitText: (text: string, sourceLang: Language) => void;
}

export function ControlDock({
  status,
  activeLang,
  demoMode,
  hasApiKey,
  onPressTalk,
  onSubmitText,
}: ControlDockProps) {
  const [showTextBar, setShowTextBar] = useState(false);
  const [textInput, setTextInput] = useState('');
  const [textLang, setTextLang] = useState<Language>('ja');

  const isRecordingJa = status === 'recording' && activeLang === 'ja';
  const isRecordingTh = status === 'recording' && activeLang === 'th';
  const isProcessing = status === 'processing';

  const handleSendText = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = textInput.trim();
    if (!trimmed || isProcessing) return;
    onSubmitText(trimmed, textLang);
    setTextInput('');
  };

  return (
    <div className="control-dock">
      {showTextBar && (
        <form className="text-input-bar" onSubmit={handleSendText}>
          <button
            type="button"
            className={`text-lang-toggle ${textLang}`}
            onClick={() => setTextLang((prev) => (prev === 'ja' ? 'th' : 'ja'))}
            title="入力言語を切り替え"
          >
            {textLang === 'ja' ? '🇯🇵→🇹🇭' : '🇹🇭→🇯🇵'}
          </button>
          <input
            type="text"
            className="text-input-field"
            placeholder={
              textLang === 'ja'
                ? '日本語を入力して翻訳...'
                : 'พิมพ์ภาษาไทย...'
            }
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            disabled={isProcessing}
          />
          <button
            type="submit"
            className="text-send-btn"
            disabled={!textInput.trim() || isProcessing}
            aria-label="翻訳する"
          >
            <Send size={16} />
          </button>
          <button
            type="button"
            className="text-close-btn"
            onClick={() => setShowTextBar(false)}
            aria-label="テキスト入力を閉じる"
          >
            <X size={16} />
          </button>
        </form>
      )}

      <div className="dock-buttons">
        <button
          type="button"
          className={`talk-btn jp ${isRecordingJa ? 'recording' : ''}`}
          disabled={isProcessing || isRecordingTh}
          onClick={() => onPressTalk('ja')}
        >
          <span className="talk-btn-icon">
            {isRecordingJa ? (
              <Square size={18} fill="currentColor" />
            ) : (
              <Mic size={22} />
            )}
          </span>
          <span className="talk-btn-label">
            {isRecordingJa ? '停止して翻訳' : '日本語で話す'}
          </span>
          <span className="talk-btn-sub">
            {isRecordingJa ? 'タップで翻訳開始' : '🇯🇵 → 🇹🇭 タイ語へ'}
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
              <Square size={18} fill="currentColor" />
            ) : (
              <Mic size={22} />
            )}
          </span>
          <span className="talk-btn-label">
            {isRecordingTh ? '停止して翻訳' : 'タイ語で話す'}
          </span>
          <span className="talk-btn-sub">
            {isRecordingTh ? 'แตะเพื่อหยุดและแปล' : '🇹🇭 → 🇯🇵 日本語へ'}
          </span>
        </button>
      </div>

      <div className="dock-footer">
        <p className="dock-hint">
          {demoMode
            ? 'デモモード中：ボタンでサンプル翻訳を体験'
            : status === 'recording'
              ? '話し終わったらもう一度タップで翻訳＆読み上げ'
              : hasApiKey
                ? 'Gemini AIモード：ボタンを押して録音'
                : '無料モード（APIキー不要）：マイクでそのまま翻訳'}
        </p>
        <button
          type="button"
          className="text-toggle-link"
          onClick={() => setShowTextBar((prev) => !prev)}
        >
          <Keyboard size={13} />
          <span>{showTextBar ? '閉じる' : '文字入力'}</span>
        </button>
      </div>
    </div>
  );
}
