/* D* Lite: incremental backward search on a directed four-neighbour grid.
   Edge u->v costs cost[v]; zero denotes a blocked vertex. Positive costs >= 1.
   Existing search modules are intentionally independent of this extension. */
const INF=Infinity;
const less=(a,b)=>a[0]<b[0]||(a[0]===b[0]&&a[1]<b[1]);
class Queue {
  constructor(){this.heap=[];this.active=new Map();this.seq=0;}
  before(a,b){return less(a.key,b.key)||(!less(b.key,a.key)&&a.seq<b.seq);}
  put(id,key){const v={id,key,seq:this.seq++};this.active.set(id,v);const h=this.heap;h.push(v);let i=h.length-1;while(i){const p=(i-1)>>1;if(!this.before(h[i],h[p]))break;[h[i],h[p]]=[h[p],h[i]];i=p;}}
  remove(id){this.active.delete(id);}
  rawPop(){const h=this.heap,a=h[0],v=h.pop();if(h.length){h[0]=v;let i=0;while(true){let j=i*2+1;if(j>=h.length)break;if(j+1<h.length&&this.before(h[j+1],h[j]))j++;if(!this.before(h[j],h[i]))break;[h[i],h[j]]=[h[j],h[i]];i=j;}}return a;}
  peek(){while(this.heap.length&&this.active.get(this.heap[0].id)!==this.heap[0])this.rawPop();return this.heap[0]||null;}
  pop(){const a=this.peek();if(a){this.rawPop();this.active.delete(a.id);}return a;}
}
export class DStarLite {
  constructor(cost,width,height,start,goal){
    if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height!==cost.length)throw Error('Invalid grid');
    this.n=cost.length;this.width=width;this.height=height;this.checkId(start);this.checkId(goal);
    if(!cost[start]||!cost[goal])throw Error('Endpoints must be passable');
    for(const v of cost)if(!Number.isInteger(v)||v<0||v>999)throw Error('Invalid entry weight');
    this.cost=Uint16Array.from(cost);this.start=start;this.last=start;this.goal=goal;this.km=0;
    this.g=new Float64Array(this.n);this.rhs=new Float64Array(this.n);this.g.fill(INF);this.rhs.fill(INF);this.rhs[goal]=0;
    this.queue=new Queue();this.queue.put(goal,this.key(goal));this.revisions=0;
  }
  checkId(id){if(!Number.isInteger(id)||id<0||id>=this.n)throw Error('Cell outside grid');}
  h(a,b){return Math.abs(a%this.width-b%this.width)+Math.abs(Math.floor(a/this.width)-Math.floor(b/this.width));}
  neighbors(u){const w=this.width,x=u%w,a=[];if(u>=w)a.push(u-w);if(x+1<w)a.push(u+1);if(u+w<this.n)a.push(u+w);if(x)a.push(u-1);return a;}
  key(u){const m=Math.min(this.g[u],this.rhs[u]);return [m+this.h(this.start,u)+this.km,m];}
  update(u,stats){if(stats)stats.vertexUpdates++;if(u!==this.goal){let best=INF;if(this.cost[u])for(const v of this.neighbors(u)){if(stats)stats.edgeChecks++;if(this.cost[v])best=Math.min(best,this.cost[v]+this.g[v]);}this.rhs[u]=best;}
    this.queue.remove(u);if(this.g[u]!==this.rhs[u])this.queue.put(u,this.key(u));}
  moveStart(id){this.checkId(id);if(!this.cost[id])throw Error('Cannot move start onto blocked road');this.km+=this.h(this.last,id);this.last=id;this.start=id;}
  compute(changes=[]){
    const begin=performance.now(),stats={processed:0,vertexUpdates:0,edgeChecks:0,keyReinsertions:0,visits:[],changed:0,reused:this.revisions>0};
    const pending=new Map();for(const [id,value] of changes){this.checkId(id);if(!Number.isInteger(value)||value<0||value>999)throw Error('Invalid entry weight');if((id===this.start||id===this.goal)&&!value)throw Error('Cannot block current position or destination');pending.set(id,value);}
    const affected=new Set();for(const [id,value] of pending){if(this.cost[id]===value)continue;this.cost[id]=value;stats.changed++;affected.add(id);for(const p of this.neighbors(id))affected.add(p);}
    // Update both incident directions: a changed vertex affects entering and leaving edges.
    for(const u of affected)this.update(u,stats);
    while(true){const top=this.queue.peek(),k=this.key(this.start);if(!(top&&less(top.key,k))&&this.rhs[this.start]===this.g[this.start])break;
      if(!top)throw Error('Inconsistent search queue');const {id:u,key:old}=this.queue.pop(),fresh=this.key(u);stats.processed++;stats.visits.push(u);
      if(less(old,fresh)){this.queue.put(u,fresh);stats.keyReinsertions++;}
      else if(this.g[u]>this.rhs[u]){this.g[u]=this.rhs[u];for(const p of this.neighbors(u))this.update(p,stats);}
      else{this.g[u]=INF;this.update(u,stats);for(const p of this.neighbors(u))this.update(p,stats);}
    }
    const path=this.path(),cost=path.length?path.slice(1).reduce((s,id)=>s+this.cost[id],0):null;
    stats.runtimeMs=performance.now()-begin;stats.unique=new Set(stats.visits).size;stats.queueSize=this.queue.active.size;this.revisions++;
    return {status:path.length?'FOUND':'UNREACHABLE',path,cost,steps:Math.max(0,path.length-1),visitOrder:stats.visits,algorithm:'dstar_lite',...stats};
  }
  path(){if(!Number.isFinite(this.g[this.start]))return [];let u=this.start;const path=[u],seen=new Set(path);while(u!==this.goal){let best=INF,next=-1;for(const v of this.neighbors(u)){if(!this.cost[v])continue;const score=this.cost[v]+this.g[v];if(score<best){best=score;next=v;}}
      if(next<0||seen.has(next)||best!==this.g[u])throw Error('Invalid D* Lite route reconstruction');path.push(next);seen.add(next);u=next;}
    return path;}
}
export function validateRoute(cost,width,path,start,goal,reportedCost){if(!path.length||path[0]!==start||path.at(-1)!==goal||!cost[start])return false;let sum=0;for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i];if(!cost[b]||Math.abs(a%width-b%width)+Math.abs(Math.floor(a/width)-Math.floor(b/width))!==1)return false;sum+=cost[b];}return sum===reportedCost;}
