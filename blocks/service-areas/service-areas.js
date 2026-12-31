/**
 * Service areas: a searchable list of towns with a county filter.
 * Rows: Town | County | Drive time. A first row reading "Town" is treated as headings.
 * @param {Element} block The service-areas block element
 */
export default function decorate(block) {
  const rows = [...block.children].map((row) => [...row.children].map((c) => c.textContent.trim()));
  if (rows.length && /^town$/i.test(rows[0][0])) rows.shift();
  const towns = rows.filter((r) => r[0]).map(([name, county = '', time = '']) => ({ name, county, time }));
  const counties = [...new Set(towns.map((t) => t.county).filter(Boolean))];

  let county = 'all';
  const uid = `town-search-${Math.random().toString(36).slice(2, 8)}`;

  const tabs = document.createElement('div');
  tabs.className = 'service-areas-tabs';
  tabs.setAttribute('role', 'group');
  tabs.setAttribute('aria-label', 'County filter');

  const finder = document.createElement('div');
  finder.className = 'service-areas-finder';
  const label = document.createElement('label');
  label.htmlFor = uid;
  label.textContent = 'Find your town';
  const input = document.createElement('input');
  input.id = uid;
  input.type = 'search';
  input.placeholder = towns[0] ? `e.g. ${towns[0].name}` : '';
  input.autocomplete = 'off';
  label.append(input);
  finder.append(label);

  const msg = document.createElement('p');
  msg.className = 'service-areas-msg';
  msg.setAttribute('role', 'status');

  const list = document.createElement('ul');
  list.className = 'service-areas-towns';

  const render = () => {
    const term = input.value.trim().toLowerCase();
    const matches = towns.filter((t) => (county === 'all' || t.county === county)
      && t.name.toLowerCase().includes(term));
    list.replaceChildren(...matches.map((t) => {
      const li = document.createElement('li');
      li.textContent = t.name;
      if (t.time) {
        const span = document.createElement('span');
        span.textContent = t.time;
        li.append(span);
      }
      return li;
    }));
    if (!matches.length) msg.textContent = 'Not listed yet. Call us to confirm coverage.';
    else if (term) msg.textContent = `We serve ${matches[0].name}.${matches[0].time ? ` Typical response: ${matches[0].time}.` : ''}`;
    else msg.textContent = '';
  };

  ['all', ...counties].forEach((c) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = c === 'all' ? 'All' : c;
    button.setAttribute('aria-pressed', String(c === 'all'));
    button.addEventListener('click', () => {
      county = c;
      tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
      render();
    });
    tabs.append(button);
  });

  input.addEventListener('input', render);
  block.replaceChildren(...(counties.length > 1 ? [tabs] : []), finder, msg, list);
  render();
}
