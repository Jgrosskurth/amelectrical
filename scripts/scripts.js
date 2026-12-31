import {
  loadHeader,
  loadFooter,
  decorateIcons,
  decorateSections,
  decorateBlocks,
  decorateTemplateAndTheme,
  waitForFirstImage,
  loadSection,
  loadSections,
  loadCSS,
  buildBlock,
  readBlockConfig,
  toCamelCase,
  toClassName,
} from './aem.js';

if (window.trustedTypes && window.trustedTypes.createPolicy) {
  const innerTT = window.trustedTypes.createPolicy('tt-inner', {
    createHTML: (s) => s, // avoid stack overflow
  });

  window.trustedTypes.createPolicy('default', {
    createHTML: (input, type, sink) => {
      let processedInput = input;
      if (/srcdoc\s*=/i.test(processedInput)) {
        const doc = new DOMParser().parseFromString(innerTT.createHTML(processedInput), 'text/html');
        doc.querySelectorAll('iframe[srcdoc]').forEach((el) => el.removeAttribute('srcdoc'));
        processedInput = doc.body.innerHTML;
      }
      if (sink.includes('createContextualFragment') || sink.includes('Document write')) {
        const doc = new DOMParser().parseFromString(innerTT.createHTML(processedInput), 'text/html');
        doc.querySelectorAll('script').forEach((el) => el.remove());
        processedInput = doc.body.innerHTML;
      }
      return processedInput;
    },
    createScriptURL: (input) => input,
    createScript: (input) => input,
  });
}

/**
 * load fonts.css and set a session storage flag
 */
async function loadFonts() {
  await loadCSS(`${window.hlx.codeBasePath}/styles/fonts.css`);
  try {
    if (!window.location.hostname.includes('localhost')) sessionStorage.setItem('fonts-loaded', 'true');
  } catch (e) {
    // do nothing
  }
}

/**
 * Turns `/widgets/...` links into widget blocks.
 * @param {Element} main The container element
 */
function buildWidgetAutoBlocks(main) {
  const widgetLinks = [...main.querySelectorAll('a[href*="/widgets/"]')];
  widgetLinks.forEach((link) => {
    if (link.closest('.widget')) return;
    const newLink = link.cloneNode(true);
    const widgetBlock = buildBlock('widget', { elems: [newLink] });
    const p = link.closest('p');
    if (
      p
      && p.querySelectorAll('a').length === 1
      && p.querySelector('a') === link
      && p.textContent.trim() === link.textContent.trim()
    ) {
      p.replaceWith(widgetBlock);
    } else {
      link.replaceWith(widgetBlock);
    }
  });
}

/**
 * Builds all synthetic blocks in a container element.
 * @param {Element} main The container element
 */
function buildAutoBlocks(main) {
  try {
    // auto load `*/fragments/*` references
    const fragments = [...main.querySelectorAll('a[href*="/fragments/"]')].filter((f) => !f.closest('.fragment'));
    if (fragments.length > 0) {
      // eslint-disable-next-line import/no-cycle
      import('../blocks/fragment/fragment.js').then(({ loadFragment }) => {
        fragments.forEach(async (fragment) => {
          try {
            const { pathname } = new URL(fragment.href);
            const frag = await loadFragment(pathname);
            fragment.parentElement.replaceWith(...frag.children);
          } catch (error) {
            // eslint-disable-next-line no-console
            console.error('Fragment loading failed', error);
          }
        });
      });
    }
    buildWidgetAutoBlocks(main);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Auto Blocking failed', error);
  }
}

/**
 * Decorates formatted links to style them as buttons.
 * @param {HTMLElement} main The main container element
 */
function decorateButtons(main) {
  main.querySelectorAll('p a[href]').forEach((a) => {
    a.title = a.title || a.textContent;
    const p = a.closest('p');
    const text = a.textContent.trim();

    // quick structural checks
    if (a.querySelector('img') || p.textContent.trim() !== text) return;

    // skip URL display links
    try {
      if (new URL(a.href).href === new URL(text, window.location).href) return;
    } catch { /* continue */ }

    // require authored formatting for buttonization
    const strong = a.closest('strong');
    const em = a.closest('em');
    if (!strong && !em) return;

    p.className = 'button-wrapper';
    a.className = 'button';
    if (strong && em) { // high-impact call-to-action
      a.classList.add('accent');
      const outer = strong.contains(em) ? strong : em;
      outer.replaceWith(a);
    } else if (strong) {
      a.classList.add('primary');
      strong.replaceWith(a);
    } else {
      a.classList.add('secondary');
      em.replaceWith(a);
    }
  });
}

/**
 * Applies Section Metadata: "Style" values become section classes (dark, silver, cut,
 * split, narrow), other keys become data attributes. The metadata table is then removed.
 * @param {Element} main The container element
 */
function decorateSectionMetadata(main) {
  main.querySelectorAll(':scope > .section .section-metadata').forEach((meta) => {
    const section = meta.closest('.section');
    const config = readBlockConfig(meta);
    Object.entries(config).forEach(([key, value]) => {
      if (key === 'style') {
        String(value).split(',').map((s) => toClassName(s.trim())).filter(Boolean)
          .forEach((cls) => section.classList.add(cls));
      } else {
        section.dataset[toCamelCase(key)] = value;
      }
    });
    const wrapper = meta.parentElement;
    if (wrapper && wrapper !== section && wrapper.children.length === 1) wrapper.remove();
    else meta.remove();
  });
}

/**
 * Path of a site-wide fragment (nav, footer). In the local workspace preview, pages live
 * under /content, so fragments are read from there too.
 * @param {string} name fragment name
 * @returns {string} fragment path
 */
export function fragmentPath(name) {
  const base = window.location.pathname.startsWith('/content/') ? '/content' : '';
  return `${base}/${name}`;
}

/**
 * Wraps button labels so the slanted button shape can keep its text upright,
 * and groups consecutive buttons into a row.
 * @param {Element} main The container element
 */
function decorateButtonGroups(main) {
  main.querySelectorAll('a.button').forEach((a) => {
    if (a.querySelector(':scope > span')) return;
    const span = document.createElement('span');
    span.append(...a.childNodes);
    a.append(span);
  });
  main.querySelectorAll('p.button-wrapper').forEach((p) => {
    if (p.parentElement.classList.contains('button-group')) return;
    const group = document.createElement('div');
    group.className = 'button-group';
    p.before(group);
    let next = p;
    while (next && next.matches && next.matches('p.button-wrapper')) {
      const following = next.nextElementSibling;
      group.append(next);
      next = following;
    }
  });
}

const isPlainParagraph = (el) => el && el.tagName === 'P'
  && !el.classList.length && !el.querySelector('a, img, picture, .icon');

/**
 * Applies the design's text treatments, based on how authors format content:
 * - a short paragraph right before a heading or quote is an eyebrow
 * - the paragraph right after an h1/h2 is lead text (unless more paragraphs follow)
 * - a paragraph of stars is a rating
 * - a paragraph set entirely in italics is a fine-print note
 * - a paragraph holding only a phone link shows a big phone number
 * - a list whose items all start in bold is a set of credential badges
 * @param {Element} main The container element
 */
function decorateTypography(main) {
  main.querySelectorAll('p').forEach((p) => {
    const text = p.textContent.trim();
    if (/^[★☆]+$/.test(text)) {
      p.classList.add('stars');
      p.setAttribute('aria-label', `${(text.match(/★/g) || []).length} out of ${text.length} stars`);
      return;
    }
    const only = p.children.length === 1 ? p.firstElementChild : null;
    if (only && only.tagName === 'EM' && !only.querySelector('a') && only.textContent.trim() === text) {
      p.classList.add('sample');
      return;
    }
    if (only && only.tagName === 'A' && only.getAttribute('href')?.startsWith('tel:')
      && !only.classList.contains('button') && only.textContent.trim() === text) {
      p.classList.add('big-phone');
      return;
    }
    // trailing italic phrase inside running text, e.g. "info@example.com (placeholders)"
    p.querySelectorAll(':scope > em').forEach((em) => {
      if (!em.querySelector('a') && em.textContent.trim() !== text) em.classList.add('sample');
    });
  });

  main.querySelectorAll('p').forEach((p) => {
    const next = p.nextElementSibling;
    if (isPlainParagraph(p) && next && /^(H1|H2|BLOCKQUOTE)$/.test(next.tagName)
      && p.textContent.trim().length <= 60) {
      p.classList.add('eyebrow');
    }
  });

  main.querySelectorAll('h1, h2').forEach((h) => {
    const p = h.nextElementSibling;
    if (!isPlainParagraph(p)) return;
    if (isPlainParagraph(p.nextElementSibling)) return;
    p.classList.add('lead');
  });

  main.querySelectorAll('ul').forEach((ul) => {
    const items = [...ul.children];
    const startsBold = (li) => {
      const strong = li.firstElementChild;
      return strong?.tagName === 'STRONG'
        && li.textContent.trimStart().startsWith(strong.textContent.trim());
    };
    if (!items.length || !items.every(startsBold)) return;
    ul.classList.add('badges');
    items.forEach((li) => {
      const strong = li.firstElementChild;
      const note = li.textContent.trim().slice(strong.textContent.trim().length).trim();
      if (!note) return;
      const small = document.createElement('small');
      small.textContent = note;
      li.replaceChildren(strong, small);
    });
  });
}

/**
 * Decorates the main element.
 * @param {Element} main The main element
 */
// eslint-disable-next-line import/prefer-default-export
export function decorateMain(main) {
  decorateIcons(main);
  buildAutoBlocks(main);
  decorateSections(main);
  decorateSectionMetadata(main);
  decorateBlocks(main);
  decorateButtons(main);
  decorateButtonGroups(main);
  decorateTypography(main);
}

/**
 * Loads everything needed to get to LCP.
 * @param {Element} doc The container element
 */
async function loadEager(doc) {
  document.documentElement.lang = 'en';
  decorateTemplateAndTheme();
  const main = doc.querySelector('main');
  if (main) {
    decorateMain(main);
    document.body.classList.add('appear');
    await loadSection(main.querySelector('.section'), waitForFirstImage);
  }

  try {
    /* if desktop (proxy for fast connection) or fonts already loaded, load fonts.css */
    if (window.innerWidth >= 900 || sessionStorage.getItem('fonts-loaded')) {
      loadFonts();
    }
  } catch (e) {
    // do nothing
  }
}

/**
 * Loads everything that doesn't need to be delayed.
 * @param {Element} doc The container element
 */
async function loadLazy(doc) {
  loadHeader(doc.querySelector('body > header'));

  const main = doc.querySelector('main');
  await loadSections(main);

  const { hash } = window.location;
  const element = hash ? doc.getElementById(hash.substring(1)) : false;
  if (hash && element) element.scrollIntoView();

  loadFooter(doc.querySelector('body > footer'));

  loadCSS(`${window.hlx.codeBasePath}/styles/lazy-styles.css`);
  loadFonts();
}

/**
 * Loads everything that happens a lot later,
 * without impacting the user experience.
 */
function loadDelayed() {
  import('./consent-check.js');
  // load anything that can be postponed to the latest here
}

async function loadPage() {
  await loadEager(document);
  await loadLazy(document);
  loadDelayed();
}

loadPage();
