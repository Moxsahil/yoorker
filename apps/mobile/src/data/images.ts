import type { SportId, VenueId } from "./index";

export const PHOTOS: Record<VenueId, number[]> = {
  bfa: [
    require("../../assets/images/venues/bfa-1.webp"),
    require("../../assets/images/venues/bfa-2.webp"),
    require("../../assets/images/venues/bfa-3.webp"),
    require("../../assets/images/venues/bfa-4.webp"),
  ],
  kbt: [
    require("../../assets/images/venues/kbt-1.webp"),
    require("../../assets/images/venues/kbt-2.webp"),
    require("../../assets/images/venues/kbt-3.webp"),
    require("../../assets/images/venues/kbt-4.webp"),
  ],
  smh: [
    require("../../assets/images/venues/smh-1.webp"),
    require("../../assets/images/venues/smh-2.webp"),
    require("../../assets/images/venues/smh-3.webp"),
    require("../../assets/images/venues/smh-4.webp"),
  ],
  glp: [
    require("../../assets/images/venues/glp-1.webp"),
    require("../../assets/images/venues/glp-2.webp"),
    require("../../assets/images/venues/glp-3.webp"),
    require("../../assets/images/venues/glp-4.webp"),
  ],
  sky: [
    require("../../assets/images/venues/sky-1.webp"),
    require("../../assets/images/venues/sky-2.webp"),
    require("../../assets/images/venues/sky-3.webp"),
    require("../../assets/images/venues/sky-4.webp"),
  ],
  bsl: [
    require("../../assets/images/venues/bsl-1.webp"),
    require("../../assets/images/venues/bsl-2.webp"),
    require("../../assets/images/venues/bsl-3.webp"),
    require("../../assets/images/venues/bsl-4.webp"),
  ],
};

export const photo = (id: VenueId) => PHOTOS[id][0];

export const SPORT_IMG: Record<SportId, number> = {
  cricket: require("../../assets/images/sports/cricket.webp"),
  football: require("../../assets/images/sports/football.webp"),
  badminton: require("../../assets/images/sports/badminton.webp"),
  padel: require("../../assets/images/sports/padel.webp"),
  pickleball: require("../../assets/images/sports/pickleball.webp"),
  tennis: require("../../assets/images/sports/tennis.webp"),
  basketball: require("../../assets/images/sports/basketball.webp"),
  tabletennis: require("../../assets/images/sports/tabletennis.webp"),
};

export const MAP = {
  light: require("../../assets/images/map-light.webp"),
  dark: require("../../assets/images/map-dark.webp"),
};
export const LOGIN_HERO = require("../../assets/images/login.webp");
