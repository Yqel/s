const googleMapsApiKey =
  process.env.GOOGLE_MAPS_API_KEY ||
  process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ||
  "";

module.exports = {
  expo: {
    name: "SMT Logística",
    slug: "smt-logistics-app",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/icon.png",
    userInterfaceStyle: "automatic",
    splash: {
      image: "./assets/splash.png",
      resizeMode: "contain",
      backgroundColor: "#1E1E1E",
    },
    assetBundlePatterns: ["**/*"],
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.smt.logistics",
      config: {
        googleMapsApiKey,
      },
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: "#1E1E1E",
      },
      package: "com.smt.logistics",
      permissions: [
        "ACCESS_FINE_LOCATION",
        "ACCESS_COARSE_LOCATION",
      ],
      config: {
        googleMaps: {
          apiKey: googleMapsApiKey,
        },
      },
    },
    plugins: [
      "expo-font",
      "expo-secure-store",
      "expo-notifications",
      [
        "expo-location",
        {
          locationWhenInUsePermission:
            "SMT necesita tu ubicacion para registrar el avance del viaje mientras usas el mapa.",
        },
      ],
    ],
    extra: {
      eas: {
        projectId: "0e9a4769-f658-41b1-8a7e-07ccf70e12f9",
      },
    },
  },
};
