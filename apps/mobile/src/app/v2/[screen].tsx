import { useLocalSearchParams } from "expo-router";

import { Gallery, SCREENS } from "@/v2/gallery";

export default function V2Screen() {
  const { screen } = useLocalSearchParams<{ screen: string }>();
  const Page = SCREENS[screen] ?? Gallery;
  return <Page />;
}
