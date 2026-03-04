import { http } from "@/src/api/http"
import { useAuth } from "@/src/auth/useAuth"
import { palette, shadowCard } from "@/src/ui/theme"
import { useRouter } from "expo-router"
import { useEffect, useState } from "react"
import { Alert, FlatList, Pressable, RefreshControl, Text, View } from "react-native"
import { PresidentBanner } from "@/components/president-banner"

export default function Home() {
  const router = useRouter()
  const { logout } = useAuth()

  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  async function load() {
    setLoading(true)
    try {
      const { data } = await http.get("/judge/my-categories")
      setItems(data)
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data?.message || "No se pudo cargar")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  async function onLogout() {
    await logout()
    router.replace("/(auth)/login")
  }

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg, padding: 16 }}>
      <View
        style={{
          backgroundColor: palette.primary,
          borderRadius: 18,
          padding: 14,
          marginBottom: 12,
          ...shadowCard,
        }}
      >
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <View>
            <Text style={{ color: "#BFDBFE", fontSize: 11, fontWeight: "800", letterSpacing: 0.8 }}>JURADO</Text>
            <Text style={{ color: "white", fontSize: 20, fontWeight: "800", marginTop: 2 }}>Mis categorías</Text>
          </View>
          <Pressable
            onPress={onLogout}
            style={{ backgroundColor: "rgba(255,255,255,0.12)", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 }}
          >
            <Text style={{ color: "white", fontWeight: "700" }}>Salir</Text>
          </Pressable>
        </View>
        <Text style={{ color: "#DBEAFE", marginTop: 8, fontSize: 13 }}>Seleccione una categoría para evaluar comparsas asignadas.</Text>
      </View>

      <View style={{ marginBottom: 12 }}>
        <PresidentBanner />
      </View>

      <FlatList
        contentContainerStyle={{ paddingBottom: 16 }}
        data={items}
        keyExtractor={(x) => String(x.id)}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push(`/(judge)/category/${item.id}`)}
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
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ fontWeight: "800", color: palette.text, fontSize: 15 }}>{item.name}</Text>
              <View
                style={{
                  borderRadius: 999,
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  backgroundColor: item.is_closed ? "#DCFCE7" : "#FEF3C7",
                }}
              >
                <Text style={{ color: item.is_closed ? palette.success : palette.warning, fontWeight: "700", fontSize: 12 }}>
                  {item.is_closed ? "Cerrada" : "Abierta"}
                </Text>
              </View>
            </View>
            <Text style={{ color: palette.textMuted, marginTop: 6 }}>
              Toque para ver comparsas y registrar puntuaciones.
            </Text>
          </Pressable>
        )}
        ListEmptyComponent={!loading ? <Text style={{ color: palette.textMuted }}>No tienes categorías.</Text> : null}
      />
    </View>
  )
}
