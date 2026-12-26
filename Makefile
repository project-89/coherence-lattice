.PHONY: init-platonic init-compression init-fold init-theory init-lohecore init-all \
        site-sync site-sync-live site-build site-test site-check site-check-strict site-qa site-dev site-all \
        install-hooks hygiene-test

init-platonic:
	git submodule update --init --recursive platonic-manifolds foundation

init-compression:
	@echo "coherence-compression and llama.cpp-fold are currently private (pending public release) and unlisted from .gitmodules."

init-fold:
	@echo "llama.cpp-fold is currently private (pending public release) and unlisted from .gitmodules."

init-theory:
	git submodule update --init --recursive foundation

init-lohecore:
	@echo "lohecore is a private standalone project (not a git submodule); Gates 19F/20B/23A/23B have no public v2 receipts, so status is unresolved/pending-evidence, not a verified hold."
	@echo "Its historical architecture remains as a read-only evidence ledger in the portal archive."

init-all:
	git submodule update --init --recursive

install-hooks:
	test -x .githooks/pre-commit
	git config --local core.hooksPath .githooks

hygiene-test:
	python3 -I -B .githooks/test_hygiene.py

# --- Ecosystem Web Portal (site/) ---

site-sync:
	npm --prefix site run sync:auto

site-sync-live:
	node site/scripts/ingest_data.mjs --submodules-only

site-build:
	npm --prefix site run build

site-test:
	npm --prefix site test

site-check:
	npm --prefix site run check:sync

site-check-strict:
	npm --prefix site run check:sync -- --strict

site-qa:
	node site/qa/run_qa.mjs --tier=all --self-test --target=site/dist

site-all: site-sync site-build site-test

site-dev: site-build
	@echo "Serving no-cache local preview at http://127.0.0.1:8140/"
	@python3 -c "import http.server, functools; http.server.SimpleHTTPRequestHandler.extensions_map.update({'.md': 'text/markdown; charset=utf-8', '.lean': 'text/plain; charset=utf-8'}); H = type('H', (http.server.SimpleHTTPRequestHandler,), {'end_headers': lambda s: (s.send_header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0'), http.server.SimpleHTTPRequestHandler.end_headers(s))}); http.server.ThreadingHTTPServer(('127.0.0.1', 8140), functools.partial(H, directory='site/dist')).serve_forever()"
