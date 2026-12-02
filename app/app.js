
/* Reliable compact quick-settings orb: reveal the hidden share, notification and theme actions. */
if (!window.__pedTalkSettingsOrbitToggleRepairInstalled) {
  window.__pedTalkSettingsOrbitToggleRepairInstalled = true;
  document.addEventListener('click', function pedTalkSettingsOrbitToggle(event) {
    const button = event.target?.closest?.('#appSettingsButton');
    if (!button) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const orbit = button.closest('.settings-orbit') || document.getElementById('settingsOrbit');
    if (!orbit) return;
    const open = !orbit.classList.contains('is-open');
    orbit.classList.toggle('is-open', open);
    orbit.classList.toggle('is-peek', open);
    button.setAttribute('aria-expanded', String(open));
    ['appShareButton', 'appNotificationButton', 'settingsThemeButton'].forEach(id => {
      const item = document.getElementById(id);
      if (!item) return;
      if (open) {
        item.style.setProperty('visibility', 'visible', 'important');
        item.style.setProperty('opacity', '1', 'important');
        item.style.setProperty('pointer-events', 'auto', 'important');
      } else {
        item.style.removeProperty('visibility');
        item.style.removeProperty('opacity');
        item.style.removeProperty('pointer-events');
      }
    });
  }, true);
}

/* Reliable bottom-navigation router: capture taps before other UI handlers. */
if (!window.__pedTalkBottomNavRouterInstalled) {
  window.__pedTalkBottomNavRouterInstalled = true;
  document.addEventListener('click', function pedTalkBottomNavRouter(event) {
    const button = event.target?.closest?.('button[data-view],a[data-view],button[data-show-view],a[data-show-view],.bible-home');
    if (!button) return;
    event.preventDefault();
    if (button.dataset.view !== 'world') event.stopImmediatePropagation();
    const target = button.dataset.showView || button.dataset.view || 'home';
    const historyMode = button.closest('.bottom-nav') ? 'replace' : 'push';
    try {
      if (typeof showView === 'function') {
        showView(target, null, false, { history: historyMode });
        return;
      }
    } catch (error) {
      console.error('[PED-Talk] Navigation handler recovered from an error:', error);
    }
    const selectors = {
      home: '#homeView', world: '#pedTalkWorldView', status: '#statusView',
      episodes: '#episodesView', saved: '#savedEpisodesView', 'the-show': '#theShowView',
      bible: '#bibleView', 'bible-library': '#bibleLibraryView',
      'reading-stats': '#readingStatsView', books: '#booksView',
      'explore-bible': '#exploreBibleView', 'fiction-detail': '#fictionDetailView',
      fiction: '#fictionView'
    };
    const next = document.querySelector(selectors[target] || '#homeView');
    const views = ['#homeView','#pedTalkWorldView','#statusView','#episodesView','#savedEpisodesView',
      '#theShowView','#bibleView','#bibleLibraryView','#readingStatsView','#booksView',
      '#exploreBibleView','#fictionDetailView','#fictionView'];
    views.forEach(selector => { const view = document.querySelector(selector); if (view) view.hidden = view !== next; });
    const hope = document.getElementById('hopeModal'); if (hope) hope.hidden = true;
    document.body.classList.remove('hope-open','modal-open','scripture-reading');
    const navTarget = target === 'world' ? 'world' : (['status','reading-stats','bible','bible-library','books','explore-bible','fiction-detail','fiction'].includes(target) ? 'status' : 'home');
    document.querySelectorAll('.bottom-nav [data-view]').forEach(item => {
      const active = item.dataset.view === navTarget;
      item.classList.toggle('selected', active);
      item.dataset.active = active ? 'true' : 'false';
      if (active) item.setAttribute('aria-current','page'); else item.removeAttribute('aria-current');
    });
    const nav = document.querySelector('.bottom-nav'); if (nav) nav.dataset.surface = target === 'world' ? 'dark' : 'light';
    try { const url = new URL(location.href); if (target === 'home') url.searchParams.delete('view'); else url.searchParams.set('view', target); history.replaceState({pedTalkApp:true,view:target},'',url.pathname+url.search+url.hash); } catch (_) {}
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, true);
}

/* v89 — unified app appearance, devotional flow, Explore daily visual system. */
let deferredAppInstallPrompt = null;
const appInstallButton = document.getElementById('appInstallButton');
const installGuide = document.getElementById('installGuide');
const installStatus = document.getElementById('installStatus');
const appIsInstalled = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
if (new URLSearchParams(window.location.search).get('install') === '1' && installGuide) installGuide.hidden = false;
if (appIsInstalled() && appInstallButton) {
 appInstallButton.hidden = true;
 if (installStatus) installStatus.textContent = 'PED-Talk is already installed on this device.';
}
window.addEventListener('beforeinstallprompt', event => {
 event.preventDefault();
 deferredAppInstallPrompt = event;
 if (appInstallButton) { appInstallButton.hidden = false; appInstallButton.textContent = 'Install'; }
 if (installStatus) installStatus.textContent = 'PED-Talk is ready to install. Tap Install to add it to your home screen.';
});
appInstallButton?.addEventListener('click', async () => {
 if (appIsInstalled()) {
  appInstallButton.hidden = true;
  if (installStatus) installStatus.textContent = 'PED-Talk is already installed on this device.';
  return;
 }
 if (!deferredAppInstallPrompt) {
  if (installStatus) installStatus.textContent = /iphone|ipad|ipod/i.test(navigator.userAgent)
   ? 'On your iPhone, tap Share, then choose Add to Home Screen.'
   : 'In Chrome, open the ⋮ menu and choose Install app or Add to Home screen. If that option is missing, make sure you are online and try again shortly.';
  if (installGuide) installGuide.hidden = false;
  return;
 }
 const promptEvent = deferredAppInstallPrompt;
 deferredAppInstallPrompt = null;
 try {
  await promptEvent.prompt();
  const choice = await promptEvent.userChoice;
  if (installStatus) installStatus.textContent = choice?.outcome === 'accepted'
   ? 'Installation accepted. Follow the phone prompt to finish adding PED-Talk.'
   : 'Installation was cancelled. You can tap Install whenever you are ready.';
 } catch (error) {
  console.warn('PED-Talk install prompt was not completed', error);
  if (installStatus) installStatus.textContent = 'Open Chrome’s ⋮ menu and choose Install app or Add to Home screen.';
 }
});
window.addEventListener('appinstalled', () => {
 deferredAppInstallPrompt = null;
 if (appInstallButton) appInstallButton.hidden = true;
 if (installGuide) installGuide.hidden = false;
 if (installStatus) installStatus.textContent = 'PED-Talk has been added to your phone.';
});
const appUpcomingList=document.getElementById('appUpcomingList');
let upcomingScheduleRows=[];
async function renderAppUpcoming(){
 const list=document.getElementById('appUpcomingList');
 if(!list)return;
 try{
  const response=await fetch('../upcoming.json?refresh='+Date.now(),{cache:'no-store'});
  if(!response.ok)throw new Error('Upcoming schedule unavailable');
  const schedule=await response.json();
  const rows=(Array.isArray(schedule.episodes)?schedule.episodes:[]).slice(0,5);
  upcomingScheduleRows=rows;
  const count=document.getElementById('upcomingCount');
  if(count)count.textContent=rows.length+' upcoming';
  list.innerHTML=rows.length?rows.map((episode,index)=>{
   const number=String(Number(episode.number)||index+1).padStart(2,'0');
   return '<article class="upcoming-row"><span class="upcoming-episode">EP '+number+'</span><span class="upcoming-row-copy"><strong class="upcoming-title">'+escapeBibleHTML(episode.title||'Upcoming conversation')+'</strong>'+(episode.subtitle?'<small class="upcoming-subtitle">'+escapeBibleHTML(episode.subtitle)+'</small>':'')+'</span><span class="upcoming-row-arrow" aria-hidden="true">↗</span></article>';
  }).join(''):'<p class="upcoming-empty">New conversations will appear here when they are announced.</p>';
  list.hidden=false;
 }catch(error){
  list.innerHTML='<p class="upcoming-empty">Upcoming conversations are temporarily unavailable. Please try again shortly.</p>';
  list.hidden=false;
  console.warn('Upcoming schedule could not be refreshed',error);
 }
}
renderAppUpcoming();
// Keep the featured artwork visible even when image decoding is delayed or the asset cannot load.
const upcomingGraphic=document.getElementById('appUpcomingGraphic');
if(upcomingGraphic){
 const markArtworkReady=()=>{upcomingGraphic.classList.add('is-loaded');upcomingGraphic.classList.remove('is-unavailable');};
 const markArtworkUnavailable=()=>{upcomingGraphic.classList.remove('is-loaded');upcomingGraphic.classList.add('is-unavailable');upcomingGraphic.setAttribute('aria-label','Upcoming episode artwork is temporarily unavailable');};
 upcomingGraphic.addEventListener('load',markArtworkReady,{once:true});
 upcomingGraphic.addEventListener('error',markArtworkUnavailable,{once:true});
 if(upcomingGraphic.complete){
  if(upcomingGraphic.naturalWidth>0)markArtworkReady();
  else markArtworkUnavailable();
 }else if(typeof upcomingGraphic.decode==='function'){
  upcomingGraphic.decode().then(markArtworkReady).catch(()=>{if(upcomingGraphic.complete&&upcomingGraphic.naturalWidth===0)markArtworkUnavailable();});
 }
}
const showcase=document.getElementById('appShowcase');
let dwoopTransitionToken=0;
let lastDwoopTrigger=null;
let activeAppView='home';
function currentAppView(){return activeAppView;}
function ensureAppHistory(){
 if(!window.history?.state?.pedTalkApp)window.history.replaceState({pedTalkApp:true,view:currentAppView()},'',window.location.href);
}
function pushOverlayHistory(overlay){
 ensureAppHistory();
 if(window.history.state?.overlay!==overlay)window.history.pushState({...window.history.state,pedTalkApp:true,overlay},'',window.location.href);
}
if(window.history&&!window.history.state?.pedTalkApp)window.history.replaceState({pedTalkApp:true,view:'home'},'',window.location.href);
function openDwoopModal(kind='upcoming'){
 const transitionToken=++dwoopTransitionToken;
 const overlay=document.getElementById('dwoopOverlay'),title=document.getElementById('dwoopTitle'),eyebrow=document.getElementById('dwoopEyebrow'),intro=document.getElementById('dwoopIntro'),content=document.getElementById('dwoopContent');
 if(!overlay||!title||!content)return;
 const activePlayer=document.getElementById('pedtalkAudioEngine');
 const detailCard=overlay.querySelector('.dwoop-card-expanded');detailCard?.classList.toggle('dwoop-light',window.getTheme?.()==='light');detailCard?.classList.toggle('dwoop-real-mode',kind==='real');
 const indicator=document.querySelector('.coming-soon-indicator');if(indicator)indicator.hidden=false;
 const artwork=document.getElementById('dwoopArtwork');if(artwork){artwork.replaceChildren();const source=kind==='upcoming'?document.querySelector('.app-showcase-upcoming .upcoming-artwork'):kind==='anagkazo'?document.querySelector('.app-showcase-anagkazo .anagkazo-artwork'):kind==='world'?document.querySelector('.app-showcase-world img'):kind==='real'?document.querySelector('.app-showcase-real img'):document.querySelector('.app-showcase-voice img');if(source){const clone=source.cloneNode(true);clone.querySelectorAll?.('[id]').forEach(node=>node.removeAttribute('id'));clone.removeAttribute?.('id');if(clone instanceof HTMLImageElement){clone.loading='eager';clone.removeAttribute('loading');clone.src=source.currentSrc||source.src;}artwork.appendChild(clone);}}
 if(kind==='upcoming'){
  eyebrow.textContent='PED-TALK · COMING UP NEXT';title.textContent='Upcoming episodes';intro.textContent='A look at the conversations being prepared for you.';
  content.innerHTML=upcomingScheduleRows.length?upcomingScheduleRows.map((ep,index)=>'<article class="dwoop-episode"><span class="dwoop-episode-number">EP '+String(Number(ep.number)||index+1).padStart(2,'0')+'</span><div><h3>'+escapeBibleHTML(ep.title||'Upcoming conversation')+'</h3>'+(ep.subtitle?'<p>'+escapeBibleHTML(ep.subtitle)+'</p>':'')+'</div><span class="dwoop-status">COMING SOON</span></article>').join(''):'<p class="dwoop-empty">The next conversations will appear here when they are announced.</p>';
 }else if(kind==='anagkazo'){
  eyebrow.textContent='THE HOUSE BEHIND THE VOICE';title.textContent='ANAGKAZO.';intro.textContent='Christian · Broadcasting · Media';content.innerHTML='<p class="dwoop-feature-copy">Stories that help the world see a brighter day. A growing media house for conversations, creativity and meaningful stories.</p>';
 }else if(kind==='real'){
   eyebrow.textContent='PED-TALK · ANAGKAZO MEDIA';title.textContent='Real conversations. Brighter days.';intro.textContent='Honest voices, meaningful stories and conversations that help us grow.';content.innerHTML='<p class="dwoop-feature-copy">PED-Talk creates room for honest conversations about faith, family, friendship, relationships and everyday life — helping people see a brighter day.</p>';
  }else if(kind==='world'){
  eyebrow.textContent='ACROSS EVERY ROOM';title.textContent='Brighter conversations for a wider world.';intro.textContent='Stories that travel beyond one room, one voice and one moment.';content.innerHTML='<p class="dwoop-feature-copy">PED-Talk carries honest conversations into more rooms, more homes and more hearts — always making space for a brighter day.</p>';
 }else{
  eyebrow.textContent='VOICE OF HEALING';title.textContent='There is power in being heard.';intro.textContent='Stories, sound and stillness for the moments that need a gentler place to land.';content.innerHTML='<p class="dwoop-feature-copy">A space for thoughtful conversations and stories that meet people with care.</p>';
 }
 const overlayWasOpen=!overlay.hidden;
 if(!overlayWasOpen){lastDwoopTrigger=document.activeElement&&document.activeElement!==document.body?document.activeElement:document.querySelector('.app-showcase-slide[aria-hidden="false"]');pushOverlayHistory('dwoop');window.PEDShowcase?.pause();const scrollY=window.scrollY||window.pageYOffset||0;document.body.style.setProperty('--dwoop-scroll-top',(-scrollY)+'px');document.body.dataset.dwoopScrollY=String(scrollY);document.body.classList.add('dwoop-locked');}
 overlay.querySelector('.dwoop-card-expanded')?.classList.remove('dwoop-page-card','episode-swipe-next','episode-swipe-prev');overlay.classList.remove('dwoop-page-mode','dwoop-reading-mode','dwoop-episode-mode');
 overlay.hidden=false;requestAnimationFrame(()=>{if(transitionToken===dwoopTransitionToken)overlay.classList.add('active');});document.getElementById('dwoopClose')?.focus({preventScroll:true});
}
function closeDwoopModal(fromHistory=false){
 const overlay=document.getElementById('dwoopOverlay');if(!overlay||overlay.hidden)return;
 if(!fromHistory&&window.history?.state?.overlay==='dwoop'){window.history.back();return;}
 const transitionToken=++dwoopTransitionToken;
 const player=document.getElementById('pedtalkAudioEngine');
 overlay.querySelector('.dwoop-card-expanded')?.classList.remove('dwoop-light','dwoop-page-card','episode-swipe-next','episode-swipe-prev');
 overlay.classList.remove('dwoop-page-mode','dwoop-reading-mode','dwoop-episode-mode');
 const indicator=document.querySelector('.coming-soon-indicator');if(indicator)indicator.hidden=false;
 overlay.classList.remove('active');
 const y=Number(document.body.dataset.dwoopScrollY)||0;
 window.setTimeout(()=>{if(transitionToken!==dwoopTransitionToken)return;overlay.hidden=true;document.body.classList.remove('dwoop-locked');document.body.style.removeProperty('--dwoop-scroll-top');delete document.body.dataset.dwoopScrollY;window.scrollTo(0,y);if(lastDwoopTrigger?.isConnected)lastDwoopTrigger.focus?.({preventScroll:true});lastDwoopTrigger=null;window.PEDShowcase?.resume();},320);
}
document.getElementById('dwoopClose')?.addEventListener('click',closeDwoopModal);
const dwoopOverlay=document.getElementById('dwoopOverlay');
dwoopOverlay?.addEventListener('click',event=>{if(event.target===dwoopOverlay)closeDwoopModal();});
let dwoopSwipeStart=null;
const dwoopCard=dwoopOverlay?.querySelector('.dwoop-card-expanded');
dwoopCard?.addEventListener('touchstart',event=>{
 const touch=event.changedTouches[0];if(!touch)return;
 const target=event.target;
 if(target.closest('button,a,summary,input,textarea,select,audio,[contenteditable="true"]')){dwoopSwipeStart=null;return;}
 dwoopSwipeStart={x:touch.clientX,y:touch.clientY,scrollTop:dwoopCard.scrollTop};
},{passive:true});
dwoopCard?.addEventListener('touchend',event=>{
 if(!dwoopSwipeStart)return;
 const start=dwoopSwipeStart;dwoopSwipeStart=null;const touch=event.changedTouches[0];if(!touch)return;
 const dx=touch.clientX-start.x,dy=touch.clientY-start.y;
 if(start.scrollTop<=2&&dwoopCard.scrollTop<=2&&dy>92&&dy>Math.abs(dx)*1.25)closeDwoopModal();
},{passive:true});
document.addEventListener('keydown',event=>{
 const overlay=document.getElementById('dwoopOverlay');
 if(overlay&&!overlay.hidden&&event.key==='Escape'){closeDwoopModal();return;}
 if(overlay&&!overlay.hidden&&event.key==='Tab'){
  const focusable=[...overlay.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(node=>!node.hidden&&node.getClientRects().length);
  if(!focusable.length){event.preventDefault();overlay.querySelector('.dwoop-card-expanded')?.focus();return;}
  const first=focusable[0],last=focusable[focusable.length-1];
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
  else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
 }
});
if(showcase){
 const track=document.getElementById('appShowcaseTrack'),slides=[...track.querySelectorAll('.app-showcase-slide')],slideCount=slides.length;
 slides.forEach(slide=>{slide.setAttribute('role','group');slide.removeAttribute('aria-haspopup');});
 let slideIndex=0,slideTimer=null,pointerStart=null,suppressClickUntil=0;
 function stopShowcaseTimer(){if(slideTimer){window.clearTimeout(slideTimer);slideTimer=null;}}
 function canAutoplay(){return !document.hidden&&!pointerStart&&!document.getElementById('homeView')?.hidden&&document.getElementById('dwoopOverlay')?.hidden!==false&&document.getElementById('hopeModal')?.hidden!==false&&document.getElementById('appSettingsModal')?.hidden!==false;}
 function scheduleShowcaseAdvance(){stopShowcaseTimer();if(!canAutoplay()||!slideCount)return;slideTimer=window.setTimeout(()=>showShowcaseSlide(slideIndex+1),8000);}
 function showShowcaseSlide(index){
  if(!slideCount)return;
  slideIndex=((index%slideCount)+slideCount)%slideCount;
  track.style.transform='translate3d(-'+(slideIndex*100)+'%,0,0)';
  slides.forEach((slide,i)=>{const active=i===slideIndex;slide.setAttribute('aria-hidden',active?'false':'true');slide.tabIndex=active?0:-1;slide.inert=!active;});
  scheduleShowcaseAdvance();
 }
 showcase.addEventListener('pointerdown',event=>{
  if(event.pointerType==='mouse'&&event.button!==0)return;
  pointerStart={id:event.pointerId,x:event.clientX,y:event.clientY};stopShowcaseTimer();
 },{passive:true});
 showcase.addEventListener('pointerup',event=>{
  if(!pointerStart||event.pointerId!==pointerStart.id)return;
  const dx=event.clientX-pointerStart.x,dy=event.clientY-pointerStart.y;pointerStart=null;
  if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.15){suppressClickUntil=Date.now()+500;showShowcaseSlide(slideIndex+(dx<0?1:-1));}
  else scheduleShowcaseAdvance();
 },{passive:true});
 showcase.addEventListener('pointercancel',()=>{pointerStart=null;scheduleShowcaseAdvance();},{passive:true});
 showcase.addEventListener('click',event=>{
  if(Date.now()<suppressClickUntil||event.target.closest('button,a,input,textarea,select,[data-view]'))return;
  const slide=event.target.closest('.app-showcase-slide');if(!slide||slides.indexOf(slide)!==slideIndex)return;
  /* Slide enlargement is intentionally disabled; swipe and autoplay remain. */
 });
 showcase.addEventListener('keydown',event=>{
  if(event.key==='ArrowRight'){event.preventDefault();showShowcaseSlide(slideIndex+1);return;}
  if(event.key==='ArrowLeft'){event.preventDefault();showShowcaseSlide(slideIndex-1);return;}
  
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopShowcaseTimer();else scheduleShowcaseAdvance();});
 window.PEDShowcase={pause:stopShowcaseTimer,resume:scheduleShowcaseAdvance,goTo:showShowcaseSlide,get activeIndex(){return slideIndex;}};
 showShowcaseSlide(0);
}
const groupRoot=document.getElementById('episodeGroups');
const archiveRoot=document.getElementById('archiveEpisodeGroups');
const homeRoot=document.getElementById('homeView');
[groupRoot,archiveRoot,homeRoot].forEach(root=>root?.addEventListener('click',event=>{
 const playCard=event.target.closest('[data-episode-play-index]');
 if(playCard){const ep=allEpisodes[Number(playCard.dataset.episodePlayIndex)];if(ep){openEpisodeModal(ep,allEpisodes.filter(item=>episodeSeason(item)===episodeSeason(ep)));const audio=document.getElementById('pedtalkAudioEngine');audio?.play().catch(()=>{});openNowPlaying();}return;}
 const card=event.target.closest('[data-episode-index]');if(!card)return;
 const ep=allEpisodes[Number(card.dataset.episodeIndex)];if(ep)openEpisodeModal(ep,allEpisodes.filter(item=>episodeSeason(item)===episodeSeason(ep)));
}));
let allEpisodes=[];let activeCategory='All';let archiveCategory='All';
homeRoot?.addEventListener('click',event=>{
 const save=event.target.closest('[data-home-save-index]');if(!save)return;
 const ep=allEpisodes[Number(save.dataset.homeSaveIndex)];if(!ep)return;
 const key='pedtalk-saved-episodes-v1',episodeKey=ep.title||ep.link||'';let saved=[];
 try{saved=JSON.parse(localStorage.getItem(key)||'[]');if(!Array.isArray(saved))saved=[];}catch(error){}
 const next=saved.includes(episodeKey)?saved.filter(item=>item!==episodeKey):[...saved,episodeKey];
 try{localStorage.setItem(key,JSON.stringify(next));}catch(error){}
 const active=next.includes(episodeKey);save.setAttribute('aria-pressed',String(active));save.textContent=active?'♥':'♡';
 save.setAttribute('aria-label',(active?'Remove saved episode ':'Save episode ')+(displayEpisodeTitle(ep)||'episode'));
 renderSavedEpisodes();window.dispatchEvent(new Event('pedtalk:saved-updated'));
});
function plainText(html=''){const node=document.createElement('div');node.innerHTML=html;return(node.textContent||'').replace(/\s+/g,' ').trim()}
function categoryFor(ep){const text=(ep.title+' '+plainText(ep.description)).toLowerCase();if(/relationship|marriage|dating|couple|family|partner/.test(text))return'Relationships';if(/friend|friendship|companionship|together/.test(text))return'Friendship';if(/love|loving|beloved|compassion/.test(text))return'Love';return'Leadership'}
function episodeSeason(ep){const match=(ep.title||'').match(/S(\d+)E\d+/i);return match?parseInt(match[1],10):1}
function episodeNumber(ep){const match=(ep.title||'').match(/S\d+E(\d+)/i);return match?parseInt(match[1],10):null}
function displayEpisodeTitle(ep){const title=(ep.title||'').trim();if(/^S\d+E\d+/i.test(title)){const n=episodeNumber(ep);const known={3:'Character Becomes Destiny',4:'Mistakes Are Inevitable',5:'Discussion: Lilian & Dave',6:'Bigger Together'};return known[n]||'PED-Talk Conversation'}return title}
function sortedEpisodes(list){return [...list].sort((a,b)=>episodeSeason(b)-episodeSeason(a)||(episodeNumber(b)||0)-(episodeNumber(a)||0)||String(b.published||'').localeCompare(String(a.published||'')))}
function renderEpisodeGroups(root,list,emptyMessage){
 if(!root)return;
 if(!list.length){root.innerHTML='<p class="empty">'+emptyMessage+'</p>';return}
 const groups=new Map();
 sortedEpisodes(list).forEach(ep=>{const season=episodeSeason(ep);if(!groups.has(season))groups.set(season,[]);groups.get(season).push(ep)});
 root.innerHTML=[...groups.entries()].sort((a,b)=>b[0]-a[0]).map(([season,eps])=>{
  const seasonLabel='SEASON '+String(season).padStart(2,'0');
  return '<section class="season"><div class="season-heading"><div><p class="eyebrow">'+seasonLabel+'</p><h3 class="season-title">Season '+season+'</h3></div><span class="season-count">'+eps.length+' '+(eps.length===1?'episode':'episodes')+'</span></div><div class="episode-grid">'+eps.map(ep=>{
   const index=allEpisodes.indexOf(ep),number=episodeNumber(ep),title=displayEpisodeTitle(ep);
   const meta=(number?'EPISODE '+String(number).padStart(2,'0')+' · ':'')+categoryFor(ep).toUpperCase();
   const date=ep.published?new Date(ep.published).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}):'PED-Talk';
   const duration=ep.duration?(' · '+String(ep.duration)) : '';
   const rowMeta='SEASON '+String(episodeSeason(ep)).padStart(2,'0')+' · '+date+duration;
   const playControl=root===archiveRoot?'<button type="button" class="episode-card-play" data-episode-play-index="'+index+'" aria-label="Play '+escapeBibleHTML(title)+'"><span aria-hidden="true">▶</span></button>':'';
   return '<div class=\"episode-card-shell\">'+'<button type="button" class="episode episode-open-card" data-episode-index="'+index+'" aria-label="Open '+escapeBibleHTML(title)+' episode details"><span class="episode-art"><img loading="lazy" src="'+escapeBibleHTML(episodeArtworkUrl(ep.image))+'" alt=""></span><span class="episode-info"><strong class="episode-card-title">'+escapeBibleHTML(title)+'</strong><span class="tag">'+rowMeta+'</span></span></button>'+playControl+'</div>';
  }).join('')+'</div></section>'
 }).join('');
}
let activeEpisodeSequence=[],activeEpisodeIndex=0,miniPlayerDismissed=false,miniPlayerTouchStartY=null;
const persistentAudio=document.getElementById('pedtalkAudioEngine'),miniPlayer=document.getElementById('miniPlayer');
if(miniPlayer)miniPlayer.style.touchAction='none';
const PLAYBACK_POSITION_KEY='pedtalk-playback-position-v1';
function activePlaybackIdentity(){const ep=window.pedTalkActiveEpisode||{};return ep.audio||ep.title||'';}
function persistPlaybackPosition(){
 if(!persistentAudio||!persistentAudio.src||!activePlaybackIdentity()||!Number.isFinite(persistentAudio.currentTime))return;
 try{localStorage.setItem(PLAYBACK_POSITION_KEY,JSON.stringify({identity:activePlaybackIdentity(),time:persistentAudio.currentTime}));}catch(error){}
}
persistentAudio?.addEventListener('timeupdate',persistPlaybackPosition);
persistentAudio?.addEventListener('pause',persistPlaybackPosition);
persistentAudio?.addEventListener('seeked',persistPlaybackPosition);
function syncMiniPlayer(){
 if(!persistentAudio||!miniPlayer||!persistentAudio.src)return;
 if(miniPlayerDismissed){miniPlayer.hidden=true;return;}
 miniPlayer.hidden=false;
 const ep=window.pedTalkActiveEpisode||{},art=document.getElementById('miniPlayerArtwork'),name=document.getElementById('miniPlayerTitle'),state=document.getElementById('miniPlayerState'),progress=document.getElementById('miniPlayerProgress'),toggle=document.getElementById('miniPlayerToggle'),icon=document.getElementById('miniPlayerToggleIcon');
 if(art&&art.src!==episodeArtworkUrl(ep.image))art.src=episodeArtworkUrl(ep.image);
 if(name)name.textContent=displayEpisodeTitle(ep);
 if(state)state.textContent=persistentAudio.paused?'Ready to listen':'Now playing';
 if(progress)progress.style.width=(persistentAudio.duration?persistentAudio.currentTime/persistentAudio.duration*100:0)+'%';
 if(toggle)toggle.setAttribute('aria-label',persistentAudio.paused?'Play episode':'Pause episode');
 if(icon)icon.textContent=persistentAudio.paused?'▶':'Ⅱ';
}
persistentAudio?.addEventListener('play',syncMiniPlayer);persistentAudio?.addEventListener('pause',syncMiniPlayer);persistentAudio?.addEventListener('timeupdate',syncMiniPlayer);persistentAudio?.addEventListener('loadedmetadata',syncMiniPlayer);persistentAudio?.addEventListener('seeked',syncMiniPlayer);
document.getElementById('miniPlayerToggle')?.addEventListener('click',()=>{if(!persistentAudio)return;if(persistentAudio.paused)persistentAudio.play().catch(()=>{});else persistentAudio.pause();});
document.getElementById('miniPlayerOpen')?.addEventListener('click',()=>{const thumb=document.getElementById('miniPlayerArtwork');openNowPlaying(thumb?.getBoundingClientRect());});

const nowPlaying=document.getElementById('nowPlaying');
let nowPlayingSeekActive=false,nowPlayingReturnFocus=null;
function formatPlaybackTime(value){if(!Number.isFinite(value)||value<0)return '0:00';const mins=Math.floor(value/60),secs=Math.floor(value%60);return mins+':'+String(secs).padStart(2,'0');}
function syncNowPlaying(){
 if(!nowPlaying||!persistentAudio)return;
 const ep=window.pedTalkActiveEpisode||{},art=document.getElementById('nowPlayingArtwork');
 if(art&&ep.image){const next=episodeArtworkUrl(ep.image);if(art.src!==next)art.src=next;}
 const title=document.getElementById('nowPlayingTitle');if(title)title.textContent=displayEpisodeTitle(ep)||'PED-Talk episode';
 const season=document.getElementById('nowPlayingSeason');if(season)season.textContent='PED-TALK · SEASON '+String(episodeSeason(ep)||1).padStart(2,'0');
 const subtitle=document.getElementById('nowPlayingSubtitle');if(subtitle)subtitle.textContent='PED-TALK PODCAST';
 const backdrop=document.getElementById('nowPlayingBackdrop');if(backdrop&&ep.image)backdrop.style.backgroundImage='url("'+episodeArtworkUrl(ep.image).replace(/"/g,'%22')+'")';
 const duration=persistentAudio.duration||0,current=persistentAudio.currentTime||0;
 const seek=document.getElementById('nowPlayingSeek');if(seek&&!nowPlayingSeekActive)seek.value=duration?String(Math.round(current/duration*1000)):'0';
 const elapsed=document.getElementById('nowPlayingElapsed');if(elapsed)elapsed.textContent=formatPlaybackTime(current);
 const total=document.getElementById('nowPlayingDuration');if(total)total.textContent=formatPlaybackTime(duration);
 const toggle=document.getElementById('nowPlayingToggle'),icon=document.getElementById('nowPlayingToggleIcon');
 if(toggle){toggle.dataset.state=persistentAudio.paused?'paused':'playing';toggle.setAttribute('aria-label',persistentAudio.paused?'Play episode':'Pause episode');toggle.setAttribute('aria-pressed',String(!persistentAudio.paused));}if(icon&&!icon.dataset.ready){icon.innerHTML='<svg class="player-state-icon player-state-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6L19 12z" fill="currentColor"/></svg><svg class="player-state-icon player-state-pause" viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="5" width="4.1" height="14" rx="1.15" fill="currentColor"/><rect x="13.4" y="5" width="4.1" height="14" rx="1.15" fill="currentColor"/></svg>';icon.dataset.ready='true';}
 const speed=document.getElementById('nowPlayingSpeed');if(speed)speed.textContent=(persistentAudio.playbackRate||1)+'×';
 const sequence=window.pedTalkActiveEpisodeSequence||activeEpisodeSequence||[];
 const episodeIndex=Number.isInteger(window.pedTalkActiveEpisodeIndex)?window.pedTalkActiveEpisodeIndex:activeEpisodeIndex;
 const previousEpisode=document.getElementById('nowPlayingPreviousEpisode'),nextEpisode=document.getElementById('nowPlayingNextEpisode');
 if(previousEpisode)previousEpisode.disabled=episodeIndex<=0;
 if(nextEpisode)nextEpisode.disabled=!sequence.length||episodeIndex>=sequence.length-1;
}
function openNowPlaying(fromRect){
 if(!nowPlaying||!persistentAudio?.src)return;
 nowPlayingReturnFocus=document.activeElement;nowPlaying.hidden=false;nowPlaying.removeAttribute('aria-hidden');document.body.classList.add('now-playing-open');syncNowPlaying();
 const wrap=nowPlaying.querySelector('.now-playing-art-wrap');
 if(fromRect&&wrap&&fromRect.width>0&&fromRect.height>0&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
  const to=wrap.getBoundingClientRect(),sx=fromRect.width/to.width,sy=fromRect.height/to.height;
  wrap.style.transformOrigin='top left';wrap.style.transition='none';wrap.style.transform=`translate(${fromRect.left-to.left}px,${fromRect.top-to.top}px) scale(${sx},${sy})`;
  void wrap.offsetWidth;requestAnimationFrame(()=>{wrap.style.transition='transform .55s cubic-bezier(.2,.8,.2,1)';wrap.style.transform='none';});
  wrap.addEventListener('transitionend',()=>{wrap.style.transition='';wrap.style.transformOrigin='';},{once:true});
 }
 document.getElementById('nowPlayingClose')?.focus({preventScroll:true});
}
function closeNowPlaying(){if(!nowPlaying||nowPlaying.hidden)return;closePlayerSheets();const episodeOverlay=document.getElementById('dwoopOverlay');miniPlayerDismissed=true;if(miniPlayer){miniPlayer.hidden=true;miniPlayer.setAttribute('aria-hidden','true');miniPlayer.style.setProperty('display','none','important');miniPlayer.style.setProperty('visibility','hidden','important');}nowPlaying.style.setProperty('transition','none','important');nowPlaying.hidden=true;nowPlaying.setAttribute('aria-hidden','true');nowPlaying.setAttribute('inert','');document.body.classList.remove('now-playing-open');document.getElementById('homeView')?.removeAttribute('data-home-skeleton');if(episodeOverlay&&!episodeOverlay.hidden){++dwoopTransitionToken;episodeOverlay.style.transition='none';episodeOverlay.style.animation='none';episodeOverlay.classList.remove('active','dwoop-page-mode','dwoop-reading-mode','dwoop-episode-mode');episodeOverlay.hidden=true;document.body.classList.remove('dwoop-locked');document.body.style.removeProperty('--dwoop-scroll-top');delete document.body.dataset.dwoopScrollY;window.history.replaceState({...window.history.state,overlay:null},'');lastDwoopTrigger=null;}nowPlayingReturnFocus=null;}
function stepNowPlayingEpisode(direction){
 const sequence=window.pedTalkActiveEpisodeSequence||activeEpisodeSequence||[];
 const currentIndex=Number.isInteger(window.pedTalkActiveEpisodeIndex)?window.pedTalkActiveEpisodeIndex:activeEpisodeIndex;
 const target=sequence[currentIndex+direction];if(!target||!persistentAudio)return;
 persistPlaybackPosition();
 const source=typeof target.audio==='string'&&/^https:\/\//i.test(target.audio)?target.audio:'';
 if(!source)return;
 activeEpisodeSequence=sequence;activeEpisodeIndex=currentIndex+direction;
 window.pedTalkActiveEpisode=target;window.pedTalkActiveEpisodeSequence=sequence;window.pedTalkActiveEpisodeIndex=activeEpisodeIndex;
 miniPlayerDismissed=true;if(miniPlayer)miniPlayer.hidden=true;
 persistentAudio.pause();
 persistentAudio.src=new URL('/api/audio?src='+encodeURIComponent(source),window.location.origin).href;
 persistentAudio.load();
 const playRequest=persistentAudio.play();if(playRequest&&typeof playRequest.catch==='function')playRequest.catch(()=>{});
 const restore=()=>{
  persistentAudio.removeEventListener('loadedmetadata',restore);
  try{const saved=JSON.parse(localStorage.getItem(PLAYBACK_POSITION_KEY)||'null');if(saved&&saved.identity===activePlaybackIdentity()&&Number.isFinite(Number(saved.time))&&Number(saved.time)>0&&Number(saved.time)<persistentAudio.duration)persistentAudio.currentTime=Number(saved.time);}catch(error){}
  syncNowPlaying();
 };
 persistentAudio.addEventListener('loadedmetadata',restore);
 syncNowPlaying();
}
function moveNowPlaying(direction){const target=activeEpisodeSequence[activeEpisodeIndex+direction];if(!target)return;openEpisodeModal(target,activeEpisodeSequence,direction);if(persistentAudio?.src)persistentAudio.play().catch(()=>{});syncNowPlaying();}
['play','pause','timeupdate','loadedmetadata','durationchange','seeked','ended'].forEach(eventName=>persistentAudio?.addEventListener(eventName,syncNowPlaying));
document.getElementById('nowPlayingClose')?.addEventListener('click',closeNowPlaying);
document.getElementById('nowPlayingPreviousEpisode')?.addEventListener('click',()=>stepNowPlayingEpisode(-1));
document.getElementById('nowPlayingNextEpisode')?.addEventListener('click',()=>stepNowPlayingEpisode(1));
document.getElementById('nowPlayingToggle')?.addEventListener('click',event=>{const button=event.currentTarget;button.classList.remove('player-tap');void button.offsetWidth;button.classList.add('player-tap');if(!persistentAudio)return;if(persistentAudio.paused)persistentAudio.play().catch(()=>{});else persistentAudio.pause();syncNowPlaying();});
document.getElementById('nowPlayingPrevious')?.addEventListener('click',()=>{if(persistentAudio)persistentAudio.currentTime=Math.max(0,persistentAudio.currentTime-15);persistPlaybackPosition();syncMiniPlayer();syncNowPlaying();});
document.getElementById('nowPlayingNext')?.addEventListener('click',()=>{if(persistentAudio&&Number.isFinite(persistentAudio.duration))persistentAudio.currentTime=Math.min(persistentAudio.duration,persistentAudio.currentTime+30);persistPlaybackPosition();syncMiniPlayer();syncNowPlaying();});
const nowPlayingSeek=document.getElementById('nowPlayingSeek');
nowPlayingSeek?.addEventListener('input',()=>{nowPlayingSeekActive=true;const duration=persistentAudio?.duration||0;const value=Number(nowPlayingSeek.value)/1000;const elapsed=document.getElementById('nowPlayingElapsed');if(elapsed)elapsed.textContent=formatPlaybackTime(duration*value);});
nowPlayingSeek?.addEventListener('change',()=>{const duration=persistentAudio?.duration||0;if(duration)persistentAudio.currentTime=duration*Number(nowPlayingSeek.value)/1000;nowPlayingSeekActive=false;persistPlaybackPosition();syncMiniPlayer();syncNowPlaying();});
let nowPlayingSleepTimeout=null;
const sleepSheet=document.getElementById('nowPlayingSleepSheet'),queueSheet=document.getElementById('nowPlayingQueueSheet'),deviceSheet=document.getElementById('nowPlayingDeviceSheet');
function closePlayerSheets(){[sleepSheet,queueSheet,deviceSheet].forEach(sheet=>{if(sheet)sheet.hidden=true;});}
document.getElementById('nowPlayingSpeed')?.addEventListener('click',()=>{if(!persistentAudio)return;const speeds=[1,1.25,1.5,2,0.75];const current=persistentAudio.playbackRate||1;const next=speeds[(speeds.indexOf(current)+1+speeds.length)%speeds.length];persistentAudio.playbackRate=next;syncNowPlaying();});
document.getElementById('nowPlayingSleep')?.addEventListener('click',()=>{closePlayerSheets();if(sleepSheet)sleepSheet.hidden=false;});
document.querySelectorAll('[data-sleep-minutes]').forEach(button=>button.addEventListener('click',()=>{if(nowPlayingSleepTimeout)clearTimeout(nowPlayingSleepTimeout);nowPlayingSleepTimeout=null;const minutes=Number(button.dataset.sleepMinutes);if(minutes>0){nowPlayingSleepTimeout=setTimeout(()=>{persistentAudio?.pause();nowPlayingSleepTimeout=null;},minutes*60000);}const sleepButton=document.getElementById('nowPlayingSleep');if(sleepButton)sleepButton.setAttribute('aria-label',minutes?'Sleep timer set for '+minutes+' minutes':'Sleep timer set for end of episode');closePlayerSheets();}));
document.getElementById('nowPlayingQueue')?.addEventListener('click',()=>{closePlayerSheets();const list=document.getElementById('nowPlayingQueueList');if(list){list.replaceChildren();const sequence=activeEpisodeSequence.length?activeEpisodeSequence:(window.pedTalkActiveEpisode?[window.pedTalkActiveEpisode]:[]);sequence.forEach((ep,index)=>{const item=document.createElement('button');item.type='button';item.className='spotify-queue-item';item.dataset.queueIndex=String(index);const art=document.createElement('img');art.src=episodeArtworkUrl(ep.image);art.alt='';const copy=document.createElement('span');const title=document.createElement('strong');title.textContent=displayEpisodeTitle(ep);const show=document.createElement('small');show.textContent=index===activeEpisodeIndex?'Now playing':'PED-TALK PODCAST';copy.append(title,show);item.append(art,copy);item.addEventListener('click',()=>{openEpisodeModal(ep,sequence);persistentAudio?.play().catch(()=>{});syncNowPlaying();closePlayerSheets();});list.append(item);});}if(queueSheet)queueSheet.hidden=false;});
document.getElementById('nowPlayingDevice')?.addEventListener('click',()=>{closePlayerSheets();if(deviceSheet)deviceSheet.hidden=false;});
document.querySelectorAll('[data-sheet-close]').forEach(button=>button.addEventListener('click',closePlayerSheets));

document.getElementById('nowPlayingDetails')?.addEventListener('click',()=>{closeNowPlaying();const ep=window.pedTalkActiveEpisode;if(ep)openEpisodeModal(ep,activeEpisodeSequence);});
document.addEventListener('keydown',event=>{if(!nowPlaying||nowPlaying.hidden)return;if(event.key==='Escape'){event.preventDefault();closeNowPlaying();}else if(event.key===' '&&!['INPUT','TEXTAREA','BUTTON'].includes(document.activeElement?.tagName)){event.preventDefault();document.getElementById('nowPlayingToggle')?.click();}});

miniPlayer?.addEventListener('touchstart',event=>{miniPlayerTouchStartY=event.changedTouches?.[0]?.clientY??null;},{passive:true});
miniPlayer?.addEventListener('touchend',event=>{if(miniPlayerTouchStartY===null)return;const endY=event.changedTouches?.[0]?.clientY??miniPlayerTouchStartY,delta=endY-miniPlayerTouchStartY;miniPlayerTouchStartY=null;if(Math.abs(delta)<55)return;event.preventDefault();if(delta>0){miniPlayerDismissed=true;miniPlayer.hidden=true;}else{const ep=window.pedTalkActiveEpisode;if(ep)openEpisodeModal(ep,window.pedTalkActiveEpisodeSequence||[ep]);}},{passive:false});
miniPlayer?.addEventListener('touchcancel',()=>{miniPlayerTouchStartY=null;},{passive:true});

/* Artwork-led episode palette. Canvas sampling is best-effort; remote images without CORS safely use the neutral studio palette. */
function applyEpisodeArtworkTheme(imageUrl, token){
 const overlay=document.getElementById('dwoopOverlay'),card=overlay?.querySelector('.dwoop-card-expanded');
 if(!card)return;
 const fallback={r:18,g:35,b:56};
 const apply=(rgb)=>{
  if(!card.isConnected||card.dataset.paletteToken!==token)return;
  let [r,g,b]=rgb.map(value=>Math.max(0,Math.min(255,Math.round(value))));
  // Keep the artwork's saturation and brightness, but move green hues into Anagkazo blue.
  const max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min;
  let hue=0;if(delta){if(max===r)hue=60*(((g-b)/delta)%6);else if(max===g)hue=60*((b-r)/delta+2);else hue=60*((r-g)/delta+4);}if(hue<0)hue+=360;
  if(hue>=78&&hue<=168&&delta>18){const light=(max+min)/510,sat=delta/(255-(Math.abs(2*light-1)*255)),c=(1-Math.abs(2*light-1))*sat,x=c*(1-Math.abs((214/60)%2-1)),m=light-c/2;let q=[0,0,0];if(214<60)q=[c,x,0];else if(214<120)q=[x,c,0];else if(214<180)q=[0,c,x];else if(214<240)q=[0,x,c];else if(214<300)q=[x,0,c];else q=[c,0,x];[r,g,b]=q.map(v=>Math.round((v+m)*255));}
  const root=document.documentElement;
  root.style.setProperty('--episode-rgb',r+','+g+','+b);
  root.style.setProperty('--episode-color','rgb('+r+' '+g+' '+b+')');
  root.style.setProperty('--episode-color-soft','rgba('+r+','+g+','+b+',.34)');
  root.style.setProperty('--episode-color-deep','rgb('+Math.round(r*.24)+' '+Math.round(g*.24)+' '+Math.round(b*.24)+')');
  root.style.setProperty('--episode-accent','rgb('+r+' '+g+' '+b+')');
  root.style.setProperty('--episode-glow','rgba('+r+','+g+','+b+',.24)');
  root.style.setProperty('--episode-surface','rgb('+Math.round(r*.10)+' '+Math.round(g*.10)+' '+Math.round(b*.10)+')');
  card.style.setProperty('--episode-rgb',r+','+g+','+b);
  card.style.setProperty('--episode-color','rgb('+r+' '+g+' '+b+')');
  card.style.setProperty('--episode-color-soft','rgba('+r+','+g+','+b+',.34)');
  card.style.setProperty('--episode-color-deep','rgb('+Math.round(r*.24)+' '+Math.round(g*.24)+' '+Math.round(b*.24)+')');
 };
 card.dataset.paletteToken=token;apply([fallback.r,fallback.g,fallback.b]);
 if(!imageUrl)return;
 const image=new Image();image.decoding='async';
 image.onload=()=>{
  try{
   const canvas=document.createElement('canvas'),size=36;canvas.width=size;canvas.height=size;
   const context=canvas.getContext('2d',{willReadFrequently:true});if(!context)return;
   context.drawImage(image,0,0,size,size);const pixels=context.getImageData(0,0,size,size).data;
   let r=0,g=0,b=0,count=0;
   for(let i=0;i<pixels.length;i+=16){const alpha=pixels[i+3]/255;if(alpha<.6)continue;const brightness=(pixels[i]+pixels[i+1]+pixels[i+2])/3;if(brightness<22||brightness>238)continue;r+=pixels[i];g+=pixels[i+1];b+=pixels[i+2];count++;}
   if(count){r/=count;g/=count;b/=count;const max=Math.max(r,g,b),min=Math.min(r,g,b);if(max-min<18){r=Math.min(255,r+12);g=Math.min(255,g+18);b=Math.min(255,b+14);}apply([r,g,b]);}
  }catch(error){/* Cross-origin artwork may disallow canvas sampling. Keep the neutral palette. */}
 };
 image.onerror=()=>apply([fallback.r,fallback.g,fallback.b]);image.src=imageUrl;
}
function openEpisodeModal(ep,seasonEpisodes,slideDirection=0){
 miniPlayerDismissed=false;
 const transitionToken=++dwoopTransitionToken;
 const overlay=document.getElementById('dwoopOverlay'),card=overlay?.querySelector('.dwoop-card-expanded');
 if(!overlay||!card||!ep)return;
 const overlayWasOpen=!overlay.hidden;
 if(!overlayWasOpen){lastDwoopTrigger=document.activeElement&&document.activeElement!==document.body?document.activeElement:null;pushOverlayHistory('dwoop');window.PEDShowcase?.pause();}
 const wasOpen=overlayWasOpen&&overlay.classList.contains('dwoop-episode-mode');
 const previousIndex=activeEpisodeIndex;
 activeEpisodeSequence=sortedEpisodes(seasonEpisodes&&seasonEpisodes.length?seasonEpisodes:[ep]);
 activeEpisodeIndex=Math.max(0,activeEpisodeSequence.findIndex(item=>item===ep));
 const direction=slideDirection||(wasOpen&&activeEpisodeIndex!==previousIndex?(activeEpisodeIndex>previousIndex?1:-1):0);
 const title=displayEpisodeTitle(ep),number=episodeNumber(ep),image=episodeArtworkUrl(ep.image);
 const audio=typeof ep.audio==='string'&&/^https:\/\//i.test(ep.audio)?ep.audio:'';
 const link=typeof ep.link==='string'&&/^https:\/\//i.test(ep.link)?ep.link:'';
 const persistentAudio=document.getElementById('pedtalkAudioEngine');if(persistentAudio&&audio){
  const resolvedAudio=new URL('/api/audio?src='+encodeURIComponent(audio),window.location.origin).href;
  window.pedTalkActiveEpisode=ep;window.pedTalkActiveEpisodeSequence=activeEpisodeSequence;window.pedTalkActiveEpisodeIndex=activeEpisodeIndex;
  if(persistentAudio.src!==resolvedAudio){
   persistentAudio.pause();persistentAudio.src=resolvedAudio;
   persistentAudio.addEventListener('loadedmetadata',()=>{
    try{const saved=JSON.parse(localStorage.getItem(PLAYBACK_POSITION_KEY)||'null');if(saved&&saved.identity===activePlaybackIdentity()&&Number.isFinite(Number(saved.time))&&Number(saved.time)>0&&Number(saved.time)<persistentAudio.duration)persistentAudio.currentTime=Number(saved.time);}catch(error){}
    syncMiniPlayer();
   },{once:true});
   persistentAudio.load();
  }
  syncMiniPlayer();
 }
 card.classList.add('dwoop-light');card.classList.remove('dwoop-page-card');overlay.classList.remove('dwoop-page-mode','dwoop-reading-mode');overlay.classList.add('dwoop-episode-mode');
 document.getElementById('dwoopEyebrow').textContent='PED-TALK · SEASON '+episodeSeason(ep);
 document.getElementById('dwoopTitle').textContent=title;
 document.getElementById('dwoopIntro').textContent=(number?'EPISODE '+String(number).padStart(2,'0')+' · ':'')+categoryFor(ep);
 const artwork=document.getElementById('dwoopArtwork');
 if(artwork)artwork.innerHTML='<img class="episode-feature-art" src="'+escapeBibleHTML(image)+'" alt="'+escapeBibleHTML(title)+' artwork">';
 applyEpisodeArtworkTheme(image, String(transitionToken));
 const description=plainText(ep.description),others=activeEpisodeSequence.filter(item=>item!==ep);
 const content=document.getElementById('dwoopContent');
 const waveform='<div class="episode-live-waveform" aria-hidden="true">'+Array.from({length:36},(_,i)=>'<i style="--wave-index:'+i+'"></i>').join('')+'</div>';
 const player=audio?'<div class="episode-player-window" data-episode-swipe-area><div class="episode-player-controls"><button type="button" class="episode-play-button" data-episode-play aria-label="Play episode"><span class="episode-play-symbol" aria-hidden="true">▶</span></button><div class="episode-player-meta"><div class="episode-player-track" data-player-seek role="slider" tabindex="0" aria-label="Seek through episode" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span></span></div><div class="episode-player-times"><span data-player-current>0:00</span><span data-player-duration>--:--</span></div></div></div>'+waveform+'<div class="episode-transport-controls"><button type="button" data-skip-back aria-label="Skip back 15 seconds">↶<small>15</small></button><button type="button" data-play-main aria-label="Play episode" class="episode-main-play"><span class="episode-play-symbol" aria-hidden="true">▶</span></button><button type="button" data-skip-forward aria-label="Skip forward 30 seconds">↷<small>30</small></button></div><div class="episode-secondary-controls"><button type="button" data-playback-speed>1×</button><button type="button" data-episode-favorite aria-pressed="false">♡ Save</button><button type="button" data-episode-share>↗ Share</button></div><p class="episode-player-hint">Swipe left or right to change episodes</p></div>':'<p class="episode-audio-unavailable">Audio will be available here when it is published.</p>'
 content.innerHTML='<div class="episode-feature-panel">'+player+(description?'<p class="episode-feature-description">'+escapeBibleHTML(description)+'</p>':'<p class="episode-feature-description">A PED-Talk conversation. Press play when you are ready to listen.</p>')+(link?'<a class="episode-detail-link" href="'+escapeBibleHTML(link)+'" target="_blank" rel="noopener">More episode details ↗</a>':'')+'</div>'+(others.length?'<div class="episode-more-heading"><span>CONTINUE EXPLORING</span><strong>More from Season '+episodeSeason(ep)+'</strong></div><div class="episode-more-tiles">'+others.map(item=>'<button type="button" class="episode-more-tile" data-episode-index="'+allEpisodes.indexOf(item)+'"><img src="'+escapeBibleHTML(episodeArtworkUrl(item.image))+'" alt=""><span><small>EPISODE '+String(episodeNumber(item)||'—').padStart(2,'0')+'</small><strong>'+escapeBibleHTML(displayEpisodeTitle(item))+'</strong></span><b aria-hidden="true">›</b></button>').join('')+'</div>':'');
 const audioEl=document.getElementById('pedtalkAudioEngine'),playButton=content.querySelector('[data-episode-play]'),mainPlayButton=content.querySelector('[data-play-main]');
 if(audioEl&&playButton){
  const symbol=playButton.querySelector('.episode-play-symbol'),current=content.querySelector('[data-player-current]'),duration=content.querySelector('[data-player-duration]'),track=content.querySelector('.episode-player-track span'),seek=content.querySelector('[data-player-seek]');
  const clock=value=>{if(!Number.isFinite(value))return'--:--';const m=Math.floor(value/60),s=Math.floor(value%60);return m+':'+String(s).padStart(2,'0');};
  const paint=()=>{const ratio=audioEl.duration?audioEl.currentTime/audioEl.duration:0;current.textContent=clock(audioEl.currentTime);track.style.width=(ratio*100)+'%';seek?.setAttribute('aria-valuenow',String(Math.round(ratio*100)));};
  const togglePlayback=()=>{if(audioEl.paused){const result=audioEl.play();if(result?.catch)result.catch(()=>{playButton.setAttribute('aria-label','Playback unavailable — try again');});}else audioEl.pause();};
  playButton.addEventListener('click',togglePlayback);mainPlayButton?.addEventListener('click',togglePlayback);
  const back=content.querySelector('[data-skip-back]'),forward=content.querySelector('[data-skip-forward]'),speed=content.querySelector('[data-playback-speed]'),favorite=content.querySelector('[data-episode-favorite]'),share=content.querySelector('[data-episode-share]');
  back?.addEventListener('click',()=>{audioEl.currentTime=Math.max(0,audioEl.currentTime-15);paint();});forward?.addEventListener('click',()=>{audioEl.currentTime=Math.min(audioEl.duration||Infinity,audioEl.currentTime+30);paint();});
  const rates=[1,1.25,1.5,2];let rateIndex=Math.max(0,rates.indexOf(audioEl.playbackRate||1));if(speed){speed.textContent=String(rates[rateIndex])+'×';speed.addEventListener('click',()=>{rateIndex=(rateIndex+1)%rates.length;audioEl.playbackRate=rates[rateIndex];speed.textContent=String(rates[rateIndex])+'×';});}
  const savedKey='pedtalk-saved-episodes-v1';const readSaved=()=>{try{return JSON.parse(localStorage.getItem(savedKey)||'[]')}catch(e){return[]}};const episodeKey=ep.title||link||title;const paintFavorite=()=>{const saved=readSaved().includes(episodeKey);if(favorite){favorite.setAttribute('aria-pressed',String(saved));favorite.textContent=saved?'♥ Saved':'♡ Save';}};paintFavorite();favorite?.addEventListener('click',()=>{const saved=readSaved(),next=saved.includes(episodeKey)?saved.filter(item=>item!==episodeKey):[...saved,episodeKey];try{localStorage.setItem(savedKey,JSON.stringify(next));}catch(e){}paintFavorite();if(currentAppView()==='saved')renderSavedEpisodes();});
  share?.addEventListener('click',async()=>{const shareData={title, text:'Listen to '+title+' on PED-Talk',url:link||window.location.href};try{if(navigator.share)await navigator.share(shareData);else if(navigator.clipboard)await navigator.clipboard.writeText(shareData.url);share.textContent='✓ Shared';}catch(e){}});
  const updatePlayState=()=>{const playing=!audioEl.paused;playButton.setAttribute('aria-label',playing?'Pause episode':'Play episode');symbol.textContent=playing?'Ⅱ':'▶';content.querySelector('.episode-live-waveform')?.classList.toggle('is-playing',playing);if(mainPlayButton){mainPlayButton.setAttribute('aria-label',playing?'Pause episode':'Play episode');mainPlayButton.querySelector('.episode-play-symbol').textContent=playing?'Ⅱ':'▶';}};
  audioEl.onplay=updatePlayState;audioEl.onpause=updatePlayState;audioEl.onloadedmetadata=()=>{duration.textContent=clock(audioEl.duration);paint();};audioEl.ontimeupdate=paint;audioEl.onended=()=>{playButton.setAttribute('aria-label','Play episode again');symbol.textContent='↻';};
  updatePlayState();if(audioEl.readyState>=1){duration.textContent=clock(audioEl.duration);paint();}
  const seekTo=clientX=>{if(!audioEl.duration||!seek)return;const rect=seek.getBoundingClientRect();audioEl.currentTime=Math.max(0,Math.min(1,(clientX-rect.left)/rect.width))*audioEl.duration;paint();};
  seek?.addEventListener('click',event=>seekTo(event.clientX));
  seek?.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const step=audioEl.duration?audioEl.duration*.02:5;if(event.key==='Home')audioEl.currentTime=0;else if(event.key==='End'&&Number.isFinite(audioEl.duration))audioEl.currentTime=audioEl.duration;else audioEl.currentTime=Math.max(0,Math.min(audioEl.duration||Infinity,audioEl.currentTime+(event.key==='ArrowRight'?step:-step)));paint();});
  let swipeStart=null;const swipeArea=content.querySelector('[data-episode-swipe-area]');
  swipeArea?.addEventListener('pointerdown',event=>{if(event.pointerType==='mouse'&&event.button!==0)return;swipeStart={x:event.clientX,y:event.clientY};},{passive:true});
  swipeArea?.addEventListener('pointerup',event=>{if(!swipeStart)return;const dx=event.clientX-swipeStart.x,dy=event.clientY-swipeStart.y;swipeStart=null;if(Math.abs(dx)<65||Math.abs(dx)<Math.abs(dy)*1.2)return;const next=activeEpisodeIndex+(dx<0?1:-1);if(next>=0&&next<activeEpisodeSequence.length)openEpisodeModal(activeEpisodeSequence[next],activeEpisodeSequence,dx<0?1:-1);},{passive:true});
  swipeArea?.addEventListener('pointercancel',()=>{swipeStart=null;},{passive:true});
 }
 const indicator=document.querySelector('.coming-soon-indicator');if(indicator)indicator.hidden=true;
 if(!overlayWasOpen){const y=window.scrollY||window.pageYOffset||0;document.body.style.setProperty('--dwoop-scroll-top',(-y)+'px');document.body.dataset.dwoopScrollY=String(y);document.body.classList.add('dwoop-locked');}
 overlay.hidden=false;
 overlay.classList.remove('dwoop-reading-mode');
 card.scrollTop=0;
 if(wasOpen){card.classList.remove('episode-swipe-next','episode-swipe-prev');void card.offsetWidth;card.classList.add(direction<0?'episode-swipe-prev':'episode-swipe-next');}
 requestAnimationFrame(()=>{if(transitionToken===dwoopTransitionToken)overlay.classList.add('active');});
 if(!wasOpen)document.getElementById('dwoopClose')?.focus({preventScroll:true});
}
document.getElementById('dwoopContent')?.addEventListener('click',event=>{
 const tile=event.target.closest('[data-episode-index]');if(!tile)return;
 const ep=allEpisodes[Number(tile.dataset.episodeIndex)];if(ep)openEpisodeModal(ep,allEpisodes.filter(item=>episodeSeason(item)===episodeSeason(ep)));
});
// Enlarged-card gestures: downward swipe dismisses; horizontal swipe changes episodes.
(()=>{
 const overlay=document.getElementById('dwoopOverlay'),card=overlay?.querySelector('.dwoop-card-expanded');if(!overlay||!card)return;
 let startX=0,startY=0,startTarget=null,startScrollTop=0;
 card.addEventListener('pointerdown',event=>{if(event.pointerType==='mouse'&&event.button!==0)return;startX=event.clientX;startY=event.clientY;startTarget=event.target;startScrollTop=card.scrollTop;},{passive:true});
 card.addEventListener('pointerup',event=>{
  if(!startTarget)return;const dx=event.clientX-startX,dy=event.clientY-startY,target=startTarget;startTarget=null;
  if(target.closest('button,a,audio,input,textarea,select,summary,[data-no-episode-swipe],[data-episode-swipe-area],[data-episode-swipe-area]'))return;
  if(dy>88&&dy>Math.abs(dx)*1.25&&startScrollTop<=2){closeDwoopModal();return;}
  if(!overlay.classList.contains('dwoop-episode-mode')||Math.abs(dx)<64||Math.abs(dx)<Math.abs(dy)*1.25)return;
  const nextIndex=activeEpisodeIndex+(dx<0?1:-1);if(nextIndex<0||nextIndex>=activeEpisodeSequence.length)return;
  openEpisodeModal(activeEpisodeSequence[nextIndex],activeEpisodeSequence,dx<0?1:-1);
 },{passive:true});
 card.addEventListener('pointercancel',()=>{startTarget=null;},{passive:true});
 let touchStart=null;
 card.addEventListener('touchstart',event=>{const t=event.changedTouches[0];if(!t)return;touchStart={x:t.clientX,y:t.clientY,scrollTop:card.scrollTop,target:event.target};},{passive:true});
 card.addEventListener('touchend',event=>{if(!touchStart)return;const t=event.changedTouches[0],start=touchStart;touchStart=null;if(!t||start.scrollTop>2||start.target.closest('button,a,audio,input,textarea,select,summary,[data-no-episode-swipe]'))return;const dx=t.clientX-start.x,dy=t.clientY-start.y;if(dy>88&&dy>Math.abs(dx)*1.25)closeDwoopModal();},{passive:true});
})();
function renderHomeSeason(){
 const currentSeason=allEpisodes.reduce((max,ep)=>Math.max(max,episodeSeason(ep)),1);
 const current=allEpisodes.filter(ep=>episodeSeason(ep)===currentSeason&& (activeCategory==='All'||categoryFor(ep)===activeCategory));
 const heading=document.getElementById('currentSeasonHeading');
 if(heading)heading.textContent='Season '+String(currentSeason).padStart(2,'0');
 renderEpisodeGroups(groupRoot,current,'No episodes in this season and category yet.');
}
function renderArchive(){
 const filtered=allEpisodes.filter(ep=>archiveCategory==='All'||categoryFor(ep)===archiveCategory);
 renderEpisodeGroups(archiveRoot,filtered,'No archived episodes in this category yet.');
}
function renderSavedEpisodes(){
 const root=document.getElementById('savedEpisodeGroups');if(!root)return;
 root.onclick=event=>{if(event.target.closest('[data-saved-explore]'))showView('episodes');};
 let keys=[];try{keys=JSON.parse(localStorage.getItem('pedtalk-saved-episodes-v1')||'[]')}catch(error){}
 const saved=allEpisodes.filter(ep=>keys.includes(ep.title));
 if(!saved.length){root.innerHTML='<div class="saved-empty-state"><span class="saved-empty-mark" aria-hidden="true">♡</span><h3>Your listening library starts here.</h3><p>Save an episode from its player and it will be kept here for your next quiet moment.</p><button type="button" class="saved-empty-action" data-saved-explore>Explore episodes <span aria-hidden="true">→</span></button></div>';return;}
 renderEpisodeGroups(root,saved,'');
}
function renderTheShowOverview(){
 const count=document.getElementById('showMessageCount'),rhythm=document.getElementById('showWeeklyRhythm'),year=document.getElementById('showStartYear');
 if(!count||!rhythm||!year)return;
 const dates=allEpisodes.map(ep=>new Date(ep.published)).filter(date=>Number.isFinite(date.getTime())).sort((a,b)=>a-b);
 count.textContent=String(allEpisodes.length);
 if(dates.length>=2){
  const weeks=Math.max(1,(dates[dates.length-1]-dates[0])/(7*24*60*60*1000));
  const rate=allEpisodes.length/weeks;
  rhythm.textContent=rate>=0.75?'Weekly':rate>=0.35?'Regular':'Growing';
 }else rhythm.textContent='Growing';
 year.textContent=dates.length?String(dates[0].getFullYear()):'—';
}
function render(){
 renderHomeSeason();renderArchive();renderSavedEpisodes();renderTheShowOverview();
 window.PEDTalkHomeData={episodes:allEpisodes,title:displayEpisodeTitle,artwork:episodeArtworkUrl,season:ep=>{const match=(ep.title||'').match(/S(\d+)E\d+/i);return match?parseInt(match[1],10):1;}};
 window.dispatchEvent(new CustomEvent('pedtalk:episodes-updated',{detail:window.PEDTalkHomeData}));
}
document.getElementById('archiveFilters').addEventListener('click',event=>{const button=event.target.closest('button[data-category]');if(!button)return;archiveCategory=button.dataset.category;document.querySelectorAll('#archiveFilters .filter').forEach(item=>item.classList.toggle('active',item===button));renderArchive()});
let episodeCatalogueUpdated='';
function episodeArtworkUrl(source){
 const value=typeof source==='string'&&source?source:'../icons/ped-talk-icon.svg';
 try{const url=new URL(value,window.location.href);if(episodeCatalogueUpdated)url.searchParams.set('pedtalk-art',episodeCatalogueUpdated);return url.href;}catch(error){return value;}
}
async function refreshEpisodeCatalogue(showError=false){
 try{
  const response=await fetch('../episodes.json?refresh='+Date.now(),{cache:'no-store'});
  if(!response.ok)throw new Error('Could not load episodes');
  const data=await response.json();
  const updated=String(data.updated||'');
  if(updated!==episodeCatalogueUpdated||!allEpisodes.length){
   episodeCatalogueUpdated=updated||String(Date.now());
   allEpisodes=Array.isArray(data.episodes)?data.episodes:[];
   render();
  }
  return true;
 }catch(error){
  if(showError||!allEpisodes.length){
   groupRoot.innerHTML='<p class="empty">Your episode library could not load just now. Please check your connection and try again.</p>';
   archiveRoot.innerHTML='<p class="empty">The season archive could not load just now. Please try again.</p>';
  }
  console.warn('Episode catalogue refresh failed',error);
  return false;
 }
}
refreshEpisodeCatalogue(true);
// Check for newly published Spotify episodes frequently while the app is visible.
window.setInterval(()=>{if(!document.hidden)refreshEpisodeCatalogue(false);},15*1000);
window.addEventListener('focus',()=>refreshEpisodeCatalogue(false));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshEpisodeCatalogue(false);});

const homeView=document.getElementById('homeView');
const episodesView=document.getElementById('episodesView');
const savedEpisodesView=document.getElementById('savedEpisodesView');
const theShowView=document.getElementById('theShowView');
const bibleView=document.getElementById('bibleView');
const bibleLibraryView=document.getElementById('bibleLibraryView');
const bibleBooks=[
["GEN","Genesis","OT"],["EXO","Exodus","OT"],["LEV","Leviticus","OT"],["NUM","Numbers","OT"],["DEU","Deuteronomy","OT"],["JOS","Joshua","OT"],["JDG","Judges","OT"],["RUT","Ruth","OT"],["1SA","1 Samuel","OT"],["2SA","2 Samuel","OT"],["1KI","1 Kings","OT"],["2KI","2 Kings","OT"],["1CH","1 Chronicles","OT"],["2CH","2 Chronicles","OT"],["EZR","Ezra","OT"],["NEH","Nehemiah","OT"],["EST","Esther","OT"],["JOB","Job","OT"],["PSA","Psalms","OT"],["PRO","Proverbs","OT"],["ECC","Ecclesiastes","OT"],["SNG","Song of Solomon","OT"],["ISA","Isaiah","OT"],["JER","Jeremiah","OT"],["LAM","Lamentations","OT"],["EZK","Ezekiel","OT"],["DAN","Daniel","OT"],["HOS","Hosea","OT"],["JOL","Joel","OT"],["AMO","Amos","OT"],["OBA","Obadiah","OT"],["JON","Jonah","OT"],["MIC","Micah","OT"],["NAM","Nahum","OT"],["HAB","Habakkuk","OT"],["ZEP","Zephaniah","OT"],["HAG","Haggai","OT"],["ZEC","Zechariah","OT"],["MAL","Malachi","OT"],["MAT","Matthew","NT"],["MRK","Mark","NT"],["LUK","Luke","NT"],["JHN","John","NT"],["ACT","Acts","NT"],["ROM","Romans","NT"],["1CO","1 Corinthians","NT"],["2CO","2 Corinthians","NT"],["GAL","Galatians","NT"],["EPH","Ephesians","NT"],["PHP","Philippians","NT"],["COL","Colossians","NT"],["1TH","1 Thessalonians","NT"],["2TH","2 Thessalonians","NT"],["1TI","1 Timothy","NT"],["2TI","2 Timothy","NT"],["TIT","Titus","NT"],["PHM","Philemon","NT"],["HEB","Hebrews","NT"],["JAS","James","NT"],["1PE","1 Peter","NT"],["2PE","2 Peter","NT"],["1JN","1 John","NT"],["2JN","2 John","NT"],["3JN","3 John","NT"],["JUD","Jude","NT"],["REV","Revelation","NT"]];
const bibleFileByCode={"GEN":"Gen","EXO":"Exod","LEV":"Lev","NUM":"Num","DEU":"Deut","JOS":"Josh","JDG":"Judg","RUT":"Ruth","1SA":"1Sam","2SA":"2Sam","1KI":"1Kgs","2KI":"2Kgs","1CH":"1Chr","2CH":"2Chr","EZR":"Ezra","NEH":"Neh","EST":"Esth","JOB":"Job","PSA":"Ps","PRO":"Prov","ECC":"Eccl","SNG":"Song","ISA":"Isa","JER":"Jer","LAM":"Lam","EZK":"Ezek","DAN":"Dan","HOS":"Hos","JOL":"Joel","AMO":"Amos","OBA":"Obad","JON":"Jonah","MIC":"Mic","NAM":"Nah","HAB":"Hab","ZEP":"Zeph","HAG":"Hag","ZEC":"Zech","MAL":"Mal","MAT":"Matt","MRK":"Mark","LUK":"Luke","JHN":"John","ACT":"Acts","ROM":"Rom","1CO":"1Cor","2CO":"2Cor","GAL":"Gal","EPH":"Eph","PHP":"Phil","COL":"Col","1TH":"1Thess","2TH":"2Thess","1TI":"1Tim","2TI":"2Tim","TIT":"Titus","PHM":"Phlm","HEB":"Heb","JAS":"Jas","1PE":"1Pet","2PE":"2Pet","1JN":"1John","2JN":"2John","3JN":"3John","JUD":"Jude","REV":"Rev"};
let activeBibleBook=null, activeBibleChapter=1, activeBibleData=null, bibleCache={};
function bibleVerseNumber(verse,index){return verse?.number??verse?.verse??verse?.id??index+1;}
function bibleVerseText(verse){const value=verse?.text??verse?.content??verse?.value??verse?.verseText??'';return typeof value==='string'?value:String(value??'');}
const bibleBookSelect=document.getElementById('bibleBook');
const bibleChapterSelect=document.getElementById('bibleChapter');
const booksView=document.getElementById('booksView');
const exploreBibleView=document.getElementById('exploreBibleView');
const fictionDetailView=document.createElement('section');
fictionDetailView.id='fictionDetailView';fictionDetailView.className='fiction-detail-view';fictionDetailView.hidden=true;fictionDetailView.setAttribute('aria-labelledby','fictionDetailTitle');
fictionDetailView.innerHTML=`
<header class="fiction-detail-header"><button type="button" class="fiction-page-back" data-detail-back>‹ Books</button><p class="eyebrow">ANAGKAZO MEDIA LIBRARY</p></header>
<article class="fiction-detail-card">
<button type="button" class="fiction-detail-cover-button" aria-expanded="false" aria-controls="fictionDetailDescription" aria-label="Show or hide the book summary"><span class="fiction-detail-cover-frame"><img class="fiction-detail-cover" src="./assets/books/the-black-mans-jesus-cover.jpg?v=2" alt="The Black Man’s Jesus by Antwi Bosiako Papa Kofi book cover"></span><span class="fiction-detail-cover-hint">Tap cover to view story summary</span></button>
<div class="fiction-detail-copy"><p class="fiction-book-series">FICTION · ANAGKAZO MEDIA</p><h2 id="fictionDetailTitle">THE BLACK MAN’S JESUS</h2><p class="fiction-book-author">By Antwi Bosiako Papa Kofi</p>
<div id="fictionDetailDescription" class="fiction-detail-description" hidden><p>Two lives, centuries apart: from Cape Coast Castle in 1767 to a Ghanaian-American student in 2025. A moving story about faith, history and the true message of Jesus.</p></div>
<button type="button" class="fiction-read-book-button" data-open-fiction-reader>Read Book <span aria-hidden="true">→</span></button></div></article><p class="fiction-detail-note">Read the complete story inside PED-Talk. Your reading progress is saved on this device.</p>`;
document.getElementById('fictionView')?.before(fictionDetailView);
const fictionDetailStyle=document.createElement('style');
fictionDetailStyle.textContent=`
.fiction-detail-view{min-height:calc(100dvh - 110px);padding:clamp(18px,4vw,42px) clamp(15px,4vw,38px) 70px;background:var(--app-bg);color:var(--pt-text-primary)}
.fiction-detail-header{display:flex;align-items:center;gap:18px;padding-bottom:18px;border-bottom:1px solid var(--app-border)}.fiction-detail-header .eyebrow{margin:0;font-size:10px;letter-spacing:.15em}
.fiction-detail-card{width:min(100%,620px);margin:clamp(28px,8vh,76px) auto 0;padding:20px;display:flex;flex-direction:row;gap:20px;align-items:center;background:var(--pt-surface,#fff);border:1px solid var(--app-border);border-radius:18px;box-shadow:0 12px 36px rgba(0,0,0,.07)}
.fiction-detail-cover-button{display:flex;flex:0 0 132px;flex-direction:column;align-items:center;width:132px;padding:0;border:0;background:transparent;color:inherit;text-align:center;cursor:pointer}
.fiction-detail-cover-frame{display:grid;place-items:center;width:124px;height:186px;overflow:hidden;border-radius:8px;background:#080b09;box-shadow:0 9px 22px rgba(0,0,0,.2)}
.fiction-detail-cover{display:block;width:100%;height:100%;object-fit:contain;object-position:center;border-radius:8px;background:#080b09}
.fiction-detail-cover-hint{display:block;width:112px;margin-top:9px;font-size:9px;line-height:1.4;color:var(--pt-text-secondary)}
.fiction-detail-copy{min-width:0;flex:1}.fiction-detail-copy .fiction-book-series{font-size:9px;letter-spacing:.15em;color:#6e9b50;font-weight:800}.fiction-detail-copy h2{margin:8px 0;font:700 clamp(18px,3vw,25px)/1.15 'Playfair Display',Georgia,serif;color:var(--pt-text-primary)}.fiction-detail-copy .fiction-book-author{color:var(--pt-text-secondary);font-size:12px;margin:0}
.fiction-detail-description{margin:16px 0 0;padding:13px 14px;border-left:3px solid #8caf67;background:color-mix(in srgb,var(--pt-surface,#fff) 90%,#8caf67 10%);border-radius:0 10px 10px 0}.fiction-detail-description p{margin:0;color:var(--pt-text-primary);font:400 13px/1.75 'DM Sans',sans-serif}
.fiction-read-book-button{display:flex;align-items:center;justify-content:space-between;gap:24px;width:100%;max-width:250px;margin-top:16px;padding:13px 18px;border:0;border-radius:999px;background:#739b55;color:#fff;font:700 13px 'DM Sans',sans-serif;cursor:pointer}.fiction-read-book-button[hidden]{display:none!important}
.fiction-detail-note{max-width:620px;margin:16px auto;color:var(--pt-text-secondary);font-size:10px;line-height:1.6;text-align:center}
@media(max-width:430px){.fiction-detail-card{gap:14px;padding:14px}.fiction-detail-cover-button{flex-basis:124px;width:124px}.fiction-detail-cover-frame{width:124px;height:186px}.fiction-detail-cover-hint{width:124px;font-size:8px}.fiction-detail-copy h2{font-size:18px}.fiction-detail-copy .fiction-book-author{font-size:11px}}
.fiction-detail-cover-button:focus-visible{outline:2px solid #8caf67;outline-offset:5px;border-radius:8px}
`;
fictionDetailStyle.textContent+=" \n/* v141 — compact book tile, readable reflow text and clear reader navigation. */\n.fiction-reflow-content{max-width:760px;margin:0 auto;padding:clamp(22px,5vw,48px) clamp(20px,5vw,54px);background:var(--pt-surface,#fff);color:var(--pt-text-primary);font-family:Georgia,'Times New Roman',serif;font-size:var(--fiction-reader-font-size,18px);line-height:1.9;letter-spacing:.005em}\n.fiction-reflow-content p{margin:0 0 1.25em;text-align:left;white-space:normal;overflow-wrap:anywhere}\n.fiction-reflow-content p:last-child{margin-bottom:0}\n.fiction-view .fiction-pdf-page{background:var(--pt-surface,#fff);border-color:var(--app-border);border-radius:10px}\n.fiction-view .fiction-pdf-page-number{background:transparent;color:var(--pt-text-tertiary);padding:12px 20px 0;font-size:9px}\n.fiction-view .fiction-pdf-page-canvas{min-height:90px}\n.fiction-reader-topbar button,.fiction-reader-bottombar button{min-width:34px;min-height:34px}\n.fiction-reader-bottombar button{border:1px solid var(--app-border);border-radius:50%;background:transparent;color:var(--pt-text-primary);font-size:18px;line-height:1}\n.fiction-reader-bottombar{gap:7px}\n.fiction-reader-bottombar span{font-variant-numeric:tabular-nums}\n.fiction-view .fiction-featured-book{padding-top:16px;padding-bottom:0}\n.fiction-view .fiction-cover-stage{width:min(100%,116px);margin:0 auto 12px}\n.fiction-view .fiction-cover-frame{max-height:none}\n.fiction-view .fiction-cover-frame canvas{max-height:none}\n.fiction-view .fiction-cover-desk{margin-top:7px}\n.fiction-view .fiction-featured-copy{padding-bottom:4px}\n.fiction-view .fiction-featured-copy h3{font-size:18px}\n@media(max-width:520px){.fiction-reflow-content{padding:22px 19px;font-size:var(--fiction-reader-font-size,18px);line-height:1.85}.fiction-reader-topbar{flex-wrap:wrap}.fiction-reader-topbar strong{flex-basis:100%;order:-1}.fiction-reader-bottombar{gap:5px}.fiction-reader-bottombar span{font-size:9px}}\n";

/* v141 — premium library finish and a genuinely scrollable reader viewport. */
fictionDetailStyle.textContent+="\n.fiction-detail-view{background:#080b0a!important;color:#f3f5f1!important}\n.fiction-detail-header{border-color:rgba(255,255,255,.1)!important}\n.fiction-detail-header .eyebrow{color:#aab5ad!important}\n.fiction-detail-card{width:min(100%,700px);margin:clamp(24px,6vh,54px) auto 0;padding:clamp(16px,3vw,26px);background:linear-gradient(145deg,#151b18 0%,#0b100d 100%)!important;border:1px solid rgba(255,255,255,.1)!important;box-shadow:0 24px 60px rgba(0,0,0,.42)!important}\n.fiction-detail-cover-button{flex-basis:132px!important;width:132px!important;max-width:124px!important}\n.fiction-detail-cover-frame{width:124px!important;height:186px!important;background:#080b09!important;box-shadow:0 16px 34px rgba(0,0,0,.48)!important}\n.fiction-detail-cover{object-fit:contain!important;background:#080b09!important}\n.fiction-detail-copy .fiction-book-series{color:#a9c98c!important}\n.fiction-detail-copy h2{color:#f4f5f2!important}\n.fiction-detail-copy .fiction-book-author,.fiction-detail-cover-hint,.fiction-detail-note{color:#aeb8b1!important}\n.fiction-detail-description{margin:12px 0 0!important;padding:0!important;border:0!important;background:transparent!important}\n.fiction-detail-description p{color:#c8d0ca!important;font-size:12px!important;line-height:1.65!important}\n.fiction-read-book-button{max-width:none!important;margin-top:18px!important;background:linear-gradient(110deg,#315d43,#537b5b)!important;box-shadow:0 10px 28px rgba(0,0,0,.3)!important}\n.fiction-detail-note{margin-top:18px!important}\n.fiction-view{height:calc(100dvh - 118px)!important;max-height:calc(100dvh - 118px)!important;min-height:0!important;overflow-y:auto!important;overscroll-behavior:contain!important;background:#080b0a!important;color:#f3f5f1!important}\n.fiction-view .fiction-page-header{background:#080b0a!important}\n#fictionView[data-reader-theme=night] .fiction-reader-chrome{background:rgba(16,21,18,.94)!important;border-color:rgba(255,255,255,.12)!important;box-shadow:0 12px 30px rgba(0,0,0,.3)!important}\n#fictionView[data-reader-theme=night] .fiction-reader-topbar strong,#fictionView[data-reader-theme=night] .fiction-reader-topbar button,#fictionView[data-reader-theme=night] .fiction-reader-bottombar button{color:#edf1ed!important}\n#fictionView[data-reader-theme=night] .fiction-reader-topbar button,#fictionView[data-reader-theme=night] .fiction-reader-bottombar button{border-color:rgba(255,255,255,.16)!important}\n#fictionView .fiction-reader-bottombar input{accent-color:#477b50}\n#fictionView[data-reader-theme=night] .fiction-reader-search input,#fictionView[data-reader-theme=night] .fiction-reader-options button{background:#0b100d!important;color:#edf1ed!important;border-color:rgba(255,255,255,.16)!important}\n#fictionView[data-reader-theme=paper] .fiction-reader-chrome,#fictionView[data-reader-theme=sepia] .fiction-reader-chrome{background:rgba(255,255,255,.96)!important;border-color:#d7dcd5!important;box-shadow:0 8px 24px rgba(0,0,0,.08)!important}\n#fictionView[data-reader-theme=paper] .fiction-reader-topbar strong,#fictionView[data-reader-theme=paper] .fiction-reader-topbar button,#fictionView[data-reader-theme=paper] .fiction-reader-bottombar button,#fictionView[data-reader-theme=paper] .fiction-reader-search button,#fictionView[data-reader-theme=paper] .fiction-reader-options button,#fictionView[data-reader-theme=sepia] .fiction-reader-topbar strong,#fictionView[data-reader-theme=sepia] .fiction-reader-topbar button,#fictionView[data-reader-theme=sepia] .fiction-reader-bottombar button,#fictionView[data-reader-theme=sepia] .fiction-reader-search button,#fictionView[data-reader-theme=sepia] .fiction-reader-options button{color:#20251f!important;border-color:#cbd2ca!important}\n#fictionView[data-reader-theme=paper] .fiction-reader-search input,#fictionView[data-reader-theme=paper] .fiction-reader-options button,#fictionView[data-reader-theme=sepia] .fiction-reader-search input,#fictionView[data-reader-theme=sepia] .fiction-reader-options button{background:#fff!important;color:#20251f!important;border-color:#cbd2ca!important}\n#fictionView[data-reader-theme=sepia] .fiction-reader-chrome{background:rgba(243,234,217,.97)!important;border-color:#d2c2aa!important}\n#fictionView[data-reader-theme=sepia] .fiction-reader-search input,#fictionView[data-reader-theme=sepia] .fiction-reader-options button{background:#f8f0e2!important;color:#33291f!important;border-color:#c8b99f!important}\n.fiction-view .fiction-pdf-page{background:#f8f6f0!important;border-color:rgba(255,255,255,.08)!important}\n.fiction-view .fiction-reflow-content{background:#f8f6f0!important;color:#262a27!important}\n.fiction-view .fiction-reflow-content p{color:#262a27!important}\n@media(max-width:560px){.fiction-detail-card{align-items:flex-start!important}.fiction-detail-cover-button{flex-basis:124px!important;width:124px!important}.fiction-detail-cover-frame{width:124px!important;height:186px!important}.fiction-detail-copy h2{font-size:19px!important}.fiction-view{height:calc(100dvh - 126px)!important;max-height:calc(100dvh - 126px)!important;padding:12px 10px calc(20px + env(safe-area-inset-bottom))!important}}\n";
document.head.appendChild(fictionDetailStyle);
let viewTransitionToken=0;
function syncStatusReadingStats(){
 const pairs=[['readingToday','statusReadingToday'],['readingWeek','statusReadingWeek'],['readingMonth','statusReadingMonth'],['readingSummaryDetail','statusReadingSummaryDetail']];
 pairs.forEach(([sourceId,targetId])=>{const source=document.getElementById(sourceId),target=document.getElementById(targetId);if(source&&target)target.textContent=source.textContent;});
}
function showView(view,reference=null,preserveBible=false,options={}){
 const target=['home','world','status','episodes','saved','the-show','bible','bible-library','reading-stats','books','explore-bible','fiction-detail','fiction','hope'].includes(view)?view:'home';
 activeAppView=target;
 const historyMode=options.history||'push';
 if(historyMode!=='none'){
  ensureAppHistory();
  if(window.history.state?.overlay)window.history.replaceState({pedTalkApp:true,view:window.history.state.view||currentAppView()},'',window.location.href);
  const routeUrl=new URL(window.location.href);
  if(target==='home')routeUrl.searchParams.delete('view');else routeUrl.searchParams.set('view',target);
  const routeHref=routeUrl.pathname+routeUrl.search+routeUrl.hash;
  if(historyMode==='replace')window.history.replaceState({pedTalkApp:true,view:target},'',routeHref);
  else if((window.history.state?.view||'home')!==target)window.history.pushState({pedTalkApp:true,view:target},'',routeHref);
 }
 const readingStatsView=document.getElementById('readingStatsView');
 const next=target==='world'?document.getElementById('pedTalkWorldView'):target==='status'?document.getElementById('statusView'):target==='episodes'?episodesView:target==='saved'?savedEpisodesView:target==='the-show'?theShowView:target==='bible'?bibleView:target==='bible-library'?bibleLibraryView:target==='reading-stats'?readingStatsView:target==='books'?booksView:target==='explore-bible'?exploreBibleView:target==='fiction-detail'?fictionDetailView:target==='fiction'?document.getElementById('fictionView'):target==='hope'?hopeModal:homeView;
 if(target!=='bible'&&typeof finishReadingSession==='function')finishReadingSession();
 [homeView,document.getElementById('pedTalkWorldView'),document.getElementById('statusView'),episodesView,savedEpisodesView,theShowView,bibleView,bibleLibraryView,readingStatsView,booksView,exploreBibleView,fictionDetailView,document.getElementById('fictionView')].forEach(el=>{if(el){el.hidden=target==='hope'?el!==homeView:el!==next;el.classList.remove('view-enter');}});
 hopeModal.hidden=target!=='hope';
 document.body.classList.toggle('hope-open',target==='hope');
 document.body.classList.remove('modal-open');
 if(target!=='bible')document.body.classList.remove('scripture-reading');
 const navTarget=['home','world','status'].includes(target)?target:(['reading-stats','bible','bible-library','books','explore-bible','fiction-detail','fiction'].includes(target)?'status':'home');
 document.querySelectorAll('.bottom-nav [data-view]').forEach(button=>{const active=button.dataset.view===navTarget;button.classList.toggle('selected',active);button.dataset.active=active?'true':'false';if(active)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');});
 const navigation=document.querySelector('.bottom-nav');
 // The World/Cinema experience is a full-bleed dark artwork surface; all other routes use the light navigation contract by default.
 if(navigation)navigation.dataset.surface=(target==='world'?'dark':'light');
 const token=++viewTransitionToken;
 if(target!=='hope')requestAnimationFrame(()=>{if(token!==viewTransitionToken)return;next.classList.remove('view-enter');void next.offsetWidth;next.classList.add('view-enter');window.setTimeout(()=>{if(token===viewTransitionToken)next.classList.remove('view-enter');},420);});
 window.scrollTo({top:0,behavior:'smooth'});
 if(target==='bible'){if(reference)openBibleReference(reference);else if(!preserveBible)resetBibleFlow();}
 if(target==='saved')renderSavedEpisodes();
 if(target==='reading-stats'||target==='status'){renderReadingDashboard();syncStatusReadingStats();}
 if(target==='explore-bible')renderExploreBible('stories');
 if(target==='home')window.PEDShowcase?.resume();else window.PEDShowcase?.pause();
 const showCoverFlowVideo=document.getElementById('anagkazoShowCoverFlowVideo');if(showCoverFlowVideo){if(target==='the-show'){const playback=showCoverFlowVideo.play();if(playback?.catch)playback.catch(()=>{});}else showCoverFlowVideo.pause();}
 window.PEDDevotional?.sync();
 if(target==='home'&&options.restoreFocus)requestAnimationFrame(()=>document.querySelector('.hope-card')?.focus({preventScroll:true}));
}


/* Explore the Bible: original, Scripture-grounded stories and historical overview. */
const exploreBibleCollections={
 stories:{
  eyebrow:'PEOPLE & THEIR JOURNEYS',title:'Stories of faith, courage & purpose',
  description:'Discover the lives behind some of Scripture’s most unforgettable moments.',
  items:[
   {id:'joseph',title:'Joseph',subtitle:'From the pit to the palace',period:'Genesis 37–50',tag:'FORGIVENESS · PURPOSE',art:'joseph',lead:'A painful chapter does not have to become the final word. Joseph’s life traces the long road from betrayal to responsibility, and from deep wounds to costly forgiveness.',sections:[
    ['A dream that stirred a storm','Joseph was seventeen when Scripture introduces him. He was loved by his father Jacob, and the special robe he received made that affection visible. His brothers already struggled with jealousy; then Joseph shared dreams in which his family bowed before him. The dreams hinted at a future he could not yet understand, but the way they were shared intensified the resentment around him. His brothers’ anger grew until they could no longer speak peacefully to him.','Genesis 37:1–11'],
    ['The pit was not the end','Sent by his father to check on his brothers, Joseph found himself surrounded by the very people who resented him. They stripped off his robe, threw him into an empty pit and sold him to passing traders. He was carried to Egypt, far from home and everything familiar. His brothers returned with a lie, and Jacob grieved as though his son were dead. Joseph’s circumstances changed in a moment, but his worth did not. The pit was real; the betrayal was real. Yet neither could place a limit on what God could still do with his life.','Genesis 37:12–36'],
    ['Faithfulness in an unseen season','In Egypt, Joseph was sold to Potiphar and entrusted with responsibility because he served faithfully. When Potiphar’s wife tried to draw him into wrongdoing, Joseph refused. He chose integrity even when that decision cost him his freedom. Falsely accused, he was sent to prison. There, too, he served well and earned the trust of the keeper. He interpreted the dreams of two royal officials, asking one to remember him. The man was restored—but forgot Joseph. Another season of waiting followed. Joseph’s story teaches that integrity is not a shortcut to quick reward; it is a way of honouring God when no one seems to be keeping score.','Genesis 39:1–23; 40:1–23'],
    ['From forgotten prisoner to trusted leader','When Pharaoh was troubled by dreams no one could interpret, the cupbearer finally remembered Joseph. Brought from prison, Joseph stood before the king and made it clear that the interpretation belonged to God, not to his own brilliance. The dreams warned of seven years of abundance followed by seven years of famine. Joseph proposed a practical plan: store grain during the years of plenty so that people could survive the years of scarcity. Pharaoh recognised the wisdom in the counsel and placed Joseph over the work. The prisoner became a leader, but the character that could carry that responsibility had been formed through years no one applauded.','Genesis 41'],
    ['The test of power—and the grace of forgiveness','The famine reached Canaan, and Joseph’s brothers came to Egypt seeking grain. They bowed before the governor without recognising the brother they had sold. Joseph recognised them immediately. Their reunion unfolded slowly, through difficult questions and a test that brought their old guilt into the open. When Joseph finally revealed himself, he wept. He did not pretend their actions were harmless, but he saw that God had been at work to preserve life through the very journey intended to destroy him. He welcomed his family and provided for them. Later, when his brothers feared revenge, Joseph reassured them that he would not take the place of God. His forgiveness did not call evil good; it refused to let evil have the last word.','Genesis 42–50'],
    ['What Joseph’s life asks of us','Joseph’s story is not a promise that every injustice will be reversed in the same way or on our preferred timetable. It is a witness to God’s ability to sustain a person through betrayal, temptation, delay and responsibility. Keep your integrity in the unseen season. Use influence to preserve life. Tell the truth about harm without surrendering to bitterness. And when the full picture is still hidden, keep walking faithfully with the light you have.','Read and reflect: Genesis 37–50; Psalm 105:16–22']
   ]},
   {id:'david',title:'David',subtitle:'A shepherd with a courageous heart',period:'1 Samuel 16 – 1 Kings 2',tag:'COURAGE · WORSHIP',art:'david',lead:'The journey of a shepherd who learned that true strength begins with a heart turned toward God.',sections:[
    ['The one overlooked','When Samuel came to Jesse’s house to anoint Israel’s next king, the first sons who appeared seemed more likely candidates. David was not even called in at first; he was tending the sheep. But God directed Samuel beyond outward appearance. David was anointed while still young, and the Spirit of the Lord came upon him. His calling began long before the crown, in ordinary work few people noticed.','1 Samuel 16:1–13'],
    ['Courage before the giant','Israel’s army stood paralysed by Goliath’s threats. David arrived carrying provisions for his brothers and heard the giant defy the armies of the living God. Remembering how God had helped him protect his flock from a lion and a bear, David stepped forward with a sling and stones. His confidence was not in a weapon or in his own fame; he declared that the battle belonged to the Lord. Goliath fell, and Israel found courage again.','1 Samuel 17'],
    ['A crown delayed','David’s victory brought public attention, but it also stirred Saul’s jealousy. David served the king, yet became the target of repeated attempts on his life. He spent years in wilderness places, often with opportunities to strike back. Twice he had the chance to kill Saul, and twice he refused to seize the throne through revenge. David understood that a promise from God did not give him permission to abandon the character God desired. Waiting became part of his preparation.','1 Samuel 18–26'],
    ['A king who worshipped—and a king who failed','After Saul’s death, David became king and eventually established Jerusalem as the centre of his kingdom. He desired to honour God and brought the ark to the city with celebration. Yet David’s story is not polished into perfection. His adultery with Bathsheba and the arranged death of Uriah were grave sins. When Nathan confronted him, David acknowledged his wrongdoing. Forgiveness did not erase every consequence, but confession opened the way for repentance. His life shows both the beauty of wholehearted worship and the danger of believing success makes us untouchable.','2 Samuel 5–7; 11–12'],
    ['A legacy beyond the throne','David’s later years included family conflict and painful consequences, yet God’s covenant promise continued. David’s story became part of Israel’s hope for a righteous king, a hope Christians see fulfilled in Jesus, the Son of David. The shepherd who was overlooked reminds us that God sees beyond appearances; the young man who faced Goliath reminds us that courage can rise from trust; and the king who repented reminds us to respond honestly when confronted by truth.','2 Samuel 7:12–16; Luke 1:32–33']
   ]},
   {id:'moses',title:'Moses',subtitle:'Called to lead a people to freedom',period:'Exodus 1–Deuteronomy 34',tag:'DELIVERANCE · LEADERSHIP',art:'moses',lead:'A reluctant messenger whose encounter with God changed the direction of a nation.',sections:[
    ['A life preserved','Born during a season of oppression, Moses was hidden by his family and placed in a basket among the reeds. Pharaoh’s daughter found him and raised him in the royal household. Later, after killing an Egyptian who was beating a Hebrew, Moses fled to Midian. His early life moved between two worlds, but his calling was still ahead.','Exodus 1–2'],
    ['The voice from the fire','In the wilderness, God called Moses from a bush that burned without being consumed. God had heard the cries of Israel and sent Moses to confront Pharaoh. Moses felt inadequate and raised objections, but God promised to be with him and gave Aaron to help. The mission would depend on God’s presence, not Moses’ eloquence.','Exodus 3–4'],
    ['Freedom and the wilderness','Through signs and plagues, Pharaoh’s resistance was broken and Israel departed Egypt. The sea opened before them, and the people crossed to freedom. Yet freedom did not make the journey effortless. The wilderness exposed fear, impatience and the need to trust God daily. Moses led, interceded and received the law while learning the weight of caring for a people.','Exodus 5–20; 32–34'],
    ['A calling larger than one lifetime','Moses led Israel toward the promised land but did not enter it. He viewed the land from a mountain and entrusted the next chapter to Joshua. His story reminds us that leadership is service, that God can work through hesitant people, and that faithfulness matters even when we do not personally see every promise completed.','Deuteronomy 31–34']
   ]},
   {id:'esther',title:'Esther',subtitle:'Courage for a defining moment',period:'Esther 1–10',tag:'COURAGE · ADVOCACY',art:'esther',lead:'A young woman whose courage helped protect her people when silence would have been costly.',sections:[
    ['An unexpected place','Esther was a Jewish orphan raised by her cousin Mordecai. She became queen in Persia, but kept her people’s identity private at Mordecai’s counsel. Her position seemed distant from the struggles of ordinary Jewish families, until a decree threatened their lives.','Esther 2–3'],
    ['For such a time','Mordecai urged Esther to approach the king, though entering his presence uninvited could mean death. Esther called the Jewish community to fast and chose to go. Her question—whether she had come to the kingdom for such a time as this—became a summons to courageous responsibility.','Esther 4'],
    ['Courage with wisdom','Esther approached the king, invited him and Haman to banquets, and carefully exposed the plot against her people. The king acted, Haman’s scheme was overturned, and the Jewish people were given a means to defend themselves. The book celebrates deliverance while showing how courage can work alongside patience, timing and wise speech.','Esther 5–10']
   ]},
   {id:'daniel',title:'Daniel',subtitle:'Faithfulness in a foreign land',period:'Daniel 1–12',tag:'CONVICTION · FAITH',art:'daniel',lead:'A life of steady conviction, prayer and hope in the middle of powerful empires.',sections:[
    ['A conviction carried into exile','Daniel and other young Judeans were taken to Babylon. Offered food from the king’s table, Daniel resolved not to defile himself. He asked for a different arrangement and proved faithful in a small daily decision before facing larger tests.','Daniel 1'],
    ['Wisdom under pressure','Daniel served through changing rulers and interpreted dreams when human wisdom failed. He consistently pointed beyond himself to God as the source of revelation. His influence grew, but he remained a servant rather than worshipping power.','Daniel 2–5'],
    ['Prayer that would not be silenced','When a decree prohibited prayer to anyone but the king, Daniel continued his regular practice of praying to God. He was thrown into the lions’ den, but God preserved him. Daniel’s story encourages steadfast faith without pretending that obedience always makes the road easy.','Daniel 6']
   ]},
   {id:'ruth',title:'Ruth',subtitle:'Loyal love in an uncertain season',period:'Ruth 1–4',tag:'LOYALTY · REDEMPTION',art:'ruth',lead:'A story of grief, loyalty and unexpected belonging in the ordinary fields of Bethlehem.',sections:[
    ['A costly choice','After the deaths of their husbands, Naomi urged her daughters-in-law to return to their families. Ruth chose to remain with Naomi, binding her future to hers. Her loyalty was not a grand speech alone; it became a daily commitment to walk with a grieving woman into an uncertain future.','Ruth 1'],
    ['Grace in the fields','In Bethlehem, Ruth gathered leftover grain to provide for them both. She worked in the field of Boaz, a relative of Naomi’s family, who treated her with generosity and protection. What looked like an ordinary day of labour became part of a larger story of care.','Ruth 2'],
    ['A family restored','Boaz acted as a family redeemer, and Ruth became part of his household. Their son Obed became the grandfather of David. The book closes a story of loss with belonging and places Ruth, a Moabite woman, within the family line of Israel’s king—and, in the New Testament genealogy, Jesus.','Ruth 3–4; Matthew 1:5']
   ]}
  ]
 },
 history:{
  eyebrow:'THE BIBLE’S HISTORICAL JOURNEY',title:'The moments that shaped the story',
  description:'Follow the major movements of biblical history, from creation to the early Church.',
  items:[
   {id:'beginnings',title:'Creation & the early world',subtitle:'The beginning of the biblical story',period:'Genesis 1–11',tag:'BEGINNINGS',art:'creation',lead:'The opening chapters of Genesis introduce the Creator, humanity, the fracture of sin and the beginnings of God’s redemptive promise.',sections:[['Creation','Genesis presents God as the maker of heaven and earth. The world is declared good, and human beings are created in God’s image with dignity and responsibility. The creation account gives the Bible its foundation: life is a gift held before its Creator.','Genesis 1–2'],['The fall and the spread of violence','Human disobedience fractures trust and brings shame, alienation and death into the human story. The accounts of Cain, the flood and Babel show how sin spreads through relationships and societies. Yet judgment is not the only note: God preserves life and continues to work toward restoration.','Genesis 3–11']]},
   {id:'patriarchs',title:'The patriarchs',subtitle:'A family and a promise',period:'Genesis 12–50',tag:'COVENANT',art:'patriarchs',lead:'God calls Abraham and forms a covenant family through whom blessing is promised to the nations.',sections:[['Abraham’s call','God called Abram to leave his country and go to a land God would show him. The promise included land, descendants and blessing that would reach all families of the earth. Abraham’s journey was marked by trust, uncertainty and repeated encounters with God.','Genesis 12; 15; 17'],['Isaac, Jacob and Joseph','The promise continued through Isaac and Jacob. Jacob’s family grew into the tribes of Israel, and Joseph’s journey to Egypt brought the family there during famine. Genesis ends with the family preserved in Egypt, setting the scene for Exodus.','Genesis 21–50']]},
   {id:'exodus',title:'The Exodus & the wilderness',subtitle:'From slavery to covenant',period:'Exodus – Deuteronomy',tag:'DELIVERANCE',art:'exodus',lead:'Israel is delivered from Egypt, formed as a covenant people and prepared for life in the promised land.',sections:[['Deliverance from Egypt','The book of Exodus tells how God heard Israel’s suffering, confronted Pharaoh and brought the people out of slavery. The Passover and crossing of the sea become defining memories of deliverance.','Exodus 1–15'],['A people shaped in the wilderness','At Sinai, Israel received the covenant and instructions for worship and community life. The wilderness years exposed the people’s fears and failures, yet God provided, guided and remained present. Moses’ final words prepare the next generation to enter the land.','Exodus 19–40; Numbers; Deuteronomy']]},
   {id:'kingdom',title:'The united kingdom',subtitle:'Saul, David and Solomon',period:'1 Samuel – 1 Kings 11',tag:'KINGDOM',art:'kingdom',lead:'Israel moves from judges to monarchy, reaching a high point under David and Solomon before division.',sections:[['The first kings','Israel asked for a king, and Saul became the first. David followed, establishing Jerusalem and receiving a covenant promise. Solomon built the temple and presided over a period of great wealth and influence.','1 Samuel 8–31; 2 Samuel; 1 Kings 1–10'],['The kingdom’s fracture','Solomon’s later unfaithfulness set the stage for division. After his death, the kingdom split into Israel in the north and Judah in the south. The divided monarchy would face repeated warnings from prophets and growing political instability.','1 Kings 11–12']]},
   {id:'exile-return',title:'Exile & return',subtitle:'Loss, hope and rebuilding',period:'2 Kings – Nehemiah',tag:'RESTORATION',art:'return',lead:'The kingdoms fall, the people are carried away, and a remnant returns to rebuild worship and community.',sections:[['The fall of the kingdoms','Despite prophetic warnings, Israel and Judah pursued injustice and idolatry. Assyria conquered the northern kingdom; later Babylon captured Jerusalem and destroyed the temple. Many people were deported, and exile became a defining crisis of identity and faith.','2 Kings 17; 24–25'],['A people return','Persian rule opened the way for groups of Judeans to return. They rebuilt the temple and, under leaders such as Ezra and Nehemiah, restored the city and renewed their commitment to the law.','Ezra 1–6; Nehemiah 1–13']]},
   {id:'jesus-church',title:'Jesus & the early Church',subtitle:'The gospel goes out to the nations',period:'The Gospels – Acts',tag:'GOSPEL · MISSION',art:'church',lead:'Jesus’ life, death and resurrection stand at the centre of the New Testament; the Spirit empowers the Church to carry the message outward.',sections:[['The ministry of Jesus','The four Gospels tell of Jesus’ teaching, compassion, miracles, death and resurrection. They present him as Israel’s Messiah and the one through whom God’s kingdom is announced. His resurrection becomes the foundation of Christian hope.','Matthew 1–4; Mark 1–3; Luke 1–4; John 1'],['The Church is sent','Acts records the coming of the Holy Spirit at Pentecost and the spread of the gospel from Jerusalem outward. The message crosses cultural boundaries, communities are formed, and Paul and others carry the witness across the Roman world.','Acts 1–28']]}
  ]
 }
};

const EXPLORE_MANIFEST_URL='./explore-assets.json';
const EXPLORE_CACHE_KEY='pedtalk-explore-daily-v1';
function exploreLocalDate(timeZone='Africa/Accra'){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
 const part=type=>parts.find(entry=>entry.type===type)?.value||'';
 return part('year')+'-'+part('month')+'-'+part('day');
}
function exploreEasterDate(year){
 const a=year%19,b=Math.floor(year/100),c=year%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),month=Math.floor((h+l-7*m+114)/31),day=((h+l-7*m+114)%31)+1;
 return new Date(Date.UTC(year,month-1,day)).toISOString().slice(0,10);
}
function exploreCalendarOverride(date,manifest){
 const year=Number(date.slice(0,4)),easter=exploreEasterDate(year);
 const goodFriday=new Date(Date.parse(easter+'T00:00:00Z')-2*86400000).toISOString().slice(0,10);
 const easterAssets=manifest.themes.filter(theme=>theme.id.startsWith('NT-CROSS-'));
 const crownAssets=manifest.themes.filter(theme=>theme.id.startsWith('CAL-CHRISTMAS-'));
 const nativityAssets=manifest.themes.filter(theme=>theme.id.startsWith('CAL-NATIVITY-'));
 if(date===easter)return easterAssets[0]||null;
 if(date===goodFriday)return crownAssets[0]||null;
 if(date===year+'-12-25')return nativityAssets[0]||null;
 if(date===year+'-12-24')return nativityAssets[2]||nativityAssets[0]||null;
 return null;
}
function selectExploreDailyTheme(date,manifest){
 const override=exploreCalendarOverride(date,manifest);
 if(override)return {...override,calendar_override:true};
 const day=Math.floor(Date.parse(date+'T00:00:00Z')/86400000);
 const testament=day%2===0?'OT':'NT';
 const themes=manifest.themes.filter(theme=>theme.testament===testament&&theme.category!=='special_calendar');
 const selected=themes[((day%themes.length)+themes.length)%themes.length];
 return {...selected,calendar_override:false};
}
function validExploreAssetUrl(value){
 if(typeof value!=='string')return null;
 const candidate=value.trim();
 if(!candidate||/^(?:undefined|null|false)$/i.test(candidate))return null;
 try{
  const url=new URL(candidate,window.location.href);
  if(!['http:','https:'].includes(url.protocol))return null;
  if(/(?:^|\/)(?:undefined|null)(?:$|[?#])/i.test(url.pathname))return null;
  return url.href;
 }catch{return null;}
}
function applyExploreDailyVisual(theme,date,opacity=0.68){
 const panel=document.getElementById('exploreDailyVisual');if(!panel||!theme)return;
 document.getElementById('exploreDailyEyebrow').textContent=theme.calendar_override?'SACRED DAY · SPECIAL REFLECTION':'TODAY’S BIBLE MOMENT';
 document.getElementById('exploreDailyTestament').textContent=theme.testament==='OT'?'OLD TESTAMENT':theme.testament==='NT'?'NEW TESTAMENT':'SCRIPTURE REFLECTION';
 document.getElementById('exploreDailyTitle').textContent=theme.name||'A moment in Scripture';
 document.getElementById('exploreDailyReference').textContent=theme.scripture_reference||'Explore the Bible';
 document.getElementById('exploreDailyDate').textContent=new Intl.DateTimeFormat('en',{dateStyle:'long',timeZone:'Africa/Accra'}).format(new Date(date+'T12:00:00Z'));
 const numericOpacity=Number(opacity);panel.style.setProperty('--explore-overlay-opacity',String(Number.isFinite(numericOpacity)?Math.max(0,Math.min(1,numericOpacity)):0.68));
 panel.dataset.testament=theme.testament||'NT';
 panel.dataset.themeId=theme.id||'';
 panel.dataset.imageState='fallback';
 const url=validExploreAssetUrl(theme.asset_url||theme.asset?.url);
 if(!url)return;
 const image=new Image();
 image.onload=()=>{panel.style.setProperty('--explore-daily-image','url("'+url.replace(/["\\]/g,'')+'")');panel.dataset.imageState='loaded';};
 image.onerror=()=>{panel.style.removeProperty('--explore-daily-image');panel.dataset.imageState='fallback';};
 image.src=url;
}
async function loadExploreDailyVisual(){
 const panel=document.getElementById('exploreDailyVisual');if(!panel)return null;
 try{
  const response=await fetch(EXPLORE_MANIFEST_URL,{cache:'no-cache'});
  if(!response.ok)throw new Error('Explore theme manifest unavailable');
  const manifest=await response.json();
  if(!Array.isArray(manifest.themes)||!manifest.themes.length)throw new Error('Explore theme manifest is empty');
  window.__PEDExploreManifest=manifest;
  const date=exploreLocalDate(manifest.timezone||'Africa/Accra');
  let payload=null;
  const endpoint=window.PED_EXPLORE_TODAY_ENDPOINT;
  if(typeof endpoint==='string'&&endpoint.trim()){
   try{
    const apiResponse=await fetch(endpoint,{headers:{Accept:'application/json'},cache:'no-cache'});
    if(apiResponse.ok){const candidate=await apiResponse.json();if(candidate?.date===date&&candidate?.theme&&candidate?.asset&&candidate?.ui)payload=candidate;}
   }catch(error){console.warn('Explore daily API unavailable; using local rotation.',error);}
  }
  const theme=payload?{...payload.theme,id:payload.theme.id||payload.theme.name,testament:payload.testament,asset_url:payload.asset.url,calendar_override:!!payload.rotation?.calendar_override}:selectExploreDailyTheme(date,manifest);
  applyExploreDailyVisual(theme,date,payload?.ui?.overlay_gradient_opacity??0.68);
  try{localStorage.setItem(EXPLORE_CACHE_KEY,JSON.stringify({date,theme,opacity:payload?.ui?.overlay_gradient_opacity??0.68}));}catch{}
  return {date,theme,source:payload?'api':'local',imageState:panel.dataset.imageState};
 }catch(error){
  let cached=null;try{cached=JSON.parse(localStorage.getItem(EXPLORE_CACHE_KEY)||'null');}catch{}
  if(cached?.theme&&cached?.date){applyExploreDailyVisual(cached.theme,cached.date,cached.opacity);panel.dataset.cacheState='stale-fallback';return {date:cached.date,theme:cached.theme,source:'cache',imageState:panel.dataset.imageState};}
  console.warn('Explore daily visual could not load; keeping the accessible fallback.',error);
  panel.dataset.imageState='fallback';
  return null;
 }
}
window.PEDExploreBible={loadToday:loadExploreDailyVisual,selectTheme:selectExploreDailyTheme,easterDate:exploreEasterDate};

function renderExploreBible(category='stories'){
 const data=exploreBibleCollections[category]||exploreBibleCollections.stories;
 document.querySelectorAll('[data-explore-category]').forEach(button=>{const active=button.dataset.exploreCategory===category;button.classList.toggle('active',active);button.setAttribute('aria-selected',String(active));});
 document.getElementById('exploreCategoryEyebrow').textContent=data.eyebrow;
 document.getElementById('exploreCategoryTitle').textContent=data.title;
 document.getElementById('exploreCategoryDescription').textContent=data.description;
 const grid=document.getElementById('exploreStoryGrid');grid.hidden=false;document.getElementById('exploreStoryDetail').hidden=true;
 grid.innerHTML=data.items.map((item,index)=>'<button type="button" class="explore-story-card explore-art-'+item.art+'" data-explore-item="'+category+':'+item.id+'"><span class="explore-artwork" aria-hidden="true"><i></i><b></b><em></em><small>'+String(index+1).padStart(2,'0')+'</small></span><span class="explore-card-copy"><span class="explore-card-tag">'+item.tag+'</span><strong>'+item.title+'</strong><span>'+item.subtitle+'</span><small>'+item.period+' <b>↗</b></small></span></button>').join('');
}
function openExploreStory(category,id){
 const item=exploreBibleCollections[category]?.items.find(entry=>entry.id===id);if(!item)return;
 document.getElementById('exploreStoryGrid').hidden=true;document.getElementById('exploreStoryDetail').hidden=false;
 document.getElementById('exploreStoryArticle').innerHTML='<header class="explore-article-hero explore-art-'+item.art+'"><p class="eyebrow">'+item.tag+'</p><h2>'+item.title+'</h2><p>'+item.subtitle+'</p><span>'+item.period+'</span></header><p class="explore-article-lead">'+item.lead+'</p><div class="explore-article-sections">'+item.sections.map((section,index)=>'<section><span class="explore-section-number">'+String(index+1).padStart(2,'0')+'</span><div><h3>'+section[0]+'</h3><p>'+section[1]+'</p><button type="button" class="explore-section-scripture" data-explore-scripture="'+escapeBibleHTML(section[2])+'">READ IN SCRIPTURE · '+escapeBibleHTML(section[2])+'</button></div></section>').join('')+'</div><aside class="explore-reflection"><p class="eyebrow">TAKE A MOMENT TO REFLECT</p><p>What does this part of God’s story reveal about His character, and what response might it invite from you today?</p><button type="button" id="exploreOpenScripture">Open the Bible <span>→</span></button></aside>';
 const openReference=reference=>{const source=String(reference||'').replace(/^Read and reflect:\s*/i,'').split(/[;·]/)[0].trim();const ref=source.match(/^(.+?)\s+(\d+)/);if(!ref)return;const meta=bibleBooks.find(book=>book[1].toLowerCase()===ref[1].trim().toLowerCase());if(meta)showView('bible',meta[0]+':'+ref[2]);};document.querySelectorAll('#exploreStoryArticle [data-explore-scripture]').forEach(link=>link.addEventListener('click',()=>openReference(link.dataset.exploreScripture)));document.getElementById('exploreOpenScripture')?.addEventListener('click',()=>openReference(item.sections[0][2]));
 document.getElementById('exploreDetailBack').textContent='‹ Back to '+(category==='stories'?'stories':'history');
}
document.querySelectorAll('[data-explore-category]').forEach(button=>button.addEventListener('click',()=>renderExploreBible(button.dataset.exploreCategory)));
document.getElementById('exploreStoryGrid')?.addEventListener('click',event=>{const card=event.target.closest('[data-explore-item]');if(!card)return;const [category,id]=card.dataset.exploreItem.split(':');openExploreStory(category,id);});
document.getElementById('exploreDetailBack')?.addEventListener('click',()=>renderExploreBible(document.querySelector('[data-explore-category].active')?.dataset.exploreCategory||'stories'));
document.getElementById('exploreDetailBottom')?.addEventListener('click',()=>renderExploreBible(document.querySelector('[data-explore-category].active')?.dataset.exploreCategory||'stories'));

function fillBibleBooks(){
 const testament=document.getElementById('bibleTestament').value,list=bibleBooks.filter(book=>book[2]===testament);
 bibleBookSelect.innerHTML=list.map(book=>'<option value="'+book[0]+'">'+book[1]+'</option>').join('');
 if(!list.some(book=>book[0]===activeBibleBook))activeBibleBook=list[0][0];
 bibleBookSelect.value=activeBibleBook;
 document.getElementById('bibleBookTiles').innerHTML=list.map(book=>'<button type="button" class="bible-book-tile" data-book="'+book[0]+'"><span>'+book[1]+'</span></button>').join('');
 document.getElementById('booksStageTitle').textContent=testament==='OT'?'Old Testament':'New Testament';
}
function setBibleStage(stage){
 document.body.classList.remove('scripture-reading');
 const showTestaments=stage==='testamentStage';
 const heading=document.querySelector('.bible-picker-heading');
 const tiles=document.getElementById('testamentTiles');
 if(heading)heading.hidden=!showTestaments;
 if(tiles)tiles.hidden=!showTestaments;
 document.getElementById('booksStage').hidden=stage!=='booksStage';
 document.getElementById('chaptersStage').hidden=stage!=='chaptersStage';
 document.getElementById('bibleReader').hidden=stage!=='scripture';
 window.scrollTo({top:0,behavior:'smooth'});
}
function resetBibleFlow(){
 activeBibleBook=null;activeBibleChapter=1;activeBibleData=null;setBibleStage('testamentStage');
 document.getElementById('bibleTitle').textContent='Scripture';
 document.getElementById('bibleVerses').innerHTML='<p class="loading">Choose a book and chapter to begin reading.</p>';
}
function clearBibleSearch(){
 const input=document.getElementById('bibleSearch'),results=document.getElementById('bibleSearchResults');
 if(input)input.value='';if(results){results.hidden=true;results.replaceChildren();}
}
function openBibleReference(reference){
 clearBibleSearch();
 const parts=String(reference||'').split(':'),name=parts[0]||'John';
 const meta=bibleBooks.find(book=>book[0]===name||book[1].toLowerCase()===name.toLowerCase());
 if(!meta){resetBibleFlow();return;}
 document.getElementById('bibleTestament').value=meta[2];fillBibleBooks();
 document.querySelector('.bible-picker-heading').hidden=true;document.getElementById('testamentTiles').hidden=true;document.getElementById('booksStage').hidden=true;document.getElementById('chaptersStage').hidden=true;
 loadBibleBook(meta[0],Math.max(1,Number(parts[1]||1)),parts[2]?Number(parts[2]):null,true);
}
function fillBibleChapters(){
 if(!activeBibleData)return;
 bibleChapterSelect.innerHTML=activeBibleData.chapters.map(ch=>'<option value="'+ch.number+'">Chapter '+ch.number+'</option>').join('');
 bibleChapterSelect.value=String(activeBibleChapter);
 document.getElementById('bibleChapterTiles').innerHTML=activeBibleData.chapters.map(ch=>'<button type="button" class="bible-chapter-tile" data-chapter="'+ch.number+'">'+ch.number+'</button>').join('');
 document.getElementById('chaptersStageTitle').textContent=bibleBooks.find(book=>book[0]===activeBibleBook)?.[1]||'Choose a chapter';
}
let bibleLoadToken=0;
function escapeBibleHTML(value=''){return String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));}
async function loadBibleBook(code,chapter=1,verseToFocus=null,openReader=false){
 clearBibleSearch();
 const meta=bibleBooks.find(book=>book[0]===code);if(!meta)return;
 const token=++bibleLoadToken;activeBibleBook=code;
 const title=document.getElementById('bibleTitle'),verses=document.getElementById('bibleVerses');
 title.textContent='Loading '+meta[1]+'…';verses.innerHTML='<p class="loading">Preparing scripture…</p>';
 try{
  if(!bibleCache[code]){
   const response=await fetch('../data/web-bible/'+encodeURIComponent(code)+'.json',{cache:'no-store'});
   if(!response.ok)throw new Error('Book not available');
   const data=await response.json();if(!Array.isArray(data.chapters)||!data.chapters.length)throw new Error('Book has no chapters');bibleCache[code]=data;
  }
  if(token!==bibleLoadToken)return;
  activeBibleData=bibleCache[code];document.getElementById('bibleTestament').value=meta[2];
  const chapterData=activeBibleData.chapters.find(item=>Number(item.number)===Number(chapter))||activeBibleData.chapters[0];
  activeBibleChapter=Number(chapterData.number);fillBibleBooks();fillBibleChapters();
  bibleBookSelect.value=code;bibleChapterSelect.value=String(activeBibleChapter);
  title.textContent=meta[1]+' '+activeBibleChapter;
  document.getElementById('biblePosition').textContent='Chapter '+activeBibleChapter+' of '+activeBibleData.chapters.length;
  document.getElementById('biblePrev').disabled=activeBibleChapter<=1;document.getElementById('bibleNext').disabled=activeBibleChapter>=activeBibleData.chapters.length;
  if(!Array.isArray(chapterData.verses))throw new Error('This chapter has no readable verse list');
  selectedBibleVerses.clear();
  verses.innerHTML=chapterData.verses.map((verse,index)=>{
   const number=escapeBibleHTML(bibleVerseNumber(verse,index)),text=escapeBibleHTML(bibleVerseText(verse));
   return '<span class="bible-verse" role="button" tabindex="0" aria-pressed="false" data-verse="'+number+'" id="bible-verse-'+number+'"><sup class="verse-number">'+number+'</sup><span class="verse-text">'+text+'</span></span>';
  }).join(' ');
  applyBibleHighlightsToDOM();
  const selectVerse=element=>{
   const verse=element.closest('.bible-verse');if(!verse)return;
   const key=code+':'+activeBibleChapter+':'+Number(verse.dataset.verse);
   if(selectedBibleVerses.has(key))selectedBibleVerses.delete(key);
   else selectedBibleVerses.set(key,{id:key,book:code,bookName:meta[1],chapter:activeBibleChapter,verse:Number(verse.dataset.verse),text:verse.querySelector('.verse-text')?.textContent||''});
   verse.classList.toggle('verse-selected',selectedBibleVerses.has(key));
   verse.setAttribute('aria-pressed',String(selectedBibleVerses.has(key)));
   updateBibleSelectionUI();
  };
  verses.onclick=event=>selectVerse(event.target);
  verses.onkeydown=event=>{
   if((event.key==='Enter'||event.key===' ')&&event.target.closest('.bible-verse')){event.preventDefault();selectVerse(event.target);}
  };
  document.querySelector('.bible-picker-heading').hidden=true;document.getElementById('testamentTiles').hidden=true;document.getElementById('booksStage').hidden=true;
  document.getElementById('chaptersStage').hidden=openReader;document.getElementById('bibleReader').hidden=!openReader;
  document.body.classList.toggle('scripture-reading',openReader);
  selectedBibleVerses.clear();updateBibleSelectionUI();
  if(verseToFocus){
   document.getElementById('bibleReader').hidden=false;document.getElementById('chaptersStage').hidden=true;document.body.classList.add('scripture-reading');
   const reader=document.getElementById('bibleReader');
    requestAnimationFrame(()=>requestAnimationFrame(()=>{const target=document.getElementById('bible-verse-'+Number(verseToFocus));if(!target||!reader)return;const targetRect=target.getBoundingClientRect(),readerRect=reader.getBoundingClientRect();reader.scrollTo({top:reader.scrollTop+targetRect.top-readerRect.top-(reader.clientHeight*0.34),behavior:'smooth'});target.classList.add('verse-focus-arrival');window.setTimeout(()=>target.classList.remove('verse-focus-arrival'),1800);}));
  }
  if(openReader||verseToFocus)startBibleReadingSession(meta[0],meta[1],activeBibleChapter,chapterData.verses.length,verseToFocus);
 }catch(error){
  if(token!==bibleLoadToken)return;
  title.textContent=meta[1]+' unavailable';verses.innerHTML='<p class="loading">This book could not load. Please check your connection and try again.</p>';console.error(error);
 }
}
document.getElementById('testamentTiles').addEventListener('click',event=>{
 const button=event.target.closest('[data-testament]');if(!button)return;
 clearBibleSearch();
 document.getElementById('bibleSearchResults').hidden=true;
 document.getElementById('bibleTestament').value=button.dataset.testament;
 activeBibleBook=null;fillBibleBooks();setBibleStage('booksStage');
},true);
document.getElementById('bibleBookTiles').addEventListener('click',event=>{
 const button=event.target.closest('[data-book]');if(!button)return;loadBibleBook(button.dataset.book,1,null,false);
});
document.getElementById('bibleChapterTiles').addEventListener('click',event=>{
 const button=event.target.closest('[data-chapter]');if(!button)return;loadBibleBook(activeBibleBook,Number(button.dataset.chapter),null,true);
});
document.querySelectorAll('[data-bible-back]').forEach(button=>button.addEventListener('click',()=>{
 const stage=button.dataset.bibleBack;
 if(stage==='testaments')setBibleStage('testamentStage');
 else if(stage==='books')setBibleStage('booksStage');
 else if(stage==='chapters')setBibleStage('chaptersStage');
}));
document.getElementById('biblePrev').addEventListener('click',()=>loadBibleBook(activeBibleBook,activeBibleChapter-1,null,true));
document.getElementById('bibleNext').addEventListener('click',()=>loadBibleBook(activeBibleBook,activeBibleChapter+1,null,true));
function normalizeBibleText(value=''){return value.toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’‘']/g,'').replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ');}
function resolveBibleReference(query){
 const cleaned=query.trim().replace(/[.]/g,':').replace(/\s*:\s*/g,':').replace(/\s+/g,' ');
 const match=cleaned.match(/^(.+?)\s+(\d+)(?::(\d+))?$/);if(!match)return null;
 const name=normalizeBibleText(match[1]);
 const aliases={'gen':'GEN','ex':'EXO','psalm':'PSA','ps':'PSA','song of songs':'SNG','song of solomon':'SNG','matt':'MAT','mk':'MRK','lk':'LUK','jn':'JHN','rom':'ROM','rev':'REV'};
 const meta=bibleBooks.find(b=>normalizeBibleText(b[1])===name||b[0].toLowerCase()===name||aliases[name]===b[0]);
 return meta?{meta,chapter:Number(match[2]),verse:match[3]?Number(match[3]):null}:null;
}
async function searchInBible(){
 const q=document.getElementById('bibleSearch').value.trim();const out=document.getElementById('bibleSearchResults');if(!q){out.hidden=true;return;}
 const ref=resolveBibleReference(q);
  if(ref){out.hidden=false;out.textContent='Opening '+ref.meta[1]+' '+ref.chapter+(ref.verse?':'+ref.verse:'')+'…';openBibleReference(ref.meta[0]+':'+ref.chapter+(ref.verse?':'+ref.verse:''));return;}
  const needle=normalizeBibleText(q);if(needle.length<2){out.hidden=false;out.textContent='Enter at least two letters to search the Bible.';return;}
 out.hidden=false;out.textContent='Searching all 66 books…';
 try{
  const books=await Promise.all(bibleBooks.map(async meta=>{
   if(!bibleCache[meta[0]]){
    const response=await fetch('../data/web-bible/'+encodeURIComponent(meta[0])+'.json');
    if(!response.ok)throw new Error('Could not load '+meta[1]);
    bibleCache[meta[0]]=await response.json();
   }
   return {meta,data:bibleCache[meta[0]]};
  }));
  const hits=[];
  for(const book of books){
   for(const chapter of book.data.chapters){
    for(let verseIndex=0;verseIndex<chapter.verses.length;verseIndex++){const verse=chapter.verses[verseIndex];
     const verseText=bibleVerseText(verse);if(normalizeBibleText(verseText).includes(needle)){hits.push({meta:book.meta,chapter:chapter.number,verse:bibleVerseNumber(verse,verseIndex),text:verseText});if(hits.length>=40)break;}
    }
    if(hits.length>=40)break;
   }
   if(hits.length>=40)break;
  }
  out.innerHTML=hits.length?'<strong>'+hits.length+(hits.length===40?'+':'')+' matching verses</strong>'+hits.map(hit=>'<button type="button" data-ref="'+hit.meta[0]+':'+hit.chapter+':'+hit.verse+'"><b>'+hit.meta[1]+' '+hit.chapter+':'+hit.verse+'</b><span>'+hit.text+'</span></button>').join(''):'No matches found. Try a different word or phrase.';
  out.querySelectorAll('[data-ref]').forEach(btn=>btn.addEventListener('click',()=>{
   const parts=btn.dataset.ref.split(':');const meta=bibleBooks.find(b=>b[0]===parts[0]);
   document.getElementById('bibleTestament').value=meta[2];fillBibleBooks();bibleBookSelect.value=meta[0];
   clearBibleSearch();loadBibleBook(meta[0],Number(parts[1]),Number(parts[2]),true);
  }));
 }catch(error){out.textContent='Search could not finish. Please check your connection and try again.';console.error(error);}
}
// Bible selections, brush highlights and saved scriptures are independent collections.
const BIBLE_HIGHLIGHTS_KEY='ped-talk-bible-highlights-v1';
const BIBLE_SAVED_SCRIPTURES_KEY='ped-talk-bible-saved-scriptures-v1';
let activeBibleHighlight='pink';
const selectedBibleVerses=new Map();
const bibleHighlightPalette=document.getElementById('bibleHighlightPalette');
const bibleHighlightsPanel=document.getElementById('bibleHighlightsPanel');
const bibleHighlightsList=document.getElementById('bibleHighlightsList');
const bibleHighlightsCount=document.getElementById('bibleHighlightsCount');
const bibleSavedPanel=document.getElementById('bibleSavedPanel');
const bibleSavedList=document.getElementById('bibleSavedList');
const bibleSavedCount=document.getElementById('bibleSavedCount');
const bibleSelectionActions=document.getElementById('bibleSelectionActions');
const bibleSelectionCount=document.getElementById('bibleSelectionCount');
const bibleHighlightButton=document.getElementById('bibleHighlightButton');
function readBibleCollection(key){try{const value=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(value)?value:[];}catch(error){return[];}}
function writeBibleCollection(key,items){try{localStorage.setItem(key,JSON.stringify(items));return true;}catch(error){alert('Your Bible collection could not be saved on this device.');return false;}}
function getBibleHighlights(){return readBibleCollection(BIBLE_HIGHLIGHTS_KEY);}
function saveBibleHighlights(items){return writeBibleCollection(BIBLE_HIGHLIGHTS_KEY,items);}
function getSavedBibleScriptures(){return readBibleCollection(BIBLE_SAVED_SCRIPTURES_KEY);}
function resolveSavedBibleTarget(item){
 if(!item||typeof item!=='object')return null;
 const parts=String(item.id||'').split(':');
 for(const candidate of [item.bookCode,item.book,parts[0],item.bookName]){
  if(candidate===undefined||candidate===null||String(candidate).trim()==='')continue;
  const value=String(candidate).trim();
  const meta=bibleBooks.find(book=>book[0]===value.toUpperCase()||normalizeBibleText(book[1])===normalizeBibleText(value));
  if(meta){
   const chapter=Number(item.chapter||parts[1]||1),verse=Number(item.verse||parts[2]||1);
   return {book:meta[0],testament:meta[2],chapter:Number.isFinite(chapter)&&chapter>0?chapter:1,verse:Number.isFinite(verse)&&verse>0?verse:1};
  }
 }
 return null;
}
function openSavedBibleItem(item){
 const target=resolveSavedBibleTarget(item);
 if(!target){console.warn('Saved Bible reference could not be resolved',item);return;}
 document.getElementById('bibleTestament').value=target.testament;
 showView('bible',null,true);
 loadBibleBook(target.book,target.chapter,target.verse,true);
}
function applyBibleHighlightsToDOM(){
 const saved=new Map(getBibleHighlights().map(item=>[item.id,item]));
 document.querySelectorAll('#bibleVerses .bible-verse').forEach(verse=>{
  const key=activeBibleBook+':'+activeBibleChapter+':'+Number(verse.dataset.verse),item=saved.get(key);
  verse.classList.toggle('verse-highlighted',!!item);
  if(item)verse.dataset.highlight=item.color;else delete verse.dataset.highlight;
 });
}
function updateBibleSelectionUI(){
 const count=selectedBibleVerses.size;
 bibleSelectionActions.hidden=count===0;
 bibleHighlightPalette.hidden=true;
 document.getElementById('bibleVerseCommentBox').hidden=true;
 bibleSelectionCount.textContent=count+' selected';
 document.getElementById('bibleSelectedVerse').textContent=count?'Choose an action below · '+count+' selected':'Tap a verse to select it';
}
function renderBibleHighlights(){
 const items=getBibleHighlights();bibleHighlightsCount.textContent=String(items.length);
 bibleHighlightsList.innerHTML=items.length?items.map(item=>'<article class="bible-saved-highlight"><button type="button" class="bible-saved-highlight-open" data-open-highlight="'+escapeBibleHTML(item.id)+'"><span class="saved-highlight-ref">'+escapeBibleHTML(item.bookName+' '+item.chapter+':'+item.verse)+'</span><span class="saved-highlight-text">'+escapeBibleHTML(item.text)+'</span><small><i class="saved-highlight-dot '+escapeBibleHTML(item.color)+'"></i> '+escapeBibleHTML(item.color.charAt(0).toUpperCase()+item.color.slice(1))+'</small></button><button type="button" class="bible-saved-highlight-delete" data-delete-highlight="'+escapeBibleHTML(item.id)+'" aria-label="Delete highlight">×</button></article>').join(''):'<p class="bible-highlights-empty">Your brush highlights will appear here.</p>';
}
function renderSavedBibleScriptures(){
 const items=getSavedBibleScriptures();bibleSavedCount.textContent=String(items.length);
 bibleSavedList.innerHTML=items.length?items.map(item=>'<article class="bible-saved-highlight"><button type="button" class="bible-saved-highlight-open" data-open-saved-scripture="'+escapeBibleHTML(item.id)+'"><span class="saved-highlight-ref">'+escapeBibleHTML(item.bookName+' '+item.chapter+':'+item.verse)+'</span><span class="saved-highlight-text">'+escapeBibleHTML(item.text)+'</span></button><button type="button" class="bible-saved-highlight-delete" data-delete-saved-scripture="'+escapeBibleHTML(item.id)+'" aria-label="Delete saved scripture">×</button></article>').join(''):'<p class="bible-highlights-empty">Your saved scriptures will appear here.</p>';
}
bibleHighlightButton?.addEventListener('click',()=>{
 if(!selectedBibleVerses.size)return;
 bibleHighlightPalette.hidden=false;
 bibleHighlightPalette.querySelectorAll('[data-highlight-color]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.highlightColor===activeBibleHighlight)));
});
bibleHighlightPalette?.addEventListener('click',event=>{
 const choice=event.target.closest('[data-highlight-color]');if(!choice||!selectedBibleVerses.size)return;
 activeBibleHighlight=choice.dataset.highlightColor;
 const existing=getBibleHighlights(),byId=new Map(existing.map(item=>[item.id,item]));
 selectedBibleVerses.forEach(verse=>byId.set(verse.id,{...verse,color:activeBibleHighlight}));
 if(!saveBibleHighlights([...byId.values()]))return;
 selectedBibleVerses.clear();applyBibleHighlightsToDOM();updateBibleSelectionUI();renderBibleHighlights();
 document.getElementById('bibleSelectedVerse').textContent='Brush highlight saved on the scripture';
});
document.getElementById('bibleSaveSelection')?.addEventListener('click',()=>{
 if(!selectedBibleVerses.size)return;
 const existing=getSavedBibleScriptures(),byId=new Map(existing.map(item=>[item.id,item]));
 selectedBibleVerses.forEach(verse=>byId.set(verse.id,verse));
 if(!writeBibleCollection(BIBLE_SAVED_SCRIPTURES_KEY,[...byId.values()]))return;
 selectedBibleVerses.clear();updateBibleSelectionUI();renderSavedBibleScriptures();
 document.getElementById('bibleSelectedVerse').textContent='Saved to Saved Scriptures';
});
const BIBLE_COMMENTS_KEY='ped-talk-bible-verse-comments-v1';
function getBibleVerseComments(){return readBibleCollection(BIBLE_COMMENTS_KEY);}
document.getElementById('bibleCommentSelection')?.addEventListener('click',()=>{
 if(!selectedBibleVerses.size)return;
 document.getElementById('bibleVerseCommentBox').hidden=false;
 document.getElementById('bibleVerseCommentInput').focus();
});
document.getElementById('bibleSaveComment')?.addEventListener('click',()=>{
 const note=document.getElementById('bibleVerseCommentInput').value.trim();if(!note||!selectedBibleVerses.size)return;
 const existing=getBibleVerseComments(),byId=new Map(existing.map(item=>[item.id,item]));
 selectedBibleVerses.forEach(verse=>{const prior=byId.get(verse.id)||{...verse,comments:[]};prior.comments=prior.comments||[];prior.comments.push({text:note,date:new Date().toISOString()});byId.set(verse.id,prior);});
 if(!writeBibleCollection(BIBLE_COMMENTS_KEY,[...byId.values()]))return;
 document.getElementById('bibleVerseCommentInput').value='';document.getElementById('bibleVerseCommentBox').hidden=true;renderBibleNotes();
 document.getElementById('bibleSelectedVerse').textContent='Comment saved with selected scripture';
});
function showBibleLibraryTab(tab){
 const panels={highlights:bibleHighlightsPanel,saved:bibleSavedPanel,notes:document.getElementById('bibleNotesPanel')};
 Object.entries(panels).forEach(([key,panel])=>panel.hidden=key!==tab);
 const ids={highlights:'bibleHighlightsToggle',saved:'bibleSavedToggle',notes:'bibleNotesToggle'};
 document.querySelectorAll('#bibleLibraryView .bible-library-tabs button').forEach(button=>button.classList.toggle('active',button.id===ids[tab]));
 if(tab==='highlights')renderBibleHighlights();if(tab==='saved')renderSavedBibleScriptures();if(tab==='notes')renderBibleNotes();
}
document.getElementById('bibleLibraryToggle')?.addEventListener('click',()=>{renderBibleHighlights();renderSavedBibleScriptures();renderBibleNotes();showBibleLibraryTab('saved');showView('bible-library');});
document.getElementById('bibleLibraryReturn')?.addEventListener('click',()=>showView('bible',null,true));
document.getElementById('bibleHighlightsToggle')?.addEventListener('click',()=>showBibleLibraryTab('highlights'));
document.getElementById('bibleSavedToggle')?.addEventListener('click',()=>showBibleLibraryTab('saved'));
function renderBibleNotes(){
 const list=document.getElementById('bibleNotesList'),items=getBibleVerseComments();
 const notes=items.flatMap(item=>(item.comments||[]).map((comment,index)=>({...comment,id:item.id,bookName:item.bookName,chapter:item.chapter,verse:item.verse,noteIndex:index}))).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
 list.innerHTML=notes.length?notes.map(note=>'<article class="bible-saved-highlight"><div class="bible-saved-highlight-open"><span class="saved-highlight-ref">'+escapeBibleHTML(note.bookName+' '+note.chapter+':'+note.verse)+'</span><span class="saved-highlight-text">'+escapeBibleHTML(note.text)+'</span></div><button type="button" class="bible-saved-highlight-delete" data-delete-note="'+escapeBibleHTML(note.id)+'" data-note-index="'+note.noteIndex+'" aria-label="Delete note">×</button></article>').join(''):'<p class="bible-highlights-empty">Your scripture comments will appear here.</p>';
}
document.getElementById('bibleNotesToggle')?.addEventListener('click',()=>showBibleLibraryTab('notes'));
document.getElementById('bibleNotesList')?.addEventListener('click',event=>{
 const remove=event.target.closest('[data-delete-note]');if(!remove)return;
 const items=getBibleVerseComments(),item=items.find(entry=>entry.id===remove.dataset.deleteNote);if(!item)return;
 item.comments.splice(Number(remove.dataset.noteIndex),1);writeBibleCollection(BIBLE_COMMENTS_KEY,items.filter(entry=>entry.comments.length));renderBibleNotes();
});
bibleHighlightsList?.addEventListener('click',event=>{
 const remove=event.target.closest('[data-delete-highlight]');
 if(remove){saveBibleHighlights(getBibleHighlights().filter(item=>item.id!==remove.dataset.deleteHighlight));renderBibleHighlights();applyBibleHighlightsToDOM();return;}
 const open=event.target.closest('[data-open-highlight]');if(!open)return;
 const item=getBibleHighlights().find(saved=>saved.id===open.dataset.openHighlight);if(!item)return;
 openSavedBibleItem(item);
});
bibleSavedList?.addEventListener('click',event=>{
 const remove=event.target.closest('[data-delete-saved-scripture]');
 if(remove){writeBibleCollection(BIBLE_SAVED_SCRIPTURES_KEY,getSavedBibleScriptures().filter(item=>item.id!==remove.dataset.deleteSavedScripture));renderSavedBibleScriptures();return;}
 const open=event.target.closest('[data-open-saved-scripture]');if(!open)return;
 const item=getSavedBibleScriptures().find(saved=>saved.id===open.dataset.openSavedScripture);if(!item)return;
 openSavedBibleItem(item);
});
renderBibleHighlights();renderSavedBibleScriptures();
document.getElementById('bibleSearchButton').addEventListener('click',searchInBible);
document.getElementById('bibleSearch').addEventListener('keydown',event=>{if(event.key==='Enter')searchInBible();});
resetBibleFlow();
const bibleModeButton=document.getElementById('bibleModeToggle'),bibleSunIcon=document.getElementById('bibleSunIcon'),bibleMoonIcon=document.getElementById('bibleMoonIcon');
function setBibleMode(mode){
 const dark=mode==='dark';/* Theme styling is selected only by html[data-theme]. */
 if(bibleSunIcon)bibleSunIcon.hidden=dark;if(bibleMoonIcon)bibleMoonIcon.hidden=!dark;
 if(bibleModeButton){bibleModeButton.setAttribute('aria-label',dark?'Switch the whole app to light mode':'Switch the whole app to dark mode');bibleModeButton.title=dark?'Switch the whole app to light mode':'Switch the whole app to dark mode';}
}
/* Initial appearance is applied by the shared theme module below. */
bibleModeButton?.addEventListener('click',()=>window.toggleTheme?.());
document.querySelectorAll('.bible-home').forEach(button=>button.addEventListener('click',event=>{event.preventDefault();showView('home',null,false,{history:'push'});}));
document.querySelectorAll('[data-show-view]').forEach(button=>button.addEventListener('click',()=>showView(button.dataset.showView)));
document.querySelectorAll('[data-view="explore-bible"],[data-view="status"]:not(.bottom-nav button),[data-view="home"]:not(.bottom-nav button),[data-view="episodes"]:not(.bottom-nav button)').forEach(button=>button.addEventListener('click',event=>{event.preventDefault();showView(button.dataset.view||'home');}));
const exploreHomeTile=document.querySelector('.explore-promo');
if(exploreHomeTile){exploreHomeTile.tabIndex=0;exploreHomeTile.setAttribute('role','button');exploreHomeTile.setAttribute('aria-label','Explore Bible stories and history');exploreHomeTile.addEventListener('click',()=>showView('explore-bible'));exploreHomeTile.addEventListener('keydown',event=>{if(event.target===exploreHomeTile&&(event.key==='Enter'||event.key===' ')){event.preventDefault();showView('explore-bible');}});}
const readingHomeTile=document.querySelector('.reading-stats-promo');
if(readingHomeTile){readingHomeTile.tabIndex=0;readingHomeTile.setAttribute('role','button');readingHomeTile.setAttribute('aria-label','Open reading statistics');readingHomeTile.addEventListener('click',()=>showView('reading-stats'));readingHomeTile.addEventListener('keydown',event=>{if(event.target===readingHomeTile&&(event.key==='Enter'||event.key===' ')){event.preventDefault();showView('reading-stats');}});}

document.getElementById('bibleReaderHome')?.addEventListener('click',()=>showView('home',null,false,{history:'replace'}));
document.querySelectorAll('.reading-stats-open,[data-reading-home]').forEach(button=>button.addEventListener('click',()=>showView(button.hasAttribute('data-reading-home')?'home':'reading-stats')));


/* PED-Talk appearance controller: the html data attributes are the only resolved-theme source. */
const APP_THEME_KEY='pedtalk-theme';
const APP_THEME_ASSETS={
 light:{giftOfHope:'../assets/gift-of-hope-day.svg',voiceOfHealing:'../assets/voice-of-healing.jpg'},
 dark:{giftOfHope:'../assets/gift-of-hope-sky.svg',voiceOfHealing:'../assets/voice-of-healing.jpg'}
};
const PED_PROFILE_KEY='pedtalk-user-profile-v1';
const PED_LANGUAGE_KEY='pedtalk-language-v1';
const pedOnboarding=document.getElementById('pedOnboarding');
const pedOnboardingForm=document.getElementById('pedOnboardingForm');
const pedOnboardingSteps=[...document.querySelectorAll('[data-onboarding-step]')];
const pedOnboardingDots=[...document.querySelectorAll('.ped-onboarding-progress span')];
const pedOnboardingError=document.getElementById('pedOnboardingError');
const pedNameInput=document.getElementById('pedUserName');
const pedAgeInput=document.getElementById('pedUserAge');
const pedGreeting=document.getElementById('pedGreeting');
const settingsOrbit=document.getElementById('settingsOrbit');
// Keep the Settings hub outside the scrolling/transformed header so fixed positioning remains viewport-relative.
if(settingsOrbit&&settingsOrbit.parentElement!==document.body)document.body.appendChild(settingsOrbit);
const settingsOrbitButton=document.getElementById('appSettingsButton');
function syncPedTalkProfileHeader(){
 const profile=(()=>{try{return JSON.parse(localStorage.getItem('pedtalk-profile-v2')||'null')||JSON.parse(localStorage.getItem('pedtalk-user-profile-v1')||'null')||{};}catch(error){return {};}})();
 const name=String(profile.name||profile.displayName||'Listener').trim()||'Listener';
 const nameNode=document.getElementById('pedtalkProfileName');
 const initialNode=document.getElementById('pedtalkProfileInitial');
 if(nameNode)nameNode.textContent=name;
 if(initialNode)initialNode.textContent=Array.from(name)[0].toLocaleUpperCase();
}
syncPedTalkProfileHeader();
// Profile/streak trigger is handled by the isolated profile-streak module.
window.addEventListener('storage',event=>{if(!event.key||event.key==='pedtalk-profile-v2'||event.key==='pedtalk-user-profile-v1')syncPedTalkProfileHeader();});

const settingsThemeButton=document.getElementById('settingsThemeButton');
const settingsOrbitShortcuts=[document.getElementById('appShareButton'),document.getElementById('appNotificationButton'),settingsThemeButton].filter(Boolean);
function setSettingsOrbitShortcutsVisible(visible){settingsOrbitShortcuts.forEach(button=>{if(visible){button.style.setProperty('visibility','visible','important');button.style.setProperty('opacity','1','important');button.style.setProperty('pointer-events','auto','important');}else{button.style.removeProperty('visibility');button.style.removeProperty('opacity');button.style.removeProperty('pointer-events');}});}
settingsOrbitButton?.setAttribute('aria-expanded','false');
settingsOrbitButton?.setAttribute('aria-expanded','false');
window.addEventListener('scroll',()=>{settingsOrbit?.classList.toggle('is-scrolled',window.scrollY>12);if(window.scrollY>12&&!settingsOrbit?.classList.contains('is-open'))settingsOrbit?.classList.remove('is-peek');},{passive:true});
document.addEventListener('pointerdown',event=>{
 if(!settingsOrbit?.classList.contains('is-open'))return;
 if(settingsOrbit.contains(event.target))return;
 settingsOrbit.classList.remove('is-open','is-peek');
 setSettingsOrbitShortcutsVisible(false);
 settingsOrbitButton?.setAttribute('aria-expanded','false');
},true);
function syncSettingsThemeButton(){if(!settingsThemeButton)return;const dark=document.documentElement.getAttribute('data-theme')==='dark';settingsThemeButton.setAttribute('aria-label',dark?'Switch to light theme':'Switch to dark theme');settingsThemeButton.title=dark?'Switch to light theme':'Switch to dark theme';settingsThemeButton.innerHTML=dark?'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 15.2A8.5 8.5 0 0 1 8.8 3.5 8.7 8.7 0 1 0 20.5 15.2Z"/></svg>';}
settingsThemeButton?.addEventListener('click',()=>{toggleTheme();syncSettingsThemeButton();settingsOrbit?.classList.remove('is-open','is-peek');settingsOrbitButton?.setAttribute('aria-expanded','false');});
document.addEventListener('pedtheme',syncSettingsThemeButton);
syncSettingsThemeButton();
function syncStatusProfile(){const profile=readPedProfile();const initial=(profile?.name||'').trim().charAt(0).toLocaleUpperCase();const target=document.getElementById('statusProfileInitial');if(target)target.textContent=initial||'•';const ring=document.getElementById('statusProfileRing');if(ring)ring.setAttribute('aria-label',profile?.name?`Profile for ${profile.name}`:'Your profile');}
syncStatusProfile();

let pedOnboardingStep=0;
function readPedProfile(){try{const onboarding=JSON.parse(localStorage.getItem('pedtalk-profile-v2')||'null');if(onboarding&&typeof onboarding.name==='string'&&onboarding.name.trim())return onboarding;const existing=JSON.parse(localStorage.getItem(PED_PROFILE_KEY)||'null');return existing&&typeof existing.name==='string'?existing:null;}catch(error){return null;}}
function showPedOnboardingStep(index){pedOnboardingStep=Math.max(0,Math.min(2,index));pedOnboardingSteps.forEach((step,i)=>{step.hidden=i!==pedOnboardingStep;});pedOnboardingDots.forEach((dot,i)=>dot.classList.toggle('active',i<=pedOnboardingStep));pedOnboardingError.hidden=true;const focus=pedOnboardingSteps[pedOnboardingStep]?.querySelector('input,select,button');focus?.focus({preventScroll:true});}
let pedGreetingName='';let pedGreetingClockStarted=false;function updatePedGreeting(){if(!pedGreeting)return;const hour=new Date().getHours();const greeting=hour<12?'Good morning 🌄':hour<17?'Good afternoon':hour<21?'Good evening':'Good night 🌙';pedGreeting.textContent=pedGreetingName?`${greeting}, ${pedGreetingName}`:greeting;pedGreeting.hidden=false;pedGreeting.classList.remove('is-leaving');}function showPedGreeting(name){if(!pedGreeting)return;pedGreetingName=(name||'').trim();updatePedGreeting();if(!pedGreetingClockStarted){pedGreetingClockStarted=true;window.setInterval(updatePedGreeting,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)updatePedGreeting();});}}
function finishPedOnboarding(){const profile=readPedProfile();if(profile?.name&&(!!profile.ageGroup||(profile.age!==undefined&&Number.isFinite(Number(profile.age))))){if(pedOnboarding)pedOnboarding.hidden=true;document.body.classList.remove('ped-onboarding-open');showPedGreeting(profile.name);syncPedTalkProfileHeader();syncStatusProfile();return true;}return false;}
function hasSavedPedTalkAccount(){try{return Object.keys(localStorage).some(key=>{if(!/^sb-.+-auth-token$/.test(key))return false;const stored=JSON.parse(localStorage.getItem(key)||'null');return !!(stored?.user||stored?.currentSession?.user);});}catch(error){return false;}}
if(!finishPedOnboarding()&&pedOnboarding){if(hasSavedPedTalkAccount()){pedOnboarding.hidden=true;document.body.classList.remove('ped-onboarding-open');}else{pedOnboarding.hidden=false;document.body.classList.add('ped-onboarding-open');showPedOnboardingStep(0);}}
window.addEventListener('pedtalk:profile-updated',()=>{if(finishPedOnboarding()){syncStatusProfile();}});
document.querySelectorAll('[data-onboarding-next]').forEach(button=>button.addEventListener('click',()=>{const step=pedOnboardingSteps[pedOnboardingStep];const field=step?.querySelector('input');if(field&&!field.checkValidity()){field.reportValidity();return;}if(pedOnboardingStep===0&&!field.value.trim()){field.focus();return;}if(pedOnboardingStep===1){const age=Number(field.value);if(!Number.isInteger(age)||age<1||age>120){field.setCustomValidity('Enter an age between 1 and 120.');field.reportValidity();field.setCustomValidity('');return;}}showPedOnboardingStep(pedOnboardingStep+1);}));
pedOnboardingForm?.addEventListener('submit',event=>{event.preventDefault();const name=pedNameInput?.value.trim()||'';const age=Number(pedAgeInput?.value);const language=document.getElementById('pedOnboardingLanguage')?.value||'en-GB';if(!name||!Number.isInteger(age)||age<1||age>120){pedOnboardingError.textContent='Please enter your name and a valid age.';pedOnboardingError.hidden=false;return;}try{localStorage.setItem(PED_PROFILE_KEY,JSON.stringify({name,age,createdAt:new Date().toISOString()}));localStorage.setItem(PED_LANGUAGE_KEY,language);}catch(error){pedOnboardingError.textContent='Your browser could not save these details. Please allow local storage and try again.';pedOnboardingError.hidden=false;return;}if(pedOnboarding)pedOnboarding.hidden=true;document.body.classList.remove('ped-onboarding-open');showPedGreeting(name);syncStatusProfile();});
const pedLanguageSelect=document.getElementById('appLanguageSelect');
if(pedLanguageSelect){try{pedLanguageSelect.value=localStorage.getItem(PED_LANGUAGE_KEY)||'en-GB';}catch(error){pedLanguageSelect.value='en-GB';}pedLanguageSelect.addEventListener('change',()=>{try{localStorage.setItem(PED_LANGUAGE_KEY,pedLanguageSelect.value);}catch(error){}});}
const pedTopbar=document.getElementById('appTopbar');
const pedBottomNav=document.querySelector('.bottom-nav');
let pedLastScrollY=window.scrollY||0;let pedScrollFrame=false;
function updatePedChrome(){const current=window.scrollY||0;const previous=pedLastScrollY;const delta=current-previous;if(Math.abs(delta)>4){if(current<36||delta<0){document.body.classList.remove('ped-chrome-away');if(previous>=36&&current<36&&delta<0){const profile=readPedProfile();if(profile?.name)showPedGreeting(profile.name);}}else if(delta>0&&current>90){document.body.classList.add('ped-chrome-away');}}pedLastScrollY=current;pedScrollFrame=false;}
window.addEventListener('scroll',()=>{if(!pedScrollFrame){pedScrollFrame=true;window.requestAnimationFrame(updatePedChrome);}},{passive:true});
window.addEventListener('pageshow',()=>{pedLastScrollY=window.scrollY||0;document.body.classList.remove('ped-chrome-away');});
const appSettingsModal=document.getElementById('appSettingsModal');
const appThemeButtons=[...document.querySelectorAll('[data-app-theme]')];
const themeRoot=document.documentElement;
function getTheme(){return themeRoot.getAttribute('data-theme')==='dark'?'dark':'light';}
function getThemeMode(){const mode=themeRoot.getAttribute('data-theme-mode');return ['light','dark','system'].includes(mode)?mode:'system';}
function setTheme(mode){
 const choice=['light','dark','system'].includes(mode)?mode:'system';
 const dark=choice==='dark'||(choice==='system'&&!!window.matchMedia?.('(prefers-color-scheme: dark)').matches);
 const effective=dark?'dark':'light';
 themeRoot.setAttribute('data-theme',effective);
 themeRoot.setAttribute('data-theme-mode',choice);
 /* Keep legacy page-level theme selectors in sync with the shared theme controller. */
 document.body?.classList.toggle('app-light',effective==='light');
 document.body?.classList.toggle('app-dark',effective==='dark');
 themeRoot.style.colorScheme=effective;
 try{localStorage.setItem(APP_THEME_KEY,choice);}catch(error){}
 const meta=document.querySelector('meta[name="theme-color"]');
 if(meta)meta.content=effective==='dark'?'#0A0E0C':'#F7F3EA';
 document.dispatchEvent(new CustomEvent('pedtheme',{detail:{mode:choice,theme:effective}}));
 return effective;
}
function toggleTheme(){return setTheme(getTheme()==='dark'?'light':'dark');}
window.getTheme=getTheme;
window.getThemeMode=getThemeMode;
window.setTheme=setTheme;
window.toggleTheme=toggleTheme;
window.applyAppTheme=setTheme;
/* One-time migration of the legacy preference key. */
try{
 if(localStorage.getItem(APP_THEME_KEY)===null){
  const legacy=localStorage.getItem('ped-talk-app-theme-v2')||localStorage.getItem('theme');
  if(['light','dark','system'].includes(legacy))localStorage.setItem(APP_THEME_KEY,legacy);
 }
 localStorage.removeItem('ped-talk-app-theme-v2');
 if(['light','dark','system'].includes(localStorage.getItem('theme')))localStorage.removeItem('theme');
}catch(error){}
function refreshThemeDependents(event){
 const effective=event?.detail?.theme||getTheme();
 const choice=event?.detail?.mode||getThemeMode();
 const assets=APP_THEME_ASSETS[effective];
 document.querySelectorAll('.dwoop-card-expanded').forEach(card=>card.classList.toggle('dwoop-light',effective==='light'));
 themeRoot.style.setProperty('--gift-of-hope-image','url("'+assets.giftOfHope+'")');
 themeRoot.style.setProperty('--voice-of-healing-image','url("'+assets.voiceOfHealing+'")');
 themeRoot.style.setProperty('--voice-of-healing-filter',effective==='light'?'brightness(1.2) saturate(1.08) contrast(1.02)':'brightness(.96) saturate(.98) contrast(1.05)');
 const voiceImage=document.querySelector('.app-showcase-voice>img');
 if(voiceImage&&voiceImage.getAttribute('src')!==assets.voiceOfHealing){voiceImage.setAttribute('src',assets.voiceOfHealing);voiceImage.alt=effective==='light'?'A moment of comfort and care in warm natural light':'A person speaking into a microphone in a quiet recording studio';}
 if(typeof setBibleMode==='function')setBibleMode(effective);
 appThemeButtons.forEach(button=>{const active=button.dataset.appTheme===choice;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));});
 document.querySelectorAll('[data-theme-toggle-icon]').forEach(icon=>{
  icon.innerHTML=effective==='dark'?'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.2 15.2A8.5 8.5 0 0 1 8.8 3.8 8.6 8.6 0 1 0 20.2 15.2Z"/><path d="m17.5 3 .6 1.6 1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z"/></svg>';
  icon.setAttribute('aria-label',effective==='dark'?'Switch to light mode':'Switch to dark mode');
 });
 window.PEDDevotional?.sync();
}
document.addEventListener('pedtheme',refreshThemeDependents);
function readSavedTheme(){let mode='system';try{const saved=localStorage.getItem(APP_THEME_KEY);if(['light','dark','system'].includes(saved))mode=saved;}catch(error){}setTheme(mode);}
const systemThemeQuery=window.matchMedia?.('(prefers-color-scheme: dark)');
const onSystemThemeChange=()=>{if(getThemeMode()==='system')setTheme('system');};
if(systemThemeQuery?.addEventListener)systemThemeQuery.addEventListener('change',onSystemThemeChange);
else systemThemeQuery?.addListener?.(onSystemThemeChange);
window.addEventListener('storage',event=>{if(event.key===APP_THEME_KEY||event.key===null)readSavedTheme();});
window.addEventListener('pageshow',event=>{if(event.persisted)readSavedTheme();});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')readSavedTheme();});
appThemeButtons.forEach(button=>button.addEventListener('click',()=>setTheme(button.dataset.appTheme)));
/* Re-apply the already-resolved early-head value; never override it from a URL. */
setTheme(getThemeMode());
requestAnimationFrame(()=>requestAnimationFrame(()=>themeRoot.classList.remove('no-theme-transition')));

function openAppSettings(){
 if(!appSettingsModal||!appSettingsModal.hidden)return;
 if(pedLanguageSelect){try{pedLanguageSelect.value=localStorage.getItem(PED_LANGUAGE_KEY)||'en-GB';}catch(error){pedLanguageSelect.value='en-GB';}}
 pushOverlayHistory('settings');appSettingsModal.hidden=false;document.body.classList.add('settings-open');
 document.getElementById('settingsHome')?.focus({preventScroll:true});window.PEDShowcase?.pause();window.PEDDevotional?.sync();
}
document.getElementById('statusProfileRing')?.addEventListener('click',event=>{event.preventDefault();openAppSettings();});
document.getElementById('appSettingsButton')?.addEventListener('click',event=>{
 event.preventDefault();event.stopPropagation();
 const isOpen=settingsOrbit?.classList.contains('is-open');
 if(isOpen){
  settingsOrbit?.classList.remove('is-open','is-peek');
  setSettingsOrbitShortcutsVisible(false);
  settingsOrbitButton?.setAttribute('aria-expanded','false');
  return;
 }
 settingsOrbit?.classList.add('is-open','is-peek');
 setSettingsOrbitShortcutsVisible(true);
 settingsOrbitButton?.setAttribute('aria-expanded','true');
});
function closeAppSettings(fromHistory=false){
 if(!appSettingsModal||appSettingsModal.hidden)return;
 if(!fromHistory&&window.history?.state?.overlay==='settings'){window.history.back();return;}
 appSettingsModal.hidden=true;document.body.classList.remove('settings-open');
 document.getElementById('appSettingsButton')?.focus({preventScroll:true});window.PEDShowcase?.resume();window.PEDDevotional?.sync();
}
function settingsNavigateHome(event){
 event?.preventDefault();event?.stopPropagation();
 if(!appSettingsModal)return;
 if(!appSettingsModal.hidden)closeAppSettings(true);
 if(window.history)window.history.replaceState({pedTalkApp:true,view:'home'},'',window.location.href);
 showView('home',null,false,{history:'none',restoreFocus:true});
 window.PEDShowcase?.resume();window.PEDDevotional?.sync();
}
document.getElementById('settingsHome')?.addEventListener('click',settingsNavigateHome);
appSettingsModal?.addEventListener('click',event=>{if(event.target===appSettingsModal)closeAppSettings();});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&appSettingsModal&&!appSettingsModal.hidden)closeAppSettings();});
appThemeButtons.forEach(button=>button.addEventListener('click',()=>applyAppTheme(button.dataset.appTheme)));
document.getElementById('subscriptionEntry')?.addEventListener('click',()=>{const note=document.getElementById('subscriptionNotice');const entry=document.getElementById('subscriptionEntry');if(note&&entry){note.hidden=false;note.innerHTML='<strong>Subscription information</strong><br>Membership options and secure payment will appear here when the subscription service is activated. No payment is taken at this stage.';note.setAttribute('role','status');note.scrollIntoView({block:'nearest',behavior:'smooth'});entry.setAttribute('aria-expanded','true');}});

// Gift of Hope: one stable scripture per calendar day. The sequence advances
// once at the local day boundary and holds the latest available verse thereafter.
const hopeModal=document.getElementById('hopeModal'),giftVerse=document.getElementById('giftVerse'),giftReference=document.getElementById('giftReference'),modalDevotional=document.getElementById('modalGiftDevotional');
const hopeCard=document.querySelector('.hope-card'),giftDevotional=document.getElementById('giftDevotional'),giftVerseLabel=document.getElementById('giftVerseLabel');
const dailyScriptures=[
 {label:"TODAY'S SCRIPTURE",text:'“For God so loved the world, that he gave his one and only Son, that whoever believes in him should not perish, but have eternal life.”',reference:'John 3:16 · World English Bible',bible:'John:3:16'},
 {label:"TODAY'S SCRIPTURE",text:'“He who overcomes, I will give to him to sit down with me on my throne, as I also overcame, and sat down with my Father on his throne.”',reference:'Revelation 3:21 · World English Bible',bible:'REV:3:21'}
];
const amazingGraceStage={label:'AMAZING GRACE',text:'“Amazing grace! how sweet the sound, that saved a wretch like me! I once was lost, but now am found; was blind, but now I see.” Grace meets us in our weakness, carries us through every trial, and leads us home in hope.',reference:'John Newton · Amazing Grace (public-domain hymn)',bible:null};
const devotionalStartDate=new Date(2026,10,12);
function getDailyScripture(){
 const now=new Date(),today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
 const elapsed=Math.max(0,Math.floor((today-devotionalStartDate)/86400000));
 return dailyScriptures[Math.min(elapsed,dailyScriptures.length-1)];
}
let hopeGraceRevealed=false;
function renderDevotionalStage(){
 const stage=getDailyScripture();
 if(giftVerseLabel)giftVerseLabel.textContent=stage.label;
 if(giftVerse)giftVerse.textContent=stage.text;
 if(giftReference)giftReference.textContent=stage.reference;
 const modalLabel=document.getElementById('modalGiftVerseLabel'),modalVerse=document.getElementById('modalGiftVerse'),modalRef=document.getElementById('modalGiftReference'),modalLink=document.getElementById('hopeModalBibleLink');
 const expandedStage=hopeGraceRevealed?amazingGraceStage:stage;
 if(modalLabel)modalLabel.textContent=expandedStage.label;
 if(modalVerse)modalVerse.textContent=expandedStage.text;
 if(modalRef)modalRef.textContent=expandedStage.reference;
 if(modalLink){modalLink.hidden=!stage.bible||hopeGraceRevealed;if(stage.bible&&!hopeGraceRevealed)modalLink.dataset.openBible=stage.bible;else modalLink.removeAttribute('data-open-bible');}
 hopeModal?.classList.toggle('is-grace-revealed',hopeGraceRevealed);
}
function pauseDevotional(){giftDevotional?.classList.remove('is-leaving','is-entering');modalDevotional?.classList.remove('is-leaving','is-entering');}
function scheduleDevotional(){}
function advanceDevotional(){renderDevotionalStage();}
renderDevotionalStage();
function revealAmazingGrace(){
 if(hopeGraceRevealed||!hopeModal)return;
 hopeModal.classList.add('is-stage-transitioning');
 const reduceMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 window.setTimeout(()=>{
  hopeGraceRevealed=true;
  renderDevotionalStage();
  requestAnimationFrame(()=>requestAnimationFrame(()=>hopeModal.classList.remove('is-stage-transitioning')));
 },reduceMotion?30:260);
}
window.PEDDevotional={sync:renderDevotionalStage,get phase(){return 'scripture';}};
function openGiftHope(){
 hopeGraceRevealed=false;
 hopeModal.dataset.presentation='expanded';
 if(!hopeModal||!homeView||!giftVerse||!giftVerseLabel||!giftReference){
  console.error('Gift of Hope could not open: required devotional elements are missing.');
  return;
 }
 if(!getDailyScripture()){
  console.error('Gift of Hope could not open: devotional stage data is unavailable.');
  return;
 }
 renderDevotionalStage();
 renderHopeComments();
 showView('hope');
 const panel=hopeModal.querySelector('.hope-modal-panel');
 const title=document.getElementById('hopeModalTitle');
 if(panel)panel.scrollTop=0;
 requestAnimationFrame(()=>{
  if(!hopeModal.hidden)return;
  if(panel)panel.scrollTop=0;
  title?.focus({preventScroll:true});
 });
}
if(hopeCard){
 hopeCard.setAttribute('tabindex','0');hopeCard.setAttribute('role','button');hopeCard.setAttribute('aria-label','Open Gift of Hope');
 hopeCard.addEventListener('click',event=>{if(event.target.closest('a,button'))return;openGiftHope();});
 hopeCard.addEventListener('keydown',event=>{if(event.target===hopeCard&&(event.key==='Enter'||event.key===' ')){event.preventDefault();openGiftHope();}});
}
function closeHope(){if(window.history?.state?.pedTalkApp&&window.history.state.view==='hope'){window.history.back();return;}showView('home',null,false,{history:'replace',restoreFocus:true});}
hopeModal.addEventListener('click',event=>{if(event.target===hopeModal)closeHope();});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!hopeModal.hidden)closeHope();});
let hopeSwipeStart=null;
let hopeSwipeHandledAt=0;
hopeModal.querySelector('.hope-modal-panel')?.addEventListener('pointerdown',event=>{if(event.pointerType==='mouse'&&event.button!==0)return;hopeSwipeStart={y:event.clientY,x:event.clientX,scrollTop:event.currentTarget.scrollTop,target:event.target};},{passive:true});
hopeModal.querySelector('.hope-modal-panel')?.addEventListener('pointerup',event=>{if(!hopeSwipeStart)return;const start=hopeSwipeStart;hopeSwipeStart=null;if(start.scrollTop>2||start.target.closest('button,a,summary,input,textarea,select'))return;const dy=event.clientY-start.y,dx=event.clientX-start.x;if(Math.abs(dy)>88&&Math.abs(dy)>Math.abs(dx)*1.25){hopeSwipeHandledAt=Date.now();if(dy<0&&!hopeGraceRevealed){revealAmazingGrace();}else closeHope();}},{passive:true});
let hopeTouchStart=null;
hopeModal.querySelector('.hope-modal-panel')?.addEventListener('touchstart',event=>{const t=event.changedTouches[0];if(t)hopeTouchStart={x:t.clientX,y:t.clientY,scrollTop:event.currentTarget.scrollTop,target:event.target};},{passive:true});
hopeModal.querySelector('.hope-modal-panel')?.addEventListener('touchend',event=>{if(Date.now()-hopeSwipeHandledAt<500)return;if(!hopeTouchStart)return;const t=event.changedTouches[0],start=hopeTouchStart;hopeTouchStart=null;if(!t||start.scrollTop>2||start.target.closest('button,a,summary,input,textarea,select'))return;const dx=t.clientX-start.x,dy=t.clientY-start.y;if(Math.abs(dy)>88&&Math.abs(dy)>Math.abs(dx)*1.25){if(dy<0&&!hopeGraceRevealed){revealAmazingGrace();}else closeHope();}},{passive:true});
const likeButton=document.getElementById('hopeLike'),likeKey='ped-talk-gift-hope-liked';
function safeStorageGet(key,fallback=null){try{const value=localStorage.getItem(key);return value===null?fallback:value;}catch(error){return fallback;}}
function safeStorageSet(key,value){try{localStorage.setItem(key,value);return true;}catch(error){return false;}}
function syncHopeLike(){const liked=safeStorageGet(likeKey)==='true';likeButton.setAttribute('aria-pressed',String(liked));likeButton.innerHTML=(liked?'♥':'♡')+' <span>'+(liked?'Liked':'Like')+'</span>';}
likeButton.addEventListener('click',()=>{safeStorageSet(likeKey,likeButton.getAttribute('aria-pressed')!=='true'?'true':'false');syncHopeLike();});syncHopeLike();
const commentsKey='ped-talk-gift-hope-comments';
function getHopeComments(){try{const parsed=JSON.parse(safeStorageGet(commentsKey,'[]'));return Array.isArray(parsed)?parsed:[];}catch(error){return[];}}
function renderHopeComments(){const list=document.getElementById('hopeCommentList');if(!list)return;const comments=getHopeComments();list.innerHTML=comments.length?comments.map(item=>'<article class="hope-comment"><p>'+String(item.text||'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]))+'</p><small>'+new Date(item.date).toLocaleString()+'</small></article>').join(''):'<p class="empty">Be the first to share a thought.</p>';}
document.getElementById('hopeCommentToggle').addEventListener('click',()=>{const panel=document.getElementById('hopeComments'),button=document.getElementById('hopeCommentToggle');panel.hidden=!panel.hidden;button.setAttribute('aria-expanded',String(!panel.hidden));if(!panel.hidden){renderHopeComments();panel.scrollIntoView({block:'nearest',behavior:'smooth'});}});
document.getElementById('hopeCommentForm').addEventListener('submit',event=>{event.preventDefault();const input=document.getElementById('hopeCommentInput'),value=input.value.trim();if(!value)return;const comments=getHopeComments();comments.unshift({text:value,date:new Date().toISOString()});if(!safeStorageSet(commentsKey,JSON.stringify(comments.slice(0,100)))){alert('Comments cannot be saved on this device right now.');return;}input.value='';renderHopeComments();});
document.getElementById('hopeShare').addEventListener('click',async()=>{const shareData={title:'PED-Talk · Gift of Hope',text:giftVerse.textContent+' — '+giftReference.textContent,url:location.href};try{if(navigator.share)await navigator.share(shareData);else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(shareData.text+' '+shareData.url);alert('Gift of Hope copied to clipboard.');}else alert(shareData.text+' '+shareData.url);}catch(error){if(error.name!=='AbortError')console.warn('Share was not completed',error);}});
document.addEventListener('click',event=>{const link=event.target.closest('[data-open-bible]');if(!link)return;event.preventDefault();showView('bible',link.dataset.openBible);});
window.addEventListener('popstate',event=>{
 const state=event.state||{};
 if(!appSettingsModal.hidden&&state.overlay!=='settings')closeAppSettings(true);
 if(!document.getElementById('dwoopOverlay')?.hidden&&state.overlay!=='dwoop')closeDwoopModal(true);
 if(!hopeModal.hidden&&state.view!=='hope'){showView(state.view||'home',null,false,{history:'none',restoreFocus:true});return;}
 const routeView=state.view||new URLSearchParams(window.location.search).get('view')||'home';
 if(routeView!==currentAppView())showView(routeView,null,false,{history:'none'});
});


/* Modern share + phone notification controls */
const PED_TALK_PUBLIC_URL='https://ped-talkpodcast.github.io/app/';
const appShareButton=document.getElementById('appShareButton');
const appNotificationButton=document.getElementById('appNotificationButton');
appShareButton?.addEventListener('click',()=>{
 const message='Come and explore PED-Talk — real conversations, brighter days. Open the app here: '+PED_TALK_PUBLIC_URL;
 const whatsapp='https://wa.me/?text='+encodeURIComponent(message);
 window.open(whatsapp,'_blank','noopener,noreferrer');
});
const APP_NOTIFICATIONS_KEY='pedtalk-notifications-enabled';
const NOTIFICATION_SETTINGS_CACHE='ped-talk-notification-settings-v1';
const NOTIFICATION_SETTINGS_URL=new URL('__pedtalk-notification-settings__',location.origin+'/').href;
async function persistNotificationPreference(enabled){
 try{
  if(!('caches' in window))return false;
  const cache=await caches.open(NOTIFICATION_SETTINGS_CACHE);
  const current=await cache.match(NOTIFICATION_SETTINGS_URL);
  const settings=current?await current.json():{};
  settings.enabled=!!enabled;
  settings.soundEnabled=safeStorageGet('pedtalk-notification-sound')!=='off';
  settings.updatedAt=Date.now();
  await cache.put(NOTIFICATION_SETTINGS_URL,new Response(JSON.stringify(settings),{headers:{'Content-Type':'application/json'}}));
  return true;
 }catch(error){console.warn('PED-Talk background notification preference could not be saved',error);return false;}
}
async function persistNotificationSoundPreference(enabled){
 try{
  if(!('caches' in window))return false;
  const cache=await caches.open(NOTIFICATION_SETTINGS_CACHE);
  const current=await cache.match(NOTIFICATION_SETTINGS_URL);
  const settings=current?await current.json():{enabled:('Notification' in window)&&Notification.permission==='granted'&&safeStorageGet(APP_NOTIFICATIONS_KEY)!=='off'};
  settings.soundEnabled=!!enabled;
  settings.updatedAt=Date.now();
  await cache.put(NOTIFICATION_SETTINGS_URL,new Response(JSON.stringify(settings),{headers:{'Content-Type':'application/json'}}));
  return true;
 }catch(error){console.warn('PED-Talk notification sound preference could not be saved',error);return false;}
}
window.persistNotificationSoundPreference=persistNotificationSoundPreference;
function syncNotificationButton(){
 if(!appNotificationButton)return;
 const permission=('Notification' in window)?Notification.permission:'unsupported';
 const enabled=permission==='granted'&&safeStorageGet(APP_NOTIFICATIONS_KEY)!=='off';
 appNotificationButton.classList.toggle('is-enabled',enabled);
 appNotificationButton.classList.toggle('is-disabled',permission==='granted'&&!enabled);
 appNotificationButton.classList.toggle('is-blocked',permission==='denied');
 appNotificationButton.setAttribute('aria-pressed',String(enabled));
 appNotificationButton.setAttribute('aria-label',enabled?'Turn off notifications':permission==='denied'?'Notifications blocked in phone settings':'Turn on notifications');
 appNotificationButton.title=enabled?'Notifications enabled — tap to turn off':permission==='denied'?'Allow notifications in your phone settings':'Notifications off — tap to turn on';
}
syncNotificationButton();
persistNotificationPreference(('Notification' in window)&&Notification.permission==='granted'&&safeStorageGet(APP_NOTIFICATIONS_KEY)!=='off');
appNotificationButton?.addEventListener('click',async()=>{
 if(!('Notification' in window)){
  alert('This browser does not support phone notifications. Try installing PED-Talk and opening it from your home screen.');
  return;
 }
 if(Notification.permission==='denied'){
  alert('Notifications are blocked for PED-Talk. Open your browser or phone app settings, allow notifications, then return here.');
  syncNotificationButton();return;
 }
 try{
  if(Notification.permission==='granted'&&safeStorageGet(APP_NOTIFICATIONS_KEY)!=='off'){
   safeStorageSet(APP_NOTIFICATIONS_KEY,'off');
   syncNotificationButton();
   await persistNotificationPreference(false);
   window.OneSignalDeferred?.push(OneSignal=>OneSignal.User.PushSubscription.optOut());
   try{
    const registration=await navigator.serviceWorker?.getRegistration?.();
    const existing=await registration?.getNotifications?.();
    existing?.forEach(notification=>notification.close());
   }catch(error){}
   syncNotificationButton();
   return;
  }
  const permission=Notification.permission==='granted'?'granted':await Notification.requestPermission();
  if(permission!=='granted'){syncNotificationButton();return;}
  safeStorageSet(APP_NOTIFICATIONS_KEY,'on');
  syncNotificationButton();
  await persistNotificationPreference(true);
  window.OneSignalDeferred?.push(OneSignal=>OneSignal.User.PushSubscription.optIn());
  const registration=await navigator.serviceWorker?.ready;
  if(registration?.showNotification){
   await registration.showNotification('PED-Talk notifications are on', {
    body:'You’ll see PED-Talk updates here when notifications are available.',
    icon:'../icons/ped-talk-icon-192.png',
    badge:'../icons/ped-talk-icon-192.png',
    tag:'ped-talk-notifications-enabled',
    silent:safeStorageGet('pedtalk-notification-sound')==='off',
    data:{pedtalk:true,url:PED_TALK_PUBLIC_URL}
   });
  }else if(document.visibilityState==='visible'){
   new Notification('PED-Talk notifications are on',{body:'Notifications are enabled on this device.'});
  }
 }catch(error){console.warn('PED-Talk notification preference could not be updated',error);}
});
document.addEventListener('visibilitychange',syncNotificationButton);

if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('../service-worker.js').catch(()=>{}));}



/* Universal Library Progress & Reading Stats */
const UNIVERSAL_PROGRESS_KEY='pedtalk-universal-book-progress-v1';
const UNIVERSAL_SESSIONS_KEY='pedtalk-universal-reading-sessions-v1';
const UNIVERSAL_SNIPPETS_KEY='pedtalk-universal-reading-snippets-v1';
let activeUniversalSession=null;
let universalLastTick=0;
let universalLastActivity=Date.now();
const UNIVERSAL_IDLE_LIMIT=120000;
function readUniversalArray(key){try{const value=JSON.parse(safeStorageGet(key,'[]'));return Array.isArray(value)?value:[];}catch(error){return[];}}
function writeUniversalArray(key,value){return safeStorageSet(key,JSON.stringify(value));}
function universalProgressItems(){return readUniversalArray(UNIVERSAL_PROGRESS_KEY);}
function universalSessions(){return readUniversalArray(UNIVERSAL_SESSIONS_KEY);}
function universalEscape(value=''){return String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));}
function universalSaveProgress(item){
 const items=universalProgressItems(),index=items.findIndex(entry=>entry.bookId===item.bookId);
 if(index>=0)items[index]={...items[index],...item};else items.unshift(item);
 writeUniversalArray(UNIVERSAL_PROGRESS_KEY,items.slice(0,100));
}
function universalTouch(){universalLastActivity=Date.now();}
function universalFlushTick(){
 if(!activeUniversalSession)return;
 const now=Date.now(),visible=!document.hidden&&(activeUniversalSession.sourceType==='bible'?document.getElementById('bibleReader')?.hidden===false:true);
 if(visible){
  const elapsed=Math.max(0,Math.min(30,Math.round((now-universalLastTick)/1000)));
  if(elapsed){
   activeUniversalSession.durationSeconds+=elapsed;
   activeUniversalSession.endTime=now;
   const sessions=universalSessions(),index=sessions.findIndex(item=>item.sessionId===activeUniversalSession.sessionId);
   if(index>=0)sessions[index]=activeUniversalSession;else sessions.push(activeUniversalSession);
   writeUniversalArray(UNIVERSAL_SESSIONS_KEY,sessions.slice(-1000));
   const progress=universalProgressItems().find(item=>item.bookId===activeUniversalSession.bookId);
   if(progress){progress.totalTimeSpentSeconds=(progress.totalTimeSpentSeconds||0)+elapsed;progress.lastAccessedTimestamp=now;universalSaveProgress(progress);}
  }
 }
 universalLastTick=now;
}
function finishReadingSession(){
 if(!activeUniversalSession)return;
 universalFlushTick();
 activeUniversalSession=null;
 universalLastTick=Date.now();
}
function universalBookTitle(bookId,fallback=''){
 const id=String(bookId||'');
 if(id.startsWith('bible-web-')){
  const code=id.slice('bible-web-'.length).toUpperCase();
  const book=bibleBooks.find(item=>item[0]===code);
  return book?.[1]||fallback||'Bible reading';
 }
 return fallback||id||'Reading';
}
function startUniversalReading(config){
 finishReadingSession();
 const now=Date.now(),bookId=String(config.bookId||'').trim();
 if(!bookId)return;
 const title=universalBookTitle(bookId,config.title||'');
 activeUniversalSession={sessionId:'rs-'+now+'-'+Math.random().toString(36).slice(2,8),bookId,title,bookTitle:title,userId:'local-device',sourceType:config.sourceType||'book',startTime:now,endTime:now,durationSeconds:0,startLocation:config.location||{},endLocation:config.location||{},wordsRead:config.wordsRead??null,pagesRead:config.pagesRead??null};
 universalLastTick=now;universalLastActivity=now;
 const previous=universalProgressItems().find(item=>item.bookId===bookId);
 universalSaveProgress({bookId,userId:'local-device',title:config.title||previous?.title||title,subtitle:config.subtitle||'',sourceType:config.sourceType||'book',completionPercentage:Math.max(0,Math.min(1,Number(config.progress)||0)),progressDisplayText:config.displayText||'',lastKnownLocation:config.location||{},isCompleted:Boolean(config.isCompleted),totalTimeSpentSeconds:previous?.totalTimeSpentSeconds||0,lastAccessedTimestamp:now});
}
function startBibleReadingSession(code,title,chapter,verseCount,focusVerse){
 const chapterCounts={GEN:50,EXO:40,LEV:27,NUM:36,DEU:34,JOS:24,JDG:21,RUT:4,'1SA':31,'2SA':24,'1KI':22,'2KI':25,'1CH':29,'2CH':36,EZR:10,NEH:13,EST:10,JOB:42,PSA:150,PRO:31,ECC:12,SNG:8,ISA:66,JER:52,LAM:5,EZK:48,DAN:12,HOS:14,JOL:3,AMO:9,OBA:1,JON:4,MIC:7,NAM:3,HAB:3,ZEP:3,HAG:2,ZEC:14,MAL:4,MAT:28,MRK:16,LUK:24,JHN:21,ACT:28,ROM:16,'1CO':16,'2CO':13,GAL:6,EPH:6,PHP:4,COL:4,'1TH':5,'2TH':3,'1TI':6,'2TI':4,TIT:3,PHM:1,HEB:13,JAS:5,'1PE':5,'2PE':3,'1JN':5,'2JN':1,'3JN':1,JUD:1,REV:22};
 const totalChapters=chapterCounts[code]||Number(chapter)||1;
 const withinChapter=focusVerse?Math.max(0,Math.min(1,(Number(focusVerse)-1)/Math.max(1,Number(verseCount)||1))):0;
 const chapterProgress=Math.max(0,Math.min(1,(Number(chapter)-1+withinChapter)/totalChapters));
 const bookName=title||code;
 startUniversalReading({bookId:'bible-web-'+code,title:bookName,subtitle:bookName+' · Chapter '+chapter,sourceType:'bible',location:{bookCode:code,bookName,chapter,verse:focusVerse||1},progress:chapterProgress,displayText:'Chapter '+chapter+' of '+totalChapters,wordsRead:null});
}
function formatUniversalTime(seconds){
 const value=Math.max(0,Math.floor(Number(seconds)||0)),mins=Math.floor(value/60),hours=Math.floor(mins/60),remaining=mins%60;
 if(value<60)return value+'s';
 return hours?hours+'h '+remaining+'m':mins+'m';
}
function formatDetailedReadingTime(seconds){
 const value=Math.max(0,Math.floor(Number(seconds)||0)),hours=Math.floor(value/3600),mins=Math.floor((value%3600)/60),secs=value%60;
 return hours?hours+'h '+mins+'m':mins?mins+'m '+secs+'s':secs+'s';
}
function universalDurationInRange(item,start,end){
 const sessionStart=Number(item.startTime),sessionEnd=Number(item.endTime),duration=Math.max(0,Number(item.durationSeconds)||0);
 const overlap=Math.max(0,Math.min(end,sessionEnd)-Math.max(start,sessionStart)),span=Math.max(0,sessionEnd-sessionStart);
 return span?Math.min(duration,Math.round(duration*overlap/span)):((sessionStart>=start&&sessionStart<=end)?duration:0);
}
function startOfLocalDay(date){return new Date(date.getFullYear(),date.getMonth(),date.getDate()).getTime();}
function startOfLocalWeek(date){const day=(date.getDay()+6)%7;return startOfLocalDay(new Date(date.getFullYear(),date.getMonth(),date.getDate()-day));}
function readingPeriodLabel(period){return period==='today'?'Today':period==='week'?'This week':'This month';}
function readingClock(timestamp){
 if(!Number.isFinite(Number(timestamp)))return '—';
 return new Intl.DateTimeFormat(undefined,{hour:'numeric',minute:'2-digit'}).format(new Date(Number(timestamp)));
}
function readingDateTime(timestamp){
 if(!Number.isFinite(Number(timestamp)))return '—';
 return new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}).format(new Date(Number(timestamp)));
}
function readingSessionTitle(session,progress){
 const saved=progress.find(item=>item.bookId===session.bookId);
 return universalBookTitle(session.bookId,session.bookTitle||session.title||saved?.title||'Reading session');
}
function readingRangeSessions(start,end){
 return universalSessions().filter(item=>Number(item.endTime)>start&&Number(item.startTime)<end).map(item=>{
  const rawStart=Number(item.startTime),rawEnd=Number(item.endTime),duration=Math.max(0,Number(item.durationSeconds)||0),overlapStart=Math.max(start,rawStart),overlapEnd=Math.min(end,rawEnd),span=Math.max(0,rawEnd-rawStart),clipped=span>0?Math.min(duration,Math.round(duration*(overlapEnd-overlapStart)/span)):duration;
  return {...item,displayStart:overlapStart,displayEnd:overlapEnd,displayDuration:Math.max(0,clipped)};
 }).filter(item=>item.displayDuration>0).sort((a,b)=>a.displayStart-b.displayStart);
}
function readingRangeTotal(sessions){return sessions.reduce((sum,item)=>sum+item.displayDuration,0);}
function readingDayKey(date){return date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');}
function readingDateTitle(date,options={weekday:'long',month:'long',day:'numeric'}){return new Intl.DateTimeFormat(undefined,options).format(date);}
function readingSessionsMarkup(sessions,progress){
 const grouped=new Map();sessions.forEach(item=>{const name=readingSessionTitle(item,progress);grouped.set(name,(grouped.get(name)||0)+item.displayDuration);});
 return (grouped.size?'<section class="reading-detail-books"><h3>Books read</h3>'+[...grouped.entries()].map(([name,seconds])=>'<div class="reading-detail-book"><span>'+escapeBibleHTML(name)+'</span><strong>'+escapeBibleHTML(formatUniversalTime(seconds))+'</strong></div>').join('')+'</section>':'')+
 '<section class="reading-detail-sessions"><h3>Reading sessions</h3>'+(sessions.length?sessions.map(item=>'<article class="reading-session-row"><div><strong>'+escapeBibleHTML(readingSessionTitle(item,progress))+'</strong><span>'+escapeBibleHTML(readingDateTime(item.displayStart))+' – '+escapeBibleHTML(readingClock(item.displayEnd))+'</span></div><b>'+escapeBibleHTML(formatDetailedReadingTime(item.displayDuration))+'</b></article>').join(''):'<p class="reading-detail-empty">No reading sessions were recorded in this period.</p>')+'</section>';
}
function readingPeriodHeader(label,total,sessions,sub){
 return '<section class="reading-detail-total"><span>'+escapeBibleHTML(label)+'</span><strong>'+escapeBibleHTML(formatUniversalTime(total))+'</strong><small>'+sessions.length+' recorded '+(sessions.length===1?'session':'sessions')+(sub?' · '+escapeBibleHTML(sub):'')+'</small></section>';
}
let activeReadingPeriod='today';
function openReadingPeriod(period){
 const transitionToken=++dwoopTransitionToken;
 activeReadingPeriod=period;
 const now=new Date(),todayStart=startOfLocalDay(now),weekStart=startOfLocalWeek(now),monthStart=new Date(now.getFullYear(),now.getMonth(),1).getTime();
 const start=period==='today'?todayStart:period==='week'?weekStart:monthStart;
 const sessions=readingRangeSessions(start,now.getTime()),total=readingRangeTotal(sessions),progress=universalProgressItems();
 const overlay=document.getElementById('dwoopOverlay'),card=overlay?.querySelector('.dwoop-card-expanded');if(!overlay||!card)return;
 if(overlay.hidden){lastDwoopTrigger=document.activeElement&&document.activeElement!==document.body?document.activeElement:null;pushOverlayHistory('dwoop');window.PEDShowcase?.pause();}
 const existingPlayer=overlay.querySelector('.episode-page-audio');if(existingPlayer){existingPlayer.pause();existingPlayer.removeAttribute('src');}
 card.classList.remove('dwoop-page-card');overlay.classList.remove('dwoop-episode-mode');document.getElementById('dwoopArtwork')?.replaceChildren();
 card.classList.add('dwoop-light','dwoop-page-card');overlay.classList.add('dwoop-page-mode','dwoop-reading-mode');
 document.querySelector('.coming-soon-indicator')?.setAttribute('hidden','');
 document.getElementById('dwoopEyebrow').textContent='YOUR READING JOURNEY';
 document.getElementById('dwoopTitle').textContent=readingPeriodLabel(period);
 document.getElementById('dwoopIntro').textContent=period==='today'?readingDateTitle(now)+' · Daily reading breakdown':period==='week'?'Monday – Sunday · Daily reading breakdown':readingDateTitle(now,{month:'long',year:'numeric'})+' · Weekly reading breakdown';
 const content=document.getElementById('dwoopContent');
 let breakdown='';
 if(period==='today'){
  const hourRows=[];for(let h=0;h<=now.getHours();h++){const a=todayStart+h*3600000,b=Math.min(now.getTime(),a+3600000),part=readingRangeSessions(a,b),seconds=readingRangeTotal(part);if(seconds)hourRows.push('<article class="reading-breakdown-row"><div><strong>'+escapeBibleHTML(new Intl.DateTimeFormat(undefined,{hour:'numeric'}).format(new Date(a)))+'</strong><span>'+part.length+' '+(part.length===1?'session':'sessions')+'</span></div><b>'+escapeBibleHTML(formatUniversalTime(seconds))+'</b></article>');}
  breakdown='<section class="reading-breakdown"><h3>Today by hour</h3>'+(hourRows.length?hourRows.join(''):'<p class="reading-detail-empty">Your hourly reading activity will appear here as you read today.</p>')+'</section>'+readingSessionsMarkup(sessions,progress);
 }else if(period==='week'){
  const rows=[];for(let i=0;i<7;i++){const date=new Date(weekStart);date.setDate(date.getDate()+i);const a=startOfLocalDay(date),next=new Date(date);next.setDate(next.getDate()+1);const b=Math.min(now.getTime(),next.getTime());const isFuture=a>now.getTime(),part=isFuture?[]:readingRangeSessions(a,b),seconds=readingRangeTotal(part);rows.push('<button type="button" class="reading-breakdown-row reading-breakdown-button" '+(isFuture?'disabled':'data-reading-drill="day" data-range-start="'+a+'" data-range-end="'+b+'"')+'><div><strong>'+escapeBibleHTML(readingDateTitle(date,{weekday:'long'}))+'</strong><span>'+escapeBibleHTML(readingDateTitle(date,{month:'short',day:'numeric'}))+' · '+(isFuture?'Not yet started':part.length+' '+(part.length===1?'session':'sessions'))+'</span></div><b>'+escapeBibleHTML(formatUniversalTime(seconds))+(isFuture?'':' <i>›</i>')+'</b></button>');}
  breakdown='<section class="reading-breakdown"><h3>This week · each day</h3>'+rows.join('')+'</section><p class="reading-period-label">Tap any day to see its hourly activity, books and individual reading sessions.</p>';
 }else{
  const rows=[];let cursor=new Date(now.getFullYear(),now.getMonth(),1),weekNo=1;
  while(cursor.getTime()<=now.getTime()){const a=startOfLocalDay(cursor),next=new Date(cursor);const daysToMonday=7-((cursor.getDay()+6)%7);next.setDate(next.getDate()+daysToMonday);const b=Math.min(startOfLocalDay(next),now.getTime());const part=readingRangeSessions(a,b),seconds=readingRangeTotal(part),endDate=new Date(Math.max(a,b-1));rows.push('<button type="button" class="reading-breakdown-row reading-breakdown-button" data-reading-drill="week" data-range-start="'+a+'" data-range-end="'+b+'"><div><strong>Week '+weekNo+'</strong><span>'+escapeBibleHTML(readingDateTitle(cursor,{month:'short',day:'numeric'}))+' – '+escapeBibleHTML(readingDateTitle(endDate,{month:'short',day:'numeric'}))+' · '+part.length+' '+(part.length===1?'session':'sessions')+'</span></div><b>'+escapeBibleHTML(formatUniversalTime(seconds))+' <i>›</i></b></button>');cursor=next;weekNo++;}
  breakdown='<section class="reading-breakdown"><h3>This month · weekly totals</h3>'+rows.join('')+'</section><p class="reading-period-label">Tap a week to see each day and its reading sessions.</p>';
 }
 content.innerHTML=readingPeriodHeader('Total time read',total,sessions,period==='today'?'Today':period==='week'?'This week':'This month')+breakdown;
 if(overlay.hidden){const y=window.scrollY||window.pageYOffset||0;document.body.style.setProperty('--dwoop-scroll-top',(-y)+'px');document.body.dataset.dwoopScrollY=String(y);document.body.classList.add('dwoop-locked');}overlay.hidden=false;requestAnimationFrame(()=>{if(transitionToken===dwoopTransitionToken)overlay.classList.add('active');});document.getElementById('dwoopClose')?.focus({preventScroll:true});
}
function openReadingDrill(start,end,kind){
 const sessions=readingRangeSessions(start,end),total=readingRangeTotal(sessions),progress=universalProgressItems(),startDate=new Date(start),endDate=new Date(Math.max(start,end-1)),overlay=document.getElementById('dwoopOverlay'),card=overlay?.querySelector('.dwoop-card-expanded');
 if(!overlay||!card)return;
 const title=kind==='day'?readingDateTitle(startDate):readingDateTitle(startDate,{month:'short',day:'numeric'})+' – '+readingDateTitle(endDate,{month:'short',day:'numeric'});
 document.getElementById('dwoopEyebrow').textContent=kind==='day'?'DAILY READING DETAIL':'WEEKLY READING DETAIL';document.getElementById('dwoopTitle').textContent=title;document.getElementById('dwoopIntro').textContent='Detailed breakdown from your local reading history.';
 const content=document.getElementById('dwoopContent');
 let hourly='';
 if(kind==='day'){const rows=[];for(let h=0;h<24;h++){const a=start+h*3600000,b=Math.min(end,a+3600000);if(a>=end)break;const part=readingRangeSessions(a,b),seconds=readingRangeTotal(part);if(seconds)rows.push('<article class="reading-breakdown-row"><div><strong>'+escapeBibleHTML(new Intl.DateTimeFormat(undefined,{hour:'numeric'}).format(new Date(a)))+'</strong><span>'+part.length+' '+(part.length===1?'session':'sessions')+'</span></div><b>'+escapeBibleHTML(formatUniversalTime(seconds))+'</b></article>');}hourly='<section class="reading-breakdown"><h3>Hourly activity</h3>'+(rows.length?rows.join(''):'<p class="reading-detail-empty">No reading activity recorded for this day.</p>')+'</section>';}
 else{const rows=[];for(let t=start;t<end;t+=86400000){const a=t,b=Math.min(end,t+86400000),part=readingRangeSessions(a,b),seconds=readingRangeTotal(part),date=new Date(a);rows.push('<article class="reading-breakdown-row"><div><strong>'+escapeBibleHTML(readingDateTitle(date,{weekday:'long'}))+'</strong><span>'+escapeBibleHTML(readingDateTitle(date,{month:'short',day:'numeric'}))+'</span></div><b>'+escapeBibleHTML(formatUniversalTime(seconds))+'</b></article>');}hourly='<section class="reading-breakdown"><h3>Daily totals</h3>'+rows.join('')+'</section>';}
 content.innerHTML='<button type="button" class="reading-drill-back" data-reading-back>‹ Back to '+(activeReadingPeriod==='today'?'Today':activeReadingPeriod==='week'?'This week':'This month')+'</button>'+readingPeriodHeader('Total time read',total,sessions,kind==='day'?'Daily total':'Weekly total')+hourly+readingSessionsMarkup(sessions,progress);
 card.classList.add('dwoop-light','dwoop-page-card');overlay.classList.add('dwoop-page-mode','dwoop-reading-mode');
}
document.getElementById('dwoopContent')?.addEventListener('click',event=>{const back=event.target.closest('[data-reading-back]');if(back){openReadingPeriod(activeReadingPeriod);return;}const button=event.target.closest('[data-reading-drill]');if(!button||button.disabled)return;openReadingDrill(Number(button.dataset.rangeStart),Number(button.dataset.rangeEnd),button.dataset.readingDrill);});
document.querySelectorAll('[data-reading-period]').forEach(button=>button.addEventListener('click',()=>openReadingPeriod(button.dataset.readingPeriod)));
function renderReadingDashboard(){
 const sessions=universalSessions(),now=new Date(),todayStart=startOfLocalDay(now),weekStart=startOfLocalWeek(now),monthStart=new Date(now.getFullYear(),now.getMonth(),1).getTime();
 const totalSince=start=>sessions.reduce((sum,item)=>sum+universalDurationInRange(item,start,now.getTime()),0);
 const today=totalSince(todayStart),week=totalSince(weekStart),month=totalSince(monthStart);
 const progress=universalProgressItems().sort((a,b)=>(b.lastAccessedTimestamp||0)-(a.lastAccessedTimestamp||0));
 const activeBooks=new Set(sessions.filter(item=>Number(item.durationSeconds)>0&&Number(item.startTime)>=monthStart).map(item=>item.bookId));
 document.getElementById('readingToday').textContent=formatUniversalTime(today);
 document.getElementById('readingWeek').textContent=formatUniversalTime(week);
 document.getElementById('readingMonth').textContent=formatUniversalTime(month);
 document.getElementById('readingSummaryTitle').textContent=progress.length?'You are building a reading rhythm.':'Your reading journey starts here.';
 document.getElementById('readingSummaryDetail').textContent=month?formatUniversalTime(month)+' spent reading this month · '+activeBooks.size+' '+(activeBooks.size===1?'book or Bible book':'books and Bible books')+' opened':'Your reading time will appear here as you read scripture or books.';
 const continueList=document.getElementById('readingContinueList');
 const continueItems=progress.filter(item=>!item.isCompleted).slice(0,2);
 document.getElementById('readingProgressCount').textContent=progress.length+' '+(progress.length===1?'item':'items');
 continueList.innerHTML=continueItems.length?continueItems.map(item=>{
  const percent=Math.round(Math.max(0,Math.min(1,Number(item.completionPercentage)||0))*100);
  const location=item.lastKnownLocation||{};
  const bookMeta=bibleBooks.find(book=>book[0]===String(location.bookCode||'').toUpperCase())||bibleBooks.find(book=>book[1]===String(location.bookName||item.title||''));
  const resume=item.sourceType==='bible'&&bookMeta?'bible:'+encodeURIComponent(bookMeta[0]+':'+(location.chapter||1)+':'+(location.verse||1)):'';
  return '<article class="reading-progress-card"><div class="reading-card-type">'+(item.sourceType==='bible'?'BIBLE':'BOOK')+'</div><h4>'+universalEscape(item.title)+'</h4><p>'+universalEscape(item.subtitle||'Continue where you left off')+'</p><div class="reading-progress-track"><span style="width:'+percent+'%"></span></div><div class="reading-progress-meta"><span>'+universalEscape(item.progressDisplayText||'In progress')+'</span><strong>'+percent+'%</strong></div><button type="button" class="reading-continue-button" '+(resume?'data-reading-resume="'+universalEscape(resume)+'"':'disabled')+'>Continue reading</button></article>';
 }).join(''):'<p class="reading-empty">Your recently read books and Bible passages will appear here. Start reading to build your list.</p>';
 const snippets=readUniversalArray(UNIVERSAL_SNIPPETS_KEY),snippetList=document.getElementById('readingSnippetsList');
 snippetList.innerHTML=snippets.length?snippets.slice(0,8).map(item=>'<article class="reading-snippet"><span>▤</span><div><strong>'+universalEscape(item.title||'Saved snippet')+'</strong><p>'+universalEscape(item.text||'')+'</p></div></article>').join(''):'<p class="reading-empty">Saved articles and reading snippets will appear here when you add them.</p>';
 continueList.querySelectorAll('[data-reading-resume]').forEach(button=>button.addEventListener('click',()=>{const encoded=button.dataset.readingResume.slice(6);let reference='';try{reference=decodeURIComponent(encoded);}catch(error){return;}const [bookCode,chapter,verse]=reference.split(':');const meta=bibleBooks.find(book=>book[0]===bookCode);if(!meta)return;document.getElementById('bibleTestament').value=meta[2];showView('bible',bookCode+':'+(Number(chapter)||1)+':'+(Number(verse)||1),true);}));
}
window.PEDReadingProgress={
 start:config=>startUniversalReading(config||{}),
 update:config=>{if(!activeUniversalSession)return;const current=activeUniversalSession;current.endLocation=config?.location||current.endLocation;universalSaveProgress({bookId:current.bookId,...config,lastKnownLocation:current.endLocation,lastAccessedTimestamp:Date.now()});},
 finish:finishReadingSession,
 saveSnippet:(snippet)=>{const items=readUniversalArray(UNIVERSAL_SNIPPETS_KEY);items.unshift({...snippet,savedAt:Date.now()});writeUniversalArray(UNIVERSAL_SNIPPETS_KEY,items.slice(0,100));}
};
['pointerdown','touchstart','keydown','scroll'].forEach(type=>document.addEventListener(type,universalTouch,{passive:true}));
window.addEventListener('pagehide',finishReadingSession);
document.addEventListener('visibilitychange',()=>{if(document.hidden)finishReadingSession();});
window.setInterval(universalFlushTick,15000);

// Apply direct-link routes only after all reading and navigation state is initialized.
const initialRouteView=new URLSearchParams(window.location.search).get('view');
if(initialRouteView&&['home','episodes','saved','the-show','community','bible','bible-library','reading-stats','books','explore-bible','fiction-detail','fiction'].includes(initialRouteView)){
 showView(initialRouteView,null,false,{history:'replace'});
}

document.addEventListener('DOMContentLoaded',()=>{loadExploreDailyVisual();});

/* Unified-flow fiction reader: extract all selectable PDF text into one continuous document. */
(()=>{
 const page=document.getElementById('fictionView');
 const pagesRoot=document.getElementById('fictionPdfPages');
 const status=document.getElementById('fictionPdfStatus');
 const back=document.getElementById('fictionPageBack');
 const pdfUrl=new URL("./assets/books/I%20am%20sharing%20%27THE%20BLACK%20MAN%27S%20JESUS%27%20with%20you.pdf",document.baseURI).href;
 if(!page||!pagesRoot||!status)return;
 let documentPromise=null;
 const setStatus=message=>{status.textContent=message;};
 const loadPdfJs=()=>{
  if(window.pdfjsLib)return Promise.resolve(window.pdfjsLib);
  if(window.__pedTalkPdfJsPromise)return window.__pedTalkPdfJsPromise;
  window.__pedTalkPdfJsPromise=new Promise((resolve,reject)=>{
   const script=document.createElement('script');
   script.src='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
   script.onload=()=>window.pdfjsLib?resolve(window.pdfjsLib):reject(new Error('PDF.js did not initialise'));
   script.onerror=()=>reject(new Error('PDF reader library could not be loaded'));
   document.head.appendChild(script);
  }).catch(error=>{window.__pedTalkPdfJsPromise=null;throw error;});
  return window.__pedTalkPdfJsPromise;
 };
 const extractParagraphs=async(pdfPage)=>{
  const content=await pdfPage.getTextContent();
  const items=(content.items||[]).filter(item=>typeof item.str==='string'&&item.str.trim());
  if(!items.length)return [];
  const lines=[];
  items.forEach(item=>{
   const y=Number(item.transform?.[5]||0);
   let line=lines.find(candidate=>Math.abs(candidate.y-y)<3.2);
   if(!line){line={y,items:[]};lines.push(line);}
   line.items.push(item);
  });
  lines.sort((a,b)=>b.y-a.y);
  const heights=items.map(item=>Number(item.height)||10).filter(value=>value>0).sort((a,b)=>a-b);
  const typicalHeight=heights[Math.floor(heights.length/2)]||10;
  const paragraphs=[];let paragraph='',previousY=null;
  lines.forEach(line=>{
   line.items.sort((a,b)=>(Number(a.transform?.[4])||0)-(Number(b.transform?.[4])||0));
   const lineText=line.items.map(item=>item.str).join(' ').replace(/\\s+/g,' ').trim();
   if(!lineText)return;
   const gap=previousY===null?0:previousY-line.y;
   if(paragraph&&gap>typicalHeight*1.85){paragraph=paragraph.replace(/[-‐‑]$/,'').trim();if(paragraph)paragraphs.push(paragraph);paragraph='';}
   if(paragraph){paragraph+=/[-‐‑]$/.test(paragraph)?lineText:' '+lineText;}else paragraph=lineText;
   previousY=line.y;
  });
  if(paragraph.trim())paragraphs.push(paragraph.trim());
  return paragraphs;
 };
 const appendScanPage=async(pdf,pdfPage,number,article)=>{
  const figure=document.createElement('figure');figure.className='fiction-scan-page';figure.setAttribute('aria-label','Scanned page '+number);
  const width=Math.max(280,Math.min(article.clientWidth||760,1000));
  const base=pdfPage.getViewport({scale:1});
  const scale=Math.min(2.5,Math.max(1.25,width/base.width*(window.devicePixelRatio||1)*1.15));
  const viewport=pdfPage.getViewport({scale});
  const canvas=document.createElement('canvas');canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Scanned page '+number+' of The Black Man’s Jesus');
  canvas.style.width='100%';canvas.style.height='auto';canvas.style.display='block';
  await pdfPage.render({canvasContext:canvas.getContext('2d',{alpha:false}),viewport}).promise;
  figure.appendChild(canvas);article.appendChild(figure);
 };
 const appendParagraph=(article,text)=>{
  const clean=text.trim();if(!clean)return;
  let previous=article.lastElementChild;
  while(previous?.classList?.contains('fiction-unified-page-anchor'))previous=previous.previousElementSibling;
  if(previous?.tagName==='P'){
   const oldText=previous.textContent||'';
   if(/[-‐‑]$/.test(oldText)){previous.textContent=oldText.replace(/[-‐‑]$/,'')+clean;return;}
   if(/^[a-z,;:)]/.test(clean)){previous.textContent=oldText+' '+clean;return;}
  }
  const p=document.createElement('p');p.textContent=clean;article.appendChild(p);
 };
 const prepare=async()=>{
  if(documentPromise)return documentPromise;
  setStatus('Opening the book and preparing its continuous text…');
  documentPromise=(async()=>{
   const pdfjs=await loadPdfJs();
   pdfjs.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
   const pdf=await pdfjs.getDocument({url:pdfUrl}).promise;
   window.__pedTalkFictionPdf=pdf;
   pagesRoot.replaceChildren();
   const article=document.createElement('article');article.className='fiction-unified-text';
   article.setAttribute('aria-label','The Black Man’s Jesus — continuous reading text');
   pagesRoot.appendChild(article);
   const anchors=[];
   const batchSize=4;
   for(let first=1;first<=pdf.numPages;first+=batchSize){
    const last=Math.min(pdf.numPages,first+batchSize-1);
    const prepared=await Promise.all(Array.from({length:last-first+1},async(_,index)=>{
     const number=first+index;
     const pdfPage=await pdf.getPage(number);
     const paragraphs=await extractParagraphs(pdfPage);
     return {number,pdfPage,paragraphs};
    }));
    for(const item of prepared){
     const anchor=document.createElement('span');anchor.className='fiction-pdf-page fiction-unified-page-anchor';anchor.dataset.page=String(item.number);anchor.setAttribute('aria-label','Source PDF page '+item.number);anchor.id='fiction-source-page-'+item.number;
     article.appendChild(anchor);anchors.push(anchor);
     if(item.number===1&&/THE BLACK MAN.?S JESUS/i.test(item.paragraphs.join(' ')))continue;
     if(item.paragraphs.length){item.paragraphs.forEach(text=>appendParagraph(article,text));}
     else{await appendScanPage(pdf,item.pdfPage,item.number,article);}
    }
    setStatus('Preparing continuous text · '+last+' of '+pdf.numPages+' source pages');
   }
   if(!article.children.length)setStatus('No readable text was found in this PDF.');
   else setStatus('Your book is ready · '+pdf.numPages+' source pages in one continuous flow.');
   window.dispatchEvent(new Event('pedTalkFictionPdfReady'));
   return pdf;
  })().catch(error=>{
   documentPromise=null;
   pagesRoot.replaceChildren();
   status.textContent='The book could not be loaded. Check your connection and try again.';
   const retry=document.createElement('button');retry.type='button';retry.className='fiction-reader-retry';retry.textContent='Try again';
   retry.addEventListener('click',()=>{documentPromise=null;prepare().catch(()=>{});});status.appendChild(retry);
   console.warn('Fiction book could not be opened in-app',error);throw error;
  });
  return documentPromise;
 };
 fictionDetailView.querySelector('[data-detail-back]')?.addEventListener('click',()=>showView('books'));
 const coverButton=fictionDetailView.querySelector('.fiction-detail-cover-button');
 const coverImage=fictionDetailView.querySelector('.fiction-detail-cover');
 const readButton=fictionDetailView.querySelector('[data-open-fiction-reader]');
 const coverHint=coverButton?.querySelector('.fiction-detail-cover-hint');
 coverImage?.addEventListener('error',()=>{
  coverImage.hidden=true;const frame=coverImage.closest('.fiction-detail-cover-frame');
  if(frame){frame.textContent='THE BLACK MAN’S JESUS';frame.style.padding='10px';frame.style.textAlign='center';frame.style.font='700 10px/1.5 Georgia,serif';frame.style.color='#27382a';}
 });
 coverButton?.addEventListener('click',()=>{
  const description=fictionDetailView.querySelector('#fictionDetailDescription');const reveal=description.hidden;description.hidden=!reveal;
  if(readButton)readButton.hidden=false;coverButton.setAttribute('aria-expanded',String(reveal));
  if(coverHint)coverHint.textContent=reveal?'Book cover · tap to hide summary':'Book cover · tap to show summary';
 });
 readButton?.addEventListener('click',()=>{showView('fiction');prepare().catch(()=>{});});
 document.addEventListener('click',event=>{const trigger=event.target.closest('[data-open-fiction-archive]');if(trigger){event.preventDefault();showView('fiction-detail');}});
 document.addEventListener('keydown',event=>{const trigger=event.target.closest?.('[data-open-fiction-archive]');if(trigger&&(event.key==='Enter'||event.key===' ')){event.preventDefault();showView('fiction-detail');}});
 back?.addEventListener('click',()=>showView('fiction-detail'));
 document.querySelector('#fictionView [data-view="books"]')?.addEventListener('click',()=>showView('books'));
 const observerPage=new MutationObserver(()=>{if(!page.hidden)prepare().catch(()=>{});});
 observerPage.observe(page,{attributes:true,attributeFilter:['hidden']});
 if(!page.hidden)prepare().catch(()=>{});
})();



/* PED-Talk premium continuous book reader — v147 */
(()=>{
 const page=document.getElementById('fictionView');
 const root=document.getElementById('fictionPdfPages');
 const reader=page?.querySelector('.fiction-pdf-reader');
 if(!page||!root||!reader)return;
 const css=document.createElement('style');
 css.textContent=String.raw`
 #fictionView{--fr-bg:#101512;--fr-panel:#171e19;--fr-panel2:#202922;--fr-text:#e3e7df;--fr-muted:#929d93;--fr-line:#303b32;--fr-accent:#8fca9d;--fr-mark:#526e42;position:fixed!important;inset:0!important;z-index:500!important;width:100%!important;height:100dvh!important;max-height:100dvh!important;min-height:0!important;overflow-y:auto!important;overscroll-behavior:contain!important;padding:0 0 calc(45px + env(safe-area-inset-bottom))!important;background:var(--fr-bg)!important;color:var(--fr-text)!important;scroll-behavior:auto!important}
 #fictionView[data-reader-theme=paper]{--fr-bg:#f5f3ed;--fr-panel:#fffefa;--fr-panel2:#eeeae0;--fr-text:#292c27;--fr-muted:#72766e;--fr-line:#dedbd1;--fr-accent:#648b68;--fr-mark:#c9e5c4;color-scheme:light}
 #fictionView[data-reader-theme=sepia]{--fr-bg:#e9dfcc;--fr-panel:#f3ead9;--fr-panel2:#e5d9c5;--fr-text:#403528;--fr-muted:#82715c;--fr-line:#d2c2aa;--fr-accent:#71844f;--fr-mark:#c4d2a1;color-scheme:light}
 #fictionView[data-reader-theme=night]{color-scheme:dark}
 #fictionView .fiction-reader-progress{position:fixed;z-index:1002;top:0;left:0;width:100%;height:3px;background:transparent}
 #fictionView .fiction-reader-progress span{display:block;width:0;height:100%;background:var(--fr-accent)}
 #fictionView .fiction-reader-status{position:fixed;z-index:1001;top:72px;right:max(14px,calc((100vw - 760px)/2));padding:6px 10px;border:1px solid var(--fr-line);border-radius:30px;background:var(--fr-panel);color:var(--fr-muted);font:11px system-ui,sans-serif;pointer-events:none;transition:opacity .2s}
 #fictionView .fiction-reader-status.faded{opacity:0}
 #fictionView .fiction-reader-topbar{position:sticky;z-index:1000;top:0;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:62px;padding:8px max(14px,calc((100vw - 760px)/2));background:color-mix(in srgb,var(--fr-bg) 94%,transparent);border-bottom:1px solid var(--fr-line);backdrop-filter:blur(16px);transition:transform .22s,opacity .22s}
 #fictionView .fiction-reader-topbar.is-hidden{transform:translateY(-110%);opacity:0;pointer-events:none}
 #fictionView .fiction-reader-topbar>strong{flex:1;min-width:0;text-align:center;font:600 12px system-ui,sans-serif;letter-spacing:.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--fr-text)}
 #fictionView .fiction-reader-topbar button,#fictionView .fiction-reader-panel button{min-width:44px;min-height:44px;border:1px solid var(--fr-line);border-radius:12px;background:var(--fr-panel2);color:var(--fr-text);font:600 13px system-ui,sans-serif}
 #fictionView .fiction-reader-actions{display:flex;gap:7px}
 #fictionView .fiction-reader-panel{position:fixed;z-index:1100;top:72px;right:max(12px,calc((100vw - 760px)/2));width:min(340px,calc(100vw - 24px));padding:18px;border:1px solid var(--fr-line);border-radius:17px;background:var(--fr-panel);box-shadow:0 18px 48px #0003;color:var(--fr-text);font-family:system-ui,sans-serif}
 #fictionView .fiction-reader-panel[hidden]{display:none!important}
 #fictionView .fiction-reader-panel-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:16px}
 #fictionView .fiction-reader-panel-head strong{font-size:14px}
 #fictionView .fiction-reader-panel-head button{min-width:36px;min-height:36px}
 #fictionView .fiction-reader-label{display:block;margin:16px 0 9px;color:var(--fr-muted);font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase}
 #fictionView .fiction-reader-font-controls,#fictionView .fiction-reader-themes{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}
 #fictionView .fiction-reader-font-controls{grid-template-columns:1fr auto 1fr}
 #fictionView .fiction-reader-font-controls span{align-self:center;min-width:54px;text-align:center;font-size:12px}
 #fictionView .fiction-reader-themes button.active,#fictionView .fiction-reader-bookmark.saved{border-color:var(--fr-accent);color:var(--fr-accent)}
 #fictionView .fiction-reader-bookmark{width:100%;margin-top:16px;text-align:left;padding:0 12px}
 #fictionView .fiction-reader-search-open{width:100%;text-align:left;padding:0 12px}
 #fictionView .fiction-reader-search input{width:100%;height:46px;padding:10px 12px;border:1px solid var(--fr-line);border-radius:11px;background:var(--fr-bg);color:var(--fr-text);font:14px system-ui,sans-serif}
 #fictionView .fiction-reader-search-controls{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:7px;margin-top:10px}
 #fictionView .fiction-reader-search-controls button{font-size:11px}
 #fictionView .fiction-reader-search-controls span{color:var(--fr-muted);font-size:11px}
 #fictionView .fiction-reader-search p{min-height:16px;color:var(--fr-muted);font:11px system-ui,sans-serif}
 #fictionView .fiction-pdf-reader{min-height:0!important;height:auto!important;max-height:none!important;overflow:visible!important;padding:0!important;background:transparent!important}
 #fictionView .fiction-pdf-toolbar{display:none!important}
 #fictionView .fiction-pdf-pages{width:100%;max-width:760px;margin:0 auto;padding:0 22px 70px!important;background:transparent!important}
 #fictionView .fiction-unified-text{max-width:680px;margin:0 auto;padding:0!important;background:transparent!important;color:var(--fr-text)!important;font:400 var(--fiction-reader-font-size,19px)/1.78 Georgia,'Times New Roman',serif!important;letter-spacing:.005em}
 #fictionView .fiction-unified-text p{margin:0 0 1.55em!important;color:var(--fr-text)!important;font:inherit!important;white-space:normal!important;overflow-wrap:break-word!important}
 #fictionView .fiction-unified-text .fiction-pdf-page{display:block;height:1px;min-height:1px;margin:0!important;padding:0!important;border:0!important;background:transparent!important}
 #fictionView .fiction-reader-title-page{display:flex;min-height:min(70vh,650px);flex-direction:column;align-items:center;justify-content:center;padding:48px 16px 64px;margin:0 0 42px;border-bottom:1px solid var(--fr-line);text-align:center}
 #fictionView .fiction-reader-title-page small{margin-bottom:28px;color:var(--fr-accent);font:700 10px system-ui,sans-serif;letter-spacing:.2em}
 #fictionView .fiction-reader-title-page h1{max-width:620px;margin:0;color:var(--fr-text);font:500 clamp(36px,8vw,60px)/1.12 Georgia,'Times New Roman',serif;letter-spacing:-.035em}
 #fictionView .fiction-reader-title-page p{margin:24px 0 0;color:var(--fr-accent);font:700 11px system-ui,sans-serif;letter-spacing:.22em}
 #fictionView .fiction-unified-text mark{padding:2px 3px;border-radius:4px;background:var(--fr-mark);color:var(--fr-text)}
 #fictionView .fiction-unified-text mark.reader-current-match{outline:2px solid var(--fr-accent);outline-offset:2px}
 #fictionView .fiction-scan-page{margin:24px auto;padding:0;background:var(--fr-panel);border:1px solid var(--fr-line);border-radius:12px;overflow:hidden}
 #fictionView .fiction-scan-page canvas{display:block;width:100%;height:auto}
 @media(max-width:520px){#fictionView .fiction-reader-topbar{min-height:58px;padding:6px 10px;gap:7px}#fictionView .fiction-reader-topbar>strong{font-size:11px}#fictionView .fiction-reader-topbar button{padding:0 8px;font-size:12px}#fictionView .fiction-reader-status{top:64px;right:10px}#fictionView .fiction-reader-panel{top:66px;right:10px}#fictionView .fiction-pdf-pages{padding:0 20px 55px!important}#fictionView .fiction-reader-title-page{min-height:62vh}}
 `;
 document.head.appendChild(css);
 const key='pedtalk-fiction-reader-v2';
 const defaults={theme:'night',fontSize:19,bookmark:false,bookmarkPosition:0,scrollPosition:0};
 let saved={...defaults};
 try{saved={...defaults,...JSON.parse(localStorage.getItem(key)||'{}')};}catch(e){}
 let matches=[],activeMatch=-1,lastY=0,saveTimer=0,statusTimer=0;
 const topbar=page.querySelector('[data-reader-topbar]');
 const settingsPanel=page.querySelector('[data-reader-settings-panel]');
 const menuPanel=page.querySelector('[data-reader-menu-panel]');
 const searchPanel=page.querySelector('[data-reader-search-panel]');
 const status=page.querySelector('[data-reader-status]');
 const searchInput=page.querySelector('[data-reader-search-input]');
 const store=()=>{try{localStorage.setItem(key,JSON.stringify(saved));}catch(e){}};
 const closePanels=()=>[settingsPanel,menuPanel,searchPanel].forEach(p=>p.hidden=true);
 const showPanel=panel=>{closePanels();panel.hidden=false;};
 const applyTheme=theme=>{
  saved.theme=['paper','sepia','night'].includes(theme)?theme:'night';
  page.dataset.readerTheme=saved.theme;
  page.querySelectorAll('[data-reader-theme]').forEach(b=>b.classList.toggle('active',b.dataset.readerTheme===saved.theme));
  store();
 };
 const applyFont=size=>{
  saved.fontSize=Math.max(16,Math.min(26,size));
  root.style.setProperty('--fiction-reader-font-size',saved.fontSize+'px');
  page.querySelector('[data-reader-font-value]').textContent=saved.fontSize+' px';
  store();
 };
 const updateBookmark=()=>{
  const b=page.querySelector('[data-reader-bookmark]');
  b.classList.toggle('saved',saved.bookmark);
  b.textContent=saved.bookmark?'★ Bookmark saved':'☆ Save bookmark';
  b.setAttribute('aria-pressed',String(saved.bookmark));
 };
 const maxScroll=()=>Math.max(1,page.scrollHeight-page.clientHeight);
 const updateProgress=()=>{
  const pct=Math.max(0,Math.min(100,page.scrollTop/maxScroll()*100));
  page.querySelector('[data-reader-progress-fill]').style.width=pct+'%';
  const words=(window.__pedTalkFictionWordCount||50000);
  const left=Math.ceil(words*(1-pct/100)/220);
  status.textContent=Math.round(pct)+'% · '+(left<=0?'finished':left+' min left');
  clearTimeout(saveTimer);
  saveTimer=setTimeout(()=>{saved.scrollPosition=page.scrollTop;saved.scrollRatio=pct/100;saved.updatedAt=Date.now();store();},220);
 };
 const revealStatus=()=>{status.classList.remove('faded');clearTimeout(statusTimer);statusTimer=setTimeout(()=>status.classList.add('faded'),2500);};
 const setScrollChrome=()=>{
  const y=page.scrollTop;
  if(y<70||y<lastY-3)topbar.classList.remove('is-hidden');
  else if(y>lastY+3&&y>120)topbar.classList.add('is-hidden');
  lastY=y;updateProgress();revealStatus();
 };
 const resetMarks=()=>{
  root.querySelectorAll('.fiction-unified-text p[data-reader-original]').forEach(p=>{p.textContent=p.dataset.readerOriginal;});
  matches=[];activeMatch=-1;
 };
 const highlightTerm=term=>{
  resetMarks();
  if(!term)return;
  const paragraphs=[...root.querySelectorAll('.fiction-unified-text p')];
  paragraphs.forEach(p=>{
   if(!p.dataset.readerOriginal)p.dataset.readerOriginal=p.textContent;
   const text=p.dataset.readerOriginal;
   const lower=text.toLocaleLowerCase(),needle=term.toLocaleLowerCase();
   let from=0,at=lower.indexOf(needle,from),frag=document.createDocumentFragment();
   while(at!==-1){
    frag.append(document.createTextNode(text.slice(from,at)));
    const mark=document.createElement('mark');mark.textContent=text.slice(at,at+term.length);
    matches.push(mark);frag.append(mark);from=at+term.length;at=lower.indexOf(needle,from);
   }
   frag.append(document.createTextNode(text.slice(from)));
   if(matches.length)p.replaceChildren(frag);
  });
  page.querySelector('[data-reader-search-count]').textContent=matches.length+' results';
  page.querySelector('[data-reader-search-status]').textContent=matches.length?'Select Next or Previous to move through matches.':'No matches found. Try another word.';
 };
 const jumpMatch=step=>{
  if(!matches.length)return;
  activeMatch=(activeMatch+step+matches.length)%matches.length;
  matches.forEach((m,i)=>m.classList.toggle('reader-current-match',i===activeMatch));
  matches[activeMatch].scrollIntoView({behavior:'smooth',block:'center'});
  page.querySelector('[data-reader-search-count]').textContent=(activeMatch+1)+' of '+matches.length;
 };
 page.querySelector('[data-reader-back]').addEventListener('click',()=>showView('fiction-detail'));
 page.querySelector('[data-reader-settings]').addEventListener('click',()=>showPanel(settingsPanel));
 page.querySelector('[data-reader-menu]').addEventListener('click',()=>showPanel(menuPanel));
 page.querySelectorAll('[data-reader-close]').forEach(b=>b.addEventListener('click',closePanels));
 page.querySelectorAll('[data-reader-theme]').forEach(b=>b.addEventListener('click',()=>applyTheme(b.dataset.readerTheme)));
 page.querySelector('[data-reader-font-decrease]').addEventListener('click',()=>applyFont(saved.fontSize-1));
 page.querySelector('[data-reader-font-increase]').addEventListener('click',()=>applyFont(saved.fontSize+1));
 page.querySelector('[data-reader-bookmark]').addEventListener('click',()=>{
  saved.bookmark=!saved.bookmark;
  if(saved.bookmark)saved.bookmarkPosition=page.scrollTop;
  updateBookmark();store();
 });
 page.querySelector('[data-reader-search-open]').addEventListener('click',()=>{showPanel(searchPanel);searchInput.focus();});
 searchInput.addEventListener('input',()=>highlightTerm(searchInput.value.trim()));
 page.querySelector('[data-reader-search-next]').addEventListener('click',()=>jumpMatch(1));
 page.querySelector('[data-reader-search-prev]').addEventListener('click',()=>jumpMatch(-1));
 searchInput.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();jumpMatch(1);}if(e.key==='Escape')closePanels();});
 page.addEventListener('scroll',setScrollChrome,{passive:true});
 document.addEventListener('click',e=>{if(!page.contains(e.target))return;if(!e.target.closest('.fiction-reader-panel,.fiction-reader-topbar'))closePanels();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')closePanels();});
 window.addEventListener('pedTalkFictionPdfReady',()=>{
  const article=root.querySelector('.fiction-unified-text');
  if(article&&!article.querySelector('.fiction-reader-title-page')){
   const title=document.createElement('header');title.className='fiction-reader-title-page';
   title.innerHTML='<small>PED-TALK · FICTION ARCHIVE</small><h1>THE BLACK MAN’S JESUS</h1><p>A SHORT STORY</p>';
   article.prepend(title);
  }
  const text=root.querySelector('.fiction-unified-text')?.textContent||'';
  window.__pedTalkFictionWordCount=text.trim().split(/\s+/).filter(Boolean).length;
  requestAnimationFrame(()=>{page.scrollTop=Math.max(0,saved.scrollPosition||0);lastY=page.scrollTop;updateProgress();});
 });
 applyTheme(saved.theme);applyFont(saved.fontSize);updateBookmark();
 requestAnimationFrame(()=>{if(root.querySelector('.fiction-unified-text')){page.scrollTop=Math.max(0,saved.scrollPosition||0);updateProgress();}});
})();


/* PED-Talk home skeleton first-paint release. */
document.addEventListener('DOMContentLoaded', function () {
  var home = document.getElementById('homeView');
  if (!home || home.getAttribute('data-home-skeleton') !== 'true') return;
  var released = false;
  function releaseHomeSkeleton() {
    if (released) return;
    released = true;
    window.setTimeout(function () {
      home.removeAttribute('data-home-skeleton');
    }, 480);
  }
  /* Keep the placeholder brief; never hold the page hostage to a remote image. */
  window.setTimeout(releaseHomeSkeleton, 1250);
  window.requestAnimationFrame(function () {
    window.requestAnimationFrame(releaseHomeSkeleton);
  });
}, { once: true });


/* World icon lifecycle: opening globe (30s, user may advance early) -> locked map (3m) -> interactive globe/map window (30s) -> locked map (3m) -> repeat. */
document.addEventListener('DOMContentLoaded', function () {
  var footer=document.querySelector('.bottom-nav');
  var worldButton=footer&&footer.querySelector('[data-view="world"]');
  if(!footer||!worldButton||footer.dataset.worldCycleBound==='true')return;
  footer.dataset.worldCycleBound='true';
  var phase='opening-globe';
  var timer=0;
  function setGlobe(){footer.classList.remove('world-curve-ready');worldButton.setAttribute('data-world-phase','globe');}
  function setMap(){footer.classList.add('world-curve-ready');worldButton.setAttribute('data-world-phase','map');}
  function enterLockedMap(){phase='locked-map';setMap();window.clearTimeout(timer);timer=window.setTimeout(beginOpening,180000);}
  function beginInteractiveGlobe(){phase='interactive-globe';setGlobe();window.clearTimeout(timer);timer=window.setTimeout(enterLockedMap,30000);}
  function beginOpening(){phase='opening-globe';setGlobe();window.clearTimeout(timer);timer=window.setTimeout(enterLockedMap,30000);}
  worldButton.addEventListener('click',function(){
    if(phase==='opening-globe')enterLockedMap();
    else if(phase==='interactive-globe'){if(footer.classList.contains('world-curve-ready'))setGlobe();else setMap();}
  });
  /* The first locked map lasts 3 minutes, then the 30-second user-toggle window begins. */
  phase='opening-globe';setGlobe();window.clearTimeout(timer);timer=window.setTimeout(function(){phase='first-locked-map';setMap();timer=window.setTimeout(beginInteractiveGlobe,180000);},30000);
  /* The user may advance the opening globe early; after that the 3-minute lock applies. */
  worldButton.addEventListener('click',function openingAdvance(){
    if(phase!=='opening-globe')return;
    phase='first-locked-map';setMap();window.clearTimeout(timer);timer=window.setTimeout(beginInteractiveGlobe,180000);
  },{capture:true});
}, {once:true});

/* PED-TALK player spec v2: seek progress, useful About panel, extras, and layout audit. */
(()=>{
 const $=id=>document.getElementById(id), seek=$('nowPlayingSeek');
 const episode=()=>window.pedTalkActiveEpisode||{};
 const syncProgress=()=>{if(!seek)return;const max=Number(seek.max)||1000;seek.style.setProperty('--player-progress',((Number(seek.value)||0)/max*100)+'%');};
 if(seek){seek.addEventListener('input',syncProgress);seek.addEventListener('change',syncProgress);}
 const syncAbout=()=>{
  const ep=episode(), title=$('nowPlayingTitle'), meta=$('nowPlayingAboutMeta'), desc=$('nowPlayingAboutDescription');
  if(title&&$('nowPlayingAboutHeading'))$('nowPlayingAboutHeading').textContent='About '+(title.textContent||'this episode');
  const parts=[];if(typeof episodeNumber==='function'&&episodeNumber(ep))parts.push('Season '+String(episodeSeason(ep)).padStart(2,'0')+' · Episode '+String(episodeNumber(ep)).padStart(2,'0'));else if(ep.episodeNumber||ep.number||ep.episode)parts.push('Episode '+(ep.episodeNumber||ep.number||ep.episode));if(ep.releaseDate||ep.date||ep.publishedAt||ep.published)parts.push(ep.releaseDate||ep.date||ep.publishedAt||ep.published);if(ep.duration)parts.push(String(ep.duration));
  if(meta)meta.textContent=parts.join(' · ')||'PED-TALK PODCAST';
  const copy=ep.description||ep.summary||ep.showNotes||ep.notes||ep.about||ep.synopsis;
  if(desc){const plain=typeof copy==='string'&&copy.trim()?copy.trim():'';const box=document.createElement('div');box.innerHTML=plain;desc.textContent=plain?(box.textContent||box.innerText||plain).replace(/\s+/g,' ').trim():'Episode notes have not been provided for this episode yet.';}
 };
 const origSync=window.syncNowPlaying;
 if(typeof origSync==='function'&&!origSync.__specV2){window.syncNowPlaying=function(){origSync.apply(this,arguments);syncProgress();syncAbout();};window.syncNowPlaying.__specV2=true;}
 const speed=$('nowPlayingSpeed'),sleep=$('nowPlayingSleep'),aboutBtn=$('nowPlayingAboutButton'),about=$('nowPlayingAbout');
 let sleepTimer=null,sleepIndex=0;const sleeps=[0,15,30,60,'end'];
 sleep?.addEventListener('click',()=>{sleepIndex=(sleepIndex+1)%sleeps.length;if(sleepTimer){clearTimeout(sleepTimer);sleepTimer=null;}const choice=sleeps[sleepIndex];sleep.classList.toggle('is-active',choice!==0);if(choice===0){sleep.textContent='Sleep';return;}if(choice==='end'){sleep.textContent='Ep. end';const onEnd=()=>{persistentAudio?.pause();persistentAudio?.removeEventListener('ended',onEnd);sleep.classList.remove('is-active');sleep.textContent='Sleep';sleepIndex=0;};persistentAudio?.addEventListener('ended',onEnd,{once:true});sleep.textContent='Ep. end';return;}const deadline=Date.now()+choice*60000;sleep.textContent=choice+' min';sleepTimer=setTimeout(()=>{persistentAudio?.pause();sleep.classList.remove('is-active');sleep.textContent='Sleep';sleepIndex=0;sleepTimer=null;},choice*60000);const timerTick=()=>{if(!sleepTimer)return;const left=Math.max(0,deadline-Date.now());sleep.textContent=Math.floor(left/60000)+':'+String(Math.floor(left/1000)%60).padStart(2,'0');if(left>0)setTimeout(timerTick,1000);};timerTick();});
 aboutBtn?.addEventListener('click',()=>{syncAbout();about?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});about?.focus({preventScroll:true});});
 document.querySelectorAll('#nowPlaying button').forEach(b=>b.addEventListener('click',()=>{if(b.id!=='nowPlayingAboutButton')syncProgress();},{passive:true}));
 if(/[?&]debug(?:[=&]|$)/.test(location.search))document.body.classList.add('pedtalk-player-debug');
 window.verifyLayout=async function(){
  const root=$('nowPlaying');if(!root)return false;if(root.hidden&&typeof openNowPlaying==='function'&&persistentAudio?.src)openNowPlaying(null);
  await new Promise(r=>setTimeout(r,650));const R=id=>$(id)?.getBoundingClientRect(),mid=r=>r.left+r.width/2,near=(a,b,t=1)=>Math.abs(a-b)<=t,W=root.getBoundingClientRect().width-48,cx=innerWidth/2,checks=[];
  const add=(name,ok,got)=>checks.push({check:name,ok:!!ok,got:String(got)});
  const controls=$('nowPlaying')?.querySelector('.now-playing-controls'), ids=['nowPlayingPreviousEpisode','nowPlayingPrevious','nowPlayingToggle','nowPlayingNext','nowPlayingNextEpisode'];
  add('player fixed to viewport',getComputedStyle(root).position==='fixed',getComputedStyle(root).position);
  add('player above app navigation',Number(getComputedStyle(root).zIndex)>=1000,getComputedStyle(root).zIndex);
  add('controls use five equal columns',getComputedStyle(controls).gridTemplateColumns.split(' ').length===5,getComputedStyle(controls).gridTemplateColumns);
  add('play is 72 x 72',near(R('nowPlayingToggle').width,72)&&near(R('nowPlayingToggle').height,72),R('nowPlayingToggle').width+'x'+R('nowPlayingToggle').height);
  add('play centred on screen',near(mid(R('nowPlayingToggle')),cx),mid(R('nowPlayingToggle'))-cx);
  add('prev/next tap areas 48 x 48', ['nowPlayingPreviousEpisode','nowPlayingNextEpisode'].every(id=>near(R(id).width,48)&&near(R(id).height,48)),R('nowPlayingPreviousEpisode').width);
  add('skip tap areas 56 x 56',['nowPlayingPrevious','nowPlayingNext'].every(id=>near(R(id).width,56)&&near(R(id).height,56)),R('nowPlayingPrevious').width);
  add('extras have three equal cells', ['nowPlayingSpeed','nowPlayingSleep','nowPlayingAboutButton'].every(id=>near(R(id).width,(W-16)/3,1.1)),['nowPlayingSpeed','nowPlayingSleep','nowPlayingAboutButton'].map(id=>R(id).width).join(' / '));
  add('extras are 44px high',['nowPlayingSpeed','nowPlayingSleep','nowPlayingAboutButton'].every(id=>near(R(id).height,44)),R('nowPlayingSpeed').height);
  add('seek is 24px high',near(R('nowPlayingSeek').height,24),R('nowPlayingSeek').height);
  add('no horizontal page overflow',document.documentElement.scrollWidth<=innerWidth+1,document.documentElement.scrollWidth);
  console.table(checks);return checks.every(c=>c.ok);
 };
 syncProgress();syncAbout();
})();
