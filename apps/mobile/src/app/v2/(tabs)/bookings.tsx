import { useLocalSearchParams } from "expo-router";

import { Bookings } from "@/v2/screens/me";
import { NoBookings } from "@/v2/screens/states";

export default function BookingsTab() {
  const { state } = useLocalSearchParams<{ state?: string }>();
  return state === "empty" ? <NoBookings /> : <Bookings />;
}
