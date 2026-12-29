import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

// Fail closed: tests can NEVER point at Atlas or a real app database.
const base = new URL(process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27019/?directConnection=true&replicaSet=rs0');
if (base.protocol !== 'mongodb:' || !['127.0.0.1', 'localhost'].includes(base.hostname) || base.port !== '27019' || base.username || base.password) {
  throw new Error('Tests require the isolated loopback replica set on port 27019.');
}
const dbName = 'gigflow_test_' + process.pid + '_' + Date.now();
base.pathname = '/' + dbName;
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'gigflow-test-fixtures-only-not-production';
process.env.FRONTEND_URL = 'http://localhost:5173';
process.env.MONGODB_URI = base.toString();
// Existing app loads dotenv at import time. Run imports outside backend cwd
// so that tests never read a project .env file.
process.chdir(dirname(fileURLToPath(import.meta.url)));
const { default: app } = await import('../src/app.js');
const { default: User } = await import('../src/models/User.js');
const { default: Gig } = await import('../src/models/Gig.js');
const { default: Bid } = await import('../src/models/Bid.js');
const { default: Review } = await import('../src/models/Review.js');
const { generateToken } = await import('../src/utils/jwt.js');

let server, origin, owner, worker, outsider;
const cookie = user => 'token=' + generateToken(user._id);
async function request(method, url, { user, body, headers = {} } = {}) {
  const res = await fetch(origin + url, {
    method,
    headers: { 'X-Requested-With':'GigFlow', ...(body ? {'Content-Type':'application/json'} : {}), ...(user ? {Cookie:cookie(user)} : {}), ...headers },
    ...(body ? {body:JSON.stringify(body)} : {}),
  });
  return { status:res.status, headers:res.headers, json:await res.json() };
}
async function newGig(extra = {}) {
  return Gig.create({ title:'Build dashboard', description:'Build a useful data dashboard.', budget:500, ownerId:owner._id, ...extra });
}
async function bidFor(gig, freelancer = new mongoose.Types.ObjectId()) {
  return Bid.create({ gigId:gig._id, freelancerId:freelancer, message:'I can build it.', price:450 });
}

before(async () => {
  await mongoose.connect(base.toString(), { serverSelectionTimeoutMS:5000 });
  assert.equal(mongoose.connection.name, dbName);
  const hello = await mongoose.connection.db.admin().command({hello:1});
  assert.ok(hello.setName, 'Transaction tests require a replica set');
  await Promise.all([User.init(), Gig.init(), Bid.init(), Review.init()]);
  owner = await User.create({name:'Owner',email:'owner@example.test',password:'test-password'});
  worker = await User.create({name:'Worker',email:'worker@example.test',password:'test-password'});
  outsider = await User.create({name:'Outsider',email:'outsider@example.test',password:'test-password'});
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  origin = 'http://127.0.0.1:' + server.address().port;
});
after(async () => {
  if (server) await new Promise(resolve=>server.close(resolve));
  if (mongoose.connection.readyState === 1 && mongoose.connection.name === dbName && dbName.startsWith('gigflow_test_')) {
    await mongoose.connection.dropDatabase();
  }
  await mongoose.disconnect();
});

test('login uses a cookie only, /me restores the session, logout clears the cookie', async () => {
  const sign = await request('POST','/api/auth/login',{body:{email:owner.email,password:'test-password'},headers:{Origin:'http://localhost:5173'}});
  assert.equal(sign.status,200);
  assert.match(sign.headers.get('set-cookie'), /HttpOnly/i);
  assert.equal(sign.json.data.token,undefined,'JWT must not be returned in script-readable JSON');
  const me = await request('GET','/api/auth/me',{user:owner});
  assert.equal(me.status,200);
  assert.equal(me.json.data.email,owner.email);
  const logout = await request('POST','/api/auth/logout',{user:owner,headers:{Origin:'http://localhost:5173'}});
  assert.equal(logout.status,200);
  assert.match(logout.headers.get('set-cookie'), /token=;.*Expires=/i);
  const unauth = await request('GET','/api/auth/me');
  assert.equal(unauth.status,401);
});

test('untrusted credentialed origin cannot mutate; trusted origin allowed', async () => {
  const evil = await request('POST','/api/gigs',{user:owner,body:{title:'Cross-site unwanted gig',description:'Not authorized',budget:100},headers:{Origin:'https://other.example'}});
  assert.equal(evil.status,403);
  assert.notEqual(evil.headers.get('access-control-allow-origin'),'https://other.example');
  assert.equal(await Gig.countDocuments({title:'Cross-site unwanted gig'}),0);
  const good = await request('GET','/api/gigs',{headers:{Origin:'http://localhost:5173'}});
  assert.equal(good.status,200);
  assert.equal(good.headers.get('access-control-allow-origin'),'http://localhost:5173');
});

test('public gig, public profile, and public review do not expose email addresses', async () => {
  const gig=await newGig();
  const b=await bidFor(gig,worker._id);
  await Bid.updateOne({_id:b._id},{status:'hired'});
  await Gig.updateOne({_id:gig._id},{status:'assigned'});
  await Review.create({gigId:gig._id,bidId:b._id,reviewerId:owner._id,revieweeId:worker._id,rating:5});
  const detail=await request('GET','/api/gigs/'+gig._id);
  const profile=await request('GET','/api/profile/'+owner._id);
  const reviews=await request('GET','/api/reviews/user/'+worker._id);
  assert.equal(detail.status,200);
  assert.equal(profile.status,200);
  assert.equal(reviews.status,200);
  assert.equal(detail.json.data.ownerId.email,undefined);
  assert.equal(profile.json.data.email,undefined);
  assert.equal(reviews.json.data[0].reviewerId.email,undefined);
});

test('fifty concurrent hire requests select one winner; every other bid is rejected', async () => {
  const gig=await newGig();
  const bids=await Bid.insertMany(Array.from({length:50},()=>({gigId:gig._id,freelancerId:new mongoose.Types.ObjectId(),message:'Proposal',price:450})));
  const results=await Promise.all(bids.map(b=>request('PATCH','/api/bids/'+b._id+'/hire',{user:owner})));
  assert.equal(results.filter(r=>r.status===200).length,1);
  assert.ok(results.filter(r=>r.status!==200).every(r=>r.status===400 || r.status===409));
  assert.equal((await Gig.findById(gig._id)).status,'assigned');
  assert.equal(await Bid.countDocuments({gigId:gig._id,status:'hired'}),1);
  assert.equal(await Bid.countDocuments({gigId:gig._id,status:'rejected'}),49);
});

test('database enforces one hired bid per gig even outside application route', async () => {
  const gig=await newGig();
  const a=await bidFor(gig), b=await bidFor(gig);
  await Bid.updateOne({_id:a._id},{status:'hired'});
  await assert.rejects(Bid.updateOne({_id:b._id},{status:'hired'}),err=>err.code===11000);
});

test('mid-hire write failure rolls back gig and all bid state', async () => {
  const gig=await newGig(), a=await bidFor(gig), b=await bidFor(gig);
  const original=Bid.updateMany;
  Bid.updateMany=function(...args){ throw new Error('Injected test DB failure'); };
  try {
    const result=await request('PATCH','/api/bids/'+a._id+'/hire',{user:owner});
    assert.equal(result.status,500);
  } finally {Bid.updateMany=original;}
  assert.equal((await Gig.findById(gig._id)).status,'open');
  assert.equal((await Bid.findById(a._id)).status,'pending');
  assert.equal((await Bid.findById(b._id)).status,'pending');
});

test('hire and withdraw race cannot leave an assigned gig with withdrawn bid', async () => {
  const gig=await newGig(), b=await bidFor(gig,worker._id);
  // Delay withdrawal after its original pre-check, if that method is used.
  // This reproduces the old TOCTOU path deterministically while permitting a
  // new conditional update implementation to run as ordinary concurrency.
  const original=Bid.findByIdAndUpdate;
  let entered, release;
  const reached=new Promise(resolve=>entered=resolve), gate=new Promise(resolve=>release=resolve);
  Bid.findByIdAndUpdate=async function(...args){entered(); await gate; return original.apply(this,args);};
  try {
    const withdrawing=request('PATCH','/api/bids/'+b._id+'/withdraw',{user:worker});
    await Promise.race([reached,new Promise(resolve=>setTimeout(resolve,100))]);
    const hired=await request('PATCH','/api/bids/'+b._id+'/hire',{user:owner});
    release();
    const withdrawn=await withdrawing;
    assert.equal([hired,withdrawn].filter(r=>r.status===200).length,1);
  } finally {release(); Bid.findByIdAndUpdate=original;}
  const state=await Bid.findById(b._id), job=await Gig.findById(gig._id);
  assert.ok((job.status==='assigned'&&state.status==='hired')||(job.status==='open'&&state.status==='withdrawn'));
});

test('bid creation racing hire leaves no pending bid on assigned gig', async () => {
  const gig=await newGig(), old=await bidFor(gig,worker._id);
  const original=Bid.create; let entered, release;
  const reached=new Promise(resolve=>entered=resolve),gate=new Promise(resolve=>release=resolve);
  Bid.create=async function(...args) {
    if (!Array.isArray(args[0]) && String(args[0]?.freelancerId)===String(outsider._id)) {entered();await gate;}
    return original.apply(this,args);
  };
  try {
    const bidding=request('POST','/api/bids',{user:outsider,body:{gigId:String(gig._id),message:'Proposal',price:450}});
    await Promise.race([reached,new Promise(resolve=>setTimeout(resolve,100))]);
    await request('PATCH','/api/bids/'+old._id+'/hire',{user:owner});
    release(); await bidding;
  } finally {release();Bid.create=original;}
  assert.equal((await Gig.findById(gig._id)).status,'assigned');
  assert.equal(await Bid.countDocuments({gigId:gig._id,status:'pending'}),0);
});

test('open gig cancellation preserves bid history and rejects pending bids', async () => {
  const gig=await newGig(), b=await bidFor(gig,worker._id);
  const result=await request('DELETE','/api/gigs/'+gig._id,{user:owner});
  assert.equal(result.status,200);
  assert.equal((await Gig.findById(gig._id))?.status,'cancelled');
  assert.equal((await Bid.findById(b._id))?.status,'rejected');
  const bid=await request('POST','/api/bids',{user:outsider,body:{gigId:String(gig._id),message:'Too late',price:450}});
  assert.ok([400,409].includes(bid.status));
});

test('search uses literal characters, validation and bounded pagination', async () => {
  await newGig({title:'React [advanced] dashboard'});
  const search=await request('GET','/api/gigs?search=%5B&limit=2&page=1');
  assert.equal(search.status,200);
  assert.ok(search.json.data.some(x=>x.title.includes('[')));
  assert.ok(search.json.data.length<=2);
  assert.equal(search.json.meta.page,1);
  const bad=await request('GET','/api/gigs?limit=10000');
  assert.equal(bad.status,400);
  const badQuery=await request('GET','/api/gigs?search%5B%24regex%5D=x');
  assert.equal(badQuery.status,400);
});

test('owner checks, self-bid and duplicate-bid constraints', async () => {
  const gig=await newGig(), b=await bidFor(gig,worker._id);
  assert.equal((await request('PATCH','/api/bids/'+b._id+'/hire',{user:outsider})).status,403);
  assert.equal((await request('GET','/api/bids/'+gig._id,{user:outsider})).status,403);
  assert.equal((await request('POST','/api/bids',{user:owner,body:{gigId:String(gig._id),message:'Self',price:10}})).status,403);
  assert.equal((await request('POST','/api/bids',{user:worker,body:{gigId:String(gig._id),message:'Duplicate',price:10}})).status,409);
});

test('dashboard total hired freelancers is not capped by preview size', async () => {
  for(let i=0;i<11;i++){
    const gig=await newGig({status:'assigned'}), b=await bidFor(gig);
    await Bid.updateOne({_id:b._id},{status:'hired'});
  }
  const dash=await request('GET','/api/dashboard',{user:owner});
  assert.equal(dash.status,200);
  assert.ok(dash.json.data.stats.hiredFreelancersCount>=11);
});

test('invalid field shapes and excessive lengths are rejected before writes', async () => {
  const bad=await request('POST','/api/gigs',{user:owner,body:{title:['bad'],description:'Useful description',budget:500}});
  assert.equal(bad.status,400);
  const huge=await request('POST','/api/gigs',{user:owner,body:{title:'a'.repeat(121),description:'Useful description',budget:0}});
  assert.equal(huge.status,400);
  const g=await newGig();
  const invalid=await request('POST','/api/bids',{user:worker,body:{gigId:String(g._id),message:'a'.repeat(3001),price:0}});
  assert.equal(invalid.status,400);
});

test('concurrent distinct reviews keep exact count and average', async () => {
  const reviewedUser=await User.create({name:'Reviewed',email:'reviewed@example.test',password:'test-password'});
  const g1=await newGig({status:'assigned'}),g2=await newGig({status:'assigned'});
  const b1=await bidFor(g1,reviewedUser._id),b2=await bidFor(g2,reviewedUser._id);
  await Bid.updateMany({_id:{$in:[b1._id,b2._id]}},{status:'hired'});
  // Delay one old read-based stats write so a stale count/average wins.
  const original=User.findByIdAndUpdate;
  let entered,release;
  const reached=new Promise(resolve=>entered=resolve),gate=new Promise(resolve=>release=resolve);
  User.findByIdAndUpdate=async function(id,update,...rest){
    if (String(id)===String(reviewedUser._id) && update.totalReviews===1) {entered();await gate;}
    return original.call(this,id,update,...rest);
  };
  try {
    const one=request('POST','/api/reviews',{user:owner,body:{gigId:String(g1._id),bidId:String(b1._id),rating:5}});
    await Promise.race([reached,new Promise(resolve=>setTimeout(resolve,100))]);
    const two=await request('POST','/api/reviews',{user:owner,body:{gigId:String(g2._id),bidId:String(b2._id),rating:3}});
    release(); const first=await one;
    assert.equal(two.status,201); assert.equal(first.status,201);
  } finally {release();User.findByIdAndUpdate=original;}
  const fresh=await User.findById(reviewedUser._id);
  assert.equal(fresh.totalReviews,2);
  assert.equal(fresh.avgRating,4);
});


test('authenticated freelancer can read only their own bid for a gig', async () => {
  const gig=await newGig(), own=await bidFor(gig,worker._id);
  await bidFor(gig,outsider._id);
  const mine=await request('GET','/api/bids/'+gig._id+'/mine',{user:worker});
  assert.equal(mine.status,200);
  assert.equal(mine.json.data._id,String(own._id));
  assert.equal(String(mine.json.data.freelancerId),String(worker._id));
});


test('deadline sorting places flexible deadlines last and expired listings cannot receive bids', async () => {
 const soon=await newGig({title:'deadline-sort soon',deadline:new Date(Date.now()+86400000)});
 const later=await newGig({title:'deadline-sort later',deadline:new Date(Date.now()+3*86400000)});
 const flexible=await newGig({title:'deadline-sort flexible',deadline:null});
 const expired=await newGig({title:'deadline-sort expired',deadline:new Date(Date.now()-86400000)});
 const result=await request('GET','/api/gigs?search=deadline-sort&sortBy=deadlineAsc');
 assert.equal(result.status,200);
 assert.deepEqual(result.json.data.map(g=>g._id),[soon,later,flexible].map(g=>String(g._id)));
 const detail=await request('GET','/api/gigs/'+expired._id);
 assert.equal(detail.json.data.acceptingBids,false);
 const bid=await request('POST','/api/bids',{user:worker,body:{gigId:String(expired._id),message:'Too late',price:10}});
 assert.equal(bid.status,409);
});

test('legacy email aliases resolve to the same canonical account and cannot register a duplicate', async () => {
  const legacy = await User.create({ name:'Legacy Alias', email:'legacyaliasfixture@gmail.com', password:'legacy-password' });
  const alias = 'Legacy.Alias.Fixture+portfolio@gmail.com';
  const signed = await request('POST','/api/auth/login',{body:{email:alias,password:'legacy-password'}});
  assert.equal(signed.status,200);
  assert.equal(signed.json.data.user._id,String(legacy._id));
  const duplicate = await request('POST','/api/auth/register',{body:{name:'Duplicate Alias',email:alias,password:'new-password'}});
  assert.equal(duplicate.status,409);
  assert.equal(await User.countDocuments({email:'legacyaliasfixture@gmail.com'}),1);
});

test('legacy password hashes still accept historically trimmed input', async () => {
  const legacy=await User.create({name:'Legacy Spaces',email:'legacy-spaces@example.test',password:'legacy-password'});
  const sign=await request('POST','/api/auth/login',{body:{email:legacy.email,password:'  legacy-password  '}});
  assert.equal(sign.status,200);
  assert.equal(sign.json.data.user._id,String(legacy._id));
});

test('new registrations preserve exact password bytes and canonicalize email', async () => {
  const email='New.Exact.Fixture+demo@gmail.com';
  const password='  exact-password  ';
  const created=await request('POST','/api/auth/register',{body:{name:'Exact Password',email,password}});
  assert.equal(created.status,201);
  assert.equal(created.json.data.user.email,'newexactfixture@gmail.com');
  assert.equal(created.json.data.user.passwordMode,undefined);
  assert.equal(created.json.data.user.password,undefined);
  const exact=await request('POST','/api/auth/login',{body:{email:'newexactfixture@gmail.com',password}});
  assert.equal(exact.status,200);
  const trimmed=await request('POST','/api/auth/login',{body:{email,password:password.trim()}});
  assert.equal(trimmed.status,401);
  const stored=await User.findOne({email:'newexactfixture@gmail.com'}).select('+passwordMode');
  assert.equal(stored.passwordMode,'exact');
});

test('new exact passwords without edge spaces cannot be logged into via extra spaces', async () => {
  const email='exact-no-spaces@example.test';
  const registered=await request('POST','/api/auth/register',{body:{name:'Exact No Spaces',email,password:'exact-password'}});
  assert.equal(registered.status,201);
  const sign=await request('POST','/api/auth/login',{body:{email,password:'  exact-password  '}});
  assert.equal(sign.status,401);
});
