(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", () => {
    const intro = document.getElementById("intro-screen");
    const content = document.getElementById("site-content");
    const menu = document.getElementById("mobile-menu");
    const music = document.getElementById("music-button");
    const startButton = document.getElementById("start-button");

    if (!intro || !content || !startButton) return;

    startButton.addEventListener("click", () => {
      startButton.disabled = true;
      intro.classList.add("intro-screen--leaving");

      window.setTimeout(() => {
        intro.hidden = true;
        content.hidden = false;
        if (menu) menu.hidden = window.matchMedia("(min-width: 721px)").matches;
        if (music) music.hidden = false;
        window.scrollTo({ top: 0, behavior: "instant" });
        if (window.updateMobileMenuVisibility) window.updateMobileMenuVisibility();
        window.dispatchEvent(new Event("scroll"));
      }, 430);
    });
  });
})();
