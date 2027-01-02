export interface RecordedAudio {
  blob: Blob;
  base64: string;
  mimeType: string;
  durationMs: number;
}

const PREFERRED_MIME_TYPES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4;codecs=mp4a.40.2',
  'audio/mp4',
  'audio/aac',
  'audio/ogg;codecs=opus',
];

function detectSupportedMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  for (const type of PREFERRED_MIME_TYPES) {
    if (MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }
  return '';
}

function cleanMimeType(mime: string): string {
  const base = mime.split(';')[0].trim();
  if (!base || base === 'application/octet-stream') return 'audio/webm';
  return base;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('音声データの変換に失敗しました'));
    reader.readAsDataURL(blob);
  });
}

export class AudioRecorder {
  private mediaRecorder: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private chunks: Blob[] = [];
  private startTime = 0;
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private rafId: number | null = null;
  private isStopping = false;

  async start(
    onLevel?: (level: number) => void,
    options?: { silenceMs?: number; onSilenceEnd?: () => void }
  ): Promise<void> {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error(
        'このブラウザはマイク録音に対応していません（HTTPS環境または対応ブラウザをお使いください）'
      );
    }

    this.cleanup();
    this.chunks = [];
    this.isStopping = false;

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
    this.stream = stream;

    const mimeType = detectSupportedMimeType();
    const recorderOptions: MediaRecorderOptions = mimeType ? { mimeType } : {};
    const recorder = new MediaRecorder(stream, recorderOptions);
    this.mediaRecorder = recorder;

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) {
        this.chunks.push(e.data);
      }
    };

    // Audio level meter + optional silence auto-stop
    if (onLevel || options?.onSilenceEnd) {
      try {
        const AudioContextClass =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (AudioContextClass) {
          const ctx = new AudioContextClass();
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);
          this.audioCtx = ctx;
          this.analyser = analyser;

          const silenceMs = options?.silenceMs ?? 1200;
          let hasSpoken = false;
          let lastVoiceAt = Date.now();
          let silenceFired = false;

          const dataArray = new Uint8Array(analyser.frequencyBinCount);
          const tick = () => {
            if (!this.analyser || this.isStopping) return;
            this.analyser.getByteTimeDomainData(dataArray);
            let sumSq = 0;
            for (let i = 0; i < dataArray.length; i++) {
              const normalized = (dataArray[i] - 128) / 128;
              sumSq += normalized * normalized;
            }
            const rms = Math.sqrt(sumSq / dataArray.length);
            const scaled = Math.min(1, rms * 4.2);
            onLevel?.(scaled);

            if (scaled > 0.14) {
              hasSpoken = true;
              lastVoiceAt = Date.now();
            } else if (
              hasSpoken &&
              !silenceFired &&
              silenceMs > 0 &&
              options?.onSilenceEnd &&
              Date.now() - lastVoiceAt >= silenceMs
            ) {
              silenceFired = true;
              options.onSilenceEnd();
              return;
            }

            this.rafId = requestAnimationFrame(tick);
          };
          this.rafId = requestAnimationFrame(tick);
        }
      } catch {
        // Non-critical: waveform meter unavailable
      }
    }

    this.startTime = Date.now();
    recorder.start(100);
  }

  async stop(): Promise<RecordedAudio> {
    if (!this.mediaRecorder || this.mediaRecorder.state === 'inactive') {
      this.cleanup();
      throw new Error('録音が開始されていません');
    }

    this.isStopping = true;
    const recorder = this.mediaRecorder;
    const durationMs = Date.now() - this.startTime;

    const audioBlob = await new Promise<Blob>((resolve, reject) => {
      recorder.onstop = () => {
        const mime = recorder.mimeType || 'audio/webm';
        const blob = new Blob(this.chunks, { type: mime });
        resolve(blob);
      };
      recorder.onerror = () => {
        reject(new Error('録音中にエラーが発生しました'));
      };
      recorder.stop();
    });

    this.cleanup();

    if (audioBlob.size < 400) {
      throw new Error('音声が短すぎます。もう少し長く話してください。');
    }

    const base64 = await blobToBase64(audioBlob);
    const mimeType = cleanMimeType(audioBlob.type);

    return {
      blob: audioBlob,
      base64,
      mimeType,
      durationMs,
    };
  }

  cancel(): void {
    this.isStopping = true;
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      try {
        this.mediaRecorder.stop();
      } catch {
        // ignore
      }
    }
    this.cleanup();
  }

  private cleanup(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
      this.analyser = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
    this.mediaRecorder = null;
    this.chunks = [];
  }
}
