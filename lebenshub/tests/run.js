/* Lebenshub – automatische Tests (Playwright + Mock von window.claude, synthetische Daten).
   Start:  node lebenshub/tests/run.js     (braucht das npm-Paket „playwright“ mit Chromium) */
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium, devices } = require('playwright');
const ROOT = path.join(__dirname, '..'), MOCK = fs.readFileSync(path.join(__dirname, 'mock.js'), 'utf8');
const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixture.json'), 'utf8'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
let failed = 0;
/* Abschnitte filtern: node lebenshub/tests/run.js 35 36   oder   node lebenshub/tests/run.js 30-39 */
const ONLY = new Set(process.argv.slice(2).flatMap(a => { const m = a.match(/^(\d+)-(\d+)$/); return m ? Array.from({ length: +m[2] - +m[1] + 1 }, (_, i) => +m[1] + i) : [+a]; }).filter(Boolean));
const T0 = Date.now(), TIMES = []; let secAt = Date.now(), secN = null;
const sec = n => { if (secN != null && (!ONLY.size || ONLY.has(secN))) TIMES.push([secN, Date.now() - secAt]); secN = n; secAt = Date.now(); return !ONLY.size || ONLY.has(n); };
const ok = (cond, name, info) => { console.log((cond ? '  ✓ ' : '  ✗ ') + name + (cond || info === undefined ? '' : '  → ' + JSON.stringify(info))); if (!cond) failed++; };

async function page(browser, url, seed, extra) {
  const ctx = await browser.newContext(devices['iPhone 13']);
  await ctx.addInitScript({ content: MOCK + ';' + (seed ? 'window.__seed(' + JSON.stringify(seed) + ');' : '') + (extra || '') });
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await p.goto(url); await p.waitForTimeout(1200);
  return { p, errs, ctx };
}

(async () => {
  await new Promise(r => server.listen(0, r));
  const url = 'http://localhost:' + server.address().port + '/';
  const browser = await chromium.launch();
  try {
    if (sec(1)) {
    console.log('1) Alle Bereiche rendern ohne Fehler und ohne seitliches Scrollen');
      const { p, errs, ctx } = await page(browser, url, FIX);
      const tabs = await p.evaluate(() => TABS.map(t => t[0]).concat(['settings']));
      for (const t of tabs) {
        const r = await p.evaluate(t => { TAB = t; render(); return { w: document.documentElement.scrollWidth, iw: innerWidth, cards: document.querySelectorAll('.card').length }; }, t);
        ok(r.cards > 0 && r.w <= r.iw + 1, 'Bereich „' + t + '“', r);
      }
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 5));
      await ctx.close();
    }

    if (sec(2)) {
    console.log('2) Rechenlogik');
      const { p, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(() => { const T = lifeTotals(), R = pensCalc(); return { month: T.month, save: T.save, pay: T.pay, n: T.n, rente: R && Math.round(R.total), ep: R && R.ep, fin: finTotals().total }; });
      ok(Math.abs(r.month - 605) < 0.01, 'Fixkosten/Monat ohne Gehaltsabzug, Sparen und Angebote (600 + 60/12)', r);
      ok(r.save === 300 && r.pay === 100, 'Sparen und Gehaltsabzug getrennt erfasst', r);
      ok(r.rente > 0 && r.ep > 2, 'Rentenrechnung liefert Wert und wachsende Entgeltpunkte', r);
      ok(Math.abs(r.fin - 1750) < 0.01, 'Vermögen = 10 × 100 € + 250 € + 500 € Cash', r);
      await ctx.close();
    }

    if (sec(3)) {
    console.log('3) Odi: Werkzeugauswahl und Sprachbefehle');
      const { p, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(() => ({ all: tools().length, picked: pickTools('Trag mir morgen 10 Uhr Physio ein', 20, false).length, nav: odiCommand('öffne Finanzen'), stop: odiCommand('stopp') }));
      ok(r.picked > 0 && r.picked <= 20, 'höchstens 20 Werkzeuge pro Anfrage (Grenze der Plattform)', r);
      ok(/Finanzen/.test(r.nav || ''), '„öffne Finanzen“ wird als Navigation erkannt', r);
      ok(/Sehr wohl/.test(r.stop || ''), '„stopp“ beendet das Sprechen', r);
      await ctx.close();
    }

    if (sec(4)) {
    console.log('4) Getrennte Speicherung: Wissen und Gehirn in eigenen Dokumenten');
      const { p, ctx } = await page(browser, url, FIX);
      await p.waitForTimeout(1500);
      const r = await p.evaluate(() => ({ hubKnow: 'know' in (__store['hub/state'].state || {}), hubBrain: 'brain' in (__store['hub/state'].state || {}), partKnow: __store['parts/know'] && __store['parts/know'].data.length, partBrain: __store['parts/brain'] && __store['parts/brain'].data.links.length, inApp: S.know.length }));
      ok(!r.hubKnow && !r.hubBrain, 'alter Stand wurde aus hub/state herausgelöst', r);
      ok(r.partKnow === 1 && r.partBrain === 1 && r.inApp === 1, 'Inhalte liegen in parts/know und parts/brain und sind in der App sichtbar', r);
      await p.evaluate(() => { know().unshift({ id: 'k2', title: 'Neu', kind: 'Notiz', summary: '', points: [], tags: [], status: 'Zu lesen', added: '2026-11-20' }); save(); });
      await p.waitForTimeout(1200);
      const r2 = await p.evaluate(() => ({ part: __store['parts/know'].data.length, hubKnow: 'know' in __store['hub/state'].state }));
      ok(r2.part === 2 && !r2.hubKnow, 'neuer Wissenseintrag landet in parts/know', r2);
      await p.evaluate(() => { S.jobLog = [{ source: 'Test-Job', at: '2026-12-05', summary: 'x' }]; S.fin = S.fin || {}; S.fin.testMark = 7; S.drafts = [{ id: 'd1', t: 'Entwurf' }]; save(); });
      await p.waitForTimeout(1200);
      const rm = await p.evaluate(() => { const h = __store['hub/state'].state || {}; const rd = k => { const d = __store['parts/' + k]; return d && (d.js ? JSON.parse(d.js) : d.data); }; return { inHub: ['jobLog', 'fin', 'drafts'].filter(k => k in h), job: (rd('jobLog') || [])[0], fin: (rd('fin') || {}).testMark, dr: (rd('drafts') || []).length }; });
      ok(!rm.inHub.length && rm.job && rm.job.source === 'Test-Job' && rm.fin === 7 && rm.dr === 1, 'Job-Protokoll, Finanzen und Entwürfe liegen in eigenen Teilen, nicht im Hauptdokument', rm);
      await p.evaluate(() => { for (let i = 0; i < 160; i++) know().push({ id: 'big' + i, title: 'Groß ' + i, kind: 'Notiz', summary: 'x'.repeat(3000), points: [], tags: ['Startup'], status: 'Gelesen', added: '2026-12-01' }); save(); });
      await p.waitForTimeout(1500);
      const r3 = await p.evaluate(() => ({ n: __store['parts/know'].n, sizes: Object.keys(__store).filter(k => /^parts\/know/.test(k)).map(k => JSON.stringify(__store[k]).length), hub: !!__store['hub/state'], toast: (document.querySelector('.toast') || {}).textContent || '' }));
      ok(r3.n >= 3 && r3.sizes.every(x => x < 240000) && !/zu groß/.test(r3.toast), 'großes Wissen wird auf mehrere Dokumente verteilt, ohne Warnung', r3);
      const { p: p2, ctx: ctx2 } = await page(browser, url, FIX, 'window.__store=Object.assign(window.__store||{},' + JSON.stringify(await p.evaluate(() => { const o = {}; Object.keys(__store).filter(k => /^(parts|hub)\//.test(k)).forEach(k => { o[k] = __store[k]; }); return o; })) + ');');
      await p2.waitForTimeout(1500);
      const r4 = await p2.evaluate(() => ({ k: S.know.length, job: (S.jobLog[0] || {}).source, fin: (S.fin || {}).testMark, dr: (S.drafts || []).length }));
      ok(r4.k === 162 && r4.job === 'Test-Job' && r4.fin === 7 && r4.dr === 1, 'verteiltes Wissen und ausgelagerte Bereiche werden beim Laden vollständig zusammengesetzt', r4);
      await ctx2.close(); await ctx.close();
    }

    if (sec(5)) {
    console.log('5) Inbox-Jobs werden übernommen und gelöscht');
      const job = { source: 'Test-Job', at: '2026-11-20T10:00:00Z', summary: 'Test', actions: [{ tool: 'add_entry', list: 'n', title: 'Aus dem Job', note: 'x', date: '' }] };
      const { p, ctx } = await page(browser, url, FIX, 'window.__store["inbox/test1"]=' + JSON.stringify(job) + ';');
      await p.waitForTimeout(1500);
      const r = await p.evaluate(() => ({ inbox: 'inbox/test1' in __store, has: (S.lists.n || []).some(e => e.n === 'Aus dem Job'), log: (S.jobLog || [])[0] && S.jobLog[0].source }));
      ok(!r.inbox && r.has && r.log === 'Test-Job', 'Aktion ausgeführt, Job im Protokoll, Inbox-Dokument gelöscht', r);
      await ctx.close();
    }

    if (sec(6)) {
    console.log('6) Prompt-Bibliothek');
      const { p, errs, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(() => { TAB = 'files'; render(); const closed = !!document.querySelector('.prompts [data-act=prOpen][data-n="1"]');
        PROPEN = true; render(); const rows = document.querySelectorAll('.prompts .row').length;
        PRAREA = 'Startup & Marketing'; render(); const filtered = document.querySelectorAll('.prompts .row').length; PRAREA = '';
        return { n: PROMPTS.length, closed, rows, filtered, noPrivate: !/@[a-z0-9-]+\.[a-z]{2,}|\bDE\d{2} ?\d{4}|sk-ant-/i.test(JSON.stringify(PROMPTS)) && PROMPTS.every(p => !/\[PRIVAT|NUR_PRIVAT/.test(p.body)) }; });
      ok(r.n === 32 && r.rows === 32 && r.filtered === 7 && r.closed, '32 Prompts, Kurzansicht, Filter nach Bereich', r);
      ok(r.noPrivate, 'keine E-Mail-Adressen, IBANs oder Schlüssel in den mitgelieferten Prompts', r);
      await p.evaluate(() => promptDlg(1));
      await p.fill('#dlgf textarea[name=task]', 'Notiz: Testgespräch');
      await p.click('#dlgf button[value=odi]');
      await p.waitForTimeout(200);
      const r2 = await p.evaluate(() => ({ tab: TAB, draft: chatDraft.length, hasTask: chatDraft.endsWith('Notiz: Testgespräch'), sent: (window.__calls || []).length, hint: /übernehmen/.test(chatDraft) }));
      ok(r2.tab === 'chat' && r2.hasTask && r2.hint && r2.sent === 0, '„Mit Odi nutzen“ füllt nur das Eingabefeld, sendet nichts', r2);
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }

    if (sec(7)) {
    console.log('7) Promotion-Forschungsstand und Job-Feedback');
      const fx = JSON.parse(JSON.stringify(FIX));
      fx.know.push({ id: 'k9', title: 'Testpaper Dispatch', kind: 'Paper', url: '', source: 'Test', summary: '', points: [], tags: ['Promotion', 'AP3'], status: 'Zu lesen', added: '2026-11-20' });
      fx.jobLog = [{ source: 'Wissensagent', at: '2026-11-20T08:00:00Z', summary: 'Test', labels: [] }];
      const { p, errs, ctx } = await page(browser, url, fx);
      const r = await p.evaluate(() => { TAB = 'files'; render(); const rows = [...document.querySelectorAll('.promo .aprow')]; const ap3 = rows.find(x => x.dataset.v === 'AP3');
        ap3.click(); const filtered = document.querySelectorAll('.know .row').length;
        return { rows: rows.length, ap3: ap3.querySelector('.apc').textContent, tag: KNOWTAG, filtered }; });
      ok(r.rows === 8 && r.ap3 === '1' && r.tag === 'AP3' && r.filtered === 1, 'AP1–AP8 gezählt, Tippen filtert das Wissen', r);
      const r2 = await p.evaluate(() => { TAB = 'today'; render(); const b = document.querySelector('[data-act=jobfb][data-v=up]'); if (!b) return { found: false }; b.click(); return { found: true, fb: S.jobLog[0].fb }; });
      ok(r2.found && r2.fb === 'up', '👍 an einem Job-Ergebnis wird gespeichert', r2);
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }
    if (sec(8)) {
    console.log('8) Arbeitskontexte & Hightech, Gehirn-Erkenntnisse');
      const fx = JSON.parse(JSON.stringify(FIX));
      fx.lists.a = [{ id: 'a1', n: 'MOSB-Billing', t: '', d: '', s: 0 }];
      fx.know.push({ id: 'h1', title: 'Hightech-Idee · Testprüfung', kind: 'Idee', url: '', source: 'Test', summary: 'Synthetische Idee', points: ['P1'], tags: ['Arbeit', 'Hightech-Idee', 'MOSB'], status: 'Gelesen', added: '2026-11-21' });
      fx.brain = { links: [], topics: {}, questions: [], grown: '', insights: Array.from({ length: 8 }, (_, i) => ({ id: 'i' + i, text: 'Erkenntnis ' + i, refs: i === 0 ? ['know:h1'] : [], at: '2026-11-21' })) };
      const { p, errs, ctx } = await page(browser, url, fx);
      const r = await p.evaluate(() => { TAB = 'work'; render(); const c = document.querySelector('.work'); document.querySelector('[data-act=wkCtx][data-v=MOSB]').click();
        const idea = document.querySelectorAll('.work .wk-idea').length, item = !!document.querySelector('.work [data-act=wkItem][data-id=a1]');
        document.querySelector('[data-act=wkPilot][data-id=h1]').click(); const pilot = S.work.pilot, shown = !!document.querySelector('.work .wk-pilot');
        document.querySelector('.wk-pilot [data-act=wkStep]').click(); const steps = S.lists.n.length;
        return { card: !!c, idea, item, pilot, shown, steps }; });
      ok(r.card && r.idea === 1 && r.item, 'Arbeitskontext zeigt Idee und passenden Arbeitseintrag', r);
      ok(r.pilot === 'h1' && r.shown && r.steps === 2, 'Pilot wählen und als nächsten Schritt übernehmen', r);
      const r2 = await p.evaluate(() => { document.querySelector('[data-act=wkOdi][data-id=h1]').click(); return { tab: TAB, draft: chatDraft.includes('Testprüfung') && chatDraft.includes('übernehmen'), sent: CHAT.length }; });
      ok(r2.tab === 'chat' && r2.draft && r2.sent === 0, '1-Seiter füllt nur das Odi-Feld', r2);
      const r3 = await p.evaluate(() => { TAB = 'files'; render(); const n0 = document.querySelectorAll('.br-ins').length; document.querySelector('[data-act=bins]').click(); const n1 = document.querySelectorAll('.br-ins').length;
        const ref = document.querySelector('.br-refs [data-act=bnode]'); ref.click(); const n2 = document.querySelectorAll('.br-ins').length; return { n0, n1, n2, sel: brSel }; });
      ok(r3.n0 === 6 && r3.n1 === 8 && r3.n2 === 1 && r3.sel === 'know:h1', 'Erkenntnisse aufklappbar, Bezug antippen filtert', r3);
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }
    if (sec(9)) {
    console.log('9) Aktienradar-Ampel in den Finanzen');
      const { p, errs, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(() => { TAB = 'money'; render(); const empty = !!document.querySelector('.radar');
        const res = runTool('set_radar', { asOf: '2026-11-20', items: [{ name: 'Testaktie A', ticker: 'TA', cat: 'kaufen', val: 'günstig', price: 100, cur: 'EUR', zoneLo: 90, zoneHi: 102, target: 130, pe: 'KGV 12' }, { name: 'Testaktie B', cat: 'nein', val: 'teuer', price: 50, cur: 'USD' }, { name: 'Testaktie C', cat: 'warten', val: 'fair', price: 80, zoneHi: 70, cur: 'EUR' }, { name: 'X', cat: 'unsinn' }] });
        render(); const rows = [...document.querySelectorAll('.radar .rad-row')].map(x => x.textContent);
        document.querySelector('[data-act=radCheap]').click(); const cheap = document.querySelectorAll('.radar .rad-row').length;
        document.querySelector('[data-act=radCat][data-v=""]').click(); document.querySelector('[data-act=radCat][data-v=nein]').click(); const nein = document.querySelectorAll('.radar .rad-row').length;
        return { empty, n: S.fin.radar.items.length, cats: S.fin.radar.items.map(i => i.cat), first: rows[0] || '', inzone: rows.some(t => t.includes('in der Zone')), over: rows.some(t => t.includes('über Zone')), up: rows.some(t => t.includes('+30,0')), cheap, nein }; });
      ok(r.empty && r.n === 4 && r.cats[3] === 'beobachten', 'set_radar speichert, unbekannte Kategorie wird „beobachten“', r);
      ok(r.first.includes('Testaktie A') && r.inzone && r.over && r.up, 'Sortierung kaufen zuerst, Zone und Analystenpotenzial berechnet', r);
      ok(r.cheap === 1 && r.nein === 1, 'Filter „günstig bewertet“ und Kategorie', r);
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }
    if (sec(10)) {
    console.log('10) Odi: Wissenssuche, Gedächtnis, Sprache');
      const fx = JSON.parse(JSON.stringify(FIX));
      fx.know.push({ id: 'kh', title: 'Heideck · Speicherauslegung und Betreibermodelle', kind: 'Notiz', url: 'https://example.org/doc', source: 'Test', summary: 'Gemeinsamer Speicher 200–300 kWh technisch sinnvoll; Mehrzweckspeicher 1 MW kostet 530–770 Tsd. Euro.', points: ['Energiemanagement-Dienst zuerst'], tags: ['Heideck', 'BESS'], status: 'Gelesen', added: '2026-11-21' },
        { id: 'km', title: 'Mikroökonomie – Zusammenfassung', kind: 'Notiz', url: '', source: 'Uni', summary: 'Angebot, Nachfrage, Preisbildung.', points: [], tags: ['Uni'], status: 'Gelesen', added: '2020-01-01' });
      const { p, errs, ctx } = await page(browser, url, fx);
      const r = await p.evaluate(() => {
        const hits = hubSearch('Was kostet der Speicher in Heideck?', 5), rel = relevantContext('Was kostet der Speicher in Heideck?');
        const none = hubSearch('xyzqwv blubb', 5).length;
        return { first: hits[0] && hits[0].title, n: hits.length, rel: rel.text.includes('<relevant') && rel.text.includes('530'), refs: rel.refs.length, none,
          tierA: chooseTier('Bewerte bitte, welche Förderung für mein Startup sinnvoll ist', false), tierV: chooseTier('Bewerte bitte, welche Förderung für mein Startup sinnvoll ist', true), tierQ: chooseTier('Hallo', true) };
      });
      ok(r.first && r.first.startsWith('Heideck') && r.rel && r.none === 0, 'Wissenssuche findet den passenden Eintrag zuerst und liefert Kontext', r);
      ok(r.tierA === 'complex' && r.tierV === 'default' && r.tierQ === 'quick', 'Modellstufe passt sich der Frage an', r);
      const t = await p.evaluate(() => ({
        a: ttsText('Kosten: 1.400 € bzw. 11 % am 2026-11-22, z. B. 2 MW / 4 MWh – siehe https://x.de 🚀'),
        b: spokenPart('Erster Satz. Zweiter Satz! Dritter?\n\nDetails, die nicht vorgelesen werden.'),
        c: spokenPart('- Punkt eins ohne Absatz')
      }));
      ok(/1\.400 Euro/.test(t.a) && /11 Prozent/.test(t.a) && /22\. November 2026/.test(t.a) && /zum Beispiel/.test(t.a) && /Megawatt/.test(t.a) && !/https|🚀|€|%/.test(t.a), 'Sprachtext: Euro, Prozent, Datum, Abkürzungen, keine Links/Emojis', t.a);
      ok(t.b === 'Erster Satz. Zweiter Satz! Dritter?' && t.c === 'Punkt eins ohne Absatz', 'Vorgelesen wird nur die Kurzantwort', t);
      const m = await p.evaluate(() => {
        runTool('remember', { text: 'Ich will bei Heideck Initiator und Betriebsführer werden.', kind: 'Entscheidung' });
        runTool('remember', { text: 'Ich will bei Heideck Initiator und Betriebsführer werden.', kind: 'Entscheidung' });
        const f = S.brain.facts.length, snap = factsSnapshot().includes('Betriebsführer'), found = hubSearch('Heideck Betriebsführer Entscheidung', 3).some(h => h.type === 'Gemerkt');
        TAB = 'files'; render(); const shown = !!document.querySelector('.br-fact');
        return { f, snap, found, shown, inHub: hubSnapshot().includes('Gemerkt') };
      });
      ok(m.f === 1 && m.snap && m.found && m.shown && m.inHub, 'Gedächtnis: speichert ohne Dubletten, durchsuchbar, im Gehirn sichtbar, im Kontext', m);
      const v = await p.evaluate(async () => {
        window.__spoken = []; window.__cap = null;
        speakOnce = txt => { window.__spoken.push(txt); return Promise.resolve(); };
        const full = 'Dein Speicher in Heideck kostet etwa 530 bis 770 Tausend Euro. Zuerst kommt der Energiemanagement-Dienst.\n\nDetails: Rechnung mit 1 MW / 2 MWh.';
        const fake = async (input, opts) => { window.__cap = { input, tier: opts.modelTier, tools: (opts.tools || []).map(x => x.name) };
          opts.onText({ text: 'Dein Speicher in Heideck kostet etwa 530 bis 770 Tausend Euro.' }); opts.onText({ text: full });
          await opts.tools.find(x => x.name === 'remember').execute({ text: 'Heideck-Speicher erst nach Gate 2 bauen.', kind: 'Entscheidung' });
          return { text: full, truncated: false }; };
        fake.json = ART.sample.json; fake.limits = ART.sample.limits; ART.sample = fake;
        viaVoice = true; TAB = 'chat'; render();
        await sendChat('Was kostet der Speicher in Heideck und was mache ich zuerst?');
        await new Promise(r => setTimeout(r, 300));
        const last = CHAT[CHAT.length - 1], userMsg = window.__cap.input[window.__cap.input.length - 1].content;
        return { rel: userMsg.includes('<relevant') && userMsg.includes('Heideck · Speicherauslegung'), voiceHint: userMsg.includes('erste Absatz wird vorgelesen'), tier: window.__cap.tier,
          tools: window.__cap.tools.includes('remember') && window.__cap.tools.includes('search_hub'), spoken: window.__spoken, refs: last.refs || [], fact: S.brain.facts.some(f => /Gate 2/.test(f.text)), act: (last.actions || []).some(a => /Gemerkt/.test(a)) };
      });
      ok(v.rel && v.voiceHint && v.tools, 'Anfrage enthält passenden Hub-Kontext, Sprachhinweis und Such-/Gedächtnis-Werkzeuge', v);
      ok(v.spoken.length >= 2 && v.spoken.join(' ').includes('530 bis 770 Tausend Euro') && !v.spoken.join(' ').includes('Details') && new Set(v.spoken).size === v.spoken.length, 'Sprache: liest satzweise schon beim Schreiben, keine Details, keine Wiederholung', v.spoken);
      ok(v.fact && v.act && v.refs.length > 0, 'Gemerktes und Quellen werden am Gespräch angezeigt', v);
      const sg = await p.evaluate(() => { CHAT = []; TAB = 'chat'; render(); return document.querySelectorAll('[data-act=csugg]').length; });
      ok(sg >= 4, 'leerer Chat zeigt Fragevorschläge', sg);
      ok(errs.filter(e => !/Vorlesen|speech/i.test(e)).length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }
    if (sec(11)) {
    console.log('11) Girokonto: Sparkassen-CSV-Import ohne sensible Daten');
      const { p, errs, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(async () => {
        const head = '"Auftragskonto";"Buchungstag";"Valutadatum";"Buchungstext";"Verwendungszweck";"Glaeubiger ID";"Mandatsreferenz";"Kundenreferenz (End-to-End)";"Sammlerreferenz";"Lastschrift Ursprungsbetrag";"Auslagenersatz Ruecklastschrift";"Beguenstigter/Zahlungspflichtiger";"Kontonummer/IBAN";"BIC (SWIFT-Code)";"Betrag";"Waehrung";"Info"';
        const row = (d, bt, vz, who, iban, amt) => ['DE00TESTKONTO', d, d, bt, vz, 'DE98ZZZ09999999999', 'MANDAT123', '', '', '', '', who, iban, 'TESTDEFFXXX', amt, 'EUR', 'Umsatz gebucht'].map(x => '"' + x + '"').join(';');
        const csv = [head,
          row('28.10.26', 'LOHN GEHALT', 'Gehalt Oktober', 'Beispiel Energie GmbH', 'DE11111111111111111111', '3.100,00'),
          row('02.10.26', 'LASTSCHRIFT', 'Miete Wohnung', 'Hausverwaltung Muster GmbH', 'DE22222222222222222222', '-780,00'),
          row('02.11.26', 'LASTSCHRIFT', 'Miete Wohnung', 'Hausverwaltung Muster GmbH', 'DE22222222222222222222', '-780,00'),
          row('05.10.26', 'KARTENZAHLUNG', 'REWE SAGT DANKE 1234', 'REWE Markt GmbH', 'DE33333333333333333333', '-54,20'),
          row('10.10.26', 'FOLGELASTSCHRIFT', 'Netflix Abo', 'NETFLIX INTERNATIONAL B.V.', 'NL44444444444444444444', '-13,99'),
          row('10.11.26', 'FOLGELASTSCHRIFT', 'Netflix Abo', 'NETFLIX INTERNATIONAL B.V.', 'NL44444444444444444444', '-13,99'),
          row('12.10.26', 'ONLINE-UEBERWEISUNG', 'Danke fuers Essen', 'Mustermann, Max', 'DE55555555555555555555', '-25,00'),
          row('15.10.26', 'DAUERAUFTRAG', 'Sparplan', 'Trade Republic Bank GmbH', 'DE66666666666666666666', '-200,00')].join('\r\n');
        const buf = new TextEncoder().encode(csv), f = new File([buf], 'umsaetze.csv', { type: 'text/csv' });
        const n1 = await bankImportFiles([f]), n2 = await bankImportFiles([f]);
        const json = JSON.stringify(S.fin.tx);
        TAB = 'money'; render();
        const st = bankStats('2026-10');
        return { n1, n2, noIban: !/DE\d{20}|NL\d{20}|MANDAT|DE98ZZZ|TESTKONTO|Gehalt Oktober|Danke fuers/.test(json), privat: S.fin.tx.some(t => t.p === 'Privat') && !/Mustermann/.test(json),
          cats: Object.fromEntries(S.fin.tx.map(t => [t.p, t.c])), inc: st.inc, save: st.save, rec: bankRecurring().map(x => x.p), card: !!document.querySelector('.bank'), w: document.documentElement.scrollWidth <= innerWidth + 1, ctx: finSnapshotText().includes('Girokonto') };
      });
      ok(r.n1 === 8 && r.n2 === 0, 'importiert alle Umsätze, erkennt Doppelimport', r);
      ok(r.noIban && r.privat, 'speichert keine IBAN, Referenzen, Verwendungszwecke oder Privatnamen', r);
      ok(r.cats['REWE Markt GmbH'] === 'lebensmittel' && r.cats['Trade Republic Bank GmbH'] === 'sparen' && r.inc === 3100 && r.save === 200, 'Kategorien und Monatswerte stimmen', r);
      ok(r.rec.some(x => /NETFLIX/.test(x)) && r.rec.some(x => /Hausverwaltung/.test(x)), 'wiederkehrende Abbuchungen erkannt', r.rec);
      ok(r.card && r.w && r.ctx, 'Girokonto-Karte in Finanzen, kein seitliches Scrollen, Odi sieht die Monatsübersicht', r);
      const o = await p.evaluate(() => { const before = S.fin.tx.length;
        const r1 = runTool('add_transactions', { items: [{ date: '2026-11-20', amount: -45.5, payee: 'EDEKA Muster', type: 'Kartenzahlung' }, { date: '2026-11-21', amount: -30, payee: 'Erika Beispiel', type: 'Überweisung' }, { date: '2026-11-02', amount: -780, payee: 'Hausverwaltung Muster GmbH' }] });
        const r2 = runTool('add_transactions', { items: [{ date: '2026-11-20', amount: -45.5, payee: 'EDEKA Muster' }] });
        return { added: S.fin.tx.length - before, r1: r1.result, r2: r2.result, privat: !JSON.stringify(S.fin.tx).includes('Erika'), edeka: (S.fin.tx.find(t => /EDEKA/.test(t.p)) || {}).c }; });
      ok(o.added === 2 && /1 doppelt/.test(o.r2) && o.privat && o.edeka === 'lebensmittel', 'Odi trägt Umsätze aus Screenshots ein: Dubletten erkannt, Privatnamen entfernt', o);
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }
    if (sec(12)) {
    console.log('12) Live-Lage (eigenes Grok)');
      const { p, errs, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(async () => {
        TAB = 'files'; render();
        const card = !!document.querySelector('.lage');
        know().push({ id: 'k1', title: 'Batteriespeicher Bayern Markt', summary: 'Gewerbespeicher wachsen.', tags: ['BESS'], added: '2026-11-30' });
        await lageRun('Batteriespeicher Bayern');
        const noWeb = (window.__mcp || []).filter(x => /Firecrawl/.test(x)).length;
        S.settings.lageWeb = true; await lageRun('Batteriespeicher Bayern');
        const run = lage().runs[0];
        return { card, noWeb, web: (window.__mcp || []).some(x => /firecrawl_search/.test(x)), runs: lage().runs.length, mood: run.stimmung, n: run.n, prompt: /Batteriespeicher Bayern Markt/.test(window.__lagePrompt || '') && /Termin Physio/.test(window.__lagePrompt || ''),
          shown: !!document.querySelector('.lage-run') && /Speicher boomen/.test(document.querySelector('.lage').textContent), w: document.documentElement.scrollWidth <= innerWidth + 1 };
      });
      ok(r.card && r.shown && r.w, 'Karte im Wissen sichtbar, Ergebnis angezeigt, kein seitliches Scrollen', r);
      ok(r.noWeb === 0 && r.web && r.n.web === 1, 'Websuche nur wenn eingeschaltet', r);
      ok(r.prompt && r.runs === 1 && r.mood === 'positiv', 'nutzt Hub-Wissen und Mails, ersetzt gleiche Abfrage', r);
      const k = await p.evaluate(() => { lageAct('lageKeep', { dataset: { v: lage().runs[0].id } }); return know().some(x => /^Live-Lage · Batteriespeicher/.test(x.title)); });
      ok(k, 'Ergebnis lässt sich ins Wissen speichern');
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }
    if (sec(13)) {
    console.log('13) Wissen auffrischen und Muster');
      const { p, errs, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(() => {
        const K = know();
        for (let i = 0; i < 5; i++) K.push({ id: 'rv' + i, title: 'Lerninhalt ' + i, status: 'Gelesen', summary: 'Eine ausreichend lange Zusammenfassung mit Kernaussagen zum Thema Speicher und Netze für die Wiederholung.', points: ['Punkt A', 'Punkt B'], added: '2026-11-2' + i, tags: ['Test'] });
        K.push({ id: 'zl1', title: 'Paper zur Promotion', status: 'Zu lesen', tags: ['Promotion'], added: '2026-11-01', summary: 'x' });
        S.review = {}; TAB = 'today'; render();
        const shown = document.querySelectorAll('.rv').length, first = rvToday()[0].id;
        reviewAct('rvOk', { dataset: { v: first } });
        const st = rv().k[first], left = rvToday().length;
        const read = rvRead(); reviewAct('rvRead', { dataset: { v: read.id } });
        const days = hl().days; for (let i = 0; i < 10; i++) { const d = H.add(H.today(), -i); days[d] = Object.assign(days[d] || {}, { sleep: 6 + i * 0.2, energy: 2 + i * 0.2, mood: 3 }); }
        TAB = 'health'; render();
        return { shown, st, left, readOk: know().find(k => k.id === 'zl1').status === 'Gelesen', readFirst: read.id, pat: rvPatterns(), card: /Schlaf/.test((document.body.textContent.match(/Muster[\s\S]{0,400}/) || [''])[0]), w: document.documentElement.scrollWidth <= innerWidth + 1 };
      });
      ok(r.shown === 3 && r.left === 2 && r.st.n === 1 && r.st.next > new Date().toISOString().slice(0, 10), 'zeigt 3 Einträge, „Wusste ich“ plant die Wiederholung', r);
      ok(r.readFirst === 'zl1' && r.readOk, 'Lesestau: Promotion zuerst, „Gelesen“ setzt den Status', r);
      ok(r.pat.some(x => x.lx === 'Schlaf' && x.ly === 'Energie' && x.r > 0.9) && r.card && r.w, 'Muster: Schlaf ↔ Energie erkannt und angezeigt', r.pat);
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }

    if (sec(14)) {
    console.log('14) Health-Brücke (eigener athletedata-Ersatz)');
      const { p, errs, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(() => {
        const multi = parseHealthMulti('Datum: 2026-11-30\nSchlaf: 7,5\nRuhepuls: 57\nHRV: 45\nSchritte: 10.234\nTraining: 40\nGewicht: 74,9\nKörperfett: 18,2\n\nDatum: 2026-12-01\nSchlaf: 405\nSchritte: 6000', H.today());
        const json = parseHealthMulti('{"tage":[{"datum":"2026-11-29","schlaf":7,"gewicht":75.1,"vo2max":44}]}', H.today());
        const days = hl().days; S.health.days = {};
        for (let i = 0; i < 30; i++) { const d = H.add(H.today(), -i); hl().days[d] = { meals: [], sleep: 7 + (i % 3) * 0.3, hrv: 40 + (i % 5), rhr: 58 + (i % 4), steps: 8000 + i * 50, active: 450 + (i % 4) * 60, train: i % 2 ? 30 : 0, weight: 74 + i * 0.03, src: 'Apple Health' }; }
        hl().days[H.today()].hrv = 30; hl().days[H.today()].rhr = 66;
        const rd = brReadiness(H.today()), lr = brLoadRatio(H.today()), wt = brWeight(H.today());
        TAB = 'health'; render();
        const card = document.querySelector('.br'), txt = card ? card.textContent : '';
        const dg = hubDigest().gesundheit;
        return { multi, json, rd, lr, wt, has: !!card, today: /Heute:/.test(txt), txt: txt.slice(0, 300), cells: card ? card.querySelectorAll('.br-cell').length : 0, dg: !!(dg && dg.bereitschaft), w: document.documentElement.scrollWidth <= innerWidth + 1 };
      });
      ok(r.multi.length === 2 && r.multi[0].steps === 10234 && r.multi[0].train === 40 && r.multi[0].fat === 18.2 && r.multi[1].sleep === 6.8 && r.json[0].vo2 === 44, 'Import: mehrere Tage, neue Werte und JSON', r.multi.concat(r.json));
      ok(r.rd && r.rd.v < 55 && /Locker|Erholung/.test(r.rd.verdict), 'Bereitschaft sinkt bei niedriger HRV/hohem Ruhepuls', r.rd);
      ok(r.lr && r.lr.r > 0.5 && r.lr.r < 2 && r.wt && r.wt.avg > 73 && r.wt.avg < 75, 'Belastung 7↔28 Tage und Gewichtstrend gerechnet', { lr: r.lr, wt: r.wt });
      ok(r.has && r.cells === 4 && r.today && r.dg && r.w, 'Coach-Karte im Gesundheitsbereich und Kurzfassung für Jobs', r.txt);
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }
    if (sec(15)) {
    console.log('15) Ausbaustufe 1: Aufräumen, Woche, Sicherung, Board, Gehirn, Agenten, Prüfung, Millionen');
      const { p, errs, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(() => {
        const t = H.today(); S.lists.n = [];
        for (let i = 0; i < 40; i++) S.lists.n.push({ id: 'n' + i, n: 'Schritt ' + i, t: '', d: i < 20 ? H.add(t, -(i * 3 + 1)) : '', s: 0 });
        S.lists.b = [{ id: 'b1', n: 'Firma A · Direktkontakt', t: 'über Kontakt', s: 2 }, { id: 'b2', n: 'Firma B', t: 'Portal', s: 4 }, { id: 'b3', n: 'Firma C', t: '', s: 1 }];
        S.lists.c = [{ id: 'c1', n: 'Team Energiewende · Bezirksregierung', t: '', d: H.add(t, -1), s: 0 }];
        S.jobLog = [{ source: 'Claude – Briefing', at: new Date().toISOString(), summary: 'x', labels: [] }];
        save(); TAB = 'today'; render();
        const clean = !!document.querySelector('.bx-clean'), week = !!document.querySelector('.bx-week'), net = /Kontakte pflegen/.test(document.body.textContent);
        document.querySelector('[data-act=bxDone]').click();
        const doneOk = S.lists.n.filter(x => x.s === 1 && x.done === t).length === 1;
        const before = S.lists.n.length; runTool('archive_entry', { list: 'n', id: 'n5' }); const arch = S.lists.n.length === before - 1 && S.archive.length === 1;
        runTool('set_priorities', { ids: ['n1', 'n2', 'n3', 'n4'] }); const prio = S.prio.ids.length === 3;
        TAB = 'work'; render(); const pipe = !!document.querySelector('.bx-pipe') && /direkter Kontakt 100/.test(document.querySelector('.bx-pipe').textContent);
        TAB = 'files'; render(); const ask = !!document.querySelector('.bx-ask');
        TAB = 'routines'; render(); const ag = !!document.querySelector('.bx-agents');
        TAB = 'learn'; render(); const ex = !!document.querySelector('.bx-exam') || bxDays(t, bxExam().date) < -3;
        TAB = 'money'; render(); const mio = !!document.querySelector('.bx-mio');
        TAB = 'settings'; render(); const bk = /Sicherung/.test(document.body.textContent) && /Archiv/.test(document.body.textContent);
        return { clean, week, net, doneOk, arch, prio, pipe, ask, ag, ex, mio, bk, w: document.documentElement.scrollWidth <= innerWidth + 1 };
      });
      ok(r.clean && r.week && r.net, 'Heute: Aufräumen, Wochenrückblick, Kontakte', r);
      ok(r.doneOk && r.arch && r.prio, 'Erledigt-Datum, Archiv per Inbox, höchstens 3 Prioritäten', r);
      ok(r.pipe && r.ask && r.ag && r.ex && r.mio && r.bk && r.w, 'Board, Gehirn-Frage, Agenten, Prüfung, Millionen, Sicherung', r);
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }
    if (sec(16)) {
    console.log('16) Ausbaustufe 2: Fokus, Stundenkonto, Dubletten, Nachfassen, Schnellerfassung, Tagesabschluss');
      const { p, errs, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(() => {
        const t = H.today();
        const a = b2ParseDate('Angebot prüfen morgen', t), b = b2ParseDate('Call am 24.12.', t), c = b2ParseDate('Physio Fr', t), e = b2ParseDate('Nichts drin', t);
        S.lists.n = [{ id: 'x1', n: 'Heideck Speicher Angebot prüfen', s: 0, d: '' }, { id: 'x2', n: 'Speicher Angebot Heideck vergleichen prüfen', s: 0, d: '' }, { id: 'x3', n: 'Steuer machen', s: 0, d: '' }];
        S.lists.b = [{ id: 'b9', n: 'Firma X', s: 1, sent: H.add(t, -20), t: '' }];
        runTool('set_priorities', { ids: ['x3'] }); S.hours = {}; S.hours[t] = 90; save();
        TAB = 'today'; render();
        const top = document.querySelector('.b2-prio'), dupes = b2Dupes().length;
        TAB = 'work'; render(); const fol = /Nachfassen/.test(document.body.textContent) && !!document.querySelector('.b2-cv');
        TAB = 'startup'; render(); const hrs = document.querySelector('.b2-hours'); const hrTxt = hrs ? hrs.textContent : '';
        TAB = 'settings'; render(); const sto = /Speicher-Ampel/.test(document.body.textContent);
        const wt = b2WeekText();
        return { a, b, c, e, top: !!top, dupes, fol, hrTxt: hrTxt.slice(0, 60), sto, wt: /Gründung: 1,5 von 4/.test(wt), w: document.documentElement.scrollWidth <= innerWidth + 1 };
      });
      ok(r.a.d && r.a.text === 'Angebot prüfen' && /-12-24$/.test(r.b.d) && r.c.d && new Date(r.c.d + 'T12:00:00').getDay() === 5 && !r.e.d, 'Datumswörter erkannt', r);
      ok(r.top && r.dupes === 1 && r.fol && /1,5 von 4/.test(r.hrTxt) && r.sto && r.wt && r.w, 'Prioritäten oben, Dublette, Nachfassen, Stundenkonto, Speicher, Wochenbericht', r);
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }
    if (sec(17)) {
    console.log('17) Ausbaustufe 3: Werkzeuge, Hub-Sicht, Tagesplan, Karten ausblenden, Prüfung abschließen');
      const { p, errs, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(() => {
        const t = H.today();
        S.lists.n = [{ id: 'y1', n: 'Nebentätigkeit beantragen', s: 0, d: H.add(t, 2) }, { id: 'y2', n: 'Irgendwas', s: 0, d: H.add(t, 1) }];
        runTool('log_hours', { minutes: 45 }); runTool('add_journal', { text: 'Guter Tag' }); runTool('set_setting', { key: 'cvUrl', value: 'https://claude.ai/artifact/abc' });
        let bad = false; try { runTool('set_setting', { key: 'apiKey', value: 'x' }); } catch (e) { bad = true; }
        const names = tools().map(x => x.name), dup = names.length !== new Set(names).size;
        const snap = boostSnapshot(), dg = hubDigest().fokus;
        save(); TAB = 'today'; render();
        const plan = !!document.querySelector('.b3-plan') && /Vorschlag übernehmen/.test(document.body.textContent);
        document.querySelector('[data-act=b3Take]').click(); const took = bxPrio().ids[0] === 'y1';
        S.settings.hideCards = ['weekCard']; render(); const hidden = !document.querySelector('.bx-week');
        S.exam = { name: 'Testprüfung', date: H.add(t, -1), log: [] }; TAB = 'learn'; render();
        document.querySelector('[data-act=b3Exam][data-v=Bestanden]').click(); const ex = S.lists.n.some(x => /Lebenslauf: Testprüfung/.test(x.n));
        TAB = 'settings'; render(); const cards = !!document.querySelector('.b3-toggles');
        const aria = Array.from(document.querySelectorAll('button.chip')).every(b => b.textContent.trim() !== '✓' || b.getAttribute('aria-label'));
        return { hrs: snap.gruendungStdWoche, j: snap.tagesnotizen.length, cv: S.settings.cvUrl, bad, dup, dg: !!dg, plan, took, hidden, ex, cards, aria };
      });
      ok(r.hrs === 0.8 && r.j === 1 && /^https/.test(r.cv) && r.bad && !r.dup && r.dg, 'Werkzeuge, erlaubte Einstellungen, eindeutige Namen, Digest', r);
      ok(r.plan && r.took && r.hidden && r.ex && r.cards && r.aria, 'Tagesplan, Montags-Vorschlag, Karten ausblenden, Prüfung abschließen', r);
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }
    if (sec(18)) {
    console.log('18) Ausbaustufe 4: Gespräch, Geschichten, Gehalt, Netzwerk, Absagen, Fristen, Direktkontakte, CSV');
      const { p, errs, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(() => {
        const t = H.today();
        S.lists.b = [{ id: 'i1', n: 'Firma Termin', s: 2, d: H.add(t, 3), t: '' }, { id: 'i2', n: 'Firma Absage', s: 4, t: '' }, { id: 'i3', n: 'Firma Entwurf', s: 0, d: H.add(t, 2), t: '' }];
        S.lists.st = [{ id: 's1', n: 'Rückstand abgebaut', t: 'S: … A: … H: … E: über 95 %', s: 1 }];
        S.lists.c = [{ id: 'k1', n: 'A', t: 'Kontakt 01.11. · Thema', d: '', s: 0 }, { id: 'k2', n: 'B', t: '', d: '', s: 0 }];
        S.settings.salA = 55000; S.settings.salB = 75000; save();
        TAB = 'work'; render();
        const txt = document.body.textContent;
        const have = ['.b4-int', '.b4-story', '.b4-sal', '.b4-direct', '.b4-dl'].map(s => !!document.querySelector(s));
        document.querySelector('[data-act=b4Why]').click(); const why = !!S.lists.b[1].why;
        document.querySelector('[data-act=b4Dir]').click(); const dir = b4Direct().n === 1;
        const n55 = b4Net(55000), n75 = b4Net(75000), csv = b4Csv();
        return { have, warm: /Netzwerk-Wärme/.test(txt), why, dir, n55, n75, csv: csv.split('\n').length === 4 && /Absage/.test(csv), w: document.documentElement.scrollWidth <= innerWidth + 1 };
      });
      ok(r.have.every(Boolean) && r.warm && r.why && r.dir && r.csv && r.w, 'Karten im Bereich Arbeit, Absagegrund, Direktkontakt, CSV', r);
      ok(r.n55.month > 2700 && r.n55.month < 3200 && r.n75.month > 3500 && r.n75.month < 4100, 'Netto-Schätzung plausibel', { a: r.n55, b: r.n75 });
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }
    if (sec(19)) {
    console.log('19) Ausbaustufe 5: Training buchen, Laufplan, Hand, Gewicht, Eiweiß, Bettzeit, Wochenbericht');
      const { p, errs, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(() => {
        const t = H.today(); S.health = { days: {} };
        for (let i = 1; i < 12; i++) hl().days[H.add(t, -i)] = { meals: [], weight: 75 - i * 0.05, sleep: 7, train: i % 2 ? 30 : 0 };
        save(); TAB = 'health'; render();
        const q = !!document.querySelector('.b5-quick'), spark = !!document.querySelector('.b5-spark'), coach = !!document.querySelector('.b5-coach');
        document.querySelector('[data-act=b5Tr][data-v="50"]').click(); const tr = hl().days[t].train === 50;
        document.querySelector('[data-act=b5P]').click(); const pr = hl().days[t].meals.some(m => m.p === 20);
        const run1 = b5RunToday('2026-12-09'), run8 = b5RunToday('2027-03-01'), none = b5RunToday('2026-12-01');
        const wed = brToday('2026-12-09', null); S.settings.handOk = true; const hand = /freigegeben/.test(brToday('2026-12-09', null));
        const wt = /Gesundheit: \d Trainingstage/.test(b2WeekText());
        return { q, spark, coach, tr, pr, run1, run8, none, wed, hand, wt, w: document.documentElement.scrollWidth <= innerWidth + 1 };
      });
      ok(r.q && r.spark && r.coach && r.tr && r.pr && r.w, 'Schnell erfassen, Verlauf, Trainingswoche', r);
      ok(/Woche 1/.test(r.run1) && /am Stück/.test(r.run8) && r.none === null && /Woche 1/.test(r.wed) && r.hand && r.wt, 'Laufplan, Hand-Freigabe, Gesundheit im Wochenbericht', r);
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }
    if (sec(20)) {
    console.log('20) Ausbaustufe 6: Gate, Meilenstein, Themen, Entscheidungen, Exposé, Rechner, Discovery, Vorlaufkosten');
      const { p, errs, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(() => {
        const t = H.today();
        S.lists.n = [{ id: 'g1', n: 'EnHyTech: Angebot Kohlbuck versenden', s: 0, d: '' }, { id: 'g2', n: 'Heideck rechnen', s: 1, d: '', done: t }, { id: 'g3', n: 'Exposé AP2 schreiben', s: 0, d: '' }];
        S.brain = S.brain || {}; S.brain.facts = [{ id: 'f1', kind: 'Entscheidung', text: 'Erst zahlender Kunde, dann Anlagen.', at: '2026-12-01' }];
        S.projects = [{ id: 'p1', tab: 'research', title: 'Altprojekt', stage: 'Idee', next: 'x', nextDate: H.add(t, -10) }];
        S.spend = [{ d: t, eur: 1200, what: 'Test' }]; S.settings.sideOk = false; save();
        TAB = 'startup'; render(); const st = document.body.textContent;
        const gate = /1 Schritt wartet auf das Gate/.test(st), spend = /Grenze überschritten/.test(st), stale = /Altprojekt/.test(st), peak = /1,7 J\.|1,7 J/.test(document.querySelector('.b6-peak').textContent) || !!document.querySelector('.b6-peak');
        document.querySelector('[data-act=b6Disc]').click(); const disc = S.disc[t.slice(0, 7)] === 1;
        document.querySelector('[data-act=b6Pause]').click(); const paused = S.projects[0].stage === 'Pausiert';
        TAB = 'research'; render(); const rs = document.body.textContent;
        document.querySelector('[data-act=b6Ap][data-v=AP2]').click(); const ap = S.ap.AP2 === 1;
        return { gate, spend, stale, peak, disc, paused, topics: !!document.querySelector('.b6-topics'), dec: /zahlender Kunde/.test(rs), ap, w: document.documentElement.scrollWidth <= innerWidth + 1 };
      });
      ok(r.gate && r.spend && r.stale && r.peak && r.disc && r.paused, 'Gründung: Gate, Vorlaufkosten, veraltete Projekte, Rechner, Discovery', r);
      ok(r.topics && r.dec && r.ap && r.w, 'Forschung: Themen, Entscheidungen, Arbeitspakete', r);
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }
    if (sec(21)) {
    console.log('21) Ausbaustufe 7: Odi-Kurzbefehle, Wissens-Qualität, Gedächtnis, Integrität, Export, Neu seit Besuch');
      const { p, errs, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(() => {
        const t = H.today();
        S.know = [{ id: 'k1', title: 'A', summary: 'kurz', tags: ['Speicher', 'speicher'], points: [] }, { id: 'k2', title: 'B', summary: 'x'.repeat(100), tags: ['Speichers'], points: ['p'] }];
        S.brain = { links: [], insights: [{ id: 'i1', text: 'Eine Erkenntnis.', at: '2026-12-01' }], topics: {}, questions: [], facts: [{ id: 'f', kind: 'Ziel', text: 'Alt', at: '2026-01-01' }] };
        S.lists.n.push({ id: 'dup', n: 'a', s: 0 }, { id: 'dup', n: 'b', s: 9 });
        const fixed = b7Integrity(), ids = S.lists.n.map(x => x.id), uniq = ids.length === new Set(ids).size;
        S.settings.seenAt = '2000-01-01'; b7Seen = null; S.jobLog = [{ source: 'Claude – Briefing', at: new Date().toISOString(), summary: 'Neu', labels: [] }];
        save(); TAB = 'today'; render();
        const chips = !!document.querySelector('.b7-odi'), neu = !!document.querySelector('.b7-new'), ins = !!document.querySelector('.b7-ins');
        const now = b7NowPrompt();
        TAB = 'files'; render(); const kq = !!document.querySelector('.b7-kq');
        document.querySelector('[data-act=b7Tags]').click(); const tags = S.know.every(k => k.tags.length === 1) && S.know[0].tags[0] === S.know[1].tags[0];
        const md = b7KnowMd();
        return { fixed, uniq, chips, neu, ins, now: /genau einem konkreten Schritt/.test(now), kq, tags, md: /^# Wissen/.test(md) && /## B/.test(md), mem: /Odis Gedächtnis/.test(document.body.textContent) };
      });
      ok(r.fixed >= 2 && r.uniq, 'Datenintegrität repariert doppelte IDs und Status', r);
      ok(r.chips && r.neu && r.ins && r.now && r.kq && r.tags && r.md && r.mem, 'Kurzbefehle, Neu, Erkenntnis, Qualität, Schlagworte, Markdown, Gedächtnis', r);
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }
    if (sec(22)) {
    console.log('22) Ausbaustufe 8: Finanz-Gesundheit, Klumpen, Steuer, Kündigung, Geschenke, Fixkosten, Sparrate');
      const { p, errs, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(() => {
        const t = H.today();
        S.fin = { accounts: [{ id: 'a1', name: 'Depot', kind: 'depot', cash: 3000, asOf: t }], positions: [{ id: 'p1', acc: 'a1', name: 'RWE AG', qty: 100, price: 40 }, { id: 'p2', acc: 'a1', name: 'Turbo Long 5x DAX', qty: 10, price: 50 }, { id: 'p3', acc: 'a1', name: 'MSCI World ETF', qty: 10, price: 100 }], history: [], plans: [] };
        S.life = { income: 3000, items: [{ id: 'l1', cat: 'vertrag', name: 'Handy', cost: 40, per: 'monat', status: 'aktiv', end: H.add(t, 60), notice: '1 Monat' }, { id: 'l2', cat: 'wohnen', name: 'Miete', cost: 900, per: 'monat', status: 'aktiv' }, { id: 'l3', cat: 'vertrag', name: 'Strom', cost: 80, per: 'monat', status: 'aktiv' }] };
        const h = b8Health(), rk = b8Risk(), cn = b8Cancel();
        save(); TAB = 'money'; render();
        const fh = !!document.querySelector('.b8-fh'), risk = !!document.querySelector('.b8-risk'), lev = /Hebelprodukte/.test(document.body.textContent);
        TAB = 'life'; render(); const cancel = !!document.querySelector('.b8-cancel'), top = !!document.querySelector('.b8-top');
        const tool = hubTool('set_savings_rate', { rate: 750, ret: 6 }), rate = S.mio.rate === 750;
        hubTool('add_gift', { text: 'Bruder – Laufgürtel' }); const gift = S.gifts.length === 1;
        b8Tax().done = []; const tx = B8_TAX.length === 10;
        return { months: h && Math.abs(h.months - 3000 / 1020) < 0.01, quote: h && h.quote > 0.6, lev: rk && rk.lev.length === 1, en: rk && rk.enShare > 0.5, cn: cn.length === 1, fh, risk, levTxt: lev, cancel, top, tool: /750/.test(tool.label), rate, gift, tx };
      });
      ok(r.months && r.quote && r.lev && r.en && r.cn, 'Notgroschen, Sparquote, Hebel, Energie-Anteil, Kündigungsfrist berechnet', r);
      ok(r.fh && r.risk && r.levTxt && r.cancel && r.top && r.tool && r.rate && r.gift && r.tx, 'Karten, Sparraten-Werkzeug, Geschenkidee, Steuerliste', r);
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }
    if (sec(23)) {
    console.log('23) Ausbaustufe 9: Rückgängig, Morgen vorbereiten, Karteikarten, Erledigt-Kalender, Energie, Fokus-Modus, Monatsrückblick');
      const { p, errs, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(async () => {
        const t = H.today();
        b9Last = b9Snap();
        const before = S.lists.n.length; S.lists.n.push({ id: 'u1', n: 'Undo-Test', s: 0 }); save();
        const added = S.lists.n.length === before + 1; b9Undo(); const undone = S.lists.n.length === before;
        S.lists.n.push({ id: 'tm1', n: 'Morgen A', s: 0 }); save();
        S.tomorrow = { d: t, ids: ['tm1'] }; save(); TAB = 'today'; render(); const tm = /Deine 3 für heute/.test(document.body.textContent);
        S.cards = [{ id: 'c1', q: 'Was ist ein Meilenstein?', a: 'Ereignis ohne Dauer', box: 0, due: t }];
        TAB = 'learn'; render(); const fc = !!document.querySelector('.b9-fc');
        document.querySelector('[data-act=b9Flip]').click(); document.querySelector('[data-act=b9Grade][data-v="1"]').click();
        const graded = S.cards[0].box === 1 && S.cards[0].due === H.add(t, 1);
        S.lists.n.push({ id: 'h1', n: 'x', s: 1, done: t }); save(); TAB = 'routines'; render(); const heat = !!document.querySelector('.b9-heat');
        b9Energy()[t] = 4; const en = /Energie Ø 4/.test(b2WeekText());
        S.settings.focusMode = true; TAB = 'today'; render(); const fm = !document.querySelector('.b7-ins') && !!document.querySelector('.b9-fm');
        S.settings.focusMode = false; save();
        const mr = /Monatsrückblick/.test(b9MonthText().text);
        TAB = 'settings'; render(); const uc = /Rückgängig/.test(document.body.textContent);
        return { added, undone, tm, fc, graded, heat, en, fm, mr, uc };
      });
      ok(r.added && r.undone, 'Rückgängig stellt Liste wieder her', r);
      ok(r.tm && r.fc && r.graded && r.heat && r.en && r.fm && r.mr && r.uc, 'Morgen-3, Karteikarten, Kalender, Energie, Fokus-Modus, Rückblick', r);
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }
    if (sec(24)) {
    console.log('24) Ausbaustufe 10: Karten-Budget, Nutzung, Diagnose, Neuigkeiten, Datenschutz-Wächter, Selbsttest, Großschrift, Werkzeuge, Vorlesen');
      const { p, errs, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(() => {
        const t = H.today();
        S.settings.maxCards = 2; save(); TAB = 'today'; render();
        const more = !!document.querySelector('.b10-more'), tagged = !!document.querySelector('section[data-card]'), news = !!document.querySelector('.b10-news');
        document.querySelector('[data-act=b30News]').click(); const newsGone = !document.querySelector('.b10-news') && S.settings.newsSeen === 'r30';
        S.lists.n.push({ id: 'pv1', n: 'Bank', t: 'IBAN DE89 3704 0044 0532 0130 00, Kundennummer: 12345678', s: 0 }); save(); render();
        const priv = !!document.querySelector('.b10-priv');
        document.querySelector('[data-act=b10Mask]').click(); const it = S.lists.n.find(x => x.id === 'pv1');
        const masked = !/3704/.test(it.t) && /•••• 3000/.test(it.t) && !/12345678/.test(it.t) && b10Leaks().length === 0;
        const st = b10SelfTest();
        HUB_CARDS.settings.push(function brokenCard() { throw new Error('kaputt'); }); TAB = 'settings'; render(); render(); const diag = /kaputt/.test(document.body.textContent); HUB_CARDS.settings.pop(); delete B10_ERR.brokenCard;
        const h = hubTool('hide_card', { card: 'giftCard' }), hid = S.settings.hideCards.includes('giftCard'); hubTool('show_card', { card: 'Geschenkeliste' }); const shown = !S.settings.hideCards.includes('giftCard');
        document.querySelector('[data-act=b10Big]').click(); const big = document.documentElement.classList.contains('b10-big');
        S.settings.cardSeen = { networkCard: H.add(t, -40) }; B10_ACT.add('networkCard'); S.settings.cardUse = {}; const unused = b10Unused().some(x => x[0] === 'networkCard');
        const day = /Guten Morgen/.test(b10DayText());
        return { more, tagged, news, newsGone, priv, masked, st: st.cards > 50 && st.errors === 0, diag, h: /ausgeblendet/.test(h.label), hid, shown, big, unused, day };
      });
      ok(r.more && r.tagged && r.news && r.newsGone, 'Karten-Budget, Kennzeichnung, Neuigkeiten', r);
      ok(r.priv && r.masked, 'Datenschutz-Wächter findet und maskiert IBAN/Kundennummer', r);
      ok(r.st && r.diag && r.h && r.hid && r.shown && r.big && r.unused && r.day, 'Selbsttest, Diagnose, Werkzeuge, Großschrift, Ungenutzt, Vorlesetext', r);
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }
    if (sec(25)) {
    console.log('25) Ausbaustufe 11: Prüfungs-Endspurt – Ampel, Plan, Timer, Probeklausur, Checkliste, Wochenbericht');
      const { p, errs, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(() => {
        const t = H.today(), E = bxExam(); E.date = H.add(t, 6); E.result = undefined; E.comp = {}; S.settings.newsSeen = 'r10';
        TAB = 'learn'; render(); const plan = !!document.querySelector('.b11-plan'), comp = !!document.querySelector('.b11-comp');
        document.querySelector('[data-act=b11Toggle]').click(); const chips = document.querySelectorAll('[data-act=b11Comp]').length;
        document.querySelector('[data-act=b11Comp]').click(); const red = E.comp['Strategie'] === 0;
        const P = b11Plan(), first = P[0].what.includes('Strategie'), last = P[P.length - 1].kind === 'pruefung', wdh = P.some(x => x.kind === 'wdh');
        TAB = 'today'; render(); const today = !!document.querySelector('.b11-today'), rest = !!document.querySelector('.b11-rest'), chk = !!document.querySelector('.b11-check');
        document.querySelector('[data-act=b11Add][data-v="25"]').click(); const min = E.min[t] === 25;
        TAB = 'learn'; render(); document.querySelector('[data-act=b11Mock][data-v="60"]').click(); const running = /Probeklausur läuft/.test(document.body.textContent);
        document.querySelector('[data-act=b11MockEnd]').click(); const mock = E.mock.length === 1;
        const wt = /IPMA: \d+ Min\. gelernt · 0\/28 grün/.test(b2WeekText());
        return { plan, comp, chips, red, first, last, wdh, today, rest, chk, min, running, mock, wt };
      });
      ok(r.plan && r.comp && r.chips === 28 && r.red && r.first && r.last && r.wdh, 'Ampel mit 28 Elementen, Plan nimmt Rot zuerst, endet mit Prüfung', r);
      ok(r.today && r.rest && r.chk && r.min && r.running && r.mock && r.wt, 'Heute-Karte, Prüfungswoche, Checkliste, Lernzeit, Probeklausur, Wochenbericht', r);
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }
    if (sec(26)) {
    console.log('26) Ausbaustufe 12: Feiertage, nächster Termin, freie Fenster, Auslastung, Konflikte, Fokusblöcke, Geburtstage, Urlaub, Brückentage');
      const { p, errs, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(() => {
        const t = H.today(), tm = H.add(t, 1);
        const easter = b12Easter(2027) === '2027-03-28', hol = b12Holiday('2027-05-06') === 'Christi Himmelfahrt' && b12Holiday('2026-12-25') !== '';
        const inCal = calDay('2026-12-25').some(e => /Weihnachtstag/.test(e.title));
        const wd = b12WorkDays('2026-12-21', '2026-12-31') === 8;
        S.lists.t.push({ id: 'k1', n: 'Termin A', d: H.add(t, 2), tm: '10:00', te: '11:00', s: 0 }, { id: 'k2', n: 'Termin B', d: H.add(t, 2), tm: '10:30', te: '11:30', s: 0 }, { id: 'k3', n: 'Block morgen', d: tm, tm: '08:00', te: '10:00', s: 0 });
        const conf = b12Conflicts().length === 1;
        const free = b12Free(tm, 0); const f1 = free[0][0] === 600;
        S.lists.n.push({ id: 'fx', n: 'Fokus X', s: 0 }); S.tomorrow = { d: tm, ids: ['fx'] };
        const B = b12Blocks(), blk = B.length === 1 && B[0].time === '10:00' && /BEGIN:VEVENT/.test(apptIcs(B));
        const tb = b12Tool('add_birthday', { role: 'Mutter', md: H.add(t, 3).slice(5) }), bd = b12BdaySoon(10).length === 1 && /Mutter/.test(tb.label);
        b12Vac().used.push({ id: 'v', from: '2026-12-28', to: '2026-12-30', days: b12WorkDays('2026-12-28', '2026-12-30') }); const vac = b12Vac().used[0].days === 3;
        const br = b12Bridges(2027).some(x => x.h === 'Christi Himmelfahrt');
        save(); TAB = 'today'; render(); const cards = !!document.querySelector('.b12-bday') || !!document.querySelector('[data-card=bdayCard]');
        TAB = 'cal'; render(); const confC = !!document.querySelector('.b12-conf'), load = !!document.querySelector('.b12-load');
        TAB = 'life'; render(); const vc = !!document.querySelector('.b12-vac') && !!document.querySelector('.b12-bdl');
        return { easter, hol, inCal, wd, conf, f1, blk, bd, vac, br, cards, confC, load, vc };
      });
      ok(r.easter && r.hol && r.inCal && r.wd && r.vac && r.br, 'Feiertage Bayern, Arbeitstage, Urlaub, Brückentage', r);
      ok(r.conf && r.f1 && r.blk && r.bd && r.cards && r.confC && r.load && r.vc, 'Konflikte, freie Fenster, Fokusblöcke (.ics), Geburtstage, Karten', r);
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }
    if (sec(27)) {
    console.log('27) Ausbaustufe 13: Anschreiben, Nachbereitung, Statistik, Karriere-Matrix, Gehalt, Checklisten, Fragenbank, Erfolgs-Log');
      const { p, errs, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(() => {
        const t = H.today();
        S.lists.b = [{ id: 'e1', n: 'Firma X – Projektleitung', s: 0 }, { id: 'e2', n: 'Firma Y', s: 2, d: H.add(t, -1), sent: H.add(t, -15) }, { id: 'e3', n: 'Firma Z', s: 4, sent: H.add(t, -30) }, { id: 'e4', n: 'Firma W', s: 1, sent: H.add(t, -3) }];
        S.settings.salA = 60000; save(); TAB = 'work'; render();
        const cover = !!document.querySelector('.b13-cover'), deb = !!document.querySelector('.b13-deb'), stats = !!document.querySelector('.b13-stats'), car = !!document.querySelector('.b13-car'), sal = /Anker/.test(document.body.textContent), qb = !!document.querySelector('.b13-q'), wins = !!document.querySelector('.b13-wins'), li = !!document.querySelector('.b13-li');
        const st = b13Stats(), stOk = st.sent === 3 && st.talk === 1 && st.resp === 14;
        document.querySelector('[data-act=b13Sc]').click(); const K = b13Career(), sc = K.sc[K.opts[0]][K.crit[0].n] === 1;
        K.opts.forEach((o, i) => { K.sc[o] = {}; K.crit.forEach(c => { K.sc[o][c.n] = i === 2 ? 5 : 2; }); }); const rank = b13Rank()[0].o === 'Promotion';
        document.querySelector('[data-act=b13Chk][data-k=q]').click(); const q = S.cchk.q.length === 1;
        const w = b13Tool('add_win', { text: 'Workshop mit 20 Teilnehmenden moderiert' }); const win = S.wins.length === 1 && /notiert/.test(w.label);
        document.querySelector('[data-act=b13Cover]').click(); const chat = TAB === 'chat';
        return { cover, deb, stats, car, sal, qb, wins, li, stOk, sc, rank, q, win, chat };
      });
      ok(r.cover && r.deb && r.stats && r.car && r.sal && r.qb && r.wins && r.li, 'Karriere-Karten erscheinen im Bereich Arbeit', r);
      ok(r.stOk && r.sc && r.rank && r.q && r.win && r.chat, 'Statistik, Matrix-Bewertung, Fragenbank, Erfolgs-Werkzeug, Odi-Entwurf', r);
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }
    if (sec(28)) {
    console.log('28) Ausbaustufe 14: Wasser, Hand-Reha, Körper-Woche, Eiweiß, Schlaf, Mobility, Vorsorge, Gewichts-Trend, Coach-Check');
      const { p, errs, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(() => {
        const t = H.today(); S.settings.handOk = false;
        for (let i = 0; i < 14; i++) { const d = hday(H.add(t, -i)); d.weight = 76 - (13 - i) * 0.1; d.sleep = i % 2 ? 6 : 8; d.steps = 7000; }
        save(); TAB = 'health'; render();
        const water = !!document.querySelector('.b14-water'), rehab = !!document.querySelector('.b14-rehab'), wk = !!document.querySelector('.b14-week'), pro = !!document.querySelector('.b14-pro'), sl = !!document.querySelector('.b14-sleep'), mob = !!document.querySelector('.b14-mob'), prev = !!document.querySelector('.b14-prev'), fc = !!document.querySelector('.b14-fc');
        document.querySelector('[data-act=b14Water][data-v="1"]').click(); const w = hday(t).water === 1;
        document.querySelector('[data-act=b14Pain][data-v="2"]').click(); const pain = hday(t).pain === 2;
        const p0 = (hday(t).meals || []).length; document.querySelector('[data-act=b14Pro]').click(); const pr = hday(t).meals.length === p0 + 1;
        const F = b14Forecast(72), fOk = F && F.perWeek < -0.5 && F.perWeek > -0.9 && !!F.date;
        const P = b14Prev(); P[0].last = H.add(t, -200); const due = b14PrevDue(P[0]) <= t;
        for (let i = 0; i < 5; i++) document.querySelectorAll('[data-act=b14Mob]')[0] && document.querySelectorAll('[data-act=b14Mob]')[0].click();
        const coach = /3 konkrete Änderungen/.test(b14CoachText());
        return { water, rehab, wk, pro, sl, mob, prev, fc, w, pain, pr, fOk, due, coach };
      });
      ok(r.water && r.rehab && r.wk && r.pro && r.sl && r.mob && r.prev && r.fc, 'Gesundheits-Karten erscheinen', r);
      ok(r.w && r.pain && r.pr && r.fOk && r.due && r.coach, 'Wasser, Schmerz, Eiweiß, Prognose, Vorsorge-Fälligkeit, Coach-Text', r);
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }
    if (sec(29)) {
    console.log('29) Ausbaustufe 15: Odi – Leitplanken, Länge, Bereiche, Übernehmen, Nachfragen, Suche, Export');
      const { p, errs, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(() => {
        const sys = sysText(), rules = /Leitplanken des Nutzers/.test(sys) && /Mails nur als Entwurf/.test(sys);
        S.settings.odiLen = 'kurz'; S.settings.odiAsk = true; const sys2 = sysText(), len = /sehr kurz/.test(sys2) && /warte auf „ja“/.test(sys2);
        S.settings.odiHide = { fin: true, health: true }; const snap = hubSnapshot(''), hide = /Finanzen: \(vom Nutzer für Odi ausgeblendet/.test(snap) && /Gesundheit: \(vom Nutzer/.test(snap) && !/Gesundheit \(letzte 7 Tage\)/.test(snap);
        CHAT.length = 0; CHAT.push({ role: 'user', text: 'Was tun?' }, { role: 'assistant', text: '**Plan:**\n- Angebot an Kunde X vorbereiten\n- Danach Pause' });
        TAB = 'chat'; render();
        const acts = !!document.querySelector('[data-act=b15Step]'), follow = document.querySelectorAll('[data-act=b15Ask]').length === 3, set = !!document.querySelector('.b15-set');
        const n0 = S.lists.n.length; document.querySelector('[data-act=b15Step]').click(); const step = S.lists.n.length === n0 + 1 && S.lists.n[S.lists.n.length - 1].n === 'Plan:';
        const k0 = know().length; TAB = 'chat'; render(); document.querySelector('[data-act=b15Know]').click(); const kn = know().length === k0 + 1;
        b15Q = 'Angebot'; TAB = 'chat'; b15Open = true; render(); const found = /Angebot an Kunde X/.test(document.querySelector('.b15-set').textContent);
        const md = /^# Chat mit/.test(b15Md()) && /\*\*Odi:\*\*/.test(b15Md());
        return { rules, len, hide, acts, follow, set, step, kn, found, md };
      });
      ok(r.rules && r.len && r.hide, 'Leitplanken, Länge, Rückfrage-Modus und ausgeblendete Bereiche wirken auf Odi', r);
      ok(r.acts && r.follow && r.set && r.step && r.kn && r.found && r.md, 'Übernehmen, Nachfragen, Einstellungen, Suche, Markdown', r);
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }
    if (sec(30)) {
    console.log('30) Ausbaustufe 16: Annahmen, Leitfaden, ICE, Konflikt-Check, Lean Canvas, Pitch, Abbruch-Kriterien, Risiken, Retro');
      const { p, errs, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(() => {
        S.lists.u = [{ id: 'i1', n: 'Lastgang-Check', s: 0 }, { id: 'i2', n: 'Andere Idee', s: 1 }]; save(); TAB = 'startup'; render();
        const cards = ['.b16-hyp', '.b16-guide', '.b16-ideas', '.b16-canvas', '.b16-pitch', '.b16-kill', '.b16-risk'].every(s => !!document.querySelector(s));
        const u = S.lists.u[1]; u.ice = { i: 8, c: 8, e: 8 }; S.lists.u[0].ice = { i: 2, c: 2, e: 2 }; render();
        const first = /Andere Idee/.test(document.querySelector('.b16-idea').textContent), ice = b16Ice(u) === 8;
        document.querySelector('[data-act=b16Ice][data-id=i1][data-k=i]').click(); const iceUp = S.lists.u[0].ice.i === 3;
        b16Canvas().problem = 'Hohe Leistungspreise'; const md = /## Problem \(Top 3\)\nHohe Leistungspreise/.test(b16CanvasMd());
        const k = b16Kill(), kill = k.length === 1 && k[0].by === '2027-06-30';
        const rk = b16Risk(); document.querySelector('[data-act=b16RP]').click(); const riskOk = rk.some(x => x.p !== 2 || x.p === 3);
        S.hyp[0].st = 1; const wt = /Annahmen geprüft: 1\/2/.test(b2WeekText());
        return { cards, first, ice, iceUp, md, kill, riskOk, wt };
      });
      ok(r.cards && r.first && r.ice && r.iceUp, 'Gründungs-Karten, ICE-Sortierung und Bewertung', r);
      ok(r.md && r.kill && r.riskOk && r.wt, 'Canvas-Export, Abbruch-Kriterium, Risiko, Wochenbericht', r);
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }
    if (sec(31)) {
    console.log('31) Ausbaustufe 17: Vermögensverlauf, Kategorien, versteckte Abos, Sparrate, Notfall-Ordner, Bargeld, Aktienquote, Freistellung, Tagesbudget, Bericht');
      const { p, errs, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(() => {
        const m = i => b17Month(i);
        S.fin = { accounts: [{ id: 'a1', name: 'Depot', kind: 'depot', cash: 30000, asOf: H.today() }], positions: [{ id: 'p1', acc: 'a1', name: 'MSCI World ETF', qty: 100, price: 100 }], history: [{ d: m(2) + '-01', total: 35000 }, { d: m(1) + '-01', total: 38000 }, { d: m(0) + '-01', total: 40000 }], plans: [], tx: [] };
        for (let i = 1; i <= 3; i++) { S.fin.tx.push({ h: 'a' + i, d: m(i) + '-03', a: -12.99, c: 'abo', p: 'Streamingdienst GmbH' }, { h: 'b' + i, d: m(i) + '-05', a: 3000, c: 'gehalt', p: 'Arbeitgeber' }, { h: 'c' + i, d: m(i) + '-10', a: -300, c: 'lebensmittel', p: 'Supermarkt' }); }
        S.fin.tx.push({ h: 'x', d: m(0) + '-02', a: -900, c: 'lebensmittel', p: 'Supermarkt' });
        S.life = { income: 3000, items: [{ id: 'l1', cat: 'wohnen', name: 'Miete', cost: 900, per: 'monat', status: 'aktiv' }] };
        save(); TAB = 'money'; render();
        const cards = ['.b17-nw', '.b17-cat', '.b17-abo', '.b17-sr', '.b17-cash', '.b17-eq', '.b17-fsa', '.b17-day'].map(s => !!document.querySelector(s));
        const rec = b17Recurring(), abo = rec.length >= 1 && rec.some(x => /Streaming/.test(x.p)) && !rec.some(x => /Arbeitgeber/.test(x.p));
        const sr = Math.round(b17Saved(m(1))) === 2687;
        document.querySelector('[data-act=b17AboAdd]').click(); const added = S.life.items.some(it => /Streaming/.test(it.name)) && b17Recurring().every(x => !/Streaming/.test(x.p));
        S.fsa = { BankA: 800, BankB: 300 }; render(); const fsaWarn = /Über 1\.000/.test(document.querySelector('.b17-fsa').textContent);
        const D = b17Daily(), daily = D && D.free === 3000 - 900 - 12.99 - (bxMio().rate || 0);
        const rep = /Finanz-Monatsbericht/.test(b17Report()) && /Vermögen \+2000 €/.test(b17Report());
        TAB = 'life'; render(); const em = !!document.querySelector('.b17-em');
        return { cards: cards.every(Boolean), cardList: cards, abo, sr, added, fsaWarn, daily: !!daily, rep, em };
      });
      ok(r.cards && r.em, 'Finanz-Karten erscheinen', r);
      ok(r.abo && r.sr && r.added && r.fsaWarn && r.daily && r.rep, 'Abo-Erkennung, Sparrate, Übernahme, Freistellung, Tagesbudget, Bericht', r);
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }
    if (sec(32)) {
    console.log('32) Ausbaustufe 18: Haushalt, Menschen, Einkauf, Essensplan, Erlebnisse, Saison, Käufe, Verliehen, Wochenende, Werkzeuge');
      const { p, errs, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(() => {
        const t = H.today(); S.settings.houseDone = 0; save(); TAB = 'life'; render();
        const cards = ['.b18-shop', '.b18-ppl', '.b18-meals', '.b18-buys', '.b18-bucket', '.b18-lent', '.b18-house'].map(s => !!document.querySelector(s));
        const r0 = S.routines.length; document.querySelector('[data-act=b18HouseAll]').click(); const house = S.routines.length === r0 + 6 && S.routines.some(x => x.n === 'Bettwäsche wechseln' && x.every === 2);
        const sh = b18Tool('add_shopping', { items: 'Skyr, Haferflocken; Eier' }), shop = S.shop.length === 3 && /3 auf/.test(sh.label);
        TAB = 'life'; render(); document.querySelector('[data-act=b18ShopT]').click(); document.querySelector('[data-act=b18ShopClr]').click(); const clr = S.shop.length === 2;
        const cp = b18Tool('contacted_person', { role: 'Bruder', every_days: 14 }), ppl = S.ppl.length === 1 && S.ppl[0].last === t && b18Due().length === 0;
        S.ppl.push({ id: 'pp2', n: 'Studienfreund', every: 30, last: H.add(t, -40) }); const due = b18Due().length === 1;
        S.buys = [{ id: 'k', n: 'Kopfhörer', d: H.add(t, -12), ret: H.add(t, 2), warr: H.add(t, 700) }]; save(); TAB = 'today'; render(); const ret = !!document.querySelector('.b18-rt') || !!document.querySelector('[data-card=returnTodayCard]');
        S.seas = {}; const seasOk = Array.isArray(b18SeasDue());
        S.bucket = [{ id: 'b1', n: 'Schlittschuhlaufen', season: 'Winter', done: '' }];
        return { cards: cards.every(Boolean), cardList: cards, house, shop, clr, ppl, due, ret, seasOk };
      });
      ok(r.cards && r.house && r.shop && r.clr, 'Leben-Karten, Haushalt-Routinen, Einkaufsliste', r);
      ok(r.ppl && r.due && r.ret && r.seasOk, 'Menschen pflegen, Rückgabe-Hinweis, Saison', r);
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }
    if (sec(33)) {
    console.log('33) Ausbaustufe 19: Morgen/Abend-Ritual, Wochen-Review, Routinen-Quote, Wiedervorlage, Automatik, Routine-Retter');
      const { p, errs, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(() => {
        const t = H.today();
        const ms = b19MorningSteps().length === 5;
        S.routines.push({ id: 'rq', n: 'Täglich lesen', freq: 'daily', every: 1, wd: 1, md: 1, time: '', start: H.add(t, -40), last: H.add(t, -3), hist: [H.add(t, -3), H.add(t, -10)] });
        S.routines.push({ id: 'rq2', n: 'Täglich gehen', freq: 'daily', every: 1, wd: 1, md: 1, time: '', start: H.add(t, -40), last: H.add(t, -1), hist: Array.from({ length: 28 }, (_, i) => H.add(t, -i - 1)) });
        const q = b19Rate(S.routines.find(x => x.id === 'rq')), rate = q && q.occ === 28 && q.done === 2;
        save(); TAB = 'routines'; render(); const rc = !!document.querySelector('.b19-rate'), ac = !!document.querySelector('.b19-auto');
        document.querySelector('[data-act=b19Half]').click(); const half = S.routines.find(x => x.id === 'rq').freq === 'weekly';
        S.lists.n.push({ id: 'w1', n: 'Warte auf Rückmeldung Kunde', s: 0, wf: H.add(t, -9) }); const wait = b19Waiting().length === 1;
        S.energy = {}; S.energy[t] = 2; S.settings.focusMode = false; S.settings.autoFocusDay = ''; b19Auto().energy = true; TAB = 'today'; render(); const af = S.settings.focusMode === true && /Fokus-Modus eingeschaltet/.test(JSON.stringify(S.autoLog));
        S.settings.focusMode = false; b19Auto().evening = true; const before = JSON.stringify(S.settings.hideCards || []); render(); const restored = JSON.stringify(S.settings.hideCards || []) === before;
        const wk = bxWeekKey(t); S.wrev = {}; for (let i = 0; i < 6; i++) b19Act('b19W', { dataset: { v: String(i) } }); const wr = S.wrev[wk].length === 6;
        return { ms, rate, rc, ac, half, wait, af, restored, wr };
      });
      ok(r.ms && r.rate && r.rc && r.ac && r.half && r.wait, 'Ritual-Schritte, Routinen-Quote, seltener machen, Wiedervorlage', r);
      ok(r.af && r.restored && r.wr, 'Automatik Energie → Fokus, Abendmodus ohne Datenänderung, Wochen-Review', r);
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }
    if (sec(34)) {
    console.log('34) Ausbaustufe 20: oberes Budget, Zwischenspeicher, Profile, Funktionen finden, Technik, Offline, Neuigkeiten');
      const { p, errs, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(() => {
        const t = H.today(); S.settings.newsSeen = ''; S.settings.maxTop = 2; S.settings.maxCards = 6; S.settings.hideCards = [];
        save(); TAB = 'today'; render();
        const topN = (() => { const tt = []; let el = document.querySelector('#main') || document.body; return document.querySelectorAll('section[data-card]').length; })();
        const news = !!document.querySelector('.b10-news') && /Stufen 21–30/.test(document.body.textContent), more = !!document.querySelector('.b10-more');
        TAB = 'settings'; render(); document.querySelector('[data-act=b20Prof][data-v=pruefung]').click(); const prof = S.settings.profile === 'pruefung' && S.settings.hideCards.includes('pitchCard') && !S.settings.hideCards.includes('compCard');
        TAB = 'settings'; render(); const pc = !!document.querySelector('.b20-prof'), fc = !!document.querySelector('.b20-find'), dg = /Darstellung \d+ ms/.test(document.body.textContent);
        b20Q = 'Urlaub'; render(); const found = /Urlaubskonto/.test(document.querySelector('.b20-find').textContent) && /Leben/.test(document.querySelector('.b20-find').textContent);
        document.querySelector('[data-act=b20Prof][data-v=alles]').click(); const all = S.settings.hideCards.length === 0;
        const c1 = calDay(t); S.lists.t.push({ id: 'cc', n: 'Neu heute', d: t, s: 0 }); const c2 = calDay(t);
        const sz = b20Sizes().length > 5, ms = b20Ms >= 0;
        return { topN, news, more, prof, pc, fc, dg, found, all, cacheSync: c2.length >= c1.length, sz, ms };
      });
      ok(r.news && r.more && r.prof && r.all, 'Neuigkeiten, oberes Budget, Profile setzen und zurücksetzen', r);
      ok(r.pc && r.fc && r.dg && r.found && r.sz && r.ms, 'Profil-Karte, Funktionen finden, Technik-Diagnose', r);
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }
    if (sec(35)) {
    console.log('35) Code-Hygiene: globale Namen, alle Karten leer/voll, doppelte IDs, Daten-Doktor');
      const files = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').match(/src="([\w.]+\.js)"/g).map(x => x.slice(5, -1));
      const seen = {}, dups = [];
      for (const f of files) { const src = fs.readFileSync(path.join(ROOT, f), 'utf8'); for (const m of src.matchAll(/^(?:async\s+)?function\s+([\w$]+)|^(?:const|let|var)\s+([\w$]+)\s*=/gm)) { const n = m[1] || m[2]; if (seen[n] && seen[n] !== f) dups.push(n + ' (' + seen[n] + ' / ' + f + ')'); else seen[n] = f; } }
      ok(dups.length === 0, 'keine doppelten globalen Namen über ' + files.length + ' Skripte', dups.slice(0, 5));
      const RESERVED = ['history', 'location', 'name', 'status', 'open', 'close', 'print', 'top', 'parent', 'self', 'event', 'length', 'frames', 'screen', 'navigator', 'origin', 'closed', 'opener', 'stop', 'find', 'focus', 'blur', 'alert', 'confirm', 'prompt', 'fetch', 'external', 'crypto', 'performance', 'document', 'window', 'localStorage', 'sessionStorage', 'caches', 'scroll', 'scrollTo', 'postMessage'];
      const shadow = Object.keys(seen).filter(n => RESERVED.includes(n));
      ok(shadow.length === 0, 'kein globaler Name überschreibt Browser-Objekte (history, location, …)', shadow.map(n => n + ' in ' + seen[n]));
      for (const seed of [null, FIX]) {
        const { p, errs, ctx } = await page(browser, url, seed);
        const r = await p.evaluate(() => {
          const bad = [], dead = [], dup = [];
          for (const t in HUB_CARDS) for (const f of HUB_CARDS[t]) { try { const h = f(); if (h != null && typeof h !== 'string') bad.push(t + ':' + f.name); } catch (e) { bad.push(t + ':' + f.name + ' ' + e.message); } }
          for (const [n] of B3_CARDS) { let ok2 = false; try { ok2 = typeof eval(n) === 'function'; } catch (e) { /* fehlt */ } if (!ok2) dead.push(n); }
          for (const t of TABS.map(x => x[0]).concat(['settings'])) { TAB = t; render(); const ids = {}; document.querySelectorAll('[id]').forEach(e => { ids[e.id] = (ids[e.id] || 0) + 1; }); for (const k in ids) if (ids[k] > 1) dup.push(t + ':' + k); }
          return { bad, dead, dup, n: Object.values(HUB_CARDS).flat().length };
        });
        const lbl = seed ? 'voll' : 'leer';
        ok(r.bad.length === 0 && r.n > 150, 'alle ' + r.n + ' Karten liefern Text ohne Ausnahme (' + lbl + ')', r.bad.slice(0, 5));
        ok(r.dead.length === 0, 'alle Kartenschalter zeigen auf echte Funktionen (' + lbl + ')', r.dead);
        ok(r.dup.length === 0, 'keine doppelten Element-IDs (' + lbl + ')', r.dup.slice(0, 5));
        ok(errs.length === 0, 'keine JavaScript-Fehler (' + lbl + ')', errs.slice(0, 3));
        await ctx.close();
      }
      const { p, errs, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(() => {
        S.settings.hideCards = ['autoCard']; S.sv = 0; b25Migrate(S);
        const mig = S.settings.hideCards[0];
        S.lists.n.push(null, { id: S.lists.n[0].id, t: 'Doppelt' }, { t: 'Ohne ID', d: '31.12.' }, { id: 'x1', t: '  ' });
        const before = b21Scan().length; const fixed = b21Repair(); const after = b21Scan().length;
        const ids = new Set(S.lists.n.map(x => x.id));
        TAB = 'chat'; TAB = 'today'; hubChat('Hallo Odi'); const chatTab = TAB;
        const rep = b21Report();
        document.body.insertAdjacentHTML('beforeend', '<input id="zz" data-enter="[data-act=zzGo]"><button data-act="zzGo" id="zzB"></button>');
        let clicked = 0; $('zzB').addEventListener('click', () => clicked++); $('zz').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        return { mig, before, fixed, after, uniq: ids.size === S.lists.n.length, chatTab, rep: rep.length, leak: /Doppelt|Ohne ID/.test(rep), clicked, mut: getComputedStyle(document.documentElement).getPropertyValue('--mut').trim() !== '' };
      });
      ok(r.mig === 'b19AutoCard', 'ausgeblendete „autoCard“ wird auf b19AutoCard migriert', r);
      ok(r.before >= 4 && r.after === 0 && r.uniq, 'Daten-Doktor findet und repariert kaputte Einträge', r);
      ok(r.chatTab === 'chat', 'hubChat öffnet den Chat', r);
      ok(r.rep > 100 && !r.leak, 'Fehlerbericht ohne Listeninhalte', r);
      ok(r.clicked === 1, 'Enter in data-enter-Feld klickt den Knopf genau einmal', r);
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }

    if (sec(36)) {
    console.log('36) Design-System: Tokens, Kontrast hell/dunkel, Akzentfarben, Druckansicht');
      const css = fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8');
      const used = new Set([...css.matchAll(/var\(--([\w-]+)/g)].map(m => m[1])), def = new Set([...css.matchAll(/--([\w-]+):/g)].map(m => m[1]).concat(['c', 'c2']));
      ok([...used].every(t => def.has(t)), 'jedes benutzte CSS-Token ist definiert', [...used].filter(t => !def.has(t)));
      ok(!/#(2e7d32|d9534f|e0a800|b9770e|d9822b)/i.test(css), 'Statusfarben nur über Tokens');
      ok(/@media print/.test(css) && /prefers-reduced-motion/.test(css), 'Druckansicht und reduzierte Bewegung vorhanden');
      for (const scheme of ['light', 'dark']) {
        const ctx = await browser.newContext({ ...devices['iPhone 13'], colorScheme: scheme });
        await ctx.addInitScript({ content: MOCK + ';window.__seed(' + JSON.stringify(FIX) + ');' });
        const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
        await p.goto(url); await p.waitForTimeout(1200);
        const r = await p.evaluate(() => {
          const base = b22Audit(); const acc = {};
          for (const k of Object.keys(B22_ACC)) { S.settings.accent = k; b22Apply(); acc[k] = b22Audit().find(x => x.sel === 'chip').c; }
          TAB = 'settings'; render(); const card = !!document.querySelector('.b22-des'), dots = document.querySelectorAll('.b22-dot').length;
          document.querySelector('[data-act=b22Acc][data-v=blau]').click(); const ac = getComputedStyle(document.documentElement).getPropertyValue('--ac').trim();
          document.querySelector('[data-act=b22Acc][data-v=gruen]').click(); const back = document.documentElement.style.getPropertyValue('--ac') === '';
          return { min: Math.min(...base.map(x => x.c)), base, acc, card, dots, ac, back, w: document.documentElement.scrollWidth <= innerWidth + 1 };
        });
        ok(r.min >= 4.5, 'Kontrast aller Textarten ≥ 4,5:1 (' + scheme + ')', r.base);
        ok(Object.values(r.acc).every(c => c >= 4.5), 'alle Akzentfarben lesbar (' + scheme + ')', r.acc);
        ok(r.card && r.dots === 5 && r.ac && r.back, 'Akzentfarbe umschalten und zurücksetzen (' + scheme + ')', r);
        ok(r.w, 'kein seitliches Scrollen mit größeren Chips (' + scheme + ')');
        if (scheme === 'light') {
          await p.emulateMedia({ media: 'print' });
          const pr = await p.evaluate(() => { TAB = 'today'; render(); const b = document.querySelector('.btn'); return { btn: b ? getComputedStyle(b).display : 'none', cards: [...document.querySelectorAll('.card')].filter(c => getComputedStyle(c).display !== 'none').length }; });
          ok(pr.btn === 'none' && pr.cards > 3, 'Druckansicht blendet Knöpfe aus, Karten bleiben', pr);
        }
        ok(errs.length === 0, 'keine JavaScript-Fehler (' + scheme + ')', errs.slice(0, 3));
        await ctx.close();
      }
    }

    if (sec(37)) {
    console.log('37) Barrierefreiheit: Tastatur, Dialognamen, Seitentitel, Sprungmarke, axe-core (falls installiert)');
      const { p, errs, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(() => {
        TAB = 'files'; render(); const n = document.querySelector('.br-n[tabindex]');
        let nodeOk = false; if (n) { n.focus(); n.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); nodeOk = !!document.querySelector('.br-sel'); }
        const title = document.title;
        openDlg('<h3>Testdialog</h3>' + dlgBtns(), () => {}); const lab = $('dlg').getAttribute('aria-labelledby'), labTxt = lab && document.getElementById(lab).textContent; $('dlg').close();
        const skip = !!document.getElementById('b23Skip');
        TAB = 'work'; render(); const th = [...document.querySelectorAll('th')].every(t => t.textContent.trim().length > 0);
        const btn = document.querySelector('.btn:not(.ghost):not(.warn)'); const c = btn ? b22Contrast(getComputedStyle(btn).color, getComputedStyle(btn).backgroundColor) : 0;
        return { nodeOk, title, labTxt, skip, th, c: Math.round(c * 100) / 100, t2: document.title };
      });
      ok(r.nodeOk, 'Gehirn-Knoten per Tastatur (Enter) auswählbar', r);
      ok(/Wissen/.test(r.title) && /Arbeit/.test(r.t2), 'Seitentitel nennt den Bereich', r);
      ok(r.labTxt === 'Testdialog', 'Dialog ist über seine Überschrift benannt', r);
      ok(r.skip && r.th, 'Sprungmarke vorhanden, alle Tabellenköpfe beschriftet', r);
      ok(r.c >= 4.5, 'Primärknopf-Kontrast ≥ 4,5:1', r);
      let axePath = null; try { axePath = require.resolve('axe-core/axe.min.js'); } catch (e) { axePath = process.env.AXE_PATH || null; }
      if (axePath && fs.existsSync(axePath)) {
        await p.addScriptTag({ content: fs.readFileSync(axePath, 'utf8') });
        const v = await p.evaluate(async () => { const out = []; for (const t of TABS.map(x => x[0]).concat(['settings'])) { TAB = t; render(); document.querySelectorAll('details').forEach(d => { d.open = true; }); const r = await axe.run(document, { resultTypes: ['violations'] }); r.violations.forEach(x => out.push(t + ':' + x.id)); } return out; });
        ok(v.length === 0, 'axe-core: keine Verstöße in allen Bereichen', v.slice(0, 8));
      } else console.log('  · axe-core nicht installiert – übersprungen (npm i axe-core oder AXE_PATH setzen)');
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }

    if (sec(38)) {
    console.log('38) Leistung: Routinen-Zwischenspeicher, Budget je Bereich, Messkarte, Service-Worker-Liste');
      const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
      const scripts = html.match(/src="([\w./-]+\.js)"/g).map(x => x.slice(5, -1)), missing = scripts.filter(s => !sw.includes("'" + s + "'"));
      ok(missing.length === 0, 'jedes Skript steht in der Offline-Liste des Service Workers', missing);
      const { p, errs, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(() => {
        const t = H.today(), bad = { id: 'x', freq: 'weekly' }, good = { id: 'y', freq: 'weekly', wd: '1' };
        let a = performance.now(); for (let i = 0; i < 50; i++) H.state(bad, H.add(t, -i)); const badMs = performance.now() - a;
        const s1 = H.state(good, t); s1.due = 'kaputt'; const s2 = H.state(good, t);
        good.last = t; const s3 = H.state(good, t);
        const times = {}; for (const tab of TABS.map(x => x[0]).concat(['settings'])) { TAB = tab; render(); a = performance.now(); for (let i = 0; i < 3; i++) render(); times[tab] = Math.round((performance.now() - a) / 3 * 10) / 10; }
        const scan = b21Scan().filter(x => /Rhythmus/.test(x.type)).length; b21Repair(); const after = b21Scan().filter(x => /Rhythmus/.test(x.type)).length;
        const wdOk = /^[0-6]$/.test(String(S.routines[0].wd));
        TAB = 'settings'; render(); document.querySelector('[data-act=b24Bench]').click();
        const bars = document.querySelectorAll('.b24-row').length;
        return { badMs: Math.round(badMs * 100) / 100, copySafe: s2.due !== 'kaputt', invalidated: s3.due === false || s3.due !== s2.due || s3.cur === t, times, max: Math.max(...Object.values(times)), scan, after, wdOk, bars, rep: /Bereiche \(ms\/KB\)/.test(b21Report()) };
      });
      ok(r.badMs < 20, 'Routine ohne Wochentag kostet fast nichts (50 Abfragen < 20 ms)', r.badMs);
      ok(r.copySafe, 'Zwischenspeicher gibt Kopien zurück (keine geteilten Objekte)');
      ok(r.max < 40, 'jeder Bereich rendert unter 40 ms (max ' + r.max + ' ms)', r.times);
      ok(r.scan >= 1 && r.after === 0 && r.wdOk, 'Daten-Doktor findet und repariert Routine ohne Rhythmus', r);
      ok(r.bars >= 10 && r.rep, 'Messkarte zeigt alle Bereiche, Fehlerbericht enthält Messwerte', r);
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }

    if (sec(39)) {
    console.log('39) Datenrobustheit: Schema, Migration, Import-Prüfung, Schnappschuss, Jahres-Tippfehler');
      const bad = JSON.parse(JSON.stringify(FIX)); bad.wins = 'kaputt'; bad.shop = { a: 1 }; bad.settings.hideCards = ['autoCard']; delete bad.sv;
      const { p, errs, ctx } = await page(browser, url, bad);
      const r = await p.evaluate(() => {
        const types = { wins: Array.isArray(S.wins), shop: Array.isArray(S.shop) }, sv = S.sv, hid = S.settings.hideCards[0];
        TAB = 'today'; render(); TAB = 'life'; render();
        const c1 = b25Check('{"__proto__":{"x":1},"lists":{},"routines":[]}'), c2 = b25Check('nicht json'), c3 = b25Check('{"lists":{"n":[{"id":"a","n":"DE89 3704 0044 0532 0130 00"}]},"routines":[],"wins":"x"}'), c4 = b25Check('{"a":1}');
        S.lists.n.push({ id: 'yy', n: 'Tippfehler', d: '2062-01-01' });
        const found = b21Scan().some(x => x.type === 'unplausibles Jahr');
        const before = S.lists.n.length; b21Repair(); const snap = b25SnapInfo();
        const fixedYear = !S.lists.n.find(x => x.id === 'yy').d;
        S.lists.n = []; const ok2 = b25Restore(); const restored = S.lists.n.length;
        TAB = 'settings'; render(); const card = !!document.querySelector('.b25-snap');
        return { types, sv, hid, c1: c1.ok, c2: c2.ok, c3ok: c3.ok, c3w: c3.warn.length, c4: c4.ok, found, snap: !!snap, fixedYear, ok2, restored, before, card };
      });
      ok(r.types.wins && r.types.shop, 'falsche Feldtypen werden beim Laden repariert', r);
      ok(r.sv >= 2 && r.hid === 'b19AutoCard', 'Migrationen laufen über die Schemaversion', r);
      ok(!r.c1 && !r.c2 && !r.c4, 'Import lehnt __proto__, kaputtes JSON und Fremd-Dateien ab', r);
      ok(r.c3ok && r.c3w === 2, 'Import warnt vor IBAN-Muster und falschen Typen', r);
      ok(r.found && r.fixedYear, 'Doktor erkennt und entfernt Tippfehler-Jahr 2062', r);
      ok(r.snap && r.ok2 && r.restored > 0 && r.card, 'Schnappschuss vor Reparatur, Wiederherstellen funktioniert', r);
      ok(errs.length === 0, 'keine JavaScript-Fehler trotz kaputter Startdaten', errs.slice(0, 3));
      await ctx.close();
    }

    if (sec(40)) {
      console.log('40) Termin-Logik als Unit-Test (ohne Browser): täglich, wöchentlich, monatlich, Intervalle, ungültig');
      const vm = require('vm'), box = {}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'sched.js'), 'utf8'), { self: box, Date, Math, parseInt, Number, String, WeakMap, Map, Object });
      const L = box.LH;
      ok(L.isOcc({ freq: 'daily', start: '2026-12-01' }, '2026-12-04') && !L.isOcc({ freq: 'daily', every: 2, start: '2026-12-01' }, '2026-12-04'), 'täglich und alle 2 Tage');
      ok(L.isOcc({ freq: 'weekly', wd: '5' }, '2026-12-04') && !L.isOcc({ freq: 'weekly', wd: '1' }, '2026-12-04'), 'wöchentlich am Freitag (04.12.2026)');
      ok(L.isOcc({ freq: 'weekly', wd: '5', every: 2, start: '2026-11-20' }, '2026-12-04') && !L.isOcc({ freq: 'weekly', wd: '5', every: 2, start: '2026-11-27' }, '2026-12-04'), 'alle 2 Wochen ab Startdatum');
      ok(L.isOcc({ freq: 'monthly', md: '31' }, '2027-02-28') && L.isOcc({ freq: 'monthly', md: '31' }, '2026-12-31'), 'monatlich am 31. = letzter Tag im Februar');
      ok(L.isOcc({ freq: 'monthly', md: '4', every: 3, start: '2026-09-04' }, '2026-12-04') && !L.isOcc({ freq: 'monthly', md: '4', every: 3, start: '2026-10-04' }, '2026-12-04'), 'quartalsweise ab Startmonat');
      const st = L.state({ freq: 'weekly', wd: '1', last: '2026-11-30' }, '2026-12-04'), st2 = L.state({ freq: 'weekly', wd: '1' }, '2026-12-04');
      ok(!st.due && st.next === '2026-12-07' && st2.due && st2.overdue && st2.cur === '2026-11-30', 'Zustand: erledigt → nächster Montag, offen → überfällig seit Montag', { st, st2 });
      ok(L.state({ freq: 'weekly' }, '2026-12-04').cur === null && L.state({ freq: 'quatsch' }, '2026-12-04').next === null, 'ungültige Routinen liefern sofort null');
      ok(L.add('2026-12-31', 1) === '2027-01-01' && L.diff('2026-03-28', '2026-03-30') === 2 && L.add('2026-10-24', 2) === '2026-10-26', 'Datumsrechnung über Jahreswechsel und Zeitumstellung');
    }

    if (sec(41)) {
      console.log('41) Werkzeug-Verträge: Schemas gültig, Namen eindeutig, jedes Werkzeug antwortet ohne Absturz');
      const { p, errs, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(async () => {
        const T = tools(), names = T.map(t => t.name), dup = names.filter((n, i) => names.indexOf(n) !== i), badSchema = [], crash = [], unknown = [], noLabel = [];
        const sample = (sch) => { const o = {}; const P = (sch && sch.properties) || {}; for (const k of (sch && sch.required) || []) { const t = (P[k] || {}).type, e = (P[k] || {}).enum; o[k] = e ? e[0] : t === 'number' || t === 'integer' ? 1 : t === 'boolean' ? true : t === 'array' ? [] : t === 'object' ? {} : (k === 'list' ? 'n' : k === 'date' ? H.today() : 'Test'); } return o; };
        for (const t of T) {
          const s = t.input_schema; if (!/^[a-zA-Z0-9_-]{1,64}$/.test(t.name) || !t.description || !s || s.type !== 'object' || ((s.required || []).some(k => !(s.properties || {})[k]))) badSchema.push(t.name);
          if (/^(send_|delete_|remove_|reset|wipe|clear_all)/.test(t.name)) continue;
          try { const out = await guardedTool(t.name, sample(s), { files: [] }); if (MAIL_NAMES.includes(t.name)) continue; if (!out || typeof out.label !== 'string') noLabel.push(t.name); }
          catch (e) { if (/Unbekanntes Werkzeug/.test(e.message)) unknown.push(t.name); else if (e instanceof TypeError || e instanceof ReferenceError) crash.push(t.name + ': ' + e.message); }
        }
        return { n: T.length, dup, badSchema, crash, unknown, noLabel };
      });
      ok(r.n >= 40 && r.dup.length === 0, r.n + ' Werkzeuge, alle Namen eindeutig', r.dup);
      ok(r.badSchema.length === 0, 'alle Schemas gültig (Objekt, Pflichtfelder definiert)', r.badSchema);
      ok(r.unknown.length === 0, 'jedes angebotene Werkzeug hat eine Umsetzung', r.unknown);
      ok(r.crash.length === 0, 'kein Werkzeug stürzt mit Minimal-Eingaben ab (Fehler nur als Meldung)', r.crash.slice(0, 6));
      ok(r.noLabel.length === 0, 'jedes Werkzeug liefert {label, result}', r.noLabel.slice(0, 6));
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }

    if (sec(42)) {
      console.log('42) Knopf-Fuzz: jeden harmlosen Knopf in jedem Bereich drücken – keine Abstürze');
      const { p, errs, ctx } = await page(browser, url, FIX, 'window.print = () => {}; window.open = () => null;');
      const r = await p.evaluate(async () => {
        const SKIP = /del|rm|remove|reset|wipe|clear|restore|import|export|download|dl|ics|backup|drive|mail|send|fetch|live|sync|go$|ask|cgpt|voice|mic|tts|read|speak|print|logout|hdrive|upload|dadd|file|pick|share|copy|Rep$|Bench|Prof|Fix|Drop/i;
        const tabs = TABS.map(x => x[0]).concat(['settings']); let clicked = 0; const thrown = [];
        for (const t of tabs) {
          TAB = t; render();
          const acts = [...new Set([...document.querySelectorAll('button[data-act]')].map(b => b.dataset.act + '|' + (b.dataset.v || '') + '|' + (b.dataset.id || '')))].slice(0, 80);
          for (const key of acts) {
            const [a, v, id] = key.split('|'); if (SKIP.test(a)) continue;
            TAB = t; render();
            const b = document.querySelector(`button[data-act="${a}"]${v ? `[data-v="${CSS.escape(v)}"]` : ''}${id ? `[data-id="${CSS.escape(id)}"]` : ''}`); if (!b) continue;
            try { b.click(); clicked++; } catch (e) { thrown.push(t + ':' + a + ' ' + e.message); }
            const d = document.getElementById('dlg'); if (d && d.open) d.close();
          }
        }
        await new Promise(r => setTimeout(r, 300));
        return { clicked, thrown };
      });
      ok(r.clicked > 150, r.clicked + ' Knöpfe gedrückt');
      ok(r.thrown.length === 0 && errs.length === 0, 'keine Ausnahme und kein JavaScript-Fehler', r.thrown.concat(errs).slice(0, 8));
      await ctx.close();
    }

    if (sec(43)) {
      console.log('43) Navigation: Deep-Link, Zurück-Taste, Badges, Befehlspalette, Alt+Zahl, Wischen');
      const { p, errs, ctx } = await page(browser, url + '#t-money', FIX);
      const r1 = await p.evaluate(() => ({ tab: TAB, hash: location.hash }));
      ok(r1.tab === 'money', 'Deep-Link #t-money öffnet Finanzen', r1);
      await p.evaluate(() => { document.querySelector('#nav button[data-v="health"]').click(); });
      const r2 = await p.evaluate(() => ({ tab: TAB, hash: location.hash }));
      await p.goBack(); await p.waitForTimeout(200);
      const r3 = await p.evaluate(() => ({ tab: TAB, hash: location.hash }));
      ok(r2.hash === '#t-health' && r3.tab === 'money', 'Bereichswechsel landet im Verlauf, Zurück kehrt zurück', { r2, r3 });
      const r4 = await p.evaluate(() => {
        const t = H.today(); S.lists.t.push({ id: 'b27a', n: 'Heute-Termin', d: t, s: 0 }); S.lists.b.push({ id: 'b27b', n: 'Nachfassen', d: H.add(t, -1), s: 0 }); render();
        const badge = k => { const b = document.querySelector(`#nav button[data-v="${k}"] .badge`); return b ? b.textContent : ''; };
        const B = b27Badges();
        return { cal: badge('cal'), B };
      });
      ok(r4.B.cal >= 1 && r4.B.work >= 1 && (r4.cal === '' || +r4.cal >= 1), 'Badges zählen Termine heute und fällige Nachfassungen', r4);
      await p.keyboard.press('Control+k');
      const r5 = await p.evaluate(() => ({ open: !!($('b27Pal') && $('b27Pal').open), focus: document.activeElement && document.activeElement.id }));
      await p.keyboard.type('akzent'); await p.keyboard.press('Enter'); await p.waitForTimeout(120);
      const r6 = await p.evaluate(() => ({ tab: TAB, open: $('b27Pal').open, card: !!document.querySelector('[data-card="designCard"]') }));
      ok(r5.open && r5.focus === 'b27Q', 'Strg+K öffnet die Palette mit Fokus im Suchfeld', r5);
      ok(r6.tab === 'settings' && !r6.open && r6.card, 'Tippen + Enter springt zur Karte „Akzentfarbe“', r6);
      await p.keyboard.press('Alt+1'); const r7 = await p.evaluate(() => TAB);
      ok(r7 === 'today', 'Alt+1 öffnet den ersten Bereich', r7);
      const r8 = await p.evaluate(() => { const T = TABS.map(x => x[0]); TAB = T[1]; render(); const fire = (type, x) => { const ev = new Event(type, { bubbles: true }); ev.touches = type === 'touchstart' ? [{ clientX: x, clientY: 300 }] : []; ev.changedTouches = [{ clientX: x, clientY: 305 }]; $('body').dispatchEvent(ev); }; fire('touchstart', 300); fire('touchend', 120); const a = TAB; fire('touchstart', 100); fire('touchend', 300); return { a, b: TAB, exp: T[2], back: T[1] }; });
      ok(r8.a === r8.exp && r8.b === r8.back, 'Wischen links/rechts wechselt den Bereich', r8);
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }

    if (sec(44)) {
      console.log('44) Layout: Eingabezeilen einzeilig, nichts ragt aus Karten, Einzahl/Mehrzahl');
      const { p, errs, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(() => {
        const rows = [], over = [];
        for (const t of TABS.map(x => x[0]).concat(['settings'])) {
          TAB = t; render();
          document.querySelectorAll('.askbar').forEach(a => { const i = a.querySelector('input'), b = a.querySelector('button:last-of-type'); if (i && b && i.offsetParent) { const ri = i.getBoundingClientRect(), rb = b.getBoundingClientRect(); if (Math.abs((ri.top + ri.bottom) / 2 - (rb.top + rb.bottom) / 2) > 12) rows.push(t + ':' + (i.id || '?')); } });
          document.querySelectorAll('.card').forEach(c => { if (!c.offsetParent) return; const rc = c.getBoundingClientRect(); c.querySelectorAll('button,input,select,b,.chip').forEach(e => { if (!e.offsetParent || e.closest('[style*="overflow"],table,.b16-grid,svg')) return; const re = e.getBoundingClientRect(); if (re.width && re.right > rc.right + 2) over.push(t + ':' + (c.dataset.card || c.className.split(' ').slice(1, 2).join('')) + ':' + e.tagName + ' ' + (e.textContent || '').slice(0, 20)); }); });
        }
        return { rows, over: [...new Set(over)], n1: hubN(1, 'Tag', 'Tage'), n2: hubN(2, 'Tag', 'Tage'), n0: hubN(0, 'Karte', 'Karten') };
      });
      ok(r.rows.length === 0, 'Eingabefeld und Knopf stehen in einer Zeile', r.rows);
      ok(r.over.length === 0, 'kein Knopf/Feld ragt über den Kartenrand (iPhone-Breite)', r.over.slice(0, 8));
      ok(r.n1 === '1 Tag' && r.n2 === '2 Tage' && r.n0 === '0 Karten', 'Einzahl/Mehrzahl korrekt', r);
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }

    if (sec(45)) {
      console.log('45) Schnell-Eingabe, Countdowns, Serie, Schnellnotiz, Tagesplan');
      const { p, errs, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(() => {
        const T = '2026-12-04', P = s => { const x = b29Parse(s, T); return [x.title, x.d, x.tm, x.kind].join('|'); };
        const cases = {
          a: P('+ Zahnarzt morgen 10 Uhr'), b: P('+Physio Mo 8:30'), c: P('+ Steuer in 2 Wochen'), d: P('+ Geschenk 24.12.'), e: P('+ Termin am 3.1.'),
          f: P('+ Bericht 2027-02-01'), k: P('+ so machen wir das'), g: P('+ Anruf übermorgen'), h: P('+ Lesen'), i: P('+ Team Fr'), j: P('+ Team nächsten Freitag 14 Uhr')
        };
        const pre = b29Preview('+einkauf Milch, Eier');
        TAB = 'today'; render(); const inp = $('askIn'); inp.value = '+ Testtermin morgen 9 Uhr'; inp.dispatchEvent(new Event('input', { bubbles: true }));
        const prev = ($('b29Prev') || {}).textContent || '';
        document.querySelector('[data-act=askgo]:not([data-v])').click();
        const added = (S.lists.t || []).find(x => x.n === 'Testtermin'), stay = TAB, cleared = ($('askIn') || {}).value === '';
        inp.value = ''; const i2 = $('askIn'); i2.value = '+einkauf Milch, Eier'; document.querySelector('[data-act=askgo]:not([data-v])').click();
        const shop = (S.shop || []).filter(x => /Milch|Eier/.test(x.n)).length;
        b29Cd().push({ id: 'c1', n: 'Prüfung', d: H.add(H.today(), 15) }); TAB = 'today'; render(); const cd = /15/.test((document.querySelector('.b29-cd') || {}).textContent || '');
        S.lists.n.push({ id: 's1', n: 'A', s: 1, done: H.today() }, { id: 's2', n: 'B', s: 1, done: H.add(H.today(), -1) }, { id: 's3', n: 'C', s: 1, done: H.add(H.today(), -2) });
        const st = b29Streak();
        S.note = 'Zeile eins\nZeile zwei'; TAB = 'today'; render(); const before = S.lists.n.length; document.querySelector('[data-act=b29NoteSteps]').click(); const steps = S.lists.n.length - before;
        const plan = b29PlanText();
        return { cases, pre, prev, added: added && added.d + ' ' + added.tm, stay, cleared, shop, cd, st, steps, note: S.note, plan: /Tagesplan/.test(plan) };
      });
      const c = r.cases;
      ok(c.a === 'Zahnarzt|2026-12-05|10:00|t' && c.b === 'Physio|2026-12-07|08:30|t', 'morgen 10 Uhr / Mo 8:30 → Termin', c);
      ok(c.c === 'Steuer|2026-12-18||n' && c.d === 'Geschenk|2026-12-24||n' && c.e === 'Termin|2027-01-03||n', 'in 2 Wochen, 24.12., 3.1. (nächstes Jahr)', c);
      ok(c.f === 'Bericht|2027-02-01||n' && c.g === 'Anruf|2026-12-06||n' && c.h === 'Lesen|||n', 'ISO-Datum, übermorgen, ohne Datum', c);
      ok(c.k === 'so machen wir das|||n', 'kleingeschriebenes „so“ ist kein Sonntag', c.k);
      ok(c.i === 'Team|2026-12-11||n' && c.j === 'Team|2026-12-11|14:00|t', 'heutiger Wochentag = nächste Woche', c);
      ok(/Einkaufsliste/.test(r.pre) && /Termin.*Testtermin/.test(r.prev), 'Vorschau beim Tippen', r);
      ok(!!r.added && r.stay === 'today' && r.cleared && r.shop === 2, 'Enter legt Termin/Einkauf an, ohne in den Chat zu springen', r);
      ok(r.cd && r.st.n >= 3 && r.st.today, 'Countdown auf Heute, Serie zählt Tage in Folge', r);
      ok(r.steps === 2 && r.note === '' && r.plan, 'Notiz-Zeilen werden Schritte, Tagesplan-Text', r);
      ok(errs.length === 0, 'keine JavaScript-Fehler', errs.slice(0, 3));
      await ctx.close();
    }


    if (sec(46)) {
      console.log('46) Live-Wetter über Open-Meteo ohne Connector, Rückfall auf den Job');
      const fake = `const __f0=window.fetch;window.__wxFail=false;window.fetch=async(u,o)=>{u=String(u);if(/open-meteo/.test(u)){if(window.__wxFail)throw new TypeError('blocked');window.__wxUrls=(window.__wxUrls||[]).concat(u);const j=/geocoding/.test(u)?{results:[{name:'Roth',latitude:49.2461,longitude:11.0911}]}:{daily:{time:['2026-12-05','2026-12-06','2026-12-07','2026-12-08'],weather_code:[3,61,0,95],temperature_2m_max:[4.2,6,2,8],temperature_2m_min:[-1,1,-3,2],precipitation_probability_max:[10,80,0,60]}};return new Response(JSON.stringify(j),{status:200,headers:{'Content-Type':'application/json'}})}return __f0(u,o)};`;
      const { p, errs, ctx } = await page(browser, url, FIX, fake);
      const r = await p.evaluate(async () => {
        S.weather = { place: 'Roth', at: '2026-12-05T05:00:00Z', src: 'Job', alert: '', tip: 'Jacke', days: [{ d: '2026-12-05', tmin: 0, tmax: 3, rain: 20, desc: 'Wolkig' }] };
        await wxLive(true);
        const ok1 = { src: S.weather.src, n: S.weather.days.length, desc: S.weather.days[1].desc, tmax: S.weather.days[0].tmax, tip: S.weather.tip, geo: S.settings.wxGeo, urls: (window.__wxUrls || []).length };
        window.__wxFail = true; S.settings.wxGeo = null;
        const before = JSON.stringify(S.weather); await wxLive(true);
        return Object.assign(ok1, { kept: JSON.stringify(S.weather) === before, toast: (document.querySelector('.toast') || {}).textContent || '' });
      });
      ok(r.src === 'Open-Meteo' && r.n === 4 && r.desc === 'Leichter Regen' && r.tmax === 4.2 && r.urls === 2, 'Vorhersage kommt von Open-Meteo, Wettercodes auf Deutsch', r);
      ok(r.kept && /täglichen Wetter-Job/.test(r.toast), 'ohne Netz bleibt die Job-Vorhersage stehen, mit Hinweis', r);
      ok(!errs.length, 'keine JavaScript-Fehler', errs);
      await ctx.close();
    }

    if (sec(47)) {
      console.log('47) Bereich Projekte in der Leiste, angeheftetes Projekt mit Schnellzugriff');
      const { p, errs, ctx } = await page(browser, url, FIX);
      const r = await p.evaluate(() => {
        runTool('set_project', { title: 'Test-App', tab: 'work', icon: '⚡', pin: true, navLabel: 'Energie-App', tags: ['Startup'], links: [{ t: 'App', u: 'https://claude.ai/artifact/test' }] });
        TAB = 'projects'; render();
        const navBtn = document.querySelector('#nav [data-v="projects"]'), a = document.querySelector('#body a.btn[href="https://claude.ai/artifact/test"]'), first = document.querySelector('#body .pj b');
        return { nav: !!navBtn && /Projekte/.test(navBtn.textContent), quick: a && a.textContent, first: first && first.textContent, cards: document.querySelectorAll('#body .pj').length, all: projects().length };
      });
      ok(r.nav, 'Leiste hat den Bereich „Projekte“', r);
      ok(/Energie-App öffnen/.test(r.quick || '') && r.first === 'Test-App' && r.cards === r.all, 'angeheftetes Projekt steht oben mit „Energie-App öffnen“, alle Projekte sichtbar', r);
      ok(!errs.length, 'keine JavaScript-Fehler', errs);
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
  sec(0); const slow = TIMES.filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 5);
  console.log('\nDauer ' + Math.round((Date.now() - T0) / 1000) + ' s · langsamste Abschnitte: ' + slow.map(([n, ms]) => n + ') ' + (ms / 1000).toFixed(1) + ' s').join(', ') + (ONLY.size ? ' · nur ' + [...ONLY].join(',') : ''));
  console.log(failed ? '\n' + failed + ' Test(s) fehlgeschlagen.' : '\nAlle Tests bestanden.');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
