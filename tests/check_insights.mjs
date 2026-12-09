import assert from 'node:assert/strict';
import {analyze,graphSize,median,vehiclePosition} from '../frontend/js/insights.js';
import {makeScene,applyDisaster} from '../frontend/js/scenarios.js';
const w={width:3,height:2,cost:[1,2,0,3,6,1]};
const r={status:'FOUND',path:[0,1,4,5],cost:9,steps:3,visitOrder:[0,1,3,1,4,5],expanded:6,edgesChecked:10,relaxations:5};
const a=analyze(w,r);assert(a.verified);assert.equal(a.unique,5);assert.equal(a.repeated,1);assert.deepEqual(a.groups,[{weight:1,count:1,subtotal:1},{weight:2,count:1,subtotal:2},{weight:6,count:1,subtotal:6}]);assert.deepEqual(graphSize(w),{vertices:5,edges:10});assert.equal(median([9,1,4,2,7]),4);assert.equal(median([1,3]),2);
assert.equal(vehiclePosition([],0),null);assert.deepEqual(vehiclePosition([0,1,4],1.5,3),{x:1.5,y:1,dx:1,dy:1,arrived:false});assert(vehiclePosition([0,1,4],2,3).arrived);
const world=makeScene();const local=world.tracks.filter(t=>t.type==='local');assert.equal(local.length,15);for(const t of local){for(const id of t.ids){assert(world.baseline[id]>0);assert.equal(world.terrain[id],1);}}
const seen=new Set([world.start]),q=[world.start];for(let i=0;i<q.length;i++){const v=q[i];for(const n of [v-500,v+500,...(v%500?[v-1]:[]),...(v%500<499?[v+1]:[])])if(world.cost[n]&&!seen.has(n)){seen.add(n);q.push(n);}}assert.equal(seen.size,world.roadIds.length);console.log('PASS: actual cost totals, repeat counts, directed graph size, median, vehicle interpolation, local roads fully connected');
