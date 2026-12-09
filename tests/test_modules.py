"""Standard-library integration tests for AFTERSHOCK project."""
from pathlib import Path
from threading import Thread
from http.server import ThreadingHTTPServer
from urllib.request import urlopen, Request
import importlib.util
import json
import random
import sys
import unittest
import ast
import subprocess

ROOT=Path(__file__).resolve().parents[1]
FROZEN=ROOT/'integration'/'integration.py'
spec=importlib.util.spec_from_file_location('frozen_integration',FROZEN)
integration=importlib.util.module_from_spec(spec)
spec.loader.exec_module(integration)
integration.load_plugins()


def payload(width=8,height=8,start=0,goal=None,blocked=(),weighted=None,alg='dijkstra',trace=True):
    if goal is None:goal=width*height-1
    blocked=set(blocked)
    weighted=weighted or {}
    roads=[[i,weighted.get(i,1)] for i in range(width*height) if i not in blocked]
    return dict(contract='aftershock-grid-v1',width=width,height=height,start=start,
                goal=goal,roads=roads,algorithm=alg,trace=trace)


class RoutingModulesTests(unittest.TestCase):
    def test_01_every_module_present(self):
        self.assertEqual(len(integration.PLUGINS),4)
        for name,mod in integration.PLUGINS.items():
            self.assertTrue(callable(mod.search),name)

    def test_02_shared_contract(self):
        for name in integration.PLUGINS:
            with self.subTest(name=name):
                x=integration.solve(payload(alg=name))
                self.assertEqual(x['status'],'FOUND')
                self.assertEqual(x['steps'],14)
                self.assertEqual(x['cost'],14)
                self.assertGreater(x['expanded'],0)
                self.assertGreater(x['edgesChecked'],0)
                self.assertEqual(x['algorithm'],name)
                self.assertEqual(len(x['path']),15)

    def test_03_same_start_goal(self):
        for name in integration.PLUGINS:
            x=integration.solve(payload(start=22,goal=22,alg=name))
            self.assertEqual((x['cost'],x['steps'],x['status']),(0,0,'FOUND'))
            self.assertEqual(x['path'],[22])

    def test_04_unreachable(self):
        for name in integration.PLUGINS:
            p=payload(blocked=range(24,32),alg=name)
            x=integration.solve(p)
            self.assertEqual(x['status'],'UNREACHABLE')
            self.assertEqual(x['path'],[])

    def test_05_invalid_destination(self):
        for name in integration.PLUGINS:
            x=integration.solve(payload(blocked=(63,),alg=name))
            self.assertEqual(x['status'],'INVALID')

    def test_06_bfs_step_vs_weighted_cost(self):
        # Direct short route: costs 12 per cell; longer detour costs 1.
        weighted={2:12,3:12,4:12,5:12}
        p=payload(7,4,start=1,goal=6,weighted=weighted)
        results={}
        for name in integration.PLUGINS:
            p['algorithm']=name;results[name]=integration.solve(p)
        self.assertGreater(results['bfs']['cost'],results['dijkstra']['cost'])
        self.assertEqual(results['dijkstra']['cost'],results['astar']['cost'])
        self.assertEqual(results['dijkstra']['cost'],results['bellman_ford']['cost'])
        self.assertLessEqual(results['bfs']['steps'],results['dijkstra']['steps'])

    def test_07_randomized_weighted_agreement(self):
        rng=random.Random(20261202)
        for i in range(20):
            costs={j:rng.randint(1,9) for j in range(64)}
            walls=[j for j in range(64) if j not in (0,63) and rng.random()<.12]
            p=payload(weighted=costs,blocked=walls,trace=False)
            res=[]
            for name in ('dijkstra','bellman_ford','astar'):
                p['algorithm']=name;res.append(integration.solve(p))
            self.assertEqual(len({(x['status'],x['cost']) for x in res}),1)

    def test_08_trace_integrity(self):
        p=payload(alg='bellman_ford')
        x=integration.solve(p)
        self.assertEqual(len(x['visitOrder']),x['expanded'])
        p['trace']=False
        y=integration.solve(p)
        self.assertEqual(y['visitOrder'],[])
        self.assertEqual(x['cost'],y['cost'])

    def test_09_broken_contract_rejected(self):
        with self.assertRaises(ValueError):integration.solve(dict(width=500,height=500))
        p=payload();p['roads'].append(p['roads'][0]);p['algorithm']='bfs'
        with self.assertRaises(ValueError):integration.solve(p)
        p=payload();p['start']=-1
        with self.assertRaises(ValueError):integration.solve(p)
        p=payload();p['roads'][0][1]=-1
        with self.assertRaises(ValueError):integration.solve(p)

    def test_10_actual_500_x_500_scenarios(self):
        baseline={}
        for scene in ('normal','earthquake','bridge','flood','isolated'):
            p=json.loads((ROOT/'tests'/'fixtures'/f'aftershock_{scene}.json').read_text(encoding='utf-8'))
            results={}
            for name in integration.PLUGINS:
                p['algorithm']=name
                results[name]=integration.solve(p)
            self.assertEqual({results[a]['status'] for a in ('dijkstra','bellman_ford','astar')},{results['dijkstra']['status']})
            self.assertEqual({results[a]['cost'] for a in ('dijkstra','bellman_ford','astar')},{results['dijkstra']['cost']})
            if scene=='normal':
                self.assertGreaterEqual(results['dijkstra']['steps'],800)
                baseline['normal']=results['dijkstra']['cost']
            elif scene=='flood':
                self.assertGreater(results['bfs']['cost'],results['dijkstra']['cost'])
            elif scene=='isolated':
                self.assertEqual(results['dijkstra']['status'],'UNREACHABLE')
            else:
                self.assertGreater(results['dijkstra']['cost'],baseline['normal'])

    def test_15_shared_master_fixture(self):
        scenes={n:json.loads((ROOT/'tests'/'fixtures'/f'aftershock_{n}.json').read_text(encoding='utf-8')) for n in ('normal','earthquake','bridge','flood','isolated')}
        base=scenes['normal']; roads=dict(base['roads'])
        self.assertEqual(len(roads),4560)
        for name,scene in scenes.items():
            with self.subTest(scene=name):
                self.assertEqual((scene['width'],scene['height'],scene['start'],scene['goal']),(base['width'],base['height'],base['start'],base['goal']))
                self.assertTrue(set(dict(scene['roads'])).issubset(roads))
                self.assertTrue(all(cost>=roads[idx] for idx,cost in scene['roads']))
        self.assertEqual(len(roads)-len(scenes['isolated']['roads']),168)

    def test_11_browser_adapter_points_to_server(self):
        js=(ROOT/'integration'/'api_client.js').read_text(encoding='utf-8')
        frontend=(ROOT/'frontend'/'js'/'main.js').read_text(encoding='utf-8')
        self.assertIn("'/integration/api_client.js'",frontend)
        self.assertIn("'/api/solve'",js)
        self.assertIn('aftershock-grid-v1',js)

    def test_12_independent_algorithm_sources(self):
        sources=list(integration.SOURCES.values())
        self.assertEqual(len(sources),4)
        for path in sources:
            tree=ast.parse(path.read_text(encoding='utf-8'))
            for node in ast.walk(tree):
                if isinstance(node,ast.Import):
                    self.assertTrue(all(n.name in ('math','array','time') for n in node.names),str(path))
                elif isinstance(node,ast.ImportFrom):
                    self.assertIn(node.module,('array','math','time'),str(path))
            self.assertNotIn('integration.py',path.read_text(encoding='utf-8'))
            self.assertNotIn('integration/',path.read_text(encoding='utf-8'))

    def test_13_standalone_self_tests(self):
        for path in integration.SOURCES.values():
            with self.subTest(module=path.parent.name):
                result=subprocess.run([sys.executable,str(path)],cwd=path.parent,
                        text=True,capture_output=True,timeout=20)
                self.assertEqual(result.returncode,0,result.stderr)
                self.assertIn('PASS:',result.stdout)

    def test_14_live_http_api_and_html(self):
        server=ThreadingHTTPServer(('127.0.0.1',0),integration.Handler)
        thread=Thread(target=server.serve_forever,daemon=True);thread.start()
        try:
            base=f'http://127.0.0.1:{server.server_port}'
            health=json.loads(urlopen(base+'/api/health',timeout=5).read())
            self.assertTrue(health['ok'])
            self.assertEqual(len(health['algorithms']),4)
            self.assertIn('AFTERSHOCK',urlopen(base+'/index.html',timeout=5).read().decode())
            adapter=urlopen(base+'/integration/api_client.js',timeout=5).read().decode()
            self.assertIn('runAlgorithm',adapter)
            p=payload(alg='dijkstra')
            request=Request(base+'/api/solve',data=json.dumps(p).encode(),headers={'Content-Type':'application/json'},method='POST')
            result=json.loads(urlopen(request,timeout=10).read())
            self.assertEqual(result['status'],'FOUND')
            self.assertEqual(result['steps'],14)
        finally:
            server.shutdown();server.server_close();thread.join(timeout=5)

if __name__=='__main__':unittest.main()
