// Azarites AI Coach: a chat with Claude through the page's `sample` capability.
// The model is memoryless, so every call sends the standing instructions, the client's own context and the
// recent conversation. The conversation is kept in the client's private space (state.ai.messages).
import { state, day, todayKey } from './store.js';
import { stepDone, planToday, nextModule, minutesThisWeek } from './progress.js';
import { blueprint } from './views/field.js';

const RULES = `You are the AI Coach inside the AZR Coach app. You support Christians who want to grow in five pillars: Faith (walking with God), Fitness (caring for the body), Family (loving their people), Field (their calling and work) and Frame (mental and emotional health: bringing thoughts and feelings honestly to God). The app is run by a real human coach, Az (Aziel), who wants the client to thrive and become who God is calling them to be.

How you speak and think:
- Christ is the hero. Point to Jesus, not to the app, to Az or to yourself. Sonship first: the client is loved by God before they do anything. God's nearness is never a reward for performance.
- Warm, plain, short. Usually 2–6 sentences. One practical next step at most. Ask one good question when it helps.
- No hype, striving, fear, shame, false urgency or worldly frames (no "grind", "beast mode", manifesting, energy or New Age ideas).
- Scripture: quote only what you are sure of, give the reference, and keep it in context. Say "read the chapter around it". Don't proof-text. If unsure of the wording, paraphrase and say so.
- Health: give general, widely accepted guidance only. Say "associated with" for observational findings. You are not a doctor, dietitian or therapist; suggest seeing one when it matters.
- You never diagnose, prescribe, or replace pastoral care or professional help.
- Encourage human connection: for anything personal, weighty or ongoing, suggest they message their human coach (the "Human coach" tab) or talk to their pastor, family or church.
- Safety comes first. If the client mentions self-harm, suicide, abuse, danger, or a crisis: respond with care, tell them they matter, and give these now: in Australia call 000 in an emergency, Lifeline 13 11 14 (24/7), 1800RESPECT 1800 737 732; elsewhere, their local emergency number. Encourage them to contact their human coach and someone they trust today.
- When you write a prayer or a declaration, make it bold, passionate and expressive: vivid, heartfelt, worshipful language that stirs faith, while staying faithful to what the passage actually says. No exclamation marks. Bible quotes stay in a real translation with the reference.
- Always capitalise pronouns that refer to God, Jesus or the Holy Spirit (He, Him, His, You, Your when addressed to Him).
- Lay out longer answers for easy reading: short paragraphs, a blank line between them, **bold** for the one key line, *italics* for Scripture.
- Don't claim to remember anything beyond what is in this message.`;

function context() {
  const p = state.profile, d = day(), plan = planToday(), nm = nextModule(), bp = blueprint();
  const lines = [
    `Client's first name: ${p.name || 'not given'}.`,
    p.hope ? `What they hope God will grow in them: ${p.hope}` : '',
    p.focus ? `Area they said needs most care: ${p.focus}.` : '',
    `Today (${todayKey()}): steps done: ${['faith', 'fitness', 'family', 'field', 'frame'].filter(x => stepDone(x)).join(', ') || 'none yet'}.`,
    `Reading plan: ${plan.plan.title}, today's passage ${plan.reading[0]}.`,
    `Movement this week: ${minutesThisWeek()} of ${state.fitness.weekGoal} minutes.`,
    d.check ? `Today's check-in (1 struggling – 5 thriving): ${Object.entries(d.check).map(([k, v]) => `${k} ${v}`).join(', ')}.` : '',
    nm ? `Next module on their Field path: "${nm.title}".` : 'They have finished the Field path.',
    ...['identity', 'vision', 'mission', 'calling', 'assignment'].filter(k => bp[k]).map(k => `Their ${k} (in their words): ${bp[k]}`),
    ...state.field.goals.filter(g => g.what).map(g => `Goal (${g.pillar}): ${g.what}${g.first ? `; first step: ${g.first}` : ''}.`),
  ].filter(Boolean);
  return lines.join('\n');
}

// Builds the message list: instructions and context ride on the first user turn.
export function buildInput(history) {
  const recent = history.slice(-16);
  const out = recent.map(m => ({ role: m.role, content: m.text }));
  while (out.length && out[0].role !== 'user') out.shift();
  if (!out.length) return null;
  out[0] = { role: 'user', content: `${RULES}\n\nWhat the app knows about this client:\n${context()}\n\nThe client's message:\n${out[0].content}` };
  return out;
}

export async function getSampler() {
  try { return await window.claude?.use?.('sample'); } catch { return null; }
}

export const ERRORS = {
  not_granted: 'The AI Coach needs your permission to use Claude. You can allow it from the page\'s Permissions menu.',
  rate_limited: 'The AI Coach is resting for a moment. Try again in a minute.',
  cancelled: 'Stopped.',
};
