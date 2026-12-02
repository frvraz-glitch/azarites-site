// Me: profile, coach details, Life Check history, backup and restore, and help.
import { state, save, exportJSON, replaceState, resetAll, todayKey } from '../store.js';
import { esc, head, fmtDate, toast, download, confirmBox, refLink } from '../ui.js';
import { AREAS, SCALE } from '../data/life.js';
import { NKJV_NOTICE } from '../data/refs.js';
import { stones } from '../data/stones.js';
import { refs } from '../ui.js';
import { rerender, go, syncText } from '../app.js';
import { cloud } from '../cloud.js';

export function render() {
  const p = state.profile, checks = state.checks.slice(-6).reverse();
  return head('Me', p.started ? `Walking this path since ${fmtDate(p.started, { day: 'numeric', month: 'long', year: 'numeric' })}.` : '')
    + `<section class="card"><p class="eyebrow">Profile</p>
      <label class="field"><span>Your name</span><input data-p="name" value="${esc(p.name)}"></label>
      <label class="field"><span>What you hope God will grow in you</span><textarea rows="2" data-p="hope">${esc(p.hope)}</textarea></label></section>
    <a class="card coach-row" href="#/modules"><span class="avatar">✦</span><span class="grow"><span class="eyebrow">Modules</span><b>Choose what shows in your app</b></span></a>
    <section class="card"><p class="eyebrow">Sound</p><label class="mod-row on"><span class="mod-txt"><b>Soft sound during practices</b><span>A quiet, warm tone while a timer runs: Be still, guided walks, breathing.</span></span><input type="checkbox" class="switch" data-ambient ${state.prefs?.ambient !== false ? 'checked' : ''} aria-label="Soft sound during practices"></label></section>
    <section class="card"><p class="eyebrow">Sync</p><p class="small" data-sync-status>${syncText(cloud)}</p></section>
    <section class="card"><p class="eyebrow">My coach</p>
      <label class="field"><span>Coach's name</span><input data-p="coachName" value="${esc(p.coachName)}"></label>
      <label class="field"><span>How to reach them (phone, email or link)</span><input data-p="coachContact" value="${esc(p.coachContact)}"></label>
      <p class="muted small">Share your Blueprint and weekly reviews with your coach before each call.</p></section>
    <section class="card"><p class="eyebrow">Life Check history</p>
      ${checks.length ? `<div class="table-wrap"><table class="checks-table"><thead><tr><th>Date</th>${AREAS.map(a => `<th>${a.name}</th>`).join('')}</tr></thead><tbody>
        ${checks.map(c => `<tr><td>${fmtDate(c.date, { day: 'numeric', month: 'short' })}</td>${AREAS.map(a => `<td title="${c[a.id] ? SCALE[c[a.id] - 1] : ''}">${c[a.id] || '–'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
        <p class="muted small">1 = struggling, 5 = thriving.</p>` : '<p class="muted small">Check in from the Home screen to see your history here.</p>'}</section>
    <section class="card"><p class="eyebrow">Ebenezer stones</p>
      <p class="muted small">"Thus far the LORD has helped us" (1 Samuel 7:12). Each stone marks a place on the journey. None is ever taken away.</p>
      <ul class="stone-list">${stones().map(x => `<li class="${x.earned ? 'on' : ''}"><span class="stone ${x.earned ? 'on' : ''}"></span><span>${esc(x.title)}</span><span class="small">${refs([x.ref])}</span></li>`).join('')}</ul></section>
    <section class="card"><p class="eyebrow">Shape this app</p><p class="small">Tell your coach what's helping and what you'd love to see.</p><a class="btn" href="#/feedback">Give feedback</a></section>
    <section class="card"><p class="eyebrow">Your data</p>
      <p class="small">Your entries are private to you. Your coach doesn't see them unless you share them. Download a backup now and then.</p>
      <div class="row gap wrap"><button class="btn" data-export>Download backup</button><label class="btn ghost">Restore backup<input type="file" accept="application/json" data-import hidden></label></div>
      <button class="link small bad-text" data-reset>Start over (erase everything)</button></section>
    <section class="card"><p class="eyebrow">Need support?</p>
      <p class="small">This app is for growth and discipleship. It isn't a substitute for medical or mental health care. If you're struggling, please reach out to your coach, a pastor, your GP or a counsellor.</p>
      <p class="small">In Australia: Lifeline <b>13 11 14</b> · Beyond Blue <b>1300 22 4636</b> · 1800RESPECT <b>1800 737 732</b>. In an emergency, call <b>000</b>.</p>
      <p class="muted small">"Come to Me, all you who labor and are heavy laden, and I will give you rest." ${refLink('Matthew 11:28')}</p></section>
    <section class="card"><p class="eyebrow">About</p>
      <p class="small">This app helps Christians grow in five pillars, Faith, Frame, Fitness, Family and Field, with an eternal perspective. Quotes in the app are from the NKJV. The in-app Bible is the Berean Standard Bible (public domain); each chapter links to the NKJV on YouVersion.</p>
      <p class="muted small">${NKJV_NOTICE}</p>
      <button class="btn ghost" data-intro>Replay the welcome</button></section>`;
}

export function mount(root) {
  root.querySelector('[data-ambient]')?.addEventListener('change', e => { (state.prefs ||= {}).ambient = e.target.checked; save(); });
  root.querySelectorAll('[data-p]').forEach(i => i.addEventListener('input', () => { state.profile[i.dataset.p] = i.value; save(); }));
  root.querySelector('[data-export]').addEventListener('click', () => download(`coach-backup-${todayKey()}.json`, exportJSON(), 'application/json'));
  root.querySelector('[data-import]').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (!['azr-coach', 'frvr-coaching'].includes(data.app) || !data.state) throw new Error('not an AZR Coach backup');
      if (!(await confirmBox('Replace what\'s on this device with the backup?', 'Restore'))) return;
      replaceState(data.state); toast('Backup restored'); rerender();
    } catch (err) { toast('Couldn\'t restore: ' + err.message); }
  });
  root.querySelector('[data-reset]').addEventListener('click', async () => {
    if (!(await confirmBox('Erase everything on this device? Download a backup first if you want to keep it.', 'Erase'))) return;
    resetAll(); go('#/welcome');
  });
  root.querySelector('[data-intro]').addEventListener('click', () => { state.profile.onboarded = false; save(); go('#/welcome'); });
}
