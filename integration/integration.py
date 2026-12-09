"""Shared integration — AFTERSHOCK interface and local HTTP server.

Four algorithms are independent plug-ins.
The browser application calls POST /api/solve; this module only validates,
dispatches, reconstructs and checks paths. It never implements a search.

Contract v1.0: each algorithm must expose
search(cost,width,height,start,goal,collect_trace=True) ->
 {parent,expanded,edges_checked,relaxations,visits}

Dependency: Python >=3.10, standard library only.
"""
from __future__ import annotations
from array import array
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import unquote, urlsplit
import importlib.util
import json
import os
import sys
import threading
import time
import webbrowser

ROOT = Path(__file__).resolve().parents[1]
FRONTEND = ROOT / 'frontend'
PORT = int(os.environ.get('AFTERSHOCK_PORT','8771'))
BIND = '127.0.0.1'
VERSION = '1.0'
MAX_BYTES = 2_000_000
MAX_DIMENSION = 500
SOURCES = {
    'dijkstra': ROOT / 'algorithms/dijkstra' / 'dijkstra.py',
    'bellman_ford': ROOT / 'algorithms/bellman_ford' / 'bellman_ford.py',
    'bfs': ROOT / 'algorithms/bfs' / 'bfs.py',
    'astar': ROOT / 'algorithms/astar' / 'astar.py',
}
THEORY = {
    'bfs':('O(V + E)','O(V)'),
    'dijkstra':('O((V + E) log V)','O(V + E)'),
    'bellman_ford':('O(VE)','O(V)'),
    'astar':('O((V + E) log V)','O(V + E)'),
}
PLUGINS = {}


def load_plugins():
    """Load independent routing modules by file path."""
    for identifier, filepath in SOURCES.items():
        if not filepath.is_file():
            raise FileNotFoundError(f'Missing module: {filepath}')
        spec=importlib.util.spec_from_file_location('aftershock_team_'+identifier,filepath)
        if spec is None or spec.loader is None:
            raise RuntimeError(f'Cannot load {identifier}')
        module=importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        if not callable(getattr(module,'search',None)):
            raise RuntimeError(f'Module {identifier} does not implement search(...)')
        PLUGINS[identifier]=module


def solve(payload):
    """Frozen algorithm I/O v1; reconstruct and verify a real four-neighbor route."""
    if not isinstance(payload,dict) or payload.get('contract')!='aftershock-grid-v1':
        raise ValueError('Unsupported contract; expected aftershock-grid-v1')
    width=payload.get('width');height=payload.get('height')
    if type(width) is not int or type(height) is not int or not(2<=width<=MAX_DIMENSION and 2<=height<=MAX_DIMENSION):
        raise ValueError('Grid dimensions must be integers between 2 and 500')
    n=width*height
    start=payload.get('start');goal=payload.get('goal')
    if type(start) is not int or type(goal) is not int or not (0<=start<n and 0<=goal<n):
        raise ValueError('Invalid start or goal')
    algorithm=payload.get('algorithm')
    if algorithm not in PLUGINS:
        raise ValueError('Unknown algorithm')
    entries=payload.get('roads')
    if not isinstance(entries,list) or len(entries)>n:
        raise ValueError('Invalid road array')
    cost=array('H',[0])*n
    for item in entries:
        if not isinstance(item,list) or len(item)!=2:
            raise ValueError('Each road must be [index, positive weight]')
        idx,value=item
        if type(idx) is not int or type(value) is not int or not(0<=idx<n) or not(1<=value<=999):
            raise ValueError('Invalid road index or weight')
        if cost[idx]:
            raise ValueError('Duplicate road index')
        cost[idx]=value
    trace=payload.get('trace',True) is not False
    t_complexity,s_complexity=THEORY[algorithm]
    if not cost[start] or not cost[goal]:
        return {'status':'INVALID','algorithm':algorithm,'path':[],'steps':0,'cost':None,'expanded':0,
            'relaxations':0,'edgesChecked':0,'runtimeMs':0.0,'visitOrder':[],
            'timeComplexity':t_complexity,'spaceComplexity':s_complexity,
            'reason':'Start or destination is on a blocked cell.'}
    if start==goal:
        return {'status':'FOUND','algorithm':algorithm,'path':[start],'steps':0,'cost':0,'expanded':1,
            'relaxations':0,'edgesChecked':0,'runtimeMs':0.0,'visitOrder':[start] if trace else [],
            'timeComplexity':t_complexity,'spaceComplexity':s_complexity}
    start_ns=time.perf_counter_ns()
    raw=PLUGINS[algorithm].search(cost,width,height,start,goal,trace)
    elapsed_ms=(time.perf_counter_ns()-start_ns)/1_000_000
    if not isinstance(raw,dict):raise RuntimeError('Member module must return a dictionary')
    parent=raw['parent']
    if len(parent)!=n:raise RuntimeError('Member returned incorrect parent-array length')
    route=[];at=goal
    for _ in range(n+1):
        if at<0:break
        route.append(at)
        if at==start:break
        at=parent[at]
    if route and route[-1]==start:
        route.reverse()
        path_cost=0
        for i in range(1,len(route)):
            before=route[i-1];after=route[i]
            ar,ac=divmod(before,width);br,bc=divmod(after,width)
            if abs(ar-br)+abs(ac-bc)!=1 or cost[after]<=0:
                raise RuntimeError('Member returned an invalid path')
            path_cost+=cost[after]
        status='FOUND'
    else:
        route=[];path_cost=None;status='UNREACHABLE'
    visited=raw['visits'] if trace else []
    if len(visited)>1_000_000:
        raise RuntimeError('Unreasonably large trace')
    for v in visited:
        if type(v) is not int or v<0 or v>=n or not cost[v]:
            raise RuntimeError('Member returned an invalid visited node')
    def get_counter(key):
        result=raw[key]
        if type(result) is not int or result<0:raise RuntimeError('Invalid metric: '+key)
        return result
    return {'status':status,'algorithm':algorithm,'path':route,'steps':max(0,len(route)-1),
        'cost':path_cost,'expanded':get_counter('expanded'),
        'relaxations':get_counter('relaxations'),'edgesChecked':get_counter('edges_checked'),
        'runtimeMs':elapsed_ms,'visitOrder':visited,'timeComplexity':t_complexity,'spaceComplexity':s_complexity}


class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=str(FRONTEND),**kwargs)

    def json_response(self,status,obj):
        body=json.dumps(obj,separators=(',',':'),ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type','application/json; charset=utf-8')
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Length',str(len(body)))
        self.end_headers();self.wfile.write(body)

    def do_GET(self):
        route=urlsplit(self.path).path
        if route=='/api/health':
            return self.json_response(200,{'ok':True,'contract':'aftershock-grid-v1','algorithms':list(PLUGINS),'version':VERSION})
        if route=='/integration/api_client.js':
            raw=(ROOT/'integration'/'api_client.js').read_bytes()
            self.send_response(200)
            self.send_header('Content-Type','application/javascript; charset=utf-8')
            self.send_header('Content-Length',str(len(raw)))
            self.send_header('Cache-Control','no-store')
            self.end_headers();self.wfile.write(raw);return
        return super().do_GET()

    def do_POST(self):
        if urlsplit(self.path).path!='/api/solve':return self.json_response(404,{'error':'Unknown endpoint'})
        try:
            length=int(self.headers.get('Content-Length','0'))
            if not(0<length<=MAX_BYTES):raise ValueError('Request exceeds 2 MB limit')
            payload=json.loads(self.rfile.read(length).decode('utf-8'))
            return self.json_response(200,solve(payload))
        except (ValueError,KeyError,TypeError) as exc:
            return self.json_response(400,{'error':str(exc)})
        except Exception as exc:
            print('Algorithm execution error:',repr(exc),file=sys.stderr)
            return self.json_response(500,{'error':str(exc)})

    def log_message(self,format,*args):
        if '/api/' in str(args):print('[AFTERSHOCK]',format%args)


def main():
    load_plugins()
    url=f'http://{BIND}:{PORT}/'
    print('AFTERSHOCK SIX MODULES | FROZEN CONTRACT v1.0')
    print('Frontend:',url)
    print('Press Ctrl+C to stop. Python 3.10+ required; no pip needed.')
    server=ThreadingHTTPServer((BIND,PORT),Handler)
    threading.Timer(1.1,lambda:webbrowser.open(url)).start()
    try:server.serve_forever()
    except KeyboardInterrupt:pass
    finally:server.server_close()


if __name__=='__main__':main()
