.PHONY: init-platonic init-compression init-theory init-lohecore init-all

init-platonic:
	git submodule update --init --recursive platonic-manifolds foundation

init-compression:
	git submodule update --init --recursive coherence-compression llama.cpp-fold

init-theory:
	git submodule update --init --recursive foundation geometry-of-consciousness

init-lohecore:
	git submodule update --init --recursive lohecore platonic-manifolds foundation

init-all:
	git submodule update --init --recursive
