(() => {
  const root = document.getElementById('episodeDetail');
  const params = new URLSearchParams(location.search);
  const requestedTitle = params.get('title') || '';
  const POSITION_KEY = 'pedtalk-playback-position-v1';
  const OFFLINE_CACHE = 'ped-talk-offline-audio-v1';
  const text = value => String(value || '');
  function safeDescription(html) {
    const source = new DOMParser().parseFromString(String(html || ''), 'text/html');
    const allowedTags = new Set(['P','BR','A','STRONG','B','EM','I','U','UL','OL','LI','BLOCKQUOTE','H2','H3','H4','HR']);
    const blockedTags = new Set(['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','FORM','INPUT','BUTTON','TEXTAREA','SELECT','OPTION','SVG','MATH','TEMPLATE','NOSCRIPT']);
    function clean(node, parent) {
      [...node.childNodes].forEach(child => {
        if (child.nodeType === Node.TEXT_NODE) {
          parent.appendChild(document.createTextNode(child.nodeValue || ''));
          return;
        }
        if (child.nodeType !== Node.ELEMENT_NODE || child.namespaceURI !== 'http://www.w3.org/1999/xhtml') return;
        const tag = child.tagName;
        if (blockedTags.has(tag)) return;
        if (!allowedTags.has(tag)) {
          clean(child, parent);
          return;
        }
        const safe = document.createElement(tag.toLowerCase());
        if (tag === 'A') {
          const rawHref = child.getAttribute('href') || '';
          try {
            const url = new URL(rawHref, location.origin);
            if (['https:', 'http:', 'mailto:'].includes(url.protocol)) {
              safe.setAttribute('href', url.href);
              if (url.origin !== location.origin) {
                safe.setAttribute('target', '_blank');
                safe.setAttribute('rel', 'noopener noreferrer nofollow');
              }
            }
          } catch (_) {}
        }
        clean(child, safe);
        parent.appendChild(safe);
      });
    }
    const fragment = document.createDocumentFragment();
    clean(source.body, fragment);
    const container = document.createElement('div');
    container.appendChild(fragment);
    return container.innerHTML;
  }
  if (params.get('security-test') === '1') {
    window.__PEDTalkSecuritySanitizer = safeDescription;
    return;
  }
  function formatDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat(undefined,{dateStyle:'medium'}).format(date);
  }
  function formatBytes(value) {
    if (!Number.isFinite(value) || value <= 0) return '';
    return value >= 1048576 ? (value / 1048576).toFixed(1) + ' MB' : Math.ceil(value / 1024) + ' KB';
  }
  function streamUrl(source) {
    return new URL('/api/audio?src=' + encodeURIComponent(source), location.origin).href;
  }
  function savePosition(audio, identity) {
    if (!Number.isFinite(audio.currentTime) || !identity) return;
    try { localStorage.setItem(POSITION_KEY, JSON.stringify({identity, time: audio.currentTime})); } catch (_) {}
  }
  function statusMessage(status, message) {
    status.dataset.state = status.dataset.state || 'info';
    status.textContent = message;
  }

  fetch('../episodes.json', {cache:'no-store'}).then(response => {
    if (!response.ok) throw new Error('Episode library could not be loaded');
    return response.json();
  }).then(async data => {
    const episodes = Array.isArray(data.episodes) ? data.episodes : [];
    const episode = episodes.find(item => item.title === requestedTitle);
    if (!episode) throw new Error('This episode could not be found.');
    const title = text(episode.title).replace(/^S\d+E\d+[-\s]*/i,'').trim();
    const source = typeof episode.audio === 'string' && /^https:\/\//i.test(episode.audio) ? episode.audio : '';
    const audioUrl = source ? streamUrl(source) : '';
    const cover = document.createElement('img');
    cover.className = 'episode-cover'; cover.src = episode.image || ''; cover.alt = title + ' episode cover'; cover.loading = 'eager';
    const hero = document.createElement('div'); hero.className = 'episode-hero';
    const copy = document.createElement('div');
    const heading = document.createElement('h1'); heading.className='episode-title'; heading.textContent=title;
    const meta = document.createElement('p'); meta.className='episode-meta';
    meta.textContent = [formatDate(episode.published), episode.duration].filter(Boolean).join(' · ') || 'PED-Talk Podcast';
    copy.append(heading,meta); hero.append(cover,copy);

    const player = document.createElement('section'); player.className='episode-player';
    const label=document.createElement('label');label.textContent='Listen to this episode';
    const audio=document.createElement('audio');audio.className='episode-audio';audio.controls=true;audio.preload='metadata';audio.playsInline=true;
    if (audioUrl) audio.src = audioUrl;
    player.append(label,audio);

    const offlineRow=document.createElement('div');offlineRow.className='episode-offline-row';
    const offlineButton=document.createElement('button');offlineButton.type='button';offlineButton.className='episode-offline-button';offlineButton.textContent='Save for offline';
    const offlineStatus=document.createElement('span');offlineStatus.className='episode-offline-status';offlineStatus.setAttribute('role','status');offlineStatus.setAttribute('aria-live','polite');
    offlineRow.append(offlineButton,offlineStatus);player.append(offlineRow);

    const description=document.createElement('div');description.className='episode-description';description.innerHTML=safeDescription(episode.description);
    root.replaceChildren(hero,player,description);
    document.title=title+' | PED-Talk';

    if (!source) {
      audio.hidden=true;offlineButton.disabled=true;offlineButton.textContent='Audio unavailable';
      offlineStatus.textContent='This episode does not currently have an audio file.';
      return;
    }

    audio.addEventListener('timeupdate',()=>savePosition(audio,source));
    audio.addEventListener('pause',()=>savePosition(audio,source));
    audio.addEventListener('loadedmetadata',()=>{
      try {
        const saved=JSON.parse(localStorage.getItem(POSITION_KEY)||'null');
        if(saved && saved.identity===source && Number.isFinite(Number(saved.time)) && Number(saved.time)>0 && Number(saved.time)<audio.duration) audio.currentTime=Number(saved.time);
      } catch (_) {}
    },{once:true});

    let offlineCache;
    async function refreshOfflineState() {
      try {
        offlineCache = await caches.open(OFFLINE_CACHE);
        const cached = await offlineCache.match(audioUrl);
        if (cached) {
          offlineButton.disabled=false;offlineButton.textContent='Remove offline copy';
          offlineStatus.dataset.state='saved';offlineStatus.textContent='Available offline · '+(formatBytes(Number(cached.headers.get('content-length'))) || 'Saved on this device');
        } else if (!navigator.onLine) {
          offlineButton.disabled=true;offlineButton.textContent='Save for offline';
          offlineStatus.dataset.state='error';offlineStatus.textContent='Not downloaded · connect to the internet to save this episode.';
        } else {
          offlineButton.disabled=false;offlineButton.textContent='Save for offline';
          offlineStatus.dataset.state='info';offlineStatus.textContent='Streaming available · not saved offline';
        }
      } catch (_) {
        offlineButton.disabled=true;offlineButton.textContent='Offline saving unavailable';
        offlineStatus.dataset.state='error';offlineStatus.textContent='This browser does not support offline audio storage.';
      }
    }
    await refreshOfflineState();
    offlineButton.addEventListener('click',async()=>{
      offlineButton.disabled=true;
      try {
        offlineCache = offlineCache || await caches.open(OFFLINE_CACHE);
        if (await offlineCache.match(audioUrl)) {
          await offlineCache.delete(audioUrl);
          offlineStatus.dataset.state='info';offlineStatus.textContent='Offline copy removed from this device.';
        } else {
          if (!navigator.onLine) throw new Error('Connect to the internet before downloading this episode.');
          offlineButton.textContent='Saving…';offlineStatus.dataset.state='info';offlineStatus.textContent='Downloading the episode for offline listening…';
          const downloadUrl=new URL(audioUrl);downloadUrl.searchParams.set('download','1');
          const response=await fetch(downloadUrl.href,{method:'GET',cache:'no-store'});
          if (!response.ok) throw new Error('The audio host could not provide a downloadable file.');
          const length=Number(response.headers.get('content-length'))||0;
          if (length>100*1024*1024) throw new Error('This episode is larger than the 100 MB offline limit.');
          if (navigator.storage?.estimate && length) {
            const estimate=await navigator.storage.estimate();
            if (Number.isFinite(estimate.quota) && estimate.quota-estimate.usage < length+2*1024*1024) throw new Error('There is not enough device storage for this download.');
          }
          await offlineCache.put(audioUrl,response.clone());
          offlineStatus.dataset.state='saved';offlineStatus.textContent='Available offline · '+(formatBytes(length)||'Saved on this device');
        }
      } catch (error) {
        offlineStatus.dataset.state='error';offlineStatus.textContent=error.message||'Offline saving failed. Please try again.';
      } finally { await refreshOfflineState(); }
    });
    window.addEventListener('online',refreshOfflineState);
    window.addEventListener('offline',refreshOfflineState);
  }).catch(error => {
    const message=document.createElement('p');message.className='episode-error';message.textContent=error.message || 'Unable to load this episode right now.';
    root.replaceChildren(message);
  });
})();
