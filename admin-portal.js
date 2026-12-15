(function () {
  "use strict";

  var ADMIN_VIEW_ID = "hfAdminView";
  var ADMIN_STYLE_ID = "hfAdminPortalCss";
  var LOCAL_STORE_KEY = "hf_admin_local_store_v1";
  var NEWS_MODAL_ID = "hfNoticiaLeitorModal";

  // Opcional: adicione e-mails aqui caso deseje acesso admin imediato antes de rodar o SQL no Supabase
  var ADMIN_BOOTSTRAP_EMAILS = Array.isArray(window.HF_ADMIN_EMAILS) ? window.HF_ADMIN_EMAILS : [];

  // Catálogo oficial de todas as 19 abas/seções da plataforma, agrupadas por pilar
  var SECOES_GRUPOS = [
    {
      grupo: "municipal",
      nome: "Diagnóstico Municipal",
      itens: [
        { id: "projecao", nome: "Projeção (Visão Geral e Comparador)" },
        { id: "issIcms", nome: "ISS e ICMS" },
        { id: "transicaoReceita", nome: "Transição da Receita" },
        { id: "ibsMunicipal", nome: "IBS Municipal" },
        { id: "cotaIbsEstadual", nome: "Cota-Parte IBS Estadual" },
        { id: "fila", nome: "Seguro Receita e Fila Nacional" },
        { id: "demografia", nome: "Demografia (Pirâmide e Longo Prazo)" },
        { id: "evolucaoReceita", nome: "Evolução da Receita" },
        { id: "evolucaoDespesa", nome: "Evolução da Despesa" },
        { id: "equilibrioFiscal", nome: "Equilíbrio Fiscal (LRF e Recursos Livres)" },
        { id: "diagnostico", nome: "Análise Geográfica (Mapa)" },
        { id: "metodo", nome: "Metodologia" }
      ]
    },
    {
      grupo: "guia",
      nome: "Guia da Reforma Tributária",
      itens: [
        { id: "origemDestino", nome: "Origem × Destino" },
        { id: "regimesDiferenciados", nome: "Regimes Diferenciados" },
        { id: "cashback", nome: "Cashback" },
        { id: "fundoDesenvolvimentoRegional", nome: "Fundo de Desenv. Regional (FNDR)" },
        { id: "fundoCompensacao", nome: "Fundo de Comp. Fiscal (FCBF)" }
      ]
    },
    {
      grupo: "conteudo",
      nome: "Conteúdo & Normas",
      itens: [
        { id: "repositorioLegislativo", nome: "Repositório Legislativo" },
        { id: "novidades", nome: "Notícias e Análises" }
      ]
    }
  ];

  var TODAS_ABAS = [];
  var MAPA_ABAS = {};
  SECOES_GRUPOS.forEach(function (g) {
    g.itens.forEach(function (it) {
      TODAS_ABAS.push(it.id);
      MAPA_ABAS[it.id] = { id: it.id, nome: it.nome, grupo: g.grupo, grupoNome: g.nome };
    });
  });

  var ABAS_MUNICIPAIS = SECOES_GRUPOS[0].itens.map(function (i) { return i.id; });
  var ABAS_GUIA = SECOES_GRUPOS[1].itens.map(function (i) { return i.id; });
  var ABAS_CONTEUDO = SECOES_GRUPOS[2].itens.map(function (i) { return i.id; });

  var PERFIS_PADRAO = [
    {
      slug: "administrador",
      nome: "Administrador",
      descricao: "Acesso irrestrito a todas as abas, exportações e ao ambiente administrativo.",
      cor_badge: "#102C3A",
      permissoes_abas: TODAS_ABAS.slice(),
      permite_exportacao: true,
      ativo: true,
      ordem: 1
    },
    {
      slug: "governo",
      nome: "Governo / Institucional",
      descricao: "Licenciamento institucional completo para prefeituras, câmaras, secretarias e consórcios.",
      cor_badge: "#007F73",
      permissoes_abas: TODAS_ABAS.slice(),
      permite_exportacao: true,
      ativo: true,
      ordem: 2
    },
    {
      slug: "corporativo",
      nome: "Corporativo",
      descricao: "Empresas, consultorias e associações com acesso total e exportação CSV/PDF.",
      cor_badge: "#0E5A6A",
      permissoes_abas: TODAS_ABAS.slice(),
      permite_exportacao: true,
      ativo: true,
      ordem: 3
    },
    {
      slug: "profissional",
      nome: "Profissional",
      descricao: "Consultores e analistas: diagnóstico da reforma tributária, demografia, mapa, guia e legislação.",
      cor_badge: "#2F7E79",
      permissoes_abas: [
        "projecao", "issIcms", "transicaoReceita", "ibsMunicipal", "cotaIbsEstadual",
        "fila", "demografia", "diagnostico", "metodo",
        "origemDestino", "regimesDiferenciados", "cashback",
        "fundoDesenvolvimentoRegional", "fundoCompensacao",
        "repositorioLegislativo", "novidades"
      ],
      permite_exportacao: false,
      ativo: true,
      ordem: 4
    },
    {
      slug: "degustacao",
      nome: "Degustação / Básico",
      descricao: "Acesso introdutório à Projeção principal, Guia da Reforma e Notícias e Análises.",
      cor_badge: "#B84A27",
      permissoes_abas: [
        "projecao", "origemDestino", "regimesDiferenciados", "cashback",
        "fundoDesenvolvimentoRegional", "fundoCompensacao", "novidades"
      ],
      permite_exportacao: false,
      ativo: true,
      ordem: 5
    }
  ];

  var NOTICIAS_PADRAO = [
    {
      id: "seed-1",
      titulo: "Estudos de Impacto Municipal e Demografia",
      categoria: "analises",
      resumo: "Notas técnicas sobre transição ISS/ICMS → IBS, efeitos do envelhecimento populacional, consumo no destino e sustentabilidade fiscal.",
      conteudo: "Este espaço reúne as notas técnicas do Observatório IBS sobre os impactos estruturais da Reforma Tributária nos 5.569 municípios brasileiros.\n\nOs administradores podem editar, arquivar ou publicar novas análises completas diretamente pela aba Notícias e Análises do Ambiente do Administrador.",
      autor: "Equipe Observatório IBS",
      fonte_nome: "Observatório IBS",
      url_externa: "",
      data_publicacao: new Date().toISOString().slice(0, 10),
      destaque: true,
      status: "publicado"
    },
    {
      id: "seed-2",
      titulo: "Boletim de Notícias da Reforma Tributária",
      categoria: "noticias",
      resumo: "Curadoria de notícias relevantes para secretarias de fazenda, gestores municipais, consultorias e empresas.",
      conteudo: "Acompanhe as principais decisões do Comitê Gestor do IBS (CGIBS), Receita Federal, Congresso Nacional e Secretarias Estaduais de Fazenda sobre a regulamentação da EC 132/2023, LC 214/2025 e LC 227/2026.",
      autor: "Equipe Observatório IBS",
      fonte_nome: "Observatório IBS",
      url_externa: "",
      data_publicacao: new Date().toISOString().slice(0, 10),
      destaque: false,
      status: "publicado"
    },
    {
      id: "seed-3",
      titulo: "Notas de Versão e Atualizações de Base",
      categoria: "painel",
      resumo: "Registro de novas séries do SICONFI, revisões do IBGE/IPEA e evolução dos modelos de projeção do Observatório IBS.",
      conteudo: "A plataforma consolida séries históricas do SICONFI (DCA, RREO, RGF e MSC), projeções demográficas Revisão 2024 do IBGE e coeficientes de consumo no destino.\n\nConsulte este boletim para acompanhar cada atualização de metodologia e base de dados.",
      autor: "Equipe Técnica",
      fonte_nome: "Observatório IBS",
      url_externa: "",
      data_publicacao: new Date().toISOString().slice(0, 10),
      destaque: false,
      status: "publicado"
    }
  ];

  var CAT_NOTICIA_LABEL = {
    analises: "Análises Técnicas",
    noticias: "Notícias",
    painel: "Atualizações do Painel"
  };

  var STATUS_USER_LABEL = {
    ativo: "Ativo",
    pendente: "Pendente",
    suspenso: "Suspenso",
    expirado: "Expirado"
  };

  var STATUS_NEWS_LABEL = {
    publicado: "Publicado",
    rascunho: "Rascunho",
    arquivado: "Arquivado"
  };

  var ESTADO = {
    abaAtiva: "usuarios",
    fonteDados: "local", // "supabase" | "local"
    supabaseLegDisponivel: false,
    perfis: PERFIS_PADRAO.slice(),
    usuarios: [],
    noticias: [],
    legislacao: [],
    usuarioAtual: null, // registro ativo
    ehAdmin: false,
    perfilSimuladoSlug: null, // permite ao admin pré-visualizar como outro plano
    permissoesEfetivas: new Set(TODAS_ABAS),
    permiteExportacao: true,
    noticiasCarregadas: false,
    noticiaFiltroCat: "todas"
  };

  // ==================== UTILITÁRIOS ====================

  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function normTexto(s) {
    return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  }

  function gerarSlug(texto) {
    return normTexto(texto)
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64) || ("item-" + Date.now());
  }

  function fmtDataBR(iso) {
    if (!iso) return "—";
    var s = String(iso).trim().split("T")[0];
    var p = s.split("-");
    return p.length === 3 ? (p[2] + "/" + p[1] + "/" + p[0]) : s;
  }

  function gerarUuidLocal() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return "loc-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  function lerStoreLocal() {
    try {
      var raw = localStorage.getItem(LOCAL_STORE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") return parsed;
      }
    } catch (_) {}
    return {
      perfis: PERFIS_PADRAO.map(function (p) { return Object.assign({}, p, { permissoes_abas: p.permissoes_abas.slice() }); }),
      usuarios: [
        {
          id: "admin-local-1",
          email: "admin@observatorioibs.com.br",
          nome: "Administrador Local",
          organizacao: "Observatório IBS",
          perfil_slug: "administrador",
          role: "admin",
          status: "ativo",
          validade_ate: null,
          permissoes_custom: null,
          permite_exportacao: true,
          observacoes: "Conta administrativa inicial (armazenamento local)."
        }
      ],
      noticias: NOTICIAS_PADRAO.slice()
    };
  }

  function salvarStoreLocal() {
    try {
      localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify({
        perfis: ESTADO.perfis,
        usuarios: ESTADO.usuarios,
        noticias: ESTADO.noticias
      }));
    } catch (_) {}
  }

  function extrairArrayAbas(raw) {
    if (!raw) return null;
    if (Array.isArray(raw)) return raw.filter(function (id) { return !!MAPA_ABAS[id]; });
    if (typeof raw === "object") {
      return Object.keys(raw).filter(function (k) { return raw[k] === true && !!MAPA_ABAS[k]; });
    }
    return null;
  }

  function normalizarPerfil(p) {
    var abas = extrairArrayAbas(p.permissoes_abas) || [];
    return {
      slug: String(p.slug || "").trim(),
      nome: String(p.nome || p.slug || "").trim(),
      descricao: String(p.descricao || ""),
      cor_badge: String(p.cor_badge || "#007F73"),
      permissoes_abas: abas,
      permite_exportacao: Boolean(p.permite_exportacao),
      ativo: p.ativo !== false,
      ordem: Number(p.ordem) || 10
    };
  }

  function ehAmbienteLocalMac() {
    if (window.SupabaseIBS && typeof window.SupabaseIBS.isLocalMode === "function" && window.SupabaseIBS.isLocalMode()) {
      return true;
    }
    var proto = String(location.protocol || "");
    var host = String(location.hostname || "").toLowerCase();
    return proto === "file:" || host === "localhost" || host === "127.0.0.1" || host === "[::1]";
  }

  function podeUsarSupabase() {
    if (!window.SupabaseIBS || typeof window.SupabaseIBS.sbRequest !== "function") return false;
    if (typeof window.SupabaseIBS.isLocalMode === "function" && window.SupabaseIBS.isLocalMode()) return false;
    return true;
  }

  function sbReq(tabela, opts) {
    if (!window.SupabaseIBS || typeof window.SupabaseIBS.sbRequest !== "function") {
      return Promise.reject(new Error("Cliente Supabase indisponível."));
    }
    return window.SupabaseIBS.sbRequest(tabela, opts);
  }

  function lerUsuarioSessao() {
    try {
      var raw = sessionStorage.getItem("observatorio_ibs_user");
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return window.__HF_USER_ATUAL__ || null;
  }

  function salvarUsuarioSessao(u) {
    if (u) window.__HF_USER_ATUAL__ = u;
    try {
      if (u) sessionStorage.setItem("observatorio_ibs_user", JSON.stringify(u));
    } catch (_) {}
  }

  function emailEhBootstrapAdmin(email) {
    var em = String(email || "").trim().toLowerCase();
    if (!em) return false;
    var lista = ADMIN_BOOTSTRAP_EMAILS.concat(Array.isArray(window.HF_ADMIN_EMAILS) ? window.HF_ADMIN_EMAILS : []);
    return lista.some(function (x) { return String(x || "").trim().toLowerCase() === em; });
  }

  function mostrarToast(msg, tipo) {
    var host = document.getElementById("hfAdminToast");
    if (!host) {
      host = document.createElement("div");
      host.id = "hfAdminToast";
      host.setAttribute("role", "status");
      host.setAttribute("aria-live", "polite");
      document.body.appendChild(host);
    }
    host.className = "hf-adm-toast is-visible" + (tipo === "erro" ? " is-error" : tipo === "aviso" ? " is-warn" : "");
    host.textContent = msg;
    clearTimeout(host._t);
    host._t = setTimeout(function () {
      host.classList.remove("is-visible");
    }, 3600);
  }

  // ==================== MOTOR DE AUTORIZAÇÃO (RBAC POR ABA/SEÇÃO) ====================

  function obterPerfilPorSlug(slug) {
    var alvo = String(slug || "").trim().toLowerCase();
    return ESTADO.perfis.find(function (p) { return p.slug.toLowerCase() === alvo; }) || null;
  }

  function recalcularPermissoesEfetivas() {
    // Se o admin escolheu pré-visualizar como um perfil específico
    if (ESTADO.ehAdmin && ESTADO.perfilSimuladoSlug) {
      var perfSim = obterPerfilPorSlug(ESTADO.perfilSimuladoSlug);
      if (perfSim) {
        ESTADO.permissoesEfetivas = new Set(perfSim.permissoes_abas);
        ESTADO.permiteExportacao = Boolean(perfSim.permite_exportacao);
        return;
      }
    }

    if (ESTADO.ehAdmin) {
      ESTADO.permissoesEfetivas = new Set(TODAS_ABAS);
      ESTADO.permiteExportacao = true;
      return;
    }

    var u = ESTADO.usuarioAtual || lerUsuarioSessao();
    if (!u) {
      ESTADO.permissoesEfetivas = new Set(TODAS_ABAS);
      ESTADO.permiteExportacao = true;
      return;
    }

    var custom = extrairArrayAbas(u.permissoes_custom || u.permissoes_abas);
    var perf = obterPerfilPorSlug(u.perfil_slug || gerarSlug(u.plano || "corporativo"));

    if (custom && custom.length) {
      ESTADO.permissoesEfetivas = new Set(custom);
    } else if (perf) {
      ESTADO.permissoesEfetivas = new Set(perf.permissoes_abas);
    } else {
      ESTADO.permissoesEfetivas = new Set(TODAS_ABAS);
    }

    if (typeof u.permite_exportacao === "boolean") {
      ESTADO.permiteExportacao = u.permite_exportacao;
    } else if (typeof u.permiteExportacao === "boolean") {
      ESTADO.permiteExportacao = u.permiteExportacao;
    } else if (perf) {
      ESTADO.permiteExportacao = Boolean(perf.permite_exportacao);
    } else {
      ESTADO.permiteExportacao = true;
    }
  }

  function podeVerAba(abaId) {
    if (!abaId) return true;
    if (abaId === "diagnosticoMunicipal") {
      return ABAS_MUNICIPAIS.some(function (id) { return ESTADO.permissoesEfetivas.has(id); });
    }
    if (!MAPA_ABAS[abaId]) return true;
    return ESTADO.permissoesEfetivas.has(abaId);
  }

  function primeiraAbaPermitidaNoGrupo(listaIds) {
    for (var i = 0; i < listaIds.length; i++) {
      if (ESTADO.permissoesEfetivas.has(listaIds[i])) return listaIds[i];
    }
    return null;
  }

  function validarStatusUsuario(reg) {
    if (!reg) return { ok: true };
    if (reg.status === "suspenso") {
      return { ok: false, motivo: "Sua assinatura está suspensa. Entre em contato com o administrador da plataforma." };
    }
    if (reg.status === "expirado") {
      return { ok: false, motivo: "Sua assinatura expirou. Renove seu plano ou contate o administrador." };
    }
    if (reg.status === "pendente") {
      return { ok: false, motivo: "Seu cadastro aguarda aprovação do administrador para liberação de acesso." };
    }
    if (reg.validade_ate) {
      var hoje = new Date().toISOString().slice(0, 10);
      if (String(reg.validade_ate).slice(0, 10) < hoje && reg.role !== "admin") {
        return { ok: false, motivo: "A vigência da sua assinatura encerrou em " + fmtDataBR(reg.validade_ate) + "." };
      }
    }
    return { ok: true };
  }

  async function carregarPerfis() {
    if (podeUsarSupabase()) {
      try {
        var rows = await sbReq("perfis_acesso", {
          method: "GET",
          query: "select=*&order=ordem.asc,nome.asc"
        });
        if (Array.isArray(rows) && rows.length) {
          ESTADO.perfis = rows.map(normalizarPerfil);
          ESTADO.fonteDados = "supabase";
          return ESTADO.perfis;
        }
      } catch (err) {
        console.warn("[Admin] perfis_acesso indisponível no Supabase, usando padrão/local:", err && err.message);
      }
    }
    var st = lerStoreLocal();
    ESTADO.perfis = (Array.isArray(st.perfis) && st.perfis.length ? st.perfis : PERFIS_PADRAO).map(normalizarPerfil);
    return ESTADO.perfis;
  }

  async function carregarPerfilUsuario(email, opcoes) {
    opcoes = opcoes || {};
    await carregarPerfis();

    var emailLimpo = String(email || "").trim().toLowerCase();
    var ehLocal = ehAmbienteLocalMac();
    var registro = null;

    if (emailLimpo && podeUsarSupabase()) {
      try {
        var rows = await sbReq("usuarios_assinaturas", {
          method: "GET",
          query: "select=*&email=ilike." + encodeURIComponent(emailLimpo) + "&limit=1"
        });
        if (Array.isArray(rows) && rows.length) {
          registro = rows[0];
          ESTADO.fonteDados = "supabase";
        }
      } catch (err) {
        console.warn("[Admin] usuarios_assinaturas indisponível no Supabase:", err && err.message);
      }
    }

    if (!registro && emailLimpo) {
      var st = lerStoreLocal();
      var hit = (st.usuarios || []).find(function (u) {
        return String(u.email || "").trim().toLowerCase() === emailLimpo;
      });
      if (hit) registro = hit;
    }

    if (registro) {
      var check = validarStatusUsuario(registro);
      if (!check.ok && !opcoes.ignorarBloqueio) {
        throw new Error(check.motivo);
      }
    }

    var isAdmin = false;
    if (registro && registro.role === "admin" && registro.status === "ativo") {
      isAdmin = true;
    } else if (emailEhBootstrapAdmin(emailLimpo)) {
      isAdmin = true;
    } else if (ehLocal) {
      // Executando diretamente no Mac (file:// ou localhost/SQLite): libera o Ambiente do Administrador
      isAdmin = true;
    }

    var perfilSlug = registro ? registro.perfil_slug : (isAdmin ? "administrador" : (opcoes.planoPadrao ? gerarSlug(opcoes.planoPadrao) : "corporativo"));
    var perfObj = obterPerfilPorSlug(perfilSlug) || obterPerfilPorSlug("corporativo") || PERFIS_PADRAO[2];

    var nomeBase = emailLimpo ? emailLimpo.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, function (l) { return l.toUpperCase(); }) : "Assinante";

    var perfilFinal = {
      id: registro ? registro.id : null,
      nome: (registro && registro.nome) || opcoes.nomePadrao || nomeBase || "Assinante",
      email: emailLimpo || (registro && registro.email) || "",
      organizacao: (registro && registro.organizacao) || (ehLocal ? "Acesso Local (SQLite)" : (isAdmin ? "Administração" : "Assinante")),
      plano: perfObj ? perfObj.nome : (opcoes.planoPadrao || "Corporativo"),
      perfil_slug: perfObj ? perfObj.slug : "corporativo",
      role: isAdmin ? "admin" : "assinante",
      status: (registro && registro.status) || "ativo",
      validade_ate: (registro && registro.validade_ate) || null,
      permissoes_custom: (registro && registro.permissoes_custom) || null,
      permissoes_abas: extrairArrayAbas(registro && registro.permissoes_custom) || (perfObj ? perfObj.permissoes_abas.slice() : TODAS_ABAS.slice()),
      permite_exportacao: registro && typeof registro.permite_exportacao === "boolean"
        ? registro.permite_exportacao
        : (perfObj ? Boolean(perfObj.permite_exportacao) : true),
      permiteExportacao: registro && typeof registro.permite_exportacao === "boolean"
        ? registro.permite_exportacao
        : (perfObj ? Boolean(perfObj.permite_exportacao) : true),
      manterSessao: Boolean(opcoes.manterSessao)
    };

    ESTADO.usuarioAtual = perfilFinal;
    ESTADO.ehAdmin = isAdmin;
    ESTADO.perfilSimuladoSlug = null;
    recalcularPermissoesEfetivas();
    salvarUsuarioSessao(perfilFinal);
    sincronizarBotoesAdmin();
    aplicarRestricoesUI();
    setTimeout(function () {
      sincronizarBotoesAdmin();
      aplicarRestricoesUI();
    }, 180);
    return perfilFinal;
  }

  function sincronizarBotoesAdmin() {
    var mostrar = Boolean(ESTADO.ehAdmin);

    // 1. Botão no cabeçalho do Dashboard (#hfTopHeader)
    var topActions = document.querySelector("#hfTopHeader .hf-top-actions");
    if (topActions) {
      var btnDash = document.getElementById("hfBtnAdminDash");
      if (mostrar) {
        if (!btnDash) {
          btnDash = document.createElement("button");
          btnDash.type = "button";
          btnDash.id = "hfBtnAdminDash";
          btnDash.className = "hf-top-btn hf-top-btn-admin";
          btnDash.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg><span>Administração</span>';
          btnDash.title = "Abrir Ambiente Exclusivo do Administrador";
          btnDash.addEventListener("click", function () { abrirPainelAdmin(); });
          var refBtn = document.getElementById("hfBtnPainelInicial") || document.getElementById("hfBtnVoltarLanding") || document.getElementById("hfBtnSairPainel");
          if (refBtn) topActions.insertBefore(btnDash, refBtn);
          else topActions.appendChild(btnDash);
        }
        btnDash.hidden = false;
      } else if (btnDash) {
        btnDash.remove();
      }
    }

    // 2. Botão na topbar do Painel Inicial (#hfInitialHubView) + item no menu do avatar
    var hubUserWrap = document.querySelector("#hfInitialHubView .hf-hub-user-wrap");
    if (hubUserWrap) {
      var btnHub = document.getElementById("hfBtnAdminHub");
      if (mostrar) {
        if (!btnHub) {
          btnHub = document.createElement("button");
          btnHub.type = "button";
          btnHub.id = "hfBtnAdminHub";
          btnHub.className = "hf-hub-admin-btn";
          btnHub.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg><span>Administração</span>';
          btnHub.title = "Ambiente Exclusivo do Administrador";
          btnHub.addEventListener("click", function () { abrirPainelAdmin(); });
          var avatarBtn = document.getElementById("hfHubAvatarBtn");
          if (avatarBtn) hubUserWrap.insertBefore(btnHub, avatarBtn);
          else hubUserWrap.appendChild(btnHub);
        }
        btnHub.hidden = false;
      } else if (btnHub) {
        btnHub.remove();
      }
    }

    var hubMenu = document.getElementById("hfHubUserMenu");
    if (hubMenu) {
      var menuBtn = document.getElementById("hfHubOpenAdminItem");
      if (mostrar) {
        if (!menuBtn) {
          menuBtn = document.createElement("button");
          menuBtn.type = "button";
          menuBtn.id = "hfHubOpenAdminItem";
          menuBtn.setAttribute("role", "menuitem");
          menuBtn.textContent = "⚙ Ambiente do Administrador";
          menuBtn.addEventListener("click", function () {
            hubMenu.hidden = true;
            abrirPainelAdmin();
          });
          var goLand = document.getElementById("hfHubGoLanding");
          if (goLand) hubMenu.insertBefore(menuBtn, goLand);
          else hubMenu.appendChild(menuBtn);
        }
        menuBtn.hidden = false;
      } else if (menuBtn) {
        menuBtn.remove();
      }
    }

    // 3. Faixa de pré-visualização quando o Admin simula outro perfil
    var simBar = document.getElementById("hfAdminPreviewBanner");
    if (ESTADO.ehAdmin && ESTADO.perfilSimuladoSlug) {
      var pSim = obterPerfilPorSlug(ESTADO.perfilSimuladoSlug);
      if (!simBar) {
        simBar = document.createElement("div");
        simBar.id = "hfAdminPreviewBanner";
        simBar.className = "hf-adm-preview-bar";
        document.body.appendChild(simBar);
      }
      simBar.innerHTML =
        '<span>Pré-visualizando o site com as permissões do perfil <strong>' + escHtml(pSim ? pSim.nome : ESTADO.perfilSimuladoSlug) + '</strong> (' + ESTADO.permissoesEfetivas.size + '/' + TODAS_ABAS.length + ' abas liberadas)</span>' +
        '<div class="hf-adm-preview-acts">' +
        '  <button type="button" id="hfAdmBackToAdmin">Voltar à Administração</button>' +
        '  <button type="button" id="hfAdmExitSim" class="is-ghost">Encerrar pré-visualização</button>' +
        '</div>';
      simBar.hidden = false;
      simBar.querySelector("#hfAdmBackToAdmin").onclick = function () { abrirPainelAdmin(); };
      simBar.querySelector("#hfAdmExitSim").onclick = function () {
        ESTADO.perfilSimuladoSlug = null;
        recalcularPermissoesEfetivas();
        aplicarRestricoesUI();
        sincronizarBotoesAdmin();
        mostrarToast("Pré-visualização encerrada. Acesso total restaurado.");
      };
    } else if (simBar) {
      simBar.hidden = true;
    }
  }

  function aplicarRestricoesUI() {
    recalcularPermissoesEfetivas();

    // 1. Cards do Painel Inicial
    var hub = document.getElementById("hfInitialHubView");
    if (hub) {
      hub.querySelectorAll("[data-hub-modulo]").forEach(function (card) {
        var modId = card.getAttribute("data-hub-modulo");
        var liberado = podeVerAba(modId);
        card.classList.toggle("hf-access-locked", !liberado);
        card.setAttribute("data-hf-locked", liberado ? "0" : "1");
        var lockBadge = card.querySelector(".hf-lock-pill");
        if (!liberado && !lockBadge) {
          var badge = document.createElement("span");
          badge.className = "hf-lock-pill";
          badge.innerHTML = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg> Restrito';
          card.appendChild(badge);
        } else if (liberado && lockBadge) {
          lockBadge.remove();
        }
      });

      var heroSec = hub.querySelector(".hf-hub-hero");
      var temMun = podeVerAba("diagnosticoMunicipal");
      if (heroSec) {
        heroSec.classList.toggle("hf-access-locked-hero", !temMun);
        var inp = hub.querySelector("#hfHubCityInput");
        var cta = hub.querySelector("#hfHubOpenDiagBtn");
        if (inp) inp.disabled = !temMun;
        if (cta) {
          cta.disabled = !temMun;
          cta.textContent = temMun ? "Abrir Diagnóstico →" : "🔒 Plano superior";
        }
      }
    }

    // 2. Barra lateral esquerda do Dashboard (botões [data-pane])
    document.querySelectorAll("#hfLeftSidebar nav.abas-principais > button[data-pane]").forEach(function (btn) {
      var pane = btn.getAttribute("data-pane");
      if (!pane || btn.getAttribute("data-hf-ctx-hidden") === "1") return;
      var liberado = podeVerAba(pane);
      btn.classList.toggle("hf-pane-locked", !liberado);
      btn.setAttribute("data-hf-locked", liberado ? "0" : "1");
      if (!liberado) {
        btn.title = (MAPA_ABAS[pane] ? MAPA_ABAS[pane].nome : pane) + " — indisponível no seu perfil de assinatura";
      }
    });

    // 3. Seções de rolagem no Dashboard
    ABAS_MUNICIPAIS.forEach(function (secId) {
      var sec = document.getElementById(secId);
      if (!sec) return;
      var liberado = podeVerAba(secId);
      if (!liberado) {
        sec.setAttribute("data-hf-locked-by-plan", "1");
      } else {
        sec.removeAttribute("data-hf-locked-by-plan");
      }
    });

    // 4. Context switcher superior (#hfTopContextNav) e pills (#hfCtxPills)
    var topNav = document.getElementById("hfTopContextNav");
    if (topNav) {
      var mapCtx = {
        municipal: podeVerAba("diagnosticoMunicipal"),
        guia: !!primeiraAbaPermitidaNoGrupo(ABAS_GUIA),
        conteudo: !!primeiraAbaPermitidaNoGrupo(ABAS_CONTEUDO)
      };
      topNav.querySelectorAll("[data-hf-ctx-switch]").forEach(function (b) {
        var ctx = b.getAttribute("data-hf-ctx-switch");
        var lib = mapCtx[ctx] !== false;
        b.classList.toggle("hf-pane-locked", !lib);
        b.setAttribute("data-hf-locked", lib ? "0" : "1");
      });
    }

    document.querySelectorAll("#hfCtxPills .hf-ctx-pill").forEach(function (pill) {
      var modId = pill.getAttribute("data-ctx-modulo");
      var lib = podeVerAba(modId);
      pill.classList.toggle("hf-pane-locked", !lib);
      pill.setAttribute("data-hf-locked", lib ? "0" : "1");
    });

    // 5. Exportação (CSV / PDF)
    var bloquearExp = !ESTADO.permiteExportacao;
    ["imprimirReceita", "hfExpCsv", "dgBtnCsv", "csvYears", "csvFila", "csvPopulacao"].forEach(function (id) {
      var elBtn = document.getElementById(id);
      if (!elBtn) return;
      elBtn.disabled = bloquearExp;
      if (bloquearExp) elBtn.title = "Exportação disponível em planos com permissão de download";
    });
  }

  function notificarAcessoRestrito(abaId) {
    var nome = (MAPA_ABAS[abaId] && MAPA_ABAS[abaId].nome) || (abaId === "diagnosticoMunicipal" ? "Diagnóstico Municipal" : "esta seção");
    var plano = (ESTADO.perfilSimuladoSlug && obterPerfilPorSlug(ESTADO.perfilSimuladoSlug)?.nome) ||
      (ESTADO.usuarioAtual && ESTADO.usuarioAtual.plano) || "atual";
    mostrarToast('A seção "' + nome + '" não está liberada no perfil ' + plano + ".", "aviso");
  }

  // ==================== NOTÍCIAS E ANÁLISES DINÂMICAS (#novidades) ====================

  async function carregarNoticias(forcar) {
    if (ESTADO.noticiasCarregadas && !forcar) return ESTADO.noticias;
    if (podeUsarSupabase()) {
      try {
        var rows = await sbReq("noticias_analises", {
          method: "GET",
          query: "select=*&order=destaque.desc,data_publicacao.desc,criado_em.desc&limit=200"
        });
        if (Array.isArray(rows)) {
          ESTADO.noticias = rows;
          ESTADO.noticiasCarregadas = true;
          ESTADO.fonteDados = "supabase";
          renderizarNoticiasPublicas();
          return ESTADO.noticias;
        }
      } catch (err) {
        console.warn("[Notícias] Tabela noticias_analises indisponível no Supabase, usando local:", err && err.message);
      }
    }
    var st = lerStoreLocal();
    ESTADO.noticias = Array.isArray(st.noticias) && st.noticias.length ? st.noticias : NOTICIAS_PADRAO.slice();
    ESTADO.noticiasCarregadas = true;
    renderizarNoticiasPublicas();
    return ESTADO.noticias;
  }

  function renderizarNoticiasPublicas() {
    var listaEl = document.getElementById("novidadesLista");
    var vazioEl = document.getElementById("novidadesVazio");
    if (!listaEl) return;

    var catAtiva = ESTADO.noticiaFiltroCat || "todas";
    var publicadas = ESTADO.noticias.filter(function (n) {
      return n.status === "publicado";
    }).filter(function (n) {
      return catAtiva === "todas" || n.categoria === catAtiva;
    });

    if (!publicadas.length) {
      listaEl.innerHTML = "";
      if (vazioEl) vazioEl.hidden = false;
      return;
    }
    if (vazioEl) vazioEl.hidden = true;

    listaEl.innerHTML = publicadas.map(function (n) {
      var catLbl = CAT_NOTICIA_LABEL[n.categoria] || "Publicação";
      var dataFmt = fmtDataBR(n.data_publicacao);
      var destaqueBadge = n.destaque ? '<span class="hf-nov-featured-pill">★ Destaque</span>' : "";
      var fonteHtml = n.url_externa
        ? '<a class="hf-nov-ext-link" href="' + escHtml(n.url_externa) + '" target="_blank" rel="noopener">Fonte externa ↗</a>'
        : "";
      return '<article class="hf-nov-card' + (n.destaque ? " is-featured" : "") + '" data-nov-item="' + escHtml(n.categoria) + '">' +
        '  <div class="hf-nov-meta">' +
        '    <div class="hf-nov-meta-left"><span class="hf-nov-tag">' + escHtml(catLbl) + '</span>' + destaqueBadge + '</div>' +
        '    <span class="hf-nov-status">' + escHtml(dataFmt) + '</span>' +
        '  </div>' +
        '  <h3>' + escHtml(n.titulo) + '</h3>' +
        '  <p>' + escHtml(n.resumo) + '</p>' +
        '  <div class="hf-nov-card-foot">' +
        '    <small>' + escHtml(n.autor || "Observatório IBS") + (n.fonte_nome ? " · " + escHtml(n.fonte_nome) : "") + '</small>' +
        '    <div class="hf-nov-card-acts">' +
        fonteHtml +
        '      <button type="button" class="hf-nov-read-btn" data-nov-read="' + escHtml(n.id) + '">Ler completa →</button>' +
        '    </div>' +
        '  </div>' +
        '</article>';
    }).join("");
  }

  function abrirModalNoticia(id) {
    var item = ESTADO.noticias.find(function (n) { return String(n.id) === String(id); });
    if (!item) return;

    var modal = document.getElementById(NEWS_MODAL_ID);
    if (!modal) {
      modal = document.createElement("div");
      modal.id = NEWS_MODAL_ID;
      modal.className = "modal-backdrop";
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");
      modal.innerHTML =
        '<div class="modal-card modal-card-serie hf-news-reader-card">' +
        '  <div class="hf-modal-serie-head">' +
        '    <div style="min-width:0;flex:1">' +
        '      <small id="hfNewsReadMeta" style="color:#007F73;font-weight:700"></small>' +
        '      <h3 id="hfNewsReadTitle"></h3>' +
        '    </div>' +
        '    <button type="button" class="hf-modal-serie-close" id="hfNewsReadClose" aria-label="Fechar leitura">×</button>' +
        '  </div>' +
        '  <div class="hf-modal-serie-body hf-leg-reader-scroll">' +
        '    <p id="hfNewsReadSummary" class="hf-news-reader-lead"></p>' +
        '    <article id="hfNewsReadBody" class="hf-news-reader-body"></article>' +
        '  </div>' +
        '  <div class="hf-modal-serie-foot">' +
        '    <small id="hfNewsReadAuthor"></small>' +
        '    <div style="display:flex;gap:8px;align-items:center">' +
        '      <a id="hfNewsReadExt" class="hf-modal-csv-btn" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;text-decoration:none" hidden>Abrir fonte original ↗</a>' +
        '      <button type="button" class="hf-modal-csv-btn" id="hfNewsReadCloseFoot">Fechar</button>' +
        '    </div>' +
        '  </div>' +
        '</div>';
      document.body.appendChild(modal);
      modal.addEventListener("click", function (ev) {
        if (ev.target === modal) modal.classList.remove("open");
      });
      modal.querySelector("#hfNewsReadClose").onclick = function () { modal.classList.remove("open"); };
      modal.querySelector("#hfNewsReadCloseFoot").onclick = function () { modal.classList.remove("open"); };
    }

    var catLbl = CAT_NOTICIA_LABEL[item.categoria] || "Publicação";
    modal.querySelector("#hfNewsReadMeta").textContent = catLbl + " · " + fmtDataBR(item.data_publicacao);
    modal.querySelector("#hfNewsReadTitle").textContent = item.titulo;
    modal.querySelector("#hfNewsReadSummary").textContent = item.resumo || "";
    modal.querySelector("#hfNewsReadBody").innerHTML = String(item.conteudo || item.resumo || "")
      .split(/\n{2,}/)
      .map(function (par) { return "<p>" + escHtml(par).replace(/\n/g, "<br>") + "</p>"; })
      .join("");
    modal.querySelector("#hfNewsReadAuthor").textContent =
      (item.autor || "Observatório IBS") + (item.fonte_nome ? " · Fonte: " + item.fonte_nome : "");
    var ext = modal.querySelector("#hfNewsReadExt");
    if (item.url_externa) {
      ext.href = item.url_externa;
      ext.hidden = false;
    } else {
      ext.hidden = true;
    }
    modal.classList.add("open");
  }

  function vincularAbaNoticiasPublica() {
    var filtros = document.getElementById("novidadesFiltros");
    if (filtros && !filtros.dataset.hfAdminBound) {
      filtros.dataset.hfAdminBound = "1";
      filtros.addEventListener("click", function (ev) {
        var btn = ev.target.closest("button[data-nov-cat]");
        if (!btn) return;
        ESTADO.noticiaFiltroCat = btn.getAttribute("data-nov-cat") || "todas";
        filtros.querySelectorAll("button[data-nov-cat]").forEach(function (b) {
          b.setAttribute("aria-pressed", String(b === btn));
        });
        renderizarNoticiasPublicas();
      });
    }

    var listaEl = document.getElementById("novidadesLista");
    if (listaEl && !listaEl.dataset.hfAdminBound) {
      listaEl.dataset.hfAdminBound = "1";
      listaEl.addEventListener("click", function (ev) {
        var btn = ev.target.closest("[data-nov-read]");
        if (!btn) return;
        abrirModalNoticia(btn.getAttribute("data-nov-read"));
      });
    }
  }

  // ==================== CARGA DOS DADOS DO AMBIENTE ADMIN ====================

  async function carregarDadosAdmin() {
    await carregarPerfis();

    // 1. Usuários
    if (podeUsarSupabase()) {
      try {
        var uRows = await sbReq("usuarios_assinaturas", {
          method: "GET",
          query: "select=*&order=criado_em.desc&limit=1000"
        });
        if (Array.isArray(uRows)) {
          ESTADO.usuarios = uRows;
          ESTADO.fonteDados = "supabase";
        }
      } catch (err) {
        console.warn("[Admin] Falha ao listar usuarios_assinaturas:", err && err.message);
        ESTADO.usuarios = lerStoreLocal().usuarios || [];
        ESTADO.fonteDados = "local";
      }
    } else {
      ESTADO.usuarios = lerStoreLocal().usuarios || [];
      ESTADO.fonteDados = "local";
    }

    // 2. Notícias e Análises (inclui rascunhos e arquivados para o admin)
    await carregarNoticias(true);

    // 3. Repositório Legislativo (public.legislacao_ibs)
    try {
      var lRows = await sbReq("legislacao_ibs", {
        method: "GET",
        query: "select=id,categoria,titulo,data_publicacao,ementa,url_oficial,ordem&order=data_publicacao.desc,ordem.asc&limit=500"
      });
      if (Array.isArray(lRows)) {
        ESTADO.legislacao = lRows;
        ESTADO.supabaseLegDisponivel = true;
      }
    } catch (err) {
      console.warn("[Admin] Falha ao listar legislacao_ibs:", err && err.message);
      ESTADO.supabaseLegDisponivel = false;
    }

    renderizarAdminCompleto();
  }

  // ==================== CRUD · USUÁRIOS & ASSINATURAS ====================

  async function salvarUsuarioAdmin(payload, editId, criarNoAuth, senhaAuth) {
    if (criarNoAuth && senhaAuth && window.SupabaseIBS && typeof window.SupabaseIBS.signup === "function") {
      try {
        var authRes = await window.SupabaseIBS.signup(payload.email, senhaAuth, { nome: payload.nome });
        if (authRes && authRes.user && authRes.user.id) {
          payload.auth_user_id = authRes.user.id;
        }
      } catch (errAuth) {
        mostrarToast("Aviso ao criar conta no Auth: " + (errAuth.message || errAuth), "aviso");
      }
    }

    if (ESTADO.fonteDados === "supabase" && podeUsarSupabase()) {
      if (editId) {
        await sbReq("usuarios_assinaturas", {
          method: "PATCH",
          query: "id=eq." + encodeURIComponent(editId),
          body: payload
        });
      } else {
        await sbReq("usuarios_assinaturas", {
          method: "POST",
          body: payload
        });
      }
      await carregarDadosAdmin();
      return;
    }

    // Modo local
    if (editId) {
      ESTADO.usuarios = ESTADO.usuarios.map(function (u) {
        return String(u.id) === String(editId) ? Object.assign({}, u, payload) : u;
      });
    } else {
      ESTADO.usuarios.unshift(Object.assign({ id: gerarUuidLocal(), criado_em: new Date().toISOString() }, payload));
    }
    salvarStoreLocal();
    renderizarAdminCompleto();
  }

  async function alterarStatusUsuarioAdmin(id, novoStatus) {
    if (ESTADO.fonteDados === "supabase" && podeUsarSupabase()) {
      await sbReq("usuarios_assinaturas", {
        method: "PATCH",
        query: "id=eq." + encodeURIComponent(id),
        body: { status: novoStatus }
      });
      await carregarDadosAdmin();
      return;
    }
    ESTADO.usuarios = ESTADO.usuarios.map(function (u) {
      return String(u.id) === String(id) ? Object.assign({}, u, { status: novoStatus }) : u;
    });
    salvarStoreLocal();
    renderizarAdminCompleto();
  }

  async function excluirUsuarioAdmin(id) {
    if (ESTADO.fonteDados === "supabase" && podeUsarSupabase()) {
      await sbReq("usuarios_assinaturas", {
        method: "DELETE",
        query: "id=eq." + encodeURIComponent(id)
      });
      await carregarDadosAdmin();
      return;
    }
    ESTADO.usuarios = ESTADO.usuarios.filter(function (u) { return String(u.id) !== String(id); });
    salvarStoreLocal();
    renderizarAdminCompleto();
  }

  // ==================== CRUD · PERFIS DE ACESSO ====================

  async function salvarPerfilAdmin(perfil, ehNovo) {
    if (ESTADO.fonteDados === "supabase" && podeUsarSupabase()) {
      if (ehNovo) {
        await sbReq("perfis_acesso", { method: "POST", body: perfil });
      } else {
        await sbReq("perfis_acesso", {
          method: "PATCH",
          query: "slug=eq." + encodeURIComponent(perfil.slug),
          body: {
            nome: perfil.nome,
            descricao: perfil.descricao,
            cor_badge: perfil.cor_badge,
            permissoes_abas: perfil.permissoes_abas,
            permite_exportacao: perfil.permite_exportacao,
            ativo: perfil.ativo,
            ordem: perfil.ordem
          }
        });
      }
      await carregarDadosAdmin();
      aplicarRestricoesUI();
      return;
    }

    if (ehNovo) {
      ESTADO.perfis.push(normalizarPerfil(perfil));
    } else {
      ESTADO.perfis = ESTADO.perfis.map(function (p) {
        return p.slug === perfil.slug ? normalizarPerfil(perfil) : p;
      });
    }
    salvarStoreLocal();
    aplicarRestricoesUI();
    renderizarAdminCompleto();
  }

  async function excluirPerfilAdmin(slug) {
    if (slug === "administrador") {
      throw new Error("O perfil Administrador não pode ser excluído.");
    }
    if (ESTADO.fonteDados === "supabase" && podeUsarSupabase()) {
      await sbReq("perfis_acesso", {
        method: "DELETE",
        query: "slug=eq." + encodeURIComponent(slug)
      });
      await carregarDadosAdmin();
      return;
    }
    ESTADO.perfis = ESTADO.perfis.filter(function (p) { return p.slug !== slug; });
    salvarStoreLocal();
    renderizarAdminCompleto();
  }

  // ==================== CRUD · NOTÍCIAS E ANÁLISES ====================

  async function salvarNoticiaAdmin(payload, editId) {
    if (ESTADO.fonteDados === "supabase" && podeUsarSupabase()) {
      if (editId) {
        await sbReq("noticias_analises", {
          method: "PATCH",
          query: "id=eq." + encodeURIComponent(editId),
          body: payload
        });
      } else {
        await sbReq("noticias_analises", {
          method: "POST",
          body: payload
        });
      }
      await carregarNoticias(true);
      renderizarAdminCompleto();
      return;
    }

    if (editId) {
      ESTADO.noticias = ESTADO.noticias.map(function (n) {
        return String(n.id) === String(editId) ? Object.assign({}, n, payload) : n;
      });
    } else {
      ESTADO.noticias.unshift(Object.assign({ id: gerarUuidLocal(), criado_em: new Date().toISOString() }, payload));
    }
    salvarStoreLocal();
    renderizarNoticiasPublicas();
    renderizarAdminCompleto();
  }

  async function excluirNoticiaAdmin(id) {
    if (ESTADO.fonteDados === "supabase" && podeUsarSupabase()) {
      await sbReq("noticias_analises", {
        method: "DELETE",
        query: "id=eq." + encodeURIComponent(id)
      });
      await carregarNoticias(true);
      renderizarAdminCompleto();
      return;
    }
    ESTADO.noticias = ESTADO.noticias.filter(function (n) { return String(n.id) !== String(id); });
    salvarStoreLocal();
    renderizarNoticiasPublicas();
    renderizarAdminCompleto();
  }

  // ==================== CRUD · REPOSITÓRIO LEGISLATIVO ====================

  async function buscarTextoIntegralAto(id) {
    var rows = await sbReq("legislacao_ibs", {
      method: "GET",
      query: "select=id,categoria,titulo,data_publicacao,ementa,url_oficial,ordem,texto_integral&id=eq." + encodeURIComponent(id) + "&limit=1"
    });
    return Array.isArray(rows) && rows.length ? rows[0] : null;
  }

  async function salvarAtoLegislativoAdmin(payload, editId) {
    if (!window.SupabaseIBS || typeof window.SupabaseIBS.sbRequest !== "function") {
      throw new Error("Conexão com o Supabase necessária para salvar no Repositório Legislativo.");
    }
    if (editId) {
      var patchBody = Object.assign({}, payload);
      delete patchBody.id;
      await sbReq("legislacao_ibs", {
        method: "PATCH",
        query: "id=eq." + encodeURIComponent(editId),
        body: patchBody
      });
    } else {
      await sbReq("legislacao_ibs", {
        method: "POST",
        body: payload
      });
    }
    if (typeof window.carregarLegislacaoCGIBS === "function") {
      try { await window.carregarLegislacaoCGIBS(true); } catch (_) {}
    }
    await carregarDadosAdmin();
  }

  async function excluirAtoLegislativoAdmin(id) {
    await sbReq("legislacao_ibs", {
      method: "DELETE",
      query: "id=eq." + encodeURIComponent(id)
    });
    if (typeof window.carregarLegislacaoCGIBS === "function") {
      try { await window.carregarLegislacaoCGIBS(true); } catch (_) {}
    }
    await carregarDadosAdmin();
  }

  // ==================== INTERFACE DO AMBIENTE ADMINISTRATIVO ====================

  function injetarEstilosAdmin() {
    if (document.getElementById(ADMIN_STYLE_ID)) return;
    var css = "" +
      "#hfAdminView[hidden] { display: none !important; }" +
      "body.is-admin-mode #ibsBootOverlay," +
      "body.is-admin-mode #ibsMacToolbar," +
      "body.is-admin-mode #ibsAutoPainelWidgets { display: none !important; }" +
      "/* Botão exclusivo Admin na Topbar do Painel Inicial e Dashboard */" +
      ".hf-top-btn-admin {" +
      "  display: inline-flex; align-items: center; gap: 6px;" +
      "  background: rgba(134, 220, 195, 0.16) !important;" +
      "  border-color: rgba(134, 220, 195, 0.45) !important;" +
      "  color: #86DCC3 !important;" +
      "}" +
      ".hf-top-btn-admin:hover {" +
      "  background: #007F73 !important; border-color: #007F73 !important; color: #FFFFFF !important;" +
      "}" +
      ".hf-hub-admin-btn {" +
      "  display: inline-flex; align-items: center; gap: 6px;" +
      "  height: 36px; padding: 0 13px; border-radius: 999px;" +
      "  border: 1px solid rgba(134, 220, 195, 0.42);" +
      "  background: rgba(134, 220, 195, 0.12);" +
      "  color: #86DCC3; font-size: 0.79rem; font-weight: 700;" +
      "  cursor: pointer; white-space: nowrap;" +
      "  transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;" +
      "}" +
      ".hf-hub-admin-btn:hover { background: #007F73; border-color: #007F73; color: #FFFFFF; }" +
      "/* Faixa de pré-visualização por perfil */" +
      ".hf-adm-preview-bar {" +
      "  position: fixed; left: 50%; bottom: 16px; transform: translateX(-50%);" +
      "  z-index: 8200; max-width: calc(100vw - 24px);" +
      "  display: flex; flex-wrap: wrap; align-items: center; gap: 10px 16px;" +
      "  padding: 10px 16px; border-radius: 12px;" +
      "  background: #102C3A; color: #EBF7F5;" +
      "  border: 1px solid rgba(134, 220, 195, 0.45);" +
      "  box-shadow: 0 14px 36px rgba(5, 16, 22, 0.34);" +
      "  font-size: 0.82rem;" +
      "}" +
      ".hf-adm-preview-bar strong { color: #86DCC3; }" +
      ".hf-adm-preview-acts { display: flex; gap: 8px; }" +
      ".hf-adm-preview-bar button {" +
      "  padding: 5px 11px; border-radius: 7px; border: 0;" +
      "  background: #007F73; color: #FFFFFF; font-size: 0.78rem; font-weight: 700; cursor: pointer;" +
      "}" +
      ".hf-adm-preview-bar button.is-ghost {" +
      "  background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.22); color: #EBF7F5;" +
      "}" +
      "/* Estados de seção bloqueada por perfil */" +
      ".hf-access-locked { opacity: 0.56 !important; position: relative; }" +
      ".hf-access-locked:hover { transform: none !important; }" +
      ".hf-lock-pill {" +
      "  position: absolute; top: 10px; right: 10px;" +
      "  display: inline-flex; align-items: center; gap: 4px;" +
      "  padding: 2px 8px; border-radius: 999px;" +
      "  background: rgba(184, 74, 39, 0.24); border: 1px solid rgba(217, 120, 78, 0.5);" +
      "  color: #FFD3B3; font-size: 0.68rem; font-weight: 700; letter-spacing: 0.02em;" +
      "}" +
      ".hf-pane-locked { opacity: 0.42 !important; position: relative; }" +
      ".hf-pane-locked::after { content: '🔒'; margin-left: auto; font-size: 0.72rem; opacity: 0.85; }" +
      "section[data-hf-locked-by-plan=\"1\"] { display: none !important; }" +
      "/* Toast */" +
      ".hf-adm-toast {" +
      "  position: fixed; right: 20px; bottom: 20px; z-index: 9500;" +
      "  padding: 11px 16px; border-radius: 10px; max-width: 420px;" +
      "  background: #102C3A; color: #FFFFFF; font-size: 0.86rem; font-weight: 600;" +
      "  border-left: 4px solid #007F73; box-shadow: 0 12px 30px rgba(11, 31, 41, 0.28);" +
      "  opacity: 0; transform: translateY(10px); pointer-events: none;" +
      "  transition: opacity 0.18s ease, transform 0.18s ease;" +
      "}" +
      ".hf-adm-toast.is-visible { opacity: 1; transform: translateY(0); }" +
      ".hf-adm-toast.is-error { border-left-color: #B84A27; background: #2D1614; }" +
      ".hf-adm-toast.is-warn { border-left-color: #D9784E; }" +
      "/* Notícias dinâmicas na aba pública #novidades */" +
      ".hf-nov-meta-left { display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap; }" +
      ".hf-nov-featured-pill { padding: 2px 8px; border-radius: 999px; background: #FCECE5; color: #B84A27; font-size: 0.71rem; font-weight: 750; }" +
      ".hf-nov-card.is-featured { border-left: 4px solid #007F73; }" +
      ".hf-nov-card-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-top: auto; padding-top: 10px; border-top: 1px solid #EEF3F6; }" +
      ".hf-nov-card-foot small { font-size: 0.76rem; color: #64748B; }" +
      ".hf-nov-card-acts { display: inline-flex; align-items: center; gap: 10px; }" +
      ".hf-nov-ext-link { font-size: 0.8rem; font-weight: 650; color: #48606E; text-decoration: none; }" +
      ".hf-nov-ext-link:hover { color: #007F73; text-decoration: underline; }" +
      ".hf-nov-read-btn { padding: 5px 11px; border-radius: 7px; border: 1px solid #007F73; background: #E6F4F1; color: #00685E; font-size: 0.8rem; font-weight: 700; cursor: pointer; }" +
      ".hf-nov-read-btn:hover { background: #007F73; color: #FFFFFF; }" +
      ".hf-news-reader-card { max-width: 780px !important; }" +
      ".hf-news-reader-lead { font-size: 1rem; font-weight: 600; color: #102C3A; line-height: 1.55; margin: 0 0 14px; padding-bottom: 12px; border-bottom: 1px solid #E2EBEF; }" +
      ".hf-news-reader-body p { margin: 0 0 12px; font-size: 0.94rem; line-height: 1.68; color: #243946; }" +
      "/* ==================== AMBIENTE DO ADMINISTRADOR ==================== */" +
      "#hfAdminView {" +
      "  min-height: 100vh; background: #F3F6F9; color: #182D3A;" +
      "  font-family: 'Rawline', 'Raleway', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;" +
      "  display: flex; flex-direction: column;" +
      "}" +
      ".hf-adm-topbar {" +
      "  position: sticky; top: 0; z-index: 120; min-height: 60px;" +
      "  padding: 8px clamp(16px, 3vw, 36px);" +
      "  background: linear-gradient(120deg, #0B1F29 0%, #102C3A 60%, #144B59 100%);" +
      "  color: #FFFFFF; border-bottom: 1px solid rgba(255,255,255,0.1);" +
      "  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 16px;" +
      "}" +
      ".hf-adm-top-left { display: flex; align-items: center; gap: 12px; min-width: 0; }" +
      ".hf-adm-shield {" +
      "  width: 34px; height: 34px; border-radius: 9px;" +
      "  background: rgba(134, 220, 195, 0.16); border: 1px solid rgba(134, 220, 195, 0.35);" +
      "  color: #86DCC3; display: grid; place-items: center; flex: none;" +
      "}" +
      ".hf-adm-top-title h1 { margin: 0; font-size: 1.06rem; font-weight: 760; color: #FFFFFF; line-height: 1.15; }" +
      ".hf-adm-top-title span { font-size: 0.74rem; color: #86DCC3; font-weight: 600; }" +
      ".hf-adm-top-right { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; }" +
      ".hf-adm-source-pill {" +
      "  display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px;" +
      "  background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.16);" +
      "  font-size: 0.74rem; font-weight: 650; color: #D5E7E7;" +
      "}" +
      ".hf-adm-source-pill i { width: 7px; height: 7px; border-radius: 50%; background: #D9784E; display: inline-block; }" +
      ".hf-adm-source-pill.is-sb i { background: #86DCC3; }" +
      ".hf-adm-sim-wrap { display: inline-flex; align-items: center; gap: 6px; font-size: 0.76rem; color: #CFE6E4; }" +
      ".hf-adm-sim-wrap select {" +
      "  height: 32px; padding: 2px 9px; border-radius: 7px;" +
      "  background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.22);" +
      "  color: #FFFFFF; font-size: 0.78rem; font-weight: 600;" +
      "}" +
      ".hf-adm-sim-wrap select option { color: #102C3A; background: #FFFFFF; }" +
      ".hf-adm-top-btn {" +
      "  height: 32px; padding: 0 12px; border-radius: 7px;" +
      "  background: rgba(255,255,255,0.09); border: 1px solid rgba(255,255,255,0.22);" +
      "  color: #FFFFFF; font-size: 0.79rem; font-weight: 650; cursor: pointer;" +
      "}" +
      ".hf-adm-top-btn:hover { background: #007F73; border-color: #007F73; }" +
      ".hf-adm-main {" +
      "  width: 100%; max-width: 1320px; margin: 0 auto;" +
      "  padding: 20px clamp(14px, 3vw, 34px) 64px;" +
      "  display: flex; flex-direction: column; gap: 18px;" +
      "}" +
      "/* KPIs do Admin */" +
      ".hf-adm-kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }" +
      "@media (max-width: 56rem) { .hf-adm-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } }" +
      "@media (max-width: 32rem) { .hf-adm-kpis { grid-template-columns: 1fr; } }" +
      ".hf-adm-kpi {" +
      "  background: #FFFFFF; border: 1px solid #DCE5EC; border-top: 3px solid var(--adm-ac, #007F73);" +
      "  border-radius: 12px; padding: 14px 16px; box-shadow: 0 2px 10px rgba(15, 41, 55, 0.04);" +
      "  display: flex; flex-direction: column; gap: 3px;" +
      "}" +
      ".hf-adm-kpi small { font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: #526775; }" +
      ".hf-adm-kpi strong { font-size: 1.55rem; font-weight: 780; color: #102C3A; line-height: 1.15; font-variant-numeric: tabular-nums; }" +
      ".hf-adm-kpi span { font-size: 0.77rem; color: #64748B; }" +
      "/* Alerta de modo local / setup SQL */" +
      ".hf-adm-setup-banner {" +
      "  background: #FFF9F5; border: 1px solid #EFCBB8; border-left: 4px solid #B84A27;" +
      "  border-radius: 12px; padding: 12px 16px;" +
      "  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 16px;" +
      "  font-size: 0.84rem; color: #5B2714;" +
      "}" +
      ".hf-adm-setup-banner strong { color: #8C3316; }" +
      "/* Abas internas do Admin */" +
      ".hf-adm-tabs {" +
      "  display: flex; flex-wrap: wrap; gap: 6px; padding: 5px;" +
      "  background: #FFFFFF; border: 1px solid #DCE5EC; border-radius: 12px;" +
      "  box-shadow: 0 2px 8px rgba(15, 41, 55, 0.04);" +
      "}" +
      ".hf-adm-tab-btn {" +
      "  display: inline-flex; align-items: center; gap: 8px;" +
      "  padding: 9px 16px; border-radius: 8px; border: 0;" +
      "  background: transparent; color: #48606E; font-size: 0.87rem; font-weight: 650;" +
      "  cursor: pointer; transition: all 0.15s ease;" +
      "}" +
      ".hf-adm-tab-btn:hover { background: #F1F6F8; color: #102C3A; }" +
      ".hf-adm-tab-btn.is-active { background: #102C3A; color: #FFFFFF; font-weight: 700; }" +
      ".hf-adm-tab-count {" +
      "  padding: 1px 7px; border-radius: 999px; font-size: 0.72rem; font-weight: 700;" +
      "  background: rgba(16, 44, 58, 0.08); color: #48606E;" +
      "}" +
      ".hf-adm-tab-btn.is-active .hf-adm-tab-count { background: rgba(134, 220, 195, 0.22); color: #86DCC3; }" +
      "/* Cartão principal da aba */" +
      ".hf-adm-panel {" +
      "  background: #FFFFFF; border: 1px solid #DCE5EC; border-radius: 14px;" +
      "  padding: clamp(16px, 2vw, 22px); box-shadow: 0 3px 14px rgba(15, 41, 55, 0.05);" +
      "}" +
      ".hf-adm-panel-head {" +
      "  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 16px;" +
      "  padding-bottom: 14px; margin-bottom: 14px; border-bottom: 1px solid #E6EEF2;" +
      "}" +
      ".hf-adm-panel-head h2 { margin: 0; font-size: 1.15rem; font-weight: 760; color: #102C3A; }" +
      ".hf-adm-panel-head small { display: block; margin-top: 2px; font-size: 0.82rem; color: #526775; }" +
      ".hf-adm-toolbar {" +
      "  display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; margin-bottom: 14px;" +
      "}" +
      ".hf-adm-toolbar input[type=\"search\"], .hf-adm-toolbar select {" +
      "  height: 36px; padding: 4px 11px; border-radius: 8px; border: 1px solid #C7D5DF;" +
      "  background: #F8FAFC; color: #102C3A; font-size: 0.85rem;" +
      "}" +
      ".hf-adm-toolbar input[type=\"search\"] { flex: 1 1 240px; min-width: 180px; }" +
      ".hf-adm-btn {" +
      "  display: inline-flex; align-items: center; justify-content: center; gap: 6px;" +
      "  height: 36px; padding: 0 14px; border-radius: 8px; border: 1px solid #C7D5DF;" +
      "  background: #F8FAFC; color: #102C3A; font-size: 0.83rem; font-weight: 650; cursor: pointer;" +
      "  white-space: nowrap; transition: all 0.15s ease;" +
      "}" +
      ".hf-adm-btn:hover { background: #E6F4F1; border-color: #007F73; color: #00685E; }" +
      ".hf-adm-btn.is-primary { background: #007F73; border-color: #007F73; color: #FFFFFF; }" +
      ".hf-adm-btn.is-primary:hover { background: #00665C; border-color: #00665C; color: #FFFFFF; }" +
      ".hf-adm-btn.is-danger { color: #B84A27; border-color: #EBC3B4; background: #FFF8F5; }" +
      ".hf-adm-btn.is-danger:hover { background: #B84A27; border-color: #B84A27; color: #FFFFFF; }" +
      ".hf-adm-btn.is-sm { height: 29px; padding: 0 10px; font-size: 0.76rem; }" +
      "/* Tabelas do Admin */" +
      ".hf-adm-tbl-wrap { overflow: auto; border: 1px solid #DCE5EC; border-radius: 10px; }" +
      ".hf-adm-tbl { width: 100%; border-collapse: collapse; font-size: 0.84rem; white-space: nowrap; }" +
      ".hf-adm-tbl th { background: #102C3A; color: #FFFFFF; text-align: left; padding: 10px 12px; font-weight: 650; font-size: 0.78rem; }" +
      ".hf-adm-tbl td { padding: 10px 12px; border-top: 1px solid #E8EFF3; text-align: left; vertical-align: middle; color: #243946; }" +
      ".hf-adm-tbl tbody tr:hover { background: #F6FBFA; }" +
      ".hf-adm-cell-main strong { display: block; color: #102C3A; font-weight: 700; }" +
      ".hf-adm-cell-main small { display: block; color: #526775; font-size: 0.77rem; white-space: normal; max-width: 380px; }" +
      ".hf-adm-pill {" +
      "  display: inline-flex; align-items: center; gap: 5px; padding: 2px 9px; border-radius: 999px;" +
      "  font-size: 0.73rem; font-weight: 700; white-space: nowrap;" +
      "}" +
      ".hf-adm-pill.is-ativo, .hf-adm-pill.is-publicado { background: #E3F4F1; color: #00685E; }" +
      ".hf-adm-pill.is-pendente, .hf-adm-pill.is-rascunho { background: #FFF4E5; color: #9A5114; }" +
      ".hf-adm-pill.is-suspenso, .hf-adm-pill.is-expirado, .hf-adm-pill.is-arquivado { background: #FCECE5; color: #B84A27; }" +
      ".hf-adm-pill.is-admin { background: #102C3A; color: #86DCC3; }" +
      ".hf-adm-pill.is-perfil { background: #EDF3F6; color: #102C3A; }" +
      ".hf-adm-row-acts { display: inline-flex; align-items: center; gap: 6px; }" +
      "/* Grid de Perfis de Acesso */" +
      ".hf-adm-profiles-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }" +
      "@media (max-width: 58rem) { .hf-adm-profiles-grid { grid-template-columns: 1fr; } }" +
      ".hf-adm-profile-card {" +
      "  border: 1px solid #DCE5EC; border-radius: 12px; padding: 16px 18px;" +
      "  background: #FAFDFE; display: flex; flex-direction: column; gap: 10px;" +
      "}" +
      ".hf-adm-profile-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }" +
      ".hf-adm-profile-top h3 { margin: 0; font-size: 1.02rem; color: #102C3A; display: flex; align-items: center; gap: 8px; }" +
      ".hf-adm-profile-dot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; flex: none; }" +
      ".hf-adm-profile-desc { margin: 0; font-size: 0.82rem; color: #526775; line-height: 1.45; }" +
      ".hf-adm-profile-tags { display: flex; flex-wrap: wrap; gap: 5px; }" +
      ".hf-adm-mini-tag { padding: 2px 8px; border-radius: 6px; background: #FFFFFF; border: 1px solid #DCE5EC; font-size: 0.72rem; font-weight: 600; color: #334155; }" +
      ".hf-adm-mini-tag.is-on { background: #E6F4F1; border-color: #B4DDD6; color: #00685E; }" +
      ".hf-adm-profile-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding-top: 10px; border-top: 1px solid #E6EEF2; font-size: 0.78rem; color: #526775; }" +
      "/* Modal do Admin (Usuários, Perfis, Notícias, Legislação) */" +
      "#hfAdminModal { z-index: 8600; padding: 16px; }" +
      ".hf-adm-modal-card { max-width: min(860px, 96vw) !important; width: 96vw !important; max-height: 92vh !important; padding: 20px 24px !important; display: flex; flex-direction: column; overflow: hidden !important; }" +
      ".hf-adm-modal-body { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding-right: 4px; margin-top: 12px; }" +
      ".hf-adm-form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 14px; }" +
      "@media (max-width: 42rem) { .hf-adm-form-grid { grid-template-columns: 1fr; } }" +
      ".hf-adm-field { display: flex; flex-direction: column; gap: 4px; }" +
      ".hf-adm-field.is-full { grid-column: 1 / -1; }" +
      ".hf-adm-field label { font-size: 0.8rem; font-weight: 700; color: #102C3A; }" +
      ".hf-adm-field input, .hf-adm-field select, .hf-adm-field textarea {" +
      "  width: 100%; padding: 8px 11px; border-radius: 8px; border: 1px solid #C2D0DA;" +
      "  background: #FFFFFF; color: #182D3A; font: inherit; font-size: 0.88rem;" +
      "}" +
      ".hf-adm-field textarea { resize: vertical; line-height: 1.5; }" +
      ".hf-adm-field small { font-size: 0.74rem; color: #64748B; }" +
      ".hf-adm-check-inline { display: inline-flex; flex-direction: row; align-items: center; gap: 8px; font-size: 0.84rem; font-weight: 650; color: #102C3A; cursor: pointer; }" +
      ".hf-adm-check-inline input { width: 16px; height: 16px; accent-color: #007F73; margin: 0; }" +
      "/* Matriz de Permissões por Aba */" +
      ".hf-adm-matrix-wrap { border: 1px solid #DCE5EC; border-radius: 10px; padding: 12px 14px; background: #F8FAFB; display: flex; flex-direction: column; gap: 12px; }" +
      ".hf-adm-matrix-group-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px; }" +
      ".hf-adm-matrix-group-head strong { font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.04em; color: #007F73; }" +
      ".hf-adm-matrix-group-acts { display: flex; gap: 8px; }" +
      ".hf-adm-matrix-group-acts button { border: 0; background: none; color: #48606E; font-size: 0.74rem; font-weight: 650; cursor: pointer; padding: 2px 4px; }" +
      ".hf-adm-matrix-group-acts button:hover { color: #007F73; text-decoration: underline; }" +
      ".hf-adm-matrix-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px 12px; }" +
      "@media (max-width: 38rem) { .hf-adm-matrix-grid { grid-template-columns: 1fr; } }" +
      ".hf-adm-matrix-item {" +
      "  display: flex; flex-direction: row; align-items: center; gap: 7px; padding: 6px 9px;" +
      "  border-radius: 7px; background: #FFFFFF; border: 1px solid #E2EBEF;" +
      "  font-size: 0.8rem; font-weight: 600; color: #182D3A; cursor: pointer;" +
      "}" +
      ".hf-adm-matrix-item input { width: 15px; height: 15px; accent-color: #007F73; margin: 0; flex: none; }" +
      ".hf-adm-modal-foot { display: flex; align-items: center; justify-content: flex-end; gap: 8px; padding-top: 14px; margin-top: 14px; border-top: 1px solid #E6EEF2; }" +
      ".hf-adm-empty { padding: 28px 16px; text-align: center; color: #526775; font-size: 0.88rem; }";

    var style = document.createElement("style");
    style.id = ADMIN_STYLE_ID;
    style.textContent = css;
    document.head.appendChild(style);
  }

  function construirHtmlMatrizAbas(selecionadasSet, prefixo) {
    return '<div class="hf-adm-matrix-wrap" data-adm-matrix="' + escHtml(prefixo) + '">' +
      SECOES_GRUPOS.map(function (g) {
        return '<div class="hf-adm-matrix-group" data-adm-group="' + g.grupo + '">' +
          '  <div class="hf-adm-matrix-group-head">' +
          '    <strong>' + escHtml(g.nome) + '</strong>' +
          '    <div class="hf-adm-matrix-group-acts">' +
          '      <button type="button" data-adm-mark-group="' + g.grupo + '" data-val="1">Marcar grupo</button>' +
          '      <button type="button" data-adm-mark-group="' + g.grupo + '" data-val="0">Desmarcar</button>' +
          '    </div>' +
          '  </div>' +
          '  <div class="hf-adm-matrix-grid">' +
          g.itens.map(function (it) {
            var chk = selecionadasSet.has(it.id) ? " checked" : "";
            return '<label class="hf-adm-matrix-item">' +
              '<input type="checkbox" name="' + escHtml(prefixo) + '_aba" value="' + escHtml(it.id) + '"' + chk + '>' +
              '<span>' + escHtml(it.nome) + '</span>' +
              '</label>';
          }).join("") +
          '  </div>' +
          '</div>';
      }).join("") +
      '</div>';
  }

  function vincularAcoesMatriz(container) {
    container.querySelectorAll("[data-adm-mark-group]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var grp = btn.getAttribute("data-adm-mark-group");
        var val = btn.getAttribute("data-val") === "1";
        var box = container.querySelector('[data-adm-group="' + grp + '"]');
        if (box) {
          box.querySelectorAll('input[type="checkbox"]').forEach(function (c) { c.checked = val; });
        }
      });
    });
  }

  function coletarAbasMatriz(container) {
    return Array.from(container.querySelectorAll('input[type="checkbox"]:checked')).map(function (c) { return c.value; });
  }

  function abrirModalAdmin(titulo, subtitulo, bodyHtml, onBind) {
    var modal = document.getElementById("hfAdminModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "hfAdminModal";
      modal.className = "modal-backdrop";
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");
      document.body.appendChild(modal);
      modal.addEventListener("click", function (ev) {
        if (ev.target === modal) modal.classList.remove("open");
      });
    }
    modal.innerHTML =
      '<div class="modal-card hf-adm-modal-card">' +
      '  <div class="hf-modal-serie-head">' +
      '    <div>' +
      '      <h3>' + escHtml(titulo) + '</h3>' +
      (subtitulo ? '<small>' + escHtml(subtitulo) + '</small>' : '') +
      '    </div>' +
      '    <button type="button" class="hf-modal-serie-close" id="hfAdmModalClose" aria-label="Fechar">×</button>' +
      '  </div>' +
      '  <div class="hf-adm-modal-body">' + bodyHtml + '</div>' +
      '</div>';
    modal.querySelector("#hfAdmModalClose").onclick = function () { modal.classList.remove("open"); };
    modal.classList.add("open");
    if (typeof onBind === "function") onBind(modal);
  }

  function fecharModalAdmin() {
    var modal = document.getElementById("hfAdminModal");
    if (modal) modal.classList.remove("open");
  }

  // ---- Modal: Cadastro / Edição de Usuário ----
  function abrirFormUsuario(userId) {
    var existente = userId ? ESTADO.usuarios.find(function (u) { return String(u.id) === String(userId); }) : null;
    var perfSlug = existente ? existente.perfil_slug : (ESTADO.perfis[2] ? ESTADO.perfis[2].slug : "corporativo");
    var perfObj = obterPerfilPorSlug(perfSlug) || ESTADO.perfis[0];
    var usaCustom = Boolean(existente && extrairArrayAbas(existente.permissoes_custom));
    var abasIniciais = new Set(
      (usaCustom ? extrairArrayAbas(existente.permissoes_custom) : (perfObj ? perfObj.permissoes_abas : TODAS_ABAS)) || []
    );

    var opcoesPerfil = ESTADO.perfis.map(function (p) {
      return '<option value="' + escHtml(p.slug) + '"' + (p.slug === perfSlug ? " selected" : "") + '>' + escHtml(p.nome) + ' (' + p.permissoes_abas.length + ' abas)</option>';
    }).join("");

    var bodyHtml =
      '<form id="hfAdmUserForm">' +
      '  <div class="hf-adm-form-grid">' +
      '    <div class="hf-adm-field"><label for="admUNome">Nome completo *</label><input id="admUNome" required value="' + escHtml(existente ? existente.nome : "") + '" placeholder="Ex.: Maria Oliveira"></div>' +
      '    <div class="hf-adm-field"><label for="admUEmail">E-mail de login *</label><input id="admUEmail" type="email" required value="' + escHtml(existente ? existente.email : "") + '" placeholder="usuario@prefeitura.gov.br"></div>' +
      '    <div class="hf-adm-field"><label for="admUOrg">Órgão / Empresa</label><input id="admUOrg" value="' + escHtml(existente ? existente.organizacao : "") + '" placeholder="Ex.: Prefeitura de Itajaí"></div>' +
      '    <div class="hf-adm-field"><label for="admUPerfil">Perfil de Assinatura *</label><select id="admUPerfil">' + opcoesPerfil + '</select></div>' +
      '    <div class="hf-adm-field"><label for="admURole">Papel na Plataforma</label><select id="admURole">' +
      '      <option value="assinante"' + (!existente || existente.role !== "admin" ? " selected" : "") + '>Assinante (acesso conforme perfil)</option>' +
      '      <option value="admin"' + (existente && existente.role === "admin" ? " selected" : "") + '>Administrador (acesso total + gestão)</option>' +
      '    </select></div>' +
      '    <div class="hf-adm-field"><label for="admUStatus">Status da Assinatura</label><select id="admUStatus">' +
      '      <option value="ativo"' + (!existente || existente.status === "ativo" ? " selected" : "") + '>Ativo</option>' +
      '      <option value="pendente"' + (existente && existente.status === "pendente" ? " selected" : "") + '>Pendente</option>' +
      '      <option value="suspenso"' + (existente && existente.status === "suspenso" ? " selected" : "") + '>Suspenso</option>' +
      '      <option value="expirado"' + (existente && existente.status === "expirado" ? " selected" : "") + '>Expirado</option>' +
      '    </select></div>' +
      '    <div class="hf-adm-field"><label for="admUVal">Validade até (opcional)</label><input id="admUVal" type="date" value="' + escHtml(existente && existente.validade_ate ? String(existente.validade_ate).slice(0, 10) : "") + '"><small>Deixe em branco para assinatura sem prazo fixo.</small></div>' +
      '    <div class="hf-adm-field"><label for="admUExp">Exportação CSV / PDF</label><select id="admUExp">' +
      '      <option value="perfil"' + (!existente || existente.permite_exportacao == null ? " selected" : "") + '>Seguir regra do perfil</option>' +
      '      <option value="sim"' + (existente && existente.permite_exportacao === true ? " selected" : "") + '>Permitir exportação</option>' +
      '      <option value="nao"' + (existente && existente.permite_exportacao === false ? " selected" : "") + '>Bloquear exportação</option>' +
      '    </select></div>' +
      (!existente ? (
        '    <div class="hf-adm-field is-full" style="padding:10px 12px;background:#F4F8FA;border:1px solid #DCE5EC;border-radius:9px">' +
        '      <label class="hf-adm-check-inline"><input type="checkbox" id="admUCriarAuth"> Criar também credencial de acesso (e-mail/senha) no Supabase Auth</label>' +
        '      <div id="admUAuthSenhaWrap" hidden style="margin-top:8px"><input id="admUAuthSenha" type="password" minlength="6" placeholder="Defina uma senha inicial (mín. 6 caracteres)"></div>' +
        '      <small style="margin-top:4px">Opcional: se o usuário já possui login no Supabase Auth, basta cadastrar o mesmo e-mail acima.</small>' +
        '    </div>'
      ) : "") +
      '    <div class="hf-adm-field is-full">' +
      '      <label class="hf-adm-check-inline"><input type="checkbox" id="admUUsaCustom"' + (usaCustom ? " checked" : "") + '> Personalizar autorização por aba/seção apenas para este usuário</label>' +
      '      <small>Quando desmarcado, o usuário herda automaticamente a matriz do Perfil de Assinatura selecionado.</small>' +
      '    </div>' +
      '    <div id="admUMatrixBox" class="hf-adm-field is-full"' + (usaCustom ? "" : " hidden") + '>' +
      construirHtmlMatrizAbas(abasIniciais, "user") +
      '    </div>' +
      '    <div class="hf-adm-field is-full"><label for="admUObs">Observações internas</label><textarea id="admUObs" rows="2" placeholder="Nº do empenho, contrato ou anotações de atendimento…">' + escHtml(existente ? existente.observacoes : "") + '</textarea></div>' +
      '  </div>' +
      '  <div class="hf-adm-modal-foot">' +
      '    <button type="button" class="hf-adm-btn" id="admUCancel">Cancelar</button>' +
      '    <button type="submit" class="hf-adm-btn is-primary" id="admUSave">' + (existente ? "Salvar alterações" : "Cadastrar usuário") + '</button>' +
      '  </div>' +
      '</form>';

    abrirModalAdmin(
      existente ? "Editar Usuário e Permissões" : "Novo Usuário / Assinatura",
      "Controle perfil de assinatura, validade e autorização granular por aba/seção.",
      bodyHtml,
      function (modal) {
        var form = modal.querySelector("#hfAdmUserForm");
        var chkCustom = modal.querySelector("#admUUsaCustom");
        var matrixBox = modal.querySelector("#admUMatrixBox");
        var selPerfil = modal.querySelector("#admUPerfil");
        var chkAuth = modal.querySelector("#admUCriarAuth");
        var authWrap = modal.querySelector("#admUAuthSenhaWrap");

        vincularAcoesMatriz(matrixBox);
        chkCustom.addEventListener("change", function () {
          matrixBox.hidden = !chkCustom.checked;
        });
        selPerfil.addEventListener("change", function () {
          if (!chkCustom.checked) {
            var p = obterPerfilPorSlug(selPerfil.value);
            if (p) {
              var s = new Set(p.permissoes_abas);
              matrixBox.querySelectorAll('input[type="checkbox"]').forEach(function (c) {
                c.checked = s.has(c.value);
              });
            }
          }
        });
        if (chkAuth && authWrap) {
          chkAuth.addEventListener("change", function () {
            authWrap.hidden = !chkAuth.checked;
          });
        }
        modal.querySelector("#admUCancel").onclick = fecharModalAdmin;

        form.addEventListener("submit", async function (ev) {
          ev.preventDefault();
          var btn = modal.querySelector("#admUSave");
          btn.disabled = true;
          btn.textContent = "Salvando…";
          try {
            var expVal = modal.querySelector("#admUExp").value;
            var payload = {
              nome: modal.querySelector("#admUNome").value.trim(),
              email: modal.querySelector("#admUEmail").value.trim().toLowerCase(),
              organizacao: modal.querySelector("#admUOrg").value.trim(),
              perfil_slug: selPerfil.value,
              role: modal.querySelector("#admURole").value,
              status: modal.querySelector("#admUStatus").value,
              validade_ate: modal.querySelector("#admUVal").value || null,
              permite_exportacao: expVal === "sim" ? true : expVal === "nao" ? false : null,
              permissoes_custom: chkCustom.checked ? coletarAbasMatriz(matrixBox) : null,
              observacoes: modal.querySelector("#admUObs").value.trim()
            };
            var criarAuth = Boolean(chkAuth && chkAuth.checked);
            var senhaAuth = criarAuth ? (modal.querySelector("#admUAuthSenha")?.value || "") : "";
            await salvarUsuarioAdmin(payload, existente ? existente.id : null, criarAuth, senhaAuth);
            fecharModalAdmin();
            mostrarToast(existente ? "Usuário atualizado com sucesso." : "Usuário cadastrado com sucesso.");
          } catch (err) {
            mostrarToast("Erro ao salvar usuário: " + (err.message || err), "erro");
            btn.disabled = false;
            btn.textContent = existente ? "Salvar alterações" : "Cadastrar usuário";
          }
        });
      }
    );
  }

  // ---- Modal: Cadastro / Edição de Perfil de Acesso ----
  function abrirFormPerfil(slug) {
    var existente = slug ? obterPerfilPorSlug(slug) : null;
    var abasSet = new Set(existente ? existente.permissoes_abas : ["projecao", "origemDestino", "novidades"]);

    var bodyHtml =
      '<form id="hfAdmPerfilForm">' +
      '  <div class="hf-adm-form-grid">' +
      '    <div class="hf-adm-field"><label for="admPNome">Nome do Perfil / Plano *</label><input id="admPNome" required value="' + escHtml(existente ? existente.nome : "") + '" placeholder="Ex.: Consórcio Intermunicipal"></div>' +
      '    <div class="hf-adm-field"><label for="admPSlug">Identificador (slug) *</label><input id="admPSlug" required value="' + escHtml(existente ? existente.slug : "") + '"' + (existente ? " readonly" : "") + ' placeholder="ex.: consorcio"></div>' +
      '    <div class="hf-adm-field"><label for="admPCor">Cor da tag</label><input id="admPCor" type="color" value="' + escHtml(existente ? existente.cor_badge : "#007F73") + '" style="height:38px;padding:3px 6px"></div>' +
      '    <div class="hf-adm-field"><label for="admPOrdem">Ordem de exibição</label><input id="admPOrdem" type="number" min="1" max="99" value="' + escHtml(existente ? existente.ordem : (ESTADO.perfis.length + 1)) + '"></div>' +
      '    <div class="hf-adm-field is-full"><label for="admPDesc">Descrição</label><input id="admPDesc" value="' + escHtml(existente ? existente.descricao : "") + '" placeholder="Resumo das permissões incluídas nesta assinatura"></div>' +
      '    <div class="hf-adm-field is-full"><label class="hf-adm-check-inline"><input type="checkbox" id="admPExp"' + (existente && existente.permite_exportacao ? " checked" : "") + '> Autorizar exportação de dados (CSV / PDF)</label></div>' +
      '    <div class="hf-adm-field is-full"><label>Abas e seções autorizadas neste perfil</label>' + construirHtmlMatrizAbas(abasSet, "perfil") + '</div>' +
      '  </div>' +
      '  <div class="hf-adm-modal-foot">' +
      '    <button type="button" class="hf-adm-btn" id="admPCancel">Cancelar</button>' +
      '    <button type="submit" class="hf-adm-btn is-primary" id="admPSave">' + (existente ? "Salvar perfil" : "Criar perfil") + '</button>' +
      '  </div>' +
      '</form>';

    abrirModalAdmin(
      existente ? "Editar Perfil · " + existente.nome : "Novo Perfil de Acesso",
      "Defina quais abas e seções da plataforma ficam visíveis para assinantes deste perfil.",
      bodyHtml,
      function (modal) {
        var form = modal.querySelector("#hfAdmPerfilForm");
        var inpNome = modal.querySelector("#admPNome");
        var inpSlug = modal.querySelector("#admPSlug");
        vincularAcoesMatriz(modal);
        if (!existente) {
          inpNome.addEventListener("input", function () {
            if (!inpSlug.dataset.edited) inpSlug.value = gerarSlug(inpNome.value);
          });
          inpSlug.addEventListener("input", function () { inpSlug.dataset.edited = "1"; });
        }
        modal.querySelector("#admPCancel").onclick = fecharModalAdmin;
        form.addEventListener("submit", async function (ev) {
          ev.preventDefault();
          var btn = modal.querySelector("#admPSave");
          btn.disabled = true;
          btn.textContent = "Salvando…";
          try {
            var sl = existente ? existente.slug : gerarSlug(inpSlug.value || inpNome.value);
            if (!existente && obterPerfilPorSlug(sl)) {
              throw new Error('Já existe um perfil com o identificador "' + sl + '".');
            }
            var perfil = {
              slug: sl,
              nome: inpNome.value.trim(),
              descricao: modal.querySelector("#admPDesc").value.trim(),
              cor_badge: modal.querySelector("#admPCor").value || "#007F73",
              ordem: Number(modal.querySelector("#admPOrdem").value) || 10,
              permite_exportacao: modal.querySelector("#admPExp").checked,
              permissoes_abas: coletarAbasMatriz(modal),
              ativo: true
            };
            await salvarPerfilAdmin(perfil, !existente);
            fecharModalAdmin();
            mostrarToast("Perfil de acesso salvo e aplicado.");
          } catch (err) {
            mostrarToast("Erro ao salvar perfil: " + (err.message || err), "erro");
            btn.disabled = false;
            btn.textContent = existente ? "Salvar perfil" : "Criar perfil";
          }
        });
      }
    );
  }

  // ---- Modal: Cadastro / Edição de Notícia / Análise ----
  function abrirFormNoticia(id) {
    var existente = id ? ESTADO.noticias.find(function (n) { return String(n.id) === String(id); }) : null;
    var hoje = new Date().toISOString().slice(0, 10);

    var bodyHtml =
      '<form id="hfAdmNewsForm">' +
      '  <div class="hf-adm-form-grid">' +
      '    <div class="hf-adm-field is-full"><label for="admNTitulo">Título da publicação *</label><input id="admNTitulo" required value="' + escHtml(existente ? existente.titulo : "") + '" placeholder="Ex.: Impacto da LC 227/2026 no Seguro-Receita municipal"></div>' +
      '    <div class="hf-adm-field"><label for="admNCat">Categoria *</label><select id="admNCat">' +
      '      <option value="analises"' + (!existente || existente.categoria === "analises" ? " selected" : "") + '>Análises Técnicas</option>' +
      '      <option value="noticias"' + (existente && existente.categoria === "noticias" ? " selected" : "") + '>Notícias</option>' +
      '      <option value="painel"' + (existente && existente.categoria === "painel" ? " selected" : "") + '>Atualizações do Painel</option>' +
      '    </select></div>' +
      '    <div class="hf-adm-field"><label for="admNStatus">Status</label><select id="admNStatus">' +
      '      <option value="publicado"' + (!existente || existente.status === "publicado" ? " selected" : "") + '>Publicado (visível na aba)</option>' +
      '      <option value="rascunho"' + (existente && existente.status === "rascunho" ? " selected" : "") + '>Rascunho (apenas admin)</option>' +
      '      <option value="arquivado"' + (existente && existente.status === "arquivado" ? " selected" : "") + '>Arquivado</option>' +
      '    </select></div>' +
      '    <div class="hf-adm-field"><label for="admNData">Data de publicação</label><input id="admNData" type="date" value="' + escHtml(existente && existente.data_publicacao ? String(existente.data_publicacao).slice(0, 10) : hoje) + '"></div>' +
      '    <div class="hf-adm-field"><label for="admNAutor">Autor / Equipe</label><input id="admNAutor" value="' + escHtml(existente ? existente.autor : "Equipe Observatório IBS") + '"></div>' +
      '    <div class="hf-adm-field"><label for="admNFonte">Nome da fonte (opcional)</label><input id="admNFonte" value="' + escHtml(existente ? existente.fonte_nome : "") + '" placeholder="Ex.: CGIBS, Ministério da Fazenda, IPEA"></div>' +
      '    <div class="hf-adm-field"><label for="admNUrl">Link externo (opcional)</label><input id="admNUrl" type="url" value="' + escHtml(existente ? existente.url_externa : "") + '" placeholder="https://..."></div>' +
      '    <div class="hf-adm-field is-full"><label class="hf-adm-check-inline"><input type="checkbox" id="admNDestaque"' + (existente && existente.destaque ? " checked" : "") + '> Fixar como destaque no topo da aba Notícias e Análises</label></div>' +
      '    <div class="hf-adm-field is-full"><label for="admNResumo">Resumo / Chamada (exibido no card) *</label><textarea id="admNResumo" rows="2" required placeholder="Síntese objetiva em 2 ou 3 linhas…">' + escHtml(existente ? existente.resumo : "") + '</textarea></div>' +
      '    <div class="hf-adm-field is-full"><label for="admNConteudo">Conteúdo completo (exibido ao abrir o artigo)</label><textarea id="admNConteudo" rows="8" placeholder="Texto completo da análise técnica ou notícia. Separe parágrafos com uma linha em branco.">' + escHtml(existente ? existente.conteudo : "") + '</textarea></div>' +
      '  </div>' +
      '  <div class="hf-adm-modal-foot">' +
      '    <button type="button" class="hf-adm-btn" id="admNCancel">Cancelar</button>' +
      '    <button type="submit" class="hf-adm-btn is-primary" id="admNSave">' + (existente ? "Salvar publicação" : "Publicar conteúdo") + '</button>' +
      '  </div>' +
      '</form>';

    abrirModalAdmin(
      existente ? "Editar Publicação · Notícias e Análises" : "Nova Publicação · Notícias e Análises",
      "Ao salvar com status Publicado, o conteúdo fica imediatamente visível na aba Notícias e Análises.",
      bodyHtml,
      function (modal) {
        var form = modal.querySelector("#hfAdmNewsForm");
        modal.querySelector("#admNCancel").onclick = fecharModalAdmin;
        form.addEventListener("submit", async function (ev) {
          ev.preventDefault();
          var btn = modal.querySelector("#admNSave");
          btn.disabled = true;
          btn.textContent = "Salvando…";
          try {
            var payload = {
              titulo: modal.querySelector("#admNTitulo").value.trim(),
              categoria: modal.querySelector("#admNCat").value,
              status: modal.querySelector("#admNStatus").value,
              data_publicacao: modal.querySelector("#admNData").value || hoje,
              autor: modal.querySelector("#admNAutor").value.trim(),
              fonte_nome: modal.querySelector("#admNFonte").value.trim(),
              url_externa: modal.querySelector("#admNUrl").value.trim(),
              destaque: modal.querySelector("#admNDestaque").checked,
              resumo: modal.querySelector("#admNResumo").value.trim(),
              conteudo: modal.querySelector("#admNConteudo").value.trim()
            };
            await salvarNoticiaAdmin(payload, existente ? existente.id : null);
            fecharModalAdmin();
            mostrarToast(existente ? "Publicação atualizada." : "Publicação criada com sucesso.");
          } catch (err) {
            mostrarToast("Erro ao salvar publicação: " + (err.message || err), "erro");
            btn.disabled = false;
            btn.textContent = existente ? "Salvar publicação" : "Publicar conteúdo";
          }
        });
      }
    );
  }

  // ---- Modal: Cadastro / Edição de Ato no Repositório Legislativo ----
  async function abrirFormLegislacao(atoId) {
    var existente = null;
    if (atoId) {
      mostrarToast("Carregando texto integral do ato…");
      try {
        existente = await buscarTextoIntegralAto(atoId);
      } catch (err) {
        mostrarToast("Erro ao carregar ato: " + (err.message || err), "erro");
        return;
      }
    }
    var hoje = new Date().toISOString().slice(0, 10);

    var bodyHtml =
      '<form id="hfAdmLegForm">' +
      '  <div class="hf-adm-form-grid">' +
      '    <div class="hf-adm-field is-full"><label for="admLTitulo">Título oficial do ato normativo *</label><input id="admLTitulo" required value="' + escHtml(existente ? existente.titulo : "") + '" placeholder="Ex.: Resolução CGIBS nº 18, de 10 de dezembro de 2026"></div>' +
      '    <div class="hf-adm-field"><label for="admLId">Identificador único (ID / slug) *</label><input id="admLId" required value="' + escHtml(existente ? existente.id : "") + '"' + (existente ? " readonly" : "") + ' placeholder="ex.: res-cgibs-18-2026"></div>' +
      '    <div class="hf-adm-field"><label for="admLCat">Camada / Categoria Normativa *</label><select id="admLCat">' +
      '      <option value="Emenda Constitucional"' + (existente && /emenda/i.test(existente.categoria) ? " selected" : "") + '>Emenda Constitucional</option>' +
      '      <option value="Lei Complementar"' + (existente && /lei complementar/i.test(existente.categoria) ? " selected" : "") + '>Lei Complementar</option>' +
      '      <option value="Resolução CGIBS"' + (!existente || /resolu/i.test(existente.categoria) ? " selected" : "") + '>Resolução CGIBS</option>' +
      '      <option value="Portaria / Ato Conjunto"' + (existente && /portaria|ato|outro|instru/i.test(existente.categoria) ? " selected" : "") + '>Portaria / Ato Conjunto</option>' +
      '    </select></div>' +
      '    <div class="hf-adm-field"><label for="admLData">Data de publicação</label><input id="admLData" type="date" value="' + escHtml(existente && existente.data_publicacao ? String(existente.data_publicacao).slice(0, 10) : hoje) + '"></div>' +
      '    <div class="hf-adm-field"><label for="admLOrdem">Ordem de exibição</label><input id="admLOrdem" type="number" min="0" max="9999" value="' + escHtml(existente && existente.ordem != null ? existente.ordem : (ESTADO.legislacao.length + 1)) + '"></div>' +
      '    <div class="hf-adm-field is-full"><label for="admLUrl">Link oficial (Planalto / DOU / CGIBS)</label><input id="admLUrl" type="url" value="' + escHtml(existente ? existente.url_oficial : "") + '" placeholder="https://www.planalto.gov.br/..."></div>' +
      '    <div class="hf-adm-field is-full"><label for="admLEmenta">Ementa *</label><textarea id="admLEmenta" rows="2" required placeholder="Resumo oficial do objeto do ato normativo…">' + escHtml(existente ? existente.ementa : "") + '</textarea></div>' +
      '    <div class="hf-adm-field is-full">' +
      '      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">' +
      '        <label for="admLTexto">Texto integral (estruturado por Art. / §§ / incisos) *</label>' +
      '        <label class="hf-adm-btn is-sm" style="cursor:pointer">Importar .txt<input type="file" id="admLFileTxt" accept=".txt,text/plain" hidden></label>' +
      '      </div>' +
      '      <textarea id="admLTexto" rows="10" required placeholder="Cole o texto integral do ato normativo ou importe um arquivo .txt…">' + escHtml(existente ? existente.texto_integral : "") + '</textarea>' +
      '      <small id="admLCharsInfo"></small>' +
      '    </div>' +
      '  </div>' +
      '  <div class="hf-adm-modal-foot">' +
      '    <button type="button" class="hf-adm-btn" id="admLCancel">Cancelar</button>' +
      '    <button type="submit" class="hf-adm-btn is-primary" id="admLSave">' + (existente ? "Atualizar ato no Supabase" : "Publicar ato no Repositório") + '</button>' +
      '  </div>' +
      '</form>';

    abrirModalAdmin(
      existente ? "Editar Ato · Repositório Legislativo" : "Novo Ato Normativo · Repositório Legislativo",
      "Salva diretamente em public.legislacao_ibs e atualiza o leitor integral com busca por artigo.",
      bodyHtml,
      function (modal) {
        var form = modal.querySelector("#hfAdmLegForm");
        var inpTit = modal.querySelector("#admLTitulo");
        var inpId = modal.querySelector("#admLId");
        var txtArea = modal.querySelector("#admLTexto");
        var charsInfo = modal.querySelector("#admLCharsInfo");
        var fileInp = modal.querySelector("#admLFileTxt");

        function attChars() {
          if (charsInfo) charsInfo.textContent = (txtArea.value.length || 0).toLocaleString("pt-BR") + " caracteres no texto integral.";
        }
        attChars();
        txtArea.addEventListener("input", attChars);

        if (!existente) {
          inpTit.addEventListener("input", function () {
            if (!inpId.dataset.edited) inpId.value = gerarSlug(inpTit.value);
          });
          inpId.addEventListener("input", function () { inpId.dataset.edited = "1"; });
        }

        if (fileInp) {
          fileInp.addEventListener("change", function () {
            var f = fileInp.files && fileInp.files[0];
            if (!f) return;
            f.text().then(function (txt) {
              txtArea.value = txt;
              attChars();
              mostrarToast('Arquivo "' + f.name + '" carregado.');
            }).catch(function () {
              mostrarToast("Não foi possível ler o arquivo .txt.", "erro");
            });
          });
        }

        modal.querySelector("#admLCancel").onclick = fecharModalAdmin;
        form.addEventListener("submit", async function (ev) {
          ev.preventDefault();
          var btn = modal.querySelector("#admLSave");
          btn.disabled = true;
          btn.textContent = "Salvando…";
          try {
            var payload = {
              id: existente ? existente.id : gerarSlug(inpId.value || inpTit.value),
              titulo: inpTit.value.trim(),
              categoria: modal.querySelector("#admLCat").value,
              data_publicacao: modal.querySelector("#admLData").value || hoje,
              ordem: Number(modal.querySelector("#admLOrdem").value) || 0,
              url_oficial: modal.querySelector("#admLUrl").value.trim(),
              ementa: modal.querySelector("#admLEmenta").value.trim(),
              texto_integral: txtArea.value
            };
            await salvarAtoLegislativoAdmin(payload, existente ? existente.id : null);
            fecharModalAdmin();
            mostrarToast(existente ? "Ato normativo atualizado no Repositório Legislativo." : "Novo ato publicado no Repositório Legislativo.");
          } catch (err) {
            mostrarToast("Erro ao salvar ato: " + (err.message || err), "erro");
            btn.disabled = false;
            btn.textContent = existente ? "Atualizar ato no Supabase" : "Publicar ato no Repositório";
          }
        });
      }
    );
  }

  // ==================== RENDERIZAÇÃO DO AMBIENTE DO ADMINISTRADOR ====================

  function construirAdminView() {
    var view = document.getElementById(ADMIN_VIEW_ID);
    if (view) return view;

    view = document.createElement("div");
    view.id = ADMIN_VIEW_ID;
    view.hidden = true;
    view.setAttribute("aria-label", "Ambiente do Administrador");
    view.innerHTML =
      '<header class="hf-adm-topbar">' +
      '  <div class="hf-adm-top-left">' +
      '    <div class="hf-adm-shield" aria-hidden="true">' +
      '      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>' +
      '    </div>' +
      '    <div class="hf-adm-top-title">' +
      '      <h1>Ambiente do Administrador</h1>' +
      '      <span>Observatório IBS · Gestão de Usuários, Perfis e Conteúdo</span>' +
      '    </div>' +
      '  </div>' +
      '  <div class="hf-adm-top-right">' +
      '    <span id="hfAdmSourcePill" class="hf-adm-source-pill"><i></i>Conectando…</span>' +
      '    <label class="hf-adm-sim-wrap"><span>Testar visão:</span><select id="hfAdmSimSelect" aria-label="Simular visualização de um perfil de assinatura"></select></label>' +
      '    <button type="button" class="hf-adm-top-btn" id="hfAdmBtnRefresh">↻ Atualizar</button>' +
      '    <button type="button" class="hf-adm-top-btn" id="hfAdmBtnBackHub">← Painel Inicial</button>' +
      '    <button type="button" class="hf-adm-top-btn" id="hfAdmBtnLogout">Sair</button>' +
      '  </div>' +
      '</header>' +
      '<div class="hf-adm-main">' +
      '  <div id="hfAdmSetupBanner" class="hf-adm-setup-banner" hidden>' +
      '    <div><strong>Banco de gestão em modo local:</strong> execute o script <code>supabase_admin_setup.sql</code> no SQL Editor do Supabase para sincronizar usuários, perfis de acesso e notícias na nuvem.</div>' +
      '    <button type="button" class="hf-adm-btn is-sm" id="hfAdmRetrySb">Testar conexão Supabase</button>' +
      '  </div>' +
      '  <section id="hfAdmKpis" class="hf-adm-kpis" aria-label="Indicadores administrativos"></section>' +
      '  <nav id="hfAdmTabs" class="hf-adm-tabs" role="tablist" aria-label="Módulos administrativos">' +
      '    <button type="button" role="tab" class="hf-adm-tab-btn is-active" data-adm-tab="usuarios" aria-selected="true">Usuários &amp; Assinaturas <span class="hf-adm-tab-count" id="hfAdmCntUsers">0</span></button>' +
      '    <button type="button" role="tab" class="hf-adm-tab-btn" data-adm-tab="perfis" aria-selected="false">Perfis de Acesso <span class="hf-adm-tab-count" id="hfAdmCntPerfis">0</span></button>' +
      '    <button type="button" role="tab" class="hf-adm-tab-btn" data-adm-tab="noticias" aria-selected="false">Notícias e Análises <span class="hf-adm-tab-count" id="hfAdmCntNews">0</span></button>' +
      '    <button type="button" role="tab" class="hf-adm-tab-btn" data-adm-tab="legislacao" aria-selected="false">Repositório Legislativo <span class="hf-adm-tab-count" id="hfAdmCntLeg">0</span></button>' +
      '  </nav>' +
      '  <section id="hfAdmBody" class="hf-adm-panel" aria-live="polite"></section>' +
      '</div>';

    document.body.appendChild(view);

    view.querySelector("#hfAdmBtnBackHub").onclick = function () {
      fecharPainelAdmin();
      if (window.hfPainelInicial && typeof window.hfPainelInicial.abrir === "function") {
        window.hfPainelInicial.abrir();
      }
    };
    view.querySelector("#hfAdmBtnLogout").onclick = function () {
      fecharPainelAdmin();
      if (typeof window.hfVoltarParaLanding === "function") window.hfVoltarParaLanding(true);
    };
    view.querySelector("#hfAdmBtnRefresh").onclick = function () {
      carregarDadosAdmin().then(function () { mostrarToast("Dados atualizados."); });
    };
    view.querySelector("#hfAdmRetrySb").onclick = function () {
      carregarDadosAdmin().then(function () {
        mostrarToast(ESTADO.fonteDados === "supabase" ? "Conectado às tabelas do Supabase!" : "Tabelas administrativas ainda não encontradas no Supabase.", ESTADO.fonteDados === "supabase" ? "ok" : "aviso");
      });
    };
    view.querySelector("#hfAdmSimSelect").addEventListener("change", function (ev) {
      var val = ev.target.value;
      ESTADO.perfilSimuladoSlug = val || null;
      recalcularPermissoesEfetivas();
      aplicarRestricoesUI();
      sincronizarBotoesAdmin();
      if (val) {
        fecharPainelAdmin();
        if (window.hfPainelInicial && typeof window.hfPainelInicial.abrir === "function") {
          window.hfPainelInicial.abrir();
        }
        mostrarToast("Pré-visualizando o site como: " + (obterPerfilPorSlug(val)?.nome || val));
      }
    });
    view.querySelector("#hfAdmTabs").addEventListener("click", function (ev) {
      var btn = ev.target.closest("button[data-adm-tab]");
      if (!btn) return;
      ESTADO.abaAtiva = btn.getAttribute("data-adm-tab");
      renderizarAdminCompleto();
    });

    return view;
  }

  function renderizarAdminCompleto() {
    var view = document.getElementById(ADMIN_VIEW_ID);
    if (!view) return;

    // Status pill & banner
    var pill = view.querySelector("#hfAdmSourcePill");
    var banner = view.querySelector("#hfAdmSetupBanner");
    if (pill) {
      var isSb = ESTADO.fonteDados === "supabase";
      pill.classList.toggle("is-sb", isSb);
      pill.innerHTML = '<i></i>' + (isSb ? "Supabase conectado" : "Modo Local · SQL pendente");
    }
    if (banner) {
      banner.hidden = ESTADO.fonteDados === "supabase";
    }

    // Seletor de simulação de perfil
    var simSel = view.querySelector("#hfAdmSimSelect");
    if (simSel) {
      simSel.innerHTML = '<option value="">Administrador (Total)</option>' +
        ESTADO.perfis.filter(function (p) { return p.slug !== "administrador"; }).map(function (p) {
          return '<option value="' + escHtml(p.slug) + '"' + (ESTADO.perfilSimuladoSlug === p.slug ? " selected" : "") + '>' + escHtml(p.nome) + '</option>';
        }).join("");
    }

    // Contadores & KPIs
    var usuariosAtivos = ESTADO.usuarios.filter(function (u) { return u.status === "ativo"; }).length;
    var newsPub = ESTADO.noticias.filter(function (n) { return n.status === "publicado"; }).length;
    var newsRasc = ESTADO.noticias.filter(function (n) { return n.status === "rascunho"; }).length;

    view.querySelector("#hfAdmCntUsers").textContent = String(ESTADO.usuarios.length);
    view.querySelector("#hfAdmCntPerfis").textContent = String(ESTADO.perfis.length);
    view.querySelector("#hfAdmCntNews").textContent = String(ESTADO.noticias.length);
    view.querySelector("#hfAdmCntLeg").textContent = String(ESTADO.legislacao.length);

    view.querySelector("#hfAdmKpis").innerHTML =
      '<div class="hf-adm-kpi" style="--adm-ac:#007F73"><small>Usuários / Assinaturas</small><strong>' + usuariosAtivos + ' ativos</strong><span>' + ESTADO.usuarios.length + ' cadastro(s) no total</span></div>' +
      '<div class="hf-adm-kpi" style="--adm-ac:#102C3A"><small>Perfis de Acesso</small><strong>' + ESTADO.perfis.length + ' perfis</strong><span>Controle granular em ' + TODAS_ABAS.length + ' abas/seções</span></div>' +
      '<div class="hf-adm-kpi" style="--adm-ac:#2F7E79"><small>Notícias e Análises</small><strong>' + newsPub + ' publicadas</strong><span>' + newsRasc + ' rascunho(s) · ' + ESTADO.noticias.length + ' no total</span></div>' +
      '<div class="hf-adm-kpi" style="--adm-ac:#B84A27"><small>Repositório Legislativo</small><strong>' + ESTADO.legislacao.length + ' atos</strong><span>Tabela public.legislacao_ibs</span></div>';

    // Tabs active state
    view.querySelectorAll("#hfAdmTabs button[data-adm-tab]").forEach(function (b) {
      var on = b.getAttribute("data-adm-tab") === ESTADO.abaAtiva;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", String(on));
    });

    var body = view.querySelector("#hfAdmBody");
    if (ESTADO.abaAtiva === "usuarios") renderAbaUsuarios(body);
    else if (ESTADO.abaAtiva === "perfis") renderAbaPerfis(body);
    else if (ESTADO.abaAtiva === "noticias") renderAbaNoticias(body);
    else if (ESTADO.abaAtiva === "legislacao") renderAbaLegislacao(body);
  }

  function renderAbaUsuarios(host) {
    var opPerfis = '<option value="">Todos os perfis</option>' + ESTADO.perfis.map(function (p) {
      return '<option value="' + escHtml(p.slug) + '">' + escHtml(p.nome) + '</option>';
    }).join("");

    host.innerHTML =
      '<div class="hf-adm-panel-head">' +
      '  <div><h2>Cadastro de Usuários e Assinaturas</h2><small>Gerencie assinantes, administradores, status de vigência e permissões individuais por aba/seção.</small></div>' +
      '  <button type="button" class="hf-adm-btn is-primary" id="hfAdmBtnNovoUser">+ Novo Usuário</button>' +
      '</div>' +
      '<div class="hf-adm-toolbar">' +
      '  <input type="search" id="hfAdmBuscaUser" placeholder="Buscar por nome, e-mail ou organização…">' +
      '  <select id="hfAdmFiltroPerfil" aria-label="Filtrar por perfil">' + opPerfis + '</select>' +
      '  <select id="hfAdmFiltroStatus" aria-label="Filtrar por status">' +
      '    <option value="">Todos os status</option><option value="ativo">Ativo</option><option value="pendente">Pendente</option><option value="suspenso">Suspenso</option><option value="expirado">Expirado</option>' +
      '  </select>' +
      '</div>' +
      '<div class="hf-adm-tbl-wrap"><table class="hf-adm-tbl">' +
      '  <thead><tr><th>Usuário</th><th>Perfil &amp; Papel</th><th>Status</th><th>Validade</th><th>Abas Autorizadas</th><th>Ações</th></tr></thead>' +
      '  <tbody id="hfAdmUsersTbody"></tbody>' +
      '</table></div>';

    function desenharLinhas() {
      var q = normTexto(host.querySelector("#hfAdmBuscaUser").value);
      var fPerf = host.querySelector("#hfAdmFiltroPerfil").value;
      var fStat = host.querySelector("#hfAdmFiltroStatus").value;

      var lista = ESTADO.usuarios.filter(function (u) {
        if (fPerf && u.perfil_slug !== fPerf) return false;
        if (fStat && u.status !== fStat) return false;
        if (!q) return true;
        return normTexto((u.nome || "") + " " + (u.email || "") + " " + (u.organizacao || "")).indexOf(q) !== -1;
      });

      var tbody = host.querySelector("#hfAdmUsersTbody");
      if (!lista.length) {
        tbody.innerHTML = '<tr><td colspan="6" class="hf-adm-empty">Nenhum usuário encontrado para os filtros informados.</td></tr>';
        return;
      }

      tbody.innerHTML = lista.map(function (u) {
        var perf = obterPerfilPorSlug(u.perfil_slug);
        var customAbas = extrairArrayAbas(u.permissoes_custom);
        var qtdAbas = u.role === "admin" ? TODAS_ABAS.length : (customAbas ? customAbas.length : (perf ? perf.permissoes_abas.length : 0));
        var abasInfo = u.role === "admin" ? "Acesso total (" + TODAS_ABAS.length + ")" : (qtdAbas + "/" + TODAS_ABAS.length + (customAbas ? " · custom" : ""));
        var toggleLbl = u.status === "ativo" ? "Suspender" : "Ativar";
        var nextStatus = u.status === "ativo" ? "suspenso" : "ativo";
        return '<tr>' +
          '  <td class="hf-adm-cell-main"><strong>' + escHtml(u.nome) + '</strong><small>' + escHtml(u.email) + (u.organizacao ? " · " + escHtml(u.organizacao) : "") + '</small></td>' +
          '  <td><span class="hf-adm-pill is-perfil">' + escHtml(perf ? perf.nome : u.perfil_slug) + '</span> ' + (u.role === "admin" ? '<span class="hf-adm-pill is-admin">Admin</span>' : '') + '</td>' +
          '  <td><span class="hf-adm-pill is-' + escHtml(u.status) + '">' + escHtml(STATUS_USER_LABEL[u.status] || u.status) + '</span></td>' +
          '  <td>' + escHtml(u.validade_ate ? fmtDataBR(u.validade_ate) : "Sem prazo") + '</td>' +
          '  <td>' + escHtml(abasInfo) + '</td>' +
          '  <td><div class="hf-adm-row-acts">' +
          '    <button type="button" class="hf-adm-btn is-sm" data-u-edit="' + escHtml(u.id) + '">Editar</button>' +
          '    <button type="button" class="hf-adm-btn is-sm" data-u-toggle="' + escHtml(u.id) + '" data-next="' + nextStatus + '">' + toggleLbl + '</button>' +
          '    <button type="button" class="hf-adm-btn is-sm is-danger" data-u-del="' + escHtml(u.id) + '">Excluir</button>' +
          '  </div></td>' +
          '</tr>';
      }).join("");
    }

    desenharLinhas();
    host.querySelector("#hfAdmBuscaUser").oninput = desenharLinhas;
    host.querySelector("#hfAdmFiltroPerfil").onchange = desenharLinhas;
    host.querySelector("#hfAdmFiltroStatus").onchange = desenharLinhas;
    host.querySelector("#hfAdmBtnNovoUser").onclick = function () { abrirFormUsuario(null); };

    host.querySelector("#hfAdmUsersTbody").addEventListener("click", async function (ev) {
      var bEdit = ev.target.closest("[data-u-edit]");
      if (bEdit) { abrirFormUsuario(bEdit.getAttribute("data-u-edit")); return; }

      var bTog = ev.target.closest("[data-u-toggle]");
      if (bTog) {
        try {
          await alterarStatusUsuarioAdmin(bTog.getAttribute("data-u-toggle"), bTog.getAttribute("data-next"));
          mostrarToast("Status da assinatura atualizado.");
        } catch (err) { mostrarToast("Erro: " + err.message, "erro"); }
        return;
      }

      var bDel = ev.target.closest("[data-u-del]");
      if (bDel) {
        if (!window.confirm("Excluir este cadastro de usuário da plataforma?")) return;
        try {
          await excluirUsuarioAdmin(bDel.getAttribute("data-u-del"));
          mostrarToast("Usuário excluído.");
        } catch (err) { mostrarToast("Erro: " + err.message, "erro"); }
      }
    });
  }

  function renderAbaPerfis(host) {
    host.innerHTML =
      '<div class="hf-adm-panel-head">' +
      '  <div><h2>Perfis de Acesso e Autorização por Aba/Seção</h2><small>Configure planos de assinatura definindo exatamente quais abas e exportações cada perfil pode visualizar.</small></div>' +
      '  <button type="button" class="hf-adm-btn is-primary" id="hfAdmBtnNovoPerfil">+ Novo Perfil</button>' +
      '</div>' +
      '<div class="hf-adm-profiles-grid" id="hfAdmPerfisGrid"></div>';

    var grid = host.querySelector("#hfAdmPerfisGrid");
    grid.innerHTML = ESTADO.perfis.map(function (p) {
      var qtdUsers = ESTADO.usuarios.filter(function (u) { return u.perfil_slug === p.slug; }).length;
      var tagsHtml = SECOES_GRUPOS.map(function (g) {
        var countGrp = g.itens.filter(function (it) { return p.permissoes_abas.indexOf(it.id) !== -1; }).length;
        return '<span class="hf-adm-mini-tag' + (countGrp > 0 ? " is-on" : "") + '">' + escHtml(g.nome) + ': ' + countGrp + '/' + g.itens.length + '</span>';
      }).join("") +
      '<span class="hf-adm-mini-tag' + (p.permite_exportacao ? " is-on" : "") + '">Exportação CSV/PDF: ' + (p.permite_exportacao ? "Sim" : "Não") + '</span>';

      return '<article class="hf-adm-profile-card">' +
        '  <div class="hf-adm-profile-top">' +
        '    <h3><i class="hf-adm-profile-dot" style="background:' + escHtml(p.cor_badge) + '"></i>' + escHtml(p.nome) + '</h3>' +
        '    <span class="hf-adm-pill is-perfil">' + p.permissoes_abas.length + '/' + TODAS_ABAS.length + ' abas</span>' +
        '  </div>' +
        '  <p class="hf-adm-profile-desc">' + escHtml(p.descricao || "Sem descrição.") + '</p>' +
        '  <div class="hf-adm-profile-tags">' + tagsHtml + '</div>' +
        '  <div class="hf-adm-profile-foot">' +
        '    <span>' + qtdUsers + (qtdUsers === 1 ? " usuário vinculado" : " usuários vinculados") + '</span>' +
        '    <div class="hf-adm-row-acts">' +
        '      <button type="button" class="hf-adm-btn is-sm" data-p-sim="' + escHtml(p.slug) + '">Testar visão</button>' +
        '      <button type="button" class="hf-adm-btn is-sm" data-p-edit="' + escHtml(p.slug) + '">Editar matriz</button>' +
        (p.slug !== "administrador" ? '<button type="button" class="hf-adm-btn is-sm is-danger" data-p-del="' + escHtml(p.slug) + '">Excluir</button>' : '') +
        '    </div>' +
        '  </div>' +
        '</article>';
    }).join("");

    host.querySelector("#hfAdmBtnNovoPerfil").onclick = function () { abrirFormPerfil(null); };
    grid.addEventListener("click", async function (ev) {
      var bEdit = ev.target.closest("[data-p-edit]");
      if (bEdit) { abrirFormPerfil(bEdit.getAttribute("data-p-edit")); return; }

      var bSim = ev.target.closest("[data-p-sim]");
      if (bSim) {
        var sl = bSim.getAttribute("data-p-sim");
        ESTADO.perfilSimuladoSlug = sl === "administrador" ? null : sl;
        recalcularPermissoesEfetivas();
        aplicarRestricoesUI();
        sincronizarBotoesAdmin();
        fecharPainelAdmin();
        if (window.hfPainelInicial && typeof window.hfPainelInicial.abrir === "function") {
          window.hfPainelInicial.abrir();
        }
        mostrarToast("Pré-visualizando o site como: " + (obterPerfilPorSlug(sl)?.nome || sl));
        return;
      }

      var bDel = ev.target.closest("[data-p-del]");
      if (bDel) {
        if (!window.confirm("Excluir este perfil de acesso? Certifique-se de que não há usuários vinculados.")) return;
        try {
          await excluirPerfilAdmin(bDel.getAttribute("data-p-del"));
          mostrarToast("Perfil excluído.");
        } catch (err) { mostrarToast("Erro: " + err.message, "erro"); }
      }
    });
  }

  function renderAbaNoticias(host) {
    host.innerHTML =
      '<div class="hf-adm-panel-head">' +
      '  <div><h2>Gestão de Notícias e Análises</h2><small>Publique, edite ou arquive artigos técnicos, notícias da Reforma Tributária e notas de versão da aba Notícias e Análises.</small></div>' +
      '  <button type="button" class="hf-adm-btn is-primary" id="hfAdmBtnNovaNews">+ Nova Publicação</button>' +
      '</div>' +
      '<div class="hf-adm-toolbar">' +
      '  <input type="search" id="hfAdmBuscaNews" placeholder="Buscar por título, resumo ou autor…">' +
      '  <select id="hfAdmFiltroNewsCat" aria-label="Filtrar por categoria">' +
      '    <option value="">Todas as categorias</option><option value="analises">Análises Técnicas</option><option value="noticias">Notícias</option><option value="painel">Atualizações do Painel</option>' +
      '  </select>' +
      '  <select id="hfAdmFiltroNewsStatus" aria-label="Filtrar por status">' +
      '    <option value="">Todos os status</option><option value="publicado">Publicado</option><option value="rascunho">Rascunho</option><option value="arquivado">Arquivado</option>' +
      '  </select>' +
      '</div>' +
      '<div class="hf-adm-tbl-wrap"><table class="hf-adm-tbl">' +
      '  <thead><tr><th>Publicação</th><th>Categoria</th><th>Data</th><th>Status</th><th>Ações</th></tr></thead>' +
      '  <tbody id="hfAdmNewsTbody"></tbody>' +
      '</table></div>';

    function desenharLinhas() {
      var q = normTexto(host.querySelector("#hfAdmBuscaNews").value);
      var fCat = host.querySelector("#hfAdmFiltroNewsCat").value;
      var fSt = host.querySelector("#hfAdmFiltroNewsStatus").value;

      var lista = ESTADO.noticias.filter(function (n) {
        if (fCat && n.categoria !== fCat) return false;
        if (fSt && n.status !== fSt) return false;
        if (!q) return true;
        return normTexto((n.titulo || "") + " " + (n.resumo || "") + " " + (n.autor || "")).indexOf(q) !== -1;
      });

      var tbody = host.querySelector("#hfAdmNewsTbody");
      if (!lista.length) {
        tbody.innerHTML = '<tr><td colspan="5" class="hf-adm-empty">Nenhuma publicação encontrada.</td></tr>';
        return;
      }

      tbody.innerHTML = lista.map(function (n) {
        var nextSt = n.status === "publicado" ? "rascunho" : "publicado";
        var nextLbl = n.status === "publicado" ? "Mover p/ rascunho" : "Publicar";
        return '<tr>' +
          '  <td class="hf-adm-cell-main"><strong>' + (n.destaque ? "★ " : "") + escHtml(n.titulo) + '</strong><small>' + escHtml(n.resumo) + '</small></td>' +
          '  <td><span class="hf-adm-pill is-perfil">' + escHtml(CAT_NOTICIA_LABEL[n.categoria] || n.categoria) + '</span></td>' +
          '  <td>' + escHtml(fmtDataBR(n.data_publicacao)) + '</td>' +
          '  <td><span class="hf-adm-pill is-' + escHtml(n.status) + '">' + escHtml(STATUS_NEWS_LABEL[n.status] || n.status) + '</span></td>' +
          '  <td><div class="hf-adm-row-acts">' +
          '    <button type="button" class="hf-adm-btn is-sm" data-n-edit="' + escHtml(n.id) + '">Editar</button>' +
          '    <button type="button" class="hf-adm-btn is-sm" data-n-toggle="' + escHtml(n.id) + '" data-next="' + nextSt + '">' + nextLbl + '</button>' +
          '    <button type="button" class="hf-adm-btn is-sm is-danger" data-n-del="' + escHtml(n.id) + '">Excluir</button>' +
          '  </div></td>' +
          '</tr>';
      }).join("");
    }

    desenharLinhas();
    host.querySelector("#hfAdmBuscaNews").oninput = desenharLinhas;
    host.querySelector("#hfAdmFiltroNewsCat").onchange = desenharLinhas;
    host.querySelector("#hfAdmFiltroNewsStatus").onchange = desenharLinhas;
    host.querySelector("#hfAdmBtnNovaNews").onclick = function () { abrirFormNoticia(null); };

    host.querySelector("#hfAdmNewsTbody").addEventListener("click", async function (ev) {
      var bEdit = ev.target.closest("[data-n-edit]");
      if (bEdit) { abrirFormNoticia(bEdit.getAttribute("data-n-edit")); return; }

      var bTog = ev.target.closest("[data-n-toggle]");
      if (bTog) {
        var id = bTog.getAttribute("data-n-toggle");
        var item = ESTADO.noticias.find(function (x) { return String(x.id) === String(id); });
        if (!item) return;
        try {
          await salvarNoticiaAdmin({ status: bTog.getAttribute("data-next") }, id);
          mostrarToast("Status da publicação atualizado.");
        } catch (err) { mostrarToast("Erro: " + err.message, "erro"); }
        return;
      }

      var bDel = ev.target.closest("[data-n-del]");
      if (bDel) {
        if (!window.confirm("Excluir permanentemente esta publicação?")) return;
        try {
          await excluirNoticiaAdmin(bDel.getAttribute("data-n-del"));
          mostrarToast("Publicação excluída.");
        } catch (err) { mostrarToast("Erro: " + err.message, "erro"); }
      }
    });
  }

  function renderAbaLegislacao(host) {
    host.innerHTML =
      '<div class="hf-adm-panel-head">' +
      '  <div><h2>Gestão do Repositório Legislativo</h2><small>Adicione, edite ou remova Emendas Constitucionais, Leis Complementares, Resoluções do CGIBS e Portarias em <code>public.legislacao_ibs</code>.</small></div>' +
      '  <button type="button" class="hf-adm-btn is-primary" id="hfAdmBtnNovoAto">+ Novo Ato Normativo</button>' +
      '</div>' +
      '<div class="hf-adm-toolbar">' +
      '  <input type="search" id="hfAdmBuscaLeg" placeholder="Buscar por título, ementa, categoria ou ID…">' +
      '  <select id="hfAdmFiltroLegCat" aria-label="Filtrar camada normativa">' +
      '    <option value="">Todas as camadas</option>' +
      '    <option value="emenda">Emendas Constitucionais</option>' +
      '    <option value="complementar">Leis Complementares</option>' +
      '    <option value="resolu">Resoluções</option>' +
      '    <option value="outros">Portarias e Outros</option>' +
      '  </select>' +
      '</div>' +
      '<div class="hf-adm-tbl-wrap"><table class="hf-adm-tbl">' +
      '  <thead><tr><th>Ato Normativo &amp; Ementa</th><th>Categoria</th><th>Data</th><th>Ordem</th><th>Ações</th></tr></thead>' +
      '  <tbody id="hfAdmLegTbody"></tbody>' +
      '</table></div>';

    function desenharLinhas() {
      var q = normTexto(host.querySelector("#hfAdmBuscaLeg").value);
      var fCat = host.querySelector("#hfAdmFiltroLegCat").value;

      var lista = ESTADO.legislacao.filter(function (a) {
        var ref = normTexto((a.titulo || "") + " " + (a.categoria || ""));
        if (fCat === "emenda" && ref.indexOf("emenda") === -1 && !/\bec\b/.test(ref)) return false;
        if (fCat === "complementar" && ref.indexOf("complementar") === -1 && !/\blc\b/.test(ref)) return false;
        if (fCat === "resolu" && ref.indexOf("resolu") === -1) return false;
        if (fCat === "outros" && (ref.indexOf("emenda") !== -1 || ref.indexOf("complementar") !== -1 || ref.indexOf("resolu") !== -1)) return false;
        if (!q) return true;
        return normTexto((a.id || "") + " " + (a.titulo || "") + " " + (a.ementa || "") + " " + (a.categoria || "")).indexOf(q) !== -1;
      });

      var tbody = host.querySelector("#hfAdmLegTbody");
      if (!lista.length) {
        tbody.innerHTML = '<tr><td colspan="5" class="hf-adm-empty">' +
          (ESTADO.supabaseLegDisponivel ? "Nenhum ato encontrado para este filtro." : "Conecte-se ao Supabase com uma conta administradora para gerenciar public.legislacao_ibs.") +
          '</td></tr>';
        return;
      }

      tbody.innerHTML = lista.map(function (a) {
        return '<tr>' +
          '  <td class="hf-adm-cell-main"><strong>' + escHtml(a.titulo) + '</strong><small>' + escHtml(a.ementa || "") + '</small></td>' +
          '  <td><span class="hf-adm-pill is-perfil">' + escHtml(a.categoria || "Normativo") + '</span></td>' +
          '  <td>' + escHtml(fmtDataBR(a.data_publicacao)) + '</td>' +
          '  <td>' + escHtml(a.ordem != null ? a.ordem : "—") + '</td>' +
          '  <td><div class="hf-adm-row-acts">' +
          '    <button type="button" class="hf-adm-btn is-sm" data-l-edit="' + escHtml(a.id) + '">Editar</button>' +
          '    <button type="button" class="hf-adm-btn is-sm is-danger" data-l-del="' + escHtml(a.id) + '">Excluir</button>' +
          '  </div></td>' +
          '</tr>';
      }).join("");
    }

    desenharLinhas();
    host.querySelector("#hfAdmBuscaLeg").oninput = desenharLinhas;
    host.querySelector("#hfAdmFiltroLegCat").onchange = desenharLinhas;
    host.querySelector("#hfAdmBtnNovoAto").onclick = function () { abrirFormLegislacao(null); };

    host.querySelector("#hfAdmLegTbody").addEventListener("click", async function (ev) {
      var bEdit = ev.target.closest("[data-l-edit]");
      if (bEdit) { abrirFormLegislacao(bEdit.getAttribute("data-l-edit")); return; }

      var bDel = ev.target.closest("[data-l-del]");
      if (bDel) {
        var id = bDel.getAttribute("data-l-del");
        if (!window.confirm("Excluir este ato normativo do Repositório Legislativo (public.legislacao_ibs)?")) return;
        try {
          await excluirAtoLegislativoAdmin(id);
          mostrarToast("Ato removido do Repositório Legislativo.");
        } catch (err) { mostrarToast("Erro ao excluir ato: " + err.message, "erro"); }
      }
    });
  }

  // ==================== ABERTURA / FECHAMENTO DO AMBIENTE ADMIN ====================

  function abrirPainelAdmin(abaInicial) {
    if (!ESTADO.ehAdmin) {
      mostrarToast("Acesso restrito: apenas administradores podem acessar este ambiente.", "erro");
      return false;
    }
    if (abaInicial) ESTADO.abaAtiva = abaInicial;

    var view = construirAdminView();
    var lv = document.getElementById("hfLandingView");
    var dv = document.getElementById("hfDashboardView");
    var hub = document.getElementById("hfInitialHubView");
    if (lv) lv.hidden = true;
    if (dv) dv.hidden = true;
    if (hub) hub.hidden = true;
    view.hidden = false;

    document.body.classList.remove("is-landing-mode", "is-dashboard-mode", "is-hub-mode", "hf-hub-standalone-open");
    document.body.classList.add("is-admin-mode");
    try {
      if (window.location.hash !== "#admin") history.pushState(null, "", "#admin");
    } catch (_) {}
    window.scrollTo({ top: 0, behavior: "instant" });

    renderizarAdminCompleto();
    carregarDadosAdmin();
    return true;
  }

  function fecharPainelAdmin() {
    var view = document.getElementById(ADMIN_VIEW_ID);
    if (view) view.hidden = true;
    document.body.classList.remove("is-admin-mode");
  }

  function encerrarEstadoAdmin() {
    fecharPainelAdmin();
    window.__HF_USER_ATUAL__ = null;
    ESTADO.usuarioAtual = null;
    ESTADO.ehAdmin = false;
    ESTADO.perfilSimuladoSlug = null;
    ESTADO.permissoesEfetivas = new Set(TODAS_ABAS);
    ESTADO.permiteExportacao = true;
    sincronizarBotoesAdmin();
  }

  // ==================== INTERCEPTAÇÃO DE CLIQUES BLOQUEADOS ====================

  function vincularGuardasDeAcesso() {
    // Intercepta em fase de captura cliques em botões/cards marcados como bloqueados pelo perfil
    document.addEventListener("click", function (ev) {
      var lockedEl = ev.target.closest('[data-hf-locked="1"]');
      if (!lockedEl) return;
      ev.preventDefault();
      ev.stopImmediatePropagation();
      var alvo = lockedEl.getAttribute("data-hub-modulo") ||
        lockedEl.getAttribute("data-pane") ||
        lockedEl.getAttribute("data-ctx-modulo") ||
        lockedEl.getAttribute("data-hf-ctx-switch");
      notificarAcessoRestrito(alvo);
    }, true);

    window.addEventListener("hf:painel-visivel", function () {
      sincronizarBotoesAdmin();
      aplicarRestricoesUI();
      vincularAbaNoticiasPublica();
    });

    window.addEventListener("painel-ibs-pronto", function () {
      // Se estiver em modo local (SQLite Mac) e já autenticado ou entrando, garante detecção admin
      var uSess = lerUsuarioSessao();
      if (uSess && !ESTADO.usuarioAtual) {
        carregarPerfilUsuario(uSess.email, { nomePadrao: uSess.nome, planoPadrao: uSess.plano, ignorarBloqueio: true }).catch(function () {});
      } else {
        sincronizarBotoesAdmin();
        aplicarRestricoesUI();
      }
      carregarNoticias(false).catch(function () {});
    });
  }

  function inicializar() {
    injetarEstilosAdmin();
    vincularAbaNoticiasPublica();
    vincularGuardasDeAcesso();

    // Restaura sessão já ativa (caso recarregue a página)
    var uSess = lerUsuarioSessao();
    if (uSess && uSess.email) {
      carregarPerfilUsuario(uSess.email, { nomePadrao: uSess.nome, planoPadrao: uSess.plano, ignorarBloqueio: true }).catch(function () {});
    } else {
      carregarPerfis().catch(function () {});
    }
    carregarNoticias(false).catch(function () {});
  }

  // API pública para integração com index.html e painel-inicial.js
  window.hfAccessControl = {
    SECOES_GRUPOS: SECOES_GRUPOS,
    TODAS_ABAS: TODAS_ABAS,
    carregarPerfilUsuario: carregarPerfilUsuario,
    podeVerAba: podeVerAba,
    primeiraAbaPermitida: function (grupo) {
      if (grupo === "municipal") return primeiraAbaPermitidaNoGrupo(ABAS_MUNICIPAIS);
      if (grupo === "guia") return primeiraAbaPermitidaNoGrupo(ABAS_GUIA);
      if (grupo === "conteudo") return primeiraAbaPermitidaNoGrupo(ABAS_CONTEUDO);
      return primeiraAbaPermitidaNoGrupo(TODAS_ABAS);
    },
    isAdmin: function () { return Boolean(ESTADO.ehAdmin); },
    aplicarRestricoesUI: aplicarRestricoesUI,
    sincronizarBotoesAdmin: sincronizarBotoesAdmin,
    notificarAcessoRestrito: notificarAcessoRestrito,
    resetar: encerrarEstadoAdmin
  };

  window.hfAdminPortal = {
    abrir: abrirPainelAdmin,
    fechar: fecharPainelAdmin,
    recarregar: carregarDadosAdmin,
    isAdmin: function () { return Boolean(ESTADO.ehAdmin); }
  };

  window.carregarNoticiasAnalises = carregarNoticias;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", inicializar);
  } else {
    inicializar();
  }
})();
