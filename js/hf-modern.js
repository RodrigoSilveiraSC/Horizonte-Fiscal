(function(){
 function injectStyles(){
  if(document.getElementById('hfEditorialCss')) return;
  const css = `
   /* === Observatório IBS · Aba Projeção · Formato Editorial "Relatório Vivo" === */
   #projecao,
   #hfEdCh4Seguro{
    --ed-bg:transparent;
    --ed-card:#FFFFFF;
    --ed-border:#E6EAEE;
    --ed-border-strong:#CBD7DD;
    --ed-navy:#0F1F2D;
    --ed-ink:#102C3A;
    --ed-muted:#536B78;
    --ed-teal:#00897B;
    --ed-teal-dark:#007367;
    --ed-teal-soft:#E6F6F4;
    --ed-gain:#0F8A5F;
    --ed-loss:#B8434F;
    --ed-loss-soft:#FDF2F3;
    --ed-amber:#9A5B06;
    --ed-amber-soft:#FEF7E6;
    background:transparent;
    padding:0 0 24px;
    border-radius:0;
    color:var(--ed-ink);
   }

   /* Oculta contêineres legados já absorvidos pelos capítulos editoriais (preservando IDs no DOM) */
   #projecao .proj-fig.hf-legacy-hidden,
   #projecao #hfKpiStrip,
   #projecao #periodoTabela.hf-legacy-hidden,
   #projecao #ajustarCenario.hf-legacy-hidden{
    display:none !important;
   }

   /* === TOPO COMPACTO (Apenas Barra Fina de Controles) === */
   .hf-ed-shell-top{
    background:transparent;
    border:0;
    border-bottom:1px solid #EAEEF2;
    border-radius:0;
    overflow:visible;
    margin:0 0 8px;
    box-shadow:none;
   }
   /* Seletor das 2 Categorias de Projeção (Base 2026 vs. Projetado) */
   .hf-ed-catbar{
    display:grid;
    grid-template-columns:repeat(2,minmax(0,1fr));
    gap:16px;
    padding:0 0 12px;
    background:transparent;
    border-bottom:1px solid #F0F3F6;
   }
   .hf-ed-cat-btn{
    display:flex;
    flex-direction:column;
    align-items:flex-start;
    gap:3px;
    text-align:left;
    padding:10px 14px;
    border-radius:10px;
    border:1px solid transparent;
    border-bottom:2px solid transparent;
    background:transparent;
    color:var(--ed-ink);
    cursor:pointer;
    transition:all .15s ease;
   }
   .hf-ed-cat-btn:hover{
    background:#F7F9FA;
   }
   .hf-ed-cat-btn.is-active{
    border-color:transparent;
    border-bottom-color:var(--ed-teal);
    background:#F2FAF9;
    box-shadow:none;
   }
   .hf-ed-cat-head{
    display:inline-flex;
    align-items:center;
    gap:8px;
    font-size:var(--hf-fs-texto);
    color:var(--ed-navy);
   }
   .hf-ed-cat-num{
    display:inline-grid;
    place-items:center;
    width:20px;
    height:20px;
    border-radius:999px;
    background:#DCE6EB;
    color:var(--ed-navy);
    font-size:var(--hf-fs-nota);
    font-weight:800;
   }
   .hf-ed-cat-btn.is-active .hf-ed-cat-num{
    background:var(--ed-teal);
    color:#FFFFFF;
   }
   .hf-ed-cat-btn small{
    font-size:var(--hf-fs-nota);
    line-height:1.35;
    color:var(--ed-muted);
    font-weight:500;
   }
   .hf-ed-base-pills{
    display:flex;
    flex-wrap:wrap;
    align-items:center;
    gap:6px;
   }
   .hf-ed-base-pill{
    display:inline-flex;
    align-items:center;
    padding:4px 10px;
    border-radius:999px;
    background:#FFFFFF;
    border:1px solid #C6DAD6;
    color:var(--ed-navy);
    font-size:var(--hf-fs-nota);
    font-weight:600;
   }
   .hf-ed-seg-btn:disabled{
    opacity:.42;
    cursor:not-allowed;
   }
   @media (max-width:720px){
    .hf-ed-catbar{grid-template-columns:1fr;padding:10px 14px;}
   }
   .hf-ed-btn{
    display:inline-flex;
    align-items:center;
    justify-content:center;
    gap:6px;
    min-height:36px;
    padding:0 14px;
    border-radius:9px;
    font-size:var(--hf-fs-controle);
    font-weight:600;
    cursor:pointer;
    border:1px solid var(--ed-border-strong);
    background:#FFFFFF;
    color:var(--ed-navy);
    transition:all .15s ease;
   }
   .hf-ed-btn:hover{background:#F1F6F8;border-color:#9FB4BF;}
   .hf-ed-btn.is-primary{
    background:var(--ed-teal);
    border-color:var(--ed-teal);
    color:#FFFFFF;
   }
   .hf-ed-btn.is-primary:hover{background:var(--ed-teal-dark);border-color:var(--ed-teal-dark);}

   /* Barra Fina de Controles */
   .hf-ed-ctrlbar{
    display:flex;
    flex-wrap:wrap;
    align-items:center;
    justify-content:space-between;
    gap:10px 18px;
    padding:12px 0 14px;
    background:transparent;
   }
   .hf-ed-ctrl-left{
    display:flex;
    flex-wrap:wrap;
    align-items:center;
    gap:10px 20px;
   }
   .hf-ed-ctrl-group{
    display:flex;
    align-items:center;
    gap:8px;
   }
   .hf-ed-ctrl-lbl{
    font-size:var(--hf-fs-controle);
    font-weight:600;
    color:var(--ed-muted);
   }
   .hf-ed-seg{
    display:inline-flex;
    align-items:center;
    background:#F1F3F5;
    border:0;
    border-radius:9px;
    padding:3px;
    gap:2px;
   }
   .hf-ed-seg-btn{
    border:0;
    background:transparent;
    color:var(--ed-ink);
    font-size:var(--hf-fs-controle);
    font-weight:600;
    padding:6px 12px;
    border-radius:7px;
    cursor:pointer;
    min-height:32px;
    transition:all .15s ease;
    white-space:nowrap;
   }
   .hf-ed-seg-btn:hover{background:#EEF4F6;}
   .hf-ed-seg-btn.is-active{
    background:#FFFFFF;
    color:var(--ed-navy);
    box-shadow:0 1px 3px rgba(15,31,45,.12);
   }
   .hf-ed-ctrl-right{
    display:flex;
    flex-wrap:wrap;
    align-items:center;
    gap:8px;
   }
   .hf-ed-premissas-btn{
    display:inline-flex;
    align-items:center;
    gap:7px;
    min-height:36px;
    padding:0 13px;
    border-radius:9px;
    border:1px solid var(--ed-border-strong);
    background:#FFFFFF;
    color:var(--ed-navy);
    font-size:var(--hf-fs-controle);
    font-weight:600;
    cursor:pointer;
    transition:all .15s ease;
   }
   .hf-ed-premissas-btn:hover,.hf-ed-premissas-btn[aria-expanded="true"]{
    border-color:var(--ed-teal);
    background:#EFF9F7;
   }
   .hf-ed-mod-badge{
    display:inline-flex;
    align-items:center;
    justify-content:center;
    padding:1px 7px;
    border-radius:999px;
    background:#B3822F;
    color:#111827;
    font-size:var(--hf-fs-nota);
    font-weight:800;
   }
   .hf-ed-reset-link{
    border:0;
    background:transparent;
    color:var(--ed-loss);
    font-size:var(--hf-fs-controle);
    font-weight:600;
    cursor:pointer;
    padding:6px 8px;
    text-decoration:underline;
   }

   /* Modal Flutuante de Premissas — Ultra-Compacto, Clean e Movível */
   #hfPremissasModal{
    z-index:7700;
    padding:10px;
    background:rgba(15,31,46,.12) !important;
    backdrop-filter:none !important;
    -webkit-backdrop-filter:none !important;
   }
   .hf-premissas-card{
    max-width:min(385px, 92vw) !important;
    width:min(385px, 92vw) !important;
    max-height:93vh !important;
    padding:0 !important;
    border-radius:12px !important;
    display:flex !important;
    flex-direction:column !important;
    overflow:hidden !important;
    box-shadow:0 16px 40px rgba(15,31,46,.22), 0 2px 8px rgba(15,31,46,.10) !important;
   }
   #hfPremissasModal.open .hf-premissas-card{
    animation:none !important;
   }
   .hf-premissas-head{
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:8px;
    padding:8px 13px !important;
    background-color:#0F1F2E;
    border-bottom:0 !important;
    cursor:grab;
    user-select:none;
    -webkit-user-select:none;
    touch-action:none;
   }
   #hfPremissasModal .hf-premissas-head{
    padding:6px 12px !important;
   }
   .hf-premissas-head.is-dragging{
    cursor:grabbing;
   }
   #hfPremissasModal .hf-premissas-head #hfPremissasTitulo,
   #hfPremissasModal .hf-premissas-head .hf-premissas-title{
    margin:0 !important;
    padding:0 !important;
    font-size:var(--hf-fs-janela) !important;
    font-weight:700 !important;
    line-height:1.2 !important;
    color:#FFFFFF !important;
    -webkit-text-fill-color:#FFFFFF !important;
    opacity:1 !important;
    visibility:visible !important;
    display:block !important;
   }
   #hfPremissasModal #hfPremissasFecharX{
    width:24px !important;
    height:24px !important;
    min-width:0 !important;
    min-height:0 !important;
    padding:0 !important;
    border-radius:6px !important;
    font-size:var(--hf-fs-secao) !important;
    line-height:1 !important;
   }
   .hf-premissas-body{
    flex:1 1 auto;
    min-height:0;
    overflow-y:auto;
    overflow-x:hidden;
    padding:6px 12px 3px !important;
    background:#FFFFFF;
   }
   .hf-premissas-body [hidden],
   .hf-premissas-body .entrada-cenario[hidden]{
    display:none !important;
   }
   .hf-premissas-body .parametros{
    padding:0 !important;
    margin:0 !important;
    border:0 !important;
    background:transparent !important;
    box-shadow:none !important;
   }
   .hf-premissas-body .parametros > h3{
    display:none !important;
   }
   .hf-prem-top-stack{
    display:flex;
    flex-direction:column;
    gap:4px;
    margin-bottom:3px;
    container-type:inline-size;
   }
   .hf-prem-block{
    display:grid;
    grid-template-columns:min-content minmax(0,1fr);
    align-items:center;
    gap:2px 8px;
   }
   .hf-prem-block-lbl{
    display:block;
    width:min-content;
    font-size:var(--hf-fs-nota);
    font-weight:600;
    line-height:1.08;
    color:#16303E;
   }
   .hf-prem-choice-grid{
    display:grid;
    grid-template-columns:repeat(2,minmax(0,1fr));
    background:#EFF4F7;
    border-radius:7px;
    padding:2px;
    gap:2px;
   }
   @container (max-width: 18rem) {
    .hf-prem-choice-grid{grid-template-columns:minmax(0,1fr)}
   }
   .hf-prem-choice-btn{
    border:0;
    background:transparent;
    color:#3A5362;
    font-size:var(--hf-fs-nota);
    font-weight:600;
    padding:2px 24px 2px 4px;
    min-height:21px;
    line-height:1.1;
    border-radius:5px;
    text-align:center;
    cursor:pointer;
    transition:all .14s ease;
    width:100%;
    height:100%;
    white-space:normal;
   }
   .hf-prem-choice-btn:hover:not(:disabled){
    color:#0F1F2E;
   }
   .hf-prem-choice-btn.is-active{
    background:#0F1F2E;
    color:#FFFFFF;
    box-shadow:0 1px 3px rgba(15,31,46,.16);
   }
   .hf-prem-choice-btn:disabled{
    opacity:.45;
    cursor:not-allowed;
   }
   .hf-prem-opcao{position:relative;display:flex}
   .hf-prem-participacao{
    display:flex;align-items:center;gap:5px;min-width:0;text-wrap:balance;letter-spacing:-.015em;
   }
   #hfPremissasModal .hf-prem-ajuda{
    display:inline-flex;align-items:center;justify-content:center;flex:none;
    width:16px;height:16px;min-width:0;min-height:0;margin:0;padding:0;
    background:transparent;color:#47616F;border:1px solid currentColor;
    border-radius:50%;box-shadow:none;font-size:var(--hf-fs-nota);font-weight:700;line-height:1;cursor:help;
   }
   #hfPremissasModal .hf-prem-opcao .hf-prem-ajuda{
    position:absolute;right:4px;top:50%;transform:translateY(-50%);
   }
   #hfPremissasModal .hf-prem-choice-btn.is-active + .hf-prem-ajuda{color:#fff}
   #hfPremissasModal .hf-prem-ajuda:is(:hover,:focus-visible){outline:2px solid currentColor;outline-offset:1px}
   #hfPremissasModal .hf-prem-dica{
    position:fixed;z-index:2;pointer-events:none;box-sizing:border-box;
    width:max-content;max-width:min(20rem,calc(100vw - 20px));padding:9px 12px;
    background:#102C3A;color:#fff;box-shadow:0 6px 18px #0B1F2933;border-radius:8px;
    font-size:var(--hf-fs-controle);line-height:1.45;text-align:left;white-space:normal;
   }
   #hfPremissasModal .hf-prem-dica[hidden]{display:none}
   #hfPremissasModal .hf-prem-dica strong{color:#9BF0D5;white-space:nowrap}
   .hf-prem-demo-note{
    display:block;
    grid-column:1/-1;
    margin:0;
    padding:0;
    background:transparent;
    border:0;
    font-size:var(--hf-fs-previsao);
    line-height:1.15;
    letter-spacing:-.012em;
    color:#48606E;
    font-variant-numeric:tabular-nums;
   }
   .hf-prem-demo-note:empty{
    display:none;
   }
   .hf-prem-block-inline{
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:8px;
    padding:0;
    border:0 !important;
   }
   .hf-prem-row-lbl{
    font-size:var(--hf-fs-nota);
    font-weight:600;
    line-height:1.1;
    color:#16303E;
   }
   .hf-prem-seg{
    display:inline-flex;
    align-items:center;
    background:#EFF4F7;
    border-radius:7px;
    padding:2px;
    gap:2px;
   }
   .hf-prem-seg-btn{
    border:0;
    background:transparent;
    color:#3A5362;
    font-size:var(--hf-fs-nota);
    font-weight:600;
    padding:2px 9px;
    border-radius:5px;
    cursor:pointer;
    min-height:20px;
    line-height:1.1;
    transition:all .14s ease;
    white-space:nowrap;
   }
   .hf-prem-seg-btn:hover{
    color:#0F1F2E;
   }
   .hf-prem-seg-btn.is-active{
    background:#0F1F2E;
    color:#FFFFFF;
    box-shadow:0 1px 3px rgba(15,31,46,.16);
   }
   /* Grade compacta de parâmetros numéricos — sem molduras, número + % + setas alinhadas */
   .hf-premissas-body .campos-cenario{
    display:grid !important;
    grid-template-columns:minmax(0,1fr) auto !important;
    align-items:center !important;
    gap:1px 6px !important;
    margin:0 !important;
    padding:0 !important;
    border:0 !important;
   }
   .hf-premissas-body .campos-cenario > label,
   .hf-premissas-body .hf-prem-participacao label{
    margin:0 !important;
    padding:0 !important;
    font-size:var(--hf-fs-nota) !important;
    font-weight:500 !important;
    line-height:1.1 !important;
    color:#1E3745 !important;
   }
   .hf-premissas-body .campos-cenario > label.is-disabled-lbl{
    color:#8FA3AE !important;
   }
   .hf-premissas-body .campos-cenario > small{
    grid-column:1 / -1 !important;
    margin:3px 0 0 !important;
    padding:0 !important;
    border:0 !important;
    background:transparent !important;
    font-size:var(--hf-fs-nota) !important;
    line-height:1.28 !important;
    color:#5A717E !important;
   }
   .hf-premissas-body .entrada-cenario:not([hidden]){
    display:inline-flex !important;
    align-items:center !important;
    justify-content:flex-end !important;
    position:static !important;
    width:auto !important;
    min-width:0 !important;
    gap:2px !important;
    padding:0 !important;
    margin:0 !important;
    height:20px !important;
    min-height:0 !important;
    border:0 !important;
    border-radius:0 !important;
    background:transparent !important;
    box-shadow:none !important;
    overflow:visible !important;
   }
   .hf-premissas-body .entrada-cenario.is-disabled-box{
    opacity:.42;
    background:transparent !important;
   }
   .hf-premissas-body .entrada-cenario input{
    position:static !important;
    width:46px !important;
    min-width:0 !important;
    min-height:0 !important;
    height:20px !important;
    margin:0 !important;
    border:0 !important;
    border-bottom:1.5px solid transparent !important;
    border-radius:0 !important;
    background:transparent !important;
    text-align:right !important;
    font-size:var(--hf-fs-controle) !important;
    font-weight:700 !important;
    line-height:1.1 !important;
    color:#0F1F2E !important;
    font-variant-numeric:tabular-nums !important;
    padding:0 1px !important;
    box-shadow:none !important;
    transition:border-color .14s ease;
   }
   .hf-premissas-body .entrada-cenario input:hover:not(:disabled){
    border-bottom-color:#CBD7DD !important;
   }
   .hf-premissas-body .entrada-cenario input:focus{
    outline:none !important;
    border-bottom-color:#116358 !important;
   }
   .hf-premissas-body .entrada-cenario > span{
    position:static !important;
    font-size:var(--hf-fs-nota) !important;
    font-weight:600 !important;
    line-height:1 !important;
    color:#5A717E !important;
    margin:0 2px 0 0 !important;
    padding:0 !important;
   }
   .hf-premissas-body .entrada-cenario .passos{
    display:inline-flex !important;
    flex-direction:column !important;
    align-items:center !important;
    justify-content:center !important;
    position:static !important;
    width:18px !important;
    min-width:18px !important;
    height:20px !important;
    min-height:0 !important;
    gap:0 !important;
    margin:0 !important;
    padding:0 !important;
    border:0 !important;
    flex:none !important;
    overflow:visible !important;
   }
   .hf-premissas-body .entrada-cenario .passos button{
    display:inline-flex !important;
    align-items:center !important;
    justify-content:center !important;
    position:static !important;
    width:18px !important;
    min-width:0 !important;
    max-width:18px !important;
    height:10px !important;
    min-height:0 !important;
    max-height:10px !important;
    margin:0 !important;
    padding:0 !important;
    border:0 !important;
    border-radius:3px !important;
    background:transparent !important;
    box-shadow:none !important;
    color:#5A717E !important;
    font-size:var(--hf-fs-seta) !important;
    line-height:1 !important;
    cursor:pointer !important;
    pointer-events:auto !important;
    flex:none !important;
    transition:color .12s ease, background .12s ease;
   }
   .hf-premissas-body .entrada-cenario .passos button:hover:not(:disabled){
    background:#E6F6F4 !important;
    color:#116358 !important;
   }
   .hf-premissas-body .entrada-cenario .passos button:disabled{
    opacity:.35;
    cursor:not-allowed !important;
   }
   .hf-premissas-body .hf-slider-wrap{
    display:none !important;
   }
   /* Rodapé limpo — zero linhas horizontais acima de Restaurar padrão */
   #hfPremissasModal .hf-premissas-foot{
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:8px;
    padding:4px 12px 6px !important;
    border:0 !important;
    border-top:0 !important;
    background:#FFFFFF !important;
    box-shadow:none !important;
   }
   #hfPremissasModal .hf-premissas-foot .acoes-cenario{
    display:flex !important;
    align-items:center !important;
    gap:8px !important;
    margin:0 !important;
    padding:0 !important;
    border:0 !important;
    border-top:0 !important;
    background:transparent !important;
    box-shadow:none !important;
    min-width:0;
   }
   #hfPremissasModal .hf-premissas-foot #reset{
    min-height:24px !important;
    height:24px !important;
    padding:0 2px !important;
    margin:0 !important;
    border:0 !important;
    border-radius:5px;
    background:transparent !important;
    box-shadow:none !important;
    color:#5A717E;
    font-size:var(--hf-fs-nota);
    font-weight:600;
    cursor:pointer;
    transition:color .14s ease;
   }
   #hfPremissasModal .hf-premissas-foot #reset:hover{
    color:#B84A27;
   }
   #hfPremissasModal .hf-premissas-foot #status{
    font-size:var(--hf-fs-nota);
    font-weight:600;
    color:#116358;
    white-space:nowrap;
    overflow:hidden;
    text-overflow:ellipsis;
    max-width:155px;
   }
   #hfPremissasModal .hf-premissas-foot #hfPremissasAplicarBtn{
    min-height:27px !important;
    height:27px !important;
    padding:0 13px !important;
    border-radius:7px;
    font-size:var(--hf-fs-nota);
    background:#116358;
    border-color:#116358;
   }
   #hfPremissasModal .hf-premissas-foot #hfPremissasAplicarBtn:hover{
    background:#0A6E61;
    border-color:#0A6E61;
   }
   @media (max-width:420px){
    .hf-prem-block-inline{
     flex-wrap:wrap;
    }
   }

   /* === BLOCOS EDITORIAIS ABERTOS DOS CAPÍTULOS (FUNDO BRANCO CONTÍNUO) === */
   .hf-ed-card{
    background:transparent;
    border:0;
    border-bottom:1px solid #EAEEF2;
    border-radius:0;
    padding:24px 0 28px;
    margin:0;
    box-shadow:none;
   }
   .hf-ed-card:last-of-type{
    border-bottom:0;
    padding-bottom:8px;
   }
   .hf-ed-eyebrow{
    margin:0 0 14px;
    padding-left:11px;
    border-left:3px solid var(--ed-teal);
    font-size:var(--hf-fs-titulo);
    font-weight:800;
    line-height:1.22;
    color:var(--ed-navy);
    letter-spacing:-.02em;
   }

   /* Capítulo 1 · Modelo B (v44): Texto no topo + 2 col. sem caixas (Gráfico 66% | KPIs + Barra Horizonte alinhada ao eixo X 34%) */
   .hf-ed-ch1-top{
    padding-bottom:16px;
    margin-bottom:18px;
    border-bottom:1px solid #EAEEF2;
   }
   .hf-ed-headline{
    margin:0 0 11px;
    font-size:var(--hf-fs-secao);
    font-weight:700;
    line-height:1.3;
    letter-spacing:-.015em;
    color:#0F1F2D;
   }
   .hf-ed-headline .is-gain{color:#2D7A5E;}
   .hf-ed-headline .is-loss{color:#942A2A;}
   .hf-ed-headline .is-neutral{color:#007F73;}
   .hf-ed-prose-cols{
    display:grid;
    grid-template-columns:repeat(3,minmax(0,1fr));
    gap:0;
   }
   .hf-ed-prose-item{
    min-width:0;
    padding:0 16px;
    border-left:1px solid #EEF3F6;
   }
   .hf-ed-prose-item:first-child{
    padding-left:0;
    border-left:0;
   }
   .hf-ed-prose-item:last-child{
    padding-right:0;
   }
   .hf-ed-prose-kicker{
    display:block;
    margin:0 0 4px;
    font-size:var(--hf-fs-nota);
    font-weight:700;
    line-height:1.2;
    text-transform:uppercase;
    letter-spacing:.06em;
    color:#0F766E;
   }
   .hf-ed-prose{
    margin:0;
    font-size:var(--hf-fs-controle);
    font-weight:400;
    line-height:1.48;
    color:#5E6E82;
    text-align:left;
   }
   .hf-ed-analise-detalhes{
    margin-top:10px;
   }
   .hf-ed-analise-detalhes > summary{
    display:inline-flex;
    align-items:center;
    gap:6px;
    list-style:none;
    cursor:pointer;
    font-family:var(--hf-font-family);
    font-size:var(--hf-fs-nota);
    font-weight:600;
    color:#0F766E;
    padding:2px 0;
   }
   .hf-ed-analise-detalhes > summary::-webkit-details-marker{display:none;}
   .hf-ed-analise-detalhes > summary::after{
    content:'▾';
    font-size:var(--hf-fs-nota);
    transition:transform .16s ease;
   }
   .hf-ed-analise-detalhes[open] > summary::after{
    transform:rotate(180deg);
   }
   .hf-ed-analise-full{
    margin-top:10px;
    padding:12px 14px;
    background:#F8FAFC;
    border:1px solid #E8EFF3;
    border-radius:8px;
   }
   .hf-ed-analise-full .hf-ed-prose{
    font-size:var(--hf-fs-controle);
    line-height:1.58;
    color:#2E4654;
   }
   .hf-ed-ch1-bottom{
    display:grid;
    grid-template-columns:minmax(0,2fr) minmax(0,1fr);
    gap:0;
    align-items:stretch;
   }
   /* Tabela resumida 2026–2033 abaixo do gráfico + link Consultar valores anuais */
   .hf-ed-ch1-table-wrap{
    margin-top:12px;
    background:#FFFFFF;
    overflow-x:auto;
   }
   .hf-ed-ch1-mini-tbl{
    width:100%;
    border-collapse:collapse;
    font-family:var(--hf-font-family);
    font-size:var(--hf-fs-nota);
    font-variant-numeric:tabular-nums;
    color:#102C3A;
    background:#FFFFFF;
   }
   .hf-ed-ch1-mini-tbl th{
    padding:6px 8px;
    font-weight:600;
    font-size:var(--hf-fs-nota);
    color:#526A78;
    text-align:right;
    border-bottom:1.5px solid #DCE5EB;
    white-space:nowrap;
   }
   .hf-ed-ch1-mini-tbl th:first-child,
   .hf-ed-ch1-mini-tbl td:first-child{
    text-align:left;
    padding-left:2px;
    font-weight:600;
    color:#102C3A;
   }
   .hf-ed-ch1-mini-tbl td{
    padding:5px 8px;
    text-align:right;
    border-bottom:1px solid #EEF3F6;
    white-space:nowrap;
   }
   .hf-ed-ch1-mini-tbl td.is-total{
    font-weight:600;
    color:#102C3A;
   }
   .hf-ed-ch1-mini-tbl tr.is-marco td{
    background:#F8FBFC;
   }
   .hf-ed-ch1-foot{
    display:flex;
    align-items:center;
    justify-content:flex-start;
    margin-top:8px;
    padding-top:2px;
    border-top:0;
   }
   .hf-ed-valores-link{
    display:inline-flex;
    align-items:center;
    gap:4px;
    padding:2px 0;
    border:0;
    background:transparent;
    font-family:var(--hf-font-family);
    font-size:var(--hf-fs-controle);
    font-weight:600;
    color:#007F73;
    text-decoration:underline;
    text-underline-offset:3px;
    cursor:pointer;
   }
   .hf-ed-valores-link:hover{
    color:#005F56;
   }

   /* Coluna Esquerda (66%): Gráfico Impostos sobre Consumo aberto em fundo branco puro, sem caixa nem borda */
   .hf-ed-ch1-chart{
    display:flex;
    flex-direction:column;
    min-width:0;
    background:#FFFFFF;
    border:0;
    border-right:1px solid #EEF3F6;
    border-radius:0;
    padding:0 14px 0 0;
    box-shadow:none;
   }
   .hf-ed-chart-head{
    display:flex;
    flex-wrap:wrap;
    align-items:center;
    justify-content:space-between;
    gap:8px 14px;
    padding:0 0 8px;
    margin-bottom:4px;
    background:#FFFFFF;
    border:0;
    border-radius:0;
    box-shadow:none;
   }
   .hf-ed-chart-tools{
    display:flex;
    flex-wrap:wrap;
    align-items:center;
    gap:6px;
    flex:0 0 auto;
    margin-left:auto;
   }
   .hf-ed-ch1-chart .hf-ed-seg{
    background:#F3F6F8;
    border:0;
    border-radius:7px;
    padding:2px;
   }
   .hf-ed-ch1-chart .hf-ed-seg-btn{
    font-family:var(--hf-font-family);
    min-height:25px;
    padding:3px 9px;
    font-size:var(--hf-fs-nota);
    font-weight:500;
    color:#526A78;
    border-radius:5px;
    box-shadow:none;
   }
   .hf-ed-ch1-chart .hf-ed-seg-btn:hover{
    background:#E8EFF3;
    color:#102C3A;
   }
   .hf-ed-ch1-chart .hf-ed-seg-btn.is-active{
    background:#FFFFFF;
    color:#102C3A;
    font-weight:600;
    box-shadow:0 1px 2px rgba(16,44,58,.12);
   }
   .hf-ed-ch1-legend{
    display:flex;
    flex-wrap:wrap;
    align-items:center;
    gap:6px 14px;
    margin:2px 0 6px;
    font-family:var(--hf-font-family);
    font-size:var(--hf-fs-nota);
    font-weight:500;
    color:#5E6E82;
   }
   .hf-ed-ch1-leg-item{
    display:inline-flex;
    align-items:center;
    gap:6px;
   }
   .hf-ed-ch1-leg-item i.is-solid{
    display:inline-block;
    width:17px;
    height:3px;
    border-radius:2px;
    background:#0F2942;
   }
   .hf-ed-ch1-leg-item i.is-dashed{
    display:inline-block;
    width:17px;
    height:0;
    border-top:2.5px dashed #5E6E82;
   }
   .hf-ed-ch1-leg-item i.is-swatch{
    display:inline-block;
    width:11px;
    height:11px;
    border-radius:2px;
    opacity:.88;
   }
   .hf-ed-ch1-leg-item i.is-area{
    display:inline-block;
    width:12px;
    height:10px;
    border-radius:2px;
    background:#FBF1F1;
    border:1px solid #DCE4EB;
   }
   .hf-ed-svg-slot{
    width:100%;
    padding:0;
    margin:0;
    background:#FFFFFF;
    border:0;
    border-radius:0;
    box-shadow:none;
   }
   .hf-ed-svg-slot svg{
    width:100%;
    height:auto;
    display:block;
    background:#FFFFFF;
   }
   /* Os marcos regulatórios e as faixas são anotações independentes dos eixos. */
   #projecao #hfEdSvgSlot svg text.hf-ed-axis-sub{
    font-family:var(--hf-font-family) !important;
    font-size:var(--hf-fs-anotacao) !important;
   }
   #projecao #hfEdSvgSlot svg text.hf-ed-axis-tag{
    font-family:var(--hf-font-family) !important;
    font-size:var(--hf-fs-anotacao) !important;
   }

   /* Gaveta recolhível para decomposição de séries individuais (sem contornos e sem quadrados de checkbox) */
   .hf-ed-series-drawer{
    margin:0;
    padding:0;
   }
   .hf-ed-series-toggle{
    width:100%;
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:10px;
    padding:4px 0;
    border:0;
    background:transparent;
    color:#007F73;
    font-size:var(--hf-fs-controle);
    font-weight:700;
    cursor:pointer;
    text-align:left;
   }
   .hf-ed-series-toggle:hover{
    color:#00635A;
    background:transparent;
   }
   .hf-ed-series-count{
    font-size:var(--hf-fs-nota);
    font-weight:600;
    color:#64748B;
   }
   .hf-ed-series-direct{
    display:grid;
    grid-template-columns:minmax(0,1fr) minmax(0,1fr);
    gap:8px 20px;
    padding:8px 0 2px;
   }
   .hf-ed-series-direct[hidden]{
    display:none !important;
   }
   .hf-ed-series-col{
    min-width:0;
   }
   .hf-ed-series-col .series{
    display:flex !important;
    flex-direction:column !important;
    align-items:flex-start !important;
    gap:2px !important;
    margin:0 !important;
   }
   .hf-ed-series-col .series label{
    position:relative !important;
    display:inline-flex !important;
    flex-direction:row !important;
    align-items:center !important;
    gap:0 !important;
    padding:3px 8px !important;
    border-radius:6px !important;
    border:0 !important;
    background:transparent !important;
    box-shadow:none !important;
    font-size:var(--hf-fs-controle) !important;
    line-height:1.3 !important;
    font-weight:600 !important;
    color:#536B78 !important;
    cursor:pointer;
    transition:background .14s ease, color .14s ease !important;
   }
   .hf-ed-series-col .series label:hover{
    background:#E6F6F4 !important;
    color:#007F73 !important;
   }
   .hf-ed-series-col .series label:has(input:checked){
    color:#007F73 !important;
    font-weight:700 !important;
    background:transparent !important;
   }
   .hf-ed-series-col .series label:has(input:checked):hover{
    background:#E6F6F4 !important;
    color:#00635A !important;
   }
   .hf-ed-series-col .series input{
    position:absolute !important;
    opacity:0 !important;
    width:0 !important;
    height:0 !important;
    margin:0 !important;
    pointer-events:none !important;
   }

   /* Coluna Direita (34%): 2 blocos KPI discretos (editorial contido) + Barra de horizonte alinhada aos números do eixo X */
   .hf-ed-ch1-side{
    display:flex;
    flex-direction:column;
    justify-content:flex-start;
    padding-left:18px;
    min-width:0;
   }
   .hf-ed-kpi-stack{
    display:flex;
    flex-direction:column;
    gap:14px;
   }
   .hf-ed-kpi-block{
    padding:2px 0 14px 13px;
    border-left:2px solid #FDA4AF;
    border-bottom:1px solid #EEF2F5;
    margin:0;
   }
   .hf-ed-kpi-block.is-gain-accent{
    border-left-color:#2D7A5E;
   }
   .hf-ed-kpi-block.is-navy{
    border-left-color:#CBD6DD;
    border-bottom:0;
    padding-bottom:4px;
   }
   .hf-ed-kpi-top{
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:8px;
   }
   .hf-ed-kpi-kicker{
    font-size:var(--hf-fs-nota);
    font-weight:600;
    text-transform:uppercase;
    letter-spacing:.05em;
    color:#64748B;
   }
   .hf-ed-kpi-pill{
    display:inline-flex;
    align-items:center;
    padding:2px 7px;
    border-radius:999px;
    background:#FBF2EE;
    color:#9A4E35;
    font-size:var(--hf-fs-nota);
    font-weight:600;
    font-variant-numeric:tabular-nums;
    white-space:nowrap;
   }
   .hf-ed-kpi-pill.is-gain{
    background:#EDF6F2;
    color:#1F5E47;
   }
   .hf-ed-kpi-pill.is-neutral{
    background:#F1F5F7;
    color:#536B78;
   }
   .hf-ed-kpi-big{
    display:block;
    margin:6px 0 9px;
    font-size:var(--hf-fs-indicador);
    font-weight:600;
    letter-spacing:-.02em;
    line-height:1.15;
    color:#102C3A;
    font-variant-numeric:tabular-nums;
   }
   .hf-ed-kpi-big.is-gain{color:#102C3A;}
   .hf-ed-kpi-big.is-neutral{color:#102C3A;}
   .hf-ed-mb-list{
    display:flex;
    flex-direction:column;
    gap:7px;
   }
   .hf-ed-mb-row{
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:8px;
    font-size:var(--hf-fs-nota);
    color:#536B78;
    font-variant-numeric:tabular-nums;
   }
   .hf-ed-mb-row b{
    color:#2E4654;
    font-weight:500;
   }
   .hf-ed-mb-row b.is-loss{color:#2E4654;}
   .hf-ed-mb-row b.is-gain{color:#2E4654;}
   .hf-ed-mb-track{
    width:100%;
    height:4px;
    border-radius:999px;
    background:#F1F5F9;
    overflow:hidden;
    margin-top:3px;
   }
   .hf-ed-mb-fill{
    height:100%;
    border-radius:999px;
    transition:width .25s ease;
   }
   /* Barra seletora de horizonte posicionada acima do gráfico, à esquerda dos botões */
   .hf-ed-hor-compact{
    margin:0;
    padding:0;
    flex:1 1 200px;
    min-width:170px;
    max-width:270px;
    display:flex;
    flex-direction:column;
    gap:4px;
   }
   .hf-ed-hor-compact-head{
    display:flex;
    align-items:center;
    justify-content:space-between;
   }
   .hf-ed-hor-compact-head label{
    font-size:var(--hf-fs-nota);
    font-weight:500;
    color:#536B78;
    display:inline-flex;
    flex-direction:row;
    align-items:center;
    gap:4px;
    margin:0;
   }
   .hf-ed-hor-compact-head strong{
    font-weight:600;
    color:#0F1F2D;
    font-variant-numeric:tabular-nums;
   }
   .hf-ed-hor-compact .cmp-slider{
    margin:0;
   }
   /* Botão Consultar Valores Anuais sem linha de contorno */
   .hf-ed-cta-full{
    width:auto;
    min-height:30px;
    padding:4px 8px;
    border-radius:7px;
    border:0 !important;
    background:transparent !important;
    color:#007F73;
    font-size:var(--hf-fs-controle);
    font-weight:700;
    cursor:pointer;
    display:inline-flex;
    align-items:center;
    justify-content:flex-start;
    gap:6px;
    transition:background .14s ease, color .14s ease;
   }
   .hf-ed-cta-full:hover{
    background:#E6F6F4 !important;
    color:#00635A;
   }
   @media (max-width:780px){
    .hf-ed-prose-cols,
    .hf-ed-ch1-bottom,
    .hf-ed-ch1-foot,
    .hf-ed-series-direct{
     grid-template-columns:1fr;
    }
    .hf-ed-prose-item{
     padding:10px 0 0;
     border-left:0;
     border-top:1px solid #EEF3F6;
    }
    .hf-ed-prose-item:first-child{
     padding-top:0;
     border-top:0;
    }
    .hf-ed-ch1-chart{
     padding-right:0;
     border-right:0;
     padding-bottom:14px;
     border-bottom:1px solid #EEF3F6;
    }
    .hf-ed-ch1-side{
     padding-left:0;
     padding-top:14px;
    }
    .hf-ed-hor-compact{
     max-width:none;
     padding-bottom:2px;
    }
    .hf-ed-ch1-foot-left,
    .hf-ed-ch1-foot-right{
     padding:0;
    }
   }

   /* Capítulo 2: Diagrama de Sankey (Opção 1 · Anatomia do Fluxo) + Controle Lateral */
   .hf-ed-ch2-head{
    display:flex;
    flex-wrap:wrap;
    align-items:baseline;
    justify-content:space-between;
    gap:6px 14px;
    margin:0 0 16px;
   }
   .hf-ed-ch2-head .hf-ed-eyebrow{
    margin:0;
   }
   .hf-ed-ch2-sub{
    font-size:var(--hf-fs-controle);
    color:var(--ed-muted);
    font-weight:500;
   }
   /* Seletor de visualização centralizado acima do Diagrama de Sankey (sem barra horizontal) */
   .hf-ed-sankey-modebar{
    display:flex;
    flex-wrap:wrap;
    align-items:center;
    justify-content:center;
    gap:8px;
    padding:0;
    margin:0 0 2px;
    border-bottom:0;
   }
   .hf-ed-sankey-modebar .hf-ed-seg{
    background:#F1F5F8;
    border:1px solid #E2EBEF;
    border-radius:10px;
    padding:3px;
   }
   .hf-ed-sankey-modebar .hf-ed-seg-btn{
    min-height:30px;
    padding:5px 13px;
    font-size:var(--hf-fs-controle);
    font-weight:700;
    color:#48606E;
   }
   .hf-ed-sankey-modebar .hf-ed-seg-btn.is-active{
    background:#102C3A;
    color:#FFFFFF;
    box-shadow:0 2px 6px rgba(16,44,58,.18);
   }

   /* Seção Editorial de Texto: Por que o resultado no município difere da regra legal */
   .hf-ed-diff-section{
    padding:26px 0 30px;
   }
   .hf-ed-diff-lead{
    margin:0 0 18px;
    max-width:none;
    width:100%;
    font-size:var(--hf-fs-texto);
    font-weight:400;
    line-height:1.62;
    color:#1F3542;
    text-align:left;
    hyphens:none;
   }
   .hf-ed-diff-live{
    margin:0 0 22px;
    padding:13px 18px;
    border-left:3.5px solid var(--ed-teal);
    background:#F4FAF9;
    border-radius:0 10px 10px 0;
    font-size:var(--hf-fs-texto);
    font-weight:400;
    line-height:1.6;
    color:#102C3A;
    max-width:none;
    width:100%;
   }
   .hf-ed-diff-live strong{color:#102C3A;font-weight:400;}
   .hf-ed-diff-cols{
    display:grid;
    grid-template-columns:repeat(3,minmax(0,1fr));
    gap:20px 28px;
    padding-top:4px;
   }
   @media (max-width:760px){
    .hf-ed-diff-cols{
     grid-template-columns:1fr;
     gap:18px;
    }
   }
   .hf-ed-diff-item{
    min-width:0;
    padding-top:12px;
    border-top:1px solid #E3EBF0;
    display:flex;
    flex-direction:column;
   }
   .hf-ed-diff-kicker{
    display:block;
    margin:0 0 5px;
    font-size:var(--hf-fs-nota);
    font-weight:800;
    line-height:1.25;
    text-transform:uppercase;
    letter-spacing:.06em;
    color:#007F73;
   }
   .hf-ed-diff-item h4{
    margin:0 0 8px !important;
    font-size:var(--hf-fs-cartao) !important;
    font-weight:700 !important;
    line-height:1.3 !important;
    color:#102C3A !important;
   }
   .hf-ed-diff-item p{
    margin:0 0 10px;
    font-size:var(--hf-fs-texto);
    font-weight:400;
    line-height:1.6;
    color:#2E4654;
    text-align:left;
    hyphens:none;
   }
   .hf-ed-diff-item p:last-of-type{
    margin-bottom:14px;
   }
   .hf-ed-diff-example{
    margin-top:auto;
    padding:10px 12px;
    border-radius:8px;
    background:#F6F9FA;
    border:1px solid #E4ECF0;
    font-size:var(--hf-fs-texto);
    font-weight:400;
    line-height:1.55;
    color:#1C3340;
   }
   .hf-ed-diff-example strong{color:#1C3340;font-weight:400;}
   .hf-ed-diff-closing{
    margin:20px 0 0;
    padding-top:14px;
    border-top:1px solid #EAEEF2;
    max-width:none;
    width:100%;
    font-size:var(--hf-fs-texto);
    font-weight:400;
    line-height:1.6;
    color:#48606E;
    text-align:left;
    hyphens:none;
   }

   /* Layout em 2 colunas: Diagrama Sankey (esquerda) + Seletor de Período (direita) */
   .hf-ed-sankey-layout{
    display:grid;
    grid-template-columns:minmax(0, 1fr) 256px;
    gap:18px 24px;
    align-items:stretch;
   }
   @media (max-width:780px){
    .hf-ed-sankey-layout{
     grid-template-columns:1fr;
    }
   }
   .hf-ed-sankey-main{
    min-width:0;
    background:#FFFFFF;
    border:0;
    border-radius:0;
    padding:0;
    box-shadow:none;
    display:flex;
    flex-direction:column;
    justify-content:space-between;
    gap:14px;
   }
   .hf-ed-sankey-svg-wrap{
    width:100%;
    min-width:0;
    position:relative;
   }
   #hfEdSankeySvg{
    width:100%;
    height:auto;
    display:block;
    overflow:visible;
   }
   #hfEdSankeySvg [data-sk-node],
   #hfEdSankeySvg [data-sk-ribbon]{
    cursor:pointer;
    transition:opacity .16s ease, fill-opacity .16s ease;
   }
   #hfEdSankeySvg.has-hover [data-sk-node]:not(.is-hl){
    opacity:.26;
   }
   #hfEdSankeySvg.has-hover [data-sk-ribbon]:not(.is-hl){
    fill-opacity:.08 !important;
   }
   #hfEdSankeySvg.has-hover [data-sk-ribbon].is-hl{
    fill-opacity:.58 !important;
   }
   .hf-ed-sankey-note{
    margin:4px 0 0;
    padding:0;
    border-top:0;
    font-size:var(--hf-fs-controle);
    line-height:1.54;
    color:var(--ed-muted);
   }

   /* Painel lateral de seleção de ano e marcos */
   .hf-ed-sankey-side{
    background:transparent;
    border:0;
    border-radius:0;
    padding:0;
    display:flex;
    flex-direction:column;
    gap:12px;
    min-width:0;
   }
   .hf-ed-sk-side-eyebrow{
    margin:4px 0 0;
    font-size:var(--hf-fs-nota);
    font-weight:700;
    letter-spacing:.05em;
    line-height:1.3;
    text-transform:uppercase;
    color:var(--ed-muted);
   }
   .hf-ed-sk-stepper{
    display:grid;
    grid-template-columns:34px minmax(0,1fr) 34px;
    align-items:center;
    gap:6px;
    background:#FFFFFF;
    border:0;
    border-radius:12px;
    padding:2px 0 4px;
   }
   .hf-ed-sk-step-btn{
    width:34px;
    height:34px;
    padding:0;
    border-radius:8px;
    border:0;
    background:transparent;
    color:var(--ed-navy);
    font-size:var(--hf-fs-secao);
    font-weight:700;
    line-height:1;
    display:inline-flex;
    align-items:center;
    justify-content:center;
    cursor:pointer;
    transition:all .14s ease;
   }
   .hf-ed-sk-step-btn:hover:not(:disabled){
    background:#E6F6F4;
    border-color:transparent;
    color:var(--ed-teal-dark);
   }
   .hf-ed-sk-step-btn:disabled{
    opacity:.38;
    cursor:not-allowed;
   }
   .hf-ed-sk-yr-center{
    text-align:center;
    min-width:0;
   }
   #hfEdCompAnoVal{
    display:block;
    font-size:var(--hf-fs-titulo);
    font-weight:800;
    line-height:1.12;
    letter-spacing:-.025em;
    color:var(--ed-navy);
    font-variant-numeric:tabular-nums;
   }
   .hf-ed-sk-phase-sub{
    display:block;
    margin-top:3px;
    font-size:var(--hf-fs-nota);
    font-weight:700;
    line-height:1.32;
    color:var(--ed-teal);
    white-space:nowrap;
    overflow:hidden;
    text-overflow:ellipsis;
   }
   .hf-ed-sk-slider-row{
    display:grid;
    grid-template-columns:auto minmax(0,1fr) auto;
    align-items:center;
    gap:8px;
    padding:2px 0;
   }
   .hf-ed-sk-slider-row span{
    font-size:var(--hf-fs-nota);
    font-weight:600;
    color:var(--ed-muted);
    font-variant-numeric:tabular-nums;
   }
   #hfEdCompSlider{
    width:100%;
    height:7px;
    margin:0;
    padding:0;
    border:0;
    border-radius:999px;
    background:linear-gradient(90deg,#00897B 0%,#00897B var(--comp-prog,17.28%),#DCE4EA var(--comp-prog,17.28%));
    appearance:none;
    -webkit-appearance:none;
    cursor:pointer;
    display:block;
   }
   #hfEdCompSlider::-webkit-slider-thumb{
    -webkit-appearance:none;
    width:18px;
    height:18px;
    border-radius:50%;
    background:#00897B;
    border:2.5px solid #FFFFFF;
    box-shadow:0 2px 6px rgba(15,31,45,.28);
    cursor:grab;
    transition:transform .14s ease;
   }
   #hfEdCompSlider::-webkit-slider-thumb:hover{transform:scale(1.12);}
   #hfEdCompSlider::-moz-range-thumb{
    width:18px;
    height:18px;
    border-radius:50%;
    background:#00897B;
    border:2.5px solid #FFFFFF;
    box-shadow:0 2px 6px rgba(15,31,45,.28);
    cursor:grab;
   }
   .hf-ed-sk-play-btn{
    width:100%;
    min-height:36px;
    margin:2px 0;
    padding:6px 12px;
    border-radius:9px;
    border:0;
    background:var(--ed-teal);
    color:#FFFFFF;
    font-size:var(--hf-fs-controle);
    font-weight:700;
    cursor:pointer;
    display:inline-flex;
    align-items:center;
    justify-content:center;
    gap:6px;
    transition:all .15s ease;
   }
   .hf-ed-sk-play-btn:hover{
    background:var(--ed-teal-dark);
    border-color:var(--ed-teal-dark);
   }
   .hf-ed-sk-play-btn.is-playing{
    background:#102C3A;
    border-color:#102C3A;
   }
   .hf-ed-sk-milestones{
    display:flex;
    flex-direction:column;
    gap:5px;
   }
   .hf-ed-sk-ms-btn{
    display:grid;
    grid-template-columns:38px minmax(0,1fr) auto;
    align-items:center;
    gap:6px;
    width:100%;
    padding:6px 8px;
    border-radius:8px;
    border:0;
    background:#FFFFFF;
    line-height:1.35;
    text-align:left;
    cursor:pointer;
    transition:all .14s ease;
   }
   .hf-ed-sk-ms-btn:hover{
    border-color:transparent;
    background:#F2FAF9;
   }
   .hf-ed-sk-ms-btn.is-active{
    background:#E6F6F4;
    border-color:transparent;
   }
   .hf-ed-sk-ms-yr{
    font-size:var(--hf-fs-controle);
    font-weight:700;
    color:var(--ed-navy);
    font-variant-numeric:tabular-nums;
   }
   .hf-ed-sk-ms-btn.is-active .hf-ed-sk-ms-yr{
    color:var(--ed-teal-dark);
   }
   .hf-ed-sk-ms-lbl{
    font-size:var(--hf-fs-nota);
    font-weight:500;
    color:var(--ed-muted);
    white-space:nowrap;
    overflow:hidden;
    text-overflow:ellipsis;
   }
   .hf-ed-sk-ms-btn.is-active .hf-ed-sk-ms-lbl{
    color:var(--ed-navy);
    font-weight:700;
   }
   .hf-ed-sk-ms-dot{
    width:6px;
    height:6px;
    border-radius:50%;
    background:var(--ed-teal);
    opacity:0;
   }
   .hf-ed-sk-ms-btn.is-active .hf-ed-sk-ms-dot{
    opacity:1;
   }

   /* Resumo numérico do motor no rodapé do painel lateral */
   .hf-ed-sk-summary{
    margin-top:auto;
    background:#FFFFFF;
    border:0;
    border-radius:12px;
    padding:12px 0 0;
   }
   .hf-ed-sk-sum-head{
    display:flex;
    align-items:baseline;
    justify-content:space-between;
    gap:8px;
    margin-bottom:10px;
    padding-bottom:8px;
    line-height:1.25;
    border-bottom:1px solid #EEF3F6;
   }
   .hf-ed-sk-sum-head strong{
    font-size:var(--hf-fs-secao);
    font-weight:800;
    color:var(--ed-navy);
    font-variant-numeric:tabular-nums;
   }
   .hf-ed-sk-sum-head span{
    font-size:var(--hf-fs-nota);
    font-weight:600;
    color:var(--ed-muted);
   }
   .hf-ed-sk-sum-rows{
    display:flex;
    flex-direction:column;
    gap:7px;
   }
   .hf-ed-sk-sum-row{
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:8px;
    font-size:var(--hf-fs-nota);
    line-height:1.4;
   }
   .hf-ed-sk-sum-lbl{
    display:inline-flex;
    align-items:center;
    gap:6px;
    color:var(--ed-ink);
    font-weight:500;
   }
   .hf-ed-sk-sum-lbl i{
    width:8px;
    height:8px;
    border-radius:50%;
    flex:none;
   }
   .hf-ed-sk-sum-pct{
    font-weight:700;
    color:var(--ed-navy);
    font-variant-numeric:tabular-nums;
   }

   /* Rede de Proteção (Seguro-Receita) alocada na seção #fila */
   #fila #hfEdCh4Seguro{
    padding:16px 0 22px;
    margin:0 0 18px;
    border-bottom:1px solid #EAEEF2;
   }
   .hf-ed-ch4-seguro{
    display:grid;
    grid-template-columns:minmax(0,1.6fr) minmax(240px,1fr);
    gap:18px 28px;
    align-items:center;
   }
   .hf-ed-seguro-title{
    margin:0 0 8px;
    font-size:var(--hf-fs-cartao);
    font-weight:700;
    line-height:1.3;
    color:var(--ed-navy);
   }
   .hf-ed-seguro-text{
    margin:0;
    font-size:var(--hf-fs-texto);
    font-weight:400;
    line-height:1.58;
    color:#2E4654;
   }
   .hf-ed-seguro-side{
    display:flex;
    flex-direction:column;
    gap:12px;
    padding-left:20px;
    border-left:1px solid var(--ed-border);
   }
   .hf-ed-tbl-head{
    display:flex;
    flex-wrap:wrap;
    align-items:center;
    justify-content:space-between;
    gap:10px 14px;
    margin-bottom:12px;
   }
   .hf-ed-tbl-controls{
    display:flex;
    flex-wrap:wrap;
    align-items:center;
    gap:8px;
   }
   .hf-ed-tbl-search{
    min-height:34px;
    padding:4px 10px;
    border-radius:8px;
    border:1px solid var(--ed-border-strong);
    font-size:var(--hf-fs-controle);
    width:155px;
    background:#FFFFFF;
    color:var(--ed-ink);
   }
   .hf-ano-marco-tag{
    display:inline-block;
    margin-left:6px;
    padding:1px 6px;
    border-radius:999px;
    font-size:var(--hf-fs-nota);
    font-weight:700;
    background:var(--ed-teal-soft);
    color:#00695C;
    border:1px solid #B2DFDB;
    vertical-align:middle;
   }

   /* Tooltip escuro translúcido com backdrop-filter (@editorial_fiscal) */
   .hf-tooltip{
    position:fixed;
    z-index:120;
    pointer-events:none;
    opacity:0;
    transform:translateY(4px);
    transition:opacity .12s ease, transform .12s ease;
    font-family:var(--hf-font-family);
    font-weight:400;
    background:rgba(15,41,66,.96);
    backdrop-filter:blur(10px);
    -webkit-backdrop-filter:blur(10px);
    border:1px solid rgba(203,213,225,.28);
    color:#F1F5F9;
    padding:10px 13px;
    border-radius:8px;
    font-size:var(--hf-fs-nota);
    min-width:225px;
    max-width:330px;
    box-shadow:0 8px 20px rgba(15,27,51,.18);
   }
   .hf-tooltip.is-visible{opacity:1;transform:translateY(0);}
   .hf-tooltip-ano{font-family:var(--hf-font-family);font-weight:700;margin-bottom:6px;color:#B3822F;font-size:var(--hf-fs-nota);}
   .hf-tooltip-row{display:flex;align-items:center;justify-content:space-between;gap:14px;margin:3px 0;}
   .hf-tooltip-row span{display:inline-flex;align-items:center;gap:6px;color:#DCE4EB;min-width:0;}
   .hf-tooltip-row b{white-space:nowrap;font-weight:600;font-variant-numeric:tabular-nums;}
   .hf-tooltip-dot{display:inline-block;width:8px;height:8px;border-radius:50%;flex:none;}
   .hf-tooltip-dot.is-dash{width:11px;height:0;border-radius:0;border-top:2px dashed currentColor;background:transparent !important;}
   .hf-tooltip-dot.is-swatch{width:9px;height:9px;border-radius:2px;}
   .hf-tooltip-row.is-layer{padding-left:8px;font-size:var(--hf-fs-nota);}
   .hf-tooltip-row.is-layer span{color:#DCE4EB;}
   .hf-tooltip-row.is-layer b small{opacity:.72;font-weight:400;margin-left:3px;}
   .hf-tooltip-diff{margin-top:6px;padding-top:5px;border-top:1px solid rgba(203,213,225,.22);font-weight:600;color:#EDF6F2;}
   .hf-tooltip-diff.is-loss{color:#B3822F;}


   /* === Capítulo 4 · Comparação entre Municípios (Design Analítico Limpo) === */
   .cmp-section{margin-top:0;}
   .cmp-head-row{
    display:flex;
    flex-wrap:wrap;
    align-items:baseline;
    justify-content:space-between;
    gap:6px 16px;
    margin-bottom:14px;
   }
   .cmp-head-row .hf-ed-eyebrow{margin:0;}

   /* Faixa unificada de seleção de municípios (busca + selecionados + região imediata) */
   .cmp-workspace{
    background:#FFFFFF;
    border:1px solid #DDE7EC;
    border-radius:16px;
    padding:14px 18px;
    box-shadow:0 4px 18px rgba(15,38,52,.04);
    margin-bottom:16px;
    display:flex;
    flex-direction:column;
    gap:12px;
   }
   .cmp-workspace-top{
    display:flex;
    flex-wrap:wrap;
    align-items:flex-end;
    justify-content:space-between;
    gap:12px 18px;
   }
   .cmp-workspace .adicionar-comparacao{
    gap:8px;
    flex:0 1 360px;
    min-width:240px;
   }
   .cmp-workspace .campo-busca-nacional{flex:1 1 auto;width:auto;min-width:170px;}
   .cmp-workspace .campo-busca-nacional label{
    font-size:var(--hf-fs-nota);
    font-weight:700;
    color:var(--ed-muted);
    text-transform:uppercase;
    letter-spacing:.04em;
    margin-bottom:4px;
   }
   .cmp-workspace input{
    min-height:36px;
    padding:6px 11px;
    border-radius:9px;
    border:1px solid #CBD8E0;
    background:#F8FAFC;
    color:var(--ed-ink);
    font-size:var(--hf-fs-controle);
    transition:background .14s ease, border-color .14s ease;
   }
   .cmp-workspace input:focus{
    background:#FFFFFF;
    border-color:var(--ed-teal);
   }
   .cmp-selected-wrap{
    display:flex;
    flex-wrap:wrap;
    align-items:center;
    gap:8px 10px;
    flex:1 1 320px;
    justify-content:flex-end;
   }
   #hfEdCh4Comparar #cidadesComparar{
    display:flex;
    flex-wrap:wrap;
    gap:6px;
    margin:0;
    padding:0;
    list-style:none;
   }
   #hfEdCh4Comparar #cidadesComparar li{
    display:inline-flex;
    align-items:center;
    gap:6px;
    border-radius:999px;
    padding:4px 10px;
    font-size:var(--hf-fs-controle);
    font-weight:700;
    color:var(--ed-navy);
    background:#F7FAFB;
    border:1px solid #D3DFE6;
   }
   #hfEdCh4Comparar #cidadesComparar li.is-header-city{
    background:#EBF7F5;
    border-color:#9ED5CE;
    color:#0C4A43;
   }
   #hfEdCh4Comparar #cidadesComparar button{
    border:0;
    background:transparent;
    padding:0 2px;
    line-height:1;
    font-size:var(--hf-fs-cartao);
    color:#64748B;
   }
   #hfEdCh4Comparar #cidadesComparar button:hover{color:#B8434F;}
   .cmp-count-pill{
    display:inline-flex;
    align-items:center;
    justify-content:center;
    padding:3px 9px;
    border-radius:999px;
    background:#F1F5F8;
    border:1px solid #DCE5EC;
    font-size:var(--hf-fs-nota);
    font-weight:700;
    color:var(--ed-muted);
    font-variant-numeric:tabular-nums;
    white-space:nowrap;
   }
   .cmp-sugestoes-row{
    display:flex;
    flex-wrap:wrap;
    align-items:center;
    gap:7px 10px;
    padding-top:10px;
    border-top:1px solid #EEF3F6;
   }
   .cmp-sug-lbl{
    font-size:var(--hf-fs-nota);
    font-weight:700;
    color:var(--ed-muted);
    white-space:nowrap;
   }
   .cmp-sugestoes{display:flex;flex-wrap:wrap;gap:6px;}
   .cmp-chip-btn{
    padding:4px 11px;
    border-radius:999px;
    border:1px solid #D2DFE6;
    background:#FFFFFF;
    color:var(--ed-navy);
    font-size:var(--hf-fs-nota);
    font-weight:600;
    cursor:pointer;
    transition:all .14s ease;
   }
   .cmp-chip-btn:hover:not(:disabled){
    border-color:var(--ed-teal);
    background:var(--ed-teal-soft);
    color:#005F56;
   }
   .cmp-chip-btn.is-added{
    border-color:#007F73;
    background:#007F73;
    color:#FFFFFF;
   }
   .cmp-chip-btn.is-added:hover{
    background:#00685E;
    border-color:#00685E;
    color:#FFFFFF;
   }
   .cmp-chip-btn:disabled{opacity:.42;cursor:not-allowed;}
   #avisoComparar{
    margin:0;
    font-size:var(--hf-fs-controle);
    color:#B8434F;
    font-weight:600;
   }
   #avisoComparar:empty{display:none;}

   /* Card principal do Gráfico Comparativo (largura total, consistente com Cap. 1 e Cap. 2) */
   .cmp-chart-card{
    background:#FFFFFF;
    border:1px solid #DDE7EC;
    border-radius:16px;
    padding:16px 18px 14px;
    box-shadow:0 8px 26px rgba(15,38,52,.05), 0 1px 3px rgba(15,38,52,.03);
    margin-bottom:16px;
   }
   .cmp-chart-head{
    display:flex;
    flex-wrap:wrap;
    align-items:center;
    justify-content:space-between;
    gap:10px 14px;
    padding-bottom:12px;
    margin-bottom:10px;
    border-bottom:1px solid #EEF3F6;
   }
   .cmp-chart-sub{
    font-size:var(--hf-fs-controle);
    font-weight:600;
    color:var(--ed-muted);
   }
   .cmp-view-controls{
    display:flex;
    flex-wrap:wrap;
    align-items:center;
    gap:8px;
   }
   .cmp-view-controls .hf-ed-seg{
    background:#F1F5F8;
    border:1px solid #E2EBEF;
    border-radius:10px;
    padding:3px;
   }
   .cmp-view-controls .hf-ed-seg-btn{
    min-height:28px;
    padding:4px 10px;
    font-size:var(--hf-fs-nota);
    font-weight:600;
    color:#48606E;
   }
   .cmp-view-controls .hf-ed-seg-btn.is-active{
    background:#102C3A;
    color:#FFFFFF;
    box-shadow:0 2px 6px rgba(16,44,58,.18);
   }
   .cmp-svg-wrap{position:relative;width:100%;}
   #hfEdCh4Comparar #graficoComparar{
    width:100%;
    height:358px;
    display:block;
    cursor:crosshair;
   }
   .cmp-tooltip{
    position:absolute;
    z-index:25;
    pointer-events:none;
    min-width:195px;
    max-width:260px;
    padding:9px 12px;
    border-radius:10px;
    background:rgba(15,41,66,.96);
    color:#F1F5F9;
    font-size:var(--hf-fs-nota);
    box-shadow:0 12px 26px rgba(15,27,51,.26);
   }
   .cmp-tooltip-yr{
    display:flex;
    justify-content:space-between;
    gap:10px;
    font-weight:700;
    color:#B3822F;
    padding-bottom:4px;
    margin-bottom:5px;
    border-bottom:1px solid rgba(255,255,255,.14);
   }
   .cmp-tooltip-row{
    display:flex;
    justify-content:space-between;
    align-items:center;
    gap:10px;
    margin:3px 0;
   }
   .cmp-tooltip-name{display:inline-flex;align-items:center;gap:6px;color:#DCE4EB;}
   .cmp-tooltip-dot{display:inline-block;width:8px;height:8px;border-radius:50%;flex:none;}
   .cmp-tooltip-hint{
    margin-top:6px;
    padding-top:5px;
    border-top:1px solid rgba(255,255,255,.12);
    font-size:var(--hf-fs-nota);
    color:#DCE4EB;
   }
   .cmp-horizon-bar{
    margin-top:8px;
    padding:10px 12px 8px;
    border-radius:11px;
    background:#F5F9FA;
    border:1px solid #E4EDF1;
   }
   .cmp-horizon-head{
    display:flex;
    flex-wrap:wrap;
    align-items:center;
    justify-content:space-between;
    gap:8px;
    margin-bottom:8px;
    font-size:var(--hf-fs-controle);
    color:var(--ed-muted);
   }
   .cmp-horizon-head strong{color:var(--ed-navy);font-variant-numeric:tabular-nums;}
   .cmp-ticks,.cmp-year-jumps{display:flex;flex-wrap:wrap;gap:4px;}
   .cmp-ticks button,.cmp-year-jumps button{
    padding:3px 9px;
    border-radius:7px;
    border:1px solid #D9E5EB;
    background:#FFFFFF;
    color:#48606E;
    font-size:var(--hf-fs-nota);
    font-weight:700;
    font-variant-numeric:tabular-nums;
    cursor:pointer;
    transition:all .14s ease;
   }
   .cmp-ticks button:hover,.cmp-year-jumps button:hover{
    border-color:var(--ed-teal);
    background:var(--ed-teal-soft);
    color:#00685E;
   }
   .cmp-ticks button.is-active,.cmp-year-jumps button.is-active{
    background:#007F73;
    border-color:#007F73;
    color:#FFFFFF;
   }
   .cmp-slider{
    width:100%;
    height:6px;
    border-radius:999px;
    appearance:none;
    -webkit-appearance:none;
    background:linear-gradient(to right,var(--ed-teal) 0%,var(--ed-teal) var(--cmp-prog,20%),#DCE6EB var(--cmp-prog,20%),#DCE6EB 100%);
    outline:none;
    cursor:pointer;
   }
   .cmp-slider::-webkit-slider-thumb{
    -webkit-appearance:none;
    width:16px;
    height:16px;
    border-radius:50%;
    background:#00897B;
    border:2.5px solid #FFFFFF;
    box-shadow:0 1px 5px rgba(15,31,45,.28);
   }

   /* Quadro Comparativo unificado (substitui a redundância do painel lateral) */
   .cmp-table-card{
    background:#FFFFFF;
    border:1px solid #DDE7EC;
    border-radius:16px;
    padding:16px 18px 14px;
    box-shadow:0 4px 18px rgba(15,38,52,.04);
   }
   .cmp-table-head{
    display:flex;
    flex-wrap:wrap;
    align-items:center;
    justify-content:space-between;
    gap:10px 14px;
    margin-bottom:12px;
   }
   .cmp-table-title-wrap{
    display:flex;
    flex-direction:column;
    gap:2px;
   }
   .cmp-subhead{
    display:block;
    font-size:var(--hf-fs-cartao);
    font-weight:800;
    color:var(--ed-navy);
    letter-spacing:-.01em;
   }
   .cmp-table-sub{
    display:block;
    font-size:var(--hf-fs-nota);
    color:var(--ed-muted);
   }
   .cmp-table-actions{
    display:flex;
    flex-wrap:wrap;
    align-items:center;
    gap:8px 10px;
   }
   #btnCmpTodaUf.is-active{
    background:#102C3A;
    border-color:#102C3A;
    color:#FFFFFF;
   }
   .cmp-tbl-wrap{
    overflow:auto;
    border:1px solid #E4ECF0;
    border-radius:10px;
    background:#FFFFFF;
   }
   .cmp-tbl-wrap.is-uf-full{max-height:460px;}
   .cmp-tbl-wrap table{
    width:100%;
    border-collapse:collapse;
    font-variant-numeric:tabular-nums;
    margin:0;
   }
   .cmp-tbl-wrap thead th{
    position:sticky;
    top:0;
    z-index:2;
    background:#F4F8FA;
    color:var(--ed-navy);
    font-size:var(--hf-fs-nota);
    font-weight:700;
    padding:9px 12px;
    border-bottom:1px solid #DCE5EC;
    cursor:pointer;
    user-select:none;
    text-align:right;
    white-space:nowrap;
   }
   .cmp-tbl-wrap thead th:first-child{text-align:left;}
   .cmp-tbl-wrap tbody td,.cmp-tbl-wrap tfoot td{
    padding:9px 12px;
    border-bottom:1px solid #EEF3F6;
    font-size:var(--hf-fs-controle);
    text-align:right;
    vertical-align:middle;
   }
   .cmp-tbl-wrap tbody td:first-child,.cmp-tbl-wrap tfoot td:first-child{text-align:left;}
   .cmp-tbl-wrap tbody tr[data-cmp-row]{cursor:pointer;}
   .cmp-tbl-wrap tbody tr:hover{background:#F6FAFA;}
   .cmp-tbl-wrap tbody tr.is-hl{background:#E6F6F4;}
   .cmp-tbl-wrap tbody tr.is-header-row{background:#F4FAF9;font-weight:600;}
   .cmp-tbl-wrap tfoot td{
    position:sticky;
    bottom:0;
    background:#F4F8FA;
    font-weight:700;
    border-top:1.5px solid #D3DFE6;
    border-bottom:0;
   }
   .cmp-city-wrap{display:flex;align-items:center;gap:8px;}
   .cmp-rank-num{min-width:1.5em;font-size:var(--hf-fs-nota);color:var(--ed-muted);font-weight:600;}
   .cmp-city-meta{display:flex;flex-direction:column;gap:1px;}
   .cmp-city-name{font-weight:700;color:var(--ed-navy);}
   .cmp-city-pop{font-size:var(--hf-fs-nota);color:var(--ed-muted);}
   .cmp-bar-cell{display:inline-flex;flex-direction:column;align-items:flex-end;gap:3px;min-width:108px;}
   .cmp-micro-track{width:100px;height:5px;border-radius:999px;background:#F1F5F9;overflow:hidden;}
   .cmp-micro-fill{height:100%;border-radius:999px;}
   .cmp-pill{
    display:inline-flex;
    align-items:center;
    padding:2px 8px;
    border-radius:999px;
    font-size:var(--hf-fs-nota);
    font-weight:700;
    font-variant-numeric:tabular-nums;
    white-space:nowrap;
   }
   .cmp-pill.is-gain{background:#EDF6F2;color:#1F5E47;}
   .cmp-pill.is-loss{background:#FBF1F1;color:#942A2A;}
   .cmp-pill.is-neutral{background:#EDF2F5;color:#526775;}

   /* Responsividade iPad & Mobile */
   @media (max-width:820px){
    .hf-ed-ch1,.hf-ed-ch4-seguro,.cmp-main-grid{
     grid-template-columns:1fr;
    }
    .hf-ed-ch1-text{
     padding-right:0;
     padding-bottom:16px;
     border-right:0;
     border-bottom:1px solid var(--ed-border);
    }
    .hf-ed-seguro-side{
     padding-left:0;
     padding-top:14px;
     border-left:0;
     border-top:1px solid var(--ed-border);
    }
    .hf-ed-seg-btn,.hf-ed-hor-btn,.hf-ed-btn,.hf-ed-premissas-btn{
     min-height:40px;
    }
   }
   .hf-ed-dest-dot{
    display:inline-block;
    width:7px;
    height:7px;
    border-radius:50%;
    margin-left:5px;
    background:#2D7A5E;
    vertical-align:middle;
   }
   .hf-ed-dest-dot.is-empty{
    background:#94A3B8;
   }
   .hf-ed-dest-cfg-btn{
    border:1px solid var(--ed-border-strong);
    background:#FFFFFF;
    color:var(--ed-muted);
    border-radius:8px;
    min-height:34px;
    padding:0 9px;
    font-size:var(--hf-fs-nota);
    font-weight:600;
    cursor:pointer;
    transition:all .14s ease;
   }
   .hf-ed-dest-cfg-btn:hover{
    border-color:var(--ed-teal);
    color:var(--ed-teal);
    background:#EFF9F7;
   }
   .hf-dest-modal-card{
    max-width:min(540px,95vw) !important;
    width:95vw !important;
    padding:0 !important;
    overflow:hidden !important;
   }
   .hf-dest-modal-body{
    padding:18px 20px;
    display:flex;
    flex-direction:column;
    gap:14px;
    font-size:var(--hf-fs-texto);
    line-height:1.5;
    color:#243B47;
   }
   .hf-dest-box{
    background:#F4F8FA;
    border:1px solid #D7E4EA;
    border-radius:10px;
    padding:13px 15px;
   }
   .hf-dest-box strong{
    display:block;
    color:#0F1F2D;
    margin-bottom:5px;
    font-size:var(--hf-fs-texto);
   }
   .hf-dest-box code{
    display:block;
    margin-top:7px;
    padding:8px 10px;
    border-radius:7px;
    background:#0F1F2D;
    color:#A7F3D0;
    font-size:var(--hf-fs-nota);
    overflow-x:auto;
    white-space:pre;
   }
   .hf-dest-status-msg{
    margin:0;
    padding:9px 12px;
    border-radius:8px;
    background:#E6F6F4;
    border:1px solid #B2DFDB;
    color:#005F56;
    font-size:var(--hf-fs-controle);
    font-weight:600;
   }
   .hf-dest-status-msg.is-err{
    background:#FDF2F3;
    border-color:#F5C2C7;
    color:#9B2226;
   }
   @media (max-width:640px){
    #projecao{padding:0 0 20px;}
    .hf-ed-ctrlbar{padding:10px 0 12px;}
    .hf-ed-card{padding:18px 0 22px;}
    .hf-ed-anchors{grid-template-columns:1fr;}
   }
  `;
  const style = document.createElement('style');
  style.id = 'hfEditorialCss';
  style.textContent = css;
  document.head.appendChild(style);
 }

 // A largura do viewBox varia entre gráficos. Compensar só a escala do
 // texto dos eixos, mantendo as coordenadas dos dados e das interações.
 function iniciarEixos(){
  if (!window.ResizeObserver || !window.MutationObserver) return;
  const ajustar = svg => {
   const largura = svg.viewBox.baseVal.width;
   if (!largura || !svg.querySelector('[data-hf-axis]')) return;
   // Os gráficos com largura fixa precisam de espaço para todos os anos.
   // Projeção, Comparação e Demografia já desenham na largura do contêiner.
   if (svg.matches('.nt-svg,.evo-svg,.fp-plot > svg')) {
    if (!svg.parentElement.classList.contains('hf-eixos-rolagem')) {
     const box = document.createElement('div');
     box.className = 'hf-eixos-rolagem';
     svg.before(box);
     box.appendChild(svg);
    }
    svg.style.setProperty('--hf-min-grafico', Math.ceil(largura * .82) + 'px');
   }
   const escala = svg.getScreenCTM()?.a;
   if (escala > 0) svg.style.setProperty('--hf-escala-eixos', String(1 / escala));
  };
  const redimensionar = new ResizeObserver(entradas => {
   for (const {target} of entradas) ajustar(target);
  });
  // Os módulos fiscais recriam o SVG. Os demais conservam a raiz e
  // redesenham o conteúdo. Observar somente esses contêineres e atributos.
  const observar = svg => { redimensionar.observe(svg); ajustar(svg); };
  const fixos = new MutationObserver(registros => {
   for (const svg of new Set(registros.map(r=>r.target))) ajustar(svg);
  });
  for (const svg of document.querySelectorAll('svg.nt-svg,svg.evo-svg,#hfExpSvg,#linhasReceita,#graficoComparar')){
   fixos.observe(svg,{attributes:true,attributeFilter:['viewBox']});
   observar(svg);
  }
  const atuais = new WeakMap();
  const atualizar = host => {
   const svg = host.querySelector('svg'), anterior = atuais.get(host);
   if (svg===anterior) return;
   if (anterior) redimensionar.unobserve(anterior);
   atuais.set(host,svg);
   if (svg) observar(svg);
  };
  const fiscais = new MutationObserver(registros => {
   for (const host of new Set(registros.map(r=>r.target))) atualizar(host);
  });
  for (const host of document.querySelectorAll('#equilibrioFiscal .fp-plot')){
   fiscais.observe(host,{childList:true});
   atualizar(host);
  }
 }

 function initModernizacao(){
  injectStyles();
  iniciarEixos();

  // 1. Barra superior sticky agrupando seletores + abas (quando não há sidebar)
  const seletores = document.querySelector('.seletores-localidade');
  const abas = document.querySelector('nav.abas-principais');
  if(seletores && abas && !document.getElementById('hfLeftSidebar') && !document.querySelector('.hf-sticky-bar')){
   const sticky = document.createElement('div');
   sticky.className = 'hf-sticky-bar';
   seletores.parentNode.insertBefore(sticky, seletores);
   sticky.appendChild(seletores);
   sticky.appendChild(abas);
   window.addEventListener('scroll', () => {
    sticky.classList.toggle('is-stuck', window.scrollY > 120);
   }, {passive:true});
  }

  const projecao = document.getElementById('projecao');
  if(!projecao) return;

  const projFig = projecao.querySelector('.proj-fig');
  const svgGraf = document.getElementById('linhasReceita');
  const ajustarCenario = document.getElementById('ajustarCenario');

  // === JANELA FLUTUANTE DE PREMISSAS & DELEGAÇÃO GLOBAL DE CENÁRIOS ===
  if(!document.body.dataset.hfPremissasInit){
   document.body.dataset.hfPremissasInit = '1';

   // Assinatura atual das premissas para detectar alterações efetivas em qualquer aba
   const assinaturaPremissasAtual = () => {
    const partes = [
     document.getElementById('modoValores')?.value || '',
     document.getElementById('modoPopulacao')?.value || '',
     document.getElementById('baseDestino')?.value || '',
     document.getElementById('modoCrescimentoNacional')?.value || 'demografico',
     window.__HF_MODS__?.recursosLivres?.assinaturaTaxas?.() || ''
    ];
    document.querySelectorAll('input[data-param]').forEach(inp => {
     const num = parseFloat(String(inp.value || '').trim().replace(',', '.'));
     partes.push(inp.dataset.param + '=' + (Number.isFinite(num) ? num.toFixed(6) : String(inp.value || '').trim()));
    });
    return partes.join('|');
   };

   // Modal obrigatório de aviso: só fecha ao clicar em "Ciente"
   const garantirModalAvisoPremissas = () => {
    let aviso = document.getElementById('hfAvisoPremissasModal');
    if(aviso) return aviso;
    aviso = document.createElement('div');
    aviso.id = 'hfAvisoPremissasModal';
    aviso.className = 'hf-aviso-backdrop';
    aviso.dataset.lockClose = '1';
    aviso.setAttribute('role', 'alertdialog');
    aviso.setAttribute('aria-modal', 'true');
    aviso.setAttribute('aria-labelledby', 'hfAvisoPremissasTitulo');
    aviso.setAttribute('aria-describedby', 'hfAvisoPremissasTexto');
    aviso.innerHTML = `
     <div class="hf-aviso-card">
      <div class="hf-aviso-head">
       <div class="hf-aviso-icon" aria-hidden="true">⚙</div>
       <h3 id="hfAvisoPremissasTitulo">Premissas da simulação atualizadas</h3>
      </div>
      <p id="hfAvisoPremissasTexto" class="hf-aviso-body">
       Os gráficos e indicadores vinculados foram recalculados para a <strong>sua simulação</strong>. Os dados de origem e as simulações dos outros assinantes permanecem intactos.
      </p>
      <div class="hf-aviso-actions">
       <button type="button" id="hfAvisoPremissasCienteBtn" class="hf-aviso-ciente-btn">Ciente</button>
      </div>
     </div>`;
    document.body.appendChild(aviso);
    document.getElementById('hfAvisoPremissasCienteBtn').addEventListener('click', () => {
     aviso.classList.remove('open');
    });
    return aviso;
   };

   const mostrarAvisoAlteracaoGlobal = () => {
    const aviso = garantirModalAvisoPremissas();
    aviso.classList.add('open');
    setTimeout(() => document.getElementById('hfAvisoPremissasCienteBtn')?.focus(), 40);
   };
   window.hfMostrarAvisoPremissasAlteradas = mostrarAvisoAlteracaoGlobal;

   // O editor de premissas e o simulador local compartilham o cabeçalho e o arraste.
   const prepararAjudasPremissas = modal => {
    let ativa = null;
    const ocultar = () => {
     if(ativa) ativa.hidden = true;
     ativa = null;
    };
    modal.querySelectorAll('.hf-prem-ajuda').forEach(botao => {
     const dica = document.getElementById(botao.getAttribute('aria-describedby'));
     // Manter os mesmos nós que recebem os índices de cada município,
     // mas fora do cartão rolável para o balão não ficar cortado.
     modal.appendChild(dica);
     const exibir = () => {
      ocultar();
      ativa = dica;
      dica.hidden = false;
      const r = botao.getBoundingClientRect();
      const x = r.left + (r.width - dica.offsetWidth) / 2;
      const abaixo = r.bottom + 6;
      const y = abaixo + dica.offsetHeight <= window.innerHeight - 10
       ? abaixo : r.top - dica.offsetHeight - 6;
      dica.style.left = Math.max(10, Math.min(x, window.innerWidth - dica.offsetWidth - 10)) + 'px';
      dica.style.top = Math.max(10, y) + 'px';
     };
     botao.addEventListener('pointerenter', exibir);
     botao.addEventListener('pointerleave', () => {
      if(ativa === dica && document.activeElement !== botao) ocultar();
     });
     botao.addEventListener('focus', exibir);
     botao.addEventListener('blur', () => { if(ativa === dica) ocultar(); });
     botao.addEventListener('click', exibir);
    });
    modal.addEventListener('pointerdown', e => { if(!e.target.closest('.hf-prem-ajuda')) ocultar(); });
    modal.addEventListener('scroll', ocultar, true);
    window.addEventListener('resize', ocultar);
    modal.addEventListener('keydown', e => {
     if(ativa && e.key === 'Escape'){
      e.stopPropagation();
      ocultar();
     }
    });
    return ocultar;
   };

   const prepararJanelaPremissas = modal => {
    const modalCard = modal.querySelector('.hf-premissas-card');
    const modalHead = modal.querySelector('.hf-premissas-head');

    const sincronizarCorCabecalhoSite = () => {
     const topHdr = document.getElementById('hfTopHeader') || document.querySelector('.topbar');
     if(!topHdr || !modalHead) return;
     const cs = getComputedStyle(topHdr);
     if(cs.backgroundColor && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent'){
      modalHead.style.setProperty('background-color', cs.backgroundColor, 'important');
     }
     if(cs.backgroundImage && cs.backgroundImage !== 'none'){
      modalHead.style.setProperty('background-image', cs.backgroundImage, 'important');
     } else {
      modalHead.style.setProperty('background-image', 'none', 'important');
     }
    };

    // Movimentação livre da janela pela área do browser arrastando o cabeçalho
    let arrastando = false, moveuArraste = false, dragStartX = 0, dragStartY = 0, cardStartL = 0, cardStartT = 0;
    const limiteVertical = () => Math.max(8, window.innerHeight - modalCard.offsetHeight - 8);
    const limitarPosicaoCard = () => {
     if(!modalCard || modalCard.style.position !== 'fixed') return;
     const r = modalCard.getBoundingClientRect();
     if(!r.width) return;
     const maxL = Math.max(8, window.innerWidth - r.width - 8);
     const maxT = limiteVertical();
     const curL = parseFloat(modalCard.style.left) || r.left;
     const curT = parseFloat(modalCard.style.top) || r.top;
     modalCard.style.left = Math.min(maxL, Math.max(8, curL)) + 'px';
     modalCard.style.top = Math.min(maxT, Math.max(8, curT)) + 'px';
    };
    if(modalHead && modalCard){
     modalHead.addEventListener('pointerdown', e => {
      if(e.button !== 0 && e.pointerType === 'mouse') return;
      if(e.target.closest('button')) return;
      const r = modalCard.getBoundingClientRect();
      modalCard.style.position = 'fixed';
      modalCard.style.margin = '0';
      modalCard.style.left = r.left + 'px';
      modalCard.style.top = r.top + 'px';
      modalCard.style.transform = 'none';
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      cardStartL = r.left;
      cardStartT = r.top;
      arrastando = true;
      moveuArraste = false;
      modalHead.classList.add('is-dragging');
      try { modalHead.setPointerCapture(e.pointerId); } catch(_){}
      e.preventDefault();
     });
     modalHead.addEventListener('pointermove', e => {
      if(!arrastando) return;
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      if(Math.abs(dx) > 2 || Math.abs(dy) > 2) moveuArraste = true;
      const w = modalCard.offsetWidth || 385;
      const maxL = Math.max(8, window.innerWidth - w - 8);
      const maxT = limiteVertical();
      modalCard.style.left = Math.min(maxL, Math.max(8, cardStartL + dx)) + 'px';
      modalCard.style.top = Math.min(maxT, Math.max(8, cardStartT + dy)) + 'px';
     });
     const encerrarArraste = e => {
      if(!arrastando) return;
      arrastando = false;
      modalHead.classList.remove('is-dragging');
      try { modalHead.releasePointerCapture(e.pointerId); } catch(_){}
      if(moveuArraste){
       setTimeout(() => { moveuArraste = false; }, 60);
      }
     };
     modalHead.addEventListener('pointerup', encerrarArraste);
     modalHead.addEventListener('pointercancel', encerrarArraste);
     window.addEventListener('resize', limitarPosicaoCard);
     // A chegada das taxas e a abertura das notas podem aumentar a janela.
     if(window.ResizeObserver){
      new ResizeObserver(limitarPosicaoCard).observe(modalCard);
     }
    }
    return {
     posicionar(){ sincronizarCorCabecalhoSite(); limitarPosicaoCard(); },
     emArraste: () => moveuArraste
    };
   };

   // Modal flutuante sobre o gráfico para as Premissas (compartilhado por todas as abas)
   if(ajustarCenario && !document.getElementById('hfPremissasModal')){
    const modal = document.createElement('div');
    modal.id = 'hfPremissasModal';
    modal.className = 'modal-backdrop';
    modal.dataset.customClose = '1';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'hfPremissasTitulo');
    modal.innerHTML = `
     <div class="modal-card hf-premissas-card">
      <div class="hf-premissas-head">
       <span id="hfPremissasTitulo" class="hf-premissas-title" role="heading" aria-level="3" style="color:#FFFFFF !important;-webkit-text-fill-color:#FFFFFF !important;opacity:1 !important;display:block !important;">Premissas da Projeção</span>
       <button type="button" class="hf-modal-serie-close" id="hfPremissasFecharX" aria-label="Fechar janela de premissas">×</button>
      </div>
      <div class="hf-premissas-body" id="hfPremissasBody"></div>
      <div class="hf-premissas-foot">
       <button type="button" class="hf-ed-btn is-primary" id="hfPremissasAplicarBtn">Aplicar</button>
      </div>
     </div>`;
    document.body.appendChild(modal);

    const paramsInner = ajustarCenario.querySelector('.parametros');
    const modalBody = document.getElementById('hfPremissasBody');
    if(paramsInner && modalBody) modalBody.appendChild(paramsInner);
    const acoesRow = modalBody?.querySelector('.acoes-cenario');
    const modalFoot = modal.querySelector('.hf-premissas-foot');
    const aplicarBtn = document.getElementById('hfPremissasAplicarBtn');
    if(acoesRow && modalFoot && aplicarBtn){
     modalFoot.insertBefore(acoesRow, aplicarBtn);
    }
    ajustarCenario.classList.add('hf-legacy-hidden');

    let assinaturaAoAbrir = '';
    const setExpandedPremissas = expanded => {
     document.querySelectorAll('#hfEdPremissasBtn, [data-hf-open-premissas]').forEach(btn => {
      btn.setAttribute('aria-expanded', String(expanded));
     });
    };

    const janela = prepararJanelaPremissas(modal);
    const ocultarAjuda = prepararAjudasPremissas(modal);
    // A janela também é aberta antes da primeira visita a Equilíbrio Fiscal.
    const gradeTaxas = document.getElementById('hfPremTaxasGrid');
    const statusTaxas = document.getElementById('hfPremTaxasStatus');
    const acessoTaxas = () => typeof hfPodeVerAba === 'function' && hfPodeVerAba('equilibrioFiscal');
    let cargaTaxas = 0;
    const carregarTaxas = async () => {
     const carga = ++cargaTaxas;
     // O ISS e a cota-parte do ICMS pertencem à Projeção e continuam
     // disponíveis mesmo sem a aba fiscal ou enquanto a MSC carrega.
     gradeTaxas.classList.add('sem-dados-fiscais');
     statusTaxas.hidden = !acessoTaxas();
     if(statusTaxas.hidden) return;
     statusTaxas.textContent = 'Carregando taxas do município…';
     try{
      if(!window.__HF_MODS__?.recursosLivres) await window.hfGarantirModulo('equilibrio');
      if(carga !== cargaTaxas) return;
      if(!acessoTaxas()){ statusTaxas.hidden = true; return; }
      await window.__HF_MODS__.recursosLivres.prepararPremissas();
     }catch(err){
      if(carga !== cargaTaxas) return;
      statusTaxas.textContent = 'Não foi possível carregar as taxas. Reabra a janela para tentar novamente.';
      console.warn('[Premissas] Falha no carregamento das taxas',err);
     }
    };
    const abrirPremissas = () => {
     modal.classList.add('open');
     janela.posicionar();
     setExpandedPremissas(true);
     requestAnimationFrame(() => {
      if(!modal.classList.contains('open')) return;
      if(window.hfProjState?.categoria !== 'projetado'){
       window.hfProjApi?.setCategoria?.('projetado');
      }
      window.hfProjApi?.sincronizarUiDestino?.();
      syncSlidersFromInputs();
      assinaturaAoAbrir = assinaturaPremissasAtual();
      carregarTaxas();
     });
    };

    const fecharPremissas = (forcarFechar = false) => {
     if(!forcarFechar && !gradeTaxas.classList.contains('sem-dados-fiscais')){
      const invalido = gradeTaxas.querySelector('input:invalid');
      if(invalido){ invalido.reportValidity(); return; }
     }
     const aplicadoOk = window.hfProjApi?.aplicarPremissas?.();
     if(!forcarFechar && aplicadoOk === false) return;
     const mudou = assinaturaAoAbrir !== '' && assinaturaPremissasAtual() !== assinaturaAoAbrir;
     assinaturaAoAbrir = '';
     cargaTaxas++;
     ocultarAjuda();
     modal.classList.remove('open');
     setExpandedPremissas(false);
     if(mudou) mostrarAvisoAlteracaoGlobal();
    };

    window.hfAbrirPremissasModal = abrirPremissas;
    document.getElementById('hfEdPremissasBtn')?.addEventListener('click', abrirPremissas);
    document.getElementById('hfPremissasFecharX').addEventListener('click', () => fecharPremissas(true));
    document.getElementById('hfPremissasAplicarBtn').addEventListener('click', () => fecharPremissas(false));
    modal.addEventListener('click', e => {
     if(e.target === modal && !janela.emArraste()) fecharPremissas(true);
    });
    document.addEventListener('keydown', e => {
     if(e.key === 'Escape' && modal.classList.contains('open')) fecharPremissas(true);
    });
   }

   // Delegação global para todos os seletores de Cenário Base / Projetado e botões Premissas das demais abas
   if(!document.body.dataset.hfTabCenarioBound){
    document.body.dataset.hfTabCenarioBound = '1';
    let _rafCatTroca = 0;
    const ativarCenarioUi = cat => {
     if(cat !== 'base' && cat !== 'projetado') return;
     const ehBaseAlvo = cat === 'base';
     document.querySelectorAll('[data-hf-sidebar-cat]').forEach(b => {
      const on = b.dataset.hfSidebarCat === cat;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
     });
     document.querySelectorAll('[data-hf-cat-btn]').forEach(b => {
      const on = b.dataset.hfCatBtn === cat;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', String(on));
     });
     const sbPrem = document.getElementById('hfSidebarPremBtn');
     if(sbPrem) sbPrem.hidden = ehBaseAlvo;
     if(_rafCatTroca) cancelAnimationFrame(_rafCatTroca);
     _rafCatTroca = requestAnimationFrame(() => {
      _rafCatTroca = 0;
      if(typeof window.hfEscolherCenario === 'function'){
       window.hfEscolherCenario(cat, { scrollToReport: false });
      } else {
       window.hfProjApi?.setCategoria?.(cat);
      }
      if(cat === 'projetado') syncSlidersFromInputs();
     });
    };
    document.addEventListener('click', e => {
     const btnCat = e.target.closest('[data-hf-cat-btn]');
     if(btnCat){
      ativarCenarioUi(btnCat.dataset.hfCatBtn);
      return;
     }
     const sbCat = e.target.closest('[data-hf-sidebar-cat]');
     if(sbCat){
      ativarCenarioUi(sbCat.dataset.hfSidebarCat);
      return;
     }
     const sbMiniBtn = e.target.closest('#hfSidebarCatMini');
     if(sbMiniBtn){
      const nextCat = (window.hfProjState?.categoria === 'base') ? 'projetado' : 'base';
      ativarCenarioUi(nextCat);
      return;
     }
     const btnPremTab = e.target.closest('[data-hf-open-premissas]');
     if(btnPremTab){
      e.preventDefault();
      window.hfAbrirPremissasModal?.();
     }
    });
   }

  }

  // === CAPÍTULO 1 · AS PERSPECTIVAS DA TRANSIÇÃO (MODELO B · v44) ===
  if(!document.getElementById('hfEdCh1Card')){
   const ch1 = document.createElement('section');
   ch1.id = 'hfEdCh1Card';
   ch1.className = 'hf-ed-card';
   ch1.setAttribute('aria-labelledby', 'tituloProjecao');
   ch1.innerHTML = `
    <div class="hf-ed-ch1-top">
     <h2 id="tituloProjecao" class="hf-ed-eyebrow">Projeção</h2>
     <h3 class="hf-ed-headline" id="hfEdHeadline">Calculando projeção fiscal…</h3>
     <div class="hf-ed-prose-cols">
      <div class="hf-ed-prose-item">
       <span class="hf-ed-prose-kicker">Até 2033 · Extinção</span>
       <p class="hf-ed-prose" id="hfEdResumo1"></p>
      </div>
      <div class="hf-ed-prose-item">
       <span class="hf-ed-prose-kicker">2034–2040 · Transição</span>
       <p class="hf-ed-prose" id="hfEdResumo2"></p>
      </div>
      <div class="hf-ed-prose-item">
       <span class="hf-ed-prose-kicker">Após 2040 · Longo prazo</span>
       <p class="hf-ed-prose" id="hfEdResumo3"></p>
      </div>
     </div>
     <details class="hf-ed-analise-detalhes" id="hfEdAnaliseDetalhes">
      <summary>Ler análise completa</summary>
      <div class="hf-ed-analise-full hf-ed-prose-cols">
       <div class="hf-ed-prose-item">
        <span class="hf-ed-prose-kicker">Até 2033 · Extinção de ISS e ICMS</span>
        <p class="hf-ed-prose" id="hfEdParagrafo1"></p>
       </div>
       <div class="hf-ed-prose-item">
        <span class="hf-ed-prose-kicker">Tendência até 2040 · Transição</span>
        <p class="hf-ed-prose" id="hfEdParagrafo2"></p>
       </div>
       <div class="hf-ed-prose-item">
        <span class="hf-ed-prose-kicker">Após 2040 · Horizonte estrutural</span>
        <p class="hf-ed-prose" id="hfEdParagrafo3"></p>
       </div>
      </div>
     </details>
    </div>

    <div class="hf-ed-ch1-bottom">
     <div class="hf-ed-ch1-chart">
      <div class="hf-ed-chart-head">
       <div class="hf-ed-hor-compact" role="region" aria-label="Horizonte de visualização do gráfico">
        <div class="hf-ed-hor-compact-head">
         <label for="hfEdHorSlider">Horizonte: até <strong id="hfEdHorVal">2033</strong></label>
        </div>
        <input id="hfEdHorSlider" class="cmp-slider" type="range" min="2026" max="2100" value="2033" step="1" aria-label="Ano limite do gráfico Impostos sobre Consumo">
       </div>
       <div class="hf-ed-chart-tools">
        <div class="hf-ed-seg" role="group" aria-label="Base monetária" id="hfEdSegModoValor">
         <button type="button" class="hf-ed-seg-btn is-active" data-hf-modoval="real" aria-pressed="true">Real</button>
         <button type="button" class="hf-ed-seg-btn" data-hf-modoval="nominal" aria-pressed="false">Nominal</button>
        </div>
        <div class="hf-ed-seg" role="group" aria-label="Escala dos valores" id="hfEdSegEscala">
         <button type="button" class="hf-ed-seg-btn is-active" data-hf-escala="total" aria-pressed="true">Total</button>
         <button type="button" class="hf-ed-seg-btn" data-hf-escala="percapita" aria-pressed="false">Per Capita</button>
        </div>
       </div>
      </div>

      <div class="hf-ed-svg-slot" id="hfEdSvgSlot"></div>
      <div id="hfEdHiddenMetaSlot" hidden aria-hidden="true"></div>
     </div>

     <aside class="hf-ed-ch1-side" aria-label="Indicadores-chave da transição">
      <div class="hf-ed-kpi-stack">
       <div class="hf-ed-kpi-block" id="hfEdKpiBlock1">
        <div class="hf-ed-kpi-top">
         <span class="hf-ed-kpi-kicker" id="hfEdAnchorSaldoLbl">Impacto na extinção · 2033</span>
         <span class="hf-ed-kpi-pill" id="hfEdAnchorSaldoPill">—</span>
        </div>
        <strong class="hf-ed-kpi-big" id="hfEdAnchorSaldo">—</strong>
        <div class="hf-ed-mb-list">
         <div>
          <div class="hf-ed-mb-row"><span>Sem reforma (2033)</span><b id="hfEdSem33Val">—</b></div>
          <div class="hf-ed-mb-track"><div class="hf-ed-mb-fill" id="hfEdSem33Bar" style="width:100%;background:#94A3B8;"></div></div>
         </div>
         <div>
          <div class="hf-ed-mb-row"><span>Com reforma (2033)</span><b id="hfEdCom33Val">—</b></div>
          <div class="hf-ed-mb-track"><div class="hf-ed-mb-fill" id="hfEdCom33Bar" style="width:92%;background:#942A2A;"></div></div>
         </div>
        </div>
       </div>

       <div class="hf-ed-kpi-block is-navy" id="hfEdKpiBlock2">
        <div class="hf-ed-kpi-top">
         <span class="hf-ed-kpi-kicker">Peso na receita nacional</span>
         <span class="hf-ed-kpi-pill is-neutral" id="hfEdPartNacBadge">vs. 2028</span>
        </div>
        <strong class="hf-ed-kpi-big" id="hfEdAnchorPartNac">—</strong>
        <div class="hf-ed-mb-list">
         <div>
          <div class="hf-ed-mb-row"><span>Base pré-transição (2028)</span><b id="hfEdPart28Val">—</b></div>
          <div class="hf-ed-mb-track"><div class="hf-ed-mb-fill" id="hfEdPart28Bar" style="width:100%;background:#94A3B8;"></div></div>
         </div>
         <div>
          <div class="hf-ed-mb-row"><span id="hfEdPartFimRowLbl">Horizonte exibido (2033)</span><b id="hfEdPartFimVal">—</b></div>
          <div class="hf-ed-mb-track"><div class="hf-ed-mb-fill" id="hfEdPartFimBar" style="width:88%;background:#942A2A;"></div></div>
         </div>
        </div>
       </div>
      </div>
     </aside>
    </div>

    <div class="hf-ed-ch1-table-wrap" aria-label="Valores anuais de 2026 a 2033">
     <table class="hf-ed-ch1-mini-tbl" id="hfEdMiniTbl2633">
      <thead>
       <tr>
        <th>Ano</th>
        <th>ISS</th>
        <th>ICMS</th>
        <th>Transição</th>
        <th>IBS Mun.</th>
        <th>IBS Est.</th>
        <th>Seguro</th>
        <th>Total com reforma</th>
        <th>Sem reforma</th>
       </tr>
      </thead>
      <tbody id="hfEdMiniTbl2633Body"></tbody>
     </table>
    </div>

    <div class="hf-ed-ch1-foot">
     <a href="#valores-anuais" class="hf-ed-valores-link" id="hfEdValoresAnuaisBtn">Consultar valores anuais</a>
    </div>`;

   const anchorAfterGate = document.getElementById('hfScenarioDivider') || document.getElementById('hfScenarioGate');
   if(anchorAfterGate && anchorAfterGate.parentElement === projecao){
    anchorAfterGate.insertAdjacentElement('afterend', ch1);
   } else {
    projecao.insertBefore(ch1, projecao.firstChild);
   }

   // Move o SVG real e mantém controles legados ocultos (todas as receitas sempre ativas e empilhadas)
   const svgSlot = document.getElementById('hfEdSvgSlot');
   if(svgGraf && svgSlot) svgSlot.appendChild(svgGraf);

   const slotHidden = document.getElementById('hfEdHiddenMetaSlot');
   if(slotHidden){
    ['seriesGrafico','seriesComparacao','resumoAnoGrafico','valoresGrafico','projLegenda'].forEach(id => {
     const node = document.getElementById(id);
     if(node) slotHidden.appendChild(node);
    });
   }

   if(projFig) projFig.classList.add('hf-legacy-hidden');

   const horSlider = document.getElementById('hfEdHorSlider');
   if(horSlider){
    horSlider.addEventListener('input', () => {
     const v = Number(horSlider.value) || 2033;
     const prog = ((v - 2026) / (2100 - 2026)) * 100;
     horSlider.style.setProperty('--cmp-prog', prog.toFixed(2) + '%');
     const valEl = document.getElementById('hfEdHorVal');
     if(valEl) valEl.textContent = String(v);
     window.hfProjApi?.setHorizonte?.(v);
    });
   }
   document.getElementById('hfEdSegModoValor').addEventListener('click', e => {
    const btn = e.target.closest('[data-hf-modoval]');
    if(btn) window.hfProjApi?.setModoValor?.(btn.dataset.hfModoval);
   });
   document.getElementById('hfEdSegEscala').addEventListener('click', e => {
    const btn = e.target.closest('[data-hf-escala]');
    if(btn) window.hfProjApi?.setEscala?.(btn.dataset.hfEscala);
   });
   document.getElementById('hfEdValoresAnuaisBtn').addEventListener('click', e => {
    e.preventDefault();
    window.hfGarantirTabelaAnual?.();
    const tit = document.getElementById('tituloModalSerieAnual');
    if(tit && typeof municipio !== 'undefined'){
     const uf = typeof ufAtiva === 'function' ? ufAtiva() : (municipio.uf || '');
     const catTxt = window.hfProjState?.categoria === 'base' ? 'Cenário Base (2026)' : 'Cenário Projetado';
     tit.textContent = 'Valores Anuais · ' + municipio.nome + (uf ? ' - ' + uf : '') + ' · ' + catTxt;
    }
    window.abrirModal?.('modalSerieAnual');
   });
  }

  // === CAPÍTULO 2 · O FUNCIONAMENTO DO MOTOR TRIBUTÁRIO NA ARRECADAÇÃO (Diagrama de Sankey + Controle Lateral 2019–2100) ===
  let anoCompSelecionado = 2033;
  let modoSankey = 'municipio'; // 'legal' | 'municipio'
  let sankeyAnimTimer = 0;

  if(!document.getElementById('hfEdCh2Card')){
   const ch2 = document.createElement('section');
   ch2.id = 'hfEdCh2Card';
   ch2.className = 'hf-ed-card';
   ch2.setAttribute('aria-label', 'O motor tributário na arrecadação');
   ch2.innerHTML = `
    <div class="hf-ed-ch2-head">
     <p class="hf-ed-eyebrow">O motor tributário na arrecadação</p>
     <span class="hf-ed-ch2-sub" id="hfEdSankeySub">R$ milhões corrigidos até dez/2026</span>
    </div>
    <div class="hf-ed-sankey-layout">
     <div class="hf-ed-sankey-main">
      <div class="hf-ed-sankey-modebar">
       <div class="hf-ed-seg" id="hfEdSankeyModeSeg" role="group" aria-label="Modo de visualização do Diagrama de Sankey">
        <button type="button" class="hf-ed-seg-btn" data-sk-mode="legal" aria-pressed="false">Repartição segundo a legislação</button>
        <button type="button" class="hf-ed-seg-btn is-active" data-sk-mode="municipio" id="hfEdSkModeMunBtn" aria-pressed="true">Resultado arrecadado em Itajaí-SC</button>
       </div>
      </div>
      <div class="hf-ed-sankey-svg-wrap">
       <svg id="hfEdSankeySvg" viewBox="0 0 820 565" role="img" aria-label="Diagrama de Sankey do motor tributário municipal"></svg>
      </div>
      <p class="hf-ed-sankey-note" id="hfEdSankeyNote">Passe o cursor sobre qualquer pilar, tributo ou fluxo para destacar seu caminho completo.</p>
     </div>

     <aside class="hf-ed-sankey-side" aria-label="Seleção de período do motor tributário">
      <div class="hf-ed-sk-stepper">
       <button type="button" class="hf-ed-sk-step-btn" id="hfEdCompPrevBtn" aria-label="Ano anterior" title="Ano anterior">‹</button>
       <div class="hf-ed-sk-yr-center">
        <strong id="hfEdCompAnoVal" aria-live="polite">2033</strong>
        <span class="hf-ed-sk-phase-sub" id="hfEdCompPhaseSub">Extinção ISS/ICMS · Ano 5 de 50</span>
       </div>
       <button type="button" class="hf-ed-sk-step-btn" id="hfEdCompNextBtn" aria-label="Próximo ano" title="Próximo ano">›</button>
      </div>

      <div class="hf-ed-sk-slider-row">
       <span>2019</span>
       <input id="hfEdCompSlider" type="range" min="2019" max="2100" step="1" value="2033" aria-label="Selecionar ano entre 2019 e 2100 para o diagrama de fluxo">
       <span>2100</span>
      </div>

      <button type="button" class="hf-ed-sk-play-btn" id="hfEdCompPlayBtn" aria-pressed="false">▶ Animar transição (2019–2100)</button>

      <p class="hf-ed-sk-side-eyebrow">Marcos da transição</p>
      <div class="hf-ed-sk-milestones" id="hfEdCompTicks" role="group" aria-label="Atalhos de anos-marco">
       <button type="button" class="hf-ed-sk-ms-btn" data-comp-ano="2026"><span class="hf-ed-sk-ms-yr">2026</span><span class="hf-ed-sk-ms-lbl">Base pré-reforma</span><i class="hf-ed-sk-ms-dot"></i></button>
       <button type="button" class="hf-ed-sk-ms-btn" data-comp-ano="2029"><span class="hf-ed-sk-ms-yr">2029</span><span class="hf-ed-sk-ms-lbl">Início do IBS (10%)</span><i class="hf-ed-sk-ms-dot"></i></button>
       <button type="button" class="hf-ed-sk-ms-btn" data-comp-ano="2031"><span class="hf-ed-sk-ms-yr">2031</span><span class="hf-ed-sk-ms-lbl">Transição híbrida</span><i class="hf-ed-sk-ms-dot"></i></button>
       <button type="button" class="hf-ed-sk-ms-btn is-active" data-comp-ano="2033"><span class="hf-ed-sk-ms-yr">2033</span><span class="hf-ed-sk-ms-lbl">Fim de ISS e ICMS</span><i class="hf-ed-sk-ms-dot"></i></button>
       <button type="button" class="hf-ed-sk-ms-btn" data-comp-ano="2050"><span class="hf-ed-sk-ms-yr">2050</span><span class="hf-ed-sk-ms-lbl">Meio da transição</span><i class="hf-ed-sk-ms-dot"></i></button>
       <button type="button" class="hf-ed-sk-ms-btn" data-comp-ano="2078"><span class="hf-ed-sk-ms-yr">2078</span><span class="hf-ed-sk-ms-lbl">IBS 100% no destino</span><i class="hf-ed-sk-ms-dot"></i></button>
       <button type="button" class="hf-ed-sk-ms-btn" data-comp-ano="2100"><span class="hf-ed-sk-ms-yr">2100</span><span class="hf-ed-sk-ms-lbl">Horizonte final</span><i class="hf-ed-sk-ms-dot"></i></button>
      </div>

      <div class="hf-ed-sk-summary" aria-label="Resumo percentual do motor no ano selecionado">
       <div class="hf-ed-sk-sum-head">
        <strong id="hfEdSkTotalVal">—</strong>
        <span id="hfEdSkResTitle">Receita bruta (2033)</span>
       </div>
       <div class="hf-ed-sk-sum-rows">
        <div class="hf-ed-sk-sum-row"><span class="hf-ed-sk-sum-lbl"><i style="background:#8C5029"></i>Origem (ISS/ICMS)</span><span class="hf-ed-sk-sum-pct" id="hfEdSkPctOrigem">0,0%</span></div>
        <div class="hf-ed-sk-sum-row"><span class="hf-ed-sk-sum-lbl"><i style="background:#465E7A"></i>Transição (Fundo/Seg.)</span><span class="hf-ed-sk-sum-pct" id="hfEdSkPctTrans">0,0%</span></div>
        <div class="hf-ed-sk-sum-row"><span class="hf-ed-sk-sum-lbl"><i style="background:#116358"></i>Destino (IBS Mun./Est.)</span><span class="hf-ed-sk-sum-pct" id="hfEdSkPctDest">0,0%</span></div>
       </div>
      </div>
     </aside>
    </div>`;

   document.getElementById('hfEdCh1Card').insertAdjacentElement('afterend', ch2);

   const pararAnimacaoSankey = () => {
    if(sankeyAnimTimer){
     clearInterval(sankeyAnimTimer);
     sankeyAnimTimer = 0;
    }
    const pBtn = document.getElementById('hfEdCompPlayBtn');
    if(pBtn){
     pBtn.classList.remove('is-playing');
     pBtn.setAttribute('aria-pressed', 'false');
     pBtn.textContent = '▶ Animar transição (2019–2100)';
    }
   };

   const iniciarAnimacaoSankey = () => {
    if(sankeyAnimTimer){
     pararAnimacaoSankey();
     return;
    }
    if(anoCompSelecionado >= 2100) anoCompSelecionado = 2019;
    const pBtn = document.getElementById('hfEdCompPlayBtn');
    if(pBtn){
     pBtn.classList.add('is-playing');
     pBtn.setAttribute('aria-pressed', 'true');
     pBtn.textContent = '⏸ Pausar animação';
    }
    renderizarCapitulo2();
    sankeyAnimTimer = setInterval(() => {
     if(anoCompSelecionado >= 2100){
      pararAnimacaoSankey();
      return;
     }
     anoCompSelecionado += 1;
     renderizarCapitulo2();
    }, 380);
   };

   document.getElementById('hfEdSankeyModeSeg').addEventListener('click', e => {
    const btn = e.target.closest('[data-sk-mode]');
    if(!btn) return;
    const novo = btn.dataset.skMode;
    if(novo !== 'legal' && novo !== 'municipio') return;
    modoSankey = novo;
    renderizarCapitulo2();
   });

   const compSlider = document.getElementById('hfEdCompSlider');
   compSlider.addEventListener('input', () => {
    pararAnimacaoSankey();
    anoCompSelecionado = Number(compSlider.value);
    renderizarCapitulo2();
   });
   document.getElementById('hfEdCompPrevBtn').addEventListener('click', () => {
    pararAnimacaoSankey();
    if(anoCompSelecionado > 2019){
     anoCompSelecionado -= 1;
     renderizarCapitulo2();
    }
   });
   document.getElementById('hfEdCompNextBtn').addEventListener('click', () => {
    pararAnimacaoSankey();
    if(anoCompSelecionado < 2100){
     anoCompSelecionado += 1;
     renderizarCapitulo2();
    }
   });
   document.getElementById('hfEdCompPlayBtn').addEventListener('click', iniciarAnimacaoSankey);
   document.getElementById('hfEdCompTicks').addEventListener('click', e => {
    const btn = e.target.closest('[data-comp-ano]');
    if(!btn) return;
    pararAnimacaoSankey();
    anoCompSelecionado = Number(btn.dataset.compAno);
    renderizarCapitulo2();
   });

   // Tooltip e destaque interativo no Diagrama de Sankey
   const skSvg = document.getElementById('hfEdSankeySvg');
   let skTip = document.getElementById('hfSankeyTip');
   if(!skTip){
    skTip = document.createElement('div');
    skTip.id = 'hfSankeyTip';
    skTip.className = 'hf-tooltip';
    skTip.setAttribute('aria-hidden', 'true');
    document.body.appendChild(skTip);
   }

   const limparDestaqueSankey = () => {
    skSvg.classList.remove('has-hover');
    skSvg.querySelectorAll('.is-hl').forEach(el => el.classList.remove('is-hl'));
    skTip.classList.remove('is-visible');
   };

   skSvg.addEventListener('pointermove', e => {
    const target = e.target.closest('[data-sk-node], [data-sk-ribbon]');
    if(!target){
     limparDestaqueSankey();
     return;
    }
    skSvg.classList.add('has-hover');
    skSvg.querySelectorAll('.is-hl').forEach(el => el.classList.remove('is-hl'));

    if(target.hasAttribute('data-sk-ribbon')){
     const pId = target.dataset.pilar;
     const cId = target.dataset.comp;
     const dId = target.dataset.dest;
     target.classList.add('is-hl');
     skSvg.querySelectorAll(`[data-sk-node="pilar:${pId}"], [data-sk-node="comp:${cId}"], [data-sk-node="dest:${dId}"]`).forEach(n => n.classList.add('is-hl'));
     skSvg.querySelectorAll(`[data-sk-ribbon][data-comp="${cId}"]`).forEach(r => {
      if(!r.dataset.dest || r.dataset.dest === dId) r.classList.add('is-hl');
     });
    } else {
     const nodeKey = target.dataset.skNode || '';
     const [kind, id] = nodeKey.split(':');
     target.classList.add('is-hl');
     if(kind === 'pilar'){
      skSvg.querySelectorAll(`[data-sk-ribbon][data-pilar="${id}"]`).forEach(r => {
       r.classList.add('is-hl');
       if(r.dataset.comp) skSvg.querySelectorAll(`[data-sk-node="comp:${r.dataset.comp}"]`).forEach(n => n.classList.add('is-hl'));
       if(r.dataset.dest) skSvg.querySelectorAll(`[data-sk-node="dest:${r.dataset.dest}"]`).forEach(n => n.classList.add('is-hl'));
      });
     } else if(kind === 'comp'){
      skSvg.querySelectorAll(`[data-sk-ribbon][data-comp="${id}"]`).forEach(r => {
       r.classList.add('is-hl');
       if(r.dataset.pilar) skSvg.querySelectorAll(`[data-sk-node="pilar:${r.dataset.pilar}"]`).forEach(n => n.classList.add('is-hl'));
       if(r.dataset.dest) skSvg.querySelectorAll(`[data-sk-node="dest:${r.dataset.dest}"]`).forEach(n => n.classList.add('is-hl'));
      });
     } else if(kind === 'dest'){
      skSvg.querySelectorAll(`[data-sk-ribbon][data-dest="${id}"]`).forEach(r => {
       r.classList.add('is-hl');
       if(r.dataset.comp){
        skSvg.querySelectorAll(`[data-sk-node="comp:${r.dataset.comp}"]`).forEach(n => n.classList.add('is-hl'));
        skSvg.querySelectorAll(`[data-sk-ribbon][data-comp="${r.dataset.comp}"]:not([data-dest])`).forEach(r1 => {
         r1.classList.add('is-hl');
         if(r1.dataset.pilar) skSvg.querySelectorAll(`[data-sk-node="pilar:${r1.dataset.pilar}"]`).forEach(n => n.classList.add('is-hl'));
        });
       }
      });
     }
    }

    const titulo = target.dataset.skTitle || '';
    const valStr = target.dataset.skVal || '';
    const pctStr = target.dataset.skPct || '';
    const subStr = target.dataset.skSub || '';
    const ehModoLegal = modoSankey === 'legal';
    skTip.innerHTML = ehModoLegal
     ? `<div class="hf-tooltip-ano">${titulo}</div>
        <div class="hf-tooltip-row"><span>Parcela legal (${anoCompSelecionado})</span><b>${pctStr}</b></div>
        ${subStr ? `<div class="hf-tooltip-diff">${subStr}</div>` : ''}`
     : `<div class="hf-tooltip-ano">${titulo}</div>
        <div class="hf-tooltip-row"><span>Montante (${anoCompSelecionado})</span><b>${valStr}</b></div>
        <div class="hf-tooltip-row"><span>Participação no total</span><b>${pctStr}</b></div>
        ${subStr ? `<div class="hf-tooltip-diff">${subStr}</div>` : ''}`;
    skTip.classList.add('is-visible');

    const pad = 16, rect = skTip.getBoundingClientRect();
    let left = e.clientX + pad, top = e.clientY - rect.height - 12;
    if(left + rect.width > window.innerWidth - 10) left = e.clientX - rect.width - pad;
    if(top < 10) top = e.clientY + pad;
    skTip.style.left = left + 'px';
    skTip.style.top = top + 'px';
   });
   skSvg.addEventListener('pointerleave', limparDestaqueSankey);
  }

  // === SEÇÃO EDITORIAL · POR QUE O RESULTADO NO MUNICÍPIO DIFERE DA REGRA LEGAL ===
  if(!document.getElementById('hfEdCh3Explicacao')){
   const ch3 = document.createElement('section');
   ch3.id = 'hfEdCh3Explicacao';
   ch3.className = 'hf-ed-card hf-ed-diff-section';
   ch3.setAttribute('aria-label', 'Por que o percentual arrecadado difere da regra legal de repartição');
   ch3.innerHTML = `
    <p class="hf-ed-eyebrow">Por que o resultado no município difere da regra de repartição?</p>
    <p class="hf-ed-diff-lead">
     Os percentuais fixados na Lei Complementar nº 227/2026 — como a retenção de <strong>90%</strong> para o Fundo de Transição em 2033, que recua 2 pontos percentuais ao ano até 2077 — aplicam-se à <strong>arrecadação nacional total do IBS</strong>, e não à receita isolada de cada município. Ao alternar o diagrama acima entre a regra legal e o resultado arrecadado no município, essa diferença aparece de forma direta por três efeitos combinados.
    </p>
    <p class="hf-ed-diff-live" id="hfEdDiffLive"></p>
    <div class="hf-ed-diff-cols">
     <article class="hf-ed-diff-item">
      <span class="hf-ed-diff-kicker">1 · Efeito principal</span>
      <h4>Peso da origem versus peso no destino</h4>
      <p>Em 2033, com a extinção de ISS e ICMS, o bolo nacional do IBS é repartido em <strong>90,0%</strong> para o Fundo de Transição (média histórica de 2019–2026), <strong>0,5%</strong> para a reserva do Seguro-Receita e <strong>9,5%</strong> para o consumo no destino.</p>
      <p>Em polos industriais, portuários ou exportadores de serviços — cujo peso histórico supera o peso no destino —, a fatia do destino encolhe frente à média nacional. Como o total municipal recua, o peso relativo do Fundo sobe acima de 90%.</p>
      <div class="hf-ed-diff-example"><strong>Exemplo prático:</strong> se o peso no destino equivale a 60% do histórico (sem seguro), o Fundo responde por <strong>94,0%</strong> do caixa municipal — resultado de 90 ÷ (90 + 9,5 × 0,60).</div>
     </article>

     <article class="hf-ed-diff-item">
      <span class="hf-ed-diff-kicker">2 · Efeito da reserva nacional</span>
      <h4>A retenção de 0,5% do Seguro-Receita</h4>
      <p>Mesmo em um município perfeitamente neutro — onde o peso no consumo no destino é igual ao peso histórico —, a regra da LC 227/2026 separa 5% do saldo restante (0,5% do total nacional em 2033) para financiar a fila do Seguro-Receita.</p>
      <p>Caso o ente não receba compensação dessa fila no exercício, sua arrecadação combina os 90,0% do Fundo com apenas 9,5% do destino, deslocando a composição efetiva no caixa municipal em relação à alíquota nominal prevista na lei.</p>
      <div class="hf-ed-diff-example"><strong>Efeito em ente neutro:</strong> apenas pela dedução da reserva nacional do seguro, o Fundo de Transição já alcança <strong>90,5%</strong> da receita municipal em 2033 — resultado de 90 ÷ (90 + 9,5).</div>
     </article>

     <article class="hf-ed-diff-item">
      <span class="hf-ed-diff-kicker">3 · Movimento inverso</span>
      <h4>O que ocorre nos municípios ganhadores</h4>
      <p>Quando o município amplia sua participação na passagem da origem para o destino — perfil típico de cidades consumidoras, dormitórios metropolitanos ou localidades em expansão demográfica —, ocorre exatamente o movimento oposto.</p>
      <p>Nesse cenário, a parcela recebida pelo IBS no destino cresce acima da média nacional e amplia o total arrecadado pelo município, reduzindo a dependência relativa do Fundo de Transição para abaixo dos 90% definidos para o país.</p>
      <div class="hf-ed-diff-example"><strong>Exemplo prático:</strong> se o peso no destino é 50% superior ao histórico, o Fundo cai para cerca de <strong>86,3%</strong> da arrecadação municipal em 2033 — resultado de 90 ÷ (90 + 9,5 × 1,50).</div>
     </article>
    </div>
    <p class="hf-ed-diff-closing">
     Em síntese, o motor tributário aplica integralmente a escada constitucional sobre o bolo nacional. A distância entre o percentual legal e o percentual observado no caixa da prefeitura funciona como um termômetro direto do grau de exposição — ou de ganho estrutural — de cada município diante da migração para o destino.
    </p>`;
   document.getElementById('hfEdCh2Card').insertAdjacentElement('afterend', ch3);
  }

  function atualizarTextoDiferencaLegal(){
   const liveEl = document.getElementById('hfEdDiffLive');
   if(!liveEl) return;
   const comp33 = window.hfProjApi?.getComposicaoAno?.(2033);
   const sk33 = comp33?.sankey;
   if(!sk33){
    liveEl.hidden = true;
    return;
   }
   const hist33 = sk33.componentes.find(c => c.id === 'hist');
   const pay33 = sk33.componentes.find(c => c.id === 'pay');
   const dest33 = sk33.pilares.find(p => p.id === 'destino');
   const pctHist = (hist33?.share || 0) * 100;
   const pctDest = (dest33?.share || 0) * 100;
   const pctPay = (pay33?.share || 0) * 100;
   const fmt1 = v => v.toFixed(1).replace('.', ',') + '%';
   const nomeMun = sk33.cidadeCurta || sk33.cidade;

   let leitura = '';
   if(pctHist > 90.6){
    leitura = 'Isso indica que o peso histórico na origem supera o peso estimado no destino, elevando a importância do amortecedor de transição no caixa municipal.';
   } else if(pctHist < 89.4){
    leitura = 'Isso indica ganho relativo na migração para o consumo no destino, o que amplia a parcela do novo imposto e reduz a dependência em relação ao Fundo de Transição.';
   } else {
    leitura = 'O resultado fica próximo da referência nacional, refletindo equilíbrio entre a base histórica na origem e o peso estimado no consumo no destino.';
   }
   const segTxt = pctPay >= 0.05 ? `, além de ${fmt1(pctPay)} provenientes do Seguro-Receita` : '';
   liveEl.hidden = false;
   liveEl.innerHTML = `<strong>Leitura em ${nomeMun} (2033):</strong> enquanto a legislação destina <strong>90,0%</strong> do IBS nacional ao Fundo de Transição e <strong>9,5%</strong> ao destino, no caixa local o Fundo representa <strong>${fmt1(pctHist)}</strong> e o IBS no destino soma <strong>${fmt1(pctDest)}</strong>${segTxt}. ${leitura}`;
  }

  function descreverFaseMotor(y, ehLegal = false){
   if(ehLegal){
    if(y <= 2026) return { badge: 'Regime Atual (Pré-Reforma)', note: `Regra vigente em ${y}: 100% da arrecadação sobre consumo permanecem nos tributos atuais (ISS e cota-parte do ICMS), com retenção constitucional de 20% sobre o ICMS para o FUNDEB.` };
    if(y <= 2028) return { badge: `Calibração Legal · Teste IBS (${y - 2026}/2)`, note: `Regra da LC 214/2025 em ${y}: ISS e ICMS continuam integrais enquanto entra a alíquota-teste de 0,1% do IBS (0,05% municipal + 0,05% estadual) 100% no destino, com 50% destinados ao custeio do CGIBS.` };
    if(y <= 2032) return { badge: `Transição Híbrida · Ano ${y - 2028} de 50`, note: `Regra do ADCT art. 128 e LC 227/2026 em ${y}: ISS e ICMS respondem por ${100 - (y - 2028) * 10}% e o IBS por ${(y - 2028) * 10}% do sistema; dentro do IBS, 80% vão para o Fundo de Transição, 1% para a reserva do Seguro-Receita e 19% para o destino.` };
    if(y === 2033) return { badge: 'Extinção ISS/ICMS · Ano 5 de 50', note: `Regra legal em 2033 (LC 227/2026, arts. 109–111): com a extinção de ISS e ICMS, o bolo nacional do IBS é dividido em 90,0% para o Fundo de Transição, 0,5% para a reserva do Seguro-Receita e 9,5% para o consumo no destino.` };
    if(y <= 2077){
     const hPct = 90 - (y - 2033) * 2;
     const fPct = ((100 - hPct) * 0.05).toFixed(1).replace('.', ',');
     const dPct = ((100 - hPct) * 0.95).toFixed(1).replace('.', ',');
     return { badge: `Transição Plena · Ano ${y - 2028} de 50`, note: `Regra legal em ${y}: o Fundo de Transição recua 2 p.p./ano e retém ${hPct},0% do IBS nacional; sobre o saldo restante, ${fPct}% compõem a reserva do Seguro-Receita e ${dPct}% vão ao destino.` };
    }
    if(y <= 2096){
     const fPct = (4.75 - 0.25 * (y - 2078)).toFixed(2).replace('.', ',');
     const dPct = (95.25 + 0.25 * (y - 2078)).toFixed(2).replace('.', ',');
     return { badge: 'Pós-Fundo · Seguro Decrescente', note: `Regra legal em ${y}: encerrado o Fundo de Transição, ${fPct}% do IBS nacional permanecem na reserva do Seguro-Receita (queda de 0,25 p.p./ano até 2096) e ${dPct}% seguem ao destino.` };
    }
    return { badge: 'IBS 100% no Destino', note: `Regra legal a partir de 2097: 100% da arrecadação do IBS seguem diretamente para o princípio do destino (IBS Municipal e Cota-Parte do IBS Estadual), descontado apenas o custeio de 0,2% do CGIBS e o FUNDEB.` };
   }
   if(y <= 2025) return { badge: 'Série Histórica Realizada', note: `Em ${y}, a arrecadação municipal é composta integralmente pelos tributos vigentes (ISS próprio e cota-parte do ICMS), com retenção de 20% sobre o ICMS para o FUNDEB.` };
   if(y === 2026) return { badge: 'Base Pré-Reforma (2026)', note: `Em 2026, encerra-se a janela de apuração da Receita Média de Referência (2019–2026). ISS e cota-parte do ICMS ainda respondem por 100% da receita municipal.` };
   if(y <= 2028) return { badge: `Calibração · Teste IBS (${y - 2026}/2)`, note: `Em ${y}, entra a alíquota-teste de 0,1% do IBS (0,05% municipal + 0,05% estadual) 100% no destino, enquanto ISS e ICMS permanecem com alíquotas integrais.` };
   if(y <= 2032) return { badge: `Transição Híbrida · Ano ${y - 2028} de 50`, note: `Em ${y}, ISS e ICMS já foram reduzidos em ${(y - 2028) * 10}% e convivem com o Fundo de Transição (80% do IBS nacional), o Seguro-Receita e as primeiras parcelas do IBS no destino.` };
   if(y === 2033) return { badge: 'Extinção ISS/ICMS · Ano 5 de 50', note: `Em 2033, ISS e ICMS são extintos e o motor migra 100% para o IBS: o Fundo de Transição retém 90% do bolo nacional para amortecer a passagem para o destino.` };
   if(y <= 2077) return { badge: `Transição Plena · Ano ${y - 2028} de 50`, note: `Em ${y}, o Fundo de Transição recua 2 p.p. ao ano (estando em ${90 - (y - 2033) * 2}% do IBS nacional), transferindo gradualmente o peso para o consumo no destino.` };
   if(y <= 2096) return { badge: 'Pós-Fundo · Seguro Residual', note: `A partir de 2078, o Fundo de Transição está encerrado. O motor opera no destino com complementação decrescente do Seguro-Receita até 2096.` };
   return { badge: 'IBS 100% no Destino', note: `Em ${y}, o motor tributário opera em regime definitivo: 100% da receita provêm do IBS Municipal e da Cota-Parte do IBS Estadual no destino.` };
  }

  function renderizarCapitulo2(compForcada){
   const comp = compForcada || window.hfProjApi?.getComposicaoAno?.(anoCompSelecionado);
   if(!comp) return;
   anoCompSelecionado = comp.ano;

   const ehLegal = modoSankey === 'legal';
   const sk = (ehLegal && comp.sankeyLegal) ? comp.sankeyLegal : comp.sankey;
   if(!sk) return;

   const slider = document.getElementById('hfEdCompSlider');
   const anoValEl = document.getElementById('hfEdCompAnoVal');
   const phaseSubEl = document.getElementById('hfEdCompPhaseSub');
   const prevBtn = document.getElementById('hfEdCompPrevBtn');
   const nextBtn = document.getElementById('hfEdCompNextBtn');
   const ratio = Math.max(0, Math.min(1, (anoCompSelecionado - 2019) / (2100 - 2019)));

   if(slider){
    slider.value = String(anoCompSelecionado);
    slider.style.setProperty('--comp-prog', (ratio * 100).toFixed(2) + '%');
   }
   if(anoValEl) anoValEl.textContent = String(anoCompSelecionado);
   if(prevBtn) prevBtn.disabled = anoCompSelecionado <= 2019;
   if(nextBtn) nextBtn.disabled = anoCompSelecionado >= 2100;

   // Atualiza botões de alternância do Sankey e rótulo dinâmico da cidade
   const btnMun = document.getElementById('hfEdSkModeMunBtn');
   if(btnMun && comp.sankey?.cidadeCurta){
    btnMun.textContent = 'Resultado arrecadado em ' + comp.sankey.cidadeCurta;
   }
   document.querySelectorAll('#hfEdSankeyModeSeg [data-sk-mode]').forEach(b => {
    const on = b.dataset.skMode === modoSankey;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-pressed', String(on));
   });

   const fase = descreverFaseMotor(anoCompSelecionado, ehLegal);
   if(phaseSubEl) phaseSubEl.textContent = fase.badge;

   document.querySelectorAll('#hfEdCompTicks [data-comp-ano]').forEach(b => {
    b.classList.toggle('is-active', Number(b.dataset.compAno) === anoCompSelecionado);
   });

   const fmtPctBR = v => (v * 100).toFixed(1).replace('.', ',') + '%';
   const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

   // Rótulo acima do quadro seletor de anos
   const subEl = document.getElementById('hfEdSankeySub');
   if(subEl){
    subEl.textContent = ehLegal
     ? 'Base legal 100% · EC 132/2023 e LC 227/2026'
     : (sk.unidadeCurta || 'R$ milhões corrigidos até dez/2026');
   }

   const noteEl = document.getElementById('hfEdSankeyNote');
   if(noteEl) noteEl.textContent = fase.note;

   // Atualiza card de resumo lateral
   const totEl = document.getElementById('hfEdSkTotalVal');
   const resTitEl = document.getElementById('hfEdSkResTitle');
   if(totEl) totEl.textContent = sk.totalFmt;
   if(resTitEl) resTitEl.textContent = ehLegal ? `Repartição legal (${comp.ano})` : `Receita bruta (${comp.ano})`;

   const pMap = new Map(sk.pilares.map(p => [p.id, p]));
   if(document.getElementById('hfEdSkPctOrigem')) document.getElementById('hfEdSkPctOrigem').textContent = fmtPctBR(pMap.get('origem')?.share || 0);
   if(document.getElementById('hfEdSkPctTrans')) document.getElementById('hfEdSkPctTrans').textContent = fmtPctBR(pMap.get('transicao')?.share || 0);
   if(document.getElementById('hfEdSkPctDest')) document.getElementById('hfEdSkPctDest').textContent = fmtPctBR(pMap.get('destino')?.share || 0);

   // Desenha o Diagrama de Sankey SVG
   const svg = document.getElementById('hfEdSankeySvg');
   if(!svg) return;

   const pilaresAtivos = sk.pilares.filter(p => p.val > 1e-6);
   const compsAtivos = sk.componentes.filter(c => c.val > 1e-6);
   const destsAtivos = sk.destinos.filter(d => d.val > 1e-6);
   const total = sk.total;

   if(!(total > 0) || !pilaresAtivos.length || !compsAtivos.length || !destsAtivos.length){
    svg.innerHTML = `<text x="410" y="225" text-anchor="middle" fill="#5E6E82" font-size="14">Composição indisponível para o ano ${comp.ano}.</text>`;
    return;
   }

   const W = 820, H = 565;
   const flowTop = 42, flowBot = 544;
   const flowH = flowBot - flowTop;
   const col1X = 12, col2X = 396, col3X = 788, barW = 20;

   const layoutCol = (items, gap, minH) => {
    const n = items.length;
    const totalGap = gap * Math.max(0, n - 1);
    const avail = Math.max(40, flowH - totalGap);
    const rawH = items.map(it => Math.max(minH, avail * (it.val / total)));
    const sumRaw = rawH.reduce((s, h) => s + h, 0);
    const scale = sumRaw > 0 ? avail / sumRaw : 1;
    let curY = flowTop;
    const map = new Map();
    items.forEach((it, idx) => {
     const h = rawH[idx] * scale;
     const yTop = curY;
     const yBot = curY + h;
     map.set(it.id, { ...it, yTop, yBot, h });
     curY = yBot + gap;
    });
    return map;
   };

   const c1Map = layoutCol(pilaresAtivos, 22, 16);
   const c2Map = layoutCol(compsAtivos, 12, 10);
   const c3Map = layoutCol(destsAtivos, 20, 12);

   // Posicionamento anticolisão de rótulos verticais
   const ajustarYLabels = (nodes, minDist) => {
    const ys = nodes.map(n => (n.yTop + n.yBot) / 2);
    for(let i = 1; i < ys.length; i++){
     if(ys[i] - ys[i - 1] < minDist) ys[i] = ys[i - 1] + minDist;
    }
    const maxY = flowBot - 8;
    if(ys.length && ys[ys.length - 1] > maxY){
     ys[ys.length - 1] = maxY;
     for(let i = ys.length - 2; i >= 0; i--){
      if(ys[i + 1] - ys[i] < minDist) ys[i] = ys[i + 1] - minDist;
     }
    }
    return ys;
   };

   const c1List = Array.from(c1Map.values());
   const c2List = Array.from(c2Map.values());
   const c3List = Array.from(c3Map.values());
   const yLbl1 = ajustarYLabels(c1List, 44);
   const yLbl2 = ajustarYLabels(c2List, 24);
   const yLbl3 = ajustarYLabels(c3List, 34);

   const ribbonPath = (x0, y0t, y0b, x1, y1t, y1b) => {
    const dx = (x1 - x0) * 0.48;
    return `M ${x0.toFixed(1)} ${y0t.toFixed(1)} ` +
           `C ${(x0 + dx).toFixed(1)} ${y0t.toFixed(1)}, ${(x1 - dx).toFixed(1)} ${y1t.toFixed(1)}, ${x1.toFixed(1)} ${y1t.toFixed(1)} ` +
           `L ${x1.toFixed(1)} ${y1b.toFixed(1)} ` +
           `C ${(x1 - dx).toFixed(1)} ${y1b.toFixed(1)}, ${(x0 + dx).toFixed(1)} ${y0b.toFixed(1)}, ${x0.toFixed(1)} ${y0b.toFixed(1)} Z`;
   };

   const partes = [];
   partes.push(
    `<text x="${col1X}" y="20" font-size="10.5" font-weight="750" letter-spacing="0.04em" fill="#5E6E82">1. PILAR DO SISTEMA</text>`,
    `<text x="${col2X + barW / 2}" y="20" text-anchor="middle" font-size="10.5" font-weight="750" letter-spacing="0.04em" fill="#5E6E82">2. TRIBUTOS E REPASSES</text>`,
    `<text x="${col3X + barW}" y="20" text-anchor="end" font-size="10.5" font-weight="750" letter-spacing="0.04em" fill="#5E6E82">3. DESTINO NO ORÇAMENTO</text>`
   );

   // Faixas Bézier: Coluna 1 -> Coluna 2
   const c1Cursors = new Map(c1List.map(n => [n.id, n.yTop]));
   for(const compNode of c2List){
    const pNode = c1Map.get(compNode.pilar);
    if(!pNode) continue;
    const segH = pNode.h * (compNode.val / Math.max(1e-9, pNode.val));
    const y0t = c1Cursors.get(pNode.id);
    const y0b = y0t + segH;
    c1Cursors.set(pNode.id, y0b);

    const d = ribbonPath(col1X + barW, y0t, y0b, col2X, compNode.yTop, compNode.yBot);
    partes.push(
     `<path data-sk-ribbon="1" data-pilar="${esc(pNode.id)}" data-comp="${esc(compNode.id)}" ` +
     `data-sk-title="${esc(pNode.nome)} → ${esc(compNode.nomeCurto)}" ` +
     `data-sk-val="${esc(compNode.valFmt)}" data-sk-pct="${esc(fmtPctBR(compNode.share))}" ` +
     `d="${d}" fill="${compNode.cor}" fill-opacity="0.30"/>`
    );
   }

   // Faixas Bézier: Coluna 2 -> Coluna 3
   const c2Cursors = new Map(c2List.map(n => [n.id, n.yTop]));
   const c3Cursors = new Map(c3List.map(n => [n.id, n.yTop]));
   const destOrder = ['liquido', 'fundeb', 'custeio'];

   for(const compNode of c2List){
    for(const dId of destOrder){
     const fVal = compNode.destinos?.[dId] || 0;
     const dNode = c3Map.get(dId);
     if(!(fVal > 1e-6) || !dNode) continue;

     const hSrc = compNode.h * (fVal / Math.max(1e-9, compNode.val));
     const y0t = c2Cursors.get(compNode.id);
     const y0b = y0t + hSrc;
     c2Cursors.set(compNode.id, y0b);

     const hDst = dNode.h * (fVal / Math.max(1e-9, dNode.val));
     const y1t = c3Cursors.get(dId);
     const y1b = y1t + hDst;
     c3Cursors.set(dId, y1b);

     const d = ribbonPath(col2X + barW, y0t, y0b, col3X, y1t, y1b);
     const fPct = total > 0 ? fmtPctBR(fVal / total) : '0,0%';
     const fValFmt = compNode.val > 0 ? `${fmtPctBR(fVal / compNode.val)} deste tributo` : '';
     partes.push(
      `<path data-sk-ribbon="2" data-pilar="${esc(compNode.pilar)}" data-comp="${esc(compNode.id)}" data-dest="${esc(dId)}" ` +
      `data-sk-title="${esc(compNode.nomeCurto)} → ${esc(dNode.nome)}" ` +
      `data-sk-val="${esc(fPct)} da receita" data-sk-pct="${esc(fPct)}" data-sk-sub="${esc(fValFmt)}" ` +
      `d="${d}" fill="${compNode.cor}" fill-opacity="0.27"/>`
     );
    }
   }

   const isPctOnly = Boolean(sk.isPercent);

   // Barras e rótulos da Coluna 1 (Pilares)
   c1List.forEach((n, idx) => {
    const ly = yLbl1[idx];
    const metricTxt = isPctOnly ? fmtPctBR(n.share) : `${n.valFmt} (${fmtPctBR(n.share)})`;
    partes.push(
     `<g data-sk-node="pilar:${esc(n.id)}" data-sk-title="${esc(n.nome)} (${esc(n.sub)})" data-sk-val="${esc(n.valFmt)}" data-sk-pct="${esc(fmtPctBR(n.share))}">` +
      `<rect x="${col1X}" y="${n.yTop.toFixed(1)}" width="${barW}" height="${n.h.toFixed(1)}" rx="4" fill="${n.cor}"/>` +
      `<text x="${col1X + barW + 10}" y="${(ly - 8).toFixed(1)}" font-size="12" font-weight="750" fill="#0F2942">${esc(n.nome)}</text>` +
      `<text x="${col1X + barW + 10}" y="${(ly + 7).toFixed(1)}" font-size="11.5" font-weight="700" fill="${n.cor}">(${esc(n.sub)})</text>` +
      `<text x="${col1X + barW + 10}" y="${(ly + 22).toFixed(1)}" font-size="11" font-weight="600" fill="#5E6E82">${esc(metricTxt)}</text>` +
     `</g>`
    );
   });

   // Barras e rótulos da Coluna 2 (Tributos e Repasses)
   c2List.forEach((n, idx) => {
    const ly = yLbl2[idx];
    partes.push(
     `<g data-sk-node="comp:${esc(n.id)}" data-sk-title="${esc(n.nome)}" data-sk-val="${esc(n.valFmt)}" data-sk-pct="${esc(fmtPctBR(n.share))}">` +
      `<rect x="${col2X}" y="${n.yTop.toFixed(1)}" width="${barW}" height="${n.h.toFixed(1)}" rx="4" fill="${n.cor}"/>` +
      `<text x="${col2X + barW + 9}" y="${(ly + 4).toFixed(1)}" font-size="11.5" font-weight="700" fill="#0F2942">${esc(n.nome)} · ${esc(fmtPctBR(n.share))}</text>` +
     `</g>`
    );
   });

   // Barras e rótulos da Coluna 3 (Destino no Orçamento)
   c3List.forEach((n, idx) => {
    const ly = yLbl3[idx];
    const compacto = n.h < 22;
    const metricTxt = isPctOnly ? fmtPctBR(n.share) : `${n.valFmt} (${fmtPctBR(n.share)})`;
    const textoHtml = compacto
     ? `<text x="${col3X - 9}" y="${(ly + 4).toFixed(1)}" text-anchor="end" font-size="11" font-weight="700" fill="#0F2942">${esc(n.nome)} · ${esc(metricTxt)}</text>`
     : `<text x="${col3X - 9}" y="${(ly - 4).toFixed(1)}" text-anchor="end" font-size="11.5" font-weight="750" fill="#0F2942">${esc(n.nome)}</text>` +
       `<text x="${col3X - 9}" y="${(ly + 11).toFixed(1)}" text-anchor="end" font-size="10.8" font-weight="600" fill="#5E6E82">${esc(metricTxt)}</text>`;
    partes.push(
     `<g data-sk-node="dest:${esc(n.id)}" data-sk-title="${esc(n.nome)} (${esc(n.sub)})" data-sk-val="${esc(n.valFmt)}" data-sk-pct="${esc(fmtPctBR(n.share))}">` +
      `<rect x="${col3X}" y="${n.yTop.toFixed(1)}" width="${barW}" height="${n.h.toFixed(1)}" rx="4" fill="${n.cor}"/>` +
      textoHtml +
     `</g>`
    );
   });

   svg.setAttribute('aria-label', ehLegal
    ? `Repartição legal do motor tributário em ${comp.ano} (escala 100%)`
    : `Anatomia do motor tributário em ${comp.ano}: receita bruta de ${sk.totalFmt}`);
   svg.innerHTML = partes.join('');
  }

  // === CAPÍTULO 3 · REDE DE PROTEÇÃO (SEGURO-RECEITA) ===
  if(!document.getElementById('hfEdCh4Seguro')){
   const ch4Seg = document.createElement('section');
   ch4Seg.id = 'hfEdCh4Seguro';
   ch4Seg.className = 'hf-ed-card';
   ch4Seg.setAttribute('aria-label', 'Rede de Proteção e Seguro-Receita');
   ch4Seg.innerHTML = `
    <p class="hf-ed-eyebrow">Análise do Município · Seguro-Receita</p>
    <div class="hf-ed-ch4-seguro">
     <div>
      <h3 class="hf-ed-seguro-title" id="hfEdSeguroTitle">Verificando acionamento do Seguro-Receita…</h3>
      <p class="hf-ed-seguro-text" id="hfEdSeguroText"></p>
      <div class="hf-ed-seguro-year-row" id="hfEdSeguroYearSlot">
       <span>Consultar fila nacional em dezembro de:</span>
      </div>
     </div>
     <div class="hf-ed-seguro-side">
      <div class="hf-ed-anchor">
       <strong id="hfEdSeguroSoma">—</strong>
       <span>Repasse acumulado (2029–2096)</span>
      </div>
      <div class="hf-ed-anchor">
       <strong id="hfEdSeguroPos">—</strong>
       <span id="hfEdSeguroPosLbl">Posição na fila nacional</span>
      </div>
      <div>
       <button type="button" class="hf-ed-btn" id="hfEdIrFilaBtn">Consultar posição na Fila Nacional →</button>
      </div>
     </div>
    </div>`;
   const filaSec = document.getElementById('fila');
   const filaConceito = document.getElementById('filaConceito');
   const filaHead = filaSec?.querySelector('.nt-page-head');
   if(filaConceito){
    filaConceito.insertAdjacentElement('afterend', ch4Seg);
   } else if(filaHead){
    filaHead.insertAdjacentElement('afterend', ch4Seg);
   } else if(filaSec){
    filaSec.insertBefore(ch4Seg, filaSec.firstChild);
   } else {
    document.getElementById('hfEdCh2Card').insertAdjacentElement('afterend', ch4Seg);
   }
   const cmpSec = document.getElementById('hfEdCh4Comparar');
   const ch3Exp = document.getElementById('hfEdCh3Explicacao') || document.getElementById('hfEdCh2Card');
   if(cmpSec && ch3Exp) ch3Exp.insertAdjacentElement('afterend', cmpSec);
   // Absorve o seletor #anoIndicadores e oculta o bloco legado .resultados-seguro para eliminar duplicação
   const selAnoInd = document.getElementById('anoIndicadores');
   const slotAnoSeg = document.getElementById('hfEdSeguroYearSlot');
   if(selAnoInd && slotAnoSeg) slotAnoSeg.appendChild(selAnoInd);
   const legacySegBox = document.querySelector('#fila .resultados-seguro');
   if(legacySegBox) legacySegBox.classList.add('hf-legacy-hidden');

   document.getElementById('hfEdIrFilaBtn').addEventListener('click', () => {
    const btnFila = document.getElementById('verPosicaoFila');
    if(btnFila && !btnFila.disabled){
     btnFila.click();
    } else {
     const alvoFila = document.getElementById('queueSummary') || document.getElementById('entes');
     if(alvoFila) alvoFila.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
   });
  }

  // Envelopa a Série Anual Auditável no modal com controles limpos
  const tabelaReceita = document.getElementById('receita-anual');
  if(tabelaReceita && !document.getElementById('hfEdTabelaBar')){
   const tblHead = document.createElement('div');
   tblHead.id = 'hfEdTabelaBar';
   tblHead.className = 'hf-ed-tbl-head';
   tblHead.innerHTML = `
    <span class="hf-ed-eyebrow" style="margin:0">Série Anual Auditável</span>
    <div class="hf-ed-tbl-controls">
     <div class="hf-ed-seg" role="group" aria-label="Filtro da série anual" id="hfEdTblSeg">
      <button type="button" class="hf-ed-seg-btn is-active" data-hf-tbl="padrao">Até 2040</button>
      <button type="button" class="hf-ed-seg-btn" data-hf-tbl="marcos">Anos-Marco</button>
      <button type="button" class="hf-ed-seg-btn" data-hf-tbl="completa">Completa (2019–2100)</button>
     </div>
     <input type="search" class="hf-ed-tbl-search" id="hfEdTblBusca" placeholder="Buscar ano…" aria-label="Buscar ano na série anual">
    </div>`;
   const containerTbl = tabelaReceita.closest('.ajuste-tabela') || tabelaReceita;
   containerTbl.parentNode.insertBefore(tblHead, containerTbl);
   const periodoBtn = document.getElementById('periodoTabela');
   if(periodoBtn) periodoBtn.classList.add('hf-legacy-hidden');

   const ativarTbl = modo => {
    tblHead.querySelectorAll('[data-hf-tbl]').forEach(b => b.classList.toggle('is-active', b.dataset.hfTbl === modo));
   };
   tblHead.addEventListener('click', e => {
    const btn = e.target.closest('[data-hf-tbl]');
    if(!btn) return;
    ativarTbl(btn.dataset.hfTbl);
    window.hfProjApi?.setTabelaModo?.(btn.dataset.hfTbl);
   });
   document.getElementById('hfEdTblBusca').addEventListener('input', e => {
    window.hfProjApi?.setBuscaAno?.(e.target.value);
   });
   window.addEventListener('hf:tabela-modo', e => ativarTbl(e.detail));
  }

  // === TOOLTIP FLUTUANTE LIMPO NO GRÁFICO SVG ===
  if(svgGraf && !document.getElementById('hfTooltip')){
   const tip = document.createElement('div');
   tip.id = 'hfTooltip';
   tip.className = 'hf-tooltip';
   tip.setAttribute('aria-hidden', 'true');
   document.body.appendChild(tip);

   const escTip = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

   let raf = 0;
   svgGraf.addEventListener('pointermove', e => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
     const snap = window.hfProjApi?.getSnapshot?.();
     const ano = snap?.ano ?? document.getElementById('projAno')?.value;
     const pctEl = document.getElementById('projPercentual');
     const mont = document.getElementById('projMontante')?.textContent?.trim();
     if(!ano) return;

     const anoNum = Number(ano);
     const limSem = window.hfProjState?.categoria === 'base' ? 2100 : 2033;
     const isLoss = pctEl?.dataset?.sinal === 'queda';

     let itens = Array.isArray(snap?.seriesVisiveis) ? snap.seriesVisiveis : null;
     if(!itens){
      const valList = document.getElementById('valoresGrafico');
      if(valList){
       itens = Array.from(valList.children).map(div => {
        const dt = div.querySelector('dt')?.textContent?.trim() || '';
        const ddVal = div.querySelector('dd .montante, dd .pay')?.textContent?.trim() || div.querySelector('dd')?.textContent?.trim() || '—';
        const cor = div.style.getPropertyValue('--cor').trim() || '#116358';
        return { campo: '', nome: dt, cor, valor: ddVal !== '—' ? 1 : null, valorFmt: ddVal };
       });
      }
     }

     const validos = (itens || []).filter(it => Number.isFinite(it.valor));
     if(!validos.length){
      tip.classList.remove('is-visible');
      return;
     }

     const temBruto = validos.some(it => it.campo === 'bruto');
     const temSem = validos.some(it => it.campo === 'somaSimulada');
     const linhasExibir = validos.filter(it => !(anoNum <= 2026 && temBruto && it.campo === 'somaSimulada'));

     const tituloAno = anoNum <= 2025
      ? `Ano ${ano} · Realizado`
      : anoNum === 2026
       ? `Ano ${ano} · Base 2026`
       : anoNum <= limSem
        ? `Ano ${ano}`
        : `Ano ${ano} · Projeção IBS`;

     const nomeLinha = it => {
      if(anoNum <= 2026 && it.campo === 'bruto') return 'Total (ISS + Cota ICMS)';
      if(it.campo === 'issIntegral') return 'ISS (sem reforma)';
      if(it.campo === 'icmsIntegral') return 'ICMS cota-parte (sem reforma)';
      return it.nome;
     };

     const rowsHtml = linhasExibir.map(it => {
      const ehDash = it.campo === 'somaSimulada' || String(it.campo || '').endsWith('Integral');
      const dot = ehDash
       ? `<i class="hf-tooltip-dot is-dash" style="color:${escTip(it.cor)}"></i>`
       : it.ehCamada
        ? `<i class="hf-tooltip-dot is-swatch" style="background:${escTip(it.cor)}"></i>`
        : `<i class="hf-tooltip-dot" style="background:${escTip(it.cor)}"></i>`;
      const shareHtml = it.ehCamada && Number.isFinite(it.share) && it.share > 0.0005
       ? `<small>(${(it.share * 100).toFixed(1).replace('.', ',')}%)</small>`
       : '';
      const rowCls = it.ehCamada ? 'hf-tooltip-row is-layer' : 'hf-tooltip-row';
      return `<div class="${rowCls}"><span>${dot}${escTip(nomeLinha(it))}</span><b>${escTip(it.valorFmt)}${shareHtml}</b></div>`;
     }).join('');

     let diffHtml = '';
     if(anoNum > 2026 && anoNum <= limSem && temBruto && temSem){
      const pctTxt = pctEl?.textContent?.trim() || '';
      if(pctTxt && pctTxt !== '—'){
       diffHtml = `<div class="hf-tooltip-diff ${isLoss ? 'is-loss' : ''}">${escTip(pctTxt)} (${escTip(mont || '')})</div>`;
      }
     }else if(anoNum > limSem && temBruto){
      const pn = window.hfProjApi?.getParticipacaoNacionalAno?.(anoNum);
      const pnLoss = pn && pn.varPct != null && pn.varPct < -0.002;
      if(pn && pn.varPctStr && pn.varPctStr !== '—'){
       diffHtml = `<div class="hf-tooltip-diff ${pnLoss ? 'is-loss' : ''}">${escTip(pn.varPctStr)} de part. na receita nacional</div>`;
      }
     }

     tip.innerHTML = `<div class="hf-tooltip-ano">${escTip(tituloAno)}</div>${rowsHtml}${diffHtml}`;
     tip.classList.add('is-visible');

     const pad = 16, rect = tip.getBoundingClientRect();
     let left = e.clientX + pad, top = e.clientY - rect.height - 12;
     if(left + rect.width > window.innerWidth - 10) left = Math.max(10, e.clientX - rect.width - pad);
     if(top < 10) top = e.clientY + pad;
     if(top + rect.height > window.innerHeight - 10) top = Math.max(10, window.innerHeight - rect.height - 10);
     tip.style.left = left + 'px';
     tip.style.top = top + 'px';
    });
   });
   svgGraf.addEventListener('pointerleave', () => tip.classList.remove('is-visible'));
  }

  // === CONTROLES DE BOTÕES NO MODAL DE PREMISSAS (sem barras deslizantes horizontais) ===
  const paramsBox = document.querySelector('#hfPremissasBody .parametros') || document.querySelector('#ajustarCenario .parametros');
  function syncSlidersFromInputs(){
   setTimeout(() => {
    const selModo = document.getElementById('modoValores');
    const modoAtivo = selModo?.value || 'real';
    document.querySelectorAll('#hfPremModoValoresSeg [data-prem-modo]').forEach(btn => {
     const on = btn.dataset.premModo === modoAtivo;
     btn.classList.toggle('is-active', on);
     btn.setAttribute('aria-pressed', String(on));
    });
    const selCresc = document.getElementById('modoCrescimentoNacional');
    const crescAtivo = selCresc?.value || 'demografico';
    const crescDis = Boolean(selCresc?.disabled);
    document.querySelectorAll('#hfPremDinamicaSeg [data-prem-cresc]').forEach(btn => {
     const on = btn.dataset.premCresc === crescAtivo;
     btn.classList.toggle('is-active', on);
     btn.setAttribute('aria-pressed', String(on));
     btn.disabled = crescDis;
    });
    const inpIpca = document.getElementById('param-ipca');
    if(inpIpca){
     const disIpca = Boolean(inpIpca.disabled);
     inpIpca.closest('.entrada-cenario')?.classList.toggle('is-disabled-box', disIpca);
     const lblIpca = document.querySelector('label[for="param-ipca"]');
     if(lblIpca) lblIpca.classList.toggle('is-disabled-lbl', disIpca);
    }
   }, 30);
  }
  window.hfSyncPremissasUi = syncSlidersFromInputs;

  if(paramsBox && !paramsBox.dataset.hfPremControlsInit){
   paramsBox.dataset.hfPremControlsInit = '1';
   document.getElementById('hfPremModoValoresSeg')?.addEventListener('click', e => {
    const btn = e.target.closest('[data-prem-modo]');
    if(!btn) return;
    const novo = btn.dataset.premModo;
    const sel = document.getElementById('modoValores');
    if(sel && (novo === 'real' || novo === 'nominal')){
     if(sel.value !== novo){
      sel.value = novo;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
     }
     syncSlidersFromInputs();
    }
   });
   document.getElementById('hfPremDinamicaSeg')?.addEventListener('click', e => {
    const btn = e.target.closest('[data-prem-cresc]');
    if(!btn || btn.disabled) return;
    const novo = btn.dataset.premCresc;
    const sel = document.getElementById('modoCrescimentoNacional');
    if(sel && novo){
     if(sel.value !== novo){
      sel.value = novo;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
     }
     syncSlidersFromInputs();
    }
   });
   document.getElementById('modoValores')?.addEventListener('change', syncSlidersFromInputs);
   document.getElementById('modoCrescimentoNacional')?.addEventListener('change', syncSlidersFromInputs);
   document.getElementById('reset')?.addEventListener('click', syncSlidersFromInputs);
  }

  // === SINCRONIZAÇÃO EDITORIAL COMPLETA ===
  function atualizarSeguroEditorial(seg){
   if(!seg) return;
   const t = document.getElementById('hfEdSeguroTitle');
   const p = document.getElementById('hfEdSeguroText');
   const s = document.getElementById('hfEdSeguroSoma');
   const pos = document.getElementById('hfEdSeguroPos');
   const posLbl = document.getElementById('hfEdSeguroPosLbl');
   if(t) t.textContent = seg.titulo;
   if(p) p.textContent = seg.texto;
   if(s) s.textContent = seg.somaTxt;
   if(pos) pos.textContent = seg.posTxt;
   if(posLbl) posLbl.textContent = `Posição na fila nacional (${seg.anoFila})`;
  }

  function atualizarPainelEditorial(detail){
   const snap = detail || window.hfProjApi?.getSnapshot?.();
   if(!snap) return;

   // Estado das categorias e botões segmentados
   const st = window.hfProjState || {};
   const ehBase = st.categoria === 'base';

   const catAtiva = st.categoria || 'base';
   const jaDesbloqueado = !document.body.classList.contains('hf-scenario-locked');

   document.querySelectorAll('#hfEdCatBar [data-hf-cat]').forEach(b => {
    const ativo = b.dataset.hfCat === catAtiva;
    b.classList.toggle('is-active', ativo);
    b.setAttribute('aria-selected', String(ativo));
   });

   const activePill = document.getElementById('hfEdActiveCenPill');
   if(activePill){
    activePill.classList.toggle('is-base', ehBase);
    activePill.classList.toggle('is-proj', !ehBase);
    activePill.textContent = ehBase ? 'Cenário Base (2026)' : ('Cenário Projetado · ' + (snap.preset || 'Central'));
   }

   // Sincroniza o seletor no topo do menu lateral (acima de Projeção)
   document.querySelectorAll('#hfSidebarScenario [data-hf-sidebar-cat]').forEach(b => {
    const ativo = b.dataset.hfSidebarCat === catAtiva;
    b.classList.toggle('is-active', ativo);
    b.setAttribute('aria-pressed', String(ativo));
   });
   const sbDesc = document.getElementById('hfSidebarCenDesc');
   if(sbDesc){
    sbDesc.textContent = ehBase ? 'Base 2026 fixa · inflação e cresc. 0%' : 'Projeção dinâmica · premissas editáveis';
   }
   const sbPrem = document.getElementById('hfSidebarPremBtn');
   if(sbPrem) sbPrem.hidden = ehBase;
   const sbMini = document.getElementById('hfSidebarCatMini');
   if(sbMini){
    sbMini.dataset.cat = catAtiva;
    sbMini.textContent = ehBase ? 'B' : 'P';
    sbMini.title = ehBase
     ? 'Cenário Base ativo — clique para alternar para Cenário Projetado'
     : 'Cenário Projetado ativo — clique para alternar para Cenário Base';
   }

   // Sincroniza os badges discretos de cenário em todas as seções do relatório
   const badgeTxt = ehBase ? 'Cenário Base (2026)' : ('Cenário Projetado · ' + (snap.preset || 'Central'));
   document.querySelectorAll('[data-hf-cen-badge]').forEach(elB => {
    elB.textContent = badgeTxt;
    elB.classList.toggle('is-proj', !ehBase);
   });

   // Sincroniza o bloco de escolha de cenários (#hfScenarioGate) quando desbloqueado (modo compacto)
   const gateEl = document.getElementById('hfScenarioGate');
   if(gateEl && jaDesbloqueado){
    gateEl.classList.add('is-unlocked');
    if(!gateEl.querySelector('.hf-sg-compact-bar')){
     const bar = document.createElement('div');
     bar.className = 'hf-sg-compact-bar';
     bar.innerHTML = '<div class="hf-sg-compact-left"><span class="hf-sec-cen-badge" data-hf-cen-badge>' + badgeTxt + '</span><span>Você pode alternar o cenário a qualquer momento pelo menu lateral esquerdo.</span></div><button type="button" class="hf-sg-compact-toggle">Entenda os cenários ▾</button>';
     gateEl.insertBefore(bar, gateEl.firstChild);
     bar.querySelector('.hf-sg-compact-toggle').addEventListener('click', () => {
      const exp = gateEl.classList.toggle('is-expanded');
      bar.querySelector('.hf-sg-compact-toggle').textContent = exp ? 'Recolher explicação ▴' : 'Entenda os cenários ▾';
     });
    } else {
     const bInner = gateEl.querySelector('.hf-sg-compact-bar [data-hf-cen-badge]');
     if(bInner){
      bInner.textContent = badgeTxt;
      bInner.classList.toggle('is-proj', !ehBase);
     }
    }
    gateEl.dataset.chosen = catAtiva;
    gateEl.querySelectorAll('[data-hf-gate-pick]').forEach(btn => {
     const ativo = btn.dataset.hfGatePick === catAtiva;
     btn.classList.toggle('is-selected', ativo);
     btn.setAttribute('aria-pressed', String(ativo));
     const cta = btn.querySelector('.hf-sg-btn-cta');
     if(cta){
      if(ativo) cta.textContent = btn.dataset.hfGatePick === 'base' ? '✓ Cenário ativo no painel' : '✓ Cenário ativo · ⚙ Editável';
      else cta.textContent = 'Alternar para este cenário →';
     }
    });
    gateEl.querySelectorAll('[data-hf-branch]').forEach(br => {
     br.classList.toggle('is-active-branch', br.dataset.hfBranch === catAtiva);
    });
   }

   const basePills = document.getElementById('hfEdBasePills');
   const premBtn = document.getElementById('hfEdPremissasBtn');
   if(basePills) basePills.hidden = !ehBase;
   if(premBtn) premBtn.hidden = ehBase;

   document.querySelectorAll('[data-hf-tab-cenario]').forEach(ctrl => {
    ctrl.querySelectorAll('[data-hf-cat-btn]').forEach(b => {
     const ativo = b.dataset.hfCatBtn === (st.categoria || 'base');
     b.classList.toggle('is-active', ativo);
     b.setAttribute('aria-selected', String(ativo));
    });
    const bPrem = ctrl.querySelector('[data-hf-open-premissas]');
    if(bPrem) bPrem.hidden = ehBase;
   });

   if(ehBase){
    const modalPrem = document.getElementById('hfPremissasModal');
    if(modalPrem?.classList.contains('open')){
     modalPrem.classList.remove('open');
     document.querySelectorAll('#hfEdPremissasBtn, [data-hf-open-premissas]').forEach(b => b.setAttribute('aria-expanded', 'false'));
    }
   }

   const modoValAtivo = st.modoValor || (document.getElementById('modoValores')?.value === 'nominal' ? 'nominal' : 'real');
   const escalaAtiva = st.escala || (st.metrica === 'percapita' ? 'percapita' : 'total');

   const btnNominal = document.querySelector('#hfEdSegModoValor [data-hf-modoval="nominal"]');
   if(btnNominal){
    btnNominal.disabled = false;
    btnNominal.title = ehBase ? 'Diferencia os valores históricos de 2019 a 2026 (nominais vs. reais), mantendo inflação futura de 0% após 2026' : '';
   }

   const horAtivoNum = Math.max(2026, Math.min(2100, Number(st.anoFim || st.horizonteModo || 2033)));
   const horSliderEl = document.getElementById('hfEdHorSlider');
   if(horSliderEl){
    horSliderEl.value = String(horAtivoNum);
    const progH = ((horAtivoNum - 2026) / (2100 - 2026)) * 100;
    horSliderEl.style.setProperty('--cmp-prog', progH.toFixed(2) + '%');
   }
   const horValEl = document.getElementById('hfEdHorVal');
   if(horValEl) horValEl.textContent = String(horAtivoNum);
   document.querySelectorAll('#hfEdSegModoValor [data-hf-modoval]').forEach(b => {
    const on = b.dataset.hfModoval === modoValAtivo;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-pressed', String(on));
   });
   document.querySelectorAll('#hfEdSegEscala [data-hf-escala]').forEach(b => {
    const on = b.dataset.hfEscala === escalaAtiva;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-pressed', String(on));
   });
   const unitSub = document.getElementById('hfEdChartUnitSub');
   if(unitSub){
    const prefixoUnid = escalaAtiva === 'percapita' ? 'R$ por habitante' : 'R$ milhões';
    const sufixoBase = modoValAtivo === 'nominal'
     ? (ehBase ? 'nominais 2019–2026 (inflação futura 0%)' : 'valores nominais correntes')
     : 'valores reais de dez/2026';
    unitSub.textContent = `${prefixoUnid} · ${sufixoBase}`;
   }
   const alterados = snap.alterados ?? 0;
   document.querySelectorAll('[data-hf-mod-badge]').forEach(b => {
    b.hidden = ehBase || alterados === 0;
    b.textContent = String(alterados);
   });

   if(detail?.somenteEstado) return;

   // Capítulo 1 (Modelo B): Manchete, 2 parágrafos em colunas, legendas dinâmicas e 2 blocos comparativos
   const diag = snap.diagnostico;
   if(diag){
    const hl = document.getElementById('hfEdHeadline');
    const r1 = document.getElementById('hfEdResumo1');
    const r2 = document.getElementById('hfEdResumo2');
    const r3 = document.getElementById('hfEdResumo3');
    const p1 = document.getElementById('hfEdParagrafo1');
    const p2 = document.getElementById('hfEdParagrafo2');
    const p3 = document.getElementById('hfEdParagrafo3');
    if(hl) hl.innerHTML = diag.mancheteHtml;
    if(r1) r1.textContent = diag.resumo1 || diag.paragrafo1;
    if(r2) r2.textContent = diag.resumo2 || diag.paragrafo2;
    if(r3) r3.textContent = diag.resumo3 || diag.paragrafo3 || '';
    if(p1) p1.textContent = diag.paragrafo1;
    if(p2) p2.textContent = diag.paragrafo2;
    if(p3) p3.textContent = diag.paragrafo3 || '';

    // Bloco 1: Impacto na extinção · 2033
    const b1 = document.getElementById('hfEdKpiBlock1');
    const aSaldo = document.getElementById('hfEdAnchorSaldo');
    const aSaldoLbl = document.getElementById('hfEdAnchorSaldoLbl');
    const aSaldoPill = document.getElementById('hfEdAnchorSaldoPill');
    const sem33El = document.getElementById('hfEdSem33Val');
    const com33El = document.getElementById('hfEdCom33Val');
    const sem33Bar = document.getElementById('hfEdSem33Bar');
    const com33Bar = document.getElementById('hfEdCom33Bar');

    if(b1) b1.classList.toggle('is-gain-accent', diag.sinal33 > 0);
    if(aSaldoLbl) aSaldoLbl.textContent = 'Impacto na extinção · 2033';
    if(aSaldo){
     aSaldo.textContent = diag.dif33Str || '—';
     aSaldo.classList.toggle('is-gain', diag.sinal33 > 0);
     aSaldo.classList.toggle('is-neutral', diag.sinal33 === 0);
    }
    if(aSaldoPill){
     aSaldoPill.textContent = diag.pct33Fmt || '—';
     aSaldoPill.classList.toggle('is-gain', diag.sinal33 > 0);
     aSaldoPill.classList.toggle('is-neutral', diag.sinal33 === 0);
    }
    if(sem33El) sem33El.textContent = diag.sem33Fmt || '—';
    if(com33El){
     com33El.textContent = diag.com33Fmt || '—';
     com33El.classList.toggle('is-loss', diag.sinal33 < 0);
     com33El.classList.toggle('is-gain', diag.sinal33 > 0);
    }
    if(sem33Bar) sem33Bar.style.width = (diag.ratioSem33 ?? 100).toFixed(1) + '%';
    if(com33Bar){
     com33Bar.style.width = (diag.ratioCom33 ?? 92).toFixed(1) + '%';
     com33Bar.style.background = diag.sinal33 > 0 ? '#2D7A5E' : (diag.sinal33 < 0 ? '#942A2A' : '#5E6E82');
    }

    // Bloco 2: Peso na receita nacional
    const aPart = document.getElementById('hfEdAnchorPartNac');
    const p28Val = document.getElementById('hfEdPart28Val');
    const pFimLbl = document.getElementById('hfEdPartFimRowLbl');
    const pFimVal = document.getElementById('hfEdPartFimVal');
    const p28Bar = document.getElementById('hfEdPart28Bar');
    const pFimBar = document.getElementById('hfEdPartFimBar');

    if(aPart){
     aPart.textContent = diag.varPartNacFimStr || '—';
     aPart.classList.toggle('is-gain', diag.sinalPartFim > 0);
     aPart.classList.toggle('is-neutral', diag.sinalPartFim === 0);
    }
    if(p28Val) p28Val.textContent = diag.partNac28Fmt || '—';
    if(pFimLbl) pFimLbl.textContent = `Horizonte exibido (${diag.fim})`;
    if(pFimVal){
     pFimVal.textContent = diag.partNacFimFmt || '—';
     pFimVal.classList.toggle('is-loss', diag.sinalPartFim < 0);
     pFimVal.classList.toggle('is-gain', diag.sinalPartFim > 0);
    }
    if(p28Bar) p28Bar.style.width = (diag.ratioPart28 ?? 100).toFixed(1) + '%';
    if(pFimBar){
     pFimBar.style.width = (diag.ratioPartFim ?? 88).toFixed(1) + '%';
     pFimBar.style.background = diag.sinalPartFim > 0 ? '#2D7A5E' : (diag.sinalPartFim < 0 ? '#942A2A' : '#5E6E82');
    }
   }

   // Tabela resumida de valores anuais (2026–2033) abaixo do gráfico Impostos sobre Consumo
   const miniBody = document.getElementById('hfEdMiniTbl2633Body');
   const linhas2633 = window.hfProjApi?.getSerieAnualResumo?.(2026, 2033);
   if(miniBody && Array.isArray(linhas2633)){
    const casas = escalaAtiva === 'percapita' ? 0 : 1;
    const fmtCel = v => Number.isFinite(v)
     ? v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })
     : '—';
    miniBody.innerHTML = linhas2633.map(r => {
     const cls = (r.y === 2029 || r.y === 2033) ? ' class="is-marco"' : '';
     return `<tr${cls}>` +
      `<td>${r.y}</td>` +
      `<td>${fmtCel(r.iss)}</td>` +
      `<td>${fmtCel(r.icms)}</td>` +
      `<td>${fmtCel(r.hist)}</td>` +
      `<td>${fmtCel(r.ibsMunicipal)}</td>` +
      `<td>${fmtCel(r.cotaEstadual)}</td>` +
      `<td>${fmtCel(r.pay)}</td>` +
      `<td class="is-total">${fmtCel(r.bruto)}</td>` +
      `<td>${fmtCel(r.somaSimulada)}</td>` +
     `</tr>`;
    }).join('');
   }

   // Capítulo 2: Composição sincronizada com slider 2019–2100 + explicação dinâmica
   renderizarCapitulo2();
   atualizarTextoDiferencaLegal();

   // Capítulo 3: Seguro-Receita
   if(snap.seguro) atualizarSeguroEditorial(snap.seguro);
  }

  // Seguro-receita legado (aba Fila): botão ⓘ sob demanda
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

  // Metodologia com índice lateral navegável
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
   Array.from(metodo.children).forEach(ch => { if(ch !== titulo) body.appendChild(ch); });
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

  // Escuta eventos unificados disparados pelo app.js
  window.addEventListener('hf:projecao-atualizada', e => {
   atualizarPainelEditorial(e.detail);
   if(!e.detail?.somenteEstado) atualizarRazaoAmigavel();
   syncSlidersFromInputs();
   if(!e.detail?.skipComparador) window.hfProjApi?.atualizarComparador?.();
  });
  window.addEventListener('hf:pesos-consumo-disponivel', () => {
   atualizarPainelEditorial();
  });
  window.addEventListener('hf:seguro-atualizado', e => {
   atualizarSeguroEditorial(e.detail);
   atualizarRazaoAmigavel();
  });


  // Inicialização e redesenho após posicionar o SVG no novo grid editorial
  setTimeout(() => {
   atualizarPainelEditorial();
   atualizarRazaoAmigavel();
   syncSlidersFromInputs();
   window.hfProjApi?.redesenhar?.();
   window.hfProjApi?.atualizarComparador?.();
  }, 150);
 }

 if(document.readyState === 'loading'){
  document.addEventListener('DOMContentLoaded', initModernizacao);
 } else {
  initModernizacao();
 }
})();
