# Merlin reading record

All 17 pages and 1,316 extracted layout lines read, including references 1–78. The extracted figures and pseudocode were read; rendered figure geometry has not yet been audited.

The paper distinguishes hotness within FIFO-derived epochs and popularity across epochs. The implementation approximates long-term counts with a halving count-min sketch, rather than independent exact epoch maps. Filter/core/staging fractions default to 10/85/5 percent, with a ghost queue and popularity sketch. The implementation's concrete queue accounting must be inspected before an experiment assumes these abstract sizes.

Section 6.2 explicitly leaves dynamically changing memory budgets and the associated threshold readjustment as future work. It also describes tiny/large cache and phase-duration limitations. Section 7.2 acknowledges unpredictable phase changes and sketch false positives as adversarial cases. These are acknowledged boundaries, not newly discovered flaws.

Potential study: bounded elastic-capacity transitions on authored traces using the pinned native implementation. Not frozen: first inspect whether upstream supports resizing and what state is preserved. Do not mutate capacity alone and call the resulting inconsistent state a Merlin result. Do not claim reproduction of its 338-billion-request or multicore/flash experiments.

The primary PDF is acquired from Tamir's author page. Its personal-use copyright notice means no PDF redistribution in the public project. The current libCacheSim release is an implementation lead, not yet identified as the exact paper artifact.
