import { useLocalSearchParams } from "expo-router";

import { Explore } from "@/screens/discover";
import { LocationOff } from "@/screens/states";

export default function ExploreTab() {
  const { state } = useLocalSearchParams<{ state?: string }>();
  return state === "location-off" ? <LocationOff /> : <Explore />;
}
