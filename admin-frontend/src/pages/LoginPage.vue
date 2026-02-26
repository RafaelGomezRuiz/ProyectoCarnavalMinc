<template>
  <div class="min-h-screen bg-gray-50 flex items-center justify-center px-4">
    <div class="w-full max-w-md bg-white border rounded-2xl p-6">
      <h1 class="text-xl font-semibold">Ingresar</h1>
      <p class="text-sm text-gray-600 mt-1">Admin o Jurado</p>

      <form class="mt-5 space-y-3" @submit.prevent="onSubmit">
        <input v-model="email" class="w-full border rounded-lg px-3 py-2" placeholder="Email" type="email" />
        <input v-model="password" class="w-full border rounded-lg px-3 py-2" placeholder="Password" type="password" />
        <button class="w-full bg-gray-900 text-white rounded-lg py-2" :disabled="auth.loading">
          {{ auth.loading ? "Entrando..." : "Entrar" }}
        </button>
        <p v-if="auth.error" class="text-sm text-red-600">{{ auth.error }}</p>
      </form>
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
  await auth.login(email.value.trim(), password.value)
  if (auth.isAdmin) router.push("/admin")
  else router.push("/judge")
}
</script>