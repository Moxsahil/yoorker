import { useLocalSearchParams } from "expo-router";

import { Gallery, SCREENS } from "@/gallery";

export default function ScreenRoute() {
  const { screen } = useLocalSearchParams<{ screen: string }>();
  const Page = SCREENS[screen] ?? Gallery;
  return <Page />;
}
