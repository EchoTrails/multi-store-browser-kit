'use strict';
const get = id => document.getElementById(id);
const field = get('tsv'), save = get('save'), summary = get('summary');
let output = '';
function item(tag,value) {
  const el = document.createElement(tag);
  el.textContent = value;
  return el;
}
function invalidate() {
  output = '';
  save.disabled = true;
  get('error').textContent = '';
  summary.replaceChildren(item('p','修改后请重新计算。'));
}
function calculate() {
  invalidate();
  try {
    const result = Stages.calculate(field.value);
    const panels = result.totals.map(({label,storeMonths,a,b})=>{
      const el = document.createElement('div');
      el.className = 'result';
      el.append(item('span',label+' · '+storeMonths+' 店月'),item('strong',Budget.diff(a,b)),
        item('small','A '+Budget.money(a)+'　B '+Budget.money(b)),
        item('small','每店每月：A '+Stages.average(a,storeMonths)+'　B '+Stages.average(b,storeMonths)));
      return el;
    });
    output = (field.value.trim() === Stages.sample ? '虚构示例，非厂商报价。\n\n' : '') + Stages.markdown(result);
    summary.replaceChildren(...panels);
    save.disabled = false;
  } catch (e) { get('error').textContent = e.message; }
}
function demo() { field.value = Stages.sample; calculate(); }
field.oninput = invalidate;
get('run').onclick = calculate;
get('example').onclick = demo;
get('clear').onclick = () => { field.value = Stages.header+'\n'; invalidate(); field.focus(); };
save.onclick = () => {
  if (!output) return;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([output],{type:'text/markdown;charset=utf-8'}));
  link.download = 'store-months.md';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),3000);
};
demo();
