// nutricrew.app/join?ref=CODE
//
// The app builds this link for a partner (ReferralService.referralUrl in
// lib/services/referral_service.dart). The page shows the code large, with a
// copy button, so the visitor can type it at checkout after installing.
//
// Everything happens in the visitor's browser: the code is read from the
// address bar and written into the page. Nothing is saved and nothing is sent
// anywhere; test/site_legal_test.dart checks this file for that.
(function () {
  'use strict';

  var params = new URLSearchParams(location.search);

  // Partner codes are stored trimmed and in capitals (supabase/affiliates.sql),
  // e.g. SARA10. Anything that is not a short run of letters, digits, - or _
  // is treated as no code at all rather than shown back to the visitor.
  var raw = (params.get('ref') || '').trim();
  var code = /^[\p{L}\p{N}_-]{1,40}$/u.test(raw) ? raw.toUpperCase() : '';

  var views = document.querySelectorAll('[data-lang]');

  function pickLanguage() {
    var asked = (params.get('lang') || '').slice(0, 2).toLowerCase();
    if (asked === 'ar' || asked === 'en') return asked;
    var prefs = navigator.languages || [navigator.language || 'en'];
    for (var i = 0; i < prefs.length; i++) {
      var two = String(prefs[i]).slice(0, 2).toLowerCase();
      if (two === 'ar' || two === 'en') return two;
    }
    return 'en';
  }

  function show(lang) {
    views.forEach(function (view) {
      var on = view.getAttribute('data-lang') === lang;
      view.hidden = !on;
      if (on) document.title = view.getAttribute('data-title');
    });
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }

  // With a code: the code card. Without: the "missing code" message.
  document.querySelectorAll('.js-with-code').forEach(function (el) {
    el.hidden = !code;
  });
  document.querySelectorAll('.js-no-code').forEach(function (el) {
    el.hidden = !!code;
  });
  document.querySelectorAll('.js-code').forEach(function (el) {
    el.textContent = code;
  });

  function copyText(text, codeEl) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () {
        return selectAndCopy(codeEl);
      });
    }
    return selectAndCopy(codeEl);
  }

  // Older browsers, in-app browsers that refuse the clipboard API, or a page
  // opened over plain http: select the code and ask the browser to copy it.
  // If that is refused too, the code stays selected for a manual copy.
  function selectAndCopy(codeEl) {
    return new Promise(function (resolve, reject) {
      var range = document.createRange();
      range.selectNodeContents(codeEl);
      var selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      if (ok) { selection.removeAllRanges(); resolve(); } else { reject(); }
    });
  }

  document.querySelectorAll('.js-copy').forEach(function (button) {
    var card = button.closest('.code-card');
    var codeEl = card.querySelector('.js-code');
    var status = card.querySelector('.js-status');
    var idle = button.textContent;
    var timer = 0;
    button.addEventListener('click', function () {
      copyText(code, codeEl).then(function () {
        button.textContent = button.getAttribute('data-done');
        button.classList.add('done');
        status.textContent = '';
        clearTimeout(timer);
        timer = setTimeout(function () {
          button.textContent = idle;
          button.classList.remove('done');
        }, 2500);
      }, function () {
        // Copy refused: leave the code selected and say how to copy it.
        status.textContent = button.getAttribute('data-failed');
      });
    });
  });

  document.querySelectorAll('.js-lang').forEach(function (button) {
    button.addEventListener('click', function () {
      var lang = button.getAttribute('data-to');
      show(lang);
      params.set('lang', lang);
      history.replaceState(null, '', location.pathname + '?' + params.toString());
      window.scrollTo(0, 0);
    });
  });

  show(pickLanguage());
})();
