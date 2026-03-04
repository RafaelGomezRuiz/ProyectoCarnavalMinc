import { http } from "@/src/api/http"
import { PresidentBanner } from "@/components/president-banner"
import { palette, shadowCard } from "@/src/ui/theme"
import Slider from "@react-native-community/slider"
import { useLocalSearchParams, useRouter } from "expo-router"
import { useEffect, useMemo, useState } from "react"
import { Alert, FlatList, Pressable, Text, View } from "react-native"

export default function VotePage() {
  const router = useRouter()
  const { categoryId, troupeId } = useLocalSearchParams<{ categoryId: string; troupeId: string }>()
  const catId = Number(categoryId)
  const trId = Number(troupeId)

  const [criteria, setCriteria] = useState<{ id: number; name: string }[]>([])
  const [scores, setScores] = useState<Record<number, number>>({})
  const [busy, setBusy] = useState(false)

  async function load() {
    try {
      const { data } = await http.get("/judge/criteria", { params: { category_id: catId } })
      setCriteria(data)
      setScores((prev) => {
        const next = { ...prev }
        data.forEach((c: any) => {
          if (!next[c.id]) next[c.id] = 1
        })
        return next
      })
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data?.message || "No se pudo cargar criterios")
    }
  }

  useEffect(() => { load() }, [])

  const total = useMemo(() => criteria.reduce((acc, c) => acc + (scores[c.id] || 0), 0), [criteria, scores])

  function validate(): string {
    if (criteria.length === 0) return "No hay criterios."
    for (const c of criteria) {
      const v = scores[c.id]
      if (v == null || v < 1 || v > 10) return `Puntuación inválida en ${c.name}`
    }
    return ""
  }

  async function submit() {
    const msg = validate()
    if (msg) return Alert.alert("Validación", msg)

    setBusy(true)
    try {
      const payloadScores: Record<number, number> = {}
      criteria.forEach((c) => (payloadScores[c.id] = Number(scores[c.id])))

      await http.post("/judge/votes/submit", {
        troupe_id: trId,
        scores: payloadScores,
      })

      Alert.alert("OK", "Evaluación enviada")
      router.replace(`/(judge)/category/${catId}`)
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data?.message || "No se pudo enviar")
    } finally {
      setBusy(false)
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg, padding: 16, gap: 10 }}>
      <View
        style={{
          backgroundColor: palette.primary,
          borderRadius: 18,
          padding: 14,
          ...shadowCard,
        }}
      >
        <Text style={{ color: "#BFDBFE", fontSize: 11, fontWeight: "800", letterSpacing: 0.8 }}>EVALUACIÓN</Text>
        <Text style={{ color: "white", fontSize: 18, fontWeight: "800", marginTop: 2 }}>Registro de puntajes</Text>
        <Text style={{ color: "#DBEAFE", marginTop: 6 }}>Total parcial: {total}</Text>
      </View>

      <PresidentBanner />

      <FlatList
        contentContainerStyle={{ paddingBottom: 8 }}
        data={criteria}
        keyExtractor={(x) => String(x.id)}
        renderItem={({ item }) => (
          <View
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
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ fontWeight: "800", color: palette.text, flex: 1, paddingRight: 10 }}>{item.name}</Text>
              <Text style={{ color: palette.textMuted, fontWeight: "700" }}>{scores[item.id] || 1}/10</Text>
            </View>

            <Slider
              style={{ marginTop: 10 }}
              minimumValue={1}
              maximumValue={10}
              step={1}
              value={scores[item.id] || 1}
              onValueChange={(v) => setScores((s) => ({ ...s, [item.id]: v }))}
              minimumTrackTintColor={palette.primary}
              maximumTrackTintColor="#CBD5E1"
            />

            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
              {Array.from({ length: 10 }).map((_, i) => {
                const n = i + 1
                const active = (scores[item.id] || 1) === n
                return (
                  <Pressable
                    key={n}
                    onPress={() => setScores((s) => ({ ...s, [item.id]: n }))}
                    style={{
                      paddingVertical: 6,
                      paddingHorizontal: 10,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: active ? palette.primary : palette.border,
                      backgroundColor: active ? palette.primary : palette.surfaceSoft,
                    }}
                  >
                    <Text style={{ color: active ? "white" : palette.text, fontWeight: "700" }}>{n}</Text>
                  </Pressable>
                )
              })}
            </View>
          </View>
        )}
      />

      <Pressable
        disabled={busy}
        onPress={submit}
        style={{
          backgroundColor: palette.primary,
          padding: 14,
          borderRadius: 16,
          alignItems: "center",
          opacity: busy ? 0.7 : 1,
          ...shadowCard,
        }}
      >
        <Text style={{ color: "white", fontWeight: "700" }}>{busy ? "Enviando..." : "Enviar evaluación"}</Text>
      </Pressable>
    </View>
  )
}
