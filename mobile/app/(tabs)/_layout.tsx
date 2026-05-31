import React from "react";
import { Tabs } from "expo-router";
import { theme } from "../../src/theme";
import Icon from "../../src/components/Icon";

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: theme.colors.card,
          borderTopColor: theme.colors.border,
          borderTopWidth: 1,
        },
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textSecondary,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ tabBarLabel: "Notes", tabBarIcon: ({ color }) => <Icon name="FileText" color={color} size={22} /> }}
      />
      <Tabs.Screen
        name="capture"
        options={{ tabBarLabel: "Capture", tabBarIcon: ({ color }) => <Icon name="Plus" color={color} size={22} /> }}
      />
      <Tabs.Screen
        name="habits"
        options={{ tabBarLabel: "Habits", tabBarIcon: ({ color }) => <Icon name="Activity" color={color} size={22} /> }}
      />
      <Tabs.Screen
        name="flashcards"
        options={{ tabBarLabel: "Review", tabBarIcon: ({ color }) => <Icon name="BrainCircuit" color={color} size={22} /> }}
      />
    </Tabs>
  );
}
