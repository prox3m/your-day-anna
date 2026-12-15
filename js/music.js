(function () {
  "use strict";

  const DEFAULT_VOLUME = 0.62;
  const FADE_DURATION_MS = 1200;
  const FADE_OUT_SECONDS = FADE_DURATION_MS / 1000;
  const PROGRESS_CIRCUMFERENCE = 2 * Math.PI * 29;

  function init() {
    const button = document.getElementById("music-button");
    const status = document.getElementById("music-status");
    const progressRing = document.getElementById("music-progress");
    const trackLabel = document.getElementById("music-track-label");
    const config = window.SITE_CONFIG || {};
    const tracks = Array.isArray(config.musicTracks)
      ? config.musicTracks.filter((track) => track && track.src)
      : [];

    if (!button) return;

    if (tracks.length === 0) {
      button.hidden = true;
      if (trackLabel) trackLabel.hidden = true;
      button.disabled = true;
      return;
    }

    let currentIndex = 0;
    let isTransitioning = false;
    let transitionId = 0;
    let fadeFrame = 0;
    let fadeToken = 0;
    let finishActiveFade = null;
    let hasInteracted = false;

    const audio = new Audio();
    audio.preload = "metadata";
    audio.loop = false;
    audio.volume = DEFAULT_VOLUME;

    function setStatus(message) {
      if (status) status.textContent = message;
    }

    function currentTrack() {
      return tracks[currentIndex];
    }

    function trackName(track) {
      if (!track) return "Музыка";
      return [track.title, track.artist].filter(Boolean).join(" — ") || `Трек ${currentIndex + 1}`;
    }

    function updateTrackLabel() {
      const track = currentTrack();
      const name = trackName(track);
      button.dataset.track = name;
      button.title = audio.paused ? `Воспроизвести: ${name}` : `Пауза: ${name}`;
      if (trackLabel) {
        trackLabel.textContent = name;
        trackLabel.hidden = !hasInteracted;
      }
    }

    function setButtonState(playing) {
      button.classList.toggle("is-playing", playing);
      button.classList.toggle("is-paused", !playing && hasInteracted);
      button.setAttribute("aria-pressed", String(playing));
      button.setAttribute(
        "aria-label",
        playing ? "Поставить музыку на паузу" : (hasInteracted ? "Продолжить музыку" : "Включить музыку")
      );
      const icon = button.querySelector(".music-button-icon");
      if (icon) icon.textContent = playing ? "Ⅱ" : (hasInteracted ? "▶" : "♫");
      updateTrackLabel();
      if (playing) {
        setStatus(`Сейчас играет: ${trackName(currentTrack())}`);
      } else if (hasInteracted) {
        setStatus(`На паузе: ${trackName(currentTrack())}`);
      } else {
        setStatus("Музыка выключена");
      }
    }

    function updateProgress() {
      if (!progressRing) return;
      const duration = audio.duration;
      const progress = Number.isFinite(duration) && duration > 0
        ? Math.min(1, Math.max(0, audio.currentTime / duration))
        : 0;
      const offset = PROGRESS_CIRCUMFERENCE * (1 - progress);
      progressRing.style.strokeDasharray = String(PROGRESS_CIRCUMFERENCE);
      progressRing.style.strokeDashoffset = String(offset);
      button.style.setProperty("--music-progress", String(progress));
    }

    function loadTrack(index) {
      currentIndex = index;
      audio.src = currentTrack().src;
      audio.load();
      updateTrackLabel();
      updateProgress();
    }

    function cancelFade() {
      fadeToken += 1;
      if (fadeFrame) {
        cancelAnimationFrame(fadeFrame);
        fadeFrame = 0;
      }
      if (finishActiveFade) {
        const finish = finishActiveFade;
        finishActiveFade = null;
        finish(false);
      }
    }

    function fadeVolume(target, duration) {
      cancelFade();
      const token = fadeToken;
      const startVolume = Number.isFinite(audio.volume) ? audio.volume : DEFAULT_VOLUME;
      const startTime = performance.now();

      return new Promise((resolve) => {
        let settled = false;

        function finish(result) {
          if (settled) return;
          settled = true;
          if (finishActiveFade === finish) finishActiveFade = null;
          resolve(result);
        }

        finishActiveFade = finish;

        function step(now) {
          if (token !== fadeToken) {
            finish(false);
            return;
          }

          const progress = Math.min(1, (now - startTime) / duration);
          const eased = progress * progress * (3 - 2 * progress);
          audio.volume = startVolume + (target - startVolume) * eased;

          if (progress < 1) {
            fadeFrame = requestAnimationFrame(step);
          } else {
            fadeFrame = 0;
            audio.volume = target;
            finish(true);
          }
        }

        fadeFrame = requestAnimationFrame(step);
      });
    }

    async function startPlayback() {
      try {
        await audio.play();
        setButtonState(true);
        return true;
      } catch (error) {
        setButtonState(false);
        setStatus("Не удалось воспроизвести файл. Проверь MP3 и путь к нему.");
        console.error("YourDay music: playback failed", error);
        return false;
      }
    }

    function pausePlayback() {
      // Останавливаем возможное автоматическое затухание, но НЕ сбрасываем currentTime.
      // Если пауза нажата во время перехода, отменяем только переход, сохраняя текущую позицию.
      transitionId += 1;
      isTransitioning = false;
      cancelFade();
      audio.pause();
      audio.volume = DEFAULT_VOLUME;
      setButtonState(false);
      updateProgress();
    }

    async function moveToNextTrack() {
      if (isTransitioning) return;

      if (tracks.length === 1) {
        audio.currentTime = 0;
        audio.volume = DEFAULT_VOLUME;
        await startPlayback();
        updateProgress();
        return;
      }

      const thisTransition = ++transitionId;
      isTransitioning = true;

      try {
        const fadedOut = await fadeVolume(0, FADE_DURATION_MS);
        if (!fadedOut || thisTransition !== transitionId) return;

        audio.pause();
        currentIndex = (currentIndex + 1) % tracks.length;
        loadTrack(currentIndex);
        audio.volume = 0;

        const started = await startPlayback();
        if (thisTransition !== transitionId) return;

        if (started) {
          await fadeVolume(DEFAULT_VOLUME, FADE_DURATION_MS);
          if (thisTransition === transitionId) setButtonState(!audio.paused);
        } else {
          audio.volume = DEFAULT_VOLUME;
        }
      } finally {
        if (thisTransition === transitionId) isTransitioning = false;
      }
    }

    button.hidden = false;
    button.disabled = false;
    button.setAttribute("aria-pressed", "false");
    button.setAttribute("aria-label", "Включить музыку");
    button.title = "Включить музыку";
    if (trackLabel) trackLabel.hidden = true;

    loadTrack(currentIndex);
    setButtonState(false);
    setStatus("Музыка выключена");

    button.addEventListener("click", async () => {
      hasInteracted = true;

      if (!audio.paused) {
        pausePlayback();
        return;
      }

      // Воспроизводим с сохранённой позиции. Сброс в начало нужен только
      // после естественного завершения файла, а не после обычной паузы.
      if (audio.ended) audio.currentTime = 0;
      audio.volume = DEFAULT_VOLUME;
      updateTrackLabel();
      await startPlayback();
    });

    audio.addEventListener("timeupdate", () => {
      updateProgress();
      if (!audio.paused && !isTransitioning && Number.isFinite(audio.duration)) {
        const remaining = audio.duration - audio.currentTime;
        if (remaining > 0 && remaining <= FADE_OUT_SECONDS) {
          void moveToNextTrack();
        }
      }
    });

    audio.addEventListener("durationchange", updateProgress);
    audio.addEventListener("loadedmetadata", updateProgress);
    audio.addEventListener("seeked", updateProgress);

    audio.addEventListener("ended", () => {
      updateProgress();
      if (!isTransitioning) void moveToNextTrack();
    });

    audio.addEventListener("error", () => {
      if (!audio.src) return;
      transitionId += 1;
      isTransitioning = false;
      cancelFade();
      setButtonState(false);
      setStatus("Не удалось загрузить музыку. Проверь наличие MP3-файла.");
      console.error("YourDay music: audio file could not be loaded", audio.error);
    });

    audio.addEventListener("play", () => {
      if (!isTransitioning) setButtonState(true);
    });

    audio.addEventListener("pause", () => {
      if (!isTransitioning) {
        setButtonState(false);
        updateProgress();
      }
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
