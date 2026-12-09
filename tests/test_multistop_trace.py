"""Multi-stop replay must reflect actual backend processing, not fabricated cells."""
import sys,unittest,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'optimization'))
import optimizer,server
class TraceTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls): server.base.load_plugins()
 def payload(self,scene='normal'):
  f=json.loads((ROOT/'tests/fixtures'/f'aftershock_{scene}.json').read_text())
  return dict(points=[437*500+52,92*500+438,421*500+420,145*500+146],roads=f['roads'],moves=10,shots=8,slices=100,duration=40,seed=42,trace=True)
 def test_real_traces_and_costs(self):
  for method in ('sa','qa','hybrid'):
   with self.subTest(method=method):
    p=self.payload();p['method']=method;r=optimizer.solve(p,server.base);self.assertEqual(r['status'],'FOUND');m=r['methods'][method];self.assertEqual(set(r['methods']),{method});self.assertEqual(len(r['roadTrace']),12);self.assertEqual(sum(len(t['visits']) for t in r['roadTrace']),r['roadStats']['expanded']);weights=dict(p['roads']);paths={(x['from'],x['to']):x['path'] for x in r['pairPaths']}
    for trace in r['roadTrace']:
     self.assertEqual(trace['visits'][0],p['points'][trace['from']]);self.assertTrue(all(v in weights for v in trace['visits']));self.assertEqual(trace['expanded'],len(trace['visits']))
    for event in m['sampleTrace']+m.get('annealTrace',[])+(r['quantum']['measurementTrace'] if r['quantum'] else []):
     self.assertEqual(event['cost'],sum(r['matrix'][a][b] for a,b in zip(event['tour'],event['tour'][1:])));self.assertEqual(set(event['tour'][1:-1]),{1,2,3});self.assertEqual(sum(sum(weights[v] for v in paths[a,b][1:]) for a,b in zip(event['tour'],event['tour'][1:])),event['cost'])
    if method!='qa': self.assertEqual(min(e['best'] for e in m['annealTrace']),m['cost']);self.assertEqual(len(m['annealTrace']),11)
    if method!='sa': self.assertEqual(len(r['quantum']['measurementTrace']),8)
    p['trace']=False;r2=optimizer.solve(p,server.base);self.assertEqual(r2['methods'][method]['tour'],m['tour']);self.assertEqual(r2['methods'][method]['meanCost'],m['meanCost']);self.assertEqual(r2['roadTrace'],[])
 def test_unreachable_keeps_road_trace(self):
  r=optimizer.solve(self.payload('isolated'),server.base);self.assertEqual(r['status'],'UNREACHABLE');self.assertTrue(r['roadTrace']);self.assertNotIn('methods',r)
if __name__=='__main__':unittest.main()
