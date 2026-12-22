import {test} from 'node:test';
import assert from 'node:assert/strict';
import {names,derangement,inviteCode,targetRotation} from './logic.mjs';
test('10,000 sorteos sin autorepetición ni duplicados',()=>{for(let i=0;i<10000;i++){const d=derangement();assert.equal(Object.keys(d).length,10);assert.equal(new Set(Object.values(d)).size,10);for(const n of names)assert.notEqual(d[n],n)}});
test('códigos personales aleatorios',()=>{const codes=Array.from({length:1000},inviteCode);assert.equal(new Set(codes).size,1000);assert.ok(codes.every(c=>/^[A-HJ-NP-Z2-9]{12}$/.test(c)))});
test('ruleta se alinea con cada nombre',()=>{let angle=0;for(let i=0;i<names.length;i++){const next=targetRotation(names[i],angle);assert.ok(next>=angle+1800);assert.equal((next+i*36)%360,0);angle=next}});
