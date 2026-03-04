import axios from "axios"
import { useAuthStore } from "@/stores/auth"

const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8001/api",
  timeout: 20000,
})

http.interceptors.request.use((config) => {
  const auth = useAuthStore()
  if (auth.token) {
    config.headers.Authorization = `Bearer ${auth.token}`
  }
  config.headers.Accept = "application/json"
  return config
})

http.interceptors.response.use(
  (r) => r,
  (err) => {
    // si token expiró o inválido
    if (err?.response?.status === 401) {
      const auth = useAuthStore()
      auth.logoutLocal()
    }
    return Promise.reject(err)
  }
)

export default http