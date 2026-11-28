/* অ্যাপের স্ক্রিন: প্রশ্নোত্তর, হিসাব মেলানো, ফলাফল ও পোর্টাল নির্দেশিকা।
 * সব তথ্য শুধু ব্যবহারকারীর নিজের ফোন/কম্পিউটারের ব্রাউজারে থাকে (localStorage)। */
(function () {
  'use strict';
  const R = window.TAX_RULES, E = window.TaxEngine, Bn = window.Bn, STEPS = window.STEPS;
  const KEY = 'tax-shohayok-2026-27';
  const app = document.getElementById('app');

  // ───────── অবস্থা (state) ─────────
  let S = load() || { step: 'welcome' };
  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* প্রাইভেট মোডে সেভ নাও হতে পারে */ }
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
    const jobs = (s.sources && s.sources.job ? s.jobs || [] : []).map((j) => {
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
    const rentals = (s.sources && s.sources.rent ? s.rentals || [] : []).map((r) => Object.assign({}, r, {
      annualRent: n(r.rentM) * (n(r.months) || 12)
    }));
    const e = s.expenses || {};
    const m12 = (k) => n(e[k + 'M']) * 12;
    const omitted = (s.priorOmitted || []).reduce((a, x) => a + n(x.value), 0);
    const on = (k) => !!(s.sources && s.sources[k]);
    return {
      profile: Object.assign({}, s.profile, { govtEmployee: (s.profile || {}).govtEmployee }),
      jobs: jobs,
      rentals: rentals,
      agriculture: on('agri') ? s.agriculture || {} : {},
      business: on('business') ? s.business || {} : {},
      financial: on('financial') ? s.financial || [] : [],
      capitalGains: on('capital') ? s.capitalGains || [] : [],
      otherIncome: on('other') ? s.otherIncome || [] : [],
      receipts: on('gift') ? s.receipts || [] : [],
      investments: s.investments || {},
      assets: Object.assign({ bankAccounts: [], cars: [], gold: [], nonAgriProperty: [], agriProperty: [] }, s.assets),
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
  function visibleSteps() { return STEPS.filter((st) => !st.when || st.when(S)); }
  function go(id) {
    S.step = id; save(); render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    Bn.stop();
  }
  function speakBtn(text) {
    return h('button', {
      class: 'speak', type: 'button', title: 'শুনুন', 'aria-label': 'পড়ে শোনান',
      onclick: () => {
        // কম্পিউটারের Chrome-এ বাংলা কণ্ঠ থাকে না; Edge-এ (অনলাইন কণ্ঠ) আর Android-এর Chrome-এ থাকে
        if (!Bn.speak(text)) toast('এই ব্রাউজারে বাংলা কণ্ঠ নেই। কম্পিউটারে Microsoft Edge-এ খুলুন, অথবা Android ফোনের Chrome-এ খুলুন (ফোনের Settings → Text-to-speech-এ বাংলা চালু রাখুন)।');
      }
    }, '🔊 শুনুন');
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
      class: 'copy', type: 'button',
      onclick: async (ev) => {
        try { await navigator.clipboard.writeText(text); }
        catch (e) {
          const ta = h('textarea', {}, text); document.body.append(ta); ta.select();
          try { document.execCommand('copy'); } catch (e2) { /* কিছু করার নেই */ }
          ta.remove();
        }
        ev.currentTarget.textContent = '✔ কপি হয়েছে';
        const btn = ev.currentTarget; setTimeout(() => { btn.textContent = '📋 কপি'; }, 1500);
      }
    }, '📋 কপি');
  }

  // ───────── ঘর (field) ─────────
  function numberInput(obj, key, hintFn, opts) {
    opts = opts || {};
    const cur = obj[key];
    const hint = h('div', { class: 'hint' });
    const update = () => { hint.textContent = hintFn ? hintFn(obj[key]) : ''; };
    const input = h('input', {
      type: 'text', inputmode: 'decimal', autocomplete: 'off',
      value: cur == null ? '' : String(cur), placeholder: opts.placeholder || '০',
      oninput: (ev) => {
        let v = Bn.parse(ev.target.value);
        if (v != null && opts.max != null && v > opts.max) v = opts.max;
        obj[key] = v; save(); update();
      },
      onchange: () => { if (opts.onchange) opts.onchange(); }
    });
    update();
    // "৳" চিহ্ন কিছু ফন্টে "৬" এর মতো দেখায়, তাই লেখায় "টাকা"
    return [h('div', { class: 'money' }, input, h('span', { class: 'unit' }, opts.int ? opts.unit || '' : 'টাকা')), hint];
  }

  function renderField(f, obj, rerender) {
    if (f.when && !f.when(obj)) return null;
    const label = f.label ? h('label', { class: 'q' }, f.label) : null;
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
        return h('div', { class: 'info' }, '💡 ', rich(f.text));
      case 'text':
        return wrap(h('input', {
          type: 'text', value: holder()[leaf] || '',
          oninput: (ev) => { holder()[leaf] = ev.target.value; save(); }
        }));
      case 'date':
        return wrap(h('input', {
          type: 'date', value: holder()[leaf] || '', max: '2026-06-30',
          onchange: (ev) => { holder()[leaf] = ev.target.value; save(); }
        }));
      case 'money':
        return wrap(...numberInput(holder(), leaf, (v) => (v ? '= ' + Bn.tk(v) : '')));
      case 'monthly': {
        const H = holder();
        const months = () => n(H[f.monthsKey]) || 12;
        return wrap(...numberInput(H, leaf, (v) => (v ? 'বছরে (× ' + Bn.toBn(months()) + ' মাস) = ' + Bn.tk(v * months()) : '')));
      }
      case 'int': {
        const H = holder();
        if (H[leaf] == null && f.def != null) { H[leaf] = f.def; save(); }
        // মাস বদলালে (ঘর ছেড়ে গেলে) বছরের হিসাব নতুন করে দেখাতে আবার আঁকি
        return wrap(...numberInput(H, leaf, null, { int: true, max: f.max, unit: f.unit, placeholder: f.def != null ? Bn.toBn(f.def) : '', onchange: rerender }));
      }
      case 'choice':
      case 'yesno': {
        const H = holder();
        const opts = f.options || [{ v: true, l: 'হ্যাঁ' }, { v: false, l: 'না' }];
        return wrap(h('div', { class: 'choices' + (f.type === 'yesno' ? ' two' : '') }, opts.map((o) =>
          h('button', {
            type: 'button', class: 'choice' + (H[leaf] === o.v ? ' on' : ''), 'aria-pressed': H[leaf] === o.v ? 'true' : 'false',
            onclick: () => { H[leaf] = o.v; save(); rerender(); }
          }, o.icon ? h('span', { class: 'ico' }, o.icon) : null, o.l))));
      }
      case 'multi': {
        const H = get(obj, f.key) || {};
        set(obj, f.key, H);
        return wrap(h('div', { class: 'tiles' }, f.options.map((o) =>
          h('button', {
            type: 'button', class: 'tile' + (H[o.k] ? ' on' : ''), 'aria-pressed': H[o.k] ? 'true' : 'false',
            onclick: () => { H[o.k] = !H[o.k]; save(); rerender(); }
          }, h('span', { class: 'ico' }, o.icon), h('span', {}, o.l), h('span', { class: 'tick' }, H[o.k] ? '✔' : '')))));
      }
      case 'list': {
        let arr = get(obj, f.key);
        if (!Array.isArray(arr)) { arr = []; set(obj, f.key, arr); }
        while (arr.length < (f.min || 0)) arr.push({});
        const cards = arr.map((item, i) => h('div', { class: 'item' },
          h('div', { class: 'item-head' },
            h('strong', {}, f.itemLabel + ' ' + Bn.toBn(i + 1)),
            arr.length > (f.min || 0) ? h('button', {
              type: 'button', class: 'link danger',
              onclick: () => { if (confirm('এটা মুছে ফেলবেন?')) { arr.splice(i, 1); save(); rerender(); } }
            }, '✕ মুছুন') : null),
          f.fields.map((sf) => renderField(sf, item, rerender))));
        return wrap(cards, h('button', {
          type: 'button', class: 'add', onclick: () => { arr.push({}); save(); rerender(); }
        }, f.addLabel));
      }
    }
    return null;
  }

  // ───────── স্ক্রিন ─────────
  function header(step) {
    const steps = visibleSteps();
    const idx = steps.findIndex((s) => s.id === step.id);
    const pct = Math.round((idx / (steps.length - 1)) * 100);
    return h('header', { class: 'top' },
      h('div', { class: 'beta' }, 'পরীক্ষামূলক সংস্করণ: কিছু নিয়ম এখনো যাচাই হচ্ছে। পোর্টালের হিসাবই চূড়ান্ত।'),
      h('div', { class: 'brand' }, h('span', { class: 'logo' }, 'কর'), h('span', {}, 'কর সহায়ক'), h('small', {}, 'করবর্ষ ' + R.taxYearBn)),
      step.id !== 'welcome' ? h('div', { class: 'progress', role: 'progressbar', 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100 },
        h('div', { class: 'bar', style: 'width:' + pct + '%' })) : null,
      step.group ? h('div', { class: 'crumb' }, step.group + ' · ধাপ ' + Bn.toBn(idx) + ' / ' + Bn.toBn(steps.length - 1)) : null);
  }

  function nav(step) {
    const steps = visibleSteps();
    const i = steps.findIndex((s) => s.id === step.id);
    const prev = steps[i - 1], next = steps[i + 1];
    return h('nav', { class: 'nav' },
      prev ? h('button', { type: 'button', class: 'btn ghost', onclick: () => go(prev.id) }, '← আগের') : h('span'),
      next ? h('button', { type: 'button', class: 'btn primary', onclick: () => go(next.id) }, step.id === 'welcome' ? 'শুরু করুন →' : 'পরের ধাপ →') : null);
  }

  function renderWelcome() {
    const hasData = Object.keys(S).length > 1;
    return h('section', { class: 'card hero' },
      h('h1', {}, 'আয়কর রিটার্ন, সহজ বাংলায়'),
      h('p', { class: 'lead' }, 'কয়েকটা সহজ প্রশ্নের উত্তর দিন। আমরা আপনার কর হিসাব করব, আর etaxnbr.gov.bd পোর্টালের ', h('strong', {}, 'প্রতিটি পেজের কোন ঘরে কী লিখবেন'), ' তা দেখিয়ে দেব।'),
      speakBtn('আয়কর রিটার্ন, সহজ বাংলায়। কয়েকটা সহজ প্রশ্নের উত্তর দিন। আমরা আপনার কর হিসাব করব, আর পোর্টালের প্রতিটি পেজে কোন ঘরে কী লিখবেন তা দেখিয়ে দেব।'),
      h('div', { class: 'need' },
        h('h3', {}, 'হাতের কাছে রাখুন'),
        h('ul', {},
          h('li', {}, '🪪 জাতীয় পরিচয়পত্র ও TIN'),
          h('li', {}, '📄 বেতনের কাগজ / পে-স্লিপ'),
          h('li', {}, '🏦 ব্যাংক স্টেটমেন্ট (৩০ জুন ২০২৬ এর ব্যালান্স)'),
          h('li', {}, '🧾 সঞ্চয়পত্র/ডিপিএস/বিমার কাগজ (থাকলে)'),
          h('li', {}, '📑 গত বছরের রিটার্নের কপি (থাকলে)'))),
      h('div', { class: 'privacy' }, '🔒 আপনার তথ্য শুধু এই ফোন/কম্পিউটারেই থাকে। কোথাও পাঠানো হয় না। পাসওয়ার্ড বা OTP আমরা কখনো চাই না।'),
      h('div', { class: 'row' },
        h('button', { type: 'button', class: 'btn primary big', onclick: () => go(visibleSteps()[1].id) }, hasData ? 'যেখানে ছিলেন সেখান থেকে চালিয়ে যান →' : 'শুরু করুন →'),
        hasData ? h('button', {
          type: 'button', class: 'btn ghost', onclick: () => {
            if (confirm('সব উত্তর মুছে নতুন করে শুরু করবেন?')) { S = { step: 'welcome' }; save(); render(); }
          }
        }, 'নতুন করে শুরু') : null),
      h('p', { class: 'small' }, 'এটা NBR-এর কোনো সরকারি সেবা নয়। চূড়ান্ত কর পোর্টাল নিজেই হিসাব করে।'));
  }

  function renderReview() {
    const { data, res } = results();
    const diff = res.difference;
    const box = h('section', { class: 'card' },
      h('h2', {}, 'হিসাব মিলছে কি না'),
      speakBtn('আপনার টাকা কোথা থেকে এলো আর কোথায় গেল, তা মিলতে হবে। পার্থক্য শূন্য হলে রিটার্ন ঠিক আছে।'),
      h('p', { class: 'help' }, 'পোর্টাল দেখে: বছরে যত টাকা এসেছে = যত খরচ হয়েছে + সম্পদ যত বেড়েছে। দুই পাশ সমান হতে হবে।'),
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
          line('মোট', res.totalOutflow, true))),
      h('div', { class: 'diff ' + (Math.abs(diff) <= 1 ? 'ok' : 'bad') },
        Math.abs(diff) <= 1 ? '✅ পার্থক্য ০। হিসাব মিলেছে!' : '⚠️ পার্থক্য: ' + Bn.tk(diff)));

    if (Math.abs(diff) > 1) {
      const fix = h('div', { class: 'fix' });
      if (diff > 0) {
        fix.append(
          h('p', {}, h('strong', {}, Bn.tk(diff)), ' এসেছে কিন্তু কোথায় গেছে তা লেখা নেই। সম্ভাব্য কারণ:'),
          h('ul', {},
            h('li', {}, 'কোনো খরচ বাদ পড়েছে (চিকিৎসা, অনুষ্ঠান, আত্মীয়কে দেওয়া টাকা)'),
            h('li', {}, 'কোনো সম্পদ বাদ পড়েছে (ব্যাংক হিসাব, ডিপিএস, নগদ)')),
          h('div', { class: 'row' },
            h('button', { type: 'button', class: 'btn ghost', onclick: () => go('specialExpenses') }, 'খরচ দেখুন'),
            h('button', { type: 'button', class: 'btn ghost', onclick: () => go('cash') }, 'সম্পদ দেখুন')),
          h('p', { class: 'small' }, 'নিশ্চিত হলে যে এই টাকা সংসার/চিকিৎসায় খরচ হয়েছে:'),
          h('button', {
            type: 'button', class: 'btn primary', onclick: () => {
              if (!confirm(Bn.tk(diff) + ' "চিকিৎসা ও অন্যান্য খরচ" এ যোগ হবে। এটা কি আসলেই খরচ হয়েছিল?')) return;
              set(S, 'expenses.other', n(get(S, 'expenses.other')) + diff); save(); render();
            }
          }, 'হ্যাঁ, এটা খরচ হয়েছে — যোগ করুন'));
      } else {
        fix.append(
          h('p', {}, 'খরচ আর জমার পরিমাণ আয়ের চেয়ে ', h('strong', {}, Bn.tk(-diff)), ' বেশি। এই টাকা কোথা থেকে এলো তা দেখাতে হবে:'),
          h('ul', {},
            h('li', {}, 'কারো কাছ থেকে ঋণ নিয়েছেন? → দেনা অংশে লিখুন'),
            h('li', {}, 'মা-বাবা/আত্মীয়ের উপহার পেয়েছেন? → আয়ের উৎসে "উপহার" বাছুন'),
            h('li', {}, 'গত বছরের জমানো টাকা খরচ করেছেন? → গত বছরের নিট সম্পদ ঠিক আছে কি না দেখুন'),
            h('li', {}, 'খরচ বেশি লিখে ফেলেছেন? → খরচ আবার দেখুন')),
          h('div', { class: 'row' },
            h('button', { type: 'button', class: 'btn ghost', onclick: () => go('liabilities') }, 'দেনা'),
            h('button', { type: 'button', class: 'btn ghost', onclick: () => go('sources') }, 'উপহার'),
            h('button', { type: 'button', class: 'btn ghost', onclick: () => go('prior') }, 'গত বছরের সম্পদ'),
            h('button', { type: 'button', class: 'btn ghost', onclick: () => go('expenses') }, 'খরচ')));
      }
      box.append(fix);
    }
    if (n(data.expenses.food) === 0 && res.expenseAndTax === 0) {
      box.append(h('div', { class: 'warn' }, 'আপনি কোনো খরচ লেখেননি। সবারই কিছু না কিছু সংসার খরচ থাকে। খরচ ০ দেখালে রিটার্ন প্রশ্নবিদ্ধ হতে পারে।'));
    }
    return box;
  }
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

    const steps = [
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

    const headline = res.netPayable > 0
      ? 'আপনাকে আরও ' + Bn.tk(res.netPayable) + ' কর দিতে হবে'
      : res.refundable > 0 ? 'আপনি ' + Bn.tk(res.refundable) + ' বেশি দিয়েছেন (ফেরত পাওয়ার যোগ্য)'
        : 'আপনাকে কোনো কর দিতে হবে না';
    return h('section', { class: 'card' },
      h('h2', {}, 'আপনার কর'),
      h('div', { class: 'big-number ' + (res.netPayable > 0 ? 'due' : 'zero') }, headline),
      speakBtn(headline + '। মোট আয় ' + Bn.tk(res.totalIncomeShown) + '।'),
      h('div', { class: 'ledger single' }, steps.map((s) => line(s[0], s[1]))),
      res.slab.rows.length ? h('details', {}, h('summary', {}, 'ধাপ অনুযায়ী কর কীভাবে হলো'),
        h('div', {}, res.slab.rows.map((r) => line(Bn.tk(r.amount) + ' × ' + Bn.toBn(Math.round(r.rate * 100)) + '%', r.tax)))) : null,
      !res.aboveThreshold && res.totalIncomeShown > 0 ? h('p', { class: 'info' }, '💡 আপনার আয় করমুক্ত সীমার নিচে, তাই কর ০। তবুও রিটার্ন জমা দেওয়া উচিত: TIN থাকলে বা মোট আয় সীমার বেশি হলে রিটার্ন বাধ্যতামূলক।') : null,
      unverified.length ? h('div', { class: 'warn' }, '⚠️ যাচাই প্রয়োজন: ' + unverified.join(', ') + '। এসব নিয়মে সূত্রগুলোর মধ্যে মতভেদ আছে। পোর্টালের হিসাবই চূড়ান্ত।') : null,
      Math.abs(res.difference) > 1 ? h('div', { class: 'warn' }, '⚠️ সম্পদ-খরচের হিসাব এখনো মেলেনি (পার্থক্য ' + Bn.tk(res.difference) + ')। আগের ধাপে ঠিক করে নিন।') : null);
  }

  function renderGuide() {
    const { data, res } = results();
    const pages = window.PortalGuide.build(S, data, res);
    const kindIcon = { type: '⌨️', select: '👆', tick: '☑️', leave: '⛔', check: '👀' };
    return h('section', { class: 'guide' },
      h('div', { class: 'card' },
        h('h2', {}, 'পোর্টালে কী লিখবেন'),
        h('p', {}, '১) ', h('a', { href: R.portalUrl, target: '_blank', rel: 'noopener' }, 'etaxnbr.gov.bd'), ' খুলে নিজের মোবাইল নম্বর ও পাসওয়ার্ড দিয়ে লগইন করুন। ২) নিচের পেজগুলো এক এক করে মিলিয়ে পূরণ করুন। "📋 কপি" চাপলে সংখ্যা কপি হবে, পোর্টালের ঘরে পেস্ট করুন।'),
        h('div', { class: 'legend' }, '⌨️ লিখুন · 👆 বাছুন · ☑️ টিক দিন · ⛔ খালি রাখুন/চাপবেন না · 👀 মিলিয়ে দেখুন'),
        h('div', { class: 'row' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => window.print() }, '🖨️ প্রিন্ট / PDF'))),
      pages.map((p) => h('article', { class: 'card page' + (p.verified ? '' : ' unverified') },
        h('h3', {}, p.title),
        !p.verified ? h('div', { class: 'badge' }, 'এই পেজ এখনো যাচাই হয়নি: ঘরের নাম কিছুটা আলাদা হতে পারে') : null,
        p.intro ? h('p', { class: 'help' }, p.intro) : null,
        h('ol', { class: 'rows' }, p.rows.map((r) => h('li', { class: 'r r-' + r.kind },
          h('div', { class: 'lab' }, h('span', { class: 'k' }, kindIcon[r.kind] || ''), h('code', {}, r.label), r.bn ? h('small', {}, r.bn) : null),
          h('div', { class: 'val' },
            h('span', { class: r.sub ? 'typed' : '' }, r.value, r.sub ? h('small', {}, r.sub) : null),
            r.copy ? copyBtn(r.copy) : null)))),
        p.warn ? h('div', { class: 'warn' }, '⚠️ ' + p.warn) : null,
        p.after ? h('p', { class: 'after' }, '➡️ ' + p.after) : null)),
      h('div', { class: 'card' },
        h('p', {}, 'সাহায্য লাগলে NBR কল সেন্টার: ', h('a', { href: 'tel:' + R.helpline }, Bn.toBn(R.helpline))),
        h('p', { class: 'small' }, 'আপনার পাসওয়ার্ড, OTP বা NID কাউকে দেবেন না, আমাদেরও না।')));
  }

  function render() {
    const steps = visibleSteps();
    let step = steps.find((s) => s.id === S.step) || steps[0];
    app.innerHTML = '';
    app.append(header(step));
    const main = h('main', {});
    if (step.custom === 'welcome') main.append(renderWelcome());
    else if (step.custom === 'review') main.append(renderReview());
    else if (step.custom === 'result') main.append(renderResult());
    else if (step.custom === 'guide') main.append(renderGuide());
    else {
      const card = h('section', { class: 'card' },
        h('div', { class: 'title-row' }, h('h2', {}, step.title), speakBtn(step.speak || step.title + '। ' + (step.help || '').replace(/\*\*/g, ''))),
        step.help ? h('p', { class: 'help' }, rich(step.help)) : null,
        step.fields.map((f) => renderField(f, S, render)));
      main.append(card);
    }
    if (step.id !== 'welcome') main.append(nav(step));
    app.append(main);
  }

  render();
})();
