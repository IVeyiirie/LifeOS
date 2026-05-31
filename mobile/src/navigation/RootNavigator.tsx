import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import AuthLoadingScreen from "../screens/AuthLoadingScreen";
import ServerConfigScreen from "../screens/ServerConfigScreen";
import AppNavigator from "./AppNavigator";

const RootStack = createNativeStackNavigator();

export default function RootNavigator() {
  const [isConfigured, setIsConfigured] = React.useState<boolean | null>(null);

  // Check for existing config on mount
  React.useEffect(() => {
    checkConfig();
  }, []);

  async function checkConfig() {
    try {
      const { getServerUrl, getApiKey } = await import("../services/api");
      const url = await getServerUrl();
      await getApiKey();
      setIsConfigured(!!url);
    } catch {
      setIsConfigured(false);
    }
  }

  if (isConfigured === null) {
    return <AuthLoadingScreen onComplete={() => {}} onNeedsConfig={() => {}} />;
  }

  return (
    <RootStack.Navigator screenOptions={{ headerShown: false }}>
      {isConfigured ? (
        <RootStack.Screen name="Main" component={AppNavigator} />
      ) : (
        <RootStack.Screen name="Setup">
          {() => <ServerConfigScreen onComplete={() => setIsConfigured(true)} />}
        </RootStack.Screen>
      )}
    </RootStack.Navigator>
  );
}
