function check(ok, msg) {
  if (!ok) throw new Error(msg);
}
function unique(rows, k) {
  let m = new Map();
  for (const r of rows) {
    let id = r[k];
    check((typeof id !== "string" || id.trim()) && !m.has(id), "Blank or duplicate " + k + " " + id);
    m.set(id, r);
  }
  return m;
}
function bucket(rows, key) {
  let m = new Map();
  for (const r of rows) {
    let k = key(r);
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(r);
  }
  return m;
}
function sum(a, f) {
  return a.reduce((s, x) => s + f(x), 0);
}
export const example = {
  images: [
    { id: "p1", service: "feed", time: 5, offset: 12 },
    { id: "c2", service: "index", time: 6, offset: 8 },
    { id: "c1", service: "index", time: 4, offset: 7 },
  ],
  reads: [
    { image: "c2", producer: "feed", through: 15 },
    { image: "c1", producer: "feed", through: 11 },
  ],
};
// Work in integer units of the finest input decimal. Only round when returning table values.
function decimalScale(values) {
  function parts(value) {
    const [digits, power = "0"] = String(value).split("e");
    const fraction = digits.split(".")[1] || "";
    return [digits.replace(".", ""), Number(power) - fraction.length];
  }
  let scale = 0;
  for (const v of values) scale = Math.max(scale, -parts(v)[1]);
  return {
    units(value) {
      const [digits, power] = parts(value);
      return BigInt(digits) * 10n ** BigInt(power + scale);
    },
    number(value) {
      const result = Number(String(value) + "e-" + scale);
      check(Number.isFinite(result), "Result too large. Rescale the input units.");
      return result;
    },
  };
}
export function analyze({ images, reads }) {
  let by = unique(images, "id"),
    groups = bucket(images, (r) => r.service),
    count = 1;
  check(groups.size > 0 && groups.size <= 100, "Supply 1–100 services");
  for (let v of groups.values()) {
    v.sort((a, b) => b.time - a.time);
    count *= v.length;
  }
  check(count * (reads.length + groups.size) <= 3e6, "Narrow the snapshot window");
  for (let i of images) {
    check(i.service.trim(), "Missing service name for image " + i.id);
    check(Number.isSafeInteger(i.offset) && i.offset >= 0, "Expected a nonnegative integer image offset");
  }
  for (let r of reads) {
    check(by.has(r.image) && groups.has(r.producer), "Check read references");
    check(by.get(r.image).service !== r.producer, "A read must reference another service");
    check(Number.isSafeInteger(r.through) && r.through >= 0, "Expected a nonnegative integer read offset");
  }
  let sets = [...groups.values()],
    best = null,
    oldest = -Infinity,
    total = -Infinity,
    conflicts = [],
    valid = 0;
  const clock = decimalScale(images.map((i) => i.time));
  const exactTime = new Map(images.map((i) => [i.id, clock.units(i.time)]));
  const alternatives = sets.map(() => []);
  function higher(a, b) {
    return !b || a.min > b.min || (a.min === b.min && a.t > b.t);
  }
  for (let n = 0; n < count; n++) {
    let k = n,
      rows = sets.map((s) => {
        let v = s[k % s.length];
        k = Math.floor(k / s.length);
        return v;
      }),
      current = new Map(rows.map((x) => [x.service, x]));
    let ok = true;
    for (let r of reads)
      if (current.get(by.get(r.image).service).id === r.image && current.get(r.producer).offset < r.through) {
        ok = false;
        if (!n) conflicts.push({ ...r, available: current.get(r.producer).offset });
      }
    if (!ok) continue;
    valid++;
    let min = Math.min(...rows.map((r) => r.time)),
      t = rows.reduce((s, r) => s + exactTime.get(r.id), 0n);
    const candidate = { rows, min, t };
    for (let i = 0; i < rows.length; i++) {
      const ranked = alternatives[i];
      if (ranked[0]?.rows[i].id === rows[i].id) {
        if (higher(candidate, ranked[0])) ranked[0] = candidate;
      } else if (higher(candidate, ranked[0])) {
        ranked[1] = ranked[0];
        ranked[0] = candidate;
      } else if (higher(candidate, ranked[1])) ranked[1] = candidate;
    }
    if (min > oldest || (min === oldest && t > total)) {
      best = rows;
      oldest = min;
      total = t;
    }
  }
  return {
    summary: [{ valid, checked: count, status: best ? "candidate" : "unresolved" }],
    selected: best || [],
    newestConflicts: conflicts,
    rollback: (best || []).flatMap((lost, i) => {
      const backup = alternatives[i][1];
      if (!backup) return [];
      return backup.rows.flatMap((next, j) =>
        next.id === best[j].id
          ? []
          : [
              {
                lost: lost.id,
                service: next.service,
                before: best[j].id,
                beforeTime: best[j].time,
                after: next.id,
                afterTime: next.time,
              },
            ],
      );
    }),
    fallbacks: (best || []).map((image, i) => {
      const backup = alternatives[i][1];
      return {
        service: image.service,
        lost: image.id,
        status: backup ? "alternative" : "no valid replacement",
        replacement: backup?.rows[i].id ?? "",
        oldest: backup?.min ?? "",
        set: backup ? JSON.stringify(backup.rows.map((r) => r.id)) : "",
        otherChanges: backup ? backup.rows.filter((r, j) => i !== j && r.id !== best[j].id).length : "",
      };
    }),
  };
}
