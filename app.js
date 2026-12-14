// Jevan Clinics mock-up: small vanilla behaviours, no libraries.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const WA = "2348118076934";
  document.documentElement.classList.add("js");

  // Loader: waits for fonts so nothing jumps; at least 1.3s so the mark finishes, never more than 3s
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  Promise.race([Promise.all([document.fonts.ready, wait(1300)]), wait(3000)]).then(() => document.body.classList.add("is-loaded"));
  if (reduce) document.body.classList.add("is-loaded");

  // Reveal on view
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { rootMargin: "0px 0px -10% 0px" });
  $$(".reveal").forEach((el) => io.observe(el));

  // Nav: glass on scroll + phone menu (Esc closes, focus stays inside)
  const nav = $("#nav"), menuBtn = $(".menu-btn"), menu = $("#menu");
  const setMenu = (open) => {
    nav.classList.toggle("is-open", open);
    menuBtn.setAttribute("aria-expanded", open);
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    if (open) menu.querySelector("a").focus();
  };
  menuBtn.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", (e) => {
    if (!nav.classList.contains("is-open")) return;
    if (e.key === "Escape") { setMenu(false); menuBtn.focus(); }
    if (e.key === "Tab") {
      const f = [menuBtn, ...$$("a", menu)], i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });

  // Rolling clock digits
  const cols = $$(".clock .col");
  cols.forEach((c) => (c.innerHTML = "<b>" + [..."0123456789"].map((d) => `<span>${d}</span>`).join("") + "</b>"));
  const setClock = (hhmm) => cols.forEach((c, i) => (c.firstChild.style.transform = `translateY(-${hhmm[i]}em)`));

  // Sticky step scenes (help, visit)
  const steps = $$("#visit .steps li"), clockNote = $(".clock-note"), visitFrame = $(".visit-frame"), ecg = $(".ecg"), ecgPath = $(".ecg-base"), ecgHead = $(".ecg-head"), ecgLen = ecgPath.getTotalLength();
  const scenes = $$("[data-steps]").map((sec) => ({
    sec, n: +sec.dataset.steps, cur: -1,
    items: $$(".help-list > li, .steps > li", sec),
    imgs: $$(".frame img", sec),
  }));
  const activate = (s, i) => {
    if (i === s.cur) return;
    s.cur = i;
    s.items.forEach((el, k) => el.classList.toggle("is-on", k === i));
    s.imgs.forEach((el, k) => el.classList.toggle("is-on", k === Math.min(i, s.imgs.length - 1)));
    if (s.sec.id === "visit") {
      setClock(steps[i].dataset.time);
      clockNote.textContent = steps[i].dataset.note;
      visitFrame.classList.toggle("chat-on", i === s.n - 1);
    }
  };
  scenes.forEach((s) => activate(s, 0));
  $$(".help-head").forEach((b) => b.addEventListener("click", () => {
    const s = scenes[0], i = +b.dataset.go;
    const top = s.sec.getBoundingClientRect().top + scrollY + (s.sec.offsetHeight - innerHeight) * ((i + 0.5) / s.n);
    scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
    activate(s, i);
  }));

  // Scroll-driven pieces, one rAF per frame
  const prog = (el) => clamp(-el.getBoundingClientRect().top / Math.max(1, el.offsetHeight - innerHeight));
  const set = (el, k, v) => el.style.setProperty(k, v);
  const splits = $$(".split").map((sec) => ({ sec, media: $(".split-media", sec), copy: $(".split-copy", sec) }));
  const brief = $(".brief"), letter = $(".letter"), light = $(".br-light");
  const book = $(".book"), foot = $(".foot"), mark = $(".foot .wordmark");

  const frame = () => {
    ticking = false;
    const vh = innerHeight, small = innerWidth <= 900;
    nav.classList.toggle("is-scrolled", scrollY > 20);

    scenes.forEach((s) => {
      const p = prog(s.sec);
      activate(s, Math.min(s.n - 1, Math.floor(p * s.n)));
      if (s.sec.id === "visit") { // heart trace follows the scroll; the head sits on the tip
        const w = reduce ? 1 : p, pt = ecgPath.getPointAtLength(w * ecgLen);
        set(ecg, "--wp", w.toFixed(4)); ecgHead.setAttribute("cx", pt.x); ecgHead.setAttribute("cy", pt.y);
      }
    });

    // Full-bleed media shrinks into its half, then the copy arrives
    splits.forEach(({ sec, media, copy }) => {
      const p = reduce ? 1 : prog(sec), m = ease(seg(p, 0, 0.6));
      set(media, "--p", m.toFixed(3));
      set(copy, "--c", seg(p, 0.45, 0.75).toFixed(3));
      media.classList.toggle("is-done", m > 0.99);
    });

    // Tri-fold letter: tilt settles, top fold opens, bottom fold opens, then pen marks (timings measured on the reference)
    const p = reduce ? 1 : prog(brief);
    const u = ease(seg(p, 0.05, 0.66)), o1 = ease(seg(p, 0.12, 0.40)), o3 = ease(seg(p, 0.40, 0.60));
    set(letter, "--lx", `${30 - 24 * u}deg`);
    set(letter, "--lz", `${-7 + 5 * u}deg`);
    set(letter, "--ls", (0.9 + 0.1 * u).toFixed(3));
    set(letter, "--ly", `${6 * (1 - u)}vh`);
    set(letter, "--a1", `${-178 + 172 * o1}deg`);
    set(letter, "--a3", `${178 - 173 * o3}deg`);
    set(letter, "--sh1", (Math.sin(Math.PI * o1) * 0.22).toFixed(3));
    set(letter, "--sh3", (Math.sin(Math.PI * o3) * 0.22).toFixed(3));
    set(letter, "--o3", o3.toFixed(3));
    set(letter, "--cd", (1 - seg(p, 0.62, 0.74)).toFixed(3));
    set(letter, "--nd", seg(p, 0.72, 0.84).toFixed(3));
    set(light, "--bl", seg(p, 0, 0.8).toFixed(3));

    // Dark band: the arch flattens as it rises to the top of the screen (as on the reference)
    const bt = book.getBoundingClientRect().top;
    set(book, "--arch", `${((small ? 56 : 140) * clamp((bt - vh * 0.2) / (vh * 0.6))).toFixed(1)}px`); // full arch low on screen, flat once its top reaches the upper fifth

    set(mark, "--p", reduce ? 1 : clamp(1 - (foot.getBoundingClientRect().bottom - vh) / (vh * 0.6)).toFixed(3)); // settles exactly at the page end
  };
  let ticking = false;
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  frame();

  // Booking: three taps, then a prefilled WhatsApp message (front-end only)
  const bk = $("#booker"), stepsEl = $$(".bk-step", bk), dots = $$(".bk-dots li", bk), back = $(".bk-back", bk);
  const reasonEl = $(".bk-reason", bk), err = $("#bk-err");
  let step = 0, reason = "";
  const go = (n) => {
    step = n;
    stepsEl.forEach((el, i) => el.classList.toggle("is-on", i === n));
    dots.forEach((d, i) => d.classList.toggle("is-on", i <= n));
    back.hidden = n === 0 || n === 3;
    if (n === 2) {
      const d = new FormData(bk);
      $("#sum").innerHTML = `<b>${d.get("who")}</b> · ${label(d.get("day"))} · ${d.get("time")}${reason ? ` · ${reason}` : ""}`;
      bk.elements.name.focus({ preventScroll: true });
    }
  };
  back.addEventListener("click", () => go(step - 1));

  // Next six open days (Sunday skipped; hours still to be confirmed)
  const days = [], d0 = new Date();
  for (let d = new Date(d0); days.length < 6;) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0) days.push(new Date(d)); }
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const label = (v) => new Date(v + "T12:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  $("#days").innerHTML = days.map((d, i) => `<label><input type="radio" name="day" value="${iso(d)}"${i ? "" : " checked"}><span>${d.toLocaleDateString("en-GB", { weekday: "short" })}<b>${d.getDate()}</b>${d.toLocaleDateString("en-GB", { month: "short" })}</span></label>`).join("");

  const later = (fn) => setTimeout(fn, reduce ? 0 : 260); // let the tap register before the card moves on
  bk.addEventListener("change", (e) => {
    if (e.target.name === "who") later(() => go(1));
    if (e.target.name === "time") later(() => go(2));
  });

  const setReason = (r) => {
    reason = r;
    reasonEl.hidden = !r;
    $("span", reasonEl).textContent = r ? `About: ${r}` : "";
    if (step === 2) go(2);
  };
  $("button", reasonEl).addEventListener("click", () => setReason(""));

  // ---------- Hero: 3D particle orb that breathes (4s in, 6s out) and morphs with the check-in ----------
  const cv = $(".orb"), cx = cv.getContext("2d"), word = $(".orb-word"), bar = $(".orb-bar");
  const N = innerWidth < 700 ? 1400 : 2400, GA = Math.PI * (3 - Math.sqrt(5));
  // Fibonacci sphere: even points; each also has a "scatter" home so the orb can morph into a loose cloud
  const P = Array.from({ length: N }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / N, r = Math.sqrt(1 - y * y), a = i * GA;
    return { x: Math.cos(a) * r, y, z: Math.sin(a) * r, s: Math.random(), k: Math.random() * 6.283, ox: 0, oy: 0 };
  });
  // Shapes: flat = sinks and settles, spike = restless ridges, scatter = loose cloud
  const MOODS = {
    calm: { flat: 0, spike: 0, scatter: 0, speed: 0.16, warm: 0.5 },
    okay: { flat: 0, spike: 0, scatter: 0, speed: 0.22, warm: 1 },
    heavy: { flat: 0.5, spike: 0, scatter: 0, speed: 0.07, warm: 0.15 },
    edge: { flat: 0, spike: 0.32, scatter: 0.03, speed: 0.45, warm: 0.7 },
    unsure: { flat: 0, spike: 0, scatter: 0.7, speed: 0.12, warm: 0.4 },
  };
  const cur = { ...MOODS.calm };
  let target = MOODS.calm, px = -1e4, py = -1e4, W = 0, mx = 0, my = 0, tmx = 0, tmy = 0, running = false, pulse = 0;
  const t0 = performance.now();
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; cv.width = cv.height = Math.round(W * d); cx.setTransform(d, 0, 0, d, 0, 0); };
  const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(",")})`;
  const DEEP = [30, 62, 50], SAGE = [150, 182, 164], LIME = [214, 234, 72];
  const smooth = (x) => x * x * (3 - 2 * x);
  // 10s cycle: 4s in, 6s out; returns breath 0..1, phase name and phase progress
  const breath = (t) => { const c = t % 10; return c < 4 ? [smooth(c / 4), true, c / 4] : [1 - smooth((c - 4) / 6), false, (c - 4) / 6]; };
  const draw = (now) => {
    const t = (now - t0) / 1000, [B, inh, ph] = reduce ? [0.6, true, 1] : breath(t);
    for (const k in cur) cur[k] += (target[k] - cur[k]) * 0.035;
    mx += (tmx - mx) * 0.05; my += (tmy - my) * 0.05; pulse *= 0.94;
    const c = W / 2, R = W * 0.29 * (0.78 + 0.22 * B + pulse * 0.08);
    const yaw = t * cur.speed + mx * 0.8, pitch = 0.35 + my * 0.5;
    const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    cx.clearRect(0, 0, W, W);
    // soft glow + contact shadow give it weight
    const g = cx.createRadialGradient(c, c, R * 0.1, c, c, R * 1.7);
    g.addColorStop(0, `rgba(223,240,79,${0.14 + 0.16 * B})`); g.addColorStop(1, "rgba(223,240,79,0)");
    cx.fillStyle = g; cx.fillRect(0, 0, W, W);
    cx.fillStyle = "rgba(19,32,27,.08)"; cx.beginPath(); cx.ellipse(c, c + R * 1.32, R * (0.7 + 0.15 * B), R * 0.09, 0, 0, 6.283); cx.fill();
    for (const p of P) {
      const wave = Math.sin(p.x * 3 + t * 0.9) * Math.sin(p.y * 4 - t * 0.7) * Math.cos(p.z * 3 + t * 0.5);
      const ridge = Math.abs(Math.sin(p.y * 9 + t * 3.5) * Math.sin(Math.atan2(p.z, p.x) * 7 + t * 1.8));
      const r = 1 + wave * 0.07 * (0.4 + B) + B * p.s * 0.12 + ridge * cur.spike + p.s * cur.scatter * (0.75 + 0.25 * Math.sin(t * 0.6 + p.k)) + pulse * p.s * 0.25;
      const x = p.x * r, y = p.y * r * (1 - cur.flat * 0.45) + cur.flat * 0.28, z = p.z * r;
      const x1 = x * cyw - z * syw, z1 = x * syw + z * cyw, y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
      const f = 3.2 / (3.2 - z2), dz = clamp((z2 + 1.3) / 2.6);
      cx.globalAlpha = 0.25 + dz * 0.75;
      cx.fillStyle = dz > 0.6 ? mix(SAGE, LIME, clamp((dz - 0.6) * 2.5) * (0.35 + cur.warm * 0.65)) : mix(DEEP, SAGE, dz / 0.6);
      const sz = (1 + dz * 2 + p.s * 0.6) * f;
      // cursor repel: front particles push harder; offsets spring back when the cursor leaves
      let sx = c + x1 * R * f, sy = c + y1 * R * f;
      const dx = sx - px, dy = sy - py, d2 = dx * dx + dy * dy, RR = W * 0.2;
      let tx = 0, ty = 0;
      if (d2 < RR * RR) { const d = Math.sqrt(d2) || 1, push = (1 - d / RR) ** 1.6 * W * 0.2 * (0.5 + dz); tx = (dx / d) * push; ty = (dy / d) * push; }
      p.ox += (tx - p.ox) * 0.18; p.oy += (ty - p.oy) * 0.18;
      sx += p.ox; sy += p.oy;
      cx.fillRect(sx - sz / 2, sy - sz / 2, sz, sz);
    }
    cx.globalAlpha = 1;
    if (!reduce) { word.textContent = inh ? "Breathe in" : "Breathe out"; bar.style.setProperty("--b", (inh ? ph : 1 - ph).toFixed(3)); }
    if (running) requestAnimationFrame(draw);
  };
  size();
  addEventListener("resize", () => { size(); if (!running) draw(performance.now()); });
  if (reduce) { word.textContent = "In for 4, out for 6"; draw(t0); }
  else new IntersectionObserver(([e]) => { const was = running; running = e.isIntersecting; if (running && !was) requestAnimationFrame(draw); }).observe(cv);
  $(".hero").addEventListener("pointermove", (e) => {
    const r = cv.getBoundingClientRect();
    tmx = (e.clientX - r.left) / r.width - 0.5; tmy = (e.clientY - r.top) / r.height - 0.5;
    px = (e.clientX - r.left) * (W / r.width); py = (e.clientY - r.top) * (W / r.height);
  });
  $(".hero").addEventListener("pointerleave", () => { px = py = -1e4; });

  // Check-in: the orb morphs, a short reply, and the feeling carries into booking
  const replies = {
    okay: ["Good. A check-up is still worth it.", ""],
    heavy: ["You don't have to carry it alone.", "Low mood"],
    edge: ["Breathe with the circle a minute. Then talk to us.", "Worry or stress"],
    unsure: ["Not sure is a fine place to start.", "Not sure yet"],
  };
  const reply = $(".reply");
  $$('input[name="feel"]').forEach((r) => r.addEventListener("change", () => {
    const [text, why] = replies[r.value];
    target = MOODS[r.value]; pulse = 1;
    setReason(why);
    reply.classList.add("swap");
    setTimeout(() => { reply.innerHTML = `${text} <a href="#book">Book a visit →</a>`; reply.classList.remove("swap"); }, reduce ? 0 : 220);
  }));

  const rules = {
    name: (v) => (v.trim().length < 2 ? "Please tell us your name." : ""),
    phone: (v) => (v.replace(/\D/g, "").length < 10 ? "Please add a phone number we can reach, e.g. 0803 000 0000." : ""),
  };
  bk.addEventListener("submit", (e) => {
    e.preventDefault();
    const bad = Object.keys(rules).find((k) => {
      const el = bk.elements[k], msg = rules[k](el.value);
      el.setAttribute("aria-invalid", msg ? "true" : "false");
      return msg && (err.textContent = msg);
    });
    if (bad) { bk.elements[bad].focus(); return; }
    err.textContent = "";
    const d = new FormData(bk);
    const msg = [
      "Hello Jevan Clinics, I'd like to book a visit.",
      `Name: ${d.get("name").trim()}`,
      `Phone: ${d.get("phone").trim()}`,
      `For: ${d.get("who")}`,
      `Day: ${label(d.get("day"))}, ${d.get("time")}`,
      reason && `About: ${reason}`,
    ].filter(Boolean).join("\n");
    window.open(`https://wa.me/${WA}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
    go(3);
  });
  $("#bk-again").addEventListener("click", () => { bk.reset(); setReason(""); $$('[name="day"]')[0].checked = true; go(0); });

  // Live clock in Enugu (WAT)
  const now = $("#now");
  const tick = () => (now.textContent = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" }).format(new Date()));
  tick(); setInterval(tick, 15000);
  $("#yr").textContent = new Date().getFullYear();
})();
