(function(){
 function injectStyles(){
  if(document.getElementById('hfEditorialCss')) return;
  const css = `
   /* === Observatório IBS · Aba Projeção · Formato Editorial "Relatório Vivo" === */
   #projecao{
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
    background:var(--ed-card);
    border:1px solid var(--ed-border);
    border-radius:12px;
    overflow:hidden;
    margin:0 0 16px;
    box-shadow:none;
   }
   /* Seletor das 2 Categorias de Projeção (Base 2026 vs. Projetado) */
   .hf-ed-catbar{
    display:grid;
    grid-template-columns:repeat(2,minmax(0,1fr));
    gap:10px;
    padding:12px 20px;
    background:#FFFFFF;
    border-bottom:1px solid var(--ed-border);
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
    font-size:.9rem;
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
    font-size:.73rem;
    font-weight:800;
   }
   .hf-ed-cat-btn.is-active .hf-ed-cat-num{
    background:var(--ed-teal);
    color:#FFFFFF;
   }
   .hf-ed-cat-btn small{
    font-size:.76rem;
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
    font-size:.76rem;
    font-weight:650;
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
    font-size:.82rem;
    font-weight:650;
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
    padding:11px 20px;
    background:#FAFBFB;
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
    font-size:.8rem;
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
    font-size:.8rem;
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
    font-size:.8rem;
    font-weight:650;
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
    background:#F59E0B;
    color:#111827;
    font-size:.72rem;
    font-weight:800;
   }
   .hf-ed-reset-link{
    border:0;
    background:transparent;
    color:var(--ed-loss);
    font-size:.79rem;
    font-weight:650;
    cursor:pointer;
    padding:6px 8px;
    text-decoration:underline;
   }

   /* Modal Flutuante de Premissas sobre o gráfico */
   #hfPremissasModal{
    z-index:7700;
    padding:16px;
   }
   .hf-premissas-card{
    max-width:min(680px, 95vw) !important;
    width:95vw !important;
    max-height:88vh !important;
    padding:0 !important;
    display:flex !important;
    flex-direction:column !important;
    overflow:hidden !important;
   }
   .hf-premissas-head{
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:12px;
    padding:16px 20px;
    background:#F4F8FA;
    border-bottom:1px solid #DCE5EC;
   }
   .hf-premissas-head h3{
    margin:0 !important;
    font-size:1.12rem !important;
    color:#102C3A !important;
   }
   .hf-premissas-head small{
    display:block;
    margin-top:2px;
    font-size:.8rem;
    color:#536B78;
   }
   .hf-premissas-body{
    flex:1 1 auto;
    min-height:0;
    overflow-y:auto;
    padding:16px 20px;
   }
   .hf-premissas-body .parametros{
    padding:0 !important;
   }
   .hf-premissas-body .parametros > h3{
    display:none;
   }
   .hf-premissas-foot{
    display:flex;
    align-items:center;
    justify-content:flex-end;
    gap:10px;
    padding:12px 20px;
    border-top:1px solid #DCE5EC;
    background:#F8FAFC;
   }

   /* === CARDS EDITORIAIS DOS CAPÍTULOS === */
   .hf-ed-card{
    background:var(--ed-card);
    border:1px solid var(--ed-border);
    border-radius:12px;
    padding:22px 24px;
    margin:0 0 16px;
    box-shadow:none;
   }
   .hf-ed-eyebrow{
    margin:0 0 12px;
    font-size:.88rem;
    font-weight:750;
    color:var(--ed-navy);
    letter-spacing:-.01em;
   }

   /* Capítulo 1: 38% Texto Editorial | 62% Gráfico Horizonte Fiscal */
   .hf-ed-ch1{
    display:grid;
    grid-template-columns:minmax(270px,38%) minmax(0,62%);
    gap:22px 30px;
    align-items:stretch;
   }
   .hf-ed-ch1-text{
    display:flex;
    flex-direction:column;
    justify-content:space-between;
    padding-right:18px;
    border-right:1px solid var(--ed-border);
   }
   .hf-ed-headline{
    margin:0 0 14px;
    font-size:1.32rem;
    font-weight:800;
    line-height:1.28;
    letter-spacing:-.02em;
    color:var(--ed-navy);
   }
   .hf-ed-headline .is-gain{color:var(--ed-gain);}
   .hf-ed-headline .is-loss{color:var(--ed-loss);}
   .hf-ed-headline .is-neutral{color:var(--ed-teal);}
   .hf-ed-prose{
    margin:0 0 11px;
    font-size:.9rem;
    line-height:1.56;
    color:#2E4654;
   }
   .hf-ed-anchors{
    display:grid;
    grid-template-columns:repeat(2,minmax(0,1fr));
    gap:14px;
    margin-top:14px;
    padding-top:14px;
    border-top:1px solid #EDF3F5;
   }
   .hf-ed-anchor strong{
    display:block;
    font-size:1.42rem;
    font-weight:800;
    letter-spacing:-.02em;
    line-height:1.15;
    color:var(--ed-navy);
    font-variant-numeric:tabular-nums;
   }
   .hf-ed-anchor strong.is-gain{color:var(--ed-gain);}
   .hf-ed-anchor strong.is-loss{color:var(--ed-loss);}
   .hf-ed-anchor span{
    display:block;
    margin-top:4px;
    font-size:.78rem;
    color:var(--ed-muted);
    line-height:1.3;
   }

   /* Coluna do Gráfico Principal */
   .hf-ed-ch1-chart{
    display:flex;
    flex-direction:column;
    min-width:0;
   }
   .hf-ed-chart-head{
    display:flex;
    flex-wrap:wrap;
    align-items:center;
    justify-content:space-between;
    gap:10px;
    margin-bottom:8px;
   }
   .hf-ed-chart-title{
    font-size:.92rem;
    font-weight:750;
    color:var(--ed-navy);
   }
   .hf-ed-chart-tools{
    display:flex;
    flex-wrap:wrap;
    align-items:center;
    gap:8px;
   }
   .hf-ed-hor-seg{
    display:inline-flex;
    background:#F1F3F5;
    border:0;
    border-radius:9px;
    padding:3px;
    gap:2px;
   }
   .hf-ed-hor-btn{
    border:0;
    background:transparent;
    color:var(--ed-muted);
    font-size:.78rem;
    font-weight:650;
    padding:5px 11px;
    border-radius:7px;
    cursor:pointer;
    min-height:30px;
    transition:all .15s ease;
    white-space:nowrap;
   }
   .hf-ed-hor-btn:hover{background:rgba(255,255,255,.7);color:var(--ed-navy);}
   .hf-ed-hor-btn.is-active{
    background:#FFFFFF;
    color:#00685E;
    box-shadow:0 1px 3px rgba(15,31,45,.12);
   }
   .hf-ed-svg-slot{
    width:100%;
    min-height:256px;
   }
   .hf-ed-svg-slot svg{
    width:100%;
    height:auto;
    display:block;
   }

   /* Caixas de seleção diretas em 2 colunas embaixo do gráfico */
   .hf-ed-series-direct{
    display:grid;
    grid-template-columns:repeat(2,minmax(0,1fr));
    gap:12px 22px;
    margin-top:10px;
    padding:12px 0 0;
    background:transparent;
    border:0;
    border-top:1px solid #EDF1F4;
    border-radius:0;
   }
   .hf-ed-series-col{
    min-width:0;
   }
   .hf-ed-series-col-title{
    display:block;
    margin-bottom:7px;
    font-size:.74rem;
    font-weight:760;
    text-transform:uppercase;
    letter-spacing:.04em;
    color:var(--ed-navy);
   }
   .hf-ed-series-col .series{
    display:grid !important;
    grid-template-columns:repeat(auto-fit,minmax(145px,1fr));
    gap:5px 12px !important;
    margin:0 !important;
   }
   .hf-ed-series-col .series label{
    display:inline-flex !important;
    flex-direction:row !important;
    align-items:center !important;
    gap:6px !important;
    padding:2px 0 !important;
    font-size:.79rem !important;
    line-height:1.25 !important;
    font-weight:550 !important;
    color:var(--ed-ink) !important;
    cursor:pointer;
   }
   .hf-ed-series-col .series input{
    width:15px !important;
    height:15px !important;
    margin:0 !important;
    accent-color:var(--cor) !important;
    flex:none !important;
   }
   @media (max-width:560px){
    .hf-ed-series-direct{grid-template-columns:1fr;}
   }

   /* Capítulo 2: Seleção de Ano + Régua de Composição (100% empilhada) + Texto Explicativo */
   .hf-ed-ch2-head{
    display:flex;
    flex-wrap:wrap;
    align-items:center;
    justify-content:space-between;
    gap:8px 14px;
    margin:0 0 12px;
   }
   .hf-ed-ch2-head .hf-ed-eyebrow{
    margin:0;
   }
   .hf-ed-info-btn{
    display:inline-flex;
    align-items:center;
    gap:6px;
    min-height:32px;
    padding:4px 12px;
    border-radius:999px;
    border:1px solid #B7DED6;
    background:var(--ed-teal-soft);
    color:#00695C;
    font-size:.78rem;
    font-weight:700;
    cursor:pointer;
    transition:all .15s ease;
    white-space:nowrap;
   }
   .hf-ed-info-btn:hover{
    background:var(--ed-teal);
    border-color:var(--ed-teal);
    color:#FFFFFF;
   }
   #hfCompExplainModal{
    z-index:7750;
    padding:16px;
   }
   .hf-explain-card{
    max-width:min(700px, 95vw) !important;
    width:95vw !important;
    max-height:88vh !important;
    padding:0 !important;
    display:flex !important;
    flex-direction:column !important;
    overflow:hidden !important;
   }
   .hf-explain-body{
    flex:1 1 auto;
    min-height:0;
    overflow-y:auto;
    padding:18px 22px;
    font-size:.91rem;
    line-height:1.6;
    color:#243B47;
   }
   .hf-explain-body p{
    margin:0 0 12px;
   }
   .hf-explain-body h4{
    margin:16px 0 8px;
    font-size:.96rem;
    font-weight:750;
    color:#0F1F2D;
   }
   .hf-explain-body ul{
    margin:0 0 12px;
    padding-left:20px;
   }
   .hf-explain-body li{
    margin:0 0 5px;
   }
   .hf-explain-formula{
    background:#F4F8FA;
    border:1px solid #D7E4EA;
    border-radius:10px;
    padding:11px 14px;
    margin:10px 0 12px;
    font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;
    font-size:.82rem;
    line-height:1.55;
    color:#0F1F2D;
    overflow-x:auto;
   }
   .hf-explain-callout{
    background:#E6F6F4;
    border-left:4px solid #00897B;
    border-radius:8px;
    padding:11px 14px;
    margin:14px 0 0;
    font-size:.88rem;
    color:#102C3A;
   }
   .hf-ed-comp-slider-box{
    background:transparent;
    border:0;
    border-bottom:1px solid #EDF1F4;
    border-radius:0;
    padding:2px 0 12px;
    margin:0 0 12px;
   }
   .hf-ed-comp-thumb-track{
    position:relative;
    height:30px;
    margin-bottom:4px;
   }
   #hfEdCompAnoVal{
    position:absolute;
    top:0;
    left:calc(11px + (100% - 22px) * var(--comp-ratio, 0.1728));
    transform:translateX(-50%);
    display:inline-flex;
    align-items:center;
    justify-content:center;
    padding:2px 9px;
    border-radius:999px;
    background:#007F73;
    color:#FFFFFF;
    font-size:.86rem;
    font-weight:800;
    font-variant-numeric:tabular-nums;
    letter-spacing:-.01em;
    line-height:1.35;
    white-space:nowrap;
    pointer-events:none;
    box-shadow:0 2px 6px rgba(0,127,115,.22);
   }
   #hfEdCompAnoVal.is-edge-left{
    transform:translateX(0);
    left:0;
   }
   #hfEdCompAnoVal.is-edge-right{
    transform:translateX(-100%);
    left:100%;
   }
   #hfEdCompSlider{
    width:100%;
    height:8px;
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
    width:22px;
    height:22px;
    border-radius:50%;
    background:#00897B;
    border:3px solid #FFFFFF;
    box-shadow:0 2px 8px rgba(15,31,45,.28);
    cursor:grab;
    transition:transform .14s ease;
   }
   #hfEdCompSlider::-webkit-slider-thumb:hover{transform:scale(1.12);}
   #hfEdCompSlider::-moz-range-thumb{
    width:22px;
    height:22px;
    border-radius:50%;
    background:#00897B;
    border:3px solid #FFFFFF;
    box-shadow:0 2px 8px rgba(15,31,45,.28);
    cursor:grab;
   }
   .hf-ed-comp-ticks{
    position:relative;
    height:26px;
    margin-top:8px;
   }
   .hf-ed-comp-ticks button{
    position:absolute;
    top:0;
    left:calc(11px + (100% - 22px) * var(--tick-ratio, 0));
    transform:translateX(-50%);
    border:0;
    background:transparent;
    padding:2px 5px;
    border-radius:6px;
    font-size:.75rem;
    font-weight:650;
    color:var(--ed-muted);
    font-variant-numeric:tabular-nums;
    cursor:pointer;
    white-space:nowrap;
   }
   .hf-ed-comp-ticks button[data-comp-ano="2019"]{
    left:0;
    transform:none;
   }
   .hf-ed-comp-ticks button[data-comp-ano="2100"]{
    left:auto;
    right:0;
    transform:none;
   }
   @media (max-width:640px){
    .hf-ed-comp-ticks button[data-comp-ano="2029"]{display:none;}
   }
   .hf-ed-comp-ticks button:hover{background:#EDF4F3;color:var(--ed-navy);}
   .hf-ed-comp-ticks button.is-active{background:#EEF7F6;color:#00685E;font-weight:750;}

   .hf-ed-comp-ruler-box{
    background:transparent;
    border:0;
    border-radius:0;
    padding:2px 0 4px;
    margin:0 0 10px;
   }
   .hf-ed-comp-ruler{
    display:flex;
    align-items:stretch;
    width:100%;
    height:30px;
    gap:1px;
    background:#EAF1F4;
    border-radius:8px;
    overflow:hidden;
   }
   .hf-ed-ruler-seg{
    position:relative;
    display:flex;
    align-items:center;
    justify-content:center;
    min-width:3px;
    cursor:pointer;
    transition:width .24s cubic-bezier(.22,1,.36,1), opacity .15s ease, filter .15s ease;
    overflow:hidden;
   }
   .hf-ed-comp-ruler.has-hover .hf-ed-ruler-seg:not(.is-hl){opacity:.32;}
   .hf-ed-ruler-seg.is-hl{filter:brightness(1.06);}
   .hf-ed-ruler-lbl{
    font-size:.76rem;
    font-weight:750;
    color:#FFFFFF;
    font-variant-numeric:tabular-nums;
    text-shadow:0 1px 2px rgba(15,31,45,.28);
    white-space:nowrap;
    padding:0 4px;
    pointer-events:none;
   }
   .hf-ed-comp-ruler-scale{
    display:flex;
    justify-content:space-between;
    margin-top:6px;
    font-size:.71rem;
    font-weight:600;
    color:var(--ed-muted);
    font-variant-numeric:tabular-nums;
   }
   .hf-ed-ch2-body{min-width:0;}
   .hf-ed-comp-prose{
    margin:0 0 14px;
    font-size:.94rem;
    line-height:1.58;
    color:#243B47;
   }
   .hf-ed-comp-list{
    list-style:none;
    margin:0;
    padding:0;
    display:grid;
    grid-template-columns:repeat(2,minmax(0,1fr));
    gap:2px 24px;
    border-top:1px solid #EDF3F5;
   }
   @media (max-width:720px){
    .hf-ed-comp-list{grid-template-columns:1fr;}
   }
   .hf-ed-comp-row{
    display:flex;
    align-items:center;
    justify-content:space-between;
    gap:12px;
    padding:9px 8px;
    border-bottom:1px solid #EDF3F5;
    border-radius:6px;
    transition:background .15s ease, opacity .15s ease;
    cursor:default;
   }
   .hf-ed-comp-list.has-hover .hf-ed-comp-row:not(.is-hl){opacity:.45;}
   .hf-ed-comp-row.is-hl{background:#F2F8F9;}
   .hf-ed-comp-name{
    display:flex;
    align-items:center;
    gap:10px;
    font-size:.88rem;
    font-weight:600;
    color:var(--ed-ink);
   }
   .hf-ed-comp-dot{
    width:10px;
    height:10px;
    border-radius:50%;
    flex:0 0 10px;
   }
   .hf-ed-comp-vals{
    display:flex;
    align-items:baseline;
    gap:12px;
    white-space:nowrap;
   }
   .hf-ed-comp-money{
    font-size:.83rem;
    color:var(--ed-muted);
    font-weight:500;
    font-variant-numeric:tabular-nums;
   }
   .hf-ed-comp-pct{
    font-size:.9rem;
    font-weight:750;
    color:var(--ed-navy);
    min-width:48px;
    text-align:right;
    font-variant-numeric:tabular-nums;
   }

   /* Capítulo 3: Seguro-Receita + Série Anual Auditável */
   .hf-ed-ch4-seguro{
    display:grid;
    grid-template-columns:minmax(0,1.6fr) minmax(240px,1fr);
    gap:18px 28px;
    align-items:center;
   }
   .hf-ed-seguro-title{
    margin:0 0 8px;
    font-size:1.08rem;
    font-weight:750;
    color:var(--ed-navy);
   }
   .hf-ed-seguro-text{
    margin:0;
    font-size:.9rem;
    line-height:1.56;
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
    font-size:.82rem;
    width:155px;
    background:#FFFFFF;
    color:var(--ed-ink);
   }
   .hf-ano-marco-tag{
    display:inline-block;
    margin-left:6px;
    padding:1px 6px;
    border-radius:999px;
    font-size:.67rem;
    font-weight:700;
    background:var(--ed-teal-soft);
    color:#00695C;
    border:1px solid #B2DFDB;
    vertical-align:middle;
   }

   /* Tooltip flutuante limpo */
   .hf-tooltip{
    position:fixed;
    z-index:120;
    pointer-events:none;
    opacity:0;
    transform:translateY(4px);
    transition:opacity .12s ease, transform .12s ease;
    background:var(--ed-navy);
    color:#F3FAFC;
    padding:10px 13px;
    border-radius:10px;
    font-size:.79rem;
    min-width:195px;
    box-shadow:0 12px 28px rgba(15,31,45,.28);
   }
   .hf-tooltip.is-visible{opacity:1;transform:translateY(0);}
   .hf-tooltip-ano{font-weight:750;margin-bottom:5px;color:#89E0D4;font-size:.82rem;}
   .hf-tooltip-row{display:flex;justify-content:space-between;gap:14px;margin:2px 0;}
   .hf-tooltip-row span{color:#B8CDD8;}
   .hf-tooltip-diff{margin-top:6px;padding-top:5px;border-top:1px solid rgba(255,255,255,.14);font-weight:700;color:#6EE7B7;}
   .hf-tooltip-diff.is-loss{color:#FDA4AF;}


   /* === Capítulo 4 · Comparação entre Municípios (integrado à aba Projeção) === */
   .cmp-section{margin-top:18px;}
   .cmp-head-row{
    display:flex;
    flex-wrap:wrap;
    align-items:flex-start;
    justify-content:space-between;
    gap:10px 16px;
    margin-bottom:14px;
   }
   .cmp-title{
    margin:0;
    font-size:1.12rem;
    font-weight:750;
    color:var(--ed-navy);
   }
   .cmp-cenario-badge{
    display:inline-flex;
    align-items:center;
    gap:6px;
    padding:5px 11px;
    border-radius:999px;
    font-size:.76rem;
    font-weight:700;
    border:1px solid #B7DDD7;
    background:var(--ed-teal-soft);
    color:#005F56;
    white-space:nowrap;
   }
   .cmp-cenario-badge.is-proj{
    background:#EEF4F9;
    border-color:#C3D6E6;
    color:#194466;
   }
   .cmp-controls-bar{
    display:flex;
    flex-wrap:wrap;
    align-items:flex-end;
    justify-content:space-between;
    gap:12px 18px;
    padding:0 0 12px;
    border:0;
    border-bottom:1px solid #EDF1F4;
    border-radius:0;
    background:transparent;
    margin-bottom:12px;
   }
   .cmp-controls-bar .adicionar-comparacao{gap:8px;flex:1 1 320px;}
   .cmp-controls-bar .campo-busca-nacional{width:min(100%,24rem);}
   .cmp-controls-bar .campo-busca-nacional label{
    font-size:.76rem;
    font-weight:700;
    color:var(--ed-muted);
    text-transform:uppercase;
    letter-spacing:.03em;
   }
   .cmp-controls-bar input{
    min-height:36px;
    padding:6px 10px;
    border-radius:8px;
    border:1px solid var(--ed-border-strong);
    background:#FFFFFF;
    color:var(--ed-ink);
    font-size:.86rem;
   }
   .cmp-sugestoes-wrap{
    display:flex;
    flex-wrap:wrap;
    align-items:center;
    gap:6px 8px;
   }
   .cmp-sug-lbl{
    font-size:.76rem;
    font-weight:650;
    color:var(--ed-muted);
   }
   .cmp-sugestoes{display:flex;flex-wrap:wrap;gap:6px;}
   .cmp-chip-btn{
    padding:5px 10px;
    border-radius:999px;
    border:1px solid var(--ed-border-strong);
    background:#FFFFFF;
    color:var(--ed-navy);
    font-size:.77rem;
    font-weight:650;
    cursor:pointer;
    transition:all .14s ease;
   }
   .cmp-chip-btn:hover:not(:disabled){
    border-color:var(--ed-teal);
    background:var(--ed-teal-soft);
    color:#005F56;
   }
   .cmp-chip-btn:disabled{opacity:.45;cursor:not-allowed;}
   #hfEdCh4Comparar .grupo-comparado{margin:8px 0 6px;}
   #hfEdCh4Comparar #cidadesComparar li{
    border-radius:999px;
    padding:4px 10px;
    font-size:.81rem;
    font-weight:650;
    color:var(--ed-navy);
    background:#FFFFFF;
    border:1px solid var(--ed-border-strong);
   }
   #hfEdCh4Comparar #cidadesComparar li.is-header-city{
    background:var(--ed-teal-soft);
    border-color:#9FD5CE;
   }
   .cmp-pin-tag{
    font-size:.67rem;
    font-weight:750;
    text-transform:uppercase;
    letter-spacing:.03em;
    padding:1px 6px;
    border-radius:999px;
    background:#FFFFFF;
    color:#00695C;
    border:1px solid #B2DFDB;
   }
   .cmp-insight{
    margin:10px 0 14px;
    padding:10px 14px;
    border-radius:10px;
    background:#F4F9F8;
    border-left:3.5px solid var(--ed-teal);
    font-size:.86rem;
    line-height:1.48;
    color:var(--ed-ink);
   }
   .cmp-insight .is-gain{color:var(--ed-gain);font-weight:750;}
   .cmp-insight .is-loss{color:#B84A27;font-weight:750;}
   .cmp-main-grid{
    display:grid;
    grid-template-columns:minmax(0,1.75fr) minmax(270px,1fr);
    gap:16px 20px;
    align-items:start;
    margin-top:10px;
   }
   .cmp-chart-panel{
    border:0;
    border-radius:0;
    background:transparent;
    padding:4px 0;
    min-width:0;
   }
   .cmp-side-panel{
    border:0;
    border-left:1px solid #EDF1F4;
    border-radius:0;
    background:transparent;
    padding:4px 0 4px 18px;
    min-width:0;
   }
   .cmp-chart-top{
    display:flex;
    flex-wrap:wrap;
    align-items:center;
    justify-content:flex-start;
    gap:10px 14px;
    margin-bottom:10px;
   }
   .cmp-subhead{
    display:block;
    font-size:.93rem;
    font-weight:750;
    color:var(--ed-navy);
   }
   .cmp-chart-sub,.cmp-table-sub{
    display:block;
    font-size:.77rem;
    color:var(--ed-muted);
    margin-top:2px;
   }
   .cmp-svg-wrap{position:relative;width:100%;}
   #hfEdCh4Comparar #graficoComparar{
    width:100%;
    height:350px;
    display:block;
    cursor:crosshair;
   }
   .cmp-tooltip{
    position:absolute;
    z-index:25;
    pointer-events:none;
    min-width:190px;
    max-width:250px;
    padding:9px 11px;
    border-radius:10px;
    background:rgba(15,31,45,.95);
    color:#F3FAFC;
    font-size:.77rem;
    box-shadow:0 10px 24px rgba(15,31,45,.26);
   }
   .cmp-tooltip-yr{
    display:flex;
    justify-content:space-between;
    gap:10px;
    font-weight:750;
    color:#89E0D4;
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
   .cmp-tooltip-name{display:inline-flex;align-items:center;gap:6px;color:#E2EEF2;}
   .cmp-tooltip-dot{display:inline-block;width:8px;height:8px;border-radius:50%;flex:none;}
   .cmp-tooltip-hint{
    margin-top:6px;
    padding-top:5px;
    border-top:1px solid rgba(255,255,255,.12);
    font-size:.7rem;
    color:#B8CDD8;
   }
   .cmp-horizon-bar{
    margin-top:10px;
    padding-top:10px;
    border-top:1px solid var(--ed-border);
   }
   .cmp-horizon-head{
    display:flex;
    flex-wrap:wrap;
    align-items:center;
    justify-content:space-between;
    gap:8px;
    margin-bottom:7px;
    font-size:.8rem;
    color:var(--ed-muted);
   }
   .cmp-horizon-head strong{color:var(--ed-navy);}
   .cmp-ticks,.cmp-year-jumps{display:flex;flex-wrap:wrap;gap:4px;}
   .cmp-ticks button,.cmp-year-jumps button{
    padding:3px 8px;
    border-radius:999px;
    border:1px solid var(--ed-border-strong);
    background:#F8FAFB;
    color:var(--ed-ink);
    font-size:.73rem;
    font-weight:650;
    cursor:pointer;
    transition:all .14s ease;
   }
   .cmp-ticks button:hover,.cmp-year-jumps button:hover{
    border-color:var(--ed-teal);
    background:var(--ed-teal-soft);
   }
   .cmp-ticks button.is-active,.cmp-year-jumps button.is-active{
    background:#EEF7F6;
    border-color:#9ED5CE;
    color:#00685E;
   }
   .cmp-slider{
    width:100%;
    height:6px;
    border-radius:999px;
    appearance:none;
    background:linear-gradient(to right,var(--ed-teal) 0%,var(--ed-teal) var(--cmp-prog,20%),#DCE6EB var(--cmp-prog,20%),#DCE6EB 100%);
    outline:none;
    cursor:pointer;
   }
   .cmp-slider::-webkit-slider-thumb{
    appearance:none;
    width:16px;
    height:16px;
    border-radius:50%;
    background:#FFFFFF;
    border:2.5px solid var(--ed-teal);
    box-shadow:0 1px 4px rgba(15,31,45,.22);
   }
   .cmp-side-head{
    display:flex;
    flex-direction:column;
    gap:8px;
    margin-bottom:12px;
    padding-bottom:10px;
    border-bottom:1px solid var(--ed-border);
    font-size:.9rem;
    color:var(--ed-navy);
   }
   .cmp-scoreboard{display:flex;flex-direction:column;gap:8px;}
   .cmp-score-card{
    padding:8px 10px;
    border-radius:0 6px 6px 0;
    border:0;
    border-bottom:1px solid #F0F3F5;
    border-left:3px solid var(--cor,var(--ed-teal));
    background:transparent;
    cursor:pointer;
    transition:background .14s ease;
   }
   .cmp-score-card:hover{background:#F1F8F7;border-color:#B5D6D1;border-left-color:var(--cor,var(--ed-teal));}
   .cmp-score-card.is-primary{background:#F3FAF9;}
   .cmp-score-card.is-hl{box-shadow:0 0 0 2px rgba(0,137,123,.25);background:#EDF8F6;}
   .cmp-score-card.is-dim{opacity:.48;}
   .cmp-score-top{
    display:flex;
    justify-content:space-between;
    align-items:center;
    gap:8px;
    margin-bottom:4px;
   }
   .cmp-score-city{font-size:.82rem;font-weight:700;color:var(--ed-navy);}
   .cmp-score-main{
    display:flex;
    justify-content:space-between;
    align-items:baseline;
    gap:8px;
   }
   .cmp-score-val{font-size:1.02rem;font-weight:800;color:var(--ed-navy);font-variant-numeric:tabular-nums;}
   .cmp-score-sub{font-size:.75rem;color:var(--ed-muted);font-variant-numeric:tabular-nums;}
   .cmp-slot-hint{
    padding:9px 11px;
    border-radius:9px;
    border:1px dashed var(--ed-border-strong);
    font-size:.77rem;
    color:var(--ed-muted);
    text-align:center;
   }
   .cmp-pill{
    display:inline-flex;
    align-items:center;
    padding:2px 8px;
    border-radius:999px;
    font-size:.73rem;
    font-weight:750;
    font-variant-numeric:tabular-nums;
    white-space:nowrap;
   }
   .cmp-pill.is-gain{background:#E4F5EE;color:#0F7A54;}
   .cmp-pill.is-loss{background:#FCEEE8;color:#B84A27;}
   .cmp-pill.is-neutral{background:#EDF2F5;color:#526775;}
   .cmp-table-panel{
    margin-top:16px;
    padding-top:14px;
    border-top:1px solid var(--ed-border);
   }
   .cmp-table-head{
    display:flex;
    flex-wrap:wrap;
    align-items:center;
    justify-content:space-between;
    gap:10px 14px;
    margin-bottom:10px;
   }
   .cmp-table-title-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}
   .cmp-ano-badge{
    padding:2px 9px;
    border-radius:999px;
    background:#EEF4F7;
    color:var(--ed-navy);
    font-size:.74rem;
    font-weight:700;
   }
   #btnCmpTodaUf.is-active{
    background:var(--ed-teal);
    border-color:var(--ed-teal);
    color:#FFFFFF;
   }
   .cmp-tbl-wrap{
    overflow:auto;
    border:0;
    border-top:1px solid #E6EAEE;
    border-radius:0;
    background:transparent;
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
    font-size:.78rem;
    font-weight:750;
    padding:9px 10px;
    border-bottom:1px solid var(--ed-border-strong);
    cursor:pointer;
    user-select:none;
    text-align:right;
    white-space:nowrap;
   }
   .cmp-tbl-wrap thead th:first-child{text-align:left;}
   .cmp-tbl-wrap tbody td,.cmp-tbl-wrap tfoot td{
    padding:8px 10px;
    border-bottom:1px solid var(--ed-border);
    font-size:.83rem;
    text-align:right;
    vertical-align:middle;
   }
   .cmp-tbl-wrap tbody td:first-child,.cmp-tbl-wrap tfoot td:first-child{text-align:left;}
   .cmp-tbl-wrap tbody tr[data-cmp-row]{cursor:pointer;}
   .cmp-tbl-wrap tbody tr:hover{background:#F6FAFA;}
   .cmp-tbl-wrap tbody tr.is-hl{background:#E8F6F4;}
   .cmp-tbl-wrap tbody tr.is-header-row{background:#F2FAF8;font-weight:650;}
   .cmp-tbl-wrap tfoot td{
    position:sticky;
    bottom:0;
    background:#F4F8FA;
    font-weight:750;
    border-top:1.5px solid var(--ed-border-strong);
    border-bottom:0;
   }
   .cmp-city-wrap{display:flex;align-items:center;gap:7px;}
   .cmp-rank-num{min-width:1.6em;font-size:.75rem;color:var(--ed-muted);font-weight:650;}
   .cmp-city-meta{display:flex;flex-direction:column;gap:1px;}
   .cmp-city-name{font-weight:650;color:var(--ed-navy);}
   .cmp-city-pop{font-size:.72rem;color:var(--ed-muted);}
   .cmp-bar-cell{display:inline-flex;flex-direction:column;align-items:flex-end;gap:3px;min-width:105px;}
   .cmp-micro-track{width:100px;height:5px;border-radius:999px;background:#EAF0F3;overflow:hidden;}
   .cmp-micro-fill{height:100%;border-radius:999px;}
   .cmp-footnote{display:block;margin-top:8px;font-size:.75rem;color:var(--ed-muted);line-height:1.45;}

   /* Responsividade iPad & Mobile */
   @media (max-width:1080px){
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
    background:#10B981;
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
    font-size:.76rem;
    font-weight:650;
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
    font-size:.88rem;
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
    font-size:.9rem;
   }
   .hf-dest-box code{
    display:block;
    margin-top:7px;
    padding:8px 10px;
    border-radius:7px;
    background:#0F1F2D;
    color:#A7F3D0;
    font-size:.75rem;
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
    font-size:.82rem;
    font-weight:600;
   }
   .hf-dest-status-msg.is-err{
    background:#FDF2F3;
    border-color:#F5C2C7;
    color:#9B2226;
   }
   @media (max-width:640px){
    #projecao{padding:10px 10px 22px;}
    .hf-ed-ctrlbar{padding:12px 14px;}
    .hf-ed-card{padding:16px;}
    .hf-ed-anchors{grid-template-columns:1fr;}
   }
  `;
  const style = document.createElement('style');
  style.id = 'hfEditorialCss';
  style.textContent = css;
  document.head.appendChild(style);
 }

 function initModernizacao(){
  injectStyles();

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

  // === TOPO EDITORIAL COMPACTO (Somente Barra de Controles + Janela Flutuante de Premissas) ===
  if(!document.getElementById('hfEdShellTop')){
   const shell = document.createElement('section');
   shell.id = 'hfEdShellTop';
   shell.className = 'hf-ed-shell-top';
   shell.setAttribute('aria-label', 'Controles da projeção');
   shell.innerHTML = `
    <div class="hf-ed-catbar" role="tablist" aria-label="Categoria de projeção" id="hfEdCatBar">
     <button type="button" role="tab" class="hf-ed-cat-btn is-active" data-hf-cat="base" aria-selected="true">
      <span class="hf-ed-cat-head">
       <span class="hf-ed-cat-num">1</span>
       <strong>Cenário Base (2026)</strong>
      </span>
      <small>Resultados de 2026 aplicados para o futuro · Part. arrecadação e população 2026 · Inflação futura e crescimento 0%</small>
     </button>
     <button type="button" role="tab" class="hf-ed-cat-btn" data-hf-cat="projetado" aria-selected="false">
      <span class="hf-ed-cat-head">
       <span class="hf-ed-cat-num">2</span>
       <strong>Cenário Projetado</strong>
      </span>
      <small>Projeção completa com premissas econômicas, alíquotas próprias e demografia dinâmica</small>
     </button>
    </div>
    <div class="hf-ed-ctrlbar">
     <div class="hf-ed-ctrl-left">
      <div class="hf-ed-ctrl-group">
       <span class="hf-ed-ctrl-lbl">Métrica:</span>
       <div class="hf-ed-seg" role="group" aria-label="Unidade monetária" id="hfEdSegMetrica">
        <button type="button" class="hf-ed-seg-btn is-active" data-hf-met="real">Real</button>
        <button type="button" class="hf-ed-seg-btn" data-hf-met="nominal">Nominal</button>
        <button type="button" class="hf-ed-seg-btn" data-hf-met="percapita">Per Capita</button>
       </div>
       <button type="button" class="hf-ed-btn" id="hfEdValoresAnuaisBtn">▤ Valores Anuais</button>
      </div>
     </div>
     <div class="hf-ed-ctrl-right">
      <button type="button" class="hf-ed-reset-link" id="hfEdResetInline" hidden>Restaurar padrão</button>
      <button type="button" class="hf-ed-premissas-btn" id="hfEdPremissasBtn" aria-expanded="false" aria-controls="hfPremissasModal" hidden>
       ⚙ Premissas
       <span class="hf-ed-mod-badge" id="hfEdModBadge" hidden>0</span>
      </button>
     </div>
    </div>`;
   projecao.insertBefore(shell, projecao.firstChild);

   // Assinatura atual das premissas para detectar alterações efetivas em qualquer aba
   const assinaturaPremissasAtual = () => {
    const partes = [
     document.getElementById('modoValores')?.value || '',
     document.getElementById('modoPopulacao')?.value || '',
     document.getElementById('baseDestino')?.value || ''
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
       <h3 id="hfAvisoPremissasTitulo">Premissas alteradas em todo o site</h3>
      </div>
      <p id="hfAvisoPremissasTexto" class="hf-aviso-body">
       As alterações aplicadas nas premissas recalcularam automaticamente os dados, gráficos e indicadores de <strong>todas as abas do site</strong> (Projeção, ISS e ICMS, Transição da Receita, IBS Municipal, Cota-Parte IBS estadual, Seguro Receita, Análise Geográfica, Equilíbrio Fiscal e Metodologia).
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
       <div>
        <h3 id="hfPremissasTitulo">Premissas da Projeção</h3>
        <small>Ajuste taxas e participação no destino — qualquer alteração recalcula automaticamente todas as abas do site.</small>
       </div>
       <button type="button" class="hf-modal-serie-close" id="hfPremissasFecharX" aria-label="Fechar janela de premissas">×</button>
      </div>
      <div class="hf-premissas-body" id="hfPremissasBody"></div>
      <div class="hf-premissas-foot">
       <button type="button" class="hf-ed-btn is-primary" id="hfPremissasAplicarBtn">Aplicar e fechar</button>
      </div>
     </div>`;
    document.body.appendChild(modal);

    const paramsInner = ajustarCenario.querySelector('.parametros');
    const modalBody = document.getElementById('hfPremissasBody');
    if(paramsInner && modalBody) modalBody.appendChild(paramsInner);
    ajustarCenario.classList.add('hf-legacy-hidden');

    let assinaturaAoAbrir = '';
    const setExpandedPremissas = expanded => {
     document.querySelectorAll('#hfEdPremissasBtn, [data-hf-open-premissas]').forEach(btn => {
      btn.setAttribute('aria-expanded', String(expanded));
     });
    };

    const abrirPremissas = () => {
     if(window.hfProjState?.categoria !== 'projetado'){
      window.hfProjApi?.setCategoria?.('projetado');
     }
     window.hfProjApi?.sincronizarUiDestino?.();
     syncSlidersFromInputs();
     assinaturaAoAbrir = assinaturaPremissasAtual();
     modal.classList.add('open');
     setExpandedPremissas(true);
    };

    const fecharPremissas = (forcarFechar = false) => {
     const aplicadoOk = window.hfProjApi?.aplicarPremissas?.();
     if(!forcarFechar && aplicadoOk === false) return;
     const mudou = assinaturaAoAbrir !== '' && assinaturaPremissasAtual() !== assinaturaAoAbrir;
     assinaturaAoAbrir = '';
     modal.classList.remove('open');
     setExpandedPremissas(false);
     if(mudou) mostrarAvisoAlteracaoGlobal();
    };

    window.hfAbrirPremissasModal = abrirPremissas;
    document.getElementById('hfEdPremissasBtn')?.addEventListener('click', abrirPremissas);
    document.getElementById('hfPremissasFecharX').addEventListener('click', () => fecharPremissas(true));
    document.getElementById('hfPremissasAplicarBtn').addEventListener('click', () => fecharPremissas(false));
    modal.addEventListener('click', e => {
     if(e.target === modal) fecharPremissas(true);
    });
    document.addEventListener('keydown', e => {
     if(e.key === 'Escape' && modal.classList.contains('open')) fecharPremissas(true);
    });
   }

   // Delegação global para todos os seletores de Cenário Base / Projetado e botões Premissas das demais abas
   if(!document.body.dataset.hfTabCenarioBound){
    document.body.dataset.hfTabCenarioBound = '1';
    document.addEventListener('click', e => {
     const btnCat = e.target.closest('[data-hf-cat-btn]');
     if(btnCat){
      const cat = btnCat.dataset.hfCatBtn;
      if(cat === 'base' || cat === 'projetado'){
       window.hfProjApi?.setCategoria?.(cat);
       if(cat === 'projetado') syncSlidersFromInputs();
      }
      return;
     }
     const btnPremTab = e.target.closest('[data-hf-open-premissas]');
     if(btnPremTab){
      window.hfAbrirPremissasModal?.();
     }
    });
   }

   document.getElementById('hfEdValoresAnuaisBtn').addEventListener('click', () => {
    const tit = document.getElementById('tituloModalSerieAnual');
    if(tit && typeof municipio !== 'undefined'){
     const uf = typeof ufAtiva === 'function' ? ufAtiva() : (municipio.uf || '');
     const catTxt = window.hfProjState?.categoria === 'base' ? 'Cenário Base (2026)' : 'Cenário Projetado';
     tit.textContent = 'Valores Anuais · ' + municipio.nome + (uf ? ' - ' + uf : '') + ' · ' + catTxt;
    }
    window.abrirModal?.('modalSerieAnual');
   });
   document.getElementById('hfEdResetInline').addEventListener('click', () => {
    const antes = assinaturaPremissasAtual();
    document.getElementById('reset')?.click();
    syncSlidersFromInputs();
    if(assinaturaPremissasAtual() !== antes) mostrarAvisoAlteracaoGlobal();
   });
   document.getElementById('hfEdSegMetrica').addEventListener('click', e => {
    const btn = e.target.closest('[data-hf-met]');
    if(btn) window.hfProjApi?.setMetrica?.(btn.dataset.hfMet);
   });
   document.getElementById('hfEdCatBar').addEventListener('click', e => {
    const btn = e.target.closest('[data-hf-cat]');
    if(!btn) return;
    window.hfProjApi?.setCategoria?.(btn.dataset.hfCat);
    if(btn.dataset.hfCat === 'projetado') syncSlidersFromInputs();
   });

  }

  // === CAPÍTULO 1 · O VEREDITO DA TRANSIÇÃO ===
  if(!document.getElementById('hfEdCh1Card')){
   const ch1 = document.createElement('section');
   ch1.id = 'hfEdCh1Card';
   ch1.className = 'hf-ed-card';
   ch1.setAttribute('aria-label', 'O Veredito da Transição');
   ch1.innerHTML = `
    <div class="hf-ed-ch1">
     <div class="hf-ed-ch1-text">
      <div>
       <p class="hf-ed-eyebrow">1. O Veredito da Transição</p>
       <h3 class="hf-ed-headline" id="hfEdHeadline">Calculando projeção fiscal…</h3>
       <p class="hf-ed-prose" id="hfEdParagrafo1"></p>
       <p class="hf-ed-prose" id="hfEdParagrafo2"></p>
      </div>
      <div class="hf-ed-anchors">
       <div class="hf-ed-anchor">
        <strong id="hfEdAnchorSaldo">—</strong>
        <span id="hfEdAnchorSaldoLbl">Saldo acumulado (2028–2033)</span>
       </div>
       <div class="hf-ed-anchor">
        <strong id="hfEdAnchorRec33">—</strong>
        <span id="hfEdAnchorRec33Lbl">Receita prevista em 2033</span>
       </div>
      </div>
     </div>
     <div class="hf-ed-ch1-chart">
      <div class="hf-ed-chart-head">
       <span class="hf-ed-chart-title">Horizonte Fiscal - Impostos sobre Consumo</span>
       <div class="hf-ed-chart-tools">
        <div class="hf-ed-hor-seg" role="group" aria-label="Recorte temporal" id="hfEdHorSeg">
         <button type="button" class="hf-ed-hor-btn is-active" data-hf-hor="mandato">2019–33</button>
         <button type="button" class="hf-ed-hor-btn" data-hf-hor="medio">2019–50</button>
         <button type="button" class="hf-ed-hor-btn" data-hf-hor="longo">2019–2100</button>
        </div>
       </div>
      </div>
      <div class="hf-ed-svg-slot" id="hfEdSvgSlot"></div>
      <div class="hf-ed-series-direct" aria-label="Selecionar séries exibidas no gráfico">
       <div class="hf-ed-series-col">
        <span class="hf-ed-series-col-title">Com reforma</span>
        <div id="hfEdSlotComReforma"></div>
       </div>
       <div class="hf-ed-series-col">
        <span class="hf-ed-series-col-title">Sem reforma</span>
        <div id="hfEdSlotSemReforma"></div>
       </div>
      </div>
      <div id="hfEdHiddenMetaSlot" hidden aria-hidden="true"></div>
     </div>
    </div>`;

   const shell = document.getElementById('hfEdShellTop');
   shell.insertAdjacentElement('afterend', ch1);

   // Move o SVG real e posiciona as caixas de seleção diretamente em 2 colunas
   const svgSlot = document.getElementById('hfEdSvgSlot');
   if(svgGraf && svgSlot) svgSlot.appendChild(svgGraf);

   const slotCom = document.getElementById('hfEdSlotComReforma');
   const slotSem = document.getElementById('hfEdSlotSemReforma');
   const slotHidden = document.getElementById('hfEdHiddenMetaSlot');
   const elSeriesCom = document.getElementById('seriesGrafico');
   const elSeriesSem = document.getElementById('seriesComparacao');
   if(slotCom && elSeriesCom) slotCom.appendChild(elSeriesCom);
   if(slotSem && elSeriesSem) slotSem.appendChild(elSeriesSem);
   if(slotHidden){
    ['resumoAnoGrafico','valoresGrafico','projLegenda'].forEach(id => {
     const node = document.getElementById(id);
     if(node) slotHidden.appendChild(node);
    });
   }

   // Oculta o wrapper legado .proj-fig agora que o SVG e séries foram promovidos
   if(projFig) projFig.classList.add('hf-legacy-hidden');

   document.getElementById('hfEdHorSeg').addEventListener('click', e => {
    const btn = e.target.closest('[data-hf-hor]');
    if(btn) window.hfProjApi?.setHorizonte?.(btn.dataset.hfHor);
   });
  }

  // === CAPÍTULO 2 · COMO O MOTOR TRIBUTÁRIO MUDA (Slider Dinâmico 2019–2100) ===
  let anoCompSelecionado = 2033;

  if(!document.getElementById('hfEdCh2Card')){
   const ch2 = document.createElement('section');
   ch2.id = 'hfEdCh2Card';
   ch2.className = 'hf-ed-card';
   ch2.setAttribute('aria-label', 'Como o Motor Tributário Muda');
   ch2.innerHTML = `
    <div class="hf-ed-ch2-head">
     <p class="hf-ed-eyebrow">2. Como o Motor Tributário Muda</p>
     <button type="button" class="hf-ed-info-btn" id="hfEdCompExplainBtn" aria-haspopup="dialog" aria-controls="hfCompExplainModal">ⓘ Por que o % do Fundo difere da regra nacional?</button>
    </div>
    <div class="hf-ed-comp-slider-box">
     <div class="hf-ed-comp-thumb-track">
      <strong id="hfEdCompAnoVal" aria-live="polite">2033</strong>
     </div>
     <input id="hfEdCompSlider" type="range" min="2019" max="2100" step="1" value="2033" aria-label="Selecionar ano entre 2019 e 2100 para composição da receita">
     <div class="hf-ed-comp-ticks" id="hfEdCompTicks" role="group" aria-label="Atalhos de anos-marco">
      <button type="button" data-comp-ano="2019" style="--tick-ratio:0">2019</button>
      <button type="button" data-comp-ano="2029" style="--tick-ratio:0.123457">2029</button>
      <button type="button" data-comp-ano="2033" style="--tick-ratio:0.172840" class="is-active">2033</button>
      <button type="button" data-comp-ano="2050" style="--tick-ratio:0.382716">2050</button>
      <button type="button" data-comp-ano="2078" style="--tick-ratio:0.728395">2078</button>
      <button type="button" data-comp-ano="2100" style="--tick-ratio:1">2100</button>
     </div>
    </div>
    <div class="hf-ed-comp-ruler-box">
     <div id="hfEdCompRuler" class="hf-ed-comp-ruler" role="img" aria-label="Composição percentual da receita no ano"></div>
     <div class="hf-ed-comp-ruler-scale" aria-hidden="true">
      <span>0%</span><span>25%</span><span>50%</span><span>75%</span><span>100%</span>
     </div>
    </div>
    <div class="hf-ed-ch2-body">
     <ul class="hf-ed-comp-list" id="hfEdCompList"></ul>
    </div>`;

   document.getElementById('hfEdCh1Card').insertAdjacentElement('afterend', ch2);

   const compSlider = document.getElementById('hfEdCompSlider');
   compSlider.addEventListener('input', () => {
    anoCompSelecionado = Number(compSlider.value);
    renderizarCapitulo2();
   });
   document.getElementById('hfEdCompTicks').addEventListener('click', e => {
    const btn = e.target.closest('[data-comp-ano]');
    if(!btn) return;
    anoCompSelecionado = Number(btn.dataset.compAno);
    renderizarCapitulo2();
   });

   // Destaque cruzado Régua <-> Lista
   const ruler = document.getElementById('hfEdCompRuler');
   const list = document.getElementById('hfEdCompList');
   const destacar = idx => {
    const ativo = idx !== null && idx !== undefined;
    ruler.classList.toggle('has-hover', ativo);
    list.classList.toggle('has-hover', ativo);
    ruler.querySelectorAll('.hf-ed-ruler-seg').forEach((s, i) => s.classList.toggle('is-hl', ativo && i === idx));
    list.querySelectorAll('.hf-ed-comp-row').forEach((r, i) => r.classList.toggle('is-hl', ativo && i === idx));
   };
   ruler.addEventListener('pointerover', e => {
    const seg = e.target.closest('.hf-ed-ruler-seg');
    if(seg) destacar(Number(seg.dataset.idx));
   });
   ruler.addEventListener('pointerleave', () => destacar(null));
   list.addEventListener('pointerover', e => {
    const row = e.target.closest('.hf-ed-comp-row');
    if(row) destacar(Number(row.dataset.idx));
   });
   list.addEventListener('pointerleave', () => destacar(null));

   // Modal explicativo: Regra legal (90% nacional) vs. fatia do Fundo de Transição no município
   if(!document.getElementById('hfCompExplainModal')){
    const expModal = document.createElement('div');
    expModal.id = 'hfCompExplainModal';
    expModal.className = 'modal-backdrop';
    expModal.setAttribute('role', 'dialog');
    expModal.setAttribute('aria-modal', 'true');
    expModal.setAttribute('aria-labelledby', 'hfCompExplainTitulo');
    expModal.innerHTML = `
     <div class="modal-card hf-explain-card">
      <div class="hf-premissas-head">
       <div>
        <h3 id="hfCompExplainTitulo">Por que o Fundo de Transição pode superar ou ficar abaixo de 90% em 2033?</h3>
        <small>Regra legal no bolo nacional (LC 227/2026) vs. composição efetiva no caixa municipal</small>
       </div>
       <button type="button" class="hf-modal-serie-close" id="hfCompExplainFecharX" aria-label="Fechar explicação">×</button>
      </div>
      <div class="hf-explain-body">
       <p>Os <strong>90%</strong> definidos na legislação (LC 227/2026) — que recuam 2 pontos percentuais ao ano até 2077 — aplicam-se à <strong>arrecadação nacional total do IBS</strong>, e não à receita individual de cada município. No caixa de um município específico, a fatia do Fundo de Transição em 2033 pode ficar acima ou abaixo de 90% por dois motivos combinados:</p>

       <h4>1. Diferença entre o peso histórico e o peso no destino (efeito principal)</h4>
       <p>Em 2033, ISS e ICMS são extintos e a arrecadação nacional do IBS é fatiada da seguinte forma:</p>
       <ul>
        <li><strong>90,0%</strong> → Fundo de Transição (rateado pela participação <strong>histórica</strong> de 2019–2026);</li>
        <li><strong>0,5%</strong> → Reserva do Seguro-Receita (5% sobre o saldo de 10%);</li>
        <li><strong>9,5%</strong> → IBS no destino (rateado pelo consumo no <strong>destino</strong> + cota-parte estadual de 25%).</li>
       </ul>
       <p>Quando um município tem arrecadação histórica (baseada na origem) maior do que sua participação estimada no destino — perfil típico de polos industriais, portuários ou exportadores de serviços —, a parcela de destino encolhe em relação à média nacional, enquanto a parcela do Fundo de Transição permanece ancorada no histórico. Como o total municipal (denominador) fica menor, o peso relativo do Fundo sobe:</p>
       <div class="hf-explain-formula">Peso do Fundo = (90% × w_hist) / (90% × w_hist + 9,5% × w_dest)<br><br>Exemplo (sem Seguro-Receita): se o peso no destino equivaler a 60% do peso histórico:<br>90 / (90 + 9,5 × 0,60) = 90 / 95,7 ≈ <strong>94,0%</strong></div>

       <h4>2. Retenção de 0,5% para o Seguro-Receita (efeito secundário)</h4>
       <p>Mesmo em um município totalmente neutro (peso no destino igual ao peso histórico) que não receba repasse do Seguro-Receita em 2033, os 0,5% separados para a fila nacional saem dos 10% restantes — deixando <strong>9,5%</strong> para o destino. Só por essa regra, o Fundo já responde por:</p>
       <div class="hf-explain-formula">90 / (90 + 9,5) ≈ <strong>90,5%</strong></div>

       <h4>E nos municípios ganhadores?</h4>
       <p>Quando o município ganha na migração para o destino (peso no destino maior que o histórico), ocorre o inverso: a parcela do IBS no destino cresce acima da média e o Fundo de Transição passa a representar <strong>menos</strong> de 90% da receita municipal em 2033 (por exemplo, cerca de <strong>86,3%</strong> se o peso no destino for 50% maior que o histórico).</p>

       <div class="hf-explain-callout">
        <strong>Em resumo:</strong> o motor tributário aplica fielmente a alíquota legal de 90% sobre o bolo nacional em 2033 (e sua escada anual até 2077). O percentual exibido na régua reflete o grau de dependência de cada município em relação ao amortecedor histórico naquele ano.
       </div>
      </div>
      <div class="hf-premissas-foot">
       <button type="button" class="hf-ed-btn is-primary" id="hfCompExplainFecharBtn">Entendi</button>
      </div>
     </div>`;
    document.body.appendChild(expModal);

    const abrirExp = () => expModal.classList.add('open');
    const fecharExp = () => expModal.classList.remove('open');

    document.getElementById('hfEdCompExplainBtn')?.addEventListener('click', abrirExp);
    document.getElementById('hfCompExplainFecharX')?.addEventListener('click', fecharExp);
    document.getElementById('hfCompExplainFecharBtn')?.addEventListener('click', fecharExp);
    expModal.addEventListener('click', e => {
     if(e.target === expModal) fecharExp();
    });
    document.addEventListener('keydown', e => {
     if(e.key === 'Escape' && expModal.classList.contains('open')) fecharExp();
    });
   }
  }

  function renderizarCapitulo2(compForcada){
   const comp = compForcada || window.hfProjApi?.getComposicaoAno?.(anoCompSelecionado);
   if(!comp) return;
   anoCompSelecionado = comp.ano;

   const slider = document.getElementById('hfEdCompSlider');
   const anoValEl = document.getElementById('hfEdCompAnoVal');
   const ratio = Math.max(0, Math.min(1, (anoCompSelecionado - 2019) / (2100 - 2019)));
   if(slider){
    slider.value = String(anoCompSelecionado);
    slider.style.setProperty('--comp-prog', (ratio * 100).toFixed(2) + '%');
   }
   if(anoValEl){
    anoValEl.textContent = String(anoCompSelecionado);
    anoValEl.style.setProperty('--comp-ratio', ratio.toFixed(6));
    anoValEl.classList.toggle('is-edge-left', ratio <= 0.025);
    anoValEl.classList.toggle('is-edge-right', ratio >= 0.975);
   }
   document.querySelectorAll('#hfEdCompTicks [data-comp-ano]').forEach(b => {
    b.classList.toggle('is-active', Number(b.dataset.compAno) === anoCompSelecionado);
   });

   const ruler = document.getElementById('hfEdCompRuler');
   const list = document.getElementById('hfEdCompList');
   const itens = (comp.itens || []).filter(it => it.share > 0);
   const fmtPctBR = v => v.toFixed(1).replace('.', ',') + '%';

   if(ruler){
    ruler.setAttribute('aria-label', `Composição percentual da receita em ${comp.ano}`);
    ruler.innerHTML = itens.length
     ? itens.map((it, idx) => {
       const pctVal = it.share * 100;
       const lbl = pctVal >= 6 ? `<span class="hf-ed-ruler-lbl">${Math.round(pctVal)}%</span>` : '';
       return `<div class="hf-ed-ruler-seg" data-idx="${idx}" style="width:${pctVal.toFixed(4)}%;background:${it.cor}" title="${it.nome}: ${it.valFmt} (${fmtPctBR(pctVal)})">${lbl}</div>`;
      }).join('')
     : '';
   }
   if(list){
    list.innerHTML = itens.length
     ? itens.map((it, idx) => `
       <li class="hf-ed-comp-row" data-idx="${idx}">
        <span class="hf-ed-comp-name"><i class="hf-ed-comp-dot" style="background:${it.cor}"></i>${it.nome}</span>
        <span class="hf-ed-comp-vals">
         <span class="hf-ed-comp-money">${it.valFmt}</span>
         <span class="hf-ed-comp-pct">${fmtPctBR(it.share * 100)}</span>
        </span>
       </li>`).join('')
     : '<li class="hf-ed-comp-row"><span class="hf-ed-comp-name">Composição indisponível para este ano.</span></li>';
   }
  }

  // (O painel #hfExplorador2100 permanece na aba #demografia conforme solicitado.)

  // === CAPÍTULO 3 · REDE DE PROTEÇÃO (SEGURO-RECEITA) ===
  if(!document.getElementById('hfEdCh4Seguro')){
   const ch4Seg = document.createElement('section');
   ch4Seg.id = 'hfEdCh4Seguro';
   ch4Seg.className = 'hf-ed-card';
   ch4Seg.setAttribute('aria-label', 'Rede de Proteção e Seguro-Receita');
   ch4Seg.innerHTML = `
    <p class="hf-ed-eyebrow">3. Rede de Proteção (Seguro-Receita)</p>
    <div class="hf-ed-ch4-seguro">
     <div>
      <h3 class="hf-ed-seguro-title" id="hfEdSeguroTitle">Verificando acionamento do Seguro-Receita…</h3>
      <p class="hf-ed-seguro-text" id="hfEdSeguroText"></p>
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
   document.getElementById('hfEdCh2Card').insertAdjacentElement('afterend', ch4Seg);
   const cmpSec = document.getElementById('hfEdCh4Comparar');
   if(cmpSec) ch4Seg.insertAdjacentElement('afterend', cmpSec);
   document.getElementById('hfEdIrFilaBtn').addEventListener('click', () => {
    const btnFila = document.getElementById('verPosicaoFila');
    if(btnFila && !btnFila.disabled) btnFila.click();
    else document.querySelector('[data-pane="fila"]')?.click();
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

   let raf = 0;
   svgGraf.addEventListener('pointermove', e => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
     const ano = document.getElementById('projAno')?.value;
     const com = document.getElementById('projCom')?.textContent?.trim();
     const sem = document.getElementById('projSem')?.textContent?.trim();
     const pctEl = document.getElementById('projPercentual');
     const mont = document.getElementById('projMontante')?.textContent?.trim();
     if(!ano || !com) return;

     const anoNum = Number(ano);
     const isLoss = pctEl?.dataset?.sinal === 'queda';
     if(anoNum <= 2026){
      const sit = anoNum <= 2025 ? 'Realizado' : 'Base 2026';
      tip.innerHTML = `
       <div class="hf-tooltip-ano">Ano ${ano} · ${sit}</div>
       <div class="hf-tooltip-row"><span>ISS + Cota ICMS</span><b>${com}</b></div>`;
     }else{
      tip.innerHTML = `
       <div class="hf-tooltip-ano">Ano ${ano}</div>
       <div class="hf-tooltip-row"><span>Com reforma</span><b>${com}</b></div>
       <div class="hf-tooltip-row"><span>Sem reforma</span><b>${sem}</b></div>
       <div class="hf-tooltip-diff ${isLoss ? 'is-loss' : ''}">${pctEl?.textContent?.trim() || ''} (${mont || ''})</div>`;
     }
     tip.classList.add('is-visible');

     const pad = 16, rect = tip.getBoundingClientRect();
     let left = e.clientX + pad, top = e.clientY - rect.height - 12;
     if(left + rect.width > window.innerWidth - 10) left = e.clientX - rect.width - pad;
     if(top < 10) top = e.clientY + pad;
     tip.style.left = left + 'px';
     tip.style.top = top + 'px';
    });
   });
   svgGraf.addEventListener('pointerleave', () => tip.classList.remove('is-visible'));
  }

  // === SLIDERS NO MODAL DE PREMISSAS (excluindo variacaoMunicipal e variacaoEstadual) ===
  const paramsBox = document.querySelector('#hfPremissasBody .parametros') || document.querySelector('#ajustarCenario .parametros');
  const slidersMap = new Map();
  const parseNum = v => parseFloat(String(v).replace(',', '.'));
  const fmtBR = (n, dec) => Number(n).toFixed(dec).replace('.', ',');
  const aplicarCenarioViaEnter = inp => {
   inp.dispatchEvent(new KeyboardEvent('keydown', {key:'Enter', bubbles:true, cancelable:true}));
  };
  function syncSlidersFromInputs(){
   setTimeout(() => {
    slidersMap.forEach(({inp, rng}) => {
     const v = parseNum(inp.value);
     if(!isNaN(v)) rng.value = v;
     rng.disabled = inp.disabled;
    });
   }, 40);
  }

  if(paramsBox && !paramsBox.dataset.hfSlidersInit){
   paramsBox.dataset.hfSlidersInit = '1';
   const configSliders = {
    ipca: {min:0, max:12, step:0.1},
    receitaNacional: {min:0, max:7, step:0.05},
    iss: {min:-10, max:10, step:0.1},
    icms: {min:-10, max:10, step:0.1},
    participacao: {min:70, max:130, step:0.5}
   };
   let debounceTimer = 0;
   paramsBox.querySelectorAll('input[data-param]').forEach(inp => {
    const key = inp.dataset.param;
    const cfg = configSliders[key];
    if(!cfg) return;
    const parentRow = inp.closest('.entrada-cenario');
    if(!parentRow || parentRow.hidden) return;
    const dec = key === 'receitaNacional' ? 2 : 1;
    const wrap = document.createElement('div');
    wrap.className = 'hf-slider-wrap';
    const rng = document.createElement('input');
    rng.type = 'range';
    rng.min = cfg.min; rng.max = cfg.max; rng.step = cfg.step;
    rng.value = isNaN(parseNum(inp.value)) ? 0 : parseNum(inp.value);
    rng.disabled = inp.disabled;
    rng.setAttribute('aria-label', `Ajuste deslizante de ${key}`);
    wrap.appendChild(rng);
    parentRow.parentNode.insertBefore(wrap, parentRow.nextSibling);
    slidersMap.set(key, {inp, rng, dec});

    rng.addEventListener('input', () => {
     inp.value = fmtBR(rng.value, dec);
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
   document.getElementById('modoValores')?.addEventListener('change', syncSlidersFromInputs);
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

   document.querySelectorAll('#hfEdCatBar [data-hf-cat]').forEach(b => {
    const ativo = b.dataset.hfCat === (st.categoria || 'base');
    b.classList.toggle('is-active', ativo);
    b.setAttribute('aria-selected', String(ativo));
   });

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

   const btnNominal = document.querySelector('#hfEdSegMetrica [data-hf-met="nominal"]');
   if(btnNominal){
    btnNominal.disabled = false;
    btnNominal.title = ehBase ? 'Diferencia os valores históricos de 2019 a 2026 (nominais vs. reais), mantendo inflação futura de 0% após 2026' : '';
   }

   document.querySelectorAll('#hfEdHorSeg [data-hf-hor]').forEach(b => {
    b.classList.toggle('is-active', b.dataset.hfHor === st.horizonteModo);
   });
   document.querySelectorAll('#hfEdSegMetrica [data-hf-met]').forEach(b => {
    b.classList.toggle('is-active', b.dataset.hfMet === st.metrica);
   });
   const alterados = snap.alterados ?? 0;
   const badge = document.getElementById('hfEdModBadge');
   const resetLink = document.getElementById('hfEdResetInline');
   if(badge){ badge.hidden = ehBase || alterados === 0; badge.textContent = String(alterados); }
   if(resetLink) resetLink.hidden = ehBase || alterados === 0;
   document.querySelectorAll('[data-hf-mod-badge]').forEach(b => {
    b.hidden = ehBase || alterados === 0;
    b.textContent = String(alterados);
   });

   // Capítulo 1: Manchete, 2 parágrafos e 2 âncoras sincronizados com o horizonte selecionado
   const diag = snap.diagnostico;
   if(diag){
    const hl = document.getElementById('hfEdHeadline');
    const p1 = document.getElementById('hfEdParagrafo1');
    const p2 = document.getElementById('hfEdParagrafo2');
    const aSaldo = document.getElementById('hfEdAnchorSaldo');
    const aSaldoLbl = document.getElementById('hfEdAnchorSaldoLbl');
    const aRec = document.getElementById('hfEdAnchorRec33');
    const aRecLbl = document.getElementById('hfEdAnchorRec33Lbl');
    if(hl) hl.innerHTML = diag.mancheteHtml;
    if(p1) p1.textContent = diag.paragrafo1;
    if(p2) p2.textContent = diag.paragrafo2;
    if(aSaldo){
     aSaldo.textContent = diag.saldoStr;
     const lim = st.metrica === 'percapita' ? 1 : 0.05;
     aSaldo.classList.toggle('is-gain', diag.saldoAcum > lim);
     aSaldo.classList.toggle('is-loss', diag.saldoAcum < -lim);
    }
    if(aSaldoLbl) aSaldoLbl.textContent = `Saldo acumulado (${diag.ini}–${diag.fim})`;
    if(aRec) aRec.textContent = diag.recFimStr || diag.rec33Str;
    if(aRecLbl) aRecLbl.textContent = `Receita prevista em ${diag.fim}`;
   }

   // Capítulo 2: Composição sincronizada com slider 2024–2100
   renderizarCapitulo2();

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
   atualizarRazaoAmigavel();
   window.hfProjApi?.atualizarComparador?.();
  });
  window.addEventListener('hf:pesos-consumo-disponivel', () => {
   atualizarPainelEditorial();
  });
  window.addEventListener('hf:seguro-atualizado', e => {
   atualizarSeguroEditorial(e.detail);
   atualizarRazaoAmigavel();
  });
  window.addEventListener('hf:demografia-atualizada', e => {
   const d = e.detail;
   if(!d) return;
   const t = document.getElementById('hfEdDemoTitle');
   const p = document.getElementById('hfEdDemoText');
   if(t) t.textContent = d.demoTitulo;
   if(p) p.textContent = d.demoTexto;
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
