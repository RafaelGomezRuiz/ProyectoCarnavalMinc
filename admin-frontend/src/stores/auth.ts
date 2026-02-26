import { defineStore } from "pinia"
import http from "@/api/http"

type User = { id: number; name: string; email: string; role: "admin" | "judge" }

export const useAuthStore = defineStore("auth", {
  state: () => ({
    token: localStorage.getItem("token") || "",
    user: (localStorage.getItem("user") ? JSON.parse(localStorage.getItem("user")!) : null) as User | null,
    loading: false,
    error: "" as string,
  }),
  getters: {
    isAuthed: (s) => !!s.token,
    isAdmin: (s) => s.user?.role === "admin",
    isJudge: (s) => s.user?.role === "judge",
  },
  actions: {
    async login(email: string, password: string) {
      this.loading = true
      this.error = ""
      try {
        const { data } = await http.post("/login", { email, password, device_name: "web" })
        this.token = data.token
        this.user = data.user
        localStorage.setItem("token", this.token)
        localStorage.setItem("user", JSON.stringify(this.user))
      } catch (e: any) {
        this.error = e?.response?.data?.message || "Error de login"
        throw e
      } finally {
        this.loading = false
      }
    },
    async logout() {
      try {
        await http.post("/logout")
      } finally {
        this.logoutLocal()
      }
    },
    logoutLocal() {
      this.token = ""
      this.user = null
      localStorage.removeItem("token")
      localStorage.removeItem("user")
    },
  },
})