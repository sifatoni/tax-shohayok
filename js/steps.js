/*
 * প্রশ্নের ধাপগুলো। প্রতিটি ধাপে এক বিষয়ের প্রশ্ন, সহজ বাংলায়।
 *
 * ঘরের ধরন (type):
 *   choice  – বড় বোতাম থেকে একটা বাছাই
 *   yesno   – হ্যাঁ / না
 *   multi   – একাধিক বাছাই (প্রতিটা অপশন আলাদা true/false)
 *   money   – টাকা। period বলে দেয় কোন সময়ের: 'year' (সারা বছরে মোট, ডিফল্ট),
 *             'balance' (৩০ জুন ২০২৬ তারিখে যা ছিল; সম্পদ/দেনা ধাপে ডিফল্ট), 'prev' (৩০ জুন ২০২৫)
 *   monthly – মাসিক টাকা; বছরের হিসাব = মাসিক × মাস (monthsKey বা ১২)
 *   flex    – টাকা + কতদিন পরপর (freqs: week/month/quarter/half/year) + কতবার; বছরের মোট key তে।
 *             def (ফাংশনও হতে পারে), countDefault, legacy (পুরোনো মাসিক key), linkTo (পাশের ঘরের সময়কাল)
 *   int, text, date
 *   list    – একই রকম কয়েকটা জিনিস (যেমন একাধিক চাকরি)
 *   info    – শুধু লেখা
 * key ডট দিয়ে লেখা পথ (যেমন 'profile.gender')। list এর ভেতরের key সেই জিনিসের নিজের।
 */
(function (root) {
  'use strict';
  var R = root.TAX_RULES;

  function has(s, k) { return !!(s.sources && s.sources[k]); }

  var yes = [{ v: true, l: 'হ্যাঁ' }, { v: false, l: 'না' }];
  // কতদিন পরপর টাকা আসে/যায় (flex ঘরের বিকল্প): মাসিক, ত্রৈমাসিক, ষাণ্মাসিক, বার্ষিক
  var ALL4 = ['month', 'quarter', 'half', 'year'];

  var STEPS = [
    {
      id: 'welcome', custom: 'welcome', title: 'স্বাগতম'
    },

    // ───── পরিচয় ─────
    {
      id: 'about', group: 'পরিচয়', title: 'আপনার সম্পর্কে',
      speak: 'প্রথমে আপনার সম্পর্কে কয়েকটা প্রশ্ন।',
      fields: [
        { key: 'profile.name', type: 'text', label: 'আপনার নাম (ঐচ্ছিক)', help: 'শুধু আপনার প্রিন্ট করা কাগজে দেখানোর জন্য। এটা কোথাও পাঠানো হয় না।' },
        {
          key: 'profile.gender', type: 'choice', label: 'আপনি কে?', options: [
            { v: 'male', l: 'পুরুষ' }, { v: 'female', l: 'নারী' }, { v: 'third', l: 'তৃতীয় লিঙ্গ' }
          ]
        },
        { key: 'profile.dob', type: 'date', label: 'জন্মতারিখ', help: 'জাতীয় পরিচয়পত্রে যা আছে। ৬৫ বছর বা তার বেশি হলে করমুক্ত সীমা বেশি।' }
      ]
    },
    {
      id: 'special', group: 'পরিচয়', title: 'বিশেষ সুবিধা আছে কি?',
      speak: 'এগুলোর কোনোটা আপনার জন্য সত্য হলে কর কম লাগতে পারে।',
      fields: [
        { key: 'profile.disabled', type: 'yesno', label: 'আপনি কি প্রতিবন্ধী (সরকারি সনদ আছে)?', options: yes },
        { key: 'profile.warWounded', type: 'yesno', label: 'আপনি নিজে কি গেজেটভুক্ত যুদ্ধাহত মুক্তিযোদ্ধা বা গেজেটভুক্ত আহত জুলাই যোদ্ধা?', help: 'বাবা-মা মুক্তিযোদ্ধা হলে এই সুবিধা সন্তান পান না।', options: yes },
        { key: 'profile.parentOfDisabled', type: 'yesno', label: 'আপনার কি প্রতিবন্ধী সন্তান আছে?', help: 'স্বামী-স্ত্রী দুজনেই করদাতা হলে শুধু একজন এই সুবিধা নেবেন।', options: yes }
      ]
    },
    {
      id: 'status', group: 'পরিচয়', title: 'আরও কয়েকটা কথা',
      fields: [
        { key: 'profile.newTaxpayer', type: 'yesno', label: 'এটা কি আপনার জীবনের প্রথম রিটার্ন?', options: yes },
        { key: 'profile.govtEmployee', type: 'yesno', label: 'আপনি কি সরকারি চাকরি করেন (জাতীয় বেতন স্কেলে)?', help: 'নিয়োগপত্রে "জাতীয় বেতন স্কেল" লেখা না থাকলে "না" দিন। প্রকল্পের চাকরি সাধারণত বেসরকারি ধরা হয়।', options: yes },
        { key: 'profile.shareholderDirector', type: 'yesno', label: 'আপনি কি কোনো কোম্পানির শেয়ারহোল্ডার পরিচালক?', options: yes },
        { key: 'profile.spouseTaxpayer', type: 'yesno', label: 'আপনার স্বামী/স্ত্রীর কি নিজের TIN আছে?', help: 'না থাকলে তাঁর সম্পদ (যেমন গয়না) আপনার সম্পদের তালিকায় দেখাতে হবে।', options: yes }
      ]
    },
    {
      id: 'location', group: 'পরিচয়', title: 'আপনার প্রধান আয় কোন এলাকায়?',
      speak: 'আপনার কর্মস্থল বা ব্যবসা কোন এলাকায়? বাসার ঠিকানা নয়।',
      fields: [
        {
          key: 'profile.location', type: 'choice', label: 'কর্মস্থল / ব্যবসার এলাকা (বাসা নয়)',
          options: R.locations.map(function (l) { return { v: l.id, l: l.bn, icon: 'pin' }; })
        }
      ]
    },

    // ───── আয় ─────
    {
      id: 'sources', group: 'আয়', title: 'আপনি কোথা থেকে টাকা পেয়েছেন?',
      speak: '১ জুলাই ২০২৫ থেকে ৩০ জুন ২০২৬ এর মধ্যে আপনি কোথা কোথা থেকে টাকা পেয়েছেন? যতগুলো সত্য, সবগুলোতে চাপ দিন।',
      help: 'সময়: ' + R.incomeYearBn + '। যতগুলো সত্য, সবগুলো বাছুন।',
      fields: [
        {
          key: 'sources', type: 'multi', options: [
            { k: 'job', l: 'চাকরির বেতন', icon: 'briefcase' },
            { k: 'rent', l: 'বাড়ি/দোকান ভাড়া', icon: 'home' },
            { k: 'agri', l: 'কৃষি (ধান, মাছ, ফল)', icon: 'sprout' },
            { k: 'business', l: 'ব্যবসা বা পেশা (দোকান, ডাক্তার, উকিল, ফ্রিল্যান্সিং)', icon: 'store' },
            { k: 'financial', l: 'নিজের নামে সঞ্চয়পত্র/ব্যাংক সুদ/শেয়ারের লভ্যাংশ', icon: 'landmark' },
            { k: 'capital', l: 'শেয়ার, জমি বা ফ্ল্যাট বিক্রি করে লাভ', icon: 'trending' },
            { k: 'other', l: 'অন্যান্য আয় (সম্মানী, কমিশন)', icon: 'plus' },
            { k: 'gift', l: 'উপহার/সাহায্য (মা-বাবা, আত্মীয়ের কাছ থেকে)', icon: 'gift' }
          ]
        },
        { type: 'info', text: 'মা-বাবার নামে কেনা সঞ্চয়পত্রের মুনাফার ভাগ আপনি পেলে সেটা আপনার আয় নয়, "উপহার"। ঋণ নিলে সেটা আয় নয়, পরে "দেনা" অংশে লিখবেন।' }
      ]
    },
    {
      id: 'jobs', group: 'আয়', title: 'চাকরির বেতন', when: function (s) { return has(s, 'job'); },
      speak: 'বেতনের কাগজ বা পে-স্লিপ দেখে মাসিক অঙ্ক লিখুন। বছরের হিসাব আমরা করে দেব।',
      help: 'পে-স্লিপ দেখে **মাসিক** অঙ্ক লিখুন। বছর বদলের মাঝে চাকরি বদলালে প্রতিটি চাকরি আলাদা যোগ করুন।',
      fields: [{
        key: 'jobs', type: 'list', itemLabel: 'চাকরি', addLabel: '+ আরেকটি চাকরি যোগ করুন', min: 1,
        fields: [
          { key: 'employer', type: 'text', label: 'প্রতিষ্ঠানের নাম' },
          { key: 'designation', type: 'text', label: 'আপনার পদবি' },
          {
            key: 'type', type: 'choice', label: 'বেতন কোন ধরনের?', options: [
              { v: 'private', l: 'বেসরকারি / প্রকল্প' }, { v: 'govt', l: 'সরকারি বেতন স্কেল' }
            ]
          },
          { key: 'ibas', type: 'yesno', label: 'বেতন কি iBAS++ এর মাধ্যমে আসে?', options: yes, when: function (it) { return it.type === 'govt'; } },
          { key: 'months', type: 'int', unit: 'মাস', label: 'এই আয়বছরে কত মাস এখানে চাকরি করেছেন?', help: 'জুলাই ২০২৫ থেকে জুন ২০২৬ এর মধ্যে। পুরো বছর হলে ১২।', def: 12, min: 1, max: 12 },
          { key: 'basicM', type: 'monthly', label: 'মূল বেতন', monthsKey: 'months' },
          { key: 'houseRentM', type: 'monthly', label: 'বাড়িভাড়া ভাতা', monthsKey: 'months' },
          { key: 'medicalM', type: 'monthly', label: 'চিকিৎসা ভাতা', monthsKey: 'months' },
          { key: 'conveyanceM', type: 'monthly', label: 'যাতায়াত ভাতা', monthsKey: 'months' },
          { key: 'leaveM', type: 'monthly', label: 'ছুটি ভাতা / LFA (থাকলে)', monthsKey: 'months' },
          { key: 'otherM', type: 'monthly', label: 'অন্যান্য ভাতা (থাকলে)', monthsKey: 'months' },
          { key: 'festival', type: 'money', label: 'উৎসব বোনাস (এই সময়ে মোট কত পেয়েছেন)', help: 'যেমন দুই ঈদে ১৪,০০০ + ১৪,০০০ হলে ২৮,০০০ লিখুন।' },
          {
            key: 'tds', type: 'flex', freqs: ['month', 'year'], def: 'year', countDefault: function (it) { return it.months || 12; },
            countLabel: 'কত মাস কর কাটা হয়েছে?',
            label: 'প্রতিষ্ঠান বেতন থেকে কর কেটে থাকলে কত?', help: 'মাসে মাসে কাটলে "মাসিক" বেছে প্রতি মাসের অঙ্ক লিখুন। না কাটলে খালি রাখুন।'
          }
        ]
      }]
    },
    {
      id: 'rentals', group: 'আয়', title: 'বাড়ি/দোকান ভাড়ার আয়', when: function (s) { return has(s, 'rent'); },
      fields: [{
        key: 'rentals', type: 'list', itemLabel: 'বাড়ি/দোকান', addLabel: '+ আরেকটি যোগ করুন', min: 1,
        fields: [
          { key: 'address', type: 'text', label: 'ঠিকানা / বিবরণ' },
          { key: 'commercial', type: 'yesno', label: 'এটা কি দোকান/অফিস (বাণিজ্যিক)?', options: yes },
          { key: 'months', type: 'int', unit: 'মাস', label: 'কত মাস ভাড়া পেয়েছেন?', def: 12, min: 1, max: 12 },
          { key: 'rentM', type: 'monthly', label: 'ভাড়া', monthsKey: 'months' },
          { key: 'advanceRent', type: 'money', label: 'অগ্রিম ভাড়া নিয়েছেন (এই বছরে, থাকলে)' },
          {
            key: 'sharePct', type: 'int', unit: '%', def: 100, min: 1, max: 100,
            label: 'বাড়িতে আপনার মালিকানার অংশ কত?', help: 'একা মালিক হলে ১০০। ভাইবোন মিলে মালিক হলে নিজের অংশ (যেমন ৫০)।'
          },
          { key: 'loanInterest', type: 'money', label: 'এই বাড়ির ঋণের সুদ দিয়েছেন' },
          { key: 'municipalTax', type: 'money', label: 'পৌর কর / হোল্ডিং ট্যাক্স' },
          { key: 'landRevenue', type: 'money', label: 'ভূমি রাজস্ব (খাজনা)' },
          { key: 'insurance', type: 'money', label: 'বীমা প্রিমিয়াম' },
          { key: 'tds', type: 'money', label: 'ভাড়াটিয়া কর কেটে রেখে থাকলে মোট কত?' }
        ]
      }]
    },
    {
      id: 'agri', group: 'আয়', title: 'কৃষি আয়', when: function (s) { return has(s, 'agri'); },
      help: 'কৃষি আয়ের নিয়ম জটিল ও শর্তসাপেক্ষ। এখানে মোটামুটি হিসাব দেখাচ্ছি, চূড়ান্ত হিসাব পোর্টাল করবে।',
      fields: [
        { key: 'agriculture.nature', type: 'text', label: 'কী ধরনের কৃষি? (যেমন ধান, মাছ চাষ, ফলের বাগান)' },
        { key: 'agriculture.income', type: 'money', label: 'বছরে ফসল/মাছ/ফল বিক্রি করে মোট কত পেয়েছেন?' },
        { key: 'agriculture.cost', type: 'money', label: 'চাষের খরচ মোট কত (বীজ, সার, মজুরি)?' }
      ]
    },
    {
      id: 'business', group: 'আয়', title: 'ব্যবসা বা পেশার আয়', when: function (s) { return has(s, 'business'); },
      help: 'রিটার্ন ফর্মের "তফসিল ৪" অনুযায়ী প্রশ্ন। হিসাবের খাতা দেখে লিখুন। জটিল হলে একজন আয়কর আইনজীবীর সাহায্য নিন।',
      fields: [
        { key: 'business.name', type: 'text', label: 'ব্যবসা/পেশার নাম' },
        { key: 'business.nature', type: 'text', label: 'কী ধরনের ব্যবসা/পেশা? (যেমন মুদি দোকান, ডাক্তারি, ফ্রিল্যান্সিং)' },
        { key: 'business.address', type: 'text', label: 'ব্যবসার ঠিকানা' },
        {
          key: 'business.withTds', type: 'yesno', options: yes,
          label: 'এই আয় থেকে কি কেউ কর কেটে রেখেছে? (যেমন আইনজীবী/পরামর্শকের ফি থেকে)'
        },
        { key: 'business.tds', type: 'money', label: 'মোট কত কর কেটেছে?', when: function (s) { return !!(s.business && s.business.withTds); } },
        { type: 'info', text: '**আয়-খরচ** (পুরো বছরের মোট)' },
        { key: 'business.turnover', type: 'money', label: 'মোট বিক্রি / মোট আয় (টার্নওভার)' },
        { key: 'business.grossProfit', type: 'money', label: 'মোট লাভ (বিক্রি − মাল কেনার দাম)', help: 'সেবা/পেশা হলে মোট আয়ই লিখুন।' },
        { key: 'business.expenses', type: 'money', label: 'দোকান ভাড়া, বেতন, বিদ্যুৎ, পরিবহন ইত্যাদি সব খরচ' },
        { key: 'business.badDebt', type: 'money', label: 'আদায় হবে না এমন বাকি (থাকলে)' },
        { type: 'info', text: '**ব্যবসার হিসাব** (৩০ জুন ২০২৬ তারিখে)' },
        { key: 'business.cashBank', type: 'money', period: 'balance', label: 'ব্যবসার নগদ ও ব্যাংক' },
        { key: 'business.inventory', type: 'money', period: 'balance', label: 'মজুদ মাল (স্টক)' },
        { key: 'business.fixedAssets', type: 'money', period: 'balance', label: 'আসবাব, যন্ত্রপাতি, গাড়ি (ব্যবসার)' },
        { key: 'business.otherAssets', type: 'money', period: 'balance', label: 'পাওনা ও অন্যান্য সম্পদ' },
        { key: 'business.openingCapital', type: 'money', period: 'prev', label: 'বছরের শুরুতে মূলধন (১ জুলাই ২০২৫)' },
        { key: 'business.drawings', type: 'money', label: 'বছরে সংসারের জন্য ব্যবসা থেকে তুলেছেন' },
        { key: 'business.liabilities', type: 'money', period: 'balance', label: 'ব্যবসার দেনা (সরবরাহকারী, ঋণ)' }
      ]
    },
    {
      id: 'financial', group: 'আয়', title: 'সঞ্চয়পত্র, ব্যাংক সুদ, লভ্যাংশ', when: function (s) { return has(s, 'financial'); },
      help: 'শুধু **আপনার নিজের নামে** থাকা বিনিয়োগ। ব্যাংক/ডাকঘরের "মুনাফা ও উৎসে কর কর্তনের সনদ" দেখে লিখুন।',
      fields: [{
        key: 'financial', type: 'list', itemLabel: 'বিনিয়োগ', addLabel: '+ আরেকটি যোগ করুন', min: 1,
        fields: [
          {
            key: 'kind', type: 'choice', label: 'কোনটা?', options: [
              { v: 'sanchaypatra', l: 'সঞ্চয়পত্র' }, { v: 'bank', l: 'ব্যাংক সঞ্চয়ী হিসাবের সুদ' },
              { v: 'fdr', l: 'এফডিআর / মেয়াদি আমানত' }, { v: 'dividend', l: 'শেয়ারের লভ্যাংশ' }, { v: 'other', l: 'অন্য' }
            ]
          },
          {
            key: 'gross', type: 'flex', freqs: ALL4, when: function (it) { return !!it.kind; },
            // ধরন দেখে সাধারণ সময়কাল আগে থেকে বাছা: পরিবার সঞ্চয়পত্র মাসিক, ব্যাংক সুদ ছয় মাস পরপর
            def: function (it) { return { sanchaypatra: 'month', bank: 'half' }[it.kind] || 'year'; },
            label: 'মুনাফা কত পেয়েছেন? (কর কাটার আগে)',
            help: 'সনদে বছরের মোট থাকলে "বার্ষিক" বেছে মোটটা লিখুন। প্রতিবারের অঙ্ক জানলে সেটার সময় বেছে নিন।'
          },
          {
            key: 'tds', type: 'flex', linkTo: 'gross', when: function (it) { return !!it.kind; },
            label: 'উৎসে কর কাটা হয়েছে কত?', help: 'সনদে "উৎসে আয়কর কর্তনের পরিমাণ"।'
          },
          // পোর্টালে লাগে: সঞ্চয়পত্রের নম্বর/তারিখ, ব্যাংকের নাম ও হিসাব নম্বর
          { key: 'regNo', type: 'text', label: 'সঞ্চয়পত্রের রেজিস্ট্রেশন নম্বর', help: 'অনলাইনে কেনা হলে পোর্টালের "Import From NSD" দিয়ে নিজে থেকে আসে।', when: function (it) { return it.kind === 'sanchaypatra'; } },
          { key: 'issueDate', type: 'date', label: 'ইস্যুর তারিখ', when: function (it) { return it.kind === 'sanchaypatra'; } },
          { key: 'bankName', type: 'text', label: 'ব্যাংক/প্রতিষ্ঠানের নাম', when: function (it) { return it.kind === 'bank' || it.kind === 'fdr'; } },
          { key: 'account', type: 'text', label: 'হিসাব নম্বর', when: function (it) { return it.kind === 'bank' || it.kind === 'fdr'; } },
          { key: 'company', type: 'text', label: 'কোম্পানির নাম', when: function (it) { return it.kind === 'dividend'; } }
        ]
      }]
    },
    {
      id: 'capital', group: 'আয়', title: 'শেয়ার, জমি বা ফ্ল্যাট বিক্রির লাভ', when: function (s) { return has(s, 'capital'); },
      fields: [{
        key: 'capitalGains', type: 'list', itemLabel: 'বিক্রি', addLabel: '+ আরেকটি যোগ করুন', min: 1,
        fields: [
          {
            key: 'kind', type: 'choice', label: 'কী বিক্রি করেছেন?', options: [
              { v: 'listed_share', l: 'শেয়ারবাজারের শেয়ার' }, { v: 'property', l: 'জমি / ফ্ল্যাট' }, { v: 'other', l: 'অন্য কিছু' }
            ]
          },
          { key: 'gain', type: 'money', label: 'লাভ কত হয়েছে (বিক্রয়মূল্য − কেনার দাম)?' },
          { key: 'heldYears', type: 'int', unit: 'বছর', label: 'কত বছর নিজের কাছে ছিল?', min: 0, max: 100, when: function (it) { return it.kind !== 'listed_share'; } },
          { key: 'taxAtRegistration', type: 'money', label: 'রেজিস্ট্রির সময় কর দিয়েছেন কত?', when: function (it) { return it.kind === 'property'; } }
        ]
      }]
    },
    {
      id: 'otherIncome', group: 'আয়', title: 'অন্যান্য আয়', when: function (s) { return has(s, 'other'); },
      fields: [{
        key: 'otherIncome', type: 'list', itemLabel: 'আয়', addLabel: '+ আরেকটি যোগ করুন', min: 1,
        fields: [
          { key: 'label', type: 'text', label: 'কিসের আয়? (যেমন সম্মানী, কমিশন)' },
          { key: 'amount', type: 'flex', freqs: ALL4, def: 'year', label: 'কত পেয়েছেন?' },
          { key: 'tds', type: 'flex', linkTo: 'amount', label: 'কর কেটে রাখা হয়েছে কত?' }
        ]
      }]
    },
    {
      id: 'receipts', group: 'আয়', title: 'উপহার ও সাহায্য', when: function (s) { return has(s, 'gift'); },
      help: 'উপহারে কর লাগে না, কিন্তু টাকা কোথা থেকে এলো তা দেখাতে রিটার্নে লিখতে হয়।',
      fields: [{
        key: 'receipts', type: 'list', itemLabel: 'উপহার', addLabel: '+ আরেকটি যোগ করুন', min: 1,
        fields: [
          { key: 'from', type: 'text', label: 'কার কাছ থেকে? (যেমন মা, বাবা)' },
          { key: 'desc', type: 'text', label: 'কী বাবদ? (যেমন মায়ের নামের সঞ্চয়পত্রের মুনাফার ভাগ)' },
          { key: 'amount', type: 'flex', freqs: ALL4, def: 'year', label: 'কত পেয়েছেন?', help: 'প্রতি মাসে পেলে "মাসিক" বেছে মাসের অঙ্ক লিখুন; একসাথে পেলে "বার্ষিক" বেছে মোটটা লিখুন।' }
        ]
      }]
    },

    // ───── বিনিয়োগ ─────
    {
      id: 'investments', group: 'বিনিয়োগ', title: 'এই বছরে কোথাও টাকা জমিয়েছেন?',
      speak: 'জুলাই ২০২৫ থেকে জুন ২০২৬ এর মধ্যে এগুলোতে যত টাকা জমা দিয়েছেন তা লিখুন। এতে কর কমতে পারে।',
      help: 'শুধু এই আয়বছরে জমা দেওয়া টাকা (মোট জমা নয়)। না থাকলে খালি রেখে এগিয়ে যান।',
      fields: [
        {
          key: 'investments.dps', type: 'flex', freqs: ['week', 'month', 'year'], def: 'month', label: 'ডিপিএস কিস্তি',
          help: 'জানুয়ারি থেকে শুরু হলে "কতবার" ঘরে ৬ লিখুন। একাধিক ডিপিএস হলে কিস্তিগুলো যোগ করে লিখুন। বছরে সর্বোচ্চ ১,২০,০০০ টাকা পর্যন্ত গণ্য হয়।'
        },
        { key: 'investments.sanchaypatra', type: 'money', label: 'নতুন সঞ্চয়পত্র/বন্ড কিনেছেন' },
        { key: 'investments.lifeInsurance', type: 'flex', freqs: ALL4, def: 'year', label: 'জীবনবিমার প্রিমিয়াম' },
        { key: 'investments.providentFund', type: 'flex', freqs: ['month', 'year'], def: 'month', label: 'প্রভিডেন্ট ফান্ডে নিজের ও প্রতিষ্ঠানের জমা' },
        { key: 'investments.shares', type: 'money', label: 'শেয়ার / মিউচুয়াল ফান্ড কিনেছেন' },
        { key: 'investments.pension', type: 'flex', freqs: ALL4, def: 'month', label: 'সর্বজনীন পেনশন স্কিমে জমা' },
        { key: 'investments.zakat', type: 'money', label: 'অনুমোদিত যাকাত ফান্ডে দান' },
        { key: 'investments.donation', type: 'money', label: 'অনুমোদিত প্রতিষ্ঠানে দান' }
      ]
    },

    // ───── সম্পদ ─────
    {
      id: 'cash', group: 'সম্পদ', title: '৩০ জুন ২০২৬ তারিখে টাকা কোথায় ছিল?',
      speak: '৩০ জুন ২০২৬ তারিখে আপনার ব্যাংকে আর হাতে কত টাকা ছিল?',
      help: 'ব্যাংক স্টেটমেন্টে ৩০ জুন ২০২৬ এর ব্যালান্স দেখুন। বিকাশ/নগদেও টাকা থাকলে একটা "হিসাব" হিসেবে যোগ করুন।',
      fields: [
        {
          key: 'assets.bankAccounts', type: 'list', itemLabel: 'ব্যাংক হিসাব', addLabel: '+ আরেকটি ব্যাংক হিসাব', min: 0,
          fields: [
            { key: 'bank', type: 'text', label: 'ব্যাংকের নাম' },
            { key: 'account', type: 'text', label: 'হিসাব নম্বর (পোর্টালে লাগবে, এখানে ঐচ্ছিক)' },
            { key: 'balance', type: 'money', label: '৩০ জুন ২০২৬ এর ব্যালান্স' }
          ]
        },
        { key: 'assets.cash', type: 'money', label: 'হাতে নগদ টাকা' }
      ]
    },
    {
      id: 'savings', group: 'সম্পদ', title: 'জমানো টাকা ও বিনিয়োগ (৩০ জুন ২০২৬)',
      help: 'মোট জমা অঙ্ক লিখুন (শুধু এই বছরেরটা নয়)। নিজের নামে যা আছে।',
      fields: [
        { key: 'assets.sanchaypatra', type: 'money', label: 'সঞ্চয়পত্র (মূল টাকা)' },
        { key: 'assets.dps', type: 'money', label: 'ডিপিএস-এ মোট জমা' },
        { key: 'assets.fdr', type: 'money', label: 'এফডিআর / মেয়াদি আমানত' },
        { key: 'assets.shares', type: 'money', label: 'শেয়ার / মিউচুয়াল ফান্ড (কেনা দামে)' },
        { key: 'assets.providentFund', type: 'money', label: 'প্রভিডেন্ট ফান্ডে জমা' },
        { key: 'assets.loanGiven', type: 'money', label: 'কাউকে ধার দিয়েছেন (ফেরত পাবেন)' }
      ]
    },
    {
      id: 'property', group: 'সম্পদ', title: 'জমি, বাড়ি, ফ্ল্যাট',
      help: 'কেনার দাম + রেজিস্ট্রি খরচ লিখুন, বর্তমান বাজারদর নয়। না থাকলে খালি রেখে এগিয়ে যান।',
      fields: [
        {
          key: 'assets.nonAgriProperty', type: 'list', itemLabel: 'বাড়ি/ফ্ল্যাট/প্লট', addLabel: '+ বাড়ি/ফ্ল্যাট/প্লট যোগ করুন', min: 0,
          fields: [
            { key: 'desc', type: 'text', label: 'বিবরণ ও ঠিকানা' },
            { key: 'inCityCorp', type: 'yesno', label: 'সিটি কর্পোরেশন এলাকায়?', options: yes },
            { key: 'value', type: 'money', label: 'কেনার দাম + খরচ' }
          ]
        },
        {
          key: 'assets.agriProperty', type: 'list', itemLabel: 'কৃষিজমি', addLabel: '+ কৃষিজমি যোগ করুন', min: 0,
          fields: [
            { key: 'desc', type: 'text', label: 'বিবরণ (মৌজা, পরিমাণ)' },
            { key: 'value', type: 'money', label: 'কেনার দাম + খরচ' }
          ]
        }
      ]
    },
    {
      id: 'things', group: 'সম্পদ', title: 'গাড়ি, গয়না, আসবাব',
      help: 'স্বামী/স্ত্রীর নিজের TIN না থাকলে তাঁর গয়নাও এখানে লিখুন। উপহার পাওয়া জিনিসের দাম ধরুন পাওয়ার সময়ের আনুমানিক দাম।',
      fields: [
        {
          key: 'assets.cars', type: 'list', itemLabel: 'গাড়ি', addLabel: '+ গাড়ি যোগ করুন', min: 0,
          fields: [
            { key: 'desc', type: 'text', label: 'ধরন ও রেজিস্ট্রেশন নম্বর' },
            { key: 'value', type: 'money', label: 'কেনার দাম + রেজিস্ট্রেশন খরচ' }
          ]
        },
        {
          key: 'assets.gold', type: 'list', itemLabel: 'গয়না', addLabel: '+ সোনা/গয়না যোগ করুন', min: 0,
          fields: [
            {
              key: 'owner', type: 'choice', label: 'কার?', options: [{ v: 'self', l: 'নিজের' }, { v: 'spouse', l: 'স্বামী/স্ত্রীর' }]
            },
            {
              key: 'how', type: 'choice', label: 'কীভাবে পেয়েছেন?', options: [
                { v: 'gift', l: 'উপহার' }, { v: 'purchase', l: 'কিনেছি' }, { v: 'inherit', l: 'উত্তরাধিকার' }
              ]
            },
            { key: 'qty', type: 'int', unit: 'ভরি', label: 'পরিমাণ (ভরি)', min: 0, max: 1000 },
            { key: 'value', type: 'money', label: 'দাম (কেনা/পাওয়ার সময়ের)' }
          ]
        },
        { key: 'assets.furniture', type: 'money', label: 'আসবাবপত্র ও ইলেকট্রনিক্স (টিভি, ফ্রিজ ইত্যাদি) মোট' },
        { key: 'assets.otherAssets', type: 'money', label: 'অন্য দামি সম্পদ' },
        { key: 'assets.outsideBD', type: 'money', label: 'বিদেশে সম্পদ' }
      ]
    },

    // ───── দেনা ─────
    {
      id: 'liabilities', group: 'দেনা', title: '৩০ জুন ২০২৬ তারিখে আপনার দেনা',
      speak: '৩০ জুন ২০২৬ তারিখে কারো কাছে বা ব্যাংকে কত টাকা ঋণ বাকি ছিল?',
      fields: [
        { key: 'liabilities.bankLoan', type: 'money', label: 'ব্যাংক/প্রতিষ্ঠানের ঋণ বাকি' },
        {
          key: 'liabilities.personalLoans', type: 'list', itemLabel: 'ব্যক্তিগত ঋণ', addLabel: '+ কারো কাছ থেকে নেওয়া ঋণ', min: 0,
          fields: [
            { key: 'lender', type: 'text', label: 'যার কাছ থেকে নিয়েছেন তাঁর নাম' },
            { key: 'purpose', type: 'text', label: 'কী কাজে নিয়েছেন?' },
            { key: 'amount', type: 'money', label: '৩০ জুন ২০২৬ এ কত বাকি ছিল?' }
          ]
        }
      ]
    },
    {
      id: 'prior', group: 'দেনা', title: 'গত বছরের নিট সম্পদ',
      speak: 'গত বছরের রিটার্নে আপনার নিট সম্পদ কত দেখানো ছিল?',
      help: 'গত বছরের রিটার্নের IT-10B অংশে "Net Wealth at the Last Date of this Financial Year" লাইনে পাবেন। পোর্টালে Tax Record → Return থেকে গত বছরের রিটার্ন খুলুন। প্রথম রিটার্ন হলে ৩০ জুন ২০২৫ এ যা ছিল (সম্পদ − দেনা) আনুমানিক লিখুন।',
      fields: [
        { key: 'priorReturnNW', type: 'money', period: 'prev', label: 'গত বছরের রিটার্নে নিট সম্পদ' },
        { type: 'info', text: 'কোনো সম্পদ (যেমন গয়না, আসবাব) জুলাই ২০২৫ এর আগে থেকেই ছিল কিন্তু গত বছরের রিটার্নে লেখা হয়নি? তাহলে নিচে যোগ করুন। এতে এবারের হিসাব মিলবে।' },
        {
          key: 'priorOmitted', type: 'list', itemLabel: 'বাদ পড়া সম্পদ', addLabel: '+ বাদ পড়া সম্পদ যোগ করুন', min: 0,
          fields: [
            { key: 'desc', type: 'text', label: 'কী? (যেমন স্ত্রীর ৩ ভরি সোনা)' },
            { key: 'value', type: 'money', period: 'prev', label: 'দাম' }
          ]
        }
      ]
    },

    // ───── খরচ ─────
    {
      id: 'expenses', group: 'খরচ', title: 'সংসারের খরচ',
      speak: 'মোটামুটি কত খরচ হয়? মাসিক অঙ্ক লিখুন। বাজার সাপ্তাহিক হলে সাপ্তাহিক বেছে নিন। বছরের হিসাব আমরা করব।',
      help: 'পুরো পরিবারের মোটামুটি গড় খরচ। বাজার সপ্তাহে সপ্তাহে হলে "সাপ্তাহিক" বেছে নিন।',
      fields: [
        { key: 'expenses.food', type: 'flex', freqs: ['week', 'month'], def: 'month', legacy: 'foodM', label: 'খাবার/বাজার, কাপড়, দৈনন্দিন জিনিস' },
        { key: 'expenses.accommodationM', type: 'monthly', label: 'বাসা ভাড়া (নিজের বাড়ি হলে খালি)' },
        { key: 'expenses.transportOther', type: 'flex', freqs: ['week', 'month'], def: 'month', legacy: 'transportOtherM', label: 'যাতায়াত (বাস, রিকশা, সিএনজি)' },
        { key: 'expenses.driverFuelM', type: 'monthly', label: 'নিজের গাড়ির চালক, তেল, মেরামত' },
        { key: 'expenses.electricityM', type: 'monthly', label: 'বিদ্যুৎ বিল' },
        { key: 'expenses.gasWaterM', type: 'monthly', label: 'গ্যাস, পানি, ময়লা' },
        { key: 'expenses.phoneInternetM', type: 'monthly', label: 'মোবাইল, ইন্টারনেট, ডিশ' },
        { key: 'expenses.homeSupportM', type: 'monthly', label: 'গৃহকর্মী ও অন্যান্য সংসার খরচ' },
        { key: 'expenses.educationM', type: 'monthly', label: 'সন্তানের পড়াশোনা' }
      ]
    },
    {
      id: 'specialExpenses', group: 'খরচ', title: 'বছরে একবার বা বড় খরচ',
      help: 'এই আয়বছরের মোট অঙ্ক লিখুন।',
      fields: [
        { key: 'expenses.festival', type: 'money', label: 'ঈদ/পূজা/উৎসবের খরচ' },
        { key: 'expenses.travel', type: 'money', label: 'বেড়ানো (দেশে/বিদেশে)' },
        { key: 'expenses.philanthropy', type: 'money', label: 'দান-খয়রাত' },
        { key: 'expenses.otherSpecial', type: 'money', label: 'বিয়ে, অনুষ্ঠান বা অন্য বিশেষ খরচ' },
        { key: 'expenses.other', type: 'money', label: 'চিকিৎসা, সন্তান জন্ম, অন্য খরচ (বছরে মোট)' },
        { key: 'expenses.loanInterest', type: 'flex', freqs: ['month', 'year'], def: 'year', label: 'ঋণের সুদ দিয়েছেন' },
        { key: 'outflows.giftsGiven', type: 'money', label: 'কাউকে বড় অঙ্কের টাকা উপহার দিয়েছেন' },
        { key: 'payments.advanceTax', type: 'money', label: 'অগ্রিম কর (Advance Tax) জমা দিয়ে থাকলে মোট কত?', help: 'সাধারণত শুধু যাদের আগের বছরের আয় ১০ লাখের বেশি। না দিলে খালি রাখুন।' }
      ]
    },

    { id: 'review', custom: 'review', title: 'হিসাব মিলছে কি না' },
    { id: 'result', custom: 'result', title: 'আপনার কর' },
    { id: 'guide', custom: 'guide', title: 'পোর্টালে কী লিখবেন' }
  ];

  root.STEPS = STEPS;
})(window);
