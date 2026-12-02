/* PED-TALK player restoration: chapter rendering and robust layout checks. */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const audio=$('pedtalkAudioEngine');
 const parseTime=value=>{
  if(Number.isFinite(value))return Math.max(0,value);
  if(typeof value!=='string')return NaN;
  const s=value.trim();if(/^\d+(\.\d+)?$/.test(s))return Math.max(0,Number(s));
  const parts=s.split(':').map(Number);if(parts.some(n=>!Number.isFinite(n)))return NaN;
  return parts.reduce((total,n)=>total*60+n,0);
 };
 const getEpisode=()=>window.pedTalkActiveEpisode||{};
 const getChapters=()=>{
  const ep=getEpisode();const source=ep.chapters||ep.chapterMarkers||ep.timestamps||ep.trackChapters||[];
  if(!Array.isArray(source))return [];
  return source.map((item,index)=>{
   if(typeof item==='string')return {title:item,time:NaN,index};
   const raw=item?.time??item?.t??item?.start??item?.startTime??item?.timestamp;
   return {title:String(item?.title||item?.name||item?.label||('Chapter '+(index+1))),time:parseTime(raw),index};
  }).filter(ch=>ch.title&&Number.isFinite(ch.time)).sort((a,b)=>a.time-b.time);
 };
 const format=s=>{s=Math.max(0,Math.floor(s||0));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
 function renderChapters(){
  const list=$('nowPlayingChapterList'),count=$('nowPlayingChapterCount');if(!list)return;
  const chapters=getChapters();list.replaceChildren();
  if(count)count.textContent=chapters.length?String(chapters.length)+' '+(chapters.length===1?'chapter':'chapters'):'—';
  if(!chapters.length){const empty=document.createElement('p');empty.className='now-playing-chapter-empty';empty.textContent='Chapter markers have not been added for this episode yet.';list.append(empty);return;}
  chapters.forEach((chapter,index)=>{
   const button=document.createElement('button');button.type='button';button.className='now-playing-chapter';button.dataset.chapterTime=String(chapter.time);button.setAttribute('role','listitem');
   const time=document.createElement('time');time.textContent=format(chapter.time);
   const title=document.createElement('span');title.textContent=chapter.title;
   const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true');const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d','M8 5v14l11-7z');icon.append(path);
   button.append(time,title,icon);button.addEventListener('click',()=>{if(!audio)return;audio.currentTime=Math.min(chapter.time,Number.isFinite(audio.duration)?audio.duration:chapter.time);if(audio.paused)audio.play().catch(()=>{});if(typeof window.persistPlaybackPosition==='function')window.persistPlaybackPosition();if(typeof window.syncNowPlaying==='function')window.syncNowPlaying();});list.append(button);
  });
  updateActiveChapter();
 }
 function updateActiveChapter(){
  const chapters=getChapters();const current=audio?.currentTime||0;let active=-1;
  chapters.forEach((chapter,index)=>{if(current>=chapter.time)active=index;});
  document.querySelectorAll('#nowPlayingChapterList .now-playing-chapter').forEach((button,index)=>{const on=index===active;button.classList.toggle('is-current',on);if(on)button.setAttribute('aria-current','true');else button.removeAttribute('aria-current');});
 }
 const originalSync=window.syncNowPlaying;
 if(typeof originalSync==='function'&&!originalSync.__chapterRestore){window.syncNowPlaying=function(...args){const result=originalSync.apply(this,args);renderChapters();updateActiveChapter();return result;};window.syncNowPlaying.__chapterRestore=true;}
 const originalOpen=window.openNowPlaying;
 if(typeof originalOpen==='function'&&!originalOpen.__chapterRestore){window.openNowPlaying=function(...args){const result=originalOpen.apply(this,args);renderChapters();return result;};window.openNowPlaying.__chapterRestore=true;}
 ['timeupdate','seeked','loadedmetadata','durationchange'].forEach(event=>audio?.addEventListener(event,updateActiveChapter));
 $('nowPlayingAboutButton')?.addEventListener('click',()=>{const about=$('nowPlayingAbout');if(!about)return;about.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});about.focus({preventScroll:true});});
 renderChapters();
 window.verifyLayout=async function(){
  const player=$('nowPlaying');if(player?.hidden&&typeof window.openNowPlaying==='function')window.openNowPlaying(null);
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  const rect=id=>$(id)?.getBoundingClientRect();const center=r=>r.left+r.width/2;const near=(a,b,tol=1.5)=>Math.abs(a-b)<=tol;const W=innerWidth-48;const checks=[];
  const add=(name,ok,actual)=>checks.push({check:name,ok:!!ok,actual:String(actual)});
  const play=rect('nowPlayingToggle'),main=rect('nowPlaying'),controls=rect('nowPlayingPrevious');
  add('player covers the viewport',near(main.width,innerWidth,1)&&near(main.height,innerHeight,2),main.width+' × '+main.height);
  add('player is above bottom navigation',Number(getComputedStyle(player).zIndex)>Number(getComputedStyle(document.querySelector('.bottom-nav')).zIndex),getComputedStyle(player).zIndex+' / '+getComputedStyle(document.querySelector('.bottom-nav')).zIndex);
  add('play button is 72 × 72',near(play.width,72)&&near(play.height,72),play.width+' × '+play.height);
  add('play button is horizontally centred',near(center(play),innerWidth/2),center(play));
  add('five controls share equal columns',near(rect('nowPlayingPreviousEpisode').width,48)&&near(rect('nowPlayingPrevious').width,56)&&near(rect('nowPlayingNext').width,56)&&near(rect('nowPlayingNextEpisode').width,48),[rect('nowPlayingPreviousEpisode').width,rect('nowPlayingPrevious').width,play.width,rect('nowPlayingNext').width,rect('nowPlayingNextEpisode').width].join(' / '));
  const extras=['nowPlayingSpeed','nowPlayingSleep','nowPlayingAboutButton'].map(rect);add('three extras have equal widths',extras.every(r=>near(r.width,(W-16)/3,2)),extras.map(r=>r.width.toFixed(1)).join(' / '));
  add('three extras are 44px high',extras.every(r=>near(r.height,44)),extras.map(r=>r.height).join(' / '));
  add('speed control stays dark in both themes',getComputedStyle($('nowPlayingSpeed')).backgroundColor!=='rgb(255, 255, 255)'&&getComputedStyle($('nowPlayingSpeed')).color==='rgb(255, 255, 255)',getComputedStyle($('nowPlayingSpeed')).backgroundColor+' / '+getComputedStyle($('nowPlayingSpeed')).color);
  add('chapters section is present',!!$('nowPlayingChapters')&&!!$('nowPlayingChapterList'),$('nowPlayingChapterList')?.children.length||0);
  add('no horizontal document overflow',document.documentElement.scrollWidth<=innerWidth+1,document.documentElement.scrollWidth);
  const nav=document.querySelector('.bottom-nav');add('bottom navigation is hidden while player is open',!nav||getComputedStyle(nav).visibility==='hidden'||getComputedStyle(nav).opacity==='0',nav?getComputedStyle(nav).visibility:'not found');
  console.table(checks);return checks.every(check=>check.ok);
 };
})();
