import { Tabs } from "expo-router/js-tabs";
import { NativeTabs } from "expo-router/native-tabs";

import { TabBar } from "@/v2/tabbar";
import { face, useV2 } from "@/v2/theme";
import { NATIVE_TABS, useTabsMounted } from "@/v2/ui";

function SystemTabs() {
  const t = useV2();
  return (
    <NativeTabs
      tintColor={t.c.brand}
      labelStyle={{ fontFamily: face(600), fontSize: 10 }}
      minimizeBehavior="onScrollDown"
      unstable_nativeProps={{ colorScheme: t.mode === "system" ? "inherit" : t.mode }}
    >
      <NativeTabs.Trigger name="home">
        <NativeTabs.Trigger.Icon sf="house.fill" />
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="explore" disableAutomaticContentInsets>
        <NativeTabs.Trigger.Icon sf="safari.fill" />
        <NativeTabs.Trigger.Label>Explore</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="bookings">
        <NativeTabs.Trigger.Icon sf="ticket.fill" />
        <NativeTabs.Trigger.Label>Bookings</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Icon sf="person.crop.circle.fill" />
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
