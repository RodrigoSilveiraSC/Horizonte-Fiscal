(function(){
  const SUPABASE_URL = "https://plmrmwjwyfwibirvfyud.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBsbXJtd2p3eWZ3aWJpcnZmeXVkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxMzM3NjcsImV4cCI6MjExMTcwOTc2N30.c_oAgSYm6flTSUxCqVNvoe1TLM1OxjSNj-wunHETCm8";
  const SUPABASE_HEADERS = {
    "apikey": SUPABASE_ANON_KEY,
    "Authorization": `Bearer ${SUPABASE_ANON_KEY}`,
    "Content-Type": "application/json"
  };

  window.IBS_API_BASE = "";

  const overlay = document.getElementById('ibsBootOverlay');
  const prog = document.getElementById('ibsBootProg');
  const msg = document.getElementById('ibsBootMsg');
  const statusBadge = document.getElementById('ibsApiStatus');

  // Caches em memória para troca instantânea de abas
  const cacheMalha = new Map();
  const cacheAuditoria = new Map();
  let cacheFpNacional = null;
  let motivosCache = {};

  function setStatus(texto, pct) {
    if (msg) msg.textContent = texto;
    if (prog && pct != null) prog.style.width = pct + '%';
  }

  function carregarScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = () => reject(new Error('Falha ao carregar ' + src));
      document.body.appendChild(s);
    });
  }

  // Executa tarefas assíncronas com limite de concorrência
  async function runPool(items, concurrency, fn) {
    const results = new Array(items.length);
    let nextIndex = 0;
    async function worker() {
      while (nextIndex < items.length) {
        const i = nextIndex++;
        results[i] = await fn(items[i], i);
      }
    }
    const workers = Array.from({ length: Math.min(concurrency, items.length) }, worker);
    await Promise.all(workers);
    return results;
  }

  // Busca paginada paralela no Supabase (reduz de N round-trips para apenas 2)
  async function sbFetchAll(tabela, select = "*", filtro = "", pageSize = 1000, concurrency = 6) {
    const qs = `select=${encodeURIComponent(select)}${filtro ? '&' + filtro : ''}`;
    const baseUrl = `${SUPABASE_URL}/rest/v1/${tabela}?${qs}`;

    const firstResp = await fetch(baseUrl, {
      method: "GET",
      headers: {
        ...SUPABASE_HEADERS,
        "Range": `0-${pageSize - 1}`,
        "Prefer": "count=exact"
      }
    });

    if (!firstResp.ok) {
      if (firstResp.status === 416) return [];
      throw new Error(`Erro Supabase (${tabela}): HTTP ${firstResp.status}`);
    }

    const firstBatch = await firstResp.json();
    if (firstBatch.length < pageSize) return firstBatch;

    // Tenta ler o total de registros do cabeçalho Content-Range (ex: "0-999/5596")
    const contentRange = firstResp.headers.get("content-range") || "";
    const matchTotal = contentRange.match(/\/(\d+)$/);

    if (matchTotal) {
      const total = Number(matchTotal[1]);
      if (total <= firstBatch.length) return firstBatch;

      const offsets = [];
      for (let off = pageSize; off < total; off += pageSize) {
        offsets.push(off);
      }

      const restBatches = await runPool(offsets, concurrency, async (off) => {
        const resp = await fetch(baseUrl, {
          method: "GET",
          headers: {
            ...SUPABASE_HEADERS,
            "Range": `${off}-${off + pageSize - 1}`
          }
        });
        if (!resp.ok) {
          if (resp.status === 416) return [];
          throw new Error(`Erro Supabase (${tabela} @${off}): HTTP ${resp.status}`);
        }
        return await resp.json();
      });

      const todos = firstBatch.slice();
      for (const lote of restBatches) {
        if (lote && lote.length) todos.push(...lote);
      }
      return todos;
    }

    // Fallback sequencial caso o cabeçalho Content-Range não esteja disponível
    const todos = firstBatch.slice();
    let offset = pageSize;
    while (true) {
      const resp = await fetch(baseUrl, {
        method: "GET",
        headers: {
          ...SUPABASE_HEADERS,
          "Range": `${offset}-${offset + pageSize - 1}`
        }
      });
      if (!resp.ok) {
        if (resp.status === 416) break;
        throw new Error(`Erro Supabase (${tabela}): HTTP ${resp.status}`);
      }
      const lote = await resp.json();
      if (!lote.length) break;
      todos.push(...lote);
      if (lote.length < pageSize) break;
      offset += pageSize;
    }
    return todos;
  }

  // Pré-carregamento silencioso em segundo plano das abas pesadas (Mapa + Equilíbrio Fiscal)
  async function preCarregarAbasEmSegundoPlano() {
    try {
      // 1. Todas as 27 malhas municipais em 3 blocos paralelos de 9 UFs
      const malhaPromise = (async () => {
        const blocos = ["0-8", "9-17", "18-26"];
        const resps = await Promise.all(blocos.map(async (rng) => {
          const r = await fetch(
            `${SUPABASE_URL}/rest/v1/malha_municipal?select=codigo_uf,uf,qtd_municipios,payload_json&order=codigo_uf.asc`,
            { headers: { ...SUPABASE_HEADERS, "Range": rng } }
          );
          if (!r.ok) return [];
          return await r.json();
        }));
        for (const lista of resps) {
          for (const row of lista) {
            cacheMalha.set(String(row.codigo_uf), {
              codigo_uf: row.codigo_uf,
              uf: row.uf,
              qtd_municipios: row.qtd_municipios,
              poligonos: row.payload_json
            });
          }
        }
      })();

      // 2. Série nacional de Equilíbrio Fiscal (fp_nacional) em paralelo (8 requisições simultâneas)
      const fpPromise = (async () => {
        const rows = await sbFetchAll(
          "fp_nacional",
          "codigo_ibge,ano,fonte,dtp_executivo,rcl_ajustada",
          "order=codigo_ibge.asc,ano.asc",
          1000,
          8
        );
        const agrupado = {};
        for (const row of rows) {
          const k = String(row.codigo_ibge);
          if (!agrupado[k]) agrupado[k] = Array(11).fill(null);
          const idx = row.ano - 2015;
          if (idx >= 0 && idx < 11) {
            agrupado[k][idx] = [row.fonte, row.dtp_executivo, row.rcl_ajustada];
          }
        }
        cacheFpNacional = agrupado;
      })();

      await Promise.all([malhaPromise, fpPromise]);
      if (statusBadge && !statusBadge.textContent.includes('cache')) {
        statusBadge.textContent += ' · abas prontas';
      }
      console.log(`Pré-carregamento concluído: ${cacheMalha.size} UFs de malha e série fiscal em memória.`);
    } catch (e) {
      console.warn('Pré-carregamento em segundo plano interrompido:', e.message);
    }
  }

  // Helper síncrono de fallback (usado apenas se o usuário clicar antes do pré-carregamento terminar)
  function sbSyncGet(pathAndQuery, rangeHeader) {
    const xhr = new XMLHttpRequest();
    xhr.open("GET", `${SUPABASE_URL}/rest/v1/${pathAndQuery}`, false);
    xhr.setRequestHeader("apikey", SUPABASE_ANON_KEY);
    xhr.setRequestHeader("Authorization", `Bearer ${SUPABASE_ANON_KEY}`);
    if (rangeHeader) xhr.setRequestHeader("Range", rangeHeader);
    xhr.send(null);
    return xhr;
  }

  // Intercepta chamadas legadas /api/v1/... do app.js e serve do cache ou do Supabase
  const origOpen = XMLHttpRequest.prototype.open;
  const origSend = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function(method, url, async, user, password) {
    this.__ibsUrl = typeof url === "string" ? url : "";
    this.__ibsAsync = async !== false;
    if (this.__ibsUrl.includes("/api/v1/")) {
      return;
    }
    return origOpen.apply(this, arguments);
  };

  XMLHttpRequest.prototype.send = function(body) {
    const url = this.__ibsUrl || "";
    if (!url.includes("/api/v1/")) {
      return origSend.apply(this, arguments);
    }

    const responder = (status, obj) => {
      Object.defineProperty(this, "status", { configurable: true, value: status });
      Object.defineProperty(this, "readyState", { configurable: true, value: 4 });
      Object.defineProperty(this, "responseText", { configurable: true, value: JSON.stringify(obj) });
    };

    try {
      // 1. Malha Municipal (instantâneo via cacheMalha)
      if (url.includes("/api/v1/mapa/malha")) {
        const m = url.match(/codigo_uf=([^&]+)/);
        const codUf = m ? decodeURIComponent(m[1]) : "";
        if (cacheMalha.has(codUf)) {
          responder(200, cacheMalha.get(codUf));
          return;
        }
        const r = sbSyncGet(`malha_municipal?codigo_uf=eq.${encodeURIComponent(codUf)}&select=codigo_uf,uf,qtd_municipios,payload_json`);
        if (r.status >= 200 && r.status < 300) {
          const rows = JSON.parse(r.responseText);
          if (rows.length) {
            const row = rows[0];
            const obj = {
              codigo_uf: row.codigo_uf,
              uf: row.uf,
              qtd_municipios: row.qtd_municipios,
              poligonos: row.payload_json
            };
            cacheMalha.set(codUf, obj);
            responder(200, obj);
            return;
          }
        }
        responder(404, { erro: "UF não encontrada", poligonos: [] });
        return;
      }

      // 2. Auditoria por Município (com cache por município)
      if (url.includes("/api/v1/auditoria/")) {
        const cod = url.split("/api/v1/auditoria/")[1].split("?")[0].replace(/\//g, "");
        if (cacheAuditoria.has(cod)) {
          responder(200, cacheAuditoria.get(cod));
          return;
        }
        const r = sbSyncGet(`auditoria_municipios?codigo_ibge=eq.${encodeURIComponent(cod)}&select=payload_json`);
        if (r.status >= 200 && r.status < 300) {
          const rows = JSON.parse(r.responseText);
          if (rows.length) {
            const bundle = rows[0].payload_json || {};
            bundle.codigo_ibge = Number(cod);
            bundle.motivos = motivosCache;
            cacheAuditoria.set(cod, bundle);
            responder(200, bundle);
            return;
          }
        }
        const vazio = { codigo_ibge: Number(cod), registros: [], motivos: motivosCache };
        cacheAuditoria.set(cod, vazio);
        responder(200, vazio);
        return;
      }

      // 3. Equilíbrio Fiscal - Série Nacional (instantâneo via cacheFpNacional)
      if (url.includes("/api/v1/equilibrio-fiscal/serie-nacional")) {
        if (cacheFpNacional) {
          responder(200, cacheFpNacional);
          return;
        }
        const agrupado = {};
        let offset = 0;
        const pageSize = 1000;
        while (true) {
          const r = sbSyncGet(`fp_nacional?select=codigo_ibge,ano,fonte,dtp_executivo,rcl_ajustada&order=codigo_ibge.asc,ano.asc`, `${offset}-${offset + pageSize - 1}`);
          if (r.status === 416 || r.status < 200 || r.status >= 300) break;
          const lote = JSON.parse(r.responseText);
          if (!lote.length) break;
          for (const row of lote) {
            const k = String(row.codigo_ibge);
            if (!agrupado[k]) agrupado[k] = Array(11).fill(null);
            const idx = row.ano - 2015;
            if (idx >= 0 && idx < 11) {
              agrupado[k][idx] = [row.fonte, row.dtp_executivo, row.rcl_ajustada];
            }
          }
          if (lote.length < pageSize) break;
          offset += pageSize;
        }
        cacheFpNacional = agrupado;
        responder(200, agrupado);
        return;
      }
    } catch (e) {
      console.error("Erro no adaptador Supabase XHR:", e);
    }
    responder(404, { erro: "Rota não suportada no modo Supabase" });
  };

  window.SupabaseIBS = {
    sbFetchAll,
    async buscarBiConsumo(uf = "") {
      const filtro = uf ? `uf=eq.${encodeURIComponent(uf)}` : "";
      return await sbFetchAll("bi_consumo_2026", "*", filtro);
    }
  };

  window.PainelAutoAPI = {
    async consultarBiConsumo(params = {}) {
      const filtro = params.uf ? `uf=eq.${encodeURIComponent(params.uf)}` : "";
      const dados = await sbFetchAll("bi_consumo_2026", "*", filtro);
      return { dados };
    },
    async renderizarWidgetsCustomizados() {}
  };

  async function montarBootstrapSupabase() {
    setStatus('Conectando ao Supabase (parâmetros e base nacional)...', 20);
    const [
      paramsRows,
      ipmRows,
      fpConfRows,
      audMetaRows,
      audItajaiRows,
      baseRows,
      perfisRows,
      pesosRows,
      nacRows
    ] = await Promise.all([
      sbFetchAll("parametros_padrao", "chave,payload_json"),
      sbFetchAll("ipm_ibs_2027", "codigo_ibge,ipm"),
      sbFetchAll("fp_conferidos", "codigo_ibge,dados_json"),
      sbFetchAll("auditoria_meta", "chave,valor_json"),
      sbFetchAll("auditoria_municipios", "payload_json", "codigo_ibge=eq.4208203"),
      sbFetchAll("base_entes", "*"),
      sbFetchAll("perfis_municipais", "*"),
      sbFetchAll("pesos_unificados", "esfera,chave,peso"),
      sbFetchAll("nacional_2026_entes", "codigo_ibge,bruto_json")
    ]);

    setStatus('Montando estruturas do motor de cálculo...', 65);

    const params = {};
    for (const r of paramsRows) params[r.chave] = r.payload_json;

    // 1. base_entes
    const ordemBase = params["base_ordem"] || [];
    const baseMap = new Map();
    for (const r of baseRows) {
      baseMap.set(r.codigo_ibge, [
        r.uf, r.esfera, r.nome, r.base_principal, r.fundo_extra,
        r.ibs_destino_ref, r.populacao_media, r.ibs_proprio_ref,
        r.codigo_ibge, r.cota_icms_media, r.receita_2026_total, r.cota_icms_2026
      ]);
    }
    const baseList = [];
    const seenB = new Set();
    for (const c of ordemBase) {
      if (baseMap.has(c)) {
        baseList.push(baseMap.get(c));
        seenB.add(c);
      }
    }
    for (const [c, val] of baseMap.entries()) {
      if (!seenB.has(c)) baseList.push(val);
    }

    // 2. perfis_municipais
    const ordemPerfis = params["perfis_ordem"] || [];
    const perfisMap = new Map();
    for (const r of perfisRows) {
      const item = {
        codigo: r.codigo_ibge,
        nome: r.nome,
        chave: r.chave,
        receitas: r.receitas_json || [],
        pop: [r.pop_2024, r.pop_2025],
        uf: r.uf,
        pop2026: r.pop_2026
      };
      if (r.brasao_b64 != null) item.brasao = r.brasao_b64;
      if (r.parcial_json != null) item.parcial = r.parcial_json;
      if (r.anterior_json != null) item.anterior = r.anterior_json;
      if (r.nota_historica != null) item.notaHistorica = r.nota_historica;
      if (r.fonte_parcial != null) item.fonteParcial = r.fonte_parcial;
      perfisMap.set(r.codigo_ibge, item);
    }
    const perfisList = [];
    for (const c of ordemPerfis) {
      if (perfisMap.has(c)) perfisList.push(perfisMap.get(c));
    }

    // 3. pesos_unificados
    const pesosM = {}, pesosE = {};
    let pesoDF = 0.0;
    for (const r of pesosRows) {
      if (r.esfera === "M") pesosM[r.chave] = r.peso;
      else if (r.esfera === "E") pesosE[r.chave] = r.peso;
      else if (r.esfera === "DF_M") pesoDF = r.peso;
    }

    // 4. ipm_ibs_2027
    const ipm = {};
    for (const r of ipmRows) ipm[String(r.codigo_ibge)] = r.ipm;

    // 5. nacional_2026_entes
    const nac = params["nacional2026_meta"] || {};
    const porEnte = {};
    for (const r of nacRows) porEnte[String(r.codigo_ibge)] = r.bruto_json;
    nac.porEnte = porEnte;

    // 6. fp_conferidos
    const fpConf = {};
    for (const r of fpConfRows) fpConf[String(r.codigo_ibge)] = r.dados_json;

    // 7. auditoria
    const audMeta = {};
    for (const r of audMetaRows) audMeta[r.chave] = r.valor_json;
    motivosCache = audMeta.motivos || {};
    const audItajai = (audItajaiRows[0] && audItajaiRows[0].payload_json) || {};
    const audLight = {
      resumo: audMeta.resumo || {},
      motivos: motivosCache,
      estimativas: audItajai.estimativas != null ? { "4208203": audItajai.estimativas } : {},
      matrizes: audItajai.matrizes != null ? { "4208203": audItajai.matrizes } : {},
      repassesFecam: audItajai.repassesFecam != null ? { "4208203": audItajai.repassesFecam } : {},
      siope: audItajai.siope != null ? { "4208203": audItajai.siope } : {},
      fontesLocais: audItajai.fontesLocais != null ? { "4208203": audItajai.fontesLocais } : {},
      registros: { "4208203": audItajai.registros || [] }
    };

    return {
      "base": baseList,
      "memoria-historica": params["memoria-historica"],
      "perfisMunicipais": perfisList,
      "dadosCeara": params["dadosCeara"],
      "dadosBahia": params["dadosBahia"],
      "pesosUnificados": { municipal: pesosM, estadual: pesosE, pesoDFMunicipal: pesoDF },
      "ipmIBS2027": ipm,
      "nacional2026": nac,
      "dadosDiagnostico": params["dadosDiagnostico"],
      "ipcaPadrao": params["ipcaPadrao"],
      "empenhosAgostoItajai": params["empenhosAgostoItajai"],
      "rgfItajai": params["rgfItajai"],
      "fpConferidos": fpConf,
      "auditoriaReceitas": audLight
    };
  }

  async function inicializar() {
    try {
      const t0 = performance.now();
      const boot = await montarBootstrapSupabase();

      setStatus('Hidratando motor de cálculo...', 78);
      for (const [id, val] of Object.entries(boot)) {
        const tag = document.getElementById(id);
        if (tag) tag.textContent = JSON.stringify(val);
      }

      setStatus('Inicializando gráficos SVG e tabelas...', 90);
      await carregarScript('js/engine.js');
      await carregarScript('js/app.js');
      await carregarScript('js/hf-modern.js');
      carregarScript('js/pdf-lib.min.js').catch(() => {});

      const ms = Math.round(performance.now() - t0);
      if (statusBadge) statusBadge.textContent = `Supabase · ${ms} ms`;
      setStatus('Painel pronto!', 100);
      if (overlay) {
        overlay.classList.add('pronto');
        setTimeout(() => overlay.remove(), 350);
      }

      window.__PAINEL_IBS_PRONTO__ = true;
      window.dispatchEvent(new CustomEvent('painel-ibs-pronto', { detail: { ms } }));

      // Inicia o pré-carregamento silencioso das malhas e da série fiscal em segundo plano
      setTimeout(preCarregarAbasEmSegundoPlano, 150);
    } catch (err) {
      if (msg) msg.textContent = 'Erro ao carregar dados do Supabase: ' + err.message;
      if (statusBadge) statusBadge.textContent = 'Erro Supabase';
      console.error(err);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inicializar);
  } else {
    inicializar();
  }
})();
