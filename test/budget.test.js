const test = require('node:test');
const assert = require('node:assert/strict');
const {quote, rows, diff, money, markdown} = require('../budget.js');

const bundle = {units: '1', price: '114', network: '0', team: '0', setup: '0', discount: '0'};
const separate = {units: '3', price: '30', network: '21', team: '9', setup: '0', discount: '120'};

test('Monthly charge vs first-year discount: the cheaper plan can change over time', () => {
  const a = quote(separate), b = quote(bundle);
  assert.equal(a.monthly, 12000);
  assert.equal(a.first, 132000);
  assert.equal(a.renewal, 144000);
  assert.equal(b.first, 136800);
  assert.equal(diff(a.first, b.first), 'A 少付 ¥48.00');
  assert.equal(diff(a.renewal, b.renewal), 'B 少付 ¥72.00');
  assert.equal(diff(a.total, b.total), 'B 少付 ¥24.00');
  assert.equal(diff(a.first, a.first), '费用相同');
});

test('Network and team are monthly totals; one-off fees and credits apply once', () => {
  const x = quote({units: 4, price: '0.1', network: '0.2', team: '0.03', setup: '3.17', discount: '2.01'});
  assert.equal(x.monthly, 63);
  assert.equal(x.first, 872);
  assert.equal(x.renewal, 756);
  assert.equal(x.total, 1628);
  assert.equal(money(200005), '¥2,000.05');
});

test('Missing and invalid amounts are not silently converted into totals', () => {
  for (const [key] of rows) {
    for (const value of ['', null, undefined, '-1', ' ', '1e2', '1,500', 'NaN', '1.999', '2元', '1+2', '10000000']) {
      const x = quote({...bundle, [key]: value});
      assert.ok(x.errors[key]);
      assert.equal(x.first, undefined);
    }
  }
  for (const units of ['1.5', 0, 100000]) assert.ok(quote({...bundle, units}).errors.units);
  assert.ok(quote({...bundle, discount: '1368.01'}).errors.discount);
  assert.equal(quote({...bundle, discount: '1368'}).first, 0);
  assert.equal(quote({...bundle, price: '0'}).total, 0);
});

test('Largest accepted inputs still give exact integer arithmetic', () => {
  const max = Object.fromEntries(rows.map(([key]) => [key, key === 'units' ? 99999 : '9999999.99']));
  const x = quote({...max, discount: 0});
  assert.ok(Number.isSafeInteger(x.total));
  assert.equal(BigInt(x.total), (100001n * 24n + 1n) * 999999999n);
});

test('Export contains the inputs, annual costs and difference, but rejects unfinished quotes', () => {
  const text = markdown(quote(separate), quote(bundle));
  assert.match(text, /计费数量 \| 3 \| 1/);
  assert.match(text, /两年合计 \| ¥2,760.00 \| ¥2,736.00 \| B 少付 ¥24.00/);
  assert.throws(() => markdown(quote({}), quote(bundle)), /补全报价/);
});
