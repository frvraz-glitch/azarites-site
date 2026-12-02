// Fitness, rest and fuel: simple starting plans and habits for beginners.
// Evidence notes: WHO 2020 physical activity guidelines (150–300 min of moderate activity a week, plus muscle-strengthening
// on 2 or more days). Sleep and nutrition habits below are general, widely recommended basics, not medical advice.

export const MOVE_PLANS = {
  walk: {
    name: 'Walk and Pray', level: 'Easiest start', perWeek: '5 walks, 20–30 min',
    about: 'Brisk walking most days. Use the time to pray, listen to Scripture or call a friend.',
    week: [
      ['Walk', '20–30 min brisk walk. You can talk, but you can\'t sing.'],
      ['Walk', '20–30 min. Pray for one person for each block you pass.'],
      ['Rest', 'Gentle stretching, or a slow walk.'],
      ['Walk', '20–30 min. Listen to a chapter of Scripture.'],
      ['Walk', '20–30 min with a friend or family member.'],
      ['Rest', 'Rest, or play outside.'],
      ['Sabbath', 'Rest and worship.'],
    ],
  },
  home: {
    name: 'Home Strength', level: 'No equipment', perWeek: '3 strength days + 2 walks',
    about: 'A 20-minute circuit at home three times a week, with walks in between. Do 2–3 rounds and rest a minute between rounds.',
    circuit: [
      ['Squat to a chair', '10–15', 'Sit back until you touch the chair, then stand tall.'],
      ['Push-up (wall, bench or knees)', '8–12', 'Body in a straight line, lower your chest slowly.'],
      ['Glute bridge', '12–15', 'Lie on your back, drive through your heels, squeeze at the top.'],
      ['Reverse lunge', '8 each leg', 'Step back, lower gently, push through the front foot.'],
      ['Bird dog', '8 each side', 'On hands and knees, reach the opposite arm and leg long.'],
      ['Plank', '20–40 s', 'Elbows under shoulders, body straight, breathe.'],
    ],
    week: [
      ['Strength', 'Home circuit, 2–3 rounds.'],
      ['Walk', '20–30 min brisk walk.'],
      ['Strength', 'Home circuit, 2–3 rounds.'],
      ['Walk', '20–30 min brisk walk.'],
      ['Strength', 'Home circuit, 2–3 rounds.'],
      ['Play', 'Something active you enjoy.'],
      ['Sabbath', 'Rest and worship.'],
    ],
  },
  gym: {
    name: 'Gym Basics', level: 'With a gym', perWeek: '3 full-body superset days + walks',
    about: 'Three full-body days a week (A, B and C), every one built from supersets: do a move, go straight to its partner, then rest. The pairs work different muscles, so you do the same work in less time. 2–3 sets of 8–12 reps, stop each set with about two good reps left, and add a little weight when every set feels easy.',
    // Supersets (16 Nov 2026): each pair works non-competing muscles (lower + upper, push + pull) so one rests while the other works.
    // Evidence: paired/antagonist supersets are associated with similar training volume in less session time than straight sets
    // (e.g. reviews on resistance-training time efficiency, Iversen et al. 2021, Sports Medicine). Claims marked for Emetiel to grade.
    // Each day: three supersets of [move, reps, cue] pairs. Pick moves near each other so you keep your station.
    days: {
      A: { name: 'Squat and press', supersets: [
        [['Goblet squat or leg press', '3 × 8–12', 'Chest up, knees track over toes.'], ['Lat pulldown', '3 × 8–12', 'Pull elbows down to your sides.']],
        [['Dumbbell bench press', '3 × 8–12', 'Shoulder blades back, lower with control.'], ['Seated cable row', '3 × 8–12', 'Tall chest, squeeze shoulder blades.']],
        [['Plank', '2 × 30 s', 'Elbows under shoulders, brace and breathe.'], ['Dumbbell curl', '2 × 10–12', 'Elbows still at your sides, lower slowly.']],
      ] },
      B: { name: 'Hinge and overhead', supersets: [
        [['Romanian deadlift (dumbbells)', '3 × 8–12', 'Soft knees, push hips back, flat back.'], ['Dumbbell shoulder press', '3 × 8–12', 'Press up without arching your back.']],
        [['Split squat', '3 × 8 each leg', 'Long stance, lower straight down, push through the front foot.'], ['One-arm dumbbell row', '3 × 10 each arm', 'Hand on a bench, pull the elbow to your hip.']],
        [['Side plank', '2 × 20 s each side', 'Hips high, body in a straight line.'], ['Band or cable face pull', '2 × 12–15', 'Pull to your eyes, elbows high.']],
      ] },
      C: { name: 'Legs and incline', supersets: [
        [['Leg press', '3 × 10–12', 'Feet shoulder-width, lower until hips stay down, press through heels.'], ['Incline dumbbell press', '3 × 8–12', 'Bench on a low incline, lower to the upper chest.']],
        [['Hip thrust or glute bridge', '3 × 10–12', 'Drive through your heels, squeeze at the top.'], ['Assisted pull-up or lat pulldown', '3 × 6–10', 'Full hang to chin over, no swinging.']],
        [['Dead bug', '2 × 8 each side', 'Low back pressed down, move slowly.'], ['Farmer carry', '2 × 30–40 m', 'Heavy dumbbells, tall posture, small steps.']],
      ] },
    },
    week: [
      ['Strength', 'Day A · Squat and press. Three supersets, about 40 min.', 'A'],
      ['Walk', '30 min brisk walk.'],
      ['Strength', 'Day B · Hinge and overhead. Three supersets, about 40 min.', 'B'],
      ['Walk', '30 min brisk walk.'],
      ['Strength', 'Day C · Legs and incline. Three supersets, about 40 min.', 'C'],
      ['Play', 'Sport, hike, swim or bike.'],
      ['Sabbath', 'Rest and worship.'],
    ],
  },
  vtaper: {
    name: 'Shoulders and Back Focus', level: 'With a gym, some experience', perWeek: '3 full-body superset days + walks',
    about: 'Three full-body days (A, B and C) in supersets, with extra weekly sets for the side and rear shoulders and the lats, and legs and trunk kept in every week. Results vary with build, genes and body fat; stop each set a rep or two before failure, rest about 90 seconds after each pair, and check with your GP or physio first if you have a shoulder or back injury.',
    // Added 30 Nov 2026 beside Gym Basics (which stays the beginner plan). Same data shape, same guided player.
    // Weekly hard sets (direct): lats 9 pulldown/pull-up + 9 rows; side delts 9 raises + 6 presses; rear delts 9; chest 6; quads 9; hamstrings 6; glutes 6+; trunk 6.
    // Evidence is in Brain/6 Build/Coaching/Research - Shoulders and Back Focus Plan 2026-11-30.md (volume, frequency, rep range, proximity to failure, supersets,
    // rest are meta-analyses; exercise choice for deltoids and lats is mostly EMG, lower level). Marked for Emetiel's check.
    days: {
      A: { name: 'Pulldown and squat', supersets: [
        [['Lat pulldown', '3 × 8–12', 'Chest up, pull elbows down to your sides.'], ['Dumbbell shoulder press', '3 × 8–12', 'Press up without arching your back.']],
        [['Leg press or goblet squat', '3 × 8–12', 'Feet shoulder-width, lower with control.'], ['Chest-supported row', '3 × 8–12', 'Chest on the pad, pull elbows back and down.']],
        [['Dumbbell lateral raise', '3 × 12–15', 'Soft elbows, lift to shoulder height, lower slowly.'], ['Seated leg curl', '3 × 10–12', 'Slow lower, hips pressed into the seat.']],
        [['Reverse fly (dumbbell or machine)', '3 × 12–15', 'Lead with the elbows, chest still.'], ['Plank', '2 × 30 s', 'Elbows under shoulders, brace and breathe.']],
      ] },
      B: { name: 'Pull-up and hinge', supersets: [
        [['Assisted pull-up or pull-up', '3 × 6–10', 'Full hang to chin over, no swinging.'], ['Dumbbell bench press', '3 × 8–12', 'Shoulder blades back, lower with control.']],
        [['Romanian deadlift (dumbbells)', '3 × 8–12', 'Soft knees, push hips back, flat back.'], ['One-arm cable or dumbbell row', '3 × 10 each arm', 'Pull the elbow to your hip.']],
        [['Cable or dumbbell lateral raise', '3 × 12–15', 'Lift to shoulder height, no shrugging.'], ['Split squat', '3 × 8 each leg', 'Long stance, lower straight down.']],
        [['Band or cable face pull', '3 × 12–15', 'Pull to your eyes, elbows high.'], ['Side plank', '2 × 20 s each side', 'Hips high, body in a straight line.']],
      ] },
      C: { name: 'Press and row', supersets: [
        [['Lat pulldown, neutral or underhand grip', '3 × 8–12', 'Tall chest, pull to your upper chest.'], ['Leg press', '3 × 10–12', 'Press through heels, keep hips down.']],
        [['Seated dumbbell overhead press', '3 × 8–12', 'Ribs down, press just in front of your ears.'], ['Seated cable row', '3 × 10–12', 'Tall chest, squeeze shoulder blades.']],
        [['Cable lateral raise', '3 × 12–15', 'Lift out to the side, lower slowly.'], ['Hip thrust or glute bridge', '3 × 10–12', 'Drive through your heels, squeeze at the top.']],
        [['Incline dumbbell press', '3 × 8–12', 'Low incline, lower to the upper chest.'], ['Dead bug', '2 × 8 each side', 'Low back pressed down, move slowly.']],
      ] },
    },
    week: [
      ['Strength', 'Day A · Pulldown and squat. Four supersets, about 45 min.', 'A'],
      ['Walk', '30 min brisk walk.'],
      ['Strength', 'Day B · Pull-up and hinge. Four supersets, about 45 min.', 'B'],
      ['Walk', '30 min brisk walk.'],
      ['Strength', 'Day C · Press and row. Four supersets, about 45 min.', 'C'],
      ['Play', 'Sport, hike, swim or bike.'],
      ['Sabbath', 'Rest and worship.'],
    ],
  },
};

export const MOVE_TYPES = ['Walk', 'Strength', 'Run', 'Bike', 'Swim', 'Sport', 'Stretch', 'Other'];

// Breathing with prayer. Each pattern: [label, seconds, kind] repeated.
export const BREATHS = {
  still: { name: 'Be still', why: 'Slow, even breathing (about 6 breaths a minute) to calm down and pray.', words: ['Be still', 'and know that I am God'], ref: 'Psalm 46:10',
    pattern: [['Breathe in', 5, 'inhale'], ['Breathe out', 5, 'exhale']], rounds: 18 },
  abba: { name: 'Abba, Father', why: 'A breath prayer from Romans 8:15. Steady and gentle.', words: ['Abba, Father', 'I belong to You'], ref: 'Romans 8:15',
    pattern: [['Breathe in', 4, 'inhale'], ['Breathe out', 6, 'exhale']], rounds: 15 },
  box: { name: 'Box breathing', why: 'Steadies you before something stressful.', words: ['The Lord is my shepherd', 'I shall not want'], ref: 'Psalm 23:1',
    pattern: [['Breathe in', 4, 'inhale'], ['Hold', 4, 'hold'], ['Breathe out', 4, 'exhale'], ['Hold', 4, 'hold']], rounds: 6 },
  sleep: { name: 'Wind down for sleep', why: 'Long, slow out-breaths to help you settle at night.', words: ['I will both lie down in peace', 'and sleep'], ref: 'Psalm 4:8',
    pattern: [['Breathe in', 4, 'inhale'], ['Breathe out', 8, 'exhale']], rounds: 10 },
};

export const SLEEP = [
  'Wake up at about the same time every day, even on weekends.',
  'Get outside in daylight soon after you wake.',
  'Put screens away 30–60 minutes before bed.',
  'Keep your room cool, dark and quiet.',
  'Keep caffeine to the morning.',
  'End the day by giving it back to God: thank Him and hand Him what\'s unfinished.',
];

export const FUEL = [
  ['Give thanks', 'Pause before you eat and thank God for your food.', '1 Timothy 4:4-5'],
  ['Drink water', 'Keep a bottle with you. Water first, before sugary drinks.', ''],
  ['Protein at each meal', 'Eggs, fish, meat, beans, yoghurt or tofu help you stay full and strong.', ''],
  ['Half a plate of plants', 'Fill half your plate with vegetables, salad or fruit.', ''],
  ['Mostly whole foods', 'Choose foods close to how God made them. Keep packaged snacks and sugary drinks occasional.', ''],
  ['Eat slowly', 'Sit down, eat without a screen, and stop when you\'re satisfied.', '1 Corinthians 10:31'],
];
