"""Manhattan A* with a handwritten priority queue.
The heuristic is admissible for nonnegative four-direction entry costs >= 1.
"""
from array import array

class AStarPriorityQueue:
    def __init__(self):
        self.nodes=[];self.priority=[];self.order=[];self.next_order=0
    def __bool__(self):return bool(self.nodes)
    def _swap(self,i,j):
        self.nodes[i],self.nodes[j]=self.nodes[j],self.nodes[i]
        self.priority[i],self.priority[j]=self.priority[j],self.priority[i]
        self.order[i],self.order[j]=self.order[j],self.order[i]
    def _lower(self,i,j):
        return self.priority[i]<self.priority[j] or (self.priority[i]==self.priority[j] and self.order[i]<self.order[j])
    def add(self,node,priority):
        self.nodes.append(node);self.priority.append(priority)
        self.order.append(self.next_order);self.next_order+=1
        pos=len(self.nodes)-1
        while pos:
            par=(pos-1)//2
            if not self._lower(pos,par):break
            self._swap(pos,par);pos=par
    def take(self):
        if not self.nodes:raise IndexError('empty A* priority queue')
        answer=(self.nodes[0],self.priority[0])
        if len(self.nodes)==1:
            self.nodes.pop();self.priority.pop();self.order.pop();return answer
        self.nodes[0]=self.nodes.pop();self.priority[0]=self.priority.pop();self.order[0]=self.order.pop()
        n=len(self.nodes);pos=0
        while True:
            left=pos*2+1;right=left+1;best=pos
            if left<n and self._lower(left,best):best=left
            if right<n and self._lower(right,best):best=right
            if best==pos:break
            self._swap(pos,best);pos=best
        return answer

def search(cost,width,height,start,goal,collect_trace=True):
    """A*: min-cost path; O((V+E)log V) worst-case with binary heap.
    Manhattan distance * 1 is consistent because all passable weights >= 1.
    Ties on f are broken by insertion order (older entry first), so runs are repeatable.
    """
    n=width*height
    parent=array('i',[-1])*n
    # Edge cases handled inside the module as well (integration also checks them first).
    # Same return keys and types as the frozen v1 contract.
    if not(0<=start<n and 0<=goal<n) or cost[start]<=0 or cost[goal]<=0:
        return {'parent':parent,'expanded':0,'edges_checked':0,'relaxations':0,'visits':[]}
    if start==goal:
        return {'parent':parent,'expanded':1,'edges_checked':0,'relaxations':0,'visits':[start] if collect_trace else []}
    gscore=array('q',[2**60])*n
    closed=bytearray(n)
    visited=[]
    heap=AStarPriorityQueue()
    gr,gc=divmod(goal,width)
    def h(v):
        r,c=divmod(v,width)
        return abs(r-gr)+abs(c-gc)
    gscore[start]=0;heap.add(start,h(start))
    expanded=edges=relax=0
    while heap:
        u,p=heap.take()
        if closed[u] or p!=gscore[u]+h(u):continue
        closed[u]=1;expanded+=1
        if collect_trace:visited.append(u)
        if u==goal:break
        row,col=divmod(u,width)
        for v in (u-width if row>0 else -1,u+1 if col<width-1 else -1,u+width if row<height-1 else -1,u-1 if col>0 else -1):
            if v<0:continue
            edges+=1
            if cost[v]<=0 or closed[v]:continue
            alt=gscore[u]+cost[v]
            if alt<gscore[v]:
                gscore[v]=alt;parent[v]=u;relax+=1;heap.add(v,alt+h(v))
    return {'parent':parent,'expanded':expanded,'edges_checked':edges,'relaxations':relax,'visits':visited}


if __name__ == '__main__':
    # Standalone checks: no other algorithm module or shared integration import.
    class SmallRandom:
        """Tiny repeatable random-number generator (the project allows only math/array/time imports)."""
        def __init__(self,seed):self.state=seed&0xFFFFFFFF
        def _next(self):
            self.state=(1103515245*self.state+12345)&0x7FFFFFFF
            return self.state
        def randint(self,a,b):return a+self._next()%(b-a+1)
        def randrange(self,n):return self._next()%n
        def random(self):return self._next()/0x80000000

    def route(out,start,goal,width):
        """Rebuild the path from parent[]; [] if goal was not reached."""
        if start==goal:return [start] if out['expanded'] else []
        parent=out['parent'];path=[goal];at=goal
        for _ in range(len(parent)):
            if at==start:return path[::-1]
            at=parent[at]
            if at<0:return []
            path.append(at)
        return []

    def path_cost(path,cost,width):
        total=0
        for a,b in zip(path,path[1:]):
            ar,ac=divmod(a,width);br,bc=divmod(b,width)
            assert abs(ar-br)+abs(ac-bc)==1 and cost[b]>0,'invalid move in path'
            total+=cost[b]
        return total

    def reference_cost(cost,width,height,start,goal):
        """Slow, simple check: relax every edge until nothing changes (written here, not imported)."""
        INF=10**18;n=width*height;best=[INF]*n;best[start]=0;changed=True
        while changed:
            changed=False
            for u in range(n):
                if best[u]==INF or cost[u]<=0:continue
                r,c=divmod(u,width)
                for v in (u-width if r>0 else -1,u+1 if c<width-1 else -1,u+width if r<height-1 else -1,u-1 if c>0 else -1):
                    if v>=0 and cost[v]>0 and best[u]+cost[v]<best[v]:best[v]=best[u]+cost[v];changed=True
        return None if best[goal]==INF else best[goal]

    passed=[]
    def check(name,ok):
        assert ok,name
        passed.append(name)

    # 1. Teaching grid from the slides (4 x 7): top row cells (0,2)-(0,5) cost 12, the rest cost 1.
    W,H=7,4;g=array('H',[1])*(W*H)
    for c in range(2,6):g[c]=12
    out=search(g,W,H,1,6,True);p=route(out,1,6,W)
    check('teaching grid: 7 moves, cost 7 (goes around the 12s)',len(p)-1==7 and path_cost(p,g,W)==7)
    check('teaching grid: 9 expanded, 19 relaxations, 28 edges checked (slide numbers)',
          (out['expanded'],out['relaxations'],out['edges_checked'])==(9,19,28))
    check('teaching grid: visit order recorded and matches expanded',len(out['visits'])==out['expanded'])

    # 2. Open 9 x 9 grid, corner to corner: cost 16, h(start) is exact here.
    n=9;clean=array('H',[1])*(n*n)
    out=search(clean,n,n,0,n*n-1,True);p=route(out,0,n*n-1,n)
    check('open grid: cost = Manhattan distance = 16',path_cost(p,clean,n)==16)

    # 3. start == goal
    out=search(clean,n,n,17,17,True)
    check('start == goal: zero moves, one visit',route(out,17,17,n)==[17] and out['visits']==[17] and out['expanded']==1)

    # 4. Unreachable: a full wall across the grid.
    sealed=array('H',clean)
    for x in range(n):sealed[4*n+x]=0
    out=search(sealed,n,n,0,n*n-1,True)
    check('unreachable: no path, only the reachable side is searched',route(out,0,n*n-1,n)==[] and out['expanded']==4*n)

    # 5. Blocked goal and blocked start return at once (nothing to search).
    bg=array('H',clean);bg[n*n-1]=0
    out=search(bg,n,n,0,n*n-1,True)
    check('blocked goal: no path, zero work',route(out,0,n*n-1,n)==[] and out['expanded']==0 and out['visits']==[])
    bs=array('H',clean);bs[0]=0
    out=search(bs,n,n,0,n*n-1,True)
    check('blocked start: no path, zero work',route(out,0,n*n-1,n)==[] and out['expanded']==0)

    # 6. Out-of-range start/goal is rejected without crashing.
    out=search(clean,n,n,-1,n*n,True)
    check('out-of-range start/goal: no path',out['expanded']==0 and out['visits']==[])

    # 7. Thin corridor (2 x 12) with a costly cell: the only detour is the other row.
    cw,ch=12,2;cor=array('H',[1])*(cw*ch);cor[6]=50
    out=search(cor,cw,ch,0,cw-1,True);p=route(out,0,cw-1,cw)
    check('corridor: detours around the 50-cost cell, cost 13',path_cost(p,cor,cw)==13)

    # 8. Trace off: same route, empty visit list.
    a=search(g,W,H,1,6,True);b=search(g,W,H,1,6,False)
    check('trace off: same parent[], empty visits',list(a['parent'])==list(b['parent']) and b['visits']==[])

    # 9. Deterministic ties: two runs give the identical visit order.
    check('ties are deterministic (older heap entry first)',search(clean,n,n,0,80,True)['visits']==search(clean,n,n,0,80,True)['visits'])

    # 10. The input cost array is never changed.
    before=list(g);search(g,W,H,1,6,True)
    check('input cost array is not mutated',list(g)==before)

    # 11. Heuristic is consistent on every edge: h(u) <= cost(v) + h(v), so it never overestimates.
    rng=SmallRandom(42);ok=True
    for _ in range(50):
        w,hh=rng.randint(2,12),rng.randint(2,12);goal=rng.randrange(w*hh);gr,gc=divmod(goal,w)
        cc=[rng.randint(1,9) for _ in range(w*hh)]
        for u in range(w*hh):
            r,c=divmod(u,w)
            for v in (u-w if r>0 else -1,u+1 if c<w-1 else -1,u+w if r<hh-1 else -1,u-1 if c>0 else -1):
                if v>=0:
                    vr,vc=divmod(v,w)
                    if abs(r-gr)+abs(c-gc)>cc[v]+abs(vr-gr)+abs(vc-gc):ok=False
    check('Manhattan heuristic is consistent on 50 random weighted grids',ok)

    # 12. Random weighted grids with walls: A* cost always equals the slow reference cost.
    rng=SmallRandom(20261208);agree=0
    for _ in range(300):
        w,hh=rng.randint(2,10),rng.randint(2,10);m=w*hh
        cc=array('H',[rng.randint(1,9) if rng.random()>.2 else 0 for _ in range(m)])
        s,t=rng.randrange(m),rng.randrange(m)
        out=search(cc,w,hh,s,t,True);p=route(out,s,t,w)
        got=path_cost(p,cc,w) if p else None
        if cc[s]==0 or cc[t]==0:want=None
        elif s==t:want=0
        else:want=reference_cost(cc,w,hh,s,t)
        assert got==want,(w,hh,s,t,got,want)
        agree+=1
    check(f'random weighted grids with walls: optimal cost on all {agree}',agree==300)

    for name in passed:print('PASS:',name)
    print(f'ALL {len(passed)} A* SELF-TESTS PASSED')
