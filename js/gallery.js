(function () {
  "use strict";

  const galleryNames = ["summer", "cute", "her", "funny"];
  const state = {};
  const roots = {};
  const data = window.GALLERY_DATA || {};

  // Время перехода между позициями карусели.
  const MOVE_DURATION_MS = 430;

  // Раньше полное раскрытие занимало около 960 мс.
  // Теперь общая последовательность занимает около 1210 мс (+250 мс).
  const OPEN_DURATION_MS = 1210;

  const chapterCovers = {
    summer: { symbol: "☼", title: "Ещё одно летнее воспоминание" },
    cute: { symbol: "♡", title: "Маленький подарок" },
    her: { symbol: "✿", title: "Для самой красивой" },
    funny: { symbol: "ฅ^•ﻌ•^ฅ", title: "Что же там такое?" }
  };

  function updateButtons(name) {
    const root = roots[name];
    const photos = data[name] || [];
    const current = state[name].currentIndex;
    const busy = state[name].busy;
    const previous = root.querySelector('[data-direction="previous"]');
    const next = root.querySelector('[data-direction="next"]');

    previous.disabled = busy || current <= 0;
    next.disabled = busy || current >= photos.length - 1;
  }

  function createImage(photo, isPreview = false) {
    const image = document.createElement("img");
    image.alt = isPreview ? "" : (photo.alt || "Фотография из нашего альбома");
    image.loading = isPreview ? "lazy" : "eager";
    image.decoding = "async";

    // Если расширение не указано в gallery-data.js, пробуем распространённые форматы.
    const supportedExtensions = [".jpg", ".jpeg", ".png", ".webp", ".avif"];
    const hasExtension = /\.(?:jpe?g|png|webp|avif)$/i.test(photo.src);
    const imageCandidates = hasExtension
      ? [photo.src]
      : supportedExtensions.map((extension) => photo.src + extension);
    let candidateIndex = 0;

    image.addEventListener("error", () => {
      candidateIndex += 1;
      if (candidateIndex < imageCandidates.length) {
        image.src = imageCandidates[candidateIndex];
        return;
      }

      image.alt = isPreview
        ? ""
        : "Не удалось загрузить фотографию. Проверь имя и расширение файла: " + photo.src;
      image.classList.add("image-load-error");
    });

    image.src = imageCandidates[candidateIndex];
    return image;
  }

  function createPhotoContent(photo, isPreview = false) {
    const content = document.createElement("div");
    content.className = isPreview
      ? "gallery-photo-content gallery-photo-content--preview"
      : "gallery-photo-content";

    const polaroid = document.createElement("article");
    polaroid.className = "polaroid-photo";
    polaroid.append(createImage(photo, isPreview));
    content.append(polaroid);

    // Подпись намеренно находится вне белой рамки полароида.
    if (!isPreview && photo.caption) {
      const caption = document.createElement("p");
      caption.className = "gallery-caption";
      caption.textContent = photo.caption;
      content.append(caption);
    }

    return content;
  }

  function createSlot(label, position) {
    const slot = document.createElement("div");
    slot.className = `gallery-slot gallery-slot--${position}`;

    const slotLabel = document.createElement("span");
    slotLabel.className = "gallery-slot-label";
    slotLabel.textContent = label;
    slot.append(slotLabel);
    return slot;
  }

  function makeEmpty(name, display) {
    const empty = document.createElement("div");
    empty.className = "gallery-empty";

    const polaroid = document.createElement("div");
    polaroid.className = `polaroid-placeholder polaroid-placeholder--${name}`;

    const symbol = document.createElement("span");
    symbol.className = "placeholder-symbol";
    symbol.textContent = chapterCovers[name].symbol;

    const note = document.createElement("span");
    note.textContent = "Здесь появятся твои фотографии";
    polaroid.append(symbol, note);

    const message = document.createElement("p");
    message.textContent = "Добавь фотографии в папку этой главы, а затем укажи их в data/gallery-data.js.";
    empty.append(polaroid, message);
    display.replaceChildren(empty);
  }

  function makeCover(name, onReveal, isSide = false) {
    const cover = document.createElement("button");
    cover.type = "button";
    cover.className = isSide
      ? `gallery-side-cover gallery-side-cover--${name}`
      : `photo-opening-cover photo-opening-cover--${name}`;
    cover.setAttribute("aria-label", "Открыть фотографию");

    const symbol = document.createElement("span");
    symbol.className = "cover-symbol";
    symbol.textContent = chapterCovers[name].symbol;

    const title = document.createElement("span");
    title.textContent = chapterCovers[name].title;

    const hint = document.createElement("small");
    hint.textContent = isSide ? "нажми, чтобы открыть" : "нажми, чтобы открыть";

    cover.append(symbol, title, hint);
    cover.addEventListener("click", onReveal);
    return cover;
  }

  function makeSidePhoto(name, photo, targetIndex) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "gallery-side-card";
    button.setAttribute("aria-label", "Перейти к предыдущей фотографии");
    button.append(createPhotoContent(photo, true));
    button.addEventListener("click", () => navigate(name, targetIndex));
    return button;
  }

  function makeSidePlaceholder(text, symbol) {
    const placeholder = document.createElement("div");
    placeholder.className = "gallery-side-placeholder";

    const mark = document.createElement("span");
    mark.textContent = symbol;
    const label = document.createElement("small");
    label.textContent = text;

    placeholder.append(mark, label);
    return placeholder;
  }

  function render(name, options = {}) {
    const root = roots[name];
    const display = root.querySelector(`[data-gallery-display="${name}"]`);
    const photos = data[name] || [];
    const index = state[name].currentIndex;

    display.className = "gallery-display gallery-touch-area";

    if (photos.length === 0) {
      makeEmpty(name, display);
      updateButtons(name);
      return;
    }

    const track = document.createElement("div");
    track.className = "gallery-track";
    if (options.motion) track.classList.add(`gallery-track--${options.motion}`);

    // ЛЕВОЕ ПОЛОЖЕНИЕ: прошлое воспоминание.
    const previousSlot = createSlot("Прошлое", "previous");
    if (index > 0) {
      const previousIndex = index - 1;
      if (state[name].opened.has(previousIndex)) {
        previousSlot.append(makeSidePhoto(name, photos[previousIndex], previousIndex));
      } else {
        // Если пользователь перелистнул закрытую карточку стрелкой,
        // не показываем её фотографию в блоке «Прошлое» без нажатия.
        previousSlot.append(makeCover(name, () => navigate(name, previousIndex, true), true, "Открыть"));
      }
    } else {
      previousSlot.append(makeSidePlaceholder("начало истории", "♡"));
    }

    // ЦЕНТРАЛЬНОЕ ПОЛОЖЕНИЕ: текущая фотография или её закрытая обложка.
    const currentSlot = createSlot("Сейчас", "current");
    const currentIsOpened = state[name].opened.has(index);

    if (options.opening) {
      currentSlot.classList.add("is-opening");
      currentSlot.append(createPhotoContent(photos[index]));
      const animatedCover = makeCover(name, () => {}, false);
      animatedCover.classList.add("photo-opening-cover--animated");
      animatedCover.disabled = true;
      currentSlot.append(animatedCover);
    } else if (currentIsOpened) {
      currentSlot.append(createPhotoContent(photos[index]));
    } else {
      currentSlot.append(makeCover(name, () => openCurrent(name), false));
    }

    // ПРАВОЕ ПОЛОЖЕНИЕ: следующая фотография остаётся закрытой до действия пользователя.
    const nextSlot = createSlot("Следующее", "next");
    if (index < photos.length - 1) {
      const nextIndex = index + 1;
      if (state[name].opened.has(nextIndex)) {
        const nextPhotoButton = document.createElement("button");
        nextPhotoButton.type = "button";
        nextPhotoButton.className = "gallery-side-card gallery-side-card--next-opened";
        nextPhotoButton.setAttribute("aria-label", "Перейти к следующей открытой фотографии");
        nextPhotoButton.append(createPhotoContent(photos[nextIndex], true));
        nextPhotoButton.addEventListener("click", () => navigate(name, nextIndex));
        nextSlot.append(nextPhotoButton);
      } else {
        nextSlot.append(makeCover(name, () => navigate(name, nextIndex, true), true));
      }
    } else {
      nextSlot.append(makeSidePlaceholder("пока всё", "✿"));
    }

    track.append(previousSlot, currentSlot, nextSlot);
    display.replaceChildren(track);
    updateButtons(name);
  }

  function openCurrent(name) {
    const chapterState = state[name];
    const photos = data[name] || [];
    const index = chapterState.currentIndex;

    if (chapterState.busy || chapterState.opened.has(index) || !photos[index]) return;

    chapterState.busy = true;
    chapterState.opened.add(index);
    render(name, { opening: true });

    // Обложка раскрывается 870 мс, затем фотография проявляется с задержкой.
    // Вся последовательность занимает около 1210 мс.
    window.setTimeout(() => {
      const slot = roots[name].querySelector(".gallery-slot--current");
      if (slot) {
        const cover = slot.querySelector(".photo-opening-cover");
        if (cover) cover.remove();
        slot.classList.remove("is-opening");
      }
      chapterState.busy = false;
      updateButtons(name);
    }, OPEN_DURATION_MS);
  }

  function navigate(name, targetIndex, revealAfterSelection = false) {
    const chapterState = state[name];
    const photos = data[name] || [];
    const currentIndex = chapterState.currentIndex;

    if (chapterState.busy || targetIndex < 0 || targetIndex >= photos.length || targetIndex === currentIndex) return;

    chapterState.busy = true;
    const display = roots[name].querySelector(`[data-gallery-display="${name}"]`);
    const direction = targetIndex > currentIndex ? "next" : "previous";

    display.classList.add(direction === "next" ? "is-shifting-next" : "is-shifting-previous");

    window.setTimeout(() => {
      chapterState.currentIndex = targetIndex;
      render(name, { motion: direction });
      display.classList.add("is-entering");

      window.setTimeout(() => {
        display.classList.remove("is-entering", "is-shifting-next", "is-shifting-previous");
        chapterState.busy = false;
        updateButtons(name);

        // Только прямое нажатие на карточку «Следующее» открывает её сразу.
        // Нажатие стрелки или свайп лишь перемещает закрытую обложку в центр.
        if (revealAfterSelection && !chapterState.opened.has(targetIndex)) {
          openCurrent(name);
        }
      }, MOVE_DURATION_MS);
    }, 120);
  }

  function move(name, direction) {
    const current = state[name].currentIndex;
    navigate(name, direction === "next" ? current + 1 : current - 1);
  }

  function bindSwipe(name) {
    const display = roots[name].querySelector(`[data-gallery-display="${name}"]`);
    let startX = 0;
    let startY = 0;
    let suppressClickUntil = 0;

    display.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "mouse") return;
      startX = event.clientX;
      startY = event.clientY;
    }, { passive: true });

    display.addEventListener("pointerup", (event) => {
      if (event.pointerType === "mouse") return;
      const deltaX = event.clientX - startX;
      const deltaY = event.clientY - startY;
      if (Math.abs(deltaX) < 45 || Math.abs(deltaX) < Math.abs(deltaY) * 1.25) return;

      suppressClickUntil = Date.now() + 450;
      move(name, deltaX < 0 ? "next" : "previous");
    }, { passive: true });

    display.addEventListener("click", (event) => {
      if (Date.now() < suppressClickUntil) {
        event.preventDefault();
        event.stopPropagation();
      }
    }, true);
  }

  function init() {
    galleryNames.forEach((name) => {
      const root = document.querySelector(`[data-gallery-root="${name}"]`);
      if (!root) return;

      roots[name] = root;
      state[name] = {
        currentIndex: 0,
        opened: new Set(data[name] && data[name].length ? [0] : []),
        busy: false
      };

      root.querySelectorAll("[data-direction]").forEach((button) => {
        button.addEventListener("click", () => move(name, button.dataset.direction));
      });

      bindSwipe(name);
      render(name);
    });

    document.addEventListener("keydown", (event) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;

      const visibleChapter = galleryNames.find((name) => {
        const section = document.getElementById(name);
        if (!section) return false;
        const rect = section.getBoundingClientRect();
        return rect.top < window.innerHeight * .7 && rect.bottom > window.innerHeight * .3;
      });

      if (visibleChapter) move(visibleChapter, event.key === "ArrowRight" ? "next" : "previous");
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
