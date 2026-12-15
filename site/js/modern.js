// Modern view: the portfolio as one scrolling page. The hero is a band of VHS sky (a looping cloud video run
// through ntsc-rs, see tools/sky; browsers that can't or shouldn't play it get a still frame of the same tape)
// with a cut-out portrait standing on the white page below. Headings are Inter Black, text Inter Light.
// Content comes from data.js, shared with the dashboard view, which is reached by a small button at the very
// bottom of the page.
import { owner, brand, blades, repos } from './data.js';

const byId = Object.fromEntries(blades.map((b) => [b.id, b]));
const contacts = byId.contact?.items ?? [];
const email = contacts.find((c) => c.href?.startsWith('mailto:'));
const githubUser = (() => {
  const gh = contacts.find((i) => /github\.com/.test(i.href ?? ''));
  return gh ? new URL(gh.href).pathname.split('/').filter(Boolean)[0] : null;
})();
const DOTS = ['blue', 'green', 'yellow', 'red'];   // the four tape-label dots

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
function dots(parent, cls) {
  const d = h('span', `sk-dots ${cls ?? ''}`, parent);
  d.setAttribute('aria-hidden', 'true');
  for (const c of DOTS) h('span', `sk-dot is-${c}`, d);
  return d;
}
const labelOf = (item) => [].concat(item.label).join(' ');
const bullets = (item) => (item.details ?? []).filter((l) => l.startsWith('• ')).map((l) => l.slice(2));
function list(parent, items, cls = 'sk-list') {
  if (!items.length) return null;
  const ul = h('ul', cls, parent);
  for (const t of items) h('li', null, ul, t);
  return ul;
}

// switching to the dashboard view: remembered, and carried in the URL
function goClassic() {
  try { localStorage.setItem('view', 'classic'); } catch { /* the URL below still carries it */ }
  const url = new URL(location.href);
  url.searchParams.set('view', 'classic');
  url.hash = '';
  location.replace(url);
}

// simple monochrome marks for the follow links (currentColor)
const ICONS = {
  linkedin: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45z"/></svg>',
  github: '<svg viewBox="0 0 16 16"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>',
  artstation: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M0 17.72l2.03 3.5a2.42 2.42 0 0 0 2.16 1.34h13.46l-2.8-4.84H0zm24 .03c0-.49-.14-.94-.39-1.32L15.73 2.73a2.42 2.42 0 0 0-2.14-1.29H9.42l12.18 21.1 1.92-3.32c.38-.64.48-.92.48-1.47zm-11.13-3.46L7.43 4.86l-5.45 9.43h10.89z"/></svg>',
  email: '<svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M3 5.5h18v13H3z"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="m3.5 6 8.5 7 8.5-7"/></svg>',
};
const followLinks = contacts.map((c) => ({ id: c.id, name: labelOf(c), href: c.href })).filter((c) => ICONS[c.id]);

// ---- the sky ---------------------------------------------------------------------------------------
// A still frame is the backdrop's own background, so it shows whenever the video doesn't: no video support,
// autoplay refused, reduced motion, or still loading.
function sky(parent) {
  const el = h('div', 'sk-sky', parent);
  el.setAttribute('aria-hidden', 'true');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const v = document.createElement('video');
  if (!v.canPlayType || !v.canPlayType('video/mp4; codecs="avc1.4D401E"') && !v.canPlayType('video/mp4')) return;
  Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'auto', poster: 'assets/sky/sky.jpg' });
  v.defaultMuted = true;
  v.setAttribute('muted', '');
  v.setAttribute('playsinline', '');
  v.src = 'assets/sky/sky.mp4';
  v.addEventListener('playing', () => el.classList.add('is-playing'));
  el.prepend(v);
  let onScreen = true;
  const sync = () => {
    if (still.matches || document.hidden || !onScreen) v.pause();
    else v.play().catch(() => { /* autoplay refused: the still stays */ });
  };
  still.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  // no decoding while the hero is scrolled away
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync(); }).observe(parent);
  sync();
}

// ---- page frame ------------------------------------------------------------------------------------
const SECTIONS = [
  ['about', 'About'], ['experience', 'Experience'], ['projects', 'Projects'],
  ['code', 'GitHub'], ['skills', 'Skills'], ['contact', 'Contact'],
].filter(([id]) => id === 'code' ? githubUser : byId[id]);

const app = h('div', 'sk', document.body);

const nav = h('nav', 'sk-nav', app);
nav.setAttribute('aria-label', 'Sections');
const logo = link(nav, 'sk-logo', '#top');
dots(logo);
h('span', 'sk-logo-name', logo, brand.title);
const navList = h('div', 'sk-nav-links', nav);
const navLinks = SECTIONS.map(([id, name]) => link(navList, 'sk-nav-link', `#${id}`, name));

const heroEl = h('header', 'sk-hero', app);
heroEl.id = 'top';
const main = h('main', 'sk-main', app);

function section(id, title, note) {
  const s = h('section', `sk-sec sk-sec--${id}`, main);
  s.id = id;
  s.setAttribute('aria-labelledby', `${id}-title`);
  const head = h('header', 'sk-sec-head', s);
  const t = h('h2', 'sk-title', head, title);
  t.id = `${id}-title`;
  if (note) h('p', 'sk-sec-note', head, note);
  return s;
}

// ---- hero ------------------------------------------------------------------------------------------
function hero() {
  sky(heroEl);
  const inner = h('div', 'sk-hero-inner', heroEl);
  const text = h('div', 'sk-hero-text', inner);
  const first = owner.name.split(' ')[0];
  const title = h('h1', 'sk-hero-title', text, "Hi, I'm");
  title.append(document.createElement('br'), `${first}.`);
  h('p', 'sk-hero-sub', text, owner.intro ?? byId.about?.motd.body);
  if (owner.seeking) {
    const pill = h('p', 'sk-status', text);
    h('span', 'sk-status-dot', pill).setAttribute('aria-hidden', 'true');
    pill.append(owner.seeking);
  }
  const ctas = h('div', 'sk-hero-ctas', text);
  link(ctas, 'sk-btn sk-btn--solid', '#projects', 'See my work');
  if (owner.resume) {
    const r = link(ctas, 'sk-btn', owner.resume, 'Résumé');
    r.target = '_blank';
    h('span', 'sk-wide-only', r, ' (PDF)');
  }
  if (email) link(ctas, 'sk-btn', email.href, 'Say hello');

  // the cut-out portrait, a little right of centre; the white page cuts it at the chest
  const fig = h('figure', 'sk-hero-photo', inner);
  const pic = h('img', null, fig);
  pic.src = 'assets/images/portfolio/portrait.webp';
  pic.alt = owner.name;
  pic.width = 960;
  pic.height = 1206;
  pic.fetchPriority = 'high';

  // the right-hand column: work, the dashboard mode, and where to follow
  const side = h('aside', 'sk-hero-side', inner);
  side.setAttribute('aria-label', 'Highlights');
  const work = h('div', 'sk-side-block', side);
  h('h2', 'sk-side-title', work, 'My work');
  h('p', 'sk-side-text', work, 'Internal tools at Bosch, legacy-software revivals, and an Xbox 360 dashboard rebuilt from the console’s own files.');
  link(work, 'sk-side-link', '#projects', 'Browse projects →');
  const mode = h('div', 'sk-side-block', side);
  h('h2', 'sk-side-title', mode, 'This site has a secret');
  h('p', 'sk-side-text', mode, 'It switches into a working Xbox 360 dashboard.');
  const tryIt = h('button', 'sk-side-link', mode, 'Try the Xbox 360 mode →');
  tryIt.type = 'button';
  tryIt.addEventListener('click', goClassic);
  if (followLinks.length) {
    const follow = h('div', 'sk-side-block', side);
    h('h2', 'sk-side-title', follow, 'Follow me');
    const row = h('div', 'sk-follow', follow);
    for (const f of followLinks) {
      const a = link(row, 'sk-follow-link', f.href);
      a.setAttribute('aria-label', f.name);
      a.title = f.name;
      a.insertAdjacentHTML('beforeend', ICONS[f.id]);
    }
  }
}

// ---- about -----------------------------------------------------------------------------------------
function entries(parent, item) {
  // plain lines are "Place: what"; '• ' lines are bullets under them
  let ul = null;
  for (const line of item.details ?? []) {
    if (line.startsWith('• ')) { ul ??= h('ul', 'sk-list', parent); h('li', null, ul, line.slice(2)); continue; }
    ul = null;
    const p = h('p', 'sk-entry', parent);
    const cut = line.indexOf(': ');
    if (cut > 0) { h('strong', null, p, line.slice(0, cut)); p.append(line.slice(cut + 2)); } else p.textContent = line;
  }
}

function about() {
  const b = byId.about;
  const s = section('about', b.title);
  const grid = h('div', 'sk-about', s);
  const me = b.items.find((i) => i.id === 'me') ?? b.items[0];
  const story = h('div', 'sk-panel sk-story', grid);
  (me.story ?? me.details ?? [me.meta.body]).forEach((line, i) => h('p', i === 0 ? 'sk-lead' : null, story, line));

  const stats = h('div', 'sk-stats', grid);
  owner.stats.forEach(([short, value, label = short], i) => {
    const st = h('div', 'sk-panel sk-stat', stats);
    h('span', `sk-dot is-${DOTS[i % DOTS.length]}`, st).setAttribute('aria-hidden', 'true');
    h('span', 'sk-stat-value', st, String(value));
    h('span', 'sk-stat-label', st, label);
  });

  const cards = h('div', 'sk-cards sk-cards--two', s);
  for (const item of b.items.filter((i) => i !== me)) {
    const c = h('article', 'sk-panel sk-card', cards);
    h('div', 'sk-kicker', c, labelOf(item));
    h('h3', 'sk-card-title', c, item.meta.title);
    entries(c, item);
  }
}

// ---- experience ------------------------------------------------------------------------------------
function experience() {
  const b = byId.experience;
  const s = section('experience', b.title, b.motd.body);
  const jobs = h('div', 'sk-jobs', s);
  b.items.forEach((item, i) => {
    const [org = '', role = labelOf(item)] = [].concat(item.label);
    const [where = '', what = ''] = (item.details?.[0] ?? '').split(': ');
    const when = what.split(', ').slice(1).join(', ');
    const row = h('article', 'sk-panel sk-job', jobs);
    const head = h('div', 'sk-job-head', row);
    h('span', `sk-dot is-${DOTS[i % DOTS.length]}`, head).setAttribute('aria-hidden', 'true');
    const titles = h('div', null, head);
    h('h3', 'sk-card-title', titles, item.meta?.title ?? role);
    h('div', 'sk-job-org', titles, where || org);
    if (when) h('div', 'sk-job-when', head, when);
    list(row, bullets(item));
  });
}

// ---- projects --------------------------------------------------------------------------------------
function projects() {
  const b = byId.projects;
  const s = section('projects', b.title, b.motd.body);
  const grid = h('div', 'sk-cards sk-cards--projects', s);
  b.items.forEach((item, i) => {
    const plain = !item.href || item.code || item.demo;   // cards with their own buttons aren't one big link
    const card = plain ? h('article', 'sk-panel sk-card', grid) : link(grid, 'sk-panel sk-card sk-card--link', item.href);
    if (item.featured) card.classList.add('sk-card--featured');
    if (item.shot) {
      const img = h('img', 'sk-card-shot', card);
      img.src = item.shot.src;
      img.alt = item.shot.alt;
      img.width = item.shot.w;
      img.height = item.shot.h;
      img.loading = 'lazy';
    }
    const top = h('div', 'sk-card-top', card);
    h('span', `sk-dot is-${DOTS[i % DOTS.length]}`, top).setAttribute('aria-hidden', 'true');
    h('span', 'sk-kicker', top, String(i + 1).padStart(2, '0'));
    if (!plain) h('span', 'sk-card-go', top, '↗');
    h('h3', 'sk-card-title', card, item.meta?.title ?? labelOf(item));
    // tags: given outright, or from a "Name: Tool, Tool" first line
    const first = item.details?.[0] ?? '';
    const stack = item.tags ?? (!first.startsWith('• ') && first.includes(': ') ? first.split(': ')[1].split(/,\s*/) : []);
    if (stack.length) {
      const tags = h('div', 'sk-tags', card);
      for (const t of stack) h('span', 'sk-tag', tags, t);
    }
    // the summary often opens with the stack ("Swift and WidgetKit. ..."): skip that sentence when tags show it
    let summary = item.meta?.body ?? '';
    const lead = summary.match(/^[^.]*\.\s*/)?.[0] ?? '';
    if (stack.length && !item.tags && lead.includes(stack[0])) summary = summary.slice(lead.length);
    if (summary) h('p', 'sk-card-text', card, summary);
    list(card, bullets(item), 'sk-list sk-list--small');
    if (item.demo || item.code) {
      const acts = h('div', 'sk-card-actions', card);
      if (item.demo === 'classic') {
        const bt = h('button', 'sk-btn sk-btn--solid sk-btn--small', acts, 'Try it live');
        bt.type = 'button';
        bt.addEventListener('click', goClassic);
      } else if (item.demo) link(acts, 'sk-btn sk-btn--solid sk-btn--small', item.demo, 'Live demo ↗');
      if (item.code) link(acts, 'sk-btn sk-btn--small', item.code, 'Code ↗');
    }
  });
  if (b.tray) {
    const more = h('div', 'sk-more', s);
    link(more, 'sk-btn', b.tray.href, `${b.tray.label} ↗`);
  }
}

// ---- GitHub: pinned repos and the language mix ----------------------------------------------------
const CACHE_HOURS = 6;

async function getJSON(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
}

async function githubData(user) {
  const key = `gh-repos:${user}`;
  try {
    const hit = JSON.parse(localStorage.getItem(key));
    if (hit && Date.now() - hit.t < CACHE_HOURS * 3600e3) return hit.data;
  } catch { /* no cache */ }
  const list = await getJSON(`https://api.github.com/users/${user}/repos?per_page=100&sort=pushed`);
  const own = list.filter((r) => !r.fork);
  // language bytes across the most recently pushed original repos
  const langs = {};
  await Promise.all(own.slice(0, 6).map((r) => getJSON(r.languages_url).then((l) => {
    for (const [k, v] of Object.entries(l)) langs[k] = (langs[k] ?? 0) + v;
  }).catch(() => {})));
  const pushed = Object.fromEntries(own.map((r) => [r.name, r.pushed_at]));
  const data = { langs, pushed };
  try { localStorage.setItem(key, JSON.stringify({ t: Date.now(), data })); } catch { /* storage full or blocked */ }
  return data;
}

function code() {
  if (!githubUser) return;
  const s = section('code', 'On GitHub', 'Code you can read: this site and my iOS port.');
  const grid = h('div', 'sk-repos', s);
  const dates = {};
  repos.forEach((r, i) => {
    const a = link(grid, 'sk-panel sk-repo', `https://github.com/${githubUser}/${r.name}`);
    const top = h('div', 'sk-repo-top', a);
    top.insertAdjacentHTML('beforeend', ICONS.github);
    h('span', 'sk-repo-name', top, r.name);
    h('span', 'sk-card-go', top, '↗');
    h('p', 'sk-repo-text', a, r.description);
    const meta = h('div', 'sk-repo-meta', a);
    const lang = h('span', 'sk-key', meta);
    h('span', `sk-swatch c${i % 4}`, lang);
    lang.append(r.language);
    dates[r.name] = h('span', 'sk-repo-date', meta);
  });
  const panel = h('div', 'sk-panel sk-gh', s);
  const langs = h('div', 'sk-langs', panel);
  const foot = h('div', 'sk-gh-foot', panel);
  const status = h('span', null, foot, 'Loading from GitHub…');
  link(foot, 'sk-gh-link', `https://github.com/${githubUser}`, `github.com/${githubUser} ↗`);

  githubData(githubUser).then((d) => {
    for (const [name, el] of Object.entries(dates)) {
      if (d.pushed[name]) el.textContent = `Updated ${new Date(d.pushed[name]).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}`;
    }
    const entries = Object.entries(d.langs).sort((a, b) => b[1] - a[1]);
    const sum = entries.reduce((a, [, v]) => a + v, 0);
    if (sum) {
      h('div', 'sk-kicker', langs, 'Languages by code volume');
      const bar = h('div', 'sk-langs-bar', langs);
      const key = h('div', 'sk-langs-key', langs);
      entries.slice(0, 6).forEach(([name, v], i) => {
        const pct = (v / sum) * 100;
        const seg = h('span', `sk-seg c${i}`, bar);
        seg.style.flexGrow = pct;
        seg.title = `${name} ${pct.toFixed(1)}%`;
        const k = h('span', 'sk-key', key);
        h('span', `sk-swatch c${i}`, k);
        k.append(`${name} `);
        h('span', 'sk-key-pct', k, `${pct.toFixed(1)}%`);
      });
    }
    status.textContent = 'Across my public repositories, pulled live from GitHub';
  }).catch(() => {
    status.textContent = 'GitHub couldn’t be reached just now.';
  });
}

// ---- skills ----------------------------------------------------------------------------------------
function skills() {
  const b = byId.skills;
  const s = section('skills', b.title, b.motd.body);
  const panel = h('div', 'sk-panel sk-skills', s);
  b.items.forEach((item, i) => {
    const row = h('div', 'sk-skill', panel);
    const name = h('h3', 'sk-skill-name', row);
    h('span', `sk-dot is-${DOTS[i % DOTS.length]}`, name).setAttribute('aria-hidden', 'true');
    name.append(item.meta?.title ?? labelOf(item));
    const tags = h('div', 'sk-tags', row);
    for (const t of (item.meta?.body ?? '').split(/[,;]\s*/).filter(Boolean)) h('span', 'sk-tag', tags, t);
  });
}

// ---- contact ---------------------------------------------------------------------------------------
function contact() {
  const b = byId.contact;
  const s = section('contact', b.motd.title, b.motd.body);
  if (email) link(s, 'sk-email', email.href, email.meta.body);
  if (owner.resume) {
    const r = h('p', 'sk-resume', s);
    link(r, 'sk-btn', owner.resume, 'Download my résumé (PDF)').target = '_blank';
  }
  const row = h('div', 'sk-contact-links', s);
  contacts.filter((c) => c !== email).forEach((c, i) => {
    const a = link(row, 'sk-panel sk-contact', c.href);
    h('span', `sk-dot is-${DOTS[(i + 1) % DOTS.length]}`, a).setAttribute('aria-hidden', 'true');
    const t = h('span', 'sk-contact-text', a);
    h('span', 'sk-contact-name', t, labelOf(c));
    h('span', 'sk-contact-url', t, c.meta?.body ?? '');
    h('span', 'sk-card-go', a, '↗');
  });
}

// ---- footer, with the way into the dashboard view --------------------------------------------------
function footer() {
  const foot = h('footer', 'sk-foot', main);
  dots(foot, 'sk-dots--small');
  h('span', null, foot, `© ${new Date().getFullYear()} ${owner.name}`);
  h('span', 'sk-foot-note', foot, 'Sky recorded through ntsc-rs. Set in Inter.');
  const secret = h('button', 'sk-secret', foot);
  secret.type = 'button';
  secret.title = 'Xbox 360 dashboard';
  secret.setAttribute('aria-label', 'Switch to the Xbox 360 dashboard view');
  // a gamepad in ink, its face buttons in the four dot colours
  secret.insertAdjacentHTML('beforeend', `<svg class="sk-secret-icon" viewBox="0 0 32 24" aria-hidden="true">
    <path d="M9 3h14c4 0 6.5 3 7.4 7.5l1.3 7c.6 3.2-1.6 5.5-4.2 5.5-1.9 0-3-1.1-4-2.6L21.8 18H10.2l-1.7 2.4C7.5 21.9 6.4 23 4.5 23 1.9 23-.3 20.7.3 17.5l1.3-7C2.5 6 5 3 9 3z" fill="var(--ink)"/>
    <path d="M8 8.5v6M5 11.5h6" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
    <circle cx="24" cy="8.6" r="1.5" fill="var(--yellow)"/><circle cx="21.2" cy="11.4" r="1.5" fill="var(--blue)"/>
    <circle cx="26.8" cy="11.4" r="1.5" fill="var(--red)"/><circle cx="24" cy="14.2" r="1.5" fill="var(--green)"/>
  </svg>`);
  h('span', 'sk-secret-label', secret, 'dashboard');
  secret.addEventListener('click', goClassic);
}

// ---- build -----------------------------------------------------------------------------------------
hero();
about();
experience();
projects();
code();
skills();
contact();
footer();

// navigation: highlight the section in view; honour #/section links from the dashboard view
const sectionEls = SECTIONS.map(([id]) => document.getElementById(id));
const seen = new Map();
const io = new IntersectionObserver((list) => {
  for (const e of list) seen.set(e.target, e.intersectionRatio);
  let best = -1, bestR = 0;
  sectionEls.forEach((el, i) => { const r = seen.get(el) ?? 0; if (r > bestR) { bestR = r; best = i; } });
  navLinks.forEach((a, i) => a.classList.toggle('is-active', i === best));
}, { threshold: [0, .15, .3, .5, .7, 1], rootMargin: '-80px 0px -35% 0px' });
sectionEls.forEach((el) => io.observe(el));
// the nav sits clear on the sky at the very top and turns solid as soon as the page moves
const solid = () => nav.classList.toggle('is-solid', scrollY > 24);
addEventListener('scroll', solid, { passive: true });
solid();

const legacy = location.hash.match(/^#\/([\w-]+)/);
if (legacy) {
  history.replaceState(null, '', `#${legacy[1]}`);
  requestAnimationFrame(() => document.getElementById(legacy[1])?.scrollIntoView());
}

Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode().catch(() => {}))])
  .then(() => { window.__dashReady = true; });
