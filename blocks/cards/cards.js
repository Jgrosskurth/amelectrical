import { createOptimizedPicture, decorateIcons } from '../../scripts/aem.js';

/**
 * Turns an authored ":icon-name:" paragraph into an icon (Edge Delivery does this on
 * publish; local previews keep the text).
 * @param {Element} body card body
 */
function decorateCardIcon(body) {
  const first = body.firstElementChild;
  if (!first || first.tagName !== 'P') return;
  const text = first.textContent.trim();
  const match = text.match(/^:([a-z0-9-]+):$/);
  if (match) {
    const span = document.createElement('span');
    span.className = `icon icon-${match[1]}`;
    first.replaceChildren(span);
    decorateIcons(first);
  }
  if (first.querySelector('.icon') && first.textContent.trim() === '') {
    first.className = 'cards-card-icon';
  }
}

/**
 * Cards: service, review and credential cards. Variants:
 * - projects: photo (or placeholder), category tag, title and description
 * - steps: numbered process steps
 * @param {Element} block The cards block element
 */
export default function decorate(block) {
  const isProjects = block.classList.contains('projects');
  const ul = document.createElement('ul');
  ul.className = 'cards-list';
  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    li.className = 'cards-card';
    while (row.firstElementChild) li.append(row.firstElementChild);
    [...li.children].forEach((div) => {
      if (div.children.length === 1 && div.querySelector('picture')) div.className = 'cards-card-image';
      else div.className = 'cards-card-body';
    });

    const body = li.querySelector('.cards-card-body');
    if (body) {
      decorateCardIcon(body);
      // a plain link on its own line at the end is a "read more" link
      const last = body.lastElementChild;
      const lastLink = last?.tagName === 'P' && last.children.length === 1 ? last.querySelector('a:not(.button)') : null;
      if (lastLink && lastLink.textContent.trim() === last.textContent.trim()) {
        lastLink.classList.add('cards-card-more');
      }
      if (isProjects) {
        const tag = body.querySelector(':scope > p:first-child');
        if (tag && tag.nextElementSibling?.matches('h2, h3, h4')) tag.className = 'cards-card-tag';
      }
    }

    if (isProjects && !li.querySelector('.cards-card-image')) {
      const placeholder = document.createElement('div');
      placeholder.className = 'cards-card-image cards-card-placeholder';
      placeholder.textContent = 'Project photo';
      li.prepend(placeholder);
    }
    ul.append(li);
  });
  ul.querySelectorAll('picture > img').forEach((img) => img.closest('picture').replaceWith(createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }])));
  block.replaceChildren(ul);
}
