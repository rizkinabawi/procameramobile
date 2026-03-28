import { registerRootComponent } from 'expo';
import App from './App';

// ExpoKeepAwake.activate is called by Expo dev client internals and 
// occasionally rejects when the Android activity context isn't ready.
// This is a known non-fatal Expo SDK issue — suppress it so it doesn't
// show the red error overlay.
// Android 15 (API 35) Stability Polyfill
// Prevents "FormData is not ready" crashes in early runtime.
if (typeof (global as any).FormData === 'undefined') {
  (global as any).FormData = class FormData {
    append() {}
    delete() {}
    get() { return null; }
    getAll() { return []; }
    has() { return false; }
    set() {}
    forEach() {}
  };
}

const _prevGlobalHandler = (global as any).ErrorUtils?.getGlobalHandler?.();
if ((global as any).ErrorUtils) {
  (global as any).ErrorUtils.setGlobalHandler((error: any, isFatal: boolean) => {
    const msg = error?.message ?? String(error);
    if (msg.includes('ExpoKeepAwake') || msg.includes('KeepAwake')) return;
    _prevGlobalHandler?.(error, isFatal);
  });
}

registerRootComponent(App);

