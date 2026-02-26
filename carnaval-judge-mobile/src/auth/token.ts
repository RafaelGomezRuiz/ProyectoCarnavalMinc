import * as SecureStore from "expo-secure-store"

const TOKEN_KEY = "jwt_token"
const USER_KEY = "jwt_user"

export async function setToken(token: string) {
  await SecureStore.setItemAsync(TOKEN_KEY, token)
}
export async function getToken() {
  return SecureStore.getItemAsync(TOKEN_KEY)
}
export async function clearToken() {
  await SecureStore.deleteItemAsync(TOKEN_KEY)
}

export async function setUser(user: any) {
  await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user))
}
export async function getUser() {
  const raw = await SecureStore.getItemAsync(USER_KEY)
  return raw ? JSON.parse(raw) : null
}
export async function clearUser() {
  await SecureStore.deleteItemAsync(USER_KEY)
}