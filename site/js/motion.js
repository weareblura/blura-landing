(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  function applyGrid() {
    var base = 16;
    var width = 1920;
    var w = window.innerWidth;
    var reduction = ((width - w) / width) * 100;
    var size = base - (base * (reduction * 0.6666)) / 100;
    if (size > base) document.documentElement.style.fontSize = size + "px";
    else document.documentElement.style.removeProperty("font-size");
  }
  applyGrid();
  window.addEventListener("resize", applyGrid);

  var loader = document.querySelector(".loader");
  var fill = document.querySelector(".loader-fill");
  var count = document.querySelector(".loader-count");
  if (loader && !reduce) {
    var start = performance.now();
    var fillMs = 1300;
    function ease(t) {
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }
    function tick(now) {
      var t = Math.min(1, (now - start) / fillMs);
      var n = Math.round(ease(t) * 100);
      if (fill) fill.style.width = n + "%";
      if (count) count.textContent = String(n).padStart(3, "0");
      if (t < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    loader.addEventListener("animationend", function () { loader.remove(); });
  } else if (loader) {
    loader.remove();
  }

  var clock = document.querySelector("[data-clock]");
  function paintClock() {
    if (!clock) return;
    var now = new Date();
    var time = new Intl.DateTimeFormat("en-GB", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: "Europe/London"
    }).format(now).replace(" ", "").toLowerCase();
    var date = new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Europe/London"
    }).format(now);
    clock.textContent = time + " · " + date;
  }
  paintClock();
  setInterval(paintClock, 1000);

  var menu = document.querySelector(".menu");
  if (menu) {
    menu.addEventListener("toggle", function () {
      document.documentElement.style.overflow = menu.open ? "hidden" : "";
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && menu.open) menu.open = false;
    });
    menu.querySelectorAll("a, .menu-close").forEach(function (link) {
      link.addEventListener("click", function () { menu.open = false; });
    });
  }

  var slides = [
    ["Clarity", "See what’s holding you back."],
    ["Direction", "Know where to focus next."],
    ["Growth", "Move forward with purpose."]
  ];
  var slide = 0;
  var cap = document.querySelector("[data-cap]");
  var title = document.querySelector("[data-title]");
  function showSlide(next) {
    slide = ((next % slides.length) + slides.length) % slides.length;
    if (cap) cap.textContent = slides[slide][0];
    if (title) title.textContent = slides[slide][1];
    document.querySelectorAll(".dots button").forEach(function (dot, index) {
      if (index === slide) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
  }
  document.querySelectorAll("[data-slide]").forEach(function (button) {
    button.addEventListener("click", function () {
      showSlide(Number(button.getAttribute("data-slide")));
    });
  });

  var reveal = document.querySelector("[data-reveal]");
  if (reveal && fine && !reduce && window.innerWidth >= 900) {
    var base = reveal.querySelector("img");
    var canvas = reveal.querySelector("canvas");
    var ctx = canvas.getContext("2d");
    var after = new Image();
    after.src = "/hero/fixed.svg";
    var points = [];
    var last = null;
    var idle = 0;
    var running = false;
    var cover = document.createElement("canvas");
    var brush = document.createElement("canvas");
    var radius = 120;

    function size() {
      var rect = reveal.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      radius = Math.max(48, Math.min(143, rect.width * 0.09)) * dpr;
      drawCover();
    }
    function drawCover() {
      if (!after.complete || !after.naturalWidth) return;
      cover.width = canvas.width;
      cover.height = canvas.height;
      var c = cover.getContext("2d");
      var scale = Math.max(cover.width / after.naturalWidth, cover.height / after.naturalHeight);
      var w = after.naturalWidth * scale;
      var h = after.naturalHeight * scale;
      c.clearRect(0, 0, cover.width, cover.height);
      c.drawImage(after, (cover.width - w) / 2, (cover.height - h) / 2, w, h);
    }
    function stamp(x, y) {
      var d = Math.ceil(radius * 2);
      brush.width = d;
      brush.height = d;
      var b = brush.getContext("2d");
      var g = b.createRadialGradient(radius, radius, 0, radius, radius, radius);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.55, "rgba(255,255,255,0.82)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      b.fillStyle = g;
      b.fillRect(0, 0, d, d);
      b.globalCompositeOperation = "source-in";
      b.drawImage(cover, x - radius, y - radius, d, d, 0, 0, d, d);
      ctx.globalCompositeOperation = "source-over";
      ctx.drawImage(brush, x - radius, y - radius);
    }
    function frame() {
      running = false;
      if (!points.length) {
        idle += 1;
        if (idle > 120) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          return;
        }
      } else idle = 0;
      var fade = points.length ? 0.016 : Math.min(0.016 + idle * 0.004, 0.5);
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0,0,0," + fade + ")";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      points.splice(0).forEach(stamp);
      if (idle <= 120) requestAnimationFrame(queue);
    }
    function queue() {
      if (!running) {
        running = true;
        requestAnimationFrame(frame);
      }
    }
    function local(event) {
      var rect = canvas.getBoundingClientRect();
      var dpr = canvas.width / rect.width;
      return { x: (event.clientX - rect.left) * dpr, y: (event.clientY - rect.top) * dpr };
    }
    window.addEventListener("pointermove", function (event) {
      if (reveal.classList.contains("is-fixed")) return;
      var point = local(event);
      if (point.x < -radius || point.y < -radius || point.x > canvas.width + radius || point.y > canvas.height + radius) {
        last = null;
        return;
      }
      if (!last) last = point;
      var dx = point.x - last.x;
      var dy = point.y - last.y;
      var dist = Math.hypot(dx, dy);
      var step = Math.max(radius * 0.3, 1);
      var n = Math.min(Math.ceil(dist / step), 60);
      for (var i = 1; i <= n; i++) {
        points.push({ x: last.x + (dx * i) / n, y: last.y + (dy * i) / n });
      }
      last = point;
      queue();
    });
    after.onload = drawCover;
    if (window.ResizeObserver) new ResizeObserver(size).observe(reveal);
    size();
  } else {
    var unused = reveal && reveal.querySelector("canvas");
    if (unused) unused.remove();
  }

  var toggle = document.querySelector("[data-fixed]");
  if (toggle && reveal) {
    toggle.addEventListener("click", function () {
      var on = reveal.classList.toggle("is-fixed");
      var img = reveal.querySelector("img");
      img.src = on ? "/hero/fixed.svg" : "/hero/messy.svg";
      toggle.textContent = on ? "Show the leaks" : "Show the fixed path";
      var canvas = reveal.querySelector("canvas");
      if (canvas) canvas.style.visibility = on ? "hidden" : "visible";
    });
  }

  if (fine && !reduce && window.innerWidth >= 900 && window.Lenis) {
    var lenis = new window.Lenis({ smoothWheel: true, lerp: 0.09, anchors: { offset: -80 } });
    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);
  }
})();
