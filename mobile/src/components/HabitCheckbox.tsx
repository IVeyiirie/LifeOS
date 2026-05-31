import React, { useRef } from "react";
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { theme } from "../theme";

interface HabitCheckboxProps {
  checked: boolean;
  onToggle: () => void;
  streak?: number;
  disabled?: boolean;
}

export default function HabitCheckbox({
  checked,
  onToggle,
  streak,
  disabled,
}: HabitCheckboxProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.85,
      useNativeDriver: true,
      friction: 6,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      friction: 4,
    }).start();
  };

  return (
    <View style={styles.container}>
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <Pressable
          onPress={onToggle}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          disabled={disabled}
          style={({ pressed }) => [
            styles.checkbox,
            checked && styles.checkboxChecked,
            pressed && !checked && styles.checkboxPressed,
            disabled && styles.checkboxDisabled,
          ]}
          accessibilityRole="checkbox"
          accessibilityState={{ checked }}
        >
          {checked && <Text style={styles.checkmark}>✓</Text>}
        </Pressable>
      </Animated.View>
      {streak !== undefined && streak > 0 && (
        <View style={styles.streakBadge}>
          <Text style={styles.streakText}>{streak}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.xs,
  },
  checkbox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: theme.colors.textSecondary,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
  },
  checkboxChecked: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  checkboxPressed: {
    backgroundColor: "rgba(255,255,255,0.1)",
    borderColor: theme.colors.text,
  },
  checkboxDisabled: {
    opacity: 0.4,
  },
  checkmark: {
    color: theme.colors.text,
    fontSize: 18,
    fontWeight: "700",
    lineHeight: 20,
  },
  streakBadge: {
    minWidth: 24,
    paddingHorizontal: theme.spacing.xs,
    height: 20,
    borderRadius: 10,
    backgroundColor: theme.colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  streakText: {
    color: theme.colors.text,
    fontSize: theme.fontSize.xs,
    fontWeight: "700",
  },
});
