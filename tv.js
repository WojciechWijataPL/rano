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
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
let strony=[],p=+new URLSearchParams(location.search).get("s")||0; // ?s=N tylko do testów
const liczba=r=>r.v.toLocaleString("pl",{minimumFractionDigits:r.n.includes("/")?4:r.v<200?2:0,maximumFractionDigits:r.n.includes("/")?4:r.v<200?2:0});
function art(t,i){const z=[...new Set(t.zr.map(x=>x.src))].join(" · ");
  return `<div class="art${i===0?" lead":""}">${t.n==="ciag"?'<div class="k">ciąg dalszy</div>':""}<h3>${esc(t.t)}</h3><p>${esc(t.o)}</p><small>${esc(z)}</small></div>`}
function zbuduj(d){
  strony=[{n:"Najważniejsze",h:`<h2>Najważniejsze dziś</h2><ol class="top">${d.top.map(t=>`<li><div><b>${esc(t.t)}</b><span>${esc(t.k)}</span></div></li>`).join("")}</ol>`}];
  if(d.rynki&&d.rynki.liczby.length)strony.push({n:"Rynki",h:`<h2>Rynki</h2><div class="rg">${d.rynki.liczby.map(x=>`<div><small>${esc(x.n)}</small><b>${liczba(x)}</b><i class="${x.zm>=0?"p":"m"}">${x.zm>=0?"▲":"▼"} ${Math.abs(x.zm).toLocaleString("pl")}%</i></div>`).join("")}</div>${d.rynki.opis?`<p class="opis">${esc(d.rynki.opis)}</p>`:""}`});
  d.sekcje.filter(s=>s.tematy.length).forEach(s=>strony.push({n:s.nazwa,h:`<h2>${esc(s.nazwa)}</h2><div class="kol">${s.tematy.map(art).join("")}</div>`}));
}
function rysuj(){
  p=(p+strony.length)%strony.length;
  $("nav").innerHTML=strony.map((s,i)=>`<span class="${i===p?"on":""}">${esc(s.n)}</span>`).join("");
  const el=$("str");el.innerHTML=strony[p].h;el.scrollTop=0;
  el.classList.toggle("scroll",true);
  const on=$("nav").children[p];if(on)on.scrollIntoView({inline:"center",block:"nearest"});
}
async function start(){
  kluczZUrl();
  try{const d=await wczytaj("data/latest.json");
    $("d").textContent=new Date(d.data+"T12:00:00").toLocaleDateString("pl",{weekday:"long",day:"numeric",month:"long"})+" · ~"+d.min+" min";
    zbuduj(d);rysuj()}
  catch(e){$("str").innerHTML=e===BRAK_KLUCZA||e.name==="OperationError"?'<p class="pusto">Brak klucza dostępu.<br>Ustaw go z telefonu/Maca (instrukcja w README).</p>':'<p class="pusto">Brak danych (sprawdź internet).</p>'}
}
addEventListener("keydown",e=>{
  const el=$("str");
  if(e.key==="ArrowRight"){p++;rysuj()}
  else if(e.key==="ArrowLeft"){p--;rysuj()}
  else if(e.key==="ArrowDown")el.scrollBy({top:el.clientHeight*.7});
  else if(e.key==="ArrowUp")el.scrollBy({top:-el.clientHeight*.7});
  else if(e.key==="Enter"){p=0;rysuj()}
  else return;
  e.preventDefault();
});
start();setInterval(start,3600000);
