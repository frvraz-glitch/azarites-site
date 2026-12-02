// Field: the Vision Statement and the year's SMART goals. Moved here from Studio's Vision tab (16 Nov 2026).
// Every client starts blank (one empty card per pillar). Nothing personal ships in the app: the published link is
// open to anyone who has it. Aziel's own goals live in private/aziel-field-goals.json (never published, never in SHELL);
// he loads them once per device with "Load goals from a file". Goals live in state.field.nye.list.

// The next New Year's Day after today, as YYYY-MM-DD.
export const nextNYE = (d = new Date()) => `${d.getFullYear() + 1}-01-01`;

export const HOLD = 'If the Lord is willing, we will live and do this or that. (James 4:15, BSB)';

export const EMOJI = { faith: '✝️', fitness: '💪', family: '🏡', field: '🧭', frame: '🛡️' };
// 17 Nov 2026: Frame added; order matches the rest of the app (Faith, Fitness, Frame, Field, Family).
export const STARTER_PILLARS = ['faith', 'fitness', 'frame', 'field', 'family'];

// Example SMART goals, three per pillar, to give clients a starting idea. "Use this" fills a new card they can edit.
// [title, kind, target, unit, first step]
export const GOAL_IDEAS = {
  faith: [
    ['Read the whole New Testament by 31 December', 'count', 260, 'chapters', 'Read Matthew 1 tomorrow morning before my phone'],
    ['Pray for 15 minutes, 5 mornings a week, for 12 weeks', 'count', 60, 'mornings', 'Set a 6:30 am alarm labelled "Prayer"'],
    ['Memorise 12 verses this year, one a month', 'count', 12, 'verses', 'Write Romans 8:1 on a card and keep it in my pocket'],
  ],
  fitness: [
    ['Walk or run 150 minutes every week for 12 weeks', 'count', 12, 'weeks', 'Put three 50-minute walks in my calendar this week'],
    ['Run 5 km without stopping by 1 March', 'steps', null, '', 'Start week 1 of the run/walk programme'],
    ['Bring my waist down from 96 to 90 cm by June', 'down', 90, 'cm', 'Measure on Sunday and cut drinks with sugar'],
  ],
  frame: [
    ['Be in bed by 10:30 pm, 5 nights a week, for 8 weeks', 'count', 40, 'nights', 'Phone on charge outside the bedroom tonight'],
    ['Book and attend 6 sessions with a counsellor or pastor by April', 'count', 6, 'sessions', 'Ask my GP for a mental health plan this week'],
    ['Do one Thought swap or Transform, 3 times a week, for 8 weeks', 'count', 24, 'swaps', 'Do one tonight on the thought that kept coming back today'],
  ],
  field: [
    ['Launch my offer and sign 5 paying clients by 30 June', 'count', 5, 'clients', 'Write the one-line offer and send it to 3 people'],
    ['Finish a certificate or course by 31 October', 'steps', null, '', 'Enrol and block two study hours each week'],
    ['Save $5,000 for an emergency fund by December', 'count', 5000, '$', 'Set up an automatic weekly transfer on payday'],
  ],
  family: [
    ['Have one intentional catch-up with each family member every month', 'count', 12, 'months', 'Text Mum to book coffee this week'],
    ['Meet with a friend weekly for accountability, 40 weeks this year', 'count', 40, 'weeks', 'Ask one friend this week to meet on Thursdays'],
    ['Serve at church or in my community twice a month', 'count', 24, 'times', 'Ask my pastor where help is needed'],
  ],
};

// kind: 'count' (now / target, higher is better), 'down' (start → target, lower is better), 'steps' (checklist).
export const KINDS = { count: 'A number to reach', down: 'A number to bring down', steps: 'A list of steps' };

export const blankGoal = (p, id) => ({ id, p, e: EMOJI[p] || '🎯', title: '', kind: 'count', target: null, unit: '', s: '', m: '', next: '', steps: [] });
