/*
 * কর হিসাবের ইঞ্জিন। কোনো UI নেই, শুধু হিসাব। ব্রাউজার ও Node দুই জায়গাতেই চলে।
 *
 * সব টাকার অঙ্ক বছরের মোট হিসাবে আসে (মাসিক → বার্ষিক রূপান্তর UI করে)।
 * ফলাফলে পোর্টালের সাথে মেলানোর জন্য প্রতিটি মধ্যবর্তী অঙ্ক রাখা হয়।
 */
(function (root) {
  'use strict';

  function n(x) {
    if (x === null || x === undefined || x === '') return 0;
    var v = Number(x);
    return isFinite(v) ? v : 0;
  }
  function sum(list, fn) {
    return (list || []).reduce(function (acc, item) { return acc + n(fn ? fn(item) : item); }, 0);
  }
  function round(x) { return Math.round(n(x)); }

  // ৩০ জুন (আয়বছরের শেষ দিন) তারিখে বয়স
  function ageAt(dob, onDate) {
    if (!dob) return null;
    var b = new Date(dob), d = new Date(onDate);
    if (isNaN(b)) return null;
    var age = d.getFullYear() - b.getFullYear();
    var m = d.getMonth() - b.getMonth();
    if (m < 0 || (m === 0 && d.getDate() < b.getDate())) age--;
    return age;
  }

  function thresholdFor(profile, R) {
    var t = R.threshold;
    var age = ageAt(profile.dob, R.incomeYearEnd);
    var reasons = [];
    var value = t.general;
    reasons.push('সাধারণ করদাতা');
    function bump(v, why) { if (v > value) { value = v; reasons = [why]; } }
    if (profile.gender === 'female') bump(t.womenOrSenior, 'নারী করদাতা');
    if (age !== null && age >= t.seniorAge) bump(t.womenOrSenior, t.seniorAge + ' বছর বা তার বেশি বয়স');
    if (profile.gender === 'third') bump(t.disabledOrThirdGender, 'তৃতীয় লিঙ্গ');
    if (profile.disabled) bump(t.disabledOrThirdGender, 'প্রতিবন্ধী');
    if (profile.warWounded) bump(t.warWoundedFighter, 'গেজেটভুক্ত যুদ্ধাহত মুক্তিযোদ্ধা / আহত জুলাই যোদ্ধা');
    if (profile.parentOfDisabled) {
      value += t.parentOfDisabledExtra;
      reasons.push('প্রতিবন্ধী সন্তানের অভিভাবক (+' + t.parentOfDisabledExtra + ')');
    }
    return { value: value, reasons: reasons, age: age };
  }

  function slabTax(income, threshold, R) {
    var rest = Math.max(0, income - threshold);
    var tax = 0, rows = [];
    for (var i = 0; i < R.slabs.length && rest > 0; i++) {
      var s = R.slabs[i];
      var part = Math.min(rest, s.width);
      var t = part * s.rate;
      rows.push({ amount: part, rate: s.rate, tax: t });
      tax += t;
      rest -= part;
    }
    return { tax: tax, rows: rows };
  }

  // একটি চাকরির বার্ষিক মোট
  function jobTotal(job) {
    return n(job.basic) + n(job.houseRent) + n(job.medical) + n(job.conveyance) +
      n(job.festival) + n(job.arrear) + n(job.noboborsho) + sum(job.others, function (o) { return o.amount; });
  }

  function employment(jobs, R) {
    jobs = jobs || [];
    var privateTotal = 0, govtTotal = 0, govtTaxable = 0, tds = 0;
    jobs.forEach(function (j) {
      var total = jobTotal(j);
      tds += n(j.tds);
      if (j.type === 'govt') {
        govtTotal += total;
        govtTaxable += R.employment.govtTaxableParts.reduce(function (a, k) { return a + n(j[k]); }, 0);
      } else {
        privateTotal += total;
      }
    });
    var privateExempt = Math.min(privateTotal * R.employment.privateExemptFraction, R.employment.privateExemptCap);
    var govtExempt = govtTotal - govtTaxable;
    var total = privateTotal + govtTotal;
    var exempt = round(privateExempt + govtExempt);
    return {
      total: round(total),
      exempt: exempt,
      taxable: round(total) - exempt,
      tds: round(tds),
      hasGovt: govtTotal > 0
    };
  }

  function rent(props, R) {
    // রিটার্ন ফর্মের তফসিল ২: ভাড়া + অগ্রিম ভাড়া − মেরামত (২৫/৩০%) − কর, খাজনা, সুদ, বীমা; তারপর নিজের মালিকানার অংশ
    var items = (props || []).map(function (p) {
      var gross = n(p.annualRent) + n(p.advanceRent);
      var std = gross * (p.commercial ? R.rent.standardDeductionCommercial : R.rent.standardDeductionResidential);
      var other = n(p.loanInterest) + n(p.municipalTax) + n(p.landRevenue) + n(p.insurance);
      var full = Math.max(0, round(gross - std - other));
      var share = p.sharePct == null || p.sharePct === '' ? 100 : Math.min(100, Math.max(0, n(p.sharePct)));
      return { gross: gross, standard: round(std), other: other, fullNet: full, share: share, net: round(full * share / 100), tds: n(p.tds) };
    });
    return {
      items: items,
      gross: sum(items, function (i) { return i.gross; }),
      net: sum(items, function (i) { return i.net; }),
      tds: sum(items, function (i) { return i.tds; })
    };
  }

  // রিটার্ন ফর্মের তফসিল ৪: নিট লাভ = মোট লাভ − খরচ − অনাদায়ী বাকি।
  // পুরোনো উত্তরে শুধু netProfit থাকতে পারে, তখন সেটাই।
  function businessNet(b) {
    b = b || {};
    var hasParts = b.grossProfit != null && b.grossProfit !== '';
    if (!hasParts) return n(b.netProfit);
    return n(b.grossProfit) - n(b.expenses) - n(b.badDebt);
  }
  function businessClosingCapital(b) {
    b = b || {};
    if (b.openingCapital == null || b.openingCapital === '') return n(b.capital);
    return n(b.openingCapital) + businessNet(b) - n(b.drawings);
  }

  function capitalGains(items, R) {
    var C = R.capitalGains;
    var listed = (items || []).filter(function (i) { return i.kind === 'listed_share'; });
    var others = (items || []).filter(function (i) { return i.kind !== 'listed_share'; });
    var listedGain = sum(listed, function (i) { return i.gain; });
    var res = { exempt: 0, slabIncome: 0, reducedRateIncome: 0, reducedRateTax: 0, paidAtSource: 0 };
    if (listedGain > 0) {
      if (listedGain <= C.listedShareExemptUpTo) {
        res.exempt += listedGain;
      } else {
        res.reducedRateIncome += listedGain;
        res.reducedRateTax += listedGain * C.listedShareRate;
      }
    }
    others.forEach(function (i) {
      var gain = n(i.gain);
      if (gain <= 0) return;
      if (n(i.heldYears) > C.longTermYears) {
        var regTax = n(i.taxAtRegistration);
        res.reducedRateIncome += gain;
        res.reducedRateTax += Math.max(gain * C.longTermRate, regTax);
        res.paidAtSource += regTax;
      } else {
        res.slabIncome += gain;
        res.paidAtSource += n(i.taxAtRegistration);
      }
    });
    res.reducedRateTax = round(res.reducedRateTax);
    return res;
  }

  function rebate(investments, slabIncome, grossSlabTax, R) {
    var inv = investments || {};
    var caps = R.rebate.caps;
    var lines = {
      dps: Math.min(n(inv.dps), caps.dps),
      sanchaypatra: n(inv.sanchaypatra),
      lifeInsurance: n(inv.lifeInsurance),
      providentFund: n(inv.providentFund),
      shares: n(inv.shares),
      mutualFund: n(inv.mutualFund),
      pension: n(inv.pension),
      zakat: n(inv.zakat),
      donation: n(inv.donation),
      other: n(inv.other)
    };
    var eligible = Object.keys(lines).reduce(function (a, k) { return a + lines[k]; }, 0);
    var byIncome = slabIncome * R.rebate.incomeFraction;
    var byInvestment = eligible * R.rebate.investmentFraction;
    var amount = Math.min(byIncome, byInvestment, R.rebate.cap, grossSlabTax);
    return {
      eligible: round(eligible),
      lines: lines,
      byIncome: round(byIncome),
      byInvestment: round(byInvestment),
      amount: round(Math.max(0, amount))
    };
  }

  function assetsTotal(a) {
    a = a || {};
    return n(a.businessCapital) +
      sum(a.nonAgriProperty, function (x) { return x.value; }) +
      sum(a.agriProperty, function (x) { return x.value; }) +
      n(a.sanchaypatra) + n(a.dps) + n(a.fdr) + n(a.shares) + n(a.loanGiven) + n(a.providentFund) + n(a.otherInvestment) +
      sum(a.cars, function (x) { return x.value; }) +
      sum(a.gold, function (x) { return x.value; }) +
      n(a.furniture) + n(a.otherAssets) +
      sum(a.bankAccounts, function (x) { return x.balance; }) +
      n(a.cash) + n(a.otherDeposits) + n(a.outsideBD);
  }

  function liabilitiesTotal(l) {
    l = l || {};
    return n(l.bankLoan) + sum(l.personalLoans, function (x) { return x.amount; }) + n(l.otherLoan);
  }

  function expenseTotals(e) {
    e = e || {};
    var transport = n(e.driverFuel) + n(e.transportOther);
    var household = n(e.electricity) + n(e.gasWater) + n(e.phoneInternet) + n(e.homeSupport);
    var special = n(e.festival) + n(e.travel) + n(e.philanthropy) + n(e.otherSpecial);
    var lifestyle = n(e.food) + n(e.accommodation) + transport + household + n(e.education) + special + n(e.other);
    return { transport: transport, household: household, special: special, lifestyle: lifestyle };
  }

  function surcharge(netWealth, carCount, tax, R) {
    var rate = 0;
    for (var i = 0; i < R.netWealthSurcharge.length; i++) {
      if (netWealth > R.netWealthSurcharge[i].above) { rate = R.netWealthSurcharge[i].rate; break; }
    }
    if (n(carCount) > 1) rate = Math.max(rate, R.surchargeMultipleCars);
    return { rate: rate, amount: round(tax * rate) };
  }

  function timingAdjustment(tax, filingDate, R) {
    if (!tax || tax <= 0) return { kind: 'none', amount: 0 };
    var m = new Date(filingDate || Date.now()).getMonth() + 1;
    var T = R.timing;
    if (T.incentive.months.indexOf(m) >= 0) {
      return { kind: 'incentive', amount: -round(Math.min(tax * T.incentive.rate, T.incentive.max)) };
    }
    for (var i = 0; i < T.additional.length; i++) {
      var a = T.additional[i];
      if (a.months.indexOf(m) >= 0) return { kind: 'additional', amount: round(Math.max(tax * a.rate, a.min)) };
    }
    return { kind: 'none', amount: 0 };
  }

  function compute(data, R) {
    data = data || {};
    var profile = data.profile || {};
    var emp = employment(data.jobs, R);
    var rnt = rent(data.rentals, R);
    var agriNet = Math.max(0, n(data.agriculture && data.agriculture.income) - n(data.agriculture && data.agriculture.cost));
    var business = businessNet(data.business);
    var financialGross = sum(data.financial, function (f) { return f.gross; });
    var financialTds = sum(data.financial, function (f) { return f.tds; });
    var otherIncome = sum(data.otherIncome, function (o) { return o.amount; });
    var otherTds = sum(data.otherIncome, function (o) { return o.tds; });
    var cg = capitalGains(data.capitalGains, R);

    var slabIncome = emp.taxable + rnt.net + agriNet + business + financialGross + otherIncome + cg.slabIncome;
    var totalIncomeShown = slabIncome + cg.reducedRateIncome;
    var exemptIncome = emp.exempt + cg.exempt;

    var th = thresholdFor(profile, R);
    var slab = slabTax(slabIncome, th.value, R);
    var reb = rebate(data.investments, slabIncome, slab.tax, R);
    var afterRebate = Math.max(0, round(slab.tax) - reb.amount);

    var aboveThreshold = slabIncome > th.value;
    var minTax = 0;
    if (aboveThreshold || !R.minimumTax.onlyAboveThreshold) {
      minTax = profile.newTaxpayer ? R.minimumTax.newTaxpayer : R.minimumTax.existing;
    }
    var regularTax = Math.max(afterRebate, minTax);
    var taxBeforeSurcharge = regularTax + cg.reducedRateTax;

    var assets = round(assetsTotal(data.assets));
    var liabilities = round(liabilitiesTotal(data.liabilities));
    var netWealth = assets - liabilities;
    var sur = surcharge(netWealth, (data.assets && data.assets.cars || []).length, taxBeforeSurcharge, R);
    var totalTax = taxBeforeSurcharge + sur.amount;
    var timing = timingAdjustment(totalTax, data.filingDate, R);
    var payable = Math.max(0, totalTax + timing.amount);

    var advanceTax = n(data.payments && data.payments.advanceTax);
    var businessTds = n(data.business && data.business.withTds ? data.business.tds : 0);
    var paid = emp.tds + rnt.tds + financialTds + otherTds + businessTds + cg.paidAtSource + advanceTax;
    var net = payable - paid;

    // সম্পদ-দায়-খরচ মেলানো (পোর্টালের Assets & Liabilities পেজের Summary এর মতো)
    var exp = expenseTotals(data.expenses);
    var taxPaidInYear = n(data.expenses && data.expenses.taxPaidOverride !== undefined && data.expenses.taxPaidOverride !== ''
      ? data.expenses.taxPaidOverride : paid);
    var expenseAndTax = exp.lifestyle + taxPaidInYear + n(data.expenses && data.expenses.loanInterest) + n(data.expenses && data.expenses.envSurcharge);
    var receipts = sum(data.receipts, function (r) { return r.amount; });
    var otherOutflow = n(data.outflows && data.outflows.loss) + n(data.outflows && data.outflows.giftsGiven);
    var priorNW = n(data.priorNetWealth);
    var sources = totalIncomeShown + exemptIncome + receipts;
    var changeNW = netWealth - priorNW;
    var totalOutflow = changeNW + expenseAndTax + otherOutflow;
    var difference = round(sources - totalOutflow);

    var it10bReasons = [];
    if (profile.govtEmployee || emp.hasGovt) it10bReasons.push('সরকারি কর্মচারী');
    if (assets > R.it10bMandatory.grossWealthAbove) it10bReasons.push('মোট সম্পদ ৫০ লাখ টাকার বেশি');
    if ((data.assets && data.assets.cars || []).length > 0) it10bReasons.push('গাড়ি আছে');
    if ((data.assets && data.assets.nonAgriProperty || []).some(function (p) { return p.inCityCorp; })) it10bReasons.push('সিটি কর্পোরেশন এলাকায় বাড়ি/ফ্ল্যাট/জমি');
    if (n(data.assets && data.assets.outsideBD) > 0) it10bReasons.push('বিদেশে সম্পদ');
    if (profile.shareholderDirector) it10bReasons.push('কোম্পানির শেয়ারহোল্ডার পরিচালক');

    return {
      threshold: th,
      employment: emp,
      rent: rnt,
      agricultureNet: agriNet,
      business: business,
      financialGross: financialGross,
      otherIncome: otherIncome,
      capitalGains: cg,
      slabIncome: round(slabIncome),
      totalIncomeShown: round(totalIncomeShown),
      exemptIncome: round(exemptIncome),
      slab: { tax: round(slab.tax), rows: slab.rows },
      rebate: reb,
      afterRebate: afterRebate,
      aboveThreshold: aboveThreshold,
      minimumTax: minTax,
      regularTax: regularTax,
      surcharge: sur,
      totalTax: totalTax,
      timing: timing,
      payable: payable,
      paid: round(paid),
      advanceTax: advanceTax,
      netPayable: Math.max(0, round(net)),
      refundable: Math.max(0, round(-net)),
      assets: assets,
      liabilities: liabilities,
      netWealth: netWealth,
      priorNetWealth: priorNW,
      changeNetWealth: changeNW,
      expenses: exp,
      taxPaidInYear: round(taxPaidInYear),
      expenseAndTax: round(expenseAndTax),
      receipts: round(receipts),
      otherOutflow: round(otherOutflow),
      sources: round(sources),
      totalOutflow: round(totalOutflow),
      difference: difference,
      it10bMandatoryReasons: it10bReasons,
      it10bRecommended: it10bReasons.length > 0 || receipts > 0 || liabilities > 0 ||
        expenseAndTax > (totalIncomeShown + exemptIncome)
    };
  }

  var api = {
    compute: compute,
    thresholdFor: thresholdFor,
    slabTax: slabTax,
    jobTotal: jobTotal,
    ageAt: ageAt,
    expenseTotals: expenseTotals,
    businessNet: businessNet,
    businessClosingCapital: businessClosingCapital,
    assetsTotal: assetsTotal,
    liabilitiesTotal: liabilitiesTotal
  };
  root.TaxEngine = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
