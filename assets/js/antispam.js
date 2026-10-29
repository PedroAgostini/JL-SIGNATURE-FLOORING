/* JL Signature Flooring: antispam.
   1. Forms: honeypots, a minimum fill time, a human-input check, content rules and a soft rate limit.
      main.js asks JLSpam.check(form, data) before sending a lead to Web3Forms.
   2. Email: addresses are written as data-mail-user / data-mail-domain and assembled here,
      so harvesters that scan the HTML never see a full address. */
(function () {
  'use strict';

  var loadedAt = Date.now();
  var human = false;
  var MIN_MS = 3000;              // nobody fills a 3 step form in under 3 seconds
  var LIMIT = 3;                  // sends allowed per browser...
  var WINDOW_MS = 15 * 60 * 1000; // ...in 15 minutes
  var STORE = 'jl-sends';
  var TRAPS = ['botcheck', 'company_website'];
  var LINK = /(https?:\/\/|www\.|\[url|<a\s|\.(ru|cn|xyz|top|click)\b)/i;
  var WORDS = /\b(seo|backlinks?|guest post|crypto|bitcoin|forex|casino|viagra|cialis|porn|escort|loan offer|rank (your|on)|first page of google|web ?design services?)\b/i;

  ['pointerdown', 'keydown', 'touchstart', 'scroll'].forEach(function (ev) {
    window.addEventListener(ev, function () { human = true; }, { once: true, passive: true });
  });

  function readSends() {
    try {
      var list = JSON.parse(localStorage.getItem(STORE) || '[]');
      var now = Date.now();
      return list.filter(function (t) { return now - t < WINDOW_MS; });
    } catch (e) { return []; }
  }

  /* 'ok'     send it
     'silent' looks like a bot: show the normal thank you, send nothing
     'limit'  too many sends from this browser: ask them to call instead */
  function check(form, data) {
    if (TRAPS.some(function (k) { return data[k]; })) return 'silent';
    if (Date.now() - loadedAt < MIN_MS || !human) return 'silent';
    var name = String(data.name || '');
    if (name.length > 60 || LINK.test(name) || /@/.test(name) || (name.match(/\d/g) || []).length > 3) return 'silent';
    var text = [data.message, data.name, data.email].join(' ');
    if ((String(data.message || '').match(/https?:\/\//gi) || []).length > 1 || WORDS.test(text)) return 'silent';
    if (/[Ѐ-ӿ一-鿿]/.test(text)) return 'silent';
    if (readSends().length >= LIMIT) return 'limit';
    return 'ok';
  }

  function strip(data) {
    TRAPS.forEach(function (k) { delete data[k]; });
    return data;
  }

  function sent() {
    try {
      var list = readSends();
      list.push(Date.now());
      localStorage.setItem(STORE, JSON.stringify(list));
    } catch (e) { /* storage blocked: the limit simply does not apply */ }
  }

  window.JLSpam = { check: check, strip: strip, sent: sent };

  /* ---------- email links ---------- */
  function wireMail() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-mail-user]'), function (a) {
      var addr = a.getAttribute('data-mail-user') + '@' + a.getAttribute('data-mail-domain');
      a.setAttribute('href', 'mailto:' + addr);
      if (a.hasAttribute('data-mail-show')) a.textContent = addr;
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wireMail);
  else wireMail();
})();
