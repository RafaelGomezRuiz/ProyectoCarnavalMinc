import { clearToken, clearUser, getToken } from "@/src/auth/token"
import { emitForceSignOut } from "@/src/auth/session-events"
import axios from "axios"

const PROD_API_URL = "https://api-carnaval-2026.azurewebsites.net/api"
const baseURL = PROD_API_URL

async function forceNavigateLogin() {
  try {
    const expoRouter = await import("expo-router")
    expoRouter.router.replace("/(auth)/login")
  } catch {}
}

export const http = axios.create({
  baseURL,
  timeout: 20000,
  headers: {
    Accept: "application/json",
    "X-Client-App": "carnaval-judge-mobile",
  },
})

http.interceptors.request.use(async (config) => {
  const token = await getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

http.interceptors.response.use(
  (r) => r,
  async (err) => {
    if (err?.response?.status === 401) {
      await clearToken()
      await clearUser()
      emitForceSignOut({
        reason: err?.response?.data?.message || "Tu sesión expiró. Debes iniciar sesión nuevamente.",
      })
      await forceNavigateLogin()
    }

    if (err?.response?.status === 423) {
      await clearToken()
      await clearUser()
      emitForceSignOut({
        reason:
          err?.response?.data?.message ||
          "La app móvil está bloqueada por administración. Acceso deshabilitado temporalmente.",
      })
      await forceNavigateLogin()
    }
    return Promise.reject(err)
  }
)
