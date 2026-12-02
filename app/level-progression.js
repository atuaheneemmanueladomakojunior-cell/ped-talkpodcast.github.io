(() => {
  'use strict';
  const KEY = 'pedtalk-listening-level-v7';
  const REQUIRED_SECONDS = 15;
  const audio = document.getElementById('pedtalkAudioEngine');
  const video = document.getElementById('homeLevelZeroVideo');
  const canvas = document.getElementById('homeGearStage');
  const stage = document.querySelector('.home-greeting-row');
  if (!audio || !stage || !canvas) return;

  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (_) {}
  let unlocked = saved.level >= 1;
  let listened = Math.max(0, Math.min(REQUIRED_SECONDS, Number(saved.seconds) || 0));
  let lastTime = null;
  let unlocking = false;

  const style = document.createElement('style');
  style.textContent = `
    .pt-levelup-overlay{position:absolute;inset:0;z-index:40;display:grid;place-items:center;padding:14px;opacity:0;pointer-events:none;transition:opacity .24s ease;background:radial-gradient(ellipse at 50% 55%,rgba(0,230,118,.13),rgba(2,5,4,.78) 72%);backdrop-filter:blur(5px);border-radius:inherit}
    .pt-levelup-overlay.is-active{opacity:1;pointer-events:auto}
    .pt-levelup-card{width:min(230px,88%);padding:15px 16px 13px;border:1px solid rgba(0,230,118,.27);border-radius:20px;background:linear-gradient(145deg,rgba(12,31,22,.97),rgba(3,10,7,.97));box-shadow:0 18px 46px rgba(0,0,0,.42),0 0 28px rgba(0,230,118,.09);text-align:center;color:#effff5;font-family:inherit;transform:translateY(10px) scale(.96);transition:transform .58s cubic-bezier(.18,.85,.25,1)}
    .pt-levelup-overlay.is-active .pt-levelup-card{transform:translateY(0) scale(1)}
    .pt-levelup-kicker{font-size:9px;letter-spacing:.22em;text-transform:uppercase;color:#8ebda2;font-weight:800}
    .pt-levelup-track{display:flex;align-items:center;justify-content:center;gap:12px;margin:11px 0 9px}
    .pt-levelup-level{width:58px;height:58px;display:grid;place-items:center;border-radius:17px;border:1px solid rgba(255,255,255,.13);background:rgba(255,255,255,.055);font-size:20px;font-weight:850;letter-spacing:-.06em;color:#dce9e0}
    .pt-levelup-level.new{position:relative;isolation:isolate;color:#07170d;border-color:rgba(0,230,118,.8);background:linear-gradient(145deg,#8affbb,#00c96b);box-shadow:0 0 24px rgba(0,230,118,.28);opacity:.3;transform:scale(.82)}
    .pt-levelup-overlay.is-active .pt-levelup-level.new{animation:ptLevelArrive .62s .72s cubic-bezier(.16,1,.3,1) forwards}
    .pt-levelup-arrow{color:#00e676;font-size:20px;font-weight:700;animation:ptLevelArrow .48s .34s cubic-bezier(.2,.8,.2,1) both}
    .pt-levelup-level.new:after{content:'';position:absolute;inset:-7px;border:1px solid rgba(0,230,118,.8);border-radius:22px;animation:ptLevelHalo .9s .72s ease-out both;pointer-events:none}
    @keyframes ptLevelHalo{to{transform:scale(1.45);opacity:0;border-color:rgba(0,230,118,0)}}
    .pt-levelup-title{font-size:15px;font-weight:800;letter-spacing:-.02em;margin-top:2px}
    .pt-levelup-copy{font-size:10px;color:#a8c4b2;margin-top:4px}
    .pt-levelup-progress{height:3px;border-radius:10px;background:rgba(255,255,255,.1);overflow:hidden;margin-top:13px}
    .pt-levelup-progress span{display:block;height:100%;width:0;background:#00e676;box-shadow:0 0 10px #00e676;animation:ptLevelProgress 2s linear forwards}
    @keyframes ptLevelArrive{0%{opacity:.25;transform:scale(.78) rotate(-5deg);filter:brightness(.8)}65%{opacity:1;transform:scale(1.12) rotate(2deg);filter:brightness(1.25)}100%{opacity:1;transform:scale(1) rotate(0);filter:brightness(1)}}
    @keyframes ptLevelArrow{from{opacity:0;transform:translateX(-7px)}to{opacity:1;transform:translateX(0)}}
    @keyframes ptLevelProgress{to{width:100%}}
    @media(prefers-reduced-motion:reduce){.pt-levelup-overlay,.pt-levelup-card,.pt-levelup-arrow{transition:none;animation:none!important}.pt-levelup-level.new{opacity:1;transform:none}}
  `;
  document.head.appendChild(style);

  const overlay = document.createElement('div');
  overlay.className = 'pt-levelup-overlay';
  overlay.setAttribute('role', 'status');
  overlay.setAttribute('aria-live', 'polite');
  overlay.innerHTML = '<div class="pt-levelup-card"><div class="pt-levelup-kicker">Milestone achieved</div><div class="pt-levelup-track"><div class="pt-levelup-level">LV 0</div><div class="pt-levelup-arrow">→</div><div class="pt-levelup-level new">LV 1</div></div><div class="pt-levelup-title">Level 1 unlocked</div><div class="pt-levelup-copy">Your listening journey grows.</div><div class="pt-levelup-progress"><span></span></div></div>';
  if (getComputedStyle(stage).position === 'static') stage.style.position = 'relative';
  stage.appendChild(overlay);

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ level: unlocked ? 1 : 0, seconds: listened })); } catch (_) {}
  }
  function showLevel() {
    stage.classList.toggle('level-one-active', unlocked);
    if (video) { video.pause(); video.hidden = true; }
    canvas.setAttribute('aria-hidden', 'false');
    canvas.style.display = 'block';
    if (unlocked) {
      if (window.PEDTalkShowLevelOne) window.PEDTalkShowLevelOne();
    } else if (window.PEDTalkShowLevelZero) window.PEDTalkShowLevelZero();
  }
  // A small, original two-part achievement chime. It uses Web Audio so no
  // external sound file or additional network request is needed.
  let levelUpAudioContext = null;
  function playLevelUpChime(finalNote = false) {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      levelUpAudioContext = levelUpAudioContext || new AudioContextClass();
      const ctx = levelUpAudioContext;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const now = ctx.currentTime;
      const notes = finalNote ? [783.99, 987.77, 1174.66, 1567.98] : [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((frequency, index) => {
        const start = now + index * 0.19;
        const oscillator = ctx.createOscillator();
        const gain = ctx.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(frequency, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(finalNote ? 0.075 : 0.055, start + 0.035);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.62);
        oscillator.connect(gain);
        gain.connect(ctx.destination);
        oscillator.start(start);
        oscillator.stop(start + 0.66);
      });
    } catch (_) {}
  }

  // One shared, reusable achievement transition for every future level-up.
  // Keep the same 2-second choreography, emerald arrival, and two-part chime.
  function runLevelTransition(fromLevel, toLevel, onComplete) {
    const labels = overlay.querySelectorAll('.pt-levelup-level');
    if (labels[0]) labels[0].textContent = 'LV ' + fromLevel;
    if (labels[1]) labels[1].textContent = 'LV ' + toLevel;
    const title = overlay.querySelector('.pt-levelup-title');
    const copy = overlay.querySelector('.pt-levelup-copy');
    if (title) title.textContent = 'Level ' + toLevel + ' unlocked';
    if (copy) copy.textContent = 'Your listening journey grows.';
    const progress = overlay.querySelector('.pt-levelup-progress span');
    if (progress) {
      progress.style.animation = 'none';
      void progress.offsetWidth;
      progress.style.animation = '';
    }
    overlay.classList.remove('is-active');
    void overlay.offsetWidth;
    playLevelUpChime(false);
    overlay.classList.add('is-active');
    window.setTimeout(() => {
      playLevelUpChime(true);
      overlay.classList.remove('is-active');
      if (typeof onComplete === 'function') onComplete();
    }, 2000);
  }

  // Future milestones can call this instead of creating one-off transitions.
  window.PEDTalkLevelTransition = function(fromLevel, toLevel, onComplete) {
    if (unlocking || Number(toLevel) <= Number(fromLevel)) return false;
    unlocking = true;
    const shouldResume = !audio.paused && !audio.ended;
    lastTime = null;
    audio.pause();
    runLevelTransition(fromLevel, toLevel, () => {
      unlocking = false;
      if (shouldResume) audio.play().catch(() => {});
      if (typeof onComplete === 'function') onComplete();
    });
    return true;
  };

  function unlock() {
    if (unlocked || unlocking) return;
    listened = REQUIRED_SECONDS;
    save();
    window.PEDTalkLevelTransition(0, 1, () => {
      unlocked = true;
      save();
      showLevel();
    });
  }
  function countPlayback() {
    if (unlocked || unlocking || audio.paused || audio.ended || audio.seeking || audio.readyState < 2) { lastTime = null; return; }
    const now = audio.currentTime;
    if (lastTime !== null) {
      const delta = now - lastTime;
      if (delta > 0 && delta <= 1.5) listened = Math.min(REQUIRED_SECONDS, listened + delta);
    }
    lastTime = now;
    save();
    if (listened >= REQUIRED_SECONDS) unlock();
  }
  ['playing', 'pause', 'waiting', 'stalled', 'seeking', 'seeked', 'ended'].forEach(name => {
    audio.addEventListener(name, () => { if (!unlocking) lastTime = null; });
  });
  audio.addEventListener('timeupdate', countPlayback);
  audio.addEventListener('playing', countPlayback);
  showLevel();
})();
