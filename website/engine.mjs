export function cumulative(events) {
  let misses = 0;
  return events.slice(2048).map((row) => (misses += 1 - row[1]));
}
export function verify(data) {
  for (const name of ["retain", "reset", "lru"]) {
    const a = data.arms[name];
    if (a.events.length !== 4096) throw Error("Incomplete native events");
    const misses = cumulative(a.events);
    if (misses.at(-1) !== a.summary.post_misses)
      throw Error("Recorded total differs from native events");
    for (let b = 0; b < 8; b++) {
      const value = misses[(b + 1) * 256 - 1] - (b ? misses[b * 256 - 1] : 0);
      if (value !== a.summary.bins[b])
        throw Error("Recorded bin differs from native events");
    }
    for (let i = 0; i < 4096; i++) {
      const e = a.events[i],
        cap = i < 2048 ? data.case.initial : data.case.final;
      if (e[2] > cap || e[2] !== e[3] + e[4] + e[5])
        throw Error("Invalid recorded occupancy");
    }
  }
  return true;
}
