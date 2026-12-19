
const base=JSON.parse(document.querySelector('#base').textContent),el=id=>document.getElementById(id),nf=(x,k=2)=>x==null?'—':x.toLocaleString('pt-BR',{minimumFractionDigits:k,maximumFractionDigits:k}),pct=(x,k=2)=>nf(100*x,k)+'%',escapeHTML=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const indiceIpeaPercentual=()=>100*pesoMunicipalPlanilha();
const campoIPCALongo=el('param-ipca');
campoIPCALongo.defaultValue=campoIPCALongo.value=String(ipcaPadrao[2030].taxa).replace('.',',');
const camposCenario=Array.from(document.querySelectorAll('input[data-param]'));
function limiteParticipacao(cidade=municipio){
 const peso=obterPesosDestinoAtivos().municipal[cidade.codigo]??0;
 return peso>0?Math.floor(1000/peso)/10:100;
}
el('param-participacao').setAttribute('aria-valuemax',limiteParticipacao());
el('indiceIpea').textContent=nf(indiceIpeaPercentual(),8)+'%';
if(el('nomeMunAjuda'))el('nomeMunAjuda').textContent=municipio.nome;if(el('nomeUfAjuda'))el('nomeUfAjuda').textContent=nomeUF();if(el('pesoSCIpea'))el('pesoSCIpea').textContent=pct(pesoEstadualPlanilha(),8);
let model,seguroAnterior,cacheAnteriorSim=null,page=0,filtered=[];
let ultimoBaseRevisadaCsv=null,ultimoFechoCsv=null,extrasCsvProntos=false;
function garantirExtrasCsv(){
 if(extrasCsvProntos||!model||!ultimoBaseRevisadaCsv)return;
 const cenario=model.cenario;
 const congelado=simulate(ultimoBaseRevisadaCsv,cenario,{pesoFixo:true});
 model.annual.forEach((z,i)=>{
  if(z.y<2027)return;
  const fixo=congelado.annual[i];
  z.deltaDest=z.dest-fixo.dest;z.deltaSeguro=z.pay-fixo.pay;z.deltaReceitaTotal=z.bruto-fixo.bruto;
 });
 const chaveAnterior=[municipio.codigo,cenario.categoria,cenario.modo,cenario.modoPop,cenario.modoCrescimento,cenario.tipoBase,edicaoAnual,ultimoFechoCsv?.fonte||''].join('|');
 if(!cacheAnteriorSim||cacheAnteriorSim.chave!==chaveAnterior){
  cacheAnteriorSim={chave:chaveAnterior,sim:simulate(referenciasCom2026(base,false,ultimoFechoCsv),cenario)};
 }
 seguroAnterior=new Map(cacheAnteriorSim.sim.annual.filter(z=>z.y>=2027).map(z=>[z.y,z.pay]));
 extrasCsvProntos=true;
}
const cabecalhosPorTabela=new Map(Array.from(document.querySelectorAll('.ajuste-tabela table'),tabela=>{
 const nomes=Array.from(tabela.tHead.rows[0].cells,th=>th.textContent.trim());
 return [tabela.id,nomes];
}));
function linhaAjustavel(tabela,cells,cls=''){
 const nomes=cabecalhosPorTabela.get(tabela);
 return '<tr role="row" class="'+cls+'">'+cells.map((valor,i)=>
  '<td role="cell" data-rotulo="'+escapeHTML(nomes[i])+'">'+valor+'</td>').join('')+'</tr>';
}
const bodyRow=(cells,cls='')=>'<tr class="'+cls+'">'+cells.map(x=>'<td>'+x+'</td>').join('')+'</tr>';
const colunasMemoriaReceita=[
 ['iss','ISS'],['icms','ICMS Cota-parte bruta'],['hist','Fundo de Transição'],
 ['ibsMunicipal','IBS Municipal'],['cotaEstadual','Cota-parte do IBS estadual'],
 ['pay','Seguro'],['custeioCGIBS','Custeio do CGIBS (−)'],['totalLocal','Antes do Fundeb'],['fundeb','Fundeb (−)'],['bruto','Receita total']
];
const colunasReceita=colunasMemoriaReceita.filter(([campo])=>!['custeioCGIBS','totalLocal','fundeb'].includes(campo));
const hfProjState=window.hfProjState={
 categoria:'base',
 baseDestino:'consumo',
 horizonteModo:'2033',
 anoInicio:2019,
 anoFim:2033,
 modoValor:'real',
 escala:'total',
 metrica:'real',
 metricaProjetado:'real',
 tabelaModo:'padrao',
 buscaAno:''
};
let ultimoDiagnosticoProj=null,ultimaComposicaoProj=null,ultimaNarrativaSeguro=null;
const MARCOS_REGULATORIOS_PROJ=[
 {y:2027,sigla:'CBS',rotulo:'Início Teste CBS'},
 {y:2029,sigla:'Transição',rotulo:'Início Transição Rec.'},
 {y:2033,sigla:'Fim ISS/ICMS',rotulo:'Extinção ISS e ICMS'},
 {y:2078,sigla:'IBS Pleno',rotulo:'Fim do Fundo Hist.'},
 {y:2096,sigla:'Fim Seguro',rotulo:'Encerramento Seguro'}
];
const MAPA_MARCOS_PROJ=new Map(MARCOS_REGULATORIOS_PROJ.map(m=>[m.y,m]));
const ANOS_MARCO_TABELA=new Set([2019,2022,2024,2025,2026,2027,2028,2029,2030,2032,2033,2040,2050,2060,2070,2078,2096,2100]);

function cenarioPadraoBase(cenario){
 const baseCen={categoria:'projetado',baseDestino:cenario.baseDestino||'consumo',modo:cenario.modo,modoPop:cenario.modoPop,modoCrescimento:'demografico',tipoBase:cenario.tipoBase,edicaoAnual:cenario.edicaoAnual};
 const taxas=referenciasTributos(municipio,cenario.tipoBase).padrao;
 for(const campo of camposCenario){
  const k=campo.dataset.param;
  if(k==='iss'||k==='icms')baseCen[k]=taxas[k];
  else if(k==='ipca')baseCen[k]=ipcaPadrao[2030].taxa;
  else baseCen[k]=Number(String(campo.defaultValue).replace(',','.'));
 }
 return baseCen;
}
function contarParametrosAlterados(cenario){
 if(!cenario||cenario.categoria==='base')return 0;
 const padrao=cenarioPadraoBase(cenario);
 let n=0;
 for(const campo of camposCenario){
  const k=campo.dataset.param;
  if(k==='ipca'&&cenario.modo==='real')continue;
  if(Math.abs((cenario[k]??0)-(padrao[k]??0))>1e-6)n++;
 }
 if((cenario.modoCrescimento||'constante')!==padrao.modoCrescimento)n++;
 return n;
}
function nomePresetAtivo(){
 if(hfProjState.categoria==='base')return 'Base 2026 (estático)';
 return contarParametrosAlterados(model?.cenario)>0?'Personalizado':'Central';
}
function rotuloMetricaAtiva(){
 const ehNom=(model?.cenario?.modo||hfProjState.modoValor)==='nominal';
 const ehPc=hfProjState.escala==='percapita';
 if(ehPc){
  if(hfProjState.categoria==='base'){
   return ehNom?'Per Capita (R$/hab · nominais 2019–26, inflação futura 0%)':'Per Capita (R$/hab · reais dez/2026)';
  }
  return ehNom?'Per Capita (R$/hab · valores nominais)':'Per Capita (R$/hab · preços de dez/2026)';
 }
 if(hfProjState.categoria==='base'){
  return ehNom?'Base 2026 · Nominais 2019–26 (inflação futura 0%)':'Base 2026 · Reais dez/2026 (inflação futura 0%)';
 }
 return ehNom?'Valores Nominais (R$ mi)':'Preços Constantes (dez/2026)';
}
function populacaoEstimadaProj(anoRef){
 if(model?.cenario?.categoria==='base'&&anoRef>anoPrecos){
  return populacaoAnual.get(anoPrecos)?.popItajai||Number(municipio?.pop2026)||null;
 }
 const p=populacaoAnual.get(anoRef)?.popItajai;
 if(p>0)return p;
 const p24=populacaoAnual.get(2024)?.popItajai||Number(municipio?.pop?.[0])||0;
 const p25=populacaoAnual.get(2025)?.popItajai||Number(municipio?.pop?.[1])||p24;
 const p26=populacaoAnual.get(2026)?.popItajai||Number(municipio?.pop2026)||p25||0;
 const basePop=p24||p25||p26;
 if(!(basePop>0))return null;
 const taxaBruta=(p24>0&&p26>0)?(Math.sqrt(p26/p24)-1):(p25>0&&p26>0?(p26/p25-1):0.005);
 const taxa=Math.max(-0.03,Math.min(0.04,taxaBruta));
 const anoBase=p24>0?2024:(p25>0?2025:2026);
 return Math.max(1,basePop*Math.pow(1+taxa,anoRef-anoBase));
}
function converterValorMetrica(valor,anoRef){
 if(valor==null||!Number.isFinite(valor))return null;
 if(hfProjState.escala!=='percapita')return valor;
 const pop=populacaoEstimadaProj(anoRef);
 return pop>0?(valor*1e6)/pop:null;
}
function formatarMoedaProj(valor,extenso=false){
 if(!Number.isFinite(valor))return 'Indisponível';
 if(hfProjState.escala==='percapita')return 'R$ '+nf(valor,2)+'/hab';
 return 'R$ '+nf(valor)+(extenso?' milhões':' mi');
}
function obterStatusSiconfi(){
 const auditoria=registrosValidacao(municipio.codigo);
 const pendentes=auditoria.filter(r=>r[6]===0).length;
 const alternativas=model?.cenario?.tipoBase==='fechado'?[]:auditoria.filter(r=>r[0]===2026&&r[6]===9);
 const substituidos=auditoria.filter(r=>r[6]>0&&r[6]<9).length;
 if(pendentes>0){
  return {
   nivel:'alerta',
   rotulo:'Base SICONFI · '+pendentes+' pendência'+(pendentes>1?'s':''),
   detalhe:pendentes+' rubrica(s) do histórico 2019–2025 aguardam conciliação final na base de auditoria. Consulte a aba Metodologia para detalhes.'
  };
 }
 if(alternativas.length>0||ehCeara()){
  return {
   nivel:'estimativa',
   rotulo:'Base SICONFI com ajuste',
   detalhe:(ehCeara()?'Cota IBS estimada com indicadores IPECE. ':'')+alternativas.map(r=>rubricasValidacao[r[1]]+' 2026: '+auditoriaReceitas.motivos[r[7]]).join(' · ')
  };
 }
 return {
  nivel:'validada',
  rotulo:'Base SICONFI Validada',
  detalhe:'Série histórica municipal (2019–2025) conciliada via SICONFI/MSC'+(substituidos?' ('+substituidos+' ajuste(s) auditados)':'')+' e base 2026 validada.'
 };
}
// "Receita total" de Projete o IBS, em milhões na unidade do cenário.
// Guardar apenas os totais do ano. A troca de município ou de cenário gera outro modelo.
const totaisConsumoPorModelo=new WeakMap();
function totaisReceitaConsumo(modelo,y){
 let cache=totaisConsumoPorModelo.get(modelo);
 if(!cache){cache=new Map();totaisConsumoPorModelo.set(modelo,cache);}
 if(cache.has(y))return cache.get(y);
 const {city,cenario:c,baseRef:{entes}}=modelo;
 const bruto=modelo.annual.find(r=>r.y===y)?.bruto;
 const fator=fatorMonetario(y,c);
 const legado=y>=2027?transicao(y).legado:0;
 // O vetor do motor já inclui Transição, IBS municipal, cota estadual e
 // Seguro-Receita, na unidade do cenário. Só ISS e ICMS precisam ser somados.
 const ibs=y>=2027?modelo.ibsPorAno?.get(y):null;
 let recMun=null,recUF=0,recBR=0,nUF=0,nBR=0,totMunsUF=0,totMunsBR=0;
 for(let i=0;i<entes.length;i++){
  const ente=entes[i];
  if(ente.t!=='M')continue;
  const ehUF=ente.uf===city.uf;
  totMunsBR++;
  if(ehUF)totMunsUF++;
  let valor;
  if(ente.code===city.code){
   // Usar a mesma linha da tabela, também dentro dos dois denominadores.
   valor=bruto;
   if(Number.isFinite(valor))recMun=valor;
  }else if(y<=2025){
   const row=perfilPorCodigo.get(ente.code)?.receitas?.find(r=>r[0]===y);
   if(row?.[1]==null||row[2]==null)continue;
   valor=milhoes(row[1]+row[2])*fator;
  }else if(y===2026){
   const cidade=perfilPorCodigo.get(ente.code);
   const base=cidade&&projecaoDe2026(c.tipoBase,cidade);
   if(base?.iss==null||base.icms==null)continue;
   valor=base.iss+base.icms;
  }else{
   valor=ibs?.[i];
   if(!Number.isFinite(valor))continue;
   if(legado>0){
    const cidade=perfilPorCodigo.get(ente.code);
    if(!cidade)continue;
    const {iss,icms}=projetaTributos(y,legado,parametrosDaCidade(cidade,c),cidade);
    valor+=(iss+icms)*fator;
   }
  }
  if(!Number.isFinite(valor))continue;
  recBR+=valor;nBR++;
  if(ehUF){recUF+=valor;nUF++;}
 }
 const totais={recMun,recUF,recBR,nUF,nBR,totMunsUF,totMunsBR};
 cache.set(y,totais);
 return totais;
}

function calcularVariacaoPartNacional(anoAlvo){
 if(!model||!model.baseRef?.entes)return null;
 const y=Number(anoAlvo);
 if(!Number.isFinite(y))return null;
 const fatia=ano=>{
  const {recMun,recBR}=totaisReceitaConsumo(model,ano);
  return recMun!=null&&recBR>0?recMun/recBR:null;
 };
 const shareBase28=fatia(2028),shareAno=fatia(y);
 const varPct=(shareBase28>0&&Number.isFinite(shareAno))?((shareAno-shareBase28)/shareBase28):null;
 const varPctStr=varPct==null?'—':((varPct>0.0005?'+':varPct<-0.0005?'−':'')+pct(Math.abs(varPct),1));
 return {ano:y,shareAno,shareBase28,varPct,varPctStr};
}

const _cacheDiagExec=new WeakMap();
function calcularDiagnosticoExecutivo(inicioJanela,fimJanela){
 if(!model)return null;
 const ini=Math.max(2028,inicioJanela||2028);
 const fim=Math.max(2026,fimJanela||2033);
 const _diagKey=ini+'|'+fim+'|'+hfProjState.escala;
 let _mDiag=_cacheDiagExec.get(model);
 if(_mDiag&&_mDiag.has(_diagKey))return _mDiag.get(_diagKey);
 const limiar=hfProjState.escala==='percapita'?0.5:0.05;

 // Comparação fixa de 2033 (último ano de referência "sem reforma" vs. 1º ano sem ISS/ICMS)
 const r33=model.annual.find(r=>r.y===2033);
 const com33=r33?converterValorMetrica(r33.bruto,2033):null;
 const sem33=r33?converterValorMetrica(r33.somaSimulada,2033):null;
 const dif33=Number.isFinite(com33)&&Number.isFinite(sem33)?com33-sem33:null;
 const pct33=Number.isFinite(dif33)&&sem33>0?dif33/sem33:null;

 const sinal33=dif33==null?0:(dif33>limiar?1:dif33<-limiar?-1:0);
 const dif33Str=dif33==null?'—':((sinal33>0?'+':sinal33<0?'−':'')+formatarMoedaProj(Math.abs(dif33)));
 const dif33Rotulo=sinal33>0?'Alta em 2033':sinal33<0?'Queda em 2033':'Estabilidade em 2033';

 // Participação na receita nacional no ano-horizonte selecionado no gráfico (vs. base pré-transição de 2028)
 const partNacFimObj=calcularVariacaoPartNacional(fim);
 const varPartNacFim=partNacFimObj?.varPct??null;
 const varPartNacFimStr=partNacFimObj?.varPctStr??'—';
 const sinalPartFim=varPartNacFim==null?0:(varPartNacFim>0.002?1:varPartNacFim<-0.002?-1:0);

 const rFim=model.annual.find(r=>r.y===fim)||model.annual.at(-1);
 const comFim=rFim?converterValorMetrica(rFim.bruto,rFim.y):null;
 const semFim=rFim&&fim<=2033?converterValorMetrica(rFim.somaSimulada,rFim.y):null;
 const difFim=Number.isFinite(comFim)&&Number.isFinite(semFim)?comFim-semFim:null;
 const pctFim=Number.isFinite(difFim)&&semFim>0?difFim/semFim:null;

 const amort33=r33&&r33.bruto>0?((r33.hist||0)+(r33.pay||0))/r33.bruto:0;
 const r40=model.annual.find(r=>r.y===2040);
 const amort40=r40&&r40.bruto>0?((r40.hist||0)+(r40.pay||0))/r40.bruto:0;
 const anosComSeguro=model.years.filter(z=>(z.pay||0)>0.005);
 const somaSeguro=model.years.reduce((s,z)=>s+(z.pay||0),0);
 const ehBaseCen=model?.cenario?.categoria==='base';
 const nomeCen=ehBaseCen?'Cenário Base (2026)':'Cenário Projetado ('+nomePresetAtivo()+')';

 // Marcos fixos para o texto editorial permanente (até 2033, tendência até 2040 e após 2040)
 const partNac33Obj=calcularVariacaoPartNacional(2033);
 const partNac40Obj=calcularVariacaoPartNacional(2040);
 const partNac78Obj=calcularVariacaoPartNacional(2078);
 const partNac2100Obj=calcularVariacaoPartNacional(anoFinal);
 const varPartNac33=partNac33Obj?.varPct??null;
 const varPartNac40=partNac40Obj?.varPct??null;
 const varPartNac78=partNac78Obj?.varPct??null;
 const varPartNac2100=partNac2100Obj?.varPct??null;
 const varPartNac33Str=partNac33Obj?.varPctStr??'—';
 const varPartNac40Str=partNac40Obj?.varPctStr??'—';
 const varPartNac78Str=partNac78Obj?.varPctStr??'—';
 const varPartNac2100Str=partNac2100Obj?.varPctStr??'—';
 const sinalPart40=varPartNac40==null?0:(varPartNac40>0.005?1:varPartNac40<-0.005?-1:0);
 const sinalPart78=varPartNac78==null?0:(varPartNac78>0.005?1:varPartNac78<-0.005?-1:0);
 const sinalPart2100=varPartNac2100==null?0:(varPartNac2100>0.005?1:varPartNac2100<-0.005?-1:0);

 const fmtSinal=v=>v==null?'—':((v>0.0005?'+':v<-0.0005?'−':'')+pct(Math.abs(v),1));
 const pct33Fmt=fmtSinal(pct33);
 const pctFimFmt=fim<=2033?pct33Fmt:varPartNacFimStr;
 const rec33Str=formatarMoedaProj(com33);
 const recFimStr=formatarMoedaProj(comFim);

 // Saldo acumulado até 2033 (mantido apenas para compatibilidade interna de PDF/exportação)
 let saldoAcum=0;
 for(const r of model.annual){
  if(r.y<2028||r.y>2033)continue;
  const com=converterValorMetrica(r.bruto,r.y),sem=converterValorMetrica(r.somaSimulada??r.bruto,r.y);
  if(Number.isFinite(com)&&Number.isFinite(sem))saldoAcum+=(com-sem);
 }
 const saldoStr=(saldoAcum>limiar?'+':saldoAcum<-limiar?'−':'')+formatarMoedaProj(Math.abs(saldoAcum));

 const indicadorDir=fim<=2033?sinal33:sinalPartFim;
 const ehNeutro=indicadorDir===0;
 const ehQueda=indicadorDir<0;

 let mancheteTexto,mancheteHtml,paragrafo1,paragrafo2,paragrafo3;
 const nomeMun=municipio.nome;
 const escMun=escapeHTML(nomeMun);
 const spanCls=s=>s<0?'is-loss':s>0?'is-gain':'is-neutral';

 // 1. Manchete fixa (independe da posição do slider de horizonte)
 if(sinal33<0&&sinalPart78<0){
  mancheteTexto=nomeMun+' registra queda de '+pct33Fmt+' em 2033 e recuo gradual de participação na receita nacional ('+varPartNac40Str+' até 2040 e '+varPartNac78Str+' em 2078).';
  mancheteHtml=escMun+' registra queda de <span class="is-loss">'+escapeHTML(pct33Fmt)+'</span> em 2033 e recuo gradual de participação na receita nacional (<span class="is-loss">'+escapeHTML(varPartNac40Str)+'</span> até 2040 e <span class="is-loss">'+escapeHTML(varPartNac78Str)+'</span> em 2078).';
 }else if(sinal33>0&&sinalPart78>0){
  mancheteTexto=nomeMun+' registra ganho de '+pct33Fmt+' em 2033 e amplia sua participação na receita nacional ('+varPartNac40Str+' até 2040 e '+varPartNac78Str+' em 2078).';
  mancheteHtml=escMun+' registra ganho de <span class="is-gain">'+escapeHTML(pct33Fmt)+'</span> em 2033 e amplia sua participação na receita nacional (<span class="is-gain">'+escapeHTML(varPartNac40Str)+'</span> até 2040 e <span class="is-gain">'+escapeHTML(varPartNac78Str)+'</span> em 2078).';
 }else if(sinal33<0&&sinalPart78>=0){
  mancheteTexto=nomeMun+' enfrenta recuo inicial de '+pct33Fmt+' em 2033, mas tende a recuperar participação na receita nacional no longo prazo ('+varPartNac40Str+' em 2040 e '+varPartNac78Str+' em 2078).';
  mancheteHtml=escMun+' enfrenta recuo inicial de <span class="is-loss">'+escapeHTML(pct33Fmt)+'</span> em 2033, mas tende a recuperar participação na receita nacional no longo prazo (<span class="'+spanCls(sinalPart40)+'">'+escapeHTML(varPartNac40Str)+'</span> em 2040 e <span class="'+spanCls(sinalPart78)+'">'+escapeHTML(varPartNac78Str)+'</span> em 2078).';
 }else if(sinal33>0&&sinalPart78<0){
  mancheteTexto=nomeMun+' inicia a transição com ganho de '+pct33Fmt+' em 2033, mas perde participação relativa na receita nacional após 2040 ('+varPartNac78Str+' em 2078).';
  mancheteHtml=escMun+' inicia a transição com ganho de <span class="is-gain">'+escapeHTML(pct33Fmt)+'</span> em 2033, mas perde participação relativa na receita nacional após 2040 (<span class="is-loss">'+escapeHTML(varPartNac78Str)+'</span> em 2078).';
 }else if(sinal33===0&&sinalPart78<0){
  mancheteTexto=nomeMun+' atravessa 2033 com estabilidade ('+pct33Fmt+'), mas perde participação na receita nacional no longo prazo ('+varPartNac40Str+' em 2040 e '+varPartNac78Str+' em 2078).';
  mancheteHtml=escMun+' atravessa 2033 com <span class="is-neutral">estabilidade</span> ('+escapeHTML(pct33Fmt)+'), mas perde participação na receita nacional no longo prazo (<span class="'+spanCls(sinalPart40)+'">'+escapeHTML(varPartNac40Str)+'</span> em 2040 e <span class="is-loss">'+escapeHTML(varPartNac78Str)+'</span> em 2078).';
 }else if(sinal33===0&&sinalPart78>0){
  mancheteTexto=nomeMun+' atravessa 2033 com estabilidade ('+pct33Fmt+') e amplia sua participação na receita nacional no longo prazo ('+varPartNac40Str+' em 2040 e '+varPartNac78Str+' em 2078).';
  mancheteHtml=escMun+' atravessa 2033 com <span class="is-neutral">estabilidade</span> ('+escapeHTML(pct33Fmt)+') e amplia sua participação na receita nacional no longo prazo (<span class="'+spanCls(sinalPart40)+'">'+escapeHTML(varPartNac40Str)+'</span> em 2040 e <span class="is-gain">'+escapeHTML(varPartNac78Str)+'</span> em 2078).';
 }else{
  mancheteTexto=nomeMun+' atravessa a transição tributária com equilíbrio em 2033 ('+pct33Fmt+') e participação estável na receita nacional até 2040 e no longo prazo.';
  mancheteHtml=escMun+' atravessa a transição tributária com <span class="is-neutral">equilíbrio</span> em 2033 ('+escapeHTML(pct33Fmt)+') e participação estável na receita nacional até 2040 e no longo prazo.';
 }

 // 2. Bloco 1 — Diagnóstico até 2033 (extinção de ISS e ICMS)
 const temSeg33=(r33?.pay||0)>0.01;
 const mecanismo33=temSeg33?'o Fundo de Transição e o Seguro-Receita':'o Fundo de Transição';
 const verboAmort33=temSeg33?'amortecem':'amortece';
 const verboSeguem33=temSeg33?'seguem':'segue';
 const verboSust33=temSeg33?'sustentam':'sustenta';
 const fatia33Txt=amort33>=0.05?(' respondendo por '+pct(amort33,0)+' da arrecadação naquele ano'):'';
 let resumo1='',resumo2='',resumo3='';
 if(sinal33<0){
  resumo1='Migração da origem para o destino reduz a base local; '+mecanismo33+' '+verboAmort33+' o choque ('+pct(amort33,0)+' do caixa).';
  paragrafo1='No '+nomeCen+', a extinção do ISS e do ICMS em 2033 resulta em receita '+dif33Str+' ('+pct33Fmt+') abaixo do modelo atual, com o peso nacional recuando '+varPartNac33Str+' frente a 2028. A queda reflete a migração da cobrança da origem para o destino; '+mecanismo33+' '+verboAmort33+' o impacto inicial,'+fatia33Txt+'.';
 }else if(sinal33>0){
  resumo1='Cobrança no destino favorece o caixa já na extinção de ISS e ICMS; '+mecanismo33+' '+verboSeguem33+' com '+pct(amort33,0)+'.';
  paragrafo1='No '+nomeCen+', a substituição integral do ISS e do ICMS em 2033 eleva a receita estimada em '+dif33Str+' ('+pct33Fmt+') frente ao sistema anterior, com participação nacional em '+varPartNac33Str+' ante 2028. A cobrança no destino já favorece o caixa local na primeira etapa, enquanto '+mecanismo33+' '+verboSeguem33+' presentes'+fatia33Txt+'.';
 }else{
  resumo1='Extinção de ISS e ICMS em equilíbrio frente ao modelo atual, sustentada por '+mecanismo33+' ('+pct(amort33,0)+').';
  paragrafo1='No '+nomeCen+', a extinção do ISS e do ICMS em 2033 ocorre em equilíbrio, mantendo a arrecadação próxima ao patamar sem reforma ('+pct33Fmt+') e peso nacional em '+varPartNac33Str+' ante 2028. Nessa fase, '+mecanismo33+' '+verboSust33+' a transição'+fatia33Txt+', evitando choques orçamentários.';
 }

 // 3. Bloco 2 — Tendência até 2040 (recuo inicial do Fundo de Transição: 90% -> 76%)
 const delta33_40=(Number.isFinite(varPartNac40)&&Number.isFinite(varPartNac33))?(varPartNac40-varPartNac33):0;
 const fatia40Txt=amort40>=0.05?(' — quando os amortecedores de transição ainda respondem por '+pct(amort40,0)+' do caixa municipal —'):'';
 if(sinalPart40<0){
  const ritmo40=delta33_40<-0.008?'aprofunda gradualmente a perda relativa observada em 2033':(delta33_40>0.008?'reduz parte da perda relativa inicial':'mantém o patamar de recuo relativo');
  resumo2='Com o Fundo recuando de 90% para 76%, a fatia nacional chega a '+varPartNac40Str+' frente a 2028 (amortecedores em '+pct(amort40,0)+').';
  paragrafo2='Entre 2034 e 2040, o Fundo de Transição cai 2 pontos percentuais ao ano (de 90% para 76% do IBS nacional) e amplia o peso do consumo no destino. Até 2040'+fatia40Txt+', '+nomeMun+' '+ritmo40+', acumulando variação de '+varPartNac40Str+' na participação nacional frente a 2028.';
 }else if(sinalPart40>0){
  const ritmo40=delta33_40>0.008?'acelera o ganho relativo da cidade frente à média brasileira':(delta33_40<-0.008?'modera o ritmo de expansão frente a 2033':'sustenta o ganho relativo conquistado em 2033');
  resumo2='Com o recuo do Fundo (90% → 76%), o destino ganha espaço e eleva o peso nacional a '+varPartNac40Str+'.';
  paragrafo2='Entre 2034 e 2040, o recuo de 2 pontos percentuais ao ano do Fundo de Transição (de 90% para 76% do IBS nacional) aumenta a parcela distribuída no destino. Até 2040'+fatia40Txt+', essa dinâmica '+ritmo40+', levando o peso nacional a '+varPartNac40Str+' frente a 2028.';
 }else{
  resumo2='Mesmo com o Fundo caindo de 90% para 76%, o peso nacional segue estável ('+varPartNac40Str+' ante 2028).';
  paragrafo2='Entre 2034 e 2040, o Fundo de Transição recua de 90% para 76% do IBS nacional e aumenta gradualmente a parcela no destino. Até 2040'+fatia40Txt+', a participação de '+nomeMun+' na receita nacional mantém-se próxima à base pré-reforma ('+varPartNac40Str+' frente a 2028).';
 }

 // 4. Bloco 3 — Após 2040 (longo prazo: 2041–2078 e horizonte 2100)
 const segTxtLongo=somaSeguro>0.05
  ?(' O Seguro-Receita é acionado em '+anosComSeguro.length+' exercícios até 2096 (acumulando R$ '+nf(somaSeguro,1)+' mi), suavizando a convergência.')
  :' Sem necessidade de acionar o Seguro-Receita no cenário ativo, o ajuste ocorre inteiramente via Fundo de Transição até 2077.';
 const dif2100Txt=(Number.isFinite(varPartNac2100)&&Number.isFinite(varPartNac78)&&Math.abs(varPartNac2100-varPartNac78)>=0.015)
  ?(', alcançando '+varPartNac2100Str+' em '+anoFinal)
  :'';
 const segCurto=somaSeguro>0.05?(' Seguro acionado em '+anosComSeguro.length+' anos (R$ '+nf(somaSeguro,1)+' mi).'):'';
 if(sinalPart78<0||sinalPart2100<0){
  resumo3='Sem o Fundo em 2078, o peso nacional vai a '+varPartNac78Str+dif2100Txt+'.'+segCurto+' Pede reforço de receitas próprias.';
  paragrafo3='A partir de 2041, a redução contínua do Fundo até sua extinção em 2078 transfere 100% da arrecadação para o consumo no destino e para a cota estadual baseada na população, levando o peso nacional de '+nomeMun+' a '+varPartNac78Str+' em 2078'+dif2100Txt+'.'+segTxtLongo+' A trajetória reforça a necessidade de ampliar receitas próprias e conter despesas rígidas.';
 }else if(sinalPart78>0||sinalPart2100>0){
  resumo3='Modelo 100% no destino a partir de 2078 leva a participação nacional a '+varPartNac78Str+dif2100Txt+', ampliando espaço fiscal.';
  paragrafo3='A partir de 2041, o esvaziamento progressivo do Fundo até 2078 consolida o modelo 100% no destino (consumo local e cota estadual populacional), elevando a participação de '+nomeMun+' na receita nacional para '+varPartNac78Str+' em 2078'+dif2100Txt+'.'+segTxtLongo+' No longo prazo, o novo sistema amplia o espaço fiscal frente à média nacional.';
 }else{
  resumo3='Encerrado o Fundo em 2078, a participação nacional se mantém estável ('+varPartNac78Str+'), com baixa exposição estrutural.';
  paragrafo3='A partir de 2041, mesmo com o encerramento do Fundo de Transição em 2078 e a consolidação do IBS 100% no destino, '+nomeMun+' preserva participação estável na receita nacional ('+varPartNac78Str+' em 2078'+dif2100Txt+').'+segTxtLongo+' O perfil indica baixa exposição estrutural à mudança tributária no longo prazo.';
 }

 const texto=mancheteTexto+' '+paragrafo1+' '+paragrafo2+' '+paragrafo3;
 const max33=Math.max(1e-6,Number.isFinite(sem33)?sem33:0,Number.isFinite(com33)?com33:0);
 const ratioSem33=Number.isFinite(sem33)?Math.max(4,Math.min(100,(sem33/max33)*100)):0;
 const ratioCom33=Number.isFinite(com33)?Math.max(4,Math.min(100,(com33/max33)*100)):0;
 const s28=partNacFimObj?.shareBase28??null;
 const sFim=partNacFimObj?.shareAno??null;
 const maxPart=Math.max(1e-9,Number.isFinite(s28)?s28:0,Number.isFinite(sFim)?sFim:0);
 const ratioPart28=Number.isFinite(s28)?Math.max(4,Math.min(100,(s28/maxPart)*100)):0;
 const ratioPartFim=Number.isFinite(sFim)?Math.max(4,Math.min(100,(sFim/maxPart)*100)):0;
 const sem33Fmt=formatarMoedaProj(sem33);
 const com33Fmt=formatarMoedaProj(com33);
 const partNac28Fmt=Number.isFinite(s28)?(nf(s28*100,3)+'% do país'):'—';
 const partNacFimFmt=Number.isFinite(sFim)?(nf(sFim*100,3)+'% do país'):'—';

 const _resDiag={
  ini,fim,saldoAcum,saldoStr,
  com33,sem33,dif33,dif33Str,dif33Rotulo,sinal33,pct33,pct33Fmt,rec33Str,
  sem33Fmt,com33Fmt,ratioSem33,ratioCom33,
  comFim,semFim,difFim,pctFim,pctFimFmt,recFimStr,
  varPartNacFim,varPartNacFimStr,sinalPartFim,partNacAno:fim,
  partNacFim:sFim,partNacBase28:s28,
  partNac28Fmt,partNacFimFmt,ratioPart28,ratioPartFim,
  ehQueda,ehNeutro,amort33,somaSeguro,nomeCen,
  mancheteTexto,mancheteHtml,resumo1,resumo2,resumo3,paragrafo1,paragrafo2,paragrafo3,texto
 };
 if(!_mDiag){_mDiag=new Map();_cacheDiagExec.set(model,_mDiag);}
 _mDiag.set(_diagKey,_resDiag);
 return _resDiag;
}
function calcularNarrativaComposicao(linha,itens,com){
 if(!linha)return '';
 const y=linha.y;
 const shareDe=campo=>{
  const it=itens.find(x=>x.campo===campo);
  return it&&com>0?it.val/com:0;
 };
 const sIss=shareDe('iss'),sIcms=shareDe('icms'),sHist=shareDe('hist'),sMun=shareDe('ibsMunicipal'),sEst=shareDe('cotaEstadual'),sPay=shareDe('pay');
 const sDestino=sMun+sEst,sAmort=sHist+sPay;
 const totalFmt=formatarMoedaProj(com);
 if(y<=2026){
  return 'Em '+y+', o município ainda opera integralmente no modelo tributário atual: '+pct(sIss,0)+' vêm do ISS próprio e '+pct(sIcms,0)+' da cota-parte do ICMS, somando '+totalFmt+'. Este patamar serve de linha de base para medir os efeitos da reforma.';
 }
 if(y<=2028){
  return 'Em '+y+', inicia-se a fase de calibração da reforma com alíquota-teste do IBS. ISS ('+pct(sIss,0)+') e ICMS ('+pct(sIcms,0)+') ainda respondem pela quase totalidade dos '+totalFmt+' projetados, sem redução das receitas antigas.';
 }
 if(y<=2032){
  const legado=sIss+sIcms;
  return 'Em '+y+', o município opera em regime híbrido: os tributos antigos (ISS e ICMS) já recuaram para '+pct(legado,0)+' da arrecadação de '+totalFmt+', enquanto o IBS no destino ('+pct(sDestino,0)+') e os mecanismos de transição ('+pct(sAmort,0)+') assumem peso crescente.';
 }
 if(y<=2077){
  if(sAmort>=0.38){
   const nomesAmort=sPay>0.005?'o Fundo de Transição e o Seguro-Receita juntos concentram ':'o Fundo de Transição concentra ';
   return 'Em '+y+', '+nomesAmort+pct(sAmort,0)+' da receita de '+totalFmt+' do município, amortecendo a extinção do ISS e do ICMS e dando tempo para o ajuste fiscal. O IBS no destino responde por '+pct(sDestino,0)+' ('+pct(sMun,0)+' municipal e '+pct(sEst,0)+' da cota estadual).';
  }
  return 'Em '+y+', a extinção definitiva do ISS e ICMS consolida a transição para o IBS. A receita de '+totalFmt+' passa a ser sustentada principalmente pelo consumo no destino ('+pct(sDestino,0)+', somando IBS municipal e cota estadual)'+(sAmort>0.005?', complementada por '+pct(sAmort,0)+' dos mecanismos de transição':'')+'.';
 }
 if(y<=2096){
  return 'Em '+y+', o Fundo de Transição de 50 anos já foi encerrado. A receita de '+totalFmt+' depende quase integralmente da arrecadação no destino ('+pct(sDestino,0)+')'+(sPay>0.005?', com complemento residual de '+pct(sPay,0)+' do Seguro-Receita':'')+'.';
 }
 return 'Em '+y+', o sistema do IBS opera em regime pleno e definitivo, sem mecanismos transitórios: 100% da receita de '+totalFmt+' refletem o IBS municipal ('+pct(sMun,0)+') e a cota-parte estadual baseada no IPM-IBS ('+pct(sEst,0)+').';
}
function calcularNarrativaSeguro(){
 if(!model)return null;
 const somaAtual=model.years.reduce((s,z)=>s+(z.pay||0),0);
 const anosComSeguro=model.years.filter(z=>(z.pay||0)>0.005);
 const primeiroAno=anosComSeguro[0]?.y??null;
 const ultimoAno=anosComSeguro.at(-1)?.y??null;
 const anoFila=el('anoIndicadores')?.value||el('ano')?.value||'2032';
 const posTxt=el('pos')?.textContent?.trim()||'—';
 const valPorCem=el('valorPorCem')?.textContent?.trim()||'';
 const unid=unidadeDaSerie(model.cenario);
 const aciona=somaAtual>0.01;
 const titulo=aciona
  ?municipio.nome+' aciona o Seguro-Receita em '+anosComSeguro.length+' exercício'+(anosComSeguro.length>1?'s':'')+' da transição.'
  :municipio.nome+' não depende do Seguro-Receita no cenário atual.';
 const texto=aciona
  ?'Entre '+primeiroAno+' e '+ultimoAno+', o Seguro-Receita (reserva de 5% do IBS para entes com maior perda relativa) projeta repasses acumulados de R$ '+nf(somaAtual,2)+' mi ('+unid+'). Em '+anoFila+', o município aparece na '+posTxt+' posição da fila nacional'+(valPorCem?' ('+valPorCem+'/mês de IBS para cada R$ 100 da referência)':'')+'.'
  :'No cenário '+nomePresetAtivo()+', a arrecadação própria de IBS e o Fundo de Transição mantêm a razão de '+municipio.nome+' acima do corte da fila nacional'+(posTxt!=='—'?' (posição '+posTxt+' em '+anoFila+')':'')+', dispensando complementação do Seguro-Receita entre 2029 e 2096.';
 return {aciona,somaAtual,somaTxt:'R$ '+nf(somaAtual,2)+' mi',anoFila,posTxt,valPorCem,titulo,texto,anosCount:anosComSeguro.length};
}
function serieReceitaExibida(limite,inicio=anoInicialExibicao){
 return model.annual.filter(linha=>linha.y>=inicio&&linha.y<=limite);
}
function completarHistoricoDoGrafico(linha){
  if(linha.y>=2028)return linha;
  return {...linha,
   somaSimulada:linha.somaSimulada??linha.bruto,
   issIntegral:linha.issIntegral??linha.iss,
   icmsIntegral:linha.icmsIntegral??linha.icms
  };
}
function anteriorNaSerieExibida(indice,serie){
 return serie[indice-1]??model.annual.find(linha=>linha.y===serie[indice].y-1)??model.referencia2014;
}
function criarGraficoReceita(){
 const svg=el('linhasReceita'),legenda=el('seriesGrafico');
 const comparativas=[
  ['somaSimulada','Total sem reforma'],
  ['issIntegral','ISS'],
  ['icmsIntegral','ICMS cota-parte bruta']
 ];
 const comReforma=[
  ['bruto','Total com reforma'],
  ['iss','ISS'],
  ['icms','ICMS cota-parte bruta'],
  ['hist','Transição'],
  ['ibsMunicipal','IBS Municipal'],
  ['cotaEstadual','IBS cota-parte bruta'],
  ['pay','Seguro Receita']
 ];
 const camposGrafico=[...comReforma,...comparativas];
 const T_SER=window.HF_THEME?.series||{};
 const cores={
  icms:T_SER.icms||'#8C5029',
  iss:T_SER.iss||'#B3822F',
  hist:T_SER.hist||'#465E7A',
  ibsMunicipal:T_SER.ibsMunicipal||'#116358',
  cotaEstadual:T_SER.cotaEstadual||'#3B749B',
  pay:T_SER.pay||'#942A2A',
  bruto:T_SER.bruto||'#0F2942',
  issIntegral:T_SER.issIntegral||'#B3822F',
  icmsIntegral:T_SER.icmsIntegral||'#8C5029',
  somaSimulada:T_SER.somaSimulada||'#5E6E82'
 };
 const coresRotulo={
  icms:'#8C5029',
  iss:'#5E6E82',
  hist:'#2D7A5E',
  ibsMunicipal:'#1D4ED8',
  cotaEstadual:'#3B749B',
  pay:'#942A2A',
  somaSimulada:'#5E6E82'
 };
 const SERIES_SEM_REFORMA=new Set(['somaSimulada','issIntegral','icmsIntegral']);
 const CAMADAS_PILHA=['icms','iss','hist','ibsMunicipal','cotaEstadual','pay'];
 const CAMADAS_PILHA_SET=new Set(CAMADAS_PILHA);
 const limiteSemReforma=()=>model?.cenario?.categoria==='base'?anoFinal:2033;
 const camadasAtivasPilha=()=>{
  const marcadas=CAMADAS_PILHA.filter(c=>visiveis.has(c));
  if(marcadas.length)return marcadas;
  return visiveis.has('bruto')?CAMADAS_PILHA:[];
 };
 function calcularPilha(camadas){
  const n=serie.length;
  const valido=new Array(n).fill(false);
  const basePorCampo={},topoPorCampo={};
  for(const c of camadas){
   basePorCampo[c]=new Array(n).fill(0);
   topoPorCampo[c]=new Array(n).fill(0);
  }
  const topoTotal=new Array(n).fill(null);
  if(!camadas.length)return {valido,basePorCampo,topoPorCampo,topoTotal};
  const usaTodasComBruto=camadas.length===CAMADAS_PILHA.length&&visiveis.has('bruto');
  for(let i=0;i<n;i++){
   const ok=usaTodasComBruto
    ?Number.isFinite(valorNoEixo(i,'bruto'))
    :camadas.some(c=>Number.isFinite(valorNoEixo(i,c)));
   valido[i]=ok;
   if(!ok)continue;
   let acum=0;
   for(const c of camadas){
    const v=valorNoEixo(i,c);
    const add=Number.isFinite(v)&&v>0?v:0;
    basePorCampo[c][i]=acum;
    acum+=add;
    topoPorCampo[c][i]=acum;
   }
   topoTotal[i]=acum;
  }
  return {valido,basePorCampo,topoPorCampo,topoTotal};
 }
 const cenarios=[comReforma[0],comparativas[0]];
 const visiveis=new Set(cenarios.map(([campo])=>campo));
 const horizonte=el('horizonteGrafico');
 for(const optAno of [2033,2040,2060,2080,2100]){
  if(horizonte&&!Array.from(horizonte.options).some(o=>Number(o.value)===optAno)){
   const op=new Option('Até '+optAno,String(optAno));
   const prox=Array.from(horizonte.options).find(o=>Number(o.value)>optAno);
   horizonte.insertBefore(op,prox||null);
  }
 }
 let serie=[],ano=2033,largura=0,minimoY=0,maximoY=1;
 const valorNoEixo=(indice,campo)=>{
  const linha=serie[indice];
  if(!linha)return null;
  if(SERIES_SEM_REFORMA.has(campo)&&linha.y>limiteSemReforma())return null;
  return converterValorMetrica(linha[campo],linha.y);
 };
 let esquerda=40;
 const topo=16,fundo=262,altura=296;
 const margemDireita=()=>18;
 const nomesDiretos={
  icms:'ICMS cota-parte',
  iss:'ISS',
  hist:'Transição',
  ibsMunicipal:'IBS Municipal',
  cotaEstadual:'IBS cota-parte',
  pay:'Seguro-Receita',
  somaSimulada:'Sem reforma'
 };
 const nomesDiretosCurtos={
  icms:'ICMS',
  iss:'ISS',
  hist:'Transição',
  ibsMunicipal:'IBS Mun.',
  cotaEstadual:'IBS est.',
  pay:'Seguro',
  somaSimulada:'Sem reforma'
 };
 const x=anoRef=>serie.length>1?esquerda+(anoRef-serie[0].y)*(largura-esquerda-margemDireita())/(serie.at(-1).y-serie[0].y):esquerda;
 const y=valor=>fundo-(valor-minimoY)/(maximoY-minimoY)*(fundo-topo);
 const opcoes=campos=>campos.map(([campo,nome])=>
  '<label style="--cor:'+cores[campo]+'"><input type="checkbox" value="'+campo+'" '+(visiveis.has(campo)?'checked':'')+'>'+nome+'</label>').join('');
 if(legenda)legenda.innerHTML=opcoes(comReforma);
 if(el('seriesComparacao'))el('seriesComparacao').innerHTML=opcoes(comparativas);
 const seletorAno=el('projAno');
 const parcelas=[
  ['iss','ISS'],['icms','Cota-parte do ICMS'],['hist','Fundo de Transição'],
  ['ibsMunicipal','IBS Municipal'],['cotaEstadual','Cota-parte IBS Estadual'],['pay','Seguro-Receita']
 ];
 const dinheiro=valor=>formatarMoedaProj(valor,false);
 const corBrutoAtiva=()=>ultimoDiagnosticoProj?.ehQueda?'#942A2A':'#2D7A5E';

 function atualizarResumo(linha){
  const com=converterValorMetrica(linha.bruto,linha.y),sem=converterValorMetrica(linha.somaSimulada,linha.y);
  const diferenca=Number.isFinite(com)&&Number.isFinite(sem)?com-sem:null;
  const taxa=Number.isFinite(diferenca)&&sem!==0?diferenca/sem:null;
  const sinal=taxa==null||Math.abs(taxa)<.00005?'':taxa<0?'−':'+';
  seletorAno.value=String(linha.y);
  const percentual=el('projPercentual');
  percentual.textContent=taxa==null?'—':sinal+pct(Math.abs(taxa));
  percentual.dataset.sinal=sinal==='−'?'queda':sinal==='+'?'alta':'';
  const limiarZero=hfProjState.escala==='percapita'?0.01:0.005;
  el('projMontante').textContent=diferenca==null?'Comparação indisponível':Math.abs(diferenca)<limiarZero?'Mesma receita nos dois cenários':formatarMoedaProj(Math.abs(diferenca),true)+' '+(diferenca<0?'a menos':'a mais');
  el('projCom').textContent=dinheiro(com);
  el('projSem').textContent=dinheiro(sem);
  el('projTituloComp').textContent='Composição da receita em '+linha.y;
  const itens=parcelas
   .map(([campo,nome])=>({campo,nome,cor:cores[campo],val:converterValorMetrica(linha[campo],linha.y)}))
   .filter(it=>Number.isFinite(it.val)&&it.val!==0)
   .sort((a,b)=>b.val-a.val);
  const proporcao=Number.isFinite(com)&&com>0;
  const barra=el('projFaixa');
  barra.hidden=!proporcao||!itens.length||itens.some(it=>it.val<0);
  barra.innerHTML=barra.hidden?'':itens.map(it=>'<span style="--cor:'+it.cor+';width:'+100*it.val/com+'%"></span>').join('');
  el('projParcelas').innerHTML=itens.map(it=>'<div style="--cor:'+it.cor+'"><dt>'+it.nome+'</dt><dd><b>'+dinheiro(it.val)+'</b>'+(proporcao?'<small>'+pct(it.val/com)+'</small>':'')+'</dd></div>').join('')||
   '<div>'+(com===0?'Receita total igual a zero.':'Composição indisponível para este ano.')+'</div>';
  ultimaComposicaoProj={
   ano:linha.y,
   total:com,
   totalFmt:dinheiro(com),
   semReforma:sem,
   diferenca,
   taxa,
   sinal,
   narrativa:calcularNarrativaComposicao(linha,itens,com),
   itens:itens.map(it=>({...it,valFmt:dinheiro(it.val),share:proporcao?it.val/com:0}))
  };
 }

 // Faixa sombreada inteligente entre Com Reforma e Sem Reforma (verde menta no ganho, rosa suave na perda)
 function faixaEntreCenarios(primeiroProjetado){
  if(!visiveis.has('bruto')||!visiveis.has('somaSimulada'))return '';
  const limSem=limiteSemReforma();
  const validos=serie.filter(p=>p.y>=primeiroProjetado&&p.y<=limSem).map(p=>({
   y:p.y,
   b:converterValorMetrica(p.bruto,p.y),
   s:converterValorMetrica(p.somaSimulada,p.y)
  })).filter(p=>Number.isFinite(p.b)&&Number.isFinite(p.s));
  if(validos.length<2)return '';
  const out=[];
  for(let i=0;i<validos.length-1;i++){
   const p0=validos[i],p1=validos[i+1];
   const d0=p0.b-p0.s,d1=p1.b-p1.s;
   const x0=x(p0.y),x1=x(p1.y),yb0=y(p0.b),ys0=y(p0.s),yb1=y(p1.b),ys1=y(p1.s);
   if((d0>=0&&d1>=0)||(d0<=0&&d1<=0)){
    const cor=(d0+d1)<0?'#FBF1F1':'#EDF6F2';
    out.push('<polygon data-faixa="cenarios" points="'+x0.toFixed(1)+','+yb0.toFixed(1)+' '+x1.toFixed(1)+','+yb1.toFixed(1)+' '+x1.toFixed(1)+','+ys1.toFixed(1)+' '+x0.toFixed(1)+','+ys0.toFixed(1)+'" fill="'+cor+'" fill-opacity="0.72"/>');
   }else{
    const t=Math.abs(d0)/(Math.abs(d0)+Math.abs(d1));
    const xc=x0+t*(x1-x0),yc=yb0+t*(yb1-yb0);
    const cor0=d0<0?'#FBF1F1':'#EDF6F2',cor1=d1<0?'#FBF1F1':'#EDF6F2';
    out.push('<polygon data-faixa="cenarios" points="'+x0.toFixed(1)+','+yb0.toFixed(1)+' '+xc.toFixed(1)+','+yc.toFixed(1)+' '+x0.toFixed(1)+','+ys0.toFixed(1)+'" fill="'+cor0+'" fill-opacity="0.72"/>');
    out.push('<polygon data-faixa="cenarios" points="'+xc.toFixed(1)+','+yc.toFixed(1)+' '+x1.toFixed(1)+','+yb1.toFixed(1)+' '+x1.toFixed(1)+','+ys1.toFixed(1)+'" fill="'+cor1+'" fill-opacity="0.72"/>');
   }
  }
  return out.join('');
 }

 let ultimasSeriesVisiveis=[];
 function emitirAtualizacao(linha,seriesVisiveis=ultimasSeriesVisiveis){
  ultimasSeriesVisiveis=Array.isArray(seriesVisiveis)?seriesVisiveis:[];
  const ini=serie.length?serie[0].y:hfProjState.anoInicio;
  const fim=serie.length?serie.at(-1).y:hfProjState.anoFim;
  ultimoDiagnosticoProj=calcularDiagnosticoExecutivo(Math.max(2028,ini),fim);
  ultimaNarrativaSeguro=calcularNarrativaSeguro();
  window.dispatchEvent(new CustomEvent('hf:projecao-atualizada',{
   detail:{
    categoria:hfProjState.categoria,
    baseDestino:model?.cenario?.baseDestino||baseDestinoAtiva(),
    temPesosConsumo:temPesosConsumo(),
    origemPesosConsumo,
    metaPesosConsumo:pesosConsumo?._meta_recalibracao||null,
    ano,
    linha,
    seriesVisiveis:ultimasSeriesVisiveis,
    inicio:ini,
    fim,
    diagnostico:ultimoDiagnosticoProj,
    composicao:ultimaComposicaoProj,
    seguro:ultimaNarrativaSeguro,
    alterados:contarParametrosAlterados(model?.cenario),
    siconfi:obterStatusSiconfi(),
    preset:nomePresetAtivo(),
    modoValor:hfProjState.modoValor,
    escala:hfProjState.escala,
    metrica:hfProjState.metrica,
    horizonteModo:hfProjState.horizonteModo
   }
  }));
 }

 function mostrarAno(novoAno){
  ano=novoAno;
  svg.dataset.ano=String(ano);
  const indice=serie.findIndex(z=>z.y===ano);
  if(indice<0)return;
  const linha=serie[indice],anterior=completarHistoricoDoGrafico(anteriorNaSerieExibida(indice,serie));
  const campos=[...cenarios,...camposGrafico.filter(([campo])=>!cenarios.some(([k])=>k===campo))].filter(([campo])=>visiveis.has(campo));
  const camadas=camadasAtivasPilha();
  const ini=serie.length?serie[0].y:hfProjState.anoInicio;
  const fim=serie.length?serie.at(-1).y:hfProjState.anoFim;
  ultimoDiagnosticoProj=calcularDiagnosticoExecutivo(Math.max(2028,ini),fim);
  atualizarResumo(linha);
  const unidTxt=hfProjState.escala==='percapita'?'R$/hab '+unidadeDaSerie(model.cenario):'R$ milhões '+unidadeDaSerie(model.cenario);
  el('resumoAnoGrafico').textContent=ano+' · '+linha.situacao+' · '+unidTxt+' e variação sobre '+anterior.y;
  const valBrutoAtual=valorNoEixo(indice,'bruto');
  const seriesVisiveis=[];
  const adicionarItem=(campo,nome,ehCamada)=>{
   const cor=campo==='bruto'?'#0F2942':campo==='somaSimulada'?'#5E6E82':cores[campo];
   const val=valorNoEixo(indice,campo);
   const valAnt=(SERIES_SEM_REFORMA.has(campo)&&anterior.y>limiteSemReforma())?null:converterValorMetrica(anterior[campo],anterior.y);
   const share=ehCamada&&Number.isFinite(valBrutoAtual)&&valBrutoAtual>0&&Number.isFinite(val)?val/valBrutoAtual:null;
   seriesVisiveis.push({campo,nome,cor,valor:val,valorFmt:dinheiro(val),anterior:valAnt,delta:variacaoAnual(val,valAnt),ehCamada,share});
  };
  if(visiveis.has('bruto'))adicionarItem('bruto',comReforma[0][1],false);
  for(const c of camadas.slice().reverse()){
   const def=comReforma.find(([k])=>k===c);
   if(!def)continue;
   const val=valorNoEixo(indice,c);
   if(Number.isFinite(val)&&(val>0.0005||visiveis.has(c)))adicionarItem(c,def[1],true);
  }
  for(const [campo,nome] of campos){
   if(SERIES_SEM_REFORMA.has(campo))adicionarItem(campo,nome,false);
  }
  const itensValores=seriesVisiveis.map(it=>
   '<div style="--cor:'+it.cor+'"><dt>'+it.nome+'</dt><dd>'+valorComVariacao(it.valor,it.anterior,it.campo==='pay')+'</dd></div>');
  el('valoresGrafico').innerHTML=itensValores.join('');
  emitirAtualizacao(linha,seriesVisiveis);
  const cursor=el('cursorGrafico');
  if(!cursor)return;
  const pos=x(ano);
  const circulos=[];
  if(visiveis.has('bruto')&&Number.isFinite(valBrutoAtual)){
   circulos.push('<circle cx="'+pos+'" cy="'+y(valBrutoAtual)+'" r="4" fill="#0F2942" stroke="#FFFFFF" stroke-width="1.8"/>');
  }else if(camadas.length){
   const pilhaCursor=calcularPilha(camadas);
   if(Number.isFinite(pilhaCursor.topoTotal[indice])){
    circulos.push('<circle cx="'+pos+'" cy="'+y(pilhaCursor.topoTotal[indice])+'" r="4" fill="#0F2942" stroke="#FFFFFF" stroke-width="1.8"/>');
   }
  }
  for(const [campo] of campos){
   if(!SERIES_SEM_REFORMA.has(campo))continue;
   const v=valorNoEixo(indice,campo);
   if(Number.isFinite(v)){
    circulos.push('<circle cx="'+pos+'" cy="'+y(v)+'" r="3.8" fill="'+(campo==='somaSimulada'?'#5E6E82':cores[campo])+'" stroke="#FFFFFF" stroke-width="1.6"/>');
   }
  }
  cursor.innerHTML='<line x1="'+pos+'" x2="'+pos+'" y1="'+topo+'" y2="'+fundo+'" stroke="#0F2942" stroke-opacity="0.42" stroke-width="1.1" stroke-dasharray="3 3"/>'+circulos.join('');
 }

 function desenhar(){
  if(!serie.length)return;
  largura=svg.clientWidth;
  if(!largura){
   mostrarAno(ano);
   return;
  }
  const ini=serie[0].y,fimAno=serie.at(-1).y;
  ultimoDiagnosticoProj=calcularDiagnosticoExecutivo(Math.max(2028,ini),fimAno);
  svg.setAttribute('viewBox','0 0 '+largura+' '+altura);
  const campos=camposGrafico.filter(([campo])=>visiveis.has(campo));
  if(!campos.length){
   svg.innerHTML='<text x="50%" y="50%" text-anchor="middle" fill="#5E6E82">Selecione uma receita para exibir a série.</text>';
   mostrarAno(ano);
   return;
  }
  const camadas=camadasAtivasPilha();
  const pilha=calcularPilha(camadas);
  const valores=[
   ...campos.flatMap(([campo])=>serie.map((_,i)=>valorNoEixo(i,campo))),
   ...pilha.topoTotal
  ].filter(Number.isFinite);
  const minimo=Math.min(0,...valores),maximo=Math.max(0,...valores);
  const passoBruto=(maximo-minimo||1)/4;
  const ordem=10**Math.floor(Math.log10(passoBruto));
  const escalaY=([1,2,2.5,5,10].find(n=>n*ordem>=passoBruto)??10)*ordem;
  minimoY=Math.floor(minimo/escalaY)*escalaY;
  maximoY=Math.max(minimoY+escalaY,Math.ceil(maximo/escalaY)*escalaY);
  // Reservar a margem para o maior rótulo sem reduzir a fonte do eixo.
  const marcasY=[];
  esquerda=40;
  for(let marca=Math.round(minimoY/escalaY);marca<=Math.round(maximoY/escalaY);marca++){
   const v=marca*escalaY;
   const rotulo=nf(v,Number.isInteger(v)?0:Math.min(6,Math.max(1,1-Math.floor(Math.log10(escalaY)))));
   esquerda=Math.max(esquerda,rotulo.length*8+8);
   marcasY.push({v,rotulo});
  }
  const primeiro=serie[0].y,ultimo=serie.at(-1).y;
  const ultimoReal=serie.filter(z=>z.situacao!=='Projetado').at(-1)?.y??primeiro-1;
  const divisao=Math.max(esquerda,Math.min(x(ultimo),x(ultimoReal+.5))),fim=x(ultimo);

  // Gradientes verticais translúcidos (@editorial_fiscal) sob as curvas empilhadas
  const opacidadeCamada=window.HF_THEME?.areaOpacity||{
   icms:[0.42,0.22],
   iss:[0.52,0.26],
   hist:[0.36,0.16],
   ibsMunicipal:[0.38,0.18],
   cotaEstadual:[0.34,0.16],
   pay:[0.52,0.24]
  };
  const defsGrad=CAMADAS_PILHA.map(campo=>{
   const [opTop,opBot]=opacidadeCamada[campo]||[0.36,0.16];
   return '<linearGradient id="hfEdGrad_'+campo+'" x1="0" y1="0" x2="0" y2="1">'+
    '<stop offset="0%" stop-color="'+cores[campo]+'" stop-opacity="'+opTop+'"/>'+
    '<stop offset="100%" stop-color="'+cores[campo]+'" stop-opacity="'+opBot+'"/>'+
   '</linearGradient>';
  }).join('');

  const partes=['<defs>'+defsGrad+'</defs>'];
  // Fundo 100% branco com divisória vertical sutil entre realizado e projeção
  if(ultimoReal>=primeiro&&divisao>esquerda+2){
   partes.push(
    '<line x1="'+divisao.toFixed(1)+'" x2="'+divisao.toFixed(1)+'" y1="'+topo+'" y2="'+fundo+'" stroke="#0F2942" stroke-opacity="0.22" stroke-width="1" stroke-dasharray="3 3"/>'
   );
   if(divisao-esquerda>=50){
    partes.push('<text class="hf-ed-axis-tag" x="'+(esquerda+6)+'" y="'+(topo+10)+'" font-size="8.5" font-weight="700" letter-spacing="0.06em" fill="#5E6E82">REALIZADO</text>');
   }
   if(fim-divisao>=60){
    partes.push('<text class="hf-ed-axis-tag" x="'+(divisao+6).toFixed(1)+'" y="'+(topo+10)+'" font-size="8.5" font-weight="700" letter-spacing="0.06em" fill="#116358">PROJEÇÃO</text>');
   }
  }
  // Grade horizontal
  for(const {v,rotulo} of marcasY){
   const pos=y(v),ehBase=v===minimoY;
   partes.push(
    '<line x1="'+esquerda+'" x2="'+fim+'" y1="'+pos.toFixed(1)+'" y2="'+pos.toFixed(1)+'" stroke="'+(ehBase?'#0F2942':'#DCE4EB')+'" stroke-opacity="'+(ehBase?'0.32':'0.75')+'" stroke-width="'+(ehBase?'1.2':'0.9')+'"'+(ehBase?'':' stroke-dasharray="2 3"')+'/>',
    '<text data-hf-axis="y" class="hf-ed-axis-tick" x="'+(esquerda-6)+'" y="'+(pos+3.5).toFixed(1)+'" text-anchor="end" font-size="10" font-weight="400" fill="#5E6E82">'+rotulo+'</text>'
   );
  }

  // Áreas empilhadas por receita com preenchimentos translúcidos (@editorial_fiscal)
  const camadasPresentes=new Set();
  const limiarLegenda=Math.max(0.05,(maximoY-minimoY)*0.002);
  if(camadas.length){
   const runs=[];
   let runIni=-1;
   for(let i=0;i<=serie.length;i++){
    if(i<serie.length&&pilha.valido[i]){
     if(runIni<0)runIni=i;
    }else if(runIni>=0){
     if(i-runIni>=2)runs.push([runIni,i-1]);
     runIni=-1;
    }
   }
   for(const [rIni,rFim] of runs){
    for(const campo of camadas){
     let maxEsp=0;
     for(let i=rIni;i<=rFim;i++){
      const esp=pilha.topoPorCampo[campo][i]-pilha.basePorCampo[campo][i];
      if(esp>maxEsp)maxEsp=esp;
     }
     if(maxEsp<=1e-6)continue;
     if(maxEsp>=limiarLegenda)camadasPresentes.add(campo);
     const ptsTop=[],ptsBot=[];
     for(let i=rIni;i<=rFim;i++){
      ptsTop.push(x(serie[i].y).toFixed(1)+','+y(pilha.topoPorCampo[campo][i]).toFixed(1));
     }
     for(let i=rFim;i>=rIni;i--){
      ptsBot.push(x(serie[i].y).toFixed(1)+','+y(pilha.basePorCampo[campo][i]).toFixed(1));
     }
     partes.push(
      '<polygon data-area-serie="'+campo+'" points="'+ptsTop.concat(ptsBot).join(' ')+
      '" fill="url(#hfEdGrad_'+campo+')" stroke="'+cores[campo]+'" stroke-opacity="0.45" stroke-width="0.9" stroke-linejoin="round"/>'
     );
    }
   }
  }

  // Marcos regulatórios verticais sutis (2027, 2029, 2033, 2078)
  const marcosVisiveis=[];
  let ultimoMarcoX=-Infinity;
  for(const m of MARCOS_REGULATORIOS_PROJ){
   if(m.y<=primeiro||m.y>ultimo||m.y===2096)continue;
   const mx=x(m.y);
   const eh33=m.y===2033;
   partes.push('<line data-marco="'+m.y+'" x1="'+mx.toFixed(1)+'" x2="'+mx.toFixed(1)+'" y1="'+topo+'" y2="'+fundo+'" stroke="#0F2942" stroke-opacity="'+(eh33?'0.34':'0.16')+'" stroke-width="'+(eh33?'1.2':'0.95')+'" stroke-dasharray="3 3"/>');
   const espacoMin=largura<480?56:68;
   if(mx-ultimoMarcoX>=espacoMin||eh33){
    if(eh33&&marcosVisiveis.length&&mx-marcosVisiveis.at(-1).mx<espacoMin){
     marcosVisiveis.pop();
    }
    marcosVisiveis.push({...m,mx});
    ultimoMarcoX=mx;
   }
  }

  // Eixo X. As siglas identificam os marcos regulatórios, separados dos anos.
  if(ultimo<=2033&&marcosVisiveis.length){
   const ancoras=[{y:primeiro,sigla:''}];
   if(primeiro<=2020&&marcosVisiveis[0].y>=2027&&(x(2023)-x(primeiro)>=52)&&(x(marcosVisiveis[0].y)-x(2023)>=44)){
    ancoras.push({y:2023,sigla:''});
   }
   ancoras.push(...marcosVisiveis);
   for(const a of ancoras){
    const ax=x(a.y);
    const anchor=fim-ax<24?'end':ax-esquerda<16?'start':'middle';
    partes.push('<text data-hf-axis="x" class="hf-ed-axis-tick" x="'+ax.toFixed(1)+'" y="'+(fundo+14)+'" text-anchor="'+anchor+'" font-size="10" font-weight="400" fill="'+(a.sigla?'#0F2942':'#5E6E82')+'">'+a.y+'</text>');
    if(a.sigla){
     partes.push('<text class="hf-ed-axis-sub" x="'+ax.toFixed(1)+'" y="'+(fundo+26)+'" text-anchor="'+anchor+'" font-size="10" font-weight="400" fill="#5E6E82">'+a.sigla+'</text>');
    }
   }
  }else{
   const espaco=largura<450?44:54;
   const intervalo=[2,5,10,20,50].find(p=>x(primeiro+p)-x(primeiro)>=espaco)??50;
   const marcas=[primeiro];
   for(let a=Math.ceil((primeiro+1)/intervalo)*intervalo;a<ultimo;a+=intervalo)if(x(a)-esquerda>=38&&fim-x(a)>=espaco)marcas.push(a);
   marcas.push(ultimo);
   for(const a of marcas){
    partes.push('<text data-hf-axis="x" class="hf-ed-axis-tick" x="'+x(a).toFixed(1)+'" y="'+(fundo+14)+'" text-anchor="middle" font-size="10" font-weight="400" fill="'+(a===ultimo?'#0F2942':'#5E6E82')+'">'+a+'</text>');
   }
   for(const m of marcosVisiveis){
    const anchor=fim-m.mx<34?'end':(m.mx-esquerda<34?'start':'middle');
    partes.push('<text class="hf-ed-axis-sub" x="'+m.mx.toFixed(1)+'" y="'+(topo-5)+'" text-anchor="'+anchor+'" font-size="10" font-weight="600" fill="'+(m.y===2033?'#0F2942':'#5E6E82')+'">'+m.y+' · '+m.sigla+'</text>');
   }
  }

  // Regras @editorial_fiscal para linhas: sólidas para realizados, tracejadas para projeções
  const curvasLinha=campos.filter(([campo])=>!CAMADAS_PILHA_SET.has(campo));
  for(const [campo] of curvasLinha.slice().sort(([a],[b])=>Number(a==='somaSimulada')-Number(b==='somaSimulada'))){
   for(const projecao of [false,true]){
    if(campo==='somaSimulada'&&!projecao&&visiveis.has('bruto'))continue;
    const pontos=[];
    let iniciar=true;
    serie.forEach((z,i)=>{
     const valor=valorNoEixo(i,campo);
     if(valor==null||(projecao?z.y<ultimoReal:z.y>ultimoReal)){iniciar=true;return}
     pontos.push((iniciar?'M':'L')+x(z.y).toFixed(2)+' '+y(valor).toFixed(2));
     iniciar=false;
    });
    if(!pontos.length)continue;
    const caminho=pontos.join(' ');
    if(campo==='somaSimulada'){
     partes.push('<path d="'+caminho+'" fill="none" stroke="#FFFFFF" stroke-opacity="0.90" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"/>');
     partes.push('<path data-serie="'+campo+'" d="'+caminho+'" fill="none" stroke="#5E6E82" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="4 3.5"/>');
    }else if(campo==='bruto'){
     const dashProj=projecao?' stroke-dasharray="6 3.5"':'';
     partes.push('<path data-serie="'+campo+'" d="'+caminho+'" fill="none" stroke="#0F2942" stroke-opacity="'+(projecao?'0.92':'0.96')+'" stroke-width="'+(projecao?'2.0':'2.1')+'" stroke-linejoin="round" stroke-linecap="round"'+dashProj+'/>');
    }else{
     const estilo=(projecao||campo.endsWith('Integral'))?'stroke-dasharray="3 3.5" stroke-linecap="round"':'';
     partes.push('<path data-serie="'+campo+'" d="'+caminho+'" fill="none" stroke="'+cores[campo]+'" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" '+estilo+'/>');
    }
   }
  }

  // Pontos de destaque finais planos
  const ultimoIdx=serie.length-1;
  const limSemDot=limiteSemReforma();
  const anoSemAlvo=Math.min(ultimo,limSemDot);
  const idxSemFim=serie.findIndex(z=>z.y===anoSemAlvo);
  if(visiveis.has('bruto')){
   const vbFim=valorNoEixo(ultimoIdx,'bruto');
   if(Number.isFinite(vbFim)){
    partes.push('<circle cx="'+fim.toFixed(1)+'" cy="'+y(vbFim).toFixed(1)+'" r="3.8" fill="#0F2942" stroke="#FFFFFF" stroke-width="1.6"/>');
   }
  }
  if(visiveis.has('somaSimulada')&&idxSemFim>=0){
   const vsFim=valorNoEixo(idxSemFim,'somaSimulada');
   if(Number.isFinite(vsFim)){
    partes.push('<circle cx="'+x(anoSemAlvo).toFixed(1)+'" cy="'+y(vsFim).toFixed(1)+'" r="3.6" fill="#5E6E82" stroke="#FFFFFF" stroke-width="1.6"/>');
   }
  }

  // Sem legendas no topo nem rótulos laterais (detalhamento completo no tooltip)
  svg.innerHTML=partes.join('')+'<g id="cursorGrafico"></g>';
  mostrarAno(ano);
 }

 function consultarPonto(evento){
  if(!serie.length||!visiveis.size||!largura)return;
  const caixa=svg.getBoundingClientRect();
  const frac=((evento.clientX-caixa.left)*largura/caixa.width-esquerda)/(largura-esquerda-margemDireita());
  const indice=Math.round(Math.min(1,Math.max(0,frac))*(serie.length-1));
  if(serie[indice].y!==ano)mostrarAno(serie[indice].y);
 }
 svg.onpointermove=e=>{if(e.pointerType!=='touch')consultarPonto(e)};
 svg.onclick=consultarPonto;
 seletorAno.onchange=()=>mostrarAno(Number(seletorAno.value));
 const aoAlternarSerie=e=>{
  if(e.target.checked)visiveis.add(e.target.value);else visiveis.delete(e.target.value);
  desenhar();
 };
 if(el('projLegenda'))el('projLegenda').onchange=aoAlternarSerie;
 if(legenda)legenda.onchange=aoAlternarSerie;
 if(el('seriesComparacao'))el('seriesComparacao').onchange=aoAlternarSerie;
 svg.onkeydown=e=>{
  if(!serie.length||!['ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();
  mostrarAno(Math.max(serie[0].y,Math.min(serie.at(-1).y,ano+(e.key==='ArrowLeft'?-1:1))));
 };
 if(typeof ResizeObserver==='function')new ResizeObserver(()=>{
  if(svg.clientWidth!==largura)requestAnimationFrame(()=>{
   if(svg.clientWidth>0&&svg.clientWidth!==largura)desenhar();
  });
 }).observe(svg);
 else window.addEventListener('resize',desenhar);
 function normalizarAnoHorizonte(modo){
  const m=String(modo??'2033');
  if(m==='mandato')return 2033;
  if(m==='medio')return 2060;
  if(m==='longo')return anoFinal;
  const n=Number(m);
  return Number.isFinite(n)&&n>=2026&&n<=anoFinal?Math.round(n):2033;
 }
 function aplicarHorizonte(){
  const inicio=anoInicialExibicao;
  const ultimo=normalizarAnoHorizonte(hfProjState.horizonteModo||hfProjState.anoFim||horizonte?.value||2033);
  hfProjState.horizonteModo=String(ultimo);
  hfProjState.anoInicio=inicio;
  hfProjState.anoFim=ultimo;
  if(horizonte&&Number(horizonte.value)!==ultimo){
   if(Array.from(horizonte.options).some(o=>Number(o.value)===ultimo))horizonte.value=String(ultimo);
  }
  serie=serieReceitaExibida(ultimo,inicio).map(completarHistoricoDoGrafico);
  seletorAno.replaceChildren(...serie.map(p=>new Option(String(p.y),String(p.y))));
  ano=Math.max(serie[0].y,Math.min(ano,ultimo));
  svg.setAttribute('aria-label','Área empilhada de receita de ' + municipio.nome + ' de '+serie[0].y+' a '+ultimo+'. ');
  desenhar();
 }
 horizonte.onchange=()=>{
  const v=normalizarAnoHorizonte(horizonte.value);
  hfProjState.horizonteModo=String(v);
  hfProjState.anoFim=v;
  ano=v;
  aplicarHorizonte();
 };
 window.hfProjApi={
  setCategoria(cat,opts={}){
   if(cat!=='base'&&cat!=='projetado')return;
   const anterior=hfProjState.categoria;
   const mudou=anterior!==cat;
   if(!mudou&&!opts.force)return;
   hfProjState.categoria=cat;
   hfProjState.metricaProjetado=hfProjState.metrica;
   el('modoValores').value=hfProjState.modoValor==='nominal'?'nominal':'real';
   if(mudou){
    if(!redraw()){
     hfProjState.categoria=anterior;
     return;
    }
   }else{
    if(typeof hfFlow!=='undefined')hfFlow.invalidarEAtualizarVisiveis();
    else{
     atualizarGraficoReceita();
     if(typeof comparador!=='undefined')comparador.atualizar();
    }
   }
  },
  setHorizonte(modo){
   const alvo=normalizarAnoHorizonte(modo);
   hfProjState.horizonteModo=String(alvo);
   hfProjState.anoInicio=anoInicialExibicao;
   hfProjState.anoFim=alvo;
   ano=Math.min(Math.max(ano,anoInicialExibicao),alvo);
   aplicarHorizonte();
  },
  getParticipacaoNacionalAno(anoRef){
   return calcularVariacaoPartNacional(anoRef);
  },
  setModoValor(modo){
   if(modo!=='real'&&modo!=='nominal')return;
   hfProjState.modoValor=modo;
   hfProjState.metrica=hfProjState.escala==='percapita'?'percapita':modo;
   hfProjState.metricaProjetado=hfProjState.metrica;
   if(el('modoValores').value!==modo){
    el('modoValores').value=modo;
    if(!redraw()&&model)el('modoValores').value=model.cenario.modo;
   }else{
    aplicarHorizonte();
   }
  },
  setEscala(escala){
   if(escala!=='total'&&escala!=='percapita')return;
   hfProjState.escala=escala;
   hfProjState.metrica=escala==='percapita'?'percapita':hfProjState.modoValor;
   hfProjState.metricaProjetado=hfProjState.metrica;
   aplicarHorizonte();
  },
  setMetrica(m){
   if(m==='percapita'){this.setEscala('percapita');return;}
   if(m==='total'){this.setEscala('total');return;}
   if(m==='real'||m==='nominal'){this.setModoValor(m);}
  },
  setAno(a){
   const n=Number(a);
   if(!Number.isFinite(n))return;
   if(n>hfProjState.anoFim){
    const proxH=[2033,2040,2060,2080,2100].find(h=>h>=n)||2100;
    hfProjState.horizonteModo=String(proxH);
    aplicarHorizonte();
   }
   mostrarAno(Math.max(serie[0].y,Math.min(serie.at(-1).y,n)));
  },
  getComposicaoAno(a){
   const alvo=Number(a);
   const linha=model?.annual?.find(r=>r.y===alvo);
   if(!linha)return ultimaComposicaoProj;
   const com=converterValorMetrica(linha.bruto,linha.y),sem=converterValorMetrica(linha.somaSimulada,linha.y);
   const diferenca=Number.isFinite(com)&&Number.isFinite(sem)?com-sem:null;
   const taxa=Number.isFinite(diferenca)&&sem!==0?diferenca/sem:null;
   const sinal=taxa==null||Math.abs(taxa)<.00005?'':taxa<0?'−':'+';
   const itens=parcelas
    .map(([campo,nome])=>({campo,nome,cor:cores[campo],val:converterValorMetrica(linha[campo],linha.y)}))
    .filter(it=>Number.isFinite(it.val)&&it.val!==0)
    .sort((a,b)=>b.val-a.val);
   const proporcao=Number.isFinite(com)&&com>0;

   // Dados estruturados para o Diagrama de Sankey (Opção 1 · Anatomia do Fluxo)
   const vIcms=Math.max(0,converterValorMetrica(linha.icms,linha.y)||0);
   const vIss=Math.max(0,converterValorMetrica(linha.iss,linha.y)||0);
   const vHist=Math.max(0,converterValorMetrica(linha.hist,linha.y)||0);
   const vPay=Math.max(0,converterValorMetrica(linha.pay,linha.y)||0);
   const vIbsMun=Math.max(0,converterValorMetrica(linha.ibsMunicipal,linha.y)||0);
   const vIbsEst=Math.max(0,converterValorMetrica(linha.cotaEstadual,linha.y)||0);
   const totalSankey=vIcms+vIss+vHist+vPay+vIbsMun+vIbsEst;

   const cotaHistVal=Number.isFinite(model?.cotaHist)?model.cotaHist:0;
   const aliqFundebVal=typeof aliquotaFundeb==='number'?aliquotaFundeb:0.20;
   const ibsSoma=vHist+vPay+vIbsMun+vIbsEst;
   const custeioAno=(linha.y>=2027&&Number.isFinite(linha.custeioCGIBS))
    ?Math.max(0,converterValorMetrica(Math.abs(linha.custeioCGIBS),linha.y)||0)
    :0;

   const legadoFrac=(linha.y>=2029&&linha.y<=2032)?Math.round((linha.fracaoLegado??transicao(linha.y).legado)*100):null;
   const sufLegado=legadoFrac!=null?' ('+legadoFrac+'%)':'';
   const brutoMap={icms:vIcms,iss:vIss,hist:vHist,pay:vPay,ibsMunicipal:vIbsMun,cotaEstadual:vIbsEst};

   // Ordem legal (LC 227/2026, arts. 47, 51 e 125–128; CF art. 212-A, II):
   // 1) Retenção do custeio do CGIBS sobre as parcelas de IBS;
   // 2) Retenção de 20% do FUNDEB sobre o valor entregue após o CGIBS (ICMS, Cota IBS Est. e fração ICMS histórico do Fundo/Seguro).
   const componentesSankey=[
    {id:'icms',pilar:'origem',nome:'Cota-parte ICMS'+sufLegado,nomeCurto:'Cota-parte ICMS',cor:'#8C5029',val:vIcms},
    {id:'iss',pilar:'origem',nome:'ISS'+sufLegado,nomeCurto:'ISS',cor:'#B3822F',val:vIss},
    {id:'hist',pilar:'transicao',nome:'Fundo de Transição',nomeCurto:'Fundo de Transição',cor:'#465E7A',val:vHist},
    {id:'pay',pilar:'transicao',nome:'Seguro-Receita',nomeCurto:'Seguro-Receita',cor:'#942A2A',val:vPay},
    {id:'ibsMunicipal',pilar:'destino',nome:'IBS Municipal',nomeCurto:'IBS Municipal',cor:'#116358',val:vIbsMun},
    {id:'cotaEstadual',pilar:'destino',nome:'Cota-parte IBS Est.',nomeCurto:'Cota-parte IBS Est.',cor:'#3B749B',val:vIbsEst}
   ].map(comp=>{
    const fCusteio=(['hist','pay','ibsMunicipal','cotaEstadual'].includes(comp.id)&&ibsSoma>0)
     ?Math.min(comp.val,custeioAno*(brutoMap[comp.id]/ibsSoma))
     :0;
    const baseAposCusteio=Math.max(0,comp.val-fCusteio);
    let fFundeb=0;
    if(comp.id==='icms'){
     fFundeb=aliqFundebVal*baseAposCusteio;
    }else if(comp.id==='cotaEstadual'&&linha.y>=2027){
     fFundeb=aliqFundebVal*baseAposCusteio;
    }else if((comp.id==='hist'||comp.id==='pay')&&linha.y>=2029){
     fFundeb=aliqFundebVal*baseAposCusteio*cotaHistVal;
    }
    const fLiquido=Math.max(0,baseAposCusteio-fFundeb);
    return {
     ...comp,
     valFmt:dinheiro(comp.val),
     share:totalSankey>0?comp.val/totalSankey:0,
     destinos:{liquido:fLiquido,fundeb:fFundeb,custeio:fCusteio}
    };
   });

   const liquidoAno=componentesSankey.reduce((s,c)=>s+c.destinos.liquido,0);
   const fundebFinal=componentesSankey.reduce((s,c)=>s+c.destinos.fundeb,0);
   const custeioFinal=componentesSankey.reduce((s,c)=>s+c.destinos.custeio,0);

   const pilaresSankey=[
    {id:'origem',nome:'Tributos em Extinção',sub:'Origem',cor:'#8C5029',val:vIcms+vIss},
    {id:'transicao',nome:'Amortecedores',sub:'Transição',cor:'#465E7A',val:vHist+vPay},
    {id:'destino',nome:'Novo Sistema',sub:'Destino',cor:'#116358',val:vIbsMun+vIbsEst}
   ].map(p=>({...p,valFmt:dinheiro(p.val),share:totalSankey>0?p.val/totalSankey:0}));

   const destinosSankey=[
    {id:'liquido',nome:'Receita Líquida',sub:'Municipal',cor:'#2D7A5E',val:liquidoAno},
    {id:'fundeb',nome:'Retenção FUNDEB',sub:'20% sobre a fração vinculada ao ICMS histórico',cor:'#A66B1E',val:fundebFinal},
    {id:'custeio',nome:'Custeio CGIBS',sub:'Admin. IBS',cor:'#5E6E82',val:custeioFinal}
   ].map(d=>({...d,valFmt:dinheiro(d.val),share:totalSankey>0?d.val/totalSankey:0}));

   const ehBase=model?.cenario?.categoria==='base';
   const cenLabel=ehBase?'Cenário Base (2026)':('Cenário Projetado · '+nomePresetAtivo());
   const ehNominalAtivo=model?.cenario?.modo==='nominal';
   const ehPcAtivo=hfProjState.escala==='percapita';
   const unidLabel=ehPcAtivo
    ?('R$ por habitante · '+unidadeDaSerie(model?.cenario))
    :(ehNominalAtivo?'R$ milhões · valores nominais':'R$ milhões · valores reais de dez/2026');
   const unidCurta=ehPcAtivo
    ?(ehNominalAtivo?'R$/hab nominais':'R$/hab corrigidos até dez/2026')
    :(ehNominalAtivo?'R$ milhões nominais':'R$ milhões corrigidos até dez/2026');
   const cidadeCurta=municipio.nome+'-'+ufAtiva();

   // Visão normativa: Repartição segundo a legislação (EC 132/2023, LC 214/2025 e LC 227/2026 · escala 100%)
   const totIssNac=Number(model?.baseRef?.totais?.[0])||0;
   const totIcmsMunNac=Number(model?.baseRef?.totais?.[1])||0;
   const sIssOrig=(totIssNac+totIcmsMunNac)>0?totIssNac/(totIssNac+totIcmsMunNac):0.42;
   const sIcmsOrig=1-sIssOrig;
   const aliqPl=aliquotasPlenas(model.cenario,model?.baseRef);
   const mPlena=aliqPl?.municipal||referenciaMunicipal;
   const eCotaPlena=0.25*(aliqPl?.estadual||referenciaEstadual);

   const ySk=linha.y;
   const ehTeste2728=ySk>=2027&&ySk<=2028;
   const mDestLeg=ehTeste2728?aliquotaInicialPorEsfera:mPlena;
   const eCotaDestLeg=ehTeste2728?(0.25*aliquotaInicialPorEsfera):eCotaPlena;
   const sIbsMunDest=(mDestLeg+eCotaDestLeg)>0?mDestLeg/(mDestLeg+eCotaDestLeg):0.5;
   const sCotaEstDest=1-sIbsMunDest;
   let pOrigLeg=0,pHistLeg=0,pPayLeg=0,pDestLeg=0;
   if(ySk<=2026){
    pOrigLeg=100;
   }else if(ySk<=2028){
    const mesesCaixa=ySk===2027?(10/12):1;
    const alTesteMunEq=(aliquotaInicialPorEsfera+0.25*aliquotaInicialPorEsfera)*mesesCaixa;
    const denTeste=(mPlena+eCotaPlena)+alTesteMunEq;
    pDestLeg=denTeste>0?(100*alTesteMunEq/denTeste):0;
    pOrigLeg=100-pDestLeg;
   }else{
    const trY=transicao(ySk);
    const legFrac=Number.isFinite(linha.fracaoLegado)?linha.fracaoLegado:trY.legado;
    const impFrac=Math.max(0,1-legFrac);
    const hLeg=Number.isFinite(linha.h)?linha.h:(ySk<=2032?0.80:ySk===2033?0.90:ySk<=2077?Math.max(0,0.90-0.02*(ySk-2033)):0);
    const fLeg=Number.isFinite(linha.f)?linha.f:(ySk<=2077?0.05*(1-hLeg):ySk<=2096?Math.max(0,0.0475-0.0025*(ySk-2078)):0);
    const dLeg=Math.max(0,1-hLeg-fLeg);
    pOrigLeg=100*legFrac;
    pHistLeg=100*impFrac*hLeg;
    pPayLeg=100*impFrac*fLeg;
    pDestLeg=100*impFrac*dLeg;
   }

   const taxaCgibsLeg=ySk>=2027?((Number.isFinite(linha.taxaCGIBS)?linha.taxaCGIBS:percentualCusteio(ySk))/100):0;
   const fmtPctLegal=v=>nf(v,1)+'%';
   const compsLegalRaw=[
    {id:'icms',pilar:'origem',nome:'Cota-parte ICMS'+sufLegado,nomeCurto:'Cota-parte ICMS',cor:'#8C5029',val:pOrigLeg*sIcmsOrig},
    {id:'iss',pilar:'origem',nome:'ISS'+sufLegado,nomeCurto:'ISS',cor:'#B3822F',val:pOrigLeg*sIssOrig},
    {id:'hist',pilar:'transicao',nome:'Fundo de Transição',nomeCurto:'Fundo de Transição',cor:'#465E7A',val:pHistLeg},
    {id:'pay',pilar:'transicao',nome:'Reserva Seguro-Receita',nomeCurto:'Reserva Seguro-Receita',cor:'#942A2A',val:pPayLeg},
    {id:'ibsMunicipal',pilar:'destino',nome:'IBS Municipal',nomeCurto:'IBS Municipal',cor:'#116358',val:pDestLeg*sIbsMunDest},
    {id:'cotaEstadual',pilar:'destino',nome:'Cota-parte IBS Est.',nomeCurto:'Cota-parte IBS Est.',cor:'#3B749B',val:pDestLeg*sCotaEstDest}
   ];
   const componentesSankeyLegal=compsLegalRaw.map(comp=>{
    const ehIbs=['hist','pay','ibsMunicipal','cotaEstadual'].includes(comp.id);
    const fCusteio=ehIbs?Math.min(comp.val,comp.val*taxaCgibsLeg):0;
    const baseAposCusteio=Math.max(0,comp.val-fCusteio);
    const fFundeb=(comp.id==='icms'||(comp.id==='cotaEstadual'&&ySk>=2027))
     ?aliqFundebVal*baseAposCusteio
     :(((comp.id==='hist'||comp.id==='pay')&&ySk>=2029)?aliqFundebVal*baseAposCusteio*sIcmsOrig:0);
    const fLiquido=Math.max(0,baseAposCusteio-fFundeb);
    return {
     ...comp,
     valFmt:fmtPctLegal(comp.val),
     share:comp.val/100,
     destinos:{liquido:fLiquido,fundeb:fFundeb,custeio:fCusteio}
    };
   });
   const liqLeg=componentesSankeyLegal.reduce((s,c)=>s+c.destinos.liquido,0);
   const fundebLeg=componentesSankeyLegal.reduce((s,c)=>s+c.destinos.fundeb,0);
   const custeioLeg=componentesSankeyLegal.reduce((s,c)=>s+c.destinos.custeio,0);
   const pilaresSankeyLegal=[
    {id:'origem',nome:'Tributos em Extinção',sub:'Origem',cor:'#8C5029',val:pOrigLeg},
    {id:'transicao',nome:'Amortecedores',sub:'Transição',cor:'#465E7A',val:pHistLeg+pPayLeg},
    {id:'destino',nome:'Novo Sistema',sub:'Destino',cor:'#116358',val:pDestLeg}
   ].map(p=>({...p,valFmt:fmtPctLegal(p.val),share:p.val/100}));
   const destinosSankeyLegal=[
    {id:'liquido',nome:'Receita Líquida',sub:'Municipal',cor:'#2D7A5E',val:liqLeg},
    {id:'fundeb',nome:'Retenção FUNDEB',sub:'20% sobre a fração vinculada ao ICMS histórico',cor:'#A66B1E',val:fundebLeg},
    {id:'custeio',nome:'Custeio CGIBS',sub:'Admin. IBS',cor:'#5E6E82',val:custeioLeg}
   ].map(d=>({...d,valFmt:fmtPctLegal(d.val),share:d.val/100}));

   return {
    ano:linha.y,
    situacao:linha.situacao,
    total:com,
    totalFmt:dinheiro(com),
    semReforma:sem,
    diferenca,
    taxa,
    sinal,
    narrativa:calcularNarrativaComposicao(linha,itens,com),
    itens:itens.map(it=>({...it,valFmt:dinheiro(it.val),share:proporcao?it.val/com:0})),
    sankey:{
     isPercent:false,
     cidade:municipio.nome+' - '+ufAtiva(),
     cidadeCurta,
     cenarioLabel:cenLabel,
     unidadeLabel:unidLabel,
     unidadeCurta:unidCurta,
     total:totalSankey,
     totalFmt:dinheiro(totalSankey),
     pilares:pilaresSankey,
     componentes:componentesSankey,
     destinos:destinosSankey
    },
    sankeyLegal:{
     isPercent:true,
     cidade:municipio.nome+' - '+ufAtiva(),
     cidadeCurta,
     cenarioLabel:'Regra legal · EC 132/2023 e LC 227/2026',
     unidadeLabel:'Repartição legal (100% do bolo nacional)',
     unidadeCurta:unidCurta,
     total:100,
     totalFmt:'100,0%',
     pilares:pilaresSankeyLegal,
     componentes:componentesSankeyLegal,
     destinos:destinosSankeyLegal
    }
   };
  },
  getSerieAnualResumo(anoIni=2026,anoFim=2033){
   if(!model?.annual)return [];
   return model.annual
    .filter(r=>r.y>=anoIni&&r.y<=anoFim)
    .map(r=>{
     const row=completarHistoricoDoGrafico(r);
     return {
      y:row.y,
      iss:converterValorMetrica(row.iss,row.y),
      icms:converterValorMetrica(row.icms,row.y),
      hist:converterValorMetrica(row.hist,row.y),
      ibsMunicipal:converterValorMetrica(row.ibsMunicipal,row.y),
      cotaEstadual:converterValorMetrica(row.cotaEstadual,row.y),
      pay:converterValorMetrica(row.pay,row.y),
      bruto:converterValorMetrica(row.bruto,row.y),
      somaSimulada:converterValorMetrica(row.somaSimulada,row.y)
     };
    });
  },
  setTabelaModo(modo){
   hfProjState.tabelaModo=modo;
   tabelaExpandida=modo==='completa';
   if(periodoTabela){
    periodoTabela.setAttribute('aria-expanded',String(tabelaExpandida));
    if(el('setaTabela'))el('setaTabela').textContent=tabelaExpandida?'↑':'↓';
    if(el('rotuloPeriodoTabela'))el('rotuloPeriodoTabela').textContent='Clique para visualizar até '+(tabelaExpandida?2040:anoFinal);
   }
   atualizarTabelaAnual();
  },
  setBuscaAno(termo){
   hfProjState.buscaAno=String(termo||'').trim();
   atualizarTabelaAnual();
  },
  aplicarPremissas:()=>{if(_rafRedraw){cancelAnimationFrame(_rafRedraw);_rafRedraw=0;}return Boolean(redraw());},
  selecionarMunicipio(codigo){
   const cidade=perfilPorCodigo.get(codigo);
   if(!cidade||!hfPodeVerAba('diagnosticoMunicipal'))return false;
   if(cidade.codigo!==municipio.codigo){
    seletorUF.value=cidade.uf;
    listarMunicipios(cidade.uf,cidade.codigo);
    seletorMunicipio.onchange();
   }
   return this.codigoMunicipioAtivo()===codigo;
  },
  codigoMunicipioAtivo(){
   return municipio.codigo===model?.city?.code && municipio.codigo===Number(el('municipioConsulta').value)
    ? municipio.codigo : null;
  },
  lerPremissasTrilha(){
   const opcoes=['modoValores','modoPopulacao','modoCrescimentoNacional','baseDestino'];
   return {
    categoria:hfProjState.categoria,
    ...Object.fromEntries(opcoes.map(id=>[id,el(id).value])),
    // null conserva a referência calculada com precisão integral, inclusive após uma nova carga.
    parametros:Object.fromEntries(camposCenario.map(c=>[c.dataset.param,c.value===c.defaultValue?null:c.value.trim()]))
   };
  },
  premissasTrilhaValidas(p){
   if(!['base','projetado'].includes(p?.categoria)||!p.parametros||typeof p.parametros!=='object')return false;
   for(const id of ['modoValores','modoPopulacao','modoCrescimentoNacional','baseDestino']){
    if(!Array.from(el(id).options).some(op=>op.value===p[id]))return false;
   }
   if(p.baseDestino==='consumo'&&!temPesosConsumo())return false;
   for(const c of camposCenario){
    const chave=c.dataset.param,valor=p.parametros[chave];
    if(valor===null)continue;
    if(typeof valor!=='string'||valor.length>64||(c.disabled&&c.dataset.taxaPadrao!==undefined))return false;
    const n=numeroDoCampo({value:valor,dataset:c.dataset,defaultValue:c.defaultValue});
    if(!Number.isFinite(n)||n<Number(c.dataset.min))return false;
    if(chave==='participacao'){
     const peso=pesoMunicipalPlanilha(p.baseDestino);
     if(n>(peso>0?Math.floor(1000/peso)/10:100))return false;
    }
   }
   return true;
  },
  restaurarPremissasTrilha(p){
   if(!this.premissasTrilhaValidas(p))return false;
   const anterior=this.lerPremissasTrilha(),modeloAnterior=model;
   const preencher=valores=>{
    for(const c of camposCenario)c.value=valores.parametros[c.dataset.param]??c.defaultValue;
    for(const id of ['modoValores','modoPopulacao','modoCrescimentoNacional','baseDestino'])el(id).value=valores[id];
    hfProjState.categoria=valores.categoria;
    hfProjState.baseDestino=valores.baseDestino;
    hfProjState.modoValor=valores.modoValores;
    hfProjState.metricaProjetado=hfProjState.metrica=hfProjState.escala==='percapita'?'percapita':valores.modoValores;
    atualizarUiBaseDestino();
   };
   let ok=false;
   try{
    preencher(p);
    ok=this.aplicarPremissas();
   }finally{
    if(!ok){
     preencher(anterior);
     this.aplicarPremissas();
    }
   }
   // Se somente as taxas fiscais mudaram, o motor do IBS pode reutilizar a projeção.
   if(ok&&modeloAnterior===model)window.hfFlow?.invalidarEAtualizarVisiveis();
   window.hfSyncPremissasUi?.();
   return ok;
  },
  redesenhar:()=>desenhar(),
  atualizarComparador:()=>{if(typeof comparador!=='undefined'&&el('projecao')&&!el('projecao').hidden)comparador.atualizar();},
  sincronizarUiDestino(){
   atualizarUiBaseDestino();
  },
  setBaseDestino(base){
   if(base!=='ipea'&&base!=='consumo')return false;
   if(base==='consumo'&&!temPesosConsumo()){
    window.dispatchEvent(new CustomEvent('hf:destino-precisa-importar'));
    return false;
   }
   hfProjState.baseDestino=base;
   if(el('baseDestino'))el('baseDestino').value=base;
   atualizarUiBaseDestino();
   redraw();
   return true;
  },
  importarPesosConsumoTexto(jsonText,nomeArquivo='pesosUnificados_recalibrado.json'){
   const parsed=JSON.parse(jsonText);
   const info=definirPesosConsumo(parsed,nomeArquivo,true);
   hfProjState.baseDestino='consumo';
   if(el('baseDestino'))el('baseDestino').value='consumo';
   edicaoAnual++;
   atualizarUiBaseDestino();
   redraw();
   return info;
  },
  limparPesosConsumo(){
   limparPesosConsumo();
   if(!temPesosConsumo()){
    hfProjState.baseDestino='ipea';
    if(el('baseDestino'))el('baseDestino').value='ipea';
   }
   edicaoAnual++;
   atualizarUiBaseDestino();
   redraw();
  },
  getSnapshot:()=>({
   categoria:hfProjState.categoria,
   baseDestino:model?.cenario?.baseDestino||baseDestinoAtiva(),
   temPesosConsumo:temPesosConsumo(),
   origemPesosConsumo,
   metaPesosConsumo:pesosConsumo?._meta_recalibracao||null,
   state:{...hfProjState},
   ano,
   seriesVisiveis:ultimasSeriesVisiveis,
   diagnostico:ultimoDiagnosticoProj,
   composicao:ultimaComposicaoProj,
   seguro:ultimaNarrativaSeguro||calcularNarrativaSeguro(),
   siconfi:obterStatusSiconfi(),
   alterados:contarParametrosAlterados(model?.cenario),
   preset:nomePresetAtivo()
  }),
  gerarLaminaPdf
 };
 return aplicarHorizonte;
}
function unidadeDaSerie(cenario){
 if(cenario?.categoria==='base'){
  return cenario.modo==='nominal'?'nominais até 2026 (inflação futura 0%)':'de dez/2026 (inflação futura 0%)';
 }
 return cenario.modo==='real'?'de dez/2026':'nominais';
}
function unidadePrecos(cenario){
 return unidadeDaSerie(cenario);
}
let _metodoModelRenderizado=null,_tabelaAnualModelRenderizado=null,_filaModelRenderizado=null;
function atualizarControlesPremissasCenario(cenario){
 const ehBase=cenario?.categoria==='base';
 const real=cenario.modo==='real';
 el('param-ipca').disabled=real||ehBase;
 for(const botao of document.querySelectorAll('button[data-campo="ipca"]'))botao.disabled=real||ehBase;
 const modoCresc=cenario.modoCrescimento||'constante';
 if(el('modoCrescimentoNacional'))el('modoCrescimentoNacional').disabled=ehBase;
 const ajudaCresc=el('ajuda-crescimento-nacional');
 if(ajudaCresc){
  if(ehBase||modoCresc==='constante'){
   ajudaCresc.textContent='';
  }else{
   ajudaCresc.textContent='Crescimento real da receita nacional de '+nf(taxaRealNacional(2050,cenario),2)+'% em 2050 e '+nf(taxaRealNacional(2070,cenario),2)+'% em 2070.';
  }
 }
 for(const item of document.querySelectorAll('[data-precos]'))item.textContent=ehBase?(real?'a preços constantes de dezembro de 2026 (Cenário Base · inflação futura 0%)':'em valores nominais de 2019 a 2026 e base fixa de 2026 após (Cenário Base · inflação futura 0%)'):real?'a preços de dezembro de 2026':'em valores nominais';
 for(const item of document.querySelectorAll('[data-unidade]'))item.textContent=unidadeDaSerie(cenario);
}
function atualizarTabelasMetodoSobDemanda(){
 if(!model||_metodoModelRenderizado===model)return;
 _metodoModelRenderizado=model;
 atualizarMemoria(model.cenario);
 atualizarBaseMunicipal(model.cenario);
 el('pesoRows').innerHTML=Array.from(populacaoAnual,([ano,p])=>
  linhaAjustavel('populacao-anual',[
   ano,nf(p.popSC,0),p.taxaSC==null?'—':pct(p.taxaSC),nf(p.popItajai,0),
   p.taxaItajai==null?'—':pct(p.taxaItajai),pct(p.popItajai/p.popSC,4)
  ])
 ).join('');
 el('metodoConferencia').innerHTML=model.annual.filter(z=>(z.y>=2027&&z.y<=2034)||z.y===2040||z.y===2077||z.y===2078||z.y===2080||z.y===ultimoAnoSeguro||z.y===ultimoAnoSeguro+1||z.y===anoFinal).map(z=>
  linhaAjustavel('conferencia-anual',[z.y,z.anoBaseRateio,pct(z.pesoAplicado,4),nf(z.hist),nf(z.ibsMunicipal),nf(z.cotaEstadual),nf(z.pay),nf(z.bruto)])
 ).join('');
 const ultimo=model.years.at(-1);
 el('conferenciaCotaFinal').textContent='Em '+ultimo.y+', 25% da base estadual estimada de R$ '+nf(ultimo.baseEstadualRateio)+' milhões destinam R$ '+nf(ultimo.totalCotasSC)+' milhões aos municípios. Com IPM-IBS projetado de '+pct(ultimo.ipmIBS,6)+', a cota-parte de ' + municipio.nome + ' é de R$ '+nf(ultimo.cotaEstadual)+' milhões.';
 el('nacRows').innerHTML=model.annual.filter(z=>z.y>=2027).map(z=>linhaAjustavel('seguro-nacional',[z.y,pct(z.h),pct(z.f),pct(z.fracaoDestino),nf(z.fund/1000),z.corteDezembro==null?'—':pct(z.corteDezembro,4),z.nm,z.n-z.nm,pct(z.share)])).join('');
 el('coeficienteFundoExibido').textContent=pct(model.histCoef,10);
 const labels=['ISS, incluindo o DF','Cota-parte do ICMS dos municípios','ICMS dos estados após as transferências, incluindo o DF'];
 el('ipca2027').textContent=model.baseRef.totais.map((v,i)=>labels[i]+': R$ '+nf(v)+' milhões').join(' · ')+'. Total de 2026: R$ '+nf(model.baseRef.nacional)+' milhões.';
 const cortesNac=resumoCortesNacional2026();
 const mesesOrdenados=Array.from(cortesNac.porMes.keys()).sort((a,b)=>b-a);
 const detalheCortes=mesesOrdenados.length
  ?(' Cortes mais recentes da MSC: '+mesesOrdenados.slice(0,3).map(m=>{
     const [cIss,cCota,cEst]=cortesNac.porMes.get(m);
     return nomeMesComp(m)+' (ISS '+nf(cIss,0)+', cota ICMS '+nf(cCota,0)+', ICMS estadual '+nf(cEst,0)+')';
    }).join('; ')+'.')
  :'';
 el('coberturaNacional').textContent='Cobertura com pares comparáveis 2025/2026 (MSC/SICONFI): ISS '+nf(cortesNac.cobertura[0],0)+'/5.570, cota-parte '+nf(cortesNac.cobertura[1],0)+'/5.569 e ICMS líquido '+nf(cortesNac.cobertura[2],0)+'/27.'+detalheCortes+' A cobertura dos acumulados precede a validação municipal. Consulte a validação das receitas para identificar as rubricas estimadas por crescimento nominal de 7% ou por anualização do acumulado de 2026.'+(nacional2026.ufsSemICMS?.length?' UFs sem comparação válida de ICMS líquido: '+nacional2026.ufsSemICMS.join(', ')+'.':'');
 resumoExercicio();
}
function garantirTabelaAnualPronta(){
 if(!model||_tabelaAnualModelRenderizado===model)return;
 _tabelaAnualModelRenderizado=model;
 atualizarTabelaAnual();
}
window.hfGarantirTabelaAnual=garantirTabelaAnualPronta;
function atualizarMemoria(cenario){
 const ehBase=cenario?.categoria==='base';
 const real=cenario.modo==='real';
 atualizarControlesPremissasCenario(cenario);
 
 el('memoriaIPCA').innerHTML=Array.from({length:anoFinal-2001+1},(_,i)=>{
  const ano=2001+i;
  const origem=escapeHTML(origemIpca(ano,cenario));
  return bodyRow([ano,nf(ipcaDoAno(ano,cenario))+'%',origem,nf(fatorMonetario(ano,cenario),6)]);
 }).join('');
 const taxaExibida=valor=>valor.toLocaleString('pt-BR',{maximumFractionDigits:8})+'%';
 const ipm=ipmIcmsDoCenario(cenario);
 const bases=[
  ...(!ehBase && referenciaIssNormalizado(municipio,cenario.tipoBase)?.taxas[0]===cenario.iss
   ? referenciaIssNormalizado(municipio,cenario.tipoBase).taxas.map((g,i)=>['ISS no Município',2027+i,String(2027+i),g,'Taxa municipal ajustada à meta da UF antes da transição'])
   : [['ISS no Município',2027,'2027 a 2032',cenario.iss,ehBase?'Congelada em 0% (Cenário Base 2026)':'Taxa manual']]),
  ...(ipm?[
   ['Cota-parte bruta do ICMS ('+escapeHTML(ipm.uf)+' · IPM 2027)',2027,'2027',Number.isFinite(ipm.fator2027)?100*((1+cenario.icms/100)*ipm.fator2027-1):null,'Crescimento estadual de '+taxaExibida(cenario.icms)+'. '+escapeHTML(resumoIpmIcms(ipm))],
   ['Cota-parte bruta do ICMS ('+escapeHTML(ipm.uf)+')',2028,'2028 a 2032',cenario.icms,'Crescimento estadual com o IPM de 2027 mantido']
  ]:[
   ['Cota-parte bruta do ICMS no Município',2027,'2027 a 2032',cenario.icms,ehBase?'Congelada em 0% (Cenário Base 2026)':'Ajustável nos parâmetros']
  ]),
  ['Base nacional do IBS',2027,'2027 e 2028',taxaRealNacional(2027,cenario),ehBase?'Congelada em 0% (Cenário Base 2026)':'Premissa fixa do painel'],
  ['Receita nacional',2029,'2029 a 2100',taxaRealNacional(2029,cenario),ehBase?'Congelada em 0% (Cenário Base 2026)':((cenario.modoCrescimento||'constante')==='constante'?'Ajustável nos parâmetros':rotuloModoCrescimentoNacional(cenario.modoCrescimento)+' · '+nf(taxaRealNacional(2040,cenario),2)+'% (2040), '+nf(taxaRealNacional(2050,cenario),2)+'% (2050), '+nf(taxaRealNacional(2070,cenario),2)+'% (2070)')]
 ];
 const modoCresc=cenario.modoCrescimento||'constante';
 if(el('modoCrescimentoNacional'))el('modoCrescimentoNacional').disabled=ehBase;
 const ajudaCresc=el('ajuda-crescimento-nacional');
 if(ajudaCresc){
  if(ehBase||modoCresc==='constante'){
   ajudaCresc.textContent='';
  }else{
   ajudaCresc.textContent='Crescimento real da receita nacional de '+nf(taxaRealNacional(2050,cenario),2)+'% em 2050 e '+nf(taxaRealNacional(2070,cenario),2)+'% em 2070.';
  }
 }
 el('tituloTaxaAplicada').textContent='Taxa nominal no primeiro ano de aplicação';
 el('metodoTaxas').innerHTML=bases.map(([nome,inicio,periodo,taxa,definicao])=>{
  if(taxa==null)return bodyRow([nome,periodo,'—','—',definicao+' A cota de 2026 é zero.']);
  return bodyRow([nome,periodo,taxaExibida(taxa),taxaExibida(100*(fatorNominal(taxa,ipcaDoAno(inicio,cenario))-1)),definicao]);
 }).join('');
 const issExemplo=1000*fatorNominal(cenario.iss,ipcaDoAno(2027,cenario))*fatorMonetario(2027,cenario);
 const unidade=ehBase?(real?'a preços constantes de dezembro de 2026':'em valores nominais (base 2026 · inflação futura 0%)'):real?'a preços de dezembro de 2026':'em valores nominais';
 el('exemploBaseISS').textContent='Com os parâmetros selecionados, cada R$ 1.000,00 de ISS em 2026 equivale a R$ '+nf(issExemplo,2)+' em 2027, '+unidade+'. O cálculo aplica '+taxaExibida(ipcaDoAno(2027,cenario))+' de IPCA e '+taxaExibida(cenario.iss)+' de variação real.';
 const cota27=model.annual.find(z=>z.y===2027)?.icms;
 const detalheIcms=el('projecaoCotaIcms2027');
 detalheIcms.hidden=!ipm||!Number.isFinite(cota27);
 detalheIcms.textContent=detalheIcms.hidden?'':'Em 2027, a cota bruta de ICMS prevista para '+municipio.nome+' ('+ipm.uf+') é de R$ '+nf(cota27*1e6,2)+', '+unidade+', antes da retenção do Fundeb.';
 el('metodoCaixaIBS').innerHTML=model.annual.filter(r=>r.y>=2027&&r.y<=2033).map(r=>
  bodyRow([r.y,pct(r.fracaoLegado,0),nf(r.aliquotaMunicipal,3)+'%',nf(r.aliquotaEstadual,3)+'%',nf(r.mRef/1000,3),nf(r.eRef/1000,3),nf(r.T/1000,3)])).join('');
 const ano28=model.annual.find(z=>z.y===2028),ano29=model.years[0];
 el('passagem2029').textContent='IBS próprio de ' + municipio.nome + ' em R$ milhões '+unidadeDaSerie(cenario)+': '+nf(ano28.ibsMunicipal)+' em 2028 e '+nf(ano29.ibsMunicipal)+' em 2029. Em 2029, '+pct(ano29.fracaoDestino,0)+' da receita de referência segue ao destino. A diferença local de alíquota é aplicada após as retenções.';
 const aliquotas=aliquotasPlenas(cenario,model?.baseRef);
 const refBaseMem=typeof calcularReferenciasBase==='function'?calcularReferenciasBase(model?.baseRef?.totais):{municipal:aliquotas.municipal,estadual:aliquotas.estadual};
 if(el('metodoRefMun'))el('metodoRefMun').textContent=nf(refBaseMem.municipal,2)+'% municipais';
 if(el('metodoRefEst'))el('metodoRefEst').textContent=nf(refBaseMem.estadual,2)+'% estaduais';
 el('metodoAliquotas').textContent='No cenário selecionado para 2029 em diante, a alíquota municipal plena é '+nf(aliquotas.municipal,2)+'%, a estadual é '+nf(aliquotas.estadual,2)+'% e a soma é '+nf(aliquotas.municipal+aliquotas.estadual,2)+'%. A participação de ' + municipio.nome + ' na receita equivale a '+taxaExibida(cenario.participacao)+' do peso municipal da aba IBS total por ente.';
}
const atualizarGraficoReceita=criarGraficoReceita();
function variacaoAnual(atual,anterior){
 return atual==null||anterior==null||anterior===0 ? null : (atual-anterior)/anterior;
}
function valorComVariacao(atual,anterior,seguro){
 if(atual==null)return '—';
 const delta=variacaoAnual(atual,anterior);
 const direcao=delta>0?'alta':delta<0?'queda':'';
 const simbolo=delta>0?'↑':delta<0?'↓':'→';
 const rotulo=delta==null?'s/base':simbolo+' '+pct(Math.abs(delta));
 const descricao=delta==null?(anterior===0?'Valor anterior igual a zero':'Sem valor anterior comparável'):(direcao||'Estabilidade')+' em relação ao ano anterior';
 const valor=seguro?'<b class="pay">'+nf(atual)+'</b>':'<span class="montante">'+nf(atual)+'</span>';
 return '<span class="valor-anual">'+valor+' <span class="variacao '+direcao+'" title="'+descricao+'">'+rotulo+'</span></span>';
}
function linhaAnual(z,i,serie){
 const anterior=anteriorNaSerieExibida(i,serie);
 const valores=colunasReceita.map(([campo])=>valorComVariacao(z[campo],anterior[campo],campo==='pay'));
 return linhaAjustavel('receita-anual',[z.y,z.situacao,...valores],z.situacao==='Projetado'&&anterior.situacao!=='Projetado'?'inicio-projecao':'');
}
// A autorização é consultada no momento da exportação, inclusive após tarefas assíncronas.
function hfPodeExportarDados(){
 try{
  const controle=window.hfAccessControl;
  if(typeof controle?.podeExportar==='function')return controle.podeExportar()===true;
  return hfServidorLocalVerificado();
 }catch{return false;}
}
const botaoPdf=el('imprimirReceita'), statusPdf=el('statusPdfReceita');
let urlPdfReceita;
async function imagemGraficoPdf(){
 const grafico=el('linhasReceita').cloneNode(true);
 const [, ,largura,altura]=grafico.getAttribute('viewBox').split(/\s+/).map(Number);
 grafico.setAttribute('xmlns','http://www.w3.org/2000/svg');
 grafico.setAttribute('width',largura);
 grafico.setAttribute('height',altura);
 const familia=getComputedStyle(el('linhasReceita')).fontFamily;
 grafico.querySelectorAll('text').forEach(t=>{
  t.setAttribute('font-family',familia);
  if(!t.dataset.rotuloDireto){
   if(!t.getAttribute('font-size'))t.setAttribute('font-size','11');
   if(!t.getAttribute('fill'))t.setAttribute('fill','#5E6E82');
  }
 });
 const imagem=new Image();
 imagem.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(grafico));
 await imagem.decode();
 const canvas=document.createElement('canvas');
 canvas.width=largura*2;canvas.height=altura*2;
 canvas.getContext('2d').drawImage(imagem,0,0,canvas.width,canvas.height);
 return canvas.toDataURL('image/png');
}
async function garantirPdfLib(statusEl){
 if(typeof PDFLib!=='undefined')return PDFLib;
 if(statusEl)statusEl.textContent='Carregando gerador de PDF…';
 if(typeof window.hfCarregarPdfLib==='function'){
  await window.hfCarregarPdfLib();
 }else if(window.SupabaseIBS&&typeof window.SupabaseIBS.carregarPdfLib==='function'){
  await window.SupabaseIBS.carregarPdfLib();
 }
 if(typeof PDFLib==='undefined')throw new Error('Biblioteca pdf-lib indisponível.');
 if(statusEl)statusEl.textContent='Gerando PDF…';
 return PDFLib;
}
botaoPdf.onclick=async()=>{
 if(!hfPodeExportarDados())return;
 botaoPdf.disabled=true;
 statusPdf.textContent='Gerando PDF…';
 try{
  await garantirPdfLib(statusPdf);
  garantirTabelaAnualPronta();
  const tabela=el('receita-anual');
  const cabecalhos=Array.from(tabela.tHead.rows[0].cells,c=>c.textContent.trim());
  const textoVariacao=no=>no?.textContent.trim().replace(/↑\s*/g,'+').replace(/↓\s*/g,'-').replace(/→\s*/g,'')??'';
  const linhas=Array.from(tabela.tBodies[0].rows,r=>Array.from(r.cells,c=>{
   const variacao=c.querySelector('.variacao');
   const valor=variacao?variacao.previousElementSibling.textContent.trim():c.textContent.trim();
   return {valor,variacao:textoVariacao(variacao),direcao:variacao?.classList.contains('alta')?'alta':variacao?.classList.contains('queda')?'queda':'neutra'};
  }));
  const anoGrafico=el('linhasReceita').dataset.ano;
  const legenda=Array.from(el('valoresGrafico').children,item=>{
   const valor=item.querySelector('dd');
   const variacao=valor.querySelector('.variacao');
   return {
    nome:item.querySelector('dt').textContent.trim(),
    valor:variacao?variacao.previousElementSibling.textContent.trim():valor.textContent.trim(),
    variacao:textoVariacao(variacao),
    cor:item.style.getPropertyValue('--cor').trim()
   };
  });
  const png=await imagemGraficoPdf();
  const {PDFDocument,StandardFonts,rgb}=PDFLib;
  const pdf=await PDFDocument.create();
  pdf.setTitle('Receitas de ' + municipio.nome);
  const fonte=await pdf.embedFont(StandardFonts.Helvetica), negrito=await pdf.embedFont(StandardFonts.HelveticaBold);
  const tinta=rgb(.059,.106,.200), branco=rgb(1,1,1);
  const coresVariacao={alta:rgb(.063,.725,.506),queda:rgb(.882,.114,.282),neutra:rgb(.278,.333,.412)};
  const largura=842,altura=595,margem=28;
  const colunas=[39,65,87,93,99,94,115,85,109];
  const pagina=()=>pdf.addPage([largura,altura]);
  const texto=(p,t,x,y,size=9,font=fonte,color=tinta)=>p.drawText(t,{x,y,size,font,color});
  const ipm=ipmIcmsDoCenario(model.cenario);
  for(let inicio=0;inicio<linhas.length;inicio+=25){
   const p=pagina();
   texto(p,'Receita anual de ' + municipio.nome,margem,552,18,negrito);
   texto(p,'R$ milhões · '+unidadeDaSerie(model.cenario),margem,531,10);
   if(ipm)texto(p,'ICMS · '+ipm.uf+' · Crescimento real de '+nf(model.cenario.icms,2)+'% ao ano. '+resumoIpmIcms(ipm),margem,32,8);
   let x=margem;
   p.drawRectangle({x:margem,y:484,width:786,height:34,color:tinta});
   cabecalhos.forEach((t,i)=>{
    const palavras=t.split(/\s+/), partes=[''];
    for(const palavra of palavras){
     const linha=partes.at(-1), candidata=linha?linha+' '+palavra:palavra;
     if(linha&&negrito.widthOfTextAtSize(candidata,8)>colunas[i]-6)partes.push(palavra);
     else partes[partes.length-1]=candidata;
    }
    partes.forEach((parte,j)=>texto(p,parte,x+(colunas[i]-negrito.widthOfTextAtSize(parte,8))/2,504-j*10,8,negrito,branco));
    x+=colunas[i];
   });
   linhas.slice(inicio,inicio+25).forEach((r,j)=>{
    const y=470-j*17;
    if(j%2===0)p.drawRectangle({x:margem,y:y-5,width:786,height:17,color:rgb(.945,.961,.976)});
    let x=margem;
    r.forEach(({valor,variacao,direcao},i)=>{
     const w=(str,size)=>fonte.widthOfTextAtSize(str,size);
     const completo=variacao?valor+'  '+variacao:valor;
     const size=Math.min(8.5,8.5*(colunas[i]-8)/Math.max(1,w(completo,8.5)));
     const inicio=i<2?x+4:x+colunas[i]-4-w(completo,size);
     texto(p,valor,inicio,y,size);
     if(variacao)texto(p,variacao,inicio+w(valor+'  ',size),y,size,fonte,coresVariacao[direcao]);
     x+=colunas[i];
    });
   });
  }
  const p=pagina(), imagem=await pdf.embedPng(png);
  texto(p,'Evolução da receita de ' + municipio.nome,margem,552,18,negrito);
  texto(p,'Valor em R$ milhões · '+unidadeDaSerie(model.cenario),margem,530,10);
  const proporcao=Math.min(786/imagem.width,365/imagem.height), w=imagem.width*proporcao, h=imagem.height*proporcao;
  p.drawImage(imagem,{x:(largura-w)/2,y:505-h,width:w,height:h});
  if(legenda.length)texto(p,'Valores em '+anoGrafico+' · R$ milhões '+unidadeDaSerie(model.cenario)+' · variação anual',margem,488-h,10,negrito);
  legenda.forEach(({nome,valor,variacao,cor},i)=>{
   const x=margem+(i%3)*262, y=470-h-Math.floor(i/3)*22;
   const canais=cor.match(/[0-9a-f]{2}/gi).map(v=>parseInt(v,16)/255);
   p.drawRectangle({x,y:y+2,width:11,height:3,color:rgb(...canais)});
   const rotulo=nome+' · '+valor+(variacao?' ('+variacao+')':'');
   const tamanho=Math.min(9,9*240/fonte.widthOfTextAtSize(rotulo,9));
   texto(p,rotulo,x+15,y,tamanho);
  });
  const bytes=await pdf.save();
  if(!hfPodeExportarDados()){statusPdf.textContent='Exportação não autorizada.';return;}
  if(urlPdfReceita)URL.revokeObjectURL(urlPdfReceita);
  urlPdfReceita=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
  const linkPdf=document.createElement('a');
  linkPdf.href=urlPdfReceita;
  linkPdf.download='Receitas_'+municipio.chave+'.pdf';
  statusPdf.textContent='PDF pronto.';
  linkPdf.click();
 }catch(erro){
  console.error('Falha ao gerar o PDF da receita',erro);
  statusPdf.textContent='Não foi possível gerar o PDF. Tente novamente.';
 }finally{botaoPdf.disabled=!hfPodeExportarDados()}
};
function pdfSafe(texto){
 return String(texto??'')
  .replace(/−/g,'-').replace(/–/g,'-').replace(/—/g,'-')
  .replace(/·/g,'|').replace(/•/g,'-').replace(/→/g,'->')
  .replace(/↑/g,'+').replace(/↓/g,'-')
  .replace(/✓/g,'OK').replace(/⚠/g,'!')
  .replace(/[^\x20-\x7E\xA0-\xFF]/g,' ');
}
let urlLaminaPdf;
async function gerarLaminaPdf(){
 if(!hfPodeExportarDados()||!model)return;
 const statusEl=el('hfLaminaStatus')||statusPdf;
 if(statusEl)statusEl.textContent='Gerando lâmina…';
 try{
  await garantirPdfLib(statusEl);
  if(statusEl)statusEl.textContent='Gerando lâmina…';
  const png=await imagemGraficoPdf();
  const {PDFDocument,StandardFonts,rgb}=PDFLib;
  const pdf=await PDFDocument.create();
  pdf.setTitle('Lamina Executiva IBS - '+pdfSafe(municipio.nome));
  const fonte=await pdf.embedFont(StandardFonts.Helvetica);
  const negrito=await pdf.embedFont(StandardFonts.HelveticaBold);
  const W=842,H=595,M=28;
  const p=pdf.addPage([W,H]);
  const diag=ultimoDiagnosticoProj||calcularDiagnosticoExecutivo(hfProjState.anoInicio,hfProjState.anoFim);
  const navy=rgb(.059,.106,.200),teal=rgb(.051,.522,.463),crimson=rgb(.882,.114,.282);
  const accent=diag?.ehQueda?crimson:teal;
  const ink=rgb(.118,.161,.231),muted=rgb(.278,.333,.412),branco=rgb(1,1,1);
  const softBg=diag?.ehQueda?rgb(1,.894,.902):rgb(.925,.992,.961),border=rgb(.796,.835,.882);
  const txt=(t,x,y,size=9,font=fonte,color=ink)=>p.drawText(pdfSafe(t),{x,y,size,font,color});
  const wrap=(str,maxW,size,font=fonte)=>{
   const words=pdfSafe(str).split(/\s+/),lines=[''];
   for(const w of words){
    const cand=lines.at(-1)?lines.at(-1)+' '+w:w;
    if(font.widthOfTextAtSize(cand,size)>maxW)lines.push(w);
    else lines[lines.length-1]=cand;
   }
   return lines;
  };

  p.drawRectangle({x:0,y:H-64,width:W,height:64,color:navy});
  p.drawRectangle({x:0,y:H-67,width:W,height:3,color:accent});
  txt('OBSERVATORIO IBS  |  RELATORIO EXECUTIVO DE PROJECAO FISCAL',M,H-22,8.5,negrito,rgb(.961,.620,.043));
  txt(municipio.nome+' - '+ufAtiva()+' (IBGE: '+municipio.codigo+')',M,H-44,18,negrito,branco);
  const siconfi=obterStatusSiconfi();
  const metaDir='Gerado em '+new Date().toLocaleDateString('pt-BR')+'  |  '+siconfi.rotulo;
  txt(metaDir,W-M-fonte.widthOfTextAtSize(pdfSafe(metaDir),8.5),H-22,8.5,fonte,rgb(.796,.835,.882));
  const subDir='Cenario: '+nomePresetAtivo()+'  |  '+rotuloMetricaAtiva();
  txt(subDir,W-M-fonte.widthOfTextAtSize(pdfSafe(subDir),8.5),H-42,8.5,negrito,branco);

  // Bloco Editorial (Veredito)
  p.drawRectangle({x:M,y:H-150,width:W-2*M,height:70,color:softBg,borderColor:border,borderWidth:1});
  p.drawRectangle({x:M,y:H-150,width:4,height:70,color:accent});
  txt('AS PERSPECTIVAS DA TRANSICAO',M+14,H-94,8,negrito,accent);
  txt(diag?.mancheteTexto||'',M+14,H-109,11,negrito,ink);
  const linhasResumo=wrap([diag?.paragrafo1,diag?.paragrafo2,diag?.paragrafo3].filter(Boolean).join(' '),W-2*M-28,8.5,fonte);
  linhasResumo.slice(0,3).forEach((l,i)=>txt(l,M+14,H-123-i*11,8.5,fonte,muted));

  // 3 Numeros-ancora limpos
  const kpiW=(W-2*M-20)/3,kpiY=H-210,kpiH=50;
  const seg=ultimaNarrativaSeguro||calcularNarrativaSeguro();
  const kpis=[
   {lbl:'SALDO ACUMULADO ('+(diag?.ini||2028)+'-'+(diag?.fim||2033)+')',val:diag?.saldoStr||'—',sub:'Com reforma vs. sem reforma',cor:accent},
   {lbl:'RECEITA PREVISTA EM 2033',val:diag?.rec33Str||'—',sub:(diag?.pct33Fmt||'—')+' frente ao sistema atual',cor:ink},
   {lbl:'SEGURO-RECEITA (2029-2096)',val:seg?.somaTxt||'—',sub:seg?.aciona?('Ativo em '+seg.anosCount+' exercicios · Fila '+seg.anoFila+': '+seg.posTxt):'Sem dependencia no cenario ativo',cor:navy}
  ];
  kpis.forEach((k,i)=>{
   const kx=M+i*(kpiW+10);
   p.drawRectangle({x:kx,y:kpiY,width:kpiW,height:kpiH,color:branco,borderColor:border,borderWidth:1});
   txt(k.lbl,kx+10,kpiY+37,7.2,negrito,muted);
   txt(k.val,kx+10,kpiY+19,13.5,negrito,k.cor);
   txt(k.sub,kx+10,kpiY+6,7.5,fonte,muted);
  });

  // Grafico Horizonte Fiscal (esquerda) + Tabela de Marcos (direita)
  const img=await pdf.embedPng(png);
  const grafBoxW=472,grafBoxH=248,grafY=124;
  p.drawRectangle({x:M,y:grafY,width:grafBoxW,height:grafBoxH,color:branco,borderColor:border,borderWidth:1});
  txt('IMPOSTOS SOBRE CONSUMO ('+hfProjState.anoInicio+'-'+hfProjState.anoFim+')',M+10,grafY+grafBoxH-16,8.5,negrito,ink);
  const prop=Math.min((grafBoxW-16)/img.width,(grafBoxH-28)/img.height);
  const iw=img.width*prop,ih=img.height*prop;
  p.drawImage(img,{x:M+(grafBoxW-iw)/2,y:grafY+8+(grafBoxH-28-ih)/2,width:iw,height:ih});

  const tabX=M+grafBoxW+12,tabW=W-M-tabX;
  p.drawRectangle({x:tabX,y:grafY,width:tabW,height:grafBoxH,color:branco,borderColor:border,borderWidth:1});
  txt('MARCOS REGULATORIOS',tabX+10,grafY+grafBoxH-16,8.5,negrito,ink);
  txt(hfProjState.escala==='percapita'?'Valores em R$/hab ('+unidadeDaSerie(model.cenario)+')':'Valores em R$ mi ('+unidadeDaSerie(model.cenario)+')',tabX+10,grafY+grafBoxH-28,7.5,fonte,muted);
  const cols=[42,56,56,64,58];
  const cab=['Ano','ISS+ICMS','IBS','Total','Var.%'];
  p.drawRectangle({x:tabX+8,y:grafY+grafBoxH-50,width:tabW-16,height:17,color:navy});
  let cx=tabX+10;
  cab.forEach((h,i)=>{txt(h,cx+2,grafY+grafBoxH-45,7.5,negrito,branco);cx+=cols[i];});
  [2027,2029,2033,2040,2050,2078].forEach((ay,idx)=>{
   const r=model.annual.find(z=>z.y===ay);
   if(!r)return;
   const ry=grafY+grafBoxH-70-idx*27;
   if(idx%2===0)p.drawRectangle({x:tabX+8,y:ry-7,width:tabW-16,height:25,color:rgb(.945,.961,.976)});
   const leg=converterValorMetrica((r.iss||0)+(r.icms||0),ay);
   const ibsV=converterValorMetrica((r.ibsBruto||0),ay);
   const tot=converterValorMetrica(r.bruto,ay);
   const sem=converterValorMetrica(r.somaSimulada,ay);
   const vp=Number.isFinite(tot)&&Number.isFinite(sem)&&sem>0?(tot-sem)/sem:null;
   const marcoNome=MAPA_MARCOS_PROJ.get(ay)?.sigla||(ay===2040?'Medio':'Longo');
   let rx=tabX+10;
   txt(String(ay),rx+2,ry+5,8,negrito,ink);
   txt(marcoNome,rx+2,ry-4,6.2,fonte,muted);
   rx+=cols[0];
   txt(nf(leg,1),rx+2,ry+2,7.8,fonte,ink);rx+=cols[1];
   txt(nf(ibsV,1),rx+2,ry+2,7.8,fonte,ink);rx+=cols[2];
   txt(nf(tot,1),rx+2,ry+2,7.8,negrito,ink);rx+=cols[3];
   txt(vp==null?'-':((vp>=0?'+':'-')+pct(Math.abs(vp),1)),rx+2,ry+2,7.8,negrito,vp==null?muted:vp>=0?teal:crimson);
  });

  // Rodape Premissas
  p.drawRectangle({x:M,y:26,width:W-2*M,height:84,color:rgb(.945,.961,.976),borderColor:border,borderWidth:1});
  txt('PREMISSAS APLICADAS E RASTREABILIDADE',M+10,96,8,negrito,navy);
  const c=model.cenario;
  const ipm=ipmIcmsDoCenario(c);
  txt('Cenario: '+nomePresetAtivo()+'  |  IPCA longo prazo: '+nf(c.ipca,2)+'%  |  Cresc. Nacional (2029+): '+nf(c.receitaNacional,2)+'%'+(c.modoCrescimento&&c.modoCrescimento!=='constante'?' ('+rotuloModoCrescimentoNacional(c.modoCrescimento)+')':'')+'  |  ISS 2027-32: '+nf(c.iss,2)+'%  |  ICMS '+(ipm?ipm.uf+' ':'')+'2027-32: '+nf(c.icms,2)+'%',M+10,78,8,fonte,ink);
  txt('Base Destino: '+rotuloBaseDestino(c.baseDestino)+'  |  Participacao destino: '+nf(c.participacao,1)+'%  |  Populacao: '+c.modoPop+'  |  Base 2026: '+(c.tipoBase==='fechado'?'Fechamento importado':'Projecao'),M+10,62,8,fonte,ink);
  if(ipm)txt('Cota-parte do ICMS · '+resumoIpmIcms(ipm),M+10,48,8,fonte,ink);
  txt('Observatorio IBS - Simulacao baseada na LC 214/2025, LC 227/2026, SICONFI/STN e IBGE (Revisao 2024). Documento executivo para apoio a decisao.',M+10,ipm?34:41,7.5,fonte,muted);

  const bytes=await pdf.save();
  if(!hfPodeExportarDados()){if(statusEl)statusEl.textContent='Exportação não autorizada.';return;}
  if(urlLaminaPdf)URL.revokeObjectURL(urlLaminaPdf);
  urlLaminaPdf=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
  const a=document.createElement('a');
  a.href=urlLaminaPdf;
  a.download='Lamina_Executiva_'+municipio.chave+'.pdf';
  a.click();
  if(statusEl)statusEl.textContent='Lâmina PDF pronta.';
 }catch(err){
  console.error('Falha ao gerar lâmina executiva PDF',err);
  if(statusEl)statusEl.textContent='Erro ao gerar lâmina PDF.';
 }
}
const periodoTabela=el('periodoTabela');
let tabelaExpandida=false;
function atualizarTabelaAnual(){
 let linhas;
 if(hfProjState.tabelaModo==='marcos'){
  linhas=model.annual.filter(z=>ANOS_MARCO_TABELA.has(z.y));
 }else if(hfProjState.tabelaModo==='completa'||tabelaExpandida){
  linhas=serieReceitaExibida(anoFinal);
 }else{
  linhas=serieReceitaExibida(2040);
 }
 if(hfProjState.buscaAno){
  const q=hfProjState.buscaAno;
  const filtradas=model.annual.filter(z=>z.y>=anoInicialExibicao&&String(z.y).includes(q));
  if(filtradas.length)linhas=filtradas;
 }
 el('anoRows').innerHTML=linhas.map((z,i,arr)=>{
  const html=linhaAnual(z,i,arr);
  const marco=MAPA_MARCOS_PROJ.get(z.y);
  if(!marco)return html;
  return html.replace('</td>','<span class="hf-ano-marco-tag" title="'+escapeHTML(marco.rotulo)+'">'+escapeHTML(marco.sigla)+'</span></td>');
 }).join('');
}
periodoTabela.onclick=()=>{
 tabelaExpandida=!tabelaExpandida;
 hfProjState.tabelaModo=tabelaExpandida?'completa':'padrao';
 periodoTabela.setAttribute('aria-expanded',String(tabelaExpandida));
 el('setaTabela').textContent=tabelaExpandida?'↑':'↓';
 el('rotuloPeriodoTabela').textContent='Clique para visualizar até '+(tabelaExpandida?2040:anoFinal);
 atualizarTabelaAnual();
 window.dispatchEvent(new CustomEvent('hf:tabela-modo',{detail:hfProjState.tabelaModo}));
};
function numeroDoCampo(campo){
 const texto=campo.value.trim();
 // A taxa sugerida aparece com dois decimais, mas o modelo usa a média integral.
 if(campo.dataset.taxaPadrao!==undefined && texto===campo.defaultValue)return Number(campo.dataset.taxaPadrao);
 return /^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(texto)?Number(texto.replace(',','.')):NaN;
}
function maximoDoCampo(campo){
 return campo.dataset.param==='participacao'?limiteParticipacao():Infinity;
}

const crescimentosEditados=new Map();
const referenciasPorCidade=new Map();
const chavesTributos=['iss','icms'];
const taxaPadraoIcmsEstadual=2.5;
const taxasIcmsPorUF=new Map();
function referenciasTributos(cidade,tipoBase=fechamento?'fechado':'realizado'){
 // O perfil da Projeção traz o ano encerrado em R$ e o fechamento em R$ mi.
 // A média é real mesmo no modo nominal. A transição e o IPM entram depois.
 const salva=referenciasPorCidade.get(cidade.codigo);
 if(salva?.tipoBase===tipoBase)return salva;
 const ano23=cidade.receitas.find(([ano])=>ano===2023);
 const ano26=projecaoDe2026(tipoBase,cidade);
 const fator=fatorMonetario(2023,{modo:'real'});
 const ipm=typeof dadosIpmIcms2027==='function'?dadosIpmIcms2027(cidade,tipoBase):null;
 const media={},padrao={},editavel={};
 for(const [i,k] of chavesTributos.entries()){
  const inicio=milhoes(ano23?.[i+1])*fator;
  const fim=ano26?.[k];
  const estadual=k==='icms'&&ipm?.ativo===true;
  editavel[k]=Number.isFinite(fim)&&(fim>0||(fim===0&&estadual&&ipm.implicito));
  media[k]=Number.isFinite(inicio)&&inicio>0&&Number.isFinite(fim)&&fim>=0
   ? 100*((fim/inicio)**(1/3)-1) : null;
  // O motor aplica o IPM uma vez em 2027. A taxa anual é comum à UF.
  const taxa=estadual?taxaPadraoIcmsEstadual:media[k]??(k==='iss'?4:2.5);
  padrao[k]=editavel[k]?Math.max(-99.9,taxa):0;
 }
 const iss=typeof referenciaIssNormalizado==='function'?referenciaIssNormalizado(cidade,tipoBase):null;
 if(iss){
  media.iss=iss.media==null?null:100*iss.media;
  padrao.iss=editavel.iss?iss.taxas[0]:0;
 }
 const ref={tipoBase,media,padrao,editavel,ipm};
 referenciasPorCidade.set(cidade.codigo,ref);
 return ref;
}
function ipmIcmsDoCenario(cenario){
 if(cenario.categoria==='base')return null;
 const {ipm}=referenciasTributos(municipio,cenario.tipoBase);
 return ipm?.ativo?ipm:null;
}
function resumoIpmIcms(ipm){
 return (ipm.implicito?'A participação estimada em 2026':'O IPM de 2026')+' foi de '+nf(ipm.ipm2026,7)+'%. O IPM de 2027 é de '+nf(ipm.ipm2027,7)+'% ('+ipm.situacao.toLowerCase()+').';
}
function taxasDeCrescimento(cidade,tipoBase){
 const {padrao,editavel,ipm}=referenciasTributos(cidade,tipoBase);
 const ajustes=crescimentosEditados.get(cidade.codigo);
 const icms=ipm?.ativo?taxasIcmsPorUF.get(ipm.uf):ajustes?.icms;
 return {iss:editavel.iss?ajustes?.iss??padrao.iss:0,icms:editavel.icms?icms??padrao.icms:0};
}
function guardarAjustesTributos(cenario){
 if(cenario.categoria==='base')return;
 const {padrao,editavel,ipm}=referenciasTributos(municipio,cenario.tipoBase);
 const ajustes={};
 if(cenario.iss!==padrao.iss)ajustes.iss=cenario.iss;
 if(ipm?.ativo){
  if(editavel.icms){
   if(cenario.icms===padrao.icms)taxasIcmsPorUF.delete(ipm.uf);
   else taxasIcmsPorUF.set(ipm.uf,cenario.icms);
  }
 }else if(cenario.icms!==padrao.icms)ajustes.icms=cenario.icms;
 if(Object.keys(ajustes).length)crescimentosEditados.set(municipio.codigo,ajustes);
 else crescimentosEditados.delete(municipio.codigo);
}
function parametrosDaCidade(cidade,cenario){
 if(cenario?.categoria==='base')return {...cenario,iss:0,icms:0};
 return cidade.codigo===municipio.codigo?cenario:{...cenario,...taxasDeCrescimento(cidade,cenario?.tipoBase)};
}
function receitaComReformaDoMunicipio(modelo,cidade,indice,ano,parametros){
 const fator=fatorMonetario(ano,modelo.cenario);
 const {iss,icms}=projetaTributos(ano,transicao(ano).legado,parametros,cidade);
 return modelo.ibsPorAno.get(ano)[indice]+(iss+icms)*fator;
}
function serieComparavel(modelo,cidade){
 if(cidade.codigo===modelo.city.code)return modelo.annual;
 const c=modelo.cenario,parametros=parametrosDaCidade(cidade,c);
 const indice=modelo.baseRef.entes.findIndex(e=>e.code===cidade.codigo);
 const serie=cidade.receitas.map(([y,iss,icms])=>({
  y,bruto:iss==null||icms==null?null:milhoes(iss+icms)*fatorMonetario(y,c)
 }));
 const projecao=projecaoDe2026(c.tipoBase,cidade);
 serie.push({y:2026,bruto:projecao.iss+projecao.icms});
 for(const y of modelo.ibsPorAno.keys()){
  const {iss,icms}=projetaTributos(y,1,parametros,cidade);
  serie.push({y,bruto:receitaComReformaDoMunicipio(modelo,cidade,indice,y,parametros),
   somaSimulada:(iss+icms)*fatorMonetario(y,c)});
 }
 return serie;
}
function configurarCrescimentosMunicipais(){
 const {media,padrao,editavel,ipm}=referenciasTributos(municipio);
 const taxas=taxasDeCrescimento(municipio);
 const ajudaIss=el('ajuda-prem-iss');
 if(ajudaIss)ajudaIss.textContent='Média real municipal de 2024 a 2026. A taxa futura mostra 2027. O padrão é ajustado a cada ano até 2032 pelo porte e pela tendência da UF. Uma edição manual mantém a mesma taxa até 2032.';
 const ajuda=el('ajuda-prem-icms');
 if(ajuda)ajuda.textContent=ipm?.ativo
  ? 'A média municipal serve para consulta. A taxa futura vale para todos os municípios da UF ('+ipm.uf+') até 2032. '+resumoIpmIcms(ipm)+' O painel mantém o índice de 2027 nos anos seguintes.'
  : 'Reflexo até 2032';
 const texto=v=>v.toFixed(2).replace('.',',');
 for(const k of chavesTributos){
  const campo=el('param-'+k);
  const historico=el(k==='iss'?'hfPremMediaIss':'hfPremMediaIcms');
  historico.textContent=media[k]===null?'—':nf(media[k],2)+'%';
  historico.title=!editavel[k]?'Sem base positiva em 2026.':
   k==='iss'?(media.iss===null?'Sem base comparável em 2024. Usa-se a tendência estadual.':'Crescimento real anual composto de 2024 a 2026.') :
   media[k]===null?'Sem base comparável em 2023. Taxa de referência de '+nf(padrao[k],2)+'% ao ano.':
   'Crescimento real anual composto de 2023 a 2026.'+(k==='icms'&&ipm?.ativo?' A projeção usa a taxa estadual e o IPM de 2027.':'');
  campo.disabled=!editavel[k];
  campo.closest('.entrada-cenario').querySelectorAll('button').forEach(b=>b.disabled=campo.disabled);
  campo.dataset.taxaPadrao=String(padrao[k]);
  campo.defaultValue=campo.disabled?'':texto(padrao[k]);
  campo.value=taxas[k]===padrao[k]?campo.defaultValue:taxas[k].toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:12,useGrouping:false});
  campo.setAttribute('aria-valuenow',taxas[k]);
  campo.setAttribute('aria-invalid','false');
 }
}

// Conferência opcional. A resposta do servidor nunca alimenta o modelo exibido.
function conferirSerieProtegida(codigo,serie,resposta){
 const invalida='A resposta do servidor não corresponde ao município ou à série anual.';
 if(resposta?.codigo!==codigo||!Array.isArray(serie)||!serie.length||
    !Array.isArray(resposta.annual)||resposta.annual.length!==serie.length)return invalida;
 const porAno=new Map();
 for(const linha of resposta.annual){
  if(!Number.isInteger(linha?.y)||porAno.has(linha.y))return invalida;
  porAno.set(linha.y,linha);
 }
 const campos=Object.entries({
  iss:'ISS',icms:'ICMS',ibsMunicipal:'IBS municipal',cotaEstadual:'cota estadual',
  hist:'transição',pay:'seguro',custeioCGIBS:'custeio do CGIBS',fundeb:'Fundeb',
  bruto:'receita bruta',liquido:'receita líquida',totalLocal:'total local',popItajai:'população'
 });
 let divergencias=0,primeira='',maxReais=0,maxPop=0,inteiros=0,lacunas=0,monetarias=0;
 for(const linha of serie){
  const outra=porAno.get(linha?.y);
  if(!outra)return invalida;
  porAno.delete(linha.y);
  for(const [chave,nome] of campos){
   const a=linha[chave]??null,b=outra[chave];
   if((a!==null&&!Number.isFinite(a))||(b!==null&&!Number.isFinite(b)))return invalida;
   if(a===b)continue;
   if(a!==null&&b!==null){
    const delta=Math.abs(a-b);
    if(chave==='popItajai'){
     maxPop=Math.max(maxPop,delta);
     // A escala demográfica multiplica e normaliza a população a cada ano.
     // Não admitir que a tolerância troque um habitante inteiro sequer.
     const ruido=Math.min(1e-7,8*Number.EPSILON*Math.max(1,Math.abs(a),Math.abs(b)));
     if(Math.round(a)!==Math.round(b))inteiros++;
     else if(delta<=ruido)continue;
    }else{
     const reais=delta*1e6;
     maxReais=Math.max(maxReais,reais);
     if(reais<=0.01+1e-9)continue;
     monetarias++;
    }
   }else lacunas++;
   if(!divergencias)primeira=nome+' em '+linha.y;
   divergencias++;
  }
 }
 const valor=x=>x.toLocaleString('pt-BR',{maximumSignificantDigits:5,useGrouping:false});
 const maximos=' Maiores desvios de R$ '+valor(maxReais)+' e '+valor(maxPop)+' hab.';
 if(!divergencias)return serie.length+' anos conferidos. Diferenças de até R$ 0,01 por valor e mesma população em habitantes inteiros.'+maximos;
 const detalhes=maximos+' Valores acima de R$ 0,01 de diferença — '+monetarias+
  '. Anos com diferença em habitantes inteiros — '+inteiros+'. Lacunas divergentes — '+lacunas+'.';
 return (divergencias===1?'Uma diferença em '+primeira+'.':divergencias+' diferenças. Primeira em '+primeira+'.')+detalhes;
}
const atualizarConferenciaPrivada=(()=>{
 if(window.HF_MOTOR_PRIVADO!==true)return null;
 const parametros=document.querySelector('#ajustarCenario .parametros, #hfPremissasBody .parametros');
 if(!parametros)return null;
 const area=document.createElement('div'),botao=document.createElement('button'),aviso=document.createElement('div');
 area.className='nota-precos';
 area.style.marginTop='10px';
 botao.type='button';
 botao.className='hf-ed-btn';
 botao.textContent='Conferir projeção no servidor';
 aviso.setAttribute('role','status');
 area.append(botao,aviso);
 let geracao=0;
 function sessao(){
  const acesso=window.hfAccessControl,api=window.SupabaseIBS;
  if(window.HF_MOTOR_PRIVADO!==true||api?.isLocalMode?.()!==false||
     typeof api.projetarNoServidor!=='function'||acesso?.acessoValidado?.()!==true||
     acesso.isAdmin?.()!==true||acesso.podeVerAba?.('projecao')!==true)return null;
  const atual=api.getSession?.();
  return atual?.user?.id&&!atual.user.is_anonymous?atual:null;
 }
 function impedimento(){
  if(!model||model.city.code!==municipio.codigo)return 'Aguarde a atualização do município.';
  if(fechamento||model.cenario.tipoBase==='fechado'||dadosAnuais.size||subindicesAnuais.size||materialIndices.size){
   return 'Conferência indisponível com ajustes anuais ou fechamento importado.';
  }
  if(model.cenario.baseDestino==='consumo'&&!String(origemPesosConsumo??'').endsWith('(integrado)')){
   return 'A conferência requer a matriz de consumo integrada ao painel.';
  }
  if(model.cenario.categoria!=='base'&&camposCenario.some(c=>numeroDoCampo(c)!==model.cenario[c.dataset.param])){
   return 'Aplique as premissas antes de conferir.';
  }
  return '';
 }
 function atualizar(){
  geracao++;
  aviso.textContent='';
  if(!sessao()){area.remove();return;}
  if(!area.isConnected)parametros.append(area);
  aviso.textContent=impedimento();
  botao.disabled=!!aviso.textContent;
 }
 botao.addEventListener('click',async()=>{
  const inicial=sessao();
  if(!inicial||impedimento()){atualizar();return;}
  if(botao.disabled)return;
  const pedido=++geracao,atual=model,codigo=municipio.codigo,edicao=edicaoAnual;
  botao.disabled=true;
  aviso.textContent='Conferindo a projeção…';
  let mensagem;
  try{
   const resposta=await window.SupabaseIBS.projetarNoServidor(codigo,atual.cenario);
   mensagem=conferirSerieProtegida(codigo,atual.annual,resposta);
   if(resposta?.versao==='bbdd48301be539c6' && atual.cenario.categoria==='projetado'){
    mensagem+=' O servidor aplica o crescimento municipal do ISS e do ICMS até 2028. O painel aplica até 2032.';
   }
  }catch{
   mensagem='Não foi possível conferir agora. Tente novamente.';
  }
  if(pedido!==geracao)return;
  const final=sessao();
  if(!final||final.user.id!==inicial.user.id||final.access_token!==inicial.access_token||
     atual!==model||codigo!==municipio.codigo||edicao!==edicaoAnual||impedimento()){
   atualizar();return;
  }
  aviso.textContent=mensagem;
  botao.disabled=false;
 });
 parametros.addEventListener('input',e=>{if(e.target.matches('input[data-param]'))atualizar();});
 document.addEventListener('click',e=>{
  if(e.target.closest?.('#hfEdPremissasBtn,[data-hf-open-premissas]'))atualizar();
 },true);
 return atualizar;
})();

function redraw(){
 const ehBase=hfProjState.categoria==='base';
 const baseDest=baseDestinoAtiva();
 hfProjState.baseDestino=baseDest;
 const cenario={
  categoria:hfProjState.categoria,
  baseDestino:baseDest,
  modo:el('modoValores').value,
  modoPop:ehBase?'fixa':modoPopulacaoAtivo(),
  modoCrescimento:ehBase?'constante':modoCrescimentoNacionalAtivo(),
  tipoBase:fechamento?'fechado':'realizado',
  edicaoAnual
 };
 if(ehBase){
  cenario.ipca=0;
  cenario.receitaNacional=0;
  cenario.iss=0;
  cenario.icms=0;
  cenario.variacaoMunicipal=0;
  cenario.variacaoEstadual=0;
  cenario.localMunicipal=0;
  cenario.localEstadual=0;
  cenario.participacao=100;
 }else{
  for(const campo of camposCenario){
   if(campo.dataset.taxaPadrao!==undefined&&!campo.value.trim())campo.value=campo.defaultValue;
   const chave=campo.dataset.param,valor=numeroDoCampo(campo);
   const max=maximoDoCampo(campo);
   const valido=Number.isFinite(valor)&&valor>=Number(campo.dataset.min)&&valor<=max;
   campo.setAttribute('aria-invalid',String(!valido));
   if(!valido){
    el('status').textContent='Revise '+campo.labels[0].textContent+'. Mínimo: '+nf(Number(campo.dataset.min),1)+'%'+(Number.isFinite(max)?' · máximo: '+nf(max,1)+'%':'')+'.';
    return;
   }
   cenario[chave]=valor;
  }
 }
 const aliquotas=aliquotasPlenas(cenario);
 const fatores=[cenario.receitaNacional,cenario.iss,cenario.icms].map(taxa=>fatorNominal(taxa,cenario.ipca));
 if(fatores.some(f=>!Number.isFinite(1e12*Math.max(1,aliquotas.municipal,aliquotas.estadual)*Math.max(1,f)**(anoFinal-anoPrecos+2)))){
  el('status').textContent='A taxa informada excede a capacidade numérica da projeção.';return;
 }
 if(model&&model.cenario.categoria===cenario.categoria&&model.cenario.baseDestino===cenario.baseDestino&&model.cenario.edicaoAnual===edicaoAnual&&model.cenario.tipoBase===cenario.tipoBase&&model.cenario.modo===cenario.modo&&model.cenario.modoPop===cenario.modoPop&&model.cenario.modoCrescimento===cenario.modoCrescimento&&camposCenario.every(c=>model.cenario[c.dataset.param]===cenario[c.dataset.param])){
  el('status').textContent=ehBase?'Cenário Base (2026) aplicado.':'Cenário aplicado.';return true;
 }
 const _chaveSim=[municipio.codigo,cenario.categoria,cenario.baseDestino,cenario.edicaoAnual,cenario.tipoBase,cenario.modo,cenario.modoPop,cenario.modoCrescimento,...camposCenario.map(c=>cenario[c.dataset.param])].join('|');
 if(!window.__HF_SIM_CACHE__)window.__HF_SIM_CACHE__=new Map();
 const _hitSim=window.__HF_SIM_CACHE__.get(_chaveSim);
 const fecho=cenario.tipoBase==='fechado'?fechamento:null;
 let baseRevisada;
 if(_hitSim){
  populacaoAnual=_hitSim.populacaoAnual;
  baseRevisada=_hitSim.baseRevisada;
  model=_hitSim.model;
 }else{
  populacaoAnual=populacaoDoMunicipio(municipio,cenario.modoPop);
  baseRevisada=referenciasCom2026(base,true,fecho);
  model=simulate(baseRevisada,cenario,{guardarFila:true});
  window.__HF_SIM_CACHE__.set(_chaveSim,{populacaoAnual,baseRevisada,model});
  if(window.__HF_SIM_CACHE__.size>8)window.__HF_SIM_CACHE__.delete(window.__HF_SIM_CACHE__.keys().next().value);
 }
 atualizarConferenciaPrivada?.();
 guardarAjustesTributos(cenario);
 if(!ehBase){
  for(const campo of camposCenario)campo.setAttribute('aria-valuenow',cenario[campo.dataset.param]);
 }
 const aliqAtivas=aliquotasPlenas(cenario,baseRevisada);
 el('totalAliquotas').textContent=(aliqAtivas.municipal+aliqAtivas.estadual).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:2})+'%';
 const primeira=model.years[0];
 el('aliquotas2029').textContent='Em 2029, o cenário aplica '+nf(primeira.aliquotaMunicipal,2)+'% municipal e '+nf(primeira.aliquotaEstadual,2)+'% estadual.';
 atualizarControlesPremissasCenario(cenario);
 if(el('rotuloBaseAjuda'))el('rotuloBaseAjuda').textContent=rotuloBaseDestino(cenario.baseDestino);
 el('indiceIpea').textContent=nf(indiceIpeaPercentual(),8)+'%';
 if(el('nomeMunAjuda'))el('nomeMunAjuda').textContent=municipio.nome;if(el('nomeUfAjuda'))el('nomeUfAjuda').textContent=nomeUF();if(el('pesoSCIpea'))el('pesoSCIpea').textContent=pct(pesoEstadualPlanilha(),8);
 el('param-participacao').setAttribute('aria-valuemax',limiteParticipacao());
 if(el('resumoDestinoMunicipal')){
  const fonteDest=cenario.baseDestino==='consumo'?'matriz 4 Pilares v2 (POF 2024–2025 + Censo 2022 + SICONFI Estadual)':'aba IBS total por ente (IPEA/Legado)';
  el('resumoDestinoMunicipal').textContent=municipio.nome+' tem '+nf(indiceIpeaPercentual(),8)+'% do caixa municipal após a separação da parcela do DF, segundo a '+fonteDest+'.';
 }
 if(el('indiceSimulado'))el('indiceSimulado').textContent=nf(indiceIpeaPercentual()*cenario.participacao/100,8)+'%';
 const c=model.city;
 el('status').textContent=ehBase?'Cenário Base (2026) aplicado.':'Cenário aplicado.';
 ultimoBaseRevisadaCsv=baseRevisada;
 ultimoFechoCsv=fecho;
 extrasCsvProntos=false;
 _metodoModelRenderizado=null;
 _tabelaAnualModelRenderizado=null;
 _filaModelRenderizado=null;
 const somaAtual=model.years.reduce((s,z)=>s+z.pay,0);
 el('sum').textContent='R$ '+nf(somaAtual,2)+' mi';
 el('metodoAcumulado').textContent=el('sum').textContent;
 if(el('metodo')&&!el('metodo').hidden)atualizarTabelasMetodoSobDemanda();
 if(el('modalSerieAnual')?.classList.contains('open'))garantirTabelaAnualPronta();
 page=0;
 if(typeof hfFlow!=='undefined'){
  // Dispara atualização leve de estado para sincronizar botões e badges imediatamente
  window.dispatchEvent(new CustomEvent('hf:projecao-atualizada',{
   detail:{
    somenteEstado:true,
    skipComparador:true,
    categoria:hfProjState.categoria,
    baseDestino:model?.cenario?.baseDestino||baseDestinoAtiva(),
    preset:nomePresetAtivo(),
    alterados:contarParametrosAlterados(model?.cenario),
    modoValor:hfProjState.modoValor,
    escala:hfProjState.escala,
    metrica:hfProjState.metrica,
    horizonteModo:hfProjState.horizonteModo
   }
  }));
  hfFlow.invalidarEAtualizarVisiveis();
 }else{
  atualizarGraficoReceita();
  drawQueue();
  ultimaNarrativaSeguro=calcularNarrativaSeguro();
  window.dispatchEvent(new CustomEvent('hf:seguro-atualizado',{detail:ultimaNarrativaSeguro}));
  if(typeof comparador!=='undefined'&&el('projecao')&&el('projecao').hidden===false)comparador.atualizar();
 }
 return true}
function asci(s){return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
function drawQueue(cidadeNaFila=false){const y=model.years.find(z=>z.y===+el('ano').value),q=asci(el('busca').value.trim()),t=el('tipo').value;
 const encerrado=y.y>ultimoAnoSeguro;
 el('fimSeguro').hidden=!encerrado;
 el('criterioRazao').hidden=encerrado;
 if(el('csvFila'))el('csvFila').disabled=encerrado||!hfPodeExportarDados();
 el('verPosicaoFila').disabled=encerrado||y.T===0;
 el('exemploRazao').hidden=encerrado||y.T===0;
 if(encerrado||y.T===0){
  el('anoIndicadores').value=String(y.y);
  el('pos').textContent='—';el('razao').textContent='—';
  el('queueSummary').textContent=encerrado?'Seguro-receita encerrado em dezembro de 2096. Neste exercício não há fila nem repasses do seguro.':'Sem arrecadação nacional projetada neste exercício.';
  filtered=[];el('entes').innerHTML='';el('pagina').textContent='Sem distribuição';el('prev').disabled=el('next').disabled=true;return;
 }
 const fila=model.filaDoAno(y.y),c=fila.cidade;
 const ahead=fila.rows.slice(0,c.rank-1),mun=ahead.filter(z=>z.t==='M').length;
 el('anoIndicadores').value=String(y.y);
 el('pos').textContent=nf(c.rank,0)+'ª';el('razao').textContent=pct(c.razaoDezembro,4);
 el('valorPorCem').textContent='R$ '+nf(c.razaoDezembro*100,4);
 el('queueSummary').textContent='Em dezembro de '+y.y+', '+mun+' municípios e '+(ahead.length-mun)+' governos estaduais ou distrital precedem ' + municipio.nome + '. Igualar suas razões à da cidade consome '+pct(fila.custoCidade,4)+' do IBS nacional do mês. Seguro simulado de ' + municipio.nome + ' em dezembro: R$ '+nf(c.seguroDezembro,3)+' milhões. No ano, ' + municipio.nome + ' recebe R$ '+nf(c.pay,2)+' milhões. No Brasil, a soma dos repasses anuais é de R$ '+nf(fila.totalPago/1000,3)+' bilhões para uma reserva simulada de R$ '+nf(y.fund/1000,3)+' bilhões '+unidadeDaSerie(model.cenario)+'.';
 filtered=fila.rows.filter(z=>(!t||z.t===t)&&(!q||asci(z.name).includes(q)||asci(z.uf)===q));
 if(cidadeNaFila)page=Math.floor((c.rank-1)/50);
 const max=Math.max(1,Math.ceil(filtered.length/50));page=Math.max(0,Math.min(page,max-1));
 el('entes').innerHTML=filtered.slice(page*50,page*50+50).map(z=>{const esfCls=z.t==='M'?'is-m':z.t==='E'?'is-e':'is-df';const esfTxt=z.t==='M'?'Município':z.t==='E'?'Estado':'DF';return bodyRow(['<strong>'+z.rank+'º</strong>',z.uf,'<strong>'+escapeHTML(z.name)+'</strong>','<span class="fila-esf-badge '+esfCls+'">'+esfTxt+'</span>',nf(z.r,3),nf(z.ra,3),pct(z.razaoDezembro,4),nf(z.seguroDezembro,3),nf(z.pay)],z===c?'hi':'');}).join('');
 el('pagina').textContent=filtered.length?('Página '+(page+1)+' de '+max+' • '+nf(filtered.length,0)+' entes'):'Nenhum ente encontrado';el('prev').disabled=page===0;el('next').disabled=page+1>=max}
function csv(name,headers,rows,meta=[]){
 if(!hfPodeExportarDados())return;
 const enc=v=>'"'+String(typeof v==='number'?String(Math.round(v*1e9)/1e9).replace('.',','):v).replace(/"/g,'""')+'"';
 const linhasMeta=meta.map(row=>row.map(enc).join(';'));
 const content='\uFEFF'+[...linhasMeta,...[headers,...rows].map(row=>row.map(enc).join(';'))].join('\r\n');const url=URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
if(el('csvPopulacao'))el('csvPopulacao').onclick=()=>{
 if(!hfPodeExportarDados())return;
 const cabecalhos=['Ano','População de '+ufAtiva(),'Crescimento de '+ufAtiva()+' (%)','População de ' + municipio.nome,'Crescimento de ' + municipio.nome + ' (%)',municipio.nome + ' / '+ufAtiva()+' no ano (%)','Base da população de '+ufAtiva(),'Base da população de ' + municipio.nome];
 const linhas=Array.from(populacaoAnual,([ano,p])=>[
  ano,Math.round(p.popSC),p.taxaSC==null?'':100*p.taxaSC,Math.round(p.popItajai),
  p.taxaItajai==null?'':100*p.taxaItajai,100*p.popItajai/p.popSC,
  ano<anoInicialItajai?'Estimativa IBGE':ano<=ultimoAnoIBGE?'Projeção IBGE (Revisão 2024)':(ufAtiva()!=='SC'?'Taxa estadual de 2069 a 2070':'Extrapolação da tendência das taxas anuais entre 2063 e 2070'),
  fontePopItajai(ano)
 ]);
 csv(municipio.chave + '_'+ufAtiva()+'_populacao_2024_'+anoFinal,cabecalhos,linhas);
};
if(el('csvYears'))el('csvYears').onclick=()=>{
 if(!hfPodeExportarDados())return;
 garantirExtrasCsv();
 const colunas=colunasMemoriaReceita.flatMap(([,nome])=>[nome+' (R$ mi '+unidadeDaSerie(model.cenario)+')',nome+' · variação '+model.cenario.modo+' anual (%)']);
 const linhas=model.annual.map((z,i,serie)=>{
  const anterior=serie[i-1]??model.referencia2014;
  const valores=colunasMemoriaReceita.flatMap(([campo])=>{
   const delta=variacaoAnual(z[campo],anterior[campo]);
   return [z[campo],delta==null?'':delta*100];
  });
  const antes=seguroAnterior.get(z.y);
  const pop=populacaoAnual.get(z.y);
  return [z.y,z.situacao,ipcaDoAno(z.y,model.cenario),fatorMonetario(z.y,model.cenario),...valores,z.ibsBruto,z.taxaCGIBS,z.ibsAposCGIBS,z.T,z.fund,z.cut,z.nm,z.n==null?'':z.n-z.nm,z.share,antes,antes==null?'':z.pay-antes,pop&&Math.round(pop.popItajai),pop&&Math.round(pop.popSC),pop&&Math.round(pop.popBrasil),z.pesoAplicado==null?'':100*z.pesoAplicado,z.parcelaPop,z.deltaDest,z.deltaSeguro,z.deltaReceitaTotal,pop?.taxaSC==null?'':100*pop.taxaSC,pop?.taxaItajai==null?'':100*pop.taxaItajai,pop?100*pop.popItajai/pop.popSC:'',pop?fontePopItajai(z.y):'',z.issIntegral,z.icmsIntegral,z.somaSimulada,z.anoBaseRateio,z.popRateio&&Math.round(z.popRateio.popItajai),z.popRateio?.popSC,z.baseEstadualRateio,z.totalCotasSC,z.ipmIBS==null?null:100*z.ipmIBS,z.aliquotaMunicipal,z.aliquotaEstadual,model.cenario.participacao,z.indiceProprioPercentual,z.brutoSC,z.indiceSCPercentual,z.T==null?'':z.T*z.fracaoDestino,model.cenario.ipca,model.cenario.iss,model.cenario.icms,z.y>anoPrecos?taxaRealNacional(z.y,model.cenario):null,model.cenario.variacaoMunicipal,model.cenario.variacaoEstadual,z.corteDezembro==null?null:z.corteDezembro*100,z.h==null?null:100*z.h,z.f==null?null:100*z.f,z.fracaoDestino==null?null:100*z.fracaoDestino,z.liquido,z.localM,z.localE,z.piso==null?'':100*z.piso,z.erroMax,z.positivos,z.baixas,z.excessoSC,z.carrySC,model.cenario.tipoBase==='fechado'?'Fechamento importado':'Projeção de fechamento',model.histCoef*100,model.cotaHist*100,(dadosAnuais.get(z.y)||{}).fonte||'Premissa do painel',z.mRef,z.eRef,z.fracaoLegado==null?'':100*z.fracaoLegado].map(x=>x??'');
 });
 const cMeta=model.cenario,siconfiMeta=obterStatusSiconfi();
 const metaAuditoria=[
  ['# Observatorio IBS - Exportacao Auditavel da Serie Anual'],
  ['# Municipio',municipio.nome+' - '+ufAtiva(),'Codigo IBGE',municipio.codigo,'Validacao SICONFI',siconfiMeta.rotulo],
  ['# Gerado em',new Date().toLocaleString('pt-BR'),'Categoria',cMeta.categoria==='base'?'Cenario Base (2026)':'Cenario Projetado','BaseDestino',rotuloBaseDestino(cMeta.baseDestino),'Cenario',nomePresetAtivo(),'Unidade',rotuloMetricaAtiva(),'Populacao',cMeta.modoPop],
  ['# Parametros (%)','IPCA='+nf(cMeta.ipca,2),'RecNac='+nf(cMeta.receitaNacional,2),'ModoCrescNac='+(cMeta.modoCrescimento||'constante'),'ISS='+nf(cMeta.iss,2),'ICMS='+nf(cMeta.icms,2),'VarAliqMun='+nf(cMeta.variacaoMunicipal,2),'VarAliqEst='+nf(cMeta.variacaoEstadual,2),'Participacao='+nf(cMeta.participacao,2)]
 ];
 const ipm=ipmIcmsDoCenario(cMeta);
 if(ipm)metaAuditoria.push([
  '# IPM-ICMS',ipm.uf,ipm.implicito?'Participação estimada de 2026 (%)':'IPM de 2026 (%)',ipm.ipm2026,
  'IPM de 2027 (%)',ipm.ipm2027,'Situação de 2027',ipm.situacao,'Crescimento estadual real anual (%)',cMeta.icms
 ]);
 const premissaIcms=ipm?'Taxa real anual do ICMS estadual ('+ipm.uf+') de 2027 a 2032 (%)':'Taxa real anual da cota municipal do ICMS de 2027 a 2032 (%)';
 csv(municipio.chave + '_revisado_receita_anual_'+model.cenario.modo+'_'+municipio.receitas[0][0]+'_'+anoFinal,['Ano','Situação','IPCA anual aplicado (%)','Multiplicador aplicado ao valor do exercício',...colunas,'IBS total bruto de ' + municipio.nome + ' (R$ mi '+unidadeDaSerie(model.cenario)+')','Percentual de custeio do CGIBS utilizado (%)','IBS de ' + municipio.nome + ' após custeio e antes do Fundeb (R$ mi '+unidadeDaSerie(model.cenario)+')','IBS Brasil às alíquotas de referência (R$ mi '+unidadeDaSerie(model.cenario)+')','Seguro Brasil (R$ mi '+unidadeDaSerie(model.cenario)+')','Corte normalizado em dezembro','Municípios beneficiários','Estados e DF beneficiários','Fração RMR nacional','Seguro anterior 2019–2025 (R$ mi '+unidadeDaSerie(model.cenario)+')','Diferença do seguro após incluir 2026 (R$ mi '+unidadeDaSerie(model.cenario)+')','População de ' + municipio.nome,'População de '+ufAtiva(),'População do Brasil','Peso populacional aplicado na cota estadual (%)','Parcela populacional incluída na cota-parte do IBS estadual (R$ mi '+unidadeDaSerie(model.cenario)+')','Variação do destino ante peso de 2026 (R$ mi '+unidadeDaSerie(model.cenario)+')','Variação do seguro ante peso de 2026 (R$ mi '+unidadeDaSerie(model.cenario)+')','Variação da soma das receitas ante peso de 2026 (R$ mi '+unidadeDaSerie(model.cenario)+')','Crescimento de '+ufAtiva()+' (%)','Crescimento de ' + municipio.nome + ' (%)','População ' + municipio.nome + ' / '+ufAtiva()+' (%)','Fonte da população de ' + municipio.nome,'ISS sem substituição pelo IBS (R$ mi '+unidadeDaSerie(model.cenario)+')','Cota ICMS sem substituição pelo IBS (R$ mi '+unidadeDaSerie(model.cenario)+')','Soma de ISS e cota ICMS sem substituição pelo IBS (R$ mi '+unidadeDaSerie(model.cenario)+')','Ano-base do rateio populacional','População de ' + municipio.nome + ' no ano-base do rateio','População de '+ufAtiva()+' no ano-base do rateio','Base distribuível estimada do IBS de '+ufAtiva()+' (R$ mi '+unidadeDaSerie(model.cenario)+')','25% destinados aos municípios de '+ufAtiva()+' (R$ mi '+unidadeDaSerie(model.cenario)+')','IPM-IBS projetado de ' + municipio.nome + ' (%)','Referência municipal aplicada no exercício (%)','Referência estadual aplicada no exercício (%)','Participação de ' + municipio.nome + ' na receita (% do índice recalibrado)','Participação de ' + municipio.nome + ' no IBS nacional de destino (%)','IBS estadual após retenções e diferença de alíquota, antes dos ajustes do art. 118 · '+ufAtiva()+' (R$ mi '+unidadeDaSerie(model.cenario)+')','Participação estadual bruta de '+ufAtiva()+' no IBS nacional de destino (%)','IBS nacional de destino antes do custeio (R$ mi '+unidadeDaSerie(model.cenario)+')','Premissa de IPCA de 2030 em diante (%)','Variação real da arrecadação de ISS no Município entre 2027 e 2028 (%)',premissaIcms,'Crescimento real aplicado à receita nacional (%)','Variação relativa da alíquota municipal (%)','Variação relativa da alíquota estadual (%)','Corte de dezembro · média mensal sobre a referência ajustada (%)','Repartição histórica (% do IBS nacional)','Seguro (% do IBS nacional)','Destino (% do IBS nacional)', 'Receita líquida após Fundeb e CGIBS (R$ mi)','Alíquota própria ' + municipio.nome + ' (%)','Alíquota própria '+ufAtiva()+' (%)','Piso da referência (%)','Maior diferença mensal da reserva (R$ mi)','Multas e juros '+ufAtiva()+' (R$ mi)','Compensações e devoluções '+ufAtiva()+' (R$ mi)','Insuficiência estadual do período (R$ mi)','Saldo estadual a compensar (R$ mi)','Hipótese 2026','Coeficiente do Fundo (%)','Parcela histórica vinculada ao ICMS (%)','Fonte do ajuste anual','IBS nacional municipal à referência (R$ mi '+unidadeDaSerie(model.cenario)+')','IBS nacional estadual à referência (R$ mi '+unidadeDaSerie(model.cenario)+')','ISS e ICMS remanescentes (% da alíquota anterior)'],linhas,metaAuditoria);
};
if(el('csvFila'))el('csvFila').onclick=()=>{
 if(!hfPodeExportarDados())return;
 const y=model.years.find(z=>z.y===+el('ano').value);csv('Fila_nacional_IBS_revisado_'+model.cenario.modo+'_'+y.y,['Posicao','UF','Esfera','Ente','RMR mi de referência','RMR ajustada mi de referência','Participação destino anual','Participação de destino na janela de dezembro','Razão normalizada em dezembro','Seguro anual (R$ mi '+unidadeDaSerie(model.cenario)+')','Razão de dezembro · média mensal sobre a referência ajustada (%)','Seguro em dezembro (R$ mi '+unidadeDaSerie(model.cenario)+')'],filtered.map(z=>[z.rank,z.uf,z.t,z.name,z.r,z.ra,z.d,z.dFila,z.q,z.pay,100*z.razaoDezembro,z.seguroDezembro]))};
const seletorMunicipio=el('municipioConsulta');
const textoMunicipal=[];
const textos=document.createTreeWalker(document.querySelector('main'),NodeFilter.SHOW_TEXT);
while(textos.nextNode()){
 const no=textos.currentNode;
 if(/Itajaí|Santa Catarina|\bSC\b/.test(no.nodeValue)&&!no.parentElement.closest('#municipioConsulta,#fonteContasMunicipais,#fonteParcialMunicipal,#metodoFp,#hfPerfilMunicipio')){
  textoMunicipal.push([no,no.nodeValue]);
 }
}
const atributosMunicipais=[...document.querySelectorAll('main [aria-label]')].flatMap(no=>{
 const original=no.getAttribute('aria-label');
 return /Itajaí|Santa Catarina|\bSC\b/.test(original)?[[no,original]]:[];
});
const fontesItajai=['fonteContasMunicipais','fonteParcialMunicipal'].map(id=>el(id).innerHTML);
const seletorUF=el('ufConsulta'),buscaMunicipio=el('nomeMunicipioBusca');
const perfisPorUF=new Map(Object.keys(nacional2026.ufs).map(uf=>[uf,[]]));
for(const perfil of perfisMunicipais)perfisPorUF.get(perfil.uf).push(perfil);
for(const perfis of perfisPorUF.values())perfis.sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'));
seletorUF.replaceChildren(...Object.entries(nacional2026.ufs).sort((a,b)=>a[1].localeCompare(b[1],'pt-BR')).map(([uf,nome])=>new Option(uf+' · '+nome,uf)));
function listarMunicipios(uf,codigo){
 seletorMunicipio.replaceChildren(...perfisPorUF.get(uf).map(p=>new Option(p.nome,p.codigo)));
 seletorMunicipio.value=String(codigo??perfisPorUF.get(uf)[0].codigo);
}
seletorUF.value=ufAtiva();
listarMunicipios(ufAtiva(),municipio.codigo);
seletorUF.onchange=()=>{listarMunicipios(seletorUF.value);seletorMunicipio.onchange()};
const normalizarBusca=texto=>asci(texto).replace(/[^a-z0-9]+/g,' ').trim();
const catalogoNacional=perfisMunicipais.map(cidade=>({
 cidade,nome:normalizarBusca(cidade.nome),chave:normalizarBusca(cidade.nome+' '+cidade.uf),
 rotulo:cidade.nome+' · '+cidade.uf,codigo:String(cidade.codigo)
})).sort((a,b)=>a.rotulo.localeCompare(b.rotulo,'pt-BR'));

function configurarBuscaNacional(campo,lista,status,aoEscolher,{botao,somenteAoDigitar=false}={}){
 let resultados=[],ativo=-1,exibidos=0,consulta=null;
 const idOpcao=i=>lista.id+'-'+i;
 function fechar(){
  lista.hidden=true;
  campo.setAttribute('aria-expanded','false');
  campo.removeAttribute('aria-activedescendant');
 }
 function maisResultados(){
  const fim=Math.min(exibidos+50,resultados.length);
  const itens=[];
  for(let i=exibidos;i<fim;i++){
   itens.push('<li id="'+idOpcao(i)+'" role="option" aria-selected="false" data-indice="'+i+'">'+escapeHTML(resultados[i].rotulo)+'</li>');
  }
  if(itens.length)lista.insertAdjacentHTML('beforeend',itens.join(''));
  exibidos=fim;
 }
 function destacar(i,rolar=false){
  if(ativo>=0)el(idOpcao(ativo))?.setAttribute('aria-selected','false');
  ativo=i;
  if(i<0){campo.removeAttribute('aria-activedescendant');return;}
  while(exibidos<=i)maisResultados();
  const opcao=el(idOpcao(i));
  opcao.setAttribute('aria-selected','true');campo.setAttribute('aria-activedescendant',opcao.id);
  if(rolar)opcao.scrollIntoView({block:'nearest'});
 }
 function atualizar(mostrar=true){
  consulta=normalizarBusca(campo.value);
  ativo=-1;exibidos=0;lista.innerHTML='';lista.scrollTop=0;
  status.textContent='';
  if(somenteAoDigitar&&!consulta){resultados=[];fechar();return;}
  const exatos=[],prefixos=[],outros=[];
  for(const item of catalogoNacional){
   if(consulta===item.chave||consulta===item.codigo||consulta===item.nome)exatos.push(item);
   else if(item.chave.startsWith(consulta)||item.codigo.startsWith(consulta))prefixos.push(item);
   else if(item.chave.includes(consulta))outros.push(item);
  }
  resultados=exatos.concat(prefixos,outros);
  if(!resultados.length){
   fechar();status.textContent='Município não encontrado. Confira o nome ou o código IBGE.';return;
  }
  const preferido=consulta&&exatos.length<=1?0:-1;
  if(!mostrar){fechar();ativo=preferido;return;}
  maisResultados();lista.hidden=false;campo.setAttribute('aria-expanded','true');
  destacar(preferido);
 }
 function escolher(item){
  fechar();
  aoEscolher(item);
  consulta=null;
 }
 function confirmar(){
  if(campo.disabled)return;
  if(consulta!==normalizarBusca(campo.value)||(!somenteAoDigitar&&lista.hidden))atualizar(!somenteAoDigitar);
  if(somenteAoDigitar&&!consulta){status.textContent='Digite o nome ou o código IBGE do município.';return;}
  if(ativo>=0){escolher(resultados[ativo]);return;}
  if(resultados.length)status.textContent=consulta?'Escolha a UF na lista com as setas ou clique no município.':'Digite o nome ou o código IBGE do município.';
 }
 campo.oninput=()=>atualizar(!somenteAoDigitar||document.activeElement===campo);
 if(somenteAoDigitar)campo.onblur=fechar;
 else campo.onfocus=()=>atualizar();
 campo.onkeydown=e=>{
  if(e.isComposing||e.keyCode===229)return;
  if(e.key==='Enter'){e.preventDefault();if(!e.repeat)confirmar();return;}
  if(e.key==='Escape'){fechar();return;}
  if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;
  if(somenteAoDigitar&&lista.hidden)return;
  e.preventDefault();
  if(lista.hidden||consulta!==normalizarBusca(campo.value))atualizar();
  if(resultados.length)destacar(Math.min(resultados.length-1,Math.max(0,ativo+(e.key==='ArrowDown'?1:-1))),true);
 };
 lista.onmousedown=e=>e.preventDefault();
 lista.onclick=e=>{
  const opcao=e.target.closest('[data-indice]');
  if(opcao&&!lista.hidden)escolher(resultados[Number(opcao.dataset.indice)]);
 };
 lista.onscroll=()=>{
  if(!lista.hidden&&lista.scrollTop+lista.clientHeight>=lista.scrollHeight-20)maisResultados();
 };
 const buscaContainer=campo.closest('[role="search"]');
 buscaContainer.onfocusout=e=>{
  if(!e.currentTarget.contains(e.relatedTarget))fechar();
 };
 document.addEventListener('click',e=>{
  if(!lista.hidden&&!buscaContainer.contains(e.target))fechar();
 });
 if(botao)botao.onclick=confirmar;
}

configurarBuscaNacional(buscaMunicipio,el('opcoesBuscaMunicipio'),el('statusBuscaMunicipio'),item=>{
 const cidade=item.cidade;
 if(cidade.codigo!==municipio.codigo){
  seletorUF.value=cidade.uf;
  listarMunicipios(cidade.uf,cidade.codigo);
  seletorMunicipio.onchange();
 }
 buscaMunicipio.value=item.rotulo;
 el('statusBuscaMunicipio').textContent='';
});
const rubricasValidacao=['ISS','Cota-parte bruta do ICMS'];
const valorAuditado=v=>v==null?null:v/100;
const cacheAuditoriaEmVoo=new Map();
function registrosValidacao(codigo){
 return auditoriaReceitas.registros[codigo]||[];
}
async function garantirAuditoriaMunicipio(codigo){
 if(!codigo||auditoriaReceitas.registros[codigo]){
  return auditoriaReceitas.registros[codigo]||[];
 }
 if(cacheAuditoriaEmVoo.has(codigo)){
  return cacheAuditoriaEmVoo.get(codigo);
 }
 const promessa=(async()=>{
  try{
   const resp=await fetch((window.IBS_API_BASE||'')+'/api/v1/auditoria/'+encodeURIComponent(codigo));
   if(!resp.ok)throw new Error('HTTP '+resp.status);
   const d=await resp.json();
   auditoriaReceitas.registros[codigo]=d.registros||[];
   if(d.estimativas!=null)auditoriaReceitas.estimativas[codigo]=d.estimativas;
   if(d.matrizes!=null)auditoriaReceitas.matrizes[codigo]=d.matrizes;
   if(d.repassesFecam!=null)auditoriaReceitas.repassesFecam[codigo]=d.repassesFecam;
   if(d.siope!=null)auditoriaReceitas.siope[codigo]=d.siope;
   if(d.fontesLocais!=null)auditoriaReceitas.fontesLocais[codigo]=d.fontesLocais;
   return auditoriaReceitas.registros[codigo];
  }catch(err){
   console.warn('Falha ao carregar auditoria do município '+codigo+':',err);
   auditoriaReceitas.registros[codigo]=[];
   return [];
  }finally{
   cacheAuditoriaEmVoo.delete(codigo);
  }
 })();
 cacheAuditoriaEmVoo.set(codigo,promessa);
 return promessa;
}
function renderizarLinhasValidacao(codigo){
 if(cacheAuditoriaEmVoo.has(codigo)&&!auditoriaReceitas.registros[codigo]){
  el('linhasValidacaoReceitas').innerHTML='<tr><td colspan="4">Carregando registros de validação…</td></tr>';
  return;
 }
 const itens=registrosValidacao(codigo);
 el('linhasValidacaoReceitas').innerHTML=itens.length
  ?itens.map(([ano,i,,,,valor,status,motivo])=>
     bodyRow([ano,rubricasValidacao[i],nf(valorAuditado(valor)),(status===0?'Pendente. ':'')+escapeHTML(auditoriaReceitas.motivos[motivo])])
    ).join('')
  :'<tr><td colspan="4">Nenhum registro de validação disponível para este município.</td></tr>';
}
function atualizarValidacaoReceitas(){
 const a=auditoriaReceitas.resumo||{};
 const total=[0,1,2,3,4,5,7].reduce((s,k)=>s+(a[k]||0),0);
 el('resumoValidacaoReceitas').textContent=nf(a.municipios,0)+' municípios e '+nf(total,0)+
  ' registros anuais de 2019 a 2025. '+nf(a.corrigidas||0,0)+' valores substituídos e '+nf(a[0]||0,0)+
  ' pendentes. A MSC conciliou '+nf(a.mscConciliados||0,0)+' de '+nf(a.mscConsultados||0,0)+
  ' valores consultados. As fontes complementares conciliaram '+nf((a.fecamConciliados||0)+(a.siopeConciliados||0)+(a.locaisConciliados||0),0)+' valores. Para 2026, '+nf(a.paresAceitos||0,0)+' pares parciais aceitos e '+nf(a.acumuladosCorrigidos||0,0)+
  ' bases parciais de 2025 corrigidas.';
 const codAtivo=municipio.codigo;
 renderizarLinhasValidacao(codAtivo);
 if(!auditoriaReceitas.registros[codAtivo]){
  garantirAuditoriaMunicipio(codAtivo).then(()=>{
   if(municipio.codigo===codAtivo&&model){
    renderizarLinhasValidacao(codAtivo);
    atualizarBaseMunicipal(model.cenario);
   }
  });
 }
}
const NOMES_MESES_COMP=['','janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const nomeMesComp=m=>NOMES_MESES_COMP[Number(m)]||'setembro';
function atualizarBaseMunicipal(cenario){
 atualizarValidacaoReceitas();
 const {iss,icms}=projecaoDe2026(cenario.tipoBase);
 const importado=cenario.tipoBase==='fechado';
 const situacao=importado?'fechamento importado':'projetado';
 const [,iss2023,icms2023]=municipio.receitas.find(([ano])=>ano===2023);
 const linhas=[
  ['ISS',milhoes(iss2023),iss],
  ['Cota-parte bruta do ICMS',milhoes(icms2023),icms],
  ['Total',iss2023==null||icms2023==null?null:milhoes(iss2023+icms2023),iss+icms]
 ];
 function crescimento(inicial,final){
  const taxa=variacaoAnual(final,inicial);
  return taxa===null?'Sem base de comparação':pct(taxa);
 }
 el('linhasBase').innerHTML=linhas.map(([nome,inicial,final])=>bodyRow([nome,nf(inicial),nf(final),crescimento(inicial,final)])).join('');
 el('situacaoBase').textContent='2026 ('+situacao+')';
 el('periodoBase').textContent='ISS e cota-parte bruta do ICMS de '+municipio.nome+', em R$ milhões nominais. Comparação entre o realizado de 2023 e '+(importado?'o fechamento importado de 2026. Fonte informada: '+(fechamento?.fonte||'não informada'):'a projeção de fechamento de 2026.');
 el('periodoSerie').textContent=importado?'O histórico inclui o fechamento importado de 2026. A projeção começa em 2027.':'O histórico realizado vai até 2025. A projeção começa em 2026.';
 const cobertura=el('coberturaMunicipal');
 const taxas=fatoresMunicipais2026(municipio);
 const auditoria=registrosValidacao(municipio.codigo);
 const pendentes=auditoria.filter(r=>r[6]===0).length;
 const alternativas=importado?[]:auditoria.filter(r=>r[0]===2026&&r[6]===9);
 cobertura.hidden=!alternativas.length&&!pendentes&&!ehCeara();
 cobertura.textContent=(ehCeara()?'Cota do IBS estimada com indicadores do IPECE. ':'')+
  (pendentes?nf(pendentes,0)+' rubrica(s) do histórico pendente(s) de validação. Consulte a Metodologia. ':'')+
  alternativas.map(r=>rubricasValidacao[r[1]]+' de 2026: '+auditoriaReceitas.motivos[r[7]]+'.').join(' ');
 if(importado){
  el('resumoBaseMunicipal').textContent='Fechamento importado de 2026 para '+municipio.nome+'. ISS de R$ '+nf(iss)+' milhões e cota-parte bruta do ICMS de R$ '+nf(icms)+' milhões. Fonte informada: '+(fechamento?.fonte||'não informada')+'.';
  return;
 }
 const detalhes=taxas.map((t,i)=>{
  if(i===0&&municipio.codigo===codigoCamposNovos){
   const a=issCamposNovos2026;
   return 'ISS de Campos Novos (R$ milhões nominais): R$ '+nf(a.acumulado)+' milhões até '+nomeMesComp(a.mes)+', menos R$ '+nf(a.extraordinario)+
    ' milhões de receita extraordinária (E). O saldo (S) de R$ '+nf(a.saldo)+' milhões equivale à média mensal (M) de R$ '+
    nf(a.mediaMensal)+' milhões. O ISS recorrente (T1) é de R$ '+nf(a.recorrente)+
    ' milhões e serve de base a partir de 2027. Ao reincorporar a receita extraordinária, o fechamento estimado (T2) é de R$ '+
    nf(a.total)+' milhões e integra a média de referência de 2019 a 2026.';
  }
  const proj='projeção 2026 de R$ '+nf(i===0?iss:icms)+' milhões';
  const conferencia=auditoria.find(r=>r[0]===2026&&r[1]===i);
  if(conferencia?.[6]===9)return t.rotulo+': '+auditoriaReceitas.motivos[conferencia[7]].toLowerCase()+', '+proj+'.';
  return t.rotulo+': '+(t.observado?'R$ '+nf(t.anterior)+' milhões de janeiro a '+nomeMesComp(t.mes)+' de 2025 e R$ '+nf(t.atual)+' milhões no mesmo período de 2026, variação de '+pct(t.fator-1,2):(t.anualizado?'acumulado de R$ '+nf(t.atual)+' milhões até '+nomeMesComp(t.mes)+' de 2026 anualizado':'hipótese de '+pct(t.fator-1,2)))+', '+proj+'.';
 });
 const base=municipio.codigo===codigoCamposNovos?'Fechamento estimado de 2026. ':
  'Projeção de fechamento de 2026 a partir dos totais anuais de 2025. ';
 el('resumoBaseMunicipal').textContent=base+detalhes.join(' ');
}
function atualizarRotulosMunicipais(){
 const nome=municipio.nome;
 el('metodoPopOutrasUF').hidden=ufAtiva()==='SC';
 el('notaDCAItajai').hidden=municipio.codigo!==4208203;
 el('fonteAlfredoWagner').hidden=municipio.codigo!==4200705;
 el('fonteArvoredo').hidden=municipio.codigo!==4201653;

 for(const node of document.querySelectorAll('[data-so-sc]'))node.hidden=ufAtiva()!=='SC';
 for(const node of document.querySelectorAll('[data-so-ce]'))node.hidden=!ehCeara();
 for(const node of document.querySelectorAll('[data-so-ba]'))node.hidden=!ehBahia();
 for(const [no,original] of textoMunicipal)no.nodeValue=original.replaceAll('Itajaí',nome).replaceAll('Santa Catarina',nomeUF()).replace(/\bSC\b/g,ufAtiva());
 for(const [no,original] of atributosMunicipais)no.setAttribute('aria-label',original.replaceAll('Itajaí',nome).replaceAll('Santa Catarina',nomeUF()).replace(/\bSC\b/g,ufAtiva()));
 document.title='Horizonte Fiscal · '+nome+' · '+ufAtiva();

 for(const tabela of document.querySelectorAll('.ajuste-tabela table')){
  cabecalhosPorTabela.set(tabela.id,Array.from(tabela.tHead.rows[0].cells,th=>th.textContent.trim()));
 }
 const componentes=temIPMProprio()?rateioUF()[nome]:null;
 if(el('nomeMunAjuda'))el('nomeMunAjuda').textContent=municipio.nome;if(el('nomeUfAjuda'))el('nomeUfAjuda').textContent=nomeUF();if(el('pesoSCIpea'))el('pesoSCIpea').textContent=pct(pesoEstadualPlanilha(),8);
 el('resumoRateioMunicipal').textContent=componentes?'Na prévia de 2027, '+nome+' tem '+nf(componentes[0],10)+'% no índice de educação e '+nf(componentes[1],8)+'% no ambiental.':'';
 const baseAtualCidade=baseDestinoAtiva();
 if(el('rotuloBaseAjuda'))el('rotuloBaseAjuda').textContent=rotuloBaseDestino(baseAtualCidade);
 const fonteCidade=baseAtualCidade==='consumo'?'matriz 4 Pilares v2 (POF 2024–2025 + Censo 2022 + SICONFI Estadual)':'aba IBS total por ente (IPEA/Legado)';
 el('resumoDestinoMunicipal').textContent=nome+' tem '+nf(indiceIpeaPercentual(),8)+'% do caixa municipal após a separação da parcela do DF, segundo a '+fonteCidade+'.';
 el('indiceIpea').textContent=nf(indiceIpeaPercentual(),8)+'%';
 el('param-participacao').setAttribute('aria-valuemax',limiteParticipacao());
 if(municipio.codigo===perfisMunicipais[0].codigo){
  ['fonteContasMunicipais','fonteParcialMunicipal'].forEach((id,i)=>el(id).innerHTML=fontesItajai[i]);
 }else{
  el('fonteContasMunicipais').textContent='Contas de '+nome+'. A série histórica usa os demonstrativos do Siconfi e os ajustes registrados na base municipal. ' +(municipio.notaHistorica??'')+ '';
  if(municipio.codigo===codigoCamposNovos){
   el('fonteParcialMunicipal').textContent='Execução parcial de 2026. Tesouro Nacional · MSC consolidada. Para o ISS, usa-se a média mensal de janeiro a '+nomeMesComp(issCamposNovos2026.mes)+' após deduzir a receita extraordinária. A cota-parte do ICMS usa a comparação entre os mesmos meses de 2025 e 2026.';
  }else{
   const temMsc26=Boolean(municipio.parcial)||fatoresMunicipais2026(municipio).some(t=>t.observado||t.anualizado);
   el('fonteParcialMunicipal').textContent=temMsc26?'Execução parcial de 2026 (MSC/SICONFI). Comparação entre os mesmos meses de 2025 e 2026 por rubrica, conforme o último corte disponível.'+(municipio.fonteParcial?' '+municipio.fonteParcial:''):'Projeção de 2026. A tabela de validação das receitas municipais identifica a base usada para cada rubrica.';
  }
 }
 if(typeof perfilMunicipioModule!=='undefined')perfilMunicipioModule.atualizar();
}
seletorMunicipio.onchange=()=>{
 buscaMunicipio.value='';el('statusBuscaMunicipio').textContent='';
 const anterior=ufAtiva();
 municipio=perfisMunicipais.find(p=>p.codigo===Number(seletorMunicipio.value));
 if(ufAtiva()!==anterior){
  for(const [ano,regra] of dadosAnuais){
   const nacional=parametrosNacionaisDoAno(regra);
   if(Object.keys(nacional).length)dadosAnuais.set(ano,{...nacional,fonte:regra.fonte});
   else dadosAnuais.delete(ano);
  }
  subindicesAnuais.clear();materialIndices.clear();
 }

 populacaoAnual=populacaoDoMunicipio(municipio);
 atualizarRotulosMunicipais();
 configurarCrescimentosMunicipais();
 edicaoAnual++;
 if(numeroDoCampo(el('param-participacao'))>limiteParticipacao())el('param-participacao').value=el('param-participacao').defaultValue;
 redraw();
 lerExercicio();
};


// === Carregador sob demanda dos módulos da pasta js/modulos/ (Etapa 3 · v74) ===
var diagnostico, equilibrioFiscal, recursosLivresEquilibrio, panoramaSiconfiEquilibrio,
    demografiaModule, explorador2100, evolucaoModule, novasAbasModule;

const HF_MODS = window.__HF_MODS__ = window.__HF_MODS__ || {};
const HF_MODULOS_ESTADO = window.__HF_MOD_LOADED__ = window.__HF_MOD_LOADED__ || {};
const HF_MODULOS_PROMESSAS = new Map();
const HF_MODULO_POR_SECAO = {
 issIcms: 'tributario',
 transicaoReceita: 'tributario',
 ibsMunicipal: 'tributario',
 cotaIbsEstadual: 'tributario',
 diagnostico: 'diagnostico',
 demografia: 'demografia',
 evolucaoReceita: 'evolucao',
 evolucaoDespesa: 'evolucao',
 equilibrioFiscal: 'equilibrio'
};

function moduloInstanciado(nome){
 if(nome==='tributario')return Boolean(HF_MODS.novasAbas||novasAbasModule);
 if(nome==='diagnostico')return Boolean(HF_MODS.diagnostico||diagnostico);
 if(nome==='demografia')return Boolean(HF_MODS.demografia||demografiaModule||HF_MODS.explorador2100||explorador2100);
 if(nome==='evolucao')return Boolean(HF_MODS.evolucao||evolucaoModule);
 if(nome==='equilibrio')return Boolean(HF_MODS.equilibrio||equilibrioFiscal);
 if(nome==='msc_referencias')return Boolean(window.HFReferenciasMSC);
 if(nome==='msc_conciliacao')return Boolean(window.HFConciliacaoMSC);
 if(nome==='msc_complementos')return Boolean(window.HFComplementosMSC);
 if(nome==='previdencia_referencias')return Array.isArray(window.HFPrevidenciaControles);
 if(nome==='receitas_fundeb')return Boolean(window.HFReceitasFundeb);
 if(nome==='rendimentos_depositos')return Boolean(window.HFRendimentosDepositos);
 if(nome==='recursos_540')return Boolean(window.HFRecursos540);
 if(nome==='msc_consulta')return Boolean(window.HFConsultaMSC);
 if(nome==='despesas_livres')return typeof window.HFDespesasLivres?.atualizar==='function';
 return Boolean(HF_MODULOS_ESTADO[nome]);
}

function mostrarAvisoModuloAusente(nome){
 const idBanner='hfModMissingBanner';
 if(document.getElementById(idBanner))return;
 const host=document.querySelector('#hfDashboardView main');
 if(!host)return;
 const div=document.createElement('div');
 div.id=idBanner;
 div.setAttribute('role','alert');
 div.style.cssText='margin:0 0 14px;padding:11px 14px;border-radius:10px;background:#FEF2F2;border:1px solid #FECACA;color:#991B1B;font-size:var(--hf-fs-controle);line-height:1.45;';
 div.innerHTML='<strong>Módulo js/modulos/'+escapeHTML(nome)+'.js não encontrado no servidor.</strong> Envie a pasta <code>js/modulos/</code> (tributario.js, diagnostico.js, demografia.js, evolucao.js e equilibrio.js) para o repositório no GitHub e recarregue a página.';
 host.insertBefore(div,host.firstChild);
}

function garantirModuloApp(nome){
 if(!nome)return Promise.resolve(true);
 if(HF_MODULOS_ESTADO[nome]&&moduloInstanciado(nome))return Promise.resolve(true);
 if(HF_MODULOS_PROMESSAS.has(nome))return HF_MODULOS_PROMESSAS.get(nome);
 const v=String(window.HF_ASSET_VERSION||'74');
 const candidatos=[
  'js/modulos/'+nome+'.js?v='+v,
  'js/modulos/mod_'+nome+'.js?v='+v,
  'modulos/'+nome+'.js?v='+v,
  'js/'+nome+'.js?v='+v,
  'js/mod_'+nome+'.js?v='+v,
  nome+'.js?v='+v,
  'mod_'+nome+'.js?v='+v
 ];
 const carregarIdx=idx=>new Promise((resolve,reject)=>{
  if(idx>=candidatos.length){
   reject(new Error('Módulo não encontrado: '+nome));
   return;
  }
  const src=candidatos[idx];
  const s=document.createElement('script');
  s.src=src;
  s.async=true;
  s.onload=()=>{
   if(moduloInstanciado(nome)){
    HF_MODULOS_ESTADO[nome]=true;
    resolve(true);
   }else{
    s.remove();
    carregarIdx(idx+1).then(resolve,reject);
   }
  };
  s.onerror=()=>{
   s.remove();
   carregarIdx(idx+1).then(resolve,reject);
  };
  document.head.appendChild(s);
 });
 const prom=carregarIdx(0).catch(err=>{
  HF_MODULOS_PROMESSAS.delete(nome);
  console.error('[hfModulos] Falha ao carregar módulo '+nome+':',err);
  mostrarAvisoModuloAusente(nome);
  return false;
 });
 HF_MODULOS_PROMESSAS.set(nome,prom);
 return prom;
}
window.hfGarantirModulo=garantirModuloApp;

const HF_SCROLL_PANES=['issIcms','ibsMunicipal','cotaIbsEstadual','transicaoReceita','fila','projecao','demografia','evolucaoReceita','evolucaoDespesa','equilibrioFiscal'];
const HF_STANDALONE_PANES=['diagnostico','cashback','regimesDiferenciados','fundoDesenvolvimentoRegional','origemDestino','metodo','novidades'];
const HF_SCROLL_SET=new Set(HF_SCROLL_PANES);

function hfServidorLocalVerificado(){
 return window.SupabaseIBS?.isLocalMode?.()===true&&
  ['http:','https:'].includes(location.protocol)&&['localhost','127.0.0.1','[::1]'].includes(location.hostname);
}
function hfPodeVerAba(id){
 try{
  const controle=window.hfAccessControl;
  if(typeof controle?.acessoValidado!=='function'||typeof controle.podeVerAba!=='function')return hfServidorLocalVerificado();
  return controle.acessoValidado()===true&&controle.podeVerAba(id)===true;
 }catch{return false;}
}
const hfFlow=(()=>{
 let modoAtual='scroll';
 let paneAtivo=HF_SCROLL_PANES[0];
 let versaoDados=1;
 let scrollLockUntil=0;
 let rafSpy=0;
 let iniciado=false;
 const versaoRenderizada=new Map();
 const secoesNaTela=new Set();

 function painelVisivel(){
  const dv=el('hfDashboardView');
  if(dv&&dv.hidden)return false;
  if(document.body.classList.contains('hf-scenario-locked'))return false;
  return true;
 }
 function marcarBotaoAtivo(id){
  paneAtivo=id;
  document.querySelectorAll('[data-pane]').forEach(x=>{
   x.setAttribute('aria-selected',String(x.dataset.pane===id));
  });
 }
 function aplicarVisibilidade(ehScroll,alvoId){
  for(const id of HF_SCROLL_PANES){
   const sec=el(id);
   if(sec)sec.hidden=!ehScroll||!hfPodeVerAba(id)||window.hfTrilha?.inclui(id)===false;
  }
  for(const id of HF_STANDALONE_PANES){
   const sec=el(id);
   if(sec)sec.hidden=ehScroll||(id!==alvoId)||!hfPodeVerAba(id);
  }
  modoAtual=ehScroll?'scroll':'standalone';
 }
 function estaPertoDaViewport(sec,margem=480){
  if(!sec||sec.hidden)return false;
  const r=sec.getBoundingClientRect();
  const vh=window.innerHeight||900;
  return r.bottom>=-margem&&r.top<=vh+margem;
 }
 function renderizarSecaoSeNecessario(id,forcar=false){
  if(!id||!model||!hfPodeVerAba(id)||window.hfTrilha?.inclui(id)===false)return;
  const sec=el(id);
  if(!sec||sec.hidden)return;
  if(!forcar&&versaoRenderizada.get(id)===versaoDados)return;
  const modNome=HF_MODULO_POR_SECAO[id];
  if(modNome&&(!HF_MODULOS_ESTADO[modNome]||!moduloInstanciado(modNome))){
   garantirModuloApp(modNome).then(ok=>{
    if(ok){
     if(painelVisivel())renderizarSecaoSeNecessario(id);
     verificarVisiveisAgora();
    }
   });
   return;
  }
  versaoRenderizada.set(id,versaoDados);
  try{
   if(id==='projecao'){
    atualizarGraficoReceita();
    if(typeof comparador!=='undefined'&&comparador)comparador.atualizar();
   }else if(id==='issIcms'||id==='transicaoReceita'||id==='ibsMunicipal'||id==='cotaIbsEstadual'){
    const modTrib=HF_MODS.novasAbas||novasAbasModule;
    if(modTrib)modTrib.atualizar(id);
   }else if(id==='fila'){
    drawQueue();
    ultimaNarrativaSeguro=calcularNarrativaSeguro();
    window.dispatchEvent(new CustomEvent('hf:seguro-atualizado',{detail:ultimaNarrativaSeguro}));
   }else if(id==='demografia'){
    const modDem=HF_MODS.demografia||demografiaModule;
    const modExp=HF_MODS.explorador2100||explorador2100;
    if(modDem)modDem.atualizar();
    if(modExp)modExp.atualizar();
   }else if(id==='diagnostico'){
    const modDiag=HF_MODS.diagnostico||diagnostico;
    if(modDiag)modDiag.atualizar();
   }else if(id==='evolucaoReceita'||id==='evolucaoDespesa'){
    const modEvo=HF_MODS.evolucao||evolucaoModule;
    if(modEvo)modEvo.atualizar(id);
   }else if(id==='equilibrioFiscal'){
    const modEq=HF_MODS.equilibrio||equilibrioFiscal;
    if(modEq)modEq.atualizar();
   }else if(id==='novidades'){
    if(typeof window.carregarLegislacaoCGIBS==='function')window.carregarLegislacaoCGIBS(false);
   }
  }catch(err){
   console.warn('[hfFlow] Erro ao renderizar seção '+id+':',err);
  }
 }
 function invalidarEAtualizarVisiveis(){
  versaoDados++;
  if(!painelVisivel())return;
  if(modoAtual!=='scroll'){
   if(paneAtivo==='diagnostico')renderizarSecaoSeNecessario('diagnostico');
   if(paneAtivo==='metodo')atualizarTabelasMetodoSobDemanda();
   return;
  }
  for(const id of HF_SCROLL_PANES){
   if(secoesNaTela.has(id)||estaPertoDaViewport(el(id))){
    renderizarSecaoSeNecessario(id);
   }
  }
 }
 function verificarVisiveisAgora(){
  if(!painelVisivel()||modoAtual!=='scroll')return;
  for(const id of HF_SCROLL_PANES){
   const sec=el(id);
   if(estaPertoDaViewport(sec)){
    secoesNaTela.add(id);
    renderizarSecaoSeNecessario(id);
   }
  }
 }
 function atualizarScrollSpy(){
  if(modoAtual!=='scroll'||!painelVisivel())return;
  const limiar=175;
  const visiveis=HF_SCROLL_PANES.filter(id=>el(id)&&!el(id).hidden);
  if(!visiveis.length)return;
  let escolhido=visiveis[0];
  const noFundo=(window.innerHeight+window.scrollY)>=(document.documentElement.scrollHeight-24);
  if(noFundo){
   escolhido=visiveis.at(-1);
  }else{
   for(const id of HF_SCROLL_PANES){
    const sec=el(id);
    if(!sec||sec.hidden)continue;
    const top=sec.getBoundingClientRect().top;
    if(top<=limiar)escolhido=id;
    else break;
   }
  }
  renderizarSecaoSeNecessario(escolhido);
  if(Date.now()>=scrollLockUntil&&escolhido!==paneAtivo){
   marcarBotaoAtivo(escolhido);
  }
 }
 function navegarPara(id,opts={}){
  if(!hfPodeVerAba(id))return;
  const ehScroll=HF_SCROLL_SET.has(id);
  const mudouModo=(ehScroll&&modoAtual!=='scroll')||(!ehScroll&&modoAtual!=='standalone');
  aplicarVisibilidade(ehScroll,id);
  if(ehScroll&&window.hfTrilha?.inclui(id)===false){
   // Planilhas e documento usam o estado da simulação, sem abrir o capítulo fonte.
   modoAtual='standalone';
   marcarBotaoAtivo(null);
   HF_MODS.equilibrio?.suspender?.();
   return;
  }
  if(ehScroll)perfilMunicipioModule.agendarPerfil();
  marcarBotaoAtivo(id);
  if(!ehScroll){
   const modEqSusp=HF_MODS.equilibrio||equilibrioFiscal;if(modEqSusp)modEqSusp.suspender();
   if(id==='diagnostico')renderizarSecaoSeNecessario('diagnostico');
   if(id==='metodo')atualizarTabelasMetodoSobDemanda();
   if(id==='novidades'&&typeof window.carregarLegislacaoCGIBS==='function')window.carregarLegislacaoCGIBS(false);
   if(!opts.semRolar)window.scrollTo({top:0,behavior:'auto'});
   return;
  }
  renderizarSecaoSeNecessario(id);
  if(!opts.semRolar){
   scrollLockUntil=Date.now()+(opts.instant?120:950);
   const behavior=(opts.instant||mudouModo)?'auto':'smooth';
   if(id===HF_SCROLL_PANES.find(p=>el(p)?.hidden===false)){
    window.scrollTo({top:0,behavior});
   }else{
    const alvo=el(id);
    if(alvo)alvo.scrollIntoView({behavior,block:'start'});
   }
  }
  setTimeout(verificarVisiveisAgora,120);
 }
 function iniciar(){
  if(iniciado)return;
  iniciado=true;
  aplicarVisibilidade(true,HF_SCROLL_PANES[0]);
  marcarBotaoAtivo(HF_SCROLL_PANES.find(id=>el(id)?.hidden===false));
  if(typeof IntersectionObserver==='function'){
   const io=new IntersectionObserver(entries=>{
    if(!painelVisivel()||modoAtual!=='scroll')return;
    for(const entry of entries){
     const id=entry.target.id;
     if(!HF_SCROLL_SET.has(id))continue;
     if(entry.isIntersecting){
      secoesNaTela.add(id);
      renderizarSecaoSeNecessario(id);
     }else{
      secoesNaTela.delete(id);
     }
    }
   },{rootMargin:'450px 0px 450px 0px',threshold:0.01});
   for(const id of HF_SCROLL_PANES){
    const sec=el(id);
    if(sec)io.observe(sec);
   }
  }
  window.addEventListener('scroll',()=>{
   if(rafSpy)return;
   rafSpy=requestAnimationFrame(()=>{
    rafSpy=0;
    atualizarScrollSpy();
   });
  },{passive:true});
  // Carregar apenas o capítulo solicitado ou próximo da área visível.
  // O observador e o scroll também atendem à leitura contínua.
  window.addEventListener('hf:painel-visivel',()=>{
   verificarVisiveisAgora();
   atualizarScrollSpy();
  });
  verificarVisiveisAgora();
 }
 function liberarEAtualizar(){
  versaoDados++;
  renderizarSecaoSeNecessario('projecao',true);
  verificarVisiveisAgora();
  atualizarScrollSpy();
 }
 return {iniciar,navegarPara,invalidarEAtualizarVisiveis,verificarVisiveisAgora,renderizarSecaoSeNecessario,liberarEAtualizar};
})();

window.hfNavegarModulo=hfFlow.navegarPara;
window.hfFlow=hfFlow;
document.querySelectorAll('[data-pane]').forEach(b=>{
 if(b.dataset.hfBound!=='1')b.onclick=()=>{hfFlow.navegarPara(b.dataset.pane);};
});

el('ano').innerHTML=Array.from({length:anoFinal-inicioReparticao+1},(_,i)=>'<option>'+String(inicioReparticao+i)+'</option>').join('');el('ano').value='2032';
el('anoIndicadores').innerHTML=el('ano').innerHTML;
el('anoIndicadores').onchange=()=>{el('ano').value=el('anoIndicadores').value;page=0;drawQueue();ultimaNarrativaSeguro=calcularNarrativaSeguro();window.dispatchEvent(new CustomEvent('hf:seguro-atualizado',{detail:ultimaNarrativaSeguro}));};
el('verPosicaoFila').onclick=()=>{
 if(!hfPodeVerAba('fila'))return;
 el('busca').value='';
 el('tipo').value='';
 hfFlow.navegarPara('fila',{semRolar:true});
 drawQueue(true);
 const alvo=el('entes').querySelector('.hi')??el('queueSummary');
 if(alvo){
  alvo.tabIndex=-1;
  alvo.focus({preventScroll:true});
  alvo.scrollIntoView({behavior:'smooth',block:'center'});
 }
};
let _rafRedraw=0;
function agendarRedraw(){
 if(_rafRedraw)return;
 _rafRedraw=requestAnimationFrame(()=>{
  _rafRedraw=0;
  redraw();
 });
}
function ajustarPasso(campo,sentido){
 if(!campo||campo.disabled)return;
 const atual=numeroDoCampo(campo);
 const partida=Number.isFinite(atual)?atual:Number(model?.cenario?.[campo.dataset.param]??0);
 const proximo=Math.round((partida+sentido/10)*1e10)/1e10;
 const max=maximoDoCampo(campo);
 const min=Number(campo.dataset.min);
 const finalVal=Math.min(max,Math.max(min,proximo));
 const dec=campo.dataset.param==='receitaNacional'||campo.dataset.taxaPadrao!==undefined?2:1;
 campo.value=finalVal.toFixed(dec).replace('.',',');
 agendarRedraw();
}
for(const campo of camposCenario){
 campo.onkeydown=evento=>{
  if(evento.key==='Enter'){evento.preventDefault();redraw()}
  if(evento.key==='ArrowUp'||evento.key==='ArrowDown'){
   evento.preventDefault();ajustarPasso(campo,evento.key==='ArrowUp'?1:-1);
  }
 };
 campo.oninput=()=>{el('status').textContent='Pressione Enter para aplicar.'};
 campo.onchange=()=>{redraw()};
}
document.addEventListener('click',ev=>{
 const botao=ev.target.closest('button[data-passo][data-campo]');
 if(!botao||botao.disabled)return;
 ev.preventDefault();
 ev.stopPropagation();
 ajustarPasso(el('param-'+botao.dataset.campo),Number(botao.dataset.passo));
});
['ano','busca','tipo'].forEach(k=>el(k).oninput=()=>{page=0;drawQueue()});
 el('filaEsferaPills')?.addEventListener('click',ev=>{const b=ev.target.closest('button[data-fila-tipo]');if(!b)return;el('tipo').value=b.dataset.filaTipo;el('filaEsferaPills').querySelectorAll('button').forEach(x=>{const on=x===b;x.classList.toggle('is-active',on);x.setAttribute('aria-pressed',String(on));});page=0;drawQueue();});el('prev').onclick=()=>{page--;drawQueue()};el('next').onclick=()=>{page++;drawQueue()};
el('modoValores').onchange=()=>{
 hfProjState.modoValor=el('modoValores').value==='nominal'?'nominal':'real';
 hfProjState.metrica=hfProjState.escala==='percapita'?'percapita':hfProjState.modoValor;
 if(!redraw()&&model)el('modoValores').value=model.cenario.modo;
};
el('modoPopulacao').onchange=()=>{
 if(!redraw()&&model)el('modoPopulacao').value=model.cenario.modoPop;
};
if(el('modoCrescimentoNacional')){
 el('modoCrescimentoNacional').onchange=()=>{
  if(!redraw()&&model)el('modoCrescimentoNacional').value=model.cenario.modoCrescimento||'demografico';
 };
}
function atualizarUiBaseDestino(){
 const sel=el('baseDestino');
 const status=el('statusBaseDestino');
 const carregada=temPesosConsumo();
 if(sel){
  const optC=sel.querySelector('option[value="consumo"]');
  if(optC)optC.textContent=carregada?'4 Pilares v2 · POF/Censo/SICONFI (integrado)':'Consumo Recalibrado (importar JSON…)';
  if(!carregada&&sel.value==='consumo')sel.value='ipea';
  else if(carregada&&hfProjState.baseDestino==='consumo'&&sel.value!=='consumo')sel.value='consumo';
 }
 const baseAt=baseDestinoAtiva();
 if(el('rotuloBaseAjuda'))el('rotuloBaseAjuda').textContent=rotuloBaseDestino(baseAt);
 if(el('indiceIpea'))el('indiceIpea').textContent=nf(indiceIpeaPercentual(),8)+'%';
 if(el('pesoSCIpea'))el('pesoSCIpea').textContent=pct(pesoEstadualPlanilha(),8);
 if(el('indiceSimulado')){
  const partAtual=model?.cenario?.participacao??100;
  el('indiceSimulado').textContent=nf(indiceIpeaPercentual()*partAtual/100,8)+'% (entre municípios · '+rotuloBaseDestino(baseAt)+')';
 }
 if(status){
  if(carregada){
   const meta=pesosConsumo?._meta_recalibracao;
   const modoTxt=meta?.ancora_uf?(' · âncora '+meta.ancora_uf):(meta?.modo?(' · modo '+meta.modo):'');
   status.textContent='Base ativa: '+rotuloBaseDestino(baseAt)+' ('+origemPesosConsumo+modoTxt+').';
  }else{
   status.textContent='Nenhuma base recalibrada carregada ainda. Importe o JSON gerado ou verifique js/pesos_4pilares_hibrido50.js.';
  }
 }
}
if(el('baseDestino')){
 el('baseDestino').onchange=()=>{
  if(el('baseDestino').value==='consumo'&&!temPesosConsumo()){
   el('baseDestino').value='ipea';
   window.dispatchEvent(new CustomEvent('hf:destino-precisa-importar'));
   return;
  }
  hfProjState.baseDestino=baseDestinoAtiva();
  atualizarUiBaseDestino();
  redraw();
 };
}
if(el('inputPesosConsumo')){
 el('inputPesosConsumo').onchange=async e=>{
  const arq=e.target.files?.[0];
  if(!arq)return;
  try{
   const txt=await arq.text();
   window.hfProjApi.importarPesosConsumoTexto(txt,arq.name);
   if(el('statusBaseDestino'))el('statusBaseDestino').textContent='Base "'+arq.name+'" importada e aplicada com sucesso.';
  }catch(err){
   if(el('statusBaseDestino'))el('statusBaseDestino').textContent='Erro ao importar JSON: '+(err?.message||err);
  }finally{
   e.target.value='';
  }
 };
}
if(el('btnImportarPesosConsumo')&&el('inputPesosConsumo')){
 el('btnImportarPesosConsumo').onclick=()=>el('inputPesosConsumo').click();
}
async function carregarPesosConsumoRemoto(){
 if(temPesosConsumo())return;
 const rotas=['/api/v1/payload/pesosConsumo','/api/v1/pesos-consumo'];
 for(const rota of rotas){
  try{
   const resp=await fetch((window.IBS_API_BASE||'')+rota);
   if(!resp.ok)continue;
   const raw=await resp.json();
   const dados=raw?.valor_json?(typeof raw.valor_json==='string'?JSON.parse(raw.valor_json):raw.valor_json):raw;
   if(dados?.municipal&&Object.keys(dados.municipal).length>0){
    definirPesosConsumo(dados,'Base API/SQLite (pesosConsumo)',false);
    atualizarUiBaseDestino();
    window.dispatchEvent(new CustomEvent('hf:pesos-consumo-disponivel'));
    return;
   }
  }catch(_){}
 }
}
el('reset').onclick=()=>{
 const {ipm}=referenciasTributos(municipio);
 if(ipm?.ativo)taxasIcmsPorUF.delete(ipm.uf);
 crescimentosEditados.delete(municipio.codigo);
 for(const campo of camposCenario)campo.value=campo.defaultValue;
 fechamento=null;el('msgFecho').textContent='';dadosAnuais.clear();subindicesAnuais.clear();materialIndices.clear();edicaoAnual++;
 referenciasPorCidade.clear();
 configurarCrescimentosMunicipais();
 hfProjState.modoValor='real';
 hfProjState.metrica=hfProjState.escala==='percapita'?'percapita':'real';
 el('modoValores').value='real';
 el('modoPopulacao').value='ponderada-20';
 if(el('modoCrescimentoNacional'))el('modoCrescimentoNacional').value='demografico';
 redraw();lerExercicio();
};
let edicaoAnual=0;
const camposAno=[
 ['refM','Referência municipal nacional do exercício (%)',0,100],
 ['refE','Referência estadual nacional do exercício (%)',0,100],
 ['custeio','Custeio do CGIBS (%)',0,100],
 ['multas','Multas e juros de fiscalização (+)',0,1e8],
 ['creditos','Compensação de créditos de ICMS (−)',0,1e8],
 ['estoques','Compensação de estoques em 31/12/2032 (−)',0,1e8],
 ['devolucoes','Devolução específica estadual (−)',0,1e8],
 ['pobreza','Fundo estadual de combate à pobreza (%)',0,100],
 ['razaoFundo','Relação histórica do fundo estadual preexistente, art. 129, § 1º (%)',0,100],
 ['pesoEscolas','Peso da ótica das escolas (%)',0,100],
 ['pesoTI','Peso do tempo integral na ótica municipal (%)',0,100]
];
function listaAnos(id,inicio,fim,padrao){
 el(id).innerHTML=Array.from({length:fim-inicio+1},(_,i)=>'<option>'+(inicio+i)+'</option>').join('');
 el(id).value=String(padrao);
}
listaAnos('exRegra',2027,2100,2027);
el('entradasAno').innerHTML=camposAno.map(([k,l])=>'<label>'+l+'<input id="cfg-'+k+'" type="text" inputmode="decimal" autocomplete="off"></label>').join('');
function lerExercicio(){
 const y=Number(el('exRegra').value),d=dadosAnuais.get(y)||{};
 for(const [k] of camposAno){
  const input=el('cfg-'+k);
  input.disabled=(y<2029&&['refM','refE'].includes(k))||(y<2033&&['estoques','creditos','pobreza'].includes(k))||((y<2033||y>2056)&&k==='razaoFundo')||((y<2030||ufAtiva()!=='SC')&&k.startsWith('peso'));
  input.value=d[k]===undefined?'':String(d[k]).replace('.',',');
  if(k!=='refM'&&k!=='refE')input.placeholder=String(k==='custeio'?percentualCusteio(y):k==='pesoEscolas'?90:k==='pesoTI'?50:0).replace('.',',');
 }
 el('fonteAno').value=d.fonte||'';el('regraStatus').textContent='';
 el('csvSC').value='';
 resumoExercicio();
}
function resumoExercicio(){
 if(!model)return;
 const y=Number(el('exRegra').value),z=model.annual.find(r=>r.y===y);
 const aliquotas=aliquotasPlenas(model.cenario,model.baseRef),implantacao=transicao(y).implantacao;
 for(const [id,plena] of [['refM',aliquotas.municipal],['refE',aliquotas.estadual]]){
  const referencia=y<2029?aliquotaInicialPorEsfera:plena*implantacao;
  el('cfg-'+id).placeholder=String(referencia).replace('.',',');
 }
 const cfg=dadosAnuais.get(y)||{},fonte=cfg.fonte||'Premissas do painel';
 el('memoriaEx').textContent='Em '+y+', a base de '+ufAtiva()+' para o rateio é de R$ '+nf(z.baseEstadualRateio)+' mi. A parcela municipal de 25% é de R$ '+nf(z.totalCotasSC)+' mi. O IPM de ' + municipio.nome + ' é '+pct(z.ipmIBS,6)+'. Alíquotas próprias aplicadas: ' + municipio.nome + ' '+nf(z.localM,4)+'%, '+ufAtiva()+' '+nf(z.localE,4)+'%. '+(y>=2029&&y<=2077?'Piso de '+pct(z.piso,1)+' da referência. ':'')+'Custeio de '+nf(z.taxaCGIBS,2)+'%. '+fonte+'.';
}
function comporIndices(rows,y,cfg){
 rows=rows.map(line=>line.split(';').map(v=>v.trim().replace(/^"(.*)"$/,'$1').replace(/""/g,'"')).join(';'));
 const out=new Map(),nomes=new Set(Object.keys(rateioUF()));
 const headers=rows.shift().split(';').map(s=>s.trim().toLowerCase());
 const oficial=headers.join(';')==='municipio;ipm';
 const composto=headers.join(';')==='municipio;oe;rti;rei;ambiental';
 if(!oficial&&!composto)throw Error('Use o cabeçalho de um dos dois modelos indicados.');
 if(composto&&(y<2030||ufAtiva()!=='SC'))throw Error('Os componentes do Anexo II se aplicam a Santa Catarina a partir de 2030.');
 const sums=Array(headers.length-1).fill(0);
 for(const line of rows){
  const [nome,...campos]=line.split(';').map(s=>s.trim());
  if(!nomes.delete(nome)||campos.length!==sums.length)throw Error('Município repetido, não reconhecido ou linha incompleta: '+nome);
  const valores=campos.map((s,i)=>{
   const n=Number(s.replace(',','.'));if(!s||!Number.isFinite(n)||n<0||n>100)throw Error('Percentual inválido para '+nome);
   sums[i]+=n;return n/100;
  });
  if(oficial)out.set(nome,{ipm:valores[0]});
  else out.set(nome,{educ:educacaoAnexoII(valores[0],valores[1],valores[2],cfg.pesoEscolas??90,cfg.pesoTI??50),amb:valores[3]});
 }
 if(nomes.size||sums.some(v=>Math.abs(v-100)>.001))throw Error('Informe todos os municípios da UF e verifique se cada componente soma 100%.');
 return out;
}
const materialIndices=new Map();
el('aplicaAno').onclick=async()=>{
 const y=Number(el('exRegra').value),draft={},fonte=el('fonteAno').value.trim();
 try{
  for(const [key,nome,min,max] of camposAno){
   const e=el('cfg-'+key);if(e.disabled||!e.value.trim())continue;
   const v=numeroDoCampo(e),lim=key==='custeio'?percentualCusteio(y):max;
   if(!Number.isFinite(v)||v<min||v>lim)throw Error('Revise '+nome+' (entre '+min+' e '+lim+').');
   draft[key]=v;
  }
  const tetoFundo=limiteFundoPobreza(y,draft.razaoFundo);
  if((draft.pobreza??0)>tetoFundo)throw Error('O limite do fundo de combate à pobreza neste exercício é '+nf(tetoFundo,3)+'%.');
  if(draft.razaoFundo>1&&!fonte)throw Error('Informe a fonte da relação histórica do fundo estadual prevista no art. 129.');
  if(fonte)draft.fonte=fonte;
  let rows=materialIndices.get(y);
  if(el('csvSC').files[0])rows=(await el('csvSC').files[0].text()).replace(/^\uFEFF/,'').trim().split(/\r?\n/);
  const indices=rows?comporIndices(rows.slice(),y,draft):null;
  if(indices){materialIndices.set(y,rows);subindicesAnuais.set(y,indices)}
  dadosAnuais.set(y,draft);edicaoAnual++;redraw();lerExercicio();el('regraStatus').textContent='Exercício atualizado.';
 }catch(e){el('regraStatus').textContent=e.message}
};
el('limpaAno').onclick=()=>{const y=Number(el('exRegra').value);for(const m of [dadosAnuais,subindicesAnuais,materialIndices])m.delete(y);edicaoAnual++;redraw();lerExercicio()};
el('exRegra').onchange=lerExercicio;
el('modeloSC').onclick=()=>hfPodeExportarDados()&&csv('Modelo_IPM_SC_'+el('exRegra').value,['municipio','ipm'],Object.keys(rateioUF()).sort().map(nome=>[nome,'']));
el('modeloComponentes').onclick=()=>hfPodeExportarDados()&&csv('Modelo_Anexo_II_SC',['municipio','oe','rti','rei','ambiental'],Object.keys(rateioUF()).sort().map(nome=>[nome,'','','','']));
const camposFecho=['ibge','principal_2026','cota_icms_ou_iss_df_2026','rmr_oficial','rmr_cota_ou_iss_df_oficial','coeficiente_oficial_pct'];
el('modeloFecho').onclick=()=>hfPodeExportarDados()&&csv('Modelo_fechamento_2026_em_reais',camposFecho,base.map(e=>[e[8],'','','','','']));
function lerFecho(texto){
 const linhas=texto.replace(/^\uFEFF/,'').trim().split(/\r?\n/);
 const separar=line=>line.split(';').map(v=>v.trim().replace(/^"(.*)"$/,'$1'));
 if(separar(linhas.shift()).join(';')!==camposFecho.join(';'))throw Error('Confira o cabeçalho com o modelo.');
 const esperado=new Set(base.map(e=>e[8])),mapa=new Map();
 let oficiais=0,coeficientes=0,somaCoef=0;
 for(const linha of linhas){
  const [cod,...valores]=separar(linha),code=Number(cod);
  if(!esperado.delete(code)||valores.length!==5)throw Error('Código duplicado, incompleto ou inválido: '+cod);
  const nums=valores.map(v=>v===''?null:/^\d+([.,]\d+)?$/.test(v)?Number(v.replace(',','.')):NaN);
  const [ano,sec,of,secOf,coef]=nums;
  if(nums.some(n=>n!==null&&(!Number.isFinite(n)||n<0))||ano===null||sec===null||sec>ano)throw Error('Revise os componentes de '+cod+'.');
  if(code<100&&code!==53&&(sec!==0||(secOf!==null&&secOf!==0)))throw Error('Para estados, informe zero na coluna de cota ou ISS distrital.');
  if((of===null)!==(secOf===null)||(of!==null&&secOf>of))throw Error('Informe ambas as referências oficiais e confira a composição em '+cod+'.');
  if(coef!==null&&coef>100)throw Error('Coeficiente inválido em '+cod+'.');
  oficiais+=of!==null;coeficientes+=coef!==null;somaCoef+=coef||0;
  mapa.set(code,{ano:ano/1e6,sec:sec/1e6,of:of===null?null:of/1e6,secOf:secOf===null?null:secOf/1e6,coef});
 }
 if(esperado.size||![0,base.length].includes(oficiais)||![0,base.length].includes(coeficientes))throw Error('A conferência requer os 5.596 códigos. Preencha as colunas oficiais para todos ou deixe-as vazias.');
 if(coeficientes&&Math.abs(somaCoef-100)>.001)throw Error('Os coeficientes informados precisam somar 100%.');
 if(oficiais&&[...mapa.values()].reduce((a,x)=>a+x.of,0)<=0)throw Error('A soma das referências oficiais deve ser positiva.');
 return mapa;
}
el('aplicaFecho').onclick=async()=>{
 try{
  const arquivo=el('arquivoFecho').files[0],fonte=el('fonteFecho').value.trim(),n=numeroDoCampo(el('totalFecho'));
  if(!arquivo||!fonte||!Number.isFinite(n)||n<=0)throw Error('Informe o arquivo, a fonte e o total nacional de ICMS e ISS em R$ milhões.');
  const mapa=lerFecho(await arquivo.text());
  const soma=[...mapa.values()].reduce((s,r)=>s+r.ano,0);
  if(Math.abs(soma-n)>.01)throw Error('O total informado diverge da soma dos entes em '+nf(Math.abs(soma-n))+' milhões.');
  if(!redraw())throw Error(el('status').textContent);
  fechamento={mapa,fonte,n};edicaoAnual++;
  referenciasPorCidade.clear();
  configurarCrescimentosMunicipais();
  redraw();el('msgFecho').textContent='Série nacional aplicada. Fonte: '+fonte;
 }catch(e){el('msgFecho').textContent=e.message}
};
if(el('csvMensal'))el('csvMensal').onclick=()=>hfPodeExportarDados()&&csv('Seguro_IBS_conferencia_mensal', ['Ano','Mês',...['Reserva nacional','Pago no Brasil','Pago a '+municipio.nome,'Diferença'].map(nome=>nome+' (R$ mi '+unidadeDaSerie(model.cenario)+')')],model.meses.map(v=>[...v,v[3]-v[2]]));

if(el('csvBaseNacional'))el('csvBaseNacional').onclick=()=>{
 if(!hfPodeExportarDados())return;
 const rubricas=['ISS','Cota-parte do ICMS','ICMS líquido das transferências municipais'];
 const cabecalho=['IBGE','UF','Esfera','Ente',...rubricas.flatMap(k=>[k+' acumulado 2025 (R$)',k+' acumulado 2026 (R$)',k+' de 2026 (R$ mi)',k+' — origem da projeção']),'Receita média de referência em 2026 (R$ mi)','Coeficiente do fundo (%)','Referência ajustada do seguro (R$ mi)'];
 const registros=model.baseRef.entes.map(e=>{
  const [previsto,ant,atual]=nacional2026.porEnte[e.code];
  const fecho=fechamento?.mapa.get(e.code);
  const valores=fecho?(e.t==='M'?[fecho.ano-fecho.sec,fecho.sec,0]:e.t==='DF'?[fecho.sec,0,fecho.ano-fecho.sec]:[0,0,fecho.ano]):previsto;
  return [e.code,e.uf,e.t,e.name,...rubricas.flatMap((_,i)=>{
   const aplica=i===0?e.t!=='E':i===1?e.t==='M':e.t!=='M';
   const origem=fecho?'Importado':e.code===codigoCamposNovos&&i===0?'Campos Novos: ISS recorrente anualizado até '+nomeMesComp(issCamposNovos2026.mes)+' mais R$ 68,7 milhões extraordinários':
    e.code===4201653&&i===0?'RREO: janeiro a setembro de 2025 e 2026':
    ant[i]>0&&atual[i]!=null?'Acumulado até '+nomeMesComp(nacional2026.mesesComparacao[e.code]?.[i]??resumoCortesNacional2026().mesMaisRecente):'Hipótese nominal de 7%';
   return aplica?[ant[i]??'',atual[i]??'',valores[i],origem]:['','','',''];
  }),e.r,e.oficial??100*e.r/model.baseRef.total,e.ra];
 });
 csv('Base_nacional_IBS_2026',cabecalho,registros);
};
if(el('csvValidacaoReceitas'))el('csvValidacaoReceitas').onclick=()=>{
 if(!hfPodeExportarDados())return;
 window.location.href=(window.IBS_API_BASE||'')+'/api/v1/exportar/auditoria-csv';return; /* original below */
 const linhas=perfisMunicipais.flatMap(p=>registrosValidacao(p.codigo).map(([ano,i,original,dca,rreo,valor,status,motivo,acumulado,mes])=>{
  const dinheiro=v=>valorAuditado(v)??'';
  const estimativa=status===0?auditoriaReceitas.estimativas[p.codigo]?.[i]:null;
  const matriz=auditoriaReceitas.matrizes?.[p.codigo]?.[ano]?.[i];
  const repasse=i===1?auditoriaReceitas.repassesFecam?.[p.codigo]?.[ano]:null;
  const siope=auditoriaReceitas.siope?.[p.codigo]?.[ano]?.[i];
  const local=auditoriaReceitas.fontesLocais?.[p.codigo]?.[ano]?.[i];
  return [p.codigo,p.uf,p.nome,ano,rubricasValidacao[i],dinheiro(original),dinheiro(dca),dinheiro(rreo),dinheiro(valor),
   status===0?'Pendente':ano===2026?'Projeção':'Aceito',auditoriaReceitas.motivos[motivo],dinheiro(estimativa),dinheiro(acumulado),mes??'',
   matriz?'Sim':'',dinheiro(matriz?.MSCC),dinheiro(matriz?.MSCE),dinheiro(repasse?.valor),repasse?.url??'',dinheiro(siope?.valor),siope?.url??'',dinheiro(local?.valor),local?.fonte??'',local?.url??''];
 }));
 csv('Auditoria_nacional_ISS_ICMS',['IBGE','UF','Município','Ano','Rubrica','Original (R$)','DCA ou acumulado original de 2025 (R$)',
  'RREO ou acumulado de 2026 (R$)','Valor aceito ou projetado (R$)','Situação','Motivo','Estimativa de apoio em 2025 (R$)',
  'Acumulado revisado de 2025 (R$)','Mês de corte','MSC consultada',
  'MSC agregada de dezembro (R$)','MSC de encerramento (R$)','Repasse bruto FECAM (R$)','Demonstrativo FECAM','Siope/FNDE (R$)','Consulta Siope/FNDE','Base local (R$)','Fonte local','Documento local'],linhas);
};
if(el('csvReferencia'))el('csvReferencia').onclick=()=>hfPodeExportarDados()&&csv('Referencias_IBS_'+model.cenario.tipoBase,['IBGE','UF','Esfera','Ente','RMR em R$ mi','RMR ajustada do seguro em R$ mi','Coeficiente histórico (%)','População média 2019–2026','Coeficiente CGIBS informado (%)','Diferença (p.p.)'],model.baseRef.entes.map(e=>[e.code,e.uf,e.t,e.name,e.r,e.ra,100*e.r/model.total,e.pop,e.oficial??'',e.oficial===null?'':100*e.r/model.total-e.oficial]));


function criarComparador(){
 const painel=el('projecao'),svg=el('graficoComparar'),busca=el('buscaComparar');
 if(!painel||!svg||!busca)return {atualizar(){}};
 const tipEl=el('cmpTooltip'),sugEl=el('cmpSugestoes'),sugLblEl=el('cmpSugLbl');
 const sliderHoriz=el('limiteComparar'),horizValEl=el('cmpHorizonVal'),horizTicksEl=el('cmpHorizonTicks');
 const btnTodaUf=el('btnCmpTodaUf'),tblWrapEl=el('cmpTblWrap');
 const cores=window.HF_THEME?.comparador||['#0F2942','#116358','#3B749B','#465E7A','#942A2A'];
 const selecionados=new Map(),cacheSerie=new Map(),cachePop=new Map(),cacheUF=new Map();
 const ROTULO_PORTE_CMP={
  ate_20k:'até 20 mil hab.',
  '20k_50k':'20 mil a 50 mil hab.',
  '50k_100k':'50 mil a 100 mil hab.',
  '100k_500k':'100 mil a 500 mil hab.',
  acima_500k:'acima de 500 mil hab.'
 };
 const inicio=2019,minHoriz=2026;
 let iniciado=false,modeloEmCache,ultimoModoModel=null,indiceEnteMap=null,ultimoHeaderCod=null;
 let anoFixado=2033,anoHover=null,metrica='abs',modoValor='real',sortCol='bruto',sortDir=-1,hlCodigo=null,todaUF=false,vista;

 function garantirMapaEntes(){
  if(modeloEmCache!==model||!indiceEnteMap){
   cacheSerie.clear();cachePop.clear();cacheUF.clear();
   indiceEnteMap=new Map();
   if(model?.baseRef?.entes){
    model.baseRef.entes.forEach((e,i)=>indiceEnteMap.set(e.code,i));
   }
   const mAtual=model?.cenario?.modo||'real';
   if(ultimoModoModel!==mAtual){
    modoValor=mAtual;
    ultimoModoModel=mAtual;
   }
   modeloEmCache=model;
  }
 }

 function cenarioComparador(){
  return {...model.cenario,modo:modoValor};
 }

 function fatorAjusteModo(ano){
  const c=model.cenario;
  if(modoValor===c.modo)return 1;
  const fOrig=fatorMonetario(ano,c);
  if(!Number.isFinite(fOrig)||fOrig===0)return 1;
  return fatorMonetario(ano,{...c,modo:modoValor})/fOrig;
 }

 function selecionar(cidade){
  if(!cidade||selecionados.has(cidade.codigo)||selecionados.size>=5)return;
  const usadas=new Set(selecionados.values());
  selecionados.set(cidade.codigo,cores.find(c=>!usadas.has(c))||cores[0]);
 }

 function sincronizarCidadeCabecalho(){
  if(!municipio)return;
  const cod=municipio.codigo;
  if(!iniciado){
   selecionar(municipio);
   iniciado=true;
   ultimoHeaderCod=cod;
   return;
  }
  const precisaReordenar=ultimoHeaderCod!==cod||!selecionados.has(cod)||Array.from(selecionados.keys())[0]!==cod;
  if(!precisaReordenar)return;

  const entradas=Array.from(selecionados.entries());
  let corHeader=selecionados.get(cod);
  const restantes=entradas.filter(([id])=>id!==cod);
  while(restantes.length>=5)restantes.pop();
  if(!corHeader){
   const usadas=new Set(restantes.map(([,c])=>c));
   corHeader=cores.find(c=>!usadas.has(c))||cores[0];
  }
  selecionados.clear();
  selecionados.set(cod,corHeader);
  for(const [id,cor] of restantes)selecionados.set(id,cor);
  if(hlCodigo&&!selecionados.has(hlCodigo))hlCodigo=null;
  ultimoHeaderCod=cod;
 }

 function popMapaDaCidade(cidade){
  if(cachePop.has(cidade.codigo))return cachePop.get(cidade.codigo);
  const mapa=new Map();
  const ehBase=model?.cenario?.categoria==='base';
  let projMap=null;
  try{
   projMap=typeof populacaoDoMunicipio==='function'?populacaoDoMunicipio(cidade,model.cenario.modoPop):null;
  }catch(_){}
  if(projMap){
   for(const [y,p] of projMap.entries()){
    if(p?.popItajai>0)mapa.set(y,p.popItajai);
   }
  }
  const p24=mapa.get(2024)||Number(cidade.pop?.[0])||0;
  const p25=mapa.get(2025)||Number(cidade.pop?.[1])||p24;
  const p26=mapa.get(2026)||Number(cidade.pop2026)||p25||0;
  const basePop=p24||p25||p26;
  const taxaBruta=(p24>0&&p26>0)?(Math.sqrt(p26/p24)-1):0.005;
  const taxa=Math.max(-0.03,Math.min(0.04,taxaBruta));
  if(basePop>0){
   for(let y=inicio;y<2024;y++){
    mapa.set(y,Math.max(1,basePop*Math.pow(1+taxa,y-2024)));
   }
   for(let y=2024;y<=anoFinal;y++){
    if(ehBase&&y>anoPrecos&&p26>0)mapa.set(y,p26);
    else if(!mapa.has(y))mapa.set(y,Math.max(1,(p26||basePop)*Math.pow(1+taxa,y-2026)));
   }
  }
  cachePop.set(cidade.codigo,mapa);
  return mapa;
 }

 function serieDoMunicipio(cidade){
  const cacheKey=cidade.codigo+':'+modoValor;
  if(!cacheSerie.has(cacheKey)){
   const bruta=serieComparavel(model,cidade);
   const popMap=popMapaDaCidade(cidade);
   const porAno=new Map();
   let bruto2018=null;
   const r18=bruta.find(x=>x.y===inicio-1);
   if(r18&&Number.isFinite(r18.bruto)){
    bruto2018=r18.bruto*fatorAjusteModo(inicio-1);
   }
   for(const r of bruta){
    if(r.y<inicio||r.y>anoFinal)continue;
    const com=Number.isFinite(r.bruto)?r.bruto*fatorAjusteModo(r.y):null;
    const pop=popMap.get(r.y)||0;
    const pc=(com!=null&&pop>0)?(com*1e6/pop):null;
    porAno.set(r.y,{y:r.y,bruto:com,varAnual:null,pop,pc});
   }
   const lista=[];
   for(let y=inicio;y<=anoFinal;y++){
    if(porAno.has(y))lista.push(porAno.get(y));
   }
   const refBase=(porAno.get(2026)?.bruto>0?porAno.get(2026).bruto:lista.find(x=>x.bruto>0)?.bruto)||null;
   for(let i=0;i<lista.length;i++){
    const r=lista[i];
    const prevVal=i>0?(lista[i-1].y===r.y-1?lista[i-1].bruto:null):(r.y===inicio?bruto2018:null);
    r.varAnual=(Number.isFinite(r.bruto)&&Number.isFinite(prevVal)&&prevVal>0)?(100*(r.bruto/prevVal-1)):null;
    r.b100=(refBase&&r.bruto!=null)?(100*r.bruto/refBase):null;
   }
   cacheSerie.set(cacheKey,lista);
  }
  return cacheSerie.get(cacheKey);
 }

 function brutoNoAnoModo(cidade,ano){
  const c=model.cenario;
  let com=null;
  if(cidade.codigo===model.city.code){
   const r=model.annual.find(x=>x.y===ano);
   com=Number.isFinite(r?.bruto)?r.bruto:null;
  }else if(ano<=2025){
   const rec=cidade.receitas.find(x=>x[0]===ano);
   com=(rec&&rec[1]!=null&&rec[2]!=null)?milhoes(rec[1]+rec[2])*fatorMonetario(ano,c):null;
  }else if(ano===2026){
   const p26=projecaoDe2026(c.tipoBase,cidade);
   com=(p26.iss||0)+(p26.icms||0);
  }else{
   const idx=indiceEnteMap?.get(cidade.codigo);
   if(idx!=null&&idx>=0){
    const params=parametrosDaCidade(cidade,c);
    com=receitaComReformaDoMunicipio(model,cidade,idx,ano,params);
   }
  }
  return Number.isFinite(com)?com*fatorAjusteModo(ano):null;
 }

 function resumoMunicipioNoAno(cidade,ano){
  const cacheKey=cidade.codigo+':'+modoValor;
  if(cacheSerie.has(cacheKey)){
   const hit=cacheSerie.get(cacheKey).find(r=>r.y===ano);
   if(hit)return hit;
  }
  const com=brutoNoAnoModo(cidade,ano);
  const prev=ano>inicio?brutoNoAnoModo(cidade,ano-1):null;
  const b26=brutoNoAnoModo(cidade,2026);
  const varAnual=(Number.isFinite(com)&&Number.isFinite(prev)&&prev>0)?(100*(com/prev-1)):null;
  const pop=popMapaDaCidade(cidade).get(ano)||0;
  const pc=(com!=null&&pop>0)?(com*1e6/pop):null;
  const b100=(b26>0&&com!=null)?(100*com/b26):null;
  return {y:ano,bruto:com,varAnual,b100,pop,pc};
 }

 function obterLinhasUF(uf,ano){
  const key=uf+':'+ano+':'+modoValor;
  if(cacheUF.has(key))return cacheUF.get(key);
  const lista=perfisPorUF.get(uf)||[];
  const rows=lista.map(cidade=>{
   const r=resumoMunicipioNoAno(cidade,ano);
   return {
    codigo:cidade.codigo,
    nome:cidade.nome+' · '+cidade.uf,
    nomeCurto:cidade.nome,
    bruto:r.bruto,varAnual:r.varAnual,b100:r.b100,pc:r.pc,pop:r.pop
   };
  });
  cacheUF.set(key,rows);
  return rows;
 }

 function valorMetrica(r){
  if(!r)return null;
  if(metrica==='varAnual')return r.varAnual;
  if(metrica==='percapita')return r.pc;
  if(metrica==='base100')return r.b100;
  return r.bruto;
 }

 function fmtMoedaMi(v,curto=false){
  if(!Number.isFinite(v))return '—';
  const abs=Math.abs(v),s=v<0?'−':'';
  if(curto&&abs>=1000)return s+'R$ '+nf(abs/1000,2)+' bi';
  return s+'R$ '+nf(abs,1)+' mi';
 }

 function fmtPopCurta(n){
  if(!Number.isFinite(n)||n<=0)return '';
  if(n>=1e6)return nf(n/1e6,2)+' mi hab.';
  if(n>=1e3)return nf(n/1e3,n>=100e3?0:1)+' mil hab.';
  return nf(n,0)+' hab.';
 }

 function fmtVarAnual(v){
  if(!Number.isFinite(v))return '—';
  return (v>0.05?'+':v<-0.05?'−':'')+nf(Math.abs(v),1)+'%';
 }

 function fmtValorMetrica(v,curto=false){
  if(!Number.isFinite(v))return '—';
  if(metrica==='varAnual')return fmtVarAnual(v);
  if(metrica==='percapita')return 'R$ '+nf(v,0)+(curto?'':'/hab');
  if(metrica==='base100')return nf(v,1);
  return fmtMoedaMi(v,curto);
 }

 function fmtEixoY(v){
  if(!Number.isFinite(v))return '';
  if(metrica==='varAnual')return (v>0?'+':'')+nf(v,0)+'%';
  if(metrica==='base100')return nf(v,0);
  return new Intl.NumberFormat('pt-BR',{notation:'compact',maximumFractionDigits:1}).format(v);
 }

 function sincronizarControlesVista(){
  el('cmpViewControls')?.querySelectorAll('button[data-cmp-met]').forEach(btn=>{
   const on=btn.dataset.cmpMet===metrica;
   btn.classList.toggle('is-active',on);
   btn.setAttribute('aria-pressed',String(on));
  });
  el('cmpModoValSeg')?.querySelectorAll('button[data-cmp-modoval]').forEach(btn=>{
   const on=btn.dataset.cmpModoval===modoValor;
   btn.classList.toggle('is-active',on);
   btn.setAttribute('aria-pressed',String(on));
  });
 }

 function atualizarVisualHorizonte(lim){
  const v=Math.max(minHoriz,Math.min(anoFinal,Number(lim)||2040));
  if(sliderHoriz){
   sliderHoriz.value=String(v);
   const prog=((v-minHoriz)/(anoFinal-minHoriz))*100;
   sliderHoriz.style.setProperty('--cmp-prog',prog.toFixed(2)+'%');
  }
  if(horizValEl)horizValEl.textContent=String(v);
  horizTicksEl?.querySelectorAll('button[data-cmp-lim]').forEach(btn=>{
   btn.classList.toggle('is-active',Number(btn.dataset.cmpLim)===v);
  });
  return v;
 }

 function faixaPortePop(p26){
  const n=Number(p26)||0;
  if(n<20000)return 'ate_20k';
  if(n<50000)return '20k_50k';
  if(n<100000)return '50k_100k';
  if(n<500000)return '100k_500k';
  return 'acima_500k';
 }

 function renderSugestoes(){
  if(!sugEl||!municipio)return;
  const ufAtual=municipio.uf||'SC';
  const codAtual=municipio.codigo;
  const popAtual=Number(municipio.pop2026)||Number(municipio.pop?.[1])||Number(municipio.pop?.[0])||0;
  const porteAtual=faixaPortePop(popAtual);
  const outros=(perfisPorUF.get(ufAtual)||[]).filter(c=>c.codigo!==codAtual);
  const popDe=c=>Number(c.pop2026)||Number(c.pop?.[1])||Number(c.pop?.[0])||0;
  const porProximidade=(a,b)=>Math.abs(popDe(a)-popAtual)-Math.abs(popDe(b)-popAtual);

  // 5 cidades com população mais próxima na UF (para mais e/ou para menos)
  const cands=outros.slice().sort(porProximidade).slice(0,5);

  if(sugLblEl){
   sugLblEl.textContent='População equivalente na UF:';
  }
  const cheio=selecionados.size>=5;
  sugEl.innerHTML=cands.map(c=>{
   const ativo=selecionados.has(c.codigo);
   const dis=!ativo&&cheio;
   const pref=ativo?'✓ ':'+ ';
   const popTxt=fmtPopCurta(popDe(c));
   const dica=ativo
    ?('Clique para remover '+escapeHTML(c.nome)+' da comparação')
    :('Adicionar '+escapeHTML(c.nome)+(popTxt?' ('+popTxt+')':'')+' à comparação');
   return '<button type="button" class="cmp-chip-btn'+(ativo?' is-added':'')+'" data-add-cod="'+c.codigo+'" aria-pressed="'+String(ativo)+'"'+(dis?' disabled':'')+' title="'+dica+'">'+pref+escapeHTML(c.nome)+'</button>';
  }).join('');
 }

 function atualizarTabela(){
  if(!vista)return;
  const {series}=vista;
  const unidTxt=unidadeDaSerie(cenarioComparador());
  const ufAtual=municipio?.uf||'SC';

  if(el('cmpTblAnoVal'))el('cmpTblAnoVal').textContent=String(anoFixado);
  if(btnTodaUf){
   btnTodaUf.classList.toggle('is-active',todaUF);
   btnTodaUf.setAttribute('aria-pressed',String(todaUF));
   btnTodaUf.title=todaUF?'Voltar para apenas os municípios selecionados no gráfico':'Exibir todos os municípios de '+ufAtual;
  }
  if(tblWrapEl)tblWrapEl.classList.toggle('is-uf-full',todaUF);

  el('cmpYearJumps')?.querySelectorAll('button[data-cmp-yr]').forEach(btn=>{
   btn.classList.toggle('is-active',Number(btn.dataset.cmpYr)===anoFixado);
  });

  const cols=[
   {k:'nome',lbl:'Município',sort:true},
   {k:'pop',lbl:'População',sort:true},
   {k:'bruto',lbl:'Total',sort:true},
   {k:'pc',lbl:'Per Capita',sort:true},
   {k:'varAnual',lbl:'Variação Anual (%)',sort:true},
   {k:'b100',lbl:'Base 100 (2026)',sort:true}
  ];
  el('cabComparar').innerHTML='<tr>'+cols.map(c=>{
   const seta=sortCol===c.k?(sortDir<0?' ▼':' ▲'):'';
   return '<th scope="col" data-sort="'+c.k+'">'+c.lbl+seta+'</th>';
  }).join('')+'</tr>';

  let linhas;
  if(todaUF){
   linhas=obterLinhasUF(ufAtual,anoFixado).map(item=>({
    ...item,
    cor:selecionados.get(item.codigo)||'#DCE4EB',
    noGrafico:selecionados.has(item.codigo)
   }));
  }else{
   linhas=series.map(s=>{
    const r=s.anos.get(anoFixado)||{};
    return {
     codigo:s.codigo,nome:s.nome,nomeCurto:s.nomeCurto,cor:s.cor,noGrafico:true,
     bruto:r.bruto,varAnual:r.varAnual,b100:r.b100,pc:r.pc,pop:r.pop
    };
   });
  }

  if(el('cmpTableSub')){
   el('cmpTableSub').textContent=(todaUF?(ufAtual+' · '+linhas.length+' municípios · '):'')+'Valores em R$ mi ('+unidTxt+') · Clique nos cabeçalhos para ordenar ou na linha para destacar';
  }

  linhas.sort((a,b)=>{
   if(sortCol==='nome'){
    return a.nome.localeCompare(b.nome,'pt-BR')*sortDir;
   }
   const va=a[sortCol],vb=b[sortCol];
   if(!Number.isFinite(va)&&!Number.isFinite(vb))return 0;
   if(!Number.isFinite(va))return 1;
   if(!Number.isFinite(vb))return -1;
   return (va-vb)*sortDir;
  });

  const maxCom=Math.max(1e-6,...linhas.map(l=>Math.max(0,l.bruto||0)));

  el('valoresComparar').innerHTML=linhas.map((l,idx)=>{
   const wCom=Number.isFinite(l.bruto)&&l.bruto>0?Math.max(4,100*l.bruto/maxCom):0;
   let varHtml='<span class="cmp-pill is-neutral">—</span>';
   if(Number.isFinite(l.varAnual)){
    const ic=l.varAnual>0.05?'is-gain':l.varAnual<-0.05?'is-loss':'is-neutral';
    varHtml='<span class="cmp-pill '+ic+'">'+fmtVarAnual(l.varAnual)+'</span>';
   }
   const popSub=fmtPopCurta(l.pop);
   const clsList=[];
   if(hlCodigo===l.codigo)clsList.push('is-hl');
   else if(l.codigo===municipio.codigo)clsList.push('is-header-row');
   const rowCls=clsList.length?' class="'+clsList.join(' ')+'"':'';
   const rowAttr=l.noGrafico?' data-cmp-row="'+l.codigo+'"':'';
   const barCor=l.noGrafico?l.cor:'#5E6E82';
   return '<tr'+rowCls+rowAttr+'>'+
    '<td><div class="cmp-city-wrap"><span class="cmp-rank-num">'+(idx+1)+'.</span><span class="marca-municipio" aria-hidden="true" style="--cor:'+l.cor+'"></span><span class="cmp-city-name">'+escapeHTML(l.nome)+'</span></div></td>'+
    '<td>'+(Number.isFinite(l.pop)&&l.pop>0?nf(Math.round(l.pop),0):'—')+'</td>'+
    '<td><div class="cmp-bar-cell"><strong>'+fmtMoedaMi(l.bruto,true)+'</strong><div class="cmp-micro-track"><div class="cmp-micro-fill" style="width:'+wCom.toFixed(1)+'%;background:'+barCor+'"></div></div></div></td>'+
    '<td><strong>'+(Number.isFinite(l.pc)?'R$ '+nf(l.pc,0):'—')+'</strong></td>'+
    '<td>'+varHtml+'</td>'+
    '<td><strong>'+(Number.isFinite(l.b100)?nf(l.b100,1):'—')+'</strong></td>'+
   '</tr>';
  }).join('');

  const foot=el('rodapeComparar');
  if(!foot)return;
  if(linhas.length<2){foot.innerHTML='';return;}
  const media=arr=>{
   const v=arr.filter(Number.isFinite);
   return v.length?v.reduce((a,b)=>a+b,0)/v.length:null;
  };
  const mCom=media(linhas.map(l=>l.bruto));
  const mVar=media(linhas.map(l=>l.varAnual));
  const mB100=media(linhas.map(l=>l.b100));
  const mPc=media(linhas.map(l=>l.pc));
  const mPop=media(linhas.map(l=>l.pop));
  let mVarHtml='<span class="cmp-pill is-neutral">—</span>';
  if(Number.isFinite(mVar)){
   const ic=mVar>0.05?'is-gain':mVar<-0.05?'is-loss':'is-neutral';
   mVarHtml='<span class="cmp-pill '+ic+'">'+fmtVarAnual(mVar)+'</span>';
  }
  const footLbl=todaUF?('Média de '+ufAtual+' ('+linhas.length+')'):('Média do grupo ('+linhas.length+')');
  foot.innerHTML='<tr>'+
   '<td><span class="cmp-city-name">'+footLbl+'</span></td>'+
   '<td>'+(Number.isFinite(mPop)&&mPop>0?nf(Math.round(mPop),0):'—')+'</td>'+
   '<td>'+fmtMoedaMi(mCom,true)+'</td>'+
   '<td>'+(Number.isFinite(mPc)?'R$ '+nf(mPc,0):'—')+'</td>'+
   '<td>'+mVarHtml+'</td>'+
   '<td>'+(Number.isFinite(mB100)?nf(mB100,1):'—')+'</td>'+
  '</tr>';
 }

 function desenharCursorFixo(){
  if(!vista)return;
  const g=el('cursorFixoCompararG');
  if(!g)return;
  const {series,x,y,topo,fundo}=vista;
  const px=x(anoFixado);
  let pts='<line x1="'+px.toFixed(1)+'" x2="'+px.toFixed(1)+'" y1="'+topo+'" y2="'+fundo+'" stroke="#0F2942" stroke-opacity="0.32" stroke-width="1.5"/>';
  for(const s of series){
   const r=s.anos.get(anoFixado);
   const v=valorMetrica(r);
   if(Number.isFinite(v)){
    const op=(hlCodigo&&hlCodigo!==s.codigo)?0.35:1;
    pts+='<circle cx="'+px.toFixed(1)+'" cy="'+y(v).toFixed(1)+'" r="4.2" fill="#FFFFFF" stroke="'+s.cor+'" stroke-width="2.2" opacity="'+op+'"/>';
   }
  }
  g.innerHTML=pts;
 }

 function atualizarAnoFixado(atualizarTab=true){
  if(!vista)return;
  if(atualizarTab)atualizarTabela();
  desenharCursorFixo();
 }

 function atualizarCursorHover(mostrarTip){
  if(!vista)return;
  const g=el('cursorHoverCompararG');
  if(!mostrarTip||anoHover==null){
   if(g)g.innerHTML='';
   if(tipEl)tipEl.hidden=true;
   return;
  }
  const {series,x,y,topo,fundo}=vista;
  const px=x(anoHover);
  if(g){
   let pts='<line x1="'+px.toFixed(1)+'" x2="'+px.toFixed(1)+'" y1="'+topo+'" y2="'+fundo+'" stroke="#5E6E82" stroke-width="1.15" stroke-dasharray="3 3"/>';
   for(const s of series){
    const r=s.anos.get(anoHover);
    const v=valorMetrica(r);
    if(Number.isFinite(v)){
     pts+='<circle cx="'+px.toFixed(1)+'" cy="'+y(v).toFixed(1)+'" r="4.5" fill="'+s.cor+'" stroke="#FFFFFF" stroke-width="2"/>';
    }
   }
   g.innerHTML=pts;
  }
  if(!tipEl)return;
  const itens=series.map(s=>({s,v:valorMetrica(s.anos.get(anoHover))})).filter(it=>Number.isFinite(it.v));
  if(!itens.length){tipEl.hidden=true;return;}
  itens.sort((a,b)=>b.v-a.v);
  const sit=anoHover<=2025?'Realizado':anoHover===2026?'Base 2026':'Projeção';
  const hintFix=anoHover!==anoFixado?'<div class="cmp-tooltip-hint">Clique para fixar '+anoHover+' no quadro comparativo</div>':'';
  tipEl.innerHTML='<div class="cmp-tooltip-yr"><span>'+anoHover+'</span><span>'+sit+'</span></div>'+
   itens.map(it=>'<div class="cmp-tooltip-row"><span class="cmp-tooltip-name"><i class="cmp-tooltip-dot" style="background:'+it.s.cor+'"></i>'+escapeHTML(it.s.nomeCurto)+'</span><b>'+fmtValorMetrica(it.v,true)+'</b></div>').join('')+
   hintFix;
  tipEl.hidden=false;
  const wrapW=svg.clientWidth||vista.largura;
  const pxDom=(px/vista.largura)*wrapW;
  const tipW=tipEl.offsetWidth||200;
  const leftPos=(pxDom+14+tipW<=wrapW)?(pxDom+14):Math.max(8,pxDom-14-tipW);
  tipEl.style.left=leftPos.toFixed(0)+'px';
  tipEl.style.top='16px';
 }

 function desenhar(atualizarTab=true){
  if(!iniciado||painel.hidden)return;
  sincronizarControlesVista();
  const ultimo=atualizarVisualHorizonte(sliderHoriz?.value||2040);
  const largura=Math.max(280,svg.clientWidth||720);
  const dir=largura-18,topo=36,fundo=320;

  const series=Array.from(selecionados,([codigo,cor])=>{
   const cidade=perfilPorCodigo.get(codigo);
   const dados=serieDoMunicipio(cidade).filter(r=>r.y>=inicio&&r.y<=ultimo);
   return {
    codigo,cor,
    nome:cidade.nome+' · '+cidade.uf,
    nomeCurto:cidade.nome,
    dados,
    anos:new Map(dados.map(r=>[r.y,r]))
   };
  });

  const unidTxt=unidadeDaSerie(cenarioComparador()).replace(/\s*\(([^)]+)\)/g,' · $1');
  const subTxt={
   abs:'Total (R$ milhões · '+unidTxt+')',
   percapita:'Per Capita (R$/hab · '+unidTxt+')',
   varAnual:'Variação Anual (%) · '+unidTxt,
   base100:'Índice Base 100 (2026 = 100 · '+unidTxt+')'
  }[metrica];
  if(el('cmpChartSub'))el('cmpChartSub').textContent=subTxt;

  const valores=series.flatMap(s=>s.dados.map(r=>valorMetrica(r)).filter(Number.isFinite));
  svg.setAttribute('viewBox','0 0 '+largura+' 358');
  svg.setAttribute('preserveAspectRatio','xMinYMid meet');
  svg.setAttribute('aria-label','Comparação de receitas municipais com reforma de '+inicio+' a '+ultimo);

  if(!valores.length){
   const esq=34;
   const x=a=>esq+(a-inicio)*(dir-esq)/(ultimo-inicio);
   vista={series,x,y:()=>fundo,esq,dir,topo,fundo,largura,ultimo};
   svg.innerHTML='<text text-anchor="middle" x="50%" y="50%" fill="#5E6E82">'+(series.length?'Mude o horizonte ou a métrica para visualizar a série.':'Adicione um município para comparar.')+'</text>';
   atualizarAnoFixado(atualizarTab);
   atualizarCursorHover(false);
   return;
  }

  let minV=Math.min(...valores),maxV=Math.max(...valores);
  if(metrica==='abs'||metrica==='percapita')minV=Math.min(0,minV);
  if(metrica==='varAnual'){minV=Math.min(-2,minV);maxV=Math.max(2,maxV);}
  if(metrica==='base100'){minV=Math.min(90,minV);maxV=Math.max(110,maxV);}
  const bruto=(maxV-minV||1)/4,ordem=10**Math.floor(Math.log10(bruto));
  const passo=([1,2,2.5,5,10].find(v=>v*ordem>=bruto)??10)*ordem;
  const baseY=Math.floor(minV/passo)*passo,tetoY=Math.max(baseY+passo,Math.ceil(maxV/passo)*passo);
  let maxCharsY=2;
  for(let i=Math.round(baseY/passo);i<=Math.round(tetoY/passo);i++){
   const lbl=fmtEixoY(i*passo);
   if(lbl.length>maxCharsY)maxCharsY=lbl.length;
  }
  const esq=Math.max(30,maxCharsY*8+10);
  const x=a=>esq+(a-inicio)*(dir-esq)/(ultimo-inicio);
  const y=v=>fundo-(v-baseY)*(fundo-topo)/(tetoY-baseY);

  vista={series,x,y,esq,dir,topo,fundo,largura,ultimo};
  const partes=[];

  // Faixa sombreada do período histórico Realizado (2019–2025)
  const xDiv=Math.min(dir,Math.max(esq,x(2025.5)));
  if(xDiv>esq+4){
   partes.push(
    '<rect x="'+esq+'" y="'+topo+'" width="'+(xDiv-esq).toFixed(1)+'" height="'+(fundo-topo)+'" fill="#F1F5F9" rx="3"/>',
    '<line x1="'+xDiv.toFixed(1)+'" x2="'+xDiv.toFixed(1)+'" y1="'+topo+'" y2="'+fundo+'" stroke="#DCE4EB" stroke-width="1.1" stroke-dasharray="3 3"/>'
   );
   if(xDiv-esq>=58){
    partes.push('<text x="'+(esq+8)+'" y="'+(topo+13)+'" font-size="9.5" font-weight="700" letter-spacing="0.03em" fill="#5E6E82">REALIZADO</text>');
   }
   if(dir-xDiv>=72){
    partes.push('<text x="'+(xDiv+8).toFixed(1)+'" y="'+(topo+13)+'" font-size="9.5" font-weight="700" letter-spacing="0.03em" fill="#116358">PROJEÇÃO</text>');
   }
  }

  // Grade horizontal
  for(let i=Math.round(baseY/passo);i<=Math.round(tetoY/passo);i++){
   const v=i*passo,py=y(v);
   const ehBase=i===Math.round(baseY/passo);
   partes.push(
    '<line x1="'+esq+'" x2="'+dir+'" y1="'+py.toFixed(1)+'" y2="'+py.toFixed(1)+'" stroke="'+(ehBase?'#DCE4EB':'#DCE4EB')+'" stroke-width="'+(ehBase?'1.2':'1')+'"'+(ehBase?'':' stroke-dasharray="3 3"')+'/>',
    '<text data-hf-axis="y" x="'+(esq-6)+'" y="'+(py+3.5).toFixed(1)+'" text-anchor="end" font-size="10" font-weight="400" fill="#5E6E82">'+fmtEixoY(v)+'</text>'
   );
  }

  // Linha de referência (0% no modo Variação Anual ou 100 no Base 100)
  const refVal=metrica==='varAnual'?0:(metrica==='base100'?100:null);
  if(refVal!=null&&refVal>=baseY&&refVal<=tetoY){
   const yr=y(refVal);
   partes.push('<line x1="'+esq+'" x2="'+dir+'" y1="'+yr.toFixed(1)+'" y2="'+yr.toFixed(1)+'" stroke="#5E6E82" stroke-width="1.25" stroke-dasharray="4 3"/>');
  }

  // Marcos regulatórios verticais (2029 Transição e 2033 Destino)
  const x29=x(2029),x33=x(2033),perto=ultimo>=2060&&(x33-x29)<66;
  const marcos=[
   {y:2029,t:'Transição',mx:x29,anchor:perto?'end':'middle',dx:perto?-4:0},
   {y:2033,t:'Destino',mx:x33,anchor:perto?'start':'middle',dx:perto?4:0}
  ];
  for(const m of marcos){
   if(m.y<=inicio||m.y>ultimo)continue;
   partes.push(
    '<line x1="'+m.mx.toFixed(1)+'" x2="'+m.mx.toFixed(1)+'" y1="'+topo+'" y2="'+fundo+'" stroke="#DCE4EB" stroke-width="1.2" stroke-dasharray="4 3"/>',
    '<text x="'+(m.mx+m.dx).toFixed(1)+'" y="14" text-anchor="'+m.anchor+'" font-size="10" font-weight="700" fill="#0F2942">'+m.y+'</text>',
    '<text x="'+(m.mx+m.dx).toFixed(1)+'" y="26" text-anchor="'+m.anchor+'" font-size="9.5" fill="#5E6E82">('+m.t+')</text>'
   );
  }

  // Eixo X limpo
  const intervalo=[2,5,10,20,50].find(i=>x(inicio+i)-esq>=52)??50;
  const marcasX=[inicio];
  for(let a=Math.ceil((inicio+1)/intervalo)*intervalo;a<ultimo;a+=intervalo){
   if(x(a)-esq>=44&&dir-x(a)>=44)marcasX.push(a);
  }
  marcasX.push(ultimo);
  for(const a of marcasX){
   partes.push('<text data-hf-axis="x" x="'+x(a).toFixed(1)+'" y="'+(fundo+22)+'" text-anchor="middle" font-size="10" font-weight="400" fill="'+(a===inicio||a===ultimo?'#0F2942':'#5E6E82')+'">'+a+'</text>');
  }

  // Curvas comparativas
  for(const s of series){
   const opacidade=(hlCodigo&&hlCodigo!==s.codigo)?0.22:1;
   const pontos=[];let ligar=false,anterior;
   for(const r of s.dados){
    const val=valorMetrica(r);
    if(!Number.isFinite(val)){ligar=false;continue;}
    pontos.push((ligar&&r.y===anterior+1?'L':'M')+x(r.y).toFixed(2)+' '+y(val).toFixed(2));
    ligar=true;anterior=r.y;
   }
   if(!pontos.length)continue;
   partes.push(
    '<path data-ibge="'+s.codigo+'" d="'+pontos.join(' ')+'" fill="none" stroke="'+s.cor+'" stroke-width="2.7" stroke-opacity="'+opacidade+'" stroke-linejoin="round" stroke-linecap="round"/>'
   );
  }

  /* Rótulos laterais removidos para ampliar a largura útil do gráfico */

  partes.push('<g id="cursorFixoCompararG"></g><g id="cursorHoverCompararG"></g>');
  svg.innerHTML=partes.join('');
  renderListaSelecionadosOrdenada(ultimo);
  atualizarAnoFixado(atualizarTab);
  atualizarCursorHover(false);
 }

 function definirHorizonte(lim){
  const v=atualizarVisualHorizonte(lim);
  const mudouAnoFixo=anoFixado>v;
  if(mudouAnoFixo)anoFixado=v;
  desenhar(mudouAnoFixo);
 }

 function renderListaSelecionadosOrdenada(ultimoAno){
  const lim=Number(ultimoAno)||atualizarVisualHorizonte(sliderHoriz?.value||2040);
  const entradas=Array.from(selecionados,([id,cor])=>{
   const p=perfilPorCodigo.get(id);
   const dados=serieDoMunicipio(p);
   const regUlt=dados.find(r=>r.y===lim)||dados.filter(r=>r.y<=lim).at(-1);
   const valUlt=valorMetrica(regUlt);
   return {id,cor,p,valUlt};
  });
  entradas.sort((a,b)=>{
   const va=a.valUlt,vb=b.valUlt;
   if(!Number.isFinite(va)&&!Number.isFinite(vb))return a.p.nome.localeCompare(b.p.nome,'pt-BR');
   if(!Number.isFinite(va))return 1;
   if(!Number.isFinite(vb))return -1;
   if(Math.abs(vb-va)>1e-9)return vb-va;
   return a.p.nome.localeCompare(b.p.nome,'pt-BR');
  });
  el('cidadesComparar').innerHTML=entradas.map(({id,cor,p})=>{
   const nome=escapeHTML(p.nome+' · '+p.uf);
   const ehHeader=id===municipio.codigo;
   if(ehHeader){
    return '<li class="is-header-city" title="Município ativo no cabeçalho"><span class="marca-municipio" aria-hidden="true" style="--cor:'+cor+'"></span>'+nome+'</li>';
   }
   return '<li><span class="marca-municipio" aria-hidden="true" style="--cor:'+cor+'"></span>'+nome+'<button type="button" data-remover="'+id+'" aria-label="Remover '+nome+'">×</button></li>';
  }).join('');
 }

 function atualizar(){
  garantirMapaEntes();
  sincronizarCidadeCabecalho();
  const ultimo=atualizarVisualHorizonte(sliderHoriz?.value||2040);
  renderListaSelecionadosOrdenada(ultimo);
  el('quantidadeComparar').textContent=selecionados.size+'/5';
  busca.disabled=el('adicionarComparar').disabled=selecionados.size>=5;
  renderSugestoes();
  anoFixado=Math.max(inicio,Math.min(anoFixado,ultimo));
  desenhar(true);
 }

 configurarBuscaNacional(busca,el('opcoesComparar'),el('avisoComparar'),item=>{
  const status=el('avisoComparar');
  if(selecionados.has(item.cidade.codigo)){status.textContent=item.rotulo+' já está na comparação.';return;}
  selecionar(item.cidade);busca.value='';atualizar();
  status.textContent='';
 },{botao:el('adicionarComparar'),somenteAoDigitar:true});

 el('cidadesComparar').onclick=e=>{
  const botao=e.target.closest('button[data-remover]');if(!botao)return;
  const id=Number(botao.dataset.remover);
  if(id===municipio.codigo)return;
  if(hlCodigo===id)hlCodigo=null;
  selecionados.delete(id);atualizar();
  busca.focus();el('avisoComparar').textContent='';
 };

 sugEl?.addEventListener('click',e=>{
  const b=e.target.closest('button[data-add-cod]');if(!b)return;
  const cod=Number(b.dataset.addCod);
  if(cod===municipio.codigo)return;
  if(selecionados.has(cod)){
   if(hlCodigo===cod)hlCodigo=null;
   selecionados.delete(cod);
   atualizar();
   return;
  }
  const cid=perfilPorCodigo.get(cod);
  if(!cid||selecionados.size>=5)return;
  selecionar(cid);atualizar();
  el('avisoComparar').textContent='';
 });

 el('cmpViewControls')?.addEventListener('click',e=>{
  const bMet=e.target.closest('button[data-cmp-met]');
  if(bMet){
   metrica=bMet.dataset.cmpMet;
   desenhar(false);
   return;
  }
  const bModo=e.target.closest('button[data-cmp-modoval]');
  if(bModo){
   const novo=bModo.dataset.cmpModoval;
   if(novo==='real'||novo==='nominal'){
    modoValor=novo;
    desenhar(true);
   }
  }
 });

 // Barra interativa de seleção do horizonte
 sliderHoriz?.addEventListener('input',()=>definirHorizonte(sliderHoriz.value));
 horizTicksEl?.addEventListener('click',e=>{
  const b=e.target.closest('button[data-cmp-lim]');if(!b)return;
  definirHorizonte(b.dataset.cmpLim);
 });

 btnTodaUf?.addEventListener('click',()=>{
  todaUF=!todaUF;
  atualizarTabela();
 });

 el('cmpYearJumps')?.addEventListener('click',e=>{
  const b=e.target.closest('button[data-cmp-yr]');if(!b)return;
  const alvo=Number(b.dataset.cmpYr);
  if(!Number.isFinite(alvo))return;
  anoFixado=alvo;
  const limAtual=Number(sliderHoriz?.value)||2040;
  if(alvo>limAtual){
   atualizarVisualHorizonte(alvo);
   desenhar(true);
  }else{
   atualizarAnoFixado(true);
  }
 });

 function alternarFoco(cod){
  if(!selecionados.has(cod))return;
  hlCodigo=hlCodigo===cod?null:cod;
  desenhar(true);
 }
 el('valoresComparar')?.addEventListener('click',e=>{
  const tr=e.target.closest('tr[data-cmp-row]');if(!tr)return;
  alternarFoco(Number(tr.dataset.cmpRow));
 });

 el('cabComparar')?.addEventListener('click',e=>{
  const th=e.target.closest('th[data-sort]');if(!th)return;
  const col=th.dataset.sort;
  if(sortCol===col)sortDir*=-1;
  else{sortCol=col;sortDir=col==='nome'?1:-1;}
  atualizarTabela();
 });

 function anoPorEvento(e){
  if(!vista?.series.length)return null;
  const rect=svg.getBoundingClientRect();if(!rect.width)return null;
  const pos=(e.clientX-rect.left)*vista.largura/rect.width;
  const a=inicio+Math.round(Math.min(1,Math.max(0,(pos-vista.esq)/(vista.dir-vista.esq)))*(vista.ultimo-inicio));
  return Math.max(inicio,Math.min(vista.ultimo,a));
 }
 svg.onpointermove=e=>{
  if(e.pointerType==='touch')return;
  const a=anoPorEvento(e);
  if(a==null)return;
  anoHover=a;
  atualizarCursorHover(true);
 };
 svg.onpointerleave=()=>{
  anoHover=null;
  atualizarCursorHover(false);
 };
 svg.onclick=e=>{
  const a=anoPorEvento(e);
  if(a==null)return;
  anoFixado=a;
  atualizarAnoFixado(true);
  if(anoHover!=null)atualizarCursorHover(true);
 };

 if(typeof ResizeObserver==='function')new ResizeObserver(()=>{
  const mudou=()=>!painel.hidden&&svg.clientWidth>0&&Math.max(280,svg.clientWidth)!==vista?.largura;
  if(mudou())requestAnimationFrame(()=>{if(mudou())desenhar(false);});
 }).observe(svg);
 else window.addEventListener('resize',()=>desenhar(false));
 return {atualizar};
}

const comparador=criarComparador();


// Botões de atalho do ribbon de cenário (#projecao)
el('hfBtnAbrirCenario')?.addEventListener('click',()=>{
  if(window.hfAbrirPremissasModal)window.hfAbrirPremissasModal();
  else{const d=el('ajustarCenario');if(d){d.open=true;d.scrollIntoView({behavior:'smooth',block:'start'});}}
 });
 el('hfBtnAbrirSerie')?.addEventListener('click',()=>{
  garantirTabelaAnualPronta();
  const tit=el('tituloModalSerieAnual');
  if(tit)tit.textContent='Valores Anuais · '+municipio.nome+' - '+ufAtiva();
  window.abrirModal?.('modalSerieAnual');
 });

// Filtro, busca e exportação CSV da aba Regimes Diferenciados
 (function initRegimesDiferenciados(){
  const selTipo = el('rdFiltroTipo');
  const inpBusca = el('rdBusca');
  const tabela = el('tabelaRegimesDiferenciados');
  const contador = el('rdContador');
  const btnCsv = el('btnRegimesDifCsv');
  if (!tabela) return;

  const linhas = Array.from(tabela.querySelectorAll('tbody tr'));
  const norm = s => asci(String(s || ''));

  function filtrar(){
   const tipo = selTipo ? selTipo.value : 'todos';
   const termo = norm(inpBusca ? inpBusca.value.trim() : '');
   let visiveis = 0;
   for (const tr of linhas){
    const okTipo = tipo === 'todos' || tr.dataset.rdTipo === tipo;
    const okTexto = !termo || norm(tr.textContent).includes(termo);
    const mostrar = okTipo && okTexto;
    tr.hidden = !mostrar;
    if (mostrar) visiveis++;
   }
   if (contador){
    contador.textContent = visiveis + ' de ' + linhas.length + ' registros exibidos';
   }
  }

  selTipo?.addEventListener('change', filtrar);
  inpBusca?.addEventListener('input', filtrar);
  filtrar();

  btnCsv?.addEventListener('click', () => {
   if(!hfPodeExportarDados())return;
   const visiveis = linhas.filter(tr => !tr.hidden);
   const dados = (visiveis.length ? visiveis : linhas).map(tr =>
    Array.from(tr.cells, td => td.textContent.replace(/\s+/g, ' ').trim())
   );
   csv(
    'regimes_diferenciados_ibs_lc214_2025',
    ['Tratamento', 'Regime Diferenciado (Objeto e Alcance)', 'Fundamentacao Legal', 'Condicoes, Anexos e Observacoes'],
    dados
   );
  });
 })();

const perfilMunicipioModule = (()=>{
 // Bases nacionais por competência. Atualizar com tests/perfil_brasil.sql
 // quando houver nova carga. Os somatórios da DCA são em centavos.
 const brasil = {
  areaKm2: 8509360.850, // IBGE, AR_BR_2025
  pib2023: 10943345438880, // IBGE, soma dos 5.570 PIBs de 2023, inclusive o DF
  caged: { 'out/2026': 48374598 }, // Novo Caged, estoque Brasil (caged_meta.brasil_total_serie)
  receitas2025: { centavos: 133931833947845, municipios: 5512 },
  despesas2025: { centavos: 124276618462525, municipios: 5518 }
 };
 // IBGE, AR_BR_MUN_2025. Usar apenas se faltar a área no perfil.
 const FALLBACK_EXTRAS = {
  4208203: { area_km2: 289.215 },
  5101837: { area_km2: 4704.488 },
  5106240: { area_km2: 8720.777 },
  5107925: { area_km2: 8454.830 }
 };
 let pibMap = null;
 let reqSeq = 0;
 let agendamentoPerfil;
 let perfilPendente = false;
 let primeiroPerfilExecutado = false;

 function perfilVisivel(){
  return !el('hfDashboardView')?.hidden && el('demografia')?.hidden === false &&
   hfPodeVerAba('demografia') && window.hfTrilha?.inclui('demografia') !== false;
 }

 // Aguarde a seleção do município e confirme a etapa antes da consulta.
 function agendarPerfil(){
  if (!perfilPendente || !perfilVisivel()) return;
  clearTimeout(agendamentoPerfil);
  const atraso = primeiroPerfilExecutado ? 120 : 0;
  agendamentoPerfil = setTimeout(() => {
   if (!perfilVisivel()) return;
   perfilPendente = false;
   primeiroPerfilExecutado = true;
   carregarPerfil();
  }, atraso);
 }
 window.addEventListener('hf:painel-visivel', agendarPerfil);

 function obterPibMap(){
  if (pibMap) return pibMap;
  try {
   const parsed = JSON.parse(el('dadosDiagnostico')?.textContent || '{}');
   pibMap = parsed?.pib || {};
  } catch (_) {
   pibMap = {};
  }
  return pibMap;
 }

 function formatarAreaKm2(val){
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return '—';
  const dec = n >= 1000 ? 0 : 1;
  return nf(n, dec) + ' km²';
 }

 function formatarPibReais(val){
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return '—';
  if (n >= 1e9) return 'R$ ' + nf(n / 1e9, 2) + ' bilhões';
  return 'R$ ' + nf(n / 1e6, 1) + ' milhões';
 }

 // O PIB de 2023 só pode ser dividido pela população do próprio ano.
 function atualizarPibConsumo(pop2023, interpolada){
  const pib = Number(obterPibMap()[municipio.codigo]);
  const disponivel = Number.isFinite(pib) && pib > 0;
  const temPop = Number.isFinite(pop2023) && pop2023 > 0;
  el('demConsumoCidade').textContent = municipio.nome + ' (' + ufAtiva() + ')';
  el('demConsumoPib').textContent = formatarPibReais(pib);
  el('demConsumoPibPc').textContent = disponivel && temPop ? 'R$ ' + nf(pib / pop2023, 2) : '—';
  el('demConsumoPibNota').textContent = !disponivel ? 'PIB municipal de 2023 indisponível.' :
   !temPop ? 'Falta a população de 2023 para calcular o PIB por habitante.' :
   'O painel divide o PIB de 2023 por ' + nf(pop2023, 0) + ' habitantes' +
   (interpolada ? ', população estimada entre os anos disponíveis na série demográfica.' : ', população de 2023 na série demográfica.');
 }

 function formatarCaged(val){
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return '—';
  if (n >= 1000) return nf(n / 1000, 1) + ' mil';
  return nf(Math.round(n), 0);
 }

 function formatarFinanceiroMi(valMi){
  const n = Number(valMi);
  if (!Number.isFinite(n) || n <= 0) return '—';
  if (n >= 1000) return 'R$ ' + nf(n / 1000, 2) + ' bilhões';
  return 'R$ ' + nf(n, 1) + ' milhões';
 }

 // Calcular antes de abreviar o número principal. Conservar algarismos
 // significativos para municípios cuja participação ficaria em 0,00%.
 function exibir(id, texto, valor, total, fonte){
  const campo = el(id), fatia = el(id + 'Brasil');
  if (campo) {
   campo.textContent = texto;
   campo.title = fonte || '';
  }
  if (!fatia) return;
  const temValor = valor != null && Number.isFinite(valor) && valor >= 0;
  const mostrar = temValor && Number.isFinite(total) && total > 0 && valor <= total;
  fatia.hidden = !mostrar;
  fatia.textContent = '';
  fatia.title = '';
  fatia.removeAttribute?.('aria-label');
  if (!mostrar) return;

  const percentual = 100 * valor / total;
  const casas = percentual > 0 && percentual < 0.01
   ? Math.min(6, 1 - Math.floor(Math.log10(percentual))) : 2;
  const rotulo = percentual > 0 && percentual < 0.0000005 ? '< 0,000001%' : nf(percentual, casas) + '%';
  fatia.textContent = '– ' + rotulo;
  fatia.title = 'Participação no Brasil · ' + fonte;
  fatia.setAttribute?.('aria-label', rotulo + ' do total brasileiro. ' + fonte);
 }

 function aplicarExtras(extra, cod){
  const area = Number(extra?.area_km2 ?? extra?.territorio_km2 ?? FALLBACK_EXTRAS[cod]?.area_km2);
  exibir('hfPerfilTerritorio', formatarAreaKm2(area), area > 0 ? area : null, brasil.areaKm2,
   (area > 0 ? nf(area, 3) + ' km² no município. ' : '') + 'IBGE · Área do Brasil em 2025 · ' + nf(brasil.areaKm2, 3) + ' km²');

  const valor = extra?.empregos_caged ?? extra?.empregos_formais_caged;
  const empregos = valor == null || valor === '' ? null : Number(valor);
  const ref = String(extra?.caged_referencia || '').trim();
  const total = brasil.caged[ref.toLowerCase()];
  const lbl = el('hfPerfilCagedLbl');
  if (lbl) lbl.textContent = 'Empregos formais' + (ref ? ' (' + ref + ')' : '');
  exibir('hfPerfilCaged', empregos == null ? '—' : formatarCaged(empregos), empregos, total,
   total ? 'Novo Caged · ' + nf(total, 0) + ' vínculos no Brasil em ' + ref : 'Total nacional indisponível para esta competência.');
 }

 function exibirFiscal(tipo, info){
  const receita = tipo === 'Receitas';
  const base = receita ? brasil.receitas2025 : brasil.despesas2025;
  const mi = Number(info?.ano) === 2025 ? Number(info.valorMi) : NaN;
  const valido = Number.isFinite(mi) && mi > 0;
  const criterio = receita ? 'Receitas correntes após deduções' : 'Despesas correntes liquidadas';
  const fonte = valido
   ? 'Siconfi · DCA 2025 · ' + criterio + ' · ' + nf(base.municipios, 0) + ' municípios com dados no Brasil, sem o DF. Total de R$ ' + nf(base.centavos / 100, 2) + '.'
   : 'Sem valor comparável de 2025 para este município.';
  exibir('hfPerfil' + tipo, formatarFinanceiroMi(mi), valido ? Math.round(mi * 1e8) : null, base.centavos, fonte);
 }

 function atualizar(){
  if (!el('hfPerfilMunicipio') || typeof municipio === 'undefined' || !municipio) return;
  const cod = Number(municipio.codigo);
  ++reqSeq;
  perfilPendente = true;
  const tituloEl = el('hfPerfilCidade');
  const ibgeEl = el('hfPerfilIbge');
  if (tituloEl) tituloEl.textContent = municipio.nome + ' - ' + ufAtiva();
  if (ibgeEl) ibgeEl.textContent = 'IBGE ' + cod;

  const pop = populacaoAnual?.get(2026);
  const pop26 = Math.round(Number(pop?.popItajai) || Number(municipio.pop2026) || 0);
  const popBr = Math.round(Number(pop?.popBrasil));
  exibir('hfPerfilPopulacao', pop26 > 0 ? nf(pop26, 0) + ' hab.' : '—', pop26 > 0 ? pop26 : null, popBr,
   popBr > 0 ? 'IBGE · ' + nf(popBr, 0) + ' habitantes no Brasil em 2026, incluindo o DF.' : '');
  const pib = Number(obterPibMap()[cod]);
  exibir('hfPerfilPib', formatarPibReais(pib), pib > 0 ? pib : null, brasil.pib2023,
   'IBGE · PIB do Brasil em 2023, incluindo o DF · R$ ' + nf(brasil.pib2023, 0));

  aplicarExtras(null, cod);
  exibir('hfPerfilReceitas', '…');
  exibir('hfPerfilDespesas', '…');
  agendarPerfil();
 }

 async function carregarPerfil(){
  const cod = Number(municipio.codigo);
  const seq = reqSeq;
  const atual = () => seq === reqSeq && Number(municipio?.codigo) === cod;
  const api = window.SupabaseIBS;

  // Nunca somar estágios da despesa ou comparar outra competência com 2025.
  const valorFiscal = (obj, tipo) => {
   const valorMi = Number(obj?.[tipo + '_correntes_mi']);
   const ano = Number(obj?.[tipo + '_correntes_ano']);
   return ano === 2025 && valorMi > 0 ? { ano, valorMi } : null;
  };

  // Consulta perfil_municipios_extras primeiro: se receitas e despesas de 2025 já
  // estiverem preenchidas no cadastro consolidado, evita consultar fato_receita,
  // fato_despesa e carregar equilibrio.js na abertura inicial do perfil.
  const extra = await (api?.buscarPerfilMunicipioExtra?.(cod).catch(() => null) || Promise.resolve(null));
  if (!atual()) return;
  aplicarExtras(extra, cod);

  const recExtra = valorFiscal(extra, 'receitas');
  const despExtra = valorFiscal(extra, 'despesas');
  if (recExtra) exibirFiscal('Receitas', recExtra);
  if (despExtra) exibirFiscal('Despesas', despExtra);

  const tarefasFaltantes = [];
  if (!despExtra) {
   tarefasFaltantes.push(
    (api?.buscarDespesaCorrenteRecente?.(cod, { liquidada2025: true }).catch(() => null) || Promise.resolve(null))
     .then(desp => { if (atual()) exibirFiscal('Despesas', desp); })
   );
  }
  if (!recExtra) {
   tarefasFaltantes.push((async () => {
    let rec = null;
    try {
     if (!(HF_MODS.recursosLivres || recursosLivresEquilibrio)?.obterReceitaCorrenteRecente) {
      await garantirModuloApp('equilibrio');
     }
     if (!atual()) return;
     const mod = HF_MODS.recursosLivres || recursosLivresEquilibrio;
     rec = await mod?.obterReceitaCorrenteRecente?.(cod, { aposDeducoes2025: true });
    } catch (_) { rec = null; }
    if (atual()) exibirFiscal('Receitas', rec);
   })());
  }
  if (tarefasFaltantes.length) await Promise.all(tarefasFaltantes);
 }

 return { atualizar, agendarPerfil, atualizarPibConsumo };
})();

atualizarUiBaseDestino();
atualizarRotulosMunicipais();
configurarCrescimentosMunicipais();
redraw();lerExercicio();
hfFlow.iniciar();
carregarPesosConsumoRemoto();
function atualizarPremissasIpmIcms(){
 referenciasPorCidade.clear();
 configurarCrescimentosMunicipais();
 edicaoAnual++;
 redraw();
}
window.addEventListener('hf:ipm-icms-atualizado',atualizarPremissasIpmIcms);
window.addEventListener('hf:ipm-icms-sc-atualizado',atualizarPremissasIpmIcms);
if(window.__HF_PENDING_SCENARIO__){
 const pend=window.__HF_PENDING_SCENARIO__;
 window.__HF_PENDING_SCENARIO__=null;
 window.hfProjApi?.setCategoria?.(pend,{force:true});
 hfFlow.liberarEAtualizar();
}
if(location.hash==='#equilibrio-fiscal'||(!location.hash&&location.origin==='https://consulta-fiscal-siconfi-municipal.sweetowlet41.chatgpt.site')){
 const solicitado=Number(new URLSearchParams(location.search).get('municipio'));
 const escolhido=perfilPorCodigo.get(solicitado);
 if(escolhido&&municipio.codigo!==escolhido.codigo){
  seletorUF.value=escolhido.uf;listarMunicipios(escolhido.uf,escolhido.codigo);seletorMunicipio.onchange();
 }
 document.querySelector('[data-pane="equilibrioFiscal"]').click();
}
