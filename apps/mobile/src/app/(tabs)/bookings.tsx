import { useLocalSearchParams } from "expo-router";

import { Bookings } from "@/screens/me";
import { NoBookings } from "@/screens/states";

export default function BookingsTab() {
  const { state } = useLocalSearchParams<{ state?: string }>();
  return state === "empty" ? <NoBookings /> : <Bookings />;
}
