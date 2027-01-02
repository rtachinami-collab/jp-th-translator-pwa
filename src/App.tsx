import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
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
} from './services/geminiTranslator';
import { FreeSpeechRecognizer } from './services/speechRecognizer';
import { translateTextFree } from './services/freeTranslator';
import {
  speakText,
  stopSpeaking,
  unlockSpeechSynthesis,
} from './services/tts';
import { loadSettings, saveSettings } from './services/storage';
import { Header } from './components/Header';
import { TranslationStage } from './components/TranslationStage';
import { ControlDock } from './components/ControlDock';
import { SettingsModal } from './components/SettingsModal';

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [currentItem, setCurrentItem] = useState<TranslationItem | null>(null);

  const [status, setStatus] = useState<RecorderStatus>('idle');
  const [activeLang, setActiveLang] = useState<Language | null>(null);
  const [audioLevel, setAudioLevel] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const recorderRef = useRef<AudioRecorder | null>(null);
  const speechRecRef = useRef<FreeSpeechRecognizer | null>(null);
  const timerRef = useRef<number | null>(null);

  const hasApiKey = settings.apiKey.trim().length > 0;
  const isFreeMode = !settings.demoMode && !hasApiKey;

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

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
    speakText({
      text: item.translatedText,
      lang: item.targetLang,
      rate: settings.speechRate,
      onStart: () => setIsPlaying(true),
      onEnd: () => setIsPlaying(false),
      onError: () => setIsPlaying(false),
    });
  };

  const handleStopSpeaking = () => {
    stopSpeaking();
    setIsPlaying(false);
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

    if (settings.autoSpeak) {
      speakText({
        text: newItem.translatedText,
        lang: newItem.targetLang,
        rate: settings.speechRate,
        onStart: () => setIsPlaying(true),
        onEnd: () => setIsPlaying(false),
        onError: () => setIsPlaying(false),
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
        err instanceof Error ? err.message : '翻訳中にエラーが発生しました'
      );
    } finally {
      setStatus('idle');
      setActiveLang(null);
      setElapsedSec(0);
    }
  };

  const finishGeminiRecording = async (lang: Language) => {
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
  };

  const handlePressTalk = async (lang: Language) => {
    setErrorMsg(null);
    unlockSpeechSynthesis();

    // 1. Demo mode
    if (settings.demoMode) {
      handleStopSpeaking();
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

    // 2. Free real-time mode (Web Speech API + Free Translation API)
    if (isFreeMode) {
      if (status === 'recording' && activeLang === lang) {
        const recognizedText = await (speechRecRef.current?.stop() ??
          Promise.resolve(liveTranscript));
        await finalizeFreeTranslation(recognizedText || liveTranscript, lang);
        return;
      }

      handleStopSpeaking();
      setLiveTranscript('');

      if (!speechRecRef.current) {
        speechRecRef.current = new FreeSpeechRecognizer();
      }

      try {
        speechRecRef.current.start({
          lang,
          silenceMs: settings.silenceMs,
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

    // 3. Gemini AI mode
    if (status === 'recording' && activeLang === lang) {
      await finishGeminiRecording(lang);
      return;
    }

    handleStopSpeaking();

    if (!recorderRef.current) {
      recorderRef.current = new AudioRecorder();
    }

    try {
      await recorderRef.current.start((level) => setAudioLevel(level), {
        silenceMs: settings.silenceMs,
        onSilenceEnd: () => {
          void finishGeminiRecording(lang);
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
      const message =
        err instanceof Error
          ? err.name === 'NotAllowedError'
            ? 'マイクの使用が許可されていません。ブラウザの設定でマイクを許可してください。'
            : err.message
          : 'マイクの起動に失敗しました';
      setErrorMsg(message);
    }
  };

  const handleGoHome = () => {
    handleStopSpeaking();
    if (settings.demoMode) {
      setSettings((prev) => ({ ...prev, demoMode: false }));
    }
    setCurrentItem(null);
    setErrorMsg(null);
  };

  return (
    <div className="app-shell">
      <Header
        onGoHome={handleGoHome}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      <main className="main-content main-simple">
        {settings.demoMode && (
          <div className="demo-banner" role="status">
            <span>デモモード中</span>
            <button
              type="button"
              className="demo-exit-btn"
              onClick={handleGoHome}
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
          isPlaying={isPlaying}
          onReplay={handleReplay}
          onStopSpeaking={handleStopSpeaking}
          onGoHome={handleGoHome}
        />
      </main>

      <ControlDock
        status={status}
        activeLang={activeLang}
        onPressTalk={handlePressTalk}
      />

      {isSettingsOpen && (
        <SettingsModal
          settings={settings}
          onSave={setSettings}
          onClose={() => setIsSettingsOpen(false)}
        />
      )}
    </div>
  );
}
