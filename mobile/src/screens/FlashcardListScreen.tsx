import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  BrainCircuit,
  ChevronDown,
  ChevronRight,
  Play,
  Search,
} from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { theme } from "../theme";
import { getDueCards } from "../services/api/flashcards";
import type { Flashcard } from "@lifeos/shared";

type DeckGroup = {
  name: string;
  cards: Flashcard[];
  dueCount: number;
};

export default function FlashcardListScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [expandedDecks, setExpandedDecks] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");

  // Fetch cards
  const fetchCards = useCallback(async () => {
    setError("");
    try {
      const result = await getDueCards();
      setCards(result.cards || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load cards");
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    await fetchCards();
    setLoading(false);
  }, [fetchCards]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await fetchCards();
    setRefreshing(false);
  }, [fetchCards]);

  useEffect(() => {
    load();
  }, [load]);

  // Group cards by deck
  const deckGroups: DeckGroup[] = useMemo(() => {
    const groups = new Map<string, Flashcard[]>();
    let filtered = cards;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      filtered = cards.filter(
        (c) =>
          c.deck.toLowerCase().includes(q) ||
          c.front.toLowerCase().includes(q),
      );
    }

    for (const card of filtered) {
      const existing = groups.get(card.deck) || [];
      existing.push(card);
      groups.set(card.deck, existing);
    }

    return Array.from(groups.entries())
      .map(([name, deckCards]) => ({
        name,
        cards: deckCards,
        dueCount: deckCards.filter((c) => new Date(c.due) <= new Date()).length,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [cards, searchQuery]);

  // Toggle deck expansion
  const toggleDeck = useCallback((deckName: string) => {
    setExpandedDecks((prev) => {
      const next = new Set(prev);
      if (next.has(deckName)) {
        next.delete(deckName);
      } else {
        next.add(deckName);
      }
      return next;
    });
  }, []);

  // Get due status label for a card
  const getDueStatus = useCallback((card: Flashcard) => {
    const now = new Date();
    const dueDate = new Date(card.due);
    const diffMs = dueDate.getTime() - now.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);

    if (diffHours < 0) return { label: "Overdue", color: theme.colors.error };
    if (diffHours < 24) return { label: "Due soon", color: "#f97316" };
    return { label: "Not due", color: theme.colors.textSecondary };
  }, []);

  // Navigate to review
  const startReview = useCallback(() => {
    navigation.navigate("FlashcardReview");
  }, [navigation]);

  // Render a deck header
  const renderDeck = useCallback(
    ({ item }: { item: DeckGroup }) => {
      const isExpanded = expandedDecks.has(item.name);

      return (
        <View style={styles.deckContainer}>
          <Pressable
            style={styles.deckHeader}
            onPress={() => toggleDeck(item.name)}
          >
            <View style={styles.deckHeaderLeft}>
              {isExpanded ? (
                <ChevronDown
                  stroke={theme.colors.textSecondary} width={18} height={18}
                />
              ) : (
                <ChevronRight
                  stroke={theme.colors.textSecondary} width={18} height={18}
                />
              )}
              <Text style={styles.deckName}>{item.name}</Text>
            </View>

            <View style={styles.deckMeta}>
              {item.dueCount > 0 && (
                <View style={styles.dueBadge}>
                  <Text style={styles.dueBadgeText}>{item.dueCount} due</Text>
                </View>
              )}
              <Text style={styles.cardCount}>
                {item.cards.length} card{item.cards.length !== 1 ? "s" : ""}
              </Text>
            </View>
          </Pressable>

          {isExpanded && (
            <View style={styles.cardList}>
              {item.cards.map((card) => {
                const status = getDueStatus(card);
                return (
                  <View key={card.id} style={styles.cardRow}>
                    <View style={styles.cardInfo}>
                      <Text style={styles.cardFront} numberOfLines={1}>
                        {card.front}
                      </Text>
                      <Text
                        style={[styles.dueLabel, { color: status.color }]}
                      >
                        {status.label}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      );
    },
    [expandedDecks, toggleDeck, getDueStatus],
  );

  // Loading state
  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Flashcards</Text>
        </View>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Flashcards</Text>
        <Pressable style={styles.reviewButton} onPress={startReview}>
          <Play stroke={theme.colors.text} width={16} height={16} />
          <Text style={styles.reviewButtonText}>Start Review</Text>
        </Pressable>
      </View>

      {/* Search bar */}
      <View style={styles.searchContainer}>
        <Search stroke={theme.colors.textSecondary} width={16} height={16} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search decks or cards..."
          placeholderTextColor={theme.colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
          autoCapitalize="none"
          autoCorrect={false}
        />
      </View>

      {/* Error banner */}
      {error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorBannerText}>{error}</Text>
        </View>
      ) : null}

      {/* Deck list */}
      {deckGroups.length === 0 ? (
        <View style={styles.center}>
          <BrainCircuit stroke={theme.colors.textSecondary} width={40} height={40} />
          <Text style={styles.emptyTitle}>
            {searchQuery ? "No matching cards" : "No cards yet"}
          </Text>
          <Text style={styles.emptyText}>
            {searchQuery
              ? "Try a different search term."
              : "Add flashcards to your decks to get started."}
          </Text>
        </View>
      ) : (
        <FlatList
          data={deckGroups}
          keyExtractor={(item) => item.name}
          renderItem={renderDeck}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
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
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: theme.spacing.xl,
  },

  // Header
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
  },
  title: {
    fontSize: theme.fontSize.xxl,
    fontWeight: "700",
    color: theme.colors.text,
  },
  reviewButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.xs,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.sm,
  },
  reviewButtonText: {
    fontSize: theme.fontSize.sm,
    fontWeight: "600",
    color: theme.colors.text,
  },

  // Search
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    marginHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.md,
    height: 40,
  },
  searchInput: {
    flex: 1,
    fontSize: theme.fontSize.sm,
    color: theme.colors.text,
    padding: 0,
  },

  // Error
  errorBanner: {
    backgroundColor: `${theme.colors.error}15`,
    borderRadius: theme.borderRadius.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    marginHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  errorBannerText: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.error,
  },

  // Empty
  emptyTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: "700",
    color: theme.colors.text,
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.xs,
  },
  emptyText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    textAlign: "center",
  },

  // List
  listContent: {
    paddingHorizontal: theme.spacing.md,
    paddingBottom: theme.spacing.xl,
  },

  // Deck
  deckContainer: {
    marginBottom: theme.spacing.sm,
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: "hidden",
  },
  deckHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: theme.spacing.sm + 4,
    paddingHorizontal: theme.spacing.md,
  },
  deckHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.sm,
    flex: 1,
  },
  deckName: {
    fontSize: theme.fontSize.md,
    fontWeight: "600",
    color: theme.colors.text,
    flex: 1,
  },
  deckMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.sm,
  },
  dueBadge: {
    backgroundColor: `${theme.colors.primary}20`,
    borderRadius: theme.borderRadius.sm,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 2,
  },
  dueBadgeText: {
    fontSize: theme.fontSize.xs,
    fontWeight: "600",
    color: theme.colors.primary,
  },
  cardCount: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textSecondary,
  },

  // Card rows inside expanded deck
  cardList: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  cardRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: theme.spacing.sm + 2,
    paddingHorizontal: theme.spacing.md,
    paddingLeft: theme.spacing.xl + theme.spacing.sm + 18,
  },
  cardInfo: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardFront: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.text,
    flex: 1,
    marginRight: theme.spacing.sm,
  },
  dueLabel: {
    fontSize: theme.fontSize.xs,
    fontWeight: "500",
  },
});
