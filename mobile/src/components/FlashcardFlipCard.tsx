import React, { useEffect, useRef } from "react";
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { theme } from "../theme";

export interface FlashcardFlipCardProps {
  front: string;
  back: string;
  flipped: boolean;
  onFlip: () => void;
}

export default function FlashcardFlipCard({
  front,
  back,
  flipped,
  onFlip,
}: FlashcardFlipCardProps) {
  const rotation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(rotation, {
      toValue: flipped ? 1 : 0,
      friction: 8,
      tension: 60,
      useNativeDriver: true,
    }).start();
  }, [flipped, rotation]);

  const frontInterpolate = rotation.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: ["0deg", "90deg", "180deg"],
  });

  const backInterpolate = rotation.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: ["180deg", "270deg", "360deg"],
  });

  const frontOpacity = rotation.interpolate({
    inputRange: [0, 0.5, 0.5, 1],
    outputRange: [1, 1, 0, 0],
  });

  const backOpacity = rotation.interpolate({
    inputRange: [0, 0.5, 0.5, 1],
    outputRange: [0, 0, 1, 1],
  });

  return (
    <Pressable onPress={onFlip} style={styles.container}>
      <Animated.View
        style={[
          styles.cardFace,
          styles.cardFront,
          {
            transform: [{ perspective: 1000 }, { rotateY: frontInterpolate }],
            opacity: frontOpacity,
          },
        ]}
      >
        <Text style={styles.label}>QUESTION</Text>
        <Text style={styles.frontText}>{front}</Text>
        <Text style={styles.tapHint}>Tap to reveal answer</Text>
      </Animated.View>

      <Animated.View
        style={[
          styles.cardFace,
          styles.cardBack,
          {
            transform: [{ perspective: 1000 }, { rotateY: backInterpolate }],
            opacity: backOpacity,
          },
        ]}
      >
        <Text style={styles.label}>ANSWER</Text>
        <Text style={styles.backText}>{back}</Text>
        <Text style={styles.tapHint}>Tap to flip back</Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    aspectRatio: 0.7,
    maxHeight: 420,
  },
  cardFace: {
    position: "absolute",
    inset: 0,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.lg,
    backfaceVisibility: "hidden",
  },
  cardFront: {},
  cardBack: {},
  label: {
    position: "absolute",
    top: theme.spacing.md,
    left: theme.spacing.md,
    fontSize: theme.fontSize.xs,
    fontWeight: "600",
    color: theme.colors.textSecondary,
    letterSpacing: 1.5,
  },
  frontText: {
    fontSize: theme.fontSize.xl,
    fontWeight: "700",
    color: theme.colors.text,
    textAlign: "center",
    lineHeight: 32,
  },
  backText: {
    fontSize: theme.fontSize.md,
    color: theme.colors.text,
    textAlign: "center",
    lineHeight: 24,
  },
  tapHint: {
    position: "absolute",
    bottom: theme.spacing.md,
    fontSize: theme.fontSize.xs,
    color: theme.colors.textSecondary,
  },
});
