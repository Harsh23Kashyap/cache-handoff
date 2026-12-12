# Elastic-cache handoff — prospective protocol

## Basis and source
Merlin, OSDI 2026, all17pages/1316layoutlines read through references1–78; rendered pages8/10 inspected. Section6.2 leaves changing capacity and threshold readjustment as future work. No claim of discovering that boundary. Current libCacheSim port pin9fb64effd98517b3939f64b1da806be0ade518fa, whose Merlin header attributes artifact commit10907044ef8ed5360787b1e9a29aebf99c289826. This is a current port, not established as the exact paper artifact. Native Merlin implementation710lines read toEOF; cache_get_base and relatedFIFO/CBF/interfaces inspected selectively.

## Question and extension
Can an explicit state-preserving capacity adapter reduce post-transition misses relative to cold reconstruction, and where does preserved history hurt when the hot set changes?

The upstream API has no resizing hook for Merlin. Study-local adapter recomputes all four queue budgets by the same rules as initialization, changes outer and inner capacity fields, evicts using upstream semantics until occupied bytes fit, demotes excess core objects to staging, trims ghosts, then refreshes the guard. The sketch is preallocated identically for max(initial,final) and not resized at the transition. This retains an extra metadata reservation outside the data budget. No claim of general elastic memory support or production correctness.

## Frozen census
48 authored traces: initial capacities64/128 objects × half/double changes × stable hot set/replaced hot set/512-request unique scan burst ×4seeds. All unit-size objects, no metadata charge,4096requests; transition before request2048. Generator and complete traces are committed before scoring.85percent hot accesses and15percent unique scans except the full scan burst; hot-set size initial/2. No trace-derived parameter selection.

Arms: native Merlin with state-preserving adapter; native Merlin reconstructed empty at transition with identical new capacity and sketch reservation; native LRU with capacity change and eviction. Each arm sees the identical frozen requests. Merlin defaults except sketch-scale8; the actual sketch initialized for8*max(initial,final) entries on both arms. No future requests are replayed into a new cache.

Primary: post-transition misses, retain minus reset, over2048requests. Report all48 differences, wins/ties/losses, total and mean, plus normal pre-transition agreement. Secondary fixed256-request post bins and retain versusLRU. No population inference or throughput claim; capacity change is authored and known to the adapter.

## Integrity and validation
Native events record hit, independent pre-get resident lookup, total and queue occupancy, capacity and guard. Assert fit after transition/every request, nonnegative cumulative populations, queue accounting, ghost limit and hit/lookupagreement. Independent Python checker validates every event against trace, capacities, occupancy/accounting and aggregates; separately reimplements LRU for every request. It does not independently reimplement Merlin; state-machine correctness outside those invariants is not established. Fresh native run must reproduce event CSVs and aggregate files byte for byte. Preserve first failures; no tuning or selecting traces after results.

## Scope
No reproduction of the paper's eleven datasets, multicore speed, flash writes or338billionrequestevaluation. Not an improved eviction algorithm or universal recommendation to preserve history. The demonstrator will expose both wins and regressions, the cold-start cost, a per-request timeline and source-bound exports. No messages sent.
