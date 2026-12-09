/* Original 500×500 illustrated rescue corridors. Every visual road is rasterized
   into the exact same four-connected grid used by the algorithms. */
export const SIZE=500;
export const SCENARIOS=[
  {id:'normal',name:'Evergreen City',kind:'NORMAL',subtitle:'City greenbelt · river crossings open',visual:'urban',eventLabel:'No infrastructure disruption',detail:'A long rescue journey from the southwestern dispatch base to the northeastern incident.',disaster:'none'},
  {id:'earthquake',name:'Evergreen City · Earthquake',kind:'EARTHQUAKE',subtitle:'Same city · damaged road segments',visual:'fault',eventLabel:'Apply earthquake closures',detail:'Two road fractures and debris block selected corridors; the surrounding city remains unchanged.',disaster:'fracture'},
  {id:'bridge',name:'Evergreen City · Bridge Failure',kind:'BRIDGE FAILURE',subtitle:'Same city · two crossings disabled',visual:'river',eventLabel:'Apply bridge failures',detail:'Two of four crossings are closed; the rescue convoy must take an alternate crossing.',disaster:'collapse'},
  {id:'flood',name:'Evergreen City · Flood',kind:'FLOOD & CONGESTION',subtitle:'Same city · flood closures and delay',visual:'floodplain',eventLabel:'Apply flooding',detail:'Flooding closes the southern crossing and increases the cost of waterlogged roads (6 or 16 units).',disaster:'flood'},
  {id:'isolated',name:'Evergreen City · Isolation',kind:'DISTRICT ISOLATION',subtitle:'Same city · all four crossings disabled',visual:'mountain',eventLabel:'Cut off all crossings',detail:'All four crossings are cut; the rescue base and civic centre are disconnected.',disaster:'isolation'}
];
// One cartographic master network. All junctions are explicitly shared endpoints.
// Each bridge is a single, straight horizontal span with land approaches on both banks.
export const CORRIDOR_DEFS=[
 ['S','J1',[[86,455],[116,455]],'main'],
 ['J1','J2',[[146,421],[171,421]],'main'],
 ['J2','J3',[[186,382],[173,356],[188,333]],'main'],
 ['J3','W3',[[202,310]],'main'],
 ['W3','E3',[],'bridge'],
 ['E3','J4',[[329,335],[355,335]],'main'],
 ['J4','J5',[[389,303],[389,269],[407,251]],'main'],
 ['J5','J6',[[420,212],[401,189]],'main'],
 ['J6','G',[[430,151],[445,123]],'main'],
 ['J1','W4',[[152,474],[193,474],[211,440]],'alt'],
 ['W4','E4',[],'bridge'],
 ['E4','J4',[[338,410],[363,388]],'alt'],
 ['E4','J7',[[327,445],[393,445]],'ridge'],
 ['J7','J4',[[434,381]],'alt'],
 ['J2','J8',[[144,377],[119,354]],'alt'],
 ['J8','J9',[[100,306],[122,278]],'alt'],
 ['J9','W2',[[175,248],[199,220]],'alt'],
 ['W2','E2',[],'bridge'],
 ['E2','J5',[[341,220],[370,241]],'alt'],
 ['J8','J3',[[147,330]],'alt'],
 ['J9','J10',[[117,224],[117,177]],'ridge'],
 ['J10','W1',[[172,125]],'ridge'],
 ['W1','E1',[],'bridge'],
 ['E1','J11',[[339,125],[367,106]],'alt'],
 ['J11','G',[[415,106]],'alt'],
 ['J10','W2',[[177,185],[194,206]],'ridge'],
 ['E2','J11',[[319,183],[351,155]],'ridge'],
 ['E3','E2',[[321,280],[321,248]],'alt'],
 ['J6','J11',[[384,152]],'alt'],
 // Narrow residential feeders: actual graph roads, never decorative shortcuts.
 ['J10','L1',[[146,103],[157,92]],'local'],
 ['L1','L2',[[183,83]],'local'],
 ['J8','L3',[[86,345],[68,345]],'local'],
 ['L3','L4',[[39,333]],'local'],
 ['J9','L5',[[164,277]],'local'],
 ['J7','L6',[[446,430],[466,417]],'local'],
 ['L6','L7',[[473,390]],'local'],
 ['J5','L8',[[445,242],[461,251]],'local'],
 ['L8','L9',[[471,275]],'local'],
 ['J11','L10',[[374,85],[350,81]],'local'],
 // Close the residential feeders into neighborhood blocks and connected streets.
 ['L2','W1',[[204,105]],'local'],
 ['L10','E1',[[309,95]],'local'],
 ['L4','J9',[[32,230],[92,230],[105,244]],'local'],
 ['L5','J3',[[183,301]],'local'],
 ['L7','L9',[[480,335],[480,317]],'local'],

];
const ANCHORS={S:[52,437],G:[438,92],J1:[130,437],J2:[179,412],J3:[196,310],J4:[375,317],J5:[414,239],J6:[412,172],J7:[420,421],J8:[107,334],J9:[145,259],J10:[146,145],J11:[391,106],W1:[211,125],E1:[305,125],W2:[211,220],E2:[305,220],W3:[211,310],E3:[305,310],W4:[211,410],E4:[305,410],L1:[165,83],L2:[204,83],L3:[53,345],L4:[32,307],L5:[174,292],L6:[473,408],L7:[469,364],L8:[471,260],L9:[465,300],L10:[321,81]};
const clamp=x=>Math.max(4,Math.min(495,Math.round(x)));
export function shiftPoint(pt,_sceneId){return [clamp(pt[0]),clamp(pt[1])];}
const idx=(x,y)=>y*SIZE+x;
export function riverX(y,_sceneId){return 254+12*Math.sin(y/77+.18)+5*Math.sin(y/33);}
export function riverWidth(_sceneId){return 19;}
// Round the actual centerline before rasterizing it, not just the painted road.
function roundedPoints(points){const out=[points[0]];for(let i=1;i<points.length-1;i++){
 const a=points[i-1],b=points[i],c=points[i+1],ab=Math.hypot(b[0]-a[0],b[1]-a[1]),bc=Math.hypot(c[0]-b[0],c[1]-b[1]);
 if(!ab||!bc){out.push(b);continue;}const d=Math.min(5,ab/3,bc/3),p=[b[0]+(a[0]-b[0])*d/ab,b[1]+(a[1]-b[1])*d/ab],q=[b[0]+(c[0]-b[0])*d/bc,b[1]+(c[1]-b[1])*d/bc];
 out.push(p);for(let k=1;k<=6;k++){const t=k/6,u=1-t;out.push([u*u*p[0]+2*u*t*b[0]+t*t*q[0],u*u*p[1]+2*u*t*b[1]+t*t*q[1]]);}
 }out.push(points[points.length-1]);return out;}
// 4-connected interpolation. Drawn roads and computational cells use precisely these samples.
function traceSegment(a,b,fn){let x=a[0],y=a[1],dx=Math.abs(b[0]-a[0]),dy=Math.abs(b[1]-a[1]);let stepx=b[0]>=x?1:-1,stepy=b[1]>=y?1:-1;let doneX=0,doneY=0;fn(x,y);
  while(doneX<dx||doneY<dy){if(doneX>=dx){y+=stepy;doneY++;}else if(doneY>=dy){x+=stepx;doneX++;}else if((doneX+.5)/dx<=(doneY+.5)/dy){x+=stepx;doneX++;}else{y+=stepy;doneY++;}fn(x,y);}
}
function weights(type){return type==='main'?1:type==='bridge'?1:type==='ridge'||type==='local'?3:2;}
export function makeScene(sceneId='normal',size=SIZE){
  const scene=SCENARIOS.find(x=>x.id===sceneId);if(!scene)throw Error('Unknown scenario '+sceneId);
  if(size!==SIZE)throw Error('Illustrated scenarios must be 500×500');
  const cost=new Uint16Array(SIZE*SIZE),terrain=new Uint8Array(SIZE*SIZE),baseline=new Uint16Array(SIZE*SIZE);
  const roadIds=[];const track=[];const landmarkPositions={};
  for(const k in ANCHORS)landmarkPositions[k]=shiftPoint(ANCHORS[k],sceneId);
  for(let i=0;i<CORRIDOR_DEFS.length;i++){
    const [from,to,mids,type]=CORRIDOR_DEFS[i];const pts=roundedPoints([landmarkPositions[from],...mids.map(p=>shiftPoint(p,sceneId)),landmarkPositions[to]]).map(p=>p.map(clamp));
    const raw=[];
    const setCell=(x,y)=>{const id=idx(x,y);if(!baseline[id])roadIds.push(id);baseline[id]=Math.min(baseline[id]||9999,weights(type));if(raw[raw.length-1]!==id)raw.push(id);
      if(type==='bridge' && Math.abs(x-riverX(y,sceneId))<=riverWidth(sceneId)+2)terrain[id]=2;else if(terrain[id]!==2)terrain[id]=1;};
    for(let j=1;j<pts.length;j++)traceSegment(pts[j-1],pts[j],setCell);
    track.push({from,to,type,ids:raw,points:pts});
  }
  // Entire water corridor is non-traversable except cells explicitly included in roads.
  cost.set(baseline);
  const starting=landmarkPositions.S,ending=landmarkPositions.G;
  const world={id:sceneId,scene,landmarkPositions,roadIds,tracks:track,terrain,baseline,cost,
    width:SIZE,height:SIZE,start:idx(...starting),goal:idx(...ending),defaultStart:idx(...starting),defaultGoal:idx(...ending),revision:0,impact:false,damage:new Uint8Array(SIZE*SIZE),
    riverFn:y=>riverX(y,sceneId)};
  if(sceneId!=='normal')applyDisaster(world,true);
  return world;
}
export function applyDisaster(world,enabled=true){world.cost=new Uint16Array(world.baseline);world.damage=new Uint8Array(SIZE*SIZE);world.impact=enabled;const id=world.id;
  if(!enabled||id==='normal'){world.revision++;return world;}
  const mark=(predicate,dmgCode,how)=>{for(let i=0;i<world.roadIds.length;i++){const p=world.roadIds[i],x=p%SIZE,y=(p/SIZE)|0;if(predicate(x,y,p)){
    world.damage[p]=dmgCode;world.cost[p]=how==='close'?0:Math.max(world.cost[p],how);}}
  };
  const crossing=(n,code,how)=>{const t=world.tracks.find(t=>t.from==='W'+n&&t.to==='E'+n);for(const p of t.ids){if(world.terrain[p]!==2)continue;world.damage[p]=code;world.cost[p]=how==='close'?0:Math.max(world.cost[p],how);}};
  if(id==='earthquake'){
    // Retain the existing two localized fracture closures, now anchored to actual master-map road cells.
    const cuts=[world.tracks.find(t=>t.from==='J2'&&t.to==='J3'),world.tracks.find(t=>t.from==='E2'&&t.to==='J11')];
    for(const track of cuts){const ids=track.ids.slice(Math.floor(track.ids.length/2)-5,Math.floor(track.ids.length/2)+6);for(const p of ids){world.damage[p]=1;world.cost[p]=0;}}
  }else if(id==='bridge'){
    // Disable two distinctly located bridge spans, leaving the northern pass open.
    crossing(3,2,'close');crossing(4,2,'close');
  }else if(id==='flood'){
    mark((x,y)=>x>175&&x<340&&y>250&&y<345,4,6);
    crossing(3,3,16);crossing(4,3,'close');
  }else if(id==='isolated'){
    for(let n=1;n<=4;n++)crossing(n,2,'close');
  }
  world.revision++;return world;
}
export function cellXY(id){return [id%SIZE,(id/SIZE)|0];}
export function nearestRoad(world,x,y,allowBlocked=false,maxRadius=14){const xx=Math.round(x),yy=Math.round(y);let nearest=-1,best=maxRadius*maxRadius;
  for(let dy=-maxRadius;dy<=maxRadius;dy++){const cy=yy+dy;if(cy<0||cy>=SIZE)continue;
    for(let dx=-maxRadius;dx<=maxRadius;dx++){const cx=xx+dx;if(cx<0||cx>=SIZE)continue;
      const id=cy*SIZE+cx;if(!world.baseline[id]||(!allowBlocked&&!world.cost[id]))continue;
      const d=dx*dx+dy*dy;if(d<best){best=d;nearest=id;}}}
  return nearest;
}
export function editRoad(world,id,mode){if(id<0||id>=SIZE*SIZE)throw Error('Outside the map');if(mode==='block'){
    if(!world.cost[id])throw Error('This cell is already blocked');world.cost[id]=0;world.damage[id]=5;
  }else if(mode==='repair'){
    if(!world.baseline[id])throw Error('Select an existing road to repair');world.cost[id]=world.baseline[id];world.damage[id]=0;
  }else if(mode==='slow'){
    if(!world.cost[id])throw Error('Select a passable road');world.cost[id]=Math.max(world.cost[id],9);world.damage[id]=4;
  }else if(mode==='road'){
    if(world.cost[id])throw Error('This is already a road');world.cost[id]=2;world.baseline[id]=2;world.terrain[id]=1;if(!world.roadIds.includes(id))world.roadIds.push(id);world.damage[id]=0;
  }else throw Error('Unknown edit mode');world.revision++;
}
