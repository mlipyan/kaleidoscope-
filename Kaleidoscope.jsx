import { useState, useRef, useEffect } from "react";

const TAU = Math.PI * 2;
const SEGS = 8;

const STYLES = {
  miro: {
    label: "Miró", bg: [48,25,92], pageBg: "#f5f0e6", accent: "#c43030",
    palette: [[0,85,50],[220,90,45],[50,95,55],[140,75,35],[0,0,8],[25,90,55],[320,70,45]],
    outlines: true, outlineColor: [0,0,8], blur: false,
    shapes: [0,1,2,3,4,5],
  },
  monet: {
    label: "Monet", bg: [210,30,85], pageBg: "#e8eef5", accent: "#7a9ec4",
    palette: [[210,45,70],[170,40,65],[280,30,75],[45,50,80],[140,35,60],[330,35,78],[195,50,55]],
    outlines: false, outlineColor: null, blur: true,
    shapes: [6,7,8,4],
  },
  picasso: {
    label: "Picasso", bg: [35,20,88], pageBg: "#eee8dd", accent: "#8b6d4a",
    palette: [[220,50,40],[0,65,45],[45,70,55],[30,30,30],[200,40,55],[350,55,50],[0,0,20]],
    outlines: true, outlineColor: [0,0,12], blur: false,
    shapes: [9,10,11,12,4],
  },
};

function makeEl(style) {
  const sh = STYLES[style].shapes;
  const kind = sh[Math.floor(Math.random() * sh.length)];
  return {
    dist: 5 + Math.random() * 30, driftSpd: 12 + Math.random() * 25,
    baseAngle: Math.random() * (TAU / (SEGS * 2)),
    size: kind === 4 ? 5 + Math.random() * 8 : 14 + Math.random() * 25,
    kind, palIdx: Math.floor(Math.random() * 7),
    lobes: 2 + Math.floor(Math.random() * 4),
    starPts: Math.random() < 0.5 ? 4 : 5,
    orbitSpd: (0.03 + Math.random() * 0.15) * (Math.random() < 0.5 ? 1 : -1),
    rotSpd: (0.08 + Math.random() * 0.4) * (Math.random() < 0.5 ? 1 : -1),
    pulseRate: 0.5 + Math.random() * 2, lineW: 2 + Math.random() * 2.5,
    hasOutline: Math.random() > 0.2, born: -Math.random() * 8,
    stretch: 0.5 + Math.random() * 1,
  };
}

export default function Kaleidoscope() {
  const canvasRef = useRef(null);
  const [speed, setSpeed] = useState(50);
  const [paused, setPaused] = useState(false);
  const [style, setStyle] = useState("miro");
  const st = useRef({ t: 0, spd: 50, p: false, press: null, hueAccum: 0, els: [], style: "miro" });

  if (st.current.els.length === 0) {
    for (let i = 0; i < 14; i++) st.current.els.push(makeEl("miro"));
  }

  useEffect(() => { st.current.spd = speed; }, [speed]);
  useEffect(() => { st.current.p = paused; }, [paused]);
  useEffect(() => {
    st.current.style = style;
    st.current.els = [];
    for (let i = 0; i < 14; i++) st.current.els.push(makeEl(style));
  }, [style]);

  useEffect(() => {
    const c = canvasRef.current;
    const ctx = c.getContext("2d");
    let raf, last = performance.now();

    const resize = () => {
      const s = Math.min(window.innerWidth * 0.9, window.innerHeight * 0.6, 580);
      c.width = s; c.height = s;
    };
    resize();
    window.addEventListener("resize", resize);

    const getPos = (e) => {
      const rect = c.getBoundingClientRect();
      const sx = c.width / rect.width, sy = c.height / rect.height;
      const touch = e.touches ? e.touches[0] : e;
      return {
        x: (touch.clientX - rect.left) * sx - c.width / 2,
        y: (touch.clientY - rect.top) * sy - c.height / 2,
      };
    };
    const onDown = (e) => {
      e.preventDefault();
      const { x, y } = getPos(e);
      if (Math.sqrt(x * x + y * y) < c.width / 2)
        st.current.press = { x, y, start: st.current.t, active: true };
    };
    const onUp = () => { if (st.current.press) st.current.press.active = false; };
    const onMove = (e) => {
      if (st.current.press && st.current.press.active) {
        const { x, y } = getPos(e);
        st.current.press.x = x; st.current.press.y = y;
      }
    };
    c.addEventListener("mousedown", onDown);
    c.addEventListener("touchstart", onDown, { passive: false });
    window.addEventListener("mouseup", onUp);
    window.addEventListener("touchend", onUp);
    c.addEventListener("mousemove", onMove);
    c.addEventListener("touchmove", onMove, { passive: false });

    const hsl = (h, s, l, a) => "hsla(" + h + "," + s + "%," + l + "%," + (a === undefined ? 1 : a) + ")";

    // === MIRO ===
    const drawBlob = (sz, lobes, phase, fill, stroke, lw) => {
      ctx.beginPath();
      for (let i = 0; i <= 100; i++) { const a = (TAU/100)*i, r = sz*(0.7+0.3*Math.sin(a*lobes+phase)); i===0 ? ctx.moveTo(Math.cos(a)*r, Math.sin(a)*r) : ctx.lineTo(Math.cos(a)*r, Math.sin(a)*r); }
      ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    };
    const drawStar = (sz, pts, fill, stroke, lw) => {
      ctx.beginPath();
      for (let i = 0; i < pts*2; i++) { const a = (TAU/(pts*2))*i, r = i%2===0 ? sz : sz*0.35; i===0 ? ctx.moveTo(Math.cos(a)*r, Math.sin(a)*r) : ctx.lineTo(Math.cos(a)*r, Math.sin(a)*r); }
      ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    };
    const drawCrescent = (sz, fill, stroke, lw) => {
      ctx.beginPath(); ctx.arc(0,0,sz,0.4,TAU-0.4); ctx.arc(sz*0.4,0,sz*0.75,TAU-0.3,0.3,true); ctx.closePath();
      ctx.fillStyle = fill; ctx.fill();
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    };
    const drawEye = (sz, fill, stroke, lw) => {
      ctx.beginPath(); ctx.ellipse(0,0,sz,sz*0.5,0,0,TAU); ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
      ctx.beginPath(); ctx.arc(0,0,sz*0.3,0,TAU); ctx.fillStyle = hsl(0,0,5); ctx.fill();
      ctx.beginPath(); ctx.arc(sz*0.1,-sz*0.08,sz*0.1,0,TAU); ctx.fillStyle = hsl(0,0,95); ctx.fill();
    };
    const drawDot = (sz, fill, stroke, lw) => {
      ctx.beginPath(); ctx.arc(0,0,sz,0,TAU); ctx.fillStyle = fill; ctx.fill();
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    };
    const drawWisp = (sz, t2, fill, stroke, lw) => {
      ctx.beginPath(); ctx.moveTo(0,0);
      for (let i = 1; i <= 5; i++) ctx.lineTo((sz/5)*i, Math.sin(t2*2+i*1.5)*sz*0.2);
      ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke();
      ctx.beginPath(); ctx.arc(sz, Math.sin(t2*2+7.5)*sz*0.2, sz*0.08, 0, TAU); ctx.fillStyle = fill; ctx.fill();
    };
    // === MONET ===
    const drawPetal = (sz, fill, stretch) => {
      ctx.beginPath(); ctx.ellipse(0,0,sz,sz*stretch*0.4,0,0,TAU); ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
    };
    const drawBrushstroke = (sz, t2, fill, lw) => {
      ctx.beginPath(); ctx.moveTo(-sz,0);
      ctx.bezierCurveTo(-sz*0.5,-sz*0.6,sz*0.5,sz*(0.3+0.2*Math.sin(t2)),sz,sz*0.1);
      ctx.strokeStyle = fill; ctx.lineWidth = lw*2; ctx.lineCap = "round"; ctx.stroke();
    };
    const drawCloud = (sz, fill) => {
      ctx.beginPath();
      for (let i = 0; i <= 80; i++) { const a = (TAU/80)*i, r = sz*(0.6+0.2*Math.sin(a*3)+0.15*Math.cos(a*5)); i===0 ? ctx.moveTo(Math.cos(a)*r, Math.sin(a)*r) : ctx.lineTo(Math.cos(a)*r, Math.sin(a)*r); }
      ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
    };
    // === PICASSO ===
    const drawCuboid = (sz, fill, stroke, lw) => {
      const pts = [[-sz,-sz*0.7],[sz*0.8,-sz],[sz,sz*0.6],[-sz*0.3,sz*0.9]];
      ctx.beginPath(); pts.forEach((p,i) => i===0 ? ctx.moveTo(p[0],p[1]) : ctx.lineTo(p[0],p[1])); ctx.closePath();
      ctx.fillStyle = fill; ctx.fill();
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(pts[0][0],pts[0][1]); ctx.lineTo(pts[2][0],pts[2][1]);
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw*0.5; ctx.stroke(); }
    };
    const drawTriangle = (sz, fill, stroke, lw) => {
      ctx.beginPath();
      for (let i = 0; i < 3; i++) { const a = (TAU/3)*i-Math.PI/2; i===0 ? ctx.moveTo(Math.cos(a)*sz, Math.sin(a)*sz) : ctx.lineTo(Math.cos(a)*sz, Math.sin(a)*sz); }
      ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    };
    const drawTrapezoid = (sz, fill, stroke, lw) => {
      ctx.beginPath(); ctx.moveTo(-sz*0.6,-sz*0.7); ctx.lineTo(sz*0.6,-sz*0.8); ctx.lineTo(sz,sz*0.7); ctx.lineTo(-sz,sz*0.6); ctx.closePath();
      ctx.fillStyle = fill; ctx.fill();
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    };
    const drawAngularFace = (sz, fill, stroke, lw) => {
      ctx.beginPath(); ctx.ellipse(0,0,sz*0.8,sz,0,0,TAU); ctx.closePath();
      ctx.fillStyle = fill; ctx.fill();
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
      const oc = stroke || hsl(0,0,12);
      ctx.beginPath(); ctx.moveTo(-sz*0.3,-sz*0.1); ctx.lineTo(0,-sz*0.4); ctx.lineTo(sz*0.15,-sz*0.05); ctx.closePath(); ctx.strokeStyle = oc; ctx.lineWidth = lw*0.7; ctx.stroke();
      ctx.beginPath(); ctx.arc(-sz*0.25,-sz*0.25,sz*0.12,0,TAU); ctx.fillStyle = hsl(0,0,95); ctx.fill();
      ctx.beginPath(); ctx.rect(sz*0.1,-sz*0.35,sz*0.2,sz*0.15); ctx.fillStyle = hsl(0,0,95); ctx.fill(); ctx.strokeStyle = oc; ctx.lineWidth = lw*0.5; ctx.stroke();
    };

    const drawShape = (kind, sz, t, el, fill, stroke, lw) => {
      if (kind === 0) drawBlob(sz, el.lobes, t*0.8, fill, stroke, lw);
      else if (kind === 1) drawStar(sz, el.starPts, fill, stroke, lw);
      else if (kind === 2) drawCrescent(sz*0.8, fill, stroke, lw);
      else if (kind === 3) drawEye(sz*0.7, fill, stroke, lw);
      else if (kind === 4) drawDot(sz, fill, stroke, lw);
      else if (kind === 5) drawWisp(sz*1.5, t, fill, stroke || hsl(0,0,8), lw*0.7);
      else if (kind === 6) drawPetal(sz, fill, el.stretch);
      else if (kind === 7) drawBrushstroke(sz, t, fill, lw);
      else if (kind === 8) drawCloud(sz, fill);
      else if (kind === 9) drawCuboid(sz, fill, stroke, lw);
      else if (kind === 10) drawTriangle(sz, fill, stroke, lw);
      else if (kind === 11) drawTrapezoid(sz, fill, stroke, lw);
      else if (kind === 12) drawAngularFace(sz, fill, stroke, lw);
    };

    const animate = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const s = st.current;
      if (!s.p) s.t += dt * (s.spd / 50);
      const t = s.t;
      const curStyle = STYLES[s.style];
      const w = c.width, h2 = c.height;
      const cxC = w/2, cyC = h2/2, R = cxC-2, sc = R/310, maxD = 310;

      let pressDur = 0, pressGlow = 0;
      if (s.press && s.press.active) {
        pressDur = t - s.press.start;
        s.hueAccum += dt * 35 * (s.spd / 50);
        pressGlow = Math.min(pressDur / 2, 1);
      }
      const hueShift = s.hueAccum;

      const pressAt = (wx, wy) => {
        if (!s.press || !s.press.active) return { shift: 0, glow: 0 };
        const d = Math.sqrt((wx-s.press.x)*(wx-s.press.x) + (wy-s.press.y)*(wy-s.press.y));
        const prox = Math.max(0, 1 - d / (50 + pressDur * 80));
        return { shift: prox * pressDur * 25, glow: prox * pressGlow * 20 };
      };

      for (let i = 0; i < s.els.length; i++) {
        if (!s.p) s.els[i].dist += s.els[i].driftSpd * dt * (s.spd / 50);
        if (s.els[i].dist > maxD + 30) { s.els[i] = makeEl(s.style); s.els[i].born = t; }
      }

      ctx.clearRect(0, 0, w, h2);
      ctx.save();
      ctx.beginPath(); ctx.arc(cxC, cyC, R, 0, TAU); ctx.clip();
      ctx.fillStyle = hsl((curStyle.bg[0] + hueShift * 0.2) % 360, curStyle.bg[1], curStyle.bg[2]);
      ctx.fillRect(0, 0, w, h2);

      if (s.style === "monet") {
        const wg = ctx.createRadialGradient(cxC,cyC,0,cxC,cyC,R);
        wg.addColorStop(0, "hsla(" + ((195+hueShift)%360) + ",40%,80%,0.3)");
        wg.addColorStop(0.5, "hsla(" + ((170+hueShift)%360) + ",30%,75%,0.15)");
        wg.addColorStop(1, "transparent");
        ctx.fillStyle = wg; ctx.fillRect(0,0,w,h2);
      }

      ctx.fillStyle = s.style === "monet" ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.012)";
      for (let i = 0; i < 40; i++) ctx.fillRect((i*137.5+t*3)%w, (i*89.3+t*2)%h2, 2, 2);

      ctx.translate(cxC, cyC);
      ctx.rotate(t * 0.04);
      if (curStyle.blur) ctx.filter = "blur(1.5px)";

      const segA = TAU / SEGS;
      for (let ei = 0; ei < s.els.length; ei++) {
        const el = s.els[ei];
        const age = t - el.born;
        if (age < 0) continue;
        const fadeIn = Math.min(1, age / 1.0);
        const fadeOut = Math.max(0, Math.min(1, (maxD - el.dist) / 60));
        const life = fadeIn * fadeOut;
        if (life <= 0.01) continue;

        const angle = el.baseAngle + t * el.orbitSpd;
        const pulse = 1 + 0.15 * Math.sin(t * el.pulseRate);
        const elSz = el.size * pulse * sc * life;
        const lx = Math.cos(angle) * el.dist * sc;
        const ly = Math.sin(angle) * el.dist * sc;
        const rot = t * el.rotSpd;

        for (let seg = 0; seg < SEGS; seg++) {
          const sAngle = seg * segA;
          for (let mir = 0; mir < 2; mir++) {
            const my = mir === 0 ? ly : -ly;
            const ca = Math.cos(sAngle), sa = Math.sin(sAngle);
            const wx = lx * ca - my * sa, wy = lx * sa + my * ca;
            if (wx * wx + wy * wy > R * R) continue;

            const pr = pressAt(wx, wy);
            const pal = curStyle.palette[el.palIdx];
            const hu = (pal[0] + hueShift + pr.shift) % 360;
            const sa2 = pal[1] + (s.style === "monet" ? -5 : 0);
            const li = Math.min(88, pal[2] + pr.glow);
            const al = life * (s.style === "monet" ? 0.55 + 0.2 * Math.sin(t*0.4+el.dist*0.02) : 0.75 + 0.2 * Math.sin(t*0.6+el.dist*0.03));
            const fill = hsl(hu, sa2, li, al);
            let outCol = null;
            if (curStyle.outlines && el.hasOutline) {
              outCol = hsl((curStyle.outlineColor[0] + hueShift * 0.1) % 360, curStyle.outlineColor[1], curStyle.outlineColor[2], al * 0.85);
            }
            const lw = el.lineW * sc * 1.2;

            ctx.save();
            ctx.translate(wx, wy);
            ctx.rotate(rot * (mir === 0 ? 1 : -1) + sAngle);
            ctx.lineJoin = "round"; ctx.lineCap = "round";
            drawShape(el.kind, elSz, t, el, fill, outCol, lw);
            ctx.restore();
          }
        }
      }

      if (curStyle.blur) ctx.filter = "none";

      if (s.press && s.press.active && pressDur > 0.1) {
        const glowR = 30 + pressDur * 70;
        const px = s.press.x, py = s.press.y;
        const gh = (hueShift * 2 + pressDur * 40) % 360;
        const gr = ctx.createRadialGradient(px,py,0,px,py,glowR);
        gr.addColorStop(0, hsl(gh, 85, 60, 0.2 * pressGlow));
        gr.addColorStop(0.6, hsl((gh+40)%360, 70, 50, 0.08 * pressGlow));
        gr.addColorStop(1, "transparent");
        ctx.fillStyle = gr; ctx.fillRect(-R,-R,R*2,R*2);
      }

      ctx.setTransform(1,0,0,1,0,0);
      ctx.beginPath(); ctx.arc(cxC,cyC,R,0,TAU);
      ctx.strokeStyle = hsl(0,0,15,0.2); ctx.lineWidth = 3; ctx.stroke();
      const g = ctx.createRadialGradient(cxC,cyC,R*0.6,cxC,cyC,R);
      g.addColorStop(0, "transparent");
      g.addColorStop(1, s.style === "monet" ? "rgba(0,0,0,0.15)" : "rgba(0,0,0,0.2)");
      ctx.fillStyle = g; ctx.fillRect(0,0,w,h2);
      ctx.restore();
      raf = requestAnimationFrame(animate);
    };

    raf = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mouseup", onUp);
      window.removeEventListener("touchend", onUp);
    };
  }, []);

  const curStyle = STYLES[style];

  const screenshot = () => {
    const a = document.createElement("a");
    a.download = "kaleidoscope-" + style + ".png";
    a.href = canvasRef.current.toDataURL();
    a.click();
  };

  return (
    <div style={{
      minHeight: "100vh", background: curStyle.pageBg, display: "flex",
      flexDirection: "column", alignItems: "center", justifyContent: "center",
      padding: 20, fontFamily: "system-ui", color: "#222", transition: "background 0.6s",
    }}>
      <canvas ref={canvasRef} style={{
        borderRadius: "50%", cursor: "crosshair", touchAction: "none",
        boxShadow: "0 4px 40px rgba(0,0,0,0.12), 0 0 80px rgba(0,0,0,0.04)",
      }} />
      <div style={{ marginTop: 20, display: "flex", gap: 8 }}>
        {Object.entries(STYLES).map(function([key, val]) {
          return (
            <button key={key} onClick={function() { setStyle(key); }} style={{
              background: style === key ? val.accent : "rgba(0,0,0,0.05)",
              color: style === key ? "#fff" : "#555",
              border: "1px solid " + (style === key ? val.accent : "rgba(0,0,0,0.1)"),
              borderRadius: 20, padding: "7px 18px", cursor: "pointer",
              fontSize: 13, fontWeight: style === key ? 600 : 400,
              transition: "all 0.3s",
            }}>{val.label}</button>
          );
        })}
      </div>
      <div style={{
        marginTop: 14, background: "rgba(0,0,0,0.03)", borderRadius: 16,
        padding: "16px 28px", border: "1px solid rgba(0,0,0,0.06)",
        display: "flex", flexDirection: "column", alignItems: "center", gap: 12, minWidth: 300,
      }}>
        <div style={{ fontSize: 11, opacity: 0.3, letterSpacing: 1.5, textTransform: "uppercase" }}>
          Press & hold to shift colors
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14, width: "100%" }}>
          <span style={{ fontSize: 13, opacity: 0.4 }}>🐢</span>
          <input type="range" min="5" max="200" value={speed}
            onChange={function(e) { setSpeed(+e.target.value); }}
            style={{ flex: 1, accentColor: curStyle.accent, cursor: "pointer" }} />
          <span style={{ fontSize: 13, opacity: 0.4 }}>🐇</span>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={function() { setPaused(function(p) { return !p; }); }} style={{
            background: "rgba(0,0,0,0.04)", border: "1px solid rgba(0,0,0,0.08)",
            color: "#444", borderRadius: 10, padding: "7px 16px", cursor: "pointer", fontSize: 13,
          }}>{paused ? "▶ Resume" : "⏸ Pause"}</button>
          <button onClick={screenshot} style={{
            background: "rgba(0,0,0,0.04)", border: "1px solid rgba(0,0,0,0.08)",
            color: "#444", borderRadius: 10, padding: "7px 16px", cursor: "pointer", fontSize: 13,
          }}>📷 Save</button>
        </div>
      </div>
    </div>
  );
}