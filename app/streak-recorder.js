/* PED-Talk streak recorder: counts a listening day after 30 seconds of real playback. */
(() => {
  'use strict';
  const audio = document.getElementById('pedtalkAudioEngine');
  if (!audio) return;

  const DAYS_KEY = 'pedtalk-streak-progress-v1'; // same key the streak screen reads
  const TODAY_KEY = 'pedtalk-streak-today-v1';
  const REQUIRED_SECONDS = 30;

  const dayKey = (d = new Date()) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const read = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback; } catch { return fallback; }
  };
  const write = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  };

  function recordToday() {
    const saved = read(DAYS_KEY, {});
    const days = Array.isArray(saved.days) ? saved.days : [];
    const today = dayKey();
    if (days.includes(today)) return;
    days.push(today);
    days.sort();
    write(DAYS_KEY, { ...saved, days: days.slice(-400) });
    window.dispatchEvent(new CustomEvent('pedtalk:streak-updated', { detail: { day: today } }));
  }

  let progress = read(TODAY_KEY, {});
  if (progress.day !== dayKey()) progress = { day: dayKey(), seconds: 0 };
  let lastTime = null;
  let lastSave = 0;

  function onTick() {
    if (audio.paused || audio.ended || audio.seeking || audio.readyState < 2) { lastTime = null; return; }
    const now = audio.currentTime;
    if (lastTime !== null) {
      const delta = now - lastTime;
      if (delta > 0 && delta <= 1.5) {
        if (progress.day !== dayKey()) progress = { day: dayKey(), seconds: 0 }; // past midnight
        progress.seconds += delta;
        if (progress.seconds >= REQUIRED_SECONDS) recordToday();
        if (Date.now() - lastSave > 5000) { write(TODAY_KEY, progress); lastSave = Date.now(); }
      }
    }
    lastTime = now;
  }

  ['playing', 'pause', 'waiting', 'stalled', 'seeking', 'seeked', 'ended'].forEach((name) => {
    audio.addEventListener(name, () => {
      lastTime = null;
      if (name === 'pause' || name === 'ended') write(TODAY_KEY, progress);
    });
  });
  audio.addEventListener('timeupdate', onTick);
  window.addEventListener('pagehide', () => write(TODAY_KEY, progress));
})();
