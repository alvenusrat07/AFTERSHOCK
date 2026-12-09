import assert from 'node:assert/strict';
import {makeScene,applyDisaster,editRoad} from '../frontend/js/scenarios.js';
import {roadWeightRuns,routeWeightRuns,inspectCell,weightColor} from '../frontend/js/weights.js';
for (const name of ['normal','earthquake','bridge','flood','isolated']) {
 const w=makeScene(name),seen=new Set();
 for(const run of roadWeightRuns(w)){assert(run.ids.length>0);for(const id of run.ids){assert.equal(w.cost[id],run.weight);seen.add(id);const a=inspectCell(w,id);assert.equal(a.base,w.baseline[id]);assert.equal(a.current,w.cost[id]);assert.equal(a.traversable,w.cost[id]>0);assert(weightColor(a.current));}}
 assert.equal(seen.size,w.roadIds.length);for(const id of w.roadIds)assert(seen.has(id));
 applyDisaster(w,false);assert(w.roadIds.every(id=>inspectCell(w,id).current===w.baseline[id]));
}
const w=makeScene('flood'),severe=w.roadIds.find(id=>w.cost[id]===16),closed=w.roadIds.find(id=>w.cost[id]===0);assert.equal(inspectCell(w,severe).condition,'Severe flooding');assert.equal(inspectCell(w,severe).current,16);assert(!inspectCell(w,closed).traversable);
applyDisaster(w,false);editRoad(w,severe,'slow');assert.equal(inspectCell(w,severe).current,9);editRoad(w,severe,'block');assert.equal(inspectCell(w,severe).current,0);editRoad(w,severe,'repair');assert.equal(inspectCell(w,severe).current,1);const extra=w.roadIds.find(id=>!w.baseline[id-1])-1;editRoad(w,extra,'road');assert(roadWeightRuns(w).some(r=>r.ids.includes(extra)&&r.weight===2));
const small={cost:[1,2,2,6,1]};const path=[0,1,2,3,4];const runs=routeWeightRuns(small,path);assert.deepEqual(runs,[{weight:2,ids:[0,1,2]},{weight:6,ids:[2,3]},{weight:1,ids:[3,4]}]);assert.equal(runs.reduce((s,r)=>s+(r.ids.length-1)*r.weight,0),11);assert.equal(runs.reduce((s,r)=>s+r.ids.length-1,0),4);assert.deepEqual(routeWeightRuns(small,[0]),[]);assert.deepEqual(routeWeightRuns(small,[]),[]);
console.log('PASS: all current weights/closed cells, inspector values, reset/edit handling, exact route movement colouring, zero-step case');
