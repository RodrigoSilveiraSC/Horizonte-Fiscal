/* ============================================================================
 * OBSERVATÓRIO IBS · MÓDULO DEMOGRAFIA (Etapa 3 · v74)
 * Aba: Demografia (Evolução da População 1970–2070, Participação UF/Brasil e Pirâmide Etária).
 * ============================================================================ */
(() => {
 window.__HF_MOD_LOADED__ = window.__HF_MOD_LOADED__ || {};
 window.__HF_MODS__ = window.__HF_MODS__ || {};
 if (window.__HF_MOD_LOADED__.demografia) return;

// === V7: Explorador Interativo (População 1970–2070 · Participação na UF e no Brasil 2019–2070) ===
explorador2100=(()=>{
 const ANOS_POP_12=[1970,1980,1991,2000,2010,2022,2026,2030,2040,2050,2060,2070];
 const ANO_MIN_PART=2019;
 const ANO_MAX_EXP=2070;
 const ANOS_PART_JUMPS=[2019,2022,2026,2033,2040,2050,2060,2070];
 const CODIGOS_UF={
  RO:11,AC:12,AM:13,RR:14,PA:15,AP:16,TO:17,MA:21,PI:22,CE:23,RN:24,PB:25,PE:26,AL:27,SE:28,BA:29,
  MG:31,ES:32,RJ:33,SP:35,PR:41,SC:42,RS:43,MS:50,MT:51,GO:52,DF:53
 };
 let abaAtiva='pop',anoPopAtivo=2022,anoPartAtivo=2040;
 let modeloCacheRec=null,serieRecCache=null;
 let popCacheChave='',seriePopCache=null,piramideMapsCache=null,reqPopSeq=0;
 let chartState=null,ultimaLarguraSvg=0,ultimaAlturaSvg=0,rafHover=0,eventoPendente=null;
 const cachePiramidePop=new Map();

 const tabs=Array.from(document.querySelectorAll('#hfExplorador2100 [data-exp-tab]'));
 const range=el('hfExpAnoRange'),anoLabel=el('hfExpAnoLabel'),kpis=el('hfExpKpis');
 const anoConsumo=el('demConsumoAno');
 const svg=el('hfExpSvg'),legend=el('hfExpLegend'),marcosBody=el('hfExpMarcosBody');
 const jumpsWrap=document.querySelector('#hfExplorador2100 .hf-exp-jumps');
 const expTitulo=el('hfExpTitulo'),expSub=el('hfExpSub');
 const expHint=document.querySelector('#hfExplorador2100 .hf-exp-hint');
 const pillModo=el('hfPillModo'),pillPop=el('hfPillPop');



 function extrairMapaPopDePiramide(row){
  const mapa=new Map();
  if(!row)return mapa;
  let raw=row.payload_json??row.dados??row.series??row;
  if(typeof raw==='string'){try{raw=JSON.parse(raw);}catch{raw=[];}}
  if(raw&&typeof raw==='object'&&!Array.isArray(raw)){
   raw=Array.isArray(raw.series)?raw.series:
    Array.isArray(raw.serie)?raw.serie:
    Array.isArray(raw.piramide)?raw.piramide:
    Array.isArray(raw.dados)?raw.dados:
    Object.entries(raw).map(([k,v])=>typeof v==='object'&&v?{ano:Number(k),...v}:[Number(k),v]);
  }
  if(!Array.isArray(raw))return mapa;
  for(const item of raw){
   if(Array.isArray(item)&&item.length>=2){
    const a=Number(item[0]),p=Number(item[1]);
    if(Number.isFinite(a)&&Number.isFinite(p)&&p>0)mapa.set(a,p);
   }else if(item&&typeof item==='object'){
    const a=Number(item.Ano??item.ano??item.year);
    let p=Number(item.Populacao??item.populacao??item.total??item.pop);
    if(!(p>0)){
     const vh=item.h??item.homens,vm=item.m??item.mulheres;
     if(Array.isArray(vh)&&Array.isArray(vm)){
      p=vh.reduce((s,v)=>s+(Number(v)||0),0)+vm.reduce((s,v)=>s+(Number(v)||0),0);
     }
    }
    if(Number.isFinite(a)&&Number.isFinite(p)&&p>0)mapa.set(a,p);
   }
  }
  return mapa;
 }

 async function buscarPopPiramide(codigo,uf,esfera){
  const key=(esfera||'')+':'+String(codigo);
  if(cachePiramidePop.has(key))return cachePiramidePop.get(key);
  try{
   const qs=new URLSearchParams({codigo_ibge:String(codigo)});
   if(uf)qs.set('uf',uf);
   if(esfera)qs.set('esfera',esfera);
   const resp=await fetch((window.IBS_API_BASE||'')+'/api/v1/demografia/piramide?'+qs.toString());
   if(!resp.ok)throw new Error('HTTP '+resp.status);
   const row=await resp.json();
   const mapa=extrairMapaPopDePiramide(row);
   if(mapa.size>0)cachePiramidePop.set(key,mapa);
   return mapa;
  }catch(_){
   return new Map();
  }
 }

 async function carregarSeriePopulacao12(){
  const uf=ufAtiva(),cod=municipio.codigo,modoPop=model?.cenario?.modoPop||'ponderada-20';
  const chave=cod+'|'+uf+'|'+modoPop;
  if(popCacheChave===chave&&seriePopCache)return seriePopCache;
  const seq=++reqPopSeq;
  const codUf=CODIGOS_UF[uf]||42;
  const [serieMun,serieUf,serieBr]=await Promise.all([
   buscarPopPiramide(cod,uf,'M'),
   buscarPopPiramide(codUf,uf,'E'),
   buscarPopPiramide(0,'BR','BR')
  ]);
  if(seq!==reqPopSeq)return seriePopCache;

  // Em 2026 o quadro geral usa os totais cadastrados. A soma das faixas
  // etárias pode diferir por arredondamento. Preservar a pirâmide original.
  const base26=populacaoAnual.get(2026);
  const comTotal2026=(serie,total)=>total>0?new Map(serie).set(2026,Math.round(total)):serie;
  const mapMun=comTotal2026(serieMun,base26?.popItajai||municipio.pop2026);
  const mapUf=comTotal2026(serieUf,base26?.popSC);
  const mapBr=comTotal2026(serieBr,base26?.popBrasil);
  const serie=ANOS_POP_12.map(y=>{
   const popEng=y>=2026?populacaoAnual.get(y):null;
   const popMun=mapMun.get(y)??(popEng?.popItajai>0?popEng.popItajai:null);
   const popUF=mapUf.get(y)??(popEng?.popSC>0?popEng.popSC:null);
   const popBR=mapBr.get(y)??(popEng?.popBrasil>0?popEng.popBrasil:null);
   const sharePopUF=(popMun>0&&popUF>0)?100*popMun/popUF:null;
   const sharePopBR=(popMun>0&&popBR>0)?100*popMun/popBR:null;
   return {y,popMun,popUF,popBR,sharePopUF,sharePopBR};
  });
  let prev=null;
  for(const d of serie){
   if(d.popMun>0&&prev&&prev.popMun>0&&d.y>prev.y){
    d.taxaAnual=Math.pow(d.popMun/prev.popMun,1/(d.y-prev.y))-1;
    d.anoAnt=prev.y;
   }else{
    d.taxaAnual=null;
    d.anoAnt=null;
   }
   if(d.popMun>0)prev=d;
  }
  popCacheChave=chave;
  seriePopCache=serie;
  piramideMapsCache={cod,uf,mapMun,mapUf,mapBr};
  return serie;
 }

 function interpolarPopAnual(ano,campo,ancoras){
  const exact=ancoras.find(a=>a.y===ano&&a[campo]>0);
  if(exact)return exact[campo];
  let ant=null,prox=null;
  for(const a of ancoras){
   if(!(a[campo]>0))continue;
   if(a.y<ano)ant=a;
   else if(a.y>ano&&!prox){prox=a;break;}
  }
  if(ant&&prox){
   const t=(ano-ant.y)/(prox.y-ant.y);
   return ant[campo]*Math.pow(prox[campo]/ant[campo],t);
  }
  return null;
 }

 function enriquecerPopulacaoNaSerieRec(serieRec,seriePop){
  const popPorAno=new Map((seriePop||[]).map(d=>[d.y,d]));
  const ancorasMap=new Map();
  const temPiramide=piramideMapsCache&&piramideMapsCache.cod===municipio.codigo&&piramideMapsCache.uf===ufAtiva();
  if(temPiramide){
   const {mapMun,mapUf,mapBr}=piramideMapsCache;
   const anosPir=new Set([...mapMun.keys(),...mapUf.keys(),...mapBr.keys()]);
   for(const y of anosPir){
    if(y>=2000){
     ancorasMap.set(y,{y,popMun:mapMun.get(y)??null,popUF:mapUf.get(y)??null,popBR:mapBr.get(y)??null});
    }
   }
  }
  for(const d of (seriePop||[])){
   if(d.y>=2000&&(d.popMun>0||d.popUF>0||d.popBR>0)){
    const prev=ancorasMap.get(d.y)||{y:d.y,popMun:null,popUF:null,popBR:null};
    ancorasMap.set(d.y,{y:d.y,popMun:prev.popMun??d.popMun,popUF:prev.popUF??d.popUF,popBR:prev.popBR??d.popBR});
   }
  }
  const ancoras=[...ancorasMap.values()].sort((a,b)=>a.y-b.y);

  for(const d of serieRec){
   const pCen=ancorasMap.get(d.y)??popPorAno.get(d.y);
   const pEng=populacaoAnual.get(d.y);
   const popMun=(pCen?.popMun>0)?pCen.popMun:(interpolarPopAnual(d.y,'popMun',ancoras)??(pEng?.popItajai>0?pEng.popItajai:null));
   const popUF=(pCen?.popUF>0)?pCen.popUF:(interpolarPopAnual(d.y,'popUF',ancoras)??(pEng?.popSC>0?pEng.popSC:null));
   const popBR=(pCen?.popBR>0)?pCen.popBR:(interpolarPopAnual(d.y,'popBR',ancoras)??(pEng?.popBrasil>0?pEng.popBrasil:null));
   d.popMun=popMun;
   d.popUF=popUF;
   d.popBR=popBR;
   d.sharePopUF=(popMun>0&&popUF>0)?100*popMun/popUF:null;
   d.sharePopBR=(popMun>0&&popBR>0)?100*popMun/popBR:null;
  }
  return serieRec;
 }

 function calcularSerieReceita2019_2070(){
  if(modeloCacheRec===model&&serieRecCache)return serieRecCache;
  const anos=[];
  for(let y=ANO_MIN_PART;y<=ANO_MAX_EXP;y++){
   const {recMun,recUF,recBR,nUF,nBR,totMunsUF,totMunsBR}=totaisReceitaConsumo(model,y);
   const cobUF=totMunsUF>0?nUF/totMunsUF:0;
   const cobBR=totMunsBR>0?nBR/totMunsBR:0;
   const shareRecUF=(recMun!=null&&recUF>0&&cobUF>=0.80)?100*recMun/recUF:null;
   const shareRecBR=(recMun!=null&&recBR>0&&cobBR>=0.80)?100*recMun/recBR:null;
   anos.push({y,recMun,recUF,recBR,nUF,nBR,totMunsUF,totMunsBR,cobUF,cobBR,shareRecUF,shareRecBR,popMun:null,popUF:null,popBR:null,sharePopUF:null,sharePopBR:null});
  }
  modeloCacheRec=model;
  serieRecCache=anos;
  return anos;
 }

 function renderJumps(listaAnos,ativo,habilitadosSet=null){
  if(!jumpsWrap)return;
  jumpsWrap.innerHTML=listaAnos.map(a=>{
   const disp=!habilitadosSet||habilitadosSet.has(a);
   return '<button type="button" data-exp-ano="'+a+'"'+(a===ativo?' class="is-active"':'')+(disp?'':' disabled title="Sem registro censitário neste ano (município ainda não emancipado)"')+'>'+a+'</button>';
  }).join('');
 }

 function atualizarCursorSvg(anoSelecionado){
  const g=el('hfExpCursorG');
  if(!g||!chartState)return;
  const {serie,fn1,fn2,cor1,cor2,xPos,y1,y2,padL,padR,padT,plotH,W,validos1}=chartState;
  const dSel=serie.find(d=>d.y===anoSelecionado)??validos1.at(-1)??serie[0];
  if(!dSel){g.innerHTML='';return;}
  const xSel=xPos(dSel.y);
  let out='<line x1="'+xSel.toFixed(1)+'" x2="'+xSel.toFixed(1)+'" y1="'+padT+'" y2="'+(padT+plotH)+'" stroke="#0F2942" stroke-width="1.5" stroke-dasharray="3 2"/>';
  if(Number.isFinite(fn1(dSel))){
   out+='<circle cx="'+xSel.toFixed(1)+'" cy="'+y1(fn1(dSel)).toFixed(1)+'" r="5.5" fill="'+cor1+'" stroke="#FFFFFF" stroke-width="2.2"/>';
  }
  if(y2&&Number.isFinite(fn2(dSel))){
   out+='<circle cx="'+xSel.toFixed(1)+'" cy="'+y2(fn2(dSel)).toFixed(1)+'" r="4.8" fill="'+cor2+'" stroke="#FFFFFF" stroke-width="2"/>';
  }
  const pillW=40,pillH=18;
  const pillX=Math.max(padL,Math.min(W-padR-pillW,xSel-pillW/2));
  const pillY=1;
  out+='<rect x="'+pillX.toFixed(1)+'" y="'+pillY+'" width="'+pillW+'" height="'+pillH+'" rx="5" fill="#116358"/>';
  out+='<text x="'+(pillX+pillW/2).toFixed(1)+'" y="'+(pillY+12.5)+'" text-anchor="middle" fill="#FFFFFF" font-size="10.5" font-weight="700">'+dSel.y+'</text>';
  g.innerHTML=out;
 }

 function desenharSVG(serie,fn1,fn2,cor1,cor2,fmt1,fmt2,anoSelecionado,eixoXAnos,marcosVert,opts={}){
  const eixoUnico=Boolean(opts?.eixoUnico);
  const {W,H}=dimensoesGrafico();
  ultimaLarguraSvg=W;
  ultimaAlturaSvg=H;
  const v1=serie.map(fn1).filter(Number.isFinite);
  const v2=fn2?serie.map(fn2).filter(Number.isFinite):[];
  if(!v1.length&&!v2.length){
   chartState=null;
   svg.setAttribute('viewBox','0 0 '+W+' '+H);
   svg.innerHTML='<text x="50%" y="50%" text-anchor="middle" fill="#5E6E82">Dados insuficientes para exibir o gráfico neste recorte.</text>';
   return;
  }

  const baseEsq=(eixoUnico&&v2.length)?v1.concat(v2):(v1.length?v1:v2);
  // A base do gráfico é sempre zero, inclusive para séries constantes.
  const teto=valores=>Math.max(0,...valores)*1.12||1;
  const max1=teto(baseEsq);

  const casasPercentual=Math.min(8,Math.max(3,1-Math.floor(Math.log10(max1/4))));
  const fmt1Eixo=v=>{
   if(v===0)return fn2?'0%':'0';
   if(!fn2&&max1>=1e6)return nf(v/1e6,v>=1e7?1:2)+' mi';
   if(eixoUnico&&max1<0.1)return nf(v,casasPercentual)+'%';
   return fmt1(v);
  };
  const temEixoDir=Boolean(fn2&&!eixoUnico&&v2.length);
  const padL=temEixoDir?56:(eixoUnico?(max1<0.01?66:60):(max1>=1e6?62:66));
  const padR=temEixoDir?62:20;
  const padT=22,padB=24;
  const plotW=Math.max(120,W-padL-padR),plotH=H-padT-padB;
  const yMin=serie[0].y,yMax=serie.at(-1).y;
  const xPos=y=>yMax>yMin?padL+(y-yMin)/(yMax-yMin)*plotW:padL+plotW/2;
  const max2=temEixoDir?teto(v2):max1;
  const escalaY=maximo=>v=>padT+plotH-(v/maximo)*plotH;
  const y1=escalaY(max1);
  const y2=fn2&&v2.length?(eixoUnico?y1:escalaY(max2)):null;

  let out='<rect x="0" y="0" width="'+W+'" height="'+H+'" fill="transparent"/>';
  for(let k=0;k<=4;k++){
   const frac=k/4,yy=padT+plotH*(1-frac);
   const val1=frac*max1;
   out+='<line x1="'+padL+'" x2="'+(W-padR)+'" y1="'+yy.toFixed(1)+'" y2="'+yy.toFixed(1)+'" stroke="#DCE4EB" stroke-width="1"/>';
   out+='<text data-hf-axis="y" font-size="10" font-weight="400" x="'+(padL-8)+'" y="'+(yy+4).toFixed(1)+'" text-anchor="end">'+fmt1Eixo(val1)+'</text>';
   if(temEixoDir){
    const val2=frac*max2;
    out+='<text data-hf-axis="y" font-size="10" font-weight="400" x="'+(W-padR+8)+'" y="'+(yy+4).toFixed(1)+'" text-anchor="start" fill="'+cor2+'">'+fmt2(val2)+'</text>';
   }
  }

  const minGapX=38;
  const ultimoX=xPos(eixoXAnos.at(-1));
  let prevX=-Infinity;
  eixoXAnos.forEach((ano,idx)=>{
   const xx=xPos(ano);
   const ehPrimeiro=idx===0,ehUltimo=idx===eixoXAnos.length-1;
   if(!ehPrimeiro&&!ehUltimo){
    if(xx-prevX<minGapX||ultimoX-xx<minGapX)return;
   }
   prevX=xx;
   out+='<text data-hf-axis="x" font-size="10" font-weight="400" x="'+xx.toFixed(1)+'" y="'+(H-8)+'" text-anchor="middle">'+ano+'</text>';
  });

  (marcosVert||[]).forEach(m=>{
   if(m.y<yMin||m.y>yMax)return;
   const xm=xPos(m.y);
   out+='<line x1="'+xm.toFixed(1)+'" x2="'+xm.toFixed(1)+'" y1="'+padT+'" y2="'+(padT+plotH)+'" stroke="#DCE4EB" stroke-dasharray="3 3"/>';
   if(m.lbl){
    const anchor=(W-padR-xm<62)?'end':'start';
    const dx=anchor==='end'?-4:4;
    out+='<text x="'+(xm+dx).toFixed(1)+'" y="'+(padT+11)+'" text-anchor="'+anchor+'" font-size="9.5" fill="#5E6E82">'+escapeHTML(m.lbl)+'</text>';
   }
  });

  const validos1=serie.filter(d=>Number.isFinite(fn1(d)));
  if(validos1.length){
   const pts1=validos1.map(d=>xPos(d.y).toFixed(1)+','+y1(fn1(d)).toFixed(1));
   const xIni1=xPos(validos1[0].y).toFixed(1),xFim1=xPos(validos1.at(-1).y).toFixed(1);
   out+='<polygon points="'+xIni1+','+(padT+plotH)+' '+pts1.join(' ')+' '+xFim1+','+(padT+plotH)+'" fill="'+cor1+'" fill-opacity="0.09"/>';
   out+='<polyline fill="none" stroke="'+cor1+'" stroke-width="2.6" stroke-linejoin="round" points="'+pts1.join(' ')+'"/>';
   if(serie.length<=15){
    validos1.forEach(d=>{
     out+='<circle cx="'+xPos(d.y).toFixed(1)+'" cy="'+y1(fn1(d)).toFixed(1)+'" r="3.2" fill="#FFFFFF" stroke="'+cor1+'" stroke-width="1.8"/>';
    });
   }
  }

  if(y2){
   const validos2=serie.filter(d=>Number.isFinite(fn2(d)));
   if(validos2.length){
    const pts2=validos2.map(d=>xPos(d.y).toFixed(1)+','+y2(fn2(d)).toFixed(1));
    out+='<polyline fill="none" stroke="'+cor2+'" stroke-width="2.3" stroke-dasharray="6 4" stroke-linejoin="round" points="'+pts2.join(' ')+'"/>';
    if(serie.length<=15){
     validos2.forEach(d=>{
      out+='<circle cx="'+xPos(d.y).toFixed(1)+'" cy="'+y2(fn2(d)).toFixed(1)+'" r="2.8" fill="#FFFFFF" stroke="'+cor2+'" stroke-width="1.6"/>';
     });
    }
   }
  }

  out+='<g id="hfExpCursorG"></g>';
  out+='<rect data-exp-hit x="'+(padL-14)+'" y="0" width="'+(plotW+28)+'" height="'+H+'" fill="transparent" style="cursor:crosshair"/>';
  svg.setAttribute('viewBox','0 0 '+W+' '+H);
  svg.innerHTML=out;

  const dispPoints=(abaAtiva==='pop')?serie.filter(d=>d.popMun>0):serie;
  chartState={W,H,padL,padR,padT,padB,plotW,plotH,xPos,y1,y2,fn1,fn2,cor1,cor2,serie,validos1,dispPoints,aba:abaAtiva};
  atualizarCursorSvg(anoSelecionado);
 }

 function emitirNarrativaDemografia(demoTitulo,demoTexto,extra={}){
  window.dispatchEvent(new CustomEvent('hf:demografia-atualizada',{detail:{demoTitulo,demoTexto,...extra}}));
 }

 const EM_UF_GRAM={
  AC:'no Acre',AL:'em Alagoas',AP:'no Amapá',AM:'no Amazonas',BA:'na Bahia',CE:'no Ceará',
  DF:'no Distrito Federal',ES:'no Espírito Santo',GO:'em Goiás',MA:'no Maranhão',
  MT:'em Mato Grosso',MS:'em Mato Grosso do Sul',MG:'em Minas Gerais',PA:'no Pará',
  PB:'na Paraíba',PR:'no Paraná',PE:'em Pernambuco',PI:'no Piauí',RJ:'no Rio de Janeiro',
  RN:'no Rio Grande do Norte',RS:'no Rio Grande do Sul',RO:'em Rondônia',RR:'em Roraima',
  SC:'em Santa Catarina',SP:'em São Paulo',SE:'em Sergipe',TO:'no Tocantins'
 };
 const DO_UF_GRAM={
  AC:'do Acre',AL:'de Alagoas',AP:'do Amapá',AM:'do Amazonas',BA:'da Bahia',CE:'do Ceará',
  DF:'do Distrito Federal',ES:'do Espírito Santo',GO:'de Goiás',MA:'do Maranhão',
  MT:'de Mato Grosso',MS:'de Mato Grosso do Sul',MG:'de Minas Gerais',PA:'do Pará',
  PB:'da Paraíba',PR:'do Paraná',PE:'de Pernambuco',PI:'do Piauí',RJ:'do Rio de Janeiro',
  RN:'do Rio Grande do Norte',RS:'do Rio Grande do Sul',RO:'de Rondônia',RR:'de Roraima',
  SC:'de Santa Catarina',SP:'de São Paulo',SE:'de Sergipe',TO:'do Tocantins'
 };

 function atualizarSinteseEvolucao(seriePop,serieRec){
  const sintEl=el('hfExpSintese');
  if(!sintEl||!seriePop||!seriePop.length)return;
  const uf=ufAtiva(),nome=municipio.nome;
  const emUf=EM_UF_GRAM[uf]||('em '+uf);
  const doUf=DO_UF_GRAM[uf]||('de '+uf);
  const popValidos=seriePop.filter(d=>d.popMun>0);
  const pIni=popValidos[0];
  const p26=seriePop.find(d=>d.y===2026&&d.popMun>0)??popValidos.at(-1);
  const p70=seriePop.find(d=>d.y===2070&&d.popMun>0)??popValidos.at(-1);
  const r26=serieRec?.find(d=>d.y===2026);
  const r70=serieRec?.find(d=>d.y===2070)??serieRec?.at(-1);

  if(!p26||!p70){sintEl.textContent='';return;}

  const popIniFmt=pIni?nf(Math.round(pIni.popMun),0):'';
  const pop26Fmt=nf(Math.round(p26.popMun),0);
  const pop70Fmt=nf(Math.round(p70.popMun),0);
  const varPop26_70=p26.popMun>0?100*(p70.popMun/p26.popMun-1):null;
  const dSharePopUf=(p70.sharePopUF!=null&&p26.sharePopUF!=null)?(p70.sharePopUF-p26.sharePopUF):null;
  const relPopUf=(p70.sharePopUF!=null&&p26.sharePopUF>0)?(p70.sharePopUF/p26.sharePopUF-1):0;
  const dShareRecUf=(r70?.shareRecUF!=null&&r26?.shareRecUF!=null)?(r70.shareRecUF-r26.shareRecUF):null;
  const relRecUf=(r70?.shareRecUF!=null&&r26?.shareRecUF>0)?(r70.shareRecUF/r26.shareRecUF-1):0;

  let histTrecho='';
  if(pIni&&pIni.y<2026&&pIni.popMun>0){
   if(p26.popMun>pIni.popMun*1.005){
    histTrecho='Após crescer de '+popIniFmt+' habitantes em '+pIni.y+' para '+pop26Fmt+' em 2026, ';
   }else if(p26.popMun<pIni.popMun*0.995){
    histTrecho='Após recuar de '+popIniFmt+' habitantes em '+pIni.y+' para '+pop26Fmt+' em 2026, ';
   }else{
    histTrecho='Após manter população próxima de '+pop26Fmt+' habitantes entre '+pIni.y+' e 2026, ';
   }
  }

  let varPopDesc='';
  if(varPop26_70!=null){
   if(Math.abs(varPop26_70)<0.05)varPopDesc='estabilidade frente a 2026';
   else if(varPop26_70>0)varPopDesc='alta de '+nf(varPop26_70,1)+'% em relação a 2026';
   else varPopDesc='redução de '+nf(Math.abs(varPop26_70),1)+'% em relação a 2026';
  }
  const varParen=varPopDesc?(' ('+varPopDesc+')'):'';
  const temBrPop=p26.sharePopBR!=null&&p70.sharePopBR!=null;
  const popDir=(relPopUf>0.03||(dSharePopUf!=null&&dSharePopUf>0.01))?1:((relPopUf<-0.03||(dSharePopUf!=null&&dSharePopUf<-0.01))?-1:0);

  // 1. Síntese da dinâmica e da importância populacional (2026–2070)
  let frasePop;
  if(popDir>0){
   const brTrecho=temBrPop?(' e de '+nf(p26.sharePopBR,4)+'% para '+nf(p70.sharePopBR,4)+'% no Brasil'):'';
   frasePop=histTrecho+nome+' tende a ganhar importância populacional nas próximas décadas. Com projeção de '+pop70Fmt+' habitantes em 2070'+varParen+', o município amplia sua participação de '+nf(p26.sharePopUF,3)+'% para '+nf(p70.sharePopUF,3)+'% '+emUf+brTrecho+'.';
  }else if(popDir<0){
   const brTrecho=temBrPop?(' e de '+nf(p26.sharePopBR,4)+'% para '+nf(p70.sharePopBR,4)+'% no Brasil'):'';
   frasePop=histTrecho+nome+' tende a perder importância populacional no longo prazo. Com projeção de '+pop70Fmt+' habitantes em 2070'+varParen+', sua participação recua de '+nf(p26.sharePopUF,3)+'% para '+nf(p70.sharePopUF,3)+'% '+emUf+brTrecho+'.';
  }else{
   const brEstavel=temBrPop?(' e de '+nf(p70.sharePopBR,4)+'% no Brasil'):'';
   frasePop=histTrecho+nome+' tende a manter importância populacional estável até 2070, com projeção de '+pop70Fmt+' habitantes'+varParen+', preservando participação próxima de '+nf(p70.sharePopUF,3)+'% '+emUf+brEstavel+'.';
  }

  // 2. Síntese da expectativa de arrecadação relativa (2026–2070)
  let fraseRec='';
  if(r26?.shareRecUF!=null&&r70?.shareRecUF!=null){
   const temBrRec=r26.shareRecBR!=null&&r70.shareRecBR!=null;
   const recDir=(relRecUf>0.025||(dShareRecUf!=null&&dShareRecUf>0.015))?1:((relRecUf<-0.025||(dShareRecUf!=null&&dShareRecUf<-0.015))?-1:0);
   const brVarRec=temBrRec?(' e de '+nf(r26.shareRecBR,4)+'% para '+nf(r70.shareRecBR,4)+'% no país'):'';
   if(recDir>0){
    if(popDir>0){
     fraseRec=' Sob a ótica fiscal, essa dinâmica deve melhorar a expectativa de arrecadação relativa do município, cuja participação na receita sobre consumo '+doUf+' avança de '+nf(r26.shareRecUF,3)+'% para '+nf(r70.shareRecUF,3)+'%'+brVarRec+', impulsionada pelo peso de 80% da população na cota estadual do IBS e pelo consumo local no destino.';
    }else{
     fraseRec=' Sob a ótica fiscal, mesmo diante dessa trajetória demográfica, a transição para a tributação no destino tende a melhorar a expectativa de arrecadação relativa, elevando a participação na receita sobre consumo '+doUf+' de '+nf(r26.shareRecUF,3)+'% para '+nf(r70.shareRecUF,3)+'%'+brVarRec+'.';
    }
   }else if(recDir<0){
    if(popDir<0){
     fraseRec=' No campo fiscal, esse movimento tende a pressionar negativamente a expectativa de arrecadação relativa, com a fatia na receita sobre consumo '+doUf+' recuando de '+nf(r26.shareRecUF,3)+'% para '+nf(r70.shareRecUF,3)+'%'+brVarRec+', o que reforça a necessidade de ampliar receitas próprias e conter despesas rígidas no longo prazo.';
    }else{
     fraseRec=' No campo fiscal, contudo, a migração da cobrança da origem para o destino tende a piorar a expectativa de arrecadação relativa, reduzindo a participação na receita sobre consumo '+doUf+' de '+nf(r26.shareRecUF,3)+'% para '+nf(r70.shareRecUF,3)+'%'+brVarRec+', o que reforça a importância de fortalecer receitas próprias e controlar despesas rígidas no longo prazo.';
    }
   }else{
    const brEstRec=temBrRec?(' e de '+nf(r70.shareRecBR,4)+'% no país'):'';
    fraseRec=' No campo fiscal, a expectativa de arrecadação relativa permanece equilibrada até 2070, com a participação na receita sobre consumo mantida em torno de '+nf(r70.shareRecUF,3)+'% '+emUf+brEstRec+'.';
   }
  }
  sintEl.textContent=frasePop+fraseRec;
 }

 function deltaStr(v,b,dec=2,suf=' p.p.',refLbl='2026'){
  if(!Number.isFinite(v)||!Number.isFinite(b))return {txt:'Sem base comparável em '+refLbl,cls:''};
  const d=v-b,sinal=d>=0?'+':'';
  return {txt:sinal+nf(d,dec)+suf+' vs. '+refLbl,cls:d>0.00005?'is-gain':d<-0.00005?'is-loss':''};
 }

 function atualizarPainelAnoAtivo(){
  if(!model||!chartState)return;
  const uf=ufAtiva(),nome=municipio.nome,unid=unidadePrecos(model.cenario);
  const serieRec=calcularSerieReceita2019_2070();
  const recPorAno=new Map(serieRec.map(d=>[d.y,d]));

  if(abaAtiva==='pop'){
   const seriePop=seriePopCache;
   if(!seriePop)return;
   const dispAnos=seriePop.filter(d=>d.popMun>0).map(d=>d.y);
   const idxDisp=Math.max(0,dispAnos.indexOf(anoPopAtivo));
   if(range){
    range.value=String(idxDisp);
    range.setAttribute('aria-valuetext',String(anoPopAtivo));
    const maxR=Math.max(1,Number(range.max)||1);
    range.style.setProperty('--cmp-prog',((idxDisp/maxR)*100).toFixed(2)+'%');
    range.setAttribute('aria-label','Selecionar ano entre 1970 e 2070');
   }
   if(anoLabel)anoLabel.textContent=String(anoPopAtivo);
   jumpsWrap?.querySelectorAll('button[data-exp-ano]').forEach(b=>{
    b.classList.toggle('is-active',Number(b.dataset.expAno)===anoPopAtivo);
   });

   const atual=seriePop.find(d=>d.y===anoPopAtivo)??seriePop.find(d=>d.popMun>0)??seriePop[0];
   const base26=seriePop.find(d=>d.y===2026)??atual;
   const var26=(atual.popMun>0&&base26.popMun>0)?100*(atual.popMun/base26.popMun-1):null;
   const fonteAno=anoPopAtivo<=2022?'Censo IBGE':(anoPopAtivo===2026?'Estimativa IBGE 2026':'Projeção CCM / IBGE');

   kpis.innerHTML=
    '<div class="hf-exp-kpi"><span>População de '+escapeHTML(nome)+' ('+anoPopAtivo+')</span><strong>'+nf(atual.popMun,0)+'</strong><small class="'+(var26!=null?(var26>=0?'is-gain':'is-loss'):'')+'">'+(var26==null?'—':((var26>=0?'+':'')+nf(var26,1)+'% frente a 2026 ('+nf(base26.popMun,0)+')'))+'</small></div>'+
    '<div class="hf-exp-kpi"><span>População de '+uf+' ('+anoPopAtivo+')</span><strong>'+nf(atual.popUF,0)+'</strong><small>'+(atual.taxaAnual!=null?('Ritmo anual ('+atual.anoAnt+'–'+anoPopAtivo+'): '+pct(atual.taxaAnual,2)):fonteAno)+'</small></div>'+
    '<div class="hf-exp-kpi"><span>População do Brasil ('+anoPopAtivo+')</span><strong>'+nf(atual.popBR,0)+'</strong><small>'+fonteAno+' · 26 UFs + DF</small></div>';

   const drAtual=recPorAno.get(anoPopAtivo);
   if(atual.popMun>0&&base26.popMun>0){
    const var26Pop=100*(atual.popMun/base26.popMun-1);
    const dPopUf=(atual.sharePopUF!=null&&base26.sharePopUF!=null)?(atual.sharePopUF-base26.sharePopUF):0;
    const relShareUf=(atual.sharePopUF!=null&&base26.sharePopUF>0)?(atual.sharePopUF/base26.sharePopUF-1):0;
    let demoTitulo,demoTexto;
    if(anoPopAtivo<2026){
     const crescHist=atual.popMun>0?100*(base26.popMun/atual.popMun-1):0;
     demoTitulo='Evolução histórica de '+nome+' entre '+anoPopAtivo+' e 2026.';
     demoTexto='No Censo de '+anoPopAtivo+', '+nome+' somava '+nf(atual.popMun,0)+' habitantes ('+nf(atual.sharePopUF,3)+'% de '+uf+' e '+nf(atual.sharePopBR,4)+'% do Brasil), '+(crescHist>=0?'avançando +':'recuando ')+nf(crescHist,1)+'% até a estimativa de '+nf(base26.popMun,0)+' habitantes em 2026 ('+nf(base26.sharePopUF,3)+'% de '+uf+').';
    }else if(anoPopAtivo===2026){
     demoTitulo='Ponto de partida demográfico de '+nome+' em 2026.';
     demoTexto='Com '+nf(base26.popMun,0)+' habitantes estimados em 2026, '+nome+' responde por '+nf(base26.sharePopUF,3)+'% da população de '+uf+' e '+nf(base26.sharePopBR,4)+'% do Brasil'+(drAtual?.shareRecUF!=null?(', concentrando '+nf(drAtual.shareRecUF,3)+'% da receita sobre consumo dos municípios da UF.'):'.');
    }else if(dPopUf>0.015||relShareUf>0.05){
     demoTitulo='A demografia joga a favor de '+nome+' até '+anoPopAtivo+'.';
     demoTexto='A população projetada chega a '+nf(atual.popMun,0)+' habitantes em '+anoPopAtivo+' ('+(var26Pop>=0?'+':'')+nf(var26Pop,1)+'% frente a 2026), elevando a fatia do município em '+uf+' de '+nf(base26.sharePopUF,3)+'% para '+nf(atual.sharePopUF,3)+'%. Como 80% do rateio estadual do IBS seguem a população, esse dinamismo fortalece o peso fiscal de '+nome+(drAtual?.shareRecUF!=null?' ('+nf(drAtual.shareRecUF,3)+'% da receita sobre consumo dos municípios de '+uf+')':'')+'.';
    }else if(dPopUf<-0.015||relShareUf<-0.05){
     demoTitulo='O ritmo demográfico impõe pressão estrutural sobre '+nome+' até '+anoPopAtivo+'.';
     demoTexto='Com '+nf(atual.popMun,0)+' habitantes estimados em '+anoPopAtivo+' ('+(var26Pop>=0?'+':'')+nf(var26Pop,1)+'% ante 2026), a participação populacional de '+nome+' em '+uf+' recua de '+nf(base26.sharePopUF,3)+'% para '+nf(atual.sharePopUF,3)+'%, pressionando o peso relativo no IPM-IBS'+(drAtual?.shareRecUF!=null?' ('+nf(drAtual.shareRecUF,3)+'% da receita sobre consumo dos municípios da UF)':'')+'.';
    }else{
     demoTitulo='A trajetória demográfica de '+nome+' acompanha a média de '+uf+' até '+anoPopAtivo+'.';
     demoTexto='Projetando '+nf(atual.popMun,0)+' habitantes em '+anoPopAtivo+', o município mantém estabilidade em sua participação populacional no estado (em torno de '+nf(atual.sharePopUF,3)+'%), sustentando o equilíbrio relativo na cota estadual do IBS.';
    }
    emitirNarrativaDemografia(demoTitulo,demoTexto,{anoAtivo:anoPopAtivo,deltaPopUF:dPopUf,atual,base26});
   }

   marcosBody?.querySelectorAll('tr[data-exp-row-ano]').forEach(tr=>{
    tr.classList.toggle('hi',Number(tr.dataset.expRowAno)===anoPopAtivo);
   });
   atualizarCursorSvg(anoPopAtivo);
  }else{
   // Abas Participação na UF (shareUF) e Participação no Brasil (shareBR) · 2019 a 2070
   anoPartAtivo=Math.max(ANO_MIN_PART,Math.min(ANO_MAX_EXP,anoPartAtivo));
   if(range){
    range.value=String(anoPartAtivo);
    range.setAttribute('aria-valuetext',String(anoPartAtivo));
    const progP=((anoPartAtivo-ANO_MIN_PART)/(ANO_MAX_EXP-ANO_MIN_PART))*100;
    range.style.setProperty('--cmp-prog',progP.toFixed(2)+'%');
    range.setAttribute('aria-label','Selecionar ano entre 2019 e 2070');
   }
   if(anoLabel)anoLabel.textContent=String(anoPartAtivo);
   jumpsWrap?.querySelectorAll('button[data-exp-ano]').forEach(b=>{
    b.classList.toggle('is-active',Number(b.dataset.expAno)===anoPartAtivo);
   });

   const ehUf=abaAtiva==='shareUF';
   const alvoNome=ehUf?uf:'Brasil';
   const alvoPrep=ehUf?('de '+uf):'do Brasil';
   const alvoEm=ehUf?('na UF ('+uf+')'):'no Brasil';
   const dec=ehUf?3:4;

   const base26=recPorAno.get(2026)??serieRec[0];
   const atual=recPorAno.get(anoPartAtivo)??base26;
   const shareRec=ehUf?atual.shareRecUF:atual.shareRecBR;
   const shareRec26=ehUf?base26.shareRecUF:base26.shareRecBR;
   const sharePop=ehUf?atual.sharePopUF:atual.sharePopBR;
   const sharePop26=ehUf?base26.sharePopUF:base26.sharePopBR;

   const dRec=deltaStr(shareRec,shareRec26,dec,' p.p.','2026');
   const dPop=deltaStr(sharePop,sharePop26,dec,' p.p.','2026');
   const difRecPop=(Number.isFinite(shareRec)&&Number.isFinite(sharePop))?(shareRec-sharePop):null;
   const razaoRecPop=(Number.isFinite(shareRec)&&Number.isFinite(sharePop)&&sharePop>0)?(shareRec/sharePop):null;

   kpis.innerHTML=
    '<div class="hf-exp-kpi"><span>Fatia da Receita sobre Consumo ('+anoPartAtivo+')</span><strong>'+(shareRec!=null?nf(shareRec,dec)+'%':'—')+'</strong><small class="'+dRec.cls+'">'+dRec.txt+(atual.recMun!=null?' · R$ '+nf(atual.recMun,1)+' mi':'')+'</small></div>'+
    '<div class="hf-exp-kpi"><span>Participação na população '+alvoPrep+' ('+anoPartAtivo+')</span><strong>'+(sharePop!=null?nf(sharePop,dec)+'%':'—')+'</strong><small class="'+dPop.cls+'">'+dPop.txt+(atual.popMun>0?' · '+nf(atual.popMun,0)+' hab.':'')+'</small></div>'+
    '<div class="hf-exp-kpi"><span>Diferença Receita − População ('+alvoNome+')</span><strong>'+(difRecPop!=null?((difRecPop>=0?'+':'')+nf(difRecPop,dec)+' p.p.'):'—')+'</strong><small class="'+(difRecPop!=null?(difRecPop>0.0005?'is-gain':difRecPop<-0.0005?'is-loss':''):'')+'">'+(razaoRecPop!=null?('Razão fiscal/demográfica: '+nf(razaoRecPop,2)+'× a média '+alvoPrep):('Valores '+unid))+'</small></div>';

   if(shareRec!=null&&sharePop!=null){
    const relTxt=difRecPop>0.001
     ?('acima do peso populacional em +'+nf(difRecPop,dec)+' p.p. ('+nf(razaoRecPop,2)+'× a média per capita '+alvoPrep+')')
     :(difRecPop<-0.001
      ?('abaixo do peso populacional em '+nf(difRecPop,dec)+' p.p. ('+nf(razaoRecPop,2)+'× a média per capita '+alvoPrep+')')
      :'em linha com o peso populacional '+alvoPrep);
    emitirNarrativaDemografia(
     'Participação de '+nome+' '+alvoEm+' em '+anoPartAtivo+' é de '+nf(shareRec,dec)+'% na receita sobre consumo e de '+nf(sharePop,dec)+'% na população.',
     'Em '+anoPartAtivo+', a participação de '+nome+' na receita sobre consumo '+alvoPrep+' está '+relTxt+'. Frente a 2026, o peso na receita varia '+dRec.txt.replace(' vs. 2026','')+' e o peso populacional varia '+dPop.txt.replace(' vs. 2026','')+'.',
     {anoAtivo:anoPartAtivo,escopo:ehUf?'UF':'BR',atual,base26}
    );
   }

   marcosBody?.querySelectorAll('tr[data-exp-row-ano]').forEach(tr=>{
    tr.classList.toggle('hi',Number(tr.dataset.expRowAno)===anoPartAtivo);
   });
   atualizarCursorSvg(anoPartAtivo);
  }
 }

 // A série de receitas usa percentuais sem o DF. O índice de destino é uma fração com o DF.
 function atualizarParticipacaoConsumo(){
  if(!anoConsumo||!model||modeloCacheRec!==model||!serieRecCache)return;
  const ano=Number(anoConsumo.value);
  const realizado=serieRecCache.find(d=>d.y===2025);
  const base=serieRecCache.find(d=>d.y===2026);
  const futuro=serieRecCache.find(d=>d.y===ano);
  const peso=model.annual.find(d=>d.y===ano)?.wMunNacional;
  const formatar=d=>Number.isFinite(d?.shareRecBR)?nf(d.shareRecBR,5)+'%':'—';
  el('demConsumoRealizado').textContent=formatar(realizado);
  el('demConsumoRotuloBase').textContent=model.cenario.tipoBase==='fechado'?'2026 · Fechamento importado':'2026 · Estimativa';
  el('demConsumoBase').textContent=formatar(base);
  el('demConsumoAnoFuturo').textContent=String(ano);
  el('demConsumoFuturo').textContent=formatar(futuro);
  const cobertura=realizado?.totMunsBR?' Em 2025, '+nf(realizado.nBR,0)+' de '+nf(realizado.totMunsBR,0)+' municípios têm dados completos.':'';
  const aviso=!Number.isFinite(realizado?.shareRecBR)?
   (realizado?.recMun==null?' Faltam dados municipais de ISS ou ICMS em 2025.':' A cobertura nacional é insuficiente para a comparação de 2025.'):'';
  el('demConsumoCobertura').textContent='Cada percentual compara a receita bruta da cidade com a soma das receitas dos municípios com dados no Brasil, sem o Distrito Federal.'+cobertura+aviso;
  el('demConsumoAnoDestino').textContent=String(ano);
  el('demConsumoPeso').textContent=Number.isFinite(peso)?pct(peso,5):'—';
  const origem=(model.cenario.baseDestino||baseDestinoAtiva())==='ipea'?'O cenário usa a base IPEA para distribuir a parcela municipal.':
   'O modelo combina o consumo estimado das famílias com compras públicas, turismo e outras atividades locais.';
  const demografia=model.cenario.modoPop==='fixa'||model.cenario.categoria==='base'?
   'Neste cenário, o peso populacional fica fixo.' :
   'A projeção ajusta a participação conforme a população da cidade cresce ou diminui em relação às demais.';
  el('demConsumoModelo').textContent=origem+' '+demografia+' O percentual representa a fatia de '+municipio.nome+' no IBS municipal de destino do país, incluindo o DF. A cota estadual, a transição e o seguro entram separadamente no cálculo da receita.';
 }
 anoConsumo?.addEventListener('change',atualizarParticipacaoConsumo);

 async function desenhar(){
  if(!model||!svg)return;
  if(pillModo){
   pillModo.textContent=model.cenario.modo==='real'?'Valor real · preços de dez/2026':'Valor nominal · preços correntes';
  }
  if(pillPop){
   const selPop=el('modoPopulacao');
   pillPop.textContent='População: '+(selPop?.options[selPop.selectedIndex]?.text||'Tendência ponderada');
  }
  tabs.forEach(t=>t.setAttribute('aria-selected',String(t.dataset.expTab===abaAtiva)));

  const uf=ufAtiva(),nome=municipio.nome,codigo=municipio.codigo,cenarioAtual=model;
  const seriePop=await carregarSeriePopulacao12();
  if(codigo!==municipio.codigo||cenarioAtual!==model||!seriePop)return;
  const serieRec=enriquecerPopulacaoNaSerieRec(calcularSerieReceita2019_2070(),seriePop);
  const recPorAno=new Map(serieRec.map(d=>[d.y,d]));
  if(anoConsumo){
   perfilMunicipioModule.atualizarPibConsumo(recPorAno.get(2023)?.popMun,!piramideMapsCache?.mapMun.has(2023));
   atualizarParticipacaoConsumo();
  }
  atualizarSinteseEvolucao(seriePop,serieRec);

  if(abaAtiva==='pop'){
   const dispAnos=seriePop.filter(d=>d.popMun>0).map(d=>d.y);
   const dispSet=new Set(dispAnos);
   if(!dispSet.has(anoPopAtivo)){
    anoPopAtivo=dispSet.has(2022)?2022:(dispSet.has(2026)?2026:(dispAnos[0]??2026));
   }
   const idxDisp=Math.max(0,dispAnos.indexOf(anoPopAtivo));
   if(range){
    range.min='0';
    range.max=String(Math.max(0,dispAnos.length-1));
    range.step='1';
    range.value=String(idxDisp);
    range.setAttribute('aria-label','Selecionar ano entre 1970 e 2070');
   }
   renderJumps(ANOS_POP_12,anoPopAtivo,dispSet);
   if(expTitulo)expTitulo.textContent='Evolução da população';
   if(expSub)expSub.textContent='Série censitária (1970–2022) e projeção demográfica (2026–2070) para '+nome+' ('+uf+') e Brasil.';
   if(expHint)expHint.hidden=true;
   svg.setAttribute('aria-label','Evolução da população de '+nome+' de 1970 a 2070');

   if(legend)legend.innerHTML='';
   desenharSVG(seriePop,d=>d.popMun,null,'#116358',null,v=>nf(v,0),null,anoPopAtivo,[1970,1980,1991,2000,2010,2022,2030,2040,2050,2060,2070],[{y:2022,lbl:'Censo 2022'}]);

   marcosBody.innerHTML=seriePop.map(d=>{
    const dr=recPorAno.get(d.y);
    return '<tr data-exp-row-ano="'+d.y+'" data-pop-uf="'+(d.popUF??'')+'"'+(d.y===anoPopAtivo?' class="hi"':'')+'><td>'+d.y+'</td><td>'+nf(d.popMun,0)+'</td><td>'+(d.sharePopUF!=null?nf(d.sharePopUF,3)+'%':'—')+'</td><td>'+(d.sharePopBR!=null?nf(d.sharePopBR,4)+'%':'—')+'</td><td>'+(dr?.shareRecUF!=null?nf(dr.shareRecUF,3)+'%':'—')+'</td><td>'+(dr?.shareRecBR!=null?nf(dr.shareRecBR,4)+'%':'—')+'</td></tr>';
   }).join('');
   atualizarPainelAnoAtivo();
  }else{
   anoPartAtivo=Math.max(ANO_MIN_PART,Math.min(ANO_MAX_EXP,anoPartAtivo));
   if(range){
    range.min=String(ANO_MIN_PART);
    range.max=String(ANO_MAX_EXP);
    range.step='1';
    range.value=String(anoPartAtivo);
    range.setAttribute('aria-label','Selecionar ano entre 2019 e 2070');
   }
   renderJumps(ANOS_PART_JUMPS,anoPartAtivo,null);

   const ehUf=abaAtiva==='shareUF';
   const alvoNome=ehUf?uf:'Brasil';
   const alvoPrep=ehUf?('de '+uf):'do Brasil';

   if(expTitulo)expTitulo.textContent='Evolução da população';
   if(expSub)expSub.textContent='Participação de '+nome+' na receita sobre consumo e na população '+alvoPrep+' de 2019 a 2070.';
   svg.setAttribute('aria-label','Fatia da Receita sobre Consumo e participação na população · '+alvoNome+' · 2019 a 2070');
   if(expHint){
    expHint.hidden=false;
    expHint.textContent='A linha verde mostra a fatia de '+nome+' na Receita Total dos municípios '+(ehUf?DO_UF_GRAM[uf]||alvoPrep:'do Brasil, sem o DF')+
     '. Em “Projete o IBS”, essa coluna reúne ISS, ICMS, Transição, IBS, IBS Cota-parte e Seguro-Receita. A linha tracejada mostra a fatia da população.';
   }

   if(legend)legend.innerHTML='';

   desenharSVG(
    serieRec,
    d=>ehUf?d.shareRecUF:d.shareRecBR,
    d=>ehUf?d.sharePopUF:d.sharePopBR,
    '#116358','#942A2A',
    v=>nf(v,ehUf?2:3)+'%',
    v=>nf(v,ehUf?2:3)+'%',
    anoPartAtivo,
    [2019,2026,2033,2040,2050,2060,2070],
    [{y:2033,lbl:'IBS pleno'}],
    {eixoUnico:true}
   );

   const marcosRec=[2019,2022,2026,2029,2033,2040,2050,2060,2070];
   marcosBody.innerHTML=marcosRec.map(ano=>{
    const dr=recPorAno.get(ano);
    return '<tr data-exp-row-ano="'+ano+'" data-pop-uf="'+(dr?.popUF??'')+'"'+(ano===anoPartAtivo?' class="hi"':'')+'><td>'+ano+'</td><td>'+nf(dr?.popMun,0)+'</td><td>'+(dr?.sharePopUF!=null?nf(dr.sharePopUF,3)+'%':'—')+'</td><td>'+(dr?.sharePopBR!=null?nf(dr.sharePopBR,4)+'%':'—')+'</td><td>'+(dr?.shareRecUF!=null?nf(dr.shareRecUF,3)+'%':'—')+'</td><td>'+(dr?.shareRecBR!=null?nf(dr.shareRecBR,4)+'%':'—')+'</td></tr>';
   }).join('');
   atualizarPainelAnoAtivo();
  }
 }

 function clientParaSvgX(ev){
  if(!chartState||!svg)return null;
  const ctm=typeof svg.getScreenCTM==='function'?svg.getScreenCTM():null;
  if(ctm&&ctm.a){
   const pt=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(ctm.inverse());
   return pt.x;
  }
  const rect=svg.getBoundingClientRect();
  if(!rect.width)return null;
  return ((ev.clientX-rect.left)/rect.width)*chartState.W;
 }

 function definirAnoPorEvento(ev){
  if(!chartState||!chartState.dispPoints?.length)return;
  const svgX=clientParaSvgX(ev);
  if(svgX==null)return;
  const {padL,padR,W,xPos,dispPoints}=chartState;
  if(svgX<padL-14||svgX>W-padR+14)return;
  const xClamped=Math.max(padL,Math.min(W-padR,svgX));
  let melhor=dispPoints[0].y,dist=Infinity;
  for(const d of dispPoints){
   const dd=Math.abs(xPos(d.y)-xClamped);
   if(dd<dist){dist=dd;melhor=d.y;}
  }
  if(abaAtiva==='pop'){
   if(melhor!==anoPopAtivo){anoPopAtivo=melhor;atualizarPainelAnoAtivo();}
  }else{
   if(melhor!==anoPartAtivo){anoPartAtivo=melhor;atualizarPainelAnoAtivo();}
  }
 }

 tabs.forEach(b=>b.addEventListener('click',()=>{abaAtiva=b.dataset.expTab;desenhar();}));
 range?.addEventListener('input',()=>{
  if(abaAtiva==='pop'){
   const disp=(seriePopCache||[]).filter(d=>d.popMun>0).map(d=>d.y);
   const idx=Number(range.value);
   if(disp[idx]!=null&&disp[idx]!==anoPopAtivo){anoPopAtivo=disp[idx];atualizarPainelAnoAtivo();}
  }else{
   const v=Number(range.value);
   if(v!==anoPartAtivo){anoPartAtivo=v;atualizarPainelAnoAtivo();}
  }
 });
 jumpsWrap?.addEventListener('click',ev=>{
  const b=ev.target.closest('button[data-exp-ano]');
  if(!b||b.disabled)return;
  const a=Number(b.dataset.expAno);
  if(abaAtiva==='pop'){
   if(a!==anoPopAtivo){anoPopAtivo=a;atualizarPainelAnoAtivo();}
  }else{
   if(a!==anoPartAtivo){anoPartAtivo=a;atualizarPainelAnoAtivo();}
  }
 });
 svg?.addEventListener('pointermove',ev=>{
  if(ev.pointerType==='touch')return;
  eventoPendente=ev;
  if(rafHover)return;
  rafHover=requestAnimationFrame(()=>{
   rafHover=0;
   if(eventoPendente){definirAnoPorEvento(eventoPendente);eventoPendente=null;}
  });
 });
 svg?.addEventListener('click',definirAnoPorEvento);
 svg?.addEventListener('keydown',ev=>{
  if(ev.key!=='ArrowLeft'&&ev.key!=='ArrowRight')return;
  ev.preventDefault();
  const passo=ev.key==='ArrowLeft'?-1:1;
  if(abaAtiva==='pop'){
   const disp=(seriePopCache||[]).filter(d=>d.popMun>0).map(d=>d.y);
   const idx=disp.indexOf(anoPopAtivo);
   if(idx>=0&&disp[idx+passo]!=null){anoPopAtivo=disp[idx+passo];atualizarPainelAnoAtivo();}
  }else{
   const novo=Math.max(ANO_MIN_PART,Math.min(ANO_MAX_EXP,anoPartAtivo+passo));
   if(novo!==anoPartAtivo){anoPartAtivo=novo;atualizarPainelAnoAtivo();}
  }
 });

 // A altura da coluna de indicadores varia com o ano e os nomes das cidades.
 function dimensoesGrafico(){
  return {W:Math.max(260,Math.round(svg.clientWidth||720)),H:Math.max(262,Math.round(svg.clientHeight||262))};
 }
 function ajustarGrafico(){
  if(!svg||svg.clientWidth<=100)return;
  const {W,H}=dimensoesGrafico();
  if(Math.abs(W-ultimaLarguraSvg)>=4||Math.abs(H-ultimaAlturaSvg)>=4)desenhar();
 }
 if(typeof ResizeObserver==='function'&&svg)new ResizeObserver(ajustarGrafico).observe(svg);
 else window.addEventListener('resize',ajustarGrafico);

 el('hfExpCsv')?.addEventListener('click',async()=>{
  if(!hfPodeExportarDados())return;
  const uf=ufAtiva(),unid=unidadePrecos(model.cenario);
  const seriePop=await carregarSeriePopulacao12();
  if(!hfPodeExportarDados())return;
  if(abaAtiva==='pop'){
   const cab=['Ano','População '+municipio.nome,'População '+uf,'População Brasil','Participação População '+uf+' (%)','Participação População Brasil (%)'];
   const linhas=seriePop.map(d=>[d.y,d.popMun!=null?Math.round(d.popMun):'',d.popUF!=null?Math.round(d.popUF):'',d.popBR!=null?Math.round(d.popBR):'',d.sharePopUF??'',d.sharePopBR??'']);
   csv(municipio.chave+'_'+uf+'_populacao_1970_2070',cab,linhas);
  }else{
   const serieRec=enriquecerPopulacaoNaSerieRec(calcularSerieReceita2019_2070(),seriePop);
   const ehUf=abaAtiva==='shareUF';
   const alvoNome=ehUf?uf:'Brasil';
   const sufixo=ehUf?'UF':'BR';
   const cab=[
    'Ano',
    'Receita Total sobre Consumo · '+municipio.nome+' (R$ mi '+unid+')',
    'Fatia da Receita sobre Consumo · '+alvoNome+' (%)',
    'Participação População '+alvoNome+' (%)',
    'Diferença Receita - População (p.p.)',
    'Razão Receita / População',
    'População '+municipio.nome,
    'População '+alvoNome
   ];
   const linhas=serieRec.map(d=>{
    const sRec=ehUf?d.shareRecUF:d.shareRecBR;
    const sPop=ehUf?d.sharePopUF:d.sharePopBR;
    const dif=(sRec!=null&&sPop!=null)?(sRec-sPop):'';
    const raz=(sRec!=null&&sPop>0)?(sRec/sPop):'';
    const pAlvo=ehUf?d.popUF:d.popBR;
    return [d.y,d.recMun??'',sRec??'',sPop??'',dif,raz,d.popMun!=null?Math.round(d.popMun):'',pAlvo!=null?Math.round(pAlvo):''];
   });
   csv(municipio.chave+'_'+uf+'_participacao_'+sufixo+'_2019_2070',cab,linhas);
  }
 });
 return {atualizar:desenhar};
})();


function criarDemografia(){
 const sec=el('demografia');
 if(!sec)return {atualizar(){}};

 const ANOS_FIXOS_12=[1970,1980,1991,2000,2010,2022,2026,2030,2040,2050,2060,2070];
 const ANOS_PERMITIDOS=new Set(ANOS_FIXOS_12);
 const FAIXAS_PADRAO=[
  '0-4','5-9','10-14','15-19','20-24','25-29','30-34','35-39','40-44','45-49',
  '50-54','55-59','60-64','65-69','70-74','75-79','80-84','85-89','90-94','95-99','100+'
 ];
 const CODIGOS_UF={
  RO:11,AC:12,AM:13,RR:14,PA:15,AP:16,TO:17,MA:21,PI:22,CE:23,RN:24,PB:25,PE:26,AL:27,SE:28,BA:29,
  MG:31,ES:32,RJ:33,SP:35,PR:41,SC:42,RS:43,MS:50,MT:51,GO:52,DF:53
 };
 const UFS_NOMES={...nacional2026.ufs,DF:'Distrito Federal'};
 const FONTE_PADRAO='Fonte: Censos IBGE (1970–2022) + CCM Anual 1×1 (Sprague, Sobrevivência Pura IBGE Rev. 2024, Kannisto 90+, Rogers-Castro e IPF 2D Protegido).';

 const ufSelect=el('demUfSelect');
 if(ufSelect){
  ufSelect.innerHTML=Object.entries(UFS_NOMES)
   .sort((a,b)=>a[1].localeCompare(b[1],'pt-BR'))
   .map(([sigla,nome])=>'<option value="'+sigla+'">'+escapeHTML(sigla+' · '+nome)+'</option>')
   .join('');
 }

 // Ajusta escala visual da idade mediana para 15–65+ (cobre 1970 ~17 anos até 2070 ~52 anos)
 const medScale=sec.querySelector('.dem-median-scale');
 if(medScale)medScale.innerHTML='<span>15</span><span>30</span><span>45</span><span>65+</span>';

 let esfera='M',ufEscolhida=ufAtiva();
 let anos=[...ANOS_FIXOS_12],idxAno=5;
 let dadosAtuais=null,timerPlay=null,metaCache=null,reqSeq=0;
 const cacheLocal=new Map();

 function rotuloTipoAno(ano){
  if(ano<=2022)return 'Censo '+ano;
  if(ano===2026)return 'Estimativa IBGE';
  return 'Projeção CCM 1×1';
 }

 function setStatusDem(texto,erro=false){
  const st=el('demStatus');
  if(!st)return;
  st.textContent=texto||'';
  st.hidden=!texto;
  st.classList.toggle('is-error',Boolean(erro));
 }

 function pararAnimacao(){
  if(timerPlay){clearInterval(timerPlay);timerPlay=null;}
  const btn=el('demBtnPlay');
  if(btn)btn.setAttribute('aria-pressed','false');
  if(el('demPlayIcon'))el('demPlayIcon').textContent='▶';
  if(el('demPlayLabel'))el('demPlayLabel').textContent='Animar';
 }

 const normKey=k=>String(k||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'');

 function buscarProp(obj,padroes,somenteArray=false,somenteNumero=false){
  if(!obj||typeof obj!=='object'||Array.isArray(obj))return undefined;
  const entradas=Object.entries(obj);
  for(const rx of padroes){
   for(const [k,v] of entradas){
    if(v==null)continue;
    const nk=normKey(k);
    if(!rx.test(nk))continue;
    if(somenteArray&&!Array.isArray(v))continue;
    if(somenteNumero&&(Array.isArray(v)||typeof v==='object'||!Number.isFinite(Number(v))))continue;
    return v;
   }
  }
  return undefined;
 }

 function mapearTupla(arr,camposSerie){
  const obj={};
  if(Array.isArray(camposSerie)&&camposSerie.length){
   for(let i=0;i<arr.length&&i<camposSerie.length;i++){
    obj[camposSerie[i]]=arr[i];
   }
  }
  if(buscarProp(obj,[/^(ano|year|exercicio|y)$/],false,true)==null){
   const anoPos=arr.find(v=>!Array.isArray(v)&&typeof v!=='object'&&Number.isInteger(Number(v))&&Number(v)>=1950&&Number(v)<=2150);
   if(anoPos!=null)obj.__ano_inferido=Number(anoPos);
  }
  const vetores=arr.filter(v=>Array.isArray(v)&&v.length>=5);
  if(vetores.length>=2){
   if(!buscarProp(obj,[/^(h|homens|homem|masc|masculino|male|h_21|h21|faixas_h|vetor_h|pop_h|serie_h|dist_h|homens_21_faixas)$/],true)){
    obj.__h_inferido=vetores[0];
   }
   if(!buscarProp(obj,[/^(m|mulheres|mulher|fem|feminino|female|m_21|m21|faixas_m|vetor_m|pop_m|serie_m|dist_m|mulheres_21_faixas)$/],true)){
    obj.__m_inferido=vetores[1];
   }
  }else if(vetores.length===1&&Array.isArray(vetores[0][0])){
   obj.__pares_inferido=vetores[0];
  }
  return obj;
 }

 function extrairVetorSexo(obj,padroes,faixasRef){
  const direto=buscarProp(obj,padroes,true,false);
  if(Array.isArray(direto))return direto.map(v=>Math.max(0,Number(v)||0));
  for(const [k,v] of Object.entries(obj||{})){
   if(!v||typeof v!=='object'||Array.isArray(v))continue;
   const nk=normKey(k);
   if(padroes.some(rx=>rx.test(nk))){
    const vals=faixasRef.map(f=>Math.max(0,Number(v[f])||0));
    if(vals.some(x=>x>0))return vals;
   }
  }
  return null;
 }

 function calcularIndicadoresAno(ano,faixas,h,m,objOriginal=null){
  const n=Math.max(h.length,m.length);
  const totH=h.reduce((s,v)=>s+v,0);
  const totM=m.reduce((s,v)=>s+v,0);
  const total=totH+totM||1;

  let mediana=objOriginal?Number(buscarProp(objOriginal,[/^(idade_mediana|mediana|median_age|idade_med)$/],false,true)):NaN;
  if(!Number.isFinite(mediana)||mediana<=0){
   const metade=total/2;
   let acum=0;mediana=0;
   for(let i=0;i<n;i++){
    const ft=(h[i]||0)+(m[i]||0);
    if(acum+ft>=metade&&ft>0){
     mediana=i*5+5*((metade-acum)/ft);
     break;
    }
    acum+=ft;
   }
  }

  const ft=i=>(h[i]||0)+(m[i]||0);
  const pop014=ft(0)+ft(1)+ft(2);
  let pop1564=0,pop65=0;
  for(let i=3;i<=12&&i<n;i++)pop1564+=ft(i);
  for(let i=13;i<n;i++)pop65+=ft(i);
  const pop1465=0.2*ft(2)+pop1564+0.2*ft(13);

  const pctProdRaw=objOriginal?Number(buscarProp(objOriginal,[/^(pct_produtiva|pct_idade_produtiva|pct_idade_produtiva_14_65|idade_produtiva_pct|produtiva_pct|pia_pct|pct_14_65|pct_15_64|produtiva)$/],false,true)):NaN;
  const pctProdutiva=Number.isFinite(pctProdRaw)&&pctProdRaw>0?(pctProdRaw<=1?pctProdRaw*100:pctProdRaw):(100*pop1465/total);

  return {
   ano,faixas,h,m,totH,totM,total,mediana,pctProdutiva,
   pct014:100*pop014/total,
   pct65:100*pop65/total,
   indiceEnv:pop014>0?100*pop65/pop014:0,
   depIdosos:pop1564>0?100*pop65/pop1564:0
  };
 }

 function normalizarPayload(row,meta){
  const metaObj=meta?.valor_json??meta?.resumo??meta??{};
  let raw=row?.payload_json??row?.serie??row?.series??row?.piramide??row?.dados??row;
  if(typeof raw==='string'){try{raw=JSON.parse(raw);}catch{raw={};}}
  if(raw&&typeof raw==='object'&&!Array.isArray(raw)&&raw.payload_json!=null){
   raw=typeof raw.payload_json==='string'?JSON.parse(raw.payload_json):raw.payload_json;
  }

  const faixasRaw=
   (Array.isArray(raw?.faixas)&&raw.faixas.length)?raw.faixas:
   (Array.isArray(raw?.piramide_faixas_21)&&raw.piramide_faixas_21.length)?raw.piramide_faixas_21:
   (Array.isArray(metaObj?.piramide_faixas_21)&&metaObj.piramide_faixas_21.length)?metaObj.piramide_faixas_21:
   (Array.isArray(metaObj?.faixas_21)&&metaObj.faixas_21.length)?metaObj.faixas_21:
   (Array.isArray(metaObj?.faixas)&&metaObj.faixas.length)?metaObj.faixas:
   FAIXAS_PADRAO;

  const camposSerie=
   (Array.isArray(raw?.piramide_campos_serie)&&raw.piramide_campos_serie.length)?raw.piramide_campos_serie:
   (Array.isArray(raw?.campos_serie)&&raw.campos_serie.length)?raw.campos_serie:
   (Array.isArray(metaObj?.piramide_campos_serie)&&metaObj.piramide_campos_serie.length)?metaObj.piramide_campos_serie:
   (Array.isArray(metaObj?.campos_serie)&&metaObj.campos_serie.length)?metaObj.campos_serie:
   null;

  const anosMeta=
   (Array.isArray(raw?.piramide_anos)&&raw.piramide_anos.length)?raw.piramide_anos:
   (Array.isArray(metaObj?.piramide_anos)&&metaObj.piramide_anos.length)?metaObj.piramide_anos:
   null;

  const mapaAnos=new Map();

  function registrarItem(item,anoFallback){
   if(item==null)return;
   if(Array.isArray(item)){
    const obj=mapearTupla(item,camposSerie);
    const a=Number(buscarProp(obj,[/^(ano|year|exercicio|y)$/],false,true)??obj.__ano_inferido??anoFallback);
    if(Number.isFinite(a)&&a>=1950&&a<=2150)mapaAnos.set(a,obj);
    return;
   }
   if(typeof item==='object'){
    const a=Number(buscarProp(item,[/^(ano|year|exercicio|y)$/],false,true)??anoFallback);
    if(!Number.isFinite(a)||a<1950||a>2150)return;
    const fx=item.faixa??item.Faixa??item.grupo_etario??item.Grupo_Etario;
    if(fx!=null&&!Array.isArray(fx)){
     if(!mapaAnos.has(a))mapaAnos.set(a,{_porFaixa:new Map()});
     const vh=Number(buscarProp(item,[/^(h|homens|homem|masc|masculino|male|pop_h)$/],false,true)??0);
     const vm=Number(buscarProp(item,[/^(m|mulheres|mulher|fem|feminino|female|pop_m)$/],false,true)??0);
     mapaAnos.get(a)._porFaixa.set(String(fx),[vh,vm]);
    }else{
     mapaAnos.set(a,item);
    }
   }
  }

  if(Array.isArray(raw)){
   raw.forEach((item,idx)=>registrarItem(item,anosMeta?.[idx]));
  }else if(raw&&typeof raw==='object'){
   const listaInterna=
    Array.isArray(raw.series)?raw.series:
    Array.isArray(raw.serie)?raw.serie:
    Array.isArray(raw.piramides)?raw.piramides:
    Array.isArray(raw.piramide)?raw.piramide:
    Array.isArray(raw.dados)?raw.dados:
    Array.isArray(raw.linhas)?raw.linhas:
    Array.isArray(raw.registros)?raw.registros:
    (Array.isArray(raw.anos)&&raw.anos.length&&typeof raw.anos[0]==='object')?raw.anos:null;

   if(listaInterna){
    listaInterna.forEach((item,idx)=>registrarItem(item,anosMeta?.[idx]));
   }else{
    const fonte=
     (raw.anos&&typeof raw.anos==='object'&&!Array.isArray(raw.anos))?raw.anos:
     (raw.series&&typeof raw.series==='object'&&!Array.isArray(raw.series))?raw.series:
     (raw.serie&&typeof raw.serie==='object'&&!Array.isArray(raw.serie))?raw.serie:
     (raw.piramide&&typeof raw.piramide==='object'&&!Array.isArray(raw.piramide))?raw.piramide:
     (raw.dados&&typeof raw.dados==='object'&&!Array.isArray(raw.dados))?raw.dados:raw;

    for(const [k,v] of Object.entries(fonte||{})){
     const a=Number(k);
     if(a>=1950&&a<=2150)registrarItem(v,a);
    }
   }
  }

  const anosOrd=[...mapaAnos.keys()].filter(a=>ANOS_PERMITIDOS.has(a)).sort((a,b)=>a-b);
  if(!anosOrd.length){
   console.warn('[Demografia] Estrutura não reconhecida para pirâmide:',{row,meta:metaObj});
   return null;
  }

  const PADROES_H=[/^(h|homens|homem|masc|masculino|male|h_21|h21|faixas_h|vetor_h|pop_h|serie_h|dist_h|homens_faixas|homens_21|homens_21_faixas|piramide_h|__h_inferido)$/];
  const PADROES_M=[/^(m|mulheres|mulher|fem|feminino|female|m_21|m21|faixas_m|vetor_m|pop_m|serie_m|dist_m|mulheres_faixas|mulheres_21|mulheres_21_faixas|piramide_m|__m_inferido)$/];

  const porAno=new Map();

  for(const a of anosOrd){
   const obj=mapaAnos.get(a);
   let h=null,m=null;

   if(obj._porFaixa){
    h=faixasRaw.map(f=>Math.max(0,obj._porFaixa.get(f)?.[0]||0));
    m=faixasRaw.map(f=>Math.max(0,obj._porFaixa.get(f)?.[1]||0));
   }else if(Array.isArray(obj.__pares_inferido)){
    h=obj.__pares_inferido.map(p=>Math.max(0,Number(p[0])||0));
    m=obj.__pares_inferido.map(p=>Math.max(0,Number(p[1])||0));
   }else if(Array.isArray(obj?.faixas)&&obj.faixas.length&&typeof obj.faixas[0]==='object'){
    h=obj.faixas.map(p=>Math.max(0,Number(buscarProp(p,PADROES_H,false,true)??0)));
    m=obj.faixas.map(p=>Math.max(0,Number(buscarProp(p,PADROES_M,false,true)??0)));
   }else{
    h=extrairVetorSexo(obj,PADROES_H,faixasRaw);
    m=extrairVetorSexo(obj,PADROES_M,faixasRaw);
    if(!h||!m){
     const arraysNum=Object.values(obj||{}).filter(v=>Array.isArray(v)&&v.length>=5&&v.every(x=>Number.isFinite(Number(x))));
     if(arraysNum.length>=2){
      h=h||arraysNum[0].map(v=>Math.max(0,Number(v)||0));
      m=m||arraysNum[1].map(v=>Math.max(0,Number(v)||0));
     }
    }
   }

   h=h||[];m=m||[];
   const n=Math.max(h.length,m.length);
   if(!n)continue;
   const faixas=faixasRaw.length>=n?faixasRaw.slice(0,n):Array.from({length:n},(_,i)=>i===n-1&&i*5>=100?'100+':(i*5)+'-'+(i*5+4));
   const calc=calcularIndicadoresAno(a,faixas,h,m,obj);
   if(calc.totH+calc.totM>0)porAno.set(a,calc);
  }

  const anosValidos=[...porAno.keys()].sort((a,b)=>a-b);
  if(!anosValidos.length)return null;

  let maxPct=0;
  for(const d of porAno.values()){
   const n=d.faixas.length;
   for(let i=0;i<n;i++){
    const vh=d.h[i]||0,vm=d.m[i]||0;
    maxPct=Math.max(maxPct,100*vh/d.total,100*vm/d.total);
   }
  }

  return {
   nome:row?.nome||(esfera==='BR'?'Brasil':esfera==='E'?(UFS_NOMES[ufEscolhida]||ufEscolhida):municipio.nome),
   uf:row?.uf||(esfera==='BR'?'BR':ufEscolhida),
   fonte:row?.fonte||'',
   anos:anosValidos,porAno,maxPct:maxPct||1
  };
 }

 function montarLinhasPiramide(faixas){
  const host=el('demPiramideRows');
  if(!host)return;
  const rev=faixas.map((f,i)=>({f,i})).reverse();
  host.innerHTML=rev.map(({f,i},pos)=>
   '<div class="dem-pyr-row" data-faixa-idx="'+i+'" style="--wave-delay:'+(pos*14)+'ms">'+
    '<div class="dem-bar-track is-left"><div class="dem-bar dem-bar-h"></div></div>'+
    '<span class="dem-age-label" data-hf-axis="y">'+escapeHTML(f)+'</span>'+
    '<div class="dem-bar-track is-right"><div class="dem-bar dem-bar-m"></div></div>'+
   '</div>'
  ).join('');
 }

 function renderizarAno(){
  if(!dadosAtuais)return;
  const ano=dadosAtuais.anos[idxAno]??dadosAtuais.anos[0];
  const d=dadosAtuais.porAno.get(ano);
  const anoRef=dadosAtuais.porAno.has(2022)?2022:dadosAtuais.anos[0];
  const ref=dadosAtuais.porAno.get(anoRef);
  if(!d||!ref)return;

  const enteRotulo=esfera==='BR'?'Brasil':esfera==='E'?(dadosAtuais.nome+' ('+dadosAtuais.uf+')'):(municipio.nome+' - '+ufAtiva());
  const slider=el('demAnoSlider');
  if(slider){
   slider.min='0';
   slider.max=String(Math.max(0,dadosAtuais.anos.length-1));
   slider.step='1';
   slider.value=String(idxAno);
   slider.setAttribute('aria-valuetext',String(ano));
   slider.setAttribute('aria-label','Selecionar ano entre '+dadosAtuais.anos[0]+' e '+dadosAtuais.anos.at(-1));
   const prog=dadosAtuais.anos.length>1?(100*idxAno/(dadosAtuais.anos.length-1)):0;
   slider.style.setProperty('--dem-prog',prog.toFixed(1)+'%');
  }
  if(el('demAnoDisplay'))el('demAnoDisplay').textContent=String(ano);
  if(el('demEnteBadge'))el('demEnteBadge').textContent=enteRotulo+' · '+rotuloTipoAno(ano);
  el('demPiramideTitulo').textContent='Pirâmide Etária ('+ano+') · '+enteRotulo;
  const elFonte=el('demPiramideFonte');
  if(elFonte)elFonte.textContent=dadosAtuais.fonte?('Fonte: '+dadosAtuais.fonte+'.'):FONTE_PADRAO;
  if(el('demBoundMin'))el('demBoundMin').textContent=String(dadosAtuais.anos[0]);
  if(el('demBoundMax'))el('demBoundMax').textContent=String(dadosAtuais.anos.at(-1));
  if(el('demBtnPrev'))el('demBtnPrev').disabled=idxAno<=0;
  if(el('demBtnNext'))el('demBtnNext').disabled=idxAno>=dadosAtuais.anos.length-1;
  document.querySelectorAll('#demTicks button[data-dem-ano]').forEach(b=>{
   b.classList.toggle('is-active',Number(b.dataset.demAno)===ano);
  });

  const rowsHost=el('demPiramideRows');
  if(rowsHost&&rowsHost.querySelectorAll('.dem-pyr-row').length!==d.faixas.length)montarLinhasPiramide(d.faixas);
  const escala=dadosAtuais.maxPct*1.05;
  rowsHost?.querySelectorAll('.dem-pyr-row').forEach(row=>{
   const i=Number(row.dataset.faixaIdx);
   const vh=100*(d.h[i]||0)/d.total;
   const vm=100*(d.m[i]||0)/d.total;
   row.querySelector('.dem-bar-h').style.width=Math.min(100,100*vh/escala).toFixed(2)+'%';
   row.querySelector('.dem-bar-m').style.width=Math.min(100,100*vm/escala).toFixed(2)+'%';
  });

  const fmtEixo=v=>nf(v,1)+'%';
  el('demPiramideAxis').innerHTML=
   '<div class="dem-axis-side" data-hf-axis="x"><span>'+fmtEixo(escala)+'</span><span>'+fmtEixo(escala/2)+'</span><span>0</span></div>'+
   '<span class="dem-axis-center" data-hf-axis="x">% pop.</span>'+
   '<div class="dem-axis-side" data-hf-axis="x"><span>0</span><span>'+fmtEixo(escala/2)+'</span><span>'+fmtEixo(escala)+'</span></div>';

  el('demIdadeMediana').textContent=nf(d.mediana,1);
  const deltaMed=d.mediana-ref.mediana;
  const elDeltaMed=el('demIdadeMedianaDelta');
  elDeltaMed.textContent=ano===anoRef?('Referência '+anoRef):((deltaMed>=0?'+':'−')+nf(Math.abs(deltaMed),1)+' anos vs. '+anoRef);
  elDeltaMed.className='dem-kpi-delta '+(ano===anoRef?'':deltaMed>=0?'is-up':'is-down');
  el('demMedianFill').style.width=Math.max(0,Math.min(100,((d.mediana-15)/50)*100)).toFixed(1)+'%';

  el('demPctProdutiva').textContent=nf(d.pctProdutiva,1)+'%';
  const deltaProd=d.pctProdutiva-ref.pctProdutiva;
  const elDeltaProd=el('demPctProdutivaDelta');
  elDeltaProd.textContent=ano===anoRef?('Referência '+anoRef):((deltaProd>=0?'+':'−')+nf(Math.abs(deltaProd),1)+' p.p. vs. '+anoRef);
  elDeltaProd.className='dem-kpi-delta '+(ano===anoRef?'':deltaProd>=0?'is-up':'is-down');
  const ring=el('demProdRing');
  if(ring){
   const circ=289.03;
   ring.style.strokeDashoffset=(circ*(1-Math.max(0,Math.min(100,d.pctProdutiva))/100)).toFixed(2);
  }

  el('demPopTotalBadge').textContent=nf(Math.round(d.total),0)+' hab.';
  const pctH=100*d.totH/d.total,pctM=100*d.totM/d.total;
  el('demPctHomens').textContent=nf(pctH,1)+'%';
  el('demTotHomens').textContent=nf(Math.round(d.totH),0);
  el('demPctMulheres').textContent=nf(pctM,1)+'%';
  el('demTotMulheres').textContent=nf(Math.round(d.totM),0);
  el('demSexBarH').style.width=pctH.toFixed(1)+'%';
  el('demSexBarM').style.width=pctM.toFixed(1)+'%';
  el('demPct65').textContent=nf(d.pct65,1)+'%';
  el('demDelta65').textContent=ano===anoRef?('Base '+anoRef):((d.pct65-ref.pct65>=0?'+':'−')+nf(Math.abs(d.pct65-ref.pct65),1)+' p.p. vs. '+anoRef);
  el('demPct014').textContent=nf(d.pct014,1)+'%';
  el('demDelta014').textContent=ano===anoRef?('Base '+anoRef):((d.pct014-ref.pct014>=0?'+':'−')+nf(Math.abs(d.pct014-ref.pct014),1)+' p.p. vs. '+anoRef);
  el('demIndiceEnv').textContent=nf(d.indiceEnv,1);
  el('demDepIdosos').textContent=nf(d.depIdosos,1);
 }

 async function carregarPiramide(){
  const seq=++reqSeq;
  pararAnimacao();
  const cod=esfera==='BR'?0:esfera==='E'?(CODIGOS_UF[ufEscolhida]||42):municipio.codigo;
  const chave=esfera+':'+cod;
  setStatusDem('Carregando pirâmide etária (1970–2070)…');

  try{
   if(!metaCache){
    const rMeta=await fetch((window.IBS_API_BASE||'')+'/api/v1/demografia/meta');
    if(rMeta.ok)metaCache=await rMeta.json().catch(()=>null);
   }
   let norm=cacheLocal.get(chave);
   if(!norm){
    const url=(window.IBS_API_BASE||'')+'/api/v1/demografia/piramide?codigo_ibge='+encodeURIComponent(cod)+
     (esfera==='E'?'&uf='+encodeURIComponent(ufEscolhida)+'&esfera=E':'');
    const resp=await fetch(url);
    if(!resp.ok)throw new Error('HTTP '+resp.status);
    const row=await resp.json();
    norm=normalizarPayload(row,metaCache);
    if(!norm)throw new Error('Estrutura de pirâmide sem séries anuais.');
    cacheLocal.set(chave,norm);
   }
   if(seq!==reqSeq)return;
   const anoAnterior=dadosAtuais?anos[idxAno]:2022;
   dadosAtuais=norm;
   anos=norm.anos;
   const idxMantido=anos.indexOf(anoAnterior);
   const idx2022=anos.indexOf(2022);
   idxAno=idxMantido>=0?idxMantido:(idx2022>=0?idx2022:0);

   const dispSet=new Set(anos);
   const ticks=el('demTicks');
   if(ticks){
    ticks.style.gridTemplateColumns='repeat('+ANOS_FIXOS_12.length+',minmax(0,1fr))';
    ticks.innerHTML=ANOS_FIXOS_12.map(a=>{
     const idx=anos.indexOf(a);
     const existe=dispSet.has(a);
     return '<button type="button" data-dem-ano="'+a+'"'+(existe?' data-dem-idx="'+idx+'" title="'+a+' ('+rotuloTipoAno(a)+')"':' disabled class="is-unavailable" title="'+a+': Município ainda não emancipado neste Censo"')+'>'+a+'</button>';
    }).join('');
   }
   if(el('demPlayLabel'))el('demPlayLabel').textContent='Animar';
   montarLinhasPiramide(norm.porAno.get(anos[0]).faixas);
   setStatusDem('');
   renderizarAno();
  }catch(err){
   if(seq!==reqSeq)return;
   setStatusDem('Não foi possível carregar a pirâmide etária deste recorte ('+err.message+').',true);
  }
 }

 document.querySelectorAll('[data-dem-esfera]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   esfera=btn.dataset.demEsfera;
   document.querySelectorAll('[data-dem-esfera]').forEach(b=>b.classList.toggle('is-active',b===btn));
   if(el('demUfWrap'))el('demUfWrap').hidden=esfera!=='E';
   if(esfera==='E'&&ufSelect){ufEscolhida=ufAtiva();ufSelect.value=ufEscolhida;}
   carregarPiramide();
  });
 });
 ufSelect?.addEventListener('change',()=>{ufEscolhida=ufSelect.value;carregarPiramide();});
 el('demAnoSlider')?.addEventListener('input',e=>{pararAnimacao();idxAno=Number(e.target.value);renderizarAno();});
 el('demTicks')?.addEventListener('click',e=>{
  const b=e.target.closest('button[data-dem-idx]');
  if(!b||b.disabled)return;
  pararAnimacao();idxAno=Number(b.dataset.demIdx);renderizarAno();
 });
 el('demBtnPrev')?.addEventListener('click',()=>{pararAnimacao();idxAno=Math.max(0,idxAno-1);renderizarAno();});
 el('demBtnNext')?.addEventListener('click',()=>{pararAnimacao();idxAno=Math.min(anos.length-1,idxAno+1);renderizarAno();});
 el('demBtnPlay')?.addEventListener('click',()=>{
  if(timerPlay){pararAnimacao();return;}
  el('demBtnPlay').setAttribute('aria-pressed','true');
  el('demPlayIcon').textContent='⏸';
  el('demPlayLabel').textContent='Pausar';
  if(idxAno>=anos.length-1){idxAno=0;renderizarAno();}
  timerPlay=setInterval(()=>{
   if(idxAno>=anos.length-1){pararAnimacao();return;}
   idxAno+=1;
   renderizarAno();
  },900);
 });

 const rowsHost=el('demPiramideRows'),tip=el('demPiramideTooltip');
 rowsHost?.addEventListener('pointermove',e=>{
  const row=e.target.closest('.dem-pyr-row');
  if(!row||!dadosAtuais||!tip)return;
  const d=dadosAtuais.porAno.get(anos[idxAno]);
  const i=Number(row.dataset.faixaIdx);
  const vh=d.h[i]||0,vm=d.m[i]||0,vt=vh+vm;
  tip.innerHTML='<strong>Faixa '+escapeHTML(d.faixas[i])+' anos · '+d.ano+'</strong>'+
   '<div class="dem-tooltip-row"><span>Homens</span><b>'+nf(Math.round(vh),0)+' ('+nf(100*vh/d.total,2)+'%)</b></div>'+
   '<div class="dem-tooltip-row"><span>Mulheres</span><b>'+nf(Math.round(vm),0)+' ('+nf(100*vm/d.total,2)+'%)</b></div>'+
   '<div class="dem-tooltip-row is-total"><span>Total da faixa</span><b>'+nf(Math.round(vt),0)+' ('+nf(100*vt/d.total,2)+'%)</b></div>';
  tip.hidden=false;
  tip.style.left=Math.min(window.innerWidth-tip.offsetWidth-10,e.clientX+14)+'px';
  tip.style.top=Math.max(10,e.clientY-tip.offsetHeight-10)+'px';
 });
 rowsHost?.addEventListener('pointerleave',()=>{if(tip)tip.hidden=true;});

 return {atualizar:carregarPiramide};
}
window.__HF_MODS__.explorador2100 = window.explorador2100 = explorador2100;
window.__HF_MODS__.demografia = window.demografiaModule = demografiaModule = criarDemografia();

 window.__HF_MOD_LOADED__.demografia = true;
})();
