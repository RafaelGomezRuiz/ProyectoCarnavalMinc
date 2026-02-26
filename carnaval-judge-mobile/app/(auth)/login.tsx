import { useAuth } from "@/src/auth/useAuth"
import { useRouter } from "expo-router"
import { useState } from "react"
import { Alert, Pressable, Text, TextInput, View } from "react-native"

export default function Login() {
  const router = useRouter()
  const { login } = useAuth()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [busy, setBusy] = useState(false)

  async function onLogin() {
    setBusy(true)
    try {
      await login(email.trim(), password)
      router.replace("/(judge)/home")
    } catch (e: any) {
      Alert.alert("Login", e?.response?.data?.message || e?.message || "Error")
    } finally {
      setBusy(false)
    }
  }

  return (
    <View style={{ flex: 1, padding: 16, gap: 12, justifyContent: "center" }}>
      <Text style={{ fontSize: 22, fontWeight: "700" }}>Carnaval 2026</Text>
      <Text style={{ color: "#666" }}>Acceso jurado</Text>

      <TextInput
        placeholder="Email"
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
        style={{ borderWidth: 1, borderColor: "#ddd", borderRadius: 12, padding: 12 }}
      />
      <TextInput
        placeholder="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        style={{ borderWidth: 1, borderColor: "#ddd", borderRadius: 12, padding: 12 }}
      />

      <Pressable
        onPress={onLogin}
        disabled={busy}
        style={{ backgroundColor: "#111", padding: 12, borderRadius: 12, alignItems: "center" }}
      >
        <Text style={{ color: "white", fontWeight: "600" }}>{busy ? "Entrando..." : "Entrar"}</Text>
      </Pressable>
    </View>
  )
}