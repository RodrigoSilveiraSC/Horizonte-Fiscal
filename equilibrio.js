/* ============================================================================
 * OBSERVATÓRIO IBS · MÓDULO EQUILIBRIO (Etapa 3 · v137)
 * Aba: Equilíbrio Fiscal (Panorama SICONFI, LRF/Pessoal 2019–2026, Fundeb e Recursos Livres 2019–2050).
 * ============================================================================ */
(() => {
 window.__HF_MOD_LOADED__ = window.__HF_MOD_LOADED__ || {};
 window.__HF_MODS__ = window.__HF_MODS__ || {};
 if (window.__HF_MOD_LOADED__.equilibrio) return;

const primeiroAnoFiscalExibido=2019;

// ---------------------------------------------------------------------------
// PROJEÇÃO 2026 (RREO + MSC NO SUPABASE) E CALIBRAÇÃO EXECUTIVO / RPPS
// Compartilhados entre Equilíbrio Fiscal, DTP (Panorama SICONFI) e Recursos Livres
// ---------------------------------------------------------------------------
const _cacheProj2026Eq = new Map();
const _promProj2026Eq = new Map();

function _numOuNuloProj2026(v){
 if (v === null || v === undefined || v === '') return null;
 const n = Number(v);
 return Number.isFinite(n) ? n : null;
}

async function buscarProjecao2026Supabase(codIbge){
 const codNum = Number(String(codIbge || '').replace(/\D/g, ''));
 if (!Number.isFinite(codNum) || codNum <= 0) return null;
 const chave = String(codNum);

 if (_cacheProj2026Eq.has(chave)) return _cacheProj2026Eq.get(chave);
 if (_promProj2026Eq.has(chave)) return _promProj2026Eq.get(chave);

 const prom = (async () => {
  try {
   if (window.SupabaseIBS && typeof window.SupabaseIBS.buscarProjecaoPessoalRcl2026 === 'function'){
    const reg = await window.SupabaseIBS.buscarProjecaoPessoalRcl2026(codNum);
    _cacheProj2026Eq.set(chave, reg || null);
    return reg || null;
   }
   if (window.ApiBridge && typeof window.ApiBridge.fetchProjecaoPessoalRcl2026 === 'function'){
    const reg = await window.ApiBridge.fetchProjecaoPessoalRcl2026(codNum);
    _cacheProj2026Eq.set(chave, reg || null);
    return reg || null;
   }

   // Fallback REST direto caso equilibrio.js rode fora do api_bridge atualizado
   const sbUrl = String(window.IBS_SUPABASE_URL || window.SUPABASE_URL || 'https://plmrmwjwyfwibirvfyud.supabase.co').replace(/\/$/, '');
   const sbKey = window.IBS_SUPABASE_ANON_KEY || window.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBsbXJtd2p3eWZ3aWJpcnZmeXVkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxMzM3NjcsImV4cCI6MjExMTcwOTc2N30.c_oAgSYm6flTSUxCqVNvoe1TLM1OxjSNj-wunHETCm8';
   let token = sbKey;
   try {
    const raw = sessionStorage.getItem('ibs_supabase_session_v1') || localStorage.getItem('ibs_supabase_session_v1');
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed?.access_token) token = parsed.access_token;
   } catch (_) {}

   for (const recurso of ['vw_painel_projecao_pessoal_2026', 'projecao_pessoal_rcl_2026']){
    const resp = await fetch(`${sbUrl}/rest/v1/${recurso}?select=*&cod_ibge=eq.${encodeURIComponent(chave)}&limit=1`, {
     cache: 'no-store',
     headers: { apikey: sbKey, Authorization: 'Bearer ' + token, Accept: 'application/json' }
    });
    if (resp.status === 404 || resp.status === 400) continue;
    if (!resp.ok) break;
    const rows = await resp.json().catch(() => []);
    const row = Array.isArray(rows) && rows.length ? rows[0] : null;
    _cacheProj2026Eq.set(chave, row);
    return row;
   }
   _cacheProj2026Eq.set(chave, null);
   return null;
  } catch (err) {
   console.warn('[Equilíbrio Fiscal] Falha ao consultar projeção 2026 no Supabase:', err?.message || err);
   return null;
  } finally {
   _promProj2026Eq.delete(chave);
  }
 })();

 _promProj2026Eq.set(chave, prom);
 return prom;
}

/**
 * Calibra a projeção de pessoal 2026 (GND 3.1 consolidado da MSC) para o nível
 * da DTP do Poder Executivo (RGF) usando a razão histórica DTP Executivo / Pessoal 3.1 (2025),
 * evitando degrau artificial entre 2025 e 2026 em municípios com RPPS ou deduções LRF.
 */
function calibrarDtpExecutivo2026(proj2026, dtpExec2025Reais, opcoes = {}){
 if (!proj2026) return null;
 const pessoal31Proj2026 = _numOuNuloProj2026(proj2026.pessoal_31_proj_2026);
 if (pessoal31Proj2026 === null || pessoal31Proj2026 <= 0) return null;

 const {
  possuiRpps = null,
  limiarDivergencia = 0.95,
  fatorMinimo = 0.50,
  fatorMaximo = 1.05
 } = opcoes || {};

 const pessoal31Anual2025 = _numOuNuloProj2026(proj2026.pessoal_31_anual_2025);
 const rcl2026 = _numOuNuloProj2026(
  proj2026.rcl_ajustada_painel_2026 ??
  proj2026.rcl_ajustada_proj_2026 ??
  proj2026.rcl_ajustada_12m_rreo_2026
 );
 const dtp2025Num = _numOuNuloProj2026(dtpExec2025Reais);

 let dtpCalibrada2026 = pessoal31Proj2026;
 let fatorCalibracao = 1.0;
 let calibrado = false;
 let motivoCalibracao = 'SEM_CALIBRACAO_BASE_DIRETA';

 const base2025Valida =
  dtp2025Num !== null && dtp2025Num > 0 &&
  pessoal31Anual2025 !== null && pessoal31Anual2025 > 0;

 if (base2025Valida){
  const razao2025 = dtp2025Num / pessoal31Anual2025;
  const dentroDaFaixa = razao2025 >= fatorMinimo && razao2025 <= fatorMaximo;
  const precisaCalibrar =
   possuiRpps === true ||
   (possuiRpps === null && razao2025 < limiarDivergencia);

  if (precisaCalibrar && dentroDaFaixa){
   fatorCalibracao = Number(razao2025.toFixed(6));
   dtpCalibrada2026 = Number((pessoal31Proj2026 * fatorCalibracao).toFixed(2));
   calibrado = true;
   motivoCalibracao = possuiRpps === true ? 'CALIBRADO_RPPS_RAZAO_2025' : 'CALIBRADO_AUTO_RAZAO_2025';
  } else if (precisaCalibrar && !dentroDaFaixa){
   motivoCalibracao = 'RAZAO_2025_FORA_DA_FAIXA_IGNORADA';
  } else {
   motivoCalibracao = 'SEM_RPPS_OU_DIVERGENCIA_MINIMA';
  }
 } else {
  motivoCalibracao = 'BASE_2025_INDISPONIVEL';
 }

 const rclValida = (rcl2026 !== null && rcl2026 > 0) ? rcl2026 : null;
 const pctRcl2026 = rclValida !== null
  ? Number(((dtpCalibrada2026 / rclValida) * 100).toFixed(2))
  : null;

 const mesMsc = _numOuNuloProj2026(proj2026.ultimo_mes_msc_2026);
 const bimRreo = _numOuNuloProj2026(proj2026.bimestre_rreo_2026);
 const fonteResumo = proj2026.fonte_resumo_2026 || (
  'MSC mês ' + (mesMsc ?? '-') + ' + ' + (
   bimRreo !== null ? ('RREO ' + bimRreo + 'º Bim') :
   (proj2026.tipo_conta_rcl_2026 === 'MSC_2026_RCL_AJUSTADA' ? 'RCL via MSC' : 'RREO indisponível')
  )
 );

 const varPessoal31 = base2025Valida
  ? Number((((pessoal31Proj2026 / pessoal31Anual2025) - 1) * 100).toFixed(2))
  : _numOuNuloProj2026(proj2026.var_pessoal_31_proj_2026_vs_2025_pct);

 return {
  ano: 2026,
  dtp: dtpCalibrada2026,
  pessoal: dtpCalibrada2026,
  rcl_ajustada: rclValida,
  pct_rcl: pctRcl2026,
  projetado: true,
  calibrado_rpps: calibrado,
  motivo_calibracao: motivoCalibracao,
  fator_calibracao_2025: fatorCalibracao,
  pessoal_31_ente_bruto_2026: pessoal31Proj2026,
  var_pessoal_31_pct: varPessoal31,
  ultimo_mes_msc_2026: mesMsc,
  bimestre_rreo_2026: bimRreo,
  metodo_rcl: proj2026.metodo_rcl_painel_2026 || (proj2026.rcl_ajustada_proj_2026 != null ? 'PROJECAO_SAZONAL_2026' : 'RCL_12M_RREO_FALLBACK'),
  fonte: fonteResumo
 };
}
window.__HF_MODS__.calibrarDtpExecutivo2026 = calibrarDtpExecutivo2026;
function lerRclMensal(linhas,periodo){
 const valores=new Map(),conta='RREO3ReceitaCorrenteLiquidaAjustadaParaCalculoDosLimitesDaDespesaComPessoal';
 for(const r of linhas){
  if(r.anexo!=='RREO-Anexo 03'||r.periodicidade!=='B'||Number(r.periodo)!==periodo||r.cod_conta!==conta||!Number.isFinite(r.valor))continue;
  if(valores.has(r.coluna)&&valores.get(r.coluna)!==r.valor)return null;
  valores.set(r.coluna,r.valor);
 }
 const rcl=valores.get('TOTAL (ÚLTIMOS 12 MESES)');
 if(!Number.isFinite(rcl))return null;
 const meses=Array.from({length:12},(_,i)=>valores.get(i===0?'<MR>':'<MR-'+i+'>'));
 if(!meses.every(Number.isFinite)||Math.abs(meses.reduce((a,v)=>a+v,0)-rcl)>1)return {rcl};
 return {rcl,acumulado:meses.slice(0,periodo*2).reduce((a,v)=>a+v,0)};
}
function projetarDtpFechamento(historico,registros,ipca,fatorMsc){
 const a=registros[2025],b=registros[2026];
 const ponto=(valor,ano,mes,grupo,fmt)=>({valor,ano,mes,grupo,fmt});
 const dezembro25=ponto(historico[2025]?.executivo,2025,12,'terceiro',historico[2025]?.fe);
 const dezembro24=ponto(historico[2024]?.executivo,2024,12,'terceiro',historico[2024]?.fe);
 const dezembro26=ponto(b?.dtpDezembro,2026,12,'terceiro',b?.fmtDezembro);
 if(Number.isFinite(dezembro26.valor))return {valor:dezembro26.valor,metodo:'oficial',recente:dezembro26};
 const cortes=[['executivo','segundo','fe',8],['dtpJunho','primeiro','fmtJunho',6],['dtpAbril','primeiro','fmtAbril',4]];
 const corte=cortes.find(([campo])=>b?.[campo]>0);
 const recente=corte?ponto(b[corte[0]],2026,corte[3],corte[1],b[corte[2]]):dezembro25;
 const comparavel=corte?ponto(a?.[corte[0]],2025,corte[3],corte[1],a?.[corte[2]]):dezembro24;
 const anterior=comparavel.valor>0?comparavel:dezembro25;
 if(recente.valor>0&&anterior.valor>0&&recente!==anterior){
  const intervalo=(recente.ano-anterior.ano)*12+recente.mes-anterior.mes;
  const faltam=(2026-recente.ano)*12+12-recente.mes;
  const ipcaComparacao=recente.ano===2025?1+ipcaHistorico.get(2025)/100:ipca;
  const fatorAnual=(recente.valor/anterior.valor)**(12/intervalo);
  const valor=recente.valor*fatorAnual**(faltam/12);
  return {valor,metodo:'rgf',recente,anterior,fator:fatorAnual/ipcaComparacao,faltam};
 }
 if(corte)return {valor:recente.valor,metodo:'referencia',recente};
 return Number.isFinite(fatorMsc)&&Number.isFinite(dezembro25.valor)
  ?{valor:dezembro25.valor*ipca*fatorMsc,metodo:'msc',fator:fatorMsc}:null;
}
const cortesRcl=new Map([[10,'outubro'],[8,'agosto'],[6,'junho']]);
function projetarRclFechamento(fechamento,registros,ipca){
 if(!Number.isFinite(fechamento))return null;
 const anterior=registros[2025],atual=registros[2026];
 for(const mes of cortesRcl.keys()){
  const a=anterior?.['acumulado'+mes],b=atual?.['acumulado'+mes];
  if(a>0&&Number.isFinite(b)&&b>=0&&fechamento>=a){
   const fator=b/(a*ipca),saldo=(fechamento-a)*ipca*fator;
   return {metodo:'mensal',mes,a,b,fator,saldo,valor:b+saldo};
  }
  const rcl=reg=>reg?.['rcl'+mes]??(mes===8?reg?.rcl:null);
  const anterior12=rcl(anterior),atual12=rcl(atual);
  if(anterior12>0&&Number.isFinite(atual12)&&atual12>=0){
   const fator=atual12/(anterior12*ipca);
   return {metodo:'12 meses',mes,a:anterior12,b:atual12,fator,valor:fechamento*ipca*fator};
  }
 }
 return null;
}
function fontesEquilibrioFiscal(codigo,lerPagina){
 const raiz='https://apidatalake.tesouro.gov.br/ords/cdwhprd/siconfi/tt/';
 function endereco(rota,parametros){
  return raiz+rota+'?'+new URLSearchParams({...parametros,id_ente:codigo});
 }
 const formatos={q:['Q','RGF'],ss:['S','RGF Simplificado'],s:['S','RGF'],qs:['Q','RGF Simplificado']};
 function urlRgf(ano,grupo,poder,formato='q',anexo='RGF-Anexo 01'){
  const [periodicidade,tipo]=formatos[formato];
  return endereco('rgf',{an_exercicio:ano,in_periodicidade:periodicidade,nr_periodo:grupo==='primeiro'?1:grupo==='segundo'?2:periodicidade==='Q'?3:2,
   co_tipo_demonstrativo:tipo,no_anexo:anexo,co_esfera:'M',co_poder:poder});
 }
 function urlMsc(ano){
  return endereco('msc_orcamentaria',{an_referencia:ano,me_referencia:8,co_tipo_matriz:'MSCC',classe_conta:6,id_tv:'ending_balance'});
 }
 function urlRreo(ano,simplificado=false,periodo=4){
  return endereco('rreo',{an_exercicio:ano,nr_periodo:periodo,co_tipo_demonstrativo:simplificado?'RREO Simplificado':'RREO',no_anexo:'RREO-Anexo 03',co_esfera:'M'});
 }
 async function paginas(url,filtro,processar){
  const u=new URL(url);
  u.searchParams.set('q',JSON.stringify(filtro));
  u.searchParams.set('limit','5000');
  let offset=0;
  while(true){
   u.searchParams.set('offset',String(offset));
   const d=await lerPagina(u);
   if(!Array.isArray(d.items)||d.count!==d.items.length||d.offset!==offset||typeof d.hasMore!=='boolean'||(d.hasMore&&!d.count))throw Error('Resposta incompleta do Siconfi');
   for(const r of d.items){
    if(Number(r.cod_ibge)!==codigo||Number(r.exercicio)!==Number(u.searchParams.get('an_exercicio')||u.searchParams.get('an_referencia')))throw Error('Ente ou exercício divergente');
    processar(r);
   }
   if(!d.hasMore)return;
   offset+=d.count;
  }
 }
 async function rgf(ano,grupo,poder,preferido){
  const opcoes=preferido?[preferido,...(grupo==='terceiro'?['q','ss','s','qs']:[])]:grupo==='segundo'?['q','qs']:['q','qs','s','ss'];
  let parcial=null;
  for(const fmt of new Set(opcoes)){
   const inst=new Map(),rcls=new Set(),url=urlRgf(ano,grupo,poder,fmt);
   const u=new URL(url);
   let temLinhas=false;
   await paginas(url,{cod_conta:{$in:['DespesaComPessoalTotal','ReceitaCorrenteLiquidaAjustada']},coluna:'Valor'},r=>{
    if(r.co_poder!==poder||r.anexo!=='RGF-Anexo 01'||r.periodicidade!==u.searchParams.get('in_periodicidade')||Number(r.periodo)!==Number(u.searchParams.get('nr_periodo')))throw Error('Período do RGF divergente');
    if(r.coluna!=='Valor'||!Number.isFinite(r.valor)||!['DespesaComPessoalTotal','ReceitaCorrenteLiquidaAjustada'].includes(r.cod_conta))return;
    temLinhas=true;
    if(r.cod_conta==='DespesaComPessoalTotal'){
     if(inst.has(r.instituicao)&&inst.get(r.instituicao)!==r.valor)throw Error('Despesa de Pessoal ambígua');
     inst.set(r.instituicao,r.valor);
    }
    if(r.cod_conta==='ReceitaCorrenteLiquidaAjustada'&&poder==='E'&&ano>=2019)rcls.add(r.valor);
   });
   if(!temLinhas)continue;
   const rcl=rcls.size===1?[...rcls][0]:null;
   if(inst.size)return {dtp:[...inst.values()].reduce((a,b)=>a+b,0),rcl:rcl??parcial?.rcl??null,fmt,anexoDtp:'01'};
   parcial??={dtp:null,rcl,fmt};
   if(grupo!=='terceiro'||poder!=='E')return parcial;
  }
  if(grupo==='terceiro'&&poder==='E'){
   const conta='DespesaTotalComPessoalDemonstrativoSimplificado',anexo='RGF-Anexo 06';
   for(const fmt of new Set(opcoes)){
    const url=urlRgf(ano,grupo,poder,fmt,anexo),u=new URL(url),valores=new Set();
    await paginas(url,{cod_conta:conta,coluna:'VALOR'},r=>{
     if(r.co_poder!=='E'||r.anexo!==anexo||r.periodicidade!==u.searchParams.get('in_periodicidade')||Number(r.periodo)!==Number(u.searchParams.get('nr_periodo')))throw Error('Demonstrativo simplificado divergente');
     if(r.cod_conta===conta&&r.coluna?.toUpperCase()==='VALOR'&&Number.isFinite(r.valor)&&r.valor>=0)valores.add(r.valor);
    });
    if(valores.size>1)throw Error('Despesa de Pessoal ambígua no Anexo 6');
    if(valores.size===1)return {dtp:[...valores][0],rcl:parcial?.rcl??null,fmt,anexoDtp:'06'};
   }
  }
  return parcial;
 }
 async function rclAgosto(ano){
  const conta='RREO3ReceitaCorrenteLiquidaAjustadaParaCalculoDosLimitesDaDespesaComPessoal';
  const coluna='TOTAL (ÚLTIMOS 12 MESES)';
  for(const simplificado of [false,true]){
   const valores=new Set();
   await paginas(urlRreo(ano,simplificado),{cod_conta:conta,coluna},r=>{
    if(r.anexo==='RREO-Anexo 03'&&Number(r.periodo)===4&&r.periodicidade==='B'&&r.cod_conta===conta&&r.coluna===coluna&&Number.isFinite(r.valor))valores.add(r.valor);
   });
   if(valores.size===1)return {rcl:[...valores][0],fonte:simplificado?'rreos':'rreo'};
   if(valores.size>1)throw Error('RCL ambígua');
  }
  return null;
 }
 async function rclMensal(ano,mes){
  const periodo=mes/2;
  const conta='RREO3ReceitaCorrenteLiquidaAjustadaParaCalculoDosLimitesDaDespesaComPessoal';
  let parcial=null,erro=null;
  for(const simplificado of [false,true]){
   const linhas=[];
   try{
    await paginas(urlRreo(ano,simplificado,periodo),{cod_conta:conta},r=>linhas.push(r));
   }catch(e){erro=e;continue;}
   const leitura=lerRclMensal(linhas,periodo);
   if(leitura?.acumulado!=null)return {...leitura,tipo:simplificado?2:1};
   if(leitura&&!parcial)parcial={...leitura,tipo:simplificado?2:1};
  }
  if(parcial)return parcial;
  if(mes!==10){
   const junho=mes===6,grupo=junho?'primeiro':'segundo';
   for(const formato of junho?['s','ss']:['q','qs']){
    try{
     const r=await rgf(ano,grupo,'E',formato);
     if(Number.isFinite(r?.rcl))return {rcl:r.rcl,tipo:0,formato};
    }catch(e){erro=e;}
   }
  }
  if(erro)throw erro;
  return null;
 }
 async function msc(ano){
  const centavos={excetoIntra:0,intra:0},vistos=new Set();
  await paginas(urlMsc(ano),{conta_contabil:{$like:'62213%'},natureza_despesa:{$like:'31%'}},r=>{
   if(r.mes_referencia!==8||r.tipo_matriz!=='MSCC'||r.classe_conta!==6||r.tipo_valor!=='ending_balance')throw Error('MSC fora do período');
   if(!String(r.poder_orgao).startsWith('1'))return;
   const nd=String(r.natureza_despesa||'');
   if(!String(r.conta_contabil).startsWith('62213')||!nd.startsWith('31'))return;
   if(!Number.isFinite(r.valor)||!['C','D'].includes(r.natureza_conta))throw Error('Saldo inválido');
   const chave=r.poder_orgao+'|'+r.entrada_msc;
   if(vistos.has(chave))throw Error('Lançamento duplicado');
   vistos.add(chave);
   centavos[nd.slice(2,4)==='91'?'intra':'excetoIntra']+=Math.round(r.valor*100)*(r.natureza_conta==='C'?1:-1);
  });
  return vistos.size?{excetoIntra:centavos.excetoIntra/100,intra:centavos.intra/100}:null;
 }
 return {urlRgf,urlRreo,urlMsc,rgf,rclAgosto,rclMensal,msc};
}

function criarEquilibrioFiscal(){
 const origemConsulta='https://consulta-fiscal-siconfi-municipal.sweetowlet41.chatgpt.site';
 const conectado=location.origin===origemConsulta;
 let historicoBase=JSON.parse(el('fpNacional').textContent||'{}'),fpNacionalCarregado=Object.keys(historicoBase).length>10;
 const adicionais=JSON.parse(el('fpConferidos').textContent);
 let fpNacionalPromise=null;
 async function garantirFpNacional(){
  if(fpNacionalCarregado)return;
  if(fpNacionalPromise)return fpNacionalPromise;
  fpNacionalPromise=(async()=>{
   try{
    const resp=await fetch((window.IBS_API_BASE||'')+'/api/v1/equilibrio-fiscal/serie-nacional');
    if(!resp.ok)throw new Error('HTTP '+resp.status);
    const dados=await resp.json();
    Object.assign(historicoBase,dados);
    fpNacionalCarregado=true;
    cidades.clear();
   }catch(err){
    console.warn('Falha ao carregar série nacional fiscal:',err);
   }finally{
    fpNacionalPromise=null;
   }
  })();
  return fpNacionalPromise;
 }
 const cidades=new Map(),tentadas=new Set();
 const exigeConsultaConectada=new Set();
 const proj2026PorMun=new Map(),rppsInfoPorMun=new Map(),proj2026PromPorMun=new Map();

 async function garantirProjecao2026Mun(codigo){
  const cod=Number(codigo);
  if(!Number.isFinite(cod)||cod<=0)return null;
  if(proj2026PorMun.has(cod))return proj2026PorMun.get(cod);
  if(proj2026PromPorMun.has(cod))return proj2026PromPorMun.get(cod);
  const prom=(async()=>{
   try{
    const [proj,siconfiRows]=await Promise.all([
     buscarProjecao2026Supabase(cod).catch(()=>null),
     (window.SupabaseIBS&&typeof window.SupabaseIBS.buscarSiconfiFiscalPorMunicipio==='function')
      ?window.SupabaseIBS.buscarSiconfiFiscalPorMunicipio(cod).catch(()=>[])
      :Promise.resolve([])
    ]);
    let dtp2025Siconfi=null,possuiRpps=null;
    if(Array.isArray(siconfiRows)&&siconfiRows.length){
     const r25=siconfiRows.find(r=>Number(r.ano)===2025);
     if(r25){
      dtp2025Siconfi=_numOuNuloProj2026(r25.dtp_exec);
      const cRpps=_numOuNuloProj2026(r25.res_primario_com_rpps);
      const sRpps=_numOuNuloProj2026(r25.res_primario_sem_rpps);
      if(cRpps!==null&&sRpps!==null){
       possuiRpps=Math.abs(cRpps-sRpps)>1000?true:null;
      }
     }
    }
    rppsInfoPorMun.set(cod,{dtp2025Siconfi,possuiRpps});
    proj2026PorMun.set(cod,proj||null);
    return proj||null;
   }catch(err){
    console.warn('[Equilíbrio Fiscal] Erro ao carregar projeção 2026:',err?.message||err);
    proj2026PorMun.set(cod,null);
    return null;
   }finally{
    proj2026PromPorMun.delete(cod);
   }
  })();
  proj2026PromPorMun.set(cod,prom);
  return prom;
 }
 let controle=null,ultimoCodigo=null,tarefa=null;
 const opcaoHospital=el('fpHospital'),escolhasHospital=new Set();
 // Fundo Municipal de Saúde de Balneário Camboriú, fonte 106772. Valores mensais em centavos.
 const macTJSC={
  2019:{repasses:[0,0,0,0,0,0,0,0,0,0,0,200129514],rendimentos:[]},
  2020:{repasses:[100016677,100016850,100031528,100043203,100027931,100023089,200033607,200037369,0,0,600312500,200037796],rendimentos:[]},
  2021:{repasses:[200022421,200033098,200014947,200052965,200065074,100013447,100047295,100029109,100040108,100069094,100044033,100086707],rendimentos:[]},
  2022:{repasses:[100110822,100089103,100065863,100134329,100077719,100064104,100079935,0,200000000,100979986,100097571,100081189],rendimentos:[]},
  2023:{repasses:[0,200205716,100104941,100117296,100076300,100099972,100000000,100000000,100000000,100000000,100000000,100000000],rendimentos:[]},
  2024:{repasses:[100613344,100114459,100041833,100041253,0,200341063,200264342,200077310,200079845,200078163,200080621,200143232],rendimentos:[0,0,0,0,0,0,11873573,4140695,3849068,4284812,3930760,4115824]},
  2025:{repasses:[106407900,612377521,306460239,306147965,306245258,306151848,306145347,306318922,306150180,306245423,306151935,0],rendimentos:[4743437,5462862,7774349,9454265,10560439,9897804,11975149,11693338,11804269,12144355,9294504,7853270]}
 };
 // Balancetes de despesa do FMS (UG 4), UO 20002, grupo 3.1. Valores nominais em centavos.
 const pessoalHospitalBC={
  2019:{emissoes:2907047954,anulacoes:27593703},
  2020:{emissoes:3626894638,anulacoes:274370214},
  2021:{emissoes:4263493768,anulacoes:97223951},
  2022:{emissoes:4723483317,anulacoes:215398151},
  2023:{emissoes:4969934434,anulacoes:54126695},
  2024:{emissoes:5716891430,anulacoes:381474976},
  2025:{emissoes:5717702337,anulacoes:18576447}
 };
 function empenhadoHospitalBC(ano){
  const r=pessoalHospitalBC[ano];
  return r?(r.emissoes-r.anulacoes)/100:null;
 }
 function valoresMacTJSC(ano,mes=12){
  const dados=macTJSC[ano];
  const reais=valores=>valores.slice(0,mes).reduce((soma,centavos)=>soma+centavos,0)/100;
  const rendimentos=dados?reais(dados.rendimentos):0;
  const repasses=dados?reais(dados.repasses):0;
  return {rendimentos,repasses,deducao:0.95*(rendimentos+repasses)};
 }
 function fechamentoSemHospitalBC(fechamento,registros,ipca){
  if(!Number.isFinite(fechamento))return null;
  const ajustados={};
  for(const ano of [2025,2026]){
   const base=registros[ano]||{},r={...base};
   for(const mes of cortesRcl.keys()){
    const acumulado=valoresMacTJSC(ano,mes).deducao;
    const ultimos12=valoresMacTJSC(ano-1).deducao-valoresMacTJSC(ano-1,mes).deducao+acumulado;
    if(Number.isFinite(base['acumulado'+mes]))r['acumulado'+mes]=base['acumulado'+mes]-acumulado;
    if(Number.isFinite(base['rcl'+mes]))r['rcl'+mes]=base['rcl'+mes]-ultimos12;
    if(mes===8&&Number.isFinite(base.rcl))r.rcl=base.rcl-ultimos12;
   }
   ajustados[ano]=r;
  }
  return projetarRclFechamento(fechamento-valoresMacTJSC(2025).deducao,ajustados,ipca);
 }
 const anosHistoricos=[2025,2015,2019,2024,2023,2022,2021,2020,2018,2017,2016];
 const finito=Number.isFinite;
 function restaurar(codigo){
  if(!fpNacionalCarregado)garantirFpNacional();
  if(cidades.has(codigo))return cidades.get(codigo);
  const b={terceiro:{},segundo:{},msc:{}};
  for(const [i,r] of (historicoBase[codigo]||[]).entries()){
   if(r)b.terceiro[2015+i]={fe:r[0],executivo:r[1],rcl:r[2]};
  }
  function combinar(d){
   if(!d)return;
   for(const g of ['terceiro','segundo','msc'])for(const [a,r] of Object.entries(d[g]||{})){
    b[g][a]={...b[g][a],...r};
   }
  }
  combinar(adicionais[codigo]);
  if(codigo===4208203){
   combinar(JSON.parse(el('rgfItajai').textContent));combinar({msc:JSON.parse(el('empenhosAgostoItajai').textContent)});
  }
  try{combinar(JSON.parse(localStorage.getItem('ibs-fiscal-executivo-agosto-v3-'+codigo)));}catch{}
  cidades.set(codigo,b);return b;
 }
 const totalEmpenhos=r=>finito(r?.excetoIntra)&&finito(r?.intra)?r.excetoIntra+r.intra:null;
 let janelaConectada=null,retorno=null;
 if(el('fpSalvarDados')){
  el('fpSalvarDados').hidden=!conectado;
  el('fpSalvarDados').onclick=()=>{
   const codigo=municipio.codigo,dados=restaurar(codigo);
   const url=URL.createObjectURL(new Blob([JSON.stringify({tipo:'equilibrio-fiscal-executivo-agosto-v3',codigo,dados})],{type:'application/json'}));
   const a=document.createElement('a');a.href=url;a.download='Equilibrio-fiscal-'+codigo+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
 }
 if(el('fpImportarLabel'))el('fpImportarLabel').hidden=conectado;
 if(el('fpImportar'))el('fpImportar').onchange=async e=>{
  const campo=e.target,arquivo=campo.files[0],codigo=municipio.codigo;if(!arquivo)return;
  try{
   if(arquivo.size>100000)throw Error();
   const d=JSON.parse(await arquivo.text());
   if(d.tipo!=='equilibrio-fiscal-executivo-agosto-v3'||d.codigo!==codigo||!d.dados||!['msc','terceiro','segundo'].every(g=>d.dados[g]&&typeof d.dados[g]==='object'&&Object.values(d.dados[g]).every(v=>v&&typeof v==='object')))throw Error();
   if(codigo!==municipio.codigo)return;
   if(controle)controle.abort();receberConferencia(d.dados,codigo);
   exibirProjecao();estado('Gráfico e tabela atualizados com os dados importados de '+municipio.nome+'.');
  }catch{if(codigo===municipio.codigo)estado('Selecione o arquivo fiscal baixado para '+municipio.nome+' na consulta conectada.');}
  finally{campo.value='';}
 };
 const tokenSolicitado=new URLSearchParams(location.search).get('retornoFiscal');
 function receberConferencia(dados,codigo){
  const b=restaurar(codigo);
  for(const g of ['terceiro','segundo','msc']){
   for(const [a,campos] of Object.entries(dados[g]||{})){
    if(!Number.isInteger(+a)||+a<(g==='terceiro'?2015:2025)||+a>(g==='terceiro'?2025:2026))continue;
    const reg=b[g][a]??={};
    for(const k of g==='msc'?['excetoIntra','intra']:['executivo','dtpAbril','dtpJunho','dtpDezembro','fmtAbril','fmtJunho','fmtDezembro','rcl','fe','anexoDtp','fonte','rcl6','rcl8','rcl10','acumulado6','acumulado8','acumulado10','tipo6','tipo8','tipo10','tipoRclFechamento','fmtRcl6','fmtRcl8']){
     const v=campos[k];
     if(['fe','fl','fmtAbril','fmtJunho','fmtDezembro','fmtRcl6','fmtRcl8'].includes(k)?['q','qs','s','ss'].includes(v):k==='fonte'?['rgf','rreo','rreos'].includes(v):k==='anexoDtp'?['01','06'].includes(v):finito(v))reg[k]=v;
    }
   }
  }
  try{localStorage.setItem('ibs-fiscal-executivo-agosto-v3-'+codigo,JSON.stringify(b));}catch{}
 }
 window.addEventListener('message',e=>{
  if(!retorno||e.origin!==origemConsulta||e.source!==janelaConectada||e.data?.token!==retorno||e.data?.tipo!=='fiscal-executivo-agosto-v3')return;
  if(!Number.isInteger(e.data.codigo)||!perfilPorCodigo.has(e.data.codigo)||!e.data.dados)return;
  receberConferencia(e.data.dados,e.data.codigo);
  if(municipio.codigo===e.data.codigo&&!el('equilibrioFiscal').hidden){
   if(controle)controle.abort();
   if(!plano(restaurar(e.data.codigo),'todos',false).length)exigeConsultaConectada.delete(e.data.codigo);
   exibirProjecao();estado('Dados recebidos da consulta conectada ao Siconfi.');
  }
 });
 function enviarConferencia(codigo,b){
  if(conectado&&window.opener&&tokenSolicitado&&/^[-\w]{16,64}$/.test(tokenSolicitado)){
   try{window.opener.postMessage({tipo:'fiscal-executivo-agosto-v3',token:tokenSolicitado,codigo,dados:b},'*');}catch{}
  }
 }
 if(el('fpConectar'))el('fpConectar').onclick=e=>{
  if(conectado||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  const token=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
  const destino=new URL(el('fpConectar').href);destino.searchParams.set('retornoFiscal',token);
  const nova=window.open(destino.href,'_blank');
  if(nova){e.preventDefault();janelaConectada=nova;retorno=token;}
 };
 function indiceLRF(dtp,rcl){
  return finito(dtp)&&finito(rcl)&&rcl>0?dtp/rcl:null;
 }
 function calcularProjecao(){
  const registros=restaurar(municipio.codigo),empenhosAgosto=registros.msc;
  const c=model.cenario,real={...c,modo:'real'};
  const emMilhoes=(v,ano)=>finito(v)?v*fatorMonetario(ano,real)/1e6:null;
  const emPrecosBase=(v,ano)=>Number.isFinite(v)?v*fatorMonetario(ano,real)/fatorMonetario(ano,c):null;
  const historico=registros.terceiro;
  const empenhos25=totalEmpenhos(empenhosAgosto[2025]),empenhos26=totalEmpenhos(empenhosAgosto[2026]);
  const empenhos25Corrigidos=empenhos25==null?null:empenhos25*fatorMonetario(2025,real);
  const fatorDtp=empenhos25Corrigidos>0&&empenhos26!=null?empenhos26/empenhos25Corrigidos:null;
  const ipca2026=fatorMonetario(2025,real);
  const semHospital=escolhasHospital.has(municipio.codigo);
  const semHospitalBC=municipio.codigo===4202008&&semHospital;
  const semMarieta=municipio.codigo===4208203&&semHospital;
  let fechamentoRcl=semHospitalBC
   ?fechamentoSemHospitalBC(historico[2025]?.rcl,registros.segundo,ipca2026)
   :projetarRclFechamento(historico[2025]?.rcl,registros.segundo,ipca2026);
  function dtpHistorica(ano){
   const valor=historico[ano]?.executivo;
   const deducao=semHospitalBC&&ano>=2019&&ano<=2025?empenhadoHospitalBC(ano):0;
   return finito(valor)&&finito(deducao)?emMilhoes(valor-deducao,ano):null;
  }
  const anoBaseDtp=semHospitalBC?2019:2015;
  const baseDtp=dtpHistorica(anoBaseDtp);
  let fechamentoDtp=projetarDtpFechamento(historico,registros.segundo,ipca2026,fatorDtp);
  const proj2026Sb=proj2026PorMun.get(municipio.codigo)||null;
  if(proj2026Sb&&fechamentoDtp?.metodo!=='oficial'){
   const rppsInfo=rppsInfoPorMun.get(municipio.codigo)||{};
   let dtp2025Base=finito(historico[2025]?.executivo)?historico[2025].executivo:rppsInfo.dtp2025Siconfi;
   if(semHospitalBC&&finito(dtp2025Base)){
    const ded25=empenhadoHospitalBC(2025);
    if(finito(ded25))dtp2025Base=Math.max(0,dtp2025Base-ded25);
   }
   const cal2026=calibrarDtpExecutivo2026(proj2026Sb,dtp2025Base,{possuiRpps:rppsInfo.possuiRpps??null});
   if(cal2026&&finito(cal2026.dtp)){
    fechamentoDtp={
     valor:cal2026.dtp,
     metodo:'msc_rreo_sb',
     calibrado:cal2026.calibrado_rpps,
     fatorCalibracao:cal2026.fator_calibracao_2025,
     pessoal31Bruto:cal2026.pessoal_31_ente_bruto_2026,
     fonte:cal2026.fonte,
     projMeta:cal2026
    };
    if(!semHospitalBC&&finito(cal2026.rcl_ajustada)&&cal2026.rcl_ajustada>0){
     fechamentoRcl={
      metodo:'msc_rreo_sb',
      mes:proj2026Sb.mes_fim_rreo_2026||10,
      valor:cal2026.rcl_ajustada,
      fonte:cal2026.fonte
     };
    }
   }
  }
  const dtp26=fechamentoDtp==null?null:fechamentoDtp.valor/1e6;
  const k26=fechamentoRcl==null?null:fechamentoRcl.valor/1e6;
  const crescimentoDtp=dtp26!=null&&baseDtp>0?(dtp26/baseDtp)**(1/(2026-anoBaseDtp))-1:null;
  const anuais=new Map(model.annual.map(r=>[r.y,r]));
  const linhas=[];
  let x19=null,x26=null,taxaY=null;
  for(let ano=2015;ano<=2045;ano++){
   const obs=historico[ano],base=anuais.get(ano);
   let dtp=ano<2026?dtpHistorica(ano):null;
   let k=null,receita=null,x=null,z=null,soma=null,v=null;
   if(ano===2026)dtp=dtp26;
   if(ano>=2027&&crescimentoDtp!=null)dtp=dtp26*(1+crescimentoDtp)**(ano-2026);
   if(ano>=2019 && ano<=2026){
    k=ano===2026?k26:emMilhoes(obs?.rcl,ano);
    if(semHospitalBC&&ano<=2025&&k!=null)k-=emMilhoes(valoresMacTJSC(ano).deducao,ano);
    receita=emPrecosBase(base?.bruto,ano);
    x=k==null||receita==null?null:k-receita;
    if(ano===2019)x19=x;
    if(ano===2026){
     x26=x;
     taxaY=x19>0&&x26>0?(x26/x19)**(1/7)-1:null;
    }
   }else if(ano>=2027){
    if(taxaY!=null){
     x=x26*(1+taxaY)**(ano-2026);
     if(semMarieta)x-=205*(1+taxaY)**(ano-2027);
     z=x;
    }
    soma=emPrecosBase(base?.somaSimulada,ano);
    v=z==null||soma==null?null:z+soma;
    receita=emPrecosBase(base?.bruto,ano);
   }
   const rclSemReforma=ano<=2026?k:v;
   let rclComReforma=k;
   if(ano>=2027 && rclSemReforma!=null && soma!=null && receita!=null){
    rclComReforma=rclSemReforma-soma+receita;
   }
   const lrfSemReforma=indiceLRF(dtp,rclSemReforma),lrfComReforma=indiceLRF(dtp,rclComReforma);
   linhas.push({ano,dtp,rclSemReforma,rclComReforma,lrfSemReforma,lrfComReforma,k,receita,x,z,soma,v});
  }
  return {linhas,crescimentoDtp,anoBaseDtp,taxaY,fechamentoDtp,fechamentoRcl,ipca2026,empenhos25,empenhos25Corrigidos,empenhos26};
 }
 const seriesFiscaisOcultas=new Set();
 const graficoValores={
  legenda:'fpLegenda',titulo:'Despesa de Pessoal e RCL com e sem reforma',
  series:[
   ['dtp','Despesa Total com Pessoal do Executivo','#D94624'],
   ['rclSemReforma','RCL sem reforma','#5E4B3C'],
   ['rclComReforma','RCL com reforma','#008A5B']
  ],
  eixo:v=>nf(v,0),valor:v=>'R$ '+nf(v)+' mi',escalaMinima:1
 };
 const graficoLRF={
  legenda:'fpLegendaLRF',titulo:'Evolução do índice da LRF com e sem reforma',
  series:[
   ['lrfSemReforma','Sem reforma','#5E4B3C'],
   ['lrfComReforma','Com reforma','#008A5B']
  ],
  limites:[
   [.54,'Limite Máximo'],
   [.513,'Limite Prudencial'],
   [.486,'Limite de Alerta']
  ],
  eixo:(v,passo)=>pct(v,Math.max(0,-Math.floor(Math.log10(passo*100/2)))),valor:v=>pct(v),escalaMinima:.01
 };
 const graficoFundeb={
  ...graficoValores,legenda:'fpLegendaFundeb',titulo:'Contribuição ao Fundeb com e sem reforma',
  series:[['sem','Sem reforma · ICMS integral','#5E4B3C'],['com','Com reforma · ICMS e IBS','#008A5B']]
 };
 const faixasLrf=[
  ['Abaixo do alerta','#E2F5EE'],
  ['Faixa de alerta','#F9F4EB'],
  ['Faixa prudencial','#FCECE8'],
  ['Limite máximo atingido','#FCECE8']
 ];
 let anoLrf=2026;
 function apresentarAnoLrf(linha){
  const [maximo,prudencial,alerta]=graficoLRF.limites.map(([valor])=>valor);
  el('fpLrfCartoes').innerHTML=graficoLRF.series.map(([campo,nome,cor])=>{
   const valor=linha[campo],margem=maximo-valor;
   const faixa=!Number.isFinite(valor)?'':faixasLrf[valor>=maximo?3:valor>=prudencial?2:valor>=alerta?1:0][0];
   const texto=!Number.isFinite(valor)?'Índice indisponível':Math.abs(margem)<1e-10?'No limite máximo':
    nf(Math.abs(margem)*100,2)+' p.p. '+(margem>0?'abaixo':'acima')+' do limite máximo';
   return '<div class="fp-lrf-cartao" style="--cenario:'+cor+'"><span>'+nome+'</span><strong>'+
    (Number.isFinite(valor)?pct(valor):'—')+'</strong><span>'+texto+'</span>'+(faixa?'<small>'+faixa+'</small>':'')+'</div>';
  }).join('');
 }
 function graficoProjecao(linhas,graf,config,atualizarLegenda=true){
  const lrf=config===graficoLRF;
  if(lrf){
   const seletor=el('fpLrfAno');
   const indices=linhas.filter(l=>config.series.some(([campo])=>Number.isFinite(l[campo])));
   const linha=indices.find(l=>l.ano===anoLrf)??indices.at(-1)??linhas[0];
   if(atualizarLegenda){
    el('fpLrfFaixas').innerHTML=faixasLrf.map(([nome,cor])=>
     '<span><i aria-hidden="true" style="--faixa:'+cor+'"></i>'+nome+'</span>').join('');
    seletor.innerHTML=indices.map(l=>'<option value="'+l.ano+'">'+l.ano+'</option>').join('');
    seletor.disabled=!indices.length;
    seletor.onchange=()=>{
     anoLrf=Number(seletor.value);
     graficoProjecao(linhas,graf,config,false);
    };
   }
   if(linha){
    anoLrf=linha.ano;
    seletor.value=String(anoLrf);
    apresentarAnoLrf(linha);
   }
  }
  const series=config.series,legenda=el(config.legenda);
  if(atualizarLegenda){
   legenda.innerHTML=series.map(([campo,nome,cor])=>'<label class="fp-serie"><input type="checkbox" data-fp-serie="'+campo+'"'+
    (seriesFiscaisOcultas.has(campo)?'':' checked')+' aria-label="'+nome+'" aria-controls="'+graf.id+'"><i aria-hidden="true" style="--fill:' +cor+'"></i><span>'+nome+'</span></label>').join('');
   legenda.onchange=e=>{
    const campo=e.target.dataset.fpSerie;
    if(!campo)return;
    if(e.target.checked)seriesFiscaisOcultas.delete(campo);
    else seriesFiscaisOcultas.add(campo);
    graficoProjecao(linhas,graf,config,false);
   };
  }
  const campos=series.filter(([campo])=>!seriesFiscaisOcultas.has(campo));
  const pontos=linhas.flatMap(l=>campos.map(([k])=>l[k])).filter(Number.isFinite);
  if(!pontos.length){
   const aviso=campos.length?'Dados insuficientes para as séries selecionadas.':'Selecione uma série na legenda para exibir o gráfico.';
   graf.innerHTML='<p role="status">'+aviso+'</p>';
   graf.onpointerover=graf.onpointerdown=graf.onfocusin=graf.onpointerleave=graf.onfocusout=graf.onkeydown=null;
   return;
  }
  const limites=config.limites??[];
  const left=76,right=limites.length?752:889,top=54,bottom=342;
  const menor=lrf?Math.min(.45,...pontos):Math.min(0,...pontos);
  const maior=Math.max(lrf ? .56 : config.escalaMinima,...pontos,...limites.map(([valor])=>valor));
  const amplitude=maior-menor;
  const ordem=10**Math.floor(Math.log10(amplitude/4));
  const passo=([1,2,2.5,5,10].find(n=>n*ordem>=amplitude/4)??10)*ordem;
  const min=Math.floor(menor/passo)*passo,max=Math.ceil(maior/passo)*passo;
  const primeiro=linhas[0].ano,ultimo=linhas.at(-1).ano;
  const dx=(right-left)/(ultimo-primeiro),x=a=>left+dx*(a-primeiro),y=v=>bottom-(bottom-top)*(v-min)/(max-min);
  let svg='<svg viewBox="0 0 920 380" role="group" aria-label="'+config.titulo+' de '+primeiro+' a '+ultimo+'"><g font-family="Rawline, Raleway, system-ui, sans-serif" fill="'+(lrf?'#5E4B3C':'#2B1D12')+'" font-size="12">';
  const divisao=x(2025.5);
  if(lrf){
   const bordas=[min,...limites.map(([valor])=>valor).reverse(),max];
   for(const [i,[,cor]] of faixasLrf.entries()){
    const inicio=bordas[i],fim=bordas[i+1];
    svg+='<rect x="'+left+'" y="'+y(fim)+'" width="'+(right-left)+'" height="'+(y(inicio)-y(fim))+'" fill="'+cor+'"/>';
   }
  }
  if(!lrf)svg+='<rect x="'+divisao+'" y="32" width="'+(right-divisao)+'" height="'+(bottom-32)+'" fill="#F9F4EB"/>';
  svg+='<text x="'+left+'" y="23" font-weight="650">Realizado</text><text x="'+(divisao+12)+'" y="23" font-weight="650">Projeção</text>';
  for(let v=min;v<=max+passo*.001;v+=passo)svg+='<path d="M'+left+' '+y(v)+'H'+right+'" stroke="'+(lrf?'#E3D5BE':'#E3D5BE')+'"/><text text-anchor="end" x="'+(left-8)+'" y="'+(y(v)+4)+'">'+config.eixo(v,passo)+'</text>';
  for(const a of [primeiro,2025,2030,2035,2040,ultimo])svg+='<text text-anchor="middle" x="'+x(a)+'" y="365">'+a+'</text>';
  svg+='<path d="M'+divisao+' 32V'+bottom+'" stroke="#5E4B3C" stroke-dasharray="4 4"/>';
  if(config===graficoValores){
   svg+='<text x="'+right+'" y="23" text-anchor="end">R$ milhões de dezembro de 2026</text>';
  }
  if(config===graficoFundeb){
   const transicaoX=x(2029);
   svg+='<path d="M'+transicaoX+' 45V'+bottom+'" stroke="#5E4B3C" stroke-dasharray="2 4"/><text x="'+(transicaoX+5)+'" y="44">Transição · 2029</text>';
  }
  if(limites.length){
   const intervalo=18;
   const posicoes=limites.map(([valor])=>y(valor));
   // Posiciona os rótulos de cima para baixo e mantém a linha no valor exato.
   const rotulos=posicoes.map((posicao,i)=>Math.min(bottom-(limites.length-1-i)*intervalo,Math.max(top+i*intervalo,posicao)));
   for(let i=1;i<rotulos.length;i++)rotulos[i]=Math.max(rotulos[i],rotulos[i-1]+intervalo);
   for(const [i,[valor,nome]] of limites.entries()){
    const linha=posicoes[i],rotulo=rotulos[i];
    const texto=nome+': '+pct(valor,Number.isInteger(valor*100)?0:1);
    svg+='<g data-limite-lrf="'+valor+'"><path d="M'+left+' '+linha+'H'+right+
     '" stroke="#5E4B3C" stroke-opacity=".46" stroke-dasharray="5 4"/>'+
     '<path d="M'+right+' '+linha+'L'+(right+13)+' '+rotulo+'" stroke="#5E4B3C" stroke-opacity=".55"/>'+
     '<text x="'+(right+18)+'" y="'+(rotulo+4)+'" fill="'+(lrf?(valor===.54?'#D94624':'#D97706'):'#5E4B3C')+'">'+texto+'</text></g>';
   }
  }
  for(const [campo,,cor] of campos){
   const espessura=campos.length===2&&campo===series[0][0]?4.6:2.8;
   for(const projetado of [false,true]){
    let path='',liga=false;
    for(const l of linhas.filter(l=>projetado?l.ano>=2025:l.ano<=2025)){
     if(!Number.isFinite(l[campo])){liga=false;continue;}
     path+=(liga?'L':'M')+x(l.ano).toFixed(2)+' '+y(l[campo]).toFixed(2)+' ';liga=true;
    }
    svg+='<path data-serie="'+campo+'" d="'+path+'" fill="none" stroke="'+cor+'" stroke-width="'+espessura+'" stroke-linecap="round"'+(projetado?' stroke-dasharray="6 5"':'')+'/>';
   }
   for(const l of linhas)if(Number.isFinite(l[campo]))svg+='<circle cx="'+x(l.ano)+'" cy="'+y(l[campo])+'" r="2.4" fill="'+cor+'"/>';
  }
  svg+='<line data-fp-cursor y1="'+top+'" y2="'+bottom+'" stroke="'+(lrf?'#5E4B3C':'#5E4B3C')+'" stroke-dasharray="3 3" visibility="hidden"/>';
  const fmt=v=>Number.isFinite(v)?config.valor(v):'—';
  const rotulo=l=>l.ano+' · '+(l.ano<=2025?'Realizado':'Projeção');
  linhas.forEach((l,i)=>{
   const label=rotulo(l)+' · '+campos.map(([k,n])=>n+' '+fmt(l[k])).join(' · ');
   svg+='<rect data-fp="'+i+'" tabindex="0" role="img" aria-label="'+label+'" x="'+(x(l.ano)-dx/2)+'" y="'+top+'" width="'+dx+'" height="'+(bottom-top)+'" fill="transparent"/>';
  });
  graf.innerHTML=svg+'</g></svg><div class="fp-tooltip" role="tooltip" hidden></div>';
  const tip=graf.querySelector('.fp-tooltip'),cursor=graf.querySelector('[data-fp-cursor]');
  function selecionarAnoLrf(alvo){
   const linha=linhas[Number(alvo.dataset.fp)];
   if(!config.series.some(([campo])=>Number.isFinite(linha[campo])))return;
   anoLrf=linha.ano;
   el('fpLrfAno').value=String(anoLrf);
  }
  function mostrarAlvo(alvo){
   if(!alvo?.hasAttribute('data-fp'))return;
   const l=linhas[Number(alvo.dataset.fp)],cx=x(l.ano);
   if(lrf){
    apresentarAnoLrf(l);
    cursor.setAttribute('x1',cx);cursor.setAttribute('x2',cx);cursor.setAttribute('visibility','visible');
    return;
   }
   tip.innerHTML='<strong>'+rotulo(l)+'</strong>'+campos.map(([k,n,cor])=>'<div><span><i aria-hidden="true" style="background:'+cor+'"></i>'+n+'</span><b>'+fmt(l[k])+'</b></div>').join('');
   tip.hidden=false;
   const local=graf.getBoundingClientRect(),alvoBox=alvo.getBoundingClientRect();
   const meio=alvoBox.x-local.x+alvoBox.width/2, inicio=graf.scrollLeft||0;
   tip.style.left=(inicio+Math.max(0,Math.min(local.width-tip.offsetWidth,meio+14+tip.offsetWidth<=local.width?meio+14:meio-14-tip.offsetWidth)))+'px';
   cursor.setAttribute('x1',cx);cursor.setAttribute('x2',cx);cursor.setAttribute('visibility','visible');
  }
  function ocultar(){
   tip.hidden=true;
   if(lrf){
    const linha=linhas.find(l=>l.ano===anoLrf);
    if(linha){
     apresentarAnoLrf(linha);
     cursor.setAttribute('x1',x(anoLrf));cursor.setAttribute('x2',x(anoLrf));cursor.setAttribute('visibility','visible');
     return;
    }
   }
   cursor.setAttribute('visibility','hidden');
  }
  if(lrf)ocultar();
  graf.onpointerover=e=>mostrarAlvo(e.target);
  graf.onpointerdown=e=>{
   if(lrf&&e.target.hasAttribute('data-fp'))selecionarAnoLrf(e.target);
   mostrarAlvo(e.target);
  };
  graf.onfocusin=e=>mostrarAlvo(e.target);
  graf.onpointerleave=ocultar;graf.onfocusout=ocultar;
  graf.onkeydown=e=>{
   if(e.key==='Escape'){ocultar();return;}
   if(!e.target.hasAttribute('data-fp'))return;
   if(lrf&&['Enter',' '].includes(e.key)){
    e.preventDefault();
    selecionarAnoLrf(e.target);
    mostrarAlvo(e.target);
    return;
   }
   if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
   e.preventDefault();const prox=Number(e.target.dataset.fp)+(e.key==='ArrowLeft'?-1:1);
   graf.querySelector('[data-fp="'+prox+'"]')?.focus();
  };
 }
 function serieFundeb(modelo){
  const c=modelo.cenario,real={...c,modo:'real'};
  return modelo.annual.filter(r=>r.y>=2019&&r.y<=2045).map(r=>{
   const fator=fatorMonetario(r.y,real)/fatorMonetario(r.y,c);
   const converter=v=>finito(v)?v*fator:null;
   const parcela=v=>finito(v)?aliquotaFundeb*v*fator:null;
   const fatorAposCGIBS=r.y>=2027&&finito(r.taxaCGIBS)?Math.max(0,1-r.taxaCGIBS/100):1;
   const integral=converter(r.y<=2027?r.icms:r.icmsIntegral);
   const sem=integral==null?null:aliquotaFundeb*integral;
   const com=finito(r.fundeb)?-r.fundeb*fator:null;
   const diferenca=com==null||sem==null?null:r.y<=2026?0:com-sem;
   const historica=v=>r.y<2029?0:parcela(finito(v)?v*modelo.cotaHist*fatorAposCGIBS:null);
   return {ano:r.y,integral,sem,icms:parcela(r.icms),ibs:r.y<2027?0:parcela(finito(r.cotaEstadual)?r.cotaEstadual*fatorAposCGIBS:null),
    transicao:historica(r.hist),seguro:historica(r.pay),com,diferenca,variacao:sem>0&&diferenca!=null?diferenca/sem:null};
  });
 }
 let modeloFundebExibido;
 function exibirFundeb(){
  if(modeloFundebExibido===model)return;
  const serie=serieFundeb(model);
  const valor=v=>finito(v)?nf(v):'—',percentual=v=>finito(v)?pct(v):'—';
  const sinal=v=>Math.abs(v)<.005?'':v>0?'+':'−';
  const saldo=v=>finito(v)?sinal(v)+'R$ '+nf(Math.abs(v))+' mi':'—';
  el('fpMarcosFundeb').innerHTML=[[2029,'Início da transição'],[2033,'Fim do ICMS'],[2045,'Fim da projeção']].map(([ano,titulo])=>{
   const r=serie.find(r=>r.ano===ano);
   return '<div><span>'+ano+' · '+titulo+'</span><strong>'+saldo(r.diferenca)+'</strong><span>'+percentual(r.variacao)+' sobre o cenário sem reforma</span></div>';
  }).join('');
  const transicao=serie.filter(r=>r.ano>=2029);
  if(transicao.every(r=>finito(r.diferenca))){
   const diferenca=transicao.reduce((a,r)=>a+r.diferenca,0);
   el('fpSaldoFundeb').textContent=Math.abs(diferenca)<.005?'As contribuições acumuladas de 2029 a 2045 coincidem nos dois cenários.':
    'De 2029 a 2045, a contribuição acumulada com a reforma é R$ '+nf(Math.abs(diferenca))+' milhões '+(diferenca>0?'maior':'menor')+' que no cenário de ICMS integral.';
  }else el('fpSaldoFundeb').textContent='O saldo acumulado depende de valores disponíveis em todos os anos da transição.';
  el('fpLinhasFundeb').innerHTML=serie.map(r=>bodyRow([r.ano,...[r.integral,r.sem,r.icms,r.ibs,r.transicao,r.seguro,r.com,r.diferenca].map(valor),percentual(r.variacao)],r.ano>=2026?'fiscal-projecao':'')).join('');
  graficoProjecao(serie,el('fpGraficoFundeb'),graficoFundeb);
  modeloFundebExibido=model;
 }
 const faixasDtp = [
  {limite:0, rotulo:'Abaixo de 0%'},
  {limite:.02, rotulo:'0% a menos de 2%'},
  {limite:.04, rotulo:'2% a menos de 4%'},
  {limite:.06, rotulo:'4% a menos de 6%'},
  {limite:.08, rotulo:'6% a menos de 8%'},
  {limite:Infinity, rotulo:'8% ou mais'}
 ];
 const fontesNacionaisDtp = {
  oficial:'Fechamento oficial de 2026',
  msc_rreo_sb:'Projeção RREO + MSC 2026 (Supabase)',
  parcial:'RGF de 2026, corte parcial',
  historico:'Tendência dos fechamentos 2024–2025',
  msc:'Empenhos da MSC',
  ausente:'Dados insuficientes'
 };
 let linhasNacionaisDtp=[];
 function exibirComparacaoDtp(codigo){
  const real={...model.cenario,modo:'real'};
  const correcao2019=fatorMonetario(2019,real),ipca=fatorMonetario(2025,real);
  const origens={oficial:0,msc_rreo_sb:0,parcial:0,historico:0,msc:0,ausente:0};
  const inteiro=new Intl.NumberFormat('pt-BR');
  const n=v=>inteiro.format(v);
  linhasNacionaisDtp=[];
  for(const [id,perfil] of perfilPorCodigo){
   const dados=restaurar(id),historico=dados.terceiro;
   const d19=historico[2019]?.executivo*correcao2019;
   const empenhado25=totalEmpenhos(dados.msc[2025]),empenhado26=totalEmpenhos(dados.msc[2026]);
   const fatorMsc=empenhado25>0&&empenhado26!=null?empenhado26/(empenhado25*ipca):null;
   let fechamento=projetarDtpFechamento(historico,dados.segundo,ipca,fatorMsc);
   if(id===codigo&&fechamento?.metodo!=='oficial'){
    const projSb=proj2026PorMun.get(id)||null;
    if(projSb){
     const rppsInfo=rppsInfoPorMun.get(id)||{};
     const dtp25Base=finito(historico[2025]?.executivo)?historico[2025].executivo:rppsInfo.dtp2025Siconfi;
     const cal=calibrarDtpExecutivo2026(projSb,dtp25Base,{possuiRpps:rppsInfo.possuiRpps??null});
     if(cal&&finito(cal.dtp))fechamento={valor:cal.dtp,metodo:'msc_rreo_sb'};
    }
   }
   const d26=fechamento?.valor;
   const taxa=d19>0&&d26>0&&finito(d19)&&finito(d26)?(d26/d19)**(1/7)-1:null;
   const faixa=taxa==null?-1:faixasDtp.findIndex(f=>taxa<f.limite);
   const fonte=faixa<0?'ausente':fechamento.metodo==='rgf'||fechamento.metodo==='referencia'
    ?(fechamento.recente.ano===2026?'parcial':'historico'):fechamento.metodo;
   origens[fonte]++;
   linhasNacionaisDtp.push({id,perfil,d19,d26,taxa,faixa,fonte});
  }
  const taxas=linhasNacionaisDtp.map(r=>r.taxa).filter(finito).sort((a,b)=>a-b);
  const total=taxas.length;
  const selecionado=linhasNacionaisDtp.find(r=>r.id===codigo);
  const posicao=selecionado?.taxa==null?null:taxas.filter(taxa=>taxa<selecionado.taxa).length/total;
  function quantil(fracao){
   const indice=(total-1)*fracao,base=Math.floor(indice);
   return taxas[base]+(indice-base)*(taxas[Math.ceil(indice)]-taxas[base]);
  }
  el('fpDtpNacionalMunicipio').textContent=municipio.nome+' · '+municipio.uf+
   (posicao==null?' — Taxa indisponível':' — '+pct(selecionado.taxa)+' ao ano');
  el('fpDtpNacionalResumo').textContent=posicao==null?
   (total?'Mediana nacional de '+pct(quantil(.5))+' ao ano.':'Dados insuficientes para calcular a distribuição nacional.'):
   pct(posicao)+' dos municípios têm taxa inferior à de '+municipio.nome+'. Base de 2026: '+fontesNacionaisDtp[selecionado.fonte]+'.';
  const grafico=el('fpDtpNacionalGrafico');
  grafico.replaceChildren();
  if(total){
   const faixa=document.createElement('div');
   faixa.className='fp-percentil-faixa';
   for(const fracDiv of [.25,.5,.75]){
    const div=document.createElement('span');
    div.className='fp-percentil-div'+(fracDiv===.5?' is-mediana':'');
    div.style.left=(100*fracDiv)+'%';
    div.setAttribute('aria-hidden','true');
    faixa.append(div);
   }
   if(posicao!=null){
    const marca=document.createElement('span');
    marca.className='fp-percentil-marca';
    marca.style.left=(100*posicao)+'%';
    marca.setAttribute('aria-hidden','true');
    const tag=document.createElement('span');
    tag.className='fp-percentil-tag'+(posicao<0.1?' is-edge-left':(posicao>0.9?' is-edge-right':''));
    tag.textContent=pct(selecionado.taxa)+' a.a.';
    marca.append(tag);
    faixa.append(marca);
   }
   const escala=document.createElement('div');
   escala.className='fp-percentil-escala';
   for(const [fracao,nome] of [[.25,'25º percentil'],[.5,'Mediana'],[.75,'75º percentil']]){
    const rotulo=document.createElement('span');
    rotulo.style.left=(100*fracao)+'%';
    rotulo.textContent=nome;
    const taxa=document.createElement('strong');
    taxa.textContent=pct(quantil(fracao))+' a.a.';
    rotulo.append(taxa);
    escala.append(rotulo);
   }
   const legenda=document.createElement('p');
   legenda.textContent='Cada faixa representa 25% dos municípios, ordenados da menor à maior taxa.';
   grafico.append(faixa,escala,legenda);
  }
  if(el('fpDtpNacionalCobertura'))el('fpDtpNacionalCobertura').textContent='';
  const anFolha=el('fpAnaliseFolhaBrasil');
  if(anFolha){
   if(!total||posicao==null){
    anFolha.innerHTML='<p>Os registros históricos de 2019 ou a estimativa de 2026 do Poder Executivo não permitem posicionar '+escapeHTML(municipio.nome)+' na distribuição nacional de crescimento real da folha.</p>'
     +(total?'<p>A mediana observada entre os municípios brasileiros com série completa é de <span class="fp-an-hi">'+pct(quantil(.5))+' ao ano</span> acima do IPCA.</p>':'');
   }else{
    const med=quantil(.5),p25=quantil(.25),p75=quantil(.75);
    const diffPp=(selecionado.taxa-med)*100;
    const quartil=posicao>=0.75?'no quartil superior (25% de maior expansão real do país)'
     :posicao>=0.50?'acima da mediana nacional (terceiro quartil)'
     :posicao>=0.25?'abaixo da mediana nacional (segundo quartil)'
     :'no quartil inferior (25% de menor expansão real do país)';
    const clsTaxa=selecionado.taxa>p75?'fp-an-warn':(selecionado.taxa<=med?'fp-an-gain':'fp-an-hi');
    const diffTxt=Math.abs(diffPp)<0.05?'praticamente alinhada à mediana nacional'
     :(nf(Math.abs(diffPp),2)+' p.p. ao ano '+(diffPp>0?'acima':'abaixo')+' da mediana brasileira ('+pct(med)+' a.a.)');
    const leitura=selecionado.taxa>p75
     ?'Esse ritmo elevado amplia o peso estrutural da folha sobre o orçamento e exige vigilância redobrada sobre o espaço fiscal na transição para o IBS.'
     :(selecionado.taxa>med
      ?'O avanço acima da mediana recomenda acompanhar o equilíbrio entre reajustes de pessoal e a trajetória das receitas livres.'
      :'O crescimento contido em relação aos pares nacionais ajuda a preservar margem operacional para custeio e investimentos.');
    anFolha.innerHTML='<p>Entre 2019 e 2026, a despesa de pessoal do Executivo de '+escapeHTML(municipio.nome)+' cresceu <span class="'+clsTaxa+'">'+pct(selecionado.taxa)+' ao ano</span> em termos reais, situando o município '+quartil+' — '+diffTxt+'.</p>'
     +'<p>No Brasil, metade dos municípios concentra-se entre '+pct(p25)+' e '+pct(p75)+' ao ano. '+leitura+'</p>';
   }
  }
 }
 if(el('fpDtpNacionalBaixar'))el('fpDtpNacionalBaixar').onclick=()=>{
  const numero=(v,casas)=>finito(v)?v.toFixed(casas).replace('.',','):'';
  const texto=v=>'"'+String(v).replaceAll('"','""')+'"';
  const cabecalho='Código IBGE;Município;UF;Despesa de Pessoal 2019 em R$ de dezembro de 2026;Despesa de Pessoal 2026 em R$;Crescimento real anual (%);Faixa;Base da estimativa de 2026';
  const linhas=linhasNacionaisDtp.map(r=>[r.id,texto(r.perfil.nome),r.perfil.uf,numero(r.d19,2),numero(r.d26,2),
   numero(r.taxa==null?NaN:r.taxa*100,6),faixasDtp[r.faixa]?.rotulo??'',fontesNacionaisDtp[r.fonte]].join(';'));
  const url=URL.createObjectURL(new Blob(['\ufeff',cabecalho,'\r\n',linhas.join('\r\n')],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');
  link.href=url;link.download='Despesa_de_Pessoal_Municipios_2019_2026.csv';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 function exibirProjecao(){
  const codigo=municipio.codigo,b=restaurar(codigo),d=calcularProjecao(),api=fontesEquilibrioFiscal(codigo);
  exibirComparacaoDtp(codigo);
  if(!el('fiscalGrafico')){
   panoramaSiconfiEquilibrio.atualizar();
   recursosLivresEquilibrio.atualizar();
   if (typeof sankeyLivresEquilibrio !== 'undefined') sankeyLivresEquilibrio.atualizar();
   return;
  }
  const itajai=codigo===4208203,balneario=codigo===4202008;
  const hospital=itajai||balneario;
  const primeiroAno=itajai?2020:primeiroAnoFiscalExibido;
  el('fpRotuloHospital').textContent=itajai?'RCL sem hospital':'Cenário sem Hospital';
  el('fpCenarioHospital').hidden=!hospital;
  opcaoHospital.disabled=!hospital;
  opcaoHospital.checked=hospital&&escolhasHospital.has(codigo);
  el('fpMemoriaHospital').hidden=!balneario;
  const mi=v=>finito(v)?nf(v/1e6):'—';
  const percentual=v=>finito(v)?pct(v):'—';
  const dtp=d.fechamentoDtp;
  let variacao='Despesa de Pessoal de 2026 indisponível.';
  const fontesDtp=el('fpFontesDtp');
  fontesDtp.replaceChildren();
  if(dtp){
   const valor='R$ '+mi(dtp.valor)+' milhões';
   const periodo=p=>['','janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'][p.mes]+'/'+p.ano;
   variacao=dtp.metodo==='oficial'?'Despesa de Pessoal de dezembro de 2026 (RGF): '+valor+'.':
    dtp.metodo==='msc_rreo_sb'?'Despesa de Pessoal projetada para 2026 ('+(dtp.fonte||'RREO + MSC')+'): '+valor+(dtp.calibrado?' (calibrada pela razão Executivo/3.1 de 2025: '+nf(dtp.fatorCalibracao*100,1)+'%).':'.'):
    dtp.metodo==='rgf'?'Despesa de Pessoal projetada para dezembro de 2026: '+valor+'. Taxa real composta: '+pct(dtp.fator-1)+' ao ano, entre '+periodo(dtp.anterior)+' e '+periodo(dtp.recente)+'. Projeção de '+dtp.faltam+' meses.':
    dtp.metodo==='referencia'?'Despesa de Pessoal estimada para 2026: '+valor+'. Referência: últimos 12 meses do RGF de '+periodo(dtp.recente)+'.':
    'Despesa de Pessoal projetada para 2026: '+valor+'. Variação real dos empenhos até agosto (MSC): '+pct(dtp.fator-1)+'.';
   for(const p of [dtp.anterior,dtp.recente].filter(Boolean)){
    if(fontesDtp.childNodes.length)fontesDtp.append(' · ');
    const a=document.createElement('a');
    a.href=api.urlRgf(p.ano,p.grupo,'E',p.fmt||'q');a.target='_blank';a.rel='noopener';a.textContent='RGF · '+periodo(p);
    fontesDtp.append(a);
   }
  }
  const taxa=d.crescimentoDtp==null?'Taxa composta da Despesa de Pessoal indisponível.':'Crescimento composto da Despesa de Pessoal de '+d.anoBaseDtp+' a 2026: '+pct(d.crescimentoDtp)+' ao ano, aplicado de 2027 a 2045.';
  el('fpResumo').textContent=variacao+' '+taxa+' Taxa Y do saldo X de 2019 a 2026: '+(d.taxaY==null?'indisponível':pct(d.taxaY)+' ao ano')+'.';
  if(balneario){
   const real={...model.cenario,modo:'real'};
   el('fpLinhasHospital').innerHTML=Object.keys(macTJSC).map(chave=>{
    const ano=Number(chave),r=valoresMacTJSC(ano);
    const params=new URLSearchParams({codigo_unidade:'4',inicio_registro:'0',quantidade_registro:'200',periodo_inicial:'01/'+ano,periodo_final:'12/'+ano});
    const balancete='<a href="https://transparencia.bc.sc.gov.br/epublica-portal/rest/balneario_camboriu/api/v1/receita?'+params+'" target="_blank" rel="noopener">Balancete '+ano+'</a>';
    return bodyRow([ano,mi(r.rendimentos),mi(r.repasses),mi(r.deducao*fatorMonetario(ano,real)),balancete]);
   }).join('');
   el('fpPessoalHospital').innerHTML=Object.entries(pessoalHospitalBC).map(([ano,r])=>{
    const liquido=empenhadoHospitalBC(ano);
    const params=new URLSearchParams({codigo_unidade:'4',inicio_registro:'0',quantidade_registro:'25000',periodo_inicial:'01/'+ano,periodo_final:'12/'+ano});
    const balancete='<a href="https://transparencia.bc.sc.gov.br/epublica-portal/rest/balneario_camboriu/api/v1/despesaOrcamentaria?'+params+'" target="_blank" rel="noopener">Balancete '+ano+'</a>';
    return bodyRow([ano,mi(r.emissoes/100),mi(r.anulacoes/100),mi(liquido),mi(liquido*fatorMonetario(Number(ano),real)),balancete]);
   }).join('');
   if(opcaoHospital.checked)el('fpResumo').textContent+=' Cenário sem Hospital. De 2019 a 2025, a Despesa de Pessoal desconta todo o empenhado líquido em pessoal do hospital e a RCL desconta 95% dos repasses do MAC TJSC e de seus rendimentos. Os dois índices da LRF usam a Despesa de Pessoal e a RCL desse cenário. O fechamento da RCL de 2026 e a taxa Y usam as bases de receita ajustadas.';
  }else if(itajai&&opcaoHospital.checked){
   el('fpResumo').textContent+=' O cenário sem Hospital Marieta deduz R$ 205 milhões em 2027 e corrige a dedução pela taxa Y a partir de 2028.';
  }
  el('fpInflacao').textContent='IPCA de 2026: '+nf(ipcaPadrao[2026].taxa)+'% · '+ipcaPadrao[2026].fonte+'.';
  const linhas=d.linhas.filter(l=>l.ano>=primeiroAno);
  const link=(url,nome)=>'<a href="'+url+'" target="_blank" rel="noopener">'+nome+'</a>';
  el('fpEmpenhos').innerHTML=[2025,2026].map(a=>bodyRow([a,mi(b.msc[a]?.excetoIntra),mi(b.msc[a]?.intra),mi(totalEmpenhos(b.msc[a])),
   mi(a===2025?d.empenhos25Corrigidos:d.empenhos26),link(api.urlMsc(a),'MSC · ago/'+a)])).join('');
  const rcl=d.fechamentoRcl;
  el('fpQuadrimestres').innerHTML=rcl?bodyRow([
   (rcl.metodo==='mensal'?'Janeiro a ':'12 meses até ')+cortesRcl.get(rcl.mes),
   mi(rcl.a),mi(rcl.a*d.ipca2026),mi(rcl.b),percentual(rcl.fator-1)
  ]):'';
  const fonteRcl=el('fpFontesProjecaoRcl');
  fonteRcl.replaceChildren();
  if(rcl){
   const mes=cortesRcl.get(rcl.mes);
   const msg=rcl.metodo==='mensal'
    ?'RCL realizada de janeiro a '+mes+': R$ '+mi(rcl.b)+' milhões. Saldo projetado até dezembro: R$ '+mi(rcl.saldo)+' milhões.'
    :'Método alternativo: variação real dos 12 meses até '+mes+' aplicada ao fechamento de 2025 corrigido pelo IPCA.';
   el('fpFechamentoRcl').textContent=msg+' RCL projetada para 2026: R$ '+mi(rcl.valor)+' milhões.';
   if(balneario&&opcaoHospital.checked)el('fpFechamentoRcl').textContent+=' A comparação usa a base de 2025 sem Hospital.';
   for(const ano of [2025,2026]){
    const reg=b.segundo[ano],tipo=reg?.['tipo'+rcl.mes];
    const rreoAgosto=rcl.mes===8&&reg?.rcl8==null&&reg?.fonte?.startsWith('rreo');
    const rreo=Boolean(tipo||rreoAgosto);
    if(fonteRcl.childNodes.length)fonteRcl.append(' · ');
    const a=document.createElement('a');
    a.href=rreo?api.urlRreo(ano,tipo?tipo===2:reg.fonte==='rreos',rcl.mes/2):
     api.urlRgf(ano,rcl.mes===6?'primeiro':'segundo','E',rcl.mes===6?reg.fmtRcl6||'ss':reg.fmtRcl8||reg.fe||'q');
    a.target='_blank';a.rel='noopener';a.textContent=(rreo?'RREO · ':'RGF · ')+mes+'/'+ano;
    fonteRcl.append(a);
   }
  }else el('fpFechamentoRcl').textContent='A projeção requer o fechamento de 2025 e um par comparável de RCL ajustada de 2025 e 2026 em outubro, agosto ou junho.';
  function linhaFonte(ano,grupo){
   const r=b[grupo][ano]||{},q=grupo==='segundo',links=[];
   for(const tipo of [r.fe||'q']){
    const periodo=q?'2º quad.':tipo.startsWith('s')?'2º sem.':'3º quad.';
    const formato=q&&tipo.startsWith('s')?'q':tipo;
    links.push(link(api.urlRgf(ano,grupo,'E',formato),'Executivo · '+periodo));
    if(r.anexoDtp==='06')links.push(link(api.urlRgf(ano,grupo,'E',formato,'RGF-Anexo 06'),'Despesa de Pessoal · Anexo 6'));
   }
   if(!q&&r.tipoRclFechamento)links.push(link(api.urlRreo(ano,r.tipoRclFechamento===2,6),'RCL · RREO de dezembro'));
   if(q&&r.fonte?.startsWith('rreo'))links.push(link(api.urlRreo(ano,r.fonte==='rreos'),'RCL · RREO de agosto'));
   return bodyRow([ano+(q?' · agosto':' · dezembro'),mi(r.executivo),mi(r.rcl),links.join(' · ')]);
  }
  el('fpFontes').innerHTML=Array.from({length:11},(_,i)=>linhaFonte(2015+i,'terceiro')).concat([2025,2026].map(a=>linhaFonte(a,'segundo'))).join('');
  graficoProjecao(linhas,el('fiscalGrafico'),graficoValores);
  graficoProjecao(linhas,el('fiscalGraficoLRF'),graficoLRF);
  exibirFundeb();
  panoramaSiconfiEquilibrio.atualizar();
  recursosLivresEquilibrio.atualizar();
  if (typeof sankeyLivresEquilibrio !== 'undefined') sankeyLivresEquilibrio.atualizar();
 }
 const datasDtpConsultadas=new WeakSet(),dtpPrimeiroConsultado=new WeakSet();
 function plano(b,escopo,forcar){
  const tarefas=[],historicos=[],rclMensal=[],dtpRgf=[];
  if(escopo!=='msc'){
   const b26=b.segundo[2026];
   if((forcar||!datasDtpConsultadas.has(b))&&Date.now()>=Date.UTC(2027,0,1,3)&&!finito(b26?.dtpDezembro))dtpRgf.push(['dtpDezembro',2026,'E']);
   for(const ano of [2026,2025]){
    if(forcar||!finito(b.segundo[ano]?.executivo))dtpRgf.push(['segundo',ano,'E']);
    if(forcar||(!dtpPrimeiroConsultado.has(b)&&!finito(b26?.executivo)&&!finito(b26?.dtpDezembro)))dtpRgf.push(['dtpPrimeiro',ano,'E']);
   }
  }
  if(escopo!=='msc'){
   const melhorCorte=projetarRclFechamento(b.terceiro[2025]?.rcl,b.segundo,1)?.mes;
   for(const mes of cortesRcl.keys()){
    if(!forcar&&melhorCorte>mes)break;
    for(const ano of [2025,2026])if(forcar||!finito(b.segundo[ano]?.['tipo'+mes]))rclMensal.push(['rclMensal',ano,mes]);
   }
  }
  if(escopo!=='msc'){
   for(const ano of [2025,2026]){
    const rcl=b.segundo[ano]?.rcl;
    if(!dtpRgf.some(([g,a])=>g==='segundo'&&a===ano)&&(!finito(rcl)||(ano===2025&&rcl<=0)))tarefas.push(['segundo',ano,'E']);
   }
   for(const ano of anosHistoricos){
    const r=b.terceiro[ano]||{};
    if(forcar||!finito(r.executivo)||(ano>=2019&&!finito(r.rcl))){
     const fila=ano>=2024?tarefas:historicos;
     fila.push(['terceiro',ano,'E']);
    }
   }
  }
  if(escopo!=='rgf'){
   for(const ano of [2025,2026]){
    if(forcar||totalEmpenhos(b.msc[ano])==null)tarefas.push(['msc',ano]);
   }
  }
  return rclMensal.concat(dtpRgf,tarefas,historicos);
 }
 function estado(texto,ocupado=false){
  const precisa=exigeConsultaConectada.has(municipio.codigo)&&!conectado;
  if(el('fiscalStatus')){
   el('fiscalStatus').hidden=precisa&&!ocupado;
   el('fiscalStatus').textContent=texto;
  }
  if(el('fiscalRecarregar'))el('fiscalRecarregar').hidden=precisa;
  if(el('fpConectar'))el('fpConectar').textContent=precisa?'Completar gráfico e tabela de '+municipio.nome+' no Siconfi':'Abrir consulta conectada ao Siconfi';
  for(const id of ['rgfConferir','fpConferirEmpenhos','fiscalRecarregar'])if(el(id))el(id).disabled=ocupado;
 }
 async function carregar(codigo,escopo,forcar=false){
  if(controle)controle.abort();
  const atual=new AbortController();controle=atual;
  const b=restaurar(codigo),fila=plano(b,escopo,forcar);
  const ativo=()=>!atual.signal.aborted&&municipio.codigo===codigo&&!el('equilibrioFiscal').hidden;
  let ultimaChamada=0;
  const api=fontesEquilibrioFiscal(codigo,async url=>{
   atual.signal.throwIfAborted();
   const espera=1000-(Date.now()-ultimaChamada);
   if(espera>0)await new Promise(r=>setTimeout(r,espera));
   atual.signal.throwIfAborted();ultimaChamada=Date.now();
   let destino=url;
   if(conectado)destino='/api/siconfi/'+url.pathname.split('/').pop()+url.search;
   const resposta=await fetch(destino,{signal:AbortSignal.any([atual.signal,AbortSignal.timeout(45000)])});
   if(!resposta.ok)throw Error('Siconfi '+resposta.status);
   return resposta.json();
  });
  try{
   let falhas=0,seguidas=0,feitas=0;
   for(const [grupo,ano,poder] of fila){
    if(!ativo())return;
    const rotulo=grupo==='dtpDezembro'?'RGF · dezembro':grupo==='dtpPrimeiro'?'RGF · junho ou abril':grupo==='rclMensal'?'RCL · '+cortesRcl.get(poder):grupo==='msc'?'MSC · agosto':grupo==='terceiro'?'RGF · fechamento':'RGF · agosto';
    estado('Consultando '+rotulo+' de '+ano+' ('+(feitas+1)+' de '+fila.length+')…',true);
    try{
     if(grupo==='dtpDezembro'){
      const r=await api.rgf(ano,'terceiro','E');
      datasDtpConsultadas.add(b);
      if(finito(r?.dtp))Object.assign(b.segundo[ano]??={},{dtpDezembro:r.dtp,fmtDezembro:r.fmt});
     }else if(grupo==='dtpPrimeiro'){
      const b26=b.segundo[2026];
      if(!finito(b26?.executivo)&&!finito(b26?.dtpDezembro)){
       const row=b.segundo[ano]??={};
       for(const [mes,formatos] of [['Junho',['s','ss']],['Abril',['q','qs']]]){
        if(ano===2025&&!finito(b26?.['dtp'+mes]))continue;
        for(const formato of formatos){
         const r=await api.rgf(ano,'primeiro','E',formato);
         if(finito(r?.dtp)){row['dtp'+mes]=r.dtp;row['fmt'+mes]=r.fmt;break;}
        }
        if(finito(row['dtp'+mes]))break;
       }
      }
      if(ano===2025)dtpPrimeiroConsultado.add(b);
     }else if(grupo==='rclMensal'){
      if(projetarRclFechamento(b.terceiro[2025]?.rcl,b.segundo,1)?.mes>poder)continue;
      const ref=await api.rclMensal(ano,poder),row=b.segundo[ano]??={};
      row['tipo'+poder]??=0;
      if(ref){
       row['tipo'+poder]=ref.tipo;
       row['rcl'+poder]=ref.rcl;
       if(ref.formato)row['fmtRcl'+poder]=ref.formato;
       if(finito(ref.acumulado))row['acumulado'+poder]=ref.acumulado;
       else delete row['acumulado'+poder];
      }
     }else if(grupo==='msc'){
      const m=await api.msc(ano);if(m)b.msc[ano]=m;
     }else{
      const row=b[grupo][ano]??={},pref=grupo==='terceiro'?(poder==='L'?row.fl||row.fe:row.fe):'q';
      const r=await api.rgf(ano,grupo,poder,pref);
      if(r){
       if(finito(r.dtp)){
        row[poder==='E'?'executivo':'legislativo']=r.dtp;
        if(poder==='E')row.anexoDtp=r.anexoDtp;
       }
       row[poder==='E'?'fe':'fl']=r.fmt;
       if(poder==='E'&&finito(r.rcl)){row.rcl=r.rcl;row.fonte='rgf';}
      }
      if(grupo==='segundo'&&poder==='E'&&!finito(r?.rcl)){
       const ref=await api.rclAgosto(ano);if(ref){row.rcl=ref.rcl;row.fonte=ref.fonte;}
      }
     }
     seguidas=0;
     try{localStorage.setItem('ibs-fiscal-executivo-agosto-v3-'+codigo,JSON.stringify(b));}catch{}
    }catch(e){
     if(atual.signal.aborted)return;
     falhas++;seguidas++;
     if(!conectado){exigeConsultaConectada.add(codigo);if(grupo!=='rclMensal')break;}
     if(seguidas>=3&&!['rclMensal','dtpDezembro','dtpPrimeiro'].includes(grupo))break;
    }
    feitas++;
    if(ativo()){exibirProjecao();enviarConferencia(codigo,b);}
   }
   if(!ativo())return;
   const pendentes=plano(b,'todos',false).length;
   const mensagem=falhas?(conectado?'O Siconfi não respondeu a todas as consultas.':'O navegador não conseguiu consultar o Siconfi diretamente. Abra a consulta conectada para completar a série.') :
    pendentes?'Os demonstrativos disponíveis foram incorporados. O traço indica dado ou base de cálculo indisponível.':'Dados fiscais disponíveis para toda a série.';
   estado(mensagem);
   exibirProjecao();
  }finally{if(controle===atual){controle=null;tarefa=null;}}
 }
 function preparar(){
  if(el('equilibrioFiscal').hidden||!model){suspender();return;}
  if(!fpNacionalCarregado){
   estado('Carregando série fiscal nacional…',true);
   garantirFpNacional().then(()=>{if(!el('equilibrioFiscal').hidden)preparar();});
   return;
  }
  const codigo=municipio.codigo,b=restaurar(codigo);
  if(el('fiscalMunicipio'))el('fiscalMunicipio').textContent='Equilíbrio Fiscal';
  const link=el('fpConectar');
  if(link){
   link.href=origemConsulta+'/?municipio='+codigo+'#equilibrio-fiscal';
   link.hidden=conectado;
  }
  if(ultimoCodigo!==codigo){
   suspender();ultimoCodigo=codigo;
   estado('');if(el('fpStatusEmpenhos'))el('fpStatusEmpenhos').textContent='';if(el('rgfStatus'))el('rgfStatus').textContent='';
  }
  exibirProjecao();
  if(!proj2026PorMun.has(codigo)){
   garantirProjecao2026Mun(codigo).then(p=>{
    if(p&&municipio.codigo===codigo&&!el('equilibrioFiscal').hidden)exibirProjecao();
   });
  }
  if(tentadas.has(codigo)&&!tarefa&&!el('fiscalStatus')?.textContent){
   estado(plano(b,'todos',false).length?'O traço indica dado ou base de cálculo indisponível. Consulte os dados pendentes para tentar novamente.':'Dados fiscais disponíveis para toda a série.');
  }
  if(exigeConsultaConectada.has(codigo)&&!conectado&&!tarefa&&plano(b,'todos',false).length){
   estado('Há demonstrativos pendentes para '+municipio.nome+'. A consulta conectada abre o gráfico e a tabela deste município.');
   return;
  }
  if(!tentadas.has(codigo)&&!tarefa){
   tentadas.add(codigo);
   if(plano(b,'todos',false).length)tarefa=carregar(codigo,'todos');
   else{estado('Dados fiscais disponíveis para toda a série.');enviarConferencia(codigo,b);}
  }
 }
 function suspender(){
  if(controle){controle.abort();tentadas.delete(ultimoCodigo);}
  controle=null;tarefa=null;ultimoCodigo=null;
 }
 if(opcaoHospital)opcaoHospital.onchange=()=>{
  const codigo=municipio.codigo;
  if(codigo!==4202008&&codigo!==4208203)return;
  if(opcaoHospital.checked)escolhasHospital.add(codigo);else escolhasHospital.delete(codigo);
  exibirProjecao();
 };
 if(el('fiscalRecarregar'))el('fiscalRecarregar').onclick=()=>{tarefa=carregar(municipio.codigo,'todos');};
 if(el('rgfConferir'))el('rgfConferir').onclick=()=>{tarefa=carregar(municipio.codigo,'rgf',true);};
 if(el('fpConferirEmpenhos'))el('fpConferirEmpenhos').onclick=()=>{tarefa=carregar(municipio.codigo,'msc',true);};
 async function obterSeriePessoalRcl(modoValor='real',cenInflProj=null,anoFimProj=2050){
  const promessasBase=[];
  if(!fpNacionalCarregado)promessasBase.push(garantirFpNacional());
  if(municipio?.codigo)promessasBase.push(garantirProjecao2026Mun(municipio.codigo));
  if(promessasBase.length)await Promise.all(promessasBase);
  if(!model)return null;
  const d=calcularProjecao();
  const registros=restaurar(municipio.codigo);
  const historico=registros.terceiro;
  const semHospitalBC=municipio.codigo===4202008&&escolhasHospital.has(municipio.codigo);
  const c=model.cenario,real={...c,modo:'real'};
  const cenNom=cenInflProj||{...c,categoria:'projetado'};
  const dtp26=d.fechamentoDtp==null?null:d.fechamentoDtp.valor/1e6;
  const dtpPorAnoReal=new Map(d.linhas.map(l=>[l.ano,l.dtp]));
  const porAno=new Map();
  let anoIniObs=null,anoFimObs=null;

  for(let ano=2019;ano<=anoFimProj;ano++){
   let vReal=null;
   if(ano<=2025){
    vReal=dtpPorAnoReal.get(ano);
    if(finito(vReal)&&vReal>0){
     if(anoIniObs==null)anoIniObs=ano;
     anoFimObs=ano;
    }
   }else if(ano===2026){
    vReal=dtp26;
   }else if(ano>=2027&&dtp26!=null&&d.crescimentoDtp!=null){
    vReal=dtp26*(1+d.crescimentoDtp)**(ano-2026);
   }
   if(!finito(vReal))continue;
   let val=vReal;
   if(modoValor!=='real'){
    if(ano<=2025){
     const raw=historico[ano]?.executivo;
     const ded=semHospitalBC&&ano>=2019&&ano<=2025?empenhadoHospitalBC(ano):0;
     val=(finito(raw)&&finito(ded))?(raw-ded)/1e6:vReal/fatorMonetario(ano,real);
    }else if(ano===2026){
     val=vReal;
    }else{
     val=vReal*inflacaoAcumulada(anoPrecos,ano,cenNom);
    }
   }
   if(finito(val))porAno.set(ano,val);
  }

  const metodo26=d.fechamentoDtp?.metodo||null;
  const desc26=metodo26==='oficial'?'fechamento RGF dez/2026'
   :metodo26==='msc_rreo_sb'?('projeção RREO + MSC 2026 ('+(d.fechamentoDtp?.fonte||'Supabase')+(d.fechamentoDtp?.calibrado?' · calibrada Executivo':'')+')')
   :metodo26==='rgf'?'projeção RGF 2026'
   :metodo26==='referencia'?'referência RGF 2026'
   :metodo26==='msc'?'MSC ago/2026'
   :'indisponível';

  return {
   porAno,
   cagrReal:d.crescimentoDtp,
   anoBaseDtp:d.anoBaseDtp,
   anoIni:anoIniObs??2019,
   anoFim:anoFimObs??2025,
   dtp26,
   metodo26:desc26,
   proj2026Meta:metodo26==='msc_rreo_sb'?(d.fechamentoDtp?.projMeta||null):null,
   semHospitalBC,
   estagio:metodo26==='msc_rreo_sb'?'DTP Executivo · RGF + Proj. 2026 (RREO/MSC)':'DTP Executivo · RGF',
   origem:'RCL x Pessoal',
   temDados:porAno.size>0
  };
 }
 return {atualizar:preparar,suspender,obterSeriePessoalRcl};
}
window.__HF_MODS__.equilibrio = window.equilibrioFiscal = equilibrioFiscal = criarEquilibrioFiscal();

// === Módulo de Consulta de Recursos Livres (Fontes 500 a 504 · STN 2026) na aba Equilíbrio Fiscal ===
function criarRecursosLivresEquilibrio(){
 const SUPABASE_URL = window.IBS_SUPABASE_URL || window.SUPABASE_URL || "https://plmrmwjwyfwibirvfyud.supabase.co";
 const SUPABASE_ANON_KEY = window.IBS_SUPABASE_ANON_KEY || window.SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBsbXJtd2p3eWZ3aWJpcnZmeXVkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxMzM3NjcsImV4cCI6MjExMTcwOTc2N30.c_oAgSYm6flTSUxCqVNvoe1TLM1OxjSNj-wunHETCm8";

 const ANO_INI = 2019;
 const ANO_FIM = 2025;
 const NORM_IPTU = '11125000';
 const NORM_ITBI = '11125300';
 const NORM_IRRF = '11130000';
 const NORM_ISS = '11145100';
 const NORM_TAXAS = '11200000';
 const NORM_CMEL = '11300000';
 const NORM_AGRO = '14000000';
 const NORM_FPM = '17115100';
 const NORM_ITR = '17115200';
 const NORM_LC176 = '17115600';
 const NORM_ICMS = '17215000';
 const NORM_IPVA = '17215100';
 const NORM_IPI_EXP = '17215200';

 // Capitais estaduais (recebem FPM Capital — 10%, fora das faixas do FPM Interior)
 const CAPITAIS_IBGE = new Set([
  1100205, 1200401, 1302603, 1400100, 1501402, 1600303, 1721000,
  2111300, 2211001, 2304400, 2408102, 2507507, 2611606, 2704302, 2800308, 2927408,
  3106200, 3205309, 3304557, 3550308,
  4106902, 4205407, 4314902,
  5002704, 5103403, 5208707, 5300108
 ]);

 // Tabela oficial de faixas populacionais do FPM Interior (DL 1.881/1981 e LC 62/1989)
 const FAIXAS_FPM_INTERIOR = [
  [10188, 0.6], [13584, 0.8], [16980, 1.0], [23772, 1.2], [30564, 1.4],
  [37356, 1.6], [44148, 1.8], [50940, 2.0], [61128, 2.2], [71316, 2.4],
  [81504, 2.6], [91692, 2.8], [101880, 3.0], [115464, 3.2], [129048, 3.4],
  [142632, 3.6], [156216, 3.8], [Infinity, 4.0]
 ];

 function coefFpmInterior(pop){
  if (!Number.isFinite(pop) || pop <= 0) return null;
  for (const [lim, coef] of FAIXAS_FPM_INTERIOR){
   if (pop <= lim) return coef;
  }
  return 4.0;
 }

 // Paleta coesa (Verde-Petróleo, Terracota, Azul-Marinho e tons complementares editoriais)
 const COR_LIQUIDO = '#008A5B';
 const COR_FUNDEB = '#D97706';
 const COR_DEDUCAO = '#D94624';
 const COR_BRUTO = '#0C1530';
 const COR_RC = '#5E4B3C';
 const COR_FOLHA = '#0C1530';

 // 13 contas de Receitas Brutas Realizadas
 const CONTAS_BRUTAS = [
  { cod: '1.1.1.2.50.0.0', norm: '11125000', grupo: 'propria', curta: 'IPTU',                  cor: '#008A5B', descPadrao: 'IPTU (Imposto sobre a Propriedade Predial e Territorial Urbana)' },
  { cod: '1.1.1.2.53.0.0', norm: '11125300', grupo: 'propria', curta: 'ITBI',                  cor: '#00603F', descPadrao: 'ITBI (Transmissão "Inter Vivos" de Bens Imóveis)' },
  { cod: '1.1.1.3.00.0.0', norm: '11130000', grupo: 'propria', curta: 'IRRF',                  cor: '#1D4ED8', descPadrao: 'Impostos sobre a Renda e Proventos (IRRF)' },
  { cod: '1.1.1.4.51.0.0', norm: '11145100', grupo: 'propria', curta: 'ISS',                   cor: '#E6C280', descPadrao: 'ISS (Imposto sobre Serviços de Qualquer Natureza)' },
  { cod: '1.1.2.0.00.0.0', norm: '11200000', grupo: 'propria', curta: 'Taxas',                 cor: '#5E4B3C', descPadrao: 'Taxas' },
  { cod: '1.1.3.0.00.0.0', norm: '11300000', grupo: 'propria', curta: 'Contrib. Melhoria',     cor: '#0284C7', descPadrao: 'Contribuição de Melhoria' },
  { cod: '1.4.0.0.00.0.0', norm: '14000000', grupo: 'propria', curta: 'Rec. Agropecuária',     cor: '#2B1D12', descPadrao: 'Receita Agropecuária' },
  { cod: '1.7.1.1.51.0.0', norm: '17115100', grupo: 'transf',  curta: 'FPM',                   cor: '#D97706', descPadrao: 'Cota-Parte do FPM' },
  { cod: '1.7.1.1.52.0.0', norm: '17115200', grupo: 'transf',  curta: 'ITR',                   cor: '#D94624', descPadrao: 'Cota-Parte do ITR' },
  { cod: '1.7.1.1.56.0.0', norm: '17115600', grupo: 'transf',  curta: 'Transf. União (LC 176)',cor: '#0284C7', descPadrao: 'Transferências da União (1.7.1.1.56.0.0)' },
  { cod: '1.7.2.1.50.0.0', norm: '17215000', grupo: 'transf',  curta: 'ICMS',                  cor: '#C48B58', descPadrao: 'Cota-Parte do ICMS' },
  { cod: '1.7.2.1.51.0.0', norm: '17215100', grupo: 'transf',  curta: 'IPVA',                  cor: '#0C1530', descPadrao: 'Cota-Parte do IPVA' },
  { cod: '1.7.2.1.52.0.0', norm: '17215200', grupo: 'transf',  curta: 'IPI-Exportação',        cor: '#5E4B3C', descPadrao: 'Cota-Parte do IPI-Exportação' }
 ];

 // 4 novas receitas da Reforma Tributária adicionadas a partir de 2027 (Aba Projeção · Valores Anuais)
 const CONTAS_IBS = [
  { cod: 'Reforma · Transição', norm: 'ibs_hist', grupo: 'ibs', curta: 'Fundo de Transição',  cor: '#008A5B', projCampo: 'hist',         descPadrao: 'Fundo de Transição (Aba Projeção · Valores Anuais · 2027+)' },
  { cod: 'Reforma · IBS Mun.',  norm: 'ibs_mun',  grupo: 'ibs', curta: 'IBS Municipal',       cor: '#1D4ED8', projCampo: 'ibsMunicipal', descPadrao: 'IBS Municipal (Aba Projeção · Valores Anuais · 2027+)' },
  { cod: 'Reforma · Cota Est.', norm: 'ibs_est',  grupo: 'ibs', curta: 'Cota-Parte IBS Est.', cor: '#0284C7', projCampo: 'cotaEstadual', descPadrao: 'Cota-Parte do IBS Estadual (Aba Projeção · Valores Anuais · 2027+)' },
  { cod: 'Reforma · Seguro',    norm: 'ibs_pay',  grupo: 'ibs', curta: 'Seguro Receita',      cor: '#D94624', projCampo: 'pay',          descPadrao: 'Seguro Receita (Aba Projeção · Valores Anuais · 2027+)' }
 ];

 const CONTAS_EVO = [...CONTAS_BRUTAS, ...CONTAS_IBS];

 // 5 contas de Deduções FUNDEB (Pilha 2)
 const CONTAS_FUNDEB = [
  { cod: '1.7.1.1.51.0.0', norm: '17115100', descPadrao: 'Dedução FUNDEB · FPM' },
  { cod: '1.7.1.1.52.0.0', norm: '17115200', descPadrao: 'Dedução FUNDEB · ITR' },
  { cod: '1.7.2.1.50.0.0', norm: '17215000', descPadrao: 'Dedução FUNDEB · ICMS' },
  { cod: '1.7.2.1.51.0.0', norm: '17215100', descPadrao: 'Dedução FUNDEB · IPVA' },
  { cod: '1.7.2.1.52.0.0', norm: '17215200', descPadrao: 'Dedução FUNDEB · IPI-Exportação' }
 ];

 // Séries empilhadas do gráfico dedicado de Deduções do FUNDEB por Receita (2019–2040 · paleta canônica)
 const SERIES_FUNDEB_EMP = [
  { key: 'icms',      label: 'Cota-Parte ICMS',         cor: '#C48B58' },
  { key: 'transicao', label: 'Fundo de Transição',      cor: '#008A5B' },
  { key: 'ibsEst',    label: 'Cota-Parte IBS Estadual', cor: '#0284C7' },
  { key: 'seguro',    label: 'Seguro-Receita',          cor: '#D94624' },
  { key: 'fpm',       label: 'FPM',                     cor: '#D97706' },
  { key: 'ipva',      label: 'IPVA',                    cor: '#1D4ED8' },
  { key: 'ipiExp',    label: 'IPI-Exportação',          cor: '#5E4B3C' },
  { key: 'itr',       label: 'ITR',                     cor: '#E6C280' }
 ];
 let fundebModoGrafico = 'valores';

 // 5 contas de Outras Deduções da Receita (subtraídas na Pilha 1)
 const CONTAS_OUTRAS_DED = [
  { cod: '1.1.1.2.50.0.0', norm: '11125000', descPadrao: 'Outras Deduções · IPTU' },
  { cod: '1.1.1.2.53.0.0', norm: '11125300', descPadrao: 'Outras Deduções · ITBI' },
  { cod: '1.1.1.3.00.0.0', norm: '11130000', descPadrao: 'Outras Deduções · IRRF' },
  { cod: '1.1.1.4.51.0.0', norm: '11145100', descPadrao: 'Outras Deduções · ISS' },
  { cod: '1.1.2.0.00.0.0', norm: '11200000', descPadrao: 'Outras Deduções · Taxas' }
 ];

 // Equivalência do ementário SICONFI 2019–2021 (usada SOMENTE se o código 2022+ estiver ausente no ano)
 const EQUIV_LEGADO_2019_2021 = {
  '11125000': ['11180110'],
  '11125300': ['11180140'],
  '11130000': ['11130300'],
  '11145100': ['11180230'],
  '17115100': ['17180120', '17180130', '17180140'],
  '17115200': ['17180150'],
  '17115600': ['17180610'],
  '17215000': ['17280110'],
  '17215100': ['17280120'],
  '17215200': ['17280130']
 };

 const SET_BRUTAS = new Set(CONTAS_BRUTAS.map(c => c.norm));
 const SET_FUNDEB = new Set(CONTAS_FUNDEB.map(c => c.norm));
 const SET_OUTRAS_DED = new Set(CONTAS_OUTRAS_DED.map(c => c.norm));
 const RC_TOTAL_NORM = '10000000';

 const LEGADO_PARA_CANONICO = new Map();
 for (const [canon, lista] of Object.entries(EQUIV_LEGADO_2019_2021)){
  for (const leg of lista) LEGADO_PARA_CANONICO.set(leg, canon);
 }

 // 14 contas de Receitas de Impostos para cálculo do gasto com educação (LRF / MDE · CF art. 212)
 const CONTAS_MDE_LRF = [
  { cod: '1.1.1.2.50.0.0', norm: '11125000', grupo: 'proprio', curta: 'IPTU',                         cor: '#008A5B', legados: ['11180110'],             descPadrao: 'Imposto sobre a Propriedade Predial e Territorial Urbana (IPTU)' },
  { cod: '1.1.1.2.53.0.0', norm: '11125300', grupo: 'proprio', curta: 'ITBI',                         cor: '#00603F', legados: ['11180140'],             descPadrao: 'Imposto sobre Transmissão "Inter Vivos" de Bens Imóveis (ITBI)' },
  { cod: '1.1.1.4.51.1.0', norm: '11145110', grupo: 'proprio', curta: 'ISSQN',                        cor: '#0F4C5C', legados: ['11180230'],             descPadrao: 'Imposto sobre Serviços de Qualquer Natureza (ISSQN)' },
  { cod: '1.1.1.4.51.2.0', norm: '11145120', grupo: 'proprio', curta: 'Adicional ISS (FCP)',          cor: '#3B82F6', legados: ['11180240'],             descPadrao: 'Adicional ISS — Fundo de Combate à Pobreza' },
  { cod: '1.1.1.3.03.0.0', norm: '11130300', grupo: 'proprio', curta: 'IRRF',                         cor: '#1D4ED8', legados: [],                       descPadrao: 'Imposto sobre a Renda — Retido na Fonte (IRRF)' },
  { cod: '1.7.1.1.51.1.0', norm: '17115110', grupo: 'transf',  curta: 'FPM · Cota Mensal',            cor: '#D97706', legados: ['17180120'],             descPadrao: 'Cota-Parte do FPM — Cota Mensal' },
  { cod: '1.7.1.1.51.2.0', norm: '17115120', grupo: 'transf',  curta: 'FPM · Cotas Extras',           cor: '#E6C280', legados: ['17180130', '17180140'], descPadrao: 'Cota-Parte do FPM — Cotas Extras (1%)' },
  { cod: '1.7.2.1.50.0.0', norm: '17215000', grupo: 'transf',  curta: 'Cota-Parte ICMS',              cor: '#C48B58', legados: ['17280110'],             descPadrao: 'Cota-Parte do ICMS' },
  { cod: '1.7.2.1.52.0.0', norm: '17215200', grupo: 'transf',  curta: 'Cota-Parte IPI-Exp.',          cor: '#8C5A3C', legados: ['17280130'],             descPadrao: 'Cota-Parte do IPI — Estados / Exportação' },
  { cod: '1.7.1.1.52.0.0', norm: '17115200', grupo: 'transf',  curta: 'Cota-Parte ITR',               cor: '#B8432F', legados: ['17180150'],             descPadrao: 'Cota-Parte do ITR' },
  { cod: '1.7.2.1.51.0.0', norm: '17215100', grupo: 'transf',  curta: 'Cota-Parte IPVA',              cor: '#1E3A5F', legados: ['17280120'],             descPadrao: 'Cota-Parte do IPVA' },
  { cod: '1.7.1.1.55.0.0', norm: '17115500', grupo: 'transf',  curta: 'Cota-Parte IOF-Ouro',          cor: '#9A7B4F', legados: ['17180160'],             descPadrao: 'Cota-Parte do IOF-Ouro' },
  { cod: '1.7.2.9.53.0.0', norm: '17295300', grupo: 'transf',  curta: 'Transf. Estados (1.7.2.9.53)', cor: '#5E4B3C', legados: [],                       descPadrao: 'Transferências de Impostos / Compensações dos Estados' },
  { cod: '1.7.1.9.61.0.0', norm: '17196100', grupo: 'transf',  curta: 'Transf. União (1.7.1.9.61)',   cor: '#64748B', legados: [],                       descPadrao: 'Auxílio Financeiro / Compensação Tributária da União' }
 ];
 const SET_MDE_EXATOS = new Set([
  ...CONTAS_MDE_LRF.map(c => c.norm),
  ...CONTAS_MDE_LRF.flatMap(c => c.legados),
  '11145100', '17115100', '11130000'
 ]);
 // 13 contas de Receitas de Impostos para cálculo do gasto com saúde (LRF / ASPS · LC 141/2012 · exclui 1.7.1.1.51.2.0 Cotas Extras FPM)
 const CONTAS_SAUDE_LRF = CONTAS_MDE_LRF.filter(c => c.norm !== '17115120');
 const SET_MDE_PREFIX7 = new Set([
  ...CONTAS_MDE_LRF.map(c => c.norm.slice(0, 7)),
  ...CONTAS_MDE_LRF.flatMap(c => (c.legados || []).map(l => l.slice(0, 7)))
 ]);
 const SET_MDE_PREFIX6 = new Set(
  CONTAS_MDE_LRF.filter(c => c.norm.endsWith('00')).map(c => c.norm.slice(0, 6))
 );

 // Normaliza máscaras de 8 dígitos (1.1.1.2.50.0.0) e 10 dígitos sintéticos (1.1.1.2.50.00.00) sem colidir com contas-filhas
 function normalizarCodigoConta(raw){
  const s = String(raw ?? '').trim().split(/\s*-\s*/)[0].trim();
  const digits = s.replace(/\D/g, '');
  if (digits.length === 10 && digits.endsWith('00')) return digits.slice(0, 8);
  if (digits.length === 9 && digits.endsWith('0')) return digits.slice(0, 8);
  return digits;
 }

 function classificarColuna(col){
  const nome = String(col?.nome || col?.coluna || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const tipo = String(col?.tipo_movimento || '').toUpperCase();
  const sinal = Number(col?.sinal);
  const id = Number(col?.id ?? col?.coluna_id);
  if (nome.includes('fundeb') || id === 3) return { cat: 'FUNDEB', prio: 2 };
  if (tipo === 'DEDUCAO' || sinal < 0 || nome.includes('deduc') || id === 1 || id === 4 || id === 5){
   const prio = (nome.includes('outras') || nome.includes('transfer') || id === 4 || id === 5) ? 2 : 1;
   return { cat: 'OUTRA_DED', prio };
  }
  if (tipo === 'BRUTA' || sinal > 0 || nome.includes('realizad') || id === 2 || id === 6){
   const prio = (nome.includes('bruta') || id === 6) ? 2 : 1;
   return { cat: 'BRUTA', prio };
  }
  return { cat: 'OUTRO', prio: 0 };
 }

 async function consultarSupabase(tabela, select, filtro){
  if (window.SupabaseIBS && typeof window.SupabaseIBS.sbFetchAll === 'function'){
   return await window.SupabaseIBS.sbFetchAll(tabela, select, filtro, 1000, 4);
  }
  let token = SUPABASE_ANON_KEY;
  try {
   const raw = localStorage.getItem('ibs_supabase_session_v1') || sessionStorage.getItem('ibs_supabase_session_v1');
   const parsed = raw ? JSON.parse(raw) : null;
   if (parsed?.access_token) token = parsed.access_token;
  } catch (_) {}
  const qs = `select=${encodeURIComponent(select)}${filtro ? '&' + filtro : ''}`;
  const baseUrl = `${String(SUPABASE_URL).replace(/\/$/, '')}/rest/v1/${tabela}?${qs}`;
  const pageSize = 1000;
  const out = [];
  for (let off = 0; off < 20000; off += pageSize){
   const resp = await fetch(baseUrl, {
    headers: {
     apikey: SUPABASE_ANON_KEY,
     Authorization: 'Bearer ' + token,
     Accept: 'application/json',
     Range: `${off}-${off + pageSize - 1}`
    }
   });
   if (!resp.ok) throw new Error(`HTTP ${resp.status} em ${tabela}`);
   const batch = await resp.json();
   if (!Array.isArray(batch) || !batch.length) break;
   out.push(...batch);
   if (batch.length < pageSize) break;
  }
  return out;
 }

 let dimCache = null, dimPromise = null;
 const cacheMunicipio = new Map();
 const promessaMunicipio = new Map();
 let reqSeqRl = 0;

 // Estado interativo da consulta das 13 receitas + 4 receitas da Reforma, Pessoal (fórmula RCL x Pessoal) e CAGR
 const ANO_EMP_FIM = 2040;
 const SIM_CONTAS_PRINCIPAIS = [NORM_IPTU, NORM_ITBI, NORM_IRRF, NORM_TAXAS, NORM_FPM, NORM_IPVA, NORM_ITR, NORM_IPI_EXP];
 const SIM_CONTAS_EXTRAS = [NORM_CMEL, NORM_AGRO];
 const SIM_CONTAS_TODAS = [...SIM_CONTAS_PRINCIPAIS, ...SIM_CONTAS_EXTRAS];
 const SIM_PROPRIAS_SET = new Set([NORM_IPTU, NORM_ITBI, NORM_IRRF, NORM_TAXAS]);

 let ultimaSerieNominal = [];
 let ultimaSerie = [];
 let ultimaSerieEmp2050 = [];
 let empVisaoAtiva = 'livre_fundeb'; // 'livre_fundeb' | 'area' | 'gnd'
 let empFormatoStack = 'valores';    // 'valores' | 'pct' (usado em 'area' e 'gnd')

 const SERIES_AREA_EMP = [
  { key: 'prev',   label: 'Previdência (RPPS)', cor: '#B45309' },
  { key: 'outras', label: 'Outras Destinações', cor: '#008A5B' },
  { key: 'saude',  label: 'Saúde (CO 1002)',    cor: '#0F766E' },
  { key: 'educ',   label: 'Educação Livre',     cor: '#1D4ED8' },
  { key: 'fundeb', label: 'FUNDEB (RREO)',      cor: '#D94624' },
  { key: 'sup',    label: 'Superávit (Saldo)',  cor: '#15803D' }
 ];

 const SERIES_GND_EMP = [
  { key: 'g31',     label: '3.1 Pessoal e Encargos',      cor: '#0284C7' },
  { key: 'g33',     label: '3.3 Outras Desp. Correntes',  cor: '#E69F00' },
  { key: 'g44',     label: '4.4 Investimentos (Capital)', cor: '#6D28D9' },
  { key: 'goutros', label: 'Outros GNDs (3.2, 4.5, 4.6)', cor: '#5E4B3C' },
  { key: 'sup3',    label: 'Superávit (Saldo Livre)',     cor: '#15803D' }
 ];
 let ultimaSerieEmpPadrao = [];
 let ultimaInfoProjReal = new Map();
 let ultimaFolhaBase = null;
 let ultimoCagrDtp = null;
 let ultimoDescPorNorm = new Map();
 let ultimoModoValor = 'real';

 // Estado do simulador interativo de crescimento real anual (2026–2040 · exclusivo do Cenário Projetado)
 let simCodigoMun = null;
 const simOverrides = new Map();
 let simDtpOverride = null;
 const SIM_CONTAS_FUNDEB = [NORM_FPM, NORM_IPVA, NORM_IPI_EXP, NORM_ITR];
 const FUNDEB_KEY_POR_NORM = { '17115100': 'fpm', '17215100': 'ipva', '17215200': 'ipiExp', '17115200': 'itr' };
 let simPresetAtivo = 'padrao';
 let simFundebPresetAtivo = 'padrao';
 let simTaxasPadrao = new Map();
 let simDtpPadrao = null;

 // Estado do simulador interativo e da Planilha das receitas de Educação (LRF / MDE)
 const ANO_EDU_FIM = 2040;
 const ANO_EDU_TBL_INI = 2025;
 const EDU_TBL_OCULTAR_ZERADAS = true;
 const EDU_TBL_LIMIAR_ZERO = 0.0005;
 const CONTAS_MDE_IBS = [
  { cod: 'Reforma · Transição', norm: 'ibs_hist', grupo: 'ibs', curta: 'Transição',       cor: '#10B981', projCampo: 'hist',         descPadrao: 'Fundo de Transição (Aba Projeção · Valores Anuais · 2029+)' },
  { cod: 'Reforma · IBS Mun.',  norm: 'ibs_mun',  grupo: 'ibs', curta: 'IBS Municipal',   cor: '#2563EB', projCampo: 'ibsMunicipal', descPadrao: 'IBS Municipal (Aba Projeção · Valores Anuais · 2027+)' },
  { cod: 'Reforma · Cota Est.', norm: 'ibs_est',  grupo: 'ibs', curta: 'IBS cota-parte',  cor: '#0284C7', projCampo: 'cotaEstadual', descPadrao: 'Cota-Parte do IBS Estadual (Aba Projeção · Valores Anuais · 2027+)' },
  { cod: 'Reforma · Seguro',    norm: 'ibs_pay',  grupo: 'ibs', curta: 'Seguro Receita',  cor: '#D94624', projCampo: 'pay',          descPadrao: 'Seguro Receita (Aba Projeção · Valores Anuais · 2029+)' }
 ];
 const EDU_RENOMES_CURTA = {
  '17215000': 'ICMS cota-parte',
  '17215100': 'IPVA cota-parte',
  '17215200': 'IPI-Exp cota-parte',
  '17115500': 'IOF Ouro cota-parte',
  '17115200': 'ITR cota-parte'
 };
 // Contas consolidadas da Educação (LRF / MDE): unifica FPM Cota Mensal + FPM Cotas Extras em um único item (1.7.1.1.51.0.0 · FPM)
 const CONTAS_EDU_GRAF = [
  ...CONTAS_MDE_LRF
   .filter(c => c.norm !== '17115110' && c.norm !== '17115120')
   .map(c => EDU_RENOMES_CURTA[c.norm] ? { ...c, curta: EDU_RENOMES_CURTA[c.norm] } : { ...c }),
  { cod: '1.7.1.1.51.0.0', norm: '17115100', grupo: 'transf', curta: 'FPM', cor: '#D97706', legados: ['17180120', '17180130', '17180140'], descPadrao: 'Cota-Parte do FPM (Cota Mensal + Cotas Extras)' }
 ];
 // Ordem fixa de empilhamento (de baixo para cima) no gráfico de Educação (LRF)
 const EDU_ORDEM_EMPILHAMENTO = [
  '17215000', // 1 - ICMS cota-parte
  '11145110', // 2 - ISSQN
  'ibs_hist', // 3 - Transição
  'ibs_mun',  // 4 - IBS Municipal
  'ibs_est',  // 5 - IBS cota-parte
  'ibs_pay',  // 6 - Seguro Receita
  '17115100', // 7 - FPM
  '11125000', // 8 - IPTU
  '11125300', // 9 - ITBI
  '17215100', // 10 - IPVA cota-parte
  '11130300', // 11 - IRRF
  '17215200', // 12 - IPI-Exp cota-parte
  '17115500', // 13 - IOF Ouro cota-parte
  '17115200', // 14 - ITR cota-parte
  '11145120', // Residual: Adicional ISS (FCP)
  '17295300', // Residual: Transf. Estados (1.7.2.9.53)
  '17196100'  // Residual: Transf. União (1.7.1.9.61)
 ];
 const _eduOrdemMap = new Map(EDU_ORDEM_EMPILHAMENTO.map((n, idx) => [n, idx]));
 const CONTAS_EDU_TODAS = [...CONTAS_EDU_GRAF, ...CONTAS_MDE_IBS].sort(
  (a, b) => (_eduOrdemMap.get(a.norm) ?? 999) - (_eduOrdemMap.get(b.norm) ?? 999)
 );
 const EDU_SIM_PROPRIAS = ['11125000', '11125300', '11130300'];
 const EDU_SIM_TRANSF_PRINC = ['17115100', '17215100', '17215200', '17115200'];
 const EDU_SIM_TRANSF_EXTRAS = ['17115500', '17295300', '17196100'];
 const EDU_SIM_TODAS = [...EDU_SIM_PROPRIAS, ...EDU_SIM_TRANSF_PRINC, ...EDU_SIM_TRANSF_EXTRAS];
 const eduSimOverrides = new Map();
 let eduSimTaxasPadrao = new Map();

 // Estado do simulador interativo e da Planilha das receitas de Saúde (LRF / ASPS · LC 141/2012 · CF art. 198)
 const ANO_SAUDE_FIM = 2040;
 const ANO_SAUDE_TBL_INI = 2025;
 const SAUDE_TBL_OCULTAR_ZERADAS = true;
 const SAUDE_TBL_LIMIAR_ZERO = 0.0005;
 const SAUDE_RENOMES_CURTA = {
  '17115110': 'FPM (Cota Mensal)',
  '17215000': 'ICMS cota-parte',
  '17215100': 'IPVA cota-parte',
  '17215200': 'IPI-Exp cota-parte',
  '17115500': 'IOF Ouro cota-parte',
  '17115200': 'ITR cota-parte'
 };
 // 13 contas da Saúde (ASPS · LC 141/2012): exclui 1.7.1.1.51.2.0 (Cotas Extras de 1% do FPM)
 const CONTAS_SAUDE_GRAF = CONTAS_SAUDE_LRF.map(c =>
  SAUDE_RENOMES_CURTA[c.norm] ? { ...c, curta: SAUDE_RENOMES_CURTA[c.norm] } : { ...c }
 );
 const SAUDE_ORDEM_EMPILHAMENTO = [
  '17215000', // 1 - ICMS cota-parte
  '11145110', // 2 - ISSQN
  'ibs_hist', // 3 - Transição
  'ibs_mun',  // 4 - IBS Municipal
  'ibs_est',  // 5 - IBS cota-parte
  'ibs_pay',  // 6 - Seguro Receita
  '17115110', // 7 - FPM (Cota Mensal)
  '11125000', // 8 - IPTU
  '11125300', // 9 - ITBI
  '17215100', // 10 - IPVA cota-parte
  '11130300', // 11 - IRRF
  '17215200', // 12 - IPI-Exp cota-parte
  '17115500', // 13 - IOF Ouro cota-parte
  '17115200', // 14 - ITR cota-parte
  '11145120', // Residual: Adicional ISS (FCP)
  '17295300', // Residual: Transf. Estados (1.7.2.9.53)
  '17196100'  // Residual: Transf. União (1.7.1.9.61)
 ];
 const _saudeOrdemMap = new Map(SAUDE_ORDEM_EMPILHAMENTO.map((n, idx) => [n, idx]));
 const CONTAS_SAUDE_TODAS = [...CONTAS_SAUDE_GRAF, ...CONTAS_MDE_IBS].sort(
  (a, b) => (_saudeOrdemMap.get(a.norm) ?? 999) - (_saudeOrdemMap.get(b.norm) ?? 999)
 );
 const SAUDE_SIM_PROPRIAS = ['11125000', '11125300', '11130300'];
 const SAUDE_SIM_TRANSF_PRINC = ['17115110', '17215100', '17215200', '17115200'];
 const SAUDE_SIM_TRANSF_EXTRAS = ['17115500', '17295300', '17196100'];
 const SAUDE_SIM_TODAS = [...SAUDE_SIM_PROPRIAS, ...SAUDE_SIM_TRANSF_PRINC, ...SAUDE_SIM_TRANSF_EXTRAS];
 const saudeSimOverrides = new Map();
 let saudeSimTaxasPadrao = new Map();
 let ultimoIndEscaladoMap = new Map();

 function ehCenarioProjetado(){
  return (model?.cenario?.categoria || 'projetado') !== 'base';
 }

 function sincronizarGrupoSeg(containerId, dataAttr, valorAtivo){
  const wrap = el(containerId);
  if (!wrap) return;
  wrap.querySelectorAll('button').forEach(btn => {
   const on = btn.dataset[dataAttr] === String(valorAtivo);
   btn.classList.toggle('is-active', on);
   btn.setAttribute('aria-pressed', String(on));
  });
 }

 // Premissas de inflação do Cenário Projetado (Focus 2026–2029 + premissa #param-ipca para 2030+)
 function obterCenarioInflacaoProjetada(){
  const campoVal = typeof numeroDoCampo === 'function' ? numeroDoCampo(el('param-ipca')) : NaN;
  const ipcaLongo = Number.isFinite(campoVal) ? campoVal : (ipcaPadrao?.[2030]?.taxa ?? 4);
  const campoNac = typeof numeroDoCampo === 'function' ? numeroDoCampo(el('param-receitaNacional')) : NaN;
  const recNac = Number.isFinite(campoNac) ? campoNac : (Number.isFinite(model?.cenario?.receitaNacional) && model.cenario.categoria !== 'base' ? model.cenario.receitaNacional : 2.5);
  const modoCresc = typeof modoCrescimentoNacionalAtivo === 'function' ? modoCrescimentoNacionalAtivo() : (model?.cenario?.modoCrescimento || 'demografico');
  return { ...(model?.cenario || {}), categoria: 'projetado', ipca: ipcaLongo, receitaNacional: recNac, modoCrescimento: modoCresc };
 }

 async function carregarDimensoes(){
  if (dimCache) return dimCache;
  if (dimPromise) return dimPromise;
  dimPromise = (async () => {
   const [colunas, contas] = await Promise.all([
    consultarSupabase('dim_receita_coluna', 'id,nome,tipo_movimento,sinal', 'order=id.asc'),
    consultarSupabase('dim_receita_conta', 'id,conta_original,codigo_conta,descricao_conta', 'order=id.asc')
   ]);
   const colMap = new Map();
   for (const c of (colunas || [])){
    colMap.set(Number(c.id), { ...c, ...classificarColuna(c) });
   }
   const contaMap = new Map();
   const descPorNorm = new Map();
   for (const ct of (contas || [])){
    const norm = normalizarCodigoConta(ct.codigo_conta || ct.conta_original);
    const desc = String(ct.descricao_conta || ct.conta_original || '').trim();
    contaMap.set(Number(ct.id), { ...ct, norm, desc });
    if (norm && desc && !descPorNorm.has(norm)) descPorNorm.set(norm, desc);
   }
   dimCache = { colMap, contaMap, descPorNorm };
   dimPromise = null;
   return dimCache;
  })().catch(err => {
   dimPromise = null;
   throw err;
  });
  return dimPromise;
 }

 function agregarLinhasPorAno(entradas, descPorNorm){
  const porAno = new Map();
  const garantirAno = ano => {
   if (!porAno.has(ano)){
    porAno.set(ano, {
     brutaPorNorm: new Map(),
     mdePorNorm: new Map(),
     mdeDedPorNorm: new Map(),
     rendDepPorNorm: new Map(),
     rendDepDedPorNorm: new Map(),
     fundebPorNorm: new Map(),
     fundebRecPorNorm: new Map(),
     outraDedPorNorm: new Map(),
     rcBruta: { prio: 0, val: 0 },
     rcFundeb: 0,
     rcOutraDed: { prio: 0, val: 0 }
    });
   }
   return porAno.get(ano);
  };

  const acumularNorm = (mapa, key, prio, valor) => {
   const cur = mapa.get(key);
   if (!cur || prio > cur.prio) mapa.set(key, { prio, val: valor });
   else if (prio === cur.prio) cur.val += valor;
  };

  for (const e of entradas){
   const ano = Number(e.ano);
   if (!Number.isFinite(ano) || ano < ANO_INI || ano > ANO_FIM) continue;
   const norm = e.norm;
   const valMi = Number(e.valorReais) / 1e6;
   if (!Number.isFinite(valMi)) continue;
   const bucket = garantirAno(ano);

   if (norm === RC_TOTAL_NORM){
    if (e.cat === 'BRUTA'){
     if (e.prio > bucket.rcBruta.prio) bucket.rcBruta = { prio: e.prio, val: valMi };
     else if (e.prio === bucket.rcBruta.prio) bucket.rcBruta.val += valMi;
    } else if (e.cat === 'FUNDEB'){
     bucket.rcFundeb += Math.abs(valMi);
    } else if (e.cat === 'OUTRA_DED'){
     if (e.prio > bucket.rcOutraDed.prio) bucket.rcOutraDed = { prio: e.prio, val: Math.abs(valMi) };
     else if (e.prio === bucket.rcOutraDed.prio) bucket.rcOutraDed.val += Math.abs(valMi);
    }
    continue;
   }

   const ehContaMde = SET_MDE_EXATOS.has(norm) || (norm.length === 8 && (SET_MDE_PREFIX7.has(norm.slice(0, 7)) || SET_MDE_PREFIX6.has(norm.slice(0, 6))));
   if (ehContaMde && e.cat === 'BRUTA'){
    acumularNorm(bucket.mdePorNorm, norm, e.prio, valMi);
   } else if (ehContaMde && e.cat === 'OUTRA_DED'){
    acumularNorm(bucket.mdeDedPorNorm, norm, e.prio, Math.abs(valMi));
   }

   // Captura 1.3.2.1.01.0.0 (Remuneração de Depósitos Bancários) + ementário 2019–2021 (1.3.2.1.00.1.0 / subcontas)
   const ehContaRendDep = norm === '13210100' || norm === '13210010' || norm === '13210000' ||
    (norm.length === 8 && (norm.startsWith('132101') || norm.startsWith('1321001')));
   if (ehContaRendDep && e.cat === 'BRUTA'){
    acumularNorm(bucket.rendDepPorNorm, norm, e.prio, valMi);
   } else if (ehContaRendDep && e.cat === 'OUTRA_DED'){
    acumularNorm(bucket.rendDepDedPorNorm, norm, e.prio, Math.abs(valMi));
   }

   // Captura Transferências do FUNDEB recebidas (1.7.5.1.50.0.0 + Complementação União 1.7.1.5.50/51/52)
   if (e.cat === 'BRUTA' && norm && (norm.startsWith('1751') || norm.startsWith('17155') || norm.startsWith('1758011'))){
    acumularNorm(bucket.fundebRecPorNorm, norm, e.prio, valMi);
   }

   const canonLegado = LEGADO_PARA_CANONICO.get(norm) || null;
   if (e.cat === 'BRUTA' && (SET_BRUTAS.has(norm) || (canonLegado && SET_BRUTAS.has(canonLegado)))){
    acumularNorm(bucket.brutaPorNorm, norm, e.prio, valMi);
   } else if (e.cat === 'FUNDEB' && (SET_FUNDEB.has(norm) || (canonLegado && SET_FUNDEB.has(canonLegado)))){
    acumularNorm(bucket.fundebPorNorm, norm, e.prio, Math.abs(valMi));
   } else if (e.cat === 'OUTRA_DED' && (SET_OUTRAS_DED.has(norm) || (canonLegado && SET_OUTRAS_DED.has(canonLegado)))){
    acumularNorm(bucket.outraDedPorNorm, norm, e.prio, Math.abs(valMi));
   }
  }

  const lerValorCanonico = (mapaPorNorm, canonNorm) => {
   if (mapaPorNorm.has(canonNorm)) return mapaPorNorm.get(canonNorm).val;
   const legados = EQUIV_LEGADO_2019_2021[canonNorm];
   if (!legados) return 0;
   let soma = 0;
   for (const leg of legados){
    if (mapaPorNorm.has(leg)) soma += mapaPorNorm.get(leg).val;
   }
   return soma;
  };

  const serieNominal = [];
  for (let ano = ANO_INI; ano <= ANO_FIM; ano++){
   const b = porAno.get(ano);
   if (!b) continue;
   const detalheBruta = {}, detalheFundeb = {}, detalheOutraDed = {};
   let propriasBrutas = 0, transfBrutas = 0, totalFundeb = 0, totalOutraDed = 0;

   for (const ct of CONTAS_BRUTAS){
    const v = lerValorCanonico(b.brutaPorNorm, ct.norm);
    detalheBruta[ct.norm] = v;
    if (ct.grupo === 'propria') propriasBrutas += v;
    else transfBrutas += v;
   }
   for (const ct of CONTAS_FUNDEB){
    const v = lerValorCanonico(b.fundebPorNorm, ct.norm);
    detalheFundeb[ct.norm] = v;
    totalFundeb += v;
   }
   for (const ct of CONTAS_OUTRAS_DED){
    const v = lerValorCanonico(b.outraDedPorNorm, ct.norm);
    detalheOutraDed[ct.norm] = v;
    totalOutraDed += v;
   }

   // Apuração das contas de impostos para Educação (14 contas · MDE/LRF) e Saúde (13 contas · ASPS/LRF)
   // Regra oficial RREO Anexos 8 e 12: Receitas Brutas Realizadas − Outras Deduções (sem deduzir FUNDEB)
   const lerMdeMapa = (mapa, ct) => {
    if (mapa.has(ct.norm)) return { val: mapa.get(ct.norm).val, achou: true };
    if (ct.legados && ct.legados.length){
     let soma = 0, achouLeg = false;
     for (const leg of ct.legados){
      if (mapa.has(leg)){ soma += mapa.get(leg).val; achouLeg = true; }
      else {
       const legPref7 = leg.slice(0, 7);
       for (const [k, obj] of mapa.entries()){
        if (k.length === 8 && k.startsWith(legPref7) && k[7] !== '0'){ soma += obj.val; achouLeg = true; }
       }
      }
     }
     if (achouLeg) return { val: soma, achou: true };
    }
    const pref7 = ct.norm.slice(0, 7);
    let somaFilhos = 0, achouFilho = false;
    for (const [k, obj] of mapa.entries()){
     if (k.length === 8 && k.startsWith(pref7) && k[7] !== '0'){ somaFilhos += obj.val; achouFilho = true; }
    }
    if (achouFilho) return { val: somaFilhos, achou: true };
    if (ct.norm.endsWith('00')){
     const pref6 = ct.norm.slice(0, 6);
     let somaSubSint = 0, achouSubSint = false;
     for (const [k, obj] of mapa.entries()){
      if (k.length === 8 && k.startsWith(pref6) && k[6] !== '0' && k[7] === '0'){ somaSubSint += obj.val; achouSubSint = true; }
     }
     if (achouSubSint) return { val: somaSubSint, achou: true };
     let somaSubAnalit = 0, achouSubAnalit = false;
     for (const [k, obj] of mapa.entries()){
      if (k.length === 8 && k.startsWith(pref6) && k[6] !== '0' && k[7] !== '0'){ somaSubAnalit += obj.val; achouSubAnalit = true; }
     }
     if (achouSubAnalit) return { val: somaSubAnalit, achou: true };
     if (ct.norm === '11130300' && mapa.has('11130000')) return { val: mapa.get('11130000').val, achou: true };
    }
    return { val: 0, achou: false };
   };

   const mdeBruta = {}, mdeBrutaAchou = {};
   const mdeDed = {}, mdeDedAchou = {};
   for (const ct of CONTAS_MDE_LRF){
    const rb = lerMdeMapa(b.mdePorNorm, ct);
    mdeBruta[ct.norm] = rb.val;
    mdeBrutaAchou[ct.norm] = rb.achou;
    const rd = lerMdeMapa(b.mdeDedPorNorm, ct);
    mdeDed[ct.norm] = rd.val;
    mdeDedAchou[ct.norm] = rd.achou;
   }
   // Fallback do pai sintético apenas se AMBAS as subcontas do par estiverem ausentes no ano
   if (!mdeBrutaAchou['11145110'] && !mdeBrutaAchou['11145120'] && b.mdePorNorm.has('11145100')){
    mdeBruta['11145110'] = b.mdePorNorm.get('11145100').val;
   }
   if (!mdeDedAchou['11145110'] && !mdeDedAchou['11145120'] && b.mdeDedPorNorm.has('11145100')){
    mdeDed['11145110'] = b.mdeDedPorNorm.get('11145100').val;
   }
   let fpmUsouPaiSintetico = false;
   if (!mdeBrutaAchou['17115110'] && !mdeBrutaAchou['17115120'] && b.mdePorNorm.has('17115100')){
    mdeBruta['17115110'] = b.mdePorNorm.get('17115100').val;
    fpmUsouPaiSintetico = true;
   }
   if (!mdeDedAchou['17115110'] && !mdeDedAchou['17115120'] && b.mdeDedPorNorm.has('17115100')){
    mdeDed['17115110'] = b.mdeDedPorNorm.get('17115100').val;
   }

   const detalheMde = {}, detalheSaude = {};
   let mdeProprios = 0, mdeTransf = 0, mdeDeducoes = 0;
   let saudeProprios = 0, saudeTransf = 0, saudeDeducoes = 0;
   for (const ct of CONTAS_MDE_LRF){
    const ded = mdeDed[ct.norm] || 0;
    const liq = Math.max(0, (mdeBruta[ct.norm] || 0) - ded);
    detalheMde[ct.norm] = liq;
    mdeDeducoes += ded;
    if (ct.grupo === 'proprio') mdeProprios += liq;
    else mdeTransf += liq;

    if (ct.norm !== '17115120'){
     const liqSaude = (ct.norm === '17115110' && fpmUsouPaiSintetico) ? (liq * (22.5 / 25.5)) : liq;
     detalheSaude[ct.norm] = liqSaude;
     saudeDeducoes += ded;
     if (ct.grupo === 'proprio') saudeProprios += liqSaude;
     else saudeTransf += liqSaude;
    }
   }
   const mdeTotal = mdeProprios + mdeTransf;
   const saudeTotal = saudeProprios + saudeTransf;

   // Resolução canônica da receita 1.3.2.1.01.0.0 (Remuneração de Depósitos Bancários):
   // 1) 13210100 (2022–2025) -> 2) filhas 132101xx -> 3) 13210010 (legado 2019–2021) -> 4) filhas 1321001x -> 5) 13210000
   const lerRendDepMapa = mapa => {
    if (mapa.has('13210100')) return { val: mapa.get('13210100').val, achou: true, origem: '1.3.2.1.01.0.0' };
    let soma101 = 0, achou101 = false;
    for (const [k, obj] of mapa.entries()){
     if (k.length === 8 && k.startsWith('132101') && k.slice(6) !== '00'){ soma101 += obj.val; achou101 = true; }
    }
    if (achou101) return { val: soma101, achou: true, origem: '1.3.2.1.01.x.x' };
    if (mapa.has('13210010')) return { val: mapa.get('13210010').val, achou: true, origem: '1.3.2.1.00.1.0 (legado 19–21)' };
    let soma001 = 0, achou001 = false;
    for (const [k, obj] of mapa.entries()){
     if (k.length === 8 && k.startsWith('1321001') && k[7] !== '0'){ soma001 += obj.val; achou001 = true; }
    }
    if (achou001) return { val: soma001, achou: true, origem: '1.3.2.1.00.1.x (legado 19–21)' };
    if (mapa.has('13210000')) return { val: mapa.get('13210000').val, achou: true, origem: '1.3.2.1.00.0.0 (legado)' };
    return { val: 0, achou: false, origem: null };
   };
   const rdBruta = lerRendDepMapa(b.rendDepPorNorm);
   const rdDed = lerRendDepMapa(b.rendDepDedPorNorm);
   const rendDepositos = rdBruta.achou ? Math.max(0, rdBruta.val - (rdDed.achou ? rdDed.val : 0)) : null;

   // Total do FUNDEB recebido (1.7.5.1.50.0.0 + Complementação União 1.7.1.5.50/51/52)
   let fbRecEst = 0;
   if (b.fundebRecPorNorm.has('17515000')){
    fbRecEst = b.fundebRecPorNorm.get('17515000').val;
   } else {
    let somaF = 0;
    for (const [k, obj] of b.fundebRecPorNorm.entries()){
     if (k.startsWith('175150') && k !== '17515000') somaF += obj.val;
    }
    if (somaF > 0) fbRecEst = somaF;
    else if (b.fundebRecPorNorm.has('17510000')) fbRecEst = b.fundebRecPorNorm.get('17510000').val;
    else if (b.fundebRecPorNorm.has('17580110')) fbRecEst = b.fundebRecPorNorm.get('17580110').val;
   }
   let fbRecUniao = 0;
   for (const pref of ['171550', '171551', '171552']){
    const sint = pref + '00';
    if (b.fundebRecPorNorm.has(sint)) fbRecUniao += b.fundebRecPorNorm.get(sint).val;
    else {
     for (const [k, obj] of b.fundebRecPorNorm.entries()){
      if (k.startsWith(pref) && k !== sint) fbRecUniao += obj.val;
     }
    }
   }
   const fundebRecebidoNom = Math.max(0, fbRecEst + fbRecUniao);

   const receitaBruta = propriasBrutas + transfBrutas;
   const totalDeducoes = totalFundeb + totalOutraDed;
   const pilha1Livre = receitaBruta - totalDeducoes;
   const rcLiquida = b.rcBruta.val > 0 ? Math.max(0, b.rcBruta.val - b.rcFundeb - b.rcOutraDed.val) : null;

   if (receitaBruta > 0 || totalFundeb > 0 || totalOutraDed > 0 || mdeTotal > 0 || saudeTotal > 0 || (rendDepositos != null && rendDepositos > 0)){
    serieNominal.push({
     ano,
     propriasBrutas,
     transfBrutas,
     receitaBruta,
     outrasDeducoes: totalOutraDed,
     pilha2Fundeb: totalFundeb,
     fundebRecebidoNom,
     totalDeducoes,
     pilha1Livre,
     rcNom: rcLiquida,
     rcBrutaNom: b.rcBruta.val > 0 ? b.rcBruta.val : null,
     rendDepositosNom: rendDepositos,
     rendDepositosOrigem: rdBruta.origem,
     detalheBruta,
     detalheFundeb,
     detalheOutraDed,
     mdeProprios,
     mdeTransf,
     mdeTotal,
     mdeDeducoes,
     detalheMde,
     saudeProprios,
     saudeTransf,
     saudeTotal,
     saudeDeducoes,
     detalheSaude
    });
   }
  }
  return { serieNominal, descPorNorm };
 }

 async function carregarSerieMunicipioSupabase(codigo){
  if (cacheMunicipio.has(codigo)) return cacheMunicipio.get(codigo);
  if (promessaMunicipio.has(codigo)) return promessaMunicipio.get(codigo);
  const prom = (async () => {

  const mscPorAno = new Map();
  try {
   const rowsMsc = await consultarSupabase(
    'msc_despesa_recursos_livres_sc',
    '*',
    `cod_ibge=eq.${encodeURIComponent(codigo)}&ano=gte.${ANO_INI}&ano=lte.${ANO_FIM}&order=ano.asc`
   );
   for (const rm of (Array.isArray(rowsMsc) ? rowsMsc : [])){
    const a = Number(rm.ano);
    if (Number.isFinite(a)) mscPorAno.set(a, rm);
   }
  } catch (_) {}

  const aplicarTotalizadoresMsc = resObj => {
   if (!resObj || !Array.isArray(resObj.serieNominal) || !mscPorAno.size) return resObj;
   for (const r of resObj.serieNominal){
    r.pilha1LivreDca = r.pilha1Livre;
    r.pilha2FundebDca = r.pilha2Fundeb;
    r.receitaBrutaDca = r.receitaBruta;
    r.outrasDeducoesDca = r.outrasDeducoes;
    const rm = mscPorAno.get(r.ano);
    if (!rm) continue;
    const mscBruta = Math.max(0, Number(rm.rec_bruta_500 || 0) / 1e6);
    const mscOutrasDed = Math.max(0, Number(rm.outras_deducoes_500 || 0) / 1e6);
    const mscTotalBase = Number(rm.rec_total_recursos_livres || 0) > 0
     ? (Number(rm.rec_total_recursos_livres) / 1e6)
     : Math.max(0, mscBruta - mscOutrasDed);
    const mscFundebDed = Math.max(0, Number(rm.deducao_fundeb_500 || 0) / 1e6);
    const fbRreo = Math.max(0, Number(r.fundebRecebidoNom || 0));
    const fbComp = fbRreo > mscFundebDed ? (fbRreo - mscFundebDed) : 0;
    const fbTotal = mscFundebDed + fbComp;
    const livreLiq = Math.max(0, mscTotalBase - mscFundebDed);
    if (mscTotalBase > 0){
     r.origemMsc = true;
     r.pilha1Livre = livreLiq;
     r.pilha2Fundeb = fbTotal;
     r.fundebCompMsc = fbComp;
     r.receitaBruta = mscBruta > 0 ? mscBruta : (mscTotalBase + mscOutrasDed);
     r.outrasDeducoes = mscOutrasDed;
     r.totalDeducoes = mscFundebDed + mscOutrasDed;

     // Decomposição por Área (Estágio 2 do Sankey)
     const vOutras = Math.max(0, Number(rm.emp_outras_atividades_livre ?? rm.emp_livre_ordinario ?? 0) / 1e6);
     const vSaude  = Math.max(0, Number(rm.emp_saude_livre ?? rm.emp_livre_asps ?? 0) / 1e6);
     const vEduc   = Math.max(0, Number(rm.emp_educacao_livre ?? rm.emp_livre_mde ?? 0) / 1e6);
     const vPrev   = Math.max(0, Number(rm.emp_previdencia_livre ?? 0) / 1e6);
     const vSup    = Math.max(0, Number(rm.superavit_emp_500 ?? 0) / 1e6);
     r.areaDetalheNom = { prev: vPrev, outras: vOutras, saude: vSaude, educ: vEduc, fundeb: fbTotal, sup: vSup };

     // Decomposição por Natureza Econômica · GND (Estágio 3 do Sankey)
     const fb31 = fbTotal * 0.75;
     const fb33 = fbTotal * 0.20;
     const fb44 = Math.max(0, fbTotal - fb31 - fb33);
     const gndJson = (rm.detalhe_gnd_json && typeof rm.detalhe_gnd_json === 'object') ? rm.detalhe_gnd_json : {};
     const lerGndMsc = pref => {
      const entry = gndJson[pref];
      return entry ? Math.max(0, Number(entry.emp_livre_tot ?? entry.emp_livre_ord ?? 0) / 1e6) : 0;
     };
     let g31D = lerGndMsc('3.1');
     let g33D = lerGndMsc('3.3');
     let g44D = lerGndMsc('4.4');
     let gOutD = 0;
     for (const [k, entry] of Object.entries(gndJson)){
      if (k === '3.1' || k === '3.3' || k === '4.4') continue;
      gOutD += Math.max(0, Number(entry?.emp_livre_tot ?? entry?.emp_livre_ord ?? 0) / 1e6);
     }
     const somaDespSemFb = vOutras + vSaude + vEduc + vPrev;
     const somaGndRaw = g31D + g33D + g44D + gOutD;
     if (somaGndRaw > 0.0001 && somaDespSemFb > 0){
      const kNorm = somaDespSemFb / somaGndRaw;
      g31D *= kNorm; g33D *= kNorm; g44D *= kNorm; gOutD *= kNorm;
     } else if (somaDespSemFb > 0){
      g31D = somaDespSemFb * 0.56;
      g33D = somaDespSemFb * 0.34;
      g44D = somaDespSemFb * 0.08;
      gOutD = Math.max(0, somaDespSemFb - g31D - g33D - g44D);
     }
     if (vPrev > g31D && somaDespSemFb > vPrev){
      const resto = somaDespSemFb - vPrev;
      const outR = g33D + g44D + gOutD;
      g31D = vPrev;
      if (outR > 0.0001){ const kR = resto / outR; g33D *= kR; g44D *= kR; gOutD *= kR; }
     }
     r.gndDetalheNom = { g31: g31D + fb31, g33: g33D + fb33, g44: g44D + fb44, goutros: gOutD, sup3: vSup };
    }
   }
   return resObj;
  };

  try {
   const [dims, fatos] = await Promise.all([
    carregarDimensoes(),
    consultarSupabase(
     'fato_receita_municipal_anual',
     'cod_ibge,ano,coluna_ids,conta_ids,valores_centavos',
     `cod_ibge=eq.${encodeURIComponent(codigo)}&ano=gte.${ANO_INI}&ano=lte.${ANO_FIM}&order=ano.asc`
    )
   ]);

   if (Array.isArray(fatos) && fatos.length > 0){
    const entradas = [];
    for (const row of fatos){
     const cols = Array.isArray(row.coluna_ids) ? row.coluna_ids : [];
     const contas = Array.isArray(row.conta_ids) ? row.conta_ids : [];
     const vals = Array.isArray(row.valores_centavos) ? row.valores_centavos : [];
     const n = Math.min(cols.length, contas.length, vals.length);
     for (let i = 0; i < n; i++){
      const colInfo = dims.colMap.get(Number(cols[i]));
      const ctInfo = dims.contaMap.get(Number(contas[i]));
      if (!colInfo || !ctInfo || colInfo.cat === 'OUTRO') continue;
      entradas.push({
       ano: row.ano,
       norm: ctInfo.norm,
       cat: colInfo.cat,
       prio: colInfo.prio,
       valorReais: Number(vals[i]) / 100
      });
     }
    }
    const res = aplicarTotalizadoresMsc({
     ...agregarLinhasPorAno(entradas, dims.descPorNorm),
     origem: 'SICONFI/STN (2019–2025)'
    });
    cacheMunicipio.set(codigo, res);
    return res;
   }
  } catch (errFato) {
   console.warn('[Recursos Livres] Falha em fato_receita_municipal_anual, tentando vw_receitas_municipais:', errFato?.message);
  }

  const rowsVw = await consultarSupabase(
   'vw_receitas_municipais',
   'cod_ibge,ano,coluna_id,coluna,conta_id,codigo_conta,descricao_conta,valor',
   `cod_ibge=eq.${encodeURIComponent(codigo)}&ano=gte.${ANO_INI}&ano=lte.${ANO_FIM}&order=ano.asc`
  );
  const descPorNorm = new Map();
  const entradas = [];
  for (const r of (rowsVw || [])){
   const norm = normalizarCodigoConta(r.codigo_conta);
   if (norm && r.descricao_conta && !descPorNorm.has(norm)) descPorNorm.set(norm, String(r.descricao_conta).trim());
   const colInfo = classificarColuna({ id: r.coluna_id, nome: r.coluna });
   if (colInfo.cat === 'OUTRO') continue;
   entradas.push({
    ano: r.ano,
    norm,
    cat: colInfo.cat,
    prio: colInfo.prio,
    valorReais: Number(r.valor)
   });
  }
  const res = aplicarTotalizadoresMsc({
   ...agregarLinhasPorAno(entradas, descPorNorm),
   origem: 'SICONFI/STN (2019–2025)'
  });
  cacheMunicipio.set(codigo, res);
  return res;
  })().finally(() => {
   promessaMunicipio.delete(codigo);
  });
  promessaMunicipio.set(codigo, prom);
  return prom;
 }

 function calcularMetricasCagr(serie, extratorValor, anoMin = null, anoMax = null){
  const trecho = (anoMin != null || anoMax != null)
   ? serie.filter(r => (anoMin == null || r.ano >= anoMin) && (anoMax == null || r.ano <= anoMax))
   : serie;
  const pontosPositivos = [];
  for (const r of trecho){
   const v = extratorValor(r);
   if (Number.isFinite(v) && v > 0) pontosPositivos.push({ ano: r.ano, val: v });
  }
  const primeiro = trecho[0];
  const ultimo = trecho.at(-1);
  const vIniPadrao = primeiro ? extratorValor(primeiro) : null;
  const vFimPadrao = ultimo ? extratorValor(ultimo) : null;

  if (pontosPositivos.length < 2){
   return {
    anoIni: primeiro?.ano ?? (anoMin ?? ANO_INI),
    anoFim: ultimo?.ano ?? (anoMax ?? ANO_FIM),
    vIni: vIniPadrao,
    vFim: vFimPadrao,
    varAcum: null,
    cagr: null,
    nAnos: 0,
    periodoParcial: false
   };
  }
  const pIni = pontosPositivos[0];
  const pFim = pontosPositivos.at(-1);
  const nAnos = pFim.ano - pIni.ano;
  const cagr = (nAnos > 0 && pIni.val > 0 && pFim.val > 0) ? (Math.pow(pFim.val / pIni.val, 1 / nAnos) - 1) : null;
  const varAcum = (pIni.val > 0) ? (pFim.val / pIni.val - 1) : null;
  const periodoParcial = (pIni.ano !== primeiro?.ano) || (pFim.ano !== ultimo?.ano);
  return {
   anoIni: pIni.ano,
   anoFim: pFim.ano,
   vIni: pIni.val,
   vFim: pFim.val,
   varAcum,
   cagr,
   nAnos,
   periodoParcial
  };
 }

 // Modelo calibrado de projeção (2026–2050) sobre os 295 municípios de SC:
 // - Tendência amortecida (Damped Trend) com Empirical Bayes Shrinkage + travas [min, max] e convergência com meia-vida H
 // - Base robusta (2025 com fallback 2024; média real 2023–2025 em receitas cíclicas; média 2021–2025 em Contrib. Melhoria)
 // - Regras estatutárias: LC 176/2020 (zera em 2038), FPM com faixas TCU + transição LC 198/2023, IPI-Exp com redutor −50% em 2027 (EC 132/2023)
 const REGRAS_CALIBRADAS_13 = {
  [NORM_IPTU]:    { tipo: 'damped', base: 'ultimo', janela: [2019, 2025], w: 0.65, prior: 0.0494, min: -0.01, max: 0.080, H: 6, popW: 1.0, prodW: 0.50, badge: 'Conv. 19–25 · Pop+Renda', badgeCls: 'is-gain', rotuloCurto: 'Conv. (H=6a)' },
  [NORM_ITBI]:    { tipo: 'damped', base: 'media3', janela: [2022, 2025], fallbackJanela: [2019, 2025], w: 0.45, prior: 0.0616, min: -0.02, max: 0.100, H: 5, popW: 1.0, prodW: 0.65, badge: 'Média 3a · Conv. 22–25', badgeCls: 'is-gain', rotuloCurto: 'Média 3a · H=5a' },
  [NORM_IRRF]:    { tipo: 'irrf',   base: 'ultimo', janela: [2024, 2025], fallbackJanela: [2019, 2025], w: 0.30, prior: 0.0450, min: -0.01, max: 0.085, H: 4, popW: 1.0, prodW: 0.90, badge: 'Conv. → Folha/Renda', badgeCls: 'is-gain', rotuloCurto: 'Conv. → DTP' },
  [NORM_TAXAS]:   { tipo: 'damped', base: 'ultimo', janela: [2019, 2025], w: 0.45, prior: 0.0637, min: -0.01, max: 0.090, H: 5, popW: 1.0, prodW: 0.35, badge: 'Conv. 19–25 · Pop+UFM', badgeCls: 'is-gain', rotuloCurto: 'Conv. (H=5a)' },
  [NORM_CMEL]:    { tipo: 'cmel',   base: 'media5', min: 0.00, max: 0.030, popW: 1.0, prodW: 0.30, badge: 'Média 5a · Episódica', badgeCls: 'is-neutral', rotuloCurto: 'Média 21–25' },
  [NORM_AGRO]:    { tipo: 'agro',   base: 'media3', min: 0.00, max: 0.020, prodW: 0.50, badge: 'Média 3a · Moderada', badgeCls: 'is-neutral', rotuloCurto: 'Média 23–25' },
  [NORM_FPM]:     { tipo: 'fpm',    base: 'ultimo', janela: [2022, 2025], fallbackJanela: [2019, 2025], w: 0.25, prior: 0.0445, min: 0.00, max: 0.060, H: 4, nacW: 0.85, badge: 'FPM TCU + Conv.', badgeCls: 'is-gain', rotuloCurto: 'TCU + 0,85·Nac' },
  [NORM_ITR]:     { tipo: 'damped', base: 'media3', janela: [2019, 2025], w: 0.40, prior: 0.0500, min: 0.00, max: 0.080, H: 4, popW: 0.0, prodW: 0.50, badge: 'Média 3a · Conv. 19–25', badgeCls: 'is-gain', rotuloCurto: 'Média 3a · H=4a' },
  [NORM_LC176]:   { tipo: 'lc176',  base: 'ultimo', badge: 'LC 176 (zera 2038)', badgeCls: 'is-terra', rotuloCurto: 'LC 176 → 2038' },
  [NORM_IPVA]:    { tipo: 'damped', base: 'ultimo', janela: [2019, 2025], fatorHist: 0.60, w: 0.65, prior: 0.0530, min: 0.00, max: 0.080, H: 6, popW: 1.0, prodW: 0.60, badge: '0,6×19–25 · Conv. Frota', badgeCls: 'is-gain', rotuloCurto: '0,6×CAGR · H=6a' },
  [NORM_IPI_EXP]: { tipo: 'ipiexp', base: 'media3', janela: [2019, 2025], w: 0.50, prior: 0.0387, min: -0.02, max: 0.060, H: 5, nacW: 0.60, redutor2027: 0.50, badge: 'EC 132 (−50% 27) + Conv.', badgeCls: 'is-terra', rotuloCurto: '−50% (2027) + Conv.' }
 };

 function clampNum(v, lo, hi){
  return Math.max(lo, Math.min(hi, v));
 }

 function obterBaseInicialReal(norm, histPorAnoReal, tipoBase){
  const ler = a => {
   const r = histPorAnoReal.get(a);
   return r ? Math.max(0, r.detalheBruta?.[norm] || 0) : null;
  };
  if (tipoBase === 'media5'){
   const vals = [2021, 2022, 2023, 2024, 2025].map(ler).filter(v => v != null);
   return vals.length ? vals.reduce((s, v) => s + v, 0) / vals.length : 0;
  }
  if (tipoBase === 'media3'){
   const vals = [2023, 2024, 2025].map(ler).filter(v => v != null);
   return vals.length ? vals.reduce((s, v) => s + v, 0) / vals.length : 0;
  }
  // 'ultimo': 2025 com fallback automático para 2024 (corrige lacunas de DCA 2025)
  const v25 = ler(2025);
  if (v25 != null && v25 > 0) return v25;
  const v24 = ler(2024);
  if (v24 != null && v24 > 0) return v24;
  return v25 ?? 0;
 }

 function obterMacroAnualProj(ano, cenMacro, popMap){
  const gNac = taxaRealNacional(ano, cenMacro) / 100;
  const pCur = popMap?.get(ano);
  const pPrev = popMap?.get(ano - 1);
  const gPopBr = (pCur?.popBrasil > 0 && pPrev?.popBrasil > 0) ? (pCur.popBrasil / pPrev.popBrasil - 1) : 0.004;
  const gPopMunRaw = Number.isFinite(pCur?.taxaItajai) ? pCur.taxaItajai : ((pCur?.popItajai > 0 && pPrev?.popItajai > 0) ? (pCur.popItajai / pPrev.popItajai - 1) : 0.005);
  const gPopMun = clampNum(gPopMunRaw, -0.025, 0.035);
  const gProd = Math.max(0, gNac - gPopBr);
  return { gNac, gPopMun, gPopBr, gProd, popMun: pCur?.popItajai ?? null };
 }

 // Projeta a série real (R$ mi dez/2026) de 2026 até anoMaxProj e devolve os metadados da regra calibrada para cada conta
 function calcularRegraProjecaoRealPorConta(norm, serieRealHist, histPorAnoReal, cenMacro, popMap, cagrDtp, anoMaxProj = 2050){
  if (norm === NORM_ISS){
   return { taxa: null, taxaIni: null, taxaLp: null, baseReal: null, serieRealPorAno: null, periodo: '2026–2032', rotuloCurto: 'Aba Projeção', badge: 'Projeção · ISS (26–32)', badgeCls: 'is-blue', descricao: 'Aba Projeção · ISS (2026–2032, zera em 2033)' };
  }
  if (norm === NORM_ICMS){
   return { taxa: null, taxaIni: null, taxaLp: null, baseReal: null, serieRealPorAno: null, periodo: '2026–2032', rotuloCurto: 'Aba Projeção', badge: 'Projeção · ICMS (26–32)', badgeCls: 'is-blue', descricao: 'Aba Projeção · ICMS (2026–2032, zera em 2033)' };
  }

  const cfg = REGRAS_CALIBRADAS_13[norm];
  const baseReal = obterBaseInicialReal(norm, histPorAnoReal, cfg?.base || 'ultimo');
  const serieRealPorAno = new Map();
  const anosSpan = Math.max(1, anoMaxProj - ANO_FIM);

  // LC 176/2020: valor real constante 2026–2030, redução linear em oitavos 2031–2037, zero em 2038+
  if (cfg.tipo === 'lc176'){
   for (let ano = 2026; ano <= anoMaxProj; ano++){
    let fator = 0;
    if (ano <= 2030) fator = 1;
    else if (ano <= 2037) fator = (2038 - ano) / 8;
    serieRealPorAno.set(ano, baseReal * fator);
   }
   return {
    taxa: baseReal > 0 ? -1 : null,
    taxaIni: 0,
    taxaLp: 0,
    baseReal,
    serieRealPorAno,
    ehExtincao2038: true,
    periodo: '26–30 fixo · 31–37 −1/8/a',
    rotuloCurto: cfg.rotuloCurto,
    badge: cfg.badge,
    badgeCls: cfg.badgeCls,
    descricao: 'Cronograma LC 176/2020: 100% real (2026–2030), queda linear de 1/8 ao ano (2031–2037) e extinção em 2038'
   };
  }

  // Contribuição de Melhoria (episódica: média 2021–2025 sem CAGR exponencial)
  if (cfg.tipo === 'cmel'){
   let val = baseReal;
   let somaTaxas = 0;
   for (let ano = 2026; ano <= anoMaxProj; ano++){
    const m = obterMacroAnualProj(ano, cenMacro, popMap);
    const gt = baseReal < 0.05 ? 0 : clampNum(cfg.popW * m.gPopMun + cfg.prodW * m.gProd, cfg.min, cfg.max);
    val = Math.max(0, val * (1 + gt));
    serieRealPorAno.set(ano, val);
    somaTaxas += gt;
   }
   const cagrEf = (baseReal > 0 && val > 0) ? (Math.pow(val / baseReal, 1 / anosSpan) - 1) : (baseReal > 0 ? somaTaxas / anosSpan : null);
   return {
    taxa: cagrEf,
    taxaIni: cagrEf,
    taxaLp: cagrEf,
    baseReal,
    serieRealPorAno,
    periodo: baseReal < 0.05 ? 'Base < R$ 50 mil (0% real)' : 'Média 21–25 · Pop+0,3·Renda',
    rotuloCurto: cfg.rotuloCurto,
    badge: cfg.badge,
    badgeCls: cfg.badgeCls,
    descricao: baseReal < 0.05
     ? 'Receita episódica (média real 2021–2025 abaixo de R$ 50 mil): mantida constante em termos reais'
     : ('Receita episódica: base na média real 2021–2025, crescendo a Pop + 0,30·Renda (' + (cagrEf != null ? (cagrEf >= 0 ? '+' : '−') + pct(Math.abs(cagrEf), 2) : '—') + ' a.a.)')
   };
  }

  // Receita Agropecuária (média 2023–2025 moderada, sem +5% fixo)
  if (cfg.tipo === 'agro'){
   let val = baseReal;
   for (let ano = 2026; ano <= anoMaxProj; ano++){
    const m = obterMacroAnualProj(ano, cenMacro, popMap);
    const gt = baseReal <= 0 ? 0 : clampNum(cfg.prodW * m.gProd, cfg.min, cfg.max);
    val = Math.max(0, val * (1 + gt));
    serieRealPorAno.set(ano, val);
   }
   const cagrEf = (baseReal > 0 && val > 0) ? (Math.pow(val / baseReal, 1 / anosSpan) - 1) : null;
   return {
    taxa: cagrEf,
    taxaIni: cagrEf,
    taxaLp: cagrEf,
    baseReal,
    serieRealPorAno,
    periodo: baseReal > 0 ? 'Média 23–25 · 0,5·Renda' : 'Sem receita 2023–2025',
    rotuloCurto: cfg.rotuloCurto,
    badge: cfg.badge,
    badgeCls: cfg.badgeCls,
    descricao: baseReal > 0
     ? ('Base na média real 2023–2025, crescendo a 0,50·Renda per capita (teto +2% a.a. · ' + (cagrEf != null ? '+' + pct(cagrEf, 2) : '—') + ' a.a.)')
     : 'Sem arrecadação registrada em 2023–2025 (projetada em R$ 0)'
   };
  }

  // Cálculo da taxa histórica suavizada (Empirical Bayes Shrinkage + Winsorization)
  let metHist = calcularMetricasCagr(serieRealHist, r => r.detalheBruta?.[norm] || 0, cfg.janela[0], cfg.janela[1]);
  if (!Number.isFinite(metHist.cagr) && cfg.fallbackJanela){
   metHist = calcularMetricasCagr(serieRealHist, r => r.detalheBruta?.[norm] || 0, cfg.fallbackJanela[0], cfg.fallbackJanela[1]);
  }
  const gObsBruto = Number.isFinite(metHist.cagr) ? (metHist.cagr * (cfg.fatorHist ?? 1)) : cfg.prior;
  const gIni = clampNum(cfg.w * gObsBruto + (1 - cfg.w) * cfg.prior, cfg.min, cfg.max);

  // Preparação do fator de faixas populacionais do TCU para FPM (LC 62/1989 + transição suave LC 198/2023)
  const ehCapital = CAPITAIS_IBGE.has(Number(municipio?.codigo));
  const pop2025 = popMap?.get(2025)?.popItajai ?? popMap?.get(2026)?.popItajai ?? Number(municipio?.pop?.[1] || municipio?.pop2026 || 0);
  const coef2025 = (!ehCapital && cfg.tipo === 'fpm') ? coefFpmInterior(pop2025) : null;
  let coefEfetivoFpm = coef2025;
  let coefFinalFpm = coef2025;

  let val = baseReal;
  let gLpRef = 0;

  for (let ano = 2026; ano <= anoMaxProj; ano++){
   const dt = ano - ANO_FIM;
   const m = obterMacroAnualProj(ano, cenMacro, popMap);
   let gEstrut;
   if (cfg.tipo === 'irrf'){
    const tetoDemoRenda = Math.max(0, cfg.popW * m.gPopMun + cfg.prodW * m.gProd);
    gEstrut = Number.isFinite(cagrDtp) ? Math.max(0, Math.min(cagrDtp, tetoDemoRenda)) : tetoDemoRenda;
   } else if (cfg.tipo === 'fpm' || cfg.tipo === 'ipiexp'){
    gEstrut = Math.max(0, cfg.nacW * m.gNac);
   } else {
    gEstrut = Math.max(-0.01, (cfg.popW || 0) * m.gPopMun + (cfg.prodW || 0) * m.gProd);
   }
   if (ano === anoMaxProj) gLpRef = gEstrut;

   const pesoHist = Math.pow(0.5, dt / cfg.H);
   const gt = gEstrut + (gIni - gEstrut) * pesoHist;
   val = Math.max(0, val * (1 + gt));

   // Degrau estrutural da EC 132/2023 (ADCT, art. 126, III) em 2027 para IPI-Exportação (−50% pelo zeramento fora da ZFM)
   if (cfg.tipo === 'ipiexp' && ano === 2027){
    val = val * cfg.redutor2027;
   }

   // Aplica razão de faixa populacional do TCU no FPM Interior (com amortecimento LC 198/2023 em quedas)
   let valFinal = val;
   if (cfg.tipo === 'fpm' && coef2025 > 0 && m.popMun > 0){
    const coefAlvo = coefFpmInterior(m.popMun);
    if (coefAlvo != null){
     if (coefAlvo >= coefEfetivoFpm) coefEfetivoFpm = coefAlvo;
     else coefEfetivoFpm = coefEfetivoFpm - 0.10 * (coefEfetivoFpm - coefAlvo);
     valFinal = val * (coefEfetivoFpm / coef2025);
     if (ano === anoMaxProj) coefFinalFpm = coefAlvo;
    }
   }
   serieRealPorAno.set(ano, valFinal);
  }

  const vFim = serieRealPorAno.get(anoMaxProj) ?? 0;
  const cagrEfetiva = (baseReal > 0 && vFim > 0) ? (Math.pow(vFim / baseReal, 1 / anosSpan) - 1) : null;
  const fmtTx = x => (x >= 0 ? '+' : '−') + pct(Math.abs(x), 1);

  let periodoTxt = fmtTx(gIni) + ' → ' + fmtTx(gLpRef) + ' (H=' + cfg.H + 'a)';
  let descTxt = 'Tendência amortecida (H=' + cfg.H + ' anos): parte de ' + fmtTx(gIni) + ' a.a. (shrinkage + trava) e converge para ' + fmtTx(gLpRef) + ' a.a. até ' + anoMaxProj;

  if (cfg.tipo === 'fpm'){
   const mudouFaixa = coef2025 != null && coefFinalFpm != null && Math.abs(coefFinalFpm - coef2025) > 1e-6;
   const faixaTxt = ehCapital
    ? 'Capital (FPM 10%)'
    : (mudouFaixa ? ('Faixa TCU ' + nf(coef2025, 1) + '→' + nf(coefFinalFpm, 1)) : ('Faixa TCU ' + (coef2025 != null ? nf(coef2025, 1) : '—')));
   periodoTxt = faixaTxt + ' · ' + fmtTx(gIni) + '→' + fmtTx(gLpRef);
   descTxt = 'FPM institucional (' + faixaTxt + ', LC 62/89 e transição LC 198/23): converge de ' + fmtTx(gIni) + ' para 0,85·Rec.Nac (' + fmtTx(gLpRef) + ' a.a.)';
  } else if (cfg.tipo === 'ipiexp'){
   periodoTxt = '−50% em 2027 · ' + fmtTx(gIni) + '→' + fmtTx(gLpRef);
   descTxt = 'EC 132/2023 (ADCT art. 126, III): base média 2023–2025, redutor de −50% em 2027 (zeramento IPI fora da ZFM) e saldo convergindo para 0,60·Rec.Nac (' + fmtTx(gLpRef) + ' a.a.)';
  } else if (cfg.tipo === 'irrf'){
   const usaFolha = Number.isFinite(cagrDtp);
   periodoTxt = fmtTx(gIni) + ' → ' + fmtTx(gLpRef) + (usaFolha ? ' (Folha)' : ' (Renda)');
   descTxt = 'IRRF: shrinkage forte sobre 2025/2024 (' + fmtTx(gIni) + ', neutralizando degrau IN 2.145/23) convergindo em H=4a para ' + (usaFolha ? 'mín(DTP, Pop+0,9·Renda)' : 'Pop+0,9·Renda') + ' (' + fmtTx(gLpRef) + ' a.a.)';
  }

  return {
   taxa: cagrEfetiva,
   taxaIni: gIni,
   taxaLp: gLpRef,
   baseReal,
   serieRealPorAno,
   periodo: periodoTxt,
   rotuloCurto: cfg.rotuloCurto,
   badge: cfg.badge,
   badgeCls: cfg.badgeCls,
   descricao: descTxt
  };
 }

 // Constrói a série combinada (2019–2025 realizados + 2026..horizFim projetados) das 13 receitas + 4 receitas da Reforma (2027+)
 function construirSerieEvolucaoProjetada(serieNominal, modoValor, horizFim, ignorarOverrides = false){
  const cenInflProj = obterCenarioInflacaoProjetada();
  const cenRealProj = { ...cenInflProj, modo: 'real' };
  const annualMap = new Map((model?.annual || []).map(r => [r.y, r]));
  const cenarioModel = model?.cenario || { modo: 'real' };
  const popMap = (typeof populacaoDoMunicipio === 'function' && cenarioModel.categoria === 'base')
   ? populacaoDoMunicipio(municipio, modoPopulacaoAtivo())
   : populacaoAnual;

  // Converte um campo da janela de Valores Anuais da aba Projeção para a unidade escolhida (real dez/2026 ou nominal com inflação do cenário projetado)
  const lerProjecao = (ano, campo) => {
   const row = annualMap.get(ano);
   const raw = row?.[campo];
   if (!Number.isFinite(raw)) return 0;
   const fatorParaReal = fatorMonetario(ano, { ...cenarioModel, modo: 'real' }) / fatorMonetario(ano, cenarioModel);
   const vReal = raw * fatorParaReal;
   if (modoValor === 'real') return vReal;
   return ano >= anoPrecos ? vReal * inflacaoAcumulada(anoPrecos, ano, cenInflProj) : vReal / inflacaoAcumulada(ano, anoPrecos, cenInflProj);
  };

  // Série histórica em reais de dez/2026 (base de cálculo das regras calibradas de projeção)
  const serieRealHist = serieNominal.map(r => {
   const f = fatorMonetario(r.ano, cenRealProj);
   const det = {};
   for (const c of CONTAS_BRUTAS) det[c.norm] = (r.detalheBruta?.[c.norm] || 0) * f;
   return { ano: r.ano, detalheBruta: det };
  });
  const histPorAnoNom = new Map(serieNominal.map(r => [r.ano, r]));
  const histPorAnoReal = new Map(serieRealHist.map(r => [r.ano, r]));

  const ultimoAno = Math.max(ANO_FIM, Math.min(anoFinal, Number(horizFim) || 2040));
  const anoMaxCalculo = Math.max(2050, ultimoAno);

  // Calcula regra calibrada e trajetória real 2026..2050 para cada uma das 13 contas brutas
  const infoProjReal = new Map();
  for (const c of CONTAS_BRUTAS){
   const info = calcularRegraProjecaoRealPorConta(c.norm, serieRealHist, histPorAnoReal, cenInflProj, popMap, ultimoCagrDtp, anoMaxCalculo);
   // Calcula taxa real efetiva padrão no horizonte 2025–2040 (referência exibida nas caixas do simulador)
   const baseR = Number.isFinite(info?.baseReal) ? info.baseReal : 0;
   const v40 = info?.serieRealPorAno?.get(ANO_EMP_FIM);
   const span15 = ANO_EMP_FIM - ANO_FIM;
   const taxaPadrao40 = (baseR > 0 && Number.isFinite(v40) && v40 > 0)
    ? (Math.pow(v40 / baseR, 1 / span15) - 1)
    : (Number.isFinite(info?.taxa) ? info.taxa : 0);
   info.taxaPadrao2040 = Number.isFinite(taxaPadrao40) ? taxaPadrao40 : 0;

   // Aplica simulação manual de crescimento real anual apenas no Cenário Projetado,
   // como deslocamento multiplicativo proporcional sobre a trajetória calibrada
   // (preserva tendência amortecida, corte de −50% do IPI-Exp em 2027 e faixas TCU do FPM,
   // garantindo monotonicidade em todos os anos e CAGR 2025–2040 exata igual a gSim)
   if (!ignorarOverrides && ehCenarioProjetado() && simOverrides.has(c.norm) && baseR > 0){
    const gSim = simOverrides.get(c.norm);
    const gPad = Number.isFinite(info.taxaPadrao2040) ? info.taxaPadrao2040 : 0;
    const baseSeriePadrao = info.serieRealPorAno;
    const fatorAnual = (1 + gPad > 0.01) ? ((1 + gSim) / (1 + gPad)) : null;
    const serieSim = new Map();
    for (let a = 2026; a <= anoMaxCalculo; a++){
     const vPad = baseSeriePadrao?.get(a);
     if (fatorAnual != null && Number.isFinite(vPad)){
      serieSim.set(a, Math.max(0, vPad * Math.pow(fatorAnual, a - ANO_FIM)));
     } else {
      serieSim.set(a, Math.max(0, baseR * Math.pow(1 + gSim, a - ANO_FIM)));
     }
    }
    const fmtS = (gSim >= 0 ? '+' : '−') + pct(Math.abs(gSim), 1);
    info.serieRealPorAno = serieSim;
    info.taxa = gSim;
    info.simulado = true;
    info.periodo = 'Simulação (' + fmtS + ' a.a.)';
    info.rotuloCurto = 'Simulado ' + fmtS;
    info.badge = 'Simulado (' + fmtS + ')';
    info.badgeCls = 'is-terra';
    info.descricao = 'Crescimento real anual simulado manualmente em ' + fmtS + ' a.a. (ajuste proporcional sobre a curva calibrada)';
   }
   infoProjReal.set(c.norm, info);
  }

  const out = [];

  for (let ano = ANO_INI; ano <= ultimoAno; ano++){
   const ehProj = ano > ANO_FIM;
   const valores = {};
   let totalAno = 0;

   if (!ehProj){
    const rNom = histPorAnoNom.get(ano);
    if (!rNom) continue;
    const f = modoValor === 'real' ? fatorMonetario(ano, cenRealProj) : 1;
    for (const c of CONTAS_BRUTAS){
     const v = Math.max(0, (rNom.detalheBruta?.[c.norm] || 0) * f);
     valores[c.norm] = v;
     totalAno += v;
    }
    for (const c of CONTAS_IBS) valores[c.norm] = null;
   } else {
    const infl26 = modoValor === 'real' ? 1 : inflacaoAcumulada(anoPrecos, ano, cenInflProj);
    for (const c of CONTAS_BRUTAS){
     let v = 0;
     if (c.norm === NORM_ISS){
      v = ano <= 2032 ? Math.max(0, lerProjecao(ano, 'iss')) : 0;
     } else if (c.norm === NORM_ICMS){
      v = ano <= 2032 ? Math.max(0, lerProjecao(ano, 'icms')) : 0;
     } else {
      const info = infoProjReal.get(c.norm);
      const vReal = info?.serieRealPorAno?.get(ano) ?? 0;
      v = Number.isFinite(vReal) ? Math.max(0, vReal) * infl26 : 0;
     }
     valores[c.norm] = v;
     totalAno += v;
    }
    for (const c of CONTAS_IBS){
     if (ano < 2027){
      valores[c.norm] = null;
     } else {
      const v = Math.max(0, lerProjecao(ano, c.projCampo));
      valores[c.norm] = v;
      totalAno += v;
     }
    }
   }

   out.push({ ano, projetado: ehProj, valores, totalAno });
  }

  return { serieEvo: out, infoProjReal, cenInflProj };
 }

 function pathTopoArredondado(x, yTop, yBase, w, rMax){
  const h = Math.max(0, yBase - yTop);
  const r = Math.min(rMax, w / 2, h);
  if (h <= 0) return '';
  return 'M ' + x.toFixed(1) + ' ' + yBase.toFixed(1) +
   ' L ' + x.toFixed(1) + ' ' + (yTop + r).toFixed(1) +
   ' Q ' + x.toFixed(1) + ' ' + yTop.toFixed(1) + ' ' + (x + r).toFixed(1) + ' ' + yTop.toFixed(1) +
   ' L ' + (x + w - r).toFixed(1) + ' ' + yTop.toFixed(1) +
   ' Q ' + (x + w).toFixed(1) + ' ' + yTop.toFixed(1) + ' ' + (x + w).toFixed(1) + ' ' + (yTop + r).toFixed(1) +
   ' L ' + (x + w).toFixed(1) + ' ' + yBase.toFixed(1) + ' Z';
 }

 // Calcula a alíquota efetiva histórica (média 2023–2025, com fallback 2019–2025) de Outras Deduções por conta própria
 function calcularAliquotasOutrasDeducoes(serieHist){
  const aliqMap = new Map();
  const recentes = (serieHist || []).filter(r => r.ano >= 2023 && r.ano <= ANO_FIM);
  for (const ct of CONTAS_OUTRAS_DED){
   const somar = lista => lista.reduce((acc, r) => {
    acc.bruta += Math.max(0, r.detalheBruta?.[ct.norm] || 0);
    acc.ded += Math.max(0, r.detalheOutraDed?.[ct.norm] || 0);
    return acc;
   }, { bruta: 0, ded: 0 });
   let res = somar(recentes);
   if (!(res.bruta > 0)) res = somar(serieHist || []);
   const taxa = res.bruta > 0 ? clampNum(res.ded / res.bruta, 0, 0.35) : 0;
   aliqMap.set(ct.norm, taxa);
  }
  return aliqMap;
 }

 // Constrói a série anual do 1º gráfico (2019–2025 realizados SICONFI + 2026–2040 projetados com Outras Deduções e FUNDEB)
 function construirSerieEmpilhada2019_2050(serieHist, serieNominal, modoValor, ignorarOverrides = false){
  const ANO_PROJ_FIM = ANO_EMP_FIM;
  // CF/88 art. 212-A, II c/c art. 159, I, "b" (22,5% no FUNDEB; adicionais de 1% jul/set/dez das alíneas d/e/f isentos -> 22,5 / 25,5)
  const FATOR_FPM_FUNDEB = 22.5 / 25.5;
  const aliq = typeof aliquotaFundeb === 'number' ? aliquotaFundeb : 0.20;
  const cotaHist = Number.isFinite(model?.cotaHist) ? model.cotaHist : 0;
  const aliqOutrasDed = calcularAliquotasOutrasDeducoes(serieHist);

  const { serieEvo, infoProjReal } = construirSerieEvolucaoProjetada(serieNominal, modoValor, ANO_PROJ_FIM, ignorarOverrides);
  ultimaInfoProjReal = infoProjReal;
  if (ignorarOverrides){
   simTaxasPadrao = new Map();
   for (const norm of SIM_CONTAS_TODAS){
    const inf = infoProjReal.get(norm);
    simTaxasPadrao.set(norm, {
     taxaPadrao: Number.isFinite(inf?.taxaPadrao2040) ? inf.taxaPadrao2040 : 0,
     baseReal: Number.isFinite(inf?.baseReal) ? inf.baseReal : 0
    });
   }
  }
  const r25Hist = serieHist.find(r => r.ano === ANO_FIM);
  const fatorAncoraLivre = (r25Hist?.origemMsc && r25Hist.pilha1LivreDca > 0.01)
   ? (r25Hist.pilha1Livre / r25Hist.pilha1LivreDca) : 1;
  const fatorAncoraFundeb = (r25Hist?.origemMsc && r25Hist.pilha2FundebDca > 0.01)
   ? (r25Hist.pilha2Fundeb / r25Hist.pilha2FundebDca) : 1;

  const out = serieHist.map(r => {
   const df = r.detalheFundeb || {};
   const fFpm = Math.max(0, df['17115100'] || 0);
   const fItr = Math.max(0, df['17115200'] || 0);
   const fIcms = Math.max(0, df['17215000'] || 0);
   const fIpva = Math.max(0, df['17215100'] || 0);
   const fIpiExp = Math.max(0, df['17215200'] || 0);
   return {
    ano: r.ano,
    projetado: false,
    pilha1Livre: r.pilha1Livre,
    pilha2Fundeb: r.pilha2Fundeb,
    receitaBruta: r.receitaBruta,
    outrasDeducoes: r.outrasDeducoes,
    areaDetalhe: r.areaDetalhe || null,
    gndDetalhe: r.gndDetalhe || null,
    fundebDetalhe: {
     fpm: fFpm,
     itr: fItr,
     icms: fIcms,
     ipva: fIpva,
     ipiExp: fIpiExp,
     ibsEst: 0,
     transicao: 0,
     seguro: 0,
     tradicionais: fFpm + fItr + fIpva + fIpiExp,
     transicaoSeguro: 0
    }
   };
  });

  for (const rEvo of serieEvo){
   if (rEvo.ano <= ANO_FIM || rEvo.ano > ANO_PROJ_FIM) continue;
   const v = rEvo.valores || {};
   const vFpm = v['17115100'] || 0;
   const vItr = v['17115200'] || 0;
   const vIcms = rEvo.ano <= 2032 ? (v['17215000'] || 0) : 0;
   const vIpva = v['17215100'] || 0;
   const vIpiExp = v['17215200'] || 0;
   const vIbsEst = rEvo.ano >= 2027 ? (v['ibs_est'] || 0) : 0;
   const vIbsHist = rEvo.ano >= 2029 ? (v['ibs_hist'] || 0) : 0;
   const vIbsPay = rEvo.ano >= 2029 ? (v['ibs_pay'] || 0) : 0;

   // Regras legais do FUNDEB (2026–2040 · CF art. 212-A, II, Lei 14.113/2020, EC 132/2023 e LC 227/2026 arts. 125–128):
   // - 20% sobre FPM regular (22,5/25,5 do total), ITR, IPVA, IPI-Exportação, Cota ICMS (até 2032) e Cota-Parte IBS Estadual (2027+)
   // - 20% sobre a fração vinculada ao ICMS histórico (cotaHist) do Fundo de Transição e do Seguro Receita (2029+)
   // - 0% sobre tributos próprios (IPTU, ITBI, IRRF, ISS, Taxas, Contrib. Melhoria, Rec. Agropecuária), LC 176 e IBS Municipal
   const fFpm = aliq * FATOR_FPM_FUNDEB * vFpm;
   const fItr = aliq * vItr;
   const fIpva = aliq * vIpva;
   const fIpiExp = aliq * vIpiExp;
   const taxaCgibsAno = rEvo.ano >= 2027 && typeof percentualCusteio === 'function'
    ? (model?.annual?.find(x => x.y === rEvo.ano)?.taxaCGIBS ?? percentualCusteio(rEvo.ano))
    : 0;
   const fatorAposCgibs = Math.max(0, 1 - taxaCgibsAno / 100);
   const fIcms = aliq * vIcms;
   const fIbsEst = aliq * vIbsEst * fatorAposCgibs;
   const fTransicao = aliq * vIbsHist * cotaHist * fatorAposCgibs;
   const fSeguro = aliq * vIbsPay * cotaHist * fatorAposCgibs;

   // Projeção de Outras Deduções (5 contas próprias: IPTU, ITBI, IRRF, ISS e Taxas) pela alíquota efetiva histórica 2023–2025
   let outrasDeducoesProj = 0;
   for (const ct of CONTAS_OUTRAS_DED){
    const vConta = Math.max(0, v[ct.norm] || 0);
    const txDed = aliqOutrasDed.get(ct.norm) || 0;
    outrasDeducoesProj += vConta * txDed;
   }

   const fundebTotal = fFpm + fItr + fIpva + fIpiExp + fIcms + fIbsEst + fTransicao + fSeguro;
   const receitaBruta = rEvo.totalAno || 0;
   const recursosLivres = Math.max(0, receitaBruta - fundebTotal - outrasDeducoesProj);

   out.push({
    ano: rEvo.ano,
    projetado: true,
    pilha1Livre: recursosLivres * fatorAncoraLivre,
    pilha2Fundeb: fundebTotal * fatorAncoraFundeb,
    receitaBruta,
    outrasDeducoes: outrasDeducoesProj,
    fundebDetalhe: {
     fpm: fFpm,
     itr: fItr,
     icms: fIcms,
     ipva: fIpva,
     ipiExp: fIpiExp,
     ibsEst: fIbsEst,
     transicao: fTransicao,
     seguro: fSeguro,
     tradicionais: fFpm + fItr + fIpva + fIpiExp,
     transicaoSeguro: fTransicao + fSeguro
    }
   });
  }
  return out;
 }

 // Visualização em linhas da taxa de crescimento anual (%) de Recursos Livres, Deduções FUNDEB e Pessoal e Encargos (2020–2050)
 function renderizarLinhasTaxaCrescimento(containerId, serie, modoValor, folhaInfo = null){
  const host = el(containerId);
  if (!host) return;
  if (!serie || serie.length < 2){
   host.innerHTML = '<p role="status">Sem dados anuais suficientes para calcular a taxa de crescimento (2020–2040).</p>';
   return;
  }

  const pontos = [];
  for (let i = 1; i < serie.length; i++){
   const prev = serie[i - 1], cur = serie[i];
   if (cur.ano - prev.ano !== 1) continue;
   const calcTaxa = (v0, v1) => (Number.isFinite(v0) && v0 > 0 && Number.isFinite(v1) && v1 >= 0) ? ((v1 / v0 - 1) * 100) : null;
   const f0 = folhaInfo?.temDados ? folhaInfo.porAno.get(prev.ano) : null;
   const f1 = folhaInfo?.temDados ? folhaInfo.porAno.get(cur.ano) : null;
   pontos.push({
    ano: cur.ano,
    projetado: cur.projetado,
    livreVal: cur.pilha1Livre,
    fundebVal: cur.pilha2Fundeb,
    folhaVal: Number.isFinite(f1) ? f1 : null,
    livreTx: calcTaxa(prev.pilha1Livre, cur.pilha1Livre),
    fundebTx: calcTaxa(prev.pilha2Fundeb, cur.pilha2Fundeb),
    folhaTx: calcTaxa(f0, f1)
   });
  }

  if (!pontos.length){
   host.innerHTML = '<p role="status">Sem anos consecutivos suficientes para calcular a taxa de crescimento.</p>';
   return;
  }

  const seriesDef = [
   { key: 'livreTx',  valKey: 'livreVal',  nome: 'Recursos Livres (Líquido)', cor: COR_LIQUIDO, w: 2.6 },
   { key: 'fundebTx', valKey: 'fundebVal', nome: 'FUNDEB (RREO / Deduções)',  cor: COR_FUNDEB,  w: 2.4 }
  ];

  const todosNum = seriesDef.flatMap(s => pontos.map(p => p[s.key]).filter(Number.isFinite));
  if (!todosNum.length){
   host.innerHTML = '<p role="status">Sem valores positivos para calcular taxas de crescimento.</p>';
   return;
  }

  const W = 900, H = 312, padL = 66, padR = 22, padT = 44, padB = 34;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const nAnos = pontos.length;
  const minRaw = Math.min(0, ...todosNum);
  const maxRaw = Math.max(0, ...todosNum);
  const amp = Math.max(2, maxRaw - minRaw);
  const bruto = amp / 4;
  const ordem = Math.pow(10, Math.floor(Math.log10(bruto || 1)));
  const passo = ([1, 2, 2.5, 5, 10].find(m => m * ordem >= bruto) ?? 10) * ordem;
  const minY = Math.floor(minRaw / passo) * passo;
  const maxY = Math.max(minY + passo, Math.ceil(maxRaw / passo) * passo);
  const xPos = j => nAnos > 1 ? padL + (j / (nAnos - 1)) * plotW : padL + plotW / 2;
  const yPos = v => padT + plotH - ((v - minY) / (maxY - minY)) * plotH;

  const idx2025 = pontos.findIndex(p => p.ano === ANO_FIM);
  const temProj = idx2025 >= 0 && idx2025 < nAnos - 1;
  const anosRotuloX = new Set([2020, 2022, 2025, 2027, 2029, 2031, 2033, 2035, 2037, 2040]);
  const anosPontos = new Set([2020, 2025, 2029, 2033, 2037, 2040]);
  const tipoTaxaLbl = modoValor === 'real' ? 'real anual (dez/2026)' : 'nominal anual';
  const unidVal = modoValor === 'real' ? 'R$ mi (dez/2026)' : 'R$ mi nominais';

  if (el('fpRlEmpSub')){
   el('fpRlEmpSub').textContent = 'Taxa de crescimento ' + tipoTaxaLbl + ' (%) de Recursos Livres (líquido), Deduções FUNDEB e Pessoal e Encargos · 2020–2025 realizados e 2026–2040 projetados.';
  }

  let out = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Taxa de crescimento anual de Recursos Livres, Deduções FUNDEB e Pessoal e Encargos (2020 a 2040)">' +
   '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="transparent"/>';

  if (temProj){
   const xDiv = (xPos(idx2025) + xPos(idx2025 + 1)) / 2;
   out += '<rect x="' + xDiv.toFixed(1) + '" y="' + padT + '" width="' + (W - padR - xDiv).toFixed(1) + '" height="' + plotH + '" fill="#F9F4EB"/>';
   out += '<line x1="' + xDiv.toFixed(1) + '" x2="' + xDiv.toFixed(1) + '" y1="' + padT + '" y2="' + (padT + plotH) + '" stroke="#E3D5BE" stroke-dasharray="4 3"/>';
   out += '<text x="' + (padL + 6) + '" y="' + (padT + 13) + '" font-size="10" font-weight="700" fill="#5E4B3C">Realizado</text>';
   out += '<text x="' + (xDiv + 6).toFixed(1) + '" y="' + (padT + 13) + '" font-size="10" font-weight="700" fill="#008A5B">Projeção (2026–2040)</text>';
  }

  // Marcos regulatórios discretos (2027 IBS e 2033 Fim ISS/ICMS) com respiro superior
  for (const [mAno, mLbl] of [[2027, '2027 · IBS'], [2033, '2033 · Fim ISS/ICMS']]){
   const jm = pontos.findIndex(p => p.ano === mAno);
   if (jm > 0 && jm < nAnos){
    const xm = xPos(jm);
    out += '<line x1="' + xm.toFixed(1) + '" x2="' + xm.toFixed(1) + '" y1="22" y2="' + (padT + plotH) + '" stroke="#E3D5BE" stroke-dasharray="2 3"/>';
    out += '<text x="' + xm.toFixed(1) + '" y="14" text-anchor="middle" font-size="9.5" font-weight="700" fill="#5E4B3C">' + mLbl + '</text>';
   }
  }

  const decY = passo < 1 ? 1 : 0;
  for (let v = minY; v <= maxY + passo * 0.001; v += passo){
   const yy = yPos(v);
   const isZero = Math.abs(v) < 1e-6;
   out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="' + (isZero ? '#5E4B3C' : '#E3D5BE') + '" stroke-width="' + (isZero ? '1.3' : '1') + '"' + (isZero ? ' stroke-dasharray="4 3"' : '') + '/>';
   const lblY = isZero ? '0%' : ((v > 0 ? '+' : '−') + nf(Math.abs(v), decY) + '%');
   out += '<text x="' + (padL - 9) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end" font-size="12" font-weight="' + (isZero ? '700' : '500') + '" fill="' + (isZero ? '#2B1D12' : '#5E4B3C') + '">' + lblY + '</text>';
  }

  pontos.forEach((p, j) => {
   if (anosRotuloX.has(p.ano) || j === 0 || j === nAnos - 1){
    const isDest = p.ano === 2025 || j === nAnos - 1;
    out += '<text x="' + xPos(j).toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="12" font-weight="' + (isDest ? '700' : '600') + '" fill="' + (p.projetado ? '#00603F' : '#5E4B3C') + '">' + p.ano + '</text>';
   }
  });

  out += '<line data-rl-tx-cursor y1="' + padT + '" y2="' + (padT + plotH) + '" stroke="#5E4B3C" stroke-width="1.2" stroke-dasharray="3 3" visibility="hidden"/>';

  // Desenha as 3 linhas (sólida no realizado até 2025 e tracejada na projeção de 2025 a 2050)
  for (const s of seriesDef){
   for (const ehTrechoProj of [false, true]){
    let d = '', ligado = false;
    pontos.forEach((p, j) => {
     const entra = ehTrechoProj ? (p.ano >= ANO_FIM) : (p.ano <= ANO_FIM);
     const v = p[s.key];
     if (!entra || !Number.isFinite(v)){ ligado = false; return; }
     d += (ligado ? 'L' : 'M') + xPos(j).toFixed(1) + ' ' + yPos(v).toFixed(1) + ' ';
     ligado = true;
    });
    if (d){
     const dash = ehTrechoProj ? ' stroke-dasharray="6 4"' : '';
     out += '<path data-rl-tx-line="' + s.key + '" d="' + d + '" fill="none" stroke="' + s.cor + '" stroke-width="' + s.w + '" stroke-linejoin="round" stroke-linecap="round"' + dash + '/>';
    }
   }
   pontos.forEach((p, j) => {
    const v = p[s.key];
    if (!Number.isFinite(v)) return;
    if (anosPontos.has(p.ano) || j === 0 || j === nAnos - 1){
     out += '<circle cx="' + xPos(j).toFixed(1) + '" cy="' + yPos(v).toFixed(1) + '" r="3.2" fill="#FFFFFF" stroke="' + s.cor + '" stroke-width="2"/>';
    }
   });
  }

  seriesDef.forEach((s, idxS) => {
   out += '<circle data-rl-tx-dot="' + idxS + '" r="5.0" fill="' + s.cor + '" stroke="#FFFFFF" stroke-width="2" visibility="hidden"/>';
  });

  out += '<rect data-rl-hit x="' + padL + '" y="' + padT + '" width="' + plotW + '" height="' + plotH + '" fill="transparent" style="cursor:crosshair"/>';
  out += '</svg><div class="fp-tooltip" role="tooltip" hidden></div>';
  host.innerHTML = out;

  if (el('fpRlEmpNota')){
   const cagrFolhaTxt = Number.isFinite(folhaInfo?.cagrReal)
    ? ((folhaInfo.cagrReal >= 0 ? '+' : '−') + pct(Math.abs(folhaInfo.cagrReal), 2) + ' a.a.')
    : '—';
   const anoBaseFolha = folhaInfo?.anoBaseDtp ?? 2015;
   const folhaNota = folhaInfo?.temDados
    ? (' Pessoal e Encargos (mesma fórmula de RCL x Pessoal · ' + folhaInfo.estagio + '): realizado ' + folhaInfo.anoIni + '–' + folhaInfo.anoFim + ', 2026 via ' + folhaInfo.metodo26 + ' e 2027–2040 pela taxa real composta ' + anoBaseFolha + '–2026 de ' + cagrFolhaTxt + '.')
    : ' Pessoal e Encargos (fórmula RCL x Pessoal): sem dados de Despesa Total com Pessoal disponíveis para este município.';
   el('fpRlEmpNota').textContent = 'Taxa de crescimento ' + tipoTaxaLbl + ': variação percentual anual ((Valor do ano ÷ Valor do ano anterior) − 1) para Recursos Livres (líquido), Deduções FUNDEB e Pessoal e Encargos. Linha sólida: realizado (2020–2025); linha tracejada: projeção (2026–2040).' + folhaNota;
  }

  const svg = host.querySelector('svg');
  const tip = host.querySelector('.fp-tooltip');
  const cursor = svg?.querySelector('[data-rl-tx-cursor]');
  if (!svg || !tip) return;

  const clientParaX = ev => {
   try {
    const ctm = svg.getScreenCTM && svg.getScreenCTM();
    if (ctm && typeof DOMPoint !== 'undefined') return new DOMPoint(ev.clientX, ev.clientY).matrixTransform(ctm.inverse()).x;
   } catch (_) {}
   const rect = svg.getBoundingClientRect();
   const scale = Math.min(rect.width / W, rect.height / H);
   return scale > 0 ? (ev.clientX - rect.left - (rect.width - W * scale) / 2) / scale : -1;
  };

  const fmtTx = v => !Number.isFinite(v) ? '—' : ((v > 0.005 ? '+' : v < -0.005 ? '−' : '') + nf(Math.abs(v), 2) + '%');

  svg.onpointermove = ev => {
   const xSvg = clientParaX(ev);
   if (xSvg < padL - 12 || xSvg > W - padR + 12){
    tip.hidden = true;
    cursor?.setAttribute('visibility', 'hidden');
    seriesDef.forEach((_, idxS) => svg.querySelector('[data-rl-tx-dot="' + idxS + '"]')?.setAttribute('visibility', 'hidden'));
    return;
   }
   const frac = Math.max(0, Math.min(1, (xSvg - padL) / plotW));
   const j = nAnos > 1 ? Math.round(frac * (nAnos - 1)) : 0;
   const p = pontos[j];
   const cx = xPos(j);
   cursor?.setAttribute('x1', cx.toFixed(1));
   cursor?.setAttribute('x2', cx.toFixed(1));
   cursor?.setAttribute('visibility', 'visible');

   seriesDef.forEach((s, idxS) => {
    const dot = svg.querySelector('[data-rl-tx-dot="' + idxS + '"]');
    const v = p[s.key];
    if (dot && Number.isFinite(v)){
     dot.setAttribute('cx', cx.toFixed(1));
     dot.setAttribute('cy', yPos(v).toFixed(1));
     dot.setAttribute('visibility', 'visible');
    } else if (dot){
     dot.setAttribute('visibility', 'hidden');
    }
   });

   const sit = p.projetado ? 'Projeção' : 'Realizado';
   const linhasHtml = seriesDef.map(s => {
    const tx = p[s.key];
    const val = p[s.valKey];
    const corTx = !Number.isFinite(tx) ? '#E3D5BE' : (tx >= 0 ? '#E2F5EE' : '#FCECE8');
    const dotStyle = s.cor === COR_FOLHA ? ('background:#FFFFFF;border:2px solid #E2F5EE') : ('background:' + s.cor);
    const valTxt = Number.isFinite(val) ? (' <span style="color:#E3D5BE;font-weight:500">(R$ ' + nf(val) + ' mi)</span>') : '';
    return '<div><span><i style="' + dotStyle + '"></i>' + escapeHTML(s.nome) + '</span><b style="color:' + corTx + '">' + fmtTx(tx) + valTxt + '</b></div>';
   }).join('');

   const totP = Math.max(0, p.livreVal || 0) + Math.max(0, p.fundebVal || 0);
   const pctFolha = (Number.isFinite(p.folhaVal) && totP > 0) ? (p.folhaVal / totP) : null;
   const metaFolha26 = (p.ano === 2026 && folhaInfo?.proj2026Meta) ? folhaInfo.proj2026Meta : null;
   const notaMetaFolha26 = metaFolha26
    ? ('<div style="color:#E2F5EE;font-size:.72rem"><span>Base DTP 2026</span><b>' + escapeHTML(metaFolha26.fonte || 'RREO + MSC') + '</b></div>' +
       (metaFolha26.calibrado_rpps
        ? '<div style="color:#E3D5BE;font-size:.71rem"><span>Calibração Exec./3.1 (2025)</span><b>' + nf(metaFolha26.fator_calibracao_2025 * 100, 1) + '%</b></div>'
        : ''))
    : '';
   const extraFolha = (pctFolha != null
    ? '<div class="fp-rl-tip-sep" style="color:#E3D5BE;font-size:.75rem"><span>Folha / (Rec. Livres + FUNDEB)</span><b>' + pct(pctFolha, 1) + '</b></div>'
    : '') + notaMetaFolha26;

   tip.innerHTML =
    '<strong>' + p.ano + ' (' + sit + ') · Var. ' + escapeHTML(modoValor === 'real' ? 'real' : 'nominal') + ' vs. ' + (p.ano - 1) + '</strong>' +
    linhasHtml +
    '<div style="color:#5E4B3C;font-size:.72rem;margin-top:3px"><span>Valores entre parênteses</span><b>' + escapeHTML(unidVal) + '</b></div>' +
    extraFolha;
   tip.hidden = false;
   const box = host.getBoundingClientRect();
   const relX = ev.clientX - box.left;
   const left = relX + 18 + tip.offsetWidth <= box.width ? relX + 18 : Math.max(6, relX - 18 - tip.offsetWidth);
   tip.style.left = left.toFixed(0) + 'px';
  };

  svg.onpointerleave = () => {
   tip.hidden = true;
   cursor?.setAttribute('visibility', 'hidden');
   seriesDef.forEach((_, idxS) => svg.querySelector('[data-rl-tx-dot="' + idxS + '"]')?.setAttribute('visibility', 'hidden'));
  };
 }

 function garantirControlesGraficoLivres(){
  const seg = el('fpRlEmpModoSeg');
  if (!seg) return;
  const top = seg.parentElement;
  if (!seg.dataset.visaoUpgraded){
   seg.dataset.visaoUpgraded = '1';
   seg.setAttribute('aria-label', 'Visão do gráfico de Recursos de livre destinação');
   seg.innerHTML =
    '<button type="button" data-rl-visao="livre_fundeb" class="is-active" aria-pressed="true">Livres x FUNDEB</button>' +
    '<button type="button" data-rl-visao="area" aria-pressed="false">Destinação por Área</button>' +
    '<button type="button" data-rl-visao="gnd" aria-pressed="false">Natureza Econômica (GND)</button>';
   const fmtSeg = document.createElement('div');
   fmtSeg.id = 'fpRlEmpFormatoSeg';
   fmtSeg.className = 'fp-rl-seg';
   fmtSeg.setAttribute('role', 'group');
   fmtSeg.setAttribute('aria-label', 'Formato do gráfico');
   fmtSeg.innerHTML =
    '<button type="button" data-rl-fmt="valores" class="is-active" aria-pressed="true">Valores (R$ mi)</button>' +
    '<button type="button" data-rl-fmt="pct" aria-pressed="false">Barras 100%</button>';
   const wrapCtrl = document.createElement('div');
   wrapCtrl.id = 'fpRlEmpCtrlWrap';
   wrapCtrl.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:center';
   top.insertBefore(wrapCtrl, seg);
   wrapCtrl.appendChild(seg);
   wrapCtrl.appendChild(fmtSeg);

   fmtSeg.addEventListener('click', e => {
    const btn = e.target.closest('button[data-rl-fmt]');
    if (!btn) return;
    const val = btn.dataset.rlFmt;
    if (empVisaoAtiva === 'livre_fundeb'){
     const ehTaxa = val === 'taxa';
     const cb = el('fpRlTaxaCresc');
     if (cb) cb.checked = ehTaxa;
    } else {
     empFormatoStack = val === 'pct' ? 'pct' : 'valores';
    }
    if (ultimaSerieEmp2050.length){
     renderizarColunasEmpilhadas('fpRlGraficoEmpilhado', ultimaSerieEmp2050, ultimoModoValor, null);
    }
   });
  }

  // Sincroniza botões de visão
  seg.querySelectorAll('button[data-rl-visao]').forEach(btn => {
   const on = btn.dataset.rlVisao === empVisaoAtiva;
   btn.classList.toggle('is-active', on);
   btn.setAttribute('aria-pressed', String(on));
  });

  // Sincroniza botões de formato conforme a visão ativa
  const fmtSeg = el('fpRlEmpFormatoSeg');
  if (fmtSeg){
   if (empVisaoAtiva === 'livre_fundeb'){
    const ehTaxa = Boolean(el('fpRlTaxaCresc')?.checked);
    fmtSeg.innerHTML =
     '<button type="button" data-rl-fmt="valores" class="' + (!ehTaxa ? 'is-active' : '') + '" aria-pressed="' + (!ehTaxa) + '">Valores (R$ mi)</button>' +
     '<button type="button" data-rl-fmt="taxa" class="' + (ehTaxa ? 'is-active' : '') + '" aria-pressed="' + ehTaxa + '">Taxa de cresc. (%)</button>';
   } else {
    const ehPct = empFormatoStack === 'pct';
    fmtSeg.innerHTML =
     '<button type="button" data-rl-fmt="valores" class="' + (!ehPct ? 'is-active' : '') + '" aria-pressed="' + (!ehPct) + '">Barras empilhadas</button>' +
     '<button type="button" data-rl-fmt="pct" class="' + (ehPct ? 'is-active' : '') + '" aria-pressed="' + ehPct + '">Barras 100%</button>';
   }
  }
 }

 function atualizarLegendaGraficoLivres(seriesLista){
  const host = el('fpRlGraficoEmpilhado');
  const box = host?.closest('.fp-rl-chart-box');
  const leg = box?.querySelector('.fp-rl-legend');
  if (!leg) return;
  leg.innerHTML = seriesLista.map(s =>
   '<span class="fp-rl-leg-pill"><i style="background:' + s.cor + '"></i>' + escapeHTML(s.label) + '</span>'
  ).join('');
 }

 function renderizarColunasMscMultiserie(containerId, serie, modoValor, tipoVisao){
  const host = el(containerId);
  if (!host) return;
  const ehArea = tipoVisao === 'area';
  const ehPct = empFormatoStack === 'pct';
  const seriesDef = ehArea ? SERIES_AREA_EMP : SERIES_GND_EMP;
  const detCampo = ehArea ? 'areaDetalhe' : 'gndDetalhe';

  const rowsMsc = (serie || []).filter(r => !r.projetado && r[detCampo]);
  const seriesAtivas = seriesDef.filter(s => rowsMsc.some(r => (r[detCampo]?.[s.key] || 0) > 0.0005));
  const seriesUso = seriesAtivas.length ? seriesAtivas : seriesDef;
  atualizarLegendaGraficoLivres(seriesUso);

  if (el('fpRlEmpSub')){
   const lblFmt = ehPct ? 'participação percentual (100%)' : (modoValor === 'real' ? 'R$ mi · dez/2026' : 'R$ mi · nominal');
   el('fpRlEmpSub').textContent = (ehArea
    ? 'Destinação por Área dos Recursos Livres (Fontes 500–504 + FUNDEB RREO · MSC/SICONFI)'
    : 'Natureza Econômica da Despesa (GND) dos Recursos Livres (Fontes 500–504 + FUNDEB RREO · MSC/SICONFI)') + ' · ' + lblFmt + '.';
  }

  if (!rowsMsc.length){
   host.innerHTML = '<p class="fp-sf-empty">Sem detalhamento da MSC de Recursos Livres disponível para este município nos exercícios exibidos.</p>';
   return;
  }

  const W = 900, H = 312, padL = 66, padR = 20, padT = 36, padB = 34;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const nAnos = rowsMsc.length;
  const totaisAno = rowsMsc.map(r => seriesUso.reduce((acc, s) => acc + Math.max(0, r[detCampo]?.[s.key] || 0), 0));

  let maxY, passo;
  if (ehPct){
   maxY = 100; passo = 25;
  } else {
   const maxVal = Math.max(0.01, ...totaisAno);
   const bruto = maxVal / 4;
   const ordem = Math.pow(10, Math.floor(Math.log10(bruto || 1)));
   passo = ([1, 2, 2.5, 5, 10].find(m => m * ordem >= bruto) ?? 10) * ordem;
   maxY = Math.max(passo, Math.ceil((maxVal * 1.08) / passo) * passo);
  }
  const yPos = v => padT + plotH - (v / maxY) * plotH;
  const stepX = plotW / Math.max(1, nAnos);
  const barW = Math.min(72, Math.max(22, stepX * 0.48));
  const unid = modoValor === 'real' ? 'R$ mi (dez/2026)' : 'R$ mi nominais';

  let defs = '<defs>';
  rowsMsc.forEach((r, j) => {
   const tot = totaisAno[j];
   const hTop = ehPct ? (tot > 0 ? 100 : 0) : tot;
   const cx = padL + stepX * (j + 0.5);
   const dClip = pathTopoArredondado(cx - barW / 2, yPos(hTop), yPos(0), barW, 5);
   defs += '<clipPath id="fpRlMscClip' + j + '"><path d="' + dClip + '"/></clipPath>';
  });
  defs += '</defs>';

  let out = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + (ehArea ? 'Destinação por Área' : 'Natureza Econômica da Despesa (GND)') + '">' + defs +
   '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="transparent"/>';

  for (let v = 0; v <= maxY + passo * 0.001; v += passo){
   const yy = yPos(v);
   const isZero = Math.abs(v) < 1e-6;
   out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="#E3D5BE" stroke-width="' + (isZero ? '1.2' : '1') + '"/>';
   const lblY = ehPct ? (Math.round(v) + '%') : (isZero ? '0' : (v >= 10000 ? (nf(v / 1000, 1) + ' bi') : nf(v, v >= 100 ? 0 : 1)));
   out += '<text x="' + (padL - 9) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end" font-size="12" fill="#5E4B3C">' + lblY + '</text>';
  }

  out += '<rect data-rl-band x="0" y="' + padT + '" width="' + Math.max(24, stepX - 6).toFixed(1) + '" height="' + plotH + '" rx="5" fill="#E2F5EE" fill-opacity="0.72" visibility="hidden"/>';

  rowsMsc.forEach((r, j) => {
   const tot = totaisAno[j];
   const cx = padL + stepX * (j + 0.5);
   const xBar = cx - barW / 2;
   let acum = 0;
   let prevH = false;

   out += '<g data-rl-col="' + j + '" clip-path="url(#fpRlMscClip' + j + ')">';
   if (tot > 0){
    for (const s of seriesUso){
     const rawVal = Math.max(0, r[detCampo]?.[s.key] || 0);
     if (!(rawVal > 0.0001)) continue;
     const valPlot = ehPct ? (rawVal / tot) * 100 : rawVal;
     const yBot = yPos(acum);
     const yTop = yPos(acum + valPlot);
     const hSeg = Math.max(0, yBot - yTop);
     if (hSeg > 0){
      out += '<rect x="' + xBar.toFixed(1) + '" y="' + yTop.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + hSeg.toFixed(1) + '" fill="' + s.cor + '"/>';
      if (prevH && hSeg >= 1.2){
       out += '<line x1="' + xBar.toFixed(1) + '" x2="' + (xBar + barW).toFixed(1) + '" y1="' + yBot.toFixed(1) + '" y2="' + yBot.toFixed(1) + '" stroke="#FFFFFF" stroke-opacity="0.55" stroke-width="0.9"/>';
      }
      if (ehPct && hSeg >= 18){
       const pctTxt = nf((rawVal / tot) * 100, 0) + '%';
       out += '<text x="' + cx.toFixed(1) + '" y="' + ((yTop + yBot) / 2 + 4).toFixed(1) + '" text-anchor="middle" font-size="10" font-weight="700" fill="#FFFFFF">' + pctTxt + '</text>';
      }
      prevH = true;
     }
     acum += valPlot;
    }
   }
   out += '</g>';

   if (!ehPct && tot > 0){
    const totLbl = tot >= 1000 ? (nf(tot / 1000, 2) + ' bi') : (nf(tot, 0) + ' mi');
    out += '<text x="' + cx.toFixed(1) + '" y="' + Math.max(padT - 6, yPos(tot) - 6).toFixed(1) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0C1530">' + totLbl + '</text>';
   }
   out += '<text x="' + cx.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="12" font-weight="' + (j === nAnos - 1 ? '700' : '600') + '" fill="#5E4B3C">' + r.ano + '</text>';
  });

  out += '<rect data-rl-hit x="' + padL + '" y="' + padT + '" width="' + plotW + '" height="' + plotH + '" fill="transparent" style="cursor:crosshair"/>';
  out += '</svg><div class="fp-tooltip" role="tooltip" hidden></div>';
  host.innerHTML = out;

  const svg = host.querySelector('svg');
  const tip = host.querySelector('.fp-tooltip');
  const band = svg?.querySelector('[data-rl-band]');
  if (!svg || !tip) return;

  const clientParaX = ev => {
   try {
    const ctm = svg.getScreenCTM && svg.getScreenCTM();
    if (ctm && typeof DOMPoint !== 'undefined') return new DOMPoint(ev.clientX, ev.clientY).matrixTransform(ctm.inverse()).x;
   } catch (_) {}
   const rect = svg.getBoundingClientRect();
   const scale = Math.min(rect.width / W, rect.height / H);
   return scale > 0 ? (ev.clientX - rect.left - (rect.width - W * scale) / 2) / scale : -1;
  };

  svg.onpointermove = ev => {
   const j = Math.floor((clientParaX(ev) - padL) / stepX);
   if (j < 0 || j >= nAnos){
    tip.hidden = true;
    band?.setAttribute('visibility', 'hidden');
    svg.querySelectorAll('[data-rl-col]').forEach(g => g.classList.remove('fp-rl-bar-hover'));
    return;
   }
   const r = rowsMsc[j];
   const tot = totaisAno[j];
   if (band){
    band.setAttribute('x', (padL + stepX * j + 3).toFixed(1));
    band.setAttribute('visibility', 'visible');
   }
   svg.querySelectorAll('[data-rl-col]').forEach(g => g.classList.toggle('fp-rl-bar-hover', Number(g.dataset.rlCol) === j));

   const itens = seriesUso
    .map(s => ({ ...s, val: Math.max(0, r[detCampo]?.[s.key] || 0) }))
    .filter(it => it.val > 0.0005)
    .sort((a, b) => b.val - a.val);

   const linhasHtml = itens.map(it => {
    const sh = tot > 0 ? pct(it.val / tot, 1) : '—';
    return '<div><span><i style="background:' + it.cor + '"></i>' + escapeHTML(it.label) + ' (' + sh + ')</span><b>R$ ' + nf(it.val, 2) + ' mi</b></div>';
   }).join('');

   tip.innerHTML =
    '<strong>' + r.ano + ' · ' + (ehArea ? 'Destinação por Área' : 'Natureza Econômica (GND)') + ' · ' + escapeHTML(unid) + '</strong>' +
    '<div class="fp-rl-tip-sep-b" style="color:#FFFFFF"><span>Total (Fontes 500–504 + FUNDEB RREO)</span><b>R$ ' + nf(tot, 2) + ' mi</b></div>' +
    linhasHtml;

   tip.hidden = false;
   const box = host.getBoundingClientRect();
   const relX = ev.clientX - box.left;
   const left = relX + 18 + tip.offsetWidth <= box.width ? relX + 18 : Math.max(6, relX - 18 - tip.offsetWidth);
   tip.style.left = left.toFixed(0) + 'px';
  };
  svg.onpointerleave = () => {
   tip.hidden = true;
   band?.setAttribute('visibility', 'hidden');
   svg.querySelectorAll('[data-rl-col]').forEach(g => g.classList.remove('fp-rl-bar-hover'));
  };
 }

 function renderizarColunasEmpilhadas(containerId, serie, modoValor, folhaInfo = null){
  const host = el(containerId);
  if (!host) return;
  garantirControlesGraficoLivres();
  if (!serie || !serie.length){
   host.innerHTML = '<p role="status">Sem dados anuais (2019–2040) para exibir no gráfico.</p>';
   return;
  }

  if (empVisaoAtiva === 'area' || empVisaoAtiva === 'gnd'){
   renderizarColunasMscMultiserie(containerId, serie, modoValor, empVisaoAtiva);
   return;
  }

  atualizarLegendaGraficoLivres([
   { label: 'Recursos Livres (Líquido)', cor: COR_LIQUIDO },
   { label: 'FUNDEB (Total RREO / Deduções)', cor: COR_FUNDEB }
  ]);

  const ehTaxa = Boolean(el('fpRlTaxaCresc')?.checked);
  if (ehTaxa){
   renderizarLinhasTaxaCrescimento(containerId, serie, modoValor, null);
   return;
  }

  if (el('fpRlEmpSub')){
   el('fpRlEmpSub').textContent = '2019–2025 realizados (MSC/SICONFI + FUNDEB RREO) · 2026–2040 projetados a partir das receitas brutas projetadas e das regras legais do FUNDEB.';
  }

  const folhaMarcada = false;
  const mostrarFolha = false;

  const W = 900, H = 312, padL = 66, padR = 20, padT = 44, padB = 34;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const nAnos = serie.length;
  const totaisEmp = serie.map(r => Math.max(0, r.pilha1Livre) + Math.max(0, r.pilha2Fundeb));
  const folhaVals = mostrarFolha
   ? serie.map(r => folhaInfo.porAno.get(r.ano)).filter(v => Number.isFinite(v) && v > 0)
   : [];
  const maxVal = Math.max(0.01, ...totaisEmp, ...folhaVals);
  const bruto = maxVal / 4;
  const ordem = Math.pow(10, Math.floor(Math.log10(bruto || 1)));
  const passo = ([1, 2, 2.5, 5, 10].find(m => m * ordem >= bruto) ?? 10) * ordem;
  const maxY = Math.max(passo, Math.ceil(maxVal / passo) * passo);
  const yPos = v => padT + plotH - (v / maxY) * plotH;
  const stepX = plotW / Math.max(1, nAnos);
  const barW = Math.min(48, Math.max(11, stepX * 0.64));
  const unid = modoValor === 'real' ? 'R$ mi (dez/2026)' : 'R$ mi nominais';

  const idx2025 = serie.findIndex(r => r.ano === ANO_FIM);
  const temProj = idx2025 >= 0 && idx2025 < nAnos - 1;
  const anosRotuloX = new Set([2019, 2021, 2023, 2025, 2027, 2029, 2031, 2033, 2035, 2037, 2040]);
  const anosTopoVal = new Set([2019, 2025, 2029, 2033, 2037, 2040]);

  let defs = '<defs>';
  serie.forEach((r, j) => {
   const p1 = Math.max(0, r.pilha1Livre), p2 = Math.max(0, r.pilha2Fundeb);
   const cx = padL + stepX * (j + 0.5);
   const xBar = cx - barW / 2;
   const dClip = pathTopoArredondado(xBar, yPos(p1 + p2), yPos(0), barW, Math.min(5, barW / 3));
   defs += '<clipPath id="fpRlClip' + j + '"><path d="' + dClip + '"/></clipPath>';
  });
  defs += '</defs>';

  let out = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Recursos de livre destinação, FUNDEB e Pessoal e Encargos (2019 a 2040)">' + defs +
   '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="transparent"/>';

  if (temProj){
   const xDiv = padL + stepX * (idx2025 + 1);
   out += '<rect x="' + xDiv.toFixed(1) + '" y="' + padT + '" width="' + (W - padR - xDiv).toFixed(1) + '" height="' + plotH + '" fill="#F9F4EB"/>';
   out += '<line x1="' + xDiv.toFixed(1) + '" x2="' + xDiv.toFixed(1) + '" y1="' + padT + '" y2="' + (padT + plotH) + '" stroke="#E3D5BE" stroke-dasharray="4 3"/>';
   out += '<text x="' + (padL + 6) + '" y="' + (padT + 13) + '" font-size="10" font-weight="700" fill="#5E4B3C">Realizado</text>';
   out += '<text x="' + (xDiv + 6).toFixed(1) + '" y="' + (padT + 13) + '" font-size="10" font-weight="700" fill="#008A5B">Projeção (2026–2040)</text>';
  }

  // Marcos regulatórios discretos (2027 IBS e 2033 Fim ISS/ICMS) com respiro superior
  for (const [mAno, mLbl] of [[2027, '2027 · IBS'], [2033, '2033 · Fim ISS/ICMS']]){
   const jm = serie.findIndex(r => r.ano === mAno);
   if (jm > 0 && jm < nAnos){
    const xm = padL + stepX * (jm + 0.5);
    out += '<line x1="' + xm.toFixed(1) + '" x2="' + xm.toFixed(1) + '" y1="22" y2="' + (padT + plotH) + '" stroke="#E3D5BE" stroke-dasharray="2 3"/>';
    out += '<text x="' + xm.toFixed(1) + '" y="14" text-anchor="middle" font-size="9.5" font-weight="700" fill="#5E4B3C">' + mLbl + '</text>';
   }
  }

  for (let v = 0; v <= maxY + passo * 0.001; v += passo){
   const yy = yPos(v);
   const isZero = Math.abs(v) < 1e-6;
   out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="' + (isZero ? '#E3D5BE' : '#E3D5BE') + '" stroke-width="' + (isZero ? '1.2' : '1') + '"/>';
   const lblY = isZero ? '0' : (v >= 10000 ? (nf(v / 1000, 1) + ' bi') : nf(v, v >= 100 ? 0 : 1));
   out += '<text x="' + (padL - 9) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end" font-size="12" fill="#5E4B3C">' + lblY + '</text>';
  }

  out += '<rect data-rl-band x="0" y="' + padT + '" width="' + Math.max(14, stepX - 3).toFixed(1) + '" height="' + plotH + '" rx="5" fill="#E2F5EE" fill-opacity="0.72" visibility="hidden"/>';

  serie.forEach((r, j) => {
   const p1 = Math.max(0, r.pilha1Livre);
   const p2 = Math.max(0, r.pilha2Fundeb);
   const cx = padL + stepX * (j + 0.5);
   const xBar = cx - barW / 2;
   const yBase = yPos(0);
   const yTopP1 = yPos(p1);
   const hP1 = Math.max(0, yBase - yTopP1);
   const yTopP2 = yPos(p1 + p2);
   const hP2 = Math.max(0, yTopP1 - yTopP2);
   const op = r.projetado ? '0.82' : '1';

   out += '<g data-rl-col="' + j + '" clip-path="url(#fpRlClip' + j + ')">';
   if (hP1 > 0){
    out += '<rect x="' + xBar.toFixed(1) + '" y="' + yTopP1.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + hP1.toFixed(1) + '" fill="' + COR_LIQUIDO + '" fill-opacity="' + op + '"/>';
   }
   if (hP2 > 0){
    out += '<rect x="' + xBar.toFixed(1) + '" y="' + yTopP2.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + hP2.toFixed(1) + '" fill="' + COR_FUNDEB + '" fill-opacity="' + op + '"/>';
   }
   if (hP1 > 0 && hP2 > 0){
    out += '<line x1="' + xBar.toFixed(1) + '" x2="' + (xBar + barW).toFixed(1) + '" y1="' + yTopP1.toFixed(1) + '" y2="' + yTopP1.toFixed(1) + '" stroke="#FFFFFF" stroke-opacity="0.55" stroke-width="0.9"/>';
   }
   out += '</g>';

   const tot = p1 + p2;
   const totLbl = tot >= 1000 ? (nf(tot / 1000, 2) + ' bi') : (nf(tot, 0) + ' mi');
   const mostrarVal = nAnos <= 10 || anosTopoVal.has(r.ano) || j === 0 || j === nAnos - 1;
   if (mostrarVal && tot > 0){
    const isDest = r.ano === 2025 || j === nAnos - 1;
    out += '<text x="' + cx.toFixed(1) + '" y="' + Math.max(padT - 6, yTopP2 - 6).toFixed(1) + '" text-anchor="middle" font-size="10" font-weight="' + (isDest ? '700' : '600') + '" fill="' + (isDest ? '#0C1530' : '#2B1D12') + '">' + totLbl + '</text>';
   }

   const mostrarAno = nAnos <= 10 || anosRotuloX.has(r.ano) || j === 0 || j === nAnos - 1;
   if (mostrarAno){
    const isDest = r.ano === 2025 || j === nAnos - 1;
    out += '<text x="' + cx.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="12" font-weight="' + (isDest ? '700' : '600') + '" fill="' + (r.projetado ? '#00603F' : '#5E4B3C') + '">' + r.ano + '</text>';
   }
  });

  // Linha de Pessoal e Encargos (fórmula RCL x Pessoal: realizado 2019–2025 sólido + projetado 2026–2050 tracejado)
  if (mostrarFolha){
   for (const ehTrechoProj of [false, true]){
    let dFolha = '', ligado = false;
    serie.forEach((r, j) => {
     const entra = ehTrechoProj ? (r.ano >= ANO_FIM) : (r.ano <= ANO_FIM);
     const vf = folhaInfo.porAno.get(r.ano);
     if (!entra || !Number.isFinite(vf)){ ligado = false; return; }
     const cx = padL + stepX * (j + 0.5);
     dFolha += (ligado ? 'L' : 'M') + cx.toFixed(1) + ' ' + yPos(vf).toFixed(1) + ' ';
     ligado = true;
    });
    if (dFolha){
     const dash = ehTrechoProj ? ' stroke-dasharray="6 4"' : '';
     out += '<path d="' + dFolha + '" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-opacity="0.88" stroke-linejoin="round" stroke-linecap="round"/>';
     out += '<path data-rl-folha-line="' + (ehTrechoProj ? 'proj' : 'real') + '" d="' + dFolha + '" fill="none" stroke="' + COR_FOLHA + '" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"' + dash + '/>';
    }
   }
   serie.forEach((r, j) => {
    const vf = folhaInfo.porAno.get(r.ano);
    if (!Number.isFinite(vf)) return;
    const ehAncora26 = r.ano === 2026 && Boolean(folhaInfo.proj2026Meta);
    if (ehAncora26 || anosTopoVal.has(r.ano) || j === 0 || j === nAnos - 1){
     const cx = padL + stepX * (j + 0.5);
     out += '<circle cx="' + cx.toFixed(1) + '" cy="' + yPos(vf).toFixed(1) + '" r="' + (ehAncora26 ? '3.8' : '3.2') + '" fill="' + (ehAncora26 ? '#008A5B' : '#FFFFFF') + '" stroke="' + (ehAncora26 ? '#FFFFFF' : COR_FOLHA) + '" stroke-width="2"/>';
    }
   });
   out += '<circle data-rl-folha-dot r="5.2" fill="' + COR_FOLHA + '" stroke="#FFFFFF" stroke-width="2.2" visibility="hidden"/>';
  }

  out += '<rect data-rl-hit x="' + padL + '" y="' + padT + '" width="' + plotW + '" height="' + plotH + '" fill="transparent" style="cursor:crosshair"/>';
  out += '</svg><div class="fp-tooltip" role="tooltip" hidden></div>';
  host.innerHTML = out;

  if (el('fpRlEmpNota')){
   const cotaHistPct = Number.isFinite(model?.cotaHist) ? pct(model.cotaHist, 1) : '—';
   let notaEmp = 'Regras do FUNDEB e Outras Deduções (2026–2040 · CF art. 212-A, II, Lei 14.113/2020, EC 132/2023 e LC 227/2026): retenção de 20% sobre FPM regular (22,5/25,5 da conta, excluídos os 3% adicionais de jul/set/dez), ITR, IPVA, IPI-Exportação, Cota-Parte ICMS (2026–2032), Cota-Parte do IBS Estadual (2027–2040) e sobre a parcela vinculada ao ICMS histórico (' + cotaHistPct + ') do Fundo de Transição e do Seguro Receita (2029–2040). As Outras Deduções das 5 receitas próprias (IPTU, ITBI, IRRF, ISS e Taxas) são projetadas pela alíquota efetiva média histórica (2023–2025) de cada conta (as deduções de ISS acompanham sua redução e zeram em 2033). Recursos Livres (2026–2040) = Soma das receitas brutas projetadas (13 contas + 4 parcelas do IBS) − Outras Deduções − Deduções FUNDEB.';
   if (mostrarFolha){
    const cagrTxt = Number.isFinite(folhaInfo.cagrReal)
     ? ((folhaInfo.cagrReal >= 0 ? '+' : '−') + pct(Math.abs(folhaInfo.cagrReal), 2) + ' a.a.')
     : '—';
    const anoBaseFolha = folhaInfo.anoBaseDtp ?? 2015;
    notaEmp += ' Linha Pessoal e Encargos (mesma fórmula de RCL x Pessoal · ' + folhaInfo.estagio + '): realizado ' + folhaInfo.anoIni + '–' + folhaInfo.anoFim + ', 2026 via ' + folhaInfo.metodo26 + ' e projeção 2027–2040 pela taxa real composta ' + anoBaseFolha + '–2026 de ' + cagrTxt + '.';
   } else if (folhaMarcada && (!folhaInfo || !folhaInfo.temDados)){
    notaEmp += ' Pessoal e Encargos (fórmula RCL x Pessoal): sem dados de Despesa Total com Pessoal disponíveis para este município.';
   }
   el('fpRlEmpNota').textContent = notaEmp;
  }

  const svg = host.querySelector('svg');
  const tip = host.querySelector('.fp-tooltip');
  const band = svg?.querySelector('[data-rl-band]');
  const folhaDot = svg?.querySelector('[data-rl-folha-dot]');
  if (!svg || !tip) return;

  const clientParaXY = ev => {
   try {
    const ctm = svg.getScreenCTM && svg.getScreenCTM();
    if (ctm && typeof DOMPoint !== 'undefined'){
     const pt = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(ctm.inverse());
     return { x: pt.x, y: pt.y };
    }
   } catch (_) {}
   const rect = svg.getBoundingClientRect();
   const scale = Math.min(rect.width / W, rect.height / H);
   if (!(scale > 0)) return { x: -1, y: -1 };
   return {
    x: (ev.clientX - rect.left - (rect.width - W * scale) / 2) / scale,
    y: (ev.clientY - rect.top - (rect.height - H * scale) / 2) / scale
   };
  };

  svg.onpointermove = ev => {
   const pt = clientParaXY(ev);
   const j = Math.floor((pt.x - padL) / stepX);
   if (j < 0 || j >= serie.length){
    tip.hidden = true;
    band?.setAttribute('visibility', 'hidden');
    folhaDot?.setAttribute('visibility', 'hidden');
    svg.querySelectorAll('[data-rl-col]').forEach(g => g.classList.remove('fp-rl-bar-hover'));
    return;
   }
   const r = serie[j];
   const totP = Math.max(0, r.pilha1Livre) + Math.max(0, r.pilha2Fundeb);
   const pctP1 = totP > 0 ? (r.pilha1Livre / totP) : null;
   const pctP2 = totP > 0 ? (r.pilha2Fundeb / totP) : null;
   const cx = padL + stepX * (j + 0.5);

   if (band){
    band.setAttribute('x', (padL + stepX * j + 1.5).toFixed(1));
    band.setAttribute('visibility', 'visible');
   }
   svg.querySelectorAll('[data-rl-col]').forEach(g => g.classList.toggle('fp-rl-bar-hover', Number(g.dataset.rlCol) === j));

   const vFolha = mostrarFolha ? folhaInfo.porAno.get(r.ano) : null;
   const temFolhaAno = Number.isFinite(vFolha);
   const pctFolha = (temFolhaAno && totP > 0) ? (vFolha / totP) : null;
   const pertoDaLinha = temFolhaAno && Math.abs(pt.y - yPos(vFolha)) <= 18;

   if (folhaDot){
    if (temFolhaAno){
     folhaDot.setAttribute('cx', cx.toFixed(1));
     folhaDot.setAttribute('cy', yPos(vFolha).toFixed(1));
     folhaDot.setAttribute('r', pertoDaLinha ? '6.2' : '5.0');
     folhaDot.setAttribute('visibility', 'visible');
    } else {
     folhaDot.setAttribute('visibility', 'hidden');
    }
   }

   const sit = r.projetado ? 'Projeção' : 'Realizado';
   let extraHtml = '';
   if (!r.projetado){
    extraHtml =
     '<div><span><i style="background:#5E4B3C"></i>Total Bruto (13 contas)</span><b>R$ ' + nf(r.receitaBruta) + ' mi</b></div>' +
     '<div style="color:#FCECE8"><span><i style="background:' + COR_DEDUCAO + '"></i>Outras Deduções (5 contas)</span><b>− R$ ' + nf(r.outrasDeducoes) + ' mi</b></div>';
   } else if (r.fundebDetalhe){
    const fd = r.fundebDetalhe;
    const fIcmsIbs = fd.icms + fd.ibsEst + fd.transicaoSeguro;
    extraHtml =
     '<div><span><i style="background:#5E4B3C"></i>Total Bruto Projetado</span><b>R$ ' + nf(r.receitaBruta) + ' mi</b></div>' +
     (r.outrasDeducoes > 0.005
      ? '<div style="color:#FCECE8"><span><i style="background:' + COR_DEDUCAO + '"></i>Outras Deduções (5 contas · proj.)</span><b>− R$ ' + nf(r.outrasDeducoes) + ' mi</b></div>'
      : '') +
     '<div style="color:#E3D5BE;font-size:.74rem"><span>FUNDEB FPM/ITR/IPVA/IPI-Exp</span><b>R$ ' + nf(fd.tradicionais) + ' mi</b></div>' +
     '<div style="color:#E3D5BE;font-size:.74rem"><span>FUNDEB ICMS/IBS Est./Transição</span><b>R$ ' + nf(fIcmsIbs) + ' mi</b></div>';
   }

   const corPctFolha = pctFolha == null ? '#E3D5BE' : (pctFolha > 0.90 ? '#FCECE8' : (pctFolha > 0.70 ? '#E6C280' : '#E2F5EE'));
   const metaF26 = (temFolhaAno && r.ano === 2026 && folhaInfo?.proj2026Meta) ? folhaInfo.proj2026Meta : null;
   const metaF26Html = metaF26
    ? ('<div style="color:#E2F5EE;font-size:.72rem"><span>Base DTP 2026</span><b>' + escapeHTML(metaF26.fonte || 'RREO + MSC') + '</b></div>' +
       (metaF26.calibrado_rpps
        ? '<div style="color:#E3D5BE;font-size:.71rem"><span>Calibração Exec./3.1 (2025)</span><b>' + nf(metaF26.fator_calibracao_2025 * 100, 1) + '%</b></div>'
        : ''))
    : '';
   const folhaTopoHtml = temFolhaAno
    ? ('<div style="color:#FFFFFF"><span><i style="background:#FFFFFF;border:2px solid #E2F5EE"></i>Pessoal e Encargos (DTP)</span><b>R$ ' + nf(vFolha) + ' mi</b></div>' +
       '<div class="fp-rl-tip-sep-b" style="color:' + corPctFolha + '"><span>% de Rec. Livres + FUNDEB</span><b>' + (pctFolha != null ? pct(pctFolha, 1) : '—') + '</b></div>' + metaF26Html)
    : '';
   const folhaBaseHtml = temFolhaAno
    ? ('<div class="fp-rl-tip-sep" style="color:#FFFFFF"><span><i style="background:#FFFFFF;border:2px solid #E2F5EE"></i>Pessoal e Encargos (DTP)</span><b>R$ ' + nf(vFolha) + ' mi</b></div>' +
       '<div style="color:' + corPctFolha + '"><span>% de Rec. Livres + FUNDEB</span><b>' + (pctFolha != null ? pct(pctFolha, 1) : '—') + '</b></div>' + metaF26Html)
    : '';

   const receitasHtml =
    '<div><span><i style="background:' + COR_LIQUIDO + '"></i>Recursos Livres' + (pctP1 != null ? ' (' + pct(pctP1, 1) + ')' : '') + '</span><b>R$ ' + nf(r.pilha1Livre) + ' mi</b></div>' +
    '<div><span><i style="background:' + COR_FUNDEB + '"></i>Deduções FUNDEB' + (pctP2 != null ? ' (' + pct(pctP2, 1) + ')' : '') + '</span><b>R$ ' + nf(r.pilha2Fundeb) + ' mi</b></div>';

   tip.innerHTML =
    '<strong>' + r.ano + ' (' + sit + ') · ' + escapeHTML(unid) + '</strong>' +
    (pertoDaLinha ? (folhaTopoHtml + receitasHtml + extraHtml) : (receitasHtml + folhaBaseHtml + extraHtml));

   tip.hidden = false;
   const box = host.getBoundingClientRect();
   const relX = ev.clientX - box.left;
   const left = relX + 18 + tip.offsetWidth <= box.width ? relX + 18 : Math.max(6, relX - 18 - tip.offsetWidth);
   tip.style.left = left.toFixed(0) + 'px';
  };
  svg.onpointerleave = () => {
   tip.hidden = true;
   band?.setAttribute('visibility', 'hidden');
   folhaDot?.setAttribute('visibility', 'hidden');
   svg.querySelectorAll('[data-rl-col]').forEach(g => g.classList.remove('fp-rl-bar-hover'));
  };

  const anRlEl = el('fpAnaliseRecursosLivres');
  if (anRlEl){
   const r25 = serie.find(r => r.ano === ANO_FIM) || serie.find(r => !r.projetado) || serie[0];
   const r40 = serie.find(r => r.ano === ANO_EMP_FIM) || serie.at(-1);
   const tot25 = r25 ? (Math.max(0, r25.pilha1Livre) + Math.max(0, r25.pilha2Fundeb)) : 0;
   const shareLivre25 = tot25 > 0 ? (r25.pilha1Livre / tot25) : null;
   const varLivre = (r25 && r40 && r25.ano !== r40.ano && r25.pilha1Livre > 0)
    ? ((r40.pilha1Livre / r25.pilha1Livre) - 1) : null;
   const varTxt = varLivre != null
    ? (', com variação ' + (modoValor === 'real' ? 'real' : 'nominal') + ' de <span class="' + (varLivre >= 0 ? 'fp-an-gain' : 'fp-an-warn') + '">' + (varLivre >= 0 ? '+' : '−') + pct(Math.abs(varLivre), 1) + '</span> entre ' + r25.ano + ' e ' + r40.ano + ' (alcançando <span class="fp-an-hi">R$ ' + nf(r40.pilha1Livre, 1) + ' mi</span>)')
    : '';
   const dtp25 = folhaInfo?.temDados ? folhaInfo.porAno.get(r25?.ano) : null;
   const dtp40 = folhaInfo?.temDados ? folhaInfo.porAno.get(r40?.ano) : null;
   const folhaTxt = (Number.isFinite(dtp25) && r25?.pilha1Livre > 0 && Number.isFinite(dtp40) && r40?.pilha1Livre > 0)
    ? (' Quando confrontada com a despesa de pessoal do Executivo (DTP), a folha compromete o equivalente a <span class="fp-an-hi">' + pct(dtp25 / r25.pilha1Livre, 1) + '</span> dos recursos livres em ' + r25.ano + ' e <span class="' + ((dtp40 / r40.pilha1Livre) > 0.85 ? 'fp-an-warn' : 'fp-an-gain') + '">' + pct(dtp40 / r40.pilha1Livre, 1) + '</span> em ' + r40.ano + '.')
    : ' Marque a opção <strong>Pessoal e Encargos</strong> na legenda ou ajuste as taxas no simulador abaixo para avaliar a margem operacional frente à folha.';
   anRlEl.innerHTML =
    '<p>Os <strong>Recursos de livre destinação</strong> correspondem à parcela das receitas próprias e transferências constitucionais que permanece efetivamente disponível para custeio geral, folha de pagamento e investimentos do município, após o desconto das retenções automáticas do <strong>FUNDEB</strong> e das demais deduções legais da receita corrente.</p>' +
    '<p>Em ' + (r25?.ano || ANO_FIM) + ', ' + escapeHTML(municipio.nome) + ' apurou <span class="fp-an-hi">R$ ' + nf(r25?.pilha1Livre || 0, 1) + ' mi</span> em recursos livres líquidos' + (shareLivre25 != null ? ' (' + pct(shareLivre25, 1) + ' do total após outras deduções)' : '') + varTxt + '.' + folhaTxt + '</p>';
  }
 }

 // Gráfico de colunas empilhadas exclusivo das deduções que compõem o FUNDEB (2019–2040)
 function renderizarColunasFundeb(containerId, serie, modoValor){
  const host = el(containerId);
  const legEl = el('fpRlFundebLegenda');
  if (!host) return;
  if (!serie || !serie.length){
   if (legEl) legEl.innerHTML = '';
   host.innerHTML = '<p role="status">Sem dados de deduções do FUNDEB disponíveis para o período (2019–2040).</p>';
   return;
  }

  const ehPct = fundebModoGrafico === 'pct';
  const seriesAtivas = SERIES_FUNDEB_EMP.filter(s =>
   serie.some(r => (r.fundebDetalhe?.[s.key] || 0) > 0.0005)
  );
  const seriesUso = seriesAtivas.length ? seriesAtivas : SERIES_FUNDEB_EMP.slice(0, 5);

  if (legEl){
   legEl.innerHTML = seriesUso.map(s =>
    '<span class="fp-rl-leg-pill"><i style="background:' + s.cor + '"></i>' + escapeHTML(s.label) + '</span>'
   ).join('');
  }

  const W = 900, H = 312, padL = 66, padR = 20, padT = 44, padB = 34;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const nAnos = serie.length;
  const totaisAno = serie.map(r =>
   seriesUso.reduce((acc, s) => acc + Math.max(0, r.fundebDetalhe?.[s.key] || 0), 0)
  );

  let maxY, passo;
  if (ehPct){
   maxY = 100;
   passo = 25;
  } else {
   const maxVal = Math.max(0.01, ...totaisAno);
   const bruto = maxVal / 4;
   const ordem = Math.pow(10, Math.floor(Math.log10(bruto || 1)));
   passo = ([1, 2, 2.5, 5, 10].find(m => m * ordem >= bruto) ?? 10) * ordem;
   maxY = Math.max(passo, Math.ceil(maxVal / passo) * passo);
  }
  const yPos = v => padT + plotH - (v / maxY) * plotH;
  const stepX = plotW / Math.max(1, nAnos);
  const barW = Math.min(48, Math.max(11, stepX * 0.64));
  const unid = modoValor === 'real' ? 'R$ mi (dez/2026)' : 'R$ mi nominais';

  const idx2025 = serie.findIndex(r => r.ano === ANO_FIM);
  const temProj = idx2025 >= 0 && idx2025 < nAnos - 1;
  const anosRotuloX = new Set([2019, 2021, 2023, 2025, 2027, 2029, 2031, 2033, 2035, 2037, 2040]);
  const anosTopoVal = new Set([2019, 2025, 2029, 2033, 2037, 2040]);

  let defs = '<defs>';
  serie.forEach((r, j) => {
   const tot = totaisAno[j];
   const hTopoVal = ehPct ? (tot > 0 ? 100 : 0) : tot;
   const cx = padL + stepX * (j + 0.5);
   const xBar = cx - barW / 2;
   const dClip = pathTopoArredondado(xBar, yPos(hTopoVal), yPos(0), barW, Math.min(5, barW / 3));
   defs += '<clipPath id="fpRlFundebClip' + j + '"><path d="' + dClip + '"/></clipPath>';
  });
  defs += '</defs>';

  let out = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Composição das deduções do FUNDEB por receita de 2019 a 2040">' + defs +
   '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="transparent"/>';

  if (temProj){
   const xDiv = padL + stepX * (idx2025 + 1);
   out += '<rect x="' + xDiv.toFixed(1) + '" y="' + padT + '" width="' + (W - padR - xDiv).toFixed(1) + '" height="' + plotH + '" fill="#F9F4EB"/>';
   out += '<line x1="' + xDiv.toFixed(1) + '" x2="' + xDiv.toFixed(1) + '" y1="' + padT + '" y2="' + (padT + plotH) + '" stroke="#E3D5BE" stroke-dasharray="4 3"/>';
   out += '<text x="' + (padL + 6) + '" y="' + (padT + 13) + '" font-size="10" font-weight="700" fill="#5E4B3C">Realizado</text>';
   out += '<text x="' + (xDiv + 6).toFixed(1) + '" y="' + (padT + 13) + '" font-size="10" font-weight="700" fill="#008A5B">Projeção (2026–2040)</text>';
  }

  for (const [mAno, mLbl] of [[2027, '2027 · IBS'], [2033, '2033 · Fim ISS/ICMS']]){
   const jm = serie.findIndex(r => r.ano === mAno);
   if (jm > 0 && jm < nAnos){
    const xm = padL + stepX * (jm + 0.5);
    out += '<line x1="' + xm.toFixed(1) + '" x2="' + xm.toFixed(1) + '" y1="22" y2="' + (padT + plotH) + '" stroke="#E3D5BE" stroke-dasharray="2 3"/>';
    out += '<text x="' + xm.toFixed(1) + '" y="14" text-anchor="middle" font-size="9.5" font-weight="700" fill="#5E4B3C">' + mLbl + '</text>';
   }
  }

  for (let v = 0; v <= maxY + passo * 0.001; v += passo){
   const yy = yPos(v);
   const isZero = Math.abs(v) < 1e-6;
   out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="#E3D5BE" stroke-width="' + (isZero ? '1.2' : '1') + '"/>';
   const lblY = ehPct
    ? (Math.round(v) + '%')
    : (isZero ? '0' : (v >= 10000 ? (nf(v / 1000, 1) + ' bi') : nf(v, v >= 100 ? 0 : 1)));
   out += '<text x="' + (padL - 9) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end" font-size="12" fill="#5E4B3C">' + lblY + '</text>';
  }

  out += '<rect data-rl-band x="0" y="' + padT + '" width="' + Math.max(14, stepX - 3).toFixed(1) + '" height="' + plotH + '" rx="5" fill="#E2F5EE" fill-opacity="0.72" visibility="hidden"/>';

  serie.forEach((r, j) => {
   const tot = totaisAno[j];
   const cx = padL + stepX * (j + 0.5);
   const xBar = cx - barW / 2;
   const op = r.projetado ? '0.84' : '1';
   let acum = 0;
   let prevH = false;

   out += '<g data-rl-col="' + j + '" clip-path="url(#fpRlFundebClip' + j + ')">';
   if (tot > 0){
    for (const s of seriesUso){
     const rawVal = Math.max(0, r.fundebDetalhe?.[s.key] || 0);
     if (!(rawVal > 0)) continue;
     const valPlot = ehPct ? (rawVal / tot) * 100 : rawVal;
     const yBot = yPos(acum);
     const yTop = yPos(acum + valPlot);
     const hSeg = Math.max(0, yBot - yTop);
     if (hSeg > 0){
      out += '<rect x="' + xBar.toFixed(1) + '" y="' + yTop.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + hSeg.toFixed(1) + '" fill="' + s.cor + '" fill-opacity="' + op + '"/>';
      if (prevH){
       out += '<line x1="' + xBar.toFixed(1) + '" x2="' + (xBar + barW).toFixed(1) + '" y1="' + yBot.toFixed(1) + '" y2="' + yBot.toFixed(1) + '" stroke="#FFFFFF" stroke-opacity="0.55" stroke-width="0.9"/>';
      }
      prevH = true;
     }
     acum += valPlot;
    }
   }
   out += '</g>';

   if (!ehPct && tot > 0){
    const totLbl = tot >= 1000 ? (nf(tot / 1000, 2) + ' bi') : (nf(tot, tot >= 100 ? 0 : 1) + ' mi');
    const mostrarVal = nAnos <= 10 || anosTopoVal.has(r.ano) || j === 0 || j === nAnos - 1;
    if (mostrarVal){
     const isDest = r.ano === 2025 || j === nAnos - 1;
     out += '<text x="' + cx.toFixed(1) + '" y="' + Math.max(padT - 6, yPos(tot) - 6).toFixed(1) + '" text-anchor="middle" font-size="10" font-weight="' + (isDest ? '700' : '600') + '" fill="' + (isDest ? '#0C1530' : '#2B1D12') + '">' + totLbl + '</text>';
    }
   }

   const mostrarAno = nAnos <= 10 || anosRotuloX.has(r.ano) || j === 0 || j === nAnos - 1;
   if (mostrarAno){
    const isDest = r.ano === 2025 || j === nAnos - 1;
    out += '<text x="' + cx.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="12" font-weight="' + (isDest ? '700' : '600') + '" fill="' + (r.projetado ? '#00603F' : '#5E4B3C') + '">' + r.ano + '</text>';
   }
  });

  out += '<rect data-rl-hit x="' + padL + '" y="' + padT + '" width="' + plotW + '" height="' + plotH + '" fill="transparent" style="cursor:crosshair"/>';
  out += '</svg><div class="fp-tooltip" role="tooltip" hidden></div>';
  host.innerHTML = out;

  if (el('fpRlFundebNota')){
   const cotaHistPct = Number.isFinite(model?.cotaHist) ? pct(model.cotaHist, 1) : '—';
   el('fpRlFundebNota').textContent =
    'Decomposição das deduções do FUNDEB (CF art. 212-A, II, Lei 14.113/2020, EC 132/2023 e LC 227/2026): ' +
    'em 2019–2025 exibem-se os valores efetivamente deduzidos na DCA/SICONFI por receita (ICMS, FPM, IPVA, IPI-Exportação e ITR). ' +
    'Em 2026–2040, aplica-se retenção de 20% sobre FPM regular (22,5/25,5 da conta, excluídos os 3% adicionais de jul/set/dez), ITR, IPVA, IPI-Exportação, ' +
    'Cota-Parte do ICMS (até 2032), Cota-Parte do IBS Estadual após CGIBS (2027–2040) e sobre a fração vinculada ao ICMS histórico (' + cotaHistPct + ') do Fundo de Transição e do Seguro-Receita (2029–2040). ' +
    'Alterações feitas no Simulador de crescimento real logo abaixo recalculam este gráfico em tempo real.';
  }

  const svg = host.querySelector('svg');
  const tip = host.querySelector('.fp-tooltip');
  const band = svg?.querySelector('[data-rl-band]');
  if (!svg || !tip) return;

  const clientParaXY = ev => {
   try {
    const ctm = svg.getScreenCTM && svg.getScreenCTM();
    if (ctm && typeof DOMPoint !== 'undefined'){
     const pt = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(ctm.inverse());
     return { x: pt.x, y: pt.y };
    }
   } catch (_) {}
   const rect = svg.getBoundingClientRect();
   const scale = Math.min(rect.width / W, rect.height / H);
   if (!(scale > 0)) return { x: -1, y: -1 };
   return {
    x: (ev.clientX - rect.left - (rect.width - W * scale) / 2) / scale,
    y: (ev.clientY - rect.top - (rect.height - H * scale) / 2) / scale
   };
  };

  svg.onpointermove = ev => {
   const pt = clientParaXY(ev);
   const j = Math.floor((pt.x - padL) / stepX);
   if (j < 0 || j >= serie.length){
    tip.hidden = true;
    band?.setAttribute('visibility', 'hidden');
    svg.querySelectorAll('[data-rl-col]').forEach(g => g.classList.remove('fp-rl-bar-hover'));
    return;
   }
   const r = serie[j];
   const tot = totaisAno[j];
   const prevTot = j > 0 && serie[j - 1].ano === r.ano - 1 ? totaisAno[j - 1] : null;
   const yoy = (prevTot != null && prevTot > 0 && tot >= 0) ? (tot / prevTot - 1) : null;

   if (band){
    band.setAttribute('x', (padL + stepX * j + 1.5).toFixed(1));
    band.setAttribute('visibility', 'visible');
   }
   svg.querySelectorAll('[data-rl-col]').forEach(g => g.classList.toggle('fp-rl-bar-hover', Number(g.dataset.rlCol) === j));

   const sit = r.projetado ? 'Projeção' : 'Realizado';
   const itens = seriesUso
    .map(s => ({ ...s, val: Math.max(0, r.fundebDetalhe?.[s.key] || 0) }))
    .filter(it => it.val > 0.0005)
    .sort((a, b) => b.val - a.val);

   const linhasHtml = itens.length
    ? itens.map(it => {
       const sh = tot > 0 ? pct(it.val / tot, 1) : '—';
       return '<div><span><i style="background:' + it.cor + '"></i>' + escapeHTML(it.label) + ' (' + sh + ')</span><b>R$ ' + nf(it.val, 2) + ' mi</b></div>';
      }).join('')
    : '<div style="color:#E3D5BE">Sem deduções registradas neste ano.</div>';

   const yoyHtml = yoy != null
    ? '<div style="color:' + (yoy >= 0 ? '#E2F5EE' : '#FCECE8') + ';font-size:.75rem"><span>Variação vs. ' + serie[j - 1].ano + '</span><b>' + (yoy >= 0 ? '+' : '−') + pct(Math.abs(yoy), 1) + '</b></div>'
    : '';

   tip.innerHTML =
    '<strong>' + r.ano + ' (' + sit + ') · ' + escapeHTML(unid) + '</strong>' +
    '<div class="fp-rl-tip-sep-b" style="color:#FFFFFF"><span>Total Deduções FUNDEB</span><b>R$ ' + nf(tot, 2) + ' mi</b></div>' +
    linhasHtml +
    (yoyHtml ? '<div class="fp-rl-tip-sep">' + yoyHtml + '</div>' : '');

   tip.hidden = false;
   const box = host.getBoundingClientRect();
   const relX = ev.clientX - box.left;
   const left = relX + 18 + tip.offsetWidth <= box.width ? relX + 18 : Math.max(6, relX - 18 - tip.offsetWidth);
   tip.style.left = left.toFixed(0) + 'px';
  };

  svg.onpointerleave = () => {
   tip.hidden = true;
   band?.setAttribute('visibility', 'hidden');
   svg.querySelectorAll('[data-rl-col]').forEach(g => g.classList.remove('fp-rl-bar-hover'));
  };
 }

 function renderizarTabelaCagr(){
  const tbody = el('fpRlCagrBody');
  const tfoot = el('fpRlCagrFoot');
  const nota = el('fpRlCagrNota');
  if (!tbody) return;
  if (!ultimaSerie.length){
   tbody.innerHTML = '';
   if (tfoot) tfoot.innerHTML = '';
   if (nota) nota.textContent = '';
   return;
  }

  const ordem = el('fpRlCagrOrdem')?.value || 'codigo';
  sincronizarGrupoSeg('fpRlCagrOrdemSeg', 'rlOrdem', ordem);

  const row2022 = ultimaSerie.find(r => r.ano === 2022);
  const ultimo = ultimaSerie.at(-1);

  const linhas = CONTAS_BRUTAS.map(c => {
   const desc = ultimoDescPorNorm?.get(c.norm) || c.descPadrao;
   const met1925 = calcularMetricasCagr(ultimaSerie, r => r.detalheBruta?.[c.norm] || 0);
   const infoProj = ultimaInfoProjReal.get(c.norm);
   const v22 = row2022?.detalheBruta?.[c.norm] ?? 0;
   const vUlt = ultimo?.detalheBruta?.[c.norm] ?? 0;
   return { c, desc, met1925, infoProj, v22, vUlt };
  });

  if (ordem === 'proj' || ordem === 'cagr2225'){
   linhas.sort((a, b) => (b.infoProj?.taxa ?? -Infinity) - (a.infoProj?.taxa ?? -Infinity));
  } else if (ordem === 'cagr'){
   linhas.sort((a, b) => (b.met1925.cagr ?? -Infinity) - (a.met1925.cagr ?? -Infinity));
  } else if (ordem === 'valor'){
   linhas.sort((a, b) => (b.vUlt ?? -Infinity) - (a.vUlt ?? -Infinity));
  }

  const fmtSinalPct = v => v == null ? '—' : ((v > 0.00005 ? '+' : v < -0.00005 ? '−' : '') + pct(Math.abs(v)));

  tbody.innerHTML = linhas.map(({ c, desc, met1925, infoProj, v22, vUlt }) => {
   const grpPillCls = c.grupo === 'propria' ? 'is-gain' : 'is-blue';
   const cls19 = met1925.cagr == null ? 'is-neutral' : (met1925.cagr >= 0 ? 'is-gain' : 'is-terra');
   const per19 = (met1925.cagr != null && met1925.periodoParcial) ? '<span class="fp-cagr-per">' + met1925.anoIni + '–' + met1925.anoFim + '</span>' : '';

   const taxaProj = infoProj?.taxa;
   let celTaxaProj;
   if (c.norm === NORM_ISS || c.norm === NORM_ICMS){
    celTaxaProj = '<span class="fp-rl-pill is-blue">Aba Projeção</span><span class="fp-cagr-per">2026–2032 (zera 2033)</span>';
   } else if (infoProj?.ehExtincao2038){
    celTaxaProj = '<span class="fp-rl-pill is-terra">Zera em 2038</span><span class="fp-cagr-per">' + escapeHTML(infoProj.periodo || '') + '</span>';
   } else if (taxaProj != null && Number.isFinite(taxaProj)){
    const clsP = taxaProj >= 0 ? 'is-gain' : 'is-terra';
    celTaxaProj = '<span class="fp-rl-pill ' + clsP + '">' + fmtSinalPct(taxaProj) + ' a.a.</span><span class="fp-cagr-per">' + escapeHTML(infoProj.periodo || '') + '</span>';
   } else {
    celTaxaProj = '<span class="fp-rl-pill is-neutral">0,00% a.a.</span><span class="fp-cagr-per">' + escapeHTML(infoProj?.periodo || 'Base zerada') + '</span>';
   }

   const regraBadge = '<span class="fp-rl-pill ' + (infoProj?.badgeCls || 'is-gain') + '">' + escapeHTML(infoProj?.badge || 'CAGR 22–25') + '</span>';

   return '<tr data-rl-cagr-norm="' + c.norm + '" title="Clique para destacar ' + escapeHTML(c.curta) + ' no gráfico">' +
    '<td><span style="display:inline-flex;align-items:center;gap:6px"><i style="width:9px;height:9px;border-radius:50%;background:' + c.cor + ';display:inline-block;flex:none"></i><code>' + escapeHTML(c.cod) + '</code></span></td>' +
    '<td><strong>' + escapeHTML(c.curta) + '</strong> · <span style="color:#526775">' + escapeHTML(desc) + '</span></td>' +
    '<td><span class="fp-rl-pill ' + grpPillCls + '">' + (c.grupo === 'propria' ? 'Própria' : 'Transferência') + '</span></td>' +
    '<td>' + nf(v22) + '</td>' +
    '<td><strong>' + nf(vUlt) + '</strong></td>' +
    '<td>' + (met1925.cagr != null ? '<span class="fp-rl-pill ' + cls19 + '">' + fmtSinalPct(met1925.cagr) + ' a.a.</span>' + per19 : '—') + '</td>' +
    '<td class="col-liq">' + celTaxaProj + '</td>' +
    '<td>' + regraBadge + '</td>' +
   '</tr>';
  }).join('');

  if (tfoot){
   const metTot19 = calcularMetricasCagr(ultimaSerie, r => r.receitaBruta || 0);
   let baseNaoIbs = 0, proj2050NaoIbs = 0;
   for (const c of CONTAS_BRUTAS){
    if (c.norm === NORM_ISS || c.norm === NORM_ICMS) continue;
    const inf = ultimaInfoProjReal.get(c.norm);
    if (Number.isFinite(inf?.baseReal)) baseNaoIbs += inf.baseReal;
    const v50 = inf?.serieRealPorAno?.get(2050);
    if (Number.isFinite(v50)) proj2050NaoIbs += v50;
   }
   const cagrNaoIbs50 = (baseNaoIbs > 0 && proj2050NaoIbs > 0) ? (Math.pow(proj2050NaoIbs / baseNaoIbs, 1 / 25) - 1) : null;
   const tot19Cls = metTot19.cagr == null ? 'is-neutral' : (metTot19.cagr >= 0 ? 'is-gain' : 'is-terra');
   const totProjCls = cagrNaoIbs50 == null ? 'is-neutral' : (cagrNaoIbs50 >= 0 ? 'is-gain' : 'is-terra');
   tfoot.innerHTML = '<tr>' +
    '<td colspan="3">Total das 13 Receitas Brutas</td>' +
    '<td>' + (row2022 ? nf(row2022.receitaBruta) : '—') + '</td>' +
    '<td>' + (ultimo ? nf(ultimo.receitaBruta) : '—') + '</td>' +
    '<td>' + (metTot19.cagr != null ? '<span class="fp-rl-pill ' + tot19Cls + '">' + fmtSinalPct(metTot19.cagr) + ' a.a.</span>' : '—') + '</td>' +
    '<td class="col-liq">' + (cagrNaoIbs50 != null ? '<span class="fp-rl-pill ' + totProjCls + '">' + fmtSinalPct(cagrNaoIbs50) + ' a.a.</span><span class="fp-cagr-per">11 não-IBS (25–50)</span>' : '—') + '</td>' +
    '<td><span class="fp-rl-pill is-neutral">Modelo Calibrado + 4 IBS</span></td>' +
   '</tr>';
  }

  if (nota){
   const tipoTaxa = ultimoModoValor === 'real' ? 'real (corrigida pelo IPCA para dez/2026)' : 'nominal (a preços correntes)';
   nota.textContent = 'CAGR 19–25 exibida em base ' + tipoTaxa + '. A coluna "Taxa Proj. 2026+ (Real a.a.)" mostra a CAGR real efetiva de 2025 a 2050 sob o modelo calibrado de tendência amortecida (shrinkage + travas + convergência com meia-vida H): IPTU, Taxas, IPVA (0,6×19–25) e ITBI/ITR (base média 23–25) convergem ao crescimento populacional e de renda real; IRRF converge a mín(Folha DTP, Pop+0,9·Renda); FPM aplica faixas populacionais TCU (LC 62/89 + LC 198/23) + 0,85·Rec.Nac; IPI-Exportação aplica redutor de −50% em 2027 (EC 132/2023) + 0,60·Rec.Nac; LC 176/2020 zera em 2038; Contrib. Melhoria (média 21–25) e Rec. Agropecuária (média 23–25) evitam extrapolação exponencial; ISS e ICMS seguem a aba Projeção (2026–2032).';
  }
 }

 const cacheIndicadoresMdeAsps = new Map();

 async function carregarIndicadoresSaudeMde(codIbge){
  const cod7 = String(codIbge || '').replace(/\D/g, '').slice(0, 7);
  if (cod7.length !== 7) return new Map();
  if (cacheIndicadoresMdeAsps.has(cod7)) return cacheIndicadoresMdeAsps.get(cod7);

  let rows = [];
  const filtro = 'cod_ibge=like.' + encodeURIComponent(cod7 + '*') + '&ano=gte.2019&ano=lte.2025&order=ano.asc';
  try {
   rows = await consultarSupabase('indicadores_saude_mde', 'ano,bimestre,codigo_indicador,valor_percentual,valor_reais,fonte', filtro);
  } catch (err) {
   console.warn('[Equilíbrio Fiscal · MDE/ASPS] Falha ao consultar indicadores_saude_mde:', err?.message || err);
   rows = [];
  }

  const porAno = new Map();
  for (const r of (Array.isArray(rows) ? rows : [])){
   const ano = Number(r.ano);
   if (!Number.isFinite(ano)) continue;
   const bim = r.bimestre != null ? Number(r.bimestre) : 6;
   if (Number.isFinite(bim) && bim !== 6) continue;
   if (!porAno.has(ano)){
    porAno.set(ano, {
     mdePct: null,
     mdeValNom: null,
     aspsPct: null,
     aspsPctSiops: null,
     aspsValNom: null
    });
   }
   const entry = porAno.get(ano);
   const codInd = String(r.codigo_indicador || '').trim();
   const pctVal = (r.valor_percentual != null && Number.isFinite(Number(r.valor_percentual))) ? Number(r.valor_percentual) : null;
   const realVal = (r.valor_reais != null && Number.isFinite(Number(r.valor_reais))) ? Number(r.valor_reais) : null;

   if (codInd === 'MDE_PCT_APLICADO' && pctVal !== null){
    entry.mdePct = pctVal;
   } else if (codInd === 'MDE_VALOR_APURADO' && realVal !== null){
    entry.mdeValNom = realVal / 1e6;
   } else if (codInd === 'ASPS_PCT_APLICADO' && pctVal !== null){
    entry.aspsPct = pctVal;
   } else if (codInd === 'ASPS_VALOR_APURADO' && realVal !== null){
    entry.aspsValNom = realVal / 1e6;
   } else if (codInd === '3.2' && String(r.fonte || '').toUpperCase() === 'SIOPS' && pctVal !== null){
    entry.aspsPctSiops = pctVal;
   }
  }

  for (const [, entry] of porAno.entries()){
   if (entry.aspsPct === null && entry.aspsPctSiops !== null){
    entry.aspsPct = entry.aspsPctSiops;
   }
  }

  if (porAno.size > 0) cacheIndicadoresMdeAsps.set(cod7, porAno);
  return porAno;
 }

 function renderizarGraficoBaseLrf(cfg, serie, modoValor){
  const host = el(cfg.containerId);
  const tbody = el(cfg.tbodyId);
  const tfoot = el(cfg.tfootId);
  const nota = el(cfg.notaId);
  const anEl = el(cfg.analiseId);
  if (!host) return;

  const unid = modoValor === 'real' ? 'R$ mi · dez/2026' : 'R$ mi · nominal';
  if (el(cfg.subId)){
   el(cfg.subId).textContent = 'Soma das ' + cfg.contas.length + ' contas líquidas de outras deduções · SICONFI/DCA (2019–2025 · ' + unid + ')';
  }

  const ANOS_BASE = [2019, 2020, 2021, 2022, 2023, 2024, 2025];
  const porAno = new Map((serie || []).map(r => [r.ano, r]));
  const indMap = cfg.indMap instanceof Map ? cfg.indMap : new Map();
  const indKey = cfg.indKey || 'mde';
  const dados = ANOS_BASE.map(ano => {
   const r = porAno.get(ano);
   const ind = indMap.get(ano) || null;
   const pctAplicado = ind ? (indKey === 'asps' ? ind.aspsPct : ind.mdePct) : null;
   const valAplicado = ind ? (indKey === 'asps' ? ind.aspsVal : ind.mdeVal) : null;
   if (!r) return { ano, proprios: 0, transf: 0, total: 0, deducoes: 0, detalhe: {}, pctAplicado, valAplicado, tem: false };
   const proprios = Math.max(0, r[cfg.propField] || 0);
   const transf = Math.max(0, r[cfg.transfField] || 0);
   const total = proprios + transf;
   const deducoes = Math.max(0, r[cfg.dedField] || 0);
   return { ano, proprios, transf, total, deducoes, detalhe: r[cfg.detField] || {}, pctAplicado, valAplicado, tem: total > 0 };
  });

  if (!dados.some(d => d.tem)){
   host.innerHTML = '<p class="fp-sf-empty">Sem registros das ' + cfg.contas.length + ' contas de impostos para ' + cfg.areaLower + ' (2019–2025) para este município.</p>';
   if (tbody) tbody.innerHTML = '';
   if (tfoot) tfoot.innerHTML = '';
   if (nota) nota.textContent = '';
   if (anEl) anEl.innerHTML = '<p>Sem registros suficientes das ' + cfg.contas.length + ' contas de impostos no SICONFI (2019–2025) para gerar a leitura analítica deste município.</p>';
   return;
  }

  const maxVal = Math.max(0.01, ...dados.map(d => d.total));
  const bruto = maxVal / 4;
  const ordem = Math.pow(10, Math.floor(Math.log10(bruto || 1)));
  const passo = ([1, 2, 2.5, 5, 10].find(m => m * ordem >= bruto) ?? 10) * ordem;
  const maxY = Math.max(passo, Math.ceil((maxVal * 1.08) / passo) * passo);

  const temPct = dados.some(d => d.pctAplicado != null && Number.isFinite(d.pctAplicado));
  const minConstPct = (cfg.minPct || 0.25) * 100;
  const maxPctRaw = Math.max(minConstPct * 1.35, ...dados.map(d => (d.pctAplicado != null && Number.isFinite(d.pctAplicado)) ? d.pctAplicado : 0));
  const passoPct = maxPctRaw > 50 ? 20 : 10;
  const maxPctY = Math.max(passoPct * 2, Math.ceil((maxPctRaw * 1.1) / passoPct) * passoPct);

  const W = 540, H = 264, padL = 54, padR = temPct ? 44 : 16, padT = 24, padB = 32;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const yPos = v => padT + plotH - (v / maxY) * plotH;
  const yPctPos = p => padT + plotH - (p / maxPctY) * plotH;
  const stepX = plotW / dados.length;
  const barW = Math.min(42, Math.max(16, stepX * 0.52));
  const fmtCurto = v => v >= 1000 ? (nf(v / 1000, 2) + ' bi') : nf(v, v >= 100 ? 0 : 1);

  let defs = '<defs>';
  dados.forEach((d, j) => {
   const cx = padL + stepX * (j + 0.5);
   const xBar = cx - barW / 2;
   const dClip = pathTopoArredondado(xBar, yPos(d.total), yPos(0), barW, 5);
   defs += '<clipPath id="' + cfg.clipPrefix + j + '"><path d="' + dClip + '"/></clipPath>';
  });
  defs += '</defs>';

  let out = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + escapeHTML(cfg.ariaLabel) + '">' + defs +
   '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="transparent"/>';

  for (let v = 0; v <= maxY + passo * 0.001; v += passo){
   const yy = yPos(v);
   const isZero = Math.abs(v) < 1e-6;
   out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="' + (isZero ? '#E3D5BE' : '#E3D5BE') + '" stroke-width="' + (isZero ? '1.2' : '1') + '"/>';
   const lblY = isZero ? '0' : (v >= 10000 ? (nf(v / 1000, 1) + ' bi') : nf(v, v >= 100 ? 0 : 1));
   out += '<text x="' + (padL - 9) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end" font-size="12" fill="#5E4B3C">' + lblY + '</text>';
  }

  out += '<rect data-lrf-band x="0" y="' + padT + '" width="' + Math.max(20, stepX - 6).toFixed(1) + '" height="' + plotH + '" rx="6" fill="#E2F5EE" fill-opacity="0.65" visibility="hidden"/>';

  dados.forEach((d, j) => {
   const cx = padL + stepX * (j + 0.5);
   const xBar = cx - barW / 2;
   const yBase = yPos(0);
   const yTopProp = yPos(d.proprios);
   const hProp = Math.max(0, yBase - yTopProp);
   const yTopTot = yPos(d.total);
   const hTransf = Math.max(0, yTopProp - yTopTot);

   if (d.tem){
    out += '<g data-lrf-col="' + j + '" clip-path="url(#' + cfg.clipPrefix + j + ')">';
    if (hProp > 0){
     out += '<rect x="' + xBar.toFixed(1) + '" y="' + yTopProp.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + hProp.toFixed(1) + '" fill="' + COR_LIQUIDO + '"/>';
    }
    if (hTransf > 0){
     out += '<rect x="' + xBar.toFixed(1) + '" y="' + yTopTot.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + hTransf.toFixed(1) + '" fill="#C48B58"/>';
    }
    if (hProp > 0 && hTransf > 0){
     out += '<line x1="' + xBar.toFixed(1) + '" x2="' + (xBar + barW).toFixed(1) + '" y1="' + yTopProp.toFixed(1) + '" y2="' + yTopProp.toFixed(1) + '" stroke="#FFFFFF" stroke-opacity="0.65" stroke-width="1"/>';
    }
    out += '</g>';
    out += '<text x="' + cx.toFixed(1) + '" y="' + Math.max(13, yTopTot - 6).toFixed(1) + '" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0C1530">' + fmtCurto(d.total) + '</text>';
   }

   out += '<text x="' + cx.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="12" font-weight="' + (j === dados.length - 1 ? '700' : '600') + '" fill="#5E4B3C">' + d.ano + '</text>';
  });

  if (temPct){
   for (let p = 0; p <= maxPctY + passoPct * 0.001; p += passoPct){
    const yp = yPctPos(p);
    out += '<text x="' + (W - padR + 7) + '" y="' + (yp + 4).toFixed(1) + '" text-anchor="start" font-size="11" fill="#0C1530">' + nf(p, 0) + '%</text>';
   }
   const yMin = yPctPos(minConstPct);
   out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yMin.toFixed(1) + '" y2="' + yMin.toFixed(1) + '" stroke="#D94624" stroke-width="1.4" stroke-dasharray="4 3" stroke-opacity="0.9"/>';
   out += '<text x="' + (W - padR - 4) + '" y="' + Math.max(padT + 10, yMin - 4).toFixed(1) + '" text-anchor="end" font-size="9.5" font-weight="700" fill="#D94624">Mín. ' + nf(minConstPct, 0) + '%</text>';

   const pts = [];
   dados.forEach((d, j) => {
    if (d.pctAplicado != null && Number.isFinite(d.pctAplicado)){
     const cx = padL + stepX * (j + 0.5);
     pts.push({ x: cx, y: yPctPos(d.pctAplicado), pct: d.pctAplicado, ano: d.ano });
    }
   });
   if (pts.length > 1){
    const dPath = pts.map((pt, idx) => (idx === 0 ? 'M' : 'L') + pt.x.toFixed(1) + ' ' + pt.y.toFixed(1)).join(' ');
    out += '<path d="' + dPath + '" fill="none" stroke="#0C1530" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>';
   }
   pts.forEach(pt => {
    const abaixoMin = pt.pct < minConstPct;
    const fillCor = abaixoMin ? '#D94624' : '#0C1530';
    out += '<circle cx="' + pt.x.toFixed(1) + '" cy="' + pt.y.toFixed(1) + '" r="3.6" fill="' + fillCor + '" stroke="#FFFFFF" stroke-width="1.3"/>';
    out += '<text x="' + pt.x.toFixed(1) + '" y="' + Math.max(padT + 9, pt.y - 6).toFixed(1) + '" text-anchor="middle" font-size="9.5" font-weight="700" fill="' + (abaixoMin ? '#D94624' : '#0C1530') + '">' + nf(pt.pct, 1) + '%</text>';
   });
  }

  out += '<rect x="' + padL + '" y="' + padT + '" width="' + plotW + '" height="' + plotH + '" fill="transparent" style="cursor:crosshair"/>';
  out += '</svg><div class="fp-tooltip" role="tooltip" hidden></div>';
  host.innerHTML = out;

  const svg = host.querySelector('svg');
  const tip = host.querySelector('.fp-tooltip');
  const band = svg?.querySelector('[data-lrf-band]');
  if (svg && tip){
   const clientParaX = ev => {
    try {
     const ctm = svg.getScreenCTM && svg.getScreenCTM();
     if (ctm && typeof DOMPoint !== 'undefined') return new DOMPoint(ev.clientX, ev.clientY).matrixTransform(ctm.inverse()).x;
    } catch (_) {}
    const rect = svg.getBoundingClientRect();
    const scale = Math.min(rect.width / W, rect.height / H);
    return scale > 0 ? (ev.clientX - rect.left - (rect.width - W * scale) / 2) / scale : -1;
   };

   svg.onpointermove = ev => {
    const j = Math.floor((clientParaX(ev) - padL) / stepX);
    if (j < 0 || j >= dados.length || !dados[j].tem){
     tip.hidden = true;
     band?.setAttribute('visibility', 'hidden');
     svg.querySelectorAll('[data-lrf-col]').forEach(g => g.classList.remove('fp-rl-bar-hover'));
     return;
    }
    const d = dados[j];
    const prev = j > 0 && dados[j - 1].tem ? dados[j - 1] : null;
    const yoy = (prev && prev.total > 0) ? (d.total / prev.total - 1) : null;
    const pProp = d.total > 0 ? (d.proprios / d.total) : 0;
    const pTransf = d.total > 0 ? (d.transf / d.total) : 0;
    const minVal = d.total * cfg.minPct;

    if (band){
     band.setAttribute('x', (padL + stepX * j + 3).toFixed(1));
     band.setAttribute('visibility', 'visible');
    }
    svg.querySelectorAll('[data-lrf-col]').forEach(g => g.classList.toggle('fp-rl-bar-hover', Number(g.dataset.lrfCol) === j));

    const maiores = cfg.contas
     .map(ct => ({ curta: ct.curta, val: d.detalhe[ct.norm] || 0 }))
     .filter(x => x.val > 0.005)
     .sort((a, b) => b.val - a.val)
     .slice(0, 5);

    const maioresHtml = maiores.length
     ? '<div class="fp-rl-tip-sep" style="color:#5E4B3C;font-size:.71rem"><span>Principais receitas no ano</span><b>R$ mi</b></div>' +
       maiores.map(m => '<div style="color:#E3D5BE;font-size:.74rem"><span>' + escapeHTML(m.curta) + '</span><b>' + nf(m.val) + '</b></div>').join('')
     : '';

    const yoyHtml = yoy != null
     ? '<div><span>Variação vs. ' + prev.ano + '</span><b style="color:' + (yoy >= 0 ? '#E2F5EE' : '#FCECE8') + '">' + (yoy >= 0 ? '+' : '−') + pct(Math.abs(yoy), 1) + '</b></div>'
     : '';

    const dedHtml = d.deducoes > 0.005
     ? '<div style="color:#FCECE8;font-size:.74rem"><span>Outras deduções já abatidas</span><b>− R$ ' + nf(d.deducoes) + ' mi</b></div>'
     : '';

    const pctTxtTip = (d.pctAplicado != null && Number.isFinite(d.pctAplicado)) ? (nf(d.pctAplicado, 2) + '%') : '—';
    const acimaMin = (d.pctAplicado != null && Number.isFinite(d.pctAplicado)) ? (d.pctAplicado >= minConstPct) : null;
    const pctCorTip = acimaMin === null ? '#E3D5BE' : (acimaMin ? '#E2F5EE' : '#FCECE8');
    const valApurHtml = (d.valAplicado != null && Number.isFinite(d.valAplicado))
     ? '<div><span>Despesa Apurada (RREO A14)</span><b>R$ ' + nf(d.valAplicado) + ' mi</b></div>'
     : '';

    tip.innerHTML =
     '<strong>' + d.ano + ' · ' + escapeHTML(cfg.tipTitulo) + ' (' + escapeHTML(unid) + ')</strong>' +
     '<div><span><i style="background:#FFFFFF"></i>Total Líquido (' + cfg.contas.length + ' contas)</span><b>R$ ' + nf(d.total) + ' mi</b></div>' +
     yoyHtml +
     '<div><span><i style="background:' + COR_LIQUIDO + '"></i>Impostos Próprios (' + pct(pProp, 1) + ')</span><b>R$ ' + nf(d.proprios) + ' mi</b></div>' +
     '<div><span><i style="background:#C48B58"></i>Transferências (' + pct(pTransf, 1) + ')</span><b>R$ ' + nf(d.transf) + ' mi</b></div>' +
     dedHtml +
     '<div class="fp-rl-tip-sep" style="color:#E2F5EE"><span>' + escapeHTML(cfg.minLabel) + '</span><b>R$ ' + nf(minVal) + ' mi</b></div>' +
     (d.pctAplicado != null ? '<div style="color:' + pctCorTip + '"><span>% Aplicado Oficial (Mín. ' + nf(minConstPct, 0) + '%)</span><b>' + pctTxtTip + (acimaMin ? ' ✓' : ' !') + '</b></div>' : '') +
     valApurHtml +
     maioresHtml;

    tip.hidden = false;
    const box = host.getBoundingClientRect();
    const relX = ev.clientX - box.left;
    const left = relX + 18 + tip.offsetWidth <= box.width ? relX + 18 : Math.max(6, relX - 18 - tip.offsetWidth);
    tip.style.left = left.toFixed(0) + 'px';
   };

   svg.onpointerleave = () => {
    tip.hidden = true;
    band?.setAttribute('visibility', 'hidden');
    svg.querySelectorAll('[data-lrf-col]').forEach(g => g.classList.remove('fp-rl-bar-hover'));
   };
  }

  // Tabela de conferência das contas dentro do <details>
  if (tbody){
   tbody.innerHTML = cfg.contas.map(ct => {
    const desc = ultimoDescPorNorm?.get(ct.norm) || ct.descPadrao;
    const cols = dados.map(d => {
     const v = d.detalhe[ct.norm] || 0;
     return '<td>' + (v > 0.0005 ? nf(v) : '—') + '</td>';
    }).join('');
    return '<tr><td>' + escapeHTML(ct.cod) + '</td><td><strong>' + escapeHTML(ct.curta) + '</strong> · <span style="color:#526775">' + escapeHTML(desc) + '</span></td>' + cols + '</tr>';
   }).join('');
  }
  if (tfoot){
   const totCols = dados.map(d => '<td>' + (d.tem ? nf(d.total) : '—') + '</td>').join('');
   const minCols = dados.map(d => '<td>' + (d.tem ? nf(d.total * cfg.minPct) : '—') + '</td>').join('');
   tfoot.innerHTML =
    '<tr><td colspan="2">' + escapeHTML(cfg.footTotalLabel) + '</td>' + totCols + '</tr>' +
    '<tr class="is-mde-min"><td colspan="2">' + escapeHTML(cfg.footMinLabel) + '</td>' + minCols + '</tr>';
  }
  if (nota){
   const tipoTxt = modoValor === 'real' ? 'em R$ milhões de dez/2026 (corrigidos pelo IPCA)' : 'em R$ milhões nominais correntes';
   const codsTxt = cfg.contas.map(c => c.cod).join(', ');
   nota.textContent = 'Valores realizados líquidos de Outras Deduções (sem deduzir FUNDEB · SICONFI/STN · DCA Anexo I-C, 2019–2025) ' + tipoTxt + ' das ' + cfg.contas.length + ' contas: ' + codsTxt + '. ' + cfg.notaExtra;
  }
  if (anEl){
   const validos = dados.filter(d => d.tem);
   const prim = validos[0];
   const ult = validos.at(-1);
   const varAcum = (prim && ult && prim.ano !== ult.ano && prim.total > 0) ? (ult.total / prim.total - 1) : null;
   const shareProp = ult.total > 0 ? (ult.proprios / ult.total) : 0;
   const shareTransf = ult.total > 0 ? (ult.transf / ult.total) : 0;
   const minVal = ult.total * cfg.minPct;
   const top2 = cfg.contas
    .map(ct => ({ nome: ct.curta, v: ult.detalhe[ct.norm] || 0 }))
    .filter(x => x.v > 0.005)
    .sort((a, b) => b.v - a.v)
    .slice(0, 2);
   const varTxt = varAcum == null ? ''
    : (', com variação ' + (modoValor === 'real' ? 'real' : 'nominal') + ' de <span class="' + (varAcum >= 0 ? 'fp-an-gain' : 'fp-an-warn') + '">' + (varAcum >= 0 ? '+' : '−') + pct(Math.abs(varAcum), 1) + '</span> frente a ' + prim.ano);
   const topTxt = top2.length === 2
    ? (' As duas principais fontes são ' + escapeHTML(top2[0].nome) + ' e ' + escapeHTML(top2[1].nome) + '.')
    : '';
   const depTxt = shareTransf >= 0.65 ? cfg.depTransfTxt : cfg.depPropTxt;
   const ultComPct = [...validos].reverse().find(d => d.pctAplicado != null && Number.isFinite(d.pctAplicado));
   const cumprTxt = ultComPct
    ? (' No RREO (Anexo 14), o percentual aplicado em ' + ultComPct.ano + ' foi de <span class="' + (ultComPct.pctAplicado >= minConstPct ? 'fp-an-gain' : 'fp-an-warn') + '">' + nf(ultComPct.pctAplicado, 2) + '%</span>' + (ultComPct.valAplicado != null ? ' (R$ ' + nf(ultComPct.valAplicado) + ' mi)' : '') + (ultComPct.pctAplicado >= minConstPct ? ', acima do mínimo de ' + nf(minConstPct, 0) + '%.' : ', abaixo do mínimo de ' + nf(minConstPct, 0) + '%.'))
    : '';

   anEl.innerHTML =
    '<p>Em ' + ult.ano + ', ' + cfg.sujeito + ' somou <span class="fp-an-hi">R$ ' + nf(ult.total) + ' mi</span> (já descontadas outras deduções, sem dedução do FUNDEB)' + varTxt + '. Impostos próprios responderam por ' + pct(shareProp, 1) + ' e transferências por ' + pct(shareTransf, 1) + '.' + topTxt + '</p>' +
    '<p>Esse patamar estabelece ' + cfg.minTexto + ' de <span class="fp-an-gain">R$ ' + nf(minVal) + ' mi</span> em ' + ult.ano + '.' + cumprTxt + ' ' + depTxt + '</p>';
  }
 }

 // Constrói a série projetada (2026–2040, em R$ mi dez/2026) das contas MDE (FPM unificado) + 4 parcelas do IBS (CF art. 212 · EC 132/2023)
 function construirProjecaoEducacao2026_2040(serieNominal){
  const ehBase = !ehCenarioProjetado();
  const cenInflProj = obterCenarioInflacaoProjetada();
  const cenRealProj = { ...cenInflProj, modo: 'real' };
  const cenarioModel = model?.cenario || { modo: 'real' };
  const annualMap = new Map((model?.annual || []).map(r => [r.y, r]));
  const popMap = (typeof populacaoDoMunicipio === 'function' && cenarioModel.categoria === 'base')
   ? populacaoDoMunicipio(municipio, modoPopulacaoAtivo())
   : populacaoAnual;

  const lerRealModel = (ano, campo) => {
   const row = annualMap.get(ano);
   const raw = row?.[campo];
   if (!Number.isFinite(raw) || raw <= 0) return 0;
   const fatorParaReal = fatorMonetario(ano, { ...cenarioModel, modo: 'real' }) / fatorMonetario(ano, cenarioModel);
   return raw * fatorParaReal;
  };

  // Consolida FPM Cota Mensal (17115110) + FPM Cotas Extras (17115120) em FPM unificado (17115100)
  const serieRealMde = (serieNominal || []).map(r => {
   const f = fatorMonetario(r.ano, cenRealProj);
   const det = {};
   for (const ct of CONTAS_EDU_GRAF){
    if (ct.norm === '17115100'){
     det[ct.norm] = Math.max(0, ((r.detalheMde?.['17115110'] || 0) + (r.detalheMde?.['17115120'] || 0)) * f);
    } else {
     det[ct.norm] = Math.max(0, (r.detalheMde?.[ct.norm] || 0) * f);
    }
   }
   return { ano: r.ano, detalheMde: det };
  });
  const porAnoReal = new Map(serieRealMde.map(r => [r.ano, r]));

  const MAPA_INFO_BRUTA = {
   '11125000': NORM_IPTU,
   '11125300': NORM_ITBI,
   '11130300': NORM_IRRF,
   '17115100': NORM_FPM,
   '17215100': NORM_IPVA,
   '17215200': NORM_IPI_EXP,
   '17115200': NORM_ITR
  };

  const span15 = ANO_EDU_FIM - ANO_FIM;
  const taxasMap = new Map();
  const seriesPadraoPorNorm = new Map();
  const seriesAtivasPorNorm = new Map();

  // Proporção histórica ISSQN vs. Adicional ISS (FCP) para distribuir o ISS do Cenário Base
  const v25Iss = porAnoReal.get(2025)?.detalheMde?.['11145110'] ?? porAnoReal.get(2024)?.detalheMde?.['11145110'] ?? 0;
  const v25Fcp = porAnoReal.get(2025)?.detalheMde?.['11145120'] ?? porAnoReal.get(2024)?.detalheMde?.['11145120'] ?? 0;
  const somaIssHist = v25Iss + v25Fcp;

  for (const ct of CONTAS_EDU_GRAF){
   const v25 = porAnoReal.get(2025)?.detalheMde?.[ct.norm] ?? 0;
   const v24 = porAnoReal.get(2024)?.detalheMde?.[ct.norm] ?? 0;
   const baseReal = v25 > 0 ? v25 : (v24 > 0 ? v24 : 0);

   const seriePad = new Map();
   const serieAtv = new Map();
   let taxaPadrao40 = 0;
   let origemTaxa = 'Sem base';

   if (ct.norm === '11145110' || ct.norm === '11145120'){
    // ISSQN e Adicional ISS (FCP): seguem a trajetória de ISS da aba Projeção (redução 2029–2032 e extinção em 2033)
    const iss25 = lerRealModel(2025, 'iss');
    const shareSub = somaIssHist > 0 ? (ct.norm === '11145110' ? (v25Iss / somaIssHist) : (v25Fcp / somaIssHist)) : (ct.norm === '11145110' ? 1 : 0);
    for (let ano = 2026; ano <= ANO_EDU_FIM; ano++){
     let v = 0;
     if (ano <= 2032){
      const issAno = lerRealModel(ano, 'iss');
      if (ehBase){
       v = issAno * shareSub;
      } else if (baseReal > 0){
       if (iss25 > 0){
        v = baseReal * (issAno / iss25);
       } else {
        const g2728 = (Number.isFinite(cenInflProj.iss) ? cenInflProj.iss : 4) / 100;
        const g29plus = taxaRealNacional(ano, cenInflProj) / 100;
        const mult = ano <= 2028 ? Math.pow(1 + g2728, ano - 2025) : (Math.pow(1 + g2728, 3) * Math.pow(1 + g29plus, ano - 2028));
        const fatTrans = ano <= 2028 ? 1 : (1 - 0.10 * (ano - 2028));
        v = baseReal * mult * Math.max(0, fatTrans);
       }
      }
     }
     seriePad.set(ano, Math.max(0, v));
     serieAtv.set(ano, Math.max(0, v));
    }
    origemTaxa = ehBase ? 'Cenário Base · ISS (zera 2033)' : 'Aba Projeção · ISS (zera 2033)';
   } else if (ct.norm === '17215000'){
    // Cota-Parte ICMS: segue a trajetória de ICMS da aba Projeção (redução 2029–2032 e extinção em 2033)
    const icms25 = lerRealModel(2025, 'icms');
    for (let ano = 2026; ano <= ANO_EDU_FIM; ano++){
     let v = 0;
     if (ano <= 2032){
      const icmsAno = lerRealModel(ano, 'icms');
      if (ehBase){
       v = icmsAno;
      } else if (baseReal > 0){
       if (icms25 > 0){
        v = baseReal * (icmsAno / icms25);
       } else {
        const g2728 = (Number.isFinite(cenInflProj.icms) ? cenInflProj.icms : 2.5) / 100;
        const g29plus = taxaRealNacional(ano, cenInflProj) / 100;
        const mult = ano <= 2028 ? Math.pow(1 + g2728, ano - 2025) : (Math.pow(1 + g2728, 3) * Math.pow(1 + g29plus, ano - 2028));
        const fatTrans = ano <= 2028 ? 1 : (1 - 0.10 * (ano - 2028));
        v = baseReal * mult * Math.max(0, fatTrans);
       }
      }
     }
     seriePad.set(ano, Math.max(0, v));
     serieAtv.set(ano, Math.max(0, v));
    }
    origemTaxa = ehBase ? 'Cenário Base · ICMS (zera 2033)' : 'Aba Projeção · ICMS (zera 2033)';
   } else if (baseReal > 0){
    if (ehBase){
     // Cenário Base: congela todas as receitas permanentes a partir de 2026 (0% inflação, 0% crescimento real)
     for (let ano = 2026; ano <= ANO_EDU_FIM; ano++){
      seriePad.set(ano, baseReal);
      serieAtv.set(ano, baseReal);
     }
     taxaPadrao40 = 0;
     origemTaxa = 'Cenário Base (congelado · 0% real)';
    } else {
     // Cenário Projetado: contas permanentes (IPTU, ITBI, IRRF, FPM, IPVA, IPI-Exp, ITR, IOF-Ouro, Transf. Estados/União)
     const brutaNorm = MAPA_INFO_BRUTA[ct.norm];
     const infoBruta = brutaNorm ? ultimaInfoProjReal.get(brutaNorm) : null;
     if (infoBruta && infoBruta.baseReal > 0 && infoBruta.serieRealPorAno){
      const escala = baseReal / infoBruta.baseReal;
      for (let ano = 2026; ano <= ANO_EDU_FIM; ano++){
       const vb = infoBruta.serieRealPorAno.get(ano) ?? 0;
       seriePad.set(ano, Math.max(0, vb * escala));
      }
      origemTaxa = infoBruta.rotuloCurto || 'Modelo calibrado';
     } else {
      const met = calcularMetricasCagr(serieRealMde, r => r.detalheMde[ct.norm] || 0, 2019, 2025);
      const gObs = Number.isFinite(met.cagr) ? met.cagr : 0.025;
      const gIni = clampNum(0.35 * gObs + 0.65 * 0.025, -0.05, 0.08);
      let val = baseReal;
      for (let ano = 2026; ano <= ANO_EDU_FIM; ano++){
       const dt = ano - ANO_FIM;
       const m = obterMacroAnualProj(ano, cenInflProj, popMap);
       const gLp = Math.max(0, 0.50 * m.gNac);
       const gt = gLp + (gIni - gLp) * Math.pow(0.5, dt / 5);
       val = Math.max(0, val * (1 + gt));
       seriePad.set(ano, val);
      }
      origemTaxa = 'Conv. 19–25 (H=5a)';
     }

     const v40Pad = seriePad.get(ANO_EDU_FIM) ?? 0;
     taxaPadrao40 = (baseReal > 0 && v40Pad > 0) ? (Math.pow(v40Pad / baseReal, 1 / span15) - 1) : 0;
     taxaPadrao40 = Math.round(taxaPadrao40 * 1000) / 1000;

     if (eduSimOverrides.has(ct.norm)){
      const gSim = eduSimOverrides.get(ct.norm);
      const fatorAnual = (1 + taxaPadrao40 > 0.01) ? ((1 + gSim) / (1 + taxaPadrao40)) : null;
      for (let ano = 2026; ano <= ANO_EDU_FIM; ano++){
       const vp = seriePad.get(ano) ?? 0;
       if (fatorAnual != null){
        serieAtv.set(ano, Math.max(0, vp * Math.pow(fatorAnual, ano - ANO_FIM)));
       } else {
        serieAtv.set(ano, Math.max(0, baseReal * Math.pow(1 + gSim, ano - ANO_FIM)));
       }
      }
     } else {
      for (let ano = 2026; ano <= ANO_EDU_FIM; ano++){
       serieAtv.set(ano, seriePad.get(ano) ?? 0);
      }
     }
    }
   } else {
    for (let ano = 2026; ano <= ANO_EDU_FIM; ano++){
     seriePad.set(ano, 0);
     serieAtv.set(ano, 0);
    }
   }

   taxasMap.set(ct.norm, { taxaPadrao: taxaPadrao40, baseReal, origemTaxa });
   seriesPadraoPorNorm.set(ct.norm, seriePad);
   seriesAtivasPorNorm.set(ct.norm, serieAtv);
  }

  // 4 parcelas do IBS que compõem a base constitucional da Educação (CF art. 212 · EC 132/2023) a partir de 2027
  for (const ctIbs of CONTAS_MDE_IBS){
   const sIbs = new Map();
   for (let ano = 2026; ano <= ANO_EDU_FIM; ano++){
    sIbs.set(ano, ano < 2027 ? 0 : lerRealModel(ano, ctIbs.projCampo));
   }
   seriesPadraoPorNorm.set(ctIbs.norm, sIbs);
   seriesAtivasPorNorm.set(ctIbs.norm, sIbs);
  }

  eduSimTaxasPadrao = taxasMap;
  return { taxasMap, seriesPadraoPorNorm, seriesAtivasPorNorm, cenInflProj, ehBase };
 }

 function montarLinhaSimEducacao(norm){
  const ct = CONTAS_EDU_GRAF.find(c => c.norm === norm);
  if (!ct) return '';
  const pad = eduSimTaxasPadrao.get(norm) || { taxaPadrao: 0, baseReal: 0, origemTaxa: 'Sem base' };
  const semBase = !(pad.baseReal > 0.0005);
  const mod = !semBase && eduSimOverrides.has(norm);
  const taxaAtiva = mod ? eduSimOverrides.get(norm) : pad.taxaPadrao;
  const baseTxt = semBase ? 'sem base' : ('R$ ' + nf(pad.baseReal, pad.baseReal >= 100 ? 0 : 1) + ' mi');
  const nomeCurto = ct.curta
   .replace('Cota-Parte ', '')
   .replace('Transf. Estados (1.7.2.9.53)', 'Transf. Est. (53)')
   .replace('Transf. União (1.7.1.9.61)', 'Transf. União (61)');
  const tipTitle = ct.cod + ' · ' + ct.curta + ' · Base 2025: ' + baseTxt + ' · Padrão 2026–2040: ' + formatarTaxaInput(pad.taxaPadrao) + '% a.a. (' + pad.origemTaxa + ')';
  return '<div class="fp-rl-sim-row' + (mod ? ' is-modified' : '') + (semBase ? ' is-disabled' : '') + '" data-edu-sim-card="' + norm + '" title="' + escapeHTML(tipTitle) + '">' +
   '<div class="fp-rl-sim-name-col">' +
    '<i class="fp-rl-sim-dot" style="background:' + ct.cor + '" aria-hidden="true"></i>' +
    '<span class="fp-rl-sim-lbl">' + escapeHTML(nomeCurto) + '</span>' +
    '<span class="fp-rl-sim-base">' + escapeHTML(baseTxt) + '</span>' +
   '</div>' +
   '<div class="fp-rl-sim-stepper">' +
    '<button type="button" class="fp-rl-sim-step" data-edu-step="-0.5" data-edu-key="' + norm + '"' + (semBase ? ' disabled' : '') + ' aria-label="Reduzir crescimento real de ' + escapeHTML(ct.curta) + ' em 0,5 p.p.">−</button>' +
    '<span class="fp-rl-sim-val-wrap">' +
     '<input type="text" inputmode="decimal" class="fp-rl-sim-input" data-edu-key="' + norm + '" value="' + escapeHTML(semBase ? '0,0' : formatarTaxaInput(taxaAtiva)) + '"' + (semBase ? ' disabled' : '') + ' aria-label="Crescimento real anual 2026–2040 de ' + escapeHTML(ct.curta) + ' em %">' +
     '<span class="fp-rl-sim-pct" aria-hidden="true">%</span>' +
    '</span>' +
    '<button type="button" class="fp-rl-sim-step" data-edu-step="0.5" data-edu-key="' + norm + '"' + (semBase ? ' disabled' : '') + ' aria-label="Aumentar crescimento real de ' + escapeHTML(ct.curta) + ' em 0,5 p.p.">+</button>' +
   '</div>' +
  '</div>';
 }

 function fecharModalSimEducacao(){
  const modal = el('fpRlEduSimModal');
  if (modal) modal.classList.remove('open');
  const link = el('fpRlEduSimOpenLink');
  if (link) link.setAttribute('aria-expanded', 'false');
 }

 function abrirModalSimEducacao(){
  const modal = el('fpRlEduSimModal');
  if (!modal || !ehCenarioProjetado()) return;
  modal.classList.add('open');
  const link = el('fpRlEduSimOpenLink');
  if (link) link.setAttribute('aria-expanded', 'true');
  const card = el('fpRlEduSimulador');
  if (card && card.classList.contains('is-dragged')){
   const r = card.getBoundingClientRect();
   const maxL = Math.max(8, window.innerWidth - r.width - 8);
   const maxT = Math.max(8, window.innerHeight - 52);
   card.style.left = Math.max(8, Math.min(maxL, r.left)) + 'px';
   card.style.top = Math.max(8, Math.min(maxT, r.top)) + 'px';
  }
 }

 function fecharModalTabelaEducacao(){
  const modal = el('fpRlEduTblModal');
  if (modal) modal.classList.remove('open');
  const link = el('fpRlEduTblOpenLink');
  if (link) link.setAttribute('aria-expanded', 'false');
 }

 function abrirModalTabelaEducacao(){
  const modal = el('fpRlEduTblModal');
  if (!modal) return;
  modal.classList.add('open');
  const link = el('fpRlEduTblOpenLink');
  if (link) link.setAttribute('aria-expanded', 'true');
  const card = el('fpRlEduTblCard');
  if (card && card.classList.contains('is-dragged')){
   const r = card.getBoundingClientRect();
   const maxL = Math.max(8, window.innerWidth - r.width - 8);
   const maxT = Math.max(8, window.innerHeight - 52);
   card.style.left = Math.max(8, Math.min(maxL, r.left)) + 'px';
   card.style.top = Math.max(8, Math.min(maxT, r.top)) + 'px';
  }
 }

 function renderizarSimuladorEducacaoUI(d25, d33, d40, total2040Padrao){
  const triggerWrap = el('fpRlEduSimTriggerWrap');
  const grid = el('fpRlEduSimGrid');
  if (!grid) return;
  if (!ultimaSerieNominal.length || !d40?.tem || !ehCenarioProjetado()){
   if (triggerWrap) triggerWrap.hidden = true;
   fecharModalSimEducacao();
   return;
  }
  if (triggerWrap) triggerWrap.hidden = false;

  const col1 = EDU_SIM_TODAS.slice(0, 5);
  const col2 = EDU_SIM_TODAS.slice(5, 10);

  grid.innerHTML =
   '<div class="fp-rl-sim-col">' +
    col1.map(montarLinhaSimEducacao).join('') +
   '</div>' +
   '<div class="fp-rl-sim-col">' +
    col2.map(montarLinhaSimEducacao).join('') +
   '</div>';

  const temAlt = eduSimOverrides.size > 0;
  if (el('fpRlEduSimReset')) el('fpRlEduSimReset').hidden = !temAlt;

  let textoResumo = '';
  let ehNeg = false;
  if (temAlt){
   const diffBase = (d40?.total || 0) - (total2040Padrao || 0);
   const pctBase = total2040Padrao > 0 ? (diffBase / total2040Padrao) : null;
   const diffMin = diffBase * 0.25;
   if (Math.abs(diffBase) >= 0.05){
    const sinal = diffBase > 0 ? '+' : '−';
    const pctTxt = pctBase != null ? (' (' + (diffBase > 0 ? '+' : '−') + pct(Math.abs(pctBase), 1) + ')') : '';
    textoResumo = 'Base 2040: ' + sinal + 'R$ ' + nf(Math.abs(diffBase), 1) + ' mi' + pctTxt + ' · Mín. 25%: ' + sinal + 'R$ ' + nf(Math.abs(diffMin), 1) + ' mi';
    ehNeg = diffBase < 0;
   }
  }

  for (const resEl of [el('fpRlEduSimResumo'), el('fpRlEduSimResumoInline')]){
   if (!resEl) continue;
   if (!textoResumo){
    resEl.hidden = true;
    resEl.textContent = '';
   } else {
    resEl.textContent = textoResumo;
    resEl.classList.toggle('is-neg', ehNeg);
    resEl.hidden = false;
   }
  }
 }

 function recalcularPorSimuladorEducacao(){
  if (!ultimaSerie.length) return;
  renderizarGraficoEducacaoLrf('fpRlGraficoEducacao', ultimaSerie, ultimoModoValor, ultimoIndEscaladoMap);
 }

 function aplicarTaxaSimuladorEducacao(norm, novaTaxaDec){
  if (!ehCenarioProjetado() || !Number.isFinite(novaTaxaDec)) return;
  const pad = eduSimTaxasPadrao.get(norm);
  if (!pad || !(pad.baseReal > 0.0005)) return;
  const padArred = Math.round(pad.taxaPadrao * 1000) / 1000;
  if (Math.abs(novaTaxaDec - pad.taxaPadrao) < 0.00055 || Math.abs(novaTaxaDec - padArred) < 0.0001){
   eduSimOverrides.delete(norm);
  } else {
   eduSimOverrides.set(norm, novaTaxaDec);
  }
  recalcularPorSimuladorEducacao();
 }

 function renderizarGraficoEducacaoLrf(containerId, serie, modoValor, indMap){
  const host = el(containerId);
  const legEl = el('fpRlEduLegenda');
  const tbody = el('fpRlEduBody');
  const tfoot = el('fpRlEduFoot');
  const anEl = el('fpAnaliseEducacao');
  if (!host) return;

  const ehBase = !ehCenarioProjetado();
  const unid = (ehBase || modoValor === 'real') ? 'R$ mi · dez/2026' : 'R$ mi · nominal';
  if (el('fpRlEduSub')){
   el('fpRlEduSub').textContent = 'Com a nova dinâmica dos impostos sobre consumo, é importante ajustar o comportamento de todas as receitas municipais.';
  }

  const { seriesPadraoPorNorm, seriesAtivasPorNorm, cenInflProj } = construirProjecaoEducacao2026_2040(ultimaSerieNominal);
  const ANOS_HIST = [2019, 2020, 2021, 2022, 2023, 2024, 2025];
  const porAno = new Map((serie || []).map(r => [r.ano, r]));
  const mapaInd = indMap instanceof Map ? indMap : new Map();

  const dados = ANOS_HIST.map(ano => {
   const r = porAno.get(ano);
   const ind = mapaInd.get(ano) || null;
   const pctAplicado = ind ? ind.mdePct : null;
   const valAplicado = ind ? ind.mdeVal : null;
   if (!r) return { ano, projetado: false, proprios: 0, transf: 0, ibs: 0, total: 0, deducoes: 0, detalhe: {}, pctAplicado, valAplicado, tem: false };
   const detalhe = {};
   let proprios = 0, transf = 0;
   for (const ct of CONTAS_EDU_GRAF){
    const v = ct.norm === '17115100'
     ? Math.max(0, (r.detalheMde?.['17115110'] || 0) + (r.detalheMde?.['17115120'] || 0))
     : Math.max(0, r.detalheMde?.[ct.norm] || 0);
    detalhe[ct.norm] = v;
    if (ct.grupo === 'proprio') proprios += v;
    else transf += v;
   }
   for (const ctIbs of CONTAS_MDE_IBS) detalhe[ctIbs.norm] = 0;
   const total = proprios + transf;
   const deducoes = Math.max(0, r.mdeDeducoes || 0);
   return { ano, projetado: false, proprios, transf, ibs: 0, total, deducoes, detalhe, pctAplicado, valAplicado, tem: total > 0 };
  });

  // Constrói os exercícios projetados de 2026 a 2040 (em Cenário Base: 0% inflação e 0% crescimento real)
  let total2040Padrao = 0;
  for (let ano = 2026; ano <= ANO_EDU_FIM; ano++){
   const infl26 = (ehBase || modoValor === 'real') ? 1 : inflacaoAcumulada(anoPrecos, ano, cenInflProj);
   const detAno = {};
   let propAno = 0, transfAno = 0, ibsAno = 0, totPadAno = 0;

   for (const ct of CONTAS_EDU_GRAF){
    const vPad = (seriesPadraoPorNorm.get(ct.norm)?.get(ano) ?? 0) * infl26;
    totPadAno += vPad;
    const vAtv = Math.max(0, (seriesAtivasPorNorm.get(ct.norm)?.get(ano) ?? 0) * infl26);
    detAno[ct.norm] = vAtv;
    if (ct.grupo === 'proprio') propAno += vAtv;
    else transfAno += vAtv;
   }
   for (const ctIbs of CONTAS_MDE_IBS){
    const vIbs = Math.max(0, (seriesAtivasPorNorm.get(ctIbs.norm)?.get(ano) ?? 0) * infl26);
    totPadAno += vIbs;
    detAno[ctIbs.norm] = vIbs;
    ibsAno += vIbs;
   }
   if (ano === ANO_EDU_FIM) total2040Padrao = totPadAno;

   const totAno = propAno + transfAno + ibsAno;
   dados.push({
    ano,
    projetado: true,
    proprios: propAno,
    transf: transfAno,
    ibs: ibsAno,
    total: totAno,
    deducoes: 0,
    detalhe: detAno,
    pctAplicado: null,
    valAplicado: null,
    tem: totAno > 0
   });
  }

  if (!dados.some(d => d.tem)){
   host.innerHTML = '<p class="fp-sf-empty">Sem registros das contas de impostos para educação (2019–2040) para este município.</p>';
   if (legEl) legEl.innerHTML = '';
   if (tbody) tbody.innerHTML = '';
   if (tfoot) tfoot.innerHTML = '';
   if (anEl) anEl.innerHTML = '<p>Sem registros suficientes das contas de impostos no SICONFI (2019–2025) para gerar a leitura analítica deste município.</p>';
   if (el('fpRlEduSimTriggerWrap')) el('fpRlEduSimTriggerWrap').hidden = true;
   if (el('fpRlEduTblOpenLink')) el('fpRlEduTblOpenLink').hidden = true;
   fecharModalSimEducacao();
   fecharModalTabelaEducacao();
   return;
  }

  // Ordem fixa de empilhamento (de baixo para cima): ICMS cota-parte -> ISSQN -> Transição -> IBS Municipal -> IBS cota-parte -> Seguro Receita -> FPM -> IPTU -> ITBI -> IPVA cota-parte -> IRRF -> IPI-Exp cota-parte -> IOF Ouro cota-parte -> ITR cota-parte
  const pesoPorNorm = new Map();
  for (const ct of CONTAS_EDU_TODAS){
   const soma = dados.reduce((acc, d) => acc + Math.max(0, d.detalhe[ct.norm] || 0), 0);
   pesoPorNorm.set(ct.norm, soma);
  }
  const contasEmpilhadas = [...CONTAS_EDU_TODAS];
  const contasAtivas = contasEmpilhadas.filter(ct => (pesoPorNorm.get(ct.norm) || 0) > 0.0005);

  const idx2025 = dados.findIndex(d => d.ano === ANO_FIM);
  const temProj = idx2025 >= 0 && idx2025 < dados.length - 1;
  const minConstPct = 25;
  const temPct = dados.some(d => !d.projetado && d.pctAplicado != null && Number.isFinite(d.pctAplicado));

  if (legEl){
   const pillsContas = contasAtivas.map(ct =>
    '<span class="fp-rl-leg-pill"><i style="background:' + ct.cor + '"></i>' + escapeHTML(ct.curta) + '</span>'
   ).join('');
   const pillMin25 = '<span class="fp-rl-leg-pill"><i class="fp-rl-leg-line" style="background:#D94624;height:3px;border-radius:2px"></i>Mínimo constitucional MDE (25% de cada barra)</span>';
   const pillAplic25 = temPct
    ? '<span class="fp-rl-leg-pill"><i class="fp-rl-leg-line" style="background:#0C1530;height:2.5px;border-radius:2px"></i>% aplicado oficial (2019–2025 · RREO)</span>'
    : '';
   legEl.innerHTML = pillsContas + pillMin25 + pillAplic25;
  }

  const maxVal = Math.max(0.01, ...dados.map(d => d.total));
  const bruto = maxVal / 4;
  const ordem = Math.pow(10, Math.floor(Math.log10(bruto || 1)));
  const passo = ([1, 2, 2.5, 5, 10].find(m => m * ordem >= bruto) ?? 10) * ordem;
  const maxY = Math.max(passo, Math.ceil((maxVal * 1.10) / passo) * passo);

  const W = 900, padL = 66, padR = 54, padT = 44, padB = temPct ? 56 : 34;
  const H = temPct ? 346 : 324;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const nAnos = dados.length;
  const yPos = v => padT + plotH - (v / maxY) * plotH;
  const stepX = plotW / Math.max(1, nAnos);
  const barW = Math.min(48, Math.max(11, stepX * 0.64));
  const fmtCurto = v => v >= 1000 ? (nf(v / 1000, 2) + ' bi') : nf(v, v >= 100 ? 0 : 1);
  const anosRotuloX = new Set([2019, 2020, 2021, 2022, 2023, 2024, 2025, 2027, 2029, 2031, 2033, 2035, 2037, 2040]);
  const anosTopoVal = new Set([2019, 2025, 2029, 2033, 2037, 2040]);

  let defs = '<defs>';
  dados.forEach((d, j) => {
   const cx = padL + stepX * (j + 0.5);
   const xBar = cx - barW / 2;
   const dClip = pathTopoArredondado(xBar, yPos(d.total), yPos(0), barW, 5);
   defs += '<clipPath id="fpRlEduClip' + j + '"><path d="' + dClip + '"/></clipPath>';
  });
  defs += '</defs>';

  let out = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Receitas de impostos para cálculo do gasto com educação (LRF) empilhadas de 2019 a 2040">' + defs +
   '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="transparent"/>';

  if (temProj){
   const xDiv = padL + stepX * (idx2025 + 1);
   out += '<rect x="' + xDiv.toFixed(1) + '" y="' + padT + '" width="' + (W - padR - xDiv).toFixed(1) + '" height="' + plotH + '" fill="#F9F4EB"/>';
   out += '<line x1="' + xDiv.toFixed(1) + '" x2="' + xDiv.toFixed(1) + '" y1="' + padT + '" y2="' + (padT + plotH) + '" stroke="#E3D5BE" stroke-dasharray="4 3"/>';
   out += '<text x="' + (padL + 6) + '" y="' + (padT + 13) + '" font-size="10" font-weight="700" fill="#5E4B3C">Realizado</text>';
   out += '<text x="' + (xDiv + 6).toFixed(1) + '" y="' + (padT + 13) + '" font-size="10" font-weight="700" fill="#008A5B">' + (ehBase ? 'Cenário Base (2026–2040)' : 'Projeção (2026–2040)') + '</text>';
  }

  for (const [mAno, mLbl] of [[2027, '2027 · IBS'], [2033, '2033 · Fim ISS/ICMS']]){
   const jm = dados.findIndex(r => r.ano === mAno);
   if (jm > 0 && jm < nAnos){
    const xm = padL + stepX * (jm + 0.5);
    out += '<line x1="' + xm.toFixed(1) + '" x2="' + xm.toFixed(1) + '" y1="22" y2="' + (padT + plotH) + '" stroke="#E3D5BE" stroke-dasharray="2 3"/>';
    out += '<text x="' + xm.toFixed(1) + '" y="14" text-anchor="middle" font-size="9.5" font-weight="700" fill="#5E4B3C">' + mLbl + '</text>';
   }
  }

  for (let v = 0; v <= maxY + passo * 0.001; v += passo){
   const yy = yPos(v);
   const isZero = Math.abs(v) < 1e-6;
   out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="#E3D5BE" stroke-width="' + (isZero ? '1.2' : '1') + '"/>';
   const lblY = isZero ? '0' : (v >= 10000 ? (nf(v / 1000, 1) + ' bi') : nf(v, v >= 100 ? 0 : 1));
   out += '<text x="' + (padL - 9) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end" font-size="12" fill="#5E4B3C">' + lblY + '</text>';
  }

  out += '<rect data-lrf-band x="0" y="' + padT + '" width="' + Math.max(14, stepX - 3).toFixed(1) + '" height="' + plotH + '" rx="5" fill="#E2F5EE" fill-opacity="0.72" visibility="hidden"/>';

  dados.forEach((d, j) => {
   const cx = padL + stepX * (j + 0.5);
   const xBar = cx - barW / 2;
   const op = d.projetado ? '0.84' : '1';

   if (d.tem){
    let acum = 0;
    let prevSeg = false;
    out += '<g data-lrf-col="' + j + '" clip-path="url(#fpRlEduClip' + j + ')">';
    for (const ct of contasEmpilhadas){
     const val = Math.max(0, d.detalhe[ct.norm] || 0);
     if (!(val > 0.0001)) continue;
     const yBot = yPos(acum);
     const yTop = yPos(acum + val);
     const hSeg = Math.max(0, yBot - yTop);
     if (hSeg > 0){
      out += '<rect x="' + xBar.toFixed(1) + '" y="' + yTop.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + hSeg.toFixed(1) + '" fill="' + ct.cor + '" fill-opacity="' + op + '"/>';
      if (prevSeg && hSeg >= 1.2){
       out += '<line x1="' + xBar.toFixed(1) + '" x2="' + (xBar + barW).toFixed(1) + '" y1="' + yBot.toFixed(1) + '" y2="' + yBot.toFixed(1) + '" stroke="#FFFFFF" stroke-opacity="0.55" stroke-width="0.8"/>';
      }
      prevSeg = true;
     }
     acum += val;
    }
    out += '</g>';

    const mostrarVal = nAnos <= 10 || anosTopoVal.has(d.ano) || j === 0 || j === nAnos - 1;
    if (mostrarVal){
     const isDest = d.ano === 2025 || j === nAnos - 1;
     const yTopTot = yPos(d.total);
     out += '<text x="' + cx.toFixed(1) + '" y="' + Math.max(padT - 6, yTopTot - 6).toFixed(1) + '" text-anchor="middle" font-size="10" font-weight="' + (isDest ? '700' : '600') + '" fill="' + (isDest ? '#0C1530' : '#2B1D12') + '">' + fmtCurto(d.total) + '</text>';
    }
   }

   const mostrarAno = nAnos <= 10 || anosRotuloX.has(d.ano) || j === 0 || j === nAnos - 1;
   if (mostrarAno){
    const isDest = d.ano === 2025 || j === nAnos - 1;
    const yAnoLbl = padT + plotH + 17;
    const fsAno = d.projetado ? '11.5' : '10.6';
    out += '<text x="' + cx.toFixed(1) + '" y="' + yAnoLbl.toFixed(1) + '" text-anchor="middle" font-size="' + fsAno + '" font-weight="' + (isDest ? '700' : '600') + '" fill="' + (d.projetado ? '#00603F' : '#5E4B3C') + '">' + d.ano + '</text>';
   }
  });

  // Marcação individual do mínimo constitucional (25% do total de cada barra, na mesma escala em R$ milhões)
  let ultimoMarcador = null;
  dados.forEach((d, j) => {
   if (!d.tem || !(d.total > 0)) return;
   const cx = padL + stepX * (j + 0.5);
   const xBar = cx - barW / 2;
   const x1 = xBar - 2.5;
   const x2 = xBar + barW + 2.5;
   const yMin = yPos(d.total * 0.25);
   out += '<g data-lrf-min25="' + j + '" pointer-events="none">';
   out += '<line x1="' + x1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y1="' + yMin.toFixed(1) + '" y2="' + yMin.toFixed(1) + '" stroke="#FFFFFF" stroke-width="4.2" stroke-linecap="round" stroke-opacity="0.92"/>';
   out += '<line x1="' + x1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y1="' + yMin.toFixed(1) + '" y2="' + yMin.toFixed(1) + '" stroke="#D94624" stroke-width="2.2" stroke-linecap="round"/>';
   out += '</g>';
   ultimoMarcador = { x2, yMin };
  });
  if (ultimoMarcador){
   out += '<text x="' + (ultimoMarcador.x2 + 5).toFixed(1) + '" y="' + (ultimoMarcador.yMin + 3.5).toFixed(1) + '" text-anchor="start" font-size="9.8" font-weight="700" fill="#D94624">Mín. 25%</text>';
  }

  // Percentual oficial aplicado em Educação (MDE · 2019–2025): linha proporcional nas barras + faixa de valores abaixo do eixo X
  if (temPct){
   const ptsAplic = [];
   dados.forEach((d, j) => {
    if (!d.projetado && d.tem && d.total > 0 && d.pctAplicado != null && Number.isFinite(d.pctAplicado)){
     const cx = padL + stepX * (j + 0.5);
     const valAplic = Math.min(maxY * 0.98, d.total * (d.pctAplicado / 100));
     ptsAplic.push({ x: cx, y: yPos(valAplic), pct: d.pctAplicado });
    }
   });
   if (ptsAplic.length > 1){
    const dPathAplic = ptsAplic.map((pt, idx) => (idx === 0 ? 'M' : 'L') + pt.x.toFixed(1) + ' ' + pt.y.toFixed(1)).join(' ');
    out += '<path d="' + dPathAplic + '" fill="none" stroke="#FFFFFF" stroke-width="3.8" stroke-opacity="0.88" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>';
    out += '<path d="' + dPathAplic + '" fill="none" stroke="#0C1530" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>';
   }
   ptsAplic.forEach(pt => {
    const abaixo = pt.pct < minConstPct;
    out += '<circle cx="' + pt.x.toFixed(1) + '" cy="' + pt.y.toFixed(1) + '" r="3.4" fill="' + (abaixo ? '#D94624' : '#0C1530') + '" stroke="#FFFFFF" stroke-width="1.4" pointer-events="none"/>';
   });

   const yPctRow = padT + plotH + 39;
   out += '<text x="' + (padL - 9) + '" y="' + (yPctRow + 3).toFixed(1) + '" text-anchor="end" font-size="9.5" font-weight="700" fill="#0C1530">% Aplic.</text>';
   dados.forEach((d, j) => {
    if (d.projetado) return;
    const cx = padL + stepX * (j + 0.5);
    if (d.pctAplicado != null && Number.isFinite(d.pctAplicado)){
     const abaixo = d.pctAplicado < minConstPct;
     const pctLbl = d.pctAplicado >= 100 ? (nf(d.pctAplicado, 0) + '%') : (nf(d.pctAplicado, 1) + '%');
     const pillW = Math.min(33, Math.max(28, stepX - 2.4));
     out += '<rect x="' + (cx - pillW / 2).toFixed(1) + '" y="' + (yPctRow - 7.5).toFixed(1) + '" width="' + pillW.toFixed(1) + '" height="15" rx="4" fill="' + (abaixo ? '#FCECE8' : '#E2F5EE') + '" stroke="' + (abaixo ? '#F3B3A3' : '#9ADAC3') + '" stroke-width="0.8"/>';
     out += '<text x="' + cx.toFixed(1) + '" y="' + (yPctRow + 3).toFixed(1) + '" text-anchor="middle" font-size="8.4" font-weight="700" fill="' + (abaixo ? '#B83214' : '#00603F') + '">' + pctLbl + '</text>';
    } else {
     out += '<text x="' + cx.toFixed(1) + '" y="' + (yPctRow + 3).toFixed(1) + '" text-anchor="middle" font-size="9" fill="#94A3B8">—</text>';
    }
   });
   if (temProj){
    const xDivPct = padL + stepX * (idx2025 + 1);
    const xProjMid = (xDivPct + (W - padR)) / 2;
    out += '<text x="' + xProjMid.toFixed(1) + '" y="' + (yPctRow + 3).toFixed(1) + '" text-anchor="middle" font-size="9.2" fill="#78685B">Projeção · piso constitucional de 25% sobre a base MDE</text>';
   }
  }

  out += '<rect x="' + padL + '" y="' + padT + '" width="' + plotW + '" height="' + plotH + '" fill="transparent" style="cursor:crosshair"/>';
  out += '</svg><div class="fp-tooltip" role="tooltip" hidden></div>';
  host.innerHTML = out;

  const svg = host.querySelector('svg');
  const tip = host.querySelector('.fp-tooltip');
  const band = svg?.querySelector('[data-lrf-band]');
  if (svg && tip){
   const clientParaX = ev => {
    try {
     const ctm = svg.getScreenCTM && svg.getScreenCTM();
     if (ctm && typeof DOMPoint !== 'undefined') return new DOMPoint(ev.clientX, ev.clientY).matrixTransform(ctm.inverse()).x;
    } catch (_) {}
    const rect = svg.getBoundingClientRect();
    const scale = Math.min(rect.width / W, rect.height / H);
    return scale > 0 ? (ev.clientX - rect.left - (rect.width - W * scale) / 2) / scale : -1;
   };

   svg.onpointermove = ev => {
    const j = Math.floor((clientParaX(ev) - padL) / stepX);
    if (j < 0 || j >= dados.length || !dados[j].tem){
     tip.hidden = true;
     band?.setAttribute('visibility', 'hidden');
     svg.querySelectorAll('[data-lrf-col]').forEach(g => g.classList.remove('fp-rl-bar-hover'));
     return;
    }
    const d = dados[j];
    const prev = j > 0 && dados[j - 1].tem ? dados[j - 1] : null;
    const yoy = (prev && prev.total > 0) ? (d.total / prev.total - 1) : null;
    const minVal = d.total * 0.25;

    if (band){
     band.setAttribute('x', (padL + stepX * j + 1.5).toFixed(1));
     band.setAttribute('visibility', 'visible');
    }
    svg.querySelectorAll('[data-lrf-col]').forEach(g => g.classList.toggle('fp-rl-bar-hover', Number(g.dataset.lrfCol) === j));

    const itensContas = CONTAS_EDU_TODAS
     .map(ct => ({ curta: ct.curta, cor: ct.cor, val: Math.max(0, d.detalhe[ct.norm] || 0) }))
     .filter(x => x.val > 0.0005)
     .sort((a, b) => b.val - a.val);

    const contasHtml = itensContas.length
     ? '<div class="fp-rl-tip-sep" style="color:#E3D5BE;font-size:.71rem"><span>Composição das receitas (' + itensContas.length + ' ativas)</span><b>R$ mi</b></div>' +
       itensContas.map(m => {
        const sh = d.total > 0 ? pct(m.val / d.total, 1) : '—';
        return '<div style="font-size:.73rem"><span><i style="background:' + m.cor + '"></i>' + escapeHTML(m.curta) + ' (' + sh + ')</span><b>' + nf(m.val, 2) + '</b></div>';
       }).join('')
     : '';

    const yoyHtml = yoy != null
     ? '<div><span>Variação vs. ' + prev.ano + '</span><b style="color:' + (yoy >= 0 ? '#E2F5EE' : '#FCECE8') + '">' + (yoy >= 0 ? '+' : '−') + pct(Math.abs(yoy), 1) + '</b></div>'
     : '';

    const dedHtml = !d.projetado && d.deducoes > 0.005
     ? '<div style="color:#FCECE8;font-size:.73rem"><span>Outras deduções já abatidas</span><b>− R$ ' + nf(d.deducoes) + ' mi</b></div>'
     : '';

    const pctTxtTip = (d.pctAplicado != null && Number.isFinite(d.pctAplicado)) ? (nf(d.pctAplicado, 2) + '%') : '—';
    const acimaMin = (d.pctAplicado != null && Number.isFinite(d.pctAplicado)) ? (d.pctAplicado >= minConstPct) : null;
    const pctCorTip = acimaMin === null ? '#E3D5BE' : (acimaMin ? '#E2F5EE' : '#FCECE8');
    const valApurHtml = (d.valAplicado != null && Number.isFinite(d.valAplicado))
     ? '<div><span>Despesa Apurada (RREO A14)</span><b>R$ ' + nf(d.valAplicado) + ' mi</b></div>'
     : '';
    const sit = d.projetado ? (ehBase ? 'Cenário Base' : 'Projeção') : 'Realizado';

    tip.innerHTML =
     '<strong>' + d.ano + ' (' + sit + ') · Base Educação LRF (' + escapeHTML(unid) + ')</strong>' +
     '<div><span><i style="background:#FFFFFF"></i>Total Base MDE (CF art. 212)</span><b>R$ ' + nf(d.total) + ' mi</b></div>' +
     yoyHtml +
     dedHtml +
     '<div class="fp-rl-tip-sep" style="color:#E2F5EE"><span>Mínimo Educação (25% · CF art. 212)</span><b>R$ ' + nf(minVal) + ' mi</b></div>' +
     (d.pctAplicado != null ? '<div style="color:' + pctCorTip + '"><span>% Aplicado Oficial (Mín. 25%)</span><b>' + pctTxtTip + (acimaMin ? ' ✓' : ' !') + '</b></div>' : '') +
     valApurHtml +
     contasHtml;

    tip.hidden = false;
    const box = host.getBoundingClientRect();
    const svgRect = svg.getBoundingClientRect();
    const relX = ev.clientX - box.left;
    const left = Math.max(6, Math.min(box.width - tip.offsetWidth - 6, relX - tip.offsetWidth / 2));
    // Ancora o topo do balão exatamente a partir da parte inferior da barra de dados (yPos(0))
    const baseBarraPx = (svgRect.top - box.top) + ((padT + plotH) / H) * svgRect.height + 4;
    tip.style.left = left.toFixed(0) + 'px';
    tip.style.top = baseBarraPx.toFixed(0) + 'px';
    tip.style.bottom = 'auto';
   };

   svg.onpointerleave = () => {
    tip.hidden = true;
    band?.setAttribute('visibility', 'hidden');
    svg.querySelectorAll('[data-lrf-col]').forEach(g => g.classList.remove('fp-rl-bar-hover'));
   };
  }

  // Exibe o link "Planilha com a previsão anual" e popula a janela modal (2025–2040, sem coluna Código, apenas abreviação e ocultando receitas zeradas)
  const dadosTabela = dados.filter(d => d.ano >= ANO_EDU_TBL_INI && d.ano <= ANO_EDU_FIM);
  const contasTabela = EDU_TBL_OCULTAR_ZERADAS
   ? CONTAS_EDU_TODAS.filter(ct => dadosTabela.some(d => (d.detalhe[ct.norm] || 0) > EDU_TBL_LIMIAR_ZERO))
   : CONTAS_EDU_TODAS;

  if (el('fpRlEduTblOpenLink')) el('fpRlEduTblOpenLink').hidden = false;
  if (el('fpRlEduTblSub')){
   const munLbl = (municipio?.nome ? (municipio.nome + (municipio.uf ? ' - ' + municipio.uf : '')) : 'Município');
   el('fpRlEduTblSub').textContent = munLbl + ' · Educação (LRF / MDE · ' + ANO_EDU_TBL_INI + '–' + ANO_EDU_FIM + ' · ' + (ehBase ? 'Cenário Base' : 'Cenário Projetado') + ')';
  }
  if (el('fpRlEduTblUnid')){
   el('fpRlEduTblUnid').textContent = 'Valores em ' + unid;
  }
  const thead = el('fpRlEduHead') || el('fpRlEduTabela')?.querySelector('thead');
  if (thead){
   thead.innerHTML = '<tr><th scope="col">Receita</th>' + dadosTabela.map(d =>
    '<th scope="col"' + (d.projetado ? ' class="col-proj"' : '') + '>' + d.ano + '</th>'
   ).join('') + '</tr>';
  }
  if (tbody){
   tbody.innerHTML = contasTabela.map(ct => {
    const abrev = String(ct.curta || '').replace(/\s*\(\d[\d.]+\)$/, '').trim();
    const cols = dadosTabela.map(d => {
     const v = d.detalhe[ct.norm] || 0;
     return '<td' + (d.projetado ? ' class="col-proj"' : '') + '>' + (v > EDU_TBL_LIMIAR_ZERO ? nf(v) : '—') + '</td>';
    }).join('');
    return '<tr><td title="' + escapeHTML(ct.cod + ' · ' + (ultimoDescPorNorm?.get(ct.norm) || ct.descPadrao)) + '"><span class="fp-edu-tbl-name"><i style="width:9px;height:9px;border-radius:2px;background:' + ct.cor + ';display:inline-block;flex:none"></i><strong>' + escapeHTML(abrev) + '</strong></span></td>' + cols + '</tr>';
   }).join('');
  }
  if (tfoot){
   const totCols = dadosTabela.map(d => '<td' + (d.projetado ? ' class="col-proj"' : '') + '>' + (d.tem ? nf(d.total) : '—') + '</td>').join('');
   const minCols = dadosTabela.map(d => '<td' + (d.projetado ? ' class="col-proj"' : '') + '>' + (d.tem ? nf(d.total * 0.25) : '—') + '</td>').join('');
   tfoot.innerHTML =
    '<tr><td>Total das Receitas (Base MDE · LRF)</td>' + totCols + '</tr>' +
    '<tr class="is-mde-min"><td>Mínimo Constitucional Educação (25%)</td>' + minCols + '</tr>';
  }

  const d25 = dados.find(d => d.ano === 2025 && d.tem) || dados.filter(d => !d.projetado && d.tem).at(-1) || null;
  const d33 = dados.find(d => d.ano === 2033 && d.tem) || null;
  const d40 = dados.find(d => d.ano === ANO_EDU_FIM && d.tem) || dados.filter(d => d.projetado && d.tem).at(-1) || null;

  if (anEl){
   const histValidos = dados.filter(d => !d.projetado && d.tem);
   const prim = histValidos[0];
   const ultHist = d25 || histValidos.at(-1);
   const varHist = (prim && ultHist && prim.ano !== ultHist.ano && prim.total > 0) ? (ultHist.total / prim.total - 1) : null;
   const varHistTxt = varHist == null ? ''
    : (', variação ' + (modoValor === 'real' ? 'real' : 'nominal') + ' de <span class="' + (varHist >= 0 ? 'fp-an-gain' : 'fp-an-warn') + '">' + (varHist >= 0 ? '+' : '−') + pct(Math.abs(varHist), 1) + '</span> desde ' + prim.ano);
   const ultComPct = [...histValidos].reverse().find(d => d.pctAplicado != null && Number.isFinite(d.pctAplicado));
   const cumprTxt = ultComPct
    ? (' No Relatório Resumido de Execução Orçamentária (RREO - Anexo 14), a aplicação oficial em ' + ultComPct.ano + ' foi de <span class="' + (ultComPct.pctAplicado >= minConstPct ? 'fp-an-gain' : 'fp-an-warn') + '">' + nf(ultComPct.pctAplicado, 2) + '%</span>' + (ultComPct.valAplicado != null ? ' (R$ ' + nf(ultComPct.valAplicado) + ' mi)' : '') + (ultComPct.pctAplicado >= minConstPct ? ', cumprindo o piso de 25%.' : ', abaixo do piso de 25%.'))
    : '';
   const issIcmsHoje = ultHist
    ? Math.max(0, (ultHist.detalhe?.['11145110'] || 0) + (ultHist.detalhe?.['11145120'] || 0) + (ultHist.detalhe?.['17215000'] || 0))
    : 0;
   const shareIssIcmsHoje = (ultHist && ultHist.total > 0) ? (issIcmsHoje / ultHist.total) : null;
   const shareIbs33 = (d33 && d33.total > 0) ? (d33.ibs / d33.total) : null;
   const shareIbs40 = (d40 && d40.total > 0) ? (d40.ibs / d40.total) : null;
   const xTxt = shareIssIcmsHoje != null ? pct(shareIssIcmsHoje, 1) : '—';
   const yTxt = shareIbs33 != null ? pct(shareIbs33, 1) : '—';
   const zTxt = shareIbs40 != null ? pct(shareIbs40, 1) : '—';
   const clsY = (shareIbs33 != null && shareIssIcmsHoje != null) ? (shareIbs33 >= shareIssIcmsHoje ? 'fp-an-gain' : 'fp-an-warn') : 'fp-an-hi';
   const clsZ = (shareIbs40 != null && shareIssIcmsHoje != null) ? (shareIbs40 >= shareIssIcmsHoje ? 'fp-an-gain' : 'fp-an-warn') : 'fp-an-hi';

   anEl.innerHTML =
    '<p>Em ' + (ultHist?.ano || 2025) + ', a base de impostos para Manutenção e Desenvolvimento do Ensino (MDE) somou <span class="fp-an-hi">R$ ' + nf(ultHist?.total || 0) + ' mi</span> nas receitas líquidas de outras deduções (sem dedução do FUNDEB)' + varHistTxt + '.' + cumprTxt + '</p>' +
    '<p>Hoje as arrecadações de ISS e ICMS somadas representam <span class="fp-an-hi">' + xTxt + '</span> do total considerado para o cálculo das despesas com educação. A previsão é que a participação das receitas de IBS represente <span class="' + clsY + '">' + yTxt + '</span> em 2033, e <span class="' + clsZ + '">' + zTxt + '</span> em 2040, representando uma alteração na disponibilidade de recursos para o orçamento da educação e das demais áreas do Município.</p>';
  }

  renderizarSimuladorEducacaoUI(d25, d33, d40, total2040Padrao);
 }

 // Constrói a série projetada (2026–2040, em R$ mi dez/2026) das 13 contas ASPS (FPM Cota Mensal, sem Cotas Extras 1%) + 4 parcelas do IBS (CF art. 198 · LC 141/2012 · EC 132/2023)
 function construirProjecaoSaude2026_2040(serieNominal){
  const ehBase = !ehCenarioProjetado();
  const cenInflProj = obterCenarioInflacaoProjetada();
  const cenRealProj = { ...cenInflProj, modo: 'real' };
  const cenarioModel = model?.cenario || { modo: 'real' };
  const annualMap = new Map((model?.annual || []).map(r => [r.y, r]));
  const popMap = (typeof populacaoDoMunicipio === 'function' && cenarioModel.categoria === 'base')
   ? populacaoDoMunicipio(municipio, modoPopulacaoAtivo())
   : populacaoAnual;

  const lerRealModel = (ano, campo) => {
   const row = annualMap.get(ano);
   const raw = row?.[campo];
   if (!Number.isFinite(raw) || raw <= 0) return 0;
   const fatorParaReal = fatorMonetario(ano, { ...cenarioModel, modo: 'real' }) / fatorMonetario(ano, cenarioModel);
   return raw * fatorParaReal;
  };

  const serieRealSaude = (serieNominal || []).map(r => {
   const f = fatorMonetario(r.ano, cenRealProj);
   const det = {};
   for (const ct of CONTAS_SAUDE_GRAF){
    det[ct.norm] = Math.max(0, (r.detalheSaude?.[ct.norm] || 0) * f);
   }
   return { ano: r.ano, detalheSaude: det };
  });
  const porAnoReal = new Map(serieRealSaude.map(r => [r.ano, r]));

  const MAPA_INFO_BRUTA = {
   '11125000': NORM_IPTU,
   '11125300': NORM_ITBI,
   '11130300': NORM_IRRF,
   '17115110': NORM_FPM,
   '17215100': NORM_IPVA,
   '17215200': NORM_IPI_EXP,
   '17115200': NORM_ITR
  };

  const span15 = ANO_SAUDE_FIM - ANO_FIM;
  const taxasMap = new Map();
  const seriesPadraoPorNorm = new Map();
  const seriesAtivasPorNorm = new Map();

  const v25Iss = porAnoReal.get(2025)?.detalheSaude?.['11145110'] ?? porAnoReal.get(2024)?.detalheSaude?.['11145110'] ?? 0;
  const v25Fcp = porAnoReal.get(2025)?.detalheSaude?.['11145120'] ?? porAnoReal.get(2024)?.detalheSaude?.['11145120'] ?? 0;
  const somaIssHist = v25Iss + v25Fcp;

  for (const ct of CONTAS_SAUDE_GRAF){
   const v25 = porAnoReal.get(2025)?.detalheSaude?.[ct.norm] ?? 0;
   const v24 = porAnoReal.get(2024)?.detalheSaude?.[ct.norm] ?? 0;
   const baseReal = v25 > 0 ? v25 : (v24 > 0 ? v24 : 0);

   const seriePad = new Map();
   const serieAtv = new Map();
   let taxaPadrao40 = 0;
   let origemTaxa = 'Sem base';

   if (ct.norm === '11145110' || ct.norm === '11145120'){
    const iss25 = lerRealModel(2025, 'iss');
    const shareSub = somaIssHist > 0 ? (ct.norm === '11145110' ? (v25Iss / somaIssHist) : (v25Fcp / somaIssHist)) : (ct.norm === '11145110' ? 1 : 0);
    for (let ano = 2026; ano <= ANO_SAUDE_FIM; ano++){
     let v = 0;
     if (ano <= 2032){
      const issAno = lerRealModel(ano, 'iss');
      if (ehBase){
       v = issAno * shareSub;
      } else if (baseReal > 0){
       if (iss25 > 0){
        v = baseReal * (issAno / iss25);
       } else {
        const g2728 = (Number.isFinite(cenInflProj.iss) ? cenInflProj.iss : 4) / 100;
        const g29plus = taxaRealNacional(ano, cenInflProj) / 100;
        const mult = ano <= 2028 ? Math.pow(1 + g2728, ano - 2025) : (Math.pow(1 + g2728, 3) * Math.pow(1 + g29plus, ano - 2028));
        const fatTrans = ano <= 2028 ? 1 : (1 - 0.10 * (ano - 2028));
        v = baseReal * mult * Math.max(0, fatTrans);
       }
      }
     }
     seriePad.set(ano, Math.max(0, v));
     serieAtv.set(ano, Math.max(0, v));
    }
    origemTaxa = ehBase ? 'Cenário Base · ISS (zera 2033)' : 'Aba Projeção · ISS (zera 2033)';
   } else if (ct.norm === '17215000'){
    const icms25 = lerRealModel(2025, 'icms');
    for (let ano = 2026; ano <= ANO_SAUDE_FIM; ano++){
     let v = 0;
     if (ano <= 2032){
      const icmsAno = lerRealModel(ano, 'icms');
      if (ehBase){
       v = icmsAno;
      } else if (baseReal > 0){
       if (icms25 > 0){
        v = baseReal * (icmsAno / icms25);
       } else {
        const g2728 = (Number.isFinite(cenInflProj.icms) ? cenInflProj.icms : 2.5) / 100;
        const g29plus = taxaRealNacional(ano, cenInflProj) / 100;
        const mult = ano <= 2028 ? Math.pow(1 + g2728, ano - 2025) : (Math.pow(1 + g2728, 3) * Math.pow(1 + g29plus, ano - 2028));
        const fatTrans = ano <= 2028 ? 1 : (1 - 0.10 * (ano - 2028));
        v = baseReal * mult * Math.max(0, fatTrans);
       }
      }
     }
     seriePad.set(ano, Math.max(0, v));
     serieAtv.set(ano, Math.max(0, v));
    }
    origemTaxa = ehBase ? 'Cenário Base · ICMS (zera 2033)' : 'Aba Projeção · ICMS (zera 2033)';
   } else if (baseReal > 0){
    if (ehBase){
     for (let ano = 2026; ano <= ANO_SAUDE_FIM; ano++){
      seriePad.set(ano, baseReal);
      serieAtv.set(ano, baseReal);
     }
     taxaPadrao40 = 0;
     origemTaxa = 'Cenário Base (congelado · 0% real)';
    } else {
     const brutaNorm = MAPA_INFO_BRUTA[ct.norm];
     const infoBruta = brutaNorm ? ultimaInfoProjReal.get(brutaNorm) : null;
     if (infoBruta && infoBruta.baseReal > 0 && infoBruta.serieRealPorAno){
      const escala = baseReal / infoBruta.baseReal;
      for (let ano = 2026; ano <= ANO_SAUDE_FIM; ano++){
       const vb = infoBruta.serieRealPorAno.get(ano) ?? 0;
       seriePad.set(ano, Math.max(0, vb * escala));
      }
      origemTaxa = infoBruta.rotuloCurto || 'Modelo calibrado';
     } else {
      const met = calcularMetricasCagr(serieRealSaude, r => r.detalheSaude[ct.norm] || 0, 2019, 2025);
      const gObs = Number.isFinite(met.cagr) ? met.cagr : 0.025;
      const gIni = clampNum(0.35 * gObs + 0.65 * 0.025, -0.05, 0.08);
      let val = baseReal;
      for (let ano = 2026; ano <= ANO_SAUDE_FIM; ano++){
       const dt = ano - ANO_FIM;
       const m = obterMacroAnualProj(ano, cenInflProj, popMap);
       const gLp = Math.max(0, 0.50 * m.gNac);
       const gt = gLp + (gIni - gLp) * Math.pow(0.5, dt / 5);
       val = Math.max(0, val * (1 + gt));
       seriePad.set(ano, val);
      }
      origemTaxa = 'Conv. 19–25 (H=5a)';
     }

     const v40Pad = seriePad.get(ANO_SAUDE_FIM) ?? 0;
     taxaPadrao40 = (baseReal > 0 && v40Pad > 0) ? (Math.pow(v40Pad / baseReal, 1 / span15) - 1) : 0;
     taxaPadrao40 = Math.round(taxaPadrao40 * 1000) / 1000;

     if (saudeSimOverrides.has(ct.norm)){
      const gSim = saudeSimOverrides.get(ct.norm);
      const fatorAnual = (1 + taxaPadrao40 > 0.01) ? ((1 + gSim) / (1 + taxaPadrao40)) : null;
      for (let ano = 2026; ano <= ANO_SAUDE_FIM; ano++){
       const vp = seriePad.get(ano) ?? 0;
       if (fatorAnual != null){
        serieAtv.set(ano, Math.max(0, vp * Math.pow(fatorAnual, ano - ANO_FIM)));
       } else {
        serieAtv.set(ano, Math.max(0, baseReal * Math.pow(1 + gSim, ano - ANO_FIM)));
       }
      }
     } else {
      for (let ano = 2026; ano <= ANO_SAUDE_FIM; ano++){
       serieAtv.set(ano, seriePad.get(ano) ?? 0);
      }
     }
    }
   } else {
    for (let ano = 2026; ano <= ANO_SAUDE_FIM; ano++){
     seriePad.set(ano, 0);
     serieAtv.set(ano, 0);
    }
   }

   taxasMap.set(ct.norm, { taxaPadrao: taxaPadrao40, baseReal, origemTaxa });
   seriesPadraoPorNorm.set(ct.norm, seriePad);
   seriesAtivasPorNorm.set(ct.norm, serieAtv);
  }

  // 4 parcelas do IBS que compõem a base constitucional da Saúde (CF art. 198 · LC 141/2012 · EC 132/2023) a partir de 2027
  for (const ctIbs of CONTAS_MDE_IBS){
   const sIbs = new Map();
   for (let ano = 2026; ano <= ANO_SAUDE_FIM; ano++){
    sIbs.set(ano, ano < 2027 ? 0 : lerRealModel(ano, ctIbs.projCampo));
   }
   seriesPadraoPorNorm.set(ctIbs.norm, sIbs);
   seriesAtivasPorNorm.set(ctIbs.norm, sIbs);
  }

  saudeSimTaxasPadrao = taxasMap;
  return { taxasMap, seriesPadraoPorNorm, seriesAtivasPorNorm, cenInflProj, ehBase };
 }

 function montarLinhaSimSaude(norm){
  const ct = CONTAS_SAUDE_GRAF.find(c => c.norm === norm);
  if (!ct) return '';
  const pad = saudeSimTaxasPadrao.get(norm) || { taxaPadrao: 0, baseReal: 0, origemTaxa: 'Sem base' };
  const semBase = !(pad.baseReal > 0.0005);
  const mod = !semBase && saudeSimOverrides.has(norm);
  const taxaAtiva = mod ? saudeSimOverrides.get(norm) : pad.taxaPadrao;
  const baseTxt = semBase ? 'sem base' : ('R$ ' + nf(pad.baseReal, pad.baseReal >= 100 ? 0 : 1) + ' mi');
  const nomeCurto = ct.curta
   .replace('Cota-Parte ', '')
   .replace('Transf. Estados (1.7.2.9.53)', 'Transf. Est. (53)')
   .replace('Transf. União (1.7.1.9.61)', 'Transf. União (61)');
  const tipTitle = ct.cod + ' · ' + ct.curta + ' · Base 2025: ' + baseTxt + ' · Padrão 2026–2040: ' + formatarTaxaInput(pad.taxaPadrao) + '% a.a. (' + pad.origemTaxa + ')';
  return '<div class="fp-rl-sim-row' + (mod ? ' is-modified' : '') + (semBase ? ' is-disabled' : '') + '" data-saude-sim-card="' + norm + '" title="' + escapeHTML(tipTitle) + '">' +
   '<div class="fp-rl-sim-name-col">' +
    '<i class="fp-rl-sim-dot" style="background:' + ct.cor + '" aria-hidden="true"></i>' +
    '<span class="fp-rl-sim-lbl">' + escapeHTML(nomeCurto) + '</span>' +
    '<span class="fp-rl-sim-base">' + escapeHTML(baseTxt) + '</span>' +
   '</div>' +
   '<div class="fp-rl-sim-stepper">' +
    '<button type="button" class="fp-rl-sim-step" data-saude-step="-0.5" data-saude-key="' + norm + '"' + (semBase ? ' disabled' : '') + ' aria-label="Reduzir crescimento real de ' + escapeHTML(ct.curta) + ' em 0,5 p.p.">−</button>' +
    '<span class="fp-rl-sim-val-wrap">' +
     '<input type="text" inputmode="decimal" class="fp-rl-sim-input" data-saude-key="' + norm + '" value="' + escapeHTML(semBase ? '0,0' : formatarTaxaInput(taxaAtiva)) + '"' + (semBase ? ' disabled' : '') + ' aria-label="Crescimento real anual 2026–2040 de ' + escapeHTML(ct.curta) + ' em %">' +
     '<span class="fp-rl-sim-pct" aria-hidden="true">%</span>' +
    '</span>' +
    '<button type="button" class="fp-rl-sim-step" data-saude-step="0.5" data-saude-key="' + norm + '"' + (semBase ? ' disabled' : '') + ' aria-label="Aumentar crescimento real de ' + escapeHTML(ct.curta) + ' em 0,5 p.p.">+</button>' +
   '</div>' +
  '</div>';
 }

 function fecharModalSimSaude(){
  const modal = el('fpRlSaudeSimModal');
  if (modal) modal.classList.remove('open');
  const link = el('fpRlSaudeSimOpenLink');
  if (link) link.setAttribute('aria-expanded', 'false');
 }

 function abrirModalSimSaude(){
  const modal = el('fpRlSaudeSimModal');
  if (!modal || !ehCenarioProjetado()) return;
  modal.classList.add('open');
  const link = el('fpRlSaudeSimOpenLink');
  if (link) link.setAttribute('aria-expanded', 'true');
  const card = el('fpRlSaudeSimulador');
  if (card && card.classList.contains('is-dragged')){
   const r = card.getBoundingClientRect();
   const maxL = Math.max(8, window.innerWidth - r.width - 8);
   const maxT = Math.max(8, window.innerHeight - 52);
   card.style.left = Math.max(8, Math.min(maxL, r.left)) + 'px';
   card.style.top = Math.max(8, Math.min(maxT, r.top)) + 'px';
  }
 }

 function fecharModalTabelaSaude(){
  const modal = el('fpRlSaudeTblModal');
  if (modal) modal.classList.remove('open');
  const link = el('fpRlSaudeTblOpenLink');
  if (link) link.setAttribute('aria-expanded', 'false');
 }

 function abrirModalTabelaSaude(){
  const modal = el('fpRlSaudeTblModal');
  if (!modal) return;
  modal.classList.add('open');
  const link = el('fpRlSaudeTblOpenLink');
  if (link) link.setAttribute('aria-expanded', 'true');
  const card = el('fpRlSaudeTblCard');
  if (card && card.classList.contains('is-dragged')){
   const r = card.getBoundingClientRect();
   const maxL = Math.max(8, window.innerWidth - r.width - 8);
   const maxT = Math.max(8, window.innerHeight - 52);
   card.style.left = Math.max(8, Math.min(maxL, r.left)) + 'px';
   card.style.top = Math.max(8, Math.min(maxT, r.top)) + 'px';
  }
 }

 function renderizarSimuladorSaudeUI(d25, d33, d40, total2040Padrao){
  const triggerWrap = el('fpRlSaudeSimTriggerWrap');
  const grid = el('fpRlSaudeSimGrid');
  if (!grid) return;
  if (!ultimaSerieNominal.length || !d40?.tem || !ehCenarioProjetado()){
   if (triggerWrap) triggerWrap.hidden = true;
   fecharModalSimSaude();
   return;
  }
  if (triggerWrap) triggerWrap.hidden = false;

  const col1 = SAUDE_SIM_TODAS.slice(0, 5);
  const col2 = SAUDE_SIM_TODAS.slice(5, 10);

  grid.innerHTML =
   '<div class="fp-rl-sim-col">' +
    col1.map(montarLinhaSimSaude).join('') +
   '</div>' +
   '<div class="fp-rl-sim-col">' +
    col2.map(montarLinhaSimSaude).join('') +
   '</div>';

  const temAlt = saudeSimOverrides.size > 0;
  if (el('fpRlSaudeSimReset')) el('fpRlSaudeSimReset').hidden = !temAlt;

  let textoResumo = '';
  let ehNeg = false;
  if (temAlt){
   const diffBase = (d40?.total || 0) - (total2040Padrao || 0);
   const pctBase = total2040Padrao > 0 ? (diffBase / total2040Padrao) : null;
   const diffMin = diffBase * 0.15;
   if (Math.abs(diffBase) >= 0.05){
    const sinal = diffBase > 0 ? '+' : '−';
    const pctTxt = pctBase != null ? (' (' + (diffBase > 0 ? '+' : '−') + pct(Math.abs(pctBase), 1) + ')') : '';
    textoResumo = 'Base 2040: ' + sinal + 'R$ ' + nf(Math.abs(diffBase), 1) + ' mi' + pctTxt + ' · Mín. 15%: ' + sinal + 'R$ ' + nf(Math.abs(diffMin), 1) + ' mi';
    ehNeg = diffBase < 0;
   }
  }

  for (const resEl of [el('fpRlSaudeSimResumo'), el('fpRlSaudeSimResumoInline')]){
   if (!resEl) continue;
   if (!textoResumo){
    resEl.hidden = true;
    resEl.textContent = '';
   } else {
    resEl.textContent = textoResumo;
    resEl.classList.toggle('is-neg', ehNeg);
    resEl.hidden = false;
   }
  }
 }

 function recalcularPorSimuladorSaude(){
  if (!ultimaSerie.length) return;
  renderizarGraficoSaudeLrf('fpRlGraficoSaude', ultimaSerie, ultimoModoValor, ultimoIndEscaladoMap);
 }

 function aplicarTaxaSimuladorSaude(norm, novaTaxaDec){
  if (!ehCenarioProjetado() || !Number.isFinite(novaTaxaDec)) return;
  const pad = saudeSimTaxasPadrao.get(norm);
  if (!pad || !(pad.baseReal > 0.0005)) return;
  const padArred = Math.round(pad.taxaPadrao * 1000) / 1000;
  if (Math.abs(novaTaxaDec - pad.taxaPadrao) < 0.00055 || Math.abs(novaTaxaDec - padArred) < 0.0001){
   saudeSimOverrides.delete(norm);
  } else {
   saudeSimOverrides.set(norm, novaTaxaDec);
  }
  recalcularPorSimuladorSaude();
 }

 function renderizarGraficoSaudeLrf(containerId, serie, modoValor, indMap){
  const host = el(containerId);
  const legEl = el('fpRlSaudeLegenda');
  const tbody = el('fpRlSaudeBody');
  const tfoot = el('fpRlSaudeFoot');
  const anEl = el('fpAnaliseSaude');
  if (!host) return;

  const ehBase = !ehCenarioProjetado();
  const unid = (ehBase || modoValor === 'real') ? 'R$ mi · dez/2026' : 'R$ mi · nominal';
  if (el('fpRlSaudeSub')){
   el('fpRlSaudeSub').textContent = 'Com a nova dinâmica dos impostos sobre consumo, é importante ajustar o comportamento de todas as receitas municipais.';
  }

  const { seriesPadraoPorNorm, seriesAtivasPorNorm, cenInflProj } = construirProjecaoSaude2026_2040(ultimaSerieNominal);
  const ANOS_HIST = [2019, 2020, 2021, 2022, 2023, 2024, 2025];
  const porAno = new Map((serie || []).map(r => [r.ano, r]));
  const mapaInd = indMap instanceof Map ? indMap : new Map();

  const dados = ANOS_HIST.map(ano => {
   const r = porAno.get(ano);
   const ind = mapaInd.get(ano) || null;
   const pctAplicado = ind ? ind.aspsPct : null;
   const valAplicado = ind ? ind.aspsVal : null;
   if (!r) return { ano, projetado: false, proprios: 0, transf: 0, ibs: 0, total: 0, deducoes: 0, detalhe: {}, pctAplicado, valAplicado, tem: false };
   const detalhe = {};
   let proprios = 0, transf = 0;
   for (const ct of CONTAS_SAUDE_GRAF){
    const v = Math.max(0, r.detalheSaude?.[ct.norm] || 0);
    detalhe[ct.norm] = v;
    if (ct.grupo === 'proprio') proprios += v;
    else transf += v;
   }
   for (const ctIbs of CONTAS_MDE_IBS) detalhe[ctIbs.norm] = 0;
   const total = proprios + transf;
   const deducoes = Math.max(0, r.saudeDeducoes || 0);
   return { ano, projetado: false, proprios, transf, ibs: 0, total, deducoes, detalhe, pctAplicado, valAplicado, tem: total > 0 };
  });

  // Constrói os exercícios projetados de 2026 a 2040 (em Cenário Base: 0% inflação e 0% crescimento real)
  let total2040Padrao = 0;
  for (let ano = 2026; ano <= ANO_SAUDE_FIM; ano++){
   const infl26 = (ehBase || modoValor === 'real') ? 1 : inflacaoAcumulada(anoPrecos, ano, cenInflProj);
   const detAno = {};
   let propAno = 0, transfAno = 0, ibsAno = 0, totPadAno = 0;

   for (const ct of CONTAS_SAUDE_GRAF){
    const vPad = (seriesPadraoPorNorm.get(ct.norm)?.get(ano) ?? 0) * infl26;
    totPadAno += vPad;
    const vAtv = Math.max(0, (seriesAtivasPorNorm.get(ct.norm)?.get(ano) ?? 0) * infl26);
    detAno[ct.norm] = vAtv;
    if (ct.grupo === 'proprio') propAno += vAtv;
    else transfAno += vAtv;
   }
   for (const ctIbs of CONTAS_MDE_IBS){
    const vIbs = Math.max(0, (seriesAtivasPorNorm.get(ctIbs.norm)?.get(ano) ?? 0) * infl26);
    totPadAno += vIbs;
    detAno[ctIbs.norm] = vIbs;
    ibsAno += vIbs;
   }
   if (ano === ANO_SAUDE_FIM) total2040Padrao = totPadAno;

   const totAno = propAno + transfAno + ibsAno;
   dados.push({
    ano,
    projetado: true,
    proprios: propAno,
    transf: transfAno,
    ibs: ibsAno,
    total: totAno,
    deducoes: 0,
    detalhe: detAno,
    pctAplicado: null,
    valAplicado: null,
    tem: totAno > 0
   });
  }

  if (!dados.some(d => d.tem)){
   host.innerHTML = '<p class="fp-sf-empty">Sem registros das contas de impostos para saúde (2019–2040) para este município.</p>';
   if (legEl) legEl.innerHTML = '';
   if (tbody) tbody.innerHTML = '';
   if (tfoot) tfoot.innerHTML = '';
   if (anEl) anEl.innerHTML = '<p>Sem registros suficientes das contas de impostos no SICONFI (2019–2025) para gerar a leitura analítica deste município.</p>';
   if (el('fpRlSaudeSimTriggerWrap')) el('fpRlSaudeSimTriggerWrap').hidden = true;
   if (el('fpRlSaudeTblOpenLink')) el('fpRlSaudeTblOpenLink').hidden = true;
   fecharModalSimSaude();
   fecharModalTabelaSaude();
   return;
  }

  const pesoPorNorm = new Map();
  for (const ct of CONTAS_SAUDE_TODAS){
   const soma = dados.reduce((acc, d) => acc + Math.max(0, d.detalhe[ct.norm] || 0), 0);
   pesoPorNorm.set(ct.norm, soma);
  }
  const contasEmpilhadas = [...CONTAS_SAUDE_TODAS];
  const contasAtivas = contasEmpilhadas.filter(ct => (pesoPorNorm.get(ct.norm) || 0) > 0.0005);

  const idx2025 = dados.findIndex(d => d.ano === ANO_FIM);
  const temProj = idx2025 >= 0 && idx2025 < dados.length - 1;
  const minConstPct = 15;
  const temPct = dados.some(d => !d.projetado && d.pctAplicado != null && Number.isFinite(d.pctAplicado));

  if (legEl){
   const pillsContas = contasAtivas.map(ct =>
    '<span class="fp-rl-leg-pill"><i style="background:' + ct.cor + '"></i>' + escapeHTML(ct.curta) + '</span>'
   ).join('');
   const pillMin15 = '<span class="fp-rl-leg-pill"><i class="fp-rl-leg-line" style="background:#D94624;height:3px;border-radius:2px"></i>Mínimo constitucional ASPS (15% de cada barra)</span>';
   const pillAplic15 = temPct
    ? '<span class="fp-rl-leg-pill"><i class="fp-rl-leg-line" style="background:#0C1530;height:2.5px;border-radius:2px"></i>% aplicado oficial (2019–2025 · RREO/SIOPS)</span>'
    : '';
   legEl.innerHTML = pillsContas + pillMin15 + pillAplic15;
  }

  const maxVal = Math.max(0.01, ...dados.map(d => d.total));
  const bruto = maxVal / 4;
  const ordem = Math.pow(10, Math.floor(Math.log10(bruto || 1)));
  const passo = ([1, 2, 2.5, 5, 10].find(m => m * ordem >= bruto) ?? 10) * ordem;
  const maxY = Math.max(passo, Math.ceil((maxVal * 1.10) / passo) * passo);

  const W = 900, padL = 66, padR = 54, padT = 44, padB = temPct ? 56 : 34;
  const H = temPct ? 346 : 324;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const nAnos = dados.length;
  const yPos = v => padT + plotH - (v / maxY) * plotH;
  const stepX = plotW / Math.max(1, nAnos);
  const barW = Math.min(48, Math.max(11, stepX * 0.64));
  const fmtCurto = v => v >= 1000 ? (nf(v / 1000, 2) + ' bi') : nf(v, v >= 100 ? 0 : 1);
  const anosRotuloX = new Set([2019, 2020, 2021, 2022, 2023, 2024, 2025, 2027, 2029, 2031, 2033, 2035, 2037, 2040]);
  const anosTopoVal = new Set([2019, 2025, 2029, 2033, 2037, 2040]);

  let defs = '<defs>';
  dados.forEach((d, j) => {
   const cx = padL + stepX * (j + 0.5);
   const xBar = cx - barW / 2;
   const dClip = pathTopoArredondado(xBar, yPos(d.total), yPos(0), barW, 5);
   defs += '<clipPath id="fpRlSaudeClip' + j + '"><path d="' + dClip + '"/></clipPath>';
  });
  defs += '</defs>';

  let out = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Receitas de impostos para cálculo do gasto com saúde (LRF) empilhadas de 2019 a 2040">' + defs +
   '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="transparent"/>';

  if (temProj){
   const xDiv = padL + stepX * (idx2025 + 1);
   out += '<rect x="' + xDiv.toFixed(1) + '" y="' + padT + '" width="' + (W - padR - xDiv).toFixed(1) + '" height="' + plotH + '" fill="#F9F4EB"/>';
   out += '<line x1="' + xDiv.toFixed(1) + '" x2="' + xDiv.toFixed(1) + '" y1="' + padT + '" y2="' + (padT + plotH) + '" stroke="#E3D5BE" stroke-dasharray="4 3"/>';
   out += '<text x="' + (padL + 6) + '" y="' + (padT + 13) + '" font-size="10" font-weight="700" fill="#5E4B3C">Realizado</text>';
   out += '<text x="' + (xDiv + 6).toFixed(1) + '" y="' + (padT + 13) + '" font-size="10" font-weight="700" fill="#008A5B">' + (ehBase ? 'Cenário Base (2026–2040)' : 'Projeção (2026–2040)') + '</text>';
  }

  for (const [mAno, mLbl] of [[2027, '2027 · IBS'], [2033, '2033 · Fim ISS/ICMS']]){
   const jm = dados.findIndex(r => r.ano === mAno);
   if (jm > 0 && jm < nAnos){
    const xm = padL + stepX * (jm + 0.5);
    out += '<line x1="' + xm.toFixed(1) + '" x2="' + xm.toFixed(1) + '" y1="22" y2="' + (padT + plotH) + '" stroke="#E3D5BE" stroke-dasharray="2 3"/>';
    out += '<text x="' + xm.toFixed(1) + '" y="14" text-anchor="middle" font-size="9.5" font-weight="700" fill="#5E4B3C">' + mLbl + '</text>';
   }
  }

  for (let v = 0; v <= maxY + passo * 0.001; v += passo){
   const yy = yPos(v);
   const isZero = Math.abs(v) < 1e-6;
   out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="#E3D5BE" stroke-width="' + (isZero ? '1.2' : '1') + '"/>';
   const lblY = isZero ? '0' : (v >= 10000 ? (nf(v / 1000, 1) + ' bi') : nf(v, v >= 100 ? 0 : 1));
   out += '<text x="' + (padL - 9) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end" font-size="12" fill="#5E4B3C">' + lblY + '</text>';
  }

  out += '<rect data-lrf-band x="0" y="' + padT + '" width="' + Math.max(14, stepX - 3).toFixed(1) + '" height="' + plotH + '" rx="5" fill="#E2F5EE" fill-opacity="0.72" visibility="hidden"/>';

  dados.forEach((d, j) => {
   const cx = padL + stepX * (j + 0.5);
   const xBar = cx - barW / 2;
   const op = d.projetado ? '0.84' : '1';

   if (d.tem){
    let acum = 0;
    let prevSeg = false;
    out += '<g data-lrf-col="' + j + '" clip-path="url(#fpRlSaudeClip' + j + ')">';
    for (const ct of contasEmpilhadas){
     const val = Math.max(0, d.detalhe[ct.norm] || 0);
     if (!(val > 0.0001)) continue;
     const yBot = yPos(acum);
     const yTop = yPos(acum + val);
     const hSeg = Math.max(0, yBot - yTop);
     if (hSeg > 0){
      out += '<rect x="' + xBar.toFixed(1) + '" y="' + yTop.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + hSeg.toFixed(1) + '" fill="' + ct.cor + '" fill-opacity="' + op + '"/>';
      if (prevSeg && hSeg >= 1.2){
       out += '<line x1="' + xBar.toFixed(1) + '" x2="' + (xBar + barW).toFixed(1) + '" y1="' + yBot.toFixed(1) + '" y2="' + yBot.toFixed(1) + '" stroke="#FFFFFF" stroke-opacity="0.55" stroke-width="0.8"/>';
      }
      prevSeg = true;
     }
     acum += val;
    }
    out += '</g>';

    const mostrarVal = nAnos <= 10 || anosTopoVal.has(d.ano) || j === 0 || j === nAnos - 1;
    if (mostrarVal){
     const isDest = d.ano === 2025 || j === nAnos - 1;
     const yTopTot = yPos(d.total);
     out += '<text x="' + cx.toFixed(1) + '" y="' + Math.max(padT - 6, yTopTot - 6).toFixed(1) + '" text-anchor="middle" font-size="10" font-weight="' + (isDest ? '700' : '600') + '" fill="' + (isDest ? '#0C1530' : '#2B1D12') + '">' + fmtCurto(d.total) + '</text>';
    }
   }

   const mostrarAno = nAnos <= 10 || anosRotuloX.has(d.ano) || j === 0 || j === nAnos - 1;
   if (mostrarAno){
    const isDest = d.ano === 2025 || j === nAnos - 1;
    const yAnoLbl = padT + plotH + 17;
    const fsAno = d.projetado ? '11.5' : '10.6';
    out += '<text x="' + cx.toFixed(1) + '" y="' + yAnoLbl.toFixed(1) + '" text-anchor="middle" font-size="' + fsAno + '" font-weight="' + (isDest ? '700' : '600') + '" fill="' + (d.projetado ? '#00603F' : '#5E4B3C') + '">' + d.ano + '</text>';
   }
  });

  // Marcação individual do mínimo constitucional (15% do total de cada barra, na mesma escala em R$ milhões)
  let ultimoMarcador = null;
  dados.forEach((d, j) => {
   if (!d.tem || !(d.total > 0)) return;
   const cx = padL + stepX * (j + 0.5);
   const xBar = cx - barW / 2;
   const x1 = xBar - 2.5;
   const x2 = xBar + barW + 2.5;
   const yMin = yPos(d.total * 0.15);
   out += '<g data-lrf-min15="' + j + '" pointer-events="none">';
   out += '<line x1="' + x1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y1="' + yMin.toFixed(1) + '" y2="' + yMin.toFixed(1) + '" stroke="#FFFFFF" stroke-width="4.2" stroke-linecap="round" stroke-opacity="0.92"/>';
   out += '<line x1="' + x1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y1="' + yMin.toFixed(1) + '" y2="' + yMin.toFixed(1) + '" stroke="#D94624" stroke-width="2.2" stroke-linecap="round"/>';
   out += '</g>';
   ultimoMarcador = { x2, yMin };
  });
  if (ultimoMarcador){
   out += '<text x="' + (ultimoMarcador.x2 + 5).toFixed(1) + '" y="' + (ultimoMarcador.yMin + 3.5).toFixed(1) + '" text-anchor="start" font-size="9.8" font-weight="700" fill="#D94624">Mín. 15%</text>';
  }

  // Percentual oficial aplicado em Saúde (ASPS · 2019–2025): linha proporcional nas barras + faixa de valores abaixo do eixo X
  if (temPct){
   const ptsAplic = [];
   dados.forEach((d, j) => {
    if (!d.projetado && d.tem && d.total > 0 && d.pctAplicado != null && Number.isFinite(d.pctAplicado)){
     const cx = padL + stepX * (j + 0.5);
     const valAplic = Math.min(maxY * 0.98, d.total * (d.pctAplicado / 100));
     ptsAplic.push({ x: cx, y: yPos(valAplic), pct: d.pctAplicado });
    }
   });
   if (ptsAplic.length > 1){
    const dPathAplic = ptsAplic.map((pt, idx) => (idx === 0 ? 'M' : 'L') + pt.x.toFixed(1) + ' ' + pt.y.toFixed(1)).join(' ');
    out += '<path d="' + dPathAplic + '" fill="none" stroke="#FFFFFF" stroke-width="3.8" stroke-opacity="0.88" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>';
    out += '<path d="' + dPathAplic + '" fill="none" stroke="#0C1530" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>';
   }
   ptsAplic.forEach(pt => {
    const abaixo = pt.pct < minConstPct;
    out += '<circle cx="' + pt.x.toFixed(1) + '" cy="' + pt.y.toFixed(1) + '" r="3.4" fill="' + (abaixo ? '#D94624' : '#0C1530') + '" stroke="#FFFFFF" stroke-width="1.4" pointer-events="none"/>';
   });

   const yPctRow = padT + plotH + 39;
   out += '<text x="' + (padL - 9) + '" y="' + (yPctRow + 3).toFixed(1) + '" text-anchor="end" font-size="9.5" font-weight="700" fill="#0C1530">% Aplic.</text>';
   dados.forEach((d, j) => {
    if (d.projetado) return;
    const cx = padL + stepX * (j + 0.5);
    if (d.pctAplicado != null && Number.isFinite(d.pctAplicado)){
     const abaixo = d.pctAplicado < minConstPct;
     const pctLbl = d.pctAplicado >= 100 ? (nf(d.pctAplicado, 0) + '%') : (nf(d.pctAplicado, 1) + '%');
     const pillW = Math.min(33, Math.max(28, stepX - 2.4));
     out += '<rect x="' + (cx - pillW / 2).toFixed(1) + '" y="' + (yPctRow - 7.5).toFixed(1) + '" width="' + pillW.toFixed(1) + '" height="15" rx="4" fill="' + (abaixo ? '#FCECE8' : '#E2F5EE') + '" stroke="' + (abaixo ? '#F3B3A3' : '#9ADAC3') + '" stroke-width="0.8"/>';
     out += '<text x="' + cx.toFixed(1) + '" y="' + (yPctRow + 3).toFixed(1) + '" text-anchor="middle" font-size="8.4" font-weight="700" fill="' + (abaixo ? '#B83214' : '#00603F') + '">' + pctLbl + '</text>';
    } else {
     out += '<text x="' + cx.toFixed(1) + '" y="' + (yPctRow + 3).toFixed(1) + '" text-anchor="middle" font-size="9" fill="#94A3B8">—</text>';
    }
   });
   if (temProj){
    const xDivPct = padL + stepX * (idx2025 + 1);
    const xProjMid = (xDivPct + (W - padR)) / 2;
    out += '<text x="' + xProjMid.toFixed(1) + '" y="' + (yPctRow + 3).toFixed(1) + '" text-anchor="middle" font-size="9.2" fill="#78685B">Projeção · piso constitucional de 15% sobre a base ASPS</text>';
   }
  }

  out += '<rect x="' + padL + '" y="' + padT + '" width="' + plotW + '" height="' + plotH + '" fill="transparent" style="cursor:crosshair"/>';
  out += '</svg><div class="fp-tooltip" role="tooltip" hidden></div>';
  host.innerHTML = out;

  const svg = host.querySelector('svg');
  const tip = host.querySelector('.fp-tooltip');
  const band = svg?.querySelector('[data-lrf-band]');
  if (svg && tip){
   const clientParaX = ev => {
    try {
     const ctm = svg.getScreenCTM && svg.getScreenCTM();
     if (ctm && typeof DOMPoint !== 'undefined') return new DOMPoint(ev.clientX, ev.clientY).matrixTransform(ctm.inverse()).x;
    } catch (_) {}
    const rect = svg.getBoundingClientRect();
    const scale = Math.min(rect.width / W, rect.height / H);
    return scale > 0 ? (ev.clientX - rect.left - (rect.width - W * scale) / 2) / scale : -1;
   };

   svg.onpointermove = ev => {
    const j = Math.floor((clientParaX(ev) - padL) / stepX);
    if (j < 0 || j >= dados.length || !dados[j].tem){
     tip.hidden = true;
     band?.setAttribute('visibility', 'hidden');
     svg.querySelectorAll('[data-lrf-col]').forEach(g => g.classList.remove('fp-rl-bar-hover'));
     return;
    }
    const d = dados[j];
    const prev = j > 0 && dados[j - 1].tem ? dados[j - 1] : null;
    const yoy = (prev && prev.total > 0) ? (d.total / prev.total - 1) : null;
    const minVal = d.total * 0.15;

    if (band){
     band.setAttribute('x', (padL + stepX * j + 1.5).toFixed(1));
     band.setAttribute('visibility', 'visible');
    }
    svg.querySelectorAll('[data-lrf-col]').forEach(g => g.classList.toggle('fp-rl-bar-hover', Number(g.dataset.lrfCol) === j));

    const itensContas = CONTAS_SAUDE_TODAS
     .map(ct => ({ curta: ct.curta, cor: ct.cor, val: Math.max(0, d.detalhe[ct.norm] || 0) }))
     .filter(x => x.val > 0.0005)
     .sort((a, b) => b.val - a.val);

    const contasHtml = itensContas.length
     ? '<div class="fp-rl-tip-sep" style="color:#E3D5BE;font-size:.71rem"><span>Composição das receitas (' + itensContas.length + ' ativas)</span><b>R$ mi</b></div>' +
       itensContas.map(m => {
        const sh = d.total > 0 ? pct(m.val / d.total, 1) : '—';
        return '<div style="font-size:.73rem"><span><i style="background:' + m.cor + '"></i>' + escapeHTML(m.curta) + ' (' + sh + ')</span><b>' + nf(m.val, 2) + '</b></div>';
       }).join('')
     : '';

    const yoyHtml = yoy != null
     ? '<div><span>Variação vs. ' + prev.ano + '</span><b style="color:' + (yoy >= 0 ? '#E2F5EE' : '#FCECE8') + '">' + (yoy >= 0 ? '+' : '−') + pct(Math.abs(yoy), 1) + '</b></div>'
     : '';

    const dedHtml = !d.projetado && d.deducoes > 0.005
     ? '<div style="color:#FCECE8;font-size:.73rem"><span>Outras deduções já abatidas</span><b>− R$ ' + nf(d.deducoes) + ' mi</b></div>'
     : '';

    const pctTxtTip = (d.pctAplicado != null && Number.isFinite(d.pctAplicado)) ? (nf(d.pctAplicado, 2) + '%') : '—';
    const acimaMin = (d.pctAplicado != null && Number.isFinite(d.pctAplicado)) ? (d.pctAplicado >= minConstPct) : null;
    const pctCorTip = acimaMin === null ? '#E3D5BE' : (acimaMin ? '#E2F5EE' : '#FCECE8');
    const valApurHtml = (d.valAplicado != null && Number.isFinite(d.valAplicado))
     ? '<div><span>Despesa Apurada (RREO A14)</span><b>R$ ' + nf(d.valAplicado) + ' mi</b></div>'
     : '';
    const sit = d.projetado ? (ehBase ? 'Cenário Base' : 'Projeção') : 'Realizado';

    tip.innerHTML =
     '<strong>' + d.ano + ' (' + sit + ') · Base Saúde LRF (' + escapeHTML(unid) + ')</strong>' +
     '<div><span><i style="background:#FFFFFF"></i>Total Base ASPS (LC 141/2012)</span><b>R$ ' + nf(d.total) + ' mi</b></div>' +
     yoyHtml +
     dedHtml +
     '<div class="fp-rl-tip-sep" style="color:#E2F5EE"><span>Mínimo Saúde (15% · LC 141/2012)</span><b>R$ ' + nf(minVal) + ' mi</b></div>' +
     (d.pctAplicado != null ? '<div style="color:' + pctCorTip + '"><span>% Aplicado Oficial (Mín. 15%)</span><b>' + pctTxtTip + (acimaMin ? ' ✓' : ' !') + '</b></div>' : '') +
     valApurHtml +
     contasHtml;

    tip.hidden = false;
    const box = host.getBoundingClientRect();
    const svgRect = svg.getBoundingClientRect();
    const relX = ev.clientX - box.left;
    const left = Math.max(6, Math.min(box.width - tip.offsetWidth - 6, relX - tip.offsetWidth / 2));
    // Ancora o topo do balão exatamente a partir da parte inferior da barra de dados (yPos(0))
    const baseBarraPx = (svgRect.top - box.top) + ((padT + plotH) / H) * svgRect.height + 4;
    tip.style.left = left.toFixed(0) + 'px';
    tip.style.top = baseBarraPx.toFixed(0) + 'px';
    tip.style.bottom = 'auto';
   };

   svg.onpointerleave = () => {
    tip.hidden = true;
    band?.setAttribute('visibility', 'hidden');
    svg.querySelectorAll('[data-lrf-col]').forEach(g => g.classList.remove('fp-rl-bar-hover'));
   };
  }

  // Exibe o link "Planilha com a previsão anual" e popula a janela modal (2025–2040, sem coluna Código, apenas abreviação e ocultando receitas zeradas)
  const dadosTabela = dados.filter(d => d.ano >= ANO_SAUDE_TBL_INI && d.ano <= ANO_SAUDE_FIM);
  const contasTabela = SAUDE_TBL_OCULTAR_ZERADAS
   ? CONTAS_SAUDE_TODAS.filter(ct => dadosTabela.some(d => (d.detalhe[ct.norm] || 0) > SAUDE_TBL_LIMIAR_ZERO))
   : CONTAS_SAUDE_TODAS;

  if (el('fpRlSaudeTblOpenLink')) el('fpRlSaudeTblOpenLink').hidden = false;
  if (el('fpRlSaudeTblSub')){
   const munLbl = (municipio?.nome ? (municipio.nome + (municipio.uf ? ' - ' + municipio.uf : '')) : 'Município');
   el('fpRlSaudeTblSub').textContent = munLbl + ' · Saúde (LRF / ASPS · ' + ANO_SAUDE_TBL_INI + '–' + ANO_SAUDE_FIM + ' · ' + (ehBase ? 'Cenário Base' : 'Cenário Projetado') + ')';
  }
  if (el('fpRlSaudeTblUnid')){
   el('fpRlSaudeTblUnid').textContent = 'Valores em ' + unid;
  }
  const thead = el('fpRlSaudeHead') || el('fpRlSaudeTabela')?.querySelector('thead');
  if (thead){
   thead.innerHTML = '<tr><th scope="col">Receita</th>' + dadosTabela.map(d =>
    '<th scope="col"' + (d.projetado ? ' class="col-proj"' : '') + '>' + d.ano + '</th>'
   ).join('') + '</tr>';
  }
  if (tbody){
   tbody.innerHTML = contasTabela.map(ct => {
    const abrev = String(ct.curta || '').replace(/\s*\(\d[\d.]+\)$/, '').trim();
    const cols = dadosTabela.map(d => {
     const v = d.detalhe[ct.norm] || 0;
     return '<td' + (d.projetado ? ' class="col-proj"' : '') + '>' + (v > SAUDE_TBL_LIMIAR_ZERO ? nf(v) : '—') + '</td>';
    }).join('');
    return '<tr><td title="' + escapeHTML(ct.cod + ' · ' + (ultimoDescPorNorm?.get(ct.norm) || ct.descPadrao)) + '"><span class="fp-edu-tbl-name"><i style="width:9px;height:9px;border-radius:2px;background:' + ct.cor + ';display:inline-block;flex:none"></i><strong>' + escapeHTML(abrev) + '</strong></span></td>' + cols + '</tr>';
   }).join('');
  }
  if (tfoot){
   const totCols = dadosTabela.map(d => '<td' + (d.projetado ? ' class="col-proj"' : '') + '>' + (d.tem ? nf(d.total) : '—') + '</td>').join('');
   const minCols = dadosTabela.map(d => '<td' + (d.projetado ? ' class="col-proj"' : '') + '>' + (d.tem ? nf(d.total * 0.15) : '—') + '</td>').join('');
   tfoot.innerHTML =
    '<tr><td>Total das Receitas (Base ASPS · LRF)</td>' + totCols + '</tr>' +
    '<tr class="is-mde-min"><td>Mínimo Constitucional Saúde (15%)</td>' + minCols + '</tr>';
  }

  const d25 = dados.find(d => d.ano === 2025 && d.tem) || dados.filter(d => !d.projetado && d.tem).at(-1) || null;
  const d33 = dados.find(d => d.ano === 2033 && d.tem) || null;
  const d40 = dados.find(d => d.ano === ANO_SAUDE_FIM && d.tem) || dados.filter(d => d.projetado && d.tem).at(-1) || null;

  if (anEl){
   const histValidos = dados.filter(d => !d.projetado && d.tem);
   const prim = histValidos[0];
   const ultHist = d25 || histValidos.at(-1);
   const varHist = (prim && ultHist && prim.ano !== ultHist.ano && prim.total > 0) ? (ultHist.total / prim.total - 1) : null;
   const varHistTxt = varHist == null ? ''
    : (', variação ' + (modoValor === 'real' ? 'real' : 'nominal') + ' de <span class="' + (varHist >= 0 ? 'fp-an-gain' : 'fp-an-warn') + '">' + (varHist >= 0 ? '+' : '−') + pct(Math.abs(varHist), 1) + '</span> desde ' + prim.ano);
   const ultComPct = [...histValidos].reverse().find(d => d.pctAplicado != null && Number.isFinite(d.pctAplicado));
   const cumprTxt = ultComPct
    ? (' No Relatório Resumido de Execução Orçamentária (RREO - Anexo 14), a aplicação oficial em ' + ultComPct.ano + ' foi de <span class="' + (ultComPct.pctAplicado >= minConstPct ? 'fp-an-gain' : 'fp-an-warn') + '">' + nf(ultComPct.pctAplicado, 2) + '%</span>' + (ultComPct.valAplicado != null ? ' (R$ ' + nf(ultComPct.valAplicado) + ' mi)' : '') + (ultComPct.pctAplicado >= minConstPct ? ', cumprindo o piso de 15%.' : ', abaixo do piso de 15%.'))
    : '';
   const issIcmsHoje = ultHist
    ? Math.max(0, (ultHist.detalhe?.['11145110'] || 0) + (ultHist.detalhe?.['11145120'] || 0) + (ultHist.detalhe?.['17215000'] || 0))
    : 0;
   const shareIssIcmsHoje = (ultHist && ultHist.total > 0) ? (issIcmsHoje / ultHist.total) : null;
   const shareIbs33 = (d33 && d33.total > 0) ? (d33.ibs / d33.total) : null;
   const shareIbs40 = (d40 && d40.total > 0) ? (d40.ibs / d40.total) : null;
   const xTxt = shareIssIcmsHoje != null ? pct(shareIssIcmsHoje, 1) : '—';
   const yTxt = shareIbs33 != null ? pct(shareIbs33, 1) : '—';
   const zTxt = shareIbs40 != null ? pct(shareIbs40, 1) : '—';
   const clsY = (shareIbs33 != null && shareIssIcmsHoje != null) ? (shareIbs33 >= shareIssIcmsHoje ? 'fp-an-gain' : 'fp-an-warn') : 'fp-an-hi';
   const clsZ = (shareIbs40 != null && shareIssIcmsHoje != null) ? (shareIbs40 >= shareIssIcmsHoje ? 'fp-an-gain' : 'fp-an-warn') : 'fp-an-hi';

   anEl.innerHTML =
    '<p>Em ' + (ultHist?.ano || 2025) + ', a base de impostos para Ações e Serviços Públicos de Saúde (ASPS) somou <span class="fp-an-hi">R$ ' + nf(ultHist?.total || 0) + ' mi</span>' + varHistTxt + '.' + cumprTxt + '</p>' +
    '<p>Hoje as arrecadações de ISS e ICMS somadas representam <span class="fp-an-hi">' + xTxt + '</span> do total considerado para o cálculo das despesas com saúde. A previsão é que a participação das receitas de IBS represente <span class="' + clsY + '">' + yTxt + '</span> em 2033, e <span class="' + clsZ + '">' + zTxt + '</span> em 2040, representando uma alteração na disponibilidade de recursos para o orçamento da saúde e das demais áreas do Município.</p>';
  }

  renderizarSimuladorSaudeUI(d25, d33, d40, total2040Padrao);
 }

 // Gráfico: Evolução da Receita 1.3.2.1.01.0.0 (Remuneração de Depósitos Bancários · 2019–2025)
 function renderizarGraficoRendimentosDepositos(containerId, serie, modoValor){
  const host = el(containerId);
  const anEl = el('fpAnaliseRendimentos');
  if (!host) return;

  const unid = modoValor === 'real' ? 'R$ mi · dez/2026' : 'R$ mi · nominal';
  if (el('fpRlRendSub')){
   el('fpRlRendSub').textContent = 'Evolução anual dos rendimentos financeiros · SICONFI/DCA (2019–2025 · ' + unid + ')';
  }

  const ANOS_REND = [2019, 2020, 2021, 2022, 2023, 2024, 2025];
  const porAno = new Map((serie || []).map(r => [r.ano, r]));
  const dados = ANOS_REND.map(ano => {
   const r = porAno.get(ano);
   const val = (r && Number.isFinite(r.rendDepositos)) ? Math.max(0, r.rendDepositos) : null;
   const rc = (r && Number.isFinite(r.rc) && r.rc > 0) ? r.rc : null;
   return { ano, val, rc, origem: r?.rendDepositosOrigem || null, tem: val !== null };
  });

  const validos = dados.filter(d => d.tem);
  if (!validos.length || !validos.some(d => d.val > 0)){
   host.innerHTML = '<p class="fp-sf-empty">Sem registros da receita 1.3.2.1.01.0.0 (Remuneração de Depósitos Bancários) entre 2019 e 2025 para este município.</p>';
   if (anEl){
    anEl.innerHTML =
     '<p>Não foram encontrados registros realizados de Remuneração de Depósitos Bancários (1.3.2.1.01.0.0) no SICONFI entre 2019 e 2025 para este município.</p>' +
     '<p>Em geral, a evolução dessa receita é explicada por dois fatores centrais: <span class="fp-an-hi">Disponibilidade de Caixa</span> (volume de recursos aplicados) e <span class="fp-an-hi">Selic alta</span> (taxa básica de juros que remunera as aplicações financeiras).</p>';
   }
   return;
  }

  const maxVal = Math.max(0.01, ...validos.map(d => d.val));
  const bruto = maxVal / 4;
  const ordem = Math.pow(10, Math.floor(Math.log10(bruto || 1)));
  const passo = ([1, 2, 2.5, 5, 10].find(m => m * ordem >= bruto) ?? 10) * ordem;
  const maxY = Math.max(passo, Math.ceil((maxVal * 1.12) / passo) * passo);

  const W = 540, H = 264, padL = 56, padR = 16, padT = 24, padB = 32;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const yPos = v => padT + plotH - (v / maxY) * plotH;
  const stepX = plotW / dados.length;
  const barW = Math.min(44, Math.max(18, stepX * 0.56));
  const fmtCurto = v => v >= 1000 ? (nf(v / 1000, 2) + ' bi') : nf(v, v >= 100 ? 0 : (v >= 10 ? 1 : 2));

  let out = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Evolução anual da receita 1.3.2.1.01.0.0 Remuneração de Depósitos Bancários de 2019 a 2025">';
  out += '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="transparent"/>';

  for (let v = 0; v <= maxY + passo * 0.001; v += passo){
   const yy = yPos(v);
   const isZero = Math.abs(v) < 1e-6;
   out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="' + (isZero ? '#E3D5BE' : '#E3D5BE') + '" stroke-width="' + (isZero ? '1.2' : '1') + '"/>';
   const lblY = isZero ? '0' : (v >= 10000 ? (nf(v / 1000, 1) + ' bi') : nf(v, v >= 100 ? 0 : (passo < 1 ? 2 : 1)));
   out += '<text x="' + (padL - 9) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end" font-size="12" fill="#5E4B3C">' + lblY + '</text>';
  }

  out += '<rect data-rend-band x="0" y="' + padT + '" width="' + Math.max(20, stepX - 6).toFixed(1) + '" height="' + plotH + '" rx="6" fill="#E2F5EE" fill-opacity="0.65" visibility="hidden"/>';

  dados.forEach((d, j) => {
   const cx = padL + stepX * (j + 0.5);
   const xBar = cx - barW / 2;
   out += '<text x="' + cx.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="12" font-weight="' + (j === dados.length - 1 ? '700' : '600') + '" fill="#5E4B3C">' + d.ano + '</text>';
   if (!d.tem) return;
   const yTop = yPos(d.val);
   const yBase = yPos(0);
   const dPath = pathTopoArredondado(xBar, yTop, yBase, barW, 5);
   if (dPath){
    out += '<path data-rend-col="' + j + '" d="' + dPath + '" fill="' + COR_LIQUIDO + '"/>';
   }
   if (d.val > 0){
    out += '<text x="' + cx.toFixed(1) + '" y="' + Math.max(13, yTop - 6).toFixed(1) + '" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0C1530">' + fmtCurto(d.val) + '</text>';
   }
  });

  out += '<rect x="' + padL + '" y="' + padT + '" width="' + plotW + '" height="' + plotH + '" fill="transparent" style="cursor:crosshair"/>';
  out += '</svg><div class="fp-tooltip" role="tooltip" hidden></div>';
  host.innerHTML = out;

  const svg = host.querySelector('svg');
  const tip = host.querySelector('.fp-tooltip');
  const band = svg?.querySelector('[data-rend-band]');
  if (svg && tip){
   const clientParaX = ev => {
    try {
     const ctm = svg.getScreenCTM && svg.getScreenCTM();
     if (ctm && typeof DOMPoint !== 'undefined') return new DOMPoint(ev.clientX, ev.clientY).matrixTransform(ctm.inverse()).x;
    } catch (_) {}
    const rect = svg.getBoundingClientRect();
    const scale = Math.min(rect.width / W, rect.height / H);
    return scale > 0 ? (ev.clientX - rect.left - (rect.width - W * scale) / 2) / scale : -1;
   };

   svg.onpointermove = ev => {
    const j = Math.floor((clientParaX(ev) - padL) / stepX);
    if (j < 0 || j >= dados.length || !dados[j].tem){
     tip.hidden = true;
     band?.setAttribute('visibility', 'hidden');
     svg.querySelectorAll('[data-rend-col]').forEach(p => p.classList.remove('fp-rl-bar-hover'));
     return;
    }
    const d = dados[j];
    const prev = j > 0 && dados[j - 1].tem ? dados[j - 1] : null;
    const yoy = (prev && prev.val > 0) ? (d.val / prev.val - 1) : null;
    const shareRc = (d.rc && d.rc > 0) ? (d.val / d.rc) : null;

    if (band){
     band.setAttribute('x', (padL + stepX * j + 3).toFixed(1));
     band.setAttribute('visibility', 'visible');
    }
    svg.querySelectorAll('[data-rend-col]').forEach(p => p.classList.toggle('fp-rl-bar-hover', Number(p.dataset.rendCol) === j));

    const yoyHtml = yoy != null
     ? '<div><span>Variação vs. ' + prev.ano + '</span><b style="color:' + (yoy >= 0 ? '#E2F5EE' : '#FCECE8') + '">' + (yoy >= 0 ? '+' : '−') + pct(Math.abs(yoy), 1) + '</b></div>'
     : '';
    const rcHtml = shareRc != null
     ? '<div><span>% da Receita Corrente</span><b>' + pct(shareRc, 2) + '</b></div>'
     : '';
    const origHtml = d.origem
     ? '<div style="color:#5E4B3C;font-size:.72rem;margin-top:3px"><span>Conta SICONFI</span><b>' + escapeHTML(d.origem) + '</b></div>'
     : '';

    tip.innerHTML =
     '<strong>' + d.ano + ' · Depósitos Bancários (' + escapeHTML(unid) + ')</strong>' +
     '<div><span><i style="background:' + COR_LIQUIDO + '"></i>Receita 1.3.2.1.01.0.0</span><b>R$ ' + nf(d.val, 2) + ' mi</b></div>' +
     yoyHtml + rcHtml + origHtml;

    tip.hidden = false;
    const box = host.getBoundingClientRect();
    const relX = ev.clientX - box.left;
    const left = relX + 18 + tip.offsetWidth <= box.width ? relX + 18 : Math.max(6, relX - 18 - tip.offsetWidth);
    tip.style.left = left.toFixed(0) + 'px';
   };

   svg.onpointerleave = () => {
    tip.hidden = true;
    band?.setAttribute('visibility', 'hidden');
    svg.querySelectorAll('[data-rend-col]').forEach(p => p.classList.remove('fp-rl-bar-hover'));
   };
  }

  if (anEl){
   const prim = validos[0];
   const ult = validos.at(-1);
   const pico = validos.reduce((m, d) => (d.val > m.val ? d : m), validos[0]);
   const varAcum = (prim && ult && prim.ano !== ult.ano && prim.val > 0) ? (ult.val / prim.val - 1) : null;
   const varTxt = varAcum != null
    ? (', variação ' + (modoValor === 'real' ? 'real' : 'nominal') + ' de <span class="' + (varAcum >= 0 ? 'fp-an-gain' : 'fp-an-warn') + '">' + (varAcum >= 0 ? '+' : '−') + pct(Math.abs(varAcum), 1) + '</span> frente a ' + prim.ano)
    : '';
   const picoTxt = (pico && pico.ano !== ult.ano && pico.val > ult.val * 1.02)
    ? (' O pico da série ocorreu em ' + pico.ano + ' (R$ ' + nf(pico.val, 2) + ' mi).')
    : '';
   anEl.innerHTML =
    '<p>Em ' + ult.ano + ', a remuneração de depósitos bancários de ' + escapeHTML(municipio.nome) + ' somou <span class="fp-an-hi">R$ ' + nf(ult.val, 2) + ' mi</span>' + varTxt + '.' + picoTxt + '</p>' +
    '<p>Esse desempenho decorre de dois fatores combinados: <span class="fp-an-hi">Disponibilidade de Caixa</span> (maior saldo aplicado em contas vinculadas e livres amplia a base remunerada) e <span class="fp-an-hi">Selic alta</span> (o patamar elevado da taxa básica de juros desde 2021–2022 multiplicou o retorno financeiro). Como depende desses dois vetores, a receita tende a recuar caso haja redução do caixa ou ciclo de queda dos juros.</p>';
  }
 }

 // === Simulador interativo de crescimento real anual (2026–2040) ===
 function construirFolhaSimulada(folhaBase, modoValor, cenInflProj){
  if (!folhaBase || !folhaBase.temDados || !ehCenarioProjetado()) return folhaBase;
  if (simDtpOverride == null || !Number.isFinite(simDtpOverride) || !Number.isFinite(folhaBase.dtp26)){
   return folhaBase;
  }
  const porAno = new Map(folhaBase.porAno);
  const cenNom = cenInflProj || obterCenarioInflacaoProjetada();
  for (let ano = 2027; ano <= 2050; ano++){
   const vReal = Math.max(0, folhaBase.dtp26 * Math.pow(1 + simDtpOverride, ano - 2026));
   const val = modoValor === 'real' ? vReal : (vReal * inflacaoAcumulada(anoPrecos, ano, cenNom));
   if (Number.isFinite(val)) porAno.set(ano, val);
  }
  return {
   ...folhaBase,
   porAno,
   cagrReal: simDtpOverride,
   simulado: true
  };
 }

 function formatarTaxaInput(dec){
  if (!Number.isFinite(dec)) return '0,0';
  const pctVal = Math.round(dec * 1000) / 10;
  const sinal = pctVal > 0 ? '+' : (pctVal < 0 ? '-' : '');
  return sinal + Math.abs(pctVal).toFixed(1).replace('.', ',');
 }

 function parseTaxaInput(raw){
  if (raw == null) return NaN;
  const limpo = String(raw).trim().replace(/%/g, '').replace(/−/g, '-').replace(/\s+/g, '').replace(',', '.');
  const num = Number(limpo);
  if (!Number.isFinite(num)) return NaN;
  const clamped = Math.max(-25, Math.min(35, num));
  return Math.round(clamped * 10) / 1000;
 }

 function montarLinhaSimReceita(norm){
  const conta = CONTAS_BRUTAS.find(c => c.norm === norm);
  if (!conta) return '';
  const pad = simTaxasPadrao.get(norm) || { taxaPadrao: 0, baseReal: 0 };
  const semBase = !(pad.baseReal > 0);
  const mod = !semBase && simOverrides.has(norm);
  const taxaAtiva = mod ? simOverrides.get(norm) : pad.taxaPadrao;
  const baseTxt = semBase ? 'sem base' : ('R$ ' + nf(pad.baseReal, pad.baseReal >= 100 ? 0 : 1) + ' mi');
  const nomeCurto = conta.curta === 'IPI-Exportação' ? 'IPI-Exp.' : conta.curta;
  const tipTitle = conta.curta + ' · Base: ' + baseTxt + ' · Padrão calibrado: ' + formatarTaxaInput(pad.taxaPadrao) + '% a.a.';
  return '<div class="fp-rl-sim-row' + (mod ? ' is-modified' : '') + (semBase ? ' is-disabled' : '') + '" data-sim-card="' + norm + '" title="' + escapeHTML(tipTitle) + '">' +
   '<div class="fp-rl-sim-name-col">' +
    '<i class="fp-rl-sim-dot" aria-hidden="true"></i>' +
    '<span class="fp-rl-sim-lbl">' + escapeHTML(nomeCurto) + '</span>' +
    '<span class="fp-rl-sim-base">' + escapeHTML(baseTxt) + '</span>' +
   '</div>' +
   '<div class="fp-rl-sim-stepper">' +
    '<button type="button" class="fp-rl-sim-step" data-sim-step="-0.5" data-sim-key="' + norm + '"' + (semBase ? ' disabled' : '') + ' aria-label="Reduzir crescimento real de ' + escapeHTML(conta.curta) + ' em 0,5 p.p.">−</button>' +
    '<span class="fp-rl-sim-val-wrap">' +
     '<input type="text" inputmode="decimal" class="fp-rl-sim-input" data-sim-key="' + norm + '" value="' + escapeHTML(semBase ? '0,0' : formatarTaxaInput(taxaAtiva)) + '"' + (semBase ? ' disabled' : '') + ' aria-label="Crescimento real anual de ' + escapeHTML(conta.curta) + ' em %">' +
     '<span class="fp-rl-sim-pct" aria-hidden="true">%</span>' +
    '</span>' +
    '<button type="button" class="fp-rl-sim-step" data-sim-step="0.5" data-sim-key="' + norm + '"' + (semBase ? ' disabled' : '') + ' aria-label="Aumentar crescimento real de ' + escapeHTML(conta.curta) + ' em 0,5 p.p.">+</button>' +
   '</div>' +
  '</div>';
 }

 function montarColunaSimDtp(serieEmpAtual, folhaSim){
  const temDtp = Boolean(ultimaFolhaBase?.temDados && Number.isFinite(ultimaFolhaBase?.dtp26));
  const mod = temDtp && simDtpOverride != null;
  const taxaPad = Number.isFinite(simDtpPadrao) ? simDtpPadrao : 0;
  const taxaAtiva = mod ? simDtpOverride : taxaPad;
  const row40 = serieEmpAtual.find(r => r.ano === ANO_EMP_FIM) || serieEmpAtual.at(-1);
  const tot40 = row40 ? (Math.max(0, row40.pilha1Livre) + Math.max(0, row40.pilha2Fundeb)) : 0;
  const dtp40 = temDtp ? folhaSim?.porAno?.get(ANO_EMP_FIM) : null;
  const ratio40 = (Number.isFinite(dtp40) && tot40 > 0) ? (dtp40 / tot40) : null;
  const clsRatio = ratio40 == null ? '' : (ratio40 > 0.85 ? ' is-alert' : (ratio40 <= 0.70 ? ' is-ok' : ''));
  return '<div class="fp-rl-sim-col fp-rl-sim-col-dtp">' +
   '<div class="fp-rl-sim-col-head">' +
    '<span class="fp-rl-sim-kicker">Despesa com Pessoal</span>' +
    '<span class="fp-rl-sim-col-unit">% real a.a.</span>' +
   '</div>' +
   '<div class="fp-rl-sim-row' + (mod ? ' is-modified' : '') + (!temDtp ? ' is-disabled' : '') + '" data-sim-card="dtp">' +
    '<div class="fp-rl-sim-name-col">' +
     '<i class="fp-rl-sim-dot" aria-hidden="true"></i>' +
     '<span class="fp-rl-sim-lbl">Folha (DTP)</span>' +
    '</div>' +
    '<div class="fp-rl-sim-stepper">' +
     '<button type="button" class="fp-rl-sim-step" data-sim-step="-0.5" data-sim-key="dtp"' + (!temDtp ? ' disabled' : '') + ' aria-label="Reduzir crescimento real de Pessoal e Encargos em 0,5 p.p.">−</button>' +
     '<span class="fp-rl-sim-val-wrap">' +
      '<input type="text" inputmode="decimal" class="fp-rl-sim-input" data-sim-key="dtp" value="' + escapeHTML(temDtp ? formatarTaxaInput(taxaAtiva) : '0,0') + '"' + (!temDtp ? ' disabled' : '') + ' aria-label="Crescimento real anual de Pessoal e Encargos em %">' +
      '<span class="fp-rl-sim-pct" aria-hidden="true">%</span>' +
     '</span>' +
     '<button type="button" class="fp-rl-sim-step" data-sim-step="0.5" data-sim-key="dtp"' + (!temDtp ? ' disabled' : '') + ' aria-label="Aumentar crescimento real de Pessoal e Encargos em 0,5 p.p.">+</button>' +
    '</div>' +
   '</div>' +
   '<div class="fp-rl-sim-dtp-stats">' +
    '<div class="fp-rl-sim-stat-line"><span>Padrão histórico (DTP)</span><strong>' + (temDtp ? (formatarTaxaInput(taxaPad) + '% a.a.') : '—') + '</strong></div>' +
    '<div class="fp-rl-sim-stat-line"><span>Folha / Total em ' + ANO_EMP_FIM + '</span><strong class="' + clsRatio.trim() + '">' + (ratio40 != null ? pct(ratio40, 1) : '—') + '</strong></div>' +
   '</div>' +
   '<div class="fp-rl-sim-ref-note">' +
    '<span>ISS, ICMS e IBS seguem a aba Projeção</span>' +
    '<button type="button" id="fpRlSimPremissasBtn" class="fp-rl-sim-link">⚙ Premissas</button>' +
   '</div>' +
  '</div>';
 }

 function renderizarSimuladorUI(serieEmpAtual, serieEmpPadrao, folhaSim){
  const wrap = el('fpRlSimulador');
  const grid = el('fpRlSimGrid');
  const extrasGrid = el('fpRlSimExtrasGrid');
  if (!wrap || !grid) return;
  if (!ultimaSerieNominal.length || !ehCenarioProjetado()){
   wrap.hidden = true;
   return;
  }
  wrap.hidden = false;

  const colProprias = [NORM_IPTU, NORM_ITBI, NORM_IRRF, NORM_TAXAS];
  const colTransf = [NORM_FPM, NORM_IPVA, NORM_ITR, NORM_IPI_EXP];

  grid.innerHTML =
   '<div class="fp-rl-sim-col">' +
    '<div class="fp-rl-sim-col-head"><span class="fp-rl-sim-kicker">Receitas Próprias</span><span class="fp-rl-sim-col-unit">% real a.a.</span></div>' +
    colProprias.map(montarLinhaSimReceita).join('') +
   '</div>' +
   '<div class="fp-rl-sim-col">' +
    '<div class="fp-rl-sim-col-head"><span class="fp-rl-sim-kicker">Transferências</span><span class="fp-rl-sim-col-unit">% real a.a.</span></div>' +
    colTransf.map(montarLinhaSimReceita).join('') +
   '</div>' +
   montarColunaSimDtp(serieEmpAtual, folhaSim);

  if (extrasGrid){
   extrasGrid.innerHTML = SIM_CONTAS_EXTRAS.map(montarLinhaSimReceita).join('');
  }

  // Atualiza estado dos botões de cenário rápido e botão Restaurar
  const temAlteracao = simOverrides.size > 0 || simDtpOverride != null;
  if (el('fpRlSimReset')) el('fpRlSimReset').hidden = !temAlteracao;
  el('fpRlSimPresets')?.querySelectorAll('button[data-sim-preset]').forEach(btn => {
   const on = btn.dataset.simPreset === (temAlteracao ? simPresetAtivo : 'padrao');
   btn.classList.toggle('is-active', on);
   btn.setAttribute('aria-pressed', String(on));
  });

  // Atualiza badge de impacto líquido em 2040 frente ao padrão calibrado
  const resEl = el('fpRlSimResumo');
  if (resEl){
   if (!temAlteracao){
    resEl.hidden = true;
    resEl.textContent = '';
   } else {
    const rAt = serieEmpAtual.find(r => r.ano === ANO_EMP_FIM);
    const rPd = serieEmpPadrao.find(r => r.ano === ANO_EMP_FIM);
    const diffLivre = (rAt && rPd) ? (rAt.pilha1Livre - rPd.pilha1Livre) : 0;
    const pctLivre = (rPd && rPd.pilha1Livre > 0) ? (diffLivre / rPd.pilha1Livre) : null;
    if (Math.abs(diffLivre) >= 0.05){
     const sinal = diffLivre > 0 ? '+' : '−';
     const pctTxt = pctLivre != null ? (' (' + (diffLivre > 0 ? '+' : '−') + pct(Math.abs(pctLivre), 1) + ')') : '';
     resEl.textContent = 'Recursos Livres em ' + ANO_EMP_FIM + ': ' + sinal + 'R$ ' + nf(Math.abs(diffLivre), 1) + ' mi' + pctTxt;
     resEl.classList.toggle('is-neg', diffLivre < 0);
     resEl.hidden = false;
    } else if (simDtpOverride != null && ultimaFolhaBase?.temDados){
     const dtpAt = folhaSim?.porAno?.get(ANO_EMP_FIM);
     const dtpPd = ultimaFolhaBase?.porAno?.get(ANO_EMP_FIM);
     const diffDtp = (Number.isFinite(dtpAt) && Number.isFinite(dtpPd)) ? (dtpAt - dtpPd) : 0;
     const sinal = diffDtp > 0 ? '+' : '−';
     resEl.textContent = 'Pessoal (DTP) em ' + ANO_EMP_FIM + ': ' + sinal + 'R$ ' + nf(Math.abs(diffDtp), 1) + ' mi';
     resEl.classList.toggle('is-neg', diffDtp > 0);
     resEl.hidden = false;
    } else {
     resEl.hidden = true;
    }
   }
  }
 }

 function montarLinhaSimFundeb(norm, row2025){
  const conta = CONTAS_BRUTAS.find(c => c.norm === norm);
  if (!conta) return '';
  const pad = simTaxasPadrao.get(norm) || { taxaPadrao: 0, baseReal: 0 };
  const semBase = !(pad.baseReal > 0);
  const mod = !semBase && simOverrides.has(norm);
  const taxaAtiva = mod ? simOverrides.get(norm) : pad.taxaPadrao;
  const fKey = FUNDEB_KEY_POR_NORM[norm];
  const ded25 = fKey && row2025?.fundebDetalhe ? row2025.fundebDetalhe[fKey] : null;
  const aliq = typeof aliquotaFundeb === 'number' ? aliquotaFundeb : 0.20;
  const estDed = pad.baseReal * aliq * (norm === NORM_FPM ? (22.5 / 25.5) : 1);
  const valBaseFundeb = (Number.isFinite(ded25) && ded25 > 0) ? ded25 : estDed;
  const baseTxt = semBase ? 'sem base' : ('R$ ' + nf(valBaseFundeb, valBaseFundeb >= 100 ? 0 : 1) + ' mi');
  const nomeCurto = conta.curta === 'IPI-Exportação' ? 'IPI-Exp.' : conta.curta;
  const tipTitle = conta.curta + ' · Retenção FUNDEB (base 2025): ' + baseTxt + ' · Padrão calibrado: ' + formatarTaxaInput(pad.taxaPadrao) + '% a.a.';
  return '<div class="fp-rl-sim-row' + (mod ? ' is-modified' : '') + (semBase ? ' is-disabled' : '') + '" data-sim-card="' + norm + '" title="' + escapeHTML(tipTitle) + '">' +
   '<div class="fp-rl-sim-name-col">' +
    '<i class="fp-rl-sim-dot" aria-hidden="true"></i>' +
    '<span class="fp-rl-sim-lbl">' + escapeHTML(nomeCurto) + '</span>' +
    '<span class="fp-rl-sim-base">' + escapeHTML(baseTxt) + '</span>' +
   '</div>' +
   '<div class="fp-rl-sim-stepper">' +
    '<button type="button" class="fp-rl-sim-step" data-sim-step="-0.5" data-sim-key="' + norm + '"' + (semBase ? ' disabled' : '') + ' aria-label="Reduzir crescimento real de ' + escapeHTML(conta.curta) + ' em 0,5 p.p.">−</button>' +
    '<span class="fp-rl-sim-val-wrap">' +
     '<input type="text" inputmode="decimal" class="fp-rl-sim-input" data-sim-key="' + norm + '" value="' + escapeHTML(semBase ? '0,0' : formatarTaxaInput(taxaAtiva)) + '"' + (semBase ? ' disabled' : '') + ' aria-label="Crescimento real anual de ' + escapeHTML(conta.curta) + ' em %">' +
     '<span class="fp-rl-sim-pct" aria-hidden="true">%</span>' +
    '</span>' +
    '<button type="button" class="fp-rl-sim-step" data-sim-step="0.5" data-sim-key="' + norm + '"' + (semBase ? ' disabled' : '') + ' aria-label="Aumentar crescimento real de ' + escapeHTML(conta.curta) + ' em 0,5 p.p.">+</button>' +
   '</div>' +
  '</div>';
 }

 function montarColunaSimFundebReforma(serieEmpAtual){
  const r25 = serieEmpAtual.find(r => r.ano === ANO_FIM) || serieEmpAtual.find(r => !r.projetado) || null;
  const r40 = serieEmpAtual.find(r => r.ano === ANO_EMP_FIM) || serieEmpAtual.at(-1) || null;
  const tot25 = r25 ? Math.max(0, r25.pilha2Fundeb || 0) : 0;
  const tot40 = r40 ? Math.max(0, r40.pilha2Fundeb || 0) : 0;
  const varTot = (tot25 > 0) ? (tot40 / tot25 - 1) : null;
  const icms25 = r25?.fundebDetalhe ? Math.max(0, r25.fundebDetalhe.icms || 0) : 0;
  const shareIcms25 = tot25 > 0 ? (icms25 / tot25) : null;
  const ibs40 = r40?.fundebDetalhe
   ? Math.max(0, (r40.fundebDetalhe.ibsEst || 0) + (r40.fundebDetalhe.transicao || 0) + (r40.fundebDetalhe.seguro || 0))
   : 0;
  const shareIbs40 = tot40 > 0 ? (ibs40 / tot40) : null;
  const clsVar = varTot == null ? '' : (varTot >= 0 ? ' is-ok' : ' is-alert');
  const varTxt = varTot == null ? '—' : ((varTot >= 0 ? '+' : '−') + pct(Math.abs(varTot), 1));

  return '<div class="fp-rl-sim-col fp-rl-sim-col-dtp">' +
   '<div class="fp-rl-sim-col-head">' +
    '<span class="fp-rl-sim-kicker">Substituição ICMS → IBS no FUNDEB</span>' +
    '<span class="fp-rl-sim-col-unit">2025 → ' + ANO_EMP_FIM + '</span>' +
   '</div>' +
   '<div class="fp-rl-sim-dtp-stats" style="margin-top:4px;padding-top:4px;border-top:0">' +
    '<div class="fp-rl-sim-stat-line"><span>Total FUNDEB em ' + (r25?.ano || ANO_FIM) + '</span><strong>R$ ' + nf(tot25, 1) + ' mi</strong></div>' +
    '<div class="fp-rl-sim-stat-line"><span>Total FUNDEB em ' + ANO_EMP_FIM + '</span><strong class="' + clsVar.trim() + '">R$ ' + nf(tot40, 1) + ' mi (' + varTxt + ')</strong></div>' +
    '<div class="fp-rl-sim-stat-line"><span>Peso do ICMS no FUNDEB (' + (r25?.ano || ANO_FIM) + ')</span><strong>' + (shareIcms25 != null ? pct(shareIcms25, 1) : '—') + '</strong></div>' +
    '<div class="fp-rl-sim-stat-line"><span>Peso IBS + Transição no FUNDEB (' + ANO_EMP_FIM + ')</span><strong>' + (shareIbs40 != null ? pct(shareIbs40, 1) : '—') + '</strong></div>' +
   '</div>' +
   '<div class="fp-rl-sim-ref-note">' +
    '<span>ICMS, IBS Estadual, Fundo de Transição e Seguro seguem a aba Projeção</span>' +
    '<button type="button" id="fpRlFundebSimPremissasBtn" class="fp-rl-sim-link">⚙ Premissas</button>' +
   '</div>' +
  '</div>';
 }

 function renderizarSimuladorFundebUI(serieEmpAtual, serieEmpPadrao){
  const wrap = el('fpRlFundebSimulador');
  const grid = el('fpRlFundebSimGrid');
  if (!wrap || !grid) return;
  if (!ultimaSerieNominal.length || !ehCenarioProjetado()){
   wrap.hidden = true;
   return;
  }
  wrap.hidden = false;

  const r25 = serieEmpAtual.find(r => r.ano === ANO_FIM) || serieEmpAtual.find(r => !r.projetado) || null;
  grid.innerHTML =
   '<div class="fp-rl-sim-col">' +
    '<div class="fp-rl-sim-col-head"><span class="fp-rl-sim-kicker">Transferências do FUNDEB (20%)</span><span class="fp-rl-sim-col-unit">% real a.a.</span></div>' +
    SIM_CONTAS_FUNDEB.map(norm => montarLinhaSimFundeb(norm, r25)).join('') +
   '</div>' +
   montarColunaSimFundebReforma(serieEmpAtual);

  const temAltFundeb = SIM_CONTAS_FUNDEB.some(norm => simOverrides.has(norm));
  if (el('fpRlFundebSimReset')) el('fpRlFundebSimReset').hidden = !temAltFundeb;
  el('fpRlFundebSimPresets')?.querySelectorAll('button[data-fundeb-preset]').forEach(btn => {
   const on = btn.dataset.fundebPreset === (temAltFundeb ? simFundebPresetAtivo : 'padrao');
   btn.classList.toggle('is-active', on);
   btn.setAttribute('aria-pressed', String(on));
  });

  const resEl = el('fpRlFundebSimResumo');
  if (resEl){
   if (!temAltFundeb){
    resEl.hidden = true;
    resEl.textContent = '';
   } else {
    const rAt = serieEmpAtual.find(r => r.ano === ANO_EMP_FIM);
    const rPd = serieEmpPadrao.find(r => r.ano === ANO_EMP_FIM);
    const diffF = (rAt && rPd) ? (rAt.pilha2Fundeb - rPd.pilha2Fundeb) : 0;
    const pctF = (rPd && rPd.pilha2Fundeb > 0) ? (diffF / rPd.pilha2Fundeb) : null;
    if (Math.abs(diffF) >= 0.05){
     const sinal = diffF > 0 ? '+' : '−';
     const pctTxt = pctF != null ? (' (' + (diffF > 0 ? '+' : '−') + pct(Math.abs(pctF), 1) + ')') : '';
     resEl.textContent = 'FUNDEB em ' + ANO_EMP_FIM + ': ' + sinal + 'R$ ' + nf(Math.abs(diffF), 1) + ' mi' + pctTxt;
     resEl.classList.toggle('is-neg', diffF < 0);
     resEl.hidden = false;
    } else {
     resEl.hidden = true;
    }
   }
  }
 }

 function aplicarPresetSimuladorFundeb(preset){
  if (!ehCenarioProjetado()) return;
  for (const norm of SIM_CONTAS_FUNDEB) simOverrides.delete(norm);
  simFundebPresetAtivo = preset;
  if (preset === 'conservador' || preset === 'otimista'){
   const delta = preset === 'conservador' ? -0.015 : 0.015;
   for (const norm of SIM_CONTAS_FUNDEB){
    const pad = simTaxasPadrao.get(norm);
    if (!pad || !(pad.baseReal > 0)) continue;
    const nova = Math.max(-0.25, Math.min(0.35, Math.round((pad.taxaPadrao + delta) * 1000) / 1000));
    simOverrides.set(norm, nova);
   }
   simPresetAtivo = 'custom';
  } else if (simOverrides.size === 0 && simDtpOverride == null){
   simPresetAtivo = 'padrao';
   simFundebPresetAtivo = 'padrao';
  }
  recalcularPorSimulador();
 }

 function recalcularPorSimulador(){
  if (!ehCenarioProjetado() || !ultimaSerie.length || !ultimaSerieNominal.length) return;
  const cenInflProj = obterCenarioInflacaoProjetada();
  const serieEmpAtual = construirSerieEmpilhada2019_2050(ultimaSerie, ultimaSerieNominal, ultimoModoValor, false);
  ultimaSerieEmp2050 = serieEmpAtual;
  const folhaSim = construirFolhaSimulada(ultimaFolhaBase, ultimoModoValor, cenInflProj);
  const querFolha = Boolean(el('fpRlMostrarFolha')?.checked) || Boolean(el('fpRlTaxaCresc')?.checked);
  renderizarColunasEmpilhadas('fpRlGraficoEmpilhado', serieEmpAtual, ultimoModoValor, querFolha ? folhaSim : null);
  renderizarColunasFundeb('fpRlGraficoFundeb', serieEmpAtual, ultimoModoValor);
  renderizarSimuladorUI(serieEmpAtual, ultimaSerieEmpPadrao, folhaSim);
  renderizarSimuladorFundebUI(serieEmpAtual, ultimaSerieEmpPadrao);
  renderizarTabelaCagr();
 }

 function aplicarTaxaSimulador(key, novaTaxaDec){
  if (!ehCenarioProjetado() || !Number.isFinite(novaTaxaDec)) return;
  simPresetAtivo = 'custom';
  if (SIM_CONTAS_FUNDEB.includes(key)) simFundebPresetAtivo = 'custom';
  if (key === 'dtp'){
   const pad = Number.isFinite(simDtpPadrao) ? simDtpPadrao : 0;
   const padArred = Math.round(pad * 1000) / 1000;
   if (Math.abs(novaTaxaDec - pad) < 0.00055 || Math.abs(novaTaxaDec - padArred) < 0.0001) simDtpOverride = null;
   else {
    simDtpOverride = novaTaxaDec;
    // Ao simular a folha, ativa automaticamente a linha de Pessoal e Encargos no gráfico
    const cbFolha = el('fpRlMostrarFolha');
    if (cbFolha && !cbFolha.checked && !el('fpRlTaxaCresc')?.checked){
     cbFolha.checked = true;
    }
   }
  } else {
   const pad = simTaxasPadrao.get(key);
   if (!pad || !(pad.baseReal > 0)) return;
   const padArred = Math.round(pad.taxaPadrao * 1000) / 1000;
   if (Math.abs(novaTaxaDec - pad.taxaPadrao) < 0.00055 || Math.abs(novaTaxaDec - padArred) < 0.0001) simOverrides.delete(key);
   else simOverrides.set(key, novaTaxaDec);
  }
  recalcularPorSimulador();
 }

 function aplicarPresetSimulador(preset){
  if (!ehCenarioProjetado()) return;
  simOverrides.clear();
  simDtpOverride = null;
  simPresetAtivo = preset;
  simFundebPresetAtivo = preset === 'conservador' ? 'conservador' : 'padrao';
  if (preset === 'conservador'){
   for (const norm of SIM_CONTAS_TODAS){
    const pad = simTaxasPadrao.get(norm);
    if (!pad || !(pad.baseReal > 0)) continue;
    const nova = Math.max(-0.25, Math.min(0.35, Math.round((pad.taxaPadrao - 0.015) * 1000) / 1000));
    simOverrides.set(norm, nova);
   }
  } else if (preset === 'esforco'){
   for (const norm of SIM_PROPRIAS_SET){
    const pad = simTaxasPadrao.get(norm);
    if (!pad || !(pad.baseReal > 0)) continue;
    const nova = Math.max(-0.25, Math.min(0.35, Math.round((pad.taxaPadrao + 0.02) * 1000) / 1000));
    simOverrides.set(norm, nova);
   }
  }
  recalcularPorSimulador();
 }

 async function atualizar(){
  const sec = el('fpRecursosLivres');
  if (!sec || sec.hidden || el('equilibrioFiscal')?.hidden || !model) return;
  const seq = ++reqSeqRl;
  const statusEl = el('fpRlStatus');
  if (statusEl){ statusEl.hidden = false; statusEl.textContent = 'Consultando receitas (2019–2025)…'; }

  const modoTop = el('fpSiconfiModoSeg')?.querySelector('button.is-active')?.dataset?.sfModo;
  const modoValor = modoTop || el('fpRlModoValor')?.value || 'real';
  if (el('fpRlModoValor')) el('fpRlModoValor').value = modoValor;

  if (el('fpRlSubtitulo')){
   el('fpRlSubtitulo').textContent = modoValor === 'real'
    ? 'Série anual em R$ milhões de dezembro de 2026 · Valores líquidos após deduções legais e FUNDEB'
    : 'Série anual em R$ milhões nominais · Valores líquidos após deduções legais e FUNDEB';
  }
  if (el('fpRlFonteNota')){
   el('fpRlFonteNota').textContent = modoValor === 'real'
    ? 'Fonte: SICONFI/STN (DCA 2019–2025) · Valores corrigidos pelo IPCA (dez/2026)'
    : 'Fonte: SICONFI/STN (DCA 2019–2025) · Valores nominais correntes';
  }

  const cenInflProj = obterCenarioInflacaoProjetada();
  const realCen = { ...cenInflProj, modo: 'real' };

  const querFolha = Boolean(el('fpRlMostrarFolha')?.checked) || Boolean(el('fpRlTaxaCresc')?.checked);
  let dados, folhaInfo = null, indBrutoMap = new Map();
  try {
   [dados, folhaInfo, indBrutoMap] = await Promise.all([
    carregarSerieMunicipioSupabase(municipio.codigo),
    equilibrioFiscal.obterSeriePessoalRcl(modoValor, cenInflProj, 2050).catch(errD => {
     console.warn('[Recursos Livres · Pessoal RCL] Erro ao calcular:', errD?.message);
     return null;
    }),
    carregarIndicadoresSaudeMde(municipio.codigo)
   ]);
  } catch (err){
   if (seq !== reqSeqRl) return;
   if (statusEl){ statusEl.hidden = false; statusEl.textContent = 'Erro ao consultar dados de Recursos Livres: ' + (err?.message || err); }
   return;
  }
  if (seq !== reqSeqRl) return;
  ultimoCagrDtp = Number.isFinite(folhaInfo?.cagrReal) ? folhaInfo.cagrReal : null;

  ultimaSerieNominal = dados.serieNominal || [];
  const serie = ultimaSerieNominal.map(r => {
   const fator = modoValor === 'real' ? fatorMonetario(r.ano, realCen) : 1;
   const escalaObj = obj => Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, v * fator]));
   const propriasBrutas = r.propriasBrutas * fator;
   const transfBrutas = r.transfBrutas * fator;
   const receitaBruta = r.receitaBruta * fator;
   const outrasDeducoes = r.outrasDeducoes * fator;
   const pilha2Fundeb = r.pilha2Fundeb * fator;
   const totalDeducoes = r.totalDeducoes * fator;
   const pilha1Livre = r.pilha1Livre * fator;
   const rc = r.rcNom != null ? r.rcNom * fator : null;
   const shareRc = (rc != null && rc > 0) ? (pilha1Livre / rc) : null;
   return {
    ano: r.ano, propriasBrutas, transfBrutas, receitaBruta,
    outrasDeducoes, pilha2Fundeb, totalDeducoes, pilha1Livre,
    origemMsc: Boolean(r.origemMsc),
    pilha1LivreDca: (r.pilha1LivreDca ?? r.pilha1Livre) * fator,
    pilha2FundebDca: (r.pilha2FundebDca ?? r.pilha2Fundeb) * fator,
    fundebCompMsc: (r.fundebCompMsc || 0) * fator,
    areaDetalhe: r.areaDetalheNom ? escalaObj(r.areaDetalheNom) : null,
    gndDetalhe: r.gndDetalheNom ? escalaObj(r.gndDetalheNom) : null,
    rc, shareRc,
    detalheBruta: escalaObj(r.detalheBruta),
    detalheFundeb: escalaObj(r.detalheFundeb),
    detalheOutraDed: escalaObj(r.detalheOutraDed),
    mdeProprios: (r.mdeProprios || 0) * fator,
    mdeTransf: (r.mdeTransf || 0) * fator,
    mdeTotal: (r.mdeTotal || 0) * fator,
    mdeDeducoes: (r.mdeDeducoes || 0) * fator,
    detalheMde: escalaObj(r.detalheMde || {}),
    saudeProprios: (r.saudeProprios || 0) * fator,
    saudeTransf: (r.saudeTransf || 0) * fator,
    saudeTotal: (r.saudeTotal || 0) * fator,
    saudeDeducoes: (r.saudeDeducoes || 0) * fator,
    detalheSaude: escalaObj(r.detalheSaude || {}),
    rendDepositos: r.rendDepositosNom != null ? r.rendDepositosNom * fator : null,
    rendDepositosOrigem: r.rendDepositosOrigem || null
   };
  });

  ultimaSerie = serie;
  ultimoDescPorNorm = dados.descPorNorm || new Map();
  ultimoModoValor = modoValor;
  ultimaFolhaBase = folhaInfo;
  simDtpPadrao = Number.isFinite(folhaInfo?.cagrReal) ? folhaInfo.cagrReal : null;

  // Ao trocar de município, restaura as taxas simuladas para o padrão calibrado do novo município
  if (simCodigoMun !== municipio.codigo){
   simCodigoMun = municipio.codigo;
   simOverrides.clear();
   simDtpOverride = null;
   simPresetAtivo = 'padrao';
   eduSimOverrides.clear();
   saudeSimOverrides.clear();
  }

  const serieEmpPadrao = construirSerieEmpilhada2019_2050(serie, ultimaSerieNominal, modoValor, true);
  ultimaSerieEmpPadrao = serieEmpPadrao;
  const temSim = ehCenarioProjetado() && (simOverrides.size > 0 || simDtpOverride != null);
  const serieEmp2050 = temSim
   ? construirSerieEmpilhada2019_2050(serie, ultimaSerieNominal, modoValor, false)
   : serieEmpPadrao;
  ultimaSerieEmp2050 = serieEmp2050;
  const folhaSim = construirFolhaSimulada(ultimaFolhaBase, modoValor, cenInflProj);
  renderizarColunasEmpilhadas('fpRlGraficoEmpilhado', serieEmp2050, modoValor, querFolha ? folhaSim : null);
  renderizarColunasFundeb('fpRlGraficoFundeb', serieEmp2050, modoValor);
  renderizarSimuladorUI(serieEmp2050, serieEmpPadrao, folhaSim);
  renderizarSimuladorFundebUI(serieEmp2050, serieEmpPadrao);
  const indEscaladoMap = new Map();
  for (const [ano, entry] of indBrutoMap.entries()){
   const fator = modoValor === 'real' ? fatorMonetario(ano, realCen) : 1;
   indEscaladoMap.set(ano, {
    mdePct: entry.mdePct,
    mdeVal: entry.mdeValNom != null ? entry.mdeValNom * fator : null,
    aspsPct: entry.aspsPct,
    aspsVal: entry.aspsValNom != null ? entry.aspsValNom * fator : null
   });
  }
  ultimoIndEscaladoMap = indEscaladoMap;
  renderizarGraficoEducacaoLrf('fpRlGraficoEducacao', serie, modoValor, indEscaladoMap);
  renderizarGraficoSaudeLrf('fpRlGraficoSaude', serie, modoValor, indEscaladoMap);
  renderizarGraficoRendimentosDepositos('fpRlGraficoRendimentos', serie, modoValor);
  renderizarTabelaCagr();

  const tbody = el('fpLinhasRecursosLivres');
  const tfoot = el('fpLinhasRecursosLivresFoot');

  if (!serie.length){
   if (statusEl){ statusEl.hidden = false; statusEl.textContent = 'Nenhum registro encontrado (2019–2025) para ' + municipio.nome + ' - ' + municipio.uf + '.'; }
   if (tbody) tbody.innerHTML = '';
   if (tfoot) tfoot.innerHTML = '';
   return;
  }

  const primeiro = serie[0];
  const ultimo = serie.at(-1);

  if (tbody){
   tbody.innerHTML = serie.map((r, idx) =>
    '<tr' + (idx === serie.length - 1 ? ' class="is-last"' : '') + '>' +
     '<td class="col-ano">' + r.ano + '</td>' +
     '<td>' + nf(r.propriasBrutas) + '</td>' +
     '<td>' + nf(r.transfBrutas) + '</td>' +
     '<td>' + nf(r.receitaBruta) + '</td>' +
     '<td class="col-ded">− ' + nf(r.outrasDeducoes) + '</td>' +
     '<td class="col-fundeb">' + nf(r.pilha2Fundeb) + '</td>' +
     '<td class="col-liq">' + nf(r.pilha1Livre) + '</td>' +
     '<td class="col-rc">' + (r.shareRc != null ? pct(r.shareRc) : '—') + '</td>' +
    '</tr>'
   ).join('');
  }

  if (tfoot){
   if (serie.length >= 2){
    const fmtVar = (a, b) => {
     if (!(a > 0) || !Number.isFinite(b)) return '—';
     const v = (b / a) - 1;
     return (v >= 0 ? '+' : '−') + pct(Math.abs(v), 1);
    };
    const deltaRc = (primeiro.shareRc != null && ultimo.shareRc != null)
     ? (((ultimo.shareRc - primeiro.shareRc) >= 0 ? '+' : '−') + nf(Math.abs(ultimo.shareRc - primeiro.shareRc) * 100, 2) + ' p.p.')
     : '—';
    const lblSpan = 'Var. acum. (' + primeiro.ano + '–' + ultimo.ano + ')';
    tfoot.innerHTML = '<tr>' +
     '<td class="col-ano">' + lblSpan + '</td>' +
     '<td>' + fmtVar(primeiro.propriasBrutas, ultimo.propriasBrutas) + '</td>' +
     '<td>' + fmtVar(primeiro.transfBrutas, ultimo.transfBrutas) + '</td>' +
     '<td>' + fmtVar(primeiro.receitaBruta, ultimo.receitaBruta) + '</td>' +
     '<td class="col-ded">' + fmtVar(primeiro.outrasDeducoes, ultimo.outrasDeducoes) + '</td>' +
     '<td class="col-fundeb">' + fmtVar(primeiro.pilha2Fundeb, ultimo.pilha2Fundeb) + '</td>' +
     '<td class="col-liq">' + fmtVar(primeiro.pilha1Livre, ultimo.pilha1Livre) + '</td>' +
     '<td class="col-rc">' + deltaRc + '</td>' +
    '</tr>';
   } else {
    tfoot.innerHTML = '';
   }
  }

  if (statusEl){
   statusEl.textContent = '';
   statusEl.hidden = true;
  }
 }

 // Eventos dos controles segmentados e seletores
 el('fpRlModoSeg')?.addEventListener('click', e => {
  const btn = e.target.closest('button[data-rl-modo]');
  if (!btn) return;
  const sel = el('fpRlModoValor');
  if (sel) sel.value = btn.dataset.rlModo;
  atualizar();
 });
 el('fpRlModoValor')?.addEventListener('change', atualizar);

 async function atualizarGrafico1PorOpcoes(){
  const precisaFolha = Boolean(el('fpRlMostrarFolha')?.checked) || Boolean(el('fpRlTaxaCresc')?.checked);
  if (!ultimaSerieEmp2050.length){
   atualizar();
   return;
  }
  if (!precisaFolha){
   renderizarColunasEmpilhadas('fpRlGraficoEmpilhado', ultimaSerieEmp2050, ultimoModoValor, null);
   return;
  }
  const cod = municipio.codigo;
  const statusEl = el('fpRlStatus');
  let folhaInfo = ultimaFolhaBase;
  if (!folhaInfo){
   try {
    if (statusEl){ statusEl.hidden = false; statusEl.textContent = 'Calculando Pessoal e Encargos (fórmula RCL x Pessoal)…'; }
    folhaInfo = await equilibrioFiscal.obterSeriePessoalRcl(ultimoModoValor, obterCenarioInflacaoProjetada(), 2050);
    ultimaFolhaBase = folhaInfo;
    simDtpPadrao = Number.isFinite(folhaInfo?.cagrReal) ? folhaInfo.cagrReal : null;
   } catch (err) {
    console.warn('[Recursos Livres · Pessoal RCL] Falha ao calcular:', err?.message);
    folhaInfo = null;
   } finally {
    if (statusEl){ statusEl.textContent = ''; statusEl.hidden = true; }
   }
  }
  if (municipio.codigo !== cod) return;
  const aindaPrecisa = Boolean(el('fpRlMostrarFolha')?.checked) || Boolean(el('fpRlTaxaCresc')?.checked);
  const folhaSim = construirFolhaSimulada(folhaInfo, ultimoModoValor, obterCenarioInflacaoProjetada());
  renderizarColunasEmpilhadas('fpRlGraficoEmpilhado', ultimaSerieEmp2050, ultimoModoValor, aindaPrecisa ? folhaSim : null);
  renderizarSimuladorUI(ultimaSerieEmp2050, ultimaSerieEmpPadrao, folhaSim);
 }

 el('fpRlMostrarFolha')?.addEventListener('change', atualizarGrafico1PorOpcoes);
 el('fpRlTaxaCresc')?.addEventListener('change', atualizarGrafico1PorOpcoes);

 // Eventos do simulador interativo de crescimento real anual (2026–2040)
 el('fpRlSimulador')?.addEventListener('click', e => {
  const stepBtn = e.target.closest('button[data-sim-step]');
  if (stepBtn && !stepBtn.disabled){
   const key = stepBtn.dataset.simKey;
   const deltaPp = Number(stepBtn.dataset.simStep);
   if (!key || !Number.isFinite(deltaPp)) return;
   const curDec = key === 'dtp'
    ? (simDtpOverride != null ? simDtpOverride : (Number.isFinite(simDtpPadrao) ? simDtpPadrao : 0))
    : (simOverrides.has(key) ? simOverrides.get(key) : (simTaxasPadrao.get(key)?.taxaPadrao ?? 0));
   const curExibido = Math.round(curDec * 1000) / 1000;
   const novaDec = Math.max(-0.25, Math.min(0.35, Math.round((curExibido + deltaPp / 100) * 1000) / 1000));
   aplicarTaxaSimulador(key, novaDec);
   return;
  }
  const presetBtn = e.target.closest('button[data-sim-preset]');
  if (presetBtn){
   aplicarPresetSimulador(presetBtn.dataset.simPreset || 'padrao');
   return;
  }
  if (e.target.closest('#fpRlSimReset')){
   aplicarPresetSimulador('padrao');
   return;
  }
  const extBtn = e.target.closest('#fpRlSimExtrasToggle');
  if (extBtn){
   const extGrid = el('fpRlSimExtrasGrid');
   if (extGrid){
    const abrir = extGrid.hidden;
    extGrid.hidden = !abrir;
    extBtn.setAttribute('aria-expanded', String(abrir));
    extBtn.textContent = abrir ? 'Ocultar outras 2 receitas ▾' : 'Outras 2 receitas (Contrib. Melhoria e Agropecuária) ▸';
   }
   return;
  }
  if (e.target.closest('#fpRlSimPremissasBtn')){
   if (el('hfPremissasModal') && typeof window.abrirModal === 'function'){
    window.abrirModal('hfPremissasModal');
   } else if (el('hfBtnAbrirCenario')){
    el('hfBtnAbrirCenario').click();
   } else {
    const d = el('ajustarCenario');
    if (d){ d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
   }
  }
 });

 el('fpRlSimulador')?.addEventListener('change', e => {
  const inp = e.target.closest('input[data-sim-key]');
  if (!inp || inp.disabled) return;
  const key = inp.dataset.simKey;
  const parsed = parseTaxaInput(inp.value);
  if (Number.isFinite(parsed)){
   aplicarTaxaSimulador(key, parsed);
  } else {
   const curDec = key === 'dtp'
    ? (simDtpOverride != null ? simDtpOverride : (Number.isFinite(simDtpPadrao) ? simDtpPadrao : 0))
    : (simOverrides.has(key) ? simOverrides.get(key) : (simTaxasPadrao.get(key)?.taxaPadrao ?? 0));
   inp.value = formatarTaxaInput(curDec);
  }
 });

 el('fpRlSimulador')?.addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  const inp = e.target.closest('input[data-sim-key]');
  if (!inp) return;
  e.preventDefault();
  inp.blur();
 });

 // Eventos do simulador específico das receitas do FUNDEB (2026–2040)
 el('fpRlFundebSimulador')?.addEventListener('click', e => {
  const stepBtn = e.target.closest('button[data-sim-step]');
  if (stepBtn && !stepBtn.disabled){
   const key = stepBtn.dataset.simKey;
   const deltaPp = Number(stepBtn.dataset.simStep);
   if (!key || !Number.isFinite(deltaPp)) return;
   const curDec = simOverrides.has(key) ? simOverrides.get(key) : (simTaxasPadrao.get(key)?.taxaPadrao ?? 0);
   const curExibido = Math.round(curDec * 1000) / 1000;
   const novaDec = Math.max(-0.25, Math.min(0.35, Math.round((curExibido + deltaPp / 100) * 1000) / 1000));
   aplicarTaxaSimulador(key, novaDec);
   return;
  }
  const presetBtn = e.target.closest('button[data-fundeb-preset]');
  if (presetBtn){
   aplicarPresetSimuladorFundeb(presetBtn.dataset.fundebPreset || 'padrao');
   return;
  }
  if (e.target.closest('#fpRlFundebSimReset')){
   aplicarPresetSimuladorFundeb('padrao');
   return;
  }
  if (e.target.closest('#fpRlFundebSimPremissasBtn')){
   if (el('hfPremissasModal') && typeof window.abrirModal === 'function'){
    window.abrirModal('hfPremissasModal');
   } else if (el('hfBtnAbrirCenario')){
    el('hfBtnAbrirCenario').click();
   } else {
    const d = el('ajustarCenario');
    if (d){ d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
   }
  }
 });

 el('fpRlFundebSimulador')?.addEventListener('change', e => {
  const inp = e.target.closest('input[data-sim-key]');
  if (!inp || inp.disabled) return;
  const key = inp.dataset.simKey;
  const parsed = parseTaxaInput(inp.value);
  if (Number.isFinite(parsed)){
   aplicarTaxaSimulador(key, parsed);
  } else {
   const curDec = simOverrides.has(key) ? simOverrides.get(key) : (simTaxasPadrao.get(key)?.taxaPadrao ?? 0);
   inp.value = formatarTaxaInput(curDec);
  }
 });

 el('fpRlFundebSimulador')?.addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  const inp = e.target.closest('input[data-sim-key]');
  if (!inp) return;
  e.preventDefault();
  inp.blur();
 });

 // Eventos do simulador de crescimento real das 14 contas de Educação (LRF · 2026)
 el('fpRlEduSimulador')?.addEventListener('click', e => {
  const stepBtn = e.target.closest('button[data-edu-step]');
  if (stepBtn && !stepBtn.disabled){
   const key = stepBtn.dataset.eduKey;
   const deltaPp = Number(stepBtn.dataset.eduStep);
   if (!key || !Number.isFinite(deltaPp)) return;
   const curDec = eduSimOverrides.has(key) ? eduSimOverrides.get(key) : (eduSimTaxasPadrao.get(key)?.taxaPadrao ?? 0);
   const curExibido = Math.round(curDec * 1000) / 1000;
   const novaDec = Math.max(-0.25, Math.min(0.35, Math.round((curExibido + deltaPp / 100) * 1000) / 1000));
   aplicarTaxaSimuladorEducacao(key, novaDec);
   return;
  }
  if (e.target.closest('#fpRlEduSimReset')){
   eduSimOverrides.clear();
   recalcularPorSimuladorEducacao();
   return;
  }
 });

 el('fpRlEduSimulador')?.addEventListener('change', e => {
  const inp = e.target.closest('input[data-edu-key]');
  if (!inp || inp.disabled) return;
  const key = inp.dataset.eduKey;
  const parsed = parseTaxaInput(inp.value);
  if (Number.isFinite(parsed)){
   aplicarTaxaSimuladorEducacao(key, parsed);
  } else {
   const curDec = eduSimOverrides.has(key) ? eduSimOverrides.get(key) : (eduSimTaxasPadrao.get(key)?.taxaPadrao ?? 0);
   inp.value = formatarTaxaInput(curDec);
  }
 });

 el('fpRlEduSimulador')?.addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  const inp = e.target.closest('input[data-edu-key]');
  if (!inp) return;
  e.preventDefault();
  inp.blur();
 });

 // Abertura, fechamento e arraste (drag & reposition) das janelas de Educação (Simulador + Planilha)
 el('fpRlEduSimOpenLink')?.addEventListener('click', e => {
  e.preventDefault();
  abrirModalSimEducacao();
 });
 el('fpRlEduSimFecharX')?.addEventListener('click', fecharModalSimEducacao);
 el('fpRlEduSimFecharBtn')?.addEventListener('click', fecharModalSimEducacao);

 el('fpRlEduTblOpenLink')?.addEventListener('click', e => {
  e.preventDefault();
  abrirModalTabelaEducacao();
 });
 el('fpRlEduTblFecharX')?.addEventListener('click', fecharModalTabelaEducacao);
 el('fpRlEduTblFecharBtn')?.addEventListener('click', fecharModalTabelaEducacao);

 // Eventos do simulador de crescimento real das 13 contas de Saúde (LRF / ASPS · 2026–2040)
 el('fpRlSaudeSimulador')?.addEventListener('click', e => {
  const stepBtn = e.target.closest('button[data-saude-step]');
  if (stepBtn && !stepBtn.disabled){
   const key = stepBtn.dataset.saudeKey;
   const deltaPp = Number(stepBtn.dataset.saudeStep);
   if (!key || !Number.isFinite(deltaPp)) return;
   const curDec = saudeSimOverrides.has(key) ? saudeSimOverrides.get(key) : (saudeSimTaxasPadrao.get(key)?.taxaPadrao ?? 0);
   const curExibido = Math.round(curDec * 1000) / 1000;
   const novaDec = Math.max(-0.25, Math.min(0.35, Math.round((curExibido + deltaPp / 100) * 1000) / 1000));
   aplicarTaxaSimuladorSaude(key, novaDec);
   return;
  }
  if (e.target.closest('#fpRlSaudeSimReset')){
   saudeSimOverrides.clear();
   recalcularPorSimuladorSaude();
   return;
  }
 });

 el('fpRlSaudeSimulador')?.addEventListener('change', e => {
  const inp = e.target.closest('input[data-saude-key]');
  if (!inp || inp.disabled) return;
  const key = inp.dataset.saudeKey;
  const parsed = parseTaxaInput(inp.value);
  if (Number.isFinite(parsed)){
   aplicarTaxaSimuladorSaude(key, parsed);
  } else {
   const curDec = saudeSimOverrides.has(key) ? saudeSimOverrides.get(key) : (saudeSimTaxasPadrao.get(key)?.taxaPadrao ?? 0);
   inp.value = formatarTaxaInput(curDec);
  }
 });

 el('fpRlSaudeSimulador')?.addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  const inp = e.target.closest('input[data-saude-key]');
  if (!inp) return;
  e.preventDefault();
  inp.blur();
 });

 el('fpRlSaudeSimOpenLink')?.addEventListener('click', e => {
  e.preventDefault();
  abrirModalSimSaude();
 });
 el('fpRlSaudeSimFecharX')?.addEventListener('click', fecharModalSimSaude);
 el('fpRlSaudeSimFecharBtn')?.addEventListener('click', fecharModalSimSaude);

 el('fpRlSaudeTblOpenLink')?.addEventListener('click', e => {
  e.preventDefault();
  abrirModalTabelaSaude();
 });
 el('fpRlSaudeTblFecharX')?.addEventListener('click', fecharModalTabelaSaude);
 el('fpRlSaudeTblFecharBtn')?.addEventListener('click', fecharModalTabelaSaude);

 document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (el('fpRlEduTblModal')?.classList.contains('open')) fecharModalTabelaEducacao();
  if (el('fpRlEduSimModal')?.classList.contains('open')) fecharModalSimEducacao();
  if (el('fpRlSaudeTblModal')?.classList.contains('open')) fecharModalTabelaSaude();
  if (el('fpRlSaudeSimModal')?.classList.contains('open')) fecharModalSimSaude();
 });

 function inicializarArrasteJanelaEdu(headerId, cardId, modalId){
  const header = el(headerId);
  const card = el(cardId);
  if (!header || !card || header.dataset.dragBound) return;
  header.dataset.dragBound = '1';

  let arrastando = false;
  let startX = 0, startY = 0, origLeft = 0, origTop = 0;

  const limitarPosicao = (x, y) => {
   const r = card.getBoundingClientRect();
   const maxL = Math.max(8, window.innerWidth - r.width - 8);
   const maxT = Math.max(8, window.innerHeight - 52);
   return {
    left: Math.max(8, Math.min(maxL, x)),
    top: Math.max(8, Math.min(maxT, y))
   };
  };

  header.addEventListener('pointerdown', e => {
   if (e.button !== 0 && e.pointerType === 'mouse') return;
   if (e.target.closest('button')) return;
   const r = card.getBoundingClientRect();
   card.classList.add('is-dragged');
   card.style.position = 'fixed';
   card.style.margin = '0';
   card.style.left = r.left + 'px';
   card.style.top = r.top + 'px';
   card.style.transform = 'none';
   arrastando = true;
   startX = e.clientX;
   startY = e.clientY;
   origLeft = r.left;
   origTop = r.top;
   header.classList.add('is-dragging');
   try { header.setPointerCapture(e.pointerId); } catch (_) {}
   e.preventDefault();
  });

  header.addEventListener('pointermove', e => {
   if (!arrastando) return;
   const pos = limitarPosicao(origLeft + (e.clientX - startX), origTop + (e.clientY - startY));
   card.style.left = pos.left + 'px';
   card.style.top = pos.top + 'px';
  });

  const encerrarArraste = e => {
   if (!arrastando) return;
   arrastando = false;
   header.classList.remove('is-dragging');
   try { header.releasePointerCapture(e.pointerId); } catch (_) {}
  };

  header.addEventListener('pointerup', encerrarArraste);
  header.addEventListener('pointercancel', encerrarArraste);

  window.addEventListener('resize', () => {
   if (!card.classList.contains('is-dragged') || !el(modalId)?.classList.contains('open')) return;
   const r = card.getBoundingClientRect();
   const pos = limitarPosicao(r.left, r.top);
   card.style.left = pos.left + 'px';
   card.style.top = pos.top + 'px';
  });
 }
 inicializarArrasteJanelaEdu('fpRlEduSimHeader', 'fpRlEduSimulador', 'fpRlEduSimModal');
 inicializarArrasteJanelaEdu('fpRlEduTblHeader', 'fpRlEduTblCard', 'fpRlEduTblModal');
 inicializarArrasteJanelaEdu('fpRlSaudeSimHeader', 'fpRlSaudeSimulador', 'fpRlSaudeSimModal');
 inicializarArrasteJanelaEdu('fpRlSaudeTblHeader', 'fpRlSaudeTblCard', 'fpRlSaudeTblModal');
 el('fpRlEmpModoSeg')?.addEventListener('click', e => {
  const btnVisao = e.target.closest('button[data-rl-visao]');
  if (btnVisao){
   const nova = btnVisao.dataset.rlVisao;
   if (nova && nova !== empVisaoAtiva){
    empVisaoAtiva = nova;
    if (ultimaSerieEmp2050.length){
     renderizarColunasEmpilhadas('fpRlGraficoEmpilhado', ultimaSerieEmp2050, ultimoModoValor, null);
    }
   }
   return;
  }
  const btn = e.target.closest('button[data-rl-empmode]');
  if (!btn) return;
  const ehTaxa = btn.dataset.rlEmpmode === 'taxa';
  const cb = el('fpRlTaxaCresc');
  if (cb && cb.checked === ehTaxa) return;
  if (cb) cb.checked = ehTaxa;
  atualizarGrafico1PorOpcoes();
 });
 el('fpRlFundebModoSeg')?.addEventListener('click', e => {
  const btn = e.target.closest('button[data-rl-fundebmode]');
  if (!btn) return;
  const novoModo = btn.dataset.rlFundebmode === 'pct' ? 'pct' : 'valores';
  if (fundebModoGrafico === novoModo) return;
  fundebModoGrafico = novoModo;
  sincronizarGrupoSeg('fpRlFundebModoSeg', 'rlFundebmode', novoModo);
  if (ultimaSerieEmp2050.length){
   renderizarColunasFundeb('fpRlGraficoFundeb', ultimaSerieEmp2050, ultimoModoValor);
  }
 });

 el('fpRlCagrOrdemSeg')?.addEventListener('click', e => {
  const btn = e.target.closest('button[data-rl-ordem]');
  if (!btn) return;
  if (el('fpRlCagrOrdem')) el('fpRlCagrOrdem').value = btn.dataset.rlOrdem;
  renderizarTabelaCagr();
 });
 el('fpRlCagrOrdem')?.addEventListener('change', renderizarTabelaCagr);

 async function obterReceitaCorrenteRecente(codigo){
  const cod = Number(codigo);
  if (!Number.isFinite(cod) || cod <= 0) return null;
  try {
   const dados = await carregarSerieMunicipioSupabase(cod);
   const lista = dados?.serieNominal || [];
   for (let i = lista.length - 1; i >= 0; i--){
    const r = lista[i];
    const v = Number.isFinite(r?.rcNom) && r.rcNom > 0 ? r.rcNom
     : (Number.isFinite(r?.rcBrutaNom) && r.rcBrutaNom > 0 ? r.rcBrutaNom : null);
    if (v != null) return { ano: r.ano, valorMi: v };
   }
  } catch (_) {}
  return null;
 }

 return { atualizar, obterReceitaCorrenteRecente };
}
window.__HF_MODS__.recursosLivres = window.recursosLivresEquilibrio = recursosLivresEquilibrio = criarRecursosLivresEquilibrio();

// === Panorama Fiscal Histórico · SICONFI (3 gráficos iniciais na aba Equilíbrio Fiscal) ===
function criarPanoramaSiconfiEquilibrio(){
 const SUPABASE_URL = window.IBS_SUPABASE_URL || window.SUPABASE_URL || "https://plmrmwjwyfwibirvfyud.supabase.co";
 const SUPABASE_ANON_KEY = window.IBS_SUPABASE_ANON_KEY || window.SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBsbXJtd2p3eWZ3aWJpcnZmeXVkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxMzM3NjcsImV4cCI6MjExMTcwOTc2N30.c_oAgSYm6flTSUxCqVNvoe1TLM1OxjSNj-wunHETCm8";

 const ANOS_CAIXA = [2019, 2020, 2021, 2022, 2023, 2024, 2025];
 const ANOS_PRIMARIO = [2019, 2020, 2021, 2022, 2023, 2024, 2025];
 const ANOS_PESSOAL = [2019, 2020, 2021, 2022, 2023, 2024, 2025];

 const COR_VINC = '#008A5B';
 const COR_NVINC = '#0C1530';
 const COR_COM_RPPS = '#008A5B';
 const COR_SEM_RPPS = '#D94624';
 const COR_DTP_EXEC = '#008A5B';
 const COR_DTP_LEG = '#0284C7';
 const COR_PCT_LINHA = '#0C1530';

 const cacheLocal = new Map();
 const cachePoupanca = new Map();
 let modoValor = 'real';
 let poderAtivo = 'exec';
 let dadosAtuais = [];
 let dadosPoupAtuais = null;
 let dadosProj2026Atual = null;
 let codigoAtual = null;
 let reqSeq = 0;

 function numOuNulo(v){
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
 }

 function paraMi(valorReais, ano){
  const n = numOuNulo(valorReais);
  if (n === null) return null;
  const nomMi = n / 1e6;
  if (modoValor === 'nominal') return nomMi;
  const cenReal = { ...(model?.cenario || {}), categoria: 'projetado', modo: 'real' };
  const fator = typeof fatorMonetario === 'function' ? fatorMonetario(ano, cenReal) : 1;
  return nomMi * fator;
 }

 function fmtMiCurto(v){
  if (!Number.isFinite(v)) return '—';
  const s = v < 0 ? '−' : '';
  const a = Math.abs(v);
  if (a >= 1000) return s + nf(a / 1000, 2) + ' bi';
  return s + nf(a, a >= 100 ? 0 : 1);
 }

 function fmtReaisMi(v){
  if (!Number.isFinite(v)) return '—';
  const s = v < 0 ? '−' : '';
  return s + 'R$ ' + nf(Math.abs(v), 2) + ' mi';
 }

 function escalaNice(minRaw, maxRaw, divs = 4){
  let lo = Number.isFinite(minRaw) ? minRaw : 0;
  let hi = Number.isFinite(maxRaw) ? maxRaw : 1;
  if (Math.abs(hi - lo) < 1e-6){
   const d = Math.abs(hi) > 0 ? Math.abs(hi) * 0.2 : 1;
   lo -= d;
   hi += d;
  }
  const amp = hi - lo;
  const bruto = amp / Math.max(1, divs);
  const ordem = Math.pow(10, Math.floor(Math.log10(bruto || 1)));
  const passo = ([1, 2, 2.5, 5, 10].find(m => m * ordem >= bruto) ?? 10) * ordem;
  const minY = Math.floor(lo / passo) * passo;
  const maxY = Math.max(minY + passo, Math.ceil(hi / passo) * passo);
  return { minY, maxY, passo };
 }

 function pathBarraArredondada(x, yTop, yBottom, w, rMax, cima = true){
  const h = Math.max(0, yBottom - yTop);
  if (h <= 0.2) return '';
  const r = Math.min(rMax, w / 2, h);
  if (cima){
   return 'M ' + x.toFixed(1) + ' ' + yBottom.toFixed(1) +
    ' L ' + x.toFixed(1) + ' ' + (yTop + r).toFixed(1) +
    ' Q ' + x.toFixed(1) + ' ' + yTop.toFixed(1) + ' ' + (x + r).toFixed(1) + ' ' + yTop.toFixed(1) +
    ' L ' + (x + w - r).toFixed(1) + ' ' + yTop.toFixed(1) +
    ' Q ' + (x + w).toFixed(1) + ' ' + yTop.toFixed(1) + ' ' + (x + w).toFixed(1) + ' ' + (yTop + r).toFixed(1) +
    ' L ' + (x + w).toFixed(1) + ' ' + yBottom.toFixed(1) + ' Z';
  }
  return 'M ' + x.toFixed(1) + ' ' + yTop.toFixed(1) +
   ' L ' + (x + w).toFixed(1) + ' ' + yTop.toFixed(1) +
   ' L ' + (x + w).toFixed(1) + ' ' + (yBottom - r).toFixed(1) +
   ' Q ' + (x + w).toFixed(1) + ' ' + yBottom.toFixed(1) + ' ' + (x + w - r).toFixed(1) + ' ' + yBottom.toFixed(1) +
   ' L ' + (x + r).toFixed(1) + ' ' + yBottom.toFixed(1) +
   ' Q ' + x.toFixed(1) + ' ' + yBottom.toFixed(1) + ' ' + x.toFixed(1) + ' ' + (yBottom - r).toFixed(1) + ' Z';
 }

 function mapClientParaSvgX(svg, ev, W, H){
  try {
   const ctm = svg.getScreenCTM && svg.getScreenCTM();
   if (ctm && typeof DOMPoint !== 'undefined'){
    return new DOMPoint(ev.clientX, ev.clientY).matrixTransform(ctm.inverse()).x;
   }
  } catch (_) {}
  const rect = svg.getBoundingClientRect();
  const scale = Math.min(rect.width / W, rect.height / H);
  return scale > 0 ? (ev.clientX - rect.left - (rect.width - W * scale) / 2) / scale : -1;
 }

 function posicionarTooltip(host, tip, ev){
  tip.hidden = false;
  const box = host.getBoundingClientRect();
  const relX = ev.clientX - box.left;
  const left = relX + 16 + tip.offsetWidth <= box.width
   ? relX + 16
   : Math.max(6, relX - 16 - tip.offsetWidth);
  tip.style.left = left.toFixed(0) + 'px';
  tip.style.top = '10px';
 }

 async function carregarDadosMunicipio(codIbge){
  const cod = Number(codIbge);
  if (!Number.isFinite(cod) || cod <= 0) return [];
  if (cacheLocal.has(cod)) return cacheLocal.get(cod);

  let rows = [];
  if (window.SupabaseIBS && typeof window.SupabaseIBS.buscarSiconfiFiscalPorMunicipio === 'function'){
   rows = await window.SupabaseIBS.buscarSiconfiFiscalPorMunicipio(cod);
  } else if (window.SupabaseIBS && typeof window.SupabaseIBS.sbFetchAll === 'function'){
   rows = await window.SupabaseIBS.sbFetchAll('siconfi_fiscal_anual', '*', 'cod_ibge=eq.' + encodeURIComponent(String(cod)) + '&order=ano.asc', 1000, 1);
  } else {
   let token = SUPABASE_ANON_KEY;
   try {
    const raw = sessionStorage.getItem('ibs_supabase_session_v1') || localStorage.getItem('ibs_supabase_session_v1');
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed?.access_token) token = parsed.access_token;
   } catch (_) {}
   const url = String(SUPABASE_URL).replace(/\/$/, '') + '/rest/v1/siconfi_fiscal_anual?select=*&cod_ibge=eq.' + encodeURIComponent(String(cod)) + '&order=ano.asc';
   const resp = await fetch(url, {
    cache: 'no-store',
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + token, Accept: 'application/json' }
   });
   if (!resp.ok) throw new Error('HTTP ' + resp.status + ' ao consultar siconfi_fiscal_anual');
   rows = await resp.json();
  }

  const lista = Array.isArray(rows) ? rows : [];
  cacheLocal.set(cod, lista);
  return lista;
 }

 // Normaliza payloads de /api/v1/evolucao-despesa e /api/v1/evolucao-receita para R$ milhões
 function normalizarUnidEvolucao(doc, tipo){
  if (!doc || !doc.payload_json) return null;
  let p = doc.payload_json;
  if (typeof p === 'string'){ try { p = JSON.parse(p); } catch { return null; } }
  if (!p || !Array.isArray(p.anos) || !p.anos.length) return null;
  let emReais = false;
  const unid = String(p.unidade || '').toLowerCase();
  if (unid === 'reais' || unid === 'brl' || unid === 'r$') emReais = true;
  else if (unid !== 'milhoes' && unid !== 'mi'){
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
     cand = Number(n.despesa_corrente_total?.[k]) || Number(n.despesa_liquidada_total?.[k]) ||
      ((Number(n.pessoal_3_1?.[k]) || 0) + (Number(n.custeio_3_3?.[k]) || 0));
    }
    if (Number.isFinite(cand) && cand > amostra) amostra = cand;
   }
   if (popRef > 0 && (amostra / popRef) > 100) emReais = true;
  }
  const conv = arr => Array.isArray(arr) ? arr.map(v => (v == null || !Number.isFinite(Number(v))) ? null : (emReais ? Number(v) / 1e6 : Number(v))) : [];
  const anos = p.anos.map(Number);
  if (tipo === 'receita'){
   const e = p.estrutura || {};
   return {
    anos,
    rcTotal: conv(e.receita_corrente_total),
    trib: conv(e.tributaria_propria),
    transf: conv(e.transferencias_correntes),
    outras: conv(e.outras_correntes)
   };
  }
  const n = p.natureza_gnd || {};
  return {
   anos,
   dcTotal: conv(n.despesa_corrente_total),
   p31: conv(n.pessoal_3_1),
   c33: conv(n.custeio_3_3),
   j32: conv(n.juros_3_2),
   div: conv(n.divida_3_2_4_6),
   rcRef: conv(p.receita_corrente_ref),
   poup: conv(p.poupanca_corrente)
  };
 }

 // Helpers autocontidos do Panorama SICONFI para apuração da Poupança Corrente (CAPAG / STN):
 // DC = Despesas Correntes Empenhadas (DCA Anexo I-D: Exceto Intra + Intra-Orçamentárias)
 // RCA = Receita Corrente Ajustada (DCA Anexo I-C: RC Bruta 1.0 + 7.0 − Deduções FUNDEB − Outras Deduções/Transf.)
 const ANO_POUP_INI = 2017;
 const ANO_POUP_FIM = 2025;
 let dimCapagCache = null, dimCapagPromise = null;

 function normTxtCapag(s){
  return String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
 }

 function normCodRecCapag(raw){
  const s = String(raw ?? '').trim().split(/\s*-\s*/)[0].trim();
  const digits = s.replace(/\D/g, '');
  if (digits.length === 10 && digits.endsWith('00')) return digits.slice(0, 8);
  if (digits.length === 9 && digits.endsWith('0')) return digits.slice(0, 8);
  return digits;
 }

 function classificarColRecCapag(col){
  const nome = normTxtCapag(col?.nome || col?.coluna || '');
  const tipo = String(col?.tipo_movimento || '').toUpperCase();
  const sinal = Number(col?.sinal);
  const id = Number(col?.id ?? col?.coluna_id);
  if (nome.includes('fundeb') || id === 3) return { cat: 'FUNDEB', prio: 2 };
  if (tipo === 'DEDUCAO' || sinal < 0 || nome.includes('deduc') || id === 1 || id === 4 || id === 5){
   const prio = (nome.includes('outras') || nome.includes('transfer') || id === 4 || id === 5) ? 2 : 1;
   return { cat: 'OUTRA_DED', prio };
  }
  if (tipo === 'BRUTA' || sinal > 0 || nome.includes('realizad') || id === 2 || id === 6){
   const prio = (nome.includes('bruta') || id === 6) ? 2 : 1;
   return { cat: 'BRUTA', prio };
  }
  return { cat: 'OUTRO', prio: 0 };
 }

 function classificarColDespCapag(col){
  const txt = normTxtCapag((col?.nome || '') + ' ' + (col?.codigo || ''));
  if (txt.includes('resto') || txt.includes('rp ') || txt.includes('inscrit') || txt.includes('cancel')) return 'OUTRO';
  if (txt.includes('empenh')) return 'EMPENHADA';
  if (txt.includes('liquid')) return 'LIQUIDADA';
  if (txt.includes('pag')) return 'PAGA';
  return 'OUTRO';
 }

 async function consultarSupabaseCapag(tabela, select, filtro){
  if (window.SupabaseIBS && typeof window.SupabaseIBS.sbFetchAll === 'function'){
   return await window.SupabaseIBS.sbFetchAll(tabela, select, filtro, 1000, 4);
  }
  let token = SUPABASE_ANON_KEY;
  try {
   const raw = sessionStorage.getItem('ibs_supabase_session_v1') || localStorage.getItem('ibs_supabase_session_v1');
   const parsed = raw ? JSON.parse(raw) : null;
   if (parsed?.access_token) token = parsed.access_token;
  } catch (_) {}
  const qs = `select=${encodeURIComponent(select)}${filtro ? '&' + filtro : ''}`;
  const baseUrl = `${String(SUPABASE_URL).replace(/\/$/, '')}/rest/v1/${tabela}?${qs}`;
  const pageSize = 1000;
  const out = [];
  for (let off = 0; off < 20000; off += pageSize){
   const resp = await fetch(baseUrl, {
    headers: {
     apikey: SUPABASE_ANON_KEY,
     Authorization: 'Bearer ' + token,
     Accept: 'application/json',
     Range: `${off}-${off + pageSize - 1}`
    }
   });
   if (!resp.ok) throw new Error(`HTTP ${resp.status} em ${tabela}`);
   const batch = await resp.json();
   if (!Array.isArray(batch) || !batch.length) break;
   out.push(...batch);
   if (batch.length < pageSize) break;
  }
  return out;
 }

 async function carregarDimensoesCapag(){
  if (dimCapagCache) return dimCapagCache;
  if (dimCapagPromise) return dimCapagPromise;
  dimCapagPromise = (async () => {
   const [recCols, recContas, despCols, despContas, despGrupos] = await Promise.all([
    consultarSupabaseCapag('dim_receita_coluna', 'id,nome,tipo_movimento,sinal', 'order=id.asc'),
    consultarSupabaseCapag('dim_receita_conta', 'id,conta_original,codigo_conta,descricao_conta', 'order=id.asc'),
    consultarSupabaseCapag('dim_despesa_coluna', 'id,nome,codigo,ordem', 'order=id.asc').catch(() => []),
    consultarSupabaseCapag('dim_despesa_conta', 'id,conta_original,codigo_conta,descricao_conta,grupo_id,soma_no_grupo', 'order=id.asc').catch(() => []),
    consultarSupabaseCapag('dim_despesa_grupo', 'id,codigo,nome,categoria_macro,eh_subtotal,ordem', 'order=id.asc').catch(() => [])
   ]);

   const recColMap = new Map();
   for (const c of (recCols || [])){
    recColMap.set(Number(c.id), { ...c, ...classificarColRecCapag(c) });
   }

   const recContaMap = new Map();
   for (const ct of (recContas || [])){
    const norm = normCodRecCapag(ct.codigo_conta || ct.conta_original);
    const descNorm = normTxtCapag(ct.descricao_conta || ct.conta_original || '');
    recContaMap.set(Number(ct.id), { norm, descNorm });
   }

   const despColMap = new Map();
   for (const c of (despCols || [])){
    despColMap.set(Number(c.id), classificarColDespCapag(c));
   }

   const despGrupoMap = new Map();
   for (const g of (despGrupos || [])){
    despGrupoMap.set(Number(g.id), {
     id: Number(g.id),
     codigoNorm: normTxtCapag(g.codigo || ''),
     nomeNorm: normTxtCapag(g.nome || ''),
     macroNorm: normTxtCapag(g.categoria_macro || ''),
     ehSubtotal: Boolean(g.eh_subtotal)
    });
   }

   const despContaMap = new Map();
   for (const ct of (despContas || [])){
    const rawCod = String(ct.codigo_conta || ct.conta_original || '').trim().split(/\s*-\s*/)[0].trim();
    const digits = rawCod.replace(/\D/g, '');
    const origNorm = normTxtCapag(ct.conta_original || '');
    const descNorm = normTxtCapag(ct.descricao_conta || ct.conta_original || '');
    const grp = despGrupoMap.get(Number(ct.grupo_id)) || null;
    const grpNome = grp?.nomeNorm || '';
    const grpCod = grp?.codigoNorm || '';

    const textoIntra = (origNorm.includes('intra') && !origNorm.includes('exceto intra')) ||
     (descNorm.includes('intra') && !descNorm.includes('exceto intra')) ||
     (grpNome.includes('intra') && !grpNome.includes('exceto intra')) ||
     (grpCod.includes('intra') && !grpCod.includes('exceto'));
    const mod91 = digits.length >= 4 && digits[0] === '3' && digits.slice(2, 4) === '91';
    const ehIntra = textoIntra || mod91;

    let papel = 'OUTRO';
    if (!ehIntra){
     if (/^30+$/.test(digits) || (digits === '' && descNorm === 'despesas correntes') ||
         (grpNome.includes('despesas correntes') && grp?.ehSubtotal && (/^30*$/.test(digits) || descNorm.includes('despesas correntes')))){
      papel = 'DC_TOTAL_EXC';
     } else if (/^310*$/.test(digits) || (digits === '' && descNorm.includes('pessoal e encargos'))){
      papel = 'GND31_EXC';
     } else if (/^320*$/.test(digits) || (digits === '' && descNorm.includes('juros e encargos'))){
      papel = 'GND32_EXC';
     } else if (/^330*$/.test(digits) || (digits === '' && descNorm.includes('outras despesas correntes'))){
      papel = 'GND33_EXC';
     } else if (ct.soma_no_grupo && (digits.startsWith('3') || grpNome.includes('despesas correntes'))){
      papel = 'LEAF_DC_EXC';
     }
    } else {
     if (/^30+$/.test(digits) || (descNorm.includes('despesas correntes') && !descNorm.includes('outras despesas correntes'))){
      papel = 'DC_TOTAL_INTRA';
     } else if (/^310*$/.test(digits) || (digits === '' && descNorm.includes('pessoal e encargos'))){
      papel = 'GND31_INTRA';
     } else if (/^31910*$/.test(digits)){
      papel = 'MOD3191_INTRA';
     } else if (/^320*$/.test(digits) || (digits === '' && descNorm.includes('juros e encargos'))){
      papel = 'GND32_INTRA';
     } else if (/^32910*$/.test(digits)){
      papel = 'MOD3291_INTRA';
     } else if (/^330*$/.test(digits) || (digits === '' && descNorm.includes('outras despesas correntes'))){
      papel = 'GND33_INTRA';
     } else if (/^33910*$/.test(digits)){
      papel = 'MOD3391_INTRA';
     } else if (/^40+$/.test(digits) || descNorm.includes('despesas de capital')){
      papel = 'CAP_TOTAL_INTRA';
     } else if ((!digits || /^0+$/.test(digits)) &&
                (descNorm.includes('intra-orcamentar') || descNorm.includes('intraorcamentar') || (grpNome.includes('intra') && grp?.ehSubtotal)) &&
                !descNorm.includes('invest') && !descNorm.includes('amort') && !descNorm.includes('invers')){
      papel = 'MACRO_TOTAL_INTRA';
     } else if (ct.soma_no_grupo && digits.startsWith('3')){
      papel = 'LEAF_DC_INTRA';
     }
    }

    despContaMap.set(Number(ct.id), { papel, digits, ehIntra });
   }

   dimCapagCache = { recColMap, recContaMap, despColMap, despContaMap };
   dimCapagPromise = null;
   return dimCapagCache;
  })().catch(err => {
   dimCapagPromise = null;
   throw err;
  });
  return dimCapagPromise;
 }

 function acumularSlotPrio(slot, prio, val){
  if (prio > slot.prio){ slot.prio = prio; slot.val = val; }
  else if (prio === slot.prio){ slot.val += val; }
 }

 // Extrai Despesas Correntes Empenhadas (DCA Anexo I-D) e Receita Corrente Ajustada (DCA Anexo I-C)
 // conforme a metodologia oficial da STN/CAPAG (Portaria MF nº 1.583/2023 e Portaria STN nº 217/2024).
 async function carregarDadosPoupancaMunicipio(codIbge){
  const cod = Number(codIbge);
  if (!Number.isFinite(cod) || cod <= 0) return null;
  if (cachePoupanca.has(cod)) return cachePoupanca.get(cod);

  const porAnoRatio = new Map();
  const rcaAnoMap = new Map();
  const dcAnoMap = new Map();

  // 1) Leitura direta da DCA real no Supabase (2017–2025)
  try {
   const [dims, fatosRec, fatosDesp] = await Promise.all([
    carregarDimensoesCapag(),
    consultarSupabaseCapag(
     'fato_receita_municipal_anual',
     'cod_ibge,ano,coluna_ids,conta_ids,valores_centavos',
     `cod_ibge=eq.${encodeURIComponent(cod)}&ano=gte.${ANO_POUP_INI}&ano=lte.${ANO_POUP_FIM}&order=ano.asc`
    ),
    consultarSupabaseCapag(
     'fato_despesa_municipal_anual',
     'cod_ibge,ano,coluna_ids,conta_ids,valores_centavos',
     `cod_ibge=eq.${encodeURIComponent(cod)}&ano=gte.${ANO_POUP_INI}&ano=lte.${ANO_POUP_FIM}&order=ano.asc`
    ).catch(errD => {
     console.warn('[Poupança Corrente CAPAG] Falha ao consultar fato_despesa_municipal_anual:', errD?.message || errD);
     return [];
    })
   ]);

   // 1A) Receita Corrente Ajustada (RCA · DCA Anexo I-C)
   // RCA = [RC Bruta Exceto Intra (1.0.0.0.00.0.0) + RC Bruta Intra (7.0.0.0.00.0.0)]
   //       − [Deduções FUNDEB + Deduções Transf. Constitucionais + Outras Deduções de 1.0 e 7.0]
   for (const row of (fatosRec || [])){
    const ano = Number(row.ano);
    if (!Number.isFinite(ano) || ano < ANO_POUP_INI || ano > ANO_POUP_FIM) continue;
    const cols = Array.isArray(row.coluna_ids) ? row.coluna_ids : [];
    const contas = Array.isArray(row.conta_ids) ? row.conta_ids : [];
    const vals = Array.isArray(row.valores_centavos) ? row.valores_centavos : [];
    const n = Math.min(cols.length, contas.length, vals.length);

    const b = {
     rc1Bruta: { prio: 0, val: 0 },
     rc1Fundeb: 0,
     rc1OutraDed: { prio: 0, val: 0 },
     rc7Bruta: { prio: 0, val: 0 },
     rc7Fundeb: 0,
     rc7OutraDed: { prio: 0, val: 0 },
     orig1Bruta: { prio: 0, val: 0 },
     orig1Fundeb: 0,
     orig1OutraDed: { prio: 0, val: 0 },
     orig7Bruta: { prio: 0, val: 0 },
     orig7Fundeb: 0,
     orig7OutraDed: { prio: 0, val: 0 }
    };

    for (let i = 0; i < n; i++){
     const colInfo = dims.recColMap.get(Number(cols[i]));
     const ctInfo = dims.recContaMap.get(Number(contas[i]));
     if (!colInfo || !ctInfo || colInfo.cat === 'OUTRO') continue;
     const vMi = Number(vals[i]) / 100 / 1e6;
     if (!Number.isFinite(vMi)) continue;

     const norm = ctInfo.norm || '';
     const ehRc1 = norm === '10000000' || (!norm && ctInfo.descNorm === 'receitas correntes');
     const ehRc7 = norm === '70000000' || (!norm && ctInfo.descNorm.includes('receitas correntes') && ctInfo.descNorm.includes('intra'));
     const ehOrig1 = norm.length === 8 && norm[0] === '1' && norm[1] !== '0' && norm.slice(2) === '000000';
     const ehOrig7 = norm.length === 8 && norm[0] === '7' && norm[1] !== '0' && norm.slice(2) === '000000';

     if (ehRc1){
      if (colInfo.cat === 'BRUTA') acumularSlotPrio(b.rc1Bruta, colInfo.prio, vMi);
      else if (colInfo.cat === 'FUNDEB') b.rc1Fundeb += Math.abs(vMi);
      else if (colInfo.cat === 'OUTRA_DED') acumularSlotPrio(b.rc1OutraDed, colInfo.prio, Math.abs(vMi));
     } else if (ehRc7){
      if (colInfo.cat === 'BRUTA') acumularSlotPrio(b.rc7Bruta, colInfo.prio, vMi);
      else if (colInfo.cat === 'FUNDEB') b.rc7Fundeb += Math.abs(vMi);
      else if (colInfo.cat === 'OUTRA_DED') acumularSlotPrio(b.rc7OutraDed, colInfo.prio, Math.abs(vMi));
     } else if (ehOrig1){
      if (colInfo.cat === 'BRUTA') acumularSlotPrio(b.orig1Bruta, colInfo.prio, vMi);
      else if (colInfo.cat === 'FUNDEB') b.orig1Fundeb += Math.abs(vMi);
      else if (colInfo.cat === 'OUTRA_DED') acumularSlotPrio(b.orig1OutraDed, colInfo.prio, Math.abs(vMi));
     } else if (ehOrig7){
      if (colInfo.cat === 'BRUTA') acumularSlotPrio(b.orig7Bruta, colInfo.prio, vMi);
      else if (colInfo.cat === 'FUNDEB') b.orig7Fundeb += Math.abs(vMi);
      else if (colInfo.cat === 'OUTRA_DED') acumularSlotPrio(b.orig7OutraDed, colInfo.prio, Math.abs(vMi));
     }
    }

    const rc1B = b.rc1Bruta.val > 0 ? b.rc1Bruta.val : b.orig1Bruta.val;
    const rc7B = b.rc7Bruta.val > 0 ? b.rc7Bruta.val : b.orig7Bruta.val;
    const rc1F = b.rc1Fundeb > 0 ? b.rc1Fundeb : b.orig1Fundeb;
    const rc7F = b.rc7Fundeb > 0 ? b.rc7Fundeb : b.orig7Fundeb;
    const rc1O = b.rc1OutraDed.val > 0 ? b.rc1OutraDed.val : b.orig1OutraDed.val;
    const rc7O = b.rc7OutraDed.val > 0 ? b.rc7OutraDed.val : b.orig7OutraDed.val;

    const rcBruta = rc1B + rc7B;
    const rcDedFundeb = rc1F + rc7F;
    const rcDedOutras = rc1O + rc7O;
    const rcDedTotal = rcDedFundeb + rcDedOutras;
    const rca = Math.max(0, rcBruta - rcDedTotal);

    if (rcBruta > 0 && rca > 0){
     rcaAnoMap.set(ano, { rca, rcBruta, rcIntra: rc7B, rcDedFundeb, rcDedOutras, rcDedTotal });
    }
   }

   // 1B) Despesas Correntes Empenhadas (DCA Anexo I-D: Exceto Intra + Intra-Orçamentárias)
   const novoAcumDesp = () => ({
    DC_TOTAL_EXC: 0, GND31_EXC: 0, GND32_EXC: 0, GND33_EXC: 0, LEAF_DC_EXC: 0,
    DC_TOTAL_INTRA: 0, GND31_INTRA: 0, MOD3191_INTRA: 0, GND32_INTRA: 0, MOD3291_INTRA: 0,
    GND33_INTRA: 0, MOD3391_INTRA: 0, CAP_TOTAL_INTRA: 0, MACRO_TOTAL_INTRA: 0, LEAF_DC_INTRA: 0
   });
   const consolidarEstagio = a => {
    const exc = a.DC_TOTAL_EXC > 0
     ? a.DC_TOTAL_EXC
     : ((a.GND31_EXC + a.GND32_EXC + a.GND33_EXC) > 0
      ? (a.GND31_EXC + a.GND32_EXC + a.GND33_EXC)
      : a.LEAF_DC_EXC);
    const gndIntra =
     (a.GND31_INTRA > 0 ? a.GND31_INTRA : a.MOD3191_INTRA) +
     (a.GND32_INTRA > 0 ? a.GND32_INTRA : a.MOD3291_INTRA) +
     (a.GND33_INTRA > 0 ? a.GND33_INTRA : a.MOD3391_INTRA);
    let intra = 0;
    if (a.DC_TOTAL_INTRA > 0) intra = a.DC_TOTAL_INTRA;
    else if (gndIntra > 0) intra = gndIntra;
    else if (a.LEAF_DC_INTRA > 0) intra = a.LEAF_DC_INTRA;
    else if (a.MACRO_TOTAL_INTRA > 0) intra = Math.max(0, a.MACRO_TOTAL_INTRA - a.CAP_TOTAL_INTRA);
    const total = exc + intra;
    return total > 0 ? { dc: total, dcExceto: exc, dcIntra: intra } : null;
   };

   for (const row of (fatosDesp || [])){
    const ano = Number(row.ano);
    if (!Number.isFinite(ano) || ano < ANO_POUP_INI || ano > ANO_POUP_FIM) continue;
    const cols = Array.isArray(row.coluna_ids) ? row.coluna_ids : [];
    const contas = Array.isArray(row.conta_ids) ? row.conta_ids : [];
    const vals = Array.isArray(row.valores_centavos) ? row.valores_centavos : [];
    const n = Math.min(cols.length, contas.length, vals.length);

    const porEstagio = { EMPENHADA: novoAcumDesp(), LIQUIDADA: novoAcumDesp() };
    for (let i = 0; i < n; i++){
     const est = dims.despColMap.get(Number(cols[i]));
     if (est !== 'EMPENHADA' && est !== 'LIQUIDADA') continue;
     const ctInfo = dims.despContaMap.get(Number(contas[i]));
     if (!ctInfo || ctInfo.papel === 'OUTRO') continue;
     const vMi = Number(vals[i]) / 100 / 1e6;
     if (!Number.isFinite(vMi) || vMi <= 0) continue;
     const acc = porEstagio[est];
     if (ctInfo.papel.startsWith('LEAF_')){
      acc[ctInfo.papel] += vMi;
     } else {
      acc[ctInfo.papel] = Math.max(acc[ctInfo.papel], vMi);
     }
    }

    const resEmp = consolidarEstagio(porEstagio.EMPENHADA);
    if (resEmp){
     dcAnoMap.set(ano, { ...resEmp, estagio: 'Empenhada' });
    } else {
     const resLiq = consolidarEstagio(porEstagio.LIQUIDADA);
     if (resLiq) dcAnoMap.set(ano, { ...resLiq, estagio: 'Liquidada' });
    }
   }

   for (const [ano, rcObj] of rcaAnoMap.entries()){
    const dcObj = dcAnoMap.get(ano);
    if (dcObj && dcObj.dc > 0 && rcObj.rca > 0){
     porAnoRatio.set(ano, {
      dc: dcObj.dc,
      dcExceto: dcObj.dcExceto,
      dcIntra: dcObj.dcIntra,
      estagio: dcObj.estagio,
      rc: rcObj.rca,
      rcBruta: rcObj.rcBruta,
      rcDedTotal: rcObj.rcDedTotal,
      ratioPct: (dcObj.dc / rcObj.rca) * 100,
      fonte: 'SICONFI/DCA (CAPAG)'
     });
    }
   }
  } catch (err) {
   console.warn('[Poupança Corrente CAPAG] Erro ao apurar via Supabase DCA:', err?.message || err);
  }

  // 2) Complementa apenas anos faltantes com payload real da API (preservando RCA da DCA se já apurada)
  if (porAnoRatio.size < 9){
   const baseApi = window.IBS_API_BASE || '';
   const lerJson = async rota => {
    try {
     const r = await fetch(baseApi + rota + encodeURIComponent(cod));
     return r.ok ? await r.json() : null;
    } catch (_) { return null; }
   };
   const [rawDesp, rawRec] = await Promise.all([
    lerJson('/api/v1/evolucao-despesa/'),
    lerJson('/api/v1/evolucao-receita/')
   ]);
   const desp = normalizarUnidEvolucao(rawDesp, 'despesa');
   const rec = normalizarUnidEvolucao(rawRec, 'receita');
   const rcPorAno = new Map();
   if (rec){
    rec.anos.forEach((a, i) => {
     const vTot = rec.rcTotal[i];
     const vSoma = (rec.trib[i] || 0) + (rec.transf[i] || 0) + (rec.outras[i] || 0);
     const val = (Number.isFinite(vTot) && vTot > 0) ? vTot : (vSoma > 0 ? vSoma : null);
     if (val != null) rcPorAno.set(a, val);
    });
   }
   if (desp){
    desp.anos.forEach((a, i) => {
     if (porAnoRatio.has(a)) return;
     const dcObjDca = dcAnoMap.get(a);
     let dc = dcObjDca?.dc ?? desp.dcTotal[i];
     if (!(Number.isFinite(dc) && dc > 0)){
      const j = Number.isFinite(desp.j32[i]) ? desp.j32[i] : ((desp.div[i] || 0) * 0.35);
      const soma = (desp.p31[i] || 0) + (desp.c33[i] || 0) + j;
      dc = soma > 0 ? soma : null;
     }
     const rcObjDca = rcaAnoMap.get(a);
     const rc = rcObjDca?.rca ?? (Number.isFinite(desp.rcRef[i]) && desp.rcRef[i] > 0 ? desp.rcRef[i] : (rcPorAno.get(a) ?? null));
     if (Number.isFinite(dc) && dc > 0 && Number.isFinite(rc) && rc > 0){
      porAnoRatio.set(a, {
       dc,
       dcExceto: dcObjDca?.dcExceto ?? null,
       dcIntra: dcObjDca?.dcIntra ?? null,
       estagio: dcObjDca?.estagio ?? 'Liquidada',
       rc,
       rcBruta: rcObjDca?.rcBruta ?? null,
       rcDedTotal: rcObjDca?.rcDedTotal ?? null,
       ratioPct: (dc / rc) * 100,
       fonte: rcObjDca ? 'SICONFI/DCA + Evolução' : 'Evolução'
      });
     }
    });
   }
  }

  cachePoupanca.set(cod, porAnoRatio);
  return porAnoRatio;
 }

 // ---------------------------------------------------------------------------
 // GRÁFICO 1: Disponibilidade de Caixa (2019–2025) — Vinculados e Não Vinculados
 // ---------------------------------------------------------------------------
 function renderGraficoCaixa(porAno){
  const host = el('fpSfGrafCaixa');
  if (!host) return;
  const unid = modoValor === 'real' ? 'R$ mi · dez/2026' : 'R$ mi · nominal';
  if (el('fpSfCaixaSub')){
   el('fpSfCaixaSub').textContent = 'Caixa líquido após RP não processados · Exceto RPPS (' + unid + ')';
  }

  const serie = ANOS_CAIXA.map(ano => {
   const r = porAno.get(ano);
   const vinc = r ? paraMi(r.caixa_liq_vinc, ano) : null;
   const nvinc = r ? paraMi(r.caixa_liq_nvinc, ano) : null;
   let tot = r ? paraMi(r.caixa_liq_total, ano) : null;
   if (tot === null && (vinc !== null || nvinc !== null)){
    tot = (vinc || 0) + (nvinc || 0);
   }
   const rpExec = r ? paraMi(r.rp_exec_total, ano) : null;
   const tem = vinc !== null || nvinc !== null || tot !== null;
   return { ano, vinc, nvinc, tot, rpExec, tem };
  });

  const anCaixa = el('fpAnaliseCaixa');
  if (!serie.some(d => d.tem)){
   host.innerHTML = '<p class="fp-sf-empty">Sem registros de Disponibilidade de Caixa (Anexo 05) entre 2019 e 2025 para este município.</p>';
   if (anCaixa) anCaixa.innerHTML = '<p>Sem registros de Disponibilidade de Caixa (RGF Anexo 05) entre 2019 e 2025 para este município.</p>';
   return;
  }

  let minRaw = 0, maxRaw = 0;
  for (const d of serie){
   if (!d.tem) continue;
   let pos = 0, neg = 0;
   if (Number.isFinite(d.vinc)){
    if (d.vinc >= 0) pos += d.vinc; else neg += d.vinc;
   }
   if (Number.isFinite(d.nvinc)){
    if (d.nvinc >= 0) pos += d.nvinc; else neg += d.nvinc;
   }
   if (d.vinc === null && d.nvinc === null && Number.isFinite(d.tot)){
    if (d.tot >= 0) pos = d.tot; else neg = d.tot;
   }
   if (pos > maxRaw) maxRaw = pos;
   if (neg < minRaw) minRaw = neg;
  }

  const { minY, maxY, passo } = escalaNice(minRaw, maxRaw, 4);
  const W = 540, H = 264, padL = 56, padR = 16, padT = 24, padB = 32;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const yPos = v => padT + plotH - ((v - minY) / (maxY - minY)) * plotH;
  const yZero = yPos(0);
  const stepX = plotW / serie.length;
  const barW = Math.min(44, Math.max(18, stepX * 0.56));

  let out = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Disponibilidade de Caixa 2019 a 2025 dividida entre Recursos Vinculados e Não Vinculados">';
  out += '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="transparent"/>';

  for (let v = minY; v <= maxY + passo * 0.001; v += passo){
   const yy = yPos(v);
   const isZero = Math.abs(v) < 1e-6;
   out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="' + (isZero ? '#5E4B3C' : '#E3D5BE') + '" stroke-width="' + (isZero ? '1.3' : '1') + '"/>';
   const lblY = isZero ? '0' : fmtMiCurto(v);
   out += '<text x="' + (padL - 8) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end" font-size="12" fill="#5E4B3C">' + lblY + '</text>';
  }

  out += '<rect data-sf-band x="0" y="' + padT + '" width="' + Math.max(20, stepX - 6).toFixed(1) + '" height="' + plotH + '" rx="6" fill="#E2F5EE" fill-opacity="0.65" visibility="hidden"/>';

  serie.forEach((d, j) => {
   const cx = padL + stepX * (j + 0.5);
   const xBar = cx - barW / 2;
   out += '<text x="' + cx.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="12" font-weight="' + (j === serie.length - 1 ? '700' : '600') + '" fill="#5E4B3C">' + d.ano + '</text>';
   if (!d.tem) return;

   let posBase = 0, negBase = 0;
   const segsPos = [], segsNeg = [];

   const empilhar = (val, cor) => {
    if (!Number.isFinite(val) || Math.abs(val) < 1e-9) return;
    if (val > 0){
     segsPos.push({ y0: posBase, y1: posBase + val, cor });
     posBase += val;
    } else {
     segsNeg.push({ y0: negBase, y1: negBase + val, cor });
     negBase += val;
    }
   };

   empilhar(d.vinc, COR_VINC);
   empilhar(d.nvinc, COR_NVINC);

   out += '<g data-sf-col="' + j + '">';
   segsPos.forEach((s, idx) => {
    const yt = yPos(s.y1), yb = yPos(s.y0);
    if (idx === segsPos.length - 1){
     out += '<path d="' + pathBarraArredondada(xBar, yt, yb, barW, 4, true) + '" fill="' + s.cor + '"/>';
    } else {
     out += '<rect x="' + xBar.toFixed(1) + '" y="' + yt.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + Math.max(0, yb - yt).toFixed(1) + '" fill="' + s.cor + '"/>';
    }
   });
   segsNeg.forEach((s, idx) => {
    const yt = yPos(s.y0), yb = yPos(s.y1);
    if (idx === segsNeg.length - 1){
     out += '<path d="' + pathBarraArredondada(xBar, yt, yb, barW, 4, false) + '" fill="' + s.cor + '"/>';
    } else {
     out += '<rect x="' + xBar.toFixed(1) + '" y="' + yt.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + Math.max(0, yb - yt).toFixed(1) + '" fill="' + s.cor + '"/>';
    }
   });
   if (segsPos.length === 2){
    const yDiv = yPos(segsPos[0].y1);
    out += '<line x1="' + xBar.toFixed(1) + '" x2="' + (xBar + barW).toFixed(1) + '" y1="' + yDiv.toFixed(1) + '" y2="' + yDiv.toFixed(1) + '" stroke="#FFFFFF" stroke-width="1" stroke-opacity="0.7"/>';
   }
   if (segsNeg.length === 2){
    const yDiv = yPos(segsNeg[0].y1);
    out += '<line x1="' + xBar.toFixed(1) + '" x2="' + (xBar + barW).toFixed(1) + '" y1="' + yDiv.toFixed(1) + '" y2="' + yDiv.toFixed(1) + '" stroke="#FFFFFF" stroke-width="1" stroke-opacity="0.7"/>';
   }
   out += '</g>';

   if (Number.isFinite(d.tot)){
    const yLbl = posBase > 0 ? Math.max(13, yPos(posBase) - 6) : Math.min(padT + plotH - 4, yPos(negBase) + 12);
    out += '<text x="' + cx.toFixed(1) + '" y="' + yLbl.toFixed(1) + '" text-anchor="middle" font-size="9.5" font-weight="700" fill="#0C1530">' + fmtMiCurto(d.tot) + '</text>';
   }
  });

  if (minY < 0 && maxY > 0){
   out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yZero.toFixed(1) + '" y2="' + yZero.toFixed(1) + '" stroke="#5E4B3C" stroke-width="1.2"/>';
  }

  out += '<rect x="' + padL + '" y="' + padT + '" width="' + plotW + '" height="' + plotH + '" fill="transparent" style="cursor:crosshair"/>';
  out += '</svg><div class="fp-tooltip" role="tooltip" hidden></div>';
  host.innerHTML = out;

  const svg = host.querySelector('svg');
  const tip = host.querySelector('.fp-tooltip');
  const band = svg?.querySelector('[data-sf-band]');
  if (!svg || !tip) return;

  svg.onpointermove = ev => {
   const j = Math.floor((mapClientParaSvgX(svg, ev, W, H) - padL) / stepX);
   if (j < 0 || j >= serie.length || !serie[j].tem){
    tip.hidden = true;
    band?.setAttribute('visibility', 'hidden');
    svg.querySelectorAll('[data-sf-col]').forEach(g => g.classList.remove('fp-rl-bar-hover'));
    return;
   }
   const d = serie[j];
   if (band){
    band.setAttribute('x', (padL + stepX * j + 3).toFixed(1));
    band.setAttribute('visibility', 'visible');
   }
   svg.querySelectorAll('[data-sf-col]').forEach(g => g.classList.toggle('fp-rl-bar-hover', Number(g.dataset.sfCol) === j));

   const rpLinha = Number.isFinite(d.rpExec)
    ? '<div style="color:#E3D5BE;font-size:.73rem;margin-top:3px"><span>RP Não Liq. Exercício</span><b>' + fmtReaisMi(d.rpExec) + '</b></div>'
    : '';
   tip.innerHTML =
    '<strong>' + d.ano + ' · Caixa Líquido após RP · Exceto RPPS (' + escapeHTML(unid) + ')</strong>' +
    '<div><span><i style="background:' + COR_VINC + '"></i>Recursos Vinculados</span><b>' + fmtReaisMi(d.vinc) + '</b></div>' +
    '<div><span><i style="background:' + COR_NVINC + '"></i>Não Vinculados</span><b>' + fmtReaisMi(d.nvinc) + '</b></div>' +
    '<div class="fp-rl-tip-sep"><span>Total Líquido (após RP)</span><b>' + fmtReaisMi(d.tot) + '</b></div>' +
    rpLinha;
   posicionarTooltip(host, tip, ev);
  };
  svg.onpointerleave = () => {
   tip.hidden = true;
   band?.setAttribute('visibility', 'hidden');
   svg.querySelectorAll('[data-sf-col]').forEach(g => g.classList.remove('fp-rl-bar-hover'));
  };

  if (anCaixa){
   const validos = serie.filter(d => d.tem && Number.isFinite(d.tot));
   const prim = validos[0];
   const ult = validos.at(-1);
   if (ult){
    const clsTot = ult.tot >= 0 ? 'fp-an-gain' : 'fp-an-warn';
    const deltaTxt = (prim && prim.ano !== ult.ano)
     ? (' — ' + (ult.tot >= prim.tot ? 'expansão' : 'redução') + ' de ' + fmtReaisMi(Math.abs(ult.tot - prim.tot)) + ' ante ' + prim.ano)
     : '';
    const temSplit = Number.isFinite(ult.vinc) && Number.isFinite(ult.nvinc);
    const splitTxt = temSplit
     ? ('A composição reúne ' + fmtReaisMi(ult.vinc) + ' em recursos vinculados e <span class="' + (ult.nvinc >= 0 ? 'fp-an-hi' : 'fp-an-warn') + '">' + fmtReaisMi(ult.nvinc) + '</span> em não vinculados.')
     : '';
    const leitura = (Number.isFinite(ult.nvinc) && ult.nvinc < 0)
     ? 'O saldo negativo em recursos não vinculados sinaliza pressão de liquidez livre, exigindo contenção de restos a pagar.'
     : (ult.tot < 0
      ? 'A disponibilidade total negativa indica insuficiência financeira após restos a pagar não processados.'
      : 'A folga em recursos livres oferece colchão financeiro para absorver sazonalidades de arrecadação e compromissos de curto prazo.');
    anCaixa.innerHTML =
     '<p>Em ' + ult.ano + ', o caixa líquido após restos a pagar não processados (exceto RPPS) fechou em <span class="' + clsTot + '">' + fmtReaisMi(ult.tot) + '</span>' + deltaTxt + '.</p>' +
     '<p>' + (splitTxt ? splitTxt + ' ' : '') + leitura + '</p>';
   }
  }
 }

 // ---------------------------------------------------------------------------
 // GRÁFICO 2: Resultado Primário (2019–2025) — 2 linhas (Com e Sem RPPS)
 // ---------------------------------------------------------------------------
 function renderGraficoPrimario(porAno){
  const host = el('fpSfGrafPrimario');
  if (!host) return;
  const unid = modoValor === 'real' ? 'R$ mi · dez/2026' : 'R$ mi · nominal';
  if (el('fpSfPrimSub')){
   el('fpSfPrimSub').textContent = 'Acima da linha · Com RPPS e Sem RPPS (' + unid + ')';
  }

  const serie = ANOS_PRIMARIO.map(ano => {
   const r = porAno.get(ano);
   const comVal = r ? (r.res_primario_com_rpps ?? r.res_primario_unico ?? r.res_primario_padrao) : null;
   const semVal = r ? r.res_primario_sem_rpps : null;
   const com = r ? paraMi(comVal, ano) : null;
   const sem = r ? paraMi(semVal, ano) : null;
   return { ano, com, sem, tem: com !== null || sem !== null };
  });

  const anPrim = el('fpAnalisePrimario');
  const valores = serie.flatMap(d => [d.com, d.sem]).filter(Number.isFinite);
  if (!valores.length){
   host.innerHTML = '<p class="fp-sf-empty">Sem registros de Resultado Primário (Anexo 06) entre 2019 e 2025 para este município.</p>';
   if (anPrim) anPrim.innerHTML = '<p>Sem registros de Resultado Primário (RREO Anexo 06) entre 2019 e 2025 para este município.</p>';
   return;
  }

  const minV = Math.min(0, ...valores);
  const maxV = Math.max(0, ...valores);
  const { minY, maxY, passo } = escalaNice(minV, maxV, 4);

  const W = 540, H = 264, padL = 56, padR = 20, padT = 26, padB = 32;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const xPos = j => padL + (serie.length > 1 ? (j / (serie.length - 1)) * (plotW - 44) + 22 : plotW / 2);
  const yPos = v => padT + plotH - ((v - minY) / (maxY - minY)) * plotH;

  let out = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Resultado Primário 2019 a 2025 com e sem RPPS">';
  out += '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="transparent"/>';

  for (let v = minY; v <= maxY + passo * 0.001; v += passo){
   const yy = yPos(v);
   const isZero = Math.abs(v) < 1e-6;
   out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="' + (isZero ? '#5E4B3C' : '#E3D5BE') + '" stroke-width="' + (isZero ? '1.3' : '1') + '"' + (isZero ? ' stroke-dasharray="4 3"' : '') + '/>';
   out += '<text x="' + (padL - 8) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end" font-size="12" fill="' + (isZero ? '#2B1D12' : '#5E4B3C') + '">' + (isZero ? '0' : fmtMiCurto(v)) + '</text>';
  }

  serie.forEach((d, j) => {
   out += '<text x="' + xPos(j).toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="12" font-weight="' + (j === serie.length - 1 ? '700' : '600') + '" fill="#5E4B3C">' + d.ano + '</text>';
  });

  out += '<line data-sf-pcursor y1="' + padT + '" y2="' + (padT + plotH) + '" stroke="#5E4B3C" stroke-width="1.2" stroke-dasharray="3 3" visibility="hidden"/>';

  const montarPath = campo => {
   let d = '', ligado = false;
   serie.forEach((item, j) => {
    const val = item[campo];
    if (!Number.isFinite(val)){ ligado = false; return; }
    d += (ligado ? 'L' : 'M') + xPos(j).toFixed(1) + ' ' + yPos(val).toFixed(1) + ' ';
    ligado = true;
   });
   return d;
  };

  const dCom = montarPath('com');
  const dSem = montarPath('sem');
  if (dCom) out += '<path d="' + dCom + '" fill="none" stroke="' + COR_COM_RPPS + '" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"/>';
  if (dSem) out += '<path d="' + dSem + '" fill="none" stroke="' + COR_SEM_RPPS + '" stroke-width="2.6" stroke-dasharray="6 4" stroke-linejoin="round" stroke-linecap="round"/>';

  // Pontos e rótulos sem sobreposição vertical
  serie.forEach((d, j) => {
   const cx = xPos(j);
   const yCom = Number.isFinite(d.com) ? yPos(d.com) : null;
   const ySem = Number.isFinite(d.sem) ? yPos(d.sem) : null;

   let lblYCom = yCom !== null ? yCom - 9 : null;
   let lblYSem = ySem !== null ? ySem + 15 : null;
   if (yCom !== null && ySem !== null){
    if (yCom > ySem){
     lblYCom = yCom + 15;
     lblYSem = ySem - 9;
    }
    if (Math.abs(lblYCom - lblYSem) < 13){
     if (lblYCom < lblYSem){
      lblYCom = Math.max(padT + 10, lblYCom - 5);
      lblYSem = Math.min(padT + plotH - 4, lblYSem + 5);
     } else {
      lblYSem = Math.max(padT + 10, lblYSem - 5);
      lblYCom = Math.min(padT + plotH - 4, lblYCom + 5);
     }
    }
   }

   if (yCom !== null){
    out += '<circle cx="' + cx.toFixed(1) + '" cy="' + yCom.toFixed(1) + '" r="4.5" fill="' + COR_COM_RPPS + '" stroke="#FFFFFF" stroke-width="2"/>';
    out += '<text x="' + cx.toFixed(1) + '" y="' + Math.max(12, Math.min(padT + plotH - 2, lblYCom)).toFixed(1) + '" text-anchor="middle" font-size="10" font-weight="700" fill="' + COR_COM_RPPS + '">' + fmtMiCurto(d.com) + '</text>';
   }
   if (ySem !== null){
    out += '<circle cx="' + cx.toFixed(1) + '" cy="' + ySem.toFixed(1) + '" r="4.5" fill="' + COR_SEM_RPPS + '" stroke="#FFFFFF" stroke-width="2"/>';
    out += '<text x="' + cx.toFixed(1) + '" y="' + Math.max(12, Math.min(padT + plotH - 2, lblYSem)).toFixed(1) + '" text-anchor="middle" font-size="10" font-weight="700" fill="' + COR_SEM_RPPS + '">' + fmtMiCurto(d.sem) + '</text>';
   }
  });

  out += '<circle data-sf-pdot-com r="6" fill="' + COR_COM_RPPS + '" stroke="#FFFFFF" stroke-width="2.2" visibility="hidden"/>';
  out += '<circle data-sf-pdot-sem r="6" fill="' + COR_SEM_RPPS + '" stroke="#FFFFFF" stroke-width="2.2" visibility="hidden"/>';
  out += '<rect x="' + padL + '" y="' + padT + '" width="' + plotW + '" height="' + plotH + '" fill="transparent" style="cursor:crosshair"/>';
  out += '</svg><div class="fp-tooltip" role="tooltip" hidden></div>';
  host.innerHTML = out;

  const svg = host.querySelector('svg');
  const tip = host.querySelector('.fp-tooltip');
  const cursor = svg?.querySelector('[data-sf-pcursor]');
  const dotCom = svg?.querySelector('[data-sf-pdot-com]');
  const dotSem = svg?.querySelector('[data-sf-pdot-sem]');
  if (!svg || !tip) return;

  svg.onpointermove = ev => {
   const xSvg = mapClientParaSvgX(svg, ev, W, H);
   if (xSvg < padL - 10 || xSvg > W - padR + 10){
    tip.hidden = true;
    cursor?.setAttribute('visibility', 'hidden');
    dotCom?.setAttribute('visibility', 'hidden');
    dotSem?.setAttribute('visibility', 'hidden');
    return;
   }
   let bestJ = 0, bestDist = Infinity;
   serie.forEach((_, j) => {
    const dd = Math.abs(xPos(j) - xSvg);
    if (dd < bestDist){ bestDist = dd; bestJ = j; }
   });
   const d = serie[bestJ];
   if (!d.tem){ tip.hidden = true; return; }
   const cx = xPos(bestJ);
   cursor?.setAttribute('x1', cx.toFixed(1));
   cursor?.setAttribute('x2', cx.toFixed(1));
   cursor?.setAttribute('visibility', 'visible');

   if (Number.isFinite(d.com)){
    dotCom?.setAttribute('cx', cx.toFixed(1));
    dotCom?.setAttribute('cy', yPos(d.com).toFixed(1));
    dotCom?.setAttribute('visibility', 'visible');
   } else dotCom?.setAttribute('visibility', 'hidden');

   if (Number.isFinite(d.sem)){
    dotSem?.setAttribute('cx', cx.toFixed(1));
    dotSem?.setAttribute('cy', yPos(d.sem).toFixed(1));
    dotSem?.setAttribute('visibility', 'visible');
   } else dotSem?.setAttribute('visibility', 'hidden');

   const diff = (Number.isFinite(d.com) && Number.isFinite(d.sem)) ? (d.com - d.sem) : null;
   tip.innerHTML =
    '<strong>' + d.ano + ' · Resultado Primário (' + escapeHTML(unid) + ')</strong>' +
    '<div><span><i style="background:' + COR_COM_RPPS + '"></i>Com RPPS</span><b>' + fmtReaisMi(d.com) + '</b></div>' +
    '<div><span><i style="background:' + COR_SEM_RPPS + '"></i>Sem RPPS</span><b>' + fmtReaisMi(d.sem) + '</b></div>' +
    (diff !== null ? '<div class="fp-rl-tip-sep"><span>Efeito RPPS (Com − Sem)</span><b>' + (diff > 0 ? '+' : '') + fmtReaisMi(diff) + '</b></div>' : '');
   posicionarTooltip(host, tip, ev);
  };
  svg.onpointerleave = () => {
   tip.hidden = true;
   cursor?.setAttribute('visibility', 'hidden');
   dotCom?.setAttribute('visibility', 'hidden');
   dotSem?.setAttribute('visibility', 'hidden');
  };

  if (anPrim){
   const comList = serie.filter(d => Number.isFinite(d.com));
   const ult = comList.at(-1) || serie.filter(d => d.tem).at(-1);
   if (ult){
    const nPos = comList.filter(d => d.com >= 0).length;
    const nNeg = comList.length - nPos;
    const acum = comList.reduce((s, d) => s + d.com, 0);
    const valUlt = Number.isFinite(ult.com) ? ult.com : ult.sem;
    const clsUlt = valUlt >= 0 ? 'fp-an-gain' : 'fp-an-warn';
    const tipoUlt = valUlt >= 0 ? 'superávit' : 'déficit';
    const freqTxt = comList.length >= 2
     ? (' Na série analisada (' + comList[0].ano + '–' + comList.at(-1).ano + '), foram ' + nPos + ' exercício(s) superavitário(s) e ' + nNeg + ' deficitário(s), somando ' + fmtReaisMi(acum) + '.')
     : '';
    let rppsTxt = '';
    if (Number.isFinite(ult.com) && Number.isFinite(ult.sem)){
     const ef = ult.com - ult.sem;
     if (Math.abs(ef) >= 0.05){
      rppsTxt = 'Excluindo o RPPS, o resultado de ' + ult.ano + ' foi de ' + fmtReaisMi(ult.sem) + ' (efeito previdenciário de ' + (ef > 0 ? '+' : '') + fmtReaisMi(ef) + '). ';
     } else {
      rppsTxt = 'Os saldos com e sem RPPS coincidem em ' + ult.ano + ', sem distorção previdenciária relevante no indicador. ';
     }
    }
    const leitura = acum >= 0
     ? 'Superávits primários recorrentes reforçam a capacidade de autofinanciamento e o controle do endividamento líquido.'
     : 'Déficits primários recorrentes consomem reservas de caixa ou ampliam a dependência de operações de crédito.';
    anPrim.innerHTML =
     '<p>Em ' + ult.ano + ', o município registrou ' + tipoUlt + ' primário de <span class="' + clsUlt + '">' + fmtReaisMi(valUlt) + '</span>.' + freqTxt + '</p>' +
     '<p>' + rppsTxt + leitura + '</p>';
   }
  }
 }

 // ---------------------------------------------------------------------------
 // GRÁFICO 3: Despesas com Pessoal (2019–2025 + Projeção 2026 RREO/MSC)
 // Barra (R$ mi) + Linha (% RCL Ajustada) com calibração Executivo/RPPS
 // ---------------------------------------------------------------------------
 function renderGraficoPessoal(porAno, proj2026 = null){
  const host = el('fpSfGrafPessoal');
  if (!host) return;
  const ehExec = poderAtivo === 'exec';
  const nomePoder = ehExec ? 'Executivo' : 'Legislativo';
  const corBarra = ehExec ? COR_DTP_EXEC : COR_DTP_LEG;
  const limMaxPct = ehExec ? 54.0 : 6.0;
  const limPrudPct = ehExec ? 51.3 : 5.7;
  const limAlertaPct = ehExec ? 48.6 : 5.4;
  const unid = modoValor === 'real' ? 'R$ mi · dez/2026' : 'R$ mi · nominal';

  if (el('fpSfDtpCorBarra')){
   el('fpSfDtpCorBarra').style.background = corBarra;
  }

  const serie = ANOS_PESSOAL.map(ano => {
   const r = porAno.get(ano);
   if (!r) return { ano, dtp: null, pctVal: null, rcl: null, limMax: null, limPrud: null, limAlerta: null, tem: false, projetado: false, projMeta: null };
   const dtpRaw = ehExec ? numOuNulo(r.dtp_exec) : numOuNulo(r.dtp_leg);
   const limMaxRaw = ehExec ? numOuNulo(r.lim_max_exec) : numOuNulo(r.lim_max_leg);
   const limPrudRaw = ehExec ? numOuNulo(r.lim_prud_exec) : numOuNulo(r.lim_prud_leg);
   const limAlertaRaw = ehExec ? numOuNulo(r.lim_alerta_exec) : numOuNulo(r.lim_alerta_leg);
   const rclRaw = numOuNulo(r.rcl);

   // Recupera o percentual oficial sobre a RCL Ajustada a partir do Limite Máximo (54% Exec / 6% Leg), com fallback para RCL
   let pctVal = null;
   if (dtpRaw !== null && limMaxRaw > 0){
    pctVal = (dtpRaw / limMaxRaw) * limMaxPct;
   } else if (dtpRaw !== null && rclRaw > 0){
    pctVal = (dtpRaw / rclRaw) * 100;
   }

   return {
    ano,
    dtp: paraMi(dtpRaw, ano),
    pctVal,
    rcl: paraMi(rclRaw, ano),
    limMax: paraMi(limMaxRaw, ano),
    limPrud: paraMi(limPrudRaw, ano),
    limAlerta: paraMi(limAlertaRaw, ano),
    tem: dtpRaw !== null || pctVal !== null,
    projetado: false,
    projMeta: null
   };
  });

  // Incorpora o exercício projetado de 2026 (RREO + MSC no Supabase) para o Poder Executivo
  if (ehExec && proj2026 && numOuNulo(proj2026.pessoal_31_proj_2026) !== null){
   const r25 = porAno.get(2025);
   const dtpExec2025Raw = r25 ? numOuNulo(r25.dtp_exec) : null;
   const comRpps25 = r25 ? numOuNulo(r25.res_primario_com_rpps) : null;
   const semRpps25 = r25 ? numOuNulo(r25.res_primario_sem_rpps) : null;
   const possuiRpps = (comRpps25 !== null && semRpps25 !== null)
    ? (Math.abs(comRpps25 - semRpps25) > 1000 ? true : null)
    : null;
   const cal2026 = calibrarDtpExecutivo2026(proj2026, dtpExec2025Raw, { possuiRpps });
   if (cal2026 && Number.isFinite(cal2026.dtp)){
    const dtp26Mi = paraMi(cal2026.dtp, 2026);
    const rcl26Mi = cal2026.rcl_ajustada !== null ? paraMi(cal2026.rcl_ajustada, 2026) : null;
    serie.push({
     ano: 2026,
     dtp: dtp26Mi,
     pctVal: cal2026.pct_rcl,
     rcl: rcl26Mi,
     limMax: rcl26Mi !== null ? rcl26Mi * 0.54 : null,
     limPrud: rcl26Mi !== null ? rcl26Mi * 0.513 : null,
     limAlerta: rcl26Mi !== null ? rcl26Mi * 0.486 : null,
     tem: true,
     projetado: true,
     projMeta: cal2026
    });
   }
  }

  const temProj2026 = serie.some(d => d.projetado);
  if (el('fpSfDtpSub')){
   el('fpSfDtpSub').textContent = 'Barras em ' + unid + ' e linha em % da RCL Ajustada';
  }

  const anDtp = el('fpAnalisePessoal');
  const dtpVals = serie.map(d => d.dtp).filter(Number.isFinite);
  const pctVals = serie.map(d => d.pctVal).filter(Number.isFinite);
  if (!dtpVals.length && !pctVals.length){
   host.innerHTML = '<p class="fp-sf-empty">Sem registros de Despesas com Pessoal (' + nomePoder + ' · Anexo 01) entre 2019 e 2025 para este município.</p>';
   if (anDtp) anDtp.innerHTML = '<p>Sem registros de Despesas com Pessoal (' + nomePoder + ' · RGF Anexo 01) entre 2019 e 2025 para este município.</p>';
   return;
  }

  const escVal = escalaNice(0, Math.max(0.01, ...dtpVals) * 1.12, 4);

  const minPctDados = pctVals.length ? Math.min(...pctVals) : 0;
  const maxPctDados = pctVals.length ? Math.max(...pctVals) : limMaxPct;
  const minPctRaw = ehExec ? Math.max(0, Math.min(minPctDados - 5, 30)) : 0;
  const maxPctRaw = Math.max(limMaxPct + (ehExec ? 3 : 0.6), maxPctDados + (ehExec ? 3 : 0.5));
  const escPct = escalaNice(minPctRaw, maxPctRaw, 4);

  const W = 540, H = 294, padL = 56, padR = 104, padT = 26, padB = 32;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const yVal = v => padT + plotH - ((v - escVal.minY) / (escVal.maxY - escVal.minY)) * plotH;
  const yPct = p => padT + plotH - ((p - escPct.minY) / (escPct.maxY - escPct.minY)) * plotH;
  const stepX = plotW / serie.length;
  const barW = Math.min(34, Math.max(18, stepX * 0.56));
  const ultimoAnoGraf = serie.at(-1)?.ano || 2025;

  let out = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Despesas com Pessoal do ' + nomePoder + ' de 2019 a ' + ultimoAnoGraf + ' em R$ milhões e percentual da RCL">';
  out += '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="transparent"/>';

  // Destaque suave da coluna projetada de 2026 (RREO + MSC)
  if (temProj2026){
   const idxProj = serie.findIndex(d => d.projetado);
   if (idxProj >= 0){
    const xDiv = padL + stepX * idxProj;
    out += '<rect x="' + xDiv.toFixed(1) + '" y="' + padT + '" width="' + (W - padR - xDiv).toFixed(1) + '" height="' + plotH + '" fill="#F9F4EB"/>';
    out += '<line x1="' + xDiv.toFixed(1) + '" x2="' + xDiv.toFixed(1) + '" y1="' + padT + '" y2="' + (padT + plotH) + '" stroke="#E3D5BE" stroke-dasharray="4 3"/>';
    out += '<text x="' + (xDiv + (W - padR - xDiv) / 2).toFixed(1) + '" y="' + (padT - 5) + '" text-anchor="middle" font-size="8.6" font-weight="700" fill="#00603F">Proj.</text>';
   }
  }

  // Títulos discretos dos dois eixos Y
  out += '<text x="' + padL + '" y="14" font-size="9.5" font-weight="700" fill="' + corBarra + '">' + escapeHTML(unid) + '</text>';
  out += '<text x="' + (W - padR) + '" y="14" text-anchor="end" font-size="9.5" font-weight="700" fill="' + COR_PCT_LINHA + '">% RCL Ajustada</text>';

  // Grade esquerda (R$ mi)
  for (let v = escVal.minY; v <= escVal.maxY + escVal.passo * 0.001; v += escVal.passo){
   const yy = yVal(v);
   const isZero = Math.abs(v) < 1e-6;
   out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="#E3D5BE" stroke-width="' + (isZero ? '1.2' : '1') + '"/>';
   out += '<text x="' + (padL - 8) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end" font-size="11.5" fill="#5E4B3C">' + (isZero ? '0' : fmtMiCurto(v)) + '</text>';
  }

  // Eixo direito (% RCL)
  const decPctEixo = ehExec ? 0 : 1;
  for (let p = escPct.minY; p <= escPct.maxY + escPct.passo * 0.001; p += escPct.passo){
   const yy = yPct(p);
   out += '<text x="' + (W - padR + 6) + '" y="' + (yy + 3.5).toFixed(1) + '" text-anchor="start" font-size="11" fill="#5E4B3C">' + nf(p, decPctEixo) + '%</text>';
  }

  // Linhas horizontais dos limites da LRF (com separação clara dos ticks do eixo direito)
  const limites = [
   { v: limMaxPct,    nome: 'Máx. ' + nf(limMaxPct, ehExec ? 0 : 1) + '%',   cor: '#D94624' },
   { v: limPrudPct,   nome: 'Prud. ' + nf(limPrudPct, 1) + '%',              cor: '#D97706' },
   { v: limAlertaPct, nome: 'Alerta ' + nf(limAlertaPct, 1) + '%',           cor: '#5E4B3C' }
  ];
  const minGapLim = 13;
  const limYs = limites.map(l => yPct(l.v));
  const lblYs = limYs.slice();
  for (let i = 1; i < lblYs.length; i++){
   if (lblYs[i] - lblYs[i - 1] < minGapLim) lblYs[i] = lblYs[i - 1] + minGapLim;
  }
  limites.forEach((l, i) => {
   if (l.v < escPct.minY || l.v > escPct.maxY) return;
   const yy = limYs[i];
   out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="' + l.cor + '" stroke-opacity="0.56" stroke-width="1.15" stroke-dasharray="5 4"/>';
   out += '<line x1="' + (W - padR + 34) + '" y1="' + yy.toFixed(1) + '" x2="' + (W - padR + 40) + '" y2="' + lblYs[i].toFixed(1) + '" stroke="' + l.cor + '" stroke-opacity="0.52" stroke-width="1"/>';
   out += '<text x="' + (W - padR + 43) + '" y="' + (lblYs[i] + 3).toFixed(1) + '" text-anchor="start" font-size="9" font-weight="700" fill="' + l.cor + '">' + l.nome + '</text>';
  });

  out += '<rect data-sf-dband x="0" y="' + padT + '" width="' + Math.max(20, stepX - 6).toFixed(1) + '" height="' + plotH + '" rx="6" fill="#E2F5EE" fill-opacity="0.62" visibility="hidden"/>';

  // Barras de DTP (R$ mi)
  serie.forEach((d, j) => {
   const cx = padL + stepX * (j + 0.5);
   const xBar = cx - barW / 2;
   const corAno = d.projetado ? '#00603F' : '#5E4B3C';
   const rotuloAno = d.projetado ? (d.ano + '*') : String(d.ano);
   out += '<text x="' + cx.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="11.2" font-weight="' + (d.projetado || j === serie.length - 1 ? '700' : '600') + '" fill="' + corAno + '">' + rotuloAno + '</text>';
   if (!Number.isFinite(d.dtp)) return;
   const yt = yVal(Math.max(0, d.dtp));
   const yb = yVal(0);
   const pathBar = pathBarraArredondada(xBar, yt, yb, barW, 4, true);
   if (d.projetado){
    out += '<path data-sf-dcol="' + j + '" d="' + pathBar + '" fill="' + corBarra + '" fill-opacity="0.34" stroke="' + corBarra + '" stroke-width="1.4" stroke-dasharray="4 2.5"/>';
   } else {
    out += '<path data-sf-dcol="' + j + '" d="' + pathBar + '" fill="' + corBarra + '" fill-opacity="0.78"/>';
   }
   const barH = yb - yt;
   if (barH >= 18){
    if (d.projetado){
     out += '<text x="' + cx.toFixed(1) + '" y="' + (yb - 5).toFixed(1) + '" text-anchor="middle" font-size="8.6" font-weight="750" fill="#0C1530" style="paint-order:stroke;stroke:#FFFFFF;stroke-width:2.4px;stroke-linejoin:round">' + fmtMiCurto(d.dtp) + '</text>';
    } else {
     out += '<text x="' + cx.toFixed(1) + '" y="' + (yb - 5).toFixed(1) + '" text-anchor="middle" font-size="8.8" font-weight="700" fill="#FFFFFF">' + fmtMiCurto(d.dtp) + '</text>';
    }
   }
  });

  // Linha de % sobre a RCL Ajustada (sólida no realizado 2019–2025 e tracejada no trecho projetado 2025→2026)
  let dLinhaReal = '', ligadoReal = false;
  let lastRealIdx = -1;
  serie.forEach((d, j) => {
   if (d.projetado) return;
   if (!Number.isFinite(d.pctVal)){ ligadoReal = false; return; }
   const cx = padL + stepX * (j + 0.5);
   dLinhaReal += (ligadoReal ? 'L' : 'M') + cx.toFixed(1) + ' ' + yPct(d.pctVal).toFixed(1) + ' ';
   ligadoReal = true;
   lastRealIdx = j;
  });
  if (dLinhaReal){
   out += '<path d="' + dLinhaReal + '" fill="none" stroke="#FFFFFF" stroke-width="5.2" stroke-opacity="0.88" stroke-linejoin="round" stroke-linecap="round"/>';
   out += '<path d="' + dLinhaReal + '" fill="none" stroke="' + COR_PCT_LINHA + '" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round"/>';
  }
  if (temProj2026){
   const idxProj = serie.findIndex(d => d.projetado);
   if (idxProj >= 0 && Number.isFinite(serie[idxProj].pctVal) && lastRealIdx >= 0 && Number.isFinite(serie[lastRealIdx].pctVal)){
    const x1 = padL + stepX * (lastRealIdx + 0.5);
    const y1 = yPct(serie[lastRealIdx].pctVal);
    const x2 = padL + stepX * (idxProj + 0.5);
    const y2 = yPct(serie[idxProj].pctVal);
    const dLinhaProj = 'M' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' L' + x2.toFixed(1) + ' ' + y2.toFixed(1);
    out += '<path d="' + dLinhaProj + '" fill="none" stroke="#FFFFFF" stroke-width="5.0" stroke-opacity="0.85" stroke-linecap="round"/>';
    out += '<path d="' + dLinhaProj + '" fill="none" stroke="' + COR_PCT_LINHA + '" stroke-width="2.6" stroke-dasharray="5 4" stroke-linecap="round"/>';
   }
  }

  // Pontos e rótulos percentuais (com destaque visual automático acima do Limite de Alerta / Prudencial)
  serie.forEach((d, j) => {
   if (!Number.isFinite(d.pctVal)) return;
   const cx = padL + stepX * (j + 0.5);
   const cy = yPct(d.pctVal);
   const ehPrud = d.pctVal >= limPrudPct;
   const ehAlerta = !ehPrud && d.pctVal >= limAlertaPct;
   const corPt = ehPrud ? '#D94624' : (ehAlerta ? '#D97706' : (d.projetado ? '#00603F' : COR_PCT_LINHA));
   const fillPt = (ehPrud || ehAlerta || d.projetado) ? corPt : '#FFFFFF';
   const strokePt = (ehPrud || ehAlerta || d.projetado) ? '#FFFFFF' : corPt;
   const rPt = (ehPrud || ehAlerta || d.projetado) ? '4.8' : '4.2';
   out += '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + rPt + '" fill="' + fillPt + '" stroke="' + strokePt + '" stroke-width="2.2"/>';
   const yTxt = Math.max(padT + 10, cy - 10);
   out += '<text x="' + cx.toFixed(1) + '" y="' + yTxt.toFixed(1) + '" text-anchor="middle" font-size="9.6" font-weight="750" fill="' + corPt + '" style="paint-order:stroke;stroke:#FFFFFF;stroke-width:2.8px;stroke-linejoin:round">' + nf(d.pctVal, ehExec ? 1 : 2) + '%</text>';
  });

  out += '<circle data-sf-ddot r="6" fill="' + COR_PCT_LINHA + '" stroke="#FFFFFF" stroke-width="2.2" visibility="hidden"/>';
  out += '<rect x="' + padL + '" y="' + padT + '" width="' + plotW + '" height="' + plotH + '" fill="transparent" style="cursor:crosshair"/>';
  out += '</svg><div class="fp-tooltip" role="tooltip" hidden></div>';
  host.innerHTML = out;

  const svg = host.querySelector('svg');
  const tip = host.querySelector('.fp-tooltip');
  const band = svg?.querySelector('[data-sf-dband]');
  const dot = svg?.querySelector('[data-sf-ddot]');
  if (!svg || !tip) return;

  svg.onpointermove = ev => {
   const j = Math.floor((mapClientParaSvgX(svg, ev, W, H) - padL) / stepX);
   if (j < 0 || j >= serie.length || !serie[j].tem){
    tip.hidden = true;
    band?.setAttribute('visibility', 'hidden');
    dot?.setAttribute('visibility', 'hidden');
    svg.querySelectorAll('[data-sf-dcol]').forEach(p => p.classList.remove('fp-rl-bar-hover'));
    return;
   }
   const d = serie[j];
   const cx = padL + stepX * (j + 0.5);
   if (band){
    band.setAttribute('x', (padL + stepX * j + 3).toFixed(1));
    band.setAttribute('visibility', 'visible');
   }
   svg.querySelectorAll('[data-sf-dcol]').forEach(p => p.classList.toggle('fp-rl-bar-hover', Number(p.dataset.sfDcol) === j));

   if (dot && Number.isFinite(d.pctVal)){
    dot.setAttribute('cx', cx.toFixed(1));
    dot.setAttribute('cy', yPct(d.pctVal).toFixed(1));
    dot.setAttribute('visibility', 'visible');
   } else dot?.setAttribute('visibility', 'hidden');

   const folgaPp = Number.isFinite(d.pctVal) ? (limMaxPct - d.pctVal) : null;
   const folgaTxt = folgaPp === null ? '—'
    : (folgaPp >= 0 ? nf(folgaPp, 2) + ' p.p. abaixo do máximo' : nf(Math.abs(folgaPp), 2) + ' p.p. acima do máximo');
   const corFolga = folgaPp === null ? '#E3D5BE' : (folgaPp >= 0 ? '#E2F5EE' : '#FCECE8');

   let projExtraHtml = '';
   if (d.projetado && d.projMeta){
    const pm = d.projMeta;
    const brutoMi = paraMi(pm.pessoal_31_ente_bruto_2026, 2026);
    projExtraHtml =
     '<div class="fp-rl-tip-sep" style="color:#E2F5EE;font-size:.73rem"><span>Fonte 2026</span><b>' + escapeHTML(pm.fonte || 'RREO + MSC') + '</b></div>' +
     (pm.calibrado_rpps
      ? ('<div style="color:#E3D5BE;font-size:.72rem"><span>Calibração Exec./3.1 (2025)</span><b>' + nf(pm.fator_calibracao_2025 * 100, 1) + '%</b></div>' +
         '<div style="color:#E3D5BE;font-size:.72rem"><span>GND 3.1 Ente (bruto proj.)</span><b>' + fmtReaisMi(brutoMi) + '</b></div>')
      : '');
   }

   tip.innerHTML =
    '<strong>' + d.ano + (d.projetado ? ' (Projeção)' : '') + ' · Pessoal ' + nomePoder + ' (' + escapeHTML(unid) + ')</strong>' +
    '<div><span><i style="background:' + corBarra + '"></i>DTP (' + nomePoder + (d.projetado ? ' · proj.' : '') + ')</span><b>' + fmtReaisMi(d.dtp) + '</b></div>' +
    '<div><span><i style="background:#FFFFFF;border:2px solid #E2F5EE"></i>% sobre RCL Ajustada</span><b>' + (Number.isFinite(d.pctVal) ? nf(d.pctVal, 2) + '%' : '—') + '</b></div>' +
    '<div class="fp-rl-tip-sep"><span>RCL Ajustada' + (d.projetado ? ' (Proj. 2026)' : ' do Município') + '</span><b>' + fmtReaisMi(d.rcl) + '</b></div>' +
    '<div style="color:#E3D5BE;font-size:.75rem"><span>Limite Máximo (' + nf(limMaxPct, ehExec ? 0 : 1) + '%)</span><b>' + fmtReaisMi(d.limMax) + '</b></div>' +
    '<div style="color:#E3D5BE;font-size:.75rem"><span>Limite Prudencial (' + nf(limPrudPct, 1) + '%)</span><b>' + fmtReaisMi(d.limPrud) + '</b></div>' +
    '<div style="color:#E3D5BE;font-size:.75rem"><span>Limite de Alerta (' + nf(limAlertaPct, 1) + '%)</span><b>' + fmtReaisMi(d.limAlerta) + '</b></div>' +
    '<div class="fp-rl-tip-sep" style="color:' + corFolga + '"><span>Margem LRF</span><b>' + folgaTxt + '</b></div>' +
    projExtraHtml;
   posicionarTooltip(host, tip, ev);
  };
  svg.onpointerleave = () => {
   tip.hidden = true;
   band?.setAttribute('visibility', 'hidden');
   dot?.setAttribute('visibility', 'hidden');
   svg.querySelectorAll('[data-sf-dcol]').forEach(p => p.classList.remove('fp-rl-bar-hover'));
  };

  if (anDtp){
   const validos = serie.filter(d => d.tem);
   const prim = validos[0];
   const ult = validos.at(-1);
   if (ult){
    const varDtp = (prim && prim.ano !== ult.ano && Number.isFinite(prim.dtp) && prim.dtp > 0 && Number.isFinite(ult.dtp))
     ? (ult.dtp / prim.dtp - 1) : null;
    const varTxt = varDtp == null ? ''
     : (', variando ' + (varDtp >= 0 ? '+' : '−') + pct(Math.abs(varDtp), 1) + ' (' + (modoValor === 'real' ? 'real' : 'nominal') + ') desde ' + prim.ano);
    let faixaHtml = '', leitura = '';
    if (Number.isFinite(ult.pctVal)){
     const folgaMax = limMaxPct - ult.pctVal;
     const decP = ehExec ? 1 : 2;
     const pctStr = nf(ult.pctVal, decP) + '%';
     if (ult.pctVal >= limMaxPct){
      faixaHtml = '<span class="fp-an-warn">' + pctStr + ' da RCL Ajustada</span> (acima do limite máximo de ' + nf(limMaxPct, ehExec ? 0 : 1) + '%)';
      leitura = 'O desenquadramento exige medidas imediatas de recondução previstas na LRF (arts. 22 e 23), com impacto direto sobre contratações e reajustes.';
     } else if (ult.pctVal >= limPrudPct){
      faixaHtml = '<span class="fp-an-warn">' + pctStr + ' da RCL Ajustada</span> (na faixa prudencial, a ' + nf(folgaMax, 2) + ' p.p. do máximo)';
      leitura = 'Acima do limite prudencial (' + nf(limPrudPct, 1) + '%), incidem as vedações do art. 22 da LRF, reduzindo drasticamente a margem para novas despesas com pessoal.';
     } else if (ult.pctVal >= limAlertaPct){
      faixaHtml = '<span class="fp-an-warn">' + pctStr + ' da RCL Ajustada</span> (na faixa de alerta, a ' + nf(folgaMax, 2) + ' p.p. do máximo)';
      leitura = 'O comprometimento já aciona o alerta dos Tribunais de Contas (' + nf(limAlertaPct, 1) + '%) e pede controle do ritmo da folha diante da transição tributária.';
     } else {
      faixaHtml = '<span class="fp-an-gain">' + pctStr + ' da RCL Ajustada</span> (' + nf(limAlertaPct - ult.pctVal, 2) + ' p.p. abaixo do alerta e ' + nf(folgaMax, 2) + ' p.p. do máximo)';
      leitura = 'O índice mantém folga confortável frente aos limites da LRF, preservando capacidade de absorver oscilações da RCL.';
     }
    }
    const abertura = ult.projetado
     ? ('Na projeção de 2026 (' + escapeHTML(ult.projMeta?.fonte || 'RREO + MSC') + '), a DTP do ' + nomePoder + ' alcança ')
     : ('No exercício de ' + ult.ano + ', a DTP do ' + nomePoder + ' atingiu ');
    const notaCalib = (ult.projetado && ult.projMeta?.calibrado_rpps)
     ? (' Valor calibrado pela razão DTP Executivo / Pessoal 3.1 de 2025 (' + nf(ult.projMeta.fator_calibracao_2025 * 100, 1) + '%) para descontar o efeito do RPPS e deduções da LRF.')
     : '';
    anDtp.innerHTML =
     '<p>' + abertura + '<span class="fp-an-hi">' + fmtReaisMi(ult.dtp) + '</span>' + varTxt + (faixaHtml ? ', equivalendo a ' + faixaHtml : '') + '.</p>' +
     ((leitura || notaCalib) ? '<p>' + leitura + notaCalib + '</p>' : '');
   }
  }
 }

 // ---------------------------------------------------------------------------
 // GRÁFICO 4 (STN/CAPAG): Índice de Poupança Corrente (2019–2025 · 50% / 30% / 20%)
 // ---------------------------------------------------------------------------
 function renderGraficoPoupanca(porAnoRatio){
  const host = el('fpSfGrafPoupanca');
  const anEl = el('fpAnalisePoupanca');
  if (!host) return;

  if (el('fpSfPoupSub')){
   el('fpSfPoupSub').textContent = 'DC Empenhada / RC Ajustada por exercício · Faixas CAPAG (2019–2025)';
  }

  const textoConceitoHtml =
   '<p>O <strong>Índice de Poupança Corrente</strong> mede a parcela da <strong>Receita Corrente Ajustada (RCA)</strong> consumida pelas <strong>Despesas Correntes Empenhadas</strong> (<code>DC Empenhada ÷ RCA</code>, somando exceto intra e intraorçamentárias, e abatendo deduções do FUNDEB e demais deduções da receita corrente). <strong>Quanto menor o índice, maior a capacidade de poupança</strong> para financiar investimentos e manter reserva de caixa.</p>' +
   '<p>Na metodologia da <strong>CAPAG (STN · Portaria MF nº 1.583/2023 e Portaria STN nº 217/2024)</strong>, o indicador é a <strong>média ponderada dos últimos três exercícios</strong> com pesos de <strong>50%</strong> (ano atual), <strong>30%</strong> (ano anterior) e <strong>20%</strong> (dois anos antes), classificando o município em <span class="fp-an-gain">Nota A (&lt; 85%)</span>, <span class="fp-an-hi">Nota B (85% a 95%)</span> e <span class="fp-an-warn">Nota C (&gt; 95%)</span>.</p>';

  const ANOS_POUP = [2019, 2020, 2021, 2022, 2023, 2024, 2025];
  const mapa = porAnoRatio instanceof Map ? porAnoRatio : new Map();

  const serie = ANOS_POUP.map(ano => {
   const r0 = mapa.get(ano) || null;
   const r1 = mapa.get(ano - 1) || null;
   const r2 = mapa.get(ano - 2) || null;
   let stnPct = null, parcial = false;
   const partes = [];
   if (r0 && Number.isFinite(r0.ratioPct) && r1 && Number.isFinite(r1.ratioPct) && r2 && Number.isFinite(r2.ratioPct)){
    stnPct = 0.50 * r0.ratioPct + 0.30 * r1.ratioPct + 0.20 * r2.ratioPct;
    parcial = false;
    partes.push(
     { ano, pesoEf: 50, val: r0.ratioPct },
     { ano: ano - 1, pesoEf: 30, val: r1.ratioPct },
     { ano: ano - 2, pesoEf: 20, val: r2.ratioPct }
    );
   }
   const anualPct = r0 && Number.isFinite(r0.ratioPct) ? r0.ratioPct : null;
   const nota = anualPct == null ? null : (anualPct < 85 ? 'A' : (anualPct <= 95 ? 'B' : 'C'));
   const notaStn = stnPct == null ? null : (stnPct < 85 ? 'A' : (stnPct <= 95 ? 'B' : 'C'));
   return {
    ano,
    stnPct,
    anualPct,
    dc: r0?.dc ?? null,
    rc: r0?.rc ?? null,
    rcBruta: r0?.rcBruta ?? null,
    rcDedTotal: r0?.rcDedTotal ?? null,
    estagio: r0?.estagio ?? 'Empenhada',
    fonte: r0?.fonte ?? null,
    nota,
    notaStn,
    parcial,
    partes,
    tem: anualPct !== null
   };
  });

  const validos = serie.filter(d => d.tem);
  if (!validos.length){
   host.innerHTML = '<p class="fp-sf-empty">Sem dados suficientes de Despesa Corrente e Receita Corrente (2017–2025) para calcular o Índice de Poupança Corrente (STN).</p>';
   if (anEl){
    anEl.innerHTML = '' + textoConceitoHtml;
   }
   return;
  }

  const todosPct = serie.map(d => d.anualPct).filter(Number.isFinite);
  const minRaw = Math.max(0, Math.min(...todosPct, 75) - 5);
  const maxRaw = Math.max(...todosPct, 98) + 4;
  const { minY, maxY, passo } = escalaNice(minRaw, maxRaw, 4);

  const W = 540, H = 264, padL = 52, padR = 86, padT = 24, padB = 32;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const xPos = j => padL + (serie.length > 1 ? (j / (serie.length - 1)) * (plotW - 36) + 18 : plotW / 2);
  const yPos = p => padT + plotH - ((p - minY) / (maxY - minY)) * plotH;

  let out = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Índice de Poupança Corrente segundo metodologia STN de média ponderada 50%, 30% e 20% (2019 a 2025)">';
  out += '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="transparent"/>';

  // Grade Y
  for (let v = minY; v <= maxY + passo * 0.001; v += passo){
   const yy = yPos(v);
   out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="#E3D5BE" stroke-width="1"/>';
   out += '<text x="' + (padL - 8) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end" font-size="11.5" fill="#5E4B3C">' + nf(v, 0) + '%</text>';
  }

  // Linhas de referência CAPAG (85% Nota A / 95% Nota B-C)
  const faixasCapag = [
   { v: 95, nome: 'Nota C (>95%)', cor: '#D94624' },
   { v: 85, nome: 'Nota A (<85%)', cor: '#008A5B' }
  ];
  for (const fx of faixasCapag){
   if (fx.v < minY || fx.v > maxY) continue;
   const yy = yPos(fx.v);
   out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="' + fx.cor + '" stroke-opacity="0.58" stroke-width="1.2" stroke-dasharray="5 4"/>';
   out += '<text x="' + (W - padR + 6) + '" y="' + (yy + 3.5).toFixed(1) + '" text-anchor="start" font-size="9.5" font-weight="700" fill="' + fx.cor + '">' + fx.nome + '</text>';
  }

  // Eixo X
  serie.forEach((d, j) => {
   out += '<text x="' + xPos(j).toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="11.5" font-weight="' + (j === serie.length - 1 ? '700' : '600') + '" fill="#5E4B3C">' + d.ano + '</text>';
  });

  out += '<line data-sf-poup-cursor y1="' + padT + '" y2="' + (padT + plotH) + '" stroke="#5E4B3C" stroke-width="1.2" stroke-dasharray="3 3" visibility="hidden"/>';

  const montarPath = campo => {
   let d = '', ligado = false;
   serie.forEach((item, j) => {
    const val = item[campo];
    if (!Number.isFinite(val)){ ligado = false; return; }
    d += (ligado ? 'L' : 'M') + xPos(j).toFixed(1) + ' ' + yPos(val).toFixed(1) + ' ';
    ligado = true;
   });
   return d;
  };

  // Linha tracejada: DC Empenhada / RC Ajustada no ano (base CAPAG)
  const dAnual = montarPath('anualPct');
  if (dAnual){
   out += '<path d="' + dAnual + '" fill="none" stroke="#FFFFFF" stroke-width="4.8" stroke-opacity="0.85" stroke-linejoin="round" stroke-linecap="round"/>';
   out += '<path d="' + dAnual + '" fill="none" stroke="#D97706" stroke-width="2.6" stroke-dasharray="6 4" stroke-linejoin="round" stroke-linecap="round"/>';
  }

  // Pontos e rótulos do índice anual (coloridos conforme a faixa CAPAG)
  serie.forEach((d, j) => {
   if (!Number.isFinite(d.anualPct)) return;
   const cx = xPos(j);
   const cy = yPos(d.anualPct);
   const corPt = d.nota === 'A' ? '#008A5B' : (d.nota === 'B' ? '#D97706' : '#D94624');
   out += '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="4.8" fill="' + corPt + '" stroke="#FFFFFF" stroke-width="2.1"/>';
   const yLbl = cy < padT + 20 ? cy + 16 : cy - 10;
   out += '<text x="' + cx.toFixed(1) + '" y="' + yLbl.toFixed(1) + '" text-anchor="middle" font-size="9.6" font-weight="750" fill="' + corPt + '" style="paint-order:stroke;stroke:#FFFFFF;stroke-width:2.8px;stroke-linejoin:round">' + nf(d.anualPct, 1) + '%</text>';
  });

  out += '<circle data-sf-poup-dot r="6.2" fill="#0C1530" stroke="#FFFFFF" stroke-width="2.2" visibility="hidden"/>';
  out += '<rect x="' + padL + '" y="' + padT + '" width="' + plotW + '" height="' + plotH + '" fill="transparent" style="cursor:crosshair"/>';
  out += '</svg><div class="fp-tooltip" role="tooltip" hidden></div>';
  host.innerHTML = out;

  const svg = host.querySelector('svg');
  const tip = host.querySelector('.fp-tooltip');
  const cursor = svg?.querySelector('[data-sf-poup-cursor]');
  const dot = svg?.querySelector('[data-sf-poup-dot]');
  if (svg && tip){
   svg.onpointermove = ev => {
    const xSvg = mapClientParaSvgX(svg, ev, W, H);
    if (xSvg < padL - 10 || xSvg > W - padR + 10){
     tip.hidden = true;
     cursor?.setAttribute('visibility', 'hidden');
     dot?.setAttribute('visibility', 'hidden');
     return;
    }
    let bestJ = 0, bestDist = Infinity;
    serie.forEach((_, j) => {
     const dd = Math.abs(xPos(j) - xSvg);
     if (dd < bestDist){ bestDist = dd; bestJ = j; }
    });
    const d = serie[bestJ];
    if (!d.tem){ tip.hidden = true; return; }
    const cx = xPos(bestJ);
    cursor?.setAttribute('x1', cx.toFixed(1));
    cursor?.setAttribute('x2', cx.toFixed(1));
    cursor?.setAttribute('visibility', 'visible');

    const corNota = d.nota === 'A' ? '#E2F5EE' : (d.nota === 'B' ? '#FCECE8' : '#FCECE8');
    if (dot){
     dot.setAttribute('cx', cx.toFixed(1));
     dot.setAttribute('cy', yPos(d.anualPct).toFixed(1));
     dot.setAttribute('fill', d.nota === 'A' ? '#008A5B' : (d.nota === 'B' ? '#D97706' : '#D94624'));
     dot.setAttribute('visibility', 'visible');
    }

    const memHtml = d.partes.map(p => {
     const contrib = (p.pesoEf / 100) * p.val;
     return '<div style="color:#E3D5BE;font-size:.74rem"><span>' + p.ano + ' (' + nf(p.pesoEf, 0) + '% × ' + nf(p.val, 2) + '%)</span><b>' + nf(contrib, 2) + ' p.p.</b></div>';
    }).join('');
    const dcRcHtml = (Number.isFinite(d.dc) && Number.isFinite(d.rc))
     ? ('<div class="fp-rl-tip-sep" style="color:#E3D5BE;font-size:.73rem"><span>DC ' + escapeHTML(d.estagio || 'Emp.') + ' (' + d.ano + ' · nom.)</span><b>R$ ' + nf(d.dc, 1) + ' mi</b></div>' +
        '<div style="color:#E3D5BE;font-size:.73rem"><span>RC Ajustada (' + d.ano + ' · nom.)</span><b>R$ ' + nf(d.rc, 1) + ' mi</b></div>' +
        (Number.isFinite(d.rcDedTotal) && d.rcDedTotal > 0.05
         ? '<div style="color:#FCECE8;font-size:.72rem"><span>Deduções abatidas (FUNDEB+Outras)</span><b>− R$ ' + nf(d.rcDedTotal, 1) + ' mi</b></div>'
         : ''))
     : '';

    tip.innerHTML =
     '<strong>' + d.ano + ' · Poupança Corrente (STN / CAPAG)</strong>' +
     '<div><span><i style="background:#D97706"></i>DC Emp. / RC Ajustada (' + d.ano + ')</span><b style="color:' + corNota + '">' + nf(d.anualPct, 2) + '% · Nota ' + d.nota + '</b></div>' +
     dcRcHtml;
    posicionarTooltip(host, tip, ev);
   };
   svg.onpointerleave = () => {
    tip.hidden = true;
    cursor?.setAttribute('visibility', 'hidden');
    dot?.setAttribute('visibility', 'hidden');
   };
  }

  if (anEl){
   const ult = validos.at(-1);
   const prim = validos[0];
   const clsUlt = ult.nota === 'A' ? 'fp-an-gain' : (ult.nota === 'B' ? 'fp-an-hi' : 'fp-an-warn');
   const deltaPp = (prim && prim.ano !== ult.ano) ? (ult.anualPct - prim.anualPct) : null;
   const deltaTxt = deltaPp != null
    ? (' (' + (deltaPp > 0 ? '+' : '−') + nf(Math.abs(deltaPp), 1) + ' p.p. desde ' + prim.ano + ')')
    : '';
   const resumoMun = '<p>Em ' + ult.ano + ', ' + escapeHTML(municipio.nome) + ' registrou <span class="' + clsUlt + '">' + nf(ult.anualPct, 1) + '% (Nota ' + ult.nota + ')</span> na relação DC Empenhada / RC Ajustada' + deltaTxt + '.</p>';
   anEl.innerHTML =
    '' +
    textoConceitoHtml +
    resumoMun;
  }
 }

 function renderizarTudo(){
  if (el('fpSiconfiSub')){
   const unidExt = modoValor === 'real' ? 'R$ milhões de dezembro de 2026 (IPCA)' : 'R$ milhões nominais';
   el('fpSiconfiSub').textContent = (municipio?.nome || '') + (ufAtiva() ? ' - ' + ufAtiva() : '') + ' · Anexos RGF 01, RGF 05 e RREO 06 · ' + unidExt;
  }
  const porAno = new Map();
  for (const r of dadosAtuais){
   const a = Number(r.ano);
   if (Number.isFinite(a)) porAno.set(a, r);
  }
  renderGraficoCaixa(porAno);
  renderGraficoPrimario(porAno);
  renderGraficoPessoal(porAno, dadosProj2026Atual);
  renderGraficoPoupanca(dadosPoupAtuais);
 }

 function setStatus(texto, isErr = false){
  const s = el('fpSiconfiStatus');
  if (!s) return;
  s.hidden = !texto;
  s.textContent = texto || '';
  s.classList.toggle('is-err', Boolean(isErr));
 }

 async function atualizar(){
  const sec = el('equilibrioFiscal');
  if (!sec || sec.hidden || !municipio?.codigo) return;
  const cod = Number(municipio.codigo);
  const seq = ++reqSeq;

  if (codigoAtual === cod && dadosAtuais.length){
   renderizarTudo();
   return;
  }

  setStatus('Carregando panorama fiscal histórico (SICONFI) de ' + municipio.nome + '…', false);
  try {
   const [rows, poupMap, proj2026] = await Promise.all([
    carregarDadosMunicipio(cod),
    carregarDadosPoupancaMunicipio(cod).catch(() => null),
    buscarProjecao2026Supabase(cod).catch(() => null)
   ]);
   if (seq !== reqSeq) return;
   codigoAtual = cod;
   dadosAtuais = rows;
   dadosPoupAtuais = poupMap;
   dadosProj2026Atual = proj2026;
   setStatus(rows.length ? '' : 'Nenhum registro encontrado em siconfi_fiscal_anual para ' + municipio.nome + '.', false);
   renderizarTudo();
  } catch (err) {
   if (seq !== reqSeq) return;
   console.warn('[Panorama SICONFI] Falha ao consultar siconfi_fiscal_anual:', err);
   setStatus('Não foi possível carregar os gráficos históricos do Supabase: ' + (err?.message || 'erro de rede'), true);
  }
 }

 // Eventos dos botões segmentados (Real/Nominal e Executivo/Legislativo)
 el('fpSiconfiModoSeg')?.addEventListener('click', ev => {
  const b = ev.target.closest('button[data-sf-modo]');
  if (!b) return;
  const novo = b.dataset.sfModo;
  if (!novo || novo === modoValor) return;
  modoValor = novo;
  el('fpSiconfiModoSeg').querySelectorAll('button[data-sf-modo]').forEach(btn => {
   const on = btn === b;
   btn.classList.toggle('is-active', on);
   btn.setAttribute('aria-pressed', String(on));
  });
  renderizarTudo();
  if (el('fpRlModoValor')) el('fpRlModoValor').value = novo;
  if (typeof recursosLivresEquilibrio !== 'undefined') recursosLivresEquilibrio.atualizar();
  if (typeof sankeyLivresEquilibrio !== 'undefined') sankeyLivresEquilibrio.atualizar();
 });

 el('fpSfDtpPoderSeg')?.addEventListener('click', ev => {
  const b = ev.target.closest('button[data-sf-poder]');
  if (!b) return;
  const novo = b.dataset.sfPoder;
  if (!novo || novo === poderAtivo) return;
  poderAtivo = novo;
  el('fpSfDtpPoderSeg').querySelectorAll('button[data-sf-poder]').forEach(btn => {
   const on = btn === b;
   btn.classList.toggle('is-active', on);
   btn.setAttribute('aria-pressed', String(on));
  });
  renderizarTudo();
 });

 return { atualizar };
}
window.__HF_MODS__.panoramaSiconfi = window.panoramaSiconfiEquilibrio = panoramaSiconfiEquilibrio = criarPanoramaSiconfiEquilibrio();


// === Diagrama de Sankey · Destinação dos Recursos Livres (Fontes 500–504 · Com RPPS · 2023–2025) ===
function criarSankeyRecursosLivresEquilibrio(){
 const SUPABASE_URL = window.IBS_SUPABASE_URL || window.SUPABASE_URL || "https://plmrmwjwyfwibirvfyud.supabase.co";
 const SUPABASE_ANON_KEY = window.IBS_SUPABASE_ANON_KEY || window.SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBsbXJtd2p3eWZ3aWJpcnZmeXVkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxMzM3NjcsImV4cCI6MjExMTcwOTc2N30.c_oAgSYm6flTSUxCqVNvoe1TLM1OxjSNj-wunHETCm8";

 const cacheMun = new Map();
 const promMun = new Map();
 const cacheFundebRreo = new Map();
 const promFundebRreo = new Map();
 let dimFundebCache = null;
 let dimFundebProm = null;
 let anoSelecionado = 2025;
 let codigoAtual = null;
 let rowsAtuais = [];
 let fundebRreoAtual = new Map();
 let reqSeq = 0;

 function getModoValor(){
  const modoTop = el('fpSiconfiModoSeg')?.querySelector('button.is-active')?.dataset?.sfModo;
  return modoTop || el('fpRlModoValor')?.value || 'real';
 }

 function fatorEscala(ano, modoValor){
  if (modoValor === 'nominal') return 1;
  const cenReal = { ...(model?.cenario || {}), categoria: 'projetado', modo: 'real' };
  return typeof fatorMonetario === 'function' ? fatorMonetario(ano, cenReal) : 1;
 }

 function sincronizarBotoesAno(anosDisp){
  const seg = el('fpSankeyLivresAnoSeg');
  if (!seg) return;
  const dispSet = new Set(anosDisp || []);
  seg.querySelectorAll('button[data-sk-ano]').forEach(btn => {
   const a = Number(btn.dataset.skAno);
   const tem = dispSet.size === 0 || dispSet.has(a);
   const on = a === anoSelecionado;
   btn.disabled = !tem;
   btn.classList.toggle('is-active', on);
   btn.setAttribute('aria-pressed', String(on));
  });
 }

 async function carregarRegistrosMunicipio(codIbge){
  const cod = Number(codIbge);
  if (!Number.isFinite(cod) || cod <= 0) return [];
  if (cacheMun.has(cod)) return cacheMun.get(cod);
  if (promMun.has(cod)) return promMun.get(cod);

  const prom = (async () => {
   try {
    let token = SUPABASE_ANON_KEY;
    try {
     const raw = sessionStorage.getItem('ibs_supabase_session_v1') || localStorage.getItem('ibs_supabase_session_v1');
     const parsed = raw ? JSON.parse(raw) : null;
     if (parsed?.access_token) token = parsed.access_token;
    } catch (_) {}
    const url = String(SUPABASE_URL).replace(/\/$/, '') +
     '/rest/v1/msc_despesa_recursos_livres_sc?select=*&cod_ibge=eq.' + encodeURIComponent(String(cod)) + '&order=ano.asc';
    const resp = await fetch(url, {
     cache: 'no-store',
     headers: { apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + token, Accept: 'application/json' }
    });
    if (resp.status === 403 || resp.status === 404){
     console.warn('[Sankey Recursos Livres] Sem permissão de leitura ou tabela ausente (HTTP ' + resp.status + ') em msc_despesa_recursos_livres_sc.');
     cacheMun.set(cod, []);
     return [];
    }
    if (!resp.ok) throw new Error('HTTP ' + resp.status + ' ao consultar msc_despesa_recursos_livres_sc');
    const rows = await resp.json().catch(() => []);
    const lista = Array.isArray(rows) ? rows : [];
    cacheMun.set(cod, lista);
    return lista;
   } finally {
    promMun.delete(cod);
   }
  })();

  promMun.set(cod, prom);
  return prom;
 }

 function getTokenSeguro(){
  let token = SUPABASE_ANON_KEY;
  try {
   const raw = sessionStorage.getItem('ibs_supabase_session_v1') || localStorage.getItem('ibs_supabase_session_v1');
   const parsed = raw ? JSON.parse(raw) : null;
   if (parsed?.access_token) token = parsed.access_token;
  } catch (_) {}
  return token;
 }

 function normCodRecSk(raw){
  const s = String(raw ?? '').trim().split(/\s*-\s*/)[0].trim();
  const digits = s.replace(/\D/g, '');
  if (digits.length === 10 && digits.endsWith('00')) return digits.slice(0, 8);
  if (digits.length === 9 && digits.endsWith('0')) return digits.slice(0, 8);
  return digits;
 }

 async function carregarDimFundebRreo(){
  if (dimFundebCache) return dimFundebCache;
  if (dimFundebProm) return dimFundebProm;
  dimFundebProm = (async () => {
   try {
    const token = getTokenSeguro();
    const base = String(SUPABASE_URL).replace(/\/$/, '') + '/rest/v1/';
    const hdr = { apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + token, Accept: 'application/json' };
    const filtroContasFb = 'or=(codigo_conta.like.1.7.5.1*,codigo_conta.like.1.7.1.5*,codigo_conta.like.1.7.5.8*,conta_original.ilike.*FUNDEB*)';
    const [rCol, rCt] = await Promise.all([
     fetch(base + 'dim_receita_coluna?select=id,nome,tipo_movimento,sinal&order=id.asc', { cache: 'no-store', headers: hdr }),
     fetch(base + 'dim_receita_conta?select=id,conta_original,codigo_conta&' + filtroContasFb + '&order=id.asc', { cache: 'no-store', headers: hdr })
    ]);
    if (!rCol.ok || !rCt.ok) return null;
    const [cols, contas] = await Promise.all([rCol.json().catch(() => []), rCt.json().catch(() => [])]);
    const colBrutaPrio = new Map();
    for (const c of (Array.isArray(cols) ? cols : [])){
     const nome = String(c.nome || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
     const tipo = String(c.tipo_movimento || '').toUpperCase();
     const sinal = Number(c.sinal);
     const id = Number(c.id);
     if (nome.includes('fundeb') || tipo === 'DEDUCAO' || sinal < 0 || nome.includes('deduc')) continue;
     if (tipo === 'BRUTA' || sinal > 0 || nome.includes('realizad') || id === 2 || id === 6){
      colBrutaPrio.set(id, (nome.includes('bruta') || id === 6) ? 2 : 1);
     }
    }
    const contaNormMap = new Map();
    for (const ct of (Array.isArray(contas) ? contas : [])){
     const norm = normCodRecSk(ct.codigo_conta || ct.conta_original);
     if (norm && (norm.startsWith('1751') || norm.startsWith('17155') || norm.startsWith('1758011'))){
      contaNormMap.set(Number(ct.id), norm);
     }
    }
    dimFundebCache = { colBrutaPrio, contaNormMap };
    return dimFundebCache;
   } catch (_) {
    return null;
   } finally {
    dimFundebProm = null;
   }
  })();
  return dimFundebProm;
 }

 async function carregarFundebRecebidoMunicipio(codIbge){
  const cod = Number(codIbge);
  if (!Number.isFinite(cod) || cod <= 0) return new Map();
  if (cacheFundebRreo.has(cod)) return cacheFundebRreo.get(cod);
  if (promFundebRreo.has(cod)) return promFundebRreo.get(cod);

  const prom = (async () => {
   try {
    const dims = await carregarDimFundebRreo();
    if (!dims || !dims.contaNormMap.size) return new Map();
    const token = getTokenSeguro();
    const url = String(SUPABASE_URL).replace(/\/$/, '') +
     '/rest/v1/fato_receita_municipal_anual?select=ano,coluna_ids,conta_ids,valores_centavos&cod_ibge=eq.' +
     encodeURIComponent(String(cod)) + '&ano=gte.2023&ano=lte.2025&order=ano.asc';
    const resp = await fetch(url, {
     cache: 'no-store',
     headers: { apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + token, Accept: 'application/json' }
    });
    if (!resp.ok) return new Map();
    const fatos = await resp.json().catch(() => []);
    const mapaAno = new Map();
    for (const row of (Array.isArray(fatos) ? fatos : [])){
     const ano = Number(row.ano);
     if (!Number.isFinite(ano)) continue;
     const cols = Array.isArray(row.coluna_ids) ? row.coluna_ids : [];
     const contas = Array.isArray(row.conta_ids) ? row.conta_ids : [];
     const vals = Array.isArray(row.valores_centavos) ? row.valores_centavos : [];
     const n = Math.min(cols.length, contas.length, vals.length);
     const porNorm = new Map();
     for (let i = 0; i < n; i++){
      const prio = dims.colBrutaPrio.get(Number(cols[i]));
      const norm = dims.contaNormMap.get(Number(contas[i]));
      if (!prio || !norm) continue;
      const valReais = Number(vals[i]) / 100;
      if (!Number.isFinite(valReais) || valReais <= 0) continue;
      const cur = porNorm.get(norm);
      if (!cur || prio > cur.prio) porNorm.set(norm, { prio, val: valReais });
      else if (prio === cur.prio) cur.val += valReais;
     }
     // 1.7.5.1.50.0.0 (Transferências do FUNDEB) com fallback para filhas 175150xx ou 17510000
     let vEst = 0;
     if (porNorm.has('17515000')){
      vEst = porNorm.get('17515000').val;
     } else {
      let somaFilhas = 0;
      for (const [k, obj] of porNorm.entries()){
       if (k.startsWith('175150') && k !== '17515000') somaFilhas += obj.val;
      }
      if (somaFilhas > 0) vEst = somaFilhas;
      else if (porNorm.has('17510000')) vEst = porNorm.get('17510000').val;
      else if (porNorm.has('17580110')) vEst = porNorm.get('17580110').val;
     }
     // 1.7.1.5.50/51/52 (Complementação da União ao FUNDEB: VAAF, VAAT, VAAR, se houver)
     let vUniao = 0;
     for (const pref of ['171550', '171551', '171552']){
      const sint = pref + '00';
      if (porNorm.has(sint)){
       vUniao += porNorm.get(sint).val;
      } else {
       for (const [k, obj] of porNorm.entries()){
        if (k.startsWith(pref) && k !== sint) vUniao += obj.val;
       }
      }
     }
     const totalReais = vEst + vUniao;
     if (totalReais > 0) mapaAno.set(ano, totalReais);
    }
    cacheFundebRreo.set(cod, mapaAno);
    return mapaAno;
   } catch (_) {
    return new Map();
   } finally {
    promFundebRreo.delete(cod);
   }
  })();

  promFundebRreo.set(cod, prom);
  return prom;
 }


 function setStatus(texto, isErr = false){
  const st = el('fpSankeyLivresStatus');
  if (!st) return;
  st.hidden = !texto;
  st.textContent = texto || '';
  st.classList.toggle('is-err', Boolean(isErr));
 }

 function renderizar(){
  const plot = el('fpSankeyLivresPlot');
  const introEl = el('fpSankeyLivresIntro');
  const notaEl = el('fpSankeyLivresNota');
  const subEl = el('fpSankeyLivresSub');
  if (!plot) return;

  const modoValor = getModoValor();
  const unid = modoValor === 'real' ? 'R$ mi · dez/2026' : 'R$ mi · nominal';

  if (!rowsAtuais.length){
   sincronizarBotoesAno([]);
   plot.innerHTML = '<p class="fp-sf-empty">Sem dados da MSC de Recursos Livres (fontes 500–504) disponíveis no Supabase para ' + escapeHTML(municipio?.nome || 'este município') + '.</p>';
   if (introEl) introEl.innerHTML = '';
   if (notaEl) notaEl.textContent = 'Base disponível atualmente para os 295 municípios de Santa Catarina (2023–2025 · MSC/SICONFI · Fontes 500–504, consolidado com RPPS).';
   return;
  }

  const anosDisp = rowsAtuais.map(r => Number(r.ano)).filter(Number.isFinite).sort((a, b) => a - b);
  if (!anosDisp.includes(anoSelecionado)){
   anoSelecionado = anosDisp.at(-1) || 2025;
  }
  sincronizarBotoesAno(anosDisp);

  const row = rowsAtuais.find(r => Number(r.ano) === anoSelecionado) || rowsAtuais.at(-1);
  if (!row) return;

  const ano = Number(row.ano);
  const f = fatorEscala(ano, modoValor);
  const mi = v => (Number(v || 0) / 1e6) * f;

  if (subEl){
   subEl.textContent = 'Fontes 500–504 (Com RPPS · ' + (row.tipo_matriz || 'MSC') + '/SICONFI · ' + ano + ' · ' + unid + ') · FUNDEB subdividido na aplicação e Superávit posicionado ao final.';
  }

  const vOutras = Math.max(0, mi(row.emp_outras_atividades_livre ?? row.emp_livre_ordinario));
  const vSaude  = Math.max(0, mi(row.emp_saude_livre ?? row.emp_livre_asps));
  const vEduc   = Math.max(0, mi(row.emp_educacao_livre ?? row.emp_livre_mde));
  const vFundebDed = Math.max(0, mi(row.deducao_fundeb_500));
  const fundebRreoReais = fundebRreoAtual.get(ano) ?? 0;
  const vFundebRreo = fundebRreoReais > 0 ? Math.max(0, mi(fundebRreoReais)) : 0;
  const vFundebComp = vFundebRreo > vFundebDed ? (vFundebRreo - vFundebDed) : 0;
  const vFundeb = vFundebDed + vFundebComp;
  const vPrev   = Math.max(0, mi(row.emp_previdencia_livre));
  const vSupRaw = mi(row.superavit_emp_500);
  const vSuperavit = Math.max(0, vSupRaw);

  const totalLivresBase = mi(row.rec_total_recursos_livres) > 0
   ? mi(row.rec_total_recursos_livres)
   : Math.max(0, mi(row.rec_bruta_500) - mi(row.outras_deducoes_500));
  const totalLivresRec = totalLivresBase + vFundebComp;

  const totalFluxo = vOutras + vSaude + vEduc + vFundeb + vPrev + vSuperavit;
  if (!(totalFluxo > 0.0001)){
   plot.innerHTML = '<p class="fp-sf-empty">Valores zerados na MSC de Recursos Livres para ' + escapeHTML(municipio?.nome || '') + ' em ' + ano + '.</p>';
   if (introEl) introEl.innerHTML = '';
   return;
  }

  // Subdivisão interna do FUNDEB (Lei 14.113/2020: piso mín. 70% magistério -> 75% 3.1, 20% 3.3, 5% 4.4)
  const fb31 = vFundeb * 0.75;
  const fb33 = vFundeb * 0.20;
  const fb44 = Math.max(0, vFundeb - fb31 - fb33);

  // Distribuição das despesas livres por GND a partir de detalhe_gnd_json (quando disponível)
  const gndJson = (row.detalhe_gnd_json && typeof row.detalhe_gnd_json === 'object') ? row.detalhe_gnd_json : {};
  const lerGnd = pref => {
   const entry = gndJson[pref];
   if (!entry) return 0;
   return Math.max(0, (Number(entry.emp_livre_tot ?? entry.emp_livre_ord ?? 0) / 1e6) * f);
  };

  let g31Desp = lerGnd('3.1');
  let g33Desp = lerGnd('3.3');
  let g44Desp = lerGnd('4.4');
  let gOutrosDesp = 0;
  for (const [k, entry] of Object.entries(gndJson)){
   if (k === '3.1' || k === '3.3' || k === '4.4') continue;
   gOutrosDesp += Math.max(0, (Number(entry?.emp_livre_tot ?? entry?.emp_livre_ord ?? 0) / 1e6) * f);
  }

  const somaDespSemFb = vOutras + vSaude + vEduc + vPrev;
  const somaGndRaw = g31Desp + g33Desp + g44Desp + gOutrosDesp;
  if (somaGndRaw > 0.0001 && somaDespSemFb > 0){
   const kNorm = somaDespSemFb / somaGndRaw;
   g31Desp *= kNorm;
   g33Desp *= kNorm;
   g44Desp *= kNorm;
   gOutrosDesp *= kNorm;
  } else if (somaDespSemFb > 0){
   g31Desp = somaDespSemFb * 0.56;
   g33Desp = somaDespSemFb * 0.34;
   g44Desp = somaDespSemFb * 0.08;
   gOutrosDesp = Math.max(0, somaDespSemFb - g31Desp - g33Desp - g44Desp);
  }

  // Previdência (RPPS) é 100% alocada em 3.1 Pessoal e Encargos;
  // o restante das despesas (Outras, Saúde, Educação) distribui apenas o saldo de 3.1 e demais GNDs
  if (vPrev > g31Desp && somaDespSemFb > vPrev){
   const restoSemPrev = somaDespSemFb - vPrev;
   const outrosRaw = g33Desp + g44Desp + gOutrosDesp;
   g31Desp = vPrev;
   if (outrosRaw > 0.0001){
    const kR = restoSemPrev / outrosRaw;
    g33Desp *= kR;
    g44Desp *= kR;
    gOutrosDesp *= kR;
   }
  }
  const g31SemPrev = Math.max(0, g31Desp - vPrev);

  const g31 = g31Desp + fb31;
  const g33 = g33Desp + fb33;
  const g44 = g44Desp + fb44;
  const gOutros = gOutrosDesp;

  // Estágio 2: Previdência (RPPS) no topo e Superávit sempre por último (embaixo)
  const stage2 = [
   { id: 'prev',   label: 'Previdência (RPPS)', val: vPrev,      color: '#B45309' },
   { id: 'outras', label: 'Outras Destinações', val: vOutras,    color: '#008A5B' },
   { id: 'saude',  label: 'Saúde (CO 1002)',    val: vSaude,     color: '#0F766E' },
   { id: 'educ',   label: 'Educação Livre',     val: vEduc,      color: '#1D4ED8' },
   { id: 'fundeb', label: vFundebComp > 0.005 ? 'FUNDEB (Total RREO)' : 'Dedução FUNDEB', val: vFundeb, color: '#D94624' },
   { id: 'sup',    label: 'Superávit (Saldo)',  val: vSuperavit, color: '#15803D' }
  ].filter(n => n.val > 0.0005);

  // Estágio 3: Superávit sempre por último (embaixo)
  const stage3 = [
   { id: 'g31',     label: '3.1 Pessoal e Encargos',      val: g31,        color: '#0284C7' },
   { id: 'g33',     label: '3.3 Outras Desp. Correntes',  val: g33,        color: '#E69F00' },
   { id: 'g44',     label: '4.4 Investimentos (Capital)', val: g44,        color: '#6D28D9' },
   { id: 'goutros', label: 'Outros GNDs (3.2, 4.5, 4.6)', val: gOutros,    color: '#5E4B3C' },
   { id: 'sup3',    label: 'Superávit (Saldo Livre)',     val: vSuperavit, color: '#15803D' }
  ].filter(n => n.val > 0.0005);

  const fmtMi = v => 'R$ ' + nf(v, v >= 100 ? 1 : 2) + ' mi';
  const fmtPct = v => pct(v / totalFluxo, 1);

  const W = 940, H = 476;
  const x1 = 152, x2 = 456, x3 = 720, nw = 16;
  const yTop = 52, yBot = 454, totalH = yBot - yTop;

  const layoutCol = (nodes, gap) => {
   const usable = totalH - gap * Math.max(0, nodes.length - 1);
   let cy = yTop;
   return nodes.map(n => {
    const h = Math.max((n.val / totalFluxo) * usable, 3);
    const box = { ...n, y0: cy, y1: cy + h, h };
    cy += h + gap;
    return box;
   });
  };

  const s2Boxes = layoutCol(stage2, 11);
  const s3Boxes = layoutCol(stage3, 13);
  const s3IdxById = new Map(s3Boxes.map((b, i) => [b.id, i]));

  const ribbonPath = (ax1, ay0, ay1, bx0, by0, by1) => {
   const xm = (ax1 + bx0) / 2;
   return 'M ' + ax1.toFixed(1) + ' ' + ay0.toFixed(1) +
    ' C ' + xm.toFixed(1) + ' ' + ay0.toFixed(1) + ', ' + xm.toFixed(1) + ' ' + by0.toFixed(1) + ', ' + bx0.toFixed(1) + ' ' + by0.toFixed(1) +
    ' L ' + bx0.toFixed(1) + ' ' + by1.toFixed(1) +
    ' C ' + xm.toFixed(1) + ' ' + by1.toFixed(1) + ', ' + xm.toFixed(1) + ' ' + ay1.toFixed(1) + ', ' + ax1.toFixed(1) + ' ' + ay1.toFixed(1) +
    ' Z';
  };

  // Ribbons Estágio 1 -> Estágio 2
  let curS1 = yTop;
  const ribbons12 = s2Boxes.map(b2 => {
   const h1 = (b2.val / totalFluxo) * totalH;
   const ay0 = curS1, ay1 = ay0 + h1;
   curS1 = ay1;
   return {
    d: ribbonPath(x1 + nw, ay0, ay1, x2, b2.y0, b2.y1),
    color: b2.color,
    opacity: b2.id === 'fundeb' ? 0.44 : 0.24,
    from: 'Recursos Livres (500–504)',
    to: b2.label,
    val: b2.val,
    isFundeb: b2.id === 'fundeb'
   };
  });

  // Ribbons Estágio 2 -> Estágio 3
  const s2Cur = s2Boxes.map(b => b.y0);
  const s3Cur = s3Boxes.map(b => b.y0);
  const ribbons23 = [];
  const gndIds = ['g31', 'g33', 'g44', 'goutros'].filter(id => s3IdxById.has(id));
  const somaGndDesp = Math.max(0.0001, g31SemPrev + g33Desp + g44Desp + gOutrosDesp);
  const gndDespMap = { g31: g31SemPrev, g33: g33Desp, g44: g44Desp, goutros: gOutrosDesp };

  s2Boxes.forEach((b2, i2) => {
   let dests = [];
   if (b2.id === 'sup'){
    if (s3IdxById.has('sup3')) dests = [{ s3Id: 'sup3', amt: b2.val, isFundeb: false }];
   } else if (b2.id === 'fundeb'){
    if (fb31 > 0.0005 && s3IdxById.has('g31')) dests.push({ s3Id: 'g31', amt: fb31, isFundeb: true, fbLbl: '3.1 Magistério (75%)' });
    if (fb33 > 0.0005 && s3IdxById.has('g33')) dests.push({ s3Id: 'g33', amt: fb33, isFundeb: true, fbLbl: '3.3 Custeio MDE (20%)' });
    if (fb44 > 0.0005 && s3IdxById.has('g44')) dests.push({ s3Id: 'g44', amt: fb44, isFundeb: true, fbLbl: '4.4 Capital (5%)' });
   } else if (b2.id === 'prev' && s3IdxById.has('g31')){
    dests = [{ s3Id: 'g31', amt: b2.val, isFundeb: false }];
   } else {
    dests = gndIds.map(id => ({
     s3Id: id,
     amt: b2.val * ((gndDespMap[id] || 0) / somaGndDesp),
     isFundeb: false
    }));
   }

   dests.forEach(dst => {
    if (!(dst.amt > 0.0005)) return;
    const i3 = s3IdxById.get(dst.s3Id);
    if (i3 == null) return;
    const b3 = s3Boxes[i3];
    const h2 = (dst.amt / Math.max(b2.val, 0.0001)) * b2.h;
    const h3 = (dst.amt / Math.max(b3.val, 0.0001)) * b3.h;
    const ay0 = s2Cur[i2], ay1 = ay0 + h2;
    s2Cur[i2] = ay1;
    const by0 = s3Cur[i3], by1 = by0 + h3;
    s3Cur[i3] = by1;

    ribbons23.push({
     d: ribbonPath(x2 + nw, ay0, ay1, x3, by0, by1),
     color: b2.color,
     opacity: dst.isFundeb ? 0.50 : 0.22,
     from: b2.label,
     to: b3.label,
     val: dst.amt,
     isFundeb: dst.isFundeb,
     fbLbl: dst.fbLbl || '',
     ayMid: (ay0 + ay1) / 2,
     byMid: (by0 + by1) / 2
    });
   });
  });

  const svgHtml =
   '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Diagrama de Sankey da destinação dos recursos livres de ' + escapeHTML(municipio?.nome || '') + ' em ' + ano + '">' +
    '<text x="' + (x1 + nw / 2) + '" y="26" text-anchor="middle" font-size="11" font-weight="700" fill="#536B78">1 · Arrecadação Livre</text>' +
    '<text x="' + (x2 + nw / 2) + '" y="26" text-anchor="middle" font-size="11" font-weight="700" fill="#536B78">2 · Destinação por Área</text>' +
    '<text x="' + (x3 + nw / 2) + '" y="26" text-anchor="middle" font-size="11" font-weight="700" fill="#536B78">3 · Natureza Econômica (GND)</text>' +
    ribbons12.map((r, idx) => '<path data-sk-link="12-' + idx + '" d="' + r.d + '" fill="' + r.color + '" fill-opacity="' + r.opacity + '" style="cursor:pointer;transition:fill-opacity .15s"/>').join('') +
    ribbons23.map((r, idx) => '<path data-sk-link="23-' + idx + '" d="' + r.d + '" fill="' + r.color + '" fill-opacity="' + r.opacity + '" style="cursor:pointer;transition:fill-opacity .15s"/>').join('') +
    '<rect x="' + x1 + '" y="' + yTop + '" width="' + nw + '" height="' + totalH + '" rx="4" fill="#0C1530"/>' +
    '<text x="' + (x1 - 10) + '" y="' + ((yTop + yBot) / 2 - 14).toFixed(1) + '" text-anchor="end" font-size="11.5" font-weight="700" fill="#0C1530">Recursos Livres</text>' +
    '<text x="' + (x1 - 10) + '" y="' + ((yTop + yBot) / 2 + 2).toFixed(1) + '" text-anchor="end" font-size="10.2" font-weight="600" fill="#536B78">(Fontes 500–504)</text>' +
    '<text x="' + (x1 - 10) + '" y="' + ((yTop + yBot) / 2 + 19).toFixed(1) + '" text-anchor="end" font-size="11" font-weight="700" fill="#008A5B">' + escapeHTML(fmtMi(totalLivresRec || totalFluxo)) + '</text>' +
    s2Boxes.map(b => {
     const ym = (b.y0 + b.y1) / 2;
     return '<rect x="' + x2 + '" y="' + b.y0.toFixed(1) + '" width="' + nw + '" height="' + b.h.toFixed(1) + '" rx="3.5" fill="' + b.color + '"/>' +
      '<text x="' + (x2 - 8) + '" y="' + (ym - 4).toFixed(1) + '" text-anchor="end" font-size="10.5" font-weight="700" fill="#0C1530">' + escapeHTML(b.label) + '</text>' +
      '<text x="' + (x2 - 8) + '" y="' + (ym + 10).toFixed(1) + '" text-anchor="end" font-size="9.6" font-weight="600" fill="#536B78">' + escapeHTML(fmtMi(b.val) + ' (' + fmtPct(b.val) + ')') + '</text>';
    }).join('') +
    s3Boxes.map(b => {
     const ym = (b.y0 + b.y1) / 2;
     return '<rect x="' + x3 + '" y="' + b.y0.toFixed(1) + '" width="' + nw + '" height="' + b.h.toFixed(1) + '" rx="3.5" fill="' + b.color + '"/>' +
      '<text x="' + (x3 + nw + 9) + '" y="' + (ym - 4).toFixed(1) + '" text-anchor="start" font-size="10.5" font-weight="700" fill="#0C1530">' + escapeHTML(b.label) + '</text>' +
      '<text x="' + (x3 + nw + 9) + '" y="' + (ym + 10).toFixed(1) + '" text-anchor="start" font-size="9.6" font-weight="600" fill="#536B78">' + escapeHTML(fmtMi(b.val) + ' (' + fmtPct(b.val) + ')') + '</text>';
    }).join('') +
   '</svg><div class="fp-tooltip" role="tooltip" hidden></div>';

  plot.innerHTML = svgHtml;

  const tip = plot.querySelector('.fp-tooltip');
  const svg = plot.querySelector('svg');
  const allLinks = new Map();
  ribbons12.forEach((r, i) => allLinks.set('12-' + i, r));
  ribbons23.forEach((r, i) => allLinks.set('23-' + i, r));

  if (svg && tip){
   svg.onpointermove = ev => {
    const pathEl = ev.target.closest('[data-sk-link]');
    if (!pathEl){
     tip.hidden = true;
     return;
    }
    const item = allLinks.get(pathEl.dataset.skLink);
    if (!item){ tip.hidden = true; return; }
    tip.innerHTML =
     '<strong>' + escapeHTML(item.from) + ' → ' + escapeHTML(item.to) + '</strong>' +
     '<div><span>Valor (' + ano + ' · ' + escapeHTML(unid) + ')</span><b>' + escapeHTML(fmtMi(item.val)) + '</b></div>' +
     '<div><span>Participação no total livre</span><b>' + escapeHTML(fmtPct(item.val)) + '</b></div>';
    tip.hidden = false;
    const box = plot.getBoundingClientRect();
    const relX = ev.clientX - box.left;
    const relY = ev.clientY - box.top;
    const left = relX + 16 + tip.offsetWidth <= box.width ? relX + 16 : Math.max(6, relX - 16 - tip.offsetWidth);
    tip.style.left = left.toFixed(0) + 'px';
    tip.style.top = Math.max(8, Math.min(box.height - tip.offsetHeight - 8, relY - 12)).toFixed(0) + 'px';
   };
   svg.onpointerleave = () => { tip.hidden = true; };
  }

  if (introEl){
   const supTxt = vSupRaw >= 0
    ? ('gerando um superávit orçamentário livre de <span class="fp-an-gain">' + fmtMi(vSupRaw) + '</span> (' + fmtPct(vSuperavit) + ')')
    : ('com déficit orçamentário nas fontes livres de <span class="fp-an-warn">' + fmtMi(Math.abs(vSupRaw)) + '</span>');
   const compTxt = vFundebComp > 0.005
    ? (' — já somados <span class="fp-an-hi">' + fmtMi(vFundebComp) + '</span> de complementação líquida do FUNDEB recebida do fundo estadual (elevando a fatia do FUNDEB de ' + fmtMi(vFundebDed) + ' para ' + fmtMi(vFundeb) + ', conforme RREO/DCA) —')
    : '';
   introEl.innerHTML =
    '<p>Em ' + ano + ', ' + escapeHTML(municipio?.nome || 'o município') + ' contabilizou <span class="fp-an-hi">' + fmtMi(totalLivresRec || totalFluxo) + '</span> em recursos livres (fontes 500–504, consolidado com RPPS)' + compTxt + ', ' + supTxt + '. O diagrama abaixo acompanha o fluxo desde a arrecadação livre até a destinação por área (com o FUNDEB ajustado ao valor do RREO) e sua natureza econômica (GND).</p>';
  }

  if (notaEl){
   notaEl.textContent =
    'Fonte: Matriz de Saldos Contábeis (MSC/SICONFI · ' + (row.tipo_matriz || 'MSCE') + ' mês 12 · exercício ' + ano + '), consolidado com RPPS nas fontes não vinculadas STN (500 a 504). ' +
    'Estágio 2: Dedução FUNDEB (conta 6213%), Educação Livre (CO 1001), Saúde (CO 1002), Previdência (RPPS 10132 / Função 09), Outras Destinações (livres ordinários) e Superávit (Receita Líquida 500–504 − Despesa Empenhada 500–504). ' +
    'Estágio 3: distribuição por GND (3.1 Pessoal, 3.3 Custeio, 4.4 Investimentos e Outros GNDs) com subdivisão ilustrativa do FUNDEB calibrada pela Lei nº 14.113/2020 (75% 3.1 Magistério, 20% 3.3 Custeio MDE, 5% 4.4 Capital).';
  }
 }

 async function atualizar(){
  const sec = el('equilibrioFiscal');
  if (!sec || sec.hidden || !municipio?.codigo) return;
  const cod = Number(municipio.codigo);
  const seq = ++reqSeq;

  if (codigoAtual === cod && rowsAtuais.length){
   renderizar();
   return;
  }

  setStatus('Carregando fluxo de Recursos Livres (MSC/SICONFI) de ' + municipio.nome + '…', false);
  try {
   const [rows, fbMap] = await Promise.all([
    carregarRegistrosMunicipio(cod),
    carregarFundebRecebidoMunicipio(cod).catch(() => new Map())
   ]);
   if (seq !== reqSeq) return;
   codigoAtual = cod;
   rowsAtuais = rows;
   fundebRreoAtual = fbMap instanceof Map ? fbMap : new Map();
   setStatus('', false);
   renderizar();
  } catch (err) {
   if (seq !== reqSeq) return;
   console.warn('[Sankey Recursos Livres] Falha ao consultar msc_despesa_recursos_livres_sc:', err);
   setStatus('Não foi possível carregar o diagrama de Sankey do Supabase: ' + (err?.message || 'erro de rede'), true);
  }
 }

 el('fpSankeyLivresAnoSeg')?.addEventListener('click', ev => {
  const b = ev.target.closest('button[data-sk-ano]');
  if (!b || b.disabled) return;
  const novo = Number(b.dataset.skAno);
  if (!Number.isFinite(novo) || novo === anoSelecionado) return;
  anoSelecionado = novo;
  renderizar();
 });

 return { atualizar };
}
window.__HF_MODS__.sankeyLivres = window.sankeyLivresEquilibrio = sankeyLivresEquilibrio = criarSankeyRecursosLivresEquilibrio();

 window.__HF_MOD_LOADED__.equilibrio = true;
})();
