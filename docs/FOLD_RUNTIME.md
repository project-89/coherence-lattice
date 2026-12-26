# Fold-KV runtime and release decision

**PRELIMINARY / EXPLORATORY** · [Study guide](README.md) · [Private standalone fork](../llama.cpp-fold/) *(private, unlisted from `.gitmodules`; no public gitlink)*

> **HOLD · 15 December 2026** — Do not deploy `llama.cpp-fold` at `df1494949` for extended context or workloads that roll back tokens. The CPU audit found incorrect key rotation, stale cache rows and a model that accepted Fold without recording state. In a separate Python experiment, Fold saved cache space but failed the preregistered test for better predictions.

## What the CPU audit found

**PRELIMINARY / EXPLORATORY.** The probes ran the real C++ runtime with seeded synthetic Gemma fixtures. They tested implementation behavior. They did not measure language quality on production models.

| Operation | Observed failure | Required before lifting the hold |
|---|---|---|
| Override rotary position embedding (RoPE) scale | The host used the original scale while the graph used the override. At 2× extension, key cosine similarity fell from 1.000000 to 0.331227. Values matched exactly. | Use the same resolved per-layer scaling on both paths or reject unsupported overrides. Check key direction and absolute error. |
| Remove and replace a suffix | Removal succeeded, but replacing position 329 left two copies of 329 and seven later rows. A full clear and replay recovered the original result. | Rebuild all affected state or reject the operation without changing it. Compare positions and logits with a clean replay. |
| Enable Fold on Gemma 3 with sliding-window attention | The request succeeded, but neither layer captured state. | Verify live capture on supported graphs and reject unsupported ones before decoding. |

Two focused CTests passed. The private audit reports that all 44 host comparisons matched bit-for-bit on shared ring and bin fields, with retained FP16 rows differing in 16 cases. The 44-comparison/parity receipts are private and unverified in this checkout (only artifact hashes are published below). Host parity alone cannot establish that the attention graph uses the correct state.

## What the four-arm comparison found

**PRELIMINARY / EXPLORATORY · superiority claim failed.** The Python experiment used frozen Stories15M with 256 original positions, 512-token inputs and 24 disjoint Penn Treebank passages. Each arm scored 6,144 next-token predictions beyond position 256. Lower mean negative log-likelihood (NLL) is better.

| Policy | NLL (nats/token) | Peak logical rows | Final cache tensor bytes |
|---|---:|---:|---:|
| Unfurled | 9.289411 | 512 | 11,210,640 |
| Fold only | 9.367138 | 208 | 5,373,456 |
| Linear RoPE interpolation only | 9.119571 | 512 | 11,210,640 |
| Fold + linear RoPE | 9.126188 | 208 | 5,373,456 |

Adding Fold to linear RoPE reduced retained cache tensor bytes by **52.1%**. It lowered loss on only 8 of 24 passages. The one-sided paired sign test gives an **unadjusted** one-sided binomial tail P(X ≥ 8 | n = 24, p = 0.5) = **0.968043** (not Holm-adjusted); the two-sided p = **0.151590** and the opposite tail P(X ≤ 8) = **0.075795**. The test does not establish superiority in either direction. The secondary distant-repeat benefit also fell. The storage figure excludes weights, temporary workspaces and allocator overhead. No speedup or production context limit follows from this test. **Source caveat:** these p-values are transcribed from the private locked audit bundle and cannot be independently recomputed from public files in this checkout; cite the labels exactly (0.968043 is the unadjusted one-sided upper tail, not two-sided and not Holm-adjusted).

## Local reproduction only

Use a fresh process for each comparison and stay within the original context window. The audit's Apple Silicon CPU build hit a bundled HTTP library error with OpenSSL 4.1. The commands below disable HTTPS and Metal. You need access to the private fork, CMake, a C++ compiler and a local GGUF model.

```sh
# Obtain the private standalone fork from the owner and place it beside this repository.
# `make init-fold` only prints the private-repository notice; llama.cpp-fold is not a submodule and there is no public gitlink.
test "$(git -C llama.cpp-fold rev-parse HEAD)" = "df149494900e079290f35e21cbe4f35c902a9ebb"
cmake -S llama.cpp-fold -B llama.cpp-fold/build -DCMAKE_BUILD_TYPE=Release \
  -DGGML_METAL=OFF -DLLAMA_OPENSSL=OFF -DLLAMA_BUILD_TESTS=OFF
cmake --build llama.cpp-fold/build --target llama-cli --parallel 3
llama.cpp-fold/build/bin/llama-cli --help | grep -- '--fold'
```

`make init-compression` also only prints the same private-repository notice; neither target clones anything. The audit revision is the explicit commit `df149494900e079290f35e21cbe4f35c902a9ebb`, and the mother repository currently records no public gitlink for it.

### Compare the same prompt with folding off and on

The [context checks](../llama.cpp-fold/src/llama-context.cpp) require interleaved sliding-window and full attention and a single sequence. Only the Gemma 4 ISWA graph populated Fold capture in this audit. Fold-KV is off by default. Choose a prompt longer than the minimum 256-token exact window and leave room for the response. Set `MODEL` and `PROMPT` to your GGUF and text file paths.

```sh
cli=llama.cpp-fold/build/bin/llama-cli
"$cli" -m "$MODEL" -f "$PROMPT" --single-turn --temp 0 -n 64
"$cli" -m "$MODEL" -f "$PROMPT" --single-turn --temp 0 -n 64 --fold-kv
```

Confirm nonzero captured and folded rows with instrumentation before interpreting output. A successful launch alone says nothing about memory savings or recall.

## Release checks and receipts

The runtime owner should rerun all three witnesses on a corrected pin and record the model, backend and exact revision. Before making any longer-context claim, the toolkit owner should preregister a new comparison on the intended model and verify both features activate. Preserve the original null and link the new evidence from the [research board](../RESEARCH_BOARD.md).

The standalone `audit/fold-rope` repository is a **private archived checkout, not present in this repository**. Its evidence commit is `8b26466f5333caf2587abcab0071040195409938`, with protocol lock `c777ed55950dd50a5954dd6c8e718c2bdbce5052`, C++ pin `df149494900e079290f35e21cbe4f35c902a9ebb` and Python pin `c365f413f1e893261999912e7b8c5b48920c840e`. The bundle is separate from this repository, and the 44-comparison/parity receipts and per-passage rows are **private/unverified in this public checkout**: the hashes below are recorded, but the paired results cannot be independently rederived here. If you have the private audit checkout at the evidence commit, run `python3 -IB verify.py` to recompute the paired results from stored rows; see its `REPLAY.md` for a fresh run.

| Artifact | SHA-256 |
|---|---|
| `fold-rope-audit-20261215.bundle` | `4464fffb9e705dfab2988f5fbb996be3b3b50caeb046408b1dccc62f7d5305a5` |
| `results/main.json` | `042db1350f124a34be5fbd3adaf43d02815c9eccbfc91c39738c38908ff15e54` |
| `audit/parity.json` | `900e22e00a1dfeb59536384a59e40102445a6122c9fe8ac6ad41d6107b1a0798` |

### Related LoheCore/FoldCore gate status

Only **Gates 19C, 19D and 19E** have documented receipts in this checkout. **Gate 19F, 20B, 23A and 23B** (and their receipts) are not publicly verifiable here; their status is **unresolved / on-hold-pending-receipts**, not a verified hold or a verified closure. Do not cite a gate as proven, failed or closed from private model labels alone.
