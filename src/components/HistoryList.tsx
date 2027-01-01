import { History, Volume2, Trash2 } from 'lucide-react';
import type { TranslationItem } from '../types';

interface HistoryListProps {
  items: TranslationItem[];
  playingId: string | null;
  onReplay: (item: TranslationItem) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function HistoryList({
  items,
  playingId,
  onReplay,
  onDelete,
  onClearAll,
}: HistoryListProps) {
  return (
    <section className="history-section" aria-label="会話履歴">
      <div className="history-header">
        <h2 className="history-title">
          <History size={14} />
          <span>会話履歴（タップで何度でも再再生）</span>
          {items.length > 0 && <span>· {items.length}件</span>}
        </h2>

        {items.length > 0 && (
          <button type="button" className="clear-btn" onClick={onClearAll}>
            すべて削除
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="history-empty">
          まだ会話履歴がありません。下のボタンから話しかけると、ここに履歴が並びます。
        </div>
      ) : (
        <div className="history-list">
          {items.map((item) => {
            const isPlaying = playingId === item.id;
            const isJpToTh = item.sourceLang === 'ja';

            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                className={`history-card ${isPlaying ? 'playing' : ''}`}
                onClick={() => onReplay(item)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onReplay(item);
                  }
                }}
              >
                <div className="history-card-top">
                  <div className="history-meta">
                    <span className={`history-dir-dot ${item.sourceLang}`} />
                    <span>{isJpToTh ? '日 → タイ' : 'タイ → 日'}</span>
                    <span>{formatTime(item.timestamp)}</span>
                    {item.isDemo && <span className="demo-chip">DEMO</span>}
                  </div>

                  <div className="history-card-right">
                    <span className="replay-chip">
                      <Volume2 size={12} />
                      <span>{isPlaying ? '再生中...' : '再再生'}</span>
                    </span>
                    <button
                      type="button"
                      className="history-delete-btn"
                      aria-label="この履歴を削除"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(item.id);
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <p className="history-translated">{item.translatedText}</p>
                {item.thaiKatakana && (
                  <p className="history-katakana">{item.thaiKatakana}</p>
                )}
                <p className="history-original">{item.originalText}</p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
