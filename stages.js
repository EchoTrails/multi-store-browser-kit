// Complete months only. A row cannot cross the year boundary: this avoids
// silently assigning one-off charges and rebates to the wrong year.
const Stages = ((budget) => {
  'use strict';
  const sample = "起月\t末月\t店数\tA月费\tA一次性\tA优惠\tB月费\tB一次性\tB优惠\n1\t6\t4\t140\t0\t0\t135\t0\t120\n7\t12\t5\t170\t0\t0\t190\t0\t0\n13\t24\t5\t175\t0\t0\t190\t0\t0";
  const header = sample.split('\n')[0];
  function calculate(input) {
    if (input.length > 10000) throw Error('最多 1 万字符、24 个时段。');
    const lines = input.replace(/^\uFEFF/,'').split(/\r?\n/);
    if (lines.shift() !== header) throw Error('请按示例粘贴 9 列，含表头，列间以制表符分隔。');
    const totals = ['首年','次年','两年合计'].map(label => ({label,storeMonths:0,a:0,b:0}));
    const parts = [];
    let next = 1;
    lines.forEach((line,i) => {
      if (!line.trim()) return;
      const cells = line.split('\t').map(x=>x.trim());
      const fail = msg => { throw Error('第 '+(i+2)+' 行：'+msg); };
      if (cells.length !== 9) fail('需要 9 列，免费项填 0。');
      function read(col) {
        try { return budget.parse(col<3?'units':'price',cells[col]); }
        catch (e) { fail(header.split('\t')[col]+'：'+e.message); }
      }
      const start = read(0), end = read(1), stores = read(2);
      if (start !== next || end < start || end > 24) fail('按顺序覆盖第 1–24 月，不留空档、不重叠。');
      if (start<=12 && end>12) fail('在第 12 月结束本段，第 13 月另起一行。');
      const months = end-start+1;
      function cost(offset,plan) {
        const monthly = read(offset), setup = read(offset+1), discount = read(offset+2);
        const total = months*monthly+setup-discount;
        if (total<0) fail(plan+' 的优惠超过本段费用。');
        return {monthly,setup,discount,total};
      }
      const a=cost(3,'A'), b=cost(6,'B');
      parts.push({start,end,stores,a,b});
      for (const y of [totals[start>12?1:0],totals[2]]) {
        y.storeMonths += months*stores;
        y.a += a.total;
        y.b += b.total;
      }
      next=end+1;
    });
    if (next !== 25) throw Error('还缺第 '+next+' 月起的费用。请覆盖完整 24 个月。');
    return {parts,totals};
  }
  const average = (amount,count) => budget.money(Math.round(amount/count));
  function markdown({parts,totals}) {
    const {money,diff} = budget;
    const table = values => '| '+values.join(' | ')+' |';
    return ['# 扩店与续费 · 24 个月费用对照', '',
      '按整月计算，月费填全团队总额，一次性费用与优惠每段只计一次。平均每店每月四舍五入到分，不作为总额的计算依据。','',
      '| 月份 | 店数 | 方案 | 月费 | 一次性 | 优惠 | 本段费用 |',
      '| --- | ---: | --- | ---: | ---: | ---: | ---: |',
      ...parts.flatMap(p=>['a','b'].map(k=>table([p.start+'–'+p.end,p.stores,k.toUpperCase(),
        ...['monthly','setup','discount','total'].map(f=>money(p[k][f]))]))), '',
      '| 期间 | 店月 | A | B | 差额 | A 每店每月 | B 每店每月 |',
      '| --- | ---: | ---: | ---: | --- | ---: | ---: |',
      ...totals.map(t=>table([t.label,t.storeMonths,money(t.a),money(t.b),diff(t.a,t.b),
        average(t.a,t.storeMonths),average(t.b,t.storeMonths)])), '',
      '仅供核算输入的人民币报价。是否覆盖相同站点、店铺和服务需另行确认。',''].join('\n');
  }
  return {sample,header,calculate,markdown,average};
})(typeof module === 'undefined' ? Budget : require('./budget.js'));
if (typeof module !== 'undefined') {
  module.exports = Stages;
  if (require.main === module) {
    try {
      if (process.argv.length !== 3) throw Error('用法：node stages.js 报价.tsv');
      const input = require('node:fs').readFileSync(process.argv[2],'utf8');
      process.stdout.write(Stages.markdown(Stages.calculate(input)));
    } catch (e) { console.error(e.message); process.exitCode = 2; }
  }
}
