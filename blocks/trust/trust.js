/**
 * Trust strip: a row of short credentials (title + detail) that overlaps the hero.
 * Each block row is one item: first cell is the title, second cell the detail.
 * @param {Element} block The trust block element
 */
export default function decorate(block) {
  const items = [...block.children].map((row) => {
    const [titleCell, textCell] = row.children;
    const item = document.createElement('div');
    item.className = 'trust-item';
    const title = document.createElement('strong');
    title.textContent = titleCell?.textContent.trim() || '';
    item.append(title);
    if (textCell && textCell.textContent.trim()) {
      const text = document.createElement('span');
      text.textContent = textCell.textContent.trim();
      item.append(text);
    }
    return item;
  }).filter((item) => item.textContent.trim());
  block.replaceChildren(...items);
}
