import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';
// eslint-disable-next-line import/no-cycle
import { fragmentPath } from '../../scripts/scripts.js';

/**
 * loads and decorates the footer: brand column, link columns and a legal line
 * @param {Element} block The footer block element
 */
export default async function decorate(block) {
  const footerMeta = getMetadata('footer');
  const footerPath = footerMeta ? new URL(footerMeta, window.location).pathname : fragmentPath('footer');
  const fragment = await loadFragment(footerPath);
  if (!fragment) return;

  const sections = [...fragment.querySelectorAll(':scope > .section')];
  const legalSection = sections.length > 1 ? sections.pop() : null;
  const [brandSection, ...linkSections] = sections;

  block.textContent = '';
  const inner = document.createElement('div');
  inner.className = 'footer-inner';

  const cols = document.createElement('div');
  cols.className = 'footer-cols';

  if (brandSection) {
    const brand = document.createElement('div');
    brand.className = 'footer-brand';
    const link = document.createElement('a');
    link.href = '/';
    link.className = 'footer-brand-link';
    const picture = brandSection.querySelector('picture');
    if (picture) {
      picture.closest('p')?.remove();
      link.append(picture);
    }
    const name = brandSection.querySelector('p strong')?.closest('p');
    if (name) {
      const span = document.createElement('span');
      span.textContent = name.textContent.trim();
      link.append(span);
      name.remove();
    }
    brand.append(link);
    brandSection.querySelectorAll('.default-content-wrapper > *').forEach((el) => brand.append(el));
    cols.append(brand);
  }

  linkSections.forEach((section) => {
    const col = document.createElement('div');
    col.className = 'footer-col';
    section.querySelectorAll('.default-content-wrapper > *').forEach((el) => col.append(el));
    cols.append(col);
  });

  inner.append(cols);

  if (legalSection) {
    const legal = document.createElement('div');
    legal.className = 'footer-legal';
    legalSection.querySelectorAll('.default-content-wrapper > *').forEach((el) => legal.append(el));
    inner.append(legal);
  }

  block.append(inner);
}
