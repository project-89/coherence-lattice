.PHONY: init-compression init-theory init-lohecore init-all

init-compression:
	git submodule update --init --recursive coherence-compression llama.cpp-fold

init-theory:
	git submodule update --init --recursive foundation geometry-of-consciousness

init-lohecore:
	git submodule update --init --recursive lohecore foundation

init-all:
	git submodule update --init --recursive
