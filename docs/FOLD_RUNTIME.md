# Try Fold-KV on a local model

**PRELIMINARY / EXPLORATORY** · [Study guide](README.md) · [Pinned runtime](../llama.cpp-fold/)

The mother repository pins the Project 89 fork of llama.cpp. You need access to the fork, CMake, a C++ compiler and a compatible local GGUF model. In a fresh mother-repo clone, build the CPU command-line tool with

```sh
make init-fold
git -C llama.cpp-fold rev-parse HEAD
cmake -S llama.cpp-fold -B llama.cpp-fold/build -DCMAKE_BUILD_TYPE=Release \
  -DGGML_METAL=OFF -DLLAMA_OPENSSL=OFF -DLLAMA_BUILD_TESTS=OFF
cmake --build llama.cpp-fold/build --target llama-cli --parallel 3
llama.cpp-fold/build/bin/llama-cli --help | grep -- '--fold'
```

Use `make init-compression` to get both the runtime and the compression research repository. The pinned revision stays fixed until the mother repository updates its gitlink.

## Compare the same prompt with folding off and on

The [context checks](../llama.cpp-fold/src/llama-context.cpp) require a model that interleaves sliding-window attention with full-attention layers and runs a single sequence. Fold-KV is off by default. The minimum exact window is 256 tokens. Choose a prompt long enough to exercise eviction while staying within the model's trained context. Set `MODEL` and `PROMPT` to the paths of your GGUF file and plain-text prompt.

```sh
cli=llama.cpp-fold/build/bin/llama-cli
"$cli" -m "$MODEL" -f "$PROMPT" --single-turn --temp 0 -n 64
"$cli" -m "$MODEL" -f "$PROMPT" --single-turn --temp 0 -n 64 --fold-kv
```

Check the runtime log for actual folding. A successful launch alone says nothing about recall, memory savings or longer context. Model weights remain frozen for this comparison.

## Open release check for the runtime and coherence-llm owners

**HYPOTHESIS** · Fold memory can preserve useful recall when combined with rotary position embedding (RoPE) extension beyond a model's trained context. This combination still needs an independent evaluation.

1. Audit the fork's changes against its upstream base, build from a clean pin and check model compatibility, memory accounting and failure handling. Record backend, model digest, tokenizer, quantization and commit IDs for both projects.
2. In `coherence-llm`, compare the same model and token sequences with neither feature, Fold alone, RoPE extension alone and both together. Record actual position IDs, scaling policy, cache configuration and eviction counts. Verify both features are active in the combined run.
3. Test below, at and beyond the documented training limit. Report explicit length rejections and truncations. Check early, middle and recent recall, multi-step retrieval, held-out loss, peak memory, latency and throughput. Compare native and Python results where both support the same configuration.
4. Register pass criteria before testing. Keep the raw outputs, scripts, failures and independent review in the owning repositories. Link the evidence from the [research board](../RESEARCH_BOARD.md) before advertising an extended context window.
