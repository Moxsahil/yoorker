import { HERE, VENUES } from "../data";
import { Nav } from "../nav";
import { Icon, Page } from "../ui";
import { Results } from "./results";

const FILTERS: { label: string; on?: boolean; caret?: boolean; img?: string }[] = [
  { label: "All sports", caret: true },
  { label: "Tonight, 6–7 PM", caret: true },
  { label: "Open now", on: true },
  { label: "Floodlit" },
  { label: "Under ₹1,500" },
  { label: "Parking" },
  { label: "5-a-side" },
];

export default function ExplorePage() {
  return (
    <Page>
      <Nav
        active="explore"
        query={`Tonight near ${HERE.area}`}
        meta={`${VENUES.filter((v) => !v.full).length} venues open · 6–7 PM`}
      />
      <div className="y-filterbar">
        <button type="button" className="y-chip y-chip--strong">
          <Icon name="sliders" size={18} />
          Filters
          <span className="y-count y-count--inline">1</span>
        </button>
        <span className="y-vr" />
        {FILTERS.map((f) => (
          <button key={f.label} type="button" className={`y-chip${f.on ? " is-on" : ""}`}>
            {f.img && <img src={f.img} alt="" />}
            {f.label}
            {f.caret && <Icon name="down" size={14} stroke={2.2} />}
          </button>
        ))}
      </div>
      <Results />
    </Page>
  );
}
