/* ============================================================================
 * OBSERVATÓRIO IBS · MÓDULO DIAGNOSTICO (Etapa 3 · v74)
 * Aba: Análise Geográfica (mapas coropléticos, rankings Top 10, quadrantes PIB×Pop e associações).
 * ============================================================================ */
(() => {
 window.__HF_MOD_LOADED__ = window.__HF_MOD_LOADED__ || {};
 window.__HF_MODS__ = window.__HF_MODS__ || {};
 if (window.__HF_MOD_LOADED__.diagnostico) return;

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

 // Paleta canônica quente sem cinzas (Esmeralda ganho × Trigo/Âmbar/Terracota perda · Marfim neutro · Azul Real DF)
 const _dgT=window.HF_THEME?.diagnostico;
 const coresGanho=_dgT?.ganho||['#A7F3D0','#2D7A5E','#1F5E47'];
 const coresPerda=_dgT?.perda||['#FDA4AF','#FB7185','#942A2A'];
 const corIgual=_dgT?.igual||'#F1F5F9';
 const coresSemBase=_dgT?.semBase||'#5E6E82';
 const corSemDados=_dgT?.semDados||'#FFFFFF';
 const corDF=_dgT?.df||'#3B749B';
 const coresPerCapita=_dgT?.perCapita||['#F1F5F9','#BAE6FD','#3B749B','#116358','#0F2942'];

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
   if(!lista.length)return '<p style="font-size:var(--hf-fs-controle);color:#526775;margin:8px 0">Nenhum município nesta categoria em '+ano+'.</p>';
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
   return '<div class="dg-chart-row"><div class="dg-chart-year"><strong data-hf-axis="y">'+ano+'</strong></div>'+lado(4,coresPerda,true)+lado(0,coresGanho,false)+'</div>';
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
   if(btnCsv)btnCsv.disabled=!hfPodeExportarDados();
   recorteAtual={rows:[registro],nome:registro.p.nome+' - '+registro.p.uf,comUF:false};
   saida.innerHTML=individual(registro);
   return;
  }

  if(metricaWrap)metricaWrap.hidden=false;
  if(btnCsv)btnCsv.disabled=!hfPodeExportarDados();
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
  const composicao=regiao&&!associacao?'<p style="font-size:var(--hf-fs-texto);color:#526775;margin:0 0 10px">Unidades da Federação: '+escapeHTML(ufs.map(u=>nacional2026.ufs[u]??'Distrito Federal').join(', '))+'.</p>':'';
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
  if(!hfPodeExportarDados())return;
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
window.__HF_MODS__.diagnostico = window.diagnostico = diagnostico = criarDiagnostico();

 window.__HF_MOD_LOADED__.diagnostico = true;
})();
