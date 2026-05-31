import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { theme } from "../theme";
import { apiFetch } from "../services/api";
import type { MoodTrendPoint } from "@lifeos/shared";

const MOOD_EMOJIS: Record<number, string> = {
  1: "😞",
  2: "😔",
  3: "😐",
  4: "🙁",
  5: "😶",
  6: "🙂",
  7: "😊",
  8: "😄",
  9: "🥰",
  10: "🤩",
};

const MOOD_LABELS: Record<number, string> = {
  1: "Terrible",
  2: "Very Bad",
  3: "Bad",
  4: "Poor",
  5: "Okay",
  6: "Good",
  7: "Great",
  8: "Wonderful",
  9: "Amazing",
  10: "Perfect",
};

function getMoodColor(value: number): string {
  if (value <= 3) return "#ef4444";
  if (value <= 6) return "#eab308";
  return "#22c55e";
}

function getMoodBgColor(value: number): string {
  if (value <= 3) return "rgba(239,68,68,0.15)";
  if (value <= 6) return "rgba(234,179,8,0.15)";
  return "rgba(34,197,94,0.15)";
}

interface RecentMood {
  date: string;
  mood: number;
  note?: string;
  habitSlug?: string;
}

export default function MoodLogScreen() {
  const [selectedMood, setSelectedMood] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [trends, setTrends] = useState<MoodTrendPoint[]>([]);
  const [recentMoods, setRecentMoods] = useState<RecentMood[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMood, setSavedMood] = useState<number | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setError(null);
      const trendData = await apiFetch<{ trends: MoodTrendPoint[] }>(
        "/api/habits/moods",
      );
      setTrends(trendData.trends);

      // Derive recent moods from trend data (most recent first)
      const recent = trendData.trends
        .sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
        )
        .slice(0, 10)
        .map((t) => ({
          date: t.date,
          mood: t.mood,
        }));
      setRecentMoods(recent);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to load mood data";
      setError(msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    fetchData();
  }, [fetchData]);

  const handleSaveMood = useCallback(async () => {
    if (selectedMood === null) {
      Alert.alert("Select a mood", "Please select your mood level first.");
      return;
    }

    setSaving(true);
    try {
      await apiFetch("/api/moods", {
        method: "POST",
        body: JSON.stringify({
          mood: selectedMood,
          note: note.trim() || undefined,
        }),
      });

      setSavedMood(selectedMood);
      setSelectedMood(null);
      setNote("");

      // Optimistically add to recent
      const entry: RecentMood = {
        date: new Date().toISOString().split("T")[0],
        mood: selectedMood,
        note: note.trim() || undefined,
      };
      setRecentMoods((prev) => [entry, ...prev]);

      Alert.alert("Mood Saved", `Your mood of ${selectedMood}/10 has been logged.`);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to save mood";
      Alert.alert("Error", msg);
    } finally {
      setSaving(false);
    }
  }, [selectedMood, note]);

  const formatTrendDate = (dateStr: string): string => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("default", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  };

  const renderRecentMood = ({ item }: { item: RecentMood }) => (
    <View style={styles.recentRow}>
      <Text style={styles.recentEmoji}>{MOOD_EMOJIS[item.mood] ?? "😶"}</Text>
      <View style={styles.recentInfo}>
        <Text style={styles.recentDate}>{formatTrendDate(item.date)}</Text>
        {item.note ? (
          <Text style={styles.recentNote} numberOfLines={1}>
            {item.note}
          </Text>
        ) : null}
      </View>
      <Text
        style={[styles.recentScore, { color: getMoodColor(item.mood) }]}
      >
        {item.mood}/10
      </Text>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Loading mood data...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error && recentMoods.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContent}>
          <Text style={styles.errorIcon}>!</Text>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable style={styles.retryButton} onPress={fetchData}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={theme.colors.primary}
              colors={[theme.colors.primary]}
            />
          }
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Mood Log</Text>
            <Text style={styles.headerSubtitle}>
              How are you feeling right now?
            </Text>
          </View>

          {/* Mood Picker */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Your Mood</Text>
            <View style={styles.moodGrid}>
              {Array.from({ length: 10 }, (_, i) => i + 1).map((value) => {
                const isSelected = selectedMood === value;
                return (
                  <Pressable
                    key={value}
                    style={[
                      styles.moodButton,
                      isSelected && {
                        backgroundColor: getMoodBgColor(value),
                        borderColor: getMoodColor(value),
                      },
                    ]}
                    onPress={() => setSelectedMood(value)}
                  >
                    <Text style={styles.moodEmoji}>{MOOD_EMOJIS[value]}</Text>
                    <Text
                      style={[
                        styles.moodValue,
                        isSelected && { color: getMoodColor(value) },
                      ]}
                    >
                      {value}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {selectedMood !== null && (
              <View style={styles.selectedMoodInfo}>
                <Text
                  style={[
                    styles.selectedMoodLabel,
                    { color: getMoodColor(selectedMood) },
                  ]}
                >
                  {MOOD_LABELS[selectedMood]}
                </Text>
              </View>
            )}
          </View>

          {/* Note Input */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Note (optional)</Text>
            <TextInput
              style={styles.noteInput}
              value={note}
              onChangeText={setNote}
              placeholder="What's on your mind?"
              placeholderTextColor={theme.colors.textSecondary}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>

          {/* Save Button */}
          <Pressable
            style={[
              styles.saveButton,
              (selectedMood === null || saving) && styles.saveButtonDisabled,
            ]}
            onPress={handleSaveMood}
            disabled={selectedMood === null || saving}
          >
            {saving ? (
              <ActivityIndicator size="small" color={theme.colors.text} />
            ) : (
              <Text style={styles.saveButtonText}>
                {savedMood !== null ? "Log Another Mood" : "Save Mood"}
              </Text>
            )}
          </Pressable>

          {/* Saved confirmation */}
          {savedMood !== null && (
            <View style={styles.savedBanner}>
              <Text style={styles.savedEmoji}>{MOOD_EMOJIS[savedMood]}</Text>
              <Text style={styles.savedText}>
                Logged {savedMood}/10 — {MOOD_LABELS[savedMood]}
              </Text>
            </View>
          )}

          {/* Mood Trend */}
          {trends.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Mood Trend</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.trendContainer}
              >
                {trends.map((point, idx) => (
                  <View key={idx} style={styles.trendPoint}>
                    <View
                      style={[
                        styles.trendBar,
                        {
                          height: Math.max(point.mood * 6, 8),
                          backgroundColor: getMoodColor(point.mood),
                        },
                      ]}
                    />
                    <Text style={styles.trendDate}>
                      {new Date(point.date).getDate()}
                    </Text>
                  </View>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Recent Moods */}
          {recentMoods.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Recent Moods</Text>
              <View style={styles.recentList}>
                {recentMoods.map((item, idx) => (
                  <View key={idx}>{renderRecentMood({ item })}</View>
                ))}
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  flex: {
    flex: 1,
  },
  centerContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: theme.spacing.lg,
  },
  scrollContent: {
    paddingBottom: theme.spacing.xl * 2,
  },
  header: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.lg,
    paddingBottom: theme.spacing.md,
  },
  headerTitle: {
    fontSize: theme.fontSize.xxl,
    fontWeight: "700",
    color: theme.colors.text,
  },
  headerSubtitle: {
    fontSize: theme.fontSize.md,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
  section: {
    marginTop: theme.spacing.lg,
    paddingHorizontal: theme.spacing.lg,
  },
  sectionTitle: {
    fontSize: theme.fontSize.md,
    fontWeight: "600",
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  moodGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm,
    justifyContent: "center",
  },
  moodButton: {
    width: 64,
    height: 80,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.card,
    borderWidth: 2,
    borderColor: theme.colors.border,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  moodEmoji: {
    fontSize: 26,
  },
  moodValue: {
    fontSize: theme.fontSize.sm,
    fontWeight: "600",
    color: theme.colors.textSecondary,
  },
  selectedMoodInfo: {
    alignItems: "center",
    marginTop: theme.spacing.md,
  },
  selectedMoodLabel: {
    fontSize: theme.fontSize.lg,
    fontWeight: "700",
  },
  noteInput: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    color: theme.colors.text,
    fontSize: theme.fontSize.md,
    padding: theme.spacing.md,
    minHeight: 80,
  },
  saveButton: {
    marginHorizontal: theme.spacing.lg,
    marginTop: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  saveButtonDisabled: {
    opacity: 0.4,
  },
  saveButtonText: {
    color: theme.colors.text,
    fontSize: theme.fontSize.md,
    fontWeight: "600",
  },
  savedBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: theme.spacing.sm,
    marginHorizontal: theme.spacing.lg,
    marginTop: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.sm,
    backgroundColor: "rgba(34,197,94,0.1)",
  },
  savedEmoji: {
    fontSize: 20,
  },
  savedText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.success,
    fontWeight: "500",
  },
  trendContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
  },
  trendPoint: {
    alignItems: "center",
    gap: 4,
  },
  trendBar: {
    width: 28,
    borderRadius: 4,
  },
  trendDate: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textSecondary,
  },
  recentList: {
    gap: theme.spacing.sm,
  },
  recentRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.md,
    gap: theme.spacing.md,
  },
  recentEmoji: {
    fontSize: 24,
  },
  recentInfo: {
    flex: 1,
  },
  recentDate: {
    fontSize: theme.fontSize.sm,
    fontWeight: "600",
    color: theme.colors.text,
  },
  recentNote: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  recentScore: {
    fontSize: theme.fontSize.sm,
    fontWeight: "700",
  },
  loadingText: {
    marginTop: theme.spacing.md,
    fontSize: theme.fontSize.md,
    color: theme.colors.textSecondary,
  },
  errorIcon: {
    fontSize: 48,
    fontWeight: "700",
    color: theme.colors.error,
    width: 64,
    height: 64,
    lineHeight: 64,
    textAlign: "center",
    borderRadius: 32,
    backgroundColor: "rgba(239,68,68,0.1)",
    overflow: "hidden",
  },
  errorText: {
    fontSize: theme.fontSize.md,
    color: theme.colors.error,
    marginTop: theme.spacing.md,
    textAlign: "center",
  },
  retryButton: {
    marginTop: theme.spacing.lg,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
    backgroundColor: theme.colors.primary,
  },
  retryButtonText: {
    color: theme.colors.text,
    fontSize: theme.fontSize.md,
    fontWeight: "600",
  },
});
