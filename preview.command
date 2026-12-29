#!/bin/zsh
# Double-click on macOS to serve just this folder on the loopback interface.
cd -- "${0:A:h}" || exit 1
python3 - <<'PY'
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import webbrowser
with ThreadingHTTPServer(("127.0.0.1", 0), SimpleHTTPRequestHandler) as server:
    url = "http://127.0.0.1:%d/" % server.server_port
    print("EditFlow3D    " + url + "\n按 Ctrl+C 停止预览。", flush=True)
    webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
PY
