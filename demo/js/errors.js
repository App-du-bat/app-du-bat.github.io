// Erreurs du navigateur (pages de l'artisan connecté) notées dans le journal des erreurs de la console.
// Au plus 5 par page ; ni les scripts d'ailleurs (extensions du navigateur), ni les coupures de réseau.
(function () {
  'use strict';
  var sent = 0, seen = {};

  function report(message, source, line, column) {
    var box = document.querySelector('[data-error-report]');
    if (!box || sent >= 5 || navigator.onLine === false) { return; }
    source = String(source || '');
    if (source && source.indexOf(location.origin + '/') !== 0) { return; }
    message = String(message || '').slice(0, 500);
    if (!message || message === 'Script error.') { return; }
    var key = message + '|' + source + '|' + line;
    if (seen[key]) { return; }
    seen[key] = true;
    sent++;
    try {
      fetch(box.getAttribute('data-error-report'), {
        method: 'POST',
        credentials: 'same-origin',
        keepalive: true,
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-TOKEN': box.getAttribute('data-token') || '' },
        body: JSON.stringify({ message: message, source: source.slice(location.origin.length).split('?')[0], line: Number(line) || 0, column: Number(column) || 0, page: location.pathname })
      }).catch(function () { /* ignoré */ });
    } catch (e) { /* ignoré */ }
  }

  window.addEventListener('error', function (event) {
    if (event.target && event.target !== window) { return; }
    report(event.message, event.filename, event.lineno, event.colno);
  });

  window.addEventListener('unhandledrejection', function (event) {
    var reason = event.reason || {};
    var text = String(reason.message || reason);
    if (reason.name === 'AbortError' || (reason.name === 'TypeError' && /fetch|network|load failed/i.test(text))) { return; }
    var at = String(reason.stack || '').match(/(https?:\/\/[^\s)]+?):(\d+):(\d+)/) || [];
    report((reason.name && reason.message ? reason.name + ': ' : '') + text, at[1] || '', at[2], at[3]);
  });
})();
