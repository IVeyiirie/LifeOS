import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { theme } from "../theme";
import { setServerUrl, setApiKey } from "../services/api";

export default function ServerConfigScreen({
  onComplete,
}: {
  onComplete: () => void;
}) {
  const [serverUrl, setServerUrlState] = useState("http://localhost:3000");
  const [apiKey, setApiKeyState] = useState("");
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(
    null
  );

  const handleTestConnection = async () => {
    setTesting(true);
    setStatus(null);

    try {
      const res = await fetch(`${serverUrl}/api/health`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      });

      if (res.ok) {
        setStatus({ ok: true, msg: "Connection successful!" });
      } else {
        const body = await res.text();
        setStatus({
          ok: false,
          msg: `Server responded with status ${res.status}${body ? `: ${body}` : ""}`,
        });
      }
    } catch (err: any) {
      setStatus({
        ok: false,
        msg: `Connection failed: ${err.message ?? "Unknown error"}`,
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await setServerUrl(serverUrl.trim());
      await setApiKey(apiKey.trim());
      onComplete();
    } catch (err: any) {
      setStatus({
        ok: false,
        msg: `Failed to save: ${err.message ?? "Unknown error"}`,
      });
    } finally {
      setSaving(false);
    }
  };

  const isUrlValid = serverUrl.trim().length > 0;
  const isKeyValid = apiKey.trim().length > 0;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            paddingHorizontal: theme.spacing.lg,
          }}
        >
          {/* Header */}
          <View style={{ marginBottom: theme.spacing.xl }}>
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
                fontSize: theme.fontSize.md,
              }}
            >
              Connect to your server
            </Text>
          </View>

          {/* Server URL */}
          <Text
            style={{
              color: theme.colors.textSecondary,
              fontSize: theme.fontSize.sm,
              marginBottom: theme.spacing.xs,
            }}
          >
            Server URL
          </Text>
          <TextInput
            value={serverUrl}
            onChangeText={(text) => {
              setServerUrlState(text);
              setStatus(null);
            }}
            placeholder="http://localhost:3000"
            placeholderTextColor={theme.colors.textSecondary}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            style={{
              backgroundColor: theme.colors.card,
              borderWidth: 1,
              borderColor: theme.colors.border,
              borderRadius: theme.borderRadius.md,
              paddingHorizontal: theme.spacing.md,
              paddingVertical: theme.spacing.sm + 4,
              color: theme.colors.text,
              fontSize: theme.fontSize.md,
              marginBottom: theme.spacing.md,
            }}
          />

          {/* API Key */}
          <Text
            style={{
              color: theme.colors.textSecondary,
              fontSize: theme.fontSize.sm,
              marginBottom: theme.spacing.xs,
            }}
          >
            API Key
          </Text>
          <TextInput
            value={apiKey}
            onChangeText={(text) => {
              setApiKeyState(text);
              setStatus(null);
            }}
            placeholder="sk-... or your app key"
            placeholderTextColor={theme.colors.textSecondary}
            autoCapitalize="none"
            autoCorrect={false}
            secureTextEntry
            style={{
              backgroundColor: theme.colors.card,
              borderWidth: 1,
              borderColor: theme.colors.border,
              borderRadius: theme.borderRadius.md,
              paddingHorizontal: theme.spacing.md,
              paddingVertical: theme.spacing.sm + 4,
              color: theme.colors.text,
              fontSize: theme.fontSize.md,
              marginBottom: theme.spacing.lg,
            }}
          />

          {/* Status feedback */}
          {status && (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingVertical: theme.spacing.sm,
                paddingHorizontal: theme.spacing.md,
                borderRadius: theme.borderRadius.sm,
                backgroundColor: status.ok
                  ? "rgba(34,197,94,0.1)"
                  : "rgba(239,68,68,0.1)",
                marginBottom: theme.spacing.md,
              }}
            >
              <Text
                style={{
                  color: status.ok ? theme.colors.success : theme.colors.error,
                  fontSize: theme.fontSize.sm,
                  flex: 1,
                }}
              >
                {status.msg}
              </Text>
            </View>
          )}

          {/* Test Connection */}
          <TouchableOpacity
            onPress={handleTestConnection}
            disabled={!isUrlValid || testing}
            activeOpacity={0.7}
            style={{
              backgroundColor: theme.colors.muted,
              borderWidth: 1,
              borderColor: theme.colors.border,
              borderRadius: theme.borderRadius.md,
              paddingVertical: theme.spacing.sm + 4,
              alignItems: "center",
              marginBottom: theme.spacing.sm,
              opacity: !isUrlValid || testing ? 0.5 : 1,
            }}
          >
            {testing ? (
              <ActivityIndicator size="small" color={theme.colors.text} />
            ) : (
              <Text
                style={{
                  color: theme.colors.text,
                  fontSize: theme.fontSize.md,
                  fontWeight: "600",
                }}
              >
                Test Connection
              </Text>
            )}
          </TouchableOpacity>

          {/* Save & Continue */}
          <TouchableOpacity
            onPress={handleSave}
            disabled={!isUrlValid || saving}
            activeOpacity={0.7}
            style={{
              backgroundColor: theme.colors.primary,
              borderRadius: theme.borderRadius.md,
              paddingVertical: theme.spacing.sm + 4,
              alignItems: "center",
              opacity: !isUrlValid || saving ? 0.5 : 1,
            }}
          >
            {saving ? (
              <ActivityIndicator size="small" color={theme.colors.text} />
            ) : (
              <Text
                style={{
                  color: theme.colors.text,
                  fontSize: theme.fontSize.md,
                  fontWeight: "600",
                }}
              >
                Save & Continue
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
