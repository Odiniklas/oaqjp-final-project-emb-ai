/* Lebenshub – Live-Daten über die Connectors des Nutzers (Capability „mcp“):
   Wetter kommt ohne Connector direkt von Open-Meteo (kostenlos, ohne Schlüssel),
   Alpha Vantage → aktuelle Kurse der Depot-Positionen (in EUR umgerechnet).
   Im Code stehen keine Orte oder Depotdaten: Ort kommt aus S.weather.place, Positionen aus S.fin.
   Alpha Vantage (kostenloser Schlüssel): höchstens 1 Anfrage pro Sekunde und 25 am Tag → sparsam, mit Pause und Cache. */
'use strict';
const AV_SRV = 'Alpha Vantage MCP Server';
let wxBusy = false, avBusy = false;
const sleep = ms => new Promise(r => setTimeout(r, ms));
function livePayload(r) {
  if (r && r.payload != null) return r.payload;
  const c = r && Array.isArray(r.content) ? r.content.find(b => b && b.type === 'text') : null;
  try { return c ? JSON.parse(c.text) : r; } catch (e) { return r; }
}
async function liveCall(srv, tool, input) { return livePayload(await ART.mcp.callTool(srv, tool, input, { cache: false })); }
function liveErr(e, name) {
  const c = e && e.code;
  return c === 'server_not_connected' ? name + ' ist in Claude nicht verbunden (Einstellungen → Connectors).' : c === 'not_in_manifest' || c === 'not_granted' ? 'Zugriff auf ' + name + ' wurde für den Hub nicht erlaubt.' : c === 'needs_reauth' ? name + ' bitte in Claude neu verbinden.' : name + ' gerade nicht erreichbar (' + (c || (e && e.message) || '?') + ').';
}
const n1 = v => { const x = parseFloat(v); return isFinite(x) ? Math.round(x * 10) / 10 : null; };

/* ---------- Wetter (Open-Meteo, kostenlos, ohne Schlüssel; Modelle u. a. vom DWD) ----------
   Ist die Schnittstelle in der Ansicht nicht erreichbar, bleibt die Vorhersage des täglichen Wetter-Jobs stehen. */
const WMO = { 0: 'Sonnig', 1: 'Überwiegend sonnig', 2: 'Teils wolkig', 3: 'Bedeckt', 45: 'Nebel', 48: 'Nebel mit Reif', 51: 'Leichter Niesel', 53: 'Niesel', 55: 'Starker Niesel', 56: 'Gefrierender Niesel', 57: 'Gefrierender Niesel', 61: 'Leichter Regen', 63: 'Regen', 65: 'Starker Regen', 66: 'Gefrierender Regen', 67: 'Gefrierender Regen', 71: 'Leichter Schnee', 73: 'Schnee', 75: 'Starker Schnee', 77: 'Schneegriesel', 80: 'Regenschauer', 81: 'Regenschauer', 82: 'Heftige Schauer', 85: 'Schneeschauer', 86: 'Starke Schneeschauer', 95: 'Gewitter', 96: 'Gewitter mit Hagel', 99: 'Gewitter mit Hagel' };
async function wxGet(u) { const r = await fetch(u); if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { code: 'http' }); return r.json(); }
async function wxLive(manual) {
  if (wxBusy) return;
  const W = S.weather || {}, place = W.place || (S.settings && S.settings.wxPlace) || '';
  if (!place) { if (manual) toast('Noch kein Ort bekannt – der Wetter-Job legt ihn beim ersten Lauf fest.'); return; }
  wxBusy = true;
  try {
    const st = S.settings;
    if (!st.wxGeo || st.wxGeoPlace !== place) {
      const g = await wxGet('https://geocoding-api.open-meteo.com/v1/search?count=1&language=de&name=' + encodeURIComponent(place.replace(/,.*$/, '').trim()));
      const hit = g && Array.isArray(g.results) ? g.results[0] : null;
      if (!hit || !isFinite(hit.latitude) || !isFinite(hit.longitude)) throw Object.assign(new Error('Ort nicht gefunden'), { code: 'kein Ort' });
      st.wxGeo = [+hit.latitude.toFixed(3), +hit.longitude.toFixed(3)]; st.wxGeoPlace = place;
    }
    const r = await wxGet('https://api.open-meteo.com/v1/forecast?latitude=' + st.wxGeo[0] + '&longitude=' + st.wxGeo[1] + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Europe%2FBerlin&forecast_days=4');
    const D = (r && r.daily) || {}, T = Array.isArray(D.time) ? D.time : [];
    const days = T.slice(0, 4).map((d, i) => ({ d: String(d).slice(0, 10), tmin: n1((D.temperature_2m_min || [])[i]), tmax: n1((D.temperature_2m_max || [])[i]), rain: n1((D.precipitation_probability_max || [])[i]), desc: WMO[(D.weather_code || [])[i]] || '' }))
      .filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d.d));
    if (!days.length) throw Object.assign(new Error('keine Vorhersage'), { code: 'leer' });
    const sameDay = W.days && W.days[0] && W.days[0].d === days[0].d;
    S.weather = { place, tip: sameDay ? (W.tip || '') : '', alert: sameDay ? (W.alert || '') : '', src: 'Open-Meteo', at: new Date().toISOString(), days };
    save(manual ? 'Wetter aktualisiert (Open-Meteo)' : undefined);
  } catch (e) { if (manual) toast('Live-Wetter gerade nicht erreichbar – es gilt die Vorhersage vom täglichen Wetter-Job.'); }
  finally { wxBusy = false; }
}
function wxAuto() { const W = S.weather; if (W && W.place && (!W.at || W.src !== 'Open-Meteo' || Date.now() - Date.parse(W.at) > 3 * 36e5)) wxLive(false); }

/* ---------- Kurse (Alpha Vantage) ---------- */
function avPick(r) {
  const M = r && Array.isArray(r.bestMatches) ? r.bestMatches : [];
  const g = (m, k) => m[Object.keys(m).find(x => x.endsWith(k))];
  const eq = M.filter(m => /equity|etf/i.test(g(m, 'type') || ''));
  const m = eq.find(x => /united states/i.test(g(x, 'region') || '')) || eq.find(x => g(x, 'currency') === 'EUR') || eq[0];
  return m ? { sym: String(g(m, 'symbol')), cur: String(g(m, 'currency') || 'USD') } : null;
}
async function finLive(manual) {
  if (!ART.mcp || avBusy) { if (manual && !ART.mcp) toast('Live-Kurse gehen nur im Lebenshub in Claude.'); return; }
  const P = fin().positions.filter(p => p.qty != null && !p.noLive);
  if (!P.length) { if (manual) toast('Keine Positionen mit Stückzahl.'); return; }
  avBusy = true; if (manual) toast('Kurse werden geladen …');
  const fx = { EUR: 1 }, upd = []; let calls = 0, fail = '';
  const call = async (tool, input) => { if (calls++) await sleep(1300); const r = await liveCall(AV_SRV, tool, input); if (r && r.error) throw Object.assign(new Error(r.error.message || 'Fehler'), { code: r.error.type || 'Fehler' }); if (r && (r.Note || r.Information)) throw Object.assign(new Error('Tageslimit'), { code: 'rate_limit' }); return r; };
  try {
    for (const p of P) {
      try {
        if (!p.sym) { const m = avPick(await call('SYMBOL_SEARCH', { keywords: p.name, datatype: 'json' })); if (!m) { p.noLive = true; continue; } p.sym = m.sym; p.cur = m.cur; }
        const q = (await call('GLOBAL_QUOTE', { symbol: p.sym, datatype: 'json' }))['Global Quote'] || {};
        const price = parseFloat(q['05. price']); if (!isFinite(price) || price <= 0) continue;
        const cur = p.cur || 'USD';
        if (fx[cur] == null) { const x = (await call('CURRENCY_EXCHANGE_RATE', { from_currency: cur, to_currency: 'EUR', datatype: 'json' }))['Realtime Currency Exchange Rate'] || {}; fx[cur] = parseFloat(x['5. Exchange Rate']); }
        if (!isFinite(fx[cur])) continue;
        upd.push({ id: p.id, price: Math.round(price * fx[cur] * 100) / 100, date: String(q['07. latest trading day'] || H.today()).slice(0, 10) });
      } catch (e) { if (e.code === 'rate_limit') { fail = 'Tageslimit von Alpha Vantage erreicht – später erneut.'; break; } fail = liveErr(e, 'Alpha Vantage'); }
    }
    S.settings.finLiveAt = new Date().toISOString();
    if (upd.length) { const r = finTool('set_prices', { prices: upd }); save(manual ? r.label + ' (Alpha Vantage)' : undefined); }
    else { save(); if (manual) toast(fail || 'Keine neuen Kurse gefunden.'); }
  } finally { avBusy = false; }
}
function finLiveAuto() { const t = S.settings && S.settings.finLiveAt; if (ART.mcp && fin().positions.some(p => p.qty != null) && (!t || Date.now() - Date.parse(t) > 20 * 36e5)) finLive(false); }
function liveAct(act) {
  if (act === 'wxLive') { wxLive(true); return true; }
  if (act === 'finLive') { finLive(true); return true; }
  return false;
}
