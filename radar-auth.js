// 동래예바 AI 레이더 — 단독 실행용 구글 로그인
// 업무 트래킹(부모창) 없이 이 페이지가 직접 Supabase에 로그인합니다.
// 로그인이 끝난 뒤에만 레이더 본체(radar-app.js, radar-improvements.js)를 불러옵니다.
import {createClient} from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://ehwpboxjyqvagysccvgw.supabase.co';
// publishable 키는 브라우저 공개용입니다. 데이터 보호는 테이블의 RLS(본인 데이터만)가 담당합니다.
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_1vqqVi0w8rtKjmJ3xQg1Qw_3u3vEUsa';
// 사용할 구글 계정을 제한하려면 이메일을 적으세요. 비워 두면 구글 계정이면 누구나 로그인됩니다
// (로그인해도 각자 자기 기록만 보입니다).
const ALLOWED_EMAILS = [];
const VERSION = '20261126-dongnae-google';

const sb = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce'}
});

let user = null;
let started = false;
// radar-storage.js / radar-improvements.js가 이 함수로 로그인된 클라이언트를 받습니다.
window.getWorktrackRadarContext = () => user ? {client: sb, user: {id: user.id, email: user.email}} : null;

const $ = s => document.querySelector(s);
function gateMessage(text, isError = false) {
  const el = $('#authMessage');
  if (!el) return;
  el.textContent = text;
  el.dataset.state = isError ? 'error' : '';
}
function allowed(u) {
  if (!ALLOWED_EMAILS.length) return true;
  return ALLOWED_EMAILS.map(e => e.toLowerCase()).includes(String(u?.email || '').toLowerCase());
}

async function start(u) {
  if (started) { user = u; return; }
  if (!allowed(u)) {
    await sb.auth.signOut();
    gateMessage(`${u?.email || '이 계정'}은 사용 권한이 없습니다. 허용된 구글 계정으로 로그인해 주세요.`, true);
    return;
  }
  started = true;
  user = u;
  if (/[?&](code|error)=/.test(location.search)) history.replaceState(null, '', location.pathname + location.hash);
  document.body.classList.remove('auth-pending');
  $('#authGate')?.setAttribute('hidden', '');
  $('#authUser').textContent = u.email || '로그인됨';
  $('#authBar').hidden = false;
  try {
    await import(`./radar-app.js?v=${VERSION}`);
    await import(`./radar-improvements.js?v=${VERSION}`);
  } catch (error) {
    console.error(error);
    alertBox('레이더를 불러오지 못했습니다. 새로고침해 주세요. (' + error.message + ')');
  }
}
function alertBox(text) {
  const box = document.createElement('div');
  box.className = 'auth-error-banner';
  box.textContent = text;
  document.body.prepend(box);
}

$('#googleLogin')?.addEventListener('click', async () => {
  if (location.protocol === 'file:') {
    gateMessage('파일을 더블클릭해서 연 상태에서는 구글 로그인이 되지 않습니다. 웹 주소(https:// 또는 http://localhost)로 열어주세요.', true);
    return;
  }
  gateMessage('구글 로그인 화면으로 이동합니다…');
  const {error} = await sb.auth.signInWithOAuth({
    provider: 'google',
    options: {redirectTo: location.origin + location.pathname, queryParams: {prompt: 'select_account'}}
  });
  if (error) gateMessage('구글 로그인을 시작하지 못했습니다: ' + error.message, true);
});

$('#authLogout')?.addEventListener('click', async () => {
  await sb.auth.signOut();
  location.replace(location.origin + location.pathname);
});

sb.auth.onAuthStateChange((event, session) => {
  if (event === 'SIGNED_OUT') { user = null; if (started) location.replace(location.origin + location.pathname); return; }
  if (session?.user) start(session.user);
});

const params = new URLSearchParams(location.search + '&' + location.hash.slice(1));
if (params.get('error_description')) gateMessage('로그인 실패: ' + params.get('error_description'), true);

const {data, error} = await sb.auth.getSession();
if (error) gateMessage('로그인 상태를 확인하지 못했습니다: ' + error.message, true);
if (data?.session?.user) start(data.session.user);
else if (!params.get('error_description')) gateMessage('');
