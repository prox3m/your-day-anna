(function () {
  "use strict";
  const sections = Array.from(document.querySelectorAll(".theme-section"));
  const backdrop = document.getElementById("page-backdrop");
  if (!backdrop || sections.length === 0) return;

  function hexToRgb(hex) {
    const clean = hex.replace("#", "");
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16)
    };
  }

  function mixColor(a, b, amount) {
    const start = hexToRgb(a);
    const end = hexToRgb(b);
    const channel = (key) => Math.round(start[key] + (end[key] - start[key]) * amount);
    return `rgb(${channel("r")}, ${channel("g")}, ${channel("b")})`;
  }

  function updateTheme() {
    const viewportPoint = window.innerHeight * 0.52;
    const positions = sections.map((section) => {
      const rect = section.getBoundingClientRect();
      return { color: section.dataset.theme || "#F8EBE0", center: rect.top + rect.height / 2 };
    });

    let previous = positions[0];
    let next = positions[positions.length - 1];

    for (let i = 0; i < positions.length - 1; i += 1) {
      if (viewportPoint >= positions[i].center && viewportPoint <= positions[i + 1].center) {
        previous = positions[i];
        next = positions[i + 1];
        break;
      }
      if (viewportPoint < positions[0].center) {
        previous = positions[0];
        next = positions[0];
        break;
      }
      if (viewportPoint > positions[positions.length - 1].center) {
        previous = positions[positions.length - 1];
        next = positions[positions.length - 1];
      }
    }

    const distance = next.center - previous.center;
    const amount = distance <= 0 ? 0 : Math.min(1, Math.max(0, (viewportPoint - previous.center) / distance));
    backdrop.style.backgroundColor = mixColor(previous.color, next.color, amount);
  }

  let scheduled = false;
  function requestUpdate() {
    if (scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(() => {
      updateTheme();
      scheduled = false;
    });
  }

  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", requestUpdate);
  document.addEventListener("DOMContentLoaded", updateTheme);
  requestUpdate();
})();
