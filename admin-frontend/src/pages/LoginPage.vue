<template>
  <div class="relative min-h-screen overflow-hidden px-4 py-10">
    <div class="absolute inset-0 pointer-events-none">
      <div class="absolute -top-16 -left-12 h-56 w-56 rounded-full bg-amber-400/20 blur-3xl"></div>
      <div class="absolute top-10 right-0 h-72 w-72 rounded-full bg-blue-700/15 blur-3xl"></div>
      <div class="absolute bottom-0 left-1/3 h-48 w-48 rounded-full bg-rose-500/10 blur-3xl"></div>
    </div>

    <div class="relative mx-auto grid min-h-[calc(100vh-5rem)] w-full max-w-6xl items-center gap-8 lg:grid-cols-2">
      <section class="hidden lg:block">
        <div class="max-w-xl">
          <div class="inline-flex items-center gap-3 rounded-full border border-white/80 bg-white/70 px-4 py-2 shadow-sm backdrop-blur">
            <img alt="Ministerio de las Culturas" class="h-7 w-7" src="/mincultura-icon.svg" />
            <span class="text-sm font-medium text-slate-700">Plataforma institucional de evaluación</span>
          </div>
          <h1 class="mt-6 text-4xl font-bold tracking-tight text-slate-900">
            Desfile Nacional de Carnaval
          </h1>
          <p class="mt-4 text-base leading-7 text-slate-600">
            Administra categorías, jurados, comparsas y resultados desde una interfaz clara, segura y alineada con la identidad institucional.
          </p>
          <div class="mt-8 grid grid-cols-2 gap-4">
            <div class="panel-surface p-4">
              <p class="text-xs uppercase tracking-[0.14em] text-slate-500">Rol habilitado</p>
              <p class="mt-1 text-lg font-semibold text-slate-900">Administración</p>
            </div>
            <div class="panel-surface p-4">
              <p class="text-xs uppercase tracking-[0.14em] text-slate-500">Rol habilitado</p>
              <p class="mt-1 text-lg font-semibold text-slate-900">Jurado</p>
            </div>
          </div>
        </div>
      </section>

      <section class="w-full max-w-md justify-self-center lg:justify-self-end">
        <div class="panel-surface p-6 sm:p-8">
          <div class="flex items-center gap-3">
            <img alt="Ministerio de las Culturas" class="h-10 w-10 rounded-xl bg-slate-50 p-1 ring-1 ring-slate-200" src="/mincultura-icon.svg" />
            <div>
              <p class="text-xs uppercase tracking-[0.16em] text-slate-500">Carnaval 2026</p>
              <h2 class="text-xl font-semibold text-slate-900">Ingreso al sistema</h2>
            </div>
          </div>

          <p class="mt-3 text-sm text-slate-600">Acceso para administradores y jurados autorizados.</p>

          <form class="mt-6 space-y-4" @submit.prevent="onSubmit">
            <label class="block">
              <span class="mb-1.5 block text-sm font-medium text-slate-700">Correo electrónico</span>
              <input
                v-model="email"
                class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 outline-none transition focus:border-blue-700 focus:ring-4 focus:ring-blue-100"
                placeholder="usuario@entidad.gov.co"
                type="email"
              />
            </label>

            <label class="block">
              <span class="mb-1.5 block text-sm font-medium text-slate-700">Contraseña</span>
              <input
                v-model="password"
                class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 outline-none transition focus:border-blue-700 focus:ring-4 focus:ring-blue-100"
                placeholder="••••••••"
                type="password"
              />
            </label>

            <button
              class="w-full rounded-xl bg-slate-900 py-2.5 font-medium text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
              :disabled="auth.loading"
            >
              {{ auth.loading ? "Entrando..." : "Entrar" }}
            </button>

            <p v-if="auth.error" class="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {{ auth.error }}
            </p>
          </form>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue"
import { useAuthStore } from "@/stores/auth"
import { useRouter } from "vue-router"

const auth = useAuthStore()
const router = useRouter()

const email = ref("")
const password = ref("")

async function onSubmit() {
  try {
    await auth.login(email.value.trim(), password.value)
    if (auth.canAccessAdmin) router.push("/admin")
    else if (auth.isPresident) router.push("/president")
    else router.push("/judge")
  } catch {
    // El store ya expone auth.error para mostrar el mensaje en la vista.
  }
}
</script>
