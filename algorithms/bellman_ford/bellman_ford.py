"""independent queue-scheduled Bellman–Ford (label-correcting).
Positive-weight four-neighbor grid; worst-case complexity remains O(VE).
"""
from array import array

class WorkQueue:
    """Handwritten amortized O(1) FIFO ring queue."""
    def __init__(self):
        self.buf=array('i',[0])*128
        self.head=0;self.tail=0;self.count=0
    def __bool__(self):return self.count>0
    def push(self,x):
        if self.count==len(self.buf):
            new=array('i',[0])*(len(self.buf)*2)
            for i in range(self.count):new[i]=self.buf[(self.head+i)%len(self.buf)]
            self.buf=new;self.head=0;self.tail=self.count
        self.buf[self.tail]=x
        self.tail=(self.tail+1)%len(self.buf)
        self.count+=1
    def pop(self):
        if not self.count:raise IndexError('empty queue')
        value=self.buf[self.head]
        self.head=(self.head+1)%len(self.buf)
        self.count-=1
        return value

def search(cost,width,height,start,goal,collect_trace=True):
    """Queue-optimized Bellman–Ford: repeated relaxations until no improvements.
    Unlike Dijkstra, a vertex can be processed on multiple passes.
    'expanded' counts ALL processing events (including repeat visits).
    Complexity: O(VE) worst-case time, O(V) auxiliary space.
    """
    n=width*height
    parent=array('i',[-1])*n
    dist=array('q',[2**60])*n
    in_queue=bytearray(n)
    visits=[]
    queue=WorkQueue()
    queue.push(start);in_queue[start]=1;dist[start]=0
    expanded=edges=relax=0
    # Positive weights only; there are no negative cycles.
    while queue:
        u=queue.pop();in_queue[u]=0;expanded+=1
        if collect_trace:visits.append(u)
        row,col=divmod(u,width)
        for v in (u-width if row>0 else -1,u+1 if col<width-1 else -1,u+width if row<height-1 else -1,u-1 if col>0 else -1):
            if v<0:continue
            edges+=1
            if cost[v]<=0:continue
            alt=dist[u]+cost[v]
            if alt<dist[v]:
                dist[v]=alt;parent[v]=u;relax+=1
                if not in_queue[v]:queue.push(v);in_queue[v]=1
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
