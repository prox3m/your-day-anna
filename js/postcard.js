(function () {
  "use strict";

  function init() {
    const envelope = document.getElementById("envelope-card");
    const reveal = document.getElementById("paper-reveal");
    const letter = document.getElementById("letter-paper");
    const flipFront = document.getElementById("flip-letter-button");
    const flipBack = document.getElementById("flip-letter-back-button");
    const returnButton = document.getElementById("return-button");

    if (!envelope || !reveal || !letter || !returnButton) return;

    let isOpening = false;
    let isReturning = false;

    function bindImageFallback(imageId, fallbackId) {
      const image = document.getElementById(imageId);
      const fallback = document.getElementById(fallbackId);
      if (!image || !fallback) return;

      const showImage = () => {
        image.hidden = false;
        fallback.hidden = true;
      };
      const showFallback = () => {
        image.hidden = true;
        fallback.hidden = false;
      };

      image.addEventListener("load", showImage);
      image.addEventListener("error", showFallback);

      if (image.complete) {
        if (image.naturalWidth > 0) showImage();
        else showFallback();
      } else {
        image.hidden = true;
        fallback.hidden = false;
      }
    }

    // Пока собственные изображения не добавлены, на их месте остаются аккуратные заглушки.
    bindImageFallback("postcard-photo-image", "postcard-photo-fallback");
    bindImageFallback("handwritten-letter-image", "handwritten-placeholder");

    function resetLetter() {
      letter.classList.remove("is-flipped");
      letter.dataset.side = "printed";
      if (flipFront) flipFront.setAttribute("aria-pressed", "false");
      if (flipBack) flipBack.setAttribute("aria-pressed", "false");
    }

    envelope.addEventListener("click", () => {
      if (isOpening || !envelope.isConnected || envelope.hidden) return;
      isOpening = true;
      envelope.disabled = true;
      envelope.classList.add("is-closing");

      // Синхронизировано с envelope-close в animations.css (350 мс).
      window.setTimeout(() => {
        envelope.hidden = true;
        envelope.disabled = false;

        reveal.classList.remove("is-folding", "is-opening");
        reveal.hidden = false;
        returnButton.hidden = false;

        // Перезапускаем анимацию вылета обеих бумажек при каждом открытии.
        void reveal.offsetWidth;
        window.requestAnimationFrame(() => {
          reveal.classList.add("is-opening");
        });

        isOpening = false;
      }, 350);
    });

    function flipLetter() {
      const isFlipped = letter.classList.toggle("is-flipped");
      letter.dataset.side = isFlipped ? "handwritten" : "printed";
      if (flipFront) flipFront.setAttribute("aria-pressed", String(isFlipped));
      if (flipBack) flipBack.setAttribute("aria-pressed", String(isFlipped));
    }

    if (flipFront) flipFront.addEventListener("click", flipLetter);
    if (flipBack) flipBack.addEventListener("click", flipLetter);

    returnButton.addEventListener("click", () => {
      if (isReturning) return;
      isReturning = true;
      resetLetter();
      reveal.classList.remove("is-opening");
      reveal.classList.add("is-folding");
      returnButton.disabled = true;

      window.setTimeout(() => {
        reveal.hidden = true;
        reveal.classList.remove("is-folding");
        envelope.hidden = false;
        envelope.classList.remove("is-closing");
        returnButton.hidden = true;
        returnButton.disabled = false;
        isReturning = false;

        const story = document.getElementById("story");
        if (story) {
          story.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 550);
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
