// Singleton app launch timestamp for the current session
// Ensures all pages share the same reference point
// Uses window to persist across module reloads in dev
// Fallback to Date.now() if window is unavailable
// Note: This resets on full page reload
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
const globalAny: any = typeof window !== 'undefined' ? window : {};
export const appLaunchTime: number = globalAny.__APP_LAUNCH_TIME__ || (globalAny.__APP_LAUNCH_TIME__ = Date.now());
