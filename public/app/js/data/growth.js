// Growth (merged from the Studio's Growth screen, Nov 2026): the WHO-5 wellbeing check and weekly invitations.
// The other Growth parts already live in Coach (Ebenezer stones never taken away, Rhythm, the faces card, the
// monthly Alignment Audit), so they were not copied. Scripture is shown as references that open the in-app Bible.

// WHO-5 Wellbeing Index (World Health Organization, free to use). Item wording kept exactly: changing it breaks
// the validation. Recall window is the last two weeks, so the check comes round every 14 days.
// Evidence: Topp CW et al. (2015) "The WHO-5 Well-Being Index: a systematic review of the literature",
// Psychother Psychosom 84:167–176. Level: systematic review. A screening aid, never a diagnosis. [Evidence: verify]
export const WHO5 = [
  'I have felt cheerful and in good spirits',
  'I have felt calm and relaxed',
  'I have felt active and vigorous',
  'I woke up feeling fresh and rested',
  'My daily life has been filled with things that interest me',
];
export const WHO5_SCALE = ['At no time', 'Some of the time', 'Less than half of the time', 'More than half of the time', 'Most of the time', 'All of the time'];
export const WHO5_EVERY = 14;
// Raw 0–25 × 4 = 0–100. 50 or below suggests low wellbeing; 28 or below suggests checking for depression (Topp 2015).
export const who5Band = s => s <= 28 ? 'low' : s <= 50 ? 'quiet' : 'steady';

// Invitations: one small practice per face each week. Offered, not demanded; serving, not proving.
// [Scripture: verify each reference in context]
export const INVITATIONS = {
  spirit: [
    { id: 'sp-gospel', t: 'Read one Gospel chapter slowly, twice, and write the line that stopped you', ref: 'John 5:39-40' },
    { id: 'sp-psalm23', t: 'Pray Psalm 23 aloud, one phrase at a time', ref: 'Psalm 23:1-6' },
    { id: 'sp-first', t: 'Give God the first ten minutes, before the phone', ref: 'Mark 1:35' },
    { id: 'sp-thanks', t: 'Write down three ways God provided this week', ref: '1 Thessalonians 5:18' },
  ],
  soul: [
    { id: 'so-fear', t: 'Name one fear on paper and bring it to God in prayer', ref: 'Philippians 4:6-7' },
    { id: 'so-evening', t: 'Keep one evening phone-free', ref: 'Psalm 46:10' },
    { id: 'so-teach', t: 'Learn one thing for 30 minutes, then teach it to someone', ref: 'Proverbs 9:9' },
    { id: 'so-lie', t: 'Name one lie you have believed and write the truth beside it', ref: 'John 8:31-32' },
  ],
  soma: [
    { id: 'sm-walk', t: 'Take a 30-minute walk outside in daylight', ref: '1 Corinthians 6:19-20' },
    { id: 'sm-bed', t: 'Be in bed by your planned bedtime on three nights', ref: 'Psalm 127:2' },
    { id: 'sm-cook', t: 'Cook one whole-food meal and share it', ref: 'Acts 2:46' },
    { id: 'sm-sabbath', t: 'Keep the Sabbath as rest, not a catch-up day', ref: 'Mark 2:27' },
  ],
  social: [
    { id: 'sc-thanks', t: 'Write a thank-you message to someone who helped you', ref: 'Philippians 1:3' },
    { id: 'sc-pray', t: 'Ask a brother or sister how you can pray for them, then pray with them', ref: 'Galatians 6:2' },
    { id: 'sc-hidden', t: 'Serve someone this week where no one will see it', ref: 'Matthew 6:3-4' },
    { id: 'sc-call', t: 'Call a family member you haven\'t spoken to in a month', ref: 'Romans 12:10' },
  ],
  steward: [
    { id: 'st-one', t: 'Finish your One Thing three days this week', ref: 'Colossians 3:23-24' },
    { id: 'st-money', t: 'Look at last week\'s spending and give thanks for every provision', ref: 'Luke 16:10' },
    { id: 'st-gift', t: 'Use one gift God gave you to serve someone else', ref: '1 Peter 4:10' },
    { id: 'st-plan', t: 'Plan next week\'s three most important tasks before Sunday night', ref: 'Proverbs 16:3' },
  ],
};
export const FACES = [['spirit', 'Spirit'], ['soul', 'Soul'], ['soma', 'Body'], ['social', 'People'], ['steward', 'Steward']];
