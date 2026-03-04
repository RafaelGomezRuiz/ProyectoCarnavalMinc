import { http } from "@/src/api/http"
import { palette, shadowCard } from "@/src/ui/theme"
import { useEffect, useState } from "react"
import { ActivityIndicator, Text, View } from "react-native"

type President = {
  id: number
  name: string
  email: string
  role: "judge"
  is_president: boolean
}

export function PresidentBanner() {
  const [president, setPresident] = useState<President | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const { data } = await http.get("/president")
        if (active) setPresident(data?.president ?? null)
      } catch {
        if (active) setPresident(null)
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  return (
    <View
      style={{
        backgroundColor: palette.accentSoft,
        borderColor: "#FCD34D",
        borderWidth: 1,
        borderRadius: 16,
        padding: 12,
        ...shadowCard,
      }}
    >
      <Text style={{ color: "#92400E", fontSize: 11, fontWeight: "800", letterSpacing: 0.8 }}>
        PRESIDENCIA DEL JURADO
      </Text>
      {loading ? (
        <View style={{ marginTop: 6, flexDirection: "row", alignItems: "center", gap: 8 }}>
          <ActivityIndicator size="small" color={palette.accent} />
          <Text style={{ color: "#78350F" }}>Consultando presidente...</Text>
        </View>
      ) : president ? (
        <>
          <Text style={{ marginTop: 6, color: "#451A03", fontSize: 15, fontWeight: "700" }}>{president.name}</Text>
          <Text style={{ marginTop: 2, color: "#78350F", fontSize: 12 }}>{president.email}</Text>
        </>
      ) : (
        <Text style={{ marginTop: 6, color: "#78350F", fontSize: 13 }}>Sin presidente asignado por el momento.</Text>
      )}
    </View>
  )
}
