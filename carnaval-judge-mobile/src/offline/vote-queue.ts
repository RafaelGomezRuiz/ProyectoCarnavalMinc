import { http } from "@/src/api/http"
import { upsertLocalVote } from "@/src/offline/local-votes"
import * as SecureStore from "expo-secure-store"
import { Platform } from "react-native"

const QUEUE_KEY = "offline_vote_queue_v1"

export type PendingVote = {
  troupe_id: number
  category_id: number
  scores: Record<number, number>
  queued_at: string
}

type FlushResult = {
  sent: number
  discarded: number
  pending: number
  stoppedByOffline: boolean
}

function canUseWebStorage() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined"
}

async function setValue(key: string, value: string) {
  if (Platform.OS === "web" && canUseWebStorage()) {
    window.localStorage.setItem(key, value)
    return
  }
  if (typeof SecureStore.setItemAsync === "function") {
    await SecureStore.setItemAsync(key, value)
    return
  }
  throw new Error("Secure storage no disponible en esta plataforma")
}

async function getValue(key: string) {
  if (Platform.OS === "web" && canUseWebStorage()) {
    return window.localStorage.getItem(key)
  }
  if (typeof SecureStore.getItemAsync === "function") {
    return SecureStore.getItemAsync(key)
  }
  return null
}

async function getQueue(): Promise<PendingVote[]> {
  const raw = await getValue(QUEUE_KEY)
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

async function saveQueue(items: PendingVote[]) {
  await setValue(QUEUE_KEY, JSON.stringify(items))
}

export function isLikelyOfflineError(err: any): boolean {
  if (!err) return false
  if (!err.response) return true
  const code = String(err.code || "").toUpperCase()
  if (code === "ERR_NETWORK" || code === "ECONNABORTED") return true
  const msg = String(err.message || "").toLowerCase()
  return msg.includes("network error") || msg.includes("timeout")
}

export async function enqueueOrReplacePendingVote(vote: Omit<PendingVote, "queued_at">) {
  const items = await getQueue()
  const next: PendingVote = { ...vote, queued_at: new Date().toISOString() }
  await upsertLocalVote({
    category_id: vote.category_id,
    troupe_id: vote.troupe_id,
    scores: vote.scores,
  })
  const idx = items.findIndex((x) => Number(x.troupe_id) === Number(vote.troupe_id))
  if (idx >= 0) {
    items[idx] = next
  } else {
    items.push(next)
  }
  await saveQueue(items)
}

export async function getPendingVotesCount() {
  const items = await getQueue()
  return items.length
}

export async function clearPendingVotes() {
  await saveQueue([])
}

export async function flushPendingVotes(): Promise<FlushResult> {
  const queue = await getQueue()
  if (!queue.length) return { sent: 0, discarded: 0, pending: 0, stoppedByOffline: false }

  const remaining: PendingVote[] = []
  let sent = 0
  let discarded = 0
  let stoppedByOffline = false

  for (const item of queue) {
    try {
      await http.post("/judge/votes/submit", {
        troupe_id: item.troupe_id,
        scores: item.scores,
      })
      await upsertLocalVote({
        category_id: item.category_id,
        troupe_id: item.troupe_id,
        scores: item.scores,
      })
      sent++
    } catch (e: any) {
      if (isLikelyOfflineError(e)) {
        stoppedByOffline = true
        remaining.push(item)
        continue
      }

      const status = Number(e?.response?.status || 0)
      if (status === 422 || status === 403 || status === 404) {
        // No es reenviable (cerrada/no asignado/etc). Se descarta para no bloquear cola.
        discarded++
        continue
      }

      // Error desconocido o servidor: se conserva para reintentar luego.
      remaining.push(item)
    }
  }

  await saveQueue(remaining)

  return {
    sent,
    discarded,
    pending: remaining.length,
    stoppedByOffline,
  }
}
