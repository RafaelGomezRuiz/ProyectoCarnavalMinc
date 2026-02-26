export default {
  expo: {
    name: "Carnaval Judge",
    slug: "carnaval-judge",
    scheme: "carnavaljudge",
    extra: {
      API_URL: process.env.API_URL || "https://api-carnaval-2026.azurewebsites.net/api",
    },
  },
}