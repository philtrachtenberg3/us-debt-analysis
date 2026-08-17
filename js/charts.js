(function() {
"use strict";

function fmtUSD(n) {
  return "$" + n.toLocaleString("en-US");
}

/* ---------- Chart 1: FY2025 federal outlays ---------- */
var outlays = [
  { label: "Social Security", value: 1600, cls: "" , note: "" },
  { label: "Net interest", value: 1010, cls: "is-critical", note: "crossed $1T for the first time" },
  { label: "Medicare", value: 987, cls: "" , note: ""},
  { label: "Defense", value: 859, cls: "" , note: ""},
  { label: "Medicaid", value: 670, cls: "" , note: ""}
];
(function renderOutlays() {
  var max = Math.max.apply(null, outlays.map(function(d){ return d.value; }));
  var host = document.getElementById("chart-outlays");
  outlays.forEach(function(d) {
    var row = document.createElement("div");
    row.className = "bar-row";
    row.innerHTML =
      '<div class="bar-label">' + d.label + (d.note ? '<span class="note">' + d.note + '</span>' : '') + '</div>' +
      '<div class="bar-track"><div class="bar-fill ' + d.cls + '" data-w="' + (d.value/max*100).toFixed(1) + '"></div></div>' +
      '<div class="bar-value">$' + d.value.toLocaleString("en-US") + 'B</div>';
    host.appendChild(row);
  });
})();

/* ---------- Chart 2: household debt ---------- */
var household = [
  { label: "Mortgage debt", value: 13.19 },
  { label: "Auto loans", value: 1.69 },
  { label: "Student loans", value: 1.66 },
  { label: "Credit cards", value: 1.25 },
  { label: "HELOC", value: 0.45 },
  { label: "Other consumer", value: 0.56 }
];
(function renderHousehold() {
  var max = Math.max.apply(null, household.map(function(d){ return d.value; }));
  var host = document.getElementById("chart-household");
  household.forEach(function(d) {
    var row = document.createElement("div");
    row.className = "bar-row";
    row.innerHTML =
      '<div class="bar-label">' + d.label + '</div>' +
      '<div class="bar-track"><div class="bar-fill" data-w="' + (d.value/max*100).toFixed(1) + '"></div></div>' +
      '<div class="bar-value">$' + d.value.toFixed(2) + 'T</div>';
    host.appendChild(row);
  });
})();

/* ---------- Reusable line chart ---------- */
var lcInstanceCounter = 0;

function smoothPath(pts) {
  if (pts.length < 3) {
    return "M " + pts.map(function(p) { return p.x + "," + p.y; }).join(" L ");
  }
  var d = "M " + pts[0].x + "," + pts[0].y;
  for (var i = 0; i < pts.length - 1; i++) {
    var p0 = pts[i === 0 ? 0 : i - 1];
    var p1 = pts[i];
    var p2 = pts[i + 1];
    var p3 = pts[i + 2 < pts.length ? i + 2 : i + 1];
    var c1x = p1.x + (p2.x - p0.x) / 6;
    var c1y = p1.y + (p2.y - p0.y) / 6;
    var c2x = p2.x - (p3.x - p1.x) / 6;
    var c2y = p2.y - (p3.y - p1.y) / 6;
    d += " C " + c1x + "," + c1y + " " + c2x + "," + c2y + " " + p2.x + "," + p2.y;
  }
  return d;
}

function renderLineChart(containerId, points, opts) {
  opts = opts || {};
  var host = document.getElementById(containerId);
  if (!host) return;
  var gradId = "lc-gradient-" + (lcInstanceCounter++);
  var W = opts.width || 680, H = opts.height || 230;
  var padL = 4, padR = 10, padT = 26, padB = 26;
  var plotW = W - padL - padR, plotH = H - padT - padB;
  var values = points.map(function(p) { return p.value; });
  var minV = opts.minZero ? 0 : Math.min.apply(null, values) * 0.88;
  var maxV = Math.max.apply(null, values) * 1.14;
  var n = points.length;

  function xAt(i) { return padL + (n === 1 ? 0 : (plotW * i) / (n - 1)); }
  function yAt(v) { return padT + plotH - ((v - minV) / (maxV - minV)) * plotH; }
  var fmt = opts.format || function(v) { return v; };

  var coords = points.map(function(p, i) { return { x: xAt(i), y: yAt(p.value) }; });
  var lineD = smoothPath(coords);
  var baseY = padT + plotH;
  var areaD = lineD + " L " + coords[n - 1].x + "," + baseY + " L " + coords[0].x + "," + baseY + " Z";

  var ns = "http://www.w3.org/2000/svg";
  var svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 " + W + " " + H);
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", (opts.label || "") + ": " + points.map(function(p) { return p.year + " " + fmt(p.value); }).join(", "));

  function make(tag, attrs) {
    var el = document.createElementNS(ns, tag);
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  }

  // gradient fill: brand hue at top, fading to nothing at the baseline
  var defs = make("defs", {});
  var grad = make("linearGradient", { id: gradId, x1: "0", y1: "0", x2: "0", y2: "1" });
  grad.appendChild(make("stop", { offset: "0%", "stop-color": "var(--brand-data)", "stop-opacity": "0.20" }));
  grad.appendChild(make("stop", { offset: "100%", "stop-color": "var(--brand-data)", "stop-opacity": "0" }));
  defs.appendChild(grad);
  svg.appendChild(defs);

  // reference gridlines (top of range + baseline)
  svg.appendChild(make("line", { class: "lc-grid", x1: padL, x2: W - padR, y1: padT, y2: padT }));
  svg.appendChild(make("line", { class: "lc-baseline", x1: padL, x2: W - padR, y1: baseY, y2: baseY }));
  var refLabel = make("text", { class: "lc-ref-label", x: W - padR, y: padT - 7, "text-anchor": "end" });
  refLabel.textContent = fmt(maxV);
  svg.appendChild(refLabel);

  var area = make("path", { class: "lc-area", d: areaD });
  area.style.fill = "url(#" + gradId + ")";
  svg.appendChild(area);
  svg.appendChild(make("path", { class: "lc-line", d: lineD }));

  // crosshair (hidden until hover)
  var crosshair = make("line", { class: "lc-crosshair", x1: padL, x2: padL, y1: padT, y2: baseY });
  svg.appendChild(crosshair);

  // year labels along the baseline: first, last, and evenly-spaced others
  var maxLabels = Math.min(n, W < 400 ? 4 : 7);
  var step = Math.max(1, Math.round((n - 1) / (maxLabels - 1)));
  points.forEach(function(p, i) {
    var showLabel = (i === 0 || i === n - 1 || i % step === 0);
    if (showLabel) {
      var anchor = i === 0 ? "start" : (i === n - 1 ? "end" : "middle");
      var t = make("text", { class: "lc-axis-label", x: xAt(i), y: H - 6, "text-anchor": anchor });
      t.textContent = p.year;
      svg.appendChild(t);
    }
  });

  // dots
  points.forEach(function(p, i) {
    var isEnd = i === n - 1;
    svg.appendChild(make("circle", { class: "lc-dot" + (isEnd ? " is-end" : ""), cx: xAt(i), cy: yAt(p.value), r: isEnd ? 5.5 : 4 }));
  });

  // start- and end-point value labels
  var firstP = points[0], lastP = points[n - 1];
  var firstLabel = make("text", {
    class: "lc-start-label", x: coords[0].x, y: coords[0].y - 12,
    "text-anchor": "start"
  });
  firstLabel.textContent = fmt(firstP.value);
  svg.appendChild(firstLabel);

  var lastLabel = make("text", {
    class: "lc-value-label", x: coords[n - 1].x, y: coords[n - 1].y - 13,
    "text-anchor": "end"
  });
  lastLabel.textContent = fmt(lastP.value);
  svg.appendChild(lastLabel);

  // hit layer + tooltip
  var hit = make("rect", { class: "lc-hit", x: 0, y: 0, width: W, height: H });
  svg.appendChild(hit);
  host.appendChild(svg);

  var tip = document.createElement("div");
  tip.className = "lc-tooltip";
  host.appendChild(tip);

  function nearestIndex(mx) {
    var best = 0, bestD = Infinity;
    points.forEach(function(p, i) {
      var d = Math.abs(xAt(i) - mx);
      if (d < bestD) { bestD = d; best = i; }
    });
    return best;
  }

  function handleMove(evt) {
    var rect = svg.getBoundingClientRect();
    var clientX = evt.touches ? evt.touches[0].clientX : evt.clientX;
    var mxPixel = clientX - rect.left;
    var mx = (mxPixel / rect.width) * W;
    var i = nearestIndex(mx);
    var px = xAt(i), py = yAt(points[i].value);
    crosshair.setAttribute("x1", px);
    crosshair.setAttribute("x2", px);
    crosshair.style.opacity = 1;
    var pctX = (px / W) * 100, pctY = (py / H) * 100;
    tip.style.left = pctX + "%";
    tip.style.top = pctY + "%";
    tip.style.opacity = 1;
    tip.textContent = points[i].year + " — " + fmt(points[i].value);
  }
  function handleLeave() {
    crosshair.style.opacity = 0;
    tip.style.opacity = 0;
  }
  svg.addEventListener("mousemove", handleMove);
  svg.addEventListener("mouseleave", handleLeave);
  svg.addEventListener("touchmove", handleMove, { passive: true });
  svg.addEventListener("touchend", handleLeave);
}

renderLineChart("chart-debt-time", [
  { year: "1980", value: 0.91 },
  { year: "1990", value: 3.2 },
  { year: "2000", value: 5.7 },
  { year: "2008", value: 10.0 },
  { year: "2016", value: 18.2 },
  { year: "2020", value: 26.9 },
  { year: "2023", value: 33.2 },
  { year: "2026", value: 39.9 }
], { minZero: true, label: "National debt in trillions", format: function(v) { return "$" + v.toFixed(1) + "T"; } });

/* animate bar fills in on scroll */
var io = new IntersectionObserver(function(entries) {
  entries.forEach(function(entry) {
    if (entry.isIntersecting) {
      entry.target.querySelectorAll(".bar-fill").forEach(function(el) {
        requestAnimationFrame(function() { el.style.width = el.getAttribute("data-w") + "%"; });
      });
      io.unobserve(entry.target);
    }
  });
}, { threshold: 0.2 });
document.querySelectorAll(".bars").forEach(function(el){ io.observe(el); });

/* ---------- Case files ---------- */
var cases = [
  {
    idx: "01", name: "AI infrastructure", status: "elevated",
    figure: "$630–690B", figureCap: "Hyperscaler capital spending planned for 2026 — up ~62% from 2025's already-record $388B, roughly 75% of it AI-tied.",
    stats: [["Circular deals since 2024","≈$1T"],["Stargate (Oracle–OpenAI–SoftBank)","$500B"],["OpenAI's 5-yr compute commitment to Oracle","$300B"]],
    body: "<p>Nvidia funds the startups that buy its chips; OpenAI signs hundred-billion-dollar compute contracts against revenue it doesn't yet have; Oracle borrows to build the data centers OpenAI promised to fill. A growing share of this is now <strong>debt</strong>, not equity — Oracle bond issuance, Meta's $27B off-balance-sheet vehicle for a single Louisiana site.</p><p>The industry's own framing is 'early infrastructure investment' — genuinely the same story 1999 telecom told before laying more fiber than the internet would need for a decade, fiber that eventually did get used. The honest bear case here isn't that AI turns out worthless; it's the <strong>pace and the financing</strong>. And this debt isn't priced like a bet: Meta's $27B vehicle carries an <strong>A+ rating</strong>, underwritten as investment-grade. That's the marker worth sitting with — unlike a subprime auto loan, this isn't debt already discounted for non-payment. It's debt priced as safe, resting on compute demand nobody has proven at this scale yet — the same mispricing pattern that made AAA-rated subprime bonds the center of 2008, not a footnote to it.</p>",
    tell: "Hyperscaler capex-to-revenue ratios, and credit spreads on AI-infrastructure bond issuers."
  },
  {
    idx: "02", name: "Education", status: "critical", wide: true,
    figure: "$1.7T", figureCap: "Outstanding federal student debt. 90+ day delinquency hit 10.3% of balances in Q1 2026, up from 9.6% the quarter before.",
    stats: [["Borrowers currently in default","8.8M"],["Defaulted in 2025 Q4 + 2026 Q1 alone","≈3.6M"],["Discharge in bankruptcy","Nearly never"]],
    body: "<p>University debt is now at $1.87T, with the average balance around $40k per debt-holding student. A little bit of debt/risk is fine if you're likely to receive a job that will pay enough to pay down the debts and allow you to actually earn. However, college now is a requirement for any 'good job', but you have 100s of people applying for 5 spots in most cases. Insurmountable debt + no way to pay it back is a recipe for a crash. Not to mention payments resumed in October 2024 after a four-year pause, and delinquency has climbed every quarter since. The loan is underwritten to an 18-year-old with no income history, priced as if the on-ramp to a high wage still exists, and, unlike a mortgage, mostly can't be walked away from. College used to be something you could work 20-30 hrs/week at a minimum wage job to invest in your future salary. Now, you're just as likely to make $75k getting a trade skill as you are taking out $100k in debt to work an email job (anecdotally).</p>",
    tell: "Default counts (not just delinquency), and any move toward mass forgiveness — a fiscal event that would simply move this debt onto the sovereign ledger.",
    players: {
      major: [
        ["U.S. Department of Education", "Originates and owns the large majority of the $1.7T in federal loans directly — taxpayers are the ultimate backstop."],
        ["Nelnet", "Largest federal servicer: $495B+ managed across 14.5M borrowers."],
        ["MOHELA", "Federal servicer; absorbed much of Navient's book when it exited the business in 2024."],
        ["Aidvantage (Maximus)", "Absorbed the bulk of Navient's federal servicing portfolio in 2022."]
      ],
      crashed: [
        ["Corinthian Colleges", "For-profit chain sued by the CFPB for predatory \"Genesis loans\"; dissolved in bankruptcy in 2015, leaving a $531M judgment nobody could ever collect."],
        ["ITT Technical Institute", "Defunct for-profit chain; a 2019 multistate $330M settlement discharged its lending arm's entire loan portfolio for 43,000+ borrowers."],
        ["Navient", "$1.85B settlement with 39 states (2021) over predatory private lending; forgave $1.7B in loans for ~66,000 borrowers and exited federal loan servicing entirely."]
      ]
    },
    charts: [
      {
        type: "single",
        id: "chart-student-time", title: "Student loan debt, 2006–2026", sub: "$ trillions outstanding, selected years",
        source: "Federal Reserve / educationdata.org, selected years.",
        points: [
          { year: "2006", value: 0.50 },
          { year: "2009", value: 0.77 },
          { year: "2019", value: 1.51 },
          { year: "2024", value: 1.75 },
          { year: "2026", value: 1.87 }
        ],
        opts: { minZero: true, label: "Student loan debt in trillions", format: function(v) { return "$" + v.toFixed(2) + "T"; } }
      }
    ]
  },
  {
    idx: "03", name: "Healthcare", status: "critical", wide: true,
    figure: "18.5%", figureCap: "Share of U.S. GDP spent on healthcare in 2025 — spending is growing faster than the economy that funds it.",
    stats: [["Bankruptcies tied to medical debt/illness","≈2 of 3"],["Initial claim denial rate, 2024","11.8%, up from 10.2%"],["Medical debt in collections / on credit files","$220B (official)"],["Broader estimate incl. hidden debt","≈$500B"]],
    body: "<p>Healthcare debt is unlike anything on this list because there's no 'ROI' coming from it - it's just the absense of disease/death. It's a net social good, but the US is closing in on $250B in medical debt, and there's no 'future income increase' to justify any debt. It's just punishing people for receiving healthcare, continuing to charge them years after they received the care. UnitedHealth Group is the 3rd largest company in the US by revenue, and their entire incentive is to collect monthly payments and deny claims to increase profit. Almost 2 of 3 personal bankruptcies in the US are related to medical debt, a shockingly stupid statistic.</p><p>Then there's a whole underside to healthcare debt collection that we don't see. Debt buyers purchase this debt for 1–10 cents on the dollar (sometimes under a penny for older accounts) because it's not expected to be collected and the collection agency assumes almost no risk. Undue Medical Debt, for example, a nonprofit that buys and forgives medical debt, once acquired a $15 million Texas portfolio for under $60,000. Most of it is debt that was never going to be repaid, and it keeps getting sold and resold for less and less. The debt gets written off by hospitals and sold at a steep loss to collections agencies, who then repackage and resell the debt that doesn't get paid.</p><p>The last interesting thing here is that the \"official\" debt figure in the US is around $250B, but the actual debt figure is closer to double that because so much of healthcare debt gets categorized as something else, like credit card debt or an IOU to a family member. </p>",
    tell: "Claim denial rate trend, and medical-debt collections volume reported by the credit bureaus.",
    players: {
      major: [
        ["UnitedHealth Group", "Nation's largest health insurer; profits directly from claim denials (see above)."],
        ["Encore Capital Group (Midland Credit Management)", "One of the largest debt buyers in the country; purchases charged-off medical and consumer debt at steep discounts."],
        ["Portfolio Recovery Associates (PRA Group)", "Major publicly traded debt buyer, same business as Encore."],
        ["Ensemble Health Partners", "Largest healthcare-focused collections/revenue-cycle manager; oversees $21B in client net revenue."]
      ],
      crashed: [
        ["Steward Health Care", "PE-backed (Cerberus) hospital chain; filed Chapter 11 in May 2024 with $9B+ in liabilities after owners extracted ~$800M via a sale-leaseback deal. A patient died after hospital equipment was repossessed for unpaid bills; five hospitals have since closed."],
        ["Envision Healthcare", "KKR-owned physician-staffing giant; filed Chapter 11 in May 2023 carrying $7.9B in debt — the highest of any PE-backed healthcare company — after the No Surprises Act killed its surprise-billing business model."],
        ["Air Methods / American Physician Partners", "Two more PE-owned healthcare operators (air ambulance, physician staffing) that filed bankruptcy the same year under similar debt loads."]
      ]
    },
    charts: [
      {
        type: "single",
        id: "chart-health-time", title: "Healthcare spend, 1970–2026", sub: "Share of U.S. GDP, selected years",
        source: "CMS National Health Expenditure Accounts; Peterson-KFF Health System Tracker.",
        points: [
          { year: "1970", value: 7.0 },
          { year: "1980", value: 8.9 },
          { year: "1990", value: 12.1 },
          { year: "2000", value: 13.3 },
          { year: "2010", value: 17.2 },
          { year: "2020", value: 19.7 },
          { year: "2024", value: 18.0 },
          { year: "2026", value: 18.5 }
        ],
        opts: { minZero: false, label: "Healthcare spend as share of GDP", format: function(v) { return v.toFixed(1) + "%"; } }
      }
    ]
  },
  {
    idx: "04", name: "Commercial real estate", status: "critical",
    figure: "$875B", figureCap: "Commercial and multifamily mortgage debt maturing in 2026 alone, out of roughly $5T outstanding.",
    stats: [["Office vacancy, major markets","18–22%"],["Of all CRE loans, held by regional banks","≈70%"],["Some banks' CRE concentration vs capital","300%+"]],
    body: "<p>The closest real parallel to 2008 on this list — not housing. In 2008, correlated losses piled up because millions of subprime loans were underwritten on the assumption that home prices would keep rising forever; when they didn't, the losses landed everywhere at once because the debt had been sliced up and sold across the whole financial system. This bubble makes the same mistake — 'growth was priced in as certain' — with a different asset: office loans written in 2020–2021 assumed remote work was temporary. It wasn't. Vacancy stuck at 18–22% for years isn't a cyclical dip waiting to recover, it's a structural repricing of how much office space the economy actually needs. Owners refinancing in 2026 aren't just facing higher rates; they're facing buildings worth less than the loan against them — the same underwater-equity math that drove 2008's foreclosure wave.</p><p>Where it differs from 2008 is concentration, not correlation: instead of losses spread thin across the whole system via securitization, they're stacked on a specific class of lender — <strong>regional banks</strong>, with less capital cushion than the money-center banks that absorbed 2008's losses. Silicon Valley Bank in 2023 was a preview of how fast confidence in a regional bank can evaporate; that failure was about duration risk on Treasuries, not CRE — the next one plausibly won't be.</p>",
    tell: "Regional bank CRE charge-off rates, and any repeat of 2023's regional-bank stress (Silicon Valley Bank was the preview)."
  },
  {
    idx: "05", name: "Auto &amp; consumer credit", status: "elevated",
    figure: "6.9%", figureCap: "Subprime auto loan delinquency rate, early 2026 — the worst reading in 32 years, a record dating to 1994.",
    stats: [["84-month+ loans, new financing","22.9% (Q1 2026)"],["Avg. new-car payment, Q1 2026","$770/mo, a record"],["Owed on the average trade-in","≈$22,000 (negative equity)"]],
    body: "<p>The same shape as student debt — long terms secured against a <strong>depreciating</strong> asset, extended to borrowers whose wages haven't moved. But auto debt fails differently than the other bubbles here, and faster. A car loses value from the day it's driven off the lot — there's no 'wait for the market to recover' the way there is with a house. An 84-month loan is mathematically built to keep the borrower underwater for years, and it's not a fringe product anymore: 22.9% of financed new-car purchases in Q1 2026 ran 84 months or longer. The spiral compounds itself — the average trade-in is only 4.3 years old and 'worth' $28,700, but the owner has just $6,700 of real equity in it, meaning roughly $22,000 still owed gets rolled into the next loan. 40.7% of new-car purchases with negative equity are now financed with another 84-month term, extending the hole instead of closing it.</p><p>Once delinquency rises, the mechanism is nastier than housing's: repossession is fast (months, not the year-plus a foreclosure can take), so repossessed cars hit the used market quickly, pushing used-car prices down — which makes every other outstanding loan's collateral worth less relative to its balance, pushing more borrowers underwater and accelerating the next wave of repossessions. And it isn't contained to dealership balance sheets: auto loans are bundled into asset-backed securities bought by bond funds, insurers, and pension portfolios as 'safe' fixed income — auto ABS issuance hit $123B+ in 2025, 34% of the entire U.S. ABS market, while subprime 60-day delinquency already runs five times the prime rate.</p>",
    tell: "Whether subprime delinquency keeps climbing past Great-Recession-era levels; the 84-month share of new financing; credit-card utilization alongside it."
  },
  {
    idx: "06", name: "Private credit", status: "critical",
    figure: "$2T+", figureCap: "Private credit assets under management in 2026, on a path toward $4T by 2030.",
    stats: [["Fitch-estimated default rate, 2026","≈6%"],["LBO share of US direct lending, 2025","44%, down from 61% (2021)"],["Private credit needed for AI data centers, 2025–28","$800B (Morgan Stanley est.)"]],
    body: "<p>Historically this money went mostly into leveraged buyouts — funding a private-equity firm's purchase of a company instead of a bank doing it. That mix is shifting fast: only 44% of U.S. direct-lending deals backed an LBO in 2025, down from 61% in 2021. Taking its place is a mix of unsponsored mid-market loans and, increasingly, <strong>infrastructure</strong> — Morgan Stanley estimates $800B in private credit will be needed through 2028 to build AI data centers and the power behind them. Meta's $27B financing for a single Louisiana data-center campus, led by Blue Owl and PIMCO, is already the largest private-credit transaction ever done — bigger than any buyout in the market's history. Same dollars, two bubbles on this list.</p><p>The parallel to 2008 here isn't cosmetic, it's structural. A CDO was privately packaged, rarely traded, and marked at a model price nobody outside the bank could check — until forced sellers appeared and the model price turned out to be fiction. Private credit works the same way: these loans don't trade on any exchange, so the fund marks its own book, and a loan can sit at a rosy valuation for years before a write-down reveals what it was actually worth. Two more echoes stack on top: <strong>banks increasingly finance these funds directly</strong> — subscription lines, NAV facilities — so risk that looks like it left the banking system loops back onto it, the same trick 2008's off-balance-sheet SIVs played; and a growing share of this market is now sold to individual investors through 'evergreen' funds promising periodic redemptions that the underlying multi-year loans can't actually support if too many people ask for their money back at once — the same liquidity mismatch that broke money-market funds in 2008. Funds are already gating redemptions. The overlap with commercial real estate through regional-bank balance sheets remains the one clear contagion path in this entire analysis (see the diagram above).</p>",
    tell: "Fund gating and redemption freezes; any regional bank disclosing material non-bank-lender exposure; how much of the AI-financing wave shifts from equity to debt."
  }
];

(function renderCases() {
  var host = document.getElementById("case-grid");
  var frag = document.createDocumentFragment();
  cases.forEach(function(c) {
    var el = document.createElement("article");
    el.className = "case" + (c.wide ? " wide" : "");
    var statLine = c.stats.map(function(s){
      return '<span>' + s[0] + ' &nbsp;<b>' + s[1] + '</b></span>';
    }).join("");
    var chartBlock = (c.charts || []).map(function(ch) {
      var innerClass = ch.type === "multi" ? "multi-line-chart" : "line-chart";
      return (
        '<div class="case-chart">' +
          '<div class="chart-title">' + ch.title + '</div>' +
          '<div class="chart-sub">' + ch.sub + '</div>' +
          '<div class="chart-scroll"><div class="' + innerClass + '" id="' + ch.id + '"></div></div>' +
          '<div class="chart-source">' + ch.source + '</div>' +
        '</div>'
      );
    }).join("");
    var playersBlock = "";
    if (c.players) {
      function rosterCol(label, items) {
        var rows = items.map(function(it) {
          return '<div class="roster-item"><b>' + it[0] + '</b><span>' + it[1] + '</span></div>';
        }).join("");
        return '<div class="roster-col"><div class="roster-col-label">' + label + '</div><div class="roster-list">' + rows + '</div></div>';
      }
      playersBlock =
        '<div class="roster">' +
          rosterCol("Major players", c.players.major) +
          rosterCol("Already crashed", c.players.crashed) +
        '</div>';
    }
    el.innerHTML =
      '<div class="case-top">' +
        '<div><div class="case-index">CASE ' + c.idx + '</div><div class="case-name">' + c.name + '</div></div>' +
        '<span class="chip chip-' + c.status + '">' + c.status + '</span>' +
      '</div>' +
      '<div><div class="case-figure">' + c.figure + '</div><div class="case-figure-cap">' + c.figureCap + '</div></div>' +
      '<div class="case-stats">' + statLine + '</div>' +
      chartBlock +
      '<div class="case-body">' + c.body + '</div>' +
      playersBlock +
      '<div class="case-tell"><b>The tell</b>' + c.tell + '</div>';
    frag.appendChild(el);
  });
  host.appendChild(frag);

  // charts embedded in case cards render only after their containers exist
  cases.forEach(function(c) {
    (c.charts || []).forEach(function(ch) {
      renderLineChart(ch.id, ch.points, ch.opts);
    });
  });
})();

/* ---------- Network diagram ---------- */
(function renderNetwork() {
  var svg = document.getElementById("network-svg");
  var cx = 430, cy = 320, rOuter = 210, rCore = 62, rNode = 46;
  var nodes = [
    { label: "AI Infra", status: "elevated" },
    { label: "Education", status: "critical" },
    { label: "Healthcare", status: "critical" },
    { label: "Commercial\nReal Estate", status: "critical", key: "cre" },
    { label: "Auto &\nConsumer", status: "elevated" },
    { label: "Private\nCredit", status: "critical", key: "pc" }
  ];
  var n = nodes.length;
  var ns = "http://www.w3.org/2000/svg";
  function make(tag, attrs) {
    var el = document.createElementNS(ns, tag);
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  }

  var positions = [];
  for (var i = 0; i < n; i++) {
    var angle = (-90 + (360 / n) * i) * Math.PI / 180;
    positions.push({ x: cx + rOuter * Math.cos(angle), y: cy + rOuter * Math.sin(angle) });
  }

  // spokes (draw first, under nodes)
  nodes.forEach(function(node, i) {
    var p = positions[i];
    svg.appendChild(make("line", { class: "net-spoke", x1: cx, y1: cy, x2: p.x, y2: p.y }));
  });

  // hidden linkage: CRE <-> Private Credit, curved, routed near center to suggest "via regional banks"
  var creIdx = nodes.findIndex(function(d){ return d.key === "cre"; });
  var pcIdx = nodes.findIndex(function(d){ return d.key === "pc"; });
  var pCre = positions[creIdx], pPc = positions[pcIdx];
  var midX = (pCre.x + pPc.x) / 2, midY = (pCre.y + pPc.y) / 2;
  // pull the curve control point toward center for a visible bow
  var ctrlX = midX + (cx - midX) * 0.35;
  var ctrlY = midY + (cy - midY) * 0.35;
  svg.appendChild(make("path", {
    class: "net-hidden",
    d: "M " + pCre.x + " " + pCre.y + " Q " + ctrlX + " " + ctrlY + " " + pPc.x + " " + pPc.y
  }));

  // label point: the on-curve midpoint (t=0.5 of the quadratic), then pushed
  // outward from the core along that same vector so it never overlaps the
  // core circle, however the two spoke angles happen to fall.
  var onCurveX = 0.25 * pCre.x + 0.5 * ctrlX + 0.25 * pPc.x;
  var onCurveY = 0.25 * pCre.y + 0.5 * ctrlY + 0.25 * pPc.y;
  var vx = onCurveX - cx, vy = onCurveY - cy;
  var vLen = Math.sqrt(vx * vx + vy * vy) || 1;
  var minClearance = rCore + 52;
  var pushLen = Math.max(vLen, minClearance);
  var labelPt = { x: cx + (vx / vLen) * pushLen, y: cy + (vy / vLen) * pushLen };

  var labelText = "regional banks";
  var estWidth = labelText.length * 6.1 + 14;
  svg.appendChild(make("rect", {
    class: "net-hidden-label-bg",
    x: labelPt.x - estWidth / 2, y: labelPt.y - 17, width: estWidth, height: 16, rx: 3
  }));
  var hiddenLabel = make("text", { class: "net-caption", x: labelPt.x, y: labelPt.y - 6, "text-anchor": "middle" });
  hiddenLabel.setAttribute("fill", "var(--critical)");
  hiddenLabel.textContent = labelText;
  svg.appendChild(hiddenLabel);

  // core node
  var core = make("g", { class: "net-node-core" });
  core.appendChild(make("circle", { cx: cx, cy: cy, r: rCore }));
  var coreLines = ["SOVEREIGN DEBT", "& THE DOLLAR"];
  coreLines.forEach(function(line, li) {
    var t = make("text", {
      class: "net-caption", x: cx, y: cy - 6 + li * 13, "text-anchor": "middle", "font-weight": "600"
    });
    t.textContent = line;
    core.appendChild(t);
  });
  svg.appendChild(core);

  // outer nodes
  nodes.forEach(function(node, i) {
    var p = positions[i];
    var g = make("g", { class: "net-node status-" + node.status });
    g.appendChild(make("circle", { cx: p.x, cy: p.y, r: rNode }));
    var lines = node.label.split("\n");
    var startY = p.y - (lines.length - 1) * 7 + 4;
    lines.forEach(function(line, li) {
      var t = make("text", { class: "net-caption", x: p.x, y: startY + li * 14, "text-anchor": "middle" });
      t.textContent = line;
      g.appendChild(t);
    });
    svg.appendChild(g);
  });
})();

/* ---------- Watchlist ---------- */
var watch = [
  ["CRE refinancing / office cap rates", "18–22% office vacancy", "Charge-offs accelerating at regional banks"],
  ["Private credit default rate", "≈6% (Fitch, 2026)", "Fund gating or forced redemptions"],
  ["Subprime auto delinquency (60+ day)", "32-yr record, early 2026", "Continued climb past Great-Recession levels"],
  ["Student loan defaults", "8.8M borrowers", "Acceleration beyond the post-forbearance catch-up"],
  ["Healthcare claim denial rate", "11.8% (2024), rising", "Denial rate climbing alongside falling approval times"],
  ["Central bank gold buying pace", "Highest monthly pace of 2025 in Sept.", "Sustained acceleration, not a one-quarter spike"],
  ["Net interest on federal debt", ">$1T, FY2025", "Growth rate outpacing nominal GDP growth"]
];
(function renderWatch() {
  var host = document.getElementById("watch-body");
  watch.forEach(function(row) {
    var tr = document.createElement("tr");
    tr.innerHTML = "<td class='watch-name'>" + row[0] + "</td><td class='watch-now'>" + row[1] + "</td><td>" + row[2] + "</td>";
    host.appendChild(tr);
  });
})();

/* ---------- Sources ---------- */
var sourceGroups = [
  { title: "Federal debt & budget", items: [
    ["Treasury, Debt to the Penny", "https://fiscaldata.treasury.gov/datasets/debt-to-the-penny/"],
    ["CRFB — Trillion-Dollar Interest Payments Are the New Norm", "https://www.crfb.org/blogs/trillion-dollar-interest-payments-are-new-norm"],
    ["CBO — FY2025 Budget Infographics", "https://www.cbo.gov/publication/62286"],
    ["FRED — Gross Federal Debt as % of GDP (GFDGDPA188S)", "https://fred.stlouisfed.org/series/GFDGDPA188S"],
    ["usgovernmentspending.com — Recent US Debt History", "https://www.usgovernmentspending.com/recent_debt"]
  ]},
  { title: "AI infrastructure", items: [
    ["CNBC — Guide to $1T in AI deals (OpenAI, Nvidia, Oracle)", "https://www.cnbc.com/2025/10/15/a-guide-to-1-trillion-worth-of-ai-deals-between-openai-nvidia.html"],
    ["Futurum Group — AI Capex 2026: The $690B Infrastructure Sprint", "https://futurumgroup.com/insights/ai-capex-2026-the-690b-infrastructure-sprint/"]
  ]},
  { title: "Education & healthcare", items: [
    ["Protect Borrowers — January 2026 Default Crisis Fact Sheet", "https://protectborrowers.org/resource/default-crisis-fact-sheet-jan-2026/"],
    ["Experian — State of Claims 2025", "https://www.experian.com/blogs/healthcare/state-of-claims-2025/"],
    ["EducationData.org — Total U.S. Student Loan Debt by Year", "https://educationdata.org/total-student-loan-debt"],
    ["Peterson-KFF — How Has U.S. Healthcare Spending Changed Over Time?", "https://www.healthsystemtracker.org/chart-collection/u-s-spending-healthcare-changed-time/"],
    ["KFF — The Burden of Medical Debt in the United States", "https://www.kff.org/health-costs/the-burden-of-medical-debt-in-the-united-states/"],
    ["PBS NewsHour — This Nonprofit Is Buying Americans' Medical Debt So They Don't Have To Pay It", "https://www.pbs.org/newshour/show/this-nonprofit-is-buying-americans-medical-debt-so-they-dont-have-to-pay-it"],
    ["CFPB — CFPB Wins Default Judgment Against Corinthian Colleges", "https://www.consumerfinance.gov/about-us/newsroom/cfpb-wins-default-judgment-against-corinthian-colleges-for-engaging-in-a-predatory-lending-scheme/"],
    ["California DOJ — $330 Million Settlement with ITT Tech Lender", "https://oag.ca.gov/news/press-releases/attorney-general-becerra-announces-multistate-330-million-settlement-itt-tech"],
    ["Private Equity Stakeholder Project — Steward Health Care's Bankruptcy, One Year Later", "https://pestakeholder.org/news/steward-health-cares-bankruptcy-one-year-later/"],
    ["Healthcare Dive — Envision Healthcare Emerges From Bankruptcy Restructuring", "https://www.healthcaredive.com/news/envision-healthcare-emerges-bankruptcy-restructuring-names-interim-ceo/699006/"]
  ]},
  { title: "Housing & commercial real estate", items: [
    ["NAHB — 2026 Housing Outlook", "https://www.nahb.org/news-and-economics/press-releases/2026/02/2026-housing-outlook-ongoing-challenges-cautious-optimism-and-incremental-gains"],
    ["BRG — Banks Face a $2T CRE Debt Maturity Wall", "https://www.thinkbrg.com/thinkset/ts-delponti-banks-cre-debt-maturity-wall/"]
  ]},
  { title: "Household debt & credit", items: [
    ["New York Fed — Household Debt and Credit Report, Q1 2026", "https://www.newyorkfed.org/newsevents/news/research/2026/20260512"],
    ["Motley Fool — Subprime Auto Loans, Worst Delinquency in 32 Years", "https://www.fool.com/investing/2026/07/11/subprime-auto-loans-just-hit-their-worst-delinquen/"],
    ["CNBC — Share of 7-Year Car Loans Grows as Buyers 'Work Harder to Make the Numbers Fit'", "https://www.cnbc.com/2026/04/14/car-loan-terms.html"],
    ["The Autopian — $806 Payments. 84-Month Loans. This Is the 2026 Car Market", "https://www.theautopian.com/806-payments-84-month-loans-this-is-the-2026-car-market/"],
    ["Bankrate — Average Car Payments in 2026", "https://www.bankrate.com/loans/auto-loans/average-monthly-car-payment/"]
  ]},
  { title: "Reserve currency & gold", items: [
    ["Visual Capitalist — Central Banks Now Hold More Gold Than U.S. Treasuries", "https://elements.visualcapitalist.com/central-banks-now-hold-more-gold-than-u-s-treasuries/"],
    ["Nomura Connects — Countries Most Exposed to De-Dollarization", "https://www.nomuraconnects.com/focused-thinking-posts/countries-most-exposed-to-de-dollarization/"]
  ]},
  { title: "Private credit & the AI overlap", items: [
    ["PitchBook — PE-Backed Companies Are Losing Their Direct Lending Dominance", "https://pitchbook.com/news/articles/pe-backed-companies-are-losing-their-direct-lending-dominance"],
    ["Data Center Dynamics — Meta Taps PIMCO and Blue Owl for $29bn Financing", "https://www.datacenterdynamics.com/en/news/meta-taps-pimco-and-blue-owl-for-29bn-data-center-financing-report/"],
    ["Bisnow — Wall Street Is Funding The AI Build-Out With Bonds The SEC Never Sees", "https://www.bisnow.com/national/news/data-center-development/a-quiet-corner-of-private-credit-has-fueled-60b-in-data-center-development-134982"]
  ]}
];
(function renderSources() {
  var host = document.getElementById("sources-grid");
  sourceGroups.forEach(function(group) {
    var div = document.createElement("div");
    div.className = "sources-group";
    var items = group.items.map(function(it) {
      return '<li><a href="' + it[1] + '" target="_blank" rel="noopener">' + it[0] + '</a></li>';
    }).join("");
    div.innerHTML = '<div class="eyebrow">' + group.title + '</div><ul>' + items + '</ul>';
    host.appendChild(div);
  });
})();

})();
