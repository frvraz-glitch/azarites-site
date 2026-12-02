// Course player: sections, lessons in order, "Mark as done", progress.
import { $, $$, esc, api, chrome, toast } from '../store.js';
chrome();
const slug = new URLSearchParams(location.search).get('c') || '';

async function render() {
  let d;
  try { d = await api('/api/course?c=' + encodeURIComponent(slug)); }
  catch (e) {
    if (e.status === 401) return location.replace('/signin/?next=' + encodeURIComponent(location.pathname + location.search));
    $('#main').innerHTML = `<div class="in auth stack"><h1 style="font-size:34px">Not in your library</h1><p class="muted">${esc(e.message)}</p><a class="btn" href="/shop/">Back to the store</a></div>`; return;
  }
  const { course } = d, done = new Set(d.done);
  const lessons = course.sections.flatMap(s => s.lessons);
  let cur = lessons.find(l => !done.has(l.id)) || lessons[0];
  const draw = () => {
    const pct = Math.round(100 * done.size / lessons.length);
    $('#main').innerHTML = `<div class="in"><div class="head stack"><p class="lab">Course · ${pct}% done</p><h1 style="font-size:clamp(28px,5vw,44px)">${esc(course.title)}</h1></div>
    <div class="prod" style="grid-template-columns:300px 1fr;padding-top:0">
      <nav class="stack" aria-label="Lessons">${course.sections.map(s => `<div class="stack"><p class="lab">${esc(s.title)}</p>${s.lessons.map(l => `<button class="opt" data-l="${esc(l.id)}" aria-pressed="${l.id === cur.id}"><span>${done.has(l.id) ? '✓ ' : ''}${esc(l.title)}</span><span class="tiny dim">${l.minutes || ''}${l.minutes ? ' min' : ''}</span></button>`).join('')}</div>`).join('')}</nav>
      <article class="stack-l"><h2>${esc(cur.title)}</h2>
        ${cur.video ? `<div style="aspect-ratio:16/9;border:1px solid var(--concrete)"><iframe src="${esc(cur.video)}" title="${esc(cur.title)}" style="width:100%;height:100%;border:0" allow="fullscreen; picture-in-picture" loading="lazy"></iframe></div>` : ''}
        <div class="stack" style="max-width:68ch">${cur.body || ''}</div>
        <div class="row"><button class="btn ${done.has(cur.id) ? 'ghost' : 'primary'}" id="done">${done.has(cur.id) ? 'Done ✓ (undo)' : 'Mark as done'}</button>${lessons.indexOf(cur) < lessons.length - 1 ? '<button class="btn ghost" id="next">Next lesson →</button>' : ''}</div>
      </article></div></div>`;
    $$('[data-l]').forEach(b => b.addEventListener('click', () => { cur = lessons.find(l => l.id === b.dataset.l); draw(); scrollTo(0, 0); }));
    $('#next')?.addEventListener('click', () => { cur = lessons[lessons.indexOf(cur) + 1]; draw(); scrollTo(0, 0); });
    $('#done').addEventListener('click', async () => {
      const on = !done.has(cur.id);
      try { await api('/api/course/progress', { course: slug, lesson: cur.id, done: on }); on ? done.add(cur.id) : done.delete(cur.id); draw(); }
      catch (e) { toast(e.message); }
    });
  };
  draw();
}
render();
