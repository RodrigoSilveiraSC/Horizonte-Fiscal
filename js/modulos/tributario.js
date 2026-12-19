/* ============================================================================
 * OBSERVATÓRIO IBS · MÓDULO TRIBUTARIO (Etapa 3 · v104)
 * Abas: ISS e ICMS, Transição da Receita, IBS Municipal e Cota-Parte IBS Estadual.
 * ============================================================================ */
(() => {
 window.__HF_MOD_LOADED__ = window.__HF_MOD_LOADED__ || {};
 window.__HF_MODS__ = window.__HF_MODS__ || {};
 if (window.__HF_MOD_LOADED__.tributario) return;

/* ============================================================================
 * MÓDULO DAS 4 NOVAS ABAS TRIBUTÁRIAS (v3)
 * 1. ISS e ICMS (#issIcms)
 * 2. Transição da Receita (#transicaoReceita)
 * 3. IBS Municipal (#ibsMunicipal)
 * 4. Cota-Parte IBS Estadual (#cotaIbsEstadual)
 * ============================================================================ */
function criarNovasAbasTributarias(){
 const SVG_NS = 'http://www.w3.org/2000/svg';
 const SEFAZ_26_UFS = {
  AC: { sefaz:'SEFAZ-AC', educ:'Lei Est. 4.000/2022 · IQE-AC (alfabetização, IDEB e equidade)', amb:'ICMS Verde / Lei Est. 1.530/2004 (unidades de conservação e saneamento)', status:'ipm_sefaz', obs:'IPM 2027 publicado (Res. CODIP 06/2026) integrado.' },
  AL: { sefaz:'SEFAZ-AL', educ:'Lei Est. 8.704/2022 · ICMS Educacional (SAVEAL e equidade)', amb:'Lei Est. 9.015/2023 (gestão ambiental e resíduos sólidos)', status:'proxy_tecnica', obs:'Aguardando regulamentação final do IPM-IBS 2029 pela SEFAZ-AL.' },
  AM: { sefaz:'SEFAZ-AM', educ:'Lei Est. 6.017/2022 · ICMS Educacional (SADEAM e aprendizagem)', amb:'Critério ambiental em regulamentação estadual (unidades de conservação)', status:'proxy_tecnica', obs:'Aguardando regulamentação final do IPM-IBS 2029 pela SEFAZ-AM.' },
  AP: { sefaz:'SEFAZ-AP', educ:'Lei Est. 2.752/2022 · IQE-AP (rendimento e alfabetização)', amb:'Lei Est. 322/1996 · ICMS Ecológico (áreas protegidas)', status:'proxy_tecnica', obs:'Aguardando regulamentação final do IPM-IBS 2029 pela SEFAZ-AP.' },
  BA: { sefaz:'SEFAZ-BA', educ:'Lei Est. 14.528/2022 · IMED (Índice de Melhoria da Educação · SEC-BA)', amb:'Critério ambiental estadual (transição provisória igualitária)', status:'oficial_sefaz', obs:'Subíndice IMED oficial integrado na base estadual da Bahia.' },
  CE: { sefaz:'SEFAZ-CE / IPECE', educ:'Lei Est. 14.023/2007 e alterações · IQE (SPAECE · referência nacional)', amb:'Lei Est. 14.023/2007 · IQM (Índice Municipal de Qualidade do Meio Ambiente)', status:'oficial_sefaz', obs:'Coeficientes oficiais IPECE/SEFAZ-CE (IQE e IQM) integrados.' },
  ES: { sefaz:'SEFAZ-ES', educ:'Lei Est. 11.674/2022 · IMQ-Ed (PAEBES e equidade)', amb:'Lei Est. 11.797/2023 (gestão ambiental e recursos hídricos)', status:'proxy_tecnica', obs:'Aguardando regulamentação final do IPM-IBS 2029 pela SEFAZ-ES.' },
  GO: { sefaz:'ECONOMIA-GO', educ:'Lei Est. 21.525/2022 · IDEGO / ICMS Educacional', amb:'LC Est. 90/2011 · ICMS Ecológico (gestão ambiental municipal)', status:'proxy_tecnica', obs:'Aguardando regulamentação final do IPM-IBS 2029 pela Economia-GO.' },
  MA: { sefaz:'SEFAZ-MA', educ:'Lei Est. 11.812/2022 · ICMS Educacional (SEAMA)', amb:'Critério ambiental em estruturação para a cota-parte do IBS', status:'proxy_tecnica', obs:'Aguardando regulamentação final do IPM-IBS 2029 pela SEFAZ-MA.' },
  MG: { sefaz:'SEF-MG', educ:'Lei Est. 24.431/2023 · ICMS Educacional (SIMAVE e Lei Robin Hood)', amb:'Lei Est. 18.030/2009 · ICMS Ecológico (saneamento, UCs e mata seca)', status:'proxy_tecnica', obs:'Aguardando publicação dos coeficientes IBS 2029 pela SEF-MG.' },
  MS: { sefaz:'SEFAZ-MS', educ:'Lei Est. 5.932/2022 · ICMS Educacional (SAEMS)', amb:'LC Est. 57/1991 · ICMS Ecológico (unidades de conservação e terras indígenas)', status:'proxy_tecnica', obs:'Aguardando regulamentação final do IPM-IBS 2029 pela SEFAZ-MS.' },
  MT: { sefaz:'SEFAZ-MT', educ:'LC Est. 746/2022 · IMQE-MT (Avalia-MT)', amb:'LC Est. 73/2000 · ICMS Ecológico (unidades de conservação e TIs)', status:'proxy_tecnica', obs:'Aguardando regulamentação final do IPM-IBS 2029 pela SEFAZ-MT.' },
  PA: { sefaz:'SEFAZ-PA', educ:'Lei Est. 9.690/2022 · ICMS Educacional (SisPAE)', amb:'Lei Est. 7.638/2012 · ICMS Verde (CAR, áreas protegidas e desmatamento)', status:'proxy_tecnica', obs:'Aguardando regulamentação final do IPM-IBS 2029 pela SEFAZ-PA.' },
  PB: { sefaz:'SEFAZ-PB', educ:'Lei Est. 12.371/2022 · ICMS Educacional (SIAVE)', amb:'Lei Est. 9.600/2011 · ICMS Ecológico (conservação e resíduos)', status:'proxy_tecnica', obs:'Aguardando regulamentação final do IPM-IBS 2029 pela SEFAZ-PB.' },
  PE: { sefaz:'SEFAZ-PE', educ:'Lei Est. 17.878/2022 · ICMS Socioambiental / Educação (SAEPE)', amb:'Lei Est. 11.899/2000 · ICMS Socioambiental (UCs, aterros e compostagem)', status:'proxy_tecnica', obs:'Aguardando regulamentação final do IPM-IBS 2029 pela SEFAZ-PE.' },
  PI: { sefaz:'SEFAZ-PI', educ:'Lei Est. 7.858/2022 · IQE-PI (SAEPI)', amb:'Lei Est. 5.813/2008 · ICMS Ecológico (Selo Ambiental)', status:'ipm_sefaz', obs:'IPM 2027 publicado (Portaria SEFAZ-PI 5/2026) integrado.' },
  PR: { sefaz:'SEFA-PR', educ:'Lei Est. 21.191/2022 · ICMS Educação (Prova Paraná)', amb:'LC Est. 59/1991 · ICMS Ecológico (pioneiro nacional · mananciais e UCs)', status:'proxy_tecnica', obs:'Aguardando publicação dos índices IBS 2029 pela SEFA-PR.' },
  RJ: { sefaz:'SEFAZ-RJ', educ:'Lei Est. 9.818/2022 · ICMS Educacional (SAERJ)', amb:'Lei Est. 5.100/2007 · ICMS Ecológico (IFCA: conservação, esgoto e resíduos)', status:'proxy_tecnica', obs:'Aguardando publicação dos índices IBS 2029 pela SEFAZ-RJ.' },
  RN: { sefaz:'SET-RN', educ:'LC Est. 720/2022 · ICMS Educacional (SIMAIS)', amb:'Critério ambiental em regulamentação estadual para 2029', status:'proxy_tecnica', obs:'Aguardando regulamentação final do IPM-IBS 2029 pela SET-RN.' },
  RO: { sefaz:'SEFIN-RO', educ:'LC Est. 1.158/2022 · IQE-RO (SAERO)', amb:'LC Est. 147/1996 · ICMS Ecológico (unidades de conservação)', status:'proxy_tecnica', obs:'Aguardando regulamentação final do IPM-IBS 2029 pela SEFIN-RO.' },
  RR: { sefaz:'SEFAZ-RR', educ:'Lei Est. 1.724/2022 · ICMS Educacional', amb:'Critério ambiental em regulamentação estadual para 2029', status:'proxy_tecnica', obs:'Aguardando regulamentação final do IPM-IBS 2029 pela SEFAZ-RR.' },
  RS: { sefaz:'SEFAZ-RS', educ:'Lei Est. 15.876/2022 · IMERS (SAERS e equidade)', amb:'Lei Est. 11.038/1997 (áreas de preservação ambiental)', status:'proxy_tecnica', obs:'Aguardando publicação dos coeficientes IBS 2029 pela SEFAZ-RS.' },
  SC: { sefaz:'SEF-SC', educ:'Lei Est. 20.059/2026 (Anexo II) · ICMS/IBS Educação (TCE-SC / SED)', amb:'Portaria SEF 345/2026 · SEMAE 586/2026 (IPM Ambiental)', status:'oficial_sefaz', obs:'Subíndices oficiais de Educação e Meio Ambiente (295 municípios) integrados.' },
  SE: { sefaz:'SEFAZ-SE', educ:'Lei Est. 9.075/2022 · ICMS Social / Educação (SAESE)', amb:'Critério ambiental estadual em regulamentação para o IBS', status:'proxy_tecnica', obs:'Aguardando regulamentação final do IPM-IBS 2029 pela SEFAZ-SE.' },
  SP: { sefaz:'SEFAZ-SP', educ:'Lei Est. 17.575/2022 · IDESP / Educação (PARC e aprendizagem)', amb:'Lei Est. 8.510/1993 · ICMS Ambiental (áreas protegidas e reservatórios)', status:'proxy_tecnica', obs:'Aguardando regulamentação final do IPM-IBS 2029 pela SEFAZ-SP.' },
  TO: { sefaz:'SEFAZ-TO', educ:'Lei Est. 4.018/2022 · ICMS Educacional (SAETO)', amb:'Lei Est. 1.323/2002 · ICMS Ecológico (queimadas, saneamento e UCs)', status:'proxy_tecnica', obs:'Aguardando regulamentação final do IPM-IBS 2029 pela SEFAZ-TO.' }
 };

 const state = { transModo: 'real' };
 let cacheTotaisNacionaisMun = null;
 let tipEl = null;

 function garantirTooltip(){
  if (tipEl) return tipEl;
  tipEl = document.createElement('div');
  tipEl.className = 'evo-tooltip';
  tipEl.hidden = true;
  document.body.appendChild(tipEl);
  return tipEl;
 }
 function mostrarTip(ev, titulo, sub, linhas, rodape){
  const t = garantirTooltip();
  t.innerHTML =
   '<div class="evo-tooltip-head"><strong>' + escapeHTML(titulo) + '</strong>' +
   (sub ? '<span>' + escapeHTML(sub) + '</span>' : '') + '</div>' +
   '<div class="evo-tooltip-body">' +
   linhas.map(l =>
    '<div class="evo-tooltip-row"><span class="evo-tooltip-lbl">' +
    (l.cor ? '<i style="background:' + l.cor + '"></i>' : '') + escapeHTML(l.label) +
    '</span><b>' + escapeHTML(l.val) + (l.extra ? ' <small>' + escapeHTML(l.extra) + '</small>' : '') + '</b></div>'
   ).join('') +
   '</div>' +
   (rodape ? '<div class="evo-tooltip-foot"><span>' + escapeHTML(rodape.label) + '</span><b>' + escapeHTML(rodape.val) + '</b></div>' : '');
  t.hidden = false;
  const pad = 14;
  const cx = ev.clientX ?? (ev.touches?.[0]?.clientX ?? window.innerWidth / 2);
  const cy = ev.clientY ?? (ev.touches?.[0]?.clientY ?? window.innerHeight / 2);
  const w = t.offsetWidth || 240, h = t.offsetHeight || 110;
  let left = cx + pad, top = cy - h - pad;
  if (left + w > window.innerWidth - 10) left = Math.max(10, cx - w - pad);
  if (top < 10) top = Math.min(window.innerHeight - h - 10, cy + pad);
  t.style.left = Math.round(left) + 'px';
  t.style.top = Math.round(top) + 'px';
 }
 function esconderTip(){
  if (tipEl) tipEl.hidden = true;
 }
 function svgEl(tag, attrs = {}){
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  return n;
 }
 function rotuloEixo(eixo, x, y, attrs = {}){
  return svgEl('text', { x, y, 'data-hf-axis': eixo, 'font-size': '10', 'font-weight': '400',
   'text-anchor': eixo === 'x' ? 'middle' : 'end', ...attrs });
 }
 function fmtMi(v, d = 1){
  if (v == null || !Number.isFinite(v)) return '—';
  return 'R$ ' + nf(v, d) + ' mi';
 }
 function fmtBi(v, d = 2){
  if (v == null || !Number.isFinite(v)) return '—';
  return 'R$ ' + nf(v, d) + ' bi';
 }
 function fmtSignedPct(v, d = 1){
  if (v == null || !Number.isFinite(v)) return '—';
  return (v > 0 ? '+' : '') + nf(v, d) + '%';
 }
 function cenarioRealRef(){
  return { ...(model?.cenario || {}), modo: 'real' };
 }

 /* ===== Helper: Totais nacionais municipais 2019–2026 (ISS + Cota ICMS) ===== */
 let cacheBase1925Trans = null;
 function obterTotaisNacionaisTransicao(){
  if (!cacheBase1925Trans){
   const mun1925 = new Map();
   for (let ano = 2019; ano <= 2025; ano++) mun1925.set(ano, 0);
   for (const p of perfisMunicipais){
    for (const r of (p.receitas || [])){
     const y = Number(r[0]);
     if (y >= 2019 && y <= 2025){
      const s = (Number(r[1]) || 0) + (Number(r[2]) || 0);
      mun1925.set(y, mun1925.get(y) + s / 1e6);
     }
    }
   }
   const todos1925 = new Map();
   const natArr = Array.isArray(fatos?.national) ? fatos.national : [];
   for (let i = 0; i < 7; i++){
    const y = 2019 + i;
    const v = natArr[i];
    todos1925.set(y, Number.isFinite(v) && v > 0 ? v : mun1925.get(y) * 2.55);
   }
   cacheBase1925Trans = { mun1925, todos1925 };
  }

  const tipoBase = model?.cenario?.tipoBase || 'realizado';
  const somaMunNom = new Map(cacheBase1925Trans.mun1925);
  let tot2026Mun = 0;
  for (const p of perfisMunicipais){
   const b26 = projecaoDe2026(tipoBase, p);
   if (b26) tot2026Mun += (Number(b26.iss) || 0) + (Number(b26.icms) || 0);
  }
  somaMunNom.set(2026, tot2026Mun);

  const somaTodosNom = new Map(cacheBase1925Trans.todos1925);
  const tot2026All = Number(model?.baseRef?.nacional)
   || (nacional2026?.totais || []).reduce((a, b) => a + (Number(b) || 0), 0);
  somaTodosNom.set(2026, tot2026All || tot2026Mun * 2.55);

  return { somaMunNom, somaTodosNom };
 }
 const MESES_ABREV_NT = ['', 'jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
 function rotuloSituacao2026(cidade){
  if (model?.cenario?.tipoBase === 'fechado') return 'Fechamento 2026';
  const f = typeof fatoresMunicipais2026 === 'function' ? fatoresMunicipais2026(cidade) : [];
  const obs = f.filter(t => t.observado || t.anualizado);
  if (!obs.length) return 'Estimado 2026';
  const maxMes = Math.max(...obs.map(t => Number(t.mes) || 0));
  return maxMes >= 1 && maxMes <= 12 ? ('Est. 2026 (MSC até ' + MESES_ABREV_NT[maxMes] + ')') : 'Estimado 2026 (MSC)';
 }

 /* =========================================================================
  * ABA 1: ISS e ICMS (#issIcms)
  * ========================================================================= */
 let ultimaSerieIssIcms = [];

 function construirSerieIssIcms(){
  if (!model || !municipio) return [];
  const realC = cenarioRealRef();
  const cAtivo = model.cenario || realC;
  const recMap = new Map((municipio.receitas || []).map(r => [Number(r[0]), { iss: r[1], icms: r[2] }]));
  const annMap = new Map((model.annual || []).map(r => [r.y, r]));
  const rows = [];

  for (let y = 2018; y <= 2032; y++){
   const fracao = transicao(y).legado;
   let issR = null, icmsR = null, issSem = null, icmsSem = null, sit = 'Realizado';

   if (y <= 2025){
    const hit = recMap.get(y);
    if (hit){
     const fConv = fatorMonetario(y, realC);
     issR = hit.iss != null ? milhoes(hit.iss) * fConv : null;
     icmsR = hit.icms != null ? milhoes(hit.icms) * fConv : null;
    } else if (y === 2018 && municipio.anterior && municipio.receitas?.[0]?.[0] === 2019){
     const fConv = fatorMonetario(2018, realC);
     issR = municipio.anterior[0] != null ? milhoes(municipio.anterior[0]) * fConv : null;
     icmsR = municipio.anterior[1] != null ? milhoes(municipio.anterior[1]) * fConv : null;
    }
    issSem = issR; icmsSem = icmsR;
   } else {
    const a = annMap.get(y);
    const fDes = cAtivo.modo === 'nominal' ? fatorMonetario(y, realC) : 1;
    if (a){
     issR = a.iss != null ? a.iss * fDes : null;
     icmsR = a.icms != null ? a.icms * fDes : null;
     issSem = a.issIntegral != null ? a.issIntegral * fDes : (fracao > 0 && issR != null ? issR / fracao : issR);
     icmsSem = a.icmsIntegral != null ? a.icmsIntegral * fDes : (fracao > 0 && icmsR != null ? icmsR / fracao : icmsR);
     sit = y === 2026 ? rotuloSituacao2026(municipio) : (y <= 2028 ? 'Projetado (100%)' : 'Extinção (' + Math.round(fracao * 100) + '%)');
    }
   }
   const soma = (issR != null && icmsR != null) ? (issR + icmsR) : null;
   const somaSem = (issSem != null && icmsSem != null) ? (issSem + icmsSem) : soma;
   rows.push({ y, sit, fracao, iss: issR, icms: icmsR, soma, somaSem, varIss: null, varIcms: null });
  }

  for (let i = 1; i < rows.length; i++){
   const cur = rows[i], prev = rows[i - 1];
   if (cur.iss != null && prev.iss > 0) cur.varIss = (cur.iss / prev.iss - 1) * 100;
   if (cur.icms != null && prev.icms > 0) cur.varIcms = (cur.icms / prev.icms - 1) * 100;
  }
  return rows;
 }

 // Os extremos da série e o começo da transição têm prioridade sobre
 // os anos pares adjacentes. Os dados e balões continuam anuais.
 function mostrarAnoIssIcms(serie, idx){
  const ano = serie[idx].y;
  if (idx === 0 || idx === serie.length - 1 || ano === 2029) return true;
  return ano % 2 === 0 && idx > 1 && idx < serie.length - 2 &&
    serie[idx - 1].y !== 2029 && serie[idx + 1].y !== 2029;
 }

 function desenharGraficoCrescimentoIssIcms(svg, rows){
  if (!svg) return;
  const W = 560, H = 250, m = { t: 18, r: 16, b: 30, l: 46 };
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = '';
  const plotW = W - m.l - m.r, plotH = H - m.t - m.b;

  const valid = rows.filter(r => r.varIss != null || r.varIcms != null);
  if (!valid.length){
   const t = svgEl('text', { x: W / 2, y: H / 2, 'text-anchor': 'middle' });
   t.textContent = 'Série histórica insuficiente para variação anual.';
   svg.appendChild(t);
   return;
  }

  const allVals = valid.flatMap(r => [r.varIss, r.varIcms]).filter(v => v != null && Number.isFinite(v));
  const rawMin = Math.min(-15, ...allVals);
  const rawMax = Math.max(15, ...allVals);
  const yMin = Math.floor(rawMin / 5) * 5;
  const yMax = Math.ceil(rawMax / 5) * 5;
  const span = Math.max(10, yMax - yMin);

  const xPos = idx => m.l + (valid.length > 1 ? (idx / (valid.length - 1)) * plotW : plotW / 2);
  const yPos = v => m.t + plotH - ((v - yMin) / span) * plotH;

  // Faixa de transição 2029–2032
  const idx29 = valid.findIndex(r => r.y >= 2029);
  if (idx29 >= 0){
   const xStart = xPos(idx29) - (plotW / Math.max(1, valid.length - 1)) * 0.45;
   svg.appendChild(svgEl('rect', {
    x: Math.max(m.l, xStart), y: m.t, width: Math.max(0, W - m.r - Math.max(m.l, xStart)),
    height: plotH, fill: '#FBF1F1', opacity: 0.75
   }));
   const lb = svgEl('text', { x: W - m.r - 4, y: m.t + 12, 'text-anchor': 'end', fill: '#942A2A', 'font-weight': '700' });
   lb.textContent = 'Redução 2029–2032';
   svg.appendChild(lb);
  }

  // Grade Y
  const ticks = 4;
  for (let i = 0; i <= ticks; i++){
   const val = yMin + (span * i) / ticks;
   const yy = yPos(val);
   svg.appendChild(svgEl('line', { x1: m.l, x2: W - m.r, y1: yy, y2: yy, stroke: '#DCE4EB', 'stroke-width': 1 }));
   const tx = rotuloEixo('y', m.l - 6, yy + 3.5);
   tx.textContent = (val > 0 ? '+' : '') + nf(val, 0) + '%';
   svg.appendChild(tx);
  }

  // Linha zero
  const y0 = yPos(0);
  svg.appendChild(svgEl('line', { x1: m.l, x2: W - m.r, y1: y0, y2: y0, stroke: '#5E6E82', 'stroke-width': 1.2, 'stroke-dasharray': '4 3' }));

  const series = [
   { key: 'varIss', label: 'ISS (var. real)', cor: '#B3822F' },
   { key: 'varIcms', label: 'Cota ICMS (var. real)', cor: '#8C5029' }
  ];

  for (const s of series){
   let d = '';
   valid.forEach((r, idx) => {
    const v = r[s.key];
    if (v == null || !Number.isFinite(v)) return;
    d += (d ? ' L ' : 'M ') + xPos(idx).toFixed(1) + ' ' + yPos(v).toFixed(1);
   });
   if (d){
    svg.appendChild(svgEl('path', { d, fill: 'none', stroke: s.cor, 'stroke-width': 2.4, 'stroke-linejoin': 'round' }));
   }
   valid.forEach((r, idx) => {
    const v = r[s.key];
    if (v == null || !Number.isFinite(v)) return;
    svg.appendChild(svgEl('circle', { cx: xPos(idx), cy: yPos(v), r: 3.3, fill: s.cor, stroke: '#FFFFFF', 'stroke-width': 1 }));
   });
  }

  // Eixo X e zonas de hover
  const stepX = plotW / Math.max(1, valid.length - 1);
  valid.forEach((r, idx) => {
   const cx = xPos(idx);
   if (mostrarAnoIssIcms(valid, idx)){
    const tx = rotuloEixo('x', cx, H - 8);
    tx.textContent = String(r.y);
    svg.appendChild(tx);
   }
   const hit = svgEl('rect', {
    x: cx - stepX / 2, y: m.t, width: Math.max(14, stepX), height: plotH,
    fill: 'transparent', style: 'cursor:crosshair'
   });
   hit.onmousemove = ev => {
    mostrarTip(ev, 'Crescimento Real em ' + r.y, r.sit, [
     { cor: '#B3822F', label: 'ISS (var. real)', val: fmtSignedPct(r.varIss, 1), extra: fmtMi(r.iss, 1) },
     { cor: '#8C5029', label: 'Cota ICMS (var. real)', val: fmtSignedPct(r.varIcms, 1), extra: fmtMi(r.icms, 1) }
    ], { label: 'Fração vigente', val: Math.round(r.fracao * 100) + '%' });
   };
   hit.onmouseleave = esconderTip;
   svg.appendChild(hit);
  });
 }

 function desenharGraficoArrecIssIcms(svg, rows){
  if (!svg) return;
  const W = 560, H = 250, m = { t: 18, r: 16, b: 30, l: 54 };
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = '';
  const plotW = W - m.l - m.r, plotH = H - m.t - m.b;
  const valid = rows.filter(r => r.soma != null);
  if (!valid.length) return;

  const maxV = Math.max(1, ...valid.map(r => Math.max(r.soma || 0, r.somaSem || 0))) * 1.12;
  const slotW = plotW / valid.length;
  const barW = Math.min(26, slotW * 0.68);
  const yPos = v => m.t + plotH - (v / maxV) * plotH;

  for (let i = 0; i <= 4; i++){
   const val = (maxV * i) / 4;
   const yy = yPos(val);
   svg.appendChild(svgEl('line', { x1: m.l, x2: W - m.r, y1: yy, y2: yy, stroke: '#DCE4EB', 'stroke-width': 1 }));
   const tx = rotuloEixo('y', m.l - 6, yy + 3.5);
   tx.textContent = val >= 1000 ? nf(val / 1000, 1) + ' bi' : nf(val, 0);
   svg.appendChild(tx);
  }

  let dSem = '';
  valid.forEach((r, idx) => {
   const cx = m.l + (idx + 0.5) * slotW;
   const hIcms = ((r.icms || 0) / maxV) * plotH;
   const hIss = ((r.iss || 0) / maxV) * plotH;
   const yIcms = m.t + plotH - hIcms;
   const yIss = yIcms - hIss;
   const op = r.y >= 2029 ? 0.88 : 1;

   svg.appendChild(svgEl('rect', { x: cx - barW / 2, y: yIcms, width: barW, height: Math.max(0, hIcms), fill: '#8C5029', opacity: op, rx: 1 }));
   svg.appendChild(svgEl('rect', { x: cx - barW / 2, y: yIss, width: barW, height: Math.max(0, hIss), fill: '#B3822F', opacity: op, rx: 2 }));

   if (r.y >= 2028 && r.somaSem != null){
    dSem += (dSem ? ' L ' : 'M ') + cx.toFixed(1) + ' ' + yPos(r.somaSem).toFixed(1);
   }
   if (mostrarAnoIssIcms(valid, idx)){
    const tx = rotuloEixo('x', cx, H - 8);
    tx.textContent = String(r.y);
    svg.appendChild(tx);
   }
  });

  if (dSem){
   svg.appendChild(svgEl('path', { d: dSem, fill: 'none', stroke: '#5E6E82', 'stroke-width': 2.2, 'stroke-dasharray': '5 4' }));
  }

  valid.forEach((r, idx) => {
   const cx = m.l + (idx + 0.5) * slotW;
   const hit = svgEl('rect', { x: cx - slotW / 2, y: m.t, width: slotW, height: plotH, fill: 'transparent', style: 'cursor:crosshair' });
   hit.onmousemove = ev => {
    const linhas = [
     { cor: '#B3822F', label: 'ISS efetivo', val: fmtMi(r.iss, 2) },
     { cor: '#8C5029', label: 'Cota ICMS efetiva', val: fmtMi(r.icms, 2) }
    ];
    if (r.y >= 2029 && r.somaSem != null){
     linhas.push({ cor: '#5E6E82', label: 'Sem redução (100%)', val: fmtMi(r.somaSem, 2) });
    }
    mostrarTip(ev, 'ISS e ICMS · ' + r.y, r.sit, linhas, { label: 'Soma efetiva', val: fmtMi(r.soma, 2) });
   };
   hit.onmouseleave = esconderTip;
   svg.appendChild(hit);
  });
 }

 function renderIssIcms(){
  if (!model || !municipio) return;
  const rows = construirSerieIssIcms();
  ultimaSerieIssIcms = rows;
  const r26 = rows.find(r => r.y === 2026) || {};
  const r28 = rows.find(r => r.y === 2028) || {};
  const r32 = rows.find(r => r.y === 2032) || {};
  const primeiroHist = rows.find(r => r.y >= 2019 && r.iss > 0 && r.icms > 0) || rows.find(r => r.iss > 0 && r.icms > 0);
  const pIss = rows.find(r => r.y >= 2019 && r.y < 2026 && r.iss > 0) || primeiroHist;
  const pIcms = rows.find(r => r.y >= 2019 && r.y < 2026 && r.icms > 0) || primeiroHist;
  const anosCagrIss = pIss && r26.y > pIss.y ? (r26.y - pIss.y) : 0;
  const anosCagrIcms = pIcms && r26.y > pIcms.y ? (r26.y - pIcms.y) : 0;
  const cagrIss = anosCagrIss > 0 && pIss?.iss > 0 && r26.iss > 0 ? ((r26.iss / pIss.iss) ** (1 / anosCagrIss) - 1) * 100 : null;
  const cagrIcms = anosCagrIcms > 0 && pIcms?.icms > 0 && r26.icms > 0 ? ((r26.icms / pIcms.icms) ** (1 / anosCagrIcms) - 1) * 100 : null;
  const pesoIss26 = r26.soma > 0 ? (r26.iss / r26.soma) * 100 : 0;
  const pesoIcms26 = r26.soma > 0 ? (r26.icms / r26.soma) * 100 : 0;

  // Média 2019–2026 (participação ISS / ICMS) e Fatia Nacional (bolo municipal 2019–2026)
  const hist1926 = rows.filter(r => r.y >= 2019 && r.y <= 2026 && r.iss != null && r.icms != null && r.soma > 0);
  const somaIss1926 = hist1926.reduce((s, r) => s + r.iss, 0);
  const somaIcms1926 = hist1926.reduce((s, r) => s + r.icms, 0);
  const somaTot1926 = somaIss1926 + somaIcms1926;
  const mediaIss1926 = somaTot1926 > 0 ? (somaIss1926 / somaTot1926) * 100 : pesoIss26;
  const mediaIcms1926 = somaTot1926 > 0 ? (somaIcms1926 / somaTot1926) * 100 : pesoIcms26;

  const memTrans = construirMemoriaTransicao();
  const validPart = memTrans.filter(r => r.partMun != null);
  const fatiaNac1926 = validPart.length ? validPart.reduce((s, r) => s + r.partMun, 0) / validPart.length : null;
  const perIssLbl = String(pIss?.y || 2019).slice(-2) + '-26';
  const perIcmsLbl = String(pIcms?.y || 2019).slice(-2) + '-26';

  if (el('issIcmsSub')){
   el('issIcmsSub').textContent = 'Histórico, características e arrecadação';
  }

  if (el('issIcmsKpis')){
   el('issIcmsKpis').innerHTML =
    '<div class="nt-kpi is-accent">' +
     '<small>ISS 2026</small>' +
     '<strong>' + fmtMi(r26.iss, 2) + '</strong>' +
     '<span>Cres. Real anual ' + perIssLbl + ': ' + (cagrIss != null ? fmtSignedPct(cagrIss, 1) : '—') + '</span>' +
    '</div>' +
    '<div class="nt-kpi is-accent">' +
     '<small>ICMS COTA-PARTE 2026</small>' +
     '<strong>' + fmtMi(r26.icms, 2) + '</strong>' +
     '<span>Cres. Real anual ' + perIcmsLbl + ': ' + (cagrIcms != null ? fmtSignedPct(cagrIcms, 1) : '—') + '</span>' +
    '</div>' +
    '<div class="nt-kpi is-accent">' +
     '<small>MÉDIA ISS/ICMS 2019-2026</small>' +
     '<strong>' + nf(mediaIss1926, 1) + '% / ' + nf(mediaIcms1926, 1) + '%</strong>' +
     '<span>Fatia Nacional: ' + (fatiaNac1926 != null ? nf(fatiaNac1926, 4) + '%' : '—') + '</span>' +
    '</div>' +
    '<div class="nt-kpi is-accent">' +
     '<small>ÚLTIMO ANO · 2032 · 60%</small>' +
     '<strong class="is-loss">' + fmtMi(r32.soma, 2) + '</strong>' +
     '<span>Extinto em 2033</span>' +
    '</div>';
  }

  // Diagnóstico dinâmico
  if (el('issIcmsAnaliseEyebrow')){
   el('issIcmsAnaliseEyebrow').textContent = 'Diagnóstico de ' + municipio.nome + ' (' + ufAtiva() + ')';
  }
  if (el('issIcmsAnaliseTitulo')){
   el('issIcmsAnaliseTitulo').textContent = 'ISS e ICMS · Desempenho recente e trajetória até 2032';
  }
  if (el('issIcmsAnaliseTexto')){
   const dom = pesoIcms26 >= 60 ? 'forte predominância da <strong>Cota-Parte do ICMS (' + nf(pesoIcms26, 1) + '%)</strong>, perfil típico de municípios industriais, logísticos, agropecuários ou exportadores dependentes do Valor Adicionado Fiscal (VAF)'
    : pesoIss26 >= 55 ? 'predominância do <strong>ISS (' + nf(pesoIss26, 1) + '%)</strong>, refletindo economia fortemente ancorada em serviços urbanos, corporativos ou polos regionais'
    : 'estrutura relativamente equilibrada entre <strong>ISS (' + nf(pesoIss26, 1) + '%)</strong> e <strong>Cota-Parte do ICMS (' + nf(pesoIcms26, 1) + '%)</strong>';
   const perda32 = r32.somaSem > 0 && r32.soma != null ? (r32.somaSem - r32.soma) : 0;
   el('issIcmsAnaliseTexto').innerHTML =
    '<p>Em 2026, <strong>' + escapeHTML(municipio.nome) + '</strong> soma aproximadamente <strong>' + fmtMi(r26.soma, 2) + '</strong> em impostos sobre consumo vigentes (preços de dez/2026), com ' + dom + '.</p>' +
    '<p>No período recente (' + (primeiroHist?.y || 2019) + '–2026), o <strong>ISS</strong> apresentou ritmo real médio de <strong>' + fmtSignedPct(cagrIss, 1) + ' ao ano</strong>, enquanto a <strong>Cota-Parte do ICMS</strong> evoluiu a <strong>' + fmtSignedPct(cagrIcms, 1) + ' ao ano</strong>. Até 2028, ambos os tributos mantêm vigência integral (100%), projetando <strong>' + fmtMi(r28.soma, 2) + '</strong> no último ano pré-transição.</p>' +
    '<p>A partir de 2029, inicia-se a escada constitucional de extinção (−10 p.p./ano até 60% em 2032). Em <strong>2032</strong>, a arrecadação remanescente de ISS + ICMS é estimada em <strong>' + fmtMi(r32.soma, 2) + '</strong> — uma redução direta de <strong>' + fmtMi(perda32, 2) + '</strong> frente ao que seria arrecadado sem a reforma, parcela que passa a ser compensada pelo Fundo de Transição, IBS no destino e Seguro-Receita até a extinção definitiva em <strong>1º de janeiro de 2033</strong>.</p>';
  }

  // Perfil produtor vs consumidor
  if (el('issIcmsPerfilProdutor')){
   const a28 = model.annual.find(z => z.y === 2028);
   const a78 = model.annual.find(z => z.y === 2078);
   const diff78 = a78 && a78.somaSimulada > 0 ? ((a78.bruto / a78.somaSimulada - 1) * 100) : null;
   const ehProdutor = diff78 != null && diff78 < -2;
   el('issIcmsPerfilProdutor').className = 'nt-callout' + (ehProdutor ? ' is-loss' : '');
   el('issIcmsPerfilProdutor').innerHTML = ehProdutor
    ? '<strong>Leitura para ' + escapeHTML(municipio.nome) + ' (Perfil Produtor / Origem):</strong> no longo prazo sem Fundo de Transição (2078), a arrecadação projetada com IBS no destino fica <strong>' + fmtSignedPct(diff78, 1) + '</strong> frente ao cenário sem reforma. Isso confirma que o município hoje captura receita expressiva na <em>origem</em> (VAF do ICMS e/ou sede de prestadores de ISS) acima de sua fatia de consumo final.'
    : '<strong>Leitura para ' + escapeHTML(municipio.nome) + ' (Perfil Consumidor / Destino):</strong> no longo prazo sem Fundo de Transição (2078), a arrecadação projetada com IBS no destino varia <strong>' + fmtSignedPct(diff78, 1) + '</strong> frente ao cenário sem reforma. Diferentemente dos polos exclusivamente produtores, o município tende a se beneficiar da migração da tributação para o local do consumo e do peso populacional de 80% na cota estadual.';
  }

  desenharGraficoCrescimentoIssIcms(el('issIcmsSvgCresc'), rows);
  desenharGraficoArrecIssIcms(el('issIcmsSvgArrec'), rows);

  if (el('issIcmsTblBody')){
   el('issIcmsTblBody').innerHTML = rows.map(r => {
    const cls = r.y === 2029 ? 'inicio-projecao' : (r.y === 2032 ? 'hi' : '');
    const fmtV = v => v == null ? '—' : '<span class="' + (v >= 0 ? 'alta' : 'queda') + '">' + fmtSignedPct(v, 1) + '</span>';
    return '<tr class="' + cls + '"><td>' + r.y + '</td><td>' + escapeHTML(r.sit) + '</td><td>' + Math.round(r.fracao * 100) + '%</td><td>' + nf(r.iss, 2) + '</td><td>' + fmtV(r.varIss) + '</td><td>' + nf(r.icms, 2) + '</td><td>' + fmtV(r.varIcms) + '</td><td><strong>' + nf(r.soma, 2) + '</strong></td></tr>';
   }).join('');
  }
 }

 /* =========================================================================
  * ABA 2: Transição da Receita (#transicaoReceita)
  * ========================================================================= */
 let ultimaMemoriaTransicao = [];

 function construirMemoriaTransicao(){
  if (!model || !municipio) return [];
  const { somaMunNom, somaTodosNom } = obterTotaisNacionaisTransicao();
  const realC = cenarioRealRef();
  const modo = state.transModo;
  const recMap = new Map((municipio.receitas || []).map(r => [Number(r[0]), { iss: r[1], icms: r[2] }]));
  const base26 = projecaoDe2026(model.cenario?.tipoBase || 'realizado', municipio);

  const rows = [];
  for (let y = 2019; y <= 2026; y++){
   const fConv = modo === 'real' ? fatorMonetario(y, realC) : 1;
   let issNom = null, icmsNom = null, sit = 'Realizado (SICONFI)';
   if (y <= 2025){
    const hit = recMap.get(y);
    issNom = hit?.iss != null ? milhoes(hit.iss) : null;
    icmsNom = hit?.icms != null ? milhoes(hit.icms) : null;
   } else {
    issNom = base26.iss;
    icmsNom = base26.icms;
    sit = rotuloSituacao2026(municipio);
   }
   const somaNom = (issNom != null && icmsNom != null) ? (issNom + icmsNom) : null;
   const totMunNom = somaMunNom.get(y) || 0;
   const totAllNom = somaTodosNom.get(y) || 0;
   const partMun = (somaNom != null && totMunNom > 0) ? (somaNom / totMunNom) * 100 : null;
   const partAll = (somaNom != null && totAllNom > 0) ? (somaNom / totAllNom) * 100 : null;

   rows.push({
    y, sit,
    iss: issNom != null ? issNom * fConv : null,
    icms: icmsNom != null ? icmsNom * fConv : null,
    soma: somaNom != null ? somaNom * fConv : null,
    totMunBi: (totMunNom * fConv) / 1000,
    partMun, partAll
   });
  }
  return rows;
 }

 function desenharGraficoArrecTransicao(svg, rows){
  if (!svg) return;
  const W = 560, H = 248, m = { t: 18, r: 16, b: 30, l: 56 };
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = '';
  const plotW = W - m.l - m.r, plotH = H - m.t - m.b;
  const maxV = Math.max(1, ...rows.map(r => r.soma || 0)) * 1.14;
  const slotW = plotW / rows.length;
  const barW = Math.min(38, slotW * 0.62);
  const yPos = v => m.t + plotH - (v / maxV) * plotH;

  for (let i = 0; i <= 4; i++){
   const val = (maxV * i) / 4;
   const yy = yPos(val);
   svg.appendChild(svgEl('line', { x1: m.l, x2: W - m.r, y1: yy, y2: yy, stroke: '#DCE4EB', 'stroke-width': 1 }));
   const tx = rotuloEixo('y', m.l - 6, yy + 3.5);
   tx.textContent = val >= 1000 ? nf(val / 1000, 1) + ' bi' : nf(val, 0);
   svg.appendChild(tx);
  }

  rows.forEach((r, idx) => {
   const cx = m.l + (idx + 0.5) * slotW;
   const hIcms = ((r.icms || 0) / maxV) * plotH;
   const hIss = ((r.iss || 0) / maxV) * plotH;
   const yIcms = m.t + plotH - hIcms;
   const yIss = yIcms - hIss;
   svg.appendChild(svgEl('rect', { x: cx - barW / 2, y: yIcms, width: barW, height: Math.max(0, hIcms), fill: '#8C5029', rx: 1 }));
   svg.appendChild(svgEl('rect', { x: cx - barW / 2, y: yIss, width: barW, height: Math.max(0, hIss), fill: '#B3822F', rx: 2 }));
   const lb = rotuloEixo('x', cx, H - 8);
   lb.textContent = String(r.y);
   svg.appendChild(lb);

   const hit = svgEl('rect', { x: cx - slotW / 2, y: m.t, width: slotW, height: plotH, fill: 'transparent', style: 'cursor:crosshair' });
   hit.onmousemove = ev => {
    mostrarTip(ev, 'Base Histórica · ' + r.y, r.sit, [
     { cor: '#B3822F', label: 'ISS', val: fmtMi(r.iss, 2) },
     { cor: '#8C5029', label: 'Cota Bruta ICMS', val: fmtMi(r.icms, 2) }
    ], { label: 'Soma ISS + ICMS', val: fmtMi(r.soma, 2) });
   };
   hit.onmouseleave = esconderTip;
   svg.appendChild(hit);
  });
 }

 function desenharGraficoPartTransicao(svg, rows, mediaPart){
  if (!svg) return;
  const W = 560, H = 248, m = { t: 20, r: 22, b: 30, l: 74 };
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = '';
  const plotW = W - m.l - m.r, plotH = H - m.t - m.b;
  const vals = rows.map(r => r.partMun).filter(v => v != null && Number.isFinite(v));
  if (!vals.length) return;
  const minV = Math.max(0, Math.min(...vals, mediaPart || 0) * 0.86);
  const maxV = Math.max(...vals, mediaPart || 0) * 1.12;
  const span = Math.max(1e-6, maxV - minV);
  const xPos = idx => m.l + (rows.length > 1 ? (idx / (rows.length - 1)) * plotW : plotW / 2);
  const yPos = v => m.t + plotH - ((v - minV) / span) * plotH;

  for (let i = 0; i <= 4; i++){
   const val = minV + (span * i) / 4;
   const yy = yPos(val);
   svg.appendChild(svgEl('line', { x1: m.l, x2: W - m.r, y1: yy, y2: yy, stroke: '#DCE4EB', 'stroke-width': 1 }));
   const tx = rotuloEixo('y', m.l - 6, yy + 3.5);
   tx.textContent = nf(val, val >= 1 ? 2 : 4) + '%';
   svg.appendChild(tx);
  }

  // Linha tracejada da média 2019-2026
  if (mediaPart != null){
   const ym = yPos(mediaPart);
   svg.appendChild(svgEl('line', { x1: m.l, x2: W - m.r, y1: ym, y2: ym, stroke: '#942A2A', 'stroke-width': 2, 'stroke-dasharray': '6 4' }));
   const tag = svgEl('text', { x: W - m.r - 4, y: Math.max(m.t + 11, ym - 5), 'text-anchor': 'end', fill: '#942A2A', 'font-weight': '700' });
   tag.textContent = 'Média 19–26: ' + nf(mediaPart, 4) + '%';
   svg.appendChild(tag);
  }

  let d = '';
  rows.forEach((r, idx) => {
   if (r.partMun == null) return;
   d += (d ? ' L ' : 'M ') + xPos(idx).toFixed(1) + ' ' + yPos(r.partMun).toFixed(1);
  });
  if (d) svg.appendChild(svgEl('path', { d, fill: 'none', stroke: '#465E7A', 'stroke-width': 2.6 }));

  const stepX = plotW / Math.max(1, rows.length - 1);
  rows.forEach((r, idx) => {
   const cx = xPos(idx);
   if (r.partMun != null){
    svg.appendChild(svgEl('circle', { cx, cy: yPos(r.partMun), r: 4, fill: '#465E7A', stroke: '#FFFFFF', 'stroke-width': 1.5 }));
   }
   const lb = rotuloEixo('x', cx, H - 8);
   lb.textContent = String(r.y);
   svg.appendChild(lb);

   const hit = svgEl('rect', { x: cx - stepX / 2, y: m.t, width: Math.max(20, stepX), height: plotH, fill: 'transparent', style: 'cursor:crosshair' });
   hit.onmousemove = ev => {
    mostrarTip(ev, 'Participação Nacional · ' + r.y, r.sit, [
     { cor: '#465E7A', label: 'Fatia nos Municípios', val: nf(r.partMun, 5) + '%' },
     { cor: '#0F2942', label: 'Fatia no Total Entes', val: nf(r.partAll, 5) + '%' },
     { cor: '#942A2A', label: 'Média 2019–2026 (Mun.)', val: nf(mediaPart, 5) + '%' }
    ], { label: 'Soma ISS+ICMS', val: fmtMi(r.soma, 2) });
   };
   hit.onmouseleave = esconderTip;
   svg.appendChild(hit);
  });
 }

 function renderTransicaoReceita(){
  if (!model || !municipio) return;
  const rows = construirMemoriaTransicao();
  ultimaMemoriaTransicao = rows;
  const validPart = rows.filter(r => r.partMun != null);
  const mediaPartMun = validPart.length ? validPart.reduce((s, r) => s + r.partMun, 0) / validPart.length : 0;
  const mediaSoma = validPart.length ? validPart.reduce((s, r) => s + (r.soma || 0), 0) / validPart.length : 0;
  const hist2033 = model.years.find(z => z.y === 2033)?.hist;
  const histAcum = model.years.reduce((s, z) => s + (z.hist || 0), 0);

  if (el('transicaoSub')){
   el('transicaoSub').textContent = 'Apuração histórica de 2019–2026 e participação de ' + municipio.nome + ' (' + ufAtiva() + ') no Fundo de Transição de 50 anos (2029–2078).';
  }
  const unitTxt = state.transModo === 'real' ? 'R$ milhões de dez/2026' : 'R$ milhões nominais';
  if (el('transGrafArrecSub')) el('transGrafArrecSub').textContent = 'ISS e Cota-parte bruta do ICMS de ' + municipio.nome + ' (' + unitTxt + ').';
  if (el('transTblSub')) el('transTblSub').textContent = 'Valores em ' + unitTxt + ' · Participação anual frente ao total nacional municipal e ao bolo total dos 5.596 entes.';

  if (el('transicaoKpis')){
   el('transicaoKpis').innerHTML =
    '<div class="nt-kpi is-accent"><small>Receita Média de Referência (RMR)</small><strong>' + fmtMi(model.city?.r, 2) + '</strong><span>Base corrigida 2019–2026 (preços de 2026)</span></div>' +
    '<div class="nt-kpi is-accent"><small>Coeficiente no Fundo de Transição</small><strong>' + nf(model.histCoef * 100, 6) + '%</strong><span>Fatia sobre os 5.596 entes (LC 227/2026)</span></div>' +
    '<div class="nt-kpi"><small>Média 2019–2026 (Bolo Municipal)</small><strong>' + nf(mediaPartMun, 4) + '%</strong><span>Média anual ISS+ICMS: ' + fmtMi(mediaSoma, 2) + '</span></div>' +
    '<div class="nt-kpi"><small>Fundo de Transição em 2033 (90%)</small><strong>' + fmtMi(hist2033, 2) + '</strong><span>Acumulado 2029–2077: ' + fmtBi(histAcum / 1000, 2) + '</span></div>';
  }

  desenharGraficoArrecTransicao(el('transSvgArrec'), rows);
  desenharGraficoPartTransicao(el('transSvgShare'), rows, mediaPartMun);

  if (el('transTblBody')){
   el('transTblBody').innerHTML = rows.map(r =>
    '<tr><td>' + r.y + '</td><td>' + escapeHTML(r.sit) + '</td><td>' + nf(r.iss, 2) + '</td><td>' + nf(r.icms, 2) + '</td><td><strong>' + nf(r.soma, 2) + '</strong></td><td>' + nf(r.totMunBi, 2) + '</td><td>' + nf(r.partMun, 5) + '%</td><td>' + nf(r.partAll, 5) + '%</td></tr>'
   ).join('');
  }
  if (el('transTblFoot')){
   el('transTblFoot').innerHTML =
    '<tr class="hi"><td colspan="2">Média 2019–2026 · Referência Legal</td><td>' +
    nf(rows.reduce((s, r) => s + (r.iss || 0), 0) / rows.length, 2) + '</td><td>' +
    nf(rows.reduce((s, r) => s + (r.icms || 0), 0) / rows.length, 2) + '</td><td><strong>' +
    nf(mediaSoma, 2) + '</strong></td><td>—</td><td><strong>' +
    nf(mediaPartMun, 5) + '%</strong></td><td><strong>' +
    nf(model.histCoef * 100, 6) + '%</strong></td></tr>';
  }
  if (el('transNotaMedia')){
   el('transNotaMedia').textContent = 'Observação técnica: o coeficiente oficial do Fundo de Transição (' + nf(model.histCoef * 100, 6) + '%) segue a LC 227/2026 (média corrigida pela evolução da arrecadação nacional nominal de 2019–2026 sobre todos os 5.596 entes federativos).';
  }
 }

 /* =========================================================================
  * ABA 3: IBS Municipal (#ibsMunicipal)
  * ========================================================================= */
 function desenharCurvaLonga(svg, pontos, opts){
  if (!svg || !pontos.length) return;
  const W = opts.W || 560, H = opts.H || 250, m = { t: 20, r: 22, b: 30, l: 74 };
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = '';
  const plotW = W - m.l - m.r, plotH = H - m.t - m.b;
  const vals = pontos.map(p => p.v).filter(v => Number.isFinite(v));
  if (!vals.length) return;
  const minV = opts.zeroBase ? 0 : Math.max(0, Math.min(...vals) * 0.92);
  const maxV = Math.max(...vals) * 1.1;
  const span = Math.max(1e-9, maxV - minV);
  const xPos = idx => m.l + (pontos.length > 1 ? (idx / (pontos.length - 1)) * plotW : plotW / 2);
  const yPos = v => m.t + plotH - ((v - minV) / span) * plotH;

  for (let i = 0; i <= 4; i++){
   const val = minV + (span * i) / 4;
   const yy = yPos(val);
   svg.appendChild(svgEl('line', { x1: m.l, x2: W - m.r, y1: yy, y2: yy, stroke: '#DCE4EB', 'stroke-width': 1 }));
   const tx = rotuloEixo('y', m.l - 6, yy + 3.5);
   tx.textContent = opts.fmtY(val);
   svg.appendChild(tx);
  }

  let dLine = '';
  pontos.forEach((p, idx) => {
   dLine += (idx === 0 ? 'M ' : ' L ') + xPos(idx).toFixed(1) + ' ' + yPos(p.v).toFixed(1);
  });
  if (opts.fill){
   const dArea = dLine + ` L ${xPos(pontos.length - 1).toFixed(1)} ${(m.t + plotH).toFixed(1)} L ${xPos(0).toFixed(1)} ${(m.t + plotH).toFixed(1)} Z`;
   svg.appendChild(svgEl('path', { d: dArea, fill: opts.fill, opacity: 0.16 }));
  }
  svg.appendChild(svgEl('path', { d: dLine, fill: 'none', stroke: opts.cor, 'stroke-width': 2.6, 'stroke-linejoin': 'round' }));

  const primeiroY = pontos[0]?.y;
  const marcos = new Set([primeiroY, 2029, 2033, 2040, 2050, 2060, 2070, 2078, 2090, 2100]);
  const labelsX = new Set([primeiroY, 2033, 2040, 2050, 2060, 2070, 2078, 2090, 2100]);
  if (primeiroY === 2027) labelsX.delete(2029);
  pontos.forEach((p, idx) => {
   const cx = xPos(idx);
   if (marcos.has(p.y)){
    svg.appendChild(svgEl('circle', { cx, cy: yPos(p.v), r: 3.4, fill: opts.cor, stroke: '#FFFFFF', 'stroke-width': 1.2 }));
    if (labelsX.has(p.y)){
     // A primeira marca (2029) pode ficar a menos de quatro dígitos de 2033.
     const proxima = idx === 0 ? pontos.findIndex((q, i) => i > 0 && labelsX.has(q.y)) : -1;
     const alinharFim = proxima > 0 && xPos(proxima) - cx < 44;
     const lb = rotuloEixo('x', cx, H - 8, alinharFim ? { 'text-anchor': 'end' } : {});
     lb.textContent = String(p.y);
     svg.appendChild(lb);
    }
   }
  });

  // Linha guia de hover
  const vLine = svgEl('line', { x1: 0, x2: 0, y1: m.t, y2: m.t + plotH, stroke: '#0F2942', 'stroke-width': 1, 'stroke-dasharray': '3 3', opacity: 0 });
  const dot = svgEl('circle', { cx: 0, cy: 0, r: 5, fill: opts.cor, stroke: '#FFFFFF', 'stroke-width': 2, opacity: 0 });
  svg.appendChild(vLine);
  svg.appendChild(dot);

  const overlay = svgEl('rect', { x: m.l, y: m.t, width: plotW, height: plotH, fill: 'transparent', style: 'cursor:crosshair' });
  overlay.onmousemove = ev => {
   let relX;
   try {
    const ctm = svg.getScreenCTM && svg.getScreenCTM();
    if (ctm && typeof DOMPoint !== 'undefined') relX = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(ctm.inverse()).x;
   } catch (_) {}
   if (!Number.isFinite(relX)) {
    const rect = svg.getBoundingClientRect();
    const scale = Math.min(rect.width / W, rect.height / H);
    relX = scale > 0 ? (ev.clientX - rect.left - (rect.width - W * scale) / 2) / scale : 0;
   }
   const frac = Math.max(0, Math.min(1, (relX - m.l) / plotW));
   const idx = Math.round(frac * (pontos.length - 1));
   const p = pontos[idx];
   if (!p) return;
   const cx = xPos(idx), cy = yPos(p.v);
   vLine.setAttribute('x1', cx); vLine.setAttribute('x2', cx); vLine.setAttribute('opacity', '0.75');
   dot.setAttribute('cx', cx); dot.setAttribute('cy', cy); dot.setAttribute('opacity', '1');
   mostrarTip(ev, opts.tipTitulo + ' · ' + p.y, opts.tipSub || '', opts.tipLinhas(p), opts.tipFoot ? opts.tipFoot(p) : null);
  };
  overlay.onmouseleave = () => {
   vLine.setAttribute('opacity', '0');
   dot.setAttribute('opacity', '0');
   esconderTip();
  };
  svg.appendChild(overlay);
 }

 function desenharGraficoAliquotaEfetiva(svg, dados){
  if (!svg) return;
  const W = 520, H = 220, m = { t: 16, r: 64, b: 26, l: 148 };
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = '';
  const plotW = W - m.l - m.r, plotH = H - m.t - m.b;

  const barras = [
   { label: 'Referência Cheia', pct: 100, cor: '#DCE4EB', aliqTot: dados.refTotal, aliqMun: dados.refMun },
   { label: 'Média Brasil', pct: dados.mediaBR * 100, cor: '#5E6E82', aliqTot: dados.mediaBR * dados.refTotal, aliqMun: dados.mediaBR * dados.refMun },
   { label: 'Estado (' + dados.uf + ')', pct: dados.etaUF * 100, cor: '#3B749B', aliqTot: dados.etaUF * dados.refTotal, aliqMun: dados.etaUF * dados.refMun },
   { label: dados.cidade, pct: dados.fatorMun * 100, cor: '#116358', aliqTot: dados.fatorMun * dados.refTotal, aliqMun: dados.fatorMun * dados.refMun }
  ];

  // Grid X (0% a 100%)
  for (let p = 0; p <= 100; p += 25){
   const xx = m.l + (p / 100) * plotW;
   svg.appendChild(svgEl('line', { x1: xx, x2: xx, y1: m.t, y2: m.t + plotH, stroke: '#DCE4EB', 'stroke-width': 1 }));
   const tx = rotuloEixo('x', xx, H - 6);
   tx.textContent = p + '%';
   svg.appendChild(tx);
  }

  const rowH = plotH / barras.length;
  barras.forEach((b, i) => {
   const cy = m.t + i * rowH + rowH / 2;
   const bh = Math.min(26, rowH * 0.56);
   const bw = Math.max(2, (Math.min(100, b.pct) / 100) * plotW);

   const lbl = rotuloEixo('y', m.l - 10, cy + 4, { fill: i === 3 ? '#116358' : '#0F2942' });
   lbl.textContent = b.label.length > 20 ? b.label.slice(0, 19) + '…' : b.label;
   svg.appendChild(lbl);

   svg.appendChild(svgEl('rect', { x: m.l, y: cy - bh / 2, width: plotW, height: bh, fill: '#F1F5F9', rx: 5 }));
   const rect = svgEl('rect', { x: m.l, y: cy - bh / 2, width: bw, height: bh, fill: b.cor, rx: 5, style: 'cursor:pointer' });
   rect.onmousemove = ev => {
    mostrarTip(ev, b.label, 'Fator sobre alíquota de referência', [
     { cor: b.cor, label: '% da Alíquota de Referência', val: nf(b.pct, 2) + '%' },
     { cor: '#0F2942', label: 'IBS Efetivo Total (s/ ' + nf(dados.refTotal, 1) + '%)', val: nf(b.aliqTot, 2) + '%' },
     { cor: '#116358', label: 'IBS Efetivo Mun. (s/ ' + nf(dados.refMun, 1) + '%)', val: nf(b.aliqMun, 2) + '%' }
    ]);
   };
   rect.onmouseleave = esconderTip;
   svg.appendChild(rect);

   const valTxt = svgEl('text', { x: m.l + bw + 7, y: cy + 4, 'text-anchor': 'start', fill: '#0F2942', 'font-weight': '750' });
   valTxt.textContent = nf(b.pct, 1) + '%';
   svg.appendChild(valTxt);
  });
 }

 function renderIbsMunicipal(){
  if (!model || !municipio) return;
  const serie = model.years.filter(z => z.y >= 2029 && z.y <= 2100);
  if (!serie.length) return;

  document.querySelectorAll('[data-nt-cidade]').forEach(s => { s.textContent = municipio.nome; });
  if (el('ibsMunSub')) el('ibsMunSub').textContent = 'Como foi calculada a participação de ' + municipio.nome + ' no IBS no Destino';
  if (el('ibsMunGraf1Sub')) el('ibsMunGraf1Sub').textContent = 'Arrecadação própria estimada de ' + municipio.nome + ' em R$ milhões (' + unidadeDaSerie(model.cenario) + ').';
  const cenarioAtivo = model.cenario || {};
  const ehCenarioBase = cenarioAtivo.categoria === 'base';
  const aliqPlenaAtiva = aliquotasPlenas(cenarioAtivo);
  if (el('ibsMunNotaCenario')) {
   const destRotulo = rotuloBaseDestino(cenarioAtivo.baseDestino);
   const unidTexto = unidadeDaSerie(cenarioAtivo);
   if (ehCenarioBase) {
    el('ibsMunNotaCenario').innerHTML =
     '<strong>Cenário modelo aplicado — Cenário Base (2026):</strong> os valores exibidos no gráfico acima correspondem ao <strong>Cenário Base (2026)</strong> atualmente selecionado na aba <em>Projeção</em> (em R$ milhões ' + escapeHTML(unidTexto) + '). ' +
     'Nesse cenário estático, os resultados observados em 2026 são projetados para o futuro com <strong>inflação futura de 0%</strong>, <strong>crescimento real de receita de 0%</strong>, <strong>participação de arrecadação e população congeladas em 2026</strong> e <strong>alíquotas de referência plenas sem variação local</strong> (' + nf(aliqPlenaAtiva.municipal, 2) + '% municipal e ' + nf(aliqPlenaAtiva.estadual, 2) + '% estadual), aplicadas sobre a matriz <strong>' + escapeHTML(destRotulo) + '</strong>. ' +
     'Ele isola exclusivamente o efeito estrutural das regras de transição federativa da EC 132/2023, LC 214/2025 e LC 227/2026 — para incluir crescimento econômico e dinâmica demográfica, alterne para o <em>Cenário Projetado</em> na aba <em>Projeção</em>.';
   } else {
    const selPopEl = el('modoPopulacao');
    const popRotulo = selPopEl?.options[selPopEl.selectedIndex]?.text || cenarioAtivo.modoPop || 'Tendência 2024–2026 ponderada';
    const modoMonetarioTxt = cenarioAtivo.modo === 'nominal'
     ? ('valores nominais com premissa de IPCA de <strong>' + nf(cenarioAtivo.ipca, 2) + '% a.a.</strong> a partir de 2030')
     : 'valores reais a preços constantes de dezembro de 2026 (inflação removida)';
    const varLocalM = Number(cenarioAtivo.localMunicipal || 0);
    const localMTxt = Math.abs(varLocalM) < 1e-6 ? 'sem ajuste próprio local' : ('com ajuste próprio municipal de ' + fmtSignedPct(varLocalM, 1));
    const modoCrescAtivo = cenarioAtivo.modoCrescimento || 'constante';
    const modoCrescTxt = modoCrescAtivo !== 'constante' && typeof rotuloModoCrescimentoNacional === 'function'
     ? (' inicial em 2029 com <em>' + escapeHTML(rotuloModoCrescimentoNacional(modoCrescAtivo)) + '</em> até 2100')
     : ' a partir de 2029';
    el('ibsMunNotaCenario').innerHTML =
     '<strong>Cenário modelo aplicado — Cenário Projetado (' + escapeHTML(nomePresetAtivo()) + '):</strong> os valores exibidos no gráfico acima correspondem ao <strong>Cenário Projetado</strong> atualmente configurado na aba <em>Projeção</em> (' + modoMonetarioTxt + '). ' +
     'Esse cenário combina <strong>crescimento real da receita nacional do IBS de ' + nf(cenarioAtivo.receitaNacional, 2) + '% a.a.</strong>' + modoCrescTxt + ' (e variação real anual de 2027 a 2032 de ' + nf(cenarioAtivo.iss, 2) + '% no ISS e ' + nf(cenarioAtivo.icms, 2) + '% na cota-parte do ICMS), <strong>projeção demográfica dinâmica</strong> (<em>' + escapeHTML(popRotulo) + '</em>), <strong>alíquota de referência municipal plena de ' + nf(aliqPlenaAtiva.municipal, 2) + '%</strong> (' + localMTxt + ') e participação configurada em <strong>' + nf(cenarioAtivo.participacao, 1) + '%</strong> do índice da matriz <strong>' + escapeHTML(destRotulo) + '</strong>, aplicando integralmente a transição federativa da LC 214/2025 e LC 227/2026.';
   }
  }

  // Cálculo da Alíquota Efetiva Provável no Município (POF 2024–2025 LC 214/2025 + ajuste renda intra-UF + ajuste etário SIDRA 9514)
  const meta = (pesosConsumo?._meta_recalibracao) || (window.PESOS_UNIFICADOS_RECAL_PADRAO?._meta_recalibracao) || {};
  const uf = ufAtiva();
  const etaUF = Number(meta.aliq_efet_lc214_por_uf?.[uf]) || 0.6427;
  const fRenda = Number(meta.fator_renda_efetiva_por_mun?.[String(municipio.codigo)]) || 1.0;
  const fEtario = Number(meta.fator_etario_por_mun?.[String(municipio.codigo)]) || 1.0;
  const fatorMun = Math.min(0.95, Math.max(0.40, etaUF * fRenda * (1 + 0.72 * (fEtario - 1))));
  const mediaBR = Number(meta.media_efetiva_brasil) || 0.6427;
  const aliqPlena = aliquotasPlenas(model.cenario);
  const refMun = aliqPlena.municipal;
  const refTotal = aliqPlena.municipal + aliqPlena.estadual;
  const aliqEfetivaTotal = fatorMun * refTotal;
  const aliqEfetivaMun = fatorMun * refMun;


  desenharCurvaLonga(el('ibsMunSvgVal'), serie.map(z => ({ y: z.y, v: z.ibsMunicipal, z })), {
   cor: '#116358', fill: '#116358', zeroBase: true,
   fmtY: v => v >= 1000 ? nf(v / 1000, 1) + ' bi' : nf(v, 0),
   tipTitulo: 'IBS Municipal', tipSub: unidadeDaSerie(model.cenario),
   tipLinhas: p => [
    { cor: '#116358', label: 'IBS Próprio no Destino', val: fmtMi(p.v, 2) },
    { cor: '#0F2942', label: 'Fração livre no destino', val: nf(p.z.fracaoDestino * 100, 2) + '%' },
    { cor: '#3B749B', label: 'Alíquota ref. municipal', val: nf(p.z.aliquotaMunicipal, 2) + '%' }
   ],
   tipFoot: p => ({ label: 'Fatia Nacional', val: nf((p.z.wMunNacional || 0) * 100, 5) + '%' })
  });

  desenharCurvaLonga(el('ibsMunSvgShare'), serie.map(z => ({ y: z.y, v: (z.wMunNacional || 0) * 100, z })), {
   cor: '#0F2942', fill: '#3B749B', zeroBase: false,
   fmtY: v => nf(v, v >= 1 ? 2 : 4) + '%',
   tipTitulo: 'Fatia Nacional (IBS Mun.)', tipSub: rotuloBaseDestino(),
   tipLinhas: p => [
    { cor: '#0F2942', label: 'Participação nacional (c/ DF)', val: nf(p.v, 5) + '%' },
    { cor: '#116358', label: 'Entre 5.569 municípios (s/ DF)', val: nf((p.z.wMunEntreMunicipios || 0) * 100, 5) + '%' }
   ],
   tipFoot: p => ({ label: 'População estimada', val: nf(p.z.popItajai, 0) + ' hab.' })
  });

  desenharGraficoAliquotaEfetiva(el('ibsMunSvgAliq'), {
   cidade: municipio.nome, uf, etaUF, fEtario, fatorMun, mediaBR, refTotal, refMun
  });

  if (el('ibsMunAliqTexto')){
   const diffBR = (fatorMun - mediaBR) * 100;
   const desagio = (1 - fatorMun) * 100;
   const pctRenda = (fRenda - 1) * 100;
   const pctEtario = 0.72 * (fEtario - 1) * 100;
   const sinalRenda = Math.abs(pctRenda) < 0.05 ? 'em linha com a média de ' + uf : (pctRenda > 0 ? '+' + nf(pctRenda, 2) + '% acima da média de ' + uf + ' pelo maior poder de consumo local' : nf(pctRenda, 2) + '% abaixo da média de ' + uf + ' pelo maior peso da cesta básica');
   const sinalEtario = pctEtario >= 0 ? '+' + nf(pctEtario, 2) + '%' : nf(pctEtario, 2) + '%';
   const efeitoPraticoDesagio = desagio >= 37
    ? 'Como a cesta local tem peso expressivo de itens com alíquota reduzida ou zero, a arrecadação por volume consumido tende a ser mais moderada do que a alíquota nominal sugere.'
    : 'Como a cesta local concentra menos itens de alíquota reduzida ou zero, a arrecadação por volume consumido se aproxima mais da alíquota-padrão.';
   el('ibsMunAliqTexto').innerHTML =
    '<span class="nt-eyebrow">Carga Efetiva Estimada · POF 2024–2025 &amp; LC 214/2025</span>' +
    '<div class="nt-aliq-big">' + nf(fatorMun * 100, 2) + '% <span style="font-size:var(--hf-fs-texto);font-weight:600;color:#526775">da alíquota de referência</span></div>' +
    '<div class="nt-aliq-formula"><strong>Sobre a referência de ' + nf(refTotal, 1) + '%</strong> (' + nf(refMun, 1) + '% mun. + ' + nf(aliqPlena.estadual, 1) + '% est.):<br>' +
    '• IBS efetivo combinado: <strong>' + nf(aliqEfetivaTotal, 2) + '%</strong><br>' +
    '• Parcela municipal efetiva: <strong>' + nf(aliqEfetivaMun, 2) + '%</strong></div>' +
    '<p style="margin:0 0 8px;font-size:var(--hf-fs-controle);color:#102C3A"><strong>O que isso significa na prática:</strong> ' + efeitoPraticoDesagio + '</p>' +
    '<p style="margin:0;font-size:var(--hf-fs-controle);color:#334155">Pela <strong>POF 2024–2025 (IBGE)</strong> aplicada aos regimes diferenciados da LC 214/2025 (cesta básica 0%, saúde/educação −60%, profissões −30%), a média de <strong>' + uf + '</strong> é de <strong>' + nf(etaUF * 100, 2) + '%</strong> da alíquota-padrão (Brasil: <strong>' + nf(mediaBR * 100, 2) + '%</strong>). Em <strong>' + escapeHTML(municipio.nome) + '</strong>, o deságio estimado é de <strong>' + nf(desagio, 1) + '%</strong> (<strong>' + fmtSignedPct(diffBR, 1) + ' p.p.</strong> ante o Brasil), com ajuste de renda ' + sinalRenda + ' e efeito etário (Censo 2022) de <strong>' + sinalEtario + '</strong>.</p>';
  }
 }

 /* =========================================================================
  * ABA 4: Cota-Parte IBS Estadual (#cotaIbsEstadual)
  * ========================================================================= */
 function desenharDonut(svg, legEl, fatias, centroTxt, centroSub){
  if (!svg) return;
  const W = 440, H = 56, barY = 12, barH = 30;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = '';
  const total = fatias.reduce((s, f) => s + Math.max(0, f.val), 0) || 1;
  const clipId = (svg.id || 'bar') + '_clip';

  const defs = svgEl('defs', {});
  const cp = svgEl('clipPath', { id: clipId });
  cp.appendChild(svgEl('rect', { x: 0, y: barY, width: W, height: barH, rx: 8, ry: 8 }));
  defs.appendChild(cp);
  svg.appendChild(defs);

  // Fundo sutil
  svg.appendChild(svgEl('rect', { x: 0, y: barY, width: W, height: barH, rx: 8, ry: 8, fill: '#DCE4EB' }));

  const grp = svgEl('g', { 'clip-path': `url(#${clipId})` });
  let curX = 0;
  fatias.forEach((f, idx) => {
   const frac = Math.max(0, f.val) / total;
   const segW = idx === fatias.length - 1 ? Math.max(0, W - curX) : frac * W;
   const rect = svgEl('rect', {
    x: curX.toFixed(2), y: barY, width: Math.max(0, segW).toFixed(2), height: barH,
    fill: f.cor, style: 'cursor:pointer;transition:filter .15s ease'
   });
   rect.onmousemove = ev => {
    rect.style.filter = 'brightness(1.1)';
    mostrarTip(ev, f.label, centroSub || '', [
     { cor: f.cor, label: 'Participação legal', val: nf(frac * 100, 1) + '%' },
     { cor: f.cor, label: 'Valor estimado', val: f.valorTxt || fmtBi(f.val, 2) }
    ], centroTxt ? { label: 'Total (' + (centroSub || '') + ')', val: centroTxt } : null);
   };
   rect.onmouseleave = () => {
    rect.style.filter = '';
    esconderTip();
   };
   grp.appendChild(rect);

   if (idx > 0 && curX > 0 && curX < W){
    grp.appendChild(svgEl('line', {
     x1: curX.toFixed(2), x2: curX.toFixed(2), y1: barY, y2: barY + barH,
     stroke: '#FFFFFF', 'stroke-width': 2
    }));
   }

   if (segW >= 44){
    const txt = svgEl('text', {
     x: (curX + segW / 2).toFixed(1), y: barY + barH / 2 + 4.5,
     'text-anchor': 'middle', fill: '#FFFFFF', 'font-size': '11.5', 'font-weight': '750',
     style: 'pointer-events:none'
    });
    txt.textContent = Math.round(frac * 100) + '%';
    grp.appendChild(txt);
   }
   curX += segW;
  });
  svg.appendChild(grp);

  if (legEl){
   legEl.innerHTML =
    '<div class="nt-prop-total"><span>' + escapeHTML(centroSub || 'Total') + '</span><strong>' + escapeHTML(centroTxt || '') + '</strong></div>' +
    '<div class="nt-prop-items">' +
    fatias.map(f =>
     '<div class="nt-prop-row">' +
      '<span class="nt-prop-lbl"><i style="background:' + f.cor + '"></i>' + escapeHTML(f.label) + '</span>' +
      '<span class="nt-prop-vals"><b>' + escapeHTML(f.valorTxt || '') + '</b><small>' + f.pct + '%</small></span>' +
     '</div>'
    ).join('') +
    '</div>';
  }
 }

 function desenharAreaEmpilhadaCota(svg, serie){
  if (!svg || !serie || !serie.length) return;
  const W = 900, H = 260, m = { t: 18, r: 18, b: 30, l: 58 };
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = '';
  const plotW = W - m.l - m.r, plotH = H - m.t - m.b;

  const camadas = [
   { key: 'parcelaPop',   label: 'População (80%)',     cor: '#2D7A5E' },
   { key: 'parcelaEduc',  label: 'Educação (10%)',      cor: '#1D4ED8' },
   { key: 'parcelaAmb',   label: 'Meio Ambiente (5%)',  cor: '#3B749B' },
   { key: 'parcelaIgual', label: 'Igualitário (5%)',    cor: '#A66B1E' }
  ];

  const totais = serie.map(z => camadas.reduce((s, c) => s + Math.max(0, z[c.key] || 0), 0));
  const maxY = Math.max(1e-6, ...totais) * 1.08;
  const xPos = idx => m.l + (serie.length > 1 ? (idx / (serie.length - 1)) * plotW : plotW / 2);
  const yPos = v => m.t + plotH - (v / maxY) * plotH;

  // Grade Y
  const ticks = 4;
  for (let i = 0; i <= ticks; i++){
   const val = (maxY * i) / ticks;
   const yy = yPos(val);
   svg.appendChild(svgEl('line', { x1: m.l, x2: W - m.r, y1: yy, y2: yy, stroke: '#DCE4EB', 'stroke-width': 1 }));
   const tx = rotuloEixo('y', m.l - 7, yy + 3.5);
   tx.textContent = val >= 1000 ? nf(val / 1000, 1) + ' bi' : nf(val, val >= 10 ? 0 : 1);
   svg.appendChild(tx);
  }

  // Áreas empilhadas
  const basePrev = Array(serie.length).fill(0);
  for (const c of camadas){
   const topoAtual = serie.map((z, idx) => basePrev[idx] + Math.max(0, z[c.key] || 0));
   const ptsTop = topoAtual.map((v, idx) => `${xPos(idx).toFixed(1)},${yPos(v).toFixed(1)}`).join(' ');
   const ptsBot = basePrev.slice().reverse().map((v, rIdx) => {
    const idx = serie.length - 1 - rIdx;
    return `${xPos(idx).toFixed(1)},${yPos(v).toFixed(1)}`;
   }).join(' ');
   svg.appendChild(svgEl('polygon', {
    points: `${ptsTop} ${ptsBot}`,
    fill: c.cor, 'fill-opacity': 0.86, stroke: '#FFFFFF', 'stroke-width': 0.8
   }));
   for (let i = 0; i < serie.length; i++) basePrev[i] = topoAtual[i];
  }

  // Marcos verticais (2033 e 2078)
  for (const [mAno, mLbl] of [[2033, '2033 · IBS Pleno'], [2078, '2078 · Fim Fundo']]){
   const idx = serie.findIndex(z => z.y === mAno);
   if (idx > 0){
    const xm = xPos(idx);
    svg.appendChild(svgEl('line', { x1: xm, x2: xm, y1: m.t, y2: m.t + plotH, stroke: '#0F2942', 'stroke-opacity': 0.35, 'stroke-dasharray': '3 3' }));
    const lb = svgEl('text', { x: xm + 4, y: m.t + 11, fill: '#0F2942', 'font-weight': '700', 'font-size': '10' });
    lb.textContent = mLbl;
    svg.appendChild(lb);
   }
  }

  // Eixo X
  const anosX = new Set([2027, 2033, 2040, 2050, 2060, 2070, 2078, 2090, 2100]);
  serie.forEach((z, idx) => {
   if (anosX.has(z.y) || idx === 0 || idx === serie.length - 1){
    const tx = rotuloEixo('x', xPos(idx), H - 8);
    tx.textContent = String(z.y);
    svg.appendChild(tx);
   }
  });

  // Cursor e tooltip interativo
  const cursor = svgEl('line', { y1: m.t, y2: m.t + plotH, stroke: '#0F2942', 'stroke-width': 1.25, 'stroke-dasharray': '3 3', visibility: 'hidden' });
  svg.appendChild(cursor);

  const hit = svgEl('rect', { x: m.l, y: m.t, width: plotW, height: plotH, fill: 'transparent', style: 'cursor:crosshair' });
  hit.onmousemove = ev => {
   const rect = svg.getBoundingClientRect();
   if (!rect.width) return;
   const xSvg = ((ev.clientX - rect.left) / rect.width) * W;
   const frac = Math.max(0, Math.min(1, (xSvg - m.l) / plotW));
   const idx = Math.round(frac * (serie.length - 1));
   const z = serie[idx];
   const cx = xPos(idx);
   cursor.setAttribute('x1', cx.toFixed(1));
   cursor.setAttribute('x2', cx.toFixed(1));
   cursor.setAttribute('visibility', 'visible');

   const tot = totais[idx] || 0;
   mostrarTip(ev, 'Cota-Parte Estadual em ' + z.y, unidadeDaSerie(model.cenario), camadas.map(c => {
    const v = Math.max(0, z[c.key] || 0);
    return { cor: c.cor, label: c.label, val: fmtMi(v, 2), extra: tot > 0 ? nf((v / tot) * 100, 1) + '%' : '' };
   }), { label: 'Total Cota Estadual', val: fmtMi(tot, 2) });
  };
  hit.onmouseleave = () => {
   cursor.setAttribute('visibility', 'hidden');
   esconderTip();
  };
  svg.appendChild(hit);
 }

 function renderPizzasCota(){
  if (!model || !municipio) return;
  const anoSel = Number(el('cotaEstAnoPizza')?.value || 2033);
  const z = model.years.find(r => r.y === anoSel) || model.years.find(r => r.y === 2033) || model.years[0];
  if (!z) return;
  const baseEstBi = (z.baseEstadualRateio || 0) / 1000;
  const cotasBi = (z.totalCotasSC || 0) / 1000;
  const estBi = Math.max(0, baseEstBi - cotasBi);

  if (el('cotaEstPizzaSub')){
   el('cotaEstPizzaSub').textContent = 'Base distribuível de ' + nomeUF() + ' em ' + z.y + ': ' + fmtBi(baseEstBi, 2) + ' (' + unidadeDaSerie(model.cenario) + ').';
  }

  desenharDonut(el('cotaEstPie1'), el('cotaEstPie1Leg'), [
   { label: 'Estado (' + ufAtiva() + ')', pct: 75, val: estBi, cor: '#0F2942', valorTxt: fmtBi(estBi, 2) },
   { label: 'Municípios (' + (z.numMunUF || '—') + ')', pct: 25, val: cotasBi, cor: '#3B749B', valorTxt: fmtBi(cotasBi, 2) }
  ], fmtBi(baseEstBi, 1), 'Base ' + ufAtiva() + ' ' + z.y);

  desenharDonut(el('cotaEstPie2'), el('cotaEstPie2Leg'), [
   { label: 'População', pct: 80, val: cotasBi * 0.80, cor: '#116358', valorTxt: fmtBi(cotasBi * 0.80, 2) },
   { label: 'Educação', pct: 10, val: cotasBi * 0.10, cor: '#3B749B', valorTxt: fmtBi(cotasBi * 0.10, 2) },
   { label: 'Meio Ambiente', pct: 5, val: cotasBi * 0.05, cor: '#2D7A5E', valorTxt: fmtBi(cotasBi * 0.05, 2) },
   { label: 'Igualitário', pct: 5, val: cotasBi * 0.05, cor: '#465E7A', valorTxt: fmtBi(cotasBi * 0.05, 2) }
  ], fmtBi(cotasBi, 1), '25% Mun. ' + z.y);
 }

 function renderCotaIbsEstadual(){
  if (!model || !municipio) return;
  const serie = model.years.filter(z => z.y >= 2029 && z.y <= 2100);
  if (!serie.length) return;
  const uf = ufAtiva(), nomeEstado = nomeUF();
  const sefaz = SEFAZ_26_UFS[uf] || {
   sefaz: 'SEFAZ-' + uf,
   educ: 'Critério constitucional de 10% (melhoria da aprendizagem e equidade)',
   amb: 'Critério constitucional de 5% (preservação ambiental)',
   status: 'proxy_tecnica',
   obs: 'Distrito Federal não divide cota-parte municipal.'
  };

  const y33 = serie.find(z => z.y === 2033) || serie[0];
  const y50 = serie.find(z => z.y === 2050) || y33;
  const y78 = serie.find(z => z.y === 2078) || serie.at(-1);
  const y100 = serie.at(-1);

  if (el('cotaEstSub')){
   el('cotaEstSub').textContent = 'Participação de ' + nomeEstado + ' (' + uf + ') no IBS estadual e projeção dos 4 critérios constitucionais dos 25% municipais para ' + municipio.nome + '.';
  }
  if (el('cotaEstGrafUfTitulo')){
   el('cotaEstGrafUfTitulo').textContent = 'Fatia de ' + nomeEstado + ' (' + uf + ') no IBS Estadual Nacional';
  }
  if (el('cotaEstStackSub')){
   el('cotaEstStackSub').textContent = 'Projeção da cota-parte do IBS estadual de ' + municipio.nome + ' em R$ milhões (' + unidadeDaSerie(model.cenario) + '), decomposta nos 4 critérios.';
  }

  if (el('cotaEstKpis')){
   el('cotaEstKpis').innerHTML =
    '<div class="nt-kpi is-accent"><small>Fatia de ' + uf + ' no IBS Estadual</small><strong>' + nf((y33.wUfNacional || 0) * 100, 3) + '%</strong><span>Em 2100: ' + nf((y100.wUfNacional || 0) * 100, 3) + '% (projeção IBGE)</span></div>' +
    '<div class="nt-kpi is-accent"><small>IPM-IBS de ' + escapeHTML(municipio.nome) + '</small><strong>' + nf((y33.ipmIBS || 0) * 100, 4) + '%</strong><span>Em 2078: ' + nf((y78.ipmIBS || 0) * 100, 4) + '% (' + (y33.numMunUF || '—') + ' mun. na UF)</span></div>' +
    '<div class="nt-kpi"><small>Cota-Parte em 2033</small><strong>' + fmtMi(y33.cotaEstadual, 2) + '</strong><span>Pop.: ' + fmtMi(y33.parcelaPop, 2) + ' · Outros: ' + fmtMi((y33.cotaEstadual || 0) - (y33.parcelaPop || 0), 2) + '</span></div>' +
    '<div class="nt-kpi"><small>Cota-Parte em 2078 (Plena)</small><strong>' + fmtMi(y78.cotaEstadual, 2) + '</strong><span>Pop.: ' + fmtMi(y78.parcelaPop, 2) + ' · Outros: ' + fmtMi((y78.cotaEstadual || 0) - (y78.parcelaPop || 0), 2) + '</span></div>';
  }

  if (el('cotaEstIntroTitulo')){
   el('cotaEstIntroTitulo').textContent = 'Como foi calculada a fatia de ' + nomeEstado + ' (' + uf + ') e o rateio para ' + municipio.nome;
  }
  if (el('cotaEstIntroTexto')){
   el('cotaEstIntroTexto').innerHTML =
    '<p>A participação estadual de <strong>' + escapeHTML(nomeEstado) + ' (' + uf + ')</strong> no IBS estadual brasileiro (<strong>' + nf((y33.wUfNacional || 0) * 100, 3) + '%</strong> em 2033) é apurada pela <strong>' + escapeHTML(rotuloBaseDestino()) + '</strong>, combinando consumo das famílias (POF 2024–2025), renda domiciliar (Censo 2022), compras públicas estaduais e municipais (SICONFI DCA 2025), utilidades (ANP/ANATEL), centralidade presencial e calibrador PIX, atualizada ano a ano pelas projeções demográficas estaduais do IBGE (Revisão 2024).</p>' +
    '<p>Pelo <strong>art. 158, IV, "b" da Constituição Federal</strong> (redação da EC 132/2023), <strong>75%</strong> do IBS estadual distribuível permanecem com o Governo do Estado e <strong>25%</strong> pertencem aos <strong>' + (y33.numMunUF || '—') + ' municípios de ' + uf + '</strong>, repartidos segundo quatro critérios objetivos: <strong>80% População</strong>, <strong>10% Educação</strong>, <strong>5% Meio Ambiente</strong> e <strong>5% Igualitário</strong>. Em ' + uf + ', ' + escapeHTML(sefaz.obs) + '</p>';
  }

  desenharCurvaLonga(el('cotaEstSvgUf'), serie.map(z => ({ y: z.y, v: (z.wUfNacional || 0) * 100, z })), {
   cor: '#0F2942', fill: '#3B749B', zeroBase: false,
   fmtY: v => nf(v, 2) + '%',
   tipTitulo: 'IBS Estadual · ' + uf, tipSub: nomeEstado,
   tipLinhas: p => [
    { cor: '#0F2942', label: 'Fatia nacional de ' + uf, val: nf(p.v, 4) + '%' },
    { cor: '#116358', label: 'Base distribuível UF', val: fmtBi((p.z.baseEstadualRateio || 0) / 1000, 2) },
    { cor: '#3B749B', label: 'Bolo dos 25% municipais', val: fmtBi((p.z.totalCotasSC || 0) / 1000, 2) }
   ],
   tipFoot: p => ({ label: 'Cota de ' + municipio.nome, val: fmtMi(p.z.cotaEstadual, 2) })
  });

  renderPizzasCota();
  const serie27 = (model.annual || []).filter(z => z.y >= 2027 && z.y <= 2100);
  desenharAreaEmpilhadaCota(el('cotaEstSvgStack'), serie27.length ? serie27 : serie);

  if (el('cotaEstIpmTitulo')){
   el('cotaEstIpmTitulo').textContent = 'IPM-IBS Projetado de ' + municipio.nome + ' (2027–2100)';
  }
  if (el('cotaEstIpmSub')){
   el('cotaEstIpmSub').textContent = 'Evolução do Índice de Participação dos Municípios (IPM-IBS) nos 25% estaduais de ' + nomeEstado + ' (' + uf + ') · 2027 a 2100';
  }
  desenharCurvaLonga(el('cotaEstSvgIpm'), (serie27.length ? serie27 : serie).map(z => ({ y: z.y, v: (z.ipmIBS || 0) * 100, z })), {
   W: 900, H: 250,
   cor: '#3B749B', fill: '#3B749B', zeroBase: false,
   fmtY: v => nf(v, v >= 1 ? 2 : 4) + '%',
   tipTitulo: 'IPM-IBS · ' + municipio.nome, tipSub: 'Participação nos 25% de ' + uf,
   tipLinhas: p => [
    { cor: '#3B749B', label: 'IPM-IBS Total', val: nf(p.v, 4) + '%' },
    { cor: '#116358', label: 'População (80%)', val: nf((p.z.pesoAplicado || 0) * 100, 4) + '%' },
    { cor: '#3B749B', label: 'Educação (10%)', val: nf((p.z.pesoEduc || 0) * 100, 4) + '%' },
    { cor: '#2D7A5E', label: 'Meio Ambiente (5%)', val: nf((p.z.pesoAmb || 0) * 100, 4) + '%' },
    { cor: '#465E7A', label: 'Igualitário (5%)', val: nf((p.z.pesoIgual || 0) * 100, 4) + '%' }
   ],
   tipFoot: p => ({ label: 'Cota-Parte Estadual', val: fmtMi(p.z.cotaEstadual, 2) })
  });

  // 4 Tópicos Individuais
  if (el('cotaEst4Topicos')){
   const isOficial = sefaz.status === 'oficial_sefaz';
   const badgeStatus = isOficial
    ? '<span class="nt-crit-status">Índice oficial ' + escapeHTML(sefaz.sefaz) + ' aplicado</span>'
    : (sefaz.status === 'ipm_sefaz'
      ? '<span class="nt-crit-status">IPM 2027 ' + escapeHTML(sefaz.sefaz) + ' aplicado</span>'
      : '<span class="nt-crit-status is-proxy">Proxy técnica auditável · aguardando índice IBS 2029 da ' + escapeHTML(sefaz.sefaz) + '</span>');

   const cards = [
    {
     cor: '#116358', pct: '80% dos 25%', titulo: 'Critério População',
     desc: 'Principal componente da nova cota-parte estadual (substitui o antigo VAF do ICMS). Distribui 80% do bolo municipal na proporção exata da população do município em relação à população do estado (com defasagem legal de 2 anos no índice).',
     sefazHtml: '<strong>Participação demográfica de ' + escapeHTML(municipio.nome) + ' em ' + uf + ':</strong> ' + nf((y33.pesoAplicado || 0) / 0.8 * 100, 3) + '% em 2033 → ' + nf((y78.pesoAplicado || 0) / 0.8 * 100, 3) + '% em 2078 · <strong>Peso no IPM-IBS:</strong> ' + nf((y33.pesoAplicado || 0) * 100, 4) + '% (2033).<br><span class="nt-crit-status">Base IBGE (Estimativas 2024–2026 + Revisão 2024)</span>',
     m33: y33.parcelaPop, m50: y50.parcelaPop, m78: y78.parcelaPop
    },
    {
     cor: '#3B749B', pct: '10% dos 25%', titulo: 'Critério Educação',
     desc: 'Vinculado a indicadores estaduais de melhoria nos resultados de aprendizagem e de aumento da equidade, considerando o nível socioeconômico dos educandos (EC 108/2020 e EC 132/2023).',
     sefazHtml: '<strong>' + escapeHTML(sefaz.sefaz) + ':</strong> ' + escapeHTML(sefaz.educ) + '<br><strong>Peso de ' + escapeHTML(municipio.nome) + ' no IPM-IBS:</strong> ' + nf((y33.pesoEduc || 0) * 100, 4) + '% (equivalente a ' + nf((y33.pesoEduc || 0) / 0.1 * 100, 3) + '% do subíndice educacional).<br>' + badgeStatus,
     m33: y33.parcelaEduc, m50: y50.parcelaEduc, m78: y78.parcelaEduc
    },
    {
     cor: '#2D7A5E', pct: '5% dos 25%', titulo: 'Critério Meio Ambiente',
     desc: 'Premia municípios segundo indicadores estaduais de preservação ambiental, unidades de conservação, mananciais, gestão de resíduos sólidos e saneamento (ICMS/IBS Ecológico).',
     sefazHtml: '<strong>' + escapeHTML(sefaz.sefaz) + ':</strong> ' + escapeHTML(sefaz.amb) + '<br><strong>Peso de ' + escapeHTML(municipio.nome) + ' no IPM-IBS:</strong> ' + nf((y33.pesoAmb || 0) * 100, 4) + '% (equivalente a ' + nf((y33.pesoAmb || 0) / 0.05 * 100, 3) + '% do subíndice ambiental).<br>' + badgeStatus,
     m33: y33.parcelaAmb, m50: y50.parcelaAmb, m78: y78.parcelaAmb
    },
    {
     cor: '#465E7A', pct: '5% dos 25%', titulo: 'Critério Igualitário',
     desc: 'Divide 5% do bolo municipal em parcelas rigorosamente idênticas entre todos os municípios do estado, garantindo piso mínimo de receita para municípios de pequeno porte.',
     sefazHtml: '<strong>Fórmula exata em ' + uf + ':</strong> 5% ÷ <strong>' + (y33.numMunUF || '—') + ' municípios</strong> = <strong>' + nf((y33.pesoIgual || 0) * 100, 5) + '%</strong> fixos no IPM-IBS de cada município do estado.<br><span class="nt-crit-status">Regra constitucional exata (CF art. 158, IV, "b")</span>',
     m33: y33.parcelaIgual, m50: y50.parcelaIgual, m78: y78.parcelaIgual
    }
   ];

   el('cotaEst4Topicos').innerHTML = cards.map(c =>
    '<article class="nt-crit-card" style="--c:' + c.cor + '">' +
     '<div class="nt-crit-top"><h3>' + c.titulo + '</h3><span class="nt-crit-pct">' + c.pct + '</span></div>' +
     '<p style="margin:0">' + c.desc + '</p>' +
     '<div class="nt-crit-sefaz">' + c.sefazHtml + '</div>' +
     '<div class="nt-crit-marcos">' +
      '<div class="nt-crit-marco"><span>2033</span><strong>' + fmtMi(c.m33, 2) + '</strong></div>' +
      '<div class="nt-crit-marco"><span>2050</span><strong>' + fmtMi(c.m50, 2) + '</strong></div>' +
      '<div class="nt-crit-marco"><span>2078 (Pleno)</span><strong>' + fmtMi(c.m78, 2) + '</strong></div>' +
     '</div>' +
    '</article>'
   ).join('');
  }

  // Tabela das 26 SEFAZs
  if (el('cotaEstSefazBody')){
   el('cotaEstSefazBody').innerHTML = Object.entries(SEFAZ_26_UFS).map(([sigla, info]) => {
    const stTxt = info.status === 'oficial_sefaz' ? 'Oficial SEFAZ integrado' : (info.status === 'ipm_sefaz' ? 'IPM 2027 SEFAZ integrado' : 'Proxy técnica (aguardando IBS 2029)');
    return '<tr class="' + (sigla === uf ? 'hi' : '') + '"><td><strong>' + sigla + '</strong></td><td>' + escapeHTML(info.sefaz) + '</td><td style="white-space:normal">' + escapeHTML(info.educ) + '</td><td style="white-space:normal">' + escapeHTML(info.amb) + '</td><td>' + escapeHTML(stTxt) + '</td></tr>';
   }).join('');
  }
 }

 /* ===== Listeners dos botões e controles das 4 novas abas ===== */
 el('transModoValor')?.addEventListener('click', e => {
  const btn = e.target.closest('[data-tr-modo]');
  if (!btn) return;
  state.transModo = btn.dataset.trModo;
  el('transModoValor').querySelectorAll('[data-tr-modo]').forEach(b => {
   b.classList.toggle('is-active', b === btn);
   b.setAttribute('aria-pressed', String(b === btn));
  });
  renderTransicaoReceita();
 });

 el('cotaEstAnoPizza')?.addEventListener('change', renderPizzasCota);



 function atualizar(alvo){
  if (alvo === 'issIcms') renderIssIcms();
  else if (alvo === 'transicaoReceita') renderTransicaoReceita();
  else if (alvo === 'ibsMunicipal') renderIbsMunicipal();
  else if (alvo === 'cotaIbsEstadual') renderCotaIbsEstadual();
  else {
   renderIssIcms();
   renderTransicaoReceita();
   renderIbsMunicipal();
   renderCotaIbsEstadual();
  }
 }

 function atualizarVisivel(){
  for (const id of ['issIcms', 'transicaoReceita', 'ibsMunicipal', 'cotaIbsEstadual']){
   const sec = el(id);
   if (sec && !sec.hidden) atualizar(id);
  }
 }


 return { atualizar, atualizarVisivel };
}
window.__HF_MODS__.novasAbas = window.novasAbasModule = novasAbasModule = criarNovasAbasTributarias();

 window.__HF_MOD_LOADED__.tributario = true;
})();
