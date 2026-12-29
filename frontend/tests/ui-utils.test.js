import test from 'node:test';
import assert from 'node:assert/strict';
import { searchSegments, createLatestRequest, safeReturnPath, isGigAccepting } from '../src/utils/ui.js';
import { sanitizeAnalyticsEvent } from '../src/utils/analytics.js';

test('literal punctuation and repeated matches never throw or skip highlights', ()=>{
  assert.deepEqual(searchSegments('React [UI] and [ui]', '['), [
    {text:'React ',match:false},{text:'[',match:true},{text:'UI] and ',match:false},{text:'[',match:true},{text:'ui]',match:false}
  ]);
  assert.equal(searchSegments('PHP php PHP','php').filter(x=>x.match).length,3);
  assert.deepEqual(searchSegments('text','('),[{text:'text',match:false}]);
});

test('an older request can never replace a newer result', ()=>{
  const gate=createLatestRequest();
  const first=gate.begin(), second=gate.begin();
  assert.equal(gate.isCurrent(first),false);
  assert.equal(gate.isCurrent(second),true);
  gate.invalidate();
  assert.equal(gate.isCurrent(second),false);
});

test('sign-in resumes only a safe internal route', ()=>{
  assert.equal(safeReturnPath('/gigs/123?tab=bid'),'/gigs/123?tab=bid');
  for(const bad of ['//evil.example','https://evil.example','/\\evil.example','/login','/register',null]) {
    assert.equal(safeReturnPath(bad),'/gigs');
  }
});

test('closed or expired listings cannot display proposal action', ()=>{
  assert.equal(isGigAccepting({status:'open',deadline:null}),true);
  assert.equal(isGigAccepting({status:'assigned'}),false);
  assert.equal(isGigAccepting({status:'cancelled'}),false);
  assert.equal(isGigAccepting({status:'open',deadline:'2000-01-01'}),false);
});

test('analytics reports anonymous public route buckets, never query or record identifiers', () => {
  const origin = 'https://trygigflow.vercel.app';
  const view = url => sanitizeAnalyticsEvent({ type: 'pageview', url }, origin);
  assert.deepEqual(view(origin + '/gigs?search=private-email@example.test#secret'), {
    type: 'pageview', url: origin + '/gigs',
  });
  assert.deepEqual(view(origin + '/gigs/507f1f77bcf86cd799439011?token=secret'), {
    type: 'pageview', url: origin + '/gigs/detail',
  });
  assert.deepEqual(view(origin + '/?ref=anything'), { type: 'pageview', url: origin + '/' });
});

test('analytics drops private and unknown routes, custom events, credentials and foreign URLs', () => {
  const origin = 'https://trygigflow.vercel.app';
  const view = url => sanitizeAnalyticsEvent({ type: 'pageview', url }, origin);
  for (const pathname of ['/dashboard', '/profile/edit', '/profile/507f1f77bcf86cd799439011',
    '/login?token=secret', '/register', '/gigs/new', '/gigs/507f1f77bcf86cd799439011/bids',
    '/unknown/private-email@example.test']) {
    assert.equal(view(origin + pathname), null);
  }
  assert.equal(view('https://other.example/gigs'), null);
  assert.equal(view('https://user:secret@trygigflow.vercel.app/gigs'), null);
  assert.equal(view('invalid'), null);
  assert.equal(sanitizeAnalyticsEvent({ type: 'event', url: origin + '/gigs' }, origin), null);
});
