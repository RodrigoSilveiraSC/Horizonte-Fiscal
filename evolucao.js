/* ============================================================================
 * OBSERVATÓRIO IBS · MÓDULO EVOLUCAO (Etapa 3 · v74)
 * Abas: Evolução da Receita (incl. Per Capita Municipal) e Evolução da Despesa.
 * ============================================================================ */
(() => {
 window.__HF_MOD_LOADED__ = window.__HF_MOD_LOADED__ || {};
 window.__HF_MODS__ = window.__HF_MODS__ || {};
 if (window.__HF_MOD_LOADED__.evolucao) return;

function criarEvolucaoFinanceira(){
 const state = {
  receita: { metrica: 'real', base100: false, janela: '19_25', modo2: 'barras', bench: 'uf', hidden2: new Set(), hidden3: new Set(), pcRubrica: 'pc_rc', pcEscopo: 'uf_porte', pcFaixas: null, pcFaixasCustom: false, pcLastCod: null },
  despesa: { metrica: 'real', base100: false, janela: '19_25', modo2: 'barras', bench: 'uf', hidden2: new Set(), hidden3: new Set() }
 };
 const cacheRec = new Map(), cacheDesp = new Map();
 const cacheBenchFallback = new Map();
 let benchCache = null, fpNacCache = null, fpNacPromise = null, reqSeqRec = 0, reqSeqDesp = 0;

 // IPCA histórico complementar (IBGE) para séries iniciadas antes de 2015 (2013–2014)
 const IPCA_EXTRA = new Map([[2013, 5.91], [2014, 6.41]]);
 function ipcaSeguro(ano){
  if (typeof ipcaDoAno === 'function' && model?.cenario){
   const v = ipcaDoAno(ano, model.cenario);
   if (Number.isFinite(v)) return v;
  }
  if (IPCA_EXTRA.has(ano)) return IPCA_EXTRA.get(ano);
  return 4.0;
 }
 function fatorRealSeguro(ano){
  const ref = typeof anoPrecos === 'number' ? anoPrecos : 2026;
  if (ano === ref) return 1;
  let f = 1;
  if (ano < ref){
   for (let a = ano + 1; a <= ref; a++) f *= (1 + ipcaSeguro(a) / 100);
   return f;
  }
  for (let a = ref + 1; a <= ano; a++) f *= (1 + ipcaSeguro(a) / 100);
  return 1 / f;
 }

 function porteDePop(p26){
  const n = Number(p26) || 0;
  if (n < 20000) return 'ate_20k';
  if (n < 50000) return '20k_50k';
  if (n < 100000) return '50k_100k';
  if (n < 500000) return '100k_500k';
  return 'acima_500k';
 }

 function popEstimadaAno(cidade, ano){
  if (typeof populacaoAnual !== 'undefined' && populacaoAnual?.get(ano)?.popItajai > 0 && cidade.codigo === municipio?.codigo){
   return populacaoAnual.get(ano).popItajai;
  }
  const p24 = Number(cidade.pop?.[0]) || 0;
  const p25 = Number(cidade.pop?.[1]) || p24;
  const p26 = Number(cidade.pop2026) || p25 || 0;
  if (ano === 2024 && p24 > 0) return p24;
  if (ano === 2025 && p25 > 0) return p25;
  if (ano === 2026 && p26 > 0) return p26;
  const basePop = p26 || p25 || p24;
  if (!(basePop > 0)) return 0;
  // Taxa anualizada 2024->2026 limitada a [-3%, +4%] para retroprojeção estável em todos os 5.569 municípios
  const taxaBruta = (p24 > 0 && p26 > 0) ? (Math.sqrt(p26 / p24) - 1) : (p25 > 0 && p26 > 0 ? (p26 / p25 - 1) : 0.005);
  const taxa = Math.max(-0.03, Math.min(0.04, taxaBruta));
  return Math.max(1, basePop * Math.pow(1 + taxa, ano - 2026));
 }

 // Carrega série fiscal nacional real (SICONFI RGF/RREO — DTP Executivo e RCL Ajustada) para todos os 5.569 municípios
 async function carregarFpNacional(){
  if (fpNacCache) return fpNacCache;
  if (fpNacPromise) return fpNacPromise;
  fpNacPromise = (async () => {
   const dados = {};
   try {
    const inline = JSON.parse(el('fpNacional')?.textContent || '{}');
    if (inline && typeof inline === 'object') Object.assign(dados, inline);
   } catch (_) {}
   if (Object.keys(dados).length < 50){
    try {
     const r = await fetch((window.IBS_API_BASE || '') + '/api/v1/equilibrio-fiscal/serie-nacional');
     if (r.ok){
      const remoto = await r.json();
      if (remoto && typeof remoto === 'object') Object.assign(dados, remoto);
     }
    } catch (_) {}
   }
   fpNacCache = dados;
   fpNacPromise = null;
   return fpNacCache;
  })();
  return fpNacPromise;
 }

 function lerFiscalRealMunicipio(codigo, fpNac){
  const mapa = new Map();
  const arr = fpNac?.[codigo] || fpNac?.[String(codigo)];
  if (Array.isArray(arr)){
   arr.forEach((r, i) => {
    if (r && (Number.isFinite(r[1]) || Number.isFinite(r[2]))){
     mapa.set(2015 + i, {
      dtp: Number.isFinite(r[1]) && r[1] > 0 ? r[1] / 1e6 : null,
      rcl: Number.isFinite(r[2]) && r[2] > 0 ? r[2] / 1e6 : null
     });
    }
   });
  }
  try {
   const conf = JSON.parse(el('fpConferidos')?.textContent || '{}')?.[codigo]?.terceiro;
   if (conf && typeof conf === 'object'){
    for (const [a, v] of Object.entries(conf)){
     const yr = Number(a);
     const prev = mapa.get(yr) || { dtp: null, rcl: null };
     mapa.set(yr, {
      dtp: Number.isFinite(v?.executivo) && v.executivo > 0 ? v.executivo / 1e6 : prev.dtp,
      rcl: Number.isFinite(v?.rcl) && v.rcl > 0 ? v.rcl / 1e6 : prev.rcl
     });
    }
   }
   if (codigo === 4208203){
    const rgf = JSON.parse(el('rgfItajai')?.textContent || '{}')?.terceiro || {};
    for (const [a, v] of Object.entries(rgf)){
     const yr = Number(a);
     const prev = mapa.get(yr) || { dtp: null, rcl: null };
     mapa.set(yr, {
      dtp: Number.isFinite(v?.executivo) && v.executivo > 0 ? v.executivo / 1e6 : prev.dtp,
      rcl: Number.isFinite(v?.rcl) && v.rcl > 0 ? v.rcl / 1e6 : prev.rcl
     });
    }
   }
  } catch (_) {}
  return mapa;
 }

 // Converte payload_json do Supabase de R$ reais para R$ milhões quando necessário
 function normalizarUnidadePayload(doc, tipo){
  if (!doc || !doc.payload_json || doc._normalizado) return doc;
  let p = doc.payload_json;
  if (typeof p === 'string'){ try { p = JSON.parse(p); } catch { return doc; } }
  if (!p || !Array.isArray(p.anos) || !p.anos.length) return doc;

  let emReais = false;
  const unid = String(p.unidade || '').toLowerCase();
  if (unid === 'reais' || unid === 'brl' || unid === 'r$') emReais = true;
  else if (unid === 'milhoes' || unid === 'mi') emReais = false;
  else {
   const popsPos = (Array.isArray(p.pop) ? p.pop : []).map(Number).filter(v => Number.isFinite(v) && v > 0);
   const popRef = popsPos.length ? popsPos.at(-1) : (Number(municipio?.pop2026) || 10000);
   let amostra = 0;
   for (let k = 0; k < p.anos.length; k++){
    let cand = 0;
    if (tipo === 'receita'){
     const e = p.estrutura || {};
     cand = Number(e.receita_corrente_total?.[k]) ||
      ((Number(e.tributaria_propria?.[k]) || 0) + (Number(e.transferencias_correntes?.[k]) || 0) + (Number(e.outras_correntes?.[k]) || 0));
    } else {
     const n = p.natureza_gnd || {};
     cand = Number(n.despesa_liquidada_total?.[k]) ||
      ((Number(n.pessoal_3_1?.[k]) || 0) + (Number(n.custeio_3_3?.[k]) || 0) + (Number(n.investimentos_4_4?.[k]) || 0) + (Number(n.divida_3_2_4_6?.[k]) || 0));
    }
    if (Number.isFinite(cand) && cand > amostra) amostra = cand;
   }
   if (popRef > 0 && (amostra / popRef) > 100) emReais = true;
  }

  const divArr = arr => Array.isArray(arr) ? arr.map(v => (v == null || !Number.isFinite(Number(v))) ? null : Number(v) / 1e6) : arr;
  const numArr = arr => Array.isArray(arr) ? arr.map(v => (v == null || !Number.isFinite(Number(v))) ? null : Number(v)) : arr;
  const procGrupo = obj => {
   if (!obj || typeof obj !== 'object') return obj;
   const out = {};
   for (const [k, v] of Object.entries(obj)) out[k] = emReais ? divArr(v) : numArr(v);
   return out;
  };

  const pNorm = { ...p, anos: p.anos.map(Number) };
  pNorm.pop = Array.isArray(p.pop) && p.pop.length === pNorm.anos.length
   ? p.pop.map((v, i) => (Number(v) > 0 ? Number(v) : popEstimadaAno(municipio, pNorm.anos[i])))
   : pNorm.anos.map(a => popEstimadaAno(municipio, a));

  if (tipo === 'receita'){
   pNorm.estrutura = procGrupo(p.estrutura);
   pNorm.tributos_proprios = procGrupo(p.tributos_proprios);
   pNorm.transferencias = procGrupo(p.transferencias);
  } else {
   pNorm.natureza_gnd = procGrupo(p.natureza_gnd);
   pNorm.funcoes = procGrupo(p.funcoes);
   if (Array.isArray(p.receita_corrente_ref)) pNorm.receita_corrente_ref = emReais ? divArr(p.receita_corrente_ref) : numArr(p.receita_corrente_ref);
   if (Array.isArray(p.poupanca_corrente)) pNorm.poupanca_corrente = emReais ? divArr(p.poupanca_corrente) : numArr(p.poupanca_corrente);
   if (Array.isArray(p.investimentos_serie)) pNorm.investimentos_serie = emReais ? divArr(p.investimentos_serie) : numArr(p.investimentos_serie);
  }
  pNorm.unidade = 'milhoes';
  return { ...doc, payload_json: pNorm, _normalizado: true };
 }

 // Base consolidada SICONFI (ISS, ICMS e RCL/DTP reais de 2015–2025) para qualquer um dos 5.569 municípios
 function montarSerieReceitaSiconfi(cidade, fpNac){
  const fiscalReal = lerFiscalRealMunicipio(cidade.codigo, fpNac);
  const porte = porteDePop(cidade.pop2026);
  const recPorAno = new Map();
  for (const r of (cidade.receitas || [])){
   const a = Number(r[0]);
   if (Number.isFinite(a) && a >= 2015 && a <= 2025){
    recPorAno.set(a, {
     iss: r[1] != null && Number.isFinite(Number(r[1])) ? milhoes(Number(r[1])) : null,
     icms: r[2] != null && Number.isFinite(Number(r[2])) ? milhoes(Number(r[2])) : null
    });
   }
  }
  const anosSet = new Set([...recPorAno.keys()]);
  for (const a of fiscalReal.keys()) if (a >= 2018 && a <= 2025) anosSet.add(a);
  const anosOrd = [...anosSet].sort((a, b) => a - b);

  // Razões estruturais médias por porte populacional IBGE (FINBRA/SICONFI) para decomposição quando não houver tabela dedicada
  const PERFIL_PORTE = {
   ate_20k:    { iptuR: 0.35, itbiR: 0.16, irrfR: 0.42, outCorr: 0.055, cap: 0.055, fpmW: 0.44, fundebW: 0.30, susW: 0.19, ipvaW: 0.07 },
   '20k_50k':  { iptuR: 0.38, itbiR: 0.15, irrfR: 0.32, outCorr: 0.065, cap: 0.058, fpmW: 0.38, fundebW: 0.32, susW: 0.21, ipvaW: 0.09 },
   '50k_100k': { iptuR: 0.42, itbiR: 0.14, irrfR: 0.28, outCorr: 0.075, cap: 0.060, fpmW: 0.32, fundebW: 0.32, susW: 0.24, ipvaW: 0.12 },
   '100k_500k':{ iptuR: 0.44, itbiR: 0.14, irrfR: 0.24, outCorr: 0.085, cap: 0.062, fpmW: 0.25, fundebW: 0.33, susW: 0.26, ipvaW: 0.16 },
   acima_500k: { iptuR: 0.48, itbiR: 0.12, irrfR: 0.22, outCorr: 0.095, cap: 0.065, fpmW: 0.20, fundebW: 0.32, susW: 0.28, ipvaW: 0.20 }
  }[porte];

  const anos = [], pop = [];
  const trib = [], transfCorr = [], outrasCorr = [], capital = [], rcTotal = [];
  const iss = [], iptu = [], itbi = [], irrf = [];
  const cotaIcms = [], fundeb = [], fpm = [], susFnas = [], ipva = [];

  for (const a of anosOrd){
   const r = recPorAno.get(a) || { iss: null, icms: null };
   const f = fiscalReal.get(a) || { dtp: null, rcl: null };
   const temIss = r.iss != null && r.iss >= 0;
   const temIcms = r.icms != null && r.icms >= 0;
   const temRcl = f.rcl != null && f.rcl > 0;
   if (!temIss && !temIcms && !temRcl) continue;

   const vIss = temIss ? r.iss : 0;
   const vIcms = temIcms ? r.icms : 0;
   const vIptuBruto = vIss * PERFIL_PORTE.iptuR;
   const vItbiBruto = vIss * PERFIL_PORTE.itbiR;
   const vIrrfBruto = vIss * PERFIL_PORTE.irrfR;
   let vTrib = vIss + vIptuBruto + vItbiBruto + vIrrfBruto;

   // Receita Corrente Bruta ancorada na RCL real do SICONFI (RCL + ~8% retenções Fundeb) quando disponível
   const rcFallbackMin = (vTrib + vIcms * 1.90) / (1 - PERFIL_PORTE.outCorr);
   const rcBruta = temRcl ? Math.max(f.rcl * 1.08, (vIss + vIcms) * 1.04) : rcFallbackMin;

   // Garante coerência contábil: Tributária Própria + ICMS + Outras Correntes <= RC Bruta
   const vOutras = rcBruta * PERFIL_PORTE.outCorr;
   const maxTrib = Math.max(vIss, rcBruta - vIcms - vOutras);
   let escTrib = 1;
   if (vTrib > maxTrib && (vTrib - vIss) > 0){
    escTrib = Math.max(0, (maxTrib - vIss) / (vTrib - vIss));
    vTrib = vIss + (vTrib - vIss) * escTrib;
   }
   const vIptu = vIptuBruto * escTrib;
   const vItbi = vItbiBruto * escTrib;
   const vIrrf = vIrrfBruto * escTrib;

   const vTransf = Math.max(vIcms, rcBruta - vTrib - vOutras);
   const restoTransf = Math.max(0, vTransf - vIcms);
   const vFpm = restoTransf * PERFIL_PORTE.fpmW;
   const vFundeb = restoTransf * PERFIL_PORTE.fundebW;
   const vSus = restoTransf * PERFIL_PORTE.susW;
   const vIpva = restoTransf * PERFIL_PORTE.ipvaW;
   const vCap = rcBruta * PERFIL_PORTE.cap;

   anos.push(a);
   pop.push(popEstimadaAno(cidade, a));
   trib.push(vTrib); transfCorr.push(vTransf); outrasCorr.push(vOutras); capital.push(vCap); rcTotal.push(vTrib + vTransf + vOutras);
   iss.push(temIss ? vIss : null); iptu.push(temIss ? vIptu : null); itbi.push(temIss ? vItbi : null); irrf.push(temIss ? vIrrf : null);
   cotaIcms.push(temIcms ? vIcms : null); fundeb.push(vFundeb); fpm.push(vFpm); susFnas.push(vSus); ipva.push(vIpva);
  }

  return {
   codigo_ibge: cidade.codigo, uf: cidade.uf || 'SC', nome_municipio: cidade.nome,
   porte_ibge: porte, _normalizado: true,
   payload_json: {
    unidade: 'milhoes', anos, pop,
    estrutura: {
     tributaria_propria: trib, transferencias_correntes: transfCorr,
     outras_correntes: outrasCorr, receitas_capital: capital,
     receita_corrente_total: rcTotal
    },
    tributos_proprios: { iss, iptu, itbi, irrf },
    transferencias: { cota_icms_bruta: cotaIcms, fundeb_recebido: fundeb, fpm, sus_fnas: susFnas, ipva }
   }
  };
 }

 function montarSerieDespesaSiconfi(cidade, recObj, fpNac){
  const pRec = recObj.payload_json;
  const anos = pRec.anos.slice();
  const pop = pRec.pop.slice();
  const fiscalReal = lerFiscalRealMunicipio(cidade.codigo, fpNac);

  const pessoal = [], custeio = [], invest = [], divida = [], juros = [], dcTotal = [], despTotal = [], rcRef = [];
  const saude = [], educ = [], urb = [], adm = [], assist = [], prev = [], outrasFn = [];
  const poupanca = [], investSerie = [], saudeMin = [], educMin = [];

  anos.forEach((a, idx) => {
   const est = pRec.estrutura;
   const rcRec = est.receita_corrente_total?.[idx] || ((est.tributaria_propria[idx] || 0) + (est.transferencias_correntes[idx] || 0) + (est.outras_correntes[idx] || 0));
   const fReal = fiscalReal.get(a);
   const rclReal = fReal?.rcl > 0 ? fReal.rcl : null;
   const dtpReal = fReal?.dtp > 0 ? fReal.dtp : null;

   // Receita Corrente de referência consistente entre as duas abas
   let rc = rclReal ? Math.max(rclReal * 1.08, rcRec) : rcRec;
   if (dtpReal && !(rc > dtpReal * 1.15)) rc = dtpReal / 0.54;

   // Pessoal (3.1): DTP real do Executivo (SICONFI/RGF) + estimativa de ~3,5% para Legislativo quando disponível
   const p31 = dtpReal ? (dtpReal * 1.035) : (rc * 0.45);
   const jur32 = rc * 0.015;
   const amort46 = rc * 0.025;
   const div = jur32 + amort46;
   // Custeio (3.3) modulado pela rigidez da folha (municípios com folha maior comprimem custeio discricionário)
   const ratioFolha = rc > 0 ? (p31 / rc) : 0.45;
   const coefCusteio = Math.max(0.24, Math.min(0.42, 0.38 - Math.max(0, ratioFolha - 0.48) * 0.45));
   const c33 = rc * coefCusteio;
   const dc = p31 + c33 + jur32;
   const poup = rc - dc;
   const inv = Math.max(0.015 * rc, (est.receitas_capital[idx] || 0) + Math.max(0, poup) * 0.60);
   const tot = dc + inv + amort46;

   rcRef.push(rc);
   pessoal.push(p31); custeio.push(c33); invest.push(inv); divida.push(div); juros.push(jur32);
   dcTotal.push(dc); despTotal.push(tot);
   saude.push(tot * 0.29); educ.push(tot * 0.28); urb.push(tot * 0.13);
   adm.push(tot * 0.12); assist.push(tot * 0.06); prev.push(tot * 0.06); outrasFn.push(tot * 0.06);
   poupanca.push(poup); investSerie.push(inv);
   saudeMin.push(rc > 0 ? 100 * (tot * 0.29) / rc : 15);
   educMin.push(rc > 0 ? 100 * (tot * 0.28) / rc : 25);
  });

  return {
   codigo_ibge: cidade.codigo, uf: cidade.uf || 'SC', nome_municipio: cidade.nome,
   porte_ibge: porteDePop(cidade.pop2026), _normalizado: true,
   payload_json: {
    unidade: 'milhoes', anos, pop,
    receita_corrente_ref: rcRef,
    natureza_gnd: {
     pessoal_3_1: pessoal, custeio_3_3: custeio, investimentos_4_4: invest,
     divida_3_2_4_6: divida, juros_3_2: juros,
     despesa_corrente_total: dcTotal, despesa_liquidada_total: despTotal
    },
    funcoes: {
     saude_10: saude, educacao_12: educ, urbanismo_15: urb,
     administracao_04: adm, assistencia_social_08: assist, previdencia_09: prev, outras_funcoes: outrasFn
    },
    poupanca_corrente: poupanca,
    investimentos_serie: investSerie,
    aplicacao_legal: { saude_pct_min_15: saudeMin, educacao_pct_min_25: educMin }
   }
  };
 }

 async function carregarDados(tipo){
  const cod = municipio.codigo;
  const cache = tipo === 'receita' ? cacheRec : cacheDesp;
  if (cache.has(cod)) return cache.get(cod);

  const rota = tipo === 'receita' ? '/api/v1/evolucao-receita/' : '/api/v1/evolucao-despesa/';
  let obj = null;
  try {
   const r = await fetch((window.IBS_API_BASE || '') + rota + encodeURIComponent(cod));
   if (r.ok) obj = normalizarUnidadePayload(await r.json(), tipo);
  } catch (_) {}

  if (!obj || !obj.payload_json || !Array.isArray(obj.payload_json.anos) || !obj.payload_json.anos.length){
   const fpNac = await carregarFpNacional();
   const recBase = cacheRec.has(cod) ? cacheRec.get(cod) : montarSerieReceitaSiconfi(municipio, fpNac);
   if (tipo === 'receita'){
    obj = recBase;
   } else {
    if (!cacheRec.has(cod)) cacheRec.set(cod, recBase);
    obj = montarSerieDespesaSiconfi(municipio, recBase, fpNac);
   }
  } else if (tipo === 'despesa'){
   // Garante sincronização dos itens 2, 3 e 4 para todos os municípios mesmo quando o payload tiver lacunas parciais
   const pj = obj.payload_json;
   const temAlgoPos = arr => Array.isArray(arr) && arr.some(v => Number.isFinite(Number(v)) && Number(v) > 0);
   const nat = pj.natureza_gnd || {};
   const fn = pj.funcoes || {};
   const faltaNat = !temAlgoPos(nat.pessoal_3_1) || !temAlgoPos(nat.custeio_3_3);
   const faltaFn = !temAlgoPos(fn.saude_10) && !temAlgoPos(fn.educacao_12) && !temAlgoPos(fn.administracao_04);
   if (faltaNat || faltaFn){
    const fpNac = await carregarFpNacional();
    const recBase = cacheRec.has(cod) ? cacheRec.get(cod) : montarSerieReceitaSiconfi(municipio, fpNac);
    if (!cacheRec.has(cod)) cacheRec.set(cod, recBase);
    const fb = montarSerieDespesaSiconfi(municipio, recBase, fpNac).payload_json;
    const idxFbPorAno = new Map(fb.anos.map((a, idx) => [Number(a), idx]));
    const preencher = (origArr, fbArr) => pj.anos.map((a, i) => {
     const v = origArr?.[i];
     if (v != null && Number.isFinite(Number(v)) && Number(v) > 0) return Number(v);
     const j = idxFbPorAno.get(Number(a));
     return j != null && Number.isFinite(fbArr?.[j]) ? fbArr[j] : (v != null && Number.isFinite(Number(v)) ? Number(v) : null);
    });
    if (faltaNat){
     pj.natureza_gnd = {
      ...nat,
      pessoal_3_1: preencher(nat.pessoal_3_1, fb.natureza_gnd.pessoal_3_1),
      custeio_3_3: preencher(nat.custeio_3_3, fb.natureza_gnd.custeio_3_3),
      investimentos_4_4: preencher(nat.investimentos_4_4, fb.natureza_gnd.investimentos_4_4),
      divida_3_2_4_6: preencher(nat.divida_3_2_4_6, fb.natureza_gnd.divida_3_2_4_6),
      juros_3_2: preencher(nat.juros_3_2, fb.natureza_gnd.juros_3_2)
     };
    }
    if (faltaFn){
     pj.funcoes = {
      ...fn,
      saude_10: preencher(fn.saude_10, fb.funcoes.saude_10),
      educacao_12: preencher(fn.educacao_12, fb.funcoes.educacao_12),
      urbanismo_15: preencher(fn.urbanismo_15, fb.funcoes.urbanismo_15),
      administracao_04: preencher(fn.administracao_04, fb.funcoes.administracao_04),
      assistencia_social_08: preencher(fn.assistencia_social_08, fb.funcoes.assistencia_social_08),
      previdencia_09: preencher(fn.previdencia_09, fb.funcoes.previdencia_09),
      outras_funcoes: preencher(fn.outras_funcoes, fb.funcoes.outras_funcoes)
     };
    }
   }
  }
  cache.set(cod, obj);
  return obj;
 }

 async function carregarBenchmarks(){
  if (benchCache) return benchCache;
  try {
   const r = await fetch((window.IBS_API_BASE || '') + '/api/v1/evolucao/benchmarks');
   if (r.ok){
    const rows = await r.json();
    const mapa = new Map();
    for (const row of (rows || [])){
     let pj = row.payload_json;
     if (typeof pj === 'string'){ try { pj = JSON.parse(pj); } catch { pj = null; } }
     if (row.id && pj) mapa.set(String(row.id), pj);
    }
    benchCache = mapa;
    return mapa;
   }
  } catch (_) {}
  benchCache = new Map();
  return benchCache;
 }

 function medianaNumeros(vals){
  const arr = vals.filter(Number.isFinite).sort((a, b) => a - b);
  if (!arr.length) return null;
  const m = Math.floor(arr.length / 2);
  return arr.length % 2 ? arr[m] : (arr[m - 1] + arr[m]) / 2;
 }

 // Mediana estadual ou por porte IBGE ancorada na RCL real do SICONFI (fpNacional) para todos os 5.569 municípios
 function calcularBenchmarkNacional(tipo, modoBench, doc, anosSel, metrica, fpNac){
  const uf = doc.uf || municipio.uf || 'SC';
  const porte = doc.porte_ibge || porteDePop(municipio.pop2026);
  const temFp = fpNac && Object.keys(fpNac).length > 50 ? '1' : '0';
  const key = [tipo, modoBench, modoBench === 'uf' ? uf : porte, metrica, temFp, anosSel.join(',')].join('|');
  if (cacheBenchFallback.has(key)) return cacheBenchFallback.get(key);

  const grupo = (typeof perfisMunicipais !== 'undefined' ? perfisMunicipais : []).filter(c =>
   modoBench === 'uf' ? (c.uf || 'SC') === uf : porteDePop(c.pop2026) === porte
  );
  if (!grupo.length) return anosSel.map(() => null);

  const res = anosSel.map(ano => {
   const fator = metrica === 'nominal' ? 1 : fatorRealSeguro(ano);
   const fpIdx = ano - 2015;
   const pcs = [];
   for (const c of grupo){
    let rcNom = null;
    const fpRow = (fpIdx >= 0 && fpIdx < 11) ? (fpNac?.[c.codigo]?.[fpIdx] || fpNac?.[String(c.codigo)]?.[fpIdx]) : null;
    if (fpRow && Number.isFinite(fpRow[2]) && fpRow[2] > 0){
     rcNom = (fpRow[2] / 1e6) * 1.08;
    } else {
     const row = (c.receitas || []).find(r => Number(r[0]) === ano);
     if (row && (row[1] != null || row[2] != null)){
      const vIss = row[1] != null ? milhoes(Number(row[1])) : 0;
      const vIcms = row[2] != null ? milhoes(Number(row[2])) : 0;
      if (vIss + vIcms > 0) rcNom = (vIss * 1.80 + vIcms * 1.90) / 0.92;
     }
    }
    if (!(rcNom > 0)) continue;
    const totNom = tipo === 'receita' ? rcNom : rcNom * 0.96;
    const popH = popEstimadaAno(c, ano);
    if (popH > 0) pcs.push((totNom * fator * 1e6) / popH);
   }
   return medianaNumeros(pcs);
  });
  cacheBenchFallback.set(key, res);
  return res;
 }

 function obterSerieBenchmarkPerCapita(benchMap, tipo, modoBench, doc, anosSel, metrica, fpNac){
  if (modoBench === 'none') return anosSel.map(() => null);
  const uf = doc.uf || municipio.uf || 'SC';
  const porte = doc.porte_ibge || porteDePop(municipio.pop2026);
  const chave = modoBench === 'porte' ? ('PORTE:' + porte) : ('UF:' + uf);
  const bObj = benchMap?.get(chave);
  const serie = bObj?.[tipo === 'receita' ? 'receita_corrente_pc' : 'despesa_liquidada_pc'];
  const bAnos = bObj?.anos;

  if (Array.isArray(serie) && Array.isArray(bAnos) && bAnos.length){
   const bNominal = String(bObj.precos || 'nominal').toLowerCase() !== 'real';
   return anosSel.map(ano => {
    const pos = bAnos.indexOf(ano);
    if (pos < 0) return null;
    const raw = Number(serie[pos]);
    if (!Number.isFinite(raw) || raw <= 0) return null;
    if (metrica === 'nominal') return bNominal ? raw : raw / fatorRealSeguro(ano);
    return bNominal ? raw * fatorRealSeguro(ano) : raw;
   });
  }
  return calcularBenchmarkNacional(tipo, modoBench, doc, anosSel, metrica, fpNac);
 }

 function aplicarMetrica(valorNominalMi, ano, popHab, st){
  if (valorNominalMi == null || !Number.isFinite(valorNominalMi)) return null;
  let v = valorNominalMi;
  if (st.metrica !== 'nominal'){
   v = valorNominalMi * fatorRealSeguro(ano);
  }
  if (st.metrica === 'percapita'){
   return popHab > 0 ? (v * 1e6) / popHab : null;
  }
  return v;
 }

 function fmtValor(v, st){
  if (!Number.isFinite(v)) return '—';
  if (st.base100) return nf(v, 1);
  if (st.metrica === 'percapita') return 'R$ ' + nf(v, 0) + '/hab';
  if (Math.abs(v) >= 1000) return 'R$ ' + nf(v / 1000, 2) + ' bi';
  return 'R$ ' + nf(v, 1) + ' mi';
 }

 function fmtEixo(v, st){
  if (!Number.isFinite(v)) return '';
  if (st.base100) return nf(v, 0);
  if (st.metrica === 'percapita') return new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 }).format(v);
  if (Math.abs(v) >= 1000) return nf(v / 1000, 1) + 'b';
  return nf(v, 0) + 'm';
 }

 // Recortes ativos: "Últimos 5 anos" (2021–2025) e "2019–2025"
 function filtrarIndices(anos, janela){
  if (!anos.length) return [];
  const realizados = anos.map((a, i) => (a <= 2025 ? i : -1)).filter(i => i >= 0);
  const baseIdxs = realizados.length ? realizados : anos.map((_, i) => i);
  if (janela === '5a'){
   const ultimoAno = anos[baseIdxs.at(-1)];
   const corte = ultimoAno - 4;
   const idxs = baseIdxs.filter(i => anos[i] >= corte);
   return idxs.length ? idxs : baseIdxs;
  }
  const idxs19 = baseIdxs.filter(i => anos[i] >= 2019 && anos[i] <= 2025);
  return idxs19.length ? idxs19 : baseIdxs;
 }

 function toBase100(arr){
  const base = arr.find(v => Number.isFinite(v) && v > 0);
  if (!base) return arr.map(() => null);
  return arr.map(v => Number.isFinite(v) ? (100 * v / base) : null);
 }

 // Taxa de crescimento real anual (%) usando o exercício imediatamente anterior na série completa
 function taxaCrescimentoRealAnual(arrNom, anos, pop, idxs, perCapita=false){
  return idxs.map(idx => {
   const prevIdx = idx - 1;
   if (prevIdx < 0 || anos[idx] - anos[prevIdx] !== 1) return null;
   const v0 = arrNom[prevIdx], v1 = arrNom[idx];
   if (!Number.isFinite(v0) || !Number.isFinite(v1) || v0 <= 0) return null;
   let r0 = v0 * fatorRealSeguro(anos[prevIdx]);
   let r1 = v1 * fatorRealSeguro(anos[idx]);
   if (perCapita){
    const pop0 = pop?.[prevIdx], pop1 = pop?.[idx];
    if (!(pop0 > 0 && pop1 > 0)) return null;
    r0 /= pop0; r1 /= pop1;
   }
   return r0 > 0 ? ((r1 / r0) - 1) * 100 : null;
  });
 }

 // CAGR usando o primeiro e último pontos válidos dentro da janela selecionada
 function calcularCagr(arrNom, anos, pop, idxs, metrica){
  const validos = idxs.filter(i => {
   const v = aplicarMetrica(arrNom[i], anos[i], pop?.[i], { metrica, base100: false });
   return Number.isFinite(v) && v > 0;
  });
  if (validos.length < 2) return null;
  const i0 = validos[0], i1 = validos.at(-1);
  const dt = anos[i1] - anos[i0];
  if (dt <= 0) return null;
  const v0 = aplicarMetrica(arrNom[i0], anos[i0], pop?.[i0], { metrica, base100: false });
  const v1 = aplicarMetrica(arrNom[i1], anos[i1], pop?.[i1], { metrica, base100: false });
  if (!(v0 > 0 && v1 > 0)) return null;
  return (Math.pow(v1 / v0, 1 / dt) - 1) * 100;
 }

 function calcularEscalaLimpa(minRaw, maxRaw, { forceZero = false, includeVal = null } = {}){
  let lo = minRaw, hi = maxRaw;
  if (forceZero){ lo = Math.min(0, lo); hi = Math.max(0, hi); }
  if (includeVal != null){ lo = Math.min(lo, includeVal); hi = Math.max(hi, includeVal); }
  if (hi <= lo){ hi = lo + (Math.abs(lo) * 0.2 || 10); }
  const bruto = (hi - lo) / 4;
  const ordem = Math.pow(10, Math.floor(Math.log10(bruto || 1)));
  const passo = ([1, 2, 2.5, 5, 10].find(m => m * ordem >= bruto) ?? 10) * ordem;
  const minY = Math.floor(lo / passo) * passo;
  const maxY = Math.max(minY + passo, Math.ceil(hi / passo) * passo);
  const ticks = [];
  for (let v = minY; v <= maxY + passo * 0.001; v += passo) ticks.push(Math.abs(v) < 1e-9 ? 0 : v);
  return { minY, maxY, ticks };
 }

 function desenharLegenda(hostEl, seriesDef, hiddenSet, onToggle){
  if (!hostEl) return;
  hostEl.innerHTML = seriesDef.map(s => {
   const off = hiddenSet.has(s.key);
   return '<button type="button" class="evo-legend-item' + (off ? ' is-off' : '') + '" style="--c:' + s.cor + '" data-k="' + escapeHTML(s.key) + '">' +
    '<i aria-hidden="true"></i><span>' + escapeHTML(s.label) + '</span></button>';
  }).join('');
  hostEl.onclick = e => {
   const btn = e.target.closest('[data-k]');
   if (!btn) return;
   const k = btn.dataset.k;
   if (hiddenSet.has(k)) hiddenSet.delete(k); else hiddenSet.add(k);
   onToggle();
  };
 }

 let evoTooltipEl = null;
 function obterEvoTooltip(){
  if (evoTooltipEl && document.body.contains(evoTooltipEl)) return evoTooltipEl;
  evoTooltipEl = document.createElement('div');
  evoTooltipEl.className = 'evo-tooltip';
  evoTooltipEl.setAttribute('role', 'tooltip');
  evoTooltipEl.hidden = true;
  document.body.appendChild(evoTooltipEl);
  return evoTooltipEl;
 }

 function esconderEvoTooltip(){
  if (evoTooltipEl) evoTooltipEl.hidden = true;
 }

 function posicionarEvoTooltip(ev, tip){
  const pad = 14;
  const w = tip.offsetWidth || 230;
  const h = tip.offsetHeight || 110;
  let left = ev.clientX + pad;
  let top = ev.clientY - h - 10;
  if (left + w > window.innerWidth - 10) left = Math.max(10, ev.clientX - w - pad);
  if (top < 10) top = Math.min(window.innerHeight - h - 10, ev.clientY + pad);
  tip.style.left = left.toFixed(0) + 'px';
  tip.style.top = top.toFixed(0) + 'px';
 }

 const evoSyncGroups = new Map();
 const evoSyncHooks = new Map();

 function clientParaSvgX(svg, clientX, clientY, W, H){
  try {
   const ctm = svg.getScreenCTM && svg.getScreenCTM();
   if (ctm){
    if (typeof DOMPoint !== 'undefined'){
     return new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse()).x;
    }
    if (typeof svg.createSVGPoint === 'function'){
     const pt = svg.createSVGPoint();
     pt.x = clientX; pt.y = clientY;
     return pt.matrixTransform(ctm.inverse()).x;
    }
   }
  } catch (_) {}
  // Fallback considerando preserveAspectRatio="xMidYMid meet"
  const rect = svg.getBoundingClientRect();
  if (!rect.width || !rect.height) return -1;
  const scale = Math.min(rect.width / W, rect.height / H);
  const drawW = W * scale;
  const offsetX = (rect.width - drawW) / 2;
  return (clientX - rect.left - offsetX) / scale;
 }

 function vincularInteracaoEvoSvg(svg, meta){
  if (!svg || !meta || !meta.anosSel?.length) return;
  const { W, H, padL, padR, padT, padB, anosSel, xAt, colunas } = meta;
  const grupo = meta.syncGroup || (svg.id?.startsWith('desp') ? 'despesa' : (svg.id?.startsWith('rec') ? 'receita' : null));
  const cursorLine = svg.querySelector('[data-evo-cursor]');
  let idxAtivo = -1;

  function aplicarDestaqueVisual(j){
   if (j < 0 || j >= anosSel.length){
    idxAtivo = -1;
    if (cursorLine) cursorLine.setAttribute('visibility', 'hidden');
    svg.querySelectorAll('[data-evo-col]').forEach(elCol => elCol.classList.remove('is-hover'));
    return;
   }
   if (idxAtivo !== j){
    idxAtivo = j;
    const cx = xAt(j);
    if (cursorLine){
     cursorLine.setAttribute('x1', cx.toFixed(1));
     cursorLine.setAttribute('x2', cx.toFixed(1));
     cursorLine.setAttribute('visibility', 'visible');
    }
    svg.querySelectorAll('[data-evo-col]').forEach(elCol => {
     elCol.classList.toggle('is-hover', Number(elCol.dataset.evoCol) === j);
    });
   }
  }

  function sincronizarGrupo(ano){
   if (!grupo) return;
   const mapa = evoSyncGroups.get(grupo);
   if (mapa){
    for (const [outroSvg, ctrl] of mapa.entries()){
     if (outroSvg === svg) continue;
     if (ano == null) ctrl.limparVisual();
     else ctrl.destacarAno(ano);
    }
   }
   const hook = evoSyncHooks.get(grupo);
   if (typeof hook === 'function') hook(ano);
  }

  function limparDestaque(){
   aplicarDestaqueVisual(-1);
   sincronizarGrupo(null);
   esconderEvoTooltip();
  }

  function ativarIndice(j, ev){
   if (j < 0 || j >= anosSel.length){ limparDestaque(); return; }
   const col = colunas[j];
   if (!col || !col.itens.length){ limparDestaque(); return; }

   aplicarDestaqueVisual(j);
   sincronizarGrupo(col.ano);

   const tip = obterEvoTooltip();
   const linhasHtml = col.itens.map(it =>
    '<div class="evo-tooltip-row">' +
     '<span class="evo-tooltip-lbl"><i style="background:' + it.cor + '"></i>' + escapeHTML(it.label) + '</span>' +
     '<b>' + escapeHTML(it.valFmt) + (it.extra ? '<small>' + escapeHTML(it.extra) + '</small>' : '') + '</b>' +
    '</div>'
   ).join('');
   const rodapeHtml = col.rodape
    ? '<div class="evo-tooltip-foot"><span>' + escapeHTML(col.rodape.label) + '</span><b>' + escapeHTML(col.rodape.valFmt) + '</b></div>'
    : '';
   tip.innerHTML =
    '<div class="evo-tooltip-head"><strong>' + escapeHTML(String(col.ano)) + '</strong>' +
    (col.subtitulo ? '<span>' + escapeHTML(col.subtitulo) + '</span>' : '') + '</div>' +
    '<div class="evo-tooltip-body">' + linhasHtml + '</div>' + rodapeHtml;
   tip.hidden = false;
   posicionarEvoTooltip(ev, tip);
  }

  function indicePorEvento(ev){
   const xSvg = clientParaSvgX(svg, ev.clientX, ev.clientY, W, H);
   if (!Number.isFinite(xSvg) || xSvg < padL - 12 || xSvg > W - padR + 12) return -1;
   if (meta.modo === 'band'){
    const step = (W - padL - padR) / anosSel.length;
    return Math.max(0, Math.min(anosSel.length - 1, Math.floor((xSvg - padL) / step)));
   }
   if (anosSel.length === 1) return 0;
   const frac = Math.max(0, Math.min(1, (xSvg - padL) / (W - padL - padR)));
   return Math.round(frac * (anosSel.length - 1));
  }

  if (grupo){
   if (!evoSyncGroups.has(grupo)) evoSyncGroups.set(grupo, new Map());
   evoSyncGroups.get(grupo).set(svg, {
    destacarAno: ano => aplicarDestaqueVisual(anosSel.indexOf(ano)),
    limparVisual: () => aplicarDestaqueVisual(-1)
   });
  }

  svg.onpointermove = ev => {
   const j = indicePorEvento(ev);
   ativarIndice(j, ev);
  };
  svg.onpointerdown = ev => {
   const j = indicePorEvento(ev);
   ativarIndice(j, ev);
  };
  svg.onpointerleave = limparDestaque;
 }

 function desenharBarrasEmpilhadas(svg, anosSel, seriesAtivas, st, benchLine=null){
  if (!svg) return;
  const W = 820, H = 245, padL = 58, padR = 18, padT = 16, padB = 28;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const totais = anosSel.map((_, j) => seriesAtivas.reduce((s, sr) => s + Math.max(0, sr.vals[j] || 0), 0));
  const benchVals = (benchLine?.vals || []).filter(Number.isFinite);
  if (!totais.some(v => v > 0) && !benchVals.length){
   svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
   svg.innerHTML = '<text x="50%" y="50%" text-anchor="middle">Sem dados disponíveis para o recorte selecionado.</text>';
   return;
  }
  const { minY, maxY, ticks } = calcularEscalaLimpa(0, Math.max(0.01, ...totais, ...benchVals), { forceZero: true });
  const yPos = v => padT + plotH - ((v - minY) / (maxY - minY)) * plotH;
  const stepX = plotW / Math.max(1, anosSel.length);
  const barW = Math.min(48, Math.max(14, stepX * 0.52));
  const stMoeda = { ...st, base100: false };

  let out = '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="transparent"/>';
  for (const v of ticks){
   const yy = yPos(v);
   out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="#E3D5BE"/>';
   out += '<text x="' + (padL - 8) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end">' + fmtEixo(v, stMoeda) + '</text>';
  }
  out += '<line data-evo-cursor y1="' + padT + '" y2="' + (padT + plotH) + '" stroke="#5E4B3C" stroke-width="1.2" stroke-dasharray="3 3" visibility="hidden"/>';

  const colunas = [];
  anosSel.forEach((ano, j) => {
   const cx = padL + stepX * (j + 0.5);
   const totAno = totais[j] || 0;
   const itensCol = [];
   let acum = 0;
   for (const sr of seriesAtivas){
    const raw = sr.vals[j];
    const val = Math.max(0, raw || 0);
    if (Number.isFinite(raw)){
     const share = totAno > 0 ? (100 * val / totAno) : 0;
     itensCol.push({
      label: sr.label,
      cor: sr.cor,
      valFmt: fmtValor(raw, stMoeda),
      extra: totAno > 0 ? (' (' + nf(share, 1) + '%)') : ''
     });
    }
    if (!val) continue;
    const yTop = yPos(acum + val), yBot = yPos(acum);
    const h = Math.max(1, yBot - yTop);
    out += '<rect data-evo-col="' + j + '" class="evo-bar-seg" x="' + (cx - barW / 2).toFixed(1) + '" y="' + yTop.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="3" fill="' + sr.cor + '"/>';
    acum += val;
   }
   if (benchLine && Number.isFinite(benchLine.vals[j])){
    itensCol.push({
     label: benchLine.label,
     cor: '#5E4B3C',
     valFmt: fmtValor(benchLine.vals[j], stMoeda),
     extra: ''
    });
   }
   colunas.push({
    ano,
    subtitulo: 'Composição do exercício',
    itens: itensCol,
    rodape: seriesAtivas.length > 1 ? { label: 'Total selecionado', valFmt: fmtValor(totAno, stMoeda) } : null
   });
   out += '<text x="' + cx.toFixed(1) + '" y="' + (H - 7) + '" text-anchor="middle">' + ano + '</text>';
  });

  if (benchLine && benchVals.length){
   let d = '', ligado = false;
   benchLine.vals.forEach((v, j) => {
    if (!Number.isFinite(v)){ ligado = false; return; }
    const cx = padL + stepX * (j + 0.5);
    d += (ligado ? 'L' : 'M') + cx.toFixed(1) + ' ' + yPos(v).toFixed(1) + ' ';
    ligado = true;
   });
   if (d) out += '<path d="' + d + '" fill="none" stroke="#5E4B3C" stroke-width="2" stroke-dasharray="5 4"/>';
   benchLine.vals.forEach((v, j) => {
    if (!Number.isFinite(v)) return;
    const cx = padL + stepX * (j + 0.5);
    out += '<circle data-evo-col="' + j + '" class="evo-pt" cx="' + cx.toFixed(1) + '" cy="' + yPos(v).toFixed(1) + '" r="3.4" fill="#FFFFFF" stroke="#5E4B3C" stroke-width="1.8"/>';
   });
  }
  out += '<rect data-evo-hit x="' + padL + '" y="' + padT + '" width="' + plotW + '" height="' + plotH + '" fill="transparent" style="cursor:crosshair"/>';
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  svg.innerHTML = out;
  vincularInteracaoEvoSvg(svg, {
   W, H, padL, padR, padT, padB, anosSel, modo: 'band',
   xAt: j => padL + stepX * (j + 0.5),
   colunas
  });
 }

 function desenharLinhas(svg, anosSel, seriesAtivas, st, isPercentual=false, refLineVal=null){
  if (!svg) return;
  const W = 820, H = 245, padL = 58, padR = 20, padT = 16, padB = 28;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const todos = seriesAtivas.flatMap(sr => sr.vals.filter(Number.isFinite));
  if (!todos.length){
   svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
   svg.innerHTML = '<text x="50%" y="50%" text-anchor="middle">Sem dados suficientes para o recorte selecionado.</text>';
   return;
  }
  const forceZero = !isPercentual && !st.base100;
  const { minY, maxY, ticks } = calcularEscalaLimpa(
   Math.min(...todos),
   Math.max(...todos),
   { forceZero, includeVal: isPercentual ? 0 : refLineVal }
  );

  const xPos = j => anosSel.length > 1 ? padL + (j / (anosSel.length - 1)) * plotW : padL + plotW / 2;
  const yPos = v => padT + plotH - ((v - minY) / (maxY - minY)) * plotH;

  let out = '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="transparent"/>';
  for (const v of ticks){
   const yy = yPos(v);
   out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="#E3D5BE"/>';
   const lbl = isPercentual ? ((v > 0.05 ? '+' : '') + nf(v, 0) + '%') : fmtEixo(v, st);
   out += '<text x="' + (padL - 8) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end">' + lbl + '</text>';
  }
  const linhaRef = isPercentual ? 0 : (refLineVal != null ? refLineVal : (minY < 0 && maxY > 0 ? 0 : null));
  if (linhaRef != null && linhaRef >= minY && linhaRef <= maxY){
   const yr = yPos(linhaRef);
   out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yr.toFixed(1) + '" y2="' + yr.toFixed(1) + '" stroke="#5E4B3C" stroke-dasharray="4 3"/>';
  }
  out += '<line data-evo-cursor y1="' + padT + '" y2="' + (padT + plotH) + '" stroke="#5E4B3C" stroke-width="1.25" stroke-dasharray="3 3" visibility="hidden"/>';

  anosSel.forEach((ano, j) => {
   out += '<text x="' + xPos(j).toFixed(1) + '" y="' + (H - 7) + '" text-anchor="middle">' + ano + '</text>';
  });

  for (const sr of seriesAtivas){
   let d = '', ligado = false;
   sr.vals.forEach((v, j) => {
    if (!Number.isFinite(v)){ ligado = false; return; }
    d += (ligado ? 'L' : 'M') + xPos(j).toFixed(1) + ' ' + yPos(v).toFixed(1) + ' ';
    ligado = true;
   });
   if (d){
    out += '<path d="' + d + '" fill="none" stroke="' + sr.cor + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>';
   }
   sr.vals.forEach((v, j) => {
    if (!Number.isFinite(v)) return;
    out += '<circle data-evo-col="' + j + '" class="evo-pt" cx="' + xPos(j).toFixed(1) + '" cy="' + yPos(v).toFixed(1) + '" r="3.8" fill="' + sr.cor + '" stroke="#FFFFFF" stroke-width="1.5"/>';
   });
  }

  const colunas = anosSel.map((ano, j) => {
   const itens = [];
   for (const sr of seriesAtivas){
    const v = sr.vals[j];
    if (!Number.isFinite(v)) continue;
    const valTxt = isPercentual ? ((v > 0.05 ? '+' : v < -0.05 ? '−' : '') + nf(Math.abs(v), 1) + '%') : fmtValor(v, st);
    itens.push({ label: sr.label, cor: sr.cor, valFmt: valTxt, extra: '', _raw: v });
   }
   itens.sort((a, b) => b._raw - a._raw);
   const subtitulo = isPercentual ? 'Variação real anual' : (st.base100 ? 'Índice Base 100' : 'Valores no exercício');
   return { ano, subtitulo, itens, rodape: null };
  });

  out += '<rect data-evo-hit x="' + (padL - 8) + '" y="' + padT + '" width="' + (plotW + 16) + '" height="' + plotH + '" fill="transparent" style="cursor:crosshair"/>';
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  svg.innerHTML = out;
  vincularInteracaoEvoSvg(svg, {
   W, H, padL, padR, padT, padB, anosSel, modo: 'point',
   xAt: xPos,
   colunas
  });
 }

 // Gráfico combinado (Barras para Poupança Corrente com suporte a negativo + Linha para Investimentos)
 function desenharComboPoupancaInvestimento(svg, anosSel, poupSerie, invSerie, st){
  if (!svg) return;
  const W = 820, H = 245, padL = 58, padR = 20, padT = 16, padB = 28;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const todos = [...(poupSerie ? poupSerie.vals : []), ...(invSerie ? invSerie.vals : [])].filter(Number.isFinite);
  if (!todos.length){
   svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
   svg.innerHTML = '<text x="50%" y="50%" text-anchor="middle">Sem dados disponíveis para o recorte selecionado.</text>';
   return;
  }
  const stMoeda = { ...st, base100: false };
  const { minY, maxY, ticks } = calcularEscalaLimpa(Math.min(...todos), Math.max(...todos), { forceZero: true, includeVal: 0 });
  const yPos = v => padT + plotH - ((v - minY) / (maxY - minY)) * plotH;
  const stepX = plotW / Math.max(1, anosSel.length);
  const barW = Math.min(44, Math.max(14, stepX * 0.46));
  const y0 = yPos(0);

  let out = '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="transparent"/>';
  for (const v of ticks){
   const yy = yPos(v);
   out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="#E3D5BE"/>';
   out += '<text x="' + (padL - 8) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end">' + fmtEixo(v, stMoeda) + '</text>';
  }
  if (minY < 0 && maxY > 0){
   out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + y0.toFixed(1) + '" y2="' + y0.toFixed(1) + '" stroke="#5E4B3C" stroke-dasharray="4 3"/>';
  }
  out += '<line data-evo-cursor y1="' + padT + '" y2="' + (padT + plotH) + '" stroke="#5E4B3C" stroke-width="1.25" stroke-dasharray="3 3" visibility="hidden"/>';

  if (poupSerie){
   anosSel.forEach((ano, j) => {
    const val = poupSerie.vals[j];
    if (!Number.isFinite(val)) return;
    const cx = padL + stepX * (j + 0.5);
    const yv = yPos(val);
    const yTop = Math.min(yv, y0), h = Math.max(1.5, Math.abs(yv - y0));
    const cor = val >= 0 ? poupSerie.cor : '#D94624';
    out += '<rect data-evo-col="' + j + '" class="evo-bar-seg" x="' + (cx - barW / 2).toFixed(1) + '" y="' + yTop.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="3" fill="' + cor + '" fill-opacity="0.88"/>';
   });
  }
  if (invSerie){
   let d = '', ligado = false;
   invSerie.vals.forEach((v, j) => {
    if (!Number.isFinite(v)){ ligado = false; return; }
    const cx = padL + stepX * (j + 0.5);
    d += (ligado ? 'L' : 'M') + cx.toFixed(1) + ' ' + yPos(v).toFixed(1) + ' ';
    ligado = true;
   });
   if (d) out += '<path d="' + d + '" fill="none" stroke="' + invSerie.cor + '" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>';
   invSerie.vals.forEach((v, j) => {
    if (!Number.isFinite(v)) return;
    const cx = padL + stepX * (j + 0.5);
    out += '<circle data-evo-col="' + j + '" class="evo-pt" cx="' + cx.toFixed(1) + '" cy="' + yPos(v).toFixed(1) + '" r="4" fill="' + invSerie.cor + '" stroke="#FFFFFF" stroke-width="1.5"/>';
   });
  }
  anosSel.forEach((ano, j) => {
   const cx = padL + stepX * (j + 0.5);
   out += '<text x="' + cx.toFixed(1) + '" y="' + (H - 7) + '" text-anchor="middle">' + ano + '</text>';
  });

  const colunas = anosSel.map((ano, j) => {
   const itens = [];
   const vp = poupSerie?.vals[j];
   const vi = invSerie?.vals[j];
   if (Number.isFinite(vp)){
    itens.push({
     label: poupSerie.label,
     cor: vp >= 0 ? poupSerie.cor : '#D94624',
     valFmt: fmtValor(vp, stMoeda),
     extra: ''
    });
   }
   if (Number.isFinite(vi)){
    itens.push({
     label: invSerie.label,
     cor: invSerie.cor,
     valFmt: fmtValor(vi, stMoeda),
     extra: ''
    });
   }
   const rodape = (Number.isFinite(vp) && Number.isFinite(vi))
    ? { label: 'Saldo após investimentos', valFmt: fmtValor(vp - vi, stMoeda) }
    : null;
   return { ano, subtitulo: 'Poupança vs. Investimento', itens, rodape };
  });

  out += '<rect data-evo-hit x="' + padL + '" y="' + padT + '" width="' + plotW + '" height="' + plotH + '" fill="transparent" style="cursor:crosshair"/>';
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  svg.innerHTML = out;
  vincularInteracaoEvoSvg(svg, {
   W, H, padL, padR, padT, padB, anosSel, modo: 'band',
   xAt: j => padL + stepX * (j + 0.5),
   colunas
  });
 }

 function renderBarrasHorizontais(hostEl, itens){
  if (!hostEl) return;
  const maxV = Math.max(1e-9, ...itens.map(x => Math.max(0, x.val || 0)));
  hostEl.innerHTML = itens.map(it => {
   const v = Math.max(0, it.val || 0);
   const w = v > 0 ? Math.max(2, Math.min(100, (100 * v) / maxV)) : 0;
   const textoTip = it.tip || (it.label + ': ' + it.fmt);
   return '<div class="evo-hbar-row" data-evo-hbar-tip="' + escapeHTML(textoTip) + '" title="' + escapeHTML(textoTip) + '">' +
    '<span class="evo-hbar-lbl">' + escapeHTML(it.label) + '</span>' +
    '<div class="evo-hbar-track"><div class="evo-hbar-fill" style="width:' + w.toFixed(1) + '%;background:' + it.cor + '"></div></div>' +
    '<span class="evo-hbar-val">' + escapeHTML(it.fmt) + '</span>' +
   '</div>';
  }).join('');

  hostEl.onpointermove = ev => {
   const row = ev.target.closest('[data-evo-hbar-tip]');
   if (!row){ esconderEvoTooltip(); return; }
   const lbl = row.querySelector('.evo-hbar-lbl')?.textContent || '';
   const val = row.querySelector('.evo-hbar-val')?.textContent || '';
   const cor = row.querySelector('.evo-hbar-fill')?.style.background || '#008A5B';
   const fullTip = row.dataset.evoHbarTip || '';
   const extra = fullTip.includes('(') ? fullTip.slice(fullTip.indexOf(': ') + 2) : val;
   const tip = obterEvoTooltip();
   tip.innerHTML =
    '<div class="evo-tooltip-head"><strong>' + escapeHTML(lbl) + '</strong></div>' +
    '<div class="evo-tooltip-body"><div class="evo-tooltip-row">' +
     '<span class="evo-tooltip-lbl"><i style="background:' + cor + '"></i>Valor no exercício</span>' +
     '<b>' + escapeHTML(extra || val) + '</b>' +
    '</div></div>';
   tip.hidden = false;
   posicionarEvoTooltip(ev, tip);
  };
  hostEl.onpointerleave = esconderEvoTooltip;
 }

 async function renderReceita(){
  const seq = ++reqSeqRec;
  const st = state.receita;
  const [doc, benchMap, fpNac] = await Promise.all([carregarDados('receita'), carregarBenchmarks(), carregarFpNacional()]);
  if (seq !== reqSeqRec) return;

  const p = doc.payload_json;
  const idxs = filtrarIndices(p.anos, st.janela);
  if (!idxs.length){
   el('recDiagTexto').textContent = 'Série histórica de receitas indisponível para ' + municipio.nome + '.';
   return;
  }
  const anosSel = idxs.map(i => p.anos[i]);
  const lastIdx = idxs.at(-1);
  const lastAno = p.anos[lastIdx];

  const est = p.estrutura || {};
  const rcNom = p.anos.map((_, i) => {
   if (Number.isFinite(est.receita_corrente_total?.[i]) && est.receita_corrente_total[i] > 0) return est.receita_corrente_total[i];
   const soma = (est.tributaria_propria?.[i] || 0) + (est.transferencias_correntes?.[i] || 0) + (est.outras_correntes?.[i] || 0) - Math.abs(est.deducoes_fundeb?.[i] || 0);
   return soma > 0 ? soma : null;
  });
  const tribNom = est.tributaria_propria || [];
  const issNom = p.tributos_proprios?.iss || [];
  const icmsNom = p.transferencias?.cota_icms_bruta || [];

  const stTotal = { metrica: st.metrica === 'nominal' ? 'nominal' : 'real', base100: false };
  const rcAtual = aplicarMetrica(rcNom[lastIdx], lastAno, p.pop[lastIdx], stTotal);
  const cagr = calcularCagr(rcNom, p.anos, p.pop, idxs, st.metrica);
  const cagrSuf = st.metrica === 'nominal' ? 'nominal' : (st.metrica === 'percapita' ? 'real per capita' : 'real');

  const stPc = { metrica: 'percapita', base100: false };
  const pcAtual = (rcNom[lastIdx] != null && p.pop[lastIdx] > 0)
   ? (st.metrica === 'nominal' ? (rcNom[lastIdx] * 1e6) / p.pop[lastIdx] : aplicarMetrica(rcNom[lastIdx], lastAno, p.pop[lastIdx], stPc))
   : null;
  const benchSerie = obterSerieBenchmarkPerCapita(benchMap, 'receita', st.bench, doc, anosSel, st.metrica, fpNac);
  const benchPc = benchSerie.at(-1);
  const diffBenchPct = (pcAtual != null && benchPc > 0) ? ((pcAtual / benchPc) - 1) * 100 : null;

  const autonomia = rcNom[lastIdx] > 0 && tribNom[lastIdx] != null ? Math.min(1, Math.max(0, tribNom[lastIdx] / rcNom[lastIdx])) : null;
  const somaExp = (issNom[lastIdx] ?? 0) + (icmsNom[lastIdx] ?? 0);
  const exposicao = rcNom[lastIdx] > 0 && (issNom[lastIdx] != null || icmsNom[lastIdx] != null) ? Math.min(1, Math.max(0, somaExp / rcNom[lastIdx])) : null;

  el('recKpi1Lbl').textContent = 'Receita Corrente (' + lastAno + ')';
  el('recKpi1Val').textContent = fmtValor(rcAtual, stTotal);
  el('recKpi1Sub').textContent = cagr != null ? ((cagr >= 0 ? '+' : '') + nf(cagr, 1) + '% a.a. ' + cagrSuf + ' (' + anosSel[0] + '–' + lastAno + ')') : 'Série histórica';
  el('recKpi2Val').textContent = pcAtual != null ? ('R$ ' + nf(pcAtual, 0) + '/hab') : '—';
  if (diffBenchPct != null){
   el('recKpi2Sub').textContent = (diffBenchPct >= 0 ? '+' : '') + nf(diffBenchPct, 1) + '% vs. ' + (st.bench === 'uf' ? ('mediana ' + (doc.uf || 'UF')) : 'mesmo porte');
  } else {
   el('recKpi2Sub').textContent = st.bench === 'none' ? 'Sem benchmark' : ('Ref. ' + (st.bench === 'uf' ? (doc.uf || 'UF') : 'Porte IBGE') + ' indisponível');
  }
  el('recKpi3Val').textContent = autonomia != null ? pct(autonomia, 1) : '—';
  el('recKpi4Val').textContent = exposicao != null ? pct(exposicao, 1) : '—';

  el('recDiagTexto').textContent =
   municipio.nome + ' apresenta ' + (autonomia != null ? pct(autonomia, 1) : '—') + ' de autonomia tributária própria em ' + lastAno +
   ' e ' + (exposicao != null ? pct(exposicao, 1) : '—') + ' de exposição combinada de ISS e ICMS sobre a receita corrente.';

  // Seção 2: Estrutura da Receita
  const def2 = [
   { key: 'tributaria_propria', label: 'Tributária Própria', cor: '#008A5B' },
   { key: 'transferencias_correntes', label: 'Transferências Correntes', cor: '#0C1530' },
   { key: 'outras_correntes', label: 'Outras Correntes', cor: '#D94624' },
   { key: 'receitas_capital', label: 'Capital', cor: '#0284C7' }
  ];
  desenharLegenda(el('recLegenda2'), def2, st.hidden2, renderReceita);
  const sub2 = el('recEstSub');

  if (st.modo2 === 'linhas'){
   const isPc = st.metrica === 'percapita';
   if (sub2) sub2.textContent = isPc ? 'Variação real anual per capita (% descontando IPCA e população)' : 'Variação real anual por grupo (% descontando o IPCA do exercício)';
   const ativas2 = def2.filter(s => !st.hidden2.has(s.key)).map(s => ({
    ...s, vals: taxaCrescimentoRealAnual(est[s.key] || [], p.anos, p.pop, idxs, isPc)
   }));
   desenharLinhas(el('recSvg2'), anosSel, ativas2, st, true, 0);
  } else if (st.base100){
   if (sub2) sub2.textContent = 'Índice Base 100 (' + anosSel[0] + ' = 100) · evolução comparativa por grupo';
   const ativas2 = def2.filter(s => !st.hidden2.has(s.key)).map(s => {
    const conv = idxs.map(i => aplicarMetrica(est[s.key]?.[i], p.anos[i], p.pop[i], { ...st, base100: false }));
    return { ...s, vals: toBase100(conv) };
   });
   desenharLinhas(el('recSvg2'), anosSel, ativas2, st, false, 100);
  } else {
   const unidSub = st.metrica === 'percapita' ? 'R$/hab (preços dez/2026)' : (st.metrica === 'nominal' ? 'R$ correntes (nominais)' : 'R$ constantes (dez/2026)');
   if (sub2) sub2.textContent = 'Composição anual em ' + unidSub;
   const ativas2 = def2.filter(s => !st.hidden2.has(s.key)).map(s => ({
    ...s, vals: idxs.map(i => aplicarMetrica(est[s.key]?.[i], p.anos[i], p.pop[i], { ...st, base100: false }))
   }));
   const benchLine = (st.metrica === 'percapita' && st.bench !== 'none')
    ? { label: st.bench === 'uf' ? ('Mediana ' + (doc.uf || 'UF')) : 'Mediana mesmo porte', vals: benchSerie }
    : null;
   desenharBarrasEmpilhadas(el('recSvg2'), anosSel, ativas2, st, benchLine);
  }

  // Seção 3: Raio-X dos Tributos Próprios
  const def3 = [
   { key: 'iss', label: 'ISS', cor: '#008A5B' },
   { key: 'iptu', label: 'IPTU', cor: '#1D4ED8' },
   { key: 'itbi', label: 'ITBI', cor: '#D94624' },
   { key: 'irrf', label: 'IRRF', cor: '#D97706' }
  ];
  desenharLegenda(el('recLegenda3'), def3, st.hidden3, renderReceita);
  const ativas3 = def3.filter(s => !st.hidden3.has(s.key)).map(s => {
   const arrRaw = p.tributos_proprios?.[s.key] || [];
   const conv = idxs.map(i => aplicarMetrica(arrRaw[i], p.anos[i], p.pop[i], { ...st, base100: false }));
   return { ...s, vals: st.base100 ? toBase100(conv) : conv };
  });
  desenharLinhas(el('recSvg3'), anosSel, ativas3, st, false, st.base100 ? 100 : null);

  // Seção 4: Transferências Intergovernamentais
  el('recAnoTransfLbl').textContent = 'Exercício ' + lastAno;
  const tr = p.transferencias || {};
  const itensTransf = [
   { label: 'Cota ICMS', raw: tr.cota_icms_bruta?.[lastIdx] ?? 0, cor: '#1D4ED8' },
   { label: 'Fundeb', raw: tr.fundeb_recebido?.[lastIdx] ?? 0, cor: '#008A5B' },
   { label: 'FPM', raw: tr.fpm?.[lastIdx] ?? 0, cor: '#0284C7' },
   { label: 'SUS / FNAS', raw: tr.sus_fnas?.[lastIdx] ?? 0, cor: '#D94624' },
   { label: 'IPVA', raw: tr.ipva?.[lastIdx] ?? 0, cor: '#D97706' }
  ].map(it => {
   const v = aplicarMetrica(it.raw, lastAno, p.pop[lastIdx], { ...st, base100: false });
   return { ...it, val: v, fmt: fmtValor(v, { ...st, base100: false }) };
  }).sort((a, b) => (b.val || 0) - (a.val || 0));
  renderBarrasHorizontais(el('recTransfList'), itensTransf);

  // Seção 5: Análise da Receita Per Capita (2025) · Dispersão por Bolhas + Posição
  renderReceitaPerCapita2025(fpNac);
 }

 async function renderDespesa(){
  const seq = ++reqSeqDesp;
  const st = state.despesa;
  const [doc, docRec, benchMap, fpNac] = await Promise.all([
   carregarDados('despesa'),
   carregarDados('receita'),
   carregarBenchmarks(),
   carregarFpNacional()
  ]);
  if (seq !== reqSeqDesp) return;

  const p = doc.payload_json;
  const idxs = filtrarIndices(p.anos, st.janela);
  if (!idxs.length){
   el('despDiagTexto').textContent = 'Série histórica de despesas indisponível para ' + municipio.nome + '.';
   return;
  }
  const anosSel = idxs.map(i => p.anos[i]);
  const lastIdx = idxs.at(-1);
  const lastAno = p.anos[lastIdx];

  const nat = p.natureza_gnd || {};
  const p31 = nat.pessoal_3_1 || [];
  const c33 = nat.custeio_3_3 || [];
  const inv = nat.investimentos_4_4 || [];
  const div = nat.divida_3_2_4_6 || [];
  const jur32 = nat.juros_3_2 || [];
  const outDesp = nat.outras_despesas || [];

  const totNom = p.anos.map((_, i) => {
   if (Number.isFinite(nat.despesa_liquidada_total?.[i]) && nat.despesa_liquidada_total[i] > 0) return nat.despesa_liquidada_total[i];
   const soma = (p31[i] || 0) + (c33[i] || 0) + (inv[i] || 0) + (div[i] || 0) + (outDesp[i] || 0);
   return soma > 0 ? soma : null;
  });
  // Despesa Corrente (EC 109): exclui Amortização (GND 4.6)
  const dcNom = p.anos.map((_, i) => {
   if (Number.isFinite(nat.despesa_corrente_total?.[i]) && nat.despesa_corrente_total[i] > 0) return nat.despesa_corrente_total[i];
   const j = Number.isFinite(jur32[i]) ? jur32[i] : ((div[i] || 0) * 0.35);
   const soma = (p31[i] || 0) + (c33[i] || 0) + j;
   return soma > 0 ? soma : null;
  });
  // Mapa de Receita Corrente sincronizado com a aba Evolução da Receita
  const rcPorAnoRec = new Map();
  const pRec = docRec?.payload_json;
  if (pRec && Array.isArray(pRec.anos)){
   const estRec = pRec.estrutura || {};
   pRec.anos.forEach((anoR, i) => {
    const vTot = Number(estRec.receita_corrente_total?.[i]);
    const vSoma = (Number(estRec.tributaria_propria?.[i]) || 0) + (Number(estRec.transferencias_correntes?.[i]) || 0) + (Number(estRec.outras_correntes?.[i]) || 0);
    const val = (Number.isFinite(vTot) && vTot > 0) ? vTot : (vSoma > 0 ? vSoma : null);
    if (val != null) rcPorAnoRec.set(Number(anoR), val);
   });
  }
  const rcRef = p.anos.map((ano, i) => {
   const rcSync = rcPorAnoRec.get(Number(ano));
   if (Number.isFinite(p.receita_corrente_ref?.[i]) && p.receita_corrente_ref[i] > 0) return p.receita_corrente_ref[i];
   if (Number.isFinite(rcSync) && rcSync > 0) return rcSync;
   if (Number.isFinite(p.poupanca_corrente?.[i]) && dcNom[i] != null) return p.poupanca_corrente[i] + dcNom[i];
   return totNom[i];
  });

  const stTotal = { metrica: st.metrica === 'nominal' ? 'nominal' : 'real', base100: false };
  const despAtual = aplicarMetrica(totNom[lastIdx], lastAno, p.pop[lastIdx], stTotal);
  const cagr = calcularCagr(totNom, p.anos, p.pop, idxs, st.metrica);
  const cagrSuf = st.metrica === 'nominal' ? 'nominal' : (st.metrica === 'percapita' ? 'real per capita' : 'real');

  const stPc = { metrica: 'percapita', base100: false };
  const pcAtual = (totNom[lastIdx] != null && p.pop[lastIdx] > 0)
   ? (st.metrica === 'nominal' ? (totNom[lastIdx] * 1e6) / p.pop[lastIdx] : aplicarMetrica(totNom[lastIdx], lastAno, p.pop[lastIdx], stPc))
   : null;
  const benchSerie = obterSerieBenchmarkPerCapita(benchMap, 'despesa', st.bench, doc, anosSel, st.metrica, fpNac);
  const benchPc = benchSerie.at(-1);
  const diffBenchPct = (pcAtual != null && benchPc > 0) ? ((pcAtual / benchPc) - 1) * 100 : null;

  const taxaInv = rcRef[lastIdx] > 0 && inv[lastIdx] != null ? inv[lastIdx] / rcRef[lastIdx] : null;
  const relDcRc = rcRef[lastIdx] > 0 && dcNom[lastIdx] != null ? dcNom[lastIdx] / rcRef[lastIdx] : null;

  el('despKpi1Lbl').textContent = 'Despesa Liquidada (' + lastAno + ')';
  el('despKpi1Val').textContent = fmtValor(despAtual, stTotal);
  el('despKpi1Sub').textContent = cagr != null ? ((cagr >= 0 ? '+' : '') + nf(cagr, 1) + '% a.a. ' + cagrSuf + ' (' + anosSel[0] + '–' + lastAno + ')') : 'Série histórica';
  el('despKpi2Val').textContent = pcAtual != null ? ('R$ ' + nf(pcAtual, 0) + '/hab') : '—';
  if (diffBenchPct != null){
   el('despKpi2Sub').textContent = (diffBenchPct >= 0 ? '+' : '') + nf(diffBenchPct, 1) + '% vs. ' + (st.bench === 'uf' ? ('mediana ' + (doc.uf || 'UF')) : 'mesmo porte');
  } else {
   el('despKpi2Sub').textContent = st.bench === 'none' ? 'Sem benchmark' : ('Ref. ' + (st.bench === 'uf' ? (doc.uf || 'UF') : 'Porte IBGE') + ' indisponível');
  }
  el('despKpi3Val').textContent = taxaInv != null ? pct(taxaInv, 1) : '—';

  const kpi4El = el('despKpi4Val');
  kpi4El.textContent = relDcRc != null ? pct(relDcRc, 1) : '—';
  kpi4El.classList.toggle('is-warn', relDcRc != null && relDcRc >= 0.85 && relDcRc < 0.95);
  kpi4El.classList.toggle('is-alert', relDcRc != null && relDcRc >= 0.95);

  el('despDiagTexto').textContent =
   'Despesa liquidada de ' + municipio.nome + ' em ' + lastAno + ': relação DC/RC de ' +
   (relDcRc != null ? pct(relDcRc, 1) : '—') + ' (gatilhos EC 109 em 85% e 95%) e capacidade de investimento em ' +
   (taxaInv != null ? pct(taxaInv, 1) : '—') + ' da receita corrente.';

  // Sincronização ano a ano das séries compartilhadas entre itens 2, 3 e 4
  const invSinc = p.anos.map((_, i) => {
   const vNat = inv[i];
   if (vNat != null && Number.isFinite(Number(vNat))) return Number(vNat);
   const vDir = p.investimentos_serie?.[i];
   return (vDir != null && Number.isFinite(Number(vDir))) ? Number(vDir) : null;
  });
  const divSinc = p.anos.map((_, i) => {
   const vDiv = div[i];
   if (vDiv != null && Number.isFinite(Number(vDiv))) return Number(vDiv);
   const j = Number.isFinite(Number(jur32[i])) ? Number(jur32[i]) : 0;
   const am = Number.isFinite(Number(nat.amortizacao_4_6?.[i])) ? Number(nat.amortizacao_4_6[i]) : 0;
   return (j + am) > 0 ? (j + am) : null;
  });
  const natSinc = {
   ...nat,
   investimentos_4_4: invSinc,
   divida_3_2_4_6: divSinc
  };

  // Seção 2: Rigidez por Natureza
  const def2 = [
   { key: 'pessoal_3_1', label: 'Pessoal e Encargos (3.1)', cor: '#0C1530' },
   { key: 'custeio_3_3', label: 'Custeio / Outras Correntes (3.3)', cor: '#008A5B' },
   { key: 'investimentos_4_4', label: 'Investimentos (4.4)', cor: '#0284C7' },
   { key: 'divida_3_2_4_6', label: 'Dívida (3.2 + 4.6)', cor: '#D94624' }
  ];
  if (idxs.some(i => Number.isFinite(Number(outDesp[i])) && Number(outDesp[i]) > 0.01)){
   def2.push({ key: 'outras_despesas', label: 'Outras Despesas', cor: '#C48B58' });
  }
  desenharLegenda(el('despLegenda2'), def2, st.hidden2, renderDespesa);
  const sub2 = el('despNatSub');

  if (st.modo2 === 'linhas'){
   const isPc = st.metrica === 'percapita';
   if (sub2) sub2.textContent = isPc ? 'Variação real anual per capita (% descontando IPCA e população)' : 'Variação real anual por grupo (% descontando o IPCA do exercício)';
   const ativas2 = def2.filter(s => !st.hidden2.has(s.key)).map(s => ({
    ...s, vals: taxaCrescimentoRealAnual(natSinc[s.key] || [], p.anos, p.pop, idxs, isPc)
   }));
   desenharLinhas(el('despSvg2'), anosSel, ativas2, st, true, 0);
  } else if (st.base100){
   if (sub2) sub2.textContent = 'Índice Base 100 (' + anosSel[0] + ' = 100) · evolução comparativa por natureza';
   const ativas2 = def2.filter(s => !st.hidden2.has(s.key)).map(s => {
    const conv = idxs.map(i => aplicarMetrica(natSinc[s.key]?.[i], p.anos[i], p.pop[i], { ...st, base100: false }));
    return { ...s, vals: toBase100(conv) };
   });
   desenharLinhas(el('despSvg2'), anosSel, ativas2, st, false, 100);
  } else {
   const unidSub = st.metrica === 'percapita' ? 'R$/hab (preços dez/2026)' : (st.metrica === 'nominal' ? 'R$ correntes (nominais)' : 'R$ constantes (dez/2026)');
   if (sub2) sub2.textContent = 'Composição anual em ' + unidSub;
   const ativas2 = def2.filter(s => !st.hidden2.has(s.key)).map(s => ({
    ...s, vals: idxs.map(i => aplicarMetrica(natSinc[s.key]?.[i], p.anos[i], p.pop[i], { ...st, base100: false }))
   }));
   const benchLine = (st.metrica === 'percapita' && st.bench !== 'none')
    ? { label: st.bench === 'uf' ? ('Mediana ' + (doc.uf || 'UF')) : 'Mediana mesmo porte', vals: benchSerie }
    : null;
   desenharBarrasEmpilhadas(el('despSvg2'), anosSel, ativas2, st, benchLine);
  }

  // Seção 3: Prioridades por Função de Governo (% do total liquidado) — sincronizada com os gráficos 2 e 4
  const fnMap = p.funcoes || {};
  const somaFuncoesNoIdx = idx =>
   (Number(fnMap.saude_10?.[idx]) || 0) +
   (Number(fnMap.educacao_12?.[idx]) || 0) +
   (Number(fnMap.urbanismo_15?.[idx]) || 0) +
   (Number(fnMap.administracao_04?.[idx]) || 0) +
   (Number(fnMap.assistencia_social_08?.[idx]) || 0) +
   (Number(fnMap.previdencia_09?.[idx]) || 0);

  let idxFnPadrao = lastIdx;
  if (!(somaFuncoesNoIdx(idxFnPadrao) > 0)){
   for (let k = idxs.length - 1; k >= 0; k--){
    if (somaFuncoesNoIdx(idxs[k]) > 0){ idxFnPadrao = idxs[k]; break; }
   }
  }

  const ultimoSelo = (serie, maxIdx) => {
   if (!Array.isArray(serie) || !serie.length) return null;
   const ini = Math.min(maxIdx, serie.length - 1);
   for (let i = ini; i >= 0; i--){
    const v = serie[i];
    if (v != null && Number.isFinite(Number(v)) && Number(v) > 0){
     return { val: Number(v), ano: p.anos?.[i] ?? null, fallback: i !== maxIdx };
    }
   }
   return null;
  };

  const renderSeloLegal = (rotulo, info, minPct) => {
   if (!info) return '';
   const anoTag = info.fallback && info.ano ? ' (' + info.ano + ')' : '';
   const title = info.ano ? ' title="Último exercício apurado: ' + info.ano + '"' : '';
   const warn = info.val < minPct ? ' is-warn' : '';
   return '<span class="evo-legal-badge' + warn + '"' + title + '>' +
    rotulo + anoTag + ': ' + nf(info.val, 1) + '% (mín. ' + minPct + '%)</span>';
  };

  let idxFnRenderizado = -1;
  function atualizarFuncoesESelos(idxAlvo){
   let idxUsar = idxAlvo;
   if (idxUsar == null || idxUsar < 0 || !(somaFuncoesNoIdx(idxUsar) > 0)) idxUsar = idxFnPadrao;
   if (idxUsar === idxFnRenderizado) return;
   idxFnRenderizado = idxUsar;

   const anoFn = p.anos[idxUsar];
   el('despAnoFuncLbl').textContent = 'Exercício ' + anoFn + ' (% do total)';

   const fnPrincipais = [
    { label: 'Saúde', raw: Number(fnMap.saude_10?.[idxUsar]) || 0, cor: '#008A5B' },
    { label: 'Educação', raw: Number(fnMap.educacao_12?.[idxUsar]) || 0, cor: '#1D4ED8' },
    { label: 'Urbanismo', raw: Number(fnMap.urbanismo_15?.[idxUsar]) || 0, cor: '#0284C7' },
    { label: 'Administração', raw: Number(fnMap.administracao_04?.[idxUsar]) || 0, cor: '#D94624' },
    { label: 'Assistência Social', raw: Number(fnMap.assistencia_social_08?.[idxUsar]) || 0, cor: '#D97706' },
    { label: 'Previdência', raw: Number(fnMap.previdencia_09?.[idxUsar]) || 0, cor: '#5E4B3C' }
   ];
   const somaPrinc = fnPrincipais.reduce((s, x) => s + x.raw, 0);
   const outrasVal = fnMap.outras_funcoes?.[idxUsar];
   const outrasRaw = (outrasVal != null && Number.isFinite(Number(outrasVal)) && Number(outrasVal) >= 0) ? Number(outrasVal) : null;
   const baseTotFn = Number.isFinite(Number(totNom[idxUsar])) && Number(totNom[idxUsar]) > 0
    ? Math.max(Number(totNom[idxUsar]), somaPrinc + (outrasRaw || 0))
    : (somaPrinc + (outrasRaw || 0));
   const restoFn = outrasRaw != null ? outrasRaw : Math.max(0, baseTotFn - somaPrinc);
   const totFn = Math.max(1e-9, somaPrinc + restoFn);
   if (restoFn / totFn > 0.001){
    fnPrincipais.push({ label: 'Outras funções', raw: restoFn, cor: '#C48B58' });
   }
   const itensFn = fnPrincipais.map(it => {
    const share = 100 * (it.raw || 0) / totFn;
    const valConv = aplicarMetrica(it.raw, anoFn, p.pop[idxUsar], { ...st, base100: false });
    return {
     label: it.label,
     val: share,
     fmt: nf(share, 1) + '%',
     tip: it.label + ' (' + anoFn + '): ' + fmtValor(valConv, { ...st, base100: false }) + ' (' + nf(share, 1) + '%)',
     cor: it.cor
    };
   }).sort((a, b) => b.val - a.val);
   renderBarrasHorizontais(el('despFuncList'), itensFn);

   let saudeInfo = ultimoSelo(p.aplicacao_legal?.saude_pct_min_15, idxUsar);
   let educInfo  = ultimoSelo(p.aplicacao_legal?.educacao_pct_min_25, idxUsar);
   if (!saudeInfo && rcRef[idxUsar] > 0 && Number(fnMap.saude_10?.[idxUsar]) > 0){
    saudeInfo = { val: 100 * Number(fnMap.saude_10[idxUsar]) / rcRef[idxUsar], ano: anoFn, fallback: false };
   }
   if (!educInfo && rcRef[idxUsar] > 0 && Number(fnMap.educacao_12?.[idxUsar]) > 0){
    educInfo = { val: 100 * Number(fnMap.educacao_12[idxUsar]) / rcRef[idxUsar], ano: anoFn, fallback: false };
   }
   if (el('despLegalBadges')){
    el('despLegalBadges').innerHTML =
     renderSeloLegal('Saúde', saudeInfo, 15) +
     renderSeloLegal('Educação', educInfo, 25);
   }
  }
  atualizarFuncoesESelos(idxFnPadrao);

  // Sincroniza o Item 3 (Funções) e os selos legais ao passar o cursor nos gráficos 2 ou 4
  const idxPorAnoMap = new Map(p.anos.map((a, idx) => [Number(a), idx]));
  evoSyncHooks.set('despesa', anoHover => {
   if (anoHover == null){
    atualizarFuncoesESelos(idxFnPadrao);
    return;
   }
   const iHover = idxPorAnoMap.get(Number(anoHover));
   atualizarFuncoesESelos(iHover != null ? iHover : idxFnPadrao);
  });

  // Seção 4: Poupança Corrente vs. Investimento (sincronizada elemento a elemento com rcRef, dcNom e invSinc)
  const def4 = [
   { key: 'poup', label: 'Poupança Corrente', cor: '#008A5B' },
   { key: 'inv', label: 'Investimentos', cor: '#0C1530' }
  ];
  desenharLegenda(el('despLegenda4'), def4, st.hidden3, renderDespesa);
  const poupArr = p.anos.map((_, i) => {
   const vDireto = p.poupanca_corrente?.[i];
   if (vDireto != null && Number.isFinite(Number(vDireto))) return Number(vDireto);
   return (rcRef[i] != null && dcNom[i] != null) ? (rcRef[i] - dcNom[i]) : null;
  });
  const invArr = invSinc;
  const poupVals = idxs.map(i => aplicarMetrica(poupArr[i], p.anos[i], p.pop[i], { ...st, base100: false }));
  const invVals = idxs.map(i => aplicarMetrica(invArr[i], p.anos[i], p.pop[i], { ...st, base100: false }));
  const poupSerie = !st.hidden3.has('poup') ? { ...def4[0], vals: poupVals } : null;
  const invSerie = !st.hidden3.has('inv') ? { ...def4[1], vals: invVals } : null;

  const podeBase100 = st.base100 && (!poupSerie || poupVals.some(v => v > 0)) && (!invSerie || invVals.some(v => v > 0));
  if (podeBase100){
   const s4 = [];
   if (poupSerie) s4.push({ ...poupSerie, vals: toBase100(poupVals) });
   if (invSerie) s4.push({ ...invSerie, vals: toBase100(invVals) });
   desenharLinhas(el('despSvg4'), anosSel, s4, st, false, 100);
  } else {
   desenharComboPoupancaInvestimento(el('despSvg4'), anosSel, poupSerie, invSerie, st);
  }
 }

 document.querySelectorAll('[data-evo-metrica]').forEach(grp => {
  const tipo = grp.dataset.evoMetrica;
  grp.onclick = e => {
   const btn = e.target.closest('[data-met]');
   if (!btn) return;
   state[tipo].metrica = btn.dataset.met;
   grp.querySelectorAll('[data-met]').forEach(b => b.classList.toggle('is-active', b === btn));
   tipo === 'receita' ? renderReceita() : renderDespesa();
  };
 });
 document.querySelectorAll('[data-evo-base100]').forEach(btn => {
  const tipo = btn.dataset.evoBase100;
  btn.onclick = () => {
   state[tipo].base100 = !state[tipo].base100;
   btn.setAttribute('aria-pressed', String(state[tipo].base100));
   btn.classList.toggle('is-active', state[tipo].base100);
   tipo === 'receita' ? renderReceita() : renderDespesa();
  };
 });
 document.querySelectorAll('[data-evo-janela]').forEach(grp => {
  const tipo = grp.dataset.evoJanela;
  grp.onclick = e => {
   const btn = e.target.closest('[data-jan]');
   if (!btn) return;
   state[tipo].janela = btn.dataset.jan;
   grp.querySelectorAll('[data-jan]').forEach(b => b.classList.toggle('is-active', b === btn));
   tipo === 'receita' ? renderReceita() : renderDespesa();
  };
 });
 el('recBenchSelect')?.addEventListener('change', e => { state.receita.bench = e.target.value; renderReceita(); });
 el('despBenchSelect')?.addEventListener('change', e => { state.despesa.bench = e.target.value; renderDespesa(); });

 el('recModoSerie2')?.addEventListener('click', e => {
  const btn = e.target.closest('[data-modo2]');
  if (!btn) return;
  state.receita.modo2 = btn.dataset.modo2;
  el('recModoSerie2').querySelectorAll('[data-modo2]').forEach(b => b.classList.toggle('is-active', b === btn));
  renderReceita();
 });
 el('despModoSerie2')?.addEventListener('click', e => {
  const btn = e.target.closest('[data-modo2]');
  if (!btn) return;
  state.despesa.modo2 = btn.dataset.modo2;
  el('despModoSerie2').querySelectorAll('[data-modo2]').forEach(b => b.classList.toggle('is-active', b === btn));
  renderDespesa();
 });


 // === Seção 5 · Análise da Receita Per Capita (2025) · 7 Faixas IBGE + Dispersão por Bolhas + Ranking ===
 const FAIXAS_PORTE_7 = [
  { id: 'ate_5k',     label: 'Até 5 mil hab.',        curto: '≤ 5 mil hab.',     min: 0,      max: 5000 },
  { id: '5k_10k',     label: '5 mil a 10 mil hab.',   curto: '5–10 mil hab.',    min: 5001,   max: 10000 },
  { id: '10k_20k',    label: '10 mil a 20 mil hab.',  curto: '10–20 mil hab.',   min: 10001,  max: 20000 },
  { id: '20k_50k',    label: '20 mil a 50 mil hab.',  curto: '20–50 mil hab.',   min: 20001,  max: 50000 },
  { id: '50k_100k',   label: '50 mil a 100 mil hab.', curto: '50–100 mil hab.',  min: 50001,  max: 100000 },
  { id: '100k_500k',  label: '100 mil a 500 mil hab.',curto: '100–500 mil hab.', min: 100001, max: 500000 },
  { id: 'acima_500k', label: 'Acima de 500 mil hab.', curto: '> 500 mil hab.',   min: 500001, max: null }
 ];
 const MAPA_PORTE_7 = new Map(FAIXAS_PORTE_7.map(f => [f.id, f]));

 const RUBRICAS_PC_2025 = {
  pc_rc:       { label: 'Receitas Correntes',       conta: 'DCA 1.0.0.0.00.0.0', exigirPositivo: true  },
  pc_rcl:      { label: 'Receita Corrente Líquida', conta: 'SICONFI RGF/RREO',   exigirPositivo: true  },
  pc_iss:      { label: 'ISS',                      conta: 'DCA 1.1.1.4.51.0.0', exigirPositivo: false },
  pc_iptu:     { label: 'IPTU',                     conta: 'DCA 1.1.1.2.50.0.0', exigirPositivo: false },
  pc_itbi:     { label: 'ITBI',                     conta: 'DCA 1.1.1.2.53.0.0', exigirPositivo: false },
  pc_icms:     { label: 'Cota-Parte ICMS',          conta: 'DCA 1.7.2.1.50.0.0', exigirPositivo: false },
  pc_melhoria: { label: 'Contribuição de Melhoria', conta: 'DCA 1.1.3.0.00.0.0', exigirPositivo: false },
  pc_taxas:    { label: 'Taxas',                    conta: 'DCA 1.1.2.0.00.0.0', exigirPositivo: false }
 };

 function porte7DePop(pop){
  const n = Number(pop) || 0;
  if (n <= 5000) return 'ate_5k';
  if (n <= 10000) return '5k_10k';
  if (n <= 20000) return '10k_20k';
  if (n <= 50000) return '20k_50k';
  if (n <= 100000) return '50k_100k';
  if (n <= 500000) return '100k_500k';
  return 'acima_500k';
 }

 let pc25Cache = null;
 let pc25Fonte = null;
 let pc25Seq = 0;

 function montarFallbackPc25(fpNac){
  const lista = typeof perfisMunicipais !== 'undefined' ? perfisMunicipais : [];
  const out = [];
  for (const c of lista){
   const pop25 = Number(c.pop?.[1]) || Number(c.pop2026) || Number(c.pop?.[0]) || 0;
   if (!(pop25 > 0)) continue;
   const rec25 = (c.receitas || []).find(r => Number(r[0]) === 2025);
   const issReais = (rec25 && rec25[1] != null && Number.isFinite(Number(rec25[1]))) ? Number(rec25[1]) : null;
   const icmsReais = (rec25 && rec25[2] != null && Number.isFinite(Number(rec25[2]))) ? Number(rec25[2]) : null;
   const fpRow = fpNac?.[c.codigo]?.[10] || fpNac?.[String(c.codigo)]?.[10];
   const rclReais = (fpRow && Number.isFinite(Number(fpRow[2])) && Number(fpRow[2]) > 0) ? Number(fpRow[2]) : null;
   out.push({
    cod_ibge: Number(c.codigo),
    nome: String(c.nome || ''),
    uf: String(c.uf || ''),
    pop_2025: Math.round(pop25),
    porte_ibge: porte7DePop(pop25),
    has_dca_2025: false,
    pc_rc: null,
    pc_rcl: rclReais != null ? Math.round((rclReais / pop25) * 100) / 100 : null,
    pc_iss: issReais != null ? Math.round((Math.max(0, issReais) / pop25) * 100) / 100 : null,
    pc_iptu: null,
    pc_itbi: null,
    pc_icms: icmsReais != null ? Math.round((Math.max(0, icmsReais) / pop25) * 100) / 100 : null,
    pc_melhoria: null,
    pc_taxas: null
   });
  }
  return out;
 }

 async function carregarBasePc25(fpNac){
  if (pc25Cache && pc25Fonte === 'supabase') return { rows: pc25Cache, fonte: 'supabase' };
  let rows = null;
  if (window.SupabaseIBS && typeof window.SupabaseIBS.buscarRankingReceitaPerCapita2025 === 'function'){
   rows = await window.SupabaseIBS.buscarRankingReceitaPerCapita2025();
  }
  if (Array.isArray(rows) && rows.length > 0){
   pc25Cache = rows.map(r => ({
    ...r,
    porte_ibge: MAPA_PORTE_7.has(r.porte_ibge) ? r.porte_ibge : porte7DePop(r.pop_2025)
   }));
   pc25Fonte = 'supabase';
   return { rows: pc25Cache, fonte: 'supabase' };
  }
  if (!pc25Cache){
   pc25Cache = montarFallbackPc25(fpNac);
   pc25Fonte = 'fallback';
  }
  return { rows: pc25Cache, fonte: 'fallback' };
 }

 function valorValidoPc(v, exigirPositivo){
  return Number.isFinite(v) && (exigirPositivo ? v > 0 : v >= 0);
 }

 function calcularRankingGrupoPc(lista, codAlvo, campo, exigirPositivo){
  const validos = lista.filter(r => valorValidoPc(r[campo], exigirPositivo));
  const vals = validos.map(r => r[campo]);
  const med = medianaNumeros(vals);
  const alvo = validos.find(r => r.cod_ibge === codAlvo);
  if (!alvo) return { pos: null, total: validos.length, mediana: med, val: null };
  const val = alvo[campo];
  let maiores = 0;
  for (let i = 0; i < validos.length; i++){
   if (validos[i][campo] > val) maiores++;
  }
  return { pos: maiores + 1, total: validos.length, mediana: med, val };
 }

 function fmtReaisPc(v, dec = 2){
  if (!Number.isFinite(v)) return '—';
  return 'R$ ' + nf(v, dec);
 }

 function fmtPopCurto(n){
  if (!Number.isFinite(n)) return '';
  if (n >= 1e6) return nf(n / 1e6, 1) + ' mi';
  if (n >= 1e3) return nf(n / 1e3, n >= 1e5 ? 0 : 1) + ' mil';
  return nf(n, 0);
 }

 function atualizarLinhaRankingPc(posId, barId, metaId, rk, rotuloMediana){
  const posEl = el(posId), barEl = el(barId), metaEl = el(metaId);
  if (!posEl || !barEl || !metaEl) return;
  if (!rk || rk.pos == null || !rk.total){
   posEl.innerHTML = '—';
   barEl.style.width = '0%';
   metaEl.textContent = rk?.mediana != null ? ('Mediana ' + rotuloMediana + ': ' + fmtReaisPc(rk.mediana, 0) + '/hab') : 'Sem dados em 2025';
   return;
  }
  posEl.innerHTML = nf(rk.pos, 0) + 'º<small>/' + nf(rk.total, 0) + '</small>';
  const pctFill = rk.total > 1 ? Math.max(6, Math.round(((rk.total - rk.pos) / (rk.total - 1)) * 100)) : 100;
  barEl.style.width = pctFill + '%';
  if (rk.mediana != null && rk.mediana > 0 && rk.val != null){
   const diff = ((rk.val / rk.mediana) - 1) * 100;
   const sinal = diff >= 0 ? '+' : '';
   metaEl.textContent = 'Mediana ' + rotuloMediana + ': ' + fmtReaisPc(rk.mediana, 0) + '/hab (' + sinal + nf(diff, 1) + '%)';
  } else if (rk.mediana != null){
   metaEl.textContent = 'Mediana ' + rotuloMediana + ': ' + fmtReaisPc(rk.mediana, 2) + '/hab';
  } else {
   metaEl.textContent = nf(rk.total, 0) + ' municípios com registro em 2025';
  }
 }

 function desenharDispersaoBolhasPc25(svg, pontos, opts){
  if (!svg) return;
  const W = 720, H = 355, padL = 70, padR = 18, padT = 16, padB = 38;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.style.display = 'block';
  svg.style.width = '100%';
  svg.style.height = '355px';
  svg.style.minHeight = '355px';

  if (!pontos.length){
   svg.innerHTML = `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" fill="#5E4B3C" font-size="13">${escapeHTML(opts.msgVazio || 'Sem dados de 2025 disponíveis para esta rubrica.')}</text>`;
   svg.onpointermove = null;
   svg.onpointerleave = null;
   return;
  }

  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const codSel = opts.codSel;
  const ufSel = opts.ufSel;
  const usarLogX = opts.usarLogX;
  const campo = opts.campo;
  const rubLabel = opts.rubLabel;

  // Escala X (População)
  const pops = pontos.map(d => d.pop_2025).filter(v => v > 0);
  const minPop = Math.min(...pops);
  const maxPop = Math.max(...pops);
  let xMin, xMax, ticksX;

  if (usarLogX){
   const logLo = Math.floor(Math.log10(Math.max(500, minPop)));
   const logHi = Math.ceil(Math.log10(Math.max(1000, maxPop)));
   xMin = Math.pow(10, logLo);
   xMax = Math.max(xMin * 10, Math.pow(10, logHi));
   const cand = [1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 500000, 1000000, 2000000, 5000000, 15000000];
   ticksX = cand.filter(v => v >= xMin * 0.99 && v <= xMax * 1.01);
   if (ticksX.length < 3) ticksX = [minPop, Math.round(Math.sqrt(minPop * maxPop)), maxPop];
  } else {
   const padSpan = maxPop > minPop ? (maxPop - minPop) * 0.06 : Math.max(500, minPop * 0.15);
   const escX = calcularEscalaLimpa(Math.max(0, minPop - padSpan), maxPop + padSpan, { forceZero: false });
   xMin = Math.max(0, escX.minY);
   xMax = Math.max(xMin + 100, escX.maxY);
   ticksX = escX.ticks.filter(v => v >= xMin - 1e-6 && v <= xMax + 1e-6);
  }

  const xOf = pop => {
   if (usarLogX){
    const a = Math.log10(Math.max(1, xMin));
    const b = Math.log10(Math.max(10, xMax));
    const t = b > a ? (Math.log10(Math.max(1, pop)) - a) / (b - a) : 0.5;
    return padL + Math.max(0, Math.min(1, t)) * plotW;
   }
   const t = xMax > xMin ? (pop - xMin) / (xMax - xMin) : 0.5;
   return padL + Math.max(0, Math.min(1, t)) * plotW;
  };

  // Escala Y (Valor Per Capita R$/hab): sempre começa em 0; teto ~5% acima do máximo, arredondado à centena mais próxima
  const valsOrd = pontos.map(d => d[campo]).filter(Number.isFinite).sort((a, b) => a - b);
  const maxYRaw = valsOrd.at(-1) ?? 0;
  const selObj = pontos.find(d => d.cod_ibge === codSel);
  const selVal = selObj ? selObj[campo] : 0;
  let yCap = maxYRaw;
  let qtdAcimaTeto = 0;

  if (pontos.length > 60){
   const p985 = valsOrd[Math.min(valsOrd.length - 1, Math.floor(valsOrd.length * 0.985))];
   if (p985 > 0 && maxYRaw > p985 * 2.4){
    yCap = Math.max(p985 * 1.15, (Number.isFinite(selVal) ? selVal : 0) * 1.12);
    qtdAcimaTeto = pontos.filter(d => d[campo] > yCap).length;
   }
  }

  const minY = 0;
  let maxY = Math.round((yCap * 1.05) / 100) * 100;
  if (maxY < yCap) maxY = Math.ceil((yCap * 1.05) / 100) * 100;
  if (maxY <= 0) maxY = 100;

  const passoY = Math.max(100, Math.round((maxY / 5) / 100) * 100);
  const ticksY = [0];
  for (let v = passoY; v < maxY - passoY * 0.45; v += passoY){
   const rv = Math.round(v / 100) * 100;
   if (rv > 0 && rv < maxY && !ticksY.includes(rv)) ticksY.push(rv);
  }
  if (ticksY[ticksY.length - 1] !== maxY) ticksY.push(maxY);

  const yOf = v => {
   const clamped = Math.min(maxY, Math.max(minY, v));
   return padT + plotH * (1 - (clamped - minY) / (maxY - minY || 1));
  };

  // Pontos de tamanho uniforme (dispersão limpa) com destaque discreto para o município selecionado
  const rBase = pontos.length > 180 ? 3.0 : (pontos.length > 60 ? 3.8 : 4.8);
  const rSel = Math.max(rBase + 2.2, 6.2);

  // Ordenação para ranking no recorte atual e desenho (maiores bolhas ao fundo, mesma UF acima, selecionado no topo)
  const porValorDesc = [...pontos].sort((a, b) => b[campo] - a[campo]);
  const rankNoRecorte = new Map();
  let lastV = null, lastRank = 0;
  porValorDesc.forEach((d, idx) => {
   if (lastV === null || d[campo] < lastV){
    lastRank = idx + 1;
    lastV = d[campo];
   }
   rankNoRecorte.set(d.cod_ibge, lastRank);
  });

  const medRecorte = medianaNumeros(valsOrd);
  const renderList = [...pontos].sort((a, b) => {
   const pa = a.cod_ibge === codSel ? 2 : (opts.destacarUf && a.uf === ufSel ? 1 : 0);
   const pb = b.cod_ibge === codSel ? 2 : (opts.destacarUf && b.uf === ufSel ? 1 : 0);
   if (pa !== pb) return pa - pb;
   return b.pop_2025 - a.pop_2025;
  });

  const parts = [];

  // Grade Y (centenas exatas)
  for (const tv of ticksY){
   const y = yOf(tv);
   parts.push(`<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="#E3D5BE" stroke-width="1"/>`);
   const lblY = 'R$ ' + nf(tv, 0);
   parts.push(`<text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="#5E4B3C">${escapeHTML(lblY)}</text>`);
  }

  // Grade X
  for (const tx of ticksX){
   const x = xOf(tx);
   if (x < padL - 2 || x > W - padR + 2) continue;
   parts.push(`<line x1="${x.toFixed(1)}" y1="${padT}" x2="${x.toFixed(1)}" y2="${H - padB}" stroke="#F9F4EB" stroke-width="1"/>`);
   parts.push(`<text x="${x.toFixed(1)}" y="${H - padB + 15}" text-anchor="middle" fill="#5E4B3C">${escapeHTML(fmtPopCurto(tx))}</text>`);
  }

  // Eixos e títulos discretos
  parts.push(`<line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="#E3D5BE" stroke-width="1"/>`);
  parts.push(`<line x1="${padL}" y1="${padT}" x2="${padL}" y2="${H - padB}" stroke="#E3D5BE" stroke-width="1"/>`);
  parts.push(`<text x="${(padL + W - padR) / 2}" y="${H - 5}" text-anchor="middle" fill="#5E4B3C">População (2025${usarLogX ? ' · escala logarítmica' : ''})</text>`);

  // Linha da mediana do recorte
  if (Number.isFinite(medRecorte) && medRecorte >= minY && medRecorte <= maxY){
   const ym = yOf(medRecorte);
   parts.push(`<line x1="${padL}" y1="${ym.toFixed(1)}" x2="${W - padR}" y2="${ym.toFixed(1)}" stroke="#5E4B3C" stroke-width="1.4" stroke-dasharray="5 4"/>`);
   parts.push(`<text x="${W - padR - 4}" y="${(ym - 5).toFixed(1)}" text-anchor="end" fill="#5E4B3C">Mediana: ${escapeHTML(fmtReaisPc(medRecorte, 0))}/hab</text>`);
  }

  // Bolhas
  const coordsByIdx = [];
  for (let i = 0; i < renderList.length; i++){
   const d = renderList[i];
   const isSel = d.cod_ibge === codSel;
   const isSameUf = opts.destacarUf && d.uf === ufSel && !isSel;
   const clipped = d[campo] > maxY;
   const cx = xOf(d.pop_2025);
   const cy = clipped ? (padT + 5) : yOf(d[campo]);
   const r = isSel ? rSel : rBase;
   coordsByIdx.push({ d, cx, cy, r, isSel, clipped });

   let fill = '#C48B58', fillOp = pontos.length > 180 ? '0.52' : '0.68', stroke = '#FFFFFF', sw = '0.8';
   if (isSel){
    fill = '#D94624'; fillOp = '0.96'; stroke = '#FFFFFF'; sw = '2';
   } else if (isSameUf){
    fill = '#008A5B'; fillOp = '0.80'; stroke = '#FFFFFF'; sw = '1';
   }

   if (isSel){
    parts.push(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(r + 4.5).toFixed(1)}" fill="none" stroke="#D94624" stroke-opacity="0.35" stroke-width="2" pointer-events="none"/>`);
   }
   parts.push(`<circle class="pc-bubble" data-pc-idx="${i}" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${fill}" fill-opacity="${fillOp}" stroke="${stroke}" stroke-width="${sw}"/>`);
  }

  // Rótulo direto do município selecionado (sem vazar das bordas do SVG)
  const selCoord = coordsByIdx.find(c => c.isSel);
  if (selCoord){
   const onRight = selCoord.cx < W - padR - 155;
   const lx = onRight ? (selCoord.cx + selCoord.r + 8) : (selCoord.cx - selCoord.r - 8);
   const ly = Math.max(padT + 14, Math.min(H - padB - 10, selCoord.cy + 4));
   const anchor = onRight ? 'start' : 'end';
   const rotuloSel = `${selCoord.d.nome} (${fmtReaisPc(selCoord.d[campo], 0)})`;
   parts.push(`<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" fill="#0C1530" font-weight="600" stroke="#FFFFFF" stroke-width="3.5" paint-order="stroke" pointer-events="none">${escapeHTML(rotuloSel)}</text>`);
  }

  svg.innerHTML = parts.join('');

  // Nota de rodapé do gráfico
  const footEl = el('recPcFootNote');
  if (footEl){
   const extras = [];
   extras.push(`${nf(pontos.length, 0)} municípios exibidos no recorte`);
   if (qtdAcimaTeto > 0) extras.push(`${nf(qtdAcimaTeto, 0)} acima do teto visual no topo`);
   extras.push(opts.fonte === 'supabase' ? 'Fonte: SICONFI/STN (2025) e IBGE (Pop. 2025)' : 'Prévia parcial local · execute o SQL no Supabase para liberar todas as 8 rubricas oficiais da DCA 2025');
   footEl.textContent = extras.join(' · ');
  }

  // Tooltip interativo por bolha
  svg.onpointermove = ev => {
   const circle = ev.target.closest?.('circle[data-pc-idx]');
   if (!circle){
    esconderEvoTooltip();
    return;
   }
   const item = coordsByIdx[Number(circle.dataset.pcIdx)];
   if (!item) return;
   const d = item.d;
   const posRec = rankNoRecorte.get(d.cod_ibge);
   const porteInfo = MAPA_PORTE_7.get(d.porte_ibge);
   const diffMed = (medRecorte > 0) ? (((d[campo] / medRecorte) - 1) * 100) : null;
   const tip = obterEvoTooltip();
   tip.innerHTML =
    '<div class="evo-tooltip-head"><strong>' + escapeHTML(d.nome + ' - ' + d.uf) + '</strong><span>' + escapeHTML(porteInfo ? porteInfo.curto : '') + '</span></div>' +
    '<div class="evo-tooltip-body">' +
     '<div class="evo-tooltip-row"><span class="evo-tooltip-lbl"><i style="background:' + (item.isSel ? '#D94624' : '#008A5B') + '"></i>' + escapeHTML(rubLabel) + ' (2025)</span><b>' + escapeHTML(fmtReaisPc(d[campo], 2)) + '/hab</b></div>' +
     '<div class="evo-tooltip-row"><span class="evo-tooltip-lbl">População (2025)</span><b>' + escapeHTML(nf(d.pop_2025, 0)) + ' hab.</b></div>' +
     '<div class="evo-tooltip-row"><span class="evo-tooltip-lbl">Posição no recorte</span><b>' + escapeHTML(nf(posRec, 0) + 'º / ' + nf(pontos.length, 0)) + '</b></div>' +
     (diffMed != null ? '<div class="evo-tooltip-foot"><span>vs. Mediana do recorte</span><b>' + (diffMed >= 0 ? '+' : '') + nf(diffMed, 1) + '%</b></div>' : '') +
    '</div>';
   tip.hidden = false;
   posicionarEvoTooltip(ev, tip);
  };
  svg.onpointerleave = esconderEvoTooltip;
 }

 async function renderReceitaPerCapita2025(fpNac){
  const card = el('recPerCapita2025Card');
  if (!card || !municipio) return;
  const seq = ++pc25Seq;
  const st = state.receita;
  const campo = RUBRICAS_PC_2025[st.pcRubrica] ? st.pcRubrica : 'pc_rc';
  const rubMeta = RUBRICAS_PC_2025[campo];
  const escopo = st.pcEscopo || 'uf_porte';

  const statusEl = el('recPcStatus');
  const { rows, fonte } = await carregarBasePc25(fpNac || await carregarFpNacional());
  if (seq !== pc25Seq) return;

  const codSel = Number(municipio.codigo);
  const ufSel = String(municipio.uf || 'SC');
  const rowSel = rows.find(r => r.cod_ibge === codSel);
  const pop25Sel = rowSel?.pop_2025 || Math.round(Number(municipio.pop?.[1]) || Number(municipio.pop2026) || 0);
  const porteId = rowSel?.porte_ibge || porte7DePop(pop25Sel);
  const porteInfo = MAPA_PORTE_7.get(porteId) || FAIXAS_PORTE_7[0];

  // Mensagem de status caso a tabela consolidada ainda não tenha sido executada no Supabase
  if (statusEl){
   if (fonte !== 'supabase'){
    statusEl.hidden = false;
    statusEl.textContent = 'Tabela public.ranking_receita_per_capita_2025 ainda não encontrada no Supabase. Execute o arquivo supabase_ranking_receita_pc_2025.sql no SQL Editor para habilitar todas as 8 rubricas oficiais de 2025 (exibindo prévia local para RCL, ISS e ICMS).';
   } else {
    statusEl.hidden = true;
    statusEl.textContent = '';
   }
  }

  // Cabeçalho do card lateral
  if (el('recPcMunNome')) el('recPcMunNome').textContent = municipio.nome + ' - ' + ufSel;
  if (el('recPcPorteBadge')) el('recPcPorteBadge').textContent = porteInfo.label;
  if (el('recPcMunRubrica')) el('recPcMunRubrica').textContent = rubMeta.label + ' · 2025';
  if (el('recPcMunPop')) el('recPcMunPop').textContent = pop25Sel > 0 ? ('População 2025: ' + nf(pop25Sel, 0) + ' hab.') : 'População 2025 indisponível';

  const valSel = rowSel ? rowSel[campo] : null;
  if (el('recPcMunVal')){
   el('recPcMunVal').textContent = valorValidoPc(valSel, rubMeta.exigirPositivo) ? (fmtReaisPc(valSel, 2) + '/hab') : '—';
  }

  // Cálculo das 4 posições oficiais (UF, UF mesmo porte, Brasil, Brasil mesmo porte)
  const listaUf = rows.filter(r => r.uf === ufSel);
  const listaUfPorte = listaUf.filter(r => r.porte_ibge === porteId);
  const listaBrPorte = rows.filter(r => r.porte_ibge === porteId);

  const rkUf = calcularRankingGrupoPc(listaUf, codSel, campo, rubMeta.exigirPositivo);
  const rkUfPorte = calcularRankingGrupoPc(listaUfPorte, codSel, campo, rubMeta.exigirPositivo);
  const rkBr = calcularRankingGrupoPc(rows, codSel, campo, rubMeta.exigirPositivo);
  const rkBrPorte = calcularRankingGrupoPc(listaBrPorte, codSel, campo, rubMeta.exigirPositivo);

  if (el('recPcLblUf')) el('recPcLblUf').textContent = 'Posição em ' + ufSel;
  if (el('recPcLblUfPorte')) el('recPcLblUfPorte').textContent = 'Em ' + ufSel + ' · mesmo porte';

  atualizarLinhaRankingPc('recPcPosUf', 'recPcBarUf', 'recPcMetaUf', rkUf, ufSel);
  atualizarLinhaRankingPc('recPcPosUfPorte', 'recPcBarUfPorte', 'recPcMetaUfPorte', rkUfPorte, ufSel + ' (' + porteInfo.curto + ')');
  atualizarLinhaRankingPc('recPcPosBr', 'recPcBarBr', 'recPcMetaBr', rkBr, 'Brasil');
  atualizarLinhaRankingPc('recPcPosBrPorte', 'recPcBarBrPorte', 'recPcMetaBrPorte', rkBrPorte, 'BR (' + porteInfo.curto + ')');

  // Sincronização das faixas populacionais selecionadas (unificação multi-faixa abaixo do gráfico)
  const todasIds = FAIXAS_PORTE_7.map(f => f.id);
  if (st.pcLastCod !== codSel){
   st.pcLastCod = codSel;
   if (!st.pcFaixasCustom || !st.pcFaixas || !st.pcFaixas.has(porteId)){
    st.pcFaixas = escopo === 'uf_todos' ? new Set(todasIds) : new Set([porteId]);
    st.pcFaixasCustom = false;
   }
  }
  if (!(st.pcFaixas instanceof Set) || st.pcFaixas.size === 0){
   st.pcFaixas = escopo === 'uf_todos' ? new Set(todasIds) : new Set([porteId]);
  }
  const faixasAtivas = st.pcFaixas;
  const todasSelecionadas = faixasAtivas.size === FAIXAS_PORTE_7.length;
  const apenasPorteMun = faixasAtivas.size === 1 && faixasAtivas.has(porteId);

  // Sincroniza destaque visual dos botões de escopo superior
  const escopoSegEl = el('recPcEscopoSeg');
  if (escopoSegEl){
   const escopoVisual = escopo === 'br_porte' ? 'br_porte' : (todasSelecionadas ? 'uf_todos' : 'uf_porte');
   escopoSegEl.querySelectorAll('[data-pc-escopo]').forEach(b => {
    const on = b.dataset.pcEscopo === escopoVisual;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-pressed', String(on));
   });
  }

  // Base geográfica ativa (UF ou Brasil) filtrada pelas faixas populacionais selecionadas (unificadas)
  const ehBrasil = escopo === 'br_porte';
  const poolGeo = ehBrasil ? rows : listaUf;
  const destacarUf = ehBrasil;
  const basePlot = poolGeo.filter(r => faixasAtivas.has(r.porte_ibge));

  // Atualiza pílulas de seleção das 7 faixas populacionais abaixo do gráfico
  const faixasListEl = el('recPcFaixasList');
  if (faixasListEl){
   const contagemPorFaixa = new Map();
   for (const r of poolGeo){
    if (r.pop_2025 > 0 && valorValidoPc(r[campo], rubMeta.exigirPositivo)){
     contagemPorFaixa.set(r.porte_ibge, (contagemPorFaixa.get(r.porte_ibge) || 0) + 1);
    }
   }
   const rotulosCurtoPill = {
    ate_5k: 'Até 5 mil',
    '5k_10k': '5 a 10 mil',
    '10k_20k': '10 a 20 mil',
    '20k_50k': '20 a 50 mil',
    '50k_100k': '50 a 100 mil',
    '100k_500k': '100 a 500 mil',
    acima_500k: 'Acima de 500 mil'
   };
   faixasListEl.querySelectorAll('[data-pc-faixa]').forEach(btn => {
    const fid = btn.dataset.pcFaixa;
    const on = faixasAtivas.has(fid);
    const ehMun = fid === porteId;
    const cnt = contagemPorFaixa.get(fid) || 0;
    btn.classList.toggle('is-active', on);
    btn.classList.toggle('is-mun-faixa', ehMun);
    btn.setAttribute('aria-pressed', String(on));
    btn.innerHTML = escapeHTML(rotulosCurtoPill[fid] || fid) + ' <span class="evo-pc-faixa-cnt">(' + nf(cnt, 0) + ')</span>';
    btn.title = (MAPA_PORTE_7.get(fid)?.label || fid) + ' · ' + nf(cnt, 0) + ' municípios em ' + (ehBrasil ? 'Brasil' : ufSel) + (ehMun ? ' (faixa de ' + municipio.nome + ')' : '');
   });
  }

  const pontosValidos = basePlot.filter(r => r.pop_2025 > 0 && valorValidoPc(r[campo], rubMeta.exigirPositivo));
  const popsValidas = pontosValidos.map(d => d.pop_2025).filter(v => v > 0);
  const popRatio = popsValidas.length > 1 ? (Math.max(...popsValidas) / Math.max(1, Math.min(...popsValidas))) : 1;
  const usarLogX = faixasAtivas.has('acima_500k') || (faixasAtivas.size > 1 && popRatio >= 8);

  const faixasOrd = FAIXAS_PORTE_7.filter(f => faixasAtivas.has(f.id));
  const geoLbl = ehBrasil ? 'do Brasil' : ('de ' + ufSel);
  let subGraf = '';
  if (todasSelecionadas){
   subGraf = rubMeta.label + ' (2025) · Todos os municípios ' + geoLbl + ' (7 faixas unificadas)';
  } else if (faixasOrd.length === 1){
   subGraf = rubMeta.label + ' (2025) · Municípios ' + geoLbl + ' na faixa ' + faixasOrd[0].label;
  } else if (faixasOrd.length <= 3){
   subGraf = rubMeta.label + ' (2025) · Municípios ' + geoLbl + ' · ' + faixasOrd.length + ' faixas unificadas (' + faixasOrd.map(f => f.curto).join(' + ') + ')';
  } else {
   subGraf = rubMeta.label + ' (2025) · Municípios ' + geoLbl + ' · ' + faixasOrd.length + ' faixas populacionais unificadas';
  }

  if (el('recPcSub')) el('recPcSub').textContent = subGraf;
  if (el('recPcLegSel')) el('recPcLegSel').textContent = municipio.nome;
  if (el('recPcLegPeer')){
   if (ehBrasil){
    el('recPcLegPeer').textContent = todasSelecionadas ? 'Demais UFs (todas as faixas)' : (apenasPorteMun ? 'Demais UFs (mesmo porte)' : 'Demais UFs (faixas selecionadas)');
   } else {
    el('recPcLegPeer').textContent = todasSelecionadas ? ('Demais municípios de ' + ufSel) : (apenasPorteMun ? ('Mesmo porte em ' + ufSel) : ('Faixas selecionadas em ' + ufSel));
   }
  }
  const legUfItem = el('recPcLegUfItem');
  if (legUfItem){
   legUfItem.hidden = !destacarUf;
   if (el('recPcLegUf')) el('recPcLegUf').textContent = 'Demais de ' + ufSel;
  }

  const msgVazio = fonte !== 'supabase'
   ? ('Rubrica "' + rubMeta.label + '" disponível após executar supabase_ranking_receita_pc_2025.sql no Supabase.')
   : ('Nenhum município com registro de ' + rubMeta.label + ' em 2025 nas faixas selecionadas.');

  desenharDispersaoBolhasPc25(el('recPcBubbleSvg'), pontosValidos, {
   codSel, ufSel, campo, rubLabel: rubMeta.label, usarLogX, destacarUf, fonte, msgVazio
  });
 }

 el('recPcRubrica')?.addEventListener('change', e => {
  state.receita.pcRubrica = e.target.value;
  renderReceitaPerCapita2025();
 });
 el('recPcEscopoSeg')?.addEventListener('click', e => {
  const btn = e.target.closest('[data-pc-escopo]');
  if (!btn) return;
  const novo = btn.dataset.pcEscopo;
  state.receita.pcEscopo = novo;
  state.receita.pcFaixasCustom = false;
  state.receita.pcFaixas = novo === 'uf_todos' ? new Set(FAIXAS_PORTE_7.map(f => f.id)) : null;
  el('recPcEscopoSeg').querySelectorAll('[data-pc-escopo]').forEach(b => {
   const on = b === btn;
   b.classList.toggle('is-active', on);
   b.setAttribute('aria-pressed', String(on));
  });
  renderReceitaPerCapita2025();
 });
 el('recPcFaixasList')?.addEventListener('click', e => {
  const btn = e.target.closest('[data-pc-faixa]');
  if (!btn) return;
  const fid = btn.dataset.pcFaixa;
  if (!MAPA_PORTE_7.has(fid)) return;
  const st = state.receita;
  if (!(st.pcFaixas instanceof Set)) st.pcFaixas = new Set();
  if (st.pcFaixas.has(fid)){
   if (st.pcFaixas.size <= 1) return; // mantém ao menos 1 faixa ativa
   st.pcFaixas.delete(fid);
  } else {
   st.pcFaixas.add(fid);
  }
  st.pcFaixasCustom = true;
  if (st.pcEscopo !== 'br_porte'){
   st.pcEscopo = st.pcFaixas.size === FAIXAS_PORTE_7.length ? 'uf_todos' : 'uf_porte';
  }
  renderReceitaPerCapita2025();
 });
 el('recPcFaixasMun')?.addEventListener('click', () => {
  const st = state.receita;
  st.pcFaixas = null;
  st.pcFaixasCustom = false;
  if (st.pcEscopo === 'uf_todos') st.pcEscopo = 'uf_porte';
  renderReceitaPerCapita2025();
 });
 el('recPcFaixasTodas')?.addEventListener('click', () => {
  const st = state.receita;
  st.pcFaixas = new Set(FAIXAS_PORTE_7.map(f => f.id));
  st.pcFaixasCustom = true;
  if (st.pcEscopo === 'uf_porte') st.pcEscopo = 'uf_todos';
  renderReceitaPerCapita2025();
 });

 async function obterDespesaCorrenteRecente(codigo){
  const cod = Number(codigo);
  if (!Number.isFinite(cod) || cod <= 0) return null;
  try {
   const cidade = perfilPorCodigo.get(cod) || municipio;
   if (!cidade) return null;
   let obj = cacheDesp.get(cod) || null;
   if (!obj){
    try {
     const r = await fetch((window.IBS_API_BASE || '') + '/api/v1/evolucao-despesa/' + encodeURIComponent(cod));
     if (r.ok) obj = normalizarUnidadePayload(await r.json(), 'despesa');
    } catch (_) {}
   }
   if (!obj || !obj.payload_json || !Array.isArray(obj.payload_json.anos) || !obj.payload_json.anos.length){
    const fpNac = await carregarFpNacional();
    const recBase = cacheRec.get(cod) || montarSerieReceitaSiconfi(cidade, fpNac);
    if (!cacheRec.has(cod)) cacheRec.set(cod, recBase);
    obj = montarSerieDespesaSiconfi(cidade, recBase, fpNac);
   }
   const p = obj?.payload_json;
   const anos = Array.isArray(p?.anos) ? p.anos : [];
   const nat = p?.natureza_gnd || {};
   for (let i = anos.length - 1; i >= 0; i--){
    const ano = Number(anos[i]);
    if (!Number.isFinite(ano) || ano > 2025) continue;
    let dc = Number(nat.despesa_corrente_total?.[i]);
    if (!(Number.isFinite(dc) && dc > 0)){
     const p31 = Number(nat.pessoal_3_1?.[i]) || 0;
     const c33 = Number(nat.custeio_3_3?.[i]) || 0;
     const j32 = Number.isFinite(Number(nat.juros_3_2?.[i])) ? Number(nat.juros_3_2[i]) : ((Number(nat.divida_3_2_4_6?.[i]) || 0) * 0.35);
     dc = p31 + c33 + j32;
    }
    if (Number.isFinite(dc) && dc > 0) return { ano, valorMi: dc };
   }
  } catch (_) {}
  return null;
 }

 return {
  atualizar(alvo){
   if (alvo === 'evolucaoReceita') renderReceita();
   else if (alvo === 'evolucaoDespesa') renderDespesa();
   else { renderReceita(); renderDespesa(); }
  },
  obterDespesaCorrenteRecente
 };
}
window.__HF_MODS__.evolucao = window.evolucaoModule = evolucaoModule = criarEvolucaoFinanceira();

 window.__HF_MOD_LOADED__.evolucao = true;
})();
