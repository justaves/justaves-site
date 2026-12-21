// JustAves: theme toggle, carousels, poster hover previews
(function () {
  var root = document.documentElement;

  // Theme: cream (light) by default; the visitor's choice is remembered.
  function setTheme(t) {
    root.dataset.theme = t;
    try { localStorage.setItem('theme', t); } catch (e) {}
    document.querySelectorAll('.theme').forEach(function (b) {
      b.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false');
      b.setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    });
    var m = document.querySelector('meta[name=theme-color]');
    if (m) m.setAttribute('content', t === 'dark' ? '#2A1A12' : '#F5F3F0');
  }
  setTheme(root.dataset.theme === 'dark' ? 'dark' : 'light');
  document.querySelectorAll('.theme').forEach(function (b) {
    b.addEventListener('click', function () { setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'); });
  });

  // Carousels: [data-carousel] > .slide, with optional data-autoplay (seconds)
  document.querySelectorAll('[data-carousel]').forEach(function (c) {
    var slides = [].slice.call(c.querySelectorAll('.slide'));
    if (!slides.length) return;
    var dots = c.querySelector('.dots'), count = c.querySelector('.count'), i = 0, timer = null;
    var auto = parseFloat(c.getAttribute('data-autoplay') || '0');
    if (dots) slides.forEach(function () { dots.appendChild(document.createElement('i')); });
    function show(n) {
      i = (n + slides.length) % slides.length;
      slides.forEach(function (s, k) { s.classList.toggle('on', k === i); s.setAttribute('aria-hidden', k === i ? 'false' : 'true'); });
      if (dots) [].forEach.call(dots.children, function (d, k) { d.classList.toggle('on', k === i); });
      if (count) count.textContent = ('0' + (i + 1)).slice(-2) + ' / ' + ('0' + slides.length).slice(-2);
    }
    function restart() { if (!auto) return; clearInterval(timer); timer = setInterval(function () { show(i + 1); }, auto * 1000); }
    var prev = c.querySelector('.cprev'), next = c.querySelector('.cnext');
    if (prev) prev.addEventListener('click', function () { show(i - 1); restart(); });
    if (next) next.addEventListener('click', function () { show(i + 1); restart(); });
    c.addEventListener('mouseenter', function () { clearInterval(timer); });
    c.addEventListener('mouseleave', restart);
    var x0 = null;
    c.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    c.addEventListener('touchend', function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) { show(i + (dx < 0 ? 1 : -1)); restart(); } x0 = null; });
    show(0);
    // start the carousel (and its timer) on slide 1 when it scrolls into view
    if ('IntersectionObserver' in window) {
      var seen = false;
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) { if (!seen) { seen = true; show(0); } restart(); }
          else clearInterval(timer);
        });
      }, { threshold: 0.4 }).observe(c);
    } else restart();
  });

  // Poster hover previews: data-video (mp4 loop) or data-yt (YouTube, muted loop).
  var canHover = window.matchMedia('(hover: hover)').matches;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (canHover && !calm) {
    document.querySelectorAll('.poster[data-video], .poster[data-yt]').forEach(function (p) {
      var t = null, media = null;
      p.addEventListener('mouseenter', function () {
        t = setTimeout(function () {
          if (!media) {
            if (p.dataset.video) {
              media = document.createElement('video');
              media.src = p.dataset.video; media.muted = true; media.loop = true; media.playsInline = true;
              p.insertBefore(media, p.querySelector('.c'));
            } else {
              media = document.createElement('iframe');
              var id = p.dataset.yt, start = p.dataset.start || 0;
              media.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&mute=1&controls=0&loop=1&playlist=' + id + '&start=' + start + '&modestbranding=1&playsinline=1';
              media.allow = 'autoplay; encrypted-media'; media.tabIndex = -1; media.setAttribute('aria-hidden', 'true');
              p.insertBefore(media, p.querySelector('.c'));
            }
          }
          if (media.play) media.play().catch(function () {});
          p.classList.add('playing');
        }, 450);
      });
      p.addEventListener('mouseleave', function () {
        clearTimeout(t); p.classList.remove('playing');
        if (media && media.pause) media.pause();
        if (media && media.tagName === 'IFRAME') { media.remove(); media = null; }
      });
    });
  }
})();

// collaborations ticker pause
document.querySelectorAll('.collab .tpause').forEach(function (b) {
  b.addEventListener('click', function () {
    var c = b.closest('.collab'), on = c.classList.toggle('paused');
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.textContent = on ? 'Play' : 'Pause';
  });
});

// Motion: any element with data-loop="clip.mp4" swaps its image for a muted looping video
// when it scrolls into view. Skipped for reduced motion and on save-data connections.
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var saveData = navigator.connection && navigator.connection.saveData;
  if (reduce || saveData || !('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var el = e.target, v = el.querySelector('video.loopv');
      if (e.isIntersecting) {
        if (!v) {
          var img = el.querySelector('img');
          v = document.createElement('video');
          v.className = 'loopv'; v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', '');
          v.preload = 'auto'; if (img) v.poster = img.currentSrc || img.src;
          v.src = el.getAttribute('data-loop');
          v.addEventListener('canplay', function () { el.classList.add('is-moving'); }, { once: true });
          el.appendChild(v);
        }
        var p = v.play(); if (p && p.catch) p.catch(function () {});
      } else if (v) { v.pause(); }
    });
  }, { threshold: 0.25 });
  document.querySelectorAll('[data-loop]').forEach(function (el) { io.observe(el); });
})();
