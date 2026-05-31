import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { BrainCircuit, Check, RotateCcw, X } from "lucide-react-native";
import { theme } from "../theme";
import { getDueCards, reviewCard } from "../services/api/flashcards";
import type { Flashcard } from "@lifeos/shared";
import FlashcardFlipCard from "../components/FlashcardFlipCard";

type ReviewState = "loading" | "error" | "empty" | "reviewing" | "complete";

interface RatingCounts {
  again: number;
  hard: number;
  good: number;
  easy: number;
}

interface RatingButton {
  label: string;
  quality: 0 | 2 | 4 | 5;
  color: string;
  icon: React.ReactNode;
  key: keyof RatingCounts;
}

const RATING_BUTTONS: RatingButton[] = [
  {
    label: "Again",
    quality: 0,
    color: "#ef4444",
    icon: <X color="#ef4444" size={20} />,
    key: "again",
  },
  {
    label: "Hard",
    quality: 2,
    color: "#f97316",
    icon: <RotateCcw color="#f97316" size={20} />,
    key: "hard",
  },
  {
    label: "Good",
    quality: 4,
    color: "#22c55e",
    icon: <Check color="#22c55e" size={20} />,
    key: "good",
  },
  {
    label: "Easy",
    quality: 5,
    color: "#3B82F6",
    icon: <Check color="#3B82F6" size={20} />,
    key: "easy",
  },
];

export default function FlashcardReviewScreen() {
  const [state, setState] = useState<ReviewState>("loading");
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [ratings, setRatings] = useState<RatingCounts>({
    again: 0,
    hard: 0,
    good: 0,
    easy: 0,
  });
  const [reviewing, setReviewing] = useState(false);

  const startTimeRef = useRef<number>(0);
  const cardSlides = useRef(new Animated.Value(0)).current;

  // Fetch due cards on mount
  const fetchCards = useCallback(async () => {
    setState("loading");
    setErrorMessage("");
    try {
      const result = await getDueCards();
      if (!result.cards || result.cards.length === 0) {
        setState("empty");
      } else {
        setCards(result.cards);
        setCurrentIndex(0);
        setFlipped(false);
        setRatings({ again: 0, hard: 0, good: 0, easy: 0 });
        startTimeRef.current = Date.now();
        setState("reviewing");
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to load cards",
      );
      setState("error");
    }
  }, []);

  useEffect(() => {
    fetchCards();
  }, [fetchCards]);

  // Submit rating and advance
  const handleRating = useCallback(
    async (quality: number, key: keyof RatingCounts) => {
      if (reviewing) return;
      setReviewing(true);

      const card = cards[currentIndex];
      try {
        await reviewCard(card.id, quality);
      } catch {
        // Continue even if API call fails — local progress is tracked
      }

      setRatings((prev) => ({ ...prev, [key]: prev[key] + 1 }));

      if (currentIndex + 1 >= cards.length) {
        setState("complete");
        setReviewing(false);
        return;
      }

      // Animate out
      Animated.timing(cardSlides, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start(() => {
        setCurrentIndex((i) => i + 1);
        setFlipped(false);
        cardSlides.setValue(0);
        setReviewing(false);
      });
    },
    [cards, currentIndex, reviewing, cardSlides],
  );

  // Retry
  const handleRetry = useCallback(() => {
    fetchCards();
  }, [fetchCards]);

  // Restart
  const handleRestart = useCallback(() => {
    fetchCards();
  }, [fetchCards]);

  // Current card
  const card = cards[currentIndex];
  const totalCards = cards.length;

  // Slide animation for card transitions
  const cardTranslateX = cardSlides.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -300],
  });

  // Render loading state
  if (state === "loading") {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Loading due cards...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Render error state
  if (state === "error") {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <Text style={styles.errorIcon}>!</Text>
          <Text style={styles.errorText}>{errorMessage}</Text>
          <Pressable style={styles.retryButton} onPress={handleRetry}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // Render empty state
  if (state === "empty") {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <BrainCircuit stroke={theme.colors.textSecondary} width={48} height={48} />
          <Text style={styles.emptyTitle}>All caught up!</Text>
          <Text style={styles.emptyText}>
            No cards are due for review right now. Come back later or add new
            cards to your decks.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // Render complete state
  if (state === "complete") {
    const duration = Math.round((Date.now() - startTimeRef.current) / 1000);
    const minutes = Math.floor(duration / 60);
    const seconds = duration % 60;
    const totalReviewed =
      ratings.again + ratings.hard + ratings.good + ratings.easy;

    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.completeContainer}>
          <BrainCircuit stroke={theme.colors.primary} width={56} height={56} />
          <Text style={styles.completeTitle}>Review complete!</Text>
          <Text style={styles.completeSubtitle}>
            You reviewed {totalReviewed} card{totalReviewed !== 1 ? "s" : ""}
          </Text>

          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>
                {minutes > 0
                  ? `${minutes}m ${seconds}s`
                  : `${seconds}s`}
              </Text>
              <Text style={styles.statLabel}>Time</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={[styles.statValue, { color: "#22c55e" }]}>
                {ratings.good + ratings.easy}
              </Text>
              <Text style={styles.statLabel}>Good/Easy</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={[styles.statValue, { color: "#ef4444" }]}>
                {ratings.again + ratings.hard}
              </Text>
              <Text style={styles.statLabel}>Again/Hard</Text>
            </View>
          </View>

          <Pressable style={styles.restartButton} onPress={handleRestart}>
            <RotateCcw stroke={theme.colors.text} width={18} height={18} />
            <Text style={styles.restartButtonText}>Review again</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // Render reviewing state
  if (!card) return null;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.reviewContainer}>
        {/* Card counter */}
        <Text style={styles.counter}>
          Card {currentIndex + 1} of {totalCards}
        </Text>

        {/* Progress bar */}
        <View style={styles.progressBar}>
          <View
            style={[
              styles.progressFill,
              { width: `${((currentIndex + 1) / totalCards) * 100}%` },
            ]}
          />
        </View>

        {/* Flashcard */}
        <Animated.View
          style={[
            styles.cardWrapper,
            { transform: [{ translateX: cardTranslateX }] },
          ]}
        >
          <FlashcardFlipCard
            front={card.front}
            back={card.back}
            flipped={flipped}
            onFlip={() => setFlipped((f) => !f)}
          />
        </Animated.View>

        {/* Rating buttons — only show after flip */}
        {flipped && (
          <View style={styles.ratingRow}>
            {RATING_BUTTONS.map((btn) => (
              <Pressable
                key={btn.quality}
                style={[
                  styles.ratingButton,
                  { backgroundColor: `${btn.color}20`, borderColor: btn.color },
                ]}
                onPress={() => handleRating(btn.quality, btn.key)}
                disabled={reviewing}
              >
                {btn.icon}
                <Text style={[styles.ratingLabel, { color: btn.color }]}>
                  {btn.label}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>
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
  loadingText: {
    marginTop: theme.spacing.md,
    fontSize: theme.fontSize.md,
    color: theme.colors.textSecondary,
  },

  // Error
  errorIcon: {
    fontSize: 40,
    fontWeight: "800",
    color: theme.colors.error,
    marginBottom: theme.spacing.md,
    width: 64,
    height: 64,
    lineHeight: 64,
    textAlign: "center",
    borderRadius: 32,
    backgroundColor: `${theme.colors.error}20`,
    overflow: "hidden",
  },
  errorText: {
    fontSize: theme.fontSize.md,
    color: theme.colors.textSecondary,
    textAlign: "center",
    marginBottom: theme.spacing.lg,
  },
  retryButton: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.xl,
    paddingVertical: theme.spacing.sm + 4,
    borderRadius: theme.borderRadius.sm,
  },
  retryButtonText: {
    fontSize: theme.fontSize.md,
    fontWeight: "600",
    color: theme.colors.text,
  },

  // Empty
  emptyTitle: {
    fontSize: theme.fontSize.xl,
    fontWeight: "700",
    color: theme.colors.text,
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
  },
  emptyText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    textAlign: "center",
    lineHeight: 22,
  },

  // Complete
  completeContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: theme.spacing.xl,
  },
  completeTitle: {
    fontSize: theme.fontSize.xxl,
    fontWeight: "700",
    color: theme.colors.text,
    marginTop: theme.spacing.lg,
  },
  completeSubtitle: {
    fontSize: theme.fontSize.md,
    color: theme.colors.textSecondary,
    marginTop: theme.spacing.xs,
    marginBottom: theme.spacing.xl,
  },
  statsRow: {
    flexDirection: "row",
    gap: theme.spacing.md,
    marginBottom: theme.spacing.xl,
  },
  statBox: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    alignItems: "center",
    minWidth: 90,
  },
  statValue: {
    fontSize: theme.fontSize.lg,
    fontWeight: "700",
    color: theme.colors.text,
  },
  statLabel: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  restartButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.card,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm + 4,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  restartButtonText: {
    fontSize: theme.fontSize.sm,
    fontWeight: "600",
    color: theme.colors.text,
  },

  // Reviewing
  reviewContainer: {
    flex: 1,
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.md,
  },
  counter: {
    fontSize: theme.fontSize.sm,
    fontWeight: "600",
    color: theme.colors.textSecondary,
    textAlign: "center",
    marginBottom: theme.spacing.sm,
  },
  progressBar: {
    height: 3,
    backgroundColor: theme.colors.muted,
    borderRadius: 2,
    marginBottom: theme.spacing.lg,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: theme.colors.primary,
    borderRadius: 2,
  },
  cardWrapper: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: theme.spacing.sm,
  },

  // Rating buttons
  ratingRow: {
    flexDirection: "row",
    gap: theme.spacing.sm,
    paddingBottom: theme.spacing.xl,
    justifyContent: "center",
  },
  ratingButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingVertical: theme.spacing.sm + 4,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    maxWidth: 80,
  },
  ratingLabel: {
    fontSize: theme.fontSize.xs,
    fontWeight: "600",
  },
});
