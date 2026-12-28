// Turbine Tomorrow — shared site behaviour (nav only; no animation libraries)
(function () {
  var toggle = document.querySelector('.nav-toggle');
  var links = document.querySelector('.nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', function () {
      var isOpen = links.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });
    links.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        links.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }
})();

// Page view counter in the footer: one total for the whole site, kept by the
// free Abacus service (https://abacus.jasoncameron.dev). Every page load on the
// published site adds one; local previews only read the total. If the service
// can't be reached, the counter stays hidden.
(function () {
  var LIVE_HOST = 'turbinetomorrow.github.io';
  var el = document.getElementById('pageViews');
  if (!el || !window.fetch) return;

  var action = location.hostname === LIVE_HOST ? 'hit' : 'get';
  fetch('https://abacus.jasoncameron.dev/' + action + '/' + LIVE_HOST + '/page-views', { cache: 'no-store' })
    .then(function (resp) {
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      return resp.json();
    })
    .then(function (data) {
      var views = Number(data.value);
      if (!(views > 0)) return;
      el.textContent = views.toLocaleString('en-IN') + (views === 1 ? ' page view' : ' page views');
      el.hidden = false;
    })
    .catch(function () {});
})();
