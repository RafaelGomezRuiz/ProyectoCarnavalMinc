import { http } from "@/src/api/http"
import { useLocalSearchParams, useRouter } from "expo-router"
import { useEffect, useMemo, useState } from "react"
import { Alert, FlatList, Pressable, RefreshControl, Text, TextInput, View } from "react-native"

export default function CategoryTroupes() {
  const router = useRouter()
  const { categoryId } = useLocalSearchParams<{ categoryId: string }>()
  const catId = Number(categoryId)

  const [items, setItems] = useState<any[]>([])
  const [voted, setVoted] = useState<Set<number>>(new Set())
  const [loading, setLoading] = useState(false)
  const [q, setQ] = useState("")

  async function load() {
    setLoading(true)
    try {
      const [tr, hist] = await Promise.all([
        http.get(`/judge/categories/${catId}/troupes`),
        http.get(`/judge/categories/${catId}/history`),
      ])
      setItems(tr.data)
      setVoted(new Set((hist.data?.voted_troupe_ids || []).map((x: any) => Number(x))))
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data?.message || "No se pudo cargar")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [catId])

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return items
    return items.filter((t) => t.name.toLowerCase().includes(s) || String(t.parade_number).includes(s))
  }, [items, q])

  return (
    <View style={{ flex: 1, padding: 16, gap: 10 }}>
      <TextInput
        placeholder="Buscar comparsa o número..."
        value={q}
        onChangeText={setQ}
        style={{ borderWidth: 1, borderColor: "#ddd", borderRadius: 12, padding: 12 }}
      />

      <FlatList
        data={filtered}
        keyExtractor={(x) => String(x.id)}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
        renderItem={({ item }) => {
          const done = voted.has(item.id)
          return (
            <Pressable
              onPress={() => router.push(`/(judge)/vote/${catId}/${item.id}`)}
              style={{
                borderWidth: 1,
                borderColor: "#eee",
                borderRadius: 16,
                padding: 14,
                marginBottom: 10,
              }}
            >
              <Text style={{ fontWeight: "700" }}>
                #{item.parade_number} - {item.name}
              </Text>
              <Text style={{ color: done ? "#0a7" : "#b70", marginTop: 4 }}>
                {done ? "Evaluada" : "Pendiente"}
              </Text>
            </Pressable>
          )
        }}
        ListEmptyComponent={!loading ? <Text style={{ color: "#666" }}>Sin comparsas.</Text> : null}
      />
    </View>
  )
}