(function(){
  async function esperar(ms) { return new Promise(r => setTimeout(r, ms)); }

  async function executarVerificacaoCompleta() {
    const API_BASE = window.IBS_API_BASE || (location.protocol === 'file:' ? 'http://127.0.0.1:8080' : '');
    const resultados = [];
    function registrar(nome, ok, detalhe) {
      resultados.push({ nome, ok: Boolean(ok), detalhe });
    }

    const endpoints = [
      ['/api/health', j => j.status === 'ok'],
      ['/api/v1/schema', j => !!j.tabelas?.base_entes],
      ['/api/v1/busca?q=Itajai', j => (j.dados || []).some(r => r.codigo_ibge === 4208203)],
      ['/api/v1/ufs', j => j.total === 26],
      ['/api/v1/perfil/4208203', j => j.perfil?.nome === 'Itajaí'],
      ['/api/v1/projecao/4208203', j => j.ente?.codigo_ibge === 4208203],
      ['/api/v1/comparar?codigos=4208203,4211306', j => j.total === 2],
      ['/api/v1/diagnostico?uf=SC&limite=10', j => j.total_retornado === 10],
      ['/api/v1/mapa/malha?uf=SC', j => (j.poligonos || []).length >= 295],
      ['/api/v1/equilibrio-fiscal/4208203', j => (j.serie_2015_2025 || []).length === 11],
      ['/api/v1/equilibrio-fiscal/ranking?uf=SC&limite=10', j => j.total === 10],
      ['/api/v1/fila?uf=SC&pagina=1&limite=10', j => (j.dados || []).length === 10],
      ['/api/v1/auditoria/4208203', j => (j.registros || []).length > 0],
      ['/api/v1/bi-consumo?codigo=4208203', j => j.dados?.[0]?.tem_dados_bi === 1]
    ];
    for (const [ep, validar] of endpoints) {
      try {
        const t0 = performance.now();
        const r = await fetch(API_BASE + ep);
        const j = await r.json();
        const ms = Math.round(performance.now() - t0);
        const ok = r.ok && !j.erro && validar(j);
        registrar('API ' + ep, ok, j.erro ? `HTTP ${r.status}: ${j.erro}` : `${r.status} · ${ms} ms`);
      } catch (e) {
        registrar('API ' + ep, false, e.message);
      }
    }

    const clicarAba = (pane) => document.querySelector(`button[data-pane="${pane}"]`)?.click();

    clicarAba('projecao');
    await esperar(120);
    const svgProj = document.querySelectorAll('#linhasReceita path, #linhasReceita polyline, #linhasReceita line').length;
    const svgExp = document.querySelectorAll('#hfExpSvg path, #hfExpSvg line').length;
    const linhasReceita = document.querySelectorAll('#anoRows tr').length;
    const linhasNac = document.querySelectorAll('#nacRows tr').length;
    const pctTxt = document.getElementById('projPercentual')?.textContent || '';
    registrar('Aba Projeção · Gráfico #linhasReceita', svgProj > 0, `${svgProj} elementos SVG`);
    registrar('Aba Projeção · Gráfico 2024–2100 #hfExpSvg', svgExp > 0, `${svgExp} elementos SVG`);
    registrar('Aba Projeção · Tabela #receita-anual', linhasReceita >= 15, `${linhasReceita} linhas`);
    registrar('Aba Projeção · Tabela Seguro Nacional', linhasNac >= 10, `${linhasNac} linhas`);
    registrar('Aba Projeção · KPIs sem NaN', pctTxt.length > 0 && !pctTxt.includes('NaN'), `valor="${pctTxt}"`);

    clicarAba('comparar');
    await esperar(120);
    const svgComp = document.querySelectorAll('#graficoComparar path, #graficoComparar line').length;
    const tabComp = document.querySelectorAll('#valoresComparar tr').length;
    registrar('Aba Comparação · Gráfico #graficoComparar', svgComp > 0, `${svgComp} elementos SVG`);
    registrar('Aba Comparação · Tabela #valoresComparar', tabComp > 0, `${tabComp} linhas`);

    clicarAba('diagnostico');
    await esperar(250);
    const pathsMapa = document.querySelectorAll('#dgResultados svg path').length;
    const tabsDg = document.querySelectorAll('#dgResultados table tbody tr').length;
    registrar('Aba Diagnóstico · Mapa SVG via API', pathsMapa > 0, `${pathsMapa} polígonos desenhados`);
    registrar('Aba Diagnóstico · Tabelas de ganho/perda', tabsDg > 0, `${tabsDg} linhas`);

    clicarAba('equilibrioFiscal');
    await esperar(250);
    const svgRcl = document.querySelectorAll('#fiscalGrafico svg path, #fiscalGrafico svg line, #fiscalGrafico svg rect').length;
    document.querySelector('#fpMenu button[aria-controls="fpVistaLrf"]')?.click();
    await esperar(120);
    const svgLrf = document.querySelectorAll('#fiscalGraficoLRF svg path, #fiscalGraficoLRF svg line').length;
    document.querySelector('#fpMenu button[aria-controls="fpFundeb"]')?.click();
    await esperar(120);
    const linhasFundeb = document.querySelectorAll('#fpLinhasFundeb tr').length;
    document.querySelector('#fpMenu button[aria-controls="fpVistaRcl"]')?.click();
    registrar('Aba Equilíbrio Fiscal · Gráfico RCL x Pessoal', svgRcl > 0, `${svgRcl} elementos SVG`);
    registrar('Aba Equilíbrio Fiscal · Gráfico LRF', svgLrf > 0, `${svgLrf} elementos SVG`);
    registrar('Aba Equilíbrio Fiscal · Tabela FUNDEB', linhasFundeb > 0, `${linhasFundeb} linhas`);

    clicarAba('fila');
    await esperar(120);
    const linhasFila = document.querySelectorAll('#entes tr').length;
    registrar('Aba Fila Nacional · Tabela paginada', linhasFila > 0, `${linhasFila} linhas`);

    clicarAba('metodo');
    await esperar(120);
    const linhasIpca = document.querySelectorAll('#memoriaIPCA tr').length;
    const linhasAud = document.querySelectorAll('#linhasValidacaoReceitas tr').length;
    const linhasConf = document.querySelectorAll('#metodoConferencia tr').length;
    registrar('Aba Metodologia · Tabelas IPCA/Auditoria/Conferência', linhasIpca > 0 && linhasAud > 0 && linhasConf > 0,
      `IPCA=${linhasIpca}, Auditoria=${linhasAud}, Conferência=${linhasConf}`);

    clicarAba('projecao');

    const okCount = resultados.filter(r => r.ok).length;
    const modal = document.createElement('dialog');
    modal.style.cssText = 'width:min(760px,94vw);max-height:86vh;border:1px solid #D5DEE5;border-radius:12px;padding:18px;font:14px/1.45 -apple-system,sans-serif';
    modal.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <strong style="font-size:17px;color:#102C3A">Verificação Completa do Painel · ${okCount}/${resultados.length} OK</strong>
        <button id="fecharAutoTest" style="background:#102C3A;color:#fff;border:0;padding:6px 12px;border-radius:6px;cursor:pointer">Fechar</button>
      </div>
      <div style="overflow:auto;max-height:66vh">
        <table style="width:100%;border-collapse:collapse;font-size:13px">
          <thead><tr><th style="text-align:left;padding:6px">Verificação</th><th style="padding:6px">Status</th><th style="text-align:left;padding:6px">Detalhe</th></tr></thead>
          <tbody>
            ${resultados.map(r => `<tr>
              <td style="text-align:left;padding:6px;border-top:1px solid #e1e9e6">${r.nome}</td>
              <td style="text-align:center;padding:6px;border-top:1px solid #e1e9e6;font-weight:700;color:${r.ok ? '#16835D' : '#B8434F'}">${r.ok ? 'OK' : 'FALHA'}</td>
              <td style="text-align:left;padding:6px;border-top:1px solid #e1e9e6;color:#48606E">${r.detalhe}</td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>`;
    document.body.appendChild(modal);
    modal.querySelector('#fecharAutoTest').onclick = () => { modal.close(); modal.remove(); };
    modal.showModal();
    return resultados;
  }

  window.executarVerificacaoPainel = executarVerificacaoCompleta;

  document.addEventListener('click', (ev) => {
    if (ev.target && ev.target.id === 'ibsBtnAutoTest') {
      executarVerificacaoCompleta();
    }
  });

  window.addEventListener('painel-ibs-pronto', () => {
    if (new URLSearchParams(location.search).get('autotest') === '1') {
      setTimeout(executarVerificacaoCompleta, 250);
    }
  });
})();
