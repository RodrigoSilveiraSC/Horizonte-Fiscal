/* ============================================================================
 * OBSERVATÓRIO IBS · THEME & PALETA CANÔNICA (VERDE PETRÓLEO & IDENTIDADE BRASIL · v116)
 * Fonte única de verdade cromática para gráficos SVG, mapas e geração de PDF.
 * Fundo branco puro (#FFFFFF) + cores minerais invariáveis para as 5 maiores receitas.
 * ============================================================================ */
(function(){
  const c = Object.freeze({
    // Estrutura e Neutros (Fundo Branco Puro)
    indigo: '#0F2942',      // Azul Marinho Corporativo · Títulos, KPIs, Com Reforma, Município foco
    espresso: '#243947',    // Grafite Marinho · Texto de dados & tabelas em gráficos
    sepia: '#5E6E82',       // Cinza Chumbo · Eixos, Legendas, Notas & linha Sem Reforma
    sand: '#DCE4EB',        // Cinza Mineral · Divisores, Bordas & Grades
    ivory: '#F8FAFC',       // Cinza Gelo · Superfície secundária & faixa Realizado/Projeção
    white: '#FFFFFF',       // Branco Puro · Fundo geral, painéis & cards

    // Semântica de Resultados (Ganho / Perda / Seguro-Receita / FUNDEB)
    softMint: '#EDF6F2',    // Fundo suave positivo
    softPeach: '#FBF1F1',   // Fundo suave negativo / alerta
    emerald: '#2D7A5E',     // Verde Sálvia · Ganho fiscal / Positivo (+)
    emeraldDark: '#1F5E47', // Verde Sálvia Escuro · Hover & Texto sobre fundo suave
    terracotta: '#942A2A',  // Vinho Corporativo · Queda fiscal / Perda (-) / Seguro-Receita
    coralDark: '#7F2222',   // Vinho Escuro · Hover & Texto sobre fundo suave
    amber: '#A66B1E',       // Âmbar Corporativo · FUNDEB / Alerta moderado

    // 5 Maiores Receitas (Cores Minerais Invariáveis em todo o site)
    legacyTan: '#8C5029',   // Bronze Cobre · ICMS (Legado / Cota-Parte)
    legacyWheat: '#B3822F', // Ouro Velho / Ocre · ISS / ISSQN (Legado)
    violet: '#465E7A',      // Ardósia Índigo · Fundo de Transição
    royalBlue: '#116358',   // Verde Petróleo · IBS Municipal (compatibilidade com chave royalBlue)
    azure: '#3B749B',       // Azul Aço / Horizonte · Cota-Parte IBS Estadual

    // Aliases Semânticos
    teal: '#116358',
    coral: '#942A2A',
    navy: '#0F2942',
    slate: '#5E6E82',
    context: '#CBD5DF'
  });

  const series = Object.freeze({
    // 5 Maiores Receitas (Invariáveis)
    icms: c.legacyTan,          // #8C5029 · ICMS
    iss: c.legacyWheat,         // #B3822F · ISS
    hist: c.violet,             // #465E7A · Fundo de Transição
    ibsMunicipal: c.teal,       // #116358 · IBS Municipal
    cotaEstadual: c.azure,      // #3B749B · IBS Cota-Parte Estadual

    // Proteção, Cenários e Destinos
    pay: c.coral,               // #942A2A · Seguro-Receita
    bruto: c.navy,              // #0F2942 · Cenário Com Reforma
    somaSimulada: c.slate,      // #5E6E82 · Cenário Sem Reforma (Base)
    issIntegral: c.legacyWheat, // #B3822F · ISS (sem reforma)
    icmsIntegral: c.legacyTan,  // #8C5029 · ICMS (sem reforma)
    liquido: c.emerald,         // #2D7A5E · Receita Líquida / Ganho
    fundeb: c.amber,            // #A66B1E · Retenção FUNDEB
    custeio: c.slate            // #5E6E82 · Custeio CGIBS
  });

  window.HF_THEME = Object.freeze({
    version: '116',
    paletteName: 'Verde Petróleo & Identidade Brasil',
    c,
    series,
    comparador: Object.freeze([c.navy, c.teal, c.azure, c.legacyTan, c.legacyWheat]),
    areaOpacity: Object.freeze({
      icms: [0.88, 0.72],
      iss: [0.88, 0.72],
      hist: [0.86, 0.68],
      ibsMunicipal: [0.90, 0.74],
      cotaEstadual: [0.88, 0.70],
      pay: [0.90, 0.74]
    }),
    diagnostico: Object.freeze({
      ganho: ['#C4E1D6', '#6AA891', '#2D7A5E'],
      perda: ['#E5C3C3', '#BD6363', '#942A2A'],
      igual: '#F1F5F9',
      semBase: c.slate,
      semDados: c.white,
      df: c.azure,
      perCapita: ['#F1F5F9', '#C6DCE8', '#7BA7C2', '#3B749B', '#116358', '#0F2942']
    }),
    svg: Object.freeze({
      grid: '#E8EEF3',
      axis: c.slate,
      axisText: c.slate,
      titleText: c.navy,
      bodyText: c.espresso,
      band: c.ivory,
      hoverBand: c.softMint,
      tooltipBg: 'rgba(15, 41, 66, 0.96)'
    })
  });
})();
