
(function(){
 function initModernizacao(){
  // 1. Barra superior sticky agrupando seletores + abas
  const seletores = document.querySelector('.seletores-localidade');
  const abas = document.querySelector('nav.abas-principais');
  if(seletores && abas && !document.querySelector('.hf-sticky-bar')){
   const sticky = document.createElement('div');
   sticky.className = 'hf-sticky-bar';
   seletores.parentNode.insertBefore(sticky, seletores);
   sticky.appendChild(seletores);
   sticky.appendChild(abas);
   window.addEventListener('scroll', () => {
    sticky.classList.toggle('is-stuck', window.scrollY > 120);
   }, {passive:true});
  }

  // 2. Faixa de KPIs Executivos na aba Projeção
  const projecao = document.getElementById('projecao');
  const projFig = projecao && projecao.querySelector('.proj-fig');
  let kpiStrip = document.getElementById('hfKpiStrip');
  if(projecao && projFig && !kpiStrip){
   kpiStrip = document.createElement('section');
   kpiStrip.id = 'hfKpiStrip';
   kpiStrip.className = 'hf-kpi-strip';
   kpiStrip.setAttribute('aria-label', 'Resumo executivo da projeção');
   kpiStrip.innerHTML = `
    <div class="hf-kpi">
     <span class="hf-kpi-label" id="hfKpi1Label">Impacto no ano selecionado</span>
     <span class="hf-kpi-value" id="hfKpi1Val">—</span>
     <span class="hf-kpi-sub" id="hfKpi1Sub">Comparação com o cenário sem reforma</span>
    </div>
    <div class="hf-kpi">
     <span class="hf-kpi-label">Receita prevista em 2033</span>
     <span class="hf-kpi-value" id="hfKpi2Val">—</span>
     <span class="hf-kpi-sub" id="hfKpi2Sub">Primeiro ano sem ISS e ICMS</span>
    </div>
    <div class="hf-kpi">
     <span class="hf-kpi-label">Proteção do Seguro-Receita</span>
     <span class="hf-kpi-value" id="hfKpi3Val">—</span>
     <span class="hf-kpi-sub" id="hfKpi3Sub">Acumulado 2029–2096</span>
    </div>`;
   projecao.insertBefore(kpiStrip, projFig);
  }

  function atualizarKPIs(){
   const anoSel = document.getElementById('projAno')?.value || '';
   const pct = document.getElementById('projPercentual');
   const mont = document.getElementById('projMontante');
   const k1Label = document.getElementById('hfKpi1Label');
   const k1Val = document.getElementById('hfKpi1Val');
   const k1Sub = document.getElementById('hfKpi1Sub');
   if(k1Val && pct){
    k1Label.textContent = anoSel ? `Impacto em ${anoSel}` : 'Impacto no ano selecionado';
    k1Val.textContent = pct.textContent.trim() || '—';
    k1Val.classList.toggle('is-gain', pct.dataset.sinal === 'alta');
    k1Val.classList.toggle('is-loss', pct.dataset.sinal === 'queda');
    k1Sub.textContent = mont ? `${mont.textContent.trim()} vs. sem reforma` : '';
   }

   // Busca linha de 2033 na tabela anual
   const k2Val = document.getElementById('hfKpi2Val');
   const k2Sub = document.getElementById('hfKpi2Sub');
   const linhas = document.querySelectorAll('#anoRows tr');
   let achou2033 = false;
   linhas.forEach(tr => {
    const c0 = tr.cells[0]?.textContent?.trim();
    if(c0 === '2033'){
     achou2033 = true;
     const totalCell = tr.cells[tr.cells.length - 1];
     const valorTxt = totalCell?.querySelector('b, span')?.textContent?.trim() || totalCell?.textContent?.trim() || '—';
     const varTxt = totalCell?.querySelector('.variacao')?.textContent?.trim() || '';
     const unid = document.querySelector('[data-unidade]')?.textContent?.trim() || '';
     if(k2Val) k2Val.textContent = `R$ ${valorTxt} mi`;
     if(k2Sub) k2Sub.textContent = `Fim do ISS/ICMS · ${varTxt ? varTxt + ' ante 2032 · ' : ''}${unid}`;
    }
   });
   if(!achou2033 && k2Val) k2Val.textContent = '—';

   // Seguro acumulado + posição
   const k3Val = document.getElementById('hfKpi3Val');
   const k3Sub = document.getElementById('hfKpi3Sub');
   const sumEl = document.getElementById('sum');
   const posEl = document.getElementById('pos');
   const anoFila = document.getElementById('anoIndicadores')?.value || '';
   if(k3Val && sumEl){
    k3Val.textContent = sumEl.textContent.trim() || '—';
    const posTxt = posEl?.textContent?.trim();
    k3Sub.textContent = posTxt && posTxt !== '—'
     ? `Posição na fila (${anoFila}): ${posTxt}`
     : 'Acumulado 2029–2096';
   }

   // Atualiza pílula de marco ativa
   document.querySelectorAll('.hf-marco-btn').forEach(btn => {
    btn.classList.toggle('is-active', btn.dataset.ano === anoSel);
   });
  }

  // 3. Marcos clicáveis da Reforma
  const evolucao = document.querySelector('.proj-evolucao');
  const svgGraf = document.getElementById('linhasReceita');
  if(evolucao && svgGraf && !document.getElementById('hfMarcos')){
   const marcos = [
    {ano:'2029', rotulo:'2029 · Início'},
    {ano:'2033', rotulo:'2033 · Fim ISS/ICMS'},
    {ano:'2040', rotulo:'2040 · Médio prazo'},
    {ano:'2078', rotulo:'2078 · Fim do Fundo'},
    {ano:'2097', rotulo:'2097 · Pleno'}
   ];
   const bar = document.createElement('div');
   bar.id = 'hfMarcos';
   bar.className = 'hf-marcos';
   bar.innerHTML = '<span class="hf-marcos-label">Ir para marco:</span>' +
    marcos.map(m => `<button type="button" class="hf-marco-btn" data-ano="${m.ano}">${m.rotulo}</button>`).join('');
   evolucao.insertBefore(bar, svgGraf);

   bar.addEventListener('click', e => {
    const btn = e.target.closest('.hf-marco-btn');
    if(!btn) return;
    const alvo = parseInt(btn.dataset.ano, 10);
    const hor = document.getElementById('horizonteGrafico');
    const selAno = document.getElementById('projAno');
    if(hor && parseInt(hor.value, 10) < alvo){
     hor.value = alvo <= 2080 ? '2080' : '2100';
     hor.dispatchEvent(new Event('change', {bubbles:true}));
    }
    setTimeout(() => {
     if(selAno){
      selAno.value = String(alvo);
      selAno.dispatchEvent(new Event('change', {bubbles:true}));
     }
     atualizarKPIs();
    }, 30);
   });
  }

  // 4. Tooltip flutuante no gráfico SVG
  if(svgGraf && !document.getElementById('hfTooltip')){
   const tip = document.createElement('div');
   tip.id = 'hfTooltip';
   tip.className = 'hf-tooltip';
   tip.setAttribute('aria-hidden', 'true');
   document.body.appendChild(tip);

   let raf = 0;
   svgGraf.addEventListener('pointermove', e => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
     const ano = document.getElementById('projAno')?.value;
     const com = document.getElementById('projCom')?.textContent?.trim();
     const sem = document.getElementById('projSem')?.textContent?.trim();
     const pct = document.getElementById('projPercentual');
     const mont = document.getElementById('projMontante')?.textContent?.trim();
     if(!ano || !com) return;

     const isLoss = pct?.dataset?.sinal === 'queda';
     tip.innerHTML = `
      <div class="hf-tooltip-ano">Ano ${ano}</div>
      <div class="hf-tooltip-row"><span>Com reforma</span><b>${com}</b></div>
      <div class="hf-tooltip-row"><span>Sem reforma</span><b>${sem}</b></div>
      <div class="hf-tooltip-diff ${isLoss ? 'is-loss' : ''}">${pct?.textContent?.trim() || ''} (${mont || ''})</div>`;
     tip.classList.add('is-visible');

     const pad = 16;
     const rect = tip.getBoundingClientRect();
     let left = e.clientX + pad;
     let top = e.clientY - rect.height - 12;
     if(left + rect.width > window.innerWidth - 10) left = e.clientX - rect.width - pad;
     if(top < 10) top = e.clientY + pad;
     tip.style.left = left + 'px';
     tip.style.top = top + 'px';
    });
   });
   svgGraf.addEventListener('pointerleave', () => tip.classList.remove('is-visible'));
  }

  // 5. Destaque cruzado na composição (#projFaixa <-> #projParcelas)
  const faixa = document.getElementById('projFaixa');
  const parcelas = document.getElementById('projParcelas');
  function organizarParcelas(){
   if(!parcelas) return;
   Array.from(parcelas.children).forEach((el, idx) => {
    el.classList.add('hf-parcela-item');
    el.dataset.idx = String(idx);
   });
  }
  function destacarIndice(idx){
   if(!faixa || !parcelas) return;
   const ativo = idx !== null && idx !== undefined;
   faixa.classList.toggle('has-hover', ativo);
   parcelas.classList.toggle('has-hover', ativo);
   Array.from(faixa.children).forEach((s, i) => s.classList.toggle('is-hl', ativo && i === idx));
   parcelas.querySelectorAll('.hf-parcela-item').forEach((p, i) => p.classList.toggle('is-hl', ativo && i === idx));
  }
  if(faixa && parcelas){
   faixa.addEventListener('pointerover', e => {
    const sp = e.target.closest('span');
    if(!sp) return;
    destacarIndice(Array.from(faixa.children).indexOf(sp));
   });
   faixa.addEventListener('pointerleave', () => destacarIndice(null));
   parcelas.addEventListener('pointerover', e => {
    const it = e.target.closest('.hf-parcela-item');
    if(!it) return;
    destacarIndice(parseInt(it.dataset.idx, 10));
   });
   parcelas.addEventListener('pointerleave', () => destacarIndice(null));
  }

  // 6. Sliders e 3 Cenários Prontos em "Ajustar cenário"
  const paramsBox = document.querySelector('#ajustarCenario .parametros');
  if(paramsBox && !document.getElementById('hfPresets')){
   const presets = document.createElement('div');
   presets.id = 'hfPresets';
   presets.className = 'hf-presets';
   presets.innerHTML = `
    <span>Cenários prontos:</span>
    <button type="button" class="hf-preset-btn" data-preset="conservador">Conservador</button>
    <button type="button" class="hf-preset-btn is-active" data-preset="central">Central (Padrão)</button>
    <button type="button" class="hf-preset-btn" data-preset="otimista">Otimista</button>`;
   const campos = paramsBox.querySelector('.campos-cenario');
   if(campos) paramsBox.insertBefore(presets, campos);

   const configSliders = {
    ipca: {min:0, max:12, step:0.1},
    receitaNacional: {min:0, max:7, step:0.05},
    iss: {min:-2, max:10, step:0.1},
    icms: {min:-2, max:10, step:0.1},
    variacaoMunicipal: {min:-30, max:30, step:0.5},
    localMunicipal: {min:-30, max:30, step:0.5},
    variacaoEstadual: {min:-30, max:30, step:0.5},
    localEstadual: {min:-30, max:30, step:0.5},
    participacao: {min:70, max:130, step:0.5}
   };

   const slidersMap = new Map();
   const parseNum = v => parseFloat(String(v).replace(',', '.'));
   const fmtBR = (n, dec) => Number(n).toFixed(dec).replace('.', ',');
   const aplicarCenarioViaEnter = inp => {
    inp.dispatchEvent(new KeyboardEvent('keydown', {key:'Enter', bubbles:true, cancelable:true}));
   };

   let debounceTimer = 0;
   paramsBox.querySelectorAll('input[data-param]').forEach(inp => {
    const key = inp.dataset.param;
    const cfg = configSliders[key];
    if(!cfg) return;
    const dec = key === 'receitaNacional' ? 2 : 1;
    const wrap = document.createElement('div');
    wrap.className = 'hf-slider-wrap';
    const rng = document.createElement('input');
    rng.type = 'range';
    rng.min = cfg.min;
    rng.max = cfg.max;
    rng.step = cfg.step;
    rng.value = isNaN(parseNum(inp.value)) ? 0 : parseNum(inp.value);
    rng.disabled = inp.disabled;
    rng.setAttribute('aria-label', `Ajuste deslizante de ${key}`);
    wrap.appendChild(rng);
    const parentRow = inp.closest('.entrada-cenario');
    if(parentRow && parentRow.parentNode){
     parentRow.parentNode.insertBefore(wrap, parentRow.nextSibling);
    }
    slidersMap.set(key, {inp, rng, dec});

    rng.addEventListener('input', () => {
     inp.value = fmtBR(rng.value, dec);
     presets.querySelectorAll('.hf-preset-btn').forEach(b => b.classList.remove('is-active'));
     clearTimeout(debounceTimer);
     debounceTimer = setTimeout(() => aplicarCenarioViaEnter(inp), 150);
    });
    rng.addEventListener('change', () => {
     clearTimeout(debounceTimer);
     inp.value = fmtBR(rng.value, dec);
     aplicarCenarioViaEnter(inp);
    });
    inp.addEventListener('change', () => {
     const v = parseNum(inp.value);
     if(!isNaN(v)) rng.value = v;
    });
   });

   function aplicarValores(mapa){
    let ultimo = null;
    Object.entries(mapa).forEach(([k, val]) => {
     const item = slidersMap.get(k);
     if(!item || item.inp.disabled) return;
     item.inp.value = fmtBR(val, item.dec);
     item.rng.value = val;
     ultimo = item.inp;
    });
    if(ultimo) aplicarCenarioViaEnter(ultimo);
   }

   presets.addEventListener('click', e => {
    const btn = e.target.closest('.hf-preset-btn');
    if(!btn) return;
    presets.querySelectorAll('.hf-preset-btn').forEach(b => b.classList.toggle('is-active', b === btn));
    const p = btn.dataset.preset;
    if(p === 'central'){
     document.getElementById('reset')?.click();
     setTimeout(() => {
      slidersMap.forEach(({inp, rng}) => {
       const v = parseNum(inp.value);
       if(!isNaN(v)) rng.value = v;
       rng.disabled = inp.disabled;
      });
     }, 40);
    } else if(p === 'conservador'){
     aplicarValores({receitaNacional:2.0, iss:2.5, icms:1.5, participacao:95.0});
    } else if(p === 'otimista'){
     aplicarValores({receitaNacional:4.0, iss:5.5, icms:3.5, participacao:105.0});
    }
   });

   // Sincroniza estado disabled do IPCA quando muda Real/Nominal
   const modoValores = document.getElementById('modoValores');
   if(modoValores){
    modoValores.addEventListener('change', () => {
     setTimeout(() => {
      const ipcaItem = slidersMap.get('ipca');
      if(ipcaItem) ipcaItem.rng.disabled = ipcaItem.inp.disabled;
     }, 30);
    });
   }
  }

  // 7. Seguro-receita: tradução direta no cartão + botão ⓘ sob demanda
  const criterio = document.getElementById('criterioRazao');
  const razaoDd = document.getElementById('razao');
  let razaoSub = document.getElementById('hfRazaoSub');
  if(razaoDd && !razaoSub){
   razaoSub = document.createElement('span');
   razaoSub.id = 'hfRazaoSub';
   razaoSub.className = 'hf-razao-sub';
   razaoDd.parentNode.appendChild(razaoSub);
  }
  function atualizarRazaoAmigavel(){
   const valPorCem = document.getElementById('valorPorCem')?.textContent?.trim();
   if(razaoSub){
    razaoSub.textContent = valPorCem
     ? `${valPorCem}/mês de IBS para cada R$ 100 da referência`
     : 'Quanto menor a razão, maior a prioridade na fila';
   }
  }
  if(criterio && !document.getElementById('hfInfoRazaoBtn')){
   criterio.hidden = true;
   criterio.classList.add('hf-info-box');
   const btn = document.createElement('button');
   btn.type = 'button';
   btn.id = 'hfInfoRazaoBtn';
   btn.className = 'hf-info-toggle';
   btn.setAttribute('aria-expanded', 'false');
   btn.textContent = 'ⓘ Como funciona a razão e a fila?';
   criterio.parentNode.insertBefore(btn, criterio);
   btn.addEventListener('click', () => {
    const aberto = criterio.hidden;
    criterio.hidden = !aberto;
    btn.setAttribute('aria-expanded', String(aberto));
   });
  }

  // 8. Metodologia com índice lateral navegável
  const metodo = document.getElementById('metodo');
  if(metodo && !metodo.querySelector('.hf-metodo-layout')){
   const titulo = metodo.querySelector('#tituloMetodo');
   const layout = document.createElement('div');
   layout.className = 'hf-metodo-layout';
   const toc = document.createElement('nav');
   toc.className = 'hf-metodo-toc';
   toc.setAttribute('aria-label', 'Índice da metodologia');
   const body = document.createElement('div');
   body.className = 'hf-metodo-body';

   Array.from(metodo.children).forEach(ch => {
    if(ch !== titulo) body.appendChild(ch);
   });

   const links = [];
   body.querySelectorAll('h3').forEach((h, i) => {
    if(!h.id) h.id = `hf-metodo-sec-${i + 1}`;
    links.push(`<a href="#${h.id}">${h.textContent.trim()}</a>`);
   });
   toc.innerHTML = '<strong>Nesta seção</strong>' + links.join('');
   layout.appendChild(toc);
   layout.appendChild(body);
   metodo.appendChild(layout);
  }

  // Observadores para manter KPIs, parcelas e razão sempre atualizados
  const obs = new MutationObserver(() => {
   atualizarKPIs();
   atualizarRazaoAmigavel();
  });
  ['projPercentual','projMontante','sum','pos','anoRows','valorPorCem'].forEach(id => {
   const el = document.getElementById(id);
   if(el) obs.observe(el, {childList:true, subtree:true, characterData:true, attributes:true});
  });

  if(parcelas){
   const obsParcelas = new MutationObserver(() => {
    obsParcelas.disconnect();
    organizarParcelas();
    obsParcelas.observe(parcelas, {childList:true});
   });
   organizarParcelas();
   obsParcelas.observe(parcelas, {childList:true});
  }

  // Execução inicial
  setTimeout(() => {
   atualizarKPIs();
   atualizarRazaoAmigavel();
  }, 150);
 }

 if(document.readyState === 'loading'){
  document.addEventListener('DOMContentLoaded', initModernizacao);
 } else {
  initModernizacao();
 }
})();
