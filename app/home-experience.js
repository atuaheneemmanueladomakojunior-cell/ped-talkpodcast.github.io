(function () {
  'use strict';

  // Prevent duplicate initialization if an older cached document also injects this module.
  if (window.__PEDTALK_HOME_EXPERIENCE__) return;
  window.__PEDTALK_HOME_EXPERIENCE__ = true;

  const home = document.getElementById('homeView');
  if (!home) return;

  const SCRIPTURE_DAY_KEY = 'pedtalk-scripture-day';
  const PLAYBACK_POSITION_KEY = 'pedtalk-playback-position-v1';
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scriptureScreen = document.getElementById('dailyScriptureScreen');
  const scriptureCard = scriptureScreen && scriptureScreen.querySelector('.daily-scripture-card');
  const scriptureVerse = document.getElementById('dailyScriptureVerse');
  const scriptureReference = document.getElementById('dailyScriptureReference');
  const scriptureLabel = document.getElementById('dailyScriptureLabel');
  const scriptureOpenButton = document.getElementById('dailyScriptureOpenBible');
  const audio = document.getElementById('pedtalkAudioEngine');
  let scriptureOpen = false;
  let openerBeforeScripture = null;

  function localDayKey() {
    const date = new Date();
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
  }

  function shouldSkipLaunchScripture() {
    const params = new URLSearchParams(window.location.search || '');
    const hash = String(window.location.hash || '').replace(/^#/, '');
    const deepPath = /(?:episode|shared|share)\.html$/i.test(window.location.pathname);
    const deepParam = ['episode', 'share', 'shared'].some(key => params.has(key));
    const deepHash = /^(?:\/)?(?:episode|share|shared)(?:[/:=?-]|$)/i.test(hash);
    return deepPath || deepParam || deepHash;
  }

  function copyDailyScripture() {
    const verse = document.getElementById('giftVerse');
    const reference = document.getElementById('giftReference');
    const label = document.getElementById('giftVerseLabel');
    if (scriptureVerse) scriptureVerse.textContent = verse ? verse.textContent.trim() : '';
    if (scriptureReference) scriptureReference.textContent = reference ? reference.textContent.trim() : '';
    if (scriptureLabel && label) scriptureLabel.textContent = label.textContent.trim();
  }

  function openDailyScripture(manual) {
    if (!scriptureScreen || scriptureOpen) return;
    openerBeforeScripture = document.activeElement;
    copyDailyScripture();
    scriptureOpen = true;
    scriptureScreen.hidden = false;
    scriptureScreen.classList.remove('is-leaving');
    scriptureScreen.classList.add('is-entering');
    scriptureScreen.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('pedtalk-scripture-pending');
    if (scriptureCard) {
      scriptureCard.addEventListener('animationend', function onEnter(event) {
        if (event.target !== scriptureCard) return;
        scriptureScreen.classList.remove('is-entering');
        scriptureCard.removeEventListener('animationend', onEnter);
      });
    }
    if (scriptureOpenButton) window.setTimeout(() => scriptureOpenButton.focus({ preventScroll: true }), reducedMotion ? 0 : 80);
    if (manual) scriptureScreen.dataset.manualOpen = 'true';
    else delete scriptureScreen.dataset.manualOpen;
  }

  function closeDailyScripture(afterClose) {
    if (!scriptureScreen || !scriptureOpen) {
      if (typeof afterClose === 'function') afterClose();
      return;
    }
    scriptureOpen = false;
    try { localStorage.setItem(SCRIPTURE_DAY_KEY, localDayKey()); } catch (error) {}
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      scriptureScreen.hidden = true;
      scriptureScreen.classList.remove('is-entering', 'is-leaving');
      scriptureScreen.setAttribute('aria-hidden', 'true');
      document.documentElement.classList.remove('pedtalk-scripture-pending');
      if (typeof afterClose === 'function') afterClose();
      else if (openerBeforeScripture && typeof openerBeforeScripture.focus === 'function') openerBeforeScripture.focus({ preventScroll: true });
    };
    if (reducedMotion) {
      finish();
      return;
    }
    scriptureScreen.classList.add('is-leaving');
    if (scriptureCard) scriptureCard.addEventListener('animationend', function onLeave(event) {
      if (event.target !== scriptureCard) return;
      scriptureCard.removeEventListener('animationend', onLeave);
      finish();
    });
    window.setTimeout(finish, 520);
  }

  scriptureOpenButton?.addEventListener('click', function (event) {
    event.preventDefault();
    closeDailyScripture(function () {
      if (typeof window.showView === 'function') window.showView('bible');
      else document.querySelector('[data-show-view="bible"]')?.click();
    });
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && scriptureOpen) {
      event.preventDefault();
      closeDailyScripture();
    }
  });

  let touchStartY = null;
  scriptureScreen?.addEventListener('touchstart', event => {
    touchStartY = event.changedTouches && event.changedTouches[0] ? event.changedTouches[0].clientY : null;
  }, { passive: true });
  scriptureScreen?.addEventListener('touchend', event => {
    const endY = event.changedTouches && event.changedTouches[0] ? event.changedTouches[0].clientY : null;
    if (touchStartY !== null && endY !== null && touchStartY - endY > 55) closeDailyScripture();
    touchStartY = null;
  }, { passive: true });

  document.addEventListener('click', event => {
    const hopeButton = event.target.closest('[data-home-action="hope"]');
    if (hopeButton) {
      event.preventDefault();
      openDailyScripture(true);
      return;
    }
    const openBible = event.target.closest('[data-open-bible]');
    if (openBible && scriptureOpen && openBible !== scriptureOpenButton) {
      event.preventDefault();
      closeDailyScripture(() => window.showView?.('bible'));
    }
  });

  function launchScriptureIfNeeded() {
    let seenToday = false;
    try { seenToday = localStorage.getItem(SCRIPTURE_DAY_KEY) === localDayKey(); } catch (error) {}
    if (!shouldSkipLaunchScripture() && !seenToday) {
      openDailyScripture(false);
    } else if (!scriptureOpen) {
      document.documentElement.classList.remove('pedtalk-scripture-pending');
    }
  }
  // Show the daily verse as the app opens, not only after the Home Hope shortcut.
  // pageshow also covers returning to the app from the browser's back-forward cache.
  window.requestAnimationFrame(launchScriptureIfNeeded);
  window.addEventListener('pageshow', launchScriptureIfNeeded);

  function readLocalProfile() {
    const readName = value => {
      if (!value || typeof value !== 'object') return '';
      const profile = value.profile && typeof value.profile === 'object' ? value.profile : value;
      const raw = profile.display_name || profile.displayName || profile.full_name || profile.fullName || profile.name || profile.username;
      const name = String(raw || '').trim();
      return /^(there|test|test listener|guest|welcome back)$/i.test(name) ? '' : name;
    };
    try {
      // Prefer the authenticated account name so an old local onboarding value
      // cannot mask a newer name saved to the user's account.
      const authKey = Object.keys(localStorage).find(key => /^sb-.+-auth-token$/.test(key));
      if (authKey) {
        const authState = JSON.parse(localStorage.getItem(authKey) || 'null');
        const user = authState && (authState.user || authState.currentSession?.user || authState.session?.user);
        const name = readName(user?.user_metadata) || readName(user);
        if (name) return name;
      }
      for (const key of ['pedtalk-profile-v2', 'pedtalk-user-profile-v1']) {
        const stored = JSON.parse(localStorage.getItem(key) || 'null');
        const name = readName(stored) || readName(stored?.user_metadata) || readName(stored?.user);
        if (name) return name;
      }
    } catch (error) { /* Keep the time-based greeting usable if profile storage is unavailable. */ }
    return '';
  }

  function updateGreeting() {
    const greeting = document.getElementById('homeGreeting');
    if (!greeting) return;
    const hour = new Date().getHours();
    const timeGreeting = hour < 5 ? 'Good night' : hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : hour < 21 ? 'Good evening' : 'Good night';
    const name = readLocalProfile();
    greeting.textContent = name ? `${timeGreeting}, ${name}` : timeGreeting;
  }

  window.addEventListener('pedtalk:profile-updated', updateGreeting);
  window.addEventListener('storage', event => {
    if (!event.key || event.key === 'pedtalk-profile-v2' || event.key === 'pedtalk-user-profile-v1') updateGreeting();
  });
  window.addEventListener('focus', updateGreeting);
  window.addEventListener('pageshow', updateGreeting);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) updateGreeting(); });
  window.setInterval(updateGreeting, 60000);
  updateGreeting();

  function parseDuration(value) {
    if (Number.isFinite(Number(value)) && Number(value) > 0) return Number(value);
    const parts = String(value || '').split(':').map(Number);
    if (!parts.length || parts.some(part => !Number.isFinite(part))) return 0;
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return parts[0] || 0;
  }

  function readLastPlayed() {
    try { return JSON.parse(localStorage.getItem(PLAYBACK_POSITION_KEY) || 'null'); } catch (error) { return null; }
  }

  function savedPlaybackMatches(episode, saved) {
    return Boolean(saved && (saved.identity === episode.audio || saved.identity === episode.title));
  }

  audio?.addEventListener('play', renderHomeEpisodes);
  audio?.addEventListener('timeupdate', updateHeroProgress);
  audio?.addEventListener('pause', () => { updateHeroProgress(); window.setTimeout(renderHomeEpisodes, 0); });

  function safeImageSource(episode, data) {
    if (!episode || !episode.image) return '';
    if (data && typeof data.artwork === 'function') return data.artwork(episode.image);
    return episode.image;
  }

  function episodeTitle(episode, data) {
    return data && typeof data.title === 'function' ? data.title(episode) : String(episode.title || 'PED-Talk episode').replace(/^S\d+E\d+[-\s]*/i, '');
  }

  function seasonLabel(episode, data) {
    const season = data && typeof data.season === 'function' ? data.season(episode) : (String(episode.title || '').match(/^S(\d+)/i) || [])[1] || 1;
    return 'Season ' + Number(season || 1);
  }

  function sortedEpisodeEntries(data) {
    const episodes = Array.isArray(data && data.episodes) ? data.episodes : [];
    return episodes.map((episode, index) => ({ episode, index })).sort((a, b) => {
      const aDate = Date.parse(a.episode.published || '') || 0;
      const bDate = Date.parse(b.episode.published || '') || 0;
      return bDate - aDate || b.index - a.index;
    });
  }

  function durationFor(episode, saved, active) {
    if (active && audio && Number.isFinite(audio.duration) && audio.duration > 0) return audio.duration;
    if (saved && Number(saved.duration) > 0) return Number(saved.duration);
    return parseDuration(episode.duration || episode.duration_seconds || episode.duration_ms);
  }

  function currentTimeFor(episode, saved, active) {
    if (active && audio && Number.isFinite(audio.currentTime)) return audio.currentTime;
    if (savedPlaybackMatches(episode, saved) && Number.isFinite(Number(saved.time))) return Number(saved.time);
    return 0;
  }

  function renderHomeEpisodes() {
    const data = window.PEDTalkHomeData || {};
    const entries = sortedEpisodeEntries(data);
    const continueTitle = document.getElementById('homeContinueTitle');
    const continueCover = document.getElementById('homeContinueCoverImage');
    const continueCoverButton = document.getElementById('homeContinueCoverButton');
    const continueMeta = document.getElementById('homeContinueMeta');
    const continueRemaining = document.getElementById('homeContinueRemaining');
    const continueProgress = document.getElementById('homeContinueProgress');
    const continuePlay = document.getElementById('homeContinuePlay');
    const list = document.getElementById('homeNewEpisodes');
    const empty = document.getElementById('homeEpisodeEmpty');
    if (!entries.length) {
      if (empty) empty.hidden = false;
      if (list) list.replaceChildren();
      if (continueTitle) continueTitle.textContent = 'Your next conversation is on its way';
      if (continueMeta) continueMeta.textContent = 'PED-Talk Podcast';
      if (continueRemaining) continueRemaining.textContent = 'New episodes will appear here';
      if (continuePlay) continuePlay.disabled = true;
      if (continueCoverButton) continueCoverButton.disabled = true;
      if (continueCover) continueCover.hidden = true;
      return;
    }
    if (empty) empty.hidden = true;
    const saved = readLastPlayed();
    const activeEpisode = window.pedTalkActiveEpisode || null;
    let chosen = null;
    if (activeEpisode && activeEpisode.title) chosen = entries.find(entry => entry.episode.title === activeEpisode.title) || null;
    if (!chosen && saved) chosen = entries.find(entry => savedPlaybackMatches(entry.episode, saved)) || null;
    if (!chosen) chosen = entries[0];
    const episode = chosen.episode;
    const isActive = Boolean(activeEpisode && activeEpisode.title === episode.title);
    const duration = durationFor(episode, saved, isActive);
    const currentTime = currentTimeFor(episode, saved, isActive);
    const ratio = duration > 0 ? Math.max(0, Math.min(1, currentTime / duration)) : 0;
    const minutesLeft = duration > 0 ? Math.max(0, Math.ceil((duration - currentTime) / 60)) : 0;
    const title = episodeTitle(episode, data);
    if (continueTitle) continueTitle.textContent = title;
    if (continueCover) {
      const src = safeImageSource(episode, data);
      if (src) {
        if (continueCover.src !== new URL(src, window.location.href).href) continueCover.src = src;
        continueCover.hidden = false;
      } else continueCover.hidden = true;
      continueCover.alt = title + ' cover';
    }
    if (continueCoverButton) { continueCoverButton.dataset.episodeIndex = String(chosen.index); continueCoverButton.disabled = false; }
    if (continueMeta) continueMeta.textContent = seasonLabel(episode, data) + ' · PED-Talk Podcast';
    if (continueRemaining) continueRemaining.textContent = duration > 0 ? minutesLeft + ' min left' : 'Ready when you are';
    if (continueProgress) { continueProgress.style.width = (ratio * 100).toFixed(1) + '%'; continueProgress.parentElement?.setAttribute('aria-valuenow', String(Math.round(ratio * 100))); }
    if (continuePlay) {
      continuePlay.dataset.episodePlayIndex = String(chosen.index);
      continuePlay.disabled = false;
      continuePlay.setAttribute('aria-label', 'Play ' + title);
    }

    if (!list) return;
    list.replaceChildren();
    entries.slice(0, 3).forEach(entry => {
      const ep = entry.episode;
      const row = document.createElement('article');
      row.className = 'home-episode-row';
      const open = document.createElement('button');
      open.type = 'button';
      open.className = 'home-episode-open';
      open.dataset.episodeIndex = String(entry.index);
      open.setAttribute('aria-label', 'Open ' + episodeTitle(ep, data));
      const cover = document.createElement('span');
      cover.className = 'home-episode-cover';
      const img = document.createElement('img');
      img.loading = 'lazy';
      img.alt = '';
      const coverSource = safeImageSource(ep, data);
      if (coverSource) img.src = coverSource;
      else img.hidden = true;
      cover.appendChild(img);
      const copy = document.createElement('span');
      copy.className = 'home-episode-copy';
      const name = document.createElement('strong');
      name.textContent = episodeTitle(ep, data);
      const meta = document.createElement('small');
      const mins = parseDuration(ep.duration || ep.duration_seconds || ep.duration_ms);
      meta.textContent = seasonLabel(ep, data) + (mins ? ' · ' + Math.ceil(mins / 60) + ' min' : '');
      copy.append(name, meta);
      open.append(cover, copy);
      const savedButton = document.createElement('button');
      savedButton.type = 'button';
      savedButton.className = 'home-save-button';
      savedButton.dataset.homeSaveIndex = String(entry.index);
      const isSaved = readSavedKeys().includes(ep.title);
      savedButton.setAttribute('aria-pressed', String(isSaved));
      savedButton.setAttribute('aria-label', (isSaved ? 'Remove saved episode ' : 'Save episode ') + episodeTitle(ep, data));
      savedButton.textContent = isSaved ? '♥' : '♡';
      row.append(open, savedButton);
      list.appendChild(row);
    });
  }

  function updateHeroProgress() {
    const data = window.PEDTalkHomeData || {};
    const titleNode = document.getElementById('homeContinueTitle');
    const entries = sortedEpisodeEntries(data);
    const selected = entries.find(entry => episodeTitle(entry.episode, data) === (titleNode && titleNode.textContent));
    if (!selected) return;
    const active = window.pedTalkActiveEpisode;
    const saved = readLastPlayed();
    const isActive = Boolean(active && active.title === selected.episode.title);
    const duration = durationFor(selected.episode, saved, isActive);
    const currentTime = currentTimeFor(selected.episode, saved, isActive);
    const ratio = duration > 0 ? Math.max(0, Math.min(1, currentTime / duration)) : 0;
    const progress = document.getElementById('homeContinueProgress');
    const remaining = document.getElementById('homeContinueRemaining');
    if (progress) { progress.style.width = (ratio * 100).toFixed(1) + '%'; progress.parentElement?.setAttribute('aria-valuenow', String(Math.round(ratio * 100))); }
    if (remaining) remaining.textContent = duration > 0 ? Math.max(0, Math.ceil((duration - currentTime) / 60)) + ' min left' : 'Ready when you are';
  }

  function readSavedKeys() {
    try { return JSON.parse(localStorage.getItem('pedtalk-saved-episodes-v1') || '[]'); } catch (error) { return []; }
  }

  async function renderUpcomingCarousel() {
    const track = document.getElementById('homeUpcomingTrack');
    if (!track) return;
    try {
      const response = await fetch('../upcoming.json', { cache: 'no-cache' });
      if (!response.ok) throw new Error('Upcoming conversations unavailable');
      const payload = await response.json();
      const items = Array.isArray(payload.episodes) ? payload.episodes : [];
      track.replaceChildren();
      if (!items.length) {
        const empty = document.createElement('p');
        empty.className = 'home-upcoming-empty';
        empty.textContent = 'New conversations are being prepared. Check back soon.';
        track.append(empty);
        return;
      }
      items.forEach(item => {
        const card = document.createElement('article');
        card.className = 'home-upcoming-card';
        const top = document.createElement('div');
        top.className = 'home-upcoming-card-top';
        const number = document.createElement('span');
        number.className = 'home-upcoming-number';
        number.textContent = 'EP ' + String(item.number || '').padStart(2, '0');
        const status = document.createElement('span');
        status.className = 'home-upcoming-status';
        status.textContent = 'COMING SOON';
        top.append(number, status);
        const title = document.createElement('h3');
        title.textContent = String(item.title || 'Upcoming conversation');
        const subtitle = document.createElement('p');
        subtitle.textContent = String(item.subtitle || 'A new PED-Talk conversation');
        card.append(top, title, subtitle);
        track.append(card);
      });
    } catch (error) {
      track.replaceChildren();
      const message = document.createElement('p');
      message.className = 'home-upcoming-empty';
      message.textContent = 'Upcoming conversations will appear here when available.';
      track.append(message);
    }
  }

  // Home episode artwork opens a dedicated detail page; play controls retain direct playback.
  home.addEventListener('click', event => {
    const trigger = event.target.closest('.home-episode-open, #homeContinueCoverButton');
    if (!trigger) return;
    const index = Number(trigger.dataset.episodeIndex);
    const entry = sortedEpisodeEntries(window.PEDTalkHomeData || {}).find(item => item.index === index);
    if (!entry || !entry.episode) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    window.location.href = './episode.html?title=' + encodeURIComponent(entry.episode.title || '');
  }, true);

  window.addEventListener('pedtalk:episodes-updated', renderHomeEpisodes);
  window.addEventListener('pedtalk:saved-updated', renderHomeEpisodes);
  renderHomeEpisodes();
  renderUpcomingCarousel();

  document.getElementById('homeComingUp')?.addEventListener('click', () => {
    const episodesButton = document.querySelector('.bottom-nav [data-view="episodes"]');
    if (episodesButton) episodesButton.click();
    else if (typeof window.showView === 'function') window.showView('episodes');
    window.setTimeout(() => document.getElementById('upcomingEpisodesPanel')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' }), 100);
  });
})();
