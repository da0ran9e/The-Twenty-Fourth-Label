// When things happen in the film, in seconds. The scenes take their timing from here, so the music can be written to it.
export const BEATS = {
  // a. the post office, three minutes to midnight
  clock: 0, room: 3, notebookShut: 5, glovesOff: 6.2, circle: 8.6, me: 9.9, circleAgain: 10.8, turn: 11.8, herBack: 13.4,
  brush1: 14.4, brush2: 15.1, brush3: 15.8, peel: 18, gives: 19.8, reads: 21, looksUp: 23, heldBreath: 24, snort: 26.4, everybody: 27.2, midnight: 28.2,
  box: 31.5, ceiling: 33.4, capOn: 35, itFits: 36.2,
  // b. the cutting, dawn
  dawn: 39.5, pinkLight: 48, whistle: 49.4,
  // c. the train
  train: 51.5, compartment: 55, writes: 58.5, stops: 60.5, twoWords: 63.5,
  // d. the street, Christmas morning
  street: 69, atTheDoor: 75, knock: 76.2, doorOpens: 77.6, theHat: 79.8, triesNotTo: 82.4, holdsOut: 84.4, armsUndone: 86, hug: 86.8, hisArms: 89.6,
  // e. the label
  label: 92, end: 101
};
/** The drum in the cutting: one stroke every STROKE seconds from BEATS.dawn until the pink light. */
export const STROKE = .62;
