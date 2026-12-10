(function () {
  "use strict";

  const FAIXAS_21 = [
    "0 a 4 anos", "5 a 9 anos", "10 a 14 anos", "15 a 19 anos",
    "20 a 24 anos", "25 a 29 anos", "30 a 34 anos", "35 a 39 anos",
    "40 a 44 anos", "45 a 49 anos", "50 a 54 anos", "55 a 59 anos",
    "60 a 64 anos", "65 a 69 anos", "70 a 74 anos", "75 a 79 anos",
    "80 a 84 anos", "85 a 89 anos", "90 a 94 anos", "95 a 99 anos",
    "100 anos ou mais"
  ];

  const FAIXAS_CURTAS = [
    "0–4", "5–9", "10–14", "15–19", "20–24", "25–29", "30–34",
    "35–39", "40–44", "45–49", "50–54", "55–59", "60–64", "65–69",
    "70–74", "75–79", "80–84", "85–89", "90–94", "95–99", "100+"
  ];

  const ANOS_TODOS = [1970, 1980, 1991, 2000, 2010, 2022, 2024, 2026, 2030, 2040, 2050, 2060, 2070];
  const UFS_LISTA = [
    ["11", "RO", "Rondônia"], ["12", "AC", "Acre"], ["13", "AM", "Amazonas"],
    ["14", "RR", "Roraima"], ["15", "PA", "Pará"], ["16", "AP", "Amapá"],
    ["17", "TO", "Tocantins"], ["21", "MA", "Maranhão"], ["22", "PI", "Piauí"],
    ["23", "CE", "Ceará"], ["24", "RN", "Rio Grande do Norte"], ["25", "PB", "Paraíba"],
    ["26", "PE", "Pernambuco"], ["27", "AL", "Alagoas"], ["28", "SE", "Sergipe"],
    ["29", "BA", "Bahia"], ["31", "MG", "Minas Gerais"], ["32", "ES", "Espírito Santo"],
    ["33", "RJ", "Rio de Janeiro"], ["35", "SP", "São Paulo"], ["41", "PR", "Paraná"],
    ["42", "SC", "Santa Catarina"], ["43", "RS", "Rio Grande do Sul"],
    ["50", "MS", "Mato Grosso do Sul"], ["51", "MT", "Mato Grosso"],
    ["52", "GO", "Goiás"], ["53", "DF", "Distrito Federal"]
  ];
  const UF_COD_POR_SIGLA = Object.fromEntries(UFS_LISTA.map(([c, s]) => [s, Number(c)]));
  const UF_NOME_POR_SIGLA = Object.fromEntries(UFS_LISTA.map(([, s, n]) => [s, n]));

  const RING_CIRCUMFERENCE = 2 * Math.PI * 46; // 289.0265
  const cacheLocal = new Map();

  const state = {
    esfera: "M",       // "M" | "E" | "BR"
    unit: "pct",       // "pct" | "abs"
    anoAtual: 2022,
    anosDisponiveis: [],
    seriesByYear: new Map(),
    enteAtual: null,
    maxPct: 8,
    maxAbs: 1000,
    playTimer: null,
    reqSeq: 0,
    rowsBuilt: false
  };

  function fmtInt(n) {
    return Number.isFinite(n) ? Math.round(n).toLocaleString("pt-BR") : "—";
  }

  function fmtDec(n, d = 2) {
    return Number.isFinite(n)
      ? n.toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d })
      : "—";
  }

  function fmtCompactPop(n) {
    if (!Number.isFinite(n)) return "—";
    if (n >= 1e6) return `${fmtDec(n / 1e6, 2)} mi hab.`;
    return `${fmtInt(n)} hab.`;
  }

  function rotuloTipoAno(ano) {
    if (ano <= 2022) return `Censo ${ano}`;
    if (ano <= 2026) return "Estimativa IBGE";
    return "Projeção CCM 1×1";
  }

  function substituirNoSemListeners(id) {
    const el = document.getElementById(id);
    if (!el || !el.parentNode) return el;
    const clone = el.cloneNode(true);
    el.parentNode.replaceChild(clone, el);
    return clone;
  }

  function substituirSelectorSemListeners(selector) {
    const el = document.querySelector(selector);
    if (!el || !el.parentNode) return el;
    const clone = el.cloneNode(true);
    el.parentNode.replaceChild(clone, el);
    return clone;
  }

  function normalizarRegistro(row) {
    if (!row) return null;
    if (Array.isArray(row)) {
      const [ano, pop, totH, totM, med, prod, hArr, mArr] = row;
      const h = Array.isArray(hArr) ? hArr.map((v) => Number(v) || 0) : new Array(21).fill(0);
      const m = Array.isArray(mArr) ? mArr.map((v) => Number(v) || 0) : new Array(21).fill(0);
      const tot = Number(pop) || h.reduce((a, b) => a + b, 0) + m.reduce((a, b) => a + b, 0);
      return {
        ano: Number(ano),
        pop: tot,
        totH: Number(totH) || h.reduce((a, b) => a + b, 0),
        totM: Number(totM) || m.reduce((a, b) => a + b, 0),
        med: Number(med) || 0,
        prod: Number(prod) || 0,
        h,
        m
      };
    }
    if (typeof row === "object") {
      const hObj = row.Homens_21_Faixas || {};
      const mObj = row.Mulheres_21_Faixas || {};
      const h = Array.isArray(hObj) ? hObj.map(Number) : FAIXAS_21.map((f) => Number(hObj[f]) || 0);
      const m = Array.isArray(mObj) ? mObj.map(Number) : FAIXAS_21.map((f) => Number(mObj[f]) || 0);
      const totH = Number(row.Total_Homens) || h.reduce((a, b) => a + b, 0);
      const totM = Number(row.Total_Mulheres) || m.reduce((a, b) => a + b, 0);
      const pop = Number(row.Populacao) || (totH + totM);
      return {
        ano: Number(row.Ano),
        pop,
        totH,
        totM,
        med: Number(row.Idade_Mediana) || 0,
        prod: Number(row.Pct_Idade_Produtiva_14_65) || 0,
        h,
        m
      };
    }
    return null;
  }

  function calcularMetricasExtras(rec) {
    const tot21 = rec.h.map((v, i) => v + rec.m[i]);
    const pop = rec.pop || 1;
    const p0_14 = tot21[0] + tot21[1] + tot21[2];
    const p15_64 = tot21.slice(3, 13).reduce((a, b) => a + b, 0);
    const p65p = tot21.slice(13).reduce((a, b) => a + b, 0);
    return {
      pctH: (rec.totH / pop) * 100,
      pctM: (rec.totM / pop) * 100,
      pct014: (p0_14 / pop) * 100,
      pct65: (p65p / pop) * 100,
      indEnv: p0_14 > 0 ? (p65p / p0_14) * 100 : 0,
      depIdosos: p15_64 > 0 ? (p65p / p15_64) * 100 : 0
    };
  }

  function setStatus(texto, isError = false) {
    const el = document.getElementById("demStatus");
    if (!el) return;
    if (!texto) {
      el.hidden = true;
      el.textContent = "";
      el.classList.remove("is-error");
      return;
    }
    el.hidden = false;
    el.textContent = texto;
    el.classList.toggle("is-error", !!isError);
  }

  function pararAnimacao() {
    if (state.playTimer) {
      clearInterval(state.playTimer);
      state.playTimer = null;
    }
    const btn = document.getElementById("demBtnPlay");
    const icon = document.getElementById("demPlayIcon");
    const lbl = document.getElementById("demPlayLabel");
    if (btn) btn.setAttribute("aria-pressed", "false");
    if (icon) icon.textContent = "▶";
    if (lbl) lbl.textContent = "Animar 1970–2070";
  }

  function alternarAnimacao() {
    if (state.playTimer) {
      pararAnimacao();
      return;
    }
    if (state.anosDisponiveis.length < 2) return;
    const btn = document.getElementById("demBtnPlay");
    const icon = document.getElementById("demPlayIcon");
    const lbl = document.getElementById("demPlayLabel");
    if (btn) btn.setAttribute("aria-pressed", "true");
    if (icon) icon.textContent = "⏸";
    if (lbl) lbl.textContent = "Pausar";

    // Se estiver no último ano, reinicia do primeiro disponível
    const idxIni = state.anosDisponiveis.indexOf(state.anoAtual);
    if (idxIni === state.anosDisponiveis.length - 1) {
      selecionarAno(state.anosDisponiveis[0]);
    }

    state.playTimer = setInterval(() => {
      const idx = state.anosDisponiveis.indexOf(state.anoAtual);
      if (idx < 0 || idx >= state.anosDisponiveis.length - 1) {
        pararAnimacao();
        return;
      }
      selecionarAno(state.anosDisponiveis[idx + 1]);
    }, 950);
  }

  function construirLinhasPiramide() {
    const container = document.getElementById("demPiramideRows1970") || document.getElementById("demPiramideRows");
    if (!container || state.rowsBuilt) return;
    container.innerHTML = "";
    const tooltip = document.getElementById("demPiramideTooltip");

    // Ordem de cima (100+) para baixo (0 a 4)
    for (let i = 20; i >= 0; i--) {
      const row = document.createElement("div");
      row.className = "dem-pyr-row";
      row.dataset.idx = String(i);
      const delayMs = (20 - i) * 14;
      row.innerHTML = `
        <div class="dem-bar-track is-left">
          <div class="dem-bar dem-bar-h" id="demBarH_${i}" style="--wave-delay:${delayMs}ms"></div>
        </div>
        <span class="dem-age-label">${FAIXAS_CURTAS[i]}</span>
        <div class="dem-bar-track is-right">
          <div class="dem-bar dem-bar-m" id="demBarM_${i}" style="--wave-delay:${delayMs}ms"></div>
        </div>
      `;

      const mostrarTip = (ev) => {
        if (!tooltip) return;
        const rec = state.seriesByYear.get(state.anoAtual);
        if (!rec) return;
        const hVal = rec.h[i] || 0;
        const mVal = rec.m[i] || 0;
        const tVal = hVal + mVal;
        const pop = rec.pop || 1;
        tooltip.innerHTML = `
          <strong>${FAIXAS_21[i]} · ${rec.ano}</strong>
          <div class="dem-tooltip-row"><span>Homens</span><span>${fmtInt(hVal)} (${fmtDec((hVal / pop) * 100, 2)}%)</span></div>
          <div class="dem-tooltip-row"><span>Mulheres</span><span>${fmtInt(mVal)} (${fmtDec((mVal / pop) * 100, 2)}%)</span></div>
          <div class="dem-tooltip-row is-total"><span>Total faixa</span><span>${fmtInt(tVal)} (${fmtDec((tVal / pop) * 100, 2)}%)</span></div>
        `;
        tooltip.hidden = false;
        const pad = 14;
        const x = Math.min(window.innerWidth - 245, Math.max(8, ev.clientX + pad));
        const y = Math.min(window.innerHeight - 130, Math.max(8, ev.clientY - 24));
        tooltip.style.left = `${x}px`;
        tooltip.style.top = `${y}px`;
      };

      row.addEventListener("mousemove", mostrarTip);
      row.addEventListener("mouseenter", mostrarTip);
      row.addEventListener("mouseleave", () => {
        if (tooltip) tooltip.hidden = true;
      });
      container.appendChild(row);
    }
    state.rowsBuilt = true;
  }

  function atualizarEixoPiramide() {
    const axis = document.getElementById("demPiramideAxis");
    if (!axis) return;
    if (state.unit === "pct") {
      const m = state.maxPct;
      const half = m / 2;
      axis.innerHTML = `
        <div class="dem-axis-side"><span>${fmtDec(m, 1)}%</span><span>${fmtDec(half, 1)}%</span><span>0%</span></div>
        <div class="dem-axis-center">% pop.</div>
        <div class="dem-axis-side"><span>0%</span><span>${fmtDec(half, 1)}%</span><span>${fmtDec(m, 1)}%</span></div>
      `;
    } else {
      const m = state.maxAbs;
      const half = m / 2;
      const fmtAxis = (v) => (v >= 1e6 ? `${fmtDec(v / 1e6, 1)}M` : v >= 1e3 ? `${fmtDec(v / 1e3, 0)}k` : fmtInt(v));
      axis.innerHTML = `
        <div class="dem-axis-side"><span>${fmtAxis(m)}</span><span>${fmtAxis(half)}</span><span>0</span></div>
        <div class="dem-axis-center">hab.</div>
        <div class="dem-axis-side"><span>0</span><span>${fmtAxis(half)}</span><span>${fmtAxis(m)}</span></div>
      `;
    }
  }

  function atualizarBotoesLinhaDoTempo() {
    const ticks = document.getElementById("demTicks");
    const slider = document.getElementById("demAnoSlider");
    const btnPrev = document.getElementById("demBtnPrev");
    const btnNext = document.getElementById("demBtnNext");
    const disp = new Set(state.anosDisponiveis);

    if (ticks) {
      ticks.querySelectorAll("button[data-dem-ano]").forEach((btn) => {
        const a = Number(btn.dataset.demAno);
        const existe = disp.has(a);
        btn.disabled = !existe;
        btn.classList.toggle("is-unavailable", !existe);
        btn.classList.toggle("is-active", a === state.anoAtual);
        btn.title = existe
          ? `${a} (${rotuloTipoAno(a)})`
          : `${a}: Município ainda não emancipado neste Censo`;
      });
    }

    const idx = state.anosDisponiveis.indexOf(state.anoAtual);
    if (slider && state.anosDisponiveis.length > 0) {
      slider.min = "0";
      slider.max = String(Math.max(0, state.anosDisponiveis.length - 1));
      slider.step = "1";
      slider.value = String(Math.max(0, idx));
      const pct = state.anosDisponiveis.length > 1
        ? (Math.max(0, idx) / (state.anosDisponiveis.length - 1)) * 100
        : 100;
      slider.style.setProperty("--dem-prog", `${pct.toFixed(1)}%`);
    }

    if (btnPrev) btnPrev.disabled = idx <= 0;
    if (btnNext) btnNext.disabled = idx < 0 || idx >= state.anosDisponiveis.length - 1;
  }

  function renderizarAnoAtual() {
    const rec = state.seriesByYear.get(state.anoAtual);
    if (!rec || !state.enteAtual) return;

    construirLinhasPiramide();
    atualizarBotoesLinhaDoTempo();
    atualizarEixoPiramide();

    const nomeEnte = state.enteAtual.esfera === "Nacional"
      ? "Brasil"
      : (state.enteAtual.esfera === "Estadual" || state.enteAtual.esfera === "Distrito Federal")
        ? `${state.enteAtual.nome} (${state.enteAtual.uf})`
        : `${state.enteAtual.nome} - ${state.enteAtual.uf}`;

    const anoDisp = document.getElementById("demAnoDisplay");
    const badge = document.getElementById("demEnteBadge");
    const tit = document.getElementById("demPiramideTitulo");
    const sub = document.getElementById("demPiramideSub");
    const fonteEl = document.getElementById("demPiramideFonte");

    if (anoDisp) anoDisp.textContent = String(rec.ano);
    if (badge) badge.textContent = `${nomeEnte} · ${rotuloTipoAno(rec.ano)}`;
    if (tit) tit.textContent = `Pirâmide Etária (${rec.ano}) · ${nomeEnte}`;
    const anoIni = state.anosDisponiveis[0] || 1970;
    const anoFim = state.anosDisponiveis[state.anosDisponiveis.length - 1] || 2070;
    if (sub) sub.textContent = `Distribuição por faixas etárias quinquenais e sexo (escala fixa ${anoIni}–${anoFim})`;
    if (fonteEl && state.enteAtual.fonte) {
      fonteEl.textContent = `Fonte: ${state.enteAtual.fonte}.`;
    }

    // Atualiza barras da pirâmide
    const pop = rec.pop || 1;
    for (let i = 0; i < 21; i++) {
      const bh = document.getElementById(`demBarH_${i}`);
      const bm = document.getElementById(`demBarM_${i}`);
      let wH = 0;
      let wM = 0;
      if (state.unit === "pct") {
        wH = ((rec.h[i] / pop) * 100 / state.maxPct) * 100;
        wM = ((rec.m[i] / pop) * 100 / state.maxPct) * 100;
      } else {
        wH = (rec.h[i] / state.maxAbs) * 100;
        wM = (rec.m[i] / state.maxAbs) * 100;
      }
      if (bh) bh.style.width = `${Math.max(0, Math.min(100, wH)).toFixed(2)}%`;
      if (bm) bm.style.width = `${Math.max(0, Math.min(100, wM)).toFixed(2)}%`;
    }

    // Referência de comparação: usa 2022 (Censo mais recente) ou o primeiro ano disponível
    const anoRef = state.seriesByYear.has(2022) ? 2022 : state.anosDisponiveis[0];
    const refRec = state.seriesByYear.get(anoRef) || rec;
    const ext = calcularMetricasExtras(rec);
    const extRef = calcularMetricasExtras(refRec);

    // 1. Idade Mediana
    const elMed = document.getElementById("demIdadeMediana");
    const elMedDelta = document.getElementById("demIdadeMedianaDelta");
    const elMedFill = document.getElementById("demMedianFill");
    if (elMed) elMed.textContent = fmtDec(rec.med, 1);
    if (elMedDelta) {
      const diffMed = rec.med - refRec.med;
      elMedDelta.classList.remove("is-up", "is-down");
      if (rec.ano === anoRef) {
        elMedDelta.textContent = `Referência ${anoRef}`;
      } else {
        const sinal = diffMed >= 0 ? "+" : "";
        elMedDelta.textContent = `${sinal}${fmtDec(diffMed, 1)} anos vs ${anoRef}`;
        elMedDelta.classList.add(diffMed >= 0 ? "is-up" : "is-down");
      }
    }
    if (elMedFill) {
      // Escala visual ajustada para 15 a 65 anos (cobre de 1970 ~17 anos até 2070 ~52 anos)
      const pctFill = Math.max(0, Math.min(100, ((rec.med - 15) / 50) * 100));
      elMedFill.style.width = `${pctFill.toFixed(1)}%`;
    }

    // 2. Idade Produtiva (14 a 65 anos)
    const elProd = document.getElementById("demPctProdutiva");
    const elProdDelta = document.getElementById("demPctProdutivaDelta");
    const elRing = document.getElementById("demProdRing");
    if (elProd) elProd.textContent = `${fmtDec(rec.prod, 1)}%`;
    if (elProdDelta) {
      const diffProd = rec.prod - refRec.prod;
      elProdDelta.classList.remove("is-up", "is-down");
      if (rec.ano === anoRef) {
        elProdDelta.textContent = `Referência ${anoRef}`;
      } else {
        const sinal = diffProd >= 0 ? "+" : "";
        elProdDelta.textContent = `${sinal}${fmtDec(diffProd, 1)} p.p. vs ${anoRef}`;
        elProdDelta.classList.add(diffProd >= 0 ? "is-up" : "is-down");
      }
    }
    if (elRing) {
      const offset = RING_CIRCUMFERENCE * (1 - Math.max(0, Math.min(100, rec.prod)) / 100);
      elRing.style.strokeDashoffset = offset.toFixed(2);
      elRing.style.stroke = rec.prod >= 65 ? "#007F73" : (rec.prod >= 60 ? "#D97706" : "#B8434F");
    }

    // 3. Síntese do Exercício
    const setTxt = (id, txt) => { const e = document.getElementById(id); if (e) e.textContent = txt; };
    setTxt("demPopTotalBadge", fmtCompactPop(rec.pop));
    setTxt("demPctHomens", `${fmtDec(ext.pctH, 1)}%`);
    setTxt("demTotHomens", fmtInt(rec.totH));
    setTxt("demPctMulheres", `${fmtDec(ext.pctM, 1)}%`);
    setTxt("demTotMulheres", fmtInt(rec.totM));
    const sBarH = document.getElementById("demSexBarH");
    const sBarM = document.getElementById("demSexBarM");
    if (sBarH) sBarH.style.width = `${ext.pctH.toFixed(2)}%`;
    if (sBarM) sBarM.style.width = `${ext.pctM.toFixed(2)}%`;

    setTxt("demPct65", `${fmtDec(ext.pct65, 1)}%`);
    setTxt("demPct014", `${fmtDec(ext.pct014, 1)}%`);
    setTxt("demIndiceEnv", fmtDec(ext.indEnv, 1));
    setTxt("demDepIdosos", fmtDec(ext.depIdosos, 1));

    const d65 = ext.pct65 - extRef.pct65;
    const d014 = ext.pct014 - extRef.pct014;
    setTxt("demDelta65", rec.ano === anoRef ? `Ref. ${anoRef}` : `${d65 >= 0 ? "+" : ""}${fmtDec(d65, 1)} p.p. vs ${anoRef}`);
    setTxt("demDelta014", rec.ano === anoRef ? `Ref. ${anoRef}` : `${d014 >= 0 ? "+" : ""}${fmtDec(d014, 1)} p.p. vs ${anoRef}`);
  }

  function selecionarAno(ano) {
    if (!state.seriesByYear.has(ano)) return;
    state.anoAtual = ano;
    renderizarAnoAtual();
  }

  function obterAlvoAtual() {
    if (state.esfera === "BR") {
      return { codigo: 0, uf: "BR", esfera: "Nacional" };
    }
    if (state.esfera === "E") {
      const selUf = document.getElementById("demUfSelect") || document.getElementById("ufConsulta");
      const uf = (selUf && selUf.value ? selUf.value : "SC").toUpperCase();
      return { codigo: UF_COD_POR_SIGLA[uf] || 42, uf, esfera: uf === "DF" ? "Distrito Federal" : "Estadual" };
    }
    const selMun = document.getElementById("municipioConsulta");
    const selUf = document.getElementById("ufConsulta");
    const cod = selMun && selMun.value && /^\d+$/.test(selMun.value) ? Number(selMun.value) : 4208203;
    const uf = (selUf && selUf.value ? selUf.value : "SC").toUpperCase();
    return { codigo: cod, uf, esfera: "Municipal" };
  }

  async function carregarEnte() {
    pararAnimacao();
    const alvo = obterAlvoAtual();
    const key = String(alvo.codigo);
    const reqId = ++state.reqSeq;

    setStatus("Carregando pirâmide etária (1970–2070)...", false);

    try {
      let dados = cacheLocal.get(key);
      if (!dados) {
        const qs = new URLSearchParams({
          codigo_ibge: String(alvo.codigo),
          uf: alvo.uf,
          esfera: alvo.esfera
        });
        const resp = await fetch(`/api/v1/demografia/piramide?${qs.toString()}`);
        if (!resp.ok) {
          throw new Error(`HTTP ${resp.status}`);
        }
        dados = await resp.json();
        cacheLocal.set(key, dados);
      }

      if (reqId !== state.reqSeq) return;

      const listaBruta = Array.isArray(dados.payload_json)
        ? dados.payload_json
        : (Array.isArray(dados.dados) ? dados.dados : []);

      const mapa = new Map();
      let maxPct = 0;
      let maxAbs = 0;

      for (const item of listaBruta) {
        const normRec = normalizarRegistro(item);
        if (!normRec || !normRec.pop) continue;
        mapa.set(normRec.ano, normRec);
        for (let i = 0; i < 21; i++) {
          const pH = (normRec.h[i] / normRec.pop) * 100;
          const pM = (normRec.m[i] / normRec.pop) * 100;
          if (pH > maxPct) maxPct = pH;
          if (pM > maxPct) maxPct = pM;
          if (normRec.h[i] > maxAbs) maxAbs = normRec.h[i];
          if (normRec.m[i] > maxAbs) maxAbs = normRec.m[i];
        }
      }

      if (mapa.size === 0) {
        setStatus("Sem série demográfica disponível para o ente selecionado.", true);
        return;
      }

      const anosOrd = Array.from(mapa.keys()).sort((a, b) => a - b);
      state.enteAtual = dados;
      state.seriesByYear = mapa;
      state.anosDisponiveis = anosOrd;
      // Arredonda o topo da escala fixa para um número limpo
      state.maxPct = Math.max(4, Math.ceil((maxPct * 1.06) * 2) / 2);
      state.maxAbs = Math.max(10, maxAbs * 1.06);

      if (!mapa.has(state.anoAtual)) {
        state.anoAtual = mapa.has(2022) ? 2022 : (mapa.has(2030) ? 2030 : anosOrd[0]);
      }

      setStatus("", false);
      renderizarAnoAtual();
    } catch (err) {
      if (reqId !== state.reqSeq) return;
      console.error("Erro ao carregar pirâmide 1970–2070:", err);
      setStatus("Não foi possível carregar a pirâmide etária para este ente.", true);
    }
  }

  function preencherSelectUfs() {
    const sel = document.getElementById("demUfSelect");
    if (!sel) return;
    const ufAtual = (document.getElementById("ufConsulta") && document.getElementById("ufConsulta").value) || "SC";
    sel.innerHTML = UFS_LISTA.map(([, s, nome]) => `<option value="${s}"${s === ufAtual ? " selected" : ""}>${s} — ${nome}</option>`).join("");
  }

  function atualizarBotoesEsfera() {
    const wrapUf = document.getElementById("demUfWrap");
    [["demBtnMun", "M"], ["demBtnUF", "E"], ["demBtnBR", "BR"]].forEach(([id, esf]) => {
      const b = document.getElementById(id);
      if (b) b.classList.toggle("is-active", state.esfera === esf);
    });
    if (wrapUf) wrapUf.hidden = state.esfera !== "E";
  }

  function inicializarDemografia1970_2070() {
    const sec = document.getElementById("demografia");
    if (!sec || sec.dataset.dem1970Init === "1") return;
    sec.dataset.dem1970Init = "1";

    // Remove quaisquer listeners legados dos controles interativos
    const btnMun = substituirNoSemListeners("demBtnMun");
    const btnUF = substituirNoSemListeners("demBtnUF");
    const btnBR = substituirNoSemListeners("demBtnBR");
    const selUf = substituirNoSemListeners("demUfSelect");
    const slider = substituirNoSemListeners("demAnoSlider");
    const ticks = substituirNoSemListeners("demTicks");
    const btnPrev = substituirNoSemListeners("demBtnPrev");
    const btnNext = substituirNoSemListeners("demBtnNext");
    const btnPlay = substituirNoSemListeners("demBtnPlay");
    const modeWrap = substituirSelectorSemListeners("#demografia .dem-mode-toggle");

    // Garante os 13 botões na régua (1970..2070)
    if (ticks) {
      ticks.innerHTML = ANOS_TODOS.map((a) =>
        `<button type="button" data-dem-ano="${a}"${a === state.anoAtual ? ' class="is-active"' : ""}>${a}</button>`
      ).join("");
      ticks.addEventListener("click", (ev) => {
        const btn = ev.target.closest("button[data-dem-ano]");
        if (!btn || btn.disabled) return;
        pararAnimacao();
        selecionarAno(Number(btn.dataset.demAno));
      });
    }

    // Atualiza escala visual da régua de idade mediana (15 .. 65+)
    const medScale = sec.querySelector(".dem-median-scale");
    if (medScale) {
      medScale.innerHTML = "<span>15</span><span>30</span><span>45</span><span>65+</span>";
    }

    preencherSelectUfs();
    atualizarBotoesEsfera();

    if (btnMun) btnMun.addEventListener("click", () => { state.esfera = "M"; atualizarBotoesEsfera(); carregarEnte(); });
    if (btnUF) btnUF.addEventListener("click", () => {
      state.esfera = "E";
      const ufMain = document.getElementById("ufConsulta");
      if (ufMain && selUf && ufMain.value) selUf.value = ufMain.value;
      atualizarBotoesEsfera();
      carregarEnte();
    });
    if (btnBR) btnBR.addEventListener("click", () => { state.esfera = "BR"; atualizarBotoesEsfera(); carregarEnte(); });
    if (selUf) selUf.addEventListener("change", () => { state.esfera = "E"; atualizarBotoesEsfera(); carregarEnte(); });

    if (slider) {
      slider.addEventListener("input", () => {
        pararAnimacao();
        const idx = Number(slider.value);
        if (idx >= 0 && idx < state.anosDisponiveis.length) {
          selecionarAno(state.anosDisponiveis[idx]);
        }
      });
    }

    if (btnPrev) btnPrev.addEventListener("click", () => {
      pararAnimacao();
      const idx = state.anosDisponiveis.indexOf(state.anoAtual);
      if (idx > 0) selecionarAno(state.anosDisponiveis[idx - 1]);
    });
    if (btnNext) btnNext.addEventListener("click", () => {
      pararAnimacao();
      const idx = state.anosDisponiveis.indexOf(state.anoAtual);
      if (idx >= 0 && idx < state.anosDisponiveis.length - 1) selecionarAno(state.anosDisponiveis[idx + 1]);
    });
    if (btnPlay) btnPlay.addEventListener("click", alternarAnimacao);

    if (modeWrap) {
      modeWrap.addEventListener("click", (ev) => {
        const btn = ev.target.closest("button[data-dem-unit]");
        if (!btn) return;
        state.unit = btn.dataset.demUnit === "abs" ? "abs" : "pct";
        modeWrap.querySelectorAll("button[data-dem-unit]").forEach((b) => {
          b.setAttribute("aria-pressed", String(b === btn));
        });
        renderizarAnoAtual();
      });
    }

    // Reage à troca de município ou UF no cabeçalho principal do painel
    let lastMunVal = (document.getElementById("municipioConsulta") || {}).value || "";
    const onGlobalChange = () => {
      const mEl = document.getElementById("municipioConsulta");
      const uEl = document.getElementById("ufConsulta");
      if (uEl && selUf && uEl.value && state.esfera !== "E") {
        selUf.value = uEl.value;
      }
      if (state.esfera === "M" && mEl && mEl.value !== lastMunVal) {
        lastMunVal = mEl.value;
        carregarEnte();
      }
    };

    const munSel = document.getElementById("municipioConsulta");
    const ufSel = document.getElementById("ufConsulta");
    if (munSel) munSel.addEventListener("change", () => setTimeout(onGlobalChange, 60));
    if (ufSel) ufSel.addEventListener("change", () => setTimeout(onGlobalChange, 90));

    // Também recarrega quando a busca nacional muda o município via script (MutationObserver no título)
    const h1Loc = document.querySelector("header.capa .localidade");
    if (h1Loc && typeof MutationObserver !== "undefined") {
      new MutationObserver(() => setTimeout(onGlobalChange, 80)).observe(h1Loc, { childList: true, characterData: true, subtree: true });
    }

    // Carrega ao abrir a aba Demografia
    document.querySelectorAll('button[data-pane="demografia"]').forEach((tabBtn) => {
      tabBtn.addEventListener("click", () => {
        if (!state.enteAtual) {
          carregarEnte();
        } else {
          setTimeout(() => {
            onGlobalChange();
            renderizarAnoAtual();
          }, 50);
        }
      });
    });

    // Carga inicial imediata em segundo plano
    carregarEnte();
  }

  if (window.__PAINEL_IBS_PRONTO__) {
    setTimeout(inicializarDemografia1970_2070, 50);
  } else {
    window.addEventListener("painel-ibs-pronto", () => setTimeout(inicializarDemografia1970_2070, 50), { once: true });
    if (document.readyState !== "loading") {
      setTimeout(inicializarDemografia1970_2070, 400);
    }
  }
})();
