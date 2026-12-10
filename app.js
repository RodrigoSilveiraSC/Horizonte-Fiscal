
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
let model,seguroAnterior,page=0,filtered=[];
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
 const baseCen={categoria:'projetado',baseDestino:cenario.baseDestino||'consumo',modo:cenario.modo,modoPop:cenario.modoPop,tipoBase:cenario.tipoBase,edicaoAnual:cenario.edicaoAnual};
 for(const campo of camposCenario){
  const k=campo.dataset.param;
  if(k==='iss')baseCen[k]=crescimentoMunicipalPadrao.iss;
  else if(k==='icms')baseCen[k]=crescimentoMunicipalPadrao.icms;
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
const cachePartNacionalProj={modelo:null,base28Total:null,base28Cidade:null,porAno:new Map()};
function calcularVariacaoPartNacional(anoAlvo){
 if(!model||!model.baseRef?.entes)return null;
 const y=Number(anoAlvo);
 if(!Number.isFinite(y))return null;
 const c=model.cenario;
 if(cachePartNacionalProj.modelo!==model){
  cachePartNacionalProj.modelo=model;
  cachePartNacionalProj.base28Total=null;
  cachePartNacionalProj.base28Cidade=null;
  cachePartNacionalProj.porAno.clear();
 }
 const calcularTotaisAno=anoRef=>{
  const {entes}=model.baseRef;
  let totBr=0,recCid=null;
  if(anoRef<=2025){
   const fator=fatorMonetario(anoRef,c);
   for(let i=0;i<entes.length;i++){
    if(entes[i].t!=='M')continue;
    const p=perfilPorCodigo.get(entes[i].code);
    const row=p?.receitas?.find(r=>r[0]===anoRef);
    if(row&&row[1]!=null&&row[2]!=null){
     const v=milhoes(row[1]+row[2])*fator;
     totBr+=v;
     if(entes[i].code===municipio.codigo)recCid=v;
    }
   }
  }else if(anoRef===2026){
   for(let i=0;i<entes.length;i++){
    if(entes[i].t!=='M')continue;
    const p=perfilPorCodigo.get(entes[i].code);
    const b=projecaoDe2026(c.tipoBase,p);
    const v=(b.iss||0)+(b.icms||0);
    totBr+=v;
    if(entes[i].code===municipio.codigo)recCid=v;
   }
  }else{
   const ibsArr=model.ibsPorAno?.get(anoRef);
   if(!ibsArr)return {totBr:0,recCid:null};
   const legado=transicao(anoRef).legado;
   const fator=fatorMonetario(anoRef,c);
   for(let i=0;i<entes.length;i++){
    if(entes[i].t!=='M')continue;
    const p=perfilPorCodigo.get(entes[i].code);
    let v=ibsArr[i];
    if(legado>0){
     const {iss,icms}=projetaTributos(anoRef,legado,parametrosDaCidade(p,c),p);
     v+=(iss+icms)*fator;
    }
    totBr+=v;
    if(entes[i].code===municipio.codigo)recCid=v;
   }
  }
  return {totBr,recCid};
 };

 if(cachePartNacionalProj.base28Total==null){
  const b28=calcularTotaisAno(2028);
  cachePartNacionalProj.base28Total=b28.totBr;
  cachePartNacionalProj.base28Cidade=b28.recCid;
 }
 if(cachePartNacionalProj.porAno.has(y))return cachePartNacionalProj.porAno.get(y);

 const {totBr,recCid}=calcularTotaisAno(y);
 const shareBase28=(cachePartNacionalProj.base28Total>0&&Number.isFinite(cachePartNacionalProj.base28Cidade))
  ?(cachePartNacionalProj.base28Cidade/cachePartNacionalProj.base28Total):null;
 const shareAno=(totBr>0&&Number.isFinite(recCid))?(recCid/totBr):null;
 const varPct=(shareBase28>0&&Number.isFinite(shareAno))?((shareAno-shareBase28)/shareBase28):null;
 const varPctStr=varPct==null?'—':((varPct>0.0005?'+':varPct<-0.0005?'−':'')+pct(Math.abs(varPct),1));
 const res={ano:y,shareAno,shareBase28,varPct,varPctStr};
 cachePartNacionalProj.porAno.set(y,res);
 return res;
}

function calcularDiagnosticoExecutivo(inicioJanela,fimJanela){
 if(!model)return null;
 const ini=Math.max(2028,inicioJanela||2028);
 const fim=Math.max(2026,fimJanela||2033);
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
 const mecanismo33=(r33?.pay||0)>0.01?'o Fundo de Transição e o Seguro-Receita':'o Fundo de Transição';
 const fatia33Txt=amort33>=0.05?(' respondendo por '+pct(amort33,0)+' da arrecadação naquele ano'):'';
 if(sinal33<0){
  paragrafo1='No '+nomeCen+', a extinção do ISS e do ICMS em 2033 resulta em receita '+dif33Str+' ('+pct33Fmt+') abaixo do modelo atual, com o peso nacional recuando '+varPartNac33Str+' frente a 2028. A queda reflete a migração da cobrança da origem para o destino; '+mecanismo33+' amortecem o impacto inicial,'+fatia33Txt+'.';
 }else if(sinal33>0){
  paragrafo1='No '+nomeCen+', a substituição integral do ISS e do ICMS em 2033 eleva a receita estimada em '+dif33Str+' ('+pct33Fmt+') frente ao sistema anterior, com participação nacional em '+varPartNac33Str+' ante 2028. A cobrança no destino já favorece o caixa local na primeira etapa, enquanto '+mecanismo33+' seguem presentes'+fatia33Txt+'.';
 }else{
  paragrafo1='No '+nomeCen+', a extinção do ISS e do ICMS em 2033 ocorre em equilíbrio, mantendo a arrecadação próxima ao patamar sem reforma ('+pct33Fmt+') e peso nacional em '+varPartNac33Str+' ante 2028. Nessa fase, '+mecanismo33+' sustentam a transição'+fatia33Txt+', evitando choques orçamentários.';
 }

 // 3. Bloco 2 — Tendência até 2040 (recuo inicial do Fundo de Transição: 90% -> 76%)
 const delta33_40=(Number.isFinite(varPartNac40)&&Number.isFinite(varPartNac33))?(varPartNac40-varPartNac33):0;
 const fatia40Txt=amort40>=0.05?(' — quando os amortecedores de transição ainda respondem por '+pct(amort40,0)+' do caixa municipal —'):'';
 if(sinalPart40<0){
  const ritmo40=delta33_40<-0.008?'aprofunda gradualmente a perda relativa observada em 2033':(delta33_40>0.008?'reduz parte da perda relativa inicial':'mantém o patamar de recuo relativo');
  paragrafo2='Entre 2034 e 2040, o Fundo de Transição cai 2 pontos percentuais ao ano (de 90% para 76% do IBS nacional) e amplia o peso do consumo no destino. Até 2040'+fatia40Txt+', '+nomeMun+' '+ritmo40+', acumulando variação de '+varPartNac40Str+' na participação nacional frente a 2028.';
 }else if(sinalPart40>0){
  const ritmo40=delta33_40>0.008?'acelera o ganho relativo da cidade frente à média brasileira':(delta33_40<-0.008?'modera o ritmo de expansão frente a 2033':'sustenta o ganho relativo conquistado em 2033');
  paragrafo2='Entre 2034 e 2040, o recuo de 2 pontos percentuais ao ano do Fundo de Transição (de 90% para 76% do IBS nacional) aumenta a parcela distribuída no destino. Até 2040'+fatia40Txt+', essa dinâmica '+ritmo40+', levando o peso nacional a '+varPartNac40Str+' frente a 2028.';
 }else{
  paragrafo2='Entre 2034 e 2040, o Fundo de Transição recua de 90% para 76% do IBS nacional e aumenta gradualmente a parcela no destino. Até 2040'+fatia40Txt+', a participação de '+nomeMun+' na receita nacional mantém-se próxima à base pré-reforma ('+varPartNac40Str+' frente a 2028).';
 }

 // 4. Bloco 3 — Após 2040 (longo prazo: 2041–2078 e horizonte 2100)
 const segTxtLongo=somaSeguro>0.05
  ?(' O Seguro-Receita é acionado em '+anosComSeguro.length+' exercícios até 2096 (acumulando R$ '+nf(somaSeguro,1)+' mi), suavizando a convergência.')
  :' Sem necessidade de acionar o Seguro-Receita no cenário ativo, o ajuste ocorre inteiramente via Fundo de Transição até 2077.';
 const dif2100Txt=(Number.isFinite(varPartNac2100)&&Number.isFinite(varPartNac78)&&Math.abs(varPartNac2100-varPartNac78)>=0.015)
  ?(', alcançando '+varPartNac2100Str+' em '+anoFinal)
  :'';
 if(sinalPart78<0||sinalPart2100<0){
  paragrafo3='A partir de 2041, a redução contínua do Fundo até sua extinção em 2078 transfere 100% da arrecadação para o consumo no destino e para a cota estadual baseada na população, levando o peso nacional de '+nomeMun+' a '+varPartNac78Str+' em 2078'+dif2100Txt+'.'+segTxtLongo+' A trajetória reforça a necessidade de ampliar receitas próprias e conter despesas rígidas.';
 }else if(sinalPart78>0||sinalPart2100>0){
  paragrafo3='A partir de 2041, o esvaziamento progressivo do Fundo até 2078 consolida o modelo 100% no destino (consumo local e cota estadual populacional), elevando a participação de '+nomeMun+' na receita nacional para '+varPartNac78Str+' em 2078'+dif2100Txt+'.'+segTxtLongo+' No longo prazo, o novo sistema amplia o espaço fiscal frente à média nacional.';
 }else{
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

 return {
  ini,fim,saldoAcum,saldoStr,
  com33,sem33,dif33,dif33Str,dif33Rotulo,sinal33,pct33,pct33Fmt,rec33Str,
  sem33Fmt,com33Fmt,ratioSem33,ratioCom33,
  comFim,semFim,difFim,pctFim,pctFimFmt,recFimStr,
  varPartNacFim,varPartNacFimStr,sinalPartFim,partNacAno:fim,
  partNacFim:sFim,partNacBase28:s28,
  partNac28Fmt,partNacFimFmt,ratioPart28,ratioPartFim,
  ehQueda,ehNeutro,amort33,somaSeguro,nomeCen,
  mancheteTexto,mancheteHtml,paragrafo1,paragrafo2,paragrafo3,texto
 };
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
 const cores={iss:'#8d609a',icms:'#567f60',hist:'#007F73',ibsMunicipal:'#2B83BA',cotaEstadual:'#476B9E',pay:'#B8434F',bruto:'#007F73',issIntegral:'#C25934',icmsIntegral:'#137CA0',somaSimulada:'#64748B'};
 const SERIES_SEM_REFORMA=new Set(['somaSimulada','issIntegral','icmsIntegral']);
 const limiteSemReforma=()=>model?.cenario?.categoria==='base'?anoFinal:2033;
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
 const esquerda=58,topo=32,fundo=250,altura=296;
 const margemDireita=()=>18;
 const x=anoRef=>serie.length>1?esquerda+(anoRef-serie[0].y)*(largura-esquerda-margemDireita())/(serie.at(-1).y-serie[0].y):esquerda;
 const y=valor=>fundo-(valor-minimoY)/(maximoY-minimoY)*(fundo-topo);
 const opcoes=campos=>campos.map(([campo,nome])=>
  '<label style="--cor:'+cores[campo]+'"><input type="checkbox" value="'+campo+'" '+(visiveis.has(campo)?'checked':'')+'>'+nome+'</label>').join('');
 legenda.innerHTML=opcoes(comReforma);
 el('seriesComparacao').innerHTML=opcoes(comparativas);
 const seletorAno=el('projAno');
 const parcelas=[
  ['iss','ISS'],['icms','Cota-parte do ICMS'],['hist','Fundo de Transição'],
  ['ibsMunicipal','IBS Municipal'],['cotaEstadual','Cota-parte IBS Estadual'],['pay','Seguro-Receita']
 ];
 const dinheiro=valor=>formatarMoedaProj(valor,false);
 const corBrutoAtiva=()=>ultimoDiagnosticoProj?.ehQueda?'#B84A27':'#007F73';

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
    const cor=(d0+d1)<0?'#F6DCD3':'#DCEDE9';
    out.push('<polygon data-faixa="cenarios" points="'+x0.toFixed(1)+','+yb0.toFixed(1)+' '+x1.toFixed(1)+','+yb1.toFixed(1)+' '+x1.toFixed(1)+','+ys1.toFixed(1)+' '+x0.toFixed(1)+','+ys0.toFixed(1)+'" fill="'+cor+'" fill-opacity="0.72"/>');
   }else{
    const t=Math.abs(d0)/(Math.abs(d0)+Math.abs(d1));
    const xc=x0+t*(x1-x0),yc=yb0+t*(yb1-yb0);
    const cor0=d0<0?'#F6DCD3':'#DCEDE9',cor1=d1<0?'#F6DCD3':'#DCEDE9';
    out.push('<polygon data-faixa="cenarios" points="'+x0.toFixed(1)+','+yb0.toFixed(1)+' '+xc.toFixed(1)+','+yc.toFixed(1)+' '+x0.toFixed(1)+','+ys0.toFixed(1)+'" fill="'+cor0+'" fill-opacity="0.72"/>');
    out.push('<polygon data-faixa="cenarios" points="'+xc.toFixed(1)+','+yc.toFixed(1)+' '+x1.toFixed(1)+','+yb1.toFixed(1)+' '+x1.toFixed(1)+','+ys1.toFixed(1)+'" fill="'+cor1+'" fill-opacity="0.72"/>');
   }
  }
  return out.join('');
 }

 function emitirAtualizacao(linha){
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
  const ini=serie.length?serie[0].y:hfProjState.anoInicio;
  const fim=serie.length?serie.at(-1).y:hfProjState.anoFim;
  ultimoDiagnosticoProj=calcularDiagnosticoExecutivo(Math.max(2028,ini),fim);
  atualizarResumo(linha);
  const unidTxt=hfProjState.escala==='percapita'?'R$/hab '+unidadeDaSerie(model.cenario):'R$ milhões '+unidadeDaSerie(model.cenario);
  el('resumoAnoGrafico').textContent=ano+' · '+linha.situacao+' · '+unidTxt+' e variação sobre '+anterior.y;
  const corB=corBrutoAtiva();
  const itensValores=campos.map(([campo,nome])=>
   '<div style="--cor:'+(campo==='bruto'?corB:cores[campo])+'"><dt>'+nome+'</dt><dd>'+valorComVariacao(converterValorMetrica(linha[campo],linha.y),converterValorMetrica(anterior[campo],anterior.y),campo==='pay')+'</dd></div>');
  el('valoresGrafico').innerHTML=itensValores.join('');
  emitirAtualizacao(linha);
  const cursor=el('cursorGrafico');
  if(!cursor)return;
  const pos=x(ano);
  const circulos=campos.filter(([campo])=>valorNoEixo(indice,campo)!=null).map(([campo])=>
   '<circle cx="'+pos+'" cy="'+y(valorNoEixo(indice,campo))+'" r="3.8" fill="'+(campo==='bruto'?corB:cores[campo])+'" stroke="white" stroke-width="1.5"/>');
  cursor.innerHTML=(ano===serie.at(-1).y?'':'<line x1="'+pos+'" x2="'+pos+'" y1="'+topo+'" y2="'+fundo+'" stroke="#8ea1aa" stroke-dasharray="3 3"/>')+circulos.join('');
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
  const corB=corBrutoAtiva();
  svg.setAttribute('viewBox','0 0 '+largura+' '+altura);
  const campos=camposGrafico.filter(([campo])=>visiveis.has(campo));
  if(!campos.length){
   svg.innerHTML='<text x="50%" y="50%" text-anchor="middle" fill="#536b78">Selecione uma receita para exibir a série.</text>';
   mostrarAno(ano);
   return;
  }
  const valores=campos.flatMap(([campo])=>serie.map((_,i)=>valorNoEixo(i,campo))).filter(Number.isFinite);
  const minimo=Math.min(0,...valores),maximo=Math.max(0,...valores);
  const passoBruto=(maximo-minimo||1)/4;
  const ordem=10**Math.floor(Math.log10(passoBruto));
  const escalaY=([1,2,2.5,5,10].find(n=>n*ordem>=passoBruto)??10)*ordem;
  minimoY=Math.floor(minimo/escalaY)*escalaY;
  maximoY=Math.max(minimoY+escalaY,Math.ceil(maximo/escalaY)*escalaY);
  const primeiro=serie[0].y,ultimo=serie.at(-1).y;
  const ultimoReal=serie.filter(z=>z.situacao!=='Projetado').at(-1)?.y??primeiro-1;
  const divisao=Math.max(esquerda,Math.min(x(ultimo),x(ultimoReal+.5))),fim=x(ultimo);

  const partes=[];
  partes.push(
   '<defs>'+
    '<linearGradient id="hfProjAreaGrad" x1="0" y1="0" x2="0" y2="1">'+
     '<stop offset="0%" stop-color="'+corB+'" stop-opacity="0.16"/>'+
     '<stop offset="85%" stop-color="'+corB+'" stop-opacity="0.02"/>'+
     '<stop offset="100%" stop-color="'+corB+'" stop-opacity="0"/>'+
    '</linearGradient>'+
   '</defs>'
  );
  if(ultimoReal>=primeiro&&divisao>esquerda+2){
   partes.push(
    '<rect x="'+esquerda+'" y="'+topo+'" width="'+(divisao-esquerda).toFixed(1)+'" height="'+(fundo-topo)+'" fill="#F5F8FA" rx="4"/>',
    '<line x1="'+divisao.toFixed(1)+'" x2="'+divisao.toFixed(1)+'" y1="'+topo+'" y2="'+fundo+'" stroke="#CBD8E0" stroke-width="1.15" stroke-dasharray="3 3"/>'
   );
   if(divisao-esquerda>=56){
    partes.push('<text x="'+(esquerda+8)+'" y="'+(topo+13)+'" font-size="9.5" font-weight="700" letter-spacing="0.03em" fill="#64748B">REALIZADO</text>');
   }
   if(fim-divisao>=68){
    partes.push('<text x="'+(divisao+8).toFixed(1)+'" y="'+(topo+13)+'" font-size="9.5" font-weight="700" letter-spacing="0.03em" fill="#007F73">PROJEÇÃO</text>');
   }
  }
  // Grade horizontal suave e moderna
  for(let marca=Math.round(minimoY/escalaY);marca<=Math.round(maximoY/escalaY);marca++){
   const v=marca*escalaY,pos=y(v);
   const ehBase=marca===Math.round(minimoY/escalaY);
   partes.push(
    '<line x1="'+esquerda+'" x2="'+fim+'" y1="'+pos.toFixed(1)+'" y2="'+pos.toFixed(1)+'" stroke="'+(ehBase?'#C8D7DF':'#EAF1F4')+'" stroke-width="'+(ehBase?'1.2':'1')+'"'+(ehBase?'':' stroke-dasharray="3 3"')+'/>',
    '<text x="'+(esquerda-9)+'" y="'+(pos+3.5).toFixed(1)+'" text-anchor="end" font-size="12" fill="#64748B">'+nf(v,Number.isInteger(v)?0:Math.min(6,Math.max(1,1-Math.floor(Math.log10(escalaY)))))+'</text>'
   );
  }

  // Área sombreada suave sob a curva principal (Com reforma) no trecho projetado
  if(visiveis.has('bruto')){
   const ptsArea=[];
   serie.forEach((z,i)=>{
    if(z.y<ultimoReal)return;
    const v=valorNoEixo(i,'bruto');
    if(Number.isFinite(v))ptsArea.push({x:x(z.y),y:y(v)});
   });
   if(ptsArea.length>=2){
    const dArea='M'+ptsArea[0].x.toFixed(1)+' '+fundo.toFixed(1)+' '+
     ptsArea.map(p=>'L'+p.x.toFixed(1)+' '+p.y.toFixed(1)).join(' ')+
     ' L'+ptsArea.at(-1).x.toFixed(1)+' '+fundo.toFixed(1)+' Z';
    partes.push('<path d="'+dArea+'" fill="url(#hfProjAreaGrad)"/>');
   }
  }
  partes.push(faixaEntreCenarios(ultimoReal));

  // Marcos regulatórios verticais sutis (2027, 2029, 2033, 2078)
  const marcosVisiveis=[];
  let ultimoMarcoX=-Infinity;
  for(const m of MARCOS_REGULATORIOS_PROJ){
   if(m.y<=primeiro||m.y>ultimo||m.y===2096)continue;
   const mx=x(m.y);
   const eh33=m.y===2033;
   partes.push('<line data-marco="'+m.y+'" x1="'+mx.toFixed(1)+'" x2="'+mx.toFixed(1)+'" y1="'+topo+'" y2="'+fundo+'" stroke="'+(eh33?'#9EB7C2':'#D4E0E5')+'" stroke-width="'+(eh33?'1.25':'1')+'" stroke-dasharray="3 3"/>');
   const espacoMin=largura<480?56:68;
   if(mx-ultimoMarcoX>=espacoMin||eh33){
    if(eh33&&marcosVisiveis.length&&mx-marcosVisiveis.at(-1).mx<espacoMin){
     marcosVisiveis.pop();
    }
    marcosVisiveis.push({...m,mx});
    ultimoMarcoX=mx;
   }
  }

  // Eixo X limpo: no recorte Até 2033 destaca os anos-marco; nos demais, intervalo limpo + marcos no topo
  if(ultimo<=2033&&marcosVisiveis.length){
   const ancoras=[{y:primeiro,sigla:''}];
   if(primeiro<=2020&&marcosVisiveis[0].y>=2027&&(x(2023)-x(primeiro)>=44)&&(x(marcosVisiveis[0].y)-x(2023)>=48)){
    ancoras.push({y:2023,sigla:''});
   }
   ancoras.push(...marcosVisiveis);
   for(const a of ancoras){
    const ax=x(a.y);
    const anchor=fim-ax<26?'end':ax-esquerda<18?'start':'middle';
    partes.push('<text x="'+ax.toFixed(1)+'" y="'+(fundo+18)+'" text-anchor="'+anchor+'" font-size="12" font-weight="'+(a.sigla?'700':'550')+'" fill="'+(a.sigla?'#102C3A':'#64748B')+'">'+a.y+'</text>');
    if(a.sigla){
     partes.push('<text x="'+ax.toFixed(1)+'" y="'+(fundo+32)+'" text-anchor="'+anchor+'" font-size="9.5" fill="#526775">'+a.sigla+'</text>');
    }
   }
  }else{
   const espaco=largura<450?48:58;
   const intervalo=[2,5,10,20,50].find(p=>x(primeiro+p)-x(primeiro)>=espaco)??50;
   const marcas=[primeiro];
   for(let a=Math.ceil((primeiro+1)/intervalo)*intervalo;a<ultimo;a+=intervalo)if(x(a)-esquerda>=42&&fim-x(a)>=espaco)marcas.push(a);
   marcas.push(ultimo);
   for(const a of marcas){
    partes.push('<text x="'+x(a).toFixed(1)+'" y="'+(fundo+19)+'" text-anchor="middle" font-size="12" fill="'+(a===ultimo?'#102C3A':'#64748B')+'" font-weight="'+(a===ultimo?'700':'550')+'">'+a+'</text>');
   }
   for(const m of marcosVisiveis){
    const anchor=fim-m.mx<38?'end':(m.mx-esquerda<38?'start':'middle');
    partes.push('<text x="'+m.mx.toFixed(1)+'" y="'+(topo-9)+'" text-anchor="'+anchor+'" font-size="9.5" font-weight="700" fill="'+(m.y===2033?'#102C3A':'#526775')+'">'+m.y+' · '+m.sigla+'</text>');
   }
  }

  // Curvas principais (Sem reforma encerra em 2033)
  for(const [campo] of campos.slice().sort(([a],[b])=>Number(a==='bruto')-Number(b==='bruto'))){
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
    let estilo='';
    if(campo.endsWith('Integral'))estilo='stroke-dasharray="2 4" stroke-linecap="round"';
    if(campo==='somaSimulada')estilo='stroke-dasharray="6 4"';
    const espessura=campo==='bruto'?3.0:campo==='somaSimulada'?2.1:1.85;
    const cor=campo==='bruto'?(projecao?corB:'#5E7581'):cores[campo];
    partes.push('<path data-serie="'+campo+'" d="'+caminho+'" fill="none" stroke="'+cor+'" stroke-width="'+espessura+'" stroke-linejoin="round" stroke-linecap="round" '+estilo+'/>');
   }
  }

  // Pontos de destaque finais + rótulos diretos limpos
  const ultimoIdx=serie.length-1;
  const limSemDot=limiteSemReforma();
  const anoSemAlvo=Math.min(ultimo,limSemDot);
  const idxSemFim=serie.findIndex(z=>z.y===anoSemAlvo);
  if(visiveis.has('bruto')){
   const vbFim=valorNoEixo(ultimoIdx,'bruto');
   if(Number.isFinite(vbFim)){
    partes.push('<circle cx="'+fim.toFixed(1)+'" cy="'+y(vbFim).toFixed(1)+'" r="4.5" fill="'+corB+'" stroke="#FFFFFF" stroke-width="2"/>');
   }
  }
  if(visiveis.has('somaSimulada')&&idxSemFim>=0){
   const vsFim=valorNoEixo(idxSemFim,'somaSimulada');
   if(Number.isFinite(vsFim)){
    partes.push('<circle cx="'+x(anoSemAlvo).toFixed(1)+'" cy="'+y(vsFim).toFixed(1)+'" r="4" fill="#64748B" stroke="#FFFFFF" stroke-width="2"/>');
   }
  }

  /* Rótulos laterais removidos — legenda exibida acima do gráfico */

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
 el('projLegenda').onchange=legenda.onchange=el('seriesComparacao').onchange=e=>{
  if(e.target.checked)visiveis.add(e.target.value);else visiveis.delete(e.target.value);
  desenhar();
 };
 svg.onkeydown=e=>{
  if(!serie.length||!['ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();
  mostrarAno(Math.max(serie[0].y,Math.min(serie.at(-1).y,ano+(e.key==='ArrowLeft'?-1:1))));
 };
 if(typeof ResizeObserver==='function')new ResizeObserver(()=>{if(svg.clientWidth!==largura)desenhar()}).observe(svg);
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
  svg.setAttribute('aria-label','Linhas de receita de ' + municipio.nome + ' de '+serie[0].y+' a '+ultimo+'. ');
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
   const mudou=hfProjState.categoria!==cat;
   if(!mudou&&!opts.force)return;
   hfProjState.categoria=cat;
   hfProjState.metricaProjetado=hfProjState.metrica;
   el('modoValores').value=hfProjState.modoValor==='nominal'?'nominal':'real';
   if(mudou){
    redraw();
   }else{
    atualizarGraficoReceita();
    if(typeof comparador!=='undefined')comparador.atualizar();
    if(typeof hfFlow!=='undefined')hfFlow.invalidarEAtualizarVisiveis();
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
    {id:'icms',pilar:'origem',nome:'Cota-parte ICMS'+sufLegado,nomeCurto:'Cota-parte ICMS',cor:'#567F60',val:vIcms},
    {id:'iss',pilar:'origem',nome:'ISS'+sufLegado,nomeCurto:'ISS',cor:'#8D609A',val:vIss},
    {id:'hist',pilar:'transicao',nome:'Fundo de Transição',nomeCurto:'Fundo de Transição',cor:'#007F73',val:vHist},
    {id:'pay',pilar:'transicao',nome:'Seguro-Receita',nomeCurto:'Seguro-Receita',cor:'#B8434F',val:vPay},
    {id:'ibsMunicipal',pilar:'destino',nome:'IBS Municipal',nomeCurto:'IBS Municipal',cor:'#2B83BA',val:vIbsMun},
    {id:'cotaEstadual',pilar:'destino',nome:'Cota-parte IBS Est.',nomeCurto:'Cota-parte IBS Est.',cor:'#476B9E',val:vIbsEst}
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
    {id:'origem',nome:'Tributos em Extinção',sub:'Origem',cor:'#8D609A',val:vIcms+vIss},
    {id:'transicao',nome:'Amortecedores',sub:'Transição',cor:'#007F73',val:vHist+vPay},
    {id:'destino',nome:'Novo Sistema',sub:'Destino',cor:'#2B83BA',val:vIbsMun+vIbsEst}
   ].map(p=>({...p,valFmt:dinheiro(p.val),share:totalSankey>0?p.val/totalSankey:0}));

   const destinosSankey=[
    {id:'liquido',nome:'Receita Líquida',sub:'Municipal',cor:'#007F73',val:liquidoAno},
    {id:'fundeb',nome:'Retenção FUNDEB',sub:'20% sobre a fração vinculada ao ICMS histórico',cor:'#C98A1A',val:fundebFinal},
    {id:'custeio',nome:'Custeio CGIBS',sub:'Admin. IBS',cor:'#64748B',val:custeioFinal}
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
   const aliqPl=aliquotasPlenas(model.cenario);
   const mPlena=aliqPl?.municipal||4.0;
   const eCotaPlena=0.25*(aliqPl?.estadual||14.7);
   const sIbsMunDest=(mPlena+eCotaPlena)>0?mPlena/(mPlena+eCotaPlena):0.5212;
   const sCotaEstDest=1-sIbsMunDest;

   const ySk=linha.y;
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
    {id:'icms',pilar:'origem',nome:'Cota-parte ICMS'+sufLegado,nomeCurto:'Cota-parte ICMS',cor:'#567F60',val:pOrigLeg*sIcmsOrig},
    {id:'iss',pilar:'origem',nome:'ISS'+sufLegado,nomeCurto:'ISS',cor:'#8D609A',val:pOrigLeg*sIssOrig},
    {id:'hist',pilar:'transicao',nome:'Fundo de Transição',nomeCurto:'Fundo de Transição',cor:'#007F73',val:pHistLeg},
    {id:'pay',pilar:'transicao',nome:'Reserva Seguro-Receita',nomeCurto:'Reserva Seguro-Receita',cor:'#B8434F',val:pPayLeg},
    {id:'ibsMunicipal',pilar:'destino',nome:'IBS Municipal',nomeCurto:'IBS Municipal',cor:'#2B83BA',val:pDestLeg*sIbsMunDest},
    {id:'cotaEstadual',pilar:'destino',nome:'Cota-parte IBS Est.',nomeCurto:'Cota-parte IBS Est.',cor:'#476B9E',val:pDestLeg*sCotaEstDest}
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
    {id:'origem',nome:'Tributos em Extinção',sub:'Origem',cor:'#8D609A',val:pOrigLeg},
    {id:'transicao',nome:'Amortecedores',sub:'Transição',cor:'#007F73',val:pHistLeg+pPayLeg},
    {id:'destino',nome:'Novo Sistema',sub:'Destino',cor:'#2B83BA',val:pDestLeg}
   ].map(p=>({...p,valFmt:fmtPctLegal(p.val),share:p.val/100}));
   const destinosSankeyLegal=[
    {id:'liquido',nome:'Receita Líquida',sub:'Municipal',cor:'#007F73',val:liqLeg},
    {id:'fundeb',nome:'Retenção FUNDEB',sub:'20% sobre a fração vinculada ao ICMS histórico',cor:'#C98A1A',val:fundebLeg},
    {id:'custeio',nome:'Custeio CGIBS',sub:'Admin. IBS',cor:'#64748B',val:custeioLeg}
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
  aplicarPremissas:()=>Boolean(redraw()),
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
function atualizarMemoria(cenario){
 const ehBase=cenario?.categoria==='base';
 const real=cenario.modo==='real';
 el('param-ipca').disabled=real||ehBase;
 for(const botao of document.querySelectorAll('button[data-campo="ipca"]'))botao.disabled=real||ehBase;
 for(const item of document.querySelectorAll('[data-precos]'))item.textContent=ehBase?(real?'a preços constantes de dezembro de 2026 (Cenário Base · inflação futura 0%)':'em valores nominais de 2019 a 2026 e base fixa de 2026 após (Cenário Base · inflação futura 0%)'):real?'a preços de dezembro de 2026':'em valores nominais';
 for(const item of document.querySelectorAll('[data-unidade]'))item.textContent=unidadeDaSerie(cenario);
 
 el('memoriaIPCA').innerHTML=Array.from({length:anoFinal-2015+1},(_,i)=>{
  const ano=2015+i;
  const origem=ehBase&&ano>anoPrecos?'Inflação zero (Cenário Base 2026)':ano<anoPrecos?'IBGE':ano<2030?escapeHTML(ipcaPadrao[ano].fonte):cenario.ipca===ipcaPadrao[2030].taxa?'Premissa de longo prazo':'Taxa ajustada no cenário';
  return bodyRow([ano,nf(ipcaDoAno(ano,cenario))+'%',origem,nf(fatorMonetario(ano,cenario),6)]);
 }).join('');
 const taxaExibida=valor=>valor.toLocaleString('pt-BR',{maximumFractionDigits:8})+'%';
 const bases=[
  ['ISS no Município',2027,'2027 e 2028',cenario.iss],
  ['Cota-parte bruta do ICMS no Município',2027,'2027 e 2028',cenario.icms],
  ['Base nacional do IBS',2027,'2027 e 2028',taxaRealNacional(2027,cenario)],
  ['Receita nacional',2029,'2029 a 2100',taxaRealNacional(2029,cenario)]
 ];
 el('tituloTaxaAplicada').textContent='Taxa nominal no primeiro ano de aplicação';
 el('metodoTaxas').innerHTML=bases.map(([nome,inicio,periodo,taxa])=>{
  const definicao=ehBase?'Congelada em 0% (Cenário Base 2026)':(nome==='Base nacional do IBS'?'Premissa fixa do painel':'Ajustável nos parâmetros');
  return bodyRow([nome,periodo,taxaExibida(taxa),taxaExibida(100*(fatorNominal(taxa,ipcaDoAno(inicio,cenario))-1)),definicao]);
 }).join('');
 const issExemplo=1000*fatorNominal(cenario.iss,ipcaDoAno(2027,cenario))*fatorMonetario(2027,cenario);
 const unidade=ehBase?(real?'a preços constantes de dezembro de 2026':'em valores nominais (base 2026 · inflação futura 0%)'):real?'a preços de dezembro de 2026':'em valores nominais';
 el('exemploBaseISS').textContent='Com os parâmetros selecionados, cada R$ 1.000,00 de ISS em 2026 equivale a R$ '+nf(issExemplo,2)+' em 2027, '+unidade+'. O cálculo aplica '+taxaExibida(ipcaDoAno(2027,cenario))+' de IPCA e '+taxaExibida(cenario.iss)+' de variação real.';
 el('metodoCaixaIBS').innerHTML=model.annual.filter(r=>r.y>=2027&&r.y<=2033).map(r=>
  bodyRow([r.y,pct(r.fracaoLegado,0),nf(r.aliquotaMunicipal,3)+'%',nf(r.aliquotaEstadual,3)+'%',nf(r.mRef/1000,3),nf(r.eRef/1000,3),nf(r.T/1000,3)])).join('');
 const ano28=model.annual.find(z=>z.y===2028),ano29=model.years[0];
 el('passagem2029').textContent='IBS próprio de ' + municipio.nome + ' em R$ milhões '+unidadeDaSerie(cenario)+': '+nf(ano28.ibsMunicipal)+' em 2028 e '+nf(ano29.ibsMunicipal)+' em 2029. Em 2029, '+pct(ano29.fracaoDestino,0)+' da receita de referência segue ao destino. A diferença local de alíquota é aplicada após as retenções.';
 const aliquotas=aliquotasPlenas(cenario);
 el('metodoAliquotas').textContent='No cenário selecionado para 2029 em diante, a alíquota municipal plena é '+taxaExibida(aliquotas.municipal)+', a estadual é '+taxaExibida(aliquotas.estadual)+' e a soma é '+taxaExibida(aliquotas.municipal+aliquotas.estadual)+'. A participação de ' + municipio.nome + ' na receita equivale a '+taxaExibida(cenario.participacao)+' do peso municipal da aba IBS total por ente.';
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
const botaoPdf=el('imprimirReceita'), statusPdf=el('statusPdfReceita');
let urlPdfReceita;
async function imagemGraficoPdf(){
 const grafico=el('linhasReceita').cloneNode(true);
 const [, ,largura,altura]=grafico.getAttribute('viewBox').split(/\s+/).map(Number);
 grafico.setAttribute('xmlns','http://www.w3.org/2000/svg');
 grafico.setAttribute('width',largura);
 grafico.setAttribute('height',altura);
 grafico.querySelectorAll('text').forEach(t=>{
  t.setAttribute('font-family','sans-serif');
  t.setAttribute('font-size','11');
  t.setAttribute('fill','#486268');
 });
 const imagem=new Image();
 imagem.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(grafico));
 await imagem.decode();
 const canvas=document.createElement('canvas');
 canvas.width=largura*2;canvas.height=altura*2;
 canvas.getContext('2d').drawImage(imagem,0,0,canvas.width,canvas.height);
 return canvas.toDataURL('image/png');
}
botaoPdf.onclick=async()=>{
 botaoPdf.disabled=true;
 statusPdf.textContent='Gerando PDF…';
 try{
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
  const tinta=rgb(.08,.22,.27), branco=rgb(1,1,1);
  const coresVariacao={alta:rgb(.03,.39,.31),queda:rgb(.57,.23,.16),neutra:rgb(.32,.40,.42)};
  const largura=842,altura=595,margem=28;
  const colunas=[39,65,87,93,99,94,115,85,109];
  const pagina=()=>pdf.addPage([largura,altura]);
  const texto=(p,t,x,y,size=9,font=fonte,color=tinta)=>p.drawText(t,{x,y,size,font,color});
  for(let inicio=0;inicio<linhas.length;inicio+=25){
   const p=pagina();
   texto(p,'Receita anual de ' + municipio.nome,margem,552,18,negrito);
   texto(p,'R$ milhões · '+unidadeDaSerie(model.cenario),margem,531,10);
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
    if(j%2===0)p.drawRectangle({x:margem,y:y-5,width:786,height:17,color:rgb(.94,.97,.96)});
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
 }finally{botaoPdf.disabled=false}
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
 if(!model||typeof PDFLib==='undefined')return;
 const statusEl=el('hfLaminaStatus')||statusPdf;
 if(statusEl)statusEl.textContent='Gerando lâmina…';
 try{
  const png=await imagemGraficoPdf();
  const {PDFDocument,StandardFonts,rgb}=PDFLib;
  const pdf=await PDFDocument.create();
  pdf.setTitle('Lamina Executiva IBS - '+pdfSafe(municipio.nome));
  const fonte=await pdf.embedFont(StandardFonts.Helvetica);
  const negrito=await pdf.embedFont(StandardFonts.HelveticaBold);
  const W=842,H=595,M=28;
  const p=pdf.addPage([W,H]);
  const diag=ultimoDiagnosticoProj||calcularDiagnosticoExecutivo(hfProjState.anoInicio,hfProjState.anoFim);
  const navy=rgb(.06,.12,.18),teal=rgb(0,.54,.48),crimson=rgb(.72,.26,.31);
  const accent=diag?.ehQueda?crimson:teal;
  const ink=rgb(.08,.18,.24),muted=rgb(.36,.46,.52),branco=rgb(1,1,1);
  const softBg=diag?.ehQueda?rgb(.99,.95,.96):rgb(.94,.98,.97),border=rgb(.84,.89,.91);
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
  txt('OBSERVATORIO IBS  |  RELATORIO EXECUTIVO DE PROJECAO FISCAL',M,H-22,8.5,negrito,rgb(.58,.89,.84));
  txt(municipio.nome+' - '+ufAtiva()+' (IBGE: '+municipio.codigo+')',M,H-44,18,negrito,branco);
  const siconfi=obterStatusSiconfi();
  const metaDir='Gerado em '+new Date().toLocaleDateString('pt-BR')+'  |  '+siconfi.rotulo;
  txt(metaDir,W-M-fonte.widthOfTextAtSize(pdfSafe(metaDir),8.5),H-22,8.5,fonte,rgb(.82,.90,.92));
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
  txt('HORIZONTE FISCAL - IMPOSTOS SOBRE CONSUMO ('+hfProjState.anoInicio+'-'+hfProjState.anoFim+')',M+10,grafY+grafBoxH-16,8.5,negrito,ink);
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
   if(idx%2===0)p.drawRectangle({x:tabX+8,y:ry-7,width:tabW-16,height:25,color:rgb(.96,.98,.98)});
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
  p.drawRectangle({x:M,y:26,width:W-2*M,height:84,color:rgb(.96,.98,.98),borderColor:border,borderWidth:1});
  txt('PREMISSAS APLICADAS E RASTREABILIDADE',M+10,96,8,negrito,navy);
  const c=model.cenario;
  txt('Cenario: '+nomePresetAtivo()+'  |  IPCA longo prazo: '+nf(c.ipca,2)+'%  |  Cresc. Nacional (2029+): '+nf(c.receitaNacional,2)+'%  |  ISS 2027-28: '+nf(c.iss,2)+'%  |  ICMS 2027-28: '+nf(c.icms,2)+'%',M+10,78,8,fonte,ink);
  txt('Base Destino: '+rotuloBaseDestino(c.baseDestino)+'  |  Participacao destino: '+nf(c.participacao,1)+'%  |  Populacao: '+c.modoPop+'  |  Base 2026: '+(c.tipoBase==='fechado'?'Fechamento importado':'Projecao'),M+10,62,8,fonte,ink);
  txt('Observatorio IBS - Simulacao baseada na LC 214/2025, LC 227/2026, SICONFI/STN e IBGE (Revisao 2024). Documento executivo para apoio a decisao.',M+10,41,7.5,fonte,muted);

  const bytes=await pdf.save();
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
 return /^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(texto)?Number(texto.replace(',','.')):NaN;
}
function maximoDoCampo(campo){
 return campo.dataset.param==='participacao'?limiteParticipacao():Infinity;
}

const crescimentosEditados=new Map();
const crescimentoMunicipalPadrao={iss:4,icms:2.5};
function taxasDeCrescimento(cidade){
 return crescimentosEditados.get(cidade.codigo)??crescimentoMunicipalPadrao;
}
function parametrosDaCidade(cidade,cenario){
 if(cenario?.categoria==='base')return {...cenario,iss:0,icms:0};
 return cidade.codigo===municipio.codigo?cenario:{...cenario,...taxasDeCrescimento(cidade)};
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
 const taxas=taxasDeCrescimento(municipio);
 for(const chave of ['iss','icms'])el('param-'+chave).value=numeroIPCA(taxas[chave]);
}
function numeroIPCA(valor){
 return valor.toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:12,useGrouping:false});
}
function redraw(){
 const ehBase=hfProjState.categoria==='base';
 const baseDest=baseDestinoAtiva();
 hfProjState.baseDestino=baseDest;
 const cenario={
  categoria:hfProjState.categoria,
  baseDestino:baseDest,
  modo:el('modoValores').value,
  modoPop:ehBase?'fixa':modoPopulacaoAtivo(),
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
 if(model&&model.cenario.categoria===cenario.categoria&&model.cenario.baseDestino===cenario.baseDestino&&model.cenario.edicaoAnual===edicaoAnual&&model.cenario.tipoBase===cenario.tipoBase&&model.cenario.modo===cenario.modo&&model.cenario.modoPop===cenario.modoPop&&camposCenario.every(c=>model.cenario[c.dataset.param]===cenario[c.dataset.param])){
  el('status').textContent=ehBase?'Cenário Base (2026) aplicado.':'Cenário aplicado.';return true;
 }
 populacaoAnual=populacaoDoMunicipio(municipio,cenario.modoPop);
 const fecho=cenario.tipoBase==='fechado'?fechamento:null;
 const baseRevisada=referenciasCom2026(base,true,fecho);
 model=simulate(baseRevisada,cenario,{guardarFila:true});
 if(!ehBase){
  for(const campo of camposCenario)campo.setAttribute('aria-valuenow',cenario[campo.dataset.param]);
 }
 el('totalAliquotas').textContent=(aliquotas.municipal+aliquotas.estadual).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:12})+'%';
 const primeira=model.years[0];
 el('aliquotas2029').textContent='Em 2029, o cenário aplica '+nf(primeira.aliquotaMunicipal,2)+'% municipal e '+nf(primeira.aliquotaEstadual,2)+'% estadual.';
 atualizarMemoria(cenario);
 atualizarBaseMunicipal(cenario);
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
 const congelado=simulate(baseRevisada,cenario,{pesoFixo:true});
 model.annual.forEach((z,i)=>{
  if(z.y<2027)return;
  const fixo=congelado.annual[i];
  z.deltaDest=z.dest-fixo.dest;z.deltaSeguro=z.pay-fixo.pay;z.deltaReceitaTotal=z.bruto-fixo.bruto;
 });
 el('pesoRows').innerHTML=Array.from(populacaoAnual,([ano,p])=>
  linhaAjustavel('populacao-anual',[
   ano,nf(p.popSC,0),p.taxaSC==null?'—':pct(p.taxaSC),nf(p.popItajai,0),
   p.taxaItajai==null?'—':pct(p.taxaItajai),pct(p.popItajai/p.popSC,4)
  ])
 ).join('');
 const anterior=simulate(referenciasCom2026(base,false,fecho),cenario);
 seguroAnterior=new Map(anterior.annual.filter(z=>z.y>=2027).map(z=>[z.y,z.pay]));
 const somaAtual=model.years.reduce((s,z)=>s+z.pay,0);
 el('sum').textContent='R$ '+nf(somaAtual,2)+' mi';
 el('metodoAcumulado').textContent=el('sum').textContent;
 el('metodoConferencia').innerHTML=model.annual.filter(z=>(z.y>=2027&&z.y<=2034)||z.y===2040||z.y===2077||z.y===2078||z.y===2080||z.y===ultimoAnoSeguro||z.y===ultimoAnoSeguro+1||z.y===anoFinal).map(z=>
  linhaAjustavel('conferencia-anual',[z.y,z.anoBaseRateio,pct(z.pesoAplicado,4),nf(z.hist),nf(z.ibsMunicipal),nf(z.cotaEstadual),nf(z.pay),nf(z.bruto)])
 ).join('');
 const ultimo=model.years.at(-1);
 el('conferenciaCotaFinal').textContent='Em '+ultimo.y+', 25% da base estadual estimada de R$ '+nf(ultimo.baseEstadualRateio)+' milhões destinam R$ '+nf(ultimo.totalCotasSC)+' milhões aos municípios. Com IPM-IBS projetado de '+pct(ultimo.ipmIBS,6)+', a cota-parte de ' + municipio.nome + ' é de R$ '+nf(ultimo.cotaEstadual)+' milhões.';
 atualizarTabelaAnual();
 atualizarGraficoReceita();
 el('nacRows').innerHTML=model.annual.filter(z=>z.y>=2027).map(z=>linhaAjustavel('seguro-nacional',[z.y,pct(z.h),pct(z.f),pct(z.fracaoDestino),nf(z.fund/1000),z.corteDezembro==null?'—':pct(z.corteDezembro,4),z.nm,z.n-z.nm,pct(z.share)])).join('');
 el('coeficienteFundoExibido').textContent=pct(model.histCoef,10);
 const labels=['ISS, incluindo o DF','Cota-parte do ICMS dos municípios','ICMS dos estados após as transferências, incluindo o DF'];
 el('ipca2027').textContent=model.baseRef.totais.map((v,i)=>labels[i]+': R$ '+nf(v)+' milhões').join(' · ')+'. Total de 2026: R$ '+nf(model.baseRef.nacional)+' milhões.';
 el('coberturaNacional').textContent='Cobertura com os dois cortes: ISS '+nacional2026.cobertura[0]+'/5.570, cota-parte '+nacional2026.cobertura[1]+'/5.569 e ICMS líquido '+nacional2026.cobertura[2]+'/27. Agosto acrescentou '+nacional2026.coberturaAgosto[0]+' séries de ISS, '+nacional2026.coberturaAgosto[1]+' de cota-parte e '+nacional2026.coberturaAgosto[2]+' de ICMS líquido. A cobertura dos acumulados precede a validação municipal. Consulte a validação das receitas para identificar as rubricas estimadas por crescimento nominal de 7% ou por anualização do acumulado de 2026.'+(nacional2026.ufsSemICMS.length?' UFs sem comparação válida de ICMS líquido: '+nacional2026.ufsSemICMS.join(', ')+'.':'');
 resumoExercicio();page=0;drawQueue();
 ultimaNarrativaSeguro=calcularNarrativaSeguro();
 window.dispatchEvent(new CustomEvent('hf:seguro-atualizado',{detail:ultimaNarrativaSeguro}));
 if(typeof hfFlow!=='undefined')hfFlow.invalidarEAtualizarVisiveis();
 else if(typeof comparador!=='undefined'&&el('projecao')&&el('projecao').hidden===false)comparador.atualizar();
 return true}
function asci(s){return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
function drawQueue(cidadeNaFila=false){const y=model.years.find(z=>z.y===+el('ano').value),q=asci(el('busca').value.trim()),t=el('tipo').value;
 const encerrado=y.y>ultimoAnoSeguro;
 el('fimSeguro').hidden=!encerrado;
 el('criterioRazao').hidden=encerrado;
 if(el('csvFila'))el('csvFila').disabled=encerrado;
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
function csv(name,headers,rows,meta=[]){const enc=v=>'"'+String(typeof v==='number'?String(Math.round(v*1e9)/1e9).replace('.',','):v).replace(/"/g,'""')+'"';
 const linhasMeta=meta.map(row=>row.map(enc).join(';'));
 const content='\uFEFF'+[...linhasMeta,...[headers,...rows].map(row=>row.map(enc).join(';'))].join('\r\n');const url=URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
if(el('csvPopulacao'))el('csvPopulacao').onclick=()=>{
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
  ['# Parametros (%)','IPCA='+nf(cMeta.ipca,2),'RecNac='+nf(cMeta.receitaNacional,2),'ISS='+nf(cMeta.iss,2),'ICMS='+nf(cMeta.icms,2),'VarAliqMun='+nf(cMeta.variacaoMunicipal,2),'VarAliqEst='+nf(cMeta.variacaoEstadual,2),'Participacao='+nf(cMeta.participacao,2)]
 ];
 csv(municipio.chave + '_revisado_receita_anual_'+model.cenario.modo+'_'+municipio.receitas[0][0]+'_'+anoFinal,['Ano','Situação','IPCA anual aplicado (%)','Multiplicador aplicado ao valor do exercício',...colunas,'IBS total bruto de ' + municipio.nome + ' (R$ mi '+unidadeDaSerie(model.cenario)+')','Percentual de custeio do CGIBS utilizado (%)','IBS de ' + municipio.nome + ' após custeio e antes do Fundeb (R$ mi '+unidadeDaSerie(model.cenario)+')','IBS Brasil às alíquotas de referência (R$ mi '+unidadeDaSerie(model.cenario)+')','Seguro Brasil (R$ mi '+unidadeDaSerie(model.cenario)+')','Corte normalizado em dezembro','Municípios beneficiários','Estados e DF beneficiários','Fração RMR nacional','Seguro anterior 2019–2025 (R$ mi '+unidadeDaSerie(model.cenario)+')','Diferença do seguro após incluir 2026 (R$ mi '+unidadeDaSerie(model.cenario)+')','População de ' + municipio.nome,'População de '+ufAtiva(),'População do Brasil','Peso populacional aplicado na cota estadual (%)','Parcela populacional incluída na cota-parte do IBS estadual (R$ mi '+unidadeDaSerie(model.cenario)+')','Variação do destino ante peso de 2026 (R$ mi '+unidadeDaSerie(model.cenario)+')','Variação do seguro ante peso de 2026 (R$ mi '+unidadeDaSerie(model.cenario)+')','Variação da soma das receitas ante peso de 2026 (R$ mi '+unidadeDaSerie(model.cenario)+')','Crescimento de '+ufAtiva()+' (%)','Crescimento de ' + municipio.nome + ' (%)','População ' + municipio.nome + ' / '+ufAtiva()+' (%)','Fonte da população de ' + municipio.nome,'ISS sem substituição pelo IBS (R$ mi '+unidadeDaSerie(model.cenario)+')','Cota ICMS sem substituição pelo IBS (R$ mi '+unidadeDaSerie(model.cenario)+')','Soma de ISS e cota ICMS sem substituição pelo IBS (R$ mi '+unidadeDaSerie(model.cenario)+')','Ano-base do rateio populacional','População de ' + municipio.nome + ' no ano-base do rateio','População de '+ufAtiva()+' no ano-base do rateio','Base distribuível estimada do IBS de '+ufAtiva()+' (R$ mi '+unidadeDaSerie(model.cenario)+')','25% destinados aos municípios de '+ufAtiva()+' (R$ mi '+unidadeDaSerie(model.cenario)+')','IPM-IBS projetado de ' + municipio.nome + ' (%)','Referência municipal aplicada no exercício (%)','Referência estadual aplicada no exercício (%)','Participação de ' + municipio.nome + ' na receita (% do índice recalibrado)','Participação de ' + municipio.nome + ' no IBS nacional de destino (%)','IBS estadual após retenções e diferença de alíquota, antes dos ajustes do art. 118 · '+ufAtiva()+' (R$ mi '+unidadeDaSerie(model.cenario)+')','Participação estadual bruta de '+ufAtiva()+' no IBS nacional de destino (%)','IBS nacional de destino antes do custeio (R$ mi '+unidadeDaSerie(model.cenario)+')','Premissa de IPCA de 2030 em diante (%)','Variação real da arrecadação de ISS no Município entre 2027 e 2028 (%)','Variação real da arrecadação de ICMS no Município entre 2027 e 2028 (%)','Crescimento real aplicado à receita nacional (%)','Variação relativa da alíquota municipal (%)','Variação relativa da alíquota estadual (%)','Corte de dezembro · média mensal sobre a referência ajustada (%)','Repartição histórica (% do IBS nacional)','Seguro (% do IBS nacional)','Destino (% do IBS nacional)', 'Receita líquida após Fundeb e CGIBS (R$ mi)','Alíquota própria ' + municipio.nome + ' (%)','Alíquota própria '+ufAtiva()+' (%)','Piso da referência (%)','Maior diferença mensal da reserva (R$ mi)','Multas e juros '+ufAtiva()+' (R$ mi)','Compensações e devoluções '+ufAtiva()+' (R$ mi)','Insuficiência estadual do período (R$ mi)','Saldo estadual a compensar (R$ mi)','Hipótese 2026','Coeficiente do Fundo (%)','Parcela histórica vinculada ao ICMS (%)','Fonte do ajuste anual','IBS nacional municipal à referência (R$ mi '+unidadeDaSerie(model.cenario)+')','IBS nacional estadual à referência (R$ mi '+unidadeDaSerie(model.cenario)+')','ISS e ICMS remanescentes (% da alíquota anterior)'],linhas,metaAuditoria);
};
if(el('csvFila'))el('csvFila').onclick=()=>{const y=model.years.find(z=>z.y===+el('ano').value);csv('Fila_nacional_IBS_revisado_'+model.cenario.modo+'_'+y.y,['Posicao','UF','Esfera','Ente','RMR mi de referência','RMR ajustada mi de referência','Participação destino anual','Participação de destino na janela de dezembro','Razão normalizada em dezembro','Seguro anual (R$ mi '+unidadeDaSerie(model.cenario)+')','Razão de dezembro · média mensal sobre a referência ajustada (%)','Seguro em dezembro (R$ mi '+unidadeDaSerie(model.cenario)+')'],filtered.map(z=>[z.rank,z.uf,z.t,z.name,z.r,z.ra,z.d,z.dFila,z.q,z.pay,100*z.razaoDezembro,z.seguroDezembro]))};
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
   return 'ISS de Campos Novos (R$ milhões nominais): R$ '+nf(a.acumulado)+' milhões até agosto, menos R$ '+nf(a.extraordinario)+
    ' milhões de receita extraordinária (E). O saldo (S) de R$ '+nf(a.saldo)+' milhões equivale à média mensal (M) de R$ '+
    nf(a.mediaMensal)+' milhões. O ISS recorrente (T1) é de R$ '+nf(a.recorrente)+
    ' milhões e serve de base a partir de 2027. Ao reincorporar a receita extraordinária, o fechamento estimado (T2) é de R$ '+
    nf(a.total)+' milhões e integra a média de referência de 2019 a 2026.';
  }
  const proj='projeção 2026 de R$ '+nf(i===0?iss:icms)+' milhões';
  const conferencia=auditoria.find(r=>r[0]===2026&&r[1]===i);
  if(conferencia?.[6]===9)return t.rotulo+': '+auditoriaReceitas.motivos[conferencia[7]].toLowerCase()+', '+proj+'.';
  return t.rotulo+': '+(t.observado?'R$ '+nf(t.anterior)+' milhões de janeiro a '+(t.mes===8?'agosto':t.mes===10?'outubro':'setembro')+' de 2025 e R$ '+nf(t.atual)+' milhões no mesmo período de 2026, variação de '+pct(t.fator-1,2):'hipótese de '+pct(t.fator-1,2))+', '+proj+'.';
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
   el('fonteParcialMunicipal').textContent='Execução parcial de 2026. Tesouro Nacional · MSC consolidada. Para o ISS, usa-se a média mensal de janeiro a agosto após deduzir a receita extraordinária. A cota-parte do ICMS usa a comparação entre os mesmos meses de 2025 e 2026.';
  }else el('fonteParcialMunicipal').textContent=municipio.parcial?'Execução parcial de 2026. Comparação entre os mesmos meses de 2025 e 2026 por rubrica, conforme o corte indicado.'+(municipio.fonteParcial?' '+municipio.fonteParcial:''):'Projeção de 2026. A tabela de validação das receitas municipais identifica a base usada para cada rubrica.';
 }
 if(typeof perfilMunicipioModule!=='undefined')perfilMunicipioModule.atualizar();
}
seletorMunicipio.onchange=()=>{
 buscaMunicipio.value='';el('statusBuscaMunicipio').textContent='';
 const anterior=ufAtiva();
 if(model?.cenario?.categoria!=='base'){
  crescimentosEditados.set(municipio.codigo,{iss:model.cenario.iss,icms:model.cenario.icms});
 }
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

const HF_SCROLL_PANES=['projecao','issIcms','transicaoReceita','ibsMunicipal','cotaIbsEstadual','fila','demografia','evolucaoReceita','evolucaoDespesa','equilibrioFiscal','diagnostico'];
const HF_STANDALONE_PANES=['cashback','regimesDiferenciados','fundoDesenvolvimentoRegional','origemDestino','metodo','novidades'];
const HF_SCROLL_SET=new Set(HF_SCROLL_PANES);

const hfFlow=(()=>{
 let modoAtual='scroll';
 let paneAtivo='projecao';
 let versaoDados=1;
 let scrollLockUntil=0;
 let rafSpy=0;
 let iniciado=false;
 const versaoRenderizada=new Map();
 const secoesNaTela=new Set(['projecao']);

 function painelVisivel(){
  const dv=el('hfDashboardView');
  if(dv&&dv.hidden)return false;
  if(document.body.classList.contains('hf-scenario-locked'))return false;
  return true;
 }
 function marcarBotaoAtivo(id){
  if(!id)return;
  paneAtivo=id;
  document.querySelectorAll('[data-pane]').forEach(x=>{
   x.setAttribute('aria-selected',String(x.dataset.pane===id));
  });
 }
 function aplicarVisibilidade(ehScroll,alvoId){
  for(const id of HF_SCROLL_PANES){
   const sec=el(id);
   if(sec)sec.hidden=!ehScroll;
  }
  for(const id of HF_STANDALONE_PANES){
   const sec=el(id);
   if(sec)sec.hidden=ehScroll||(id!==alvoId);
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
  if(!id||!model)return;
  const sec=el(id);
  if(!sec||sec.hidden)return;
  if(!forcar&&versaoRenderizada.get(id)===versaoDados)return;
  versaoRenderizada.set(id,versaoDados);
  try{
   if(id==='projecao'){
    atualizarGraficoReceita();
    if(typeof comparador!=='undefined')comparador.atualizar();
   }else if(id==='issIcms'||id==='transicaoReceita'||id==='ibsMunicipal'||id==='cotaIbsEstadual'){
    if(typeof novasAbasModule!=='undefined')novasAbasModule.atualizar(id);
   }else if(id==='fila'){
    drawQueue();
   }else if(id==='demografia'){
    if(typeof demografiaModule!=='undefined')demografiaModule.atualizar();
    if(typeof explorador2100!=='undefined')explorador2100.atualizar();
   }else if(id==='diagnostico'){
    if(typeof diagnostico!=='undefined')diagnostico.atualizar();
   }else if(id==='evolucaoReceita'||id==='evolucaoDespesa'){
    if(typeof evolucaoModule!=='undefined')evolucaoModule.atualizar(id);
   }else if(id==='equilibrioFiscal'){
    if(typeof equilibrioFiscal!=='undefined')equilibrioFiscal.atualizar();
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
  if(modoAtual!=='scroll')return;
  renderizarSecaoSeNecessario('projecao');
  for(const id of HF_SCROLL_PANES){
   if(id==='projecao')continue;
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
  let escolhido=HF_SCROLL_PANES[0];
  const noFundo=(window.innerHeight+window.scrollY)>=(document.documentElement.scrollHeight-24);
  if(noFundo){
   escolhido=HF_SCROLL_PANES[HF_SCROLL_PANES.length-1];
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
  const ehScroll=HF_SCROLL_SET.has(id);
  const mudouModo=(ehScroll&&modoAtual!=='scroll')||(!ehScroll&&modoAtual!=='standalone');
  aplicarVisibilidade(ehScroll,id);
  marcarBotaoAtivo(id);
  if(!ehScroll){
   if(typeof equilibrioFiscal!=='undefined')equilibrioFiscal.suspender();
   if(id==='novidades'&&typeof window.carregarLegislacaoCGIBS==='function')window.carregarLegislacaoCGIBS(false);
   if(!opts.semRolar)window.scrollTo({top:0,behavior:'auto'});
   return;
  }
  renderizarSecaoSeNecessario(id);
  if(id!=='projecao')renderizarSecaoSeNecessario('projecao');
  if(!opts.semRolar){
   scrollLockUntil=Date.now()+(opts.instant?120:950);
   const behavior=(opts.instant||mudouModo)?'auto':'smooth';
   if(id==='projecao'){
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
  aplicarVisibilidade(true,'projecao');
  marcarBotaoAtivo('projecao');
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
 b.onclick=()=>{hfFlow.navegarPara(b.dataset.pane);};
});

el('ano').innerHTML=Array.from({length:anoFinal-inicioReparticao+1},(_,i)=>'<option>'+String(inicioReparticao+i)+'</option>').join('');el('ano').value='2032';
el('anoIndicadores').innerHTML=el('ano').innerHTML;
el('anoIndicadores').onchange=()=>{el('ano').value=el('anoIndicadores').value;page=0;drawQueue();ultimaNarrativaSeguro=calcularNarrativaSeguro();window.dispatchEvent(new CustomEvent('hf:seguro-atualizado',{detail:ultimaNarrativaSeguro}));};
el('verPosicaoFila').onclick=()=>{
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
function ajustarPasso(campo,sentido){
 if(campo.disabled)return;
 const atual=numeroDoCampo(campo);
 const partida=Number.isFinite(atual)?atual:model.cenario[campo.dataset.param];
 const proximo=Math.round((partida+sentido/10)*1e10)/1e10;
 const max=maximoDoCampo(campo);
 campo.value=String(Math.min(max,Math.max(Number(campo.dataset.min),proximo))).replace('.',',');
 redraw();
}
for(const campo of camposCenario){
 campo.onkeydown=evento=>{
  if(evento.key==='Enter'){evento.preventDefault();redraw()}
  if(evento.key==='ArrowUp'||evento.key==='ArrowDown'){
   evento.preventDefault();ajustarPasso(campo,evento.key==='ArrowUp'?1:-1);
  }
 };
 campo.oninput=()=>{el('status').textContent='Pressione Enter para aplicar.'};
}
document.querySelectorAll('button[data-passo]').forEach(botao=>{
 botao.onclick=()=>ajustarPasso(el('param-'+botao.dataset.campo),Number(botao.dataset.passo));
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
 crescimentosEditados.delete(municipio.codigo);
 for(const campo of camposCenario)campo.value=campo.defaultValue;
 configurarCrescimentosMunicipais();
 fechamento=null;el('msgFecho').textContent='';dadosAnuais.clear();subindicesAnuais.clear();materialIndices.clear();edicaoAnual++;
 hfProjState.modoValor='real';
 hfProjState.metrica=hfProjState.escala==='percapita'?'percapita':'real';
 el('modoValores').value='real';
 el('modoPopulacao').value='ponderada-20';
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
 const aliquotas=aliquotasPlenas(model.cenario),implantacao=transicao(y).implantacao;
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
el('modeloSC').onclick=()=>csv('Modelo_IPM_SC_'+el('exRegra').value,['municipio','ipm'],Object.keys(rateioUF()).sort().map(nome=>[nome,'']));
el('modeloComponentes').onclick=()=>csv('Modelo_Anexo_II_SC',['municipio','oe','rti','rei','ambiental'],Object.keys(rateioUF()).sort().map(nome=>[nome,'','','','']));
const camposFecho=['ibge','principal_2026','cota_icms_ou_iss_df_2026','rmr_oficial','rmr_cota_ou_iss_df_oficial','coeficiente_oficial_pct'];
el('modeloFecho').onclick=()=>csv('Modelo_fechamento_2026_em_reais',camposFecho,base.map(e=>[e[8],'','','','','']));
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
  fechamento={mapa,fonte,n};edicaoAnual++;redraw();el('msgFecho').textContent='Série nacional aplicada. Fonte: '+fonte;
 }catch(e){el('msgFecho').textContent=e.message}
};
if(el('csvMensal'))el('csvMensal').onclick=()=>csv('Seguro_IBS_conferencia_mensal', ['Ano','Mês',...['Reserva nacional','Pago no Brasil','Pago a '+municipio.nome,'Diferença'].map(nome=>nome+' (R$ mi '+unidadeDaSerie(model.cenario)+')')],model.meses.map(v=>[...v,v[3]-v[2]]));

if(el('csvBaseNacional'))el('csvBaseNacional').onclick=()=>{
 const rubricas=['ISS','Cota-parte do ICMS','ICMS líquido das transferências municipais'];
 const cabecalho=['IBGE','UF','Esfera','Ente',...rubricas.flatMap(k=>[k+' acumulado 2025 (R$)',k+' acumulado 2026 (R$)',k+' de 2026 (R$ mi)',k+' — origem da projeção']),'Receita média de referência em 2026 (R$ mi)','Coeficiente do fundo (%)','Referência ajustada do seguro (R$ mi)'];
 const registros=model.baseRef.entes.map(e=>{
  const [previsto,ant,atual]=nacional2026.porEnte[e.code];
  const fecho=fechamento?.mapa.get(e.code);
  const valores=fecho?(e.t==='M'?[fecho.ano-fecho.sec,fecho.sec,0]:e.t==='DF'?[fecho.sec,0,fecho.ano-fecho.sec]:[0,0,fecho.ano]):previsto;
  return [e.code,e.uf,e.t,e.name,...rubricas.flatMap((_,i)=>{
   const aplica=i===0?e.t!=='E':i===1?e.t==='M':e.t!=='M';
   const origem=fecho?'Importado':e.code===codigoCamposNovos&&i===0?'Campos Novos: ISS recorrente anualizado até agosto mais R$ 68,7 milhões extraordinários':
    e.code===4201653&&i===0?'RREO: janeiro a setembro de 2025 e 2026':
    ant[i]>0&&atual[i]!=null?'Acumulado até '+(nacional2026.mesesComparacao[e.code]?.[i]===8?'agosto':'setembro'):'Hipótese nominal de 7%';
   return aplica?[ant[i]??'',atual[i]??'',valores[i],origem]:['','','',''];
  }),e.r,e.oficial??100*e.r/model.baseRef.total,e.ra];
 });
 csv('Base_nacional_IBS_2026',cabecalho,registros);
};
if(el('csvValidacaoReceitas'))el('csvValidacaoReceitas').onclick=()=>{window.location.href=(window.IBS_API_BASE||'')+'/api/v1/exportar/auditoria-csv';return; /* original below */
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
if(el('csvReferencia'))el('csvReferencia').onclick=()=>csv('Referencias_IBS_'+model.cenario.tipoBase,['IBGE','UF','Esfera','Ente','RMR em R$ mi','RMR ajustada do seguro em R$ mi','Coeficiente histórico (%)','População média 2019–2026','Coeficiente CGIBS informado (%)','Diferença (p.p.)'],model.baseRef.entes.map(e=>[e.code,e.uf,e.t,e.name,e.r,e.ra,100*e.r/model.total,e.pop,e.oficial??'',e.oficial===null?'':100*e.r/model.total-e.oficial]));

function criarComparador(){
 const painel=el('projecao'),svg=el('graficoComparar'),busca=el('buscaComparar');
 if(!painel||!svg||!busca)return {atualizar(){}};
 const tipEl=el('cmpTooltip'),sugEl=el('cmpSugestoes'),sugLblEl=el('cmpSugLbl');
 const sliderHoriz=el('limiteComparar'),horizValEl=el('cmpHorizonVal'),horizTicksEl=el('cmpHorizonTicks');
 const btnTodaUf=el('btnCmpTodaUf'),tblWrapEl=el('cmpTblWrap');
 const cores=['#007F73','#C98A1A','#2B6CB0','#8B469B','#5A6B78'];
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
    cor:selecionados.get(item.codigo)||'#CBD5E1',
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
   const barCor=l.noGrafico?l.cor:'#94A3B8';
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
  let pts='<line x1="'+px.toFixed(1)+'" x2="'+px.toFixed(1)+'" y1="'+topo+'" y2="'+fundo+'" stroke="#102C3A" stroke-opacity="0.32" stroke-width="1.5"/>';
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
   let pts='<line x1="'+px.toFixed(1)+'" x2="'+px.toFixed(1)+'" y1="'+topo+'" y2="'+fundo+'" stroke="#64748B" stroke-width="1.15" stroke-dasharray="3 3"/>';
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
  const dir=largura-16,topo=36,fundo=320;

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
   svg.innerHTML='<text text-anchor="middle" x="50%" y="50%" fill="#526775">'+(series.length?'Mude o horizonte ou a métrica para visualizar a série.':'Adicione um município para comparar.')+'</text>';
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
  const esq=Math.max(30,Math.min(54,Math.ceil(maxCharsY*7.0)+10));
  const x=a=>esq+(a-inicio)*(dir-esq)/(ultimo-inicio);
  const y=v=>fundo-(v-baseY)*(fundo-topo)/(tetoY-baseY);

  vista={series,x,y,esq,dir,topo,fundo,largura,ultimo};
  const partes=[];

  // Faixa sombreada do período histórico Realizado (2019–2025)
  const xDiv=Math.min(dir,Math.max(esq,x(2025.5)));
  if(xDiv>esq+4){
   partes.push(
    '<rect x="'+esq+'" y="'+topo+'" width="'+(xDiv-esq).toFixed(1)+'" height="'+(fundo-topo)+'" fill="#F5F8FA" rx="3"/>',
    '<line x1="'+xDiv.toFixed(1)+'" x2="'+xDiv.toFixed(1)+'" y1="'+topo+'" y2="'+fundo+'" stroke="#CBD8E0" stroke-width="1.1" stroke-dasharray="3 3"/>'
   );
   if(xDiv-esq>=58){
    partes.push('<text x="'+(esq+8)+'" y="'+(topo+13)+'" font-size="9.5" font-weight="700" letter-spacing="0.03em" fill="#64748B">REALIZADO</text>');
   }
   if(dir-xDiv>=72){
    partes.push('<text x="'+(xDiv+8).toFixed(1)+'" y="'+(topo+13)+'" font-size="9.5" font-weight="700" letter-spacing="0.03em" fill="#007F73">PROJEÇÃO</text>');
   }
  }

  // Grade horizontal
  for(let i=Math.round(baseY/passo);i<=Math.round(tetoY/passo);i++){
   const v=i*passo,py=y(v);
   const ehBase=i===Math.round(baseY/passo);
   partes.push(
    '<line x1="'+esq+'" x2="'+dir+'" y1="'+py.toFixed(1)+'" y2="'+py.toFixed(1)+'" stroke="'+(ehBase?'#C8D7DF':'#EAF1F4')+'" stroke-width="'+(ehBase?'1.2':'1')+'"'+(ehBase?'':' stroke-dasharray="3 3"')+'/>',
    '<text x="'+(esq-6)+'" y="'+(py+3.5).toFixed(1)+'" text-anchor="end" font-size="12" fill="#64748B">'+fmtEixoY(v)+'</text>'
   );
  }

  // Linha de referência (0% no modo Variação Anual ou 100 no Base 100)
  const refVal=metrica==='varAnual'?0:(metrica==='base100'?100:null);
  if(refVal!=null&&refVal>=baseY&&refVal<=tetoY){
   const yr=y(refVal);
   partes.push('<line x1="'+esq+'" x2="'+dir+'" y1="'+yr.toFixed(1)+'" y2="'+yr.toFixed(1)+'" stroke="#94A3B8" stroke-width="1.25" stroke-dasharray="4 3"/>');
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
    '<line x1="'+m.mx.toFixed(1)+'" x2="'+m.mx.toFixed(1)+'" y1="'+topo+'" y2="'+fundo+'" stroke="#C5D5DC" stroke-width="1.2" stroke-dasharray="4 3"/>',
    '<text x="'+(m.mx+m.dx).toFixed(1)+'" y="14" text-anchor="'+m.anchor+'" font-size="10" font-weight="700" fill="#102C3A">'+m.y+'</text>',
    '<text x="'+(m.mx+m.dx).toFixed(1)+'" y="26" text-anchor="'+m.anchor+'" font-size="9.5" fill="#526775">('+m.t+')</text>'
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
   partes.push('<text x="'+x(a).toFixed(1)+'" y="'+(fundo+22)+'" text-anchor="middle" font-size="12" fill="'+(a===inicio||a===ultimo?'#102C3A':'#64748B')+'" font-weight="'+(a===inicio||a===ultimo?'700':'500')+'">'+a+'</text>');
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

 if(typeof ResizeObserver==='function')new ResizeObserver(()=>{if(!painel.hidden&&svg.clientWidth>0&&svg.clientWidth!==vista?.largura)desenhar(false);}).observe(svg);
 else window.addEventListener('resize',()=>desenhar(false));
 return {atualizar};
}

// === V7: Explorador Interativo (População 1970–2070 · Participação na UF e no Brasil 2019–2070) ===
const explorador2100=(()=>{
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
 let chartState=null,ultimaLarguraSvg=0,rafHover=0,eventoPendente=null;
 const cachePiramidePop=new Map();

 const tabs=Array.from(document.querySelectorAll('#hfExplorador2100 [data-exp-tab]'));
 const range=el('hfExpAnoRange'),anoLabel=el('hfExpAnoLabel'),kpis=el('hfExpKpis');
 const svg=el('hfExpSvg'),legend=el('hfExpLegend'),marcosBody=el('hfExpMarcosBody');
 const jumpsWrap=document.querySelector('#hfExplorador2100 .hf-exp-jumps');
 const expTitulo=el('hfExpTitulo'),expSub=el('hfExpSub');
 const expHint=document.querySelector('#hfExplorador2100 .hf-exp-hint');
 const pillModo=el('hfPillModo'),pillPop=el('hfPillPop');

 el('hfBtnAbrirCenario')?.addEventListener('click',()=>{
  if(el('hfPremissasModal'))window.abrirModal?.('hfPremissasModal');
  else{const d=el('ajustarCenario');if(d){d.open=true;d.scrollIntoView({behavior:'smooth',block:'start'});}}
 });
 el('hfBtnAbrirSerie')?.addEventListener('click',()=>{
  const tit=el('tituloModalSerieAnual');
  if(tit)tit.textContent='Valores Anuais · '+municipio.nome+' - '+ufAtiva();
  window.abrirModal?.('modalSerieAnual');
 });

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
  const [mapMun,mapUf,mapBr]=await Promise.all([
   buscarPopPiramide(cod,uf,'M'),
   buscarPopPiramide(codUf,uf,'E'),
   buscarPopPiramide(0,'BR','BR')
  ]);
  if(seq!==reqPopSeq)return seriePopCache;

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
  const c=model.cenario,uf=ufAtiva(),cod=municipio.codigo;
  const {entes}=model.baseRef;
  const muns=[];
  let totMunsUF=0,totMunsBR=0;
  for(let i=0;i<entes.length;i++){
   if(entes[i].t!=='M')continue;
   const p=perfilPorCodigo.get(entes[i].code);
   const ehUF=entes[i].uf===uf;
   totMunsBR++;
   if(ehUF)totMunsUF++;
   muns.push({i,p,ehUF,ehCid:entes[i].code===cod});
  }
  const anos=[];
  for(let y=ANO_MIN_PART;y<=ANO_MAX_EXP;y++){
   let recMun=null,recUF=0,recBR=0,nUF=0,nBR=0;
   if(y<=2025){
    const fator=fatorMonetario(y,c);
    for(const m of muns){
     const row=m.p.receitas.find(r=>r[0]===y);
     if(row&&row[1]!=null&&row[2]!=null){
      const v=milhoes(row[1]+row[2])*fator;
      recBR+=v;nBR++;
      if(m.ehUF){recUF+=v;nUF++;}
      if(m.ehCid)recMun=v;
     }
    }
   }else if(y===2026){
    for(const m of muns){
     const b=projecaoDe2026(c.tipoBase,m.p);
     const v=(b.iss||0)+(b.icms||0);
     recBR+=v;nBR++;
     if(m.ehUF){recUF+=v;nUF++;}
     if(m.ehCid)recMun=v;
    }
   }else{
    const ibsArr=model.ibsPorAno.get(y);
    const legado=transicao(y).legado;
    const fator=fatorMonetario(y,c);
    for(const m of muns){
     let v=ibsArr[m.i];
     if(legado>0){
      const {iss,icms}=projetaTributos(y,legado,parametrosDaCidade(m.p,c),m.p);
      v+=(iss+icms)*fator;
     }
     recBR+=v;nBR++;
     if(m.ehUF){recUF+=v;nUF++;}
     if(m.ehCid)recMun=v;
    }
   }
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
  let out='<line x1="'+xSel.toFixed(1)+'" x2="'+xSel.toFixed(1)+'" y1="'+padT+'" y2="'+(padT+plotH)+'" stroke="#102C3A" stroke-width="1.5" stroke-dasharray="3 2"/>';
  if(Number.isFinite(fn1(dSel))){
   out+='<circle cx="'+xSel.toFixed(1)+'" cy="'+y1(fn1(dSel)).toFixed(1)+'" r="5.5" fill="'+cor1+'" stroke="#fff" stroke-width="2.2"/>';
  }
  if(y2&&Number.isFinite(fn2(dSel))){
   out+='<circle cx="'+xSel.toFixed(1)+'" cy="'+y2(fn2(dSel)).toFixed(1)+'" r="4.8" fill="'+cor2+'" stroke="#fff" stroke-width="2"/>';
  }
  const pillW=40,pillH=18;
  const pillX=Math.max(padL,Math.min(W-padR-pillW,xSel-pillW/2));
  const pillY=2;
  out+='<rect x="'+pillX.toFixed(1)+'" y="'+pillY+'" width="'+pillW+'" height="'+pillH+'" rx="5" fill="#007F73"/>';
  out+='<text x="'+(pillX+pillW/2).toFixed(1)+'" y="'+(pillY+12.5)+'" text-anchor="middle" fill="#FFFFFF" font-size="10.5" font-weight="700">'+dSel.y+'</text>';
  g.innerHTML=out;
 }

 function desenharSVG(serie,fn1,fn2,cor1,cor2,fmt1,fmt2,anoSelecionado,eixoXAnos,marcosVert,opts={}){
  const eixoUnico=Boolean(opts?.eixoUnico);
  const W=Math.max(360,Math.round(svg.clientWidth||720));
  const H=268;
  ultimaLarguraSvg=W;
  const v1=serie.map(fn1).filter(Number.isFinite);
  const v2=fn2?serie.map(fn2).filter(Number.isFinite):[];
  if(!v1.length&&!v2.length){
   chartState=null;
   svg.setAttribute('viewBox','0 0 '+W+' '+H);
   svg.innerHTML='<text x="50%" y="50%" text-anchor="middle" fill="#526775">Dados insuficientes para exibir o gráfico neste recorte.</text>';
   return;
  }

  const baseEsq=(eixoUnico&&v2.length)?v1.concat(v2):(v1.length?v1:v2);
  let min1=Math.min(...baseEsq),max1=Math.max(...baseEsq);
  if(max1<=min1){min1*=0.9;max1=max1*1.1||1;}
  const margem1=(max1-min1)*0.12;min1=Math.max(0,min1-margem1);max1+=margem1;

  const fmt1Eixo=v=>{
   if(!fn2&&max1>=1e6)return nf(v/1e6,v>=1e7?1:2)+' mi';
   if(eixoUnico&&max1<0.1)return nf(v,max1<0.01?4:3)+'%';
   return fmt1(v);
  };
  const temEixoDir=Boolean(fn2&&!eixoUnico&&v2.length);
  const padL=temEixoDir?56:(eixoUnico?(max1<0.01?66:60):(max1>=1e6?62:66));
  const padR=temEixoDir?62:20;
  const padT=12,padB=26;
  const plotW=Math.max(120,W-padL-padR),plotH=H-padT-padB;
  const yMin=serie[0].y,yMax=serie.at(-1).y;
  const xPos=y=>yMax>yMin?padL+(y-yMin)/(yMax-yMin)*plotW:padL+plotW/2;
  const y1=v=>padT+plotH-(v-min1)/(max1-min1)*plotH;

  let y2=null,min2=0,max2=1;
  if(fn2&&v2.length){
   if(eixoUnico){
    y2=y1;
   }else{
    min2=Math.min(...v2);max2=Math.max(...v2);
    if(max2<=min2){min2*=0.9;max2=max2*1.1||1;}
    const margem2=(max2-min2)*0.12;min2=Math.max(0,min2-margem2);max2+=margem2;
    y2=v=>padT+plotH-(v-min2)/(max2-min2)*plotH;
   }
  }

  let out='<rect x="0" y="0" width="'+W+'" height="'+H+'" fill="transparent"/>';
  for(let k=0;k<=4;k++){
   const frac=k/4,yy=padT+plotH*(1-frac);
   const val1=min1+frac*(max1-min1);
   out+='<line x1="'+padL+'" x2="'+(W-padR)+'" y1="'+yy.toFixed(1)+'" y2="'+yy.toFixed(1)+'" stroke="#E2EBEF" stroke-width="1"/>';
   out+='<text x="'+(padL-8)+'" y="'+(yy+4).toFixed(1)+'" text-anchor="end">'+fmt1Eixo(val1)+'</text>';
   if(temEixoDir){
    const val2=min2+frac*(max2-min2);
    out+='<text x="'+(W-padR+8)+'" y="'+(yy+4).toFixed(1)+'" text-anchor="start" fill="'+cor2+'">'+fmt2(val2)+'</text>';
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
   out+='<text x="'+xx.toFixed(1)+'" y="'+(H-8)+'" text-anchor="middle">'+ano+'</text>';
  });

  (marcosVert||[]).forEach(m=>{
   if(m.y<yMin||m.y>yMax)return;
   const xm=xPos(m.y);
   out+='<line x1="'+xm.toFixed(1)+'" x2="'+xm.toFixed(1)+'" y1="'+padT+'" y2="'+(padT+plotH)+'" stroke="#C5D5D8" stroke-dasharray="3 3"/>';
   if(m.lbl){
    const anchor=(W-padR-xm<62)?'end':'start';
    const dx=anchor==='end'?-4:4;
    out+='<text x="'+(xm+dx).toFixed(1)+'" y="'+(padT+11)+'" text-anchor="'+anchor+'" font-size="9.5" fill="#64748B">'+escapeHTML(m.lbl)+'</text>';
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
     out+='<circle cx="'+xPos(d.y).toFixed(1)+'" cy="'+y1(fn1(d)).toFixed(1)+'" r="3.2" fill="#fff" stroke="'+cor1+'" stroke-width="1.8"/>';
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
      out+='<circle cx="'+xPos(d.y).toFixed(1)+'" cy="'+y2(fn2(d)).toFixed(1)+'" r="2.8" fill="#fff" stroke="'+cor2+'" stroke-width="1.6"/>';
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

 function atualizarSinteseEvolucao(seriePop,serieRec){
  const sintEl=el('hfExpSintese');
  if(!sintEl||!seriePop||!seriePop.length)return;
  const uf=ufAtiva(),nome=municipio.nome;
  const popValidos=seriePop.filter(d=>d.popMun>0);
  const pIni=popValidos[0];
  const p26=seriePop.find(d=>d.y===2026&&d.popMun>0)??popValidos.at(-1);
  const p70=seriePop.find(d=>d.y===2070&&d.popMun>0)??popValidos.at(-1);
  const r26=serieRec?.find(d=>d.y===2026);
  const r70=serieRec?.find(d=>d.y===2070)??serieRec?.at(-1);

  if(!p26||!p70){sintEl.textContent='';return;}

  const varPop26_70=p26.popMun>0?100*(p70.popMun/p26.popMun-1):null;
  const dSharePopUf=(p70.sharePopUF!=null&&p26.sharePopUF!=null)?(p70.sharePopUF-p26.sharePopUF):null;
  const relPopUf=(p70.sharePopUF!=null&&p26.sharePopUF>0)?(p70.sharePopUF/p26.sharePopUF-1):0;
  const dShareRecUf=(r70?.shareRecUF!=null&&r26?.shareRecUF!=null)?(r70.shareRecUF-r26.shareRecUF):null;
  const relRecUf=(r70?.shareRecUF!=null&&r26?.shareRecUF>0)?(r70.shareRecUF/r26.shareRecUF-1):0;

  const histTrecho=(pIni&&pIni.y<2026&&pIni.popMun>0)
   ?('Após evoluir de '+nf(Math.round(pIni.popMun),0)+' habitantes em '+pIni.y+' para '+nf(Math.round(p26.popMun),0)+' em 2026, ')
   :'';

  // 1. Síntese da importância populacional (ganho, estabilidade ou perda)
  let frasePop;
  const varTxt=varPop26_70!=null?((varPop26_70>=0?'+':'−')+nf(Math.abs(varPop26_70),1)+'%'):'';
  const brPopTxt=(p26.sharePopBR!=null&&p70.sharePopBR!=null)?(' e de '+nf(p26.sharePopBR,4)+'% para '+nf(p70.sharePopBR,4)+'% no Brasil'):'';
  if(relPopUf>0.03||(dSharePopUf!=null&&dSharePopUf>0.01)){
   frasePop=histTrecho+nome+' tende a ganhar importância populacional nas próximas décadas: com projeção de '+nf(Math.round(p70.popMun),0)+' habitantes em 2070 ('+varTxt+' frente a 2026), amplia sua participação de '+nf(p26.sharePopUF,3)+'% para '+nf(p70.sharePopUF,3)+'% em '+uf+brPopTxt+'.';
  }else if(relPopUf<-0.03||(dSharePopUf!=null&&dSharePopUf<-0.01)){
   frasePop=histTrecho+nome+' tende a perder importância populacional no longo prazo: com projeção de '+nf(Math.round(p70.popMun),0)+' habitantes em 2070 ('+varTxt+' frente a 2026), sua participação recua de '+nf(p26.sharePopUF,3)+'% para '+nf(p70.sharePopUF,3)+'% em '+uf+brPopTxt+'.';
  }else{
   frasePop=histTrecho+nome+' tende a manter importância populacional estável até 2070, alcançando '+nf(Math.round(p70.popMun),0)+' habitantes ('+varTxt+' frente a 2026) e preservando peso em torno de '+nf(p70.sharePopUF,3)+'% em '+uf+brPopTxt+'.';
  }

  // 2. Síntese da expectativa de arrecadação (melhora, estabilidade ou piora)
  let fraseRec='';
  if(r26?.shareRecUF!=null&&r70?.shareRecUF!=null){
   const brRecTxt=(r26.shareRecBR!=null&&r70.shareRecBR!=null)?(' e de '+nf(r26.shareRecBR,4)+'% para '+nf(r70.shareRecBR,4)+'% no Brasil'):'';
   if(relRecUf>0.025||(dShareRecUf!=null&&dShareRecUf>0.015)){
    fraseRec=' Esse comportamento deve melhorar a expectativa de arrecadação relativa do município, com a fatia na receita municipal avançando de '+nf(r26.shareRecUF,3)+'% para '+nf(r70.shareRecUF,3)+'% em '+uf+brRecTxt+', impulsionada pelo peso de 80% da população na cota estadual e pelo consumo local no destino.';
   }else if(relRecUf<-0.025||(dShareRecUf!=null&&dShareRecUf<-0.015)){
    fraseRec=' No campo fiscal, esse quadro tende a piorar a expectativa de arrecadação relativa, com a fatia na receita municipal recuando de '+nf(r26.shareRecUF,3)+'% para '+nf(r70.shareRecUF,3)+'% em '+uf+brRecTxt+', exigindo fortalecimento de receitas próprias e controle de despesas no longo prazo.';
   }else{
    fraseRec=' No campo fiscal, a expectativa de arrecadação relativa permanece equilibrada, com a participação na receita municipal próxima a '+nf(r70.shareRecUF,3)+'% em '+uf+brRecTxt+' em 2070.';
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
     demoTexto='Com '+nf(base26.popMun,0)+' habitantes estimados em 2026, '+nome+' responde por '+nf(base26.sharePopUF,3)+'% da população de '+uf+' e '+nf(base26.sharePopBR,4)+'% do Brasil'+(drAtual?.shareRecUF!=null?(', concentrando '+nf(drAtual.shareRecUF,3)+'% da receita municipal estadual.'):'.');
    }else if(dPopUf>0.015||relShareUf>0.05){
     demoTitulo='A demografia joga a favor de '+nome+' até '+anoPopAtivo+'.';
     demoTexto='A população projetada chega a '+nf(atual.popMun,0)+' habitantes em '+anoPopAtivo+' ('+(var26Pop>=0?'+':'')+nf(var26Pop,1)+'% frente a 2026), elevando a fatia do município em '+uf+' de '+nf(base26.sharePopUF,3)+'% para '+nf(atual.sharePopUF,3)+'%. Como 80% do rateio estadual do IBS seguem a população, esse dinamismo fortalece o peso fiscal de '+nome+(drAtual?.shareRecUF!=null?' ('+nf(drAtual.shareRecUF,3)+'% da receita municipal de '+uf+')':'')+'.';
    }else if(dPopUf<-0.015||relShareUf<-0.05){
     demoTitulo='O ritmo demográfico impõe pressão estrutural sobre '+nome+' até '+anoPopAtivo+'.';
     demoTexto='Com '+nf(atual.popMun,0)+' habitantes estimados em '+anoPopAtivo+' ('+(var26Pop>=0?'+':'')+nf(var26Pop,1)+'% ante 2026), a participação populacional de '+nome+' em '+uf+' recua de '+nf(base26.sharePopUF,3)+'% para '+nf(atual.sharePopUF,3)+'%, pressionando o peso relativo no IPM-IBS'+(drAtual?.shareRecUF!=null?' ('+nf(drAtual.shareRecUF,3)+'% da receita estadual)':'')+'.';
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
    '<div class="hf-exp-kpi"><span>Participação na receita municipal '+alvoPrep+' ('+anoPartAtivo+')</span><strong>'+(shareRec!=null?nf(shareRec,dec)+'%':'—')+'</strong><small class="'+dRec.cls+'">'+dRec.txt+(atual.recMun!=null?' · R$ '+nf(atual.recMun,1)+' mi':'')+'</small></div>'+
    '<div class="hf-exp-kpi"><span>Participação na população '+alvoPrep+' ('+anoPartAtivo+')</span><strong>'+(sharePop!=null?nf(sharePop,dec)+'%':'—')+'</strong><small class="'+dPop.cls+'">'+dPop.txt+(atual.popMun>0?' · '+nf(atual.popMun,0)+' hab.':'')+'</small></div>'+
    '<div class="hf-exp-kpi"><span>Diferença Receita − População ('+alvoNome+')</span><strong>'+(difRecPop!=null?((difRecPop>=0?'+':'')+nf(difRecPop,dec)+' p.p.'):'—')+'</strong><small class="'+(difRecPop!=null?(difRecPop>0.0005?'is-gain':difRecPop<-0.0005?'is-loss':''):'')+'">'+(razaoRecPop!=null?('Razão fiscal/demográfica: '+nf(razaoRecPop,2)+'× a média '+alvoPrep):('Valores '+unid))+'</small></div>';

   if(shareRec!=null&&sharePop!=null){
    const relTxt=difRecPop>0.001
     ?('acima do peso populacional em +'+nf(difRecPop,dec)+' p.p. ('+nf(razaoRecPop,2)+'× a média per capita '+alvoPrep+')')
     :(difRecPop<-0.001
      ?('abaixo do peso populacional em '+nf(difRecPop,dec)+' p.p. ('+nf(razaoRecPop,2)+'× a média per capita '+alvoPrep+')')
      :'em linha com o peso populacional '+alvoPrep);
    emitirNarrativaDemografia(
     'Participação de '+nome+' '+alvoEm+' em '+anoPartAtivo+': '+nf(shareRec,dec)+'% na receita municipal e '+nf(sharePop,dec)+'% na população.',
     'Em '+anoPartAtivo+', a participação de '+nome+' na receita municipal '+alvoPrep+' está '+relTxt+'. Frente a 2026, o peso na receita varia '+dRec.txt.replace(' vs. 2026','')+' e o peso populacional varia '+dPop.txt.replace(' vs. 2026','')+'.',
     {anoAtivo:anoPartAtivo,escopo:ehUf?'UF':'BR',atual,base26}
    );
   }

   marcosBody?.querySelectorAll('tr[data-exp-row-ano]').forEach(tr=>{
    tr.classList.toggle('hi',Number(tr.dataset.expRowAno)===anoPartAtivo);
   });
   atualizarCursorSvg(anoPartAtivo);
  }
 }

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

  const uf=ufAtiva(),nome=municipio.nome;
  const seriePop=await carregarSeriePopulacao12();
  const serieRec=enriquecerPopulacaoNaSerieRec(calcularSerieReceita2019_2070(),seriePop);
  const recPorAno=new Map(serieRec.map(d=>[d.y,d]));
  atualizarSinteseEvolucao(seriePop,serieRec);

  if(abaAtiva==='pop'){
   if(!seriePop)return;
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
   if(expHint)expHint.textContent='Passe o mouse ou clique sobre o gráfico, nos anos acima ou arraste o controle para inspecionar os 12 marcos de 1970 a 2070.';

   legend.innerHTML='<span><i style="--c:#007F73"></i>População de '+escapeHTML(nome)+' (habitantes · 1970–2070)</span>';
   desenharSVG(seriePop,d=>d.popMun,null,'#007F73',null,v=>nf(v,0),null,anoPopAtivo,[1970,1980,1991,2000,2010,2022,2030,2040,2050,2060,2070],[{y:2022,lbl:'Censo 2022'}]);

   marcosBody.innerHTML=seriePop.map(d=>{
    const dr=recPorAno.get(d.y);
    return '<tr data-exp-row-ano="'+d.y+'"'+(d.y===anoPopAtivo?' class="hi"':'')+'><td>'+d.y+'</td><td>'+nf(d.popMun,0)+'</td><td>'+(d.sharePopUF!=null?nf(d.sharePopUF,3)+'%':'—')+'</td><td>'+(d.sharePopBR!=null?nf(d.sharePopBR,4)+'%':'—')+'</td><td>'+(dr?.shareRecUF!=null?nf(dr.shareRecUF,3)+'%':'—')+'</td><td>'+(dr?.shareRecBR!=null?nf(dr.shareRecBR,4)+'%':'—')+'</td></tr>';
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
   if(expSub)expSub.textContent='Participação de '+nome+' na receita municipal e na população '+alvoPrep+' na mesma escala percentual (2019–2070).';
   if(expHint)expHint.textContent='Escala única (% '+alvoPrep+'): quando a linha da receita está acima da linha da população, a receita municipal per capita de '+nome+' supera a média '+alvoPrep+'.';

   legend.innerHTML=
    '<span><i style="--c:#007F73"></i>Participação na receita municipal '+alvoPrep+' (%)</span>'+
    '<span><i class="dashed" style="--c:#B84A27"></i>Participação na população '+alvoPrep+' (%)</span>';

   desenharSVG(
    serieRec,
    d=>ehUf?d.shareRecUF:d.shareRecBR,
    d=>ehUf?d.sharePopUF:d.sharePopBR,
    '#007F73','#B84A27',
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
    return '<tr data-exp-row-ano="'+ano+'"'+(ano===anoPartAtivo?' class="hi"':'')+'><td>'+ano+'</td><td>'+nf(dr?.popMun,0)+'</td><td>'+(dr?.sharePopUF!=null?nf(dr.sharePopUF,3)+'%':'—')+'</td><td>'+(dr?.sharePopBR!=null?nf(dr.sharePopBR,4)+'%':'—')+'</td><td>'+(dr?.shareRecUF!=null?nf(dr.shareRecUF,3)+'%':'—')+'</td><td>'+(dr?.shareRecBR!=null?nf(dr.shareRecBR,4)+'%':'—')+'</td></tr>';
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

 if(typeof ResizeObserver==='function'&&svg){
  new ResizeObserver(()=>{
   const w=Math.round(svg.clientWidth||0);
   if(w>100&&Math.abs(w-ultimaLarguraSvg)>=4)desenhar();
  }).observe(svg);
 }else{
  window.addEventListener('resize',()=>{
   const w=Math.round(svg?.clientWidth||0);
   if(w>100&&Math.abs(w-ultimaLarguraSvg)>=4)desenhar();
  });
 }

 el('hfExpCsv')?.addEventListener('click',async()=>{
  const uf=ufAtiva(),unid=unidadePrecos(model.cenario);
  const seriePop=await carregarSeriePopulacao12();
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
    'Receita '+municipio.nome+' (R$ mi '+unid+')',
    'Participação Receita Municipal '+alvoNome+' (%)',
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

const comparador=criarComparador();
function criarDiagnostico(){
 const abrangencia=el('dgAbrangencia'),uf=el('dgUF'),mun=el('dgMun'),ass=el('dgAssoc'),saida=el('dgResultados');
 const seletorAno=el('dgAnoMapa');
 const metricaWrap=el('dgMetricaWrap'),metricaSeg=el('dgMetricaSeg'),catBar=el('dgCatBar');
 const btnUfAtiva=el('dgBtnUfAtiva'),btnLimpar=el('dgBtnLimpar'),btnCsv=el('dgBtnCsv');
 const listaBusca=el('dgListaBusca');
 const {pib,associacoes}=JSON.parse(el('dadosDiagnostico').textContent);
 const regioes={"CO":{"nome":"Centro-Oeste","ufs":["DF","GO","MS","MT"]},"NE":{"nome":"Nordeste","ufs":["AL","BA","CE","MA","PB","PE","PI","RN","SE"]},"NO":{"nome":"Norte","ufs":["AC","AM","AP","PA","RO","RR","TO"]},"SE":{"nome":"Sudeste","ufs":["ES","MG","RJ","SP"]},"SU":{"nome":"Sul","ufs":["PR","RS","SC"]}};
 const estadosDisponiveis=Object.keys(nacional2026.ufs).filter(u=>perfisPorUF.get(u)?.length);
 const regiaoSelecionada=()=>regioes[abrangencia.value];
 const ufsDoRecorte=()=>uf.value?[uf.value]:regiaoSelecionada()?.ufs??Object.values(regioes).flatMap(r=>r.ufs);
 const cadastro=new Map(),rotulo=p=>p.nome+' · '+p.uf;

 // Paleta editorial Verde-Petróleo (ganho) × Terracota / Laranja Queimado (perda) + Neutro central e DF
 const coresGanho=['#A6DDD6','#2F9E92','#00685E'];
 const coresPerda=['#F3C8B2','#D9784E','#A94322'];
 const corIgual='#E4EAEB';
 const coresSemBase='#667B86';
 const corSemDados='#F2F5F7';
 const corDF='#6948B8';
 const coresPerCapita=['#DDF1EE','#9AD6CE','#49AEA2','#178276','#0A554D'];

 let modeloAnterior,registros,brasil,estados,opcoes=[];
 let metricaAtiva='brasil',anoAtivo=anosDiagnostico[0],faixaIsolada=null,codigoInspecionado=null;
 let timerPlay=null,recorteAtual=null,modalLinhasCache=[];
 let ultimoMapaCtrl=null;

 const op=(valor,nome)=>'<option value="'+escapeHTML(valor)+'">'+escapeHTML(nome)+'</option>';
 abrangencia.innerHTML=op('','Brasil')+Object.entries(regioes).map(([k,r])=>op(k,r.nome)).join('');
 const nomesUF={...nacional2026.ufs,DF:'Distrito Federal'};
 uf.innerHTML=op('','Todas as UFs')+Object.entries(nomesUF)
  .sort((a,b)=>a[1].localeCompare(b[1],'pt-BR'))
  .map(([sigla,nome])=>op(sigla,nome+' · '+sigla)).join('');
 if(seletorAno){
  seletorAno.innerHTML=anosDiagnostico.map(y=>op(y,y)).join('');
  seletorAno.value=String(anoAtivo);
 }
 const subDg=el('dgSubtitulo');
 if(subDg&&subDg.textContent.includes('2026')){
  subDg.textContent=subDg.textContent.replaceAll('base de 2026','base de 2028').replaceAll('vs. 2026','vs. 2028');
 }
 metricaSeg?.querySelectorAll('button[data-dg-met]').forEach(btn=>{
  const t=btn.getAttribute('title');
  if(t&&t.includes('2026'))btn.setAttribute('title',t.replaceAll('vs. 2026','vs. 2028').replaceAll('base de 2026','base de 2028'));
 });

 function pararAnimacao(){
  if(timerPlay){clearInterval(timerPlay);timerPlay=null;}
  const bPlay=el('dgBtnPlay');
  if(bPlay){
   bPlay.setAttribute('aria-pressed','false');
   bPlay.textContent='▶ Animar';
  }
 }

 function normalizarEscopo(){
  const local=uf.value,estado=estadosDisponiveis.includes(local);
  mun.disabled=ass.disabled=!estado;
  const cidades=perfisPorUF.get(local)??[];
  mun.innerHTML=op('',estado?'Todos os municípios':'Selecione uma UF')+cidades.map(p=>op(String(p.codigo),p.nome)).join('');
  opcoes=(estado?[...(associacoes[local]??[]),...(cadastro.get(local)??[])]:[])
   .sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR')||a.uf.localeCompare(b.uf));
  opcoes=[...new Map(opcoes.map(g=>[g.nome+'|'+g.ids.join(','),g])).values()];
  ass.innerHTML=op('',estado?'Todas (sem filtro)':'Selecione uma UF')+opcoes.map((a,i)=>op(String(i),a.nome+(a.ufs?' · '+a.ufs.join('/'):''))).join('')+(estado?op('outra','+ Informar outra associação…'):'');
  mun.value=ass.value='';
 }

 const totais=()=>Array(anosDiagnostico.length+1).fill(0);
 function preparar(){
  if(modeloAnterior===model)return;
  const {entes}=model.baseRef,c=model.cenario;
  const basePop=typeof obterBasePopulacional==='function'?obterBasePopulacional(c.modoPop||modoPopulacaoAtivo()):null;
  const fatoresDiag=anosDiagnostico.map(y=>fatorMonetario(y,c));

  registros=[];brasil=totais();estados=new Map();
  for(const [i,e] of entes.entries()){
   if(e.t!=='M')continue;
   const p=perfilPorCodigo.get(e.code);
   const parametros=parametrosDaCidade(p,c);
   const atual=anosDiagnostico.map(y=>receitaComReformaDoMunicipio(model,p,i,y,parametros));
   const base28=receitaComReformaDoMunicipio(model,p,i,2028,parametros);
   const semReforma=anosDiagnostico.map((y,j)=>{
    const {iss,icms}=projetaTributos(y,1,parametros,p);
    return (iss+icms)*fatoresDiag[j];
   });
   const munPopArr=basePop?.munSeries?.get(p.codigo);
   const pops=anosDiagnostico.map(y=>{
    if(c.categoria==='base')return p.pop2026;
    const idxPop=Math.max(0,Math.min(y,anoFinal)-anoInicialPop);
    return munPopArr?.[idxPop]>0?munPopArr[idxPop]:p.pop2026;
   });
   const perCapita=anosDiagnostico.map((_,j)=>Number.isFinite(atual[j])&&pops[j]>0?(atual[j]*1e6)/pops[j]:null);
   if(!estados.has(e.uf))estados.set(e.uf,totais());
   const estado=estados.get(e.uf);
   atual.forEach((v,j)=>{brasil[j]+=v;estado[j]+=v;});
   brasil[anosDiagnostico.length]+=base28;estado[anosDiagnostico.length]+=base28;
   registros.push({p,base28,atual,semReforma,pops,perCapita,pib:pib[p.codigo]??null,pop:p.pop2026});
  }
  modeloAnterior=model;
 }

 function tabela(caption,cab,linhas){
  return '<div class="dg-tbl"><table aria-label="'+escapeHTML(caption)+'"><thead><tr>'+cab.map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr></thead><tbody>'+linhas.join('')+'</tbody></table></div>';
 }
 function linha(titulo,celulas){
  return '<tr><th scope="row">'+titulo+'</th>'+celulas.map(x=>'<td>'+x+'</td>').join('')+'</tr>';
 }
 const inteiro=x=>nf(x,0);
 function mediana(valores){
  const v=valores.filter(Number.isFinite);
  if(!v.length)return null;
  v.sort((x,y)=>x-y);
  const m=Math.floor(v.length/2);
  return v.length%2?v[m]:(v[m-1]+v[m])/2;
 }
 function quantilOrdenado(ord,frac){
  if(!ord.length)return null;
  const pos=(ord.length-1)*frac,lo=Math.floor(pos),hi=Math.ceil(pos);
  return ord[lo]+(pos-lo)*(ord[hi]-ord[lo]);
 }
 const nivel=(a,b)=>b>0?(a-b)/b:null;
 const participacao=(receita,total)=>Number.isFinite(receita)&&total>0?receita/total:null;
 const fmtVarPct=(v,dec=1)=>!Number.isFinite(v)?'—':((v>0.0005?'+':v<-0.0005?'−':'')+nf(Math.abs(v*100),dec)+'%');
 const fmtMoedaCurta=v=>{
  if(!Number.isFinite(v))return '—';
  if(Math.abs(v)>=1000)return 'R$ '+nf(v/1000,2)+' bi';
  return 'R$ '+nf(v,1)+' mi';
 };
 const fmtPopCurta=n=>{
  if(!Number.isFinite(n)||n<=0)return '—';
  if(n>=1e6)return nf(n/1e6,2)+' mi';
  if(n>=1e3)return nf(n/1e3,n>=1e5?0:1)+' mil';
  return nf(n,0);
 };

 const cabGanhos=['Ano','Ganham','Ganho até 10%','Ganho >10% a 20%','Ganho >20%','Perdem','Perda até 10%','Perda >10% a 20%','Perda >20%','Iguais','Sem base %'];
 const metricaLabel=m=>({
  brasil:'Participação na receita municipal do Brasil (vs. 2028)',
  uf:'Participação na receita municipal da UF (vs. 2028)',
  semReforma:'Receita com reforma vs. cenário sem reforma (mesmo ano)',
  perCapita:'Receita municipal projetada per capita (R$/hab)'
 }[m]||'Participação no Brasil');

 function rotuloCenarioDg(){
  const ehBase=(model?.cenario?.categoria||hfProjState.categoria)==='base';
  const baseTxt=ehBase?'Cenário Base (2026)':'Cenário Projetado ('+nomePresetAtivo()+')';
  const baseDest=model?.cenario?.baseDestino||baseDestinoAtiva();
  const destNome=typeof rotuloBaseDestino==='function'?rotuloBaseDestino(baseDest):(baseDest==='consumo'?'4 Pilares v2 (POF/Censo/SICONFI)':'IPEA / Legado');
  return baseTxt+' · Destino: '+destNome;
 }

 function sincronizarSeletorCenario(){
  const cat=model?.cenario?.categoria||hfProjState.categoria||'base';
  catBar?.querySelectorAll('button[data-dg-cat]').forEach(btn=>{
   const on=btn.dataset.dgCat===cat;
   btn.classList.toggle('is-active',on);
   btn.setAttribute('aria-selected',String(on));
  });
  const pill=el('dgProjPresetPill');
  if(pill){
   const nomeProj=contarParametrosAlterados(model?.cenario)>0?'Personalizado':'Central';
   pill.textContent=nomeProj;
  }
  const desc=el('dgProjCatDesc');
  if(desc){
   const modoTxt=cat==='projetado'&&model?.cenario?.modo==='nominal'?'Valores nominais':'Preços de dez/2026';
   desc.textContent='Projeção completa com premissas econômicas, alíquotas próprias e demografia dinâmica · '+modoTxt;
  }
 }

 function metricaDivergente(){
  return metricaAtiva==='perCapita'?'brasil':metricaAtiva;
 }

 function classificar(r,j,met=metricaDivergente()){
  let atual=null,base=null;
  if(met==='uf'){
   const e=estados.get(r.p.uf);
   atual=participacao(r.atual[j],e?.[j]);
   base=participacao(r.base28,e?.[anosDiagnostico.length]);
  }else if(met==='semReforma'){
   atual=r.atual[j];
   base=r.semReforma[j];
  }else{
   atual=participacao(r.atual[j],brasil[j]);
   base=participacao(r.base28,brasil[anosDiagnostico.length]);
  }
  if(!Number.isFinite(atual)||!(base>0))return {faixas:[9],variacao:null};
  const variacao=nivel(atual,base);
  if(Math.abs(variacao)<1e-10)return {faixas:[8],variacao:0};
  const geral=variacao>0?0:4;
  const magnitude=Math.abs(variacao);
  const faixa=magnitude<=.1+1e-12?1:magnitude<=.2+1e-12?2:3;
  return {faixas:[geral,geral+faixa],variacao};
 }

 function calcularCortesPerCapita(rows,j){
  const vals=rows.map(r=>r.perCapita[j]).filter(Number.isFinite).sort((a,b)=>a-b);
  if(vals.length<5){
   const mn=vals[0]??0,mx=vals.at(-1)??1,step=(mx-mn)/5||1;
   return [mn+step,mn+2*step,mn+3*step,mn+4*step];
  }
  return [0.2,0.4,0.6,0.8].map(q=>quantilOrdenado(vals,q));
 }

 function faixaPerCapita(val,cortes){
  if(!Number.isFinite(val))return 9;
  for(let k=0;k<4;k++)if(val<=cortes[k])return k;
  return 4;
 }

 function corDaFaixa(faixa,ehPC){
  if(ehPC){
   if(faixa>=0&&faixa<=4)return coresPerCapita[faixa];
   return corSemDados;
  }
  if(faixa<0)return corSemDados;
  if(faixa===8)return corIgual;
  if(faixa===9)return coresSemBase;
  if(faixa<4)return coresGanho[faixa-1];
  return coresPerda[faixa-5];
 }

 function renderKpisRecorte(rows,j,ano){
  const host=el('dgKpiStrip');
  if(!host)return;
  const ehPC=metricaAtiva==='perCapita';
  const metDiv=metricaDivergente();
  const unid=unidadeDaSerie(model.cenario);

  let nGanham=0,nPerdem=0,nNeutros=0,popGanham=0,popPerdem=0,popTotal=0;
  let recBaseTot=0,recAnoTot=0;
  const vars=[],pcs=[];

  for(const r of rows){
   const popY=r.pops[j]||r.pop||0;
   popTotal+=popY;
   if(Number.isFinite(r.base28))recBaseTot+=r.base28;
   if(Number.isFinite(r.atual[j]))recAnoTot+=r.atual[j];
   if(Number.isFinite(r.perCapita[j]))pcs.push(r.perCapita[j]);
   const cl=classificar(r,j,metDiv);
   if(cl.variacao!=null)vars.push(cl.variacao);
   if(cl.faixas.includes(0)){nGanham++;popGanham+=popY;}
   else if(cl.faixas.includes(4)){nPerdem++;popPerdem+=popY;}
   else{nNeutros++;}
  }

  const tot=Math.max(1,rows.length);
  const pctG=100*nGanham/tot,pctP=100*nPerdem/tot,pctN=Math.max(0,100-pctG-pctP);
  const pctPopG=popTotal>0?100*popGanham/popTotal:0;
  const pctPopP=popTotal>0?100*popPerdem/popTotal:0;
  const pctPopN=Math.max(0,100-pctPopG-pctPopP);
  const medVar=mediana(vars),medPC=mediana(pcs);
  const varRecTot=recBaseTot>0?(recAnoTot/recBaseTot-1):null;
  const rotMetCurto=metDiv==='uf'?'na UF':metDiv==='semReforma'?'vs. sem reforma':'no Brasil';

  host.innerHTML=
   '<div class="dg-kpi-card is-accent">'+
    '<span class="dg-kpi-eyebrow">Municípios ('+ano+')</span>'+
    '<strong class="dg-kpi-val '+(nGanham>=nPerdem?'is-gain':'is-loss')+'">'+inteiro(nGanham)+' ganham · '+inteiro(nPerdem)+' perdem</strong>'+
    '<span class="dg-kpi-sub">'+nf(pctG,1)+'% ganham · '+nf(pctP,1)+'% perdem ('+rotMetCurto+')</span>'+
    '<div class="dg-kpi-split" aria-hidden="true"><i class="dg-kpi-split-g" style="width:'+pctG.toFixed(1)+'%"></i><i class="dg-kpi-split-n" style="width:'+pctN.toFixed(1)+'%"></i><i class="dg-kpi-split-l" style="width:'+pctP.toFixed(1)+'%"></i></div>'+
   '</div>'+
   '<div class="dg-kpi-card">'+
    '<span class="dg-kpi-eyebrow">População abrangida ('+ano+')</span>'+
    '<strong class="dg-kpi-val '+(popGanham>=popPerdem?'is-gain':'is-loss')+'">'+nf(pctPopG,1)+'% em ganhadores</strong>'+
    '<span class="dg-kpi-sub">'+nf(pctPopP,1)+'% em perdedores · Total: '+fmtPopCurta(popTotal)+' hab.</span>'+
    '<div class="dg-kpi-split" aria-hidden="true"><i class="dg-kpi-split-g" style="width:'+pctPopG.toFixed(1)+'%"></i><i class="dg-kpi-split-n" style="width:'+pctPopN.toFixed(1)+'%"></i><i class="dg-kpi-split-l" style="width:'+pctPopP.toFixed(1)+'%"></i></div>'+
   '</div>'+
   '<div class="dg-kpi-card">'+
    '<span class="dg-kpi-eyebrow">Receita do recorte ('+ano+')</span>'+
    '<strong class="dg-kpi-val">'+fmtMoedaCurta(recAnoTot)+'</strong>'+
    '<span class="dg-kpi-sub">Base 2028: '+fmtMoedaCurta(recBaseTot)+(varRecTot!=null?' ('+fmtVarPct(varRecTot,1)+')':'')+' · '+unid+'</span>'+
   '</div>'+
   '<div class="dg-kpi-card">'+
    '<span class="dg-kpi-eyebrow">'+(ehPC?'Mediana per capita ('+ano+')':'Variação mediana ('+ano+')')+'</span>'+
    '<strong class="dg-kpi-val '+(!ehPC&&medVar!=null?(medVar>0.0005?'is-gain':medVar<-0.0005?'is-loss':''):'')+'">'+(ehPC?(medPC!=null?'R$ '+nf(medPC,0)+'/hab':'—'):fmtVarPct(medVar,1))+'</strong>'+
    '<span class="dg-kpi-sub">'+(ehPC?('50% dos municípios acima de R$ '+nf(medPC||0,0)+'/hab'):('Efeito típico entre '+inteiro(vars.length)+' municípios ('+rotMetCurto+')'))+'</span>'+
   '</div>';
 }

 function renderRankingTop10(rows,j,ano,comUF){
  const host=el('dgRankingHost');
  if(!host)return;
  if(rows.length<2){host.innerHTML='';return;}
  const ehPC=metricaAtiva==='perCapita';
  const metDiv=metricaDivergente();
  const limite=Math.min(10,Math.ceil(rows.length/2));

  const itens=rows.map(r=>{
   const cl=classificar(r,j,metDiv);
   return {r,val:ehPC?r.perCapita[j]:cl.variacao,rec:r.atual[j],pop:r.pops[j]||r.pop};
  }).filter(x=>Number.isFinite(x.val));

  const maiores=itens.slice().sort((a,b)=>b.val-a.val||a.r.p.nome.localeCompare(b.r.p.nome,'pt-BR')).slice(0,limite);
  const menores=itens.slice().sort((a,b)=>a.val-b.val||a.r.p.nome.localeCompare(b.r.p.nome,'pt-BR')).slice(0,limite);
  const ganhos=ehPC?maiores:maiores.filter(x=>x.val>0);
  const perdas=ehPC?menores:menores.filter(x=>x.val<0);

  const tabelaRank=(lista,ehGanho)=>{
   if(!lista.length)return '<p style="font-size:.84rem;color:#526775;margin:8px 0">Nenhum município nesta categoria em '+ano+'.</p>';
   const linhas=lista.map((x,idx)=>{
    const nomeTxt=comUF?rotulo(x.r.p):x.r.p.nome;
    const valTxt=ehPC?('R$ '+nf(x.val,0)):fmtVarPct(x.val,1);
    const pillCls=ehPC?(ehGanho?'is-gain':'is-neutral'):(x.val>0.0005?'is-gain':x.val<-0.0005?'is-loss':'is-neutral');
    return '<tr class="dg-rank-row" data-dg-pick="'+x.r.p.codigo+'" title="Clique para inspecionar no mapa">'+
     '<td>'+(idx+1)+'.</td>'+
     '<td><span class="dg-rank-name">'+escapeHTML(nomeTxt)+'</span><span class="dg-rank-pop">'+fmtPopCurta(x.pop)+' hab.</span></td>'+
     '<td>'+fmtMoedaCurta(x.rec)+'</td>'+
     '<td><span class="dg-rank-pill '+pillCls+'">'+valTxt+'</span></td>'+
    '</tr>';
   }).join('');
   return '<table class="dg-rank-tbl"><thead><tr><th>#</th><th>Município</th><th>Receita '+ano+'</th><th>'+(ehPC?'R$/hab':'Variação')+'</th></tr></thead><tbody>'+linhas+'</tbody></table>';
  };

  host.innerHTML=
   '<div class="dg-rank-grid">'+
    '<section class="dg-rank-card is-gain" aria-label="Maiores ganhos">'+
     '<div class="dg-rank-head"><h3>'+(ehPC?'Maiores receitas per capita ('+ano+')':'Top '+ganhos.length+' · Maiores ganhos ('+ano+')')+'</h3><small>Clique para localizar no mapa</small></div>'+
     tabelaRank(ganhos,true)+
    '</section>'+
    '<section class="dg-rank-card is-loss" aria-label="Maiores perdas">'+
     '<div class="dg-rank-head"><h3>'+(ehPC?'Menores receitas per capita ('+ano+')':'Top '+perdas.length+' · Maiores perdas ('+ano+')')+'</h3><small>Clique para localizar no mapa</small></div>'+
     tabelaRank(perdas,false)+
    '</section>'+
   '</div>';
 }

 function graficoGanhos(series,total){
  const maximo=Math.max(1,...series.flatMap(c=>[c[0],c[4]]));
  const idx33=anosDiagnostico.indexOf(2033),idxFim=anosDiagnostico.length-1;
  const resumoMarco=(idx,rotulo)=>{
   if(idx<0||!series[idx])return '';
   const c=series[idx],pG=total?100*c[0]/total:0,pP=total?100*c[4]/total:0;
   return '<div class="dg-sum-card"><span class="dg-sum-yr">'+rotulo+'</span>'+
    '<div class="dg-sum-nums"><span class="dg-sum-g">▲ '+inteiro(c[0])+' ganham ('+nf(pG,1)+'%)</span>'+
    '<span class="dg-sum-p">▼ '+inteiro(c[4])+' perdem ('+nf(pP,1)+'%)</span></div></div>';
  };
  const resumoBar='<div class="dg-sum-bar">'+resumoMarco(idx33,'Em 2033 (fim ISS/ICMS)')+resumoMarco(idxFim,'Em '+anosDiagnostico[idxFim]+' (longo prazo)')+'</div>';
  const faixasTxt=['Até 10%','10% a 20%','Acima de 20%'];
  const legenda='<div class="dg-leg-group"><strong>Perdas:</strong>'+faixasTxt.map((t,i)=>'<span><i style="--fill:'+coresPerda[i]+'"></i>'+t+'</span>').join('')+'</div>'+
   '<div class="dg-leg-group"><strong>Ganhos:</strong>'+faixasTxt.map((t,i)=>'<span><i style="--fill:'+coresGanho[i]+'"></i>'+t+'</span>').join('')+'</div>';
  const linhas=series.map((c,j)=>{
   const ano=anosDiagnostico[j];
   const valor=n=>inteiro(n)+' ('+pct(total?n/total:0,1)+')';
   const botao=(faixa,classe,n=c[faixa],segmento=null)=>{
    const dica=ano+' · '+cabGanhos[faixa+1]+' · '+inteiro(n)+' municípios ('+pct(total?n/total:0,2)+')';
    return '<button type="button" class="'+classe+'" data-dg-ano="'+j+'" data-dg-faixa="'+faixa+'" aria-haspopup="dialog" aria-label="'+escapeHTML(dica)+'"'+
     (segmento?' data-dg-dica="'+escapeHTML(dica)+'" style="flex-grow:'+n+';--fill:'+segmento+'"':'')+'>'+(segmento?'':valor(n))+'</button>';
   };
   const lado=(inicio,cores,perda)=>{
    const indices=[inicio+1,inicio+2,inicio+3];
    const segmentos=indices.filter(i=>c[i]).map(i=>botao(i,'dg-segment',c[i],cores[i-inicio-1]));
    const rotulo=botao(inicio,'dg-chart-total'+(perda?' is-loss':' is-gain'));
    const legendaLado='<span class="dg-chart-side-label" aria-hidden="true">'+cabGanhos[inicio+1]+'</span>';
    return '<div class="'+(perda?'dg-loss':'dg-gain')+'"><div class="dg-chart-column">'+legendaLado+
     '<div class="dg-chart-measure"><div class="dg-chart-bar" style="--dg-bar-ratio:'+c[inicio]/maximo+'">'+
     (perda?segmentos.reverse():segmentos).join('')+'</div>'+rotulo+'</div></div></div>';
   };
   return '<div class="dg-chart-row"><div class="dg-chart-year"><strong>'+ano+'</strong></div>'+lado(4,coresPerda,true)+lado(0,coresGanho,false)+'</div>';
  });
  return '<div class="dg-chart dg-chart-v2" role="group" aria-label="Gráfico de ganhos e perdas em número de municípios">'+
   resumoBar+
   '<div class="dg-chart-grid"><div class="dg-chart-row dg-chart-header"><div class="dg-chart-year"><strong>Ano</strong></div>'+
   '<div class="dg-chart-side dg-loss">▼ Municípios com perda</div><div class="dg-chart-side dg-gain">▲ Municípios com ganho</div></div>'+
   linhas.join('')+
   '</div><div class="dg-chart-legend dg-chart-legend-v2">'+legenda+'</div>'+
   '<p class="dg-chart-hint">Passe o cursor sobre cada faixa colorida para ver os detalhes ou clique em qualquer barra/número para abrir a lista filtrável de municípios.</p>'+
   '<div class="dg-chart-tooltip" aria-hidden="true" hidden></div></div>';
 }

 function mostrarDica(controle){
  if(!controle)return;
  const dica=saida.querySelector('.dg-chart-tooltip');
  if(!dica)return;
  dica.textContent=controle.dataset.dgDica;
  dica.hidden=false;
  const caixa=controle.getBoundingClientRect();
  dica.style.left=Math.max(8,Math.min(caixa.left,window.innerWidth-dica.offsetWidth-8))+'px';
  dica.style.top=(caixa.top>dica.offsetHeight+8?caixa.top-dica.offsetHeight-5:caixa.bottom+5)+'px';
 }
 function ocultarDica(){
  const dica=saida.querySelector('.dg-chart-tooltip');
  if(dica)dica.hidden=true;
 }
 saida.addEventListener('pointerover',evento=>mostrarDica(evento.target.closest('[data-dg-dica]')));
 saida.addEventListener('focusin',evento=>mostrarDica(evento.target.closest('[data-dg-dica]')));
 saida.addEventListener('pointerout',ocultarDica);
 saida.addEventListener('focusout',ocultarDica);
 saida.addEventListener('scroll',ocultarDica,true);
 window.addEventListener('scroll',ocultarDica,{passive:true});

 function renderModalLista(termo=''){
  const q=normalizarBusca(termo);
  const filtradas=q?modalLinhasCache.filter(x=>x.chave.includes(q)):modalLinhasCache;
  if(!filtradas.length){
   el('dgListaConteudo').innerHTML='<p>Nenhum município encontrado para este filtro.</p>';
   return;
  }
  const linhas=filtradas.map(({nome,variacao,rec,pc},i)=>
   linha(i+1,[escapeHTML(nome),fmtMoedaCurta(rec),pc!=null?'R$ '+nf(pc,0):'—',fmtVarPct(variacao,2)])
  );
  el('dgListaConteudo').innerHTML=tabela('Municípios por variação',['#','Município','Receita','Per Capita','Variação'],linhas);
 }
 listaBusca?.addEventListener('input',()=>renderModalLista(listaBusca.value));

 function selecionarNoPainelPrincipal(codigo){
  const alvo=perfilPorCodigo.get(Number(codigo));
  if(!alvo)return;
  if(municipio.codigo!==alvo.codigo){
   seletorUF.value=alvo.uf;
   listarMunicipios(alvo.uf,alvo.codigo);
   seletorMunicipio.onchange();
  }
  document.querySelector('[data-pane="projecao"]')?.click();
 }

 function perfilEconomico(rows){
  const metDiv=metricaDivergente();
  const validos=rows.filter(r=>r.pib>0&&r.pop>0);
  if(!validos.length)return '<h3>PIB, população e resultado da reforma</h3><p>Não há observações com os dois indicadores neste recorte.</p>';
  const pm=mediana(validos.map(r=>r.pop)),gm=mediana(validos.map(r=>r.pib));
  const grupos=Array.from({length:4},()=>[]);
  for(const r of validos)grupos[2*Number(r.pop>=pm)+Number(r.pib>=gm)].push(r);
  const nomes=['Menor população · Menor PIB','Menor população · Maior PIB','Maior população · Menor PIB','Maior população · Maior PIB'];
  const descricoes=['Cidades menores e de menor porte econômico','Cidades menores, porém com PIB acima da mediana','Cidades mais populosas com PIB abaixo da mediana','Polos mais populosos e de maior PIB'];
  const ganho=(g,j)=>g.length?100*g.filter(r=>classificar(r,j,metDiv).faixas.includes(0)).length/g.length:null;
  const idx33=anosDiagnostico.indexOf(2033),ultimo=anosDiagnostico.length-1,anoUltimo=anosDiagnostico[ultimo];
  const linhas=grupos.map((g,i)=>linha(nomes[i],[inteiro(g.length),...anosDiagnostico.map((ano,j)=>{
   if(!g.length)return '—';
   const v=ganho(g,j);
   return '<span class="'+(v>=50?'dg-cell-hi':'dg-cell-lo')+'">'+nf(v,1)+'%</span>';
  })]));
  const observados=grupos.map((g,i)=>({g,i})).filter(x=>x.g.length);
  let destaque='';
  if(observados.length>=2){
   const ord=[...observados].sort((a,b)=>ganho(b.g,ultimo)-ganho(a.g,ultimo));
   const maior=ord[0],menor=ord.at(-1);
   destaque=ganho(maior.g,ultimo)===ganho(menor.g,ultimo)
    ?'Em '+anoUltimo+', todos os grupos apresentam a mesma proporção de municípios com ganho.'
    :'Em '+anoUltimo+', o grupo com maior proporção de ganhadores é <strong>'+nomes[maior.i]+'</strong> ('+nf(ganho(maior.g,ultimo),1)+'%), enquanto o menor é <strong>'+nomes[menor.i]+'</strong> ('+nf(ganho(menor.g,ultimo),1)+'%).';
  }
  const cartoes=grupos.map((g,i)=>{
   const v33=idx33>=0?ganho(g,idx33):null,vFim=ganho(g,ultimo);
   const barra=vFim==null?0:Math.max(0,Math.min(100,vFim));
   return '<div class="dg-quad-card"><div class="dg-quad-top"><strong>'+nomes[i]+'</strong><span>'+inteiro(g.length)+' mun.</span></div>'+
    '<small>'+descricoes[i]+'</small>'+
    '<div class="dg-quad-stats"><div><span>Ganham em 2033</span><b>'+(v33==null?'—':nf(v33,1)+'%')+'</b></div><div><span>Ganham em '+anoUltimo+'</span><b>'+(vFim==null?'—':nf(vFim,1)+'%')+'</b></div></div>'+
    '<div class="dg-quad-bar" aria-hidden="true"><i style="width:'+barra.toFixed(1)+'%"></i></div></div>';
  }).join('');
  return '<div class="dg-perfil-box"><h3>PIB, população e resultado da reforma</h3>'+
   '<p>Este cruzamento divide os municípios do recorte em <strong>4 perfis</strong> a partir das medianas locais e mostra qual percentual de cidades de cada perfil apresenta ganho ('+escapeHTML(metricaLabel(metDiv))+'):</p>'+
   '<div class="dg-cut-pills">'+
    '<span><strong>Corte populacional (2026):</strong> '+nf(pm,pm%1?1:0)+' hab.</span>'+
    '<span><strong>Corte do PIB (2023):</strong> R$ '+nf(gm/1e6)+' mi</span>'+
    '<span><strong>Cobertura:</strong> '+inteiro(validos.length)+' de '+inteiro(rows.length)+' municípios</span>'+
   '</div>'+
   '<div class="dg-quad-grid">'+cartoes+'</div>'+
   '<details class="hf-sec-details" style="margin-top:10px"><summary>Ver tabela detalhada por perfil e ano <small>'+inteiro(validos.length)+' municípios</small></summary>'+
   tabela('Percentual de municípios com ganho por perfil de população e PIB',['Perfil (vs. mediana do recorte)','Municípios',...anosDiagnostico.map(String)],linhas)+'</details>'+
   '<div class="dg-interpretacao"><strong>Como ler este resultado</strong><ul>'+
    (destaque?'<li>'+destaque+'</li>':'')+
    '<li><strong>Por que população ajuda?</strong> 80% da cota estadual do IBS segue a população e cidades populosas tendem a concentrar consumo (cobrança no destino).</li>'+
    '<li><strong>Por que PIB alto nem sempre ganha?</strong> Um PIB elevado pode vir de indústria, portos ou commodities vendidos para fora do município — que pagavam ICMS na origem até 2028 e passam a tributar no destino.</li>'+
    '<li><strong>Efeito da transição:</strong> O Fundo de Transição e o Seguro-receita amortecem perdas nas primeiras décadas; o cruzamento retrata o cenário simulado e, isoladamente, não define causalidade.</li>'+
   '</ul></div></div>';
 }

 function coletivo(rows,nome){
  const metDiv=metricaDivergente();
  const faixas=anosDiagnostico.map((_,j)=>{
   const contagens=Array(10).fill(0);
   for(const r of rows)for(const faixa of classificar(r,j,metDiv).faixas)contagens[faixa]++;
   return contagens;
  });
  const notaPC=metricaAtiva==='perCapita'?' (em modo Per Capita, o gráfico de barras abaixo utiliza a variação da participação nacional como referência)':'';
  const descricao=rows.length===1?'Classificação do '+inteiro(rows.length)+' município abrangido':'Classificação dos '+inteiro(rows.length)+' municípios abrangidos';
  return '<h3>'+escapeHTML(nome)+' · Distribuição de ganhos e perdas ao longo do tempo</h3>'+
   '<p>'+descricao+' por faixas de variação segundo: <strong>'+escapeHTML(metricaLabel(metDiv))+'</strong>'+notaPC+'.</p>'+
   graficoGanhos(faixas,rows.length)+
   perfilEconomico(rows);
 }

 function individual(r){
  const p=r.p,e=estados.get(p.uf),n=anosDiagnostico.length;
  const div=(a,b)=>b>0?100*a/b:null;
  const fBr=v=>v==null?'—':nf(v,4)+'%';
  const fUf=v=>v==null?'—':nf(v,3)+'%';
  function variacaoAnte2028(part,base2028){
   const variacao=variacaoAnual(part,base2028);
   return variacao==null?'—':fmtVarPct(variacao,1);
  }
  const baseBR=div(r.base28,brasil[n]),baseUF=div(r.base28,e[n]);
  const linhas=anosDiagnostico.map((ano,j)=>{
   const b=div(r.atual[j],brasil[j]),u=div(r.atual[j],e[j]);
   const vsSem=r.semReforma[j]>0?(r.atual[j]/r.semReforma[j]-1):null;
   return linha(ano,[
    nf(r.atual[j],2),
    r.perCapita[j]!=null?'R$ '+nf(r.perCapita[j],0):'—',
    fmtVarPct(vsSem,1),
    fUf(u),variacaoAnte2028(u,baseUF),
    fBr(b),variacaoAnte2028(b,baseBR)
   ]);
  });
  const anoFim=anosDiagnostico[n-1];
  function direcao(inicio,fim,onde,fmtFn){
   if(inicio==null||fim==null)return 'A participação '+onde+' está sem base para a comparação.';
   const dif=fim-inicio,acao=Math.abs(dif)<1e-8?'mantém':dif>0?'ganha':'perde';
   return escapeHTML(p.nome)+' '+acao+' peso '+onde+' ('+fmtFn(inicio)+' em 2033 e '+fmtFn(fim)+' em '+anoFim+').';
  }
  const btnPainel=p.codigo!==municipio.codigo?'<button type="button" class="dg-act-btn is-primary" data-dg-set-main="'+p.codigo+'">Selecionar '+escapeHTML(p.nome)+' no painel principal</button>':'';
  return '<div class="dg-indiv-bar">'+
    '<button type="button" class="dg-act-btn" id="dgVoltarMapa">← Voltar ao mapa de '+escapeHTML(p.uf)+'</button>'+
    btnPainel+
   '</div>'+
   '<div class="dg-indiv-card">'+
    '<h3>Participação e impacto fiscal · '+escapeHTML(rotulo(p))+'</h3>'+
    '<p><strong>'+escapeHTML(rotuloCenarioDg())+'</strong> · Em 2028 (base pré-transição de <strong>R$ '+nf(r.base28,2)+' mi</strong>), o município representa <strong>'+fUf(baseUF)+'</strong> da receita municipal de '+p.uf+' e <strong>'+fBr(baseBR)+'</strong> do Brasil. Valores em R$ milhões '+escapeHTML(unidadeDaSerie(model.cenario))+'.</p>'+
    tabela('Evolução da participação municipal',['Ano','Receita (R$ mi)','Per Capita','vs. Sem Reforma','Part. UF','Var. UF vs. 2028','Part. Brasil','Var. BR vs. 2028'],linhas)+
    '<p>'+direcao(div(r.atual[0],e[0]),div(r.atual[n-1],e[n-1]),'em '+p.uf,fUf)+' '+direcao(div(r.atual[0],brasil[0]),div(r.atual[n-1],brasil[n-1]),'no Brasil',fBr)+'</p>'+
   '</div>';
 }

 const malhas=new Map(),malhasEmVoo=new Map(),codigosUF=Object.fromEntries(Object.entries(regioes).flatMap(([,r])=>r.ufs.map(u=>[u,u==='DF'?'53':String(perfisPorUF.get(u)?.[0]?.codigo??'').slice(0,2)])));
 let dadosMalha;
 async function carregarMalha(u){
  if(malhas.has(u))return malhas.get(u);
  if(malhasEmVoo.has(u))return malhasEmVoo.get(u);
  dadosMalha??={};
  const codUfMapa=codigosUF[u];
  const promessa=(async()=>{
   try{
    if(!codUfMapa){malhas.set(u,[]);return [];}
    const resp=await fetch((window.IBS_API_BASE||'')+'/api/v1/mapa/malha?codigo_uf='+encodeURIComponent(codUfMapa));
    if(!resp.ok)throw new Error('HTTP '+resp.status);
    const data=await resp.json();
    const poligonos=data.poligonos||[];
    dadosMalha[codUfMapa]=poligonos;
    const formas=poligonos.map(([codigo,aneis,nome])=>({
     codigo:String(codigo),nome,polygons:[aneis.map(anel=>{
      const pontos=[];
      for(let i=0;i<anel.length;i+=2)pontos.push([anel[i]/1000,anel[i+1]/1000]);
      return pontos;
     })]
    }));
    malhas.set(u,formas);
    return formas;
   }catch(err){
    console.warn('Falha ao carregar malha da UF '+u+':',err);
    return [];
   }finally{
    malhasEmVoo.delete(u);
   }
  })();
  malhasEmVoo.set(u,promessa);
  return promessa;
 }

 function participacaoDF(ano){
  const v=model.dfPorAno.get(ano),j=anosDiagnostico.indexOf(ano);
  const total=v.bruto+v.estadosBruto+brasil[j];
  return total>0?v.bruto/total:null;
 }
 function baseParticipacaoDF(){
  const v=model.dfPorAno.get(2028);
  if(!v)return null;
  const total=v.bruto+v.estadosBruto+brasil[anosDiagnostico.length];
  return total>0?v.bruto/total:null;
 }
 function abrirDF(){uf.value='DF';uf.onchange();}
 function fichaDF(){
  const pesoBase=baseParticipacaoDF();
  const moeda=v=>v==null?'—':nf(v);
  const peso=v=>v==null?'—':pct(v,4);
  const v28=model.dfPorAno.get(2028);
  const linhas=v28?[linha(2028,[v28.iss,v28.icms,v28.destinoM,v28.destinoE,v28.historico,v28.seguro,v28.ibs,v28.fundebIBS,v28.custeio,v28.ibsAposDeducoes,v28.bruto].map(moeda).concat(peso(pesoBase),'—'))]:[];
  for(const ano of anosDiagnostico){
   const v=model.dfPorAno.get(ano),part=participacaoDF(ano);
   linhas.push(linha(ano,[v.iss,v.icms,v.destinoM,v.destinoE,v.historico,v.seguro,v.ibs,v.fundebIBS,v.custeio,v.ibsAposDeducoes,v.bruto].map(moeda).concat(peso(part),pesoBase>0&&part!=null?fmtVarPct(nivel(part,pesoBase),1):'—')));
  }
  return '<div class="dg-indiv-bar"><button type="button" class="dg-act-btn" id="dgVoltarMapa">← Voltar ao mapa do Brasil</button></div>'+
   '<div class="dg-indiv-card"><h3>Distrito Federal · projeção distrital</h3><p><strong>'+escapeHTML(rotuloCenarioDg())+'</strong> · Valores em R$ milhões '+escapeHTML(unidadeDaSerie(model.cenario))+'. A participação compara a receita bruta do DF com a soma das receitas de estados, DF e municípios, antes de Fundeb e custeio do CGIBS (variação em relação a 2028).</p>'+
   tabela('Receita do Distrito Federal',['Ano','ISS próprio','ICMS próprio','IBS destino municipal','IBS destino estadual','Repartição histórica','Seguro Receita','IBS bruto','Fundeb sobre IBS','Custeio CGIBS','IBS após Fundeb e CGIBS','Receita bruta','Participação nacional','Variação ante 2028'],linhas)+
   '<p>O modelo projeta o ICMS próprio dos estados e o ICMS e ISS próprios do DF pela taxa nacional de crescimento e pela redução dos tributos na transição. O IBS após Fundeb e CGIBS incorpora apenas essas duas deduções.</p></div>';
 }

 function quadroMapa(nome,ufs){
  const temHeaderNoRecorte=recorteAtual?.rows?.some(r=>r.p.codigo===municipio.codigo);
  const pillsAnos=anosDiagnostico.map(a=>
   '<button type="button" class="dg-year-pill'+(a===anoAtivo?' is-active':'')+'" data-dg-yr="'+a+'">'+a+'</button>'
  ).join('');
  return '<section id="dgMapa" class="dg-chart dg-map" aria-labelledby="dgMapaTitulo">'+
   '<div class="dg-map-cabecalho">'+
    '<div>'+
     '<h3 id="dgMapaTitulo">Mapa de impacto fiscal · '+escapeHTML(nome)+' ('+anoAtivo+')</h3>'+
     '<small id="dgMapaSub" class="dg-map-sub">'+escapeHTML(rotuloCenarioDg()+' · '+metricaLabel(metricaAtiva))+'</small>'+
    '</div>'+
    '<div class="dg-map-tools">'+
     '<button type="button" data-dg-zoom="1" aria-label="Ampliar mapa">+</button>'+
     '<button type="button" data-dg-zoom="-1" aria-label="Reduzir mapa">−</button>'+
     '<button type="button" data-dg-zoom="0">Enquadrar</button>'+
    '</div>'+
   '</div>'+
   '<div class="dg-year-bar">'+
    '<div class="dg-year-pills" role="group" aria-label="Selecionar ano do mapa">'+
     '<span class="dg-year-lbl">Ano:</span>'+pillsAnos+
    '</div>'+
    '<button type="button" id="dgBtnPlay" class="dg-play-btn" aria-pressed="false" title="Animar transição de '+anosDiagnostico[0]+' a '+anosDiagnostico.at(-1)+'">▶ Animar</button>'+
   '</div>'+
   '<div class="dg-map-tooltip" role="tooltip" hidden></div>'+
   '<p class="dg-map-status" role="status"></p>'+
   '<svg role="img" aria-label="Mapa municipal de '+escapeHTML(nome)+'" hidden></svg>'+
   '<div class="dg-map-legend-bar">'+
    '<div id="dgMapaLegenda" class="dg-map-legend-items" role="group" aria-label="Legenda interativa do mapa (clique para isolar uma faixa)"></div>'+
    (temHeaderNoRecorte?'<span class="dg-active-city-tag" title="Município selecionado no topo do painel"><i></i>Ativo: '+escapeHTML(municipio.nome)+'</span>':'')+
   '</div>'+
   '<div id="dgInspetor" hidden></div>'+
   '<p class="dg-map-info" aria-live="polite">Passe o cursor para inspecionar ou clique em qualquer município para abrir os detalhes.</p>'+
   '<small>Limites municipais simplificados. Fonte: <a href="https://www.ibge.gov.br/geociencias/todos-os-produtos-geociencias/15774-malhas.html" target="_blank" rel="noopener">IBGE · Malha Municipal 2025</a>.</small>'+
  '</section>';
 }

 function mapaMunicipal(rows,ufs,codigos,nomeRecorte,comUF){
  const area=el('dgMapa');
  if(!area)return null;
  const svg=area.querySelector('svg'),status=area.querySelector('.dg-map-status'),info=area.querySelector('.dg-map-info');
  const dica=area.querySelector('.dg-map-tooltip'),legHost=el('dgMapaLegenda'),inspHost=el('dgInspetor');
  const porCodigo=new Map(rows.map(r=>[String(r.p.codigo),r]));
  const temDF=ufs.includes('DF');
  let formas=[],vista,vistaInicial,zoom=1,codigoNaDica=null,cortesPCAtuais=[0,0,0,0];

  function dadosDaDica(codigo){
   const ano=anoAtivo,j=anosDiagnostico.indexOf(ano);
   const r=porCodigo.get(codigo);
   if(codigo==='5300108'){
    const c=model.cenario;
    const base=baseParticipacaoDF(),atual=participacaoDF(ano);
    const vdf=model.dfPorAno.get(ano),v28=model.dfPorAno.get(2028);
    const semRefDF=Number.isFinite(vdf?.semReforma)
     ?vdf.semReforma
     :(model.baseDF.iss+model.baseDF.icms)*inflacaoAcumulada(anoPrecos,ano,c)*crescimentoRealNacionalAcumulado(anoPrecos,ano,c)*fatorMonetario(ano,c);
    const vsSem=semRefDF>0&&Number.isFinite(vdf?.bruto)?(vdf.bruto/semRefDF-1):null;
    const dfSeries=typeof obterBasePopulacional==='function'?obterBasePopulacional(c.modoPop||modoPopulacaoAtivo())?.ufSeries?.get('DF'):null;
    const idxPopDF=c.categoria==='base'?(anoPrecos-anoInicialPop):Math.max(0,Math.min(ano,anoFinal)-anoInicialPop);
    const popDF=dfSeries?.[idxPopDF]>0?dfSeries[idxPopDF]:null;
    const pc=(Number.isFinite(vdf?.bruto)&&popDF>0)?(vdf.bruto*1e6)/popDF:null;
    const varPart=atual==null?null:nivel(atual,base);
    return {
     ehDF:true,codigo,nome:'Distrito Federal · DF',ano,
     rec:vdf?.bruto,base28:v28?.bruto,pc,pop:popDF,partBr:atual,vsSem,
     variacao:metricaAtiva==='semReforma'?vsSem:varPart
    };
   }
   if(!r){
    return {codigo,nome:formas.find(f=>f.codigo===codigo)?.nome??codigo,ano,semDados:true};
   }
   const e=estados.get(r.p.uf);
   const n=anosDiagnostico.length;
   const partBr=participacao(r.atual[j],brasil[j]);
   const partUf=participacao(r.atual[j],e?.[j]);
   const vsSem=r.semReforma[j]>0?(r.atual[j]/r.semReforma[j]-1):null;
   const cl=classificar(r,j,metricaDivergente());
   return {
    codigo,r,nome:rotulo(r.p),ano,
    rec:r.atual[j],base28:r.base28,pc:r.perCapita[j],pop:r.pops[j]||r.pop,
    partBr,partUf,vsSem,
    variacao:cl.variacao
   };
  }

  function fecharDica(){codigoNaDica=null;if(dica)dica.hidden=true;}

  function mostrarDica(evento){
   const codigo=evento.target.dataset.codigo;
   if(!codigo){fecharDica();return;}
   if(codigo!==codigoNaDica){
    const d=dadosDaDica(codigo);
    const ehPC=metricaAtiva==='perCapita';
    if(d.semDados){
     dica.innerHTML='<div class="dg-tip-head"><strong>'+escapeHTML(d.nome)+'</strong></div><dl><dt>Situação:</dt><dd>Sem projeção no recorte</dd></dl>';
    }else if(d.ehDF){
     const destaque=ehPC?(d.pc!=null?'R$ '+nf(d.pc,0)+'/hab':'—'):fmtVarPct(d.variacao,1);
     const cls=ehPC?'is-gain':(d.variacao>0.0005?'is-gain':d.variacao<-0.0005?'is-loss':'is-neutral');
     dica.innerHTML='<div class="dg-tip-head"><strong>'+escapeHTML(d.nome)+'</strong><span class="dg-tip-var '+cls+'">'+destaque+'</span></div>'+
      '<dl>'+
       '<dt>Receita '+d.ano+':</dt><dd>'+fmtMoedaCurta(d.rec)+'</dd>'+
       '<dt>Per capita:</dt><dd>'+(d.pc!=null?'R$ '+nf(d.pc,0)+'/hab':'—')+'</dd>'+
       '<dt>vs. Sem Reforma:</dt><dd>'+fmtVarPct(d.vsSem,1)+'</dd>'+
       '<dt>Part. nacional:</dt><dd>'+(d.partBr!=null?pct(d.partBr,3):'—')+'</dd>'+
      '</dl>'+
      '<div class="dg-tip-hint">Clique para abrir a projeção distrital</div>';
    }else{
     const destaque=ehPC?(d.pc!=null?'R$ '+nf(d.pc,0)+'/hab':'—'):fmtVarPct(d.variacao,1);
     const cls=ehPC?'is-gain':(d.variacao>0.0005?'is-gain':d.variacao<-0.0005?'is-loss':'is-neutral');
     const tagHeader=String(municipio.codigo)===codigo?' ★':'';
     dica.innerHTML='<div class="dg-tip-head"><strong>'+escapeHTML(d.nome)+tagHeader+'</strong><span class="dg-tip-var '+cls+'">'+destaque+'</span></div>'+
      '<dl>'+
       '<dt>Receita '+d.ano+':</dt><dd>'+fmtMoedaCurta(d.rec)+'</dd>'+
       '<dt>Per capita:</dt><dd>'+(d.pc!=null?'R$ '+nf(d.pc,0)+'/hab':'—')+'</dd>'+
       '<dt>Part. '+escapeHTML(d.r.p.uf)+' / BR:</dt><dd>'+(d.partUf!=null?pct(d.partUf,2):'—')+' · '+(d.partBr!=null?pct(d.partBr,3):'—')+'</dd>'+
      '</dl>'+
      '<div class="dg-tip-hint">Clique no município para detalhes</div>';
    }
    codigoNaDica=codigo;
    dica.hidden=false;
   }
   const {clientX:x,clientY:y}=evento,{offsetWidth:w,offsetHeight:altura}=dica;
   const limite=document.documentElement;
   dica.style.left=Math.max(6,x+w+18<=limite.clientWidth?x+14:x-w-14)+'px';
   dica.style.top=Math.max(6,y+altura+18<=limite.clientHeight?y+14:y-altura-14)+'px';
  }

  function renderInspetor(){
   if(!inspHost)return;
   if(!codigoInspecionado){inspHost.hidden=true;inspHost.innerHTML='';return;}
   const d=dadosDaDica(codigoInspecionado);
   if(!d||d.semDados||d.ehDF){inspHost.hidden=true;inspHost.innerHTML='';return;}
   const ehPC=metricaAtiva==='perCapita';
   const cls=ehPC?'is-gain':(d.variacao>0.0005?'is-gain':d.variacao<-0.0005?'is-loss':'is-neutral');
   const badgeTxt=ehPC?(d.pc!=null?'R$ '+nf(d.pc,0)+'/hab':'—'):fmtVarPct(d.variacao,1);
   const btnPainel=d.r.p.codigo!==municipio.codigo
    ?'<button type="button" class="dg-act-btn is-primary" data-dg-set-main="'+d.r.p.codigo+'">Selecionar no painel principal</button>'
    :'<span class="dg-active-city-tag">Município ativo no cabeçalho</span>';
   inspHost.className='dg-inspector'+(cls==='is-loss'?' is-loss':'');
   inspHost.hidden=false;
   inspHost.innerHTML=
    '<div class="dg-insp-top">'+
     '<div class="dg-insp-title"><strong>'+escapeHTML(d.nome)+'</strong><span class="dg-insp-badge '+cls+'">'+badgeTxt+' ('+d.ano+')</span></div>'+
     '<div class="dg-insp-actions">'+
      '<button type="button" class="dg-act-btn" data-dg-open-ficha="'+d.r.p.codigo+'">Abrir ficha completa</button>'+
      btnPainel+
      '<button type="button" class="dg-act-btn" id="dgFecharInsp" aria-label="Fechar inspeção">×</button>'+
     '</div>'+
    '</div>'+
    '<div class="dg-insp-grid">'+
     '<div class="dg-insp-stat"><span>Base 2028</span><b>'+fmtMoedaCurta(d.base28)+'</b></div>'+
     '<div class="dg-insp-stat"><span>Receita '+d.ano+'</span><b>'+fmtMoedaCurta(d.rec)+'</b></div>'+
     '<div class="dg-insp-stat"><span>vs. Sem Reforma</span><b>'+fmtVarPct(d.vsSem,1)+'</b></div>'+
     '<div class="dg-insp-stat"><span>Per Capita '+d.ano+'</span><b>'+(d.pc!=null?'R$ '+nf(d.pc,0)+'/hab':'—')+'</b></div>'+
     '<div class="dg-insp-stat"><span>Part. '+escapeHTML(d.r.p.uf)+' / BR</span><b>'+(d.partUf!=null?pct(d.partUf,3):'—')+' · '+(d.partBr!=null?pct(d.partBr,4):'—')+'</b></div>'+
     '<div class="dg-insp-stat"><span>População '+d.ano+'</span><b>'+inteiro(Math.round(d.pop))+' hab.</b></div>'+
    '</div>';
   el('dgFecharInsp')?.addEventListener('click',()=>{
    codigoInspecionado=null;
    renderInspetor();
    aplicarDestaquesSvg();
   });
  }

  function aplicarDestaquesSvg(){
   const codHeader=String(municipio.codigo);
   let elHeader=null,elSel=null;
   for(const path of svg.querySelectorAll('path')){
    const c=path.dataset.codigo;
    const f=Number(path.dataset.faixa);
    const ehHeader=c===codHeader;
    const ehSel=c===codigoInspecionado;
    path.classList.toggle('is-header-city',ehHeader);
    path.classList.toggle('is-selected-city',ehSel);
    path.classList.toggle('is-dimmed',faixaIsolada!=null&&f!==faixaIsolada&&!ehSel);
    if(ehHeader)elHeader=path;
    if(ehSel)elSel=path;
   }
   if(elHeader)svg.appendChild(elHeader);
   if(elSel)svg.appendChild(elSel);
  }

  function renderLegendaMapa(contagens){
   if(!legHost)return;
   const ehPC=metricaAtiva==='perCapita';
   let entradas;
   if(ehPC){
    const c=cortesPCAtuais;
    const fmtR=v=>'R$ '+nf(v,0);
    entradas=[
     {f:0,cor:coresPerCapita[0],txt:'Até '+fmtR(c[0])},
     {f:1,cor:coresPerCapita[1],txt:fmtR(c[0])+'–'+fmtR(c[1])},
     {f:2,cor:coresPerCapita[2],txt:fmtR(c[1])+'–'+fmtR(c[2])},
     {f:3,cor:coresPerCapita[3],txt:fmtR(c[2])+'–'+fmtR(c[3])},
     {f:4,cor:coresPerCapita[4],txt:'Acima de '+fmtR(c[3])}
    ];
    if(contagens.get(9))entradas.push({f:9,cor:corSemDados,txt:'Sem dado'});
   }else{
    entradas=[
     {f:7,cor:coresPerda[2],txt:'Perda >20%'},
     {f:6,cor:coresPerda[1],txt:'Perda 10–20%'},
     {f:5,cor:coresPerda[0],txt:'Perda ≤10%'},
     {f:8,cor:corIgual,txt:'Iguais'},
     {f:1,cor:coresGanho[0],txt:'Ganho ≤10%'},
     {f:2,cor:coresGanho[1],txt:'Ganho 10–20%'},
     {f:3,cor:coresGanho[2],txt:'Ganho >20%'}
    ];
    if(contagens.get(9))entradas.push({f:9,cor:coresSemBase,txt:'Sem base %'});
    if(contagens.get(-1))entradas.push({f:-1,cor:corSemDados,txt:'Sem projeção'});
    if(temDF)entradas.push({f:99,cor:corDF,txt:'Distrito Federal'});
   }
   const resetBtn=faixaIsolada!=null?'<button type="button" class="dg-leg-reset" id="dgResetLeg">Mostrar todas</button>':'';
   legHost.innerHTML=entradas.map(it=>{
    const cnt=contagens.get(it.f)||0;
    const ativo=faixaIsolada===it.f;
    return '<button type="button" class="dg-leg-btn'+(ativo?' is-active':'')+'" data-dg-leg-faixa="'+it.f+'" aria-pressed="'+String(ativo)+'" title="Clique para destacar apenas esta faixa no mapa">'+
     '<i style="--fill:'+it.cor+'"></i><span>'+escapeHTML(it.txt)+'</span><span class="dg-leg-cnt">('+inteiro(cnt)+')</span></button>';
   }).join('')+resetBtn;
  }

  function colorir(){
   fecharDica();
   const j=anosDiagnostico.indexOf(anoAtivo);
   const ehPC=metricaAtiva==='perCapita';
   if(ehPC)cortesPCAtuais=calcularCortesPerCapita(rows,j);
   const contagens=new Map();

   for(const path of svg.querySelectorAll('path')){
    const cod=path.dataset.codigo;
    if(cod==='5300108'){
     path.dataset.faixa='99';
     path.setAttribute('fill',corDF);
     contagens.set(99,(contagens.get(99)||0)+1);
     continue;
    }
    const r=porCodigo.get(cod);
    let faixa=-1;
    if(r){
     faixa=ehPC?faixaPerCapita(r.perCapita[j],cortesPCAtuais):classificar(r,j,metricaAtiva).faixas.at(-1);
    }
    path.dataset.faixa=String(faixa);
    path.setAttribute('fill',corDaFaixa(faixa,ehPC));
    contagens.set(faixa,(contagens.get(faixa)||0)+1);
   }
   renderLegendaMapa(contagens);
   aplicarDestaquesSvg();
   if(el('dgMapaTitulo'))el('dgMapaTitulo').textContent='Mapa de impacto fiscal · '+nomeRecorte+' ('+anoAtivo+')';
   if(el('dgMapaSub'))el('dgMapaSub').textContent=rotuloCenarioDg()+' · '+metricaLabel(metricaAtiva);
   area.querySelectorAll('.dg-year-pill').forEach(b=>b.classList.toggle('is-active',Number(b.dataset.dgYr)===anoAtivo));
   renderKpisRecorte(rows,j,anoAtivo);
   renderRankingTop10(rows,j,anoAtivo,comUF);
   renderInspetor();
   info.textContent=faixaIsolada!=null
    ?'Faixa isolada no mapa. Clique em "Mostrar todas" na legenda para restaurar a visualização completa.'
    :'Passe o cursor para inspecionar ou clique em qualquer município para abrir os detalhes.';
  }

  function ajustarVista(){
   if(!vista)return;
   const [l,t,w,h]=vista,nw=w/zoom,nh=h/zoom;
   svg.setAttribute('viewBox',[l+(w-nw)/2,t+(h-nh)/2,nw,nh].join(' '));
  }

  let renderSeq=0;
  async function desenhar(){
   const seq=++renderSeq;
   if(ufs.some(u=>!malhas.has(u)))status.textContent='Carregando geometrias do mapa…';
   const listas=await Promise.all(ufs.map(carregarMalha));
   if(seq!==renderSeq||!area.isConnected)return;
   formas=listas.flat().filter(f=>!codigos||codigos.has(Number(f.codigo)));
   if(!formas.length){status.textContent='Este recorte está sem geometrias disponíveis.';return;}
   const escalaX=100*Math.cos(14*Math.PI/180),escalaY=100;
   let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;
   const svgNS='http://www.w3.org/2000/svg',fragmento=document.createDocumentFragment();
   for(const f of formas){
    const partes=f.polygons.flatMap(p=>p.map(anel=>anel.map(([lon,lat],i)=>{
     const x=lon*escalaX,y=-lat*escalaY;
     l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
     return (i?'L':'M')+x.toFixed(2)+' '+y.toFixed(2);
    }).join('')+'Z'));
    const path=document.createElementNS(svgNS,'path');
    path.dataset.codigo=f.codigo;
    path.setAttribute('d',partes.join(''));
    path.setAttribute('fill-rule','evenodd');
    fragmento.append(path);
   }
   svg.replaceChildren(fragmento);
   const margem=Math.max(r-l,b-t)*.025;
   vistaInicial=[l-margem,t-margem,r-l+2*margem,b-t+2*margem];
   vista=vistaInicial.slice();
   ajustarVista();
   svg.removeAttribute('hidden');
   colorir();
   const exibidos=new Set(formas.map(f=>f.codigo));
   const faltam=rows.filter(r=>!exibidos.has(String(r.p.codigo))).length;
   status.textContent=faltam?'Cobertura cartográfica parcial · '+inteiro(faltam)+' município(s) sem geometria.':'';
  }

  function selecionarMunicipioMapa(codigo){
   const cod=String(codigo);
   if(cod==='5300108'){abrirDF();return;}
   if(!porCodigo.has(cod))return;
   codigoInspecionado=codigoInspecionado===cod?null:cod;
   renderInspetor();
   aplicarDestaquesSvg();
  }

  area.querySelectorAll('.dg-year-pill').forEach(btn=>{
   btn.onclick=()=>{
    pararAnimacao();
    anoAtivo=Number(btn.dataset.dgYr);
    if(seletorAno)seletorAno.value=String(anoAtivo);
    colorir();
   };
  });

  el('dgBtnPlay')?.addEventListener('click',()=>{
   const btn=el('dgBtnPlay');
   if(timerPlay){pararAnimacao();return;}
   if(btn){btn.setAttribute('aria-pressed','true');btn.textContent='⏸ Pausar';}
   let idx=anosDiagnostico.indexOf(anoAtivo);
   if(idx>=anosDiagnostico.length-1){idx=0;anoAtivo=anosDiagnostico[0];colorir();}
   timerPlay=setInterval(()=>{
    idx++;
    if(idx>=anosDiagnostico.length){pararAnimacao();return;}
    anoAtivo=anosDiagnostico[idx];
    if(seletorAno)seletorAno.value=String(anoAtivo);
    colorir();
   },1100);
  });

  legHost?.addEventListener('click',ev=>{
   if(ev.target.closest('#dgResetLeg')){
    faixaIsolada=null;
    colorir();
    return;
   }
   const b=ev.target.closest('[data-dg-leg-faixa]');
   if(!b)return;
   const f=Number(b.dataset.dgLegFaixa);
   faixaIsolada=faixaIsolada===f?null:f;
   colorir();
  });

  area.querySelectorAll('[data-dg-zoom]').forEach(botao=>botao.onclick=()=>{
   const passo=Number(botao.dataset.dgZoom);
   zoom=passo?Math.max(1,Math.min(8,zoom*1.4**passo)):1;
   if(zoom===1&&vistaInicial)vista=vistaInicial.slice();
   ajustarVista();
  });

  svg.addEventListener('wheel',evento=>{
   if(!vista||!evento.deltaY||Math.abs(evento.deltaX)>Math.abs(evento.deltaY))return;
   const proximo=Math.max(1,Math.min(8,zoom*1.16**(-Math.sign(evento.deltaY))));
   if(proximo===zoom)return;
   evento.preventDefault();
   const tela=svg.getScreenCTM();
   const cursor=new DOMPoint(evento.clientX,evento.clientY);
   const antes=tela?cursor.matrixTransform(tela.inverse()):null;
   zoom=proximo;
   if(zoom===1)vista=vistaInicial.slice();
   ajustarVista();
   if(!antes||zoom===1)return;
   const novaTela=svg.getScreenCTM();
   if(!novaTela)return;
   const depois=cursor.matrixTransform(novaTela.inverse());
   vista[0]+=antes.x-depois.x;
   vista[1]+=antes.y-depois.y;
   ajustarVista();
  },{passive:false});

  let arrasto,moveu=false;
  svg.onpointerover=evento=>{if(!evento.buttons)mostrarDica(evento);};
  svg.onpointerdown=evento=>{
   moveu=false;
   if(evento.pointerType==='touch')mostrarDica(evento);
   if(zoom<=1||evento.button!==0||!vista)return;
   arrasto={x:evento.clientX,y:evento.clientY,l:vista[0],t:vista[1]};
  };
  svg.onpointermove=evento=>{
   if(!arrasto||!evento.buttons){arrasto=null;mostrarDica(evento);return;}
   if(Math.abs(evento.clientX-arrasto.x)>3||Math.abs(evento.clientY-arrasto.y)>3)moveu=true;
   fecharDica();
   const caixa=svg.getBoundingClientRect(),fator=Math.max(vista[2]/caixa.width,vista[3]/caixa.height)/zoom;
   vista[0]=arrasto.l-(evento.clientX-arrasto.x)*fator;
   vista[1]=arrasto.t-(evento.clientY-arrasto.y)*fator;
   ajustarVista();
  };
  svg.onpointerup=()=>{arrasto=null;};
  svg.onpointerleave=()=>{arrasto=null;fecharDica();};
  svg.onclick=evento=>{
   if(moveu)return;
   const cod=evento.target.dataset.codigo;
   if(cod)selecionarMunicipioMapa(cod);
  };

  desenhar();
  return {colorir,selecionarMunicipioMapa};
 }

 saida.onclick=evento=>{
  const btnVoltar=evento.target.closest('#dgVoltarMapa');
  if(btnVoltar){
   if(uf.value==='DF'){uf.value='';normalizarEscopo();}
   else{mun.value='';}
   atualizar();
   return;
  }
  const btnMain=evento.target.closest('[data-dg-set-main]');
  if(btnMain){
   selecionarNoPainelPrincipal(btnMain.dataset.dgSetMain);
   return;
  }
  const btnFicha=evento.target.closest('[data-dg-open-ficha]');
  if(btnFicha){
   const alvo=perfilPorCodigo.get(Number(btnFicha.dataset.dgOpenFicha));
   if(alvo){
    uf.value=alvo.uf;
    normalizarEscopo();
    mun.value=String(alvo.codigo);
    atualizar();
   }
   return;
  }
  const rowPick=evento.target.closest('[data-dg-pick]');
  if(rowPick&&ultimoMapaCtrl){
   codigoInspecionado=null;
   ultimoMapaCtrl.selecionarMunicipioMapa(rowPick.dataset.dgPick);
   el('dgInspetor')?.scrollIntoView({behavior:'smooth',block:'nearest'});
   return;
  }
  const controle=evento.target.closest('button[data-dg-faixa]');
  if(!controle||!recorteAtual)return;
  ocultarDica();
  const {dgAno,dgFaixa}=controle.dataset,j=Number(dgAno),faixa=Number(dgFaixa);
  const ano=anosDiagnostico[j],rotuloFaixa=cabGanhos[faixa+1];
  const metDiv=metricaDivergente();
  const lista=recorteAtual.rows.flatMap(r=>{
   const {faixas,variacao}=classificar(r,j,metDiv);
   if(!faixas.includes(faixa))return [];
   const nome=recorteAtual.comUF?rotulo(r.p):r.p.nome;
   return [{nome,chave:normalizarBusca(nome),variacao,rec:r.atual[j],pc:r.perCapita[j]}];
  });
  lista.sort((a,b)=>(b.variacao??-Infinity)-(a.variacao??-Infinity)||a.nome.localeCompare(b.nome,'pt-BR'));
  modalLinhasCache=lista;
  el('dgListaTitulo').textContent=recorteAtual.nome+' · '+ano+' · '+rotuloFaixa;
  if(el('dgListaSub'))el('dgListaSub').textContent=inteiro(lista.length)+(lista.length===1?' município':' municípios')+' · '+metricaLabel(metDiv);
  if(listaBusca)listaBusca.value='';
  renderModalLista('');
  el('dgLista').showModal();
 };

 function atualizar(){
  pararAnimacao();
  if(el('diagnostico').hidden)return;
  preparar();
  sincronizarSeletorCenario();
  if(btnUfAtiva)btnUfAtiva.textContent='Ver UF ativa ('+ufAtiva()+')';
  el('dgCadastro').hidden=ass.disabled||ass.value!=='outra';
  const titulo=el('dgTitulo');
  faixaIsolada=null;
  ultimoMapaCtrl=null;

  if(!el('dgCadastro').hidden){
   titulo.textContent='Análise Geográfica · '+nacional2026.ufs[uf.value];
   if(metricaWrap)metricaWrap.hidden=true;
   if(btnCsv)btnCsv.disabled=true;
   saida.innerHTML='';
   return;
  }
  if(uf.value==='DF'){
   titulo.textContent='Análise Geográfica · Distrito Federal';
   if(metricaWrap)metricaWrap.hidden=true;
   if(btnCsv)btnCsv.disabled=true;
   saida.innerHTML=fichaDF();
   return;
  }
  if(mun.value){
   const registro=registros.find(r=>r.p.codigo===Number(mun.value));
   titulo.textContent='Análise Geográfica · '+registro.p.nome+' - '+registro.p.uf;
   if(metricaWrap)metricaWrap.hidden=true;
   if(btnCsv)btnCsv.disabled=false;
   recorteAtual={rows:[registro],nome:registro.p.nome+' - '+registro.p.uf,comUF:false};
   saida.innerHTML=individual(registro);
   return;
  }

  if(metricaWrap)metricaWrap.hidden=false;
  if(btnCsv)btnCsv.disabled=false;
  const associacao=ass.disabled||ass.value===''?null:opcoes[Number(ass.value)];
  const codigos=associacao?new Set(associacao.ids):null;
  const ufs=ufsDoRecorte(),territorio=new Set(ufs);
  const regiao=uf.value?null:regiaoSelecionada();
  const rows=registros.filter(r=>codigos?codigos.has(r.p.codigo):territorio.has(r.p.uf));
  const nome=associacao?.nome??(regiao?.nome??(uf.value?nacional2026.ufs[uf.value]:'Brasil'));
  const comUF=associacao?Boolean(associacao.ufs):ufs.length>1;
  const fonte=associacao?(associacao.url?' <a target="_blank" rel="noopener noreferrer" href="'+escapeHTML(associacao.url)+'">Fonte da composição</a>':''):'';
  const membros=associacao?'<details style="margin:0 0 12px"><summary>Composição e fonte · '+rows.length+' municípios</summary><p>'+escapeHTML(associacao.fonte)+'.'+fonte+'</p><p>'+rows.map(r=>r.p.nome).sort((a,b)=>a.localeCompare(b,'pt-BR')).map(escapeHTML).join(', ')+'.</p></details>':'';
  const ufsMapa=associacao?[...new Set(rows.map(r=>r.p.uf))]:ufs;
  const composicao=regiao&&!associacao?'<p style="font-size:.86rem;color:#526775;margin:0 0 10px">Unidades da Federação: '+escapeHTML(ufs.map(u=>nacional2026.ufs[u]??'Distrito Federal').join(', '))+'.</p>':'';
  const linkDF=ufsMapa.includes('DF')?'<p style="margin:0 0 12px"><button type="button" id="dgAbrirDF" class="dg-act-btn">Consultar projeção detalhada do Distrito Federal</button></p>':'';

  if(codigoInspecionado&&!rows.some(r=>String(r.p.codigo)===codigoInspecionado))codigoInspecionado=null;
  recorteAtual={rows,nome,comUF};
  titulo.textContent='Análise Geográfica · '+nome;
  saida.innerHTML=
   '<div id="dgKpiStrip" class="dg-kpi-strip" aria-live="polite"></div>'+
   quadroMapa(nome,ufsMapa)+
   composicao+membros+linkDF+
   '<div id="dgRankingHost"></div>'+
   '<div id="dgColetivoHost">'+coletivo(rows,nome)+'</div>';

  if(linkDF)el('dgAbrirDF').onclick=abrirDF;
  ultimoMapaCtrl=mapaMunicipal(rows,ufsMapa,codigos,nome,comUF);
 }

 abrangencia.onchange=()=>{uf.value='';normalizarEscopo();atualizar();};
 uf.onchange=()=>{
  if(uf.value&&regiaoSelecionada()&&!regiaoSelecionada().ufs.includes(uf.value))abrangencia.value='';
  normalizarEscopo();
  atualizar();
 };
 mun.onchange=()=>{ass.value='';atualizar();};
 ass.onchange=()=>{mun.value='';el('dgCadAviso').textContent='';atualizar();};

 btnUfAtiva?.addEventListener('click',()=>{
  abrangencia.value='';
  uf.value=ufAtiva();
  normalizarEscopo();
  atualizar();
 });
 btnLimpar?.addEventListener('click',()=>{
  abrangencia.value='';
  uf.value='';
  normalizarEscopo();
  atualizar();
 });

 metricaSeg?.addEventListener('click',ev=>{
  const b=ev.target.closest('button[data-dg-met]');
  if(!b)return;
  const nova=b.dataset.dgMet;
  if(!nova||nova===metricaAtiva)return;
  pararAnimacao();
  metricaAtiva=nova;
  faixaIsolada=null;
  metricaSeg.querySelectorAll('button[data-dg-met]').forEach(btn=>{
   const on=btn===b;
   btn.classList.toggle('is-active',on);
   btn.setAttribute('aria-pressed',String(on));
  });
  if(ultimoMapaCtrl&&recorteAtual){
   ultimoMapaCtrl.colorir();
   const colHost=el('dgColetivoHost');
   if(colHost)colHost.innerHTML=coletivo(recorteAtual.rows,recorteAtual.nome);
  }else{
   atualizar();
  }
 });

 catBar?.addEventListener('click',ev=>{
  const b=ev.target.closest('button[data-dg-cat]');
  if(!b)return;
  const cat=b.dataset.dgCat;
  if(cat!=='base'&&cat!=='projetado')return;
  pararAnimacao();
  if(window.hfProjApi?.setCategoria){
   window.hfProjApi.setCategoria(cat);
  }
  sincronizarSeletorCenario();
 });

 btnCsv?.addEventListener('click',()=>{
  if(!recorteAtual?.rows?.length)return;
  const j=anosDiagnostico.indexOf(anoAtivo);
  const n=anosDiagnostico.length;
  const unid=unidadeDaSerie(model.cenario);
  const cenNome=rotuloCenarioDg();
  const cab=[
   'Código IBGE','UF','Município','Cenário','População 2026','População '+anoAtivo,'PIB 2023 (R$ mi)',
   'Receita Base 2028 (R$ mi '+unid+')','Receita '+anoAtivo+' (R$ mi '+unid+')','Receita Per Capita '+anoAtivo+' (R$/hab)',
   'Variação vs. Sem Reforma '+anoAtivo+' (%)',
   'Part. UF 2028 (%)','Part. UF '+anoAtivo+' (%)','Variação Part. UF vs. 2028 (%)',
   'Part. Brasil 2028 (%)','Part. Brasil '+anoAtivo+' (%)','Variação Part. Brasil vs. 2028 (%)'
  ];
  const linhas=recorteAtual.rows.map(r=>{
   const e=estados.get(r.p.uf);
   const pUf28=e?.[n]>0?100*r.base28/e[n]:null;
   const pUfAno=e?.[j]>0?100*r.atual[j]/e[j]:null;
   const vUf=pUf28>0&&pUfAno!=null?100*(pUfAno/pUf28-1):null;
   const pBr28=brasil[n]>0?100*r.base28/brasil[n]:null;
   const pBrAno=brasil[j]>0?100*r.atual[j]/brasil[j]:null;
   const vBr=pBr28>0&&pBrAno!=null?100*(pBrAno/pBr28-1):null;
   const vsSem=r.semReforma[j]>0?100*(r.atual[j]/r.semReforma[j]-1):null;
   return [
    r.p.codigo,r.p.uf,r.p.nome,cenNome,Math.round(r.pop||0),Math.round(r.pops[j]||0),
    r.pib!=null?r.pib/1e6:'',r.base28??'',r.atual[j]??'',r.perCapita[j]??'',
    vsSem??'',pUf28??'',pUfAno??'',vUf??'',pBr28??'',pBrAno??'',vBr??''
   ];
  });
  const slug=asci(recorteAtual.nome).replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'')||'recorte';
  const cenSlug=(model?.cenario?.categoria||hfProjState.categoria)==='base'?'base':'projetado';
  csv('analise_geografica_'+slug+'_'+cenSlug+'_'+anoAtivo+'_vs_2028',cab,linhas);
 });

 el('dgCadCancelar')?.addEventListener('click',()=>{
  ass.value='';
  el('dgCadAviso').textContent='';
  atualizar();
 });
 el('dgCadAplicar').onclick=()=>{
  const nome=el('dgCadNome').value.trim(),fonte=el('dgCadFonte').value.trim(),aviso=el('dgCadAviso');
  const itens=el('dgCadCidades').value.split(/[;\n]+/).map(s=>s.trim()).filter(Boolean);
  if(!nome||!fonte||!itens.length){aviso.textContent='Informe nome, fonte e municípios.';return;}
  const locais=perfisPorUF.get(uf.value),ids=new Set();
  for(const item of itens){
   const termo=normalizarBusca(item);
   const cidade=locais.find(p=>String(p.codigo)===termo||normalizarBusca(p.nome)===termo);
   if(!cidade){aviso.textContent='Revise o município “'+item+'” na UF '+uf.value+'.';return;}
   ids.add(cidade.codigo);
  }
  const a={nome,fonte:'Composição informada nesta sessão · '+fonte,ids:[...ids]};
  if(!cadastro.has(uf.value))cadastro.set(uf.value,[]);
  cadastro.get(uf.value).push(a);normalizarEscopo();
  ass.value=String(opcoes.findIndex(opcao=>opcao.ids===a.ids));
  el('dgCadNome').value=el('dgCadFonte').value=el('dgCadCidades').value='';
  atualizar();
 };

 normalizarEscopo();
 return {atualizar};
}
const diagnostico=criarDiagnostico();
const primeiroAnoFiscalExibido=2019;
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
  const fechamentoRcl=semHospitalBC
   ?fechamentoSemHospitalBC(historico[2025]?.rcl,registros.segundo,ipca2026)
   :projetarRclFechamento(historico[2025]?.rcl,registros.segundo,ipca2026);
  function dtpHistorica(ano){
   const valor=historico[ano]?.executivo;
   const deducao=semHospitalBC&&ano>=2019&&ano<=2025?empenhadoHospitalBC(ano):0;
   return finito(valor)&&finito(deducao)?emMilhoes(valor-deducao,ano):null;
  }
  const anoBaseDtp=semHospitalBC?2019:2015;
  const baseDtp=dtpHistorica(anoBaseDtp);
  const fechamentoDtp=projetarDtpFechamento(historico,registros.segundo,ipca2026,fatorDtp);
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
   ['dtp','Despesa Total com Pessoal do Executivo','#B84A27'],
   ['rclSemReforma','RCL sem reforma','#526775'],
   ['rclComReforma','RCL com reforma','#007F73']
  ],
  eixo:v=>nf(v,0),valor:v=>'R$ '+nf(v)+' mi',escalaMinima:1
 };
 const graficoLRF={
  legenda:'fpLegendaLRF',titulo:'Evolução do índice da LRF com e sem reforma',
  series:[
   ['lrfSemReforma','Sem reforma','#526775'],
   ['lrfComReforma','Com reforma','#007F73']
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
  series:[['sem','Sem reforma · ICMS integral','#526775'],['com','Com reforma · ICMS e IBS','#007F73']]
 };
 const faixasLrf=[
  ['Abaixo do alerta','#EBF5F0'],
  ['Faixa de alerta','#FFF4D9'],
  ['Faixa prudencial','#FBE7CD'],
  ['Limite máximo atingido','#F8E4E7']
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
  let svg='<svg viewBox="0 0 920 380" role="group" aria-label="'+config.titulo+' de '+primeiro+' a '+ultimo+'"><g font-family="Rawline, Raleway, system-ui, sans-serif" fill="'+(lrf?'#48606E':'#36525c')+'" font-size="12">';
  const divisao=x(2025.5);
  if(lrf){
   const bordas=[min,...limites.map(([valor])=>valor).reverse(),max];
   for(const [i,[,cor]] of faixasLrf.entries()){
    const inicio=bordas[i],fim=bordas[i+1];
    svg+='<rect x="'+left+'" y="'+y(fim)+'" width="'+(right-left)+'" height="'+(y(inicio)-y(fim))+'" fill="'+cor+'"/>';
   }
  }
  if(!lrf)svg+='<rect x="'+divisao+'" y="32" width="'+(right-divisao)+'" height="'+(bottom-32)+'" fill="#F6F7F8"/>';
  svg+='<text x="'+left+'" y="23" font-weight="650">Realizado</text><text x="'+(divisao+12)+'" y="23" font-weight="650">Projeção</text>';
  for(let v=min;v<=max+passo*.001;v+=passo)svg+='<path d="M'+left+' '+y(v)+'H'+right+'" stroke="'+(lrf?'#CDD8E0':'#d8e3e4')+'"/><text text-anchor="end" x="'+(left-8)+'" y="'+(y(v)+4)+'">'+config.eixo(v,passo)+'</text>';
  for(const a of [primeiro,2025,2030,2035,2040,ultimo])svg+='<text text-anchor="middle" x="'+x(a)+'" y="365">'+a+'</text>';
  svg+='<path d="M'+divisao+' 32V'+bottom+'" stroke="#8ba6ae" stroke-dasharray="4 4"/>';
  if(config===graficoValores){
   svg+='<text x="'+right+'" y="23" text-anchor="end">R$ milhões de dezembro de 2026</text>';
  }
  if(config===graficoFundeb){
   const transicaoX=x(2029);
   svg+='<path d="M'+transicaoX+' 45V'+bottom+'" stroke="#789299" stroke-dasharray="2 4"/><text x="'+(transicaoX+5)+'" y="44">Transição · 2029</text>';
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
     '" stroke="#5e747d" stroke-opacity=".46" stroke-dasharray="5 4"/>'+
     '<path d="M'+right+' '+linha+'L'+(right+13)+' '+rotulo+'" stroke="#5e747d" stroke-opacity=".55"/>'+
     '<text x="'+(right+18)+'" y="'+(rotulo+4)+'" fill="'+(lrf?(valor===.54?'#B8434F':'#A65E09'):'#4b626d')+'">'+texto+'</text></g>';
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
  svg+='<line data-fp-cursor y1="'+top+'" y2="'+bottom+'" stroke="'+(lrf?'#48606E':'#627981')+'" stroke-dasharray="3 3" visibility="hidden"/>';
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
   const integral=converter(r.y<=2027?r.icms:r.icmsIntegral);
   const sem=integral==null?null:aliquotaFundeb*integral;
   const com=finito(r.fundeb)?-r.fundeb*fator:null;
   const diferenca=com==null||sem==null?null:r.y<=2026?0:com-sem;
   const historica=v=>r.y<2029?0:parcela(finito(v)?v*modelo.cotaHist:null);
   return {ano:r.y,integral,sem,icms:parcela(r.icms),ibs:r.y<2027?0:parcela(r.cotaEstadual),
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
  parcial:'RGF de 2026, corte parcial',
  historico:'Tendência dos fechamentos 2024–2025',
  msc:'Empenhos da MSC',
  ausente:'Dados insuficientes'
 };
 let linhasNacionaisDtp=[];
 function exibirComparacaoDtp(codigo){
  const real={...model.cenario,modo:'real'};
  const correcao2019=fatorMonetario(2019,real),ipca=fatorMonetario(2025,real);
  const origens={oficial:0,parcial:0,historico:0,msc:0,ausente:0};
  const inteiro=new Intl.NumberFormat('pt-BR');
  const n=v=>inteiro.format(v);
  linhasNacionaisDtp=[];
  for(const [id,perfil] of perfilPorCodigo){
   const dados=restaurar(id),historico=dados.terceiro;
   const d19=historico[2019]?.executivo*correcao2019;
   const empenhado25=totalEmpenhos(dados.msc[2025]),empenhado26=totalEmpenhos(dados.msc[2026]);
   const fatorMsc=empenhado25>0&&empenhado26!=null?empenhado26/(empenhado25*ipca):null;
   const fechamento=projetarDtpFechamento(historico,dados.segundo,ipca,fatorMsc);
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
   for(const [i,fracao] of [0,.25,.5,.75,1].entries()){
    const rotulo=document.createElement('span');
    rotulo.textContent=['Menores taxas','25º percentil','Mediana','75º percentil','Maiores taxas'][i];
    if(i>0&&i<4){
     const taxa=document.createElement('strong');
     taxa.textContent=pct(quantil(fracao))+' a.a.';
     rotulo.append(taxa);
    }
    escala.append(rotulo);
   }
   const legenda=document.createElement('p');
   legenda.textContent='Cada faixa representa 25% dos municípios, ordenados da menor à maior taxa.';
   grafico.append(faixa,escala,legenda);
  }
  if(el('fpDtpNacionalCobertura'))el('fpDtpNacionalCobertura').textContent='';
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
  if(!fpNacionalCarregado)await garantirFpNacional();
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
   semHospitalBC,
   estagio:'DTP Executivo · RGF',
   origem:'RCL x Pessoal',
   temDados:porAno.size>0
  };
 }
 return {atualizar:preparar,suspender,obterSeriePessoalRcl};
}
const equilibrioFiscal=criarEquilibrioFiscal();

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
 const COR_LIQUIDO = '#007F73';
 const COR_FUNDEB = '#D9784E';
 const COR_DEDUCAO = '#B84A27';
 const COR_BRUTO = '#102C3A';
 const COR_RC = '#3E6375';
 const COR_FOLHA = '#102C3A';

 // 13 contas de Receitas Brutas Realizadas
 const CONTAS_BRUTAS = [
  { cod: '1.1.1.2.50.0.0', norm: '11125000', grupo: 'propria', curta: 'IPTU',                  cor: '#007F73', descPadrao: 'IPTU (Imposto sobre a Propriedade Predial e Territorial Urbana)' },
  { cod: '1.1.1.2.53.0.0', norm: '11125300', grupo: 'propria', curta: 'ITBI',                  cor: '#2F9E92', descPadrao: 'ITBI (Transmissão "Inter Vivos" de Bens Imóveis)' },
  { cod: '1.1.1.3.00.0.0', norm: '11130000', grupo: 'propria', curta: 'IRRF',                  cor: '#3E6375', descPadrao: 'Impostos sobre a Renda e Proventos (IRRF)' },
  { cod: '1.1.1.4.51.0.0', norm: '11145100', grupo: 'propria', curta: 'ISS',                   cor: '#00685E', descPadrao: 'ISS (Imposto sobre Serviços de Qualquer Natureza)' },
  { cod: '1.1.2.0.00.0.0', norm: '11200000', grupo: 'propria', curta: 'Taxas',                 cor: '#48606E', descPadrao: 'Taxas' },
  { cod: '1.1.3.0.00.0.0', norm: '11300000', grupo: 'propria', curta: 'Contrib. Melhoria',     cor: '#6E95A4', descPadrao: 'Contribuição de Melhoria' },
  { cod: '1.4.0.0.00.0.0', norm: '14000000', grupo: 'propria', curta: 'Rec. Agropecuária',     cor: '#5CA9A0', descPadrao: 'Receita Agropecuária' },
  { cod: '1.7.1.1.51.0.0', norm: '17115100', grupo: 'transf',  curta: 'FPM',                   cor: '#D9784E', descPadrao: 'Cota-Parte do FPM' },
  { cod: '1.7.1.1.52.0.0', norm: '17115200', grupo: 'transf',  curta: 'ITR',                   cor: '#C25934', descPadrao: 'Cota-Parte do ITR' },
  { cod: '1.7.1.1.56.0.0', norm: '17115600', grupo: 'transf',  curta: 'Transf. União (LC 176)',cor: '#477688', descPadrao: 'Transferências da União (1.7.1.1.56.0.0)' },
  { cod: '1.7.2.1.50.0.0', norm: '17215000', grupo: 'transf',  curta: 'ICMS',                  cor: '#B84A27', descPadrao: 'Cota-Parte do ICMS' },
  { cod: '1.7.2.1.51.0.0', norm: '17215100', grupo: 'transf',  curta: 'IPVA',                  cor: '#D9784E', descPadrao: 'Cota-Parte do IPVA' },
  { cod: '1.7.2.1.52.0.0', norm: '17215200', grupo: 'transf',  curta: 'IPI-Exportação',        cor: '#64748B', descPadrao: 'Cota-Parte do IPI-Exportação' }
 ];

 // 4 novas receitas da Reforma Tributária adicionadas a partir de 2027 (Aba Projeção · Valores Anuais)
 const CONTAS_IBS = [
  { cod: 'Reforma · Transição', norm: 'ibs_hist', grupo: 'ibs', curta: 'Fundo de Transição',  cor: '#0F766E', projCampo: 'hist',         descPadrao: 'Fundo de Transição (Aba Projeção · Valores Anuais · 2027+)' },
  { cod: 'Reforma · IBS Mun.',  norm: 'ibs_mun',  grupo: 'ibs', curta: 'IBS Municipal',       cor: '#1B5E78', projCampo: 'ibsMunicipal', descPadrao: 'IBS Municipal (Aba Projeção · Valores Anuais · 2027+)' },
  { cod: 'Reforma · Cota Est.', norm: 'ibs_est',  grupo: 'ibs', curta: 'Cota-Parte IBS Est.', cor: '#36586B', projCampo: 'cotaEstadual', descPadrao: 'Cota-Parte do IBS Estadual (Aba Projeção · Valores Anuais · 2027+)' },
  { cod: 'Reforma · Seguro',    norm: 'ibs_pay',  grupo: 'ibs', curta: 'Seguro Receita',      cor: '#B84A27', projCampo: 'pay',          descPadrao: 'Seguro Receita (Aba Projeção · Valores Anuais · 2027+)' }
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
 let ultimaSerieNominal = [];
 let ultimaSerie = [];
 let ultimaSerieEmp2050 = [];
 let ultimaSerieEvo = [];
 let ultimaInfoProjReal = new Map();
 let ultimoCagrDtp = null;
 let ultimoDescPorNorm = new Map();
 let ultimoModoValor = 'real';
 let evoPresetAtivo = 'top5';
 let evoSelecionadas = new Set();
 let evoContaIndividual = CONTAS_EVO[0].norm;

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
  const recNac = Number.isFinite(campoNac) ? campoNac : (Number.isFinite(model?.cenario?.receitaNacional) && model.cenario.categoria !== 'base' ? model.cenario.receitaNacional : 3.12);
  return { ...(model?.cenario || {}), categoria: 'projetado', ipca: ipcaLongo, receitaNacional: recNac };
 }

 function popularSeletorIndividual(descPorNorm){
  const sel = el('fpRlEvoSelectConta');
  if (!sel) return;
  const atual = sel.value || evoContaIndividual;
  sel.innerHTML = CONTAS_EVO.map(c => {
   const desc = descPorNorm?.get(c.norm) || c.descPadrao;
   return '<option value="' + c.norm + '">' + escapeHTML(c.cod + ' · ' + c.curta + ' — ' + desc) + '</option>';
  }).join('');
  if (CONTAS_EVO.some(c => c.norm === atual)) sel.value = atual;
  else sel.value = CONTAS_EVO[0].norm;
  evoContaIndividual = sel.value;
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
     fundebPorNorm: new Map(),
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

   const receitaBruta = propriasBrutas + transfBrutas;
   const totalDeducoes = totalFundeb + totalOutraDed;
   const pilha1Livre = receitaBruta - totalDeducoes;
   const rcLiquida = b.rcBruta.val > 0 ? Math.max(0, b.rcBruta.val - b.rcFundeb - b.rcOutraDed.val) : null;

   if (receitaBruta > 0 || totalFundeb > 0 || totalOutraDed > 0){
    serieNominal.push({
     ano,
     propriasBrutas,
     transfBrutas,
     receitaBruta,
     outrasDeducoes: totalOutraDed,
     pilha2Fundeb: totalFundeb,
     totalDeducoes,
     pilha1Livre,
     rcNom: rcLiquida,
     rcBrutaNom: b.rcBruta.val > 0 ? b.rcBruta.val : null,
     detalheBruta,
     detalheFundeb,
     detalheOutraDed
    });
   }
  }
  return { serieNominal, descPorNorm };
 }

 async function carregarSerieMunicipioSupabase(codigo){
  if (cacheMunicipio.has(codigo)) return cacheMunicipio.get(codigo);
  if (promessaMunicipio.has(codigo)) return promessaMunicipio.get(codigo);
  const prom = (async () => {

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
    const res = {
     ...agregarLinhasPorAno(entradas, dims.descPorNorm),
     origem: 'SICONFI/STN (2019–2025)'
    };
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
  const res = {
   ...agregarLinhasPorAno(entradas, descPorNorm),
   origem: 'SICONFI/STN (2019–2025)'
  };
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
 function construirSerieEvolucaoProjetada(serieNominal, modoValor, horizFim){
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
   infoProjReal.set(c.norm, calcularRegraProjecaoRealPorConta(c.norm, serieRealHist, histPorAnoReal, cenInflProj, popMap, ultimoCagrDtp, anoMaxCalculo));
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

 function aplicarPresetSelecao(preset, serieEvo){
  evoPresetAtivo = preset;
  if (preset === 'top5'){
   const maxPorConta = CONTAS_EVO.map(c => {
    const mx = serieEvo.reduce((m, r) => Math.max(m, r.valores?.[c.norm] || 0), 0);
    return { norm: c.norm, v: mx };
   }).sort((a, b) => b.v - a.v);
   const top = maxPorConta.filter(x => x.v > 0).slice(0, 5);
   evoSelecionadas = new Set((top.length ? top : maxPorConta.slice(0, 5)).map(x => x.norm));
  } else if (preset === 'proprias'){
   evoSelecionadas = new Set(CONTAS_BRUTAS.filter(c => c.grupo === 'propria').map(c => c.norm));
  } else if (preset === 'transf'){
   evoSelecionadas = new Set(CONTAS_BRUTAS.filter(c => c.grupo === 'transf').map(c => c.norm));
  } else if (preset === 'ibs'){
   evoSelecionadas = new Set(CONTAS_IBS.map(c => c.norm));
  } else if (preset === 'todas'){
   evoSelecionadas = new Set(CONTAS_EVO.map(c => c.norm));
  } else if (preset === 'limpar'){
   evoSelecionadas = new Set();
  }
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

 // Constrói a série anual do 1º gráfico (2019–2025 realizados SICONFI + 2026–2050 projetados com regras legais do FUNDEB)
 function construirSerieEmpilhada2019_2050(serieHist, serieNominal, modoValor){
  const ANO_PROJ_FIM = 2050;
  // CF/88 art. 212-A, II c/c art. 159, I, "b" (22,5% no FUNDEB; adicionais de 1% jul/set/dez das alíneas d/e/f isentos -> 22,5 / 25,5)
  const FATOR_FPM_FUNDEB = 22.5 / 25.5;
  const aliq = typeof aliquotaFundeb === 'number' ? aliquotaFundeb : 0.20;
  const cotaHist = Number.isFinite(model?.cotaHist) ? model.cotaHist : 0;

  const { serieEvo } = construirSerieEvolucaoProjetada(serieNominal, modoValor, ANO_PROJ_FIM);
  const out = serieHist.map(r => ({
   ano: r.ano,
   projetado: false,
   pilha1Livre: r.pilha1Livre,
   pilha2Fundeb: r.pilha2Fundeb,
   receitaBruta: r.receitaBruta,
   outrasDeducoes: r.outrasDeducoes,
   fundebDetalhe: null
  }));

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

   // Regras legais do FUNDEB (2026–2050 · CF art. 212-A, II, Lei 14.113/2020, EC 132/2023 e LC 227/2026 arts. 125–128):
   // - 20% sobre FPM regular (22,5/25,5 do total), ITR, IPVA, IPI-Exportação, Cota ICMS (até 2032) e Cota-Parte IBS Estadual (2027+)
   // - 20% sobre a fração vinculada ao ICMS histórico (cotaHist) do Fundo de Transição e do Seguro Receita (2029+)
   // - 0% sobre tributos próprios (IPTU, ITBI, IRRF, ISS, Taxas, Contrib. Melhoria, Rec. Agropecuária), LC 176 e IBS Municipal
   const fFpm = aliq * FATOR_FPM_FUNDEB * vFpm;
   const fItr = aliq * vItr;
   const fIpva = aliq * vIpva;
   const fIpiExp = aliq * vIpiExp;
   const fIcms = aliq * vIcms;
   const fIbsEst = aliq * vIbsEst;
   const fTransicao = aliq * vIbsHist * cotaHist;
   const fSeguro = aliq * vIbsPay * cotaHist;

   const fundebTotal = fFpm + fItr + fIpva + fIpiExp + fIcms + fIbsEst + fTransicao + fSeguro;
   const receitaBruta = rEvo.totalAno || 0;
   const recursosLivres = Math.max(0, receitaBruta - fundebTotal);

   out.push({
    ano: rEvo.ano,
    projetado: true,
    pilha1Livre: recursosLivres,
    pilha2Fundeb: fundebTotal,
    receitaBruta,
    outrasDeducoes: 0,
    fundebDetalhe: {
     tradicionais: fFpm + fItr + fIpva + fIpiExp,
     icms: fIcms,
     ibsEst: fIbsEst,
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
   host.innerHTML = '<p role="status">Sem dados anuais suficientes para calcular a taxa de crescimento (2020–2050).</p>';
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
   { key: 'fundebTx', valKey: 'fundebVal', nome: 'Deduções FUNDEB',           cor: COR_FUNDEB,  w: 2.4 },
   { key: 'folhaTx',  valKey: 'folhaVal',  nome: 'Pessoal e Encargos',        cor: COR_FOLHA,   w: 2.5 }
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
  const anosRotuloX = new Set([2020, 2022, 2025, 2028, 2031, 2033, 2036, 2040, 2045, 2050]);
  const anosPontos = new Set([2020, 2025, 2033, 2040, 2050]);
  const tipoTaxaLbl = modoValor === 'real' ? 'real anual (dez/2026)' : 'nominal anual';
  const unidVal = modoValor === 'real' ? 'R$ mi (dez/2026)' : 'R$ mi nominais';

  if (el('fpRlEmpSub')){
   el('fpRlEmpSub').textContent = 'Taxa de crescimento ' + tipoTaxaLbl + ' (%) de Recursos Livres (líquido), Deduções FUNDEB e Pessoal e Encargos · 2020–2025 realizados e 2026–2050 projetados.';
  }

  let out = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Taxa de crescimento anual de Recursos Livres, Deduções FUNDEB e Pessoal e Encargos (2020 a 2050)">' +
   '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="transparent"/>';

  if (temProj){
   const xDiv = (xPos(idx2025) + xPos(idx2025 + 1)) / 2;
   out += '<rect x="' + xDiv.toFixed(1) + '" y="' + padT + '" width="' + (W - padR - xDiv).toFixed(1) + '" height="' + plotH + '" fill="#F6F7F8"/>';
   out += '<line x1="' + xDiv.toFixed(1) + '" x2="' + xDiv.toFixed(1) + '" y1="' + padT + '" y2="' + (padT + plotH) + '" stroke="#B8CBD4" stroke-dasharray="4 3"/>';
   out += '<text x="' + (padL + 6) + '" y="' + (padT + 13) + '" font-size="10" font-weight="700" fill="#526775">Realizado</text>';
   out += '<text x="' + (xDiv + 6).toFixed(1) + '" y="' + (padT + 13) + '" font-size="10" font-weight="700" fill="#007F73">Projeção (2026–2050)</text>';
  }

  // Marcos regulatórios discretos (2027 IBS e 2033 Fim ISS/ICMS) com respiro superior
  for (const [mAno, mLbl] of [[2027, '2027 · IBS'], [2033, '2033 · Fim ISS/ICMS']]){
   const jm = pontos.findIndex(p => p.ano === mAno);
   if (jm > 0 && jm < nAnos){
    const xm = xPos(jm);
    out += '<line x1="' + xm.toFixed(1) + '" x2="' + xm.toFixed(1) + '" y1="22" y2="' + (padT + plotH) + '" stroke="#D2DFE5" stroke-dasharray="2 3"/>';
    out += '<text x="' + xm.toFixed(1) + '" y="14" text-anchor="middle" font-size="9.5" font-weight="700" fill="#526775">' + mLbl + '</text>';
   }
  }

  const decY = passo < 1 ? 1 : 0;
  for (let v = minY; v <= maxY + passo * 0.001; v += passo){
   const yy = yPos(v);
   const isZero = Math.abs(v) < 1e-6;
   out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="' + (isZero ? '#94A3B8' : '#E7EFF2') + '" stroke-width="' + (isZero ? '1.3' : '1') + '"' + (isZero ? ' stroke-dasharray="4 3"' : '') + '/>';
   const lblY = isZero ? '0%' : ((v > 0 ? '+' : '−') + nf(Math.abs(v), decY) + '%');
   out += '<text x="' + (padL - 9) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end" font-size="12" font-weight="' + (isZero ? '700' : '500') + '" fill="' + (isZero ? '#334155' : '#64748B') + '">' + lblY + '</text>';
  }

  pontos.forEach((p, j) => {
   if (anosRotuloX.has(p.ano) || j === 0 || j === nAnos - 1){
    const isDest = p.ano === 2025 || j === nAnos - 1;
    out += '<text x="' + xPos(j).toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="12" font-weight="' + (isDest ? '700' : '600') + '" fill="' + (p.projetado ? '#00685E' : '#48606E') + '">' + p.ano + '</text>';
   }
  });

  out += '<line data-rl-tx-cursor y1="' + padT + '" y2="' + (padT + plotH) + '" stroke="#64748B" stroke-width="1.2" stroke-dasharray="3 3" visibility="hidden"/>';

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
    ? (' Pessoal e Encargos (mesma fórmula de RCL x Pessoal · ' + folhaInfo.estagio + '): realizado ' + folhaInfo.anoIni + '–' + folhaInfo.anoFim + ', 2026 via ' + folhaInfo.metodo26 + ' e 2027–2050 pela taxa real composta ' + anoBaseFolha + '–2026 de ' + cagrFolhaTxt + '.')
    : ' Pessoal e Encargos (fórmula RCL x Pessoal): sem dados de Despesa Total com Pessoal disponíveis para este município.';
   el('fpRlEmpNota').textContent = 'Taxa de crescimento ' + tipoTaxaLbl + ': variação percentual anual ((Valor do ano ÷ Valor do ano anterior) − 1) para Recursos Livres (líquido), Deduções FUNDEB e Pessoal e Encargos. Linha sólida: realizado (2020–2025); linha tracejada: projeção (2026–2050).' + folhaNota;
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
    const corTx = !Number.isFinite(tx) ? '#CBD5E1' : (tx >= 0 ? '#86DCC3' : '#F5B595');
    const dotStyle = s.cor === COR_FOLHA ? ('background:#FFFFFF;border:2px solid #86DCC3') : ('background:' + s.cor);
    const valTxt = Number.isFinite(val) ? (' <span style="color:#CBD5E1;font-weight:500">(R$ ' + nf(val) + ' mi)</span>') : '';
    return '<div><span><i style="' + dotStyle + '"></i>' + escapeHTML(s.nome) + '</span><b style="color:' + corTx + '">' + fmtTx(tx) + valTxt + '</b></div>';
   }).join('');

   const totP = Math.max(0, p.livreVal || 0) + Math.max(0, p.fundebVal || 0);
   const pctFolha = (Number.isFinite(p.folhaVal) && totP > 0) ? (p.folhaVal / totP) : null;
   const extraFolha = pctFolha != null
    ? '<div class="fp-rl-tip-sep" style="color:#E2EEF2;font-size:.75rem"><span>Folha / (Rec. Livres + FUNDEB)</span><b>' + pct(pctFolha, 1) + '</b></div>'
    : '';

   tip.innerHTML =
    '<strong>' + p.ano + ' (' + sit + ') · Var. ' + escapeHTML(modoValor === 'real' ? 'real' : 'nominal') + ' vs. ' + (p.ano - 1) + '</strong>' +
    linhasHtml +
    '<div style="color:#94A3B8;font-size:.72rem;margin-top:3px"><span>Valores entre parênteses</span><b>' + escapeHTML(unidVal) + '</b></div>' +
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

 function renderizarColunasEmpilhadas(containerId, serie, modoValor, folhaInfo = null){
  const host = el(containerId);
  if (!host) return;
  if (!serie || !serie.length){
   host.innerHTML = '<p role="status">Sem dados anuais (2019–2050) para exibir no gráfico.</p>';
   return;
  }

  const ehTaxa = Boolean(el('fpRlTaxaCresc')?.checked);
  sincronizarGrupoSeg('fpRlEmpModoSeg', 'rlEmpmode', ehTaxa ? 'taxa' : 'valores');
  if (el('fpRlFolhaToggleWrap')) el('fpRlFolhaToggleWrap').hidden = ehTaxa;
  if (el('fpRlFolhaStaticLeg')) el('fpRlFolhaStaticLeg').hidden = !ehTaxa;

  if (ehTaxa){
   renderizarLinhasTaxaCrescimento(containerId, serie, modoValor, folhaInfo);
   return;
  }

  if (el('fpRlEmpSub')){
   el('fpRlEmpSub').textContent = '2019–2025 realizados (SICONFI) · 2026–2050 projetados a partir das receitas brutas do gráfico abaixo e das regras legais do FUNDEB.';
  }

  const folhaMarcada = Boolean(el('fpRlMostrarFolha')?.checked);
  const mostrarFolha = Boolean(folhaMarcada && folhaInfo?.temDados);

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
  const anosRotuloX = new Set([2019, 2022, 2025, 2028, 2031, 2033, 2036, 2040, 2045, 2050]);
  const anosTopoVal = new Set([2019, 2025, 2033, 2040, 2050]);

  let defs = '<defs>';
  serie.forEach((r, j) => {
   const p1 = Math.max(0, r.pilha1Livre), p2 = Math.max(0, r.pilha2Fundeb);
   const cx = padL + stepX * (j + 0.5);
   const xBar = cx - barW / 2;
   const dClip = pathTopoArredondado(xBar, yPos(p1 + p2), yPos(0), barW, Math.min(5, barW / 3));
   defs += '<clipPath id="fpRlClip' + j + '"><path d="' + dClip + '"/></clipPath>';
  });
  defs += '</defs>';

  let out = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Recursos Ordinários mais FUNDEB versus Pessoal e Encargos (2019 a 2050)">' + defs +
   '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="transparent"/>';

  if (temProj){
   const xDiv = padL + stepX * (idx2025 + 1);
   out += '<rect x="' + xDiv.toFixed(1) + '" y="' + padT + '" width="' + (W - padR - xDiv).toFixed(1) + '" height="' + plotH + '" fill="#F6F7F8"/>';
   out += '<line x1="' + xDiv.toFixed(1) + '" x2="' + xDiv.toFixed(1) + '" y1="' + padT + '" y2="' + (padT + plotH) + '" stroke="#B8CBD4" stroke-dasharray="4 3"/>';
   out += '<text x="' + (padL + 6) + '" y="' + (padT + 13) + '" font-size="10" font-weight="700" fill="#526775">Realizado</text>';
   out += '<text x="' + (xDiv + 6).toFixed(1) + '" y="' + (padT + 13) + '" font-size="10" font-weight="700" fill="#007F73">Projeção (2026–2050)</text>';
  }

  // Marcos regulatórios discretos (2027 IBS e 2033 Fim ISS/ICMS) com respiro superior
  for (const [mAno, mLbl] of [[2027, '2027 · IBS'], [2033, '2033 · Fim ISS/ICMS']]){
   const jm = serie.findIndex(r => r.ano === mAno);
   if (jm > 0 && jm < nAnos){
    const xm = padL + stepX * (jm + 0.5);
    out += '<line x1="' + xm.toFixed(1) + '" x2="' + xm.toFixed(1) + '" y1="22" y2="' + (padT + plotH) + '" stroke="#D2DFE5" stroke-dasharray="2 3"/>';
    out += '<text x="' + xm.toFixed(1) + '" y="14" text-anchor="middle" font-size="9.5" font-weight="700" fill="#526775">' + mLbl + '</text>';
   }
  }

  for (let v = 0; v <= maxY + passo * 0.001; v += passo){
   const yy = yPos(v);
   const isZero = Math.abs(v) < 1e-6;
   out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="' + (isZero ? '#CBD7DD' : '#E7EFF2') + '" stroke-width="' + (isZero ? '1.2' : '1') + '"/>';
   const lblY = isZero ? '0' : (v >= 10000 ? (nf(v / 1000, 1) + ' bi') : nf(v, v >= 100 ? 0 : 1));
   out += '<text x="' + (padL - 9) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end" font-size="12" fill="#64748B">' + lblY + '</text>';
  }

  out += '<rect data-rl-band x="0" y="' + padT + '" width="' + Math.max(14, stepX - 3).toFixed(1) + '" height="' + plotH + '" rx="5" fill="#E3F4F1" fill-opacity="0.72" visibility="hidden"/>';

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
    out += '<text x="' + cx.toFixed(1) + '" y="' + Math.max(padT - 6, yTopP2 - 6).toFixed(1) + '" text-anchor="middle" font-size="10" font-weight="' + (isDest ? '700' : '600') + '" fill="' + (isDest ? '#102C3A' : '#334155') + '">' + totLbl + '</text>';
   }

   const mostrarAno = nAnos <= 10 || anosRotuloX.has(r.ano) || j === 0 || j === nAnos - 1;
   if (mostrarAno){
    const isDest = r.ano === 2025 || j === nAnos - 1;
    out += '<text x="' + cx.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="12" font-weight="' + (isDest ? '700' : '600') + '" fill="' + (r.projetado ? '#00685E' : '#48606E') + '">' + r.ano + '</text>';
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
    if (anosTopoVal.has(r.ano) || j === 0 || j === nAnos - 1){
     const cx = padL + stepX * (j + 0.5);
     out += '<circle cx="' + cx.toFixed(1) + '" cy="' + yPos(vf).toFixed(1) + '" r="3.2" fill="#FFFFFF" stroke="' + COR_FOLHA + '" stroke-width="2"/>';
    }
   });
   out += '<circle data-rl-folha-dot r="5.2" fill="' + COR_FOLHA + '" stroke="#FFFFFF" stroke-width="2.2" visibility="hidden"/>';
  }

  out += '<rect data-rl-hit x="' + padL + '" y="' + padT + '" width="' + plotW + '" height="' + plotH + '" fill="transparent" style="cursor:crosshair"/>';
  out += '</svg><div class="fp-tooltip" role="tooltip" hidden></div>';
  host.innerHTML = out;

  if (el('fpRlEmpNota')){
   const cotaHistPct = Number.isFinite(model?.cotaHist) ? pct(model.cotaHist, 1) : '—';
   let notaEmp = 'Regras do FUNDEB (2026–2050 · CF art. 212-A, II, Lei 14.113/2020, EC 132/2023 e LC 227/2026): retenção de 20% sobre FPM regular (22,5/25,5 da conta, excluídos os 3% adicionais de jul/set/dez), ITR, IPVA, IPI-Exportação, Cota-Parte ICMS (2026–2032), Cota-Parte do IBS Estadual (2027–2050) e sobre a parcela vinculada ao ICMS histórico (' + cotaHistPct + ') do Fundo de Transição e do Seguro Receita (2029–2050). Tributos próprios (IPTU, ITBI, IRRF, ISS, Taxas), LC 176 e IBS Municipal não sofrem dedução. Recursos Livres (2026–2050) = Soma das receitas brutas do 2º gráfico − Deduções FUNDEB.';
   if (mostrarFolha){
    const cagrTxt = Number.isFinite(folhaInfo.cagrReal)
     ? ((folhaInfo.cagrReal >= 0 ? '+' : '−') + pct(Math.abs(folhaInfo.cagrReal), 2) + ' a.a.')
     : '—';
    const anoBaseFolha = folhaInfo.anoBaseDtp ?? 2015;
    notaEmp += ' Linha Pessoal e Encargos (mesma fórmula de RCL x Pessoal · ' + folhaInfo.estagio + '): realizado ' + folhaInfo.anoIni + '–' + folhaInfo.anoFim + ', 2026 via ' + folhaInfo.metodo26 + ' e projeção 2027–2050 pela taxa real composta ' + anoBaseFolha + '–2026 de ' + cagrTxt + '.';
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
     '<div><span><i style="background:#94A3B8"></i>Total Bruto (13 contas)</span><b>R$ ' + nf(r.receitaBruta) + ' mi</b></div>' +
     '<div style="color:#F5B595"><span><i style="background:' + COR_DEDUCAO + '"></i>Outras Deduções (5 contas)</span><b>− R$ ' + nf(r.outrasDeducoes) + ' mi</b></div>';
   } else if (r.fundebDetalhe){
    const fd = r.fundebDetalhe;
    const fIcmsIbs = fd.icms + fd.ibsEst + fd.transicaoSeguro;
    extraHtml =
     '<div><span><i style="background:#94A3B8"></i>Total Bruto (2º gráfico)</span><b>R$ ' + nf(r.receitaBruta) + ' mi</b></div>' +
     '<div style="color:#E2EEF2;font-size:.74rem"><span>FUNDEB FPM/ITR/IPVA/IPI-Exp</span><b>R$ ' + nf(fd.tradicionais) + ' mi</b></div>' +
     '<div style="color:#E2EEF2;font-size:.74rem"><span>FUNDEB ICMS/IBS Est./Transição</span><b>R$ ' + nf(fIcmsIbs) + ' mi</b></div>';
   }

   const corPctFolha = pctFolha == null ? '#E2EEF2' : (pctFolha > 0.90 ? '#F5B595' : (pctFolha > 0.70 ? '#E8C5A8' : '#86DCC3'));
   const folhaTopoHtml = temFolhaAno
    ? ('<div style="color:#FFFFFF"><span><i style="background:#FFFFFF;border:2px solid #86DCC3"></i>Pessoal e Encargos (DTP)</span><b>R$ ' + nf(vFolha) + ' mi</b></div>' +
       '<div class="fp-rl-tip-sep-b" style="color:' + corPctFolha + '"><span>% de Rec. Livres + FUNDEB</span><b>' + (pctFolha != null ? pct(pctFolha, 1) : '—') + '</b></div>')
    : '';
   const folhaBaseHtml = temFolhaAno
    ? ('<div class="fp-rl-tip-sep" style="color:#FFFFFF"><span><i style="background:#FFFFFF;border:2px solid #86DCC3"></i>Pessoal e Encargos (DTP)</span><b>R$ ' + nf(vFolha) + ' mi</b></div>' +
       '<div style="color:' + corPctFolha + '"><span>% de Rec. Livres + FUNDEB</span><b>' + (pctFolha != null ? pct(pctFolha, 1) : '—') + '</b></div>')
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
 }

 function regraProjecaoDaConta(c){
  if (c.grupo === 'ibs') return 'Aba Projeção · Valores Anuais (2027+)';
  const info = ultimaInfoProjReal.get(c.norm);
  if (info?.descricao) return info.descricao;
  return 'Constante / Sem base histórica';
 }

 function renderizarEvolucao13Receitas(){
  const host = el('fpRlEvoGrafico');
  const chipsEl = el('fpRlEvoChips');
  const resumoIndEl = el('fpRlEvoIndResumo');
  if (!host) return;

  const horizEl = el('fpRlEvoHoriz');
  const horizFim = Number(horizEl?.value || 2040);
  if (horizEl && horizEl.type === 'range'){
   const hMin = Number(horizEl.min) || 2025, hMax = Number(horizEl.max) || 2050;
   const hProg = ((horizFim - hMin) / Math.max(1, hMax - hMin)) * 100;
   horizEl.style.setProperty('--cmp-prog', hProg.toFixed(2) + '%');
  }
  if (el('fpRlEvoHorizVal')) el('fpRlEvoHorizVal').textContent = String(horizFim);
  const modo = el('fpRlEvoModo')?.value || 'linhas';
  const escala = el('fpRlEvoEscala')?.value || 'valor';
  const ehInd = modo === 'individual';

  sincronizarGrupoSeg('fpRlEvoHorizSeg', 'rlHoriz', horizFim);
  sincronizarGrupoSeg('fpRlEvoModoSeg', 'rlEvomodo', modo);
  sincronizarGrupoSeg('fpRlEvoEscalaSeg', 'rlEscala', escala);

  if (el('fpRlEvoTitulo')){
   el('fpRlEvoTitulo').textContent = 'Evolução e Projeção das Receitas de livre destinação';
  }
  if (el('fpRlEvoEscalaSeg')) el('fpRlEvoEscalaSeg').hidden = ehInd;
  if (el('fpRlEvoToolbar')) el('fpRlEvoToolbar').hidden = !ehInd;
  if (el('fpRlEvoSelectWrap')) el('fpRlEvoSelectWrap').hidden = !ehInd;
  if (el('fpRlEvoPresets')) el('fpRlEvoPresets').hidden = ehInd;
  if (chipsEl) chipsEl.hidden = ehInd;
  if (resumoIndEl) resumoIndEl.hidden = !ehInd;

  const { serieEvo, infoProjReal, cenInflProj } = construirSerieEvolucaoProjetada(ultimaSerieNominal, ultimoModoValor, horizFim);
  ultimaSerieEvo = serieEvo;
  ultimaInfoProjReal = infoProjReal;

  if (evoPresetAtivo === 'top5' || (!evoSelecionadas.size && evoPresetAtivo !== 'limpar')){
   aplicarPresetSelecao(evoPresetAtivo === 'limpar' ? 'limpar' : 'top5', serieEvo);
  }

  document.querySelectorAll('#fpRlEvoPresets button[data-rl-preset]').forEach(btn => {
   btn.classList.toggle('is-active', btn.dataset.rlPreset === evoPresetAtivo);
  });

  if (el('fpRlEvoNotaProj')){
   const ipca26 = ipcaDoAno(2026, cenInflProj);
   const ipca30 = ipcaDoAno(2030, cenInflProj);
   el('fpRlEvoNotaProj').textContent = horizFim > ANO_FIM
    ? ('Modelo calibrado (2026–' + horizFim + ', base real dez/2026 · tendência amortecida com shrinkage e convergência): ISS e ICMS seguem a aba Projeção (2026–2032, zerando em 2033) e somam-se as 4 receitas do IBS (2027+). IPTU, ITBI, Taxas, IPVA (0,6×CAGR), ITR e IRRF (convergindo à Folha/Renda) usam tendência amortecida (H=4–6 anos) com bases suavizadas nas contas cíclicas; FPM aplica faixas populacionais do TCU (LC 62/89 + transição LC 198/23) + 0,85·Rec.Nac; LC 176/2020 decai linearmente de 2031 a 2037 e zera em 2038; IPI-Exportação aplica redutor de −50% em 2027 (EC 132/2023, ADCT art. 126, III) + 0,60·Rec.Nac; Contrib. Melhoria (média 21–25) e Rec. Agropecuária (média 23–25) crescem sem extrapolação exponencial. Inflação (modo nominal): Focus 2026–2029 (IPCA 2026 ' + nf(ipca26) + '%) e ' + nf(ipca30) + '% a.a. em 2030+.')
    : 'Exibindo apenas o período histórico realizado (2019–2025 · SICONFI/STN). Selecione um horizonte futuro (2033 a 2050) acima para ativar a projeção.';
  }

  if (chipsEl && !ehInd){
   const contasVisiveisChips = horizFim >= 2027 ? CONTAS_EVO : CONTAS_BRUTAS;
   chipsEl.innerHTML = contasVisiveisChips.map(c => {
    const ativo = evoSelecionadas.has(c.norm);
    const desc = ultimoDescPorNorm?.get(c.norm) || c.descPadrao;
    const tagIbs = c.grupo === 'ibs' ? ' <small style="opacity:.75;font-weight:600">27+</small>' : '';
    return '<button type="button" class="fp-rl-chip" data-rl-chip="' + c.norm + '" aria-pressed="' + String(ativo) + '" style="--cor:' + c.cor + '" title="' + escapeHTML(c.cod + ' — ' + desc) + '"><i aria-hidden="true"></i><span>' + escapeHTML(c.curta) + tagIbs + '</span></button>';
   }).join('');
  }

  if (!serieEvo.length){
   host.innerHTML = '<p role="status">Sem dados anuais para exibir a evolução das receitas.</p>';
   if (resumoIndEl) resumoIndEl.innerHTML = '';
   return;
  }

  const unid = ultimoModoValor === 'real' ? 'R$ mi (dez/2026)' : 'R$ mi nominais';
  const W = 900, H = 290, padL = 64, padR = 22, padT = 26, padB = 34;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const nAnos = serieEvo.length;
  const idx2025 = serieEvo.findIndex(r => r.ano === ANO_FIM);
  const temProj = horizFim > ANO_FIM && idx2025 >= 0 && idx2025 < nAnos - 1;

  // Decide quais rótulos de ano exibir no eixo X sem sobreposição
  const passoX = nAnos <= 10 ? 1 : nAnos <= 18 ? 2 : nAnos <= 28 ? 3 : 4;
  const mostrarAnoEixo = (j, ano) => j === 0 || j === nAnos - 1 || ano === 2025 || (j % passoX === 0 && (nAnos - 1 - j) >= Math.ceil(passoX * 0.6));

  if (ehInd){
   const conta = CONTAS_EVO.find(c => c.norm === evoContaIndividual) || CONTAS_EVO[0];
   const desc = ultimoDescPorNorm?.get(conta.norm) || conta.descPadrao;
   const vals = serieEvo.map(r => r.valores?.[conta.norm] ?? 0);
   const infoProj = ultimaInfoProjReal.get(conta.norm);
   const metHist = conta.grupo === 'ibs'
    ? calcularMetricasCagr(serieEvo, r => r.valores?.[conta.norm] ?? 0, 2027, horizFim)
    : calcularMetricasCagr(ultimaSerie, r => r.detalheBruta?.[conta.norm] || 0, 2019, 2025);
   const ultRow = serieEvo.at(-1);
   const vUlt = ultRow?.valores?.[conta.norm] ?? 0;
   const v25 = serieEvo.find(r => r.ano === 2025)?.valores?.[conta.norm] ?? null;

   if (resumoIndEl){
    const ehLc176Ext = Boolean(infoProj?.ehExtincao2038);
    const taxaCard = conta.grupo === 'ibs'
     ? metHist.cagr
     : (ehLc176Ext ? null : (infoProj && infoProj.taxa != null ? infoProj.taxa : metHist.cagr));
    const labelTaxaCard = conta.grupo === 'ibs'
     ? ('CAGR ' + metHist.anoIni + '–' + metHist.anoFim)
     : (ehLc176Ext ? 'Cronograma Legal (LC 176/2020)' : (infoProj && infoProj.taxa != null ? 'CAGR Real Efetiva (2025–2050)' : 'CAGR 2019–2025'));
    const spanTaxaCard = conta.grupo === 'ibs'
     ? (metHist.anoIni + '–' + metHist.anoFim)
     : (infoProj && infoProj.periodo ? infoProj.periodo : (metHist.anoIni + '–' + metHist.anoFim));
    const unidadeTaxaBadge = ehLc176Ext
     ? 'Extinção legal'
     : ((conta.grupo !== 'ibs' && infoProj && infoProj.taxa != null)
      ? 'Real a.a. (dez/26)'
      : (ultimoModoValor === 'real' ? 'Real a.a.' : 'Nominal a.a.'));
    const cagrTxt = ehLc176Ext ? 'Zera em 2038' : (taxaCard != null ? ((taxaCard >= 0 ? '+' : '−') + pct(Math.abs(taxaCard)) + ' a.a.') : '—');
    const ehPos = taxaCard == null || taxaCard >= 0;
    const corCagr = taxaCard == null ? COR_BRUTO : (ehPos ? '#00685E' : COR_DEDUCAO);
    const pillCls = taxaCard == null ? 'is-neutral' : (ehPos ? 'is-gain' : 'is-terra');
    resumoIndEl.innerHTML = [
     {
      eyebrow: conta.grupo === 'ibs' ? (conta.curta + ' · Início ' + metHist.anoIni) : (conta.curta + ' · Realizado 2025'),
      val: conta.grupo === 'ibs' ? (metHist.vIni != null ? 'R$ ' + nf(metHist.vIni) + ' mi' : '—') : (v25 != null ? 'R$ ' + nf(v25) + ' mi' : '—'),
      foot: '<span>' + escapeHTML(conta.cod) + '</span>',
      accent: COR_BRUTO, valCol: COR_BRUTO
     },
     {
      eyebrow: conta.curta + ' · ' + (ultRow?.projetado ? 'Projetado ' : '') + (ultRow?.ano || horizFim),
      val: 'R$ ' + nf(vUlt) + ' mi',
      foot: '<span>' + escapeHTML(unid) + '</span>',
      accent: conta.cor, valCol: conta.cor
     },
     {
      eyebrow: labelTaxaCard,
      val: cagrTxt,
      foot: '<span class="fp-rl-pill ' + pillCls + '">' + unidadeTaxaBadge + '</span><span>' + escapeHTML(spanTaxaCard) + '</span>',
      accent: ehPos ? COR_LIQUIDO : COR_FUNDEB, valCol: corCagr
     },
     {
      eyebrow: 'Regra de Projeção (2026+)',
      val: conta.grupo === 'ibs' ? 'IBS (2027+)' : (infoProj?.rotuloCurto || 'CAGR 22–25'),
      foot: '<span>' + escapeHTML(regraProjecaoDaConta(conta)) + '</span>',
      accent: COR_RC, valCol: COR_RC
     }
    ].map(x =>
     '<div class="fp-rl-kpi" style="--rl-accent:' + x.accent + ';--rl-val:' + x.valCol + '">' +
      '<div class="fp-rl-kpi-eyebrow">' + escapeHTML(x.eyebrow) + '</div>' +
      '<div class="fp-rl-kpi-val">' + x.val + '</div>' +
      '<div class="fp-rl-kpi-foot">' + x.foot + '</div>' +
     '</div>'
    ).join('');
   }

   const maxVal = Math.max(0.01, ...vals);
   const bruto = maxVal / 4;
   const ordem = Math.pow(10, Math.floor(Math.log10(bruto || 1)));
   const passo = ([1, 2, 2.5, 5, 10].find(m => m * ordem >= bruto) ?? 10) * ordem;
   const maxY = Math.max(passo, Math.ceil(maxVal / passo) * passo);
   const yPos = v => padT + plotH - (v / maxY) * plotH;
   const stepX = plotW / Math.max(1, nAnos);
   const barW = Math.min(48, Math.max(8, stepX * 0.58));

   let out = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Evolução e projeção anual de ' + escapeHTML(conta.curta) + ' (2019 a ' + horizFim + ')"><rect x="0" y="0" width="' + W + '" height="' + H + '" fill="transparent"/>';

   if (temProj){
    const xDiv = padL + stepX * (idx2025 + 1);
    out += '<rect x="' + xDiv.toFixed(1) + '" y="' + padT + '" width="' + (W - padR - xDiv).toFixed(1) + '" height="' + plotH + '" fill="#F6F7F8"/>';
    out += '<line x1="' + xDiv.toFixed(1) + '" x2="' + xDiv.toFixed(1) + '" y1="' + padT + '" y2="' + (padT + plotH) + '" stroke="#B8CBD4" stroke-dasharray="4 3"/>';
    out += '<text x="' + (padL + 6) + '" y="' + (padT + 12) + '" font-size="10" font-weight="700" fill="#526775">Realizado</text>';
    out += '<text x="' + (xDiv + 6).toFixed(1) + '" y="' + (padT + 12) + '" font-size="10" font-weight="700" fill="#007F73">Projeção</text>';
   }

   for (let v = 0; v <= maxY + passo * 0.001; v += passo){
    const yy = yPos(v);
    const isZero = Math.abs(v) < 1e-6;
    out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="' + (isZero ? '#CBD7DD' : '#E7EFF2') + '" stroke-width="' + (isZero ? '1.2' : '1') + '"/>';
    out += '<text x="' + (padL - 10) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end" font-size="12" fill="#64748B">' + (isZero ? '0' : nf(v, v >= 100 ? 0 : (passo < 1 ? 2 : 1))) + '</text>';
   }
   out += '<rect data-rl13-band x="0" y="' + padT + '" width="' + Math.max(12, stepX - 4).toFixed(1) + '" height="' + plotH + '" rx="6" fill="#E3F4F1" fill-opacity="0.7" visibility="hidden"/>';

   serieEvo.forEach((r, j) => {
    const v = vals[j];
    const cx = padL + stepX * (j + 0.5);
    const xBar = cx - barW / 2;
    const yBase = yPos(0);
    const yTop = yPos(v);
    const dBar = pathTopoArredondado(xBar, yTop, yBase, barW, Math.min(5, barW / 3));
    if (dBar){
     const op = r.projetado ? '0.74' : '1';
     out += '<path data-rl13-col="' + j + '" d="' + dBar + '" fill="' + conta.cor + '" fill-opacity="' + op + '"/>';
    }
    const mostrarValTopo = nAnos <= 10 || j === 0 || j === idx2025 || j === nAnos - 1;
    if (mostrarValTopo && v > 0){
     const lbl = v >= 1000 ? (nf(v / 1000, 2) + ' bi') : nf(v, v >= 10 ? 1 : 2);
     out += '<text x="' + cx.toFixed(1) + '" y="' + Math.max(14, yTop - 6).toFixed(1) + '" text-anchor="middle" font-size="10.5" font-weight="' + (j === nAnos - 1 || j === idx2025 ? '700' : '600') + '" fill="#102C3A">' + lbl + '</text>';
    }
    if (mostrarAnoEixo(j, r.ano)){
     out += '<text x="' + cx.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="12" font-weight="' + (j === nAnos - 1 || r.ano === 2025 ? '700' : '600') + '" fill="' + (r.projetado ? '#00685E' : '#48606E') + '">' + r.ano + '</text>';
    }
   });
   out += '<rect x="' + padL + '" y="' + padT + '" width="' + plotW + '" height="' + plotH + '" fill="transparent" style="cursor:crosshair"/>';
   out += '</svg><div class="fp-tooltip" role="tooltip" hidden></div>';
   host.innerHTML = out;

   const svg = host.querySelector('svg');
   const tip = host.querySelector('.fp-tooltip');
   const band = svg?.querySelector('[data-rl13-band]');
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
    if (j < 0 || j >= serieEvo.length){
     tip.hidden = true;
     band?.setAttribute('visibility', 'hidden');
     svg.querySelectorAll('[data-rl13-col]').forEach(p => p.classList.remove('fp-rl-bar-hover'));
     return;
    }
    const r = serieEvo[j];
    const v = vals[j];
    const prev = j > 0 ? vals[j - 1] : null;
    const yoy = (prev != null && prev > 0 && v > 0) ? (v / prev - 1) : null;
    if (band){
     band.setAttribute('x', (padL + stepX * j + 2).toFixed(1));
     band.setAttribute('visibility', 'visible');
    }
    svg.querySelectorAll('[data-rl13-col]').forEach(p => p.classList.toggle('fp-rl-bar-hover', Number(p.dataset.rl13Col) === j));
    const sit = r.projetado ? 'Projeção' : 'Realizado';
    tip.innerHTML =
     '<strong>' + r.ano + ' (' + sit + ') · ' + escapeHTML(conta.curta) + '</strong>' +
     '<div><span><i style="background:' + conta.cor + '"></i>' + escapeHTML(unid) + '</span><b>R$ ' + nf(v) + ' mi</b></div>' +
     (yoy != null ? '<div><span>Variação vs. ' + serieEvo[j - 1].ano + '</span><b style="color:' + (yoy >= 0 ? '#86DCC3' : '#F5B595') + '">' + (yoy >= 0 ? '+' : '−') + pct(Math.abs(yoy)) + '</b></div>' : '') +
     (r.totalAno > 0 && v > 0 ? '<div><span>Fatia no total do gráfico</span><b>' + pct(v / r.totalAno) + '</b></div>' : '') +
     (r.projetado ? '<div style="color:#B4E3D6;font-size:.73rem"><span>Origem</span><b>' + escapeHTML(regraProjecaoDaConta(conta)) + '</b></div>' : '');
    tip.hidden = false;
    const box = host.getBoundingClientRect();
    const relX = ev.clientX - box.left;
    const left = relX + 18 + tip.offsetWidth <= box.width ? relX + 18 : Math.max(6, relX - 18 - tip.offsetWidth);
    tip.style.left = left.toFixed(0) + 'px';
   };
   svg.onpointerleave = () => {
    tip.hidden = true;
    band?.setAttribute('visibility', 'hidden');
    svg.querySelectorAll('[data-rl13-col]').forEach(p => p.classList.remove('fp-rl-bar-hover'));
   };
   return;
  }

  // Modo Linhas (comparação de múltiplas contas entre as 13 brutas + 4 IBS)
  const contasPermitidas = horizFim >= 2027 ? CONTAS_EVO : CONTAS_BRUTAS;
  const contasAtivas = contasPermitidas.filter(c => evoSelecionadas.has(c.norm));
  if (!contasAtivas.length){
   host.innerHTML = '<p role="status" style="color:#526775;font-size:.86rem">Selecione uma ou mais receitas acima (ou use os atalhos Top 5 / Próprias / Transferências / Reforma IBS) para visualizar a evolução.</p>';
   return;
  }

  const ehBase100 = escala === 'base100';
  const seriesPlot = contasAtivas.map(c => {
   const brutos = serieEvo.map(r => r.valores?.[c.norm]);
   let vals = brutos;
   if (ehBase100){
    const basePos = brutos.find(v => Number.isFinite(v) && v > 0);
    vals = basePos > 0 ? brutos.map(v => (Number.isFinite(v) && v > 0) ? (100 * v / basePos) : (v === 0 ? 0 : null)) : brutos.map(() => null);
   }
   return { conta: c, brutos, vals };
  });

  const todosNum = seriesPlot.flatMap(s => s.vals.filter(Number.isFinite));
  if (!todosNum.length){
   host.innerHTML = '<p role="status" style="color:#526775;font-size:.86rem">As receitas selecionadas não possuem valores positivos nesta série para o recorte escolhido.</p>';
   return;
  }

  const mostrarLabelsDir = seriesPlot.length <= 8;
  const padRLin = mostrarLabelsDir ? 148 : padR;
  const padTLin = 36;
  const plotWLin = W - padL - padRLin;
  const plotHLin = H - padTLin - padB;

  const minRaw = ehBase100 ? Math.min(100, ...todosNum) : 0;
  const maxRaw = Math.max(ehBase100 ? 110 : 0.01, ...todosNum);
  const bruto = (maxRaw - minRaw || 1) / 4;
  const ordem = Math.pow(10, Math.floor(Math.log10(bruto || 1)));
  const passo = ([1, 2, 2.5, 5, 10].find(m => m * ordem >= bruto) ?? 10) * ordem;
  const minY = ehBase100 ? Math.floor(minRaw / passo) * passo : 0;
  const maxY = Math.max(minY + passo, Math.ceil(maxRaw / passo) * passo);
  const xPos = j => nAnos > 1 ? padL + (j / (nAnos - 1)) * plotWLin : padL + plotWLin / 2;
  const yPos = v => padTLin + plotHLin - ((v - minY) / (maxY - minY)) * plotHLin;

  let out = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Evolução e projeção das receitas selecionadas (2019 a ' + horizFim + ')"><rect x="0" y="0" width="' + W + '" height="' + H + '" fill="transparent"/>';

  if (temProj){
   const xDiv = (xPos(idx2025) + xPos(idx2025 + 1)) / 2;
   out += '<rect x="' + xDiv.toFixed(1) + '" y="' + padTLin + '" width="' + (W - padRLin - xDiv).toFixed(1) + '" height="' + plotHLin + '" fill="#F6F7F8"/>';
   out += '<line x1="' + xDiv.toFixed(1) + '" x2="' + xDiv.toFixed(1) + '" y1="' + padTLin + '" y2="' + (padTLin + plotHLin) + '" stroke="#B8CBD4" stroke-dasharray="4 3"/>';
   out += '<text x="' + (padL + 6) + '" y="' + (padTLin + 13) + '" font-size="10" font-weight="700" fill="#526775">Realizado</text>';
   out += '<text x="' + (xDiv + 6).toFixed(1) + '" y="' + (padTLin + 13) + '" font-size="10" font-weight="700" fill="#007F73">Projeção</text>';
  }

  // Marcos regulatórios discretos (2027 IBS e 2033 Fim ISS/ICMS)
  for (const [mAno, mLbl] of [[2027, '2027 · IBS'], [2033, '2033 · Fim ISS/ICMS']]){
   const jm = serieEvo.findIndex(r => r.ano === mAno);
   if (jm > 0 && jm < nAnos){
    const xm = xPos(jm);
    out += '<line x1="' + xm.toFixed(1) + '" x2="' + xm.toFixed(1) + '" y1="20" y2="' + (padTLin + plotHLin) + '" stroke="#D2DFE5" stroke-dasharray="2 3"/>';
    out += '<text x="' + xm.toFixed(1) + '" y="13" text-anchor="middle" font-size="9.5" font-weight="700" fill="#526775">' + mLbl + '</text>';
   }
  }

  for (let v = minY; v <= maxY + passo * 0.001; v += passo){
   const yy = yPos(v);
   const isZero = Math.abs(v - minY) < 1e-6;
   out += '<line x1="' + padL + '" x2="' + (W - padRLin) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="' + (isZero ? '#CBD7DD' : '#E7EFF2') + '" stroke-width="' + (isZero ? '1.2' : '1') + '"/>';
   out += '<text x="' + (padL - 10) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end" font-size="12" fill="#64748B">' + nf(v, v >= 100 || Number.isInteger(v) ? 0 : 1) + '</text>';
  }
  if (ehBase100 && minY <= 100 && maxY >= 100){
   const y100 = yPos(100);
   out += '<line x1="' + padL + '" x2="' + (W - padRLin) + '" y1="' + y100.toFixed(1) + '" y2="' + y100.toFixed(1) + '" stroke="#94A3B8" stroke-dasharray="4 3"/>';
  }
  serieEvo.forEach((r, j) => {
   if (mostrarAnoEixo(j, r.ano)){
    out += '<text x="' + xPos(j).toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="12" font-weight="' + (j === nAnos - 1 || r.ano === 2025 ? '700' : '600') + '" fill="' + (r.projetado ? '#00685E' : '#48606E') + '">' + r.ano + '</text>';
   }
  });
  out += '<line data-rl13-cursor y1="' + padTLin + '" y2="' + (padTLin + plotHLin) + '" stroke="#64748B" stroke-width="1.2" stroke-dasharray="3 3" visibility="hidden"/>';

  for (const sp of seriesPlot){
   // Segmento Realizado (linha sólida até 2025) e Projetado (linha tracejada de 2025 em diante)
   for (const ehTrechoProj of [false, true]){
    let d = '', ligado = false;
    sp.vals.forEach((v, j) => {
     const ano = serieEvo[j].ano;
     const entra = ehTrechoProj ? (ano >= ANO_FIM) : (ano <= ANO_FIM);
     if (!entra || !Number.isFinite(v)){ ligado = false; return; }
     d += (ligado ? 'L' : 'M') + xPos(j).toFixed(1) + ' ' + yPos(v).toFixed(1) + ' ';
     ligado = true;
    });
    if (d){
     const dash = ehTrechoProj ? ' stroke-dasharray="6 4"' : '';
     out += '<path d="' + d + '" fill="none" stroke="' + sp.conta.cor + '" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"' + dash + '/>';
    }
   }
   if (nAnos <= 16){
    sp.vals.forEach((v, j) => {
     if (!Number.isFinite(v)) return;
     out += '<circle cx="' + xPos(j).toFixed(1) + '" cy="' + yPos(v).toFixed(1) + '" r="3.2" fill="#FFFFFF" stroke="' + sp.conta.cor + '" stroke-width="2"/>';
    });
   }
  }

  // Rótulos diretos à direita com espaçamento anticolisão (quando até 8 séries ativas)
  if (mostrarLabelsDir){
   const fimLbls = [];
   const ultIdx = nAnos - 1;
   for (const sp of seriesPlot){
    const vUlt = sp.vals[ultIdx];
    if (!Number.isFinite(vUlt)) continue;
    const valTxt = ehBase100 ? nf(vUlt, 0) : (vUlt >= 1000 ? (nf(vUlt / 1000, 1) + ' bi') : (nf(vUlt, vUlt >= 10 ? 0 : 1) + ' mi'));
    const nomeCurto = sp.conta.curta.length > 14 ? sp.conta.curta.slice(0, 13) + '…' : sp.conta.curta;
    fimLbls.push({ yRaw: yPos(vUlt), y: yPos(vUlt), texto: nomeCurto + ' · ' + valTxt, cor: sp.conta.cor });
   }
   fimLbls.sort((a, b) => a.y - b.y);
   const minGapLbl = 16;
   for (let i = 1; i < fimLbls.length; i++){
    if (fimLbls[i].y - fimLbls[i - 1].y < minGapLbl){
     fimLbls[i].y = fimLbls[i - 1].y + minGapLbl;
    }
   }
   const yMaxLbl = padTLin + plotHLin - 4;
   if (fimLbls.length && fimLbls.at(-1).y > yMaxLbl){
    const excesso = fimLbls.at(-1).y - yMaxLbl;
    fimLbls.forEach(lb => { lb.y -= excesso; });
    for (let i = fimLbls.length - 2; i >= 0; i--){
     if (fimLbls[i + 1].y - fimLbls[i].y < minGapLbl) fimLbls[i].y = fimLbls[i + 1].y - minGapLbl;
    }
   }
   const xFim = xPos(ultIdx);
   for (const lb of fimLbls){
    const ry = Math.max(padTLin + 8, Math.min(yMaxLbl, lb.y));
    if (Math.abs(ry - lb.yRaw) > 3){
     out += '<line x1="' + (xFim + 3).toFixed(1) + '" y1="' + lb.yRaw.toFixed(1) + '" x2="' + (xFim + 9).toFixed(1) + '" y2="' + ry.toFixed(1) + '" stroke="' + lb.cor + '" stroke-opacity="0.45" stroke-width="1"/>';
    }
    out += '<text x="' + (xFim + 11).toFixed(1) + '" y="' + (ry + 3.5).toFixed(1) + '" font-size="10.2" font-weight="700" fill="' + lb.cor + '">' + escapeHTML(lb.texto) + '</text>';
   }
  }

  out += '<rect x="' + padL + '" y="' + padTLin + '" width="' + plotWLin + '" height="' + plotHLin + '" fill="transparent" style="cursor:crosshair"/>';
  out += '</svg><div class="fp-tooltip" role="tooltip" hidden></div>';
  host.innerHTML = out;

  const svg = host.querySelector('svg');
  const tip = host.querySelector('.fp-tooltip');
  const cursor = svg?.querySelector('[data-rl13-cursor]');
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
   const xSvg = clientParaX(ev);
   if (xSvg < padL - 12 || xSvg > W - padRLin + 12){ tip.hidden = true; cursor?.setAttribute('visibility', 'hidden'); return; }
   const frac = Math.max(0, Math.min(1, (xSvg - padL) / plotWLin));
   const j = nAnos > 1 ? Math.round(frac * (nAnos - 1)) : 0;
   const r = serieEvo[j];
   const cx = xPos(j);
   cursor?.setAttribute('x1', cx.toFixed(1));
   cursor?.setAttribute('x2', cx.toFixed(1));
   cursor?.setAttribute('visibility', 'visible');

   const itens = seriesPlot
    .map(sp => ({ conta: sp.conta, v: sp.vals[j], bruto: sp.brutos[j] }))
    .filter(x => Number.isFinite(x.v))
    .sort((a, b) => b.v - a.v);

   const sit = r.projetado ? 'Projeção' : 'Realizado';
   tip.innerHTML =
    '<strong>' + r.ano + ' (' + sit + ') · ' + escapeHTML(ehBase100 ? 'Índice Base 100' : unid) + '</strong>' +
    itens.map(it =>
     '<div><span><i style="background:' + it.conta.cor + '"></i>' + escapeHTML(it.conta.curta) + '</span><b>' +
     (ehBase100 ? (nf(it.v, 1) + ' (R$ ' + nf(it.bruto) + ' mi)') : ('R$ ' + nf(it.bruto) + ' mi')) +
     '</b></div>'
    ).join('');
   tip.hidden = false;
   const box = host.getBoundingClientRect();
   const relX = ev.clientX - box.left;
   const left = relX + 18 + tip.offsetWidth <= box.width ? relX + 18 : Math.max(6, relX - 18 - tip.offsetWidth);
   tip.style.left = left.toFixed(0) + 'px';
  };
  svg.onpointerleave = () => { tip.hidden = true; cursor?.setAttribute('visibility', 'hidden'); };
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
    '<td><strong>' + escapeHTML(c.curta) + '</strong> · <span style="color:#48606E">' + escapeHTML(desc) + '</span></td>' +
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
  let dados, folhaInfo = null;
  try {
   [dados, folhaInfo] = await Promise.all([
    carregarSerieMunicipioSupabase(municipio.codigo),
    equilibrioFiscal.obterSeriePessoalRcl(modoValor, cenInflProj, 2050).catch(errD => {
     console.warn('[Recursos Livres · Pessoal RCL] Erro ao calcular:', errD?.message);
     return null;
    })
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
    rc, shareRc,
    detalheBruta: escalaObj(r.detalheBruta),
    detalheFundeb: escalaObj(r.detalheFundeb),
    detalheOutraDed: escalaObj(r.detalheOutraDed)
   };
  });

  ultimaSerie = serie;
  ultimoDescPorNorm = dados.descPorNorm || new Map();
  ultimoModoValor = modoValor;

  popularSeletorIndividual(ultimoDescPorNorm);
  const serieEmp2050 = construirSerieEmpilhada2019_2050(serie, ultimaSerieNominal, modoValor);
  ultimaSerieEmp2050 = serieEmp2050;
  renderizarColunasEmpilhadas('fpRlGraficoEmpilhado', serieEmp2050, modoValor, querFolha ? folhaInfo : null);
  renderizarEvolucao13Receitas();
  renderizarTabelaCagr();

  const tbody = el('fpLinhasRecursosLivres');
  const tfoot = el('fpLinhasRecursosLivresFoot');
  const cardsEl = el('fpRlCards');

  if (!serie.length){
   if (statusEl){ statusEl.hidden = false; statusEl.textContent = 'Nenhum registro encontrado (2019–2025) para ' + municipio.nome + ' - ' + municipio.uf + '.'; }
   if (tbody) tbody.innerHTML = '';
   if (tfoot) tfoot.innerHTML = '';
   if (cardsEl) cardsEl.innerHTML = '';
   return;
  }

  const primeiro = serie[0];
  const ultimo = serie.at(-1);
  const penultimo = serie.length > 1 ? serie.at(-2) : null;
  const varUlt = penultimo && penultimo.pilha1Livre > 0 ? (ultimo.pilha1Livre / penultimo.pilha1Livre - 1) : null;
  const shareFundeb = ultimo.receitaBruta > 0 ? (ultimo.pilha2Fundeb / ultimo.receitaBruta) : null;
  const unidTxt = modoValor === 'real' ? 'R$ mi (dez/2026)' : 'R$ mi nominais';

  if (cardsEl){
   const pillVar = varUlt != null
    ? '<span class="fp-rl-pill ' + (varUlt >= 0 ? 'is-gain' : 'is-terra') + '">' + (varUlt >= 0 ? '+' : '−') + pct(Math.abs(varUlt), 1) + '</span><span>vs. ' + penultimo.ano + ' (R$ ' + nf(penultimo.pilha1Livre) + ' mi)</span>'
    : '<span>' + escapeHTML(unidTxt) + '</span>';
   const pillFundeb = shareFundeb != null
    ? '<span class="fp-rl-pill is-terra">' + pct(shareFundeb, 1) + '</span><span>da Receita Bruta</span>'
    : '<span>Soma das 5 contas FUNDEB</span>';
   cardsEl.innerHTML = [
    {
     eyebrow: 'Recursos Livres Líquidos (' + ultimo.ano + ')',
     val: 'R$ ' + nf(ultimo.pilha1Livre) + ' mi',
     foot: pillVar,
     accent: COR_LIQUIDO, valCol: '#00685E'
    },
    {
     eyebrow: 'Deduções FUNDEB (' + ultimo.ano + ')',
     val: 'R$ ' + nf(ultimo.pilha2Fundeb) + ' mi',
     foot: pillFundeb,
     accent: COR_FUNDEB, valCol: COR_DEDUCAO
    },
    {
     eyebrow: 'Total de Receitas Bruto (' + ultimo.ano + ')',
     val: 'R$ ' + nf(ultimo.receitaBruta) + ' mi',
     foot: '<span>Outras deduções: <strong style="color:' + COR_DEDUCAO + '">− R$ ' + nf(ultimo.outrasDeducoes) + ' mi</strong></span>',
     accent: COR_BRUTO, valCol: COR_BRUTO
    },
    {
     eyebrow: '% da Receita Corrente (' + ultimo.ano + ')',
     val: ultimo.shareRc != null ? pct(ultimo.shareRc) : '—',
     foot: '<span>' + (ultimo.rc != null ? ('Receita Corrente: R$ ' + nf(ultimo.rc) + ' mi') : 'Líquido sobre Receita Corrente') + '</span>',
     accent: COR_RC, valCol: COR_RC
    }
   ].map(c =>
    '<div class="fp-rl-kpi" style="--rl-accent:' + c.accent + ';--rl-val:' + c.valCol + '">' +
     '<div class="fp-rl-kpi-eyebrow">' + escapeHTML(c.eyebrow) + '</div>' +
     '<div class="fp-rl-kpi-val">' + c.val + '</div>' +
     '<div class="fp-rl-kpi-foot">' + c.foot + '</div>' +
    '</div>'
   ).join('');
  }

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
  let folhaInfo = null;
  try {
   if (statusEl){ statusEl.hidden = false; statusEl.textContent = 'Calculando Pessoal e Encargos (fórmula RCL x Pessoal)…'; }
   folhaInfo = await equilibrioFiscal.obterSeriePessoalRcl(ultimoModoValor, obterCenarioInflacaoProjetada(), 2050);
  } catch (err) {
   console.warn('[Recursos Livres · Pessoal RCL] Falha ao calcular:', err?.message);
   folhaInfo = null;
  } finally {
   if (statusEl){ statusEl.textContent = ''; statusEl.hidden = true; }
  }
  if (municipio.codigo !== cod) return;
  const aindaPrecisa = Boolean(el('fpRlMostrarFolha')?.checked) || Boolean(el('fpRlTaxaCresc')?.checked);
  renderizarColunasEmpilhadas('fpRlGraficoEmpilhado', ultimaSerieEmp2050, ultimoModoValor, aindaPrecisa ? folhaInfo : null);
 }

 el('fpRlMostrarFolha')?.addEventListener('change', atualizarGrafico1PorOpcoes);
 el('fpRlTaxaCresc')?.addEventListener('change', atualizarGrafico1PorOpcoes);
 el('fpRlEmpModoSeg')?.addEventListener('click', e => {
  const btn = e.target.closest('button[data-rl-empmode]');
  if (!btn) return;
  const ehTaxa = btn.dataset.rlEmpmode === 'taxa';
  const cb = el('fpRlTaxaCresc');
  if (cb && cb.checked === ehTaxa) return;
  if (cb) cb.checked = ehTaxa;
  sincronizarGrupoSeg('fpRlEmpModoSeg', 'rlEmpmode', ehTaxa ? 'taxa' : 'valores');
  atualizarGrafico1PorOpcoes();
 });

 el('fpRlEvoHorizSeg')?.addEventListener('click', e => {
  const btn = e.target.closest('button[data-rl-horiz]');
  if (!btn) return;
  if (el('fpRlEvoHoriz')) el('fpRlEvoHoriz').value = btn.dataset.rlHoriz;
  renderizarEvolucao13Receitas();
 });
 el('fpRlEvoHoriz')?.addEventListener('input', renderizarEvolucao13Receitas);
 el('fpRlEvoHoriz')?.addEventListener('change', renderizarEvolucao13Receitas);

 el('fpRlEvoModoSeg')?.addEventListener('click', e => {
  const btn = e.target.closest('button[data-rl-evomodo]');
  if (!btn) return;
  if (el('fpRlEvoModo')) el('fpRlEvoModo').value = btn.dataset.rlEvomodo;
  renderizarEvolucao13Receitas();
 });
 el('fpRlEvoModo')?.addEventListener('change', renderizarEvolucao13Receitas);

 el('fpRlEvoEscalaSeg')?.addEventListener('click', e => {
  const btn = e.target.closest('button[data-rl-escala]');
  if (!btn) return;
  if (el('fpRlEvoEscala')) el('fpRlEvoEscala').value = btn.dataset.rlEscala;
  renderizarEvolucao13Receitas();
 });
 el('fpRlEvoEscala')?.addEventListener('change', renderizarEvolucao13Receitas);

 el('fpRlEvoSelectConta')?.addEventListener('change', e => {
  evoContaIndividual = e.target.value;
  renderizarEvolucao13Receitas();
 });
 el('fpRlEvoPresets')?.addEventListener('click', e => {
  const btn = e.target.closest('button[data-rl-preset]');
  if (!btn) return;
  if (btn.dataset.rlPreset === 'ibs' && Number(el('fpRlEvoHoriz')?.value || 2040) < 2027){
   if (el('fpRlEvoHoriz')) el('fpRlEvoHoriz').value = '2040';
  }
  const horiz = Number(el('fpRlEvoHoriz')?.value || 2040);
  const { serieEvo } = construirSerieEvolucaoProjetada(ultimaSerieNominal, ultimoModoValor, horiz);
  aplicarPresetSelecao(btn.dataset.rlPreset, serieEvo);
  renderizarEvolucao13Receitas();
 });
 el('fpRlEvoChips')?.addEventListener('click', e => {
  const btn = e.target.closest('button[data-rl-chip]');
  if (!btn) return;
  const norm = btn.dataset.rlChip;
  evoPresetAtivo = 'custom';
  if (evoSelecionadas.has(norm)) evoSelecionadas.delete(norm);
  else evoSelecionadas.add(norm);
  renderizarEvolucao13Receitas();
 });

 el('fpRlCagrOrdemSeg')?.addEventListener('click', e => {
  const btn = e.target.closest('button[data-rl-ordem]');
  if (!btn) return;
  if (el('fpRlCagrOrdem')) el('fpRlCagrOrdem').value = btn.dataset.rlOrdem;
  renderizarTabelaCagr();
 });
 el('fpRlCagrOrdem')?.addEventListener('change', renderizarTabelaCagr);

 el('fpRlCagrBody')?.addEventListener('click', e => {
  const tr = e.target.closest('tr[data-rl-cagr-norm]');
  if (!tr) return;
  const norm = tr.dataset.rlCagrNorm;
  if (!norm) return;
  const modo = el('fpRlEvoModo')?.value || 'linhas';
  if (modo === 'individual'){
   evoContaIndividual = norm;
   if (el('fpRlEvoSelectConta')) el('fpRlEvoSelectConta').value = norm;
  } else {
   evoPresetAtivo = 'custom';
   if (!evoSelecionadas.has(norm)) evoSelecionadas.add(norm);
   else if (evoSelecionadas.size > 1) evoSelecionadas.delete(norm);
  }
  renderizarEvolucao13Receitas();
  el('fpRlEvolucao13')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
 });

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
const recursosLivresEquilibrio = criarRecursosLivresEquilibrio();

// === Panorama Fiscal Histórico · SICONFI (3 gráficos iniciais na aba Equilíbrio Fiscal) ===
function criarPanoramaSiconfiEquilibrio(){
 const SUPABASE_URL = window.IBS_SUPABASE_URL || window.SUPABASE_URL || "https://plmrmwjwyfwibirvfyud.supabase.co";
 const SUPABASE_ANON_KEY = window.IBS_SUPABASE_ANON_KEY || window.SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBsbXJtd2p3eWZ3aWJpcnZmeXVkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxMzM3NjcsImV4cCI6MjExMTcwOTc2N30.c_oAgSYm6flTSUxCqVNvoe1TLM1OxjSNj-wunHETCm8";

 const ANOS_CAIXA = [2019, 2020, 2021, 2022, 2023, 2024, 2025];
 const ANOS_PRIMARIO = [2019, 2020, 2021, 2022, 2023, 2024, 2025];
 const ANOS_PESSOAL = [2019, 2020, 2021, 2022, 2023, 2024, 2025];

 const COR_VINC = '#007F73';
 const COR_NVINC = '#102C3A';
 const COR_COM_RPPS = '#007F73';
 const COR_SEM_RPPS = '#D9784E';
 const COR_DTP_EXEC = '#007F73';
 const COR_DTP_LEG = '#2F9E92';
 const COR_PCT_LINHA = '#102C3A';

 const cacheLocal = new Map();
 let modoValor = 'real';
 let poderAtivo = 'exec';
 let dadosAtuais = [];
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

 // ---------------------------------------------------------------------------
 // GRÁFICO 1: Disponibilidade de Caixa (2019–2025) — Vinculados e Não Vinculados
 // ---------------------------------------------------------------------------
 function renderGraficoCaixa(porAno){
  const host = el('fpSfGrafCaixa');
  if (!host) return;
  const unid = modoValor === 'real' ? 'R$ mi · dez/2026' : 'R$ mi · nominal';
  if (el('fpSfCaixaSub')){
   el('fpSfCaixaSub').textContent = 'Caixa líquida após RP não processados · Exceto RPPS (' + unid + ')';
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

  if (!serie.some(d => d.tem)){
   host.innerHTML = '<p class="fp-sf-empty">Sem registros de Disponibilidade de Caixa (Anexo 05) entre 2019 e 2025 para este município.</p>';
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
   out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="' + (isZero ? '#94A3B8' : '#E7EFF2') + '" stroke-width="' + (isZero ? '1.3' : '1') + '"/>';
   const lblY = isZero ? '0' : fmtMiCurto(v);
   out += '<text x="' + (padL - 8) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end" font-size="12" fill="#64748B">' + lblY + '</text>';
  }

  out += '<rect data-sf-band x="0" y="' + padT + '" width="' + Math.max(20, stepX - 6).toFixed(1) + '" height="' + plotH + '" rx="6" fill="#E3F4F1" fill-opacity="0.65" visibility="hidden"/>';

  serie.forEach((d, j) => {
   const cx = padL + stepX * (j + 0.5);
   const xBar = cx - barW / 2;
   out += '<text x="' + cx.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="12" font-weight="' + (j === serie.length - 1 ? '700' : '600') + '" fill="#48606E">' + d.ano + '</text>';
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
    out += '<text x="' + cx.toFixed(1) + '" y="' + yLbl.toFixed(1) + '" text-anchor="middle" font-size="9.5" font-weight="700" fill="#102C3A">' + fmtMiCurto(d.tot) + '</text>';
   }
  });

  if (minY < 0 && maxY > 0){
   out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yZero.toFixed(1) + '" y2="' + yZero.toFixed(1) + '" stroke="#64748B" stroke-width="1.2"/>';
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
    ? '<div style="color:#CBD5E1;font-size:.73rem;margin-top:3px"><span>RP Não Liq. Exercício</span><b>' + fmtReaisMi(d.rpExec) + '</b></div>'
    : '';
   tip.innerHTML =
    '<strong>' + d.ano + ' · Caixa Líquida após RP · Exceto RPPS (' + escapeHTML(unid) + ')</strong>' +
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

  const valores = serie.flatMap(d => [d.com, d.sem]).filter(Number.isFinite);
  if (!valores.length){
   host.innerHTML = '<p class="fp-sf-empty">Sem registros de Resultado Primário (Anexo 06) entre 2019 e 2025 para este município.</p>';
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
   out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="' + (isZero ? '#94A3B8' : '#E7EFF2') + '" stroke-width="' + (isZero ? '1.3' : '1') + '"' + (isZero ? ' stroke-dasharray="4 3"' : '') + '/>';
   out += '<text x="' + (padL - 8) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end" font-size="12" fill="' + (isZero ? '#334155' : '#64748B') + '">' + (isZero ? '0' : fmtMiCurto(v)) + '</text>';
  }

  serie.forEach((d, j) => {
   out += '<text x="' + xPos(j).toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="12" font-weight="' + (j === serie.length - 1 ? '700' : '600') + '" fill="#48606E">' + d.ano + '</text>';
  });

  out += '<line data-sf-pcursor y1="' + padT + '" y2="' + (padT + plotH) + '" stroke="#94A3B8" stroke-width="1.2" stroke-dasharray="3 3" visibility="hidden"/>';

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
 }

 // ---------------------------------------------------------------------------
 // GRÁFICO 3: Despesas com Pessoal (2019–2025) — Barra (R$ mi) + Linha (%)
 // ---------------------------------------------------------------------------
 function renderGraficoPessoal(porAno){
  const host = el('fpSfGrafPessoal');
  if (!host) return;
  const ehExec = poderAtivo === 'exec';
  const nomePoder = ehExec ? 'Executivo' : 'Legislativo';
  const corBarra = ehExec ? COR_DTP_EXEC : COR_DTP_LEG;
  const limMaxPct = ehExec ? 54.0 : 6.0;
  const limPrudPct = ehExec ? 51.3 : 5.7;
  const limAlertaPct = ehExec ? 48.6 : 5.4;
  const unid = modoValor === 'real' ? 'R$ mi · dez/2026' : 'R$ mi · nominal';

  if (el('fpSfDtpSub')){
   el('fpSfDtpSub').textContent = nomePoder + ' · Despesa Total com Pessoal em ' + unid + ' (barras) e % sobre a RCL Ajustada (linha · limites LRF)';
  }
  if (el('fpSfDtpCorBarra')){
   el('fpSfDtpCorBarra').style.background = corBarra;
  }

  const serie = ANOS_PESSOAL.map(ano => {
   const r = porAno.get(ano);
   if (!r) return { ano, dtp: null, pctVal: null, rcl: null, limMax: null, limPrud: null, limAlerta: null, tem: false };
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
    tem: dtpRaw !== null || pctVal !== null
   };
  });

  const dtpVals = serie.map(d => d.dtp).filter(Number.isFinite);
  const pctVals = serie.map(d => d.pctVal).filter(Number.isFinite);
  if (!dtpVals.length && !pctVals.length){
   host.innerHTML = '<p class="fp-sf-empty">Sem registros de Despesas com Pessoal (' + nomePoder + ' · Anexo 01) entre 2019 e 2025 para este município.</p>';
   return;
  }

  const escVal = escalaNice(0, Math.max(0.01, ...dtpVals) * 1.12, 4);

  const minPctDados = pctVals.length ? Math.min(...pctVals) : 0;
  const maxPctDados = pctVals.length ? Math.max(...pctVals) : limMaxPct;
  const minPctRaw = ehExec ? Math.max(0, Math.min(minPctDados - 5, 30)) : 0;
  const maxPctRaw = Math.max(limMaxPct + (ehExec ? 3 : 0.6), maxPctDados + (ehExec ? 3 : 0.5));
  const escPct = escalaNice(minPctRaw, maxPctRaw, 4);

  const W = 900, H = 290, padL = 64, padR = 142, padT = 28, padB = 34;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const yVal = v => padT + plotH - ((v - escVal.minY) / (escVal.maxY - escVal.minY)) * plotH;
  const yPct = p => padT + plotH - ((p - escPct.minY) / (escPct.maxY - escPct.minY)) * plotH;
  const stepX = plotW / serie.length;
  const barW = Math.min(54, Math.max(24, stepX * 0.44));

  let out = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Despesas com Pessoal do ' + nomePoder + ' de 2019 a 2025 em R$ milhões e percentual da RCL">';
  out += '<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="transparent"/>';

  // Títulos discretos dos dois eixos Y
  out += '<text x="' + padL + '" y="14" font-size="10" font-weight="700" fill="' + corBarra + '">' + escapeHTML(unid) + '</text>';
  out += '<text x="' + (W - padR) + '" y="14" text-anchor="end" font-size="10" font-weight="700" fill="' + COR_PCT_LINHA + '">% sobre RCL Ajustada</text>';

  // Grade esquerda (R$ mi)
  for (let v = escVal.minY; v <= escVal.maxY + escVal.passo * 0.001; v += escVal.passo){
   const yy = yVal(v);
   const isZero = Math.abs(v) < 1e-6;
   out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="' + (isZero ? '#CBD7DD' : '#E7EFF2') + '" stroke-width="' + (isZero ? '1.2' : '1') + '"/>';
   out += '<text x="' + (padL - 8) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end" font-size="12" fill="#64748B">' + (isZero ? '0' : fmtMiCurto(v)) + '</text>';
  }

  // Eixo direito (% RCL)
  const decPctEixo = ehExec ? 0 : 1;
  for (let p = escPct.minY; p <= escPct.maxY + escPct.passo * 0.001; p += escPct.passo){
   const yy = yPct(p);
   out += '<text x="' + (W - padR + 8) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="start" font-size="12" fill="#48606E">' + nf(p, decPctEixo) + '%</text>';
  }

  // Linhas horizontais dos limites da LRF (com separação clara dos ticks do eixo direito)
  const limites = [
   { v: limMaxPct,    nome: 'Máx. ' + nf(limMaxPct, ehExec ? 0 : 1) + '%',   cor: '#B84A27' },
   { v: limPrudPct,   nome: 'Prud. ' + nf(limPrudPct, 1) + '%',              cor: '#D9784E' },
   { v: limAlertaPct, nome: 'Alerta ' + nf(limAlertaPct, 1) + '%',           cor: '#48606E' }
  ];
  const minGapLim = 15;
  const limYs = limites.map(l => yPct(l.v));
  const lblYs = limYs.slice();
  for (let i = 1; i < lblYs.length; i++){
   if (lblYs[i] - lblYs[i - 1] < minGapLim) lblYs[i] = lblYs[i - 1] + minGapLim;
  }
  limites.forEach((l, i) => {
   if (l.v < escPct.minY || l.v > escPct.maxY) return;
   const yy = limYs[i];
   out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="' + l.cor + '" stroke-opacity="0.56" stroke-width="1.15" stroke-dasharray="5 4"/>';
   out += '<line x1="' + (W - padR + 42) + '" y1="' + yy.toFixed(1) + '" x2="' + (W - padR + 52) + '" y2="' + lblYs[i].toFixed(1) + '" stroke="' + l.cor + '" stroke-opacity="0.52" stroke-width="1"/>';
   out += '<text x="' + (W - padR + 56) + '" y="' + (lblYs[i] + 3.5).toFixed(1) + '" text-anchor="start" font-size="9.8" font-weight="700" fill="' + l.cor + '">' + l.nome + '</text>';
  });

  out += '<rect data-sf-dband x="0" y="' + padT + '" width="' + Math.max(24, stepX - 8).toFixed(1) + '" height="' + plotH + '" rx="6" fill="#E3F4F1" fill-opacity="0.62" visibility="hidden"/>';

  // Barras de DTP (R$ mi)
  serie.forEach((d, j) => {
   const cx = padL + stepX * (j + 0.5);
   const xBar = cx - barW / 2;
   out += '<text x="' + cx.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="12" font-weight="' + (j === serie.length - 1 ? '700' : '600') + '" fill="#48606E">' + d.ano + '</text>';
   if (!Number.isFinite(d.dtp)) return;
   const yt = yVal(Math.max(0, d.dtp));
   const yb = yVal(0);
   out += '<path data-sf-dcol="' + j + '" d="' + pathBarraArredondada(xBar, yt, yb, barW, 5, true) + '" fill="' + corBarra + '" fill-opacity="0.78"/>';
   const barH = yb - yt;
   if (barH >= 20){
    out += '<text x="' + cx.toFixed(1) + '" y="' + (yb - 6).toFixed(1) + '" text-anchor="middle" font-size="9.5" font-weight="700" fill="#FFFFFF">' + fmtMiCurto(d.dtp) + '</text>';
   }
  });

  // Linha de % sobre a RCL Ajustada
  let dLinha = '', ligado = false;
  serie.forEach((d, j) => {
   if (!Number.isFinite(d.pctVal)){ ligado = false; return; }
   const cx = padL + stepX * (j + 0.5);
   dLinha += (ligado ? 'L' : 'M') + cx.toFixed(1) + ' ' + yPct(d.pctVal).toFixed(1) + ' ';
   ligado = true;
  });
  if (dLinha){
   out += '<path d="' + dLinha + '" fill="none" stroke="#FFFFFF" stroke-width="5.2" stroke-opacity="0.88" stroke-linejoin="round" stroke-linecap="round"/>';
   out += '<path d="' + dLinha + '" fill="none" stroke="' + COR_PCT_LINHA + '" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round"/>';
  }

  // Pontos e rótulos percentuais (com destaque visual automático acima do Limite de Alerta / Prudencial)
  serie.forEach((d, j) => {
   if (!Number.isFinite(d.pctVal)) return;
   const cx = padL + stepX * (j + 0.5);
   const cy = yPct(d.pctVal);
   const ehPrud = d.pctVal >= limPrudPct;
   const ehAlerta = !ehPrud && d.pctVal >= limAlertaPct;
   const corPt = ehPrud ? '#B84A27' : (ehAlerta ? '#D9784E' : COR_PCT_LINHA);
   const fillPt = (ehPrud || ehAlerta) ? corPt : '#FFFFFF';
   const strokePt = (ehPrud || ehAlerta) ? '#FFFFFF' : corPt;
   const rPt = (ehPrud || ehAlerta) ? '4.8' : '4.2';
   out += '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + rPt + '" fill="' + fillPt + '" stroke="' + strokePt + '" stroke-width="2.2"/>';
   const yTxt = Math.max(padT + 10, cy - 10);
   out += '<text x="' + cx.toFixed(1) + '" y="' + yTxt.toFixed(1) + '" text-anchor="middle" font-size="10.2" font-weight="750" fill="' + corPt + '" style="paint-order:stroke;stroke:#FFFFFF;stroke-width:3px;stroke-linejoin:round">' + nf(d.pctVal, ehExec ? 1 : 2) + '%</text>';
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
    band.setAttribute('x', (padL + stepX * j + 4).toFixed(1));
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
   const corFolga = folgaPp === null ? '#CBD5E1' : (folgaPp >= 0 ? '#86DCC3' : '#F5B595');

   tip.innerHTML =
    '<strong>' + d.ano + ' · Pessoal ' + nomePoder + ' (' + escapeHTML(unid) + ')</strong>' +
    '<div><span><i style="background:' + corBarra + '"></i>DTP (' + nomePoder + ')</span><b>' + fmtReaisMi(d.dtp) + '</b></div>' +
    '<div><span><i style="background:#FFFFFF;border:2px solid #86DCC3"></i>% sobre RCL Ajustada</span><b>' + (Number.isFinite(d.pctVal) ? nf(d.pctVal, 2) + '%' : '—') + '</b></div>' +
    '<div class="fp-rl-tip-sep"><span>RCL do Município</span><b>' + fmtReaisMi(d.rcl) + '</b></div>' +
    '<div style="color:#E2EEF2;font-size:.75rem"><span>Limite Máximo (' + nf(limMaxPct, ehExec ? 0 : 1) + '%)</span><b>' + fmtReaisMi(d.limMax) + '</b></div>' +
    '<div style="color:#E2EEF2;font-size:.75rem"><span>Limite Prudencial (' + nf(limPrudPct, 1) + '%)</span><b>' + fmtReaisMi(d.limPrud) + '</b></div>' +
    '<div style="color:#E2EEF2;font-size:.75rem"><span>Limite de Alerta (' + nf(limAlertaPct, 1) + '%)</span><b>' + fmtReaisMi(d.limAlerta) + '</b></div>' +
    '<div class="fp-rl-tip-sep" style="color:' + corFolga + '"><span>Margem LRF</span><b>' + folgaTxt + '</b></div>';
   posicionarTooltip(host, tip, ev);
  };
  svg.onpointerleave = () => {
   tip.hidden = true;
   band?.setAttribute('visibility', 'hidden');
   dot?.setAttribute('visibility', 'hidden');
   svg.querySelectorAll('[data-sf-dcol]').forEach(p => p.classList.remove('fp-rl-bar-hover'));
  };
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
  renderGraficoPessoal(porAno);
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
   const rows = await carregarDadosMunicipio(cod);
   if (seq !== reqSeq) return;
   codigoAtual = cod;
   dadosAtuais = rows;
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
const panoramaSiconfiEquilibrio = criarPanoramaSiconfiEquilibrio();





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

 let esfera='M',ufEscolhida=ufAtiva(),unidade='pct';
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

  let maxPct=0,maxAbs=0;
  for(const d of porAno.values()){
   const n=d.faixas.length;
   for(let i=0;i<n;i++){
    const vh=d.h[i]||0,vm=d.m[i]||0;
    maxAbs=Math.max(maxAbs,vh,vm);
    maxPct=Math.max(maxPct,100*vh/d.total,100*vm/d.total);
   }
  }

  return {
   nome:row?.nome||(esfera==='BR'?'Brasil':esfera==='E'?(UFS_NOMES[ufEscolhida]||ufEscolhida):municipio.nome),
   uf:row?.uf||(esfera==='BR'?'BR':ufEscolhida),
   fonte:row?.fonte||'',
   anos:anosValidos,porAno,maxPct:maxPct||1,maxAbs:maxAbs||1
  };
 }

 function montarLinhasPiramide(faixas){
  const host=el('demPiramideRows');
  if(!host)return;
  const rev=faixas.map((f,i)=>({f,i})).reverse();
  host.innerHTML=rev.map(({f,i},pos)=>
   '<div class="dem-pyr-row" data-faixa-idx="'+i+'" style="--wave-delay:'+(pos*14)+'ms">'+
    '<div class="dem-bar-track is-left"><div class="dem-bar dem-bar-h"></div></div>'+
    '<span class="dem-age-label">'+escapeHTML(f)+'</span>'+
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
   slider.setAttribute('aria-label','Selecionar ano entre '+dadosAtuais.anos[0]+' e '+dadosAtuais.anos.at(-1));
   const prog=dadosAtuais.anos.length>1?(100*idxAno/(dadosAtuais.anos.length-1)):0;
   slider.style.setProperty('--dem-prog',prog.toFixed(1)+'%');
  }
  if(el('demAnoDisplay'))el('demAnoDisplay').textContent=String(ano);
  if(el('demEnteBadge'))el('demEnteBadge').textContent=enteRotulo+' · '+rotuloTipoAno(ano);
  el('demPiramideTitulo').textContent='Pirâmide Etária ('+ano+') · '+enteRotulo;
  el('demPiramideSub').textContent='Distribuição por faixas etárias quinquenais e sexo (escala fixa '+dadosAtuais.anos[0]+'–'+dadosAtuais.anos.at(-1)+')';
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
  const escala=unidade==='pct'?dadosAtuais.maxPct*1.05:dadosAtuais.maxAbs*1.05;
  rowsHost?.querySelectorAll('.dem-pyr-row').forEach(row=>{
   const i=Number(row.dataset.faixaIdx);
   const vh=unidade==='pct'?(100*(d.h[i]||0)/d.total):(d.h[i]||0);
   const vm=unidade==='pct'?(100*(d.m[i]||0)/d.total):(d.m[i]||0);
   row.querySelector('.dem-bar-h').style.width=Math.min(100,100*vh/escala).toFixed(2)+'%';
   row.querySelector('.dem-bar-m').style.width=Math.min(100,100*vm/escala).toFixed(2)+'%';
  });

  const fmtEixo=v=>unidade==='pct'?nf(v,1)+'%':new Intl.NumberFormat('pt-BR',{notation:'compact',maximumFractionDigits:1}).format(v);
  el('demPiramideAxis').innerHTML=
   '<div class="dem-axis-side"><span>'+fmtEixo(escala)+'</span><span>'+fmtEixo(escala/2)+'</span><span>0</span></div>'+
   '<span class="dem-axis-center">'+(unidade==='pct'?'% pop.':'hab.')+'</span>'+
   '<div class="dem-axis-side"><span>0</span><span>'+fmtEixo(escala/2)+'</span><span>'+fmtEixo(escala)+'</span></div>';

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
 document.querySelectorAll('[data-dem-unit]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   unidade=btn.dataset.demUnit;
   document.querySelectorAll('[data-dem-unit]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
   renderizarAno();
  });
 });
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
const demografiaModule=criarDemografia();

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
   out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="#E5EEF0"/>';
   out += '<text x="' + (padL - 8) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end">' + fmtEixo(v, stMoeda) + '</text>';
  }
  out += '<line data-evo-cursor y1="' + padT + '" y2="' + (padT + plotH) + '" stroke="#94A3B8" stroke-width="1.2" stroke-dasharray="3 3" visibility="hidden"/>';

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
     cor: '#64748B',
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
   if (d) out += '<path d="' + d + '" fill="none" stroke="#64748B" stroke-width="2" stroke-dasharray="5 4"/>';
   benchLine.vals.forEach((v, j) => {
    if (!Number.isFinite(v)) return;
    const cx = padL + stepX * (j + 0.5);
    out += '<circle data-evo-col="' + j + '" class="evo-pt" cx="' + cx.toFixed(1) + '" cy="' + yPos(v).toFixed(1) + '" r="3.4" fill="#FFFFFF" stroke="#64748B" stroke-width="1.8"/>';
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
   out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="#E5EEF0"/>';
   const lbl = isPercentual ? ((v > 0.05 ? '+' : '') + nf(v, 0) + '%') : fmtEixo(v, st);
   out += '<text x="' + (padL - 8) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end">' + lbl + '</text>';
  }
  const linhaRef = isPercentual ? 0 : (refLineVal != null ? refLineVal : (minY < 0 && maxY > 0 ? 0 : null));
  if (linhaRef != null && linhaRef >= minY && linhaRef <= maxY){
   const yr = yPos(linhaRef);
   out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yr.toFixed(1) + '" y2="' + yr.toFixed(1) + '" stroke="#64748B" stroke-dasharray="4 3"/>';
  }
  out += '<line data-evo-cursor y1="' + padT + '" y2="' + (padT + plotH) + '" stroke="#64748B" stroke-width="1.25" stroke-dasharray="3 3" visibility="hidden"/>';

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
   out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="#E5EEF0"/>';
   out += '<text x="' + (padL - 8) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end">' + fmtEixo(v, stMoeda) + '</text>';
  }
  if (minY < 0 && maxY > 0){
   out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + y0.toFixed(1) + '" y2="' + y0.toFixed(1) + '" stroke="#64748B" stroke-dasharray="4 3"/>';
  }
  out += '<line data-evo-cursor y1="' + padT + '" y2="' + (padT + plotH) + '" stroke="#64748B" stroke-width="1.25" stroke-dasharray="3 3" visibility="hidden"/>';

  if (poupSerie){
   anosSel.forEach((ano, j) => {
    const val = poupSerie.vals[j];
    if (!Number.isFinite(val)) return;
    const cx = padL + stepX * (j + 0.5);
    const yv = yPos(val);
    const yTop = Math.min(yv, y0), h = Math.max(1.5, Math.abs(yv - y0));
    const cor = val >= 0 ? poupSerie.cor : '#B84A27';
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
     cor: vp >= 0 ? poupSerie.cor : '#B84A27',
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
   const cor = row.querySelector('.evo-hbar-fill')?.style.background || '#007F73';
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
   { key: 'tributaria_propria', label: 'Tributária Própria', cor: '#007F73' },
   { key: 'transferencias_correntes', label: 'Transferências Correntes', cor: '#102C3A' },
   { key: 'outras_correntes', label: 'Outras Correntes', cor: '#B84A27' },
   { key: 'receitas_capital', label: 'Capital', cor: '#86DCC3' }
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
   { key: 'iss', label: 'ISS', cor: '#007F73' },
   { key: 'iptu', label: 'IPTU', cor: '#102C3A' },
   { key: 'itbi', label: 'ITBI', cor: '#B84A27' },
   { key: 'irrf', label: 'IRRF', cor: '#5CA9A0' }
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
   { label: 'Cota ICMS', raw: tr.cota_icms_bruta?.[lastIdx] ?? 0, cor: '#102C3A' },
   { label: 'Fundeb', raw: tr.fundeb_recebido?.[lastIdx] ?? 0, cor: '#007F73' },
   { label: 'FPM', raw: tr.fpm?.[lastIdx] ?? 0, cor: '#2F9E92' },
   { label: 'SUS / FNAS', raw: tr.sus_fnas?.[lastIdx] ?? 0, cor: '#B84A27' },
   { label: 'IPVA', raw: tr.ipva?.[lastIdx] ?? 0, cor: '#D9784E' }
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
   { key: 'pessoal_3_1', label: 'Pessoal e Encargos (3.1)', cor: '#102C3A' },
   { key: 'custeio_3_3', label: 'Custeio / Outras Correntes (3.3)', cor: '#007F73' },
   { key: 'investimentos_4_4', label: 'Investimentos (4.4)', cor: '#86DCC3' },
   { key: 'divida_3_2_4_6', label: 'Dívida (3.2 + 4.6)', cor: '#B84A27' }
  ];
  if (idxs.some(i => Number.isFinite(Number(outDesp[i])) && Number(outDesp[i]) > 0.01)){
   def2.push({ key: 'outras_despesas', label: 'Outras Despesas', cor: '#94A3B8' });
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
    { label: 'Saúde', raw: Number(fnMap.saude_10?.[idxUsar]) || 0, cor: '#007F73' },
    { label: 'Educação', raw: Number(fnMap.educacao_12?.[idxUsar]) || 0, cor: '#102C3A' },
    { label: 'Urbanismo', raw: Number(fnMap.urbanismo_15?.[idxUsar]) || 0, cor: '#2F9E92' },
    { label: 'Administração', raw: Number(fnMap.administracao_04?.[idxUsar]) || 0, cor: '#B84A27' },
    { label: 'Assistência Social', raw: Number(fnMap.assistencia_social_08?.[idxUsar]) || 0, cor: '#D9784E' },
    { label: 'Previdência', raw: Number(fnMap.previdencia_09?.[idxUsar]) || 0, cor: '#48606E' }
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
    fnPrincipais.push({ label: 'Outras funções', raw: restoFn, cor: '#94A3B8' });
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
   { key: 'poup', label: 'Poupança Corrente', cor: '#007F73' },
   { key: 'inv', label: 'Investimentos', cor: '#102C3A' }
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
   svg.innerHTML = `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" fill="#64748B" font-size="13">${escapeHTML(opts.msgVazio || 'Sem dados de 2025 disponíveis para esta rubrica.')}</text>`;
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
   parts.push(`<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="#E6EEF2" stroke-width="1"/>`);
   const lblY = 'R$ ' + nf(tv, 0);
   parts.push(`<text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="#526775">${escapeHTML(lblY)}</text>`);
  }

  // Grade X
  for (const tx of ticksX){
   const x = xOf(tx);
   if (x < padL - 2 || x > W - padR + 2) continue;
   parts.push(`<line x1="${x.toFixed(1)}" y1="${padT}" x2="${x.toFixed(1)}" y2="${H - padB}" stroke="#F1F5F8" stroke-width="1"/>`);
   parts.push(`<text x="${x.toFixed(1)}" y="${H - padB + 15}" text-anchor="middle" fill="#526775">${escapeHTML(fmtPopCurto(tx))}</text>`);
  }

  // Eixos e títulos discretos
  parts.push(`<line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="#CBD5E1" stroke-width="1"/>`);
  parts.push(`<line x1="${padL}" y1="${padT}" x2="${padL}" y2="${H - padB}" stroke="#CBD5E1" stroke-width="1"/>`);
  parts.push(`<text x="${(padL + W - padR) / 2}" y="${H - 5}" text-anchor="middle" fill="#64748B">População (2025${usarLogX ? ' · escala logarítmica' : ''})</text>`);

  // Linha da mediana do recorte
  if (Number.isFinite(medRecorte) && medRecorte >= minY && medRecorte <= maxY){
   const ym = yOf(medRecorte);
   parts.push(`<line x1="${padL}" y1="${ym.toFixed(1)}" x2="${W - padR}" y2="${ym.toFixed(1)}" stroke="#64748B" stroke-width="1.4" stroke-dasharray="5 4"/>`);
   parts.push(`<text x="${W - padR - 4}" y="${(ym - 5).toFixed(1)}" text-anchor="end" fill="#475569">Mediana: ${escapeHTML(fmtReaisPc(medRecorte, 0))}/hab</text>`);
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

   let fill = '#6E95A4', fillOp = pontos.length > 180 ? '0.52' : '0.68', stroke = '#FFFFFF', sw = '0.8';
   if (isSel){
    fill = '#B84A27'; fillOp = '0.96'; stroke = '#FFFFFF'; sw = '2';
   } else if (isSameUf){
    fill = '#007F73'; fillOp = '0.80'; stroke = '#FFFFFF'; sw = '1';
   }

   if (isSel){
    parts.push(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(r + 4.5).toFixed(1)}" fill="none" stroke="#B84A27" stroke-opacity="0.35" stroke-width="2" pointer-events="none"/>`);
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
   parts.push(`<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" fill="#102C3A" font-weight="600" stroke="#FFFFFF" stroke-width="3.5" paint-order="stroke" pointer-events="none">${escapeHTML(rotuloSel)}</text>`);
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
     '<div class="evo-tooltip-row"><span class="evo-tooltip-lbl"><i style="background:' + (item.isSel ? '#B84A27' : '#007F73') + '"></i>' + escapeHTML(rubLabel) + ' (2025)</span><b>' + escapeHTML(fmtReaisPc(d[campo], 2)) + '/hab</b></div>' +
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
const evolucaoModule = criarEvolucaoFinanceira();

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
 function obterTotaisNacionaisTransicao(){
  if (cacheTotaisNacionaisMun) return cacheTotaisNacionaisMun;
  const somaMunNom = new Map();
  for (let ano = 2019; ano <= 2025; ano++) somaMunNom.set(ano, 0);
  for (const p of perfisMunicipais){
   for (const r of (p.receitas || [])){
    const y = Number(r[0]);
    if (y >= 2019 && y <= 2025){
     const s = (Number(r[1]) || 0) + (Number(r[2]) || 0);
     somaMunNom.set(y, somaMunNom.get(y) + s / 1e6);
    }
   }
  }
  const tot2026Mun = (nacional2026?.totais?.[0] || 0) + (nacional2026?.totais?.[1] || 0);
  somaMunNom.set(2026, tot2026Mun);

  const somaTodosNom = new Map();
  const natArr = Array.isArray(fatos?.national) ? fatos.national : [];
  for (let i = 0; i < 7; i++){
   const y = 2019 + i;
   const v = natArr[i];
   somaTodosNom.set(y, Number.isFinite(v) && v > 0 ? v : somaMunNom.get(y) * 2.55);
  }
  const tot2026All = (nacional2026?.totais || []).reduce((a, b) => a + (Number(b) || 0), 0);
  somaTodosNom.set(2026, tot2026All || somaMunNom.get(2026) * 2.55);

  cacheTotaisNacionaisMun = { somaMunNom, somaTodosNom };
  return cacheTotaisNacionaisMun;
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
     sit = y === 2026 ? (a.situacao || 'Estimado 2026') : (y <= 2028 ? 'Projetado (100%)' : 'Extinção (' + Math.round(fracao * 100) + '%)');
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
    height: plotH, fill: '#FDF2F3', opacity: 0.75
   }));
   const lb = svgEl('text', { x: W - m.r - 4, y: m.t + 12, 'text-anchor': 'end', fill: '#B8434F', 'font-weight': '700' });
   lb.textContent = 'Redução 2029–2032';
   svg.appendChild(lb);
  }

  // Grade Y
  const ticks = 4;
  for (let i = 0; i <= ticks; i++){
   const val = yMin + (span * i) / ticks;
   const yy = yPos(val);
   svg.appendChild(svgEl('line', { x1: m.l, x2: W - m.r, y1: yy, y2: yy, stroke: '#E4EDF1', 'stroke-width': 1 }));
   const tx = svgEl('text', { x: m.l - 6, y: yy + 3.5, 'text-anchor': 'end' });
   tx.textContent = (val > 0 ? '+' : '') + nf(val, 0) + '%';
   svg.appendChild(tx);
  }

  // Linha zero
  const y0 = yPos(0);
  svg.appendChild(svgEl('line', { x1: m.l, x2: W - m.r, y1: y0, y2: y0, stroke: '#94A3B8', 'stroke-width': 1.2, 'stroke-dasharray': '4 3' }));

  const series = [
   { key: 'varIss', label: 'ISS (var. real)', cor: '#007F73' },
   { key: 'varIcms', label: 'Cota ICMS (var. real)', cor: '#2B6CB0' }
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
    svg.appendChild(svgEl('circle', { cx: xPos(idx), cy: yPos(v), r: 3.3, fill: s.cor, stroke: '#fff', 'stroke-width': 1 }));
   });
  }

  // Eixo X e zonas de hover
  const stepX = plotW / Math.max(1, valid.length - 1);
  valid.forEach((r, idx) => {
   const cx = xPos(idx);
   if (idx === 0 || idx === valid.length - 1 || r.y % 2 === 0 || r.y === 2029){
    const tx = svgEl('text', { x: cx, y: H - 8, 'text-anchor': 'middle' });
    tx.textContent = String(r.y);
    svg.appendChild(tx);
   }
   const hit = svgEl('rect', {
    x: cx - stepX / 2, y: m.t, width: Math.max(14, stepX), height: plotH,
    fill: 'transparent', style: 'cursor:crosshair'
   });
   hit.onmousemove = ev => {
    mostrarTip(ev, 'Crescimento Real em ' + r.y, r.sit, [
     { cor: '#007F73', label: 'ISS (var. real)', val: fmtSignedPct(r.varIss, 1), extra: fmtMi(r.iss, 1) },
     { cor: '#2B6CB0', label: 'Cota ICMS (var. real)', val: fmtSignedPct(r.varIcms, 1), extra: fmtMi(r.icms, 1) }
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
   svg.appendChild(svgEl('line', { x1: m.l, x2: W - m.r, y1: yy, y2: yy, stroke: '#E4EDF1', 'stroke-width': 1 }));
   const tx = svgEl('text', { x: m.l - 6, y: yy + 3.5, 'text-anchor': 'end' });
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

   svg.appendChild(svgEl('rect', { x: cx - barW / 2, y: yIcms, width: barW, height: Math.max(0, hIcms), fill: '#2B6CB0', opacity: op, rx: 1 }));
   svg.appendChild(svgEl('rect', { x: cx - barW / 2, y: yIss, width: barW, height: Math.max(0, hIss), fill: '#007F73', opacity: op, rx: 2 }));

   if (r.y >= 2028 && r.somaSem != null){
    dSem += (dSem ? ' L ' : 'M ') + cx.toFixed(1) + ' ' + yPos(r.somaSem).toFixed(1);
   }
   if (idx === 0 || idx === valid.length - 1 || r.y % 2 === 0 || r.y === 2029){
    const tx = svgEl('text', { x: cx, y: H - 8, 'text-anchor': 'middle' });
    tx.textContent = String(r.y);
    svg.appendChild(tx);
   }
  });

  if (dSem){
   svg.appendChild(svgEl('path', { d: dSem, fill: 'none', stroke: '#64748B', 'stroke-width': 2.2, 'stroke-dasharray': '5 4' }));
  }

  valid.forEach((r, idx) => {
   const cx = m.l + (idx + 0.5) * slotW;
   const hit = svgEl('rect', { x: cx - slotW / 2, y: m.t, width: slotW, height: plotH, fill: 'transparent', style: 'cursor:crosshair' });
   hit.onmousemove = ev => {
    const linhas = [
     { cor: '#007F73', label: 'ISS efetivo', val: fmtMi(r.iss, 2) },
     { cor: '#2B6CB0', label: 'Cota ICMS efetiva', val: fmtMi(r.icms, 2) }
    ];
    if (r.y >= 2029 && r.somaSem != null){
     linhas.push({ cor: '#64748B', label: 'Sem redução (100%)', val: fmtMi(r.somaSem, 2) });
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
    '<p>A partir de 2029, inicia-se a escada constitucional de extinção (−10 p.p./ano até 60% em 2032). Em <strong>2032</strong>, a arrecadação remanescente de ISS + ICMS recua para <strong>' + fmtMi(r32.soma, 2) + '</strong> — uma redução direta de <strong>' + fmtMi(perda32, 2) + '</strong> frente ao que seria arrecadado sem a reforma, parcela que passa a ser compensada pelo Fundo de Transição, IBS no destino e Seguro-Receita até a extinção definitiva em <strong>1º de janeiro de 2033</strong>.</p>';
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
    sit = model.cenario?.tipoBase === 'fechado' ? 'Fechamento 2026' : 'Estimado 2026';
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
   svg.appendChild(svgEl('line', { x1: m.l, x2: W - m.r, y1: yy, y2: yy, stroke: '#E4EDF1', 'stroke-width': 1 }));
   const tx = svgEl('text', { x: m.l - 6, y: yy + 3.5, 'text-anchor': 'end' });
   tx.textContent = val >= 1000 ? nf(val / 1000, 1) + ' bi' : nf(val, 0);
   svg.appendChild(tx);
  }

  rows.forEach((r, idx) => {
   const cx = m.l + (idx + 0.5) * slotW;
   const hIcms = ((r.icms || 0) / maxV) * plotH;
   const hIss = ((r.iss || 0) / maxV) * plotH;
   const yIcms = m.t + plotH - hIcms;
   const yIss = yIcms - hIss;
   svg.appendChild(svgEl('rect', { x: cx - barW / 2, y: yIcms, width: barW, height: Math.max(0, hIcms), fill: '#2B6CB0', rx: 1 }));
   svg.appendChild(svgEl('rect', { x: cx - barW / 2, y: yIss, width: barW, height: Math.max(0, hIss), fill: '#007F73', rx: 2 }));
   const lb = svgEl('text', { x: cx, y: H - 8, 'text-anchor': 'middle' });
   lb.textContent = String(r.y);
   svg.appendChild(lb);

   const hit = svgEl('rect', { x: cx - slotW / 2, y: m.t, width: slotW, height: plotH, fill: 'transparent', style: 'cursor:crosshair' });
   hit.onmousemove = ev => {
    mostrarTip(ev, 'Base Histórica · ' + r.y, r.sit, [
     { cor: '#007F73', label: 'ISS', val: fmtMi(r.iss, 2) },
     { cor: '#2B6CB0', label: 'Cota Bruta ICMS', val: fmtMi(r.icms, 2) }
    ], { label: 'Soma ISS + ICMS', val: fmtMi(r.soma, 2) });
   };
   hit.onmouseleave = esconderTip;
   svg.appendChild(hit);
  });
 }

 function desenharGraficoPartTransicao(svg, rows, mediaPart){
  if (!svg) return;
  const W = 560, H = 248, m = { t: 20, r: 18, b: 30, l: 62 };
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
   svg.appendChild(svgEl('line', { x1: m.l, x2: W - m.r, y1: yy, y2: yy, stroke: '#E4EDF1', 'stroke-width': 1 }));
   const tx = svgEl('text', { x: m.l - 6, y: yy + 3.5, 'text-anchor': 'end' });
   tx.textContent = nf(val, val >= 1 ? 2 : 4) + '%';
   svg.appendChild(tx);
  }

  // Linha tracejada da média 2019-2026
  if (mediaPart != null){
   const ym = yPos(mediaPart);
   svg.appendChild(svgEl('line', { x1: m.l, x2: W - m.r, y1: ym, y2: ym, stroke: '#B8434F', 'stroke-width': 2, 'stroke-dasharray': '6 4' }));
   const tag = svgEl('text', { x: W - m.r - 4, y: Math.max(m.t + 11, ym - 5), 'text-anchor': 'end', fill: '#B8434F', 'font-weight': '700' });
   tag.textContent = 'Média 19–26: ' + nf(mediaPart, 4) + '%';
   svg.appendChild(tag);
  }

  let d = '';
  rows.forEach((r, idx) => {
   if (r.partMun == null) return;
   d += (d ? ' L ' : 'M ') + xPos(idx).toFixed(1) + ' ' + yPos(r.partMun).toFixed(1);
  });
  if (d) svg.appendChild(svgEl('path', { d, fill: 'none', stroke: '#007F73', 'stroke-width': 2.6 }));

  const stepX = plotW / Math.max(1, rows.length - 1);
  rows.forEach((r, idx) => {
   const cx = xPos(idx);
   if (r.partMun != null){
    svg.appendChild(svgEl('circle', { cx, cy: yPos(r.partMun), r: 4, fill: '#007F73', stroke: '#fff', 'stroke-width': 1.5 }));
   }
   const lb = svgEl('text', { x: cx, y: H - 8, 'text-anchor': 'middle' });
   lb.textContent = String(r.y);
   svg.appendChild(lb);

   const hit = svgEl('rect', { x: cx - stepX / 2, y: m.t, width: Math.max(20, stepX), height: plotH, fill: 'transparent', style: 'cursor:crosshair' });
   hit.onmousemove = ev => {
    mostrarTip(ev, 'Participação Nacional · ' + r.y, r.sit, [
     { cor: '#007F73', label: 'Fatia nos Municípios', val: nf(r.partMun, 5) + '%' },
     { cor: '#102C3A', label: 'Fatia no Total Entes', val: nf(r.partAll, 5) + '%' },
     { cor: '#B8434F', label: 'Média 2019–2026 (Mun.)', val: nf(mediaPart, 5) + '%' }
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
  const W = 560, H = 250, m = { t: 20, r: 18, b: 30, l: 58 };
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
   svg.appendChild(svgEl('line', { x1: m.l, x2: W - m.r, y1: yy, y2: yy, stroke: '#E4EDF1', 'stroke-width': 1 }));
   const tx = svgEl('text', { x: m.l - 6, y: yy + 3.5, 'text-anchor': 'end' });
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

  const marcos = new Set([2029, 2033, 2040, 2050, 2060, 2070, 2078, 2090, 2100]);
  pontos.forEach((p, idx) => {
   const cx = xPos(idx);
   if (marcos.has(p.y)){
    svg.appendChild(svgEl('circle', { cx, cy: yPos(p.v), r: 3.4, fill: opts.cor, stroke: '#fff', 'stroke-width': 1.2 }));
    if ([2029, 2040, 2050, 2060, 2078, 2090, 2100].includes(p.y)){
     const lb = svgEl('text', { x: cx, y: H - 8, 'text-anchor': 'middle' });
     lb.textContent = String(p.y);
     svg.appendChild(lb);
    }
   }
  });

  // Linha guia de hover
  const vLine = svgEl('line', { x1: 0, x2: 0, y1: m.t, y2: m.t + plotH, stroke: '#102C3A', 'stroke-width': 1, 'stroke-dasharray': '3 3', opacity: 0 });
  const dot = svgEl('circle', { cx: 0, cy: 0, r: 5, fill: opts.cor, stroke: '#fff', 'stroke-width': 2, opacity: 0 });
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
   { label: 'Referência Cheia', pct: 100, cor: '#94A3B8', aliqTot: dados.refTotal, aliqMun: dados.refMun },
   { label: 'Média Brasil', pct: dados.mediaBR * 100, cor: '#102C3A', aliqTot: dados.mediaBR * dados.refTotal, aliqMun: dados.mediaBR * dados.refMun },
   { label: 'Estado (' + dados.uf + ')', pct: dados.etaUF * 100, cor: '#2B6CB0', aliqTot: dados.etaUF * dados.refTotal, aliqMun: dados.etaUF * dados.refMun },
   { label: dados.cidade, pct: dados.fatorMun * 100, cor: '#007F73', aliqTot: dados.fatorMun * dados.refTotal, aliqMun: dados.fatorMun * dados.refMun }
  ];

  // Grid X (0% a 100%)
  for (let p = 0; p <= 100; p += 25){
   const xx = m.l + (p / 100) * plotW;
   svg.appendChild(svgEl('line', { x1: xx, x2: xx, y1: m.t, y2: m.t + plotH, stroke: '#E4EDF1', 'stroke-width': 1 }));
   const tx = svgEl('text', { x: xx, y: H - 6, 'text-anchor': 'middle' });
   tx.textContent = p + '%';
   svg.appendChild(tx);
  }

  const rowH = plotH / barras.length;
  barras.forEach((b, i) => {
   const cy = m.t + i * rowH + rowH / 2;
   const bh = Math.min(26, rowH * 0.56);
   const bw = Math.max(2, (Math.min(100, b.pct) / 100) * plotW);

   const lbl = svgEl('text', { x: m.l - 10, y: cy + 4, 'text-anchor': 'end', fill: i === 3 ? '#00685E' : '#182D3A', 'font-weight': i === 3 ? '750' : '600' });
   lbl.textContent = b.label.length > 20 ? b.label.slice(0, 19) + '…' : b.label;
   svg.appendChild(lbl);

   svg.appendChild(svgEl('rect', { x: m.l, y: cy - bh / 2, width: plotW, height: bh, fill: '#F1F5F8', rx: 5 }));
   const rect = svgEl('rect', { x: m.l, y: cy - bh / 2, width: bw, height: bh, fill: b.cor, rx: 5, style: 'cursor:pointer' });
   rect.onmousemove = ev => {
    mostrarTip(ev, b.label, 'Fator sobre alíquota de referência', [
     { cor: b.cor, label: '% da Alíquota de Referência', val: nf(b.pct, 2) + '%' },
     { cor: '#102C3A', label: 'IBS Efetivo Total (s/ ' + nf(dados.refTotal, 1) + '%)', val: nf(b.aliqTot, 2) + '%' },
     { cor: '#007F73', label: 'IBS Efetivo Mun. (s/ ' + nf(dados.refMun, 1) + '%)', val: nf(b.aliqMun, 2) + '%' }
    ]);
   };
   rect.onmouseleave = esconderTip;
   svg.appendChild(rect);

   const valTxt = svgEl('text', { x: m.l + bw + 7, y: cy + 4, 'text-anchor': 'start', fill: '#102C3A', 'font-weight': '750' });
   valTxt.textContent = nf(b.pct, 1) + '%';
   svg.appendChild(valTxt);
  });
 }

 function renderIbsMunicipal(){
  if (!model || !municipio) return;
  const serie = model.years.filter(z => z.y >= 2029 && z.y <= 2100);
  if (!serie.length) return;
  const y29 = serie[0];
  const y33 = serie.find(z => z.y === 2033) || y29;
  const y78 = serie.find(z => z.y === 2078) || serie.at(-1);
  const y100 = serie.at(-1);

  document.querySelectorAll('[data-nt-cidade]').forEach(s => { s.textContent = municipio.nome; });
  if (el('ibsMunSub')) el('ibsMunSub').textContent = 'Arrecadação própria do IBS no destino de ' + municipio.nome + ' (' + ufAtiva() + '), fatia nacional (2029–2100) e alíquota efetiva provável.';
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
    el('ibsMunNotaCenario').innerHTML =
     '<strong>Cenário modelo aplicado — Cenário Projetado (' + escapeHTML(nomePresetAtivo()) + '):</strong> os valores exibidos no gráfico acima correspondem ao <strong>Cenário Projetado</strong> atualmente configurado na aba <em>Projeção</em> (' + modoMonetarioTxt + '). ' +
     'Esse cenário combina <strong>crescimento real da receita nacional do IBS de ' + nf(cenarioAtivo.receitaNacional, 2) + '% a.a.</strong> a partir de 2029 (e variação real municipal de 2027–2028 de ' + nf(cenarioAtivo.iss, 1) + '% no ISS e ' + nf(cenarioAtivo.icms, 1) + '% no ICMS), <strong>projeção demográfica dinâmica</strong> (<em>' + escapeHTML(popRotulo) + '</em>), <strong>alíquota de referência municipal plena de ' + nf(aliqPlenaAtiva.municipal, 2) + '%</strong> (' + localMTxt + ') e participação configurada em <strong>' + nf(cenarioAtivo.participacao, 1) + '%</strong> do índice da matriz <strong>' + escapeHTML(destRotulo) + '</strong>, aplicando integralmente a transição federativa da LC 214/2025 e LC 227/2026.';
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

  if (el('ibsMunKpis')){
   el('ibsMunKpis').innerHTML =
    '<div class="nt-kpi is-accent"><small>IBS Municipal em 2033</small><strong>' + fmtMi(y33.ibsMunicipal, 2) + '</strong><span>1º ano de extinção de ISS/ICMS (' + nf(y33.fracaoDestino * 100, 1) + '% no destino)</span></div>' +
    '<div class="nt-kpi is-accent"><small>IBS Municipal em 2078 (Pleno)</small><strong>' + fmtMi(y78.ibsMunicipal, 2) + '</strong><span>Fim do Fundo de Transição (' + nf(y78.fracaoDestino * 100, 2) + '% no destino)</span></div>' +
    '<div class="nt-kpi"><small>Fatia no IBS Mun. Nacional</small><strong>' + nf((y29.wMunNacional || 0) * 100, 4) + '%</strong><span>Em 2100: ' + nf((y100.wMunNacional || 0) * 100, 4) + '% (projeção dinâmica)</span></div>' +
    '<div class="nt-kpi"><small>Alíquota Efetiva Provável</small><strong>' + nf(fatorMun * 100, 1) + '% da ref.</strong><span>' + nf(aliqEfetivaTotal, 2) + '% total (' + nf(aliqEfetivaMun, 2) + '% municipal)</span></div>';
  }

  desenharCurvaLonga(el('ibsMunSvgVal'), serie.map(z => ({ y: z.y, v: z.ibsMunicipal, z })), {
   cor: '#007F73', fill: '#007F73', zeroBase: true,
   fmtY: v => v >= 1000 ? nf(v / 1000, 1) + ' bi' : nf(v, 0),
   tipTitulo: 'IBS Municipal', tipSub: unidadeDaSerie(model.cenario),
   tipLinhas: p => [
    { cor: '#007F73', label: 'IBS Próprio no Destino', val: fmtMi(p.v, 2) },
    { cor: '#102C3A', label: 'Fração livre no destino', val: nf(p.z.fracaoDestino * 100, 2) + '%' },
    { cor: '#2B6CB0', label: 'Alíquota ref. municipal', val: nf(p.z.aliquotaMunicipal, 2) + '%' }
   ],
   tipFoot: p => ({ label: 'Fatia Nacional', val: nf((p.z.wMunNacional || 0) * 100, 5) + '%' })
  });

  desenharCurvaLonga(el('ibsMunSvgShare'), serie.map(z => ({ y: z.y, v: (z.wMunNacional || 0) * 100, z })), {
   cor: '#102C3A', fill: '#2B6CB0', zeroBase: false,
   fmtY: v => nf(v, v >= 1 ? 2 : 4) + '%',
   tipTitulo: 'Fatia Nacional (IBS Mun.)', tipSub: rotuloBaseDestino(),
   tipLinhas: p => [
    { cor: '#102C3A', label: 'Participação nacional (c/ DF)', val: nf(p.v, 5) + '%' },
    { cor: '#007F73', label: 'Entre 5.569 municípios (s/ DF)', val: nf((p.z.wMunEntreMunicipios || 0) * 100, 5) + '%' }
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
   el('ibsMunAliqTexto').innerHTML =
    '<span class="nt-eyebrow">Carga Efetiva Estimada · POF 2024–2025 &amp; LC 214/2025</span>' +
    '<div class="nt-aliq-big">' + nf(fatorMun * 100, 2) + '% <span style="font-size:.9rem;font-weight:600;color:#48606E">da alíquota de referência</span></div>' +
    '<div class="nt-aliq-formula"><strong>Sobre a referência de ' + nf(refTotal, 1) + '%</strong> (' + nf(refMun, 1) + '% mun. + ' + nf(aliqPlena.estadual, 1) + '% est.):<br>' +
    '• IBS efetivo combinado: <strong>' + nf(aliqEfetivaTotal, 2) + '%</strong><br>' +
    '• Parcela municipal efetiva: <strong>' + nf(aliqEfetivaMun, 2) + '%</strong></div>' +
    '<p style="margin:0;font-size:.82rem;color:#334155">Pela <strong>POF 2024–2025 (IBGE)</strong> aplicada aos regimes diferenciados da LC 214/2025 (cesta básica 0%, saúde/educação −60%, profissões −30%), a média de <strong>' + uf + '</strong> é de <strong>' + nf(etaUF * 100, 2) + '%</strong> da alíquota-padrão (Brasil: <strong>' + nf(mediaBR * 100, 2) + '%</strong>). Em <strong>' + escapeHTML(municipio.nome) + '</strong>, o deságio estimado é de <strong>' + nf(desagio, 1) + '%</strong> (<strong>' + fmtSignedPct(diffBR, 1) + ' p.p.</strong> ante o Brasil), com ajuste de renda ' + sinalRenda + ' e efeito etário (Censo 2022) de <strong>' + sinalEtario + '</strong>.</p>';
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
  svg.appendChild(svgEl('rect', { x: 0, y: barY, width: W, height: barH, rx: 8, ry: 8, fill: '#EDF2F6' }));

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
   { key: 'parcelaPop',   label: 'População (80%)',     cor: '#007F73' },
   { key: 'parcelaEduc',  label: 'Educação (10%)',      cor: '#2B6CB0' },
   { key: 'parcelaAmb',   label: 'Meio Ambiente (5%)',  cor: '#16835D' },
   { key: 'parcelaIgual', label: 'Igualitário (5%)',    cor: '#D97706' }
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
   svg.appendChild(svgEl('line', { x1: m.l, x2: W - m.r, y1: yy, y2: yy, stroke: '#E4EDF1', 'stroke-width': 1 }));
   const tx = svgEl('text', { x: m.l - 7, y: yy + 3.5, 'text-anchor': 'end' });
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
    svg.appendChild(svgEl('line', { x1: xm, x2: xm, y1: m.t, y2: m.t + plotH, stroke: '#102C3A', 'stroke-opacity': 0.35, 'stroke-dasharray': '3 3' }));
    const lb = svgEl('text', { x: xm + 4, y: m.t + 11, fill: '#102C3A', 'font-weight': '700', 'font-size': '10' });
    lb.textContent = mLbl;
    svg.appendChild(lb);
   }
  }

  // Eixo X
  const anosX = new Set([2029, 2033, 2040, 2050, 2060, 2070, 2078, 2090, 2100]);
  serie.forEach((z, idx) => {
   if (anosX.has(z.y) || idx === 0 || idx === serie.length - 1){
    const tx = svgEl('text', { x: xPos(idx), y: H - 8, 'text-anchor': 'middle' });
    tx.textContent = String(z.y);
    svg.appendChild(tx);
   }
  });

  // Cursor e tooltip interativo
  const cursor = svgEl('line', { y1: m.t, y2: m.t + plotH, stroke: '#102C3A', 'stroke-width': 1.25, 'stroke-dasharray': '3 3', visibility: 'hidden' });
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
   { label: 'Estado (' + ufAtiva() + ')', pct: 75, val: estBi, cor: '#102C3A', valorTxt: fmtBi(estBi, 2) },
   { label: 'Municípios (' + (z.numMunUF || '—') + ')', pct: 25, val: cotasBi, cor: '#007F73', valorTxt: fmtBi(cotasBi, 2) }
  ], fmtBi(baseEstBi, 1), 'Base ' + ufAtiva() + ' ' + z.y);

  desenharDonut(el('cotaEstPie2'), el('cotaEstPie2Leg'), [
   { label: 'População', pct: 80, val: cotasBi * 0.80, cor: '#007F73', valorTxt: fmtBi(cotasBi * 0.80, 2) },
   { label: 'Educação', pct: 10, val: cotasBi * 0.10, cor: '#2B6CB0', valorTxt: fmtBi(cotasBi * 0.10, 2) },
   { label: 'Meio Ambiente', pct: 5, val: cotasBi * 0.05, cor: '#16835D', valorTxt: fmtBi(cotasBi * 0.05, 2) },
   { label: 'Igualitário', pct: 5, val: cotasBi * 0.05, cor: '#D97706', valorTxt: fmtBi(cotasBi * 0.05, 2) }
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
   el('cotaEstGrafUfTitulo').textContent = 'Fatia de ' + nomeEstado + ' (' + uf + ') no IBS Estadual Nacional (2029–2100)';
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
   cor: '#102C3A', fill: '#007F73', zeroBase: false,
   fmtY: v => nf(v, 2) + '%',
   tipTitulo: 'IBS Estadual · ' + uf, tipSub: nomeEstado,
   tipLinhas: p => [
    { cor: '#102C3A', label: 'Fatia nacional de ' + uf, val: nf(p.v, 4) + '%' },
    { cor: '#007F73', label: 'Base distribuível UF', val: fmtBi((p.z.baseEstadualRateio || 0) / 1000, 2) },
    { cor: '#2B6CB0', label: 'Bolo dos 25% municipais', val: fmtBi((p.z.totalCotasSC || 0) / 1000, 2) }
   ],
   tipFoot: p => ({ label: 'Cota de ' + municipio.nome, val: fmtMi(p.z.cotaEstadual, 2) })
  });

  renderPizzasCota();
  desenharAreaEmpilhadaCota(el('cotaEstSvgStack'), serie);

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
     cor: '#007F73', pct: '80% dos 25%', titulo: 'Critério População',
     desc: 'Principal componente da nova cota-parte estadual (substitui o antigo VAF do ICMS). Distribui 80% do bolo municipal na proporção exata da população do município em relação à população do estado (com defasagem legal de 2 anos no índice).',
     sefazHtml: '<strong>Participação demográfica de ' + escapeHTML(municipio.nome) + ' em ' + uf + ':</strong> ' + nf((y33.pesoAplicado || 0) / 0.8 * 100, 3) + '% em 2033 → ' + nf((y78.pesoAplicado || 0) / 0.8 * 100, 3) + '% em 2078 · <strong>Peso no IPM-IBS:</strong> ' + nf((y33.pesoAplicado || 0) * 100, 4) + '% (2033).<br><span class="nt-crit-status">Base IBGE (Estimativas 2024–2026 + Revisão 2024)</span>',
     m33: y33.parcelaPop, m50: y50.parcelaPop, m78: y78.parcelaPop
    },
    {
     cor: '#2B6CB0', pct: '10% dos 25%', titulo: 'Critério Educação',
     desc: 'Vinculado a indicadores estaduais de melhoria nos resultados de aprendizagem e de aumento da equidade, considerando o nível socioeconômico dos educandos (EC 108/2020 e EC 132/2023).',
     sefazHtml: '<strong>' + escapeHTML(sefaz.sefaz) + ':</strong> ' + escapeHTML(sefaz.educ) + '<br><strong>Peso de ' + escapeHTML(municipio.nome) + ' no IPM-IBS:</strong> ' + nf((y33.pesoEduc || 0) * 100, 4) + '% (equivalente a ' + nf((y33.pesoEduc || 0) / 0.1 * 100, 3) + '% do subíndice educacional).<br>' + badgeStatus,
     m33: y33.parcelaEduc, m50: y50.parcelaEduc, m78: y78.parcelaEduc
    },
    {
     cor: '#16835D', pct: '5% dos 25%', titulo: 'Critério Meio Ambiente',
     desc: 'Premia municípios segundo indicadores estaduais de preservação ambiental, unidades de conservação, mananciais, gestão de resíduos sólidos e saneamento (ICMS/IBS Ecológico).',
     sefazHtml: '<strong>' + escapeHTML(sefaz.sefaz) + ':</strong> ' + escapeHTML(sefaz.amb) + '<br><strong>Peso de ' + escapeHTML(municipio.nome) + ' no IPM-IBS:</strong> ' + nf((y33.pesoAmb || 0) * 100, 4) + '% (equivalente a ' + nf((y33.pesoAmb || 0) / 0.05 * 100, 3) + '% do subíndice ambiental).<br>' + badgeStatus,
     m33: y33.parcelaAmb, m50: y50.parcelaAmb, m78: y78.parcelaAmb
    },
    {
     cor: '#D97706', pct: '5% dos 25%', titulo: 'Critério Igualitário',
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

 return { atualizar, atualizarVisivel };
}
const novasAbasModule = criarNovasAbasTributarias();



const perfilMunicipioModule = (()=>{
 const FALLBACK_EXTRAS = {
  4208203: { area_km2: 289.215 }
 };
 let pibMap = null;
 let reqSeq = 0;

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

 function aplicarExtras(extra){
  const terrEl = el('hfPerfilTerritorio');
  const cagedEl = el('hfPerfilCaged');
  const cagedLblEl = el('hfPerfilCagedLbl');
  if (terrEl) terrEl.textContent = formatarAreaKm2(extra?.area_km2 ?? extra?.territorio_km2);
  if (cagedEl) cagedEl.textContent = formatarCaged(extra?.empregos_caged ?? extra?.empregos_formais_caged);
  if (cagedLblEl){
   const ref = extra?.caged_referencia ? ' (' + String(extra.caged_referencia).trim() + ')' : '';
   cagedLblEl.textContent = 'Empregos formais' + ref;
  }
 }

 async function atualizar(){
  if (!el('hfPerfilMunicipio') || typeof municipio === 'undefined' || !municipio) return;
  const cod = Number(municipio.codigo);
  const seq = ++reqSeq;

  const tituloEl = el('hfPerfilCidade');
  const ibgeEl = el('hfPerfilIbge');
  const popEl = el('hfPerfilPopulacao');
  const pibEl = el('hfPerfilPib');
  const recEl = el('hfPerfilReceitas');
  const recLblEl = el('hfPerfilReceitasLbl');
  const despEl = el('hfPerfilDespesas');
  const despLblEl = el('hfPerfilDespesasLbl');

  if (tituloEl) tituloEl.textContent = municipio.nome + ' - ' + ufAtiva();
  if (ibgeEl) ibgeEl.textContent = 'IBGE ' + cod;

  const pop26 = populacaoAnual?.get(2026)?.popItajai || Number(municipio.pop2026) || 0;
  if (popEl) popEl.textContent = pop26 > 0 ? (nf(Math.round(pop26), 0) + ' hab.') : '—';

  const pibVal = obterPibMap()[cod];
  if (pibEl) pibEl.textContent = formatarPibReais(pibVal);

  const fallback = FALLBACK_EXTRAS[cod] || null;
  aplicarExtras(fallback);

  if (recLblEl) recLblEl.textContent = 'Receitas Correntes (2025)';
  if (recEl) recEl.textContent = '…';
  if (despLblEl) despLblEl.textContent = 'Despesas Correntes (2025)';
  if (despEl) despEl.textContent = '…';

  const [extraRemoto, recInfo, despSupabase] = await Promise.all([
   window.SupabaseIBS?.buscarPerfilMunicipioExtra
    ? window.SupabaseIBS.buscarPerfilMunicipioExtra(cod).catch(() => null)
    : Promise.resolve(null),
   typeof recursosLivresEquilibrio?.obterReceitaCorrenteRecente === 'function'
    ? recursosLivresEquilibrio.obterReceitaCorrenteRecente(cod).catch(() => null)
    : Promise.resolve(null),
   window.SupabaseIBS?.buscarDespesaCorrenteRecente
    ? window.SupabaseIBS.buscarDespesaCorrenteRecente(cod).catch(() => null)
    : Promise.resolve(null)
  ]);

  if (seq !== reqSeq || Number(municipio?.codigo) !== cod) return;

  const combinado = extraRemoto ? { ...(fallback || {}), ...extraRemoto } : fallback;
  aplicarExtras(combinado);

  if (combinado?.receitas_correntes_mi != null && Number.isFinite(Number(combinado.receitas_correntes_mi))){
   if (recEl) recEl.textContent = formatarFinanceiroMi(combinado.receitas_correntes_mi);
   if (recLblEl) recLblEl.textContent = 'Receitas Correntes (' + (combinado.receitas_correntes_ano || 2025) + ')';
  } else if (recInfo && Number.isFinite(recInfo.valorMi)){
   if (recEl) recEl.textContent = formatarFinanceiroMi(recInfo.valorMi);
   if (recLblEl) recLblEl.textContent = 'Receitas Correntes (' + recInfo.ano + ')';
  } else {
   if (recEl) recEl.textContent = '—';
  }

  let despInfo = despSupabase;
  if (!despInfo && !(combinado?.despesas_correntes_mi != null && Number.isFinite(Number(combinado.despesas_correntes_mi)))){
   if (typeof evolucaoModule?.obterDespesaCorrenteRecente === 'function'){
    despInfo = await evolucaoModule.obterDespesaCorrenteRecente(cod).catch(() => null);
   }
  }

  if (seq !== reqSeq || Number(municipio?.codigo) !== cod) return;

  if (combinado?.despesas_correntes_mi != null && Number.isFinite(Number(combinado.despesas_correntes_mi))){
   if (despEl) despEl.textContent = formatarFinanceiroMi(combinado.despesas_correntes_mi);
   if (despLblEl) despLblEl.textContent = 'Despesas Correntes (' + (combinado.despesas_correntes_ano || 2025) + ')';
  } else if (despInfo && Number.isFinite(despInfo.valorMi)){
   if (despEl) despEl.textContent = formatarFinanceiroMi(despInfo.valorMi);
   if (despLblEl) despLblEl.textContent = 'Despesas Correntes (' + despInfo.ano + ')';
  } else {
   if (despEl) despEl.textContent = '—';
  }
 }

 return { atualizar };
})();

atualizarUiBaseDestino();
atualizarRotulosMunicipais();
configurarCrescimentosMunicipais();
redraw();lerExercicio();
hfFlow.iniciar();
carregarPesosConsumoRemoto();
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
