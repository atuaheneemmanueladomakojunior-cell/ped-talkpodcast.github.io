(function () {
  'use strict';

  const opener = document.getElementById('worldPostOpen');
  const panel = document.getElementById('worldPostPanel');
  const handle = document.getElementById('worldPostHandle');
  const header = document.getElementById('worldPostHeader');
  const form = document.getElementById('worldPostForm');
  const input = document.getElementById('worldPostMessage');
  const send = document.getElementById('worldPostSubmit');
  const status = document.getElementById('worldPostStatus');
  const thread = document.getElementById('worldPostThread');
  const anonymousSwitch = document.getElementById('worldAnonymousSwitch');
  const composerAvatar = document.getElementById('worldPostComposerAvatar');
  const presence = document.getElementById('worldPostPresence');
  const presenceAvatars = document.getElementById('worldPostPresenceAvatars');
  if (!opener || !panel || !form || !input || !send || !thread) return;

  let supabase = null;
  let currentUser = null;
  let displayName = 'Member';
  let isAnonymous = true;
  let realtimeChannel = null;
  let isSubscribed = false;
  let openerElement = null;
  let loading = false;
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function initials(value) {
    return String(value || 'M').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase() || 'M';
  }

  function makeId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, char => {
      const random = Math.random() * 16 | 0;
      return (char === 'x' ? random : (random & 3 | 8)).toString(16);
    });
  }

  function setStatus(message, isError) {
    if (!status) return;
    status.textContent = message || '';
    status.classList.toggle('is-error', Boolean(isError));
  }

  function updateAnonymousState() {
    if (anonymousSwitch) {
      anonymousSwitch.setAttribute('aria-checked', String(isAnonymous));
      anonymousSwitch.setAttribute('aria-label', isAnonymous ? 'Anonymous posting is on' : 'Anonymous posting is off');
      anonymousSwitch.title = isAnonymous ? 'Post anonymously' : 'Post as ' + displayName;
    }
    if (composerAvatar) {
      composerAvatar.textContent = isAnonymous ? '?' : initials(displayName);
      composerAvatar.classList.toggle('is-anonymous', isAnonymous);
    }
  }

  function updateComposerState() {
    const hasText = Boolean(input.value.trim());
    send.disabled = !hasText || loading || !currentUser;
    input.disabled = !currentUser;
    input.placeholder = currentUser ? (isAnonymous ? 'Write something to the world…' : 'Share as ' + displayName + '…') : 'Sign in to share your voice…';
    updateAnonymousState();
  }

  async function resolveDisplayName() {
    if (!supabase || !currentUser) return 'Member';
    try {
      const result = await supabase.rpc('world_current_display_name');
      if (!result.error && typeof result.data === 'string' && result.data.trim()) return result.data.trim();
    } catch (error) {}
    const emailName = String(currentUser.email || '').split('@')[0].trim();
    return emailName || 'Member';
  }

  function relativeTime(value) {
    const time = Date.parse(value || '');
    if (!Number.isFinite(time)) return 'just now';
    const seconds = Math.max(0, Math.floor((Date.now() - time) / 1000));
    if (seconds < 60) return 'just now';
    if (seconds < 3600) return Math.floor(seconds / 60) + 'm ago';
    if (seconds < 86400) return Math.floor(seconds / 3600) + 'h ago';
    if (seconds < 604800) return Math.floor(seconds / 86400) + 'd ago';
    return new Date(time).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }

  function createAvatar(name, anonymous, className) {
    const avatar = document.createElement('span');
    avatar.className = 'world-post-avatar' + (anonymous ? ' is-anonymous' : '') + (className ? ' ' + className : '');
    avatar.textContent = anonymous ? '?' : initials(name);
    avatar.setAttribute('aria-hidden', 'true');
    return avatar;
  }

  function renderPost(post) {
    const anonymous = Boolean(post.is_anonymous);
    const name = anonymous ? 'Anonymous' : (post.display_name || 'Member');
    const article = document.createElement('article');
    article.className = 'world-post-message';
    article.dataset.postId = post.id;
    article.appendChild(createAvatar(name, anonymous));

    const copy = document.createElement('div');
    copy.className = 'world-post-message-copy';
    const head = document.createElement('div');
    head.className = 'world-post-message-head';
    const strong = document.createElement('strong');
    strong.textContent = name;
    head.appendChild(strong);
    if (!anonymous && post.user_id) {
      const verified = document.createElement('span');
      verified.className = 'world-post-verified';
      verified.textContent = '✓';
      verified.setAttribute('aria-label', 'Verified member');
      head.appendChild(verified);
    }
    const time = document.createElement('time');
    time.className = 'world-post-time';
    time.dateTime = post.created_at || '';
    time.textContent = relativeTime(post.created_at);
    head.appendChild(time);
    copy.appendChild(head);
    const body = document.createElement('p');
    body.className = 'world-post-message-body';
    body.textContent = post.body || '';
    copy.appendChild(body);
    if (post.is_own && (post.status === 'pending' || post.status === 'declined')) {
      const waiting = document.createElement('span');
      waiting.className = 'world-post-waiting';
      waiting.textContent = post.status === 'declined'
        ? (post.moderation_reason || 'Not published. Please rephrase respectfully.')
        : 'Being checked automatically…';
      copy.appendChild(waiting);
    }
    article.appendChild(copy);
    return article;
  }

  function upsertPost(post) {
    if (!post || !post.id) return;
    thread.querySelectorAll('.world-post-empty, .world-post-loading').forEach(node => node.remove());
    const existing = thread.querySelector('[data-post-id="' + CSS.escape(post.id) + '"]');
    const next = renderPost(post);
    if (existing) existing.replaceWith(next);
    else thread.appendChild(next);
    if (thread.scrollHeight - thread.scrollTop - thread.clientHeight < 180 || post.is_own) {
      thread.scrollTop = thread.scrollHeight;
    }
  }

  function renderFeed(posts) {
    thread.replaceChildren();
    if (!posts || !posts.length) {
      const empty = document.createElement('p');
      empty.className = 'world-post-empty';
      empty.textContent = 'A quiet space for honest words. Be the first to share.';
      thread.appendChild(empty);
      return;
    }
    posts.forEach(upsertPost);
    thread.scrollTop = thread.scrollHeight;
  }

  async function loadFeed() {
    if (!supabase) return;
    const result = await supabase.from('world_feed').select('*').order('created_at', { ascending: true }).limit(60);
    if (result.error) {
      const message = /world_feed/i.test(result.error.message || '') ? 'The World feed is waiting for its Supabase setup SQL.' : 'The World feed could not be loaded right now.';
      setStatus(message, true);
      thread.replaceChildren();
      const empty = document.createElement('p');
      empty.className = 'world-post-empty';
      empty.textContent = message;
      thread.appendChild(empty);
      return;
    }
    renderFeed(result.data || []);
  }

  async function loadPostById(id) {
    if (!supabase || !id) return;
    const result = await supabase.from('world_feed').select('*').eq('id', id).maybeSingle();
    if (!result.error && result.data) upsertPost(result.data);
  }

  function renderPresence(state) {
    if (!presenceAvatars) return;
    const entries = Object.values(state || {}).flat().filter(entry => entry && entry.typing);
    const avatars = entries.slice(0, 2).map(entry => String(entry.avatar || '?'));
    if (!avatars.length) avatars.push(initials(displayName), '?');
    if (avatars.length === 1) avatars.push('?');
    presenceAvatars.replaceChildren();
    avatars.slice(0, 2).forEach(value => {
      const avatar = document.createElement('span');
      avatar.className = 'world-post-presence-avatar';
      avatar.textContent = value;
      presenceAvatars.appendChild(avatar);
    });
    if (presence) presence.setAttribute('aria-label', entries.length ? entries.length + ' member' + (entries.length === 1 ? '' : 's') + ' typing' : 'World members are here');
  }

  async function trackTyping() {
    if (!realtimeChannel || !isSubscribed || typeof realtimeChannel.track !== 'function') return;
    try {
      const typing = !panel.hidden && document.activeElement === input && Boolean(input.value.trim());
      await realtimeChannel.track({ typing, avatar: isAnonymous ? '?' : initials(displayName) });
    } catch (error) {}
  }

  function connectRealtime() {
    if (!supabase || realtimeChannel) return;
    const presenceKey = window.crypto && typeof window.crypto.randomUUID === 'function'
      ? window.crypto.randomUUID()
      : 'world-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
    realtimeChannel = supabase.channel('world_feed', {
      config: { private: true, presence: { key: presenceKey } }
    });
    realtimeChannel
      .on('broadcast', { event: 'approved_post' }, message => {
        const id = message && message.payload && message.payload.id;
        if (id) loadPostById(id);
      })
      .on('presence', { event: 'sync' }, () => renderPresence(realtimeChannel.presenceState()));
    realtimeChannel.subscribe(async channelStatus => {
      if (channelStatus === 'SUBSCRIBED') {
        isSubscribed = true;
        await trackTyping();
        renderPresence(realtimeChannel.presenceState());
      }
    });
  }

  function openSheet() {
    if (!panel.hidden) return;
    openerElement = document.activeElement;
    panel.hidden = false;
    panel.setAttribute('aria-hidden', 'false');
    document.body.classList.add('world-post-open');
    updateComposerState();
    loadFeed();
    window.requestAnimationFrame(() => {
      if (currentUser) input.focus({ preventScroll: true });
      else if (anonymousSwitch) anonymousSwitch.focus({ preventScroll: true });
      else handle?.focus({ preventScroll: true });
    });
  }

  function closeSheet() {
    if (panel.hidden) return;
    panel.hidden = true;
    panel.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('world-post-open');
    if (realtimeChannel && isSubscribed) trackTyping();
    if (openerElement && typeof openerElement.focus === 'function') openerElement.focus({ preventScroll: true });
  }

  opener.addEventListener('click', event => { event.preventDefault(); openSheet(); });
  handle?.addEventListener('click', closeSheet);
  panel.addEventListener('click', event => { if (event.target === panel) closeSheet(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !panel.hidden) { event.preventDefault(); closeSheet(); } });

  let headerStartY = null;
  header?.addEventListener('touchstart', event => {
    headerStartY = event.changedTouches && event.changedTouches[0] ? event.changedTouches[0].clientY : null;
  }, { passive: true });
  header?.addEventListener('touchend', event => {
    const endY = event.changedTouches && event.changedTouches[0] ? event.changedTouches[0].clientY : null;
    if (headerStartY !== null && endY !== null && endY - headerStartY > 55) closeSheet();
    headerStartY = null;
  }, { passive: true });

  anonymousSwitch?.addEventListener('click', () => {
    isAnonymous = anonymousSwitch.getAttribute('aria-checked') !== 'true';
    updateAnonymousState();
  });

  input.addEventListener('input', () => {
    send.disabled = !input.value.trim() || loading || !currentUser;
    if (input.value.trim()) trackTyping();
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 112) + 'px';
  });
  input.addEventListener('focus', trackTyping);
  input.addEventListener('blur', () => { if (!input.value.trim()) trackTyping(); });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const body = input.value.trim();
    if (!body || body.length > 280 || loading) return;
    if (!supabase || !currentUser) {
      setStatus('Sign in from your profile to share a message.', true);
      return;
    }
    loading = true;
    updateComposerState();
    setStatus('Sending your message…');
    const id = makeId();
    try {
      const result = await supabase.from('world_posts').insert({
        id,
        user_id: currentUser.id,
        body,
        is_anonymous: isAnonymous
      }).select('status, moderation_reason').single();
      if (result.error) throw result.error;
      input.value = '';
      input.style.height = 'auto';
      await trackTyping();
      if (result.data && result.data.status === 'approved') {
        setStatus('Your message is live in the World. Thank you for sharing!');
      } else {
        setStatus((result.data && result.data.moderation_reason) ||
          'Your message was not published. Please rephrase it respectfully.', true);
      }
      await loadPostById(id);
    } catch (error) {
      setStatus(error && error.message ? error.message : 'Your message could not be sent. Please try again.', true);
    } finally {
      loading = false;
      updateComposerState();
    }
  });

  async function initializeSupabase() {
    if (!window.PEDTalkAuth || typeof window.PEDTalkAuth.getSupabaseClient !== 'function') return;
    supabase = window.PEDTalkAuth.getSupabaseClient();
    if (!supabase) return;
    try {
      const result = await supabase.auth.getUser();
      currentUser = result && result.data ? result.data.user : null;
      displayName = await resolveDisplayName();
      updateComposerState();
      await loadFeed();
      connectRealtime();
      supabase.auth.onAuthStateChange((_event, session) => {
        window.setTimeout(async () => {
          const nextUser = session && session.user ? session.user : null;
          const previousUserId = currentUser && currentUser.id;
          if (realtimeChannel && (!nextUser || nextUser.id !== previousUserId)) {
            const oldChannel = realtimeChannel;
            realtimeChannel = null;
            isSubscribed = false;
            try { await supabase.removeChannel(oldChannel); } catch (error) {}
          }
          currentUser = nextUser;
          displayName = await resolveDisplayName();
          updateComposerState();
          await loadFeed();
          if (currentUser) connectRealtime();
        }, 0);
      });
    } catch (error) {
      setStatus('The World posting service could not connect. Try again shortly.', true);
      updateComposerState();
    }
  }

  updateComposerState();
  if (window.PEDTalkAuth && typeof window.PEDTalkAuth.getSupabaseClient === 'function') initializeSupabase();
  else window.addEventListener('pedtalk:auth-ready', initializeSupabase, { once: true });
})();
