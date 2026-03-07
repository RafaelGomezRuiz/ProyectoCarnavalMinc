import * as SecureStore from "expo-secure-store"
import { Platform } from "react-native"

export const PREF_KEYS = {
  biometricLock: "pref_biometric_lock",
  accessibilityLargeText: "pref_accessibility_large_text",
  accessibilityHighContrast: "pref_accessibility_high_contrast",
  accessibilityReduceMotion: "pref_accessibility_reduce_motion",
  pushEnabled: "pref_push_enabled",
  pushToken: "pref_push_token",
} as const

function canUseWebStorage() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined"
}

async function setValue(key: string, value: string) {
  if (Platform.OS === "web" && canUseWebStorage()) {
    window.localStorage.setItem(key, value)
    return
  }

  await SecureStore.setItemAsync(key, value)
}

async function getValue(key: string) {
  if (Platform.OS === "web" && canUseWebStorage()) {
    return window.localStorage.getItem(key)
  }

  return SecureStore.getItemAsync(key)
}

export async function setBoolPreference(key: string, value: boolean) {
  await setValue(key, value ? "1" : "0")
}

export async function getBoolPreference(key: string, fallback = false) {
  const raw = await getValue(key)
  if (raw === null) return fallback
  return raw === "1"
}

export async function setTextPreference(key: string, value: string) {
  await setValue(key, value)
}

export async function getTextPreference(key: string) {
  return getValue(key)
}
