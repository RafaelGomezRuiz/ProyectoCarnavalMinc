import { http } from "@/src/api/http"
import { useAuth } from "@/src/auth/useAuth"
import { useRouter } from "expo-router"
import { useEffect, useState } from "react"
import { Alert, FlatList, Pressable, RefreshControl, Text, View } from "react-native"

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

  return (
    <View style={{ flex: 1, padding: 16 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 12 }}>
        <Text style={{ fontSize: 18, fontWeight: "700" }}>Mis categorías</Text>
        <Pressable onPress={logout}>
          <Text style={{ color: "#b00", fontWeight: "600" }}>Salir</Text>
        </Pressable>
      </View>

      <FlatList
        data={items}
        keyExtractor={(x) => String(x.id)}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push(`/(judge)/category/${item.id}`)}
            style={{ borderWidth: 1, borderColor: "#eee", borderRadius: 16, padding: 14, marginBottom: 10 }}
          >
            <Text style={{ fontWeight: "700" }}>{item.name}</Text>
            <Text style={{ color: "#666", marginTop: 4 }}>
              Estado: {item.is_closed ? "Cerrada" : "Abierta"}
            </Text>
          </Pressable>
        )}
        ListEmptyComponent={!loading ? <Text style={{ color: "#666" }}>No tienes categorías.</Text> : null}
      />
    </View>
  )
}