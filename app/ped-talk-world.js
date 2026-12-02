(function(){
  'use strict';
  function init(){
    var root=document.getElementById('pedTalkWorldView');if(!root)return;
    var world=root.querySelector('.world-stage'),worldVideo=document.getElementById('pedTalkWorldVideo');
    var cinema=document.getElementById('worldCinemaView'),cinemaVideo=document.getElementById('anagkazoCoverFlowVideo');
    var back=document.getElementById('worldBackButton');
    var voices=document.getElementById('worldCommentZones'),playButton=document.getElementById('cinemaPlayButton'),moreButton=document.getElementById('cinemaMoreButton'),moreInfo=document.getElementById('cinemaMoreInfo');
    var showRoot=document.getElementById('theShowView'),showVideo=document.getElementById('anagkazoShowCoverFlowVideo'),showInView=true;
    var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function active(){return !root.hidden&&document.visibilityState==='visible';}
    function inCinema(){return active()&&cinema&&!cinema.hidden;}
    function play(video){if(!video)return;var p=video.play();if(p&&p.catch)p.catch(function(){});}
    function syncShow(){if(!showVideo||!showRoot)return;if(!showRoot.hidden&&document.visibilityState==='visible'&&showInView)play(showVideo);else showVideo.pause();}
    function sync(){if(active()&&cinema&&cinema.hidden){play(worldVideo);if(cinemaVideo)cinemaVideo.pause();}else if(inCinema()){if(worldVideo)worldVideo.pause();play(cinemaVideo);}else{if(worldVideo)worldVideo.pause();if(cinemaVideo){cinemaVideo.pause();cinemaVideo.muted=true;cinemaVideo.controls=false;}}syncShow();}
    function returnWorld(){if(!cinema)return;cinema.hidden=true;if(world)world.hidden=false;root.classList.remove('world-cinema-active');sync();}
    if(world)world.addEventListener('click',function(e){if(e.target.closest('button'))return;enterCinema();});
    if(playButton)playButton.addEventListener('click',function(){if(!cinemaVideo)return;cinemaVideo.controls=true;cinemaVideo.muted=false;play(cinemaVideo);if(cinemaVideo.requestFullscreen)cinemaVideo.requestFullscreen().catch(function(){});else if(cinemaVideo.webkitEnterFullscreen)cinemaVideo.webkitEnterFullscreen();});
    if(moreButton&&moreInfo)moreButton.addEventListener('click',function(){var expanded=moreButton.getAttribute('aria-expanded')==='true';moreButton.setAttribute('aria-expanded',String(!expanded));moreInfo.hidden=expanded;});
    if(worldVideo&&voices){
      var zones=Array.prototype.slice.call(document.querySelectorAll('#worldCommentZones .world-comment-zone'));
      var seedComments=[
        {id:'listener-gh-001',message:'Your podcast. I listen to it every morning. But there are no new episodes.',source:'UNKNOWN · GHANA'},
        {id:'listener-gh-002',message:'I’ve been waiting for a while now 😭',source:'UNKNOWN · GHANA'},
        {id:'listener-gh-003',message:'Thank you 😭',source:'UNKNOWN · GHANA'}
      ];
      var historyKey='pedtalk.world.comment-lifecycle.v2';
      var comments=seedComments.slice(),commentTimers=[],commentRun=0,commentsStarted=false,worldReady=false,importedCommentIds={},fallbackLastSlot='',fallbackInterval=null;
      function localDay(date){var d=date||new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
      function dayNumber(day){return Date.parse(day+'T00:00:00');}
      function readHistory(){try{var saved=localStorage.getItem(historyKey);if(saved)return JSON.parse(saved)||{};var legacy=JSON.parse(localStorage.getItem('pedtalk.world.comment-impressions.v1')||'{}'),migrated={};Object.keys(legacy).forEach(function(id){var stamp=Number(legacy[id]);if(stamp)migrated[id]={stage:0,firstDay:localDay(new Date(stamp))};});if(Object.keys(migrated).length)saveHistory(migrated);return migrated;}catch(e){return {};}}
      function saveHistory(value){try{localStorage.setItem(historyKey,JSON.stringify(value));}catch(e){}}
      function shuffle(items){var a=items.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t;}return a;}
      function mergeComments(items){
        var incoming=Array.isArray(items)?items:[],map={};
        incoming.forEach(function(c,i){if(c&&c.message)importedCommentIds[String(c.id||('world-comment-'+i))]=true;});
        comments.concat(incoming).forEach(function(c,i){
          if(!c||!c.message)return;
          var id=String(c.id||('world-comment-'+i));
          map[id]={id:id,message:String(c.message).trim(),source:String(c.source||c.authorLabel||'UNKNOWN · GHANA')};
        });
        comments=Object.keys(map).map(function(k){return map[k];});
      }
      function freshImportedComments(){
        var history=readHistory();
        return eligibleComments().filter(function(c){return !!importedCommentIds[c.id]&&!history[c.id]&&!seedComments.some(function(seed){return seed.id===c.id;});});
      }
      function loadCommentFeed(){
        var supplied=window.PEDTALK_WORLD_COMMENTS;
        if(Array.isArray(supplied))mergeComments(supplied);
        fetch('../data/world-comments.json',{cache:'no-store'}).then(function(r){if(!r.ok)throw new Error('No feed');return r.json();}).then(function(data){
          var list=Array.isArray(data)?data:(data&&Array.isArray(data.comments)?data.comments:[]);
          mergeComments(list);
          if(worldReady){var fresh=freshImportedComments();if(fresh.length){clearZones();runCommentSequence(fresh);}}
        }).catch(function(){});
      }
      function eligibleComments(){
        var history=readHistory(),today=localDay(),todayMs=dayNumber(today);
        return comments.filter(function(c){
          if(importedCommentIds[c.id]&&window.__PEDTALK_WORLD_POSTS_ALLOWED__===false)return false;
          var state=history[c.id];if(!state)return true;
          if(state.stage===2)return state.stageDay===today;
          if(state.stage===1)return state.stageDay===today||todayMs-dayNumber(state.stageDay)>=30*86400000;
          return state.firstDay===today||todayMs-dayNumber(state.firstDay)>=7*86400000;
        });
      }
      function markDisplayed(comment){
        var history=readHistory(),today=localDay(),todayMs=dayNumber(today),state=history[comment.id];
        if(!state){history[comment.id]={stage:0,firstDay:today};}
        else if(state.stage===0&&todayMs-dayNumber(state.firstDay)>=7*86400000){history[comment.id]={stage:1,firstDay:state.firstDay,stageDay:today};}
        else if(state.stage===1&&todayMs-dayNumber(state.stageDay)>=30*86400000){history[comment.id]={stage:2,firstDay:state.firstDay,stageDay:today};}
        saveHistory(history);
      }
      function clearZones(){
        commentTimers.forEach(function(t){clearTimeout(t);});commentTimers=[];
        zones.forEach(function(z){z.classList.remove('is-visible');var q=z.querySelector('.world-africa-quote');if(q)q.textContent='';});
      }
      function dwellFor(count){return count>=15?20000:count>=10?25000:count>=5?30000:35000;}
      function repeatsFor(count){return count>=10?2:3;}
      function displayBatch(batch,delay){
        var positions=shuffle(zones.map(function(_,i){return i;}));
        batch.forEach(function(comment,index){
          var zone=zones[positions[index]];if(!zone)return;
          var quote=zone.querySelector('.world-africa-quote'),source=zone.querySelector('.world-africa-source');
          if(quote)quote.textContent='“'+comment.message+'”';
          if(source)source.textContent=comment.source;
          markDisplayed(comment);
          commentTimers.push(setTimeout(function(){zone.classList.add('is-visible');},delay+index*500));
        });
      }
      function runCommentSequence(sourceComments){
        clearZones();
        var eligible=shuffle(Array.isArray(sourceComments)?sourceComments:eligibleComments()),count=eligible.length;
        if(!count)return;
        var dwell=dwellFor(count),rounds=repeatsFor(count),batches=[];
        for(var i=0;i<eligible.length;i+=5)batches.push(eligible.slice(i,i+5));
        // A 30-second succession means a minimum 30s start-to-start cycle
        // for each complete pass. If the full feed needs longer, never cut
        // a comment short: the cycle expands to fit every batch at full dwell.
        var passDuration=batches.length*dwell,cycleDuration=Math.max(30000,passDuration);
        var round=0,startedAt=Date.now(),batchIndex=0,layoutStep=0;
        var layouts=['base','horizontal','diagonal','vertical'];
        function nextBatch(){
          if(batchIndex>=batches.length){
            round++;
            if(round>=rounds){clearZones();return;}
            var nextStart=startedAt+cycleDuration*round;
            commentTimers.push(setTimeout(function(){
              startedAt=nextStart;batchIndex=0;nextBatch();
            },Math.max(0,nextStart-Date.now())));
            return;
          }
          clearZones();
          if(voices)voices.setAttribute('data-layout',layouts[layoutStep%layouts.length]);
          displayBatch(batches[batchIndex],0);
          batchIndex++;layoutStep++;
          commentTimers.push(setTimeout(nextBatch,dwell));
        }
        nextBatch();
      }
      function oldFallbackComments(){
        var history=readHistory();
        var older=comments.filter(function(c){return seedComments.some(function(seed){return seed.id===c.id;})||!!history[c.id];});
        return older.length?older:seedComments.slice();
      }
      function runFallbackGroup(){
        var pool=shuffle(oldFallbackComments()),batch=pool.slice(0,Math.max(1,Math.min(5,zones.length)));
        if(!batch.length)return;
        var repeat=0,layoutStep=0,layouts=['base','horizontal','diagonal'];
        function showAgain(){
          if(!worldReady||!active()) { clearZones(); return; }
          clearZones();
          if(voices)voices.setAttribute('data-layout',layouts[layoutStep%layouts.length]);
          displayBatch(batch,0);
          repeat++;layoutStep++;
          if(repeat<3)commentTimers.push(setTimeout(showAgain,dwellFor(batch.length)));
          else commentTimers.push(setTimeout(clearZones,dwellFor(batch.length)));
        }
        showAgain();
      }
      function checkFallbackSchedule(){
        if(!worldReady||!active()||!window.PEDTalkWorldCommentSchedule)return;
        var slot=window.PEDTalkWorldCommentSchedule.getFallbackWindow(new Date());
        if(!slot||slot.key===fallbackLastSlot)return;
        var fresh=freshImportedComments();
        if(fresh.length)return;
        fallbackLastSlot=slot.key;
        try{localStorage.setItem(historyKey+'.fallback-slot',fallbackLastSlot);}catch(e){}
        runFallbackGroup();
      }
      window.addEventListener('pedtalk:world-posts',function(event){
        var incoming=event&&event.detail&&Array.isArray(event.detail.posts)?event.detail.posts:[];
        if(!incoming.length)return;
        mergeComments(incoming);
        var fresh=freshImportedComments();
        if(worldReady&&active()){
          if(window.__PEDTALK_WORLD_DAILY_FEATURE__&&incoming.length)runCommentSequence(incoming);
          else if(fresh.length)runCommentSequence(fresh);
        }
      });
      function updateWorldComments(){
        var duration=worldVideo.duration;if(!isFinite(duration)||duration<=0)return;
        var reached=worldVideo.currentTime>=duration*.42;
        worldReady=reached;
        if(reached&&!commentsStarted){
          commentsStarted=true;commentRun++;
          var fresh=freshImportedComments();
          if(fresh.length)runCommentSequence(fresh);else checkFallbackSchedule();
        }
        else if(!reached&&commentsStarted){commentsStarted=false;commentRun++;clearZones();}
      }
      try{fallbackLastSlot=localStorage.getItem(historyKey+'.fallback-slot')||'';}catch(e){}
      loadCommentFeed();
      fallbackInterval=setInterval(checkFallbackSchedule,15000);
      worldVideo.addEventListener('timeupdate',updateWorldComments);
      worldVideo.addEventListener('seeked',updateWorldComments);
      worldVideo.addEventListener('ended',function(){commentsStarted=false;worldReady=false;clearZones();});
    }
    var rootObserver=new MutationObserver(sync);rootObserver.observe(root,{attributes:true,attributeFilter:['hidden']});
    if(showRoot){var showObserver=new MutationObserver(syncShow);showObserver.observe(showRoot,{attributes:true,attributeFilter:['hidden']});}
    if(showVideo&&'IntersectionObserver'in window){var io=new IntersectionObserver(function(entries){showInView=!!(entries[0]&&entries[0].isIntersecting);syncShow();},{threshold:.12});io.observe(showVideo);}
    document.addEventListener('visibilitychange',sync);window.addEventListener('pagehide',function(){if(worldVideo)worldVideo.pause();if(cinemaVideo)cinemaVideo.pause();if(showVideo)showVideo.pause();});sync();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
