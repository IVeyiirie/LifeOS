import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { theme } from "../theme";
import { listHabits, logHabit } from "../services/api";
import HabitCheckbox from "../components/HabitCheckbox";
import type { Habit } from "@lifeos/shared";

function formatDate(date: Date): string {
  const day = date.getDate();
  const month = date.toLocaleString("default", { month: "long" });
  const year = date.getFullYear();
  const suffix =
    day % 10 === 1 && day !== 11
      ? "st"
      : day % 10 === 2 && day !== 12
        ? "nd"
        : day % 10 === 3 && day !== 13
          ? "rd"
          : "th";
  return `${month} ${day}${suffix}, ${year}`;
}

export default function HabitsScreen() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [completedToday, setCompletedToday] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedSlug, setExpandedSlug] = useState<string | null>(null);
  const [togglingSlugs, setTogglingSlugs] = useState<Set<string>>(new Set());

  const fetchHabits = useCallback(async () => {
    try {
      setError(null);
      const data = await listHabits();
      setHabits(data.habits);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to load habits";
      setError(msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchHabits();
  }, [fetchHabits]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    fetchHabits();
  }, [fetchHabits]);

  const handleToggle = useCallback(
    async (slug: string) => {
      if (togglingSlugs.has(slug)) return;

      setTogglingSlugs((prev) => new Set(prev).add(slug));
      setCompletedToday((prev) => {
        const next = new Set(prev);
        if (next.has(slug)) {
          next.delete(slug);
        } else {
          next.add(slug);
        }
        return next;
      });

      try {
        await logHabit(slug);
      } catch (err: unknown) {
        // Revert on failure
        setCompletedToday((prev) => {
          const next = new Set(prev);
          if (next.has(slug)) {
            next.delete(slug);
          } else {
            next.add(slug);
          }
          return next;
        });
        const msg =
          err instanceof Error ? err.message : "Failed to log habit";
        Alert.alert("Error", msg);
      } finally {
        setTogglingSlugs((prev) => {
          const next = new Set(prev);
          next.delete(slug);
          return next;
        });
      }
    },
    [togglingSlugs],
  );

  const handlePressHabit = useCallback((slug: string) => {
    setExpandedSlug((prev) => (prev === slug ? null : slug));
  }, []);

  const renderHabit = useCallback(
    ({ item }: { item: Habit }) => {
      const isChecked = completedToday.has(item.slug);
      const isExpanded = expandedSlug === item.slug;
      const isToggling = togglingSlugs.has(item.slug);
      const streak = item.streak?.current ?? 0;

      return (
        <Pressable
          style={styles.habitRow}
          onPress={() => handlePressHabit(item.slug)}
        >
          <View style={styles.habitRowTop}>
            <HabitCheckbox
              checked={isChecked}
              onToggle={() => handleToggle(item.slug)}
              streak={streak}
              disabled={isToggling}
            />
            <View style={styles.habitInfo}>
              <Text style={styles.habitTitle}>{item.title}</Text>
              {item.description ? (
                <Text style={styles.habitDescription} numberOfLines={1}>
                  {item.description}
                </Text>
              ) : null}
            </View>
            {isToggling && (
              <ActivityIndicator
                size="small"
                color={theme.colors.primary}
                style={styles.toggleSpinner}
              />
            )}
          </View>
          {isExpanded && item.streak && (
            <View style={styles.streakDetails}>
              <View style={styles.streakItem}>
                <Text style={styles.streakLabel}>Current</Text>
                <Text style={styles.streakValue}>
                  {item.streak.current} days
                </Text>
              </View>
              <View style={styles.streakDivider} />
              <View style={styles.streakItem}>
                <Text style={styles.streakLabel}>Longest</Text>
                <Text style={styles.streakValue}>
                  {item.streak.longest} days
                </Text>
              </View>
              <View style={styles.streakDivider} />
              <View style={styles.streakItem}>
                <Text style={styles.streakLabel}>Total</Text>
                <Text style={styles.streakValue}>
                  {item.streak.total} days
                </Text>
              </View>
            </View>
          )}
        </Pressable>
      );
    },
    [completedToday, expandedSlug, togglingSlugs, handleToggle, handlePressHabit],
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Loading habits...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContent}>
          <Text style={styles.errorIcon}>!</Text>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable style={styles.retryButton} onPress={fetchHabits}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Habits</Text>
        <Text style={styles.headerDate}>{formatDate(new Date())}</Text>
      </View>
      {habits.length === 0 ? (
        <View style={styles.centerContent}>
          <Text style={styles.emptyTitle}>No habits yet</Text>
          <Text style={styles.emptySubtitle}>
            Add your first habit to start tracking
          </Text>
        </View>
      ) : (
        <FlatList
          data={habits}
          keyExtractor={(item) => item.slug}
          renderItem={renderHabit}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={theme.colors.primary}
              colors={[theme.colors.primary]}
            />
          }
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  centerContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: theme.spacing.lg,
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
  headerDate: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
  },
  list: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.xl,
  },
  habitRow: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  habitRowTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.md,
  },
  habitInfo: {
    flex: 1,
  },
  habitTitle: {
    fontSize: theme.fontSize.md,
    fontWeight: "600",
    color: theme.colors.text,
  },
  habitDescription: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  toggleSpinner: {
    marginLeft: theme.spacing.sm,
  },
  streakDetails: {
    flexDirection: "row",
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    alignItems: "center",
    justifyContent: "space-around",
  },
  streakItem: {
    alignItems: "center",
  },
  streakLabel: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textSecondary,
    marginBottom: 2,
  },
  streakValue: {
    fontSize: theme.fontSize.sm,
    fontWeight: "600",
    color: theme.colors.text,
  },
  streakDivider: {
    width: 1,
    height: 32,
    backgroundColor: theme.colors.border,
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
  emptyTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: "600",
    color: theme.colors.text,
  },
  emptySubtitle: {
    fontSize: theme.fontSize.md,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.sm,
    textAlign: "center",
  },
});
