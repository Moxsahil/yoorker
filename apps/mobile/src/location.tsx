import * as Location from "expo-location";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Linking } from "react-native";

export type Here = { lat: number; lng: number; place: string | null };

export type LocationStatus = "checking" | "off" | "blocked" | "on";

type LocationValue = {
  status: LocationStatus;
  here: Here | null;
  ask: () => Promise<boolean>;
};

const LocationContext = createContext<LocationValue | null>(null);

const round = (n: number) => Math.round(n * 10_000) / 10_000;

async function placeName(lat: number, lng: number): Promise<string | null> {
  try {
    const [found] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
    if (!found) return null;
    const area = found.district ?? found.subregion ?? found.name;
    const parts = [area, found.city].filter(
      (p, i, all): p is string => !!p && all.indexOf(p) === i,
    );
    return parts.length > 0 ? parts.join(", ") : null;
  } catch {
    return null;
  }
}

export function LocationProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<LocationStatus>("checking");
  const [here, setHere] = useState<Here | null>(null);

  const locate = useCallback(async () => {
    setStatus("on");
    const last = await Location.getLastKnownPositionAsync({ maxAge: 10 * 60_000 }).catch(
      () => null,
    );
    const fix =
      last ??
      (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }).catch(
        () => null,
      ));
    if (!fix) {
      setStatus("off");
      return;
    }
    const lat = round(fix.coords.latitude);
    const lng = round(fix.coords.longitude);
    setHere({ lat, lng, place: null });
    const place = await placeName(lat, lng);
    if (place) setHere({ lat, lng, place });
  }, []);

  useEffect(() => {
    void Location.getForegroundPermissionsAsync()
      .then((permission) => {
        if (permission.granted) return locate();
        setStatus(permission.canAskAgain ? "off" : "blocked");
      })
      .catch(() => setStatus("off"));
  }, [locate]);

  const ask = useCallback(async () => {
    if (status === "blocked") {
      await Linking.openSettings().catch(() => undefined);
      return false;
    }
    const permission = await Location.requestForegroundPermissionsAsync().catch(() => null);
    if (permission?.granted) {
      await locate();
      return true;
    }
    setStatus(permission?.canAskAgain === false ? "blocked" : "off");
    return false;
  }, [status, locate]);

  const value = useMemo(() => ({ status, here, ask }), [status, here, ask]);
  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

export function useHere(): LocationValue {
  const value = useContext(LocationContext);
  if (!value) throw new Error("useHere needs a LocationProvider");
  return value;
}
