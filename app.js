const $ = (s) => document.querySelector(s);
const bezpieczny = (u) => (/^https?:\/\//i.test(u) ? u : '#'); // z feedów może przyjść javascript:/data: — nie wpuszczamy
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const RZYMSKIE = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
/* Deszyfrowanie (AES-GCM, WebCrypto). Klucz: fragment #k=… (nigdy nie trafia do serwera) albo pole „wklej klucz”; zapis tylko w localStorage tego urządzenia. */
const b64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const BRAK_KLUCZA = new Error('brak klucza');
function kluczZUrl() {
  const m = location.hash.match(/k=([\w-]{22})/);
  if (m) { localStorage.rano_k = m[1]; history.replaceState(null, '', location.pathname + location.search); }
}
async function wczytaj(url) {
  const o = JSON.parse(await (await fetch(url + '?' + Date.now())).text());
  if (!o.iv) return o; // podgląd lokalny bez szyfrowania
  if (!localStorage.rano_k) throw BRAK_KLUCZA;
  const k = await crypto.subtle.importKey('raw', b64(localStorage.rano_k), 'AES-GCM', false, ['decrypt']);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(o.iv) }, k, b64(o.ct))));
}

function pytajOKlucz(el, blad) {
  el.innerHTML = `<form class="pusto" id="kf" style="display:flex;flex-direction:column;gap:12px;align-items:center"><p>${blad ? 'Klucz nie pasuje. ' : ''}Wklej klucz dostępu (22 znaki):</p><input id="ki" autocomplete="off" autocapitalize="off" spellcheck="false" style="width:100%;max-width:340px;padding:14px;border:1px solid #d1d5db;border-radius:14px;font:16px monospace"><button class="bp" style="max-width:340px">Odblokuj</button></form>`;
  document.getElementById('kf').onsubmit = (e) => { e.preventDefault(); localStorage.rano_k = document.getElementById('ki').value.trim(); location.reload(); };
}
let dni = [], dzien, dane;

const nazwaDnia = (d, dlugo) => new Date(d + 'T12:00:00').toLocaleDateString('pl', dlugo ? { weekday: 'long', day: 'numeric', month: 'long' } : { weekday: 'short', day: 'numeric', month: 'short' });
const liczba = (r) => r.v.toLocaleString('pl', { minimumFractionDigits: r.n.includes('/') ? 4 : r.v < 200 ? 2 : 0, maximumFractionDigits: r.n.includes('/') ? 4 : r.v < 200 ? 2 : 0 });

function artykul(t, s, i) {
  const zr = t.zr.filter((z, k, a) => a.findIndex((y) => y.src === z.src) === k);
  return `<article class="art${i === 0 ? ' lead' : ''}" id="a-${s}-${i}">
    ${t.n === 'ciag' ? '<div class="kick">ciąg dalszy</div>' : ''}
    <h3>${esc(t.t)}</h3><p>${esc(t.o)}</p>
    <div class="zr">${zr.map((z) => `<a href="${esc(bezpieczny(z.u))}" target="_blank" rel="noopener noreferrer">${esc(z.src)}${z.l === 'en' ? ' · EN' : ''}</a>`).join('')}</div>
  </article>`;
}

function rysuj() {
  const nazwy = Object.fromEntries(dane.sekcje.map((s) => [s.id, s.nazwa]));
  const top = `<section class="blok"><div class="nag">Najważniejsze dziś</div><ol class="top">${dane.top.map((t) =>
    `<li><a href="#a-${t.s}-${t.i}"><b>${esc(t.t)}</b><span>${esc(t.k)}</span></a></li>`).join('')}</ol></section>`;
  const r = dane.rynki;
  const rynki = r && r.liczby.length ? `<section class="blok"><div class="nag">Rynki</div><div class="rynki">${r.liczby.map((x) =>
    `<div><small>${esc(x.n)}</small><b>${liczba(x)}</b><i class="${x.zm >= 0 ? 'p' : 'm'}">${x.zm >= 0 ? '▲' : '▼'} ${Math.abs(x.zm).toLocaleString('pl')}%</i></div>`).join('')}</div>
    ${r.opis ? `<p class="rynki-opis">${esc(r.opis)}</p>` : ''}</section>` : '';
  const spis = `<section class="blok"><div class="nag">Spis treści</div><nav class="spis">${dane.sekcje.map((s, k) =>
    `<a href="#sek-${s.id}">${RZYMSKIE[k]}. ${esc(s.nazwa)}<em>${s.tematy.length || '–'}</em></a>`).join('')}</nav></section>`;
  const sekcje = dane.sekcje.map((s, k) => `<section class="blok" id="sek-${s.id}">
    <div class="nag"><span>${RZYMSKIE[k]}. ${esc(s.nazwa)}</span><a href="#tresc">↑ do góry</a></div>
    ${s.tematy.length ? s.tematy.map((t, i) => artykul(t, s.id, i)).join('') : '<p class="cisza">Dziś nic, co by tu pasowało.</p>'}
  </section>`).join('');
  $('#tresc').innerHTML = top + rynki + spis + sekcje +
    `<p class="koniec">To wszystko. Do jutra ☕</p>
     <p class="nota">${dane.ai ? 'Redakcja: AI, na podstawie nagłówków i zapowiedzi z ' + dane.stat.dzialaja + ' źródeł. Szczegóły i pewność — w źródle.' : 'Bez streszczeń AI — same nagłówki.'}</p>`;
}

async function pokaz(d) {
  dzien = d;
  try { dane = await wczytaj(`data/${d}.json`); }
  catch (e) {
    if (e === BRAK_KLUCZA || e.name === 'OperationError') { pytajOKlucz($('#tresc'), e !== BRAK_KLUCZA); return; }
    $('#tresc').innerHTML = '<p class="pusto">Brak danych dla tego dnia.</p>'; return;
  }
  const i = dni.indexOf(d);
  $('#dataTxt').textContent = nazwaDnia(d, true);
  $('#meta').textContent = `~${dane.min} min czytania · wydanie ${new Date(dane.wygenerowano).toLocaleTimeString('pl', { hour: '2-digit', minute: '2-digit' })}`;
  $('#wstecz').disabled = i >= dni.length - 1; $('#dalej').disabled = i <= 0;
  history.replaceState(null, '', location.pathname + '?d=' + d);
  rysuj(); scrollTo(0, 0);
}

async function start() {
  kluczZUrl();
  try { dni = (await (await fetch('data/index.json?' + Date.now())).json()).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)); } catch { dni = []; }
  if (!dni.length) { $('#tresc').innerHTML = '<p class="pusto">Brak danych. Uruchom: node pipeline/dzis.mjs</p>'; return; }
  const h = new URLSearchParams(location.search).get('d');
  pokaz(dni.includes(h) ? h : dni[0]);
}

document.addEventListener('click', (e) => {
  if (e.target.closest('#wstecz')) pokaz(dni[dni.indexOf(dzien) + 1]);
  else if (e.target.closest('#dalej')) pokaz(dni[dni.indexOf(dzien) - 1]);
  else if (e.target.closest('#data')) {
    $('#dni').innerHTML = dni.map((d) => `<div class="dzien-w${d === dzien ? ' on' : ''}" data-d="${d}"><span>${nazwaDnia(d, true)}</span><span class="small">${d}</span></div>`).join('');
    $('#ov').hidden = false;
  } else if (e.target.closest('.dzien-w')) { $('#ov').hidden = true; pokaz(e.target.closest('.dzien-w').dataset.d); }
  else if (e.target.id === 'ov') $('#ov').hidden = true;
});
start();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
