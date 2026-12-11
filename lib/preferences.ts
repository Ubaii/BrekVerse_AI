import { useEffect, useSyncExternalStore } from "react";

export type ThemeMode = "system" | "light" | "dark";
export type RobotSize = "small" | "medium" | "large";
export type RobotMotion = "lively" | "calm";
export type ChatTextSize = "small" | "medium" | "large";

export type AppPreferences = {
  theme: ThemeMode;
  robotEnabled: boolean;
  robotSize: RobotSize;
  robotMotion: RobotMotion;
  introEnabled: boolean;
  reduceMotion: boolean;
  chatTextSize: ChatTextSize;
  enterToSend: boolean;
};

export const DEFAULT_PREFERENCES: AppPreferences = {
  theme: "system",
  robotEnabled: true,
  robotSize: "medium",
  robotMotion: "lively",
  introEnabled: true,
  reduceMotion: false,
  chatTextSize: "medium",
  enterToSend: true,
};

export const PREFERENCES_KEY = "brekverse-preferences";
export const PREFERENCES_EVENT = "brekverse-preferences-change";

let cached: AppPreferences | null = null;

const isTheme = (value: unknown): value is ThemeMode =>
  value === "system" || value === "light" || value === "dark";

const isRobotSize = (value: unknown): value is RobotSize =>
  value === "small" || value === "medium" || value === "large";

const isRobotMotion = (value: unknown): value is RobotMotion =>
  value === "lively" || value === "calm";

const isChatTextSize = (value: unknown): value is ChatTextSize =>
  value === "small" || value === "medium" || value === "large";

function sanitize(raw: unknown): AppPreferences {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_PREFERENCES };
  const data = raw as Record<string, unknown>;
  return {
    theme: isTheme(data.theme) ? data.theme : DEFAULT_PREFERENCES.theme,
    robotEnabled:
      typeof data.robotEnabled === "boolean"
        ? data.robotEnabled
        : DEFAULT_PREFERENCES.robotEnabled,
    robotSize: isRobotSize(data.robotSize)
      ? data.robotSize
      : DEFAULT_PREFERENCES.robotSize,
    robotMotion: isRobotMotion(data.robotMotion)
      ? data.robotMotion
      : DEFAULT_PREFERENCES.robotMotion,
    introEnabled:
      typeof data.introEnabled === "boolean"
        ? data.introEnabled
        : DEFAULT_PREFERENCES.introEnabled,
    reduceMotion:
      typeof data.reduceMotion === "boolean"
        ? data.reduceMotion
        : DEFAULT_PREFERENCES.reduceMotion,
    chatTextSize: isChatTextSize(data.chatTextSize)
      ? data.chatTextSize
      : DEFAULT_PREFERENCES.chatTextSize,
    enterToSend:
      typeof data.enterToSend === "boolean"
        ? data.enterToSend
        : DEFAULT_PREFERENCES.enterToSend,
  };
}

function readPreferences(): AppPreferences {
  if (typeof window === "undefined") return DEFAULT_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(PREFERENCES_KEY);
    if (!raw) return { ...DEFAULT_PREFERENCES };
    return sanitize(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

function prefersDark() {
  if (typeof window === "undefined" || !window.matchMedia) return true;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function applyPreferences(preferences: AppPreferences) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const dark =
    preferences.theme === "dark" ||
    (preferences.theme === "system" && prefersDark());
  root.classList.toggle("dark", dark);
  root.classList.toggle("reduce-motion", preferences.reduceMotion);
  root.dataset.theme = preferences.theme;
  root.style.colorScheme = dark ? "dark" : "light";
}

export function getPreferences(): AppPreferences {
  if (!cached) cached = readPreferences();
  return cached;
}

export function updatePreferences(patch: Partial<AppPreferences>) {
  const next = { ...getPreferences(), ...patch };
  cached = next;
  try {
    window.localStorage.setItem(PREFERENCES_KEY, JSON.stringify(next));
  } catch {
    // Preferensi tetap berlaku untuk sesi ini walau storage diblokir.
  }
  applyPreferences(next);
  window.dispatchEvent(new Event(PREFERENCES_EVENT));
}

export function resetPreferences() {
  try {
    window.localStorage.removeItem(PREFERENCES_KEY);
  } catch {
    // Abaikan bila storage diblokir.
  }
  cached = { ...DEFAULT_PREFERENCES };
  applyPreferences(cached);
  window.dispatchEvent(new Event(PREFERENCES_EVENT));
}

function subscribe(onStoreChange: () => void) {
  const onChange = () => {
    cached = readPreferences();
    applyPreferences(cached);
    onStoreChange();
  };
  window.addEventListener(PREFERENCES_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(PREFERENCES_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useAppPreferences(): AppPreferences {
  const preferences = useSyncExternalStore(
    subscribe,
    getPreferences,
    () => DEFAULT_PREFERENCES
  );

  useEffect(() => {
    applyPreferences(preferences);
  }, [preferences]);

  useEffect(() => {
    if (!window.matchMedia) return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (getPreferences().theme === "system") {
        applyPreferences(getPreferences());
      }
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  return preferences;
}
