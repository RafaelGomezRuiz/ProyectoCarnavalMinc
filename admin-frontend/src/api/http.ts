import axios from "axios"
import { useAuthStore } from "@/stores/auth"

const baseURL = import.meta.env.PROD
  ? "https://api-carnaval-2026.azurewebsites.net/api"
  : "http://127.0.0.1:8001/api"

const http = axios.create({
  baseURL,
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
    if (err?.response?.status === 401) {
      const auth = useAuthStore()
      auth.logoutLocal()
    }
    return Promise.reject(err)
  }
)

export default http