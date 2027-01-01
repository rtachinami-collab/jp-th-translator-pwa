import { useEffect, useRef, useState } from 'react';
import { X, Volume2 } from 'lucide-react';
import type {
  AppSettings,
  Language,
  RecorderStatus,
  TranslationItem,
} from './types';
import { AudioRecorder } from './services/audioRecorder';
import {
  runDemoTranslation,
  translateAudioWithGemini,
  translateTextWithGemini,
} from './services/geminiTranslator';
import { FreeSpeechRecognizer } from './services/speechRecognizer';
import { translateTextFree } from './services/freeTranslator';
import {
  speakText,
  stopSpeaking,
  unlockSpeechSynthesis,
} from './services/tts';
import {
  loadHistory,
  loadSettings,
  saveHistory,
  saveSettings,
} from './services/storage';
import { Header } from './components/Header';
import { TranslationStage } from './components/TranslationStage';
import { HistoryList } from './components/HistoryList';
import { ControlDock } from './components/ControlDock';
import { SettingsModal } from './components/SettingsModal';

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [history, setHistory] = useState<TranslationItem[]>(() => loadHistory());
  const [currentItem, setCurrentItem] = useState<TranslationItem | null>(
    () => loadHistory()[0] ?? null
  );

  const [status, setStatus] = useState<RecorderStatus>('idle');
  const [activeLang, setActiveLang] = useState<Language | null>(null);
  const [audioLevel, setAudioLevel] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [fullscreenItem, setFullscreenItem] = useState<TranslationItem | null>(
    null
  );

  const recorderRef = useRef<AudioRecorder | null>(null);
  const speechRecRef = useRef<FreeSpeechRecognizer | null>(null);
  const timerRef = useRef<number | null>(null);

  const hasApiKey = settings.apiKey.trim().length > 0;
  const isFreeMode = !settings.demoMode && !hasApiKey;

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  useEffect(() => {
    return () => {
      recorderRef.current?.cancel();
      speechRecRef.current?.cancel();
      stopSpeaking();
      if (timerRef.current !== null) clearInterval(timerRef.current);
    };
  }, []);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleReplay = (item: TranslationItem) => {
    setCurrentItem(item);
    speakText({
      text: item.translatedText,
      lang: item.targetLang,
      rate: settings.speechRate,
      onStart: () => setPlayingId(item.id),
      onEnd: () => setPlayingId((prev) => (prev === item.id ? null : prev)),
      onError: () => setPlayingId((prev) => (prev === item.id ? null : prev)),
    });
  };

  const handleStopSpeaking = () => {
    stopSpeaking();
    setPlayingId(null);
  };

  const commitTranslation = (
    sourceLang: Language,
    result: {
      originalText: string;
      translatedText: string;
      thaiKatakana: string;
    },
    isDemo = false
  ) => {
    const targetLang: Language = sourceLang === 'ja' ? 'th' : 'ja';
    const newItem: TranslationItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      sourceLang,
      targetLang,
      originalText: result.originalText,
      translatedText: result.translatedText,
      thaiKatakana: result.thaiKatakana,
      timestamp: Date.now(),
      isDemo,
    };

    setCurrentItem(newItem);
    setHistory((prev) => [newItem, ...prev]);

    if (settings.autoSpeak) {
      speakText({
        text: newItem.translatedText,
        lang: newItem.targetLang,
        rate: settings.speechRate,
        onStart: () => setPlayingId(newItem.id),
        onEnd: () =>
          setPlayingId((prev) => (prev === newItem.id ? null : prev)),
        onError: () =>
          setPlayingId((prev) => (prev === newItem.id ? null : prev)),
      });
    }
  };

  const finalizeFreeTranslation = async (text: string, lang: Language) => {
    clearTimer();
    setLiveTranscript('');
    const cleaned = text.trim();
    if (!cleaned) {
      setStatus('idle');
      setActiveLang(null);
      setElapsedSec(0);
      setErrorMsg('音声が聞き取れませんでした。もう一度お話しください。');
      return;
    }

    setStatus('processing');
    try {
      const result = await translateTextFree({
        text: cleaned,
        sourceLang: lang,
        politeness: settings.politeness,
      });
      commitTranslation(lang, result, false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : '無料翻訳中にエラーが発生しました'
      );
    } finally {
      setStatus('idle');
      setActiveLang(null);
      setElapsedSec(0);
    }
  };

  const handleSubmitText = async (text: string, sourceLang: Language) => {
    setErrorMsg(null);
    unlockSpeechSynthesis();
    stopSpeaking();
    setPlayingId(null);
    setActiveLang(sourceLang);
    setStatus('processing');

    try {
      const result = hasApiKey
        ? await translateTextWithGemini({
            text,
            sourceLang,
            apiKey: settings.apiKey,
            model: settings.model,
            politeness: settings.politeness,
          })
        : await translateTextFree({
            text,
            sourceLang,
            politeness: settings.politeness,
          });
      commitTranslation(sourceLang, result, false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : '翻訳中にエラーが発生しました'
      );
    } finally {
      setStatus('idle');
      setActiveLang(null);
    }
  };

  const handlePressTalk = async (lang: Language) => {
    setErrorMsg(null);
    unlockSpeechSynthesis();

    // 1. Demo mode: 1-tap sample simulation
    if (settings.demoMode) {
      stopSpeaking();
      setPlayingId(null);
      setActiveLang(lang);
      setStatus('processing');
      try {
        const result = await runDemoTranslation(lang);
        commitTranslation(lang, result, true);
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : 'デモ翻訳に失敗しました'
        );
      } finally {
        setStatus('idle');
        setActiveLang(null);
      }
      return;
    }

    // 2. Free Real-Time Mode (Web Speech API + Free Translation API, no API key needed)
    if (isFreeMode) {
      if (status === 'recording' && activeLang === lang) {
        const recognizedText = await (speechRecRef.current?.stop() ??
          Promise.resolve(liveTranscript));
        await finalizeFreeTranslation(recognizedText || liveTranscript, lang);
        return;
      }

      stopSpeaking();
      setPlayingId(null);
      setLiveTranscript('');

      if (!speechRecRef.current) {
        speechRecRef.current = new FreeSpeechRecognizer();
      }

      try {
        speechRecRef.current.start({
          lang,
          onTranscript: (text) => setLiveTranscript(text),
          onAutoEnd: (finalText) => {
            if (finalText) {
              void finalizeFreeTranslation(finalText, lang);
            } else {
              clearTimer();
              setStatus('idle');
              setActiveLang(null);
              setElapsedSec(0);
            }
          },
          onError: (msg) => {
            clearTimer();
            setStatus('idle');
            setActiveLang(null);
            setElapsedSec(0);
            setLiveTranscript('');
            setErrorMsg(msg);
          },
        });
        setActiveLang(lang);
        setElapsedSec(0);
        setStatus('recording');
        clearTimer();
        timerRef.current = window.setInterval(() => {
          setElapsedSec((prev) => prev + 1);
        }, 1000);
      } catch (err) {
        setStatus('idle');
        setActiveLang(null);
        setErrorMsg(
          err instanceof Error ? err.message : '音声認識の起動に失敗しました'
        );
      }
      return;
    }

    // 3. Gemini AI Mode (MediaRecorder -> Gemini multimodal audio)
    if (status === 'recording' && activeLang === lang) {
      clearTimer();
      setStatus('processing');
      setAudioLevel(0);
      try {
        const recorded = await recorderRef.current!.stop();
        const result = await translateAudioWithGemini({
          base64Audio: recorded.base64,
          mimeType: recorded.mimeType,
          sourceLang: lang,
          apiKey: settings.apiKey,
          model: settings.model,
          politeness: settings.politeness,
        });
        commitTranslation(lang, result, false);
      } catch (err) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : '音声翻訳中にエラーが発生しました'
        );
      } finally {
        setStatus('idle');
        setActiveLang(null);
        setElapsedSec(0);
      }
      return;
    }

    stopSpeaking();
    setPlayingId(null);

    if (!recorderRef.current) {
      recorderRef.current = new AudioRecorder();
    }

    try {
      await recorderRef.current.start((level) => setAudioLevel(level));
      setActiveLang(lang);
      setElapsedSec(0);
      setStatus('recording');
      clearTimer();
      timerRef.current = window.setInterval(() => {
        setElapsedSec((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      setStatus('idle');
      setActiveLang(null);
      const message =
        err instanceof Error
          ? err.name === 'NotAllowedError'
            ? 'マイクの使用が許可されていません。ブラウザの設定でマイクを許可してください。'
            : err.message
          : 'マイクの起動に失敗しました';
      setErrorMsg(message);
    }
  };

  const handleToggleSpeed = () => {
    setSettings((prev) => ({
      ...prev,
      speechRate: prev.speechRate <= 0.8 ? 0.95 : 0.75,
    }));
  };

  const handleEnableDemo = () => {
    setSettings((prev) => ({ ...prev, demoMode: true }));
    setErrorMsg(null);
  };

  const handleExitDemo = () => {
    handleStopSpeaking();
    setSettings((prev) => ({ ...prev, demoMode: false }));
    setCurrentItem(null);
    setErrorMsg(null);
  };

  const handleGoHome = () => {
    handleStopSpeaking();
    if (settings.demoMode) {
      setSettings((prev) => ({ ...prev, demoMode: false }));
    }
    setCurrentItem(null);
    setErrorMsg(null);
  };

  const handleDeleteHistory = (id: string) => {
    if (playingId === id) {
      handleStopSpeaking();
    }
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      if (currentItem?.id === id) {
        setCurrentItem(next[0] ?? null);
      }
      return next;
    });
  };

  const handleClearHistory = () => {
    handleStopSpeaking();
    setHistory([]);
    setCurrentItem(null);
  };

  return (
    <div className="app-shell">
      <Header
        settings={settings}
        onGoHome={handleGoHome}
        onToggleSpeed={handleToggleSpeed}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      <main className="main-content">
        {settings.demoMode && (
          <div className="demo-banner" role="status">
            <span>デモモード中（サンプル会話で体験中）</span>
            <button
              type="button"
              className="demo-exit-btn"
              onClick={handleExitDemo}
            >
              デモを終了してTOPへ
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="error-banner" role="alert">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              aria-label="エラーを閉じる"
            >
              <X size={16} />
            </button>
          </div>
        )}

        <TranslationStage
          status={status}
          activeLang={activeLang}
          audioLevel={audioLevel}
          elapsedSec={elapsedSec}
          liveTranscript={liveTranscript}
          isFreeMode={isFreeMode}
          currentItem={currentItem}
          isPlaying={Boolean(currentItem && playingId === currentItem.id)}
          onReplay={handleReplay}
          onStopSpeaking={handleStopSpeaking}
          onShowFullscreen={(item) => setFullscreenItem(item)}
          onEnableDemo={handleEnableDemo}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onGoHome={handleGoHome}
        />

        <HistoryList
          items={history}
          playingId={playingId}
          onReplay={handleReplay}
          onDelete={handleDeleteHistory}
          onClearAll={handleClearHistory}
        />
      </main>

      <ControlDock
        status={status}
        activeLang={activeLang}
        demoMode={settings.demoMode}
        hasApiKey={hasApiKey}
        onPressTalk={handlePressTalk}
        onSubmitText={handleSubmitText}
      />

      {isSettingsOpen && (
        <SettingsModal
          settings={settings}
          onSave={setSettings}
          onClose={() => setIsSettingsOpen(false)}
        />
      )}

      {fullscreenItem && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="拡大表示"
          onClick={() => setFullscreenItem(null)}
        >
          <div
            className="fullscreen-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header" style={{ marginBottom: 0 }}>
              <span
                className={`lang-badge ${
                  fullscreenItem.sourceLang === 'ja' ? 'jp-to-th' : 'th-to-jp'
                }`}
              >
                {fullscreenItem.sourceLang === 'ja'
                  ? '🇯🇵 → 🇹🇭 タイ語'
                  : '🇹🇭 → 🇯🇵 日本語'}
              </span>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setFullscreenItem(null)}
                aria-label="拡大表示を閉じる"
              >
                <X size={18} />
              </button>
            </div>

            <p className="fullscreen-text">{fullscreenItem.translatedText}</p>
            {fullscreenItem.thaiKatakana && (
              <p className="fullscreen-katakana">
                {fullscreenItem.thaiKatakana}
              </p>
            )}

            <button
              type="button"
              className="speak-primary-btn"
              onClick={() => handleReplay(fullscreenItem)}
            >
              <Volume2 size={19} />
              <span>音声を再生する</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
