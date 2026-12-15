/* ============================================================================
 * OBSERVATÓRIO IBS · THEME & PALETA CANÔNICA (16 CORES · SEM CINZAS · v114)
 * Fonte única de verdade cromática para gráficos SVG, mapas e geração de PDF.
 * ============================================================================ */
(function(){
 const c = Object.freeze({
  indigo:      '#0C1530', // Títulos, Valores & KPIs, linha Com Reforma
  espresso:    '#2B1D12', // Texto corrido & Tabelas
  sepia:       '#5E4B3C', // Eixos, Legendas, Notas & linha Sem Reforma
  sand:        '#E3D5BE', // Divisores, Bordas & Grades
  ivory:       '#F9F4EB', // Superfície secundária, controles & faixa Realizado
  white:       '#FFFFFF', // Fundo geral, painéis & cards
  softMint:    '#E2F5EE', // Fundo de ganho / badge positivo
  softPeach:   '#FCECE8', // Fundo de perda / alerta
  emerald:     '#008A5B', // Ganho fiscal / Primário / Fundo de Transição
  emeraldDark: '#00603F', // Hover & Ênfase
  terracotta:  '#D94624', // Queda fiscal / Perda / Seguro-Receita
  amber:       '#D97706', // Alerta / Transição / FUNDEB / Igualitário
  legacyTan:   '#C48B58', // ICMS Histórico
  legacyWheat: '#E6C280', // ISS Histórico
  royalBlue:   '#1D4ED8', // IBS Municipal
  azure:       '#0284C7'  // Cota IBS Estadual
 });

 const series = Object.freeze({
  icms:         c.legacyTan,
  iss:          c.legacyWheat,
  hist:         c.emerald,
  ibsMunicipal: c.royalBlue,
  cotaEstadual: c.azure,
  pay:          c.terracotta,
  bruto:        c.indigo,
  somaSimulada: c.sepia,
  issIntegral:  c.terracotta,
  icmsIntegral: c.azure,
  liquido:      c.emerald,
  fundeb:       c.amber,
  custeio:      c.sepia
 });

 window.HF_THEME = Object.freeze({
  version: '114',
  c,
  series,
  comparador: Object.freeze([c.emerald, c.royalBlue, c.terracotta, c.azure, c.amber]),
  areaOpacity: Object.freeze({
   icms:         [0.42, 0.22],
   iss:          [0.52, 0.26],
   hist:         [0.36, 0.16],
   ibsMunicipal: [0.38, 0.18],
   cotaEstadual: [0.34, 0.16],
   pay:          [0.52, 0.24]
  }),
  diagnostico: Object.freeze({
   ganho:     [c.softMint, c.emerald, c.emeraldDark],
   perda:     [c.legacyWheat, c.amber, c.terracotta],
   igual:     c.ivory,
   semBase:   c.sepia,
   semDados:  c.white,
   df:        c.royalBlue,
   perCapita: [c.ivory, c.legacyWheat, c.azure, c.royalBlue, c.indigo]
  }),
  svg: Object.freeze({
   grid:      c.sand,
   axis:      c.sepia,
   axisText:  c.sepia,
   titleText: c.indigo,
   bodyText:  c.espresso,
   band:      c.ivory,
   hoverBand: c.softMint,
   tooltipBg: 'rgba(12, 21, 48, 0.94)'
  })
 });
})();
