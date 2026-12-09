"""independent Dijkstra with handwritten binary min-heap.
Frozen integration calls search(cost,width,height,start,goal,collect_trace).
"""
from array import array

class BinaryMinHeap:
    def __init__(self):
        self.nodes=[]
        self.keys=[]
        self.serial=[]
        self.counter=0

    def __bool__(self):
        return len(self.nodes)>0

    def push(self,node,key):
        self.nodes.append(node)
        self.keys.append(key)
        self.serial.append(self.counter)
        self.counter+=1
        i=len(self.nodes)-1
        while i:
            p=(i-1)//2
            if self.keys[p]<self.keys[i] or (self.keys[p]==self.keys[i] and self.serial[p]<=self.serial[i]):
                break
            self._swap(p,i)
            i=p

    def _swap(self,a,b):
        self.nodes[a],self.nodes[b]=self.nodes[b],self.nodes[a]
        self.keys[a],self.keys[b]=self.keys[b],self.keys[a]
        self.serial[a],self.serial[b]=self.serial[b],self.serial[a]

    def pop(self):
        if not self.nodes:
            raise IndexError('empty heap')
        node=self.nodes[0]
        key=self.keys[0]
        tail=len(self.nodes)-1
        if tail==0:
            self.nodes.pop();self.keys.pop();self.serial.pop()
            return node,key
        self.nodes[0]=self.nodes.pop()
        self.keys[0]=self.keys.pop()
        self.serial[0]=self.serial.pop()
        i=0;n=len(self.nodes)
        while True:
            a=i*2+1;b=a+1;best=i
            if a<n and (self.keys[a]<self.keys[best] or (self.keys[a]==self.keys[best] and self.serial[a]<self.serial[best])):
                best=a
            if b<n and (self.keys[b]<self.keys[best] or (self.keys[b]==self.keys[best] and self.serial[b]<self.serial[best])):
                best=b
            if best==i:break
            self._swap(i,best);i=best
        return node,key

def search(cost,width,height,start,goal,collect_trace=True):
    """Dijkstra minimizes sum of positive *destination-cell* weights.
    Return parent array, counters and actual expansion order. No external dependencies.
    Complexity: O((V+E)log V) time, O(V+E) auxiliary space.
    """
    n=width*height
    parent=array('i',[-1])*n
    dist=array('q',[2**60])*n
    closed=bytearray(n)
    visited=[]
    heap=BinaryMinHeap()
    dist[start]=0
    heap.push(start,0)
    expanded=edges=relax=0
    while heap:
        u,k=heap.pop()
        if closed[u] or k!=dist[u]:continue
        closed[u]=1
        expanded+=1
        if collect_trace:visited.append(u)
        if u==goal:break
        row,col=divmod(u,width)
        for v in (u-width if row>0 else -1,u+1 if col<width-1 else -1,u+width if row<height-1 else -1,u-1 if col>0 else -1):
            if v<0:continue
            edges+=1
            if cost[v]<=0 or closed[v]:continue
            alt=dist[u]+cost[v]
            if alt<dist[v]:
                dist[v]=alt
                parent[v]=u
                relax+=1
                heap.push(v,alt)
    return {'parent':parent,'expanded':expanded,'edges_checked':edges,'relaxations':relax,'visits':visited}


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
