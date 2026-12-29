const test = require('node:test');
const assert = require('node:assert/strict');
const {header,sample,calculate,markdown,average} = require('../stages');

test('a discount can reverse the first and second year comparisons',()=>{
  const file=require('node:path').join(__dirname,'../examples/stages.tsv');
  assert.equal(require('node:fs').readFileSync(file,'utf8').trimEnd(),sample);
  const data=calculate('\uFEFF'+sample.replaceAll('\n','\r\n'));
  assert.deepEqual(data.totals.map(x=>[x.storeMonths,x.a,x.b]),[[54,186000,183000],[60,210000,228000],[114,396000,411000]]);
  assert.match(markdown(data),/A 少付 ¥150.00/);
  assert.match(markdown(data),/B 少付 ¥30.00/);
  assert.equal(average(186000,54),'¥34.44');
});
test('use each fee and credit once; round only the displayed averages',()=>{
  const line=(s,e)=>[s,e,2,'0.03','0.17','0.11',0,0,0].join('\t');
  const {totals}=calculate([header,line(1,12),line(13,24)].join('\n'));
  assert.equal(totals[2].a,84);
  assert.equal(totals[2].storeMonths,48);
  assert.equal(average(1,2),'¥0.01');
});
test('refuse gaps, overlap, cross-year rows and invalid amounts',()=>{
  for (const bad of ['',header,sample.split('\n').slice(0,3).join('\n'),sample.replace('120','9000'),sample.replace('140','-1'),sample.replace('140',''),sample.replace('140','1.005'),sample.replace('140','1e4'),sample.replace('24','25'),sample.replace('7\t12','7\t13'),sample.replace('7\t12','6\t12'),sample.replace('7\t12','8\t12'),sample.replace('4\t140','0\t140')]) assert.throws(()=>calculate(bad));
});
