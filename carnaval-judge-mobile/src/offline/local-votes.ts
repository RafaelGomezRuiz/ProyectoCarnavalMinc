import * as SecureStore from "expo-secure-store"
import { Platform } from "react-native"

const LOCAL_VOTES_KEY = "offline_local_votes_v1"

export type LocalVoteRecord = {
  troupe_id: number
  category_id: number
  scores: Record<number, number>
  total_score: number
  updated_at: string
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
  }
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

async function getLocalVotes(): Promise<LocalVoteRecord[]> {
  const raw = await getValue(LOCAL_VOTES_KEY)
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

async function saveLocalVotes(items: LocalVoteRecord[]) {
  await setValue(LOCAL_VOTES_KEY, JSON.stringify(items))
}

export async function upsertLocalVote(record: Omit<LocalVoteRecord, "total_score" | "updated_at">) {
  const items = await getLocalVotes()
  const next: LocalVoteRecord = {
    ...record,
    total_score: Object.values(record.scores || {}).reduce((acc, v) => acc + Number(v || 0), 0),
    updated_at: new Date().toISOString(),
  }
  const idx = items.findIndex((x) => Number(x.troupe_id) === Number(record.troupe_id))
  if (idx >= 0) {
    items[idx] = next
  } else {
    items.push(next)
  }
  await saveLocalVotes(items)
}

export async function getLocalVote(categoryId: number, troupeId: number): Promise<LocalVoteRecord | null> {
  const items = await getLocalVotes()
  return (
    items.find(
      (x) => Number(x.category_id) === Number(categoryId) && Number(x.troupe_id) === Number(troupeId)
    ) || null
  )
}

export async function getLocalHistoryByCategory(categoryId: number): Promise<LocalVoteRecord[]> {
  const items = await getLocalVotes()
  return items.filter((x) => Number(x.category_id) === Number(categoryId))
}
