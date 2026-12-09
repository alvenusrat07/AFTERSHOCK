import {SIZE,riverX,riverWidth,cellXY} from './scenarios.js?v=pass4r2';
import {vehiclePosition} from './insights.js?v=pass4r2';
import {roadWeightRuns,routeWeightRuns,weightColor,weightLabel} from './weights.js?v=pass4r2';
const C={ink:'#151B16',panel:'#1C241D',land:'#233328',sand:'#344338',ridge:'#58634D',forest:'#3E7048',pine:'#2F5C3A',bright:'#82B76D',water:'#318E86',waterLight:'#60B6A5',road:'#B8AEA0',highway:'#D4C8B3',chalk:'#ECE5CE',route:'#C4F56C',aqua:'#79E5D6',red:'#FF7866',orange:'#F2B56A',muted:'#A7B39C', search:{bfs:'#6FE3DA',dijkstra:'#72E6F0',bellman_ford:'#F5B766',astar:'#C7E58D'}};
const TAU=Math.PI*2;
function hash(a,b,seed=0){return ((Math.imul(a+193,73856093)^Math.imul(b+719,19349663)^Math.imul(seed+11,83492791))>>>0)/4294967295;}
function poly(ctx,points,fill,stroke=null,width=1){ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}}
function circle(ctx,x,y,r,fill,stroke=null,sw=1){ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.lineWidth=sw;ctx.strokeStyle=stroke;ctx.stroke()}}
function rr(ctx,x,y,w,h,r,fill){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();}
function path(ctx,points,color,width=2,dash=[]){if(!points.length)return;ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin='round';ctx.lineCap='round';ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);}
function smoothRoad(ctx,points,color,width=2,dash=[]){path(ctx,points,color,width,dash);}
function text(ctx,t,x,y,size=12,color=C.chalk,bold=700,align='left'){ctx.font=`${bold} ${size}px 'Segoe UI',Arial,sans-serif`;ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.lineWidth=1.6;ctx.strokeStyle='#182219B0';ctx.strokeText(t,x,y);ctx.fillStyle=color;ctx.fillText(t,x,y)}
function searchColor(alg){return (C.search && C.search[alg]) || C.aqua;}
function dot(ctx,x,y,r,fill){ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fillStyle=fill;ctx.fill();}
function cartouche(ctx,label,x,y,accent=C.aqua){ctx.font='900 8.5px Segoe UI,Arial';const w=Math.max(50,ctx.measureText(label).width+15);rr(ctx,x,y,w,19,5,'#1A2A21E8');rr(ctx,x,y,3,19,2,accent);ctx.fillStyle=C.chalk;ctx.fillText(label,x+9,y+13);}
function drawContour(ctx,x,y,rx,ry,levels,phase){for(let i=levels;i>0;i--){const points=[];const f=i/levels;for(let a=0;a<=48;a++){const t=a/48*TAU;const wiggle=1+.11*Math.sin(t*3+phase)+.065*Math.sin(t*7+phase*2);points.push([x+Math.cos(t)*rx*f*wiggle,y+Math.sin(t)*ry*f*wiggle]);}
    poly(ctx,points,i%2?'#53664A22':'#8C93702A',i%2?'#8CA18750':'#BEBA9A3B',.85);
  }}
function mountain(ctx,x,y,r,seed){drawContour(ctx,x,y,r*1.5,r,4,seed);poly(ctx,[[x-r*.62,y+r*.46],[x-r*.09,y-r*.95],[x+r*.59,y+r*.46]],'#566457','#9DAB87',.8);
  poly(ctx,[[x-r*.09,y-r*.95],[x+r*.12,y-r*.27],[x+r*.02,y-r*.43],[x-r*.33,y-r*.25]],'#C8C8A4');
  poly(ctx,[[x-r*.08,y-r*.91],[x+r*.59,y+r*.46],[x+r*.06,y+r*.25]],'#354D43');
}
function tree(ctx,x,y,r,variant=0){ctx.fillStyle='#12241C8F';ctx.fillRect(x-r*.6,y+r*.25,r*1.7,r*.53);
  if(variant%3===0){poly(ctx,[[x,y-r*1.4],[x-r*.85,y+r*.5],[x+r*.85,y+r*.5]],'#346B43','#72A66D',.4);poly(ctx,[[x,y-r*.95],[x-r*.73,y+r*.8],[x+r*.73,y+r*.8]],'#285E3B');}
  else{circle(ctx,x,y,r,'#315F3C','#5A9255',.6);circle(ctx,x-r*.2,y-r*.25,r*.63,'#4E8B4C');}
}
function building(ctx,x,y,seed,kind='home'){
  if(kind==='factory'){
    const w=18,d=9,h=6.5;solid(ctx,x-w/2,y-d/2,w,d,h,'#B9B39A','#8C927D','#697163');
    solid(ctx,x+2,y-d/2-1,6,4,9,'#C7C2A8','#989F89','#6A7265');
    for(let i=0;i<4;i++)rr(ctx,x-w/2+3+i*3.3,y+1,1.8,2.2,.35,'#4E6660');
    return;
  }
  if(kind==='civic'){
    const w=14,d=10,h=8.2;solid(ctx,x-w/2,y-d/2,w,d,h,'#C9C1A6','#A9A890','#748276');
    for(let i=0;i<3;i++)path(ctx,[[x-4.5+i*3.7,y-1.2],[x-4.5+i*3.7,y+4.8]],'#E2DDBF',.9);
    rr(ctx,x-3.2,y+2.1,6.4,3.8,.6,'#54756D');rectCross(ctx,x+4.8,y-4.8);return;
  }
  const w=7.8+Math.floor(seed*4.2),d=6.2+Math.floor(seed*2.4),h=5.6+Math.floor(seed*4.6);
  const roofs=[['#C48967','#B9B49A','#7D8778'],['#D09A74','#C2BDA3','#83917F'],['#B77C5F','#B4B097','#788573']][Math.min(2,Math.floor(seed*3))];
  solid(ctx,x-w/2,y-d/2,w,d,h,roofs[0],roofs[1],roofs[2]);
  rr(ctx,x-1.2,y+1.2,2.4,3.4,.45,'#4B635C');
  circle(ctx,x-w*.18,y-.1,1.0,'#52716A');circle(ctx,x+w*.16,y-.1,1.0,'#52716A');
  if(seed>.48)circle(ctx,x+w*.32,y+1.0,.85,'#52716A');
  if(seed>.63){poly(ctx,[[x+w*.18,y-d/2-1.8],[x+w*.62,y-d/2-1.8],[x+w*.52,y-d/2-4.8],[x+w*.25,y-d/2-4.8]],'#88736A','#D8CCAE',.35);} 
  if(seed>.74){const ax=x+w*.15,ay=y+d*.08;solid(ctx,ax,ay,3.6,2.7,3.2,'#BF8A6D','#AFA88F','#798471');}
}
// Visual-only landmark layer. Footprints are kept away from road cells. No graph edits.
export const LANDMARKS=Object.freeze([
  {id:'hq',x:79,y:397,w:34,h:24,name:'RESCUE STATION'},
  {id:'shelter',x:68,y:266,w:32,h:23,name:'RELIEF SHELTER'},
  {id:'command',x:355,y:270,w:32,h:24,name:'COMMAND POST'},
  {id:'civic',x:455,y:57,w:29,h:22,name:'CIVIC CENTRE'}
]);
function landmarkReserved(x,y,pad=5){return LANDMARKS.some(l=>Math.abs(x-l.x)<l.w/2+pad&&y>l.y-l.h/2-12-pad&&y<l.y+l.h/2+pad);}
// Parallel-projection miniature architecture: roof, side and front are real vector faces.
function solid(ctx,x,y,w,d,h,roof='#C6C1A6',front='#8E9580',side='#596C60'){
  const dx=-h*.36,dy=-h*.77;
  const a=[x,y],b=[x+w,y],c=[x+w,y+d],e=[x,y+d];
  const top=p=>[p[0]+dx,p[1]+dy];const A=top(a),B=top(b),D=top(e),K=top(c);
  poly(ctx,[[x+1,y+1],[x+w+5,y+2],[x+w+6,y+d+5],[x+3,y+d+5]],'#0B160F66');
  poly(ctx,[B,K,c,b],side,'#384A3D',.35);poly(ctx,[D,K,c,e],front,'#384A3D',.35);
  poly(ctx,[A,B,K,D],roof,'#DFDBC1',.45);
  path(ctx,[D,K],'#F1E9CE80',.55);return {left:D,right:K,bottom:e,dx,dy};
}
function facilityLabel(ctx,label,x,y){ctx.save();ctx.font='800 5.2px Segoe UI,Arial';ctx.textAlign='center';ctx.textBaseline='middle';const w=ctx.measureText(label).width+9;rr(ctx,x-w/2,y-4.5,w,9,2,'#18251EE8');ctx.fillStyle='#E0DEC2';ctx.fillText(label,x,y);ctx.restore();}
function facadeWindows(ctx,x,y,w,count){for(let i=0;i<count;i++){const u=x+(i+.5)*w/count;rr(ctx,u-1.2,y,2.4,2.6,.4,'#3A5B55');path(ctx,[[u-1.2,y],[u+1.2,y]],'#D8D7B0',.3);}}
function courtyard(ctx,l){const x=l.x-l.w/2,y=l.y-l.h/2;
  rr(ctx,x+2,y+3,l.w,l.h,2,'#101B1488');rr(ctx,x,y,l.w,l.h,2,'#78816C');rr(ctx,x+1,y+1,l.w-2,l.h-2,1.5,'#A1A18B');
  // Light paving joints are deliberately inside the facility, not extra navigable roads.
  for(let i=5;i<l.w-1;i+=6)path(ctx,[[x+i,y+1],[x+i,y+l.h-1]],'#6F776B60',.3);
  for(let i=5;i<l.h-1;i+=6)path(ctx,[[x+1,y+i],[x+l.w-1,y+i]],'#6F776B60',.3);
}
function fortWall(ctx,l){const x=l.x-l.w/2,y=l.y-l.h/2,w=l.w,h=l.h;
  solid(ctx,x,y,w,2.1,3.7,'#B9BA9F','#777F6F','#59675A');
  solid(ctx,x,y+2,2.1,h-2,3.1,'#B9BA9F','#777F6F','#59675A');
  solid(ctx,x+w-2.1,y+2,2.1,h-2,3.1,'#B9BA9F','#777F6F','#59675A');
  // Corner posts and a visible entrance gap on the southern edge.
  solid(ctx,x,y+h-2,w*.31,2,3.1);solid(ctx,x+w*.65,y+h-2,w*.35,2,3.1);
  for(const [a,b] of [[x,y],[x+w-3,y],[x,y+h-3],[x+w-3,y+h-3]])solid(ctx,a,b,3,3,5,'#C8C7AD','#929985','#647365');
}
function ambulance(ctx,x,y){rr(ctx,x+1,y+1,8,4,1,'#19291F99');rr(ctx,x,y,8,4,1,'#E2E3CE');rr(ctx,x+5.5,y+.5,1.7,3,.4,'#3A605B');ctx.fillStyle='#CE7962';ctx.fillRect(x+2.2,y+.65,1,2.7);ctx.fillRect(x+1.35,y+1.5,2.7,1);for(const a of [1.4,6.5]){circle(ctx,x+a,y+3.8,.8,'#26352B');}}
function drawFacility(ctx,l){ctx.save();courtyard(ctx,l);const {x,y,id}=l;
  if(id==='hq'){
    fortWall(ctx,l);solid(ctx,x-11,y-7,22,9,9,'#C2C6AD','#9DAA90','#617B68');
    // Red medical symbol on roof, three recessed vehicle bays along the front face.
    rectCross(ctx,x-2,y-10);for(let i=0;i<3;i++){rr(ctx,x-10+i*7,y-1,5,4.4,.5,'#455951');path(ctx,[[x-10+i*7,y+.3],[x-5+i*7,y+.3]],'#A6BA9C',.4);}
    ambulance(ctx,x-4,y+6);
  }else if(id==='command'){
    fortWall(ctx,l);solid(ctx,x-9,y-5,18,10,10,'#B7C2A5','#8FA18C','#586F61');facadeWindows(ctx,x-10,y+1,17,4);
    solid(ctx,x+1,y-8,5,5,13,'#D0CBAA','#A2A58A','#657B67');
    path(ctx,[[x+1,y-16],[x+1,y-25]],'#D4DBBF',.75);path(ctx,[[x-2,y-24],[x+4,y-24]],'#D4DBBF',.65);
    circle(ctx,x+1,y-25,1,'#F3B67B');
  }else if(id==='shelter'){
    solid(ctx,x-12,y-6,12,11,7,'#C2BDA0','#A2A58B','#65776A');
    solid(ctx,x+1,y-6,12,11,7,'#B6BEA1','#A0AA8E','#5D7967');
    facadeWindows(ctx,x-13,y+1,12,3);facadeWindows(ctx,x,y+1,12,3);
    // Supply crates and a shaded muster area.
    for(let i=0;i<3;i++)solid(ctx,x-9+i*5,y+7,3.4,2.6,2.2,'#B99D73','#8E7657','#6F644D');
  }else{
    solid(ctx,x-12,y-5,24,11,9,'#C6B99B','#B2B39C','#768579');
    solid(ctx,x-6,y-8,12,10,14,'#D4CFB2','#C2C3A9','#889783');
    for(let i=0;i<4;i++){const a=x-9+i*5.5;path(ctx,[[a,y-4],[a,y+5]],'#E2DFC4',1.25);}
    path(ctx,[[x-6,y+7],[x+6,y+7]],'#CBC9AE',1.4);path(ctx,[[x-7,y+9],[x+7,y+9]],'#B9BDA3',1.2);
  }
  facilityLabel(ctx,l.name,x,y+l.h/2+6);ctx.restore();
}
function bridgeLandmarks(ctx,world){
  for(const t of world.tracks){if(t.type!=='bridge')continue;
    const n=Number(t.from.slice(1))-1,ids=t.ids.filter(id=>world.terrain[id]===2);if(!ids.length)continue;
    const [a,b]=[center(ids[0]),center(ids[ids.length-1])],y=a[1];
    // Bank-side concrete abutments/guard posts. No artwork across the navigable deck.
    for(const [px,sign] of [[a[0]-4,-1],[b[0]+4,1]]){
      for(const q of [-1,1]){const py=y+q*8;solid(ctx,px-1.7,py-1.7,3.4,3.4,3.5,'#C1C3AA','#859383','#627769');}
    }
  }
}
function bridgeNames(ctx,world){
  const names=['B1 · NORTH SPAN','B2 · GREENBELT','B3 · CENTRAL','B4 · SOUTH SPAN'];
  for(const t of world.tracks){if(t.type!=='bridge')continue;
    const n=Number(t.from.slice(1))-1,ids=t.ids.filter(id=>world.terrain[id]===2);if(!ids.length)continue;
    const [x,y]=center(ids[Math.floor(ids.length/2)]);const flooded=ids.some(id=>world.cost[id]>=16);
    facilityLabel(ctx,names[n]||'CROSSING',x,y+(flooded?15:-12));
  }
}
function rectCross(ctx,x,y){ctx.fillStyle='#F08065';ctx.fillRect(x-1.3,y-4,2.6,8);ctx.fillRect(x-4,y-1.4,8,2.7)}
function water(ctx,world){const sid='normal';const riverW=riverWidth(sid)*2.0;
  const left=[],right=[];for(let y=-10;y<=510;y+=3){const x=riverX(y,sid);left.push([x-riverW/2-3*Math.sin(y/14),y]);right.push([x+riverW/2+3*Math.sin(y/16),y]);}
  poly(ctx,[...left,...right.reverse()],sid==='bridge'?'#287B72':'#2C7B75','#6AA99688',1.0);
  ctx.save();ctx.globalAlpha=.64;
  for(let j=0;j<130;j++){const y=(j*47)%500,x=riverX(y,sid)+(hash(j,31,8)-.5)*riverW*.7;
    path(ctx,[[x-3,y],[x+2,y-.9],[x+5,y]],'#9EE6C58F',.75);}
  ctx.restore();
  if(sid==='flood'||sid==='normal'){
    const cx=61,cy=151,rx=34,ry=35;
    const pts=[];for(let i=0;i<96;i++){const t=i/96*TAU,q=1+.12*Math.sin(5*t)+.08*Math.sin(11*t);pts.push([cx+rx*q*Math.cos(t),cy+ry*q*Math.sin(t)])}
    poly(ctx,pts,sid==='flood'?'#2B776F':'#2E7368','#86C7B06B',1.8);
    for(let i=0;i<28;i++){const a=i/28*TAU,r=.8+.08*Math.sin(i*3);const x=cx+rx*r*Math.cos(a),y=cy+ry*r*Math.sin(a);path(ctx,[[x-3,y],[x+3,y]],'#B3E5C655',.7)}
  }
}
function backgroundScene(ctx,world){const sid='normal';
  const grad=ctx.createLinearGradient(0,0,500,500);grad.addColorStop(0,sid==='earthquake'?'#3B3A2B':sid==='flood'?'#203D34':'#25392A');grad.addColorStop(.48,sid==='isolated'?'#334038':'#26382D');grad.addColorStop(1,sid==='bridge'?'#243B2B':'#233027');ctx.fillStyle=grad;ctx.fillRect(0,0,500,500);
  const seed={normal:11,earthquake:23,bridge:37,flood:43,isolated:51}[sid];
  // Large painterly landmass / park patches — not aligned to a repeated chessboard.
  for(let i=0;i<46;i++){const x=hash(i,51,seed)*560-30,y=hash(i,77,seed)*560-30,rx=25+hash(i,12,seed)*72,ry=22+hash(i,46,seed)*77;
    const pts=[];for(let k=0;k<16;k++){const a=k/16*TAU,q=1+.17*Math.sin(a*3+i);pts.push([x+Math.cos(a)*rx*q,y+Math.sin(a)*ry*q]);}
    poly(ctx,pts,i%5===0?'#41574755':i%4===0?'#6A65513C':'#3C553C55');
  }
  // Topographic rings are especially important in the earthquake and mountain worlds.
  if(sid==='earthquake'){
    for(const [x,y,r] of [[61,93,64],[433,315,79],[316,454,54],[87,285,57],[382,96,54]]){drawContour(ctx,x,y,r,r*.75,6,x*.07);mountain(ctx,x,y,r*.36,x*.09);}
  }else if(sid==='isolated'){
    for(const [x,y,r] of [[62,125,68],[108,75,49],[414,112,69],[432,331,75],[275,472,58],[72,326,48],[326,52,47]]){drawContour(ctx,x,y,r,r*.75,7,y*.03);mountain(ctx,x,y,r*.45,x*.03)}
  }else if(sid==='bridge'){
    for(const [x,y,r] of [[87,116,49],[399,332,54],[86,353,62],[429,83,45]])drawContour(ctx,x,y,r,r*.55,5,r*.02);
  }else if(sid==='normal'){
    for(const [x,y,r] of [[69,123,41],[105,340,49],[428,355,55]])drawContour(ctx,x,y,r,r*.62,5,x*.08);
  }else{
    for(const [x,y,r] of [[63,86,43],[420,132,49],[97,404,30]])drawContour(ctx,x,y,r,r*.6,4,x*.04);
  }
  if(sid==='flood'){
    for(let i=0;i<24;i++){const x=315+(hash(i,43,3)-.5)*200,y=320+(hash(i,29,4)-.5)*190,r=4+hash(i,2,1)*21;
      circle(ctx,x,y,r,'#3A8F8040','#6BB5A750',.6);}
  }
  // Restrained contour hatching adds depth to the existing parkland without inventing roads.
  ctx.save();ctx.globalAlpha=.30;
  for(let i=0;i<350;i++){const x=12+hash(i,89,19)*476,y=12+hash(i,23,19)*476;if(nearRoad(world,x,y,9)||landmarkReserved(x,y,9)||inLake(x,y)||Math.abs(x-riverX(y,'normal'))<28)continue;path(ctx,[[x-1.6,y+.4],[x+.1,y-.5],[x+1.4,y+.3]],'#80936E',.45);}
  ctx.restore();
  water(ctx,world);
  if(sid==='earthquake'){
    path(ctx,[[67,90],[130,133],[180,162],[158,220],[223,286],[205,334],[291,378],[332,438]],'#C17C5A99',11);
    path(ctx,[[67,90],[130,133],[180,162],[158,220],[223,286],[205,334],[291,378],[332,438]],'#21211DDD',3.1,[13,4]);
    for(let i=0;i<26;i++){const x=82+i*9.2,y=102+i*10.9+(i%3-1)*10;poly(ctx,[[x-6,y+1],[x+4,y-4],[x+7,y+8]],'#81715A','#BDA17C',.5);}
  }
  // Reproducible varied forest distribution, reserving space around roads and labels.
  for(let i=0;i<1050;i++){
    const x=10+hash(i,17,seed)*480,y=10+hash(i,53,seed)*480,id=(Math.round(y)*SIZE+Math.round(x));
    if(nearRoad(world,x,y,6)||inLake(x,y)||landmarkReserved(x,y,8))continue;
    const closeToRiver=Math.abs(x-riverX(y,sid))<riverWidth(sid)*1.55;
    if(closeToRiver||sid==='flood'&&x>288&&y>270&&hash(i,21,seed)>.18)continue;
    const density=sid==='normal'? .46 :sid==='flood'?.37:sid==='bridge'?.48:.56;
    if(hash(i,49,seed)>.42+density*.45)continue;
    const r=2.1+hash(i,62,seed)*3.7;tree(ctx,x,y,r,i);
  }
  // Settlements placed in different locations for every scenario.
  const towns={
    normal:[[349,172,30],[394,95,22],[108,385,18],[380,390,17],[76,279,14]],
    earthquake:[[361,146,23],[118,377,16],[310,91,9],[76,296,8]],
    bridge:[[370,169,17],[103,384,12],[385,386,7],[87,226,10]],
    flood:[[379,173,27],[106,373,14],[417,410,8],[68,181,13]],
    isolated:[[418,138,15],[102,394,10],[87,220,8]]
  }[sid];
  for(let t=0;t<towns.length;t++){const [cx,cy,count]=towns[t];for(let i=0;i<count;i++){const xx=cx+(hash(i,t+13,seed)-.5)*83,yy=cy+(hash(i,t+71,seed)-.5)*65;
    const rr=Math.round(yy),cc=Math.round(xx);if(rr<12||rr>485||cc<12||cc>485||nearRoad(world,xx,yy,13)||landmarkReserved(xx,yy,10)||inLake(xx,yy)||Math.abs(xx-riverX(yy,'normal'))<31)continue;
    building(ctx,xx,yy,hash(i,t,seed),i%12===0?'civic':'home');}}
  if(sid==='bridge'){
    for(let i=0;i<8;i++){const y=90+i*48,x=riverX(y,sid)+(-1)**i*27;path(ctx,[[x,y],[x+6,y+5]],'#D8B17C',2);}
  }
  if(sid==='flood'){
    for(let i=0;i<38;i++){const x=305+hash(i,71,seed)*160,y=275+hash(i,33,seed)*177;path(ctx,[[x,y+6],[x+1,y-7]],'#A5AC6D',1.3);path(ctx,[[x+2,y],[x+4,y-4]],'#A5AC6D',.8)}
  }
  // Terrain labels / editorial map details.
  const labels={
    normal:[['NORTH GREENBELT',24,99],['OLD QUARTER',327,73],['SILVERWOOD LAKE',26,153],['RIVERSIDE',319,367],['SOUTH TRANSIT YARD',27,485]],
    earthquake:[['RIDGEFALL HIGHLANDS',31,111],['FAULT CORRIDOR',66,149],['OLD TOWN',355,61],['ROCKFALL AREA',308,448]],
    bridge:[['THE THREE CROSSINGS',292,112],['NORTH SPAN',282,159],['GORGE VALLEY',306,448],['WESTERN HIGHLANDS',29,76]],
    flood:[['MARSHGATE LOWLAND',301,112],['INUNDATION ZONE',335,352],['UPLAND RESCUE DISTRICT',22,69],['OLD WATERFRONT',59,240]],
    isolated:[['CINDER GAP',41,110],['ISOLATED ENCLAVE',314,57],['HIGH PASS',46,259],['RAVINE',297,435]]
  }[sid];
  for(const [label,x,y] of labels){text(ctx,label,x,y,8.5,'#C6CAA188',750)}
  // Subtle atlas grid lines and landscape perimeter, not a visible 500-cell lattice.
  ctx.strokeStyle='#D5D1A515';ctx.lineWidth=.7;for(let k=50;k<500;k+=50){ctx.beginPath();ctx.moveTo(k,0);ctx.lineTo(k,500);ctx.stroke();ctx.beginPath();ctx.moveTo(0,k);ctx.lineTo(500,k);ctx.stroke();}
  ctx.strokeStyle='#B3B99B33';ctx.lineWidth=1.4;ctx.strokeRect(1,1,498,498);
}
// Geometry and all closures come from the same 500x500 computational grid.
function nearRoad(world,x,y,r){const xx=Math.round(x),yy=Math.round(y);for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){if(dx*dx+dy*dy>r*r)continue;const a=xx+dx,b=yy+dy;if(a>=0&&a<SIZE&&b>=0&&b<SIZE&&world.baseline[b*SIZE+a])return true;}return false;}
function inLake(x,y){return ((x-61)/39)**2+((y-151)/40)**2<1;}
const center=id=>[(id%SIZE)+.5,((id/SIZE)|0)+.5];
const ROAD_STYLE={ridge:{width:3.3,surface:'#8D8D79',mark:'#D0CDB1'},alt:{width:4.6,surface:'#A8AA94',mark:'#E2DEBF'},main:{width:6.0,surface:'#D0C4A7',mark:'#FFF1CE'},bridge:{width:6.0,surface:'#B9C3A7',mark:'#EDE9CE'}};
function roadGeometry(track){return track.points.map(([x,y])=>[x+.5,y+.5]);}
function trimEnds(pts,d=7){let list=pts.map(p=>[...p]);function cut(a){let left=d;while(a.length>1){const p=a[0],q=a[1],len=Math.hypot(q[0]-p[0],q[1]-p[1]);if(len<=left){left-=len;a.shift();}else{a[0]=[p[0]+(q[0]-p[0])*left/len,p[1]+(q[1]-p[1])*left/len];break;}}return a;}list=cut(list);return cut(list.reverse()).reverse();}
function roads(ctx,world){
  // Remove only destroyed bridge-deck cells from the rendered pavement. All other
  // tracks keep the exact Pass 1R3 centerlines and asphalt treatment.
  const list=[];
  for(const t of world.tracks){
    if(t.type!=='bridge'||!t.ids.some(id=>world.damage[id]===2&&!world.cost[id])){list.push({t,pts:roadGeometry(t)});continue;}
    let run=[];const flush=()=>{if(run.length>1)list.push({t,pts:run.map(center)});run=[];};
    for(const id of t.ids){if(world.damage[id]===2&&!world.cost[id])flush();else run.push(id);}flush();
  }
  // 1) soft cast shadow under every road for depth
  ctx.save();
  ctx.translate(0,1.2);
  ctx.globalAlpha=.22;
  for(const {t,pts} of list){
    const w=t.type==='main'?13.2:t.type==='bridge'?12.8:t.type==='local'?5.6:t.type==='ridge'?9.7:11.0;
    smoothRoad(ctx,pts,'#08100C',w);
  }
  ctx.restore();
  // 2) dark edge / shoulder silhouette for all roads first, to prevent ugly overlaps at junctions
  for(const {t,pts} of list){
    const w=t.type==='main'?12.2:t.type==='bridge'?11.8:t.type==='local'?4.9:t.type==='ridge'?8.8:10.2;
    smoothRoad(ctx,pts,'#212724',w);
  }
  // 3) asphalt fill
  for(const {t,pts} of list){
    const w=t.type==='main'?9.6:t.type==='bridge'?9.4:t.type==='local'?3.8:t.type==='ridge'?6.8:8.0;
    const fill=t.type==='bridge'?'#7F827B':t.type==='local'?'#656C65':t.type==='ridge'?'#6F716A':'#767973';
    smoothRoad(ctx,pts,fill,w);
  }
  // 4) subtle inner highlight / worn driving surface
  for(const {t,pts} of list){
    const w=t.type==='main'?6.7:t.type==='bridge'?6.4:t.type==='local'?2.7:t.type==='ridge'?4.8:5.7;
    const fill=t.type==='local'?'#7E847A':t.type==='ridge'?'#8D8C82':t.type==='bridge'?'#97978C':'#8F9088';
    smoothRoad(ctx,pts,fill,w);
  }
  // 5) lane markings and shoulder accents
  for(const {t,pts} of list){
    if(t.type==='main'){
      smoothRoad(ctx,trimEnds(pts,7),'#CEC29A',1.1,[7.5,7]);
      smoothRoad(ctx,trimEnds(pts,7),'#B7BAAF',.55,[1,12]);
    }else if(t.type==='alt'){
      smoothRoad(ctx,trimEnds(pts,6),'#D7D6CB',0.85,[4.2,7.5]);
    }else if(t.type==='ridge'){
      smoothRoad(ctx,trimEnds(pts,5),'#BBB9AF',0.55,[2.5,8]);
    }else if(t.type==='bridge'){
      smoothRoad(ctx,trimEnds(pts,5),'#DDD6BE',0.9,[5,6]);
    }
  }
  // 6) bridge rails and deck bars only over water cells
  for(const {t} of list){
    if(t.type!=='bridge') continue;
    const ids=t.ids.filter(id=>world.terrain[id]===2&&!(world.damage[id]===2&&!world.cost[id]));
    if(t.ids.some(id=>world.damage[id]===2&&!world.cost[id]))continue;
    if(!ids.length) continue;
    const [a,b]=[center(ids[0]),center(ids[ids.length-1])];
    path(ctx,[[a[0],a[1]-3.2],[b[0],b[1]-3.2]],'#CCC6AE',.72);
    path(ctx,[[a[0],a[1]+3.2],[b[0],b[1]+3.2]],'#CCC6AE',.72);
    for(let i=3;i<ids.length-2;i+=7){
      const [x,y]=center(ids[i]);
      path(ctx,[[x,y-2.7],[x,y+2.7]],'#D7D1BA',.55);
    }
  }
  // 7) tiny asphalt speckle for realism, clipped to road cells only
  ctx.save();
  for(const id of world.roadIds){
    if(!world.cost[id]) continue;
    const x=id%SIZE,y=(id/SIZE)|0;
    const n=hash(x,y,91);
    if(n>.17) continue;
    ctx.fillStyle=n>.09?'#8F9189AA':'#66696288';
    ctx.fillRect(x+.15,y+.18,0.55,0.48);
  }
  ctx.restore();
  // Edited cells must remain visible, including roads added outside original tracks.
  const rendered=new Uint8Array(SIZE*SIZE);for(const t of world.tracks)for(const id of t.ids)rendered[id]=1;
  for(const id of world.roadIds){if(rendered[id])continue;const [x,y]=center(id);ctx.fillStyle=world.cost[id]?'#97978C':'#C76A56';ctx.fillRect(x-.5,y-.5,1,1);}
  // 8) Explicit hazard markers on top of the base roads.
  for(let i=0;i<world.roadIds.length;i++){
    const id=world.roadIds[i],x=id%SIZE,y=(id/SIZE)|0;
    if(world.damage[id]&&(world.cost[id]===0)){
      // The physical hazard layer below owns closures; avoid painting a phantom deck.
      if(world.damage[id]!==2)circle(ctx,x+.5,y+.5,2.5,'#FF755B55');
    }else if(world.cost[id]>3){
      circle(ctx,x+.5,y+.5,1.9,'#F2AC5B66');
    }
  }
}

// Group contiguous actual closure cells along each road, and anchor X to the midpoint cell.
export function closureSegments(world){const segments=[],covered=new Uint8Array(SIZE*SIZE);for(const t of world.tracks){let run=[];const flush=()=>{if(run.length){const ids=run;segments.push({ids,marker:ids[Math.floor(ids.length/2)],type:t.type});run=[];}};for(const id of t.ids){if(world.baseline[id]&&!world.cost[id]){if(!covered[id]){run.push(id);covered[id]=1;}else flush();}else flush();}flush();}for(const id of world.roadIds)if(world.baseline[id]&&!world.cost[id]&&!covered[id])segments.push({ids:[id],marker:id,type:'edited'});return segments;}
// All effect positions are derived from actual weighted or closed cells.
function affectedRuns(world,predicate){const runs=[];for(const t of world.tracks){let run=[];const flush=()=>{if(run.length)runs.push({ids:run,track:t});run=[];};for(const id of t.ids){if(predicate(id))run.push(id);else flush();}flush();}return runs;}
function hazardLabel(ctx,label,x,y,accent=C.red){ctx.save();ctx.font='800 5.8px Segoe UI,Arial';const w=ctx.measureText(label).width+12;const left=Math.max(3,Math.min(497-w,x-w/2));const top=Math.max(3,Math.min(486,y));rr(ctx,left,top,w,11,2,'#1C2520F2');rr(ctx,left,top,2,11,1,accent);ctx.fillStyle=C.chalk;ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillText(label,left+6,top+5.7);ctx.restore();}
function barricade(ctx,x,y,angle){ctx.save();ctx.translate(x,y);ctx.rotate(angle);rr(ctx,-1.8,-5.5,3.6,11,1,'#F1D4A6');for(let i=-4.5;i<5;i+=3)path(ctx,[[-1.3,i],[1.3,i+1.2]],'#B74432',1.8);ctx.restore();}
function closedIcon(ctx,x,y){circle(ctx,x,y,5.5,'#38221F','#F7A38B',.7);path(ctx,[[x-2.7,y-2.7],[x+2.7,y+2.7]],C.red,1.9);path(ctx,[[x+2.7,y-2.7],[x-2.7,y+2.7]],C.red,1.9);}
function rubble(ctx,x,y,seed){for(let k=0;k<9;k++){const a=hash(k,seed,3)*TAU,r=2+hash(k,seed,9)*4.3,xx=x+Math.cos(a)*r,yy=y+Math.sin(a)*r;poly(ctx,[[xx-1.3,yy+1.2],[xx-.6,yy-1.7],[xx+1.5,yy-.6],[xx+1.2,yy+1.4]],k%2?'#998875':'#73675B','#C5AC90',.3);}}
function drawDanger(ctx,world){
  const wet=affectedRuns(world,id=>world.cost[id]>3&&(world.damage[id]===3||world.damage[id]===4));
  // Waterlogged lanes remain visibly connected. Their cost is exactly the model's entry weight.
  for(const run of wet){const pts=run.ids.map(center);if(pts.length>1){
    path(ctx,pts,'#3DAE9D30',18);path(ctx,pts,'#46B3A688',8);path(ctx,pts,'#E7BE80',1.4,[3,3]);
    for(let i=5;i<pts.length-3;i+=13){const [x,y]=pts[i];path(ctx,[[x-2.2,y-1.2],[x+.3,y-1.7],[x+2.7,y-1.1]],'#C1EDE2A0',.55);}
  }else if(pts.length)circle(ctx,pts[0][0],pts[0][1],2,'#E7BE80');}
  if(world.impact&&world.id==='flood'){
    // One unobtrusive label per affected main crossing, anchored to the actual cells.
    const crossing=wet.find(r=>r.track.type==='bridge'&&r.ids.some(id=>world.cost[id]>=16));
    if(crossing){const [x,y]=center(crossing.ids[Math.floor(crossing.ids.length/2)]);hazardLabel(ctx,'FLOODED CROSSING · COST '+world.cost[crossing.ids[Math.floor(crossing.ids.length/2)]],x,y-18,C.orange);}
  }
  for(const segment of closureSegments(world)){
    const pts=segment.ids.map(center),[x,y]=center(segment.marker),code=world.damage[segment.marker];
    const a=pts[0],b=pts[pts.length-1],angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
    if(code===2&&segment.type==='bridge'){
      // Physical gap: the asphalt/rail passes omit these exact destroyed cells.
      // Jagged deck ends and floating fragments are decorative, never traversable.
      for(const [end,dir] of [[a,-1],[b,1]]){const ex=end[0]+dir*3,ey=end[1];poly(ctx,[[ex,ey-4.2],[ex-dir*3,ey-2],[ex,ey],[ex-dir*2,ey+2],[ex,ey+4.2],[ex+dir*4,ey+4.2],[ex+dir*4,ey-4.2]],'#65655D','#C7B49A',.6);barricade(ctx,ex+dir*5,ey,0);}
      for(let i=0;i<5;i++){const xx=x+(hash(i,segment.marker,5)-.5)*16,yy=y+5+hash(i,segment.marker,7)*8;poly(ctx,[[xx-1.5,yy],[xx+1,yy-1.1],[xx+2,yy+1.3],[xx-1,yy+2]],'#858579','#B6A78E',.3);}
      closedIcon(ctx,x,y);hazardLabel(ctx,world.id==='isolated'?'CROSSING CUT':'BRIDGE OUT',x,y+9);
    }else if(code===1){
      path(ctx,pts,'#332821',8);path(ctx,pts,'#D17854',2.5,[2,2]);
      ctx.save();ctx.translate(x,y);ctx.rotate(angle);path(ctx,[[-2,-10],[1,-5],[-1,-1],[2,3],[-2,9]],'#D49B71',2.5);path(ctx,[[-2,-10],[1,-5],[-1,-1],[2,3],[-2,9]],'#231A17',1.3);ctx.restore();
      rubble(ctx,x,y,segment.marker);barricade(ctx,a[0],a[1],angle);barricade(ctx,b[0],b[1],angle);closedIcon(ctx,x,y);hazardLabel(ctx,'QUAKE · ROAD CLOSED',x,y+12);
    }else if(code===3){
      path(ctx,pts,'#2D8A84',12);path(ctx,pts,'#8AD7C4',.8,[3,3]);barricade(ctx,a[0],a[1],angle);barricade(ctx,b[0],b[1],angle);closedIcon(ctx,x,y);hazardLabel(ctx,'FLOOD · IMPASSABLE',x,y+11);
    }else{
      if(pts.length>1){path(ctx,pts,'#332821',6);path(ctx,pts,'#B05242',2,[2,2]);}barricade(ctx,x,y,angle);closedIcon(ctx,x,y);
    }
  }
}
const nearestPlaceLabel={normal:['FIRE & RESCUE HQ','INCIDENT · CIVIC CENTRE'],earthquake:['FIRE & RESCUE HQ','INCIDENT · CIVIC CENTRE'],bridge:['FIRE & RESCUE HQ','INCIDENT · CIVIC CENTRE'],flood:['FIRE & RESCUE HQ','INCIDENT · CIVIC CENTRE'],isolated:['FIRE & RESCUE HQ','INCIDENT · CIVIC CENTRE']};
function marker(ctx,x,y,label,kind,w,h){
  const isStart=kind==='start',both=kind==='both',col=both?'#829F56':isStart?'#278F78':'#D66E59';
  if(x<0||y<0||x>w||y>h)return;
  const r=13;circle(ctx,x,y,r+7,col+'28');circle(ctx,x,y,r+3,'#15251DEA');circle(ctx,x,y,r,col,'#F4EFDA',2);
  ctx.save();ctx.font='800 '+(both?10:13)+'px Segoe UI,Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#FFFFFF';ctx.fillText(both?'S/G':isStart?'S':'G',x,y+.5);
  ctx.font='750 10px Segoe UI,Arial';const tw=ctx.measureText(label).width+16;
  const lx=Math.max(5,Math.min(w-tw-5,x-tw/2));let ly=isStart?y+21:y+21;if(ly+21>h-4)ly=y-40;ly=Math.max(4,ly);
  path(ctx,[[x,y+(ly>y?r+3:-r-3)],[x,ly>y?ly:ly+20]],'#D5DDC2',1);
  rr(ctx,lx,ly,tw,20,5,'#18251FF2');ctx.fillStyle='#E9ECD6';ctx.fillText(label,lx+tw/2,ly+10.5);ctx.restore();
}
export class AtlasRenderer{
  constructor(canvas,onMapClick){this.canvas=canvas;this.ctx=canvas.getContext('2d');this.onMapClick=onMapClick;this.world=null;this.result=null;this.prevResult=null;this.replayIndex=0;this.pathReveal=0;this.showSearch=true;this.showGrid=false;
    this.w=100;this.h=100;this.dpr=1;this.zoom=1;this.panX=0;this.panY=0;this.cache=null;this.cacheKey='';this.drag=null;this.hover=null;this.phase='ready';this.vehicle=null;this.showPrevious=true;this.showWeights=false;this.showRouteWeights=false;this.inspectedCell=null;this.weightCache=null;this.routeWeightCache=null;
    canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;canvas.setPointerCapture(e.pointerId);this.drag={x:e.clientX,y:e.clientY,px:this.panX,py:this.panY,moved:false};canvas.style.cursor='grabbing';});
    canvas.addEventListener('pointermove',e=>{if(this.drag){const dx=e.clientX-this.drag.x,dy=e.clientY-this.drag.y;if(Math.abs(dx)+Math.abs(dy)>3)this.drag.moved=true;
      if(this.drag.moved){this.panX=this.drag.px+dx;this.panY=this.drag.py+dy;this.cacheKey='';this.draw();}return;}
      this.hover=this.screenToWorld(e);});
    canvas.addEventListener('pointerup',e=>{const drag=this.drag;this.drag=null;canvas.style.cursor='crosshair';if(drag&&!drag.moved){const p=this.screenToWorld(e);this.onMapClick(p.x,p.y)}});
    canvas.addEventListener('pointercancel',()=>{this.drag=null});
    canvas.addEventListener('wheel',e=>{e.preventDefault();const p=this.screenPos(e);this.zoomAt(e.deltaY<0?1.17:1/1.17,p.x,p.y)},{passive:false});
    canvas.addEventListener('dblclick',e=>{e.preventDefault();const p=this.screenPos(e);this.zoomAt(1.45,p.x,p.y)});
    if(typeof ResizeObserver!=='undefined')this.observer=new ResizeObserver(()=>this.resize());this.observer?.observe(canvas.parentElement);
    this.resize();
  }
  resize(){const r=this.canvas.parentElement.getBoundingClientRect();if(!r.width||!r.height)return;this.w=r.width;this.h=r.height;this.dpr=Math.min(2,window.devicePixelRatio||1);this.canvas.width=Math.round(this.w*this.dpr);this.canvas.height=Math.round(this.h*this.dpr);this.cache=document.createElement('canvas');this.cache.width=this.canvas.width;this.cache.height=this.canvas.height;this.cacheKey='';this.draw();}
  fit(){this.zoom=1;this.panX=0;this.panY=0;this.cacheKey='';this.draw()}
  screenPos(e){const b=this.canvas.getBoundingClientRect();return {x:e.clientX-b.left,y:e.clientY-b.top}}
  screenToWorld(e){const p=this.screenPos(e);return {x:Math.max(0,Math.min(499,(p.x-this.panX)/this.w/this.zoom*500)),y:Math.max(0,Math.min(499,(p.y-this.panY)/this.h/this.zoom*500))}}
  zoomAt(factor,sx=this.w/2,sy=this.h/2){const old=this.zoom;this.zoom=Math.max(1,Math.min(4.8,this.zoom*factor));const ratio=this.zoom/old;this.panX=sx-(sx-this.panX)*ratio;this.panY=sy-(sy-this.panY)*ratio;this.cacheKey='';this.draw()}
  setWorld(world){this.weightCache=null;this.inspectedCell=null;this.vehicle=null;this.world=world;this.result=null;this.prevResult=null;this.replayIndex=0;this.pathReveal=0;this.fit()}
  setResult(result,prev=null){this.routeWeightCache=null;this.vehicle=null;this.result=result;this.prevResult=prev;this.replayIndex=0;this.pathReveal=0;this.draw()}
  setProgress(visitCount,routeCount=0){this.replayIndex=visitCount;this.pathReveal=routeCount;this.draw()}
  setVehicle(progress,time){this.vehicle={progress,time};this.draw();}
  setPhase(phase){this.phase=phase;this.draw()}
  getTransform(){return {sx:(this.w/500)*this.zoom,sy:(this.h/500)*this.zoom};}
  renderStatic(){if(!this.world)return;const key=`${this.world.id}/${this.world.revision}/${this.w}/${this.h}/${this.zoom.toFixed(4)}/${this.panX.toFixed(1)}/${this.panY.toFixed(1)}`;
    if(key===this.cacheKey)return;this.cacheKey=key;const ctx=this.cache.getContext('2d');ctx.setTransform(this.dpr,0,0,this.dpr,0,0);ctx.clearRect(0,0,this.w,this.h);ctx.fillStyle='#151B16';ctx.fillRect(0,0,this.w,this.h);
    ctx.save();const {sx,sy}=this.getTransform();ctx.translate(this.panX,this.panY);ctx.scale(sx,sy);backgroundScene(ctx,this.world);for(const l of LANDMARKS)drawFacility(ctx,l);bridgeLandmarks(ctx,this.world);roads(ctx,this.world);bridgeNames(ctx,this.world);drawDanger(ctx,this.world);ctx.restore();
  }
  getWeightRuns(){if(!this.weightCache||this.weightCache.world!==this.world||this.weightCache.revision!==this.world.revision){this.weightCache={world:this.world,revision:this.world.revision,runs:roadWeightRuns(this.world)};}return this.weightCache.runs;}
  getRouteWeightRuns(){if(!this.routeWeightCache||this.routeWeightCache.result!==this.result||this.routeWeightCache.revision!==this.world.revision){this.routeWeightCache={result:this.result,revision:this.world.revision,runs:routeWeightRuns(this.world,this.result.path)};}return this.routeWeightCache.runs;}
  drawWeightLines(ctx){for(const run of this.getWeightRuns()){if(!run.weight)continue;const pts=run.ids.map(center);if(pts.length>1)path(ctx,pts,weightColor(run.weight),1.9);else if(run.weight!==this.world.baseline[run.ids[0]])circle(ctx,pts[0][0],pts[0][1],1.7,weightColor(run.weight));}}
  drawWeightBadges(ctx,point){const candidates=[];const used=[];const runs=this.getWeightRuns();const avoid=[point(center(this.world.start)),point(center(this.world.goal))];
    for(const run of runs){if(run.weight<=3&&run.ids.length<10)continue;const mid=run.ids[Math.floor(run.ids.length/2)];const [x,y]=point(center(mid));if(x<24||x>this.w-24||y<112||y>this.h-45||avoid.some(([a,b])=>Math.hypot(x-a,y-b)<34))continue;candidates.push({x,y,weight:run.weight,length:run.ids.length});}
    // Prioritize closed, changed and longer sections; avoid labels colliding with each other.
    candidates.sort((a,b)=>((b.weight===0?100:b.weight>3?50:0)-(a.weight===0?100:a.weight>3?50:0))||b.length-a.length);
    const resultVisible=this.phase==='finished';let count=0;
    for(const q of candidates){if(count>=24||used.some(p=>Math.abs(p.x-q.x)<62&&Math.abs(p.y-q.y)<28))continue;if(resultVisible&&q.x>this.w-340&&q.y>this.h-520)continue;used.push(q);count++;const label=q.weight===0?'×':weightLabel(q.weight);ctx.save();ctx.font='800 11px Segoe UI,Arial';ctx.textAlign='center';ctx.textBaseline='middle';const w=Math.max(23,ctx.measureText(label).width+12);rr(ctx,q.x-w/2,q.y-10,w,20,5,'#16251DF5');ctx.strokeStyle=weightColor(q.weight);ctx.lineWidth=1;ctx.stroke();ctx.fillStyle=weightColor(q.weight);ctx.fillText(label,q.x,q.y+.5);ctx.restore();}
  }
  drawGrid(ctx){if(!this.showGrid)return;const every=this.zoom>3?1:this.zoom>2?5:25;ctx.lineWidth=.35;ctx.strokeStyle='#E6E9CC2A';ctx.beginPath();for(let x=0;x<=500;x+=every){ctx.moveTo(x,0);ctx.lineTo(x,500)}for(let y=0;y<=500;y+=every){ctx.moveTo(0,y);ctx.lineTo(500,y)}ctx.stroke();}
  draw(){if(!this.world||!this.w||!this.cache)return;this.renderStatic();const ctx=this.ctx;ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(this.cache,0,0);ctx.setTransform(this.dpr,0,0,this.dpr,0,0);ctx.save();const {sx,sy}=this.getTransform();ctx.translate(this.panX,this.panY);ctx.scale(sx,sy);
    this.drawGrid(ctx);
    if(this.showWeights)this.drawWeightLines(ctx);
    const r=this.result;if(r){const algColor=searchColor(r.algorithm);const visits=r.visitOrder||[];const lim=Math.min(this.replayIndex,visits.length);
      if(this.showPrevious&&this.prevResult?.status==='FOUND'&&this.world.impact){const pp=this.prevResult.path.map(center);path(ctx,pp,'#D6D2BB8E',1.45,[4,4]);}
      if(this.showSearch && lim>0){
        if(this.phase==='search'){
          const trailStart=Math.max(0,lim-90);const earlier=new Set(visits.slice(0,trailStart));
          for(let i=0;i<trailStart;i+=5){const v=visits[i],x=v%500,y=(v/500)|0;dot(ctx,x+.5,y+.5,1.1,algColor+'22');}
          for(let i=trailStart;i<lim;i++){const v=visits[i],x=v%500,y=(v/500)|0;const t=(i-trailStart)/Math.max(1,lim-trailStart);const repeat=earlier.has(v);dot(ctx,x+.5,y+.5,1.4+1.4*t,(repeat?'#FFB666':algColor)+(i>=lim-8?'DD':'88'));earlier.add(v);}
        }else if(this.phase==='route'){
          for(let i=0;i<lim;i+=7){const v=visits[i],x=v%500,y=(v/500)|0;dot(ctx,x+.5,y+.5,1.05,algColor+'26');}
        }else if(this.phase==='finished'){
          for(let i=0;i<lim;i+=10){const v=visits[i],x=v%500,y=(v/500)|0;dot(ctx,x+.5,y+.5,.85,algColor+'18');}
        }
      }
      if(r.status==='FOUND'&&this.pathReveal>1){const pts=[];const count=Math.min(r.path.length,this.pathReveal);for(let i=0;i<count;i++){const n=r.path[i];pts.push([(n%500)+.5,((n/500)|0)+.5]);}
        path(ctx,pts,'#14281C',5.0);path(ctx,pts,'#D2FF8A45',4.1);path(ctx,pts,C.route,2.65);
        if(this.showRouteWeights&&this.phase==='finished'){for(const run of this.getRouteWeightRuns())path(ctx,run.ids.map(center),weightColor(run.weight),2.8);}
        for(let i=42;i<count-2;i+=78){const p=pts[i],q=pts[Math.min(i+3,count-1)],angle=Math.atan2(q[1]-p[1],q[0]-p[0]);ctx.save();ctx.translate(p[0],p[1]);ctx.rotate(angle);poly(ctx,[[0,-3],[7,0],[0,3]],'#F8FFE9');ctx.restore();}
        const head=pts[count-1];circle(ctx,head[0],head[1],3.0,'#F8FFE9');circle(ctx,head[0],head[1],1.65,C.route);
      }
    }
    const s=center(this.world.start),g=center(this.world.goal),names=nearestPlaceLabel[this.world.id];
    ctx.restore(); // draw endpoint symbols in screen space, so they are circular even on a wide viewport
    const point=([x,y])=>[this.panX+x*sx,this.panY+y*sy];const [px,py]=point(s),[qx,qy]=point(g);
    if(this.showWeights)this.drawWeightBadges(ctx,point);
    if(this.inspectedCell!==null){const [ix,iy]=point(center(this.inspectedCell));circle(ctx,ix,iy,9,'#E5F4B421','#F1EAC4',2);circle(ctx,ix,iy,3,weightColor(this.world.cost[this.inspectedCell]));}
    if(this.hideEndpoints){}
    else if(this.world.start===this.world.goal)marker(ctx,px,py,'START = DESTINATION','both',this.w,this.h);
    else{marker(ctx,px,py,this.world.start===this.world.defaultStart?names[0]:'CUSTOM START','start',this.w,this.h);marker(ctx,qx,qy,this.world.goal===this.world.defaultGoal?names[1]:'CUSTOM GOAL','goal',this.w,this.h);}
    if(this.vehicle&&r?.status==='FOUND'&&r.path.length>1){
      const v=vehiclePosition(r.path,this.vehicle.progress);const [ax,ay]=point([v.x,v.y]);
      // Keep endpoint markers visible: stop the animated icon once it reaches G.
      if(!v.arrived){ctx.save();ctx.translate(ax,ay);ctx.rotate(Math.atan2(v.dy*sy,v.dx*sx));
        const blink=Math.floor(this.vehicle.time/360)%2;
        rr(ctx,-15,-7+2,30,15,4,'#0A130CCD');
        for(const x of [-9,9])for(const y of [-7,5])rr(ctx,x-2,y,4,3,1,'#15201B');
        rr(ctx,-15,-7,30,14,3,'#F2F1E3');rr(ctx,7,-5,6,10,1,'#456760');
        ctx.fillStyle='#C45447';ctx.fillRect(-14,3,19,2);ctx.fillRect(-9,-4,2.4,7);ctx.fillRect(-11.3,-1.7,7,2.4);
        // Alternating low-frequency red/blue lightbar, visual only.
        circle(ctx,3,-4,blink?7:3,blink?'#FF4D4D55':'#FF4D4D20');circle(ctx,3,4,blink?3:7,blink?'#4D9BFF20':'#4D9BFF55');
        rr(ctx,1,-5.4,4,3.1,1,blink?'#FF6255':'#A5413C');rr(ctx,1,2.3,4,3.1,1,blink?'#375D95':'#6CB9FF');
        ctx.restore();}
    }

  }
}
