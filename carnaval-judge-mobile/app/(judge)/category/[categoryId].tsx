import { http } from "@/src/api/http"
import { PresidentBanner } from "@/components/president-banner"
import { palette, shadowCard } from "@/src/ui/theme"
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
    <View style={{ flex: 1, backgroundColor: palette.bg, padding: 16, gap: 10 }}>
      <View
        style={{
          backgroundColor: palette.surface,
          borderRadius: 18,
          borderWidth: 1,
          borderColor: palette.border,
          padding: 14,
          ...shadowCard,
        }}
      >
        <Text style={{ color: palette.primary, fontSize: 11, fontWeight: "800", letterSpacing: 0.8 }}>COMPARSAS</Text>
        <Text style={{ color: palette.text, fontSize: 18, fontWeight: "800", marginTop: 2 }}>Lista de evaluación</Text>
        <Text style={{ color: palette.textMuted, marginTop: 4, fontSize: 13 }}>
          Busque por nombre o número de desfile y entre a puntuar.
        </Text>
      </View>

      <PresidentBanner />

      <TextInput
        placeholder="Buscar comparsa o número..."
        value={q}
        onChangeText={setQ}
        placeholderTextColor="#94A3B8"
        style={{
          borderWidth: 1,
          borderColor: palette.border,
          backgroundColor: palette.surface,
          borderRadius: 14,
          padding: 12,
          color: palette.text,
        }}
      />

      <FlatList
        contentContainerStyle={{ paddingBottom: 14 }}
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
                borderColor: palette.border,
                backgroundColor: palette.surface,
                borderRadius: 18,
                padding: 14,
                marginBottom: 10,
                ...shadowCard,
              }}
            >
              <Text style={{ fontWeight: "800", color: palette.text }}>
                #{item.parade_number} - {item.name}
              </Text>
              <View style={{ marginTop: 8, flexDirection: "row", alignItems: "center", gap: 8 }}>
                <View
                  style={{
                    borderRadius: 999,
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    backgroundColor: done ? "#DCFCE7" : "#FEF3C7",
                  }}
                >
                  <Text style={{ color: done ? palette.success : palette.warning, fontWeight: "700", fontSize: 12 }}>
                    {done ? "Evaluada" : "Pendiente"}
                  </Text>
                </View>
              </View>
            </Pressable>
          )
        }}
        ListEmptyComponent={!loading ? <Text style={{ color: palette.textMuted }}>Sin comparsas.</Text> : null}
      />
    </View>
  )
}
