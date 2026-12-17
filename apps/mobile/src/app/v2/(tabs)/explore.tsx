import { useLocalSearchParams } from "expo-router";

import { Explore } from "@/v2/screens/discover";
import { LocationOff } from "@/v2/screens/states";

export default function ExploreTab() {
  const { state } = useLocalSearchParams<{ state?: string }>();
  return state === "location-off" ? <LocationOff /> : <Explore />;
}
