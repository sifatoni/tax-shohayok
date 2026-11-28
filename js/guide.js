/*
 * etaxnbr.gov.bd পোর্টালের প্রতিটি পেজের জন্য ঘরভিত্তিক নির্দেশিকা তৈরি করে।
 *
 * verified: true  = পেজটা আসল পোর্টালে (করবর্ষ ২০২৬-২৭) দেখে মিলিয়ে বানানো।
 * verified: false = পেজটা এখনো দেখা হয়নি; ঘরের নাম আইন/ফর্ম থেকে অনুমান।
 *
 * row: { label: পোর্টালের ঘরের নাম, bn: বাংলায় মানে, value: যা দেখাবে,
 *        copy: কপি করার লেখা (ইংরেজি সংখ্যা, কমা ছাড়া) বা null, kind }
 * kind: 'type' লিখুন | 'select' বাছুন | 'tick' টিক দিন | 'leave' খালি/যেমন আছে | 'check' মিলিয়ে দেখুন
 */
(function (root) {
  'use strict';
  var Bn = root.Bn, R = root.TAX_RULES;

  // পোর্টালে ইংরেজি সংখ্যায় টাইপ করতে হয়, তাই বড় করে ইংরেজি, নিচে ছোট করে বাংলায়
  function money(v) { return { value: Bn.plain(v), copy: Bn.plain(v), sub: Bn.tk(v) }; }
  function row(label, bn, kind, value, copy, sub) {
    if (copy && copy === value && /^\d+$/.test(copy)) sub = sub || Bn.tk(Number(copy));
    return { label: label, bn: bn, kind: kind, value: value, copy: copy === undefined ? null : copy, sub: sub || null };
  }
  function moneyRow(label, bn, v) {
    if (!v) return row(label, bn, 'leave', 'খালি রাখুন');
    var m = money(v);
    return row(label, bn, 'type', m.value, m.copy);
  }
  function yn(b) { return b ? 'Yes' : 'No'; }
  function sum(list, k) { return (list || []).reduce(function (a, x) { return a + (Number(x[k]) || 0); }, 0); }

  function build(state, data, res) {
    var p = data.profile || {};
    var src = state.sources || {};
    var pages = [];
    var loc = R.locations.find(function (l) { return l.id === p.location; });
    var investTotal = res.rebate.eligible;
    var hasCars = (data.assets.cars || []).length > 0;
    var hasCityProperty = (data.assets.nonAgriProperty || []).some(function (x) { return x.inCityCorp; });
    var submitIt10b = res.it10bMandatoryReasons.length > 0 || res.it10bRecommended;

    // ১. Assessment
    pages.push({
      id: 'assessment', title: 'পেজ ১: Assessment (শুরুর পেজ)', verified: true,
      intro: 'লগইন করে বাঁ দিকের "Regular e-Return" এ ক্লিক করুন। ওপরে Assessment Year "' + R.taxYear + '" আছে কি না দেখুন।',
      rows: [
        row('Return Scheme', 'রিটার্নের ধরন', 'check', 'Self'),
        row('Assessment Year', 'করবর্ষ', 'check', R.taxYear),
        row('Income Year', 'আয়বছর', 'check', '01-07-2025 থেকে 30-06-2026'),
        row('Resident Status', 'বাসিন্দা', 'select', 'Resident'),
        row('Any income which is fully exempted from tax?', 'সম্পূর্ণ করমুক্ত আয়', 'select', res.capitalGains.exempt > 0 ? 'Yes' : 'No'),
        row('Any taxable income in the income year?', 'করযোগ্য আয় আছে?', 'select', res.totalIncomeShown > 0 ? 'Yes' : 'No'),
        row('Income from Employment', 'চাকরির আয়', src.job ? 'tick' : 'leave', src.job ? '✔ টিক দিন' : 'খালি রাখুন'),
        row('Income from Rent', 'ভাড়ার আয়', src.rent ? 'tick' : 'leave', src.rent ? '✔ টিক দিন' : 'খালি রাখুন'),
        row('Income from Agriculture', 'কৃষি আয়', src.agri ? 'tick' : 'leave', src.agri ? '✔ টিক দিন' : 'খালি রাখুন'),
        row('Income from Business or Profession', 'ব্যবসা/পেশা', src.business ? 'tick' : 'leave', src.business ? '✔ টিক দিন' : 'খালি রাখুন'),
        row('Capital Gains', 'বিক্রির লাভ', src.capital ? 'tick' : 'leave', src.capital ? '✔ টিক দিন' : 'খালি রাখুন'),
        row('Income from Financial Assets', 'সঞ্চয়পত্র/সুদ (নিজের নামে)', src.financial ? 'tick' : 'leave', src.financial ? '✔ টিক দিন' : 'খালি রাখুন'),
        row('Income from Other Sources', 'অন্যান্য আয়', src.other ? 'tick' : 'leave', src.other ? '✔ টিক দিন' : 'খালি রাখুন'),
        row('Partner / AoP / Outside Bangladesh / Spouse or Minor Children / Voluntary Disclosure', 'বাকি সব ঘর', 'leave', 'খালি রাখুন')
      ],
      after: 'নিচে ডান দিকে "Save & Continue" চাপুন।',
      warn: src.gift ? 'উপহার বা মা-বাবার নামের সঞ্চয়পত্রের ভাগ "Financial Assets" নয়। ওটা পরে "Other Receipts" এ যাবে।' : null
    });

    // ২. Additional Information
    var addRows = [
      row('Location of Main Source of Income', 'আয়ের প্রধান এলাকা', 'select', loc ? loc.portal : 'আপনার কর্মস্থলের এলাকা'),
      row('War-wounded Gazetted Freedom Fighter / Wounded Gazetted July Fighter', 'যুদ্ধাহত মুক্তিযোদ্ধা/জুলাই যোদ্ধা', p.warWounded ? 'tick' : 'leave', p.warWounded ? '✔ টিক দিন' : 'খালি রাখুন'),
      row('Person with Disability/Third Gender', 'প্রতিবন্ধী/তৃতীয় লিঙ্গ', (p.disabled || p.gender === 'third') ? 'tick' : 'leave', (p.disabled || p.gender === 'third') ? '✔ টিক দিন' : 'খালি রাখুন'),
      row('Claim Benefit as a Parent/Legal Guardian of a Person with Disability', 'প্রতিবন্ধী সন্তানের অভিভাবক', p.parentOfDisabled ? 'tick' : 'leave', p.parentOfDisabled ? '✔ টিক দিন' : 'খালি রাখুন'),
      row('Claim tax rebate for investment?', 'বিনিয়োগে কর ছাড় চান?', 'select', res.rebate.amount > 0 ? 'Yes' : 'No'),
      row('Do you have any donation under 6th Schedule Part-2?', 'বিশেষ দান', 'select', 'No'),
      row('Gross Wealth over 50,00,000?', 'মোট সম্পদ ৫০ লাখের বেশি?', 'select', yn(res.assets > 5000000)),
      row('Own Motor Car?', 'গাড়ি আছে?', 'select', yn(hasCars)),
      row('Own Offshore Property?', 'বিদেশে সম্পদ?', 'select', yn(Number(data.assets.outsideBD) > 0)),
      row('Shareholder director of a company?', 'কোম্পানির পরিচালক?', 'select', yn(p.shareholderDirector)),
      row('Have any House Property?', 'বাড়ি/ফ্ল্যাট আছে?', 'select', yn(hasCityProperty || (data.assets.nonAgriProperty || []).length > 0))
    ];
    if (res.it10bMandatoryReasons.length === 0) {
      addRows.push(row('IT10B may not be mandatory. Still want to submit?', 'সম্পদ বিবরণী স্বেচ্ছায় দেবেন?', 'select',
        submitIt10b ? 'Yes' : 'No'));
      if (!submitIt10b) addRows.push(moneyRow('Amount of Gross Wealth', 'মোট সম্পদ', res.assets));
    }
    pages.push({
      id: 'additional', title: 'পেজ ২: Additional Information', verified: true,
      intro: 'আগে থেকে কিছু ঘরে "Yes" বসানো থাকে। প্রতিটি ঘর মিলিয়ে নিন।',
      rows: addRows,
      after: 'সব ঠিক থাকলে "Save & Continue"।',
      warn: submitIt10b && res.it10bMandatoryReasons.length === 0
        ? 'সম্পদ বিবরণী (IT-10B) আপনার জন্য বাধ্যতামূলক নয়, তবুও "Yes" দিন: ঋণ, উপহার বা আয়ের চেয়ে বেশি খরচ থাকলে এতে টাকার উৎস রিটার্নেই পরিষ্কার থাকে।'
        : (res.it10bMandatoryReasons.length ? 'আপনার জন্য সম্পদ বিবরণী বাধ্যতামূলক: ' + res.it10bMandatoryReasons.join(', ') + '।' : null)
    });

    // ৩. চাকরি
    (data.jobs || []).forEach(function (j, i) {
      var typeLabel = j.type === 'govt'
        ? (j.ibas ? 'Government Pay Scale (Payment through iBAS++)' : 'Government Pay Scale (Payment not through iBAS++)')
        : 'Private/Other than Government Pay Scale';
      var rows = [
        row('Employment Type', 'চাকরির ধরন', 'select', typeLabel),
        row('Name of the Employer', 'প্রতিষ্ঠানের নাম', 'type', j.employer || '(প্রতিষ্ঠানের নাম)', j.employer || null),
        row('Designation', 'পদবি', 'type', j.designation || '(আপনার পদবি)', j.designation || null),
        row('Shareholder Director', '', 'leave', 'টিক দেবেন না'),
        moneyRow('Basic Salary', 'মূল বেতন (' + Bn.toBn(j.months) + ' মাস)', j.basic),
        moneyRow('House Rent Allowance', 'বাড়িভাড়া ভাতা', j.houseRent),
        moneyRow('Medical Allowance', 'চিকিৎসা ভাতা', j.medical),
        moneyRow('Conveyance Allowance', 'যাতায়াত ভাতা', j.conveyance),
        moneyRow('Festival Bonus', 'উৎসব বোনাস', j.festival)
      ];
      (j.others || []).forEach(function (o) {
        if (!o.amount) return;
        var m = money(o.amount);
        rows.push(row('Add More → ' + (o.label === 'Leave Allowance' ? 'Leave Allowance' : 'Other, If Any (Give Detail)'),
          o.label === 'Leave Allowance' ? 'ছুটি ভাতা / LFA' : 'অন্যান্য ভাতা (Description: Others)', 'type', m.value, m.copy));
      });
      rows.push(row('Non-Cash Benefits', 'বিনামূল্যে বাসা/গাড়ি', 'leave', 'সব খালি রাখুন (না পেলে)'));
      pages.push({
        id: 'job' + i, title: 'পেজ ৩' + (data.jobs.length > 1 ? '.' + Bn.toBn(i + 1) : '') + ': Income from Employment — ' + (j.employer || 'চাকরি ' + Bn.toBn(i + 1)),
        verified: j.type !== 'govt',
        intro: i === 0 ? 'প্রথম চাকরির তথ্য এখানে।' : 'ওপরের ডান দিকের "Add Employment" চেপে নতুন চাকরি যোগ করুন।',
        rows: rows,
        after: 'অঙ্কগুলো পুরো আয়বছরের মোট, মাসিক নয়। প্রতিটি চাকরি লিখে "Save Draft" চাপুন।',
        warn: j.type === 'govt' ? 'সরকারি বেতন স্কেলের পেজ আমরা এখনো দেখিনি; ঘরের নাম আলাদা হতে পারে। পোর্টালের স্ক্রিনশট পাঠালে হালনাগাদ করব।' : null
      });
    });
    if ((data.jobs || []).length) {
      pages.push({
        id: 'jobsum', title: 'চাকরি: Employment Summary মিলিয়ে নিন', verified: true,
        intro: 'আগে প্রতিটি চাকরিতে "Save Draft" চাপুন, তারপর "Employment Summary" ট্যাব খুলুন। আগে না চাপলে সব ০ দেখায়।',
        rows: [
          row('Total Amount', 'মোট বেতন', 'check', Bn.tk(res.employment.total)),
          row('Tax Exempted Amount', 'করমুক্ত অংশ', 'check', Bn.tk(res.employment.exempt)),
          row('Taxable Amount', 'করযোগ্য', 'check', Bn.tk(res.employment.taxable))
        ],
        after: 'মিললে "Continue" চাপুন।'
      });
    }

    // ৩খ. অন্য আয় (পেজগুলো এখনো যাচাই হয়নি)
    if (src.rent) {
      pages.push({
        id: 'rent', title: 'Income from Rent', verified: false,
        intro: 'Income Details পেজে ওপরের "Income from Rent" ট্যাব। প্রথমে "Property Type" বাছুন; আরেকটি বাড়ি থাকলে "Add Another Property"; শেষে "Rent Summary" মিলিয়ে নিন। ভেতরের ঘরের নাম এখনো আমরা দেখিনি।',
        rows: (data.rentals || []).reduce(function (acc, r, i) {
          return acc.concat([
            row('Property ' + (i + 1), r.address || '', 'check', r.commercial ? 'বাণিজ্যিক' : 'আবাসিক'),
            moneyRow('Annual rent / Gross rent', 'বছরের মোট ভাড়া', r.annualRent),
            moneyRow('Interest on loan', 'ঋণের সুদ', r.loanInterest),
            moneyRow('Municipal / land tax', 'পৌর/ভূমি কর', r.municipalTax),
            moneyRow('Insurance premium', 'বীমা', r.insurance),
            moneyRow('Tax deducted at source', 'কেটে রাখা কর', r.tds)
          ]);
        }, []),
        after: 'মেরামত ইত্যাদির জন্য ২৫% (বাণিজ্যিক হলে ৩০%) পোর্টাল নিজে বাদ দেবে। আমাদের হিসাবে নিট ভাড়া আয় ' + Bn.tk(res.rent.net) + '।'
      });
    }
    if (src.agri) {
      pages.push({
        id: 'agri', title: 'Income from Agriculture', verified: false,
        rows: [moneyRow('Sale of crops / Gross income', 'বিক্রি থেকে মোট আয়', data.agriculture.income), moneyRow('Cost of production', 'চাষের খরচ', data.agriculture.cost)]
      });
    }
    if (src.business) {
      pages.push({
        id: 'business', title: 'Income from Business or Profession', verified: false,
        intro: 'ব্যবসার হিসাব জটিল হলে একজন আয়কর আইনজীবীর সাহায্য নিন।',
        rows: [
          row('Name of business', 'ব্যবসার নাম', 'type', data.business.name || '', data.business.name || null),
          moneyRow('Turnover / Gross receipts', 'মোট বিক্রি', data.business.turnover),
          moneyRow('Net profit', 'নিট লাভ', data.business.netProfit)
        ]
      });
    }
    if (src.financial) {
      pages.push({
        id: 'financial', title: 'Income from Financial Assets', verified: false,
        intro: 'সনদ দেখে মুনাফা (কর কাটার আগে) আর কাটা কর আলাদা ঘরে লিখুন।',
        rows: (data.financial || []).reduce(function (acc, f) {
          var name = { sanchaypatra: 'Savings Certificate (সঞ্চয়পত্র)', bank: 'Bank Interest', fdr: 'FDR / Term Deposit', dividend: 'Dividend', other: 'Other' }[f.kind] || 'Other';
          return acc.concat([moneyRow(name + ' — Gross profit', 'মোট মুনাফা', f.gross), moneyRow(name + ' — Tax deducted', 'কাটা কর', f.tds)]);
        }, [])
      });
    }
    if (src.capital) {
      pages.push({
        id: 'capital', title: 'Capital Gains', verified: false,
        rows: (data.capitalGains || []).map(function (c) {
          var name = { listed_share: 'Listed securities', property: 'Land / Building', other: 'Other capital asset' }[c.kind];
          var m = money(c.gain);
          return row(name, 'লাভ', 'type', m.value, m.copy);
        }),
        after: res.capitalGains.exempt > 0 ? 'শেয়ারবাজারের লাভ ৫০ লাখের নিচে হলে করমুক্ত। আমাদের হিসাবে করমুক্ত: ' + Bn.tk(res.capitalGains.exempt) + '।' : null
      });
    }
    if (src.other) {
      pages.push({
        id: 'other', title: 'Income from Other Sources', verified: false,
        rows: (data.otherIncome || []).map(function (o) { var m = money(o.amount); return row(o.label || 'Other', 'অন্যান্য আয়', 'type', m.value, m.copy); })
      });
    }
    if (res.rebate.amount > 0) {
      // ক্যাটাগরির নাম NBR-এর eReturn User Manual (2025) ও আয়কর নির্দেশিকা ২০২৬-২৭ এর স্ক্রিনশট থেকে
      var L = res.rebate.lines;
      var govtPf = p.govtEmployee || (data.jobs || []).some(function (j) { return j.type === 'govt'; });
      pages.push({
        id: 'rebate', title: 'Rebate (বিনিয়োগে কর ছাড়)', verified: true,
        intro: 'ওপরের "Rebate" ট্যাব। যে ধরনের বিনিয়োগ আছে তার ঘরে টিক দিলে অঙ্ক লেখার জায়গা খোলে। এই আয়বছরে যত টাকা জমা দিয়েছেন সেটা লিখুন।',
        rows: [
          moneyRow('Life Insurance Premium', 'জীবনবিমার প্রিমিয়াম', L.lifeInsurance),
          moneyRow('Deposit Pension Scheme (DPS)', 'ডিপিএস (বছরে সর্বোচ্চ ১,২০,০০০ গণ্য)', L.dps),
          moneyRow('Approved Sanchayapatra & Other Govt. Securities', 'নতুন কেনা সঞ্চয়পত্র/বন্ড', L.sanchaypatra),
          moneyRow('Unit Certificate/Mutual Fund/ETF/Joint Investment Scheme', 'মিউচুয়াল ফান্ড', L.mutualFund),
          moneyRow('Listed Stocks or Shares', 'শেয়ার', L.shares),
          moneyRow(govtPf ? 'General Provident Fund (GPF)' : 'Recognized Provident Fund (RPF)', 'প্রভিডেন্ট ফান্ড', L.providentFund),
          moneyRow('Zakat Fund (Under Zakat Fund Management ACT 2023)', 'যাকাত', L.zakat),
          moneyRow('Universal Pension Scheme', 'সর্বজনীন পেনশন', L.pension),
          moneyRow('Others', 'অনুমোদিত দান ও অন্যান্য', L.donation + L.other),
          row('Total Actual Investment', 'মোট বিনিয়োগ (নিজে আসবে)', 'check', Bn.tk(res.rebate.eligible))
        ],
        after: 'আমাদের হিসাবে কর ছাড়: ' + Bn.tk(res.rebate.amount) + '। প্রতিটি ঘরের ভেতরের ছোট ঘরগুলো এখনো আমরা দেখিনি।'
      });
    }

    // ৪. Expenditure
    var e = data.expenses;
    pages.push({
      id: 'expenditure', title: 'পেজ ৪: Expenditure (খরচ)', verified: true,
      intro: 'বেগুনি তীর চিহ্নওয়ালা ঘরে ক্লিক করলে ভেতরে ছোট ঘর খোলে; সেখানে লিখতে হয়।',
      rows: [
        row('IT10BB is not mandatory for you. Still want to submit?', 'খরচের বিবরণী দেবেন?', 'select', submitIt10b ? 'Yes' : 'Yes / No (যেকোনো)'),
        moneyRow('Expenses for Food, Clothing and Other Essentials', 'খাবার, কাপড়, দৈনন্দিন', e.food),
        moneyRow('Accommodation Expense', 'বাসা ভাড়া', e.accommodation),
        moneyRow('Auto and Transportation → Driver\'s Salary, Fuel and Maintenance', 'নিজের গাড়ির খরচ', e.driverFuel),
        moneyRow('Auto and Transportation → Other Transportation', 'বাস/রিকশা/সিএনজি', e.transportOther),
        moneyRow('Household and Utility → Electricity', 'বিদ্যুৎ', e.electricity),
        moneyRow('Household and Utility → Gas, Water, Sewer and Garbage', 'গ্যাস, পানি', e.gasWater),
        moneyRow('Household and Utility → Phone, Internet, TV channels and Subscription', 'মোবাইল, ইন্টারনেট', e.phoneInternet),
        moneyRow('Household and Utility → Home-Support Stuff and Other Expenses', 'গৃহকর্মী ইত্যাদি', e.homeSupport),
        moneyRow('Education Expenses', 'পড়াশোনা', e.education),
        moneyRow('Festival And Other Special → Festival, Party, Events', 'উৎসব', e.festival),
        moneyRow('Festival And Other Special → Domestic and Overseas Tour, Holiday, Etc.', 'বেড়ানো', e.travel),
        moneyRow('Festival And Other Special → Philanthropy, Etc', 'দান', e.philanthropy),
        moneyRow('Festival And Other Special → Other Special Expenses', 'বিশেষ খরচ', e.otherSpecial),
        moneyRow('Any Other Expenses', 'চিকিৎসা ও অন্যান্য', e.other),
        moneyRow('Tax, Charges → Payment of Tax at Source & Advance Tax', 'বছরে কাটা/দেওয়া কর', res.taxPaidInYear),
        moneyRow('Interest Payment of Personal Loan', 'ঋণের সুদ', e.loanInterest),
        row('Total Amount of Expense and Tax', 'মোট (নিজে থেকে আসবে)', 'check', Bn.tk(res.expenseAndTax))
      ],
      after: 'মোট মিললে "Save & Continue"।'
    });

    // ৫. Assets & Liabilities
    if (submitIt10b) {
      var a = data.assets, l = data.liabilities;
      var arows = [row('Import and Autofill', 'গত বছরের তথ্য আনা', 'leave', 'চাপবেন না (নিজে লিখুন)')];
      if (data.business && data.business.capital) arows.push(moneyRow('Business Capital', 'ব্যবসার পুঁজি', data.business.capital));
      (a.nonAgriProperty || []).forEach(function (x) { var m = money(x.value); arows.push(row('Non-Agricultural Property', x.desc || 'বাড়ি/ফ্ল্যাট', 'type', m.value, m.copy)); });
      (a.agriProperty || []).forEach(function (x) { var m = money(x.value); arows.push(row('Agricultural Property', x.desc || 'কৃষিজমি', 'type', m.value, m.copy)); });
      // উপ-ঘরের নাম NBR eReturn User Manual (2025) এর স্ক্রিনশট থেকে
      [['sanchaypatra', 'Financial Assets → Sanchayapatra', 'Type of Sanchayapatra · Registration No. · Issue Date · Value'],
        ['dps', 'Financial Assets → DPS', 'মোট জমা'],
        ['fdr', 'Financial Assets → Fixed Deposits, Term Deposits', 'Particulars: FDR/Term Deposit · Name of the Bank · Account No. · Balance Amount'],
        ['shares', 'Financial Assets → Share, Debenture, Bond, Securities, Unit Certificate', 'কেনার দাম'],
        ['providentFund', 'Financial Assets → Provident Fund and Other Fund', 'প্রভিডেন্ট ফান্ডে জমা'],
        ['loanGiven', 'Financial Assets → Loans Given to Others', 'যাকে ধার দিয়েছেন তাঁর নাম ও NID লাগতে পারে']]
        .forEach(function (f) { if (a[f[0]]) { var m = money(a[f[0]]); arows.push(row(f[1], f[2], 'type', m.value, m.copy)); } });
      (a.cars || []).forEach(function (x) { var m = money(x.value); arows.push(row('Motor Car', x.desc || 'গাড়ি', 'type', m.value, m.copy)); });
      (a.gold || []).forEach(function (x) {
        var m = money(x.value);
        arows.push(row('Gold, Diamond, Gems and Other Items',
          'Particulars: Gold · Type of Acquisition: ' + ({ gift: 'Gift', purchase: 'Purchase', inherit: 'Inheritance' }[x.how] || 'Gift') +
          ' · Quantity: ' + (x.qty || '') + ' · Unit: Bhori' + (x.owner === 'spouse' ? ' (স্ত্রী/স্বামীর)' : ''), 'type', m.value, m.copy));
      });
      if (a.furniture) { var fm = money(a.furniture); arows.push(row('Furniture, Equipments and Electronic Items', 'Particulars: Furniture and electronic items · Type: Purchase · Quantity: 1', 'type', fm.value, fm.copy)); }
      if (a.otherAssets) { var om = money(a.otherAssets); arows.push(row('Other Assets of Significant Value', 'অন্য সম্পদ', 'type', om.value, om.copy)); }
      (a.bankAccounts || []).forEach(function (x) {
        var m = money(x.balance);
        arows.push(row('Cash and Fund → Bank account details', 'Type: Bank Account · ' + (x.bank || 'ব্যাংকের নাম') + (x.account ? ' · ' + x.account : ''), 'type', m.value, m.copy));
      });
      if (a.cash) { var cm = money(a.cash); arows.push(row('Cash and Fund → Cash in Hand', 'হাতে নগদ', 'type', cm.value, cm.copy)); }
      if (a.outsideBD) { var ob = money(a.outsideBD); arows.push(row('Asset Outside Bangladesh', 'বিদেশে সম্পদ', 'type', ob.value, ob.copy)); }
      if (l.bankLoan) { var bl = money(l.bankLoan); arows.push(row('Borrowing from Bank or Other Financial Institution', 'ব্যাংক ঋণ', 'type', bl.value, bl.copy)); }
      (l.personalLoans || []).forEach(function (x) {
        var m = money(x.amount);
        arows.push(row('Unsecured Loan', 'Name of the Lender: ' + (x.lender || '—') + ' · Purpose: ' + (x.purpose || '—'), 'type', m.value, m.copy));
      });
      if (res.otherOutflow) { var go = money(res.otherOutflow); arows.push(row('Other Outflow → Gift Donation and Contribution', 'দেওয়া উপহার', 'type', go.value, go.copy)); }
      (data.receipts || []).forEach(function (x) {
        var m = money(x.amount);
        arows.push(row('Sources of Fund → Other Receipts', 'Particulars: Gift from ' + (x.from || '—') + ' · Reference: ' + (x.desc || ''), 'type', m.value, m.copy));
      });
      var pm = money(res.priorNetWealth);
      arows.push(row('Net Wealth at the Last Date of Previous Income Year', 'গত বছরের নিট সম্পদ' + (data.priorOmittedTotal ? ' (বাদ পড়া সম্পদসহ)' : ''), 'type', pm.value, pm.copy));
      arows.push(row('Summary → Gross Wealth', 'মোট সম্পদ', 'check', Bn.tk(res.assets)));
      arows.push(row('Summary → Total Liabilities Outside Business', 'মোট দেনা', 'check', Bn.tk(res.liabilities)));
      arows.push(row('Summary → Net Wealth', 'নিট সম্পদ', 'check', Bn.tk(res.netWealth)));
      arows.push(row('Summary → Source of Fund', 'টাকার উৎস', 'check', Bn.tk(res.sources)));
      arows.push(row('Summary → Difference', 'পার্থক্য', 'check', Bn.tk(res.difference)));
      pages.push({
        id: 'assets', title: 'পেজ ৫: Assets & Liabilities (সম্পদ ও দেনা)', verified: true,
        intro: 'যে ধরনের সম্পদ আছে সেই ঘরে টিক দিলে নিচে লেখার জায়গা খোলে। Value ঘরে সংখ্যা বসানোর পর একবার মিলিয়ে নিন (একটা শূন্য বেশি পড়ে যাওয়া খুব সাধারণ ভুল)।',
        rows: arows,
        after: res.difference === 0 ? 'নিচের Summary-তে Difference ০ হলে "Save & Continue"।' : 'Difference এখনো ০ হয়নি। আগে "হিসাব মিলছে কি না" ধাপে ফিরে ঠিক করুন।',
        warn: data.priorOmittedTotal ? 'গত বছর বাদ পড়া সম্পদ (' + Bn.tk(data.priorOmittedTotal) + ') এখানে গত বছরের নিট সম্পদের সাথে যোগ করা হয়েছে। Comment থাকলে লিখুন: "Includes assets held before 1 July 2025, omitted in previous return".' : null
      });
    }

    // ৬. Tax & Payment
    // আগে কাটা কর (উৎসে কর/AIT) পোর্টালে নিজে থেকে আসে না; eReturn Ledger-এ দাবি করতে হয়।
    // মেনুর নাম NBR eReturn User Manual (2025) থেকে।
    var ledger = [];
    (data.jobs || []).forEach(function (j) {
      if (!j.tds) return;
      var m = money(j.tds);
      ledger.push(row('Claim Source Tax → ' + (j.type === 'govt' && j.ibas ? 'Salary (iBAS++)' : 'Salary (Others)'),
        'বেতন থেকে কাটা কর' + (j.employer ? ' — ' + j.employer : '') + ' · TDS Claim ঘরে লিখে Save', 'type', m.value, m.copy));
    });
    (data.financial || []).forEach(function (f) {
      if (!f.tds) return;
      var m = money(f.tds);
      var menu = { sanchaypatra: 'Sanchayapatra', bank: 'Bank/FI Interest/Profit', fdr: 'Bank/FI Interest/Profit', dividend: 'Dividend' }[f.kind] || 'Others';
      ledger.push(row('Claim Source Tax → ' + menu,
        f.kind === 'sanchaypatra' ? 'Registration Number দিয়ে "Sync From Income" বা "Search" চাপুন, তারপর TDS Claim মিলিয়ে নিন' : 'কাটা কর · TDS Claim ঘরে লিখে Save', 'type', m.value, m.copy));
    });
    var otherTds = sum(data.rentals, 'tds') + sum(data.otherIncome, 'tds');
    if (otherTds) { var om2 = money(otherTds); ledger.push(row('Claim Source Tax → Others', 'ভাড়া/অন্যান্য আয় থেকে কাটা কর', 'type', om2.value, om2.copy)); }
    if (res.advanceTax) { var am = money(res.advanceTax); ledger.push(row('Claim AIT', 'অগ্রিম কর (চালানের তথ্য লাগবে)', 'type', am.value, am.copy)); }
    if (ledger.length) {
      ledger.push(row('Tax Payment Status', 'সব দাবির সারাংশ', 'check', Bn.tk(res.paid)));
      ledger.push(row('Go to eReturn', 'ই-রিটার্নে ফিরে যান', 'check', 'চাপুন'));
      pages.push({
        id: 'ledger', title: 'আগে কাটা কর দাবি করুন (eReturn Ledger)', verified: true,
        intro: 'আপনার কর আগেই কেটে রাখা হয়েছে, কিন্তু পোর্টাল নিজে থেকে তা জানে না। Tax & Payment পেজে "Update Tax Payment Status" চাপুন। নতুন "eReturn LEDGER" পাতায় বাঁ দিকের মেনু থেকে নিচের মতো দাবি করুন। না করলে কর দ্বিগুণ দেখাবে।',
        rows: ledger,
        after: 'সিস্টেম শুধু iBAS++ বেতন, সঞ্চয়পত্র আর গাড়ির AIT নিজে যাচাই করতে পারে; বাকিগুলো পরে কর অফিস যাচাই করবে। কাটা করের সনদ/স্টেটমেন্ট রেখে দিন।'
      });
    }

    pages.push({
      id: 'tax', title: 'পেজ ৬: Tax & Payment (কর)', verified: true,
      intro: 'এই পেজে পোর্টাল নিজেই কর হিসাব করে। নিচের অঙ্কের সাথে মিলিয়ে নিন।',
      rows: [
        row('Income from Employment', 'চাকরির করযোগ্য আয়', 'check', Bn.tk(res.employment.taxable)),
        row('Net Total Income', 'মোট আয়', 'check', Bn.tk(res.totalIncomeShown)),
        row('Tax Exempted Income', 'করমুক্ত আয়', 'check', Bn.tk(res.exemptIncome)),
        row('Total Amount Payable', 'মোট কর', 'check', Bn.tk(res.payable)),
        row('Source Tax', 'আগেই কাটা কর', 'check', Bn.tk(res.paid - res.advanceTax)),
        row('Net Payable', 'এখন দিতে হবে', 'check', Bn.tk(res.netPayable)),
        row('Save (Tax Computation)', 'নীল Save বোতাম', 'check', 'চাপুন'),
        row('Reset Calculation', 'হলুদ বোতাম', 'leave', 'চাপবেন না'),
        row('Update Tax Payment Status', 'আগে কাটা কর দাবি', ledger.length ? 'check' : 'leave',
          ledger.length ? 'চাপুন: আগের ধাপের মতো দাবি করুন (Source Tax ঘরে ' + Bn.tk(res.paid) + ' আসা উচিত)' : 'চাপবেন না (কাটা কর নেই)'),
        row('Pay Now', 'কর পরিশোধ', res.netPayable > 0 ? 'check' : 'leave',
          res.netPayable > 0 ? 'চাপুন: বিকাশ/নগদ/রকেট/কার্ড/ব্যাংক দিয়ে ' + Bn.tk(res.netPayable) + ' দিন' : 'চাপবেন না (কর নেই)')
      ],
      after: 'শেষে "Proceed to online return" চাপুন।',
      warn: 'পোর্টালের অঙ্ক আর এখানের অঙ্ক না মিললে পোর্টালেরটাই চূড়ান্ত। বড় পার্থক্য হলে থেমে কোন ঘরে ভুল হয়েছে খুঁজুন।'
    });

    // ৭. জমা ও কাগজ
    pages.push({
      id: 'submit', title: 'পেজ ৭: Return View → জমা দিন', verified: true,
      intro: 'পুরো রিটার্ন একবার দেখে নিন: নাম, জন্মতারিখ, আয়, সম্পদ, দেনা।',
      rows: [
        row('Submit Return', 'রিটার্ন জমা', 'check', 'সব ঠিক থাকলে চাপুন'),
        row('Tax Record → Acknowledgement', 'প্রাপ্তিস্বীকারপত্র', 'check', 'ডাউনলোড করুন'),
        row('Tax Record → Express Certificate/PSR Verification Request', 'আয়কর সনদ', 'check', 'Total Income, Net Wealth, Paid Tax টিক রেখে Download'),
        row('Tax Record → Return', 'রিটার্নের কপি', 'check', 'ডাউনলোড করুন')
      ],
      after: 'জমা দেওয়ার পর ভুল ধরা পড়লে বাঁ দিকের "Revised Return U/S-180(2)" দিয়ে সংশোধন করা যায় (সাধারণত ১৮০ দিনের মধ্যে)।'
    });

    // প্রতিটি পেজের টাকার অঙ্ক কোন সময়ের, তা স্পষ্ট করে বলে দিই (মাসিক নয়!)
    var YEAR = { kind: 'year', text: 'সব অঙ্ক পুরো বছরের মোট — মাসিক নয়' };
    var PERIOD_BY_ID = {
      jobsum: YEAR, rent: YEAR, agri: YEAR, business: YEAR, financial: YEAR, capital: YEAR, other: YEAR,
      rebate: { kind: 'year', text: 'এই আয়বছরে জমা দেওয়া মোট — মাসিক নয়' },
      expenditure: YEAR,
      assets: { kind: 'balance', text: 'সম্পদ ও দেনা: ৩০ জুন ২০২৬ তারিখে যা ছিল' },
      ledger: { kind: 'year', text: 'পুরো বছরে কাটা মোট কর' },
      tax: { kind: 'year', text: 'পুরো বছরের হিসাব' }
    };
    // যে পেজ লাগবে না সেটা বাদ যায়, তাই ক্রমিক নম্বর এখানে নতুন করে বসাই
    pages.forEach(function (pg, i) {
      pg.title = Bn.toBn(i + 1) + '. ' + pg.title.replace(/^পেজ [^:]+:\s*/, '');
      var jm = /^job(\d+)$/.exec(pg.id);
      if (jm) {
        var months = data.jobs[Number(jm[1])].months;
        pg.period = { kind: 'year', text: months === 12 ? 'সব অঙ্ক পুরো বছরের মোট — মাসিক নয়' : 'সব অঙ্ক এই চাকরির ' + Bn.toBn(months) + ' মাসের মোট — মাসিক নয়' };
      } else if (PERIOD_BY_ID[pg.id]) {
        pg.period = PERIOD_BY_ID[pg.id];
      }
    });
    return pages;
  }

  root.PortalGuide = { build: build };
})(window);
