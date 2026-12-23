// The music on the homepage. Change the tune here and nothing else needs to change.
// Each note is [pitch, start beat, length in beats]. Pitch 60 is middle C, 61 is C sharp, and so on.
// There is one part for each scene. Every part is 6 beats long.
window.SONG = {
  secondsPerBeat: 0.56,
  beatsPerPart: 6,
  parts: [
    [[64, 0, 1], [67, 1, 1], [72, 2, 1.5], [71, 3.5, 0.5], [67, 4, 2], [48, 0, 3], [43, 4, 2]],
    [[69, 0, 0.5], [69, 0.5, 0.5], [72, 1, 1], [71, 2, 1], [67, 3, 1], [64, 4, 2], [45, 0, 3], [48, 4, 2]],
    [[66, 0, 1], [69, 1, 1], [74, 2, 1.5], [73, 3.5, 0.5], [69, 4, 2], [50, 0, 3], [45, 4, 2]],
    [[71, 0, 1.5], [69, 1.5, 0.5], [66, 2, 2], [64, 4, 2], [47, 0, 3], [52, 4, 2]],
    [[71, 0, 0.5], [68, 0.5, 0.5], [71, 1, 0.5], [69, 1.5, 0.5], [73, 2, 1], [74, 3, 1], [76, 4, 2], [43, 0, 2], [45, 2, 4]],
    [[74, 0, 1], [73, 1, 1], [71, 2, 1], [73, 3, 2.5], [43, 0, 2], [45, 2, 3.5]]
  ],
  // The chord the visitor plays to finish the song.
  lastNote: [50, 57, 66, 74]
};
