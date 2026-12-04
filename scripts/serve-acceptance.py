"""Serve the static acceptance build with HTTP compression as used by Pages."""
from functools import lru_cache
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import gzip


@lru_cache(maxsize=256)
def compressed(path, modified):
    return gzip.compress(path.read_bytes(), compresslevel=6)


class PagesHandler(SimpleHTTPRequestHandler):
    def do_GET(self):
        path = Path(self.translate_path(self.path))
        if path.is_dir() and self.path.split("?")[0].endswith("/"):
            path = path / "index.html"
        if (path.suffix not in {".html", ".js", ".css", ".json", ".svg", ".webmanifest"}
                or "gzip" not in self.headers.get("Accept-Encoding", "") or not path.is_file()):
            return super().do_GET()
        data = compressed(path, path.stat().st_mtime_ns)
        self.send_response(200)
        self.send_header("Content-Type", self.guess_type(str(path)))
        self.send_header("Content-Encoding", "gzip")
        self.send_header("Vary", "Accept-Encoding")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", 8080), PagesHandler).serve_forever()
