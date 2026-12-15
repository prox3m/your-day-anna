(function () {
  "use strict";
  function init() {
    const mobileMenu = document.getElementById("mobile-menu");
    const toggle = document.getElementById("mobile-menu-toggle");
    const list = document.getElementById("mobile-menu-list");
    const content = document.getElementById("site-content");
    if (!mobileMenu || !toggle || !list || !content) return;

    function closeMenu() {
      list.hidden = true;
      toggle.setAttribute("aria-expanded", "false");
    }

    toggle.addEventListener("click", () => {
      const isOpening = list.hidden;
      list.hidden = !isOpening;
      toggle.setAttribute("aria-expanded", String(isOpening));
    });

    list.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
    document.addEventListener("click", (event) => {
      if (!mobileMenu.contains(event.target)) closeMenu();
    });

    const links = Array.from(document.querySelectorAll(".desktop-navigation a"));
    const sections = links.map((link) => document.querySelector(link.getAttribute("href"))).filter(Boolean);
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((link) => link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`));
      });
    }, { rootMargin: "-35% 0px -55% 0px" });
    sections.forEach((section) => observer.observe(section));

    function updateMobileVisibility() {
      mobileMenu.hidden = window.matchMedia("(min-width: 721px)").matches || content.hidden;
    }
    window.addEventListener("resize", updateMobileVisibility);
    updateMobileVisibility();
    window.updateMobileMenuVisibility = updateMobileVisibility;
  }
  document.addEventListener("DOMContentLoaded", init);
})();
