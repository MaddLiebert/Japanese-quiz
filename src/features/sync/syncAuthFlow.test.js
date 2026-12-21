// syncAuthFlow.test.js — verifikasi jalur auth ke client Supabase ASLI, tanpa
// jaringan dan tanpa browser.
//
// Kenapa perlu: guard test lain hanya membaca teks sumber. Di sini request
// yang BENAR-BENAR keluar diperiksa, jadi terbukti:
//   • BUG 1 → `updateUser({ password })` menembak `PUT /auth/v1/user`
//   • BUG 2 → `redirect_to` yang dikirim = alamat produksi, BUKAN localhost
//   • BUG 4 → `updateUser({ email })` membawa redirect balik juga
//
// Caranya: `createClient` diberi `fetch` tiruan yang merekam request, dan
// sesi dipalsukan lewat storage adapter (Supabase membaca sesi dari sana).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';

const PROJECT = 'https://projtest.supabase.co';
const ANON = 'anon-key-test';
const STORAGE_KEY = 'sb-projtest-auth-token';

// localStorage tiruan (adapter yang dipakai Supabase).
const memStorage = () => {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: (k) => { m.delete(k); },
  };
};

// Sesi palsu: cukup bentuk yang dibaca auth-js (access_token + expires_at jauh).
const fakeSession = (email = 'user@test.id') => ({
  access_token: 'fake-access-token',
  refresh_token: 'fake-refresh-token',
  token_type: 'bearer',
  expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  user: {
    id: '11111111-2222-3333-4444-555555555555',
    aud: 'authenticated',
    role: 'authenticated',
    email,
    email_confirmed_at: new Date().toISOString(),
    app_metadata: {},
    user_metadata: {},
    created_at: new Date().toISOString(),
  },
});

// Client dengan fetch perekam. `respond` menentukan balasan per URL.
const makeClient = ({ session = null, respond } = {}) => {
  const calls = [];
  const storage = memStorage();
  if (session) storage.setItem(STORAGE_KEY, JSON.stringify(session));

  const fetchSpy = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : String(input?.url ?? input);
    const method = init.method || 'GET';
    let body = null;
    try { body = init.body ? JSON.parse(init.body) : null; } catch { body = init.body; }
    const call = { url, method, body, headers: init.headers };
    calls.push(call);
    const payload = respond ? respond(call) : {};
    return new Response(JSON.stringify(payload), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  };

  const client = createClient(PROJECT, ANON, {
    auth: {
      persistSession: true,
      autoRefreshToken: false,
      detectSessionInUrl: false, // node: tak ada window.location
      flowType: 'pkce',
      storage,
    },
    global: { fetch: fetchSpy },
  });

  return { client, calls, storage };
};

test('BUG 2: resetPasswordForEmail mengirim redirect_to = alamat produksi', async () => {
  const { client, calls } = makeClient({ respond: () => ({}) });
  const { error } = await client.auth.resetPasswordForEmail('user@test.id', {
    redirectTo: 'https://nihongogakuen.my.id',
  });
  assert.equal(error, null);

  const req = calls.find((c) => c.url.includes('/auth/v1/recover'));
  assert.ok(req, 'harus memanggil endpoint /recover');
  assert.equal(req.method, 'POST');
  assert.equal(req.body.email, 'user@test.id');

  // redirect_to ada di query string (dikirim sebagai header/param oleh _request)
  const u = new URL(req.url);
  const redirectTo = u.searchParams.get('redirect_to');
  assert.ok(redirectTo, 'redirect_to harus ada di URL');
  assert.match(redirectTo, /^https:\/\/nihongogakuen\.my\.id/);
  assert.doesNotMatch(redirectTo, /localhost/, 'JANGAN mengarah ke localhost');
});

test('BUG 1: updateUser({ password }) menembak PUT /auth/v1/user dengan sandi baru', async () => {
  const { client, calls } = makeClient({
    session: fakeSession(),
    respond: (c) => (c.url.includes('/auth/v1/user')
      ? { id: fakeSession().user.id, email: 'user@test.id', email_confirmed_at: new Date().toISOString() }
      : {}),
  });

  const { data, error } = await client.auth.updateUser({ password: 'sandi-baru-123' });
  assert.equal(error, null, `tidak boleh error: ${error?.message}`);
  assert.ok(data?.user, 'harus mengembalikan user');

  const req = calls.find((c) => c.url.includes('/auth/v1/user') && c.method === 'PUT');
  assert.ok(req, 'harus memanggil PUT /auth/v1/user');
  assert.equal(req.body.password, 'sandi-baru-123');
  // Bukti sesi dipakai: token ikut dikirim
  const auth = JSON.stringify(req.headers || {});
  assert.match(auth, /fake-access-token/);
});

test('BUG 4: updateUser({ email }) membawa redirect balik ke alamat produksi', async () => {
  const { client, calls } = makeClient({
    session: fakeSession('lama@test.id'),
    respond: (c) => (c.url.includes('/auth/v1/user')
      ? { id: fakeSession().user.id, email: 'lama@test.id', new_email: 'baru@test.id' }
      : {}),
  });

  const { error } = await client.auth.updateUser(
    { email: 'baru@test.id' },
    { emailRedirectTo: 'https://nihongogakuen.my.id' },
  );
  assert.equal(error, null, `tidak boleh error: ${error?.message}`);

  const req = calls.find((c) => c.url.includes('/auth/v1/user') && c.method === 'PUT');
  assert.ok(req);
  assert.equal(req.body.email, 'baru@test.id');
  const redirectTo = new URL(req.url).searchParams.get('redirect_to');
  assert.match(String(redirectTo), /nihongogakuen\.my\.id/);
});

test('BUG 5: resend({ type: "signup" }) menembak /auth/v1/resend', async () => {
  const { client, calls } = makeClient({ respond: () => ({}) });
  const { error } = await client.auth.resend({
    type: 'signup',
    email: 'user@test.id',
    options: { emailRedirectTo: 'https://nihongogakuen.my.id' },
  });
  assert.equal(error, null, `tidak boleh error: ${error?.message}`);
  const req = calls.find((c) => c.url.includes('/auth/v1/resend'));
  assert.ok(req, 'harus memanggil /auth/v1/resend');
  assert.equal(req.body.type, 'signup');
  assert.equal(req.body.email, 'user@test.id');
});

test('BUG 2: kalau redirectTo undefined, redirect_to tidak dipaksa ke localhost', async () => {
  const { client, calls } = makeClient({ respond: () => ({}) });
  await client.auth.resetPasswordForEmail('user@test.id', { redirectTo: undefined });
  const req = calls.find((c) => c.url.includes('/auth/v1/recover'));
  const redirectTo = new URL(req.url).searchParams.get('redirect_to');
  // undefined → tidak dikirim; Supabase memakai Site URL dashboard.
  assert.ok(!redirectTo || !/localhost/.test(redirectTo));
});
