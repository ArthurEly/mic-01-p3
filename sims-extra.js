// ============================================================================
// Simuladores extras (5-8): bandas MOS, comparação de t_ox, circuito BJT, bandas do LED
// Reutilizam constantes e utilitários de app.js (q_el, k_eV, eps_s, eps_ox, ni_300, drawAxes)
// ============================================================================

const $ = id => document.getElementById(id);
const fmtSign = (v, d = 2) => (v >= 0 ? '+' : '') + v.toFixed(d);

function clearCanvas(ctx, W, H) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, W, H);
}

function title(ctx, text, x) {
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 14px Inter, sans-serif';
  ctx.fillText(text, x, 26);
}

function zigzag(ctx, x1, y1, x2, y2, n, amp) {
  // resistor desenhado como zigue-zague entre dois pontos
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
  const ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const s = i % 2 === 0 ? 1 : -1;
    ctx.lineTo(x1 + dx * t + nx * amp * s, y1 + dy * t + ny * amp * s);
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

// ============================================================================
// SIMULADOR 5: Diagrama de bandas da estrutura MOS (L4 Q2 e Q5)
// ============================================================================
function updateAndDrawSim5() {
  const canvas = $('canvas-sim-5');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;

  const type = $('s5-type').value;
  const s = type === 'NMOS' ? 1 : -1;       // +1: substrato P (NMOS); -1: substrato N (PMOS)
  const logN = parseFloat($('s5-logN').value);
  const tox = parseFloat($('s5-tox').value);
  const Qi11 = parseFloat($('s5-Qi').value);
  const phim = parseFloat($('s5-phim').value);
  const VG = parseFloat($('s5-VG').value);
  const N = Math.pow(10, logN);

  $('s5-logN-val').textContent = `10^${logN.toFixed(2)} cm⁻³`;
  $('s5-tox-val').textContent = tox.toFixed(0) + ' Å';
  $('s5-Qi-val').textContent = Qi11.toFixed(1) + '×10¹¹ q·C/cm²';
  $('s5-phim-val').textContent = phim.toFixed(2) + ' eV';
  $('s5-VG-val').textContent = fmtSign(VG) + ' V';

  // Física (mesmas fórmulas e constantes da Lista 4)
  const Cox = eps_ox / (tox * 1e-8);
  const Vth = k_eV * 300;
  const phiF = Vth * Math.log(N / ni_300);
  const phis = 4.05 + 0.56 + s * phiF;
  const phims = phim - phis;
  const QiC = (Qi11 * 1e11 * q_el) / Cox;
  const VFB = phims - QiC;
  const QBC = Math.sqrt(2 * eps_s * q_el * N * 2 * phiF) / Cox;
  const gam = Math.sqrt(2 * eps_s * q_el * N) / Cox;
  const VT = VFB + s * (2 * phiF + QBC);

  // Potencial de superfície (positivo = em direção à inversão)
  const x = s * (VG - VFB);
  let psi, regime;
  if (x <= 0) {
    psi = Math.max(-0.35, x * 0.06);
    regime = 'ACUMULAÇÃO';
  } else {
    const r = (-gam + Math.sqrt(gam * gam + 4 * x)) / 2;
    psi = Math.min(2 * phiF, r * r);
    regime = psi >= 2 * phiF * 0.999 ? 'INVERSÃO FORTE' : (psi > phiF ? 'INVERSÃO FRACA' : 'DEPLEÇÃO');
  }
  const colReg = regime.startsWith('INVERSÃO F') ? '#10b981' : (regime === 'ACUMULAÇÃO' ? '#f43f5e' : '#facc15');

  $('r5-VT').textContent = fmtSign(VT, 3) + ' V';
  $('r5-VFB').textContent = fmtSign(VFB, 3) + ' V';
  $('r5-psi').textContent = (s * psi).toFixed(3) + ' V  (2φF = ' + (2 * phiF).toFixed(3) + ' V)';
  $('r5-reg').textContent = regime;
  $('r5-reg').style.color = colReg;

  clearCanvas(ctx, W, H);
  title(ctx, `Diagrama de Bandas MOS — ${type} (substrato ${s > 0 ? 'P' : 'N'}) · esquemático`, 35);

  // --- Geometria ---
  const bx = 35, by = 50, bw = 630, bh = 360;
  const metW = 55;
  const oxW = 28 + (tox / 300) * 50;
  const xo0 = bx + metW, xs0 = xo0 + oxW, sw = bx + bw - xs0;
  const yEF = by + bh / 2;
  const sc = Math.max(16, Math.min(44, 135 / Math.max(3, Math.abs(VG))));
  const Y = E => yEF - E * sc;

  ctx.save();
  ctx.beginPath(); ctx.rect(bx, by, bw, bh); ctx.clip();
  ctx.fillStyle = '#0f172a'; ctx.fillRect(bx, by, bw, bh);

  // Metal
  ctx.fillStyle = '#78350f'; ctx.fillRect(bx, by, metW, bh);
  const yMet = Math.max(by + 8, Math.min(by + bh - 8, yEF + VG * sc));
  ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(bx, yMet); ctx.lineTo(xo0, yMet); ctx.stroke();
  // Óxido
  ctx.fillStyle = 'rgba(148,163,184,0.18)'; ctx.fillRect(xo0, by, oxW, bh);

  // Perfil de bandas no semicondutor
  const xdPx = psi > 0 ? Math.min(sw * 0.75, 70 + 230 * Math.sqrt(psi / (2 * phiF))) : 0;
  const psiAt = px => {
    if (psi > 0) return px < xdPx ? psi * Math.pow(1 - px / xdPx, 2) : 0;
    return psi * Math.exp(-px / 22);
  };
  const Ei = px => s * (phiF - psiAt(px));
  const curve = (fn, color, dash, lw) => {
    ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.setLineDash(dash);
    ctx.beginPath();
    for (let px = 0; px <= sw; px += 4) {
      const X = xs0 + px, Yy = Y(fn(px));
      if (px === 0) ctx.moveTo(X, Yy); else ctx.lineTo(X, Yy);
    }
    ctx.stroke(); ctx.setLineDash([]);
  };
  curve(px => Ei(px) + 0.56, '#38bdf8', [], 2.6);   // Ec
  curve(px => Ei(px) - 0.56, '#f43f5e', [], 2.6);   // Ev
  curve(px => Ei(px), 'rgba(148,163,184,0.7)', [3, 4], 1.4);  // Ei
  ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.setLineDash([8, 5]);
  ctx.beginPath(); ctx.moveTo(xs0, yEF); ctx.lineTo(bx + bw, yEF); ctx.stroke(); ctx.setLineDash([]);

  // Banda de condução do SiO2 (barreira ~3,15 eV)
  ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(xo0, yMet - 3.15 * sc);
  ctx.lineTo(xs0, Y(Ei(0) + 0.56 + 3.15));
  ctx.stroke();

  // Zona de depleção sombreada
  if (xdPx > 0) {
    ctx.fillStyle = 'rgba(168,85,247,0.12)';
    ctx.fillRect(xs0, by, xdPx, bh);
    ctx.strokeStyle = 'rgba(168,85,247,0.6)'; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(xs0 + xdPx, by); ctx.lineTo(xs0 + xdPx, by + bh); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#c4b5fd'; ctx.font = '11px Inter, sans-serif';
    ctx.fillText('x_d (depleção)', xs0 + xdPx - 85, by + bh - 10);
  }

  // Portadores na superfície (inversão = minoritários; acumulação = majoritários)
  const t = performance.now() / 1000;
  const showCar = regime === 'INVERSÃO FORTE' || regime === 'ACUMULAÇÃO';
  if (showCar) {
    const isElectron = regime === 'INVERSÃO FORTE' ? s > 0 : s < 0;
    const yC = isElectron ? Y(Ei(0) + 0.56) : Y(Ei(0) - 0.56);
    mosCarriers.forEach((p, i) => {
      const px = xs0 + 3 + ((p.x + t * 0.35 + i * 0.013) % 1) * 18;
      const py = yC + (isElectron ? 6 : -6) + Math.sin(t * 3 + i) * 3 + (p.y - 0.5) * 8;
      ctx.fillStyle = isElectron ? '#7dd3fc' : '#fda4af';
      ctx.beginPath(); ctx.arc(px, py, 2.3, 0, Math.PI * 2); ctx.fill();
    });
  }
  ctx.restore();

  // Rótulos
  ctx.font = 'bold 12px Inter, sans-serif';
  ctx.fillStyle = '#fde68a'; ctx.fillText('Metal', bx + 8, by + 20);
  ctx.fillStyle = '#cbd5e1'; ctx.fillText('SiO₂', xo0 + 2, by + 20);
  ctx.fillStyle = '#38bdf8'; ctx.fillText('Ec', bx + bw - 28, Y(Ei(sw) + 0.56) - 6);
  ctx.fillStyle = '#f43f5e'; ctx.fillText('Ev', bx + bw - 28, Y(Ei(sw) - 0.56) + 14);
  ctx.fillStyle = '#facc15'; ctx.fillText('E_F', bx + bw - 28, yEF - 6);
  ctx.fillStyle = '#fbbf24'; ctx.fillText(`E_F metal = E_F − qV_G (V_G = ${fmtSign(VG)} V)`, bx + 6, by + bh - 8 > yMet + 14 ? yMet + 14 : yMet - 8);
  ctx.fillStyle = colReg; ctx.font = 'bold 13px Inter, sans-serif';
  ctx.fillText(`${regime} · ψs = ${(s * psi).toFixed(2)} V`, bx + bw - 235, by + 20);
  ctx.strokeStyle = '#475569'; ctx.lineWidth = 1; ctx.strokeRect(bx, by, bw, bh);

  // --- Painel direito: composição de V_T ---
  const gx = 705, gy = 62;
  title(ctx, 'De onde vem V_T? (soma dos termos)', gx);
  const rows = [
    ['φ_ms', phims, '#f59e0b'],
    ['−Q_i/C_ox', -QiC, '#fb7185'],
    [s > 0 ? '+2φ_F' : '−2|φ_F|', s * 2 * phiF, '#38bdf8'],
    [s > 0 ? '+|Q_B|/C_ox' : '−|Q_B|/C_ox', s * QBC, '#a78bfa'],
    ['V_T', VT, '#10b981'],
  ];
  const maxAbs = Math.max(1.2, ...rows.map(r => Math.abs(r[1])));
  const zx = gx + 205, pxV = 165 / maxAbs;
  ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(zx, gy + 8); ctx.lineTo(zx, gy + 5 * 62); ctx.stroke();
  let acc = 0;
  rows.forEach((r, i) => {
    const yy = gy + 22 + i * 58;
    const isTotal = i === rows.length - 1;
    const start = isTotal ? 0 : acc;
    const end = isTotal ? r[1] : acc + r[1];
    if (!isTotal) acc = end;
    ctx.fillStyle = r[2]; ctx.globalAlpha = 0.85;
    ctx.fillRect(zx + Math.min(start, end) * pxV, yy, Math.abs(end - start) * pxV, 28);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 12px Inter, sans-serif';
    ctx.fillText(r[0], gx, yy + 18);
    ctx.font = '12px monospace';
    ctx.fillText(fmtSign(r[1], 3) + ' V', gx + 85 > zx - 70 ? gx + 85 : gx + 85, yy + 18 + 0);
  });
  ctx.fillStyle = '#94a3b8'; ctx.font = '11px Inter, sans-serif';
  ctx.fillText('barras empilhadas: cada termo parte de onde o anterior terminou', gx, gy + 5 * 58 + 38);
  ctx.fillText(`C_ox = ${(Cox * 1e7).toFixed(3)}×10⁻⁷ F/cm²   γ = ${gam.toFixed(3)} V^½`, gx, gy + 5 * 58 + 56);
}

// ============================================================================
// SIMULADOR 6: Impacto de t_ox — comparação lado a lado (L4 Q3)
// ============================================================================
function updateAndDrawSim6() {
  const canvas = $('canvas-sim-6');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;

  const VT1 = parseFloat($('s6-VT1').value);
  const phif = parseFloat($('s6-phif').value);
  const tox1 = parseFloat($('s6-tox1').value);
  const tox2 = parseFloat($('s6-tox2').value);
  const VG = parseFloat($('s6-VG').value);

  $('s6-VT1-val').textContent = VT1.toFixed(2) + ' V';
  $('s6-phif-val').textContent = phif.toFixed(2) + ' V';
  $('s6-tox1-val').textContent = tox1.toFixed(0) + ' Å';
  $('s6-tox2-val').textContent = tox2.toFixed(0) + ' Å';
  $('s6-VG-val').textContent = VG.toFixed(2) + ' V';

  // φms = 0 e Qi = 0  =>  VT = 2φf + |QB|/Cox  e  |QB|/Cox ∝ tox
  const dep1 = Math.max(0, VT1 - 2 * phif);
  const dep2 = dep1 * (tox2 / tox1);
  const VT2 = 2 * phif + dep2;
  const f = (vg, vt, tox) => (vg > vt ? (vg - vt) * (vg - vt) / tox : 0);   // ID ∝ Cox (VG−VT)^2
  const I1 = f(VG, VT1, tox1), I2 = f(VG, VT2, tox2);
  const ratio = I2 > 0 ? I1 / I2 : NaN;

  $('r6-VT2').textContent = VT2.toFixed(3) + ' V';
  $('r6-Cox').textContent = 'C_ox2 / C_ox1 = ' + (tox1 / tox2).toFixed(2);
  $('r6-ratio').textContent = isNaN(ratio) ? '— (corte)' : ratio.toFixed(4);

  clearCanvas(ctx, W, H);
  title(ctx, 'Mesmo substrato, dois óxidos: V_T e C_ox mudam juntos', 35);

  // --- Esquerda: duas estruturas ---
  const colW = 255, colGap = 30, baseY = 335;
  const draw = (cx, tox, VT, label, color, depTerm) => {
    const oxPx = Math.max(6, tox * 0.28), gatePx = 24;
    const top = baseY - 120;
    // substrato
    ctx.fillStyle = '#1e293b'; ctx.fillRect(cx, top, colW, 120 + 40);
    ctx.strokeStyle = '#475569'; ctx.strokeRect(cx, top, colW, 160);
    // depleção (mesma profundidade nos dois: N_A igual)
    ctx.fillStyle = 'rgba(168,85,247,0.2)'; ctx.fillRect(cx, top, colW, 70);
    ctx.fillStyle = '#c4b5fd'; ctx.font = '11px Inter, sans-serif';
    ctx.fillText('depleção (mesma |Q_B|)', cx + 50, top + 45);
    // óxido e gate
    ctx.fillStyle = 'rgba(148,163,184,0.45)'; ctx.fillRect(cx, top - oxPx, colW, oxPx);
    ctx.fillStyle = '#f59e0b'; ctx.fillRect(cx, top - oxPx - gatePx, colW, gatePx);
    ctx.fillStyle = '#0f172a'; ctx.font = 'bold 11px Inter, sans-serif';
    ctx.fillText(`t_ox = ${tox.toFixed(0)} Å`, cx + 8, top - oxPx - 8);
    // campo (setas de linhas de fluxo ~ C_ox)
    const lines = Math.round(60 / Math.max(10, tox * 0.28) * 3);
    ctx.strokeStyle = 'rgba(250,204,21,0.8)'; ctx.lineWidth = 1.2;
    for (let i = 0; i < Math.min(lines, 20); i++) {
      const xx = cx + 14 + i * ((colW - 28) / Math.max(1, Math.min(lines, 20) - 1));
      ctx.beginPath(); ctx.moveTo(xx, top - oxPx + 1); ctx.lineTo(xx, top - 1); ctx.stroke();
    }
    ctx.fillStyle = color; ctx.font = 'bold 13px Inter, sans-serif';
    ctx.fillText(label, cx, 52);
    ctx.font = '12px monospace'; ctx.fillStyle = '#e2e8f0';
    ctx.fillText(`V_T = 2φf + |Q_B|/C_ox = ${(2 * phif).toFixed(2)} + ${depTerm.toFixed(2)} = ${VT.toFixed(2)} V`, cx, baseY + 40);
    // partículas (canal) se VG > VT
    if (VG > VT) {
      const tt = performance.now() / 1000;
      for (let i = 0; i < 28; i++) {
        const px = cx + ((mosCarriers[i].x + tt * 0.4) % 1) * colW;
        ctx.fillStyle = '#7dd3fc';
        ctx.beginPath(); ctx.arc(px, top + 4 + mosCarriers[i].y * 8, 2.2, 0, Math.PI * 2); ctx.fill();
      }
    }
  };
  draw(35, tox1, VT1, `Dispositivo 1 (t_ox = ${tox1.toFixed(0)} Å)`, '#38bdf8', dep1);
  draw(35 + colW + colGap, tox2, VT2, `Dispositivo 2 (t_ox = ${tox2.toFixed(0)} Å)`, '#10b981', dep2);

  // barras de overdrive
  const bx = 35, by = 372;
  ctx.fillStyle = '#94a3b8'; ctx.font = '11px Inter, sans-serif';
  ctx.fillText(`V_G − V_T:  D1 = ${(VG - VT1).toFixed(2)} V   |   D2 = ${(VG - VT2).toFixed(2)} V`, bx, by + 24);

  // --- Direita: curvas I_D normalizadas ---
  const gx = 635, gy = 65, gw = 470, gh = 320;
  title(ctx, 'I_D(sat) × V_G  (normalizado por C_ox)', gx);
  const maxVG = 6.0;
  const ymax = Math.max(f(maxVG, VT1, tox1), f(maxVG, VT2, tox2), 1e-9) * 1.05;
  drawAxes(ctx, gx, gy, gw, gh, 'V_G (V)', 'I_D (u.a.)', 0, maxVG, 0, 1);
  const plot = (vt, tox, color) => {
    ctx.strokeStyle = color; ctx.lineWidth = 2.6; ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const vg = (i / 120) * maxVG;
      const px = gx + (vg / maxVG) * gw, py = gy + gh - (f(vg, vt, tox) / ymax) * gh;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.setLineDash([4, 4]); ctx.lineWidth = 1.2;
    const vx = gx + (vt / maxVG) * gw;
    ctx.beginPath(); ctx.moveTo(vx, gy); ctx.lineTo(vx, gy + gh); ctx.stroke(); ctx.setLineDash([]);
  };
  plot(VT1, tox1, '#38bdf8');
  plot(VT2, tox2, '#10b981');
  const vgx = gx + (VG / maxVG) * gw;
  ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]);
  ctx.beginPath(); ctx.moveTo(vgx, gy); ctx.lineTo(vgx, gy + gh); ctx.stroke(); ctx.setLineDash([]);
  [[I1, '#38bdf8'], [I2, '#10b981']].forEach(([val, c]) => {
    ctx.fillStyle = c; ctx.beginPath();
    ctx.arc(vgx, gy + gh - (val / ymax) * gh, 6, 0, Math.PI * 2); ctx.fill();
  });
  ctx.font = 'bold 12px Inter, sans-serif';
  ctx.fillStyle = '#38bdf8'; ctx.fillText('— D1', gx + 15, gy + 20);
  ctx.fillStyle = '#10b981'; ctx.fillText('— D2', gx + 15, gy + 38);
  ctx.fillStyle = '#facc15';
  ctx.fillText(`I_D1 / I_D2 = ${isNaN(ratio) ? '—' : ratio.toFixed(4)}`, gx + 15, gy + 58);
}

// ============================================================================
// SIMULADOR 7: Circuito BJT animado — corrente de base e saturação (L5 Q2)
// ============================================================================
const bjtDots = Array.from({ length: 36 }, (_, i) => ({ t: Math.random(), path: i % 3 }));

function updateAndDrawSim7() {
  const canvas = $('canvas-sim-7');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;

  const iB = parseFloat($('s7-IB').value);   // µA
  $('s7-IB-val').textContent = iB.toFixed(2) + ' µA';

  const beta = 550, Vp = 5.0, RC = 1000, VBE = 0.7;
  const ICsat = ((Vp - VBE) / RC) * 1e3;       // mA (V_CB = 0)
  const ICfree = beta * iB * 1e-3;             // mA
  const sat = ICfree >= ICsat - 1e-9;
  const IC = sat ? ICsat : ICfree;
  const VRC = IC * 1e-3 * RC;
  const VCE = Vp - VRC;
  const VCB = VCE - VBE;
  const IE = IC + iB * 1e-3;

  $('r7-IC').textContent = IC.toFixed(2) + ' mA';
  $('r7-VCE').textContent = VCE.toFixed(2) + ' V';
  $('r7-VCB').textContent = fmtSign(VCB) + ' V';
  $('r7-reg').textContent = sat ? (iB > 7.83 ? 'SATURAÇÃO PROFUNDA' : 'LIMIAR DA SATURAÇÃO') : 'ATIVA NORMAL';
  $('r7-reg').style.color = sat ? '#facc15' : '#38bdf8';

  clearCanvas(ctx, W, H);
  title(ctx, 'Circuito da Q2: V+ = 5 V, R_C = 1 kΩ, β = 550, V_BE = 0,7 V', 35);

  const cx = 400, bx = 360;
  const yTop = 55, yRC1 = 95, yRC2 = 175, yC = 215, yBase = 270, yE = 325, yGnd = 365;
  ctx.lineWidth = 2.4; ctx.strokeStyle = '#94a3b8'; ctx.fillStyle = '#e2e8f0';

  // fios
  ctx.beginPath(); ctx.moveTo(cx - 40, yTop); ctx.lineTo(cx + 40, yTop); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx, yTop); ctx.lineTo(cx, yRC1); ctx.stroke();
  zigzag(ctx, cx, yRC1, cx, yRC2, 8, 10);
  ctx.beginPath(); ctx.moveTo(cx, yRC2); ctx.lineTo(cx, yC); ctx.lineTo(cx, yC + 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx, yC); ctx.lineTo(cx + 60, yC); ctx.stroke();       // Out
  ctx.fillStyle = '#94a3b8'; ctx.beginPath(); ctx.arc(cx, yC, 4, 0, Math.PI * 2); ctx.fill();
  ctx.font = '12px Inter, sans-serif'; ctx.fillText('Out', cx + 66, yC + 4);
  ctx.fillText('V+ = 5 V', cx + 48, yTop + 4);
  ctx.fillText('R_C = 1 kΩ', cx + 22, (yRC1 + yRC2) / 2 + 4);

  // transistor
  ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(bx, yBase - 38); ctx.lineTo(bx, yBase + 38); ctx.stroke();       // base bar
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(bx, yBase - 22); ctx.lineTo(cx, yBase - 55); ctx.lineTo(cx, yC); ctx.stroke(); // coletor
  ctx.beginPath(); ctx.moveTo(bx, yBase + 22); ctx.lineTo(cx, yBase + 55); ctx.lineTo(cx, yE + 30); ctx.stroke(); // emissor
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath(); ctx.moveTo(cx - 3, yBase + 55); ctx.lineTo(cx - 17, yBase + 42); ctx.lineTo(cx - 20, yBase + 54); ctx.closePath(); ctx.fill();
  // fio de base + R_B
  ctx.strokeStyle = '#94a3b8';
  ctx.beginPath(); ctx.moveTo(70, yBase); ctx.lineTo(125, yBase); ctx.stroke();
  zigzag(ctx, 125, yBase, 235, yBase, 8, 10);
  ctx.beginPath(); ctx.moveTo(235, yBase); ctx.lineTo(bx, yBase); ctx.stroke();
  ctx.fillStyle = '#e2e8f0'; ctx.fillText('In', 42, yBase + 4); ctx.fillText('R_B', 165, yBase - 18);
  // terra
  ctx.beginPath(); ctx.moveTo(cx, yE + 30); ctx.lineTo(cx, yGnd); ctx.stroke();
  [18, 12, 6].forEach((w, i) => { ctx.beginPath(); ctx.moveTo(cx - w, yGnd + i * 5); ctx.lineTo(cx + w, yGnd + i * 5); ctx.stroke(); });

  // junções coloradas
  ctx.font = 'bold 12px Inter, sans-serif';
  ctx.fillStyle = '#34d399'; ctx.fillText('BE: direta (0,7 V)', bx - 125, yBase + 68);
  ctx.fillStyle = VCB > 0.001 ? '#38bdf8' : '#facc15';
  ctx.fillText(VCB > 0.001 ? 'CB: reversa' : 'CB: direta (V_CB ≤ 0)', cx + 18, yBase - 62);

  // portadores animados nos três caminhos
  const paths = [
    { pts: [[cx, yTop], [cx, yBase - 55], [bx, yBase - 22]], rate: IC },        // coletor
    { pts: [[70, yBase], [bx, yBase]], rate: iB * 1e-3 * 25 },                  // base (exagerada p/ visibilidade)
    { pts: [[bx, yBase + 22], [cx, yBase + 55], [cx, yE + 30], [cx, yGnd]], rate: IE },
  ];
  const lens = paths.map(p => p.pts.reduce((a, pt, i) => i ? a + Math.hypot(pt[0] - p.pts[i - 1][0], pt[1] - p.pts[i - 1][1]) : 0, 0));
  bjtDots.forEach((d, i) => {
    const P = paths[d.path];
    d.t = (d.t + 0.0008 + Math.min(0.012, P.rate * 0.0026)) % 1;
    let dist = d.t * lens[d.path];
    for (let k = 1; k < P.pts.length; k++) {
      const a = P.pts[k - 1], b = P.pts[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (dist <= L) {
        const u = dist / L;
        ctx.fillStyle = d.path === 1 ? '#fbbf24' : '#7dd3fc';
        ctx.beginPath(); ctx.arc(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, d.path === 1 ? 3.6 : 3, 0, Math.PI * 2); ctx.fill();
        break;
      }
      dist -= L;
    }
  });

  // anotações
  ctx.font = 'bold 12px monospace';
  ctx.fillStyle = '#fbbf24'; ctx.fillText(`i_B = ${iB.toFixed(2)} µA`, 75, yBase - 18);
  ctx.fillStyle = '#7dd3fc'; ctx.fillText(`I_C = ${IC.toFixed(2)} mA`, cx + 20, yBase - 95);
  ctx.fillStyle = '#f8fafc'; ctx.fillText(`V_RC = ${VRC.toFixed(2)} V`, cx + 112, (yRC1 + yRC2) / 2 + 4);
  ctx.fillText(`V_CE = ${VCE.toFixed(2)} V`, cx + 78, yC + 22);
  if (!sat) { ctx.fillStyle = '#94a3b8'; ctx.font = '11px Inter, sans-serif'; ctx.fillText(`β·i_B = ${ICfree.toFixed(2)} mA < ${ICsat.toFixed(2)} mA`, 75, yBase + 48); }
  else { ctx.fillStyle = '#facc15'; ctx.font = '11px Inter, sans-serif'; ctx.fillText(`β·i_B = ${ICfree.toFixed(2)} mA > ${ICsat.toFixed(2)} mA → I_C limitada pelo circuito`, 75, yBase + 48); }

  // --- Direita: I_C × i_B ---
  const gx = 700, gy = 65, gw = 400, gh = 320;
  title(ctx, 'I_C × i_B — onde o transistor satura', gx);
  const maxIB = 20, maxIC = 12;
  drawAxes(ctx, gx, gy, gw, gh, 'i_B (µA)', 'I_C (mA)', 0, maxIB, 0, maxIC);
  ctx.strokeStyle = '#475569'; ctx.setLineDash([5, 5]); ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(gx, gy + gh); ctx.lineTo(gx + gw, gy + gh - (beta * maxIB * 1e-3 / maxIC) * gh); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#64748b'; ctx.font = '11px Inter, sans-serif'; ctx.fillText('β·i_B (sem limite)', gx + 220, gy + 14);
  ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3; ctx.beginPath();
  const ibKnee = ICsat / (beta * 1e-3);
  ctx.moveTo(gx, gy + gh);
  ctx.lineTo(gx + (ibKnee / maxIB) * gw, gy + gh - (ICsat / maxIC) * gh);
  ctx.lineTo(gx + gw, gy + gh - (ICsat / maxIC) * gh);
  ctx.stroke();
  ctx.fillStyle = 'rgba(250,204,21,0.1)';
  ctx.fillRect(gx + (ibKnee / maxIB) * gw, gy, gw - (ibKnee / maxIB) * gw, gh);
  ctx.fillStyle = '#facc15'; ctx.font = '11px monospace';
  ctx.fillText(`i_B,min = ${ibKnee.toFixed(2)} µA`, gx + (ibKnee / maxIB) * gw + 6, gy + gh - 8);
  ctx.fillText('saturação', gx + gw - 75, gy + 30);
  ctx.fillStyle = sat ? '#facc15' : '#38bdf8';
  ctx.beginPath(); ctx.arc(gx + (iB / maxIB) * gw, gy + gh - (IC / maxIC) * gh, 7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
}

// ============================================================================
// SIMULADOR 8: Bandas do LED P-N+ — injeção, recombinação e fótons (L5 Q3)
// ============================================================================
const led8e = Array.from({ length: 22 }, () => ({ u: Math.random(), xr: 20 + Math.random() * 90 }));
const led8h = Array.from({ length: 22 }, () => ({ u: Math.random(), xr: 20 + Math.random() * 90 }));
let led8Photons = [];

function updateAndDrawSim8() {
  const canvas = $('canvas-sim-8');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;

  const V = parseFloat($('s8-V').value);
  const eta = parseFloat($('s8-eta').value);
  const Eg = parseFloat($('s8-Eg').value);
  $('s8-V-val').textContent = V.toFixed(2) + ' V';
  $('s8-eta-val').textContent = (eta * 100).toFixed(0) + '%';

  // Física Lista 5 Q3
  const Vth = k_eV * 300;
  const I0 = q_el * 0.04 * (30 * Math.pow(2.1e6, 2)) / (5e-4 * 5e16);
  const I = I0 * (Math.exp(V / Vth) - 1);
  const elPerS = I / q_el;
  const photons = eta * elPerS;
  const P = photons * Eg * q_el;
  $('r8-I').textContent = (I * 1e3).toFixed(3) + ' mA';
  $('r8-el').textContent = elPerS.toExponential(2) + ' /s';
  $('r8-ph').textContent = photons.toExponential(2) + ' /s';
  $('r8-P').textContent = (P * 1e3).toFixed(2) + ' mW';

  clearCanvas(ctx, W, H);
  title(ctx, 'Bandas do LED P-N⁺ em polarização direta (esquemático)', 35);

  const bx = 35, by = 50, bw = 600, bh = 360;
  const xj = bx + bw * 0.55;
  const sc = 140 / Eg;
  const yEv_p = by + 195;
  const Y = E => yEv_p - E * sc;
  const Ec_p = Eg, Ec_n = V + 0.07;     // E_Fn − E_Fp = qV ; N+ degenerado (E_Fn ≈ Ec + 0,05)
  const sig = px => 0.5 * (1 + Math.tanh((px - xj) / 26));
  const Ec = px => Ec_p + (Ec_n - Ec_p) * sig(px);
  const Ev = px => Ec(px) - Eg;

  ctx.fillStyle = '#0f172a'; ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = 'rgba(88,28,135,0.25)'; ctx.fillRect(bx, by, xj - bx, bh);
  ctx.fillStyle = 'rgba(8,47,73,0.4)'; ctx.fillRect(xj, by, bx + bw - xj, bh);
  ctx.strokeStyle = '#475569'; ctx.strokeRect(bx, by, bw, bh);

  const line = (fn, color, lw) => {
    ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.beginPath();
    for (let px = bx; px <= bx + bw; px += 4) {
      const yy = Y(fn(px)); if (px === bx) ctx.moveTo(px, yy); else ctx.lineTo(px, yy);
    }
    ctx.stroke();
  };
  line(Ec, '#38bdf8', 3); line(Ev, '#f43f5e', 3);
  // quase-níveis de Fermi
  ctx.setLineDash([7, 5]); ctx.lineWidth = 2;
  ctx.strokeStyle = '#a78bfa'; ctx.beginPath(); ctx.moveTo(bx, Y(0.12)); ctx.lineTo(xj + 10, Y(0.12)); ctx.stroke();
  ctx.strokeStyle = '#34d399'; ctx.beginPath(); ctx.moveTo(xj - 10, Y(V + 0.12)); ctx.lineTo(bx + bw, Y(V + 0.12)); ctx.stroke();
  ctx.setLineDash([]);

  ctx.font = 'bold 12px Inter, sans-serif';
  ctx.fillStyle = '#e9d5ff'; ctx.fillText('P  (N_A = 5×10¹⁶ cm⁻³)', bx + 14, by + 22);
  ctx.fillStyle = '#bae6fd'; ctx.fillText('N⁺', bx + bw - 40, by + 22);
  ctx.fillStyle = '#38bdf8'; ctx.fillText('Ec', bx + 6, Y(Ec_p) - 8);
  ctx.fillStyle = '#f43f5e'; ctx.fillText('Ev', bx + 6, Y(0) + 16);
  ctx.fillStyle = '#a78bfa'; ctx.fillText('E_Fp', bx + 6, Y(0.12) - 6);
  ctx.fillStyle = '#34d399'; ctx.fillText(`E_Fn = E_Fp + qV (${V.toFixed(2)} eV)`, bx + bw - 190, Y(V + 0.12) - 6);
  ctx.fillStyle = '#facc15';
  ctx.fillText(`Eg = ${Eg.toFixed(2)} eV`, xj - 120, (Y(Ec_p) + Y(0)) / 2);
  ctx.beginPath(); ctx.moveTo(xj - 60, Y(Ec_p) + 3); ctx.lineTo(xj - 60, Y(0) - 3); ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.2; ctx.stroke();
  const barrier = Math.max(0, Ec_p - Ec_n);
  ctx.fillStyle = '#fbbf24'; ctx.font = '11px Inter, sans-serif';
  ctx.fillText(`barreira ≈ ${barrier.toFixed(2)} eV (V reduz a barreira)`, xj - 70, Y(Ec_p) - 14);

  // dinâmica: elétrons N+→P na Ec, lacunas P→N na Ev, recombinação emite fóton
  const activity = Math.min(1, Math.log10(1 + photons / 1e13) / 3.5);
  const count = Math.floor(led8e.length * activity);
  const colPh = Eg >= 2.5 ? '#38bdf8' : (Eg >= 2.1 ? '#10b981' : (Eg >= 1.75 ? '#f43f5e' : '#fca5a5'));
  for (let i = 0; i < count; i++) {
    const e = led8e[i], h = led8h[i];
    e.u += 0.006 + 0.01 * activity;
    h.u += 0.006 + 0.01 * activity;
    const xe = (bx + bw - 25) - e.u * ((bx + bw - 25) - (xj - e.xr));
    const xh = (bx + 25) + h.u * ((xj - h.xr) - (bx + 25));
    if (e.u >= 1) {
      e.u = 0;
      if (Math.random() < eta) led8Photons.push({ x: xj - e.xr, y: (Y(Ec_p) + Y(0)) / 2, vx: (Math.random() - 0.5) * 2.4, vy: -1 - Math.random() * 1.2, life: 0 });
      else led8Photons.push({ x: xj - e.xr, y: (Y(Ec_p) + Y(0)) / 2, vx: 0, vy: 0, life: 0.55, heat: true });
    }
    if (h.u >= 1) h.u = 0;
    ctx.fillStyle = '#7dd3fc'; ctx.beginPath(); ctx.arc(xe, Y(Ec(xe)), 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fda4af'; ctx.beginPath(); ctx.arc(xh, Y(Ev(xh)), 4, 0, Math.PI * 2); ctx.fill();
  }
  led8Photons = led8Photons.filter(p => p.life < 1).slice(-70);
  led8Photons.forEach(p => {
    p.x += p.vx; p.y += p.vy; p.life += 0.018;
    ctx.globalAlpha = Math.max(0, 1 - p.life);
    ctx.fillStyle = p.heat ? '#94a3b8' : colPh;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.heat ? 3 : 5, 0, Math.PI * 2); ctx.fill();
    if (!p.heat) { ctx.font = 'bold 11px serif'; ctx.fillText('hν', p.x + 6, p.y - 4); }
    ctx.globalAlpha = 1;
  });
  if (activity <= 0.05) {
    ctx.fillStyle = '#94a3b8'; ctx.font = '13px Inter, sans-serif';
    ctx.fillText('Aumente V (> 0,85 V) para a barreira cair e a injeção começar', bx + 120, by + bh - 20);
  }

  // --- Direita: cascata corrente → elétrons → fótons → potência ---
  const gx = 690, gy = 62;
  title(ctx, 'Da corrente à luz (Q3)', gx);
  const steps = [
    ['I = I₀(e^{V/Vth} − 1)', (I * 1e3).toFixed(3) + ' mA', '#38bdf8', 1],
    ['÷ q  →  elétrons injetados/s', elPerS.toExponential(2), '#7dd3fc', 1],
    [`× η_Q (${(eta * 100).toFixed(0)}%)  →  fótons/s`, photons.toExponential(2), colPh, eta],
    ['× E_g  →  potência óptica', (P * 1e3).toFixed(2) + ' mW', '#facc15', eta],
  ];
  steps.forEach((st, i) => {
    const yy = gy + 15 + i * 82;
    ctx.fillStyle = '#1e293b'; ctx.fillRect(gx, yy, 410, 58);
    ctx.fillStyle = st[2]; ctx.globalAlpha = 0.8; ctx.fillRect(gx, yy, Math.max(6, 410 * st[3]), 6); ctx.globalAlpha = 1;
    ctx.fillStyle = '#cbd5e1'; ctx.font = '12px Inter, sans-serif'; ctx.fillText(st[0], gx + 12, yy + 26);
    ctx.fillStyle = '#f8fafc'; ctx.font = 'bold 17px monospace'; ctx.fillText(st[1], gx + 12, yy + 48);
    if (i < steps.length - 1) { ctx.fillStyle = '#64748b'; ctx.fillText('▼', gx + 195, yy + 73); }
  });
}
