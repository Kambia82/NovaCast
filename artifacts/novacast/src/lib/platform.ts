// Where NovaCast is running. The same build ships as the Firebase-hosted PWA
// and inside the Capacitor Android shell; anything that behaves differently
// natively (permissions, voice, sign-in) branches on this, nothing else.

import { Capacitor } from '@capacitor/core';

export const isNative: boolean = Capacitor.isNativePlatform();
export const platform: string = Capacitor.getPlatform(); // 'web' | 'android' | 'ios'
