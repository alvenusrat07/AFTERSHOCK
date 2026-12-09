"""Versioned launch wrapper; existing routing and multi-stop handlers are unchanged."""
from pathlib import Path
from urllib.parse import urlsplit
from http.server import ThreadingHTTPServer
import os
import sys
import threading
import webbrowser

import server as existing

BUILD = 'live-replanning-final-r2'
PORT = int(os.environ.get('AFTERSHOCK_PORT', '8780'))
FRONTEND = existing.base.FRONTEND


class FinalHandler(existing.Handler):
    def do_GET(self):
        route = urlsplit(self.path).path
        if route == '/api/build':
            return self.json_response(200, {
                'build': BUILD, 'liveReplanning': True,
                'modes': ['single-stop', 'multi-stop', 'live-replanning'],
            })
        if not route.startswith('/api/'):
            # Do not return 304 for an older extracted copy with an identical mtime.
            for name in ('If-Modified-Since', 'If-None-Match'):
                if name in self.headers:
                    del self.headers[name]
        return super().do_GET()

    def end_headers(self):
        route = urlsplit(self.path).path
        if not route.startswith('/api/') and route != '/integration/api_client.js':
            self.send_header('Cache-Control', 'no-store, max-age=0')
        return super().end_headers()


def main():
    required = ('dynamic.html', 'js/dynamic.js', 'js/dstar_lite.js', 'css/dynamic.css')
    if not all((FRONTEND / name).is_file() for name in required):
        print('Incomplete Live Replanning package. Extract the entire ZIP again.', file=sys.stderr)
        return 1
    for name in ('index.html', 'multistop.html'):
        if '<a href="dynamic.html">Live Replanning</a>' not in (FRONTEND / name).read_text(encoding='utf-8'):
            print(f'Wrong frontend version: {name} has no Live Replanning link.', file=sys.stderr)
            return 1
    existing.base.load_plugins()
    url = f'http://127.0.0.1:{PORT}'
    try:
        with ThreadingHTTPServer(('127.0.0.1', PORT), FinalHandler) as httpd:
            print(f'AFTERSHOCK | {BUILD}', flush=True)
            print(f'Project folder: {existing.ROOT}', flush=True)
            print('Modes: Single-Stop / Multi-Stop / Live Replanning', flush=True)
            print(f'Main page:       {url}/?build={BUILD}', flush=True)
            print(f'Live Replanning: {url}/dynamic.html?build={BUILD}', flush=True)
            print(f'Build check:     {url}/api/build', flush=True)
            print('Optimizer engine: ' + (existing.optimizer.engine_name() if existing.optimizer else 'unavailable'), flush=True)
            if os.environ.get('AFTERSHOCK_NO_BROWSER') != '1':
                threading.Timer(0.8, lambda: webbrowser.open(f'{url}/?build={BUILD}')).start()
            try:
                httpd.serve_forever()
            except KeyboardInterrupt:
                pass
    except OSError as exc:
        print(f'Cannot start on port {PORT}: {exc}. Close the process using that port and retry.', file=sys.stderr, flush=True)
        return 1
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
