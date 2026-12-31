import { cumulative, verify } from "./engine.mjs";
const $ = (id) => document.getElementById(id),
  names = {
    retain: "Retain Merlin",
    reset: "Cold reset Merlin",
    lru: "LRU control",
  },
  colors = { retain: "#47658c", reset: "#ae6450", lru: "#6b7b63" };
let index,
  data,
  arm = "retain",
  step = 0,
  serial = 0,
  curves,
  plotSignature = "";
const hash = async (bytes) =>
  Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
async function read(url, expected) {
  const r = await fetch(url, { cache: "no-cache" });
  if (!r.ok) throw Error(`Evidence returned ${r.status}`);
  const bytes = await r.arrayBuffer();
  if ((await hash(bytes)) !== expected) throw Error("Evidence hash mismatch");
  return JSON.parse(new TextDecoder().decode(bytes));
}
function ready(value) {
  $("workspace").hidden = !value;
  $("export").disabled = !value;
  for (const id of [
    "retain",
    "reset",
    "lru",
    "step",
    "previous",
    "next",
    "start",
  ])
    $(id).disabled = !value;
}
function plot() {
  if (!data || !curves) return;
  const width = Math.max(220, $("plot").parentElement.clientWidth),
    height = 300;
  const signature = `${data.case.id}:${width}`;
  const cursorX = 54 + ((width - 24 - 54) * (step + 1)) / 2048;
  if (signature === plotSignature) {
    const cursor = $("plot").querySelector(".cursor");
    cursor.setAttribute("x1", cursorX);
    cursor.setAttribute("x2", cursorX);
    return;
  }
  plotSignature = signature;
  const svg = $("plot"),
    ns = "http://www.w3.org/2000/svg";
  svg.replaceChildren();
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  const max = Math.max(...Object.values(curves).map((x) => x.at(-1)), 1),
    left = 54,
    right = width - 24,
    top = 20,
    bottom = 260;
  const el = (tag, attrs, text) => {
    const e = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (text) e.textContent = text;
    svg.append(e);
    return e;
  };
  for (let i = 0; i <= 4; i++) {
    const y = bottom - ((bottom - top) * i) / 4;
    el("line", { x1: left, y1: y, x2: right, y2: y, class: "grid" });
    el(
      "text",
      { x: 42, y: y + 5, "text-anchor": "end" },
      String(Math.round((max * i) / 4)),
    );
  }
  for (const n of width < 500 ? [0, 1024, 2048] : [0, 512, 1024, 1536, 2048])
    el(
      "text",
      {
        x: left + ((right - left) * n) / 2048,
        y: 290,
        "text-anchor": "middle",
      },
      String(n),
    );
  for (const [a, values] of Object.entries(curves)) {
    const pts = [
      [left, bottom],
      ...values.map((v, i) => [
        left + ((right - left) * (i + 1)) / 2048,
        bottom - ((bottom - top) * v) / max,
      ]),
    ];
    el("polyline", {
      points: pts.map((p) => p.join(",")).join(" "),
      stroke: colors[a],
      "data-arm": a,
      class: "line",
      "stroke-dasharray": a === "reset" ? "8 4" : a === "lru" ? "2 4" : "none",
    });
  }
  const x = left + ((right - left) * (step + 1)) / 2048;
  el("line", { x1: x, x2: x, y1: top, y2: bottom, class: "cursor" });
}
function render() {
  if (!data || $("workspace").hidden) return;
  const c = data.case,
    e = data.arms[arm].events[2048 + step],
    delta = c.arms.retain.post_misses - c.arms.reset.post_misses;
  $("trace-title").textContent =
    `Trace ${c.id} · ${c.initial} → ${c.final} objects · ${c.family.replaceAll("-", " ")}`;
  $("result").textContent =
    delta < 0
      ? `Retention saved ${-delta} post-change misses.`
      : delta > 0
        ? `Cold reset saved ${delta} post-change misses.`
        : "Both Merlin arms recorded the same post-change misses.";
  $("step-label").textContent = `${step + 1} of 2,048`;
  $("step").value = String(step);
  $("step").setAttribute(
    "aria-valuetext",
    `${step + 1} of 2048 post-change requests`,
  );
  $("request-note").textContent =
    `Recorded request ${2048 + step}: object ${e[0]}. The new data budget is ${c.final} objects.`;
  $("policy-title").textContent = names[arm];
  $("hit").textContent =
    `${e[1] ? "Cache hit" : "Cache miss"} · ${curves[arm][step]} misses since handoff · ${e[2]} resident objects.`;
  $("queues").replaceChildren(
    ...[
      ["Filter", e[3]],
      ["Staging", e[4]],
      ["Core", e[5]],
      ["Ghost", e[6]],
    ].map(([name, value]) => {
      const row = document.createElement("div");
      row.className = "queue-row";
      const label = document.createElement("span");
      label.textContent = name;
      const track = document.createElement("div");
      track.className = "track";
      const fill = document.createElement("div");
      fill.className = "fill" + (name === "Ghost" ? " ghost" : "");
      fill.style.width = `${(100 * value) / c.final}%`;
      track.append(fill);
      const number = document.createElement("strong");
      number.textContent = String(value);
      row.append(label, track, number);
      return row;
    }),
  );
  $("queue-note").textContent =
    arm === "lru"
      ? "LRU uses one resident list, shown as Core here. Ghost is metadata and does not hold cached data."
      : `Guard frequency: ${e[7]}. Ghost stores history, not resident data. Each bar uses the new data budget as its scale; queue limits are lazy internal targets.`;
  for (const a of Object.keys(names))
    $(a).setAttribute("aria-pressed", String(a === arm));
  $("previous").disabled = step === 0;
  $("start").disabled = step === 0;
  $("next").disabled = step === 2047;
  $("policy-caption").textContent =
    `After post-change request ${step + 1} of 2,048`;
  $("policy-rows").replaceChildren(
    ...Object.entries(names).map(([key, label]) => {
      const event = data.arms[key].events[2048 + step],
        tr = document.createElement("tr"),
        name = document.createElement("th");
      name.scope = "row";
      name.textContent = label;
      tr.append(name);
      for (const value of [
        event[1] ? "Hit" : "Miss",
        curves[key][step],
        event[2],
        event[6],
      ]) {
        const td = document.createElement("td");
        td.textContent = String(value);
        tr.append(td);
      }
      return tr;
    }),
  );
  plot();
}
async function load(focusTarget) {
  const current = ++serial;
  ready(false);
  data = undefined;
  curves = undefined;
  plotSignature = "";
  if ($("retry").getAttribute("aria-disabled") !== "true") $("retry").hidden = true;
  $("status").textContent = "Checking native event evidence…";
  try {
    const entry = index.cases[Number($("trace").value)],
      next = await read(entry.file, entry.sha256);
    if (!validTrace(next, entry)) throw Error("Incomplete trace shape");
    verify(next);
    if (current !== serial) return;
    data = next;
    curves = Object.fromEntries(
      Object.keys(names).map((a) => [a, cumulative(data.arms[a].events)]),
    );
    step = 0;
    arm = "retain";
    ready(true);
    render();
    focusTarget?.focus({ preventScroll: true });
    $("status").textContent =
      `Trace ${data.case.id} of 48 · 12,288 recorded events verified.`;
  } catch (e) {
    if (current !== serial) return;
    $("status").textContent =
      `Cannot open trace: ${e.message}. The inspector and export are unavailable.`;
    $("retry").hidden = false;
  }
}
for (const a of Object.keys(names))
  $(a).onclick = () => {
    if (!data || $("workspace").hidden) return;
    arm = a;
    render();
  };
$("step").oninput = () => {
  if (!data || $("workspace").hidden) return;
  step = Number($("step").value);
  render();
};
$("previous").onclick = () => {
  if (!data || $("workspace").hidden) return;
  step = Math.max(0, step - 1);
  render();
};
$("next").onclick = () => {
  if (!data || $("workspace").hidden) return;
  step = Math.min(2047, step + 1);
  render();
};
$("start").onclick = () => {
  if (!data || $("workspace").hidden) return;
  step = 0;
  render();
};
$("trace").onchange = () => load($("trace"));
$("retry").onclick = async () => {
  const retry = $("retry");
  if (retry.getAttribute("aria-disabled") === "true") return;
  retry.setAttribute("aria-disabled", "true");
  try {
    if (index) await load();
    else await start();
    if (data) {
      if (document.activeElement === retry) $("trace").focus();
      retry.hidden = true;
    }
  } finally {
    retry.removeAttribute("aria-disabled");
  }
};
$("theme").onclick = () => {
  $("theme").textContent = document.body.classList.toggle("dark")
    ? "Light view"
    : "Dark view";
};
$("export").onclick = () => {
  if (!data || $("export").disabled || $("workspace").hidden) return;
  const record = {
    study: "Cache Handoff",
    scope:
      "Authored traces, unit objects, one capacity transition; no throughput or production-memory claim",
    trace: data.case,
    policy: arm,
    post_request: step + 1,
    native_step: 2048 + step,
    columns: data.columns,
    event: data.arms[arm].events[2048 + step],
    cumulative_misses: curves[arm][step],
    source: location.href,
  };
  const url = URL.createObjectURL(
      new Blob([JSON.stringify(record, null, 2) + "\n"], {
        type: "application/json",
      }),
    ),
    a = document.createElement("a");
  a.href = url;
  a.download = `cache-handoff-trace-${data.case.id}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
async function start(focusTarget) {
  try {
    index = await read(
      "index.json",
      "c4f1461c5b04fa4aade52634681974228cbac7948757fd3b691d19faa7bc3ef1",
    );
    $("trace").replaceChildren(
      ...index.cases.map(
        (c, i) =>
          new Option(
            `${c.id}. ${c.initial} → ${c.final} · ${c.family.replaceAll("-", " ")}`,
            String(i),
          ),
      ),
    );
    $("trace").disabled = false;
    $("all-traces").replaceChildren(
      ...index.cases.map((c, i) => {
        const b = document.createElement("button");
        b.textContent = `${c.difference > 0 ? "+" : ""}${c.difference}`;
        b.setAttribute(
          "aria-label",
          `Trace ${c.id}, retention minus reset misses ${c.difference}`,
        );
        const small = document.createElement("small");
        small.textContent = `Trace ${c.id}`;
        b.append(small);
        b.onclick = () => {
          $("trace").value = String(i);
          load(b);
        };
        return b;
      }),
    );
    await load(focusTarget);
  } catch (e) {
    $("status").textContent = `Cannot load evidence index: ${e.message}`;
    $("retry").hidden = false;
  }
}
function validTrace(value, entry) {
  return (
    value?.case?.id === entry.id &&
    [value.case.initial, value.case.final].every(
      (n) => Number.isInteger(n) && n > 0,
    ) &&
    Object.keys(names).every(
      (a) =>
        Array.isArray(value.arms?.[a]?.events) &&
        value.arms[a].events.length === 4096 &&
        value.arms[a].events.every(
          (e) =>
            Array.isArray(e) &&
            e.length === 8 &&
            e.every(Number.isFinite) &&
            [0, 1].includes(e[1]) &&
            e.slice(2).every((n) => Number.isInteger(n) && n >= 0),
        ),
    )
  );
}
new ResizeObserver(() => {
  if (data && !$("workspace").hidden) plot();
}).observe($("plot").parentElement);
start();
