<template>
  <div class="min-h-screen">
    <header class="sticky top-0 z-20 border-b border-white/70 bg-white/80 backdrop-blur">
      <div class="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <div class="flex items-center gap-3">
          <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
            <img alt="Ministerio de las Culturas" class="h-6 w-6" src="/mincultura-icon.svg" />
          </div>
          <div>
            <p class="text-xs uppercase tracking-[0.16em] text-slate-500">Plataforma institucional</p>
            <div class="font-semibold text-slate-900">Carnaval 2026</div>
          </div>
        </div>

        <div class="flex items-center gap-3">
          <div class="hidden text-right sm:block">
            <div class="text-sm font-medium text-slate-800">{{ auth.user?.name }}</div>
            <div class="text-xs uppercase tracking-[0.14em] text-slate-500">{{ auth.user?.role }}</div>
          </div>
          <button
            class="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
            @click="handleLogout"
          >
            Salir
          </button>
        </div>
      </div>
    </header>

    <div class="mx-auto grid max-w-7xl grid-cols-12 gap-6 px-4 py-6">
      <aside class="col-span-12 md:col-span-4 lg:col-span-3">
        <div class="panel-surface p-3">
          <div class="mb-3 rounded-xl bg-gradient-to-r from-slate-900 to-blue-900 px-4 py-4 text-white">
            <p class="text-xs uppercase tracking-[0.16em] text-white/80">Módulo activo</p>
            <p class="mt-1 text-sm font-semibold">{{ auth.isAdminLike ? "Administración" : "Jurado" }}</p>
          </div>

          <nav class="space-y-1.5">
            <RouterLink
              v-if="auth.isAdminLike"
              v-for="item in adminLinks"
              :key="item.to"
              v-slot="{ isActive, href, navigate }"
              :to="item.to"
              custom
            >
              <a :href="href" :class="navItemClass(isActive)" @click="navigate">
                <span>{{ item.label }}</span>
              </a>
            </RouterLink>

            <RouterLink
              v-if="auth.isJudge"
              v-for="item in judgeLinks"
              :key="item.to"
              v-slot="{ isActive, href, navigate }"
              :to="item.to"
              custom
            >
              <a :href="href" :class="navItemClass(isActive)" @click="navigate">
                <span>{{ item.label }}</span>
              </a>
            </RouterLink>
          </nav>
        </div>
      </aside>

      <main class="col-span-12 md:col-span-8 lg:col-span-9">
        <div v-if="auth.president" class="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Presidente del jurado: <b>{{ auth.president.name }}</b>
        </div>
        <RouterView />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from "vue"
import { useAuthStore } from "@/stores/auth"
import { useRouter } from "vue-router"

const auth = useAuthStore()
const router = useRouter()

const adminLinks = [
  { label: "Dashboard", to: "/admin" },
  { label: "Categorías", to: "/admin/categories" },
  { label: "Comparsas", to: "/admin/troupes" },
  { label: "Provincias", to: "/admin/provinces" },
  { label: "Criterios", to: "/admin/criteria" },
  { label: "Jurados", to: "/admin/judges" },
  { label: "Resultados", to: "/admin/results" },
  { label: "Cronómetro", to: "/admin/timer" },
]

const judgeLinks = [{ label: "Mis categorías", to: "/judge" }]

onMounted(() => {
  if (auth.isAuthed) auth.fetchPresident()
})

function navItemClass(isActive: boolean) {
  return [
    "block rounded-xl px-3 py-2.5 text-sm font-medium transition",
    isActive
      ? "bg-blue-700 text-white shadow-sm"
      : "text-slate-700 hover:bg-slate-100 hover:text-slate-900",
  ]
}

async function handleLogout() {
  try {
    await auth.logout()
  } finally {
    router.replace("/login")
  }
}
</script>
