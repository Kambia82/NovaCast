// Thin, feature-detected wrappers around speech output/input for On the Bank.
//
// Both halves are optional. On the web these use the Web Speech APIs (speech
// synthesis is widely supported; recognition is Chrome/Edge-ish only). In the
// native apps the WebView has neither reliably, so the native Capacitor
// text-to-speech / speech-recognition plugins are used instead. Every consumer
// must still work with neither — the On the Bank buttons do the same thing as
// the spoken questions.

import { Capacitor } from '@capacitor/core';
import { isNative, permissionSettingsHint } from './platform';

// A plugin can be installed yet absent from a native build (e.g. the community
// speech-recognition plugin ships no Swift package, so Capacitor 8's SPM iOS
// build leaves it out). Ask the bridge rather than assuming.
const nativeTts = isNative && Capacitor.isPluginAvailable('TextToSpeech');
const nativeRecognition = isNative && Capacitor.isPluginAvailable('SpeechRecognition');

const webSpeechSynthesis =
  typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance !== 'undefined';

export const speechSupported = isNative ? nativeTts : webSpeechSynthesis;

type SpeechRecognitionCtor = new () => any;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  return (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition || null;
}

/** Native: the plugin must be in this build; a device without a speech service
 *  still reports an honest error at start() rather than hiding the button. */
export const recognitionSupported = isNative ? nativeRecognition : getRecognitionCtor() !== null;

export function speak(text: string, opts: { rate?: number; onEnd?: () => void } = {}): void {
  if (!speechSupported || !text) { opts.onEnd?.(); return; }
  if (isNative) {
    import('@capacitor-community/text-to-speech')
      .then(({ TextToSpeech }) => TextToSpeech.stop().catch(() => {}).then(() =>
        TextToSpeech.speak({ text, lang: 'en-US', rate: opts.rate ?? 1, pitch: 1, volume: 1, category: 'ambient' })))
      .catch(() => { /* no TTS engine on the device — the answer is still on screen */ })
      .finally(() => opts.onEnd?.());
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = opts.rate ?? 1;
    u.pitch = 1;
    if (opts.onEnd) u.onend = () => opts.onEnd!();
    window.speechSynthesis.speak(u);
  } catch {
    opts.onEnd?.();
  }
}

export function stopSpeaking(): void {
  if (isNative) {
    import('@capacitor-community/text-to-speech').then(({ TextToSpeech }) => TextToSpeech.stop()).catch(() => {});
    return;
  }
  if (webSpeechSynthesis) {
    try { window.speechSynthesis.cancel(); } catch { /* noop */ }
  }
}

export interface Recognizer {
  supported: boolean;
  start(): void;
  stop(): void;
}

/** Human-readable reason for a recognition failure code/message. */
export function recognitionErrorMessage(err: string | undefined): string | null {
  if (!err) return null;
  if (/not-allowed|denied|permission/i.test(err)) {
    return isNative
      ? `Microphone permission is off for NovaCast. Allow it in ${permissionSettingsHint('Microphone')}, or just tap a question.`
      : 'Microphone access is blocked for this site. Allow it in your browser settings, or just tap a question.';
  }
  if (/unavailable|unsupported|not available/i.test(err)) return 'Voice input isn\'t available on this device. Tap a question instead.';
  if (/no-speech|no match|didn't|nomatch/i.test(err)) return 'Didn\'t catch that — try again or tap a question.';
  if (/network/i.test(err)) return 'Voice input needs a connection right now. Tap a question instead.';
  return 'Voice input stopped. Tap a question instead.';
}

function createNativeRecognizer(onResult: (t: string) => void, onEnd?: (err?: string) => void): Recognizer {
  let stopped = false;
  return {
    supported: true,
    start() {
      stopped = false;
      (async () => {
        const { SpeechRecognition } = await import('@capacitor-community/speech-recognition');
        const { available } = await SpeechRecognition.available();
        if (!available) throw new Error('unavailable');
        let perm = await SpeechRecognition.checkPermissions();
        if (perm.speechRecognition !== 'granted') perm = await SpeechRecognition.requestPermissions();
        if (perm.speechRecognition !== 'granted') throw new Error('permission denied');
        const res = await SpeechRecognition.start({
          language: 'en-US', maxResults: 1, partialResults: false, popup: true,
          prompt: 'Ask NovaCast…',
        });
        const t = res?.matches?.[0] ?? '';
        if (!stopped && t) onResult(String(t).toLowerCase().trim());
        if (!stopped) onEnd?.(t ? undefined : 'no-speech');
      })().catch((e) => { if (!stopped) onEnd?.(String(e?.message ?? e ?? 'error')); });
    },
    stop() {
      stopped = true;
      import('@capacitor-community/speech-recognition')
        .then(({ SpeechRecognition }) => SpeechRecognition.stop()).catch(() => {});
      onEnd?.();
    },
  };
}

/**
 * One-shot recognizer: fires `onResult` with the lowercased transcript, then
 * `onEnd` (with an error code when it failed). Not continuous — the On the Bank
 * screen re-arms it per question so a mis-hear doesn't spiral.
 */
export function createRecognizer(
  onResult: (transcript: string) => void,
  onEnd?: (err?: string) => void,
): Recognizer {
  if (isNative) {
    return nativeRecognition
      ? createNativeRecognizer(onResult, onEnd)
      : { supported: false, start: () => onEnd?.('unsupported'), stop: () => {} };
  }
  const Ctor = getRecognitionCtor();
  if (!Ctor) {
    return { supported: false, start: () => onEnd?.('unsupported'), stop: () => {} };
  }
  let rec: any = null;
  let stopped = false;

  return {
    supported: true,
    start() {
      stopped = false;
      try {
        rec = new Ctor();
        rec.lang = 'en-US';
        rec.interimResults = false;
        rec.maxAlternatives = 1;
        rec.continuous = false;
        rec.onresult = (e: any) => {
          const t = e.results?.[0]?.[0]?.transcript ?? '';
          onResult(String(t).toLowerCase().trim());
        };
        rec.onerror = (e: any) => onEnd?.(e?.error || 'error');
        rec.onend = () => { if (!stopped) onEnd?.(); };
        rec.start();
      } catch (err: any) {
        onEnd?.(err?.message || 'error');
      }
    },
    stop() {
      stopped = true;
      try { rec?.stop(); } catch { /* noop */ }
    },
  };
}
