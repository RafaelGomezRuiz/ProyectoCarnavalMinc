import { defineStore } from "pinia"
import axios from "axios"
import http from "@/api/http"
import { API_BASE_URL } from "@/api/http"

type User = { id: number; name: string; email: string; role: "admin" | "judge" | "supervisor"; is_president?: boolean }
type PresidentLite = { id: number; name: string; email: string; role: "judge"; is_president: true }
const SENSITIVE_ACTION_EMAILS = ["kaking.choi@cultura.gob.do", "soporte@cultura.gob.do"]

export const useAuthStore = defineStore("auth", {
  state: () => ({
    token: localStorage.getItem("token") || "",
    user: (localStorage.getItem("user") ? JSON.parse(localStorage.getItem("user")!) : null) as User | null,
    president: null as PresidentLite | null,
    loading: false,
    error: "" as string,
  }),
  getters: {
    isAuthed: (s) => !!s.token,
    isAdmin: (s) => s.user?.role === "admin",
    isSupervisor: (s) => s.user?.role === "supervisor",
    isAdminLike: (s) => s.user?.role === "admin" || s.user?.role === "supervisor",
    isJudge: (s) => s.user?.role === "judge",
    isPresident: (s) => s.user?.role === "judge" && !!s.user?.is_president,
    canAccessAdmin: (s) => s.user?.role === "admin" || s.user?.role === "supervisor",
    canEditAdmin: (s) => {
      const email = String(s.user?.email || "").toLowerCase()
      return s.user?.role === "admin" || SENSITIVE_ACTION_EMAILS.includes(email)
    },
    canCloseAllCategories: (s) => s.user?.role === "admin" || s.user?.role === "supervisor",
    isReadOnlyAdmin: (s) => {
      const email = String(s.user?.email || "").toLowerCase()
      return s.user?.role === "supervisor" && !SENSITIVE_ACTION_EMAILS.includes(email)
    },
    canManageSensitive: (s) => {
      const email = String(s.user?.email || "").toLowerCase()
      return s.user?.role === "admin" || SENSITIVE_ACTION_EMAILS.includes(email)
    },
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
        this.error = e?.response?.data?.message || e?.response?.data?.error || "Error de login"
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
    async fetchPresident() {
      try {
        const { data } = await http.get("/president")
        this.president = data?.president ?? null
      } catch {
        this.president = null
      }
    },
    async confirmPassword(password: string) {
      if (!this.user?.email) throw new Error("No hay usuario autenticado.")
      await axios.post(`${API_BASE_URL}/login`, {
        email: this.user.email,
        password,
        device_name: "web-confirm",
      }, {
        headers: { Accept: "application/json" },
        timeout: 20000,
      })
    },
    logoutLocal() {
      this.token = ""
      this.user = null
      this.president = null
      localStorage.removeItem("token")
      localStorage.removeItem("user")
    },
  },
})
