"""Add an endpoint without altering any frozen files or single-stop routes."""
import importlib.util, json, os, sys, threading, webbrowser
from pathlib import Path
from http.server import ThreadingHTTPServer
from urllib.parse import urlsplit
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('frozen_integration',ROOT/'integration/integration.py'); base=importlib.util.module_from_spec(spec);spec.loader.exec_module(base)
try:
    import optimizer
except ImportError as exc:
    optimizer=None
    print('Multi-stop dependency unavailable:',exc,'| Install requirements_multistop.txt; single-stop still works.')
lock=threading.Lock()
class Handler(base.Handler):
    def do_GET(self):
        if urlsplit(self.path).path=='/api/multistop/health': return self.json_response(200,{'available':optimizer is not None,'maxStops':7,'backend':'ideal statevector simulation','engine':optimizer.engine_name() if optimizer else None,'build':'multistop-parity-3'})
        return super().do_GET()
    def do_POST(self):
        if urlsplit(self.path).path!='/api/multistop': return super().do_POST()
        if optimizer is None:return self.json_response(503,{'error':'Install NumPy: python -m pip install -r requirements_multistop.txt'})
        if not lock.acquire(False):return self.json_response(429,{'error':'Another multi-stop optimization is running.'})
        try:
            length=int(self.headers.get('Content-Length','0'))
            if not 0<length<=base.MAX_BYTES:raise ValueError('Invalid request size')
            payload=json.loads(self.rfile.read(length));return self.json_response(200,optimizer.solve(payload,base))
        except (ValueError,KeyError,TypeError) as e:return self.json_response(400,{'error':str(e)})
        except Exception as e:
            print(repr(e),file=sys.stderr);return self.json_response(500,{'error':'Optimization failed: '+str(e)})
        finally:lock.release()
if __name__=='__main__':
    base.load_plugins(); port=int(os.environ.get('AFTERSHOCK_PORT','8778')); url=f'http://127.0.0.1:{port}/'; print('AFTERSHOCK | Multi-stop extension | '+url,flush=True)
    with ThreadingHTTPServer(('127.0.0.1',port),Handler) as server:
        print('Optimizer engine: '+(optimizer.engine_name() if optimizer else 'unavailable'),flush=True)
        if os.environ.get('AFTERSHOCK_NO_BROWSER')!='1':threading.Timer(1.1,lambda:webbrowser.open(url)).start()
        try:server.serve_forever()
        except KeyboardInterrupt:pass
