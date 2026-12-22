const KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

export const hasGoogleMaps = Boolean(KEY);

export const MAP_ID = import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || "DEMO_MAP_ID";

let ready: Promise<void> | null = null;
let refused = false;
const onRefusal = new Set<() => void>();

export function whenRefused(listener: () => void): () => void {
  if (refused) listener();
  else onRefusal.add(listener);
  return () => {
    onRefusal.delete(listener);
  };
}

export const keyProblem = () =>
  `Google refused this request. In Google Cloud, check that the Maps API key allows ${window.location.origin} and has the Maps JavaScript API, Places API (New) and Geocoding API turned on.`;

export function mapsMessage(error: unknown): string {
  const text = error instanceof Error ? error.message : String(error);
  if (
    refused ||
    /permission denied|request_denied|not authori[sz]ed|referer|api ?key|not been used|disabled|billing/i.test(
      text,
    )
  )
    return keyProblem();
  if (/over_query_limit|quota|too many/i.test(text))
    return "Google Maps is busy. Wait a minute and try again.";
  if (/network|failed to fetch|load google maps|timed? ?out/i.test(text))
    return "Couldn't reach Google Maps. Check your connection and try again.";
  return text;
}

export function loadMaps(): Promise<void> {
  if (!KEY) return Promise.reject(new Error("Google Maps isn't set up"));
  ready ??= new Promise<void>((resolve, reject) => {
    const callback = "__yoorkerMapsReady";
    const hooks = window as unknown as Record<string, () => void>;
    hooks[callback] = resolve;
    hooks.gm_authFailure = () => {
      refused = true;
      for (const listener of onRefusal) listener();
    };
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?${new URLSearchParams({
      key: KEY,
      v: "weekly",
      loading: "async",
      language: "en",
      region: "IN",
      callback,
    })}`;
    script.async = true;
    script.onerror = () => {
      ready = null;
      script.remove();
      reject(new Error("Couldn't load Google Maps. Check your connection."));
    };
    document.head.append(script);
  });
  return ready;
}

export interface AddressFields {
  address: string;
  locality: string;
  city: string;
  state: string;
  pincode: string;
}

export interface FoundPlace extends AddressFields {
  name: string;
  lat: number;
  lng: number;
}

export interface Suggestion {
  id: string;
  main: string;
  secondary: string;
  prediction: google.maps.places.PlacePrediction;
}

type Component = { name: string; types: string[] };

function fromComponents(components: Component[], formatted: string | null | undefined) {
  const first = (...types: string[]) =>
    types.map((type) => components.find((c) => c.types.includes(type))?.name).find(Boolean) ?? "";
  return {
    address: (formatted ?? "").replace(/,\s*India$/, ""),
    locality: first("sublocality_level_1", "sublocality", "neighborhood"),
    city: first("locality", "administrative_area_level_3", "administrative_area_level_2"),
    state: first("administrative_area_level_1"),
    pincode: first("postal_code").replace(/\s/g, ""),
  };
}

export async function newSearchSession() {
  await loadMaps();
  const { AutocompleteSessionToken } = (await google.maps.importLibrary(
    "places",
  )) as google.maps.PlacesLibrary;
  return new AutocompleteSessionToken();
}

export async function suggestPlaces(
  input: string,
  sessionToken: google.maps.places.AutocompleteSessionToken,
): Promise<Suggestion[]> {
  await loadMaps();
  const { AutocompleteSuggestion } = (await google.maps.importLibrary(
    "places",
  )) as google.maps.PlacesLibrary;
  const { suggestions } = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
    input,
    sessionToken,
    includedRegionCodes: ["in"],
    language: "en-IN",
  });
  return suggestions.flatMap(({ placePrediction: p }) =>
    p
      ? [
          {
            id: p.placeId,
            main: p.mainText?.text ?? p.text.text,
            secondary: p.secondaryText?.text ?? "",
            prediction: p,
          },
        ]
      : [],
  );
}

export async function placeDetails(suggestion: Suggestion): Promise<FoundPlace> {
  const place = suggestion.prediction.toPlace();
  await place.fetchFields({
    fields: ["displayName", "formattedAddress", "location", "addressComponents", "types"],
  });
  if (!place.location) throw new Error("Google has no pin for that place");
  return {
    name: place.types?.some((type) => type === "establishment" || type === "point_of_interest")
      ? (place.displayName ?? "")
      : "",
    lat: place.location.lat(),
    lng: place.location.lng(),
    ...fromComponents(
      (place.addressComponents ?? []).map((c) => ({ name: c.longText ?? "", types: c.types })),
      place.formattedAddress,
    ),
  };
}

async function geocode(request: google.maps.GeocoderRequest) {
  await loadMaps();
  const { Geocoder } = (await google.maps.importLibrary(
    "geocoding",
  )) as google.maps.GeocodingLibrary;
  const results = await new Geocoder()
    .geocode({ ...request, language: "en" })
    .catch((error: { code?: string }) => {
      if (error.code === "ZERO_RESULTS") return { results: [] };
      throw error;
    })
    .then((response: google.maps.GeocoderResponse | undefined) => {
      if (!response) throw new Error("REQUEST_DENIED");
      return response.results;
    });
  const best = results.find(
    (result) =>
      !result.types.some((type) => type === "country" || type === "administrative_area_level_1"),
  );
  if (!best) return null;
  return {
    lat: best.geometry.location.lat(),
    lng: best.geometry.location.lng(),
    ...fromComponents(
      best.address_components.map((c) => ({ name: c.long_name, types: c.types })),
      best.formatted_address,
    ),
  };
}

export const addressAt = (lat: number, lng: number) => geocode({ location: { lat, lng } });

export const findAddress = (query: string) =>
  geocode({ address: query, componentRestrictions: { country: "IN" } });
