import { MapPinIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";

import { Spinner } from "@/components/ui/spinner";
import { keyProblem, loadMaps, MAP_ID, mapsMessage, whenRefused } from "@/lib/google-maps";
import { cn } from "@/lib/utils";

type Point = { lat: number; lng: number };

const INDIA: Point = { lat: 22.6, lng: 79.0 };

const near = (a: Point, b: Point) =>
  Math.abs(a.lat - b.lat) < 1e-5 && Math.abs(a.lng - b.lng) < 1e-5;

const pointOf = (position: google.maps.marker.AdvancedMarkerElement["position"]): Point | null => {
  if (!position) return null;
  return position instanceof google.maps.LatLng
    ? { lat: position.lat(), lng: position.lng() }
    : { lat: position.lat, lng: position.lng };
};

export function PinMap({
  point,
  onMove,
  className,
}: {
  point: Point | null;
  onMove: (lat: number, lng: number) => void;
  className?: string;
}) {
  const { resolvedTheme } = useTheme();
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<google.maps.Map | null>(null);
  const marker = useRef<google.maps.marker.AdvancedMarkerElement | null>(null);
  const moved = useRef(onMove);
  const start = useRef(point);
  const [ready, setReady] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    moved.current = onMove;
    start.current = point;
  });

  useEffect(() => {
    if (!resolvedTheme) return;
    let cancelled = false;
    const listeners: google.maps.MapsEventListener[] = [];
    const stopWatching = whenRefused(() => {
      if (!cancelled) setProblem(keyProblem());
    });
    (async () => {
      try {
        await loadMaps();
        const [{ Map }, { AdvancedMarkerElement }] = await Promise.all([
          google.maps.importLibrary("maps") as Promise<google.maps.MapsLibrary>,
          google.maps.importLibrary("marker") as Promise<google.maps.MarkerLibrary>,
        ]);
        if (cancelled || !box.current) return;
        const at = start.current;
        const created = new Map(box.current, {
          center: at ?? INDIA,
          zoom: at ? 17 : 4,
          mapId: MAP_ID,
          colorScheme: resolvedTheme === "dark" ? "DARK" : "LIGHT",
          disableDefaultUI: true,
          zoomControl: true,
          clickableIcons: false,
          gestureHandling: "cooperative",
        });
        const placed = new AdvancedMarkerElement({
          map: at ? created : null,
          position: at,
          gmpDraggable: true,
          title: "Venue pin. Drag it onto the gate.",
        });
        listeners.push(
          placed.addListener("dragend", () => {
            const p = pointOf(placed.position);
            if (p) moved.current(p.lat, p.lng);
          }),
          created.addListener("click", (event: google.maps.MapMouseEvent) => {
            if (!event.latLng) return;
            placed.position = event.latLng;
            placed.map = created;
            moved.current(event.latLng.lat(), event.latLng.lng());
          }),
        );
        map.current = created;
        marker.current = placed;
        setReady(true);
      } catch (error) {
        if (!cancelled) setProblem(mapsMessage(error));
      }
    })();
    return () => {
      cancelled = true;
      stopWatching();
      for (const listener of listeners) listener.remove();
      if (marker.current) marker.current.map = null;
      marker.current = null;
      map.current = null;
      setReady(false);
    };
  }, [resolvedTheme]);

  const lat = point?.lat;
  const lng = point?.lng;
  useEffect(() => {
    const shown = map.current;
    const placed = marker.current;
    if (!ready || !shown || !placed) return;
    if (lat === undefined || lng === undefined) {
      placed.map = null;
      return;
    }
    const target = { lat, lng };
    const current = pointOf(placed.position);
    if (current && placed.map && near(current, target)) return;
    placed.position = target;
    placed.map = shown;
    shown.panTo(target);
    if ((shown.getZoom() ?? 0) < 15) shown.setZoom(17);
  }, [ready, lat, lng]);

  return (
    <div className={cn("relative isolate overflow-hidden rounded-xl border bg-muted", className)}>
      <div ref={box} className="absolute inset-0" aria-label="Map. Click to drop the venue pin." />
      {!ready && !problem && (
        <div className="absolute inset-0 flex items-center justify-center">
          <Spinner className="size-5 text-muted-foreground" />
        </div>
      )}
      {problem && (
        <p
          role="alert"
          className="absolute inset-0 z-20 flex items-center justify-center bg-muted p-4 text-center text-sm text-destructive"
        >
          {problem}
        </p>
      )}
      {ready && !point && (
        <p className="pointer-events-none absolute inset-x-0 top-2 z-10 mx-auto flex w-fit items-center gap-1.5 rounded-full bg-card/95 px-3 py-1 text-xs font-medium shadow-sm">
          <MapPinIcon className="size-3.5 text-destructive" />
          Click the map to drop the pin
        </p>
      )}
    </div>
  );
}
