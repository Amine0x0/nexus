import http from 'k6/http';
import exec from 'k6/execution';
import { check, sleep } from 'k6';
import { Trend, Rate } from 'k6/metrics';

const BASE_URL = (__ENV.BASE_URL || 'https://nginx').replace(/\/+$/, '');
const PASSWORD = __ENV.TEST_PASSWORD || 'LoadTest#2026!'; // only used for throwaway test users
const EMAIL_DOMAIN = __ENV.EMAIL_DOMAIN || 'gmail.com';
const SESSION_SECONDS = Number(__ENV.SESSION_SECONDS || 30);
const REG_RATE = Number(__ENV.REG_RATE || 10);         // signups per second
const REG_DURATION = Number(__ENV.REG_DURATION || 100); // seconds -> REG_RATE * REG_DURATION users
const SIGNIN_START = Number(__ENV.SIGNIN_START || 60);  // seconds before signin scenario starts

const SIGNIN_POOL = Math.max(1, Math.floor(REG_RATE * SIGNIN_START * 0.7));

const signupDuration = new Trend('signup_duration', true);
const signinDuration = new Trend('signin_duration', true);
const dashboardDuration = new Trend('dashboard_duration', true);
const dashboardReal = new Rate('dashboard_real_payload'); // false = silently empty payload

export const options = {
  insecureSkipTLSVerify: true,
  setupTimeout: '5m',
  scenarios: {
    register_users: {
      executor: 'constant-arrival-rate',
      rate: REG_RATE,
      timeUnit: '1s',
      duration: `${REG_DURATION}s`,
      preAllocatedVUs: 350,
      maxVUs: 500,
      gracefulStop: '60s', // let sessions finish
      exec: 'registerUser',
    },
    signin_users: {
      executor: 'ramping-vus',
      startTime: `${SIGNIN_START}s`,
      startVUs: 0,
      stages: [
        { duration: '20s', target: 25 },
        { duration: '40s', target: 100 },
        { duration: '30s', target: 200 },
        { duration: '20s', target: 0 },
      ],
      gracefulRampDown: '50s', // let sessions finish
      exec: 'signinUser',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.05'],
    http_req_duration: ['p(95)<2500'],
    'http_req_duration{endpoint:signup}': ['p(95)<4000'],
    'http_req_duration{endpoint:signin}': ['p(95)<2500'],
    'http_req_duration{endpoint:dashboard}': ['p(95)<2500'],
    dashboard_real_payload: ['rate>0.99'],
    dropped_iterations: ['count<1'],
  },
};

export function setup() {
  const runId = __ENV.RUN_ID || String(Date.now());
  const salt = Math.random().toString(36).slice(2, 8);
  return { tag: `${runId}_${salt}` };
}

function generateUser(tag, idx) {
  return {
    username: `usr_${tag}_u${idx}`,
    email: `mail_${tag}_e${idx}@${EMAIL_DOMAIN}`,
    password: PASSWORD,
  };
}

function extractToken(res) {
  try {
    return res.json('accessToken');
  } catch (e) {
    return null;
  }
}

function extractTag(res, fallback) {
  try {
    const b = res.json();
    return (
      b.userTag ||
      b.user_tag ||
      (b.user && (b.user.userTag || b.user.user_tag)) ||
      fallback
    );
  } catch (e) {
    return fallback;
  }
}

function buildHeaders(res, username) {
  const token = extractToken(res);
  return {
    'x-user-tag': extractTag(res, username),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function signin(email, password) {
  const res = http.post(
    `${BASE_URL}/api/auth/signin`,
    JSON.stringify({ email, password }),
    { headers: { 'Content-Type': 'application/json' }, tags: { endpoint: 'signin' } },
  );
  signinDuration.add(res.timings.duration);
  return res;
}

function stayOnDashboard(headers) {
  const sessionEnd = Date.now() + SESSION_SECONDS * 1000;
  do {
    const dash = http.get(`${BASE_URL}/api/dashboard`, {
      headers,
      tags: { endpoint: 'dashboard' },
    });
    dashboardDuration.add(dash.timings.duration);

    let real = false;
    try {
      const body = dash.json();
      real = !!(body && body.profile && body.profile.username);
    } catch (e) {
    }
    dashboardReal.add(real);

    check(dash, {
      'dashboard 200': (r) => r.status === 200,
      'dashboard not 5xx': (r) => r.status < 500,
      'dashboard has real data': () => real,
    });

    if (!real && __VU <= 5) {
      console.error(
        `DASHBOARD EMPTY [${dash.status}] tag=${headers['x-user-tag']}: ${String(dash.body).slice(0, 200)}`,
      );
    }

    sleep(5 + Math.random() * 5);
  } while (Date.now() < sessionEnd);
}

export function registerUser(data) {
  const idx = exec.scenario.iterationInTest;
  const { username, email, password } = generateUser(data.tag, idx);

  const res = http.post(
    `${BASE_URL}/api/auth/signup`,
    JSON.stringify({ username, email, password }),
    { headers: { 'Content-Type': 'application/json' }, tags: { endpoint: 'signup' } },
  );
  signupDuration.add(res.timings.duration);

  const ok = check(res, {
    'signup 200 or 201': (r) => r.status === 200 || r.status === 201,
    'signup not 429': (r) => r.status !== 429,
    'signup not 5xx': (r) => r.status < 500,
  });

  if (!ok) {
    if (idx < 10) console.error(`SIGNUP FAIL [${res.status}] ${username} / ${email}: ${res.body}`);
    return;
  }

  let authRes = res;
  if (!extractToken(res)) {
    authRes = signin(email, password);
    const loggedIn = check(authRes, {
      'post-signup signin ok': (r) => r.status === 200 || r.status === 201,
    });
    if (!loggedIn) {
      if (idx < 10) console.error(`POST-SIGNUP SIGNIN FAIL [${authRes.status}] ${email}: ${authRes.body}`);
      return;
    }
  }

  stayOnDashboard(buildHeaders(authRes, username));
}

export function signinUser(data) {
  sleep((__VU % 25) * 0.08);

  const idx = Math.floor(Math.random() * SIGNIN_POOL);
  const { username, email, password } = generateUser(data.tag, idx);

  const res = signin(email, password);

  const signedIn = check(res, {
    'signin 200 or 201': (r) => r.status === 200 || r.status === 201,
    'signin not 429': (r) => r.status !== 429,
    'signin not 5xx': (r) => r.status < 500,
  });

  if (!signedIn) {
    if (__VU <= 10) console.error(`SIGNIN FAIL [${res.status}] ${email}: ${res.body}`);
    sleep(1 + Math.random());
    return;
  }

  stayOnDashboard(buildHeaders(res, username));
}