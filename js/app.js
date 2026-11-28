/* অ্যাপের স্ক্রিন: প্রশ্নোত্তর, হিসাব মেলানো, ফলাফল ও পোর্টাল নির্দেশিকা।
 * সব তথ্য শুধু ব্যবহারকারীর নিজের ফোন/কম্পিউটারের ব্রাউজারে থাকে (localStorage)। */
(function () {
  'use strict';
  const R = window.TAX_RULES, E = window.TaxEngine, Bn = window.Bn, STEPS = window.STEPS, Icon = window.Icon;
  const KEY = 'tax-shohayok-2026-27';
  const app = document.getElementById('app');

  // ধাপগুলোর বড় ভাগ (বাঁ পাশের তালিকা / মোবাইলের অগ্রগতি)
  const GROUPS = [
    { id: 'পরিচয়', icon: 'user' }, { id: 'আয়', icon: 'briefcase' }, { id: 'বিনিয়োগ', icon: 'trending' },
    { id: 'সম্পদ', icon: 'landmark' }, { id: 'দেনা', icon: 'file' }, { id: 'খরচ', icon: 'cart' },
    { id: 'যাচাই', icon: 'scale' }, { id: 'ফলাফল', icon: 'calc' }, { id: 'পোর্টাল', icon: 'external' }
  ];
  const CUSTOM_GROUP = { review: 'যাচাই', result: 'ফলাফল', guide: 'পোর্টাল' };

  // প্রতিটি টাকার ঘর কোন সময়ের: মাসিক, সারা বছরের মোট, নাকি নির্দিষ্ট তারিখের ব্যালান্স
  const PERIOD = {
    month: { cls: 'p-month', icon: 'repeat', badge: 'প্রতি মাসে', unit: 'টাকা/মাস' },
    year: { cls: 'p-year', icon: 'calendar', badge: 'সারা বছরে মোট', unit: 'টাকা/বছর' },
    balance: { cls: 'p-balance', icon: 'wallet', badge: '৩০ জুন ২০২৬ তারিখে', unit: 'টাকা' },
    prev: { cls: 'p-prev', icon: 'wallet', badge: '৩০ জুন ২০২৫ তারিখে', unit: 'টাকা' },
    choose: { cls: 'p-month', icon: 'repeat', badge: 'সাপ্তাহিক/মাসিক/বার্ষিক — বেছে নিন', unit: 'টাকা' }
  };
  // কতদিন পরপর টাকা দেওয়া/পাওয়া হয়। per = পুরো আয়বছরে কতবার।
  const FREQ = {
    week: { l: 'সাপ্তাহিক', long: 'প্রতি সপ্তাহে', per: 52, unit: 'টাকা/সপ্তাহ', countUnit: 'সপ্তাহ' },
    month: { l: 'মাসিক', long: 'প্রতি মাসে', per: 12, unit: 'টাকা/মাস', countUnit: 'মাস' },
    quarter: { l: 'ত্রৈমাসিক', long: '৩ মাস পরপর', per: 4, unit: 'টাকা/৩ মাস', countUnit: 'বার' },
    half: { l: 'ষাণ্মাসিক', long: '৬ মাস পরপর', per: 2, unit: 'টাকা/৬ মাস', countUnit: 'বার' },
    year: { l: 'বার্ষিক', long: 'বছরে মোট', per: 1, unit: 'টাকা/বছর', countUnit: '' }
  };
  // সম্পদ আর দেনার ধাপে টাকার ঘর ডিফল্ট হিসেবে ৩০ জুনের ব্যালান্স
  const groupPeriod = (group) => (group === 'সম্পদ' || group === 'দেনা' ? 'balance' : 'year');
  function periodOf(f, ctxPeriod) {
    if (f.type === 'monthly') return 'month';
    if (f.type === 'flex') return 'choose';
    if (f.type !== 'money') return null;
    return f.period || ctxPeriod || 'year';
  }
  function periodBadge(p) {
    const P = PERIOD[p];
    return h('span', { class: 'period ' + P.cls }, Icon(P.icon, 14), P.badge);
  }
  // ধাপে কোন কোন ধরনের অঙ্ক আছে (ওপরে দেখানোর জন্য)
  function periodsIn(fields, ctxPeriod, out) {
    out = out || [];
    (fields || []).forEach((f) => {
      if (f.type === 'list') periodsIn(f.fields, ctxPeriod, out);
      const p = periodOf(f, ctxPeriod);
      if (p && out.indexOf(p) < 0) out.push(p);
    });
    return out;
  }
  const groupOf = (st) => st.group || CUSTOM_GROUP[st.id] || null;

  // ───────── অবস্থা (state) ─────────
  let S = load() || { step: 'welcome' };
  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; }
  }
  let savedTimer;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* প্রাইভেট মোডে সেভ নাও হতে পারে */ }
    updateLive();
    const tag = document.querySelector('.saved');
    if (tag) { tag.classList.add('show'); clearTimeout(savedTimer); savedTimer = setTimeout(() => tag.classList.remove('show'), 1400); }
  }
  function get(obj, path) {
    return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
  }
  function set(obj, path, val) {
    const ks = path.split('.');
    let o = obj;
    for (let i = 0; i < ks.length - 1; i++) {
      if (o[ks[i]] == null || typeof o[ks[i]] !== 'object') o[ks[i]] = {};
      o = o[ks[i]];
    }
    o[ks[ks.length - 1]] = val;
  }
  const n = (v) => (typeof v === 'number' && isFinite(v) ? v : 0);

  // প্রশ্নের উত্তর → ইঞ্জিনের ইনপুট (মাসিক অঙ্ককে বছরের মোটে রূপান্তর)
  function normalize(s) {
    const on = (k) => !!(s.sources && s.sources[k]);
    const jobs = (on('job') ? s.jobs || [] : []).map((j) => {
      const m = n(j.months) || 12;
      const others = [];
      if (n(j.leaveM)) others.push({ label: 'Leave Allowance', amount: n(j.leaveM) * m });
      if (n(j.otherM)) others.push({ label: 'Others', amount: n(j.otherM) * m });
      return {
        employer: j.employer, designation: j.designation, type: j.type || 'private', ibas: j.ibas, months: m,
        basic: n(j.basicM) * m, houseRent: n(j.houseRentM) * m, medical: n(j.medicalM) * m,
        conveyance: n(j.conveyanceM) * m, festival: n(j.festival), others: others, tds: n(j.tds)
      };
    });
    const rentals = (on('rent') ? s.rentals || [] : []).map((r) => Object.assign({}, r, {
      annualRent: n(r.rentM) * (n(r.months) || 12)
    }));
    const e = s.expenses || {};
    // খাবার/যাতায়াত এখন সাপ্তাহিক বা মাসিক বাছাই করা যায় (বছরের মোট e.food এ); পুরোনো উত্তরে শুধু e.foodM থাকে
    const m12 = (k) => (e[k] != null && e[k + 'Freq'] != null ? n(e[k]) : n(e[k + 'M']) * 12);
    const omitted = (s.priorOmitted || []).reduce((a, x) => a + n(x.value), 0);
    return {
      profile: Object.assign({}, s.profile),
      jobs: jobs,
      rentals: rentals,
      agriculture: on('agri') ? s.agriculture || {} : {},
      business: on('business') ? s.business || {} : {},
      financial: on('financial') ? s.financial || [] : [],
      capitalGains: on('capital') ? s.capitalGains || [] : [],
      otherIncome: on('other') ? s.otherIncome || [] : [],
      receipts: on('gift') ? s.receipts || [] : [],
      investments: s.investments || {},
      // ব্যবসা থাকলে বছরের শেষের মূলধন (শুরুর মূলধন + নিট লাভ − উত্তোলন) সম্পদে "Business Capital" হিসেবে যায়
      assets: Object.assign({ bankAccounts: [], cars: [], gold: [], nonAgriProperty: [], agriProperty: [] }, s.assets,
        { businessCapital: on('business') ? E.businessClosingCapital(s.business) : 0 }),
      liabilities: Object.assign({ personalLoans: [] }, s.liabilities),
      outflows: s.outflows || {},
      payments: s.payments || {},
      priorNetWealth: n(s.priorReturnNW) + omitted,
      priorOmittedTotal: omitted,
      expenses: {
        food: m12('food'), accommodation: m12('accommodation'), transportOther: m12('transportOther'),
        driverFuel: m12('driverFuel'), electricity: m12('electricity'), gasWater: m12('gasWater'),
        phoneInternet: m12('phoneInternet'), homeSupport: m12('homeSupport'), education: m12('education'),
        festival: n(e.festival), travel: n(e.travel), philanthropy: n(e.philanthropy),
        otherSpecial: n(e.otherSpecial), other: n(e.other), loanInterest: n(e.loanInterest)
      },
      filingDate: new Date().toISOString().slice(0, 10)
    };
  }
  function results() {
    const data = normalize(S);
    return { data: data, res: E.compute(data, R) };
  }

  // ───────── সহায়ক ─────────
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const k in attrs || {}) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    kids.flat().forEach((c) => { if (c != null && c !== false) el.append(c.nodeType ? c : String(c)); });
    return el;
  }
  function rich(text) {
    return h('span', { html: String(text).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>') });
  }
  let uid = 0;
  const nextId = () => 'f' + (++uid);
  function visibleSteps() { return STEPS.filter((st) => !st.when || st.when(S)); }
  function go(id) {
    S.step = id; save(); render(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    Bn.stop();
  }
  function firstStepOf(group) {
    const st = visibleSteps().find((s) => groupOf(s) === group);
    return st && st.id;
  }
  function speakBtn(text) {
    return h('button', {
      class: 'speak', type: 'button', 'aria-label': 'প্রশ্নটা পড়ে শোনান',
      onclick: () => {
        // কম্পিউটারের Chrome-এ বাংলা কণ্ঠ থাকে না; Edge-এ (অনলাইন কণ্ঠ) আর Android-এর Chrome-এ থাকে
        if (!Bn.speak(text)) toast('এই ব্রাউজারে বাংলা কণ্ঠ নেই। কম্পিউটারে Microsoft Edge-এ খুলুন, অথবা Android ফোনের Chrome-এ খুলুন (ফোনের Settings → Text-to-speech-এ বাংলা চালু রাখুন)।');
      }
    }, Icon('volume', 18), h('span', {}, 'শুনুন'));
  }
  let toastTimer;
  function toast(msg) {
    let t = document.querySelector('.toast');
    if (!t) { t = h('div', { class: 'toast', role: 'status' }); document.body.append(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 7000);
  }
  function copyBtn(text) {
    return h('button', {
      class: 'copy', type: 'button', 'aria-label': text + ' কপি করুন',
      onclick: async (ev) => {
        const btn = ev.currentTarget;
        try { await navigator.clipboard.writeText(text); }
        catch (e) {
          const ta = h('textarea', {}, text); document.body.append(ta); ta.select();
          try { document.execCommand('copy'); } catch (e2) { /* কিছু করার নেই */ }
          ta.remove();
        }
        btn.classList.add('done'); btn.lastChild.textContent = 'কপি হয়েছে';
        setTimeout(() => { btn.classList.remove('done'); btn.lastChild.textContent = 'কপি'; }, 1600);
      }
    }, Icon('copy', 16), h('span', {}, 'কপি'));
  }
  function callout(kind, ...kids) {
    const ic = { info: 'info', warn: 'alert', ok: 'shield', bad: 'alert' }[kind];
    return h('div', { class: 'callout ' + kind }, Icon(ic, 20), h('div', {}, ...kids));
  }

  // লেখার সাথে সাথে আনুমানিক কর
  function updateLive() {
    const el = document.querySelector('.live');
    if (!el) return;
    let res;
    try { res = results().res; } catch (e) { return; }
    const has = res.totalIncomeShown > 0;
    el.hidden = !has;
    if (!has) return;
    el.querySelector('strong').textContent = res.netPayable > 0 ? Bn.tk(res.netPayable) : res.refundable > 0 ? 'ফেরত ' + Bn.tk(res.refundable) : '০ টাকা';
  }

  // ───────── ঘর (field) ─────────
  function numberInput(id, obj, key, hintFn, opts) {
    opts = opts || {};
    const cur = obj[key];
    // মাসিক ঘরের নিচের "বছরে মোট" লেখাটা বছরের রঙে, যাতে দুটো আলাদা চেনা যায়
    const hint = h('div', { class: 'hint' + (opts.period === 'month' || opts.period === 'year' ? ' p-year' : ''), 'aria-live': 'polite' });
    const update = () => {
      const t = hintFn ? hintFn(obj[key]) : '';
      hint.textContent = t; hint.hidden = !t;
    };
    const input = h('input', {
      id: id, type: 'text', inputmode: 'decimal', autocomplete: 'off', enterkeyhint: 'next',
      value: cur == null ? '' : String(cur), placeholder: opts.placeholder || '০',
      oninput: (ev) => {
        let v = Bn.parse(ev.target.value);
        if (v != null && opts.max != null && v > opts.max) v = opts.max;
        obj[key] = v;
        if (opts.oninput) opts.oninput(v);
        save(); update();
      },
      onchange: () => { if (opts.onchange) opts.onchange(); }
    });
    update();
    // "৳" চিহ্ন কিছু ফন্টে "৬" এর মতো দেখায়, তাই লেখায় "টাকা"
    const unit = opts.unitText || (opts.int ? opts.unit || '' : (PERIOD[opts.period] || PERIOD.balance).unit);
    return [h('div', { class: 'input-wrap' + (opts.int ? ' short' : '') + (opts.period ? ' ' + PERIOD[opts.period].cls : '') }, input, h('span', { class: 'unit' }, unit)), hint];
  }

  function renderField(f, obj, rerender, ctxPeriod) {
    if (f.when && !f.when(obj)) return null;
    const id = nextId();
    const period = periodOf(f, ctxPeriod);
    const labelTag = ['text', 'date', 'money', 'monthly', 'int'].includes(f.type) ? 'label' : 'div';
    const label = f.label ? h('div', { class: 'q-row' },
      h(labelTag, { class: 'q', for: labelTag === 'label' ? id : null, id: id + '-l' }, f.label),
      period ? periodBadge(period) : null) : null;
    const help = f.help ? h('p', { class: 'help' }, rich(f.help)) : null;
    const wrap = (...kids) => h('div', { class: 'field field-' + f.type }, label, help, ...kids);

    // ডট-পথ: obj হলো মূল S, key এ ডট থাকতে পারে
    const parentPath = f.key && f.key.includes('.') ? f.key.slice(0, f.key.lastIndexOf('.')) : null;
    const leaf = f.key ? f.key.slice(f.key.lastIndexOf('.') + 1) : null;
    const holder = () => {
      if (!parentPath) return obj;
      let p = get(obj, parentPath);
      if (!p) { set(obj, parentPath, {}); p = get(obj, parentPath); }
      return p;
    };

    switch (f.type) {
      case 'info':
        return callout('info', rich(f.text));
      case 'text':
        return wrap(h('input', {
          id: id, type: 'text', value: holder()[leaf] || '', autocomplete: 'off',
          oninput: (ev) => { holder()[leaf] = ev.target.value; save(); }
        }));
      case 'date':
        return wrap(h('input', {
          id: id, type: 'date', value: holder()[leaf] || '', max: '2026-06-30',
          onchange: (ev) => { holder()[leaf] = ev.target.value; save(); }
        }));
      case 'money':
        return wrap(...numberInput(id, holder(), leaf, (v) => {
          if (!v) return '';
          if (period === 'year') return 'পুরো বছরে: ' + Bn.tk(v);
          return '= ' + Bn.tk(v);
        }, { period: period }));
      case 'monthly': {
        const H = holder();
        const months = () => n(H[f.monthsKey]) || 12;
        return wrap(...numberInput(id, H, leaf, (v) => (v
          ? 'বছরে মোট: ' + Bn.tk(v * months()) + '  (' + Bn.num(v) + ' × ' + Bn.toBn(months()) + ' মাস)' : ''), { period: 'month' }));
      }
      case 'flex': {
        // অঙ্ক + কতদিন পরপর (সাপ্তাহিক…বার্ষিক) + কতবার। বছরের মোট রাখা হয় মূল key তে, ইঞ্জিন সেটাই পড়ে।
        // linkTo: পাশের ঘরের সময়কালই ব্যবহার করবে (যেমন মুনাফা মাসিক হলে কাটা করও মাসিক)।
        const H = holder();
        const link = f.linkTo;
        const A = leaf + 'Amt', F = leaf + 'Freq', C = leaf + 'Count';
        if (!link && H[F] == null) {
          // পুরোনো সেভ করা উত্তর: মাসিক ঘর (legacy) বা বছরের মোট
          if (f.legacy && H[f.legacy] != null) { H[A] = H[f.legacy]; H[F] = 'month'; H[C] = 12; }
          else if (H[leaf] != null) { H[A] = H[leaf]; H[F] = 'year'; H[C] = 1; }
          else {
            H[F] = typeof f.def === 'function' ? f.def(H) : f.def || f.freqs[0];
            H[C] = f.countDefault ? f.countDefault(H) : FREQ[H[F]].per;
          }
        }
        if (link && H[A] == null && H[leaf] != null && H[link + 'Freq'] == null) H[A] = H[leaf];
        const fq = () => (link ? H[link + 'Freq'] : H[F]) || 'year';
        const cnt = () => (fq() === 'year' ? 1 : n(link ? H[link + 'Count'] : H[C]) || FREQ[fq()].per);
        const recompute = () => { H[leaf] = H[A] == null ? null : H[A] * cnt(); };
        recompute();
        const Fq = FREQ[fq()];
        const isYear = fq() === 'year';
        const badge = h('span', { class: 'period ' + (isYear ? 'p-year' : 'p-month') }, Icon(isYear ? 'calendar' : 'repeat', 14), Fq.long);
        const labelRow = f.label ? h('div', { class: 'q-row' }, h('label', { class: 'q', for: id, id: id + '-l' }, f.label), badge) : null;
        const chips = !link && f.freqs.length > 1 ? h('div', { class: 'freqs', role: 'radiogroup', 'aria-label': 'কতদিন পরপর' }, f.freqs.map((k) =>
          h('button', {
            type: 'button', role: 'radio', class: 'freq' + (fq() === k ? ' on' : ''), 'aria-checked': fq() === k ? 'true' : 'false',
            onclick: () => {
              H[F] = k;
              H[C] = k === 'year' ? 1 : (f.countDefault && k === 'month' ? f.countDefault(H) : FREQ[k].per);
              recompute(); save(); rerender();
            }
          }, h('strong', {}, FREQ[k].l), h('small', {}, FREQ[k].long)))) : null;
        const amount = numberInput(id, H, A, (v) => {
          if (!v) return '';
          return isYear ? 'পুরো বছরে: ' + Bn.tk(v)
            : 'বছরে মোট: ' + Bn.tk(v * cnt()) + '  (' + Bn.num(v) + ' × ' + Bn.toBn(cnt()) + ' ' + (Fq.countUnit === 'বার' ? 'বার' : Fq.countUnit) + ')';
        }, { period: isYear ? 'year' : 'month', unitText: Fq.unit, oninput: recompute });
        let count = null;
        if (!link && !isYear) {
          const cid = nextId();
          count = h('div', { class: 'count-row' },
            h('label', { class: 'q small', for: cid }, f.countLabel || ('এই আয়বছরে (জুলাই ২০২৫ – জুন ২০২৬) কত ' + (Fq.countUnit === 'বার' ? 'বার' : Fq.countUnit) + '?')),
            h('p', { class: 'help' }, 'পুরো বছর হলে ' + Bn.toBn(FREQ[fq()].per) + '। মাঝপথে শুরু হলে যতবার হয়েছে ততটা লিখুন।'),
            ...numberInput(cid, H, C, null, {
              int: true, unit: Fq.countUnit, max: FREQ[fq()].per, placeholder: Bn.toBn(FREQ[fq()].per),
              oninput: recompute, onchange: rerender
            }));
        }
        return h('div', { class: 'field field-flex' }, labelRow, help,
          chips,
          link ? h('p', { class: 'help link-note' }, Icon('repeat', 14), ' ' + (FREQ[fq()].long) + ' — ওপরের অঙ্কের মতোই') : null,
          ...amount, count);
      }
      case 'int': {
        const H = holder();
        if (H[leaf] == null && f.def != null) { H[leaf] = f.def; save(); }
        // মাস বদলালে (ঘর ছেড়ে গেলে) বছরের হিসাব নতুন করে দেখাতে আবার আঁকি
        return wrap(...numberInput(id, H, leaf, null, { int: true, max: f.max, unit: f.unit, placeholder: f.def != null ? Bn.toBn(f.def) : '', onchange: rerender }));
      }
      case 'choice':
      case 'yesno': {
        const H = holder();
        const opts = f.options || [{ v: true, l: 'হ্যাঁ' }, { v: false, l: 'না' }];
        return wrap(h('div', { class: 'choices' + (f.type === 'yesno' ? ' two' : ''), role: 'radiogroup', 'aria-labelledby': id + '-l' }, opts.map((o) =>
          h('button', {
            type: 'button', role: 'radio', class: 'choice' + (H[leaf] === o.v ? ' on' : ''), 'aria-checked': H[leaf] === o.v ? 'true' : 'false',
            onclick: () => { H[leaf] = o.v; save(); rerender(); }
          }, o.icon ? Icon(o.icon, 20) : null, h('span', { class: 'choice-label' }, o.l), h('span', { class: 'radio' }, Icon('check', 14))))));
      }
      case 'multi': {
        const H = get(obj, f.key) || {};
        set(obj, f.key, H);
        return wrap(h('div', { class: 'tiles' }, f.options.map((o) =>
          h('button', {
            type: 'button', class: 'tile' + (H[o.k] ? ' on' : ''), 'aria-pressed': H[o.k] ? 'true' : 'false',
            onclick: () => { H[o.k] = !H[o.k]; save(); rerender(); }
          }, h('span', { class: 'tile-ico' }, Icon(o.icon, 22)), h('span', { class: 'tile-label' }, o.l), h('span', { class: 'checkbox' }, Icon('check', 14))))));
      }
      case 'list': {
        let arr = get(obj, f.key);
        if (!Array.isArray(arr)) { arr = []; set(obj, f.key, arr); }
        while (arr.length < (f.min || 0)) arr.push({});
        const cards = arr.map((item, i) => h('div', { class: 'item' },
          h('div', { class: 'item-head' },
            h('span', { class: 'item-badge' }, Bn.toBn(i + 1)),
            h('strong', {}, f.itemLabel + ' ' + Bn.toBn(i + 1)),
            arr.length > (f.min || 0) ? h('button', {
              type: 'button', class: 'icon-btn danger', 'aria-label': f.itemLabel + ' ' + Bn.toBn(i + 1) + ' মুছুন',
              onclick: () => { if (confirm('এটা মুছে ফেলবেন?')) { arr.splice(i, 1); save(); rerender(); } }
            }, Icon('x', 18)) : null),
          f.fields.map((sf) => renderField(sf, item, rerender, ctxPeriod))));
        return wrap(cards, h('button', {
          type: 'button', class: 'add', onclick: () => { arr.push({}); save(); rerender(); }
        }, Icon('plus', 20), f.addLabel.replace(/^\+\s*/, '')));
      }
    }
    return null;
  }

  // ───────── কাঠামো ─────────
  // home = true হলে লোগোতে চাপলে হোম পেজে যায় (উত্তর মোছে না)
  function brand(home) {
    const kids = [
      h('span', { class: 'logo', 'aria-hidden': 'true' }, 'কর'),
      h('span', { class: 'brand-text' }, h('strong', {}, 'কর সহায়ক'), h('small', {}, 'করবর্ষ ' + R.taxYearBn))
    ];
    return home
      ? h('button', { type: 'button', class: 'brand brand-link', 'aria-label': 'হোম পেজে যান', onclick: () => go('welcome') }, ...kids)
      : h('div', { class: 'brand' }, ...kids);
  }

  function rail(step) {
    const steps = visibleSteps();
    const curGroup = groupOf(step);
    const curIdx = GROUPS.findIndex((g) => g.id === curGroup);
    return h('aside', { class: 'rail', 'aria-label': 'ধাপসমূহ' },
      brand(true),
      h('button', { type: 'button', class: 'home-btn', onclick: () => go('welcome') },
        h('span', { class: 'st-dot' }, Icon('home', 16)), h('span', {}, 'হোম পেজ')),
      h('ol', { class: 'stepper' }, GROUPS.filter((g) => steps.some((s) => groupOf(s) === g.id)).map((g) => {
        const gi = GROUPS.indexOf(g);
        const state = gi < curIdx ? 'done' : gi === curIdx ? 'current' : 'todo';
        return h('li', { class: 'st ' + state },
          h('button', { type: 'button', 'aria-current': state === 'current' ? 'step' : null, onclick: () => go(firstStepOf(g.id)) },
            h('span', { class: 'st-dot' }, state === 'done' ? Icon('check', 14) : Icon(g.icon, 16)),
            h('span', {}, g.id)));
      })),
      h('div', { class: 'rail-foot' },
        h('p', {}, Icon('lock', 16), 'তথ্য শুধু এই ডিভাইসে থাকে'),
        h('p', { class: 'beta-note' }, 'পরীক্ষামূলক সংস্করণ')));
  }

  function topbar(step) {
    const steps = visibleSteps();
    const idx = steps.findIndex((s) => s.id === step.id);
    const pct = Math.round((idx / (steps.length - 1)) * 100);
    return h('header', { class: 'topbar' },
      h('div', { class: 'topbar-row' },
        h('div', { class: 'mobile-brand' }, brand(true)),
        h('button', { type: 'button', class: 'icon-btn home-mini', 'aria-label': 'হোম পেজে যান', onclick: () => go('welcome') }, Icon('home', 20)),
        h('span', { class: 'crumb' }, Icon((GROUPS.find((g) => g.id === groupOf(step)) || GROUPS[0]).icon, 16), groupOf(step) || '', h('span', { class: 'crumb-n' }, ' · ' + Bn.toBn(idx) + '/' + Bn.toBn(steps.length - 1))),
        h('span', { class: 'saved', 'aria-hidden': 'true' }, Icon('check', 14), 'সেভ হয়েছে'),
        h('div', { class: 'live', hidden: true }, h('span', {}, 'আনুমানিক কর'), h('strong', {}, ''))),
      h('div', { class: 'progress', role: 'progressbar', 'aria-label': 'অগ্রগতি', 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100 },
        h('div', { class: 'bar', style: 'width:' + pct + '%' })));
  }

  function actionbar(step) {
    const steps = visibleSteps();
    const i = steps.findIndex((s) => s.id === step.id);
    const prev = steps[i - 1], next = steps[i + 1];
    const nextLabel = next && next.id === 'review' ? 'হিসাব মিলিয়ে দেখুন' : next && next.id === 'result' ? 'কর দেখুন' : next && next.id === 'guide' ? 'পোর্টালের নির্দেশিকা' : 'পরের ধাপ';
    return h('nav', { class: 'actionbar', 'aria-label': 'ধাপ বদলান' },
      prev ? h('button', { type: 'button', class: 'btn ghost', onclick: () => go(prev.id) }, Icon('left', 18), h('span', {}, 'আগের')) : h('span'),
      next ? h('button', { type: 'button', class: 'btn primary', onclick: () => go(next.id) }, h('span', {}, nextLabel), Icon('right', 18))
        : h('button', { type: 'button', class: 'btn ghost', onclick: () => window.print() }, Icon('printer', 18), h('span', {}, 'প্রিন্ট / PDF')));
  }

  // ───────── স্ক্রিন ─────────
  function renderWelcome() {
    const hasData = Object.keys(S).length > 1;
    const firstId = visibleSteps()[1].id;
    return h('div', { class: 'welcome' },
      h('header', { class: 'welcome-top' }, brand(), h('span', { class: 'beta-chip' }, 'পরীক্ষামূলক')),
      h('section', { class: 'hero' },
        h('div', { class: 'hero-text' },
          h('p', { class: 'eyebrow' }, Icon('sparkles', 16), 'করবর্ষ ' + R.taxYearBn + ' · বিনামূল্যে'),
          h('h1', {}, 'আয়কর রিটার্ন, ', h('span', { class: 'hl' }, 'সহজ বাংলায়')),
          h('p', { class: 'lead' }, 'কয়েকটা সহজ প্রশ্নের উত্তর দিন। আমরা আপনার কর হিসাব করব, আর পোর্টালের প্রতিটি ঘরে কী লিখবেন তা দেখিয়ে দেব।'),
          h('div', { class: 'hero-cta' },
            h('button', { type: 'button', class: 'btn primary big', onclick: () => go(hasData && S.lastStep ? S.lastStep : firstId) },
              h('span', {}, hasData ? 'যেখানে ছিলেন সেখান থেকে চালিয়ে যান' : 'শুরু করুন'), Icon('right', 20)),
            speakBtn('আয়কর রিটার্ন, সহজ বাংলায়। কয়েকটা সহজ প্রশ্নের উত্তর দিন। আমরা আপনার কর হিসাব করব, আর পোর্টালের প্রতিটি ঘরে কী লিখবেন তা দেখিয়ে দেব।')),
          h('ul', { class: 'trust' },
            h('li', {}, Icon('clock', 18), '১৫–২০ মিনিট'),
            h('li', {}, Icon('lock', 18), 'তথ্য শুধু আপনার ফোনে'),
            h('li', {}, Icon('shield', 18), 'পাসওয়ার্ড/OTP লাগে না'))),
        h('div', { class: 'hero-art', 'aria-hidden': 'true' }, heroArt(),
          h('span', { class: 'bubble q1' }, Icon('calc', 24)),
          h('span', { class: 'bubble q2' }, Icon('sparkles', 24)),
          h('span', { class: 'bubble q3' }, Icon('shield', 24)))),
      h('section', { class: 'how' },
        h('h2', {}, 'কীভাবে কাজ করে'),
        h('ol', { class: 'how-steps' },
          howStep('১', 'edit', 'প্রশ্নের উত্তর দিন', 'সাপ্তাহিক, মাসিক, ত্রৈমাসিক বা বার্ষিক: যেভাবে জানেন সেভাবে লিখুন, বছরের হিসাব আমরা করব।'),
          howStep('২', 'scale', 'হিসাব মিলিয়ে নিন', 'আয়, খরচ আর সম্পদ মিলছে কি না আগেই দেখে নিন।'),
          howStep('৩', 'external', 'পোর্টালে বসান', 'etaxnbr.gov.bd-এর প্রতিটি ঘরে কী লিখবেন, কপি বোতামসহ।'))),
      h('section', { class: 'need' },
        h('h2', {}, 'হাতের কাছে রাখুন'),
        h('ul', { class: 'need-list' },
          needItem('id', 'জাতীয় পরিচয়পত্র ও TIN'),
          needItem('file', 'বেতনের কাগজ / পে-স্লিপ'),
          needItem('landmark', 'ব্যাংক স্টেটমেন্ট (৩০ জুন ২০২৬)'),
          needItem('trending', 'সঞ্চয়পত্র/ডিপিএস/বিমার কাগজ'),
          needItem('file', 'গত বছরের রিটার্নের কপি'))),
      hasData ? h('p', { class: 'restart' }, h('button', {
        type: 'button', class: 'link', onclick: () => {
          if (confirm('সব উত্তর মুছে নতুন করে শুরু করবেন?')) { S = { step: 'welcome' }; save(); render(); }
        }
      }, Icon('refresh', 16), 'সব মুছে নতুন করে শুরু')) : null,
      h('footer', { class: 'foot' }, 'এটা NBR-এর কোনো সরকারি সেবা নয়। কিছু নিয়ম এখনো যাচাই হচ্ছে; চূড়ান্ত কর পোর্টাল নিজেই হিসাব করে।'));
  }
  function howStep(num, icon, title, text) {
    return h('li', {}, h('span', { class: 'how-num' }, num), h('span', { class: 'how-ico' }, Icon(icon, 22)), h('h3', {}, title), h('p', {}, text));
  }
  function needItem(icon, text) { return h('li', {}, Icon(icon, 20), text); }
  function heroArt() {
    const d = h('div', { class: 'art' });
    d.innerHTML =
      '<svg viewBox="0 0 320 300" role="presentation">' +
      '<defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--brand-300)"/><stop offset="1" stop-color="var(--brand-600)"/></linearGradient></defs>' +
      '<circle cx="160" cy="150" r="128" fill="var(--brand-50)"/>' +
      '<circle cx="232" cy="78" r="34" fill="var(--accent-200)"/>' +
      '<rect x="86" y="52" width="150" height="196" rx="18" fill="var(--surface)" stroke="var(--line)" stroke-width="2"/>' +
      '<rect x="106" y="80" width="80" height="10" rx="5" fill="var(--brand-200)"/>' +
      '<rect x="106" y="104" width="110" height="8" rx="4" fill="var(--line)"/>' +
      '<rect x="106" y="122" width="96" height="8" rx="4" fill="var(--line)"/>' +
      '<rect x="106" y="150" width="110" height="34" rx="10" fill="url(#g1)"/>' +
      '<rect x="118" y="162" width="56" height="10" rx="5" fill="#fff" opacity=".9"/>' +
      '<rect x="106" y="198" width="52" height="30" rx="9" fill="var(--brand-50)"/>' +
      '<rect x="164" y="198" width="52" height="30" rx="9" fill="var(--brand-50)"/>' +
      '<circle cx="236" cy="226" r="30" fill="var(--brand-600)"/>' +
      '<path d="M222 226l10 10 18-20" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>';
    return d;
  }

  function stepHead(icon, title, speakText, sub) {
    return h('div', { class: 'step-head' },
      h('span', { class: 'step-ico' }, Icon(icon, 22)),
      h('div', { class: 'step-titles' }, h('h1', {}, title), sub ? h('p', { class: 'sub' }, rich(sub)) : null),
      speakText ? speakBtn(speakText) : null);
  }

  function renderReview() {
    const { data, res } = results();
    const diff = res.difference;
    const ok = Math.abs(diff) <= 1;
    const maxV = Math.max(res.sources, res.totalOutflow, 1);
    const bar = (label, v, cls) => h('div', { class: 'vbar ' + cls },
      h('div', { class: 'vbar-top' }, h('span', {}, label), h('strong', {}, Bn.tk(v))),
      h('div', { class: 'vbar-track' }, h('div', { class: 'vbar-fill', style: 'width:' + Math.max(2, Math.round(Math.abs(v) / maxV * 100)) + '%' })));
    const card = h('section', { class: 'card' },
      stepHead('scale', 'হিসাব মিলছে কি না', 'আপনার টাকা কোথা থেকে এলো আর কোথায় গেল, তা মিলতে হবে। পার্থক্য শূন্য হলে রিটার্ন ঠিক আছে।',
        'পোর্টাল দেখে: বছরে যত টাকা **এসেছে** = যত **খরচ** হয়েছে + সম্পদ যত **বেড়েছে**।'),
      h('div', { class: 'status ' + (ok ? 'ok' : 'bad') },
        h('span', { class: 'status-ico' }, Icon(ok ? 'check' : 'alert', 26)),
        h('div', {}, h('strong', {}, ok ? 'হিসাব মিলেছে!' : 'পার্থক্য: ' + Bn.tk(diff)),
          h('span', {}, ok ? 'পোর্টালে "Difference" ০ দেখাবে।' : 'নিচে দেখুন কোথায় ঠিক করতে হবে।'))),
      h('div', { class: 'bars' }, bar('টাকা এসেছে', res.sources, 'in'), bar('টাকা গেছে', res.totalOutflow, 'out')),
      h('div', { class: 'ledger' },
        h('div', { class: 'col' },
          h('h4', {}, 'টাকা এসেছে'),
          line('আয় (রিটার্নে দেখানো)', res.totalIncomeShown),
          line('করমুক্ত আয়', res.exemptIncome),
          line('উপহার ও অন্যান্য প্রাপ্তি', res.receipts),
          line('মোট', res.sources, true)),
        h('div', { class: 'col' },
          h('h4', {}, 'টাকা গেছে'),
          line('সংসার খরচ + কর', res.expenseAndTax),
          line('দেওয়া উপহার/লোকসান', res.otherOutflow),
          line('নিট সম্পদ বেড়েছে (' + Bn.tk(res.priorNetWealth) + ' → ' + Bn.tk(res.netWealth) + ')', res.changeNetWealth),
          line('মোট', res.totalOutflow, true))));

    if (!ok) {
      if (diff > 0) {
        card.append(h('div', { class: 'fix' },
          h('h3', {}, Bn.tk(diff) + ' এসেছে, কিন্তু কোথায় গেছে লেখা নেই'),
          h('ul', { class: 'reasons' },
            h('li', {}, 'কোনো খরচ বাদ পড়েছে (চিকিৎসা, অনুষ্ঠান, আত্মীয়কে দেওয়া টাকা)'),
            h('li', {}, 'কোনো সম্পদ বাদ পড়েছে (ব্যাংক হিসাব, ডিপিএস, নগদ)')),
          h('div', { class: 'chips' },
            chipBtn('খরচ দেখুন', 'cart', () => go('specialExpenses')),
            chipBtn('সম্পদ দেখুন', 'landmark', () => go('cash'))),
          h('div', { class: 'confirm-box' },
            h('p', {}, 'নিশ্চিত যে এই টাকা সংসার বা চিকিৎসায় খরচ হয়েছে?'),
            h('button', {
              type: 'button', class: 'btn primary', onclick: () => {
                if (!confirm(Bn.tk(diff) + ' "চিকিৎসা ও অন্যান্য খরচ" এ যোগ হবে। এটা কি আসলেই খরচ হয়েছিল?')) return;
                set(S, 'expenses.other', n(get(S, 'expenses.other')) + diff); save(); render();
              }
            }, Icon('check', 18), h('span', {}, 'হ্যাঁ, খরচে যোগ করুন')))));
      } else {
        card.append(h('div', { class: 'fix' },
          h('h3', {}, 'খরচ আর জমা আয়ের চেয়ে ' + Bn.tk(-diff) + ' বেশি'),
          h('p', {}, 'এই টাকা কোথা থেকে এলো তা দেখাতে হবে:'),
          h('ul', { class: 'reasons' },
            h('li', {}, 'কারো কাছ থেকে ঋণ নিয়েছেন? → দেনা'),
            h('li', {}, 'মা-বাবা/আত্মীয়ের উপহার পেয়েছেন? → উপহার'),
            h('li', {}, 'গত বছরের জমানো টাকা খরচ করেছেন? → গত বছরের সম্পদ'),
            h('li', {}, 'খরচ বেশি লিখে ফেলেছেন? → খরচ')),
          h('div', { class: 'chips' },
            chipBtn('দেনা', 'file', () => go('liabilities')),
            chipBtn('উপহার', 'gift', () => go('sources')),
            chipBtn('গত বছরের সম্পদ', 'landmark', () => go('prior')),
            chipBtn('খরচ', 'cart', () => go('expenses')))));
      }
    }
    if (n(data.expenses.food) === 0 && res.expenseAndTax === 0) {
      card.append(callout('warn', 'আপনি কোনো খরচ লেখেননি। সবারই কিছু না কিছু সংসার খরচ থাকে। খরচ ০ দেখালে রিটার্ন প্রশ্নবিদ্ধ হতে পারে।'));
    }
    return card;
  }
  function chipBtn(label, icon, fn) { return h('button', { type: 'button', class: 'chip', onclick: fn }, Icon(icon, 16), label); }
  function line(label, v, total) {
    return h('div', { class: 'line' + (total ? ' total' : '') }, h('span', {}, label), h('span', { class: 'amt' }, Bn.tk(v)));
  }

  function renderResult() {
    const { res } = results();
    const unverified = [];
    if (!R.minimumTax.verified && res.minimumTax > res.afterRebate) unverified.push('ন্যূনতম কর');
    if (res.financialGross > 0) unverified.push('সঞ্চয়পত্র/সুদের উৎসে কর চূড়ান্ত কি না');
    if (!R.rebate.verified && res.rebate.amount > 0) unverified.push('বিনিয়োগ ছাড়ের হার');
    if (!R.timing.verified && res.timing.amount !== 0) unverified.push('জমার সময়ের ছাড়/বাড়তি কর');
    if (res.employment.hasGovt) unverified.push('সরকারি বেতন স্কেলের করমুক্ত অংশ');
    if (res.capitalGains.reducedRateTax > 0 || res.capitalGains.exempt > 0) unverified.push('মূলধনী মুনাফা');
    if (res.agricultureNet > 0) unverified.push('কৃষি আয়');

    const rows = [
      ['মোট আয় (রিটার্নে দেখানো)', res.totalIncomeShown],
      res.employment.exempt ? ['বেতনের করমুক্ত অংশ (আলাদা, এতে কর নেই)', res.employment.exempt] : null,
      ['আপনার করমুক্ত সীমা (' + res.threshold.reasons.join(', ') + ')', res.threshold.value],
      ['ধাপ অনুযায়ী কর', res.slab.tax],
      res.rebate.amount ? ['বিনিয়োগের জন্য কর ছাড়', -res.rebate.amount] : null,
      res.minimumTax && res.minimumTax > res.afterRebate ? ['ন্যূনতম কর প্রযোজ্য', res.minimumTax] : null,
      res.capitalGains.reducedRateTax ? ['বিক্রির লাভের উপর কর', res.capitalGains.reducedRateTax] : null,
      res.surcharge.amount ? ['সারচার্জ', res.surcharge.amount] : null,
      res.timing.amount ? [res.timing.kind === 'incentive' ? 'আগে জমা দেওয়ার ছাড়' : 'দেরিতে জমার বাড়তি কর', res.timing.amount] : null,
      ['মোট কর', res.payable],
      res.paid ? ['আগেই কাটা/দেওয়া কর', -res.paid] : null
    ].filter(Boolean);

    const due = res.netPayable > 0, refund = res.refundable > 0;
    const bigValue = due ? res.netPayable : refund ? res.refundable : 0;
    const big = Bn.tk(bigValue);
    const caption = due ? 'আরও কর দিতে হবে' : refund ? 'বেশি দিয়েছেন — ফেরত পাওয়ার যোগ্য' : 'আপনাকে কোনো কর দিতে হবে না';
    // পাতা আঁকা হলে অঙ্কটা ০ থেকে গুনে ওঠে; কর ০ বা ফেরত হলে ছোট্ট উৎসব-ঝুরি
    setTimeout(() => celebrate(bigValue, !due), 60);
    return h('section', { class: 'card' },
      stepHead('calc', 'আপনার কর', caption + '। ' + 'মোট আয় ' + Bn.tk(res.totalIncomeShown) + '।'),
      h('div', { class: 'result-hero ' + (due ? 'due' : 'zero') },
        h('span', { class: 'result-cap' }, caption),
        h('span', { class: 'result-big' }, big),
        h('span', { class: 'result-meta' }, 'মোট আয় ' + Bn.tk(res.totalIncomeShown) + ' · করমুক্ত সীমা ' + Bn.tk(res.threshold.value))),
      h('ol', { class: 'breakdown' }, rows.map((r, i) => h('li', { class: i === rows.length - 1 || r[0] === 'মোট কর' ? 'strong' : '' },
        h('span', {}, r[0]), h('span', { class: 'amt' }, Bn.tk(r[1]))))),
      res.slab.rows.length ? h('details', { class: 'more' }, h('summary', {}, 'ধাপ অনুযায়ী কর কীভাবে হলো', Icon('chevron', 18)),
        h('div', {}, res.slab.rows.map((r) => line(Bn.tk(r.amount) + ' × ' + Bn.toBn(Math.round(r.rate * 100)) + '%', r.tax)))) : null,
      !res.aboveThreshold && res.totalIncomeShown > 0 ? callout('info', 'আপনার আয় করমুক্ত সীমার নিচে, তাই কর ০। তবুও রিটার্ন জমা দেওয়া উচিত: TIN থাকলে বা মোট আয় সীমার বেশি হলে রিটার্ন বাধ্যতামূলক।') : null,
      unverified.length ? callout('warn', h('strong', {}, 'যাচাই প্রয়োজন: '), unverified.join(', ') + '। এসব নিয়মে সূত্রগুলোর মধ্যে মতভেদ আছে। পোর্টালের হিসাবই চূড়ান্ত।') : null,
      Math.abs(res.difference) > 1 ? callout('bad', 'সম্পদ-খরচের হিসাব এখনো মেলেনি (পার্থক্য ' + Bn.tk(res.difference) + ')। ', h('button', { type: 'button', class: 'link', onclick: () => go('review') }, 'ঠিক করুন')) : null);
  }

  const reduceMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let celebratedFor = null;
  function celebrate(value, happy) {
    const hero = document.querySelector('.result-hero');
    if (!hero || reduceMotion()) return;
    const el = hero.querySelector('.result-big');
    if (value > 0 && el) {
      const t0 = performance.now(), dur = 900;
      const tick = (t) => {
        const p = Math.min(1, (t - t0) / dur);
        el.textContent = Bn.tk(Math.round(value * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
    // একই ফলাফলে বারবার ঝুরি নয়, শুধু প্রথমবার
    const key = value + ':' + happy;
    if (!happy || celebratedFor === key) return;
    celebratedFor = key;
    const box = h('div', { class: 'confetti', 'aria-hidden': 'true' });
    const colors = ['#ffd166', '#ffffff', '#7be0b4', '#f2a33a', '#9cc2ff', '#ff8fa3'];
    for (let i = 0; i < 34; i++) {
      const s = h('i', {
        style: 'left:' + (Math.random() * 100).toFixed(1) + '%;background:' + colors[i % colors.length] +
          ';animation-delay:' + (Math.random() * 0.5).toFixed(2) + 's;--dx:' + Math.round(Math.random() * 120 - 60) + 'px;--rot:' + Math.round(Math.random() * 720 - 360) + 'deg'
      });
      box.append(s);
    }
    hero.append(box);
    setTimeout(() => box.remove(), 2800);
  }

  const KIND = {
    type: { icon: 'keyboard', label: 'লিখুন' },
    select: { icon: 'pointer', label: 'বাছুন' },
    tick: { icon: 'tick', label: 'টিক দিন' },
    leave: { icon: 'ban', label: 'খালি / চাপবেন না' },
    check: { icon: 'eye', label: 'মিলিয়ে দেখুন' }
  };
  function renderGuide() {
    const { data, res } = results();
    const pages = window.PortalGuide.build(S, data, res);
    S.done = S.done || {};
    const doneCount = pages.filter((p) => S.done[p.id]).length;
    const firstOpen = pages.find((p) => !S.done[p.id]);
    return h('section', { class: 'guide' },
      h('div', { class: 'card' },
        stepHead('external', 'পোর্টালে কী লিখবেন', 'etaxnbr ডট gov ডট bd খুলে লগইন করুন। তারপর নিচের পেজগুলো এক এক করে মিলিয়ে পূরণ করুন।'),
        h('ol', { class: 'guide-intro' },
          h('li', {}, h('a', { href: R.portalUrl, target: '_blank', rel: 'noopener', class: 'btn primary' }, h('span', {}, 'etaxnbr.gov.bd খুলুন'), Icon('external', 18))),
          h('li', {}, 'নিজের TIN ও পাসওয়ার্ড দিয়ে লগইন করুন। পাসওয়ার্ড বা OTP কাউকে দেবেন না।'),
          h('li', {}, 'নিচের পেজগুলো এক এক করে মিলিয়ে পূরণ করুন। "কপি" চাপলে সংখ্যা কপি হবে, পোর্টালের ঘরে পেস্ট করুন। শেষ হলে "পূরণ করেছি" চাপুন।')),
        h('div', { class: 'period-note p-year big' }, Icon('calendar', 20),
          h('span', {}, h('strong', {}, 'মনে রাখুন: '), 'পোর্টালে সব আয়-খরচ লিখতে হয় ', h('strong', {}, 'পুরো বছরের মোট'), ', মাসিক নয়। আপনার মাসিক অঙ্ক থেকে আমরা হিসাব করে দিয়েছি। সম্পদ ও দেনা লিখতে হয় ৩০ জুন ২০২৬ তারিখে যা ছিল।')),
        h('div', { class: 'guide-progress' },
          h('div', { class: 'gp-top' }, h('span', {}, 'অগ্রগতি'), h('strong', {}, Bn.toBn(doneCount) + ' / ' + Bn.toBn(pages.length) + ' পেজ')),
          h('div', { class: 'progress' }, h('div', { class: 'bar', style: 'width:' + Math.round(doneCount / pages.length * 100) + '%' }))),
        h('ul', { class: 'legend' }, Object.keys(KIND).map((k) => h('li', { class: 'kind k-' + k }, Icon(KIND[k].icon, 14), KIND[k].label)))),
      pages.map((p, pi) => {
        const done = !!S.done[p.id];
        const det = h('details', { class: 'gpage' + (done ? ' is-done' : '') + (p.verified ? '' : ' unverified'), open: p === firstOpen ? true : null },
          h('summary', {},
            h('span', { class: 'gnum' }, done ? Icon('check', 16) : Bn.toBn(pi + 1)),
            h('span', { class: 'gtitle' }, p.title.replace(/^[০-৯]+\.\s*/, '')),
            !p.verified ? h('span', { class: 'gbadge' }, 'যাচাই হয়নি')
              : p.verified === 'doc' ? h('span', { class: 'gbadge doc' }, 'সরকারি নথি থেকে') : null,
            Icon('chevron', 20, 'gchev')),
          h('div', { class: 'gbody' },
            p.period ? h('div', { class: 'period-note ' + PERIOD[p.period.kind].cls }, Icon(PERIOD[p.period.kind].icon, 18), p.period.text) : null,
            p.intro ? h('p', { class: 'help' }, p.intro) : null,
            !p.verified ? callout('warn', 'এই পেজ আমরা এখনো নিজে দেখিনি; ঘরের নাম কিছুটা আলাদা হতে পারে।') : null,
            p.verified === 'doc' ? callout('info', 'ঘরের নাম NBR-এর সরকারি রিটার্ন ফর্ম (IT-11GA) ও ই-রিটার্ন FAQ থেকে নেওয়া। পোর্টালে সাজানো একটু আলাদা হতে পারে; ঘরের নাম মিলিয়ে বসান।') : null,
            h('ol', { class: 'rows' }, p.rows.map((r) => {
              const K = KIND[r.kind] || KIND.check;
              return h('li', { class: 'r r-' + r.kind },
                h('div', { class: 'lab' },
                  h('span', { class: 'kind k-' + r.kind, title: K.label }, Icon(K.icon, 14), h('span', { class: 'kind-t' }, K.label)),
                  h('code', {}, r.label), r.bn ? h('small', {}, r.bn) : null),
                h('div', { class: 'val' },
                  h('span', { class: r.sub ? 'typed' : 'plain' }, r.value, r.sub ? h('small', {}, r.sub) : null),
                  r.copy ? copyBtn(r.copy) : null));
            })),
            p.warn ? callout('warn', p.warn) : null,
            p.after ? h('p', { class: 'after' }, Icon('right', 16), p.after) : null,
            h('button', {
              type: 'button', class: 'btn ' + (done ? 'ghost' : 'primary') + ' done-btn', onclick: () => {
                S.done[p.id] = !done; save(); render();
                if (!done) {
                  // নতুন করে আঁকার পর পরের পেজের শুরুতে নিয়ে যাই
                  requestAnimationFrame(() => {
                    const nextEl = document.querySelectorAll('.gpage')[pi + 1];
                    if (nextEl) nextEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  });
                }
              }
            }, Icon(done ? 'refresh' : 'check', 18), h('span', {}, done ? 'আবার খুলুন' : 'এই পেজ পূরণ করেছি'))));
        return det;
      }),
      h('div', { class: 'card help-card' },
        h('p', {}, Icon('phone', 18), 'সাহায্য লাগলে NBR কল সেন্টার: ', h('a', { href: 'tel:' + R.helpline }, Bn.toBn(R.helpline))),
        h('p', { class: 'small' }, 'আপনার পাসওয়ার্ড, OTP বা NID কাউকে দেবেন না, আমাদেরও না।')));
  }

  function render(animate) {
    const steps = visibleSteps();
    const step = steps.find((s) => s.id === S.step) || steps[0];
    if (step.id !== 'welcome') S.lastStep = step.id;
    app.innerHTML = '';
    document.body.classList.toggle('is-welcome', step.id === 'welcome');
    if (step.id === 'welcome') {
      app.append(renderWelcome());
      return;
    }
    let body;
    if (step.custom === 'review') body = renderReview();
    else if (step.custom === 'result') body = renderResult();
    else if (step.custom === 'guide') body = renderGuide();
    else {
      const g = GROUPS.find((x) => x.id === step.group) || GROUPS[0];
      const gp = groupPeriod(step.group);
      const kinds = periodsIn(step.fields, gp);
      body = h('section', { class: 'card' },
        stepHead(g.icon, step.title, step.speak || step.title + '। ' + (step.help || '').replace(/\*\*/g, ''), step.help),
        kinds.length ? h('div', { class: 'period-strip' }, h('span', {}, 'এই পাতার অঙ্ক:'), kinds.map(periodBadge)) : null,
        h('div', { class: 'fields' }, step.fields.map((f) => renderField(f, S, () => render(false), gp))));
    }
    const main = h('main', { class: 'main' + (animate ? ' enter' : ''), id: 'main' }, body);
    app.append(h('div', { class: 'shell' },
      rail(step),
      h('div', { class: 'col' }, topbar(step), main, actionbar(step))));
    updateLive();
  }

  render();
})();
