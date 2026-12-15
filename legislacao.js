(function () {
  // ===== Repositório de Legislação & CGIBS (Supabase: public.legislacao_ibs) =====
  var SUPABASE_DEFAULT_URL = "https://plmrmwjwyfwibirvfyud.supabase.co";
  var SUPABASE_DEFAULT_ANON_KEY = "sb_publishable_uozXPjxBOZyZDv6EK_LUsQ_4dUXhQ3Y";

  var HIERARQUIA = [
    { key: "EC", ordem: 1, nome: "Emendas Constitucionais", rx: /\bemenda\s+constitucional\b|\bEC\b/i },
    { key: "LC", ordem: 2, nome: "Leis Complementares", rx: /\blei\s+complementar\b|\bLC\b|\bLCP\b/i },
    { key: "RES", ordem: 3, nome: "Resoluções", rx: /\bresolu[çc][ãa]o\b|\bresolu[çc][õo]es\b/i },
    { key: "OUT", ordem: 4, nome: "Portarias, Atos Conjuntos e Outros Normativos", rx: /.*/ }
  ];

  var legCatalogo = [];
  var legCacheIntegra = new Map();
  var legAtoAtual = null;
  var legBlocosAtuais = [];
  var legMatchIds = [];
  var legMatchIdx = 0;
  var legCarregado = false;

  function getLegConfig() {
    var baseUrl = window.IBS_SUPABASE_URL || window.SUPABASE_URL || SUPABASE_DEFAULT_URL;
    var anonKey = window.IBS_SUPABASE_ANON_KEY || window.SUPABASE_ANON_KEY || window.SUPABASE_KEY || "";
    if (!anonKey || anonKey.indexOf("COLE_SUA") !== -1) {
      if (SUPABASE_DEFAULT_ANON_KEY && SUPABASE_DEFAULT_ANON_KEY.indexOf("COLE_SUA") === -1) {
        anonKey = SUPABASE_DEFAULT_ANON_KEY;
      } else {
        try { anonKey = localStorage.getItem("hf_supabase_anon_key") || ""; } catch (e) { anonKey = ""; }
      }
    }
    return {
      restUrl: String(baseUrl).replace(/\/$/, "") + "/rest/v1/legislacao_ibs",
      anonKey: String(anonKey || "").trim()
    };
  }

  function getLegHeaders(anonKey) {
    var h = { apikey: anonKey };
    var jwt = window.SupabaseIBS && typeof window.SupabaseIBS.getAccessToken === "function"
      ? window.SupabaseIBS.getAccessToken()
      : null;
    if (jwt) h.Authorization = "Bearer " + jwt;
    else if (anonKey && anonKey.indexOf("eyJ") === 0) h.Authorization = "Bearer " + anonKey;
    return h;
  }

  function escHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function normTexto(s) {
    return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  }

  function fmtDataBR(iso) {
    if (!iso) return "";
    var s = String(iso).trim();
    if (s.indexOf("-") !== -1) {
      var p = s.split("T")[0].split("-");
      return p.length === 3 ? (p[2] + "/" + p[1] + "/" + p[0]) : s;
    }
    return s;
  }

  function timestampEmissao(iso) {
    if (!iso) return 9e15;
    var s = String(iso).trim();
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(s)) {
      var p = s.split("/");
      return Date.UTC(+p[2], +p[1] - 1, +p[0]);
    }
    var t = Date.parse(s.split("T")[0] + "T00:00:00Z");
    return isNaN(t) ? 9e15 : t;
  }

  function classificarHierarquia(ato) {
    var ref = (ato.titulo || "") + " " + (ato.categoria || "");
    for (var i = 0; i < HIERARQUIA.length; i++) {
      if (HIERARQUIA[i].rx.test(ref)) return HIERARQUIA[i];
    }
    return HIERARQUIA[HIERARQUIA.length - 1];
  }

  function popularFiltroCategorias(lista) {
    var sel = document.getElementById("hfLegCategoriaFiltro");
    if (!sel) return;
    var atual = sel.value;
    var presentes = HIERARQUIA.filter(function (h) {
      return lista.some(function (a) { return a._hier.key === h.key; });
    });
    sel.innerHTML = '<option value="">Todas as camadas normativas (' + presentes.length + ')</option>' +
      presentes.map(function (h) {
        return '<option value="' + h.key + '">' + escHtml(h.nome) + '</option>';
      }).join("");
    if (presentes.some(function (h) { return h.key === atual; })) sel.value = atual;
  }

  function renderizarCatalogoLegislacao() {
    var gruposEl = document.getElementById("hfLegGrupos");
    var contEl = document.getElementById("hfLegContador");
    var buscaEl = document.getElementById("hfLegBusca");
    var catEl = document.getElementById("hfLegCategoriaFiltro");
    if (!gruposEl) return;

    var termo = normTexto((buscaEl ? buscaEl.value : "").trim());
    var hierSel = catEl ? catEl.value : "";

    var filtrados = legCatalogo.filter(function (ato) {
      if (hierSel && ato._hier.key !== hierSel) return false;
      if (!termo) return true;
      var alvo = normTexto(ato.titulo + " " + ato.categoria + " " + ato.ementa + " " + fmtDataBR(ato.data_publicacao));
      return alvo.indexOf(termo) !== -1;
    });

    if (contEl) {
      contEl.textContent = filtrados.length + (filtrados.length === 1 ? " ato encontrado" : " atos publicados");
    }

    if (!filtrados.length) {
      gruposEl.innerHTML = '<div class="hf-leg-empty-box">Nenhum ato normativo encontrado para os filtros aplicados.</div>';
      return;
    }

    var html = "";
    HIERARQUIA.forEach(function (h) {
      var itens = filtrados
        .filter(function (a) { return a._hier.key === h.key; })
        .sort(function (a, b) {
          return a._ts - b._ts || (a.ordem || 0) - (b.ordem || 0) || String(a.titulo).localeCompare(String(b.titulo), "pt-BR");
        });
      if (!itens.length) return;

      html += '<section class="hf-leg-cat-section">' +
        '<div class="hf-leg-cat-header">' +
          '<h3>' + escHtml(h.nome) + '</h3>' +
          '<span class="hf-leg-cat-count">' + itens.length + (itens.length === 1 ? ' ato' : ' atos') + '</span>' +
        '</div>' +
        '<div class="hf-leg-list">' +
        itens.map(function (ato) {
          var dataFmt = fmtDataBR(ato.data_publicacao);
          var linkOficial = ato.url_oficial
            ? '<a class="hf-leg-ext-link" href="' + escHtml(ato.url_oficial) + '" target="_blank" rel="noopener">Fonte oficial &#8599;</a>'
            : '';
          return '<div class="hf-leg-row">' +
            '<div class="hf-leg-row-text">' +
              '<span class="hf-leg-row-title">' + escHtml(ato.titulo) + '</span>' +
              (dataFmt ? '<span class="hf-leg-row-sep">—</span><span class="hf-leg-row-date">' + escHtml(dataFmt) + '</span>' : '') +
              (ato.ementa ? '<span class="hf-leg-row-sep">—</span><span>' + escHtml(ato.ementa) + '</span>' : '') +
            '</div>' +
            '<div class="hf-leg-row-actions">' +
              linkOficial +
              '<button type="button" class="hf-leg-btn-read" data-leg-open="' + escHtml(ato.id) + '">LER NA ÍNTEGRA</button>' +
            '</div>' +
          '</div>';
        }).join("") +
        '</div>' +
      '</section>';
    });

    gruposEl.innerHTML = html;
  }

  function mostrarAvisoChaveAnon() {
    var gruposEl = document.getElementById("hfLegGrupos");
    var contEl = document.getElementById("hfLegContador");
    if (contEl) contEl.textContent = "Aguardando chave pública anon";
    if (!gruposEl) return;
    gruposEl.innerHTML =
      '<div class="hf-leg-empty-box">' +
        '<strong>Configuração da chave pública do Supabase:</strong> informe a chave pública <code>anon</code> (ou <code>sb_publishable_...</code>) para consultar os atos legislativos.' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px">' +
          '<input id="hfLegInputAnonKey" type="text" placeholder="Cole a chave pública anon do Supabase..." style="flex:1 1 280px;height:36px">' +
          '<button type="button" id="hfLegSalvarAnonKey" class="hf-leg-btn-read">Conectar agora</button>' +
        '</div>' +
      '</div>';

    var btnSalvar = document.getElementById("hfLegSalvarAnonKey");
    if (btnSalvar) {
      btnSalvar.addEventListener("click", function () {
        var inp = document.getElementById("hfLegInputAnonKey");
        var val = (inp ? inp.value : "").trim();
        if (!val) return;
        try { localStorage.setItem("hf_supabase_anon_key", val); } catch (e) {}
        window.carregarLegislacaoCGIBS(true);
      });
    }
  }

  window.__hfCarregarLegislacaoCGIBSImpl = window.carregarLegislacaoCGIBS = async function (forcar) {
    if (legCarregado && !forcar) return;
    if (forcar && legCacheIntegra && typeof legCacheIntegra.clear === "function") {
      legCacheIntegra.clear();
    }
    var gruposEl = document.getElementById("hfLegGrupos");
    var contEl = document.getElementById("hfLegContador");
    var cfg = getLegConfig();

    if (!cfg.anonKey || cfg.anonKey.indexOf("COLE_SUA") !== -1) {
      mostrarAvisoChaveAnon();
      return;
    }

    if (contEl) contEl.textContent = "Carregando atos...";
    try {
      var url = cfg.restUrl + "?select=id,categoria,titulo,data_publicacao,ementa,url_oficial,ordem&order=data_publicacao.asc,ordem.asc&limit=500";
      var resp = await fetch(url, { headers: getLegHeaders(cfg.anonKey) });
      if (!resp.ok) throw new Error("HTTP " + resp.status);
      var rows = await resp.json();
      legCatalogo = (rows || []).map(function (ato) {
        ato._hier = classificarHierarquia(ato);
        ato._ts = timestampEmissao(ato.data_publicacao);
        return ato;
      });
      legCarregado = true;
      popularFiltroCategorias(legCatalogo);
      renderizarCatalogoLegislacao();
    } catch (err) {
      if (contEl) contEl.textContent = "Falha na consulta";
      if (gruposEl) {
        gruposEl.innerHTML = '<div class="hf-leg-empty-box">Não foi possível carregar os atos legislativos do Supabase (' + escHtml(err.message) + '). Verifique a chave <code>anon</code> e a permissão <code>GRANT SELECT ON public.legislacao_ibs TO anon</code>.</div>';
      }
    }
  };

  /* Parser estrutural: agrupa cada Art. com todos os seus §§, incisos e alíneas */
  function parsearEstruturaLegal(texto) {
    var linhas = String(texto || "").replace(/\r\n?/g, "\n").split("\n");
    var blocos = [];
    var contexto = [];
    var artigoAtual = null;
    var preambulo = [];
    var rxHeading = /^(LIVRO|T[ÍI]TULO|CAP[ÍI]TULO|SE[ÇC][ÃA]O|SUBSE[ÇC][ÃA]O|ANEXO)\b/i;
    var rxArtigo = /^\s*Art\.?\s*(\d+[º°oO]?(-[A-Za-z])?)\b/;

    function fecharArtigo() {
      if (artigoAtual) {
        artigoAtual.textoCompleto = artigoAtual.linhas.join("\n");
        artigoAtual.norm = normTexto(artigoAtual.textoCompleto);
        blocos.push(artigoAtual);
        artigoAtual = null;
      }
    }

    for (var i = 0; i < linhas.length; i++) {
      var l = linhas[i].trim();
      if (!l) continue;

      if (rxHeading.test(l) && l.length < 150) {
        fecharArtigo();
        if (preambulo.length && !blocos.length) {
          blocos.push({ tipo: "preambulo", id: "leg-preambulo", linhas: preambulo.slice(), norm: normTexto(preambulo.join(" ")) });
          preambulo = [];
        }
        var prox = (linhas[i + 1] || "").trim();
        var tituloCab = l;
        if (prox && !rxArtigo.test(prox) && !rxHeading.test(prox) && prox.length < 130) {
          tituloCab += " — " + prox;
          i++;
        }
        contexto = [tituloCab];
        blocos.push({ tipo: "heading", id: "leg-hd-" + blocos.length, texto: tituloCab, norm: normTexto(tituloCab) });
        continue;
      }

      var mArt = l.match(rxArtigo);
      if (mArt) {
        fecharArtigo();
        if (preambulo.length && !blocos.length) {
          blocos.push({ tipo: "preambulo", id: "leg-preambulo", linhas: preambulo.slice(), norm: normTexto(preambulo.join(" ")) });
          preambulo = [];
        }
        artigoAtual = {
          tipo: "artigo",
          id: "leg-art-" + blocos.length,
          numero: mArt[1],
          breadcrumb: contexto.join(" · "),
          linhas: [l]
        };
        continue;
      }

      if (artigoAtual) {
        artigoAtual.linhas.push(l);
      } else if (!blocos.length) {
        preambulo.push(l);
      } else {
        blocos.push({ tipo: "preambulo", id: "leg-txt-" + blocos.length, linhas: [l], norm: normTexto(l) });
      }
    }
    fecharArtigo();
    if (preambulo.length) {
      blocos.push({ tipo: "preambulo", id: "leg-preambulo", linhas: preambulo.slice(), norm: normTexto(preambulo.join(" ")) });
    }
    return blocos;
  }

  function destacarTermo(textoHtml, termoOriginal) {
    if (!termoOriginal) return textoHtml;
    var qEsc = termoOriginal.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (!qEsc) return textoHtml;
    var re = new RegExp("(" + qEsc + ")", "gi");
    return textoHtml.replace(re, "<mark>$1</mark>");
  }

  function formatarLinhaLegal(linha, idxNoArtigo, termo) {
    var cls = "hf-leg-p";
    if (idxNoArtigo === 0) cls += " is-caput";
    else if (/^(§|Par[áa]grafo\s+[úu]nico)/i.test(linha)) cls += " is-paragrafo";
    else if (/^[IVXLCDM]+\s*[-–—]/i.test(linha)) cls += " is-inciso";
    else if (/^[a-z]\)|^\d+\.\s/i.test(linha)) cls += " is-alinea";

    var safe = escHtml(linha);
    if (idxNoArtigo === 0) {
      safe = safe.replace(/^(\s*Art\.?\s*\d+[º°oO]?(?:-[A-Za-z])?\.?)/, '<strong class="hf-art-num">$1</strong>');
    }
    if (termo) {
      safe = safe.replace(/(<[^>]+>)|([^<]+)/g, function (m, tag, txt) {
        return tag ? tag : destacarTermo(txt, termo);
      });
    }
    return '<p class="' + cls + '">' + safe + '</p>';
  }

  function blocoCorresponde(bloco, qNorm) {
    if (!qNorm) return false;
    var mArtBusca = qNorm.match(/^(?:art\.?\s*)?(\d+)(?:[º°o])?(-[a-z])?$/);
    if (mArtBusca && bloco.tipo === "artigo") {
      var numLimpo = normTexto(String(bloco.numero || "")).replace(/[º°o.]/g, "");
      var alvo = mArtBusca[1] + (mArtBusca[2] || "");
      if (numLimpo === alvo) return true;
    }
    return bloco.norm.indexOf(qNorm) !== -1;
  }

  function irParaMatch(indice) {
    if (!legMatchIds.length) return;
    legMatchIdx = (indice + legMatchIds.length) % legMatchIds.length;
    var posEl = document.getElementById("hfLegNavPos");
    if (posEl) posEl.textContent = (legMatchIdx + 1) + " / " + legMatchIds.length;

    var corpoEl = document.getElementById("hfLegModalCorpo");
    if (!corpoEl) return;
    corpoEl.querySelectorAll(".is-active-match").forEach(function (el) { el.classList.remove("is-active-match"); });
    var alvo = document.getElementById(legMatchIds[legMatchIdx]);
    if (alvo) {
      alvo.classList.add("is-active-match");
      alvo.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function renderizarTextoModal(termo) {
    var corpoEl = document.getElementById("hfLegModalCorpo");
    var matchesEl = document.getElementById("hfLegModalMatches");
    var navEl = document.getElementById("hfLegNavControls");
    var onlyEl = document.getElementById("hfLegOnlyMatches");
    if (!corpoEl || !legAtoAtual) return;

    var q = (termo || "").trim();
    var qNorm = normTexto(q);
    var somenteMatches = Boolean(q && onlyEl && onlyEl.checked);
    legMatchIds = [];

    var html = [];
    legBlocosAtuais.forEach(function (bloco) {
      var bate = qNorm ? blocoCorresponde(bloco, qNorm) : false;
      if (bate && bloco.tipo !== "heading") legMatchIds.push(bloco.id);
      if (somenteMatches && !bate) return;

      if (bloco.tipo === "heading") {
        html.push('<h4 id="' + bloco.id + '" class="hf-leg-heading">' + escHtml(bloco.texto) + '</h4>');
      } else if (bloco.tipo === "preambulo") {
        html.push('<div id="' + bloco.id + '" class="hf-leg-preambulo' + (bate ? ' is-match' : '') + '">' +
          bloco.linhas.map(function (l) { return formatarLinhaLegal(l, -1, bate ? q : ""); }).join("") +
        '</div>');
      } else {
        html.push('<section id="' + bloco.id + '" class="hf-leg-artigo' + (bate ? ' is-match' : '') + '">' +
          (somenteMatches && bloco.breadcrumb ? '<span class="hf-leg-art-bc">' + escHtml(bloco.breadcrumb) + '</span>' : '') +
          bloco.linhas.map(function (l, idx) { return formatarLinhaLegal(l, idx, bate ? q : ""); }).join("") +
        '</section>');
      }
    });

    if (!html.length) {
      corpoEl.innerHTML = '<p><em>Nenhum artigo encontrado para &ldquo;' + escHtml(q) + '&rdquo;.</em></p>';
    } else {
      corpoEl.innerHTML = html.join("");
    }

    if (navEl) navEl.hidden = !q || !legMatchIds.length;
    if (matchesEl) {
      if (!q) {
        var totalArt = legBlocosAtuais.filter(function (b) { return b.tipo === "artigo"; }).length;
        matchesEl.textContent = totalArt ? (totalArt + " artigos") : ((legAtoAtual.texto_integral || "").length.toLocaleString("pt-BR") + " caracteres");
      } else {
        matchesEl.textContent = legMatchIds.length + (legMatchIds.length === 1 ? " artigo completo encontrado" : " artigos completos encontrados");
      }
    }
    if (q && legMatchIds.length) {
      irParaMatch(0);
    }
  }

  window.__hfAbrirAtoLegislativoImpl = window.abrirAtoLegislativo = async function (id) {
    var meta = legCatalogo.find(function (a) { return String(a.id) === String(id); });
    var metaEl = document.getElementById("hfLegModalMeta");
    var tituloEl = document.getElementById("hfLegModalTitulo");
    var corpoEl = document.getElementById("hfLegModalCorpo");
    var buscaEl = document.getElementById("hfLegModalBusca");
    var matchesEl = document.getElementById("hfLegModalMatches");
    var onlyEl = document.getElementById("hfLegOnlyMatches");
    var navEl = document.getElementById("hfLegNavControls");
    var cfg = getLegConfig();

    if (metaEl) {
      metaEl.textContent = meta ? (meta._hier.nome + " · Emitido em " + fmtDataBR(meta.data_publicacao)) : "";
    }
    if (tituloEl) tituloEl.textContent = meta ? meta.titulo : "Carregando...";
    if (corpoEl) corpoEl.textContent = "Carregando texto integral do Supabase...";
    if (buscaEl) buscaEl.value = "";
    if (onlyEl) onlyEl.checked = false;
    if (navEl) navEl.hidden = true;
    if (matchesEl) matchesEl.textContent = "";

    if (typeof window.abrirModal === "function") {
      window.abrirModal("modalLegislacaoIntegral");
    } else {
      var m = document.getElementById("modalLegislacaoIntegral");
      if (m) m.classList.add("open");
    }

    try {
      if (!legCacheIntegra.has(id)) {
        var url = cfg.restUrl + "?id=eq." + encodeURIComponent(id) + "&select=id,titulo,categoria,data_publicacao,texto_integral";
        var resp = await fetch(url, { headers: getLegHeaders(cfg.anonKey) });
        if (!resp.ok) throw new Error("HTTP " + resp.status);
        var rows = await resp.json();
        var dados = rows && rows[0] ? rows[0] : { id: id, titulo: meta ? meta.titulo : id, texto_integral: "Texto integral não localizado." };
        legCacheIntegra.set(id, dados);
      }
      legAtoAtual = legCacheIntegra.get(id);
      legBlocosAtuais = parsearEstruturaLegal(legAtoAtual.texto_integral || "");
      renderizarTextoModal("");
      var scrollBox = document.querySelector("#modalLegislacaoIntegral .hf-leg-reader-scroll");
      if (scrollBox) scrollBox.scrollTop = 0;
    } catch (err) {
      if (corpoEl) corpoEl.textContent = "Erro ao carregar a íntegra do ato (" + err.message + ").";
    }
  };



  var legGruposHost = document.getElementById("hfLegGrupos");
  if (legGruposHost) {
    legGruposHost.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-leg-open]");
      if (btn) window.abrirAtoLegislativo(btn.getAttribute("data-leg-open"));
    });
  }

  var legBuscaInput = document.getElementById("hfLegBusca");
  if (legBuscaInput) legBuscaInput.addEventListener("input", renderizarCatalogoLegislacao);

  var legCatSelect = document.getElementById("hfLegCategoriaFiltro");
  if (legCatSelect) legCatSelect.addEventListener("change", renderizarCatalogoLegislacao);

  var legModalBuscaInput = document.getElementById("hfLegModalBusca");
  if (legModalBuscaInput) {
    legModalBuscaInput.addEventListener("input", function (e) {
      renderizarTextoModal(e.target.value);
    });
    legModalBuscaInput.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && legMatchIds.length) {
        e.preventDefault();
        irParaMatch(legMatchIdx + (e.shiftKey ? -1 : 1));
      }
    });
  }

  var btnPrevArt = document.getElementById("hfLegPrevArt");
  if (btnPrevArt) btnPrevArt.addEventListener("click", function () { irParaMatch(legMatchIdx - 1); });

  var btnNextArt = document.getElementById("hfLegNextArt");
  if (btnNextArt) btnNextArt.addEventListener("click", function () { irParaMatch(legMatchIdx + 1); });

  var chkOnlyMatches = document.getElementById("hfLegOnlyMatches");
  if (chkOnlyMatches) {
    chkOnlyMatches.addEventListener("change", function () {
      var q = document.getElementById("hfLegModalBusca")?.value || "";
      renderizarTextoModal(q);
    });
  }

  var legModalCopiarBtn = document.getElementById("hfLegModalCopiar");
  if (legModalCopiarBtn) {
    legModalCopiarBtn.addEventListener("click", async function () {
      if (!legAtoAtual || !legAtoAtual.texto_integral) return;
      try {
        await navigator.clipboard.writeText(legAtoAtual.texto_integral);
        legModalCopiarBtn.textContent = "Copiado!";
        setTimeout(function () { legModalCopiarBtn.textContent = "Copiar texto"; }, 1600);
      } catch (e) {}
    });
  }

  var legModalBaixarBtn = document.getElementById("hfLegModalBaixar");
  if (legModalBaixarBtn) {
    legModalBaixarBtn.addEventListener("click", function () {
      if (!legAtoAtual || !legAtoAtual.texto_integral) return;
      var blob = new Blob([legAtoAtual.texto_integral], { type: "text/plain;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = (legAtoAtual.id || "ato_ibs") + ".txt";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    });
  }
  window.__HF_LEG_LOADED__ = true;
})();
