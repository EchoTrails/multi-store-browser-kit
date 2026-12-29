'use strict';

const byId = id => document.getElementById(id);
const {quote, rows, metrics, diff, money, markdown} = Budget;
const plans = ['A', 'B'];
const demo = {
  A: {units: 3, price: 30, network: 21, team: 9, setup: 0, discount: 120},
  B: {units: 1, price: 114, network: 0, team: 0, setup: 0, discount: 0}
};
const fields = [];

for (const [key, title, help] of rows) {
  const tr = document.createElement('tr');
  const label = document.createElement('th');
  label.scope = 'row';
  label.textContent = title;
  const tip = document.createElement('small');
  tip.id = key + '-help';
  tip.textContent = help;
  label.append(tip);
  tr.append(label);
  for (const plan of plans) {
    const cell = document.createElement('td');
    const input = document.createElement('input');
    input.id = `${plan}-${key}`;
    input.setAttribute('aria-label', `方案 ${plan} ${title}`);
    input.inputMode = key === 'units' ? 'numeric' : 'decimal';
    input.autocomplete = 'off';
    input.placeholder = '—';
    const error = document.createElement('small');
    error.id = input.id + '-error';
    error.className = 'error';
    input.setAttribute('aria-describedby', `${tip.id} ${error.id}`);
    input.addEventListener('input', () => {
      input.dataset.dirty = '1';
      update();
    });
    input.addEventListener('blur', () => {
      input.dataset.touched = '1';
      update();
    });
    fields.push({input, error, key, plan});
    cell.append(input, error);
    tr.append(cell);
  }
  byId('entries').append(tr);
}

function readQuotes() {
  return plans.map(plan => quote(Object.fromEntries(rows.map(([key]) =>
    [key, byId(`${plan}-${key}`).value]))));
}

function update() {
  const [a, b] = readQuotes();
  let missing = 0;
  const example = fields.every(({plan, key, input}) => input.value === String(demo[plan][key]));
  const remainder = fields.some(({input}) => input.dataset.demo === '1' && !input.dataset.dirty);
  byId('hint').textContent = example ? '虚构示例：三家店按设备买，或合并买一个套餐。' :
    remainder ? '仍有示例数值，请核对两列后再导出。' : '按两份报价填写，已包含在其他项目中的费用填 0。';
  for (const {input, error, key, plan} of fields) {
    const message = (plan === 'A' ? a : b).errors?.[key];
    if (message) missing++;
    const visible = message && (input.value.trim() || input.dataset.touched);
    error.textContent = visible ? message : '';
    input.setAttribute('aria-invalid', visible ? 'true' : 'false');
  }
  byId('save').disabled = Boolean(missing);
  const box = byId('summary');
  box.replaceChildren();
  if (missing) {
    const p = document.createElement('p');
    p.className = 'empty';
    p.textContent = `还有 ${missing} 项需要补全或更正。填写完整后可对照首年、次年和两年费用。`;
    box.append(p);
    return;
  }
  for (const [key, label] of metrics) {
    const row = document.createElement('div');
    row.className = 'result';
    const title = document.createElement('h3');
    title.textContent = label;
    const gap = document.createElement('strong');
    gap.textContent = diff(a[key], b[key]);
    const detail = document.createElement('small');
    detail.textContent = `A ${money(a[key])}　 /　B ${money(b[key])}`;
    row.append(title, gap, detail);
    box.append(row);
  }
}

function fill(data) {
  for (const {plan, key, input} of fields) {
    input.value = data ? data[plan][key] : '';
    input.dataset.demo = data ? '1' : '0';
    delete input.dataset.touched;
    delete input.dataset.dirty;
  }
  update();
}

byId('clear').addEventListener('click', () => { fill(null); fields[0].input.focus(); });
byId('example').addEventListener('click', () => fill(demo));
byId('save').addEventListener('click', () => {
  const [a, b] = readQuotes();
  if (a.errors || b.errors) return update();
  const text = markdown(a, b) + '\n' + byId('hint').textContent + '\n';
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], {type: 'text/markdown;charset=utf-8'}));
  link.download = 'quote-comparison.md';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 3000);
});
fill(demo);
byId('loading').hidden = true;
byId('tool').hidden = false;
