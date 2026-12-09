// Optional Node developer check for the exact map the browser uses.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {makeScene,applyDisaster,cellXY} from '../frontend/js/scenarios.js';
import {closureSegments,LANDMARKS} from '../frontend/js/renderer.js';
const normal=makeScene('normal');
const names=['normal','earthquake','bridge','flood','isolated'];
const counts=[0,2,2,1,4];
for(const [i,name] of names.entries()){
 const w=makeScene(name);assert.deepEqual(w.baseline,normal.baseline);assert.deepEqual(w.terrain,normal.terrain);assert.deepEqual(w.tracks,normal.tracks);assert.equal(w.start,normal.start);assert.equal(w.goal,normal.goal);
 const segments=closureSegments(w);assert.equal(segments.length,counts[i]);const marked=new Set();
 for(const s of segments){assert(s.ids.includes(s.marker));assert(w.baseline[s.marker]>0);assert.equal(w.cost[s.marker],0);for(const id of s.ids){assert(w.baseline[id]);assert.equal(w.cost[id],0);marked.add(id);}}
 for(const id of w.roadIds)if(w.cost[id]===0)assert(marked.has(id));
 const fixture=JSON.parse(fs.readFileSync(new URL(`./fixtures/aftershock_${name}.json`,import.meta.url),'utf8'));const roads=[];for(let k=0;k<w.cost.length;k++)if(w.cost[k])roads.push([k,w.cost[k]]);assert.deepEqual(roads,fixture.roads);
 applyDisaster(w,false);assert.deepEqual(w.cost,normal.baseline);console.log('PASS',name,'closure anchors:',segments.map(s=>cellXY(s.marker)));
}
for(let i=0;i<normal.tracks.length;i++)for(let j=i+1;j<normal.tracks.length;j++){
 const a=normal.tracks[i],b=normal.tracks[j],other=new Set(b.ids);const shared=[a.from,a.to].filter(n=>[b.from,b.to].includes(n)).map(n=>normal.landmarkPositions[n]);
 for(const id of a.ids){if([id,id-1,id+1,id-500,id+500].some(q=>other.has(q)))assert(shared.some(([x,y])=>Math.hypot(id%500-x,Math.floor(id/500)-y)<8),`Unexpected connection ${a.from}-${a.to} / ${b.from}-${b.to}`);}
}
console.log('PASS: one master map, all fixtures match actual JS, no accidental junctions, closure anchors exact.');

// Pass 3: major visual footprints (including roof/shadow margin) cannot occupy any road cell.
for(const l of LANDMARKS){
 const [left,right,top,bottom]=[l.x-l.w/2-6,l.x+l.w/2+6,l.y-l.h/2-15,l.y+l.h/2+5];
 for(const id of normal.roadIds){const [x,y]=cellXY(id);assert(!(x>=left&&x<=right&&y>=top&&y<=bottom),`Landmark ${l.id} overlaps road cell ${id}`);}
}
console.log('PASS: 4 selected landmark footprints clear of all master-map road cells.');

// Pass 4R1: neighborhood feeders reconnect to the road network, not abrupt dead ends.
const degrees = new Map();
for (const track of normal.tracks) for (const name of [track.from,track.to]) degrees.set(name,(degrees.get(name)||0)+1);
for (const track of normal.tracks.filter(t=>t.type==='local')) for (const name of [track.from,track.to]) assert(degrees.get(name)>=2,`Dangling local road at ${name}`);
assert.equal(normal.tracks.filter(t=>t.type==='bridge').length,4);
console.log('PASS: all residential road endpoints connected; four original bridge crossings retained.');
