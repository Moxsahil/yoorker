const LETTERS =
  "M17.7 116.2Q14.5 116.2 10.95 115Q7.4 113.8 5 112.4L10.8 99.7Q12.2 100.7 13.55 101.2Q14.9 101.7 16 101.7Q17.9 101.7 19.4 100.75Q20.9 99.8 21.8 97.7L23.2 94.2L0.2 45L17.5 45L30.3 76.7L42.4 45L59.7 45L37.6 98Q35.4 103.4 33 107.5Q30.6 111.6 27.05 113.9Q23.5 116.2 17.7 116.2ZM188 95L172.4 95L172.4 45L188 45L188 54.3Q191.1 49.6 195.9 47.2Q200.7 44.8 205.7 44.8L205.7 60Q201.1 60 197.05 61Q193 62 190.5 64.05Q188 66.1 188 69.3L188 95ZM225.4 95L209.8 95L209.8 25L225.4 25L225.4 61.8L240.5 45L258.8 45L239.9 66.6L260.1 95L242 95L230 77.9L225.4 83L225.4 95ZM284.3 96.2Q276.5 96.2 270.5 92.85Q264.5 89.5 261.1 83.6Q257.7 77.7 257.7 70Q257.7 62.2 261.15 56.3Q264.6 50.4 270.6 47.1Q276.6 43.8 284.5 43.8Q291.6 43.8 297.3 47.2Q303 50.6 306.35 57.3Q309.7 64 309.7 74L273.9 74Q274.4 78.3 277.45 80.85Q280.5 83.4 284.7 83.4Q288.4 83.4 290.95 81.75Q293.5 80.1 294.5 77.6L308.3 82.3Q306.3 87 302.65 90.1Q299 93.2 294.3 94.7Q289.6 96.2 284.3 96.2ZM274.3 63.6L293.4 63.6Q293 60.6 291.5 58.85Q290 57.1 288 56.35Q286 55.6 284 55.6Q282.1 55.6 280 56.35Q277.9 57.1 276.35 58.85Q274.8 60.6 274.3 63.6ZM329.5 95L313.9 95L313.9 45L329.5 45L329.5 54.3Q332.6 49.6 337.4 47.2Q342.2 44.8 347.2 44.8L347.2 60Q342.6 60 338.55 61Q334.5 62 332 64.05Q329.5 66.1 329.5 69.3L329.5 95Z";
const SEAM = "M73.05 48.69Q77.05 74.12 95.89 91.66M79.01 46.38Q83.11 70.9 101.15 88.01";
const STITCHES = "M70.52 51.11Q74.64 75.4 92.48 92.4M81.98 46.49Q86.23 69.24 102.71 85.49";
const FOOTBALL_PATCHES =
  "M140.6 61.36L148.82 67.33L145.68 76.99L135.52 76.99L132.38 67.33ZM146.2 45.23L147.85 50.32L140.6 55.59L133.35 50.32L135 45.23L136.19 44.97L138.39 44.68L140.6 44.59L142.81 44.68L145.01 44.97ZM165.9 67.66L161.56 70.82L154.3 65.55L157.07 57.02L162.44 57.02L162.61 57.29L163.63 59.26L164.48 61.31L165.15 63.42L165.63 65.59ZM150.63 93.33L146.3 90.18L149.07 81.66L158.03 81.66L159.69 86.75L158.57 87.97L156.94 89.47L155.18 90.82L153.31 92.01L151.34 93.03ZM121.51 86.75L123.17 81.66L132.13 81.66L134.9 90.18L130.57 93.33L129.86 93.03L127.89 92.01L126.02 90.82L124.26 89.47L122.63 87.97ZM118.76 57.02L124.13 57.02L126.9 65.55L119.64 70.82L115.3 67.66L115.57 65.59L116.05 63.42L116.72 61.31L117.57 59.26L118.59 57.29Z";
const FOOTBALL_SPOKES =
  "M140.6 61.36L140.6 53.58M148.82 67.33L156.21 64.93M145.68 76.99L150.25 83.28M135.52 76.99L130.95 83.28M132.38 67.33L124.99 64.93";

export const WORDMARK_RATIO = 352.6 / 93;

export function Wordmark({ className }: { className?: string }) {
  return (
    <svg viewBox="-2 25 352.6 93" className={className} aria-hidden="true">
      <path fill="currentColor" d={LETTERS} />
      <circle cx={84.8} cy={70} r={25.41} style={{ fill: "var(--logo-ball, #0a6b45)" }} />
      <g fill="none" style={{ stroke: "var(--logo-seam, #ffffff)" }}>
        <path strokeWidth={2.16} d={SEAM} />
        <path strokeWidth={3.46} strokeDasharray="1.78 3.3" d={STITCHES} />
      </g>
      <circle cx={140.6} cy={70} r={25.41} fill="currentColor" />
      <path d={FOOTBALL_PATCHES} style={{ fill: "var(--logo-patch, #ffffff)" }} />
      <path
        d={FOOTBALL_SPOKES}
        fill="none"
        strokeWidth={1.78}
        style={{ stroke: "var(--logo-patch, #ffffff)" }}
      />
    </svg>
  );
}

export function wordmarkImage(colors: { ink: string; ball: string; line: string }) {
  const { ink, ball, line } = colors;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 25 352.6 93"><path fill="${ink}" d="${LETTERS}"/><circle cx="84.8" cy="70" r="25.41" fill="${ball}"/><g fill="none" stroke="${line}"><path stroke-width="2.16" d="${SEAM}"/><path stroke-width="3.46" stroke-dasharray="1.78 3.3" d="${STITCHES}"/></g><circle cx="140.6" cy="70" r="25.41" fill="${ink}"/><path fill="${line}" d="${FOOTBALL_PATCHES}"/><path fill="none" stroke="${line}" stroke-width="1.78" d="${FOOTBALL_SPOKES}"/></svg>`;
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}

export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <rect width={100} height={100} rx={22.37} fill="#0a6b45" />
      <path
        d="M37.12 23.32L55.06 51.84M73.92 23.32L50.92 64.72C47.24 71.16 41.72 76.68 34.36 76.68C29.76 76.68 27 73.92 26.08 70.24"
        fill="none"
        stroke="#ffffff"
        strokeWidth={10.58}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={38.59} cy={61.04} r={6.62} fill="#c8f25a" />
      <g fill="none" stroke="#0a6b45">
        <path
          strokeWidth={0.56}
          d="M34.6 56.11Q37 62.15 41.86 66.48M36.05 55.23Q38.43 61.15 43.18 65.41"
        />
        <path
          strokeWidth={0.9}
          strokeDasharray="0.46 0.86"
          d="M34.06 56.85Q36.41 62.57 40.98 66.73M36.85 55.12Q39.15 60.65 43.56 64.71"
        />
      </g>
    </svg>
  );
}
