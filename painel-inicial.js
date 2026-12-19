(function () {
  "use strict";

  var HUB_ID = "hfInitialHubView";
  var STYLE_ID = "hfInitialHubCss";
  var RECENTES_KEY = "hf_hub_recentes_v1";
  var NAVIGANDO_DO_HUB = false;
  var APLICANDO_ROTA = false;
  var CATALOGO_HUB = [];
  var MUNICIPIO_PENDENTE = null;
  var PANE_PENDENTE = null;
  var CIDADE_HUB = null;
  var navegacao = 0;

  var SLUG_PARA_MODULO = {
    "origem-destino": "origemDestino",
    "regimes-diferenciados": "regimesDiferenciados",
    "cashback": "cashback",
    "fndr": "fundoDesenvolvimentoRegional",
    "fcbf": "fundoCompensacao",
    "repositorio-legislativo": "repositorioLegislativo",
    "noticias": "novidades"
  };

  var MODULO_PARA_ROTA = {
    origemDestino: "#guia/origem-destino",
    regimesDiferenciados: "#guia/regimes-diferenciados",
    cashback: "#guia/cashback",
    fundoDesenvolvimentoRegional: "#guia/fndr",
    fundoCompensacao: "#guia/fcbf",
    repositorioLegislativo: "#conteudo/repositorio-legislativo",
    novidades: "#conteudo/noticias"
  };

  function garantirCenarioDestravado() {
    var cat = window.hfProjState?.categoria || window.__HF_PENDING_SCENARIO__ || "base";
    document.body.classList.remove("hf-scenario-locked");
    document.body.classList.add("hf-scenario-unlocked");
    var gate = document.getElementById("hfScenarioGate");
    if (gate) {
      gate.classList.add("is-unlocked");
      gate.classList.remove("is-expanded");
    }
    if (typeof window.hfEscolherCenario === "function") {
      window.hfEscolherCenario(cat, { scrollToReport: false });
    }
  }

  function obterCodigoMunicipioAtivo() {
    if (MUNICIPIO_PENDENTE && MUNICIPIO_PENDENTE.codigo) {
      return String(MUNICIPIO_PENDENTE.codigo);
    }
    var munSel = document.getElementById("municipioConsulta");
    if (munSel && munSel.value) return String(munSel.value);
    return "4208203";
  }

  function definirHash(novoHash) {
    if (APLICANDO_ROTA || !novoHash) return;
    if (window.location.hash === novoHash) return;
    try {
      history.pushState(null, "", novoHash);
    } catch (_) {
      try { window.location.hash = novoHash; } catch (__) {}
    }
  }

  function atualizarHashMunicipal(paneId) {
    var cod = obterCodigoMunicipioAtivo();
    var p = paneId || document.body.dataset.hfModuloAtivo || "diagnosticoMunicipal";
    var trilha = window.hfTrilha?.rota(cod, p);
    if (trilha) {
      definirHash(trilha);
    } else if (p === "diagnosticoMunicipal") {
      definirHash("#diagnostico/" + cod);
    } else if (CONTEXTO_POR_MODULO[p] === "municipal") {
      definirHash("#diagnostico/" + cod + "/" + p);
    }
  }

  function servidorLocalVerificado() {
    return window.SupabaseIBS?.isLocalMode?.() === true &&
      ["http:", "https:"].includes(location.protocol) &&
      ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  }

  function acessoValidado() {
    try {
      var controle = window.hfAccessControl;
      if (typeof controle?.acessoValidado !== "function") return servidorLocalVerificado();
      return controle.acessoValidado() === true;
    } catch (_) { return false; }
  }

  function podeVerAba(id) {
    if (!id || !acessoValidado()) return false;
    try {
      var controle = window.hfAccessControl;
      if (typeof controle?.podeVerAba !== "function") return servidorLocalVerificado();
      return controle.podeVerAba(id) === true;
    } catch (_) { return false; }
  }

  function parsearHash(hashStr) {
    var raw = String(hashStr || window.location.hash || "").replace(/^#\/?/, "").trim();
    if (!raw) return null;
    if (raw === "inicio" || raw === "painel") return { tipo: "hub" };
    if (raw === "admin") return { tipo: "admin" };
    var partes = raw.split("/").filter(Boolean);
    if (partes[0] === "trilha") {
      if (partes.length > 4 || !/^[1-9]\d{6}$/.test(partes[1]) || !window.hfTrilha?.existe(partes[2])) return null;
      return { tipo: "trilha", codigo: Number(partes[1]), etapa: partes[2], pane: partes[3] || null };
    }
    if (partes[0] === "diagnostico") {
      var cod = partes[1] && /^\d{6,7}$/.test(partes[1]) ? Number(partes[1]) : null;
      var pane = partes[2] || null;
      if (pane && (CONTEXTO_POR_MODULO[pane] !== "municipal" || pane === "diagnosticoMunicipal")) return null;
      return { tipo: "municipal", codigo: cod, pane: pane };
    }
    if ((partes[0] === "guia" || partes[0] === "conteudo") && partes[1]) {
      var modId = SLUG_PARA_MODULO[partes[1]] || (CONTEXTO_POR_MODULO[partes[1]] ? partes[1] : null);
      if (modId) return { tipo: "modulo", moduloId: modId };
    }
    return null;
  }

  function aplicarRotaHash(hashStr) {
    var rota = parsearHash(hashStr);
    if (!rota || !acessoValidado()) return false;
    if (rota.tipo === "municipal" && (!podeVerAba("diagnosticoMunicipal") || (rota.pane && !podeVerAba(rota.pane)))) return false;
    if (rota.tipo === "modulo" && !podeVerAba(rota.moduloId)) return false;

    APLICANDO_ROTA = true;
    try {
      if (rota.tipo === "admin") {
        if (window.hfAdminPortal && typeof window.hfAdminPortal.isAdmin === "function" && window.hfAdminPortal.isAdmin()) {
          window.hfAdminPortal.abrir();
        } else {
          mostrarPainelInicial({ skipHash: true });
        }
        return true;
      }
      if (rota.tipo === "hub") {
        mostrarPainelInicial({ skipHash: true });
        return true;
      }
      if (rota.tipo === "modulo") {
        abrirModulo(rota.moduloId, { skipHash: true });
        return true;
      }
      if (rota.tipo === "trilha") {
        return abrirEtapa(rota.etapa, { skipHash: true, pane: rota.pane, cidade: {codigo: rota.codigo} });
      }
      if (rota.tipo === "municipal") {
        var cidade = rota.codigo ? { codigo: rota.codigo } : null;
        abrirModulo("diagnosticoMunicipal", { skipHash: true, pane: rota.pane, cidade: cidade });
        return true;
      }
    } finally {
      APLICANDO_ROTA = false;
    }
    return false;
  }

  var CONTEXTO_POR_MODULO = {
    diagnosticoMunicipal: "municipal",
    projecao: "municipal",
    issIcms: "municipal",
    transicaoReceita: "municipal",
    ibsMunicipal: "municipal",
    cotaIbsEstadual: "municipal",
    fila: "municipal",
    demografia: "municipal",
    evolucaoReceita: "municipal",
    evolucaoDespesa: "municipal",
    equilibrioFiscal: "municipal",
    diagnostico: "municipal",
    metodo: "municipal",
    origemDestino: "guia",
    regimesDiferenciados: "guia",
    cashback: "guia",
    fundoDesenvolvimentoRegional: "guia",
    fundoCompensacao: "guia",
    repositorioLegislativo: "conteudo",
    novidades: "conteudo"
  };

  var ABAS_CONTEXTO = {
    guia: [
      { id: "origemDestino", rotulo: "Origem × Destino" },
      { id: "regimesDiferenciados", rotulo: "Regimes Diferenciados" },
      { id: "cashback", rotulo: "Cashback" },
      { id: "fundoDesenvolvimentoRegional", rotulo: "Fundo de Desenv. Regional" },
      { id: "fundoCompensacao", rotulo: "Fundo de Comp. Fiscal" }
    ],
    conteudo: [
      { id: "repositorioLegislativo", rotulo: "Repositório Legislativo" },
      { id: "novidades", rotulo: "Notícias e Análises" }
    ]
  };

  var ULTIMO_MODULO_CTX = {
    municipal: "diagnosticoMunicipal",
    guia: "origemDestino",
    conteudo: "repositorioLegislativo"
  };

  var RECENTES_PADRAO = [
    { codigo: 4208203, nome: "Itajaí", uf: "SC" },
    { codigo: 4205407, nome: "Florianópolis", uf: "SC" },
    { codigo: 3550308, nome: "São Paulo", uf: "SP" }
  ];

  var MODULOS = [
    {
      id: "diagnosticoMunicipal",
      pane: "projecao",
      tipo: "principal",
      pilar: "municipal",
      titulo: "Diagnóstico Municipal",
      subtitulo: "Projeções de ISS, ICMS e IBS (2019–2100), demografia, finanças SICONFI, LRF e mapa geográfico.",
      icon: '<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<path d="M12 52H52" stroke="#EBF7F5" stroke-width="2.6" stroke-linecap="round"/>' +
        '<path d="M15 52V28H23V52" stroke="#EBF7F5" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<path d="M23 52V15H35V52" stroke="#EBF7F5" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<path d="M29 10V15" stroke="#EBF7F5" stroke-width="2.6" stroke-linecap="round"/>' +
        '<path d="M35 30L46 21V52" stroke="#EBF7F5" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<rect x="27" y="42" width="5" height="10" rx="1" fill="rgba(134,220,195,0.22)" stroke="#EBF7F5" stroke-width="2.2"/>' +
        '<rect x="36" y="36" width="5" height="16" rx="1" fill="rgba(134,220,195,0.22)" stroke="#EBF7F5" stroke-width="2.2"/>' +
        '<rect x="45" y="29" width="5" height="23" rx="1" fill="rgba(134,220,195,0.22)" stroke="#EBF7F5" stroke-width="2.2"/>' +
        '</svg>'
    },
    {
      id: "origemDestino",
      pane: "origemDestino",
      tipo: "standalone",
      pilar: "guia",
      titulo: "Origem × Destino",
      subtitulo: "",
      icon: '<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<path d="M14 29C14 22.5 19.2 18 26 18H40V12L52 22.5L40 33V27H26C21.5 27 17.6 29.3 15.2 32.5" stroke="#EBF7F5" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M50 35C50 41.5 44.8 46 38 46H24V52L12 41.5L24 31V37H38C42.5 37 46.4 34.7 48.8 31.5" stroke="#86DCC3" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</svg>'
    },
    {
      id: "regimesDiferenciados",
      pane: "regimesDiferenciados",
      tipo: "standalone",
      pilar: "guia",
      titulo: "Regimes Diferenciados",
      subtitulo: "",
      icon: '<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<path d="M31 12H45L51 18V46H31V12Z" stroke="#EBF7F5" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<path d="M44 12V19H51" stroke="#EBF7F5" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path d="M36 24H46M36 30H46M36 36H42" stroke="#86DCC3" stroke-width="2.5" stroke-linecap="round"/>' +
        '<path d="M25 22V50M17 50H33" stroke="#EBF7F5" stroke-width="2.6" stroke-linecap="round"/>' +
        '<path d="M13 27H37" stroke="#EBF7F5" stroke-width="2.6" stroke-linecap="round"/>' +
        '<path d="M15 27L11 37H19L15 27Z" stroke="#EBF7F5" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<path d="M11 37C11 39.5 12.8 41 15 41C17.2 41 19 39.5 19 37" stroke="#86DCC3" stroke-width="2.4"/>' +
        '<path d="M35 27L31 37H39L35 27Z" stroke="#EBF7F5" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<path d="M31 37C31 39.5 32.8 41 35 41C37.2 41 39 39.5 39 37" stroke="#86DCC3" stroke-width="2.4"/>' +
        '</svg>'
    },
    {
      id: "cashback",
      pane: "cashback",
      tipo: "standalone",
      pilar: "guia",
      titulo: "Cashback",
      subtitulo: "",
      icon: '<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<path d="M16.5 22.5C19.8 16.5 26 12.5 33.2 12.5C43.7 12.5 52 21 52 31.5C52 42 43.7 50.5 33.2 50.5C24.5 50.5 17.2 44.6 15 36.6" stroke="#86DCC3" stroke-width="2.8" stroke-linecap="round"/>' +
        '<path d="M14.5 16V24H22.5" stroke="#EBF7F5" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<circle cx="33" cy="31.5" r="11" stroke="#EBF7F5" stroke-width="2.6"/>' +
        '<circle cx="31.5" cy="31.5" r="7" stroke="#86DCC3" stroke-width="2.2"/>' +
        '</svg>'
    },
    {
      id: "fundoDesenvolvimentoRegional",
      pane: "fundoDesenvolvimentoRegional",
      tipo: "standalone",
      pilar: "guia",
      titulo: "Fundo Nacional de Desenvolvimento Regional (FNDR)",
      subtitulo: "",
      icon: '<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<path d="M12 49H35" stroke="#EBF7F5" stroke-width="2.6" stroke-linecap="round"/>' +
        '<rect x="15" y="38" width="5.5" height="11" rx="1" stroke="#EBF7F5" stroke-width="2.4"/>' +
        '<rect x="24" y="32" width="5.5" height="17" rx="1" stroke="#EBF7F5" stroke-width="2.4"/>' +
        '<path d="M33 49V35H38" stroke="#86DCC3" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M15 31L26 22L32 26L44 15" stroke="#EBF7F5" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M38 15H44V21" stroke="#EBF7F5" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M44 52C44 52 52 43.2 52 36.8C52 32.5 48.4 29 44 29C39.6 29 36 32.5 36 36.8C36 43.2 44 52 44 52Z" fill="rgba(134,220,195,0.22)" stroke="#EBF7F5" stroke-width="2.5" stroke-linejoin="round"/>' +
        '<circle cx="44" cy="36.8" r="3" fill="#0F2E3B" stroke="#EBF7F5" stroke-width="2"/>' +
        '</svg>'
    },
    {
      id: "fundoCompensacao",
      pane: "fundoCompensacao",
      tipo: "standalone",
      pilar: "guia",
      titulo: "Fundo de Compensação de Benefícios Fiscais ou Financeiro-Fiscais (FCBF)",
      subtitulo: "",
      icon: '<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<path d="M32 10L49 17V31.5C49 43.2 41.6 50.8 32 54C22.4 50.8 15 43.2 15 31.5V17L32 10Z" stroke="#EBF7F5" stroke-width="2.8" stroke-linejoin="round"/>' +
        '<path d="M32 14.5L44.5 19.7V31.3C44.5 40.3 39 46.4 32 49.2C25 46.4 19.5 40.3 19.5 31.3V19.7L32 14.5Z" stroke="#86DCC3" stroke-width="1.8" stroke-linejoin="round" opacity="0.7"/>' +
        '<path d="M26 39L38 25" stroke="#86DCC3" stroke-width="2.8" stroke-linecap="round"/>' +
        '<circle cx="26.5" cy="26.5" r="3" stroke="#86DCC3" stroke-width="2.4"/>' +
        '<circle cx="37.5" cy="37.5" r="3" stroke="#86DCC3" stroke-width="2.4"/>' +
        '</svg>'
    },
    {
      id: "repositorioLegislativo",
      pane: "repositorioLegislativo",
      tipo: "standalone",
      pilar: "conteudo",
      titulo: "Repositório Legislativo",
      subtitulo: "ECs, Leis Complementares, Resoluções do CGIBS e Portarias na íntegra com busca por artigo.",
      cta: "Abrir acervo normativo →",
      icon: '<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<path d="M16 12H42L50 20V50C50 51.7 48.7 53 47 53H19C17.3 53 16 51.7 16 50V12Z" stroke="#EBF7F5" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<path d="M42 12V20H50" stroke="#EBF7F5" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<path d="M22 25H37M22 32H43M22 39H39M22 46H33" stroke="#EBF7F5" stroke-width="2.4" stroke-linecap="round"/>' +
        '<circle cx="43" cy="44" r="7.5" fill="#103642" stroke="#86DCC3" stroke-width="2.5"/>' +
        '<path d="M40.3 44.2L42.2 46.1L46 42.1" stroke="#86DCC3" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</svg>'
    },
    {
      id: "novidades",
      pane: "novidades",
      tipo: "standalone",
      pilar: "conteudo",
      titulo: "Notícias e Análises",
      subtitulo: "Estudos de impacto municipal, notas técnicas sobre a transição tributária e atualizações.",
      cta: "Ver publicações →",
      icon: '<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<path d="M13 15H43V47H17C14.8 47 13 45.2 13 43V15Z" stroke="#EBF7F5" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<rect x="18" y="21" width="9" height="8" rx="1" fill="rgba(134,220,195,0.22)" stroke="#EBF7F5" stroke-width="2"/>' +
        '<path d="M31 22H38M31 27H38M18 34H36M18 39H31" stroke="#EBF7F5" stroke-width="2.4" stroke-linecap="round"/>' +
        '<path d="M34 40L47 32V48L34 43V40Z" fill="#103642" stroke="#EBF7F5" stroke-width="2.5" stroke-linejoin="round"/>' +
        '<path d="M38 44.5L40 52H36L34.5 44" stroke="#EBF7F5" stroke-width="2.3" stroke-linejoin="round"/>' +
        '<path d="M51 35L54 33M52 40H56M51 45L54 47" stroke="#86DCC3" stroke-width="2.4" stroke-linecap="round"/>' +
        '</svg>'
    }
  ];

  function normalizarTexto(s) {
    return String(s || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  function escHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function lerRecentes() {
    try {
      var raw = localStorage.getItem(RECENTES_KEY);
      if (raw) {
        var arr = JSON.parse(raw);
        if (Array.isArray(arr) && arr.length) {
          return arr.filter(function (c) { return c && c.codigo && c.nome && c.uf; }).slice(0, 4);
        }
      }
    } catch (_) {}
    return RECENTES_PADRAO.slice();
  }

  function salvarRecente(cidade) {
    if (!cidade || !cidade.codigo || !cidade.nome || !cidade.uf) return;
    var cod = Number(cidade.codigo);
    if (!Number.isFinite(cod) || cod <= 0) return;
    var lista = lerRecentes().filter(function (c) { return Number(c.codigo) !== cod; });
    lista.unshift({ codigo: cod, nome: String(cidade.nome), uf: String(cidade.uf) });
    try {
      localStorage.setItem(RECENTES_KEY, JSON.stringify(lista.slice(0, 4)));
    } catch (_) {}
    renderizarChipsRecentes();
  }

  function carregarCatalogoHub() {
    if (CATALOGO_HUB.length > 0) return CATALOGO_HUB;
    var tag = document.getElementById("perfisMunicipais");
    if (!tag || !tag.textContent) return CATALOGO_HUB;
    try {
      var arr = JSON.parse(tag.textContent);
      if (Array.isArray(arr) && arr.length > 0) {
        CATALOGO_HUB = arr.map(function (p) {
          return {
            codigo: Number(p.codigo),
            nome: String(p.nome || ""),
            uf: String(p.uf || ""),
            rotulo: String(p.nome || "") + " · " + String(p.uf || ""),
            nomeNorm: normalizarTexto(p.nome),
            chaveNorm: normalizarTexto(p.nome + " " + p.uf),
            codStr: String(p.codigo)
          };
        }).sort(function (a, b) {
          return a.rotulo.localeCompare(b.rotulo, "pt-BR");
        });
      }
    } catch (_) {}
    return CATALOGO_HUB;
  }

  function atualizarStatusBaseHub() {
    var pill = document.getElementById("hfHubBaseStatus");
    if (!pill) return;
    var cat = carregarCatalogoHub();
    if (window.__PAINEL_IBS_PRONTO__ && cat.length > 0) {
      pill.classList.add("is-ready");
      pill.innerHTML = '<i></i>Base nacional · ' + cat.length.toLocaleString("pt-BR") + ' municípios';
    } else {
      pill.classList.remove("is-ready");
      pill.innerHTML = '<i></i>Sincronizando base nacional…';
    }
  }

  function aplicarMunicipioNoDashboard(cidade) {
    if (!cidade || !cidade.codigo || !podeVerAba("diagnosticoMunicipal")) return false;
    var codStr = String(cidade.codigo);
    var munSel = document.getElementById("municipioConsulta");
    var ufSel = document.getElementById("ufConsulta");
    var buscaInp = document.getElementById("nomeMunicipioBusca");

    if (!window.__PAINEL_IBS_PRONTO__ || !munSel || !ufSel) {
      MUNICIPIO_PENDENTE = cidade;
      return false;
    }

    if (munSel.value === codStr) {
      MUNICIPIO_PENDENTE = null;
      return true;
    }

    if (window.hfProjApi?.selecionarMunicipio) {
      if (!window.hfProjApi.selecionarMunicipio(Number(codStr))) return false;
      MUNICIPIO_PENDENTE = null;
      return true;
    }

    // Compatibilidade com versões anteriores do painel.
    if (buscaInp && typeof buscaInp.oninput === "function" && typeof buscaInp.onkeydown === "function") {
      try {
        buscaInp.value = codStr;
        buscaInp.oninput();
        buscaInp.onkeydown({
          key: "Enter",
          isComposing: false,
          keyCode: 13,
          repeat: false,
          preventDefault: function () {}
        });
        if (munSel.value === codStr) {
          MUNICIPIO_PENDENTE = null;
          return true;
        }
      } catch (_) {}
    }

    // Fallback seguro caso o seletor de UF/Município precise de acionamento direto
    try {
      if (cidade.uf && ufSel.value !== cidade.uf) {
        ufSel.value = cidade.uf;
        if (typeof ufSel.onchange === "function") ufSel.onchange();
      }
      if (munSel.value !== codStr) {
        munSel.value = codStr;
        if (typeof munSel.onchange === "function") munSel.onchange();
      }
      MUNICIPIO_PENDENTE = null;
      return true;
    } catch (_) {
      return false;
    }
  }

  function abrirDiagnosticoParaCidade(cidade) {
    if (!podeVerAba("diagnosticoMunicipal")) return;
    if (cidade && cidade.codigo) salvarRecente(cidade);
    abrirModulo("diagnosticoMunicipal", { cidade: cidade });
  }

  function selecionarCidadeHub(cidade) {
    CIDADE_HUB = cidade || null;
    var input = document.getElementById("hfHubCityInput");
    if (!input) return;
    input.value = "";
    input.placeholder = cidade ? cidade.rotulo + "  ·  Trocar município" : "Digite o nome do município ou código IBGE…";
    var status = document.getElementById("hfHubCityStatus");
    if (status) status.textContent = "";
    input.setAttribute("aria-label", cidade ? "Município selecionado " + cidade.rotulo + ". Buscar outro município" : "Buscar município");

  }

  function atualizarCidadeHub() {
    var codigo = obterCodigoMunicipioAtivo();
    var catalogo = carregarCatalogoHub();
    var cidade = catalogo.find(function (item) { return item.codStr === codigo; });
    if (cidade) selecionarCidadeHub(cidade);
  }

  function abrirEtapa(id, opts) {
    opts = opts || {};
    var resolvida = window.hfTrilha?.resolver(id, opts.pane);
    if (!resolvida) {
      if (acessoValidado()) window.hfAccessControl?.notificarAcessoRestrito?.(window.hfTrilha?.restricao(id));
      return false;
    }
    var cidade = opts.cidade || MUNICIPIO_PENDENTE || { codigo: Number(obterCodigoMunicipioAtivo()) };
    if (cidade.nome) salvarRecente(cidade);
    abrirModulo("diagnosticoMunicipal", { etapa: id, pane: opts.pane, cidade: cidade, destino: opts.destino, skipHash: opts.skipHash });
    return true;
  }

  function renderizarChipsRecentes() {
    var host = document.getElementById("hfHubRecentesList");
    if (!host) return;
    var lista = lerRecentes();
    host.innerHTML = lista.map(function (c) {
      return '<button type="button" class="hf-hub-city-chip" data-hub-recent-cod="' + escHtml(c.codigo) +
        '" data-hub-recent-nome="' + escHtml(c.nome) + '" data-hub-recent-uf="' + escHtml(c.uf) + '">' +
        escHtml(c.nome) + ' · ' + escHtml(c.uf) + '</button>';
    }).join("");
  }

  function injetarEstilos() {
    if (document.getElementById(STYLE_ID)) return;
    var css = "" +
      "html body.is-hub-mode {" +
      "  background:" +
      "    radial-gradient(ellipse at 86% 6%, rgba(0, 127, 115, 0.42) 0%, transparent 52%)," +
      "    radial-gradient(ellipse at 14% 94%, rgba(0, 127, 115, 0.20) 0%, transparent 48%)," +
      "    linear-gradient(135deg, #0B1F29 0%, #102C3A 54%, #144B59 100%) !important;" +
      "  background-attachment: fixed !important;" +
      "}" +
      "body.is-hub-mode #ibsBootOverlay," +
      "body.hf-hub-standalone-open #ibsBootOverlay," +
      "body.is-hub-mode #ibsMacToolbar," +
      "body.is-hub-mode #ibsAutoPainelWidgets { display: none !important; }" +
      "#hfInitialHubView[hidden] { display: none !important; }" +
      "#hfInitialHubView {" +
      "  min-height: 100vh;" +
      "  background:" +
      "    radial-gradient(ellipse at 86% 6%, rgba(0, 127, 115, 0.42) 0%, transparent 52%)," +
      "    radial-gradient(ellipse at 14% 94%, rgba(0, 127, 115, 0.20) 0%, transparent 48%)," +
      "    linear-gradient(135deg, #0B1F29 0%, #102C3A 54%, #144B59 100%);" +
      "  background-attachment: fixed;" +
      "  color: #FFFFFF;" +
      "  font-family: var(--hf-font-family);" +
      "  display: flex;" +
      "  flex-direction: column;" +
      "}" +
      ".hf-hub-topbar {" +
      "  height: 64px;" +
      "  padding: 0 clamp(18px, 4vw, 48px);" +
      "  background: rgba(11, 31, 41, 0.34);" +
      "  backdrop-filter: blur(14px);" +
      "  -webkit-backdrop-filter: blur(14px);" +
      "  border-bottom: 1px solid rgba(255, 255, 255, 0.08);" +
      "  display: flex;" +
      "  align-items: center;" +
      "  justify-content: space-between;" +
      "  gap: 14px;" +
      "  position: sticky;" +
      "  top: 0;" +
      "  z-index: 60;" +
      "}" +
      ".hf-hub-brand {" +
      "  display: flex;" +
      "  align-items: center;" +
      "  gap: 11px;" +
      "}" +
      ".hf-hub-logo {" +
      "  width: 32px;" +
      "  height: 32px;" +
      "  border-radius: 9px;" +
      "  background: linear-gradient(135deg, #007F73 0%, #0EA5E9 100%);" +
      "  display: grid;" +
      "  place-items: center;" +
      "  color: #FFFFFF;" +
      "  flex: none;" +
      "  box-shadow: 0 4px 12px rgba(0, 127, 115, 0.28);" +
      "}" +
      ".hf-hub-brand-txt { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }" +
      ".hf-hub-brand h1 {" +
      "  margin: 0;" +
      "  font-size: var(--hf-fs-secao);" +
      "  font-weight: 700;" +
      "  letter-spacing: -0.02em;" +
      "  color: #FFFFFF;" +
      "}" +
      ".hf-hub-brand span {" +
      "  font-size: var(--hf-fs-controle);" +
      "  font-weight: 600;" +
      "  color: #86DCC3;" +
      "  letter-spacing: 0.01em;" +
      "}" +
      ".hf-hub-user-wrap {" +
      "  position: relative;" +
      "  display: flex;" +
      "  align-items: center;" +
      "  gap: 12px;" +
      "}" +
      ".hf-hub-base-pill {" +
      "  display: inline-flex;" +
      "  align-items: center;" +
      "  gap: 7px;" +
      "  padding: 5px 12px;" +
      "  border-radius: 999px;" +
      "  background: rgba(255, 255, 255, 0.06);" +
      "  border: 1px solid rgba(255, 255, 255, 0.12);" +
      "  color: #CFE6E4;" +
      "  font-size: var(--hf-fs-nota);" +
      "  font-weight: 600;" +
      "  white-space: nowrap;" +
      "}" +
      ".hf-hub-base-pill i {" +
      "  width: 7px;" +
      "  height: 7px;" +
      "  border-radius: 50%;" +
      "  background: #F59E0B;" +
      "  display: inline-block;" +
      "}" +
      ".hf-hub-base-pill.is-ready {" +
      "  background: rgba(134, 220, 195, 0.10);" +
      "  border-color: rgba(134, 220, 195, 0.28);" +
      "  color: #BDE4DA;" +
      "}" +
      ".hf-hub-base-pill.is-ready i { background: #86DCC3; }" +
      ".hf-hub-avatar-btn {" +
      "  width: 38px;" +
      "  height: 38px;" +
      "  padding: 0;" +
      "  border-radius: 50%;" +
      "  border: 1.5px solid rgba(134, 220, 195, 0.45);" +
      "  background: rgba(255, 255, 255, 0.08);" +
      "  color: #FFFFFF;" +
      "  display: grid;" +
      "  place-items: center;" +
      "  cursor: pointer;" +
      "  transition: transform 0.15s ease, background 0.15s ease, border-color 0.15s ease;" +
      "}" +
      ".hf-hub-avatar-btn:hover {" +
      "  background: rgba(134, 220, 195, 0.18);" +
      "  border-color: #86DCC3;" +
      "  transform: translateY(-1px);" +
      "}" +
      ".hf-hub-menu {" +
      "  position: absolute;" +
      "  top: calc(100% + 10px);" +
      "  right: 0;" +
      "  width: 244px;" +
      "  background: #FFFFFF;" +
      "  border: 1px solid #DCE5EC;" +
      "  border-radius: 14px;" +
      "  box-shadow: 0 18px 38px rgba(5, 16, 22, 0.32);" +
      "  padding: 12px;" +
      "  z-index: 80;" +
      "}" +
      ".hf-hub-menu[hidden] { display: none !important; }" +
      ".hf-hub-menu-info {" +
      "  padding: 4px 6px 10px;" +
      "  margin-bottom: 8px;" +
      "  border-bottom: 1px solid #EAF0F4;" +
      "}" +
      ".hf-hub-menu-info strong { display: block; font-size: var(--hf-fs-texto); color: #0F1F2E; }" +
      ".hf-hub-menu-info small { display: block; font-size: var(--hf-fs-controle); color: #536B78; margin-top: 2px; }" +
      ".hf-hub-menu button {" +
      "  width: 100%;" +
      "  text-align: left;" +
      "  padding: 9px 10px;" +
      "  border: 0;" +
      "  border-radius: 8px;" +
      "  background: transparent;" +
      "  color: #0F1F2E;" +
      "  font-size: var(--hf-fs-texto);" +
      "  font-weight: 600;" +
      "  cursor: pointer;" +
      "}" +
      ".hf-hub-menu button:hover { background: #F1F6F9; color: #007F73; }" +
      ".hf-hub-menu button.is-danger { color: #B8434F; }" +
      ".hf-hub-menu button.is-danger:hover { background: #FDF2F3; color: #9F1239; }" +
      ".hf-hub-main {" +
      "  flex: 1 1 auto;" +
      "  width: 100%;" +
      "  max-width: 1120px;" +
      "  margin: 0 auto;" +
      "  padding: clamp(28px, 5vh, 52px) clamp(18px, 3.5vw, 38px) 64px;" +
      "  display: flex;" +
      "  flex-direction: column;" +
      "  gap: clamp(28px, 4vh, 40px);" +
      "}" +
      "/* === Busca Central Minimalista · Diagnóstico Municipal === */" +
      ".hf-hub-hero {" +
      "  position: relative;" +
      "  width: 100%;" +
      "  max-width: 700px;" +
      "  margin: 0 auto;" +
      "  padding: 6px 0 4px;" +
      "  text-align: center;" +
      "  display: flex;" +
      "  flex-direction: column;" +
      "  align-items: center;" +
      "}" +
      ".hf-hub-hero h2 {" +
      "  margin: 0 0 10px;" +
      "  font-size: var(--hf-fs-capa);" +
      "  font-weight: 800;" +
      "  letter-spacing: -0.03em;" +
      "  line-height: 1.1;" +
      "  color: #FFFFFF;" +
      "}" +
      ".hf-hub-hero-desc {" +
      "  margin: 0 auto 24px;" +
      "  color: #BBD8D6;" +
      "  font-size: var(--hf-fs-texto);" +
      "  line-height: 1.5;" +
      "  max-width: 56ch;" +
      "  font-weight: 400;" +
      "  text-align: center;" +
      "}" +
      ".hf-hub-search-row {" +
      "  width: 100%;" +
      "  display: flex;" +
      "  align-items: stretch;" +
      "  gap: 8px;" +
      "  padding: 6px;" +
      "  border-radius: 16px;" +
      "  background: #FFFFFF;" +
      "  box-shadow: 0 18px 42px rgba(5, 16, 22, 0.30), 0 0 0 1px rgba(255, 255, 255, 0.14);" +
      "}" +
      ".hf-hub-search-box {" +
      "  position: relative;" +
      "  flex: 1 1 auto;" +
      "  min-width: 0;" +
      "  text-align: left;" +
      "}" +
      ".hf-hub-search-icon {" +
      "  position: absolute;" +
      "  left: 14px;" +
      "  top: 50%;" +
      "  transform: translateY(-50%);" +
      "  color: #64748B;" +
      "  pointer-events: none;" +
      "  display: grid;" +
      "  place-items: center;" +
      "}" +
      "#hfHubCityInput {" +
      "  width: 100%;" +
      "  height: 46px;" +
      "  padding: 0 14px 0 42px;" +
      "  border-radius: 11px;" +
      "  border: 0;" +
      "  background: transparent;" +
      "  color: #0F1F2E;" +
      "  font-size: var(--hf-fs-texto);" +
      "  font-weight: 500;" +
      "  box-shadow: none;" +
      "}" +
      "#hfHubCityInput::placeholder { color: #64748B; font-weight: 400; }" +
      "#hfHubCityInput:focus { outline: none; }" +
      ".hf-hub-search-row:focus-within {" +
      "  box-shadow: 0 18px 42px rgba(5, 16, 22, 0.34), 0 0 0 3px rgba(134, 220, 195, 0.52);" +
      "}" +
      "#hfHubCityList {" +
      "  position: absolute;" +
      "  top: calc(100% + 12px);" +
      "  left: -6px;" +
      "  right: -6px;" +
      "  z-index: 95;" +
      "  margin: 0;" +
      "  padding: 6px;" +
      "  list-style: none;" +
      "  max-height: 270px;" +
      "  overflow-y: auto;" +
      "  background: #FFFFFF;" +
      "  color: #0F1F2E;" +
      "  border: 1px solid #C7D5DF;" +
      "  border-radius: 14px;" +
      "  box-shadow: 0 20px 44px rgba(5, 16, 22, 0.34);" +
      "  text-align: left;" +
      "}" +
      "#hfHubCityList[hidden] { display: none !important; }" +
      "#hfHubCityList li {" +
      "  display: flex;" +
      "  align-items: center;" +
      "  justify-content: space-between;" +
      "  gap: 10px;" +
      "  padding: 9px 12px;" +
      "  border-radius: 9px;" +
      "  cursor: pointer;" +
      "  font-size: var(--hf-fs-texto);" +
      "  font-weight: 600;" +
      "}" +
      "#hfHubCityList li small { font-size: var(--hf-fs-nota); font-weight: 500; color: #64748B; font-variant-numeric: tabular-nums; }" +
      "#hfHubCityList li:hover," +
      "#hfHubCityList li[aria-selected=\"true\"] { background: #E6F4F1; color: #00665C; }" +
      ".hf-hub-hero-cta {" +
      "  height: 46px;" +
      "  padding: 0 22px;" +
      "  border-radius: 11px;" +
      "  border: 0;" +
      "  background: #007F73;" +
      "  color: #FFFFFF;" +
      "  font-size: var(--hf-fs-texto);" +
      "  font-weight: 700;" +
      "  cursor: pointer;" +
      "  white-space: nowrap;" +
      "  transition: background 0.15s ease, transform 0.15s ease;" +
      "}" +
      ".hf-hub-hero-cta:hover { background: #006B61; }" +
      "#hfHubCityStatus {" +
      "  margin: 10px 0 0;" +
      "  font-size: var(--hf-fs-controle);" +
      "  color: #FFD3B3;" +
      "  min-height: 0;" +
      "}" +
      "#hfHubCityStatus:empty { display: none; }" +
      ".hf-hub-divider {" +
      "  height: 1px;" +
      "  width: 100%;" +
      "  background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.14) 18%, rgba(255, 255, 255, 0.14) 82%, transparent 100%);" +
      "  border: 0;" +
      "  margin: -4px 0;" +
      "}" +
      "/* === Seções Clean sobre fundo verde-petróleo === */" +
      ".hf-hub-pillar { display: flex; flex-direction: column; gap: 16px; }" +
      ".hf-hub-pillar-head {" +
      "  display: flex;" +
      "  align-items: center;" +
      "  justify-content: center;" +
      "  text-align: center;" +
      "}" +
      ".hf-hub-pillar h3 {" +
      "  margin: 0;" +
      "  font-size: var(--hf-fs-secao);" +
      "  font-weight: 700;" +
      "  letter-spacing: -0.015em;" +
      "  color: #FFFFFF;" +
      "  text-align: center;" +
      "}" +
      "/* Guia da Reforma: 5 cards clean centralizados sem box nos ícones */" +
      ".hf-hub-guia-grid {" +
      "  display: grid;" +
      "  grid-template-columns: repeat(5, minmax(0, 1fr));" +
      "  gap: 14px;" +
      "}" +
      ".hf-hub-guia-card {" +
      "  background: rgba(255, 255, 255, 0.055);" +
      "  border: 1px solid rgba(255, 255, 255, 0.11);" +
      "  border-radius: 16px;" +
      "  padding: 24px 14px 22px;" +
      "  min-height: 186px;" +
      "  backdrop-filter: blur(8px);" +
      "  -webkit-backdrop-filter: blur(8px);" +
      "  display: flex;" +
      "  flex-direction: column;" +
      "  align-items: center;" +
      "  justify-content: center;" +
      "  gap: 14px;" +
      "  text-align: center;" +
      "  cursor: pointer;" +
      "  color: #FFFFFF;" +
      "  transition: transform 0.16s ease, background 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;" +
      "}" +
      ".hf-hub-guia-card:hover," +
      ".hf-hub-guia-card:focus-visible {" +
      "  transform: translateY(-2px);" +
      "  background: rgba(255, 255, 255, 0.105);" +
      "  border-color: rgba(134, 220, 195, 0.55);" +
      "  box-shadow: 0 14px 30px rgba(5, 16, 22, 0.24);" +
      "  outline: none;" +
      "}" +
      ".hf-hub-guia-icon {" +
      "  width: 64px;" +
      "  height: 64px;" +
      "  padding: 0;" +
      "  border: 0;" +
      "  border-radius: 0;" +
      "  background: transparent;" +
      "  display: grid;" +
      "  place-items: center;" +
      "  flex: none;" +
      "}" +
      ".hf-hub-guia-icon svg { width: 100%; height: 100%; display: block; transition: transform 0.18s ease; }" +
      ".hf-hub-guia-card:hover .hf-hub-guia-icon svg { transform: scale(1.06); }" +
      ".hf-hub-guia-card strong {" +
      "  font-size: var(--hf-fs-texto);" +
      "  font-weight: 700;" +
      "  line-height: 1.32;" +
      "  color: #FFFFFF;" +
      "  text-align: center;" +
      "  text-wrap: balance;" +
      "  width: 100%;" +
      "}" +
      "/* Conteúdo & Normas: 2 cards horizontais clean */" +
      ".hf-hub-conteudo-grid {" +
      "  display: grid;" +
      "  grid-template-columns: repeat(2, minmax(0, 1fr));" +
      "  gap: 14px;" +
      "}" +
      ".hf-hub-conteudo-card {" +
      "  background: rgba(255, 255, 255, 0.055);" +
      "  border: 1px solid rgba(255, 255, 255, 0.11);" +
      "  border-radius: 15px;" +
      "  padding: 18px 20px;" +
      "  backdrop-filter: blur(8px);" +
      "  -webkit-backdrop-filter: blur(8px);" +
      "  display: flex;" +
      "  align-items: center;" +
      "  gap: 16px;" +
      "  text-align: left;" +
      "  cursor: pointer;" +
      "  color: #FFFFFF;" +
      "  transition: transform 0.16s ease, background 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;" +
      "}" +
      ".hf-hub-conteudo-card:hover," +
      ".hf-hub-conteudo-card:focus-visible {" +
      "  transform: translateY(-2px);" +
      "  background: rgba(255, 255, 255, 0.105);" +
      "  border-color: rgba(134, 220, 195, 0.55);" +
      "  box-shadow: 0 14px 30px rgba(5, 16, 22, 0.24);" +
      "  outline: none;" +
      "}" +
      ".hf-hub-conteudo-icon {" +
      "  width: 48px;" +
      "  height: 48px;" +
      "  padding: 8px;" +
      "  border-radius: 12px;" +
      "  background: rgba(134, 220, 195, 0.10);" +
      "  border: 1px solid rgba(134, 220, 195, 0.18);" +
      "  display: grid;" +
      "  place-items: center;" +
      "  flex: none;" +
      "}" +
      ".hf-hub-conteudo-icon svg { width: 100%; height: 100%; display: block; }" +
      ".hf-hub-conteudo-body { display: flex; flex-direction: column; gap: 3px; min-width: 0; flex: 1; }" +
      ".hf-hub-conteudo-body strong { font-size: var(--hf-fs-cartao); font-weight: 700; color: #FFFFFF; }" +
      ".hf-hub-conteudo-body span { font-size: var(--hf-fs-controle); line-height: 1.44; color: #B4D2D1; }" +
      ".hf-hub-conteudo-arrow {" +
      "  flex: none;" +
      "  font-size: var(--hf-fs-secao);" +
      "  font-weight: 600;" +
      "  color: #86DCC3;" +
      "  opacity: 0.82;" +
      "  transition: transform 0.16s ease, opacity 0.16s ease;" +
      "}" +
      ".hf-hub-conteudo-card:hover .hf-hub-conteudo-arrow { transform: translateX(3px); opacity: 1; }" +
      "@media (max-width: 1020px) {" +
      "  .hf-hub-guia-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }" +
      "}" +
      "@media (max-width: 720px) {" +
      "  .hf-hub-topbar { height: 60px; }" +
      "  .hf-hub-base-pill { display: none; }" +
      "  .hf-hub-search-row { flex-direction: column; padding: 8px; }" +
      "  .hf-hub-hero-cta { width: 100%; }" +
      "  .hf-hub-guia-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }" +
      "  .hf-hub-conteudo-grid { grid-template-columns: 1fr; }" +
      "}" +
      "@media (max-width: 460px) {" +
      "  .hf-hub-guia-grid { grid-template-columns: 1fr; }" +
      "}" +
      "/* ===== Barra lateral por contexto (Municipal vs. Guia da Reforma vs. Conteúdo & Normas) ===== */" +
      "#hfLeftSidebar .hf-sidebar-sep-label.hf-sb-group-first { padding-top: 2px !important; margin-top: 0 !important; border-top: 0 !important; }" +
      "body.hf-ctx-guia #hfLeftSidebar," +
      "body.hf-ctx-conteudo #hfLeftSidebar," +
      "body.hf-ctx-guia #hfBtnToggleSidebar," +
      "body.hf-ctx-conteudo #hfBtnToggleSidebar {" +
      "  display: none !important;" +
      "}" +
      "body.hf-ctx-guia .hf-app-shell," +
      "body.hf-ctx-guia .hf-app-shell.is-collapsed," +
      "body.hf-ctx-conteudo .hf-app-shell," +
      "body.hf-ctx-conteudo .hf-app-shell.is-collapsed {" +
      "  grid-template-columns: minmax(0, 1fr) !important;" +
      "}" +
      "/* Libera módulos standalone mesmo quando body ainda possui hf-scenario-locked */" +
      "body.hf-hub-standalone-open #hfDashboardView main > section[data-hf-flow=\"standalone\"]:not(#projecao):not([hidden]) {" +
      "  display: block !important;" +
      "}" +
      "body.hf-hub-standalone-open #hfDashboardView main > section[data-hf-flow=\"scroll\"] {" +
      "  display: none !important;" +
      "}" +
      "body.hf-hub-standalone-open #hfDashboardView header.capa.hf-slim-context {" +
      "  display: none !important;" +
      "}" +
      "/* Seletor de 3 Pilares no cabeçalho superior */" +
      ".hf-top-ctx-nav {" +
      "  display: inline-flex;" +
      "  align-items: center;" +
      "  gap: 4px;" +
      "  padding: 3px;" +
      "  border-radius: 10px;" +
      "  background: rgba(255, 255, 255, 0.08);" +
      "  border: 1px solid rgba(255, 255, 255, 0.14);" +
      "}" +
      ".hf-top-ctx-btn {" +
      "  border: 0;" +
      "  background: transparent;" +
      "  color: #CFE6E2;" +
      "  font-size: var(--hf-fs-nota);" +
      "  font-weight: 600;" +
      "  padding: 5px 11px;" +
      "  border-radius: 7px;" +
      "  cursor: pointer;" +
      "  white-space: nowrap;" +
      "  transition: background 0.15s ease, color 0.15s ease;" +
      "}" +
      ".hf-top-ctx-btn:hover { background: rgba(255, 255, 255, 0.12); color: #FFFFFF; }" +
      ".hf-top-ctx-btn.is-active," +
      ".hf-top-ctx-btn[aria-current=\"page\"] {" +
      "  background: #007F73;" +
      "  color: #FFFFFF;" +
      "  font-weight: 700;" +
      "  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.22);" +
      "}" +
      "@media (max-width: 1260px) { #hfTopHeader .hf-top-user { display: none !important; } }" +
      "@media (max-width: 1080px) { #hfTopHeader .hf-top-badge { display: none !important; } }" +
      "@media (max-width: 900px) { .hf-top-ctx-nav { display: none !important; } }" +
      "/* Barra horizontal contextual (Guia da Reforma / Conteúdo & Normas) */" +
      ".hf-hub-back-strip {" +
      "  display: none;" +
      "  flex-wrap: wrap;" +
      "  align-items: center;" +
      "  justify-content: space-between;" +
      "  gap: 10px 14px;" +
      "  margin: 0 0 18px;" +
      "  padding: 10px 12px;" +
      "  background: #FFFFFF;" +
      "  border: 1px solid #DCE5EC;" +
      "  border-radius: 12px;" +
      "  box-shadow: 0 2px 8px rgba(15, 41, 55, 0.04);" +
      "}" +
      "body.hf-ctx-guia .hf-hub-back-strip," +
      "body.hf-ctx-conteudo .hf-hub-back-strip { display: flex; }" +
      ".hf-hub-back-btn {" +
      "  display: inline-flex;" +
      "  align-items: center;" +
      "  gap: 6px;" +
      "  padding: 6px 12px;" +
      "  border-radius: 8px;" +
      "  border: 1px solid #CBD8E0;" +
      "  background: #F8FAFC;" +
      "  color: #0F1F2E;" +
      "  font-size: var(--hf-fs-controle);" +
      "  font-weight: 600;" +
      "  cursor: pointer;" +
      "  white-space: nowrap;" +
      "}" +
      ".hf-hub-back-btn:hover { background: #E8F5F3; border-color: #0D8576; color: #0D8576; }" +
      ".hf-ctx-pills {" +
      "  display: flex;" +
      "  flex-wrap: wrap;" +
      "  align-items: center;" +
      "  gap: 6px;" +
      "}" +
      ".hf-ctx-pill {" +
      "  border: 1px solid #DCE5EC;" +
      "  background: #F4F7F9;" +
      "  color: #334155;" +
      "  padding: 6px 12px;" +
      "  border-radius: 999px;" +
      "  font-size: var(--hf-fs-controle);" +
      "  font-weight: 600;" +
      "  cursor: pointer;" +
      "  white-space: nowrap;" +
      "  transition: all 0.15s ease;" +
      "}" +
      ".hf-ctx-pill:hover { background: #E6F4F1; border-color: #9AD0C5; color: #007F73; }" +
      ".hf-ctx-pill.is-active," +
      ".hf-ctx-pill[aria-selected=\"true\"] {" +
      "  background: #102C3A;" +
      "  border-color: #102C3A;" +
      "  color: #FFFFFF;" +
      "  font-weight: 700;" +
      "  box-shadow: 0 2px 6px rgba(16, 44, 58, 0.16);" +
      "}" +
      "@media print { #hfInitialHubView, .hf-hub-back-strip, .hf-top-ctx-nav { display: none !important; } }";

    var style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = css;
    document.head.appendChild(style);
  }

  function injetarSecaoFundoCompensacao() {
    var fndrSec = document.getElementById("fundoDesenvolvimentoRegional");
    if (fndrSec && !document.getElementById("fundoCompensacao")) {
      var sec = document.createElement("section");
      sec.id = "fundoCompensacao";
      sec.className = "nt-section";
      sec.setAttribute("aria-labelledby", "tituloFcbf");
      sec.setAttribute("data-hf-flow", "standalone");
      sec.hidden = true;
      sec.innerHTML = "" +
        '<div class="nt-page-head">' +
        '  <div>' +
        '    <span class="nt-eyebrow">EC 132/2023, art. 12 · LC 214/2025, arts. 384 a 405 · Portaria RFB nº 635/2025</span>' +
        '    <h2 id="tituloFcbf">Fundo de Compensação de Benefícios Fiscais ou Financeiro-Fiscais (FCBF)</h2>' +
        '    <p class="nt-sub">Mecanismo transitório da União de R$ 160 bilhões (2025–2032) para compensar pessoas jurídicas titulares de benefícios onerosos de ICMS durante a extinção gradual do imposto.</p>' +
        '  </div>' +
        '  <div class="nt-head-actions"><span class="nt-badge-cen">LC 214/2025 · 2025–2032</span></div>' +
        '</div>' +
        '<div class="nt-kpi-grid">' +
        '  <div class="nt-kpi is-accent"><small>Dotação Total da União</small><strong>R$ 160 bi</strong><span>Valores nominais de 2023 corrigidos pelo IPCA até o exercício do aporte</span></div>' +
        '  <div class="nt-kpi is-accent"><small>Janela de Aportes</small><strong>2025 a 2032</strong><span>Aportes anuais da União com pico de R$ 32 bi em 2028 e 2029</span></div>' +
        '  <div class="nt-kpi"><small>Data de Corte Legal</small><strong>31/05/2023</strong><span>Alcança benefícios onerosos de ICMS concedidos até essa data e convalidados (LC 160/2017)</span></div>' +
        '  <div class="nt-kpi"><small>Órgão Habilitador</small><strong>Receita Federal</strong><span>Habilitação regulada pela Portaria RFB nº 635/2025 para ressarcimento entre 2029 e 2032</span></div>' +
        '</div>' +
        '<article class="nt-card">' +
        '  <div class="nt-card-head"><div><span class="nt-eyebrow">Cronograma Constitucional · EC 132/2023, art. 12</span>' +
        '  <h3>Aportes Anuais da União ao FCBF (R$ bilhões de 2023 + IPCA)</h3>' +
        '  <small>Os recursos são acumulados a partir de 2025 para lastrear as compensações pagas às empresas entre 2029 e 2032, acompanhando a redução linear do ICMS.</small></div></div>' +
        '  <div class="nt-phaseout-strip" role="list" aria-label="Cronograma anual de aportes da União ao FCBF">' +
        '    <div class="nt-phase-step" role="listitem"><span>2025</span><strong>R$ 8 bi</strong><small>Início</small></div>' +
        '    <div class="nt-phase-step" role="listitem"><span>2026</span><strong>R$ 16 bi</strong><small>Acumulação</small></div>' +
        '    <div class="nt-phase-step" role="listitem"><span>2027</span><strong>R$ 24 bi</strong><small>Acumulação</small></div>' +
        '    <div class="nt-phase-step is-full" role="listitem"><span>2028</span><strong>R$ 32 bi</strong><small>Pico</small></div>' +
        '    <div class="nt-phase-step is-full" role="listitem"><span>2029</span><strong>R$ 32 bi</strong><small>Início pagamentos</small></div>' +
        '    <div class="nt-phase-step" role="listitem"><span>2030</span><strong>R$ 24 bi</strong><small>−20% ICMS</small></div>' +
        '    <div class="nt-phase-step" role="listitem"><span>2031</span><strong>R$ 16 bi</strong><small>−30% ICMS</small></div>' +
        '    <div class="nt-phase-step is-end" role="listitem"><span>2032</span><strong>R$ 8 bi</strong><small>Encerramento</small></div>' +
        '  </div>' +
        '</article>' +
        '<div class="nt-two-col">' +
        '  <article class="nt-card nt-concept-card is-teal">' +
        '    <div class="nt-card-tag">Requisitos de Elegibilidade · LC 214/2025, arts. 384–392</div>' +
        '    <h3>Quem tem direito à compensação</h3>' +
        '    <ul class="nt-list">' +
        '      <li><strong>Benefícios onerosos de ICMS:</strong> incentivos concedidos por prazo certo e sob condição onerosa (ex.: investimentos, geração de empregos ou contrapartidas financeiras) regularmente registrados e depositados no CONFAZ nos termos da LC 160/2017.</li>' +
        '      <li><strong>Marco temporal:</strong> benefícios instituídos até <strong>31 de maio de 2023</strong> com vigência que alcance o período de 2029 a 2032.</li>' +
        '      <li><strong>Habilitação prévia:</strong> requerimento formal à Secretaria Especial da Receita Federal do Brasil (RFB), observando o rito documental da Portaria RFB nº 635/2025.</li>' +
        '    </ul>' +
        '  </article>' +
        '  <article class="nt-card nt-concept-card is-navy">' +
        '    <div class="nt-card-tag">Diferença em relação ao FNDR</div>' +
        '    <h3>FCBF × FNDR na Reforma Tributária</h3>' +
        '    <ul class="nt-list">' +
        '      <li><strong>Destinatário:</strong> o FCBF compensa diretamente <strong>empresas titulares de incentivos onerosos de ICMS</strong> pela perda gradual dos benefícios entre 2029 e 2032; o FNDR transfere recursos aos <strong>Estados e ao DF</strong>.</li>' +
        '      <li><strong>Duração:</strong> o FCBF é <strong>temporário</strong> (encerra-se com a extinção do ICMS em 2032); o FNDR é <strong>permanente</strong> (R$ 60 bi/ano a partir de 2043).</li>' +
        '      <li><strong>Impacto municipal:</strong> o FCBF não é financiado com recursos do IBS nem deduzido da cota-parte municipal — é integralmente custeado pelo Orçamento da União.</li>' +
        '    </ul>' +
        '  </article>' +
        '</div>';
      fndrSec.insertAdjacentElement("afterend", sec);
    }


  }

  function atualizarDadosUsuarioHub() {
    var nome = "Assinante";
    var plano = "Plano Corporativo";
    var u = window.__HF_USER_ATUAL__;
    if (u) {
      if (u.nome) nome = u.nome;
      if (u.role === "admin") plano = "Administrador";
      else if (u.plano) plano = "Plano " + u.plano;
    }
    var elNome = document.getElementById("hfHubUserName");
    var elPlano = document.getElementById("hfHubUserPlan");
    if (elNome) elNome.textContent = nome;
    if (elPlano) elPlano.textContent = plano;
  }

  function vincularBuscaHub(hub) {
    var inp = hub.querySelector("#hfHubCityInput");
    var lista = hub.querySelector("#hfHubCityList");
    var status = hub.querySelector("#hfHubCityStatus");
    var btnAbrir = hub.querySelector("#hfHubOpenDiagBtn");
    if (!inp || !lista || !btnAbrir) return;

    var resultados = [];
    var idxAtivo = -1;

    function fecharLista() {
      lista.hidden = true;
      inp.setAttribute("aria-expanded", "false");
      idxAtivo = -1;
    }

    function destacar(novoIdx) {
      var itens = lista.querySelectorAll("li");
      if (!itens.length) { idxAtivo = -1; return; }
      idxAtivo = Math.max(0, Math.min(itens.length - 1, novoIdx));
      itens.forEach(function (li, i) {
        var sel = i === idxAtivo;
        li.setAttribute("aria-selected", String(sel));
        if (sel) li.scrollIntoView({ block: "nearest" });
      });
    }

    function pesquisar(abrirDropdown) {
      var termo = normalizarTexto(inp.value);
      if (status) status.textContent = "";
      if (!termo) {
        resultados = [];
        fecharLista();
        return;
      }

      var cat = carregarCatalogoHub();
      if (!cat.length) {
        resultados = [];
        fecharLista();
        if (status) status.textContent = "Carregando catálogo de municípios…";
        return;
      }

      var exatos = [];
      var prefixos = [];
      var outros = [];
      for (var i = 0; i < cat.length; i++) {
        var item = cat[i];
        if (termo === item.codStr || termo === item.chaveNorm || termo === item.nomeNorm) exatos.push(item);
        else if (item.chaveNorm.indexOf(termo) === 0 || item.codStr.indexOf(termo) === 0) prefixos.push(item);
        else if (item.chaveNorm.indexOf(termo) !== -1) outros.push(item);
      }
      resultados = exatos.concat(prefixos, outros).slice(0, 30);

      if (!resultados.length) {
        fecharLista();
        if (status) status.textContent = "Município não encontrado. Confira o nome ou o código IBGE.";
        return;
      }

      lista.innerHTML = resultados.map(function (c, idx) {
        return '<li role="option" aria-selected="' + (idx === 0 ? "true" : "false") + '" data-hub-res-idx="' + idx + '">' +
          '<span>' + escHtml(c.rotulo) + '</span><small>IBGE ' + escHtml(c.codStr) + '</small></li>';
      }).join("");

      idxAtivo = 0;
      if (abrirDropdown !== false) {
        lista.hidden = false;
        inp.setAttribute("aria-expanded", "true");
      }
    }

    function escolher(item) {
      fecharLista();
      resultados = [];
      selecionarCidadeHub(item);
      if (status) status.textContent = "";
    }

    function resolverBusca() {
      if (!normalizarTexto(inp.value)) return true;
      if (!resultados.length) pesquisar(false);
      var alvo = resultados[idxAtivo] || resultados[0];
      if (!alvo) { inp.focus(); return false; }
      escolher(alvo);
      return true;
    }

    hub.addEventListener("click", function (ev) {
      var card = ev.target.closest("[data-trilha-etapa]");
      if (!card || !resolverBusca()) return;
      abrirEtapa(card.dataset.trilhaEtapa, { cidade: CIDADE_HUB });
    });

    inp.addEventListener("input", function () { pesquisar(true); });
    inp.addEventListener("focus", function () {
      if (inp.value.trim()) pesquisar(true);
    });
    inp.addEventListener("keydown", function (ev) {
      if (ev.key === "ArrowDown") {
        if (!lista.hidden) { ev.preventDefault(); destacar(idxAtivo + 1); }
      } else if (ev.key === "ArrowUp") {
        if (!lista.hidden) { ev.preventDefault(); destacar(idxAtivo - 1); }
      } else if (ev.key === "Enter") {
        ev.preventDefault();
        if (inp.value.trim()) resolverBusca();
        else btnAbrir.click();
      } else if (ev.key === "Escape") {
        fecharLista();
      }
    });

    lista.addEventListener("mousedown", function (ev) { ev.preventDefault(); });
    lista.addEventListener("click", function (ev) {
      var li = ev.target.closest("[data-hub-res-idx]");
      if (!li) return;
      var item = resultados[Number(li.getAttribute("data-hub-res-idx"))];
      if (item) {
        escolher(item);
      }
    });

    btnAbrir.addEventListener("click", function () {
      if (resolverBusca()) abrirDiagnosticoParaCidade(CIDADE_HUB);
    });

    document.addEventListener("click", function (ev) {
      var wrap = hub.querySelector(".hf-hub-search-box");
      if (!lista.hidden && wrap && !wrap.contains(ev.target)) {
        fecharLista();
      }
    });

    // Se a base terminar de carregar enquanto o usuário já digitou no campo, atualiza resultados automaticamente
    window.addEventListener("painel-ibs-pronto", function () {
      atualizarStatusBaseHub();
      if (document.body.classList.contains("is-hub-mode") && inp.value.trim()) {
        pesquisar(document.activeElement === inp);
      }
    });
  }

  function construirHub() {
    if (document.getElementById(HUB_ID)) return document.getElementById(HUB_ID);

    var hub = document.createElement("div");
    hub.id = HUB_ID;
    hub.hidden = true;
    hub.setAttribute("aria-label", "Painel Inicial");

    var guiaCardsHtml = MODULOS.filter(function (m) { return m.pilar === "guia"; }).map(function (m) {
      return '<button type="button" class="hf-hub-guia-card" data-hub-modulo="' + m.id + '">' +
        '<div class="hf-hub-guia-icon">' + m.icon + '</div>' +
        '<strong>' + m.titulo + '</strong>' +
        '</button>';
    }).join("");

    var conteudoCardsHtml = MODULOS.filter(function (m) { return m.pilar === "conteudo"; }).map(function (m) {
      return '<button type="button" class="hf-hub-conteudo-card" data-hub-modulo="' + m.id + '">' +
        '<div class="hf-hub-conteudo-icon">' + m.icon + '</div>' +
        '<div class="hf-hub-conteudo-body">' +
        '  <strong>' + m.titulo + '</strong>' +
        '  <span>' + m.subtitulo + '</span>' +
        '</div>' +
        '<span class="hf-hub-conteudo-arrow" aria-hidden="true">→</span>' +
        '</button>';
    }).join("");

    hub.innerHTML = "" +
      '<header class="hf-hub-topbar">' +
      '  <div class="hf-hub-brand">' +
      '    <div class="hf-hub-logo" aria-hidden="true">' +
      '      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>' +
      '    </div>' +
      '    <div class="hf-hub-brand-txt">' +
      '      <h1>Observatório IBS</h1>' +
      '    </div>' +
      '  </div>' +
      '  <div class="hf-hub-user-wrap">' +
      '    <button type="button" id="hfHubAvatarBtn" class="hf-hub-avatar-btn" aria-haspopup="menu" aria-expanded="false" aria-label="Menu do usuário">' +
      '      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#EBF7F5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '        <circle cx="12" cy="8.5" r="3.5" fill="#86DCC3" fill-opacity="0.22"/>' +
      '        <path d="M5.5 19.5C6.8 16.3 9.2 14.8 12 14.8C14.8 14.8 17.2 16.3 18.5 19.5"/>' +
      '      </svg>' +
      '    </button>' +
      '    <div id="hfHubUserMenu" class="hf-hub-menu" role="menu" hidden>' +
      '      <div class="hf-hub-menu-info">' +
      '        <strong id="hfHubUserName">Assinante</strong>' +
      '        <small id="hfHubUserPlan">Plano Corporativo</small>' +
      '      </div>' +
      '      <button type="button" role="menuitem" id="hfHubGoLanding">Página Pública</button>' +
      '      <button type="button" role="menuitem" id="hfHubLogout" class="is-danger">Sair</button>' +
      '    </div>' +
      '  </div>' +
      '</header>' +
      '<div class="hf-hub-main">' +
      '  <section class="hf-hub-hero" aria-labelledby="hfHubHeroTitle">' +
      '    <h2 id="hfHubHeroTitle">Planejamento municipal</h2>' +
      '    <p class="hf-hub-hero-desc">Escolha o município e abra uma etapa da trilha ou consulte o painel completo.</p>' +
      '    <div class="hf-hub-search-row" role="search" aria-label="Buscar município no Painel Inicial">' +
      '      <div class="hf-hub-search-box">' +
      '        <span class="hf-hub-search-icon" aria-hidden="true">' +
      '          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>' +
      '        </span>' +
      '        <input id="hfHubCityInput" type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="hfHubCityList" autocomplete="off" spellcheck="false" placeholder="Digite o nome do município ou código IBGE…">' +
      '        <ul id="hfHubCityList" role="listbox" aria-label="Municípios encontrados" hidden></ul>' +
      '      </div>' +
      '      <button type="button" id="hfHubOpenDiagBtn" class="hf-hub-hero-cta">Painel completo →</button>' +
      '    </div>' +
      '    <p id="hfHubCityStatus" role="status"></p>' +
      '  </section>' +
      '  <hr class="hf-hub-divider" aria-hidden="true">' +
      (window.hfTrilha?.cards() || "") +
      '  <section class="hf-hub-pillar" aria-labelledby="hfHubPilar2Title">' +
      '    <div class="hf-hub-pillar-head">' +
      '      <h3 id="hfHubPilar2Title">Guia da Reforma Tributária</h3>' +
      '    </div>' +
      '    <div class="hf-hub-guia-grid" role="navigation" aria-label="Guia da Reforma Tributária">' +
      guiaCardsHtml +
      '    </div>' +
      '  </section>' +
      '  <section class="hf-hub-pillar" aria-labelledby="hfHubPilar3Title">' +
      '    <div class="hf-hub-pillar-head">' +
      '      <h3 id="hfHubPilar3Title">Conteúdo &amp; Normas</h3>' +
      '    </div>' +
      '    <div class="hf-hub-conteudo-grid" role="navigation" aria-label="Conteúdo e Normas">' +
      conteudoCardsHtml +
      '    </div>' +
      '  </section>' +
      '</div>';

    var dv = document.getElementById("hfDashboardView");
    if (dv && dv.parentNode) dv.parentNode.insertBefore(hub, dv);
    else document.body.appendChild(hub);

    hub.addEventListener("click", function (ev) {
      var card = ev.target.closest("[data-hub-modulo]");
      if (card) {
        abrirModulo(card.getAttribute("data-hub-modulo"));
      }
    });

    var avatarBtn = document.getElementById("hfHubAvatarBtn");
    var userMenu = document.getElementById("hfHubUserMenu");
    if (avatarBtn && userMenu) {
      avatarBtn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        var aberto = !userMenu.hidden;
        userMenu.hidden = aberto;
        avatarBtn.setAttribute("aria-expanded", String(!aberto));
      });
      document.addEventListener("click", function (ev) {
        if (!userMenu.hidden && !userMenu.contains(ev.target) && ev.target !== avatarBtn) {
          userMenu.hidden = true;
          avatarBtn.setAttribute("aria-expanded", "false");
        }
      });
    }

    var goLanding = document.getElementById("hfHubGoLanding");
    if (goLanding) {
      goLanding.addEventListener("click", function () {
        userMenu.hidden = true;
        fecharHubParaLanding(false);
      });
    }
    var btnLogout = document.getElementById("hfHubLogout");
    if (btnLogout) {
      btnLogout.addEventListener("click", function () {
        userMenu.hidden = true;
        fecharHubParaLanding(true);
      });
    }

    vincularBuscaHub(hub);
    atualizarStatusBaseHub();

    return hub;
  }

  function aplicarContexto(moduloOuPane) {
    var ctx = CONTEXTO_POR_MODULO[moduloOuPane] || "municipal";
    var cl = document.body.classList;
    var classesCtx = ["hf-ctx-municipal", "hf-ctx-guia", "hf-ctx-conteudo"];
    var alvoClass = "hf-ctx-" + ctx;

    classesCtx.forEach(function (c) {
      if (c === alvoClass) {
        if (!cl.contains(c)) cl.add(c);
      } else if (cl.contains(c)) {
        cl.remove(c);
      }
    });

    if (ctx === "municipal") {
      ULTIMO_MODULO_CTX.municipal = "diagnosticoMunicipal";
    } else if (moduloOuPane) {
      ULTIMO_MODULO_CTX[ctx] = moduloOuPane;
    }

    var topNav = document.getElementById("hfTopContextNav");
    if (topNav) {
      topNav.querySelectorAll("[data-hf-ctx-switch]").forEach(function (b) {
        var ativo = b.getAttribute("data-hf-ctx-switch") === ctx;
        b.classList.toggle("is-active", ativo);
        if (ativo) b.setAttribute("aria-current", "page");
        else b.removeAttribute("aria-current");
      });
    }

    renderizarBarraContexto(ctx, moduloOuPane);
  }

  function limparClassesContexto() {
    var cl = document.body.classList;
    ["hf-ctx-municipal", "hf-ctx-guia", "hf-ctx-conteudo"].forEach(function (c) {
      if (cl.contains(c)) cl.remove(c);
    });
  }

  function renderizarBarraContexto(ctx, moduloAtivo) {
    var pillsHost = document.getElementById("hfCtxPills");
    if (!pillsHost) return;
    var lista = ABAS_CONTEXTO[ctx];
    if (!lista) {
      pillsHost.innerHTML = "";
      return;
    }
    pillsHost.innerHTML = lista.map(function (item) {
      var ativo = item.id === moduloAtivo;
      return '<button type="button" class="hf-ctx-pill' + (ativo ? " is-active" : "") + '" data-ctx-modulo="' + item.id + '" aria-selected="' + String(ativo) + '">' + item.rotulo + '</button>';
    }).join("");
  }

  function injetarBotoesRetornoNoDashboard() {
    var sbBtnHub = document.getElementById("hfSidebarBtnPainelInicial");
    if (sbBtnHub && sbBtnHub.dataset.hfHubBound !== "1") {
      sbBtnHub.dataset.hfHubBound = "1";
      sbBtnHub.addEventListener("click", function () {
        mostrarPainelInicial();
      });
    }

    var main = document.querySelector("#hfDashboardView main");
    if (main && !document.getElementById("hfHubBackStrip")) {
      var strip = document.createElement("div");
      strip.id = "hfHubBackStrip";
      strip.className = "hf-hub-back-strip";
      strip.innerHTML =
        '<button type="button" class="hf-hub-back-btn" id="hfHubBackBtn">← Painel Inicial</button>' +
        '<div id="hfCtxPills" class="hf-ctx-pills" role="tablist" aria-label="Navegação do módulo"></div>';
      main.insertBefore(strip, main.firstChild);

      strip.querySelector("#hfHubBackBtn").addEventListener("click", function () {
        mostrarPainelInicial();
      });
      strip.querySelector("#hfCtxPills").addEventListener("click", function (ev) {
        var pill = ev.target.closest("[data-ctx-modulo]");
        if (!pill) return;
        abrirModulo(pill.getAttribute("data-ctx-modulo"));
      });
    }
  }

  function mostrarPainelInicial(opts) {
    if (!acessoValidado()) return;
    MUNICIPIO_PENDENTE = PANE_PENDENTE = null;
    navegacao++;
    NAVIGANDO_DO_HUB = false;
    window.hfTrilha?.ativar(null);
    opts = opts || {};
    var hub = construirHub();
    atualizarDadosUsuarioHub();
    atualizarStatusBaseHub();
    renderizarChipsRecentes();
    atualizarCidadeHub();

    var adm = document.getElementById("hfAdminView");
    var lv = document.getElementById("hfLandingView");
    var dv = document.getElementById("hfDashboardView");
    if (adm) adm.hidden = true;
    if (lv) lv.hidden = true;
    if (dv) dv.hidden = true;
    hub.hidden = false;

    delete document.body.dataset.hfModuloAtivo;
    limparClassesContexto();
    document.body.classList.remove("is-landing-mode", "is-dashboard-mode", "is-admin-mode", "hf-hub-standalone-open");
    document.body.classList.add("is-hub-mode");
    if (window.hfAccessControl) {
      if (typeof window.hfAccessControl.sincronizarBotoesAdmin === "function") window.hfAccessControl.sincronizarBotoesAdmin();
      if (typeof window.hfAccessControl.aplicarRestricoesUI === "function") window.hfAccessControl.aplicarRestricoesUI();
    }
    if (!opts.skipHash) definirHash("#inicio");
    if (!window.__PAINEL_IBS_PRONTO__ && podeVerAba("diagnosticoMunicipal")) {
      window.SupabaseIBS?.iniciarPainel?.().catch(function () {});
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function fecharHubParaLanding(encerrarSessao) {
    MUNICIPIO_PENDENTE = PANE_PENDENTE = null;
    var hub = document.getElementById(HUB_ID);
    if (hub) hub.hidden = true;
    delete document.body.dataset.hfModuloAtivo;
    limparClassesContexto();
    document.body.classList.remove("is-hub-mode", "hf-hub-standalone-open");
    try { history.replaceState(null, "", window.location.pathname + window.location.search); } catch (_) {}

    if (typeof window.hfVoltarParaLanding === "function") {
      window.hfVoltarParaLanding(!!encerrarSessao);
      return;
    }

    var alvo = document.getElementById(encerrarSessao ? "hfBtnSairPainel" : "hfBtnVoltarLanding");
    if (alvo) {
      alvo.click();
    } else {
      var lv = document.getElementById("hfLandingView");
      var dv = document.getElementById("hfDashboardView");
      if (dv) dv.hidden = true;
      if (lv) lv.hidden = false;
      document.body.classList.remove("is-dashboard-mode");
      document.body.classList.add("is-landing-mode");
    }
  }

  function ativarSecaoManual(paneId, ehStandalone) {
    if (!podeVerAba(paneId)) return;
    var buttons = document.querySelectorAll("nav.abas-principais button[data-pane]");
    buttons.forEach(function (b) {
      b.setAttribute("aria-selected", b.getAttribute("data-pane") === paneId ? "true" : "false");
    });
    document.querySelectorAll("#hfDashboardView main > section").forEach(function (sec) {
      if (!sec.id) return;
      if (ehStandalone) {
        sec.hidden = sec.id !== paneId;
      } else {
        sec.hidden = sec.getAttribute("data-hf-flow") === "standalone" || !podeVerAba(sec.id) || window.hfTrilha?.inclui(sec.id) === false;
      }
    });
  }

  function abrirModulo(moduloId, opts) {
    opts = opts || {};
    var mod = MODULOS.find(function (m) { return m.id === moduloId; });
    if (!mod || !acessoValidado()) return;
    if (!podeVerAba(mod.id)) {
      window.hfAccessControl?.notificarAcessoRestrito?.(mod.id);
      return;
    }

    var etapa = opts.etapa && window.hfTrilha?.resolver(opts.etapa, opts.pane);
    if (opts.etapa && (mod.tipo !== "principal" || !etapa)) return;
    // Resolve a aba antes de exibir o painel ou de deixar um município pendente.
    var paneInicial = mod.pane;
    if (mod.tipo === "principal") {
      paneInicial = etapa?.alvo || opts.pane || window.hfTrilha?.resolver("ibs")?.alvo || mod.pane;
      if (!opts.pane && !podeVerAba(paneInicial)) {
        paneInicial = window.hfAccessControl?.primeiraAbaPermitida?.("municipal");
      }
      if (CONTEXTO_POR_MODULO[paneInicial] !== "municipal" || paneInicial === mod.id || !podeVerAba(paneInicial)) return;
    } else if (!podeVerAba(paneInicial)) return;
    PANE_PENDENTE = mod.tipo === "principal" ? paneInicial : null;
    MUNICIPIO_PENDENTE = mod.tipo === "principal" ? opts.cidade || null : null;

    var sequencia = ++navegacao;
    NAVIGANDO_DO_HUB = true;
    document.body.dataset.hfModuloAtivo = mod.id;
    window.hfTrilha?.ativar(opts.etapa, obterCodigoMunicipioAtivo(), opts.destino);

    var adm = document.getElementById("hfAdminView");
    var hub = document.getElementById(HUB_ID);
    var lv = document.getElementById("hfLandingView");
    var dv = document.getElementById("hfDashboardView");

    if (adm) adm.hidden = true;
    if (hub) hub.hidden = true;
    if (lv) lv.hidden = true;
    if (dv) dv.hidden = false;

    document.body.classList.remove("is-hub-mode", "is-landing-mode", "is-admin-mode");
    document.body.classList.add("is-dashboard-mode");
    aplicarContexto(mod.id);

    var STANDALONE_EXTRAS = { fundoCompensacao: true, repositorioLegislativo: true };

    if (mod.tipo === "principal") {
      document.body.classList.remove("hf-hub-standalone-open");
      garantirCenarioDestravado();
      if (!opts.skipHash) atualizarHashMunicipal(opts.etapa || opts.pane ? paneInicial : mod.id);
      ["fundoCompensacao", "repositorioLegislativo"].forEach(function (extraId) {
        var secExtra = document.getElementById(extraId);
        if (secExtra) secExtra.hidden = true;
      });
      if (opts.etapa && window.__PAINEL_IBS_PRONTO__ && MUNICIPIO_PENDENTE &&
          !aplicarMunicipioNoDashboard(MUNICIPIO_PENDENTE)) {
        municipioInvalido();
        return;
      }
      var btnAlvo = document.querySelector('nav.abas-principais button[data-pane="' + paneInicial + '"]');
      if (btnAlvo && typeof window.hfNavegarModulo === "function") {
        window.hfNavegarModulo(paneInicial, { semRolar: !!opts.etapa });
      } else {
        ativarSecaoManual(paneInicial, false);
      }
      if (window.__PAINEL_IBS_PRONTO__) {
        PANE_PENDENTE = null;
        if (etapa) window.hfTrilha.pronta();
        if (MUNICIPIO_PENDENTE) {
          setTimeout(function () {
            if (document.body.dataset.hfModuloAtivo !== mod.id || MUNICIPIO_PENDENTE !== opts.cidade || !podeVerAba(paneInicial)) return;
            aplicarMunicipioNoDashboard(opts.cidade);
            if (opts.pane && typeof window.hfNavegarModulo === "function") window.hfNavegarModulo(paneInicial, { instant: true });
          }, 60);
        }
      } else if (window.SupabaseIBS && typeof window.SupabaseIBS.iniciarPainel === "function") {
        window.SupabaseIBS.iniciarPainel().catch(function () {});
      }
    } else {
      document.body.classList.add("hf-hub-standalone-open");
      if (!opts.skipHash && MODULO_PARA_ROTA[mod.id]) {
        definirHash(MODULO_PARA_ROTA[mod.id]);
      }
      if (!STANDALONE_EXTRAS[mod.pane] && typeof window.hfNavegarModulo === "function") {
        window.hfNavegarModulo(mod.pane, { semRolar: true });
      }
      ativarSecaoManual(mod.pane, true);
      if (mod.pane === "repositorioLegislativo" && typeof window.carregarLegislacaoCGIBS === "function") {
        window.carregarLegislacaoCGIBS(false);
      }
      if (mod.pane === "novidades" && typeof window.carregarNoticiasAnalises === "function") {
        window.carregarNoticiasAnalises(false);
      }
    }

    if (window.hfAccessControl) {
      if (typeof window.hfAccessControl.sincronizarBotoesAdmin === "function") window.hfAccessControl.sincronizarBotoesAdmin();
      if (typeof window.hfAccessControl.aplicarRestricoesUI === "function") window.hfAccessControl.aplicarRestricoesUI();
    }

    var capituloInterno = opts.etapa
      ? window.hfTrilha.inclui(paneInicial) && paneInicial !== window.hfTrilha.resolver(opts.etapa)?.alvo
      : mod.tipo === "principal" && !!opts.pane;
    if (capituloInterno) {
      document.getElementById(paneInicial)?.scrollIntoView({ behavior: "instant", block: "start" });
    } else window.scrollTo({ top: 0, behavior: "instant" });
    setTimeout(function () {
      if (sequencia !== navegacao) return;
      NAVIGANDO_DO_HUB = true;
      try {
        window.dispatchEvent(new Event("resize"));
        window.dispatchEvent(new CustomEvent("hf:painel-visivel", { detail: { origem: "hub" } }));
      } finally {
        if (sequencia === navegacao) NAVIGANDO_DO_HUB = false;
      }
    }, 120);
  }

  function municipioInvalido() {
    mostrarPainelInicial({skipHash:true});
    try { history.replaceState(null, "", "#inicio"); } catch (_) {}
    var aviso = document.getElementById("hfHubCityStatus");
    if (aviso) aviso.textContent = "Município indisponível. Selecione um município no catálogo.";
  }

  function vincularInterceptadores() {
    window.addEventListener("hf:acesso-validado", function () {
      if (document.body.classList.contains("is-landing-mode")) aplicarRotaHash(window.location.hash);
    });

    // 1. Ao fazer login via #hfLoginForm, o index.html dispara hf:painel-visivel
    window.addEventListener("hf:painel-visivel", function (ev) {
      if (ev && ev.detail && ev.detail.origem === "hub") return;
      if (acessoValidado() && !NAVIGANDO_DO_HUB && !APLICANDO_ROTA) {
        var rotaAtual = parsearHash(window.location.hash);
        if (rotaAtual && rotaAtual.tipo !== "hub") {
          aplicarRotaHash(window.location.hash);
        } else {
          mostrarPainelInicial();
        }
      }
    });

    window.addEventListener("hashchange", function () {
      if (APLICANDO_ROTA) return;
      aplicarRotaHash(window.location.hash);
    });

    // 2. Observador seguro (sem loop de microtasks): só muta o DOM se o estado realmente divergir
    if (typeof MutationObserver !== "undefined") {
      var obs = new MutationObserver(function () {
        var cl = document.body.classList;
        if (cl.contains("is-landing-mode")) {
          var hub = document.getElementById(HUB_ID);
          if (hub && !hub.hidden) hub.hidden = true;
          var precisaLimpar = cl.contains("is-hub-mode") || cl.contains("hf-hub-standalone-open") ||
            cl.contains("hf-ctx-municipal") || cl.contains("hf-ctx-guia") || cl.contains("hf-ctx-conteudo");
          if (precisaLimpar) {
            obs.disconnect();
            cl.remove("is-hub-mode", "hf-hub-standalone-open", "hf-ctx-municipal", "hf-ctx-guia", "hf-ctx-conteudo");
            obs.observe(document.body, { attributes: true, attributeFilter: ["class"] });
          }
          return;
        }
        if (cl.contains("is-dashboard-mode") && !NAVIGANDO_DO_HUB) {
          var dv = document.getElementById("hfDashboardView");
          var hubEl = document.getElementById(HUB_ID);
          if (dv && !dv.hidden && (!hubEl || hubEl.hidden) && !document.body.dataset.hfModuloAtivo) {
            obs.disconnect();
            mostrarPainelInicial();
            obs.observe(document.body, { attributes: true, attributeFilter: ["class"] });
          }
        }
      });
      obs.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    }

    // 3. Mantém o estado coerente ao clicar nas abas do menu lateral dentro do dashboard
    document.addEventListener("click", function (ev) {
      var btn = ev.target.closest("nav.abas-principais button[data-pane]");
      if (!btn) return;
      var pane = btn.getAttribute("data-pane");
      if (!pane) return;
      if (!podeVerAba(pane)) {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        if (acessoValidado()) window.hfAccessControl?.notificarAcessoRestrito?.(pane);
        return;
      }
      window.hfTrilha?.fecharMenuMovel();
      if (window.hfTrilha?.inclui(pane) === false) {
        // Uma escolha em outro grupo troca de etapa antes de rolar até o capítulo.
        ev.preventDefault();
        ev.stopImmediatePropagation();
        const etapa = window.hfTrilha.etapaDaAba(pane);
        if (etapa) abrirEtapa(etapa, { pane: pane });
        return;
      }
      if (!window.__PAINEL_IBS_PRONTO__ && window.hfTrilha?.atual()) {
        PANE_PENDENTE = pane;
        document.body.dataset.hfModuloAtivo = "diagnosticoMunicipal";
      } else {
        document.body.dataset.hfModuloAtivo = pane;
      }
      aplicarContexto(pane);
      if (CONTEXTO_POR_MODULO[pane] === "municipal") {
        atualizarHashMunicipal(pane);
      } else if (MODULO_PARA_ROTA[pane]) {
        definirHash(MODULO_PARA_ROTA[pane]);
      }
      if (pane === "fundoCompensacao" || pane === "repositorioLegislativo") {
        ev.stopImmediatePropagation();
        document.body.classList.add("hf-hub-standalone-open");
        ativarSecaoManual(pane, true);
        if (pane === "repositorioLegislativo" && typeof window.carregarLegislacaoCGIBS === "function") {
          window.carregarLegislacaoCGIBS(false);
        }
        window.scrollTo({ top: 0, behavior: "auto" });
        return;
      }
      ["fundoCompensacao", "repositorioLegislativo"].forEach(function (extraId) {
        var secOutro = document.getElementById(extraId);
        if (secOutro) secOutro.hidden = true;
      });
      var sec = document.getElementById(pane);
      if (sec) {
        var ehStandalone = sec.getAttribute("data-hf-flow") === "standalone";
        document.body.classList.toggle("hf-hub-standalone-open", ehStandalone);
      }
      if (pane === "novidades" && typeof window.carregarNoticiasAnalises === "function") {
        window.carregarNoticiasAnalises(false);
      }
    }, true);

    // 4. Registra automaticamente no acesso rápido do Hub as cidades consultadas no dashboard
    var munSel = document.getElementById("municipioConsulta");
    var ufSel = document.getElementById("ufConsulta");
    if (munSel && ufSel) {
      munSel.addEventListener("change", function () {
        var opt = munSel.options[munSel.selectedIndex];
        if (opt && opt.value && opt.textContent && ufSel.value) {
          salvarRecente({ codigo: Number(opt.value), nome: opt.textContent.trim(), uf: ufSel.value });
          if (document.body.classList.contains("hf-ctx-municipal") && !APLICANDO_ROTA) {
            atualizarHashMunicipal();
          }
        }
      });
    }
  }

  function inicializar() {
    injetarEstilos();
    injetarSecaoFundoCompensacao();
    construirHub();
    injetarBotoesRetornoNoDashboard();
    vincularInterceptadores();

    window.addEventListener("painel-ibs-pronto", function () {
      carregarCatalogoHub();
      atualizarStatusBaseHub();

      if (!acessoValidado()) return;
      if (document.body.classList.contains("is-hub-mode")) {
        var dvHub = document.getElementById("hfDashboardView");
        var hubEl = document.getElementById(HUB_ID);
        if (!document.getElementById("hfHubCityInput")?.value) atualizarCidadeHub();
        if (dvHub) dvHub.hidden = true;
        if (hubEl) hubEl.hidden = false;
        return;
      }
      var modAtivo = document.body.dataset.hfModuloAtivo;
      if (document.body.classList.contains("hf-hub-standalone-open") && modAtivo) {
        var modObj = MODULOS.find(function (m) { return m.id === modAtivo || m.pane === modAtivo; });
        var alvoPane = modObj ? modObj.pane : modAtivo;
        ativarSecaoManual(alvoPane, true);
        return;
      }
      if (modAtivo === "diagnosticoMunicipal" && typeof window.hfNavegarModulo === "function") {
        var etapa = window.hfTrilha?.atual();
        var alvoCapitulo = PANE_PENDENTE || window.hfTrilha?.resolver(etapa || "ibs")?.alvo || "projecao";
        if (!podeVerAba(modAtivo) || !podeVerAba(alvoCapitulo)) return;
        NAVIGANDO_DO_HUB = true;
        ["fundoCompensacao", "repositorioLegislativo"].forEach(function (extraId) {
          var secExtra = document.getElementById(extraId);
          if (secExtra) secExtra.hidden = true;
        });
        garantirCenarioDestravado();
        if (MUNICIPIO_PENDENTE) {
          var pend = MUNICIPIO_PENDENTE;
          MUNICIPIO_PENDENTE = null;
          if (!aplicarMunicipioNoDashboard(pend) && window.hfTrilha?.atual()) return municipioInvalido();
        }
        PANE_PENDENTE = null;
        var primeiro = etapa && window.hfTrilha.resolver(etapa)?.alvo === alvoCapitulo;
        window.hfNavegarModulo(alvoCapitulo, { instant: true, semRolar: !!primeiro });
        if (etapa) window.hfTrilha.pronta();
        var sequencia = ++navegacao;
        setTimeout(function () {
          if (sequencia !== navegacao) return;
          NAVIGANDO_DO_HUB = true;
          try {
            window.dispatchEvent(new Event("resize"));
            window.dispatchEvent(new CustomEvent("hf:painel-visivel", { detail: { origem: "hub" } }));
          } finally {
            if (sequencia === navegacao) NAVIGANDO_DO_HUB = false;
          }
        }, 80);
      }
    });

    window.hfPainelInicial = {
      abrir: mostrarPainelInicial,
      abrirEtapa: abrirEtapa,
      abrirModulo: abrirModulo,
      abrirMunicipio: abrirDiagnosticoParaCidade
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", inicializar);
  } else {
    inicializar();
  }
})();
