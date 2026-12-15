// =====================================================================
//  Dibujos de los ejercicios (figura de palitos + máquina)
//  Ángulos: 0 = abajo, 90 = adelante (derecha), 180 = arriba, -90 = atrás
// =====================================================================
const Pose = (() => {
  const L = { torso: 36, head: 11, ua: 22, fa: 21, th: 27, sh: 27 };
  const rad = a => (a * Math.PI) / 180;
  const go = (p, a, len) => [p[0] + Math.sin(rad(a)) * len, p[1] + Math.cos(rad(a)) * len];
  const ln = (a, b, cls = "b") => `<line class="${cls}" x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}"/>`;

  // Figura de perfil, mirando a la derecha
  function side(o) {
    const hip = o.hip, sh = go(hip, o.t, L.torso), head = go(sh, o.t, L.head + 2);
    const el = go(sh, o.ua, L.ua), ha = go(el, o.fa, L.fa);
    const kn = go(hip, o.th, L.th), ft = go(kn, o.sh, L.sh);
    let s = "";
    if (o.ua2 !== undefined) { const el2 = go(sh, o.ua2, L.ua), ha2 = go(el2, o.fa2, L.fa); s += ln(sh, el2, "b back") + ln(el2, ha2, "b back"); }
    s += ln(hip, kn) + ln(kn, ft) + ln(hip, sh) + ln(sh, el) + ln(el, ha);
    s += `<circle class="head" cx="${head[0].toFixed(1)}" cy="${head[1].toFixed(1)}" r="9"/>`;
    return { svg: s, hip, sh, el, ha, kn, ft, head };
  }
  // Figura de frente (simétrica)
  function front(o) {
    const cx = o.x, top = o.y, sh = 16;
    const neck = [cx, top + 20], hipC = [cx, top + 20 + L.torso];
    const lS = [cx - sh, top + 24], rS = [cx + sh, top + 24];
    const lE = go(lS, -o.ua, L.ua), rE = go(rS, o.ua, L.ua);
    const lH = go(lE, -o.fa, L.fa), rH = go(rE, o.fa, L.fa);
    const lK = [cx - 8, hipC[1] + L.th], rK = [cx + 8, hipC[1] + L.th];
    const lF = [cx - 10, lK[1] + L.sh], rF = [cx + 10, rK[1] + L.sh];
    let s = ln(neck, hipC) + ln(lS, rS) + ln(lS, lE) + ln(lE, lH) + ln(rS, rE) + ln(rE, rH);
    s += ln([cx - 6, hipC[1]], lK) + ln(lK, lF) + ln([cx + 6, hipC[1]], rK) + ln(rK, rF);
    s += `<circle class="head" cx="${cx}" cy="${top + 8}" r="9"/>`;
    return { svg: s, lH, rH };
  }
  const db = (p, r = 0) => `<g transform="translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) rotate(${r})"><rect class="eq" x="-9" y="-2.5" width="18" height="5" rx="2"/><rect class="eqd" x="-11" y="-6" width="5" height="12" rx="1.5"/><rect class="eqd" x="6" y="-6" width="5" height="12" rx="1.5"/></g>`;
  const cable = (a, b) => `<line class="cable" x1="${a[0]}" y1="${a[1]}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}"/><circle class="eqd" cx="${a[0]}" cy="${a[1]}" r="5"/>`;
  const rect = (x, y, w, h, r = 3, cls = "eq") => `<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
  const line = (x1, y1, x2, y2, cls = "eqline") => `<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  const arrow = (x1, y1, x2, y2) => `<line class="arrow" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" marker-end="url(#ah)"/>`;
  const floor = line(10, 142, 210, 142, "floor");

  const P = {
    hack() {
      const f = side({ hip: [100, 98], t: 200, ua: 30, fa: 160, th: 75, sh: -18 });
      return line(66, 30, 96, 112, "pad") + line(104, 128, 136, 136, "pad") + floor + f.svg + rect(f.ha[0] - 5, f.ha[1] - 5, 10, 10, 2, "eqd") + arrow(150, 112, 150, 72);
    },
    prensa() {
      const f = side({ hip: [70, 118], t: 230, ua: 10, fa: 30, th: 120, sh: 95 });
      return line(40, 92, 66, 126, "pad") + line(62, 126, 96, 126, "pad") + line(f.ft[0] + 3, f.ft[1] - 22, f.ft[0] + 10, f.ft[1] + 16, "pad") + floor + f.svg + arrow(150, 112, 182, 86);
    },
    femoral() {
      const f = side({ hip: [118, 100], t: -90, ua: 10, fa: 60, th: 90, sh: 200 });
      return rect(56, 106, 104, 8, 3) + line(108, 114, 108, 142, "eqline") + floor + f.svg + `<circle class="eqd" cx="${(f.kn[0] + 22).toFixed(1)}" cy="${(f.kn[1] - 8).toFixed(1)}" r="6"/>` + arrow(178, 104, 160, 70);
    },
    extension() {
      const f = side({ hip: [92, 100], t: 190, ua: 0, fa: 30, th: 90, sh: 78 });
      return rect(76, 105, 48, 8, 3) + line(80, 60, 84, 108, "pad") + line(100, 113, 100, 142, "eqline") + floor + f.svg + `<circle class="eqd" cx="${f.ft[0].toFixed(1)}" cy="${(f.ft[1] + 6).toFixed(1)}" r="6"/>` + arrow(165, 136, 172, 104);
    },
    gemelo() {
      const f = side({ hip: [104, 72], t: 180, ua: 0, fa: 0, th: 0, sh: 0 });
      return rect(100, 128, 40, 14, 3) + floor + f.svg + line(f.ft[0], f.ft[1], f.ft[0] + 12, f.ft[1] + 2, "b") + db([f.ha[0], f.ha[1] + 4], 90) + arrow(150, 120, 150, 92);
    },
    plancha() {
      const f = side({ hip: [86, 117], t: 97, ua: 0, fa: 90, th: -80, sh: -84 });
      return floor + f.svg + arrow(86, 96, 86, 108);
    },
    inclinado() {
      const f = side({ hip: [88, 110], t: 235, ua: 165, fa: 185, th: 90, sh: 0 });
      return line(50, 70, 90, 116, "pad") + line(78, 116, 104, 116, "pad") + line(90, 116, 90, 142, "eqline") + floor + f.svg + db(f.ha, 0) + arrow(140, 70, 140, 36);
    },
    militar() {
      const f = front({ x: 110, y: 32, ua: 125, fa: 172 });
      return floor + f.svg + db(f.lH, 0) + db(f.rH, 0) + arrow(176, 70, 176, 36);
    },
    aperturas() {
      const f = front({ x: 110, y: 28, ua: 100, fa: 70 });
      return rect(92, 98, 36, 8, 3) + floor + f.svg + rect(f.lH[0] - 4, f.lH[1] - 9, 8, 18, 2, "eqd") + rect(f.rH[0] - 4, f.rH[1] - 9, 8, 18, 2, "eqd") + arrow(40, 70, 70, 66) + arrow(180, 70, 150, 66);
    },
    laterales() {
      const f = front({ x: 110, y: 26, ua: 95, fa: 90 });
      return floor + f.svg + db(f.lH, 90) + db(f.rH, 90) + arrow(52, 96, 52, 64) + arrow(168, 96, 168, 64);
    },
    triceps() {
      const f = side({ hip: [100, 76], t: 168, ua: 12, fa: 45, th: 0, sh: 0 });
      return line(f.ha[0] + 6, 10, f.ha[0] + 6, 4, "eqline") + cable([f.ha[0] + 6, 10], f.ha) + rect(f.ha[0] - 8, f.ha[1] - 2, 16, 5, 2, "eqd") + floor + f.svg + arrow(150, 66, 150, 104);
    },
    trinuca() {
      const f = front({ x: 110, y: 32, ua: 158, fa: -35 });
      return floor + f.svg + db([110, 26], 90) + arrow(170, 50, 170, 18);
    },
    jalon() {
      const f = side({ hip: [100, 102], t: 186, ua: 165, fa: 178, th: 90, sh: 0 });
      return rect(84, 107, 36, 8, 3) + line(100, 115, 100, 142, "eqline") + rect(118, 90, 14, 8, 3, "eqd") + floor + cable([f.ha[0], 6], f.ha) + line(f.ha[0] - 24, f.ha[1], f.ha[0] + 24, f.ha[1], "bar") + f.svg + arrow(160, 30, 160, 66);
    },
    remo() {
      const f = side({ hip: [84, 104], t: 182, ua: -35, fa: 85, th: 82, sh: 60 });
      return rect(64, 109, 44, 8, 3) + line(140, 110, 148, 140, "pad") + floor + cable([196, f.ha[1]], f.ha) + rect(f.ha[0] - 3, f.ha[1] - 7, 6, 14, 2, "eqd") + f.svg + arrow(176, f.ha[1] - 16, 146, f.ha[1] - 16);
    },
    facepull() {
      const f = side({ hip: [96, 78], t: 182, ua: 100, fa: 210, th: 0, sh: 0 });
      return floor + cable([200, f.ha[1]], f.ha) + f.svg + arrow(184, f.ha[1] - 14, 150, f.ha[1] - 14);
    },
    curl() {
      const f = side({ hip: [104, 76], t: 180, ua: 14, fa: 150, th: 0, sh: 0 });
      return floor + f.svg + db(f.ha, 90) + arrow(150, 100, 150, 66);
    },
    pressmaquina() {
      const f = side({ hip: [86, 102], t: 186, ua: 80, fa: 92, th: 90, sh: 0 });
      return rect(70, 107, 36, 8, 3) + line(70, 56, 74, 110, "pad") + line(86, 115, 86, 142, "eqline") + floor + rect(f.ha[0], f.ha[1] - 8, 6, 16, 2, "eqd") + f.svg + arrow(150, f.ha[1] - 16, 186, f.ha[1] - 16);
    },
    remomancuerna() {
      const f = side({ hip: [70, 88], t: 98, ua: 0, fa: 0, ua2: -30, fa2: 40, th: 0, sh: 0 });
      return rect(84, 112, 70, 8, 3) + line(110, 120, 110, 142, "eqline") + floor + f.svg + db(go(go(f.sh, -30, L.ua), 40, L.fa), 90) + arrow(170, 120, 170, 86);
    },
    pallof() {
      const f = side({ hip: [96, 78], t: 180, ua: 80, fa: 90, th: 0, sh: 0 });
      return floor + cable([200, f.ha[1] + 10], f.ha) + f.svg + rect(f.ha[0] - 3, f.ha[1] - 6, 6, 12, 2, "eqd") + arrow(110, 40, 150, 40);
    },
  };

  function svg(name) {
    const body = (P[name] || P.curl)();
    return `<svg class="pose" viewBox="0 0 220 150" role="img" aria-label="Dibujo del ejercicio"><defs><marker id="ah" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" class="ahp"/></marker></defs>${body}</svg>`;
  }
  return { svg, names: Object.keys(P) };
})();
