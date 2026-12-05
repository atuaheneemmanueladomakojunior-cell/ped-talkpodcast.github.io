const SUPABASE_URL = 'https://bntlohfzkaotounrduno.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_LGmbHSBcUl6Z7V_kBE56JQ_NpObPLlI';

const byId = (id) => document.getElementById(id);
const form = byId('accountAuthForm');
const signedOut = byId('accountSignedOut');
const signedIn = byId('accountSignedIn');
const notice = byId('accountAuthNotice');
const submitButton = byId('accountAuthSubmit');
const displayNameField = byId('accountDisplayNameField');
const emailInput = byId('accountEmail');
const passwordInput = byId('accountPassword');
const displayNameInput = byId('accountDisplayName');
const signedInEmail = byId('accountSignedInEmail');
const signOutButton = byId('accountSignOut');

let supabase = null;
let mode = 'signin';

const LOCAL_PROFILE_KEY = 'pedtalk-profile-v2';
const LOCAL_ONBOARDED_KEY = 'pedtalk-onboarded';

function readLocalProfile() {
  try {
    const profile = JSON.parse(localStorage.getItem(LOCAL_PROFILE_KEY) || 'null');
    if (profile && typeof profile.name === 'string' && profile.name.trim()) return profile;
    const legacy = JSON.parse(localStorage.getItem('pedtalk-user-profile-v1') || 'null');
    return legacy && typeof legacy.name === 'string' && legacy.name.trim() ? legacy : null;
  } catch (error) { return null; }
}

function saveLocalProfile(profile) {
  if (!profile?.name) return;
  const next = { ...profile, name: String(profile.name).trim().slice(0, 24), done: true };
  try {
    localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(next));
    localStorage.setItem(LOCAL_ONBOARDED_KEY, '1');
  } catch (error) {}
  window.dispatchEvent(new CustomEvent('pedtalk:profile-updated', { detail: next }));
}

async function restoreProfileFromAccount(user) {
  if (!user) return;
  const metadata = user.user_metadata || {};
  const local = readLocalProfile() || {};
  const name = String(metadata.display_name || metadata.full_name || local.name || '').trim();
  const ageGroup = metadata.age_group || local.ageGroup || '';
  if (!name) return;
  const restored = { ...local, name, ageGroup, done: true };
  saveLocalProfile(restored);
  const missing = {};
  if (!metadata.display_name) missing.display_name = name;
  if (ageGroup && !metadata.age_group) missing.age_group = ageGroup;
  if (Object.keys(missing).length && supabase) {
    try { await supabase.auth.updateUser({ data: { ...metadata, ...missing } }); }
    catch (error) { console.warn('PED-Talk profile backup could not be updated', error); }
  }
}

function setNotice(message = '', kind = 'info') {
  if (!notice) return;
  notice.textContent = message;
  notice.dataset.kind = kind;
}

function setMode(nextMode) {
  mode = nextMode === 'signup' ? 'signup' : 'signin';
  document.querySelectorAll('[data-account-mode]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.accountMode === mode));
  });
  if (displayNameField) displayNameField.hidden = mode !== 'signup';
  if (mode === 'signup' && displayNameInput && !displayNameInput.value.trim()) displayNameInput.value = readLocalProfile()?.name || '';
  if (passwordInput) passwordInput.autocomplete = mode === 'signup' ? 'new-password' : 'current-password';
  if (submitButton) submitButton.textContent = mode === 'signup' ? 'Create account' : 'Sign in';
  setNotice('');
}

function renderSession(session) {
  const user = session?.user || null;
  if (signedOut) signedOut.hidden = Boolean(user);
  if (signedIn) signedIn.hidden = !user;
  if (signedInEmail) signedInEmail.textContent = user?.email || '';
  if (user) setMode('signin');
}

function friendlyError(error) {
  const message = String(error?.message || 'Something went wrong. Please try again.');
  if (/invalid login credentials/i.test(message)) return 'That email and password do not match. Please try again.';
  if (/email not confirmed/i.test(message)) return 'Please confirm your email address before signing in.';
  if (/already registered|user already exists/i.test(message)) return 'An account already exists for this email. Try signing in instead.';
  if (/password should be at least/i.test(message)) return 'Choose a password with at least 6 characters.';
  return message;
}

async function initAccountAuth() {
  if (!form || !signedOut || !signedIn) return;

  document.querySelectorAll('[data-account-mode]').forEach((button) => {
    button.addEventListener('click', () => setMode(button.dataset.accountMode));
  });

  try {
    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2.120.0?bundle');
    supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });

    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    renderSession(data.session);
    if (data.session?.user) await restoreProfileFromAccount(data.session.user);
    supabase.auth.onAuthStateChange((_event, session) => {
      renderSession(session);
      if (session?.user) window.setTimeout(() => restoreProfileFromAccount(session.user), 0);
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!supabase) return;
      const email = emailInput?.value.trim() || '';
      const password = passwordInput?.value || '';
      const localProfile = readLocalProfile();
      const displayName = displayNameInput?.value.trim() || localProfile?.name || '';
      if (!email || !password) {
        setNotice('Enter your email address and password.', 'error');
        return;
      }
      submitButton.disabled = true;
      submitButton.textContent = mode === 'signup' ? 'Creating account…' : 'Signing in…';
      setNotice('');
      try {
        if (mode === 'signup') {
          const emailRedirectTo = new URL('./', window.location.href).href;
          const { data: result, error: signUpError } = await supabase.auth.signUp({
            email,
            password,
            options: { data: { display_name: displayName, ...(localProfile?.ageGroup ? { age_group: localProfile.ageGroup } : {}) }, emailRedirectTo }
          });
          if (signUpError) throw signUpError;
          if (result.session) {
            renderSession(result.session);
            await restoreProfileFromAccount(result.session.user);
            setNotice('Your PED-Talk account is ready. Your profile is backed up.', 'success');
          } else {
            setNotice('Check your email for a confirmation link. After confirming, return here and sign in.', 'success');
          }
        } else {
          const { data: result, error: signInError } = await supabase.auth.signInWithPassword({ email, password });
          if (signInError) throw signInError;
          renderSession(result.session);
          await restoreProfileFromAccount(result.session.user);
          setNotice('You’re signed in to PED-Talk. Your saved profile has been restored.', 'success');
        }
      } catch (error) {
        setNotice(friendlyError(error), 'error');
      } finally {
        submitButton.disabled = false;
        submitButton.textContent = mode === 'signup' ? 'Create account' : 'Sign in';
      }
    });

    signOutButton?.addEventListener('click', async () => {
      signOutButton.disabled = true;
      try {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
        renderSession(null);
        setNotice('You have signed out.', 'success');
      } catch (error) {
        setNotice(friendlyError(error), 'error');
      } finally {
        signOutButton.disabled = false;
      }
    });

    window.PEDTalkAuth = {
      signIn: (email, password) => supabase.auth.signInWithPassword({ email, password }),
      signUp: (email, password, displayName = '') => supabase.auth.signUp({
        email, password,
        options: { data: { display_name: displayName }, emailRedirectTo: new URL('./', window.location.href).href }
      }),
      signOut: () => supabase.auth.signOut(),
      getCurrentUser: async () => (await supabase.auth.getUser()).data.user,
      getSupabaseClient: () => supabase
    };
    window.dispatchEvent(new CustomEvent('pedtalk:auth-ready'));
  } catch (_error) {
    setNotice('The account service could not connect. Check your connection and try again.', 'error');
  }
}

setMode('signin');
initAccountAuth();
