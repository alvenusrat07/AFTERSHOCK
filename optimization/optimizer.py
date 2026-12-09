"""Independent experimental multi-stop extension. Optional NumPy acceleration for ideal QA simulation."""
from array import array
from itertools import permutations, combinations
from math import exp, sin, cos, sqrt
from cmath import exp as cexp
from time import perf_counter
import random
try:
    import numpy as np
except (ImportError, OSError):
    np = None

def engine_name():
    return "NumPy" if np is not None else "Python standard library"

NAMES = {'sa':'Simulated annealing','qa':'Simulated quantum annealing','hybrid':'Hybrid QA + SA','greedy':'Greedy-seeded SA'}

def tour_cost(d, p):
    t=(0,*p,0)
    return sum(int(d[a][b]) for a,b in zip(t,t[1:]))

def matrix_and_paths(payload, integration):
    # Reuse frozen A* and its independent route validation for every directed leg.
    pts=payload.get('points')
    if not isinstance(pts,list) or not 4<=len(pts)<=8 or any(type(x) is not int or not 0<=x<250000 for x in pts) or len(set(pts))!=len(pts):
        raise ValueError('Choose a distinct base and 3–7 distinct rescue stops.')
    roads=payload.get('roads'); req={'contract':'aftershock-grid-v1','width':500,'height':500,'algorithm':'astar','trace':bool(payload.get('trace',False)),'roads':roads}
    t=perf_counter(); d=[[0]*len(pts) for _ in pts]; paths={}; calls=0; traces=[]; stats={'expanded':0,'edgesChecked':0,'relaxations':0,'runtimeMs':0.0}
    for i,a in enumerate(pts):
        for j,b in enumerate(pts):
            if i==j: continue
            r=integration.solve(dict(req,start=a,goal=b)); calls+=1
            for key in stats: stats[key]+=r[key]
            if req['trace']: traces.append({'from':i,'to':j,'status':r['status'],'visits':r['visitOrder'],'expanded':r['expanded'],'edgesChecked':r['edgesChecked'],'relaxations':r['relaxations'],'runtimeMs':r['runtimeMs']})
            if r['status']!='FOUND':
                return None,None,{'status':r['status'],'reason':f'No valid leg from {"Base" if i==0 else "Stop "+str(i)} to {"Base" if j==0 else "Stop "+str(j)}.','pairwiseMs':(perf_counter()-t)*1000,'astarCalls':calls,'roadStats':stats,'roadTrace':traces}
            d[i][j]=r['cost'];paths[i,j]=r['path']
    return d,paths,{'pairwiseMs':(perf_counter()-t)*1000,'astarCalls':calls,'roadStats':stats,'roadTrace':traces}

def anneal(d, start, moves, rng, trace=None):
    p=list(start); c=tour_cost(d,p); best=c; bp=tuple(p); scale=max(1,max(map(max,d))); history=[best]
    if trace is not None: trace.append({'step':0,'tour':[0,*p,0],'cost':c,'best':best,'temperature':scale*.4,'accepted':True})
    for k in range(moves):
        temp=scale*.4*(.005/.4)**(k/max(1,moves-1)); a,b=rng.sample(range(len(p)),2)
        p[a],p[b]=p[b],p[a]; v=tour_cost(d,p)
        accepted=v<=c or rng.random()<exp(-max(v-c,0)/temp)
        if accepted:
            c=v
            if c<best: best=c;bp=tuple(p)
        else: p[a],p[b]=p[b],p[a]
        history.append(best)
        if trace is not None: trace.append({'step':k+1,'tour':[0,*p,0],'cost':c,'best':best,'temperature':temp,'accepted':accepted})
    return bp,best,history

def greedy_start(d):
    remaining=list(range(1,len(d))); p=[]; at=0
    while remaining:
        j=min(remaining,key=lambda k:d[at][k]);p.append(j);remaining.remove(j);at=j
    return p

def quantum_distribution(d, slices=200, duration=40.):
    """Closed-system Schrödinger simulation in the feasible permutation basis.
    H_driver=-0.1 sum of swap permutation operators; H_cost diagonal from directed legs.
    Symmetric second-order splitting; each swap is an involution, so exp(i*a*S)
    is exactly cos(a)*I+i*sin(a)*S. No optimum used in evolution.
    """
    if np is None:
        return quantum_distribution_python(d, slices, duration)
    t=perf_counter(); n=len(d)-1; perms=list(permutations(range(1,n+1)))
    ix={p:i for i,p in enumerate(perms)}; pairs=list(combinations(range(n),2)); swaps=[]
    for a,b in pairs:
        q=[]
        for p in perms:
            v=list(p);v[a],v[b]=v[b],v[a];q.append(ix[tuple(v)])
        swaps.append(np.asarray(q,dtype=np.intp))
    # Encode cost operator from the input matrix (explicit full basis on a classical simulator).
    tours=np.asarray([(0,*p,0) for p in perms],dtype=np.intp); dm=np.asarray(d)
    energies=dm[tours[:,:-1],tours[:,1:]].sum(axis=1); scale=max(1,int(dm.max())); diag=(energies-energies.mean())/scale
    setup=(perf_counter()-t)*1000; t=perf_counter(); psi=np.full(len(perms),1/np.sqrt(len(perms)),dtype=np.complex128); dt=duration/slices; curve=[]
    for k in range(slices):
        s=(k+.5)/slices; phase=np.exp(-.5j*dt*s*diag);psi*=phase
        angle=.05*dt*(1-s); a,b=np.cos(angle),1j*np.sin(angle)
        for swap in swaps: psi=a*psi+b*psi[swap]
        for swap in reversed(swaps): psi=a*psi+b*psi[swap]
        psi*=phase
        if k==0 or (k+1)%max(1,slices//20)==0 or k==slices-1:
            probs=np.abs(psi)**2;curve.append([k+1,float(probs@energies/probs.sum())])
    norm=float(np.vdot(psi,psi).real); probs=np.abs(psi)**2;probs/=probs.sum()
    return perms,probs,{'states':len(perms),'slices':slices,'duration':duration,'swapTerms':len(swaps),'swapApplications':2*len(swaps)*slices,'normError':abs(norm-1),'setupMs':setup,'evolutionMs':(perf_counter()-t)*1000,'energyCurve':curve,'explicitBasis':True,'engine':engine_name()}

def quantum_distribution_python(d, slices=200, duration=40.):
    """Same split-operator evolution, without third-party dependencies."""
    t=perf_counter(); n=len(d)-1; perms=list(permutations(range(1,n+1)))
    ix={p:i for i,p in enumerate(perms)}; swaps=[]
    for a,b in combinations(range(n),2):
        q=[]
        for p in perms:
            v=list(p);v[a],v[b]=v[b],v[a];q.append(ix[tuple(v)])
        swaps.append(q)
    energies=[tour_cost(d,p) for p in perms]; scale=max(1,max(map(max,d)))
    mean=sum(energies)/len(energies);diag=[(e-mean)/scale for e in energies]
    setup=(perf_counter()-t)*1000;t=perf_counter();psi=[complex(1/sqrt(len(perms)))]*len(perms);dt=duration/slices;curve=[]
    for k in range(slices):
        s=(k+.5)/slices;phase=[cexp(-.5j*dt*s*x) for x in diag];psi=[v*p for v,p in zip(psi,phase)]
        angle=.05*dt*(1-s);a,b=cos(angle),1j*sin(angle)
        for swap in swaps+swaps[::-1]:
            psi=[a*v+b*psi[j] for v,j in zip(psi,swap)]
        psi=[v*p for v,p in zip(psi,phase)]
        if k==0 or (k+1)%max(1,slices//20)==0 or k==slices-1:
            probs=[abs(v)**2 for v in psi];curve.append([k+1,sum(p*e for p,e in zip(probs,energies))/sum(probs)])
    probs=[abs(v)**2 for v in psi];norm=sum(probs);probs=[p/norm for p in probs]
    return perms,probs,{'states':len(perms),'slices':slices,'duration':duration,'swapTerms':len(swaps),'swapApplications':2*len(swaps)*slices,'normError':abs(norm-1),'setupMs':setup,'evolutionMs':(perf_counter()-t)*1000,'energyCurve':curve,'explicitBasis':True,'engine':'Python standard library'}

def optimize(d, moves=30, shots=128, seed=42, slices=200, duration=40., method='all', trace=False):
    """Single-method runs execute only the requested optimizer. 'all' preserves the comparison API."""
    if method not in ('all','sa','qa','hybrid'): raise ValueError('Invalid optimizer selection')
    n=len(d)-1; methods={}; results={}; quantum=None
    def record(key, trials, ms, evals, curves=None, histories=None):
        results[key]=trials; best=min(trials,key=lambda p:p[1]); methods[key]={'tour':[0,*best[0],0],'cost':best[1],'runtimeMs':ms,'evaluations':evals,'samples':len(trials)}
        if trace:
            best_index=min(range(len(trials)),key=lambda i:trials[i][1]); methods[key]['sampleTrace']=[{'step':i+1,'tour':[0,*p,0],'cost':c} for i,(p,c) in enumerate(trials)]
            if histories is not None: methods[key]['annealTrace']=histories[best_index]; methods[key]['traceRestart']=best_index+1
        if curves: methods[key]['curve']=[[i,float(sum(c[i] for c in curves)/len(curves))] for i in range(len(curves[0]))]
    for key in (('sa','greedy') if method=='all' else ('sa',) if method=='sa' else ()):
        rng=random.Random(seed+(1 if key=='greedy' else 0)); t=perf_counter(); trials=[]; curves=[]; histories=[]
        for _ in range(shots):
            p=rng.sample(range(1,n+1),n) if key=='sa' else greedy_start(d)
            hist=[] if trace else None; p,c,h=anneal(d,p,moves,rng,hist);trials.append((p,c));curves.append(h);histories.append(hist)
        record(key,trials,(perf_counter()-t)*1000,shots*(moves+1),curves,histories)
    if method in ('all','qa','hybrid'):
        perms,prob,quantum=quantum_distribution(d,slices,duration)
        t=perf_counter(); indices=(np.random.default_rng(seed+2).choice(len(perms),size=shots,p=prob) if np is not None else random.Random(seed+2).choices(range(len(perms)),weights=prob,k=shots)); samples=[perms[int(i)] for i in indices]; qa=[(p,tour_cost(d,p)) for p in samples]
        if trace: quantum['measurementTrace']=[{'step':i+1,'tour':[0,*p,0],'cost':c} for i,(p,c) in enumerate(qa)]
        quantum['samplingMs']=(perf_counter()-t)*1000; qms=quantum['setupMs']+quantum['evolutionMs']+quantum['samplingMs']
        if method in ('all','qa'): record('qa',qa,qms,shots)
        if method in ('all','hybrid'):
            rng=random.Random(seed+3); t=perf_counter(); trials=[];curves=[];histories=[]
            for p in samples:
                hist=[] if trace else None; q,c,h=anneal(d,p,moves,rng,hist);trials.append((q,c));curves.append(h);histories.append(hist)
            refine=(perf_counter()-t)*1000;record('hybrid',trials,qms+refine,shots*(moves+1)+shots,curves,histories);methods['hybrid']['refineMs']=refine
    sa_mean=sum(c for _,c in results['sa'])/len(results['sa']) if 'sa' in results else None
    for key,trials in results.items():
        cs=[c for _,c in trials]; m=methods[key]; mean=sum(cs)/len(cs)
        m.update(meanCost=mean,meanSavingsVsSA=100*(sa_mean-mean)/sa_mean if sa_mean is not None else None,
                 worstCost=max(cs),bestSamplePct=100*sum(c==m['cost'] for c in cs)/len(cs))
    return methods,quantum

def solve(payload,integration):
    if not isinstance(payload,dict): raise ValueError('Expected JSON object')
    cfg={}
    for name,default,lo,hi in [('moves',30,1,300),('shots',128,1,512),('seed',42,0,2147483647),('slices',200,50,600),('duration',40,1,100)]:
        v=payload.get(name,default)
        if type(v) is not int or not lo<=v<=hi: raise ValueError(f'{name} must be {lo}–{hi}')
        cfg[name]=v
    method=payload.get('method','all')
    if method not in ('all','sa','qa','hybrid'): raise ValueError('Invalid optimizer selection')
    d,paths,meta=matrix_and_paths(payload,integration)
    if d is None: return meta
    methods,quantum=optimize(d,method=method,trace=bool(payload.get('trace',False)),**cfg); weights=dict(payload['roads']); points=payload['points']
    for m in methods.values():
        path=[]; legs=[]
        for a,b in zip(m['tour'],m['tour'][1:]):
            segment=paths[a,b];path.extend(segment if not path else segment[1:]);legs.append({'from':a,'to':b,'cost':d[a][b],'steps':len(segment)-1,'arrivalStep':len(path)-1})
        if path[0]!=points[0] or path[-1]!=points[0] or sum(weights[i] for i in path[1:])!=m['cost'] or any(not (abs(a//500-b//500)+abs(a%500-b%500)==1) for a,b in zip(path,path[1:])): raise RuntimeError('Tour validation failed')
        m.update(path=path,steps=len(path)-1,legs=legs)
    if payload.get('trace'): meta['pairPaths']=[{'from':a,'to':b,'path':path} for (a,b),path in paths.items()]
    return dict(meta,status='FOUND',matrix=d,points=points,methods=methods,quantum=quantum,config=cfg,requestedMethod=method)
