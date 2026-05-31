import React, { useEffect, useState } from "react";
import { View, Text, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { theme } from "../theme";
import { getServerUrl, getApiKey } from "../services/api";

export default function AuthLoadingScreen({
  onComplete,
  onNeedsConfig,
}: {
  onComplete: () => void;
  onNeedsConfig: () => void;
}) {
  const [statusText, setStatusText] = useState("Initializing...");

  useEffect(() => {
    let cancelled = false;

    const checkConfig = async () => {
      try {
        setStatusText("Checking configuration...");
        const url = await getServerUrl();
        const key = await getApiKey();

        if (cancelled) return;

        if (url && key) {
          // Both exist — proceed to main app
          setStatusText("Starting Life OS...");
          // Small delay so the branded splash isn't a flash
          setTimeout(() => {
            if (!cancelled) onComplete();
          }, 600);
        } else {
          // Missing config — show server setup
          setStatusText("First-time setup...");
          setTimeout(() => {
            if (!cancelled) onNeedsConfig();
          }, 400);
        }
      } catch {
        if (!cancelled) {
          setStatusText("First-time setup...");
          setTimeout(() => {
            if (!cancelled) onNeedsConfig();
          }, 400);
        }
      }
    };

    checkConfig();

    return () => {
      cancelled = true;
    };
  }, [onComplete, onNeedsConfig]);

  return (
    <SafeAreaView
      style={{
        flex: 1,
        backgroundColor: theme.colors.background,
        justifyContent: "center",
        alignItems: "center",
        paddingHorizontal: theme.spacing.lg,
      }}
    >
      <View style={{ alignItems: "center" }}>
        {/* Brand */}
        <Text
          style={{
            color: theme.colors.text,
            fontSize: theme.fontSize.xxl,
            fontWeight: "700",
            marginBottom: theme.spacing.xs,
          }}
        >
          Life OS
        </Text>
        <Text
          style={{
            color: theme.colors.textSecondary,
            fontSize: theme.fontSize.sm,
            marginBottom: theme.spacing.xl,
          }}
        >
          {statusText}
        </Text>

        {/* Spinner */}
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    </SafeAreaView>
  );
}
