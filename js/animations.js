(function () {
  "use strict";
  document.addEventListener("DOMContentLoaded", () => {
    const sections = document.querySelectorAll(".story-section, .chapter-section, .postcard-section");
    if (!("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        entry.target.classList.toggle("is-visible", entry.isIntersecting);
      });
    }, { threshold: 0.12 });
    sections.forEach((section) => observer.observe(section));
  });
})();
