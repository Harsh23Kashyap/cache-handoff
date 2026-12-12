# Cache Handoff

A native cache experiment and interactive inspector for the dynamic-budget question in *Merlin: An Efficient Adaptive Cache Eviction Algorithm via Fine-Grained Characterization*, OSDI 2026.

[Experiment desk](https://harsh23kashyap.github.io/cache-handoff/) · [Paper](https://www.usenix.org/conference/osdi26/presentation/li-liujia) · [Protocol](PROTOCOL.md) · [Findings](FINDINGS.md)

A state-preserving capacity adapter wins on 32 of 48 authored traces, ties on one and loses on 15 against empty reconstruction at the new capacity. Across 98,304 post-change requests per arm, retention records 25,427 misses, reset 27,102 and native LRU 32,145. These are finite outcomes, not a production or throughput claim.

The desk shows the recorded requests, cumulative misses, resident queues and ghost history for all three arms. Select a trace with a positive difference to examine a retention regression. Export includes the selected native event, cumulative count and study scope.

## Inspect saved evidence

Python 3.12 and Node 22, standard libraries:

```sh
python3 study/check_seals.py
python3 study/check.py
node study/check_site.mjs
python3 -m http.server 4502 --directory website
```

The checker validates all 589,824 native events and independently reproduces 196,608 LRU requests. It checks capacity, trace identity, queue accounting and arithmetic; it does not independently reimplement Merlin. The browser projection checker matches all 589,824 events to the original CSVs. `results/FRESH_REPRODUCTION.json` records a second native run with all 290 files byte-identical. The repeated outputs remain local rather than being duplicated in the repository.

## Rebuild and rerun native code

Requires CMake, a C/C++17 toolchain, pkg-config, GLib and argp. On macOS the missing argp dependency was installed from the official Homebrew `argp-standalone` formula; the first failed configure log remains local and its hash is recorded in `NATIVE_SOURCE.json`. No system library is installed by the acquisition script.

```sh
sh study/acquire_native.sh
python3 study/run.py results/reproduction
python3 study/check.py results/reproduction
```

The script acquires upstream pin `9fb64effd98517b3939f64b1da806be0ade518fa` and builds its library. The experiment includes the unmodified Merlin source under a renamed initializer, so the study-local adapter can access its queue state. The current port is not established as the exact paper artifact. Native compilation was verified on macOS arm64; Linux instructions have not been independently exercised. The upstream tracked tree remained unchanged.

To regenerate presentation projections, run `python3 study/build_site.py`. If inputs change intentionally, rebuild the site's index hash in `website/app.js` and its publication manifest; do not silently rewrite the evidence seal.

## Limits

Unit objects, authored phase changes, one shrink or growth event. Both Merlin arms reserve the same sketch for eight times the larger data capacity, outside the data budget. Queue targets are lazy; the adapter enforces total resident capacity and trims ghost history. No proof of production resize correctness, exact paper reproduction, total-memory control, latency, concurrency, flash endurance or real-workload improvement.

Automated accessibility checks initially reported zero violations in both themes with ten SVG contrast incompletes. Keyboard skip, phone chart panning, controls, export and actual missing-file recovery were checked. The dark chart colors were repaired. Spoken-reader, native 200% zoom and OS reduced-motion checks remain unverified. There is no autoplay.

## Sources

The linked paper is credited to Liujia Li, Jinhao Guo, Yi Fan, Jianyu Wu, Zhenlin Wang, Jie Zhang, Yuval Tamir, Xiaolin Wang, Yingwei Luo and Diyu Zhou. The author PDF is not redistributed. libCacheSim is Apache-2.0 licensed; its Merlin header credits TELOS-syslab/MerlinOSDI26AE commit `10907044ef8ed5360787b1e9a29aebf99c289826`. Upstream source, dependencies and native binaries are acquired locally and excluded from the public artifact. Website visuals and experiment code were authored for this study.
