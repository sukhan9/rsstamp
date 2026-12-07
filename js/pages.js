/**
 * ============================================================================
 * R.S ENTERPRISES — MULTI-PAGE CONTROLLERS (Reads from RS_CONFIG & RS_API)
 * ============================================================================
 */

(function () {
  var cfg = window.RS_CONFIG;
  var u = window.RS_UTILS;
  var api = window.RS_API;

  function applyHomepageOverrides() {
    var hp = cfg.homepage || {};
    var eb = document.getElementById("heroEyebrow");
    var tt = document.getElementById("heroTitle");
    var ld = document.getElementById("heroLead");
    var p1 = document.getElementById("heroCtaPrimary");
    var p2 = document.getElementById("heroCtaSecondary");
    if (eb && hp.heroEyebrow) eb.textContent = hp.heroEyebrow;
    if (tt && hp.heroTitle) {
      tt.innerHTML = hp.heroTitle.split("\n").map(u.escapeHtml).join("<br />");
    }
    if (ld && hp.heroLead) ld.textContent = hp.heroLead;
    if (p1 && hp.heroCtaPrimary) p1.textContent = hp.heroCtaPrimary;
    if (p2 && hp.heroCtaSecondary) p2.textContent = hp.heroCtaSecondary;
  }

  function renderHomePage() {
    applyHomepageOverrides();
    var catHost = document.getElementById("homeCategoriesGrid");
    if (catHost && cfg.categories) {
      catHost.innerHTML = cfg.categories
        .filter(function (c) { return c.enabled !== false; })
        .map(function (c) {
          return (
            '<a class="card card-interactive" href="' + c.href + '" style="padding:14px;">' +
            '  <div class="card-media"><img src="' + u.escapeHtml(c.image) + '" alt="' + u.escapeHtml(c.title) + '" loading="lazy" /></div>' +
            '  <div><h3 style="margin-bottom:2px;">' + u.escapeHtml(c.title) + "</h3>" +
            '  <span class="text-xs text-muted">' + u.escapeHtml(c.subtitle) + "</span></div>" +
            "</a>"
          );
        })
        .join("");
    }

    // Shop by Profession
    var profPills = document.getElementById("homeProfessionPills");
    var profDetail = document.getElementById("homeProfessionDetail");
    if (profPills && profDetail && cfg.professions) {
      function showProfession(pid) {
        var prof = cfg.professions.find(function (p) { return p.id === pid; }) || cfg.professions[0];
        profPills.querySelectorAll(".pill-btn").forEach(function (b) {
          b.classList.toggle("active", b.getAttribute("data-prof") === prof.id);
        });
        var sizeLinks = (prof.recommendedSizes || []).map(function (sid) {
          var s = cfg.stampSizes.find(function (x) { return x.id === sid; });
          if (!s) return "";
          return (
            '<a class="btn btn-outline btn-sm" href="creator.html?size=' + encodeURIComponent(s.id) + '">' +
            u.escapeHtml(s.sizeName + " (" + s.dimensions + ") · " + u.formatMoney(s.mrp)) +
            "</a>"
          );
        }).join("");

        var tplLinks = (prof.templateIds || []).map(function (tid) {
          var t = cfg.creatorTemplates.find(function (x) { return x.id === tid; });
          if (!t) return "";
          return (
            '<a class="btn btn-primary btn-sm" href="creator.html?template=' + encodeURIComponent(t.id) + '">Use Template: ' +
            u.escapeHtml(t.label) +
            "</a>"
          );
        }).join("");

        profDetail.innerHTML =
          '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:14px;">' +
          '  <div><h3 style="margin-bottom:4px;">' + u.escapeHtml(prof.label) + "</h3>" +
          '  <p class="text-sm mb-0">' + u.escapeHtml(prof.summary) + "</p></div>" +
          '  <div style="display:flex;flex-wrap:wrap;gap:8px;">' + sizeLinks + tplLinks + "</div>" +
          "</div>";
      }

      profPills.innerHTML = cfg.professions
        .map(function (p, i) {
          return '<button type="button" class="pill-btn' + (i === 0 ? " active" : "") + '" data-prof="' + p.id + '">' + u.escapeHtml(p.label) + "</button>";
        })
        .join("");

      profPills.addEventListener("click", function (e) {
        var b = e.target.closest("[data-prof]");
        if (b) showProfession(b.getAttribute("data-prof"));
      });
      showProfession(cfg.professions[0].id);
    }

    // Mini Interactive Stamp Creator Demo
    var miniCanvas = document.getElementById("homeMiniCanvas");
    var miniText = document.getElementById("homeMiniText");
    var miniShape = document.getElementById("homeMiniShape");
    var miniBadge = document.getElementById("homeMiniBadge");
    var miniLaunch = document.getElementById("homeMiniLaunchBtn");
    if (miniCanvas && miniText && miniShape) {
      function drawMiniDemo() {
        var sz = cfg.stampSizes.find(function (s) { return s.id === miniShape.value; }) || cfg.stampSizes[0];
        var txt = miniText.value.trim() || "R.S ENTERPRISES";
        if (miniBadge) miniBadge.textContent = sz.sizeName + " · " + sz.dimensions + " · " + u.formatMoney(sz.mrp);
        if (miniLaunch) miniLaunch.href = "creator.html?size=" + encodeURIComponent(sz.id) + "&text=" + encodeURIComponent(txt);

        var ctx = miniCanvas.getContext("2d");
        var scale = 5.4;
        var w = Math.round(sz.widthMm * scale);
        var h = Math.round(sz.heightMm * scale);
        var pad = 20;
        miniCanvas.width = w + pad * 2;
        miniCanvas.height = h + pad * 2;
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, miniCanvas.width, miniCanvas.height);

        ctx.strokeStyle = "#155EEF";
        ctx.fillStyle = "#155EEF";
        var cx = miniCanvas.width / 2;
        var cy = miniCanvas.height / 2;

        if (sz.shape === "round") {
          var r = Math.min(w, h) / 2;
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
          ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.arc(cx, cy, r - 7, 0, Math.PI * 2); ctx.stroke();
        } else if (sz.shape === "oval") {
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.ellipse(cx, cy, w / 2, h / 2, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.ellipse(cx, cy, w / 2 - 7, h / 2 - 7, 0, 0, Math.PI * 2); ctx.stroke();
        } else {
          ctx.lineWidth = 3;
          ctx.strokeRect(pad, pad, w, h);
          ctx.lineWidth = 1.3;
          ctx.strokeRect(pad + 6, pad + 6, w - 12, h - 12);
        }

        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "800 18px 'Plus Jakarta Sans', Arial, sans-serif";
        ctx.fillText(txt, cx, cy - 10, w - 24);
        ctx.font = "600 12px 'Inter', Arial, sans-serif";
        ctx.fillText("BADDI • HIMACHAL PRADESH", cx, cy + 14, w - 24);
      }
      miniText.addEventListener("input", drawMiniDemo);
      miniShape.addEventListener("change", drawMiniDemo);
      drawMiniDemo();
    }

    // Best-selling sizes
    var bestSizesHost = document.getElementById("homeBestSizesGrid");
    if (bestSizesHost) {
      bestSizesHost.innerHTML = cfg.stampSizes
        .filter(function (s) { return s.bestSeller; })
        .map(function (s) {
          return (
            '<article class="card card-interactive">' +
            '  <div style="display:flex;justify-content:space-between;align-items:center;">' +
            '    <span class="badge badge-blue">' + u.escapeHtml(s.sizeName) + " &middot; " + u.escapeHtml(s.shape) + "</span>" +
            '    <strong class="text-navy">' + u.formatMRP(s.mrp) + "</strong>" +
            "  </div>" +
            "  <h3>" + u.escapeHtml(s.typeName + " (" + s.dimensions + ")") + "</h3>" +
            '  <p class="text-sm mb-1">' + u.escapeHtml(s.notes) + "</p>" +
            '  <div class="text-xs text-muted">Refill: ' + u.formatMoney(s.refillPrice) + " &middot; 5 ink colours</div>" +
            '  <div style="margin-top:auto;display:flex;gap:8px;padding-top:8px;">' +
            '    <a class="btn btn-primary btn-sm" style="flex:1" href="creator.html?size=' + encodeURIComponent(s.id) + '">Customise</a>' +
            '    <a class="btn btn-outline btn-sm" href="products.html#sizes-section">Details</a>' +
            "  </div>" +
            "</article>"
          );
        })
        .join("");
    }

    var revHost = document.getElementById("homeReviewsGrid");
    if (revHost) {
      revHost.innerHTML = cfg.reviews
        .map(function (r) {
          return (
            '<article class="card">' +
            '  <div class="text-xs fw-700 text-royal">5.0 / 5 &middot; ' + u.escapeHtml(r.source) + "</div>" +
            '  <p style="font-weight:600;color:var(--heading);margin-bottom:0;">&ldquo;' + u.escapeHtml(r.quote) + "&rdquo;</p>" +
            "</article>"
          );
        })
        .join("");
    }
  }

  function renderProductsPage() {
    var prodHost = document.getElementById("catalogProductsGrid");
    var sizeGridHost = document.getElementById("catalogSizesGrid");
    var sizeTableBody = document.getElementById("catalogSizesTableBody");
    var readyHost = document.getElementById("catalogReadyMadeGrid");
    var inkHost = document.getElementById("catalogInkSwatches");
    if (!prodHost && !sizeGridHost) return;

    if (inkHost) inkHost.innerHTML = u.renderInkSwatchesHTML();

    var searchInput = document.getElementById("catalogSearchInput");
    var catSelect = document.getElementById("catalogCategorySelect");
    var priceSelect = document.getElementById("catalogPriceSelect");
    var sortSelect = document.getElementById("catalogSortSelect");
    var activeShape = "All";
    var viewMode = "grid";
    var compareIds = [];

    var params = new URLSearchParams(window.location.search);
    if (params.get("q") && searchInput) searchInput.value = params.get("q");
    if (params.get("cat") && catSelect) catSelect.value = params.get("cat");
    if (params.get("shape")) {
      activeShape = params.get("shape");
      setTimeout(function () {
        var szSec = document.getElementById("sizes-section");
        if (szSec) szSec.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 150);
    }

    function renderCompareTray() {
      var tray = document.getElementById("compareTray");
      var tbody = document.getElementById("compareTableBody");
      var countEl = document.getElementById("compareCount");
      if (!tray || !tbody) return;
      if (compareIds.length === 0) {
        tray.style.display = "none";
        return;
      }
      tray.style.display = "block";
      if (countEl) countEl.textContent = String(compareIds.length);
      tbody.innerHTML = compareIds
        .map(function (id) {
          var s = cfg.stampSizes.find(function (x) { return x.id === id; });
          if (s) {
            return (
              "<tr><td><strong>" + u.escapeHtml(s.sizeName + " (" + s.typeName + ")") + "</strong></td>" +
              "<td>" + u.escapeHtml(s.shape) + "</td><td>" + u.escapeHtml(s.dimensions) + "</td>" +
              "<td>" + u.formatMRP(s.mrp) + "</td><td>" + u.formatMoney(s.refillPrice) + "</td>" +
              '<td><a class="btn btn-primary btn-sm" href="creator.html?size=' + encodeURIComponent(s.id) + '">Customise</a></td></tr>'
            );
          }
          var p = cfg.products.find(function (x) { return x.id === id; });
          if (p) {
            return (
              "<tr><td><strong>" + u.escapeHtml(p.shortName) + "</strong></td>" +
              "<td>" + u.escapeHtml(p.category) + "</td><td>Various</td>" +
              "<td>" + u.escapeHtml(p.priceNote) + "</td><td>-</td>" +
              '<td><a class="btn btn-outline btn-sm" href="product.html?id=' + encodeURIComponent(p.id) + '">View</a></td></tr>'
            );
          }
          return "";
        })
        .join("");
    }

    function renderRecentlyViewed() {
      var host = document.getElementById("recentlyViewedGrid");
      var sec = document.getElementById("recentlyViewedSection");
      if (!host || !sec) return;
      try {
        var raw = window.sessionStorage && window.sessionStorage.getItem("rs_recent_products");
        var ids = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(ids) || ids.length === 0) return;
        sec.style.display = "block";
        host.innerHTML = ids
          .slice(0, 4)
          .map(function (pid) {
            var p = cfg.products.find(function (x) { return x.id === pid; });
            if (!p) return "";
            return (
              '<a class="card card-interactive" style="padding:12px;" href="product.html?id=' + encodeURIComponent(p.id) + '">' +
              '  <strong class="text-sm">' + u.escapeHtml(p.shortName) + "</strong>" +
              '  <span class="text-xs text-muted">' + u.escapeHtml(p.priceNote) + "</span>" +
              "</a>"
            );
          })
          .join("");
      } catch (e) {}
    }

    function drawProducts() {
      if (!prodHost) return;
      var q = (searchInput ? searchInput.value : "").trim().toLowerCase();
      var cat = catSelect ? catSelect.value : "All";
      var pr = priceSelect ? priceSelect.value : "All";
      var sort = sortSelect ? sortSelect.value : "featured";

      var list = cfg.products.filter(function (p) {
        if (p.enabled === false) return false;
        var matchCat = cat === "All" || p.category === cat;
        var hay = (p.name + " " + p.shortName + " " + p.description + " " + p.category).toLowerCase();
        var matchQ = !q || hay.indexOf(q) !== -1;
        var matchPrice = true;
        if (pr === "under350") matchPrice = p.minPrice !== null && p.minPrice <= 350;
        else if (pr === "350to500") matchPrice = p.minPrice !== null && p.maxPrice >= 350 && p.minPrice <= 500;
        else if (pr === "above500") matchPrice = p.maxPrice !== null && p.maxPrice > 500;
        else if (pr === "quote") matchPrice = p.priceType === "quote";
        return matchCat && matchQ && matchPrice;
      });

      if (sort === "price-asc") {
        list.sort(function (a, b) { return (a.minPrice || 99999) - (b.minPrice || 99999); });
      } else if (sort === "price-desc") {
        list.sort(function (a, b) { return (b.maxPrice || 0) - (a.maxPrice || 0); });
      } else if (sort === "name") {
        list.sort(function (a, b) { return a.shortName.localeCompare(b.shortName); });
      }

      prodHost.className = viewMode === "list" ? "form-grid" : "grid-3";
      if (list.length === 0) {
        prodHost.innerHTML = '<div class="alert-info">No products match your filters.</div>';
        return;
      }

      prodHost.innerHTML = list
        .map(function (p) {
          var primaryCta = p.customizable
            ? '<a class="btn btn-primary btn-sm" href="creator.html?size=' + encodeURIComponent(p.defaultSizeId || "Type-A") + '">Customise</a>'
            : p.link
            ? '<a class="btn btn-primary btn-sm" href="' + p.link + '">Check Refill Rate</a>'
            : '<a class="btn btn-primary btn-sm" href="pharma-b2b.html#b2b-quote">Request Quote</a>';

          return (
            '<article class="card card-interactive">' +
            '  <a class="card-media" href="product.html?id=' + encodeURIComponent(p.id) + '">' +
            '    <img src="' + u.escapeHtml(p.image) + '" alt="' + u.escapeHtml(p.shortName) + '" loading="lazy" />' +
            "  </a>" +
            '  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
            '    <span class="badge badge-blue">' + u.escapeHtml(p.category) + "</span>" +
            '    <span class="badge badge-navy">' + u.escapeHtml(p.badge) + "</span>" +
            "  </div>" +
            '  <h3><a href="product.html?id=' + encodeURIComponent(p.id) + '">' + u.escapeHtml(p.shortName) + "</a></h3>" +
            '  <p class="text-sm mb-1">' + u.escapeHtml(p.description) + "</p>" +
            '  <div class="text-sm fw-700 text-navy">' + u.escapeHtml(p.priceNote) + "</div>" +
            '  <div style="margin-top:auto;display:flex;flex-wrap:wrap;gap:6px;padding-top:8px;">' +
            primaryCta +
            '    <button type="button" class="btn btn-outline btn-sm" data-quick-view="' + u.escapeHtml(p.id) + '">Quick View</button>' +
            '    <button type="button" class="btn btn-ghost btn-sm" data-compare-id="' + u.escapeHtml(p.id) + '">+ Compare</button>' +
            "  </div>" +
            "</article>"
          );
        })
        .join("");
    }

    function drawSizes() {
      var q = (searchInput ? searchInput.value : "").trim().toLowerCase();
      var list = cfg.stampSizes.filter(function (s) {
        var matchShape = activeShape === "All" || s.shape === activeShape;
        var hay = (s.sizeName + " " + s.typeName + " " + s.dimensions + " " + s.shape + " " + s.notes).toLowerCase();
        var matchQ = !q || hay.indexOf(q) !== -1;
        return matchShape && matchQ;
      });

      if (sizeGridHost) {
        sizeGridHost.innerHTML = list
          .map(function (s) {
            return (
              '<article class="card card-interactive">' +
              '  <div style="display:flex;justify-content:space-between;align-items:center;">' +
              '    <span class="badge badge-blue">' + u.escapeHtml(s.sizeName) + "</span>" +
              '    <span class="badge badge-navy">' + u.escapeHtml(s.shape) + "</span>" +
              "  </div>" +
              "  <h3>" + u.escapeHtml(s.typeName + " — " + s.dimensions) + "</h3>" +
              '  <p class="text-sm mb-1">' + u.escapeHtml(s.notes) + "</p>" +
              '  <div style="display:flex;justify-content:space-between;padding:8px 10px;background:var(--bg);border-radius:8px;font-size:0.86rem;">' +
              "    <strong>" + u.formatMRP(s.mrp) + "</strong>" +
              '    <span class="text-muted">Refill: <strong>' + u.formatMoney(s.refillPrice) + "</strong></span>" +
              "  </div>" +
              '  <div style="margin-top:auto;display:flex;gap:8px;padding-top:8px;">' +
              '    <a class="btn btn-primary btn-sm" style="flex:1" href="creator.html?size=' + encodeURIComponent(s.id) + '">Customise</a>' +
              '    <button type="button" class="btn btn-outline btn-sm" data-compare-id="' + u.escapeHtml(s.id) + '">Compare</button>' +
              "  </div>" +
              "</article>"
            );
          })
          .join("");
      }

      if (sizeTableBody) {
        sizeTableBody.innerHTML = list
          .map(function (s) {
            return (
              "<tr>" +
              "  <td><strong>" + u.escapeHtml(s.sizeName) + "</strong></td>" +
              "  <td>" + u.escapeHtml(s.typeName) + "</td>" +
              "  <td>" + u.escapeHtml(s.dimensions) + "</td>" +
              "  <td>" + u.escapeHtml(s.shape) + (s.isDistributionTable ? " (table)" : "") + "</td>" +
              "  <td><strong>" + u.formatMRP(s.mrp) + "</strong></td>" +
              "  <td>" + u.formatMoney(s.refillPrice) + "</td>" +
              '  <td><a class="btn btn-primary btn-sm" href="creator.html?size=' + encodeURIComponent(s.id) + '">Customise</a></td>' +
              "</tr>"
            );
          })
          .join("");
      }
    }

    if (readyHost) {
      readyHost.innerHTML = cfg.readyMadeStamps
        .map(function (rm) {
          return (
            '<article class="card card-interactive">' +
            '  <div style="border:2px solid var(--navy-900);padding:10px;border-radius:6px;text-align:center;font-weight:800;letter-spacing:0.06em;color:var(--navy-900);background:var(--bg);">' +
            u.escapeHtml(rm.name) +
            "  </div>" +
            '  <div style="display:flex;justify-content:space-between;align-items:center;">' +
            '    <span class="text-sm fw-700">' + u.escapeHtml(rm.name) + "</span>" +
            "    <strong>" + u.formatMRP(rm.mrp) + "</strong>" +
            "  </div>" +
            '  <div style="display:flex;gap:8px;">' +
            '    <a class="btn btn-outline btn-sm" style="flex:1" href="creator.html?template=' + encodeURIComponent(rm.templateId) + '">Customise</a>' +
            '    <a class="btn btn-whatsapp btn-sm" target="_blank" rel="noopener" href="' +
            u.buildWhatsAppUrl("Hello R.S Enterprises, I want ready-made stamp: " + rm.name + " (" + u.formatMRP(rm.mrp) + ")") +
            '">Order</a>' +
            "  </div>" +
            "</article>"
          );
        })
        .join("");
    }

    if (!prodHost.dataset.rsBound) {
      prodHost.dataset.rsBound = "1";
      [searchInput, catSelect, priceSelect, sortSelect].forEach(function (el) {
        if (el) el.addEventListener("input", function () { drawProducts(); drawSizes(); });
        if (el) el.addEventListener("change", function () { drawProducts(); drawSizes(); });
      });

      document.querySelectorAll("[data-shape-filter]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          activeShape = btn.getAttribute("data-shape-filter");
          document.querySelectorAll("[data-shape-filter]").forEach(function (b) {
            b.classList.toggle("active", b === btn);
          });
          drawSizes();
        });
      });

      var gridBtn = document.getElementById("viewGridBtn");
      var listBtn = document.getElementById("viewListBtn");
      if (gridBtn) gridBtn.addEventListener("click", function () { viewMode = "grid"; drawProducts(); });
      if (listBtn) listBtn.addEventListener("click", function () { viewMode = "list"; drawProducts(); });
    }
    document.querySelectorAll("[data-shape-filter]").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-shape-filter") === activeShape);
    });

    // Delegated Compare & Quick View
    document.addEventListener("click", function (e) {
      var compBtn = e.target.closest("[data-compare-id]");
      if (compBtn) {
        var cid = compBtn.getAttribute("data-compare-id");
        if (compareIds.indexOf(cid) === -1) {
          if (compareIds.length >= 3) compareIds.shift();
          compareIds.push(cid);
        } else {
          compareIds = compareIds.filter(function (x) { return x !== cid; });
        }
        renderCompareTray();
      }

      var qvBtn = e.target.closest("[data-quick-view]");
      if (qvBtn) {
        var pid = qvBtn.getAttribute("data-quick-view");
        var p = cfg.products.find(function (x) { return x.id === pid; });
        var modal = document.getElementById("productQuickViewModal");
        var title = document.getElementById("qvTitle");
        var body = document.getElementById("qvBody");
        if (p && modal && body) {
          if (title) title.textContent = p.shortName;
          var specsRows = Object.keys(p.specs || {}).map(function (k) {
            return "<tr><th>" + u.escapeHtml(k) + "</th><td>" + u.escapeHtml(p.specs[k]) + "</td></tr>";
          }).join("");
          body.innerHTML =
            '<div class="grid-2" style="align-items:start;">' +
            '  <div class="card-media"><img src="' + u.escapeHtml(p.image) + '" alt="' + u.escapeHtml(p.shortName) + '" /></div>' +
            "  <div>" +
            '    <span class="badge badge-blue">' + u.escapeHtml(p.category) + "</span>" +
            '    <h3 class="mt-1">' + u.escapeHtml(p.name) + "</h3>" +
            '    <p class="text-sm">' + u.escapeHtml(p.description) + "</p>" +
            '    <p class="fw-700 text-navy">' + u.escapeHtml(p.priceNote) + "</p>" +
            '    <div style="display:flex;flex-wrap:wrap;gap:8px;">' +
            '      <a class="btn btn-primary btn-sm" href="product.html?id=' + encodeURIComponent(p.id) + '">Full Product Page</a>' +
            (p.customizable ? '<a class="btn btn-outline btn-sm" href="creator.html?size=' + encodeURIComponent(p.defaultSizeId || "Type-A") + '">Open Studio</a>' : "") +
            "    </div>" +
            "  </div>" +
            "</div>" +
            (specsRows ? '<div class="table-wrap mt-2"><table class="data-table"><tbody>' + specsRows + "</tbody></table></div>" : "");
          modal.classList.add("open");
          modal.setAttribute("aria-hidden", "false");
        }
      }
    });

    var closeQv = document.getElementById("closeQuickViewBtn");
    var qvModal = document.getElementById("productQuickViewModal");
    if (closeQv && qvModal) {
      closeQv.addEventListener("click", function () { qvModal.classList.remove("open"); });
      qvModal.addEventListener("click", function (e) { if (e.target === qvModal) qvModal.classList.remove("open"); });
    }

    var clrComp = document.getElementById("clearCompareBtn");
    if (clrComp) clrComp.addEventListener("click", function () { compareIds = []; renderCompareTray(); });

    var openCatChart = document.getElementById("openCatalogSizeChartBtn");
    var catChartPanel = document.getElementById("catalogSizeChartPanel");
    var closeCatChart = document.getElementById("closeCatalogSizeChartBtn");
    if (openCatChart && catChartPanel) {
      openCatChart.addEventListener("click", function () {
        var open = catChartPanel.style.display === "block";
        catChartPanel.style.display = open ? "none" : "block";
      });
    }
    if (closeCatChart && catChartPanel) {
      closeCatChart.addEventListener("click", function () { catChartPanel.style.display = "none"; });
    }

    drawProducts();
    drawSizes();
    renderRecentlyViewed();
  }

  function renderProductDetailPage() {
    var root = document.getElementById("productDetailRoot");
    if (!root) return;

    var params = new URLSearchParams(window.location.search);
    var pid = params.get("id") || "sun-stamper";
    var prod = cfg.products.find(function (p) { return p.id === pid; }) || cfg.products[0];

    document.title = prod.shortName + " | R.S Enterprises Baddi";
    var bc = document.getElementById("pdBreadcrumbName");
    if (bc) bc.textContent = prod.shortName;

    // Save to Recently Viewed
    try {
      var raw = window.sessionStorage && window.sessionStorage.getItem("rs_recent_products");
      var arr = raw ? JSON.parse(raw) : [];
      arr = [prod.id].concat(arr.filter(function (x) { return x !== prod.id; })).slice(0, 6);
      window.sessionStorage && window.sessionStorage.setItem("rs_recent_products", JSON.stringify(arr));
    } catch (e) {}

    var gallery = prod.gallery && prod.gallery.length ? prod.gallery : [prod.image];
    var specsRows = Object.keys(prod.specs || {}).map(function (k) {
      return "<tr><th>" + u.escapeHtml(k) + "</th><td>" + u.escapeHtml(prod.specs[k]) + "</td></tr>";
    }).join("");
    var appsHtml = (prod.applications || []).map(function (a) {
      return '<span class="badge badge-navy">' + u.escapeHtml(a) + "</span>";
    }).join("");

    root.innerHTML =
      '<div class="grid-2" style="align-items:start;gap:32px;">' +
      "  <div>" +
      '    <div class="card" style="padding:12px;">' +
      '      <img id="pdMainImage" src="' + u.escapeHtml(gallery[0]) + '" alt="' + u.escapeHtml(prod.shortName) + '" style="width:100%;height:auto;border-radius:8px;cursor:zoom-in;" />' +
      '      <span class="text-xs text-muted mt-1">Click image to zoom</span>' +
      "    </div>" +
      '    <div style="display:flex;gap:10px;margin-top:10px;flex-wrap:wrap;">' +
      gallery.map(function (g) {
        return '<button type="button" class="card" style="padding:4px;width:78px;cursor:pointer;" data-pd-thumb="' + u.escapeHtml(g) + '"><img src="' + u.escapeHtml(g) + '" alt="Thumbnail" style="width:100%;aspect-ratio:1/1;object-fit:cover;border-radius:4px;" /></button>';
      }).join("") +
      "    </div>" +
      "  </div>" +
      "  <div>" +
      '    <span class="badge badge-blue">' + u.escapeHtml(prod.category) + "</span>" +
      '    <h1 class="mt-1" style="font-size:clamp(1.6rem,3vw,2.3rem);">' + u.escapeHtml(prod.name) + "</h1>" +
      '    <p class="mt-1">' + u.escapeHtml(prod.description) + "</p>" +
      '    <div class="alert-info mb-2"><strong>Pricing:</strong> ' + u.escapeHtml(prod.priceNote) + "</div>" +
      '    <div style="display:flex;flex-wrap:wrap;gap:10px;margin-bottom:18px;">' +
      (prod.customizable
        ? '<a class="btn btn-primary btn-lg" href="creator.html?size=' + encodeURIComponent(prod.defaultSizeId || "Type-A") + '">Customise in Stamp Studio</a>'
        : '<a class="btn btn-primary btn-lg" href="pharma-b2b.html#b2b-quote">Request Quotation</a>') +
      '      <a class="btn btn-whatsapp btn-lg" target="_blank" rel="noopener" href="' + u.buildWhatsAppUrl("Hello R.S Enterprises, I am interested in: " + prod.name) + '">WhatsApp Enquiry</a>' +
      "    </div>" +
      '    <h3>Technical Specifications</h3>' +
      '    <div class="table-wrap mt-1"><table class="data-table"><tbody>' + specsRows + "</tbody></table></div>" +
      (appsHtml ? '<div class="mt-2"><h4 class="mb-1">Common Applications</h4><div style="display:flex;flex-wrap:wrap;gap:6px;">' + appsHtml + "</div></div>" : "") +
      "  </div>" +
      "</div>";

    var mainImg = document.getElementById("pdMainImage");
    root.querySelectorAll("[data-pd-thumb]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (mainImg) mainImg.src = btn.getAttribute("data-pd-thumb");
      });
    });

    var zoomModal = document.getElementById("pdZoomModal");
    var zoomImg = document.getElementById("pdZoomImg");
    var closeZoom = document.getElementById("closePdZoomBtn");
    if (mainImg && zoomModal && zoomImg) {
      mainImg.addEventListener("click", function () {
        zoomImg.src = mainImg.src;
        zoomModal.classList.add("open");
      });
    }
    if (closeZoom && zoomModal) {
      closeZoom.addEventListener("click", function () { zoomModal.classList.remove("open"); });
      zoomModal.addEventListener("click", function (e) { if (e.target === zoomModal) zoomModal.classList.remove("open"); });
    }

    var relHost = document.getElementById("pdRelatedGrid");
    if (relHost) {
      relHost.innerHTML = cfg.products
        .filter(function (p) { return p.id !== prod.id; })
        .slice(0, 3)
        .map(function (p) {
          return (
            '<a class="card card-interactive" href="product.html?id=' + encodeURIComponent(p.id) + '">' +
            '  <div class="card-media"><img src="' + u.escapeHtml(p.image) + '" alt="' + u.escapeHtml(p.shortName) + '" loading="lazy" /></div>' +
            "  <h3>" + u.escapeHtml(p.shortName) + "</h3>" +
            '  <span class="text-xs text-muted">' + u.escapeHtml(p.priceNote) + "</span>" +
            "</a>"
          );
        })
        .join("");
    }
  }

  function renderPharmaPage() {
    var b2bHost = document.getElementById("pharmaProductsGrid");
    if (b2bHost) {
      b2bHost.innerHTML = cfg.products
        .filter(function (p) { return p.b2b; })
        .map(function (p) {
          return (
            '<article class="card card-interactive">' +
            '  <a class="card-media" href="product.html?id=' + encodeURIComponent(p.id) + '">' +
            '    <img src="' + u.escapeHtml(p.image) + '" alt="' + u.escapeHtml(p.shortName) + '" loading="lazy" />' +
            "  </a>" +
            '  <div style="display:flex;justify-content:space-between;align-items:center;">' +
            '    <span class="badge badge-blue">' + u.escapeHtml(p.category) + "</span>" +
            '    <span class="badge badge-navy">' + u.escapeHtml(p.badge) + "</span>" +
            "  </div>" +
            '  <h3><a href="product.html?id=' + encodeURIComponent(p.id) + '">' + u.escapeHtml(p.name) + "</a></h3>" +
            '  <p class="text-sm mb-1">' + u.escapeHtml(p.description) + "</p>" +
            '  <div style="margin-top:auto;display:flex;gap:8px;">' +
            '    <a class="btn btn-primary btn-sm" href="#b2b-quote">Add to Quote</a>' +
            '    <a class="btn btn-outline btn-sm" href="product.html?id=' + encodeURIComponent(p.id) + '">Specs</a>' +
            "  </div>" +
            "</article>"
          );
        })
        .join("");
    }

    // Downloadable Industrial Catalogue
    var dlCatBtn = document.getElementById("downloadB2bCatalogueBtn");
    if (dlCatBtn && !dlCatBtn.dataset.rsBound) {
      dlCatBtn.dataset.rsBound = "1";
      dlCatBtn.addEventListener("click", function () {
        var lines = [
          "R.S ENTERPRISES — PHARMACEUTICAL & INDUSTRIAL MARKING CATALOGUE",
          "Address: Village Katha, Opp. S P Office, Baddi-Brotiwala Road, Baddi, HP 174103",
          "Phone / WhatsApp: +917814432355 | Call: +919501868925 | Email: bbrs355@gmail.com",
          "======================================================================",
          ""
        ];
        cfg.products.forEach(function (p, i) {
          lines.push((i + 1) + ". " + p.name);
          lines.push("   Category: " + p.category + " | Pricing: " + p.priceNote);
          lines.push("   " + p.description);
          lines.push("");
        });
        var blob = new Blob([lines.join("\n")], { type: "text/plain" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = "RS-Enterprises-Baddi-Catalogue.txt";
        a.click();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      });
    }

    // Multi-product Quote Builder
    var quoteItems = [];
    var itemsHost = document.getElementById("b2bItemsList");
    var addItemBtn = document.getElementById("b2bAddItemBtn");
    function drawQuoteItems() {
      if (!itemsHost) return;
      if (quoteItems.length === 0) {
        itemsHost.innerHTML = '<div class="text-xs text-muted">No line items added yet — select a product above and click "+ Add Product to Quote".</div>';
        return;
      }
      itemsHost.innerHTML = quoteItems
        .map(function (it, idx) {
          return (
            '<div class="layer-row" style="margin-bottom:6px;">' +
            "  <div><strong>" + u.escapeHtml(it.product) + '</strong> <span class="text-xs text-muted">(' + u.escapeHtml(it.dims || "Standard") + " &middot; Qty: " + u.escapeHtml(it.qty || "1") + ")</span></div>" +
            '  <button type="button" class="btn btn-ghost btn-sm" data-rm-b2b="' + idx + '">Remove</button>' +
            "</div>"
          );
        })
        .join("");
    }
    if (addItemBtn) {
      addItemBtn.addEventListener("click", function () {
        var prod = document.getElementById("b2bItemSelect").value;
        var dims = document.getElementById("b2bItemDims").value.trim() || "Standard";
        var qty = document.getElementById("b2bItemQty").value.trim() || "1";
        quoteItems.push({ product: prod, dims: dims, qty: qty });
        document.getElementById("b2bItemDims").value = "";
        document.getElementById("b2bItemQty").value = "";
        drawQuoteItems();
      });
      drawQuoteItems();
    }
    if (itemsHost) {
      itemsHost.addEventListener("click", function (e) {
        var rm = e.target.closest("[data-rm-b2b]");
        if (!rm) return;
        quoteItems.splice(parseInt(rm.getAttribute("data-rm-b2b"), 10), 1);
        drawQuoteItems();
      });
    }

    var quoteMode = "Quotation Request";
    var modeQuoteBtn = document.getElementById("modeQuoteBtn");
    var modeVendorBtn = document.getElementById("modeVendorBtn");
    var bqSubmitBtn = document.getElementById("bqSubmitBtn");
    if (modeQuoteBtn && modeVendorBtn) {
      modeQuoteBtn.addEventListener("click", function () {
        quoteMode = "Quotation Request";
        modeQuoteBtn.classList.add("active");
        modeVendorBtn.classList.remove("active");
        if (bqSubmitBtn) bqSubmitBtn.textContent = "Generate Quotation Request";
      });
      modeVendorBtn.addEventListener("click", function () {
        quoteMode = "Vendor Registration Enquiry";
        modeVendorBtn.classList.add("active");
        modeQuoteBtn.classList.remove("active");
        if (bqSubmitBtn) bqSubmitBtn.textContent = "Submit Vendor Registration";
      });
    }

    var repeatBtn = document.getElementById("repeatLastB2bBtn");
    if (repeatBtn && api) {
      repeatBtn.addEventListener("click", function () {
        var quotes = api.readLocal("rs_enterprises_b2b_quotes", []);
        if (!quotes.length) return;
        var last = quotes[0];
        document.getElementById("bqCompany").value = last.company || "";
        document.getElementById("bqPerson").value = last.person || "";
        document.getElementById("bqPhone").value = last.phone || "";
        document.getElementById("bqEmail").value = last.email || "";
        document.getElementById("bqGst").value = last.gst || "";
        if (Array.isArray(last.items)) {
          quoteItems = last.items.slice();
          drawQuoteItems();
        }
      });
    }

    var form = document.getElementById("bulkQuoteForm");
    var success = document.getElementById("bulkQuoteSuccess");
    if (form && !form.dataset.rsBound) {
      form.dataset.rsBound = "1";
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var company = document.getElementById("bqCompany").value.trim();
        var person = document.getElementById("bqPerson").value.trim();
        var phone = document.getElementById("bqPhone").value.trim();
        var email = document.getElementById("bqEmail").value.trim();
        var gst = document.getElementById("bqGst").value.trim();
        var reqDate = document.getElementById("bqRequiredDate").value;
        var msg = document.getElementById("bqMessage").value.trim();

        var itemsToSend = quoteItems.length
          ? quoteItems
          : [{ product: document.getElementById("b2bItemSelect").value, dims: "Standard", qty: "As required" }];

        var quoteId = "QT-" + Date.now().toString(36).toUpperCase();
        var itemLines = itemsToSend.map(function (it, idx) {
          return (idx + 1) + ". " + it.product + " (" + it.dims + ") x " + it.qty;
        });

        var summaryText =
          "Hello R.S Enterprises,\n" +
          quoteMode + " (" + quoteId + ")\n" +
          "Company: " + company + "\n" +
          "Contact: " + person + " (" + phone + ")\n" +
          (email ? "Email: " + email + "\n" : "") +
          (gst ? "GST: " + gst + "\n" : "") +
          (reqDate ? "Required By: " + reqDate + "\n" : "") +
          "Products:\n" + itemLines.join("\n") + "\n" +
          (msg ? "Notes: " + msg : "");

        var sampleInput = document.getElementById("bqSampleFile");
        var sampleName = sampleInput && sampleInput.files && sampleInput.files[0] ? sampleInput.files[0].name : "";

        if (api) {
          api.saveB2BQuoteLocally({
            id: quoteId,
            mode: quoteMode,
            company: company,
            person: person,
            phone: phone,
            email: email,
            gst: gst,
            requiredDate: reqDate,
            items: itemsToSend,
            sampleFile: sampleName,
            notes: msg
          });
          api.submitOrder({
            id: quoteId,
            type: quoteMode,
            name: person,
            phone: phone,
            company: company,
            delivery: "B2B Factory Enquiry",
            summary: itemsToSend.length + " industrial item(s) — " + itemsToSend[0].product,
            details: summaryText
          });
        }

        if (success) {
          success.style.display = "block";
          success.innerHTML =
            "<strong>" + u.escapeHtml(quoteMode) + " Generated (" + u.escapeHtml(quoteId) + ")</strong>" +
            "<p class='mt-1 mb-2'>Recorded for <strong>" + u.escapeHtml(company) + "</strong> (" + itemsToSend.length + " line item(s)).</p>" +
            '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
            '  <a class="btn btn-whatsapp btn-sm" target="_blank" rel="noopener" href="' + u.buildWhatsAppUrl(summaryText) + '">Send Quotation on WhatsApp</a>' +
            '  <button type="button" class="btn btn-outline btn-sm" id="dlQuoteSummaryBtn">Download Summary (.txt)</button>' +
            "</div>";
          var dlBtn = document.getElementById("dlQuoteSummaryBtn");
          if (dlBtn) {
            dlBtn.addEventListener("click", function () {
              var blob = new Blob([summaryText], { type: "text/plain" });
              var url = URL.createObjectURL(blob);
              var a = document.createElement("a");
              a.href = url;
              a.download = quoteId + "-Summary.txt";
              a.click();
              setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
            });
          }
        }
      });
    }
  }

  function renderRefillingPage() {
    var modelSel = document.getElementById("refillModelSelect");
    var colorHost = document.getElementById("refillColorSelector");
    var resBox = document.getElementById("refillResultBox");
    var waBtn = document.getElementById("refillWhatsAppBtn");
    var tbody = document.getElementById("refillPriceTableBody");

    var selInk = "blue";

    function updateRefillDisplay() {
      if (!modelSel || !resBox) return;
      var sz = cfg.stampSizes.find(function (s) { return s.id === modelSel.value; }) || cfg.stampSizes[0];
      var inkObj = cfg.inkColors.find(function (c) { return c.id === selInk; }) || cfg.inkColors[0];
      resBox.innerHTML =
        "<strong>" + u.escapeHtml(sz.sizeName + " (" + sz.typeName + " — " + sz.dimensions + ")") + "</strong><br>" +
        "Selected Ink: <strong>" + u.escapeHtml(inkObj.name) + "</strong> &middot; " +
        "Refilling Price: <strong class='text-royal'>" + u.formatMoney(sz.refillPrice) + "</strong><br>" +
        "<span class='text-xs text-muted'>Shop location: Village Katha, Opp. S P Office, Baddi-Brotiwala Road</span>";
      if (waBtn) {
        waBtn.href = u.buildWhatsAppUrl(
          "Hello R.S Enterprises, I need stamp refilling for " + sz.sizeName + " (" + sz.typeName + ", " + sz.dimensions + ") in " + inkObj.name + " ink. Refill rate: " + u.formatMoney(sz.refillPrice)
        );
      }
    }

    if (modelSel) {
      modelSel.innerHTML = cfg.stampSizes
        .map(function (s) {
          return '<option value="' + u.escapeHtml(s.id) + '">' + u.escapeHtml(s.sizeName + " (" + s.typeName + ") — " + s.dimensions) + "</option>";
        })
        .join("");
      modelSel.addEventListener("change", updateRefillDisplay);
    }

    if (colorHost) {
      colorHost.innerHTML = cfg.inkColors
        .map(function (c) {
          return '<button type="button" class="ink-dot-btn' + (c.id === selInk ? " active" : "") + '" data-ref-ink="' + c.id + '" style="background:' + c.hex + '" title="' + c.name + '"></button>';
        })
        .join("");
      colorHost.addEventListener("click", function (e) {
        var b = e.target.closest("[data-ref-ink]");
        if (!b) return;
        selInk = b.getAttribute("data-ref-ink");
        colorHost.querySelectorAll(".ink-dot-btn").forEach(function (x) { x.classList.toggle("active", x === b); });
        updateRefillDisplay();
      });
    }

    updateRefillDisplay();

    if (tbody) {
      tbody.innerHTML = cfg.stampSizes
        .map(function (s) {
          return (
            "<tr>" +
            "  <td><strong>" + u.escapeHtml(s.sizeName) + "</strong></td>" +
            "  <td>" + u.escapeHtml(s.typeName) + "</td>" +
            "  <td>" + u.escapeHtml(s.dimensions) + "</td>" +
            "  <td>" + u.escapeHtml(s.shape) + "</td>" +
            "  <td><strong>" + u.formatMoney(s.refillPrice) + "</strong></td>" +
            "  <td>" + u.formatMRP(s.mrp) + "</td>" +
            '  <td><a class="btn btn-whatsapp btn-sm" target="_blank" rel="noopener" href="' +
            u.buildWhatsAppUrl("Hello R.S Enterprises, I want stamp refilling for " + s.sizeName + " (" + s.typeName + ", " + s.dimensions + ") — " + u.formatMoney(s.refillPrice)) +
            '">Book Refill</a></td>' +
            "</tr>"
          );
        })
        .join("");
    }
  }

  function renderReviewsPage() {
    var host = document.getElementById("reviewsPageGrid");
    if (!host) return;
    host.innerHTML = cfg.reviews
      .map(function (r) {
        return (
          '<article class="card">' +
          '  <div class="text-xs fw-700 text-royal">5.0 / 5 &middot; ' + u.escapeHtml(r.source) + "</div>" +
          '  <p style="font-size:1.02rem;font-weight:600;color:var(--heading);margin-bottom:0;">&ldquo;' + u.escapeHtml(r.quote) + "&rdquo;</p>" +
          "</article>"
        );
      })
      .join("");
  }

  function renderContactPage() {
    var form = document.getElementById("contactEnquiryForm");
    var success = document.getElementById("contactEnquirySuccess");
    if (!form || form.dataset.rsBound) return;
    form.dataset.rsBound = "1";
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = document.getElementById("ctName").value.trim();
      var phone = document.getElementById("ctPhone").value.trim();
      var company = document.getElementById("ctCompany").value.trim();
      var delivery = document.getElementById("ctDelivery").value;
      var msg = document.getElementById("ctMessage").value.trim();

      var waText =
        "Hello R.S Enterprises, Contact Enquiry:\nName: " + name + "\nPhone: " + phone +
        (company ? "\nCompany: " + company : "") + "\nPreference: " + delivery + "\nMessage: " + msg;

      u.submitOrderToServer({
        type: "Contact Enquiry",
        name: name,
        phone: phone,
        company: company,
        delivery: delivery,
        summary: msg.slice(0, 120),
        details: waText
      });

      if (success) {
        success.style.display = "block";
        success.innerHTML =
          "<strong>Thank you, " + u.escapeHtml(name) + "! Your enquiry is recorded.</strong>" +
          "<p class='mt-1 mb-2'>Send directly on WhatsApp or call " + cfg.business.phonePrimary + " / " + cfg.business.phoneSecondary + ".</p>" +
          '<a class="btn btn-whatsapp btn-sm" target="_blank" rel="noopener" href="' + u.buildWhatsAppUrl(waText) + '">Send on WhatsApp</a>';
      }
    });
  }

  function renderFaqHost(targetId) {
    var host = document.getElementById(targetId);
    if (!host) return;
    host.innerHTML = cfg.faqs
      .map(function (item, idx) {
        return (
          '<div class="faq-item' + (idx === 0 ? " open" : "") + '">' +
          '  <button type="button" class="faq-q" aria-expanded="' + (idx === 0 ? "true" : "false") + '">' +
          "    <span>" + u.escapeHtml(item.q) + "</span>" +
          '    <span class="faq-icon">' + (idx === 0 ? "−" : "+") + "</span>" +
          "  </button>" +
          '  <div class="faq-a">' + u.escapeHtml(item.a) + "</div>" +
          "</div>"
        );
      })
      .join("");

    if (!host.dataset.rsBound) {
      host.dataset.rsBound = "1";
      host.addEventListener("click", function (e) {
      var btn = e.target.closest(".faq-q");
      if (!btn) return;
      var item = btn.closest(".faq-item");
      var open = item.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      var ic = btn.querySelector(".faq-icon");
      if (ic) ic.textContent = open ? "−" : "+";
      });
    }
  }

  function renderAllPages() {
    renderHomePage();
    renderProductsPage();
    renderProductDetailPage();
    renderPharmaPage();
    renderRefillingPage();
    renderReviewsPage();
    renderContactPage();
    renderFaqHost("faqAccordionHost");
    renderFaqHost("homeFaqHost");
    renderFaqHost("refillFaqHost");
  }

  document.addEventListener("DOMContentLoaded", function () {
    renderAllPages();
    if (api && typeof api.fetchSiteConfig === "function") {
      api.fetchSiteConfig().then(function (updated) {
        if (updated) {
          if (window.RS_UTILS && window.RS_UTILS.injectHeaderAndFooter) {
            window.RS_UTILS.injectHeaderAndFooter();
          }
          renderAllPages();
        }
      });
    }
  });
})();
