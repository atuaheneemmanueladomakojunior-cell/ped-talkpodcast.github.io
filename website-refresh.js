/* PED-Talk website refresh: featured conversation, Up next and at-a-glance statistics.
   Additive: uses the existing episode feed and page helpers. */
(() => {
  'use strict';
  const host = document.getElementById('featuredEpisode');
  const list = document.getElementById('upnextList');
  const strip = document.getElementById('statStrip');
  if (!host || !list || host.dataset.refreshReady === 'true') return;
  host.dataset.refreshReady = 'true';

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let selected = 0;
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  };
  const episodes = () => (typeof allEpisodes !== 'undefined' && Array.isArray(allEpisodes)) ? allEpisodes : [];

  // RSS data is external input. Only allow same-origin paths or explicitly approved HTTPS hosts.
  function safeMediaUrl(value, allowedHosts) {
    if (typeof value !== 'string' || !value.trim()) return '';
    try {
      const url = new URL(value, window.location.href);
      if (url.protocol !== 'https:') return '';
      if (url.origin === window.location.origin) return url.href;
      const host = url.hostname.toLowerCase();
      return allowedHosts.some(domain => host === domain || host.endsWith('.' + domain)) ? url.href : '';
    } catch (_) { return ''; }
  }
  const artworkUrl = value => safeMediaUrl(value, ['d3t3ozftmdmh3i.cloudfront.net']);
  const audioUrl = value => safeMediaUrl(value, ['anchor.fm', 'd3ctxlq1ktw2nl.cloudfront.net']);
  const spotifyUrl = value => safeMediaUrl(value, ['open.spotify.com', 'podcasters.spotify.com']);

  const fmtDate = value => {
    const time = Date.parse(value || '');
    return Number.isFinite(time) && time > 0 ? new Intl.DateTimeFormat(undefined, {day:'numeric',month:'short',year:'numeric'}).format(time) : '';
  };
  const toSeconds = value => {
    if (Number.isFinite(Number(value)) && Number(value) > 0) return Number(value);
    const parts = String(value || '').split(':').map(Number);
    if (!parts.length || parts.some(p => !Number.isFinite(p))) return 0;
    return parts.length === 3 ? parts[0]*3600+parts[1]*60+parts[2] : parts.length === 2 ? parts[0]*60+parts[1] : parts[0] || 0;
  };
  const fmtDuration = value => {
    const minutes = Math.round(toSeconds(value) / 60);
    if (!minutes) return '';
    return minutes >= 60 ? Math.floor(minutes/60) + ' hr ' + (minutes%60) + ' min' : minutes + ' min';
  };
  const metaLine = ep => [fmtDate(ep.published),fmtDuration(ep.duration || ep.duration_seconds)].filter(Boolean).join(' · ');

  function renderFeatured(play) {
    const all = episodes();
    const ep = all[selected];
    if (!ep) return;
    const art = el('div','feature-art');
    const label = el('div','feature-art-label');
    label.append(el('span','',selected === 0 ? 'Latest release' : 'Now showing'),
                  el('span','',typeof episodeNumber === 'function' ? episodeNumber(ep,selected,all.length) : 'PED-TALK'));
    art.append(label);
    const image = artworkUrl(ep.image);
    if (image) {
      const img = el('img','feature-art-image');
      img.src = image; img.alt = (ep.title || 'PED-Talk') + ' episode artwork';
      img.loading = 'lazy'; img.decoding = 'async'; img.onerror = () => { img.hidden = true; };
      art.append(img);
    }

    const info = el('div','feature-info');
    const fresh = Date.now() - (Date.parse(ep.published || '') || 0) < 14*864e5;
    info.append(el('div','eyebrow',[(fresh && selected === 0 ? 'New' : ''),ep.season || 'Season 1',(ep.categories || []).join(' · ')].filter(Boolean).join(' · ')));
    info.append(el('h3','',ep.title || 'PED-Talk episode'));
    const meta = metaLine(ep);
    if (meta) info.append(el('p','recent-meta',meta));
    const description = typeof cleanDescription === 'function' ? cleanDescription(ep.description) : '';
    info.append(el('p','',description.slice(0,260)));

    let player = null;
    const audio = audioUrl(ep.audio);
    if (audio) {
      player = document.createElement('audio');
      player.controls = true; player.preload = 'none'; player.src = audio;
      player.setAttribute('aria-label','Play ' + (ep.title || 'PED-Talk episode'));
      info.append(player);
    }

    const links = el('div','recent-links');
    const page = el('a','text-link','Episode page →');
    page.href = './episode.html?episode=' + encodeURIComponent(String(ep.catalogIndex ?? selected));
    links.append(page);
    const external = spotifyUrl(ep.link);
    if (external) {
      const spotify = el('a','text-link','Open on Spotify ↗');
      spotify.href = external; spotify.target = '_blank'; spotify.rel = 'noopener noreferrer';
      links.append(spotify);
    }
    info.append(links);
    host.replaceChildren(art,info);
    if (play && player) player.play().catch(() => {});
  }

  function renderUpNext() {
    const rows = episodes().map((ep,i)=>({ep,i})).filter(row=>row.i!==selected).slice(0,5);
    list.replaceChildren();
    if (!rows.length) { list.append(el('li','status','More conversations are on the way.')); return; }
    rows.forEach(({ep,i})=>{
      const item=el('li');
      const button=el('button','upnext-row');
      button.type='button'; button.setAttribute('aria-label','Play ' + (ep.title || 'episode'));
      const img=document.createElement('img'); img.alt=''; img.loading='lazy'; img.decoding='async';
      const src=artworkUrl(ep.image);
      if(src){img.src=src;img.onerror=()=>{img.hidden=true;};}else img.hidden=true;
      const copy=el('span','upnext-copy');
      copy.append(el('small','',metaLine(ep)||ep.season||'Season 1'),el('strong','',ep.title||'PED-Talk episode'));
      button.append(img,copy);
      button.addEventListener('click',()=>select(i));
      item.append(button); list.append(item);
    });
  }

  function select(index) {
    selected=index; renderFeatured(true); renderUpNext();
    if(window.matchMedia('(max-width: 980px)').matches) {
      host.scrollIntoView({behavior:reduced?'auto':'smooth',block:'start'});
    }
  }

  function renderStats() {
    const all=episodes();
    if(!strip||!all.length)return;
    const times=all.map(e=>Date.parse(e.published||'')).filter(t=>Number.isFinite(t)&&t>0);
    const seasons=new Set(all.map(e=>e.season||'Season 1')).size;
    const items=[[String(all.length),'Conversations'],[String(seasons),seasons===1?'Season':'Seasons']];
    if(times.length){
      items.push([String(new Date(Math.min(...times)).getFullYear()),'On air since']);
      items.push([new Intl.DateTimeFormat(undefined,{day:'numeric',month:'short'}).format(Math.max(...times)),'Latest drop']);
    }
    strip.replaceChildren(...items.map(([value,name])=>{
      const stat=el('div','stat'); stat.append(el('strong','',value),el('span','',name)); return stat;
    }));
    strip.hidden=false;
  }

  function init() {
    selected=0; renderFeatured(false); renderUpNext(); renderStats();
    const original=window.displayEpisodes;
    if(typeof original==='function'&&!original.__ptWrapped){
      const wrapped=function(){const out=original.apply(this,arguments);renderFeatured(false);return out;};
      wrapped.__ptWrapped=true; window.displayEpisodes=wrapped;
    }
  }

  let tries=0;
  const timer=window.setInterval(()=>{
    if(episodes().length){window.clearInterval(timer);init();}
    else if(++tries>100){window.clearInterval(timer);list.replaceChildren(el('li','status','Episodes are unavailable right now.'));}
  },100);
})();
