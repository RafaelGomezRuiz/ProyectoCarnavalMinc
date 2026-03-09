import { http } from "@/src/api/http"
import { useEffect, useState } from "react"
import { onForceSignOut } from "./session-events"
import { clearToken, clearUser, getToken, getUser, setToken, setUser } from "./token"

const STORAGE_TIMEOUT_MS = 2500
const SESSION_HEARTBEAT_MS = 45000

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number, fallback: T): Promise<T> {
  return Promise.race<T>([
    promise,
    new Promise<T>((resolve) => {
      setTimeout(() => resolve(fallback), timeoutMs)
    }),
  ])
}

export function useAuth() {
  const [loading, setLoading] = useState(true)
  const [token, setTok] = useState<string | null>(null)
  const [user, setUsr] = useState<any>(null)

  useEffect(() => {
    ;(async () => {
      const [t, u] = await withTimeout(
        Promise.all([getToken(), getUser()]),
        STORAGE_TIMEOUT_MS,
        [null, null] as [string | null, any]
      )
      setTok(t)
      setUsr(u)
      setLoading(false)
    })()

    const off = onForceSignOut(() => {
      setTok(null)
      setUsr(null)
      setLoading(false)
    })

    return () => {
      off()
    }
  }, [])

  useEffect(() => {
    if (!token) return
    let stopped = false

    const pingSession = async () => {
      try {
        await http.get("/me")
      } catch {
        if (stopped) return
        // 401/423 se manejan en interceptor (logout forzado). Offline u otros errores se ignoran.
      }
    }

    pingSession()
    const interval = setInterval(pingSession, SESSION_HEARTBEAT_MS)

    return () => {
      stopped = true
      clearInterval(interval)
    }
  }, [token])

  async function login(email: string, password: string) {
    // Ajusta endpoint según tu backend JWT:
    // Ejemplo típico: POST /auth/login  o /login
    const { data } = await http.post("/login", { email, password })

    // soporta token en diferentes nombres
    const jwt = data.token || data.access_token || data.jwt
    if (!jwt) throw new Error("No vino token JWT en la respuesta")

    const nextUser = data.user || null
    setTok(jwt)
    setUsr(nextUser)

    // No bloquear login si SecureStore se queda esperando en algunos dispositivos.
    await withTimeout(
      Promise.all([setToken(jwt), setUser(nextUser)]),
      STORAGE_TIMEOUT_MS,
      null
    )
  }

  async function logout() {
    // si tu backend JWT tiene /logout, llámalo. Si no, solo limpia local.
    try { await http.post("/logout") } catch {}
    setTok(null)
    setUsr(null)
    await withTimeout(
      Promise.all([clearToken(), clearUser()]),
      STORAGE_TIMEOUT_MS,
      null
    )
  }

  return { loading, token, user, isAuthed: !!token, login, logout }
}
