
const base=JSON.parse(document.querySelector('#base').textContent),el=id=>document.getElementById(id),nf=(x,k=2)=>x==null?'—':x.toLocaleString('pt-BR',{minimumFractionDigits:k,maximumFractionDigits:k}),pct=(x,k=2)=>nf(100*x,k)+'%',escapeHTML=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const indiceIpeaPercentual=()=>100*pesoMunicipalPlanilha();
const campoIPCALongo=el('param-ipca');
campoIPCALongo.defaultValue=campoIPCALongo.value=String(ipcaPadrao[2030].taxa).replace('.',',');
const camposCenario=Array.from(document.querySelectorAll('input[data-param]'));
function limiteParticipacao(cidade=municipio){
 const peso=pesosUnificados.municipal[cidade.codigo]??0;
 return peso>0?Math.floor(1000/peso)/10:100;
}
el('param-participacao').setAttribute('aria-valuemax',limiteParticipacao());
el('indiceIpea').textContent=nf(indiceIpeaPercentual(),8)+'%';
el('pesoSCIpea').textContent=pct(pesoEstadualPlanilha(),8);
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
function serieReceitaExibida(limite){
 return model.annual.filter(linha=>linha.y>=anoInicialExibicao&&linha.y<=limite);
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
  ['issIntegral','ISS'],
  ['icmsIntegral','ICMS Cota-parte bruta'],
  ['somaSimulada','Total sem reforma']
 ];
 const comReforma=colunasReceita.map(([campo,nome])=>[campo,{
  cotaEstadual:'IBS cota-parte estadual',pay:'Seguro Receita',bruto:'Total com reforma'
 }[campo]??nome]);
 const camposGrafico=[...comReforma,...comparativas];
 const cores={iss:'#8d609a',icms:'#567f60',hist:'#00796f',ibsMunicipal:'#6ca7d3',cotaEstadual:'#d88e66',pay:'#a1335b',bruto:'#00796f',issIntegral:'#b14432',icmsIntegral:'#137ca0',somaSimulada:'#354d67'};
 const cenarios=[comReforma.at(-1),comparativas[2]];
 const visiveis=new Set(cenarios.map(([campo])=>campo));
 const horizonte=el('horizonteGrafico');
 let serie=[],ano=Number(horizonte.value),largura=0,minimoY=0,maximoY=1;
 const valorNoEixo=(indice,campo)=>serie[indice][campo];
 const esquerda=55,direita=22,topo=32,fundo=235,altura=264;
 const x=anoRef=>esquerda+(anoRef-serie[0].y)*(largura-esquerda-direita)/(serie.at(-1).y-serie[0].y);
 const y=valor=>fundo-(valor-minimoY)/(maximoY-minimoY)*(fundo-topo);
 const opcoes=campos=>campos.map(([campo,nome])=>
  '<label style="--cor:'+cores[campo]+'"><input type="checkbox" value="'+campo+'" '+(visiveis.has(campo)?'checked':'')+'>'+nome+'</label>').join('');
 legenda.innerHTML=opcoes(comReforma.filter(([campo])=>campo!=='bruto'));
 el('seriesComparacao').innerHTML=opcoes(comparativas.filter(([campo])=>campo!=='somaSimulada'));
 const seletorAno=el('projAno');
 const parcelas=[
  ['iss','ISS'],['icms','Cota-parte do ICMS'],['hist','Fundo de Transição'],
  ['ibsMunicipal','IBS municipal'],['cotaEstadual','Cota-parte do IBS estadual'],['pay','Seguro-receita']
 ];
 const dinheiro=valor=>Number.isFinite(valor)?'R$ '+nf(valor)+' mi':'Indisponível';
 function atualizarResumo(linha){
  const com=linha.bruto,sem=linha.somaSimulada;
  const diferenca=Number.isFinite(com)&&Number.isFinite(sem)?com-sem:null;
  const taxa=Number.isFinite(diferenca)&&sem!==0?diferenca/sem:null;
  const sinal=taxa==null||Math.abs(taxa)<.00005?'':taxa<0?'−':'+';
  seletorAno.value=String(linha.y);
  const percentual=el('projPercentual');
  percentual.textContent=taxa==null?'—':sinal+pct(Math.abs(taxa));
  percentual.dataset.sinal=sinal==='−'?'queda':sinal==='+'?'alta':'';
  el('projMontante').textContent=diferenca==null?'Comparação indisponível':Math.abs(diferenca)<.005?'Mesma receita nos dois cenários':'R$ '+nf(Math.abs(diferenca))+' milhões '+(diferenca<0?'a menos':'a mais');
  el('projCom').textContent=dinheiro(com);
  el('projSem').textContent=dinheiro(sem);
  el('projTituloComp').textContent='Composição da receita em '+linha.y;
  const itens=parcelas.filter(([campo])=>Number.isFinite(linha[campo])&&linha[campo]!==0);
  const proporcao=Number.isFinite(com)&&com>0;
  const barra=el('projFaixa');
  barra.hidden=!proporcao||!itens.length||itens.some(([campo])=>linha[campo]<0);
  barra.innerHTML=barra.hidden?'':itens.map(([campo])=>'<span style="--cor:'+cores[campo]+';width:'+100*linha[campo]/com+'%"></span>').join('');
  el('projParcelas').innerHTML=itens.map(([campo,nome])=>'<div style="--cor:'+cores[campo]+'"><dt>'+nome+'</dt><dd><b>'+dinheiro(linha[campo])+'</b>'+(proporcao?'<small>'+pct(linha[campo]/com)+'</small>':'')+'</dd></div>').join('')||
   '<div>'+(com===0?'Receita total igual a zero.':'Composição indisponível para este ano.')+'</div>';
 }
 function faixaEntreCenarios(primeiroProjetado){
  if(!visiveis.has('bruto')||!visiveis.has('somaSimulada'))return '';
  const trechos=[];
  let pontos=[];
  function fechar(){
   if(pontos.length>1){
    const linha=(seq,campo)=>seq.map(p=>x(p.y).toFixed(2)+' '+y(p[campo]).toFixed(2)).join(' L');
    trechos.push('M'+linha(pontos,'bruto')+' L'+linha(pontos.reverse(),'somaSimulada')+' Z');
   }
   pontos=[];
  }
  for(const p of serie){
   if(p.y>=primeiroProjetado&&Number.isFinite(p.bruto)&&Number.isFinite(p.somaSimulada))pontos.push(p);
   else fechar();
  }
  fechar();
  return '<path data-faixa="cenarios" d="'+trechos.join(' ')+'" fill="#dcede9"/>';
 }

 function mostrarAno(novoAno){
  ano=novoAno;
  svg.dataset.ano=String(ano);
  const indice=serie.findIndex(z=>z.y===ano);
  const linha=serie[indice],anterior=completarHistoricoDoGrafico(anteriorNaSerieExibida(indice,serie));
  const campos=[...cenarios,...camposGrafico.filter(([campo])=>!cenarios.some(([k])=>k===campo))].filter(([campo])=>visiveis.has(campo));
  atualizarResumo(linha);
  el('resumoAnoGrafico').textContent=ano+' · '+linha.situacao+' · R$ milhões '+unidadeDaSerie(model.cenario)+' e variação sobre '+anterior.y;
  el('valoresGrafico').innerHTML=campos.map(([campo,nome])=>
   '<div style="--cor:'+cores[campo]+'"><dt>'+nome+'</dt><dd>'+valorComVariacao(linha[campo],anterior[campo],campo==='pay')+'</dd></div>').join('');
  const cursor=el('cursorGrafico');
  if(!cursor)return;
  const pos=x(ano);
  cursor.innerHTML=(ano===serie.at(-1).y?'':'<line x1="'+pos+'" x2="'+pos+'" y1="'+topo+'" y2="'+fundo+'" stroke="#77898d" stroke-dasharray="3 3"/>')+
   campos.filter(([campo])=>valorNoEixo(indice,campo)!=null).map(([campo])=>
    '<circle cx="'+pos+'" cy="'+y(valorNoEixo(indice,campo))+'" r="3.6" fill="'+cores[campo]+'" stroke="white" stroke-width="1.3"/>').join('');
 }
 function desenhar(){
  largura=svg.clientWidth;
  if(!serie.length||!largura)return;
  svg.setAttribute('viewBox','0 0 '+largura+' '+altura);
  const campos=camposGrafico.filter(([campo])=>visiveis.has(campo));
  if(!campos.length){
   svg.innerHTML='<text x="50%" y="50%" text-anchor="middle">Selecione uma receita para exibir a série.</text>';
   mostrarAno(ano);
   return;
  }
  const valores=campos.flatMap(([campo])=>serie.map((_,i)=>valorNoEixo(i,campo))).filter(Number.isFinite);
  const minimo=Math.min(0,...valores),maximo=Math.max(0,...valores);
  const passoBruto=(maximo-minimo||1)/5;
  const ordem=10**Math.floor(Math.log10(passoBruto));
  const escalaY=([1,2,2.5,5,10].find(n=>n*ordem>=passoBruto)??10)*ordem;
  minimoY=Math.floor(minimo/escalaY)*escalaY;
  maximoY=Math.max(minimoY+escalaY,Math.ceil(maximo/escalaY)*escalaY);
  const primeiro=serie[0].y,ultimo=serie.at(-1).y;
  const ultimoReal=serie.filter(z=>z.situacao!=='Projetado').at(-1)?.y??primeiro-1;
  const divisao=Math.max(esquerda,Math.min(x(ultimo),x(ultimoReal+.5))),fim=x(ultimo);
  const partes=['<rect x="'+divisao+'" y="'+topo+'" width="'+(fim-divisao)+'" height="'+(fundo-topo)+'" fill="#f4f9f7"/>',
   faixaEntreCenarios(ultimoReal)];
  for(let marca=Math.round(minimoY/escalaY);marca<=Math.round(maximoY/escalaY);marca++){
   const v=marca*escalaY,pos=y(v);
   partes.push('<line x1="'+esquerda+'" x2="'+fim+'" y1="'+pos+'" y2="'+pos+'" stroke="#d5e1de"/>',
    '<text x="'+(esquerda-8)+'" y="'+(pos+4)+'" text-anchor="end">'+nf(v,Number.isInteger(v)?0:Math.min(6,Math.max(1,1-Math.floor(Math.log10(escalaY)))))+'</text>');
  }
  const espaco=largura<450?49:57;
  const intervalo=[3,5,10,20,50].find(p=>x(primeiro+p)-x(primeiro)>=espaco)??50;
  const marcas=[primeiro];
  for(let a=primeiro+intervalo;a<ultimo;a+=intervalo)if(fim-x(a)>=espaco)marcas.push(a);
  marcas.push(ultimo);
  for(const a of marcas)partes.push('<text x="'+x(a)+'" y="'+(fundo+22)+'" text-anchor="middle" class="'+(a===ultimo?'proj-year':'')+'">'+a+'</text>');
  const legendaReal=divisao-esquerda>=65?'<text x="'+esquerda+'" y="18">Realizado</text>':'';
  partes.push('<line x1="'+divisao+'" x2="'+divisao+'" y1="21" y2="'+fundo+'" stroke="#98afa8" stroke-dasharray="3 4"/>',
   legendaReal+'<text x="'+(divisao+6)+'" y="18">Projetado</text>');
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
    if(campo.endsWith('Integral'))estilo='stroke-dasharray="1 5" stroke-linecap="round"';
    if(campo==='somaSimulada')estilo='stroke-dasharray="6 4"';
    const espessura=campo==='bruto'||campo==='somaSimulada'?3:2;
    const cor=campo==='bruto'&&!projecao?'#586f70':cores[campo];
    partes.push('<path data-serie="'+campo+'" d="'+caminho+'" fill="none" stroke="'+cor+'" stroke-width="'+espessura+'" stroke-linejoin="round" '+estilo+'/>');
   }
  }
  const camposPrincipais=cenarios.filter(([campo])=>visiveis.has(campo));
  for(const [campo] of camposPrincipais){
   const pontos=campo==='bruto'?[serie[0],serie.find(p=>p.y===ultimoReal),serie.at(-1)]:[serie.at(-1)];
   for(const ponto of pontos){
    if(!ponto||!Number.isFinite(ponto[campo]))continue;
    const cor=campo==='bruto'&&ponto.y<=ultimoReal?'#586f70':cores[campo];
    partes.push('<circle cx="'+x(ponto.y)+'" cy="'+y(ponto[campo])+'" r="3.1" fill="white" stroke="'+cor+'" stroke-width="1.9"/>');
   }
  }
  const indice33=serie.findIndex(p=>p.y===2033);
  if(visiveis.has('bruto')&&indice33>0&&ultimo<=2040){
   const v=serie[indice33].bruto,anterior=serie[indice33-1].bruto;
   const taxa=variacaoAnual(v,anterior);
   if(Number.isFinite(taxa)&&Number.isFinite(v)&&largura>=420){
    const px=x(2033),py=y(v),abaixo=fundo-py>48,desloc=abaixo?20:-28;
    const ax=px+8,ay=py+desloc;
    partes.push('<g><circle cx="'+px+'" cy="'+py+'" r="3" fill="white" stroke="'+cores.bruto+'" stroke-width="1.7"/>',
     '<path d="M'+px+' '+(py+(abaixo?4:-4))+' V'+(ay-(abaixo?5:-5))+' L'+ax+' '+ay+'" fill="none" stroke="#849d95"/>',
     '<text class="proj-year" x="'+(ax+3)+'" y="'+(ay+3)+'">2033</text><text x="'+(ax+3)+'" y="'+(ay+18)+'">'+(taxa<0?'−':taxa>0?'+':'')+pct(Math.abs(taxa))+' no ano</text></g>');
   }
  }
  svg.innerHTML=partes.join('')+'<g id="cursorGrafico"></g>';
  mostrarAno(ano);
 }
 function consultarPonto(evento){
  if(!serie.length||!visiveis.size||!largura)return;
  const caixa=svg.getBoundingClientRect();
  const frac=((evento.clientX-caixa.left)*largura/caixa.width-esquerda)/(largura-esquerda-direita);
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
 function aplicarHorizonte(){
  const ultimo=Number(horizonte.value);
  serie=serieReceitaExibida(ultimo).map(completarHistoricoDoGrafico);
  if(seletorAno.options.length!==serie.length){
   seletorAno.replaceChildren(...serie.map(p=>new Option(String(p.y),String(p.y))));
  }
  ano=Math.max(serie[0].y,Math.min(ano,ultimo));
  mostrarAno(ano);
  svg.setAttribute('aria-label','Linhas de receita de ' + municipio.nome + ' de '+serie[0].y+' a '+ultimo+'. ');
  desenhar();
 }
 horizonte.onchange=()=>{ano=Number(horizonte.value);aplicarHorizonte();};
 return aplicarHorizonte;
}
function unidadeDaSerie(cenario){
 return cenario.modo==='real'?'de dez/2026':'nominais';
}
function unidadePrecos(cenario){
 return unidadeDaSerie(cenario);
}
function atualizarMemoria(cenario){
 const real=cenario.modo==='real';
 el('param-ipca').disabled=real;
 for(const botao of document.querySelectorAll('button[data-campo="ipca"]'))botao.disabled=real;
 for(const item of document.querySelectorAll('[data-precos]'))item.textContent=real?'a preços de dezembro de 2026':'em valores nominais';
 for(const item of document.querySelectorAll('[data-unidade]'))item.textContent=unidadeDaSerie(cenario);
 
 el('memoriaIPCA').innerHTML=Array.from({length:anoFinal-2015+1},(_,i)=>{
  const ano=2015+i;
  return bodyRow([ano,nf(ipcaDoAno(ano,cenario))+'%',ano<anoPrecos?'IBGE':ano<2030?escapeHTML(ipcaPadrao[ano].fonte):cenario.ipca===ipcaPadrao[2030].taxa?'Premissa de longo prazo':'Taxa ajustada no cenário',nf(fatorMonetario(ano,cenario),6)]);
 }).join('');
 const taxaExibida=valor=>valor.toLocaleString('pt-BR',{maximumFractionDigits:8})+'%';
 const bases=[
  ['ISS',2027,'2027 a 2030',cenario.iss],
  ['Cota-parte bruta do ICMS',2027,'2027 a 2030',cenario.icms],
  ['Base nacional do IBS',2027,'2027 a 2032',taxaRealNacional(2027,cenario)],
  ['Receita nacional',2033,'2033 a 2100',taxaRealNacional(2033,cenario)]
 ];
 el('tituloTaxaAplicada').textContent='Taxa nominal no primeiro ano de aplicação';
 el('metodoTaxas').innerHTML=bases.map(([nome,inicio,periodo,taxa])=>{
  const definicao=nome==='Base nacional do IBS'?'Premissa fixa do painel':'Ajustável nos parâmetros';
  return bodyRow([nome,periodo,taxaExibida(taxa),taxaExibida(100*(fatorNominal(taxa,ipcaDoAno(inicio,cenario))-1)),definicao]);
 }).join('');
 const issExemplo=1000*fatorNominal(cenario.iss,ipcaDoAno(2027,cenario))*fatorMonetario(2027,cenario);
 const unidade=real?'a preços de dezembro de 2026':'em valores nominais';
 el('exemploBaseISS').textContent='Com os parâmetros selecionados, cada R$ 1.000,00 de ISS em 2026 equivale a R$ '+nf(issExemplo,2)+' em 2027, '+unidade+'. O cálculo aplica '+taxaExibida(ipcaDoAno(2027,cenario))+' de IPCA e '+taxaExibida(cenario.iss)+' de crescimento real.';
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
   texto(p,el('titulo-receita').querySelector('small').textContent,margem,531,10);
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
const periodoTabela=el('periodoTabela');
let tabelaExpandida=false;
function atualizarTabelaAnual(){
 const limite=tabelaExpandida?anoFinal:2040;
 const linhas=serieReceitaExibida(limite);
 el('anoRows').innerHTML=linhas.map(linhaAnual).join('');
}
periodoTabela.onclick=()=>{
 tabelaExpandida=!tabelaExpandida;
 periodoTabela.setAttribute('aria-expanded',String(tabelaExpandida));
 el('setaTabela').textContent=tabelaExpandida?'↑':'↓';
 el('rotuloPeriodoTabela').textContent='Clique para visualizar até '+(tabelaExpandida?2040:anoFinal);
 atualizarTabelaAnual();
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
 const cenario={modo:el('modoValores').value,modoPop:modoPopulacaoAtivo(),tipoBase:fechamento?'fechado':'realizado',edicaoAnual,
 };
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
 const aliquotas=aliquotasPlenas(cenario);
 const fatores=[cenario.receitaNacional,cenario.iss,cenario.icms].map(taxa=>fatorNominal(taxa,cenario.ipca));
 if(fatores.some(f=>!Number.isFinite(1e12*Math.max(1,aliquotas.municipal,aliquotas.estadual)*Math.max(1,f)**(anoFinal-anoPrecos+2)))){
  el('status').textContent='A taxa informada excede a capacidade numérica da projeção.';return;
 }
 if(model&&model.cenario.edicaoAnual===edicaoAnual&&model.cenario.tipoBase===cenario.tipoBase&&model.cenario.modo===cenario.modo&&model.cenario.modoPop===cenario.modoPop&&camposCenario.every(c=>model.cenario[c.dataset.param]===cenario[c.dataset.param])){
  el('status').textContent='Cenário aplicado.';return true;
 }
 populacaoAnual=populacaoDoMunicipio(municipio,cenario.modoPop);
 const fecho=cenario.tipoBase==='fechado'?fechamento:null;
 const baseRevisada=referenciasCom2026(base,true,fecho);
 model=simulate(baseRevisada,cenario,{guardarFila:true});
 for(const campo of camposCenario)campo.setAttribute('aria-valuenow',cenario[campo.dataset.param]);
 el('totalAliquotas').textContent=(aliquotas.municipal+aliquotas.estadual).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:12})+'%';
 const primeira=model.years[0];
 el('aliquotas2029').textContent='Em 2029, o cenário aplica '+nf(primeira.aliquotaMunicipal,2)+'% municipal e '+nf(primeira.aliquotaEstadual,2)+'% estadual.';
 atualizarMemoria(cenario);
 atualizarBaseMunicipal(cenario);
 el('indiceSimulado').textContent=nf(indiceIpeaPercentual()*cenario.participacao/100,8)+'% (entre municípios)';
 const c=model.city;
 el('status').textContent='Cenário aplicado.';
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
 explorador2100.atualizar();
 el('nacRows').innerHTML=model.annual.filter(z=>z.y>=2027).map(z=>linhaAjustavel('seguro-nacional',[z.y,pct(z.h),pct(z.f),pct(z.fracaoDestino),nf(z.fund/1000),z.corteDezembro==null?'—':pct(z.corteDezembro,4),z.nm,z.n-z.nm,pct(z.share)])).join('');
 el('coeficienteFundoExibido').textContent=pct(model.histCoef,10);
 const labels=['ISS, incluindo o DF','Cota-parte do ICMS dos municípios','ICMS dos estados após as transferências, incluindo o DF'];
 el('ipca2027').textContent=model.baseRef.totais.map((v,i)=>labels[i]+': R$ '+nf(v)+' milhões').join(' · ')+'. Total de 2026: R$ '+nf(model.baseRef.nacional)+' milhões.';
 el('coberturaNacional').textContent='Cobertura com os dois cortes: ISS '+nacional2026.cobertura[0]+'/5.570, cota-parte '+nacional2026.cobertura[1]+'/5.569 e ICMS líquido '+nacional2026.cobertura[2]+'/27. Agosto acrescentou '+nacional2026.coberturaAgosto[0]+' séries de ISS, '+nacional2026.coberturaAgosto[1]+' de cota-parte e '+nacional2026.coberturaAgosto[2]+' de ICMS líquido. A cobertura dos acumulados precede a validação municipal. Consulte a validação das receitas para identificar as rubricas estimadas por crescimento nominal de 7% ou por anualização do acumulado de 2026.'+(nacional2026.ufsSemICMS.length?' UFs sem comparação válida de ICMS líquido: '+nacional2026.ufsSemICMS.join(', ')+'.':'');
 resumoExercicio();page=0;drawQueue();
 if(el('comparar').hidden===false)comparador.atualizar();
 if(el('diagnostico').hidden===false)diagnostico.atualizar();
 if(el('equilibrioFiscal').hidden===false)equilibrioFiscal.atualizar();
 return true}
function asci(s){return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
function drawQueue(cidadeNaFila=false){const y=model.years.find(z=>z.y===+el('ano').value),q=asci(el('busca').value.trim()),t=el('tipo').value;
 const encerrado=y.y>ultimoAnoSeguro;
 el('fimSeguro').hidden=!encerrado;
 el('criterioRazao').hidden=encerrado;
 el('csvFila').disabled=encerrado;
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
 el('entes').innerHTML=filtered.slice(page*50,page*50+50).map(z=>bodyRow([z.rank,z.uf,escapeHTML(z.name),z.t==='M'?'Município':z.t==='E'?'Estado':'DF',nf(z.r,3),nf(z.ra,3),pct(z.razaoDezembro,4),nf(z.seguroDezembro,3),nf(z.pay)],z===c?'hi':'')).join('');
 el('pagina').textContent=filtered.length?('Página '+(page+1)+' de '+max+' • '+nf(filtered.length,0)+' entes'):'Nenhum ente encontrado';el('prev').disabled=page===0;el('next').disabled=page+1>=max}
function csv(name,headers,rows){const enc=v=>'"'+String(typeof v==='number'?String(Math.round(v*1e9)/1e9).replace('.',','):v).replace(/"/g,'""')+'"';
 const content='\uFEFF'+[headers,...rows].map(row=>row.map(enc).join(';')).join('\r\n');const url=URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
el('csvPopulacao').onclick=()=>{
 const cabecalhos=['Ano','População de '+ufAtiva(),'Crescimento de '+ufAtiva()+' (%)','População de ' + municipio.nome,'Crescimento de ' + municipio.nome + ' (%)',municipio.nome + ' / '+ufAtiva()+' no ano (%)','Base da população de '+ufAtiva(),'Base da população de ' + municipio.nome];
 const linhas=Array.from(populacaoAnual,([ano,p])=>[
  ano,Math.round(p.popSC),p.taxaSC==null?'':100*p.taxaSC,Math.round(p.popItajai),
  p.taxaItajai==null?'':100*p.taxaItajai,100*p.popItajai/p.popSC,
  ano<anoInicialItajai?'Estimativa IBGE':ano<=ultimoAnoIBGE?'Projeção IBGE (Revisão 2024)':(ufAtiva()!=='SC'?'Taxa estadual de 2069 a 2070':'Extrapolação da tendência das taxas anuais entre 2063 e 2070'),
  fontePopItajai(ano)
 ]);
 csv(municipio.chave + '_'+ufAtiva()+'_populacao_2024_'+anoFinal,cabecalhos,linhas);
};
el('csvYears').onclick=()=>{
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
 csv(municipio.chave + '_revisado_receita_anual_'+model.cenario.modo+'_'+municipio.receitas[0][0]+'_'+anoFinal,['Ano','Situação','IPCA anual aplicado (%)','Multiplicador aplicado ao valor do exercício',...colunas,'IBS total bruto de ' + municipio.nome + ' (R$ mi '+unidadeDaSerie(model.cenario)+')','Percentual de custeio do CGIBS utilizado (%)','IBS de ' + municipio.nome + ' após custeio e antes do Fundeb (R$ mi '+unidadeDaSerie(model.cenario)+')','IBS Brasil às alíquotas de referência (R$ mi '+unidadeDaSerie(model.cenario)+')','Seguro Brasil (R$ mi '+unidadeDaSerie(model.cenario)+')','Corte normalizado em dezembro','Municípios beneficiários','Estados e DF beneficiários','Fração RMR nacional','Seguro anterior 2019–2025 (R$ mi '+unidadeDaSerie(model.cenario)+')','Diferença do seguro após incluir 2026 (R$ mi '+unidadeDaSerie(model.cenario)+')','População de ' + municipio.nome,'População de '+ufAtiva(),'População do Brasil','Peso populacional aplicado na cota estadual (%)','Parcela populacional incluída na cota-parte do IBS estadual (R$ mi '+unidadeDaSerie(model.cenario)+')','Variação do destino ante peso de 2026 (R$ mi '+unidadeDaSerie(model.cenario)+')','Variação do seguro ante peso de 2026 (R$ mi '+unidadeDaSerie(model.cenario)+')','Variação da soma das receitas ante peso de 2026 (R$ mi '+unidadeDaSerie(model.cenario)+')','Crescimento de '+ufAtiva()+' (%)','Crescimento de ' + municipio.nome + ' (%)','População ' + municipio.nome + ' / '+ufAtiva()+' (%)','Fonte da população de ' + municipio.nome,'ISS sem substituição pelo IBS (R$ mi '+unidadeDaSerie(model.cenario)+')','Cota ICMS sem substituição pelo IBS (R$ mi '+unidadeDaSerie(model.cenario)+')','Soma de ISS e cota ICMS sem substituição pelo IBS (R$ mi '+unidadeDaSerie(model.cenario)+')','Ano-base do rateio populacional','População de ' + municipio.nome + ' no ano-base do rateio','População de '+ufAtiva()+' no ano-base do rateio','Base distribuível estimada do IBS de '+ufAtiva()+' (R$ mi '+unidadeDaSerie(model.cenario)+')','25% destinados aos municípios de '+ufAtiva()+' (R$ mi '+unidadeDaSerie(model.cenario)+')','IPM-IBS projetado de ' + municipio.nome + ' (%)','Referência municipal aplicada no exercício (%)','Referência estadual aplicada no exercício (%)','Participação de ' + municipio.nome + ' na receita (% do índice recalibrado)','Participação de ' + municipio.nome + ' no IBS nacional de destino (%)','IBS estadual após retenções e diferença de alíquota, antes dos ajustes do art. 118 · '+ufAtiva()+' (R$ mi '+unidadeDaSerie(model.cenario)+')','Participação estadual bruta de '+ufAtiva()+' no IBS nacional de destino (%)','IBS nacional de destino antes do custeio (R$ mi '+unidadeDaSerie(model.cenario)+')','Premissa de IPCA de 2030 em diante (%)','Crescimento real do ISS entre 2027 e 2030 (%)','Crescimento real do ICMS entre 2027 e 2030 (%)','Crescimento real aplicado à base nacional do IBS (%)','Variação relativa da alíquota municipal (%)','Variação relativa da alíquota estadual (%)','Corte de dezembro · média mensal sobre a referência ajustada (%)','Repartição histórica (% do IBS nacional)','Seguro (% do IBS nacional)','Destino (% do IBS nacional)', 'Receita líquida após Fundeb e CGIBS (R$ mi)','Alíquota própria ' + municipio.nome + ' (%)','Alíquota própria '+ufAtiva()+' (%)','Piso da referência (%)','Maior diferença mensal da reserva (R$ mi)','Multas e juros '+ufAtiva()+' (R$ mi)','Compensações e devoluções '+ufAtiva()+' (R$ mi)','Insuficiência estadual do período (R$ mi)','Saldo estadual a compensar (R$ mi)','Hipótese 2026','Coeficiente do Fundo (%)','Parcela histórica vinculada ao ICMS (%)','Fonte do ajuste anual','IBS nacional municipal à referência (R$ mi '+unidadeDaSerie(model.cenario)+')','IBS nacional estadual à referência (R$ mi '+unidadeDaSerie(model.cenario)+')','ISS e ICMS remanescentes (% da alíquota anterior)'],linhas);
};
el('csvFila').onclick=()=>{const y=model.years.find(z=>z.y===+el('ano').value);csv('Fila_nacional_IBS_revisado_'+model.cenario.modo+'_'+y.y,['Posicao','UF','Esfera','Ente','RMR mi de referência','RMR ajustada mi de referência','Participação destino anual','Participação de destino na janela de dezembro','Razão normalizada em dezembro','Seguro anual (R$ mi '+unidadeDaSerie(model.cenario)+')','Razão de dezembro · média mensal sobre a referência ajustada (%)','Seguro em dezembro (R$ mi '+unidadeDaSerie(model.cenario)+')'],filtered.map(z=>[z.rank,z.uf,z.t,z.name,z.r,z.ra,z.d,z.dFila,z.q,z.pay,100*z.razaoDezembro,z.seguroDezembro]))};
const seletorMunicipio=el('municipioConsulta');
const textoMunicipal=[];
const textos=document.createTreeWalker(document.querySelector('main'),NodeFilter.SHOW_TEXT);
while(textos.nextNode()){
 const no=textos.currentNode;
 if(/Itajaí|Santa Catarina|\bSC\b/.test(no.nodeValue)&&!no.parentElement.closest('#municipioConsulta,#fonteContasMunicipais,#fonteParcialMunicipal,#metodoFp')){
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
 campo.closest('[role="search"]').onfocusout=e=>{
  if(!e.currentTarget.contains(e.relatedTarget))fechar();
 };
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
 el('statusBuscaMunicipio').textContent='Painel de '+item.rotulo+'.';
 if(el('projecao').hidden)document.querySelector('[data-pane="projecao"]').click();
});
const rubricasValidacao=['ISS','Cota-parte bruta do ICMS'];
const valorAuditado=v=>v==null?null:v/100;
function registrosValidacao(codigo){
 if(!auditoriaReceitas.registros[codigo]&&codigo){
  try{
   const xhr=new XMLHttpRequest();
   xhr.open('GET',(window.IBS_API_BASE||'')+'/api/v1/auditoria/'+encodeURIComponent(codigo),false);
   xhr.send(null);
   if(xhr.status===200){
    const d=JSON.parse(xhr.responseText);
    auditoriaReceitas.registros[codigo]=d.registros||[];
    if(d.estimativas!=null)auditoriaReceitas.estimativas[codigo]=d.estimativas;
    if(d.matrizes!=null)auditoriaReceitas.matrizes[codigo]=d.matrizes;
    if(d.repassesFecam!=null)auditoriaReceitas.repassesFecam[codigo]=d.repassesFecam;
    if(d.siope!=null)auditoriaReceitas.siope[codigo]=d.siope;
    if(d.fontesLocais!=null)auditoriaReceitas.fontesLocais[codigo]=d.fontesLocais;
   }
  }catch(_){}
 }
 return auditoriaReceitas.registros[codigo]||[];
}
function atualizarValidacaoReceitas(){
 const a=auditoriaReceitas.resumo;
 const total=[0,1,2,3,4,5,7].reduce((s,k)=>s+(a[k]||0),0);
 el('resumoValidacaoReceitas').textContent=nf(a.municipios,0)+' municípios e '+nf(total,0)+
  ' registros anuais de 2019 a 2025. '+nf(a.corrigidas||0,0)+' valores substituídos e '+nf(a[0]||0,0)+
  ' pendentes. A MSC conciliou '+nf(a.mscConciliados||0,0)+' de '+nf(a.mscConsultados||0,0)+
  ' valores consultados. As fontes complementares conciliaram '+nf((a.fecamConciliados||0)+(a.siopeConciliados||0)+(a.locaisConciliados||0),0)+' valores. Para 2026, '+nf(a.paresAceitos||0,0)+' pares parciais aceitos e '+nf(a.acumuladosCorrigidos||0,0)+
  ' bases parciais de 2025 corrigidas.';
 el('linhasValidacaoReceitas').innerHTML=registrosValidacao(municipio.codigo).map(([ano,i,,,,valor,status,motivo])=>
  bodyRow([ano,rubricasValidacao[i],nf(valorAuditado(valor)),(status===0?'Pendente. ':'')+escapeHTML(auditoriaReceitas.motivos[motivo])])
 ).join('');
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
 el('periodoBase').textContent='ISS e cota-parte bruta do ICMS de '+municipio.nome+', em R$ milhões nominais. Comparação entre o realizado de 2023 e '+(importado?'o fechamento importado de 2026. Fonte informada: '+fechamento.fonte:'a projeção de fechamento de 2026.');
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
  el('resumoBaseMunicipal').textContent='Fechamento importado de 2026 para '+municipio.nome+'. ISS de R$ '+nf(iss)+' milhões e cota-parte bruta do ICMS de R$ '+nf(icms)+' milhões. Fonte informada: '+fechamento.fonte+'.';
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
 el('creditoBrasaoItajai').hidden=municipio.codigo!==4208203;

 for(const node of document.querySelectorAll('[data-so-sc]'))node.hidden=ufAtiva()!=='SC';
 for(const node of document.querySelectorAll('[data-so-ce]'))node.hidden=!ehCeara();
 for(const node of document.querySelectorAll('[data-so-ba]'))node.hidden=!ehBahia();
 for(const [no,original] of textoMunicipal)no.nodeValue=original.replaceAll('Itajaí',nome).replaceAll('Santa Catarina',nomeUF()).replace(/\bSC\b/g,ufAtiva());
 for(const [no,original] of atributosMunicipais)no.setAttribute('aria-label',original.replaceAll('Itajaí',nome).replaceAll('Santa Catarina',nomeUF()).replace(/\bSC\b/g,ufAtiva()));
 document.title='Horizonte Fiscal · '+nome+' · '+ufAtiva();
 const brasao=document.querySelector('.capa .brasao');
 const codigoBrasao=municipio.codigo;
 const avisoBrasao=el('brasaoIndisponivel');
 const baseBrasao='https://strategicprojects.github.io/flags-brasil/brasoes/mun/'+codigoBrasao;
 const imagens=municipio.brasao?[municipio.brasao]:[];
 imagens.push(baseBrasao+'.svg',baseBrasao+'.png');
 brasao.alt='Brasão de '+nome;
 brasao.hidden=true;
 avisoBrasao.hidden=true;
 function carregarBrasao(){
  const url=imagens.shift();
  if(url){brasao.src=url;return;}
  if(municipio.codigo===codigoBrasao)avisoBrasao.hidden=false;
 }
 brasao.onload=()=>{if(municipio.codigo===codigoBrasao)brasao.hidden=false;};
 brasao.onerror=()=>{if(municipio.codigo===codigoBrasao)carregarBrasao();};
 carregarBrasao();
 for(const tabela of document.querySelectorAll('.ajuste-tabela table')){
  cabecalhosPorTabela.set(tabela.id,Array.from(tabela.tHead.rows[0].cells,th=>th.textContent.trim()));
 }
 const componentes=temIPMProprio()?rateioUF()[nome]:null;
 el('pesoSCIpea').textContent=pct(pesoEstadualPlanilha(),8);
 el('resumoRateioMunicipal').textContent=componentes?'Na prévia de 2027, '+nome+' tem '+nf(componentes[0],10)+'% no índice de educação e '+nf(componentes[1],8)+'% no ambiental.':'';
 el('resumoDestinoMunicipal').textContent=nome+' tem '+nf(indiceIpeaPercentual(),8)+'% do caixa municipal após a separação da parcela do DF, segundo a aba IBS total por ente.';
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
}
seletorMunicipio.onchange=()=>{
 buscaMunicipio.value='';el('statusBuscaMunicipio').textContent='';
 const anterior=ufAtiva();
 crescimentosEditados.set(municipio.codigo,{iss:model.cenario.iss,icms:model.cenario.icms});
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
document.querySelectorAll('[data-pane]').forEach(b=>b.onclick=()=>{
 for(const id of ['projecao','fila','comparar','diagnostico','equilibrioFiscal','metodo'])el(id).hidden=id!==b.dataset.pane;
 if(b.dataset.pane==='comparar')comparador.atualizar();
 if(b.dataset.pane==='diagnostico')diagnostico.atualizar();
 if(b.dataset.pane==='equilibrioFiscal')equilibrioFiscal.atualizar();else equilibrioFiscal.suspender();
 document.querySelectorAll('[data-pane]').forEach(x=>x.setAttribute('aria-selected',String(x===b)));
});

el('ano').innerHTML=Array.from({length:anoFinal-inicioReparticao+1},(_,i)=>'<option>'+String(inicioReparticao+i)+'</option>').join('');el('ano').value='2032';
el('anoIndicadores').innerHTML=el('ano').innerHTML;
el('anoIndicadores').onchange=()=>{el('ano').value=el('anoIndicadores').value;page=0;drawQueue()};
el('verPosicaoFila').onclick=()=>{
 el('busca').value='';
 el('tipo').value='';
 document.querySelector('[data-pane="fila"]').click();
 drawQueue(true);
 const alvo=el('entes').querySelector('.hi')??el('queueSummary');
 alvo.tabIndex=-1;
 alvo.focus();
 alvo.scrollIntoView({block:'center'});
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
['ano','busca','tipo'].forEach(k=>el(k).oninput=()=>{page=0;drawQueue()});el('prev').onclick=()=>{page--;drawQueue()};el('next').onclick=()=>{page++;drawQueue()};
el('modoValores').onchange=()=>{
 if(!redraw()&&model)el('modoValores').value=model.cenario.modo;
};
el('modoPopulacao').onchange=()=>{
 if(!redraw()&&model)el('modoPopulacao').value=model.cenario.modoPop;
};
el('reset').onclick=()=>{
 crescimentosEditados.delete(municipio.codigo);
 for(const campo of camposCenario)campo.value=campo.defaultValue;
 configurarCrescimentosMunicipais();
 fechamento=null;el('msgFecho').textContent='';dadosAnuais.clear();subindicesAnuais.clear();materialIndices.clear();edicaoAnual++;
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
el('csvMensal').onclick=()=>csv('Seguro_IBS_conferencia_mensal', ['Ano','Mês',...['Reserva nacional','Pago no Brasil','Pago a '+municipio.nome,'Diferença'].map(nome=>nome+' (R$ mi '+unidadeDaSerie(model.cenario)+')')],model.meses.map(v=>[...v,v[3]-v[2]]));

el('csvBaseNacional').onclick=()=>{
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
el('csvValidacaoReceitas').onclick=()=>{window.location.href=(window.IBS_API_BASE||'')+'/api/v1/exportar/auditoria-csv';return; /* original below */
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
el('csvReferencia').onclick=()=>csv('Referencias_IBS_'+model.cenario.tipoBase,['IBGE','UF','Esfera','Ente','RMR em R$ mi','RMR ajustada do seguro em R$ mi','Coeficiente histórico (%)','População média 2019–2026','Coeficiente CGIBS informado (%)','Diferença (p.p.)'],model.baseRef.entes.map(e=>[e.code,e.uf,e.t,e.name,e.r,e.ra,100*e.r/model.total,e.pop,e.oficial??'',e.oficial===null?'':100*e.r/model.total-e.oficial]));

function criarComparador(){
 const painel=el('comparar'),svg=el('graficoComparar'),busca=el('buscaComparar');
 const cores=['#17675e','#a84c1a','#355bad','#913f72','#796100'];
 const medidas=[
  {campo:'bruto',nome:'Receita total',controle:el('compararTotal')},
  {campo:'somaSimulada',nome:'Soma simulada de ISS e cota do ICMS',controle:el('compararSimulada')}
 ];
 const selecionados=new Map(),cache=new Map();
 const inicio=anoInicialExibicao;
 let iniciado=false,modeloEmCache,ano=2033,vista;
 function selecionar(cidade){
  const usadas=new Set(selecionados.values());
  selecionados.set(cidade.codigo,cores.find(c=>!usadas.has(c)));
 }
 function serieDoMunicipio(cidade){
  if(!cache.has(cidade.codigo))cache.set(cidade.codigo,serieComparavel(model,cidade));
  return cache.get(cidade.codigo);
 }
 function atualizarDetalhe(){
  const {series,campos,x}=vista;
  el('anoComparar').value=String(ano);
  el('cabComparar').innerHTML='<tr><th scope="col">Município</th>'+campos.map(c=>'<th scope="col">'+c.nome+'</th>').join('')+'</tr>';
  el('valoresComparar').innerHTML=campos.length?series.map(s=>{
   const r=s.anos.get(ano);
   return '<tr><td><span class="marca-municipio" aria-hidden="true" style="--cor:'+s.cor+'"></span>'+escapeHTML(s.nome)+'</td>'+
    campos.map(c=>'<td>'+(Number.isFinite(r?.[c.campo])?nf(r[c.campo]):'—')+'</td>').join('')+'</tr>';
  }).join(''):'';
  const cursor=el('cursorComparar');
  if(cursor)cursor.setAttribute('transform','translate('+x(ano)+' 0)');
 }
 function desenhar(){
  if(!iniciado||painel.hidden)return;
  const ultimo=Number(el('limiteComparar').value);
  const largura=Math.max(260,svg.clientWidth||760),esq=62,dir=largura-20,topo=18,fundo=264;
  const x=a=>esq+(a-inicio)*(dir-esq)/(ultimo-inicio);
  const campos=medidas.filter(c=>c.controle.checked);
  const series=Array.from(selecionados,([codigo,cor])=>{
   const cidade=perfilPorCodigo.get(codigo);
   const dados=serieDoMunicipio(cidade).filter(r=>r.y>=inicio&&r.y<=ultimo);
   return {codigo,cor,nome:cidade.nome+' · '+cidade.uf,dados,anos:new Map(dados.map(r=>[r.y,r]))};
  });
  vista={series,campos,x,esq,dir,largura,ultimo};
  const valores=series.flatMap(s=>s.dados.flatMap(r=>campos.map(c=>r[c.campo]))).filter(Number.isFinite);
  svg.setAttribute('viewBox','0 0 '+largura+' 300');
  svg.setAttribute('aria-label','Receitas de '+(series.map(s=>s.nome).join(', ')||'municípios')+' de '+inicio+' a '+ultimo+', em R$ milhões '+unidadeDaSerie(model.cenario)+'.');
  if(!valores.length){
   const msg=series.length?'Selecione uma série.':'Adicione um município para comparar.';
   svg.innerHTML='<text text-anchor="middle" x="50%" y="50%">'+msg+'</text>';
   atualizarDetalhe();return;
  }
  const minimo=Math.min(0,...valores),maximo=Math.max(0,...valores);
  const bruto=(maximo-minimo||1)/4,ordem=10**Math.floor(Math.log10(bruto));
  const passo=([1,2,2.5,5,10].find(v=>v*ordem>=bruto)??10)*ordem;
  const base=Math.floor(minimo/passo)*passo,teto=Math.max(base+passo,Math.ceil(maximo/passo)*passo);
  const y=v=>fundo-(v-base)*(fundo-topo)/(teto-base);
  const partes=[],rotulos=new Intl.NumberFormat('pt-BR',{notation:'compact',maximumFractionDigits:2});
  for(let i=Math.round(base/passo);i<=Math.round(teto/passo);i++){
   const v=i*passo,py=y(v);
   partes.push('<line x1="'+esq+'" x2="'+dir+'" y1="'+py+'" y2="'+py+'" stroke="#d4e0df"/>',
    '<text x="'+(esq-7)+'" y="'+(py+4)+'" text-anchor="end">'+rotulos.format(v)+'</text>');
  }
  const intervalo=[5,10,20,50].find(i=>x(inicio+i)-esq>=48)??50;
  const marcas=[inicio,ultimo];
  for(let a=Math.ceil(inicio/intervalo)*intervalo;a<ultimo;a+=intervalo)if(x(a)-esq>=45&&dir-x(a)>=45)marcas.push(a);
  for(const a of marcas)partes.push('<text x="'+x(a)+'" y="'+(fundo+22)+'" text-anchor="middle">'+a+'</text>');
  for(const s of series)for(const c of campos){
   const pontos=[];let ligar=false,anterior;
   for(const r of s.dados){
    const valor=r[c.campo];
    if(!Number.isFinite(valor)){ligar=false;continue;}
    pontos.push((ligar&&r.y===anterior+1?'L':'M')+x(r.y).toFixed(2)+' '+y(valor).toFixed(2));
    ligar=true;anterior=r.y;
   }
   partes.push('<path data-ibge="'+s.codigo+'" data-serie="'+c.campo+'" d="'+pontos.join(' ')+'" fill="none" stroke="'+s.cor+'" stroke-width="2.5" stroke-linejoin="round"'+(c.campo==='somaSimulada'?' stroke-dasharray="7 4"':'')+'/>');
  }
  partes.push('<line id="cursorComparar" x1="0" x2="0" y1="'+topo+'" y2="'+fundo+'" stroke="#637f80" stroke-dasharray="2 4"/>');
  svg.innerHTML=partes.join('');atualizarDetalhe();
 }
 function atualizar(){
  if(!iniciado){selecionar(municipio);iniciado=true;}
  if(modeloEmCache!==model){cache.clear();modeloEmCache=model;}
  el('cidadesComparar').innerHTML=Array.from(selecionados,([id,cor])=>{
   const p=perfilPorCodigo.get(id),nome=escapeHTML(p.nome+' · '+p.uf);
   return '<li><span class="marca-municipio" aria-hidden="true" style="--cor:'+cor+'"></span>'+nome+'<button type="button" data-remover="'+id+'" aria-label="Remover '+nome+'">×</button></li>';
  }).join('');
  el('quantidadeComparar').textContent=selecionados.size+' de 5 municípios';
  busca.disabled=el('adicionarComparar').disabled=selecionados.size>=5;
  const ultimo=Number(el('limiteComparar').value);
  ano=Math.min(ano,ultimo);
  el('anoComparar').innerHTML=Array.from({length:ultimo-inicio+1},(_,i)=>'<option>'+(inicio+i)+'</option>').join('');
  desenhar();
 }
 configurarBuscaNacional(busca,el('opcoesComparar'),el('avisoComparar'),item=>{
  const status=el('avisoComparar');
  if(selecionados.has(item.cidade.codigo)){status.textContent=item.rotulo+' já está na comparação.';return;}
  selecionar(item.cidade);busca.value='';atualizar();
  status.textContent=item.rotulo+' adicionado.';
 },{botao:el('adicionarComparar'),somenteAoDigitar:true});
 el('cidadesComparar').onclick=e=>{
  const botao=e.target.closest('button[data-remover]');if(!botao)return;
  const id=Number(botao.dataset.remover);
  selecionados.delete(id);cache.delete(id);atualizar();
  busca.focus();el('avisoComparar').textContent=perfilPorCodigo.get(id).nome+' removido.';
 };
 for(const c of medidas)c.controle.onchange=desenhar;
 el('limiteComparar').onchange=atualizar;
 el('anoComparar').onchange=()=>{ano=Number(el('anoComparar').value);atualizarDetalhe();};
 function consultarPonto(e){
  if(!vista?.series.length||!vista.campos.length)return;
  const rect=svg.getBoundingClientRect();if(!rect.width)return;
  const pos=(e.clientX-rect.left)*vista.largura/rect.width;
  const a=inicio+Math.round(Math.min(1,Math.max(0,(pos-vista.esq)/(vista.dir-vista.esq)))*(vista.ultimo-inicio));
  if(a!==ano){ano=a;atualizarDetalhe();}
 }
 svg.onpointermove=e=>{if(e.pointerType!=='touch')consultarPonto(e);};
 svg.onclick=consultarPonto;
 if(typeof ResizeObserver==='function')new ResizeObserver(()=>{if(!painel.hidden&&svg.clientWidth!==vista?.largura)desenhar();}).observe(svg);
 else window.addEventListener('resize',desenhar);
 return {atualizar};
}

// === V5: Explorador Interativo 2024–2100 (População, % Pop UF/BR, % Receita UF/BR) ===
const explorador2100=(()=>{
 let abaAtiva='pop',anoAtivo=2040,modeloCache=null,serieCache=null;
 const tabs=Array.from(document.querySelectorAll('#hfExplorador2100 [data-exp-tab]'));
 const range=el('hfExpAnoRange'),anoLabel=el('hfExpAnoLabel'),kpis=el('hfExpKpis');
 const svg=el('hfExpSvg'),legend=el('hfExpLegend'),marcosBody=el('hfExpMarcosBody');
 const jumps=Array.from(document.querySelectorAll('#hfExplorador2100 [data-exp-ano]'));
 const pillModo=el('hfPillModo'),pillPop=el('hfPillPop');

 el('hfBtnAbrirCenario')?.addEventListener('click',()=>{
  const d=el('ajustarCenario');if(d){d.open=true;d.scrollIntoView({behavior:'smooth',block:'start'});}
 });
 el('hfBtnAbrirSerie')?.addEventListener('click',()=>{
  const d=el('serieAnual');if(d){d.open=true;d.scrollIntoView({behavior:'smooth',block:'start'});}
 });

 function calcularSerie(){
  if(modeloCache===model&&serieCache)return serieCache;
  const c=model.cenario,uf=ufAtiva(),cod=municipio.codigo;
  const {entes}=model.baseRef;
  const idxMun=entes.findIndex(e=>e.code===cod);
  // Pre-index municipalities for fast summing (2024-2100)
  const muns=[];
  for(let i=0;i<entes.length;i++){
   if(entes[i].t!=='M')continue;
   const p=perfilPorCodigo.get(entes[i].code);
   muns.push({i,p,ehUF:entes[i].uf===uf,ehCid:entes[i].code===cod});
  }
  const anos=[];
  for(let y=2024;y<=anoFinal;y++){
   const pop=populacaoAnual.get(y);
   const popMun=pop.popItajai,popUF=pop.popSC,popBR=pop.popBrasil;
   const sharePopUF=popUF>0?100*popMun/popUF:0;
   const sharePopBR=popBR>0?100*popMun/popBR:0;
   let recMun=0,recUF=0,recBR=0;
   if(y<=2025){
    const fator=fatorMonetario(y,c);
    for(const m of muns){
     const row=m.p.receitas.find(r=>r[0]===y);
     const v=row&&row[1]!=null&&row[2]!=null?milhoes(row[1]+row[2])*fator:0;
     recBR+=v;if(m.ehUF)recUF+=v;if(m.ehCid)recMun=v;
    }
   }else if(y===2026){
    for(const m of muns){
     const b=projecaoDe2026(c.tipoBase,m.p);
     const v=(b.iss||0)+(b.icms||0);
     recBR+=v;if(m.ehUF)recUF+=v;if(m.ehCid)recMun=v;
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
     recBR+=v;if(m.ehUF)recUF+=v;if(m.ehCid)recMun=v;
    }
   }
   const shareRecUF=recUF>0?100*recMun/recUF:0;
   const shareRecBR=recBR>0?100*recMun/recBR:0;
   anos.push({y,popMun,popUF,popBR,taxaMun:pop.taxaItajai,sharePopUF,sharePopBR,recMun,recUF,recBR,shareRecUF,shareRecBR});
  }
  modeloCache=model;serieCache=anos;
  return anos;
 }

 function desenhar(){
  if(!model||!svg)return;
  const serie=calcularSerie();
  const base26=serie[2],atual=serie[anoAtivo-2024]??serie[0];
  if(pillModo){
   pillModo.textContent=model.cenario.modo==='real'?'Valor real · preços de dez/2026':'Valor nominal · preços correntes';
  }
  if(pillPop){
   const selPop=el('modoPopulacao');
   pillPop.textContent='População: '+(selPop?.options[selPop.selectedIndex]?.text||'Tendência ponderada');
  }
  anoLabel.textContent=String(anoAtivo);
  range.value=String(anoAtivo);
  jumps.forEach(b=>b.classList.toggle('is-active',Number(b.dataset.expAno)===anoAtivo));
  tabs.forEach(t=>t.setAttribute('aria-selected',String(t.dataset.expTab===abaAtiva)));

  const uf=ufAtiva(),nome=municipio.nome,unid=unidadePrecos(model.cenario);
  const deltaStr=(v,b,dec=2,suf=' p.p.')=>{
   const d=v-b,sinal=d>=0?'+':'';
   return {txt:sinal+nf(d,dec)+suf+' vs. 2026',cls:d>0.00005?'is-gain':d<-0.00005?'is-loss':''};
  };

  if(abaAtiva==='pop'){
   const var26=base26.popMun>0?100*(atual.popMun/base26.popMun-1):0;
   kpis.innerHTML=
    '<div class="hf-exp-kpi"><span>População de '+escapeHTML(nome)+' ('+anoAtivo+')</span><strong>'+nf(atual.popMun,0)+'</strong><small class="'+(var26>=0?'is-gain':'is-loss')+'">'+(var26>=0?'+':'')+nf(var26,1)+'% frente a 2026 ('+nf(base26.popMun,0)+')</small></div>'+
    '<div class="hf-exp-kpi"><span>População de '+uf+' ('+anoAtivo+')</span><strong>'+nf(atual.popUF,0)+'</strong><small>Taxa municipal no ano: '+(atual.taxaMun==null?'—':pct(atual.taxaMun,2))+'</small></div>'+
    '<div class="hf-exp-kpi"><span>População do Brasil ('+anoAtivo+')</span><strong>'+nf(atual.popBR,0)+'</strong><small>26 estados + Distrito Federal</small></div>';
   legend.innerHTML='<span><i style="--c:#007F73"></i>População de '+escapeHTML(nome)+' (habitantes)</span>';
   desenharSVG(serie,d=>d.popMun,null,'#007F73',null,v=>nf(v,0));
  }else if(abaAtiva==='popShare'){
   const dUF=deltaStr(atual.sharePopUF,base26.sharePopUF,3,' p.p.');
   const dBR=deltaStr(atual.sharePopBR,base26.sharePopBR,4,' p.p.');
   const relUF=base26.sharePopUF>0?100*(atual.sharePopUF/base26.sharePopUF-1):0;
   kpis.innerHTML=
    '<div class="hf-exp-kpi"><span>Participação na população de '+uf+'</span><strong>'+nf(atual.sharePopUF,3)+'%</strong><small class="'+dUF.cls+'">'+dUF.txt+'</small></div>'+
    '<div class="hf-exp-kpi"><span>Participação na população do Brasil</span><strong>'+nf(atual.sharePopBR,4)+'%</strong><small class="'+dBR.cls+'">'+dBR.txt+'</small></div>'+
    '<div class="hf-exp-kpi"><span>Ganho relativo de peso na UF</span><strong>'+(relUF>=0?'+':'')+nf(relUF,1)+'%</strong><small>De '+nf(base26.sharePopUF,3)+'% (2026) para '+nf(atual.sharePopUF,3)+'% ('+anoAtivo+')</small></div>';
   legend.innerHTML='<span><i style="--c:#007F73"></i>% da população de '+uf+' (eixo esq.)</span><span><i class="dashed" style="--c:#6948B8"></i>% da população do Brasil (eixo dir.)</span>';
   desenharSVG(serie,d=>d.sharePopUF,d=>d.sharePopBR,'#007F73','#6948B8',v=>nf(v,2)+'%',v=>nf(v,3)+'%');
  }else{
   const dUF=deltaStr(atual.shareRecUF,base26.shareRecUF,3,' p.p.');
   const dBR=deltaStr(atual.shareRecBR,base26.shareRecBR,4,' p.p.');
   kpis.innerHTML=
    '<div class="hf-exp-kpi"><span>Fatia da receita municipal de '+uf+'</span><strong>'+nf(atual.shareRecUF,3)+'%</strong><small class="'+dUF.cls+'">'+dUF.txt+' · UF: R$ '+nf(atual.recUF,0)+' mi</small></div>'+
    '<div class="hf-exp-kpi"><span>Fatia da receita municipal do Brasil</span><strong>'+nf(atual.shareRecBR,4)+'%</strong><small class="'+dBR.cls+'">'+dBR.txt+' · BR: R$ '+nf(atual.recBR/1e3,1)+' bi</small></div>'+
    '<div class="hf-exp-kpi"><span>Receita de '+escapeHTML(nome)+' ('+anoAtivo+')</span><strong>R$ '+nf(atual.recMun,1)+' mi</strong><small>Valores '+unid+' · com reforma</small></div>';
   legend.innerHTML='<span><i style="--c:#007F73"></i>% da receita municipal de '+uf+' (eixo esq.)</span><span><i class="dashed" style="--c:#D97706"></i>% da receita municipal do Brasil (eixo dir.)</span>';
   desenharSVG(serie,d=>d.shareRecUF,d=>d.shareRecBR,'#007F73','#D97706',v=>nf(v,2)+'%',v=>nf(v,3)+'%');
  }

  // Tabela resumida por marcos
  const marcos=[2024,2026,2029,2033,2040,2050,2063,2070,2080,2100];
  marcosBody.innerHTML=marcos.map(ano=>{
   const d=serie[ano-2024];
   return '<tr'+(ano===anoAtivo?' class="hi"':'')+'><td>'+ano+'</td><td>'+nf(d.popMun,0)+'</td><td>'+nf(d.sharePopUF,3)+'%</td><td>'+nf(d.sharePopBR,4)+'%</td><td>'+nf(d.shareRecUF,3)+'%</td><td>'+nf(d.shareRecBR,4)+'%</td></tr>';
  }).join('');
 }

 function desenharSVG(serie,fn1,fn2,cor1,cor2,fmt1,fmt2){
  const W=820,H=245,padL=66,padR=fn2?66:20,padT=18,padB=30;
  const plotW=W-padL-padR,plotH=H-padT-padB;
  const xPos=y=>padL+(y-2024)/(anoFinal-2024)*plotW;
  const v1=serie.map(fn1);
  let min1=Math.min(...v1),max1=Math.max(...v1);
  if(max1<=min1){min1*=0.9;max1=max1*1.1||1;}
  const margem1=(max1-min1)*0.12;min1=Math.max(0,min1-margem1);max1+=margem1;
  const y1=v=>padT+plotH-(v-min1)/(max1-min1)*plotH;

  let y2=null,min2=0,max2=1;
  if(fn2){
   const v2=serie.map(fn2);
   min2=Math.min(...v2);max2=Math.max(...v2);
   if(max2<=min2){min2*=0.9;max2=max2*1.1||1;}
   const margem2=(max2-min2)*0.12;min2=Math.max(0,min2-margem2);max2+=margem2;
   y2=v=>padT+plotH-(v-min2)/(max2-min2)*plotH;
  }

  let out='<rect x="0" y="0" width="'+W+'" height="'+H+'" fill="transparent"/>';
  // Gridlines
  for(let k=0;k<=4;k++){
   const frac=k/4,yy=padT+plotH*(1-frac);
   const val1=min1+frac*(max1-min1);
   out+='<line x1="'+padL+'" x2="'+(W-padR)+'" y1="'+yy.toFixed(1)+'" y2="'+yy.toFixed(1)+'" stroke="#E2EBEF" stroke-width="1"/>';
   out+='<text x="'+(padL-8)+'" y="'+(yy+4).toFixed(1)+'" text-anchor="end">'+fmt1(val1)+'</text>';
   if(fn2){
    const val2=min2+frac*(max2-min2);
    out+='<text x="'+(W-padR+8)+'" y="'+(yy+4).toFixed(1)+'" text-anchor="start" fill="'+cor2+'">'+fmt2(val2)+'</text>';
   }
  }
  // X labels & milestone lines (2026, 2033)
  [2024,2033,2050,2070,2085,2100].forEach(ano=>{
   const xx=xPos(ano);
   out+='<text x="'+xx.toFixed(1)+'" y="'+(H-8)+'" text-anchor="middle">'+ano+'</text>';
  });
  const x33=xPos(2033);
  out+='<line x1="'+x33.toFixed(1)+'" x2="'+x33.toFixed(1)+'" y1="'+padT+'" y2="'+(padT+plotH)+'" stroke="#C5D5D8" stroke-dasharray="3 3"/>';

  // Area + Line 1
  const pts1=serie.map(d=>xPos(d.y).toFixed(1)+','+y1(fn1(d)).toFixed(1));
  out+='<polygon points="'+padL+','+(padT+plotH)+' '+pts1.join(' ')+' '+(W-padR)+','+(padT+plotH)+'" fill="'+cor1+'" fill-opacity="0.09"/>';
  out+='<polyline fill="none" stroke="'+cor1+'" stroke-width="2.6" stroke-linejoin="round" points="'+pts1.join(' ')+'"/>';

  // Line 2
  if(fn2){
   const pts2=serie.map(d=>xPos(d.y).toFixed(1)+','+y2(fn2(d)).toFixed(1));
   out+='<polyline fill="none" stroke="'+cor2+'" stroke-width="2.2" stroke-dasharray="6 4" stroke-linejoin="round" points="'+pts2.join(' ')+'"/>';
  }

  // Active year crosshair + dots
  const dSel=serie[anoAtivo-2024]??serie[0],xSel=xPos(dSel.y);
  out+='<line x1="'+xSel.toFixed(1)+'" x2="'+xSel.toFixed(1)+'" y1="'+padT+'" y2="'+(padT+plotH)+'" stroke="#102C3A" stroke-width="1.4" stroke-dasharray="3 2"/>';
  out+='<circle cx="'+xSel.toFixed(1)+'" cy="'+y1(fn1(dSel)).toFixed(1)+'" r="5" fill="'+cor1+'" stroke="#fff" stroke-width="2"/>';
  if(fn2){
   out+='<circle cx="'+xSel.toFixed(1)+'" cy="'+y2(fn2(dSel)).toFixed(1)+'" r="4.5" fill="'+cor2+'" stroke="#fff" stroke-width="2"/>';
  }
  svg.setAttribute('viewBox','0 0 '+W+' '+H);
  svg.innerHTML=out;
 }

 function definirAnoPorEvento(ev){
  const rect=svg.getBoundingClientRect();
  if(!rect.width)return;
  const rel=(ev.clientX-rect.left)/rect.width;
  const padL=66/820,padR=(abaAtiva==='pop'?20:66)/820;
  const frac=Math.max(0,Math.min(1,(rel-padL)/(1-padL-padR)));
  const novoAno=Math.round(2024+frac*(anoFinal-2024));
  if(novoAno!==anoAtivo){anoAtivo=novoAno;desenhar();}
 }

 tabs.forEach(b=>b.addEventListener('click',()=>{abaAtiva=b.dataset.expTab;desenhar();}));
 range?.addEventListener('input',()=>{anoAtivo=Number(range.value);desenhar();});
 jumps.forEach(b=>b.addEventListener('click',()=>{anoAtivo=Number(b.dataset.expAno);desenhar();}));
 svg?.addEventListener('pointermove',ev=>{if(ev.buttons||ev.pointerType==='mouse')definirAnoPorEvento(ev);});
 svg?.addEventListener('click',definirAnoPorEvento);
 svg?.addEventListener('keydown',ev=>{
  if(ev.key==='ArrowLeft'){ev.preventDefault();anoAtivo=Math.max(2024,anoAtivo-1);desenhar();}
  if(ev.key==='ArrowRight'){ev.preventDefault();anoAtivo=Math.min(anoFinal,anoAtivo+1);desenhar();}
 });
 el('hfExpCsv')?.addEventListener('click',()=>{
  const serie=calcularSerie();
  const uf=ufAtiva(),unid=unidadePrecos(model.cenario);
  const cab=['Ano','População '+municipio.nome,'População '+uf,'População Brasil','Participação População '+uf+' (%)','Participação População Brasil (%)','Receita '+municipio.nome+' (R$ mi '+unid+')','Receita Municipal '+uf+' (R$ mi '+unid+')','Receita Municipal Brasil (R$ mi '+unid+')','Participação Receita '+uf+' (%)','Participação Receita Brasil (%)'];
  const linhas=serie.map(d=>[d.y,Math.round(d.popMun),Math.round(d.popUF),Math.round(d.popBR),d.sharePopUF,d.sharePopBR,d.recMun,d.recUF,d.recBR,d.shareRecUF,d.shareRecBR]);
  csv(municipio.chave+'_'+uf+'_indicadores_2024_2100',cab,linhas);
 });
 return {atualizar:desenhar};
})();

const comparador=criarComparador();
function criarDiagnostico(){
 const abrangencia=el('dgAbrangencia'),uf=el('dgUF'),mun=el('dgMun'),ass=el('dgAssoc'),saida=el('dgResultados');
 const seletorAno=el('dgAnoMapa');
 let grupoAno=el('dgAnoMapaGrupo');
 const {pib,associacoes}=JSON.parse(el('dadosDiagnostico').textContent);
 const regioes={"CO":{"nome":"Centro-Oeste","ufs":["DF","GO","MS","MT"]},"NE":{"nome":"Nordeste","ufs":["AL","BA","CE","MA","PB","PE","PI","RN","SE"]},"NO":{"nome":"Norte","ufs":["AC","AM","AP","PA","RO","RR","TO"]},"SE":{"nome":"Sudeste","ufs":["ES","MG","RJ","SP"]},"SU":{"nome":"Sul","ufs":["PR","RS","SC"]}};
 const estadosDisponiveis=Object.keys(nacional2026.ufs).filter(u=>perfisPorUF.get(u)?.length);
 const regiaoSelecionada=()=>regioes[abrangencia.value];
 const ufsDoRecorte=()=>uf.value?[uf.value]:regiaoSelecionada()?.ufs??Object.values(regioes).flatMap(r=>r.ufs);
 const cadastro=new Map(),rotulo=p=>p.nome+' · '+p.uf;
 let modeloAnterior,registros,brasil,estados,opcoes=[];
 const op=(valor,nome)=>'<option value="'+escapeHTML(valor)+'">'+escapeHTML(nome)+'</option>';
 abrangencia.innerHTML=op('','Brasil')+Object.entries(regioes).map(([k,r])=>op(k,r.nome)).join('');
 const nomesUF={...nacional2026.ufs,DF:'Distrito Federal'};
 uf.innerHTML=op('','Todas as UFs')+Object.entries(nomesUF)
  .sort((a,b)=>a[1].localeCompare(b[1],'pt-BR'))
  .map(([sigla,nome])=>op(sigla,nome+' · '+sigla)).join('');
 function normalizarEscopo(){
  const local=uf.value,estado=estadosDisponiveis.includes(local);
  mun.disabled=ass.disabled=!estado;
  const cidades=perfisPorUF.get(local)??[];
  mun.innerHTML=op('',estado?'Todos os municípios':'Selecione uma UF com municípios')+cidades.map(p=>op(String(p.codigo),p.nome)).join('');
  opcoes=(estado?[...(associacoes[local]??[]),...(cadastro.get(local)??[])]:[])
   .sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR')||a.uf.localeCompare(b.uf));
  opcoes=[...new Map(opcoes.map(g=>[g.nome+'|'+g.ids.join(','),g])).values()];
  ass.innerHTML=op('',estado?'Selecione uma associação':'Selecione uma UF com municípios')+opcoes.map((a,i)=>op(String(i),a.nome+(a.ufs?' · '+a.ufs.join('/'):''))).join('')+(estado?op('outra','Informar outra associação…'):'');
  mun.value=ass.value='';
 }
 const totais=()=>Array(anosDiagnostico.length+1).fill(0);
 function preparar(){
  if(modeloAnterior===model)return;
  const {entes}=model.baseRef,c=model.cenario;
  registros=[];brasil=totais();estados=new Map();
  for(const [i,e] of entes.entries()){
   if(e.t!=='M')continue;
   const p=perfilPorCodigo.get(e.code),base=projecaoDe2026(c.tipoBase,p);
   const parametros=parametrosDaCidade(p,c);
   const atual=anosDiagnostico.map(y=>receitaComReformaDoMunicipio(model,p,i,y,parametros));
   const base26=base.iss+base.icms;
   if(!estados.has(e.uf))estados.set(e.uf,totais());
   const estado=estados.get(e.uf);
   atual.forEach((v,j)=>{brasil[j]+=v;estado[j]+=v;});
   brasil[anosDiagnostico.length]+=base26;estado[anosDiagnostico.length]+=base26;
   registros.push({p,base26,atual,pib:pib[p.codigo]??null,pop:p.pop2026});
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
  if(!valores.length)return null;
  const a=[...valores].sort((x,y)=>x-y),m=Math.floor(a.length/2);
  return a.length%2?a[m]:(a[m-1]+a[m])/2;
 }
 const nivel=(a,b)=>b>0?(a-b)/b:null;
 const cabGanhos=['Ano','Ganham','Ganho até 10%','Ganho >10% a 20%','Ganho >20%','Perdem','Perda até 10%','Perda >10% a 20%','Perda >20%','Iguais','Sem base %'];
 const participacao=(receita,total)=>Number.isFinite(receita)&&total>0?receita/total:null;
 function classificar(r,j){
  const atual=participacao(r.atual[j],brasil[j]);
  const base=participacao(r.base26,brasil[anosDiagnostico.length]);
  if(atual==null||!(base>0))return {faixas:[9],variacao:null};
  const variacao=nivel(atual,base);
  if(Math.abs(variacao)<1e-10)return {faixas:[8],variacao:0};
  const geral=variacao>0?0:4;
  const magnitude=Math.abs(variacao);
  const faixa=magnitude<=.1+1e-12?1:magnitude<=.2+1e-12?2:3;
  return {faixas:[geral,geral+faixa],variacao};
 }

 const coresPerda=['#f5c1c7','#d7737e','#B8434F'];
 const coresGanho=['#a8dbc7','#52ae8d','#16835D'];
 const coresSemBase='#667b86';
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
   '<p class="dg-chart-hint">Dica: passe o mouse sobre cada faixa colorida para ver os detalhes ou clique em qualquer barra/número para abrir a lista de municípios.</p>'+
   '<div class="dg-chart-tooltip" aria-hidden="true" hidden></div></div>';
 }
 function mostrarDica(controle){
  if(!controle)return;
  const dica=saida.querySelector('.dg-chart-tooltip');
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
 let recorteConsultavel;
 saida.onclick=evento=>{
  const controle=evento.target.closest('button[data-dg-faixa]');
  if(!controle||!recorteConsultavel)return;
  ocultarDica();
  const {dgAno,dgFaixa}=controle.dataset,j=Number(dgAno),faixa=Number(dgFaixa);
  const ano=anosDiagnostico[j],rotuloFaixa=cabGanhos[faixa+1];
  const lista=recorteConsultavel.rows.flatMap(r=>{
   const {faixas,variacao}=classificar(r,j);
   return faixas.includes(faixa)?[{nome:recorteConsultavel.comUF?rotulo(r.p):r.p.nome,variacao}]:[];
  });
  lista.sort((a,b)=>(b.variacao??-Infinity)-(a.variacao??-Infinity)||a.nome.localeCompare(b.nome,'pt-BR'));
  el('dgListaTitulo').textContent=recorteConsultavel.nome+' · '+ano+' · '+rotuloFaixa;
  const conteudo=lista.length
   ?'<p>'+inteiro(lista.length)+(lista.length===1?' município':' municípios')+' · da maior para a menor variação.</p>'
   :'<p>Nenhum município nesta faixa para o ano selecionado.</p>';
  const linhas=lista.map(({nome,variacao},i)=>linha(i+1,[escapeHTML(nome),variacao==null?'—':pct(variacao)]));
  el('dgListaConteudo').innerHTML=conteudo+tabela('Municípios por variação',['Posição','Município','Variação'],linhas);
  el('dgLista').showModal();
 };
 function perfilEconomico(rows){
  const validos=rows.filter(r=>r.pib>0&&r.pop>0);
  if(!validos.length)return '<h3>PIB, população e resultado da reforma</h3><p>Não há observações com os dois indicadores neste recorte.</p>';
  const pm=mediana(validos.map(r=>r.pop)),gm=mediana(validos.map(r=>r.pib));
  const grupos=Array.from({length:4},()=>[]);
  for(const r of validos)grupos[2*Number(r.pop>=pm)+Number(r.pib>=gm)].push(r);
  const nomes=['Menor população · Menor PIB','Menor população · Maior PIB','Maior população · Menor PIB','Maior população · Maior PIB'];
  const descricoes=['Cidades menores e de menor porte econômico','Cidades menores, porém com PIB acima da mediana','Cidades mais populosas com PIB abaixo da mediana','Polos mais populosos e de maior PIB'];
  const ganho=(g,j)=>g.length?100*g.filter(r=>classificar(r,j).faixas.includes(0)).length/g.length:null;
  const idx33=anosDiagnostico.indexOf(2033),ultimo=anosDiagnostico.length-1;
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
    ?'Em 2100, todos os grupos apresentam a mesma proporção de municípios com ganho.'
    :'Em 2100, o grupo com maior proporção de ganhadores é <strong>'+nomes[maior.i]+'</strong> ('+nf(ganho(maior.g,ultimo),1)+'%), enquanto o menor é <strong>'+nomes[menor.i]+'</strong> ('+nf(ganho(menor.g,ultimo),1)+'%).';
  }
  const cartoes=grupos.map((g,i)=>{
   const v33=idx33>=0?ganho(g,idx33):null,vFim=ganho(g,ultimo);
   const barra=vFim==null?0:Math.max(0,Math.min(100,vFim));
   return '<div class="dg-quad-card"><div class="dg-quad-top"><strong>'+nomes[i]+'</strong><span>'+inteiro(g.length)+' mun.</span></div>'+
    '<small>'+descricoes[i]+'</small>'+
    '<div class="dg-quad-stats"><div><span>Ganham em 2033</span><b>'+(v33==null?'—':nf(v33,1)+'%')+'</b></div><div><span>Ganham em '+anosDiagnostico[ultimo]+'</span><b>'+(vFim==null?'—':nf(vFim,1)+'%')+'</b></div></div>'+
    '<div class="dg-quad-bar" aria-hidden="true"><i style="width:'+barra.toFixed(1)+'%"></i></div></div>';
  }).join('');
  return '<div class="dg-perfil-box"><h3>PIB, população e resultado da reforma</h3>'+
   '<p>Este cruzamento divide os municípios do recorte em <strong>4 perfis</strong> a partir das medianas locais (valores iguais à mediana entram no grupo maior) e mostra qual percentual de cidades de cada perfil ganha participação na arrecadação:</p>'+
   '<div class="dg-cut-pills">'+
    '<span><strong>Corte populacional (2026):</strong> '+nf(pm,pm%1?1:0)+' hab.</span>'+
    '<span><strong>Corte do PIB (2023):</strong> R$ '+nf(gm/1e6)+' mi</span>'+
    '<span><strong>Cobertura:</strong> '+inteiro(validos.length)+' de '+inteiro(rows.length)+' municípios</span>'+
   '</div>'+
   '<div class="dg-quad-grid">'+cartoes+'</div>'+
   tabela('Percentual de municípios com ganho por perfil de população e PIB',['Perfil (vs. mediana do recorte)','Municípios',...anosDiagnostico.map(String)],linhas)+
   '<div class="dg-interpretacao"><strong>Como ler este resultado</strong><ul>'+
    (destaque?'<li>'+destaque+'</li>':'')+
    '<li><strong>Por que população ajuda?</strong> 80% da cota estadual do IBS segue a população e cidades populosas tendem a concentrar consumo (cobrança no destino).</li>'+
    '<li><strong>Por que PIB alto nem sempre ganha?</strong> Um PIB elevado pode vir de indústria, portos ou commodities vendidos para fora do município — que pagavam ICMS na origem em 2026 e passam a tributar no destino.</li>'+
    '<li><strong>Efeito da transição:</strong> O Fundo de Transição e o Seguro-receita amortecem perdas nas primeiras décadas; o cruzamento retrata o cenário simulado e, isoladamente, não define causalidade.</li>'+
   '</ul></div></div>';
 }
 function coletivo(rows,nome){
  const faixas=anosDiagnostico.map((_,j)=>{
   const contagens=Array(10).fill(0);
   for(const r of rows)for(const faixa of classificar(r,j).faixas)contagens[faixa]++;
   return contagens;
  });
  const descricao=rows.length===1?'Abaixo, classificamos o '+inteiro(rows.length)+' município abrangido':'Abaixo, classificamos os '+inteiro(rows.length)+' municípios abrangidos';
  return '<h3>'+escapeHTML(nome)+' - Quantos Municípios ganham ou Perdem?</h3><p>'+descricao+' no território selecionado por cores conforme a variação da participação na arrecadação.</p>'+
   graficoGanhos(faixas,rows.length)+
   perfilEconomico(rows);
 }
 function individual(r){
  const p=r.p,e=estados.get(p.uf),n=anosDiagnostico.length;
  const div=(a,b)=>b>0?100*a/b:null;
  const f=v=>v==null?'—':nf(v,8)+'%';
  function variacaoAnte2026(participacao,base2026){
   const variacao=variacaoAnual(participacao,base2026);
   return variacao==null?'—':pct(variacao);
  }
  const baseBR=div(r.base26,brasil[n]),baseUF=div(r.base26,e[n]);
  const linhas=anosDiagnostico.map((ano,j)=>{
   const b=div(r.atual[j],brasil[j]),u=div(r.atual[j],e[j]);
   return linha(ano,[nf(r.atual[j]),f(b),variacaoAnte2026(b,baseBR),f(u),variacaoAnte2026(u,baseUF)]);
  });
  function direcao(inicio,fim,onde){
   if(inicio==null||fim==null)return 'A participação '+onde+' está sem base para a comparação.';
   const dif=fim-inicio,acao=Math.abs(dif)<.000000005?'mantém':dif>0?'ganha':'perde';
   return escapeHTML(p.nome)+' '+acao+' peso '+onde+' ('+f(inicio)+' em 2033 e '+f(fim)+' em 2100).';
  }
  return '<h3>Participação de '+escapeHTML(rotulo(p))+' na receita municipal</h3><p>O denominador é a soma da Receita total de todos os municípios do Brasil ou da UF no mesmo ano. Em 2026, o município representa '+f(baseBR)+' do total municipal brasileiro e '+f(baseUF)+' do total municipal de '+p.uf+'. Valores em R$ milhões '+escapeHTML(unidadeDaSerie(model.cenario))+'.</p>'+
   tabela('Evolução da participação municipal',['Ano','Receita total (R$ mi)','Participação no Brasil','Variação ante 2026','Participação na UF','Variação ante 2026'],linhas)+
   '<p>'+direcao(div(r.atual[0],brasil[0]),div(r.atual[n-1],brasil[n-1]),'no Brasil')+' '+direcao(div(r.atual[0],e[0]),div(r.atual[n-1],e[n-1]),'em '+p.uf)+'</p>';
 }

 const malhas=new Map(),codigosUF=Object.fromEntries(Object.entries(regioes).flatMap(([,r])=>r.ufs.map(u=>[u,u==='DF'?'53':String(perfisPorUF.get(u)?.[0]?.codigo??'').slice(0,2)])));
 seletorAno.innerHTML=anosDiagnostico.map(y=>op(y,y)).join('');
 seletorAno.value=String(anosDiagnostico[0]);
 const corIgual='#d5dcdb',corSemDados='#f2f4f3';
 let dadosMalha;
 function carregarMalha(u){
  if(malhas.has(u))return malhas.get(u);
  dadosMalha??={};
  const codUfMapa=codigosUF[u];
  if(!dadosMalha[codUfMapa]){
   const xhr=new XMLHttpRequest();
   xhr.open('GET',(window.IBS_API_BASE||'')+'/api/v1/mapa/malha?codigo_uf='+encodeURIComponent(codUfMapa),false);
   xhr.send(null);
   if(xhr.status===200){
    const resp=JSON.parse(xhr.responseText);
    dadosMalha[codUfMapa]=resp.poligonos||[];
   }else{
    dadosMalha[codUfMapa]=[];
   }
  }
  const formas=(dadosMalha[codUfMapa]??[]).map(([codigo,aneis,nome])=>({
   codigo:String(codigo),nome,polygons:[aneis.map(anel=>{
    const pontos=[];
    for(let i=0;i<anel.length;i+=2)pontos.push([anel[i]/1000,anel[i+1]/1000]);
    return pontos;
   })]
  }));
  malhas.set(u,formas);
  return formas;
 }
 function mapaMunicipal(rows,ufs,codigos){
  const area=el('dgMapa');
  if(!area)return;
  const svg=area.querySelector('svg'),status=area.querySelector('.dg-map-status'),info=area.querySelector('.dg-map-info');
  const dica=area.querySelector('.dg-map-tooltip');
  const porCodigo=new Map(rows.map(r=>[String(r.p.codigo),r]));
  let formas=[],vista,vistaInicial,zoom=1;
  let codigoNaDica;
  function dadosDaDica(codigo){
   const ano=Number(seletorAno.value),j=anosDiagnostico.indexOf(ano);
   const r=porCodigo.get(codigo);
   if(codigo==='5300108'){
    const base=baseParticipacaoDF(),atual=participacaoDF(ano);
    return {nome:'Distrito Federal',ano,base,atual,variacao:atual==null?null:nivel(atual,base)};
   }
   const nome=r?rotulo(r.p):(formas.find(f=>f.codigo===codigo)?.nome??codigo);
   return r?{
    nome,ano,base:participacao(r.base26,brasil[anosDiagnostico.length]),
    atual:participacao(r.atual[j],brasil[j]),variacao:classificar(r,j).variacao
   }:{nome,ano};
  }
  function fecharDica(){
   codigoNaDica=null;
   dica.hidden=true;
  }
  function mostrarDica(evento){
   const codigo=evento.target.dataset.codigo;
   if(!codigo){fecharDica();return;}
   if(codigo!==codigoNaDica){
    const {nome,ano,base,atual,variacao}=dadosDaDica(codigo);
    const valor=(v,casas)=>Number.isFinite(v)?pct(v,casas):'—';
    const delta=(variacao>0?'+':'')+valor(variacao,2);
    dica.innerHTML='<strong>'+escapeHTML(nome)+'</strong><dl><dt>2026:</dt><dd>'+valor(base,8)+
     '</dd><dt>'+ano+':</dt><dd>'+valor(atual,8)+'</dd><dt>Variação:</dt><dd>'+delta+'</dd></dl>';
    info.textContent=nome+' · 2026: '+valor(base,8)+' · '+ano+': '+valor(atual,8)+' · Variação: '+delta;
    codigoNaDica=codigo;
    dica.hidden=false;
   }
   const {clientX:x,clientY:y}=evento,{offsetWidth:w,offsetHeight:altura}=dica;
   const limite=document.documentElement;
   dica.style.left=Math.max(4,x+w+16<=limite.clientWidth?x+12:x-w-12)+'px';
   dica.style.top=Math.max(4,y+altura+16<=limite.clientHeight?y+12:y-altura-12)+'px';
  }
  function colorir(){
   fecharDica();
   const j=anosDiagnostico.indexOf(Number(seletorAno.value));
   for(const path of svg.querySelectorAll('path')){
    const r=porCodigo.get(path.dataset.codigo);
    const faixa=r?classificar(r,j).faixas.at(-1):-1;
    const cor=faixa<0?corSemDados:faixa===8?corIgual:faixa===9?coresSemBase:faixa<4?coresGanho[faixa-1]:coresPerda[faixa-5];
    path.setAttribute('fill',path.dataset.codigo==='5300108'?'#7462a8':cor);
   }
   info.textContent='Aponte ou toque em um município para consultar a variação.';
  }
  function ajustarVista(){
   if(!vista)return;
   const [l,t,w,h]=vista,nw=w/zoom,nh=h/zoom;
   svg.setAttribute('viewBox',[l+(w-nw)/2,t+(h-nh)/2,nw,nh].join(' '));
  }
  function desenhar(){
   formas=ufs.flatMap(carregarMalha).filter(f=>!codigos||codigos.has(Number(f.codigo)));
   if(!formas.length){status.textContent='Este recorte está sem geometrias no arquivo.';return;}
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
   status.textContent=faltam?'Cobertura cartográfica parcial'+(faltam?' · '+inteiro(faltam)+' municípios do recorte sem geometria':'')+'.':'';
  }
  seletorAno.onchange=()=>{sincronizarFiltros();colorir();};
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
  svg.onclick=evento=>{if(evento.target.dataset.codigo==='5300108')abrirDF();};
  svg.onpointerover=evento=>{if(!evento.buttons)mostrarDica(evento);};
  let arrasto;
  svg.onpointerdown=evento=>{
   if(evento.pointerType==='touch')mostrarDica(evento);
   if(zoom<=1||evento.button!==0||!vista)return;
   arrasto={x:evento.clientX,y:evento.clientY,l:vista[0],t:vista[1]};
  };
  svg.onpointermove=evento=>{
   if(!arrasto||!evento.buttons){arrasto=null;mostrarDica(evento);return;}
   fecharDica();
   const caixa=svg.getBoundingClientRect(),fator=Math.max(vista[2]/caixa.width,vista[3]/caixa.height)/zoom;
   vista[0]=arrasto.l-(evento.clientX-arrasto.x)*fator;
   vista[1]=arrasto.t-(evento.clientY-arrasto.y)*fator;
   ajustarVista();
  };
  svg.onpointerup=()=>{arrasto=null;};
  svg.onpointerleave=()=>{arrasto=null;fecharDica();};
  desenhar();
 }
 function quadroMapa(nome){
  const entradas=[...coresPerda.slice().reverse().map((cor,i)=>[cor,cabGanhos[8-i]]),[corIgual,'Iguais'],...coresGanho.map((cor,i)=>[cor,cabGanhos[2+i]]),[coresSemBase,'Sem base %'],[corSemDados,'Sem projeção'],...(ufsDoRecorte().includes('DF')?[['#7462a8','Distrito Federal']]:[])];
  const legenda=entradas.map(([cor,texto])=>'<span><i style="--fill:'+cor+'"></i>'+texto+'</span>').join('');
  return '<section id="dgMapa" class="dg-chart dg-map" aria-labelledby="dgMapaTitulo"><div class="dg-map-cabecalho"><h3 id="dgMapaTitulo">Mapa de ganhos e perdas · '+escapeHTML(nome)+'</h3>'+
   '<div class="dg-map-tools">'+
   '<button type="button" data-dg-zoom="1" aria-label="Ampliar mapa">+</button><button type="button" data-dg-zoom="-1" aria-label="Reduzir mapa">−</button>'+
   '<button type="button" data-dg-zoom="0">Enquadrar mapa</button></div></div>'+
   '<div class="dg-map-tooltip" role="tooltip" hidden></div>'+
   '<p class="dg-map-status" role="status"></p>'+
   '<svg role="img" aria-label="Mapa municipal de '+escapeHTML(nome)+'" hidden></svg>'+
   '<div class="dg-chart-legend">'+legenda+'</div>'+
   '<p class="dg-map-info" aria-live="polite">Aponte ou toque em um município para consultar a variação.</p>'+
   '<small>Limites municipais simplificados incorporados ao painel. Fonte: <a href="https://www.ibge.gov.br/geociencias/todos-os-produtos-geociencias/15774-malhas.html">IBGE · Malha Municipal 2025</a>.</small></section>';
 }
 function participacaoDF(ano){
  const v=model.dfPorAno.get(ano),j=anosDiagnostico.indexOf(ano);
  const total=v.bruto+v.estadosBruto+brasil[j];
  return total>0?v.bruto/total:null;
 }
 function baseParticipacaoDF(){
  const base=model.baseDF.iss+model.baseDF.icms;
  const total=base+model.legadoEstados+brasil[anosDiagnostico.length];
  return total>0?base/total:null;
 }
 function abrirDF(){uf.value='DF';uf.onchange();}
 function fichaDF(){
  const pesoBase=baseParticipacaoDF();
  const moeda=v=>v==null?'—':nf(v);
  const peso=v=>v==null?'—':pct(v,6);
  const p=model.baseDF;
  const linhas=[linha(2026,[p.iss,p.icms,null,null,null,null,null,null,null,null,p.iss+p.icms].map(moeda).concat(peso(pesoBase),'—'))];
  for(const ano of anosDiagnostico){
   const v=model.dfPorAno.get(ano),participacao=participacaoDF(ano);
   linhas.push(linha(ano,[v.iss,v.icms,v.destinoM,v.destinoE,v.historico,v.seguro,v.ibs,v.fundebIBS,v.custeio,v.ibsAposDeducoes,v.bruto].map(moeda).concat(peso(participacao),pesoBase>0&&participacao!=null?pct(nivel(participacao,pesoBase)):'—')));
  }
  return '<h3>Distrito Federal · projeção distrital</h3><p>Valores em R$ milhões '+escapeHTML(unidadeDaSerie(model.cenario))+'. A participação compara a receita bruta do DF com a soma das receitas de estados, DF e municípios, antes de Fundeb e custeio do CGIBS.</p>'+
   tabela('Receita do Distrito Federal',['Ano','ISS próprio','ICMS próprio','IBS destino municipal','IBS destino estadual','Repartição histórica','Seguro Receita','IBS bruto','Fundeb sobre IBS','Custeio CGIBS','IBS após Fundeb e CGIBS','Receita bruta','Participação nacional','Variação ante 2026'],linhas)+
   '<p>O modelo projeta o ICMS próprio dos estados e o ICMS e ISS próprios do DF pela taxa nacional de crescimento e pela redução dos tributos na transição. O IBS após Fundeb e CGIBS incorpora apenas essas duas deduções. Compensações de ICMS, devoluções distritais e o fundo distrital de combate à pobreza dependem de dados próprios.</p>';
 }
 function atualizar(){
  if(el('diagnostico').hidden)return;
  sincronizarFiltros();
  recorteConsultavel=null;
  preparar();
  el('dgCadastro').hidden=ass.disabled||ass.value!=='outra';
  grupoAno.hidden=true;
  seletorAno.onchange=null;
  const titulo=el('dgTitulo');
  if(!el('dgCadastro').hidden){titulo.textContent='Diagnóstico · '+nacional2026.ufs[uf.value];saida.innerHTML='';return;}
  if(uf.value==='DF'){titulo.textContent='Diagnóstico · Distrito Federal';saida.innerHTML=fichaDF();return;}
  if(mun.value){
   const registro=registros.find(r=>r.p.codigo===Number(mun.value));
   titulo.textContent='Diagnóstico · '+registro.p.nome+' · '+registro.p.uf;
   saida.innerHTML=individual(registro);
   return;
  }
  const associacao=ass.disabled||ass.value===''?null:opcoes[Number(ass.value)];
  const codigos=associacao?new Set(associacao.ids):null;
  const ufs=ufsDoRecorte(),territorio=new Set(ufs);
  const regiao=uf.value?null:regiaoSelecionada();
  const rows=registros.filter(r=>codigos?codigos.has(r.p.codigo):territorio.has(r.p.uf));
  const nome=associacao?.nome??(regiao?.nome??(uf.value?nacional2026.ufs[uf.value]:'Brasil'));
  const fonte=associacao?(associacao.url?' <a target="_blank" rel="noopener noreferrer" href="'+escapeHTML(associacao.url)+'">Fonte da composição</a>':''):'';
  const membros=associacao?'<details><summary>Composição e fonte · '+rows.length+' municípios</summary><p>'+escapeHTML(associacao.fonte)+'.'+fonte+'</p><p>'+rows.map(r=>r.p.nome).sort((a,b)=>a.localeCompare(b,'pt-BR')).map(escapeHTML).join(', ')+'.</p></details>':'';
  recorteConsultavel={rows,nome,comUF:associacao?Boolean(associacao.ufs):ufs.length>1};
  const ufsMapa=associacao?[...new Set(rows.map(r=>r.p.uf))]:ufs;
  const composicao=regiao&&!associacao?'<p>Unidades da Federação: '+escapeHTML(ufs.map(u=>nacional2026.ufs[u]??'Distrito Federal').join(', '))+'.</p>':'';
  const linkDF=ufsMapa.includes('DF')?'<p><button type="button" id="dgAbrirDF">Consultar a projeção do Distrito Federal</button></p>':'';
  titulo.textContent='Diagnóstico · '+nome;
  saida.innerHTML=quadroMapa(nome)+'<p class="diagnostico-resumo">'+inteiro(rows.length)+' municípios no recorte. As faixas comparam a participação de cada município na arrecadação nacional com a de 2026.</p>'+
   composicao+membros+linkDF+coletivo(rows,nome);
  if(linkDF)el('dgAbrirDF').onclick=abrirDF;
  grupoAno.hidden=false;
  mapaMunicipal(rows,ufsMapa,codigos);
 }
 abrangencia.onchange=()=>{
  uf.value='';
  normalizarEscopo();
  atualizar();
 };
 uf.onchange=()=>{
  if(uf.value&&regiaoSelecionada()&&!regiaoSelecionada().ufs.includes(uf.value))abrangencia.value='';
  normalizarEscopo();
  atualizar();
 };

 mun.onchange=()=>{ass.value='';atualizar();};
 ass.onchange=()=>{mun.value='';el('dgCadAviso').textContent='';atualizar();};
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
  ass.value=String(opcoes.findIndex(opcao=>opcao.ids===a.ids));el('dgCadNome').value=el('dgCadFonte').value=el('dgCadCidades').value='';atualizar();
 };
 normalizarEscopo();
 const filtros=[abrangencia,uf,mun,ass,seletorAno].map(campo=>{
  const rotulo=campo.parentElement;
  const grupo=document.createElement('div');
  grupo.className='dg-uf-campo';
  grupo.id=rotulo.id;
  grupo.hidden=rotulo.hidden;
  const nome=document.createElement('span');
  nome.id=campo.id+'Label';
  nome.textContent=rotulo.firstChild.textContent;
  const botao=document.createElement('button');
  botao.type='button';
  botao.className='dg-filtro-botao';
  botao.id=campo.id+'Botao';
  botao.setAttribute('aria-labelledby',nome.id+' '+botao.id);
  botao.setAttribute('aria-expanded','false');
  const lista=document.createElement('div');
  lista.id=campo.id+'Lista';
  lista.className='dg-uf-lista';
  lista.hidden=true;
  lista.setAttribute('role','group');
  lista.setAttribute('aria-labelledby',nome.id);
  botao.setAttribute('aria-controls',lista.id);
  const abrir=ativo=>{
   lista.hidden=!ativo;
   botao.setAttribute('aria-expanded',String(ativo));
  };
  botao.onclick=()=>abrir(lista.hidden);
  lista.onclick=e=>{
   const opcao=e.target.closest('button[data-valor]');
   if(!opcao)return;
   campo.value=opcao.dataset.valor;
   abrir(false);
   botao.focus();
   campo.dispatchEvent(new Event('change'));
  };
  grupo.onkeydown=e=>{
   if(e.key!=='Escape'||lista.hidden)return;
   e.preventDefault();
   abrir(false);
   botao.focus();
  };
  grupo.onfocusout=e=>{if(e.relatedTarget&&!grupo.contains(e.relatedTarget))abrir(false);};
  document.addEventListener('click',e=>{if(!lista.hidden&&!grupo.contains(e.target))abrir(false);});
  rotulo.replaceWith(grupo);
  if(campo===seletorAno)grupoAno=grupo;
  campo.hidden=true;
  grupo.append(nome,botao,lista,campo);
  return ()=>{
   botao.textContent=campo.selectedOptions[0]?.textContent??'Selecione';
   botao.disabled=campo.disabled;
   if(campo.disabled)abrir(false);
   lista.innerHTML=[...campo.options].map(item=>
    '<button type="button" data-valor="'+escapeHTML(item.value)+'" aria-pressed="'+String(item.selected)+'">'+escapeHTML(item.textContent)+'</button>'
   ).join('');
  };
 });
 function sincronizarFiltros(){for(const atualizarFiltro of filtros)atualizarFiltro();}
 sincronizarFiltros();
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
 function garantirFpNacional(){
  if(fpNacionalCarregado)return;
  try{
   const xhr=new XMLHttpRequest();
   xhr.open('GET',(window.IBS_API_BASE||'')+'/api/v1/equilibrio-fiscal/serie-nacional',false);
   xhr.send(null);
   if(xhr.status===200){
    Object.assign(historicoBase,JSON.parse(xhr.responseText));
    fpNacionalCarregado=true;
   }
  }catch(_){}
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
  garantirFpNacional();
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
 el('fpSalvarDados').hidden=!conectado;
 el('fpImportarLabel').hidden=conectado;
 el('fpSalvarDados').onclick=()=>{
  const codigo=municipio.codigo,dados=restaurar(codigo);
  const url=URL.createObjectURL(new Blob([JSON.stringify({tipo:'equilibrio-fiscal-executivo-agosto-v3',codigo,dados})],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='Equilibrio-fiscal-'+codigo+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 el('fpImportar').onchange=async e=>{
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
 el('fpConectar').onclick=e=>{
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
   ['dtp','Despesa Total com Pessoal do Executivo','#a94a20'],
   ['rclSemReforma','RCL sem reforma','#6948B8'],
   ['rclComReforma','RCL com reforma','#007F73']
  ],
  eixo:v=>nf(v,0),valor:v=>'R$ '+nf(v)+' mi',escalaMinima:1
 };
 const graficoLRF={
  legenda:'fpLegendaLRF',titulo:'Evolução do índice da LRF com e sem reforma',
  series:[
   ['lrfSemReforma','Sem reforma','#6948B8'],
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
  series:[['sem','Sem reforma · ICMS integral','#6948B8'],['com','Com reforma · ICMS e IBS','#007F73']]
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
  let svg='<svg viewBox="0 0 920 380" role="group" aria-label="'+config.titulo+' de '+primeiro+' a '+ultimo+'"><g font-family="system-ui,sans-serif" fill="'+(lrf?'#48606E':'#36525c')+'" font-size="12">';
  const divisao=x(2025.5);
  if(lrf){
   const bordas=[min,...limites.map(([valor])=>valor).reverse(),max];
   for(const [i,[,cor]] of faixasLrf.entries()){
    const inicio=bordas[i],fim=bordas[i+1];
    svg+='<rect x="'+left+'" y="'+y(fim)+'" width="'+(right-left)+'" height="'+(y(inicio)-y(fim))+'" fill="'+cor+'"/>';
   }
  }
  if(!lrf)svg+='<rect x="'+divisao+'" y="32" width="'+(right-divisao)+'" height="'+(bottom-32)+'" fill="#edf5f6"/>';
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
  el('fpDtpNacionalCobertura').textContent='Cobertura de '+n(total)+' de '+n(linhasNacionaisDtp.length)+' municípios no painel. '+
   Object.entries(fontesNacionaisDtp).map(([k,rotulo])=>rotulo+': '+n(origens[k])).join(' · ')+'.';
 }
 el('fpDtpNacionalBaixar').onclick=()=>{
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
  el('fiscalStatus').hidden=precisa&&!ocupado;
  el('fiscalStatus').textContent=texto;
  el('fiscalRecarregar').hidden=precisa;
  el('fpConectar').textContent=precisa?'Completar gráfico e tabela de '+municipio.nome+' no Siconfi':'Abrir consulta conectada ao Siconfi';
  for(const id of ['rgfConferir','fpConferirEmpenhos','fiscalRecarregar'])el(id).disabled=ocupado;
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
  const codigo=municipio.codigo,b=restaurar(codigo);
  el('fiscalMunicipio').textContent=municipio.nome+' - '+municipio.uf;
  const link=el('fpConectar');
  link.href=origemConsulta+'/?municipio='+codigo+'#equilibrio-fiscal';
  link.hidden=conectado;
  if(ultimoCodigo!==codigo){
   suspender();ultimoCodigo=codigo;
   estado('');el('fpStatusEmpenhos').textContent='';el('rgfStatus').textContent='';
  }
  exibirProjecao();
  if(tentadas.has(codigo)&&!tarefa&&!el('fiscalStatus').textContent){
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
 const botoesFiscais=[...el('fpMenu').querySelectorAll('button')];
 for(const botao of botoesFiscais){
  botao.onclick=()=>{
   for(const item of botoesFiscais){
    const ativo=item===botao;
    item.setAttribute('aria-pressed',String(ativo));
    el(item.getAttribute('aria-controls')).hidden=!ativo;
   }
   const folhaOuFundeb=['fpVistaFolha','fpFundeb'].includes(botao.getAttribute('aria-controls'));
   if(!folhaOuFundeb){
    const grafico=el(botao.getAttribute('aria-controls')).querySelector('.fp-plot');
    grafico.before(el('fpCenarioCompartilhado'));
   }
   el('fpDetalhes').hidden=folhaOuFundeb;
   el('fpResumo').hidden=botao.getAttribute('aria-controls')!=='fpVistaRcl';
  };
 }
 opcaoHospital.onchange=()=>{
  const codigo=municipio.codigo;
  if(codigo!==4202008&&codigo!==4208203)return;
  if(opcaoHospital.checked)escolhasHospital.add(codigo);else escolhasHospital.delete(codigo);
  exibirProjecao();
 };
 el('fiscalRecarregar').onclick=()=>{tarefa=carregar(municipio.codigo,'todos');};
 el('rgfConferir').onclick=()=>{tarefa=carregar(municipio.codigo,'rgf',true);};
 el('fpConferirEmpenhos').onclick=()=>{tarefa=carregar(municipio.codigo,'msc',true);};
 return {atualizar:preparar,suspender};
}
const equilibrioFiscal=criarEquilibrioFiscal();



atualizarRotulosMunicipais();
configurarCrescimentosMunicipais();
redraw();lerExercicio();
if(location.hash==='#equilibrio-fiscal'||(!location.hash&&location.origin==='https://consulta-fiscal-siconfi-municipal.sweetowlet41.chatgpt.site')){
 const solicitado=Number(new URLSearchParams(location.search).get('municipio'));
 const escolhido=perfilPorCodigo.get(solicitado);
 if(escolhido&&municipio.codigo!==escolhido.codigo){
  seletorUF.value=escolhido.uf;listarMunicipios(escolhido.uf,escolhido.codigo);seletorMunicipio.onchange();
 }
 document.querySelector('[data-pane="equilibrioFiscal"]').click();
}
