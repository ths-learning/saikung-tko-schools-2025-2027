/* ==========================================================================
   Tseung Kwan O & Sai Kung Secondary Schools 2025-2027 Visual Analytics (v6)
   Chart-First · Progressive Disclosure · 16 Visualizations · 3-Yr DSE 24-26
   ========================================================================== */

(function () {
  "use strict";

  const DATA = window.PORTAL_DATA;
  if (!DATA || !DATA.schools) return;

  const ALL_SCHOOLS = DATA.schools;
  const SCHOOL_MAP = Object.fromEntries(ALL_SCHOOLS.map((s) => [s.sid, s]));

  const DOMAINS = [
    { key: "sports", textKey: "sports_mvpa60", short: "體育健康", tiny: "體育", label: "體育與健康校園" },
    { key: "arts", textKey: "arts_music", short: "音樂演藝", tiny: "音藝", label: "音樂、視藝與表演藝術" },
    { key: "steam", textKey: "steam_academic", short: "STEAM", tiny: "創科", label: "STEAM、創科與學術拔尖" },
    { key: "language_culture", textKey: "language_culture", short: "語文文化", tiny: "語文", label: "語文、辯論與中華文化" },
    { key: "leadership_service", textKey: "leadership_uniform_service", short: "領袖服務", tiny: "領袖", label: "領袖、制服與社會服務" },
    { key: "exchanges", textKey: "exchanges_global", short: "境外交流", tiny: "交流", label: "姊妹學校與境外交流" },
  ];
  const DOMAIN_MAP = Object.fromEntries(DOMAINS.map((d) => [d.key, d]));

  // Authentic geographic West-to-East corridor order along MTR TKO Line + Sai Kung
  const CORRIDOR_ZONES = [
    { key: "將軍澳·調景嶺", station: "調景嶺", sub: "直資匯聚核心（4直資·2津）", saikung: false },
    { key: "將軍澳·市中心", station: "將軍澳市中心", sub: "唐俊／尚德／南區（4津·1直資）", saikung: false },
    { key: "將軍澳·坑口", station: "坑口·清水灣半島", sub: "厚德／集福／蓬萊路（3津·1直資）", saikung: false },
    { key: "將軍澳·寶琳", station: "寶琳·翠林", sub: "全區名校最密社區（1官·7津·1直資）", saikung: false },
    { key: "西貢·竹角/市中心", station: "西貢·竹角", sub: "竹角路／普通道（2津）", saikung: true },
  ];

  // Subzone order for bar chart (sorted by school count descending, TKO first)
  const SUBZONES = ["將軍澳·寶琳", "將軍澳·調景嶺", "將軍澳·市中心", "將軍澳·坑口", "西貢·竹角/市中心"];

  const COMPARE_PRESETS = [
    { label: "寶琳名校三強（迦密主恩·羅氏·景嶺）", ids: ["02", "20", "04"] },
    { label: "直資國際雙軌（優才·真道·啓思）", ids: ["23", "21", "24"] },
    { label: "市中心重點對照（宣基·播道·王華湘）", ids: ["03", "22", "06"] },
    { label: "課外全能三甲（宣基·羅氏·慕德）", ids: ["03", "20", "05"] },
  ];

  const STATE = {
    activeTab: "overview",
    zone: "all",        // "all" | "tko" | exact subzone
    fund: "all",        // "all" | "官立" | "資助" | "直資"
    dseMetric: "332a2", // "332a2" | "degree" | "222a2" | "total"
    dseTrendMetric: "332a2", // "332a2" | "degree" | "222a2"
    ecaDomain: "matrix",
    finMode: "budget2627",
    exRegion: "all",
    exTripsYear: "2526",
    exStudentsYear: "2526",
    talentId: DATA.talent_profiles[0].id,
    cwWeights: { academic: 8, sports: 5, arts: 5, steam: 6, language_culture: 5, leadership_service: 5, exchanges: 5, breadth: 5 },
    compareIds: [],
    dossierSid: null,
  };

  const CW_ITEMS = [
    { key: "academic", label: "學業表現（純學術）" },
    { key: "sports", label: "體育與健康" },
    { key: "arts", label: "音樂視藝演藝" },
    { key: "steam", label: "STEAM 創科" },
    { key: "language_culture", label: "語文辯論文化" },
    { key: "leadership_service", label: "領袖制服服務" },
    { key: "exchanges", label: "境外交流機會" },
    { key: "breadth", label: "全校普及與資源" },
  ];
  const CW_PRESETS = {
    balanced:    { academic: 8, sports: 5, arts: 5, steam: 6, language_culture: 5, leadership_service: 5, exchanges: 5, breadth: 5 },
    academic:    { academic: 10, sports: 2, arts: 2, steam: 5, language_culture: 4, leadership_service: 3, exchanges: 3, breadth: 3 },
    steam:       { academic: 6, sports: 2, arts: 2, steam: 10, language_culture: 4, leadership_service: 4, exchanges: 6, breadth: 5 },
    arts_sports: { academic: 4, sports: 9, arts: 9, steam: 4, language_culture: 5, leadership_service: 6, exchanges: 4, breadth: 8 },
    global:      { academic: 6, sports: 3, arts: 4, steam: 5, language_culture: 7, leadership_service: 5, exchanges: 10, breadth: 6 },
  };

  const YEARS_3 = ["2024", "2025", "2026"];
  const YEAR_META = {
    "2024": { short: "24", col: "#94A3B8", txt: "#475569" },
    "2025": { short: "25", col: "#B58E43", txt: "#6E5118" },
    "2026": { short: "26", col: "#153154", txt: "#0B1E36" },
  };

  // ==================== Helpers ====================
  const esc = (v) =>
    String(v == null ? "" : v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const fmtHKD = (v, d = 0) => (v == null || Number.isNaN(v) ? "—" : Number(v).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }));
  const fmtWan = (v) => (v == null || Number.isNaN(v) ? "—" : Math.abs(v) >= 10000 ? "HK$" + (v / 10000).toFixed(1) + "萬" : "HK$" + fmtHKD(v, 0));
  const fmtRank = (ac) => (ac && ac.rank_num ? `第 ${ac.rank_label} 位` : "未有評級");
  const fundGrp = (f) => (f.includes("官立") ? "官立" : f.includes("直資") ? "直資" : "資助");
  const fundCls = (f) => (fundGrp(f) === "官立" ? "badge-gov" : fundGrp(f) === "直資" ? "badge-dss" : "badge-aided");
  const fundLineCls = (f) => (fundGrp(f) === "官立" ? "f-gov" : fundGrp(f) === "直資" ? "f-dss" : "f-aided");
  const tierCls = (t) =>
    t.includes("第一") ? "badge-tier1" :
    t.includes("第二") ? "badge-tier2" :
    t.includes("第三") ? "badge-tier3" :
    t.includes("第四") ? "badge-tier4" :
    t.includes("第五") ? "badge-tier5" : "badge-unrated";
  const docCls = (b) => (b === "完備" ? "badge-ok" : b === "部分公開" ? "badge-warn" : "badge-miss");
  const ratingBucket = (v) => (v >= 9.0 ? 5 : v >= 8.0 ? 4 : v >= 7.0 ? 3 : 2);
  const fmtSc = (v) => (v == null ? "—" : Number.isInteger(v) ? String(v) : Number(v).toFixed(1));
  const ratingChip = (v) => `<span class="rating-chip r-${ratingBucket(v)}">${fmtSc(v)}</span>`;
  const adjMapOf = (s) => Object.fromEntries((s.eca.rating_adjustments || []).map((a) => [a.domain, a]));
  const ratingChipAdj = (v, adj) => {
    if (!adj) return ratingChip(v);
    const tip = `<strong>2026–27 實績暫定亮點加分：${fmtSc(adj.old)} → ${fmtSc(adj.new)}（上限+0.5）</strong><div>${esc(adj.reason)}</div>`;
    return `<span class="rating-chip r-${ratingBucket(v)} is-upgraded" data-tip="${esc(tip)}">${fmtSc(v)}↑</span>`;
  };
  const deltaBadge = (delta) => (delta > 0 ? `<span class="delta-pill" title="2026–27 校網實績暫定亮點加分（上限 +0.5/域 · +1.5/校，待翌年年報結算）">+${fmtSc(delta)}</span>` : "");
  const confBadge = (ac) => {
    const g = ac.confidence_grade || "C";
    const moe = ac.margin_of_error != null ? ` ±${ac.margin_of_error}` : "";
    return `<span class="conf-pill conf-${g}" title="${esc(ac.confidence || "")}">${g}級${moe}</span>`;
  };
  const zoneShort = (z) => z.replace("將軍澳·", "").replace("西貢·竹角/市中心", "西貢");

  function completenessCount(s) {
    const c = s.completeness || {};
    return [c.dse26, c.lwl2526, c.lwl2627, c.eslasg2627].filter(Boolean).length;
  }

  function scopedSchools() {
    return ALL_SCHOOLS.filter((s) => {
      if (STATE.zone === "tko" && !s.is_tko_core) return false;
      if (STATE.zone !== "all" && STATE.zone !== "tko" && s.subzone !== STATE.zone) return false;
      if (STATE.fund !== "all" && fundGrp(s.funding_type) !== STATE.fund) return false;
      return true;
    });
  }

  // ==================== Global Hover Tooltip ====================
  const GLOBAL_TIP = document.getElementById("global-chart-tooltip");
  function showGlobalTip(ev, html) {
    GLOBAL_TIP.innerHTML = html;
    GLOBAL_TIP.classList.remove("hidden");
    const tw = GLOBAL_TIP.offsetWidth || 260;
    const th = GLOBAL_TIP.offsetHeight || 90;
    let x = ev.clientX + 14;
    let y = ev.clientY + 14;
    if (x + tw > window.innerWidth - 10) x = Math.max(10, ev.clientX - tw - 14);
    if (y + th > window.innerHeight - 10) y = Math.max(10, ev.clientY - th - 14);
    GLOBAL_TIP.style.left = x + "px";
    GLOBAL_TIP.style.top = y + "px";
  }
  function hideGlobalTip() {
    GLOBAL_TIP.classList.add("hidden");
  }

  function refreshAll() {
    const list = scopedSchools();
    document.getElementById("global-scope-count").textContent = `目前檢視：${list.length} / ${ALL_SCHOOLS.length} 校`;
    renderOverview(list);
    renderAcademic(list);
    renderECA(list);
    renderFinance(list);
    renderExchanges(list);
    renderGuideAndProfiles(list);
    syncCompareUI();
  }

  // ==================== Pure SVG Radar Chart ====================
  function buildRadarSVG(seriesList, size = 230) {
    const W = size + 98, H = size + 14;
    const cx = W / 2, cy = H / 2 + 2, rMax = size * 0.32;
    const angles = DOMAINS.map((_, i) => -Math.PI / 2 + (i * 2 * Math.PI) / 6);
    const pt = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];

    let grid = "";
    for (let lvl = 1; lvl <= 5; lvl++) {
      const rr = (rMax * lvl) / 5;
      const pts = angles.map((a) => pt(rr, a).map((n) => n.toFixed(1)).join(",")).join(" ");
      grid += `<polygon points="${pts}" fill="none" stroke="${lvl === 5 ? "#94A3B8" : "#D5DCE6"}" stroke-width="${lvl === 5 ? 1.2 : 0.8}" />`;
    }
    angles.forEach((a) => {
      const [x, y] = pt(rMax, a);
      grid += `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#CBD5E1" stroke-width="0.8" />`;
    });
    let labels = "";
    DOMAINS.forEach((d, i) => {
      const [x, y] = pt(rMax + 15, angles[i]);
      const anchor = Math.abs(x - cx) < 8 ? "middle" : x > cx ? "start" : "end";
      const dy = i === 0 ? -3 : i === 3 ? 11 : 4;
      labels += `<text x="${x.toFixed(1)}" y="${(y + dy).toFixed(1)}" text-anchor="${anchor}" font-size="11" font-weight="600" fill="#1E293B">${d.short}</text>`;
    });
    let polys = "";
    seriesList.forEach((ser) => {
      const pts = DOMAINS.map((d, i) => pt((rMax * (ser.ratings[d.key] || 0)) / 10, angles[i]).map((n) => n.toFixed(1)).join(",")).join(" ");
      const dashAttr = ser.dashed ? ` stroke-dasharray="4,3"` : "";
      const sw = ser.dashed ? "1.6" : "2";
      polys += `<polygon points="${pts}" fill="${ser.color}" fill-opacity="${ser.fillOpacity}" stroke="${ser.color}" stroke-width="${sw}"${dashAttr} />`;
      if (!ser.noDots) {
        DOMAINS.forEach((d, i) => {
          const [px, py] = pt((rMax * (ser.ratings[d.key] || 0)) / 10, angles[i]);
          polys += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="3" fill="${ser.color}" />`;
        });
      }
    });
    return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:${W}px;height:auto;display:block;margin:0 auto;">${grid}${polys}${labels}</svg>`;
  }

  // Pure SVG 5-Dimension Academic Progress Bars (inside Dossier Modal)
  function buildAcademicDimsSVG(ac) {
    const dims = [
      { label: "入學升學", val: ac.dims.admission, max: 35, col: "#0B1E36" },
      { label: "拔尖成果", val: ac.dims.elite, max: 25, col: "#1D4473" },
      { label: "學科厚度", val: ac.dims.breadth, max: 25, col: "#3B6B9C" },
      { label: "多元增值", val: ac.dims.diversity, max: 10, col: "#9C7B38" },
      { label: "三年走勢", val: ac.dims.stability, max: 5, col: "#0D533B" },
    ];
    if (ac.score_total == null) {
      return `<div style="padding:36px 12px;text-align:center;color:#7A2331;font-size:12.5px;background:#FBF7F8;border:1px solid #DEC0C6;">該校 2026 公開試整體數據未見公開，如實列為「未有評級」，不作無根據推算。</div>`;
    }
    const W = 420, rowH = 34, padL = 74, padR = 54, padT = 8;
    const H = padT + dims.length * rowH + 14;
    const barMax = W - padL - padR;
    let svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:520px;height:auto;display:block;margin:0 auto;">`;
    dims.forEach((d, i) => {
      const y = padT + i * rowH;
      const pct = Math.max(0, Math.min(1, (d.val || 0) / d.max));
      const bw = Math.max(2, pct * barMax);
      svg += `<text x="${padL - 8}" y="${y + 18}" text-anchor="end" font-size="11.5" font-weight="600" fill="#1E293B">${d.label}</text>`;
      svg += `<rect x="${padL}" y="${y + 6}" width="${barMax}" height="15" fill="#E6ECF2" />`;
      svg += `<rect x="${padL}" y="${y + 6}" width="${bw.toFixed(1)}" height="15" fill="${d.col}" />`;
      svg += `<text x="${W - 4}" y="${y + 18}" text-anchor="end" font-size="11.5" font-weight="700" fill="#0B1E36">${d.val}/${d.max}</text>`;
    });
    svg += `</svg>`;
    return svg;
  }

  // Pure SVG Grouped 5-Dim Academic Comparison Chart (inside Compare Modal)
  function buildCompareAcadSVG(list, palette) {
    const dims = [
      { key: "admission", label: "入學升學 (35)", max: 35 },
      { key: "elite", label: "拔尖成果 (25)", max: 25 },
      { key: "breadth", label: "學科厚度 (25)", max: 25 },
      { key: "diversity", label: "多元增值 (10)", max: 10 },
      { key: "stability", label: "三年走勢 (5)", max: 5 },
    ];
    const barH = 11, gapIn = 3, grpGap = 12;
    const grpH = list.length * (barH + gapIn) + grpGap;
    const W = 450, padL = 96, padR = 54, padT = 10;
    const H = padT + dims.length * grpH + 6;
    const barMax = W - padL - padR;

    let svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:520px;height:auto;display:block;margin:0 auto;">`;
    dims.forEach((d, di) => {
      const gy = padT + di * grpH;
      const midY = gy + (list.length * (barH + gapIn)) / 2 + 3;
      svg += `<text x="${padL - 8}" y="${midY.toFixed(1)}" text-anchor="end" font-size="11" font-weight="600" fill="#1E293B">${d.label}</text>`;
      list.forEach((s, si) => {
        const y = gy + si * (barH + gapIn);
        const v = s.academic.dims[d.key];
        svg += `<rect x="${padL}" y="${y}" width="${barMax}" height="${barH}" fill="#EEF2F6" />`;
        if (v != null) {
          const bw = Math.max(2, (v / d.max) * barMax);
          svg += `<rect x="${padL}" y="${y}" width="${bw.toFixed(1)}" height="${barH}" fill="${palette[si]}" />`;
          svg += `<text x="${(padL + bw + 5).toFixed(1)}" y="${y + 9.5}" font-size="10" font-weight="700" fill="${palette[si]}">${v}</text>`;
        } else {
          svg += `<text x="${padL + 5}" y="${y + 9.5}" font-size="9.5" fill="#94A3B8">欠奉</text>`;
        }
      });
    });
    svg += "</svg>";
    return svg;
  }

  // ==================== TAB 1: OVERVIEW ====================
  function renderOverview(list) {
    const rep25 = list.map((s) => s.finance.actual_2526_total).filter((v) => v != null);
    const bud26 = list.map((s) => s.finance.budget_2627_total).filter((v) => v != null);
    const rated = list.filter((s) => s.academic.score_total != null);
    const avgEca = list.length ? (list.reduce((a, s) => a + s.eca.domain_total, 0) / list.length).toFixed(1) : "—";
    const sisSum = list.reduce((a, s) => a + s.exchanges.sister_count, 0);
    const t12 = list.filter((s) => s.academic.tier.includes("第一") || s.academic.tier.includes("第二")).length;
    const upgradedCnt = list.filter((s) => s.eca.rating_delta > 0).length;
    const awCnt = list.reduce((a, s) => a + (s.eca.latest_awards_2627 || []).length, 0);

    const kpis = [
      { label: "範圍內學校數目", val: `${list.length} 所`, sub: `第一／二層級 ${t12} 校`, cls: "" },
      { label: "25–26 核實 LWL 實際開支", val: rep25.length ? `HK$${(rep25.reduce((a, b) => a + b, 0) / 10000).toFixed(0)}萬` : "—", sub: `已公開 ${rep25.length} 校合計`, cls: "accent-gold" },
      { label: "26–27 核實 LWL 預算開支", val: bud26.length ? `HK$${(bud26.reduce((a, b) => a + b, 0) / 10000).toFixed(0)}萬` : "—", sub: `已公開 ${bud26.length} 校合計`, cls: "accent-gold" },
      { label: "課外六域平均分", val: `${avgEca} / 60`, sub: `50+分 ${list.filter((s) => s.eca.domain_total >= 50).length} 校 · ${upgradedCnt} 校26-27暫定加分`, cls: "accent-emerald" },
      { label: "具名姊妹學校數目", val: `${sisSum} 所次`, sub: `具海外交流 ${list.filter((s) => s.exchanges.regions.includes("海外及亞太歐美")).length} 校`, cls: "" },
      { label: "已驗證官方 PDF", val: `${DATA.pdfs.filter((p) => list.some((s) => s.sid === p.sid)).length} 份`, sub: `DSE評級 ${rated.length}/${list.length} · 26-27實績 ${awCnt} 項`, cls: "accent-burgundy" },
    ];
    document.getElementById("kpi-grid").innerHTML = kpis
      .map((k) => `<div class="kpi-card ${k.cls}"><div class="kpi-label">${esc(k.label)}</div><div class="kpi-value">${esc(k.val)}</div><div class="kpi-sub">${esc(k.sub)}</div></div>`)
      .join("");

    renderCorridorMap(list);
    renderScatter(list);
    renderSubzoneChart();
    renderResourceChart(list);
    renderAcadStackChart(list);

    document.getElementById("overview-shifts-grid").innerHTML = DATA.strategic_shifts
      .map((sh) => `<article class="shift-card"><div class="shift-num">${esc(sh.num)}</div><h3>${esc(sh.title)}</h3><p>${esc(sh.detail)}</p></article>`)
      .join("");
  }

  // NEW Chart 1: Tseung Kwan O MTR Corridor Schematic Map
  function renderCorridorMap(scopedList) {
    const scopedSet = new Set(scopedList.map((s) => s.sid));
    const html = `<div class="corridor-rail">
      ${CORRIDOR_ZONES.map((cz) => {
        const grp = ALL_SCHOOLS.filter((s) => s.subzone === cz.key)
          .sort((a, b) => (a.academic.rank_num || 99) - (b.academic.rank_num || 99) || b.eca.domain_total - a.eca.domain_total);
        const t12 = grp.filter((s) => s.academic.tier.includes("第一") || s.academic.tier.includes("第二")).length;
        const avgEca = (grp.reduce((a, s) => a + s.eca.domain_total, 0) / grp.length).toFixed(1);
        const isAct = STATE.zone === cz.key;
        const isDim = (STATE.zone === "tko" && cz.saikung) || (STATE.zone !== "all" && STATE.zone !== "tko" && STATE.zone !== cz.key);

        return `<div class="corridor-col ${cz.saikung ? "is-saikung" : ""} ${isAct ? "is-active" : ""} ${isDim ? "is-dimmed" : ""}">
          <button type="button" class="corridor-head" data-pick-zone="${esc(cz.key)}" title="按此篩選「${esc(cz.station)}」社區">
            <div class="corridor-head-top">
              <span class="corridor-station">${esc(cz.station)}</span>
              <span class="corridor-badge">${grp.length} 校</span>
            </div>
            <div class="corridor-stats">首二層級 ${t12} · 課外均 ${avgEca}</div>
          </button>
          <div class="corridor-list">
            ${grp.map((s) => {
              const out = !scopedSet.has(s.sid);
              const rLbl = s.academic.rank_num ? `#${s.academic.rank_label}` : "未評";
              const aVal = s.academic.score_total != null ? `${s.academic.score_total}分` : "欠奉";
              const upTxt = s.eca.rating_delta > 0 ? `（26–27 實績上調 +${s.eca.rating_delta}）` : "";
              const tip = `<strong>${esc(s.sid)} ${esc(s.name)}</strong><div>${esc(s.address)}｜${esc(s.funding_type)}</div><div>學業：<b>${aVal}</b>（${esc(fmtRank(s.academic))} · ${esc(s.academic.confidence_grade)}級）｜課外：<b>${s.eca.domain_total}/60</b>${upTxt}</div><div style='color:#C6A45C;margin-top:2px;'>${esc(s.tagline)}</div>`;
              return `<button type="button" class="corridor-item ${fundLineCls(s.funding_type)} ${out ? "is-filtered-out" : ""}" data-open-dossier="${s.sid}" data-tip="${esc(tip)}">
                <div class="ci-left">
                  <span class="ci-name">${esc(s.short_name)}</span>
                  <span class="ci-sub">${esc(rLbl)} · ${esc(fundGrp(s.funding_type))}</span>
                </div>
                <div class="ci-right">
                  <span class="ci-acad">${aVal}</span>
                  <span class="ci-eca">課外 ${s.eca.domain_total}${deltaBadge(s.eca.rating_delta)}</span>
                </div>
              </button>`;
            }).join("")}
          </div>
        </div>`;
      }).join("")}
    </div>`;
    document.getElementById("corridor-map-container").innerHTML = html;
  }

  function renderScatter(list) {
    const pts = list.filter((s) => s.academic.score_total != null);
    const W = 790, H = 450, pad = { l: 56, r: 34, t: 36, b: 46 };
    const xMin = 20, xMax = 100, yMin = 41, yMax = 56.5;
    const sx = (v) => pad.l + ((v - xMin) / (xMax - xMin)) * (W - pad.l - pad.r);
    const sy = (v) => H - pad.b - ((v - yMin) / (yMax - yMin)) * (H - pad.t - pad.b);

    let svg = `<svg class="scatter-svg" viewBox="0 0 ${W} ${H}">`;
    const qx = sx(75), qy = sy(50);
    svg += `<rect x="${qx.toFixed(1)}" y="${pad.t}" width="${(W - pad.r - qx).toFixed(1)}" height="${(qy - pad.t).toFixed(1)}" fill="#EDF4F0" opacity="0.75" />`;

    for (let x = 20; x <= 100; x += 10) {
      const gx = sx(x);
      svg += `<line x1="${gx.toFixed(1)}" y1="${pad.t}" x2="${gx.toFixed(1)}" y2="${H - pad.b}" stroke="#E2E8F0" stroke-width="1" />`;
      svg += `<text x="${gx.toFixed(1)}" y="${H - pad.b + 17}" text-anchor="middle" font-size="11" fill="#475569">${x}</text>`;
    }
    for (let y = 42; y <= 56; y += 2) {
      const gy = sy(y);
      svg += `<line x1="${pad.l}" y1="${gy.toFixed(1)}" x2="${W - pad.r}" y2="${gy.toFixed(1)}" stroke="#E2E8F0" stroke-width="1" />`;
      svg += `<text x="${pad.l - 9}" y="${(gy + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="#475569">${y}</text>`;
    }
    svg += `<line x1="${qx.toFixed(1)}" y1="${pad.t}" x2="${qx.toFixed(1)}" y2="${H - pad.b}" stroke="#94A3B8" stroke-dasharray="4,4" stroke-width="1.2" />`;
    svg += `<line x1="${pad.l}" y1="${qy.toFixed(1)}" x2="${W - pad.r}" y2="${qy.toFixed(1)}" stroke="#94A3B8" stroke-dasharray="4,4" stroke-width="1.2" />`;
    svg += `<text x="${W - pad.r}" y="${pad.t - 11}" text-anchor="end" font-size="11.5" font-weight="700" fill="#0D533B">學業及課外雙強象限（學業≥75｜課外≥50）</text>`;
    svg += `<text x="${pad.l + 4}" y="${pad.t - 11}" text-anchor="start" font-size="11.5" font-weight="600" fill="#475569">課外表現突出象限（課外≥50）</text>`;
    svg += `<line x1="${pad.l}" y1="${H - pad.b}" x2="${W - pad.r}" y2="${H - pad.b}" stroke="#334155" stroke-width="1.3" />`;
    svg += `<line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${H - pad.b}" stroke="#334155" stroke-width="1.3" />`;
    svg += `<text x="${(pad.l + W - pad.r) / 2}" y="${H - 9}" text-anchor="middle" font-size="12" font-weight="700" fill="#0B1E36">v2.0 純學術三年加權評分（滿分 100）</text>`;
    svg += `<text x="15" y="${(pad.t + H - pad.b) / 2}" text-anchor="middle" font-size="12" font-weight="700" fill="#0B1E36" transform="rotate(-90 15 ${(pad.t + H - pad.b) / 2})">課外活動六域細分總分（滿分 60）</text>`;

    // Collision-free label resolver
    const placedBoxes = [];
    const nodes = pts.map((s) => {
      const cx = sx(s.academic.score_total), cy = sy(s.eca.domain_total);
      placedBoxes.push({ x1: cx - 7, y1: cy - 7, x2: cx + 7, y2: cy + 7 });
      return { s, cx, cy, label: s.short_name };
    });
    const overlapArea = (a, b) => Math.max(0, Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1)) * Math.max(0, Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1));
    const candidates = [
      [0, -11, "middle"], [0, 17, "middle"], [10, 4, "start"], [-10, 4, "end"],
      [10, -10, "start"], [-10, -10, "end"], [10, 17, "start"], [-10, 17, "end"],
      [0, -24, "middle"], [0, 29, "middle"], [16, -20, "start"], [-16, -20, "end"],
      [16, 26, "start"], [-16, 26, "end"], [0, -36, "middle"], [0, 41, "middle"],
    ];
    const placements = {};
    [...nodes].sort((a, b) => a.cx - b.cx || b.cy - a.cy).forEach(({ s, cx, cy, label }) => {
      const w = label.length * 10.6 + 6, h = 14;
      let best = null, bestPen = Infinity;
      for (let ci = 0; ci < candidates.length; ci++) {
        const [dx, dy, anchor] = candidates[ci];
        const lx = cx + dx, ly = cy + dy;
        const x1 = anchor === "middle" ? lx - w / 2 : anchor === "start" ? lx : lx - w;
        const box = { x1, y1: ly - h + 2, x2: x1 + w, y2: ly + 2 };
        let pen = ci * 0.8;
        if (box.x1 < pad.l + 3) pen += 5000 + (pad.l + 3 - box.x1) * 50;
        if (box.x2 > W - pad.r + 12) pen += 5000 + (box.x2 - (W - pad.r + 12)) * 50;
        if (box.y1 < pad.t + 2) pen += 5000 + (pad.t + 2 - box.y1) * 50;
        if (box.y2 > H - pad.b - 2) pen += 5000 + (box.y2 - (H - pad.b - 2)) * 50;
        for (const pb of placedBoxes) {
          const oa = overlapArea(box, pb);
          if (oa > 0) pen += 200 + oa * 8;
        }
        if (pen < bestPen) { bestPen = pen; best = { lx, ly, anchor, box, dist: Math.hypot(dx, dy) }; }
      }
      placedBoxes.push({ x1: best.box.x1 - 2, y1: best.box.y1 - 2, x2: best.box.x2 + 2, y2: best.box.y2 + 2 });
      placements[s.sid] = best;
    });

    nodes.forEach(({ s, cx, cy }) => {
      const lp = placements[s.sid];
      if (lp && lp.dist > 19) {
        const tx = lp.anchor === "middle" ? lp.lx : lp.anchor === "start" ? lp.lx - 2 : lp.lx + 2;
        svg += `<line x1="${cx.toFixed(1)}" y1="${cy.toFixed(1)}" x2="${tx.toFixed(1)}" y2="${(lp.ly - 4).toFixed(1)}" stroke="#94A3B8" stroke-width="0.9" />`;
      }
    });
    nodes.forEach(({ s, cx, cy, label }) => {
      const lp = placements[s.sid];
      const g = fundGrp(s.funding_type);
      const fill = g === "官立" ? "#7E2231" : g === "直資" ? "#9C7B38" : "#153154";
      svg += `<g class="scatter-pt" data-sid="${s.sid}" style="cursor:pointer;">
        <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="6" fill="${fill}" stroke="#FFFFFF" stroke-width="1.5" />
        <text x="${lp.lx.toFixed(1)}" y="${lp.ly.toFixed(1)}" text-anchor="${lp.anchor}" font-size="10.2" font-weight="600" fill="#0F172A">${esc(label)}</text>
      </g>`;
    });
    svg += "</svg>";

    const box = document.getElementById("scatter-chart-container");
    box.innerHTML = svg;
    const tip = document.getElementById("scatter-tooltip");
    box.querySelectorAll(".scatter-pt").forEach((el) => {
      el.addEventListener("mouseenter", (ev) => {
        const s = SCHOOL_MAP[el.dataset.sid];
        tip.innerHTML = `
          <strong>${esc(s.sid)} ${esc(s.name)}</strong>
          <div>${esc(s.subzone)}｜${esc(s.funding_type)}</div>
          <div>學業：<b>${s.academic.score_total}/100</b>（${esc(fmtRank(s.academic))} · ${esc(s.academic.confidence_grade)}級 ±${s.academic.margin_of_error}）｜課外：<b>${s.eca.domain_total}/60</b>${s.eca.rating_delta > 0 ? `（原 ${s.eca.domain_total_base} · +${s.eca.rating_delta}）` : ""}｜普及：<b>${s.eca.breadth_score}</b></div>
          <div style="color:#C6A45C;margin-top:3px;">${esc(s.tagline)}</div>
        `;
        tip.classList.remove("hidden");
        const rect = box.parentElement.getBoundingClientRect();
        tip.style.left = Math.min(ev.clientX - rect.left + 12, rect.width - 275) + "px";
        tip.style.top = Math.max(ev.clientY - rect.top - 10, 8) + "px";
      });
      el.addEventListener("mouseleave", () => tip.classList.add("hidden"));
      el.addEventListener("click", () => openDossier(el.dataset.sid));
    });

    // Quadrant Sidebar
    const q1 = pts.filter((s) => s.academic.score_total >= 75 && s.eca.domain_total >= 50).sort((a, b) => b.academic.score_total - a.academic.score_total);
    const q2 = pts.filter((s) => s.academic.score_total < 75 && s.eca.domain_total >= 49.5).sort((a, b) => b.eca.domain_total - a.eca.domain_total);
    const q3 = pts.filter((s) => s.academic.score_total >= 75 && s.eca.domain_total < 50).sort((a, b) => b.academic.score_total - a.academic.score_total);
    const qU = list.filter((s) => s.academic.score_total == null);
    const qURange = qU.length
      ? (() => {
          const mins = Math.min(...qU.map((s) => s.eca.domain_total));
          const maxs = Math.max(...qU.map((s) => s.eca.domain_total));
          return mins === maxs ? `${mins}/60` : `${mins}–${maxs}/60`;
        })()
      : "—";
    const chips = (arr) => arr.length ? arr.map((s) => `<button type="button" class="school-link-chip" data-open-dossier="${s.sid}">${esc(s.sid)} ${esc(s.short_name)}</button>`).join("") : `<span class="sub-caption">目前篩選無符合學校</span>`;

    document.getElementById("overview-quadrant-list").innerHTML = `
      <div class="quadrant-box"><h3>學業課外雙強（學業≥75 且 課外≥50 · ${q1.length}校）</h3><div class="quadrant-chips">${chips(q1)}</div></div>
      <div class="quadrant-box"><h3>課外表現突出（課外≥49.5 · ${q2.length}校）</h3><div class="quadrant-chips">${chips(q2)}</div></div>
      <div class="quadrant-box"><h3>學業前列均衡校（學業≥75 · ${q3.length}校）</h3><div class="quadrant-chips">${chips(q3)}</div></div>
      <div class="quadrant-box"><h3>文憑試未公開而課外突出（${qURange} · ${qU.length}校）</h3><div class="quadrant-chips">${chips(qU)}</div></div>
    `;
  }

  function renderSubzoneChart() {
    const rows = SUBZONES.map((z) => {
      const grp = ALL_SCHOOLS.filter((s) => s.subzone === z);
      const t12 = grp.filter((s) => s.academic.tier.includes("第一") || s.academic.tier.includes("第二")).length;
      const dss = grp.filter((s) => fundGrp(s.funding_type) === "直資").length;
      const rated = grp.filter((s) => s.academic.score_total != null);
      const avgAcad = rated.length ? rated.reduce((a, s) => a + s.academic.score_total, 0) / rated.length : null;
      const avgEca = grp.reduce((a, s) => a + s.eca.domain_total, 0) / grp.length;
      const b26 = grp.map((s) => s.finance.budget_2627_total).filter((v) => v != null);
      const avgBud = b26.length ? b26.reduce((a, b) => a + b, 0) / b26.length : 0;
      return { z, short: zoneShort(z), total: grp.length, t12, dss, avgAcad, avgEca, avgBud, b26Count: b26.length, names: grp.map((s) => s.short_name) };
    });

    const W = 560, rowH = 52, padL = 82, padR = 132, padT = 26;
    const H = padT + rows.length * rowH + 12;
    const barW = W - padL - padR;

    let svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;">`;
    svg += `<rect x="${padL}" y="5" width="10" height="9" fill="#0B1E36"/><text x="${padL + 14}" y="13" font-size="10.5" fill="#334155">第一/二層級校數</text>`;
    svg += `<rect x="${padL + 108}" y="5" width="10" height="9" fill="#CBD5E1"/><text x="${padL + 122}" y="13" font-size="10.5" fill="#334155">其餘校數</text>`;
    svg += `<rect x="${padL + 184}" y="5" width="10" height="9" fill="#9C7B38"/><text x="${padL + 198}" y="13" font-size="10.5" fill="#334155">26/27 平均預算</text>`;

    const maxSchools = Math.max(...rows.map((r) => r.total), 9);
    const maxBud = Math.max(...rows.map((r) => r.avgBud), 1600000);
    rows.forEach((r, i) => {
      const y = padT + i * rowH;
      const isAct = STATE.zone === r.z;
      const wAll = (r.total / maxSchools) * barW;
      const wT12 = (r.t12 / maxSchools) * barW;
      const wBud = (r.avgBud / maxBud) * barW;
      const tip = `<strong>${esc(r.z)}（${r.total} 校）</strong><div>首二層級：<b>${r.t12} 校</b>｜直資：<b>${r.dss} 校</b></div><div>已評級學業均分：<b>${r.avgAcad != null ? r.avgAcad.toFixed(1) : "—"}</b>｜課外均分：<b>${r.avgEca.toFixed(1)}/60</b></div><div>26/27 LWL 平均預算（${r.b26Count}校）：<b>${fmtWan(r.avgBud)}</b></div><div style='color:#C6A45C;margin-top:2px;'>${esc(r.names.join(" · "))}</div>`;
      svg += `<g class="svg-row-hover" style="cursor:pointer;" data-pick-zone="${esc(r.z)}" data-tip="${esc(tip)}">`;
      if (isAct) svg += `<rect x="2" y="${y}" width="${W - 4}" height="${rowH - 4}" fill="#EDF3FA" stroke="#B8CBE3" />`;
      svg += `<text x="${padL - 8}" y="${y + 18}" text-anchor="end" font-size="12" font-weight="700" fill="#0B1E36">${esc(r.short)}</text>`;
      svg += `<text x="${padL - 8}" y="${y + 33}" text-anchor="end" font-size="10" fill="#64748B">課外均 ${r.avgEca.toFixed(1)}</text>`;
      svg += `<rect x="${padL}" y="${y + 6}" width="${wAll.toFixed(1)}" height="12" fill="#CBD5E1" />`;
      svg += `<rect x="${padL}" y="${y + 6}" width="${wT12.toFixed(1)}" height="12" fill="#0B1E36" />`;
      svg += `<text x="${(padL + wAll + 6).toFixed(1)}" y="${y + 16}" font-size="10.5" font-weight="600" fill="#1E293B">${r.total}校（首二層級${r.t12}·直資${r.dss}）</text>`;
      svg += `<rect x="${padL}" y="${y + 23}" width="${wBud.toFixed(1)}" height="11" fill="#9C7B38" />`;
      svg += `<text x="${(padL + wBud + 6).toFixed(1)}" y="${y + 33}" font-size="10.5" font-weight="600" fill="#6E5118">均 ${fmtWan(r.avgBud)}（${r.b26Count}校）</text>`;
      svg += `</g>`;
    });
    svg += "</svg>";
    document.getElementById("subzone-chart-container").innerHTML = svg;
  }

  function renderResourceChart(list) {
    const items = [
      { id: "ai", label: "AI 教學／智啟學教", match: (s) => s.has_ai, col: "#0B1E36" },
      { id: "overseas", label: "海外（非內地）交流", match: (s) => s.exchanges.regions.includes("海外及亞太歐美"), col: "#1D4473" },
      { id: "million26", label: "26/27 LWL 預算破百萬", match: (s) => (s.finance.budget_2627_total || 0) >= 1000000, col: "#9C7B38" },
      { id: "langs", label: "已開辦第三外語（日韓法德西）", match: (s) => s.langs.length > 0, col: "#0D533B" },
      { id: "apl", label: "重點應用學習 ApL 撥款", match: (s) => s.apl_hkd != null, col: "#475569" },
      { id: "dual", label: "國際雙軌（IBDP／IAL）", match: (s) => s.track.includes("IBDP") || s.track.includes("IAL"), col: "#7E2231" },
    ].map((it) => ({ ...it, schools: list.filter(it.match) }));

    const n = Math.max(list.length, 1);
    const W = 540, rowH = 38, padL = 178, padR = 72, padT = 8;
    const H = padT + items.length * rowH + 8;
    const barMax = W - padL - padR;

    let svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;">`;
    items.forEach((it, i) => {
      const y = padT + i * rowH;
      const pct = it.schools.length / n;
      const bw = Math.max(2, pct * barMax);
      svg += `<g class="res-bar-row svg-row-hover" data-res-id="${it.id}" style="cursor:pointer;">
        <text x="${padL - 8}" y="${y + 20}" text-anchor="end" font-size="11.5" font-weight="600" fill="#1E293B">${esc(it.label)}</text>
        <rect x="${padL}" y="${y + 8}" width="${barMax}" height="15" fill="#E9EEF4" />
        <rect x="${padL}" y="${y + 8}" width="${bw.toFixed(1)}" height="15" fill="${it.col}" />
        <text x="${padL + barMax + 8}" y="${y + 20}" font-size="11.5" font-weight="700" fill="#0B1E36">${it.schools.length} 校 (${Math.round(pct * 100)}%)</text>
      </g>`;
    });
    svg += "</svg>";
    const box = document.getElementById("resource-chart-container");
    box.innerHTML = svg;
    const dd = document.getElementById("resource-drilldown");
    dd.classList.add("hidden");

    box.querySelectorAll(".res-bar-row").forEach((el) => {
      el.addEventListener("click", () => {
        const it = items.find((x) => x.id === el.dataset.resId);
        dd.classList.remove("hidden");
        const extraNote = it.id === "langs" ? "（另王華湘 26/27 申辦中）" : "";
        dd.innerHTML = `
          <div class="drilldown-title">${esc(it.label)}（符合 ${it.schools.length} 校${extraNote}，按校名檢視詳情）：</div>
          <div class="quadrant-chips">${it.schools.map((s) => `<button type="button" class="school-link-chip" data-open-dossier="${s.sid}">${esc(s.sid)} ${esc(s.short_name)}${it.id === "langs" ? ` (${s.langs.join("/")})` : it.id === "apl" ? ` (${fmtWan(s.apl_hkd)})` : ""}</button>`).join("") || "無"}</div>
        `;
      });
    });
  }

  function renderAcadStackChart(list) {
    const rated = list.filter((s) => s.academic.score_total != null).sort((a, b) => b.academic.score_total - a.academic.score_total);
    if (!rated.length) {
      document.getElementById("acad-stack-chart").innerHTML = `<p class="sub-caption">目前篩選範圍內無已評級學校。</p>`;
      return;
    }
    const segs = [
      { k: "admission", lbl: "入學升學(35)", col: "#0B1E36" },
      { k: "elite", lbl: "拔尖成果(25)", col: "#234770" },
      { k: "breadth", lbl: "學科厚度(25)", col: "#4F7CAC" },
      { k: "diversity", lbl: "多元增值(10)", col: "#9C7B38" },
      { k: "stability", lbl: "三年走勢(5)", col: "#0D533B" },
    ];
    const W = 1120, rowH = 24, padL = 178, padR = 74, padT = 30;
    const H = padT + rated.length * rowH + 14;
    const barMax = W - padL - padR;

    let svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;min-width:720px;height:auto;display:block;">`;
    let lx = padL;
    segs.forEach((sg) => {
      svg += `<rect x="${lx}" y="6" width="11" height="10" fill="${sg.col}" />`;
      svg += `<text x="${lx + 15}" y="15" font-size="11" font-weight="600" fill="#1E293B">${sg.lbl}</text>`;
      lx += 116;
    });
    [25, 50, 75, 100].forEach((v) => {
      const gx = padL + (v / 100) * barMax;
      svg += `<line x1="${gx.toFixed(1)}" y1="${padT - 4}" x2="${gx.toFixed(1)}" y2="${H - 10}" stroke="#E2E8F0" stroke-width="1" />`;
    });

    rated.forEach((s, i) => {
      const y = padT + i * rowH;
      const ac = s.academic;
      const d = ac.dims;
      const tip = `<strong>#${esc(ac.rank_label)} ${esc(s.name)}（${ac.score_total}/100 · ${esc(ac.confidence_grade)}級 ±${ac.margin_of_error}）</strong><div>${esc(s.subzone)}｜${esc(ac.banding_ref)}｜${esc(ac.tier)}${ac.pure_dse_score != null && ac.pure_dse_score < ac.score_total ? `｜純文憑試 ${ac.pure_dse_score}` : ""}</div><div>升學 <b>${d.admission}</b>/35 · 拔尖 <b>${d.elite}</b>/25 · 厚度 <b>${d.breadth}</b>/25</div><div>多元增值 <b>${d.diversity}</b>/10 · 三年走勢 <b>${d.stability}</b>/5</div>`;
      svg += `<g class="svg-row-hover" style="cursor:pointer;" data-open-dossier="${s.sid}" data-tip="${esc(tip)}">`;
      svg += `<text x="${padL - 8}" y="${y + 15}" text-anchor="end" font-size="11.5" font-weight="600" fill="#0B1E36">#${esc(ac.rank_label)} ${esc(s.short_name)} (${esc(zoneShort(s.subzone))})</text>`;
      let curX = padL;
      segs.forEach((sg) => {
        const v = ac.dims[sg.k] || 0;
        const w = (v / 100) * barMax;
        if (w > 0) {
          svg += `<rect x="${curX.toFixed(1)}" y="${y + 4}" width="${w.toFixed(1)}" height="14" fill="${sg.col}" stroke="#FFFFFF" stroke-width="0.6" />`;
          curX += w;
        }
      });
      svg += `<text x="${(curX + 7).toFixed(1)}" y="${y + 15}" font-size="11.5" font-weight="700" fill="#0B1E36">${ac.score_total}</text>`;
      svg += `</g>`;
    });
    svg += "</svg>";
    document.getElementById("acad-stack-chart").innerHTML = svg;
  }

  // ==================== TAB 2: 3-YEAR DSE & ACADEMIC ====================
  function latestMetric3yr(s, field) {
    const d3 = s.academic.dse_3yr || {};
    for (let i = YEARS_3.length - 1; i >= 0; i--) {
      const yr = YEARS_3[i];
      if (d3[yr] && d3[yr][field] != null) return { val: d3[yr][field], yr };
    }
    return null;
  }

  function maxMetric3yr(s, field) {
    const d3 = s.academic.dse_3yr || {};
    const vals = YEARS_3.map((yr) => (d3[yr] ? d3[yr][field] : null)).filter((v) => v != null);
    return vals.length ? Math.max(...vals) : -1;
  }

  function fmtIbSeries(d3) {
    const pts = YEARS_3.filter((yr) => d3[yr] && d3[yr].ib_avg != null).map((yr) => ({ yr, v: d3[yr].ib_avg }));
    if (!pts.length) return "";
    if (pts.length === 1) return `${pts[0].yr.slice(2)}年 IB ${pts[0].v.toFixed(2)}`;
    return "IB " + pts.map((p) => p.v.toFixed(1)).join("→");
  }

  function fmtDsePct(val, note) {
    if (val == null) return "未公開";
    const nt = String(note || "");
    const numStr = Number.isInteger(val) && /(?:近|逾|約)\s*\d+%/.test(nt) ? String(val) : val.toFixed(1);
    if (/近\s*\d/.test(nt)) return `近${numStr}%`;
    if (/逾\s*\d/.test(nt)) return `逾${numStr}%`;
    if (/約\s*\d/.test(nt)) return `約${numStr}%`;
    return `${val.toFixed(1)}%`;
  }

  function renderYrPillsCell(s, field, fallbackTxt, scopeSub) {
    const d3 = s.academic.dse_3yr || {};
    const vals = YEARS_3.map((yr) => ({ yr, v: d3[yr] ? d3[yr][field] : null }));
    const hasAny = vals.some((x) => x.v != null);
    const ibStr = field === "dse_332a2" ? fmtIbSeries(d3) : "";

    if (hasAny) {
      const pills = vals
        .map(({ yr, v }) => {
          const short = YEAR_META[yr].short;
          if (v == null) {
            return `<span class="yr-pill is-na" title="${yr} 年未公開精確百分比"><span class="yr-pill-tag">${short}</span><span class="yr-pill-val">—</span></span>`;
          }
          const noteKey = field === "dse_332a2" ? "dse_332a2_note" : field === "degree_rate" ? "degree_note" : "dse_222a2_note";
          const note = d3[yr] && d3[yr][noteKey] ? d3[yr][noteKey] : "";
          const disp = fmtDsePct(v, note);
          return `<span class="yr-pill yr-${short}" title="${yr} 年：${disp}${note ? "（" + esc(note) + "）" : ""}"><span class="yr-pill-tag">${short}</span><span class="yr-pill-val">${disp}</span></span>`;
        })
        .join("");
      const subParts = [];
      if (scopeSub) subParts.push(scopeSub);
      if (ibStr) subParts.push(ibStr);
      return `<div class="yr-series">${pills}</div>${subParts.length ? `<span class="sub-caption">${esc(subParts.join(" · "))}</span>` : ""}`;
    }

    if (ibStr) {
      return `<span class="yr-ib-pill">${esc(ibStr)}</span><span class="sub-caption">${esc(fallbackTxt)}</span>`;
    }
    if (field === "dse_332a2") {
      const sub222 = YEARS_3.map((yr) => (d3[yr] && d3[yr].dse_222a2 != null ? d3[yr].dse_222a2 : null));
      if (sub222.filter((v) => v != null).length >= 2) {
        const s222 = YEARS_3.filter((yr) => d3[yr] && d3[yr].dse_222a2 != null).map((yr) => `${d3[yr].dse_222a2.toFixed(1)}%`).join("→");
        return `<span class="yr-muted-lbl">${esc(fallbackTxt)}</span><span class="sub-caption">222A2: ${esc(s222)}</span>`;
      }
    }
    return `<span class="yr-muted-lbl">${esc(fallbackTxt)}</span>`;
  }

  function renderAcademic(list) {
    renderDseMetricChart(list);
    renderDseTrendChart(list);
    renderIbAndStarsChart(list);

    const q = document.getElementById("acad-search").value.trim().toLowerCase();
    const fTier = document.getElementById("acad-filter-tier").value;
    const sortBy = document.getElementById("acad-sort").value;

    let rows = list.filter((s) => {
      if (fTier !== "all") {
        if (fTier === "未有評級") { if (s.academic.score_total != null) return false; }
        else if (!s.academic.tier.includes(fTier)) return false;
      }
      if (q) {
        const d3 = s.academic.dse_3yr || {};
        const hl3 = YEARS_3.map((yr) => (d3[yr] ? `${d3[yr].highlights || ""} ${d3[yr].dse_332a2_note || ""} ${d3[yr].degree_note || ""}` : "")).join(" ");
        const hay = `${s.sid} ${s.name} ${s.short_name} ${s.subzone} ${s.moi} ${s.track} ${(s.academic.academic_tags || []).join(" ")} ${s.academic.trend_summary || ""} ${s.academic.metrics.elite_highlights} ${s.academic.metrics.degree_rate} ${hl3}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    rows.sort((a, b) => {
      if (sortBy === "sid") return a.sid.localeCompare(b.sid);
      if (sortBy === "score_desc") return (b.academic.score_total ?? -1) - (a.academic.score_total ?? -1) || a.sid.localeCompare(b.sid);
      if (sortBy === "dse332_desc") {
        const av = latestMetric3yr(a, "dse_332a2")?.val ?? -1;
        const bv = latestMetric3yr(b, "dse_332a2")?.val ?? -1;
        return bv - av || (b.academic.score_total ?? -1) - (a.academic.score_total ?? -1);
      }
      if (sortBy === "deg_desc") {
        const av = latestMetric3yr(a, "degree_rate")?.val ?? -1;
        const bv = latestMetric3yr(b, "degree_rate")?.val ?? -1;
        return bv - av || (b.academic.score_total ?? -1) - (a.academic.score_total ?? -1);
      }
      if (sortBy === "yrs_desc") {
        return (b.academic.numeric_years_count || 0) - (a.academic.numeric_years_count || 0) || (a.academic.rank_num || 99) - (b.academic.rank_num || 99);
      }
      return (a.academic.rank_num || 99) - (b.academic.rank_num || 99) || a.sid.localeCompare(b.sid);
    });

    document.getElementById("acad-count-label").textContent = `${rows.length} 校`;

    document.getElementById("acad-table-body").innerHTML = rows
      .map((s) => {
        const ac = s.academic;
        const kn = ac.kpi_num;
        const scoreBar = ac.score_total != null
          ? `<div class="inline-bar-wrap"><div class="inline-bar-track"><div class="inline-bar-fill" style="width:${ac.score_total}%"></div></div><span class="inline-bar-val">${ac.score_total}</span></div><div style="margin-top:2px;display:flex;align-items:center;gap:4px;flex-wrap:wrap;">${confBadge(ac)}${ac.pure_dse_score != null && ac.pure_dse_score < ac.score_total ? `<span class="sub-caption" style="margin:0;">純DSE ${ac.pure_dse_score}</span>` : ""}</div>`
          : `<span class="sub-caption">資料欠奉</span><div style="margin-top:2px;">${confBadge(ac)}</div>`;
        const ny = ac.numeric_years_count || 0;
        const nyCls = ny === 3 ? "badge-ok" : ny === 2 ? "badge-tier2" : ny === 1 ? "badge-tier3" : "badge-miss";
        const acadTags = ac.academic_tags || [];
        return `<tr class="clickable-row" data-row-sid="${s.sid}">
          <td class="col-center" onclick="event.stopPropagation()"><input type="checkbox" data-compare-cb="${s.sid}" ${STATE.compareIds.includes(s.sid) ? "checked" : ""} /></td>
          <td class="col-center"><strong>${esc(ac.rank_label)}</strong><span class="sub-caption">${esc(ac.banding_ref)}</span></td>
          <td>
            <button type="button" class="school-name-btn" data-open-dossier="${s.sid}">${esc(s.sid)} ${esc(s.name)}</button>
            <span class="sub-caption">${esc(s.subzone)}｜${esc(s.moi)}</span>
          </td>
          <td class="col-center">
            <span class="badge ${fundCls(s.funding_type)}">${esc(fundGrp(s.funding_type))}</span>
            <div style="margin-top:3px;"><span class="badge ${tierCls(ac.tier)}">${esc(ac.tier.replace(/暫不列.*排名/, "未有評級"))}</span></div>
          </td>
          <td>${scoreBar}</td>
          <td>${renderYrPillsCell(s, "dse_332a2", kn.dse_332a2_lbl, "")}</td>
          <td>${renderYrPillsCell(s, "degree_rate", kn.degree_lbl, kn.degree_scope)}</td>
          <td><div class="tag-row">${acadTags.map((t) => `<span class="acad-tag-chip">${esc(t)}</span>`).join("")}</div></td>
          <td class="col-center"><span class="badge ${nyCls}" title="2024–2026 三屆中具官方精確公開試比率之屆數">${ny}/3 屆</span></td>
        </tr>`;
      })
      .join("");

    document.getElementById("dual-track-tbody").innerHTML = DATA.dual_track
      .map((d) => `<tr class="clickable-row" data-row-sid="${d.sid}">
        <td><button type="button" class="school-name-btn" data-open-dossier="${d.sid}">${esc(d.sid)} ${esc(d.name)}</button></td>
        <td>${esc(d.structure)}</td><td>${esc(d.intl_track)}</td><td>${esc(d.dse_track)}</td>
        <td>${esc(d.combined_outcomes)}</td><td>${esc(d.selection_key)}</td>
        <td class="col-center"><strong>${esc(d.overall_rank)}</strong><span class="sub-caption">純DSE ${esc(d.pure_dse_rank)}</span></td>
      </tr>`)
      .join("");
  }

  function renderDseMetricChart(list) {
    const m = STATE.dseMetric;
    const box = document.getElementById("dse-metric-chart");

    if (m === "total") {
      const items = list
        .filter((s) => s.academic.score_total != null)
        .map((s) => ({ s, val: s.academic.score_total, lbl: `${s.academic.score_total} 分` }))
        .sort((a, b) => b.val - a.val || a.s.sid.localeCompare(b.s.sid));
      if (!items.length) {
        box.innerHTML = `<p class="sub-caption" style="padding:12px;">目前篩選範圍內無已評級學校。</p>`;
        return;
      }
      const W = 1080, rowH = 26, padL = 185, padR = 135, padT = 14;
      const H = padT + items.length * rowH + 14;
      const barMax = W - padL - padR;
      let svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;min-width:680px;height:auto;display:block;">`;
      [20, 40, 60, 80, 100].forEach((v) => {
        const gx = padL + (v / 100) * barMax;
        svg += `<line x1="${gx.toFixed(1)}" y1="${padT - 2}" x2="${gx.toFixed(1)}" y2="${H - 8}" stroke="#E6ECF2" stroke-width="1" />`;
      });
      items.forEach((it, i) => {
        const y = padT + i * rowH;
        const bw = Math.max(3, (it.val / 100) * barMax);
        const col = fundGrp(it.s.funding_type) === "直資" ? "#9C7B38" : fundGrp(it.s.funding_type) === "官立" ? "#7E2231" : "#153154";
        const tip = `<strong>${esc(it.s.sid)} ${esc(it.s.name)}（${it.val}/100）</strong><div>${esc(it.s.subzone)}｜${esc(it.s.academic.tier)}（${esc(fmtRank(it.s.academic))}）</div><div style='color:#C6A45C;margin-top:2px;'>${esc(it.s.academic.trend_summary || "")}</div>`;
        svg += `<g class="svg-row-hover" style="cursor:pointer;" data-open-dossier="${it.s.sid}" data-tip="${esc(tip)}">
          <text x="${padL - 8}" y="${y + 16}" text-anchor="end" font-size="11.5" font-weight="600" fill="#0B1E36">${esc(it.s.sid)} ${esc(it.s.short_name)} (${esc(zoneShort(it.s.subzone))})</text>
          <rect x="${padL}" y="${y + 5}" width="${bw.toFixed(1)}" height="14" fill="${col}" />
          <text x="${(padL + bw + 7).toFixed(1)}" y="${y + 16}" font-size="11" font-weight="700" fill="#1E293B">${esc(it.lbl)}</text>
        </g>`;
      });
      svg += "</svg>";
      box.innerHTML = svg;
      return;
    }

    const cfg = m === "332a2"
      ? { field: "dse_332a2", noteField: "dse_332a2_note", title: "大學門檻 332A2", benchKey: "332a2", isCount: false, maxV: 100, ticks: [0, 20, 40, 60, 80, 100] }
      : m === "degree"
      ? { field: "degree_rate", noteField: "degree_note", title: "大學學士升學比率", benchKey: null, isCount: false, maxV: 100, ticks: [0, 20, 40, 60, 80, 100] }
      : m === "subj_above_hk"
      ? { field: "subj_pass_above_hk", noteField: "subj_pass_above_hk_note", title: "文憑試合格比例高於全港水平科目數量", benchKey: null, isCount: true, maxV: 20, ticks: [0, 5, 10, 15, 20] }
      : { field: "dse_222a2", noteField: "dse_222a2_note", title: "副學位門檻 222A2", benchKey: "222a2", isCount: false, maxV: 100, ticks: [0, 20, 40, 60, 80, 100] };

    const items = list
      .map((s) => {
        const d3 = s.academic.dse_3yr || {};
        const v24 = d3["2024"] ? d3["2024"][cfg.field] : null;
        const v25 = d3["2025"] ? d3["2025"][cfg.field] : null;
        const v26 = d3["2026"] ? d3["2026"][cfg.field] : null;
        const latest = latestMetric3yr(s, cfg.field);
        return { s, v24, v25, v26, latestVal: latest ? latest.val : null, maxVal: maxMetric3yr(s, cfg.field) };
      })
      .filter((x) => x.latestVal != null)
      .sort((a, b) => b.latestVal - a.latestVal || b.maxVal - a.maxVal || a.s.sid.localeCompare(b.s.sid));

    if (!items.length) {
      box.innerHTML = `<p class="sub-caption" style="padding:12px;">目前篩選範圍內，未有學校於 2024–2026 官方公開此項確切數值。</p>`;
      return;
    }

    const benchObj = cfg.benchKey && DATA.meta.hk_bench_3yr ? DATA.meta.hk_bench_3yr[cfg.benchKey] : null;
    const W = 1080, rowH = 48, padL = 178, padR = 128, padT = 38, padB = 18;
    const H = padT + items.length * rowH + padB;
    const barMax = W - padL - padR;

    let svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;min-width:680px;height:auto;display:block;">`;
    // Legend Row
    svg += `<rect x="${padL}" y="8" width="11" height="9" fill="#94A3B8" /><text x="${padL + 15}" y="16" font-size="11" font-weight="600" fill="#475569">2024 屆</text>`;
    svg += `<rect x="${padL + 74}" y="8" width="11" height="9" fill="#B58E43" /><text x="${padL + 89}" y="16" font-size="11" font-weight="600" fill="#6E5118">2025 屆</text>`;
    svg += `<rect x="${padL + 148}" y="8" width="11" height="9" fill="#153154" /><text x="${padL + 163}" y="16" font-size="11" font-weight="700" fill="#0B1E36">2026 屆（最新）</text>`;
    if (benchObj) {
      svg += `<line x1="${padL + 275}" y1="12.5" x2="${padL + 295}" y2="12.5" stroke="#7E2231" stroke-width="1.8" stroke-dasharray="4,3" />`;
      svg += `<text x="${padL + 300}" y="16" font-size="10.8" font-weight="700" fill="#7E2231">${esc(benchObj.label)}（24:${benchObj["2024"]}% → 25:${benchObj["2025"]}% → 26:${benchObj["2026"]}%）</text>`;
    } else if (cfg.isCount) {
      svg += `<text x="${padL + 275}" y="16" font-size="10.5" fill="#475569">僅計官方明文公布甲類核心＋選修 Lv2+／達標率高於全港之確切科數（不推算）</text>`;
    }

    cfg.ticks.forEach((v) => {
      const gx = padL + (v / cfg.maxV) * barMax;
      svg += `<line x1="${gx.toFixed(1)}" y1="${padT - 4}" x2="${gx.toFixed(1)}" y2="${H - padB}" stroke="#E6ECF2" stroke-width="1" />`;
      svg += `<text x="${gx.toFixed(1)}" y="${H - 4}" text-anchor="middle" font-size="10" fill="#64748B">${v}${cfg.isCount ? " 科" : "%"}</text>`;
    });

    if (benchObj) {
      const bx26 = padL + (benchObj["2026"] / cfg.maxV) * barMax;
      svg += `<line x1="${bx26.toFixed(1)}" y1="${padT - 6}" x2="${bx26.toFixed(1)}" y2="${H - padB}" stroke="#7E2231" stroke-width="1.6" stroke-dasharray="5,3" opacity="0.88" />`;
    }

    items.forEach((it, i) => {
      const y = padT + i * rowH;
      const d3 = it.s.academic.dse_3yr || {};
      const tipLines = YEARS_3.map((yr) => {
        const yObj = d3[yr] || {};
        const v = yObj[cfg.field];
        const nt = yObj[cfg.noteField] || "";
        const disp = v != null ? (cfg.isCount ? `${v} 科` : fmtDsePct(v, nt)) : "未公開";
        return `<div><b>${yr} 年：</b>${disp}${nt && nt !== "未公開" && nt !== "未公開確切科數" ? `（${esc(nt)}）` : ""}</div>`;
      }).join("");
      const tip = `<strong>${esc(it.s.sid)} ${esc(it.s.name)}｜${esc(cfg.title)}</strong>${tipLines}<div style='color:#C6A45C;margin-top:3px;'>${esc(it.s.academic.trend_summary || "")}</div>`;

      svg += `<g class="svg-row-hover" style="cursor:pointer;" data-open-dossier="${it.s.sid}" data-tip="${esc(tip)}">`;
      if (i > 0) svg += `<line x1="8" y1="${y}" x2="${W - 8}" y2="${y}" stroke="#EEF2F6" stroke-width="1" />`;
      svg += `<text x="${padL - 10}" y="${y + 19}" text-anchor="end" font-size="11.5" font-weight="700" fill="#0B1E36">${esc(it.s.sid)} ${esc(it.s.short_name)}</text>`;
      svg += `<text x="${padL - 10}" y="${y + 33}" text-anchor="end" font-size="9.5" fill="#64748B">${esc(zoneShort(it.s.subzone))} · ${esc(fundGrp(it.s.funding_type))}</text>`;

      const vals = [
        { yr: "2024", v: it.v24, yOff: 5 },
        { yr: "2025", v: it.v25, yOff: 19 },
        { yr: "2026", v: it.v26, yOff: 33 },
      ];
      vals.forEach(({ yr, v, yOff }) => {
        const ym = YEAR_META[yr];
        const nt = d3[yr] ? d3[yr][cfg.noteField] : "";
        svg += `<rect x="${padL}" y="${y + yOff}" width="${barMax}" height="9" fill="#F4F6F9" />`;
        if (v != null) {
          const bw = Math.max(3, (Math.min(v, cfg.maxV) / cfg.maxV) * barMax);
          const lblVal = cfg.isCount ? `${v} 科` : fmtDsePct(v, nt);
          svg += `<rect x="${padL}" y="${y + yOff}" width="${bw.toFixed(1)}" height="9" fill="${ym.col}" />`;
          svg += `<text x="${(padL + bw + 6).toFixed(1)}" y="${y + yOff + 8}" font-size="9.6" font-weight="${yr === "2026" ? "700" : "600"}" fill="${ym.txt}" paint-order="stroke" stroke="#FFFFFF" stroke-width="4" stroke-linejoin="round">${ym.short}: ${lblVal}</text>`;
        } else {
          svg += `<text x="${padL + 6}" y="${y + yOff + 7.5}" font-size="8.6" fill="#94A3B8">${ym.short}: 未公開</text>`;
        }
      });
      svg += `</g>`;
    });
    svg += "</svg>";
    box.innerHTML = svg;
  }

  function renderDseTrendChart(list) {
    const m = STATE.dseTrendMetric;
    const box = document.getElementById("dse-trend-chart");
    const cfg = m === "332a2"
      ? { field: "dse_332a2", noteField: "dse_332a2_note", benchKey: "332a2", label: "332A2 達標率" }
      : m === "degree"
      ? { field: "degree_rate", noteField: "degree_note", benchKey: null, label: "大學學士升學率" }
      : { field: "dse_222a2", noteField: "dse_222a2_note", benchKey: "222a2", label: "222A2 達標率" };

    const palette = ["#0B1E36", "#9C7B38", "#0D533B", "#2B6CB0", "#6B46C1", "#B45309", "#0F766E", "#475569"];
    const series = [];
    list.forEach((s) => {
      const d3 = s.academic.dse_3yr || {};
      const pts = [];
      YEARS_3.forEach((yr, idx) => {
        if (d3[yr] && d3[yr][cfg.field] != null) {
          pts.push({ idx, yr, val: d3[yr][cfg.field], note: d3[yr][cfg.noteField] || "" });
        }
      });
      if (pts.length >= 2) series.push({ s, pts });
    });
    series.sort((a, b) => b.pts[b.pts.length - 1].val - a.pts[a.pts.length - 1].val || a.s.sid.localeCompare(b.s.sid));

    const W = 540, H = 286, pad = { l: 42, r: 156, t: 22, b: 30 };
    const plotW = W - pad.l - pad.r;
    const plotH = H - pad.t - pad.b;
    const xs = [pad.l + 16, pad.l + plotW / 2, pad.l + plotW - 16];
    const sy = (v) => pad.t + plotH - (Math.max(0, Math.min(100, v)) / 100) * plotH;

    if (!series.length) {
      box.innerHTML = `<p class="sub-caption" style="padding:20px 6px;">目前篩選範圍內，未有學校公開 ≥2 屆「${esc(cfg.label)}」精確數值（請切換上方範圍或指標）。</p>`;
      return;
    }

    let svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;">`;
    [0, 20, 40, 60, 80, 100].forEach((v) => {
      const gy = sy(v);
      svg += `<line x1="${pad.l}" y1="${gy.toFixed(1)}" x2="${xs[2] + 6}" y2="${gy.toFixed(1)}" stroke="${v === 0 ? "#334155" : "#E6ECF2"}" stroke-width="${v === 0 ? 1.2 : 1}" />`;
      svg += `<text x="${pad.l - 7}" y="${(gy + 3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="#64748B">${v}%</text>`;
    });
    YEARS_3.forEach((yr, idx) => {
      svg += `<line x1="${xs[idx].toFixed(1)}" y1="${pad.t}" x2="${xs[idx].toFixed(1)}" y2="${H - pad.b}" stroke="#F1F5F9" stroke-width="1" />`;
      svg += `<text x="${xs[idx].toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">${yr} 屆</text>`;
    });

    const rightLabels = [];
    const benchObj = cfg.benchKey && DATA.meta.hk_bench_3yr ? DATA.meta.hk_bench_3yr[cfg.benchKey] : null;
    if (benchObj) {
      const bPts = YEARS_3.map((yr, idx) => ({ x: xs[idx], y: sy(benchObj[yr]), v: benchObj[yr] }));
      const pathD = bPts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
      svg += `<path d="${pathD}" fill="none" stroke="#7E2231" stroke-width="1.8" stroke-dasharray="5,3" />`;
      bPts.forEach((p) => {
        svg += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="2.8" fill="#7E2231" />`;
      });
      rightLabels.push({
        rawY: bPts[2].y, lastX: bPts[2].x, lastY: bPts[2].y,
        text: `全港基準 ${benchObj["2026"]}%`, color: "#7E2231", bold: true, sid: null,
      });
    }

    series.forEach((ser, si) => {
      const col = palette[si % palette.length];
      const tipLines = ser.pts.map((p) => `<div><b>${p.yr} 年：</b>${fmtDsePct(p.val, p.note)}${p.note ? `（${esc(p.note)}）` : ""}</div>`).join("");
      const tip = `<strong>${esc(ser.s.sid)} ${esc(ser.s.name)}｜${esc(cfg.label)}</strong>${tipLines}`;
      svg += `<g class="svg-row-hover" style="cursor:pointer;" data-open-dossier="${ser.s.sid}" data-tip="${esc(tip)}">`;
      for (let k = 0; k < ser.pts.length - 1; k++) {
        const p1 = ser.pts[k], p2 = ser.pts[k + 1];
        const isGap = p2.idx - p1.idx > 1;
        svg += `<line x1="${xs[p1.idx].toFixed(1)}" y1="${sy(p1.val).toFixed(1)}" x2="${xs[p2.idx].toFixed(1)}" y2="${sy(p2.val).toFixed(1)}" stroke="${col}" stroke-width="2.2" ${isGap ? 'stroke-dasharray="4,3"' : ""} />`;
      }
      ser.pts.forEach((p) => {
        svg += `<circle cx="${xs[p.idx].toFixed(1)}" cy="${sy(p.val).toFixed(1)}" r="4.2" fill="${col}" stroke="#FFFFFF" stroke-width="1.4" />`;
      });
      svg += `</g>`;
      const last = ser.pts[ser.pts.length - 1];
      const yrTag = last.yr === "2026" ? "" : `(${last.yr.slice(2)})`;
      rightLabels.push({
        rawY: sy(last.val), lastX: xs[last.idx], lastY: sy(last.val),
        text: `${ser.s.short_name} ${fmtDsePct(last.val, last.note)}${yrTag}`, color: col, bold: false, sid: ser.s.sid, tip,
      });
    });

    // Collision-free vertical label spacing
    rightLabels.sort((a, b) => a.rawY - b.rawY);
    const minGap = 15;
    const minY = pad.t + 6, maxY = H - pad.b - 2;
    rightLabels.forEach((lb, idx) => {
      lb.y = Math.max(minY, Math.min(maxY, lb.rawY));
      if (idx > 0 && lb.y - rightLabels[idx - 1].y < minGap) {
        lb.y = rightLabels[idx - 1].y + minGap;
      }
    });
    for (let i = rightLabels.length - 1; i >= 0; i--) {
      if (rightLabels[i].y > maxY) rightLabels[i].y = maxY;
      if (i > 0 && rightLabels[i].y - rightLabels[i - 1].y < minGap) {
        rightLabels[i - 1].y = rightLabels[i].y - minGap;
      }
    }

    const lblX = xs[2] + 14;
    rightLabels.forEach((lb) => {
      const needGuide = lb.lastX < xs[2] - 2 || Math.abs(lb.y - lb.lastY) > 3;
      if (needGuide) {
        svg += `<line x1="${(lb.lastX + 4).toFixed(1)}" y1="${lb.lastY.toFixed(1)}" x2="${(lblX - 3).toFixed(1)}" y2="${lb.y.toFixed(1)}" stroke="${lb.color}" stroke-width="0.9" stroke-dasharray="2,2" opacity="0.55" />`;
      }
      const attrs = lb.sid ? ` style="cursor:pointer;" data-open-dossier="${lb.sid}" data-tip="${esc(lb.tip)}"` : "";
      svg += `<text x="${lblX.toFixed(1)}" y="${(lb.y + 3.5).toFixed(1)}" font-size="10.2" font-weight="${lb.bold ? "700" : "600"}" fill="${lb.color}"${attrs}>${esc(lb.text)}</text>`;
    });

    svg += "</svg>";
    box.innerHTML = svg;
  }

  function renderIbAndStarsChart(list) {
    const box = document.getElementById("dse-ib-chart");
    const strip = document.getElementById("dse-star-strip");
    const scopedSet = new Set(list.map((s) => s.sid));
    const ibBench = DATA.meta.hk_bench_3yr ? DATA.meta.hk_bench_3yr.ib_global : { "2024": 30.32, "2025": 30.58, "2026": 30.8 };

    const ibIds = [
      { sid: "21", col: "#0B1E36" },
      { sid: "23", col: "#9C7B38" },
      { sid: "24", col: "#0D533B" },
    ];
    const activeIb = ibIds.filter((x) => scopedSet.has(x.sid)).map((x) => ({ ...x, s: SCHOOL_MAP[x.sid] }));

    const W = 540, H = 204, pad = { l: 42, r: 156, t: 20, b: 28 };
    const plotW = W - pad.l - pad.r;
    const plotH = H - pad.t - pad.b;
    const xs = [pad.l + 16, pad.l + plotW / 2, pad.l + plotW - 16];
    const yMin = 28, yMax = 43;
    const sy = (v) => pad.t + plotH - ((Math.max(yMin, Math.min(yMax, v)) - yMin) / (yMax - yMin)) * plotH;

    let svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;">`;
    [30, 34, 38, 42].forEach((v) => {
      const gy = sy(v);
      svg += `<line x1="${pad.l}" y1="${gy.toFixed(1)}" x2="${xs[2] + 6}" y2="${gy.toFixed(1)}" stroke="#E6ECF2" stroke-width="1" />`;
      svg += `<text x="${pad.l - 7}" y="${(gy + 3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="#64748B">${v}</text>`;
    });
    svg += `<line x1="${pad.l}" y1="${H - pad.b}" x2="${xs[2] + 6}" y2="${H - pad.b}" stroke="#334155" stroke-width="1.2" />`;
    YEARS_3.forEach((yr, idx) => {
      svg += `<text x="${xs[idx].toFixed(1)}" y="${H - 9}" text-anchor="middle" font-size="11" font-weight="700" fill="#334155">${yr} 屆</text>`;
    });

    const rightLabels = [];
    // Global IBDP line
    const gPts = YEARS_3.map((yr, idx) => ({ x: xs[idx], y: sy(ibBench[yr]), v: ibBench[yr] }));
    svg += `<path d="${gPts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}" fill="none" stroke="#7E2231" stroke-width="1.7" stroke-dasharray="5,3" />`;
    gPts.forEach((p) => { svg += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="2.6" fill="#7E2231" />`; });
    rightLabels.push({ rawY: gPts[2].y, lastX: gPts[2].x, lastY: gPts[2].y, text: `全球均分 ${ibBench["2026"].toFixed(2)}`, color: "#7E2231", bold: true, sid: null });

    const drawPool = activeIb.length ? activeIb : ibIds.map((x) => ({ ...x, s: SCHOOL_MAP[x.sid], muted: true }));
    drawPool.forEach(({ s, col, muted }) => {
      const d3 = s.academic.dse_3yr || {};
      const pts = YEARS_3.map((yr, idx) => (d3[yr] && d3[yr].ib_avg != null ? { idx, yr, val: d3[yr].ib_avg } : null)).filter(Boolean);
      if (!pts.length) return;
      const tipLines = pts.map((p) => `<div><b>${p.yr} 年 IBDP 均分：</b>${p.val.toFixed(2)} / 45</div>`).join("");
      const tip = `<strong>${esc(s.sid)} ${esc(s.name)}｜IBDP 均分</strong>${tipLines}<div style='color:#C6A45C;margin-top:2px;'>${esc(s.academic.trend_summary || "")}</div>`;
      const op = muted ? ' opacity="0.32"' : "";
      svg += `<g class="svg-row-hover" style="cursor:pointer;" data-open-dossier="${s.sid}" data-tip="${esc(tip)}"${op}>`;
      for (let k = 0; k < pts.length - 1; k++) {
        svg += `<line x1="${xs[pts[k].idx].toFixed(1)}" y1="${sy(pts[k].val).toFixed(1)}" x2="${xs[pts[k + 1].idx].toFixed(1)}" y2="${sy(pts[k + 1].val).toFixed(1)}" stroke="${col}" stroke-width="2.4" />`;
      }
      pts.forEach((p) => {
        svg += `<circle cx="${xs[p.idx].toFixed(1)}" cy="${sy(p.val).toFixed(1)}" r="4.5" fill="${col}" stroke="#FFFFFF" stroke-width="1.5" />`;
      });
      svg += `</g>`;
      const last = pts[pts.length - 1];
      const suf = last.yr === "2026" ? "" : `(${last.yr.slice(2)})`;
      rightLabels.push({
        rawY: sy(last.val), lastX: xs[last.idx], lastY: sy(last.val),
        text: `${s.short_name} ${last.val.toFixed(2)}${suf}`, color: col, bold: !muted, sid: s.sid, tip, muted,
      });
    });

    rightLabels.sort((a, b) => a.rawY - b.rawY);
    const minGap = 16, minY = pad.t + 6, maxY = H - pad.b - 2;
    rightLabels.forEach((lb, idx) => {
      lb.y = Math.max(minY, Math.min(maxY, lb.rawY));
      if (idx > 0 && lb.y - rightLabels[idx - 1].y < minGap) lb.y = rightLabels[idx - 1].y + minGap;
    });
    for (let i = rightLabels.length - 1; i >= 0; i--) {
      if (rightLabels[i].y > maxY) rightLabels[i].y = maxY;
      if (i > 0 && rightLabels[i].y - rightLabels[i - 1].y < minGap) rightLabels[i - 1].y = rightLabels[i].y - minGap;
    }

    const lblX = xs[2] + 14;
    rightLabels.forEach((lb) => {
      if (lb.lastX < xs[2] - 2 || Math.abs(lb.y - lb.lastY) > 3) {
        svg += `<line x1="${(lb.lastX + 4).toFixed(1)}" y1="${lb.lastY.toFixed(1)}" x2="${(lblX - 3).toFixed(1)}" y2="${lb.y.toFixed(1)}" stroke="${lb.color}" stroke-width="0.9" stroke-dasharray="2,2" opacity="${lb.muted ? 0.25 : 0.6}" />`;
      }
      const attrs = lb.sid ? ` style="cursor:pointer;" data-open-dossier="${lb.sid}" data-tip="${esc(lb.tip)}"` : "";
      svg += `<text x="${lblX.toFixed(1)}" y="${(lb.y + 3.5).toFixed(1)}" font-size="10.4" font-weight="${lb.bold ? "700" : "600"}" fill="${lb.color}" opacity="${lb.muted ? 0.45 : 1}"${attrs}>${esc(lb.text)}</text>`;
    });
    svg += "</svg>";
    box.innerHTML = svg;

    // 2 Compact Star-Breakthrough Cards (DSE 5**/5* & Lv5+ 3-year leaps)
    const stars = [
      {
        sid: "20", name: "20 羅氏基金（直資）", kicker: "DSE 5**/5* 連升",
        val: "75 → 107 → 111", sub: "2026 誕創校首位 7 科 5** 超級狀元",
      },
      {
        sid: "01", name: "01 將軍澳官立（官立）", kicker: "DSE Lv5+ 躍升",
        val: "70 → 67 → 117", sub: "2026 按年 +75%，首度公開 332A22 70.0%",
      },
    ];
    strip.innerHTML = stars
      .map((st) => `<button type="button" class="star-hl-card ${scopedSet.has(st.sid) ? "" : "is-dim"}" data-open-dossier="${st.sid}">
        <div class="star-hl-head"><span class="star-hl-name">${esc(st.name)}</span><span class="star-hl-kicker">${esc(st.kicker)}</span></div>
        <div class="star-hl-val">${esc(st.val)}</div>
        <div class="star-hl-sub">${esc(st.sub)}</div>
      </button>`)
      .join("");
  }

  // ==================== TAB 3: ECA HEATMAP & DOMAINS ====================
  function renderECA(list) {
    const W = 1040, H = 98;
    const colW = W / 6;
    let svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;border:1px solid #D5DCE6;background:#FCFDFE;">`;
    DOMAINS.forEach((d, i) => {
      const c5 = list.filter((s) => s.eca.domain_ratings[d.key] >= 9.0).length;
      const c4 = list.filter((s) => s.eca.domain_ratings[d.key] >= 8.0 && s.eca.domain_ratings[d.key] < 9.0).length;
      const avg = list.length ? (list.reduce((a, s) => a + s.eca.domain_ratings[d.key], 0) / list.length).toFixed(2) : "0";
      const x = i * colW;
      const isAct = STATE.ecaDomain === d.key;
      svg += `<g class="svg-row-hover" style="cursor:pointer;" data-pick-domain="${d.key}">`;
      svg += `<rect x="${x + 4}" y="6" width="${colW - 8}" height="${H - 12}" fill="${isAct ? "#EDF3FA" : "#FFFFFF"}" stroke="${isAct ? "#0B1E36" : "#D5DCE6"}" stroke-width="${isAct ? 1.6 : 1}" />`;
      svg += `<text x="${x + colW / 2}" y="25" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0B1E36">${esc(d.short)}</text>`;
      svg += `<text x="${x + colW / 2}" y="46" text-anchor="middle" font-size="16" font-weight="700" fill="#0D533B">${c5} 校達 9+ 分</text>`;
      svg += `<text x="${x + colW / 2}" y="64" text-anchor="middle" font-size="10.5" fill="#475569">8–8.5分 ${c4} 校｜均 ${avg}/10</text>`;
      const bw = Math.min(1, c5 / Math.max(1, list.length)) * (colW - 28);
      svg += `<rect x="${x + 14}" y="74" width="${colW - 28}" height="6" fill="#E6ECF2" />`;
      svg += `<rect x="${x + 14}" y="74" width="${bw.toFixed(1)}" height="6" fill="#0D533B" />`;
      svg += `</g>`;
    });
    svg += "</svg>";
    document.getElementById("eca-summary-chart").innerHTML = svg;

    const q = document.getElementById("eca-search").value.trim().toLowerCase();
    const filtered = list.filter((s) => {
      if (!q) return true;
      const awTxt = (s.eca.latest_awards_2627 || []).map((a) => a.title).join(" ");
      const hay = `${s.sid} ${s.name} ${s.tagline} ${s.tags.join(" ")} ${Object.values(s.eca.six_domains).join(" ")} ${awTxt}`.toLowerCase();
      return hay.includes(q);
    });

    const area = document.getElementById("eca-content-area");
    if (STATE.ecaDomain === "matrix") {
      const sorted = [...filtered].sort((a, b) => b.eca.domain_total - a.eca.domain_total || b.eca.rating_delta - a.eca.rating_delta || a.sid.localeCompare(b.sid));
      area.innerHTML = `
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th class="col-center" style="width:40px;">比較</th>
                <th style="min-width:165px;">學校名稱·社區</th>
                <th class="col-center" style="width:56px;">體育</th>
                <th class="col-center" style="width:56px;">音藝</th>
                <th class="col-center" style="width:58px;">STEAM</th>
                <th class="col-center" style="width:56px;">語文</th>
                <th class="col-center" style="width:56px;">領袖</th>
                <th class="col-center" style="width:56px;">交流</th>
                <th style="width:118px;">六域總分 (60)</th>
                <th class="col-center" style="width:82px;">普及受惠</th>
                <th style="min-width:190px;">核心特色標籤</th>
              </tr>
            </thead>
            <tbody>
              ${sorted.map((s) => {
                const r = s.eca.domain_ratings;
                const am = adjMapOf(s);
                const brTip = `<strong>${esc(s.short_name)}｜全校普及受惠度 ${s.eca.breadth_score}/100</strong><div>${esc((s.eca.breadth_programs || []).join(" · ") || "常規校本普及")}</div>`;
                const brCls = s.eca.breadth_score >= 76 ? "badge-ok" : s.eca.breadth_score >= 58 ? "badge-tier2" : "badge-tier3";
                return `<tr class="clickable-row" data-row-sid="${s.sid}">
                  <td class="col-center" onclick="event.stopPropagation()"><input type="checkbox" data-compare-cb="${s.sid}" ${STATE.compareIds.includes(s.sid) ? "checked" : ""} /></td>
                  <td>
                    <button type="button" class="school-name-btn" data-open-dossier="${s.sid}">${esc(s.sid)} ${esc(s.name)}</button>
                    <span class="sub-caption">${esc(s.subzone)}｜${esc(fundGrp(s.funding_type))}</span>
                  </td>
                  <td class="col-center">${ratingChipAdj(r.sports, am.sports)}</td>
                  <td class="col-center">${ratingChipAdj(r.arts, am.arts)}</td>
                  <td class="col-center">${ratingChipAdj(r.steam, am.steam)}</td>
                  <td class="col-center">${ratingChipAdj(r.language_culture, am.language_culture)}</td>
                  <td class="col-center">${ratingChipAdj(r.leadership_service, am.leadership_service)}</td>
                  <td class="col-center">${ratingChipAdj(r.exchanges, am.exchanges)}</td>
                  <td><div class="inline-bar-wrap"><div class="inline-bar-track"><div class="inline-bar-fill" style="width:${(s.eca.domain_total / 60) * 100}%"></div></div><span class="inline-bar-val">${fmtSc(s.eca.domain_total)}</span>${deltaBadge(s.eca.rating_delta)}</div></td>
                  <td class="col-center" data-tip="${esc(brTip)}"><span class="badge ${brCls}">${s.eca.breadth_score}</span></td>
                  <td><div class="tag-row">${s.tags.map((t) => `<span class="tag-chip">${esc(t)}</span>`).join("")}</div></td>
                </tr>`;
              }).join("")}
            </tbody>
          </table>
        </div>
      `;
    } else {
      const dom = DOMAINS.find((d) => d.key === STATE.ecaDomain);
      const sorted = [...filtered].sort((a, b) => b.eca.domain_ratings[dom.key] - a.eca.domain_ratings[dom.key] || b.eca.domain_total - a.eca.domain_total || a.sid.localeCompare(b.sid));
      area.innerHTML = `<div class="compact-school-list">
        ${sorted.map((s) => {
          const sc = s.eca.domain_ratings[dom.key];
          const adj = adjMapOf(s)[dom.key];
          const domAw = (s.eca.latest_awards_2627 || []).filter((a) => a.domain === dom.key);
          return `<div class="compact-row-card ${sc >= 9.0 ? "tier-5" : ""}">
            <div class="compact-row-top">
              <div class="compact-row-left">
                ${ratingChipAdj(sc, adj)}
                <button type="button" class="school-name-btn" data-open-dossier="${s.sid}">${esc(s.sid)} ${esc(s.name)}</button>
                <span class="badge ${fundCls(s.funding_type)}">${esc(fundGrp(s.funding_type))}</span>
                <span class="sub-caption" style="display:inline;">${esc(s.subzone)}｜${esc(s.tagline)}</span>
              </div>
              <div class="compact-row-right">
                <div class="tag-row">${s.tags.slice(0, 3).map((t) => `<span class="tag-chip">${esc(t)}</span>`).join("")}</div>
                <button type="button" class="btn btn-secondary btn-sm" data-open-dossier="${s.sid}">檢視詳情</button>
              </div>
            </div>
            <details class="inline-details">
              <summary>展開「${esc(dom.label)}」實證文字${domAw.length ? `（含 ${domAw.length} 項 26–27 最新實績）` : ""}</summary>
              <div class="inline-details-body">
                ${adj ? `<div class="adj-callout"><strong>2026–27 評分覆核上調（${adj.old} → ${adj.new}）：</strong>${esc(adj.reason)}</div>` : ""}
                <div>${esc(s.eca.six_domains[dom.textKey])}</div>
                ${domAw.length ? `<ul class="award-feed-list" style="margin-top:8px;">${domAw.map((a) => `<li class="award-feed-item ${adj ? "is-adj-hit" : ""}"><span class="aw-date">${esc(a.date)}</span><span class="aw-text">${esc(a.title)}</span><a class="aw-src-link" href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">${esc(a.source_type)} ↗</a></li>`).join("")}</ul>` : ""}
              </div>
            </details>
          </div>`;
        }).join("")}
      </div>`;
    }

    renderRecalChart(list);
    renderAwards2627Chart(list);
    renderAwards2627Feed(list);
  }

  // NEW Chart 8A: 2026-2027 Recalibrated Schools Before-vs-After Stacked Bar Chart
  function renderRecalChart(list) {
    const items = list
      .filter((s) => s.eca.rating_delta > 0)
      .sort((a, b) => b.eca.rating_delta - a.eca.rating_delta || b.eca.domain_total - a.eca.domain_total || a.sid.localeCompare(b.sid));

    const el = document.getElementById("eca-recal-chart");
    if (!items.length) {
      el.innerHTML = `<p class="sub-caption" style="padding:14px 4px;">目前篩選範圍內，所有學校均維持 25–26 官方報告基準評分（毋須上調）。</p>`;
      return;
    }

    const W = 620, padL = 132, padR = 202, padT = 26, rowH = 30;
    const H = padT + items.length * rowH + 10;
    const barMax = W - padL - padR;

    let svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;min-width:440px;height:auto;display:block;">`;
    // Legend
    svg += `<rect x="${padL}" y="6" width="11" height="9" fill="#94A3B8" /><text x="${padL + 15}" y="14" font-size="10.5" fill="#475569">25–26 報告基準</text>`;
    svg += `<rect x="${padL + 110}" y="6" width="11" height="9" fill="#0D533B" /><text x="${padL + 125}" y="14" font-size="10.5" font-weight="600" fill="#0D533B">26–27 實績覆核上調 (+Δ)</text>`;

    [20, 40, 60].forEach((v) => {
      const gx = padL + (v / 60) * barMax;
      svg += `<line x1="${gx.toFixed(1)}" y1="${padT - 2}" x2="${gx.toFixed(1)}" y2="${H - 6}" stroke="#E6ECF2" stroke-width="1" />`;
    });

    items.forEach((s, i) => {
      const y = padT + i * rowH;
      const base = s.eca.domain_total_base;
      const delta = s.eca.rating_delta;
      const tot = s.eca.domain_total;
      const wBase = (base / 60) * barMax;
      const wDelta = (delta / 60) * barMax;
      const adjs = s.eca.rating_adjustments || [];
      const domTags = adjs.map((a) => (DOMAIN_MAP[a.domain] ? DOMAIN_MAP[a.domain].tiny : a.domain)).join("·");
      const tipLines = adjs.map((a) => `<div>• <b>${esc(DOMAIN_MAP[a.domain]?.short || a.domain)} ${a.old}→${a.new}</b>：${esc(a.reason)}</div>`).join("");
      const tip = `<strong>${esc(s.sid)} ${esc(s.name)}（${base} → ${tot} / +${delta}）</strong>${tipLines}`;

      svg += `<g class="svg-row-hover" style="cursor:pointer;" data-open-dossier="${s.sid}" data-tip="${esc(tip)}">
        <text x="${padL - 8}" y="${y + 18}" text-anchor="end" font-size="11.5" font-weight="600" fill="#0B1E36">${esc(s.sid)} ${esc(s.short_name)}</text>
        <rect x="${padL}" y="${y + 7}" width="${barMax}" height="15" fill="#F1F5F9" />
        <rect x="${padL}" y="${y + 7}" width="${wBase.toFixed(1)}" height="15" fill="#94A3B8" />
        <rect x="${(padL + wBase).toFixed(1)}" y="${y + 7}" width="${Math.max(4, wDelta).toFixed(1)}" height="15" fill="#0D533B" />
        <text x="${(padL + wBase + Math.max(4, wDelta) + 7).toFixed(1)}" y="${y + 18}" font-size="10.5" font-weight="700" fill="#0D533B">${base}→${tot} (+${delta})</text>
        <text x="${(padL + wBase + Math.max(4, wDelta) + 86).toFixed(1)}" y="${y + 18}" font-size="10" font-weight="600" fill="#475569">${esc(domTags)}</text>
      </g>`;
    });
    svg += "</svg>";
    el.innerHTML = svg;
  }

  // NEW Chart 8B: 2026-2027 Verified Website/Social Awards by 6 Domains
  function renderAwards2627Chart(list) {
    const curDom = document.getElementById("aw2627-filter-domain").value;
    const rows = DOMAINS.map((d) => {
      let awCount = 0, schoolHits = 0, adjHits = 0;
      list.forEach((s) => {
        const hit = (s.eca.latest_awards_2627 || []).filter((a) => a.domain === d.key).length;
        if (hit > 0) { awCount += hit; schoolHits += 1; }
        if ((s.eca.rating_adjustments || []).some((a) => a.domain === d.key)) adjHits += 1;
      });
      return { d, awCount, schoolHits, adjHits };
    });
    const maxCnt = Math.max(...rows.map((r) => r.awCount), 1);
    const W = 540, padL = 88, padR = 148, padT = 16, rowH = 42;
    const H = padT + rows.length * rowH + 14;
    const barMax = W - padL - padR;

    let svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;">`;
    rows.forEach((row, i) => {
      const y = padT + i * rowH;
      const bw = Math.max(4, (row.awCount / maxCnt) * barMax);
      const isAct = curDom === row.d.key;
      const col = isAct ? "#0D533B" : "#153154";
      const tip = `<strong>${esc(row.d.label)}</strong><div>26–27 核實實績：<b>${row.awCount} 項</b>（涵蓋 ${row.schoolHits} 所學校）</div><div>促成該範疇上調：<b>${row.adjHits} 校</b>｜按此即時展開並篩選</div>`;
      svg += `<g class="svg-row-hover" style="cursor:pointer;" data-pick-aw-domain="${row.d.key}" data-tip="${esc(tip)}">
        <text x="${padL - 8}" y="${y + 21}" text-anchor="end" font-size="11.5" font-weight="${isAct ? "700" : "600"}" fill="${isAct ? "#0D533B" : "#0B1E36"}">${esc(row.d.short)}</text>
        <rect x="${padL}" y="${y + 8}" width="${barMax}" height="18" fill="#EEF2F6" />
        <rect x="${padL}" y="${y + 8}" width="${bw.toFixed(1)}" height="18" fill="${col}" />
        <text x="${(padL + bw + 8).toFixed(1)}" y="${y + 21}" font-size="11" font-weight="700" fill="${col}">${row.awCount} 項</text>
        <text x="${(padL + bw + 48).toFixed(1)}" y="${y + 21}" font-size="10" fill="${row.adjHits > 0 ? "#0D533B" : "#64748B"}">${row.adjHits > 0 ? `${row.adjHits}校上調` : `${row.schoolHits}校`}</text>
      </g>`;
    });
    svg += "</svg>";
    document.getElementById("eca-awards2627-chart").innerHTML = svg;
  }

  // NEW Collapsible 2026-2027 Verified Latest News & Recalibration Ledger
  function renderAwards2627Feed(list) {
    const totalAw = list.reduce((a, s) => a + (s.eca.latest_awards_2627 || []).length, 0);
    const upSchools = list.filter((s) => s.eca.rating_delta > 0).length;
    document.getElementById("awards2627-acc-badge").textContent = `${totalAw} 項核實實績 · ${upSchools} 校上調`;

    const q = document.getElementById("aw2627-search").value.trim().toLowerCase();
    const fDom = document.getElementById("aw2627-filter-domain").value;
    const fMode = document.getElementById("aw2627-filter-mode").value;

    const matched = [];
    let matchedAwardTotal = 0;

    list.forEach((s) => {
      if (fMode === "upgraded" && s.eca.rating_delta <= 0) return;
      const schoolHit = q && `${s.sid} ${s.name} ${s.short_name} ${s.subzone}`.toLowerCase().includes(q);
      const aws = (s.eca.latest_awards_2627 || []).filter((a) => {
        if (fDom !== "all" && a.domain !== fDom) return false;
        if (q && !schoolHit && !`${a.title} ${a.source_type} ${a.date}`.toLowerCase().includes(q)) return false;
        return true;
      });
      if (aws.length > 0) {
        matched.push({ s, aws });
        matchedAwardTotal += aws.length;
      }
    });

    matched.sort((a, b) => b.s.eca.rating_delta - a.s.eca.rating_delta || b.aws.length - a.aws.length || a.s.sid.localeCompare(b.s.sid));
    document.getElementById("aw2627-count-label").textContent = `${matched.length} 校 · ${matchedAwardTotal} 項`;

    const box = document.getElementById("aw2627-list");
    if (!matched.length) {
      box.innerHTML = `<p class="sub-caption" style="padding:10px;">目前篩選條件下無符合之 2026–2027 實績紀錄。</p>`;
      return;
    }

    box.innerHTML = matched
      .map(({ s, aws }) => {
        const adjs = s.eca.rating_adjustments || [];
        const adjSet = new Set(adjs.map((a) => a.domain));
        const socials = (s.eca.social_links || [])
          .map((lk) => `<a href="${esc(lk.url)}" target="_blank" rel="noopener noreferrer">${esc(lk.platform)} ↗</a>`)
          .join("");
        return `<div class="compact-row-card ${s.eca.rating_delta > 0 ? "tier-5" : ""}">
          <div class="compact-row-top">
            <div class="compact-row-left">
              <button type="button" class="school-name-btn" data-open-dossier="${s.sid}">${esc(s.sid)} ${esc(s.name)}</button>
              <span class="badge ${fundCls(s.funding_type)}">${esc(fundGrp(s.funding_type))}</span>
              <span class="sub-caption" style="display:inline;">${esc(s.subzone)} · 課外 <strong>${fmtSc(s.eca.domain_total)}/60</strong>${deltaBadge(s.eca.rating_delta)}</span>
            </div>
            <div class="compact-row-right">
              ${socials ? `<span class="social-inline">${socials}</span>` : ""}
              <button type="button" class="btn btn-secondary btn-sm" data-open-dossier="${s.sid}">單校詳情</button>
            </div>
          </div>
          ${adjs.length ? `<div class="adj-callout" style="margin-top:8px;">${adjs.map((a) => `<div><strong>${esc(DOMAIN_MAP[a.domain]?.short || a.domain)} ${a.old}→${a.new}：</strong>${esc(a.reason)}</div>`).join("")}</div>` : ""}
          <ul class="award-feed-list">
            ${aws.map((a) => `<li class="award-feed-item ${adjSet.has(a.domain) ? "is-adj-hit" : ""}">
              <span class="aw-date">${esc(a.date)}</span>
              <span class="badge badge-tier3" style="flex-shrink:0;">${esc(DOMAIN_MAP[a.domain]?.tiny || a.domain)}</span>
              <span class="aw-text">${esc(a.title)}</span>
              <a class="aw-src-link" href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">${esc(a.source_type)} ↗</a>
            </li>`).join("")}
          </ul>
        </div>`;
      })
      .join("");
  }

  // ==================== TAB 4: FINANCE CHARTS ====================
  function renderFinance(list) {
    renderFinanceMainChart(list);
    renderFinanceMixChart(list);
    renderEslasgChart(list);
    renderFinanceTable(list);
  }

  function renderFinanceMainChart(list) {
    const mode = STATE.finMode;
    let items = list.map((s) => {
      const f = s.finance;
      const yoy = f.actual_2526_total && f.budget_2627_total ? ((f.budget_2627_total - f.actual_2526_total) / f.actual_2526_total) * 100 : null;
      return { s, a25: f.actual_2526_total, b26: f.budget_2627_total, yoy };
    });
    if (mode === "budget2627") items = items.filter((x) => x.b26 != null).sort((a, b) => b.b26 - a.b26);
    else if (mode === "actual2526") items = items.filter((x) => x.a25 != null).sort((a, b) => b.a25 - a.a25);
    else items = items.filter((x) => x.yoy != null).sort((a, b) => b.yoy - a.yoy);

    if (!items.length) {
      document.getElementById("fin-chart-container").innerHTML = `<p class="sub-caption">目前範圍無已公開財政數據。</p>`;
      return;
    }

    const rowH = mode === "yoy" ? 26 : 36;
    const W = 1100, padL = 175, padR = 145, padT = 30, padB = 14;
    const H = padT + items.length * rowH + padB;
    const barMax = W - padL - padR;

    let svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;min-width:700px;height:auto;display:block;">`;
    if (mode !== "yoy") {
      const maxVal = Math.max(...items.map((x) => Math.max(x.a25 || 0, x.b26 || 0)), 1000000);
      svg += `<rect x="${padL}" y="5" width="11" height="10" fill="#153154"/><text x="${padL + 16}" y="14" font-size="11" font-weight="600" fill="#1E293B">25–26 核實實際開支</text>`;
      svg += `<rect x="${padL + 145}" y="5" width="11" height="10" fill="#9C7B38"/><text x="${padL + 161}" y="14" font-size="11" font-weight="600" fill="#1E293B">26–27 預算開支</text>`;
      items.forEach((it, i) => {
        const y = padT + i * rowH;
        const yoyStr = it.yoy != null ? `${it.yoy >= 0 ? "+" : ""}${it.yoy.toFixed(1)}%` : "—";
        const tip = `<strong>${esc(it.s.sid)} ${esc(it.s.name)}</strong><div>25–26 實際開支：<b>HK$${fmtHKD(it.a25, 2)}</b></div><div>26–27 預算開支：<b>HK$${fmtHKD(it.b26, 2)}</b></div><div>按年變幅：<b>${yoyStr}</b></div>`;
        svg += `<g class="svg-row-hover" style="cursor:pointer;" data-open-dossier="${it.s.sid}" data-tip="${esc(tip)}">`;
        svg += `<text x="${padL - 8}" y="${y + 19}" text-anchor="end" font-size="11.5" font-weight="600" fill="#0B1E36">${esc(it.s.sid)} ${esc(it.s.short_name)} (${esc(zoneShort(it.s.subzone))})</text>`;
        if (it.a25 != null) {
          const w1 = Math.max(2, (it.a25 / maxVal) * barMax);
          svg += `<rect x="${padL}" y="${y + 2}" width="${w1.toFixed(1)}" height="11" fill="#153154" />`;
          svg += `<text x="${(padL + w1 + 6).toFixed(1)}" y="${y + 11.5}" font-size="10.2" fill="#334155">25/26 ${fmtWan(it.a25)}</text>`;
        }
        if (it.b26 != null) {
          const w2 = Math.max(2, (it.b26 / maxVal) * barMax);
          svg += `<rect x="${padL}" y="${y + 16}" width="${w2.toFixed(1)}" height="11" fill="#9C7B38" />`;
          svg += `<text x="${(padL + w2 + 6).toFixed(1)}" y="${y + 25.5}" font-size="10.2" font-weight="700" fill="#6E5118">26/27 ${fmtWan(it.b26)}</text>`;
        }
        svg += `</g>`;
      });
    } else {
      const capPos = 150, capNeg = -50;
      const zeroX = padL + ((0 - capNeg) / (capPos - capNeg)) * barMax;
      svg += `<text x="${padL}" y="15" font-size="11" font-weight="700" fill="#0B1E36">按年變動 %（條寬視覺封頂 +150%，右端標實際百分比）</text>`;
      svg += `<line x1="${zeroX.toFixed(1)}" y1="${padT - 4}" x2="${zeroX.toFixed(1)}" y2="${H - 8}" stroke="#334155" stroke-width="1.2" />`;
      items.forEach((it, i) => {
        const y = padT + i * rowH;
        const clamped = Math.max(capNeg, Math.min(capPos, it.yoy));
        const endX = padL + ((clamped - capNeg) / (capPos - capNeg)) * barMax;
        const bx = Math.min(zeroX, endX), bw = Math.max(2, Math.abs(endX - zeroX));
        const col = it.yoy >= 0 ? "#0D533B" : "#7E2231";
        const tip = `<strong>${esc(it.s.sid)} ${esc(it.s.name)}</strong><div>25–26 實際開支：<b>HK$${fmtHKD(it.a25, 0)}</b> → 26–27 預算：<b>HK$${fmtHKD(it.b26, 0)}</b></div><div>按年變幅：<b>${it.yoy >= 0 ? "+" : ""}${it.yoy.toFixed(1)}%</b></div>`;
        svg += `<g class="svg-row-hover" style="cursor:pointer;" data-open-dossier="${it.s.sid}" data-tip="${esc(tip)}">
          <text x="${padL - 8}" y="${y + 16}" text-anchor="end" font-size="11.5" font-weight="600" fill="#0B1E36">${esc(it.s.sid)} ${esc(it.s.short_name)}</text>
          <rect x="${bx.toFixed(1)}" y="${y + 5}" width="${bw.toFixed(1)}" height="13" fill="${col}" />
          <text x="${(it.yoy >= 0 ? endX + 6 : bx - 6).toFixed(1)}" y="${y + 16}" text-anchor="${it.yoy >= 0 ? "start" : "end"}" font-size="10.5" font-weight="700" fill="${col}">${it.yoy >= 0 ? "+" : ""}${it.yoy.toFixed(1)}%</text>
        </g>`;
      });
    }
    svg += "</svg>";
    document.getElementById("fin-chart-container").innerHTML = svg;
  }

  function renderFinanceMixChart(list) {
    const items = list
      .filter((s) => s.finance.actual_2526_total != null && s.finance.actual_2526_total > 0)
      .map((s) => {
        const f = s.finance;
        const tot = f.actual_2526_total;
        const pLoc = ((f.actual_2526_local || 0) / tot) * 100;
        const pNl = ((f.actual_2526_nonlocal_combined || 0) / tot) * 100;
        const pOth = Math.max(0, 100 - pLoc - pNl);
        return { s, pLoc, pNl, pOth };
      })
      .sort((a, b) => b.pNl - a.pNl);

    if (!items.length) {
      document.getElementById("fin-mix-chart").innerHTML = `<p class="sub-caption">無 25–26 結構數據。</p>`;
      return;
    }
    const W = 540, rowH = 23, padL = 115, padR = 64, padT = 28;
    const H = padT + items.length * rowH + 10;
    const barMax = W - padL - padR;

    let svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;min-width:420px;height:auto;display:block;">`;
    svg += `<rect x="${padL}" y="5" width="10" height="9" fill="#153154"/><text x="${padL + 14}" y="13" font-size="10.5" fill="#1E293B">本地 1.1</text>`;
    svg += `<rect x="${padL + 78}" y="5" width="10" height="9" fill="#9C7B38"/><text x="${padL + 92}" y="13" font-size="10.5" fill="#1E293B">境外＋舊姊妹</text>`;
    svg += `<rect x="${padL + 180}" y="5" width="10" height="9" fill="#94A3B8"/><text x="${padL + 194}" y="13" font-size="10.5" fill="#1E293B">設備/總帳差額</text>`;

    items.forEach((it, i) => {
      const y = padT + i * rowH;
      const wL = (it.pLoc / 100) * barMax;
      const wN = (it.pNl / 100) * barMax;
      const wO = (it.pOth / 100) * barMax;
      const f = it.s.finance;
      const tip = `<strong>${esc(it.s.sid)} ${esc(it.s.name)}（25–26 實際開支 ${fmtWan(f.actual_2526_total)}）</strong><div>本地 1.1：<b>${fmtWan(f.actual_2526_local || 0)}</b> (${it.pLoc.toFixed(1)}%)</div><div>境外＋舊姊妹：<b>${fmtWan(f.actual_2526_nonlocal_combined || 0)}</b> (${it.pNl.toFixed(1)}%)</div>${f.actual_2526_other_ledger > 0 ? `<div>設備/總帳差額：<b>${fmtWan(f.actual_2526_other_ledger)}</b> (${it.pOth.toFixed(1)}%)</div>` : ""}`;
      svg += `<g class="svg-row-hover" style="cursor:pointer;" data-open-dossier="${it.s.sid}" data-tip="${esc(tip)}">
        <text x="${padL - 7}" y="${y + 15}" text-anchor="end" font-size="11" font-weight="600" fill="#0B1E36">${esc(it.s.sid)} ${esc(it.s.short_name)}</text>
        <rect x="${padL}" y="${y + 4}" width="${wL.toFixed(1)}" height="13" fill="#153154" />
        <rect x="${(padL + wL).toFixed(1)}" y="${y + 4}" width="${wN.toFixed(1)}" height="13" fill="#9C7B38" />
        ${wO > 0.5 ? `<rect x="${(padL + wL + wN).toFixed(1)}" y="${y + 4}" width="${wO.toFixed(1)}" height="13" fill="#94A3B8" />` : ""}
        <text x="${padL + barMax + 6}" y="${y + 15}" font-size="10.5" font-weight="700" fill="#6E5118">境 ${Math.round(it.pNl)}%</text>
      </g>`;
    });
    svg += "</svg>";
    document.getElementById("fin-mix-chart").innerHTML = svg;
  }

  function renderEslasgChart(list) {
    const items = list
      .filter((s) => s.finance.eslasg_2627_num != null)
      .sort((a, b) => b.finance.eslasg_2627_num - a.finance.eslasg_2627_num);

    if (!items.length) {
      document.getElementById("fin-eslasg-chart").innerHTML = `<p class="sub-caption">目前篩選範圍內尚未有校公開 26/27 ESLASG。</p>`;
      return;
    }
    const maxV = Math.max(...items.map((s) => s.finance.eslasg_2627_num), 250000);
    const W = 540, rowH = 26, padL = 115, padR = 86, padT = 10;
    const H = padT + items.length * rowH + 10;
    const barMax = W - padL - padR;

    let svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;min-width:420px;height:auto;display:block;">`;
    items.forEach((s, i) => {
      const y = padT + i * rowH;
      const v = s.finance.eslasg_2627_num;
      const bw = Math.max(3, (v / maxV) * barMax);
      const tip = `<strong>${esc(s.sid)} ${esc(s.name)}</strong><div>26–27 ESLASG：<b>HK$${fmtHKD(v, 0)}</b></div><div style='color:#CBD5E1;margin-top:2px;'>${esc(s.finance.other_grants.eslasg_2627.slice(0, 110))}…</div>`;
      svg += `<g class="svg-row-hover" style="cursor:pointer;" data-open-dossier="${s.sid}" data-tip="${esc(tip)}">
        <text x="${padL - 7}" y="${y + 16}" text-anchor="end" font-size="11" font-weight="600" fill="#0B1E36">${esc(s.sid)} ${esc(s.short_name)}</text>
        <rect x="${padL}" y="${y + 5}" width="${bw.toFixed(1)}" height="14" fill="#0D533B" />
        <text x="${(padL + bw + 6).toFixed(1)}" y="${y + 16}" font-size="10.5" font-weight="700" fill="#0D533B">HK$${fmtHKD(v, 0)}</text>
      </g>`;
    });
    svg += "</svg>";
    document.getElementById("fin-eslasg-chart").innerHTML = svg;
  }

  function renderFinanceTable(list) {
    const q = document.getElementById("fin-search").value.trim().toLowerCase();
    const fStat = document.getElementById("fin-filter-status").value;
    const rows = list.filter((s) => {
      if (fStat === "both" && !(s.doc_badge_2526 === "完備" && s.doc_badge_2627 === "完備")) return false;
      if (fStat === "partial" && !(s.doc_badge_2526 === "部分公開" || s.doc_badge_2627 === "部分公開")) return false;
      if (fStat === "missing" && !(s.doc_badge_2526 === "尚未上載" && s.doc_badge_2627 === "尚未上載")) return false;
      if (q && !`${s.sid} ${s.name} ${s.finance.actual_2526_note} ${s.finance.budget_2627_note}`.toLowerCase().includes(q)) return false;
      return true;
    });

    let s25 = 0, s25L = 0, s25N = 0, s26 = 0, sESL = 0;
    document.getElementById("fin-table-body").innerHTML = rows
      .map((s) => {
        const f = s.finance;
        if (f.actual_2526_total != null) s25 += f.actual_2526_total;
        if (f.actual_2526_local != null) s25L += f.actual_2526_local;
        if (f.actual_2526_nonlocal_combined != null) s25N += f.actual_2526_nonlocal_combined;
        if (f.budget_2627_total != null) s26 += f.budget_2627_total;
        if (f.eslasg_2627_num != null) sESL += f.eslasg_2627_num;
        let yoy = "—";
        if (f.actual_2526_total && f.budget_2627_total) {
          const p = ((f.budget_2627_total - f.actual_2526_total) / f.actual_2526_total) * 100;
          yoy = `<span class="${p >= 0 ? "yoy-pos" : "yoy-neg"}">${p >= 0 ? "+" : ""}${p.toFixed(1)}%</span>`;
        }
        return `<tr class="clickable-row" data-row-sid="${s.sid}">
          <td class="col-center">${esc(s.sid)}</td>
          <td><button type="button" class="school-name-btn" data-open-dossier="${s.sid}">${esc(s.name)}</button><span class="sub-caption">${esc(s.subzone)}</span></td>
          <td class="col-center"><span class="badge ${docCls(s.doc_badge_2526)}">${esc(s.doc_badge_2526)}</span></td>
          <td class="col-center"><span class="badge ${docCls(s.doc_badge_2627)}">${esc(s.doc_badge_2627)}</span></td>
          <td class="col-right"><strong>${fmtHKD(f.actual_2526_total, 2)}</strong></td>
          <td class="col-right">${fmtHKD(f.actual_2526_local, 0)}</td>
          <td class="col-right">${fmtHKD(f.actual_2526_nonlocal_combined, 0)}</td>
          <td class="col-right"><strong>${fmtHKD(f.budget_2627_total, 2)}</strong></td>
          <td class="col-right">${yoy}</td>
          <td class="col-right">${fmtHKD(f.eslasg_2627_num, 0)}</td>
        </tr>`;
      })
      .join("");

    document.getElementById("fin-summary-tfoot").innerHTML = `<tr>
      <td colspan="4">合計（${rows.length} 校，僅計已公開數值）</td>
      <td class="col-right">${fmtHKD(s25, 2)}</td>
      <td class="col-right">${fmtHKD(s25L, 0)}</td>
      <td class="col-right">${fmtHKD(s25N, 0)}</td>
      <td class="col-right">${fmtHKD(s26, 2)}</td>
      <td class="col-right">—</td>
      <td class="col-right">${fmtHKD(sESL, 0)}</td>
    </tr>`;
  }

  // ==================== TAB 5: OUTBOUND EXCHANGE OPPORTUNITIES ====================
  function fmtStudentsBadge(num, scope) {
    if (num == null) return "未公開";
    const plus = scope === "部分統計" ? "+" : "";
    return `${fmtHKD(num, 0)}${plus}人次`;
  }

  function renderExchanges(list) {
    // Top 4 dynamic KPI cards
    const mList = list.map((s) => s.exchanges.metrics || {});
    const t25Arr = mList.filter((m) => m.trips_2526 != null);
    const s25Arr = mList.filter((m) => m.students_2526 != null);
    const t26Arr = mList.filter((m) => m.trips_2627 != null);
    const s26Arr = mList.filter((m) => m.students_2627 != null);
    const sumT25 = t25Arr.reduce((a, m) => a + m.trips_2526, 0);
    const sumOv25 = t25Arr.reduce((a, m) => a + (m.overseas_trips_2526 || 0), 0);
    const sumS25 = s25Arr.reduce((a, m) => a + m.students_2526, 0);
    const sumT26 = t26Arr.reduce((a, m) => a + m.trips_2627, 0);
    const sumS26 = s26Arr.reduce((a, m) => a + m.students_2627, 0);
    const sumSis = list.reduce((a, s) => a + s.exchanges.sister_count, 0);
    const ovSchools = list.filter((s) => s.exchanges.regions.includes("海外及亞太歐美")).length;

    const exKpis = [
      { label: "25–26 實際舉辦交流團", val: t25Arr.length ? `${sumT25} 團` : "—", sub: `已公開 ${t25Arr.length}/${list.length} 校 · 含海外 ${sumOv25} 團`, cls: "" },
      { label: "25–26 學生參加人次", val: s25Arr.length ? `${fmtHKD(sumS25, 0)}+ 人次` : "—", sub: `已公開 ${s25Arr.length}/${list.length} 校（僅計學生）`, cls: "accent-emerald" },
      { label: "26–27 計劃舉辦交流團", val: t26Arr.length ? `${sumT26} 團` : "—", sub: `已公開 ${t26Arr.length} 校 · 預算 ${fmtHKD(sumS26, 0)}+ 人次 (${s26Arr.length}校)`, cls: "accent-gold" },
      { label: "具名姊妹學校數目", val: `${sumSis} 所次`, sub: `具海外（非內地）交流 ${ovSchools}/${list.length} 校`, cls: "accent-burgundy" },
    ];
    document.getElementById("ex-kpi-grid").innerHTML = exKpis
      .map((k) => `<div class="kpi-card ${k.cls}"><div class="kpi-label">${esc(k.label)}</div><div class="kpi-value">${esc(k.val)}</div><div class="kpi-sub">${esc(k.sub)}</div></div>`)
      .join("");

    renderExTripsChart(list);
    renderExStudentsChart(list);

    const regNames = ["大灣區及廣東", "京津長三角及北方", "中西部及華南省市", "海外及亞太歐美"];
    const regCols = ["#153154", "#234770", "#4F7CAC", "#9C7B38"];
    const W1 = 520, rH = 42, pL = 132, pR = 72, pT = 10;
    const H1 = pT + regNames.length * rH + 8;
    const bMax = W1 - pL - pR;
    const denom = Math.max(1, list.length);

    let svg1 = `<svg viewBox="0 0 ${W1} ${H1}" style="width:100%;height:auto;display:block;">`;
    regNames.forEach((rn, i) => {
      const cnt = list.filter((s) => s.exchanges.regions.includes(rn)).length;
      const bw = Math.max(2, (cnt / denom) * bMax);
      const y = pT + i * rH;
      const act = STATE.exRegion === rn;
      svg1 += `<g class="svg-row-hover" style="cursor:pointer;" data-pick-region="${esc(rn)}">
        ${act ? `<rect x="2" y="${y}" width="${W1 - 4}" height="${rH - 4}" fill="#EDF3FA" stroke="#0B1E36" />` : ""}
        <text x="${pL - 8}" y="${y + 23}" text-anchor="end" font-size="11.5" font-weight="600" fill="#0B1E36">${esc(rn)}</text>
        <rect x="${pL}" y="${y + 10}" width="${bMax}" height="16" fill="#E6ECF2" />
        <rect x="${pL}" y="${y + 10}" width="${bw.toFixed(1)}" height="16" fill="${regCols[i]}" />
        <text x="${pL + bMax + 8}" y="${y + 23}" font-size="11.5" font-weight="700" fill="#0B1E36">${cnt} 校</text>
      </g>`;
    });
    svg1 += "</svg>";
    document.getElementById("ex-region-chart").innerHTML = svg1;

    const sisRanked = [...list].filter((s) => s.exchanges.sister_count > 0).sort((a, b) => b.exchanges.sister_count - a.exchanges.sister_count || a.sid.localeCompare(b.sid));
    const W2 = 540, rH2 = 22, pL2 = 115, pR2 = 54, pT2 = 8;
    const H2 = pT2 + sisRanked.length * rH2 + 8;
    const maxSis = Math.max(...sisRanked.map((s) => s.exchanges.sister_count), 8);
    let svg2 = `<svg viewBox="0 0 ${W2} ${H2}" style="width:100%;min-width:380px;height:auto;display:block;">`;
    sisRanked.forEach((s, i) => {
      const y = pT2 + i * rH2;
      const bw = Math.max(4, (s.exchanges.sister_count / maxSis) * (W2 - pL2 - pR2));
      const preview = s.exchanges.sister_schools.slice(0, 3).join("；") + (s.exchanges.sister_count > 3 ? "…" : "");
      const tip = `<strong>${esc(s.sid)} ${esc(s.name)}（${s.exchanges.sister_count} 所）</strong><div style='color:#CBD5E1;'>${esc(preview)}</div>`;
      svg2 += `<g class="svg-row-hover" style="cursor:pointer;" data-open-dossier="${s.sid}" data-tip="${esc(tip)}">
        <text x="${pL2 - 7}" y="${y + 14}" text-anchor="end" font-size="11" font-weight="600" fill="#0B1E36">${esc(s.sid)} ${esc(s.short_name)}</text>
        <rect x="${pL2}" y="${y + 4}" width="${bw.toFixed(1)}" height="12" fill="${s.exchanges.sister_count >= 5 ? "#0B1E36" : "#4F7CAC"}" />
        <text x="${(pL2 + bw + 6).toFixed(1)}" y="${y + 14}" font-size="10.5" font-weight="700" fill="#0B1E36">${s.exchanges.sister_count} 所</text>
      </g>`;
    });
    svg2 += "</svg>";
    document.getElementById("ex-sister-chart").innerHTML = svg2;

    const q = document.getElementById("ex-search").value.trim().toLowerCase();
    const fReg = document.getElementById("ex-filter-region").value;
    const sortBy = document.getElementById("ex-sort").value;
    const rows = list.filter((s) => {
      if (fReg !== "all" && !s.exchanges.regions.includes(fReg)) return false;
      const em = s.exchanges.metrics || {};
      const blob = `${s.sid} ${s.name} ${s.short_name} ${s.subzone} ${s.exchanges.sister_schools.join(" ")} ${s.exchanges.exchanges_2526.join(" ")} ${s.exchanges.exchanges_2627.join(" ")} ${(em.trips_2526_list || []).join(" ")} ${(em.trips_2627_list || []).join(" ")} ${em.note || ""}`.toLowerCase();
      if (q && !blob.includes(q)) return false;
      return true;
    }).sort((a, b) => {
      const ma = a.exchanges.metrics || {}, mb = b.exchanges.metrics || {};
      if (sortBy === "sid") return a.sid.localeCompare(b.sid);
      if (sortBy === "students25_desc") return (mb.students_2526 ?? -1) - (ma.students_2526 ?? -1) || (mb.trips_2526 ?? -1) - (ma.trips_2526 ?? -1);
      if (sortBy === "trips26_desc") return (mb.trips_2627 ?? -1) - (ma.trips_2627 ?? -1) || (mb.students_2627 ?? -1) - (ma.students_2627 ?? -1);
      if (sortBy === "students26_desc") return (mb.students_2627 ?? -1) - (ma.students_2627 ?? -1) || (mb.trips_2627 ?? -1) - (ma.trips_2627 ?? -1);
      if (sortBy === "sister_desc") return b.exchanges.sister_count - a.exchanges.sister_count || (mb.trips_2526 ?? -1) - (ma.trips_2526 ?? -1);
      if (sortBy === "rating_desc") return b.eca.domain_ratings.exchanges - a.eca.domain_ratings.exchanges || (mb.trips_2526 ?? -1) - (ma.trips_2526 ?? -1);
      return (mb.trips_2526 ?? -1) - (ma.trips_2526 ?? -1) || (mb.students_2526 ?? -1) - (ma.students_2526 ?? -1) || a.sid.localeCompare(b.sid);
    });

    document.getElementById("ex-count-label").textContent = `${rows.length} 校｜${rows.reduce((a, s) => a + s.exchanges.sister_count, 0)} 所次姊妹學校`;

    document.getElementById("ex-compact-list").innerHTML = rows
      .map((s) => {
        const ex = s.exchanges;
        const em = ex.metrics || {};
        const p25 = em.trips_2526 != null || em.students_2526 != null
          ? `<span class="ex-stat-pill">25/26：${em.trips_2526 != null ? `${em.trips_2526}團${em.overseas_trips_2526 ? `(海外${em.overseas_trips_2526})` : ""}` : "團數未分拆"} · ${fmtStudentsBadge(em.students_2526, em.students_2526_scope)}</span>`
          : `<span class="ex-stat-pill is-na">25/26：未公開</span>`;
        const p26 = em.trips_2627 != null || em.students_2627 != null
          ? `<span class="ex-stat-pill is-plan">26/27 計劃：${em.trips_2627 != null ? `${em.trips_2627}團` : "未分拆"} · ${fmtStudentsBadge(em.students_2627, em.students_2627_scope)}</span>`
          : `<span class="ex-stat-pill is-na">26/27 計劃：未公開</span>`;
        const l25 = (em.trips_2526_list && em.trips_2526_list.length) ? em.trips_2526_list : ex.exchanges_2526;
        const l26 = (em.trips_2627_list && em.trips_2627_list.length) ? em.trips_2627_list : ex.exchanges_2627;

        return `<div class="compact-row-card ${s.eca.domain_ratings.exchanges >= 9.0 ? "tier-5" : ""}">
          <div class="compact-row-top">
            <div class="compact-row-left">
              ${ratingChip(s.eca.domain_ratings.exchanges)}
              <button type="button" class="school-name-btn" data-open-dossier="${s.sid}">${esc(s.sid)} ${esc(s.name)}</button>
              <span class="badge badge-tier2">姊妹學校 ${ex.sister_count} 所</span>
              <span class="ex-stat-pills">${p25}${p26}</span>
            </div>
            <div class="compact-row-right">
              <div class="tag-row">${ex.regions.map((r) => `<span class="tag-chip">${esc(r)}</span>`).join("")}</div>
            </div>
          </div>
          <details class="inline-details">
            <summary>展開交流團行程（25/26 及 26/27）、姊妹學校名單與核實備註</summary>
            <div class="inline-details-body">
              ${em.note ? `<div class="dse3-trend-callout" style="margin-bottom:8px;"><strong>核實備註：</strong>${esc(em.note)}</div>` : ""}
              <div class="kv-grid-3">
                <div class="kv-box">
                  <h5>25–26 實際舉辦行程（${em.trips_2526 != null ? `${em.trips_2526} 團` : "未分拆"} · ${fmtStudentsBadge(em.students_2526, em.students_2526_scope)}）</h5>
                  ${l25.length ? `<ul class="compact-list">${l25.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "<p>25/26 實際報告尚未公開具體行程。</p>"}
                  ${em.source_2526 ? `<span class="sub-caption" style="margin-top:6px;">來源：${esc(em.source_2526)}</span>` : ""}
                </div>
                <div class="kv-box">
                  <h5>26–27 計劃舉辦行程（${em.trips_2627 != null ? `${em.trips_2627} 團` : "未分拆"} · ${fmtStudentsBadge(em.students_2627, em.students_2627_scope)}）</h5>
                  ${l26.length ? `<ul class="compact-list">${l26.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "<p>26/27 計劃書尚未上載或未分拆行程。</p>"}
                  ${em.source_2627 ? `<span class="sub-caption" style="margin-top:6px;">來源：${esc(em.source_2627)}</span>` : ""}
                </div>
                <div class="kv-box">
                  <h5>具名姊妹學校（${ex.sister_count} 所）</h5>
                  ${ex.sister_schools.length ? `<ul class="compact-list">${ex.sister_schools.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "<p>校網公開文件未具名列出。</p>"}
                  <span class="sub-caption" style="margin-top:6px;">25/26 境外開支：${fmtWan(s.finance.actual_2526_nonlocal_combined)} ｜ 26/27 境外預算：${fmtWan(s.finance.budget_2627_nonlocal)}</span>
                </div>
              </div>
            </div>
          </details>
        </div>`;
      })
      .join("");
  }

  function renderExTripsChart(list) {
    const yr = STATE.exTripsYear;
    const is25 = yr === "2526";
    const box = document.getElementById("ex-trips-chart");
    const items = list
      .map((s) => {
        const em = s.exchanges.metrics || {};
        const tot = is25 ? em.trips_2526 : em.trips_2627;
        const ov = is25 ? em.overseas_trips_2526 : em.overseas_trips_2627;
        const ml = is25 ? em.mainland_trips_2526 : em.mainland_trips_2627;
        const stu = is25 ? em.students_2526 : em.students_2627;
        const sc = is25 ? em.students_2526_scope : em.students_2627_scope;
        return { s, em, tot, ov, ml, stu, sc };
      })
      .filter((x) => x.tot != null)
      .sort((a, b) => b.tot - a.tot || (b.ov || 0) - (a.ov || 0) || a.s.sid.localeCompare(b.s.sid));

    if (!items.length) {
      box.innerHTML = `<p class="sub-caption" style="padding:14px 4px;">目前篩選範圍內，未有學校公開該年度具體交流團數目。</p>`;
      return;
    }

    const hasUnsplit = items.some((x) => x.tot > 0 && (x.ov == null || x.ml == null));
    const maxV = Math.max(...items.map((x) => x.tot), is25 ? 25 : 8);
    const W = 540, rowH = 24, padL = 114, padR = 112, padT = 30, padB = 10;
    const H = padT + items.length * rowH + padB;
    const barMax = W - padL - padR;

    let svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;min-width:410px;height:auto;display:block;">`;
    svg += `<rect x="${padL}" y="6" width="10" height="9" fill="#153154" /><text x="${padL + 14}" y="14" font-size="10.2" fill="#1E293B">內地及澳門</text>`;
    svg += `<rect x="${padL + 84}" y="6" width="10" height="9" fill="#9C7B38" /><text x="${padL + 98}" y="14" font-size="10.2" fill="#6E5118">海外（非內地）</text>`;
    if (hasUnsplit) {
      svg += `<rect x="${padL + 188}" y="6" width="10" height="9" fill="#64748B" /><text x="${padL + 202}" y="14" font-size="10.2" fill="#475569">目的地未分拆</text>`;
    }

    items.forEach((it, i) => {
      const y = padT + i * rowH;
      const isSplit = it.ov != null && it.ml != null;
      const totalW = it.tot > 0 ? Math.max(4, (it.tot / maxV) * barMax) : 0;
      const mlW = isSplit && it.tot > 0 ? (it.ml / it.tot) * totalW : 0;
      const ovW = isSplit && it.tot > 0 ? (it.ov / it.tot) * totalW : 0;
      const lbl = it.tot === 0
        ? "0 團 (僅教師團)"
        : isSplit
        ? `${it.tot} 團${it.ov > 0 ? ` (海${it.ov}·內${it.ml})` : " (全內地)"}`
        : `${it.tot} 團 (未分拆)`;
      const tip = `<strong>${esc(it.s.sid)} ${esc(it.s.name)}（${is25 ? "25–26 實際" : "26–27 計劃"}）</strong><div>離港學生交流團：<b>${it.tot} 團</b>${isSplit ? `（海外 ${it.ov} · 內地/澳門 ${it.ml}）` : "（部分團目的地未分拆）"}</div><div>學生參加人次：<b>${fmtStudentsBadge(it.stu, it.sc)}</b>（${esc(it.sc || "未公開")}）</div><div style='color:#C6A45C;margin-top:2px;'>${esc((it.em.note || "").slice(0, 125))}${(it.em.note || "").length > 125 ? "…" : ""}</div>`;

      svg += `<g class="svg-row-hover" style="cursor:pointer;" data-open-dossier="${it.s.sid}" data-tip="${esc(tip)}">
        <text x="${padL - 7}" y="${y + 15}" text-anchor="end" font-size="11" font-weight="600" fill="#0B1E36">${esc(it.s.sid)} ${esc(it.s.short_name)}</text>
        <rect x="${padL}" y="${y + 5}" width="${barMax}" height="12" fill="#F1F5F9" />`;
      if (it.tot > 0) {
        if (isSplit) {
          if (mlW > 0) svg += `<rect x="${padL}" y="${y + 5}" width="${mlW.toFixed(1)}" height="12" fill="#153154" />`;
          if (ovW > 0) svg += `<rect x="${(padL + mlW).toFixed(1)}" y="${y + 5}" width="${ovW.toFixed(1)}" height="12" fill="#9C7B38" />`;
        } else {
          svg += `<rect x="${padL}" y="${y + 5}" width="${totalW.toFixed(1)}" height="12" fill="#64748B" />`;
        }
      }
      svg += `<text x="${(padL + totalW + 6).toFixed(1)}" y="${y + 15}" font-size="10" font-weight="700" fill="${it.tot === 0 ? "#64748B" : "#0B1E36"}">${esc(lbl)}</text>
      </g>`;
    });
    svg += "</svg>";
    box.innerHTML = svg;
  }

  function renderExStudentsChart(list) {
    const yr = STATE.exStudentsYear;
    const is25 = yr === "2526";
    const box = document.getElementById("ex-students-chart");
    const items = list
      .map((s) => {
        const em = s.exchanges.metrics || {};
        const stu = is25 ? em.students_2526 : em.students_2627;
        const sc = is25 ? em.students_2526_scope : em.students_2627_scope;
        const tot = is25 ? em.trips_2526 : em.trips_2627;
        return { s, em, stu, sc, tot };
      })
      .filter((x) => x.stu != null)
      .sort((a, b) => b.stu - a.stu || a.s.sid.localeCompare(b.s.sid));

    if (!items.length) {
      box.innerHTML = `<p class="sub-caption" style="padding:14px 4px;">目前篩選範圍內，未有學校公開該年度學生參加人次。</p>`;
      return;
    }

    const maxV = Math.max(...items.map((x) => x.stu), is25 ? 540 : 300);
    const W = 540, rowH = 24, padL = 114, padR = 104, padT = 30, padB = 10;
    const H = padT + items.length * rowH + padB;
    const barMax = W - padL - padR;

    let svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;min-width:410px;height:auto;display:block;">`;
    svg += `<rect x="${padL}" y="6" width="10" height="9" fill="#0D533B" /><text x="${padL + 14}" y="14" font-size="10.2" font-weight="600" fill="#0D533B">全數／官方總計</text>`;
    svg += `<rect x="${padL + 114}" y="6" width="10" height="9" fill="#3B6B9C" /><text x="${padL + 128}" y="14" font-size="10.2" fill="#1E293B">部分統計（+為已列人數下限）</text>`;

    items.forEach((it, i) => {
      const y = padT + i * rowH;
      const bw = it.stu > 0 ? Math.max(4, (it.stu / maxV) * barMax) : 0;
      const isFull = it.sc === "全數統計" || it.sc === "官方總計";
      const col = it.stu === 0 ? "#94A3B8" : isFull ? "#0D533B" : "#3B6B9C";
      const lbl = it.stu === 0 ? "0 人次" : `${fmtHKD(it.stu, 0)}${isFull ? "" : "+"} 人次`;
      const tip = `<strong>${esc(it.s.sid)} ${esc(it.s.name)}（${is25 ? "25–26 實際" : "26–27 計劃"}）</strong><div>學生參加人次：<b>${lbl}</b>（${esc(it.sc || "")}）</div><div>離港交流團數：<b>${it.tot != null ? `${it.tot} 團` : "未分拆"}</b></div><div style='color:#C6A45C;margin-top:2px;'>${esc((it.em.note || "").slice(0, 125))}${(it.em.note || "").length > 125 ? "…" : ""}</div>`;

      svg += `<g class="svg-row-hover" style="cursor:pointer;" data-open-dossier="${it.s.sid}" data-tip="${esc(tip)}">
        <text x="${padL - 7}" y="${y + 15}" text-anchor="end" font-size="11" font-weight="600" fill="#0B1E36">${esc(it.s.sid)} ${esc(it.s.short_name)}</text>
        <rect x="${padL}" y="${y + 5}" width="${barMax}" height="12" fill="#F1F5F9" />
        ${bw > 0 ? `<rect x="${padL}" y="${y + 5}" width="${bw.toFixed(1)}" height="12" fill="${col}" />` : ""}
        <text x="${(padL + bw + 6).toFixed(1)}" y="${y + 15}" font-size="10.2" font-weight="700" fill="${col}">${esc(lbl)}</text>
      </g>`;
    });
    svg += "</svg>";
    box.innerHTML = svg;
  }

  // ==================== TAB 6: CUSTOM WEIGHT CALCULATOR, GUIDE & AUDIT ====================
  function renderCustomWeightCalculator(list) {
    const slidersBox = document.getElementById("cw-sliders");
    if (!slidersBox.children.length) {
      slidersBox.innerHTML = CW_ITEMS.map((it) => `
        <div class="cw-slider-row">
          <div class="cw-slider-top">
            <label for="cw-rng-${it.key}">${esc(it.label)}</label>
            <span class="cw-slider-val" id="cw-val-${it.key}">${STATE.cwWeights[it.key]}</span>
          </div>
          <input type="range" id="cw-rng-${it.key}" min="0" max="10" step="1" value="${STATE.cwWeights[it.key]}" data-cw-key="${it.key}" />
        </div>
      `).join("");
    } else {
      CW_ITEMS.forEach((it) => {
        const rng = document.getElementById(`cw-rng-${it.key}`);
        const valEl = document.getElementById(`cw-val-${it.key}`);
        if (rng) rng.value = STATE.cwWeights[it.key];
        if (valEl) valEl.textContent = STATE.cwWeights[it.key];
      });
    }

    const w = STATE.cwWeights;
    const wSum = Object.values(w).reduce((a, b) => a + b, 0);
    const noteEl = document.getElementById("cw-weight-note");
    if (wSum === 0) {
      noteEl.textContent = "請至少為一項指標設定大於 0 的權重";
      document.getElementById("cw-chart-container").innerHTML = `<p class="sub-caption" style="padding:12px;">全部權重為 0，無法排序。</p>`;
      return;
    }
    noteEl.textContent = `總權重 ${wSum} · 學業佔 ${Math.round((w.academic / wSum) * 100)}%`;

    const scored = list.map((s) => {
      const hasAcad = s.academic.score_total != null;
      const effAcadW = hasAcad ? w.academic : 0;
      const effSum = effAcadW + w.sports + w.arts + w.steam + w.language_culture + w.leadership_service + w.exchanges + w.breadth;
      const r = s.eca.domain_ratings;
      const num =
        (hasAcad ? s.academic.score_total * effAcadW : 0) +
        (r.sports * 10) * w.sports +
        (r.arts * 10) * w.arts +
        (r.steam * 10) * w.steam +
        (r.language_culture * 10) * w.language_culture +
        (r.leadership_service * 10) * w.leadership_service +
        (r.exchanges * 10) * w.exchanges +
        (s.eca.breadth_score || 60) * w.breadth;
      const matchScore = effSum > 0 ? num / effSum : 0;
      return { s, matchScore, hasAcad };
    }).sort((a, b) => b.matchScore - a.matchScore || a.s.sid.localeCompare(b.s.sid)).slice(0, 10);

    const W = 540, rowH = 26, padL = 132, padR = 72, padT = 8, padB = 6;
    const H = padT + scored.length * rowH + padB;
    const barMax = W - padL - padR;

    let svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;">`;
    scored.forEach((it, idx) => {
      const y = padT + idx * rowH;
      const bw = Math.max(4, (it.matchScore / 100) * barMax);
      const col = idx < 3 ? "#0B1E36" : idx < 6 ? "#234770" : "#4F7CAC";
      const tip = `<strong>#${idx + 1} ${esc(it.s.sid)} ${esc(it.s.name)}（匹配度 ${it.matchScore.toFixed(1)}%）</strong><div>學業：<b>${it.s.academic.score_total ?? "欠奉"}/100</b>｜課外：<b>${it.s.eca.domain_total}/60</b>｜普及：<b>${it.s.eca.breadth_score}</b></div><div style='color:#C6A45C;margin-top:2px;'>${esc(it.s.tagline)}</div>`;
      svg += `<g class="svg-row-hover" style="cursor:pointer;" data-open-dossier="${it.s.sid}" data-tip="${esc(tip)}">
        <text x="${padL - 8}" y="${y + 16}" text-anchor="end" font-size="11" font-weight="${idx < 3 ? "700" : "600"}" fill="#0B1E36">${idx + 1}. ${esc(it.s.sid)} ${esc(it.s.short_name)}</text>
        <rect x="${padL}" y="${y + 5}" width="${barMax}" height="14" fill="#EEF2F6" />
        <rect x="${padL}" y="${y + 5}" width="${bw.toFixed(1)}" height="14" fill="${col}" />
        <text x="${(padL + bw + 6).toFixed(1)}" y="${y + 16}" font-size="10.8" font-weight="700" fill="${col}">${it.matchScore.toFixed(1)}%</text>
      </g>`;
    });
    svg += "</svg>";
    document.getElementById("cw-chart-container").innerHTML = svg;
  }

  function renderGuideAndProfiles(list) {
    renderCustomWeightCalculator(list);
    document.getElementById("talent-tabs").innerHTML = DATA.talent_profiles
      .map((tp) => `<button type="button" class="talent-tab-btn ${tp.id === STATE.talentId ? "active" : ""}" data-talent-id="${tp.id}">${esc(tp.title)}</button>`)
      .join("");
    const tp = DATA.talent_profiles.find((x) => x.id === STATE.talentId) || DATA.talent_profiles[0];
    document.getElementById("talent-detail-panel").innerHTML = `
      <div style="font-size:12.5px;color:#475569;margin-bottom:6px;">${esc(tp.summary)}</div>
      <details class="inline-details" style="margin-bottom:10px;">
        <summary>展開選校策略文字建議</summary>
        <div class="inline-details-body">${esc(tp.guidance)}</div>
      </details>
      <div class="talent-school-grid">
        ${tp.school_ids.map((sid) => {
          const s = SCHOOL_MAP[sid];
          return `<div class="talent-school-item" data-open-dossier="${sid}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">
              <strong style="color:#0B1E36;font-size:13px;">${esc(s.sid)} ${esc(s.name)}</strong>
              <span class="badge ${fundCls(s.funding_type)}">${esc(zoneShort(s.subzone))}</span>
            </div>
            <div style="font-size:11.5px;color:#475569;margin-bottom:6px;">學業：${esc(fmtRank(s.academic))}｜課外：${fmtSc(s.eca.domain_total)}/60｜普及：${s.eca.breadth_score}｜26/27：${fmtWan(s.finance.budget_2627_total)}</div>
            <div class="tag-row">${s.tags.slice(0, 3).map((t) => `<span class="tag-chip">${esc(t)}</span>`).join("")}</div>
          </div>`;
        }).join("")}
      </div>
    `;

    const q = document.getElementById("prof-search").value.trim().toLowerCase();
    const sortBy = document.getElementById("prof-sort").value;
    let cards = list.filter((s) => !q || `${s.sid} ${s.name} ${s.subzone} ${s.address} ${s.tagline} ${s.tags.join(" ")} ${s.langs.join(" ")}`.toLowerCase().includes(q));
    cards.sort((a, b) => {
      if (sortBy === "rank") return (a.academic.rank_num || 99) - (b.academic.rank_num || 99);
      if (sortBy === "eca_desc") return b.eca.domain_total - a.eca.domain_total || a.sid.localeCompare(b.sid);
      if (sortBy === "budget_desc") return (b.finance.budget_2627_total ?? -1) - (a.finance.budget_2627_total ?? -1);
      return a.sid.localeCompare(b.sid);
    });
    document.getElementById("prof-count-label").textContent = `${cards.length} 校`;

    document.getElementById("prof-grid").innerHTML = cards
      .map((s) => {
        const r = s.eca.domain_ratings;
        const ac = s.academic;
        const cc = completenessCount(s);
        return `<article class="profile-card">
          <div class="profile-card-top">
            <div class="profile-head-row">
              <div>
                <h3 class="profile-name">${esc(s.sid)}. ${esc(s.name)}</h3>
                <div class="profile-sub">${esc(s.subzone)} · ${esc(s.address)}</div>
              </div>
              <span class="badge ${tierCls(ac.tier)}">${esc(fmtRank(ac))}</span>
            </div>
          </div>
          <div class="profile-card-body">
            <div class="profile-kpi-row">
              <div class="p-kpi"><span>學業總分</span><strong>${ac.score_total != null ? ac.score_total + "/100" : "欠奉"}</strong></div>
              <div class="p-kpi"><span>課外六域</span><strong>${fmtSc(s.eca.domain_total)}/60${deltaBadge(s.eca.rating_delta)}</strong></div>
              <div class="p-kpi"><span>普及受惠度</span><strong>${s.eca.breadth_score}/100</strong></div>
            </div>
            <div class="profile-domains-mini">
              ${DOMAINS.map((d) => `<div class="d-mini r-${ratingBucket(r[d.key])}">${d.short.slice(0, 2)}<b>${fmtSc(r[d.key])}</b></div>`).join("")}
            </div>
            <div class="tag-row">${s.tags.map((t) => `<span class="tag-chip">${esc(t)}</span>`).join("")}</div>
          </div>
          <div class="profile-card-footer">
            <label class="compare-check"><input type="checkbox" data-compare-cb="${s.sid}" ${STATE.compareIds.includes(s.sid) ? "checked" : ""} />並排比較</label>
            <span class="audit-pill ${cc === 4 ? "is-ok" : ""}" title="4 項核心公開文件完整度（文憑試／25-26實際開支／26-27預算／ESLASG）">公開 ${cc}/4</span>
            <button type="button" class="btn btn-primary btn-sm" data-open-dossier="${s.sid}">圖表詳情</button>
          </div>
        </article>`;
      })
      .join("");

    document.getElementById("methodology-list").innerHTML = DATA.methodology
      .map((m) => `<div class="method-item"><div class="method-cat">${esc(m.category)}</div><h4>${esc(m.item)}</h4><p>${esc(m.detail)}</p></div>`)
      .join("");

    const schSel = document.getElementById("pdf-filter-school");
    if (schSel.options.length === 1) {
      ALL_SCHOOLS.forEach((s) => {
        const opt = document.createElement("option");
        opt.value = s.sid;
        opt.textContent = `${s.sid} ${s.name}`;
        schSel.appendChild(opt);
      });
    }
    renderPDFTable();
  }

  function renderPDFTable() {
    const q = document.getElementById("pdf-search").value.trim().toLowerCase();
    const pack = document.getElementById("pdf-filter-pack").value;
    const sid = document.getElementById("pdf-filter-school").value;
    const rows = DATA.pdfs.filter((p) => {
      if (pack !== "all" && p.pack !== pack) return false;
      if (sid !== "all" && p.sid !== sid) return false;
      if (q && !`${p.sid} ${p.school} ${p.category} ${p.filename}`.toLowerCase().includes(q)) return false;
      return true;
    });
    document.getElementById("pdf-count-label").textContent = `${rows.length} / ${DATA.pdfs.length} 份`;
    document.getElementById("pdf-table-body").innerHTML = rows
      .map((p, idx) => `<tr>
        <td class="col-center">${idx + 1}</td>
        <td class="col-center">${esc(p.sid)}</td>
        <td><button type="button" class="school-name-btn" data-open-dossier="${p.sid}">${esc(p.school)}</button></td>
        <td>${esc(p.pack)}</td>
        <td><span class="badge badge-tier3">${esc(p.category)}</span></td>
        <td style="word-break:break-all;">${esc(p.filename)}</td>
        <td class="col-right">${fmtHKD(p.pages, 0)}</td>
        <td class="col-right">${fmtHKD(p.size_kb, 0)}</td>
      </tr>`)
      .join("");
  }

  // ==================== SINGLE SCHOOL DOSSIER MODAL ====================
  function openDossier(sid) {
    const s = SCHOOL_MAP[sid];
    if (!s) return;
    hideGlobalTip();
    STATE.dossierSid = sid;
    const ac = s.academic, f = s.finance, r = s.eca.domain_ratings, ex = s.exchanges;
    const comp = s.completeness || {};
    const isCmp = STATE.compareIds.includes(s.sid);
    const schoolPdfs = DATA.pdfs.filter((p) => p.sid === s.sid);
    const hasAsrSupp = ac.verbatim.asr_supplement && ac.verbatim.asr_supplement !== "—" && ac.verbatim.asr_supplement.length > 3;
    const langTag = s.langs.length ? `<span class="badge badge-ok">第三外語：${esc(s.langs.join("·"))}</span>` : s.lang_note ? `<span class="badge badge-warn">第三外語：${esc(s.lang_note)}</span>` : "";
    const am = adjMapOf(s);
    const adjs = s.eca.rating_adjustments || [];
    const awards26 = s.eca.latest_awards_2627 || [];
    const adjSet = new Set(adjs.map((a) => a.domain));
    const socialLinksHtml = (s.eca.social_links || [])
      .map((lk) => `<a href="${esc(lk.url)}" target="_blank" rel="noopener noreferrer">${esc(lk.platform)} ↗</a>`)
      .join("");
    const radarSeries = s.eca.rating_delta > 0
      ? [
          { label: "25–26 報告基準", ratings: s.eca.domain_ratings_base, color: "#94A3B8", fillOpacity: 0.08, dashed: true, noDots: true },
          { label: "26–27 覆核修訂", ratings: r, color: "#0D533B", fillOpacity: 0.24 },
        ]
      : [{ label: s.name, ratings: r, color: "#153154", fillOpacity: 0.24 }];

    document.getElementById("dossier-modal-content").innerHTML = `
      <div class="dossier-top-head">
        <div>
          <h2 class="dossier-title" id="dossier-title">${esc(s.sid)}. ${esc(s.name)}</h2>
          <div class="dossier-sub">${esc(s.en_name)} · ${esc(s.subzone)}（${esc(s.address)}）· <a href="${esc(s.website)}" target="_blank" rel="noopener noreferrer">官方網站 ↗</a>${socialLinksHtml ? ` <span class="social-inline">${socialLinksHtml}</span>` : ""}</div>
          <div class="tag-row" style="margin-bottom:7px;">
            <span class="badge ${fundCls(s.funding_type)}">${esc(s.funding_type)}</span>
            <span class="badge badge-tier3">${esc(s.moi_detail || s.moi)}</span>
            <span class="badge ${tierCls(ac.tier)}">${esc(ac.tier)}（${esc(fmtRank(ac))}）</span>
            ${langTag}
            ${s.tags.map((t) => `<span class="tag-chip">${esc(t)}</span>`).join("")}
          </div>
          <div class="audit-dots">
            <span style="font-size:11px;font-weight:700;color:#64748B;">核實透明度：</span>
            <span class="audit-pill ${comp.dse26 ? "is-ok" : ""}">2026 文憑試 ${comp.dse26 ? "✓" : "缺"}</span>
            <span class="audit-pill ${comp.lwl2526 ? "is-ok" : ""}">25-26 實際開支 ${comp.lwl2526 ? "✓" : "缺"}</span>
            <span class="audit-pill ${comp.lwl2627 ? "is-ok" : ""}">26-27 預算 ${comp.lwl2627 ? "✓" : "缺"}</span>
            <span class="audit-pill ${comp.eslasg2627 ? "is-ok" : ""}">ESLASG ${comp.eslasg2627 ? "✓" : "缺"}</span>
            <span class="audit-pill is-ok">${schoolPdfs.length} 份 PDF</span>
            <span class="audit-pill is-ok">26-27 實績 ${awards26.length} 項</span>
          </div>
        </div>
        <div>
          <button type="button" class="btn ${isCmp ? "btn-primary" : "btn-secondary"}" id="btn-dossier-toggle-cmp">${isCmp ? "已加入並排比較 ✓" : "+ 加入並排比較"}</button>
        </div>
      </div>

      <div class="dossier-kpi-4">
        <div class="d-stat"><span>v2.0 純學術評分（${esc(ac.confidence_grade)}級）</span><strong>${ac.score_total != null ? `${ac.score_total}/100 (±${ac.margin_of_error})` : "資料欠奉"}</strong></div>
        <div class="d-stat"><span>課外六域（0–10細分）${s.eca.rating_delta > 0 ? `原${s.eca.domain_total_base}` : ""}</span><strong>${fmtSc(s.eca.domain_total)} / 60${deltaBadge(s.eca.rating_delta)}</strong></div>
        <div class="d-stat"><span>全校普及受惠度（${esc(s.eca.breadth_tier)}）</span><strong>${s.eca.breadth_score} / 100</strong></div>
        <div class="d-stat"><span>25–26 實際開支 ／ 26–27 預算</span><strong>${fmtWan(f.actual_2526_total)} ／ ${fmtWan(f.budget_2627_total)}</strong></div>
      </div>

      <div class="dossier-charts-row">
        <div class="dossier-chart-box">
          <h4>v2.0 純學術五維得分結構（滿分 100 · ${esc(ac.confidence)}）</h4>
          ${buildAcademicDimsSVG(ac)}
          <div style="margin-top:8px;font-size:11.5px;color:#475569;">
            <strong>332A2：</strong>${esc(ac.kpi_num.dse_332a2_lbl)} ｜ <strong>學士：</strong>${esc(ac.kpi_num.degree_lbl)}${ac.pure_dse_score != null && ac.pure_dse_score < ac.score_total ? ` ｜ <strong>純文憑試分：</strong>${ac.pure_dse_score}` : ""}${ac.yr3_volatility_pp != null ? ` ｜ <strong>三年極差：</strong>${ac.yr3_volatility_pp}pp` : ""}
          </div>
        </div>
        <div class="dossier-chart-box" style="text-align:center;">
          <h4>課外活動六大範疇雷達（滿分 10）</h4>
          ${buildRadarSVG(radarSeries, 220)}
          ${s.eca.rating_delta > 0 ? `<div style="font-size:11px;color:#475569;margin-top:4px;"><span style="display:inline-block;width:14px;border-top:2px dashed #94A3B8;vertical-align:middle;margin-right:4px;"></span>25–26 報告基準（${s.eca.domain_total_base}/60）　<span style="display:inline-block;width:14px;border-top:2px solid #0D533B;vertical-align:middle;margin-right:4px;"></span>26–27 暫定修訂（${s.eca.domain_total}/60）</div>` : ""}
        </div>
      </div>

      <!-- On-demand collapsible narrative drawers (ALL closed by default) -->
      <details class="accordion-panel">
        <summary><span class="acc-title">展開：2026–2027 校網／社交媒體最新獎項實錄（${awards26.length} 項）${s.eca.rating_delta > 0 ? `與評分上調 (+${s.eca.rating_delta})` : ""}</span><span class="acc-badge">${s.eca.rating_delta > 0 ? `評分 +${s.eca.rating_delta} · ${awards26.length} 項實績` : `${awards26.length} 項實績`}</span></summary>
        <div class="acc-body">
          ${adjs.length ? `<div class="adj-callout">${adjs.map((a) => `<div><strong>${esc(DOMAIN_MAP[a.domain]?.short || a.domain)} ${a.old}→${a.new}：</strong>${esc(a.reason)}</div>`).join("")}</div>` : `<p class="sub-caption" style="margin:0 0 8px;">2026–2027 最新實績印證既有 25–26 PDF 評級，維持原分。</p>`}
          <ul class="award-feed-list">
            ${awards26.map((a) => `<li class="award-feed-item ${adjSet.has(a.domain) ? "is-adj-hit" : ""}">
              <span class="aw-date">${esc(a.date)}</span>
              <span class="badge badge-tier3" style="flex-shrink:0;">${esc(DOMAIN_MAP[a.domain]?.tiny || a.domain)}</span>
              <span class="aw-text">${esc(a.title)}</span>
              <a class="aw-src-link" href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">${esc(a.source_type)} ↗</a>
            </li>`).join("")}
          </ul>
        </div>
      </details>

      <details class="accordion-panel">
        <summary><span class="acc-title">展開：六大課外活動範疇詳細實證與四大旗艦強項</span><span class="acc-badge">六域詳析</span></summary>
        <div class="acc-body">
          <ul class="compact-list" style="margin-bottom:12px;">${s.eca.flagship_strengths.map((x) => `<li><strong>${esc(x)}</strong></li>`).join("")}</ul>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th style="width:175px;">範疇</th><th class="col-center" style="width:66px;">評級</th><th>實證說明</th></tr></thead>
              <tbody>${DOMAINS.map((d) => `<tr><td><strong>${esc(d.label)}</strong></td><td class="col-center">${ratingChipAdj(r[d.key], am[d.key])}</td><td>${esc(s.eca.six_domains[d.textKey])}</td></tr>`).join("")}</tbody>
            </table>
          </div>
        </div>
      </details>

      <details class="accordion-panel">
        <summary><span class="acc-title">展開：近三年（2024–2026）文憑試表現詳表、2026 指標與校網／年報原文</span><span class="acc-badge">三年公開 ${ac.numeric_years_count || 0}/3 屆 · ${esc(ac.verbatim.pub_class)}</span></summary>
        <div class="acc-body">
          ${ac.trend_summary ? `<div class="dse3-trend-callout"><strong>近三年走勢摘要（2024–2026）：</strong>${esc(ac.trend_summary)}</div>` : ""}
          <div class="table-wrap" style="margin-bottom:12px;">
            <table class="data-table">
              <thead>
                <tr>
                  <th class="col-center" style="width:54px;">屆別</th>
                  <th style="width:128px;">332A2 達標率</th>
                  <th style="width:142px;">大學學士升學率</th>
                  <th style="width:118px;">222A2 ／ IB均分</th>
                  <th>該屆公開試及升學亮點</th>
                  <th style="width:155px;">官方出處</th>
                </tr>
              </thead>
              <tbody>
                ${["2026", "2025", "2024"].map((yr) => {
                  const yObj = (ac.dse_3yr && ac.dse_3yr[yr]) || {};
                  const c332 = yObj.dse_332a2 != null ? `<strong>${fmtDsePct(yObj.dse_332a2, yObj.dse_332a2_note)}</strong><span class="sub-caption">${esc(yObj.dse_332a2_note || "")}</span>` : `<span class="yr-muted-lbl">${esc(yObj.dse_332a2_note || "未公開")}</span>`;
                  const cDeg = yObj.degree_rate != null ? `<strong>${fmtDsePct(yObj.degree_rate, yObj.degree_note)}</strong><span class="sub-caption">${esc(yObj.degree_note || "")}</span>` : `<span class="yr-muted-lbl">${esc(yObj.degree_note || "未公開")}</span>`;
                  const subParts = [];
                  if (yObj.dse_222a2 != null) subParts.push(`222A2: ${fmtDsePct(yObj.dse_222a2, yObj.dse_222a2_note)}`);
                  if (yObj.ib_avg != null) subParts.push(`IB均分: ${yObj.ib_avg.toFixed(2)}`);
                  if (yObj.subj_pass_above_hk != null) subParts.push(`合格勝全港: ${yObj.subj_pass_above_hk}科`);
                  const cSub = subParts.length ? `<strong>${esc(subParts.join(" · "))}</strong>` : `<span class="yr-muted-lbl">${esc(yObj.dse_222a2_note || "—")}</span>`;
                  return `<tr>
                    <td class="col-center"><strong>${yr}</strong></td>
                    <td>${c332}</td>
                    <td>${cDeg}</td>
                    <td>${cSub}</td>
                    <td>${esc(yObj.highlights || "—")}</td>
                    <td><span class="sub-caption" style="color:#475569;">${esc(yObj.source || "—")}</span></td>
                  </tr>`;
                }).join("")}
              </tbody>
            </table>
          </div>
          <div class="kv-grid" style="margin-bottom:10px;">
            <div class="kv-box"><h5>綜合定位</h5><p>${esc(ac.positioning)}</p></div>
            <div class="kv-box"><h5>2026 拔尖亮點</h5><p>${esc(ac.metrics.elite_highlights)}</p></div>
            <div class="kv-box"><h5>2026 核心與全科表現</h5><p>${esc(ac.metrics.core_subjects)}<br/>${esc(ac.metrics.all_subjects)}</p></div>
            <div class="kv-box"><h5>須留意與數據來源</h5><p>${esc(ac.metrics.caveats)}<br/><span class="sub-caption">${esc(ac.metrics.sources)}</span></p></div>
          </div>
          <div style="font-size:12px;color:#475569;">${ac.verbatim.pub_urls.map((u, i) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">官方來源連結 ${i + 1} ↗</a>`).join(" · ")}</div>
          <div class="verbatim-label">一、學校網頁逐字原文摘錄：</div>
          <div class="verbatim-box">${esc(ac.verbatim.web_verbatim || "（校網未有公布相關文字）")}</div>
          ${hasAsrSupp ? `<div class="verbatim-label">二、2025–2026 學校周年報告 PDF 內載原文補充：</div><div class="verbatim-box is-asr">${esc(ac.verbatim.asr_supplement)}</div>` : ""}
        </div>
      </details>

      <details class="accordion-panel">
        <summary><span class="acc-title">展開：25–27 全套津貼明細（LWLSSG / MVPA60 / ESLASG / SBG）與策略轉向</span><span class="acc-badge">財務核數</span></summary>
        <div class="acc-body">
          <div class="kv-grid">
            <div class="kv-box"><h5>25–26 LWLSSG：HK$${fmtHKD(f.actual_2526_total, 2)}</h5><p>${esc(f.actual_2526_note)}</p></div>
            <div class="kv-box"><h5>26–27 LWLSSG：HK$${fmtHKD(f.budget_2627_total, 2)}</h5><p>${esc(f.budget_2627_note)}</p></div>
            <div class="kv-box"><h5>MVPA60 與 ESLASG</h5><p><strong>MVPA60：</strong>${esc(f.other_grants.mvpa60)}<br/><strong>ESLASG：</strong>${esc(f.other_grants.eslasg_2627)}</p></div>
            <div class="kv-box"><h5>2026–2027 策略轉向</h5><p>${esc(s.eca.strategic_shift_2627)}</p></div>
          </div>
        </div>
      </details>

      <details class="accordion-panel">
        <summary><span class="acc-title">展開：境外交流機會（${ex.metrics && ex.metrics.trips_2526 != null ? `25/26 ${ex.metrics.trips_2526} 團` : "行程明細"}）、姊妹學校名單（${ex.sister_count} 所）</span><span class="acc-badge">${ex.regions.join("·")}</span></summary>
        <div class="acc-body">
          ${ex.metrics ? `<div class="dse3-trend-callout"><strong>境外交流統計：</strong>25–26 實際舉辦 <b>${ex.metrics.trips_2526 != null ? ex.metrics.trips_2526 + " 團" : "未分拆"}</b>（${fmtStudentsBadge(ex.metrics.students_2526, ex.metrics.students_2526_scope)}）｜26–27 計劃舉辦 <b>${ex.metrics.trips_2627 != null ? ex.metrics.trips_2627 + " 團" : "未分拆"}</b>（${fmtStudentsBadge(ex.metrics.students_2627, ex.metrics.students_2627_scope)}）。${esc(ex.metrics.note || "")}</div>` : ""}
          <div class="kv-grid">
            <div class="kv-box"><h5>姊妹學校名單</h5>${ex.sister_schools.length ? `<ul class="compact-list">${ex.sister_schools.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "<p>未具名公開</p>"}</div>
            <div class="kv-box"><h5>25–26 實錄與 26–27 規劃</h5><ul class="compact-list">${((ex.metrics && ex.metrics.trips_2526_list && ex.metrics.trips_2526_list.length) ? ex.metrics.trips_2526_list : ex.exchanges_2526).map((x) => `<li><b>[25/26]</b> ${esc(x)}</li>`).join("")}${((ex.metrics && ex.metrics.trips_2627_list && ex.metrics.trips_2627_list.length) ? ex.metrics.trips_2627_list : ex.exchanges_2627).map((x) => `<li><b>[26/27]</b> ${esc(x)}</li>`).join("")}</ul></div>
          </div>
        </div>
      </details>

      <details class="accordion-panel" style="margin-bottom:0;">
        <summary><span class="acc-title">展開：該校已驗證官方 PDF 文件清單（${schoolPdfs.length} 份）</span><span class="acc-badge">文件審核</span></summary>
        <div class="acc-body">
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>文件分類</th><th>類別</th><th>檔案名稱</th><th class="col-right">頁數</th><th class="col-right">KB</th></tr></thead>
              <tbody>${schoolPdfs.map((p) => `<tr><td>${esc(p.pack)}</td><td>${esc(p.category)}</td><td>${esc(p.filename)}</td><td class="col-right">${p.pages}</td><td class="col-right">${p.size_kb}</td></tr>`).join("")}</tbody>
            </table>
          </div>
        </div>
      </details>
    `;

    document.getElementById("dossier-modal").classList.remove("hidden");
    document.body.style.overflow = "hidden";
    document.getElementById("dossier-modal").scrollTop = 0;
  }

  function stepDossier(delta) {
    const list = scopedSchools();
    const pool = list.length ? list : ALL_SCHOOLS;
    const idx = pool.findIndex((s) => s.sid === STATE.dossierSid);
    const nextIdx = idx < 0 ? 0 : (idx + delta + pool.length) % pool.length;
    openDossier(pool[nextIdx].sid);
  }

  function closeDossier() {
    document.getElementById("dossier-modal").classList.add("hidden");
    document.body.style.overflow = "";
  }

  // ==================== UPGRADED COMPARE MODAL ====================
  function toggleCompare(sid) {
    const idx = STATE.compareIds.indexOf(sid);
    if (idx >= 0) STATE.compareIds.splice(idx, 1);
    else {
      if (STATE.compareIds.length >= 3) {
        STATE.compareIds.shift();
      }
      STATE.compareIds.push(sid);
    }
    syncCompareUI();
  }

  function syncCompareUI() {
    document.getElementById("compare-count-badge").textContent = STATE.compareIds.length;
    const dock = document.getElementById("compare-dock");
    if (!STATE.compareIds.length) dock.classList.add("hidden");
    else {
      dock.classList.remove("hidden");
      document.getElementById("compare-dock-chips").innerHTML = STATE.compareIds
        .map((id) => `<span class="dock-chip">${esc(id)} ${esc(SCHOOL_MAP[id].short_name)} <button type="button" data-rm-compare="${id}">✕</button></span>`)
        .join("");
    }
    document.querySelectorAll("input[data-compare-cb]").forEach((cb) => {
      cb.checked = STATE.compareIds.includes(cb.dataset.compareCb);
    });
  }

  function openCompareModal() {
    hideGlobalTip();
    // Auto-populate a sensible TKO default matchup if fewer than 2 schools selected — zero alert interruption!
    if (STATE.compareIds.length === 0) {
      STATE.compareIds = ["02", "20", "03"];
      syncCompareUI();
    } else if (STATE.compareIds.length === 1) {
      const fallback = STATE.compareIds[0] === "03" ? "20" : "03";
      STATE.compareIds.push(fallback);
      syncCompareUI();
    }
    renderCompareModalBody();
    document.getElementById("compare-modal").classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function renderCompareModalBody() {
    const list = STATE.compareIds.map((id) => SCHOOL_MAP[id]).filter(Boolean);
    const palette = ["#153154", "#7E2231", "#0D533B"];
    const radar = buildRadarSVG(list.map((s, i) => ({ label: s.name, ratings: s.eca.domain_ratings, color: palette[i], fillOpacity: 0.16 })), 245);
    const acadSvg = buildCompareAcadSVG(list, palette);

    const optHtml = (selId, allowEmpty) => {
      let h = allowEmpty ? `<option value="">（不選取第三校）</option>` : "";
      ALL_SCHOOLS.forEach((s) => {
        h += `<option value="${s.sid}" ${s.sid === selId ? "selected" : ""}>${esc(s.sid)} ${esc(s.short_name)} · ${esc(zoneShort(s.subzone))} (${s.academic.score_total ?? "欠奉"}分)</option>`;
      });
      return h;
    };

    const bestNum = (getter) => {
      const vals = list.map(getter).filter((v) => v != null && !Number.isNaN(v));
      return vals.length >= 2 ? Math.max(...vals) : null;
    };
    const bestAcad = bestNum((s) => s.academic.score_total);
    const bestEca = bestNum((s) => s.eca.domain_total);
    const bestB26 = bestNum((s) => s.finance.budget_2627_total);
    const bestSis = bestNum((s) => s.exchanges.sister_count);

    const rows = [
      ["社區／類別／教學語言", (s) => ({ html: `${esc(s.subzone)}｜${esc(s.funding_type)}｜${esc(s.moi)}`, best: false })],
      ["v2.0 學業總分與可信度", (s) => ({ html: `<strong>${s.academic.score_total ?? "欠奉"}/100</strong> ${confBadge(s.academic)}（${esc(fmtRank(s.academic))} · ${esc(s.academic.tier)}）`, best: bestAcad != null && s.academic.score_total === bestAcad })],
      ["332A2 門檻 ／ 大學學士比率", (s) => ({ html: `${esc(s.academic.kpi_num.dse_332a2_lbl)} ／ ${esc(s.academic.kpi_num.degree_lbl)}`, best: false })],
      ["課外六域總分 ／ 普及受惠度", (s) => ({ html: `<strong>${fmtSc(s.eca.domain_total)} / 60</strong>${deltaBadge(s.eca.rating_delta)} ｜ 普及 <b>${s.eca.breadth_score}</b>`, best: bestEca != null && s.eca.domain_total === bestEca })],
      ...DOMAINS.map((d) => {
        const bDom = bestNum((s) => s.eca.domain_ratings[d.key]);
        return [d.short, (s) => ({ html: ratingChipAdj(s.eca.domain_ratings[d.key], adjMapOf(s)[d.key]), best: bDom != null && s.eca.domain_ratings[d.key] === bDom && list.some((x) => x.eca.domain_ratings[d.key] < bDom) })];
      }),
      ["核心特色標籤", (s) => ({ html: `<div class="tag-row">${s.tags.map((t) => `<span class="tag-chip">${esc(t)}</span>`).join("")}</div>`, best: false })],
      ["25–26 實際開支 ／ 26–27 預算", (s) => ({ html: `${fmtWan(s.finance.actual_2526_total)} ／ <strong>${fmtWan(s.finance.budget_2627_total)}</strong>`, best: bestB26 != null && s.finance.budget_2627_total === bestB26 })],
      ["26–27 ESLASG ／ 姊妹校", (s) => ({ html: `${fmtWan(s.finance.eslasg_2627_num)} ／ ${s.exchanges.sister_count} 所`, best: bestSis != null && s.exchanges.sister_count === bestSis && bestSis > 0 })],
    ];

    document.getElementById("compare-modal-content").innerHTML = `
      <div class="cmp-controls-bar">
        <div class="cmp-preset-row">
          <span class="scope-label">將軍澳熱門組合：</span>
          ${COMPARE_PRESETS.map((pr, idx) => `<button type="button" class="cmp-preset-btn" data-cmp-preset="${idx}">${esc(pr.label)}</button>`).join("")}
        </div>
        <div class="cmp-select-grid">
          <div class="cmp-select-slot">
            <label style="color:${palette[0]};">■ 學校 A（主對照）</label>
            <select class="form-select" data-cmp-slot="0">${optHtml(STATE.compareIds[0], false)}</select>
          </div>
          <div class="cmp-select-slot">
            <label style="color:${palette[1]};">■ 學校 B（對照校）</label>
            <select class="form-select" data-cmp-slot="1">${optHtml(STATE.compareIds[1], false)}</select>
          </div>
          <div class="cmp-select-slot">
            <label style="color:${palette[2]};">■ 學校 C（可選第三校）</label>
            <select class="form-select" data-cmp-slot="2">${optHtml(STATE.compareIds[2] || "", true)}</select>
          </div>
        </div>
      </div>

      <div class="compare-visual-grid">
        <div class="compare-chart-card" style="text-align:center;">
          <h4>課外活動六大範疇疊加雷達（滿分 10）</h4>
          ${radar}
        </div>
        <div class="compare-chart-card">
          <h4>v2.0 純學術五維分數並排對比</h4>
          ${acadSvg}
        </div>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th style="width:155px;">指標</th>
              ${list.map((s, i) => `<th><span style="display:inline-block;width:9px;height:9px;background:${palette[i]};margin-right:6px;border:1px solid #fff;"></span>${esc(s.sid)} ${esc(s.name)}</th>`).join("")}
            </tr>
          </thead>
          <tbody>
            ${rows.map(([l, fn]) => `<tr><td><strong>${esc(l)}</strong></td>${list.map((s) => { const res = fn(s); return `<td class="${res.best ? "cmp-best" : ""}">${res.html}</td>`; }).join("")}</tr>`).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function closeCompareModal() {
    document.getElementById("compare-modal").classList.add("hidden");
    document.body.style.overflow = "";
  }

  // ==================== Global Quick-Jump Search ====================
  function renderQuickJump(query) {
    const menu = document.getElementById("quick-jump-menu");
    const q = query.trim().toLowerCase();
    if (!q) {
      menu.classList.add("hidden");
      menu.innerHTML = "";
      return;
    }
    const matches = ALL_SCHOOLS.filter((s) =>
      `${s.sid} ${s.name} ${s.short_name} ${s.en_name} ${s.subzone} ${s.address} ${s.tagline} ${s.tags.join(" ")} ${s.langs.join(" ")} ${(s.eca.latest_awards_2627 || []).map((a) => a.title).join(" ")}`.toLowerCase().includes(q)
    ).slice(0, 8);

    if (!matches.length) {
      menu.innerHTML = `<div style="padding:10px;font-size:12px;color:#64748B;">無符合「${esc(query)}」之學校</div>`;
      menu.classList.remove("hidden");
      return;
    }
    menu.innerHTML = matches
      .map((s) => `<button type="button" class="qj-item" data-qj-sid="${s.sid}">
        <div>
          <span class="qj-name">${esc(s.sid)} ${esc(s.name)}</span>
          <span class="qj-meta">${esc(s.subzone)}｜${esc(fundGrp(s.funding_type))}｜${esc(s.tags.slice(0, 2).join(" · "))}</span>
        </div>
        <span class="qj-scores">${s.academic.score_total ?? "欠奉"}分 · 課${s.eca.domain_total}</span>
      </button>`)
      .join("");
    menu.classList.remove("hidden");
  }

  // ==================== Events ====================
  function bindEvents() {
    document.querySelectorAll(".nav-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        STATE.activeTab = btn.dataset.tab;
        document.querySelectorAll(".nav-tab").forEach((b) => b.classList.toggle("active", b === btn));
        document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `panel-${STATE.activeTab}`));
        hideGlobalTip();
        window.scrollTo({ top: 0, behavior: "instant" });
      });
    });

    // Global zone & funding pills
    document.getElementById("global-zone-pills").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-zone]");
      if (!btn) return;
      STATE.zone = btn.dataset.zone;
      document.querySelectorAll("#global-zone-pills .scope-pill").forEach((b) => b.classList.toggle("active", b === btn));
      refreshAll();
    });
    document.getElementById("global-fund-pills").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-fund]");
      if (!btn) return;
      STATE.fund = btn.dataset.fund;
      document.querySelectorAll("#global-fund-pills .scope-pill").forEach((b) => b.classList.toggle("active", b === btn));
      refreshAll();
    });

    // Quick-jump search
    const qjInput = document.getElementById("global-quick-jump");
    const qjMenu = document.getElementById("quick-jump-menu");
    qjInput.addEventListener("input", () => renderQuickJump(qjInput.value));
    qjInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        const first = qjMenu.querySelector("[data-qj-sid]");
        if (first) {
          openDossier(first.dataset.qjSid);
          qjInput.value = "";
          qjMenu.classList.add("hidden");
        }
      } else if (e.key === "Escape") {
        qjMenu.classList.add("hidden");
      }
    });
    qjMenu.addEventListener("click", (e) => {
      const item = e.target.closest("[data-qj-sid]");
      if (!item) return;
      openDossier(item.dataset.qjSid);
      qjInput.value = "";
      qjMenu.classList.add("hidden");
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".quick-jump-wrap")) qjMenu.classList.add("hidden");
    });

    // Global shared hover tooltip delegation
    document.addEventListener("mousemove", (e) => {
      const host = e.target.closest("[data-tip]");
      if (host) showGlobalTip(e, host.dataset.tip);
      else hideGlobalTip();
    });

    // DSE metric switcher (Chart 6A) & Trend switcher (Chart 6B)
    document.getElementById("dse-metric-pills").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-metric]");
      if (!btn) return;
      STATE.dseMetric = btn.dataset.metric;
      document.querySelectorAll("#dse-metric-pills .pill-btn").forEach((b) => b.classList.toggle("active", b === btn));
      renderDseMetricChart(scopedSchools());
    });
    document.getElementById("dse-trend-pills").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-trend]");
      if (!btn) return;
      STATE.dseTrendMetric = btn.dataset.trend;
      document.querySelectorAll("#dse-trend-pills .pill-btn").forEach((b) => b.classList.toggle("active", b === btn));
      renderDseTrendChart(scopedSchools());
    });

    // ECA domain subtabs
    document.getElementById("eca-domain-tabs").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-domain]");
      if (!btn) return;
      STATE.ecaDomain = btn.dataset.domain;
      document.querySelectorAll("#eca-domain-tabs .subtab").forEach((b) => b.classList.toggle("active", b === btn));
      renderECA(scopedSchools());
    });

    // Finance mode switcher
    document.getElementById("fin-mode-pills").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-mode]");
      if (!btn) return;
      STATE.finMode = btn.dataset.mode;
      document.querySelectorAll("#fin-mode-pills .pill-btn").forEach((b) => b.classList.toggle("active", b === btn));
      renderFinanceMainChart(scopedSchools());
    });

    // Local filters
    ["acad-search", "acad-filter-tier", "acad-sort"].forEach((id) => {
      document.getElementById(id).addEventListener("input", () => renderAcademic(scopedSchools()));
      document.getElementById(id).addEventListener("change", () => renderAcademic(scopedSchools()));
    });
    document.getElementById("eca-search").addEventListener("input", () => renderECA(scopedSchools()));
    ["aw2627-search", "aw2627-filter-domain", "aw2627-filter-mode"].forEach((id) => {
      document.getElementById(id).addEventListener("input", () => {
        renderAwards2627Chart(scopedSchools());
        renderAwards2627Feed(scopedSchools());
      });
      document.getElementById(id).addEventListener("change", () => {
        renderAwards2627Chart(scopedSchools());
        renderAwards2627Feed(scopedSchools());
      });
    });
    ["fin-search", "fin-filter-status"].forEach((id) => {
      document.getElementById(id).addEventListener("input", () => renderFinanceTable(scopedSchools()));
      document.getElementById(id).addEventListener("change", () => renderFinanceTable(scopedSchools()));
    });
    // Exchange year switches (Charts 12A & 12B)
    document.getElementById("ex-trips-year-pills").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-ex-tyr]");
      if (!btn) return;
      STATE.exTripsYear = btn.dataset.exTyr;
      document.querySelectorAll("#ex-trips-year-pills .pill-btn").forEach((b) => b.classList.toggle("active", b === btn));
      renderExTripsChart(scopedSchools());
    });
    document.getElementById("ex-students-year-pills").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-ex-syr]");
      if (!btn) return;
      STATE.exStudentsYear = btn.dataset.exSyr;
      document.querySelectorAll("#ex-students-year-pills .pill-btn").forEach((b) => b.classList.toggle("active", b === btn));
      renderExStudentsChart(scopedSchools());
    });

    ["ex-search", "ex-filter-region", "ex-sort"].forEach((id) => {
      document.getElementById(id).addEventListener("input", () => {
        STATE.exRegion = document.getElementById("ex-filter-region").value;
        renderExchanges(scopedSchools());
      });
      document.getElementById(id).addEventListener("change", () => {
        STATE.exRegion = document.getElementById("ex-filter-region").value;
        renderExchanges(scopedSchools());
      });
    });
    // Custom-weight sliders & presets (Tab 6)
    document.getElementById("cw-sliders").addEventListener("input", (e) => {
      const rng = e.target.closest("[data-cw-key]");
      if (!rng) return;
      STATE.cwWeights[rng.dataset.cwKey] = Number(rng.value);
      document.querySelectorAll("#cw-preset-pills .pill-btn").forEach((b) => b.classList.remove("active"));
      renderCustomWeightCalculator(scopedSchools());
    });
    document.getElementById("cw-preset-pills").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-cw-preset]");
      if (!btn) return;
      const preset = CW_PRESETS[btn.dataset.cwPreset];
      if (!preset) return;
      STATE.cwWeights = { ...preset };
      document.querySelectorAll("#cw-preset-pills .pill-btn").forEach((b) => b.classList.toggle("active", b === btn));
      renderCustomWeightCalculator(scopedSchools());
    });

    ["prof-search", "prof-sort"].forEach((id) => {
      document.getElementById(id).addEventListener("input", () => renderGuideAndProfiles(scopedSchools()));
      document.getElementById(id).addEventListener("change", () => renderGuideAndProfiles(scopedSchools()));
    });
    ["pdf-search", "pdf-filter-pack", "pdf-filter-school"].forEach((id) => {
      document.getElementById(id).addEventListener("input", renderPDFTable);
      document.getElementById(id).addEventListener("change", renderPDFTable);
    });

    // Header & modal controls
    document.getElementById("btn-print").addEventListener("click", () => window.print());
    document.getElementById("btn-open-compare").addEventListener("click", openCompareModal);
    document.getElementById("btn-dock-compare").addEventListener("click", openCompareModal);
    document.getElementById("btn-dock-clear").addEventListener("click", () => { STATE.compareIds = []; syncCompareUI(); });
    document.getElementById("btn-close-dossier").addEventListener("click", closeDossier);
    document.getElementById("btn-dossier-prev").addEventListener("click", () => stepDossier(-1));
    document.getElementById("btn-dossier-next").addEventListener("click", () => stepDossier(1));
    document.getElementById("btn-close-compare").addEventListener("click", closeCompareModal);
    document.getElementById("dossier-modal").addEventListener("click", (e) => { if (e.target.id === "dossier-modal") closeDossier(); });
    document.getElementById("compare-modal").addEventListener("click", (e) => { if (e.target.id === "compare-modal") closeCompareModal(); });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { closeDossier(); closeCompareModal(); }
      if (!document.getElementById("dossier-modal").classList.contains("hidden")) {
        if (e.key === "ArrowLeft") stepDossier(-1);
        if (e.key === "ArrowRight") stepDossier(1);
      }
    });

    // Delegated interactive clicks
    document.addEventListener("click", (e) => {
      const rm = e.target.closest("[data-rm-compare]");
      if (rm) { toggleCompare(rm.dataset.rmCompare); return; }
      if (e.target.id === "btn-dossier-toggle-cmp") { toggleCompare(STATE.dossierSid); openDossier(STATE.dossierSid); return; }
      const cpr = e.target.closest("[data-cmp-preset]");
      if (cpr) {
        const preset = COMPARE_PRESETS[Number(cpr.dataset.cmpPreset)];
        if (preset) {
          STATE.compareIds = [...preset.ids];
          syncCompareUI();
          renderCompareModalBody();
        }
        return;
      }
      const pz = e.target.closest("[data-pick-zone]");
      if (pz) {
        const z = pz.dataset.pickZone;
        STATE.zone = STATE.zone === z ? "all" : z;
        document.querySelectorAll("#global-zone-pills .scope-pill").forEach((b) => b.classList.toggle("active", b.dataset.zone === STATE.zone));
        refreshAll();
        return;
      }
      const pd = e.target.closest("[data-pick-domain]");
      if (pd) {
        STATE.ecaDomain = STATE.ecaDomain === pd.dataset.pickDomain ? "matrix" : pd.dataset.pickDomain;
        document.querySelectorAll("#eca-domain-tabs .subtab").forEach((b) => b.classList.toggle("active", b.dataset.domain === STATE.ecaDomain));
        renderECA(scopedSchools());
        return;
      }
      const paw = e.target.closest("[data-pick-aw-domain]");
      if (paw) {
        const sel = document.getElementById("aw2627-filter-domain");
        const dk = paw.dataset.pickAwDomain;
        sel.value = sel.value === dk ? "all" : dk;
        const acc = document.getElementById("awards2627-accordion");
        if (acc) {
          acc.open = true;
          acc.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
        renderAwards2627Chart(scopedSchools());
        renderAwards2627Feed(scopedSchools());
        return;
      }
      const pr = e.target.closest("[data-pick-region]");
      if (pr) {
        const rn = pr.dataset.pickRegion;
        STATE.exRegion = STATE.exRegion === rn ? "all" : rn;
        document.getElementById("ex-filter-region").value = STATE.exRegion;
        renderExchanges(scopedSchools());
        return;
      }
      const tp = e.target.closest("[data-talent-id]");
      if (tp) { STATE.talentId = tp.dataset.talentId; renderGuideAndProfiles(scopedSchools()); return; }
      const openBtn = e.target.closest("[data-open-dossier]");
      if (openBtn) { openDossier(openBtn.dataset.openDossier); return; }
      const row = e.target.closest("tr[data-row-sid]");
      if (row && !e.target.closest("input, a, button")) { openDossier(row.dataset.rowSid); }
    });

    document.addEventListener("change", (e) => {
      if (e.target.matches("input[data-compare-cb]")) {
        toggleCompare(e.target.dataset.compareCb);
      } else if (e.target.matches("select[data-cmp-slot]")) {
        const s0 = document.querySelector("select[data-cmp-slot='0']").value;
        const s1 = document.querySelector("select[data-cmp-slot='1']").value;
        const s2 = document.querySelector("select[data-cmp-slot='2']").value;
        const next = [];
        [s0, s1, s2].forEach((v) => { if (v && !next.includes(v)) next.push(v); });
        if (next.length >= 2) {
          STATE.compareIds = next;
          syncCompareUI();
          renderCompareModalBody();
        }
      }
    });
  }

  refreshAll();
  bindEvents();
})();
