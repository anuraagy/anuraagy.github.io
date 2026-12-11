"""Serve the static site in Niteshift with GitHub Pages-style HTML routes."""

import os
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


SITE_ROOT = Path.cwd()


class SiteHandler(SimpleHTTPRequestHandler):
    def translate_path(self, url):
        filename = super().translate_path(url)
        path = Path(filename)

        # Links like /about resolve to about.html on GitHub Pages.
        if not filename.endswith("/") and not path.suffix and not path.exists():
            html_page = path.with_suffix(".html")
            if html_page.is_file():
                return str(html_page)

        return filename

    def send_head(self):
        path = Path(self.translate_path(self.path)).resolve()
        if not path.is_relative_to(SITE_ROOT) or any(
            part.startswith(".") for part in path.relative_to(SITE_ROOT).parts
        ):
            self.send_error(HTTPStatus.NOT_FOUND)
            return None

        return super().send_head()

    def list_directory(self, path):
        self.send_error(HTTPStatus.NOT_FOUND)
        return None


if __name__ == "__main__":
    port = int(os.environ["PORT"])
    with ThreadingHTTPServer(("127.0.0.1", port), SiteHandler) as server:
        server.serve_forever()
