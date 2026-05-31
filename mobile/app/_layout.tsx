import React, { useEffect, useState } from "react";
import { Stack } from "expo-router";
import { StatusBar, ActivityIndicator, View, Text } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { theme } from "../src/theme";
import { getServerUrl } from "../src/services/client";

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [hasConfig, setHasConfig] = useState(false);

  useEffect(() => {
    checkConfig();
  }, []);

  async function checkConfig() {
    try {
      const url = await getServerUrl();
      setHasConfig(!!url);
    } catch {
      setHasConfig(false);
    } finally {
      setReady(true);
    }
  }

  if (!ready) {
    return (
      <SafeAreaProvider>
        <View style={{ flex: 1, backgroundColor: theme.colors.background, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={{ color: theme.colors.textSecondary, marginTop: 16, fontSize: 14 }}>Initializing...</Text>
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" backgroundColor={theme.colors.background} />
      <Stack screenOptions={{ headerShown: false }}>
        {hasConfig ? (
          <Stack.Screen name="(tabs)" />
        ) : (
          <Stack.Screen name="setup" />
        )}
      </Stack>
    </SafeAreaProvider>
  );
}
