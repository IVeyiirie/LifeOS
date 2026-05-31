import { router } from "expo-router";
import ServerConfigScreen from "../src/screens/ServerConfigScreen";
export default function Setup() {
  return <ServerConfigScreen onComplete={() => router.replace("/(tabs)")} />;
}
