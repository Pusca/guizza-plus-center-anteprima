// Guizza Plus Center: interruttore sport, calcolatore prezzi, mappa, borsellino, form.
const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const euro = n => '€ ' + (Number.isInteger(n) ? n : n.toFixed(2).replace('.', ','));
const BOOK = 'https://guizzapluscenter.wansport.com/manager#gestione-prenotazioni/pannello';
const WA = 'https://wa.me/393661372333?text=';

/* ---------- Tariffe (fonte: tariffario e «Informazioni utili» 2026/27) ---------- */
// Ogni voce: [socio, non socio]
const PRICES = {
  tennis: {
    campo: {
      groups: [
        { key: 'dove', label: 'Dove', options: [['aperto', "All'aperto"], ['coperto', 'Al coperto']] },
        { key: 'come', label: 'Come', options: [['s60', 'Singolo 1 h'], ['s90', 'Singolo 1 h 30'], ['s120', 'Singolo 2 h'], ['d60', 'Doppio 1 h'], ['d90', 'Doppio 1 h 30']] },
        { key: 'socio', label: 'Sei socio?', options: [['si', 'Socio'], ['no', 'Non socio']] },
      ],
      table: {
        aperto: { s60: [9, 12], s90: [13.5, 18], s120: [18, 24], d60: [5, 7], d90: [7.5, 10] },
        coperto: { s60: [12, 14], s90: [18, 21], s120: [24, 28], d60: [7, 9], d90: [10, 12] },
      },
      note: () => 'La sera si aggiungono € 5 di luci sul campo.',
    },
    lezione: {
      groups: [
        { key: 'stagione', label: 'Stagione', options: [['inverno', 'Inverno'], ['estate', 'Estate']] },
        { key: 'persone', label: 'In quanti', options: [['1', '1 persona'], ['2', '2 persone']] },
        { key: 'maestro', label: 'Con chi', options: [['0', 'Istruttore 1° grado'], ['1', 'Istruttore 2° grado'], ['2', 'Maestro nazionale']] },
      ],
      table: {
        estate: { 1: [30, 35, 40], 2: [35, 40, 45] },
        inverno: { 1: [38, 40, 45], 2: [43, 45, 50] },
      },
    },
  },
  padel: {
    campo: {
      groups: [
        { key: 'quando', label: 'Quando', options: [['giorno', 'Lun–ven 9–18'], ['sera', 'Lun–ven 18–22:30'], ['weekend', 'Sab, dom e festivi'], ['due', 'In due, entro le 18'], ['e-giorno', 'Estate, 8:30–12:30 e 14:30–18'], ['e-pranzo', 'Estate, 12:30–14:30'], ['e-sera', 'Estate, sera e weekend']] },
        { key: 'socio', label: 'Sei socio?', options: [['si', 'Socio'], ['no', 'Non socio']] },
      ],
      table: {
        giorno: [11.5, 13], sera: [14, 15.5], weekend: [11.5, 13], due: [8, 9],
        'e-giorno': [10, 11], 'e-pranzo': [11.5, 13], 'e-sera': [13, 14.5],
      },
      note: s => s.quando === 'due' ? 'Partita da 60 minuti in due giocatori, dal lunedì al venerdì.'
        : s.quando === 'weekend' ? 'Sabato, domenica e festivi dalle 9:00 alle 19:30.'
        : s.quando.startsWith('e-') ? 'Tariffa estiva, partita da 1 ora e 30.' : '',
    },
    lezione: {
      groups: [
        { key: 'formula', label: 'Formula', options: [['una', 'Lezione singola'], ['quattro', 'Pacchetto 4 lezioni']] },
        { key: 'persone', label: 'In quanti', options: [['1', '1'], ['2', '2'], ['3', '3'], ['4', '4']] },
        { key: 'maestro', label: 'Con chi', options: [['0', 'Istruttore 1° grado'], ['1', 'Istruttore 2° grado'], ['2', 'Maestro nazionale']] },
      ],
      table: {
        una: { 1: [35, 40, 45], 2: [46, 50, 54], 3: [51, 54, 66], 4: [52, 54, 66] },
        quattro: { 1: [125, 145, 160], 2: [165, 180, 195], 3: [185, 195, 240], 4: [185, 195, 240] },
      },
    },
  },
};

/* ---------- Sport ---------- */
const logos = [];
function setSport(sport, { turn = true } = {}) {
  root.dataset.sport = sport;
  try { localStorage.setItem('gpc_sport', sport); } catch (e) {}
  $$('[data-set-sport]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.setSport === sport)));
  if (turn) logos.forEach(l => l && l.turn());
  renderCalc();
}
$$('[data-set-sport]').forEach(b => b.addEventListener('click', () => {
  if (root.dataset.sport !== b.dataset.setSport) setSport(b.dataset.setSport);
}));

/* ---------- Calcolatore ---------- */
const calcState = { tab: 'campo', tennis: { campo: {}, lezione: {} }, padel: { campo: {}, lezione: {} } };

function renderCalc() {
  const sport = root.dataset.sport, tab = calcState.tab;
  const def = PRICES[sport][tab], st = calcState[sport][tab];
  def.groups.forEach(g => { if (!(g.key in st)) st[g.key] = g.options[0][0]; });

  const box = $('#calc-controls');
  box.innerHTML = '';
  def.groups.forEach(g => {
    const wrap = document.createElement('div');
    wrap.className = 'calc-group';
    const id = 'cg-' + g.key;
    wrap.innerHTML = `<p id="${id}">${g.label}</p>`;
    const seg = document.createElement('div');
    seg.className = 'seg seg-wrap';
    seg.setAttribute('role', 'group');
    seg.setAttribute('aria-labelledby', id);
    g.options.forEach(([val, text]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      b.setAttribute('aria-pressed', String(st[g.key] === val));
      b.addEventListener('click', () => { st[g.key] = val; renderCalc(); });
      seg.append(b);
    });
    wrap.append(seg);
    box.append(wrap);
  });

  const text = k => def.groups.find(g => g.key === k).options.find(o => o[0] === st[k])[1];
  const label = $('#calc-label'), price = $('#calc-price'), unit = $('#calc-unit'), note = $('#calc-note'), saving = $('#calc-saving'), cta = $('#calc-cta');
  const sportName = sport === 'tennis' ? 'Tennis' : 'Padel';

  if (tab === 'campo') {
    const row = sport === 'tennis' ? def.table[st.dove][st.come] : def.table[st.quando];
    const isSocio = st.socio === 'si';
    const value = row[isSocio ? 0 : 1];
    label.textContent = sport === 'tennis'
      ? `${sportName}, ${text('come').toLowerCase()}, ${text('dove').toLowerCase()}`
      : `${sportName}, ${text('quando').toLowerCase()}`;
    price.textContent = euro(value);
    unit.textContent = 'a persona';
    note.textContent = def.note(st);
    const diff = row[1] - row[0];
    saving.textContent = isSocio ? `Da socio risparmi ${euro(diff)} a partita.` : `Da socio pagheresti ${euro(row[0])}.`;
    cta.textContent = 'Prenota un campo';
    cta.href = BOOK;
  } else {
    const n = Number(st.persone);
    const tbl = sport === 'tennis' ? def.table[st.stagione] : def.table[st.formula];
    const value = tbl[n][Number(st.maestro)];
    const pack = sport === 'padel' && st.formula === 'quattro';
    label.textContent = `${sportName}, ${pack ? '4 lezioni' : 'lezione da 60 minuti'} con ${text('maestro').toLowerCase()}`;
    price.textContent = euro(value);
    unit.textContent = n > 1 ? `in ${n}, ${euro(Math.round(value / n * 100) / 100)} a testa` : pack ? 'il pacchetto' : 'la lezione';
    note.textContent = sport === 'tennis' ? `Tariffa ${st.stagione === 'estate' ? 'estiva' : 'invernale'}.` : pack ? 'Quattro lezioni con lo stesso maestro.' : '';
    saving.textContent = '';
    cta.textContent = 'Chiedi una lezione';
    cta.href = WA + encodeURIComponent(`Ciao, vorrei prenotare: ${label.textContent} (${n} ${n > 1 ? 'persone' : 'persona'}).`);
  }
}

$$('[data-calc-tab]').forEach(b => b.addEventListener('click', () => {
  calcState.tab = b.dataset.calcTab;
  $$('[data-calc-tab]').forEach(x => x.setAttribute('aria-selected', String(x === b)));
  renderCalc();
}));
$$('[data-open-lesson]').forEach(a => a.addEventListener('click', () => $('[data-calc-tab="lezione"]').click()));

/* ---------- Borsellino ---------- */
const WALLET = { 50: 55, 100: 115, 200: 240 };
$$('[data-wallet]').forEach(b => b.addEventListener('click', () => {
  const v = Number(b.dataset.wallet);
  $$('[data-wallet]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  $('#wallet-get').textContent = euro(WALLET[v]);
  $('#wallet-gift').textContent = `${euro(WALLET[v] - v)} in omaggio`;
}));

/* ---------- Mappa del centro ---------- */
const PLAN = {
  tennis: ['4 campi da tennis', "All'aperto nella bella stagione, al coperto d'inverno: si gioca tutto l'anno, anche la sera con le luci."],
  padel: ['3 campi da padel', 'Campi di ultima generazione, dal mattino fino alle 22:30. Il padel si impara in fretta: porta tre amici o trovali qui.'],
  bar: ['Terzo tempo', 'Bar, musica, aperitivi. Il terzo tempo da noi è una cosa seria: prenditi una pausa e recupera le energie.'],
  verde: ['3000 m² di verde', 'Un circolo immerso nel verde, per staccare davvero anche quando non sei in campo.'],
};
const PLAN_ALL = ['Tutto il centro', 'Dal cancello: i tennis a sinistra, la club house al centro, il verde subito a destra e il padel in fondo. Tocca una zona per avvicinarti.'];
let centro = null, planKey = null;
// key nullo (o la zona già scelta) riporta alla vista d'insieme.
function setPlan(key, opts) {
  if (key === planKey) key = null;
  planKey = key;
  if (centro) centro.select(key, opts);
  $$('[data-plan]').forEach(g => g.classList.toggle('is-on', !key || g.dataset.plan === key));
  $$('[data-plan-btn]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.planBtn === key)));
  const [title, text] = PLAN[key] || PLAN_ALL;
  $('#plan-title').textContent = title;
  $('#plan-text').textContent = text;
}
$$('[data-plan]').forEach(g => {
  g.addEventListener('click', () => setPlan(g.dataset.plan));
  g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setPlan(g.dataset.plan); } });
});
$$('[data-plan-btn]').forEach(b => b.addEventListener('click', () => setPlan(b.dataset.planBtn)));
// Un tocco fuori dal plastico e dai suoi pulsanti (o Esc) torna indietro.
document.addEventListener('click', e => { if (planKey && !e.target.closest('[data-plan], [data-plan-btn], #centro3d')) setPlan(null); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && planKey) setPlan(null); });

/* ---------- Contatti ---------- */
$$('[data-topic]').forEach(a => a.addEventListener('click', () => {
  const msg = $('#f-msg');
  if (!msg.value.trim()) msg.value = a.dataset.topic + '. ';
  setTimeout(() => $('#f-name').focus({ preventScroll: true }), 600);
}));

$('#map-load').addEventListener('click', () => {
  $('#map').innerHTML = '<iframe title="Guizza Plus Center sulla mappa" loading="lazy" allowfullscreen referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2802.7727761832843!2d11.863577615151291!3d45.37358007909997!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x477edba08a1faf5b%3A0x45f0b3e1c65f17aa!2sGuizza%20Plus%20Center!5e0!3m2!1sit!2sit!4v1675440498223!5m2!1sit!2sit"></iframe>';
});

const form = $('#form'), status = $('#form-status');
form.addEventListener('submit', async e => {
  e.preventDefault();
  const bad = $$('input[required], textarea[required]', form).find(f => !f.value.trim() || !f.checkValidity());
  if (bad) {
    status.dataset.state = 'error';
    status.textContent = bad.type === 'email' ? 'Controlla la tua email: serve per risponderti.' : 'Compila nome, email e messaggio.';
    bad.focus();
    return;
  }
  const btn = $('button[type="submit"]', form);
  btn.disabled = true;
  status.dataset.state = '';
  status.textContent = 'Invio in corso…';
  try {
    const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || '');
    status.dataset.state = 'ok';
    status.textContent = 'Messaggio inviato. Ti rispondiamo al più presto.';
    form.reset();
  } catch (err) {
    status.dataset.state = 'error';
    status.textContent = 'Il messaggio non è partito. Riprova, oppure scrivici su WhatsApp al 366 137 2333.';
  }
  btn.disabled = false;
});

/* ---------- Assistente (caricato solo se aperto) ---------- */
const chatBtn = $('#chat-btn'), chatPanel = $('#chat-panel');
function toggleChat(open) {
  chatPanel.hidden = !open;
  chatBtn.setAttribute('aria-expanded', String(open));
  if (open && !$('#chat-frame iframe')) {
    $('#chat-frame').innerHTML = '<iframe title="Assistente Guizza Plus Center" src="https://www.chatbase.co/chatbot-iframe/zBG7Hslv68RoK2mCKZ-84"></iframe>';
  }
}
chatBtn.addEventListener('click', () => toggleChat(chatPanel.hidden));
$('#chat-close').addEventListener('click', () => { toggleChat(false); chatBtn.focus(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !chatPanel.hidden) { toggleChat(false); chatBtn.focus(); } });

/* ---------- Barra in basso: sezione attiva ---------- */
const dockLinks = $$('.dock a[href^="#"], .top-nav a');
const spy = new IntersectionObserver(entries => {
  entries.forEach(en => {
    if (!en.isIntersecting) return;
    dockLinks.forEach(a => a.toggleAttribute('data-active', a.getAttribute('href') === '#' + en.target.id));
  });
}, { rootMargin: '-45% 0px -50% 0px' });
$$('main section[id]').forEach(s => spy.observe(s));

const top = $('.top');
const onScroll = () => top.toggleAttribute('data-stuck', window.scrollY > 40);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

$('#year').textContent = new Date().getFullYear();

/* ---------- Avvio ---------- */
setSport(root.dataset.sport === 'padel' ? 'padel' : 'tennis', { turn: false });
setPlan(null);

// Il 3D si carica dopo il resto: la pagina funziona anche senza.
import('./logo3d.js').then(({ mountLogo }) => {
  const hero = $('#logo3d-hero'), foot = $('#logo3d-foot');
  if (hero) logos.push(mountLogo(hero, { ball: true }));
  if (foot) logos.push(mountLogo(foot, { ball: false, scrollTurn: false }));
  root.classList.add('has-3d');
}).catch(() => root.classList.add('no-3d'));

// Il plastico del centro si carica quando ci si avvicina alla sezione.
const planCanvas = $('#centro3d');
new IntersectionObserver((entries, io) => {
  if (!entries[0].isIntersecting) return;
  io.disconnect();
  import('./centro3d.js').then(({ mountCentro }) => {
    centro = mountCentro(planCanvas, { onSelect: key => { if (key !== planKey) setPlan(key); } });
    if (!centro) return;
    root.classList.add('has-centro3d');
    centro.select(planKey);
  }).catch(() => {});
}, { rootMargin: '600px' }).observe(planCanvas.parentElement);

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => r.unregister())).catch(() => {});
}
