// Money is represented in integer fen (1/100 yuan), including in the returned totals.
// The same script works in the offline page and Node tests without a build step.
const Budget = (() => {
  'use strict';

  const rows = [
    ['units', '计费数量', '设备数或套餐份数，整包计费填 1'],
    ['price', '每份月价', '每台设备或每份套餐的常规月价'],
    ['network', '另付网络费', '所有店铺每月合计，已含则填 0'],
    ['team', '成员及其他月费', '全团队合计，勿重复计入套餐费'],
    ['setup', '一次性费用', '仅首年支付的额外费用合计'],
    ['discount', '首年优惠', '所有计费项首年实际减免总额']
  ];

  function parse(key, raw) {
    const value = String(raw ?? '').trim();
    if (!value) throw new Error('请填写数值，免费项填 0');
    if (key === 'units') {
      if (!/^\d{1,5}$/.test(value) || Number(value) < 1) {
        throw new Error('请输入 1 至 99999 的整数');
      }
      return Number(value);
    }
    if (!/^\d{1,7}(?:\.\d{1,2})?$/.test(value)) {
      throw new Error('请填非负金额，整数最多 7 位，小数最多 2 位');
    }
    const [yuan, fraction = ''] = value.split('.');
    return Number(yuan) * 100 + Number(fraction.padEnd(2, '0'));
  }

  function quote(input) {
    const values = {};
    const errors = {};
    for (const [key] of rows) {
      try {
        values[key] = parse(key, input[key]);
      } catch (e) {
        errors[key] = e.message;
      }
    }
    if (Object.keys(errors).length) return {errors};
    const {units, price, network, team, setup, discount} = values;
    const monthly = units * price + network + team;
    const renewal = monthly * 12;
    const first = renewal + setup - discount;
    if (first < 0) return {errors: {discount: '优惠不能超过首年费用合计'}};
    return {values, monthly, first, renewal, total: first + renewal};
  }

  function money(fen) {
    const whole = Math.floor(fen / 100).toLocaleString('en-US');
    return '¥' + whole + '.' + String(fen % 100).padStart(2, '0');
  }

  const metrics = [
    ['monthly', '常规月费'], ['first', '首年费用'],
    ['renewal', '次年费用'], ['total', '两年合计']
  ];

  function diff(a, b) {
    if (a === b) return '费用相同';
    return `${a < b ? 'A' : 'B'} 少付 ${money(Math.abs(a - b))}`;
  }

  function markdown(a, b) {
    if (a.errors || b.errors) throw new Error('请先补全报价');
    return [
      '# 多店铺浏览器费用对照', '',
      '以下为输入值试算，不是报价。两年内数量、常规月费不变，次年不重复首年优惠和一次性费用。', '',
      '| 输入项 | 方案 A | 方案 B |', '| --- | ---: | ---: |',
      ...rows.map(([key, label]) => {
        const format = key === 'units' ? String : money;
        return `| ${label} | ${format(a.values[key])} | ${format(b.values[key])} |`;
      }), '',
      '| 结果 | 方案 A | 方案 B | 差额 |', '| --- | ---: | ---: | --- |',
      ...metrics.map(([key, label]) =>
        `| ${label} | ${money(a[key])} | ${money(b[key])} | ${diff(a[key], b[key])} |`), '',
      '常规月费 = 计费数量 × 每份月价 + 另付网络费 + 成员及其他月费。', '',
      '次年费用 = 常规月费 × 12；首年费用 = 次年费用 + 一次性费用 − 首年优惠。', ''
    ].join('\n');
  }

  return {rows, metrics, quote, money, diff, markdown, parse};
})();

if (typeof module !== 'undefined') module.exports = Budget;
