export default {
  expo: {
    name: "Carnaval Judge",
    slug: "carnaval-judge",
    scheme: "carnavaljudge",
    extra: {
      API_URL:
        process.env.API_URL ||
        (process.env.NODE_ENV === "development"
          ? "http://127.0.0.1:8001/api"
          : "https://api-carnaval-2026.azurewebsites.net/api"),
    },
  },
}
