<template>
  <div class="min-h-screen bg-gray-50">
    <header class="bg-white border-b">
      <div class="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <div class="font-semibold">Carnaval 2026</div>
        <div class="flex items-center gap-3">
          <div class="text-sm text-gray-600">{{ auth.user?.name }} ({{ auth.user?.role }})</div>
          <button class="px-3 py-1.5 rounded bg-gray-900 text-white text-sm" @click="auth.logout()">
            Salir
          </button>
        </div>
      </div>
    </header>

    <div class="max-w-6xl mx-auto px-4 py-6 grid grid-cols-12 gap-6">
      <aside class="col-span-12 md:col-span-3">
        <nav class="bg-white rounded-xl border p-3 space-y-2">
          <RouterLink v-if="auth.isAdmin" class="block px-3 py-2 rounded hover:bg-gray-100" to="/admin">Dashboard</RouterLink>
          <RouterLink v-if="auth.isAdmin" class="block px-3 py-2 rounded hover:bg-gray-100" to="/admin/categories">Categorías</RouterLink>
          <RouterLink v-if="auth.isAdmin" class="block px-3 py-2 rounded hover:bg-gray-100" to="/admin/troupes">Comparsas</RouterLink>
          <RouterLink v-if="auth.isAdmin" class="block px-3 py-2 rounded hover:bg-gray-100" to="/admin/criteria">Criterios</RouterLink>
          <RouterLink v-if="auth.isAdmin" class="block px-3 py-2 rounded hover:bg-gray-100" to="/admin/judges">Jurados</RouterLink>
          <RouterLink v-if="auth.isAdmin" class="block px-3 py-2 rounded hover:bg-gray-100" to="/admin/results">Resultados</RouterLink>
          <RouterLink v-if="auth.isJudge" class="block px-3 py-2 rounded hover:bg-gray-100" to="/judge">Mis categorías</RouterLink>
        </nav>
      </aside>

      <main class="col-span-12 md:col-span-9">
        <RouterView />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useAuthStore } from "@/stores/auth"
const auth = useAuthStore()
</script>