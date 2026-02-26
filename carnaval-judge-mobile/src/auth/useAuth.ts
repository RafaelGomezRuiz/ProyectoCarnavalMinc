import { http } from "@/src/api/http"
import { useEffect, useState } from "react"
import { clearToken, clearUser, getToken, getUser, setToken, setUser } from "./token"

export function useAuth() {
  const [loading, setLoading] = useState(true)
  const [token, setTok] = useState<string | null>(null)
  const [user, setUsr] = useState<any>(null)

  useEffect(() => {
    ;(async () => {
      const t = await getToken()
      const u = await getUser()
      setTok(t)
      setUsr(u)
      setLoading(false)
    })()
  }, [])

  async function login(email: string, password: string) {
    // Ajusta endpoint según tu backend JWT:
    // Ejemplo típico: POST /auth/login  o /login
    const { data } = await http.post("/login", { email, password })

    // soporta token en diferentes nombres
    const jwt = data.token || data.access_token || data.jwt
    if (!jwt) throw new Error("No vino token JWT en la respuesta")

    await setToken(jwt)
    await setUser(data.user || null)

    setTok(jwt)
    setUsr(data.user || null)
  }

  async function logout() {
    // si tu backend JWT tiene /logout, llámalo. Si no, solo limpia local.
    try { await http.post("/logout") } catch {}
    await clearToken()
    await clearUser()
    setTok(null)
    setUsr(null)
  }

  return { loading, token, user, isAuthed: !!token, login, logout }
}