import { clearToken, clearUser, getToken } from "@/src/auth/token"
import axios from "axios"

const PROD_API_URL = "https://api-carnaval-2026.azurewebsites.net/api"
const baseURL = PROD_API_URL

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
    }
    return Promise.reject(err)
  }
)
