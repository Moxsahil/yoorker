import { Tabs } from "expo-router/js-tabs";
import { NativeTabs } from "expo-router/native-tabs";

import { TabBar } from "@/tabbar";
import { useTheme } from "@/theme";
import { NATIVE_TABS, useTabsMounted } from "@/ui";

const icons = {
  home: {
    default: require("../../../assets/images/tabs/home.png"),
    selected: require("../../../assets/images/tabs/home-fill.png"),
  },
  explore: {
    default: require("../../../assets/images/tabs/explore.png"),
    selected: require("../../../assets/images/tabs/explore-fill.png"),
  },
  bookings: {
    default: require("../../../assets/images/tabs/bookings.png"),
    selected: require("../../../assets/images/tabs/bookings-fill.png"),
  },
  profile: {
    default: require("../../../assets/images/tabs/profile.png"),
    selected: require("../../../assets/images/tabs/profile-fill.png"),
  },
};

function SystemTabs() {
  const t = useTheme();
  return (
    <NativeTabs
      tintColor={t.c.brand}
      minimizeBehavior="onScrollDown"
      unstable_nativeProps={{ colorScheme: t.mode === "system" ? "inherit" : t.mode }}
    >
      <NativeTabs.Trigger name="home">
        <NativeTabs.Trigger.Icon src={icons.home} renderingMode="template" />
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="explore" disableAutomaticContentInsets>
        <NativeTabs.Trigger.Icon src={icons.explore} renderingMode="template" />
        <NativeTabs.Trigger.Label>Explore</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="bookings">
        <NativeTabs.Trigger.Icon src={icons.bookings} renderingMode="template" />
        <NativeTabs.Trigger.Label>Bookings</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Icon src={icons.profile} renderingMode="template" />
        <NativeTabs.Trigger.Label>Profile</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

export default function TabsLayout() {
  useTabsMounted();
  if (NATIVE_TABS) return <SystemTabs />;
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="home" />
      <Tabs.Screen name="explore" />
      <Tabs.Screen name="bookings" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
