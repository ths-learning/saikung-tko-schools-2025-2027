/* ==========================================================================
   Sai Kung & Tseung Kwan O Secondary Schools 2025-2027 Empirical Portal
   Pure vanilla ES6 + Pure SVG charts (zero external JS dependencies)
   ========================================================================== */

(function () {
  "use strict";

  const DATA = window.PORTAL_DATA;
  if (!DATA || !DATA.schools) {
    document.body.innerHTML = "<p style='padding:24px;color:#7E2231;'>無法載入研究資料（portal_data.js）。</p>";
    return;
  }

  const SCHOOLS = DATA.schools;
  const SCHOOL_MAP = Object.fromEntries(SCHOOLS.map((s) => [s.sid, s]));

  const DOMAINS = [
    { key: "sports", textKey: "sports_mvpa60", short: "體育健康", label: "體育與健康校園" },
    { key: "arts", textKey: "arts_music", short: "音樂演藝", label: "音樂、視藝與表演藝術" },
    { key: "steam", textKey: "steam_academic", short: "STEAM", label: "STEAM、創科與學術拔尖" },
    { key: "language_culture", textKey: "language_culture", short: "語文文化", label: "語文、演辯與中華文化" },
    { key: "leadership_service", textKey: "leadership_uniform_service", short: "領袖服務", label: "領袖、制服與社會服務" },
    { key: "exchanges", textKey: "exchanges_global", short: "境外交流", label: "姊妹學校與境外交流" },
  ];

  const SHORT_NAMES = {
    "01": "將軍澳官立", "02": "迦密主恩", "03": "宣基", "04": "景嶺", "05": "慕德",
    "06": "王華湘", "07": "呂潤財", "08": "鄭裕彤", "09": "甲子何玉清", "10": "鄧英喜",
    "11": "寶覺", "12": "佛教正覺", "13": "圓玄三中", "14": "馬陳端喜", "15": "張沛松",
    "16": "靚次伯", "17": "鳴遠", "18": "鄭植之", "19": "西貢崇真", "20": "羅氏基金",
    "21": "真道", "22": "播道", "23": "優才", "24": "啓思", "25": "香島", "26": "萬鈞匯知",
  };

  const fmtRank = (ac) => (ac && ac.rank_num ? `第 ${ac.rank_label} 位` : "未評級");

  const STATE = {
    activeTab: "overview",
    ecaDomain: "matrix",
    talentId: DATA.talent_profiles[0].id,
    compareIds: [],
    dossierSid: null,
    dossierTab: "eca",
  };

  // ==================== Formatters & Helpers ====================
  const esc = (str) =>
    String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const fmtHKD = (val, decimals = 0) => {
    if (val == null || Number.isNaN(val)) return "—";
    return Number(val).toLocaleString("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  };

  const fmtWan = (val) => {
    if (val == null || Number.isNaN(val)) return "—";
    if (Math.abs(val) >= 10000) return "HK$" + (val / 10000).toFixed(2) + "萬";
    return "HK$" + fmtHKD(val, 0);
  };

  const fundingGroup = (f) => {
    if (f.includes("官立")) return "官立";
    if (f.includes("直資")) return "直資";
    return "資助";
  };

  const fundingBadgeClass = (f) => {
    const g = fundingGroup(f);
    if (g === "官立") return "badge-gov";
    if (g === "直資") return "badge-dss";
    return "badge-aided";
  };

  const tierBadgeClass = (t) => {
    if (t.includes("第一")) return "badge-tier1";
    if (t.includes("第二")) return "badge-tier2";
    if (t.includes("第三")) return "badge-tier3";
    if (t.includes("第四")) return "badge-tier4";
    return "badge-unrated";
  };

  const docBadgeClass = (b) => {
    if (b === "完備") return "badge-ok";
    if (b === "部分公開") return "badge-warn";
    return "badge-miss";
  };

  const ratingChip = (val) => `<span class="rating-chip r-${val}">${val}</span>`;

  const matchFunding = (school, filterVal) => {
    if (filterVal === "all") return true;
    return fundingGroup(school.funding_type) === filterVal;
  };

  // ==================== Navigation ====================
  function switchTab(tabName) {
    STATE.activeTab = tabName;
    document.querySelectorAll(".nav-tab").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName);
    });
    document.querySelectorAll(".tab-panel").forEach((p) => {
      p.classList.toggle("active", p.id === `panel-${tabName}`);
    });
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  // ==================== Comparison Management ====================
  function toggleCompare(sid) {
    const idx = STATE.compareIds.indexOf(sid);
    if (idx >= 0) {
      STATE.compareIds.splice(idx, 1);
    } else {
      if (STATE.compareIds.length >= 3) {
        alert("並排比較最多可同時選取 3 所中學。請先移除其中一所再加入。");
        syncCompareUI();
        return;
      }
      STATE.compareIds.push(sid);
    }
    syncCompareUI();
  }

  function syncCompareUI() {
    document.getElementById("compare-count-badge").textContent = STATE.compareIds.length;
    const dock = document.getElementById("compare-dock");
    const chips = document.getElementById("compare-dock-chips");
    if (STATE.compareIds.length === 0) {
      dock.classList.add("hidden");
    } else {
      dock.classList.remove("hidden");
      chips.innerHTML = STATE.compareIds
        .map((id) => {
          const s = SCHOOL_MAP[id];
          return `<span class="dock-chip">${esc(s.sid)} ${esc(s.name)} <button type="button" data-rm-compare="${id}" aria-label="移除">✕</button></span>`;
        })
        .join("");
    }
    document.querySelectorAll("input[data-compare-cb]").forEach((cb) => {
      cb.checked = STATE.compareIds.includes(cb.dataset.compareCb);
    });
  }

  // ==================== Pure SVG Radar Chart ====================
  function buildRadarSVG(seriesList, size = 236) {
    // Extra horizontal margin prevents side Chinese/English labels from clipping
    const W = size + 96;
    const H = size + 12;
    const cx = W / 2;
    const cy = H / 2 + 2;
    const rMax = size * 0.32;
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
      const pts = DOMAINS.map((d, i) => {
        const val = ser.ratings[d.key] || 0;
        return pt((rMax * val) / 5, angles[i]).map((n) => n.toFixed(1)).join(",");
      }).join(" ");
      polys += `<polygon points="${pts}" fill="${ser.color}" fill-opacity="${ser.fillOpacity}" stroke="${ser.color}" stroke-width="2" />`;
      DOMAINS.forEach((d, i) => {
        const val = ser.ratings[d.key] || 0;
        const [px, py] = pt((rMax * val) / 5, angles[i]);
        polys += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="3" fill="${ser.color}" />`;
      });
    });

    return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:${W}px;height:auto;display:block;margin:0 auto;" role="img" aria-label="六大課外活動範疇雷達圖">${grid}${polys}${labels}</svg>`;
  }

  // ==================== TAB 1: OVERVIEW ====================
  function renderOverview() {
    const m = DATA.meta;
    const kpis = [
      { label: "涵蓋主流中學", val: `${m.school_count} 所`, sub: "官立 1｜資助 18｜直資 7", cls: "" },
      { label: "已驗證官方 PDF", val: `${m.pdf_total} 份`, sub: `校務報告集 ${m.pdf_asr_count}｜LWL集 ${m.pdf_lwl_count}`, cls: "" },
      { label: "25–26 核實 LWL 實支", val: `HK$${(m.lwl_2526_total_hkd / 10000).toFixed(0)}萬`, sub: `已公開 ${m.lwl_2526_reported_count} 校合計（均 HK$${(m.lwl_2526_total_hkd / m.lwl_2526_reported_count / 10000).toFixed(1)}萬）`, cls: "accent-gold" },
      { label: "26–27 核實 LWL 預算", val: `HK$${(m.lwl_2627_total_hkd / 10000).toFixed(0)}萬`, sub: `已公開 ${m.lwl_2627_reported_count} 校｜同口徑按年 +${m.lwl_yoy_pct}%`, cls: "accent-gold" },
      { label: "具名姊妹學校總數", val: `${m.sister_school_total} 所次`, sub: "橫跨內地重點省市及美國／印尼", cls: "" },
      { label: "2026 DSE 具實證評級", val: `${m.dse_rated_count} / 26 校`, sub: "2 校 2026 數據從缺如實列「未評級」", cls: "accent-burgundy" },
    ];
    document.getElementById("kpi-grid").innerHTML = kpis
      .map(
        (k) => `<div class="kpi-card ${k.cls}">
          <div class="kpi-label">${esc(k.label)}</div>
          <div class="kpi-value">${esc(k.val)}</div>
          <div class="kpi-sub">${esc(k.sub)}</div>
        </div>`
      )
      .join("");

    renderScatter();

    // Quadrant summary sidebar
    const rated = SCHOOLS.filter((s) => s.academic.score_total != null);
    const q1 = rated.filter((s) => s.academic.score_total >= 75 && s.eca.domain_total >= 26).sort((a, b) => b.academic.score_total - a.academic.score_total);
    const q2 = rated.filter((s) => s.academic.score_total < 75 && s.eca.domain_total >= 25).sort((a, b) => b.eca.domain_total - a.eca.domain_total);
    const q3 = rated.filter((s) => s.academic.score_total >= 75 && s.eca.domain_total < 26).sort((a, b) => b.academic.score_total - a.academic.score_total);
    const qUnrated = SCHOOLS.filter((s) => s.academic.score_total == null);

    const mkChips = (arr) =>
      arr
        .map(
          (s) =>
            `<button type="button" class="school-link-chip" data-open-dossier="${s.sid}">${esc(s.sid)} ${esc(SHORT_NAMES[s.sid] || s.name)}</button>`
        )
        .join("");

    document.getElementById("overview-quadrant-list").innerHTML = `
      <div class="quadrant-box">
        <h3>雙強領航象限（學業 ≥75 且 課外 ≥26）</h3>
        <p>兼具頂尖升學成績與全能六域課外資源之標竿校群（共 ${q1.length} 校）：</p>
        <div class="quadrant-chips">${mkChips(q1)}</div>
      </div>
      <div class="quadrant-box">
        <h3>課外特色突圍象限（學業 &lt;75 且 課外 ≥25）</h3>
        <p>在體育硬體、國際創客、演辯或多語交流領域達全區領軍水平（共 ${q2.length} 校）：</p>
        <div class="quadrant-chips">${mkChips(q2)}</div>
      </div>
      <div class="quadrant-box">
        <h3>學業聚焦與穩健均衡校群（學業 ≥75，課外 24–25）</h3>
        <p>升學表現名列全區前茅，同時具備特定課外王牌強項（共 ${q3.length} 校）：</p>
        <div class="quadrant-chips">${mkChips(q3)}</div>
      </div>
      <div class="quadrant-box">
        <h3>DSE 數據從缺但課外表現亮眼（未入橫軸）</h3>
        <p>2026 公開試數據從缺，惟課外六域均獲 25/30 高分（VEX 國際賽、iGEM、體育勁旅）：</p>
        <div class="quadrant-chips">${mkChips(qUnrated)}</div>
      </div>
    `;

    // Strategic shifts
    document.getElementById("overview-shifts-grid").innerHTML = DATA.strategic_shifts
      .map(
        (sh) => `<article class="shift-card">
          <div class="shift-num">${esc(sh.num)}</div>
          <h3>${esc(sh.title)}</h3>
          <p>${esc(sh.detail)}</p>
        </article>`
      )
      .join("");
  }

  function renderScatter() {
    const fVal = document.getElementById("scatter-filter-funding").value;
    const pts = SCHOOLS.filter((s) => s.academic.score_total != null && matchFunding(s, fVal));

    const W = 790, H = 460;
    const pad = { l: 58, r: 34, t: 38, b: 48 };
    const xMin = 25, xMax = 100;
    const yMin = 20, yMax = 30.5;

    const sx = (v) => pad.l + ((v - xMin) / (xMax - xMin)) * (W - pad.l - pad.r);
    const sy = (v) => H - pad.b - ((v - yMin) / (yMax - yMin)) * (H - pad.t - pad.b);

    let svg = `<svg class="scatter-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="學業與課外活動雙維散點圖">`;

    // Quadrant tint for top-right (x >= 75, y >= 26)
    const qx = sx(75), qy = sy(26);
    svg += `<rect x="${qx.toFixed(1)}" y="${pad.t}" width="${(W - pad.r - qx).toFixed(1)}" height="${(qy - pad.t).toFixed(1)}" fill="#EDF4F0" opacity="0.7" />`;

    // Gridlines
    for (let x = 30; x <= 100; x += 10) {
      const gx = sx(x);
      svg += `<line x1="${gx.toFixed(1)}" y1="${pad.t}" x2="${gx.toFixed(1)}" y2="${H - pad.b}" stroke="#E2E8F0" stroke-width="1" />`;
      svg += `<text x="${gx.toFixed(1)}" y="${H - pad.b + 18}" text-anchor="middle" font-size="11" fill="#475569">${x}</text>`;
    }
    for (let y = 20; y <= 30; y += 2) {
      const gy = sy(y);
      svg += `<line x1="${pad.l}" y1="${gy.toFixed(1)}" x2="${W - pad.r}" y2="${gy.toFixed(1)}" stroke="#E2E8F0" stroke-width="1" />`;
      svg += `<text x="${pad.l - 10}" y="${(gy + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="#475569">${y}</text>`;
    }

    // Reference quadrant dashed lines (x=75, y=26)
    svg += `<line x1="${qx.toFixed(1)}" y1="${pad.t}" x2="${qx.toFixed(1)}" y2="${H - pad.b}" stroke="#94A3B8" stroke-dasharray="4,4" stroke-width="1.2" />`;
    svg += `<line x1="${pad.l}" y1="${qy.toFixed(1)}" x2="${W - pad.r}" y2="${qy.toFixed(1)}" stroke="#94A3B8" stroke-dasharray="4,4" stroke-width="1.2" />`;
    // Quadrant headers cleanly positioned ABOVE the top gridline so dots never collide
    svg += `<text x="${W - pad.r}" y="${pad.t - 12}" text-anchor="end" font-size="11.5" font-weight="700" fill="#0D533B">雙強旗艦象限（學業 ≥ 75 ｜ 課外 ≥ 26）</text>`;
    svg += `<text x="${pad.l + 4}" y="${pad.t - 12}" text-anchor="start" font-size="11.5" font-weight="600" fill="#475569">課外特色領軍象限（課外 ≥ 26）</text>`;

    // Axes
    svg += `<line x1="${pad.l}" y1="${H - pad.b}" x2="${W - pad.r}" y2="${H - pad.b}" stroke="#334155" stroke-width="1.3" />`;
    svg += `<line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${H - pad.b}" stroke="#334155" stroke-width="1.3" />`;
    svg += `<text x="${(pad.l + W - pad.r) / 2}" y="${H - 10}" text-anchor="middle" font-size="12" font-weight="700" fill="#0B1E36">2026 公開試與升學五維綜合評分（滿分 100）</text>`;
    svg += `<text x="16" y="${(pad.t + H - pad.b) / 2}" text-anchor="middle" font-size="12" font-weight="700" fill="#0B1E36" transform="rotate(-90 16 ${(pad.t + H - pad.b) / 2})">課外活動六域總分（滿分 30）</text>`;

    // Compute plotted points first and reserve circle bounding boxes
    const placedBoxes = [];
    const nodes = pts.map((s) => {
      const cx = sx(s.academic.score_total);
      const cy = sy(s.eca.domain_total);
      placedBoxes.push({ x1: cx - 7, y1: cy - 7, x2: cx + 7, y2: cy + 7 });
      return { s, cx, cy, label: SHORT_NAMES[s.sid] || s.name };
    });

    const overlapArea = (a, b) => {
      const ox = Math.max(0, Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1));
      const oy = Math.max(0, Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1));
      return ox * oy;
    };

    // Candidate label offsets around each dot (dx, dy, textAnchor)
    const candidates = [
      [0, -11, "middle"],
      [0, 17, "middle"],
      [10, 4, "start"],
      [-10, 4, "end"],
      [10, -10, "start"],
      [-10, -10, "end"],
      [10, 17, "start"],
      [-10, 17, "end"],
      [0, -24, "middle"],
      [0, 29, "middle"],
      [16, -20, "start"],
      [-16, -20, "end"],
      [16, 26, "start"],
      [-16, 26, "end"],
      [0, -36, "middle"],
      [0, 41, "middle"],
    ];

    // Sort dense y-bands so collision resolver places labels cleanly
    const orderedNodes = [...nodes].sort((a, b) => a.cx - b.cx || b.cy - a.cy);
    const labelPlacements = {};

    orderedNodes.forEach(({ s, cx, cy, label }) => {
      const w = label.length * 10.6 + 6;
      const h = 14;
      let best = null;
      let bestPenalty = Infinity;

      for (let ci = 0; ci < candidates.length; ci++) {
        const [dx, dy, anchor] = candidates[ci];
        const lx = cx + dx;
        const ly = cy + dy;
        const x1 = anchor === "middle" ? lx - w / 2 : anchor === "start" ? lx : lx - w;
        const x2 = x1 + w;
        const y1 = ly - h + 2;
        const y2 = ly + 2;
        const box = { x1, y1, x2, y2 };

        let pen = ci * 0.8; // slight preference for closer positions
        // Penalize going outside inner plot frame heavily
        if (x1 < pad.l + 3) pen += 5000 + (pad.l + 3 - x1) * 50;
        if (x2 > W - pad.r + 12) pen += 5000 + (x2 - (W - pad.r + 12)) * 50;
        if (y1 < pad.t + 2) pen += 5000 + (pad.t + 2 - y1) * 50;
        if (y2 > H - pad.b - 2) pen += 5000 + (y2 - (H - pad.b - 2)) * 50;

        for (let pb of placedBoxes) {
          const oa = overlapArea(box, pb);
          if (oa > 0) pen += 200 + oa * 8;
        }
        if (pen < bestPenalty) {
          bestPenalty = pen;
          best = { lx, ly, anchor, box, dist: Math.hypot(dx, dy) };
        }
      }

      placedBoxes.push({
        x1: best.box.x1 - 2,
        y1: best.box.y1 - 2,
        x2: best.box.x2 + 2,
        y2: best.box.y2 + 2,
      });
      labelPlacements[s.sid] = best;
    });

    // Draw subtle leader lines first if a label was nudged away
    nodes.forEach(({ s, cx, cy }) => {
      const lp = labelPlacements[s.sid];
      if (lp && lp.dist > 19) {
        const tx = lp.anchor === "middle" ? lp.lx : lp.anchor === "start" ? lp.lx - 2 : lp.lx + 2;
        const ty = lp.ly - 4;
        svg += `<line x1="${cx.toFixed(1)}" y1="${cy.toFixed(1)}" x2="${tx.toFixed(1)}" y2="${ty.toFixed(1)}" stroke="#94A3B8" stroke-width="0.9" />`;
      }
    });

    // Draw interactive points + resolved labels
    nodes.forEach(({ s, cx, cy, label }) => {
      const lp = labelPlacements[s.sid];
      const g = fundingGroup(s.funding_type);
      const fill = g === "官立" ? "#7E2231" : g === "直資" ? "#9C7B38" : "#153154";

      svg += `<g class="scatter-pt" data-sid="${s.sid}" style="cursor:pointer;">`;
      svg += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="6" fill="${fill}" stroke="#FFFFFF" stroke-width="1.5" />`;
      svg += `<text x="${lp.lx.toFixed(1)}" y="${lp.ly.toFixed(1)}" text-anchor="${lp.anchor}" font-size="10.2" font-weight="600" fill="#0F172A">${esc(label)}</text>`;
      svg += `</g>`;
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
          <div>類別：${esc(s.funding_type)}｜${esc(s.academic.tier)}</div>
          <div>學業綜合：<b>${s.academic.score_total} / 100</b>（${esc(fmtRank(s.academic))}）</div>
          <div>課外六域：<b>${s.eca.domain_total} / 30</b>｜26/27 預算：${fmtWan(s.finance.budget_2627_total)}</div>
          <div style="margin-top:4px;color:#C6A45C;">點擊檢視完整單校實證檔案</div>
        `;
        tip.classList.remove("hidden");
        const rect = box.parentElement.getBoundingClientRect();
        const tx = Math.min(ev.clientX - rect.left + 14, rect.width - 280);
        const ty = Math.max(ev.clientY - rect.top - 10, 10);
        tip.style.left = tx + "px";
        tip.style.top = ty + "px";
      });
      el.addEventListener("mouseleave", () => tip.classList.add("hidden"));
      el.addEventListener("click", () => openDossier(el.dataset.sid));
    });
  }

  // ==================== TAB 2: ACADEMIC & DSE ====================
  function renderAcademic() {
    const q = document.getElementById("acad-search").value.trim().toLowerCase();
    const fFund = document.getElementById("acad-filter-funding").value;
    const fTier = document.getElementById("acad-filter-tier").value;
    const sortBy = document.getElementById("acad-sort").value;

    let list = SCHOOLS.filter((s) => {
      if (!matchFunding(s, fFund)) return false;
      if (fTier !== "all") {
        if (fTier === "未評級") {
          if (s.academic.score_total != null) return false;
        } else if (!s.academic.tier.includes(fTier)) return false;
      }
      if (q) {
        const hay = `${s.sid} ${s.name} ${s.en_name} ${s.track} ${s.academic.positioning} ${s.academic.metrics.elite_highlights} ${s.academic.metrics.degree_rate} ${s.academic.metrics.core_subjects}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === "sid") return a.sid.localeCompare(b.sid);
      if (sortBy === "eca_desc") return b.eca.domain_total - a.eca.domain_total || (a.academic.rank_num || 99) - (b.academic.rank_num || 99);
      if (sortBy === "score_desc") return (b.academic.score_total ?? -1) - (a.academic.score_total ?? -1);
      return (a.academic.rank_num || 99) - (b.academic.rank_num || 99) || a.sid.localeCompare(b.sid);
    });

    document.getElementById("acad-count-label").textContent = `顯示 ${list.length} / ${SCHOOLS.length} 所中學`;

    document.getElementById("acad-table-body").innerHTML = list
      .map((s) => {
        const ac = s.academic;
        const mt = ac.metrics;
        const dm = ac.dims;
        const dimTxt =
          ac.score_total != null
            ? `${dm.admission} / ${dm.elite} / ${dm.breadth} / ${dm.diversity} / ${dm.transparency}`
            : "資料從缺";
        return `<tr class="clickable-row" data-row-sid="${s.sid}">
          <td class="col-center" onclick="event.stopPropagation()">
            <input type="checkbox" data-compare-cb="${s.sid}" ${STATE.compareIds.includes(s.sid) ? "checked" : ""} aria-label="比較 ${esc(s.name)}" />
          </td>
          <td class="col-center">
            <strong>${esc(ac.rank_label)}</strong>
            ${ac.rank_range && ac.rank_range !== "—" ? `<span class="sub-caption">區間 ${esc(ac.rank_range)}</span>` : ""}
          </td>
          <td>
            <button type="button" class="school-name-btn" data-open-dossier="${s.sid}">${esc(s.sid)} ${esc(s.name)}</button>
            <span class="sub-caption">${esc(ac.banding_ref)}｜置信度：${esc(ac.confidence)}</span>
          </td>
          <td class="col-center">
            <span class="badge ${fundingBadgeClass(s.funding_type)}">${esc(fundingGroup(s.funding_type))}</span>
            <div style="margin-top:4px;"><span class="badge ${tierBadgeClass(ac.tier)}">${esc(ac.tier || "未評級")}</span></div>
          </td>
          <td>
            <div>${esc(s.moi)}</div>
            <span class="sub-caption">${esc(s.track)}</span>
          </td>
          <td class="col-right"><strong>${ac.score_total != null ? ac.score_total : "—"}</strong></td>
          <td class="col-right"><span class="dim-mini">${esc(dimTxt)}</span></td>
          <td>
            <div><strong>門檻：</strong>${esc(mt.dse_332a2 || "—")}</div>
            <div style="margin-top:3px;color:#334155;"><strong>學士：</strong>${esc(mt.degree_rate || "—")}</div>
          </td>
          <td>
            <div>${esc(mt.elite_highlights || ac.positioning)}</div>
          </td>
          <td class="col-center"><strong>${s.eca.domain_total}</strong><span class="sub-caption">/ 30</span></td>
        </tr>`;
      })
      .join("");

    // Dual track table
    document.getElementById("dual-track-tbody").innerHTML = DATA.dual_track
      .map(
        (d) => `<tr class="clickable-row" data-row-sid="${d.sid}">
          <td><button type="button" class="school-name-btn" data-open-dossier="${d.sid}">${esc(d.sid)} ${esc(d.name)}</button></td>
          <td>${esc(d.structure)}</td>
          <td>${esc(d.intl_track)}</td>
          <td>${esc(d.dse_track)}</td>
          <td>${esc(d.combined_outcomes)}</td>
          <td>${esc(d.selection_key)}</td>
          <td class="col-center"><strong>${esc(d.overall_rank)}</strong><span class="sub-caption">純DSE：${esc(d.pure_dse_rank)}</span></td>
        </tr>`
      )
      .join("");
  }

  // ==================== TAB 3: SIX ECA DOMAINS ====================
  function renderECA() {
    const q = document.getElementById("eca-search").value.trim().toLowerCase();
    const fFund = document.getElementById("eca-filter-funding").value;
    const area = document.getElementById("eca-content-area");

    const filtered = SCHOOLS.filter((s) => {
      if (!matchFunding(s, fFund)) return false;
      if (q) {
        const hay = `${s.sid} ${s.name} ${Object.values(s.eca.six_domains).join(" ")} ${s.eca.flagship_strengths.join(" ")} ${s.eca.strategic_shift_2627}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (STATE.ecaDomain === "matrix") {
      const sorted = [...filtered].sort((a, b) => b.eca.domain_total - a.eca.domain_total || a.sid.localeCompare(b.sid));
      area.innerHTML = `
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th class="col-center" style="width:46px;">比較</th>
                <th class="col-center" style="width:48px;">編號</th>
                <th style="min-width:190px;">學校名稱</th>
                <th class="col-center" style="width:70px;">類別</th>
                <th class="col-center" style="width:74px;">體育健康</th>
                <th class="col-center" style="width:74px;">音樂演藝</th>
                <th class="col-center" style="width:74px;">STEAM</th>
                <th class="col-center" style="width:74px;">語文文化</th>
                <th class="col-center" style="width:74px;">領袖服務</th>
                <th class="col-center" style="width:74px;">境外交流</th>
                <th class="col-center" style="width:86px;white-space:nowrap;">六域總分</th>
                <th style="min-width:260px;">最具辨識度之旗艦強項（摘要）</th>
              </tr>
            </thead>
            <tbody>
              ${sorted
                .map((s) => {
                  const r = s.eca.domain_ratings;
                  return `<tr class="clickable-row" data-row-sid="${s.sid}">
                    <td class="col-center" onclick="event.stopPropagation()">
                      <input type="checkbox" data-compare-cb="${s.sid}" ${STATE.compareIds.includes(s.sid) ? "checked" : ""} />
                    </td>
                    <td class="col-center">${esc(s.sid)}</td>
                    <td>
                      <button type="button" class="school-name-btn" data-open-dossier="${s.sid}">${esc(s.name)}</button>
                      <span class="sub-caption">${esc(s.moi)}｜學業：${esc(fmtRank(s.academic))}</span>
                    </td>
                    <td class="col-center"><span class="badge ${fundingBadgeClass(s.funding_type)}">${esc(fundingGroup(s.funding_type))}</span></td>
                    <td class="col-center">${ratingChip(r.sports)}</td>
                    <td class="col-center">${ratingChip(r.arts)}</td>
                    <td class="col-center">${ratingChip(r.steam)}</td>
                    <td class="col-center">${ratingChip(r.language_culture)}</td>
                    <td class="col-center">${ratingChip(r.leadership_service)}</td>
                    <td class="col-center">${ratingChip(r.exchanges)}</td>
                    <td class="col-center" style="white-space:nowrap;"><strong>${s.eca.domain_total}</strong> / 30</td>
                    <td>${esc(s.eca.flagship_strengths[0] || "")}</td>
                  </tr>`;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      `;
    } else {
      const dom = DOMAINS.find((d) => d.key === STATE.ecaDomain);
      const sorted = [...filtered].sort(
        (a, b) => b.eca.domain_ratings[dom.key] - a.eca.domain_ratings[dom.key] || b.eca.domain_total - a.eca.domain_total || a.sid.localeCompare(b.sid)
      );
      const c5 = sorted.filter((s) => s.eca.domain_ratings[dom.key] === 5).length;
      const c4 = sorted.filter((s) => s.eca.domain_ratings[dom.key] === 4).length;

      area.innerHTML = `
        <div class="summary-strip">
          <div class="strip-item">專題範疇：<strong>${esc(dom.label)}</strong></div>
          <div class="strip-item">5 分區內領軍旗艦：<strong>${c5} 校</strong></div>
          <div class="strip-item">4 分強項發展校：<strong>${c4} 校</strong></div>
          <div class="strip-item">符合篩選總校數：<strong>${sorted.length} 校</strong></div>
        </div>
        <div class="domain-leader-grid">
          ${sorted
            .map((s) => {
              const score = s.eca.domain_ratings[dom.key];
              return `<article class="domain-card ${score === 5 ? "tier-5" : ""}">
                <div class="domain-card-head">
                  <div>
                    <button type="button" class="school-name-btn" data-open-dossier="${s.sid}">${esc(s.sid)} ${esc(s.name)}</button>
                    <span class="sub-caption">${esc(s.funding_type)}｜${esc(s.moi)}｜六域總分 ${s.eca.domain_total}/30</span>
                  </div>
                  <div style="display:flex;align-items:center;gap:6px;">
                    ${ratingChip(score)}
                    <button type="button" class="btn btn-secondary btn-sm" data-open-dossier="${s.sid}">檔案</button>
                  </div>
                </div>
                <p>${esc(s.eca.six_domains[dom.textKey])}</p>
              </article>`;
            })
            .join("")}
        </div>
      `;
    }
  }

  // ==================== TAB 4: FINANCE ====================
  function renderFinanceChart() {
    const mode = document.getElementById("fin-chart-mode").value;
    let items = SCHOOLS.map((s) => {
      const f = s.finance;
      const yoy = f.actual_2526_total && f.budget_2627_total ? ((f.budget_2627_total - f.actual_2526_total) / f.actual_2526_total) * 100 : null;
      return {
        sid: s.sid,
        name: s.name,
        a25: f.actual_2526_total,
        b26: f.budget_2627_total,
        nl25: f.actual_2526_nonlocal_combined,
        yoy,
      };
    });

    if (mode === "budget2627") {
      items = items.filter((x) => x.b26 != null).sort((a, b) => b.b26 - a.b26);
    } else if (mode === "actual2526") {
      items = items.filter((x) => x.a25 != null).sort((a, b) => b.a25 - a.a25);
    } else if (mode === "nonlocal2526") {
      items = items.filter((x) => x.nl25 != null && x.nl25 > 0).sort((a, b) => b.nl25 - a.nl25);
    } else {
      items = items.filter((x) => x.yoy != null).sort((a, b) => b.yoy - a.yoy);
    }

    const rowH = mode === "budget2627" || mode === "actual2526" ? 38 : 28;
    const W = 1120;
    const padL = 235, padR = 140, padT = 34, padB = 22;
    const H = padT + items.length * rowH + padB;

    let svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;min-width:740px;height:auto;display:block;">`;

    if (mode === "budget2627" || mode === "actual2526") {
      const maxVal = Math.max(...items.map((x) => Math.max(x.a25 || 0, x.b26 || 0)), 1000000);
      const sx = (v) => padL + (v / maxVal) * (W - padL - padR);

      // Legend at top
      svg += `<rect x="${padL}" y="6" width="12" height="10" fill="#153154" /><text x="${padL + 17}" y="15" font-size="11.5" font-weight="600" fill="#1E293B">2025–2026 核實總實支</text>`;
      svg += `<rect x="${padL + 175}" y="6" width="12" height="10" fill="#9C7B38" /><text x="${padL + 192}" y="15" font-size="11.5" font-weight="600" fill="#1E293B">2026–2027 預算總額</text>`;

      items.forEach((it, i) => {
        const y = padT + i * rowH;
        svg += `<g style="cursor:pointer;" data-open-dossier="${it.sid}">`;
        svg += `<text x="${padL - 10}" y="${y + 19}" text-anchor="end" font-size="11.5" font-weight="600" fill="#0B1E36">${esc(it.sid)} ${esc(it.name)}</text>`;
        if (it.a25 != null) {
          const w1 = Math.max(2, sx(it.a25) - padL);
          svg += `<rect x="${padL}" y="${y + 2}" width="${w1.toFixed(1)}" height="11" fill="#153154" />`;
          svg += `<text x="${(padL + w1 + 6).toFixed(1)}" y="${y + 11.5}" font-size="10.2" fill="#334155">25/26: ${fmtWan(it.a25)}</text>`;
        }
        if (it.b26 != null) {
          const w2 = Math.max(2, sx(it.b26) - padL);
          svg += `<rect x="${padL}" y="${y + 17}" width="${w2.toFixed(1)}" height="11" fill="#9C7B38" />`;
          svg += `<text x="${(padL + w2 + 6).toFixed(1)}" y="${y + 26.5}" font-size="10.2" font-weight="600" fill="#6E5118">26/27: ${fmtWan(it.b26)}</text>`;
        }
        svg += `</g>`;
      });
    } else if (mode === "nonlocal2526") {
      const maxVal = Math.max(...items.map((x) => x.nl25 || 0), 100000);
      const sx = (v) => padL + (v / maxVal) * (W - padL - padR);
      svg += `<text x="${padL}" y="16" font-size="11.5" font-weight="700" fill="#0B1E36">2025–2026 境外交流總實支（合併 LWL 1.2 ＋ 獨立舊姊妹津貼分帳）</text>`;
      items.forEach((it, i) => {
        const y = padT + i * rowH;
        const w = Math.max(2, sx(it.nl25) - padL);
        svg += `<g style="cursor:pointer;" data-open-dossier="${it.sid}">`;
        svg += `<text x="${padL - 10}" y="${y + 15}" text-anchor="end" font-size="11.5" font-weight="600" fill="#0B1E36">${esc(it.sid)} ${esc(it.name)}</text>`;
        svg += `<rect x="${padL}" y="${y + 4}" width="${w.toFixed(1)}" height="14" fill="#234770" />`;
        svg += `<text x="${(padL + w + 6).toFixed(1)}" y="${y + 15}" font-size="10.5" font-weight="600" fill="#1E293B">HK$${fmtHKD(it.nl25, 0)}</text>`;
        svg += `</g>`;
      });
    } else {
      // YoY % bar chart (cap display bar at 200% so True Light/Logos 1858% doesn't squash everyone else)
      const capPos = 150, capNeg = -50;
      const zeroX = padL + ((0 - capNeg) / (capPos - capNeg)) * (W - padL - padR);
      svg += `<text x="${padL}" y="16" font-size="11.5" font-weight="700" fill="#0B1E36">2026–2027 預算較 2025–2026 核實實支按年變動幅度（條寬視覺封頂 +150%，右端標示實際百分比）</text>`;
      svg += `<line x1="${zeroX.toFixed(1)}" y1="${padT - 4}" x2="${zeroX.toFixed(1)}" y2="${H - padB}" stroke="#334155" stroke-width="1.2" />`;
      items.forEach((it, i) => {
        const y = padT + i * rowH;
        const clamped = Math.max(capNeg, Math.min(capPos, it.yoy));
        const endX = padL + ((clamped - capNeg) / (capPos - capNeg)) * (W - padL - padR);
        const bx = Math.min(zeroX, endX);
        const bw = Math.max(2, Math.abs(endX - zeroX));
        const col = it.yoy >= 0 ? "#0D533B" : "#7E2231";
        svg += `<g style="cursor:pointer;" data-open-dossier="${it.sid}">`;
        svg += `<text x="${padL - 10}" y="${y + 15}" text-anchor="end" font-size="11.5" font-weight="600" fill="#0B1E36">${esc(it.sid)} ${esc(it.name)}</text>`;
        svg += `<rect x="${bx.toFixed(1)}" y="${y + 4}" width="${bw.toFixed(1)}" height="14" fill="${col}" />`;
        const lblX = it.yoy >= 0 ? endX + 6 : bx - 6;
        const anchor = it.yoy >= 0 ? "start" : "end";
        svg += `<text x="${lblX.toFixed(1)}" y="${y + 15}" text-anchor="${anchor}" font-size="10.5" font-weight="700" fill="${col}">${it.yoy >= 0 ? "+" : ""}${it.yoy.toFixed(1)}%</text>`;
        svg += `</g>`;
      });
    }

    svg += "</svg>";
    document.getElementById("fin-chart-container").innerHTML = svg;
  }

  function renderFinanceTable() {
    const q = document.getElementById("fin-search").value.trim().toLowerCase();
    const fFund = document.getElementById("fin-filter-funding").value;
    const fStat = document.getElementById("fin-filter-status").value;

    const list = SCHOOLS.filter((s) => {
      if (!matchFunding(s, fFund)) return false;
      if (fStat === "both" && !(s.doc_badge_2526 === "完備" && s.doc_badge_2627 === "完備")) return false;
      if (fStat === "partial" && !(s.doc_badge_2526 === "部分公開" || s.doc_badge_2627 === "部分公開")) return false;
      if (fStat === "missing" && !(s.doc_badge_2526 === "尚未上載" && s.doc_badge_2627 === "尚未上載")) return false;
      if (q) {
        const f = s.finance;
        const hay = `${s.sid} ${s.name} ${f.actual_2526_note} ${f.budget_2627_note} ${Object.values(f.other_grants).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    let sum25 = 0, sum25L = 0, sum25N = 0, sum26 = 0, sumESL = 0;

    document.getElementById("fin-table-body").innerHTML = list
      .map((s) => {
        const f = s.finance;
        if (f.actual_2526_total != null) sum25 += f.actual_2526_total;
        if (f.actual_2526_local != null) sum25L += f.actual_2526_local;
        if (f.actual_2526_nonlocal_combined != null) sum25N += f.actual_2526_nonlocal_combined;
        if (f.budget_2627_total != null) sum26 += f.budget_2627_total;
        if (f.eslasg_2627_num != null) sumESL += f.eslasg_2627_num;

        let yoyHtml = "—";
        if (f.actual_2526_total && f.budget_2627_total) {
          const pct = ((f.budget_2627_total - f.actual_2526_total) / f.actual_2526_total) * 100;
          yoyHtml = `<span class="${pct >= 0 ? "yoy-pos" : "yoy-neg"}">${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%</span>`;
        }

        return `<tr class="clickable-row" data-row-sid="${s.sid}">
          <td class="col-center">${esc(s.sid)}</td>
          <td>
            <button type="button" class="school-name-btn" data-open-dossier="${s.sid}">${esc(s.name)}</button>
            <span class="sub-caption">${esc(s.funding_type)}</span>
          </td>
          <td class="col-center"><span class="badge ${docBadgeClass(s.doc_badge_2526)}">${esc(s.doc_badge_2526)}</span></td>
          <td class="col-center"><span class="badge ${docBadgeClass(s.doc_badge_2627)}">${esc(s.doc_badge_2627)}</span></td>
          <td class="col-right"><strong>${fmtHKD(f.actual_2526_total, 2)}</strong></td>
          <td class="col-right">${fmtHKD(f.actual_2526_local, 0)}</td>
          <td class="col-right">${fmtHKD(f.actual_2526_nonlocal_combined, 0)}</td>
          <td class="col-right"><strong>${fmtHKD(f.budget_2627_total, 2)}</strong></td>
          <td class="col-right">${yoyHtml}</td>
          <td class="col-right">${fmtHKD(f.eslasg_2627_num, 0)}</td>
          <td>
            <div style="font-size:11.5px;color:#334155;">${esc(f.other_grants.mvpa60.slice(0, 95))}${f.other_grants.mvpa60.length > 95 ? "…" : ""}</div>
          </td>
        </tr>`;
      })
      .join("");

    document.getElementById("fin-summary-tfoot").innerHTML = `
      <tr>
        <td colspan="4">篩選結果合計（共 ${list.length} 校，僅計已公開數值）</td>
        <td class="col-right">${fmtHKD(sum25, 2)}</td>
        <td class="col-right">${fmtHKD(sum25L, 0)}</td>
        <td class="col-right">${fmtHKD(sum25N, 0)}</td>
        <td class="col-right">${fmtHKD(sum26, 2)}</td>
        <td class="col-right">—</td>
        <td class="col-right">${fmtHKD(sumESL, 0)}</td>
        <td>點選任何學校可閱讀完整去重核帳說明與全套津貼</td>
      </tr>
    `;
  }

  // ==================== TAB 5: EXCHANGES ====================
  function renderExchanges() {
    const q = document.getElementById("ex-search").value.trim().toLowerCase();
    const fReg = document.getElementById("ex-filter-region").value;

    const list = SCHOOLS.filter((s) => {
      if (fReg !== "all" && !s.exchanges.regions.includes(fReg)) return false;
      if (q) {
        const hay = `${s.sid} ${s.name} ${s.exchanges.sister_schools.join(" ")} ${s.exchanges.exchanges_2526.join(" ")} ${s.exchanges.exchanges_2627.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sisSum = list.reduce((acc, s) => acc + s.exchanges.sister_count, 0);
    const overseasCount = list.filter((s) => s.exchanges.regions.includes("海外及亞太歐美")).length;

    document.getElementById("ex-summary-strip").innerHTML = `
      <div class="strip-item">符合條件學校：<strong>${list.length} 所</strong></div>
      <div class="strip-item">已具名姊妹學校：<strong>${sisSum} 所次</strong></div>
      <div class="strip-item">具海外（歐美澳紐日韓星等）交流紀錄：<strong>${overseasCount} 校</strong></div>
    `;

    document.getElementById("ex-table-body").innerHTML = list
      .map((s) => {
        const ex = s.exchanges;
        const sisHtml = ex.sister_schools.length
          ? `<ul class="compact-list">${ex.sister_schools.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`
          : `<span class="sub-caption">官網文件未具名列出</span>`;
        const e25Html = `<ul class="compact-list">${ex.exchanges_2526.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
        const e26Html = `<ul class="compact-list">${ex.exchanges_2627.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;

        return `<tr class="clickable-row" data-row-sid="${s.sid}">
          <td class="col-center">${esc(s.sid)}</td>
          <td>
            <button type="button" class="school-name-btn" data-open-dossier="${s.sid}">${esc(s.name)}</button>
            <span class="sub-caption">${esc(s.funding_type)}｜${ex.regions.map((r) => esc(r)).join(" · ")}</span>
          </td>
          <td class="col-center">${ratingChip(s.eca.domain_ratings.exchanges)}</td>
          <td class="col-center"><strong>${ex.sister_count}</strong></td>
          <td>${sisHtml}</td>
          <td>${e25Html}</td>
          <td>${e26Html}</td>
        </tr>`;
      })
      .join("");
  }

  // ==================== TAB 6: PROFILES ====================
  function renderProfiles() {
    const q = document.getElementById("prof-search").value.trim().toLowerCase();
    const fFund = document.getElementById("prof-filter-funding").value;
    const fTier = document.getElementById("prof-filter-tier").value;
    const sortBy = document.getElementById("prof-sort").value;

    let list = SCHOOLS.filter((s) => {
      if (!matchFunding(s, fFund)) return false;
      if (fTier !== "all") {
        if (fTier === "未評級") {
          if (s.academic.score_total != null) return false;
        } else if (!s.academic.tier.includes(fTier)) return false;
      }
      if (q) {
        const hay = `${s.sid} ${s.name} ${s.en_name} ${s.eca.flagship_strengths.join(" ")} ${s.exchanges.sister_schools.join(" ")} ${s.academic.positioning}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === "rank") return (a.academic.rank_num || 99) - (b.academic.rank_num || 99);
      if (sortBy === "eca_desc") return b.eca.domain_total - a.eca.domain_total || a.sid.localeCompare(b.sid);
      if (sortBy === "budget_desc") return (b.finance.budget_2627_total ?? -1) - (a.finance.budget_2627_total ?? -1);
      return a.sid.localeCompare(b.sid);
    });

    document.getElementById("prof-count-label").textContent = `顯示 ${list.length} / ${SCHOOLS.length} 所中學`;

    document.getElementById("prof-grid").innerHTML = list
      .map((s) => {
        const r = s.eca.domain_ratings;
        const ac = s.academic;
        return `<article class="profile-card">
          <div class="profile-card-top">
            <div class="profile-head-row">
              <div>
                <h3 class="profile-name">${esc(s.sid)}. ${esc(s.name)}</h3>
                <div class="profile-en">${esc(s.en_name)}</div>
              </div>
              <span class="badge ${tierBadgeClass(ac.tier)}">${ac.rank_num ? `第 ${ac.rank_num} 位` : "未評級"}</span>
            </div>
            <div class="profile-badges">
              <span class="badge ${fundingBadgeClass(s.funding_type)}">${esc(s.funding_type)}</span>
              <span class="badge badge-tier3">${esc(s.moi)}</span>
              <span class="badge ${docBadgeClass(s.doc_badge_2526)}">25/26:${esc(s.doc_badge_2526)}</span>
            </div>
          </div>
          <div class="profile-card-body">
            <div class="profile-kpi-row">
              <div class="p-kpi"><span>學業總分</span><strong>${ac.score_total != null ? ac.score_total + "/100" : "從缺"}</strong></div>
              <div class="p-kpi"><span>課外六域</span><strong>${s.eca.domain_total}/30</strong></div>
              <div class="p-kpi"><span>26-27 預算</span><strong>${fmtWan(s.finance.budget_2627_total)}</strong></div>
            </div>
            <div class="profile-domains-mini">
              ${DOMAINS.map((d) => `<div class="d-mini r-${r[d.key]}">${d.short.slice(0, 2)}<b>${r[d.key]}</b></div>`).join("")}
            </div>
            <ul class="profile-highlights">
              ${s.eca.flagship_strengths.slice(0, 2).map((x) => `<li>${esc(x)}</li>`).join("")}
            </ul>
          </div>
          <div class="profile-card-footer">
            <label class="compare-check">
              <input type="checkbox" data-compare-cb="${s.sid}" ${STATE.compareIds.includes(s.sid) ? "checked" : ""} />
              加入並排比較
            </label>
            <button type="button" class="btn btn-primary btn-sm" data-open-dossier="${s.sid}">檢視完整檔案</button>
          </div>
        </article>`;
      })
      .join("");
  }

  // ==================== TAB 7: GUIDE & AUDIT ====================
  function renderGuideAndAudit() {
    // Talent tabs
    const tTabs = document.getElementById("talent-tabs");
    tTabs.innerHTML = DATA.talent_profiles
      .map(
        (tp) => `<button type="button" class="talent-tab-btn ${tp.id === STATE.talentId ? "active" : ""}" data-talent-id="${tp.id}">${esc(tp.title)}</button>`
      )
      .join("");

    const activeTp = DATA.talent_profiles.find((x) => x.id === STATE.talentId) || DATA.talent_profiles[0];
    document.getElementById("talent-detail-panel").innerHTML = `
      <h3 class="section-title" style="font-size:16px;">${esc(activeTp.title)}</h3>
      <p style="margin:4px 0 0;font-size:12.5px;color:#475569;">${esc(activeTp.summary)}</p>
      <p class="talent-guidance"><strong>實證選校建議：</strong>${esc(activeTp.guidance)}</p>
      <div class="talent-school-grid">
        ${activeTp.school_ids
          .map((sid) => {
            const s = SCHOOL_MAP[sid];
            return `<div class="talent-school-item" data-open-dossier="${sid}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">
                <strong style="color:#0B1E36;font-size:13px;">${esc(s.sid)} ${esc(s.name)}</strong>
                <span class="badge ${fundingBadgeClass(s.funding_type)}">${esc(fundingGroup(s.funding_type))}</span>
              </div>
              <div style="font-size:11.5px;color:#475569;margin-bottom:5px;">學業：${esc(fmtRank(s.academic))}｜課外：${s.eca.domain_total}/30｜26/27：${fmtWan(s.finance.budget_2627_total)}</div>
              <div style="font-size:12px;color:#334155;">${esc(s.eca.flagship_strengths[0])}</div>
            </div>`;
          })
          .join("")}
      </div>
    `;

    // Methodology
    document.getElementById("methodology-list").innerHTML = DATA.methodology
      .map(
        (m) => `<div class="method-item">
          <div class="method-cat">${esc(m.category)}</div>
          <h4>${esc(m.item)}</h4>
          <p>${esc(m.detail)}</p>
        </div>`
      )
      .join("");

    // Populate school filter once
    const schSel = document.getElementById("pdf-filter-school");
    if (schSel.options.length === 1) {
      SCHOOLS.forEach((s) => {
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

    const list = DATA.pdfs.filter((p) => {
      if (pack !== "all" && p.pack !== pack) return false;
      if (sid !== "all" && p.sid !== sid) return false;
      if (q) {
        const hay = `${p.sid} ${p.school} ${p.category} ${p.filename} ${p.subfolder}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    document.getElementById("pdf-count-label").textContent = `顯示 ${list.length} / ${DATA.pdfs.length} 份已驗證 PDF`;

    document.getElementById("pdf-table-body").innerHTML = list
      .map(
        (p, idx) => `<tr>
          <td class="col-center">${idx + 1}</td>
          <td class="col-center">${esc(p.sid)}</td>
          <td><button type="button" class="school-name-btn" data-open-dossier="${p.sid}">${esc(p.school)}</button></td>
          <td>${esc(p.pack)}</td>
          <td><span class="badge badge-tier3">${esc(p.category)}</span></td>
          <td style="word-break:break-all;">${esc(p.filename)}</td>
          <td class="col-right">${fmtHKD(p.pages, 0)}</td>
          <td class="col-right">${fmtHKD(p.size_kb, 0)}</td>
        </tr>`
      )
      .join("");
  }

  // ==================== SINGLE SCHOOL DOSSIER MODAL ====================
  function openDossier(sid, initialTab = "eca") {
    const s = SCHOOL_MAP[sid];
    if (!s) return;
    STATE.dossierSid = sid;
    STATE.dossierTab = initialTab;
    renderDossierModal();
    document.getElementById("dossier-modal").classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closeDossier() {
    document.getElementById("dossier-modal").classList.add("hidden");
    document.body.style.overflow = "";
  }

  function renderDossierModal() {
    const s = SCHOOL_MAP[STATE.dossierSid];
    const ac = s.academic;
    const f = s.finance;
    const r = s.eca.domain_ratings;
    const isCmp = STATE.compareIds.includes(s.sid);
    const radar = buildRadarSVG([{ label: s.name, ratings: r, color: "#153154", fillOpacity: 0.24 }], 236);
    const schoolPdfs = DATA.pdfs.filter((p) => p.sid === s.sid);

    let tabBody = "";
    if (STATE.dossierTab === "eca") {
      tabBody = `
        <h4 style="margin:0 0 10px;color:#0B1E36;font-family:var(--font-serif);">四大旗艦課外強項</h4>
        <ul class="compact-list" style="margin-bottom:16px;font-size:13px;">
          ${s.eca.flagship_strengths.map((x) => `<li>${esc(x)}</li>`).join("")}
        </ul>
        <div class="table-wrap" style="margin-bottom:16px;">
          <table class="data-table">
            <thead>
              <tr>
                <th style="width:190px;">課外活動範疇</th>
                <th class="col-center" style="width:76px;">評級</th>
                <th>實證深度剖析（整合 25–26 校務報告、LWL 報告及 26–27 計劃）</th>
              </tr>
            </thead>
            <tbody>
              ${DOMAINS.map(
                (d) => `<tr>
                  <td><strong>${esc(d.label)}</strong></td>
                  <td class="col-center">${ratingChip(r[d.key])}</td>
                  <td>${esc(s.eca.six_domains[d.textKey])}</td>
                </tr>`
              ).join("")}
            </tbody>
          </table>
        </div>
        <div class="kv-box">
          <h5>2026–2027 課外活動策略轉向</h5>
          <p>${esc(s.eca.strategic_shift_2627)}</p>
        </div>
      `;
    } else if (STATE.dossierTab === "dse") {
      const mt = ac.metrics;
      const vb = ac.verbatim;
      tabBody = `
        <div class="kv-grid">
          <div class="kv-box"><h5>綜合定位與評語</h5><p>${esc(ac.positioning)}</p></div>
          <div class="kv-box"><h5>五維度細分（總分 ${ac.score_total ?? "從缺"} / 100）</h5><p>升學門檻 ${ac.dims.admission ?? "—"}/30｜拔尖成果 ${ac.dims.elite ?? "—"}/25｜學科厚度 ${ac.dims.breadth ?? "—"}/25｜多元課程 ${ac.dims.diversity ?? "—"}/10｜透明走勢 ${ac.dims.transparency ?? "—"}/10（合理排名區間：${esc(ac.rank_range)}；純 DSE 參考：${esc(ac.pure_dse_ref)}）</p></div>
          <div class="kv-box"><h5>332A2 / 222A2 門檻與大學學士取錄</h5><p><strong>大學門檻：</strong>${esc(mt.dse_332a2)}<br/><strong>副學位門檻：</strong>${esc(mt.dse_222a2)}<br/><strong>學士取錄：</strong>${esc(mt.degree_rate)}<br/><strong>總升學：</strong>${esc(mt.subdeg_total)}</p></div>
          <div class="kv-box"><h5>核心四科與全科表現</h5><p><strong>核心四科：</strong>${esc(mt.core_subjects)}<br/><strong>全科厚度：</strong>${esc(mt.all_subjects)}</p></div>
          <div class="kv-box"><h5>2026 拔尖亮點（狀元／醫科／SNDAS／國際軌）</h5><p>${esc(mt.elite_highlights)}</p></div>
          <div class="kv-box"><h5>須留意事項與數據限制</h5><p>${esc(mt.caveats)}<br/><span class="sub-caption">數據出處：${esc(mt.sources)}</span></p></div>
        </div>
        <h4 style="margin:14px 0 6px;color:#0B1E36;font-family:var(--font-serif);">2026 文憑試官方網頁完整逐字原文摘錄</h4>
        <div style="font-size:12px;color:#475569;margin-bottom:8px;">
          公布分類：<strong>${esc(vb.pub_class)}</strong>｜形式：${esc(vb.pub_form)}｜日期：${esc(vb.pub_date)}
          ${vb.pub_urls.length ? "｜" + vb.pub_urls.map((u, i) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">官方來源連結 ${i + 1}</a>`).join(" · ") : ""}
        </div>
        <div class="verbatim-box">${esc(vb.web_verbatim || "（無網頁文字）")}</div>
        ${vb.asr_supplement && vb.asr_supplement !== "—" ? `<div class="kv-box" style="margin-top:10px;"><h5>2025–2026 校務報告 PDF 補充摘錄</h5><p>${esc(vb.asr_supplement)}</p></div>` : ""}
      `;
    } else if (STATE.dossierTab === "finance") {
      tabBody = `
        <div class="kv-grid">
          <div class="kv-box">
            <h5>2025–2026 LWLSSG 核實總實支：HK$${fmtHKD(f.actual_2526_total, 2)}</h5>
            <p><strong>文件狀態：</strong>${esc(s.doc_status_2526)}<br/><strong>核帳明細：</strong>${esc(f.actual_2526_note)}</p>
          </div>
          <div class="kv-box">
            <h5>2026–2027 LWLSSG 預算總額：HK$${fmtHKD(f.budget_2627_total, 2)}</h5>
            <p><strong>文件狀態：</strong>${esc(s.doc_status_2627)}<br/><strong>預算明細：</strong>${esc(f.budget_2627_note)}</p>
          </div>
          <div class="kv-box"><h5>MVPA60 校園體育津貼</h5><p>${esc(f.other_grants.mvpa60)}</p></div>
          <div class="kv-box"><h5>2026–2027 ESLASG 優化校本學習活動支援津貼</h5><p>${esc(f.other_grants.eslasg_2627)}</p></div>
          <div class="kv-box"><h5>2025–2026 SASG 學生活動支援津貼</h5><p>${esc(f.other_grants.sasg_2526)}</p></div>
          <div class="kv-box"><h5>2025–2026 SBG 校本課後學習及其他專項</h5><p><strong>SBG：</strong>${esc(f.other_grants.sbg_2526)}<br/><strong>其他專項：</strong>${esc(f.other_grants.other)}</p></div>
        </div>
      `;
    } else if (STATE.dossierTab === "exchanges") {
      const ex = s.exchanges;
      tabBody = `
        <div class="kv-box" style="margin-bottom:12px;">
          <h5>已具名內地及海外姊妹學校（共 ${ex.sister_count} 所）</h5>
          ${ex.sister_schools.length ? `<ul class="compact-list" style="font-size:13px;">${ex.sister_schools.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "<p>官網公開文件未具名列出姊妹學校名單。</p>"}
        </div>
        <div class="kv-grid">
          <div class="kv-box">
            <h5>2025–2026 境外交流實錄</h5>
            <ul class="compact-list" style="font-size:12.5px;">${ex.exchanges_2526.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
          </div>
          <div class="kv-box">
            <h5>2026–2027 境外交流規劃</h5>
            <ul class="compact-list" style="font-size:12.5px;">${ex.exchanges_2627.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
          </div>
        </div>
      `;
    } else {
      tabBody = `
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th style="width:185px;">文獻集</th>
                <th style="width:130px;">類別代碼</th>
                <th>官方 PDF 檔案名稱</th>
                <th class="col-right" style="width:66px;">頁數</th>
                <th class="col-right" style="width:80px;">大小 (KB)</th>
              </tr>
            </thead>
            <tbody>
              ${schoolPdfs
                .map(
                  (p) => `<tr>
                    <td>${esc(p.pack)}</td>
                    <td><span class="badge badge-tier3">${esc(p.category)}</span></td>
                    <td>${esc(p.filename)}</td>
                    <td class="col-right">${fmtHKD(p.pages, 0)}</td>
                    <td class="col-right">${fmtHKD(p.size_kb, 0)}</td>
                  </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>
      `;
    }

    document.getElementById("dossier-modal-content").innerHTML = `
      <div class="dossier-header">
        <div>
          <h2 class="dossier-title" id="dossier-title">${esc(s.sid)}. ${esc(s.name)}</h2>
          <div class="dossier-en">${esc(s.en_name)} · <a href="${esc(s.website)}" target="_blank" rel="noopener noreferrer">訪問學校官方網站 ↗</a></div>
          <div class="profile-badges">
            <span class="badge ${fundingBadgeClass(s.funding_type)}">${esc(s.funding_type)}</span>
            <span class="badge badge-tier3">${esc(s.moi_detail || s.moi)}</span>
            <span class="badge badge-tier3">${esc(s.track)}</span>
            <span class="badge ${tierBadgeClass(ac.tier)}">${esc(ac.tier)}（${esc(fmtRank(ac))}）</span>
            <button type="button" class="btn ${isCmp ? "btn-primary" : "btn-secondary"} btn-sm" id="btn-dossier-toggle-cmp">${isCmp ? "已加入並排比較 ✓" : "+ 加入並排比較"}</button>
          </div>
          <div class="dossier-metrics-strip">
            <div class="d-stat"><span>學業綜合評分</span><strong>${ac.score_total != null ? ac.score_total + " / 100" : "資料從缺"}</strong></div>
            <div class="d-stat"><span>課外六域總分</span><strong>${s.eca.domain_total} / 30</strong></div>
            <div class="d-stat"><span>25–26 核實實支</span><strong>${fmtWan(f.actual_2526_total)}</strong></div>
            <div class="d-stat"><span>26–27 預算總額</span><strong>${fmtWan(f.budget_2627_total)}</strong></div>
          </div>
        </div>
        <div class="dossier-radar-box">
          ${radar}
          <div style="font-size:11px;color:#64748B;">六大課外活動範疇評級雷達（滿分 5）</div>
        </div>
      </div>

      <div class="dossier-tabs">
        <button type="button" class="dossier-tab ${STATE.dossierTab === "eca" ? "active" : ""}" data-dtab="eca">課外活動六大範疇與強項</button>
        <button type="button" class="dossier-tab ${STATE.dossierTab === "dse" ? "active" : ""}" data-dtab="dse">2026 DSE 表現與官網原文</button>
        <button type="button" class="dossier-tab ${STATE.dossierTab === "finance" ? "active" : ""}" data-dtab="finance">津貼財政與專項明細</button>
        <button type="button" class="dossier-tab ${STATE.dossierTab === "exchanges" ? "active" : ""}" data-dtab="exchanges">姊妹學校與境外交流 (${s.exchanges.sister_count})</button>
        <button type="button" class="dossier-tab ${STATE.dossierTab === "pdfs" ? "active" : ""}" data-dtab="pdfs">已驗證官方 PDF (${schoolPdfs.length})</button>
      </div>

      <div>${tabBody}</div>
    `;
  }

  // ==================== MULTI-SCHOOL COMPARE MODAL ====================
  function openCompareModal() {
    if (STATE.compareIds.length < 2) {
      alert("請先在列表或檔案卡片勾選 2 至 3 所中學，即可開啟並排比較矩陣。");
      return;
    }
    const list = STATE.compareIds.map((id) => SCHOOL_MAP[id]);
    const palette = ["#153154", "#7E2231", "#0D533B"];
    const series = list.map((s, i) => ({
      label: s.name,
      ratings: s.eca.domain_ratings,
      color: palette[i],
      fillOpacity: 0.16,
    }));

    const radar = buildRadarSVG(series, 270);
    const legendHtml = list
      .map((s, i) => `<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;font-size:13px;"><span style="width:14px;height:14px;background:${palette[i]};display:inline-block;"></span><strong>${esc(s.sid)} ${esc(s.name)}</strong>（六域 ${s.eca.domain_total}/30）</div>`)
      .join("");

    const rows = [
      ["辦學類型／教學語言", (s) => `${s.funding_type}｜${s.moi_detail || s.moi}`],
      ["課程軌道", (s) => s.track],
      ["2026 學業綜合排名／總分", (s) => `${fmtRank(s.academic)}（${s.academic.score_total ?? "從缺"} / 100，${s.academic.tier}）`],
      ["332A2 門檻與大學學士率", (s) => `${s.academic.metrics.dse_332a2} ／ ${s.academic.metrics.degree_rate}`],
      ["2026 拔尖成果亮點", (s) => s.academic.metrics.elite_highlights],
      ["課外活動六域總分", (s) => `<strong>${s.eca.domain_total} / 30</strong>`],
      ...DOMAINS.map((d) => [d.label, (s) => `${ratingChip(s.eca.domain_ratings[d.key])} <div style="margin-top:4px;font-size:12px;">${esc(s.eca.six_domains[d.textKey])}</div>`]),
      ["25–26 核實 LWL 總實支", (s) => f_val(s.finance.actual_2526_total)],
      ["26–27 LWL 預算總額", (s) => f_val(s.finance.budget_2627_total)],
      ["26–27 ESLASG 撥款", (s) => (s.finance.eslasg_2627_num != null ? "HK$" + fmtHKD(s.finance.eslasg_2627_num, 0) : "未公開")],
      ["具名姊妹學校數與名單", (s) => `<strong>${s.exchanges.sister_count} 所</strong>：${esc(s.exchanges.sister_schools.join("、") || "未具名公開")}`],
      ["2026–2027 策略轉向", (s) => esc(s.eca.strategic_shift_2627)],
    ];

    function f_val(v) {
      return v != null ? `<strong>HK$${fmtHKD(v, 2)}</strong>` : "未上載／缺頁";
    }

    document.getElementById("compare-modal-content").innerHTML = `
      <h2 class="dossier-title" id="compare-title" style="margin-bottom:14px;">多校並排實證比較矩陣（${list.length} 所中學）</h2>
      <div class="compare-radar-wrap">
        <div>${radar}</div>
        <div>
          <div style="font-size:12px;font-weight:700;color:#64748B;margin-bottom:8px;">六大課外活動範疇疊加圖例</div>
          ${legendHtml}
        </div>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th style="width:170px;">比較項目</th>
              ${list.map((s) => `<th style="min-width:240px;">${esc(s.sid)} ${esc(s.name)}</th>`).join("")}
            </tr>
          </thead>
          <tbody>
            ${rows
              .map(
                ([lbl, fn]) => `<tr>
                  <td><strong>${esc(lbl)}</strong></td>
                  ${list.map((s) => `<td>${fn(s)}</td>`).join("")}
                </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    `;

    document.getElementById("compare-modal").classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closeCompareModal() {
    document.getElementById("compare-modal").classList.add("hidden");
    document.body.style.overflow = "";
  }

  // ==================== Event Wiring ====================
  function bindEvents() {
    document.querySelectorAll(".nav-tab").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    document.getElementById("btn-print").addEventListener("click", () => window.print());
    document.getElementById("btn-open-compare").addEventListener("click", openCompareModal);
    document.getElementById("btn-dock-compare").addEventListener("click", openCompareModal);
    document.getElementById("btn-dock-clear").addEventListener("click", () => {
      STATE.compareIds = [];
      syncCompareUI();
    });

    document.getElementById("btn-close-dossier").addEventListener("click", closeDossier);
    document.getElementById("btn-close-compare").addEventListener("click", closeCompareModal);
    document.getElementById("dossier-modal").addEventListener("click", (e) => {
      if (e.target.id === "dossier-modal") closeDossier();
    });
    document.getElementById("compare-modal").addEventListener("click", (e) => {
      if (e.target.id === "compare-modal") closeCompareModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeDossier();
        closeCompareModal();
      }
    });

    // Overview scatter filter
    document.getElementById("scatter-filter-funding").addEventListener("change", renderScatter);

    // Academic filters
    ["acad-search", "acad-filter-funding", "acad-filter-tier", "acad-sort"].forEach((id) => {
      document.getElementById(id).addEventListener("input", renderAcademic);
      document.getElementById(id).addEventListener("change", renderAcademic);
    });

    // ECA domain subtabs & filters
    document.getElementById("eca-domain-tabs").addEventListener("click", (e) => {
      const btn = e.target.closest(".subtab");
      if (!btn) return;
      STATE.ecaDomain = btn.dataset.domain;
      document.querySelectorAll("#eca-domain-tabs .subtab").forEach((b) => b.classList.toggle("active", b === btn));
      renderECA();
    });
    ["eca-search", "eca-filter-funding"].forEach((id) => {
      document.getElementById(id).addEventListener("input", renderECA);
      document.getElementById(id).addEventListener("change", renderECA);
    });

    // Finance filters & chart mode
    document.getElementById("fin-chart-mode").addEventListener("change", renderFinanceChart);
    ["fin-search", "fin-filter-funding", "fin-filter-status"].forEach((id) => {
      document.getElementById(id).addEventListener("input", renderFinanceTable);
      document.getElementById(id).addEventListener("change", renderFinanceTable);
    });

    // Exchanges filters
    ["ex-search", "ex-filter-region"].forEach((id) => {
      document.getElementById(id).addEventListener("input", renderExchanges);
      document.getElementById(id).addEventListener("change", renderExchanges);
    });

    // Profiles filters
    ["prof-search", "prof-filter-funding", "prof-filter-tier", "prof-sort"].forEach((id) => {
      document.getElementById(id).addEventListener("input", renderProfiles);
      document.getElementById(id).addEventListener("change", renderProfiles);
    });

    // Guide & PDF audit filters
    document.getElementById("talent-tabs").addEventListener("click", (e) => {
      const btn = e.target.closest(".talent-tab-btn");
      if (!btn) return;
      STATE.talentId = btn.dataset.talentId;
      renderGuideAndAudit();
    });
    ["pdf-search", "pdf-filter-pack", "pdf-filter-school"].forEach((id) => {
      document.getElementById(id).addEventListener("input", renderPDFTable);
      document.getElementById(id).addEventListener("change", renderPDFTable);
    });

    // Delegated clicks across whole document
    document.addEventListener("click", (e) => {
      const rmCmp = e.target.closest("[data-rm-compare]");
      if (rmCmp) {
        toggleCompare(rmCmp.dataset.rmCompare);
        return;
      }
      const dtab = e.target.closest("[data-dtab]");
      if (dtab) {
        STATE.dossierTab = dtab.dataset.dtab;
        renderDossierModal();
        return;
      }
      if (e.target.id === "btn-dossier-toggle-cmp") {
        toggleCompare(STATE.dossierSid);
        renderDossierModal();
        return;
      }
      const openBtn = e.target.closest("[data-open-dossier]");
      if (openBtn) {
        openDossier(openBtn.dataset.openDossier);
        return;
      }
      const row = e.target.closest("tr[data-row-sid]");
      if (row && !e.target.closest("input, a, button")) {
        openDossier(row.dataset.rowSid);
      }
    });

    document.addEventListener("change", (e) => {
      if (e.target.matches("input[data-compare-cb]")) {
        toggleCompare(e.target.dataset.compareCb);
      }
    });
  }

  // ==================== Initialize ====================
  renderOverview();
  renderAcademic();
  renderECA();
  renderFinanceChart();
  renderFinanceTable();
  renderExchanges();
  renderProfiles();
  renderGuideAndAudit();
  bindEvents();
  syncCompareUI();
})();
