import { useCallback, useEffect, useRef, useState } from 'react';
import { generateTTS } from '../services/api.js';

function cleanTextForSpeech(raw: string): string {
  return raw
    .replace(/[•·|]+/g, ', ')
    .replace(/\s*\n+\s*/g, '. ')
    .replace(/\s{2,}/g, ' ')
    .replace(/,\s*,+/g, ', ')
    .trim();
}

function dataUrlToBlobUrl(dataUrl: string): string | null {
  try {
    const match = /^data:([^;,]+)?(;base64)?,(.*)$/.exec(dataUrl);
    if (!match) return null;
    const mimeType = match[1] || 'audio/wav';
    const isBase64 = Boolean(match[2]);
    const data = match[3] || '';

    if (!isBase64) {
      const blob = new Blob([decodeURIComponent(data)], { type: mimeType });
      return URL.createObjectURL(blob);
    }

    const binary = atob(data);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: mimeType });
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

function pickHindiVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  const normalized = (lang: string) => lang.toLowerCase().replace('_', '-');

  return (
    voices.find((v) => normalized(v.lang) === 'hi-in' && v.localService) ||
    voices.find((v) => normalized(v.lang) === 'hi-in') ||
    voices.find((v) => normalized(v.lang).startsWith('hi-')) ||
    voices.find((v) => normalized(v.lang) === 'hi') ||
    voices.find((v) => v.name.toLowerCase().includes('hindi')) ||
    null
  );
}

function loadVoices(timeoutMs = 500): Promise<SpeechSynthesisVoice[]> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve([]);
      return;
    }

    const existing = window.speechSynthesis.getVoices();
    if (existing.length > 0) {
      resolve(existing);
      return;
    }

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.speechSynthesis.removeEventListener('voiceschanged', onVoicesChanged);
      clearTimeout(timer);
      resolve(window.speechSynthesis.getVoices());
    };

    const onVoicesChanged = () => finish();
    const timer = window.setTimeout(finish, timeoutMs);
    window.speechSynthesis.addEventListener('voiceschanged', onVoicesChanged);
  });
}

// Keep a module-level active cleanup so speech stops even when switching views
let globalStopFn: (() => void) | null = null;

export function stopAllSpeech(): void {
  if (globalStopFn) {
    globalStopFn();
  } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export interface SpeechPlayerState {
  activeKey: string | null;
  loadingKey: string | null;
  isLoading: (key: string) => boolean;
  isPlaying: (key: string) => boolean;
  isActive: (key: string) => boolean;
  toggleSpeak: (key: string, text: string) => Promise<void>;
  stop: () => void;
}

export function useSpeechPlayer(): SpeechPlayerState {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [loadingKey, setLoadingKey] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const seqRef = useRef(0);
  const mountedRef = useRef(true);
  const activeKeyRef = useRef<string | null>(null);

  activeKeyRef.current = activeKey;

  const cleanupMedia = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }

    if (audioRef.current) {
      const audio = audioRef.current;
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      try {
        audio.currentTime = 0;
        audio.removeAttribute('src');
        audio.load();
      } catch {
        // Ignore media reset errors
      }
      audioRef.current = null;
    }

    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }

    if (utteranceRef.current) {
      utteranceRef.current.onend = null;
      utteranceRef.current.onerror = null;
      utteranceRef.current = null;
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const stop = useCallback(() => {
    seqRef.current += 1;
    cleanupMedia();
    if (mountedRef.current) {
      setActiveKey(null);
      setLoadingKey(null);
    }
  }, [cleanupMedia]);

  const speakWithWebSpeech = useCallback(
    async (text: string, seq: number) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        if (seqRef.current === seq && mountedRef.current) {
          setActiveKey(null);
          setLoadingKey(null);
        }
        return;
      }

      const voices = await loadVoices(500);
      if (seqRef.current !== seq || !mountedRef.current) return;

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const hindiVoice = pickHindiVoice(voices);
      if (hindiVoice) {
        utterance.voice = hindiVoice;
        utterance.lang = hindiVoice.lang;
      } else {
        utterance.lang = 'hi-IN';
      }
      utterance.rate = 0.92;
      utterance.pitch = 1.0;

      const handleFinish = () => {
        if (utteranceRef.current === utterance) {
          utteranceRef.current = null;
        }
        if (seqRef.current === seq && mountedRef.current) {
          setActiveKey(null);
          setLoadingKey(null);
        }
      };

      utterance.onend = handleFinish;
      utterance.onerror = handleFinish;
      utteranceRef.current = utterance;

      setLoadingKey(null);
      try {
        window.speechSynthesis.speak(utterance);
        // Ensure paused queue (observed on some Chrome versions) resumes
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
      } catch {
        handleFinish();
      }
    },
    []
  );

  const toggleSpeak = useCallback(
    async (key: string, rawText: string) => {
      const cleaned = cleanTextForSpeech(rawText);
      if (!cleaned) return;

      // Toggle off if the same button is already loading or playing
      if (activeKeyRef.current === key) {
        stop();
        return;
      }

      // Stop any other component's playback first
      if (globalStopFn && globalStopFn !== stop) {
        globalStopFn();
      }

      seqRef.current += 1;
      const mySeq = seqRef.current;
      cleanupMedia();
      globalStopFn = stop;

      setActiveKey(key);
      setLoadingKey(key);

      const controller = new AbortController();
      abortRef.current = controller;

      const audioUrl = await generateTTS(cleaned, controller.signal);

      if (seqRef.current !== mySeq || controller.signal.aborted || !mountedRef.current) {
        return;
      }
      abortRef.current = null;

      if (audioUrl) {
        const blobUrl = dataUrlToBlobUrl(audioUrl);
        const playableSrc = blobUrl || audioUrl;
        if (blobUrl) {
          blobUrlRef.current = blobUrl;
        }

        const audio = new Audio(playableSrc);
        audio.preload = 'auto';
        audioRef.current = audio;

        const resetIfCurrent = () => {
          if (audioRef.current === audio) {
            audioRef.current = null;
          }
          if (blobUrlRef.current === blobUrl && blobUrl) {
            URL.revokeObjectURL(blobUrl);
            blobUrlRef.current = null;
          }
          if (seqRef.current === mySeq && mountedRef.current) {
            setActiveKey(null);
            setLoadingKey(null);
          }
        };

        audio.onended = resetIfCurrent;
        audio.onerror = () => {
          if (seqRef.current !== mySeq) return;
          if (blobUrlRef.current === blobUrl && blobUrl) {
            URL.revokeObjectURL(blobUrl);
            blobUrlRef.current = null;
          }
          audioRef.current = null;
          void speakWithWebSpeech(cleaned, mySeq);
        };

        try {
          await audio.play();
          if (seqRef.current === mySeq && mountedRef.current) {
            setLoadingKey(null);
          }
          return;
        } catch {
          if (seqRef.current !== mySeq) return;
          if (blobUrlRef.current === blobUrl && blobUrl) {
            URL.revokeObjectURL(blobUrl);
            blobUrlRef.current = null;
          }
          audioRef.current = null;
        }
      }

      await speakWithWebSpeech(cleaned, mySeq);
    },
    [cleanupMedia, speakWithWebSpeech, stop]
  );

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      seqRef.current += 1;
      cleanupMedia();
      if (globalStopFn === stop) {
        globalStopFn = null;
      }
    };
  }, [cleanupMedia, stop]);

  const isLoading = useCallback((key: string) => loadingKey === key, [loadingKey]);
  const isPlaying = useCallback(
    (key: string) => activeKey === key && loadingKey !== key,
    [activeKey, loadingKey]
  );
  const isActive = useCallback((key: string) => activeKey === key, [activeKey]);

  return {
    activeKey,
    loadingKey,
    isLoading,
    isPlaying,
    isActive,
    toggleSpeak,
    stop,
  };
}
