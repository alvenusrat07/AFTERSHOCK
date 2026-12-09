/* FROZEN browser adapter v1.0. UI team: call runAlgorithm(), never edit this file.
   Execution happens in independent Python algorithm modules through integration.py.
   XMLHttpRequest is synchronous only to preserve existing V8 demo event contract.
   Timed metric is the Python core ONLY, not network/UI/replay. */
export const BIG_O={
 bfs:{time:'O(V + E)',space:'O(V)',name:'BFS'},
 dijkstra:{time:'O((V + E) log V)',space:'O(V + E)',name:'Dijkstra'},
 bellman_ford:{time:'O(VE)',space:'O(V)',name:'Bellman–Ford (queue-optimized)'},
 astar:{time:'O((V + E) log V)',space:'O(V + E)',name:'A* Search'}
};

export function runAlgorithm(world,algorithm='dijkstra',start=world.start,goal=world.goal,collectTrace=true){
 if(!BIG_O[algorithm])throw Error('Invalid algorithm');
 const data=world.cost;
 if(!data||data.length!==world.width*world.height)throw Error('Grid mismatch');
 const roads=[];
 for(let i=0;i<data.length;i++){
   const cost=Number(data[i]);
   if(cost>0)roads.push([i,cost]);
 }
 const req={contract:'aftershock-grid-v1',width:world.width,height:world.height,start,goal,
    algorithm,trace:!!collectTrace,roads};
 const xhr=new XMLHttpRequest();
 xhr.open('POST','/api/solve',false);
 xhr.setRequestHeader('Content-Type','application/json');
 try{xhr.send(JSON.stringify(req));}catch(e){throw Error('Backend unavailable. Start app with run_windows.bat. '+e.message)}
 let payload;
 try{payload=JSON.parse(xhr.responseText)}catch(_){throw Error('Invalid local backend response')}
 if(xhr.status!==200)throw Error(payload.error||'Backend HTTP '+xhr.status);
 return payload;
}

export function validatePath(world,result,start=world.start,goal=world.goal){
 if(result.status!=='FOUND')return result.path.length===0;
 const p=result.path;
 if(!p.length||p[0]!==start||p[p.length-1]!==goal||p.length-1!==result.steps)return false;
 let total=0;
 for(let i=1;i<p.length;i++){
   const a=p[i-1],b=p[i],ar=Math.floor(a/world.width),br=Math.floor(b/world.width);
   const ac=a%world.width,bc=b%world.width;
   if(Math.abs(ar-br)+Math.abs(ac-bc)!==1||!world.cost[b])return false;
   total+=world.cost[b];
 }
 return total===result.cost;
}
