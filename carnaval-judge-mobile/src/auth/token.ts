import * as SecureStore from "expo-secure-store"
import { Platform } from "react-native"

const TOKEN_KEY = "jwt_token"
const USER_KEY = "jwt_user"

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
  throw new Error("Secure storage no disponible en esta plataforma")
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

async function deleteValue(key: string) {
  if (Platform.OS === "web" && canUseWebStorage()) {
    window.localStorage.removeItem(key)
    return
  }
  if (typeof SecureStore.deleteItemAsync === "function") {
    await SecureStore.deleteItemAsync(key)
  }
}

export async function setToken(token: string) {
  await setValue(TOKEN_KEY, token)
}
export async function getToken() {
  return getValue(TOKEN_KEY)
}
export async function clearToken() {
  await deleteValue(TOKEN_KEY)
}

export async function setUser(user: any) {
  await setValue(USER_KEY, JSON.stringify(user))
}
export async function getUser() {
  const raw = await getValue(USER_KEY)
  return raw ? JSON.parse(raw) : null
}
export async function clearUser() {
  await deleteValue(USER_KEY)
}
