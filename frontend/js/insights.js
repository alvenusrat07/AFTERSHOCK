/* UI-only analysis derived from the immutable v1 results. */
export function analyze(world,result){
 const counts=new Map(), seen=new Set(result.visitOrder||[]);
 let total=0,steps=0;const used=result.status==='FOUND'?result.path.slice(1):[];
 for(const id of used){const w=world.cost[id];counts.set(w,(counts.get(w)||0)+1);total+=w;steps++;}
 return {groups:[...counts].sort((a,b)=>a[0]-b[0]).map(([weight,count])=>({weight,count,subtotal:weight*count})),total,steps,unique:seen.size,repeated:(result.visitOrder||[]).length-seen.size,processed:result.expanded,edges:result.edgesChecked,relaxations:result.relaxations,verified:result.status==='FOUND'&&total===result.cost&&steps===result.steps};
}
export function graphSize(world){let vertices=0,edges=0;const {width,height,cost}=world;for(let i=0;i<cost.length;i++){if(!cost[i])continue;vertices++;if(i%width&&cost[i-1])edges++;if(i%width<width-1&&cost[i+1])edges++;if(i>=width&&cost[i-width])edges++;if(i<(height-1)*width&&cost[i+width])edges++;}return {vertices,edges};}
export function median(values){const a=[...values].sort((x,y)=>x-y);if(!a.length)throw Error('No timing samples');const n=a.length;return n%2?a[n>>1]:(a[n/2-1]+a[n/2])/2;}
// Progress is a fractional index along the original four-neighbour path. No corner cutting.
export function vehiclePosition(path,progress,width=500){if(!path.length)return null;const p=Math.max(0,Math.min(path.length-1,progress)),i=Math.floor(p),t=p-i,xy=id=>[id%width+.5,Math.floor(id/width)+.5],a=xy(path[i]),b=xy(path[Math.min(i+1,path.length-1)]),lo=xy(path[Math.max(0,i-3)]),hi=xy(path[Math.min(path.length-1,i+4)]);return {x:a[0]+(b[0]-a[0])*t,y:a[1]+(b[1]-a[1])*t,dx:hi[0]-lo[0],dy:hi[1]-lo[1],arrived:p>=path.length-1};}
