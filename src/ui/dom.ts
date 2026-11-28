/** Attribute, Eigenschaften (value, checked, selected, style) und Ereignisse (on…) eines Elements */
type Attrs = Record<string, unknown>;
type Child = Node | string | number | null | undefined | false;

/** Kleiner DOM-Helfer: h('div', { class: 'x', onclick: fn }, kinder…) */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs = {}, ...children: (Child | Child[])[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v as EventListener);
    else if (k === 'class') el.className = v as string;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'value') (el as HTMLInputElement).value = v as string;
    else if (k === 'checked') (el as HTMLInputElement).checked = !!v;
    else if (k === 'selected') (el as HTMLOptionElement).selected = !!v;
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, String(v));
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  // Barrierefreiheit: Knöpfe nur mit Symbol (◀, ✕, ⬇ …) bekommen ihren Tooltip als zugänglichen Namen
  if (tag === 'button' && typeof attrs.title === 'string' && !('aria-label' in attrs) && !/\p{L}/u.test(el.textContent ?? '')) {
    el.setAttribute('aria-label', attrs.title);
  }
  return el;
}

export function clear(el: HTMLElement): void {
  while (el.firstChild) el.removeChild(el.firstChild);
}

let toastTimer = 0;
export function toast(msg: string, ms = 2600, action?: { label: string; run: () => void }): void {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.toggle('has-action', !!action);
  if (action) {
    const b = document.createElement('button');
    b.textContent = action.label;
    b.onclick = () => {
      t.classList.remove('show');
      action.run();
    };
    t.append(b);
  }
  t.classList.add('show');
  clearTimeout(toastTimer);
  if (ms > 0) toastTimer = window.setTimeout(() => t.classList.remove('show'), ms);
}
