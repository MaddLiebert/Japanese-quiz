// accountMode.test.js — penjaga aturan tamu vs akun email.
//
// Yang dikunci:
//   • tamu = anonim, tidak bisa pindah device (progres perangkat)
//   • akun email = permanen, sinkron multi-device
//   • updateUser({ email }) (tautkan email) HANYA boleh untuk tamu — kalau
//     dipanggil di akun email, Supabase kirim email "Confirm your new email
//     address" (ganti email), bukan tautan masuk.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  accountKind, isGuest, isEmailAccount, canLinkEmail, accountEmail,
  isDifferentAccount, accountLabel,
} from './accountMode.js';

test('accountKind: tanpa sesi → none, anonim → guest, email → email', () => {
  assert.equal(accountKind(null), 'none');
  assert.equal(accountKind(undefined), 'none');
  assert.equal(accountKind({ id: 'u1', is_anonymous: true, email: '' }), 'guest');
  // sesi lama tanpa flag is_anonymous: tanpa email = tamu
  assert.equal(accountKind({ id: 'u1', email: '' }), 'guest');
  assert.equal(accountKind({ id: 'u1', is_anonymous: false, email: 'a@b.id' }), 'email');
  assert.equal(accountKind({ id: 'u1', email: 'a@b.id' }), 'email');
});

test('canLinkEmail: hanya TAMU yang boleh updateUser({ email })', () => {
  assert.equal(canLinkEmail({ id: 'u1', is_anonymous: true }), true);
  assert.equal(canLinkEmail({ id: 'u1', is_anonymous: false, email: 'a@b.id' }), false);
  assert.equal(canLinkEmail(null), false);
});

test('isGuest / isEmailAccount saling eksklusif', () => {
  const guest = { id: 'u1', is_anonymous: true };
  const email = { id: 'u2', is_anonymous: false, email: 'a@b.id' };
  assert.equal(isGuest(guest), true);
  assert.equal(isEmailAccount(guest), false);
  assert.equal(isGuest(email), false);
  assert.equal(isEmailAccount(email), true);
  assert.equal(isGuest(null), false);
  assert.equal(isEmailAccount(null), false);
});

test('accountEmail: hanya untuk akun email', () => {
  assert.equal(accountEmail({ id: 'u1', is_anonymous: false, email: 'a@b.id' }), 'a@b.id');
  assert.equal(accountEmail({ id: 'u1', is_anonymous: true, email: '' }), '');
  assert.equal(accountEmail(null), '');
});

test('isDifferentAccount: id beda → true; sama / kosong → false', () => {
  assert.equal(isDifferentAccount({ id: 'a' }, { id: 'b' }), true);
  assert.equal(isDifferentAccount({ id: 'a' }, { id: 'a' }), false);
  assert.equal(isDifferentAccount(null, { id: 'a' }), false);
  assert.equal(isDifferentAccount({ id: 'a' }, null), false);
});

test('accountLabel: email untuk akun email, "Tamu"/"Guest" untuk tamu', () => {
  assert.equal(accountLabel({ id: 'u1', is_anonymous: false, email: 'a@b.id' }, 'id'), 'a@b.id');
  assert.equal(accountLabel({ id: 'u1', is_anonymous: true }, 'id'), 'Tamu');
  assert.equal(accountLabel({ id: 'u1', is_anonymous: true }, 'en'), 'Guest');
  assert.equal(accountLabel(null, 'id'), 'Tamu');
});
