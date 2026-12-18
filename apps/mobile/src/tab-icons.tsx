import Svg, { Circle, Defs, Mask, Path, Rect } from "react-native-svg";

export type TabName = "home" | "explore" | "bookings" | "profile";

const box = { maskUnits: "userSpaceOnUse", x: 0, y: 0, width: 24, height: 24 } as const;

function HomeIcon({ on }: { on: boolean }) {
  if (on) {
    return (
      <>
        <Defs>
          <Mask id="tab-home" {...box}>
            <Rect width={24} height={24} fill="#fff" />
            <Circle cx={12} cy={14.6} r={3} fill="none" stroke="#000" strokeWidth={1.8} />
          </Mask>
        </Defs>
        <Path
          d="M3.1 10.2a1 1 0 0 1 .4-.8l7.9-6.3a1 1 0 0 1 1.2 0l7.9 6.3a1 1 0 0 1 .4.8v8.5a2.6 2.6 0 0 1-2.6 2.6H5.7a2.6 2.6 0 0 1-2.6-2.6z"
          fill="currentColor"
          mask="url(#tab-home)"
        />
      </>
    );
  }
  return (
    <>
      <Path
        d="M4 10.6 12 4.2l8 6.4v8.1a1.8 1.8 0 0 1-1.8 1.8H5.8A1.8 1.8 0 0 1 4 18.7z"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      <Circle cx={12} cy={14.6} r={3} fill="none" stroke="currentColor" strokeWidth={1.8} />
      <Circle cx={12} cy={14.6} r={0.9} fill="currentColor" />
    </>
  );
}

function ExploreIcon({ on }: { on: boolean }) {
  if (on) {
    return (
      <>
        <Defs>
          <Mask id="tab-explore" {...box}>
            <Rect width={24} height={24} fill="#fff" />
            <Path
              d="M4 7.8c4.2 1.3 8.8 1.3 13 0M4 13.2c4.2-1.3 8.8-1.3 13 0"
              fill="none"
              stroke="#000"
              strokeWidth={1.6}
              strokeLinecap="round"
            />
          </Mask>
        </Defs>
        <Circle cx={10.5} cy={10.5} r={7.5} fill="currentColor" mask="url(#tab-explore)" />
        <Path
          d="m15.6 15.6 4.4 4.4"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.6}
          strokeLinecap="round"
        />
      </>
    );
  }
  return (
    <>
      <Circle cx={10.5} cy={10.5} r={6.6} fill="none" stroke="currentColor" strokeWidth={1.8} />
      <Path
        d="M4.9 7.9c3.7 1.2 7.5 1.2 11.2 0M4.9 13.1c3.7-1.2 7.5-1.2 11.2 0"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
      />
      <Path
        d="m15.4 15.4 4.6 4.6"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinecap="round"
      />
    </>
  );
}

function BookingsIcon({ on }: { on: boolean }) {
  if (on) {
    return (
      <Path
        fillRule="evenodd"
        d="M8.2 2.5a.9.9 0 0 1 .9.9v1.3h5.8V3.4a.9.9 0 1 1 1.8 0v1.3h.8A3.5 3.5 0 0 1 21 8.2v.9H3v-.9a3.5 3.5 0 0 1 3.5-3.5h.8V3.4a.9.9 0 0 1 .9-.9zM3 10.9h18v6.6a3.5 3.5 0 0 1-3.5 3.5h-11A3.5 3.5 0 0 1 3 17.5zM9.2 13.1a1.9 1.9 0 0 0 0 3.8h5.6a1.9 1.9 0 0 0 0-3.8z"
        fill="currentColor"
      />
    );
  }
  return (
    <>
      <Rect
        x={3.9}
        y={5.6}
        width={16.2}
        height={14.8}
        rx={2.6}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
      />
      <Path
        d="M8.2 3.4v4M15.8 3.4v4M3.9 10h16.2"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <Rect x={7.4} y={13.3} width={9.2} height={3.6} rx={1.8} fill="currentColor" />
    </>
  );
}

function ProfileIcon({ on }: { on: boolean }) {
  if (on) {
    return (
      <>
        <Defs>
          <Mask id="tab-profile" {...box}>
            <Rect width={24} height={24} fill="#fff" />
            <Path
              d="M10.1 11.6h3.8l-2.1 4.9"
              fill="none"
              stroke="#000"
              strokeWidth={1.7}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Mask>
        </Defs>
        <Path
          d="M8.3 3.1a.9.9 0 0 1 1.1.6c.5 1.3 1.4 2 2.6 2s2.1-.7 2.6-2a.9.9 0 0 1 1.1-.6l.2.1 4.4 2.6a.9.9 0 0 1 .4 1.1l-1.7 4.1a.9.9 0 0 1-1.2.5l-.6-.3V20a.9.9 0 0 1-.9.9H7.4a.9.9 0 0 1-.9-.9v-8.8l-.6.3a.9.9 0 0 1-1.2-.5L3 6.9a.9.9 0 0 1 .4-1.1l4.4-2.6z"
          fill="currentColor"
          mask="url(#tab-profile)"
        />
      </>
    );
  }
  return (
    <>
      <Path
        d="M8.6 4 4.2 6.6l1.7 4.1 1.9-.8V20h8.4V9.9l1.9.8 1.7-4.1L15.4 4c-.6 1.6-1.9 2.6-3.4 2.6S9.2 5.6 8.6 4z"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      <Path
        d="M10.1 11.6h3.8l-2.1 4.9"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  );
}

const GLYPHS = {
  home: HomeIcon,
  explore: ExploreIcon,
  bookings: BookingsIcon,
  profile: ProfileIcon,
};

export function TabIcon({
  name,
  on,
  size = 24,
  color,
}: {
  name: TabName;
  on: boolean;
  size?: number;
  color: string;
}) {
  const Glyph = GLYPHS[name];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" color={color}>
      <Glyph on={on} />
    </Svg>
  );
}
