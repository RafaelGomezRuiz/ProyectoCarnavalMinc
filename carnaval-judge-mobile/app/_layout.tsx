import { Stack } from "expo-router"

export default function RootLayout() {
  return (
    <Stack screenOptions={{ headerTitleAlign: "center" }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)/login" options={{ title: "Login" }} />
      <Stack.Screen name="(judge)/home" options={{ title: "Mis categorías" }} />
      <Stack.Screen name="(judge)/category/[categoryId]" options={{ title: "Comparsas" }} />
      <Stack.Screen name="(judge)/vote/[categoryId]/[troupeId]" options={{ title: "Votar" }} />
    </Stack>
  )
}