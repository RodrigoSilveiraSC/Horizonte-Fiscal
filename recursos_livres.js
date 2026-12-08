// js/recursos_livres.js
const FONTES_LIVRES = new Set(['500', '501', '502', '503', '504']);

/**
 * Calcula o total anual de recursos livres (fontes 500 a 504) para receitas correntes.
 * @param {Array<{ano: number|string, natureza: string|number, valor: number}>} receitasCorrentes
 * @param {Array<{natureza: string|number, fonte: string|number, criterio?: string}>} regrasCsv
 * @param {Object} [opcoes]
 * @param {'501'|'753'|'nenhum'} [opcoes.criterioTaxa11225301='501']
 * @returns {Array<{ano: number, totalLivre: number, porFonte: Record<string, number>, qtdItens: number}>}
 */
export function calcularRecursosLivresPorAno(receitasCorrentes, regrasCsv, opcoes = {}) {
  const criterioTaxa = opcoes.criterioTaxa11225301 ?? '501';

  // Monta mapa: natureza (normalizada) -> lista de regras válidas
  const mapaRegras = new Map();
  for (const r of regrasCsv) {
    const nat = String(r.natureza).trim();
    if (!nat.startsWith('1')) continue; // Apenas receitas correntes

    const fonte = String(r.fonte).trim();
    if (!FONTES_LIVRES.has(fonte)) continue; // Apenas fontes 500 a 504

    // Trata a ambiguidade da natureza 11225301 (taxa de lixo)
    if (nat === '11225301') {
      if (criterioTaxa === 'nenhum') continue;
      if (criterioTaxa === '501' && r.criterio && r.criterio !== 'taxa_livre_sem_fonte_especifica') {
        continue;
      }
    }

    if (!mapaRegras.has(nat)) mapaRegras.set(nat, []);
    mapaRegras.get(nat).push({ ...r, fonte });
  }

  const porAno = new Map();

  for (const item of receitasCorrentes) {
    const nat = String(item.natureza).trim();
    if (!nat.startsWith('1')) continue;

    const regras = mapaRegras.get(nat);
    if (!regras || regras.length === 0) continue;

    const ano = Number(item.ano);
    const valor = Number(item.valor) || 0;

    if (!porAno.has(ano)) {
      porAno.set(ano, {
        ano,
        totalLivre: 0,
        porFonte: { '500': 0, '501': 0, '502': 0, '503': 0, '504': 0 },
        qtdItens: 0,
      });
    }

    // Se houver 1 regra correspondente (caso padrão das 22 linhas livres), soma direto
    const regraAplicada = regras[0];
    const bucket = porAno.get(ano);
    bucket.totalLivre += valor;
    bucket.porFonte[regraAplicada.fonte] = (bucket.porFonte[regraAplicada.fonte] || 0) + valor;
    bucket.qtdItens += 1;
  }

  return Array.from(porAno.values()).sort((a, b) => a.ano - b.ano);
}

export function renderizarTabelaRecursosLivres(containerId, serieAnual) {
  const el = document.getElementById(containerId);
  if (!el) return;

  const fmtBRL = (v) =>
    v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

  const linhas = serieAnual
    .map(
      (row) => `
      <tr>
        <td><strong>${row.ano}</strong></td>
        <td>${fmtBRL(row.porFonte['500'] || 0)}</td>
        <td>${fmtBRL(row.porFonte['501'] || 0)}</td>
        <td>${fmtBRL(row.porFonte['502'] || 0)}</td>
        <td><strong>${fmtBRL(row.totalLivre)}</strong></td>
      </tr>`
    )
    .join('');

  el.innerHTML = `
    <div class="card-recursos-livres">
      <h3>Recursos Livres de Receitas Correntes (Fontes 500–504)</h3>
      <p class="nota-metodologica">
        Base: mapeamento STN (2026) para receitas correntes nas fontes 500, 501 e 502.
        Sujeito às deduções e vinculações legais aplicáveis às parcelas de impostos.
      </p>
      <table class="tabela-livres">
        <thead>
          <tr>
            <th>Ano</th>
            <th>Fonte 500</th>
            <th>Fonte 501</th>
            <th>Fonte 502</th>
            <th>Total Livre</th>
          </tr>
        </thead>
        <tbody>${linhas}</tbody>
      </table>
    </div>
  `;
}