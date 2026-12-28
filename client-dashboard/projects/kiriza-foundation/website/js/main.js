/* =====================================================
   KIRIZA FOUNDATION — SHARED SITE INTERACTIONS
   Progressive enhancement: page content stays visible
   even when JavaScript or an observer is unavailable.
===================================================== */
document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Hero slider (only runs on the home page).
  const slides = [...document.querySelectorAll(".hero-slide")];
  const dots = [...document.querySelectorAll(".hero-dot")];
  const next = document.querySelector(".hero-next");
  const prev = document.querySelector(".hero-prev");
  let current = Math.max(0, slides.findIndex(s => s.classList.contains("active")));
  let timer = null;

  function showSlide(index) {
    if (!slides.length) return;
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => slide.classList.toggle("active", i === current));
    dots.forEach((dot, i) => {
      dot.classList.toggle("active", i === current);
      dot.setAttribute("aria-pressed", String(i === current));
    });
  }
  function stopSlider() { if (timer) window.clearInterval(timer); timer = null; }
  function startSlider() {
    stopSlider();
    if (slides.length > 1 && !reducedMotion && !document.hidden) {
      timer = window.setInterval(() => showSlide(current + 1), 6500);
    }
  }
  next?.addEventListener("click", () => { showSlide(current + 1); startSlider(); });
  prev?.addEventListener("click", () => { showSlide(current - 1); startSlider(); });
  dots.forEach((dot, i) => dot.addEventListener("click", () => { showSlide(i); startSlider(); }));
  document.querySelector(".hero-section")?.addEventListener("mouseenter", stopSlider);
  document.querySelector(".hero-section")?.addEventListener("mouseleave", startSlider);
  document.addEventListener("visibilitychange", () => document.hidden ? stopSlider() : startSlider());
  if (slides.length) { showSlide(current); startSlider(); }

  // Scroll reveal is decorative only; it never controls content visibility.
  const revealItems = document.querySelectorAll(".reveal, .word-reveal");
  if ("IntersectionObserver" in window && !reducedMotion) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible", "words-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -25px 0px" });
    revealItems.forEach(item => observer.observe(item));
  } else {
    revealItems.forEach(item => item.classList.add("visible", "words-visible"));
  }

  // Sticky header shadow.
  const header = document.getElementById("siteHeader");
  const updateHeader = () => header?.classList.toggle("scrolled", window.scrollY > 30);
  window.addEventListener("scroll", updateHeader, { passive: true });
  updateHeader();

  // Highlight section links on the home page only.
  const sectionLinks = [...document.querySelectorAll('.navbar-nav .nav-link[href^="#"]')];
  const sections = [...document.querySelectorAll("main section[id]")];
  function updateActiveLink() {
    if (!sectionLinks.length || !sections.length) return;
    let active = sections[0].id;
    sections.forEach(section => {
      if (window.scrollY >= section.offsetTop - 150) active = section.id;
    });
    sectionLinks.forEach(link => link.classList.toggle("active", link.getAttribute("href") === "#" + active));
  }
  window.addEventListener("scroll", updateActiveLink, { passive: true });
  updateActiveLink();

  // Close the mobile menu after selecting a destination.
  const nav = document.getElementById("mainNavigation");
  document.querySelectorAll("#mainNavigation a:not(.dropdown-toggle)").forEach(link => {
    link.addEventListener("click", () => {
      if (nav?.classList.contains("show") && window.bootstrap?.Collapse) {
        window.bootstrap.Collapse.getOrCreateInstance(nav).hide();
      }
    });
  });

  // Objectives carousel on narrow screens.
  const objectiveItems = [...document.querySelectorAll(".objective-item")];
  const objectivePages = [...document.querySelectorAll(".objective-page")];
  let objectiveIndex = 0;
  const mobile = () => window.matchMedia("(max-width: 767px)").matches;
  function showObjective(index) {
    if (!objectiveItems.length) return;
    objectiveIndex = (index + objectiveItems.length) % objectiveItems.length;
    objectiveItems.forEach((item, i) => item.classList.toggle("active", !mobile() || i === objectiveIndex));
    objectivePages.forEach((page, i) => page.classList.toggle("active", i === objectiveIndex));
  }
  document.querySelector(".objective-next")?.addEventListener("click", () => showObjective(objectiveIndex + 1));
  document.querySelector(".objective-prev")?.addEventListener("click", () => showObjective(objectiveIndex - 1));
  objectivePages.forEach((page, i) => page.addEventListener("click", () => showObjective(i)));
  window.addEventListener("resize", () => showObjective(objectiveIndex));
  showObjective(0);
  const track = document.getElementById("objectiveTrack");
  let touchStart = 0;
  track?.addEventListener("touchstart", e => { touchStart = e.changedTouches[0].screenX; }, { passive: true });
  track?.addEventListener("touchend", e => {
    const delta = touchStart - e.changedTouches[0].screenX;
    if (mobile() && Math.abs(delta) > 45) showObjective(objectiveIndex + (delta > 0 ? 1 : -1));
  }, { passive: true });

  // Back-to-top control and footer year.
  const backToTop = document.getElementById("backToTop");
  const updateTop = () => backToTop?.classList.toggle("show", window.scrollY > 400);
  window.addEventListener("scroll", updateTop, { passive: true });
  updateTop();
  const year = document.getElementById("currentYear");
  if (year) year.textContent = new Date().getFullYear();

  // Newsletter front-end placeholder; no data is transmitted.
  const newsletter = document.getElementById("newsletterForm");
  newsletter?.addEventListener("submit", event => {
    event.preventDefault();
    if (!newsletter.reportValidity()) return;
    const feedback = document.getElementById("newsletterFeedback");
    if (feedback) feedback.textContent = "Thank you. Newsletter sign-up will be available once the mailing service is connected.";
    newsletter.reset();
  });

  // Contact form is a visual draft until an email/backend service is connected.
  const contactForm = document.getElementById("contactForm");
  contactForm?.addEventListener("submit", event => {
    event.preventDefault();
    if (!contactForm.reportValidity()) return;
    const feedback = document.getElementById("contactFeedback");
    if (feedback) feedback.textContent = "Thank you. This form is a preview and has not sent your message. Please use the phone or email details on this page.";
    contactForm.reset();
  });

  console.info("Kiriza Foundation site ready.");
});
