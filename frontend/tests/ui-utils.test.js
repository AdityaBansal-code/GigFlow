import test from 'node:test';
import assert from 'node:assert/strict';
import { searchSegments, createLatestRequest, safeReturnPath, isGigAccepting } from '../src/utils/ui.js';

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
