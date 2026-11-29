(function () {
  var menu = document.querySelector(".nav-toggle");
  if (menu) {
    menu.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        menu.open = false;
      });
    });
  }

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !window.gsap || !window.ScrollTrigger) return;

  var gsap = window.gsap;
  gsap.registerPlugin(window.ScrollTrigger);
  document.documentElement.classList.add("is-motion");

  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var wide = window.matchMedia("(min-width: 900px)").matches;
  var tilt = document.querySelector("[data-tilt]");
  if (tilt && fine) {
    tilt.addEventListener("pointermove", function (event) {
      var box = tilt.getBoundingClientRect();
      var x = (event.clientX - box.left) / box.width - 0.5;
      var y = (event.clientY - box.top) / box.height - 0.5;
      tilt.style.setProperty("--py", (x * 7).toFixed(2) + "deg");
      tilt.style.setProperty("--px", (-y * 5).toFixed(2) + "deg");
    });
    tilt.addEventListener("pointerleave", function () {
      tilt.style.setProperty("--py", "0deg");
      tilt.style.setProperty("--px", "0deg");
    });
  }

  var trail = document.querySelector("[data-trail]");
  if (trail) {
    gsap.fromTo(
      trail,
      { "--draw": 0 },
      {
        "--draw": 1,
        ease: "none",
        scrollTrigger: {
          trigger: trail,
          start: "top 78%",
          end: "bottom 62%",
          scrub: 0.65
        }
      }
    );
    gsap.from(trail.querySelectorAll(".is-break .dot"), {
      scale: 0.35,
      scrollTrigger: {
        trigger: trail,
        start: "top 70%",
        end: "bottom 55%",
        scrub: 0.65
      },
      stagger: 0.4
    });
  }

  gsap.from(".offer-card", {
    y: 56,
    rotate: 0.4,
    opacity: 0,
    duration: 0.9,
    ease: "power3.out",
    scrollTrigger: { trigger: ".offer-card", start: "top 82%" }
  });

  gsap.from(".step", {
    y: 28,
    opacity: 0,
    duration: 0.7,
    stagger: 0.12,
    ease: "power2.out",
    scrollTrigger: { trigger: ".steps", start: "top 80%" }
  });

  gsap.from(".founder-slot", {
    x: -24,
    opacity: 0,
    duration: 0.8,
    ease: "power2.out",
    scrollTrigger: { trigger: ".founder", start: "top 80%" }
  });

  gsap.from(".glass-form", {
    y: 36,
    opacity: 0,
    duration: 0.8,
    ease: "power3.out",
    scrollTrigger: { trigger: ".glass-form", start: "top 85%" }
  });

  if (wide && fine && window.Lenis) {
    var lenis = new window.Lenis({
      lerp: 0.09,
      anchors: { offset: -88 },
      autoRaf: false
    });
    lenis.on("scroll", window.ScrollTrigger.update);
    gsap.ticker.add(function (time) {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);
  }
})();
