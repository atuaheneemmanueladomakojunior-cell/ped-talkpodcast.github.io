(function () {
  'use strict';

  var view = document.getElementById('pedTalkWorldView');
  if (!view) return;

  var supabase = null;
  var channel = null;
  var pollTimer = null;
  var refreshBusy = false;
  var knownPostIds = Object.create(null);
  var lastErrorAt = 0;
  var dailyOpenCount = (function () {
    var today = new Date().toLocaleDateString('en-CA');
    var key = 'pedtalk.world.daily-app-opens.v1';
    try {
      var saved = JSON.parse(localStorage.getItem(key) || '{}');
      var count = saved.day === today ? Number(saved.count || 0) + 1 : 1;
      localStorage.setItem(key, JSON.stringify({ day: today, count: count }));
      return count;
    } catch (_) {
      return 1;
    }
  })();
  // Opens 1–3 feature fresh World posts; opens 4–5 are quiet; from open 6
  // onward posts return to the established globe rotation/lifecycle.
  window.__PEDTALK_WORLD_DAILY_FEATURE__ = dailyOpenCount <= 3;
  window.__PEDTALK_WORLD_POSTS_ALLOWED__ = dailyOpenCount <= 3 || dailyOpenCount >= 6;

  function isWorldOpen() {
    return !view.hidden && document.visibilityState === 'visible';
  }

  function getClient() {
    try {
      return window.PEDTalkAuth && window.PEDTalkAuth.getSupabaseClient
        ? window.PEDTalkAuth.getSupabaseClient()
        : null;
    } catch (_) {
      return null;
    }
  }

  function toGlobePost(row) {
    if (!row || !row.id || !row.body || row.status !== 'approved') return null;
    var author = row.is_anonymous
      ? 'ANONYMOUS · THE WORLD'
      : String(row.display_name || 'PED-TALK MEMBER').trim().toUpperCase() + ' · THE WORLD';
    return {
      id: 'world-post-' + String(row.id),
      message: String(row.body).trim(),
      source: author
    };
  }

  async function refresh() {
    if (!isWorldOpen() || refreshBusy || !window.__PEDTALK_WORLD_POSTS_ALLOWED__) return;
    if (!supabase) supabase = getClient();
    if (!supabase) return;

    refreshBusy = true;
    try {
      var dayStart = new Date();
      dayStart.setHours(0, 0, 0, 0);
      var result = await supabase
        .from('world_feed')
        .select('id, body, is_anonymous, display_name, created_at, status')
        .eq('status', 'approved')
        .gte('created_at', dayStart.toISOString())
        .order('created_at', { ascending: false })
        .limit(15);

      if (result.error) throw result.error;

      var rows = Array.isArray(result.data) ? result.data.slice().reverse() : [];
      var unseen = [];
      rows.forEach(function (row) {
        var post = toGlobePost(row);
        if (!post || knownPostIds[post.id]) return;
        knownPostIds[post.id] = true;
        unseen.push(post);
      });

      if (unseen.length) {
        window.dispatchEvent(new CustomEvent('pedtalk:world-posts', {
          detail: { posts: unseen }
        }));
      }
    } catch (error) {
      var now = Date.now();
      if (now - lastErrorAt > 60000) {
        console.warn('PED-Talk World posts could not refresh yet.', error);
        lastErrorAt = now;
      }
    } finally {
      refreshBusy = false;
    }
  }

  function stopPolling() {
    if (pollTimer) window.clearInterval(pollTimer);
    pollTimer = null;
  }

  function syncPolling() {
    if (!isWorldOpen()) {
      stopPolling();
      return;
    }
    refresh();
    if (!pollTimer) pollTimer = window.setInterval(refresh, 30000);
  }

  function connectRealtime() {
    if (!supabase || channel) return;
    try {
      channel = supabase
        .channel('pedtalk-world-globe-posts')
        .on('postgres_changes', {
          event: 'INSERT', schema: 'public', table: 'world_posts'
        }, function () { refresh(); })
        .subscribe();
    } catch (error) {
      // The 30-second feed refresh remains the reliable fallback.
      channel = null;
    }
  }

  function start() {
    supabase = getClient();
    if (!supabase) return;
    connectRealtime();
    syncPolling();
  }

  var observer = new MutationObserver(syncPolling);
  observer.observe(view, { attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('visibilitychange', syncPolling);
  window.addEventListener('pedtalk:auth-ready', start);
  if (getClient()) start();
})();
