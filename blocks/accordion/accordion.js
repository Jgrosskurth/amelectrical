/**
 * Accordion: each row is a question (first cell) and its answer (second cell).
 * The first item starts open.
 * @param {Element} block The accordion block element
 */
export default function decorate(block) {
  const items = [...block.children].map((row, i) => {
    const [label, body] = row.children;
    const details = document.createElement('details');
    details.className = 'accordion-item';
    if (i === 0) details.open = true;

    const summary = document.createElement('summary');
    summary.className = 'accordion-item-label';
    summary.append(...(label ? label.childNodes : []));

    const answer = document.createElement('div');
    answer.className = 'accordion-item-body';
    if (body) {
      // wrap loose text so it gets paragraph spacing
      if (!body.querySelector('p, ul, ol') && body.textContent.trim()) {
        const p = document.createElement('p');
        p.append(...body.childNodes);
        answer.append(p);
      } else {
        answer.append(...body.childNodes);
      }
    }
    details.append(summary, answer);
    return details;
  });
  block.replaceChildren(...items);
}
