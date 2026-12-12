// Modern view: the portfolio as one scrolling page, designed after mid-century posters: a cream ground, flat
// vermilion / green / charcoal shapes, a condensed grotesque for headlines, heavy rules, and numbered sections.
// Content comes from data.js (shared with the dashboard view); the Activity section is live from GitHub.
import { owner, brand, blades } from './data.js';

const IMG = 'assets/images/';
const byId = Object.fromEntries(blades.map((b) => [b.id, b]));
const contacts = byId.contact?.items ?? [];
const githubUser = (() => {
  const gh = contacts.find((i) => /github\.com/.test(i.href ?? ''));
  return gh ? new URL(gh.href).pathname.split('/').filter(Boolean)[0] : null;
})();

// ---- tiny DOM helpers ------------------------------------------------------------------------------
function h(tag, cls, parent, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  parent?.appendChild(n);
  return n;
}
function link(parent, cls, href, text) {
  const a = h('a', cls, parent, text);
  a.href = href;
  if (/^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
  return a;
}
function svg(parent, cls, viewBox, markup) {
  const wrap = h('div', cls, parent);
  wrap.setAttribute('aria-hidden', 'true');
  wrap.innerHTML = `<svg viewBox="${viewBox}" preserveAspectRatio="xMidYMid slice">${markup}</svg>`;
  return wrap;
}
// a torn-paper right edge: points down the edge on a wandering line, cut inwards by up to `amp` (in percent)
function tornEdge(seed, amp, steps = 40) {
  let r = seed, v = .5;
  const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  return Array.from({ length: steps + 1 }, (_, i) => {
    v = Math.min(1, Math.max(0, v + (rnd() - .5) * .55 + (rnd() < .12 ? .45 : 0)));   // drift, with the odd nick
    return [100 - v * amp, (i / steps) * 100];
  });
}
const tornPoly = (x, y, w, hgt, seed, amp) =>   // the same edge as an SVG polygon in a box
  [[x, y], ...tornEdge(seed, amp).map(([px, py]) => [x + (px / 100) * w, y + (py / 100) * hgt]), [x, y + hgt]]
    .map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(' ');
const labelOf = (item) => [].concat(item.label).join(' ');
const bullets = (item) => (item.details ?? []).filter((l) => l.startsWith('• ')).map((l) => l.slice(2));
const pad2 = (n) => String(n).padStart(2, '0');

// ---- page frame ------------------------------------------------------------------------------------
const SECTIONS = [
  ['about', 'About'], ['experience', 'Experience'], ['projects', 'Projects'],
  ['activity', 'Activity'], ['skills', 'Skills'], ['contact', 'Contact'],
].filter(([id]) => id === 'activity' ? githubUser : byId[id]);

const app = h('div', 'mc', document.body);

const nav = h('nav', 'mc-nav', app);
nav.setAttribute('aria-label', 'Sections');
const navBrand = link(nav, 'mc-nav-brand', '#top', brand.title);
navBrand.prepend(Object.assign(h('span', 'mc-nav-mark'), { ariaHidden: 'true' }));
const navList = h('div', 'mc-nav-links', nav);
const navLinks = SECTIONS.map(([id, name], i) => {
  const a = link(navList, 'mc-nav-link', `#${id}`);
  h('span', 'mc-nav-num', a, pad2(i + 1));
  a.append(name);
  return a;
});


// light / dark: follows the system until the visitor picks one (index.html applies a saved choice before paint)
const root = document.documentElement;
const sysDark = matchMedia('(prefers-color-scheme: dark)');
const themeBtn = h('button', 'mc-theme', nav);
themeBtn.type = 'button';
const themeNow = () => root.dataset.theme ?? (sysDark.matches ? 'dark' : 'light');
function paintTheme() {
  const dark = themeNow() === 'dark';
  themeBtn.replaceChildren();
  h('span', 'mc-theme-icon', themeBtn).setAttribute('aria-hidden', 'true');
  themeBtn.append(dark ? 'Light' : 'Dark');
  themeBtn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  document.querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', getComputedStyle(root).getPropertyValue('--bg').trim());
}
themeBtn.addEventListener('click', () => {
  const next = themeNow() === 'dark' ? 'light' : 'dark';
  root.dataset.theme = next;
  try { localStorage.setItem('theme', next); } catch { /* storage blocked: the choice lasts this visit */ }
  paintTheme();
});
sysDark.addEventListener('change', paintTheme);

const main = h('main', 'mc-main', app);
main.id = 'top';

function sectionShell(id, title, note) {
  const i = SECTIONS.findIndex(([s]) => s === id);
  const s = h('section', `mc-sec mc-sec--${id}`, main);
  s.id = id;
  s.setAttribute('aria-labelledby', `${id}-title`);
  const head = h('header', 'mc-sec-head', s);
  h('span', 'mc-sec-num', head, pad2(i + 1));
  const t = h('h2', 'mc-sec-title', head, title);
  t.id = `${id}-title`;
  if (note) h('p', 'mc-sec-note', head, note);
  return s;
}

// ---- hero ------------------------------------------------------------------------------------------
function hero() {
  const about = byId.about;
  const el = h('header', 'mc-hero', main);
  const strip = h('div', 'mc-strip', el);
  for (const t of ['Portfolio', ...brand.subtitle.split(' · '), `Edition ${new Date().getFullYear()}`]) h('span', null, strip, t);

  const text = h('div', 'mc-hero-text', el);
  const name = h('h1', 'mc-hero-name', text);
  const [first, ...rest] = owner.name.split(' ');
  h('span', null, name, first);
  h('span', null, name, rest.join(' '));
  const rule = h('div', 'mc-rule', text);
  h('span', 'mc-rule-tag', rule, 'Software · Systems · Art');
  h('p', 'mc-hero-lede', text, about?.motd.body);
  const ctas = h('div', 'mc-hero-ctas', text);
  const email = contacts.find((c) => c.href?.startsWith('mailto:'));
  if (email) link(ctas, 'mc-btn mc-btn--solid', email.href, 'Get in touch');
  link(ctas, 'mc-btn', '#projects', 'See the work');

  // the portrait in a plain circle, with a row of cut-paper shapes set below it (never behind it)
  const art = h('div', 'mc-hero-art', el);
  const pic = h('img', 'mc-art-photo', art);
  pic.src = IMG + owner.picture;
  pic.alt = owner.name;
  for (const cls of ['mc-art-block', 'mc-art-slab', 'mc-art-bar', 'mc-art-bar mc-art-bar--thin']) {
    h('div', cls, art).setAttribute('aria-hidden', 'true');
  }
}

// ---- about -----------------------------------------------------------------------------------------
function entries(parent, item) {
  // plain lines are "Place: what"; '• ' lines are bullets under them
  let ul = null;
  for (const line of item.details ?? []) {
    if (line.startsWith('• ')) { ul ??= h('ul', 'mc-list', parent); h('li', null, ul, line.slice(2)); continue; }
    ul = null;
    const p = h('p', 'mc-entry-line', parent);
    const cut = line.indexOf(': ');
    if (cut > 0) { h('strong', null, p, line.slice(0, cut)); p.append(line.slice(cut + 1)); } else p.textContent = line;
  }
}

function about() {
  const b = byId.about;
  const s = sectionShell('about', b.title, null);
  const grid = h('div', 'mc-about', s);
  const me = b.items.find((i) => i.id === 'me') ?? b.items[0];
  const story = h('div', 'mc-about-story', grid);
  (me.details ?? [me.meta.body]).forEach((line, i) => h('p', i === 0 ? 'mc-about-lead' : null, story, line));

  const stats = h('div', 'mc-stats', grid);
  owner.stats.forEach(([label, value]) => {
    const st = h('div', 'mc-stat', stats);
    h('span', 'mc-stat-value', st, String(value));
    h('span', 'mc-stat-label', st, label);
  });

  const cards = h('div', 'mc-about-cards', s);
  for (const item of b.items.filter((i) => i !== me)) {
    const c = h('article', 'mc-index', cards);
    h('div', 'mc-index-tab', c, labelOf(item));
    h('h3', 'mc-index-title', c, item.meta.title);
    entries(c, item);
  }
}

// ---- experience ------------------------------------------------------------------------------------
function experience() {
  const b = byId.experience;
  const s = sectionShell('experience', b.title, b.motd.body);
  const list = h('div', 'mc-jobs', s);
  for (const item of b.items) {
    const [org = '', role = labelOf(item)] = [].concat(item.label);
    const year = org.match(/\d{4}/)?.[0] ?? '';
    const [where = '', what = ''] = (item.details?.[0] ?? '').split(': ');
    const when = what.split(', ').slice(1).join(', ');
    const row = h('article', 'mc-job', list);
    h('div', 'mc-job-year', row, year);
    const head = h('div', 'mc-job-head', row);
    h('h3', 'mc-job-role', head, item.meta?.title ?? role);
    h('div', 'mc-job-org', head, where || org.replace(/\s*·\s*\d{4}/, ''));
    if (when) h('div', 'mc-job-when', head, when);
    const ul = h('ul', 'mc-list', row);
    for (const t of bullets(item)) h('li', null, ul, t);
  }
}

// ---- projects --------------------------------------------------------------------------------------
// flat cut-paper plates, one per card, in the cover's colours (fixed, like printed art, in both themes)
const O = 'var(--orange)', G = 'var(--green)', K = 'var(--black)', C = 'var(--cream)';
const PLATES = [
  `<rect width="400" height="160" fill="${O}"/><rect x="150" y="0" width="120" height="38" fill="${K}"/><polygon points="118,40 302,35 302,45 118,50" fill="${K}"/><polygon points="104,62 148,58 144,132 100,128" fill="${G}"/><polygon points="${tornPoly(160, 56, 116, 104, 5, 7)}" fill="${G}"/><rect x="180" y="80" width="52" height="22" fill="${C}"/><rect x="200" y="83" width="16" height="16" fill="${K}"/>`,
  `<rect width="400" height="160" fill="${G}"/><polygon points="${tornPoly(56, 22, 200, 116, 17, 6)}" fill="${C}"/><rect x="90" y="52" width="110" height="10" fill="${K}"/><rect x="90" y="72" width="80" height="10" fill="${K}"/><rect x="282" y="0" width="56" height="160" fill="${O}"/><rect x="282" y="112" width="118" height="12" fill="${K}"/>`,
  `<rect width="400" height="160" fill="${C}"/><polygon points="52,140 116,20 236,20 172,140" fill="${O}"/><rect x="214" y="52" width="116" height="88" fill="${G}"/><rect x="0" y="148" width="400" height="12" fill="${K}"/><rect x="340" y="20" width="24" height="24" fill="${K}"/>`,
  `<rect width="400" height="160" fill="${K}"/><polygon points="236,0 400,0 400,160 284,160" fill="${O}"/><rect x="56" y="48" width="112" height="64" fill="${C}"/><polygon points="190,38 222,34 216,132 184,128" fill="${G}"/><rect x="76" y="70" width="40" height="20" fill="${K}"/>`,
  `<rect width="400" height="160" fill="${O}"/><polygon points="64,22 196,12 206,160 72,160" fill="${G}"/><rect x="236" y="38" width="112" height="16" fill="${C}"/><rect x="236" y="66" width="72" height="16" fill="${C}"/><rect x="236" y="100" width="126" height="44" fill="${K}"/>`,
  `<rect width="400" height="160" fill="${C}"/><rect x="104" y="26" width="116" height="100" fill="${G}"/><rect x="176" y="48" width="116" height="100" fill="${O}" style="mix-blend-mode:multiply"/><rect x="0" y="0" width="400" height="10" fill="${K}"/><polygon points="40,150 70,40 82,40 52,150" fill="${K}"/>`,
];

function projects() {
  const b = byId.projects;
  const s = sectionShell('projects', b.title, b.motd.body);
  const grid = h('div', 'mc-projects', s);
  b.items.forEach((item, i) => {
    const card = item.href ? link(grid, 'mc-proj mc-proj--link', item.href) : h('article', 'mc-proj', grid);
    svg(card, 'mc-proj-plate', '0 0 400 160', PLATES[i % PLATES.length]);
    const body = h('div', 'mc-proj-body', card);
    const top = h('div', 'mc-proj-top', body);
    h('span', 'mc-proj-num', top, `P/${pad2(i + 1)}`);
    if (item.href) h('span', 'mc-proj-go', top, 'Open ↗');
    h('h3', 'mc-proj-title', body, item.meta?.title ?? labelOf(item));
    // "Name: Tool, Tool" first lines carry the stack
    const first = item.details?.[0] ?? '';
    const stack = !first.startsWith('• ') && first.includes(': ') ? first.split(': ')[1].split(/,\s*/) : [];
    if (stack.length) {
      const tags = h('div', 'mc-tags', body);
      for (const t of stack) h('span', 'mc-tag', tags, t);
    }
    // the summary often opens with the stack ("Swift and WidgetKit. ..."): skip that sentence when tags show it
    let summary = item.meta?.body ?? '';
    const lead = summary.match(/^[^.]*\.\s*/)?.[0] ?? '';
    if (stack.length && lead.includes(stack[0])) summary = summary.slice(lead.length);
    if (summary) h('p', 'mc-proj-summary', body, summary);
    const pts = bullets(item);
    if (pts.length) {
      const ul = h('ul', 'mc-list mc-list--small', body);
      for (const t of pts) h('li', null, ul, t);
    }
  });
  if (b.tray) {
    const more = h('div', 'mc-more', s);
    link(more, 'mc-btn', b.tray.href, `${b.tray.label} ↗`);
  }
}

// ---- activity (GitHub) -----------------------------------------------------------------------------
const DAY = 86400000;
const CACHE_HOURS = 6;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

async function getJSON(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
}

async function githubData(user) {
  const key = `gh-activity:${user}`;
  try {
    const hit = JSON.parse(localStorage.getItem(key));
    if (hit && Date.now() - hit.t < CACHE_HOURS * 3600e3) return hit.data;
  } catch { /* no cache */ }
  const [cal, profile, repos] = await Promise.all([
    getJSON(`https://github-contributions-api.jogruber.de/v4/${user}?y=last`),
    getJSON(`https://api.github.com/users/${user}`).catch(() => null),
    getJSON(`https://api.github.com/users/${user}/repos?per_page=100&sort=pushed`).catch(() => []),
  ]);
  // language bytes across the most recently pushed original repos
  const own = repos.filter((r) => !r.fork).slice(0, 6);
  const langs = {};
  await Promise.all(own.map((r) => getJSON(r.languages_url).then((l) => {
    for (const [k, v] of Object.entries(l)) langs[k] = (langs[k] ?? 0) + v;
  }).catch(() => {})));
  const data = {
    days: cal.contributions.map((d) => [d.date, d.count, d.level]),
    total: cal.total?.lastYear ?? cal.contributions.reduce((a, d) => a + d.count, 0),
    repos: profile?.public_repos ?? own.length,
    langs,
  };
  try { localStorage.setItem(key, JSON.stringify({ t: Date.now(), data })); } catch { /* storage full or blocked */ }
  return data;
}

function emptyYear() {
  const end = new Date(); end.setUTCHours(0, 0, 0, 0);
  const start = new Date(end - 52 * 7 * DAY);
  start.setUTCDate(start.getUTCDate() - start.getUTCDay());   // back to a Sunday
  const days = [];
  for (let t = +start; t <= +end; t += DAY) days.push([new Date(t).toISOString().slice(0, 10), 0, 0]);
  return days;
}

function heatmap(parent, days) {
  parent.replaceChildren();
  const first = new Date(`${days[0][0]}T00:00:00Z`);
  const offset = first.getUTCDay();
  const weeks = Math.ceil((offset + days.length) / 7);
  parent.style.setProperty('--weeks', weeks);

  const months = h('div', 'mc-heat-months', parent);
  let lastMonth = -1;
  for (let w = 0; w < weeks; w++) {
    const d = new Date(+first + (w * 7 - offset) * DAY);
    const m = d.getUTCMonth();
    const label = h('span', null, months, m !== lastMonth && w < weeks - 2 ? MONTHS[m] : '');
    label.style.gridColumn = w + 1;
    lastMonth = m;
  }
  const wd = h('div', 'mc-heat-days', parent);
  ['', 'Mon', '', 'Wed', '', 'Fri', ''].forEach((t) => h('span', null, wd, t));

  const grid = h('div', 'mc-heat-grid', parent);
  grid.setAttribute('role', 'img');
  for (let i = 0; i < offset; i++) h('span', 'mc-cell mc-cell--pad', grid);
  for (const [date, count, level] of days) {
    const c = h('span', `mc-cell l${level}`, grid);
    const when = new Date(`${date}T00:00:00Z`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
    c.title = `${count || 'No'} contribution${count === 1 ? '' : 's'} on ${when}`;
  }
  grid.setAttribute('aria-label', `Contribution calendar, ${days.reduce((a, d) => a + d[1], 0)} contributions over the past year`);

  const legend = h('div', 'mc-heat-legend', parent);
  h('span', null, legend, 'Less');
  for (let l = 0; l <= 4; l++) h('span', `mc-cell l${l}`, legend);
  h('span', null, legend, 'More');
}

function activity() {
  if (!githubUser) return;
  const s = sectionShell('activity', 'Activity', 'Development activity over the past year, pulled live from GitHub.');

  const panel = h('div', 'mc-gh-panel', s);
  const heatScroll = h('div', 'mc-heat-scroll', panel);   // on phones only the calendar scrolls sideways
  const heat = h('div', 'mc-heat', heatScroll);
  heatmap(heat, emptyYear());
  const langs = h('div', 'mc-langs', panel);
  const foot = h('div', 'mc-gh-foot', panel);
  const status = h('span', 'mc-gh-status', foot, 'Loading from GitHub…');
  link(foot, 'mc-gh-link', `https://github.com/${githubUser}`, `github.com/${githubUser} ↗`);

  githubData(githubUser).then((d) => {
    heatmap(heat, d.days);
    heatScroll.scrollLeft = heatScroll.scrollWidth;   // start at the latest weeks

    const entries = Object.entries(d.langs).sort((a, b) => b[1] - a[1]);
    const sum = entries.reduce((a, [, v]) => a + v, 0);
    if (sum) {
      h('div', 'mc-langs-title', langs, 'Languages by code volume');
      const bar = h('div', 'mc-langs-bar', langs);
      const key = h('div', 'mc-langs-key', langs);
      entries.slice(0, 6).forEach(([name, v], i) => {
        const pct = (v / sum) * 100;
        const seg = h('span', `mc-seg s${i}`, bar);
        seg.style.flexGrow = pct;
        seg.title = `${name} ${pct.toFixed(1)}%`;
        const k = h('span', 'mc-key', key);
        h('span', `mc-swatch s${i}`, k);
        k.append(`${name} `);
        h('span', 'mc-key-pct', k, `${pct.toFixed(1)}%`);
      });
    }
    status.textContent = `Updated ${new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}`;
  }).catch(() => {
    status.textContent = 'GitHub couldn’t be reached just now.';
  });
}

// ---- skills ----------------------------------------------------------------------------------------
function skills() {
  const b = byId.skills;
  const s = sectionShell('skills', b.title, b.motd.body);
  const table = h('div', 'mc-skills', s);
  for (const item of b.items) {
    const row = h('div', 'mc-skill', table);
    h('h3', 'mc-skill-name', row, item.meta?.title ?? labelOf(item));
    const tags = h('div', 'mc-tags', row);
    for (const t of (item.meta?.body ?? '').split(/[,;]\s*/).filter(Boolean)) h('span', 'mc-tag', tags, t);
  }
}

// ---- contact ---------------------------------------------------------------------------------------
function contact() {
  const b = byId.contact;
  const s = sectionShell('contact', b.title, null);
  const block = h('div', 'mc-contact', s);
  svg(block, 'mc-contact-art', '0 0 300 300',
    `<rect x="84" y="20" width="132" height="72" fill="var(--black)"/><polygon points="44,96 256,88 256,102 44,110" fill="var(--black)"/><polygon points="34,136 74,132 70,232 30,228" fill="var(--green)"/><polygon points="${tornPoly(92, 124, 126, 176, 3, 8)}" fill="var(--green)"/><rect x="112" y="160" width="62" height="28" fill="var(--cream)"/><rect x="136" y="164" width="20" height="20" fill="var(--black)"/>`);
  const text = h('div', 'mc-contact-text', block);
  h('p', 'mc-contact-kicker', text, b.motd.title);
  const email = contacts.find((c) => c.href?.startsWith('mailto:'));
  if (email) link(text, 'mc-contact-email', email.href, email.meta.body);
  h('p', 'mc-contact-note', text, b.motd.body);
  const list = h('div', 'mc-contact-links', s);
  for (const c of contacts.filter((c) => c !== email)) {
    const a = link(list, 'mc-contact-link', c.href);
    h('span', 'mc-contact-name', a, labelOf(c));
    h('span', 'mc-contact-url', a, c.meta?.body ?? '');
    h('span', 'mc-contact-arrow', a, '↗');
  }
}

// ---- build -----------------------------------------------------------------------------------------
hero();
about();
experience();
projects();
activity();
skills();
contact();

const foot = h('footer', 'mc-foot', main);
h('span', null, foot, `© ${new Date().getFullYear()} ${owner.name}`);
h('span', null, foot, 'Set in Archivo & IBM Plex Mono');
h('span', null, foot, 'Xbox and the Xbox 360 dashboard artwork belong to Microsoft; the dashboard view is a fan tribute.');

paintTheme();

// ---- navigation: highlight the section in view; honour #/section links from the dashboard view ------
const sectionEls = SECTIONS.map(([id]) => document.getElementById(id));
const seen = new Map();
const io = new IntersectionObserver((list) => {
  for (const e of list) seen.set(e.target, e.intersectionRatio);
  let best = -1, bestR = 0;
  sectionEls.forEach((el, i) => { const r = seen.get(el) ?? 0; if (r > bestR) { bestR = r; best = i; } });
  navLinks.forEach((a, i) => a.classList.toggle('is-active', i === best));
}, { threshold: [0, .15, .3, .5, .7, 1], rootMargin: '-80px 0px -35% 0px' });
sectionEls.forEach((el) => io.observe(el));

const legacy = location.hash.match(/^#\/([\w-]+)/);
if (legacy) {
  history.replaceState(null, '', `#${legacy[1]}`);
  requestAnimationFrame(() => document.getElementById(legacy[1])?.scrollIntoView());
}

Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode().catch(() => {}))])
  .then(() => { window.__dashReady = true; });
