// Empenhos por município. A MSC e os extratos locais têm competências e unidades distintas.
(function (window) {
 'use strict';

 const campos = 'cod_ibge,ano,mes_referencia,tipo_matriz,emp_500_total,emp_educacao_livre,emp_saude_livre,emp_previdencia_livre,emp_outras_atividades_livre,emp_g31,emp_g33,emp_g44,emp_outros,qtd_sem_nd,saldo_sem_nd';
 const meses = ['','jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
 const cache = new Map();
 const anos = (ini, fim) => Array.from({length:fim-ini+1}, (_, i) => ini+i);
 const numero = v => (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '')) && Number.isFinite(Number(v)) ? Number(v) : null;
 const soma = valores => valores.every(Number.isFinite) ? valores.reduce((s, v) => s + v, 0) : null;
 const escapar = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
 const fmt = (v, d = 2) => Number.isFinite(v) ? v.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d}) : '—';
 let sequencia = 0, codigoAtual, inicio = 2023;

 function gruposAntigos(linha) {
  let grupos = linha.detalhe_gnd_json;
  if (typeof grupos === 'string') {
   try { grupos = JSON.parse(grupos); } catch { return null; }
  }
  if (!grupos || typeof grupos !== 'object' || !Object.keys(grupos).length) return null;
  const valores = [0,0,0,0];
  for (const [chave, grupo] of Object.entries(grupos)) {
   const i = ['3.1','3.3','4.4'].indexOf(chave);
   const v = numero(grupo?.emp_livre_tot ?? grupo?.emp_livre_ord);
   if (v === null) return null;
   valores[i < 0 ? 3 : i] += v;
  }
  return valores;
 }

 // Totais das fontes vinculadas do RPPS. Na tabela estadual a combinação
 // fonte + CO é única. Se o agrupamento não for inequívoco, preservar
 // a lacuna daquela fonte. Não deduzir pagamentos da despesa liquidada.
 function pagamentosRpps(detalhe) {
  if (typeof detalhe==='string') {
   try { detalhe=JSON.parse(detalhe); } catch { return null; }
  }
  if (!Array.isArray(detalhe) || !detalhe.length) return null;
  const saida={};
  for (const fr of ['800','801','802']) {
   const itens=detalhe.filter(d=>String(d?.fonte_stn??'').trim()===fr);
   if (!itens.length) continue;
   const vistos=new Set();
   let total=0, valido=true;
   for (const d of itens) {
    const co=String(d.co??'').trim().padStart(4,'0');
    const paga=numero(d.paga);
    const c=Math.round(paga*100);
    if (vistos.has(co) || String(d.categoria).toUpperCase()!=='VINCULADO' ||
        paga===null || !Number.isSafeInteger(c) || Math.abs(c-paga*100)>.001) {
     valido=false; break;
    }
    vistos.add(co);
    total+=c;
   }
   if (valido && Number.isSafeInteger(total) && total>=0) saida[fr]=total;
  }
  return saida;
 }

 // O histórico de recursos livres usa reais nominais. Os empenhos do Fundeb
 // são uma série separada, com quatro grupos em milhões de reais nominais.
 function normalizar(linha, antiga, somente540=false) {
  const ano = numero(linha.ano);
  const mes = numero(linha.mes_referencia ?? (antiga ? 12 : null));
  if (!Number.isInteger(mes) || mes < 1 || mes > 12 || (ano !== 2026 && mes !== 12)) return null;
  const area = [linha.emp_educacao_livre ?? linha.emp_livre_mde,
                linha.emp_saude_livre ?? linha.emp_livre_asps, linha.emp_previdencia_livre,
                linha.emp_outras_atividades_livre ?? linha.emp_livre_ordinario].map(numero);
  const gnd = antiga ? gruposAntigos(linha) : [linha.emp_g31,linha.emp_g33,linha.emp_g44,linha.emp_outros].map(numero);
  const total = numero(linha.emp_500_total);
  if (total === null || total < 0) return null;
  function conferir(v) {
   const valor = v && soma(v);
   return Number.isFinite(valor) && Math.abs(valor - total) < .010001 ? v : null;
  }
  const item={ano, mes, total, pagamentos:pagamentosRpps(linha.detalhe_fontes_json), revisar:antiga && total===0 && numero(linha.rec_liq_500)===0,
   semND:numero(linha.qtd_sem_nd), saldoND:numero(linha.saldo_sem_nd), area:conferir(area), gnd:conferir(gnd), matriz:linha.tipo_matriz};
  // Só complementar um resumo que ainda não inclui o gasto, com a mesma
  // competência e o mesmo saldo de controle. As duas classificações fecham juntas.
  const cod=numero(linha.cod_ibge);
  const candidatos=(window.HFPrevidenciaControles || []).filter(d=>d.cod_ibge===cod && d.ano===ano && d.mes===mes);
  if (!candidatos.length || item.revisar || !item.area || !item.gnd) return item;
  const comp=candidatos[0];
  // Nos controles da MSC a fonte vem após a natureza, separada do CO.
  // Um CO 1001 ou 1002 com 1.500 é válido. A fonte local 1001 ou 1002
  // sozinha não confirma que a despesa foi custeada por recursos 500 a 504.
  if (somente540 && comp.valor>0) {
   const fontes=String(comp.fontes??'').split(/\s*[/,]\s*/);
   if (!fontes.every(f=>/^(?:\d\.\d\.\d{2}\.\d{2} · )?[12]\.?50[0-4](?: CO \d{4})?$/.test(f)))
    return {...item,ajusteSemFonte:true};
  }
  // Um complemento pode coexistir com despesas já atribuídas à Previdência.
  // O valor anterior também precisa coincidir exatamente com a matriz auditada.
  if (comp.previdencia!==Math.round(area[2]*100)) return item;
  const divergente=()=>({...item,controleDivergente:true});
  const valido=v=>Number.isSafeInteger(v) && v>=0;
  if (candidatos.length!==1 || comp.matriz!==item.matriz || comp.total!==Math.round(total*100) ||
      !valido(comp.previdencia) || !valido(comp.valor) || !valido(comp.total+comp.valor) ||
      (comp.previdencia>0 && (comp.tipo!=='msc' || comp.base33!==comp.previdencia ||
       comp.base33>Math.round(gnd[1]*100) || !valido(comp.basePaga) || comp.basePaga>comp.base33))) return divergente();
  const classificacao=comp.tipo==='msc';
  const benef=comp.tipo==='beneficios';
  if (!classificacao && !benef && comp.tipo!=='aporte97') return divergente();
  // Aporte 91.97 omitido no resumo: acrescentar só em 3.3 e no total.
  // Despesa direta 90.01/03/97: transferir de Outras áreas, sem novo gasto.
  const mover31=classificacao ? comp.reclass31 : 0;
  const mover33=classificacao ? comp.reclass33 : 0;
  const somar31=benef ? comp.valor : 0;
  const somar33=classificacao ? comp.novo : benef ? 0 : comp.valor;
  const mover=mover31+mover33;
  if (![mover31,mover33,somar31,somar33].every(valido) || somar31+somar33+mover!==comp.valor ||
      mover>Math.round(area[3]*100) || mover31>Math.round(gnd[0]*100) || mover33>Math.round(gnd[1]*100) ||
      (classificacao && (![comp.pagoAporte,comp.pagoBeneficio,comp.aporteMarcado].every(valido) ||
       comp.pagoAporte>somar33+mover33 || comp.pagoBeneficio>mover31 || comp.aporteMarcado>somar33))) return divergente();
  if (comp.valor===0) return classificacao ? {...item,examePrev:comp} : divergente();
  const areaCorrigida=area.slice(), gndCorrigido=gnd.slice();
  areaCorrigida[2]=(comp.previdencia+comp.valor)/100;
  if (mover) areaCorrigida[3]=(Math.round(area[3]*100)-mover)/100;
  if (somar31) gndCorrigido[0]=(Math.round(gnd[0]*100)+somar31)/100;
  if (somar33) gndCorrigido[1]=(Math.round(gnd[1]*100)+somar33)/100;
  return {...item,area:areaCorrigida,gnd:gndCorrigido,total:(comp.total+somar31+somar33)/100,
   original:total,ajustePrev:comp,examePrev:classificacao ? comp : null,
   comparavel:classificacao && comp.base33==null ? item : null};
 }

 // Percentuais acumulados exclusivamente do GND 3.1 em pontos-base.
 // A quantidade de folhas no calendário é apenas informativa.
 const curvaFolha = Object.freeze({8:6270,9:7075,10:7850,11:8675,12:10000});
 const percentualFolha = peso => fmt(peso/100,peso%10?2:peso%100?1:0)+'%';

 // Produtos de dois montantes em centavos excedem a precisão inteira de Number.
 const escalar = (valor,multiplicador,divisor) => {
  const d = BigInt(divisor);
  return Number((BigInt(valor)*BigInt(multiplicador)+d/2n)/d);
 };
 function distribuirCentavos(pesos,total) {
  if (!pesos) return null;
  const somaPesos = soma(pesos);
  if (!somaPesos) return total===0 ? pesos.map(()=>0) : null;
  // Método dos maiores restos. O total de cada visão coincide com o fechamento.
  const divisor = BigInt(somaPesos);
  const produtos = pesos.map(p=>BigInt(p)*BigInt(total));
  const partes = produtos.map(p=>Number(p/divisor));
  const ordem = produtos.map((p,i)=>({i,resto:Number(p%divisor)})).sort((a,b)=>b.resto-a.resto);
  const diferenca = total-soma(partes);
  for (let n=0;n<diferenca;n++) partes[ordem[n].i]++;
  return partes;
 }

 // A previsão de receita limita apenas o custeio pelo fundo. Ratear em
 // centavos entre os GND de 2026 até o limite da despesa de cada grupo.
 function aplicarFundo(pesos,receita,despesas) {
  const aplicado=pesos.map(()=>0);
  let ativos=pesos.slice(), disponivel=receita;
  while (disponivel>0 && ativos.some(p=>p>0)) {
   const cotas=distribuirCentavos(ativos,disponivel);
   const excedem=cotas.map((v,i)=>v>despesas[i]);
   if (!excedem.some(Boolean)) return aplicado.map((v,i)=>v+cotas[i]);
   excedem.forEach((excede,i)=>{
    if (!excede) return;
    aplicado[i]=despesas[i];
    disponivel-=despesas[i];
    ativos[i]=0;
   });
  }
  return aplicado;
 }

 // A MSC informa acumulados em R$ nominais. Em 2026 não há deflator.
 // Cada rubrica usa seu próprio acumulado no corte e sua própria curva de 2025.
 function projetarFechamento2026(atual,comparativos,rateio) {
  const centavos = valor => {
   const v = numero(valor);
   if (v===null || v<0) return null;
   const c = Math.round(v*100);
   return Number.isSafeInteger(c) ? c : null;
  };
  const reais = c => c===null ? null : c/100;
  const mesCorte = numero(atual?.mes), empenhado = centavos(atual?.total);
  if (!Number.isInteger(mesCorte) || mesCorte<1 || mesCorte>12 || empenhado===null ||
      (atual.ano!=null && numero(atual.ano)!==2026)) return null;
  const recebido = numero(comparativos?.mes)===mesCorte ? centavos(comparativos.receita) : null;
  const base = new Map();
  for (const r of Array.isArray(comparativos?.base) ? comparativos.base : []) {
   const m = numero(r?.mes);
   if (!Number.isInteger(m) || m<mesCorte || m>12 || (r.ano!=null && numero(r.ano)!==2025)) continue;
   // Dois acumulados para a mesma competência não formam uma base inequívoca.
   base.set(m,base.has(m) ? null : r);
  }
  const faltam = anos(mesCorte+1,12);
  const validarGrupos = grupos => {
   if (!Array.isArray(grupos) || grupos.length!==4) return null;
   const pesos = grupos.map(centavos);
   const total = soma(pesos);
   return total!==null && Math.abs(total-empenhado)<=1 ? pesos : null;
  };
  const area = validarGrupos(atual.area), gnd = validarGrupos(atual.gnd);
  const comFolha = mesCorte>=8 && gnd!==null && gnd[0]<=empenhado;
  const meiasFolhas = m => 2*m+(m===12 ? 2 : 1);
  const pesoAte = m => curvaFolha[m];
  const percAcumulado = mesCorte>=8 ? pesoAte(mesCorte)/pesoAte(12) : null;
  const criterioFolha = percAcumulado===null ? null :
   percentualFolha(pesoAte(mesCorte))+' até '+meses[mesCorte]+'/26 e '+
   percentualFolha(pesoAte(12)-pesoAte(mesCorte))+' a projetar';
  const folhasRealizadas = comFolha ? meiasFolhas(mesCorte)/2 : null;
  const folhaMedia = comFolha ? reais(escalar(gnd[0],2,meiasFolhas(mesCorte))) : null;
  const anualizarAte = (valor,mes) => escalar(valor,pesoAte(mes),pesoAte(mesCorte));
  function acumuladoBase(mes,campo) {
   const linha = base.get(mes);
   if (campo!=='demais') return centavos(linha?.[campo]);
   const total = centavos(linha?.despesa), pessoal = centavos(linha?.pessoal);
   return total!==null && pessoal!==null && pessoal<=total ? total-pessoal : null;
  }
  function projetar(campo,acumulado) {
   if (acumulado===null) return {metodo:null,final:null,parcelas:faltam.map(()=>null)};
   if (!faltam.length) return {metodo:'realizado',final:acumulado,parcelas:[]};
   const curva = [mesCorte,...faltam].map(m=>acumuladoBase(m,campo));
   const sazonal = curva[0]>0 && curva.every(v=>v!==null);
   let anterior = acumulado;
   const parcelas = faltam.map((mes,i)=>{
    // Δ acumulado × razão. Arredondar os acumulados antes de subtrair
    // concilia os centavos até dezembro e preserva as anulações líquidas.
    const alvo = sazonal ? escalar(acumulado,curva[i+1],curva[0]) : escalar(acumulado,mes,mesCorte);
    const incremento = alvo-anterior;
    anterior = alvo;
    return incremento;
   });
   return {metodo:sazonal?'sazonal':'linear',final:anterior,parcelas};
  }
  const rec = projetar('receita',recebido);
  // Só o GND 3.1 segue a curva da folha. Os aportes em 3.3 já
  // fazem parte das demais despesas e seguem o ritmo desse conjunto.
  const desp = comFolha ? projetar('demais',empenhado-gnd[0]) : projetar('despesa',empenhado);
  const pessoalAte = mes => comFolha ? (rateio?.livresAte?.[mes] ?? anualizarAte(gnd[0],mes)) : 0;
  const pessoalFinal = pessoalAte(12), totalFinal = desp.final+pessoalFinal;
  if (![totalFinal,rec.final??0,...desp.parcelas,...rec.parcelas.map(v=>v??0)].every(Number.isSafeInteger)) return null;
  // Previdência é uma área dos mesmos empenhos. Fixá-la dentro do total
  // por GND e repartir somente o restante, sem criar uma despesa adicional.
  const previdenciaAte=mes=>escalar(area[2],mes,mesCorte);
  const previdenciaFinal = area && mesCorte>=8 ? previdenciaAte(12) : null;
  let motivoArea = area ? null : 'ausente';
  let areaFinal = null;
  if (previdenciaFinal===null) areaFinal = distribuir(area,totalFinal);
  else if (previdenciaFinal>totalFinal) motivoArea = 'excede_total';
  else {
   const outras = distribuir([area[0],area[1],area[3]],totalFinal-previdenciaFinal);
   if (outras) areaFinal = [outras[0],outras[1],reais(previdenciaFinal),outras[2]];
   else motivoArea = 'sem_base';
  }
  const saldo = (r,d) => r===null ? null : reais(r-d);
  const parcelasMensais = faltam.map((mes,i)=>{
   const pessoal = pessoalAte(mes)-pessoalAte(mes-1);
   const despesa = desp.parcelas[i]+pessoal;
   const previdencia = areaFinal && percAcumulado!==null
    ? reais(previdenciaAte(mes)-previdenciaAte(mes-1)) : null;
   return {mes,despesa:reais(despesa),receita:reais(rec.parcelas[i]),saldo:saldo(rec.parcelas[i],despesa),
    pessoal:comFolha ? reais(pessoal) : null,demais:comFolha ? reais(desp.parcelas[i]) : null,previdencia,
    folhas:comFolha ? (meiasFolhas(mes)-meiasFolhas(mes-1))/2 : null};
  });
  function distribuir(pesos,total) { return distribuirCentavos(pesos,total)?.map(reais) ?? null; }
  const demais = comFolha ? distribuir(gnd.slice(1),desp.final) : null;
  return {ano:2026,mes:12,mesCorte,percAcumulado,criterioFolha,total:reais(totalFinal),receita:reais(rec.final),
   saldo:saldo(rec.final,totalFinal),area:areaFinal,previdencia:areaFinal?.[2]??null,motivoArea,
   gnd:comFolha ? (demais && [reais(pessoalFinal),...demais]) : distribuir(gnd,totalFinal),
   metodoDespesa:desp.metodo,metodoReceita:rec.metodo,meses:parcelasMensais,folhaMedia,folhasRealizadas,
   mesesNegativos:parcelasMensais.filter(r=>r.despesa<0 || r.receita<0 || r.demais<0)};
 }

 // Os comparativos vêm do mesmo município e competência. Uma referência
 // arquivada só é usada se o serviço ainda não forneceu aquela competência.
 function lerComparativos(dados,atual) {
  const municipio = r => Number(r?.cod_ibge)===Number(dados.codigo);
  const rows = (Array.isArray(dados.ritmo)?dados.ritmo:[]).filter(municipio);
  const presentes = new Set(rows.map(r=>Number(r.ano)*100+Number(r.mes_referencia)));
  for (const r of window.HFReferenciasMSC?.ritmo || []) {
   if (municipio(r) && !presentes.has(Number(r.ano)*100+Number(r.mes_referencia))) rows.push(r);
  }
  const linha = r=>({ano:numero(r.ano),mes:numero(r.mes_referencia),receita:numero(r.receita),
   despesa:numero(r.despesa),pessoal:numero(r.pessoal)});
  const atuais = rows.filter(r=>Number(r.ano)===2026 && Number(r.mes_referencia)===atual.mes).map(linha);
  const ref = atuais.length===1 ? atuais[0] : null;
  const confere = ref && ref.despesa!==null && Math.abs(ref.despesa-(atual.original??atual.total))<.005 &&
   (!atual.gnd || (ref.pessoal!==null && Math.abs(ref.pessoal-atual.gnd[0])<.005));
  const divergente = atuais.length>0 && !confere;
  const mesmoCorte=numero(dados.mesCorte540)===atual.mes;
  const noCorte=valor=>{
   const n=numero(valor);
   return mesmoCorte && n!==null && n>=0 ? n : null;
  };
  const receita=dados.somente540===true ? noCorte(dados.receitaLivreCorte) : confere ? ref.receita : null;
  return {mes:atual.mes,receita:receita!=null && receita>=0 ? receita : null,
   receitaFundeb:dados.somente540===true ? noCorte(dados.receitaFundebCorte) : null,
   base:divergente ? [] : rows.filter(r=>Number(r.ano)===2025).map(linha),divergente};
 }

 // A chave de cada movimento é mês, fonte STN e natureza. O extrato municipal
 // é cumulativo em cobertura, com valores mensais líquidos em centavos.
 // Nunca somar duas versões do extrato nem sobrepor os meses já lidos na MSC.
 function conciliarFundeb(dados,mes,corte) {
  const fotos = (dados.extratosFundeb ?? window.HFReferenciasMSC?.fundeb ?? [])
   .filter(r=>Number(r?.cod_ibge)===Number(dados.codigo) && r.ano===2026 &&
    /^2026-(0[1-9]|1[0-2])-([0-2][0-9]|3[01])$/.test(r.ate) && Number(r.ate.slice(5,7))>=mes)
   .sort((a,b)=>b.ate.localeCompare(a.ate));
  const foto = fotos[0];
  if (!foto) return null;
  const divergente = {divergente:true};
  const fim = Number(foto.ate.slice(5,7));
  if (fotos[1]?.ate===foto.ate || !Array.isArray(foto.movimentos) ||
      new Date(foto.ate+'T00:00:00Z').getUTCMonth()+1!==fim) return divergente;
  const chaves = new Set(), antes=[0,0,0,0], acumulado=[0,0,0,0];
  const movimento31=Array(13).fill(0);
  for (const mov of foto.movimentos) {
   if (!Array.isArray(mov) || mov.length!==4) return divergente;
   const [m,fr,nd,centavos] = mov;
   if (!Number.isInteger(m) || m<1 || m>fim || !Number.isSafeInteger(centavos) ||
       !/^[12]\.54[01236](?:\.[0-9]{4})?$/.test(fr) || !/^[0-9]{4,8}$/.test(nd)) return divergente;
   // O arquivo municipal reúne o fundo inteiro. Conferir os quatro GND
   // apenas da 540, inclusive no corte já carregado da MSC do Supabase.
   if (dados.somente540===true && !/^[12]\.540(?:\.|$)/.test(fr)) continue;
   const chave = [m,fr,nd].join('|');
   if (chaves.has(chave)) return divergente;
   chaves.add(chave);
   if (String(nd).slice(2,4)==='91') continue;
   const grupo = ['31','33','44'].indexOf(String(nd).slice(0,2));
   const i = grupo<0 ? 3 : grupo;
   if (m<=mes) antes[i]+=centavos;
   acumulado[i]+=centavos;
   if (i===0) movimento31[m]+=centavos;
  }
  if (antes.some((n,i)=>n!==Math.round(corte[i]*100)) ||
      acumulado.some(n=>!Number.isSafeInteger(n) || n<0)) return divergente;
  const completo=Number(foto.ate.slice(-2))===new Date(Date.UTC(2026,fim,0)).getUTCDate();
  return {ate:foto.ate,mes:fim,origem:foto.origem,gnd:acumulado.map(v=>v/100),
   movimento31,ultimoFechado:completo ? fim : fim-1};
 }

 // Repartir entre 3.1, 3.3 e 4.4 pelo perfil da MSC no corte. Se algum
 // grupo já ultrapassou sua cota, fixar o realizado e ratear apenas o saldo.
 // Em Outras Naturezas, manter apenas o valor identificado, sem extrapolação.
 function repartir540(receita,pesos,realizados) {
  const partes=realizados.slice();
  if (receita<=soma(partes)) return partes;
  let indices=[0,1,2].filter(i=>pesos[i]>0);
  while (indices.length) {
   const verba=receita-soma(partes.map((v,i)=>indices.includes(i)?0:v));
   const cotas=distribuirCentavos(indices.map(i=>pesos[i]),verba);
   const ajustar=indices.filter((i,k)=>cotas[k]<partes[i]);
   if (!ajustar.length) {
    indices.forEach((i,k)=>{partes[i]=cotas[k];});
    break;
   }
   indices=indices.filter(i=>!ajustar.includes(i));
  }
  return partes;
 }

 function projetarPessoal540(mes,corte,foto,receitaAnual,livres) {
  const teto=Math.round(receitaAnual*1e8);
  if (!Number.isFinite(receitaAnual) || !Number.isSafeInteger(teto) || teto<0 ||
      !Number.isFinite(livres) || livres<0 || !curvaFolha[mes]) return null;
  const livreInicial=Math.round(livres*100);
  const base=corte.map(v=>Math.round(v*100));
  const conciliado=foto && !foto.divergente ? foto : null;
  const realizado=conciliado ? conciliado.gnd.map(v=>Math.round(v*100)) : base;
  const inicio=livreInicial+base[0];
  // Anualizar uma só vez, em centavos, sobre as seis fontes juntas.
  const metaAte=m=>escalar(inicio,curvaFolha[m],curvaFolha[mes]);
  const meta=metaAte(12);
  const previsto=conciliado?.ultimoFechado===12 ? realizado.slice() : repartir540(teto,base,realizado);
  // A receita que exceder a necessidade de 3.1 fica como saldo da 540.
  previsto[0]=Math.max(realizado[0],Math.min(previsto[0],meta-livreInicial));
  const livreFinal=Math.max(livreInicial,meta-previsto[0]);
  const fimObservado=Math.max(mes,conciliado?.ultimoFechado??mes);
  const livresAte={[mes]:livreInicial};
  let acumulado540=base[0];
  const meses=anos(mes+1,12).map(m=>{
   const observado=m<=fimObservado;
   // O extrato posterior fixa o que já foi empenhado. Para meses em aberto
   // a parcela projetada é apenas o complemento até a cota anual da 540.
   const novo=observado ? 0 : escalar(previsto[0]-realizado[0],
    curvaFolha[m]-curvaFolha[fimObservado],10000-curvaFolha[fimObservado]);
   const alvo=observado ? acumulado540+conciliado.movimento31[m] : realizado[0]+novo;
   const pessoal=(alvo-acumulado540)/100;
   acumulado540=alvo;
   livresAte[m]=m===12 ? livreFinal :
    Math.min(livreFinal,Math.max(livresAte[m-1],metaAte(m)-alvo));
   return {mes:m,pessoal,observado};
  });
  const perfil=soma(base.slice(0,3));
  return {gnd:previsto.map(v=>v/100),realizado,foto,meses,livresAte,meta31:meta/100,
   acumulado31:inicio/100,realizado31:realizado[0]/100,limiteReceita:teto/100,
   proporcoes:perfil ? base.slice(0,3).map(v=>v/perfil) : null,
   excessoRealizado:Math.max(0,realizado[0]+livreInicial-meta)/100};
 }

 function projetarFundeb(dados,mes,fb,receitaAnual,livres) {
  // Os quatro GND são os empenhos do fundo, não os repasses de receita.
  // O fechamento usa o mesmo calendário de pessoal da despesa livre.
  const corte=fb.gnd.map(v=>Math.round(v*1e8)/100);
  const foto=conciliarFundeb(dados,mes,corte);
  if (dados.somente540===true) return projetarPessoal540(mes,corte,foto,receitaAnual,livres);
  const referencia = foto && !foto.divergente ? foto : {mes,gnd:corte};
  const folha = projetarFechamento2026({ano:2026,mes,gnd:corte,total:soma(corte)});
  if (!folha?.gnd) return null;
  // Investimentos são pontuais. Mantém-se somente o já empenhado.
  // Para 3.3 e Outras Naturezas, anualizar pelo ritmo de cada grupo no corte da MSC
  // apenas nos meses ainda sem execução municipal. A folha já inclui o bimestre.
  const gnd=referencia.gnd.map((valor,i)=>{
   if (i===0) return folha.gnd[0];
   const futuro=i===2 ? 0 : Math.round(Math.round(corte[i]*100)*(12-referencia.mes)/mes);
   return (Math.round(valor*100)+futuro)/100;
  });
  return {gnd,meses:folha.meses,foto};
 }

 // Sempre em preços de dezembro de 2026, mesmo na exibição nominal.
 function taxaReal2023a2026(inicial,final,fator) {
  if (!(inicial>0) || !Number.isFinite(final) || final<0 || !(fator>0)) return null;
  const taxa = (final/(inicial*fator))**(1/3)-1;
  return Number.isFinite(taxa) ? taxa : null;
 }

 // Fixa a rubrica em sua própria trajetória e conserva as proporções entre
 // as demais. Todas as parcelas e o total estão em milhões da mesma moeda.
 function fixarRubrica(grupos,indice,alvo,total) {
  if (!grupos || !Number.isFinite(alvo) || !Number.isFinite(total) ||
      grupos.some(v=>!Number.isFinite(v) || v<0) || alvo<0 || total<0) return null;
  // Tolerar somente a imprecisão binária da subtração entre fontes.
  if (Math.abs(alvo-total)<=Number.EPSILON*Math.max(1,total)*8) alvo=total;
  if (alvo>total) return null;
  const pesos = grupos.map((v,i)=>i===indice ? 0 : v);
  const outros = soma(pesos);
  const resto = total-alvo;
  if (!outros && resto>0) return null;
  const partes = pesos.map((v,i)=>i===indice ? alvo : outros ? resto*(v/outros) : 0);
  if (outros) partes[pesos.indexOf(Math.max(...pesos))] += total-soma(partes);
  return partes;
 }

 // As fontes 001, 090, 111 e 211 já estão somadas no novo resumo da MSC.
 // O resumo anterior não cobria a 090. Ele só permite recuperar a área
 // quando os quatro grupos e o corte coincidem, sem nenhum rateio.
 function livresHistoricos(registro,codigo,ano,anterior) {
  if (!registro || numero(registro.codigo)!==codigo || numero(registro.ano)!==ano ||
      numero(registro.mes)!==12 || !['MSCC','MSCE'].includes(registro.matriz) ||
      !Array.isArray(registro.gnd) || registro.gnd.length!==4) return null;
  const gnd=Array.from(registro.gnd,numero), saldoND=numero(registro.saldoND);
  const cent=v=>Math.round(v*100);
  const dinheiro=v=>v!==null && Number.isSafeInteger(cent(v)) && Math.abs(v*100-cent(v))<.001;
  if (!dinheiro(saldoND) || !gnd.every(v=>dinheiro(v) && v>=0)) return null;
  const total=soma(gnd.map(cent));
  if (!Number.isSafeInteger(total) || total<=0) return null;
  const coincide=anterior?.mes===12 && anterior.matriz===registro.matriz &&
   cent(anterior.total)===total && anterior.gnd?.every((v,i)=>cent(v)===cent(gnd[i]));
  return {ano,mes:12,matriz:registro.matriz,historicoLivre:true,gnd,total:total/100,saldoND,
   area:coincide ? anterior.area : null,examePrev:coincide ? anterior.examePrev : null};
 }

 function montar(dados, novas, de) {
  const somente540=dados.somente540===true;
  // Todas as entradas do quadro anual já estão em milhões na moeda da tela.
  // Testes isolados e carregamentos parciais podem não ter o módulo da 540.
  const diferenca540=window.HFRecursos540?.saldo ?? ((receita,empenhos)=>{
   if (!Number.isFinite(receita) || !Number.isFinite(empenhos)) return null;
   const r=Math.round(receita*1e8),e=Math.round(empenhos*1e8);
   return Number.isSafeInteger(r) && Number.isSafeInteger(e) ? (r-e)/1e8 : null;
  });
  const pendenciaND=r=>somente540 && Number.isFinite(r?.saldoND) && r.saldoND!==0;
  const anosLivres=new Set(Array.isArray(dados.anosLivres) ? dados.anosLivres.map(Number) : []);
  const codigo=Number(dados.codigo);
  const anosAntigos=somente540 ? anos(2019,[4203154,4212601].includes(codigo) ? 2022 : 2021) : [];
  const comparativosAntigos=new Map();
  const base = new Map(), conflitos = new Set();
  const retencoes = new Map();
  const originais = new Set();
  for (const [antiga, lista] of [[true,dados.historico], [false,novas]]) {
   for (const linha of lista || []) {
    if (Number(linha?.cod_ibge) !== Number(dados.codigo)) continue;
    const ano = numero(linha.ano);
    if (!Number.isInteger(ano) || ano<2019 || ano>2026) continue;
    if (somente540 && !anosLivres.has(ano) && !anosAntigos.includes(ano)) continue;
    if (antiga ? (ano<2023 || ano>2025) : originais.has(ano)) continue;
    const item = normalizar(linha, antiga, somente540);
    if (!item) continue;
    if (antiga) originais.add(ano);
    const retida=numero(linha.deducao_fundeb_500);
    if (retida!==null && retida>=0) retencoes.set(ano,Math.round(retida*100));
    const anterior = base.get(ano);
    if (!anterior || item.mes > anterior.mes) {
     base.set(ano, item);
     conflitos.delete(ano);
    } else if (anterior.mes === item.mes) conflitos.add(ano);
   }
  }
  // Uma matriz duplicada nunca pode ser somada duas vezes.
  for (const ano of conflitos) base.delete(ano);
  for (const ano of anosAntigos) {
   const anterior=base.get(ano);
   if (anterior) comparativosAntigos.set(ano,anterior);
   base.delete(ano);
   if (!anosLivres.has(ano)) continue;
   const resumo=livresHistoricos(dados.livresHistoricos?.[ano],codigo,ano,anterior);
   if (resumo) base.set(ano,resumo);
  }
  const real = ano => {
   const f = numero(dados.fator(ano));
   return f > 0 ? f : null;
  };
  const nominal = dados.modoValor === 'nominal';
  // O recorte das seis fontes já traz os valores anuais na moeda da tela.
  // Na série antiga, só o recebido nominal distingue repasse de retenção.
  const receitas = new Map();
  for (const r of dados.receitas || []) {
   let fundo=numero(r.pilha2Fundeb);
   if (!r.somente540 && r.ano<2026) {
    const recebido=numero(r.fundebRecebidoNom), fator=nominal ? 1 : real(r.ano);
    fundo=recebido!==null && fator ? recebido*fator : null;
   }
   receitas.set(r.ano,{livre:numero(r.pilha1Livre),fundo,total:r.receitaTotal});
   if (Number.isFinite(r.retencaoFundebNom) && r.retencaoFundebNom>=0)
    retencoes.set(r.ano,Math.round(r.retencaoFundebNom*1e8));
  }
  // Na visão por fonte uma receita ausente deve continuar indisponível.
  for (const r of somente540 ? [] : dados.historico || []) {
   const a = Number(r.ano), valor = numero(r.rec_liq_500);
   if (Number(r.cod_ibge)===Number(dados.codigo) && a>=2023 && a<=2025 && !Number.isFinite(receitas.get(a)?.livre) && valor!==null && (nominal || real(a))) {
    receitas.set(a,{...receitas.get(a),livre:valor/1e6 * (nominal ? 1 : real(a))});
   }
  }
  const completo = ano => base.has(ano) && base.get(ano).mes === 12 && base.get(ano).total > 0 && real(ano) !== null;
  const atual = base.get(2026);
  const parcial = atual && atual.mes < 12 ? atual : null;

  const comparativos = atual && (somente540 || atual.mes>=8) ? lerComparativos(dados,atual) : null;
  const empenhosFb = dados.erroFundeb ? {} : dados.fundebPorAno || {};
  const revisarFb = anos(2019,2026).filter(ano => {
   const fb = empenhosFb[ano];
   return fb && (fb.revisar || !Array.isArray(fb.gnd) || fb.gnd.length !== 4 ||
    !fb.gnd.every(v=>Number.isFinite(v) && v>=0) || !(soma(fb.gnd)>0));
  });
  function empenhosFundeb(ano,mes) {
   const fb = empenhosFb[ano];
   if (!fb || (fb.cod_ibge!=null && Number(fb.cod_ibge)!==Number(dados.codigo)) || fb.ano !== ano || fb.mes !== mes || revisarFb.includes(ano)) return null;
   const fator = nominal ? 1 : real(ano);
   return fator ? fb.gnd.map(v => v*fator) : null;
  }
  const estimar=parcial && parcial.mes>=8 && comparativos && parcial.total>0;
  const projecaoFb=estimar && empenhosFundeb(2026,parcial.mes)
   ? projetarFundeb(dados,parcial.mes,empenhosFb[2026],receitas.get(2026)?.fundo,parcial.gnd?.[0]) : null;
  const fechamento=estimar ? projetarFechamento2026(parcial,comparativos,projecaoFb) : null;
  if (fechamento) {
   // A soma dos grupos identificados é válida, mas um valor sem natureza
   // impede afirmar o saldo das livres, inclusive na estimativa anual.
   if (pendenciaND(atual)) {
    fechamento.saldoND=atual.saldoND;
    fechamento.saldo=null;
    for (const m of fechamento.meses) m.saldo=null;
   }
   fechamento.acumulado = {mes:atual.mes,despesa:atual.total,pessoal:atual.gnd?.[0] ?? null,
    receita:comparativos.receita,previdencia:atual.area?.[2]??null,folhas:fechamento.folhasRealizadas};
   fechamento.divergente = comparativos.divergente;
   // Mostrar em separado a hipótese anual preexistente. Não deduzir dela a receita mensal realizada.
   const cenario = receitas.get(2026)?.livre;
   if (!pendenciaND(atual) && fechamento.receita===null && !comparativos.divergente && cenario>0) fechamento.receitaCenario = cenario*1e6;
   const ref = comparativos.base.find(r=>r.mes===atual.mes);
   if (fechamento.metodoReceita==='sazonal') fechamento.varRec = comparativos.receita/ref.receita-1;
   if (fechamento.metodoDespesa==='sazonal') fechamento.varDesp = fechamento.folhaMedia!=null
    ? ((atual.original??atual.total)-atual.gnd[0])/(ref.despesa-ref.pessoal)-1 : atual.total/ref.despesa-1;
  }
  if (fechamento) fechamento.fundeb = projecaoFb;
  const anualFb = projecaoFb?.gnd.map(v=>v/1e6) ?? empenhosFundeb(2026,12);
  const baseFb = anualFb ?? empenhosFundeb(2025,12);
  const anoBaseFb = anualFb ? 2026 : 2025;
  const somaFb = baseFb && soma(baseFb);
  const pesosFb = somaFb > 0 ? baseFb.map(v => v/somaFb) : null;

  // As taxas das rubricas são independentes do seletor da tendência geral.
  // Converter os empenhos livres (R$) e os do fundo (R$ mi nominais)
  // em centavos antes de somar. O IPCA entra uma única vez em cada taxa.
  const inicio23 = completo(2023) ? base.get(2023) : null;
  const fim26 = atual?.mes===12 ? atual : fechamento;
  const deflator23 = real(2023);
  const centMi = v => Math.round(v*1e8);
  const mi = v => v/1e8;
  const comFundo = (r,fb) => r?.gnd?.every(v=>Number.isFinite(v) && v>=0) && fb
   ? r.gnd.map((v,i)=>Math.round(v*100)+centMi(fb[i])) : null;
  const gnd23 = comFundo(inicio23,empenhosFundeb(2023,12) && empenhosFb[2023].gnd);
  const gnd26 = comFundo(fim26,anualFb);
  const taxasGnd = [0,1,2,3].map(i=>taxaReal2023a2026(gnd23?.[i],gnd26?.[i],deflator23));
  // O cenário não altera a CAGR histórica nem a repartição de 2026.
  const taxasFuturasGnd=taxasGnd.map((taxa,i)=>{
   if (!dados.taxaGnd || !(gnd26?.[i]>0)) return taxa;
   const futura=dados.taxaGnd(taxa,i);
   return Number.isFinite(futura) && futura>=-1 ? futura : taxa;
  });
  const simulacaoGnd=taxasFuturasGnd.some((t,i)=>t!==taxasGnd[i]);
  const porGnd=taxasFuturasGnd.some(Number.isFinite);
  const precisaTendencia=!porGnd || taxasFuturasGnd.some((t,i)=>t===null && gnd26[i]>0);
  const taxasRubricas = {
   area:taxaReal2023a2026(inicio23?.area?.[2],fim26?.area?.[2],deflator23),
   gnd:taxasGnd[0]
  };
  // Ajustes isolados de 2025 não alteram a tendência. Séries auditadas
  // nos dois extremos incorporam os aportes também no total comparável.
  const comparavel25=base.get(2025)?.comparavel ?? base.get(2025);
  const taxaHistorica = anos(de,2025).every(completo)
   ? (comparavel25.total * real(2025) / (base.get(de).total * real(de))) ** (1/(2025-de)) - 1
   : null;
  // A tendência geral só completa grupos sem base própria. Na ausência
  // de uma série contínua ela pode usar os extremos disponíveis.
  const usaExtremos = taxaHistorica===null && !!inicio23 && (porGnd || Number.isFinite(taxasRubricas.area));
  const anoExtremos = usaExtremos ? inicio23.ano : null;
  const taxa = usaExtremos ? taxaReal2023a2026(inicio23.total,fim26.total,deflator23) : taxaHistorica;
  const ancora = porGnd || usaExtremos || atual?.mes===12 ? fim26 : comparavel25;
  const podeProjetar = Number.isFinite(taxa) && ancora?.total > 0 && real(ancora.ano) !== null;
  const revisarProjecao = {area:[],gnd:[]};
  const semReceitaFb = [];
  function projetarPrevidencia(r) {
   const anosDecorridos = r.ano-2026;
   const fator = nominal ? real(r.ano) : 1;
   if (!(fator>0) || !Number.isFinite(r.total)) return r;
   const longoPrazo = (valor,taxa) => (valor/1e6)*(1+taxa)**anosDecorridos/fator;
   if (taxasRubricas.area!==null) {
    r.previdenciaProjetada = longoPrazo(fim26.area[2],taxasRubricas.area);
    r.area = fixarRubrica(r.area ?? fim26.area,2,r.previdenciaProjetada,r.total);
    if (!r.area) revisarProjecao.area.push(r.ano);
   } else if (fim26?.area?.[2]===0 && r.area) {
    // Uma base inicial nula impede o cálculo da taxa. Não reativar
    // uma rubrica que também encerrou 2026 sem empenhos.
    r.area = fixarRubrica(r.area,2,0,r.total);
   }
   return r;
  }

  function linhaAno(ano, origem, multiplicador, situacao) {
   const converter = v => Number.isFinite(v) && Number.isFinite(multiplicador) ? (v / 1e6) * multiplicador : null;
   let total = converter(origem?.total);
   let gnd=origem?.gnd?.map(converter);
   let area=origem?.area?.map(converter);
   // A competência parcial é exclusiva do quadro de execução. O recorte
   // anual já considera dezembro. Na série antiga, o corte de dezembro
   // ainda é necessário para substituir a estimativa pelo realizado.
   const anual=receitas.get(ano);
   const parcialAno=situacao==='Parcial';
   const dezembroAnterior=ano===2026 && situacao==='Realizado' && anual?.total===undefined;
   const valorLivre = parcialAno || dezembroAnterior ? comparativos?.receita :
    ano===2026 && fechamento && !somente540 ? fechamento.receita : undefined;
   const receita = valorLivre!==undefined ? (Number.isFinite(valorLivre)?valorLivre/1e6:null) :
    (parcialAno || (situacao==='Em revisão' && anual?.total===undefined) ? null : anual?.livre ?? null);
   const receitaFundeb = parcialAno || (somente540 && dezembroAnterior)
    ? converter(comparativos?.receitaFundeb) : anual?.fundo ?? null;
   const longoPrazo=situacao==='Projetado' && ano>=2027;
   let fundebGnd = situacao!=='Projetado' ? empenhosFundeb(ano,origem?.mes ?? 12)
    : ano===2026 && (somente540 || fechamento) ? (projecaoFb ? anualFb : null)
    : pesosFb && receitaFundeb!==null && receitaFundeb>=0 ? pesosFb.map(p=>p*receitaFundeb) : null;
   let metas=null;
   if (longoPrazo && porGnd && (!nominal || real(ano)>0)) {
    // Valores absolutos desde o fechamento anual, sem ratear um total
    // predefinido e sem arredondar a taxa ou acumular arredondamentos.
    const fator=nominal ? real(ano) : 1;
    const projetar=(cent,i)=>Math.round(cent*(1+(taxasFuturasGnd[i]??taxa))**(ano-2026)/fator);
    metas=gnd26.map(projetar);
    if (fundebGnd) {
     const fb=aplicarFundo(anualFb.map(centMi),centMi(receitaFundeb),metas);
     fundebGnd=fb.map(mi);
     gnd=metas.map((v,i)=>mi(v-fb[i]));
    } else {
     // A barra parcial mostra apenas livres. A estimativa combinada fica
     // disponível na tabela, sem presumir uma receita nula para a 540.
     semReceitaFb.push(ano);
     gnd=fim26.gnd.map((v,i)=>mi(projetar(Math.round(v*100),i)));
    }
    total=mi(soma(gnd.map(centMi)));
    area=fim26.area?.map(v=>v/fim26.total*total);
   }
   const fundeb = metas && fundebGnd ? mi(soma(fundebGnd.map(centMi))) :
    somente540 && longoPrazo && fundebGnd ? receitaFundeb : fundebGnd && soma(fundebGnd);
   const saldoFundeb = somente540 && Number.isFinite(receitaFundeb) && Number.isFinite(fundeb)
    ? diferenca540(receitaFundeb,fundeb) : null;
   const superavitFundeb = saldoFundeb===null ? null : Math.max(0,saldoFundeb);
   const deficitFundeb = saldoFundeb===null ? null : Math.max(0,-saldoFundeb);
   const semNatureza=ano===2026 ? pendenciaND(atual) : ano===origem?.ano && pendenciaND(origem);
   const saldo = !semNatureza && Number.isFinite(total) && Number.isFinite(receita) ? receita-total : null;
   const superavit = saldo===null || situacao==='Parcial' ? null : Math.max(0,saldo);
   const deficit = saldo===null || situacao==='Parcial' ? null : Math.max(0,-saldo);
   // Se uma abertura faltar, mostrar somente a parcela disponível e
   // sinalizar a barra incompleta. O saldo de outra origem não a compõe.
   const soLivres = total !== null && fundeb === null;
   const soFundeb=somente540 && fundeb!==null && (total===null || !gnd?.every(Number.isFinite));
   const fluxo = soFundeb ? fundeb+(superavitFundeb??0)
    : total===null ? null : total+(soLivres ? 0 : fundeb)+(superavit??0)+(superavitFundeb??0);
   const item = {ano, situacao, mes:origem?.mes, matriz:origem?.matriz, total, receita,
    saldo, superavit, deficit, receitaFundeb, fundeb, fluxo, fundebGnd, soLivres,
    saldoFundeb,superavitFundeb,deficitFundeb,soFundeb,
    ajustePrev:ano===origem?.ano ? origem.ajustePrev : null,
    gnd,area};
   if (metas) {
    item.gndProjetados=metas.map(mi);
    item.pessoalProjetado=item.gndProjetados[0];
   }
   if (somente540 && !parcialAno) {
    item.receitaTotal=anual?.total!==undefined ? anual.total :
     Number.isFinite(receita) && Number.isFinite(receitaFundeb) ? mi(centMi(receita)+centMi(receitaFundeb)) : null;
   }
   if (longoPrazo && somente540) {
    // A coluna projetada compara as seis fontes em conjunto. Manter os
    // saldos específicos para consulta, sem somá-los novamente à barra.
    const despesa=metas ? soma(metas) : gnd?.every(Number.isFinite) && fundebGnd && Number.isFinite(total)
     ? centMi(total)+centMi(fundeb) : null;
    const arrecadacao=Number.isFinite(item.receitaTotal) ? centMi(item.receitaTotal) : null;
    item.despesaTotal=despesa===null ? null : mi(despesa);
    item.saldoTotal=despesa===null || arrecadacao===null ? null : mi(arrecadacao-despesa);
    if (item.saldoTotal!==null) {
     item.deficitTotal=Math.max(0,-item.saldoTotal);
     item.superavitTotal=Math.max(0,item.saldoTotal);
     item.fluxo=Math.max(item.despesaTotal,item.receitaTotal);
    } else {
     item.fluxo=soFundeb ? fundeb : total===null ? null : total+(fundeb??0);
    }
   }
   if (ano===2026 && situacao==='Projetado' && somente540 && projecaoFb) {
    item.realizado540Cent=projecaoFb.realizado;
    item.pessoalProjetado=projecaoFb.meta31/1e6;
    item.mesBase31=parcial.mes;
    item.pesoBase31=curvaFolha[parcial.mes]/10000;
   }
   // No diagrama, a Previdência livre projetada mantém a classificação
   // verificada no corte. Um aporte em 3.3 não pode virar folha em 3.1.
   if (ano===2026 && situacao==='Projetado' && somente540 && parcial && item.area?.[2]>0 && gnd) {
    const controle=parcial.ajustePrev ?? parcial.examePrev;
    const previdencia=Math.round(item.area[2]*1e8);
    const mix=controle?.tipo==='msc' ? [controle.reclass31,controle.novo+controle.reclass33+(controle.base33??0)] :
     controle?.tipo==='aporte97' ? [0,controle.valor] : controle?.tipo==='beneficios' ? [controle.valor,0] : null;
    if (mix && soma(mix)>0 && soma(mix)===Math.round(parcial.area[2]*100)) {
     const previsto=distribuirCentavos(mix,previdencia);
     item.prevPorGndCent=previsto.map((v,i)=>Math.min(v,Math.round(gnd[i]*1e8)));
    }
   }
   const exameMsc=origem?.ano===ano && (situacao==='Realizado' || situacao==='Parcial') ? origem.examePrev : null;
   if (ano<=2025 || exameMsc) {
    const fatorAno=nominal ? 1 : real(ano);
    const liquidado=dados.funcao09?.get(ano);
    const dca=dados.receitas?.find(v=>v.ano===ano);
    const emMilhoes=cent=>Number.isSafeInteger(cent) && fatorAno ? cent*fatorAno/1e8 : null;
    item.funcao09=Number.isFinite(liquidado) && fatorAno ? liquidado*fatorAno/1e6 : null;
    item.aporteRpps=emMilhoes(dca?.aporteRppsCent);
    item.aporteRppsOrc=emMilhoes(dca?.aporteRppsOrcCent);
    // Pagamentos de outras fontes e aportes ao RPPS são comparadores do
    // exercício. Não participam dos GND nem do saldo das fontes livres.
    const anterior=comparativosAntigos.get(ano);
    const pagos=anterior?.pagamentos ?? (origem?.ano===ano && situacao==='Realizado' ? origem.pagamentos : null);
    item.pagoFinanceiro=emMilhoes(pagos?.['801']);
    item.pagoCapitalizacao=emMilhoes(pagos?.['800']);
    item.pagoAdministracao=emMilhoes(pagos?.['802']);
    item.fontesDisponiveis=!!pagos;
    const exameOutros=exameMsc ?? anterior?.examePrev;
    if (exameOutros) {
     item.outrasFontes=exameOutros.outrasFontes;
     item.aporteOutros=emMilhoes(exameOutros.aporteOutros);
     item.pagoOutros=emMilhoes(exameOutros.pagoOutros);
    }
    const e=exameMsc;
    if (e) {
     item.examePrev=true;
     item.basePrev=emMilhoes(e.base33);
     item.basePrevPaga=emMilhoes(e.basePaga);
     item.aporteEmp=emMilhoes(e.novo+e.reclass33);
     item.aportePago=emMilhoes(e.pagoAporte);
     item.beneficioEmp=emMilhoes(e.reclass31);
     item.beneficioPago=emMilhoes(e.pagoBeneficio);
     item.aporteMarcado=emMilhoes(e.aporteMarcado);
    }
   }
   if (ano<=2025 && dados.indicadores) {
    const ind=dados.indicadores.get(ano);
    item.referenciaMsc={
     ano,mes:origem?.mes,matriz:origem?.matriz,fator:nominal ? 1 : real(ano),
     controle:[origem?.original??origem?.total,origem?.area?.[0],origem?.area?.[1]].map(v=>Number.isFinite(v)?Math.round(v*100):null),
     retencao:retencoes.get(ano) ?? null,
     apurado:[ind?.mdeValNom,ind?.aspsValNom].map(v=>Number.isFinite(v)?Math.round(v*1e8):null)
    };
   }
   return item;
  }
  const linhas = anos(2019,podeProjetar ? 2040 : 2026).map(ano => {
   const r = base.get(ano);
   if (r?.revisar) return linhaAno(ano,null,null,'Em revisão');
   if (r?.mes === 12) return linhaAno(ano,r,nominal ? 1 : real(ano),'Realizado');
   if (ano===2026 && fechamento) return linhaAno(ano,fechamento,1,'Projetado');
   if (podeProjetar && ano > ancora.ano) {
    const fator = nominal ? real(ano) : 1;
    const escala = fator ? real(ancora.ano) * (1 + taxa) ** (ano-ancora.ano) / fator : null;
    const linha = linhaAno(ano,ancora,escala,'Projetado');
    return ano>=2027 ? projetarPrevidencia(linha) : linha;
   }
   return linhaAno(ano,null,null,'Sem fechamento');
  });
  const controleDivergente=[...base.values()].filter(r=>r.controleDivergente).map(r=>r.ano);
  return {linhas, somente540, controleDivergente, fechamento, taxasRubricas, taxasGnd, taxasFuturasGnd, simulacaoGnd, baseGnd26:gnd26?.map(mi), porGnd, precisaTendencia, usaExtremos, anoExtremos, revisarProjecao, semReceitaFb, taxa:podeProjetar ? taxa : null, ancora:ancora?.ano, pesosFb, anoBaseFb, revisarFb,
   ajustesSemFonte:[...base.values()].filter(r=>r.ajusteSemFonte).map(r=>r.ano),
   parcial:parcial ? linhaAno(2026,parcial,1,'Parcial') : null,
   ausentes:anos(2019,2025).filter(a => !base.has(a)), longo:anos(2019,2025).every(completo),
   revisar:[...base.values()].filter(r=>r.revisar).map(r=>r.ano),
   semND:[...base.values()].filter(r => r.semND>0 || pendenciaND(r)).sort((a,b)=>a.ano-b.ano),
   inconsistentes:[...base.values()].filter(r => !r.revisar && ((!r.area && !r.historicoLivre) || !r.gnd)).map(r => r.ano)};
 }

 function linhasComParcial(serie) {
  const linhas = [...serie.linhas];
  if (serie.parcial) linhas.splice(7,0,serie.parcial);
  return linhas;
 }

 function anoESituacao(r,apenas540=false) {
  // A ausência dos livres não invalida uma medida da 540 na mesma data.
  const estado=apenas540 && r.ano<=2025 && (Number.isFinite(r.fundeb) || Number.isFinite(r.receitaFundeb))
   ? 'Realizado' : r.situacao;
  const situacao = estado==='Parcial' ? 'Até '+meses[r.mes]+'/26'
   : r.ano===2026 && estado==='Projetado' ? 'Projeção · 12 meses' : estado;
  const cor = estado==='Parcial' ? 'is-terra' : estado==='Realizado' ? 'is-gain' : 'is-neutral';
  return '<td class="col-ano">'+r.ano+'</td><td style="text-align:left"><span class="fp-rl-pill '+cor+'">'+situacao+'</span></td>';
 }

 function tabelaFundeb540(serie,unidade,aberta) {
  const celula=(v,classe='')=>{
   if (!Number.isFinite(v)) return '<td>—</td>';
   const digitos=v!==0 && Math.abs(v)<.005 ? Math.min(8,1-Math.floor(Math.log10(Math.abs(v)))) : 2;
   return '<td class="'+classe+'" title="R$ '+fmt(v*1e6)+'">'+fmt(v,digitos)+'</td>';
  };
  const cabecalho=['Ano','Período','Receita líquida','3.1 Pessoal e encargos','3.3 Outras correntes',
   '4.4 Investimentos','Outras Naturezas','Total empenhado','Superávit','Déficit'];
  const corpo=linhasComParcial(serie).map(r=>{
   const classe=r.situacao==='Parcial' ? 'is-last' : r.situacao==='Projetado' ? 'fp-dl-estimativa' : '';
   return '<tr class="'+classe+'">'+anoESituacao(r,true)+celula(r.receitaFundeb,'col-fundeb')+
    [0,1,2,3].map(i=>celula(r.fundebGnd?.[i])).join('')+
    celula(r.fundeb)+celula(r.superavitFundeb,r.superavitFundeb>0?'col-liq':'')+
    celula(r.deficitFundeb>0 ? -r.deficitFundeb : r.deficitFundeb,r.deficitFundeb>0?'col-ded':'')+'</tr>';
  }).join('');
  return '<details data-dl-fundeb class="fp-nota-details fp-dl-fechamento"'+(aberta?' open':'')+'>'+
   '<summary>Fundeb 540 · Arrecadação, aplicação por natureza e saldo</summary>'+
   '<p>'+unidade+'. A receita líquida menos o total empenhado indica superávit ou déficit da fonte 540. O saldo fica separado do resultado das fontes livres. '+
   (serie.parcial?'O acumulado de 2026 já integra a projeção anual. ':'')+
   'O travessão indica dado indisponível.</p>'+
   '<div class="fp-rl-tbl-wrap" style="max-height:430px" role="region" tabindex="0" aria-label="Aplicação dos recursos da fonte 540 em '+unidade+'">'+
   '<table style="min-width:910px" aria-label="Fundeb 540 por grupo de natureza da despesa"><thead style="position:sticky;top:0;z-index:1"><tr>'+
   cabecalho.map(t=>'<th scope="col">'+t+'</th>').join('')+'</tr></thead><tbody>'+corpo+'</tbody></table></div></details>';
 }

 function tabelaProjecao(serie,nominal,aberta) {
  const linhas=serie.linhas.filter(r=>r.ano>=2027 && r.situacao==='Projetado');
  if (!linhas.length) return '';
  const valores=['3.1 Pessoal','3.3 Outras correntes','4.4 Investimentos','Outras Naturezas'];
  const colunas=['Ano',...valores,'Despesa total','Receita total','Saldo projetado'];
  const celula=(v,classe='')=>'<td class="'+classe+'">'+(Number.isFinite(v)?fmt(v*1e6):'—')+'</td>';
  const corpo=linhas.map(r=>{
   const totais=r.gndProjetados ?? valores.map((_,i)=>soma([r.gnd?.[i],r.fundebGnd?.[i]]));
   return '<tr><td class="col-ano">'+r.ano+'</td>'+totais.map(v=>celula(v)).join('')+
    celula(r.despesaTotal)+celula(r.receitaTotal)+celula(r.saldoTotal,r.saldoTotal<0?'col-ded':r.saldoTotal>0?'col-liq':'')+'</tr>';
  }).join('');
  return '<details data-dl-projecao class="fp-nota-details fp-dl-fechamento"'+(aberta?' open':'')+'>'+
   '<summary>Projeção por natureza em R$ · 2027–2040</summary>'+
   '<p>Valores em reais '+(nominal?'nominais':'de dezembro de 2026')+'. A receita total inclui as fontes 500 a 504 e 540. O saldo negativo indica déficit projetado. O travessão indica dado indisponível.</p>'+
   '<div class="fp-rl-tbl-wrap" style="max-height:430px" role="region" tabindex="0" aria-label="Projeção anual em reais">'+
   '<table style="min-width:1090px" aria-label="Despesas, receitas e saldo em reais"><thead style="position:sticky;top:0;z-index:1"><tr>'+
   colunas.map(t=>'<th scope="col">'+t+'</th>').join('')+'</tr></thead><tbody>'+corpo+'</tbody></table></div></details>';
 }

 function tabelaAnual(serie,unidade,detalhe) {
  const fb=serie.somente540?'Fundeb 540':'Fundeb';
  const rotulos = detalhe==='gnd' ? ['3.1 Pessoal','3.3 Outras correntes','4.4 Investimentos','Outras Naturezas'] : ['Educação','Saúde','Previdência','Outras áreas'];
  const corpo = linhasComParcial(serie).map(r => {
   return '<tr>'+anoESituacao(r)+
      rotulos.map((_,i)=>{
       const livre=r[detalhe]?.[i];
       if (detalhe==='area' && i===2 && !r.area && Number.isFinite(r.previdenciaProjetada))
        return '<td>'+fmt(r.previdenciaProjetada)+' *</td>';
       const estimativa=r.gndProjetados?.[i] ?? (i===0 ? r.pessoalProjetado : null);
       if (detalhe==='gnd' && (!r.gnd || !r.fundebGnd) && Number.isFinite(estimativa))
        return '<td><b>Total '+fmt(estimativa)+' *</b><small class="fp-rl-divisao-gnd">Livres '+fmt(livre)+'</small></td>';
       if (detalhe!=='gnd') return '<td>'+fmt(livre)+'</td>';
       const empenhoFb = r.fundebGnd?.[i];
       if (!Number.isFinite(livre) && !Number.isFinite(empenhoFb)) return '<td>—</td>';
       return '<td><b>Total '+fmt(soma([livre,empenhoFb]))+'</b>'+
        '<small class="fp-rl-divisao-gnd">Livres '+fmt(livre)+'</small>'+
        '<small class="fp-rl-divisao-gnd">'+fb+' '+fmt(empenhoFb)+'</small></td>';
      }).join('')+
      '<td><b>'+fmt(r.total)+'</b></td><td class="col-fundeb">'+fmt(r.fundeb)+'</td><td>'+fmt(r.receitaFundeb)+'</td>'+
      (serie.somente540 ? '<td class="'+(r.saldoFundeb<0?'col-ded':'col-liq')+'">'+fmt(r.saldoFundeb)+'</td>' : '')+
      '<td>'+fmt(r.receita)+'</td><td class="'+(r.saldo<0?'col-ded':'col-liq')+'">'+fmt(r.saldo)+'</td></tr>';
  }).join('');
  return '<small class="fp-rl-chart-sub">'+(detalhe==='gnd'?'Cada GND soma os empenhos livres e os do Fundeb. A coluna de empenhos do Fundeb já está distribuída entre os grupos.':'As quatro áreas incluem apenas empenhos livres. Os empenhos do Fundeb aparecem em coluna própria.')+' O travessão indica valor indisponível.</small>'+
   '<div class="fp-rl-tbl-wrap" style="max-height:380px;margin-top:8px" role="region" tabindex="0" aria-label="Série anual em '+unidade+'">'+
   '<table style="min-width:1090px" aria-label="Empenhos por '+(detalhe==='gnd'?'grupo de natureza':'área')+'"><thead style="position:sticky;top:0;z-index:1"><tr>'+
   ['Ano','Despesa',...rotulos,'Empenhos livres','Empenhos do '+fb,'Receita do '+fb,...(serie.somente540?['Saldo 540']:[]),'Receita livre','Saldo livre'].map(t=>'<th scope="col">'+t+'</th>').join('')+
   '</tr></thead><tbody>'+corpo+'</tbody></table></div>';
 }

 function quadroPrevidencia(serie,unidade,visao,aberto) {
  const historico=serie.linhas.filter(r=>r.ano<=2025);
  const corte=serie.parcial??serie.linhas.find(l=>l.ano===2026);
  const ajustes=[...historico,corte].filter(r=>r?.ajustePrev);
  if (corte?.examePrev) historico.push(corte);
  const exames=historico.filter(r=>r.examePrev);
  const exame=exames.at(-1);
  const varios=exames.length>1;
  const periodo=r=>r.mes>0 && r.mes<12 ? meses[r.mes]+'/'+r.ano : r.ano;
  const temRegistro=r=>r.funcao09>0 || r.aporteRpps>0 || r.aporteRppsOrc>0 || r.pagoFinanceiro>0 || r.pagoCapitalizacao>0 || r.pagoAdministracao>0 || r.aporteOutros>0;
  if (!exame && !ajustes.length && !historico.some(r=>temRegistro(r) || r.area?.[2]>0)) return '';
  const divergentes=historico.filter(r=>r.area?.[2]===0 && temRegistro(r)).map(r=>r.ano);
  const linha=(nome,ler,classe='')=>'<tr class="'+classe+'"><th scope="row">'+nome+'</th>'+historico.map(r=>{
   const v=ler(r);
   return '<td'+(Number.isFinite(v)?' title="R$ '+fmt(v*1e6)+'"':'')+'>'+fmt(v,v>0&&v<.005?5:2)+'</td>';
  }).join('')+'</tr>';
  const detalhe=(aberto??(!!exame || divergentes.includes(2025)))?' open':'';
  return '<section class="msc-painel" data-dl-previdencia'+(visao==='area'?'':' hidden')+'>'+
   '<details class="fp-nota-details"'+detalhe+'><summary>Previdência · aportes ao RPPS e pagamentos por plano</summary>'+
   '<p>'+unidade+'. A primeira linha mostra a destinação previdenciária, incluindo ajustes por fonte e natureza. Ela pode diferir dos empenhos da função 09. '+
   (corte?.examePrev && corte.mes<12?'A última coluna mostra o acumulado até '+periodo(corte)+'. ':'')+
   'As demais linhas detalham o valor ou apresentam outros registros de receita, pagamento e liquidação. Não some as linhas.</p>'+
   '<div class="fp-rl-tbl-wrap" role="region" aria-label="Previdência por ano" tabindex="0"><table><tbody style="--msc-cor:#8C5029"><tr class="msc-cab"><th scope="col">Previdência</th>'+
   historico.map(r=>'<th scope="col">'+periodo(r)+'</th>').join('')+'</tr>'+
   linha('Empenhado com recursos livres',r=>r.area?.[2],'msc-final')+
   (historico.some(r=>r.basePrev>0)?linha('Do total livre · outras despesas do RPPS',r=>r.basePrev)+
    linha('Das outras despesas · valor pago',r=>r.basePrevPaga,'msc-info'):'')+
   (exame?linha('Do total livre · aporte empenhado',r=>r.aporteEmp)+
    linha('Do aporte · valor pago',r=>r.aportePago,'msc-info')+
    linha('Do total livre · aposentadorias e pensões',r=>r.beneficioEmp)+
    linha('Dos benefícios diretos · valor pago',r=>r.beneficioPago,'msc-info'):'')+
   (historico.some(r=>r.aporteOutros>0)?linha('Aporte de outras fontes',r=>r.aporteOutros,'msc-subtotal')+
    linha('Do aporte de outras fontes · valor pago',r=>r.pagoOutros,'msc-info')+
    '<tr><th scope="row">Fontes desses aportes</th>'+historico.map(r=>'<td>'+escapar(r.outrasFontes||'—')+'</td>').join('')+'</tr>':'')+
   linha('Aporte atuarial recebido · intraorçamentário',r=>r.aporteRpps,'msc-subtotal')+
   (historico.some(r=>Number.isFinite(r.aporteRppsOrc))?linha('Aporte atuarial recebido · exceto intra',r=>r.aporteRppsOrc):'')+
   linha('Plano financeiro · pago pela fonte 801',r=>r.pagoFinanceiro,'msc-subtotal')+
   linha('Capitalização · pago pela fonte 800',r=>r.pagoCapitalizacao)+
   linha('Administração do RPPS · pago pela fonte 802',r=>r.pagoAdministracao)+
   linha('Função 09 · liquidado em todas as fontes',r=>r.funcao09,'msc-info')+
   '</tbody></table></div>'+
   (divergentes.length?'<p>Em '+divergentes.join(', ')+', o zero indica que não identificamos empenhos livres de Previdência na MSC. Há movimento previdenciário em outro recorte.</p>':'')+
   (varios?'<p><strong>Conferência de '+periodo(exames[0])+' a '+periodo(exame)+'</strong> · Os aportes 3.3.91.97 de fonte livre complementam a despesa já registrada. A linha de outras despesas do RPPS mantém os empenhos originais em 3.3.90.36 e 3.3.90.47. Os aportes em outras fontes ficam fora dos recursos livres. A receita declarada na DCA pode diferir do aporte pago. A projeção de Previdência usa os valores corrigidos de 2023 e 2026.</p>':
    exame?'<p><strong>Conferência de '+exame.ano+'</strong> · '+
    (exame.ajustePrev?'Aportes internos entram uma vez em 3.3. Benefícios diretos já contabilizados em 3.1 passam de Outras áreas para Previdência, sem elevar o total.':
     'As fontes 500 a 504 não apresentaram aportes no elemento 97 nem benefícios diretos nos elementos 01 e 03 nas naturezas verificadas.')+
    (exame.aporteMarcado>0?' Há '+fmt(exame.aporteMarcado)+' mi do aporte com marcador de Educação ou Saúde, incluídos somente em Previdência nesta análise.':'')+
    ' O cruzamento das fontes livres com as naturezas da MSCE de dezembro é exclusivo de 2025. A tendência do total usa resumos comparáveis, sem extrapolar o ajuste. A taxa própria de Previdência continua dependendo de 2023 e 2026.</p>':'')+
   (ajustes.length?'<p>Ajustes nominais já incluídos na área de Previdência</p><ul>'+ajustes.map(r=>'<li>'+r.ano+
    (r.mes<12?' até '+meses[r.mes]:'')+' · R$ '+fmt(r.ajustePrev.valor/100)+' · '+escapar(r.ajustePrev.fontes)+'</li>').join('')+'</ul>':'')+
   '<p>Os aportes são receitas para amortização do déficit atuarial na DCA. A fonte 801 identifica os pagamentos do plano financeiro por repartição. O valor pago pelo plano pode incluir recursos próprios do regime. A cobertura de insuficiência pelo Tesouro municipal exige identificação específica.</p>'+
   '<small class="fp-rl-chart-sub">Siconfi no Supabase · DCA, função 09 e MSC. '+(exame?'Conferência com a MSC do Tesouro nas competências indicadas. ':'')+'Pagamentos por fonte disponíveis de 2023 a 2025, conforme a declaração. O travessão indica que o valor não foi identificado.</small></details></section>';
 }

 function tabelaFechamento(f,parcial,anual,somente540) {
  if (!f) return '';
  const fb=somente540?'Fundeb 540':'Fundeb';
  const nomeMes = ['','','','','','','','','Agosto','Setembro','Outubro','Novembro','Dezembro'];
  const montante = v=>Number.isFinite(v)?fmt(v/1e6,3):'—';
  const qtd = v=>Number.isFinite(v)?fmt(v,Number.isInteger(v)?0:1):'—';
  const linha = (rotulo,estado,r,classe='')=>{
   const pessoal = r.pessoal, demais = Number.isFinite(pessoal)?r.despesa-pessoal:null;
   const saldo = !f.saldoND && Number.isFinite(r.receita)?r.receita-r.despesa:null;
   const peso = r===f.acumulado ? curvaFolha[f.mesCorte] : r.mes ? curvaFolha[r.mes]-curvaFolha[r.mes-1] : 10000;
   return '<tr class="'+classe+'"><td class="col-ano">'+rotulo+'</td><td>'+estado+'</td><td>'+qtd(r.folhas)+'</td>'+
    '<td>'+(Number.isFinite(pessoal)?percentualFolha(peso):'—')+'</td>'+
    '<td>'+montante(r.receita)+'</td><td>'+montante(pessoal)+'</td><td>'+montante(demais)+'</td>'+
    '<td><b>'+montante(r.despesa)+'</b></td><td class="'+(saldo<0?'col-ded':'col-liq')+'">'+montante(saldo)+'</td></tr>';
  };
  const final = {despesa:f.total,receita:f.receita,pessoal:f.gnd?.[0],folhas:f.folhaMedia!=null?13:null};
  const met = (tipo,variacao)=>tipo==='sazonal' ? (variacao>=0?'+':'')+fmt(variacao*100,2)+'% sobre os mesmos meses de 2025' :
   tipo==='linear' ? 'média mensal de 2026, sem comparativo completo em 2025' : 'sem acumulado conciliado para o período';
  const comporPessoal = (rotulo,livre,fb,prev,classe='')=>{
   const total = soma([livre,fb]);
   return '<tr class="'+classe+'"><td class="col-ano">'+rotulo+'</td><td>'+fmt(livre)+'</td>'+
    '<td>'+fmt(fb)+'</td><td><b>'+fmt(total)+'</b></td><td>'+fmt(prev)+'</td></tr>';
  };
  const composicao = '<div class="fp-rl-chart-top"><div><h5 class="fp-rl-chart-title">Pessoal e previdência em 2026 · R$</h5>'+
   '<small class="fp-rl-chart-sub">O total de 3.1 soma recursos livres e '+fb+'. A previdência é uma área já incluída nos empenhos livres.</small></div></div>'+
   '<div class="fp-rl-tbl-wrap" tabindex="0" role="region" aria-label="Pessoal por fonte e previdência em reais">'+
   '<table><thead><tr>'+['Período','3.1 livres','3.1 '+fb,'3.1 das duas fontes','Previdência livre por área'].map(t=>'<th scope="col">'+t+'</th>').join('')+'</tr></thead><tbody>'+
   comporPessoal('Jan–'+meses[f.mesCorte],f.acumulado.pessoal,parcial?.fundebGnd ? parcial.fundebGnd[0]*1e6 : null,f.acumulado.previdencia)+
   f.meses.map((m,i)=>{
    const parcela=f.fundeb?.meses[i];
    const rotulo=nomeMes[m.mes]+(parcela?.observado?' · 540 realizada e livres estimados':' estimado');
    return comporPessoal(rotulo,m.pessoal,parcela?.pessoal,m.previdencia,'fp-dl-estimativa');
   }).join('')+
   comporPessoal('Projeção de 2026',final.pessoal,f.fundeb?.gnd[0],f.previdencia,'is-last')+'</tbody></table></div>';
  const foto=f.fundeb?.foto;
  const teto=f.fundeb?.limiteReceita;
  const limiteFb=somente540 && Number.isFinite(teto) ?
   '<p><strong>Meta de 3.1 das seis fontes</strong> · R$ '+fmt(f.fundeb.acumulado31)+' até '+meses[f.mesCorte]+
    ' ÷ '+percentualFolha(curvaFolha[f.mesCorte])+' = R$ '+fmt(f.fundeb.meta31)+'. '+
    'A fonte 540 cobre R$ '+fmt(f.fundeb.gnd[0])+' e as fontes 500 a 504 cobrem R$ '+fmt(final.pessoal)+'.'+
    (f.fundeb.excessoRealizado>0?' Os empenhos realizados já excedem a meta em R$ '+fmt(f.fundeb.excessoRealizado)+'.':'')+'</p>'+
   '<p><strong>Teto da fonte 540</strong> · R$ '+fmt(teto)+' de receita líquida anual projetada. '+
    (f.fundeb.proporcoes ? 'A distribuição segue os empenhos de janeiro a '+nomeMes[f.mesCorte].toLowerCase()+
     ' em '+['3.1','3.3','4.4'].map((g,i)=>g+' ('+fmt(100*f.fundeb.proporcoes[i])+'%)').join(', ')+'. ':
     'Sem base para repartir a receita entre 3.1, 3.3 e 4.4. ')+
    'Preservamos os valores já empenhados em cada grupo, inclusive em Outras Naturezas. '+
    (anual.deficitFundeb>0 ? 'Os empenhos já registrados superam a previsão em R$ '+fmt(anual.deficitFundeb*1e6)+'. Não acrescentamos despesa projetada.':
     anual.superavitFundeb>0 ? 'O saldo projetado da 540 é de R$ '+fmt(anual.superavitFundeb*1e6)+'.':'')+'</p>' : '';
  const detalheFb=f.fundeb
   ? '<p><strong>'+fb+' em 2026</strong> · '+['3.1 Pessoal','3.3 Outras correntes','4.4 Investimentos','Outras Naturezas']
       .map((nome,i)=>nome+' R$ '+fmt(f.fundeb.gnd[i])).join(' · ')+'.</p>'+
     (foto && !foto.divergente ? '<p>O extrato '+escapar(foto.origem)+' até '+foto.ate.split('-').reverse().join('/')+
      ' confere com a MSC até '+meses[f.mesCorte]+'/26.'+(somente540?' A conferência e os movimentos posteriores consideram somente a fonte 540.'+
       (Number.isFinite(f.fundeb.realizado31)?' Até a data do extrato, o município já empenhou R$ '+fmt(f.fundeb.realizado31)+' em 3.1.':'')
       :' Os empenhos posteriores entram somente nos grupos fora da folha.')+'</p>' : '')+
     limiteFb+
     (!somente540 && Number.isFinite(anual.receitaFundeb) && anual.fundeb>anual.receitaFundeb+.000000005
      ? '<p>Os empenhos do '+fb+' superam os repasses previstos em R$ '+fmt((anual.fundeb-anual.receitaFundeb)*1e6)+'. Confira as demais receitas e os saldos anteriores do fundo. Essa diferença fica fora do saldo livre.</p>' : '')
   : '';
  return '<section class="fp-dl-fechamento" aria-labelledby="fpDlFechoTitulo">'+
   '<div class="fp-rl-chart-top"><div><h5 id="fpDlFechoTitulo" class="fp-rl-chart-title">Fechamento estimado de 2026 · somente recursos livres</h5>'+
   '<small class="fp-rl-chart-sub">Recursos livres · R$ milhões · Valores acumulados até '+nomeMes[f.mesCorte].toLowerCase()+' e estimativas mensais até dezembro</small></div></div>'+
   '<div class="fp-rl-tbl-wrap" tabindex="0" role="region" aria-label="Fechamento estimado dos recursos livres de 2026">'+
   '<table><thead><tr>'+['Período','Situação','Folhas',f.fundeb?.livresAte?'Curva de referência de 3.1 das seis fontes':'% anual de 3.1','Receita líquida','Pessoal (3.1) com recursos livres','Demais despesas','Empenhos livres','Saldo livre'].map(t=>'<th scope="col">'+t+'</th>').join('')+'</tr></thead><tbody>'+
   linha('Jan–'+meses[f.mesCorte],'Realizado',f.acumulado)+
   f.meses.map(m=>linha(nomeMes[m.mes],'Estimado',m,'fp-dl-estimativa')).join('')+
   linha('Total 2026','Projeção',final,'is-last')+'</tbody></table></div>'+
   composicao+'<div class="fp-dl-metodo">'+
   (f.folhaMedia!=null ? '<p><strong>Pessoal e encargos (3.1)</strong> · '+f.criterioFolha+'. O percentual acumulado até o mês da MSC se aplica exclusivamente ao grupo 3.1. A coluna de folhas indica o calendário de pagamentos, com metade do 13º em cada semestre.</p>':'')+
   (detalheFb?'<div class="fp-dl-composicao">'+detalheFb+'</div>':'')+
   '<p><strong>Receita líquida</strong> · '+met(f.metodoReceita,f.varRec)+'. <strong>'+(f.folhaMedia!=null?'Demais despesas':'Empenhos')+'</strong> · '+met(f.metodoDespesa,f.varDesp)+'.</p>'+
   (f.metodoDespesa==='sazonal' || f.metodoReceita==='sazonal'?'<p>A variação nominal do acumulado até '+nomeMes[f.mesCorte].toLowerCase()+' foi aplicada ao movimento de cada mês restante de 2025, separadamente para cada série com base comparável.</p>':'')+
   (f.mesesNegativos.length?'<p>A curva de 2025 inclui reduções líquidas mensais. As estimativas preservam esse efeito.</p>':'')+
   (f.divergente?'<p>As duas consultas da MSC divergiram no corte de 2026. '+(somente540?'A estimativa desconsidera a curva de 2025.':'A receita e o saldo ficaram em revisão.')+'</p>':'')+
   (somente540?'<p>Este quadro estima a receita livre pelo ritmo de arrecadação. A barra anual de 2026 e a tabela da série usam a projeção da aba “Receitas”.</p>':'')+
   (!f.saldoND && f.receitaCenario!=null?'<p><strong>Cenário anual projetado.</strong> Com receita de R$ '+montante(f.receitaCenario)+' mi e os empenhos acima, o saldo seria de R$ '+montante(f.receitaCenario-f.total)+' mi. Esse cenário é independente da arrecadação mensal, ainda indisponível na tabela.</p>':'')+
   '<p>O saldo corresponde à receita líquida menos os empenhos das fontes livres. Exclui o Fundeb e não representa a disponibilidade de caixa. Totais calculados antes do arredondamento.</p></div></section>';
 }

 function indicador(titulo,valor,nota,cor) {
  return '<div class="fp-rl-kpi" style="--rl-accent:'+cor+'"><span class="fp-rl-kpi-eyebrow">'+titulo+'</span><span class="fp-rl-kpi-val">'+valor+
   '</span><span class="fp-rl-kpi-foot">'+nota+'</span></div>';
 }

 function exibir(host,dados,estado) {
  const unidade = dados.modoValor === 'nominal' ? 'R$ milhões nominais' : 'R$ milhões de dez/2026';
  const carregando = Boolean(estado.pendente) || dados.historico == null;
  const serie = montar(dados,estado.linhas,inicio);
  const {somente540}=serie;
  const conciliacao=(!carregando && dados.indicadores) ? window.HFConciliacaoMSC : null;
  const completar=conciliacao?.preparar(serie,dados);
  const detalhe = dados.visao?.()==='area' ? 'area' : 'gnd';
  const anterior = serie.linhas.find(r => r.ano === 2025);
  const corrente = serie.linhas.find(r => r.ano===2026);
  const fim = serie.linhas.find(r => r.ano===2040);
  const parcial = serie.parcial;
  const avisos = [];
  const rolagem = host.querySelector('[data-dl-tabela] .fp-rl-tbl-wrap');
  const posicao = [rolagem?.scrollLeft || 0, rolagem?.scrollTop || 0];
  const aberto = host.querySelector('[data-dl-nota]')?.open;
  const aberta = host.querySelector('[data-dl-serie]')?.open;
  const tabelaAnterior=host.querySelector('[data-dl-projecao] .fp-rl-tbl-wrap');
  const rolagemProjecao=tabelaAnterior && {scrollLeft:tabelaAnterior.scrollLeft,scrollTop:tabelaAnterior.scrollTop};
  const projecaoAberta = host.querySelector('[data-dl-projecao]')?.open ?? false;
  const fundebAberto = host.querySelector('[data-dl-fundeb]')?.open ?? true;
  const rolagemFb = host.querySelector('[data-dl-fundeb] .fp-rl-tbl-wrap');
  const posicaoFb = [rolagemFb?.scrollLeft || 0, rolagemFb?.scrollTop || 0];
  const prevAberto = host.querySelector('[data-dl-previdencia] details')?.open ?? false;
  const rreoAberto = host.querySelector('[data-dl-rreo]')?.open;
  const foco = host.contains(document.activeElement) && document.activeElement?.dataset?.dl;
  if (carregando) avisos.push('Carregando os resumos municipais do Supabase…');
  else {
   if (dados.erroHistorico) avisos.push('Falha na leitura da MSC de 2023 a 2025. Use “Atualizar série” para tentar novamente.');
   if (dados.erroFundeb==='sessao') avisos.push('Para consultar os empenhos do Fundeb, entre pelo painel com uma conta autenticada no Supabase e clique em “Atualizar série”.');
   else if (dados.erroFundeb) avisos.push('Não foi possível consultar os empenhos do Fundeb. Use “Atualizar série” para tentar novamente.');
   else {
    if (serie.revisarFb.length) avisos.push('Empenhos do Fundeb em revisão em '+serie.revisarFb.join(', ')+'. Esses valores ficaram fora das barras e das projeções.');
    const lacunasFb = serie.linhas.filter(r=>r.situacao==='Realizado' && r.soLivres && !serie.revisarFb.includes(r.ano)).map(r=>r.ano);
    if (lacunasFb.length) avisos.push('Sem composição válida dos empenhos do Fundeb em '+lacunasFb.join(', ')+'.');
    if (parcial?.soLivres && !serie.revisarFb.includes(2026)) avisos.push('O Fundeb não tem dados válidos para o mesmo período dos empenhos livres de 2026.');
    if (!serie.pesosFb && serie.taxa !== null) avisos.push('Falta uma composição anual válida do Fundeb para a projeção de longo prazo.');
    if (serie.fechamento?.fundeb?.foto?.divergente) avisos.push('O extrato local do Fundeb não conciliou com a MSC. O gráfico usa apenas a matriz do município.');
   }
   if (dados.erroControlePrev) avisos.push('Não foi possível ler os controles de Previdência. Os empenhos exibem apenas o resumo da MSC.');
   if (dados.erroFuncao09) avisos.push('O comparativo da função 09 está indisponível no Supabase.');
   if (serie.controleDivergente.length) avisos.push('O controle de Previdência diverge da MSC em '+serie.controleDivergente.join(', ')+'. Mantivemos os valores do Supabase.');
   if (serie.fechamento?.motivoArea && serie.fechamento.motivoArea!=='ausente') avisos.push('A previdência projetada e as demais áreas não conciliam com o total. A composição anual por área ficou em revisão.');
   if (dados.erroRitmo && !serie.fechamento?.metodoReceita) avisos.push('Não foi possível consultar os acumulados mensais. Use “Atualizar série” para tentar novamente.');
   if (estado.erro) avisos.push('Não foi possível ler a série complementar do Supabase. '+(estado.linhas.length ? 'Mantivemos a última consulta disponível.' : 'A série histórica permanece disponível quando informada.'));
   if (serie.ausentes.length) avisos.push('Sem fechamento dos empenhos livres em '+serie.ausentes.join(', ')+'.');
   if (somente540) {
    if (serie.ajustesSemFonte.length) avisos.push('Em '+serie.ajustesSemFonte.join(', ')+', mantivemos os empenhos originais da MSC. O ajuste de Previdência não identifica exclusivamente as fontes 500 a 504.');
    const semNatureza=serie.semND.filter(r=>Number.isFinite(r.saldoND) && r.saldoND!==0).map(r=>r.ano);
    if (semNatureza.length) avisos.push('Em '+semNatureza.join(', ')+', há valores sem natureza da despesa. As barras mostram os empenhos identificados e o saldo livre fica em aberto.');
    const soFundeb=serie.linhas.filter(r=>r.soFundeb).map(r=>r.ano);
    if (soFundeb.length) avisos.push('A barra de '+soFundeb.join(', ')+' mostra apenas o Fundeb 540 por falta de composição válida dos empenhos livres.');
    if (serie.fechamento && parcial?.fundebGnd && !Number.isFinite(corrente.receitaFundeb)) avisos.push('Sem receita anual projetada da fonte 540, os empenhos do fundo aparecem somente no período realizado de 2026.');
    const realizados=serie.linhas.filter(r=>r.situacao==='Realizado');
    const faltantes=campo=>realizados.filter(r=>r[campo]===null).map(r=>r.ano).join(', ');
    const semReceita=faltantes('receita'),semReceita540=faltantes('receitaFundeb');
    if (semReceita) avisos.push('Receita livre indisponível em '+semReceita+'. O saldo desses anos fica em aberto.');
    if (semReceita540) avisos.push('Receita da fonte 540 indisponível em '+semReceita540+'.');
   }
   if (!parcial && corrente.situacao !== 'Realizado') avisos.push('Nenhum acumulado de 2026 disponível.');
   if (serie.taxa === null) avisos.push('Faltam dados anuais para projetar os empenhos livres de longo prazo.');
   if (serie.usaExtremos && serie.precisaTendencia) avisos.push('A série de '+inicio+' a 2025 tem lacunas. A taxa de referência usa o crescimento real entre '+serie.anoExtremos+' e 2026.');
   if (serie.porGnd && serie.precisaTendencia) {
    const semBase=['3.1','3.3','4.4','Outras Naturezas'].filter((_,i)=>serie.taxasFuturasGnd[i]===null && corrente.gnd[i]+corrente.fundebGnd[i]>0);
    avisos.push('Por falta de base positiva em 2023, a taxa de referência dos empenhos livres se aplica a '+semBase.join(', ')+'.');
   } else if (!serie.porGnd && fim) avisos.push('Sem composição comparável de livres e Fundeb em 2023 e 2026, a projeção usa a tendência geral dos empenhos livres.');
   if (serie.semReceitaFb.length) avisos.push('Sem a receita prevista do Fundeb em parte da série, a barra com asterisco mostra apenas os recursos livres. A tabela informa a projeção por natureza das duas fontes. O saldo total fica em aberto.');
   for (const [chave,nome] of [['area','previdência'],['gnd','pessoal']]) {
    const falhas=serie.revisarProjecao[chave];
    if (falhas.length) avisos.push('A projeção de '+nome+' não cabe na composição prevista em '+falhas.join(', ')+'. A tabela destaca a estimativa com asterisco. A barra incompatível foi omitida.');
   }
   if (serie.revisar.length) avisos.push('Receita e empenhos livres zerados na MSC de '+serie.revisar.join(', ')+'. O registro está em revisão e fica fora das projeções.');
   if (serie.inconsistentes.length) avisos.push('Detalhamento ausente ou divergente do total em '+serie.inconsistentes.join(', ')+'. As parcelas desse grupo foram omitidas.');
   if (!serie.fechamento && parcial && corrente.total !== null && parcial.total>corrente.total) avisos.push('Os empenhos livres parciais de 2026 já superam a tendência anual estimada.');
  }
  if (inicio===2019 && !somente540) avisos.push('A série longa usa códigos de fonte diferentes ao longo do período. Compare os exercícios com cautela.');
  const botao = (valor,titulo,ativo,desativado=false) =>
    '<button type="button" data-dl="'+valor+'" aria-pressed="'+ativo+'"'+(desativado?' disabled':'')+'>'+titulo+'</button>';
  const nota26 = parcial ? 'Acumulado até '+meses[parcial.mes]+'/26' : corrente.situacao==='Realizado' ? 'Fechamento de dezembro' : 'Aguardando a MSC';
  const saldoFim=somente540 ? fim?.saldoTotal : fim?.saldo;
  const indicadores = indicador('Empenhos livres de 2025',fmt(anterior.total),'Exercício encerrado','#0F2942')+
   indicador('Empenhos livres de 2026',fmt((parcial || (corrente.situacao==='Realizado' ? corrente : null))?.total),nota26,'#A66B1E')+
   (serie.precisaTendencia ?
    indicador('Taxa real de referência',serie.taxa===null?'—':fmt(serie.taxa*100)+'%',(serie.usaExtremos?serie.anoExtremos+'–2026':inicio+'–2025')+' · taxa composta','#3B749B') :
    indicador('Despesa em 2040',fmt(somente540 ? fim?.despesaTotal : fim?.total),somente540?'Livres e Fundeb 540':'Empenhos livres','#3B749B'))+
   indicador((saldoFim<0?'Déficit':saldoFim>0?'Superávit':'Saldo')+' em 2040',fmt(saldoFim),somente540?'Livres e Fundeb 540':'Receita livre menos empenhos',saldoFim<0?'#942A2A':'#2D7A5E');
  const projecoes = serie.linhas.filter(r => r.situacao==='Projetado' && r.ano>=2027);
  const saldoAno = r=>somente540 ? r.saldoTotal : r.saldo;
  const deficit = projecoes.find(r => saldoAno(r)<0);
  const recFim=somente540 ? fim?.receitaTotal : fim?.receita;
  const despFim=somente540 ? fim?.despesaTotal : fim?.total;
  const resumo2040=recFim>0 && Number.isFinite(despFim)
   ? 'Em 2040, a despesa projetada equivale a <strong>'+fmt(100*despFim/recFim,1)+'%</strong> da receita '+(somente540?'das seis fontes':'livre')+'.' : '';
  const primeiroDeficit=deficit && projecoes.every(r => r.ano>deficit.ano || Number.isFinite(saldoAno(r)))
   ? 'O primeiro déficit projetado a partir de 2027 ocorre em <strong>'+deficit.ano+'</strong> e soma <strong>R$ '+fmt(-saldoAno(deficit)*1e6)+'</strong>.' : '';
  const analise=resumo2040 || primeiroDeficit ? '<p class="fp-rl-chart-sub">'+[resumo2040,primeiroDeficit].filter(Boolean).join(' ')+'</p>' : '';
  host.setAttribute('aria-busy',String(carregando));
  host.setAttribute('aria-labelledby','fpDlTitulo');
  host.innerHTML =
   '<div class="fp-rl-chart-top"><div><h5 class="fp-rl-chart-title" id="fpDlTitulo">Despesas com recursos livres</h5>'+
   '<small class="fp-rl-chart-sub">'+escapar(dados.nome)+' · '+escapar(dados.uf)+' · '+unidade+
   (somente540?' · Recursos livres 500 a 504 · Fundeb somente da fonte 540':' · Empenhos livres · Fundeb em separado')+'</small></div>'+
   '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">'+
   (serie.precisaTendencia ? '<span class="fp-rl-chart-sub">'+(serie.porGnd?'Taxa para grupos sem base':'Taxa do total livre')+'</span>'+
   '<div class="fp-rl-seg" role="group" aria-label="Período da taxa de crescimento dos empenhos">'+
   botao('2023','2023–25',inicio===2023,carregando)+botao('2019','2019–25',inicio===2019,carregando || (!serie.longo && inicio!==2019))+'</div>' : '')+
   '<div class="fp-rl-seg"><button type="button" data-dl="reler" title="Consultar novamente os empenhos deste município no Supabase"'+(carregando?' disabled':'')+'>Atualizar série</button></div></div></div>'+
   '<div class="fp-rl-kpis">'+indicadores+'</div>'+analise+
   '<div role="status"'+(avisos.length?' class="fp-sf-status"':'')+'>'+avisos.join(' ')+'</div>'+
   (somente540?'<small class="fp-rl-chart-sub">De 2019 a 2021 e em 2022 para Calmon e Peritiba, os recursos livres usam as fontes 001, 090, 111 e 211, com equivalência confirmada na MSC. O travessão indica dado indisponível.</small>':'')+
   (somente540 && !carregando ? tabelaProjecao(serie,dados.modoValor==='nominal',projecaoAberta) : '')+
   (somente540 && !carregando ? tabelaFundeb540(serie,unidade,fundebAberto) : '')+
   (carregando?'':tabelaFechamento(serie.fechamento,parcial,corrente,somente540))+
   '<details data-dl-serie class="fp-nota-details"'+(aberta?' open':'')+'><summary>Ver empenhos, Fundeb, receita e saldo por ano</summary>'+
   '<div data-dl-tabela="'+detalhe+'">'+tabelaAnual(serie,unidade,detalhe)+'</div>'+
   '<small class="fp-rl-chart-sub">O saldo livre é a receita livre líquida menos os empenhos livres. Saldos positivos aparecem como superávit e negativos indicam déficit. O Fundeb aparece separadamente e não integra essa diferença. '+
   (somente540?'Na linha parcial de 2026, as receitas livres e da fonte 540 correspondem ao mês de corte dos empenhos. Sem confirmação da competência, o valor fica em aberto. ':'A receita é projetada a partir de 2026. ')+
   'O total livre de 2026 já inclui o acumulado observado. A linha parcial serve apenas para conferência.</small></details>'+
   '<details data-dl-nota class="fp-nota-details"'+(aberto?' open':'')+'><summary>Fontes e critérios da projeção</summary>'+
   (serie.linhas.some(l=>l.ajustePrev) || parcial?.ajustePrev?
    '<p>Os ajustes de Previdência usam o detalhamento por fonte e natureza confrontado com a MSC do Supabase. Cada valor entra uma vez no total da despesa. Se a MSC passar a incluir a parcela, o painel deixa de complementá-la.</p>':'')+
   (somente540?'<p>Os valores realizados vêm da MSC do Siconfi no Supabase. O saldo livre usa as fontes 500 a 504. Calculamos o saldo do Fundeb separadamente, apenas para a 540 dos exercícios corrente e anteriores. As demais fontes do fundo ficam fora das barras e das projeções. Os empenhos livres incluem o RPPS. Os resumos excluem a modalidade 91. Só incluímos aportes em 3.3.91.97 quando a fonte livre está identificada e o total confere com o resumo original.</p>':
   '<p>A MSC do Siconfi reúne os empenhos das fontes livres 500 a 504 e das fontes do Fundeb, com os respectivos códigos históricos. Os resumos incluem recursos dos exercícios corrente e anteriores e excluem a modalidade intraorçamentária 91. Aportes em 3.3.91.97 só entram mediante comprovação da fonte livre no empenho e conferência do total original. Os empenhos livres incluem o RPPS. Antes de 2023, o saldo livre é estimado com as receitas da DCA e os empenhos da MSC. A classificação das fontes mudou em 2022.</p>')+
   '<p>Nos períodos realizados, os empenhos do Fundeb vêm da MSC por natureza. A receita mostra a arrecadação de cada período realizado e a estimativa das premissas nos anos projetados. Os totais só combinam dados do mesmo período.'+
   (serie.fechamento?.fundeb ? (somente540 ?
    ' Em 2026, projetamos a despesa de pessoal sobre o total de 3.1 das seis fontes. A 540 segue a proporção dos empenhos de 3.1, 3.3 e 4.4 no corte da MSC, respeitando o limite da receita anual e os empenhos já realizados. Para Outras Naturezas da fonte 540, mantemos apenas o valor já empenhado. As fontes 500 a 504 cobrem a parcela restante de 3.1.' :
    ' Em 2026, os investimentos incluem apenas os empenhos identificados. Para os meses sem execução disponível, estimamos os valores de 3.3 e Outras Naturezas pela média mensal de cada grupo até o corte.') : '')+
   (serie.porGnd ? ' A partir de 2027, a 540 financia os grupos em que teve aplicação em 2026, proporcionalmente aos empenhos, até o limite da despesa de cada grupo. O saldo da fonte permanece identificado em sua tabela.' : serie.taxa!==null && serie.pesosFb ? ' A partir de '+(serie.fechamento ? 2027 : serie.ancora+1)+', considera-se o uso integral da receita prevista do Fundeb conforme a participação de cada natureza no fechamento '+(serie.fechamento?.fundeb?'estimado ':'')+'de '+serie.anoBaseFb+'.' : '')+'</p>'+
   (serie.semND.length ? '<p>Lançamentos sem natureza da despesa ficaram fora dos empenhos. Valores nominais excluídos por ano — '+
    serie.semND.map(r=>r.ano+' ('+(r.semND>0?r.semND+' lançamentos, ':'')+'R$ '+fmt(r.saldoND)+')').join(' · ')+'.</p>' : '')+
   '<p>A projeção de 2026 usa os percentuais da folha exclusivamente para o grupo 3.1. Para cada corte da MSC, o acumulado e a parcela restante são '+[8,9,10,11].map(m=>meses[m]+' '+percentualFolha(curvaFolha[m])+' / '+percentualFolha(10000-curvaFolha[m])).join(' · ')+'.</p>'+
   '<p><strong>De 2027 a 2040</strong> · Para cada GND, somamos os empenhos livres e do Fundeb. A taxa real anual composta (CAGR) considera os três intervalos entre o valor de 2023, corrigido pelo IPCA até dezembro de 2026, e o fechamento de 2026. Para Outras Naturezas, a referência editável é a mediana das variações reais anuais da receita líquida conjunta das fontes 500 a 504 e 540 entre 2022 e 2025. Se a série estiver incompleta, a taxa inicial é 0%. Em “Editar premissas”, você pode ajustar cada taxa. Aplicamos a taxa selecionada ao valor de 2026 uma vez em 2027 e catorze vezes em 2040. O fechamento realizado substitui a estimativa quando disponível. Os valores nominais incluem a inflação do cenário.</p>'+
   '<p>Somamos os quatro grupos para obter a despesa. A Previdência já está incluída nas despesas por natureza e mantém a taxa de 2023 a 2026. '+
   (somente540?'O saldo projetado das seis fontes é a receita total menos essa despesa. A barra negativa indica o déficit projetado. Os saldos por fonte continuam disponíveis para consulta. ':'')+
   (serie.precisaTendencia?'Quando falta base para uma taxa própria, usamos a tendência geral dos empenhos livres. ':'')+
   'O travessão no lugar da taxa indica que faltou base para calculá-la.</p></details>'+
   (carregando?'':quadroPrevidencia(serie,unidade,detalhe,prevAberto))+
   (conciliacao?'<details data-dl-rreo class="fp-nota-details"'+(rreoAberto?' open':'')+'><summary>Educação e Saúde · Conciliação com o RREO 14</summary><div data-dl-conciliacao></div></details>':'');
  const tabelaEl = host.querySelector('[data-dl-tabela] .fp-rl-tbl-wrap');
  if (tabelaEl) { tabelaEl.scrollLeft=posicao[0]; tabelaEl.scrollTop=posicao[1]; }
  const tabelaProjecaoEl=host.querySelector('[data-dl-projecao] .fp-rl-tbl-wrap');
  if (tabelaProjecaoEl && rolagemProjecao) {
   tabelaProjecaoEl.scrollLeft=rolagemProjecao.scrollLeft;
   tabelaProjecaoEl.scrollTop=rolagemProjecao.scrollTop;
  }
  const tabelaFb = host.querySelector('[data-dl-fundeb] .fp-rl-tbl-wrap');
  if (tabelaFb) { tabelaFb.scrollLeft=posicaoFb[0]; tabelaFb.scrollTop=posicaoFb[1]; }
  if (foco) [...host.querySelectorAll('[data-dl]')].find(b => b.dataset.dl === foco)?.focus({preventScroll:true});
  host.onclick = ev => {
   const b = ev.target.closest('button[data-dl]');
   if (!b || b.disabled) return;
   const acao = b.dataset.dl;
   if (estado.pendente || !dados.historico) return;
   if (acao==='reler') return atualizar(dados,true);
   if (acao==='2023' || (acao==='2019' && serie.longo)) inicio=Number(acao);
   exibir(host,dados,estado);
  };
  const quadro=host.querySelector('[data-dl-conciliacao]');
  const exibirQuadro=()=>{
   if (!quadro || !conciliacao) return;
   const pos=quadro.querySelector('.fp-rl-tbl-wrap')?.scrollLeft || 0;
   quadro.innerHTML=conciliacao.painel(serie,unidade);
   const scroller=quadro.querySelector('.fp-rl-tbl-wrap');
   if (scroller) scroller.scrollLeft=pos;
  };
  dados.aoExibir?.({serie,somente540,carregando,inicio,dicaConciliacao:conciliacao?.dica,
   atualizarTabela(visao) {
    const prev=host.querySelector('[data-dl-previdencia]');
    if (prev) prev.hidden=false;
    if (quadro && conciliacao) {
     if (!quadro.innerHTML) exibirQuadro();
     completar(()=>host.querySelector('[data-dl-conciliacao]')===quadro && !host.hidden,exibirQuadro);
    }
    const conteudo = host.querySelector('[data-dl-tabela]');
    if (!conteudo || conteudo.dataset.dlTabela===visao) return;
    conteudo.innerHTML=tabelaAnual(serie,unidade,visao);
    conteudo.dataset.dlTabela=visao;
   }
  });
 }

 async function atualizar(dados,forcar=false) {
  const host = document.getElementById('fpRlDespesas');
  if (!host) return;
  const req = ++sequencia;
  const codigo = Number(dados.codigo);
  if (codigoAtual !== codigo) { codigoAtual=codigo; inicio=2023; }
  const tabela = dados.tabelaSerie ?? 'msc_livres_serie';
  host.hidden = dados.semCobertura || !/^[1-9][0-9]{6}$/.test(String(codigo)) || !dados.consultar;
  if (host.hidden) { host.innerHTML=''; host.onclick=null; return; }
  const chave = tabela+'/'+codigo+(dados.somente540===true?'/540':'');
  // A leitura geral do Fundeb abrange outras fontes. Renovar o recorte
  // inteiro para que as receitas e os empenhos usem a mesma versão da MSC.
  if (forcar && dados.somente540===true) {
   cache.delete(chave);
   return dados.atualizar540?.();
  }
  if (!cache.has(chave)) cache.set(chave,{linhas:[],carregado:false,pendente:null,erro:false});
  const estado = cache.get(chave);
  if (dados.historico != null && !estado.pendente && (forcar || !estado.carregado)) {
   const realizados = new Set(dados.historico.filter(r=>Number(r.cod_ibge)===codigo).map(r=>Number(r.ano)));
   const anosConsulta = anos(2019,2026).filter(a=>a<2023 || a===2026 || !realizados.has(a)).join(',');
   estado.pendente = Promise.resolve()
    .then(() => dados.consultar(tabela,campos,'cod_ibge=eq.'+codigo+'&ano=in.('+anosConsulta+')&order=ano.asc'))
    .then(linhas => {
     if (!Array.isArray(linhas)) throw Error('Série municipal inválida');
     estado.linhas=linhas;
     estado.erro=false;
    })
    .catch(() => { estado.erro=true; })
    .finally(() => { estado.pendente=null; estado.carregado=true; });
  }
  if (forcar && (dados.relerHistorico || dados.relerFundeb || dados.relerRitmo || dados.relerFuncao09)) {
   const releituras = Promise.allSettled([
    Promise.resolve().then(()=>dados.relerHistorico ? dados.relerHistorico() : dados.historico),
    Promise.resolve().then(()=>dados.relerFundeb ? dados.relerFundeb() : dados.fundebPorAno),
    Promise.resolve().then(()=>dados.relerRitmo ? dados.relerRitmo() : dados.ritmo),
    Promise.resolve().then(()=>dados.relerFuncao09 ? dados.relerFuncao09() : dados.funcao09)
   ]);
   exibir(host,dados,estado);
   const [hist,fb,ritmo,prev] = await releituras;
   if (req !== sequencia) return;
   if (dados.relerFuncao09) dados = {...dados,funcao09:prev.value,erroFuncao09:prev.status==='rejected'};
   if (dados.relerRitmo) dados = {...dados,ritmo:ritmo.value || [],erroRitmo:ritmo.status==='rejected'};
   if (dados.relerHistorico) dados = hist.status==='fulfilled' ? {...dados,historico:hist.value,erroHistorico:false} : {...dados,erroHistorico:true};
   if (dados.relerFundeb) dados = fb.status==='fulfilled' ? {...dados,fundebPorAno:fb.value,erroFundeb:false}
    : {...dados,fundebPorAno:{},erroFundeb:fb.reason?.code==='SESSAO_FUNDEB' ? 'sessao' : true};
  }
  exibir(host,dados,estado);
  if (estado.pendente) {
   await estado.pendente;
   if (req === sequencia) exibir(host,dados,estado);
  }
 }

 window.HFPrevidenciaMSC={normalizar};
 window.HFDespesasLivres={atualizar};
})(window);
