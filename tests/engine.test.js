// চালাতে: node tests/engine.test.js
// পোর্টালে যাচাই করা দুটি উদাহরণ (করবর্ষ ২০২৬-২৭): পোর্টাল যে মোট, অব্যাহতি ও Difference দেখিয়েছে, ইঞ্জিনকেও তা দিতে হবে।
// কোনো ব্যক্তিগত তথ্য (নাম, জন্মতারিখ, NID, TIN) নেই।
'use strict';
var assert = require('assert');
var R = require('../js/rules-2026-27.js');
var E = require('../js/engine.js');

var failures = 0;
function test(name, fn) {
  try { fn(); console.log('ok   - ' + name); }
  catch (e) { failures++; console.log('FAIL - ' + name + '\n       ' + e.message); }
}

// উদাহরণ ১: একটি বেসরকারি চাকরি, ডিপিএস, কোনো ঋণ নেই। পোর্টাল: মোট আয় 3,46,667, কর 0, নিট সম্পদ 31,000।
var case1 = {
  profile: { gender: 'male', dob: '1990-01-01', location: 'dhaka_north' },
  jobs: [{
    type: 'private', basic: 240000, houseRent: 120000, medical: 60000, conveyance: 48000,
    festival: 40000, others: [{ label: 'Leave Allowance', amount: 12000 }]
  }],
  assets: { dps: 30000, bankAccounts: [{ balance: 1000 }] },
  expenses: { food: 156000, accommodation: 144000, transportOther: 40000, electricity: 36000, other: 113000 },
  priorNetWealth: 0,
  filingDate: '2026-10-24'
};

test('case 1: employment totals match the portal', function () {
  var r = E.compute(case1, R);
  assert.strictEqual(r.employment.total, 520000);
  assert.strictEqual(r.employment.exempt, 173333);
  assert.strictEqual(r.totalIncomeShown, 346667);
});
test('case 1: tax is zero (below Tk 4 lakh threshold, no minimum tax)', function () {
  var r = E.compute(case1, R);
  assert.strictEqual(r.threshold.value, 400000);
  assert.strictEqual(r.minimumTax, 0);
  assert.strictEqual(r.payable, 0);
});
test('case 1: wealth statement balances (difference 0)', function () {
  var r = E.compute(case1, R);
  assert.strictEqual(r.assets, 31000);
  assert.strictEqual(r.expenseAndTax, 489000);
  assert.strictEqual(r.difference, 0);
});

// উদাহরণ ২: দুটি চাকরি, মায়ের উপহার, ব্যক্তিগত ঋণ, স্ত্রীর উপহার পাওয়া সোনা।
// পোর্টাল: মোট আয় 2,00,246, অব্যাহতি 1,00,123, গ্রস সম্পদ 3,06,224, নিট সম্পদ 6,224, Difference 0।
var case2 = {
  profile: { gender: 'male', dob: '1990-01-01', location: 'dhaka_north' },
  jobs: [
    { type: 'private', basic: 96000, houseRent: 40000, conveyance: 16000, others: [{ label: 'Others', amount: 8000 }] },
    { type: 'private', basic: 64000, houseRent: 38400, medical: 6000, conveyance: 3600, festival: 28369 }
  ],
  receipts: [{ from: 'mother', amount: 101940 }],
  assets: {
    gold: [{ qty: 3, unit: 'bhori', value: 165000 }],
    furniture: 100000,
    bankAccounts: [{ balance: 40994 }],
    cash: 230
  },
  liabilities: { personalLoans: [{ amount: 300000 }] },
  expenses: {
    food: 180000, accommodation: 144000, transportOther: 36000,
    electricity: 14400, gasWater: 24000, phoneInternet: 15600,
    education: 42000, festival: 39000, other: 185085
  },
  priorNetWealth: 284000,
  filingDate: '2026-11-28'
};

test('case 2: two jobs add up like the portal summary', function () {
  var r = E.compute(case2, R);
  assert.strictEqual(r.employment.total, 300369);
  assert.strictEqual(r.employment.exempt, 100123);
  assert.strictEqual(r.employment.taxable, 200246);
});
test('case 2: tax is zero', function () {
  var r = E.compute(case2, R);
  assert.strictEqual(r.payable, 0);
  assert.strictEqual(r.netPayable, 0);
});
test('case 2: assets, liabilities and difference match the portal', function () {
  var r = E.compute(case2, R);
  assert.strictEqual(r.assets, 306224);
  assert.strictEqual(r.liabilities, 300000);
  assert.strictEqual(r.netWealth, 6224);
  assert.strictEqual(r.expenseAndTax, 680085);
  assert.strictEqual(r.sources, 402309);
  assert.strictEqual(r.difference, 0);
});
test('case 2: IT-10B recommended because of loan and gift', function () {
  var r = E.compute(case2, R);
  assert.strictEqual(r.it10bMandatoryReasons.length, 0);
  assert.strictEqual(r.it10bRecommended, true);
});

// নিয়মের পরীক্ষা
test('slabs: Tk 12 lakh general taxpayer', function () {
  // 4L free, 3L@10% = 30,000, 4L@15% = 60,000, 1L@20% = 20,000 → 1,10,000
  var s = E.slabTax(1200000, 400000, R);
  assert.strictEqual(Math.round(s.tax), 110000);
});
test('threshold: woman aged 40 gets 4.5 lakh', function () {
  assert.strictEqual(E.thresholdFor({ gender: 'female', dob: '1986-01-01' }, R).value, 450000);
});
test('threshold: man aged 65 on 30 June 2026 gets 4.5 lakh', function () {
  assert.strictEqual(E.thresholdFor({ gender: 'male', dob: '1961-06-30' }, R).value, 450000);
});
test('threshold: disabled parent of disabled child gets 5.25 + 0.5 lakh', function () {
  assert.strictEqual(E.thresholdFor({ gender: 'male', disabled: true, parentOfDisabled: true }, R).value, 575000);
});
test('minimum tax applies above threshold when slab tax is tiny', function () {
  var r = E.compute({ profile: { gender: 'male' }, jobs: [{ type: 'private', basic: 615000 }] }, R);
  // 615000 - 205000 = 410000 taxable → 10,000 × 10% = 1,000 → min tax 5,000
  assert.strictEqual(r.slabIncome, 410000);
  assert.strictEqual(r.regularTax, 5000);
});
test('rebate: lowest of 3% income, 10% investment, cap', function () {
  var r = E.compute({ profile: {}, jobs: [{ type: 'private', basic: 1500000 }], investments: { dps: 200000, sanchaypatra: 100000 } }, R);
  // taxable 10,00,000; DPS capped at 1,20,000 → eligible 2,20,000 → 10% = 22,000; 3% of income = 30,000
  assert.strictEqual(r.rebate.eligible, 220000);
  assert.strictEqual(r.rebate.amount, 22000);
});
test('rent: 25% standard deduction for residential', function () {
  var r = E.compute({ profile: {}, rentals: [{ annualRent: 240000 }] }, R);
  assert.strictEqual(r.rent.net, 180000);
});
test('listed share gain under 50 lakh is exempt', function () {
  var r = E.compute({ profile: {}, capitalGains: [{ kind: 'listed_share', gain: 300000 }] }, R);
  assert.strictEqual(r.exemptIncome, 300000);
  assert.strictEqual(r.totalTax, 0);
});
test('government pay scale: only basic and festival are taxable', function () {
  var r = E.compute({ profile: {}, jobs: [{ type: 'govt', basic: 300000, houseRent: 150000, medical: 18000, festival: 50000 }] }, R);
  assert.strictEqual(r.employment.taxable, 350000);
  assert.strictEqual(r.employment.exempt, 168000);
});
test('timing: July filing gets 5% incentive, February filing pays extra', function () {
  var base = { profile: {}, jobs: [{ type: 'private', basic: 1500000 }] };
  var july = E.compute(Object.assign({}, base, { filingDate: '2026-07-20' }), R);
  var feb = E.compute(Object.assign({}, base, { filingDate: '2027-02-10' }), R);
  assert.ok(july.timing.amount < 0);
  assert.ok(feb.timing.amount >= 3000);
});

test('rent: advance rent, land revenue and 50% ownership share (Schedule 2)', function () {
  var r = E.compute({ profile: {}, rentals: [{ annualRent: 300000, advanceRent: 20000, landRevenue: 2000, municipalTax: 8000, sharePct: 50 }] }, R);
  // 3,20,000 − 25% (80,000) − 10,000 = 2,30,000 → অর্ধেক 1,15,000
  assert.strictEqual(r.rent.items[0].fullNet, 230000);
  assert.strictEqual(r.rent.net, 115000);
});
test('business: net profit from Schedule 4 parts, TDS counted as paid', function () {
  var b = { grossProfit: 900000, expenses: 300000, badDebt: 20000, openingCapital: 500000, drawings: 400000, withTds: true, tds: 30000 };
  var r = E.compute({ profile: {}, business: b }, R);
  assert.strictEqual(r.business, 580000);
  assert.strictEqual(E.businessClosingCapital(b), 680000);
  assert.strictEqual(r.paid, 30000);
});
test('business: older answers with only net profit still work', function () {
  var r = E.compute({ profile: {}, business: { netProfit: 250000 } }, R);
  assert.strictEqual(r.business, 250000);
});

console.log(failures ? '\n' + failures + ' test(s) failed' : '\nAll tests passed');
process.exit(failures ? 1 : 0);
