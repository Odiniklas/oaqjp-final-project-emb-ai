/* Lebenshub – Ausbaustufe 22 („Design-System“):
   1 Statusfarben nur noch über Tokens (--ok/--wr/--amb) · 2 neues Token --info (hell/dunkel) · 3 fehlendes --line → --bd (helle Linien im Dunkelmodus behoben)
   4 Offline-Hinweis über Tokens statt eigenem Dunkel-Block · 5 Akzentfarbe wählbar (Grün, Blau, Violett, Orange, Grafit)
   6 Druckansicht (ohne Navigation/Knöpfe) + „Ansicht drucken“ · 7 einheitliche Kartenköpfe (h2 small) · 8 größere Chips (Touch)
   9 Kontrast-Prüfung (WCAG) für Text auf Karten, hell und dunkel · 10 Ruhige Bewegung: respektiert „Bewegung reduzieren“ */
'use strict';
const B22_ACC = { gruen: ['Grün', '#0e7c66', '#3ecfae'], blau: ['Blau', '#1d5fbf', '#7cb0f5'], violett: ['Violett', '#6b3fb5', '#b79cf2'], orange: ['Orange', '#b4530b', '#f5a35c'], grafit: ['Grafit', '#3d4652', '#b6c0cc'] };
function b22Dark() { const t = document.documentElement.dataset.theme; return t === 'dark' || (t !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches); }
function b22Apply() {
  const k = (typeof S !== 'undefined' && S.settings && S.settings.accent) || 'gruen', a = B22_ACC[k], st = document.documentElement.style;
  if (!a || k === 'gruen') { st.removeProperty('--ac'); st.removeProperty('--ac2'); return; }
  const c = b22Dark() ? a[2] : a[1];
  st.setProperty('--ac', c); st.setProperty('--ac2', `color-mix(in srgb, ${c} ${b22Dark() ? 16 : 11}%, transparent)`);
}
/* WCAG-Kontrast zweier Farben (rgb/rgba-Strings oder #hex) */
function b22Lum(c) {
  let m = String(c).match(/rgba?\(([^)]+)\)/), v; const cs = String(c).match(/color\(srgb ([^)]+)\)/);
  if (cs) v = cs[1].split(/[ /]+/).slice(0, 3).map(x => Number(x) * 255);
  else if (m) v = m[1].split(/[ ,/]+/).filter(Boolean).slice(0, 3).map(Number);
  else { const h = String(c).replace('#', ''); const f = h.length === 3 ? h.split('').map(x => x + x) : h.match(/../g); v = f.map(x => parseInt(x, 16)); }
  const [r, g, b] = v.map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function b22Contrast(a, b) { const x = b22Lum(a), y = b22Lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
function b22Solid(el) { /* erste nicht-transparente Hintergrundfarbe nach oben */
  for (let e = el; e; e = e.parentElement) { const bg = getComputedStyle(e).backgroundColor; const m = bg.match(/(?:rgba?|color)\((?:srgb )?([^)]+)\)/); if (m) { const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); if (p.length < 4 || p[3] > 0.6) return bg; } }
  return b22Dark() ? 'rgb(15,18,22)' : 'rgb(255,255,255)';
}
function b22Audit() {
  const out = []; const probe = document.createElement('section'); probe.className = 'card'; probe.style.cssText = 'position:absolute;left:-9999px;top:0';
  probe.innerHTML = '<div class="hint">x</div><div class="hint warn">x</div><span class="b14-ok">x</span><span class="b14-lo">x</span><span class="chip">x</span><h2>x<small>x</small></h2>';
  (document.querySelector('main') || document.body).appendChild(probe);
  for (const el of probe.querySelectorAll('*')) { const cs = getComputedStyle(el); const c = b22Contrast(cs.color, b22Solid(el)); out.push({ sel: el.className || el.tagName.toLowerCase(), c: Math.round(c * 100) / 100 }); }
  probe.remove(); return out;
}
function designCard() {
  const cur = S.settings.accent || 'gruen';
  return `<section class="card b22-des"><h2>Akzentfarbe<small>${esc(B22_ACC[cur] ? B22_ACC[cur][0] : 'Grün')}</small></h2>
    <div class="b22-sw">${Object.entries(B22_ACC).map(([k, a]) => `<button class="b22-dot ${k === cur ? 'on' : ''}" data-act="b22Acc" data-v="${k}" style="--c:${a[1]};--c2:${a[2]}" aria-label="Akzent ${esc(a[0])}" aria-pressed="${k === cur}"></button>`).join('')}</div>
    <div class="row"><button class="btn sm ghost" data-act="b22Print">Ansicht drucken</button><button class="btn sm ghost" data-act="b22Audit">Kontrast prüfen</button></div>
    <div id="b22Out" class="hint"></div></section>`;
}
function b22Act(act, b) {
  switch (act) {
    case 'b22Acc': S.settings.accent = b.dataset.v; b22Apply(); save('Akzentfarbe: ' + B22_ACC[b.dataset.v][0]); render(); return true;
    case 'b22Print': window.print(); return true;
    case 'b22Audit': { const r = b22Audit(), bad = r.filter(x => x.c < 4.5); const o = $('b22Out'); if (o) o.textContent = bad.length ? 'Zu schwach: ' + bad.map(x => x.sel + ' ' + x.c).join(' · ') : 'Alle geprüften Textarten erreichen WCAG AA (≥ 4,5:1). Minimum ' + Math.min(...r.map(x => x.c)).toFixed(1) + ':1.'; return true; }
  }
  return false;
}
HUB_ACTS.push(b22Act);
HUB_CARDS.settings = (HUB_CARDS.settings || []).concat([designCard]);
B3_CARDS.push(['designCard', 'Akzentfarbe & Druck']);
document.addEventListener('DOMContentLoaded', () => {
  if (typeof render === 'function') { const _r = render; render = function () { const x = _r.apply(this, arguments); try { b22Apply(); } catch (e) { /* egal */ } return x; }; }
  try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', b22Apply); } catch (e) { /* alt */ }
});
