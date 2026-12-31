import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';
// eslint-disable-next-line import/no-cycle
import { fragmentPath } from '../../scripts/scripts.js';

const isDesktop = window.matchMedia('(min-width: 1001px)');

/**
 * Normalizes a link or location path for "current page" comparison.
 * @param {string} href link or path
 * @returns {string} path without trailing slash, .html or /index
 */
function normalizePath(href) {
  try {
    const { pathname } = new URL(href, window.location);
    return pathname.replace(/\.html$/, '').replace(/\/index$/, '/').replace(/(.)\/$/, '$1')
      .replace(/^\/content(?=\/|$)/, '') || '/';
  } catch {
    return href;
  }
}

function toggleMenu(nav, button, force) {
  const open = force !== undefined ? force : !nav.classList.contains('open');
  nav.classList.toggle('open', open);
  button.setAttribute('aria-expanded', String(open));
  button.textContent = open ? 'Close' : 'Menu';
}

/**
 * Builds the brand link (logo, company name, tagline) from the brand section.
 * @param {Element} section brand section of the nav fragment
 */
function buildBrand(section) {
  const brand = document.createElement('a');
  brand.className = 'header-brand';
  brand.href = '/';
  const picture = section?.querySelector('picture');
  if (picture) brand.append(picture);
  const texts = [...(section?.querySelectorAll('p') || [])]
    .map((p) => p.textContent.trim()).filter(Boolean);
  const name = document.createElement('span');
  name.className = 'header-brand-name';
  const [nameText, tagline] = texts;
  name.textContent = nameText || 'A&M Electrical';
  if (tagline) {
    const small = document.createElement('small');
    small.textContent = tagline;
    name.append(small);
  }
  brand.append(name);
  brand.setAttribute('aria-label', `${name.firstChild.textContent} home`);
  return brand;
}

/**
 * loads and decorates the header: top bar, brand and main navigation
 * @param {Element} block The header block element
 */
export default async function decorate(block) {
  const navMeta = getMetadata('nav');
  const navPath = navMeta ? new URL(navMeta, window.location).pathname : fragmentPath('nav');
  const fragment = await loadFragment(navPath);
  if (!fragment) return;

  const sections = [...fragment.querySelectorAll(':scope > .section')];
  const [topSection, brandSection, linksSection] = sections;

  block.textContent = '';

  // top bar
  const topbar = document.createElement('div');
  topbar.className = 'header-topbar';
  const topInner = document.createElement('div');
  topInner.className = 'header-inner';
  topSection?.querySelectorAll('p').forEach((p) => {
    p.className = '';
    // plain text after the bold lead-in (e.g. "across Nassau and Suffolk") is dropped on
    // small screens so the top bar stays on one line
    const lead = p.querySelector(':scope > strong');
    if (lead && !p.querySelector('a')) {
      const rest = [...p.childNodes].filter((n) => n !== lead && n.textContent.trim());
      if (rest.length) {
        const more = document.createElement('span');
        more.className = 'header-topbar-more';
        more.append(' ', ...[...p.childNodes].filter((n) => n !== lead));
        p.replaceChildren(lead, more);
      }
    }
    topInner.append(p);
  });
  topbar.append(topInner);

  // brand + nav
  const bar = document.createElement('div');
  bar.className = 'header-bar';
  const inner = document.createElement('div');
  inner.className = 'header-inner';

  const nav = document.createElement('nav');
  nav.id = 'nav';
  nav.setAttribute('aria-label', 'Main');
  const current = normalizePath(window.location.pathname);
  linksSection?.querySelectorAll('a').forEach((a) => {
    const link = document.createElement('a');
    link.href = a.getAttribute('href');
    link.textContent = a.textContent.trim();
    if (normalizePath(link.href) === current) link.setAttribute('aria-current', 'page');
    nav.append(link);
  });

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'header-menu-btn';
  button.setAttribute('aria-controls', 'nav');
  button.setAttribute('aria-expanded', 'false');
  button.textContent = 'Menu';
  button.addEventListener('click', () => toggleMenu(nav, button));
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && nav.classList.contains('open')) {
      toggleMenu(nav, button, false);
      button.focus();
    }
  });
  isDesktop.addEventListener('change', () => toggleMenu(nav, button, false));

  inner.append(buildBrand(brandSection), button, nav);
  bar.append(inner);
  block.append(topbar, bar);

  // keep the brand bar pinned while the top bar scrolls away
  const header = block.closest('header');
  const setTopbarHeight = () => {
    header?.style.setProperty('--topbar-height', `${topbar.offsetHeight}px`);
  };
  setTopbarHeight();
  if (window.ResizeObserver) new ResizeObserver(setTopbarHeight).observe(topbar);

  // sticky call button on small screens, using the top bar phone number
  const tel = topbar.querySelector('a[href^="tel:"]');
  if (tel && !document.querySelector('.sticky-call')) {
    const call = document.createElement('a');
    call.className = 'button primary sticky-call';
    call.href = tel.getAttribute('href');
    const label = document.createElement('span');
    label.textContent = `Call ${tel.textContent.trim()}`;
    call.append(label);
    document.body.append(call);
  }
}
