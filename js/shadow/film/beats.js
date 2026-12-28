// When things happen in the film, in seconds of its own clock.
export const BEATS = {
  // a. the post office, three minutes to midnight
  clock: 0, room: 3, notebookShut: 5, glovesOff: 6.2, circle: 8.6, me: 9.9, circleAgain: 10.8, turn: 11.8, herBack: 13.4,
  brush1: 14.4, brush2: 15.1, brush3: 15.8, peel: 18, gives: 19.8, reads: 21, looksUp: 23, heldBreath: 24, snort: 26.4, everybody: 27.2, midnight: 28.6,
  box: 31.5, ceiling: 33.4, capOn: 35, itFits: 36.2,
  // b. the cutting, dawn
  dawn: 39.5, pinkLight: 48, whistle: 49.4,
  // c. the train
  train: 51.5, compartment: 55, writes: 58.5, stops: 60.5, twoWords: 63.5,
  // d. the street, Christmas morning
  street: 69, atTheDoor: 75, knock: 76.2, doorOpens: 77.6, theHat: 79.8, triesNotTo: 82.4, holdsOut: 84.4, armsUndone: 86, hug: 86.8, hisArms: 89.6,
  // e. the label
  label: 92, end: 102.5
};
/** The drum in the cutting beats every STROKE seconds from BEATS.dawn until the pink light, the church clock every STRIKE seconds from midnight: one beat of the music and two. */
export const STROKE = 8.5 / 12, STRIKE = 1.52;
/** The music keeps one tempo, bars of three seconds from 2.8 on, and is not cut to the pictures. It is the clock of the pictures that gives way a little, so that what matters falls on a bar line or at least on a beat:
 *  [second in the music, second in the film]. */
const MEET = [[0, 0], [2.8, BEATS.room], [11.8, BEATS.turn], [14.05, BEATS.brush1], [15.55, BEATS.brush3], [17.8, BEATS.peel], [20.8, BEATS.reads], [23.8, BEATS.heldBreath], [26.8, BEATS.everybody], [28.3, BEATS.midnight], [35.8, BEATS.itFits], [38.8, BEATS.dawn], [47.8, BEATS.pinkLight], [50.8, BEATS.train],
  [54.55, BEATS.compartment], [58.3, BEATS.writes], [60.55, BEATS.stops], [63.55, BEATS.twoWords], [68.8, BEATS.street], [74.8, BEATS.atTheDoor], [76.3, BEATS.knock], [77.8, BEATS.doorOpens], [83.8, BEATS.holdsOut], [86.8, BEATS.hug], [89.8, BEATS.hisArms], [92.8, BEATS.label], [104.5, BEATS.end]];
/** Which second of the film belongs to that second of the music. */
export const pictured = s => { let i = 1; while (i < MEET.length - 1 && s > MEET[i][0]) i++; const [a, x] = MEET[i - 1], [b, y] = MEET[i]; return x + (y - x) * (s - a) / (b - a); };
