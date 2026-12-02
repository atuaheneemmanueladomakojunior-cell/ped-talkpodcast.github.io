/* PED-Talk profile + personal streak studio. No app navigation is intercepted. */
(()=>{
 const $=id=>document.getElementById(id);
 const trigger=$('pedtalkProfileTrigger'), studio=$('pedStreakStudio'), dialog=studio?.querySelector('.ped-streak-dialog');
 if(!trigger||!studio||!dialog)return;
 const KEY='pedtalk-streak-progress-v1', BADGE='pedtalk-streak-badge-v1';
 const DEFAULT='./assets/user-streak-flame.jpg';
 const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}};
 const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
 const dates=()=>{const raw=read(KEY,{});return Array.isArray(raw.days)?raw.days.filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x)):[]};
 function render(){
  const days=dates(), today=new Date(), todayKey=iso(today), weekStart=new Date(today);weekStart.setHours(0,0,0,0);weekStart.setDate(weekStart.getDate()-(weekStart.getDay()+6)%7);
  let streak=0, cursor=new Date(today); if(!days.includes(todayKey))cursor.setDate(cursor.getDate()-1);
  while(days.includes(iso(cursor))&&streak<366){streak++;cursor.setDate(cursor.getDate()-1)}
  $('pedStreakCount').textContent=String(streak);
  $('pedStreakStatus').textContent=days.length?`${days.length} listening day${days.length===1?'':'s'} recorded on this device.`:'No listening days have been recorded yet. Your progress will appear here as the app records daily listening.';
  const labels=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];$('pedStreakWeek').innerHTML='';
  labels.forEach((label,i)=>{const d=new Date(weekStart);d.setDate(d.getDate()+i);const key=iso(d),active=days.includes(key),cell=document.createElement('div');cell.className='ped-streak-day'+(active?' is-active':'')+(key===todayKey?' is-today':'');cell.innerHTML=`<span>${label}</span><i>${active?'✓':d.getDate()}</i>`;$('pedStreakWeek').appendChild(cell)});
  const badge=read(BADGE,DEFAULT);$('pedStreakBadgePreview').src=badge;$('pedStreakHeroImage').src=badge;
 }
 function open(){render();studio.hidden=false;studio.setAttribute('aria-hidden','false');document.body.classList.add('ped-streak-open');$('pedStreakClose').focus()}
 function close(){studio.hidden=true;studio.setAttribute('aria-hidden','true');document.body.classList.remove('ped-streak-open');trigger.focus()}
 trigger.addEventListener('click',open);$('pedStreakClose').addEventListener('click',close);
 studio.addEventListener('click',e=>{if(e.target===studio)close()});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!studio.hidden)close()});
 $('pedStreakUpload').addEventListener('change',e=>{const file=e.target.files?.[0];if(!file)return;if(!file.type.startsWith('image/')){$('pedStreakNote').textContent='Please choose an image file.';return}const reader=new FileReader();reader.onload=()=>{try{localStorage.setItem(BADGE,JSON.stringify(reader.result));$('user-streak-badge').querySelector('img').src=reader.result;render();$('pedStreakNote').textContent='Your badge image has been updated on this device.'}catch{$('pedStreakNote').textContent='This image is too large to save. Try a smaller image.'}};reader.readAsDataURL(file);e.target.value=''});
 $('pedStreakResetBadge').addEventListener('click',()=>{localStorage.removeItem(BADGE);$('user-streak-badge').querySelector('img').src=DEFAULT;render();$('pedStreakNote').textContent='Default flame badge restored.'});
 const saved=read(BADGE,null);if(saved)$('user-streak-badge').querySelector('img').src=saved;
 // Remove a stale first-paint mask if an earlier cached build left it in place.
 const home=$('homeView');if(home)home.removeAttribute('data-home-skeleton');
})();
