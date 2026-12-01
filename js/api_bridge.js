(function(){
  const SUPABASE_URL = "https://plmrmwjwyfwibirvfyud.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBsbXJtd2p3eWZ3aWJpcnZmeXVkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxMzM3NjcsImV4cCI6MjExMTcwOTc2N30.c_oAgSYm6flTSUxCqVNvoe1TLM1OxjSNj-wunHETCm8";

  window.IBS_API_BASE = "";

  const overlay = document.getElementById('ibsBootOverlay');
  const prog = document.getElementById('ibsBootProg');
  const msg = document.getElementById('ibsBootMsg');
  const statusBadge = document.getElementById('ibsApiStatus');

  const STORAGE_KEY = "ibs_supabase_session_v1";
  let authSession = null;
  let jaInicializado = false;

  // Caches em memória para troca instantânea de abas
  const cacheMalha = new Map();
  const cacheAuditoria = new Map();
  let cacheFpNacional = null;
  let motivosCache = {};

  function getAuthToken() {
    return (authSession && authSession.access_token) ? authSession.access_token : SUPABASE_ANON_KEY;
  }

  function getHeaders(extra = {}) {
    return {
      "apikey": SUPABASE_ANON_KEY,
      "Authorization": `Bearer ${getAuthToken()}`,
      "Content-Type": "application/json",
      ...extra
    };
  }

  function salvarSessao(sess) {
    authSession = sess;
    try {
      if (sess) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(sess));
      else sessionStorage.removeItem(STORAGE_KEY);
    } catch (e) {}
  }

  function carregarSessaoSalva() {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.access_token) return null;
      const agoraSeg = Math.floor(Date.now() / 1000);
      if (parsed.expires_at && parsed.expires_at < agoraSeg + 30) {
        return null;
      }
      return parsed;
    } catch (e) {
      return null;
    }
  }

  async function loginComEmailSenha(email, password) {
    const resp = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: {
        "apikey": SUPABASE_ANON_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ email: email.trim(), password })
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data.access_token) {
      throw new Error(data.error_description || data.msg || `Falha no login (HTTP ${resp.status})`);
    }
    salvarSessao(data);
    return data;
  }

  function mostrarTelaLogin(mensagemErro = "") {
    if (overlay) {
      overlay.classList.remove('pronto');
      overlay.style.display = 'flex';
    }
    if (statusBadge) statusBadge.textContent = 'Login necessário';

    let box = document.getElementById('ibsAuthBox');
    if (!box) {
      box = document.createElement('div');
      box.id = 'ibsAuthBox';
      box.style.cssText = [
        "position:fixed",
        "inset:0",
        "z-index:99999",
        "display:flex",
        "align-items:center",
        "justify-content:center",
        "background:rgba(15,23,42,0.86)",
        "backdrop-filter:blur(6px)",
        "font-family:system-ui,-apple-system,sans-serif",
        "padding:20px"
      ].join(";");

      box.innerHTML = `
        <div style="width:100%;max-width:380px;background:#ffffff;color:#0f172a;border-radius:14px;padding:28px;box-shadow:0 20px 50px rgba(0,0,0,0.35);">
          <h2 style="margin:0 0 6px 0;font-size:20px;font-weight:700;">Acesso Restrito · Painel IBS</h2>
          <p style="margin:0 0 18px 0;font-size:13px;color:#475569;">Entre com seu e-mail e senha cadastrados no Supabase para carregar os dados.</p>
          <form id="ibsAuthForm">
            <label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;color:#334155;">E-mail</label>
            <input id="ibsAuthEmail" type="email" required autocomplete="username" placeholder="seu@email.com"
              style="width:100%;box-sizing:border-box;padding:10px 12px;margin-bottom:12px;border:1px solid #cbd5e1;border-radius:8px;font-size:14px;" />
            <label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;color:#334155;">Senha</label>
            <input id="ibsAuthPass" type="password" required autocomplete="current-password" placeholder="••••••••"
              style="width:100%;box-sizing:border-box;padding:10px 12px;margin-bottom:14px;border:1px solid #cbd5e1;border-radius:8px;font-size:14px;" />
            <div id="ibsAuthErro" style="min-height:18px;font-size:12px;color:#dc2626;margin-bottom:10px;"></div>
            <button id="ibsAuthBtn" type="submit"
              style="width:100%;padding:11px 14px;background:#0f172a;color:#ffffff;font-weight:600;font-size:14px;border:none;border-radius:8px;cursor:pointer;">
              Entrar
            </button>
          </form>
        </div>
      `;

      document.body.appendChild(box);

      const form = box.querySelector('#ibsAuthForm');
      form.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const emailEl = box.querySelector('#ibsAuthEmail');
        const passEl = box.querySelector('#ibsAuthPass');
        const erroEl = box.querySelector('#ibsAuthErro');
        const btnEl = box.querySelector('#ibsAuthBtn');

        erroEl.textContent = "";
        btnEl.disabled = true;
        btnEl.textContent = "Autenticando...";

        try {
          await loginComEmailSenha(emailEl.value, passEl.value);
          box.remove();
          if (msg) msg.textContent = "Autenticado. Carregando dados do Supabase...";
          await iniciarDadosEAbas();
        } catch (err) {
          erroEl.textContent = err.message || "Não foi possível entrar.";
          btnEl.disabled = false;
          btnEl.textContent = "Entrar";
        }
      });
    } else {
      box.style.display = 'flex';
    }

    const erroEl = box.querySelector('#ibsAuthErro');
    if (erroEl && mensagemErro) erroEl.textContent = mensagemErro;
  }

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

  async function sbFetchAll(tabela, select = "*", filtro = "", pageSize = 1000, concurrency = 6) {
    const qs = `select=${encodeURIComponent(select)}${filtro ? '&' + filtro : ''}`;
    const baseUrl = `${SUPABASE_URL}/rest/v1/${tabela}?${qs}`;

    const firstResp = await fetch(baseUrl, {
      method: "GET",
      headers: getHeaders({
        "Range": `0-${pageSize - 1}`,
        "Prefer": "count=exact"
      })
    });

    if (firstResp.status === 401 || firstResp.status === 403) {
      salvarSessao(null);
      mostrarTelaLogin("Sessão expirada ou sem permissão. Faça login novamente.");
      throw new Error(`Acesso negado no Supabase (${tabela}): HTTP ${firstResp.status}`);
    }

    if (!firstResp.ok) {
      if (firstResp.status === 416) return [];
      throw new Error(`Erro Supabase (${tabela}): HTTP ${firstResp.status}`);
    }

    const firstBatch = await firstResp.json();
    if (firstBatch.length < pageSize) return firstBatch;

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
          headers: getHeaders({
            "Range": `${off}-${off + pageSize - 1}`
          })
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

    const todos = firstBatch.slice();
    let offset = pageSize;
    while (true) {
      const resp = await fetch(baseUrl, {
        method: "GET",
        headers: getHeaders({
          "Range": `${offset}-${offset + pageSize - 1}`
        })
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

  async function preCarregarAbasEmSegundoPlano() {
    try {
      const malhaPromise = (async () => {
        const blocos = ["0-8", "9-17", "18-26"];
        const resps = await Promise.all(blocos.map(async (rng) => {
          const r = await fetch(
            `${SUPABASE_URL}/rest/v1/malha_municipal?select=codigo_uf,uf,qtd_municipios,payload_json&order=codigo_uf.asc`,
            { headers: getHeaders({ "Range": rng }) }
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
      if (statusBadge && !statusBadge.textContent.includes('abas prontas')) {
        statusBadge.textContent += ' · abas prontas';
      }
    } catch (e) {
      console.warn('Pré-carregamento em segundo plano interrompido:', e.message);
    }
  }

  function sbSyncGet(pathAndQuery, rangeHeader) {
    const xhr = new XMLHttpRequest();
    xhr.open("GET", `${SUPABASE_URL}/rest/v1/${pathAndQuery}`, false);
    xhr.setRequestHeader("apikey", SUPABASE_ANON_KEY);
    xhr.setRequestHeader("Authorization", `Bearer ${getAuthToken()}`);
    if (rangeHeader) xhr.setRequestHeader("Range", rangeHeader);
    xhr.send(null);
    return xhr;
  }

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
    logout() {
      salvarSessao(null);
      location.reload();
    },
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

    const pesosM = {}, pesosE = {};
    let pesoDF = 0.0;
    for (const r of pesosRows) {
      if (r.esfera === "M") pesosM[r.chave] = r.peso;
      else if (r.esfera === "E") pesosE[r.chave] = r.peso;
      else if (r.esfera === "DF_M") pesoDF = r.peso;
    }

    const ipm = {};
    for (const r of ipmRows) ipm[String(r.codigo_ibge)] = r.ipm;

    const nac = params["nacional2026_meta"] || {};
    const porEnte = {};
    for (const r of nacRows) porEnte[String(r.codigo_ibge)] = r.bruto_json;
    nac.porEnte = porEnte;

    const fpConf = {};
    for (const r of fpConfRows) fpConf[String(r.codigo_ibge)] = r.dados_json;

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

  async function iniciarDadosEAbas() {
    const t0 = performance.now();
    const boot = await montarBootstrapSupabase();

    setStatus('Hidratando motor de cálculo...', 78);
    for (const [id, val] of Object.entries(boot)) {
      const tag = document.getElementById(id);
      if (tag) tag.textContent = JSON.stringify(val);
    }

    if (!jaInicializado) {
      setStatus('Inicializando gráficos SVG e tabelas...', 90);
      await carregarScript('js/engine.js');
      await carregarScript('js/app.js');
      await carregarScript('js/hf-modern.js');
      carregarScript('js/pdf-lib.min.js').catch(() => {});
      jaInicializado = true;
    }

    const ms = Math.round(performance.now() - t0);
    if (statusBadge) statusBadge.textContent = `Supabase (autenticado) · ${ms} ms`;
    setStatus('Painel pronto!', 100);
    if (overlay) {
      overlay.classList.add('pronto');
      setTimeout(() => overlay.remove(), 350);
    }

    window.__PAINEL_IBS_PRONTO__ = true;
    window.dispatchEvent(new CustomEvent('painel-ibs-pronto', { detail: { ms } }));

    setTimeout(preCarregarAbasEmSegundoPlano, 150);
  }

  async function inicializar() {
    try {
      const sessaoSalva = carregarSessaoSalva();
      if (!sessaoSalva) {
        mostrarTelaLogin();
        return;
      }
      authSession = sessaoSalva;
      await iniciarDadosEAbas();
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
