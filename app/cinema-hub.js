(function () {
  'use strict';
  const world = document.getElementById('pedTalkWorldView');
  const stage = document.getElementById('worldStage');
  const globe = document.getElementById('pedTalkWorldVideo');
  const cinema = document.getElementById('worldCinemaView');
  const hint = document.getElementById('worldCinemaHint');
  const back = document.getElementById('worldBackButton');
  const preview = document.getElementById('anagkazoCoverFlowVideo');
  const play = document.getElementById('cinemaPlayButton');
  const more = document.getElementById('cinemaMoreButton');
  const moreInfo = document.getElementById('cinemaMoreInfo');
  if (!world || !stage || !globe || !cinema || !hint) return;

  let armed = false;
  let startX = null;
  let startY = null;
  let pointerId = null;
  let hintTimer = null;
  let suppressNextClick = false;

  function setArmed(value) {
    armed = value;
    globe.classList.toggle('world-cinema-armed', armed);
    hint.hidden = !armed;
    world.classList.toggle('world-cinema-armed', armed);
    if (hintTimer) clearTimeout(hintTimer);
    if (armed) hintTimer = setTimeout(() => setArmed(false), 9000);
  }

  function openCinema() {
    setArmed(false);
    world.classList.add('world-cinema-open');
    cinema.hidden = false;
    if (preview) {
      preview.currentTime = 0;
      const attempt = preview.play();
      if (attempt && typeof attempt.catch === 'function') attempt.catch(() => {});
    }
    cinema.scrollTop = 0;
  }

  function closeCinema() {
    cinema.hidden = true;
    world.classList.remove('world-cinema-open');
    if (preview) preview.pause();
    setArmed(false);
  }

  globe.addEventListener('click', event => {
    event.stopPropagation();
    if (suppressNextClick) { suppressNextClick = false; return; }
    if (cinema.hidden) setArmed(!armed);
  });
  globe.addEventListener('pointerdown', event => {
    if (cinema.hidden === false) return;
    if (!armed) return;
    startX = event.clientX;
    startY = event.clientY;
    pointerId = event.pointerId;
  });
  globe.addEventListener('pointerup', event => {
    if (!armed || startX === null || (pointerId !== null && event.pointerId !== pointerId)) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    startX = startY = pointerId = null;
    if (Math.abs(dx) >= 76 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      suppressNextClick = true;
      openCinema();
    }
  });
  globe.addEventListener('pointercancel', () => { startX = startY = pointerId = null; });
  back?.addEventListener('click', closeCinema);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !cinema.hidden) closeCinema();
  });
})();
