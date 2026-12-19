// LANTERN POST — mission table and flight constants (one job: data).
// The twist: fuel always drains; only a glowing ring refills the tank,
// so the route itself IS the fuel.

export const PLANE = {
  stallSpeed: 24,        // m/s — below this the nose drops and you sink
  maxSpeed: 92,
  cruiseSpeed: 56,
  startSpeed: 54,
  startAlt: 150,
  fuelMax: 100,
  ringRefill: 24,
  hullMax: 100,
  parcels: 3,
};

export const MISSIONS = [
  {
    id: 'morning', name: 'MORNING POST', sub: 'First route · gentle air',
    rings: 5, ringRadius: 58, wind: 0, gust: 0, startFuel: 62,
    leg: 760, turn: 0.42, timePar: 100, sky: 'morning',
    brief: 'Five fat rings over the home islands. Learn the throttle, land the mail.',
  },
  {
    id: 'crosswind', name: 'CROSSWIND COURIER', sub: 'Gusts · tighter rings',
    rings: 7, ringRadius: 46, wind: 5.5, gust: 7, startFuel: 56,
    leg: 820, turn: 0.58, timePar: 135, sky: 'noon',
    brief: 'Seven rings and a crosswind that shoves you off the line. Crab into it.',
  },
  {
    id: 'dusk', name: 'DUSK LANTERN RUN', sub: 'Last light · narrow rings',
    rings: 9, ringRadius: 37, wind: 7.5, gust: 10, startFuel: 52,
    leg: 860, turn: 0.66, timePar: 175, sky: 'dusk',
    brief: 'Nine lantern rings at last light. Low tank, narrow gates, one lit strip.',
  },
];

export const SKIES = {
  morning: { top: '#2e7fd9', mid: '#7ec8f2', low: '#dff4ff', sun: '#fff3b0', sunX: 0.78, sunY: 0.16,
             sea: '#1593b8', seaDeep: '#0b6e96', sand: '#f4dc9a', grass: '#3fae5a', grassHi: '#63c96f', rock: '#8a7a63' },
  noon:    { top: '#1f6fd0', mid: '#63b8ee', low: '#d8f2ff', sun: '#ffffff', sunX: 0.5, sunY: 0.1,
             sea: '#0f8fb4', seaDeep: '#0a6790', sand: '#f6e2a4', grass: '#35a355', grassHi: '#5cc468', rock: '#84745e' },
  dusk:    { top: '#3b3f7d', mid: '#c65d7b', low: '#ffb36b', sun: '#ffdf8e', sunX: 0.22, sunY: 0.34,
             sea: '#2a6d96', seaDeep: '#1c4f78', sand: '#eec98f', grass: '#2f8a52', grassHi: '#4cab66', rock: '#6f5f52' },
};

export const GRADES = ['S', 'A', 'B', 'C', 'D'];
export function gradeFor(score, mission) {
  const expected = (mission ? mission.rings * 90 : 450) + 430;
  if (score >= expected + 90) return 'S';
  if (score >= expected - 40) return 'A';
  if (score >= expected - 170) return 'B';
  if (score >= expected - 320) return 'C';
  return 'D';
}
