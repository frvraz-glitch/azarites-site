// Feedback: clients tell their coach what's helping and what would help more.
import { state, save } from '../store.js';
import { esc, head, toast } from '../ui.js';
import { ready, sendFeedback } from '../connect.js';
import { rerender } from '../app.js';

const AREAS = ['The app overall', 'Home and daily steps', 'Faith', 'Fitness', 'Family', 'Field: Your Path', 'Alignment Audit', 'AI coach', 'My human coach', 'Something else'];
const RATING = ['Not helpful', 'A little', 'Okay', 'Helpful', 'Very helpful'];

export function render() {
  const sent = state.profile.feedbackSent || 0;
  return head('Feedback', 'Help shape this app. Your coach reads every word.', 'Your voice')
    + `<section class="card">
      <p class="field-label">What's this about?</p>
      <div class="choice-row">${AREAS.map((a, i) => `<label class="choice"><input type="radio" name="fb-area" value="${esc(a)}" ${i === 0 ? 'checked' : ''}><span>${esc(a)}</span></label>`).join('')}</div>
      <p class="field-label">How helpful is it for your growth right now?</p>
      <div class="lc-opts">${RATING.map((r, i) => `<label class="lc-opt"><input type="radio" name="fb-rate" value="${i + 1}"><span>${r}</span></label>`).join('')}</div>
      <label class="field"><span>What's working for you?</span><textarea id="fb-good" rows="2"></textarea></label>
      <label class="field"><span>What's confusing, or getting in the way?</span><textarea id="fb-hard" rows="2"></textarea></label>
      <label class="field"><span>What would you love to see added or changed?</span><textarea id="fb-idea" rows="2"></textarea></label>
      <button class="btn primary wide" data-fb>Send feedback</button>
      ${sent ? `<p class="ok-text small center-text">Thank you. You've sent feedback ${sent} time${sent > 1 ? 's' : ''}.</p>` : ''}
    </section>`;
}

export function mount(root) {
  root.querySelector('[data-fb]').addEventListener('click', async () => {
    const body = {
      area: root.querySelector('input[name="fb-area"]:checked')?.value || '',
      rating: +(root.querySelector('input[name="fb-rate"]:checked')?.value || 0) || null,
      good: root.querySelector('#fb-good').value.trim(),
      hard: root.querySelector('#fb-hard').value.trim(),
      idea: root.querySelector('#fb-idea').value.trim(),
    };
    if (!body.good && !body.hard && !body.idea && !body.rating) return toast('Add a rating or a few words first');
    if (!ready()) {
      const text = `AZR Coach feedback\nArea: ${body.area}\nRating: ${body.rating ? RATING[body.rating - 1] : '–'}\nWorking: ${body.good}\nIn the way: ${body.hard}\nIdeas: ${body.idea}`;
      try { await navigator.clipboard.writeText(text); toast('Copied. Paste it into a message to your coach.'); } catch { toast('Open the app from your claude.ai link to send feedback.'); }
      return;
    }
    try {
      await sendFeedback(body);
      state.profile.feedbackSent = (state.profile.feedbackSent || 0) + 1; save();
      toast('Thank you. Sent to your coach.'); rerender();
    } catch { toast('Couldn\'t send. Try again in a moment.'); }
  });
}
