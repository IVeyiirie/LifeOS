export default {
  expo: {
    name: "Life OS",
    slug: "life-os",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/icon.png",
    userInterfaceStyle: "dark",
    splash: {
      backgroundColor: "#0a0a0a",
    },
    assetBundlePatterns: ["**/*"],
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.lifeos.mobile",
    },
    android: {
      adaptiveIcon: {
        backgroundColor: "#0a0a0a",
      },
      package: "com.lifeos.mobile",
    },
    plugins: ["expo-secure-store"],
    extra: {
      eas: {
        projectId: "52047f13-882f-4208-ada9-8ca91322a301",
      },
    },
  },
};
