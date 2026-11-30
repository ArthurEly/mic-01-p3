// ============================================================================
// MIC 01 (P3) - Física de Dispositivos Semicondutores
// Simuladores Interativos em JavaScript (HTML5 Canvas a 60 FPS)
// ============================================================================

function switchMainTab(tabId, btnEl) {
  document.querySelectorAll('.tab-section').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
  const target = document.getElementById(tabId);
  if (target) target.classList.add('active');
  if (btnEl) btnEl.classList.add('active');
}

let activeSimIndex = 1;
function switchSimTab(index, btnEl) {
  activeSimIndex = index;
  document.querySelectorAll('.sim-panel').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.sim-tab-btn').forEach(el => el.classList.remove('active'));
  const panel = document.getElementById('sim-panel-' + index);
  if (panel) panel.classList.add('active');
  if (btnEl) btnEl.classList.add('active');
}

function jumpToPreset(simIdx, presetName) {
  const mainSimBtn = document.querySelector('.tab-btn[data-tab="tab-simuladores"]');
  switchMainTab('tab-simuladores', mainSimBtn);
  const simBtn = document.querySelector(`.sim-tab-btn[data-sim="${simIdx}"]`);
  switchSimTab(simIdx, simBtn);
  applyPreset(presetName);
  window.scrollTo({ top: 180, behavior: 'smooth' });
}

// Constantes físicas (mesmas da Lista 4 e Lista 5)
const q_el = 1.6e-19;
const k_eV = 8.62e-5;
const eps_s = 1.0443e-12;   // F/cm (Si)
const eps_ox = 3.4515e-13;  // F/cm (SiO2)
const ni_300 = 1.02e10;     // cm^-3

// Partículas para animações
const mosCarriers = Array.from({ length: 65 }, () => ({
  x: Math.random(),
  y: Math.random(),
  vy: (Math.random() - 0.5) * 0.015
}));

const bulkCarriers = Array.from({ length: 50 }, () => ({
  x: Math.random(),
  y: Math.random()
}));

const bjtElectrons = Array.from({ length: 60 }, () => ({
  x: Math.random(),
  y: Math.random(),
  speed: 0.6 + Math.random() * 0.7
}));

const ledElectrons = Array.from({ length: 40 }, () => ({
  x: Math.random(),
  y: 0.15 + Math.random() * 0.7,
  phase: Math.random()
}));

const ledPhotons = Array.from({ length: 28 }, () => ({
  x: 0.45 + Math.random() * 0.15,
  y: 0.15 + Math.random() * 0.7,
  vx: 0.008 + Math.random() * 0.012,
  vy: (Math.random() - 0.5) * 0.014,
  life: Math.random()
}));

// Presets exatos das Listas 4 e 5
function applyPreset(name) {
  if (name === 'L4Q1a') {
    setS1('NMOS', 3.0, 5.0, 8.0, 0.42, 288);
  } else if (name === 'L4Q1b') {
    setS1('NMOS', 3.0, 2.0, 8.0, 0.42, 288);
  } else if (name === 'L4Q1c') {
    setS1('NMOS', 3.0, 6.0, 2.0, 0.42, 288);
  } else if (name === 'L4Q2b') {
    setS1('NMOS', 0.41, 2.0, 6.0, 0.69, 200);
  } else if (name === 'L4Q3_200') {
    setS1('NMOS', 1.42, 3.0, 4.0, 0.50, 200);
  } else if (name === 'L4Q3_100') {
    setS1('NMOS', 0.92, 3.0, 4.0, 1.00, 100);
  } else if (name === 'L4Q5_5') {
    setS1('PMOS', -1.03, -5.0, -5.0, 1.94, 80);
  } else if (name === 'L4Q5_7') {
    setS1('PMOS', -1.03, -7.0, -7.0, 1.94, 80);
  } else if (name === 'L4Q4') {
    document.getElementById('s2-tox').value = 100;
    document.getElementById('s2-logNA').value = Math.log10(4e14).toFixed(2);
    document.getElementById('s2-VFB').value = -0.20;
    document.getElementById('s2-VG').value = 5.00;
    document.getElementById('s2-VD').value = 4.00;
  } else if (name === 'L4Q4_highN') {
    document.getElementById('s2-tox').value = 150;
    document.getElementById('s2-logNA').value = 17.0;
    document.getElementById('s2-VFB').value = -0.80;
    document.getElementById('s2-VG').value = 5.00;
    document.getElementById('s2-VD').value = 4.00;
  } else if (name === 'L5Q1_300K') {
    document.getElementById('s3-VBE').value = 0.70;
    document.getElementById('s3-T').value = 26.85; // 300 K
    document.getElementById('s3-IB').value = 7.82;
  } else if (name === 'L5Q1_55C') {
    document.getElementById('s3-VBE').value = 0.70;
    document.getElementById('s3-T').value = 55.0;
    document.getElementById('s3-IB').value = 7.82;
  } else if (name === 'L5Q2_active') {
    document.getElementById('s3-VBE').value = 0.70;
    document.getElementById('s3-T').value = 26.85;
    document.getElementById('s3-IB').value = 4.00;
  } else if (name === 'L5Q2_sat') {
    document.getElementById('s3-VBE').value = 0.70;
    document.getElementById('s3-T').value = 26.85;
    document.getElementById('s3-IB').value = 7.82;
  } else if (name === 'L5Q2_deep') {
    document.getElementById('s3-VBE').value = 0.70;
    document.getElementById('s3-T').value = 26.85;
    document.getElementById('s3-IB').value = 18.0;
  } else if (name === 'L5Q3') {
    document.getElementById('s4-V').value = 1.00;
    document.getElementById('s4-eta').value = 0.70;
    document.getElementById('s4-Eg').value = '1.42';
  } else if (name === 'L4Q2_acc') {
    setS5('NMOS', 17, 200, 5, 4.1, -2.0);
  } else if (name === 'L4Q2_dep') {
    setS5('NMOS', 17, 200, 5, 4.1, -0.5);
  } else if (name === 'L4Q2_inv') {
    setS5('NMOS', 17, 200, 5, 4.1, 2.0);
  } else if (name === 'L4Q5_dep') {
    setS5('PMOS', 15, 80, 5, 4.1, -0.7);
  } else if (name === 'L4Q5_inv') {
    setS5('PMOS', 15, 80, 5, 4.1, -5.0);
  } else if (name === 'L4Q3_cmp') {
    setVals({ 's6-VT1': 1.42, 's6-phif': 0.21, 's6-tox1': 200, 's6-tox2': 100, 's6-VG': 3.0 });
  } else if (name === 'L5Q2c_active') {
    setVals({ 's7-IB': 4.0 });
  } else if (name === 'L5Q2c_sat') {
    setVals({ 's7-IB': 7.82 });
  } else if (name === 'L5Q2c_deep') {
    setVals({ 's7-IB': 18.0 });
  } else if (name === 'L5Q3_bands') {
    setVals({ 's8-V': 1.0, 's8-eta': 0.7, 's8-Eg': '1.42' });
  } else if (name === 'L5Q3_low') {
    setVals({ 's8-V': 0.6, 's8-eta': 0.7, 's8-Eg': '1.42' });
  }
}

function setVals(obj) {
  Object.keys(obj).forEach(id => { document.getElementById(id).value = obj[id]; });
}

function setS5(type, logN, tox, Qi, phim, VG) {
  setVals({ 's5-type': type, 's5-logN': logN, 's5-tox': tox, 's5-Qi': Qi, 's5-phim': phim, 's5-VG': VG });
}

function setS1(type, vt, vg, vd, k, tox) {
  document.getElementById('s1-type').value = type;
  document.getElementById('s1-VT').value = vt;
  document.getElementById('s1-VG').value = vg;
  document.getElementById('s1-VD').value = vd;
  document.getElementById('s1-k').value = k;
  document.getElementById('s1-tox').value = tox;
}

// Utilitário de eixos para gráficos no Canvas
function drawAxes(ctx, x0, y0, w, h, xLabel, yLabel, xMin, xMax, yMin, yMax) {
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1;
  // Grid leve
  for (let i = 1; i <= 4; i++) {
    const gx = x0 + (w * i) / 4;
    const gy = y0 + (h * i) / 4;
    ctx.beginPath(); ctx.moveTo(gx, y0); ctx.lineTo(gx, y0 + h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x0, gy); ctx.lineTo(x0 + w, gy); ctx.stroke();
  }
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x0, y0 + h);
  ctx.lineTo(x0 + w, y0 + h);
  ctx.stroke();

  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 12px Inter, sans-serif';
  ctx.fillText(yLabel, x0 - 10, y0 - 8);
  ctx.fillText(xLabel, x0 + w - 55, y0 + h + 28);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '11px monospace';
  ctx.fillText(xMin.toFixed(1), x0 - 8, y0 + h + 15);
  ctx.fillText(xMax.toFixed(1), x0 + w - 22, y0 + h + 15);
  ctx.fillText(yMax.toFixed(1), x0 - 38, y0 + 10);
  ctx.fillText(yMin.toFixed(1), x0 - 30, y0 + h + 4);
}

// ============================================================================
// SIMULADOR 1: MOSFET (Canal, Pinch-off e Curvas ID x VD)
// ============================================================================
function updateAndDrawSim1() {
  const canvas = document.getElementById('canvas-sim-1');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;

  const type = document.getElementById('s1-type').value;
  const VT = parseFloat(document.getElementById('s1-VT').value);
  const VG = parseFloat(document.getElementById('s1-VG').value);
  const VD = parseFloat(document.getElementById('s1-VD').value);
  const k = parseFloat(document.getElementById('s1-k').value); // mA/V^2
  const tox = parseFloat(document.getElementById('s1-tox').value); // Angstroms

  document.getElementById('s1-VT-val').textContent = (VT >= 0 ? '+' : '') + VT.toFixed(2) + ' V';
  document.getElementById('s1-VG-val').textContent = (VG >= 0 ? '+' : '') + VG.toFixed(2) + ' V';
  document.getElementById('s1-VD-val').textContent = (VD >= 0 ? '+' : '') + VD.toFixed(2) + ' V';
  document.getElementById('s1-k-val').textContent = k.toFixed(2) + ' mA/V²';
  document.getElementById('s1-tox-val').textContent = tox.toFixed(0) + ' Å';

  const isNMOS = type === 'NMOS';
  const Vov = isNMOS ? (VG - VT) : (VT - VG); // overdrive magnitude when active
  const VDeff = isNMOS ? Math.max(0, VD) : Math.max(0, -VD);

  let regime = 'CORTE';
  let ID = 0; // magnitude in mA
  let VSAT = isNMOS ? Math.max(0, VG - VT) : Math.min(0, VG - VT);

  if (Vov <= 0) {
    regime = 'CORTE';
    ID = 0;
  } else if (VDeff < Vov) {
    regime = 'LINEAR (TRIODO)';
    ID = k * (Vov * VDeff - 0.5 * VDeff * VDeff);
  } else {
    regime = 'SATURAÇÃO (PINCH-OFF)';
    ID = 0.5 * k * Vov * Vov;
  }

  document.getElementById('r1-regime').textContent = regime;
  document.getElementById('r1-regime').style.color =
    regime === 'CORTE' ? '#f43f5e' : (regime.startsWith('LINEAR') ? '#38bdf8' : '#10b981');
  document.getElementById('r1-Vov').textContent = (Vov > 0 ? '+' : '') + Vov.toFixed(2) + ' V';
  document.getElementById('r1-Vsat').textContent = VSAT.toFixed(2) + ' V';
  document.getElementById('r1-ID').textContent = (isNMOS ? ID : -ID).toFixed(3) + ' mA';

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, W, H);

  // --- PAINEL ESQUERDO: Seção transversal animada ---
  const lx = 35, ly = 45, lw = 520, lh = 370;
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 14px Inter, sans-serif';
  ctx.fillText(`Estrutura ${type} — Formação de Canal & Pinch-off`, lx, 26);

  // Substrato
  const subY = ly + 110, subH = 240;
  ctx.fillStyle = isNMOS ? '#1e293b' : '#261e35';
  ctx.fillRect(lx, subY, lw, subH);
  ctx.strokeStyle = '#475569';
  ctx.strokeRect(lx, subY, lw, subH);
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 13px Inter, sans-serif';
  ctx.fillText(isNMOS ? 'Substrato Silício Tipo P (Na)' : 'Substrato Silício Tipo N (Nd)', lx + 165, subY + 215);

  // Source e Drain
  const sdW = 95, sdH = 65;
  const srcX = lx + 25, drnX = lx + lw - 25 - sdW;
  ctx.fillStyle = isNMOS ? '#0369a1' : '#be123c';
  ctx.fillRect(srcX, subY, sdW, sdH);
  ctx.fillRect(drnX, subY, sdW, sdH);
  ctx.strokeStyle = isNMOS ? '#38bdf8' : '#fb7185';
  ctx.strokeRect(srcX, subY, sdW, sdH);
  ctx.strokeRect(drnX, subY, sdW, sdH);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 13px Inter, sans-serif';
  ctx.fillText(isNMOS ? 'Fonte (N+)' : 'Fonte (P+)', srcX + 12, subY + 35);
  ctx.fillText(isNMOS ? 'Dreno (N+)' : 'Dreno (P+)', drnX + 12, subY + 35);
  ctx.font = '11px monospace';
  ctx.fillText('Vs = 0 V', srcX + 18, subY - 8);
  ctx.fillText(`Vd = ${VD.toFixed(1)} V`, drnX + 12, subY - 8);

  // Óxido (SiO2) com espessura proporcional a tox
  const oxH = 12 + (tox / 300) * 26;
  const chX1 = srcX + sdW, chX2 = drnX;
  const chLen = chX2 - chX1;
  ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.fillRect(chX1 - 10, subY - oxH, chLen + 20, oxH);
  ctx.strokeStyle = '#94a3b8';
  ctx.strokeRect(chX1 - 10, subY - oxH, chLen + 20, oxH);

  // Porta (Gate)
  const gateH = 26;
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(chX1 - 10, subY - oxH - gateH, chLen + 20, gateH);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 12px Inter, sans-serif';
  ctx.fillText(`Gate (Al)  Vg = ${VG.toFixed(2)} V   |   tox = ${tox} Å`, chX1 + 25, subY - oxH - 9);

  // Região de depleção sob o canal
  const depLeft = Vov > 0 ? 48 : Math.max(12, 30 + (isNMOS ? VG : -VG) * 4);
  const depRight = depLeft + Math.min(85, VDeff * 12);
  ctx.fillStyle = 'rgba(168, 85, 247, 0.14)';
  ctx.beginPath();
  ctx.moveTo(chX1, subY);
  ctx.lineTo(chX2, subY);
  ctx.lineTo(chX2, subY + depRight);
  ctx.lineTo(chX1, subY + depLeft);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(168, 85, 247, 0.55)';
  ctx.setLineDash([4, 4]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Canal de inversão (afunila até pinch-off quando VDeff >= Vov)
  if (Vov > 0) {
    const maxChThick = Math.min(36, 8 + Vov * 6.5);
    const pinchRatio = Math.min(1, VDeff / Vov);
    const rightThick = maxChThick * (1 - pinchRatio);
    const pinchX = VDeff >= Vov ? chX1 + chLen * (Vov / Math.max(VDeff, 0.01)) : chX2;

    ctx.fillStyle = isNMOS ? 'rgba(56, 189, 248, 0.55)' : 'rgba(244, 63, 94, 0.55)';
    ctx.beginPath();
    ctx.moveTo(chX1, subY);
    ctx.lineTo(pinchX, subY);
    ctx.lineTo(pinchX, subY + rightThick);
    ctx.lineTo(chX1, subY + maxChThick);
    ctx.closePath();
    ctx.fill();

    if (VDeff >= Vov) {
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 11px Inter, sans-serif';
      ctx.fillText('⚡ Pinch-off!', Math.min(chX2 - 70, pinchX - 28), subY + 20);
    }

    // Partículas animadas (elétrons no NMOS, lacunas no PMOS)
    const speedFactor = 0.002 + Math.min(0.02, ID * 0.0018);
    mosCarriers.forEach(p => {
      if (ID > 0.001) {
        p.x += speedFactor;
        if (p.x > 1) p.x = 0;
      }
      const px = chX1 + p.x * chLen;
      const localThick = px <= pinchX
        ? maxChThick + (rightThick - maxChThick) * ((px - chX1) / Math.max(1, pinchX - chX1))
        : 4;
      const py = subY + 3 + p.y * Math.max(4, localThick - 5);
      ctx.fillStyle = isNMOS ? '#7dd3fc' : '#fda4af';
      ctx.beginPath();
      ctx.arc(px, py, 2.7, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    ctx.fillStyle = '#f43f5e';
    ctx.font = 'bold 13px Inter, sans-serif';
    ctx.fillText('Sem canal de inversão (|Vg| < |Vt|)', chX1 + 35, subY + 24);
  }

  // --- PAINEL DIREITO: Curvas ID x VD ---
  const gx = 635, gy = 65, gw = 470, gh = 330;
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 14px Inter, sans-serif';
  ctx.fillText(`Curva Característica |ID| × |VD| (${type})`, gx, 26);

  const maxVD = 8.0;
  const maxVovPlot = 6.0;
  const maxID = Math.max(2.5, 0.5 * k * maxVovPlot * maxVovPlot * 1.1);
  drawAxes(ctx, gx, gy, gw, gh, '|VD| (V)', '|ID| (mA)', 0, maxVD, 0, maxID);

  // Curvas de família para vários Vov
  const ovList = [1, 2, 3, 4, 5];
  ovList.forEach(ov => {
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i <= 80; i++) {
      const vd = (i / 80) * maxVD;
      const id = vd < ov ? k * (ov * vd - 0.5 * vd * vd) : 0.5 * k * ov * ov;
      const px = gx + (vd / maxVD) * gw;
      const py = gy + gh - Math.min(1, id / maxID) * gh;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  });

  // Parábola de fronteira Linear/Saturação: ID = 0.5 * k * VD^2
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
  ctx.setLineDash([5, 5]);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i <= 60; i++) {
    const vd = (i / 60) * maxVovPlot;
    const id = 0.5 * k * vd * vd;
    if (id > maxID) break;
    const px = gx + (vd / maxVD) * gw;
    const py = gy + gh - (id / maxID) * gh;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  // Curva ativa atual (para o VG selecionado)
  if (Vov > 0) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    for (let i = 0; i <= 100; i++) {
      const vd = (i / 100) * maxVD;
      const id = vd < Vov ? k * (Vov * vd - 0.5 * vd * vd) : 0.5 * k * Vov * Vov;
      const px = gx + (vd / maxVD) * gw;
      const py = gy + gh - Math.min(1, id / maxID) * gh;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  // Ponto de operação atual
  const opX = gx + Math.min(1, VDeff / maxVD) * gw;
  const opY = gy + gh - Math.min(1, ID / maxID) * gh;
  ctx.fillStyle = '#10b981';
  ctx.beginPath();
  ctx.arc(opX, opY, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 12px monospace';
  ctx.fillText(`(${VDeff.toFixed(2)}V, ${ID.toFixed(2)}mA)`, Math.min(gx + gw - 125, opX + 10), Math.max(gy + 16, opY - 10));
}

// ============================================================================
// SIMULADOR 2: MOSFET Quadrático vs. Bulk-Charge (Lista 4 Q4)
// ============================================================================
function updateAndDrawSim2() {
  const canvas = document.getElementById('canvas-sim-2');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;

  const tox = parseFloat(document.getElementById('s2-tox').value); // Å
  const logNA = parseFloat(document.getElementById('s2-logNA').value);
  const VFB = parseFloat(document.getElementById('s2-VFB').value);
  const VG = parseFloat(document.getElementById('s2-VG').value);
  const VD = parseFloat(document.getElementById('s2-VD').value);
  const NA = Math.pow(10, logNA);

  document.getElementById('s2-tox-val').textContent = tox.toFixed(0) + ' Å';
  document.getElementById('s2-logNA-val').textContent = `10^${logNA.toFixed(2)} cm⁻³`;
  document.getElementById('s2-VFB-val').textContent = VFB.toFixed(2) + ' V';
  document.getElementById('s2-VG-val').textContent = VG.toFixed(2) + ' V';
  document.getElementById('s2-VD-val').textContent = VD.toFixed(2) + ' V';

  // Parâmetros da Q4: mun = 700, W/L = 10/2 = 5
  const mun = 700, WL = 5;
  const Vth = k_eV * 300;
  const Cox = eps_ox / (tox * 1e-8);
  const phiF = Vth * Math.log(NA / ni_300);
  const twoPhiF = 2 * phiF;
  const gamma = Math.sqrt(2 * eps_s * q_el * NA) / Cox;
  const VT = VFB + twoPhiF + gamma * Math.sqrt(twoPhiF);
  const k_mA = mun * Cox * WL * 1e3; // mA/V^2

  // Quadrático
  const VDsat_quad = Math.max(0, VG - VT);
  const ID_quad = VG <= VT ? 0 : (VD < VDsat_quad
    ? k_mA * ((VG - VT) * VD - 0.5 * VD * VD)
    : 0.5 * k_mA * VDsat_quad * VDsat_quad);

  // Bulk-charge
  const a = (gamma * gamma) / 2;
  const VDsat_bulk = VG <= VT ? 0 : Math.max(0, VG - VFB - twoPhiF + a * (1 - Math.sqrt(1 + 2 * (VG - VFB) / a)));
  function calcBulkID(vd) {
    if (VG <= VT) return 0;
    const v = Math.min(vd, VDsat_bulk);
    return k_mA * ((VG - VFB - twoPhiF - 0.5 * v) * v - (2 / 3) * gamma * (Math.pow(twoPhiF + v, 1.5) - Math.pow(twoPhiF, 1.5)));
  }
  const ID_bulk = calcBulkID(VD);

  document.getElementById('r2-VT').textContent = VT.toFixed(4) + ' V';
  document.getElementById('r2-gamma').textContent = gamma.toFixed(4) + ' V^0.5';
  document.getElementById('r2-IDquad').textContent = ID_quad.toFixed(2) + ' mA';
  document.getElementById('r2-IDbulk').textContent = ID_bulk.toFixed(2) + ' mA';

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, W, H);

  // --- ESQUERDA: Depleção Uniforme (Quadrático) vs. Depleção Crescente (Bulk-Charge) ---
  const lx = 35, ly = 60, lw = 510, lh = 310;
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 14px Inter, sans-serif';
  ctx.fillText('Física do Canal: Depleção Constante vs. Bulk-Charge', lx, 26);

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(lx, ly + 40, lw, lh - 40);
  ctx.strokeStyle = '#475569';
  ctx.strokeRect(lx, ly + 40, lw, lh - 40);

  // Gate + Óxido
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(lx, ly, lw, 22);
  ctx.fillStyle = 'rgba(148,163,184,0.4)';
  ctx.fillRect(lx, ly + 22, lw, 18);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 11px Inter, sans-serif';
  ctx.fillText(`Gate (Vg=${VG.toFixed(1)}V) | Óxido (tox=${tox}Å)`, lx + 145, ly + 15);

  const subTop = ly + 40;
  const xd0 = 45;
  const xdMax = Math.min(200, xd0 * Math.sqrt((twoPhiF + Math.min(VD, VDsat_bulk)) / twoPhiF));

  // Linha tracejada da depleção no Modelo Quadrático (constante)
  ctx.strokeStyle = '#38bdf8';
  ctx.setLineDash([6, 5]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(lx, subTop + xd0);
  ctx.lineTo(lx + lw, subTop + xd0);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#38bdf8';
  ctx.font = '11px Inter, sans-serif';
  ctx.fillText('Limite de depleção (Modelo Quadrático: Qb constante)', lx + 15, subTop + xd0 - 8);

  // Cunha de depleção do Modelo Bulk-Charge
  ctx.fillStyle = 'rgba(16, 185, 129, 0.18)';
  ctx.beginPath();
  ctx.moveTo(lx, subTop);
  for (let i = 0; i <= 50; i++) {
    const f = i / 50;
    const vx = f * Math.min(VD, VDsat_bulk);
    const xd = xd0 * Math.sqrt((twoPhiF + vx) / twoPhiF);
    ctx.lineTo(lx + f * lw, subTop + Math.min(230, xd));
  }
  ctx.lineTo(lx + lw, subTop);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 0; i <= 50; i++) {
    const f = i / 50;
    const vx = f * Math.min(VD, VDsat_bulk);
    const xd = xd0 * Math.sqrt((twoPhiF + vx) / twoPhiF);
    const px = lx + f * lw;
    const py = subTop + Math.min(230, xd);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.fillStyle = '#34d399';
  ctx.fillText('Depleção Bulk-Charge: Qb(x) cresce com V(x) em direção ao Dreno', lx + 15, subTop + Math.min(245, xdMax + 18));

  // Partículas no canal
  if (VG > VT) {
    bulkCarriers.forEach(p => {
      p.x += 0.005;
      if (p.x > 1) p.x = 0;
      const px = lx + p.x * lw;
      const py = subTop + 4 + p.y * 14;
      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath();
      ctx.arc(px, py, 2.3, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // --- DIREITA: Comparação ID(VD) Quadrático vs Bulk-Charge ---
  const gx = 635, gy = 65, gw = 470, gh = 320;
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 14px Inter, sans-serif';
  ctx.fillText('Comparação ID × VD: Quadrático vs. Bulk-Charge', gx, 26);

  const maxVD = 6.0;
  const maxID = Math.max(5, 0.5 * k_mA * Math.max(1, VG - VT) * Math.max(1, VG - VT) * 1.15);
  drawAxes(ctx, gx, gy, gw, gh, 'VD (V)', 'ID (mA)', 0, maxVD, 0, maxID);

  // Curva Quadrático (azul tracejada)
  ctx.strokeStyle = '#38bdf8';
  ctx.setLineDash([6, 4]);
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let i = 0; i <= 80; i++) {
    const vd = (i / 80) * maxVD;
    const id = VG <= VT ? 0 : (vd < VDsat_quad ? k_mA * ((VG - VT) * vd - 0.5 * vd * vd) : 0.5 * k_mA * VDsat_quad * VDsat_quad);
    const px = gx + (vd / maxVD) * gw;
    const py = gy + gh - Math.min(1, id / maxID) * gh;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  // Curva Bulk-Charge (verde sólida)
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  for (let i = 0; i <= 80; i++) {
    const vd = (i / 80) * maxVD;
    const id = calcBulkID(vd);
    const px = gx + (vd / maxVD) * gw;
    const py = gy + gh - Math.min(1, id / maxID) * gh;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Pontos em VD atual
  const pxCur = gx + (VD / maxVD) * gw;
  const pyQ = gy + gh - Math.min(1, ID_quad / maxID) * gh;
  const pyB = gy + gh - Math.min(1, ID_bulk / maxID) * gh;
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath(); ctx.arc(pxCur, pyQ, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#10b981';
  ctx.beginPath(); ctx.arc(pxCur, pyB, 5.5, 0, Math.PI * 2); ctx.fill();

  // Legenda
  ctx.fillStyle = '#38bdf8'; ctx.font = 'bold 12px Inter, sans-serif';
  ctx.fillText(`--- Quadrático: ${ID_quad.toFixed(2)} mA`, gx + 20, gy + 20);
  ctx.fillStyle = '#10b981';
  ctx.fillText(`— Bulk-Charge: ${ID_bulk.toFixed(2)} mA`, gx + 20, gy + 40);
}

// ============================================================================
// SIMULADOR 3: BJT NPN — Injeção na Base, Temperatura & Saturação (Lista 5 Q1, Q2)
// ============================================================================
function updateAndDrawSim3() {
  const canvas = document.getElementById('canvas-sim-3');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;

  const VBE = parseFloat(document.getElementById('s3-VBE').value);
  const Tc = parseFloat(document.getElementById('s3-T').value);
  const IB_uA = parseFloat(document.getElementById('s3-IB').value);
  const TK = Tc + 273.15;

  document.getElementById('s3-VBE-val').textContent = VBE.toFixed(2) + ' V';
  document.getElementById('s3-T-val').textContent = `${Tc.toFixed(1)} °C (${TK.toFixed(0)} K)`;
  document.getElementById('s3-IB-val').textContent = IB_uA.toFixed(2) + ' µA';

  // Física Q1: A = 0.02006 cm^2, NA = 5e17, W = 0.5e-4, mun = 300
  const Vth = k_eV * TK;
  const ni_T = ni_300 * Math.pow(TK / 300, 1.5) * Math.exp((1.12 / (2 * k_eV)) * (1 / 300 - 1 / TK));
  const Dn = 300 * Vth;
  const A_q1 = 0.017566; // cm^2 (recalculado: gm = 2,00 A/V a 300 K e 10,60 A/V a 55 °C)
  const IC_phys = (q_el * A_q1 * Dn * ni_T * ni_T / (5e17 * 0.5e-4)) * Math.exp(VBE / Vth);
  const gm = IC_phys / Vth;

  // Circuito Q2: V+ = 5 V, RC = 1 kOhm, beta = 550, VCE_sat = 0.7 V
  const beta = 550, Vplus = 5.0, RC = 1000, VCEsat = 0.7;
  const IC_sat_lim = ((Vplus - VCEsat) / RC) * 1e3; // 4.3 mA
  const IC_circ_lin = (beta * IB_uA * 1e-6) * 1e3; // mA
  const isSat = IC_circ_lin >= IC_sat_lim;
  const IC_circ = isSat ? IC_sat_lim : IC_circ_lin;
  const VCE_circ = Vplus - (IC_circ * 1e-3) * RC;

  document.getElementById('r3-ni').textContent = ni_T.toExponential(2) + ' cm⁻³';
  document.getElementById('r3-gm').textContent = gm.toFixed(2) + ' A/V';
  document.getElementById('r3-IC').textContent = IC_circ.toFixed(2) + ' mA';
  document.getElementById('r3-reg').textContent = isSat ? 'SATURAÇÃO (Vcb ≤ 0)' : 'ATIVA NORMAL';
  document.getElementById('r3-reg').style.color = isSat ? '#facc15' : '#38bdf8';

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, W, H);

  // --- ESQUERDA: Estrutura NPN & Perfil de Minoritários np(x) na Base (Q1) ---
  const lx = 35, ly = 55, lw = 510, lh = 340;
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 14px Inter, sans-serif';
  ctx.fillText('Física do BJT NPN (Q1): Difusão de Elétrons na Base', lx, 26);

  // Emissor (N+), Base (P), Coletor (N)
  const ew = 140, bw = 170, cw = 200;
  ctx.fillStyle = '#0369a1'; ctx.fillRect(lx, ly, ew, 140);
  ctx.fillStyle = '#4c1d95'; ctx.fillRect(lx + ew, ly, bw, 140);
  ctx.fillStyle = '#0c4a6e'; ctx.fillRect(lx + ew + bw, ly, cw, 140);
  ctx.strokeStyle = '#64748b';
  ctx.strokeRect(lx, ly, lw, 140);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 13px Inter, sans-serif';
  ctx.fillText('Emissor (N++)', lx + 25, ly + 24);
  ctx.fillText('Base (P)', lx + ew + 55, ly + 24);
  ctx.fillText('Coletor (N)', lx + ew + bw + 55, ly + 24);

  // Elétrons atravessando da esquerda para a direita
  const vScale = Math.min(0.025, 0.003 + Math.log10(Math.max(1, gm + 1)) * 0.008);
  bjtElectrons.forEach(e => {
    e.x += vScale * e.speed;
    if (e.x > 1) e.x = 0;
    const px = lx + 10 + e.x * (lw - 20);
    const py = ly + 35 + e.y * 95;
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(px, py, 2.8, 0, Math.PI * 2);
    ctx.fill();
  });

  // Gráfico do perfil linear np(x) na base logo abaixo
  const px0 = lx + ew, py0 = ly + 170, pw = bw, ph = 140;
  ctx.strokeStyle = '#94a3b8';
  ctx.beginPath();
  ctx.moveTo(px0, py0); ctx.lineTo(px0, py0 + ph); ctx.lineTo(px0 + pw, py0 + ph);
  ctx.stroke();

  const barH = Math.min(ph - 10, 20 + Math.log10(Math.max(1, IC_phys * 1000)) * 28);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
  ctx.beginPath();
  ctx.moveTo(px0, py0 + ph);
  ctx.lineTo(px0, py0 + ph - barH);
  ctx.lineTo(px0 + pw, py0 + ph);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(px0, py0 + ph - barH);
  ctx.lineTo(px0 + pw, py0 + ph);
  ctx.stroke();
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '11px Inter, sans-serif';
  ctx.fillText('Perfil np(x) na base (W = 0.5 µm)', px0 - 10, py0 + ph + 20);
  ctx.fillStyle = '#facc15';
  ctx.fillText(`gm = ${gm.toFixed(2)} A/V`, px0 + 15, py0 + 20);

  // --- DIREITA: Curvas IC x VCE + Reta de Carga (Q2) ---
  const gx = 635, gy = 65, gw = 470, gh = 320;
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 14px Inter, sans-serif';
  ctx.fillText('Circuito Q2: Curvas IC × VCE e Reta de Carga', gx, 26);

  const maxVCE = 6.0, maxIC = 6.0; // mA
  drawAxes(ctx, gx, gy, gw, gh, 'VCE (V)', 'IC (mA)', 0, maxVCE, 0, maxIC);

  // Região de saturação (VCE <= 0.7 V)
  const satX = gx + (0.7 / maxVCE) * gw;
  ctx.fillStyle = 'rgba(250, 204, 21, 0.12)';
  ctx.fillRect(gx, gy, satX - gx, gh);
  ctx.strokeStyle = '#facc15';
  ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.moveTo(satX, gy); ctx.lineTo(satX, gy + gh); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#facc15';
  ctx.font = '11px monospace';
  ctx.fillText('Vcb=0 (0.7V)', satX + 4, gy + 16);

  // Família de curvas para iB = 2, 4, 7.82, 12 uA
  [2, 4, 7.82, 12].forEach(ib => {
    const icTarget = (beta * ib * 1e-6) * 1e3;
    ctx.strokeStyle = ib === 7.82 ? '#34d399' : 'rgba(148, 163, 184, 0.4)';
    ctx.lineWidth = ib === 7.82 ? 2 : 1.3;
    ctx.beginPath();
    for (let i = 0; i <= 60; i++) {
      const vce = (i / 60) * maxVCE;
      const ic = icTarget * (1 - Math.exp(-vce / 0.25));
      const px = gx + (vce / maxVCE) * gw;
      const py = gy + gh - Math.min(1, ic / maxIC) * gh;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  });

  // Reta de carga: VCE = 5 - IC(mA) * 1
  ctx.strokeStyle = '#f43f5e';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(gx, gy + gh - (5.0 / maxIC) * gh);
  ctx.lineTo(gx + (5.0 / maxVCE) * gw, gy + gh);
  ctx.stroke();

  // Ponto de operação Q
  const qx = gx + (VCE_circ / maxVCE) * gw;
  const qy = gy + gh - (IC_circ / maxIC) * gh;
  ctx.fillStyle = isSat ? '#facc15' : '#38bdf8';
  ctx.beginPath(); ctx.arc(qx, qy, 7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px monospace';
  ctx.fillText(`Q (${VCE_circ.toFixed(2)}V, ${IC_circ.toFixed(2)}mA)`, Math.min(gx + gw - 140, qx + 10), Math.max(gy + 20, qy - 10));
}

// ============================================================================
// SIMULADOR 4: LED de GaAs P-N+ — Recombinação e Fótons (Lista 5 Q3)
// ============================================================================
function updateAndDrawSim4() {
  const canvas = document.getElementById('canvas-sim-4');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;

  const V = parseFloat(document.getElementById('s4-V').value);
  const eta = parseFloat(document.getElementById('s4-eta').value);
  const Eg = parseFloat(document.getElementById('s4-Eg').value);

  document.getElementById('s4-V-val').textContent = V.toFixed(2) + ' V';
  document.getElementById('s4-eta-val').textContent = (eta * 100).toFixed(0) + '%';

  // Parâmetros Lista 5 Q3: Ln=5e-4, NA=5e16, Dn=30, ni=2.1e6, AJ=0.04 cm2
  const Vth = k_eV * 300;
  const I0 = q_el * 0.04 * (30 * Math.pow(2.1e6, 2)) / (5e-4 * 5e16); // 3.387e-20 A
  const I = I0 * (Math.exp(V / Vth) - 1);
  const photons = eta * I / q_el;
  const powerW = photons * Eg * q_el;

  document.getElementById('r4-I').textContent = (I * 1e3).toFixed(3) + ' mA';
  document.getElementById('r4-photons').textContent = photons.toExponential(2) + ' /s';
  document.getElementById('r4-power').textContent = (powerW * 1e3).toFixed(2) + ' mW';
  document.getElementById('r4-Eph').textContent = Eg.toFixed(2) + ' eV';

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, W, H);

  // Cor do fóton conforme Eg
  let photonColor = '#f43f5e'; // IR / vermelho
  if (Eg >= 2.5) photonColor = '#38bdf8';
  else if (Eg >= 2.1) photonColor = '#10b981';

  // --- ESQUERDA: Junção P-N+ e Emissão de Fótons ---
  const lx = 35, ly = 55, lw = 510, lh = 330;
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 14px Inter, sans-serif';
  ctx.fillText('Junção P-N+ em Polarização Direta & Emissão de Fótons', lx, 26);

  // Lado P e Lado N+
  ctx.fillStyle = '#3b0764'; ctx.fillRect(lx, ly, lw * 0.55, lh);
  ctx.fillStyle = '#082f49'; ctx.fillRect(lx + lw * 0.55, ly, lw * 0.45, lh);
  ctx.strokeStyle = '#475569'; ctx.strokeRect(lx, ly, lw, lh);

  ctx.fillStyle = '#e9d5ff';
  ctx.font = 'bold 13px Inter, sans-serif';
  ctx.fillText('Região P (Na = 5×10¹⁶ cm⁻³)', lx + 25, ly + 28);
  ctx.fillStyle = '#bae6fd';
  ctx.fillText('Região N++ (Forte dopagem)', lx + lw * 0.58, ly + 28);

  const juncX = lx + lw * 0.55;
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.5)';
  ctx.setLineDash([5, 5]);
  ctx.beginPath(); ctx.moveTo(juncX, ly); ctx.lineTo(juncX, ly + lh); ctx.stroke();
  ctx.setLineDash([]);

  // Intensidade visual proporcional à corrente
  const activity = Math.min(1, Math.log10(1 + photons / 1e13) / 3.5);

  if (activity > 0.05) {
    // Elétrons injetados de N+ para P
    ledElectrons.forEach(e => {
      e.x -= 0.008 * (0.3 + activity);
      if (e.x < 0) e.x = 1;
      const px = lx + lw * 0.35 + e.x * (lw * 0.6);
      const py = ly + e.y * lh;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(px, py, 3, 0, Math.PI * 2); ctx.fill();
    });

    // Fótons radiativos saindo da zona ativa
    const activeCount = Math.floor(ledPhotons.length * activity);
    for (let i = 0; i < activeCount; i++) {
      const ph = ledPhotons[i];
      ph.x += ph.vx * (0.5 + activity);
      ph.y += ph.vy;
      ph.life += 0.025;
      if (ph.life > 1 || ph.x > 0.95 || ph.x < 0.05 || ph.y > 0.95 || ph.y < 0.05) {
        ph.x = 0.45 + Math.random() * 0.1;
        ph.y = 0.15 + Math.random() * 0.7;
        ph.vx = (Math.random() - 0.5) * 0.022;
        ph.vy = (Math.random() - 0.5) * 0.022;
        ph.life = 0;
      }
      const px = lx + ph.x * lw;
      const py = ly + ph.y * lh;
      ctx.fillStyle = photonColor;
      ctx.globalAlpha = 1 - ph.life;
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = 'bold 10px serif';
      ctx.fillText('hν', px + 5, py - 4);
      ctx.globalAlpha = 1;
    }
  } else {
    ctx.fillStyle = '#94a3b8';
    ctx.font = '13px Inter, sans-serif';
    ctx.fillText('Aumente V (> 0.85 V) para observar a injeção e emissão de fótons', lx + 45, ly + lh / 2);
  }

  // --- DIREITA: Curva I x V e Potência Óptica ---
  const gx = 635, gy = 65, gw = 470, gh = 320;
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 14px Inter, sans-serif';
  ctx.fillText('Curva Exponencial I(V) & Potência Óptica', gx, 26);

  const maxV = 1.15;
  const maxImA = 20.0;
  drawAxes(ctx, gx, gy, gw, gh, 'V (V)', 'I (mA)', 0, maxV, 0, maxImA);

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let i = 0; i <= 100; i++) {
    const vv = (i / 100) * maxV;
    const ii = I0 * (Math.exp(vv / Vth) - 1) * 1e3; // mA
    const px = gx + (vv / maxV) * gw;
    const py = gy + gh - Math.min(1, ii / maxImA) * gh;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();

  const opX = gx + (V / maxV) * gw;
  const opY = gy + gh - Math.min(1, (I * 1e3) / maxImA) * gh;
  ctx.fillStyle = photonColor;
  ctx.beginPath(); ctx.arc(opX, opY, 7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 12px monospace';
  ctx.fillText(`(${V.toFixed(2)}V, ${(I * 1e3).toFixed(2)}mA)`, Math.max(gx + 10, opX - 115), Math.max(gy + 20, opY - 12));
}

// Loop de animação a 60 FPS
function animateAll() {
  if (activeSimIndex === 1) updateAndDrawSim1();
  else if (activeSimIndex === 2) updateAndDrawSim2();
  else if (activeSimIndex === 3) updateAndDrawSim3();
  else if (activeSimIndex === 4) updateAndDrawSim4();
  else if (activeSimIndex === 5) updateAndDrawSim5();
  else if (activeSimIndex === 6) updateAndDrawSim6();
  else if (activeSimIndex === 7) updateAndDrawSim7();
  else if (activeSimIndex === 8) updateAndDrawSim8();
  requestAnimationFrame(animateAll);
}

window.addEventListener('DOMContentLoaded', () => {
  applyPreset('L4Q1a');
  requestAnimationFrame(animateAll);
});
