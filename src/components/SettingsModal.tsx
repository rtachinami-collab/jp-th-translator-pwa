import { useState } from 'react';
import { X, Eye, EyeOff } from 'lucide-react';
import type { AppSettings, ThaiPoliteness } from '../types';

interface SettingsModalProps {
  settings: AppSettings;
  onSave: (next: AppSettings) => void;
  onClose: () => void;
}

export function SettingsModal({
  settings,
  onSave,
  onClose,
}: SettingsModalProps) {
  const [draft, setDraft] = useState<AppSettings>({ ...settings });
  const [showKey, setShowKey] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...draft,
      apiKey: draft.apiKey.trim(),
    });
    onClose();
  };

  const setPoliteness = (politeness: ThaiPoliteness) =>
    setDraft((prev) => ({ ...prev, politeness }));

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="アプリ設定"
      onClick={onClose}
    >
      <form
        className="modal-sheet"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <div className="modal-header">
          <h2>翻訳・音声設定</h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="閉じる"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mode-info-box">
          <strong>現在の翻訳エンジン：</strong>
          {draft.demoMode
            ? 'デモモード（固定サンプル）'
            : draft.apiKey.trim()
              ? 'Gemini AI 高精度モード'
              : '無料リアルタイムモード（APIキー不要）'}
          <div className="mode-info-sub">
            APIキーを空にすると、完全無料（ブラウザ音声認識＋無料翻訳＋内蔵カタカナ変換）で動作します。
          </div>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="gemini-api-key">
            Gemini API キー（任意・高精度AIモード用）
          </label>
          <div className="input-row">
            <input
              id="gemini-api-key"
              type={showKey ? 'text' : 'password'}
              className="field-input"
              placeholder="空欄のままなら無料モードで動作"
              value={draft.apiKey}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  apiKey: e.target.value,
                  demoMode: e.target.value.trim() ? false : prev.demoMode,
                }))
              }
              autoComplete="off"
            />
            <button
              type="button"
              className="icon-btn"
              onClick={() => setShowKey((s) => !s)}
              aria-label={showKey ? 'キーを隠す' : 'キーを表示'}
            >
              {showKey ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
          <p className="field-help">
            APIキーはブラウザ内（localStorage）にのみ保存されます。未入力でも無料モードで音声翻訳できます。
          </p>
        </div>

        {draft.apiKey.trim() && (
          <div className="field-group">
            <label className="field-label" htmlFor="gemini-model">
              使用Geminiモデル
            </label>
            <select
              id="gemini-model"
              className="field-select"
              value={draft.model}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, model: e.target.value }))
              }
            >
              <option value="gemini-2.5-flash">
                gemini-2.5-flash（推奨・高精度＆高速）
              </option>
              <option value="gemini-2.5-flash-lite">
                gemini-2.5-flash-lite（超高速・軽量）
              </option>
              <option value="gemini-2.5-pro">
                gemini-2.5-pro（最高精度）
              </option>
            </select>
          </div>
        )}

        <div className="field-group">
          <span className="field-label">タイ語の丁寧語（語尾）</span>
          <div className="segmented">
            <button
              type="button"
              className={`seg-btn ${draft.politeness === 'neutral' ? 'active' : ''}`}
              onClick={() => setPoliteness('neutral')}
            >
              ニュートラル
            </button>
            <button
              type="button"
              className={`seg-btn ${draft.politeness === 'male' ? 'active' : ''}`}
              onClick={() => setPoliteness('male')}
            >
              男性 (ครับ)
            </button>
            <button
              type="button"
              className={`seg-btn ${draft.politeness === 'female' ? 'active' : ''}`}
              onClick={() => setPoliteness('female')}
            >
              女性 (ค่ะ)
            </button>
          </div>
        </div>

        <div className="toggle-row">
          <div>
            <div className="toggle-title">翻訳後に自動で音声読み上げ</div>
            <div className="toggle-sub">結果が表示されると自動で発音します</div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={draft.autoSpeak}
            className={`switch ${draft.autoSpeak ? 'on' : ''}`}
            onClick={() =>
              setDraft((prev) => ({ ...prev, autoSpeak: !prev.autoSpeak }))
            }
          />
        </div>

        <div className="toggle-row">
          <div>
            <div className="toggle-title">デモモード（固定サンプル）</div>
            <div className="toggle-sub">
              マイクを使わずにサンプル会話で動作テスト
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={draft.demoMode}
            className={`switch ${draft.demoMode ? 'on' : ''}`}
            onClick={() =>
              setDraft((prev) => ({ ...prev, demoMode: !prev.demoMode }))
            }
          />
        </div>

        <p className="field-help" style={{ marginBottom: 14 }}>
          📱 <strong>PWAとしてインストール：</strong>
          iPhoneはSafariの「共有 → ホーム画面に追加」、AndroidはChromeの「アプリをインストール」でポケトークのように全画面で使えます。
        </p>

        <button type="submit" className="save-btn">
          設定を保存
        </button>
      </form>
    </div>
  );
}
