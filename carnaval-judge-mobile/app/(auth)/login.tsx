import { useAuth } from "@/src/auth/useAuth"
import { palette, shadowCard } from "@/src/ui/theme"
import { useRouter } from "expo-router"
import { useState } from "react"
import { Alert, Pressable, Text, TextInput, View } from "react-native"

const LOGIN_TIMEOUT_MS = 15000

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return Promise.race<T>([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error("Tiempo de espera agotado al conectar con el servidor.")), timeoutMs)
    ),
  ])
}

export default function Login() {
  const router = useRouter()
  const { login } = useAuth()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)

  async function onLogin() {
    setBusy(true)
    try {
      await withTimeout(login(email.trim(), password), LOGIN_TIMEOUT_MS)
      router.replace("/(judge)/home")
    } catch (e: any) {
      Alert.alert("Login", e?.response?.data?.message || e?.response?.data?.error || e?.message || "Error")
    } finally {
      setBusy(false)
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg, justifyContent: "center", padding: 18 }}>
      <View
        style={{
          position: "absolute",
          top: 70,
          right: -30,
          width: 160,
          height: 160,
          borderRadius: 999,
          backgroundColor: "#DBEAFE",
        }}
      />
      <View
        style={{
          position: "absolute",
          bottom: 90,
          left: -40,
          width: 190,
          height: 190,
          borderRadius: 999,
          backgroundColor: "#FEF3C7",
        }}
      />

      <View
        style={{
          backgroundColor: palette.surface,
          borderRadius: 22,
          borderWidth: 1,
          borderColor: palette.border,
          padding: 18,
          gap: 12,
          ...shadowCard,
        }}
      >
        <View
          style={{
            backgroundColor: palette.primary,
            borderRadius: 16,
            padding: 15,
          }}
        >
          <Text style={{ color: "#DBEAFE", fontSize: 11, fontWeight: "800", letterSpacing: 1 }}>
            PLATAFORMA INSTITUCIONAL
          </Text>
          <Text style={{ color: "white", fontSize: 22, fontWeight: "800", marginTop: 4 }}>Carnaval 2026</Text>
          <Text style={{ color: "#CBD5E1", marginTop: 2 }}>Acceso para jurados autorizados</Text>
          <View style={{ marginTop: 10, flexDirection: "row", gap: 8 }}>
            <View style={{ backgroundColor: "rgba(255,255,255,0.14)", borderRadius: 10, paddingHorizontal: 8, paddingVertical: 5 }}>
              <Text style={{ color: "white", fontSize: 11, fontWeight: "700" }}>Ministerio de Cultura</Text>
            </View>
            <View style={{ backgroundColor: "rgba(255,255,255,0.14)", borderRadius: 10, paddingHorizontal: 8, paddingVertical: 5 }}>
              <Text style={{ color: "white", fontSize: 11, fontWeight: "700" }}>Panel Jurado</Text>
            </View>
          </View>
        </View>

        <Text style={{ color: palette.textMuted, fontSize: 13 }}>
          Ingrese sus credenciales para registrar evaluaciones de comparsas.
        </Text>

        <TextInput
          placeholder="Correo electrónico"
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
          placeholderTextColor="#94A3B8"
          style={{
            borderWidth: 1,
            borderColor: palette.border,
            backgroundColor: palette.surfaceSoft,
            borderRadius: 14,
            padding: 13,
            color: palette.text,
          }}
        />
        <View
          style={{
            borderWidth: 1,
            borderColor: palette.border,
            backgroundColor: palette.surfaceSoft,
            borderRadius: 14,
            paddingHorizontal: 13,
            flexDirection: "row",
            alignItems: "center",
          }}
        >
          <TextInput
            placeholder="Contraseña"
            secureTextEntry={!showPassword}
            value={password}
            onChangeText={setPassword}
            placeholderTextColor="#94A3B8"
            style={{
              flex: 1,
              paddingVertical: 13,
              color: palette.text,
            }}
          />
          <Pressable onPress={() => setShowPassword((v) => !v)} hitSlop={8}>
            <Text style={{ color: palette.primary, fontWeight: "700" }}>
              {showPassword ? "Ocultar" : "Mostrar"}
            </Text>
          </Pressable>
        </View>

        <Pressable
          onPress={onLogin}
          disabled={busy}
          style={{
            backgroundColor: palette.primary,
            paddingVertical: 13,
            borderRadius: 14,
            alignItems: "center",
            opacity: busy ? 0.7 : 1,
          }}
        >
          <Text style={{ color: "white", fontWeight: "700", fontSize: 15 }}>{busy ? "Entrando..." : "Entrar"}</Text>
        </Pressable>
      </View>
    </View>
  )
}
