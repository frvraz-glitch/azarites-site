// Programme weeks for Move (15 Nov 2026). Gentle progressions of the kind widely used for beginners (build volume slowly,
// repeat a week if you need to). Progression wording is general advice, marked for Emetiel to grade. Verses are drafts for Sefiel.
// Each week: sessions per week, a target, a Scripture to carry, and for run/walk the intervals [runSec, walkSec, reps].
export const PROGRAMMES = {
  walk: {
    name: 'Walk and Pray · 4 weeks', plan: 'walk', for: 'A first month of walking with God.', type: 'Walk',
    weeks: [
      { n: 1, sessions: 4, min: 15, note: 'Easy pace. You can talk the whole way.', verse: 'Psalm 121:1-2' },
      { n: 2, sessions: 4, min: 20, note: 'Same pace, a little longer. Pray as you go.', verse: 'Isaiah 40:31' },
      { n: 3, sessions: 5, min: 25, note: 'Add one more day. Brisk, still able to talk.', verse: 'Psalm 19:1' },
      { n: 4, sessions: 5, min: 30, note: 'Thirty minutes. Thank Him for how far you have come.', verse: 'Micah 6:8' },
    ],
  },
  runwalk: {
    name: 'Run and Walk · 6 weeks', plan: 'walk', for: 'Build up to running slowly, with walking breaks.', type: 'Run',
    weeks: [
      { n: 1, sessions: 3, min: 20, run: [60, 120, 6], note: 'Run one minute easy, walk two. Six rounds.', verse: 'Hebrews 12:1-2' },
      { n: 2, sessions: 3, min: 21, run: [90, 120, 6], note: 'Run ninety seconds, walk two minutes.', verse: 'Psalm 18:32-33' },
      { n: 3, sessions: 3, min: 24, run: [120, 120, 6], note: 'Two minutes running, two walking.', verse: 'Isaiah 40:31' },
      { n: 4, sessions: 3, min: 25, run: [180, 90, 6], note: 'Three minutes running, ninety seconds walking.', verse: 'Proverbs 3:5-6' },
      { n: 5, sessions: 3, min: 26, run: [300, 120, 4], note: 'Five minutes running, two walking.', verse: 'Colossians 3:23' },
      { n: 6, sessions: 3, min: 27, run: [480, 120, 3], note: 'Eight minutes running, two walking.', verse: 'Psalm 119:32' },
    ],
  },
};
// Scripture cues spoken during a guided walk or run (short, KJV, public domain).
export const CUES = ['Psalm 121:1-2', 'Psalm 23:1-3', 'Isaiah 40:31', 'Micah 6:8', 'Psalm 118:24', 'Proverbs 3:5-6', 'Psalm 19:1', 'Colossians 3:23'];
