{
const $ = id => document.getElementById(id);
const store = {
  get(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch {} }
};

// Mobile menu
document.documentElement.classList.remove('no-js');
const menu = $('menu'), nav = $('nav');
menu.onclick = () => menu.setAttribute('aria-expanded', nav.classList.toggle('open'));
nav.onclick = e => { if (e.target.closest('a')) { nav.classList.remove('open'); menu.setAttribute('aria-expanded', false); } };

// Reach check. Numbers are feet. A 40 m class boom: Alliance 40 m: 128 ft up, 115 ft out from the turret centre.
const BOOM = 115, TURRET = 13, HOSE = 10;
const scene = $('scene');
function drawReach() {
  const far = +$('far').value, high = +$('high').value;
  $('farOut').textContent = far + ' ft';
  $('highOut').textContent = high + ' ft';
  const dx = far, dy = high + HOSE - TURRET, need = Math.hypot(dx, dy), ratio = need / BOOM;
  // Bend five sections along an arc whose ends are the turret and the boom tip.
  let pts = [];
  if (ratio >= 1) {
    for (let i = 0; i <= 5; i++) pts.push([dx / need * BOOM * i / 5, TURRET + dy / need * BOOM * i / 5]);
  } else {
    let lo = .01, hi = 2.1;
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; Math.sin(m) / m > ratio ? lo = m : hi = m; }
    const a = lo, R = need / (2 * Math.sin(a)), ux = dx / need, uy = dy / need;
    for (let i = 0; i <= 5; i++) {
      const f = -a + 2 * a * i / 5, u = R * (Math.sin(f) + Math.sin(a)), v = R * (Math.cos(f) - Math.cos(a));
      pts.push([ux * u - uy * v, TURRET + uy * u + ux * v]);
    }
  }
  const P = p => p[0].toFixed(1) + ',' + (-p[1]).toFixed(1), tip = pts[5];
  $('boom').innerHTML = pts.slice(1).map((p, i) =>
    `<path d="M${P(pts[i])}L${P(p)}" stroke="#fa1a88" stroke-width="${3.8 - i * .5}"/><path d="M${P(pts[i])}L${P(p)}" stroke="#ff86bd" stroke-width="${1.2 - i * .12}" transform="translate(0 ${1.2 - i * .15})"/>`).join('')
    + `<path d="M${P(tip)}v${HOSE - 1}" stroke="#f5f2f4" stroke-width="1.2"/>`
    + pts.slice(0, 5).map(p => `<circle cx="${p[0].toFixed(1)}" cy="${(-p[1]).toFixed(1)}" r="1.5" fill="#0b0a0c" stroke="#fff" stroke-width=".6"/>`).join('');
  // Building: storeys of about 12 ft up to the deck being poured.
  const left = Math.max(33, far - 52), right = far + 7, n = Math.max(1, Math.round(high / 12)), fl = high / n;
  let b = '';
  if (high > 4) for (let i = 0; i < n; i++) {
    const y = -(i + 1) * fl;
    b += `<rect x="${left}" y="${y}" width="${right - left}" height="${fl}" fill="#1f1b20"/>`;
    for (let x = left; x <= right - 2; x += (right - left - 2) / 4) b += `<rect x="${x}" y="${y}" width="2" height="${fl}" fill="#544c54"/>`;
  }
  for (let i = high > 4 ? 1 : n; i <= n; i++) b += `<rect x="${left - 2}" y="${-i * fl - (high > 4 ? 0 : 1)}" width="${right - left + 4}" height="2.2" fill="${i === n ? '#f5f2f4' : '#6a616a'}"/>`;
  $('bldg').innerHTML = b;
  $('spot').setAttribute('transform', `translate(${far} ${-high})`);
  const s = ratio <= .88 ? ['In reach', 'A 40-meter boom should cover this with room to work.']
    : ratio <= 1 ? ['Close to the limit', 'It may reach. Truck position and obstructions decide it, so send us the details.']
    : ['Out of reach for a 40-meter', 'Moving the truck closer, adding hose or using a larger boom could solve it. Call and we will talk it through.'];
  $('vHead').textContent = s[0]; $('vText').textContent = s[1];
  store.set('reach', { far, high });
}
if (scene) {
  const saved = store.get('reach');
  if (saved) { $('far').value = saved.far; $('high').value = saved.high; }
  $('far').oninput = $('high').oninput = drawReach;
  new ResizeObserver(() => scene.style.fontSize = 14 * 172 / (scene.clientWidth || 500) + 'px').observe(scene);
  drawReach();
}

// Home video: plays muted and loops on phones and computers; rests when off screen or if motion is reduced
const film = $('film');
if (film) {
  const btn = $('filmBtn');
  let stopped = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const label = () => { btn.textContent = film.paused ? 'Play' : 'Pause'; btn.setAttribute('aria-label', btn.textContent + ' video'); };
  const go = () => film.play().catch(label);
  film.muted = true;
  film.onplay = film.onpause = label;
  if (stopped) { film.autoplay = false; film.pause(); }
  btn.onclick = () => { stopped = !film.paused; stopped ? film.pause() : go(); };
  new IntersectionObserver(([e]) => { if (e.isIntersecting) { if (!stopped) go(); } else film.pause(); }, { threshold: .15 }).observe(film);
  label();
}

// Cost and volume calculator
if ($('cy')) {
  const money = n => '$' + (Math.round(n / 10) * 10).toLocaleString('en-US');
  const num = id => Math.max(0, parseFloat($(id).value) || 0);
  const volume = () => {
    const v = num('len') * num('wid') * num('thk') / 12 / 27 * (1 + num('waste') / 100);
    $('cy').value = Math.ceil(v); cost();
  };
  const cost = () => {
    const cy = num('cy'), hrs = Math.max(4, num('hrs')), trav = num('trav');
    $('lowHigh').textContent = money((hrs + trav) * 200 + cy * 3) + ' to ' + money((hrs + trav) * 350 + cy * 5.5);
    $('how').textContent = `${hrs} pumping hours plus ${trav} travel at $200 to $350 an hour, and ${cy} cubic yards at $3.00 to $5.50.` + (num('hrs') < 4 ? ' A 4-hour minimum is applied.' : '');
    $('loads').textContent = `About ${Math.ceil(cy / 10)} mixer loads at 10 yards each.`;
  };
  ['len', 'wid', 'thk', 'waste'].forEach(i => $(i).oninput = volume);
  ['cy', 'hrs', 'trav'].forEach(i => $(i).oninput = cost);
  volume();
}

// Standalone concrete calculator
if ($('k-a')) {
  const val = i => Math.max(0, parseFloat($(i).value) || 0);
  const run = () => {
    const col = $('k-shape').value === 'col';
    $('k-la').textContent = col ? 'Diameter, in' : 'Length, ft';
    $('k-lb').textContent = col ? 'Height, ft' : 'Width or height, ft';
    $('k-wt').hidden = col;
    const ft3 = col ? Math.PI * (val('k-a') / 24) ** 2 * val('k-b') : val('k-a') * val('k-b') * val('k-t') / 12;
    const cy = ft3 / 27 * val('k-n') * (1 + val('k-w') / 100);
    $('k-out').textContent = cy.toFixed(1) + ' cubic yards';
    $('k-loads').textContent = cy ? `About ${Math.ceil(cy / 10)} mixer load${cy > 10 ? 's' : ''} at 10 yards each.` : '';
  };
  $('k-shape').onchange = () => { const c = $('k-shape').value === 'col'; $('k-a').value = c ? 24 : 30; $('k-b').value = c ? 12 : 20; run(); };
  ['k-a', 'k-b', 'k-t', 'k-n', 'k-w'].forEach(i => $(i).oninput = run);
  run();
}

// Quote form: keep a draft, carry over the reach check
const q = $('quote');
if (q) {
  const draft = store.get('quote') || {}, fill = () => {
    const r = store.get('reach');
    if (r) { if (!q.distance.value) q.distance.value = r.far; if (!q.height.value) q.height.value = r.high; }
  };
  for (const [k, v] of Object.entries(draft)) if (q.elements[k] && k !== 'form-name') q.elements[k].value = v;
  fill();
  q.oninput = () => store.set('quote', Object.fromEntries(new FormData(q)));
  q.onsubmit = e => {
    if (document.documentElement.dataset.preview || location.hostname.endsWith('github.io')) {
      e.preventDefault();
      $('sent').textContent = 'This review copy does not send requests yet. Please call 770-525-1000.';
    } else store.set('quote', {});
  };
}
}
