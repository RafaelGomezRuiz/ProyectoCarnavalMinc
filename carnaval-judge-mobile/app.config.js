export default {
  expo: {
    name: "Carnaval Judge",
    slug: "carnaval-judge",
    version: "1.0.0",
    scheme: "carnavaljudge",
    orientation: "portrait",
    android: {
      package: "com.cultura.carnavaljudge",
    },
    plugins: ["expo-router", "expo-notifications", "expo-sharing"],
    extra: {
      API_URL: process.env.API_URL || "https://api-carnaval-2026.azurewebsites.net/api",
      eas: {
        projectId: "7dde1e4b-7844-41c5-a4bf-8b67cf9eb1c1",
      },
    },
  },
}
