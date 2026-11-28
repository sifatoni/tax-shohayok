/* বাংলা সংখ্যা, টাকা লেখা আর কণ্ঠে পড়ে শোনানোর ছোট সহায়ক */
(function (root) {
  'use strict';
  var BN = '০১২৩৪৫৬৭৮৯';

  function toBn(s) {
    return String(s).replace(/[0-9]/g, function (d) { return BN[d]; });
  }
  function toEn(s) {
    return String(s).replace(/[০-৯]/g, function (d) { return String(BN.indexOf(d)); });
  }
  // "২,৪০,০০০", "240000", "2.5" সব বুঝে সংখ্যা বানায়। খালি হলে null।
  function parse(s) {
    if (s === null || s === undefined) return null;
    var t = toEn(String(s)).replace(/[,\s৳টাকা]/g, '').trim();
    if (t === '') return null;
    var v = Number(t);
    return isFinite(v) ? v : null;
  }
  // ভারতীয়/বাংলাদেশি কমা: 12,34,567
  function group(v) {
    var neg = v < 0;
    var s = String(Math.round(Math.abs(v)));
    var last3 = s.slice(-3), rest = s.slice(0, -3);
    if (rest) rest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',';
    return (neg ? '-' : '') + rest + last3;
  }
  function tk(v) { return toBn(group(Number(v) || 0)) + ' টাকা'; }
  function num(v) { return toBn(group(Number(v) || 0)); }
  function plain(v) { return String(Math.round(Number(v) || 0)); }

  var voice = null;
  function pickVoice() {
    if (!('speechSynthesis' in root)) return null;
    var list = root.speechSynthesis.getVoices();
    voice = list.find(function (v) { return /^bn/i.test(v.lang); }) || null;
    return voice;
  }
  if ('speechSynthesis' in root) {
    pickVoice();
    root.speechSynthesis.onvoiceschanged = pickVoice;
  }
  function canSpeak() { return 'speechSynthesis' in root && !!(voice || pickVoice()); }
  function speak(text) {
    if (!('speechSynthesis' in root)) return false;
    root.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text);
    u.lang = (voice && voice.lang) || 'bn-BD';
    if (voice) u.voice = voice;
    u.rate = 0.9;
    root.speechSynthesis.speak(u);
    return !!voice;
  }
  function stop() { if ('speechSynthesis' in root) root.speechSynthesis.cancel(); }

  root.Bn = { toBn: toBn, toEn: toEn, parse: parse, tk: tk, num: num, plain: plain, group: group, speak: speak, stop: stop, canSpeak: canSpeak };
})(window);
