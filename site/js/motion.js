import Lenis from "/js/lenis.mjs";

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
const root = document.documentElement;
const loader = document.querySelector(".loader");
let lenis = null;

function startScroll() {
  if (reduce || !fine || window.innerWidth < 900) return;
  lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  const raf = (t) => {
    lenis.raf(t);
    requestAnimationFrame(raf);
  };
  requestAnimationFrame(raf);
}

function lock(on) {
  root.classList.toggle("is-locked", on);
  if (!lenis) return;
  if (on) lenis.stop();
  else lenis.start();
}

function finishLoader() {
  if (!loader || loader.dataset.done === "1") return;
  loader.dataset.done = "1";
  const fill = loader.querySelector(".loader-fill");
  const count = loader.querySelector("[data-count]");
  if (fill) fill.style.width = "100%";
  if (count) count.textContent = "100";
  loader.classList.add("is-out");
  lock(false);
  window.setTimeout(() => {
    loader.remove();
    root.classList.add("is-ready");
    startScroll();
  }, 720);
}

if (reduce || !loader) {
  if (loader) loader.remove();
  root.classList.add("is-ready");
  startScroll();
} else {
  lock(true);
  const fill = loader.querySelector(".loader-fill");
  const count = loader.querySelector("[data-count]");
  const start = performance.now();
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2);
  const tick = (now) => {
    if (loader.dataset.done === "1") return;
    const t = Math.min(1, (now - start) / 1300);
    const n = Math.round(ease(t) * 100);
    if (fill) fill.style.width = n + "%";
    if (count) count.textContent = String(n).padStart(3, "0");
    if (t < 1) requestAnimationFrame(tick);
    else finishLoader();
  };
  requestAnimationFrame(tick);
  window.setTimeout(finishLoader, 1200);
}

const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function paintClock() {
  const d = new Date();
  let h = d.getHours();
  const ap = h >= 12 ? "pm" : "am";
  h = h % 12 || 12;
  const label = `${h}:${String(d.getMinutes()).padStart(2, "0")}${ap}`;
  document.querySelectorAll("[data-clock]").forEach((el) => { el.textContent = label; });
}
paintClock();
window.setInterval(paintClock, 1000);

const menu = document.querySelector(".menu-panel");
const menuButton = document.querySelector(".menu-open");
function menuOpen() { return menu && !menu.hidden; }
function closeMenu() {
  if (menu) menu.hidden = true;
  if (menuButton) menuButton.setAttribute("aria-expanded", "false");
  lock(document.querySelector(".modal.is-open") != null);
}
function openMenu() {
  if (!menu) return;
  menu.hidden = false;
  if (menuButton) menuButton.setAttribute("aria-expanded", "true");
  lock(true);
}
if (menuButton) menuButton.addEventListener("click", openMenu);
if (menu) menu.querySelectorAll("[data-close]").forEach((el) => el.addEventListener("click", closeMenu));

const modal = document.querySelector(".modal");
function openModal(event) {
  if (event) event.preventDefault();
  closeMenu();
  modal.classList.add("is-open");
  lock(true);
  const field = modal.querySelector("input[name=name]");
  if (field) field.focus();
}
function closeModal() {
  modal.classList.remove("is-open");
  lock(menuOpen());
}
document.querySelectorAll("[data-open]").forEach((el) => el.addEventListener("click", openModal));
modal.querySelector("[data-close-modal]").addEventListener("click", closeModal);
modal.addEventListener("click", (event) => { if (event.target === modal) closeModal(); });
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  if (modal.classList.contains("is-open")) closeModal();
  else if (menuOpen()) closeMenu();
});

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    if (link.hasAttribute("data-open")) return;
    const id = link.getAttribute("href").slice(1);
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    closeMenu();
    if (lenis) lenis.scrollTo(target, { offset: -12 });
    else target.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  });
});

const slides = [
  { k: "The report", t: "Where it leaks." },
  { k: "The call", t: "Walk it through." },
  { k: "The plan", t: "Yours to use." },
];
let slide = 0;
const cap = document.querySelector("[data-cap]");
const title = document.querySelector("[data-title]");
const dots = [...document.querySelectorAll("[data-dot]")];
function show(n) {
  slide = (n + slides.length) % slides.length;
  cap.textContent = slides[slide].k;
  title.textContent = slides[slide].t;
  dots.forEach((dot, i) => dot.setAttribute("aria-current", i === slide ? "true" : "false"));
}
document.querySelector("[data-prev]").addEventListener("click", () => show(slide - 1));
document.querySelector("[data-next]").addEventListener("click", () => show(slide + 1));
dots.forEach((dot) => dot.addEventListener("click", () => show(Number(dot.dataset.dot))));

const numbers = document.querySelectorAll("[data-to]");
if (reduce) {
  numbers.forEach((el) => { el.textContent = el.dataset.to; });
} else {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const target = Number(el.dataset.to);
      const t0 = performance.now();
      const step = (now) => {
        const p = Math.min(1, (now - t0) / 900);
        el.textContent = String(Math.round(p * target));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      io.unobserve(el);
    });
  }, { threshold: 0.5 });
  numbers.forEach((el) => io.observe(el));
}

const stage = document.querySelector("[data-reveal]");
if (stage && fine && !reduce) {
  const base = stage.querySelector("img");
  const canvas = stage.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const brushImg = new Image();
  brushImg.src = "/assets/hero/before.jpg";
  const cover = document.createElement("canvas");
  const coverCtx = cover.getContext("2d");
  const brush = document.createElement("canvas");
  const brushCtx = brush.getContext("2d");
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const radiusCss = 143;
  let ready = false;
  const points = [];
  let idle = 0;

  function layout() {
    const rect = stage.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    canvas.hidden = false;
    cover.width = canvas.width;
    cover.height = canvas.height;
    if (!brushImg.complete || !brushImg.naturalWidth) return;
    const scale = Math.max(cover.width / brushImg.naturalWidth, cover.height / brushImg.naturalHeight);
    const w = brushImg.naturalWidth * scale;
    const h = brushImg.naturalHeight * scale;
    coverCtx.clearRect(0, 0, cover.width, cover.height);
    coverCtx.drawImage(brushImg, (cover.width - w) / 2, (cover.height - h) / 2, w, h);
    const radius = radiusCss * dpr;
    brush.width = Math.ceil(radius * 2);
    brush.height = brush.width;
    ready = true;
  }

  function stamp(x, y) {
    const radius = radiusCss * dpr;
    brushCtx.clearRect(0, 0, brush.width, brush.height);
    const g = brushCtx.createRadialGradient(radius, radius, 0, radius, radius, radius);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.55, "rgba(255,255,255,.82)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    brushCtx.fillStyle = g;
    brushCtx.fillRect(0, 0, brush.width, brush.height);
    brushCtx.globalCompositeOperation = "source-in";
    brushCtx.drawImage(cover, x - radius, y - radius, brush.width, brush.height, 0, 0, brush.width, brush.height);
    brushCtx.globalCompositeOperation = "source-over";
    ctx.drawImage(brush, x - radius, y - radius);
  }

  function frame() {
    if (points.length) idle = 0;
    else idle += 1;
    if (idle > 120) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      requestAnimationFrame(frame);
      return;
    }
    const fade = points.length ? 0.016 : Math.min(0.016 + idle * 0.004, 0.5);
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = `rgba(0,0,0,${fade})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = "source-over";
    const radius = radiusCss * dpr;
    const step = Math.max(radius * 0.3, 1);
    while (points.length) {
      const p = points.shift();
      stamp(p.x, p.y);
    }
    requestAnimationFrame(frame);
  }

  window.addEventListener("pointermove", (event) => {
    if (!ready) return;
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * dpr;
    const y = (event.clientY - rect.top) * dpr;
    const radius = radiusCss * dpr;
    if (x < -radius || y < -radius || x > canvas.width + radius || y > canvas.height + radius) return;
    const last = points[points.length - 1];
    if (!last) { points.push({ x, y }); return; }
    const dist = Math.hypot(x - last.x, y - last.y);
    const step = Math.max(radius * 0.3, 1);
    const n = Math.min(Math.ceil(dist / step), 60);
    for (let i = 1; i <= n; i += 1) {
      points.push({ x: last.x + ((x - last.x) * i) / n, y: last.y + ((y - last.y) * i) / n });
    }
  });

  brushImg.addEventListener("load", layout);
  base.addEventListener("load", layout);
  window.addEventListener("resize", layout);
  layout();
  requestAnimationFrame(frame);
}
