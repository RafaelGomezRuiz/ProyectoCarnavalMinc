import { useAuth } from "@/src/auth/useAuth"
import { Redirect } from "expo-router"
import { ActivityIndicator, View } from "react-native"

export default function Index() {
  const { loading, isAuthed } = useAuth()

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator />
      </View>
    )
  }

  return isAuthed ? <Redirect href="/(judge)/home" /> : <Redirect href="/(auth)/login" />
}