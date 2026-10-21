// Where NovaCast is running. The same build ships as the Firebase-hosted PWA
// and inside the Capacitor Android/iOS shells; anything that behaves differently
// natively (permissions, voice, sign-in) branches on this, nothing else.

import { Capacitor } from '@capacitor/core';

export const isNative: boolean = Capacitor.isNativePlatform();
export const platform: string = Capacitor.getPlatform(); // 'web' | 'android' | 'ios'

/** Where the user re-enables a permission for NovaCast on this platform. */
export function permissionSettingsHint(permission: 'Location' | 'Microphone'): string {
  if (platform === 'ios') {
    return permission === 'Microphone'
      ? 'Settings → NovaCast → Microphone and Speech Recognition'
      : 'Settings → NovaCast → Location';
  }
  return 'Settings → Apps → NovaCast → Permissions';
}

/** Human name of the native shell, for honest "not in the app yet" copy. */
export const nativeAppName: string = platform === 'ios' ? 'iPhone app' : 'Android app';
