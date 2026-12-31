/**
 * Hero: dark banner with eyebrow, slanted headline, lead text and buttons.
 * An optional second cell holds an image (e.g. the company seal), shown as a ringed badge.
 * @param {Element} block The hero block element
 */
export default function decorate(block) {
  const rows = [...block.children];
  const cells = rows.flatMap((row) => [...row.children]);
  const isImageCell = (cell) => cell.querySelector('picture')
    && cell.textContent.trim() === '';
  const media = cells.find(isImageCell);
  const contentCells = cells.filter((cell) => cell !== media);

  const inner = document.createElement('div');
  inner.className = 'hero-inner';
  const content = document.createElement('div');
  content.className = 'hero-content';
  contentCells.forEach((cell) => content.append(...cell.childNodes));
  inner.append(content);

  if (media) {
    media.className = 'hero-image';
    const img = media.querySelector('img');
    if (img) img.loading = 'eager';
    inner.append(media);
    block.classList.add('hero-with-image');
  }

  block.replaceChildren(inner);
}
