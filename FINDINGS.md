# Cache Handoff — frozen study

A state-preserving capacity adapter for the current native Merlin port had fewer post-transition misses than cold reconstruction in32 of 48 authored traces, tied one and lost 15. Across 98,304 post-transition requests per arm, it saved 1,675 misses: 25,427 versus 27,102. NativeLRU had 32,145 misses. This is a complete authored census, not a real-workload or throughput improvement claim.

The losses matter: preserving history is not always the right response to a changed budget or hot set. The app must expose those losses alongside wins. The adapter is a concrete experimental extension of the dynamic-budget question acknowledged in section 6.2, not a new cache eviction algorithm.

The independent checker validates 589,824 native request events, trace identity, hit/lookup agreement, occupancy, queue totals, ghost bounds, per-bin arithmetic and aggregate outcomes. It independently implements 196,608 LRU requests. It does not independently reimplement Merlin. A fresh native run produced 290 result files byte-identical to the first run.

Both Merlin arms reserve a sketch for eight times the larger capacity, outside the data budget. Retention explicitly recomputes queue budgets, removes enough data, demotes excess core to staging, trims ghosts and refreshes the guard. It does not establish production resize correctness, bounded metadata memory, latency, concurrency or performance on the paper's datasets. Unit-size objects, authored phases, one transition and no TTL are intentional limits.
