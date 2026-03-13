<template>
  <div v-if="modelValue" class="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
    <div class="w-full max-w-md rounded-2xl border bg-white p-5 shadow-xl">
      <div class="flex items-start justify-between gap-3">
        <div>
          <h3 class="font-semibold text-slate-900">{{ title }}</h3>
          <p v-if="message" class="mt-1 text-sm text-slate-600">{{ message }}</p>
        </div>
        <button class="rounded border px-3 py-1.5 text-sm" type="button" @click="handleClose">Cerrar</button>
      </div>

      <div class="mt-4">
        <label class="block">
          <span class="mb-1.5 block text-sm font-medium text-slate-700">Contraseña actual</span>
          <input
            v-model="password"
            class="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 outline-none transition focus:border-blue-700 focus:ring-4 focus:ring-blue-100"
            placeholder="Confirma tu contraseña"
            type="password"
            @keydown.enter.prevent="handleConfirm"
          />
        </label>
      </div>

      <p v-if="error" class="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
        {{ error }}
      </p>

      <div class="mt-4 flex justify-end gap-2">
        <button class="rounded border px-3 py-2 text-sm" type="button" @click="handleClose">Cancelar</button>
        <button
          class="rounded bg-slate-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-60"
          :disabled="loading || !password.trim()"
          type="button"
          @click="handleConfirm"
        >
          {{ loading ? "Validando..." : confirmLabel }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from "vue"

const props = withDefaults(defineProps<{
  modelValue: boolean
  title: string
  message?: string
  confirmLabel?: string
  loading?: boolean
  error?: string
}>(), {
  message: "",
  confirmLabel: "Confirmar",
  loading: false,
  error: "",
})

const emit = defineEmits<{
  "update:modelValue": [value: boolean]
  confirm: [password: string]
}>()

const password = ref("")

watch(() => props.modelValue, (open) => {
  if (open) password.value = ""
})

function handleClose() {
  password.value = ""
  emit("update:modelValue", false)
}

function handleConfirm() {
  emit("confirm", password.value)
}
</script>
