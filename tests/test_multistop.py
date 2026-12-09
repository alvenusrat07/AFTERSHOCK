"""Run with python -m unittest discover -s tests -v (NumPy optional)."""
import sys, unittest, json, threading, urllib.request
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'optimization'))
import server
import optimizer
from http.server import ThreadingHTTPServer

class MultiStopTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):server.base.load_plugins()
    def payload(self,scene='normal',n=5):
        f=json.loads((ROOT/'tests/fixtures'/f'aftershock_{scene}.json').read_text());xy=[(52,437),(438,92),(420,421),(146,145),(32,307),(471,260),(179,412),(204,83)]
        return {'points':[y*500+x for x,y in xy[:n+1]],'roads':f['roads'],'moves':10,'shots':32,'slices':100,'seed':42,'duration':40}
    def test_quantum_normalized_reproducible(self):
        d=[[0,3,7,2],[3,0,2,8],[7,2,0,4],[2,8,4,0]]
        p,a,m=optimizer.quantum_distribution(d,100,40);_,b,_=optimizer.quantum_distribution(d,200,40)
        self.assertAlmostEqual(sum(a),1);self.assertLess(m['normError'],1e-10);self.assertLess(sum(abs(x-y) for x,y in zip(a,b)),.02);self.assertEqual(len(p),6)
        self.assertGreater(float(max(a)-min(a)),.01)
    def test_standard_library_fallback(self):
        from unittest.mock import patch
        d=[[0,3,7,2],[3,0,2,8],[7,2,0,4],[2,8,4,0]]
        p,a,m=optimizer.quantum_distribution(d,100,40)
        with patch.object(optimizer,'np',None):
            q,b,meta=optimizer.quantum_distribution(d,100,40)
            self.assertEqual(p,q);self.assertLess(sum(abs(x-y) for x,y in zip(a,b)),1e-10)
            self.assertEqual(meta['engine'],'Python standard library')
            for key in ('sa','qa','hybrid'):
                r,_=optimizer.optimize(d,method=key,shots=8,slices=100)
                self.assertEqual(set(r),{key})
    def test_all_feasible_scenarios(self):
        for scene in ('normal','earthquake','bridge','flood'):
            with self.subTest(scene=scene):
                p=self.payload(scene);r=optimizer.solve(p,server.base);self.assertEqual(r['status'],'FOUND');d=r['matrix'];self.assertEqual(set(r['methods']),{'sa','greedy','qa','hybrid'});self.assertNotIn('exactSuccessPct',r['quantum'])
                for m in r['methods'].values():
                    self.assertEqual(m['tour'][0],0);self.assertEqual(m['tour'][-1],0);self.assertEqual(set(m['tour'][1:-1]),set(range(1,6)));self.assertEqual(m['cost'],optimizer.tour_cost(d,m['tour'][1:-1]));self.assertLessEqual(m['cost'],m['meanCost']);self.assertLessEqual(m['meanCost'],m['worstCost']);self.assertNotIn('meanGap',m);self.assertNotIn('successPct',m);self.assertAlmostEqual(m['meanSavingsVsSA'],100*(r['methods']['sa']['meanCost']-m['meanCost'])/r['methods']['sa']['meanCost']);self.assertEqual(m['path'][0],m['path'][-1]);self.assertEqual(m['steps'],len(m['path'])-1);self.assertEqual(sum(l['cost'] for l in m['legs']),m['cost'])
                self.assertLessEqual(r['methods']['hybrid']['meanCost'],r['methods']['qa']['meanCost'])
    def test_isolation_and_validation(self):
        self.assertEqual(optimizer.solve(self.payload('isolated'),server.base)['status'],'UNREACHABLE');p=self.payload();p['points'][1]=p['points'][0]
        with self.assertRaises(ValueError):optimizer.solve(p,server.base)
    def test_seven_stop_and_repeatability(self):
        p=self.payload('flood',7);r=optimizer.solve(p,server.base);self.assertEqual(r['quantum']['states'],5040);self.assertEqual(r['status'],'FOUND');r2=optimizer.solve(p,server.base)
        for k in r['methods']:self.assertEqual(r['methods'][k]['tour'],r2['methods'][k]['tour']);self.assertEqual(r['methods'][k]['meanCost'],r2['methods'][k]['meanCost'])
    def test_selected_optimizer_only(self):
        from unittest.mock import patch
        d=[[0,3,7,2],[3,0,2,8],[7,2,0,4],[2,8,4,0]]
        expected,_=optimizer.optimize(d,moves=10,shots=32,slices=100)
        for key in ('sa','qa','hybrid'):
            with self.subTest(method=key):
                actual,q=optimizer.optimize(d,moves=10,shots=32,slices=100,method=key)
                self.assertEqual(set(actual),{key})
                self.assertEqual(actual[key]['tour'],expected[key]['tour'])
                self.assertEqual(actual[key]['meanCost'],expected[key]['meanCost'])
                if key=='sa': self.assertIsNone(q)
                else: self.assertIsNotNone(q)
        with patch.object(optimizer,'quantum_distribution',side_effect=AssertionError('SA must not compute quantum distribution')):
            optimizer.optimize(d,method='sa',shots=2)
        with self.assertRaises(ValueError): optimizer.optimize(d,method='astar')
    def test_http(self):
        with ThreadingHTTPServer(('127.0.0.1',0),server.Handler) as h:
            t=threading.Thread(target=h.serve_forever,daemon=True);t.start();url=f'http://127.0.0.1:{h.server_port}'
            try:
                self.assertTrue(json.load(urllib.request.urlopen(url+'/api/multistop/health'))['available']);self.assertIn(b'MULTI-STOP RESCUE',urllib.request.urlopen(url+'/multistop.html').read());req=urllib.request.Request(url+'/api/multistop',data=json.dumps(self.payload(n=3)).encode(),headers={'Content-Type':'application/json'});self.assertEqual(json.load(urllib.request.urlopen(req))['status'],'FOUND')
            finally:h.shutdown();t.join()
