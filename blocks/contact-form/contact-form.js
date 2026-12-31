/**
 * Contact form. One row per field: Label | type (text, tel, email, select, textarea) |
 * "required", or the choices for a select (comma separated).
 * Special rows: "Submit" | button label, and "Action" | the form service URL
 * (Formspree, Netlify Forms, etc.). Without an action nothing is sent.
 * @param {Element} block The contact-form block element
 */
const AUTOCOMPLETE = {
  name: 'name', phone: 'tel', email: 'email', town: 'address-level2',
};

function slug(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'field';
}

export default function decorate(block) {
  const rows = [...block.children].map((row) => [...row.children]);
  let submitLabel = 'Send';
  let action = '';
  const fields = [];

  rows.forEach(([labelCell, typeCell, extraCell]) => {
    const label = labelCell?.textContent.trim() || '';
    const second = typeCell?.textContent.trim() || '';
    if (/^submit$/i.test(label)) {
      submitLabel = second || submitLabel;
      return;
    }
    if (/^action$/i.test(label)) {
      action = typeCell?.querySelector('a')?.href || second;
      return;
    }
    if (!label) return;
    fields.push({ label, type: (second || 'text').toLowerCase(), extra: extraCell?.textContent.trim() || '' });
  });

  const form = document.createElement('form');
  form.className = 'contact-form-form';
  form.method = 'post';
  form.noValidate = true;
  if (action) form.action = action;

  fields.forEach(({ label, type, extra }) => {
    const id = `f-${slug(label)}`;
    const wrap = document.createElement('label');
    wrap.htmlFor = id;
    wrap.textContent = label;
    let control;
    if (type === 'select') {
      control = document.createElement('select');
      extra.split(',').map((o) => o.trim()).filter(Boolean).forEach((o) => {
        const option = document.createElement('option');
        option.textContent = o;
        control.append(option);
      });
      wrap.classList.add('contact-form-full');
    } else if (type === 'textarea') {
      control = document.createElement('textarea');
      control.rows = 5;
      wrap.classList.add('contact-form-full');
    } else {
      control = document.createElement('input');
      control.type = ['tel', 'email', 'text', 'number', 'date'].includes(type) ? type : 'text';
    }
    control.id = id;
    control.name = slug(label);
    const auto = AUTOCOMPLETE[slug(label)];
    if (auto) control.autocomplete = auto;
    if (/required/i.test(extra) && type !== 'select') control.required = true;
    wrap.append(control);
    form.append(wrap);
  });

  const button = document.createElement('button');
  button.type = 'submit';
  button.className = 'button primary contact-form-full';
  const span = document.createElement('span');
  span.textContent = submitLabel;
  button.append(span);

  const msg = document.createElement('p');
  msg.className = 'contact-form-msg contact-form-full';
  msg.setAttribute('role', 'status');
  msg.hidden = true;

  const actions = document.createElement('div');
  actions.className = 'contact-form-actions contact-form-full';
  actions.append(button);
  form.append(actions, msg);

  form.addEventListener('submit', (e) => {
    const missing = [...form.querySelectorAll('[required]')].filter((el) => !el.value.trim());
    if (missing.length) {
      e.preventDefault();
      const names = missing.map((el) => el.closest('label').firstChild.textContent.trim().toLowerCase());
      msg.hidden = false;
      msg.textContent = `Enter your ${names.join(' and ')} so we can reach you.`;
      missing[0].focus();
      return;
    }
    if (!form.getAttribute('action')) {
      e.preventDefault();
      msg.hidden = false;
      msg.textContent = 'Template preview: add a form action before launch. Nothing was sent.';
    }
  });

  block.replaceChildren(form);
}
