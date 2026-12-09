"""BFS using a locally implemented FIFO queue.
BFS minimizes the number of moves; weighted path cost is assessed by integration.
"""
from array import array

class FIFOQueue:
    def __init__(self):
        self.buf=array('i',[0])*128
        self.head=0;self.tail=0;self.length=0
    def __bool__(self):return self.length>0
    def put(self,v):
        if self.length==len(self.buf):
            buf=array('i',[0])*(2*len(self.buf))
            for i in range(self.length):buf[i]=self.buf[(self.head+i)%len(self.buf)]
            self.buf=buf;self.head=0;self.tail=self.length
        self.buf[self.tail]=v
        self.tail=(self.tail+1)%len(self.buf)
        self.length+=1
    def get(self):
        if not self.length:raise IndexError('empty queue')
        v=self.buf[self.head]
        self.head=(self.head+1)%len(self.buf)
        self.length-=1
        return v

def search(cost,width,height,start,goal,collect_trace=True):
    """BFS using four grid neighbors: O(V+E) time, O(V) space."""
    n=width*height
    parent=array('i',[-1])*n
    seen=bytearray(n)
    q=FIFOQueue();q.put(start);seen[start]=1
    visits=[];expanded=edges=relax=0
    while q:
        u=q.get();expanded+=1
        if collect_trace:visits.append(u)
        if u==goal:break
        row,col=divmod(u,width)
        for v in (u-width if row>0 else -1,u+1 if col<width-1 else -1,u+width if row<height-1 else -1,u-1 if col>0 else -1):
            if v<0:continue
            edges+=1
            if cost[v]<=0 or seen[v]:continue
            seen[v]=1;parent[v]=u;relax+=1;q.put(v)
    return {'parent':parent,'expanded':expanded,'edges_checked':edges,'relaxations':relax,'visits':visits}


if __name__ == '__main__':
    # Independent developer sanity checks: no other project file required.
    n=9
    clean=array('H',[1])*(n*n)
    tests=[
        (clean,0,n*n-1,True),
        (clean,17,17,True),
    ]
    sealed=array('H',clean)
    for x in range(n):sealed[4*n+x]=0
    tests.append((sealed,0,n*n-1,False))
    for grid,start,goal,expected_found in tests:
        out=search(grid,n,n,start,goal,True)
        parent=out['parent'];seen=out['visits']
        current=goal;reached=(current==start)
        for _ in range(n*n):
            if reached or current<0:break
            current=parent[current]
            reached=(current==start)
        assert reached==expected_found,(start,goal,expected_found,reached)
        assert isinstance(out['expanded'],int) and out['expanded']>=1
        assert len(seen)>=1
    print('PASS: independent algorithm smoke tests (path, same point, unreachable)')
