/* assets/js/site-fx.js
   Small progressive enhancements for the centered layouts. No dependencies.
   - marks recent news items (see _data/news.yml) so they get a "NEW" badge
   - shows a reading progress bar on blog posts and project pages
*/

(function () {
  'use strict';

  var NEW_FOR_DAYS = 30;
  var DAY = 24 * 60 * 60 * 1000;

  function markRecentNews() {
    var items = document.querySelectorAll('[data-news-date]');
    var now = Date.now();
    Array.prototype.forEach.call(items, function (item) {
      var parts = item.getAttribute('data-news-date').split('-');
      if (parts.length !== 3) { return; }
      var date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      if (isNaN(date.getTime())) { return; }
      if (now - date.getTime() < NEW_FOR_DAYS * DAY) {
        item.classList.add('is-new');
      }
    });
  }

  function readingProgress() {
    var article = document.querySelector('.post-centered__content');
    if (!article) { return; }

    var bar = document.createElement('div');
    bar.className = 'reading-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);

    var ticking = false;

    function update() {
      ticking = false;
      var rect = article.getBoundingClientRect();
      var distance = rect.height - window.innerHeight;
      var progress = distance > 0 ? -rect.top / distance : (rect.top < 0 ? 1 : 0);
      progress = Math.max(0, Math.min(1, progress));
      bar.style.transform = 'scaleX(' + progress + ')';
    }

    function requestUpdate() {
      if (ticking) { return; }
      ticking = true;
      window.requestAnimationFrame(update);
    }

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);
    update();
  }

  markRecentNews();
  readingProgress();
})();
