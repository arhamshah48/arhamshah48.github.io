// The tune on the homepage: an original, in C major, with a light café swing. Change it here and nothing else has to change.
// Each melody note is [pitch, beat]. Pitch 60 is middle C and beats count from 0 to 3.5 within a bar.
export const SECONDS_PER_BEAT = 0.54;

// The two bass notes and the three notes above them.
export const CHORDS = {
  C: [[48, 43], [55, 59, 64]],
  C6: [[48, 43], [57, 60, 64]],
  Am: [[45, 52], [55, 60, 64]],
  A7: [[45, 49], [55, 61, 64]],
  Dm: [[50, 45], [57, 60, 65]],
  Em: [[52, 47], [55, 59, 62]],
  F: [[41, 48], [57, 60, 64]],
  G: [[43, 50], [53, 59, 64]]
};

const ANSWER = [
  { chords: ['C'], melody: [[67, 0], [69, 0.5], [72, 1], [76, 2.5], [74, 3], [72, 3.5]] },
  { chords: ['Em', 'A7'], melody: [[71, 0], [74, 1.5], [73, 2], [76, 2.5]] },
  { chords: ['Dm', 'G'], melody: [[77, 0], [76, 0.5], [74, 1], [72, 1.5], [71, 2], [74, 2.5], [67, 3]] },
  { chords: ['C6'], melody: [[72, 0], [67, 2], [69, 2.5], [72, 3]] }
];

// Sixteen bars: a question, its answer, a middle part and the answer again.
export const BARS = [
  { chords: ['C'], melody: [[67, 0], [69, 0.5], [72, 1], [76, 2.5], [74, 3], [72, 3.5]] },
  { chords: ['Am'], melody: [[69, 0], [72, 1.5], [69, 2], [67, 2.5]] },
  { chords: ['Dm'], melody: [[69, 0], [72, 0.5], [74, 1], [77, 2.5], [76, 3], [74, 3.5]] },
  { chords: ['G'], melody: [[71, 0], [74, 1.5], [71, 2], [69, 2.5], [67, 3]] },
  ...ANSWER,
  { chords: ['F'], melody: [[76, 0], [77, 0.5], [81, 1], [79, 2.5], [77, 3]] },
  { chords: ['Em'], melody: [[79, 0], [76, 1.5], [71, 2], [74, 2.5]] },
  { chords: ['Dm'], melody: [[74, 0], [76, 0.5], [77, 1], [76, 2.5], [74, 3]] },
  { chords: ['G'], melody: [[74, 0], [71, 1.5], [67, 2], [69, 2.5], [71, 3]] },
  ...ANSWER
];
