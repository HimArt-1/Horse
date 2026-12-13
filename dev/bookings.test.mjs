import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { serveBookings } from '../api/_lib/bookings.js';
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
  for (const invalid of [{booth:'C'},{booth:'B8'},{phone:'213'},{name:' '},{name:'<b>user</b>'}]) {
    assert.equal((await call({...person,...invalid})).status,400);
  }
  assert.equal((await call(null,true)).status,401);
  const results = await Promise.all([call(person),call({...person,id:randomUUID()})]);
  assert.deepEqual(results.map(r=>r.status),[201,409]);
  assert.equal((await call(person)).status,201);
  assert.deepEqual(await call(),{status:200,reserved:['A1']});
  const data=await call(null,true,true);
  assert.equal(data.bookings[0].phone,'966500000000');
  assert.equal(data.booths.length,11);
  const release={booth:'A1',action:'release',id:person.id};
  assert.equal((await call(release,true)).status,401);
  assert.equal((await call(release)).status,400);
  assert.equal((await call(release,true,true)).status,200);
  assert.deepEqual((await call()).reserved,[]);
  assert.equal((await call(person)).status,409);
  assert.equal((await call({booth:'A1',action:'reserve'},true,true)).status,201);
  assert.equal((await call(release,true,true)).status,409);
  assert.equal((await call(null,true,true)).bookings.length,2);
  allow=false;
  assert.equal((await call({...person,booth:'B1',id:randomUUID()})).status,429);
});
