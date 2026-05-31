import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import Icon from "../components/Icon";
import { theme } from "../theme";

// Screens
import NotesListScreen from "../screens/NotesListScreen";
import NoteViewScreen from "../screens/NoteViewScreen";
import CaptureScreen from "../screens/CaptureScreen";
import HabitsScreen from "../screens/HabitsScreen";
import MoodLogScreen from "../screens/MoodLogScreen";
import FlashcardReviewScreen from "../screens/FlashcardReviewScreen";
import FlashcardListScreen from "../screens/FlashcardListScreen";

const Tab = createBottomTabNavigator();
const NotesStack = createNativeStackNavigator();
const HabitsStack = createNativeStackNavigator();
const FlashcardsStack = createNativeStackNavigator();

// Stack navigator for Notes tab (list → detail)
function NotesStackScreen() {
  return (
    <NotesStack.Navigator screenOptions={{ headerShown: false }}>
      <NotesStack.Screen name="NotesList" component={NotesListScreen} />
      <NotesStack.Screen
        name="NoteView"
        component={NoteViewScreen}
        initialParams={{ slug: "" } as never}
      />
    </NotesStack.Navigator>
  );
}

// Stack navigator for Habits tab (habits → mood log)
function HabitsStackScreen() {
  return (
    <HabitsStack.Navigator screenOptions={{ headerShown: false }}>
      <HabitsStack.Screen name="HabitsList" component={HabitsScreen} />
      <HabitsStack.Screen name="MoodLog" component={MoodLogScreen} />
    </HabitsStack.Navigator>
  );
}

// Stack navigator for Flashcards tab (list → review)
function FlashcardsStackScreen() {
  return (
    <FlashcardsStack.Navigator screenOptions={{ headerShown: false }}>
      <FlashcardsStack.Screen name="FlashcardList" component={FlashcardListScreen} />
      <FlashcardsStack.Screen name="FlashcardReview" component={FlashcardReviewScreen} />
    </FlashcardsStack.Navigator>
  );
}

// Bottom tabs
export default function AppNavigator() {
  return (
    <Tab.Navigator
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
      <Tab.Screen
        name="Notes"
        component={NotesStackScreen}
        options={{
          tabBarLabel: "Notes",
          tabBarIcon: ({ color }) => <Icon name="FileText" color={color} size={22} />,
        }}
      />
      <Tab.Screen
        name="Capture"
        component={CaptureScreen}
        options={{
          tabBarLabel: "Capture",
          tabBarIcon: ({ color }) => <Icon name="Plus" color={color} size={22} />,
        }}
      />
      <Tab.Screen
        name="Habits"
        component={HabitsStackScreen}
        options={{
          tabBarLabel: "Habits",
          tabBarIcon: ({ color }) => <Icon name="Activity" color={color} size={22} />,
        }}
      />
      <Tab.Screen
        name="Flashcards"
        component={FlashcardsStackScreen}
        options={{
          tabBarLabel: "Review",
          tabBarIcon: ({ color }) => <Icon name="BrainCircuit" color={color} size={22} />,
        }}
      />
    </Tab.Navigator>
  );
}
