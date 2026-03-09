import * as SecureStore from "expo-secure-store"
import { Platform } from "react-native"

function canUseWebStorage() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined"
}

async function setValue(key: string, value: string) {
  if (Platform.OS === "web" && canUseWebStorage()) {
    window.localStorage.setItem(key, value)
    return
  }
  if (typeof SecureStore.setItemAsync === "function") {
    await SecureStore.setItemAsync(key, value)
    return
  }
}

async function getValue(key: string) {
  if (Platform.OS === "web" && canUseWebStorage()) {
    return window.localStorage.getItem(key)
  }
  if (typeof SecureStore.getItemAsync === "function") {
    return SecureStore.getItemAsync(key)
  }
  return null
}

export async function setCachedJSON<T>(key: string, data: T) {
  await setValue(key, JSON.stringify(data))
}

export async function getCachedJSON<T>(key: string): Promise<T | null> {
  const raw = await getValue(key)
  if (!raw) return null
  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}
