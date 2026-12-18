import { router } from "expo-router";
import { View } from "react-native";

import { useStore } from "@/state/store";
import { useTheme } from "@/theme";

import { Glass, Icon, Press, T, useBottom, type IconName } from "./index";

export type Tab = "home" | "nearby" | "bookings" | "profile";

const TABS: { id: Tab; label: string; icon: IconName; on: IconName }[] = [
  { id: "home", label: "Home", icon: "home", on: "home" },
  { id: "nearby", label: "Nearby", icon: "map", on: "map" },
  { id: "bookings", label: "Bookings", icon: "ticket", on: "ticket" },
  { id: "profile", label: "Profile", icon: "person-circle", on: "person-circle" },
];

export function TabBar({ at }: { at: Tab }) {
  const { c } = useTheme();
  const { profileDesign } = useStore();
  const bottom = useBottom();
  return (
    <View
      pointerEvents="box-none"
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: bottom + 4,
        flexDirection: "row",
        paddingHorizontal: 20,
        gap: 8,
      }}
    >
      <Glass
        radius={31}
        style={{
          flex: 1,
          height: 62,
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 4,
        }}
      >
        {TABS.map((tab) => {
          const on = tab.id === at;
          return (
            <Press
              key={tab.id}
              label={tab.label}
              onPress={() =>
                on
                  ? undefined
                  : router.replace(
                      tab.id === "profile" && profileDesign === "b" ? "/profile-b" : `/${tab.id}`,
                    )
              }
              style={{
                flex: 1,
                height: 54,
                borderRadius: 27,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: on ? c.fill2 : "transparent",
              }}
            >
              <Icon name={on ? tab.on : tab.icon} size={22} c={on ? c.redt : c.ink} />
              <T s={11} lh={14} w={600} c={on ? c.redt : c.ink}>
                {tab.label}
              </T>
            </Press>
          );
        })}
      </Glass>
      <Press label="Search" onPress={() => router.push("/search")}>
        <Glass
          radius={31}
          style={{ width: 62, height: 62, alignItems: "center", justifyContent: "center" }}
        >
          <Icon name="search" size={22} c="ink" />
        </Glass>
      </Press>
    </View>
  );
}
