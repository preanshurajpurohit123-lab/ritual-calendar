'use client';

import { useEffect, useRef } from 'react';

// Spiral coil dimensions — shared between the draw function and layout styles
const SPIRAL_H  = 38;   // total height of the coil strip
const PAPER_TOP = 68;   // distance from stage top where paper stack begins (button + coil)
const LOOPS     = 16;   // number of rings across the coil

export default function PhysicalPage({ dayName, dayNum, monthLabel, onOpenCalendar }) {
  const canvasRef = useRef(null);
  const spiralRef = useRef(null);
  const wrapRef   = useRef(null);

  // ── Spiral: drawn after first layout so clientWidth is accurate ────────────
  useEffect(() => {
    const sc = spiralRef.current;
    if (!sc) return;

    function draw() {
      const DPR = Math.min(window.devicePixelRatio || 1, 2);
      const SW  = sc.clientWidth;
      const SH  = SPIRAL_H;
      if (!SW) return; // not laid out yet — rAF will retry

      sc.width  = SW * DPR;
      sc.height = SH * DPR;
      const c   = sc.getContext('2d');
      c.scale(DPR, DPR);

    // ── Layout constants ────────────────────────────────────────────────────
    const loopW   = SW / LOOPS;  // pitch between loop centres
    const paperY  = SH / 2;      // exact vertical centre — coil straddles this
    const WIRE_R  = 2.6;         // wire cross-section radius (half tube thickness)

    // ── Seeded-ish micro-variation per loop (deterministic, not random) ──────
    // Gives a "manufactured, slightly imperfect" feel without changing each render
    function vary(i, scale) {
      // Simple hash: no Math.random so it's stable across repaints
      return (Math.sin(i * 127.1 + 311.7) * 0.5 + 0.5) * scale - scale * 0.5;
    }

    // ── Paper-edge horizontal bar (the strip the coil punches through) ───────
    // Draw it first so everything else composites on top
    c.fillStyle = '#e6dcc0';
    c.fillRect(0, paperY - 1, SW, 2);

    // ════════════════════════════════════════════════════════════════════════
    // PASS 1 — back arcs + shadows (drawn before the paper edge mask so they
    //           appear to go behind the paper)
    // ════════════════════════════════════════════════════════════════════════
    for (let i = 0; i < LOOPS; i++) {
      const ox  = loopW * i + loopW / 2 + vary(i, 0.7);
      const ry  = SH * 0.39 + vary(i, 1.0);
      const rx  = loopW * 0.40 + vary(i, 0.8);
      const tilt = vary(i, 0.04);  // tiny rotation of whole ring

      // Cast shadow of back arc onto the paper surface
      c.save();
      c.translate(ox, paperY);
      c.rotate(tilt);
      c.beginPath();
      c.ellipse(0, 0, rx, ry, 0, Math.PI, 2 * Math.PI);
      c.strokeStyle = 'rgba(0,0,0,0.20)';
      c.lineWidth   = WIRE_R * 2 + 3;
      c.lineCap     = 'round';
      c.filter      = 'blur(1.5px)';
      c.stroke();
      c.filter      = 'none';
      c.restore();

      // Back arc base (darkest — deep in shadow, behind the paper)
      c.save();
      c.translate(ox, paperY);
      c.rotate(tilt);
      c.beginPath();
      c.ellipse(0, 0, rx, ry, 0, Math.PI, 2 * Math.PI);
      c.strokeStyle = '#1e2028';
      c.lineWidth   = WIRE_R * 2;
      c.lineCap     = 'round';
      c.stroke();

      // Back arc mid-tone (ambient light reaching the back)
      c.beginPath();
      c.ellipse(0, 0, rx * 0.92, ry * 0.88, 0, Math.PI + 0.15, 2 * Math.PI - 0.15);
      c.strokeStyle = 'rgba(120,125,135,0.60)';
      c.lineWidth   = WIRE_R * 1.1;
      c.stroke();
      c.restore();
    }

    // ════════════════════════════════════════════════════════════════════════
    // PASS 2 — paper edge occlusion mask
    // Repaints the paper strip over everything drawn so far, so back arcs
    // disappear behind the paper edge exactly as they should.
    // ════════════════════════════════════════════════════════════════════════
    c.fillStyle = '#e6dcc0';
    c.fillRect(0, paperY - WIRE_R - 1, SW, WIRE_R * 2 + 2);

    // Paper edge top shadow (the edge looks slightly recessed/thick)
    c.beginPath();
    c.moveTo(0, paperY - WIRE_R);
    c.lineTo(SW, paperY - WIRE_R);
    const edgeGrad = c.createLinearGradient(0, paperY - WIRE_R, 0, paperY + WIRE_R + 2);
    edgeGrad.addColorStop(0, 'rgba(60,40,18,0.22)');
    edgeGrad.addColorStop(0.5, 'rgba(60,40,18,0.06)');
    edgeGrad.addColorStop(1, 'rgba(255,245,225,0.08)');
    c.strokeStyle = edgeGrad;
    c.lineWidth   = WIRE_R * 2 + 4;
    c.stroke();

    // ════════════════════════════════════════════════════════════════════════
    // PASS 3 — punch holes through the paper at each loop centre
    // ════════════════════════════════════════════════════════════════════════
    for (let i = 0; i < LOOPS; i++) {
      const ox   = loopW * i + loopW / 2 + vary(i, 0.7);
      const holeR = WIRE_R * 0.82;

      // Hole shadow (slightly larger, dark)
      c.beginPath();
      c.arc(ox, paperY, holeR + 1.2, 0, Math.PI * 2);
      c.fillStyle = 'rgba(30,18,8,0.35)';
      c.fill();

      // Hole itself (darkest)
      c.beginPath();
      c.arc(ox, paperY, holeR, 0, Math.PI * 2);
      c.fillStyle = 'rgba(25,15,6,0.75)';
      c.fill();

      // Slight rim highlight on hole edge (paper has a tiny raised edge from punching)
      c.beginPath();
      c.arc(ox, paperY, holeR + 0.6, Math.PI * 1.1, Math.PI * 1.9);
      c.strokeStyle = 'rgba(230,215,185,0.55)';
      c.lineWidth   = 0.8;
      c.stroke();
    }

    // ════════════════════════════════════════════════════════════════════════
    // PASS 4 — front arcs (below paperY, in front of the paper)
    // Each front arc is rendered as a 3D tube using layered strokes:
    //   1. Drop shadow
    //   2. Core (darkest underside of tube)
    //   3. Body (main warm mid-tone)
    //   4. Top-face highlight (brightest point of tube, facing light)
    //   5. Specular glint (narrow highlight near the apex)
    // ════════════════════════════════════════════════════════════════════════
    for (let i = 0; i < LOOPS; i++) {
      const ox   = loopW * i + loopW / 2 + vary(i, 0.7);
      const ry   = SH * 0.39 + vary(i, 1.0);
      const rx   = loopW * 0.40 + vary(i, 0.8);
      const tilt = vary(i, 0.04);

      c.save();
      c.translate(ox, paperY);
      c.rotate(tilt);

      // 1 — drop shadow below the front arc
      c.beginPath();
      c.ellipse(1.5, 2, rx * 0.94, ry * 0.92, 0, 0.05 * Math.PI, 0.95 * Math.PI);
      c.strokeStyle = 'rgba(0,0,0,0.28)';
      c.lineWidth   = WIRE_R * 2 + 4;
      c.lineCap     = 'round';
      c.filter      = 'blur(2px)';
      c.stroke();
      c.filter      = 'none';

      // 2 — tube core / underside (dark, facing away from light)
      c.beginPath();
      c.ellipse(0, 0, rx, ry, 0, 0, Math.PI);
      c.strokeStyle = '#15171c';
      c.lineWidth   = WIRE_R * 2;
      c.lineCap     = 'round';
      c.stroke();

      // 3 — tube body (gunmetal / silvery-black main surface)
      const bodyGrad = c.createLinearGradient(-rx, 0, rx, 0);
      bodyGrad.addColorStop(0,    'rgba(30,32,40,0.97)');
      bodyGrad.addColorStop(0.25, 'rgba(70,75,88,0.98)');
      bodyGrad.addColorStop(0.50, 'rgba(95,100,115,1.00)');
      bodyGrad.addColorStop(0.75, 'rgba(70,75,88,0.98)');
      bodyGrad.addColorStop(1,    'rgba(30,32,40,0.97)');
      c.beginPath();
      c.ellipse(0, 0, rx, ry, 0, 0, Math.PI);
      c.strokeStyle = bodyGrad;
      c.lineWidth   = WIRE_R * 1.55;
      c.stroke();

      // 4 — top-face diffuse highlight (cool silver bounce light)
      c.beginPath();
      c.ellipse(0, 0, rx * 0.88, ry * 0.82, 0, 0.08 * Math.PI, 0.92 * Math.PI);
      c.strokeStyle = 'rgba(185,192,210,0.55)';
      c.lineWidth   = WIRE_R * 0.75;
      c.stroke();

      // 5 — specular glint (sharp white-silver mirror reflection)
      c.beginPath();
      c.ellipse(0, 0, rx * 0.72, ry * 0.68, 0, 0.18 * Math.PI, 0.82 * Math.PI);
      c.strokeStyle = 'rgba(230,235,245,0.70)';
      c.lineWidth   = WIRE_R * 0.30;
      c.stroke();

      // ── Contact shadow where wire enters the paper hole ──────────────────
      for (const side of [-1, 1]) {
        c.beginPath();
        c.arc(side * (WIRE_R * 0.9), 0, WIRE_R * 0.9, 0, Math.PI * 2);
        c.fillStyle = 'rgba(0,0,0,0.30)';
        c.filter    = 'blur(1px)';
        c.fill();
        c.filter    = 'none';
      }

      c.restore();
    }
    } // end draw()

    // Draw now if laid out, else defer one frame until CSS sizing is applied
    if (sc.clientWidth > 0) { draw(); } else { requestAnimationFrame(draw); }
  }, []);

  // ── Paper physics ───────────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const DPR = Math.min(window.devicePixelRatio || 1, 2);
    const W = 320, H = 400;
    canvas.width  = W * DPR;
    canvas.height = H * DPR;
    canvas.style.width  = W + 'px';
    canvas.style.height = H + 'px';
    canvas.style.position  = 'absolute';
    canvas.style.left      = '50%';
    canvas.style.top       = '50%';
    canvas.style.transform = 'translate(-50%, -50%)';
    canvas.style.cursor    = 'grab';
    ctx.scale(DPR, DPR);

    const COL_SURFACE = '#e6dcc0';
    const COL_TEXT1   = '#3c2814';
    const COL_TEXT2   = '#8a6b46';
    const COL_TEXT3   = '#a3835a';
    const FONT_FAMILY = "'Fraunces', Georgia, serif";

    const cols = 9, rows = 10;
    const spX = W / (cols - 1), spY = H / (rows - 1);
    const GRAV = 0.5, DAMP = 0.965, ITER = 8;

    function restPos(r, c) { return { x: c * spX, y: r * spY, z: 0 }; }
    let pts = [];
    function initMesh() {
      pts = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const rp  = restPos(r, c);
        const sag = Math.sin((c / (cols - 1)) * Math.PI) * (r / (rows - 1)) * 3;
        pts.push({ x: rp.x, y: rp.y + sag, z: 0, px: rp.x, py: rp.y + sag, pz: 0, pinned: r === 0 });
      }
    }
    function idx(r, c) { return r * cols + c; }

    let cons = [];
    function addCon(i, j, stiff) {
      const a = pts[i], b = pts[j];
      const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z;
      cons.push({ i, j, rest: Math.sqrt(dx*dx + dy*dy + dz*dz), stiff });
    }
    function buildConstraints() {
      cons = [];
      for (let r = 0; r < rows; r++)     for (let c = 0; c < cols-1; c++) addCon(idx(r,c), idx(r,c+1), 1);
      for (let c = 0; c < cols; c++)     for (let r = 0; r < rows-1; r++) addCon(idx(r,c), idx(r+1,c), 1);
      for (let r = 0; r < rows; r++)     for (let c = 0; c < cols-2; c++) addCon(idx(r,c), idx(r,c+2), 0.4);
      for (let c = 0; c < cols; c++)     for (let r = 0; r < rows-2; r++) addCon(idx(r,c), idx(r+2,c), 0.4);
      for (let r = 0; r < rows-1; r++) for (let c = 0; c < cols-1; c++) {
        addCon(idx(r,c), idx(r+1,c+1), 0.7);
        addCon(idx(r,c+1), idx(r+1,c), 0.7);
      }
    }
    initMesh();
    buildConstraints();

    let dragging = false, grabIdx = -1, anchorY = 0, phase = 'idle';
    let grabTarget = { x: 0, y: 0 };
    let time = 0;
    let animHandle = null;
    let rafId = null;

    function proj(p) { return { x: p.x + p.z * 0.3, y: p.y - p.z * 0.13 }; }

    function step() {
      time += 1;
      const idleWave = Math.sin(time * 0.015) * 0.6;
      for (let k = 0; k < pts.length; k++) {
        const p = pts[k];
        if (p.pinned) continue;
        if (k === grabIdx) {
          p.x += (grabTarget.x - p.x) * 0.26;
          p.y += (grabTarget.y - p.y) * 0.26;
          const vz = (p.z - p.pz) * DAMP;
          p.pz = p.z; p.z = p.z + vz;
          continue;
        }
        const vx  = (p.x - p.px) * DAMP, vy  = (p.y - p.py) * DAMP, vz2 = (p.z - p.pz) * DAMP;
        const nx  = p.x + vx, ny = p.y + vy + GRAV * 0.15;
        const nz  = p.z + vz2 + (phase === 'idle' ? idleWave * 0.018 : 0);
        p.px = p.x; p.py = p.y; p.pz = p.z;
        p.x = nx; p.y = ny; p.z = nz;
      }
      for (let it = 0; it < ITER; it++) {
        for (let ci = 0; ci < cons.length; ci++) {
          const c = cons[ci], a = pts[c.i], b = pts[c.j];
          const dx = a.x-b.x, dy = a.y-b.y, dz = a.z-b.z;
          const dist = Math.sqrt(dx*dx + dy*dy + dz*dz) || 0.0001;
          const diff = ((dist - c.rest) / dist) * c.stiff * 0.5;
          const ox = dx*diff, oy = dy*diff, oz = dz*diff;
          if (!a.pinned && c.i !== grabIdx) { a.x -= ox; a.y -= oy; a.z -= oz; }
          else if (!a.pinned && c.i === grabIdx) { a.z -= oz; }
          if (!b.pinned && c.j !== grabIdx) { b.x += ox; b.y += oy; b.z += oz; }
          else if (!b.pinned && c.j === grabIdx) { b.z += oz; }
        }
        for (let r = 0; r < rows; r++) for (let c2 = 0; c2 < cols; c2++) {
          const p2 = pts[idx(r, c2)];
          if (p2.pinned) { const rp = restPos(r, c2); p2.x = rp.x; p2.y = rp.y; p2.z = 0; }
        }
      }
    }

    function quadBrightness(p00, p10, p01, p11, L) {
      const ax = p10.x-p00.x, ay = p10.y-p00.y, az = p10.z-p00.z;
      const bx = p01.x-p00.x, by = p01.y-p00.y, bz = p01.z-p00.z;
      let nx = ay*bz - az*by, ny = az*bx - ax*bz, nz = ax*by - ay*bx;
      const nl = Math.sqrt(nx*nx + ny*ny + nz*nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      return 0.42 + 0.58 * Math.abs(nx*L.x + ny*L.y + nz*L.z);
    }

    function surfaceTransform(fr, fc) {
      const fr0 = Math.max(0.01, Math.min(rows-1.01, fr));
      const fc0 = Math.max(0.01, Math.min(cols-1.01, fc));
      function lerp3(a, b, t) {
        return { x: a.x+(b.x-a.x)*t, y: a.y+(b.y-a.y)*t, z: a.z+(b.z-a.z)*t };
      }
      function bilerp(frr, fcc) {
        const r0 = Math.floor(frr), r1 = Math.min(rows-1, r0+1);
        const c0 = Math.floor(fcc), c1 = Math.min(cols-1, c0+1);
        const tr = frr-r0, tc = fcc-c0;
        const p00 = pts[idx(r0,c0)], p10 = pts[idx(r0,c1)];
        const p01 = pts[idx(r1,c0)], p11 = pts[idx(r1,c1)];
        return proj(lerp3(lerp3(p00,p10,tc), lerp3(p01,p11,tc), tr));
      }
      const D = 0.45;
      const origin = bilerp(fr0, fc0);
      const rA = bilerp(fr0, fc0-D), rB = bilerp(fr0, fc0+D);
      let uX = rB.x-rA.x, uY = rB.y-rA.y;
      const uLen = Math.sqrt(uX*uX + uY*uY) || 1;
      uX /= uLen; uY /= uLen;
      return { origin, uX, uY };
    }

    function drawText(fr, fc, txt, size, color, weight) {
      const { origin, uX, uY } = surfaceTransform(fr, fc);
      const ang = Math.atan2(uY, uX);
      ctx.save();
      ctx.translate(origin.x, origin.y);
      ctx.rotate(ang);
      ctx.fillStyle = color;
      ctx.font = `${weight || 500} ${size}px ${FONT_FAMILY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, 0, 0);
      ctx.restore();
    }

    function render() {
      ctx.clearRect(0, 0, W, H);
      const L = { x: -0.35, y: -0.5, z: 0.79 };
      for (let r = 0; r < rows-1; r++) for (let c = 0; c < cols-1; c++) {
        const p00 = pts[idx(r,c)], p10 = pts[idx(r,c+1)];
        const p01 = pts[idx(r+1,c)], p11 = pts[idx(r+1,c+1)];
        const bright  = quadBrightness(p00, p10, p01, p11, L);
        const q00 = proj(p00), q10 = proj(p10), q01 = proj(p01), q11 = proj(p11);
        ctx.beginPath();
        ctx.moveTo(q00.x, q00.y); ctx.lineTo(q10.x, q10.y);
        ctx.lineTo(q11.x, q11.y); ctx.lineTo(q01.x, q01.y);
        ctx.closePath();
        ctx.fillStyle = COL_SURFACE;
        ctx.fill();
        ctx.save();
        const bright2 = quadBrightness(p11, p01, p10, p00, L);
        const avg = (bright + bright2) / 2;
        if (avg < 0.5) {
          ctx.globalCompositeOperation = 'multiply';
          ctx.globalAlpha = (0.5 - avg) * 0.85;
          ctx.fillStyle = 'rgba(90,68,38,1)';
        } else {
          ctx.globalCompositeOperation = 'screen';
          ctx.globalAlpha = (avg - 0.5) * 0.6;
          ctx.fillStyle = '#fffaf0';
        }
        ctx.fill();
        ctx.restore();
      }
      const midC = (cols - 1) / 2;
      drawText(1.3, midC, dayName,          14, COL_TEXT2, '500');
      drawText(4.2, midC, String(dayNum),   72, COL_TEXT1, '600');
      drawText(7.8, midC, monthLabel,       12, COL_TEXT3, '500');
    }

    function toCanvasCoords(cx, cy) {
      const rect = canvas.getBoundingClientRect();
      return { x: (cx - rect.left) * (W / rect.width), y: (cy - rect.top) * (H / rect.height) };
    }
    function nearestPoint(pos) {
      let best = -1, bd = 1e9;
      for (let i = 0; i < pts.length; i++) {
        const pp = proj(pts[i]);
        const d = (pp.x - pos.x) ** 2 + (pp.y - pos.y) ** 2;
        if (d < bd) { bd = d; best = i; }
      }
      return best;
    }

    function floatBackToRest() {
      if (grabIdx < 0) { phase = 'idle'; return; }
      phase = 'returning';
      const startX = grabTarget.x, startY = grabTarget.y;
      const r0 = Math.floor(grabIdx / cols), c0 = grabIdx % cols;
      const rest = restPos(r0, c0);
      const t0 = performance.now();
      const dur = 1400, zeta = 1.8, omega = 6.5;
      if (animHandle) cancelAnimationFrame(animHandle);
      function tick() {
        const t = (performance.now() - t0) / dur;
        if (t >= 1) { grabTarget.x = rest.x; grabTarget.y = rest.y; grabIdx = -1; phase = 'idle'; return; }
        const damp = Math.exp(-zeta * t) * Math.cos(t * omega);
        grabTarget.x = rest.x + (startX - rest.x) * damp;
        grabTarget.y = rest.y + (startY - rest.y) * damp;
        animHandle = requestAnimationFrame(tick);
      }
      tick();
    }

    function onDown(e) {
      if (phase === 'returning') return;
      const p = e.touches ? e.touches[0] : e;
      const pos = toCanvasCoords(p.clientX, p.clientY);
      const i = nearestPoint(pos);
      if (i < 0 || pts[i].pinned) return;
      if (animHandle) cancelAnimationFrame(animHandle);
      grabIdx = i; anchorY = pos.y; dragging = true; phase = 'held';
      grabTarget = { x: pts[grabIdx].x, y: pts[grabIdx].y };
      e.preventDefault();
    }
    function onMove(e) {
      if (!dragging || phase !== 'held') return;
      const p = e.touches ? e.touches[0] : e;
      const pos = toCanvasCoords(p.clientX, p.clientY);
      const r0 = Math.floor(grabIdx / cols), c0 = grabIdx % cols;
      const rp = restPos(r0, c0);
      const pullY = Math.max(0, anchorY - pos.y);
      const linear = Math.min(1, pullY / 240);
      const compliance = 0.34 + 0.28 * linear;
      grabTarget.x = rp.x + (pos.x - rp.x) * compliance;
      grabTarget.y = rp.y - Math.min(pullY * compliance, 220);
    }
    function onUp() { if (!dragging) return; dragging = false; floatBackToRest(); }

    canvas.addEventListener('mousedown', onDown);
    canvas.addEventListener('touchstart', onDown, { passive: false });
    window.addEventListener('mousemove', onMove);
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('mouseup', onUp);
    window.addEventListener('touchend', onUp);

    function loop() { step(); render(); rafId = requestAnimationFrame(loop); }
    loop();

    return () => {
      cancelAnimationFrame(rafId);
      if (animHandle) cancelAnimationFrame(animHandle);
      canvas.removeEventListener('mousedown', onDown);
      canvas.removeEventListener('touchstart', onDown);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('touchend', onUp);
    };
  }, [dayName, dayNum, monthLabel]);

  return (
    <div style={styles.stage} ref={wrapRef}>

      {/* Calendar button */}
      <button style={styles.calBtn} onClick={onOpenCalendar} aria-label="Open calendar">
        Calendar
      </button>

      {/* Stack pages (behind the main paper) */}
      {[7, 6, 5, 4, 3, 2].map((n, i) => (
        <div key={n} aria-hidden="true" style={{ ...styles.stackPage, ...stackOffsets[i] }} />
      ))}

      {/* Main physics canvas */}
      <div style={styles.canvasWrap} aria-hidden="true">
        <canvas ref={canvasRef} />
      </div>

      {/* Spiral coil — centred on the paper's top edge, drawn over everything */}
      <canvas ref={spiralRef} aria-hidden="true" style={styles.spiral} />

      {/* Desk shadow */}
      <div style={styles.deskShadow} aria-hidden="true" />

    </div>
  );
}

// ── Stack offsets ───────────────────────────────────────────────────────────
const stackOffsets = [
  { transform: 'translate(8px, 14px) rotate(-1deg)' },
  { transform: 'translate(7px, 12px) rotate(1.4deg)' },
  { transform: 'translate(6px, 10px) rotate(-1deg)' },
  { transform: 'translate(4.5px, 8px) rotate(0.8deg)' },
  { transform: 'translate(3px, 6px) rotate(-0.5deg)' },
  { transform: 'translate(1.5px, 3.5px) rotate(0.35deg)' },
];

// ── Styles ──────────────────────────────────────────────────────────────────
const styles = {
  stage: {
    position: 'relative',
    width: '100%',
    maxWidth: 360,
    height: PAPER_TOP + 400 + 20, // button area + paper + bottom breathing room
    margin: '20px auto 0',
    userSelect: 'none',
    touchAction: 'none',
  },

  calBtn: {
    position: 'absolute',
    top: 0,
    left: '50%',
    transform: 'translateX(-50%)',
    zIndex: 6,
    fontFamily: 'Inter, sans-serif',
    fontSize: 12.5,
    padding: '6px 14px',
    borderRadius: 999,
    border: '1px solid rgba(90,68,38,0.25)',
    background: '#b5652b',
    color: '#fdf8ec',
    cursor: 'pointer',
    fontWeight: 600,
  },

  // Stack pages sit below the coil
  stackPage: {
    position: 'absolute',
    left: 20,
    right: 20,
    top: PAPER_TOP,
    height: 400,
    background: '#e6dcc0',
    border: '1px solid rgba(90,68,38,0.22)',
    borderRadius: '0 0 3px 3px',
    boxShadow: '0 2px 3px rgba(90,68,38,0.18)',
  },

  // Physics canvas wrapper sits at the same top as stack pages
  canvasWrap: {
    position: 'absolute',
    left: 20,
    right: 20,
    top: PAPER_TOP,
    height: 400,
    zIndex: 2,
  },

  // Spiral canvas: centred exactly on the paper top edge
  spiral: {
    position: 'absolute',
    left: 20,
    right: 20,
    width: 'calc(100% - 40px)',
    height: SPIRAL_H,
    top: PAPER_TOP - Math.round(SPIRAL_H / 2), // half above, half below paper edge
    zIndex: 4,
    display: 'block',
    pointerEvents: 'none',
  },

  deskShadow: {
    position: 'absolute',
    left: '50%',
    bottom: 10,
    width: 260,
    height: 26,
    transform: 'translateX(-50%)',
    background: 'radial-gradient(ellipse at center, rgba(90,68,38,0.28), transparent 72%)',
    filter: 'blur(1px)',
    zIndex: 1,
  },
};
