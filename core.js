(() => {
  "use strict";
  function clean(input, label, max = 120) {
    if (input == null) return "";
    if (typeof input !== "string") throw Error("Check " + label + ".");
    const text = input.trim().replace(/\s+/g, " ");
    if (text.length > max) throw Error("Limit " + label + " to " + max + " characters.");
    return text;
  }

  // Parse decimal strings into scaled integers. Reject extra precision instead of rounding inputs.
  function number(input, label, min, max, decimal = false) {
    const text = clean(input, label);
    if (!text) throw Error("Enter " + label + ".");
    const format = decimal ? /^(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/ : /^\d+$/;
    if (!format.test(text)) throw Error("Use " + (decimal ? "numbers with up to two decimal places" : "whole numbers") + " for " + label + ".");
    const [whole, part = ""] = text.split(".");
    const value = decimal ? Number(whole + part.padEnd(2, "0")) : Number(whole);
    const scale = decimal ? 100 : 1;
    if (value < min * scale || value > max * scale) throw Error("Enter " + label + " between " + min + " and " + max + ".");
    return value;
  }
  const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
  const money = cents => usd.format(cents / 100);
  const count = (n, unit) => n + " " + unit + (n === 1 ? "" : "s");

  function handoff({ open, people, minutes }) {
    const tasks = number(open, "tasks left", 0, 100000);
    const team = number(people, "available people", 1, 10000);
    const perTask = number(minutes, "minutes per task", 1, 1440);
    if (!tasks) return { title: "No tasks left", detail: "No time needed for the listed work.", next: "Confirm the handoff is complete." };
    const base = Math.floor(tasks / team);
    const extra = tasks % team;
    const group = (size, jobs) => (size === 1 ? "1 person" : size + " people") + " × " + count(jobs, "task");
    const split = extra ? group(extra, base + 1) + " · " + group(team - extra, base) + "."
      : count(base, "task") + " per person.";
    return {
      title: count(Math.ceil(tasks / team) * perTask, "minute") + " in parallel",
      detail: split + " Assumes equal task times and a shared start.",
      next: "Check availability, travel and breaks before assigning work."
    };
  }

  function clock(input, label) {
    const time = clean(input, label);
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw Error("Enter " + label + " in 24-hour HH:MM format.");
    return Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
  }
  function windowCheck({ arrival, close, duration }) {
    const end = clock(close, "closing time");
    const left = end - clock(arrival, "arrival time");
    const stay = number(duration, "minutes on site", 1, 1440);
    const margin = left - stay;
    const latest = end - stay;
    const hour = Math.floor(latest / 60);
    const time = (hour % 12 || 12) + ":" + String(latest % 60).padStart(2, "0") + (hour < 12 ? " AM" : " PM");
    const cutoff = latest < 0 ? "This visit cannot fit before closing on the same day."
      : "Arrive by " + time + " to finish at closing, assuming access.";
    const title = left < 0 ? "Arrival " + count(-left, "minute") + " after closing"
      : left === 0 ? "Arrival at closing"
      : margin < 0 ? count(-margin, "minute") + " short"
      : margin === 0 ? "Finish exactly at closing"
      : count(margin, "minute") + " to spare";
    return {
      title,
      detail: cutoff + " Finish margin " + (margin > 0 ? "+" : "") + margin + " min after " + count(stay, "minute") + " on site.",
      next: margin > 0 ? "Confirm access hours before relying on the estimate."
        : "Confirm access or arrange an earlier visit. Allow time for delays."
    };
  }

  function quotes({ a, extrasA, b, extrasB }) {
    const price = (v, label) => number(v, label, 0, 100000000, true);
    const A = price(a, "bid A") + price(extrasA, "extras for A");
    const B = price(b, "bid B") + price(extrasB, "extras for B");
    return {
      title: A === B ? "Known costs are tied" : "Bid " + (A < B ? "A" : "B") + " is " + money(Math.abs(A - B)) + " lower",
      detail: "Bid A " + money(A) + " · Bid B " + money(B) + " including entered extras.",
      next: "Check that both bids cover the same work, exclusions and warranty."
    };
  }

  function scope({ hours, rate, buffer }) {
    const h = number(hours, "hours", 0.01, 10000, true);
    const r = number(rate, "hourly rate", 0.01, 100000, true);
    const pct = number(buffer, "buffer percentage", 0, 100, true);
    // Bounds keep products below Number.MAX_SAFE_INTEGER. Round each line half up to cents.
    const base = Math.floor((h * r + 50) / 100);
    const cushion = Math.floor((base * pct + 5000) / 10000);
    return {
      title: money(base + cushion) + " estimated labor",
      detail: money(base) + " base plus " + money(cushion) + " buffer (" + pct / 100 + "%).",
      next: "List deliverables, acceptance criteria and expenses before quoting."
    };
  }

  function day(input, label) {
    const value = clean(input, label);
    if (!value) return null;
    const parsed = new Date(value + "T00:00:00Z");
    if (!/^\d{4}-\d\d-\d\d$/.test(value) || value.startsWith("0000") || !Number.isFinite(+parsed) || parsed.toISOString().slice(0, 10) !== value)
      throw Error("Enter a valid " + label + " as YYYY-MM-DD.");
    return +parsed;
  }
  function facts({ first, second, verified, asof }) {
    const a = clean(first, "first hours").toLowerCase();
    const b = clean(second, "second hours").toLowerCase();
    const missing = [a, b].some(s => !s || /^(?:unknown|n\/?a|not known|not available|unverified|unsure|tbd|missing|none|\?+|[-–—]+)$/.test(s));
    const from = day(verified, "confirmation date");
    const to = day(asof, "comparison date");
    const age = from === null || to === null ? null : (to - from) / 86400000;
    if (age !== null && age < 0) throw Error("The confirmation date cannot follow the comparison date.");
    const match = !missing && a === b;
    return {
      title: missing ? "Hours unknown" : match ? "Hours match in writing" : "Hours differ. Check both sources.",
      detail: age === null ? "Age unknown. Both dates are needed." : age === 0 ? "Confirmed on the comparison date." : count(age, "day") + " since confirmation.",
      next: match ? "Matching wording does not verify current hours. Confirm exceptions."
        : "Check the current hours with the business and record the source and date."
    };
  }

  function skills({ task, method, result }) {
    function phrase(v, label) {
      const text = clean(v, label).replace(/[.,;:!?]+$/, "").trim();
      if (!text) throw Error("Enter " + label + ".");
      return text;
    }
    const what = phrase(task, "a task");
    const how = phrase(method, "a method");
    const outcome = phrase(result, "a result");
    const join = /^(using|with|by|through|via)\b/i.test(how) ? " " : " using ";
    return {
      title: "Résumé draft",
      detail: "• " + what + join + how + " — " + outcome + ".",
      next: "Verify the outcome and remove confidential details before sharing."
    };
  }

  const modules = { handoff, window: windowCheck, quotes, scope, facts, skills };
  globalThis.FieldCore = Object.freeze({
    run(id, values) {
      if (typeof id !== "string" || !Object.prototype.hasOwnProperty.call(modules, id)) throw Error("Choose a tool.");
      if (!values || typeof values !== "object" || Array.isArray(values)) throw Error("Enter the requested details.");
      return modules[id](values);
    }
  });
})();
