/* ============================================================================
 * Observatório IBS · js/trilha.js (v216 · consolidado)
 * Unifica os 3 módulos da Trilha da Reforma na ordem exata de boot:
 *   1. preferencias-trilha.js (window.hfPreferenciasTrilha)
 *   2. compilados.js          (window.hfCompilados)
 *   3. trilha.js              (window.hfTrilha)
 * ============================================================================ */

/* --- [preferencias-trilha.js] --- */
// Uma simulação e um rascunho por conta e município, apenas neste navegador.
// O carregamento de uma etapa nunca substitui o cenário em uso.
(() => {
 'use strict';
 const projecao=()=>window.hfProjApi;
 const fiscal=()=>window.__HF_MODS__?.recursosLivres;
 let pendente=null;

 function contexto(){
 const acesso=window.hfAccessControl, api=window.SupabaseIBS;
 if (!window.__PAINEL_IBS_PRONTO__ || !acesso?.acessoValidado?.() ||
 !acesso.podeVerAba('diagnosticoMunicipal')) return null;
 const codigo=projecao()?.codigoMunicipioAtivo?.();
 if (!Number.isSafeInteger(codigo) || !/^[1-9]\d{6}$/.test(String(codigo))) return null;
 let conta;
 if (api?.isLocalMode?.()){
 if (!acesso.isAdmin() || !['http:','https:'].includes(location.protocol) ||
 !['localhost','127.0.0.1','[::1]'].includes(location.hostname)) return null;
 conta='local';
 } else {
 const uid=api?.getSession?.()?.user?.id;
 if (typeof uid!=='string' || !uid || window.__HF_USER_ATUAL__?.auth_user_id!==uid) return null;
 conta='uid-'+encodeURIComponent(uid);
 }
 return {codigo,chave:'hf:trilha:v1:'+conta+':'+codigo,fiscal:acesso.podeVerAba('equilibrioFiscal')};
 }

 // Adaptador único de leitura e gravação. Guarda somente entradas da simulação,
 // com uma chave distinta para o texto livre do diagnóstico.
 const armazenamento={
 ler(ctx,tipo){
 const chave=ctx.chave+':'+tipo;
 const texto=localStorage.getItem(chave);
 if (texto===null) return null;
 const item=JSON.parse(texto);
 if (item?.chave!==chave || !item.dados) throw new Error('Registro incompatível');
 return item.dados;
 },
 salvar(ctx,tipo,dados){
 const chave=ctx.chave+':'+tipo;
 localStorage.setItem(chave,JSON.stringify({chave,dados}));
 }
 };

 function taxasAtuais(ctx){
 if (!ctx.fiscal) return [];
 if (!fiscal()) return pendente?.chave===ctx.chave ? pendente.taxas : [];
 return JSON.parse(fiscal().assinaturaTaxas() || '[]');
 }

 function definirTaxas(ctx,taxas){
 if (!ctx.fiscal) return true;
 if (fiscal()) return fiscal().restaurarTaxasTrilha(ctx.codigo,taxas);
 // O módulo fiscal é carregado sob demanda. Só a restauração explícita
 // pode deixar taxas pendentes para sua primeira consulta.
 pendente=taxas.length ? {chave:ctx.chave,taxas} : null;
 return true;
 }

 function iniciarTaxas(){
 if (!pendente) return;
 const espera=pendente;
 pendente=null;
 const ctx=contexto();
 if (ctx?.chave===espera.chave && ctx.fiscal) definirTaxas(ctx,espera.taxas);
 }
 document.getElementById('reset')?.addEventListener('click',()=>{pendente=null;});

 function valida(item){
 return item && typeof item.atualizadoEm==='string' && Number.isFinite(Date.parse(item.atualizadoEm)) &&
 projecao().premissasTrilhaValidas(item.premissas) &&
 Array.isArray(item.taxas) && item.taxas.length<=14 &&
 item.taxas.every(par=>Array.isArray(par) && par.length===2 && typeof par[0]==='string' &&
 /^(?:\d{8}|gnd(?:31|33|44|Outros))$/.test(par[0]) && Number.isFinite(par[1]) &&
 par[1]>=-1 && Number.isFinite((1+par[1])**14)) &&
 new Set(item.taxas.map(par=>par[0])).size===item.taxas.length;
 }

 function executar(acao){
 const resultado={acao,ok:false,disponivel:false,salva:false,codigo:null,atualizadoEm:null,categoria:null};
 const responder=(mensagem,ok=false)=>({...resultado,mensagem,ok});
 const registrar=item=>Object.assign(resultado,{
 salva:true,atualizadoEm:item.atualizadoEm,categoria:item.premissas.categoria
 });
 try {
 const ctx=contexto();
 if (!ctx) return responder('Aguarde a confirmação do acesso e do município.');
 resultado.codigo=ctx.codigo;
 resultado.disponivel=true;
 let salva;
 try {
 salva=armazenamento.ler(ctx,'simulacao');
 if (salva && !valida(salva)) throw new Error('Simulação incompatível');
 if (salva) registrar(salva);
 } catch (erro){
 if (erro.name==='SecurityError') throw erro;
 if (acao!=='salvar') return responder('A simulação salva é inválida ou incompatível. Salve novamente.');
 }
 if (acao==='estado') return responder(salva ? 'Simulação salva neste navegador.' :
 'Nenhuma simulação salva para este município neste navegador.',true);
 if (acao==='salvar'){
 if ((ctx.fiscal && document.querySelector('#hfPremTaxasGrid input:invalid')) ||
 !projecao().aplicarPremissas()) return responder('Revise as premissas antes de salvar.');
 const item={atualizadoEm:new Date().toISOString(),premissas:projecao().lerPremissasTrilha(),taxas:taxasAtuais(ctx)};
 if (!valida(item)) return responder('Revise as premissas antes de salvar.');
 if (contexto()?.chave!==ctx.chave) return responder('O município ou a conta mudou. Tente novamente.');
 armazenamento.salvar(ctx,'simulacao',item);
 registrar(item);
 return responder('Simulação salva neste navegador.',true);
 }
 if (!salva) return responder('Nenhuma simulação salva para este município neste navegador.');
 const anteriores=taxasAtuais(ctx);
 if (!definirTaxas(ctx,salva.taxas)) return responder('Taxas incompatíveis com a simulação atual.');
 let restaurada=false;
 try {
 restaurada=projecao().restaurarPremissasTrilha(salva.premissas);
 } finally {
 if (!restaurada) definirTaxas(ctx,anteriores);
 }
 if (!restaurada) return responder('Não foi possível aplicar as premissas salvas.');
 return responder(!ctx.fiscal && salva.taxas.length ?
 'Premissas restauradas sem as taxas de Equilíbrio Fiscal, restritas pelo perfil.' :
 'Simulação restaurada para este município.',true);
 } catch (erro){
 if (erro.name==='SecurityError') resultado.disponivel=false;
 return responder(erro.name==='QuotaExceededError' ? 'Sem espaço no navegador para salvar a simulação.' :
 'Não foi possível acessar a simulação neste navegador.');
 }
 }

 function notificar(acao){
 const detail=executar(acao);
 window.dispatchEvent(new CustomEvent('hf:preferencias-trilha',{detail}));
 return detail;
 }

 function rascunho(dados){
 const campos=['analise','medidas','conclusao'];
 if (!campos.every(c=>typeof dados?.[c]==='string' && dados[c].length<=5000)) return null;
 return Object.fromEntries(campos.map(c=>[c,dados[c]]));
 }
 window.hfPreferenciasTrilha={
 estado:()=>executar('estado'),
 salvar:()=>notificar('salvar'),
 restaurar:()=>notificar('restaurar'),
 iniciarTaxas,
 lerRascunho(){
 try {
 const ctx=contexto();
 return ctx?.fiscal ? rascunho(armazenamento.ler(ctx,'diagnostico')) : null;
 } catch { return null; }
 },
 salvarRascunho(dados){
 try {
 const ctx=contexto(),texto=rascunho(dados);
 if (!ctx?.fiscal || !texto) return false;
 armazenamento.salvar(ctx,'diagnostico',texto);
 return true;
 } catch { return false; }
 }
 };
})();

/* --- [compilados.js] --- */
// Planilhas da trilha. Lê o cenário em memória e as séries já recebidas do
// Supabase, antes de qualquer preenchimento de lacunas pelas abas de evolução.
(() => {
 'use strict';

 const estado = new WeakMap();
 const marcos = new Set([2019, 2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033, 2040, 2050, 2070, 2078, 2097, 2100]);
 const historico = Array.from({length: 11}, (_, i) => 2015 + i);
 const decimal = new Intl.NumberFormat('pt-BR', {minimumFractionDigits: 2, maximumFractionDigits: 2});
 const inteiro = new Intl.NumberFormat('pt-BR', {maximumFractionDigits: 0});
 const numero = v => typeof v === 'string' && v.trim() ? Number(v) : v;
 const valor = n => Number.isFinite(n) ? decimal.format(n === 0 ? 0 : n) : '—';
 const habitantes = n => Number.isFinite(n) && n > 0 ? inteiro.format(n) : '—';
 const percentual = n => Number.isFinite(n) ? valor(100 * n) + '%' : '—';

 function elemento(tag, classe, texto) {
 const el = document.createElement(tag);
 if (classe) el.className = classe;
 if (texto != null) el.textContent = texto;
 return el;
 }

 function botao(texto, classe, acao) {
 const btn = elemento('button', classe, texto);
 btn.type = 'button';
 if (acao) btn.addEventListener('click', acao);
 return btn;
 }

 function permite(id) {
 const acesso = window.hfAccessControl;
 return acesso?.acessoValidado?.() === true && acesso.podeVerAba?.(id) === true;
 }

 function tabela(painel, titulo, unidade, colunas, linhas, nota) {
 const bloco = elemento('div', 'hfc-folha');
 bloco.append(elemento('h3', '', titulo), elemento('p', 'hfc-unidade', unidade));
 const quadro = elemento('div', 'hfc-rolagem');
 quadro.tabIndex = 0;
 quadro.setAttribute('role', 'region');
 quadro.setAttribute('aria-label', titulo);
 const grade = elemento('table');
 grade.setAttribute('aria-label', titulo + ' · ' + unidade);
 const cab = elemento('thead'), corpo = elemento('tbody'), tr = elemento('tr');
 for (const rotulo of colunas) {
 const th = elemento('th', '', rotulo);
 th.scope = 'col';
 tr.append(th);
 }
 cab.append(tr);
 for (const [ano, ...dados] of linhas) {
 const linha = elemento('tr'), th = elemento('th', '', ano);
 th.scope = 'row';
 linha.append(th);
 for (const dado of dados) linha.append(elemento('td', dado === '—' ? 'hfc-vazio' : '', dado));
 corpo.append(linha);
 }
 grade.append(cab, corpo);
 quadro.append(grade);
 bloco.append(quadro, elemento('p', 'hfc-nota', nota + ' O traço indica valor indisponível ou não aplicável.'));
 painel.append(bloco);
 }

 const camposReforma = [
 ['issIcms', 'iss', 'ISS'],
 ['issIcms', 'icms', 'Cota bruta do ICMS'],
 ['transicaoReceita', 'hist', 'Fundo de Transição'],
 ['ibsMunicipal', 'ibsMunicipal', 'IBS municipal'],
 ['cotaIbsEstadual', 'cotaEstadual', 'Cota do IBS estadual'],
 ['fila', 'pay', 'Seguro-receita'],
 ['projecao', 'bruto', 'Total bruto'],
 ['projecao', 'liquido', 'Total líquido']
 ];

 function reforma(painel, campos, completa) {
 const locais = window.SupabaseIBS?.isLocalMode?.() === true;
 const comLegado = campos.some(([aba]) => aba === 'projecao' || aba === 'issIcms');
 const inicio = comLegado ? (locais ? 2026 : 2015) : 2027;
 const linhas = model.annual.filter(r => r.y >= inicio && (completa || marcos.has(r.y)))
 .map(r => [r.y, r.situacao || '—', ...campos.map(([, campo]) => valor(r[campo]))]);
 const unidade = model.cenario.modo === 'nominal' ? 'R$ milhões nominais' : 'R$ milhões a preços de dezembro de 2026';
 const nota = campos.some(([aba]) => aba === 'projecao')
 ? 'Os totais abrangem ISS, cota do ICMS e parcelas do IBS. O líquido desconta o custeio do CGIBS e a retenção do Fundeb.'
 : 'A planilha mostra as parcelas disponíveis no seu perfil.';
 tabela(painel, 'Receitas da reforma tributária', unidade + (locais ? ' · Simulação local' : ''),
 ['Ano', 'Situação', ...campos.map(([, , titulo]) => titulo)], linhas, nota);
 }

 function demografia(painel, completa) {
 const linhas = [];
 if (typeof populacaoAnual !== 'undefined' && populacaoAnual) {
 for (const [ano, pop] of populacaoAnual) {
 if (!completa && !marcos.has(ano)) continue;
 const {popItajai: mun, popSC: uf, popBrasil: br, taxaItajai: taxa} = pop || {};
 linhas.push([ano, ano <= 2026 ? 'Estimativa' : ano <= 2070 ? 'Projeção' : 'Extrapolação',
 habitantes(mun), percentual(taxa), habitantes(uf), percentual(mun > 0 && uf > 0 ? mun / uf : null), habitantes(br)]);
 }
 }
 const nota = model.cenario.categoria === 'base'
 ? 'A população varia nesta série demográfica. A participação municipal na população estadual permanece fixa no nível de 2026.'
 : 'A variação municipal compara cada ano com o imediatamente anterior, inclusive no resumo.';
 tabela(painel, 'População e participação na UF', 'Habitantes · Série demográfica do simulador',
 ['Ano', 'Situação', 'Município', 'Variação anual', 'UF', 'Município / UF', 'Brasil'], linhas, nota);
 }

 const series = {
 evolucaoReceita: {
 titulo: 'Receitas correntes e de capital', etapa: 'receitas', grupo: 'estrutura',
 campos: ['tributaria_propria', 'transferencias_correntes', 'outras_correntes', 'receita_corrente_total', 'receitas_capital'],
 colunas: ['Tributária própria', 'Transferências correntes', 'Outras correntes', 'Receita corrente total', 'Receitas de capital'],
 nota: 'Os totais históricos incluem tributos da reforma. As projeções das demais receitas serão integradas após a abertura por rubrica.'
 },
 evolucaoDespesa: {
 titulo: 'Despesas liquidadas por natureza', etapa: 'equilibrio', grupo: 'natureza_gnd',
 campos: ['pessoal_3_1', 'custeio_3_3', 'investimentos_4_4', 'despesa_liquidada_total'],
 colunas: ['3.1 · Pessoal e encargos', '3.3 · Outras correntes', '4.4 · Investimentos', 'Total liquidado'],
 nota: 'O total abrange todos os grupos de natureza da despesa, inclusive os que não aparecem em colunas próprias.'
 },
 equilibrioFiscal: {
 titulo: 'Despesa com pessoal do Executivo', etapa: 'equilibrio',
 colunas: ['DTP do Executivo', 'RCL ajustada', 'DTP / RCL ajustada'],
 nota: 'O percentual divide a despesa total com pessoal do Executivo pela receita corrente líquida ajustada para o limite de pessoal.'
 }
 };

 async function seriesHistoricas(painel, abas) {
 const api = window.SupabaseIBS;
 const local = api?.isLocalMode?.() === true;
 const codigo = municipio.codigo;
 const lidas = new Map(abas.map(aba => [aba, local ? null : api?.lerSerieCompilada?.(aba, codigo)]));
 const faltam = abas.filter(aba => !local && !lidas.get(aba));
 if (faltam.length && api?.carregarSerieCompilada) {
 const status = elemento('p', 'hfc-nota', 'Consultando o histórico do município no Supabase…');
 status.setAttribute('role', 'status');
 painel.append(status);
 const respostas = await Promise.allSettled(faltam.map(aba => api.carregarSerieCompilada(aba, codigo)));
 if (painel.isConnected === false || codigo !== municipio.codigo || !abas.every(permite)) return;
 respostas.forEach((r, i) => {
 if (r.status === 'fulfilled') lidas.set(faltam[i], r.value);
 });
 status.remove();
 }
 const ausentes = [];
 for (const aba of abas) {
 const dados = lidas.get(aba);
 if (!dados) ausentes.push(series[aba]);
 else serieHistorica(painel, aba, dados);
 }
 if (ausentes.length) {
 const etapa = ausentes[0].etapa;
 const aviso = elemento('div', 'hfc-aviso');
 aviso.append(elemento('h3', '', 'Histórico do Siconfi · 2015–2025'));
 for (const s of ausentes) aviso.append(elemento('p', '', s.titulo + ' · ' + s.colunas.join(', ')));
 aviso.append(elemento('p', '', local
 ? 'Para consultar esse histórico, use a versão conectada ao Supabase.'
 : 'Não foi possível obter as séries indicadas para este município. Os valores ausentes permanecem em aberto.'));
 if (!local && api?.lerSerieCompilada) {
 const abrir = botao(etapa === 'receitas' ? 'Abrir Demais Receitas' : 'Abrir Equilíbrio Fiscal', 'hfc-abrir');
 abrir.setAttribute('data-trilha-etapa', etapa);
 aviso.append(abrir);
 }
 painel.append(aviso);
 }
 }

 function serieHistorica(painel, aba, dados) {
 const s = series[aba];
 const unid = String(dados.unidade || '').toLowerCase().trim();
 const divisor = ['reais', 'brl', 'r$'].includes(unid) ? 1e6 : ['milhoes', 'milhões', 'mi'].includes(unid) ? 1 : null;
 const anos = Array.isArray(dados.anos) ? dados.anos.map(Number) : [];
 const linhas = historico.map((ano, i) => {
 if (aba === 'equilibrioFiscal') {
 // fp_nacional guarda [fonte, DTP do Executivo, RCL ajustada] em reais desde 2015.
 const dtp = numero(dados[i]?.[1]), rcl = numero(dados[i]?.[2]);
 return [ano, valor(Number.isFinite(dtp) ? dtp / 1e6 : null), valor(Number.isFinite(rcl) ? rcl / 1e6 : null),
 percentual(Number.isFinite(dtp) && Number.isFinite(rcl) && rcl > 0 ? dtp / rcl : null)];
 }
 const pos = anos.indexOf(ano);
 return [ano, ...s.campos.map(chave => {
 const serie = dados[s.grupo]?.[chave];
 const n = Array.isArray(serie) && pos >= 0 ? numero(serie[pos]) : null;
 return valor(divisor && Number.isFinite(n) ? n / divisor : null);
 })];
 });
 const nota = s.grupo && !divisor ? 'A série recebida não informa uma unidade monetária reconhecida.' : s.nota;
 tabela(painel, s.titulo, 'R$ milhões nominais · Siconfi · 2015–2025', ['Ano', ...s.colunas], linhas, nota);
 }

 function temas() {
 const campos = camposReforma.filter(([aba]) => permite(aba));
 const opcoes = [];
 if (campos.length) opcoes.push(['ibs', 'Reforma tributária']);
 if (permite('evolucaoReceita')) opcoes.push(['receitas', 'Receitas']);
 const fiscais = ['evolucaoDespesa', 'equilibrioFiscal'].filter(permite);
 if (fiscais.length) opcoes.push(['equilibrio', fiscais.length === 2 ? 'Despesas e pessoal' : fiscais[0] === 'evolucaoDespesa' ? 'Despesas' : 'Pessoal']);
 if (permite('demografia')) opcoes.push(['demografia', 'Demografia']);
 return {opcoes, campos, fiscais};
 }

 function renderizar(host, tema) {
 host.replaceChildren();
 const {opcoes, campos, fiscais} = temas();
 if (!opcoes.length) return;
 if (typeof model === 'undefined' || !model?.cenario || !Array.isArray(model.annual) ||
 typeof municipio === 'undefined' || !municipio?.codigo || String(model.city?.code) !== String(municipio.codigo)) {
 host.append(elemento('p', 'hfc-nota', 'Aguardando o cálculo do município selecionado…'));
 return;
 }
 const atual = estado.get(host) || {completa: false};
 if (tema && opcoes.some(([id]) => id === tema)) atual.aba = tema;
 if (!opcoes.some(([id]) => id === atual.aba)) atual.aba = opcoes[0][0];
 window.hfTrilha?.marcarPlanilha(atual.aba);
 estado.set(host, atual);
 const painel = elemento('div', 'hfc-painel'), barra = elemento('div', 'hfc-barra');
 const grupo = elemento('div', 'hfc-seletor');
 grupo.setAttribute('role', 'group');
 grupo.setAttribute('aria-label', 'Planilhas por tema');
 for (const [id, nome] of opcoes) {
 const btn = botao(nome, 'hfc-opcao', () => {
 atual.aba = id;
 renderizar(host);
 host.querySelector('.hfc-opcao[aria-pressed="true"]')?.focus({preventScroll: true});
 });
 btn.setAttribute('aria-pressed', String(atual.aba === id));
 grupo.append(btn);
 }
 barra.append(grupo);
 if (['ibs', 'demografia'].includes(atual.aba)) {
 const trocar = botao(atual.completa ? 'Ver anos-chave' : 'Ver todos os anos', 'hfc-periodo', () => {
 atual.completa = !atual.completa;
 renderizar(host);
 host.querySelector('.hfc-periodo')?.focus({preventScroll: true});
 });
 barra.append(trocar);
 }
 painel.append(barra);
 if (atual.aba === 'ibs') reforma(painel, campos, atual.completa);
 if (atual.aba === 'receitas') seriesHistoricas(painel, ['evolucaoReceita']);
 if (atual.aba === 'equilibrio') seriesHistoricas(painel, fiscais);
 if (atual.aba === 'demografia') demografia(painel, atual.completa);
 host.append(painel);
 }

 window.hfCompilados = {renderizar, opcoes: () => temas().opcoes};
})();

/* --- [trilha.js] --- */
/* A trilha organiza os capítulos do painel. O motor, o município e as
 permissões de cada capítulo continuam sendo os do painel completo. */
(function () {
 "use strict";

 const etapas = [
 { id: "demografia", titulo: "A demografia e o consumo", quebraApos: 2,
 descricao: "Veja como a população e o consumo das famílias influenciam a projeção do IBS.",
 abas: ["demografia"],
 desenho: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M16 4a4 4 0 0 1 0 8m2 2a5 5 0 0 1 4 5v2"/>' },
 { id: "ibs", titulo: "Projete o IBS",
 descricao: "Simule a transição do ISS e do ICMS para o IBS.",
 abas: ["issIcms", "ibsMunicipal", "cotaIbsEstadual", "transicaoReceita", "fila", "projecao"],
 desenho: '<path d="M3 3v18h18M6 15l5-5 4 3 6-8m-6 0h6v6"/>' },
 { id: "receitas", titulo: "Calcule as demais Receitas", quebraApos: 2,
 descricao: "Consulte tributos próprios e transferências.",
 abas: ["evolucaoReceita"],
 desenho: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8v3H8zM8 13h1m3 0h.1M8 17h1m3 0h.1M16 13v4"/>' },
 { id: "equilibrio", titulo: "Equilíbrio Fiscal", quebraApos: 1,
 descricao: "Compare receitas, despesas e limites fiscais.",
 abas: ["evolucaoDespesa", "equilibrioFiscal"],
 desenho: '<path d="M12 3v18m-5 0h10M2 7l10-2 10 2M5 7l-4 8a5 5 0 0 0 8 0L5 7Zm14 0-4 8a5 5 0 0 0 8 0l-4-8ZM2 15h6m8 0h6"/>' },
 { id: "dados", titulo: "Dados compilados", quebraApos: 1,
 descricao: "Confira os resultados da simulação em planilhas.",
 fontes: ["projecao", "issIcms", "transicaoReceita", "ibsMunicipal", "cotaIbsEstadual", "fila",
 "evolucaoReceita", "evolucaoDespesa", "equilibrioFiscal", "demografia"],
 desenho: '<rect x="2" y="3" width="20" height="18" rx="2"/><path d="M2 9h20M2 15h20M9 9v12m6-12v12"/>' },
 { id: "diagnostico", titulo: "Diagnóstico Municipal", quebraApos: 1,
 descricao: "Redija a conclusão e proponha medidas de equilíbrio fiscal.",
 fontes: ["equilibrioFiscal"],
 desenhoBarra: '<path d="M13 22H5a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9l5 5v3m-6-8v6h6M7 10h4M7 14h2"/><circle cx="16" cy="16" r="4.3"/><path d="m19.3 19.2 3.2 3.2"/>',
 desenho: '<path d="M14 2H5a1 1 0 0 0-1 1v18a1 1 0 0 0 1 1h13a2 2 0 0 0 2-2V8l-6-6Zm0 0v6h6M8 12h8M8 16h5"/>' }
 ];
 const porId = id => etapas.find(etapa => etapa.id === id);
 const numero = etapa => String(etapas.indexOf(etapa) + 1).padStart(2, "0");
 const el = id => document.getElementById(id);
 const permite = id => window.hfAccessControl?.acessoValidado?.() === true &&
 window.hfAccessControl.podeVerAba(id) === true;
 const autorizacao = etapa => etapa.abas || etapa.fontes;
 const primeiraAba = etapa => autorizacao(etapa).find(permite);
 const seta = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>';
 const avanco = '<svg class="trilha-avanco" viewBox="0 0 12 14" aria-hidden="true" focusable="false">' +
 '<path d="m1 2.5 4.3 4.5L1 11.5" opacity=".48"/><path d="m6 2.5 4.3 4.5L6 11.5"/></svg>';
 const grupos = new Map();
 const submenu = etapa => el("hfSub-" + etapa.id);
 let destinoPendente = null;
 let ativa = null;
 let codigoAlvo = null;
 let ultimoModelo = null;
 let documentoAtual = null;
 let ultimaPermissao = "";
 const rascunhos = new Map();

 const EM_UF = {
 AC: "no Acre", AL: "em Alagoas", AP: "no Amapá", AM: "no Amazonas", BA: "na Bahia", CE: "no Ceará",
 DF: "no Distrito Federal", ES: "no Espírito Santo", GO: "em Goiás", MA: "no Maranhão",
 MT: "em Mato Grosso", MS: "em Mato Grosso do Sul", MG: "em Minas Gerais", PA: "no Pará",
 PB: "na Paraíba", PR: "no Paraná", PE: "em Pernambuco", PI: "no Piauí", RJ: "no Rio de Janeiro",
 RN: "no Rio Grande do Norte", RS: "no Rio Grande do Sul", RO: "em Rondônia", RR: "em Roraima",
 SC: "em Santa Catarina", SP: "em São Paulo", SE: "em Sergipe", TO: "no Tocantins"
 };
 const DO_UF = {
 AC: "do Acre", AL: "de Alagoas", AP: "do Amapá", AM: "do Amazonas", BA: "da Bahia", CE: "do Ceará",
 DF: "do Distrito Federal", ES: "do Espírito Santo", GO: "de Goiás", MA: "do Maranhão",
 MT: "de Mato Grosso", MS: "de Mato Grosso do Sul", MG: "de Minas Gerais", PA: "do Pará",
 PB: "da Paraíba", PR: "do Paraná", PE: "de Pernambuco", PI: "do Piauí", RJ: "do Rio de Janeiro",
 RN: "do Rio Grande do Norte", RS: "do Rio Grande do Sul", RO: "de Rondônia", RR: "de Roraima",
 SC: "de Santa Catarina", SP: "de São Paulo", SE: "de Sergipe", TO: "do Tocantins"
 };
 const cacheSeriePop = new Map();
 let alinhamentoAgendado = false;

 function escHtml(s) {
 return String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
 }

 function fmtNum(v, casas = 0) {
 if (!Number.isFinite(v)) return "—";
 return v.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
 }

 function parseBrNum(txt) {
 const limpo = String(txt || "").replace(/[^\d,.-]/g, "").replace(/\.(?=\d{3}(?:\D|$))/g, "").replace(",", ".");
 const n = Number(limpo);
 return Number.isFinite(n) ? n : null;
 }

 function contextoCidadeAtiva() {
 const selMun = el("municipioConsulta");
 const selUf = el("ufConsulta");
 const codigo = selMun?.value || String(window.municipio?.codigo || "");
 const nome = selMun?.options?.[selMun.selectedIndex]?.textContent?.trim() || window.municipio?.nome || "o município";
 const uf = selUf?.value || window.municipio?.uf || "SC";
 return {
 codigo,
 nome,
 uf,
 emUf: EM_UF[uf] || ("em " + uf),
 doUf: DO_UF[uf] || ("de " + uf)
 };
 }

 function lerSeriePopDaTabela() {
 const tbody = el("hfExpMarcosBody");
 if (!tbody) return null;
 const rows = Array.from(tbody.querySelectorAll("tr[data-exp-row-ano]"));
 if (!rows.length) return null;
 const mapa = new Map();
 for (const tr of rows) {
 const ano = Number(tr.dataset.expRowAno);
 const tds = tr.querySelectorAll("td");
 if (!Number.isFinite(ano) || tds.length < 4) continue;
 const pop = parseBrNum(tds[1].textContent);
 const shareUF = parseBrNum(tds[2].textContent);
 const shareBR = parseBrNum(tds[3].textContent);
 if (pop && pop > 0) mapa.set(ano, { y: ano, pop, shareUF, shareBR });
 }
 return mapa.size ? mapa : null;
 }

 function obterSeriePopAtual(codigo) {
 const daTabela = lerSeriePopDaTabela();
 const ehSerieCompleta = daTabela && (daTabela.has(2030) || daTabela.has(1970) || daTabela.has(2010));
 if (ehSerieCompleta && codigo) {
 cacheSeriePop.set(codigo, daTabela);
 return daTabela;
 }
 if (codigo && cacheSeriePop.has(codigo)) return cacheSeriePop.get(codigo);
 if (daTabela) return daTabela;
 if (typeof window.populacaoAnual !== "undefined" && window.populacaoAnual instanceof Map && window.populacaoAnual.size) {
 const mapa = new Map();
 for (const ano of [2024, 2025, 2026, 2030, 2040, 2050, 2060, 2070]) {
 const p = window.populacaoAnual.get(ano);
 if (p?.popItajai > 0) {
 mapa.set(ano, {
 y: ano,
 pop: p.popItajai,
 shareUF: p.popSC > 0 ? (100 * p.popItajai / p.popSC) : null,
 shareBR: p.popBrasil > 0 ? (100 * p.popItajai / p.popBrasil) : null
 });
 }
 }
 if (mapa.size) return mapa;
 }
 return null;
 }

 function atualizarTextoProjecao(ctx, serieMap) {
 const host = el("demProjecaoIntro");
 if (!host) return;
 const p26 = serieMap?.get(2026);
 const p22 = serieMap?.get(2022);
 const pop26 = p26?.pop || window.populacaoAnual?.get(2026)?.popItajai || Number(window.municipio?.pop2026) || null;
 const shareUF26 = p26?.shareUF ?? (pop26 && window.populacaoAnual?.get(2026)?.popSC > 0 ? 100 * pop26 / window.populacaoAnual.get(2026).popSC : null);
 const popUF26 = (pop26 && shareUF26 > 0) ? (pop26 / (shareUF26 / 100)) : (window.populacaoAnual?.get(2026)?.popSC || null);

 let abertura2026;
 if (pop26) {
 const trechoUF = (shareUF26 != null && popUF26)
 ? (" — o equivalente a <strong>" + fmtNum(shareUF26, 2) + "%</strong> dos cerca de " + fmtNum(Math.round(popUF26), 0) + " moradores " + escHtml(ctx.doUf))
 : (" " + escHtml(ctx.emUf));
 const trecho22 = (p22?.pop > 0)
 ? (" (frente aos " + fmtNum(Math.round(p22.pop), 0) + " contabilizados no Censo de 2022)")
 : "";
 abertura2026 = "Em 2026, a estimativa oficial do IBGE aponta uma população de <strong>" + fmtNum(Math.round(pop26), 0) +
 " habitantes</strong> em <strong>" + escHtml(ctx.nome) + "</strong>" + trecho22 + trechoUF +
 ". A partir desse retrato de 2026 e da estrutura detalhada por idade e sexo levantada pelo IBGE no Censo Demográfico, o gráfico abaixo projeta a evolução populacional do município até 2070, permitindo acompanhar tanto o número total de moradores quanto o peso relativo da cidade no estado e no Brasil.";
 } else {
 abertura2026 = "A projeção populacional de <strong>" + escHtml(ctx.nome) + "</strong> parte das estimativas oficiais do IBGE para 2026 e da estrutura detalhada por idade e sexo apurada no Censo Demográfico de 2022. A partir dessa fotografia inicial, o gráfico abaixo acompanha a trajetória da cidade até 2070, mostrando quantos moradores o município tende a ter e como evolui a sua fatia dentro " + escHtml(ctx.doUf) + " e do país.";
 }

 const explicacaoCriterios = "Para calcular a projeção da cidade com rigor técnico, o modelo aplica o <strong>método das componentes demográficas</strong> (envelhecendo cada geração um ano por vez) apoiado em quatro critérios principais: primeiro, a <strong>sobrevivência e a mortalidade</strong> seguem as tábuas oficiais do IBGE (Revisão 2024) para cada estado, com ajuste específico para a longevidade acima de 90 anos; segundo, os <strong>nascimentos</strong> combinam a tendência estadual de queda da fecundidade com o histórico recente do próprio município; terceiro, o <strong>saldo migratório</strong> incorpora o ritmo recente de atração ou saída de moradores observado pelo IBGE entre 2022 e 2026 em relação ao estado, concentrado nas idades jovens e adultas e suavizado gradualmente ao longo das décadas para evitar distorções de longo prazo; por fim, todos os municípios " + escHtml(ctx.doUf) + " são compatibilizados ano a ano para que a soma feche exatamente na projeção oficial estadual do IBGE.";

 host.innerHTML = "<p>" + abertura2026 + "</p><p>" + explicacaoCriterios + "</p>";
 }

 function atualizarTextoEvolucao(ctx, serieMap) {
 const host = el("demEvolucaoAnalise");
 if (!host) return;
 if (!serieMap || !serieMap.size) {
 host.innerHTML = "<p>A curva acima resume o caminho populacional do município ao longo de um século (1970–2070), unindo censos históricos e projeções demográficas. Para compreender o que sustenta ou freia essa linha, observe a pirâmide etária a seguir, que mostra como mudam as faixas de idade dentro da cidade.</p>";
 return;
 }

 const anosOrdenados = [...serieMap.keys()].sort((a, b) => a - b);
 const pIni = serieMap.get(anosOrdenados[0]);
 const p26 = serieMap.get(2026) || serieMap.get(anosOrdenados.find(a => a >= 2022) ?? anosOrdenados[0]);
 const p30 = serieMap.get(2030) || p26;
 const p40 = serieMap.get(2040) || p30;
 const p50 = serieMap.get(2050) || p40;
 const p60 = serieMap.get(2060) || p50;
 const p70 = serieMap.get(2070) || serieMap.get(anosOrdenados.at(-1));
 if (!p26 || !p70) return;

 const futuros = [p26, p30, p40, p50, p60, p70].filter(Boolean);
 let pico = futuros[0];
 for (const pt of futuros) {
 if (pt.pop > pico.pop) pico = pt;
 }

 const var26_40 = p26.pop > 0 ? 100 * (p40.pop / p26.pop - 1) : 0;
 const var26_70 = p26.pop > 0 ? 100 * (p70.pop / p26.pop - 1) : 0;
 const var50_70 = p50.pop > 0 ? 100 * (p70.pop / p50.pop - 1) : 0;
 const cagr26_40 = (p40.y > p26.y && p26.pop > 0) ? (Math.pow(p40.pop / p26.pop, 1 / (p40.y - p26.y)) - 1) * 100 : 0;
 const cagr50_70 = (p70.y > p50.y && p50.pop > 0) ? (Math.pow(p70.pop / p50.pop, 1 / (p70.y - p50.y)) - 1) * 100 : 0;

 const nome = "<strong>" + escHtml(ctx.nome) + "</strong>";
 const popIniTxt = pIni && pIni.y < 2026 ? (fmtNum(Math.round(pIni.pop), 0) + " habitantes em " + pIni.y) : "";
 const pop26Txt = "<strong>" + fmtNum(Math.round(p26.pop), 0) + " habitantes</strong>";
 const popPicoTxt = "<strong>" + fmtNum(Math.round(pico.pop), 0) + " moradores</strong>";
 const pop70Txt = "<strong>" + fmtNum(Math.round(p70.pop), 0) + " habitantes</strong>";
 const shareTxt = (p26.shareUF != null && p70.shareUF != null)
 ? (" (com a participação " + escHtml(ctx.emUf) + " passando de " + fmtNum(p26.shareUF, 2) + "% para " + fmtNum(p70.shareUF, 2) + "%)")
 : "";

 let p1 = "", p2 = "";

 // Cenário 1: Cresce fortemente, mas desacelera e tende a estabilizar no longo prazo
 if (var26_40 >= 7 || (var26_70 >= 12 && cagr50_70 < cagr26_40 * 0.75)) {
 const hist = popIniTxt ? ("Depois de saltar de " + popIniTxt + " para " + pop26Txt + " em 2026, ") : ("Partindo de " + pop26Txt + " em 2026, ");
 const picoDetalhe = pico.y < 2070 && p70.pop < pico.pop * 0.99
 ? ("alcançando o patamar mais alto por volta de " + pico.y + " (" + popPicoTxt + ") antes de se acomodar em " + pop70Txt + " em 2070")
 : ("chegando a cerca de " + pop70Txt + " em 2070, uma expansão acumulada de " + fmtNum(var26_70, 1) + "%");
 p1 = hist + nome + " mantém um ciclo de <strong>crescimento forte nas próximas décadas</strong>, impulsionado pela atratividade econômica e pela chegada de novos moradores, " + picoDetalhe + shareTxt + ". O traçado da curva, porém, mostra claramente que esse ritmo acelerado não é infinito: a partir da década de 2040, o avanço perde velocidade e tende à <strong>desaceleração e estabilização</strong>, acompanhando a queda na taxa de natalidade e a moderação gradual da migração.";
 p2 = "Essa perda de fôlego em uma cidade dinâmica não significa estagnação econômica, mas revela uma mudança profunda na idade de quem vive ali. Mesmo recebendo novos habitantes, nascem cada vez menos crianças enquanto gerações numerosas de adultos envelhecem. É justamente essa transformação interna que a <strong>pirâmide etária a seguir</strong> coloca em foco: ao avançar os anos no gráfico abaixo, nota-se a base infantil ficando mais estreita e o centro e o topo se alargando, mostrando como o perfil do consumidor local vai mudar junto com a desaceleração da curva.";
 }
 // Cenário 2: Crescimento moderado até um pico intermediário, seguido de recuo gradual
 else if (var26_40 >= 2 && pico.y >= 2030 && pico.y <= 2060 && p70.pop < pico.pop * 0.985) {
 p1 = "No gráfico acima, " + nome + " apresenta um movimento em duas etapas bem definidas: saindo de " + pop26Txt + " em 2026, a cidade ainda atravessa um período de <strong>crescimento moderado</strong> até atingir seu ponto máximo por volta de " + pico.y + ", com cerca de " + popPicoTxt + ". A partir desse marco, a curva vira suavemente para baixo e encerra 2070 próxima de " + pop70Txt + " (" + (var26_70 >= 0 ? "+" : "−") + fmtNum(Math.abs(var26_70), 1) + "% frente a 2026)" + shareTxt + ".";
 p2 = "Essa virada ocorre quando o número menor de nascimentos deixa de compensar o envelhecimento das gerações mais numerosas, mesmo em cidades com atividade econômica ativa. Para visualizar exatamente por que o crescimento alcança um teto e começa a ceder, basta conectar essa curva à <strong>pirâmide etária logo abaixo</strong>: ela mostra a passagem do formato mais jovem e largo na base para uma estrutura mais concentrada nas faixas adultas e idosas, com impacto direto sobre o consumo e o financiamento dos serviços públicos.";
 }
 // Cenário 3: População em redução que desacelera e tende a estabilizar (ou mantém recuo)
 else if (var26_40 <= -2.5 || var26_70 <= -8) {
 const estabiliza = Math.abs(cagr50_70) < Math.abs(cagr26_40) * 0.85 || Math.abs(var50_70) <= 6;
 const fimCurva = estabiliza
 ? "nas décadas finais, porém, o ritmo de perda se atenua e a curva tende a <strong>desacelerar e buscar estabilização</strong> em um patamar populacional menor"
 : "mantendo um ritmo de <strong>redução contínua</strong> ao longo de todo o período projetado";
 p1 = "A trajetória projetada indica que " + nome + " parte de " + pop26Txt + " em 2026 em movimento de <strong>redução populacional</strong>, recuando para cerca de " + pop70Txt + " em 2070 — uma queda acumulada de " + fmtNum(Math.abs(var26_70), 1) + "%" + shareTxt + ". Esse desenho costuma combinar menor número de filhos por família com a saída de jovens adultos para centros maiores; " + fimCurva + ".";
 p2 = "Do ponto de vista fiscal, acompanhar essa acomodação é fundamental porque a perda relativa de habitantes reduz o peso do município na parcela populacional do IBS estadual e altera a demanda do comércio local. A <strong>pirâmide etária a seguir</strong> ajuda a enxergar o mecanismo por trás dessa curva: o esvaziamento da base jovem e das faixas de início de carreira acelera o peso proporcional dos moradores acima de 60 e 65 anos, exigindo planejamento antecipado para adaptar receitas e serviços.";
 }
 // Cenário 4: População relativamente estável no curto/médio prazo que cai lentamente pelo envelhecimento
 else if (Math.abs(var26_40) < 3.5 && var26_70 < -1.5) {
 p1 = "O comportamento de " + nome + " no gráfico acima ilustra o cenário de uma cidade que permanece <strong>relativamente estável no curto e médio prazo</strong> — oscilando perto dos " + pop26Txt + " de 2026 ao longo das próximas duas décadas —, mas que passa a registrar uma <strong>queda lenta e gradual no longo prazo</strong>, chegando a " + pop70Txt + " em 2070 (recuo de " + fmtNum(Math.abs(var26_70), 1) + "%)" + shareTxt + ". Trata-se de uma transição suave, sem rupturas bruscas, guiada sobretudo pelo envelhecimento da população.";
 p2 = "Mesmo quando o município consegue reter seus moradores sem fortes perdas migratórias, famílias menores fazem com que, com o passar dos anos, o número de óbitos supere lentamente o de nascimentos. Essa explicação fica evidente ao ligar o gráfico de evolução à <strong>pirâmide etária logo abaixo</strong>: enquanto o total de habitantes recua devagar, a composição interna se transforma de maneira intensa, deslocando o peso da cidade das crianças e jovens para as faixas mais maduras.";
 }
 // Cenário 5: Crescimento leve / estabilidade prolongada
 else {
 const qual = var26_70 > 3 ? "<strong>crescimento moderado e sustentado</strong>" : "<strong>estabilidade prolongada</strong>";
 p1 = "Ao longo do horizonte de 2026 a 2070, " + nome + " apresenta um perfil de " + qual + ", passando de " + pop26Txt + " em 2026 para cerca de " + pop70Txt + " em 2070 (" + (var26_70 >= 0 ? "+" : "−") + fmtNum(Math.abs(var26_70), 1) + "%)" + shareTxt + ". A curva sugere que a chegada de moradores e a reposição natural conseguem manter o tamanho geral da cidade relativamente equilibrado nas próximas décadas, sem grandes saltos ou retrações abruptas.";
 p2 = "No entanto, uma linha de população total estável pode esconder mudanças profundas por dentro do município. O mesmo número de habitantes não significa o mesmo perfil de consumo ou de demanda por serviços públicos. Na <strong>pirâmide etária abaixo</strong>, essa transformação aparece com clareza: a proporção de crianças diminui e a de idosos cresce de forma contínua, alterando tanto o mercado de trabalho quanto o peso dos bens e serviços tributados pelo IBS.";
 }

 host.innerHTML = "<p>" + p1 + "</p><p>" + p2 + "</p>";
 }

 function atualizarTextoEnvelhecimento() {
 const host = el("demEnvelhecimentoAnalise");
 if (!host) return;
 const ano = el("demAnoDisplay")?.textContent?.trim() || "2022";
 const tit = el("demPiramideTitulo")?.textContent || "";
 const ente = tit.includes("·") ? tit.split("·").slice(1).join("·").trim() : contextoCidadeAtiva().nome;
 const mediana = el("demIdadeMediana")?.textContent?.trim() || "—";
 const deltaMed = el("demIdadeMedianaDelta")?.textContent?.trim() || "";
 const prod = el("demPctProdutiva")?.textContent?.trim() || "—";
 const pct65 = el("demPct65")?.textContent?.trim() || "—";
 const delta65 = el("demDelta65")?.textContent?.trim() || "";
 const pct014 = el("demPct014")?.textContent?.trim() || "—";
 const delta014 = el("demDelta014")?.textContent?.trim() || "";
 const indEnv = el("demIndiceEnv")?.textContent?.trim() || "—";
 const depId = el("demDepIdosos")?.textContent?.trim() || "—";
 const indEnvNum = parseBrNum(indEnv);

 const compMed = (deltaMed && !/^Referência/i.test(deltaMed)) ? (" (" + escHtml(deltaMed) + ")") : "";
 const comp65 = (delta65 && !/^Base/i.test(delta65)) ? (" (" + escHtml(delta65) + ")") : "";
 const comp014 = (delta014 && !/^Base/i.test(delta014)) ? (" (" + escHtml(delta014) + ")") : "";
 const leituraEnv = indEnvNum != null
 ? (indEnvNum >= 100
 ? " — o que indica que já existem mais idosos do que crianças e adolescentes neste recorte"
 : " — mostrando quantos idosos correspondem a cada grupo de 100 jovens")
 : "";

 host.innerHTML = [
 "<p>A pirâmide etária acima revela como ocorre o <strong>envelhecimento populacional</strong> em <strong>" + escHtml(ente) + "</strong>. No ano selecionado (<strong>" + escHtml(ano) + "</strong>), a idade mediana está em <strong>" + escHtml(mediana) + " anos</strong>" + compMed + " e <strong>" + escHtml(prod) + "</strong> da população encontra-se na faixa em idade produtiva (14 a 65 anos). Ao movimentar a régua de 1970 até 2070, observa-se a transição clássica de uma pirâmide de base larga (muitas crianças e poucos idosos) para um formato mais estreito na base e pesado no topo — reflexo direto da redução no número de filhos por família combinada ao aumento da expectativa de vida. Esse deslocamento transforma a economia local: reduz gradualmente a entrada de novos trabalhadores, altera a cesta de consumo das famílias (com maior peso de saúde e medicamentos, que pagam alíquotas menores no IBS) e amplia a demanda por serviços públicos voltados à terceira idade.</p>",
 "<p>Para acompanhar esse processo de forma objetiva, os <strong>quatro indicadores exibidos ao lado no quadro População</strong> medem ângulos complementares da estrutura etária:</p>",
 '<dl class="dem-env-criterios">',
 ' <div><dt>População 65+ anos <span>(' + escHtml(pct65) + ' em ' + escHtml(ano) + comp65 + ')</span></dt><dd>Indica qual percentual do total de moradores tem 65 anos ou mais. Quanto maior essa fatia, maior tende a ser a procura por atendimentos de saúde, medicamentos, cuidados prolongados e previdência — além de sinalizar uma parcela crescente do orçamento familiar direcionada a serviços desonerados ou com redução de 60% no IBS.</dd></div>',
 ' <div><dt>Jovens (0 a 14 anos) <span>(' + escHtml(pct014) + ' em ' + escHtml(ano) + comp014 + ')</span></dt><dd>Representa a proporção de crianças e adolescentes na população total. Uma base jovem em queda reduz a pressão futura por novas vagas em creches e ensino fundamental, mas também antecipa que menos jovens entrarão no mercado de trabalho nas próximas décadas, desacelerando o crescimento natural da força de trabalho.</dd></div>',
 ' <div><dt>Razão idosos / 100 jovens <span>(' + escHtml(indEnv) + ' em ' + escHtml(ano) + ')</span></dt><dd>Conhecida como índice de envelhecimento, mede quantas pessoas com 65 anos ou mais existem para cada 100 crianças e adolescentes de 0 a 14 anos' + leituraEnv + '. Quando esse número ultrapassa 100, a pirâmide cruza um marco histórico: o grupo de idosos supera numericamente a população infantil e juvenil.</dd></div>',
 ' <div><dt>Dependência de idosos <span>(' + escHtml(depId) + ' em ' + escHtml(ano) + ')</span></dt><dd>Expressa quantas pessoas com 65 anos ou mais existem para cada 100 moradores em idade potencialmente ativa (15 a 64 anos). Na prática, mostra o tamanho da pressão demográfica sobre a parcela que trabalha, gera renda e sustenta a maior parte do consumo tributado e do financiamento das políticas públicas.</dd></div>',
 '</dl>'
 ].join("");
 }

 function alinharColunaLateralPiramide() {
 if (alinhamentoAgendado) return;
 alinhamentoAgendado = true;
 requestAnimationFrame(() => {
 alinhamentoAgendado = false;
 const grid = document.querySelector("#demografia .dem-main-grid");
 const card = grid?.querySelector(".dem-pyramid-card");
 const colsHead = card?.querySelector(".dem-pyramid-cols-head");
 const fonteEl = el("demPiramideFonte");
 const foot = card?.querySelector(".dem-card-foot");
 const side = grid?.querySelector(".dem-side-col");
 if (!grid || !card || !colsHead || !side) return;
 const desktop = window.matchMedia("(min-width: 62.01rem)").matches;
 if (!desktop || !card.offsetParent) {
 side.style.setProperty("--dem-side-offset", "0px");
 side.style.removeProperty("--dem-foot-height");
 return;
 }
 const offset = Math.max(0, Math.round(colsHead.getBoundingClientRect().top - card.getBoundingClientRect().top));
 side.style.setProperty("--dem-side-offset", offset + "px");
 const fonteH = fonteEl ? Math.round(fonteEl.getBoundingClientRect().height) : 0;
 const footH = foot ? Math.round(foot.getBoundingClientRect().height) : 0;
 const alturaFonte = fonteH > 0 ? Math.max(38, fonteH) : (footH > 0 ? Math.max(38, footH) : 0);
 if (alturaFonte > 0) side.style.setProperty("--dem-foot-height", alturaFonte + "px");
 else side.style.removeProperty("--dem-foot-height");
 });
 }

 function htmlMetodologiaPoderConsumo() {
 return [
 '<div id="demConsumoMetodologia" class="dem-consumo-metodo" aria-labelledby="demConsumoMetodoTitulo">',
 ' <div class="dcm-head">',
 ' <span class="dcm-eyebrow">Como o painel calcula o Poder de Consumo · Matriz Pilares v3.1</span>',
 ' <h3 id="demConsumoMetodoTitulo">Como estimamos a participação de cada município no IBS no destino</h3>',
 ' <p>Os dados fiscais antigos (como o histórico de ISS e ICMS) mostram onde as empresas produziam ou faturavam, e não necessariamente onde as famílias e o governo realmente consumiam. Para preencher essa lacuna e estimar com clareza a fatia de cada um dos <strong>5.569 municípios</strong> e do <strong>Distrito Federal</strong>, o Observatório IBS combina <strong>nove bases públicas oficiais</strong> na <strong>Matriz Pilares v3.1</strong>.</p>',
 ' </div>',

 ' <div class="dcm-bloco" aria-labelledby="dcmFontesTitulo">',
 ' <h4 id="dcmFontesTitulo">1. De onde vêm os dados utilizados?</h4>',
 ' <p>Todas as informações utilizadas na conta são públicas e produzidas por órgãos oficiais brasileiros:</p>',
 ' <div class="dcm-tbl-wrap" tabindex="0" role="region" aria-label="Fontes oficiais utilizadas no cálculo do IBS no destino">',
 ' <table class="dcm-tbl">',
 ' <thead>',
 ' <tr>',
 ' <th scope="col">O que medimos</th>',
 ' <th scope="col">Fonte oficial</th>',
 ' <th scope="col">Período</th>',
 ' <th scope="col">Por que esse dado entra no cálculo</th>',
 ' </tr>',
 ' </thead>',
 ' <tbody>',
 ' <tr><td><strong>Consumo das famílias e descontos da Reforma</strong></td><td>IBGE — Pesquisa de Orçamentos Familiares (POF)</td><td>2024–2025</td><td>Mostra quanto e como as famílias gastam por estado e faixa de renda, permitindo aplicar as reduções de alíquota da LC nº 214/2025.</td></tr>',
 ' <tr><td><strong>Renda média municipal</strong></td><td>IBGE — Censo Demográfico (SIDRA 10295)</td><td>2022</td><td>Indica o poder de compra médio dos moradores de cada município para distribuir o consumo dentro de cada estado.</td></tr>',
 ' <tr><td><strong>Idade da população</strong></td><td>IBGE — Censo Demográfico (SIDRA 9514)</td><td>2022</td><td>Distribui a população em 21 faixas etárias, captando mudanças na cesta de consumo (como maior gasto com saúde em cidades mais envelhecidas).</td></tr>',
 ' <tr><td><strong>População atual e futura</strong></td><td>IBGE — Estimativas e Projeções Populacionais (Revisão 2024)</td><td>2024–2026 e 2027–2100</td><td>Define o tamanho atual dos municípios e atualiza a participação ao longo das décadas no Cenário Projetado.</td></tr>',
 ' <tr><td><strong>Compras públicas e mercado imobiliário</strong></td><td>Tesouro Nacional — SICONFI (DCA)</td><td>2023–2025</td><td>Informa despesas de custeio e investimento de municípios e estados, além da arrecadação de ITBI.</td></tr>',
 ' <tr><td><strong>Combustíveis no destino</strong></td><td>ANP — Vendas Municipais de Combustíveis</td><td>2024</td><td>Mede o volume de Gasolina C vendido diretamente nos postos de cada município.</td></tr>',
 ' <tr><td><strong>Internet banda larga</strong></td><td>ANATEL — Acessos de Banda Larga Fixa (SCM)</td><td>Outubro/2026</td><td>Reúne 57,12 milhões de acessos instalados, refletindo o consumo residencial e de serviços contínuos no local.</td></tr>',
 ' <tr><td><strong>Comércio, serviços, obras, turismo e setor não creditável</strong></td><td>MTE — RAIS / Novo CAGED e IBGE — CEMPRE</td><td>2025</td><td>Mapeia empregos e estabelecimentos em varejo presencial, saúde, educação, construção de edifícios, hotelaria, Simples Nacional, finanças e entidades sem fins lucrativos.</td></tr>',
 ' <tr><td><strong>Atividade econômica recente</strong></td><td>Banco Central — Dados Abertos do PIX</td><td>Dez/2025 a Nov/2026</td><td>Traz o volume anual de pagamentos feitos por pessoas físicas em cada município, atualizando a fotografia do Censo 2022.</td></tr>',
 ' </tbody>',
 ' </table>',
 ' </div>',
 ' </div>',

 ' <div class="dcm-bloco" aria-labelledby="dcmEtapasTitulo">',
 ' <h4 id="dcmEtapasTitulo">2. Como a conta é feita: as 4 etapas do modelo</h4>',
 ' <p>O cálculo da participação de cada município acontece em quatro etapas encadeadas:</p>',
 ' <dl class="dcm-passos-dl">',
 ' <div><dt>01 · Bloco Estrutural (80%)</dt><dd>Mede os grandes motores do consumo final: famílias, compras do governo, construção residencial e turismo/serviços financeiros.</dd></div>',
 ' <div><dt>02 · Pilares Complementares (20%)</dt><dd>Soma sinais diretos no destino: combustíveis na bomba, banda larga fixa, polos regionais e empresas não creditáveis.</dd></div>',
 ' <div><dt>03 · Ajuste fino pelo PIX</dt><dd>Atualiza a fotografia do Censo dentro de cada estado usando o volume recente de pagamentos feitos por pessoas físicas.</dd></div>',
 ' <div><dt>04 · Atualização (2027–2100)</dt><dd>Acompanha o crescimento ou o encolhimento populacional de cada município ao longo da transição tributária.</dd></div>',
 ' </dl>',

 ' <div class="dcm-etapa">',
 ' <h5>Etapa 1 — O Bloco Estrutural (80% do peso total)</h5>',
 ' <p>Dentro desse bloco principal, distribuímos o peso entre os grandes grupos que representam o consumo final — ou seja, compras que <strong>não</strong> geram crédito tributário para outra empresa abater depois:</p>',
 ' <div class="dcm-formula">Bloco Estrutural<sub>i</sub> = 72% · Famílias<sub>i</sub> + 14% · Governo<sub>i</sub> + 5% · Obras<sub>i</sub> + 4% · Turismo<sub>i</sub> + 5% · Financeiro<sub>i</sub></div>',
 ' <div class="dcm-subitens">',
 ' <div class="dcm-subitem">',
 ' <strong>A) Consumo das Famílias já ajustado pela LC nº 214/2025 (72% do bloco)</strong>',
 ' <p>Nem tudo o que uma família compra paga a alíquota cheia do IBS. A Lei Complementar nº 214/2025 criou alíquota zero para a cesta básica e reduções importantes para áreas essenciais. Por isso, primeiro calculamos o <strong>consumo efetivamente tributável</strong> em cada estado e em cada uma das 7 faixas de renda da POF:</p>',
 ' <ul>',
 ' <li><strong>Desonerações na cesta da POF:</strong> descontamos as reduções legais sobre alimentação no domicílio (65% sobre 93% do gasto), alimentação fora de casa (40% sobre 95%), medicamentos (75%), serviços de saúde (60%), educação (60%), transporte urbano (60%) e aluguel monetário (75%), respeitando piso mínimo de 10% do consumo monetário.</li>',
 ' <li><strong>Relação entre renda e imposto (elasticidade-renda, η<sub>IBS</sub>):</strong> famílias com renda mais alta destinam maior fatia do orçamento a itens com alíquota cheia, enquanto famílias de menor renda gastam proporcionalmente mais na cesta básica (alíquota zero). Para capturar esse equilíbrio sem distorções, o modelo estima uma curva estatística por estado mostrando quanto o consumo tributável cresce quando a renda sobe.</li>',
 ' <li><strong>Equilíbrio estadual 50/50:</strong> o peso de cada estado combina <strong>50%</strong> do consumo tributável medido diretamente na POF 2024–2025 com <strong>50%</strong> da renda do Censo 2022 atualizada para o patamar da POF (multiplicada pela parcela gasta em consumo e pela alíquota efetiva estadual).</li>',
 ' <li><strong>Rateio municipal com ajuste pela idade:</strong> a fatia de cada estado é distribuída entre seus municípios pela população, pela renda média elevada à elasticidade estadual e pelo <strong>fator etário</strong> (SIDRA 9514):</li>',
 ' </ul>',
 ' <div class="dcm-formula">Peso Famílias<sub>i</sub> ∝ População<sub>i,2026</sub> × (Renda<sub>i</sub>)<sup>η<sub>IBS</sub></sup> × Fator Etário<sub>i</sub></div>',
 ' <p class="dcm-nota-inline"><strong>Ligação direta com a Demografia:</strong> cidades mais envelhecidas destinam uma fatia maior do orçamento a saúde e medicamentos (redução de 60% ou alíquota zero no IBS). O fator etário ajusta a distribuição dentro do estado para refletir essa realidade, sem alterar o total estadual.</p>',
 ' </div>',

 ' <div class="dcm-subitem">',
 ' <strong>B) Compras Governamentais das 3 Esferas (14% do bloco)</strong>',
 ' <p>Prefeituras, estados e a União também compram materiais e contratam obras e serviços que deixam IBS no destino:</p>',
 ' <ul>',
 ' <li><strong>45% vêm das compras municipais:</strong> medidas no SICONFI (custeio e investimento), com teto de 2,5 vezes a mediana nacional per capita para evitar distorções em municípios muito pequenos com forte peso do FPM.</li>',
 ' <li><strong>55% vêm das compras estaduais e federais:</strong> combinam despesas estaduais do SICONFI (naturezas 3.3.90 e 4.4.90) com um peso de sede administrativa (3,5× para o Distrito Federal, 2,2× para capitais estaduais e 0,70× para os demais municípios).</li>',
 ' </ul>',
 ' </div>',

 ' <div class="dcm-subitem">',
 ' <strong>C) Construção Residencial Nova e Reformas (5% do bloco)</strong>',
 ' <p>Quando alguém de outra cidade compra um imóvel na planta ou constrói uma casa de veraneio, o IBS da obra fica no <strong>município onde o imóvel é construído</strong>. O modelo cruza a média de arrecadação de <strong>ITBI</strong> (2023–2025, com teto no percentil 99,5) com a presença de empresas de construção de edifícios (<strong>CNAE 41</strong>, fator entre 0,55 e 1,80), representando <strong>75%</strong> desse subpilar, somada a <strong>25%</strong> de gastos com reformas estimados pela POF (ou 65%/35% sem dado do CNAE 41).</p>',
 ' </div>',

 ' <div class="dcm-subitem">',
 ' <strong>D) Turismo Não Residente (4% do bloco)</strong>',
 ' <p>Cidades turísticas vendem hospedagem, passeios e refeições para visitantes de fora — consumo que o Censo de moradores não enxerga sozinho. O modelo compara os empregos reais em <strong>Alojamento e Alimentação (CNAE 55–56)</strong> com o patamar esperado apenas para atender os moradores: o que excede <strong>85%</strong> desse patamar capta turistas visitantes, somado a <strong>15%</strong> da base total para o turismo de negócios:</p>',
 ' <div class="dcm-formula">Índice de Turismo<sub>i</sub> = máx(0, Empregos<sub>i</sub> − 0,85 · Empregos Esperados<sub>i</sub>) + 0,15 · Empregos<sub>i</sub></div>',
 ' </div>',

 ' <div class="dcm-subitem">',
 ' <strong>E) Serviços Financeiros e Demanda Habitacional (5% do bloco)</strong>',
 ' <p>Mede gastos das famílias com serviços bancários, habitação e aquisição de ativos registrados na POF de cada estado, distribuídos entre os municípios conforme a população e a renda média local.</p>',
 ' </div>',
 ' </div>',
 ' </div>',

 ' <div class="dcm-etapa">',
 ' <h5>Etapa 2 — Os 3 Pilares Complementares de Consumo no Destino (20% do peso total)</h5>',
 ' <p>Para aproximar ainda mais o índice da rotina econômica das cidades, o modelo acrescenta três pilares observados diretamente por município:</p>',
 ' <dl class="dcm-pilares-dl">',
 ' <div>',
 ' <dt>Utilidades e Combustíveis · 8%</dt>',
 ' <dd><span class="dcm-formula-mini">60% Gasolina C (ANP) + 40% Banda Larga (ANATEL)</span>Combustível na bomba e internet fixa em casa são consumos impossíveis de deslocar para outro município (com imputação conservadora de 60% nos 58 municípios sem registro na ANP).</dd>',
 ' </div>',
 ' <div>',
 ' <dt>Centralidade Regional Presencial · 7%</dt>',
 ' <dd><span class="dcm-formula-mini">55% Varejo + 25% Saúde Privada + 20% Educação Privada</span>Capta cidades-polo que atraem consumidores vizinhos para comprar no comércio presencial (CNAE 47), consultar médicos (CNAE 86) ou estudar (CNAE 85).</dd>',
 ' </div>',
 ' <div>',
 ' <dt>Setor Não Creditável Produtivo · 5%</dt>',
 ' <dd><span class="dcm-formula-mini">55% Simples + 25% Financeiro + 20% Sem Fins Lucrativos</span>Empresas do Simples Nacional, instituições financeiras (CNAE 64–66) e entidades imunes/sem fins lucrativos (3xxx) não aproveitam crédito pleno e deixam o IBS de seus insumos no município onde atuam.</dd>',
 ' </div>',
 ' </dl>',
 ' <p>Somando as Etapas 1 e 2, obtemos a <strong>participação preliminar</strong> de cada município:</p>',
 ' <div class="dcm-formula">W<sup>bruto</sup><sub>i</sub> = 80% · Bloco Estrutural<sub>i</sub> + 8% · Utilidades<sub>i</sub> + 7% · Centralidade<sub>i</sub> + 5% · Não Creditável<sub>i</sub></div>',
 ' </div>',

 ' <div class="dcm-etapa">',
 ' <h5>Etapa 3 — Calibração Recente via PIX e Fechamento das Contas</h5>',
 ' <p>Como o Censo retrata 2022, cidades que cresceram mais rápido nos últimos anos podem estar subestimadas nos cadastros tradicionais. Para atualizar a foto, o modelo incorpora o volume de <strong>pagamentos PIX feitos por Pessoas Físicas</strong> nos 12 meses de <strong>dezembro de 2025 a novembro de 2026</strong> (Banco Central), com <strong>expoente suave de 0,15</strong> e travas de segurança entre <strong>0,75 (−25%)</strong> e <strong>1,40 (+40%)</strong>:</p>',
 ' <div class="dcm-formula">Fator PIX<sub>i</sub> = (Fatia do Município no PIX do Estado ÷ Fatia Preliminar no Estado)<sup>0,15</sup> &nbsp;·&nbsp; limitado entre 0,75 e 1,40</div>',
 ' <p class="dcm-nota-inline"><strong>Por que usar expoente 0,15 e travas?</strong> O PIX entra como ajuste fino: reconhece cidades em forte expansão recente sem deixar que movimentações financeiras atípicas distorçam o cálculo estrutural.</p>',
 ' <p>O ajuste é <strong>neutro por estado</strong> — isto é, reajusta apenas a divisão interna entre municípios da mesma UF, preservando o total estadual:</p>',
 ' <div class="dcm-formula">W<sub>i,2026</sub> = [ (W<sup>bruto</sup><sub>i</sub> × Fator PIX<sub>i</sub>) ÷ ∑<sub>UF</sub>(W<sup>bruto</sup><sub>j</sub> × Fator PIX<sub>j</sub>) ] × W<sub>UF,2026</sub></div>',
 ' <ul>',
 ' <li><strong>IBS Estadual (27 UFs):</strong> soma das participações de todos os municípios de cada estado, fechando em exatos <strong>100%</strong>.</li>',
 ' <li><strong>IBS Municipal (5.569 municípios + DF):</strong> separa-se primeiro a parcela do Distrito Federal (<strong>2,3956%</strong>) e normaliza-se o saldo entre os <strong>5.569 municípios</strong>, fechando em exatos <strong>100%</strong>.</li>',
 ' </ul>',
 ' </div>',

 ' <div class="dcm-etapa">',
 ' <h5>Etapa 4 — Como a participação muda de 2027 até 2100</h5>',
 ' <ul>',
 ' <li><strong>Cenário Base (estático):</strong> mantém fixa a foto de 2026 para isolar o efeito puro das regras da Reforma Tributária.</li>',
 ' <li><strong>Cenário Projetado (dinâmico):</strong> atualiza ano a ano o peso de cada cidade acompanhando a trajetória populacional projetada pelo IBGE (ritmo municipal 2024–2026 limitado a ±2,5 p.p./ano com meia-vida de 20 anos):</li>',
 ' </ul>',
 ' <div class="dcm-formula">W<sub>i,t</sub> = [ W<sub>i,2026</sub> × (População<sub>i,t</sub> ÷ População<sub>i,2026</sub>) ] ÷ ∑<sub>Brasil</sub> [ W<sub>j,2026</sub> × (População<sub>j,t</sub> ÷ População<sub>j,2026</sub>) ]</div>',
 ' <p>Assim, municípios que ganham habitantes acima da média nacional tendem a ampliar gradualmente sua fatia no IBS no destino ao longo das décadas.</p>',
 ' </div>',
 ' </div>',

 ' <div class="dcm-bloco" aria-labelledby="dcmAliqTitulo">',
 ' <h4 id="dcmAliqTitulo">3. Como estimamos a Alíquota Efetiva Provável no município</h4>',
 ' <p>Além da fatia do bolo nacional, o painel estima qual percentual da alíquota-padrão tende a incidir de fato sobre a cesta de compras local — a chamada <strong>alíquota efetiva provável</strong> (média nacional de <strong>64,27%</strong> da referência). Ela combina o perfil de consumo do estado na POF 2024–2025 com a renda média e a estrutura etária do município (peso de 72% para o ajuste etário), dentro dos limites de <strong>40%</strong> a <strong>95%</strong>:</p>',
 ' <div class="dcm-formula">Alíquota Efetiva<sub>i</sub> = Alíquota Efetiva<sub>UF</sub> × Fator Renda<sub>i</sub> × [ 1 + 0,72 × (Fator Etário<sub>i</sub> − 1) ]</div>',
 ' <p class="dcm-nota-inline"><strong>Na prática:</strong> cidades com renda média menor ou população mais idosa concentram uma parcela maior dos gastos em alimentos da cesta básica, medicamentos e serviços de saúde (alíquota zero ou redução de 60%). Por isso, a alíquota média efetivamente paga tende a ser menor do que em cidades com maior peso de consumo sujeito à alíquota cheia.</p>',
 ' </div>',
 '</div>'
 ].join("\n");
 }

 const IPCA_PIB_PADRAO = {
 2010: 5.91, 2011: 6.50, 2012: 5.84, 2013: 5.91, 2014: 6.41, 2015: 10.67,
 2016: 6.29, 2017: 2.95, 2018: 3.75, 2019: 4.31, 2020: 4.52, 2021: 10.06,
 2022: 5.79, 2023: 4.62, 2024: 4.83, 2025: 4.26, 2026: 5.20
 };
 const PIB_SETORES_CFG = [
 { key: "va_servicos_rs", pctKey: "pct_servicos", nome: "Serviços", cor: "#116358" },
 { key: "va_industria_rs", pctKey: "pct_industria", nome: "Indústria", cor: "#3B749B" },
 { key: "va_agro_rs", pctKey: "pct_agro", nome: "Agropecuária", cor: "#68A38F" },
 { key: "va_adm_publica_rs", pctKey: "pct_adm_publica", nome: "Adm. Pública", cor: "#8FA7B8" },
 { key: "impostos_rs", pctKey: "pct_impostos", nome: "Impostos", cor: "#C85A32" }
 ];
 let pibConsumoModoPreco = "real";
 let pibConsumoModoEscala = "valor";
 let pibConsumoDadosAtuais = null;
 let irConsumoDadosAtuais = null;
 let pibConsumoSeq = 0;
 let cacheIssIcmsTotais = null;
 let cachePopTotais = null;

 function fatorIpcaParaDez2026(ano) {
 let mapa = IPCA_PIB_PADRAO;
 if (typeof window.ipcaPadrao === "object" && window.ipcaPadrao) {
 const merged = { ...IPCA_PIB_PADRAO };
 for (const [k, v] of Object.entries(window.ipcaPadrao)) {
 const t = Number(typeof v === "object" && v ? v.taxa : v);
 if (Number.isFinite(t)) merged[Number(k)] = t;
 }
 mapa = merged;
 }
 let fator = 1;
 for (let y = Number(ano) + 1; y <= 2026; y++) {
 const taxa = Number(mapa[y]);
 if (Number.isFinite(taxa)) fator *= (1 + taxa / 100);
 }
 return fator;
 }

 function obterListaPerfisMunicipais() {
 if (typeof perfilPorCodigo !== "undefined" && perfilPorCodigo instanceof Map && perfilPorCodigo.size > 0) {
 return Array.from(perfilPorCodigo.values());
 }
 const tag = el("perfisMunicipais");
 if (tag && tag.textContent && tag.textContent.length > 10) {
 try {
 const arr = JSON.parse(tag.textContent);
 if (Array.isArray(arr) && arr.length) return arr;
 } catch (_) {}
 }
 return [];
 }

 function calcularFatiasIssIcms(codigoIbge, ufSigla) {
 const perfis = obterListaPerfisMunicipais();
 if (!perfis.length) return null;
 if (!cacheIssIcmsTotais) {
 const porAno = new Map();
 for (const anoRef of [2025, 2024]) {
 let issBr = 0, icmsBr = 0;
 const issUf = new Map(), icmsUf = new Map();
 const porCod = new Map();
 for (const p of perfis) {
 if (!p || !Array.isArray(p.receitas)) continue;
 const row = p.receitas.find(r => Number(r?.[0]) === anoRef);
 if (!row) continue;
 const iss = Number(row[1]), icms = Number(row[2]);
 const u = String(p.uf || "");
 const cod = Number(p.codigo);
 if (Number.isFinite(iss) && iss >= 0) {
 issBr += iss;
 issUf.set(u, (issUf.get(u) || 0) + iss);
 }
 if (Number.isFinite(icms) && icms >= 0) {
 icmsBr += icms;
 icmsUf.set(u, (icmsUf.get(u) || 0) + icms);
 }
 porCod.set(cod, { iss: Number.isFinite(iss) ? iss : null, icms: Number.isFinite(icms) ? icms : null, uf: u });
 }
 porAno.set(anoRef, { issBr, icmsBr, issUf, icmsUf, porCod });
 }
 cacheIssIcmsTotais = porAno;
 }

 const codNum = Number(codigoIbge);
 for (const anoRef of [2025, 2024]) {
 const base = cacheIssIcmsTotais.get(anoRef);
 const reg = base?.porCod.get(codNum);
 if (!reg || (reg.iss == null && reg.icms == null)) continue;
 const u = reg.uf || ufSigla;
 const totIssUf = base.issUf.get(u) || 0;
 const totIcmsUf = base.icmsUf.get(u) || 0;
 return {
 ano: anoRef,
 iss_uf_pct: reg.iss != null && totIssUf > 0 ? (reg.iss / totIssUf) * 100 : null,
 iss_br_pct: reg.iss != null && base.issBr > 0 ? (reg.iss / base.issBr) * 100 : null,
 icms_uf_pct: reg.icms != null && totIcmsUf > 0 ? (reg.icms / totIcmsUf) * 100 : null,
 icms_br_pct: reg.icms != null && base.icmsBr > 0 ? (reg.icms / base.icmsBr) * 100 : null
 };
 }
 return null;
 }

 function calcularFatiaPopulacao(codigoIbge, ufSigla) {
 const codStr = String(codigoIbge || "");
 const codNum = Number(codStr);
 if (!Number.isFinite(codNum) || codNum <= 0) return null;

 // 1. Fonte prioritária: motor oficial do painel (window.populacaoAnual, inclui o DF no total nacional)
 const codAtivo = String(window.municipio?.codigo || window.hfProjApi?.codigoMunicipioAtivo?.() || "");
 const p26 = codAtivo === codStr && typeof window.populacaoAnual !== "undefined" && window.populacaoAnual instanceof Map
 ? window.populacaoAnual.get(2026)
 : null;
 if (p26 && p26.popItajai > 0) {
 return {
 ano: 2026,
 uf_pct: p26.popSC > 0 ? (p26.popItajai / p26.popSC) * 100 : null,
 br_pct: p26.popBrasil > 0 ? (p26.popItajai / p26.popBrasil) * 100 : null
 };
 }

 // 2. Série populacional já consolidada no bloco Demografia (#hfExpMarcosBody)
 const serieMap = obterSeriePopAtual(codStr);
 const s26 = serieMap?.get(2026) || serieMap?.get(2025) || serieMap?.get(2022);
 if (s26 && (s26.shareUF != null || s26.shareBR != null)) {
 return {
 ano: s26.y || 2026,
 uf_pct: s26.shareUF ?? null,
 br_pct: s26.shareBR ?? null
 };
 }

 // 3. Fallback pelos perfis municipais (pop2026)
 const perfis = obterListaPerfisMunicipais();
 if (!perfis.length) return null;
 if (!cachePopTotais) {
 let popBr = 0;
 const popUf = new Map();
 const porCod = new Map();
 for (const p of perfis) {
 if (!p) continue;
 const pop = Number(p.pop2026 || p.pop?.[1] || p.pop?.[0]);
 if (!Number.isFinite(pop) || pop <= 0) continue;
 const u = String(p.uf || "");
 popBr += pop;
 popUf.set(u, (popUf.get(u) || 0) + pop);
 porCod.set(Number(p.codigo), { pop, uf: u });
 }
 cachePopTotais = { popBr, popUf, porCod };
 }
 const reg = cachePopTotais.porCod.get(codNum);
 if (!reg) return null;
 const totUf = cachePopTotais.popUf.get(reg.uf || ufSigla) || 0;
 return {
 ano: 2026,
 uf_pct: totUf > 0 ? (reg.pop / totUf) * 100 : null,
 br_pct: cachePopTotais.popBr > 0 ? (reg.pop / cachePopTotais.popBr) * 100 : null
 };
 }

 function fmtPctFatia(v, isBr = false) {
 if (v == null || !Number.isFinite(Number(v))) return "—";
 const n = Number(v);
 const dec = isBr ? (Math.abs(n) < 0.1 ? 4 : 2) : (Math.abs(n) < 0.1 ? 3 : 2);
 if (n > 0 && n < 10 ** -dec) return "&lt;" + fmtNum(10 ** -dec, dec) + "%";
 return fmtNum(n, dec) + "%";
 }

 function fmtReaisCurtoPib(rs) {
 if (rs == null || !Number.isFinite(rs)) return "—";
 const abs = Math.abs(rs);
 if (abs >= 1e9) return "R$ " + fmtNum(rs / 1e9, 2) + " bi";
 if (abs >= 1e6) return "R$ " + fmtNum(rs / 1e6, 1) + " mi";
 if (abs >= 1e3) return "R$ " + fmtNum(rs / 1e3, 0) + " mil";
 return "R$ " + fmtNum(rs, 0);
 }

 function renderizarTabelaFatiasConsumo(ctx, dados, issIcms, ir, popFatia) {
 const cidEl = el("dcmFatiaCidade");
 const ufCol = el("dcmFatiaUfCol");
 const tbody = el("dcmFatiaTbody");
 if (cidEl) cidEl.textContent = ctx.nome + "-" + ctx.uf;
 if (ufCol) ufCol.textContent = ctx.uf;
 if (!tbody) return;

 const f = dados?.fatias || {};
 const pibUf = f.pib_uf_pct ?? dados?.pib_ultimo?.part_uf_pct ?? null;
 const pibBr = f.pib_br_pct ?? dados?.pib_ultimo?.part_br_pct ?? null;
 const impDestaque = Number.isFinite(f.imp_uf_pct) && Number.isFinite(pibUf) && pibUf > 0 && f.imp_uf_pct >= pibUf * 1.5;

 const linhas = [
 { lbl: "PIB", ref: String(f.pib_ano || 2023), uf: pibUf, br: pibBr },
 { lbl: "PIB industrial", ref: String(f.setor_ano || 2021), uf: f.ind_uf_pct, br: f.ind_br_pct },
 { lbl: "PIB serviços", ref: String(f.setor_ano || 2021), uf: f.serv_uf_pct, br: f.serv_br_pct },
 { lbl: "PIB agropecuário", ref: String(f.setor_ano || 2021), uf: f.agro_uf_pct, br: f.agro_br_pct },
 { lbl: "PIB impostos", ref: String(f.setor_ano || 2021), uf: f.imp_uf_pct, br: f.imp_br_pct, hi: impDestaque },
 { lbl: "Arrecadação IRPF", ref: "2025", uf: ir?.irpf_uf_pct, br: ir?.irpf_br_pct },
 { lbl: "Arrecadação IRPJ", ref: "2025", uf: ir?.irpj_uf_pct, br: ir?.irpj_br_pct },
 { lbl: "Arrecadação ICMS", ref: String(issIcms?.ano || 2025), uf: issIcms?.icms_uf_pct ?? null, br: issIcms?.icms_br_pct ?? null },
 { lbl: "Arrecadação ISS", ref: String(issIcms?.ano || 2025), uf: issIcms?.iss_uf_pct ?? null, br: issIcms?.iss_br_pct ?? null },
 { lbl: "Empregos Formais", ref: f.caged_comp || "Out/2026", uf: f.caged_uf_pct, br: f.caged_br_pct },
 { lbl: "População", ref: String(popFatia?.ano || 2026), uf: popFatia?.uf_pct ?? null, br: popFatia?.br_pct ?? null }
 ];

 tbody.innerHTML = linhas.map(row => {
 const cls = row.hi ? ' class="is-destaque"' : "";
 const valUf = fmtPctFatia(row.uf, false);
 const valBr = fmtPctFatia(row.br, true);
 return '<tr' + cls + '>' +
 '<td><strong>' + escHtml(row.lbl) + '</strong> <small>(' + escHtml(row.ref) + ')</small></td>' +
 '<td>' + valUf + '</td>' +
 '<td>' + valBr + '</td>' +
 '</tr>';
 }).join("");
 }

 let pibResizeObserver = null;
 let pibLastW = 0;
 let pibLastH = 0;

 function ajustarEscalaEixosPib(svg) {
 if (!svg) return;
 const escala = svg.getScreenCTM?.()?.a;
 if (escala > 0) svg.style.setProperty("--hf-escala-eixos", String(1 / escala));
 }

 function calcularAlturaGraficoPib(svg, padB, W) {
 const padrao = 292;
 if (!svg || !window.matchMedia("(min-width: 60.01rem)").matches) return padrao;
 const split = svg.closest(".dcm-pib-split");
 const tbl = split?.querySelector(".dcm-fatia-tbl");
 const ultimaLinha = tbl?.querySelector("tbody tr:last-child");
 const box = svg.closest(".dcm-pib-chart-box");
 if (!split || !tbl || !ultimaLinha || !box || !svg.offsetParent || !tbl.offsetParent) return padrao;
 const boxRect = box.getBoundingClientRect();
 const tblRect = tbl.getBoundingClientRect();
 // Só alinha quando tabela e gráfico estão realmente lado a lado
 if (Math.abs(tblRect.top - boxRect.top) > 120) return padrao;
 const svgRect = svg.getBoundingClientRect();
 const linhaPopRect = ultimaLinha.getBoundingClientRect();
 const distAteEixoX = linhaPopRect.bottom - svgRect.top;
 if (!Number.isFinite(distAteEixoX) || distAteEixoX < 140) return padrao;
 const escala = svgRect.width > 0 ? (W / svgRect.width) : 1;
 return Math.max(180, Math.min(480, Math.round(distAteEixoX * escala + padB)));
 }

 function renderizarGraficoPibSetorial(ctx, dados) {
 const svg = el("dcmPibSetorSvg");
 const tip = el("dcmPibSetorTip");
 const sub = el("dcmPibSetorSub");
 if (!svg) return;

 const seriePib = (dados?.serie || []).filter(d => d && d.pib_total_rs != null && d.ano >= 2010 && d.ano <= 2023);
 if (!seriePib.length) {
 svg.innerHTML = '<text x="50%" y="50%" text-anchor="middle" fill="#5E6E82" font-size="12">Dados do PIB municipal indisponíveis para este recorte.</text>';
 return;
 }

 const ehPct = pibConsumoModoEscala === "pct";
 const ehReal = pibConsumoModoPreco === "real";
 if (sub) {
 sub.textContent = ehPct
 ? "Composição percentual do PIB por setor (2010–2021)"
 : (ehReal ? "Evolução por setor em valores reais de dez/2026 (IPCA)" : "Evolução por setor em valores nominais");
 }

 const pontos = seriePib.map(d => {
 const fator = ehReal ? fatorIpcaParaDez2026(d.ano) : 1;
 const total = d.pib_total_rs * fator;
 const setores = PIB_SETORES_CFG.map(s => {
 const bruto = d[s.key];
 return {
 ...s,
 val: bruto != null ? bruto * fator : null,
 pct: d[s.pctKey] != null ? d[s.pctKey] : (bruto != null && d.pib_total_rs ? (bruto / d.pib_total_rs) * 100 : null)
 };
 });
 const posSum = d.tem_abertura_setorial
 ? setores.reduce((acc, s) => acc + (s.val != null && s.val > 0 ? s.val : 0), 0)
 : Math.max(0, total);
 return {
 ano: d.ano,
 total,
 totalNom: d.pib_total_rs,
 pc: d.pib_per_capita_rs != null ? d.pib_per_capita_rs * fator : null,
 partUf: d.part_uf_pct,
 partBr: d.part_br_pct,
 temSetores: Boolean(d.tem_abertura_setorial),
 setores,
 topVal: Math.max(posSum, total > 0 ? total : 0)
 };
 });

 const W = Math.max(320, Math.round(svg.clientWidth || 560));
 const padB = 26;
 const H = calcularAlturaGraficoPib(svg, padB, W);
 pibLastW = W;
 pibLastH = H;

 const maxRaw = Math.max(1, ...pontos.map(p => p.topVal));
 const emBilhoes = maxRaw >= 2e9;
 const divisor = emBilhoes ? 1e9 : 1e6;
 const sufixoUnid = emBilhoes ? " bi" : " mi";

 let maxY = 100;
 if (!ehPct) {
 const scaled = maxRaw / divisor;
 const mag = Math.pow(10, Math.floor(Math.log10(Math.max(0.1, scaled))));
 const niceStep = scaled / mag <= 2 ? mag * 0.5 : (scaled / mag <= 5 ? mag : mag * 2);
 maxY = Math.ceil((scaled * 1.12) / niceStep) * niceStep;
 }

 // Calcula os rótulos do eixo Y antes para reservar margem esquerda sem comprimir a fonte
 const ticksY = [];
 let maxLenY = 3;
 for (let k = 0; k <= 4; k++) {
 const frac = k / 4;
 const valTick = maxY * frac;
 const lblTick = ehPct
 ? Math.round(valTick) + "%"
 : (k === 0 ? "0" : fmtNum(valTick, valTick < 10 ? 1 : 0) + sufixoUnid);
 maxLenY = Math.max(maxLenY, lblTick.length);
 ticksY.push({ k, frac, lblTick });
 }

 const padL = Math.max(42, Math.round(maxLenY * 6.8 + 12));
 const padR = 10, padT = 22;
 const plotW = W - padL - padR, plotH = H - padT - padB;
 const n = pontos.length;
 const step = plotW / Math.max(1, n);
 const barW = Math.min(26, Math.max(10, step * 0.66));
 const yOf = v => padT + plotH - (Math.max(0, v) / Math.max(0.0001, maxY)) * plotH;

 let out = "";

 // Divisória sutil entre 2021 (setorial) e 2022–2023 (barra inteira)
 const i22 = pontos.findIndex(p => p.ano === 2022);
 if (i22 > 0) {
 const xDiv = padL + i22 * step;
 out += '<rect x="' + xDiv.toFixed(1) + '" y="' + padT + '" width="' + ((n - i22) * step).toFixed(1) + '" height="' + plotH + '" fill="#F8FAFC"/>';
 out += '<line x1="' + xDiv.toFixed(1) + '" x2="' + xDiv.toFixed(1) + '" y1="' + padT + '" y2="' + (padT + plotH) + '" stroke="#DCE4EB" stroke-width="1" stroke-dasharray="3 3"/>';
 out += '<text x="' + (xDiv + ((n - i22) * step) / 2).toFixed(1) + '" y="14" text-anchor="middle" font-size="10" font-weight="600" fill="#5E6E82">Sem abertura</text>';
 }

 // Faixa de destaque da coluna sob o cursor
 out += '<rect id="dcmPibHoverCol" x="0" y="' + padT + '" width="' + step.toFixed(1) + '" height="' + plotH + '" fill="#EDF6F2" opacity="0" pointer-events="none"/>';

 // Grade horizontal + eixo Y no padrão tipográfico do site (data-hf-axis="y")
 for (const { k, frac, lblTick } of ticksY) {
 const yy = padT + plotH * (1 - frac);
 const ehBase = k === 0;
 out += '<line x1="' + padL + '" x2="' + (W - padR) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" stroke="' + (ehBase ? "#0F2942" : "#DCE4EB") + '" stroke-opacity="' + (ehBase ? "0.28" : "0.8") + '" stroke-width="' + (ehBase ? "1.1" : "0.9") + '"' + (ehBase ? "" : ' stroke-dasharray="2 3"') + '/>';
 out += '<text data-hf-axis="y" x="' + (padL - 7) + '" y="' + (yy + 3.5).toFixed(1) + '" text-anchor="end" font-size="10" font-weight="400">' + lblTick + '</text>';
 }

 // Barras empilhadas (2010–2021) e barra inteira (2022–2023)
 const minGapX = 34;
 const ultimoX = padL + step * (n - 0.5);
 let prevLabelX = -999;

 pontos.forEach((p, i) => {
 const cx = padL + step * (i + 0.5);
 const bx = cx - barW / 2;

 if (p.temSetores) {
 let acum = 0;
 const totalPos = p.setores.reduce((s, x) => s + (x.val != null && x.val > 0 ? x.val : 0), 0) || 1;
 p.setores.forEach(s => {
 if (s.val == null || s.val <= 0) return;
 const segVal = ehPct ? (s.val / totalPos) * 100 : (s.val / divisor);
 const yTop = yOf(acum + segVal);
 const yBot = yOf(acum);
 const hh = Math.max(0.6, yBot - yTop);
 out += '<rect x="' + bx.toFixed(1) + '" y="' + yTop.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + hh.toFixed(1) + '" fill="' + s.cor + '"/>';
 acum += segVal;
 });
 } else {
 const valBarra = ehPct ? 100 : Math.max(0, p.total / divisor);
 const yTop = yOf(valBarra);
 const hh = Math.max(1, padT + plotH - yTop);
 out += '<rect x="' + bx.toFixed(1) + '" y="' + yTop.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + hh.toFixed(1) + '" rx="2" fill="#0F2942"/>';
 }

 // Rótulos do eixo X no padrão tipográfico do site (data-hf-axis="x", 4 dígitos sem abreviação)
 const ehPrimeiro = i === 0, ehUltimo = i === n - 1;
 const cabeTodos = step >= 32;
 const exibirAno = cabeTodos || ehPrimeiro || ehUltimo || (cx - prevLabelX >= minGapX && ultimoX - cx >= minGapX);
 if (exibirAno) {
 prevLabelX = cx;
 out += '<text data-hf-axis="x" x="' + cx.toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="10" font-weight="400">' + p.ano + '</text>';
 }

 // Área clicável/hover por barra
 out += '<rect class="dcm-bar-hit" data-pib-idx="' + i + '" x="' + (padL + i * step).toFixed(1) + '" y="' + padT + '" width="' + step.toFixed(1) + '" height="' + plotH + '" fill="transparent"/>';
 });

 svg.setAttribute("viewBox", "0 0 " + W + " " + H);
 svg.innerHTML = out;
 ajustarEscalaEixosPib(svg);

 // Tooltip interativo: aparece abaixo das barras e segue a ordem visual de empilhamento (topo → base)
 const box = svg.closest(".dcm-pib-chart-box");
 const hoverCol = svg.querySelector("#dcmPibHoverCol");
 if (tip && box) {
 const esconder = () => {
 tip.hidden = true;
 if (hoverCol) hoverCol.setAttribute("opacity", "0");
 };
 const mostrarParaHit = hit => {
 const idx = Number(hit.dataset.pibIdx);
 const p = pontos[idx];
 if (!p) { esconder(); return; }
 if (hoverCol) {
 hoverCol.setAttribute("x", (padL + idx * step).toFixed(1));
 hoverCol.setAttribute("opacity", "1");
 }
 let html = '<strong>' + escHtml(ctx.nome) + ' · ' + p.ano + '</strong>' +
 '<div class="dcm-tip-row is-tot"><span>PIB Total' + (ehReal ? ' (dez/2026)' : '') + '</span><b>' + fmtReaisCurtoPib(p.total) + '</b></div>';
 if (p.partUf != null) {
 html += '<div class="dcm-tip-row"><span>Part. ' + escHtml(ctx.uf) + ' / Brasil</span><b>' + fmtPctFatia(p.partUf, false) + ' · ' + fmtPctFatia(p.partBr, true) + '</b></div>';
 }
 if (p.temSetores) {
 // Ordem igual à pilha visual das barras (do topo para a base: Impostos → Adm. Pública → Agropecuária → Indústria → Serviços)
 for (const s of p.setores.slice().reverse()) {
 if (s.val == null) continue;
 html += '<div class="dcm-tip-row"><span><i style="background:' + s.cor + '"></i>' + s.nome + '</span><b>' + fmtNum(s.pct, 1) + '% (' + fmtReaisCurtoPib(s.val) + ')</b></div>';
 }
 } else {
 html += '<div class="dcm-tip-note">Abertura setorial não divulgada pelo IBGE para ' + p.ano + '.</div>';
 }
 tip.innerHTML = html;
 tip.hidden = false;

 const rectBox = box.getBoundingClientRect();
 const rectSvg = svg.getBoundingClientRect();
 const hitRect = hit.getBoundingClientRect();
 const barCenterX = (hitRect.left + hitRect.width / 2) - rectBox.left;
 const tipW = tip.offsetWidth || 230;
 const left = Math.max(0, Math.min(rectBox.width - tipW, barCenterX - tipW / 2));
 const top = (rectSvg.bottom - rectBox.top) + 4;
 tip.style.left = left.toFixed(0) + "px";
 tip.style.top = top.toFixed(0) + "px";
 };
 svg.onpointermove = ev => {
 const hit = ev.target.closest("[data-pib-idx]");
 if (!hit) { esconder(); return; }
 mostrarParaHit(hit);
 };
 svg.onclick = ev => {
 const hit = ev.target.closest("[data-pib-idx]");
 if (hit) mostrarParaHit(hit);
 };
 svg.onpointerleave = esconder;
 }

 if (typeof ResizeObserver === "function" && !pibResizeObserver) {
 const tblObs = svg.closest(".dcm-pib-split")?.querySelector(".dcm-fatia-tbl");
 pibResizeObserver = new ResizeObserver(() => {
 const cw = Math.max(320, Math.round(svg.clientWidth || 0));
 const ch = calcularAlturaGraficoPib(svg, 26, cw);
 if (cw > 0 && (Math.abs(cw - pibLastW) > 4 || Math.abs(ch - pibLastH) > 1) && pibConsumoDadosAtuais) {
 renderizarGraficoPibSetorial(contextoCidadeAtiva(), pibConsumoDadosAtuais);
 } else {
 ajustarEscalaEixosPib(svg);
 }
 });
 pibResizeObserver.observe(svg);
 if (tblObs) pibResizeObserver.observe(tblObs);
 }
 }

 async function atualizarBlocoPibConsumo() {
 if (!el("dcmPibSetorSvg") || !el("dcmFatiaTbody")) return;
 const ctx = contextoCidadeAtiva();
 const cod = Number(String(ctx.codigo || "").replace(/\D/g, ""));
 const issIcms = cod ? calcularFatiasIssIcms(cod, ctx.uf) : null;
 const seq = ++pibConsumoSeq;
 if (pibConsumoDadosAtuais?.codigo_ibge !== cod) pibConsumoDadosAtuais = null;
 if (irConsumoDadosAtuais?.codigo_ibge !== cod) irConsumoDadosAtuais = null;
 const atualizarTabela = () => renderizarTabelaFatiasConsumo(ctx, pibConsumoDadosAtuais, issIcms, irConsumoDadosAtuais, cod ? calcularFatiaPopulacao(cod, ctx.uf) : null);
 atualizarTabela();
 if (!cod) return;

 // As leituras são independentes. Uma falha no PIB não oculta o IR e vice-versa.
 if (window.SupabaseIBS?.buscarPoderConsumoIR) {
 window.SupabaseIBS.buscarPoderConsumoIR(cod).then(ir => {
 if (seq !== pibConsumoSeq) return;
 irConsumoDadosAtuais = ir;
 atualizarTabela();
 }).catch(err => console.warn("[Poder de Consumo] Falha ao carregar IRPF e IRPJ:", err.message));
 }
 if (!window.SupabaseIBS?.buscarPoderConsumoPibCaged) return;
 try {
 const dados = await window.SupabaseIBS.buscarPoderConsumoPibCaged(cod);
 if (seq !== pibConsumoSeq || !dados) return;
 pibConsumoDadosAtuais = dados;
 atualizarTabela();
 renderizarGraficoPibSetorial(ctx, dados);
 } catch (err) {
 console.warn("[Poder de Consumo] Falha ao carregar PIB + CAGED:", err && err.message);
 }
 }

 function reestruturarPoderConsumo() {
 const secao = document.querySelector("#demografia .dem-consumo");
 if (!secao || secao.dataset.hfConsumoReestruturado === "1") return;
 secao.dataset.hfConsumoReestruturado = "1";

 // Preserva o nó <select id="demConsumoAno"> original para não desconectar listeners de demografia.js
 const selectAno = el("demConsumoAno");

 secao.innerHTML = [
 '<h2 id="demConsumoTitulo">Poder de Consumo</h2>',
 '<h3 class="dem-subtitulo-secao">Por que produzir muito não significa arrecadar mais no IBS?</h3>',
 '<p>Com a Reforma Tributária (EC nº 132/2023, LC nº 214/2025 e LC nº 227/2026), o imposto sobre o consumo deixa de ficar na cidade onde a mercadoria é fabricada ou onde a empresa tem sede (<strong>princípio da origem</strong>) e passa a ir para o município onde o bem ou serviço é efetivamente utilizado (<strong>princípio do destino</strong>). Uma fábrica ou um porto podem elevar muito o PIB local e vender quase toda a produção para fora; no IBS, o que conta para a receita própria é quanto as famílias, os visitantes e o governo gastam dentro da cidade.</p>',

 '<div class="dcm-exemplo-grid">',
 ' <div class="dcm-exemplo-texto">',
 ' <p>Vamos a um exemplo: uma família comprou pela internet uma geladeira fabricada em <strong>Joinville</strong>. O comércio atacadista online que vendeu a geladeira tem o CNPJ em <strong>Itajaí</strong>. Os compradores pediram para a entrega ser na sua casa, em <strong>Navegantes</strong>. <strong>Para qual cidade vai o IBS dessa compra?</strong></p>',
 ' <p class="dcm-exemplo-resp"><strong>O destino é Navegantes.</strong> Vale o município onde a geladeira é entregue ao consumidor final (LC 214/2025, art. 11) — mesmo que a fábrica continue em Joinville e o comércio atacadista em Itajaí.</p>',
 ' </div>',
 ' <div class="dcm-exemplo-arte"><svg class="dcm-exemplo-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 162" role="img" aria-label="Fluxo do IBS: Fábrica em Joinville, comércio atacadista em Itajaí e entrega ao consumidor em Navegantes, destino do imposto"><circle cx="436" cy="40" r="26" fill="#F6D99A"/><path d="M4 108 Q70 72 138 94 Q205 46 276 86 Q342 56 410 78 Q468 58 536 92 V122 H4Z" fill="#DCEFE9"/><path d="M4 110 Q84 80 168 102 Q256 78 344 98 Q434 74 536 104 V122 H4Z" fill="#BEE0D5"/><path d="M126 68 Q192 26 244 64" fill="none" stroke="#3B749B" stroke-dasharray="4 5" stroke-width="1.9" stroke-linecap="round"/><path d="M235 64l10 1-5-9" fill="none" stroke="#3B749B" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M312 64 Q368 24 416 64" fill="none" stroke="#116358" stroke-dasharray="4 5" stroke-width="2.2" stroke-linecap="round"/><path d="M406 64l11 1-5-10" fill="none" stroke="#116358" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 122H536M22 128H518" stroke="#7EAAA5" stroke-width="1.5" stroke-linecap="round"/><g stroke="#275369" stroke-linejoin="round" stroke-width="1.9"><path d="M34 120V48H48V120M54 102V64H65V102" fill="#94B8CC"/><path d="M32 44H50V50H32ZM52 60H67V66H52Z" fill="#3B749B"/><path d="M20 122V86L52 70V86L84 70V86L116 70V122Z" fill="#EDF5FA"/><path d="M20 113H116V122H20Z" fill="#82A9BC"/><path d="M30 94h11v10H30ZM50 94h11v10H50ZM70 94h11v10H70Z" fill="#6FA3BB"/><path d="M92 122V94H108V122" fill="#365D78"/></g><g stroke="#275369" stroke-linejoin="round" stroke-width="1.9"><rect x="234" y="66" width="84" height="56" rx="3" fill="#FFFFFF"/><path d="M230 66H322L316 55H236Z" fill="#3B749B"/><rect x="245" y="76" width="24" height="17" rx="2" fill="#DCECF5"/><rect x="283" y="76" width="24" height="17" rx="2" fill="#DCECF5"/><rect x="266" y="100" width="20" height="22" fill="#82A9BC"/><text x="276" y="63" text-anchor="middle" font-size="7.5" font-weight="700" fill="#FFFFFF" stroke="none">CNPJ</text></g><g stroke="#17534F" stroke-linejoin="round" stroke-width="1.7"><rect x="334" y="96" width="38" height="21" rx="2" fill="#FFFFFF"/><path d="M372 117V102H384L393 111V117Z" fill="#116358"/><circle cx="345" cy="119" r="4.8" fill="#FFFFFF"/><circle cx="382" cy="119" r="4.8" fill="#FFFFFF"/><path d="M346 109V100H357V109Z" fill="#E0EFEC" stroke="#116358" stroke-width="1.2"/></g><g fill="#2E7D67"><ellipse cx="416" cy="96" rx="9" ry="18"/><ellipse cx="514" cy="92" rx="10" ry="20"/></g><g stroke="#134F4B" stroke-width="1.8" fill="none" stroke-linecap="round"><path d="M416 122V90M514 122V86"/></g><g stroke="#17534F" stroke-linejoin="round" stroke-width="1.9"><path d="M428 122V90L456 66 484 90V122Z" fill="#FFFFFF"/><path d="M484 122V90H504V122Z" fill="#B7DDD1"/><path d="M456 66H484L508 90H484Z" fill="#358472"/><path d="M423 90L456 62 489 90H482L456 69 431 90Z" fill="#116358"/><path d="M446 122V99H460V122Z" fill="#E4B661"/><rect x="466" y="99" width="11" height="11" fill="#B2D9DE"/></g><path d="M486 58Q473 44 473 35A13 13 0 0 1 499 35Q499 44 486 58Z" fill="#C85A32"/><circle cx="486" cy="35" r="4.8" fill="#FFFFFF"/><rect x="444" y="8" width="84" height="17" rx="8.5" fill="#C85A32"/><text x="486" y="19.5" text-anchor="middle" font-size="8.8" font-weight="700" fill="#FFFFFF">DESTINO IBS</text><g text-anchor="middle"><text x="68" y="143" font-size="11.5" font-weight="700" fill="#0F2942">Joinville</text><text x="68" y="156" font-size="9.5" fill="#52687B">Fábrica (origem)</text><text x="276" y="143" font-size="11.5" font-weight="700" fill="#0F2942">Itajaí</text><text x="276" y="156" font-size="9.5" fill="#52687B">Atacadista online (CNPJ)</text><text x="466" y="143" font-size="11.5" font-weight="700" fill="#116358">Navegantes</text><text x="466" y="156" font-size="9.5" font-weight="600" fill="#C85A32">Entrega · Fica o IBS</text></g></svg></div>',
 '</div>',

 '<h3 id="demPibConsumoTitulo" class="dem-subtitulo-secao dcm-pib-titulo">O tamanho do PIB representa o poder de consumo da cidade?</h3>',
 '<div class="dcm-pib-intro">',
 ' <p>Não necessariamente. O PIB municipal mede toda a produção agropecuária, de serviços, da indústria, do setor público e da tributação indireta registrada na cidade. Este último indicador, de tributação, costuma se destacar e elevar muito o PIB de uma cidade que goza de benefícios fiscais, por exemplo, pois significa que muitas empresas operam emitindo notas naquele local apenas para usufruir de vantagem tributária.</p>',
 ' <p>Por outro lado, se os setores produtivos representam uma boa fatia do PIB municipal, aumenta a correlação entre produção e capacidade de consumo. Ainda que não seja um dado totalmente fiel, é um bom indicador.</p>',
 ' <p class="dcm-fatia-titulo">Vejamos a fatia de <strong id="dcmFatiaCidade">Itajaí-SC</strong> comparando alguns dados:</p>',
 '</div>',
 '<div class="dcm-pib-split">',
 ' <div class="dcm-pib-tabela-col">',
 ' <div class="dcm-fatia-wrap">',
 ' <table class="dcm-fatia-tbl" aria-label="Comparativo da participação do município na UF e no Brasil">',
 ' <thead><tr><th scope="col">Indicador</th><th scope="col">Na UF (<span id="dcmFatiaUfCol">SC</span>)</th><th scope="col">No Brasil</th></tr></thead>',
 ' <tbody id="dcmFatiaTbody"></tbody>',
 ' </table>',
 ' <p class="dcm-fatia-nota">Dados do IBGE (PIB de 2023, setores de 2021 e população estimada de 2026), da Receita Federal (IRPF e IRPJ de 2025), do Siconfi (ISS e cota-parte do ICMS de 2025) e do MTE (Novo Caged de out/2026). Os totais nacionais de IRPF e IRPJ incluem a arrecadação classificada como Exterior.</p>',
 ' </div>',
 ' </div>',
 ' <div class="dcm-pib-chart-col">',
 ' <div class="dcm-pib-chart-box">',
 ' <div class="dcm-pib-chart-head">',
 ' <div class="dcm-pib-head-row">',
 ' <h4>PIB Municipal por Setor</h4>',
 ' <div class="dcm-pib-ctrls">',
 ' <div class="dcm-seg" role="group" aria-label="Escala do gráfico do PIB">',
 ' <button type="button" data-dcm-escala="valor" aria-pressed="true">R$</button>',
 ' <button type="button" data-dcm-escala="pct" aria-pressed="false">%</button>',
 ' </div>',
 ' <div class="dcm-seg" role="group" aria-label="Base de preços do PIB">',
 ' <button type="button" data-dcm-preco="real" aria-pressed="true">Real</button>',
 ' <button type="button" data-dcm-preco="nominal" aria-pressed="false">Nominal</button>',
 ' </div>',
 ' </div>',
 ' </div>',
 ' <small id="dcmPibSetorSub">Evolução por setor em valores reais de dez/2026 (IPCA)</small>',
 ' </div>',
 ' <div class="dcm-pib-legend" aria-label="Legenda dos setores do PIB">',
 ' <span><i style="background:#116358"></i>Serviços</span>',
 ' <span><i style="background:#3B749B"></i>Indústria</span>',
 ' <span><i style="background:#68A38F"></i>Agropecuária</span>',
 ' <span><i style="background:#8FA7B8"></i>Adm. Pública</span>',
 ' <span><i style="background:#C85A32"></i>Impostos</span>',
 ' <span><i style="background:#0F2942"></i>PIB Total (2022–2023*)</span>',
 ' </div>',
 ' <svg id="dcmPibSetorSvg" class="dcm-pib-svg" role="img" aria-label="Gráfico de barras empilhadas do PIB municipal por setor de 2010 a 2021 e PIB total em 2022 e 2023"></svg>',
 ' <div id="dcmPibSetorTip" class="dcm-pib-tip" role="tooltip" hidden></div>',
 ' <p class="dcm-pib-foot">* Para 2022 e 2023, o IBGE divulgou apenas o PIB total municipal (barra inteira), sem abertura setorial. Passe o cursor sobre as barras para ver os valores.</p>',
 ' </div>',
 ' </div>',
 '</div>',

 '<div class="dcm-callout"><strong>A ideia central em uma frase:</strong> no IBS, o imposto fica na cidade onde o consumidor final compra, abastece, usa internet, constrói ou reforma, vai ao médico, viaja ou onde o governo realiza suas compras.</div>',

 '<div class="dem-consumo-bloco-dados">',
 ' <div class="dcm-pib-legado-oculto" hidden aria-hidden="true"><span id="demConsumoCidade"></span><span id="demConsumoPib"></span><span id="demConsumoPibPc"></span><span id="demConsumoPibNota"></span></div>',
 ' <div class="dem-consumo-bases is-single">',
 ' <div>',
 ' <h4>Renda e cesta de compras das famílias</h4>',
 ' <p>O <strong>Censo 2022</strong> mostra a renda média por morador em cada município, enquanto a <strong>Pesquisa de Orçamentos Familiares (POF 2024–2025)</strong> detalha como as famílias de cada faixa de renda dividem seus gastos entre alimentação, saúde, moradia, serviços e bens gerais — permitindo estimar quanto do consumo local realmente paga IBS.</p>',
 ' </div>',
 ' </div>',

 ' <div class="dem-consumo-cabecalho">',
 ' <h4>Como a fatia do município nas receitas sobre o consumo evolui</h4>',
 ' <label for="demConsumoAno" id="demConsumoAnoWrap">Ano da projeção </label>',
 ' </div>',
 ' <dl class="dem-consumo-valores dem-consumo-serie">',
 ' <div><dt>2025 · Realizado</dt><dd id="demConsumoRealizado">—</dd><dd>ISS e cota-parte do ICMS</dd></div>',
 ' <div><dt id="demConsumoRotuloBase">2026 · Estimativa</dt><dd id="demConsumoBase">—</dd><dd>ISS e cota-parte do ICMS</dd></div>',
 ' <div><dt><span id="demConsumoAnoFuturo">2040</span> · Projeção</dt><dd id="demConsumoFuturo">—</dd><dd>IBS municipal, cota estadual, transição e seguro</dd></div>',
 ' </dl>',
 ' <p class="dem-consumo-nota" id="demConsumoCobertura"></p>',

 ' <div class="dem-consumo-destino" aria-live="polite">',
 ' <div>',
 ' <h4>Peso estimado no IBS municipal de destino em <span id="demConsumoAnoDestino">2040</span></h4>',
 ' <p id="demConsumoModelo"></p>',
 ' </div>',
 ' <strong id="demConsumoPeso">—</strong>',
 ' </div>',
 '</div>',
 htmlMetodologiaPoderConsumo()
 ].join("\n");

 const wrap = el("demConsumoAnoWrap");
 if (wrap && selectAno) {
 wrap.appendChild(selectAno);
 } else if (wrap) {
 wrap.insertAdjacentHTML("beforeend",
 '<select id="demConsumoAno"><option>2033</option><option selected>2040</option><option>2050</option><option>2060</option><option>2070</option></select>');
 }

 secao.querySelectorAll("[data-dcm-preco]").forEach(btn => {
 btn.addEventListener("click", () => {
 pibConsumoModoPreco = btn.dataset.dcmPreco;
 secao.querySelectorAll("[data-dcm-preco]").forEach(b => b.setAttribute("aria-pressed", String(b === btn)));
 if (pibConsumoDadosAtuais) renderizarGraficoPibSetorial(contextoCidadeAtiva(), pibConsumoDadosAtuais);
 });
 });
 secao.querySelectorAll("[data-dcm-escala]").forEach(btn => {
 btn.addEventListener("click", () => {
 pibConsumoModoEscala = btn.dataset.dcmEscala;
 secao.querySelectorAll("[data-dcm-escala]").forEach(b => b.setAttribute("aria-pressed", String(b === btn)));
 const precoWrap = secao.querySelector("[data-dcm-preco]")?.parentElement;
 if (precoWrap) precoWrap.hidden = pibConsumoModoEscala === "pct";
 if (pibConsumoDadosAtuais) renderizarGraficoPibSetorial(contextoCidadeAtiva(), pibConsumoDadosAtuais);
 });
 });
 }

 function unificarSubmenuDemografia() {
 const lista = el("hfSub-demografia");
 if (!lista || lista.dataset.hfUnificado === "1") return;
 lista.dataset.hfUnificado = "1";
 const btnDados = lista.querySelector('button[data-pane="demografia"]');
 const btnConsumo = lista.querySelector('button[data-trilha-destino="demConsumoTitulo"]');
 const btnMetodo = lista.querySelector('button[data-trilha-destino="demMetodoTitulo"]');

 const btnDemografia = document.createElement("button");
 btnDemografia.type = "button";
 btnDemografia.dataset.trilhaDestino = "demBlocoTitulo";
 btnDemografia.setAttribute("aria-controls", "demBlocoTitulo");
 btnDemografia.title = "Demografia";
 btnDemografia.textContent = "Demografia";

 lista.replaceChildren();
 if (btnDados) lista.append(btnDados);
 lista.append(btnDemografia);
 if (btnConsumo) lista.append(btnConsumo);
 if (btnMetodo) lista.append(btnMetodo);
 }

 function reestruturarSecaoDemografia() {
 const sec = el("demografia");
 if (!sec || sec.dataset.hfDemUnificada === "1") return;
 sec.dataset.hfDemUnificada = "1";

 // 1. Oculta o cabeçalho duplicado (Município - UF) acima dos dados gerais na etapa Demografia
 const perfilHead = sec.querySelector("#hfPerfilMunicipio .hf-perfil-head");
 if (perfilHead) perfilHead.hidden = true;

 // 2. Unifica "Demografia e arrecadação", "Evolução da população" e "Pirâmide etária" no bloco "Demografia"
 const importancia = sec.querySelector(".dem-importancia");
 const impTitulo = el("demImportanciaTitulo");
 if (importancia && impTitulo && !el("demBlocoTitulo")) {
 const h2Dem = document.createElement("h2");
 h2Dem.id = "demBlocoTitulo";
 h2Dem.className = "dem-bloco-titulo";
 h2Dem.textContent = "Demografia";
 impTitulo.before(h2Dem);

 const h3Imp = document.createElement("h3");
 h3Imp.id = "demImportanciaTitulo";
 h3Imp.className = "dem-subtitulo-secao";
 h3Imp.textContent = "Por que entendê-la é importante?";
 impTitulo.replaceWith(h3Imp);
 }
 sec.setAttribute("aria-labelledby", "demBlocoTitulo");

 // 3. Exclui a frase "Nos gráficos abaixo..."
 importancia?.querySelector(".dem-leitura")?.remove();

 // 4. Realoca os botões (Município, Estado (UF), Brasil, % da pop., Habitantes) entre o subtítulo e o gráfico da pirâmide
 const demHead = sec.querySelector(".dem-head");
 const headTools = demHead?.querySelector(".dem-head-tools");
 const pyrCard = sec.querySelector(".dem-pyramid-card");
 const colsHead = pyrCard?.querySelector(".dem-pyramid-cols-head");
 if (headTools && pyrCard && colsHead) {
 colsHead.before(headTools);
 }
 // Exclui o título "Demografia · Estrutura Etária e Longo Prazo" e seu subtítulo
 demHead?.remove();

 // Garante remoção do subtítulo, do seletor de UF e posicionamento da régua de anos abaixo dos cards Razão idosos e Dependência de idosos
 el("demPiramideSub")?.remove();
 el("demUfWrap")?.remove();
 const ruler = sec.querySelector(".dem-inline-ruler");
 const summaryCard = sec.querySelector(".dem-summary-card");
 if (ruler && summaryCard && ruler.parentElement !== summaryCard) {
 summaryCard.append(ruler);
 }

 // 5. Exclui o parágrafo antigo acima do gráfico de evolução e insere #demProjecaoIntro
 const expSec = el("hfExplorador2100");
 const oldSintese = el("hfExpSintese");
 if (oldSintese) {
 oldSintese.hidden = true;
 oldSintese.textContent = "";
 }
 if (expSec && !el("demProjecaoIntro")) {
 const intro = document.createElement("div");
 intro.id = "demProjecaoIntro";
 intro.className = "dem-narrativa";
 expSec.before(intro);
 }

 // 6. Insere o texto dinâmico de comportamento da evolução (conexão com a pirâmide) após o gráfico de evolução
 if (expSec && !el("demEvolucaoAnalise")) {
 const analiseEv = document.createElement("div");
 analiseEv.id = "demEvolucaoAnalise";
 analiseEv.className = "dem-narrativa dem-narrativa-conexao";
 expSec.after(analiseEv);
 }

 // 7. Substitui "Síntese do Exercício" por "População" ao lado da pirâmide
 const sumTitle = sec.querySelector(".dem-summary-head h3");
 if (sumTitle) sumTitle.textContent = "População";

 // 8. Insere o texto de envelhecimento e explicação dos 4 critérios após o gráfico da pirâmide
 const mainGrid = sec.querySelector(".dem-main-grid");
 if (mainGrid && !el("demEnvelhecimentoAnalise")) {
 const analiseEnv = document.createElement("div");
 analiseEnv.id = "demEnvelhecimentoAnalise";
 analiseEnv.className = "dem-narrativa dem-narrativa-envelhecimento";
 mainGrid.after(analiseEnv);
 }

 // 9. Reestrutura o bloco Poder de Consumo em linguagem acessível e didática
 reestruturarPoderConsumo();

 // 10. Observadores leves para manter textos dinâmicos e alinhamento sempre sincronizados
 let timerEvo = null;
 const agendarTextosEvo = () => {
 clearTimeout(timerEvo);
 timerEvo = setTimeout(() => {
 const ctx = contextoCidadeAtiva();
 const serieMap = obterSeriePopAtual(ctx.codigo);
 atualizarTextoProjecao(ctx, serieMap);
 atualizarTextoEvolucao(ctx, serieMap);
 if (el("dcmFatiaTbody")) {
 const cod = Number(String(ctx.codigo || "").replace(/\D/g, ""));
 const issIcms = cod ? calcularFatiasIssIcms(cod, ctx.uf) : null;
 renderizarTabelaFatiasConsumo(
 ctx,
 pibConsumoDadosAtuais?.codigo_ibge === cod ? pibConsumoDadosAtuais : null,
 issIcms,
 irConsumoDadosAtuais?.codigo_ibge === cod ? irConsumoDadosAtuais : null,
 cod ? calcularFatiaPopulacao(cod, ctx.uf) : null
 );
 }
 }, 40);
 };

 let timerEnv = null;
 const agendarTextoEnv = () => {
 clearTimeout(timerEnv);
 timerEnv = setTimeout(() => {
 atualizarTextoEnvelhecimento();
 alinharColunaLateralPiramide();
 }, 40);
 };

 const marcosBody = el("hfExpMarcosBody");
 if (marcosBody && typeof MutationObserver === "function") {
 new MutationObserver(agendarTextosEvo).observe(marcosBody, { childList: true, subtree: true, characterData: true });
 }
 const pyrWatchTargets = [el("demPiramideTitulo"), el("demPopTotalBadge"), el("demIdadeMediana")].filter(Boolean);
 if (pyrWatchTargets.length && typeof MutationObserver === "function") {
 const obsEnv = new MutationObserver(agendarTextoEnv);
 for (const alvo of pyrWatchTargets) {
 obsEnv.observe(alvo, { childList: true, subtree: true, characterData: true });
 }
 }
 if (pyrCard && typeof ResizeObserver === "function") {
 new ResizeObserver(alinharColunaLateralPiramide).observe(pyrCard);
 }
 window.addEventListener("resize", alinharColunaLateralPiramide);
 window.addEventListener("hf:demografia-atualizada", agendarTextosEvo);
 window.addEventListener("hf:projecao-atualizada", () => {
 agendarTextosEvo();
 agendarTextoEnv();
 });
 el("municipioConsulta")?.addEventListener("change", () => {
 agendarTextosEvo();
 agendarTextoEnv();
 atualizarBlocoPibConsumo();
 });
 window.addEventListener("painel-ibs-pronto", () => {
 cacheIssIcmsTotais = null;
 cachePopTotais = null;
 atualizarBlocoPibConsumo();
 });

 // Render inicial de fallback antes mesmo da primeira resposta assíncrona
 agendarTextosEvo();
 agendarTextoEnv();
 }

 function resolver(id, aba) {
 const etapa = porId(id);
 if (!etapa || !permite("diagnosticoMunicipal")) return null;
 if (aba && (!etapa.abas?.includes(aba) || !permite(aba))) return null;
 const alvo = aba || primeiraAba(etapa);
 return alvo ? { id, alvo } : null;
 }

 function inclui(aba) {
 return !ativa || !!ativa.abas?.includes(aba);
 }

 function rota(codigo, aba) {
 if (!ativa) return null;
 const capitulo = ativa.abas?.includes(aba) && aba !== primeiraAba(ativa) ? "/" + aba : "";
 return "#trilha/" + codigo + "/" + ativa.id + capitulo;
 }

 function cards() {
 return '<section class="hf-hub-pillar" aria-labelledby="hfTrilhaRotulo">' +
 '<div class="hf-hub-pillar-head"><h3 id="hfTrilhaRotulo">Trilha da Reforma</h3></div>' +
 '<nav id="hfTrilhaCards" aria-label="Etapas da Trilha da Reforma">' +
 etapas.map(etapa =>
 '<button type="button" data-trilha-etapa="' + etapa.id + '">' +
 '<span class="trilha-card-top"><svg viewBox="0 0 24 24" aria-hidden="true">' + etapa.desenho +
 '</svg><span>' + numero(etapa) + '</span>' + seta + '</span>' +
 '<strong>' + etapa.titulo + '</strong><span class="trilha-descricao">' +
 etapa.descricao + '</span><small hidden>Restrito ao plano</small></button>'
 ).join("") + '</nav></section>';
 }

 function expandir(etapa) {
 for (const [grupo, botao] of grupos) {
 const aberto = grupo === etapa;
 botao.setAttribute("aria-expanded", String(aberto));
 submenu(grupo).hidden = !aberto;
 }
 }

 function fecharMenuMovel() {
 el("hfTrilhaMenu").setAttribute("aria-expanded", "false");
 }

 function iniciarLateral() {
 unificarSubmenuDemografia();
 const nav = el("hfTrilhaLateral"), menu = el("hfTrilhaMenu");
 menu.addEventListener("click", () => {
 menu.setAttribute("aria-expanded", String(menu.getAttribute("aria-expanded") !== "true"));
 });
 el("hfSidebarNavHost").addEventListener("keydown", evento => {
 if (evento.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
 fecharMenuMovel();
 menu.focus();
 }
 });
 for (const etapa of etapas) {
 const lista = submenu(etapa);
 const botao = document.createElement("button");
 botao.type = "button";
 botao.className = "trilha-grupo";
 botao.title = etapa.titulo;
 botao.setAttribute("aria-label", numero(etapa) + " " + etapa.titulo);
 botao.setAttribute("aria-controls", lista.id);
 botao.setAttribute("aria-expanded", "false");
 botao.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + etapa.desenho +
 '</svg><span class="hf-nav-label">' + etapa.titulo + '</span>';
 botao.addEventListener("click", () => {
 if (!primeiraAba(etapa)) {
 window.hfAccessControl?.notificarAcessoRestrito?.(autorizacao(etapa)[0]);
 return;
 }
 const recolhido = el("hfAppShell").classList.contains("is-collapsed") &&
 window.matchMedia("(min-width: 58.01rem)").matches;
 if (recolhido) el("hfBtnToggleSidebar").click();
 expandir(recolhido || lista.hidden ? etapa : null);
 botao.focus({preventScroll: true});
 });
 // Os capítulos com data-pane mantêm o controle de acesso e a rolagem do painel.
 lista.addEventListener("click", evento => {
 const item = evento.target.closest("button[data-trilha-destino]");
 if (!item || lista.hidden) {
 if (evento.target.closest("button[data-pane]")) marcarAtalho(etapa, null);
 return;
 }
 fecharMenuMovel();
 window.hfPainelInicial.abrirEtapa(etapa.id, { destino: item.dataset.trilhaDestino });
 });
 grupos.set(etapa, botao);
 nav.append(botao, lista);
 }
 }

 function atualizarGrupos() {
 const lista = el("hfSub-dados");
 lista.replaceChildren();
 for (const [tema, titulo] of window.hfCompilados?.opcoes() || []) {
 const item = document.createElement("button");
 item.type = "button";
 item.dataset.trilhaDestino = tema;
 item.textContent = titulo;
 item.setAttribute("aria-controls", "hfTrilhaDados");
 lista.append(item);
 }
 for (const [etapa, botao] of grupos) {
 const restrito = !primeiraAba(etapa);
 botao.setAttribute("aria-disabled", String(restrito));
 botao.classList.toggle("hf-pane-locked", restrito);
 if (restrito && !submenu(etapa).hidden) expandir(null);
 }
 }

 function marcarAtalho(etapa, destino) {
 submenu(etapa).querySelectorAll("[data-trilha-destino]").forEach(item => {
 item.setAttribute("aria-current", String(item.dataset.trilhaDestino === destino));
 });
 }

 function menuLateral() {
 fecharMenuMovel();
 expandir(ativa);
 for (const [etapa, botao] of grupos) {
 botao.setAttribute("aria-current", ativa === etapa ? "step" : "false");
 marcarAtalho(etapa, ativa === etapa ? destinoPendente : null);
 }
 }

 function centralizarEtapa() {
 const nav = el("hfTrilhaNav");
 const selecionado = nav.querySelector('[aria-current="step"]');
 if (selecionado) nav.scrollLeft = selecionado.offsetLeft - (nav.clientWidth - selecionado.offsetWidth) / 2;
 }

 function botaoDaBarra(etapa, indice) {
 const titulo = escHtml(etapa.titulo);
 const palavras = titulo.split(" ");
 const corte = etapa.quebraApos;
 const rotulo = corte ? palavras.slice(0, corte).join(" ") + "<br>" + palavras.slice(corte).join(" ") : titulo;
 return '<button type="button" data-trilha-etapa="' + etapa.id + '" aria-label="' + titulo + '"' +
 (etapa === ativa ? ' aria-current="step"' : '') + ' aria-disabled="' + !primeiraAba(etapa) + '">' +
 '<svg class="trilha-icone" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
 (etapa.desenhoBarra || etapa.desenho) + '</svg><span>' + rotulo + '</span>' +
 (indice < etapas.length - 1 ? avanco : '') + '</button>';
 }

 function navegarPelaBarra(evento) {
 if (evento.altKey || evento.ctrlKey || evento.metaKey || evento.shiftKey ||
 !["ArrowLeft", "ArrowRight", "Home", "End"].includes(evento.key)) return;
 const nav = evento.currentTarget;
 const botoes = Array.from(nav.querySelectorAll('button[aria-disabled="false"]'));
 const atual = botoes.indexOf(evento.target);
 if (atual < 0) return;
 evento.preventDefault();
 const destino = evento.key === "Home" ? 0 : evento.key === "End" ? botoes.length - 1 :
 atual + (evento.key === "ArrowRight" ? 1 : -1);
 if (destino === atual || !botoes[destino]) return;
 // A troca de etapa recria a barra e normalmente leva o foco ao título da página.
 if (window.hfPainelInicial.abrirEtapa(botoes[destino].dataset.trilhaEtapa)) {
 nav.querySelector('[aria-current="step"]')?.focus({preventScroll: true});
 }
 }

 function botoesDeEtapa() {
 const nav = el("hfTrilhaNav");
 if (!nav || !ativa) return;
 nav.innerHTML = etapas.map(botaoDaBarra).join("");
 centralizarEtapa();
 const disponiveis = etapas.filter(primeiraAba);
 const i = disponiveis.indexOf(ativa);
 const anterior = disponiveis[i - 1], proxima = disponiveis[i + 1];
 const botao = (etapa, volta) => etapa ?
 '<button type="button" data-trilha-etapa="' + etapa.id + '">' +
 (volta ? '← ' : '') + etapa.titulo + (volta ? '' : ' →') + '</button>' :
 '<button type="button" data-trilha-inicio>' + (volta ? '← Painel Inicial' : 'Voltar ao Painel Inicial →') + '</button>';
 el("hfTrilhaRodape").innerHTML = botao(anterior, true) + botao(proxima, false);
 }

 function estadoPreferencias(resultado) {
 if (!ativa) return;
 const info = resultado || window.hfPreferenciasTrilha?.estado();
 const pronto = municipioPronto();
 const salvar = el("hfTrilhaSalvar"), restaurar = el("hfTrilhaRestaurar");
 const editar = el("hfTrilhaBarra").querySelector("[data-hf-open-premissas]");
 const status = el("hfTrilhaStatus");
 editar.hidden = salvar.hidden = status.hidden = ativa.id === "demografia";
 salvar.disabled = !pronto || !info?.disponivel;
 restaurar.hidden = !pronto || !info?.salva;
 restaurar.disabled = salvar.disabled;
 editar.disabled = !pronto || typeof window.hfAbrirPremissasModal !== "function";
 status.textContent = status.hidden ? "" : !pronto ? "Carregando município…" :
 resultado?.mensagem || (!info?.disponivel ? info?.mensagem || "Salvamento indisponível." :
 info.salva ? "Há uma simulação salva para este município neste navegador." :
 "As premissas ficam salvas neste navegador, por conta e município.");
 }

 function municipioPronto() {
 return !!window.__PAINEL_IBS_PRONTO__ && !!codigoAlvo &&
 String(window.hfProjApi?.codigoMunicipioAtivo?.()) === codigoAlvo;
 }

 function limparDocumento() {
 documentoAtual = null;
 el("hfTrilhaDocumento").querySelectorAll("textarea").forEach(campo => { campo.value = ""; });
 el("hfTrilhaRascunhoStatus").textContent = "";
 }

 function abrirDocumento(cidade) {
 const uid = window.__HF_USER_ATUAL__?.auth_user_id || (window.SupabaseIBS?.isLocalMode?.() ? "mac" : null);
 if (!uid || !permite("equilibrioFiscal")) return;
 const chave = uid + "/" + codigoAlvo;
 el("hfTrilhaDocumentoTitulo").textContent = cidade;
 if (documentoAtual === chave) return;
 documentoAtual = chave;
 const texto = rascunhos.get(chave) || window.hfPreferenciasTrilha?.lerRascunho();
 el("hfTrilhaDocumento").querySelectorAll("textarea").forEach(campo => {
 campo.value = texto?.[campo.dataset.rascunho] || "";
 });
 el("hfTrilhaRascunhoStatus").textContent = rascunhos.has(chave) ?
 "Alterações ainda não salvas." : texto ? "Rascunho recuperado deste navegador." :
 "O rascunho é salvo separadamente da simulação.";
 }

 function textoDocumento() {
 const texto = {};
 el("hfTrilhaDocumento").querySelectorAll("textarea").forEach(campo => {
 texto[campo.dataset.rascunho] = campo.value;
 });
 return texto;
 }

 function atualizarPagina() {
 if (!ativa) return;
 const pronto = municipioPronto() && !!primeiraAba(ativa);
 const dados = el("hfTrilhaDados"), doc = el("hfTrilhaDocumento");
 el("hfTrilhaSubdivisoes").hidden = !pronto || ativa.id !== "receitas";
 dados.hidden = !pronto || ativa.id !== "dados";
 doc.hidden = !pronto || ativa.id !== "diagnostico";
 el("hfTrilhaLocal").textContent = "";
 if (!pronto) return;
 const sel = el("municipioConsulta");
 const cidade = sel.options[sel.selectedIndex].textContent.trim() + " - " + el("ufConsulta").value;
 el("hfTrilhaLocal").textContent = cidade;
 if (ativa.id === "demografia") {
 const ctx = contextoCidadeAtiva();
 const serieMap = obterSeriePopAtual(ctx.codigo);
 atualizarTextoProjecao(ctx, serieMap);
 atualizarTextoEvolucao(ctx, serieMap);
 atualizarTextoEnvelhecimento();
 alinharColunaLateralPiramide();
 atualizarBlocoPibConsumo();
 }
 if (!dados.hidden) {
 if (window.hfCompilados) window.hfCompilados.renderizar(dados, destinoPendente);
 else dados.textContent = "Não foi possível carregar as planilhas. Recarregue a página.";
 }
 if (!doc.hidden) abrirDocumento(cidade);
 ultimoModelo = model;
 }

 function atualizarAcesso() {
 if (!el("hfTrilhaBarra")) return;
 const assinatura = etapas.map(e => autorizacao(e).filter(permite).join(",")).join("|");
 const mudou = ultimaPermissao !== assinatura;
 ultimaPermissao = assinatura;
 if (!permite("equilibrioFiscal")) {
 rascunhos.clear();
 limparDocumento();
 }
 if (mudou) atualizarGrupos();
 if (ativa && mudou) botoesDeEtapa();
 document.querySelectorAll("#hfTrilhaCards [data-trilha-etapa], #hfTrilhaNav [data-trilha-etapa]").forEach(botao => {
 const etapa = porId(botao.dataset.trilhaEtapa);
 const restrito = !primeiraAba(etapa);
 botao.setAttribute("aria-disabled", String(restrito));
 const aviso = botao.querySelector("small");
 if (aviso) aviso.hidden = !restrito;
 });
 if (!ativa || !mudou) return;
 if (!primeiraAba(ativa)) {
 ativar(null);
 if (permite("diagnosticoMunicipal") || window.hfAccessControl?.acessoValidado?.()) window.hfPainelInicial?.abrir();
 return;
 }
 atualizarPagina();
 estadoPreferencias();
 }

 function ativar(id, codigo, destino) {
 destinoPendente = destino || null;
 ativa = porId(id) || null;
 codigoAlvo = ativa ? String(codigo) : null;
 ultimoModelo = null;
 if (!el("hfTrilhaBarra")) return;
 if (ativa) document.body.dataset.trilha = ativa.id;
 else delete document.body.dataset.trilha;
 el("hfTrilhaBarra").hidden = el("hfTrilhaRodape").hidden = !ativa;
 el("hfTrilhaSubdivisoes").hidden = el("hfTrilhaDados").hidden = el("hfTrilhaDocumento").hidden = true;
 el("hfTrilhaDados").replaceChildren();
 limparDocumento();
 menuLateral();
 if (!ativa) return;
 el("hfTrilhaTitulo").textContent = ativa.titulo;
 botoesDeEtapa();
 el("hfTrilhaLocal").textContent = "";
 estadoPreferencias();
 }

 function iniciar() {
 reestruturarSecaoDemografia();
 const barra = el("hfTrilhaBarra");
 if (!barra) return;
 iniciarLateral();
 const nav = el("hfTrilhaNav");
 nav.addEventListener("keydown", navegarPelaBarra);
 if (typeof ResizeObserver === "function") new ResizeObserver(centralizarEtapa).observe(nav);
 const doc = el("hfTrilhaDocumento");
 doc.addEventListener("focusin", evento => {
 if (ativa?.id === "diagnostico" && evento.target.dataset.rascunho) marcarAtalho(ativa, evento.target.id);
 });
 doc.addEventListener("input", () => {
 if (!documentoAtual || !permite("equilibrioFiscal")) return;
 rascunhos.set(documentoAtual, textoDocumento());
 el("hfTrilhaRascunhoStatus").textContent = "Alterações ainda não salvas.";
 });
 el("hfTrilhaGravarTexto").addEventListener("click", () => {
 if (!documentoAtual || !municipioPronto() || !permite("equilibrioFiscal")) return;
 const ok = window.hfPreferenciasTrilha?.salvarRascunho(textoDocumento());
 if (ok) rascunhos.delete(documentoAtual);
 el("hfTrilhaRascunhoStatus").textContent = ok ? "Rascunho salvo neste navegador." :
 "Falha ao salvar. Mantenha a página aberta e confira o armazenamento do navegador.";
 });
 for (const acao of ["Salvar", "Restaurar"]) {
 el("hfTrilha" + acao).addEventListener("click", () => {
 if (!ativa || !municipioPronto() || !primeiraAba(ativa)) return;
 const resultado = window.hfPreferenciasTrilha?.[acao.toLowerCase()]();
 estadoPreferencias(resultado);
 if (resultado?.ok && acao === "Restaurar") atualizarPagina();
 });
 }
 document.querySelector("#hfDashboardView main").addEventListener("click", evento => {
 const alvo = evento.target.closest("[data-trilha-etapa],[data-trilha-inicio]");
 if (!ativa || !alvo) return;
 if (alvo.hasAttribute("data-trilha-inicio")) window.hfPainelInicial.abrir();
 else window.hfPainelInicial.abrirEtapa(alvo.dataset.trilhaEtapa);
 });
 window.addEventListener("hf:projecao-atualizada", () => {
 if (!ativa || !ultimoModelo || ultimoModelo === model || !primeiraAba(ativa)) return;
 const codigo = window.hfProjApi?.codigoMunicipioAtivo?.();
 if (!codigo || !window.__PAINEL_IBS_PRONTO__) return;
 // O próprio painel também pode mudar a localidade sem reabrir a etapa.
 if (codigoAlvo !== String(codigo)) {
 codigoAlvo = String(codigo);
 limparDocumento();
 estadoPreferencias();
 }
 atualizarPagina();
 });
 }

 window.hfTrilha = {
 cards, resolver, inclui, rota, ativar, atualizarAcesso,
 fecharMenuMovel,
 marcarPlanilha: tema => marcarAtalho(porId("dados"), tema),
 etapaDaAba: aba => etapas.find(e => e.abas?.includes(aba))?.id,
 existe: id => !!porId(id),
 restricao: id => porId(id) ? autorizacao(porId(id))[0] : null,
 atual: () => ativa?.id,
 pronta() {
 if (!ativa) return;
 centralizarEtapa();
 atualizarPagina();
 estadoPreferencias();
 const destino = destinoPendente;
 destinoPendente = null;
 el("hfTrilhaTitulo")?.focus({ preventScroll: true });
 if (ativa.id === "demografia") {
 const realinharDem = () => {
 alinharColunaLateralPiramide();
 if (pibConsumoDadosAtuais) renderizarGraficoPibSetorial(contextoCidadeAtiva(), pibConsumoDadosAtuais);
 };
 requestAnimationFrame(realinharDem);
 setTimeout(realinharDem, 180);
 }
 if (!destino || ativa.id === "dados") return;
 const alvo = el(destino), etapa = ativa;
 if (!alvo || !Array.from(submenu(etapa).querySelectorAll("[data-trilha-destino]"))
 .some(item => item.dataset.trilhaDestino === destino)) return;
 // O controlador do painel volta ao topo ao abrir a etapa. Posicione depois.
 requestAnimationFrame(() => {
 if (ativa !== etapa || !municipioPronto() || !primeiraAba(etapa)) return;
 if (alvo.tagName !== "TEXTAREA") alvo.tabIndex = -1;
 alvo.focus({preventScroll: true});
 alvo.scrollIntoView({block: "start"});
 });
 }
 };
 if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
 else iniciar();
})();
