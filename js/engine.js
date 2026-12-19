
// Valores realizados em reais, com centavos. A unidade do modelo é R$ milhão.
const perfisMunicipais=JSON.parse(document.getElementById('perfisMunicipais').textContent);
let municipio=perfisMunicipais[0];
const nacional2026=JSON.parse(document.getElementById('nacional2026').textContent);
const auditoriaReceitas=JSON.parse(document.getElementById('auditoriaReceitas').textContent);
const codigoCamposNovos=4203600;
const issCamposNovos2026=(()=>{
 const entrada=nacional2026.porEnte?.[codigoCamposNovos];
 if(!entrada)return {mes:8,acumulado:0,extraordinario:68.7,saldo:0,mediaMensal:0,recorrente:0,total:0};
 const [previsto,,acumulados]=entrada;
 const mesRaw=Number(nacional2026.mesesComparacao?.[codigoCamposNovos]?.[0]);
 const mes=(Number.isFinite(mesRaw)&&mesRaw>=1&&mesRaw<=12)?mesRaw:8;
 // Arredonda o fechamento anual em centavos. Os valores do modelo ficam em R$ milhões.
 const extraordinario=68_700_000;
 const acumulado=Number(acumulados?.[0]);
 if(!Number.isFinite(acumulado)||acumulado<=extraordinario){
  const total=Number(previsto?.[0])||0;
  const recorrente=Math.max(0,total-extraordinario/1e6);
  return {mes,acumulado:Number.isFinite(acumulado)?acumulado/1e6:0,extraordinario:extraordinario/1e6,
   saldo:Math.max(0,(Number.isFinite(acumulado)?acumulado:0)-extraordinario)/1e6,
   mediaMensal:recorrente/12,recorrente,total};
 }
 const saldoCentavos=Math.round(acumulado*100)-extraordinario*100;
 const recorrente=Math.round(saldoCentavos*12/mes)/1e8;
 const total=recorrente+extraordinario/1e6;
 if(Array.isArray(nacional2026.totais))nacional2026.totais[0]+=total-previsto[0];
 previsto[0]=total;
 return {mes,acumulado:acumulado/1e6,extraordinario:extraordinario/1e6,
  saldo:saldoCentavos/1e8,mediaMensal:saldoCentavos/(mes*1e8),recorrente,total};
})();
let _cacheResumoCortes2026=null;
function resumoCortesNacional2026(){
 if(_cacheResumoCortes2026)return _cacheResumoCortes2026;
 const porMes=new Map();
 const cobertura=[0,0,0];
 let mesMaisRecente=0;
 const porEnte=nacional2026.porEnte||{};
 const mesesMap=nacional2026.mesesComparacao||{};
 for(const [cod,entry] of Object.entries(porEnte)){
  const ant=entry?.[1],atu=entry?.[2];
  for(let i=0;i<3;i++){
   if(Number.isFinite(ant?.[i])&&ant[i]>0&&Number.isFinite(atu?.[i])&&atu[i]>=0){
    cobertura[i]++;
    const m=Number(mesesMap[cod]?.[i]);
    if(Number.isFinite(m)&&m>=1&&m<=12){
     if(m>mesMaisRecente)mesMaisRecente=m;
     const arr=porMes.get(m)||[0,0,0];
     arr[i]++;
     porMes.set(m,arr);
    }
   }
  }
 }
 _cacheResumoCortes2026={
  cobertura:cobertura.some(v=>v>0)?cobertura:(nacional2026.cobertura||[0,0,0]),
  mesMaisRecente:mesMaisRecente||9,
  porMes
 };
 return _cacheResumoCortes2026;
}
const temIPMProprio=()=>['SC','CE','BA'].includes(ufAtiva());
const ce=JSON.parse(document.getElementById('dadosCeara').textContent);
const ba=JSON.parse(document.getElementById('dadosBahia').textContent);
const ufAtiva=()=>municipio.uf??'SC';
const ehCeara=()=>ufAtiva()==='CE';
const ehBahia=()=>ufAtiva()==='BA';
const dadosEstaduais=()=>ehCeara()?ce:ehBahia()?ba:null;
const nomeUF=()=>nacional2026.ufs[ufAtiva()];
const rateioUF=()=>dadosEstaduais()?.rateio??(ufAtiva()==='SC'?dadosRateioSC:nacional2026.pop[ufAtiva()]);
function fatoresMunicipais2026(perfil){
 const entrada=nacional2026.porEnte?.[perfil.codigo];
 const antNac=entrada?.[1],atuNac=entrada?.[2],prevNac=entrada?.[0];
 const mesPadrao=resumoCortesNacional2026().mesMaisRecente;
 return ['ISS','cota bruta do ICMS'].map((rotulo,i)=>{
  const antR=antNac?.[i],atuR=atuNac?.[i];
  const usaNac=Number.isFinite(antR)&&antR>0&&Number.isFinite(atuR)&&atuR>=0;
  const anterior=usaNac?antR/1e6:perfil.parcial?.[2025]?.[i];
  const atual=usaNac?atuR/1e6:perfil.parcial?.[2026]?.[i];
  const observado=Number.isFinite(anterior)&&anterior>0&&Number.isFinite(atual)&&atual>=0;
  const mesRaw=Number(nacional2026.mesesComparacao?.[perfil.codigo]?.[i]);
  const mes=(Number.isFinite(mesRaw)&&mesRaw>=1&&mesRaw<=12)?mesRaw:mesPadrao;
  const anualizado=!observado&&Number.isFinite(atuR)&&atuR>0&&Number.isFinite(mesRaw)&&mesRaw>=1;
  const val25=perfil.receitas?.find(([ano])=>ano===2025)?.[i+1];
  const fatorPrev=(Number.isFinite(prevNac?.[i])&&Number.isFinite(val25)&&val25>0)?(prevNac[i]/(val25/1e6)):null;
  const fator=observado?(atual/anterior):(anualizado&&fatorPrev!=null?fatorPrev:1.07);
  return {rotulo,anterior,atual:anualizado?atuR/1e6:atual,observado,anualizado,mes,fator,origemMsc:usaNac};
 });
}
function receitaBase2026(perfil){
 const [iss,icms]=nacional2026.porEnte[perfil.codigo][0];
 const iss2025=perfil.receitas.find(([ano])=>ano===2025)?.[1]??null;
 return {iss,icms,iss2025:milhoes(iss2025)};
}
const receitasMunicipais2026=new Map(perfisMunicipais.map(p=>[p.codigo,receitaBase2026(p)]));
const receitasParciais2026=new Map(perfisMunicipais.filter(p=>p.parcial||fatoresMunicipais2026(p).some(f=>f.observado||f.anualizado)).map(p=>[p.codigo,receitasMunicipais2026.get(p.codigo)]));
function fatorNominal(real,ipca){
 return (1+real/100)*(1+ipca/100);
}
const ultimoAnoCrescimentoIssIcms=2032;
const ultimoAnoTaxaNacionalInicial=2028;
const crescimentoNacionalInicial=2.84;
function modoCrescimentoNacionalAtivo(){
 return document.getElementById('modoCrescimentoNacional')?.value||'demografico';
}
function rotuloModoCrescimentoNacional(modo='constante'){
 if(modo==='demografico')return 'Freio demográfico (PIA + Cesta IBS/Saúde)';
 if(modo==='demografico-pia')return 'Freio demográfico (apenas PIA/IBGE)';
 return 'Taxa constante';
}
let _cacheFreioDemografico=null;
function _pchipEval(knots,x){
 const n=knots.length;
 if(x<=knots[0][0])return knots[0][1];
 if(x>=knots[n-1][0])return knots[n-1][1];
 const h=[],d=[],m=new Array(n).fill(0);
 for(let i=0;i<n-1;i++){
  h.push(knots[i+1][0]-knots[i][0]);
  d.push((knots[i+1][1]-knots[i][1])/h[i]);
 }
 m[0]=d[0];m[n-1]=d[n-2];
 for(let i=1;i<n-1;i++){
  if(d[i-1]*d[i]>0){
   const w1=2*h[i]+h[i-1],w2=h[i]+2*h[i-1];
   m[i]=(w1+w2)/(w1/d[i-1]+w2/d[i]);
  }
 }
 let i=0;
 while(i<n-2&&x>knots[i+1][0])i++;
 const t=(x-knots[i][0])/h[i],t2=t*t,t3=t2*t;
 return (2*t3-3*t2+1)*knots[i][1]+(t3-2*t2+t)*h[i]*m[i]+(-2*t3+3*t2)*knots[i+1][1]+(t3-t2)*h[i]*m[i+1];
}
function obterBaseFreioDemografico(){
 if(_cacheFreioDemografico)return _cacheFreioDemografico;
 // Marcos de participação da PIA (15–64 anos) na população brasileira (IBGE Revisão 2024 + convergência 2071–2100)
 const piaKnots=[
  [2024,0.6975],[2028,0.6945],[2029,0.6930],[2030,0.6915],[2035,0.6855],
  [2040,0.6770],[2045,0.6580],[2050,0.6340],[2055,0.6065],[2060,0.5800],
  [2065,0.5570],[2070,0.5380],[2080,0.5120],[2090,0.4960],[2100,0.4880]
 ];
 // Compressão anual da alíquota efetiva do IBS pela migração etária da cesta (saúde/medicamentos −60%/0% · POF/LC 214)
 const cestaKnots=[
  [2028,-0.0004],[2029,-0.0005],[2030,-0.0006],[2035,-0.0010],[2040,-0.0014],
  [2045,-0.0018],[2050,-0.0021],[2055,-0.0022],[2060,-0.0021],[2065,-0.0019],
  [2070,-0.0016],[2080,-0.0012],[2090,-0.0009],[2100,-0.0007]
 ];
 const popBr=new Map();
 for(let y=2024;y<=ultimoAnoIBGE;y++)popBr.set(y,dadosIBGE.get(y).popBrasil);
 const g70=popBr.get(ultimoAnoIBGE)/popBr.get(ultimoAnoIBGE-1)-1;
 const gAsym=-0.0095;
 for(let y=ultimoAnoIBGE+1;y<=anoFinal;y++){
  const gy=gAsym+(g70-gAsym)*Math.pow(0.5,(y-ultimoAnoIBGE)/15);
  popBr.set(y,popBr.get(y-1)*(1+gy));
 }
 const piaAbs=new Map(),gPia=new Map(),cestaDrag=new Map();
 for(let y=2024;y<=anoFinal;y++)piaAbs.set(y,popBr.get(y)*_pchipEval(piaKnots,y));
 for(let y=2025;y<=anoFinal;y++)gPia.set(y,piaAbs.get(y)/piaAbs.get(y-1)-1);
 for(let y=2028;y<=anoFinal;y++)cestaDrag.set(y,_pchipEval(cestaKnots,y));
 const fPia29=1+gPia.get(2029);
 const fFull29=fPia29*(1+cestaDrag.get(2029));
 const fatorPia=new Map(),fatorFull=new Map();
 for(let y=2029;y<=anoFinal;y++){
  const fp=1+gPia.get(y);
  fatorPia.set(y,fp/fPia29);
  fatorFull.set(y,(fp*(1+cestaDrag.get(y)))/fFull29);
 }
 _cacheFreioDemografico={fatorPia,fatorFull,gPia,cestaDrag};
 return _cacheFreioDemografico;
}
function taxaRealNacional(ano,cenario){
 if(cenario?.categoria==='base')return 0;
 if(ano<=ultimoAnoTaxaNacionalInicial)return crescimentoNacionalInicial;
 const base=Number(cenario?.receitaNacional??0);
 const modo=cenario?.modoCrescimento||'constante';
 if(modo==='constante')return base;
 const curva=obterBaseFreioDemografico();
 const anoClamped=Math.max(2029,Math.min(anoFinal,Math.round(ano)));
 const fatorRel=modo==='demografico-pia'
  ?(curva.fatorPia.get(anoClamped)??1)
  :(curva.fatorFull.get(anoClamped)??1);
 return Math.max(-99.9,100*((1+base/100)*fatorRel-1));
}
function crescimentoRealNacionalAcumulado(anoBase,ano,cenario){
 if(cenario?.categoria==='base')return 1;
 const modo=cenario?.modoCrescimento||'constante';
 if(modo==='constante'){
  const anosIniciais=Math.max(0,Math.min(ano,ultimoAnoTaxaNacionalInicial)-anoBase);
  const anosLongoPrazo=Math.max(0,ano-Math.max(anoBase,ultimoAnoTaxaNacionalInicial));
  return (1+crescimentoNacionalInicial/100)**anosIniciais*(1+cenario.receitaNacional/100)**anosLongoPrazo;
 }
 if(ano<=anoBase)return 1;
 const curva=obterBaseFreioDemografico();
 const base=Number(cenario?.receitaNacional??0);
 const multBase=1+base/100;
 const usaPiaSo=modo==='demografico-pia';
 let acum=1;
 for(let y=anoBase+1;y<=ano;y++){
  let taxaY;
  if(y<=ultimoAnoTaxaNacionalInicial){
   taxaY=crescimentoNacionalInicial;
  }else{
   const anoClamped=Math.max(2029,Math.min(anoFinal,Math.round(y)));
   const fatorRel=usaPiaSo?(curva.fatorPia.get(anoClamped)??1):(curva.fatorFull.get(anoClamped)??1);
   taxaY=Math.max(-99.9,100*(multBase*fatorRel-1));
  }
  acum*=(1+taxaY/100);
 }
 return acum;
}
// A média de 2024–26 usa os montantes integrais. A base de rateio futura
// retira o ingresso extraordinário de Campos Novos, como em projetaTributos.
let cacheIssNormalizado;
function referenciaIssNormalizado(cidade,tipo){
 const fecho=tipo==='fechado'?fechamento:null;
 if(cacheIssNormalizado?.fecho!==fecho || !cacheIssNormalizado){
  const porUf=new Map(), porCidade=new Map();
  const ipca=fatorMonetario(2024,{modo:'real'});
  for(const p of perfisMunicipais){
   const inicio=(p.receitas.find(r=>r[0]===2024)?.[1]??0)*ipca/1e6;
   const fim=projecaoDe2026(tipo,p)?.iss??0;
   const valor=p.codigo===codigoCamposNovos?issCamposNovos2026.recorrente:fim;
   if(!porUf.has(p.uf))porUf.set(p.uf,{inicio:0,fim:0,itens:[]});
   const uf=porUf.get(p.uf);
   uf.inicio+=inicio;
   uf.fim+=fim;
   const media=inicio>0 && fim>=0?Math.sqrt(fim/inicio)-1:null;
   uf.itens.push({p,valor,media});
  }
  for(const uf of porUf.values()){
   if(!(uf.inicio>0 && uf.fim>0))continue;
   const meta=Math.sqrt(uf.fim/uf.inicio)-1;
   for(const item of uf.itens){
    const d=item.media==null?0:item.media-meta;
    const pop=item.p.pop?.[1];
    item.desvio=pop>0?d/(1+Math.sqrt(50000/pop))/(1+Math.abs(d)/.05):0;
    item.fatores=[1];
    item.taxas=[];
    item.meta=meta;
    porCidade.set(item.p.codigo,item);
   }
   for(let ano=2027;ano<=2032;ano++){
    let somaAlta=0,somaBaixa=0;
    for(const m of uf.itens){
     if(m.desvio>0)somaAlta+=m.valor*m.desvio;
     else somaBaixa-=m.valor*m.desvio;
    }
    const alta=somaAlta?Math.min(1,somaBaixa/somaAlta):1;
    const baixa=somaBaixa?Math.min(1,somaAlta/somaBaixa):1;
    for(const m of uf.itens){
     const g=meta+m.desvio*(m.desvio>0?alta:baixa);
     m.valor*=1+g;
     m.taxas.push(100*g);
     m.fatores.push(m.fatores.at(-1)*(1+g));
    }
   }
  }
  cacheIssNormalizado={fecho,porCidade};
 }
 return cacheIssNormalizado.porCidade.get(cidade.codigo);
}


const IPM_ICMS_SC_ALIAS={
 'PRESIDENTE CASTELO BRANCO':'PRESIDENTE CASTELLO BRANCO',
 'HERVAL DO OESTE':'HERVAL D OESTE'
};
function normNomeIpmSc(nome){
 const s=String(nome||'')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g,'')
  .replace(/[´`’']/g,' ')
  .replace(/[^a-zA-Z0-9]+/g,' ')
  .trim()
  .toUpperCase();
 return IPM_ICMS_SC_ALIAS[s]||s;
}
function dadosIpmIcmsSc2027(cidade=municipio){
 const uf=String(cidade?.uf??'SC').toUpperCase();
 const codStr=String(cidade?.codigo??'');
 if(uf!=='SC'&&!codStr.startsWith('42'))return null;
 const baseIpm=typeof window!=='undefined'?window.IPM_ICMS_SC_SUPABASE:null;
 if(!baseIpm||!baseIpm.porNome)return null;
 const item=baseIpm.porNome[normNomeIpmSc(cidade?.nome)];
 if(!item)return null;
 const ativo=Number.isFinite(item.ipm2026)&&item.ipm2026>0&&Number.isFinite(item.ipm2027)&&item.ipm2027>0;
 return {
  ...item,
  ativo,
  fator2027:ativo?item.ipm2027/item.ipm2026:1
 };
}
// A base de rateio já é a soma das cotas municipais brutas de ICMS, em R$ mi.
// Guardar por mapa de receitas e tabela de índices para separar cada fechamento.
const totaisIcmsPorBase=new WeakMap();
function totalCotasIcms2026(indices,tipo){
 const importado=tipo==='fechado';
 const mapa=importado?fechamento?.mapa:receitasMunicipais2026;
 if(!mapa)return null;
 let totais=totaisIcmsPorBase.get(mapa);
 if(!totais){
  totais=new WeakMap();
  totaisIcmsPorBase.set(mapa,totais);
 }
 if(totais.has(indices))return totais.get(indices);
 let total=0,somaIpm=0;
 for(const [codigo,fracao] of Object.entries(indices)){
  const entrada=mapa.get(Number(codigo));
  const cota=importado?entrada?.sec:entrada?.icms;
  // Nunca ratear um total parcial ou misturar o fechamento com a projeção.
  if(!Number.isFinite(cota)||cota<0||!Number.isFinite(fracao)||fracao<=0)return null;
  total+=cota;
  somaIpm+=fracao;
 }
 // Os índices publicados são preservados, inclusive o arredondamento por UF.
 if(!(total>0)||Math.abs(somaIpm-1)>0.00000101)return null;
 totais.set(indices,total);
 return total;
}
function dadosIpmIcms2027(cidade=municipio,tipo='realizado'){
 const uf=String(cidade?.uf??'').toUpperCase();
 if(uf==='SC'||(!uf&&String(cidade?.codigo).startsWith('42'))){
  const par=dadosIpmIcmsSc2027(cidade);
  return par?{...par,uf:'SC',implicito:false,situacao:'Definitivo'}:null;
 }
 const tabela=typeof window!=='undefined'?window.IPM_ICMS_2027:null;
 const grupo=tabela?.[uf];
 const fracao=grupo?.indices?.[cidade?.codigo];
 if(!Number.isFinite(fracao)||fracao<=0)return null;
 const total=totalCotasIcms2026(grupo.indices,tipo);
 if(total==null)return null;
 const cota=projecaoDe2026(tipo,cidade)?.icms;
 if(!Number.isFinite(cota)||cota<0)return null;
 // 2026 é a participação observada na base do painel, sem presumir um IPM oficial.
 const cotaRepartida=total*fracao;
 return {uf,ativo:true,implicito:true,situacao:grupo.situacao,
  ipm2026:100*cota/total,ipm2027:100*fracao,cotaRepartida,
  fator2027:cota>0?cotaRepartida/cota:null};
}
function projetaTributos(ano,fracao,cenario,cidade=municipio){
 const projecao2026=projecaoDe2026(cenario.tipoBase,cidade);
 const issBase=cidade.codigo===codigoCamposNovos&&ano>anoPrecos?issCamposNovos2026.recorrente:projecao2026.iss;
 if(cenario?.categoria==='base'){
  return {
   iss:issBase*fracao,
   icms:projecao2026.icms*fracao
  };
 }
 // Projetar cada tributo a 100% desde 2026. A redução de cada ano
 // incide uma única vez e não altera a base do exercício seguinte.
 const anosCrescimento=Math.min(ano,ultimoAnoCrescimentoIssIcms)-anoPrecos;
 const escala=inflacaoAcumulada(anoPrecos,ano,cenario)*
  (ano>ultimoAnoCrescimentoIssIcms ? crescimentoRealNacionalAcumulado(ultimoAnoCrescimentoIssIcms,ano,cenario) : 1);
 // A edição manual substitui a série padrão por uma taxa constante.
 const refIss=anosCrescimento>0 && typeof referenciaIssNormalizado==='function'
  ? referenciaIssNormalizado(cidade,cenario.tipoBase) : null;
 const multiplicadorIss=refIss && Math.abs(refIss.taxas[0]-cenario.iss)<1e-10
  ? refIss.fatores[anosCrescimento] : (1+cenario.iss/100)**anosCrescimento;
 const issIntegral=issBase*escala*multiplicadorIss;
 // O novo patamar entra em 2027 uma única vez. Em SC permanece a razão oficial
 // 2027/2026. Nas outras UFs com IPM, repartir diretamente a soma das cotas.
 const ipm=ano>=2027?dadosIpmIcms2027(cidade,cenario.tipoBase):null;
 const baseIcms=ipm?.cotaRepartida??projecao2026.icms;
 const fatorOficial=ipm?.ativo&&!ipm.implicito?ipm.fator2027:1;
 const icmsIntegral=baseIcms*escala*(1+cenario.icms/100)**anosCrescimento*fatorOficial;
 return {iss:issIntegral*fracao,icms:icmsIntegral*fracao};
}
const aliquotaFundeb=.20;
const anoPrecos = 2026;
const anoInicialExibicao = 2019;
const anoFinal = 2100;
const ultimoAnoSeguro = 2096;
const inicioReparticao = 2029;
const anosDiagnostico=[2033,2040,2050,2060,2070,2080,2090,2100];
const ipcaPadrao=JSON.parse(document.getElementById('ipcaPadrao').textContent);

const aliquotaInicialPorEsfera=0.05;
const referenciaTotalPlena=18.7;
function calcularReferenciasBase(totaisOrigem){
 const arr=Array.isArray(totaisOrigem)&&totaisOrigem.length>=3?totaisOrigem:null;
 const issNac=arr?(Number(arr[0])||0):0;
 const icmsNac=arr?((Number(arr[1])||0)+(Number(arr[2])||0)):0;
 const soma=issNac+icmsNac;
 if(soma>0&&issNac>0&&icmsNac>0){
  const mun=referenciaTotalPlena*(issNac/soma);
  return {municipal:mun,estadual:referenciaTotalPlena-mun};
 }
 return {municipal:2.8,estadual:15.9};
}
const _refBaseInicial=(()=>{
 let t=Array.isArray(nacional2026?.totais)&&nacional2026.totais.length>=3?nacional2026.totais:null;
 if(!t&&nacional2026?.porEnte){
  const s=[0,0,0];
  for(const entry of Object.values(nacional2026.porEnte)){
   const prev=entry?.[0];
   if(!prev)continue;
   s[0]+=Number(prev[0])||0;s[1]+=Number(prev[1])||0;s[2]+=Number(prev[2])||0;
  }
  if(s[0]+s[1]+s[2]>0)t=s;
 }
 return calcularReferenciasBase(t);
})();
const referenciaMunicipal=_refBaseInicial.municipal,referenciaEstadual=_refBaseInicial.estadual;
function aliquotasPlenas(cenario,baseRef){
 const totaisRef=baseRef?.totais??(typeof model!=='undefined'?model?.baseRef?.totais:null);
 const ref=totaisRef?calcularReferenciasBase(totaisRef):{municipal:referenciaMunicipal,estadual:referenciaEstadual};
 if(cenario?.categoria==='base'){
  return {municipal:ref.municipal,estadual:ref.estadual};
 }
 return {
  municipal:ref.municipal*(1+(cenario?.variacaoMunicipal??0)/100),
  estadual:ref.estadual*(1+(cenario?.variacaoEstadual??0)/100)
 };
}
// Percentuais em pontos de alíquota; frações de retenção em escala 0–1.
function transicao(ano){
 const legado=ano<=2028?1:ano<=2032?(2038-ano)/10:0;
 const historico=ano<2029||ano>2077?0:ano<=2032?.8:(2078-ano)*.02;
 const seguroSobreSaldo=ano<2029||ano>2096?0:ano<=2077?.05:(2097-ano)*.0025;
 const seguro=(1-historico)*seguroSobreSaldo;
 return {legado,implantacao:1-legado,historico,seguro,destino:1-historico-seguro};
}
function limiteFundoPobreza(ano,relacaoHistorica=0){
 if(ano<2033)return 0;
 const fracao=ano<=2040?.75:ano<=2048?.5:ano<=2056?.25:0;
 return Math.max(1,relacaoHistorica*fracao);
}
function percentualCusteio(ano){
 if(ano<=2028)return 50;
 return ({2029:2,2030:1,2031:0.67,2032:0.5})[ano]??0.2;
}
function ipcaDoAno(ano,cenario){
 if(cenario?.categoria==='base'&&ano>anoPrecos)return 0;
 // A edição da taxa de longo prazo só substitui a série a partir de 2030.
 const taxa=ipcaPersonalizado(ano,cenario)?cenario.ipca:ipcaPadrao[ano]?.taxa;
 if(!Number.isFinite(taxa)||taxa<=-100)throw new RangeError('IPCA ausente ou inválido para '+ano+'.');
 return taxa;
}
function ipcaPersonalizado(ano,cenario){
 return ano>=2030&&Number.isFinite(cenario?.ipca)&&cenario.ipca!==ipcaPadrao[2030]?.taxa;
}
function origemIpca(ano,cenario){
 if(cenario?.categoria==='base'&&ano>anoPrecos)return 'Inflação zero (Cenário Base 2026)';
 if(ipcaPersonalizado(ano,cenario))return 'Taxa ajustada no cenário';
 return ipcaPadrao[ano]?.origem||ipcaPadrao[ano]?.fonte||(ano<anoPrecos?'IBGE':'Premissa do painel');
}
function inflacaoAcumulada(inicio,fim,cenario){
 // Converter de dezembro a dezembro. Não compor fatores anuais já arredondados.
 let fator=1;
 for(let ano=Number(inicio)+1;ano<=fim;ano++)fator*=1+ipcaDoAno(ano,cenario)/100;
 return fator;
}
function fatorMonetario(ano,cenario){
 if(cenario.modo==="nominal")return 1;
 return ano>=anoPrecos?1/inflacaoAcumulada(anoPrecos,ano,cenario):inflacaoAcumulada(ano,anoPrecos,cenario);
}
const camposMonetarios = [
 'iss','icms','hist','dest','ibsMunicipal','cotaEstadual','ibs','pay','totalLocal','mRef','eRef',
 'brutoSC','custeioCGIBS','ibsBruto','ibsAposCGIBS','T','fund','totalCotasSC','baseEstadualRateio','parcelaPop','parcelaEduc','parcelaAmb','parcelaIgual',
 'issIntegral','icmsIntegral','somaSimulada','bruto','fundeb','liquido',
 'erroMax','positivos','baixas','excessoSC','carrySC','seguroDezembro'
];
function naUnidadeDoCenario(linha,cenario){
 const fator = fatorMonetario(linha.y,cenario);
 const valores = {...linha};
 for(const campo of camposMonetarios){
  if(linha[campo] != null) valores[campo] = linha[campo] * fator;
 }
 return valores;
}
function milhoes(valor){return valor==null?null:valor/1e6;}
function serieAnual(anosIBS,cenario,cidade){
 const realizados=cidade.receitas.map(([y,iss,icms])=>({
  y,situacao:iss==null||icms==null?'Realizado parcial':'Realizado',
  iss:milhoes(iss),icms:milhoes(icms),totalLocal:iss==null||icms==null?null:milhoes(iss+icms)
 }));
 const projetados=[];
 for(let y=2026;y<anosIBS[0].y;y++){
  const {iss,icms}=projetaTributos(y,1,cenario,cidade);
  const situacao=y===2026&&cenario.tipoBase==='fechado'?'Fechamento importado':'Projetado';
  projetados.push({y,situacao,iss,icms,totalLocal:iss+icms});
 }
 const serie=realizados.concat(projetados,anosIBS.map(z=>({...z,situacao:'Projetado'})));
 return serie.map(z=>{
  if(z.y===2027&&Number.isFinite(z.iss)&&Number.isFinite(z.icms))return {...z,somaSimulada:z.iss+z.icms};
  if(z.y<2028)return z;
  const {iss,icms}=projetaTributos(z.y,1,cenario,cidade);
  return {...z,issIntegral:iss,icmsIntegral:icms,somaSimulada:iss+icms};
 });
}
const populacoesSC2026={"Abdon Batista":2628,"Abelardo Luz":17797,"Agrolândia":11798,"Agronômica":6453,"Alfredo Wagner":11061,"Alto Bela Vista":1834,"Anchieta":5922,"Angelina":5489,"Anita Garibaldi":8311,"Anitápolis":3792,"Antônio Carlos":12803,"Apiúna":10061,"Arabutã":4522,"Araquari":53939,"Araranguá":77625,"Armazém":9388,"Arroio Trinta":3640,"Arvoredo":2646,"Ascurra":8804,"Atalanta":3263,"Aurora":7352,"Balneário Arroio do Silva":18343,"Balneário Barra do Sul":17533,"Balneário Camboriú":154525,"Balneário Gaivota":18651,"Balneário Piçarras":31604,"Balneário Rincão":18155,"Bandeirante":3287,"Barra Bonita":1628,"Barra Velha":54854,"Bela Vista do Toldo":5929,"Belmonte":2715,"Benedito Novo":10755,"Biguaçu":85472,"Blumenau":390371,"Bocaina do Sul":3660,"Bom Jardim da Serra":3964,"Bom Jesus":2919,"Bom Jesus do Oeste":2245,"Bom Retiro":8378,"Bombinhas":29722,"Botuverá":5786,"Braço do Norte":36426,"Braço do Trombudo":4308,"Brunópolis":2402,"Brusque":158593,"Caibi":6451,"Calmon":3525,"Camboriú":121040,"Campo Alegre":13007,"Campo Belo do Sul":7306,"Campo Erê":9884,"Campos Novos":39429,"Canelinha":13819,"Canoinhas":57169,"Capinzal":24647,"Capivari de Baixo":25226,"Capão Alto":2636,"Catanduvas":11126,"Caxambu do Sul":4794,"Caçador":76591,"Celso Ramos":2868,"Cerro Negro":3280,"Chapadão do Lageado":3070,"Chapecó":289170,"Cocal do Sul":18295,"Concórdia":88402,"Cordilheira Alta":5305,"Coronel Freitas":10626,"Coronel Martins":1959,"Correia Pinto":16341,"Corupá":16042,"Criciúma":229333,"Cunha Porã":11276,"Cunhataí":2078,"Curitibanos":41964,"Descanso":8610,"Dionísio Cerqueira":15337,"Dona Emma":4482,"Doutor Pedrinho":3721,"Entre Rios":3596,"Ermo":2342,"Erval Velho":5193,"Faxinal dos Guedes":11588,"Flor do Sertão":1886,"Florianópolis":598370,"Formosa do Sul":2759,"Forquilhinha":35582,"Fraiburgo":33969,"Frei Rogério":2446,"Galvão":3137,"Garopaba":35153,"Garuva":20313,"Gaspar":79645,"Governador Celso Ramos":18632,"Gravatal":13323,"Grão Pará":6407,"Guabiruba":27195,"Guaraciaba":11100,"Guaramirim":52093,"Guarujá do Sul":4888,"Guatambú":9947,"Herval d'Oeste":22271,"Ibiam":2067,"Ibicaré":3287,"Ibirama":21132,"Ilhota":19048,"Imaruí":12171,"Imbituba":58381,"Imbuia":6166,"Indaial":79523,"Iomerê":2981,"Ipira":4614,"Iporã do Oeste":9846,"Ipuaçu":8218,"Ipumirim":8177,"Iraceminha":3958,"Irani":10622,"Irati":2096,"Irineópolis":10416,"Itaiópolis":23063,"Itajaí":302247,"Itapema":88842,"Itapiranga":17388,"Itapoá":37488,"Ituporanga":28897,"Itá":7430,"Içara":64717,"Jaborá":4486,"Jacinto Machado":10833,"Jaguaruna":21850,"Jaraguá do Sul":203204,"Jardinópolis":1811,"Joaçaba":32103,"Joinville":673980,"José Boiteux":6539,"Jupiá":2744,"Lacerdópolis":2307,"Lages":173278,"Laguna":44126,"Lajeado Grande":1804,"Laurentino":8764,"Lauro Muller":14633,"Lebon Régis":11547,"Leoberto Leal":3383,"Lindóia do Sul":4597,"Lontras":14066,"Luiz Alves":12363,"Luzerna":5970,"Macieira":1792,"Mafra":57501,"Major Gercino":3248,"Major Vieira":7540,"Maracajá":8478,"Maravilha":31318,"Marema":2220,"Massaranduba":18344,"Matos Costa":2787,"Meleiro":7129,"Mirim Doce":2546,"Modelo":4162,"Mondaí":10196,"Monte Carlo":9201,"Monte Castelo":7708,"Morro Grande":3108,"Morro da Fumaça":19708,"Navegantes":98421,"Nova Erechim":5553,"Nova Itaberaba":4696,"Nova Trento":14536,"Nova Veneza":14042,"Novo Horizonte":2652,"Orleans":24901,"Otacílio Costa":17965,"Ouro":7033,"Ouro Verde":2188,"Paial":2022,"Painel":2201,"Palhoça":261287,"Palma Sola":7684,"Palmeira":2675,"Palmitos":15750,"Papanduva":19869,"Paraíso":4412,"Passo de Torres":15421,"Passos Maia":3964,"Paulo Lopes":10093,"Pedras Grandes":4371,"Penha":37775,"Peritiba":3041,"Pescaria Brava":10696,"Petrolândia":7041,"Pinhalzinho":24419,"Pinheiro Preto":3662,"Piratuba":6233,"Planalto Alegre":3085,"Pomerode":37602,"Ponte Alta":4350,"Ponte Alta do Norte":3234,"Ponte Serrada":10708,"Porto Belo":32615,"Porto União":33657,"Pouso Redondo":18270,"Praia Grande":8788,"Presidente Castelo Branco":1700,"Presidente Getúlio":22226,"Presidente Nereu":2349,"Princesa":3080,"Quilombo":11502,"Rancho Queimado":3533,"Rio Fortuna":5081,"Rio Negrinho":40096,"Rio Rufino":2426,"Rio das Antas":6405,"Rio do Campo":6663,"Rio do Oeste":8160,"Rio do Sul":78666,"Rio dos Cedros":11247,"Riqueza":4821,"Rodeio":13665,"Romelândia":4613,"Salete":7659,"Saltinho":3575,"Salto Veloso":4508,"Sangão":14022,"Santa Cecília":15734,"Santa Helena":2480,"Santa Rosa de Lima":2137,"Santa Rosa do Sul":10595,"Santa Terezinha":7955,"Santa Terezinha do Progresso":2506,"Santiago do Sul":1749,"Santo Amaro da Imperatriz":30790,"Saudades":10922,"Schroeder":22098,"Seara":19633,"Serra Alta":3374,"Siderópolis":14223,"Sombrio":32040,"Sul Brasil":2907,"São Bento do Sul":88401,"São Bernardino":2715,"São Bonifácio":2977,"São Carlos":10413,"São Cristovão do Sul":6586,"São Domingos":9330,"São Francisco do Sul":57649,"São Joaquim":27109,"São José":301218,"São José do Cedro":14597,"São José do Cerrito":8658,"São João Batista":35926,"São João do Itaperiú":4920,"São João do Oeste":6492,"São João do Sul":9428,"São Lourenço do Oeste":26340,"São Ludgero":14667,"São Martinho":3539,"São Miguel da Boa Vista":1766,"São Miguel do Oeste":48490,"São Pedro de Alcântara":6272,"Taió":19003,"Tangará":8100,"Tigrinhos":2589,"Tijucas":60560,"Timbé do Sul":5512,"Timbó":50613,"Timbó Grande":7536,"Treviso":3939,"Treze Tílias":9749,"Treze de Maio":7679,"Trombudo Central":7661,"Três Barras":20674,"Tubarão":117924,"Tunápolis":5108,"Turvo":13713,"União do Oeste":2784,"Urubici":11079,"Urupema":2771,"Urussanga":21539,"Vargem":2595,"Vargem Bonita":4579,"Vargeão":3729,"Vidal Ramos":6263,"Videira":59839,"Vitor Meireles":5524,"Witmarsum":4569,"Xanxerê":55573,"Xavantina":3462,"Xaxim":35058,"Zortéa":4342,"Água Doce":6547,"Águas Frias":3036,"Águas Mornas":7301,"Águas de Chapecó":6118};
// IPM Educacional (%), IPM Ambiental (%) e receita própria no destino do Atlas (R$ milhões).
const dadosRateioSC={"Abdon Batista":[0.0550910799,0.77796985,5.32639718],"Abelardo Luz":[0.3424881408,0.35915636,17.532023109999997],"Agrolândia":[0.2096860559,0.12360318,10.320006659999999],"Agronômica":[0.075494962,0.41250821,8.23006193],"Alfredo Wagner":[0.104069233,0.13880843,11.41628886],"Alto Bela Vista":[0.0393045111,0.04123364,3.4922511],"Anchieta":[0.0914561792,0.0990012,8.11512649],"Angelina":[0.030013998,1.19305924,5.0442597],"Anita Garibaldi":[0.1254794661,0.14725187,9.46811889],"Anitápolis":[0.0331187761,0.4092576,3.8077046300000004],"Antônio Carlos":[0.1311843888,0.20376599,11.78797429],"Apiúna":[0.2129429359,1.05242591,9.41476507],"Arabutã":[0.0875773572,0.15464164,8.4703555],"Araquari":[0.6792428046,0.21567583,132.34640296999999],"Araranguá":[0.3646681964,0.16922297,67.71259706],"Armazém":[0.0866049392,0.10605464,11.34995525],"Arroio Trinta":[0.0719906922,1.00834598,4.64369166],"Arvoredo":[0.0576587296,0.11399587,7.10664553],"Ascurra":[0.0425546607,0.31731287,7.3025379],"Atalanta":[0.0518100112,0.28264977,4.09806619],"Aurora":[0.0855369549,0.11335531,14.58894287],"Balneário Arroio do Silva":[0.208970804,0.1355802,14.31502952],"Balneário Barra do Sul":[0.158093943,0.65164149,18.14009326],"Balneário Camboriú":[1.8052684125,0.74252459,279.05005513],"Balneário Gaivota":[0.2090110982,0.10487487,21.765436549999997],"Balneário Piçarras":[0.8197020523,0.66131973,65.14973153],"Balneário Rincão":[0.1857310954,0.3409828,11.15798428],"Bandeirante":[0.0632966289,0.11211928,6.84422828],"Barra Bonita":[0.0377726999,0.12387221,4.19806248],"Barra Velha":[0.8365706384,0.22483748,90.93938641000001],"Bela Vista do Toldo":[0.1304487586,0.13592069,5.57579135],"Belmonte":[0.0563898109,0.10447919,3.83807132],"Benedito Novo":[0.0643453684,0.30623347,12.63958248],"Biguaçu":[0.4613890627,0.37051582,82.90562923],"Blumenau":[4.1207685643,1.17122226,398.96668214],"Bocaina do Sul":[0.0835529093,0.27985015,5.84136519],"Bom Jardim da Serra":[0.0564611463,1.21548742,9.54731634],"Bom Jesus":[0.0417316931,0.08073575,4.06135941],"Bom Jesus do Oeste":[0.0347200829,0.08755991,3.06560547],"Bom Retiro":[0.0904408487,0.24350558,9.12805083],"Bombinhas":[0.524499179,0.26864585,44.88661037],"Botuverá":[0.0585608361,0.85505213,8.74608667],"Braço do Norte":[0.344345702,0.22781994,45.32705597],"Braço do Trombudo":[0.0737635498,0.16407899,5.27466687],"Brunópolis":[0.0456627972,0.22123272,4.46359649],"Brusque":[1.6987745282,0.32553306,157.45208141],"Caibi":[0.0741954827,0.12406493,11.09291556],"Calmon":[0.0915677369,0.1354296,3.68251577],"Camboriú":[1.9867200099,0.26874047,138.82131447],"Campo Alegre":[0.2391911969,0.38934786,17.94378573],"Campo Belo do Sul":[0.0560714307,0.31710222,8.14919545],"Campo Erê":[0.1764169935,0.09400681,11.39786074],"Campos Novos":[0.4489622375,0.60638901,37.33627072],"Canelinha":[0.157092255,0.13367776,13.50193539],"Canoinhas":[0.6299616162,0.33958957,51.440762060000004],"Capinzal":[0.3792700424,0.14379547,26.15253579],"Capivari de Baixo":[0.2182525221,0.06507118,21.033226470000002],"Capão Alto":[0.0679160656,0.68661303,5.09804755],"Catanduvas":[0.1541445858,0.50751032,13.202453030000001],"Caxambu do Sul":[0.0722095206,0.08545688,6.29241618],"Caçador":[0.8566632841,0.21543254,81.02754115],"Celso Ramos":[0.0690003616,0.12727339,4.35194534],"Cerro Negro":[0.0591719154,0.35133185,5.2395438599999995],"Chapadão do Lageado":[0.0578537797,0.32857438,4.1966339],"Chapecó":[2.5675675148,0.42718665,372.91113918],"Cocal do Sul":[0.2570838461,0.21878434,20.357114430000003],"Concórdia":[1.1681942801,0.48161025,114.58918679000001],"Cordilheira Alta":[0.0969527038,0.43722881,7.88907479],"Coronel Freitas":[0.1255874568,0.46334421,12.68221729],"Coronel Martins":[0.0577620653,0.1079547,4.44606793],"Correia Pinto":[0.168909117,0.13096296,11.840379409999999],"Corupá":[0.2993356264,0.18813557,18.85708927],"Criciúma":[2.8338905618,0.47011404,247.68503244000001],"Cunha Porã":[0.1343249146,0.14384473,13.999207819999999],"Cunhataí":[0.0453801242,0.11462264,3.2685449699999998],"Curitibanos":[0.3985396196,0.30137961,45.714839500000004],"Descanso":[0.0926786456,0.0943927,11.80828565],"Dionísio Cerqueira":[0.1512785339,0.45801418,27.82389185],"Dona Emma":[0.0547806011,0.14046826,5.68420985],"Doutor Pedrinho":[0.0585041691,0.61846324,6.14792514],"Entre Rios":[0.0385849698,0.17489861,4.13848481],"Ermo":[0.057123645,0.08319968,6.47436472],"Erval Velho":[0.0738218976,0.48633194,5.46206567],"Faxinal dos Guedes":[0.2044980002,0.65090401,11.75645516],"Flor do Sertão":[0.0526749228,0.18778828,4.23420087],"Florianópolis":[3.0981588951,1.83177516,688.26284423],"Formosa do Sul":[0.0439052708,0.27212267,4.194849629999999],"Forquilhinha":[0.3933331294,0.33338012,31.796349569999997],"Fraiburgo":[0.8078234473,0.23399776,26.00614324],"Frei Rogério":[0.0525326589,0.02562674,4.96775201],"Galvão":[0.0858373608,0.15375557,3.73474527],"Garopaba":[0.4170408247,0.76431792,50.41772177],"Garuva":[0.438312723,0.27154625,36.88125444],"Gaspar":[0.9712557524,0.33216776,96.36975207],"Governador Celso Ramos":[0.4403054288,0.77680162,28.0310833],"Gravatal":[0.080895191,0.60670138,16.15182786],"Grão Pará":[0.0756872582,0.55007339,9.95486542],"Guabiruba":[0.5206363631,0.86194398,24.24283955],"Guaraciaba":[0.1804305034,0.09621601,18.80547381],"Guaramirim":[0.6544443853,0.11586567,47.912402650000004],"Guarujá do Sul":[0.1023004291,0.10216791,9.0680454],"Guatambú":[0.1066096739,0.1731304,11.892230040000001],"Herval d'Oeste":[0.2394868014,0.41436651,18.837643919999998],"Ibiam":[0.0528528432,0.12838438,4.10184259],"Ibicaré":[0.0638886795,0.12118249,5.01607876],"Ibirama":[0.21951556,0.43801513,20.48736032],"Ilhota":[0.2950729795,0.34980924,31.86314128],"Imaruí":[0.1544533204,0.47438119,9.82772756],"Imbituba":[0.4318474961,0.32359827,80.72482737],"Imbuia":[0.1062298434,0.13281604,8.89342416],"Indaial":[1.1470705239,1.71999255,76.74001156],"Iomerê":[0.097292145,0.29581877,6.74477387],"Ipira":[0.1143995266,0.2493306,5.31669215],"Iporã do Oeste":[0.1371133228,0.28393996,16.15186553],"Ipuaçu":[0.0756430724,0.46730201,8.69573316],"Ipumirim":[0.1318549248,0.25766652,12.985370779999998],"Iraceminha":[0.0456110632,0.14451825,6.30245281],"Irani":[0.1855413358,0.38040561,11.51684058],"Irati":[0.0353119216,0.07186017,2.63863098],"Irineópolis":[0.2735809078,0.11275972,8.215400890000002],"Itaiópolis":[0.2579701309,0.14395088,22.68842345],"Itajaí":[4.2786390676,0.45871769,617.7181566700001],"Itapema":[1.759099265,1.40153309,146.14242932],"Itapiranga":[0.2629294323,0.41161859,27.73239282],"Itapoá":[0.7137247117,0.32556278,85.00831665999999],"Ituporanga":[0.1612799367,0.34327863,36.50741781],"Itá":[0.1864986058,0.23679381,15.142952339999999],"Içara":[0.8035523799,0.33049352,77.42491262],"Jaborá":[0.0933329496,0.3333701,6.309765720000001],"Jacinto Machado":[0.1662071533,0.36893652,12.933106369999999],"Jaguaruna":[0.2879284556,0.42046562,29.98785741],"Jaraguá do Sul":[2.6277368552,0.73875816,205.87558052],"Jardinópolis":[0.047548802,0.11046288,3.87687178],"Joaçaba":[0.366387418,0.65089444,43.01702458],"Joinville":[10.9514451259,2.40686305,562.1409744299999],"José Boiteux":[0.1077993796,0.18793246,6.12797941],"Jupiá":[0.0341767999,0.0755619,6.281436719999999],"Lacerdópolis":[0.0382557593,0.10380225,3.36697107],"Lages":[1.1831170181,0.44801143,167.35882709999998],"Laguna":[0.1218120878,0.93574383,35.85309453],"Lajeado Grande":[0.0533665771,0.74420443,4.89010829],"Laurentino":[0.0960057961,0.48426128,12.773697949999999],"Lauro Muller":[0.1454024199,0.57281155,16.33111177],"Lebon Régis":[0.1784203867,0.13884494,11.005729709999999],"Leoberto Leal":[0.0446561112,0.15324231,3.53138837],"Lindóia do Sul":[0.0791631191,0.23422331,3.7367919400000003],"Lontras":[0.1815321581,0.11282908,17.56348589],"Luiz Alves":[0.1604261855,0.13709675,11.79077803],"Luzerna":[0.1617677088,0.58566116,9.27439732],"Macieira":[0.0427593089,0.1351717,3.31518713],"Mafra":[0.6066143859,0.15820517,51.67217035],"Major Gercino":[0.0483512604,0.18261462,2.8849434],"Major Vieira":[0.1175839773,0.12280003,7.11975792],"Maracajá":[0.1760566207,0.29971207,8.32265822],"Maravilha":[0.2798806334,0.32671912,36.135585590000005],"Marema":[0.0368074404,0.22334407,4.6256439700000005],"Massaranduba":[0.2594863305,0.17031754,17.564709569999998],"Matos Costa":[0.0612999663,0.14317618,3.5786661300000002],"Meleiro":[0.121633432,0.08448816,9.21653554],"Mirim Doce":[0.0610338706,0.16811527,3.2219233],"Modelo":[0.0639402432,0.10274054,5.866136389999999],"Mondaí":[0.1839020296,0.10943946,19.778723030000002],"Monte Carlo":[0.1621064645,0.12317785,6.1370374199999995],"Monte Castelo":[0.075769848,0.12361435,6.8573594899999994],"Morro Grande":[0.0549730273,0.25034273,3.35420317],"Morro da Fumaça":[0.3599385737,0.16885251,18.09734503],"Navegantes":[2.133009356,0.30815247,139.52247123],"Nova Erechim":[0.0694968314,0.10950591,10.190667289999999],"Nova Itaberaba":[0.0781861199,0.13779532,5.77623576],"Nova Trento":[0.1674761975,0.35976066,17.21743477],"Nova Veneza":[0.2185055807,0.30470863,16.394255479999998],"Novo Horizonte":[0.0398193986,0.06862675,4.88177226],"Orleans":[0.1756701275,1.33588694,23.990863349999998],"Otacílio Costa":[0.3128720643,0.35426324,15.596474899999999],"Ouro":[0.1035793195,0.38087794,10.09566312],"Ouro Verde":[0.0496289341,0.05999889,3.67714111],"Paial":[0.0417599524,0.14569281,3.2918195999999997],"Painel":[0.0317360048,0.19495072,2.22470673],"Palhoça":[1.8047315406,1.10882612,276.82129822],"Palma Sola":[0.1188878364,0.10145873,10.442102740000001],"Palmeira":[0.0529734497,0.11176443,5.0057972600000005],"Palmitos":[0.152286246,0.09427589,17.04040073],"Papanduva":[0.194468342,0.34790983,17.34501358],"Paraíso":[0.0582496573,0.09093253,6.89422091],"Passo de Torres":[0.2854517773,0.04914939,23.66835405],"Passos Maia":[0.051163388,0.48900793,5.643235870000001],"Paulo Lopes":[0.1528927718,1.30473295,7.393047220000001],"Pedras Grandes":[0.0654932692,0.15389243,6.58509716],"Penha":[0.5709753849,0.22910624,47.53281294000001],"Peritiba":[0.0704691664,0.30675926,4.95927055],"Pescaria Brava":[0.1540739221,0.06555583,6.04470651],"Petrolândia":[0.0853059999,0.09871794,12.64689953],"Pinhalzinho":[0.2259315117,0.23950288,31.13287123],"Pinheiro Preto":[0.0701398176,0.47051547,5.47957953],"Piratuba":[0.1489291822,0.59359279,5.990042679999999],"Planalto Alegre":[0.0698674571,0.38321186,3.70783351],"Pomerode":[0.651339073,0.33265033,41.5352404],"Ponte Alta":[0.0691488491,0.31165012,4.91177902],"Ponte Alta do Norte":[0.0422184699,0.08787869,3.49046219],"Ponte Serrada":[0.1216314069,0.5831327,9.18687986],"Porto Belo":[0.5331582651,0.41598726,46.19749394],"Porto União":[0.2172262108,0.27323716,34.53466666],"Pouso Redondo":[0.1003619829,0.171941,21.40680189],"Praia Grande":[0.1075777351,1.27123137,8.8494067],"Presidente Castelo Branco":[0.0505353764,0.13501922,2.15444717],"Presidente Getúlio":[0.2145600169,0.37514952,27.79975956],"Presidente Nereu":[0.0595790439,0.57252875,2.2595884799999997],"Princesa":[0.0620456135,0.13010507,8.550314850000001],"Quilombo":[0.1306489807,0.06563373,8.406470989999999],"Rancho Queimado":[0.0546937239,0.69017278,5.18195356],"Rio Fortuna":[0.0650087446,0.13334667,6.1301346599999995],"Rio Negrinho":[0.6457621204,1.3270279,32.5787664],"Rio Rufino":[0.046708996,0.18683095,4.64913928],"Rio das Antas":[0.1337268734,0.12008398,9.564005289999999],"Rio do Campo":[0.0747747037,0.32893515,7.03190451],"Rio do Oeste":[0.1005977492,0.23086626,10.426652749999999],"Rio do Sul":[0.5425134136,0.25082449,82.500783],"Rio dos Cedros":[0.2168811493,0.22075927,11.21057964],"Riqueza":[0.0723859172,0.10569144,6.94012552],"Rodeio":[0.1574439549,0.17188581,12.84225715],"Romelândia":[0.0543344593,0.08575947,4.45594225],"Salete":[0.0989859354,0.13444864,9.67736655],"Saltinho":[0.0786007894,0.07868743,5.003577229999999],"Salto Veloso":[0.1282371102,0.11249834,5.98057495],"Sangão":[0.0776477391,0.12705804,10.525594960000001],"Santa Cecília":[0.2007166631,0.1001159,14.52624029],"Santa Helena":[0.0561366539,0.20714093,4.49320964],"Santa Rosa de Lima":[0.0650662354,0.1119879,2.9831755600000003],"Santa Rosa do Sul":[0.1871143995,0.12343025,10.43398266],"Santa Terezinha":[0.0966919055,0.76371757,9.45117945],"Santa Terezinha do Progresso":[0.0652607819,0.0776159,3.74392706],"Santiago do Sul":[0.04252104,0.56728445,2.05131927],"Santo Amaro da Imperatriz":[0.3349987135,1.4343673,34.94105638],"Saudades":[0.1390361869,0.25544527,15.935835339999999],"Schroeder":[0.3978374047,0.30940467,22.780991880000002],"Seara":[0.2548327222,0.1315034,20.09111464],"Serra Alta":[0.0688594356,0.1153263,3.63601608],"Siderópolis":[0.1718994365,0.54065996,13.11940609],"Sombrio":[0.4166818677,0.17040802,24.74520734],"Sul Brasil":[0.0607331417,0.59078616,6.03261049],"São Bento do Sul":[1.3489932214,1.96181286,83.67458928],"São Bernardino":[0.0503830767,0.0886355,4.95686657],"São Bonifácio":[0.0355702467,0.54679557,3.7497274099999998],"São Carlos":[0.0953838924,0.17426346,12.396152050000001],"São Cristovão do Sul":[0.0825580317,0.14128797,6.32689151],"São Domingos":[0.0803069788,0.3812402,11.608384330000002],"São Francisco do Sul":[0.644435872,1.24186666,88.794923],"São Joaquim":[0.2606200116,0.45918543,28.63981371],"São José":[2.6924724667,0.4341702,317.23985434],"São José do Cedro":[0.2413771112,0.0777261,19.26821021],"São José do Cerrito":[0.0714227742,0.11756539,12.006209160000001],"São João Batista":[0.43932548,0.21272354,27.634581320000002],"São João do Itaperiú":[0.0930487754,0.12363451,9.30264605],"São João do Oeste":[0.079154463,0.12099189,14.89975689],"São João do Sul":[0.1773888091,0.09503681,11.57596857],"São Lourenço do Oeste":[0.5542182363,0.22136336,35.75971839],"São Ludgero":[0.1813717313,0.63974441,19.702940320000003],"São Martinho":[0.0467854863,0.16986428,4.4619165800000005],"São Miguel da Boa Vista":[0.0475400617,0.07414926,3.13313071],"São Miguel do Oeste":[0.5575057988,0.33295302,52.47316027],"São Pedro de Alcântara":[0.0901197761,0.33129783,6.82368401],"Taió":[0.2157288347,0.18496996,19.713880420000002],"Tangará":[0.1418870877,0.20564327,9.49884647],"Tigrinhos":[0.0451128409,0.07093077,4.02990991],"Tijucas":[0.7605145618,0.38812203,77.29880499999999],"Timbé do Sul":[0.0635521488,0.1832466,5.70698158],"Timbó":[0.5668198113,0.30720767,47.713164320000004],"Timbó Grande":[0.1534998118,0.10765823,8.226132869999999],"Treviso":[0.0429218649,0.2634417,4.63702825],"Treze Tílias":[0.2485075627,0.33095081,17.20127325],"Treze de Maio":[0.1224585138,0.10454171,6.271385],"Trombudo Central":[0.098239431,0.11980823,8.6273375],"Três Barras":[0.2832107621,0.24321942,25.74132457],"Tubarão":[0.5726760679,0.41457482,108.29778381999999],"Tunápolis":[0.0558698212,0.41640748,12.04203432],"Turvo":[0.0946277588,0.38510027,15.72094038],"União do Oeste":[0.0566401998,0.09040451,3.6581247400000003],"Urubici":[0.1514721532,0.96025916,12.71457726],"Urupema":[0.0502151372,0.61612213,4.28901899],"Urussanga":[0.1733845499,0.31696245,19.94561834],"Vargem":[0.0333644453,0.05943347,4.85039511],"Vargem Bonita":[0.0526992521,0.61978476,6.67319254],"Vargeão":[0.076294127,0.09476389,4.9944807],"Vidal Ramos":[0.0922044381,0.29633124,7.24845532],"Videira":[0.7769875653,0.22483431,63.386707779999995],"Vitor Meireles":[0.0690350076,0.35236675,5.3472890600000005],"Witmarsum":[0.0718503856,0.12546396,6.90333298],"Xanxerê":[0.4081339926,0.38519393,58.91846897],"Xavantina":[0.0429584376,0.10162317,6.25878552],"Xaxim":[0.5291932287,0.36505572,37.52167806],"Zortéa":[0.118189108,0.08014576,4.915550489999999],"Água Doce":[0.0899439399,0.10002301,11.21732452],"Águas Frias":[0.0583666743,0.1087144,5.84633607],"Águas Mornas":[0.0858352766,0.55450398,7.33062215],"Águas de Chapecó":[0.0478959948,0.09335153,3.83127949]};
const cotaMunicipiosSC=14407.777145400001; // Cota da planilha recalibrada, em R$ milhões.
// Ano, população de SC e do Brasil. Estimativas até 2026 e projeções da Revisão 2024 desde 2027.
const projecoesIBGE=[
 [2024,8058441,212583750],
 [2025,8187029,213421037],
 [2026,8312759,214211951],
 [2027,8435555,214959713],
 [2028,8555475,215667282],
 [2029,8672401,216337693],
 [2030,8786264,216973093],
 [2031,8896575,217562970],
 [2032,9002882,218096284],
 [2033,9105158,218574144],
 [2034,9203360,218997707],
 [2035,9297441,219367247],
 [2036,9387376,219681891],
 [2037,9473141,219940741],
 [2038,9554784,220144140],
 [2039,9632270,220292836],
 [2040,9705548,220386440],
 [2041,9775189,220425299],
 [2042,9841857,220410205],
 [2043,9905616,220341694],
 [2044,9966509,220220282],
 [2045,10024514,220045691],
 [2046,10079580,219817347],
 [2047,10131642,219535230],
 [2048,10180730,219199916],
 [2049,10226856,218811421],
 [2050,10269934,218369418],
 [2051,10309898,217873978],
 [2052,10346687,217325473],
 [2053,10380278,216724289],
 [2054,10410637,216070026],
 [2055,10437712,215362623],
 [2056,10461472,214603069],
 [2057,10481916,213793298],
 [2058,10499003,212934075],
 [2059,10512737,212025649],
 [2060,10523081,211069036],
 [2061,10530026,210066029],
 [2062,10533611,209018787],
 [2063,10533841,207928784],
 [2064,10530711,206797115],
 [2065,10524257,205625259],
 [2066,10514541,204415091],
 [2067,10501611,203168549],
 [2068,10485507,201887385],
 [2069,10466243,200573375],
 [2070,10443901,199228708]
];
const seriesEstaduais=Object.fromEntries(Object.entries(nacional2026.series).filter(([uf])=>uf!=='SC').map(([uf,serie])=>[uf,new Map(serie)]));
seriesEstaduais.CE=new Map(ce.serie);
seriesEstaduais.BA=new Map(ba.serie);
const dadosIBGE=new Map(projecoesIBGE.map(([ano,popSC,popBrasil])=>[ano,{popSC,popBrasil}]));
const anoInicialItajai=2027, anoMetaItajai=2080, taxaFinalItajai=0.001;
const anoPicoSC=2063, ultimoAnoIBGE=projecoesIBGE.at(-1)[0];
function parametrosExtensaoPos2070(obterPop){
 const anoMedio=(anoPicoSC+1+ultimoAnoIBGE)/2;
 let somaProdutos=0, somaQuadrados=0;
 for(let ano=anoPicoSC+1;ano<=ultimoAnoIBGE;ano++){
  const taxa=obterPop(ano)/obterPop(ano-1)-1;
  const desvioAno=ano-anoMedio;
  somaProdutos+=desvioAno*taxa;
  somaQuadrados+=desvioAno**2;
 }
 return {
  inclinacao:somaProdutos/somaQuadrados,
  taxa2070:obterPop(ultimoAnoIBGE)/obterPop(ultimoAnoIBGE-1)-1
 };
}
const extSC=parametrosExtensaoPos2070(ano=>dadosIBGE.get(ano).popSC);
// Cada exercício usa um único vetor municipal, independentemente da cidade consultada.
const participacoesPopSC=new Map();
const perfisSC=perfisMunicipais.filter(p=>(p.uf??'SC')==='SC');
for(const ano of [2024,2025,2026]){
 const total=dadosIBGE.get(ano).popSC;
 const porNome=new Map();
 let soma=0;
 for(const perfil of perfisSC){
  const habitantes=ano===2026?populacoesSC2026[perfil.nome]:perfil.pop[ano-2024];
  if(!(habitantes>0)||porNome.has(perfil.nome))throw Error('Base populacional de SC inválida em '+ano);
  porNome.set(perfil.nome,habitantes/total);
  soma+=habitantes;
 }
 if(porNome.size!==295||soma!==total)throw Error('População dos municípios de SC diverge da estadual em '+ano);
 participacoesPopSC.set(ano,porNome);
}
const anoInicialPop=projecoesIBGE[0][0];
const qtdAnosPop=anoFinal-anoInicialPop+1;
const tetoDiferencialPop=0.025;
const perfisPopPorUF=new Map();
for(const p of perfisMunicipais){
 const uf=p.uf??'SC';
 if(!perfisPopPorUF.has(uf))perfisPopPorUF.set(uf,[]);
 perfisPopPorUF.get(uf).push(p);
}
const cacheBasePopulacional=new Map();
function modoPopulacaoAtivo(){
 return document.getElementById('modoPopulacao')?.value||'ponderada-20';
}
function obterBasePopulacional(modoPop=modoPopulacaoAtivo()){
 if(cacheBasePopulacional.has(modoPop))return cacheBasePopulacional.get(modoPop);
 const ehFixa=modoPop==='fixa';
 const meiaVida=ehFixa?0:(Number(modoPop.split('-')[1])||20);
 const ufSeries=new Map(),munSeries=new Map();
 for(const [uf,cidades] of perfisPopPorUF){
  const ufArr=new Float64Array(qtdAnosPop);
  const serieUF=seriesEstaduais[uf];
  const extUF=serieUF?parametrosExtensaoPos2070(ano=>serieUF.get(ano)):extSC;
  for(let ano=anoInicialPop;ano<=anoFinal;ano++){
   const idx=ano-anoInicialPop;
   if(serieUF){
    const popHist=serieUF.get(ano);
    if(popHist!=null)ufArr[idx]=popHist;
    else{
     const taxaUF=extUF.taxa2070+(ano-ultimoAnoIBGE)*extUF.inclinacao;
     ufArr[idx]=ufArr[idx-1]*(1+taxaUF);
    }
   }else{
    const dado=dadosIBGE.get(ano);
    if(dado)ufArr[idx]=dado.popSC;
    else{
     const taxaSC=extSC.taxa2070+(ano-ultimoAnoIBGE)*extSC.inclinacao;
     ufArr[idx]=ufArr[idx-1]*(1+taxaSC);
    }
   }
  }
  ufSeries.set(uf,ufArr);
  let soma24=0,soma26=0;
  for(const p of cidades){soma24+=p.pop[0];soma26+=p.pop2026;}
  const gUF24_26=Math.sqrt(soma26/soma24)-1;
  const arrs=cidades.map(p=>{
   const a=new Float64Array(qtdAnosPop);
   a[0]=p.pop[0];a[1]=p.pop[1];a[2]=p.pop2026;
   munSeries.set(p.codigo,a);
   const gMun=Math.sqrt(p.pop2026/p.pop[0])-1;
   const delta=Math.max(-tetoDiferencialPop,Math.min(tetoDiferencialPop,gMun-gUF24_26));
   return {a,p26:p.pop2026,delta};
  });
  for(let ano=2027;ano<=anoFinal;ano++){
   const idx=ano-anoInicialPop;
   const popUFAno=ufArr[idx];
   if(ehFixa){
    for(const item of arrs)item.a[idx]=popUFAno*(item.p26/soma26);
   }else{
    const gUF=popUFAno/ufArr[idx-1]-1;
    const fatorAmort=Math.pow(0.5,(ano-2026)/meiaVida);
    let somaPrelim=0;
    for(const item of arrs){
     const v=Math.max(1,item.a[idx-1]*(1+gUF+item.delta*fatorAmort));
     item.a[idx]=v;somaPrelim+=v;
    }
    const escala=popUFAno/somaPrelim;
    for(const item of arrs)item.a[idx]*=escala;
   }
  }
 }
 // Distrito Federal: diferenca exata entre a projecao IBGE do Brasil e a soma das 26 UFs (2024-2070),
 // estendida de 2071 a 2100 pela taxa de variacao 2069-2070.
 const dfArr=new Float64Array(qtdAnosPop);
 for(let ano=anoInicialPop;ano<=ultimoAnoIBGE;ano++){
  const idx=ano-anoInicialPop;
  let soma26=0;
  for(const arr of ufSeries.values())soma26+=arr[idx];
  dfArr[idx]=Math.max(1,dadosIBGE.get(ano).popBrasil-soma26);
 }
 const extDF=parametrosExtensaoPos2070(ano=>dfArr[ano-anoInicialPop]);
 for(let ano=ultimoAnoIBGE+1;ano<=anoFinal;ano++){
  const idx=ano-anoInicialPop;
  const taxaDF=extDF.taxa2070+(ano-ultimoAnoIBGE)*extDF.inclinacao;
  dfArr[idx]=Math.max(1,dfArr[idx-1]*(1+taxaDF));
 }
 ufSeries.set('DF',dfArr);
 const brasilArr=new Float64Array(qtdAnosPop);
 for(let idx=0;idx<qtdAnosPop;idx++){
  let totalBR=0;
  for(const arr of ufSeries.values())totalBR+=arr[idx];
  brasilArr[idx]=totalBR;
 }
 const resultado={ufSeries,munSeries,brasilArr,modoPop};
 cacheBasePopulacional.set(modoPop,resultado);
 return resultado;
}
function populacaoDoMunicipio(cidade,modoPop=modoPopulacaoAtivo()){
 const {ufSeries,munSeries,brasilArr}=obterBasePopulacional(modoPop);
 const ufArr=ufSeries.get(cidade.uf??'SC'),munArr=munSeries.get(cidade.codigo);
 const populacaoAnual=new Map();
 for(let ano=anoInicialPop;ano<=anoFinal;ano++){
  const idx=ano-anoInicialPop;
  const popSC=ufArr[idx],popItajai=munArr[idx],popBrasil=brasilArr[idx];
  const taxaUF=idx>0?popSC/ufArr[idx-1]-1:null;
  const taxaItajai=idx>0?popItajai/munArr[idx-1]-1:null;
  populacaoAnual.set(ano,{popItajai,popSC,popBrasil,taxaSC:taxaUF,taxaItajai,pesoPop:.8*popItajai/popSC});
 }
 return populacaoAnual;
}
let populacaoAnual=populacaoDoMunicipio(municipio,'ponderada-20');
function fontePopItajai(ano,modoPop=modoPopulacaoAtivo()){
 if(ano>=2024&&ano<=2026)return 'Estimativa IBGE';
 if(modoPop==='fixa')return 'Projeção estadual distribuída pela participação municipal de 2026';
 const mv=Number(modoPop.split('-')[1])||20;
 return 'Projeção estadual IBGE (26 UFs + DF) ponderada pelo ritmo municipal 2024–2026 (meia-vida '+mv+' anos, teto ±2,5 p.p.)';
}

const numeroMunicipiosSC=Object.keys(dadosRateioSC).length;
const fracaoMunicipalIBS=0.25;
const pesosRateioSC={populacao:0.80,educacao:0.10,ambiente:0.05,igual:0.05};
const parteIgualSC=pesosRateioSC.igual/numeroMunicipiosSC;
// Ano-base populacional utilizado como hipótese fora das UFs com IPM integral.
function basePopulacionalDoRateio(anoRepasse,pesoFixo){
 return pesoFixo?2026:anoRepasse-2;
}

// Pesos do IBS próprio por esfera, extraídos da planilha unificada (IPEA/Atual) e base alternativa recalibrada (Consumo).
const pesosUnificados=JSON.parse(document.getElementById('pesosUnificados').textContent);
const STORAGE_KEY_PESOS_CONSUMO='hf_pesos_consumo_v2';
let pesosConsumo=null;
let origemPesosConsumo=null;

function normalizarObjetoPesosDestino(obj){
 if(!obj||typeof obj!=='object')throw Error('JSON de pesos de destino inválido.');
 const pesoDF=Number(obj.pesoDFMunicipal);
 if(!Number.isFinite(pesoDF)||pesoDF<0||pesoDF>=1)throw Error('Campo pesoDFMunicipal ausente ou inválido.');
 if(!obj.estadual||typeof obj.estadual!=='object'||!Object.keys(obj.estadual).length)throw Error('Objeto estadual ausente ou vazio.');
 if(!obj.municipal||typeof obj.municipal!=='object'||!Object.keys(obj.municipal).length)throw Error('Objeto municipal ausente ou vazio.');
 const estadual={},municipal={};
 let somaE=0,somaM=0,maiorE=null,maiorM=null;
 for(const [k,v] of Object.entries(obj.estadual)){
  const n=Number(v);
  if(!Number.isFinite(n)||n<0)throw Error('Peso estadual inválido em '+k);
  estadual[k]=n;somaE+=n;
  if(maiorE===null||n>estadual[maiorE])maiorE=k;
 }
 for(const [k,v] of Object.entries(obj.municipal)){
  const n=Number(v);
  if(!Number.isFinite(n)||n<0)throw Error('Peso municipal inválido em '+k);
  municipal[k]=n;somaM+=n;
  if(maiorM===null||n>municipal[maiorM])maiorM=k;
 }
 if(!(somaE>0)||!(somaM>0))throw Error('Soma dos pesos deve ser positiva.');
 if(Math.abs(somaE-1)>1e-6){for(const k of Object.keys(estadual))estadual[k]/=somaE;estadual[maiorE]+=1-Object.values(estadual).reduce((a,b)=>a+b,0);}
 if(Math.abs(somaM-1)>1e-6){for(const k of Object.keys(municipal))municipal[k]/=somaM;municipal[maiorM]+=1-Object.values(municipal).reduce((a,b)=>a+b,0);}
 return {
  pesoDFMunicipal:pesoDF,
  estadual,
  municipal,
  _meta_recalibracao:obj._meta_recalibracao||null
 };
}

function temPesosConsumo(){
 return Boolean(pesosConsumo&&pesosConsumo.municipal&&pesosConsumo.estadual);
}

function definirPesosConsumo(obj,origem='JSON importado',persistir=true){
 const limpo=normalizarObjetoPesosDestino(obj);
 pesosConsumo=limpo;
 origemPesosConsumo=origem;
 if(persistir){
  try{
   localStorage.setItem(STORAGE_KEY_PESOS_CONSUMO,JSON.stringify({origem,dados:limpo}));
  }catch(_){}
 }
 return {
  origem:origemPesosConsumo,
  meta:limpo._meta_recalibracao,
  municipios:Object.keys(limpo.municipal).length,
  ufs:Object.keys(limpo.estadual).length
 };
}

function carregarPesosConsumoEmbutido(){
 if(typeof window!=='undefined'&&window.PESOS_UNIFICADOS_RECAL_PADRAO&&window.PESOS_UNIFICADOS_RECAL_PADRAO.municipal){
  try{
   const mod=window.PESOS_UNIFICADOS_RECAL_PADRAO?._meta_recalibracao?.modelo||'';
   const lbl=String(mod).includes('v3')
    ?'Matriz Pilares v3 · 4P+Etário + Utilidades + Centralidade + Não Creditável + PIX (integrado)'
    :'Modelo 4 Pilares v2 · Híbrido 50/50 + SICONFI Estadual (integrado)';
   definirPesosConsumo(window.PESOS_UNIFICADOS_RECAL_PADRAO,lbl,false);
   return true;
  }catch(_){}
 }
 const tag=document.getElementById('pesosConsumo');
 if(tag&&tag.textContent&&tag.textContent.trim().length>2){
  try{
   const parsed=JSON.parse(tag.textContent);
   if(parsed&&parsed.municipal&&Object.keys(parsed.municipal).length>0){
    definirPesosConsumo(parsed,'Base SQLite / Embutida (pesosConsumo)',false);
    return true;
   }
  }catch(_){}
 }
 return false;
}

function limparPesosConsumo(){
 try{localStorage.removeItem(STORAGE_KEY_PESOS_CONSUMO);}catch(_){}
 pesosConsumo=null;
 origemPesosConsumo=null;
 carregarPesosConsumoEmbutido();
}

(function initPesosConsumo(){
 if(carregarPesosConsumoEmbutido())return;
 try{
  const salvo=localStorage.getItem(STORAGE_KEY_PESOS_CONSUMO);
  if(salvo){
   const parsed=JSON.parse(salvo);
   if(parsed?.dados)definirPesosConsumo(parsed.dados,parsed.origem||'JSON importado (salvo no navegador)',false);
  }
 }catch(_){}
})();

function baseDestinoAtiva(){
 const val=document.getElementById('baseDestino')?.value||'consumo';
 return (val==='consumo'&&temPesosConsumo())?'consumo':'ipea';
}

function rotuloBaseDestino(base=baseDestinoAtiva()){
 if(base!=='consumo')return 'IPEA / Legado';
 const mod=pesosConsumo?._meta_recalibracao?.modelo||'';
 return String(mod).includes('v3')?'Pilares v3 (POF/Censo/SICONFI/RAIS/PIX)':'4 Pilares v2 (POF/Censo/SICONFI)';
}

function obterPesosDestinoAtivos(base=baseDestinoAtiva()){
 return (base==='consumo'&&temPesosConsumo())?pesosConsumo:pesosUnificados;
}

const pesoMunicipalPlanilha=(base=baseDestinoAtiva())=>obterPesosDestinoAtivos(base).municipal[municipio.codigo]??0;
const pesoEstadualPlanilha=(base=baseDestinoAtiva())=>obterPesosDestinoAtivos(base).estadual[ufAtiva()];
function referenciaMunicipal2014(cidade){
 const [iss,icms]=cidade.anterior.map(v=>v==null?null:v/1e6);
 return {y:cidade.receitas[0][0]-1,iss,icms,totalLocal:iss==null||icms==null?null:iss+icms};
}
const fatos=JSON.parse(document.getElementById('memoria-historica').textContent);
const dadosAnuais=new Map();
function parametrosNacionaisDoAno(regra){
 const nacional={};
 for(const campo of ['refM','refE','custeio'])if(regra[campo]!=null)nacional[campo]=regra[campo];
 return nacional;
}
const subindicesAnuais=new Map();
let fechamento=null;
function projecaoDe2026(tipo,cidade=municipio){
 const entrada=tipo==='fechado'&&fechamento?.mapa.get(cidade.codigo);
 return entrada?{iss:entrada.ano-entrada.sec,icms:entrada.sec}:receitasMunicipais2026.get(cidade.codigo);
}
function referenciasCom2026(base,com2026=true,fecho=null){
 const totais=[0,0,0];
 if(fecho){
  for(const [codigo,r] of fecho.mapa){
   if(codigo===53){totais[0]+=r.sec;totais[2]+=r.ano-r.sec}
   else if(codigo<100)totais[2]+=r.ano;
   else{totais[0]+=r.ano-r.sec;totais[1]+=r.sec}
  }
 }else{
  let somaBase=0;
  for(const [,,,,,,,,code] of base){
   const prev=nacional2026.porEnte?.[code]?.[0];
   if(!prev)continue;
   const v0=Number(prev[0])||0,v1=Number(prev[1])||0,v2=Number(prev[2])||0;
   totais[0]+=v0;totais[1]+=v1;totais[2]+=v2;
   somaBase+=v0+v1+v2;
  }
  if(!(somaBase>0)&&Array.isArray(nacional2026.totais)){
   for(const [i,v] of nacional2026.totais.entries())totais[i]=Number(v)||0;
  }
 }
 const nacional=totais.reduce((s,v)=>s+v,0);
 const crescimento=nacional/fatos.national.at(-1);
 let totalM=0,totalE=0,popM=0,popE=0;
 const registros=base.map(([uf,t,name,principal,fundo,dest,pop,own,code,sec])=>{
  const [iss,cota,icms]=nacional2026.porEnte[code][0];
  const entrada=fecho?.mapa.get(code);
  const ano=entrada?.ano??(iss+cota+icms);
  const anoSec=entrada?.sec??(t==='DF'?iss:cota);
  const media=(v,novo)=>com2026?(7*v*crescimento+novo)/8:v*crescimento;
  const r=(com2026?entrada?.of:null)??(media(principal,ano)+fundo*crescimento),secRef=(com2026?entrada?.secOf:null)??media(sec,anoSec);
  if(t==='M'){totalM+=r;popM+=pop}
  else if(t==='E'){totalE+=r;popE+=pop}
  else{totalM+=secRef;totalE+=r-secRef;popM+=pop;popE+=pop}
  return {uf,t,name,r,pop,own,dest,code,secRef,oficial:entrada?.coef??null};
 });
 const total=totalM+totalE;
 for(const e of registros){
  const capita=e.t==='M'?totalM/popM:e.t==='E'?totalE/popE:totalM/popM+totalE/popE;
  e.ra=Math.min(e.r,3*capita*e.pop);e.w=e.ra/total;
 }
 return {entes:registros,total,crescimento,totais,nacional};
}
function perfil(taxa){
 const razao=taxa**(1/12),pesos=Array.from({length:12},(_,m)=>razao**m);
 const soma=pesos.reduce((a,b)=>a+b,0);return pesos.map(x=>x/soma);
}
function educacaoAnexoII(oe,rti,rei,pesoOE,pesoTI){
 const e=pesoOE/100,t=pesoTI/100;
 return e*oe+(1-e)*(t*rti+(1-t)*rei);
}
// Para UFs sem série anual, projeta a distribuição mais recente disponível.
const ipmIBS2027=JSON.parse(document.getElementById('ipmIBS2027').textContent);
const perfilPorCodigo=new Map(perfisMunicipais.map(p=>[p.codigo,p]));
function criarPesosDinamicos(entes,modoPop=modoPopulacaoAtivo(),baseDestino=baseDestinoAtiva()){
 const pesosRef=obterPesosDestinoAtivos(baseDestino);
 const {ufSeries,munSeries}=obterBasePopulacional(modoPop);
 const idx26=2026-anoInicialPop;
 const metaUF=new Map();
 for(const e of entes){
  if(e.t!=='M')continue;
  const t=metaUF.get(e.uf)??{anterior:0,n:0};
  t.anterior+=Math.max(0,e.dest-e.own);t.n++;
  metaUF.set(e.uf,t);
 }
 const n=entes.length;
 const fixoPorEnte=new Float64Array(n);
 const temIPMFixo=new Uint8Array(n);
 const ipmFixo=new Float64Array(n);
 const pesoM26=new Float64Array(n);
 const pesoDF26=pesosRef.pesoDFMunicipal;
 const caixaM26=1-pesoDF26;
 const ufsLista=Array.from(ufSeries.keys());
 for(const [i,e] of entes.entries()){
  if(e.t==='DF'){
   pesoM26[i]=pesoDF26;
  }else if(e.t==='M'){
   pesoM26[i]=caixaM26*(pesosRef.municipal[e.code]??0);
   if(ipmIBS2027[e.code]!=null){
    temIPMFixo[i]=1;ipmFixo[i]=ipmIBS2027[e.code];
   }else{
    const t=metaUF.get(e.uf);
    const componentes=({SC:dadosRateioSC,CE:ce.rateio,BA:ba.rateio})[e.uf]?.[e.name];
    const proxy=t.anterior?Math.max(0,e.dest-e.own)/t.anterior:1/t.n;
    fixoPorEnte[i]=.05/t.n+(componentes?.length?(.10*componentes[0]+.05*componentes[1])/100:.15*proxy);
   }
  }
 }
 const cacheDestino=new Map(),cacheIPM=new Map();
 function pesosDestino(anoPeso=2026){
  const anoRef=Math.max(anoInicialPop,Math.min(anoPeso,anoFinal));
  if(cacheDestino.has(anoRef))return cacheDestino.get(anoRef);
  const idx=anoRef-anoInicialPop;
  // 1. Redimensionamento dos pesos estaduais + DF (27 UFs) proporcional a evolucao populacional
  const wUF={};
  let somaUF=0;
  for(const uf of ufsLista){
   const arr=ufSeries.get(uf);
   const bruto=(pesosRef.estadual[uf]??0)*(arr[idx]/arr[idx26]);
   wUF[uf]=bruto;somaUF+=bruto;
  }
  for(const uf of ufsLista)wUF[uf]/=somaUF;
  // 2. Redimensionamento dos pesos municipais + DF (esfera municipal)
  const wMBase=new Float64Array(n);
  const dfArr=ufSeries.get('DF');
  const fatorDF=dfArr[idx]/dfArr[idx26];
  let somaM=0,pesoDFBruto=0;
  for(let i=0;i<n;i++){
   const e=entes[i];
   if(e.t==='DF'){
    const v=pesoM26[i]*fatorDF;
    wMBase[i]=v;pesoDFBruto=v;somaM+=v;
   }else if(e.t==='M'){
    const arr=munSeries.get(e.code);
    const v=pesoM26[i]*(arr[idx]/arr[idx26]);
    wMBase[i]=v;somaM+=v;
   }
  }
  for(let i=0;i<n;i++)if(wMBase[i])wMBase[i]/=somaM;
  const res={wUF,wMBase,pesoDF:pesoDFBruto/somaM};
  cacheDestino.set(anoRef,res);
  return res;
 }
 function ipmPorAno(anoPop=2026){
  const anoRef=Math.max(anoInicialPop,Math.min(anoPop,anoFinal));
  if(cacheIPM.has(anoRef))return cacheIPM.get(anoRef);
  const idx=anoRef-anoInicialPop;
  const totais=new Map(),pesos=new Float64Array(n);
  for(const e of entes){
   if(e.t!=='M')continue;
   const pop=munSeries.get(e.code)[idx];
   const t=totais.get(e.uf)??{pop:0,soma:0,maior:-1};
   t.pop+=pop;totais.set(e.uf,t);
  }
  for(let i=0;i<n;i++){
   const e=entes[i];
   if(e.t!=='M')continue;
   const t=totais.get(e.uf);
   const pop=munSeries.get(e.code)[idx];
   pesos[i]=temIPMFixo[i]?ipmFixo[i]:(.8*(pop/t.pop)+fixoPorEnte[i]);
   t.soma+=pesos[i];
   if(t.maior<0||pesos[i]>pesos[t.maior])t.maior=i;
  }
  for(const [uf,t] of totais){
   if(!Number.isFinite(t.soma)||Math.abs(t.soma-1)>.0001)throw Error('Rateio incompleto em '+uf);
   pesos[t.maior]+=1-t.soma;
  }
  cacheIPM.set(anoRef,pesos);
  return pesos;
 }
 function rateioEstadual(anoPop=2026,anoPeso=2026){
  const {wUF}=pesosDestino(anoPeso);
  const ipms=ipmPorAno(anoPop);
  const saida=new Float64Array(n);
  for(let i=0;i<n;i++){
   const e=entes[i],puf=wUF[e.uf];
   saida[i]=e.t==='DF'?puf:e.t==='E'?.75*puf:.25*puf*ipms[i];
  }
  return saida;
 }
 return {pesosDestino,rateioEstadual};
}
function simulate(baseRef,cenario,{pesoFixo=false,guardarFila=false,cidade=municipio}={}){
 const ehBase=cenario?.categoria==='base';
 const usarPesoFixo=pesoFixo||ehBase;
 const modoPop=ehBase?'fixa':(cenario.modoPop||modoPopulacaoAtivo());
 const basePop=obterBasePopulacional(modoPop);
 const populacoes=cidade===municipio?populacaoAnual:populacaoDoMunicipio(cidade,modoPop);
 const usarAjustesAnuais=!ehBase&&cidade.uf===municipio.uf;
 const {entes,total}=baseRef,id=entes.findIndex(x=>x.code===cidade.codigo),city=entes[id];
 const n=entes.length;
 const ibsPorAno=guardarFila?new Map():null;
 const distrital=entes.find(e=>e.t==='DF'),indiceDF=entes.indexOf(distrital);
 const dfPorAno=new Map();
 const legado2026=e=>{
  const importado=cenario.tipoBase==='fechado'?fechamento?.mapa.get(e.code):null;
  const [iss,,icms]=nacional2026.porEnte[e.code][0];
  return importado?{iss:e.t==='DF'?importado.sec:0,icms:importado.ano-(e.t==='DF'?importado.sec:0)}:{iss,icms};
 };
 const baseDF=legado2026(distrital);
 const legadoEstados=entes.filter(e=>e.t==='E').reduce((a,e)=>a+legado2026(e).icms,0);
 const baseDestino=cenario?.baseDestino||baseDestinoAtiva();
 const {pesosDestino,rateioEstadual}=criarPesosDinamicos(entes,modoPop,baseDestino);
 const catarinenses=entes.map((e,i)=>[e,i]).filter(([e])=>e.uf===cidade.uf&&e.t==='M');
 const indexE=entes.findIndex(e=>e.uf===cidade.uf&&e.t==='E');
 const histCoef=city.oficial==null?city.r/total:city.oficial/100,cotaHist=city.r>0?city.secRef/city.r:0;
 const lista=[],meses=[],filas=new Map();
 const ordem=Array.from({length:n},(_,i)=>i),razoes=new Float64Array(n);
 const refBase=calcularReferenciasBase(baseRef.totais);
 const rpl=aliquotasPlenas(cenario,baseRef);
 // No cenário central, a arrecadação plena reproduz o referencial nacional de 2026 com neutralidade por esfera (ISS -> IBS Municipal; ICMS -> IBS Estadual).
 const basePorPonto=baseRef.nacional/(refBase.municipal+refBase.estadual);
 const escalaPorAno=new Float64Array(anoFinal+1);
 const crecPrecosPorAno=new Float64Array(anoFinal+1);
 const crec26PorAno=new Float64Array(anoFinal+1);
 escalaPorAno[anoPrecos]=1;
 crecPrecosPorAno[anoPrecos]=1;
 crec26PorAno[2026]=1;
 let acumEsc=1,acumCrecPrecos=1,acumCrec26=1;
 for(let ay=Math.min(anoPrecos,2026)+1;ay<=anoFinal;ay++){
  if(ay>anoPrecos){
   acumEsc*=1+ipcaDoAno(ay,cenario)/100;
   escalaPorAno[ay]=acumEsc;
   const tY=taxaRealNacional(ay,cenario);
   acumCrecPrecos*=1+tY/100;
   crecPrecosPorAno[ay]=acumCrecPrecos;
  }
  if(ay>2026){
   const t26=taxaRealNacional(ay,cenario);
   acumCrec26*=1+t26/100;
   crec26PorAno[ay]=acumCrec26;
  }
 }
 let compAnt,carrySC=0;
 for(let y=2027;y<=anoFinal;y++){
  const regraAnual=ehBase?{}:(dadosAnuais.get(y)||{});
  const cfg=usarAjustesAnuais?regraAnual:parametrosNacionaisDoAno(regraAnual);
  const pop=ehBase?{...populacoes.get(anoPrecos),taxaSC:0,taxaItajai:0}:populacoes.get(y);
  const anoBaseRateio=basePopulacionalDoRateio(y,usarPesoFixo),popRateio=populacoes.get(anoBaseRateio);
  const anoPesoDestino=(usarPesoFixo||modoPop==='fixa')?2026:y;
  const {wUF,wMBase,pesoDF}=pesosDestino(anoPesoDestino);
  const wSC=wUF[cidade.uf];
  const participacaoAtiva=ehBase?100:cenario.participacao;
  let wM,alvo;
  if(participacaoAtiva===100){
   wM=wMBase;alvo=wMBase[id];
  }else{
   const caixaMun=1-pesoDF;
   const pesoCid=caixaMun>0?wMBase[id]/caixaMun:0;
   const alvoMun=Math.min(1,pesoCid*participacaoAtiva/100);
   alvo=caixaMun*alvoMun;
   const fatorResto=(1-pesoCid)>0?(1-alvoMun)/(1-pesoCid):0;
   wM=Float64Array.from(wMBase,(val,i)=>i===indiceDF?pesoDF:i===id?alvo:val*fatorResto);
  }
  const wE=rateioEstadual(anoBaseRateio,anoPesoDestino);
  const sub=usarAjustesAnuais?subindicesAnuais.get(y):null;
  const mapIPM=new Float64Array(n);
  let somaIPM=0,maior=catarinenses[0][1];
  const idxBase=Math.max(0,Math.min(anoBaseRateio,anoFinal)-anoInicialPop);
  const popUFTotal=basePop.ufSeries.get(cidade.uf)[idxBase];
  for(const [e,i] of catarinenses){
   const v=sub?.get(e.name);
   const populacao=basePop.munSeries.get(e.code)[idxBase];
   const popUF=populacao/popUFTotal;
   mapIPM[i]=v?(v.ipm??(.8*popUF+.1*v.educ+.05*v.amb+.05/catarinenses.length)):wE[i]/(.25*wSC);
   somaIPM+=mapIPM[i];if(mapIPM[i]>mapIPM[maior])maior=i;
  }
  mapIPM[maior]+=1-somaIPM;
  for(const [,i] of catarinenses)wE[i]=.25*wSC*mapIPM[i];
  const ipmIBS=mapIPM[id];
  const regra=transicao(y);
  const aliquotaMunicipal=y<=2028?aliquotaInicialPorEsfera:(cfg.refM??rpl.municipal*regra.implantacao);
  const aliquotaEstadual=y<=2028?aliquotaInicialPorEsfera:(cfg.refE??rpl.estadual*regra.implantacao);
  const fracaoCaixa=y===2027?10/12:1;
  const ipca=ipcaDoAno(y,cenario),escala=escalaPorAno[y]||inflacaoAcumulada(anoPrecos,y,cenario);
  const taxaDoAno=taxaRealNacional(y,cenario);
  const perfilMensal=perfil(fatorNominal(taxaDoAno,ipca));
  const potencial=basePorPonto*escala*fracaoCaixa*(crecPrecosPorAno[y]||crescimentoRealNacionalAcumulado(anoPrecos,y,cenario));
  const mRef=potencial*aliquotaMunicipal,eRef=potencial*aliquotaEstadual,T=mRef+eRef;
  const {historico:h,seguro:f,destino:livre}=regra,fund=T*f;
  const piso=y>=2029&&y<=2077?Math.round((h+f)*1000)/1000:0;
  const propLocal=(v)=>y<2029?1:Math.max(piso,1+v/100);
  const localM=ehBase?1:propLocal(cenario.localMunicipal),localE=ehBase?1:propLocal(cenario.localEstadual);
  const ate2033=y>=2029&&y<=2033;
  const atuais={m:mRef,e:eRef,wM:wM.slice(),wE:wE.slice(),potencial};
  const pagos=new Float64Array(n),media=new Float64Array(n);
  let nBen=0,nm=0,rBen=0,cut=0,dez=new Float64Array(n),reservaDez=0,erroMax=0;
  if(y>=2029&&y<=2096){
   let parteM=0,parteE=0;
   for(let j=0;j<12;j++){
    // A janela contém apenas meses encerrados. Na mudança de referência até 2033,
    // cada parcela do ano anterior é reexpressa à alíquota da própria esfera.
    const mPrev=ate2033?compAnt.potencial*aliquotaMunicipal:compAnt.m;
    const ePrev=ate2033?compAnt.potencial*aliquotaEstadual:compAnt.e;
    const pm0=mPrev*(1-parteM)/12,pm1=mRef*parteM/12;
    const pe0=ePrev*(1-parteE)/12,pe1=eRef*parteE/12;
    for(let i=0;i<n;i++){
     media[i]=pm0*compAnt.wM[i]+pm1*wM[i]+pe0*compAnt.wE[i]+pe1*wE[i];
     razoes[i]=entes[i].ra>0?media[i]/entes[i].ra:Infinity;
    }
    ordem.sort((a,b)=>razoes[a]-razoes[b]||a-b);
    const reserva=f*(mRef*perfilMensal[j]+eRef*perfilMensal[j]);
    let somaR=0,somaD=0,cont=0;
    for(const i of ordem){
     if(!Number.isFinite(razoes[i])||razoes[i]*somaR-somaD>=reserva)break;
     somaR+=entes[i].ra;somaD+=media[i];cont++;
    }
    cut=somaR?(reserva+somaD)/somaR:0;
    let pagosMes=0,itajaiMes=0;
    for(let b=0;b<cont;b++){
     const i=ordem[b],pagamento=Math.max(0,cut*entes[i].ra-media[i]);
     pagos[i]+=pagamento;pagosMes+=pagamento;if(i===id)itajaiMes=pagamento;if(j===11)dez[i]=pagamento;
    }
    if(guardarFila){
     const fator=fatorMonetario(y,cenario);
     meses.push([y,j+1,reserva*fator,pagosMes*fator,itajaiMes*fator]);
    }
    erroMax=Math.max(erroMax,Math.abs(reserva-pagosMes));
    if(erroMax>1e-7*Math.max(1,fund))throw Error('Diferença na distribuição mensal do seguro em '+y);
    if(j===11)reservaDez=reserva;
    parteM+=perfilMensal[j];parteE+=perfilMensal[j];
   }
   for(let i=0;i<n;i++)if(pagos[i]>0){nBen++;nm+=entes[i].t==='M';rBen+=entes[i].r}
   if(guardarFila){
    const ord=Uint16Array.from(ordem),valores=atuais,mediaTotal=media.reduce((a,b)=>a+b,0);
    const fator=fatorMonetario(y,cenario);
    const ibsMes=mRef*perfilMensal[11]+eRef*perfilMensal[11];
    filas.set(y,()=>{
     let somaR=0,somaD=0,custoCidade=0,cidade;
     const rows=Array.from(ord,(i,j)=>{
      const e=entes[i],razao=e.ra?media[i]/e.ra:0;
      const row={...e,rank:j+1,q:mediaTotal&&e.ra?razao*total/mediaTotal:0,razaoDezembro:razao,d:T?(valores.m*valores.wM[i]+valores.e*valores.wE[i])/T:0,dFila:mediaTotal?media[i]/mediaTotal:0,pay:pagos[i]*fator,seguroDezembro:dez[i]*fator};
      if(i===id){cidade=row;custoCidade=ibsMes?Math.max(0,razao*somaR-somaD)/ibsMes:0}
      somaR+=e.ra;somaD+=media[i];return row;
     });
     return {rows,cidade,custoCidade,totalPago:pagos.reduce((a,b)=>a+b,0)*fator};
    });
   }
  }
  compAnt=atuais;
  const hist=T*h*histCoef,pay=pagos[id],brutoSC=eRef*wSC*(livre+localE-1);
  const positivos=(cfg.multas||0)*escala;
  const baixas=((y>=2033?(cfg.creditos||0)+(cfg.estoques||0):0)+(cfg.devolucoes||0))*escala;
  const sobras=brutoSC+positivos-baixas;
  const excessoSC=Math.max(0,-sobras);
  const baseEstadualRateio=Math.max(0,sobras)*(1-Math.min(cfg.pobreza||0,limiteFundoPobreza(y,cfg.razaoFundo))/100);
  carrySC+=excessoSC; // Art. 118 §1. Saldo de responsabilidade estadual.
  const absorvido=Math.min(carrySC-excessoSC,h*T*(entes[indexE].oficial==null?entes[indexE].r/total:entes[indexE].oficial/100)+pagos[indexE]);
  carrySC-=absorvido;
  const totalCotasSC=.25*baseEstadualRateio,cotaEstadual=totalCotasSC*ipmIBS;
  const ibsMunicipal=mRef*alvo*(livre+localM-1);
  const {iss,icms}=projetaTributos(y,regra.legado,cenario,cidade);
  const ibsBruto=hist+pay+ibsMunicipal+cotaEstadual,taxaCGIBS=cfg.custeio??percentualCusteio(y);
  const custeioCGIBS=-ibsBruto*taxaCGIBS/100;
  const bruto=iss+icms+ibsBruto,totalLocal=bruto+custeioCGIBS;
  // Ordem legal (LC 227/2026, arts. 47, 51 e 125–128; CF art. 212-A, II):
  // 1) Retenção do custeio do CGIBS sobre as parcelas de IBS; 2) Retenção de 20% do FUNDEB sobre o valor após CGIBS.
  const fatorAposCGIBS=Math.max(0,1-taxaCGIBS/100);
  const fundeb=-aliquotaFundeb*(icms+(cotaEstadual+(hist+pay)*cotaHist)*fatorAposCGIBS);
  if(ibsPorAno){
   // Todas as cidades compartilham os mesmos caixas, a mesma fila e o mesmo cenário.
   const fator=fatorMonetario(y,cenario);
   const receitas=Float64Array.from(entes,(ente,i)=>{
    if(ente.t!=='M')return 0;
    const coeficiente=ente.oficial==null?ente.r/total:ente.oficial/100;
    const proprio=mRef*wM[i]*(livre+(i===id?localM-1:0));
    const cota=ente.uf===cidade.uf?totalCotasSC*mapIPM[i]:eRef*wE[i]*livre;
    return (T*h*coeficiente+pagos[i]+proprio+cota)*fator;
   });
   ibsPorAno.set(y,receitas);
   const coef=e=>e.oficial==null?e.r/total:e.oficial/100;
   const escalaSemReformaDF=escala*(crec26PorAno[y]||crescimentoRealNacionalAcumulado(2026,y,cenario));
   const escalaLegado=regra.legado*escalaSemReformaDF;
   const iss=baseDF.iss*escalaLegado*fator,icms=baseDF.icms*escalaLegado*fator;
   const semReformaDF=(baseDF.iss+baseDF.icms)*escalaSemReformaDF*fator;
   const destinoM=mRef*wM[indiceDF]*livre*fator,destinoE=eRef*wE[indiceDF]*livre*fator;
   const historico=T*h*coef(distrital)*fator,seguro=pagos[indiceDF]*fator;
   const ibs=destinoM+destinoE+historico+seguro;
   const pesoICMS=distrital.r>0?(distrital.r-distrital.secRef)/distrital.r:0;
   const custeio=ibs*taxaCGIBS/100;
   // FUNDEB no DF (CF art. 212-A, II; LC 227/2026 art. 125): incide após CGIBS sobre 100% da parcela estadual (destinoE) e sobre a fração ICMS do Fundo/Seguro (exclui destinoM/ISS).
   const fundebIBS=(destinoE+(historico+seguro)*pesoICMS)*fatorAposCGIBS*aliquotaFundeb;
   let estadosBruto=legadoEstados*escalaLegado*fator;
   for(const [i,e] of entes.entries()){
    if(e.t!=='E')continue;
    // Para a UF ativa, reflete os ajustes do art. 118 (sobras líquidas menos a cota municipal de 25%), preservando consistência com baseEstadualRateio.
    const destino=i===indexE?Math.max(0,Math.max(0,sobras)-totalCotasSC):(eRef*wE[i]*livre);
    estadosBruto+=(destino+T*h*coef(e)+pagos[i])*fator;
   }
   dfPorAno.set(y,{iss,icms,semReforma:semReformaDF,destinoM,destinoE,historico,seguro,ibs,fundebIBS,custeio,
    bruto:iss+icms+ibs,ibsAposDeducoes:ibs-fundebIBS-custeio,estadosBruto});
  }
  const somaJanela=media.reduce((a,b)=>a+b,0);
  const numMunUF=catarinenses.length||1;
  const pesoIgual=0.05/numMunUF;
  const pesoPopCalc=popRateio.pesoPop;
  const subCid=sub?.get(city.name);
  const compOficial=({SC:dadosRateioSC,CE:ce.rateio,BA:ba.rateio})[cidade.uf]?.[city.name];
  let pesoEduc=0,pesoAmb=0,origemEduAmb='proxy_tecnica';
  if(subCid&&subCid.ipm==null&&Number.isFinite(subCid.educ)&&Number.isFinite(subCid.amb)){
   pesoEduc=0.10*subCid.educ;pesoAmb=0.05*subCid.amb;origemEduAmb='editado_usuario';
  }else if(compOficial?.length>=2){
   pesoEduc=0.10*(compOficial[0]/100);pesoAmb=0.05*(compOficial[1]/100);origemEduAmb='oficial_sefaz';
  }else{
   const resto=Math.max(0,ipmIBS-pesoPopCalc-pesoIgual);
   pesoEduc=resto*(2/3);pesoAmb=resto*(1/3);
   origemEduAmb=ipmIBS2027[city.code]!=null?'ipm_sefaz':'proxy_tecnica';
  }
  const somaComp=pesoPopCalc+pesoEduc+pesoAmb+pesoIgual;
  const ajusteComp=ipmIBS-somaComp;
  const pesoPopFinal=Math.max(0,pesoPopCalc+(Math.abs(ajusteComp)<1e-3?ajusteComp:0));
  const parcelaPopCalc=totalCotasSC*pesoPopFinal;
  const parcelaEducCalc=totalCotasSC*pesoEduc;
  const parcelaAmbCalc=totalCotasSC*pesoAmb;
  const parcelaIgualCalc=totalCotasSC*pesoIgual;
  lista.push({y,T,mRef,eRef,fracaoLegado:regra.legado,h,f,fracaoDestino:livre,cut:somaJanela?cut*total/somaJanela:null,corteDezembro:y>=2029&&y<=2096?cut:null,hist,fund,pay,n:nBen,nm,share:rBen/total,
   aliquotaMunicipal,aliquotaEstadual,localM:localM*aliquotaMunicipal,localE:localE*aliquotaEstadual,piso,erroMax,excessoSC,carrySC,positivos,baixas,indiceProprioPercentual:T?100*mRef*alvo/T:0,brutoSC,
   wMunNacional:alvo,wMunEntreMunicipios:(1-pesoDF)>0?alvo/(1-pesoDF):0,wUfNacional:wSC,numMunUF,origemEduAmb,
   indiceSCPercentual:T?100*eRef*wSC/T:0,ibsMunicipal,totalCotasSC,cotaEstadual,dest:ibsMunicipal+cotaEstadual,ibs:ibsMunicipal+cotaEstadual+hist,
   baseEstadualRateio,ipmIBS,anoBaseRateio,popRateio,pesoAplicado:pesoPopFinal,pesoEduc,pesoAmb,pesoIgual,
   parcelaPop:parcelaPopCalc,parcelaEduc:parcelaEducCalc,parcelaAmb:parcelaAmbCalc,parcelaIgual:parcelaIgualCalc,
   ...pop,iss,icms,ibsBruto,taxaCGIBS,custeioCGIBS,ibsAposCGIBS:ibsBruto+custeioCGIBS,totalLocal,bruto,fundeb,liquido:totalLocal+fundeb});
 }
 const annual=serieAnual(lista,cenario,cidade).map(r=>{
  if(r.y<2027)Object.assign(r,{bruto:r.totalLocal,fundeb:r.icms==null?null:-aliquotaFundeb*r.icms,
   liquido:r.totalLocal==null?null:r.totalLocal-aliquotaFundeb*r.icms});
  return naUnidadeDoCenario(r,cenario);
 });
 const anterior=referenciaMunicipal2014(cidade);
 const ref14={...anterior,bruto:anterior.totalLocal,fundeb:anterior.icms==null?null:-aliquotaFundeb*anterior.icms,liquido:anterior.totalLocal==null?null:anterior.totalLocal-aliquotaFundeb*anterior.icms};
 return {filaDoAno:y=>filas.get(y)?.(),ibsPorAno,dfPorAno,baseDF,legadoEstados,city,cenario,referencia2014:naUnidadeDoCenario(ref14,cenario),years:annual.filter(r=>r.y>=2029),annual,total,histCoef,cotaHist,baseRef,meses};
}

