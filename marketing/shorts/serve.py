# Serves the repo for rendering: Python's own file server with a backlog deep
# enough that Chrome's parallel requests are never reset. python3 serve.py <port> <root>
import functools
import http.server
import sys


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


http.server.ThreadingHTTPServer.request_queue_size = 128
port, root = int(sys.argv[1]), sys.argv[2]
http.server.ThreadingHTTPServer(("127.0.0.1", port), functools.partial(Quiet, directory=root)).serve_forever()
