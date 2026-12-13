import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { serveBookings } from '../api/_lib/bookings.js';
import { boothIds, locationOf } from '../booth-layout.js';
import { localBookings } from './bookings.mjs';

test('booth booking lifecycle and access control',async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'booth-test-'));
  t.after(() => fs.rmSync(dir, {recursive:true}));
  let allow = true;
  const store = () => localBookings(dir, () => allow);
  const call = async (body, admin=false, signedIn=false) => {
    const req = {method:body?'POST':'GET',body,headers:{'content-type':'application/json'}};
    const res = {setHeader(){},end(value){this.data=JSON.parse(value);}};
    await serveBookings(req,res,admin,store(),()=>signedIn);
    return {status:res.statusCode, ...res.data};
  };
  const person = {id:randomUUID(),booth:'A1',name:'زائر تجريبي',phone:'٠٥٠ ٠٠٠ ٠٠٠٠'};
  for (const invalid of [{booth:'C'},{booth:'A8'},{booth:'B8'},{phone:'213'},{name:' '},{name:'<b>user</b>'}]) {
    assert.equal((await call({...person,...invalid})).status,400);
  }
  assert.equal((await call(null,true)).status,401);
  const results = await Promise.all([call(person),call({...person,id:randomUUID()})]);
  assert.deepEqual(results.map(r=>r.status),[201,409]);
  assert.equal((await call(person)).status,201);
  assert.deepEqual(await call(),{status:200,reserved:['A1']});
  const data=await call(null,true,true);
  assert.equal(data.bookings[0].phone,'966500000000');
  assert.deepEqual(data.booths,boothIds);
  const release={booth:'A1',action:'release',id:person.id};
  assert.equal((await call(release,true)).status,401);
  assert.equal((await call(release)).status,400);
  assert.equal((await call(release,true,true)).status,200);
  assert.deepEqual((await call()).reserved,[]);
  assert.equal((await call(person)).status,409);
  assert.equal((await call({booth:'A1',action:'reserve'},true,true)).status,201);
  assert.equal((await call(release,true,true)).status,409);
  assert.equal((await call(null,true,true)).bookings.length,2);
  for (const booth of ['A5','A6','A7']) {
    const id = randomUUID();
    assert.equal((await call({...person,id,booth})).status,201);
    assert.ok((await call()).reserved.includes(booth));
    assert.equal((await call({action:'release',id,booth},true,true)).status,200);
  }
  allow=false;
  assert.equal((await call({...person,booth:'B1',id:randomUUID()})).status,429);
});

test('fourteen alternating booths have equal clearance and retain B6', () => {
  const ring = boothIds.map(locationOf).sort((a,b)=>a.a-b.a);
  assert.equal(new Set(boothIds).size,14);
  assert.ok(Math.abs(locationOf('B6').a - 250*Math.PI/180)<1e-10);
  const gaps = ring.map((booth,i) => {
    const next = ring[(i+1)%ring.length];
    assert.equal(booth.size + next.size,5);
    assert.ok(Math.abs((next.a - booth.a + 2*Math.PI)%(2*Math.PI) - Math.PI/7)<1e-10);
    const corner = ({x,z,a,size}, side) => [
      x + size/2*(side*Math.cos(a)-Math.sin(a)),
      z + size/2*(side*Math.sin(a)+Math.cos(a))
    ];
    const [x,z] = corner(booth,1), [u,v] = corner(next,-1);
    return Math.hypot(x-u,z-v);
  });
  assert.ok(Math.min(...gaps)>0 && Math.max(...gaps)-Math.min(...gaps)<1e-10);
});
