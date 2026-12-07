/**
 * ============================================================================
 * R.S ENTERPRISES — HOSTINGER ADVANCED 15-MODULE ADMIN CONSOLE
 * ============================================================================
 * Authenticates via server Bearer token (Hostinger PHP + MySQL).
 * Includes SVG analytics, bulk order operations, multi-line GST invoices,
 * drag-and-drop media upload, staff role editing, and mobile drawer nav.
 * ============================================================================
 */

(function () {
  var TOKEN_KEY = "rs_enterprises_admin_token";
  var USER_KEY = "rs_enterprises_admin_user";
  var OVERRIDE_KEY = "rs_enterprises_config_override";
  var B2B_KEY = "rs_enterprises_b2b_quotes";
  var CUST_NOTES_KEY = "rs_enterprises_customer_notes";
  var NOTIF_READ_KEY = "rs_enterprises_notif_read";
  var INV_MOVEMENTS_KEY = "rs_enterprises_inventory_movements";

  var ORDER_STATUSES = [
    "New Enquiry",
    "Artwork Reviewing",
    "Awaiting Customer Approval",
    "Approved for Production",
    "In Production",
    "Ready for Pickup",
    "Completed",
    "Cancelled"
  ];
  var APPROVAL_STATUSES = ["Pending", "Proof Sent", "Approved", "Revision Requested"];
  var PAYMENT_STATUSES = ["Unpaid", "Advance Paid", "Paid in Full", "Refunded"];
  var LEAD_STATUSES = ["New Lead", "Quoted", "Negotiation", "Sample Dispatched", "Converted", "Closed"];

  var state = {
    backendType: "local",
    storageMode: "json",
    token: "",
    user: { username: "owner", actor: "Owner", role: "owner" },
    orders: [],
    b2bQuotes: [],
    designs: [],
    activityLogs: [],
    staff: [],
    mediaItems: [],
    customerNotes: {},
    readNotifications: [],
    selectedOrderIds: [],
    invoiceItems: [{ desc: "Sun Stamper Size A (23x63mm) Custom Pre-Ink Stamp", qty: 1, rate: 430 }],
    emailSettings: { recipient_email: "bbrs355@gmail.com", from_email: "auto", from_name: "R.S Enterprises Website", enabled: true },
    razorpaySettings: { enabled: false, key_id: "", has_secret: false },
    pollTimer: null
  };

  function el(id) {
    return document.getElementById(id);
  }

  function esc(val) {
    return window.RS_UTILS ? window.RS_UTILS.escapeHtml(val) : String(val || "");
  }

  function showToast(msg) {
    var box = el("adminToast");
    if (!box) return;
    box.textContent = msg;
    box.style.display = "block";
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () {
      box.style.display = "none";
    }, 3200);
  }

  function isHttp() {
    var p = window.location && window.location.protocol;
    return p === "http:" || p === "https:";
  }

  function loadLocalList(key, fallback) {
    return window.RS_API ? window.RS_API.readLocal(key, fallback !== undefined ? fallback : []) : (fallback !== undefined ? fallback : []);
  }

  function saveLocalList(key, val) {
    if (window.RS_API) window.RS_API.writeLocal(key, val);
  }

  function getSessionToken() {
    try { return window.sessionStorage.getItem(TOKEN_KEY) || ""; } catch (e) { return ""; }
  }

  function setSessionToken(tok, backend, user) {
    state.token = tok || "";
    if (backend) state.backendType = backend;
    if (user) state.user = user;
    try {
      if (tok) {
        window.sessionStorage.setItem(TOKEN_KEY, tok);
        window.sessionStorage.setItem(USER_KEY, JSON.stringify(state.user));
      } else {
        window.sessionStorage.removeItem(TOKEN_KEY);
        window.sessionStorage.removeItem(USER_KEY);
      }
    } catch (e) {}
  }

  function closeMobileDrawer() {
    var sb = el("adminSidebarNav");
    var bd = el("adminMobileBackdrop");
    if (sb) sb.classList.remove("mobile-open");
    if (bd) bd.classList.remove("open");
  }

  function openMobileDrawer() {
    var sb = el("adminSidebarNav");
    var bd = el("adminMobileBackdrop");
    var mh = el("adminSidebarMobileHead");
    if (mh) mh.style.display = "flex";
    if (sb) sb.classList.add("mobile-open");
    if (bd) bd.classList.add("open");
  }

  function switchAdminTab(tabName) {
    document.querySelectorAll("[data-admin-tab]").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-admin-tab") === tabName);
    });
    document.querySelectorAll("[data-quick-tab]").forEach(function (b) {
      var active = b.getAttribute("data-quick-tab") === tabName;
      b.classList.toggle("btn-primary", active);
      b.classList.toggle("btn-outline", !active);
    });
    document.querySelectorAll(".admin-pane").forEach(function (p) {
      p.classList.toggle("active", p.id === "pane-" + tabName);
    });
    closeMobileDrawer();
    if (tabName === "media" && state.backendType === "php" && !state.mediaItems.length) {
      fetchMediaList();
    }
  }

  function buildPublishableConfig() {
    return {
      business: window.RS_CONFIG.business,
      homepage: window.RS_CONFIG.homepage,
      categories: window.RS_CONFIG.categories,
      stampSizes: window.RS_CONFIG.stampSizes,
      readyMadeStamps: window.RS_CONFIG.readyMadeStamps,
      products: window.RS_CONFIG.products,
      reviews: window.RS_CONFIG.reviews,
      faqs: window.RS_CONFIG.faqs
    };
  }

  function saveConfigOverrides(publishToServer) {
    var clean = buildPublishableConfig();
    try { window.localStorage.setItem(OVERRIDE_KEY, JSON.stringify(clean)); } catch (e) {}
    if (publishToServer && state.backendType === "php" && state.token) {
      return window.fetch("api/site-config.php", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + state.token },
        body: JSON.stringify({ config: clean, token: state.token })
      })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (d && d.ok) showToast("Saved & published live to Hostinger");
          return d;
        })
        .catch(function () { showToast("Saved locally (server publish failed)"); });
    }
    return Promise.resolve({ ok: true });
  }

  function parseNumericRupee(str) {
    if (typeof str === "number" && Number.isFinite(str)) return str;
    var s = String(str || "");
    if (!s || /ask/i.test(s)) return 0;
    var m = s.replace(/,/g, "").match(/(\d+(?:\.\d+)?)/);
    return m ? parseFloat(m[1]) : 0;
  }

  function getOrderValue(o) {
    return typeof o.serverVerifiedTotal === "number" ? o.serverVerifiedTotal : parseNumericRupee(o.totalPrice);
  }

  function normalizeWaPhone(raw) {
    var d = String(raw || "").replace(/\D/g, "");
    if (!d) return "";
    if (d.length === 10) return "91" + d;
    if (d.length === 11 && d.charAt(0) === "0") return "91" + d.slice(1);
    return d;
  }

  function mergeOrders(serverList, localList) {
    var map = {};
    (serverList || []).concat(localList || []).forEach(function (o) {
      if (o && o.id) {
        map[o.id] = Object.assign(
          { status: "New Enquiry", approvalStatus: "Pending", paymentStatus: "Unpaid", internalNotes: "", history: [] },
          map[o.id] || {},
          o
        );
      }
    });
    return Object.keys(map)
      .map(function (k) { return map[k]; })
      .sort(function (a, b) {
        return String(b.createdAt || b.created_at || "").localeCompare(String(a.createdAt || a.created_at || ""));
      });
  }

  function mergeDesigns(serverDesigns, localDesigns) {
    var map = {};
    (serverDesigns || []).concat(localDesigns || []).forEach(function (d) {
      if (d && d.designRef) map[d.designRef] = Object.assign({}, map[d.designRef] || {}, d);
    });
    return Object.keys(map)
      .map(function (k) { return map[k]; })
      .sort(function (a, b) { return String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")); });
  }

  async function apiPost(bodyObj) {
    if (state.backendType !== "php" || !state.token) return { ok: false, local: true };
    try {
      var res = await window.fetch("api/orders.php", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + state.token },
        body: JSON.stringify(Object.assign({}, bodyObj, { token: state.token }))
      });
      return await res.json();
    } catch (e) {
      return { ok: false, error: "Network error" };
    }
  }

  async function tryServerLogin(username, password) {
    if (!isHttp()) return { ok: false, offline: true, error: "Not running over HTTP/HTTPS" };
    try {
      var res = await window.fetch("api/orders.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "login", username: username || "owner", password: password })
      });
      var ct = res.headers.get("content-type") || "";
      if (ct.indexOf("application/json") === -1) {
        return { ok: false, offline: true, error: "Static host detected (Hostinger PHP backend not active)." };
      }
      var json = await res.json();
      if (res.ok && json.ok && json.token) {
        return {
          ok: true,
          token: json.token,
          backend: "php",
          storage: json.storage || "json",
          user: json.user || { username: "owner", actor: "Owner", role: "owner" }
        };
      }
      return { ok: false, error: json.error || "Incorrect credentials", backend: "php" };
    } catch (e) {
      return { ok: false, offline: true, error: "No Hostinger PHP backend reachable." };
    }
  }

  async function syncFromServer() {
    var localOrders = loadLocalList("rs_enterprises_enquiries", []);
    var localB2B = loadLocalList(B2B_KEY, []);
    var localLogs = window.RS_API ? window.RS_API.getActivityLogs() : [];
    var localDesigns = window.RS_API ? window.RS_API.loadSavedDesigns() : [];
    var localCustNotes = loadLocalList(CUST_NOTES_KEY, {});
    var localReadNotifs = loadLocalList(NOTIF_READ_KEY, []);

    if (state.backendType === "local" || !state.token) {
      state.orders = mergeOrders([], localOrders);
      state.b2bQuotes = localB2B;
      state.designs = mergeDesigns([], localDesigns);
      state.activityLogs = localLogs;
      state.customerNotes = typeof localCustNotes === "object" && !Array.isArray(localCustNotes) ? localCustNotes : {};
      state.readNotifications = Array.isArray(localReadNotifs) ? localReadNotifs : [];
      return;
    }

    try {
      var res = await window.fetch("api/orders.php?token=" + encodeURIComponent(state.token), {
        headers: { Authorization: "Bearer " + state.token }
      });
      if (res.status === 401) { lockWorkspace(); return; }
      var data = await res.json();
      if (res.ok && data.ok) {
        if (data.storage) state.storageMode = data.storage;
        if (data.user) state.user = data.user;
        updateBackendBadges();

        state.orders = mergeOrders(data.orders || [], localOrders);
        var b2bMap = {};
        (data.b2bQuotes || []).concat(localB2B).forEach(function (q) {
          if (q && q.id) b2bMap[q.id] = Object.assign({}, b2bMap[q.id] || {}, q);
        });
        state.b2bQuotes = Object.keys(b2bMap).map(function (k) { return b2bMap[k]; });
        state.designs = mergeDesigns(data.designs || [], localDesigns);
        state.activityLogs = (data.activityLogs || []).concat(localLogs).slice(0, 150);
        state.customerNotes = Object.assign({}, localCustNotes, data.customerNotes || {});
        state.readNotifications = Array.from(new Set((data.readNotifications || []).concat(localReadNotifs)));

        if (Array.isArray(data.staff)) state.staff = data.staff;
        if (data.emailSettings) state.emailSettings = data.emailSettings;
        if (data.razorpaySettings) state.razorpaySettings = data.razorpaySettings;
        if (data.siteConfig && Object.keys(data.siteConfig).length && window.RS_API && window.RS_API.applyConfigPatch) {
          window.RS_API.applyConfigPatch(data.siteConfig);
        }
      }
    } catch (err) {
      state.orders = mergeOrders([], localOrders);
      state.b2bQuotes = localB2B;
      state.designs = mergeDesigns([], localDesigns);
      state.activityLogs = localLogs;
    }
  }

  function updateBackendBadges() {
    var badge = el("adminBackendBadge");
    if (badge) {
      badge.textContent = state.backendType === "php"
        ? (state.storageMode === "mysql" ? "Hostinger PHP + MySQL" : "Hostinger PHP (JSON)")
        : "Local Browser Mode";
    }
    var uBadge = el("adminUserBadge");
    if (uBadge && state.user) {
      uBadge.textContent = (state.user.actor || "Owner") + " (" + (state.user.role || "owner") + ")";
    }
  }

  async function pushOrderMutation(payload) {
    var local = loadLocalList("rs_enterprises_enquiries", []);
    if (payload.action === "update_order") {
      var found = false;
      local = local.map(function (o) {
        if (o.id === payload.id) { found = true; return Object.assign({}, o, payload.patch || {}); }
        return o;
      });
      if (!found) {
        var fromState = state.orders.find(function (o) { return o.id === payload.id; });
        if (fromState) local.unshift(Object.assign({}, fromState, payload.patch || {}));
      }
      saveLocalList("rs_enterprises_enquiries", local);
    } else if (payload.action === "delete_order") {
      saveLocalList("rs_enterprises_enquiries", local.filter(function (o) { return o.id !== payload.id; }));
    }
    if (state.backendType === "php" && state.token) {
      await apiPost(Object.assign({}, payload, payload.patch || {}));
    }
  }

  function startAutoPoll() {
    clearInterval(state.pollTimer);
    state.pollTimer = setInterval(function () {
      var toggle = el("notifAutoPollToggle");
      if (state.backendType !== "php" || !state.token || (toggle && !toggle.checked)) return;
      var prevCount = state.orders.length;
      syncFromServer().then(function () {
        if (state.orders.length > prevCount) showToast("New customer order received!");
        renderKpis();
        renderNotifications();
        renderSidebarCounts();
      });
    }, 45000);
  }

  function unlockWorkspace(backendLabel) {
    state.backendType = backendLabel || "local";
    el("adminLockScreen").style.display = "none";
    el("adminWorkspace").style.display = "block";
    el("adminHeaderActions").style.display = "flex";
    updateBackendBadges();
    syncFromServer().then(function () {
      renderAll();
      if (state.backendType === "php") {
        fetchMediaList();
        startAutoPoll();
      }
    });
  }

  function lockWorkspace() {
    clearInterval(state.pollTimer);
    setSessionToken("", "local", { username: "owner", actor: "Owner", role: "owner" });
    el("adminWorkspace").style.display = "none";
    el("adminHeaderActions").style.display = "none";
    el("adminLockScreen").style.display = "block";
  }

  // =========================================================================
  // 1. ADVANCED DASHBOARD & SVG TREND ANALYTICS
  // =========================================================================
  function renderKpis() {
    var orders = state.orders;
    var newCount = orders.filter(function (o) { return o.status === "New Enquiry"; }).length;
    var activeCount = orders.filter(function (o) {
      return ["Artwork Reviewing", "Awaiting Customer Approval", "Approved for Production", "In Production", "Ready for Pickup"].indexOf(o.status) >= 0;
    }).length;
    var completedCount = orders.filter(function (o) { return o.status === "Completed"; }).length;
    var revenue = orders.reduce(function (sum, o) {
      if (o.status === "Completed" || o.paymentStatus === "Paid in Full") return sum + getOrderValue(o);
      return sum;
    }, 0);
    var avgOrder = orders.length ? Math.round(orders.reduce(function (s, o) { return s + getOrderValue(o); }, 0) / orders.length) : 0;

    el("adminKpiGrid").innerHTML =
      kpiCard("Total Orders", String(orders.length), completedCount + " completed · " + activeCount + " active") +
      kpiCard("New Enquiries", String(newCount), "Awaiting first review") +
      kpiCard("Recorded Revenue", "₹" + revenue.toLocaleString("en-IN"), "Avg order: ₹" + avgOrder.toLocaleString("en-IN")) +
      kpiCard("B2B & Designs", String(state.b2bQuotes.length + " / " + state.designs.length), "Quotes & saved artworks");
  }

  function kpiCard(label, val, sub) {
    return (
      '<div class="admin-kpi">' +
      '<span class="kpi-label">' + esc(label) + "</span>" +
      '<span class="kpi-val">' + esc(val) + "</span>" +
      '<span class="text-xs text-muted">' + esc(sub) + "</span>" +
      "</div>"
    );
  }

  function renderSidebarCounts() {
    if (el("sideOrdersPill")) el("sideOrdersPill").textContent = String(state.orders.length);
    if (el("sideDesignsPill")) el("sideDesignsPill").textContent = String(getCombinedDesigns().length);
    if (el("sideB2BPill")) el("sideB2BPill").textContent = String(state.b2bQuotes.length);
  }

  function renderSevenDayChart() {
    var host = el("dashTrendChart");
    if (!host) return;
    var days = [];
    for (var i = 6; i >= 0; i--) {
      var d = new Date(Date.now() - i * 86400000);
      var key = d.toISOString().slice(0, 10);
      days.push({ key: key, label: key.slice(5), count: 0, rev: 0 });
    }
    state.orders.forEach(function (o) {
      var dayKey = String(o.createdAt || "").slice(0, 10);
      var slot = days.find(function (x) { return x.key === dayKey; });
      if (slot) {
        slot.count += 1;
        slot.rev += getOrderValue(o);
      }
    });

    var maxCount = Math.max(1, Math.max.apply(null, days.map(function (x) { return x.count; })));
    var w = 440, h = 155, padB = 28, barW = 36, gap = 22;
    var svgBars = days.map(function (d, idx) {
      var x = 18 + idx * (barW + gap);
      var barH = Math.round(((h - padB - 24) * d.count) / maxCount);
      var y = h - padB - barH;
      return (
        '<rect x="' + x + '" y="' + y + '" width="' + barW + '" height="' + Math.max(3, barH) + '" rx="6" fill="' + (d.count ? "#155EEF" : "#E4E7EC") + '"/>' +
        '<text x="' + (x + barW / 2) + '" y="' + (y - 6) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#0B1F3A">' + d.count + '</text>' +
        '<text x="' + (x + barW / 2) + '" y="' + (h - 8) + '" text-anchor="middle" font-size="10" fill="#64748B">' + esc(d.label) + '</text>'
      );
    }).join("");

    host.innerHTML =
      '<svg viewBox="0 0 ' + w + ' ' + h + '" style="width:100%;min-width:300px;height:auto;display:block;">' +
      '<line x1="10" y1="' + (h - padB) + '" x2="' + (w - 10) + '" y2="' + (h - padB) + '" stroke="#CBD5E1" stroke-width="1"/>' +
      svgBars +
      '</svg>';
  }

  function renderDashboard() {
    renderSevenDayChart();

    // Priority Action Queue
    var pq = state.orders.filter(function (o) {
      return o.status === "New Enquiry" || o.status === "Ready for Pickup" || o.approvalStatus === "Revision Requested";
    }).slice(0, 5);
    if (el("dashPriorityBadge")) el("dashPriorityBadge").textContent = pq.length + " pending";
    if (el("dashPriorityQueue")) {
      el("dashPriorityQueue").innerHTML = pq.length
        ? pq.map(function (o) {
            return (
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid var(--border);">' +
              '<div><strong class="text-xs">' + esc(o.id) + '</strong> &middot; <span class="text-xs">' + esc(o.name) + '</span>' +
              '<div class="text-xs text-muted">' + esc(o.status) + ' &middot; ' + esc(o.totalPrice || "-") + '</div></div>' +
              '<div style="display:flex;gap:6px;">' +
              (o.status === "New Enquiry" ? '<button type="button" class="btn btn-primary btn-sm pq-accept-btn" data-id="' + esc(o.id) + '">Accept</button>' : '') +
              '<button type="button" class="btn btn-secondary btn-sm pq-view-btn">Open</button>' +
              '</div></div>'
            );
          }).join("")
        : '<p class="text-sm text-muted">No urgent items in the priority queue.</p>';

      el("dashPriorityQueue").querySelectorAll(".pq-accept-btn").forEach(function (b) {
        b.addEventListener("click", function () {
          updateOrderField(b.getAttribute("data-id"), { status: "Approved for Production" }, "Accepted from Dashboard");
          renderOrders();
        });
      });
      el("dashPriorityQueue").querySelectorAll(".pq-view-btn").forEach(function (b) {
        b.addEventListener("click", function () { switchAdminTab("orders"); });
      });
    }

    // Payment health pills
    if (el("dashPaymentSummary")) {
      var paid = 0, adv = 0, unpaid = 0;
      state.orders.forEach(function (o) {
        var v = getOrderValue(o);
        if (o.paymentStatus === "Paid in Full") paid += v;
        else if (o.paymentStatus === "Advance Paid") adv += v;
        else if (o.status !== "Cancelled") unpaid += v;
      });
      el("dashPaymentSummary").innerHTML =
        '<div style="display:flex;flex-wrap:wrap;gap:6px;">' +
        '<span class="badge badge-green">Paid: ₹' + paid.toLocaleString("en-IN") + '</span>' +
        '<span class="badge badge-amber">Advance: ₹' + adv.toLocaleString("en-IN") + '</span>' +
        '<span class="badge badge-red">Unpaid: ₹' + unpaid.toLocaleString("en-IN") + '</span>' +
        '</div>';
    }

    var total = Math.max(1, state.orders.length);
    var statusCounts = {};
    ORDER_STATUSES.forEach(function (s) { statusCounts[s] = 0; });
    state.orders.forEach(function (o) {
      var s = o.status || "New Enquiry";
      statusCounts[s] = (statusCounts[s] || 0) + 1;
    });

    if (el("dashStatusBars")) {
      el("dashStatusBars").innerHTML = ORDER_STATUSES.map(function (s) {
        var c = statusCounts[s] || 0;
        var pct = state.orders.length ? Math.round((c / total) * 100) : 0;
        return (
          '<div class="admin-bar-row">' +
          '<div style="display:flex;justify-content:space-between;font-size:12.5px;"><span>' + esc(s) + '</span><strong>' + c + '</strong></div>' +
          '<div class="admin-bar-track"><div class="admin-bar-fill" style="width:' + pct + '%;"></div></div>' +
          '</div>'
        );
      }).join("");
    }

    var prods = (window.RS_CONFIG.products || []).filter(function (p) { return p.enabled !== false; });
    var low = prods.filter(function (p) {
      return typeof p.stockQty === "number" && typeof p.lowStockThreshold === "number" && p.stockQty <= p.lowStockThreshold;
    });
    el("lowStockBadge").textContent = low.length + " alert" + (low.length === 1 ? "" : "s");
    el("dashLowStockList").innerHTML = low.length
      ? low.map(function (p) {
          return (
            '<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--border);font-size:13px;">' +
            "<span><strong>" + esc(p.name) + "</strong></span>" +
            '<span class="badge badge-red">' + esc(p.stockQty) + " left</span>" +
            "</div>"
          );
        }).join("")
      : '<p class="text-sm text-muted">All enabled products are well stocked.</p>';

    var counts = {};
    state.orders.forEach(function (o) {
      var key = o.stampSize || o.type || "General";
      counts[key] = (counts[key] || 0) + (parseInt(o.quantity, 10) || 1);
    });
    var sorted = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; }).slice(0, 5);
    el("dashPopularList").innerHTML = sorted.length
      ? sorted.map(function (k) {
          return (
            '<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--border);font-size:13px;">' +
            "<span>" + esc(k) + "</span><strong>" + counts[k] + " units</strong></div>"
          );
        }).join("")
      : '<p class="text-sm text-muted">No recorded orders yet.</p>';

    var logs = state.activityLogs.slice(0, 15);
    el("dashActivityList").innerHTML = logs.length
      ? '<div class="table-wrap"><table><thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Details</th></tr></thead><tbody>' +
        logs.map(function (l) {
          return (
            "<tr><td class='text-xs'>" + esc(String(l.at || "").slice(0, 19).replace("T", " ")) + "</td>" +
            "<td class='text-xs fw-700'>" + esc(l.actor || "System") + "</td>" +
            "<td><span class='badge badge-navy'>" + esc(l.action) + "</span></td>" +
            "<td class='text-sm'>" + esc(l.detail) + "</td></tr>"
          );
        }).join("") +
        "</tbody></table></div>"
      : '<p class="text-sm text-muted">Activity events log automatically as actions happen.</p>';
  }

  // =========================================================================
  // 2. NOTIFICATIONS
  // =========================================================================
  function buildNotifications() {
    var alerts = [];
    state.orders.forEach(function (o) {
      if (o.status === "New Enquiry") {
        alerts.push({
          id: "ord:" + o.id,
          level: "blue",
          title: "New Order: " + o.id,
          detail: (o.name || "Customer") + " (" + (o.phone || "-") + ") — " + (o.stampSize || o.type || "Order") + " " + (o.totalPrice || ""),
          time: o.createdAt || "",
          tab: "orders"
        });
      } else if (o.approvalStatus === "Revision Requested") {
        alerts.push({
          id: "rev:" + o.id,
          level: "amber",
          title: "Revision Requested: " + o.id,
          detail: (o.name || "Customer") + " requested artwork revision.",
          time: o.updatedAt || o.createdAt || "",
          tab: "orders"
        });
      }
    });

    state.b2bQuotes.forEach(function (q) {
      if ((q.leadStatus || "New Lead") === "New Lead") {
        alerts.push({
          id: "b2b:" + q.id,
          level: "blue",
          title: "New B2B Enquiry: " + (q.company || q.id),
          detail: (q.contactName || "") + " (" + (q.phone || "-") + ")",
          time: q.createdAt || "",
          tab: "b2b"
        });
      }
    });

    (window.RS_CONFIG.products || []).forEach(function (p) {
      if (p.enabled !== false && typeof p.stockQty === "number" && typeof p.lowStockThreshold === "number" && p.stockQty <= p.lowStockThreshold) {
        alerts.push({
          id: "stk:" + p.id + ":" + p.stockQty,
          level: p.stockQty === 0 ? "red" : "amber",
          title: (p.stockQty === 0 ? "Out of Stock: " : "Low Stock: ") + p.name,
          detail: p.stockQty + " remaining (threshold " + p.lowStockThreshold + ")",
          time: "",
          tab: "products"
        });
      }
    });

    return alerts;
  }

  function markNotificationsRead(ids) {
    state.readNotifications = Array.from(new Set(state.readNotifications.concat(ids)));
    saveLocalList(NOTIF_READ_KEY, state.readNotifications);
    if (state.backendType === "php" && state.token) {
      apiPost({ action: "mark_notifications_read", ids: state.readNotifications });
    }
    renderNotifications();
  }

  function renderNotifications() {
    var alerts = buildNotifications();
    var unread = alerts.filter(function (a) { return state.readNotifications.indexOf(a.id) === -1; });

    var hCount = el("headerNotifCount");
    var sPill = el("sideNotifPill");
    if (hCount) {
      hCount.textContent = String(unread.length);
      hCount.style.display = unread.length ? "inline-block" : "none";
    }
    if (sPill) {
      sPill.textContent = String(unread.length);
      sPill.style.display = unread.length ? "inline-block" : "none";
    }

    var box = el("notificationsListContainer");
    if (!box) return;
    if (!alerts.length) {
      box.innerHTML = '<div class="alert-info">All caught up! No pending enquiries, revisions, or stock alerts right now.</div>';
      return;
    }

    box.innerHTML = alerts.map(function (a) {
      var isRead = state.readNotifications.indexOf(a.id) >= 0;
      var badgeCls = a.level === "red" ? "badge-red" : (a.level === "amber" ? "badge-amber" : "badge-blue");
      return (
        '<div class="card mb-2" style="padding:14px;' + (isRead ? "opacity:0.7;" : "border-left:4px solid var(--royal-600);") + '">' +
        '<div class="flex-between">' +
        '<div>' +
        '<span class="badge ' + badgeCls + '">' + (isRead ? "Read" : "Unread") + '</span> ' +
        '<strong>' + esc(a.title) + '</strong>' +
        (a.time ? ' <span class="text-xs text-muted">' + esc(String(a.time).slice(0, 16).replace("T", " ")) + '</span>' : '') +
        '<p class="text-sm mb-0 mt-1">' + esc(a.detail) + '</p>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
        '<button type="button" class="btn btn-primary btn-sm notif-go-btn" data-id="' + esc(a.id) + '" data-tab="' + esc(a.tab) + '">View</button>' +
        (!isRead ? '<button type="button" class="btn btn-secondary btn-sm notif-read-btn" data-id="' + esc(a.id) + '">Mark Read</button>' : '') +
        '</div>' +
        '</div></div>'
      );
    }).join("");

    box.querySelectorAll(".notif-read-btn").forEach(function (btn) {
      btn.addEventListener("click", function () { markNotificationsRead([btn.getAttribute("data-id")]); });
    });
    box.querySelectorAll(".notif-go-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        markNotificationsRead([btn.getAttribute("data-id")]);
        switchAdminTab(btn.getAttribute("data-tab"));
      });
    });
  }

  // =========================================================================
  // 3. ORDERS (FILTERS, BULK OPS & VISUAL WORKFLOW STEPPER)
  // =========================================================================
  function getFilteredOrders() {
    var statusFilter = (el("ordStatusFilter") && el("ordStatusFilter").value) || "All";
    var payFilter = (el("ordPaymentFilter") && el("ordPaymentFilter").value) || "All";
    var dateFilter = (el("ordDateFilter") && el("ordDateFilter").value) || "all";
    var q = (el("ordSearchInput") ? el("ordSearchInput").value : "").trim().toLowerCase();

    var now = Date.now();
    var todayStr = new Date().toISOString().slice(0, 10);

    return state.orders.filter(function (o) {
      if (statusFilter !== "All" && o.status !== statusFilter) return false;
      if (payFilter !== "All" && (o.paymentStatus || "Unpaid") !== payFilter) return false;
      if (dateFilter !== "all") {
        var created = String(o.createdAt || "");
        if (dateFilter === "today" && created.slice(0, 10) !== todayStr) return false;
        var ts = Date.parse(created);
        if (!isNaN(ts)) {
          if (dateFilter === "7d" && now - ts > 7 * 86400000) return false;
          if (dateFilter === "30d" && now - ts > 30 * 86400000) return false;
        }
      }
      var hay = [o.id, o.name, o.phone, o.company, o.stampSize, o.summary, (o.textLines || []).join(" ")].join(" ").toLowerCase();
      return !q || hay.indexOf(q) >= 0;
    });
  }

  function updateBulkBarUI(filteredList) {
    var bar = el("ordersBulkBar");
    var cnt = el("ordBulkCount");
    var allChk = el("ordSelectAllCheck");
    if (!bar) return;
    bar.classList.toggle("active", state.selectedOrderIds.length > 0 || (filteredList && filteredList.length > 0));
    if (cnt) cnt.textContent = state.selectedOrderIds.length + " selected";
    if (allChk && filteredList) {
      allChk.checked = filteredList.length > 0 && filteredList.every(function (o) {
        return state.selectedOrderIds.indexOf(o.id) >= 0;
      });
    }
  }

  function buildOrderStepperHtml(status) {
    var stages = [
      { key: "New Enquiry", label: "Enquiry" },
      { key: "Artwork Reviewing", label: "Artwork" },
      { key: "Approved for Production", label: "Approved" },
      { key: "In Production", label: "Production" },
      { key: "Ready for Pickup", label: "Ready" },
      { key: "Completed", label: "Done" }
    ];
    if (status === "Cancelled") {
      return '<div class="admin-stepper"><span class="badge badge-red">Cancelled</span></div>';
    }
    var curIdx = stages.findIndex(function (s) { return s.key === status; });
    if (curIdx === -1 && status === "Awaiting Customer Approval") curIdx = 1;
    return '<div class="admin-stepper">' + stages.map(function (st, i) {
      var cls = i < curIdx ? "done" : (i === curIdx ? "current" : "");
      return '<span class="admin-step-dot ' + cls + '">' + esc(st.label) + '</span>';
    }).join("") + '</div>';
  }

  function renderOrders() {
    var container = el("ordersListContainer");
    if (!container) return;
    var filtered = getFilteredOrders();
    updateBulkBarUI(filtered);

    if (!filtered.length) {
      container.innerHTML = '<div class="alert-info">No recorded orders match these filters.</div>';
      return;
    }

    container.innerHTML = filtered.map(function (o) {
      var imgSrc = o.imageUrl || o.stampImage || "";
      var checked = state.selectedOrderIds.indexOf(o.id) >= 0;
      var linesHtml = Array.isArray(o.textLines) && o.textLines.length
        ? "<div class='mt-1 text-xs'><strong>Matter:</strong> " + o.textLines.map(esc).join(" | ") + "</div>"
        : "";
      var historyHtml = Array.isArray(o.history) && o.history.length
        ? "<details class='mt-1'><summary class='text-xs fw-700' style='cursor:pointer;'>Order History (" + o.history.length + ")</summary>" +
          "<ul class='text-xs text-muted' style='margin:6px 0 0 16px;'>" +
          o.history.map(function (h) {
            return "<li>" + esc(String(h.at || "").slice(0, 16).replace("T", " ")) + " &mdash; <strong>" + esc(h.status) + "</strong> " + esc(h.note || "") + "</li>";
          }).join("") +
          "</ul></details>"
        : "";

      return (
        '<div class="card mb-2" style="padding:16px;" data-order-card="' + esc(o.id) + '">' +
        '<div class="admin-order-grid">' +
        "<div>" +
        "<div style='display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:6px;'>" +
        "<input type='checkbox' class='ord-bulk-check' data-id='" + esc(o.id) + "'" + (checked ? " checked" : "") + " style='width:18px;height:18px;cursor:pointer;' aria-label='Select order " + esc(o.id) + "' />" +
        "<strong style='color:var(--navy-900);'>" + esc(o.id) + "</strong>" +
        "<span class='badge badge-blue'>" + esc(o.type || "Order") + "</span>" +
        "<span class='badge badge-green'>" + esc(o.totalPrice || "Ask price") + "</span>" +
        "<span class='badge badge-navy'>" + esc(o.paymentStatus || "Unpaid") + "</span>" +
        "<span class='text-xs text-muted'>" + esc(String(o.createdAt || "").slice(0, 16).replace("T", " ")) + "</span>" +
        "</div>" +
        buildOrderStepperHtml(o.status || "New Enquiry") +
        "<p class='text-sm mb-0'><strong>" + esc(o.name) + "</strong> &middot; <a href='tel:" + esc(o.phone) + "'>" + esc(o.phone) + "</a>" +
        (o.company ? " &middot; " + esc(o.company) : "") +
        " &middot; " + esc(o.delivery || "Shop Pickup") + "</p>" +
        (o.stampSize
          ? "<p class='text-xs text-muted mb-0'>Size: <strong>" + esc(o.stampSize) + "</strong> (" + esc(o.dimensions || "") + ") &middot; Ink: " + esc(o.inkColor || "-") + " &middot; Kind: " + esc(o.stampKind || "-") + " &middot; Qty: " + esc(o.quantity || 1) + "</p>"
          : "") +
        linesHtml +
        (o.details ? "<p class='text-xs mt-1 mb-0' style='white-space:pre-line;background:var(--bg);padding:8px 10px;border-radius:6px;'>" + esc(o.details) + "</p>" : "") +
        "<div style='display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;'>" +
        "<button type='button' class='btn btn-primary btn-sm ord-accept-btn' data-id='" + esc(o.id) + "'>&#10003; Accept</button>" +
        "<button type='button' class='btn btn-outline-danger btn-sm ord-reject-btn' data-id='" + esc(o.id) + "'>&#10005; Reject</button>" +
        "<button type='button' class='btn btn-secondary btn-sm ord-invoice-btn' data-id='" + esc(o.id) + "'>&#129534; Invoice</button>" +
        "<button type='button' class='btn btn-whatsapp btn-sm ord-wa-btn' data-id='" + esc(o.id) + "'>&#128172; WhatsApp</button>" +
        "</div>" +
        "<div class='form-grid form-grid-3 mt-2'>" +
        "<div class='field'><label class='text-xs'>Production Status</label><select class='select ord-status-sel' data-id='" + esc(o.id) + "'>" +
        ORDER_STATUSES.map(function (st) { return "<option value='" + esc(st) + "'" + (o.status === st ? " selected" : "") + ">" + esc(st) + "</option>"; }).join("") +
        "</select></div>" +
        "<div class='field'><label class='text-xs'>Customer Approval</label><select class='select ord-approval-sel' data-id='" + esc(o.id) + "'>" +
        APPROVAL_STATUSES.map(function (ap) { return "<option value='" + esc(ap) + "'" + ((o.approvalStatus || "Pending") === ap ? " selected" : "") + ">" + esc(ap) + "</option>"; }).join("") +
        "</select></div>" +
        "<div class='field'><label class='text-xs'>Payment Status</label><select class='select ord-payment-sel' data-id='" + esc(o.id) + "'>" +
        PAYMENT_STATUSES.map(function (pm) { return "<option value='" + esc(pm) + "'" + ((o.paymentStatus || "Unpaid") === pm ? " selected" : "") + ">" + esc(pm) + "</option>"; }).join("") +
        "</select></div>" +
        "</div>" +
        "<div style='display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;align-items:center;'>" +
        "<input class='input ord-note-input' data-id='" + esc(o.id) + "' value='" + esc(o.internalNotes || "") + "' placeholder='Add internal shop note...' style='flex:1;min-width:180px;' />" +
        "<button type='button' class='btn btn-secondary btn-sm ord-save-note-btn' data-id='" + esc(o.id) + "'>Save Note</button>" +
        "<button type='button' class='btn btn-outline-danger btn-sm ord-del-btn' data-id='" + esc(o.id) + "'>Delete</button>" +
        "</div>" +
        historyHtml +
        "</div>" +
        (imgSrc
          ? "<div style='width:150px;max-width:100%;text-align:center;'>" +
            "<img src='" + esc(imgSrc) + "' alt='Stamp Proof' style='width:150px;border:1px solid var(--border);border-radius:8px;background:#fff;padding:6px;margin:0 auto;' />" +
            "<a class='btn btn-secondary btn-sm mt-1' style='width:100%;font-size:12px;' href='" + esc(imgSrc) + "' download='" + esc(o.id) + ".png'>Download PNG</a>" +
            "</div>"
          : "") +
        "</div></div>"
      );
    }).join("");

    container.querySelectorAll(".ord-bulk-check").forEach(function (chk) {
      chk.addEventListener("change", function () {
        var id = chk.getAttribute("data-id");
        if (chk.checked) {
          if (state.selectedOrderIds.indexOf(id) === -1) state.selectedOrderIds.push(id);
        } else {
          state.selectedOrderIds = state.selectedOrderIds.filter(function (x) { return x !== id; });
        }
        updateBulkBarUI(filtered);
      });
    });
    container.querySelectorAll(".ord-accept-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        updateOrderField(btn.getAttribute("data-id"), { status: "Approved for Production" }, "Order Accepted");
        renderOrders();
      });
    });
    container.querySelectorAll(".ord-reject-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        updateOrderField(btn.getAttribute("data-id"), { status: "Cancelled" }, "Order Rejected / Cancelled");
        renderOrders();
      });
    });
    container.querySelectorAll(".ord-invoice-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        loadOrderIntoInvoice(btn.getAttribute("data-id"));
        switchAdminTab("invoices");
      });
    });
    container.querySelectorAll(".ord-wa-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        loadOrderIntoWhatsApp(btn.getAttribute("data-id"));
        switchAdminTab("whatsapp");
      });
    });
    container.querySelectorAll(".ord-status-sel").forEach(function (sel) {
      sel.addEventListener("change", function () {
        updateOrderField(sel.getAttribute("data-id"), { status: sel.value }, "Status -> " + sel.value);
        renderOrders();
      });
    });
    container.querySelectorAll(".ord-approval-sel").forEach(function (sel) {
      sel.addEventListener("change", function () {
        updateOrderField(sel.getAttribute("data-id"), { approvalStatus: sel.value }, "Approval -> " + sel.value);
      });
    });
    container.querySelectorAll(".ord-payment-sel").forEach(function (sel) {
      sel.addEventListener("change", function () {
        updateOrderField(sel.getAttribute("data-id"), { paymentStatus: sel.value }, "Payment -> " + sel.value);
        renderOrders();
      });
    });
    container.querySelectorAll(".ord-save-note-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-id");
        var inp = container.querySelector(".ord-note-input[data-id='" + id + "']");
        updateOrderField(id, { internalNotes: inp ? inp.value : "" }, "Note updated");
      });
    });
    container.querySelectorAll(".ord-del-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-id");
        state.orders = state.orders.filter(function (o) { return o.id !== id; });
        state.selectedOrderIds = state.selectedOrderIds.filter(function (x) { return x !== id; });
        pushOrderMutation({ action: "delete_order", id: id });
        renderAll();
        showToast("Order deleted: " + id);
      });
    });
  }

  function updateOrderField(id, patch, historyNote) {
    var target = state.orders.find(function (o) { return o.id === id; });
    if (!target) return;
    var history = Array.isArray(target.history) ? target.history.slice() : [];
    history.unshift({ at: new Date().toISOString(), status: patch.status || target.status, note: historyNote || "" });
    var fullPatch = Object.assign({}, patch, { history: history.slice(0, 20), updatedAt: new Date().toISOString() });
    Object.assign(target, fullPatch);
    pushOrderMutation({ action: "update_order", id: id, patch: fullPatch });
    if (window.RS_API) window.RS_API.logActivity("Order Updated", id + " (" + historyNote + ")");
    renderKpis();
    renderDashboard();
    renderNotifications();
    renderReports();
    showToast("Saved: " + id);
  }

  // =========================================================================
  // 4. STAMP DESIGNS
  // =========================================================================
  function getCombinedDesigns() {
    var list = [];
    var seen = {};
    state.designs.forEach(function (d) {
      if (d && d.designRef) {
        seen[d.designRef] = true;
        list.push({
          ref: d.designRef,
          sizeId: d.sizeId || "Type-A",
          inkColor: d.inkColor || d.inkColorId || "blue",
          stampKind: d.stampKind || d.kindId || "pre-ink",
          lines: Array.isArray(d.lines) ? d.lines : (Array.isArray(d.elements) ? d.elements.filter(function (e) { return e.type === "text" || e.type === "curved-text"; }).map(function (e) { return e.text; }) : []),
          updatedAt: d.updatedAt || "",
          imageUrl: "",
          source: "Saved Design",
          raw: d
        });
      }
    });
    state.orders.forEach(function (o) {
      var img = o.imageUrl || o.stampImage || "";
      if (img || (Array.isArray(o.textLines) && o.textLines.length)) {
        var ref = o.designRef && !seen[o.designRef] ? o.designRef : o.id;
        list.push({
          ref: ref,
          orderId: o.id,
          customerName: o.name || "",
          sizeId: o.stampSize || "Type-A",
          inkColor: o.inkColor || "blue",
          stampKind: o.stampKind || "pre-ink",
          lines: Array.isArray(o.textLines) ? o.textLines : [],
          updatedAt: o.createdAt || "",
          imageUrl: img,
          source: "Order Artwork",
          raw: o
        });
      }
    });
    return list;
  }

  function renderStampCanvasToDataUrl(design) {
    var canvas = document.createElement("canvas");
    var sizes = window.RS_CONFIG.stampSizes || [];
    var sz = sizes.find(function (s) { return s.id === design.sizeId || s.typeName === design.sizeId; }) || sizes[0] || { widthMm: 63, heightMm: 23, shape: "rectangle" };
    var inks = window.RS_CONFIG.inkColors || [];
    var inkObj = inks.find(function (c) { return c.id === String(design.inkColor || "blue").toLowerCase() || c.name.toLowerCase() === String(design.inkColor || "").toLowerCase(); }) || { hex: "#155EEF" };

    var scale = 6;
    var w = Math.max(120, Math.round((sz.widthMm || 63) * scale));
    var h = Math.max(90, Math.round((sz.heightMm || 23) * scale));
    var pad = 20;
    canvas.width = w + pad * 2;
    canvas.height = h + pad * 2;
    var ctx = canvas.getContext("2d");
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = inkObj.hex;
    ctx.fillStyle = inkObj.hex;

    var cx = canvas.width / 2, cy = canvas.height / 2;
    if (sz.shape === "round") {
      var r = Math.min(w, h) / 2;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(cx, cy, Math.max(10, r - 8), 0, Math.PI * 2); ctx.stroke();
    } else if (sz.shape === "oval") {
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(cx, cy, w / 2, h / 2, 0, 0, Math.PI * 2); ctx.stroke();
    } else {
      ctx.lineWidth = 3;
      ctx.strokeRect(pad, pad, w, h);
    }

    var lines = (design.lines && design.lines.length) ? design.lines : [design.ref || "R.S STAMP"];
    var fontSize = Math.max(11, Math.min(18, Math.floor((h - 18) / Math.max(1, lines.length))));
    ctx.font = "700 " + fontSize + "px Inter, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    var totalH = lines.length * (fontSize + 4);
    var startY = cy - totalH / 2 + (fontSize + 4) / 2;
    lines.forEach(function (ln, idx) {
      ctx.fillText(String(ln || "").slice(0, 34), cx, startY + idx * (fontSize + 4), w - 18);
    });
    return canvas.toDataURL("image/png");
  }

  function renderStampDesigns() {
    var grid = el("stampDesignsGrid");
    if (!grid) return;
    var q = (el("designSearchInput") ? el("designSearchInput").value : "").trim().toLowerCase();
    var all = getCombinedDesigns().filter(function (d) {
      var hay = [d.ref, d.orderId, d.customerName, d.sizeId, d.inkColor, d.lines.join(" ")].join(" ").toLowerCase();
      return !q || hay.indexOf(q) >= 0;
    });

    if (!all.length) {
      grid.innerHTML = '<div class="alert-info" style="grid-column:1/-1;">No saved stamp designs or customer artwork found yet.</div>';
      return;
    }

    grid.innerHTML = all.map(function (d, idx) {
      var previewSrc = d.imageUrl || renderStampCanvasToDataUrl(d);
      return (
        '<div class="card" style="padding:14px;display:flex;flex-direction:column;gap:10px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
        '<strong class="text-sm">' + esc(d.ref) + '</strong>' +
        '<span class="badge badge-navy">' + esc(d.source) + '</span>' +
        '</div>' +
        '<div style="height:135px;border:1px solid var(--border);border-radius:8px;background:#fff;display:flex;align-items:center;justify-content:center;padding:8px;overflow:hidden;">' +
        '<img src="' + esc(previewSrc) + '" alt="' + esc(d.ref) + '" style="max-width:100%;max-height:100%;object-fit:contain;" />' +
        '</div>' +
        '<div class="text-xs text-muted">' +
        'Size: <strong>' + esc(d.sizeId) + '</strong> &middot; Ink: <strong>' + esc(d.inkColor) + '</strong>' +
        (d.customerName ? '<br>Customer: ' + esc(d.customerName) : '') +
        (d.lines.length ? '<br>Matter: ' + esc(d.lines.slice(0, 2).join(" / ")) : '') +
        '</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:auto;">' +
        '<button type="button" class="btn btn-secondary btn-sm des-preview-btn" data-idx="' + idx + '">Preview</button>' +
        '<a class="btn btn-primary btn-sm" href="' + esc(previewSrc) + '" download="' + esc(d.ref) + '.png">Download PNG</a>' +
        (d.source === "Saved Design" ? '<a class="btn btn-outline btn-sm" href="creator.html?design=' + encodeURIComponent(d.ref) + '" target="_blank">Open Studio</a>' : '') +
        '</div></div>'
      );
    }).join("");

    grid.querySelectorAll(".des-preview-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var item = all[parseInt(btn.getAttribute("data-idx"), 10)];
        if (!item) return;
        var src = item.imageUrl || renderStampCanvasToDataUrl(item);
        el("designModalTitle").textContent = item.ref + " (" + item.sizeId + ")";
        el("designModalBody").innerHTML =
          '<div style="text-align:center;background:#f8fafc;border:1px solid var(--border);border-radius:8px;padding:18px;margin-bottom:14px;">' +
          '<img src="' + esc(src) + '" alt="' + esc(item.ref) + '" style="max-width:100%;max-height:320px;" />' +
          '</div>' +
          '<p class="text-sm mb-1"><strong>Size:</strong> ' + esc(item.sizeId) + ' &middot; <strong>Ink:</strong> ' + esc(item.inkColor) + ' &middot; <strong>Kind:</strong> ' + esc(item.stampKind) + '</p>' +
          (item.lines.length ? '<p class="text-sm mb-2"><strong>Stamp Lines:</strong><br>' + item.lines.map(esc).join("<br>") + '</p>' : '') +
          '<a class="btn btn-primary btn-sm" href="' + esc(src) + '" download="' + esc(item.ref) + '.png">Download High-Res PNG</a>';
        el("designPreviewModal").classList.add("open");
      });
    });
  }

  // =========================================================================
  // 5. B2B & QUOTATIONS
  // =========================================================================
  function renderB2B() {
    var box = el("b2bQuotesContainer");
    if (!box) return;
    var b2bList = state.b2bQuotes.slice();
    state.orders.forEach(function (o) {
      if ((o.type || "").toLowerCase().indexOf("b2b") >= 0 || (o.type || "").toLowerCase().indexOf("pharma") >= 0 || o.company) {
        if (!b2bList.some(function (q) { return q.id === o.id; })) {
          b2bList.push({
            id: o.id,
            createdAt: o.createdAt,
            company: o.company || o.name,
            contactName: o.name,
            phone: o.phone,
            leadStatus: o.leadStatus || "New Lead",
            followUpDate: o.followUpDate || "",
            summary: o.summary || o.details || ""
          });
        }
      }
    });

    if (!b2bList.length) {
      box.innerHTML = '<div class="alert-info">No B2B or industrial quote requests recorded yet.</div>';
      return;
    }

    box.innerHTML = b2bList.map(function (q) {
      return (
        '<div class="card mb-2" style="padding:14px;">' +
        "<div class='flex-between'>" +
        "<div><strong>" + esc(q.company || "Company") + "</strong> &middot; <span class='text-xs text-muted'>" + esc(q.id) + "</span>" +
        "<p class='text-sm mb-0'>Contact: " + esc(q.contactName || q.person || "-") + " &middot; " + esc(q.phone || "-") +
        (q.gst ? " &middot; GST: " + esc(q.gst) : "") + "</p>" +
        "<p class='text-xs text-muted mt-1 mb-0'>" + esc(q.summary || q.notes || "") + "</p></div>" +
        "<div style='display:flex;gap:8px;align-items:center;flex-wrap:wrap;'>" +
        "<select class='select b2b-lead-sel' data-id='" + esc(q.id) + "' style='width:160px;'>" +
        LEAD_STATUSES.map(function (s) { return "<option value='" + esc(s) + "'" + (q.leadStatus === s ? " selected" : "") + ">" + esc(s) + "</option>"; }).join("") +
        "</select>" +
        "<input type='date' class='input b2b-date-inp' data-id='" + esc(q.id) + "' value='" + esc(q.followUpDate || "") + "' style='width:150px;' />" +
        "<button type='button' class='btn btn-whatsapp btn-sm b2b-wa-btn' data-phone='" + esc(q.phone || "") + "' data-name='" + esc(q.contactName || q.company || "") + "' data-id='" + esc(q.id) + "'>WhatsApp</button>" +
        "</div></div></div>"
      );
    }).join("");

    box.querySelectorAll(".b2b-lead-sel, .b2b-date-inp").forEach(function (inp) {
      inp.addEventListener("change", function () {
        var id = inp.getAttribute("data-id");
        var list = loadLocalList(B2B_KEY, []);
        var idx = list.findIndex(function (x) { return x.id === id; });
        var selEl = box.querySelector(".b2b-lead-sel[data-id='" + id + "']");
        var dtEl = box.querySelector(".b2b-date-inp[data-id='" + id + "']");
        var patch = { leadStatus: selEl ? selEl.value : "New Lead", followUpDate: dtEl ? dtEl.value : "" };
        if (idx >= 0) Object.assign(list[idx], patch);
        else {
          var orig = b2bList.find(function (x) { return x.id === id; });
          if (orig) list.unshift(Object.assign({}, orig, patch));
        }
        saveLocalList(B2B_KEY, list);
        apiPost({ action: "update_b2b", id: id, leadStatus: patch.leadStatus, followUpDate: patch.followUpDate });
        showToast("B2B Lead updated");
      });
    });

    box.querySelectorAll(".b2b-wa-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        el("waPhoneInput").value = btn.getAttribute("data-phone") || "";
        el("waNameInput").value = btn.getAttribute("data-name") || "";
        el("waTemplateSelect").value = "b2b";
        applyWhatsAppTemplate({ id: btn.getAttribute("data-id") || "" });
        switchAdminTab("whatsapp");
      });
    });
  }

  // =========================================================================
  // 6. CUSTOMERS
  // =========================================================================
  function getCustomerDirectory() {
    var map = {};
    state.orders.forEach(function (o) {
      var key = String(o.phone || o.name || "Unknown").trim();
      if (!map[key]) {
        map[key] = { phone: o.phone || "", name: o.name || "Customer", email: o.email || "", company: o.company || "", count: 0, total: 0, orders: [] };
      }
      map[key].count += 1;
      map[key].total += getOrderValue(o);
      map[key].orders.push(o);
    });
    return Object.keys(map).map(function (k) { return map[k]; });
  }

  function renderCustomers() {
    var box = el("customersContainer");
    if (!box) return;
    var q = (el("custSearchInput").value || "").trim().toLowerCase();
    var customers = getCustomerDirectory().filter(function (c) {
      return !q || (c.name + " " + c.phone + " " + c.company).toLowerCase().indexOf(q) >= 0;
    });

    if (!customers.length) {
      box.innerHTML = '<div class="alert-info">No customer records found yet.</div>';
      return;
    }

    box.innerHTML = customers.map(function (c) {
      var noteVal = state.customerNotes[c.phone] || "";
      var historyRows = c.orders.map(function (o) {
        return "<tr><td class='text-xs fw-700'>" + esc(o.id) + "</td><td class='text-xs'>" + esc(String(o.createdAt || "").slice(0, 10)) + "</td><td class='text-xs'>" + esc(o.stampSize || o.type) + "</td><td class='text-xs'>" + esc(o.status) + "</td><td class='text-xs'>" + esc(o.totalPrice || "-") + "</td></tr>";
      }).join("");

      return (
        '<div class="card mb-2" style="padding:14px;">' +
        "<div class='flex-between'>" +
        "<div><strong>" + esc(c.name) + "</strong>" + (c.company ? " &mdash; " + esc(c.company) : "") +
        " <span class='badge badge-navy'>" + c.count + " order" + (c.count === 1 ? "" : "s") + "</span>" +
        (c.total > 0 ? " <span class='badge badge-green'>₹" + c.total.toLocaleString("en-IN") + "</span>" : "") +
        "<p class='text-xs text-muted mb-0'>Phone: " + esc(c.phone) + (c.email ? " &middot; " + esc(c.email) : "") + " &middot; Last Order: " + esc(String((c.orders[0] && c.orders[0].createdAt) || "").slice(0, 10)) + "</p></div>" +
        "<div style='display:flex;gap:8px;flex-wrap:wrap;'>" +
        "<button type='button' class='btn btn-whatsapp btn-sm cust-wa-btn' data-phone='" + esc(c.phone) + "' data-name='" + esc(c.name) + "'>WhatsApp</button>" +
        "<a class='btn btn-secondary btn-sm' href='creator.html?size=" + encodeURIComponent((c.orders[0] && c.orders[0].stampSize) || "Type-A") + "'>Repeat Order</a>" +
        "</div></div>" +
        "<div style='display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;'>" +
        "<input class='input cust-note-inp' data-phone='" + esc(c.phone) + "' value='" + esc(noteVal) + "' placeholder='Customer preferences / billing notes...' style='flex:1;min-width:180px;' />" +
        "<button type='button' class='btn btn-secondary btn-sm cust-note-btn' data-phone='" + esc(c.phone) + "'>Save Note</button>" +
        "</div>" +
        "<details class='mt-2'><summary class='text-xs fw-700' style='cursor:pointer;'>View Order History (" + c.orders.length + ")</summary>" +
        "<div class='table-wrap mt-1'><table><thead><tr><th>Order ID</th><th>Date</th><th>Item</th><th>Status</th><th>Total</th></tr></thead><tbody>" + historyRows + "</tbody></table></div>" +
        "</details></div>"
      );
    }).join("");

    box.querySelectorAll(".cust-note-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var ph = btn.getAttribute("data-phone");
        var inp = box.querySelector(".cust-note-inp[data-phone='" + ph + "']");
        var val = inp ? inp.value : "";
        state.customerNotes[ph] = val;
        saveLocalList(CUST_NOTES_KEY, state.customerNotes);
        apiPost({ action: "save_customer_note", phone: ph, note: val });
        showToast("Customer note saved");
      });
    });

    box.querySelectorAll(".cust-wa-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        el("waPhoneInput").value = btn.getAttribute("data-phone") || "";
        el("waNameInput").value = btn.getAttribute("data-name") || "";
        applyWhatsAppTemplate({});
        switchAdminTab("whatsapp");
      });
    });
  }

  // =========================================================================
  // 7. MULTI-LINE GST INVOICES (PDF)
  // =========================================================================
  function populateInvoiceAndWaSelectors() {
    var invSel = el("invOrderSelect");
    var waSel = el("waOrderSelect");
    var opts = state.orders.map(function (o) {
      return "<option value='" + esc(o.id) + "'>" + esc(o.id + " — " + (o.name || "Customer") + " (" + (o.totalPrice || "Ask") + ")") + "</option>";
    }).join("");

    if (invSel) invSel.innerHTML = '<option value="">-- Custom / Manual Invoice --</option>' + opts;
    if (waSel) {
      var b2bOpts = state.b2bQuotes.map(function (q) {
        return "<option value='B2B:" + esc(q.id) + "'>" + esc(q.id + " — " + (q.company || q.contactName || "B2B Lead")) + "</option>";
      }).join("");
      waSel.innerHTML = '<option value="">-- Choose customer or enter phone below --</option>' + opts + b2bOpts;
    }
  }

  function loadOrderIntoInvoice(orderId) {
    var o = state.orders.find(function (x) { return x.id === orderId; });
    if (!o) return;
    if (el("invOrderSelect")) el("invOrderSelect").value = o.id;
    el("invNumber").value = "INV-" + String(o.id).replace(/^ORD-/, "");
    el("invDate").value = new Date().toISOString().slice(0, 10);
    if (el("invPayStatus")) el("invPayStatus").value = o.paymentStatus === "Paid in Full" ? "Paid in Full" : (o.paymentStatus === "Advance Paid" ? "Advance Paid" : "Unpaid");
    el("invCustName").value = o.name || "";
    el("invCustPhone").value = o.phone || "";
    el("invCustCompany").value = o.company || o.delivery || "";
    var qty = Math.max(1, parseInt(o.quantity, 10) || 1);
    var totalNum = getOrderValue(o);
    var unit = totalNum > 0 ? Math.round(totalNum / qty) : parseNumericRupee(o.unitPrice);
    state.invoiceItems = [{
      desc: (o.stampSize ? o.stampSize + " (" + (o.dimensions || "") + ") " : "") + (o.type || "Custom Stamp") + (o.inkColor ? " - " + o.inkColor + " Ink" : ""),
      qty: qty,
      rate: unit || 0
    }];
    renderInvoiceItemsEditor();
    renderInvoicePreview();
  }

  function renderInvoiceItemsEditor() {
    var host = el("invItemsEditor");
    if (!host) return;
    host.innerHTML = state.invoiceItems.map(function (it, idx) {
      return (
        '<div style="display:grid;grid-template-columns:1fr 72px 92px auto;gap:6px;align-items:center;" data-inv-row="' + idx + '">' +
        '<input class="input inv-it-desc" value="' + esc(it.desc) + '" placeholder="Item description" />' +
        '<input class="input inv-it-qty" type="number" min="1" value="' + esc(it.qty) + '" />' +
        '<input class="input inv-it-rate" type="number" min="0" value="' + esc(it.rate) + '" />' +
        (state.invoiceItems.length > 1
          ? '<button type="button" class="btn btn-outline-danger btn-sm inv-it-del" data-idx="' + idx + '" style="min-height:42px;padding:0 10px;">&times;</button>'
          : '<span></span>') +
        '</div>'
      );
    }).join("");

    host.querySelectorAll("[data-inv-row]").forEach(function (row) {
      var idx = parseInt(row.getAttribute("data-inv-row"), 10);
      row.querySelector(".inv-it-desc").addEventListener("input", function (e) { state.invoiceItems[idx].desc = e.target.value; renderInvoicePreview(); });
      row.querySelector(".inv-it-qty").addEventListener("input", function (e) { state.invoiceItems[idx].qty = Math.max(1, parseInt(e.target.value, 10) || 1); renderInvoicePreview(); });
      row.querySelector(".inv-it-rate").addEventListener("input", function (e) { state.invoiceItems[idx].rate = Math.max(0, parseFloat(e.target.value) || 0); renderInvoicePreview(); });
    });
    host.querySelectorAll(".inv-it-del").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var idx = parseInt(btn.getAttribute("data-idx"), 10);
        state.invoiceItems.splice(idx, 1);
        renderInvoiceItemsEditor();
        renderInvoicePreview();
      });
    });
  }

  function getInvoiceCalc() {
    var lineSum = state.invoiceItems.reduce(function (s, it) { return s + (it.qty * it.rate); }, 0);
    var disc = Math.max(0, parseFloat(el("invDiscount") ? el("invDiscount").value : 0) || 0);
    var gstPct = Math.max(0, parseFloat(el("invGstRate") ? el("invGstRate").value : 0) || 0);
    var subtotal = Math.max(0, lineSum - disc);
    var gstAmt = Math.round((subtotal * gstPct) / 100);
    var halfGst = Math.round((gstAmt / 2) * 100) / 100;
    var grandTotal = subtotal + gstAmt;
    return { lineSum: lineSum, disc: disc, gstPct: gstPct, subtotal: subtotal, gstAmt: gstAmt, cgst: halfGst, sgst: gstAmt - halfGst, grandTotal: grandTotal };
  }

  function renderInvoicePreview() {
    var sheet = el("invoicePreviewSheet");
    if (!sheet) return;
    var b = window.RS_CONFIG.business;
    var c = getInvoiceCalc();
    var invNo = (el("invNumber") && el("invNumber").value) || ("INV-" + Date.now().toString().slice(-6));
    var invDate = (el("invDate") && el("invDate").value) || new Date().toISOString().slice(0, 10);
    var payStatus = (el("invPayStatus") && el("invPayStatus").value) || "Unpaid";
    var payCls = payStatus === "Paid in Full" ? "badge-green" : (payStatus === "Advance Paid" ? "badge-amber" : "badge-red");

    var rowsHtml = state.invoiceItems.map(function (it, idx) {
      return '<tr><td>' + (idx + 1) + '. ' + esc(it.desc || "Custom Stamp") + '</td><td>' + it.qty + '</td><td>₹' + it.rate.toLocaleString("en-IN") + '</td><td>₹' + (it.qty * it.rate).toLocaleString("en-IN") + '</td></tr>';
    }).join("");

    var logoSvg = (window.RS_UTILS && window.RS_UTILS.getBrandMarkSvg) ? window.RS_UTILS.getBrandMarkSvg(false) : "";
    sheet.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:start;gap:10px;flex-wrap:wrap;border-bottom:2px solid #0072B5;padding-bottom:14px;">' +
      '<div style="display:flex;align-items:start;gap:8px;">' + logoSvg +
      '<div><h2 style="margin:0;color:#0072B5;font-style:italic;font-weight:800;">R.S.Enterprises</h2>' +
      '<p class="text-xs mb-0" style="color:#475467;">(' + esc(b.tagline) + ')<br>' + esc(b.addressPrimary) + '<br>Phone: ' + esc(b.phonePrimary) + ' | ' + esc(b.email) + '</p></div></div>' +
      '<div style="text-align:right;"><span class="badge badge-navy">' + (c.gstPct > 0 ? "TAX INVOICE" : "BILL / ESTIMATE") + '</span> ' +
      '<span class="badge ' + payCls + '">' + esc(payStatus) + '</span>' +
      '<p class="text-xs mt-1 mb-0"><strong>Invoice #:</strong> ' + esc(invNo) + '<br><strong>Date:</strong> ' + esc(invDate) + '</p></div>' +
      '</div>' +
      '<div style="margin-top:14px;">' +
      '<p class="text-sm mb-0"><strong>Billed To:</strong> ' + esc(el("invCustName").value || "Walk-in Customer") + '</p>' +
      '<p class="text-xs text-muted mb-0">Phone: ' + esc(el("invCustPhone").value || "-") +
      (el("invCustCompany").value ? ' &middot; ' + esc(el("invCustCompany").value) : '') +
      (el("invCustGstin").value ? ' &middot; GSTIN: ' + esc(el("invCustGstin").value) : '') + '</p>' +
      '</div>' +
      '<div class="table-wrap" style="margin-top:12px;border:none;">' +
      '<table><thead><tr><th>Description</th><th>Qty</th><th>Rate (₹)</th><th>Amount (₹)</th></tr></thead>' +
      '<tbody>' + rowsHtml + '</tbody></table></div>' +
      '<div style="margin-top:14px;display:flex;justify-content:flex-end;">' +
      '<div style="width:260px;max-width:100%;font-size:13px;">' +
      (c.disc > 0 ? '<div style="display:flex;justify-content:space-between;padding:4px 0;"><span>Discount</span><span>-₹' + c.disc.toLocaleString("en-IN") + '</span></div>' : '') +
      '<div style="display:flex;justify-content:space-between;padding:4px 0;"><span>Taxable / Subtotal</span><span>₹' + c.subtotal.toLocaleString("en-IN") + '</span></div>' +
      (c.gstPct > 0
        ? '<div style="display:flex;justify-content:space-between;padding:3px 0;"><span>CGST (' + (c.gstPct / 2) + '%)</span><span>₹' + c.cgst.toLocaleString("en-IN") + '</span></div>' +
          '<div style="display:flex;justify-content:space-between;padding:3px 0;"><span>SGST (' + (c.gstPct / 2) + '%)</span><span>₹' + c.sgst.toLocaleString("en-IN") + '</span></div>'
        : '') +
      '<div style="display:flex;justify-content:space-between;padding:8px 0;border-top:2px solid #0B1F3A;font-weight:800;font-size:15px;color:#0B1F3A;"><span>Grand Total</span><span>₹' + c.grandTotal.toLocaleString("en-IN") + '</span></div>' +
      '</div></div>' +
      '<p class="text-xs text-muted mt-3 mb-0" style="border-top:1px solid #e4e7ec;padding-top:10px;">' + esc(el("invNotes").value) + '</p>';
  }

  function printInvoicePdf() {
    var sheet = el("invoicePreviewSheet");
    if (!sheet) return;
    var win = window.open("", "_blank", "width=850,height=950");
    if (!win) { window.print(); return; }
    win.document.write(
      '<!doctype html><html><head><title>Invoice - ' + esc(el("invNumber").value || "R.S Enterprises") + '</title>' +
      '<style>body{font-family:Arial,sans-serif;padding:32px;color:#101828;}table{width:100%;border-collapse:collapse;margin-top:14px;}th,td{border-bottom:1px solid #e4e7ec;padding:10px;text-align:left;font-size:13px;}th{background:#f7f9fc;color:#0B1F3A;}.badge{display:inline-block;padding:4px 10px;background:#0B1F3A;color:#fff;border-radius:6px;font-size:11px;font-weight:700;}.badge-green{background:#059669;}.badge-amber{background:#D97706;}.badge-red{background:#DC2626;}.text-xs{font-size:12px;}.text-sm{font-size:13px;}.text-muted{color:#475467;}</style>' +
      '</head><body>' + sheet.innerHTML + '</body></html>'
    );
    win.document.close();
    win.focus();
    setTimeout(function () { win.print(); }, 250);
  }

  // =========================================================================
  // 8. WHATSAPP DESK
  // =========================================================================
  function loadOrderIntoWhatsApp(selVal) {
    if (!selVal) return;
    if (selVal.indexOf("B2B:") === 0) {
      var qid = selVal.slice(4);
      var q = state.b2bQuotes.find(function (x) { return x.id === qid; });
      if (!q) return;
      el("waPhoneInput").value = q.phone || "";
      el("waNameInput").value = q.contactName || q.company || "";
      el("waTemplateSelect").value = "b2b";
      applyWhatsAppTemplate({ id: q.id, company: q.company });
      return;
    }
    var o = state.orders.find(function (x) { return x.id === selVal; });
    if (!o) return;
    if (el("waOrderSelect")) el("waOrderSelect").value = o.id;
    el("waPhoneInput").value = o.phone || "";
    el("waNameInput").value = o.name || "";
    applyWhatsAppTemplate({ id: o.id, size: o.stampSize || o.type, amount: o.totalPrice || "" });
  }

  function applyWhatsAppTemplate(meta) {
    var tpl = el("waTemplateSelect").value;
    var name = el("waNameInput").value.trim() || "Customer";
    var id = (meta && meta.id) || "your order";
    var size = (meta && meta.size) || "Custom Stamp";
    var amount = (meta && meta.amount) || "confirmed M.R.P.";
    var b = window.RS_CONFIG.business;

    var templates = {
      received: "Hello " + name + ", thank you for contacting " + b.name + "! We have received " + id + " (" + size + "). We are reviewing your matter and will confirm ready time shortly.",
      proof: "Hello " + name + ", your stamp artwork proof for " + id + " (" + size + ") is ready for final check. Please reply YES to approve for production.",
      ready: "Hello " + name + ", good news! Your stamp (" + id + ") is READY for pickup at " + b.name + ", " + b.addressPrimary + ". Total: " + amount + ".",
      payment: "Hello " + name + ", gentle reminder for " + id + " (" + amount + "). Please confirm payment/pickup schedule. Call/WhatsApp: " + b.phonePrimary + ".",
      b2b: "Hello " + name + ", following up from " + b.name + " regarding your industrial/pharma quotation (" + id + "). Let us know if you need samples or revised pricing.",
      refill: "Hello " + name + ", reminder from " + b.name + " Baddi — visit our shop Opp. S P Office for quick Pre-Ink stamp refilling from ₹50 in 5 ink colours."
    };
    el("waMessageBox").value = templates[tpl] || templates.received;
  }

  // =========================================================================
  // 9. PRODUCTS, STAMP SIZES & INVENTORY
  // =========================================================================
  function getMediaUrlChoices() {
    var builtIn = [
      "images/sun-stamper-hero.webp",
      "images/rubber-stereo-batch.webp",
      "images/sun-stamper-collection.webp",
      "images/sun-stamper-rs.webp",
      "images/pharma-brass-dies.webp",
      "images/brass-dies-dark.webp",
      "images/inks-and-tapes.webp",
      "images/stamp-refilling.webp",
      "images/ink-bottles-5colors.webp",
      "images/shop-counter.webp",
      "images/size-chart.webp"
    ];
    var uploaded = state.mediaItems.filter(function (m) { return m.source === "uploaded" && m.type === "image"; }).map(function (m) { return m.url; });
    return Array.from(new Set(uploaded.concat(builtIn)));
  }

  function renderCatalogueEditors() {
    var sizesTbody = document.querySelector("#adminSizesTable tbody");
    if (sizesTbody) {
      sizesTbody.innerHTML = (window.RS_CONFIG.stampSizes || []).map(function (s, idx) {
        return (
          "<tr data-idx='" + idx + "'>" +
          "<td><strong>" + esc(s.typeName) + "</strong></td>" +
          "<td><input class='input sz-dim' value='" + esc(s.dimensions) + "' style='min-width:95px;' /></td>" +
          "<td class='text-xs'>" + esc(s.shape) + "</td>" +
          "<td><input class='input sz-mrp' value='" + esc(s.mrp == null ? "" : s.mrp) + "' placeholder='Ask' style='min-width:80px;' /></td>" +
          "<td><input class='input sz-refill' value='" + esc(s.refillPrice == null ? "" : s.refillPrice) + "' style='min-width:75px;' /></td>" +
          "<td><input class='input sz-lines' type='number' value='" + esc(s.maxLines || 3) + "' style='min-width:65px;' /></td>" +
          "<td><input class='input sz-notes' value='" + esc(s.notes || "") + "' style='min-width:180px;' /></td>" +
          "</tr>"
        );
      }).join("");
    }

    var prodBox = el("adminProductsEditor");
    if (prodBox) {
      var imgChoices = getMediaUrlChoices();
      prodBox.innerHTML = (window.RS_CONFIG.products || []).map(function (p, idx) {
        var listWithCurrent = imgChoices.indexOf(p.image) >= 0 ? imgChoices : [p.image].concat(imgChoices);
        return (
          '<div class="card mb-2" style="padding:14px;" data-prod-idx="' + idx + '">' +
          "<div class='form-grid form-grid-4'>" +
          "<input class='input pr-name' value='" + esc(p.name) + "' placeholder='Product Name' />" +
          "<input class='input pr-cat' value='" + esc(p.category) + "' placeholder='Category' />" +
          "<input class='input pr-price' value='" + esc(p.price == null ? "" : p.price) + "' placeholder='Price (₹ or blank)' />" +
          "<select class='select pr-img'>" +
          listWithCurrent.filter(Boolean).map(function (w) { return "<option value='" + esc(w) + "'" + (p.image === w ? " selected" : "") + ">" + esc(w.replace("images/", "").replace("uploads/media/", "media/")) + "</option>"; }).join("") +
          "</select>" +
          "</div>" +
          "<div class='form-grid form-grid-2 mt-1'>" +
          "<input class='input pr-tag' value='" + esc(p.tagline || "") + "' placeholder='Short tagline' />" +
          "<div style='display:flex;gap:12px;align-items:center;flex-wrap:wrap;'>" +
          "<label class='text-xs fw-700'><input type='checkbox' class='pr-enabled'" + (p.enabled !== false ? " checked" : "") + " /> Visible on Site</label>" +
          "<button type='button' class='btn btn-outline-danger btn-sm pr-del-btn' data-idx='" + idx + "'>Remove</button>" +
          "</div></div></div>"
        );
      }).join("");

      prodBox.querySelectorAll(".pr-del-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var i = parseInt(btn.getAttribute("data-idx"), 10);
          window.RS_CONFIG.products.splice(i, 1);
          saveConfigOverrides(true);
          renderCatalogueEditors();
          renderInventory();
        });
      });
    }

    var rmTbody = document.querySelector("#adminReadyMadeTable tbody");
    if (rmTbody) {
      rmTbody.innerHTML = (window.RS_CONFIG.readyMadeStamps || []).map(function (r, idx) {
        return (
          "<tr data-rm-idx='" + idx + "'>" +
          "<td><input class='input rm-label' value='" + esc(r.name) + "' /></td>" +
          "<td><input class='input rm-price' value='" + esc(r.mrp == null ? "" : r.mrp) + "' placeholder='Ask for price' /></td>" +
          "<td><input class='input rm-size' value='" + esc(r.suggestedSizeId || "") + "' /></td>" +
          "</tr>"
        );
      }).join("");
    }
  }

  function renderInventory() {
    var tbody = document.querySelector("#adminInventoryTable tbody");
    if (tbody) {
      tbody.innerHTML = (window.RS_CONFIG.products || []).map(function (p, idx) {
        var qty = typeof p.stockQty === "number" ? p.stockQty : 0;
        var thr = typeof p.lowStockThreshold === "number" ? p.lowStockThreshold : 5;
        var badge = qty === 0
          ? "<span class='badge badge-red'>Out of Stock</span>"
          : qty <= thr
            ? "<span class='badge badge-amber'>Low Stock</span>"
            : "<span class='badge badge-green'>In Stock</span>";
        return (
          "<tr data-inv-idx='" + idx + "'>" +
          "<td><strong>" + esc(p.name) + "</strong></td>" +
          "<td class='text-xs'>" + esc(p.category) + "</td>" +
          "<td><input type='number' class='input inv-qty' value='" + qty + "' style='min-width:75px;' /></td>" +
          "<td><input type='number' class='input inv-thr' value='" + thr + "' style='min-width:75px;' /></td>" +
          "<td>" + badge + "</td>" +
          "<td style='white-space:nowrap;'>" +
          "<button type='button' class='btn btn-secondary btn-sm inv-step' data-idx='" + idx + "' data-delta='-1'>-1</button> " +
          "<button type='button' class='btn btn-secondary btn-sm inv-step' data-idx='" + idx + "' data-delta='5'>+5</button>" +
          "</td></tr>"
        );
      }).join("");

      tbody.querySelectorAll(".inv-step").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var i = parseInt(btn.getAttribute("data-idx"), 10);
          var delta = parseInt(btn.getAttribute("data-delta"), 10);
          var prod = window.RS_CONFIG.products[i];
          if (!prod) return;
          var prev = typeof prod.stockQty === "number" ? prod.stockQty : 0;
          var next = Math.max(0, prev + delta);
          prod.stockQty = next;
          saveConfigOverrides(true);
          var mov = loadLocalList(INV_MOVEMENTS_KEY, []);
          mov.unshift({ at: new Date().toISOString(), item: prod.name, delta: delta, from: prev, to: next, reason: "Manual adjustment" });
          saveLocalList(INV_MOVEMENTS_KEY, mov.slice(0, 100));
          renderInventory();
          renderDashboard();
          renderNotifications();
        });
      });
    }

    var logBox = el("inventoryLogContainer");
    if (logBox) {
      var movs = loadLocalList(INV_MOVEMENTS_KEY, []);
      logBox.innerHTML = movs.length
        ? "<div class='table-wrap'><table><thead><tr><th>Time</th><th>Item</th><th>Change</th><th>New Qty</th><th>Reason</th></tr></thead><tbody>" +
          movs.slice(0, 20).map(function (m) {
            return "<tr><td class='text-xs'>" + esc(String(m.at || "").slice(0, 16).replace("T", " ")) + "</td><td>" + esc(m.item) + "</td><td>" + (m.delta > 0 ? "+" + m.delta : m.delta) + "</td><td>" + esc(m.to) + "</td><td class='text-xs'>" + esc(m.reason || "Adjustment") + "</td></tr>";
          }).join("") +
          "</tbody></table></div>"
        : '<p class="text-sm text-muted">No stock adjustments logged yet.</p>';
    }
  }

  // =========================================================================
  // 10. CATEGORIES
  // =========================================================================
  function renderCategoriesEditor() {
    var box = el("adminCategoriesEditor");
    if (!box) return;
    var cats = window.RS_CONFIG.categories || [];
    var imgChoices = getMediaUrlChoices();

    box.innerHTML = cats.map(function (c, idx) {
      var listWithCurrent = imgChoices.indexOf(c.image) >= 0 ? imgChoices : [c.image].concat(imgChoices);
      return (
        '<div class="card mb-2" style="padding:14px;" data-cat-idx="' + idx + '">' +
        '<div class="form-grid form-grid-4">' +
        '<input class="input cat-title" value="' + esc(c.title) + '" placeholder="Category Title" />' +
        '<input class="input cat-sub" value="' + esc(c.subtitle || "") + '" placeholder="Subtitle" />' +
        '<input class="input cat-href" value="' + esc(c.href || "products.html") + '" placeholder="Target Link" />' +
        '<select class="select cat-img">' +
        listWithCurrent.filter(Boolean).map(function (w) { return '<option value="' + esc(w) + '"' + (c.image === w ? ' selected' : '') + '>' + esc(w.replace("images/", "").replace("uploads/media/", "media/")) + '</option>'; }).join("") +
        '</select></div>' +
        '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:8px;">' +
        '<label class="text-xs fw-700"><input type="checkbox" class="cat-enabled"' + (c.enabled !== false ? ' checked' : '') + ' /> Visible on Homepage</label>' +
        '<button type="button" class="btn btn-secondary btn-sm cat-up-btn" data-idx="' + idx + '">&#8593;</button>' +
        '<button type="button" class="btn btn-secondary btn-sm cat-dn-btn" data-idx="' + idx + '">&#8595;</button>' +
        '<button type="button" class="btn btn-outline-danger btn-sm cat-del-btn" data-idx="' + idx + '">Delete</button>' +
        '</div></div>'
      );
    }).join("");

    box.querySelectorAll(".cat-up-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var i = parseInt(btn.getAttribute("data-idx"), 10);
        if (i <= 0) return;
        var tmp = cats[i - 1]; cats[i - 1] = cats[i]; cats[i] = tmp;
        renderCategoriesEditor();
      });
    });
    box.querySelectorAll(".cat-dn-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var i = parseInt(btn.getAttribute("data-idx"), 10);
        if (i >= cats.length - 1) return;
        var tmp = cats[i + 1]; cats[i + 1] = cats[i]; cats[i] = tmp;
        renderCategoriesEditor();
      });
    });
    box.querySelectorAll(".cat-del-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var i = parseInt(btn.getAttribute("data-idx"), 10);
        cats.splice(i, 1);
        renderCategoriesEditor();
        showToast("Category removed (click Save & Publish to apply)");
      });
    });
  }

  // =========================================================================
  // 11. MEDIA MANAGER
  // =========================================================================
  async function fetchMediaList() {
    if (state.backendType !== "php" || !state.token) {
      state.mediaItems = getMediaUrlChoices().map(function (u) {
        return { name: u.split("/").pop(), url: u, type: "image", source: "builtin", size: 0 };
      });
      renderMediaGallery();
      return;
    }
    try {
      var res = await window.fetch("api/media.php?token=" + encodeURIComponent(state.token), {
        headers: { Authorization: "Bearer " + state.token }
      });
      var d = await res.json();
      if (d && d.ok && Array.isArray(d.items)) {
        state.mediaItems = d.items;
        renderMediaGallery();
        renderCatalogueEditors();
        renderCategoriesEditor();
      }
    } catch (e) {}
  }

  async function uploadMediaFile(file) {
    var st = el("mediaUploadStatus");
    if (!file) return;
    if (state.backendType !== "php" || !state.token) {
      if (st) st.textContent = "Media upload requires active Hostinger PHP login.";
      return;
    }
    if (st) st.textContent = "Uploading " + file.name + "...";
    var fd = new FormData();
    fd.append("file", file);
    fd.append("token", state.token);
    try {
      var res = await window.fetch("api/media.php", {
        method: "POST",
        headers: { Authorization: "Bearer " + state.token },
        body: fd
      });
      var d = await res.json();
      if (d && d.ok) {
        if (st) st.textContent = "Uploaded: " + d.item.url;
        if (el("mediaFileInput")) el("mediaFileInput").value = "";
        fetchMediaList();
        showToast("Media uploaded to Hostinger");
      } else if (st) {
        st.textContent = (d && d.error) || "Upload failed.";
      }
    } catch (err) {
      if (st) st.textContent = "Upload error.";
    }
  }

  function renderMediaGallery() {
    var grid = el("mediaGalleryGrid");
    if (!grid) return;
    var filter = el("mediaFilterSelect") ? el("mediaFilterSelect").value : "all";
    var items = state.mediaItems.filter(function (m) {
      if (filter === "uploaded") return m.source === "uploaded";
      if (filter === "image") return m.type === "image";
      if (filter === "video") return m.type === "video";
      return true;
    });

    if (!items.length) {
      grid.innerHTML = '<div class="alert-info" style="grid-column:1/-1;">No media files match this filter. Upload an image or video above.</div>';
      return;
    }

    grid.innerHTML = items.map(function (m) {
      var preview = m.type === "video"
        ? '<video src="' + esc(m.url) + '" controls preload="metadata"></video>'
        : '<img src="' + esc(m.url) + '" alt="' + esc(m.name) + '" loading="lazy" />';
      return (
        '<div class="admin-media-card">' +
        '<div class="admin-media-thumb">' + preview + '</div>' +
        '<div style="padding:10px;display:flex;flex-direction:column;gap:6px;flex:1;">' +
        '<strong class="text-xs" style="word-break:break-all;">' + esc(m.name) + '</strong>' +
        '<span class="text-xs text-muted">' + esc(m.source) + ' &middot; ' + esc(m.type) + (m.size ? ' &middot; ' + Math.round(m.size / 1024) + ' KB' : '') + '</span>' +
        '<div style="display:flex;gap:6px;margin-top:auto;">' +
        '<button type="button" class="btn btn-secondary btn-sm media-copy-btn" data-url="' + esc(m.url) + '">Copy URL</button>' +
        (m.source === "uploaded" ? '<button type="button" class="btn btn-outline-danger btn-sm media-del-btn" data-name="' + esc(m.name) + '">Delete</button>' : '') +
        '</div></div></div>'
      );
    }).join("");

    grid.querySelectorAll(".media-copy-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var url = btn.getAttribute("data-url");
        if (navigator.clipboard) navigator.clipboard.writeText(url);
        showToast("Copied: " + url);
      });
    });

    grid.querySelectorAll(".media-del-btn").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        var name = btn.getAttribute("data-name");
        var res = await window.fetch("api/media.php", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + state.token },
          body: JSON.stringify({ action: "delete", name: name, token: state.token })
        });
        var d = await res.json();
        if (d && d.ok) {
          showToast("Deleted " + name);
          fetchMediaList();
        }
      });
    });
  }

  // =========================================================================
  // 12. WEBSITE EDITOR
  // =========================================================================
  function renderWebsiteEditors() {
    var hp = window.RS_CONFIG.homepage || {};
    if (el("hpPromoEnabled")) el("hpPromoEnabled").checked = Boolean(hp.promoEnabled);
    if (el("hpPromoBadge")) el("hpPromoBadge").value = hp.promoBadge || "";
    if (el("hpPromoText")) el("hpPromoText").value = hp.promoText || "";
    if (el("hpPromoLinkText")) el("hpPromoLinkText").value = hp.promoLinkText || "";
    if (el("hpPromoLinkHref")) el("hpPromoLinkHref").value = hp.promoLinkHref || "";
    if (el("hpHeroEyebrow")) el("hpHeroEyebrow").value = hp.heroEyebrow || "";
    if (el("hpHeroTitle")) el("hpHeroTitle").value = hp.heroTitle || "";
    if (el("hpHeroLead")) el("hpHeroLead").value = hp.heroLead || "";
    if (el("hpHeroCta1")) el("hpHeroCta1").value = hp.heroCtaPrimary || "";
    if (el("hpHeroCta2")) el("hpHeroCta2").value = hp.heroCtaSecondary || "";

    el("adminReviewsEditor").innerHTML = (window.RS_CONFIG.reviews || []).map(function (r, i) {
      return (
        "<div class='card mb-1' style='padding:10px;' data-rev-idx='" + i + "'>" +
        "<input class='input rev-author mb-1' value='" + esc(r.source || r.author || "Google Review") + "' placeholder='Source / Author' />" +
        "<textarea class='textarea rev-quote' rows='2'>" + esc(r.quote) + "</textarea>" +
        "</div>"
      );
    }).join("");

    el("adminFaqsEditor").innerHTML = (window.RS_CONFIG.faqs || []).map(function (f, i) {
      return (
        "<div class='card mb-1' style='padding:10px;' data-faq-idx='" + i + "'>" +
        "<input class='input faq-q mb-1' value='" + esc(f.q) + "' placeholder='Question' />" +
        "<textarea class='textarea faq-a' rows='2'>" + esc(f.a) + "</textarea>" +
        "</div>"
      );
    }).join("");
  }

  // =========================================================================
  // 13. REPORTS
  // =========================================================================
  function renderReports() {
    var box = el("reportsBody");
    if (!box) return;
    var byStatus = {};
    ORDER_STATUSES.forEach(function (s) { byStatus[s] = 0; });
    state.orders.forEach(function (o) {
      var s = o.status || "New Enquiry";
      byStatus[s] = (byStatus[s] || 0) + 1;
    });

    var sizeRevenue = {};
    state.orders.forEach(function (o) {
      var key = o.stampSize || o.type || "Other";
      if (!sizeRevenue[key]) sizeRevenue[key] = { count: 0, value: 0 };
      sizeRevenue[key].count += parseInt(o.quantity, 10) || 1;
      sizeRevenue[key].value += getOrderValue(o);
    });

    box.innerHTML =
      "<div class='grid-2'>" +
      "<div><h4>Orders by Status (" + state.orders.length + " total)</h4><div class='table-wrap'><table><tbody>" +
      ORDER_STATUSES.map(function (s) {
        return "<tr><td>" + esc(s) + "</td><td><strong>" + (byStatus[s] || 0) + "</strong></td></tr>";
      }).join("") +
      "</tbody></table></div></div>" +
      "<div><h4>Recorded Volume by Stamp Size / Service</h4><div class='table-wrap'><table><thead><tr><th>Item</th><th>Units</th><th>Recorded Value</th></tr></thead><tbody>" +
      (Object.keys(sizeRevenue).length
        ? Object.keys(sizeRevenue).map(function (k) {
            return "<tr><td>" + esc(k) + "</td><td>" + sizeRevenue[k].count + "</td><td>₹" + sizeRevenue[k].value.toLocaleString("en-IN") + "</td></tr>";
          }).join("")
        : "<tr><td colspan='3' class='text-muted'>No order data recorded yet.</td></tr>") +
      "</tbody></table></div></div></div>";
  }

  function downloadCsv(filename, rows) {
    var csv = "\uFEFF" + rows.map(function (r) {
      return r.map(function (cell) {
        return '"' + String(cell == null ? "" : cell).replace(/"/g, '""') + '"';
      }).join(",");
    }).join("\n");
    var blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  // =========================================================================
  // 14. SECURITY, STAFF & AUDIT LOGS
  // =========================================================================
  function renderSecurity() {
    var staffBox = el("staffListContainer");
    if (staffBox) {
      if (state.user && state.user.role !== "owner") {
        staffBox.innerHTML = '<div class="alert-info">Signed in as <strong>' + esc(state.user.actor) + '</strong> (' + esc(state.user.role) + '). Staff management is restricted to the Owner account.</div>';
      } else if (!state.staff.length) {
        staffBox.innerHTML = '<p class="text-sm text-muted">No staff accounts created yet. Use the form above to add staff members.</p>';
      } else {
        staffBox.innerHTML =
          '<div class="table-wrap"><table><thead><tr><th>Username</th><th>Full Name</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead><tbody>' +
          state.staff.map(function (s, idx) {
            return (
              '<tr><td><strong>' + esc(s.username) + '</strong></td>' +
              '<td>' + esc(s.fullName) + '</td>' +
              '<td><span class="badge badge-navy">' + esc(s.role) + '</span></td>' +
              '<td>' + (s.active ? '<span class="badge badge-green">Active</span>' : '<span class="badge badge-red">Disabled</span>') + '</td>' +
              '<td style="white-space:nowrap;">' +
              '<button type="button" class="btn btn-secondary btn-sm stf-edit-btn" data-idx="' + idx + '">Edit</button> ' +
              '<button type="button" class="btn btn-outline-danger btn-sm stf-del-btn" data-user="' + esc(s.username) + '">Remove</button>' +
              '</td></tr>'
            );
          }).join("") +
          '</tbody></table></div>';

        staffBox.querySelectorAll(".stf-edit-btn").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var s = state.staff[parseInt(btn.getAttribute("data-idx"), 10)];
            if (!s) return;
            el("stfUsername").value = s.username;
            el("stfFullName").value = s.fullName;
            el("stfRole").value = s.role || "Manager";
            el("stfPassword").value = "";
            el("stfActive").checked = Boolean(s.active);
            el("staffFormStatus").textContent = "Editing " + s.username + " — click Save Staff Member to update.";
          });
        });

        staffBox.querySelectorAll(".stf-del-btn").forEach(function (btn) {
          btn.addEventListener("click", async function () {
            var u = btn.getAttribute("data-user");
            var res = await apiPost({ action: "delete_staff", username: u });
            if (res && res.ok) {
              state.staff = res.staff || [];
              renderSecurity();
              showToast("Removed staff: " + u);
            }
          });
        });
      }
    }

    var logBox = el("securityLogsContainer");
    if (logBox) {
      var q = (el("secLogSearchInput") ? el("secLogSearchInput").value : "").trim().toLowerCase();
      var logs = state.activityLogs.filter(function (l) {
        var hay = [l.at, l.actor, l.action, l.detail].join(" ").toLowerCase();
        return !q || hay.indexOf(q) >= 0;
      });
      logBox.innerHTML = logs.length
        ? '<div class="table-wrap"><table><thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Detail</th></tr></thead><tbody>' +
          logs.slice(0, 80).map(function (l) {
            return '<tr><td class="text-xs">' + esc(String(l.at || "").slice(0, 19).replace("T", " ")) + '</td><td class="text-xs fw-700">' + esc(l.actor || "System") + '</td><td><span class="badge badge-navy">' + esc(l.action) + '</span></td><td class="text-sm">' + esc(l.detail) + '</td></tr>';
          }).join("") +
          '</tbody></table></div>'
        : '<p class="text-sm text-muted">No matching activity logs.</p>';
    }
  }

  // =========================================================================
  // 15. SETTINGS
  // =========================================================================
  function renderSettings() {
    var b = window.RS_CONFIG.business;
    if (el("bizNameInput")) el("bizNameInput").value = b.name || "";
    if (el("bizOwnerInput")) el("bizOwnerInput").value = b.owner || "";
    if (el("bizTaglineInput")) el("bizTaglineInput").value = b.tagline || "";
    if (el("bizEmailInput")) el("bizEmailInput").value = b.email || "";
    if (el("bizPhone1Input")) el("bizPhone1Input").value = b.phonePrimary || "";
    if (el("bizWhatsappIntlInput")) el("bizWhatsappIntlInput").value = b.whatsappNumberIntl || "";
    if (el("bizPhone2Input")) el("bizPhone2Input").value = b.phoneSecondary || "";
    if (el("bizHoursMonSat")) el("bizHoursMonSat").value = (b.hours && b.hours.monSat) || "";
    if (el("bizHoursSun")) el("bizHoursSun").value = (b.hours && b.hours.sunday) || "";
    if (el("bizAddressInput")) el("bizAddressInput").value = b.addressPrimary || "";

    var em = state.emailSettings || {};
    if (el("emEnabled")) el("emEnabled").checked = em.enabled !== false;
    if (el("emRecipient")) el("emRecipient").value = em.recipient_email || "bbrs355@gmail.com";
    if (el("emFromEmail")) el("emFromEmail").value = em.from_email || "auto";
    if (el("emFromName")) el("emFromName").value = em.from_name || "R.S Enterprises Website";

    var rzp = state.razorpaySettings || {};
    if (el("rzpEnabled")) el("rzpEnabled").checked = Boolean(rzp.enabled);
    if (el("rzpKeyId")) el("rzpKeyId").value = rzp.key_id || "";
    if (el("rzpSettingsStatus")) {
      el("rzpSettingsStatus").textContent = rzp.has_secret ? "Secret saved on server." : "No secret saved yet.";
    }
  }

  function downloadUpdatedConfigJs() {
    var payload = "window.RS_CONFIG = " + JSON.stringify(window.RS_CONFIG, null, 2) + ";\n";
    var blob = new Blob([payload], { type: "application/javascript;charset=utf-8;" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "config.js";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("Downloaded config.js");
  }

  function renderAll() {
    renderKpis();
    renderSidebarCounts();
    renderDashboard();
    renderNotifications();
    renderOrders();
    renderStampDesigns();
    renderB2B();
    renderCustomers();
    populateInvoiceAndWaSelectors();
    renderInvoiceItemsEditor();
    renderInvoicePreview();
    renderCatalogueEditors();
    renderInventory();
    renderCategoriesEditor();
    renderMediaGallery();
    renderWebsiteEditors();
    renderReports();
    renderSecurity();
    renderSettings();
  }

  function setAdminMode(mode) {
    var isEasy = mode === "easy";
    var ws = el("adminWorkspace");
    var easyBtn = el("adminModeEasyBtn");
    var advBtn = el("adminModeAdvanceBtn");
    var badge = el("adminModeStatusBadge");
    if (ws) ws.classList.toggle("admin-easy-mode", isEasy);
    if (easyBtn) easyBtn.classList.toggle("active", isEasy);
    if (advBtn) advBtn.classList.toggle("active", !isEasy);
    if (badge) {
      badge.textContent = isEasy ? "⚡ Easy Mode: Daily Shop Essentials" : "🛠️ Advance Mode: All 15 Modules";
      badge.className = "badge " + (isEasy ? "mode-badge-easy" : "mode-badge-advance");
    }
    if (isEasy) {
      var activePane = document.querySelector(".admin-pane.active");
      var easyAllowed = ["pane-dashboard", "pane-notifications", "pane-orders", "pane-designs", "pane-invoices", "pane-whatsapp"];
      if (activePane && easyAllowed.indexOf(activePane.id) === -1) {
        switchAdminTab("orders");
      }
    }
    try { window.localStorage && window.localStorage.setItem("rs_admin_mode", isEasy ? "easy" : "advance"); } catch (e) {}
  }

  function bindUi() {
    if (el("adminModeEasyBtn")) el("adminModeEasyBtn").addEventListener("click", function () { setAdminMode("easy"); showToast("Switched to Easy Mode"); });
    if (el("adminModeAdvanceBtn")) el("adminModeAdvanceBtn").addEventListener("click", function () { setAdminMode("advance"); showToast("Switched to Advance Mode"); });
    try {
      var savedAdminMode = window.localStorage && window.localStorage.getItem("rs_admin_mode");
      setAdminMode(savedAdminMode === "easy" ? "easy" : "advance");
    } catch (e) { setAdminMode("advance"); }

    document.querySelectorAll("[data-admin-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () { switchAdminTab(btn.getAttribute("data-admin-tab")); });
    });
    document.querySelectorAll("[data-quick-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () { switchAdminTab(btn.getAttribute("data-quick-tab")); });
    });

    if (el("openAdminMobileMenuBtn")) el("openAdminMobileMenuBtn").addEventListener("click", openMobileDrawer);
    if (el("closeAdminMobileMenuBtn")) el("closeAdminMobileMenuBtn").addEventListener("click", closeMobileDrawer);
    if (el("adminMobileBackdrop")) el("adminMobileBackdrop").addEventListener("click", closeMobileDrawer);

    if (el("headerNotifBtn")) el("headerNotifBtn").addEventListener("click", function () { switchAdminTab("notifications"); });
    if (el("adminPublishLiveBtn")) el("adminPublishLiveBtn").addEventListener("click", function () { saveConfigOverrides(true); });

    // Global Command Bar
    if (el("adminGlobalSearch")) {
      el("adminGlobalSearch").addEventListener("input", function (e) {
        var q = e.target.value;
        if (el("ordSearchInput")) el("ordSearchInput").value = q;
        if (el("custSearchInput")) el("custSearchInput").value = q;
        if (el("designSearchInput")) el("designSearchInput").value = q;
        renderOrders();
        renderCustomers();
        renderStampDesigns();
        if (q.trim().length >= 2) switchAdminTab("orders");
      });
    }
    if (el("cmdNewWalkinBtn")) {
      el("cmdNewWalkinBtn").addEventListener("click", function () {
        switchAdminTab("orders");
        if (el("walkinOrderForm")) el("walkinOrderForm").style.display = "block";
      });
    }
    if (el("cmdNewInvoiceBtn")) el("cmdNewInvoiceBtn").addEventListener("click", function () { switchAdminTab("invoices"); });
    if (el("cmdWhatsappBtn")) el("cmdWhatsappBtn").addEventListener("click", function () { switchAdminTab("whatsapp"); });

    // Login
    var loginForm = el("adminLoginForm");
    if (loginForm) {
      loginForm.addEventListener("submit", async function (e) {
        e.preventDefault();
        var uname = el("adminUsernameInput") ? el("adminUsernameInput").value.trim() : "owner";
        var pw = el("adminPasswordInput").value;
        var err = el("adminLoginError");
        err.style.display = "none";
        var res = await tryServerLogin(uname, pw);
        if (res.ok && res.token) {
          if (res.storage) state.storageMode = res.storage;
          setSessionToken(res.token, res.backend, res.user);
          el("adminPasswordInput").value = "";
          unlockWorkspace(res.backend);
          return;
        }
        err.textContent = res.error || "Sign-in failed.";
        err.style.display = "block";
        if (res.offline) el("adminLocalPreviewBox").style.display = "block";
      });
    }

    if (!isHttp() && el("adminLocalPreviewBox")) el("adminLocalPreviewBox").style.display = "block";
    if (el("adminLocalPreviewBtn")) el("adminLocalPreviewBtn").addEventListener("click", function () { unlockWorkspace("local"); });
    if (el("adminLockBtn")) el("adminLockBtn").addEventListener("click", lockWorkspace);
    if (el("adminDownloadConfigBtn")) el("adminDownloadConfigBtn").addEventListener("click", downloadUpdatedConfigJs);
    if (el("dashRefreshBtn")) el("dashRefreshBtn").addEventListener("click", function () { syncFromServer().then(renderAll); showToast("Data refreshed"); });

    if (el("notifMarkAllReadBtn")) {
      el("notifMarkAllReadBtn").addEventListener("click", function () {
        markNotificationsRead(buildNotifications().map(function (a) { return a.id; }));
        showToast("All notifications marked read");
      });
    }

    // Walk-in order
    var wkSel = el("wkSize");
    if (wkSel) {
      wkSel.innerHTML = (window.RS_CONFIG.stampSizes || []).map(function (s) {
        return "<option value='" + esc(s.typeName) + "'>" + esc(s.typeName + " (" + s.dimensions + ") — " + window.RS_UTILS.formatMoney(s.mrp)) + "</option>";
      }).join("");
    }
    if (el("toggleWalkinBtn")) el("toggleWalkinBtn").addEventListener("click", function () {
      var f = el("walkinOrderForm");
      f.style.display = f.style.display === "none" ? "block" : "none";
    });
    if (el("cancelWalkinBtn")) el("cancelWalkinBtn").addEventListener("click", function () { el("walkinOrderForm").style.display = "none"; });
    if (el("walkinOrderForm")) {
      el("walkinOrderForm").addEventListener("submit", function (e) {
        e.preventDefault();
        var sizeId = el("wkSize").value;
        var sz = (window.RS_CONFIG.stampSizes || []).find(function (s) { return s.typeName === sizeId; });
        var qty = Math.max(1, parseInt(el("wkQty").value, 10) || 1);
        var rec = {
          type: "Walk-in / Phone Order",
          name: el("wkName").value.trim(),
          phone: el("wkPhone").value.trim(),
          stampSize: sizeId,
          dimensions: sz ? sz.dimensions : "",
          inkColor: el("wkInk").value,
          quantity: qty,
          totalPrice: sz && sz.mrp != null ? "₹" + (sz.mrp * qty) + " (M.R.P.)" : "Ask for price",
          details: el("wkNotes").value.trim(),
          delivery: "Shop Pickup"
        };
        if (window.RS_API) {
          window.RS_API.submitOrder(rec).then(function () {
            el("walkinOrderForm").reset();
            el("walkinOrderForm").style.display = "none";
            syncFromServer().then(renderAll);
            showToast("Walk-in order saved");
          });
        }
      });
    }

    // Filters & Bulk Ops
    ["ordStatusFilter", "ordPaymentFilter", "ordDateFilter"].forEach(function (id) {
      if (el(id)) el(id).addEventListener("change", renderOrders);
    });
    if (el("ordSearchInput")) el("ordSearchInput").addEventListener("input", renderOrders);
    if (el("designSearchInput")) el("designSearchInput").addEventListener("input", renderStampDesigns);
    if (el("custSearchInput")) el("custSearchInput").addEventListener("input", renderCustomers);
    if (el("secLogSearchInput")) el("secLogSearchInput").addEventListener("input", renderSecurity);

    if (el("ordSelectAllCheck")) {
      el("ordSelectAllCheck").addEventListener("change", function (e) {
        var filtered = getFilteredOrders();
        state.selectedOrderIds = e.target.checked ? filtered.map(function (o) { return o.id; }) : [];
        renderOrders();
      });
    }
    document.querySelectorAll("[data-bulk-status]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (!state.selectedOrderIds.length) { showToast("Select orders first"); return; }
        var st = btn.getAttribute("data-bulk-status");
        state.selectedOrderIds.forEach(function (id) {
          updateOrderField(id, { status: st }, "Bulk update -> " + st);
        });
        state.selectedOrderIds = [];
        renderOrders();
      });
    });
    if (el("ordBulkDeleteBtn")) {
      el("ordBulkDeleteBtn").addEventListener("click", function () {
        if (!state.selectedOrderIds.length) { showToast("Select orders first"); return; }
        var ids = state.selectedOrderIds.slice();
        state.orders = state.orders.filter(function (o) { return ids.indexOf(o.id) === -1; });
        ids.forEach(function (id) { pushOrderMutation({ action: "delete_order", id: id }); });
        state.selectedOrderIds = [];
        renderAll();
        showToast("Deleted " + ids.length + " orders");
      });
    }

    if (el("designModalCloseBtn")) el("designModalCloseBtn").addEventListener("click", function () { el("designPreviewModal").classList.remove("open"); });
    if (el("designPreviewModal")) {
      el("designPreviewModal").addEventListener("click", function (e) {
        if (e.target === el("designPreviewModal")) el("designPreviewModal").classList.remove("open");
      });
    }

    if (el("clearCompletedBtn")) {
      el("clearCompletedBtn").addEventListener("click", function () {
        state.orders = state.orders.filter(function (o) { return o.status !== "Completed"; });
        saveLocalList("rs_enterprises_enquiries", state.orders);
        apiPost({ action: "clear_completed" });
        renderAll();
        showToast("Completed orders cleared");
      });
    }

    // Invoices
    if (el("invDate") && !el("invDate").value) el("invDate").value = new Date().toISOString().slice(0, 10);
    if (el("invNumber") && !el("invNumber").value) el("invNumber").value = "INV-" + new Date().toISOString().slice(2, 10).replace(/-/g, "") + "-01";
    if (el("invOrderSelect")) {
      el("invOrderSelect").addEventListener("change", function () {
        if (el("invOrderSelect").value) loadOrderIntoInvoice(el("invOrderSelect").value);
      });
    }
    if (el("invAddItemBtn")) {
      el("invAddItemBtn").addEventListener("click", function () {
        state.invoiceItems.push({ desc: "Stamp / Ink Item", qty: 1, rate: 100 });
        renderInvoiceItemsEditor();
        renderInvoicePreview();
      });
    }
    ["invNumber", "invDate", "invPayStatus", "invCustName", "invCustPhone", "invCustCompany", "invCustGstin", "invDiscount", "invGstRate", "invNotes"].forEach(function (id) {
      if (el(id)) {
        el(id).addEventListener("input", renderInvoicePreview);
        el(id).addEventListener("change", renderInvoicePreview);
      }
    });
    if (el("invDownloadPdfBtn")) el("invDownloadPdfBtn").addEventListener("click", printInvoicePdf);
    if (el("invWhatsappBtn")) {
      el("invWhatsappBtn").addEventListener("click", function () {
        var ph = normalizeWaPhone(el("invCustPhone").value);
        var c = getInvoiceCalc();
        var itemsText = state.invoiceItems.map(function (it) { return it.desc + " x " + it.qty + " (₹" + (it.qty * it.rate) + ")"; }).join("\n");
        var msg = "Hello " + (el("invCustName").value || "Customer") + ",\nInvoice: " + el("invNumber").value + " (" + el("invDate").value + ")\n" + itemsText + "\nGrand Total: ₹" + c.grandTotal.toLocaleString("en-IN") + "\nThank you — R.S Enterprises, Baddi";
        window.open("https://wa.me/" + (ph || window.RS_CONFIG.business.whatsappNumberIntl) + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
      });
    }

    // WhatsApp Desk
    if (el("waOrderSelect")) el("waOrderSelect").addEventListener("change", function () { loadOrderIntoWhatsApp(el("waOrderSelect").value); });
    if (el("waTemplateSelect")) el("waTemplateSelect").addEventListener("change", function () {
      var sel = el("waOrderSelect") ? el("waOrderSelect").value : "";
      var o = state.orders.find(function (x) { return x.id === sel; });
      applyWhatsAppTemplate(o ? { id: o.id, size: o.stampSize || o.type, amount: o.totalPrice || "" } : { id: sel.replace(/^B2B:/, "") });
    });
    if (el("waOpenBtn")) {
      el("waOpenBtn").addEventListener("click", function () {
        var ph = normalizeWaPhone(el("waPhoneInput").value);
        if (!ph) { showToast("Enter customer mobile number"); return; }
        window.open("https://wa.me/" + ph + "?text=" + encodeURIComponent(el("waMessageBox").value || ""), "_blank", "noopener");
      });
    }
    if (el("waCopyBtn")) {
      el("waCopyBtn").addEventListener("click", function () {
        if (navigator.clipboard) navigator.clipboard.writeText(el("waMessageBox").value || "");
        showToast("WhatsApp message copied");
      });
    }

    // Products & Sizes
    if (el("saveSizesBtn")) {
      el("saveSizesBtn").addEventListener("click", function () {
        document.querySelectorAll("#adminSizesTable tbody tr").forEach(function (tr) {
          var i = parseInt(tr.getAttribute("data-idx"), 10);
          var target = window.RS_CONFIG.stampSizes[i];
          if (!target) return;
          target.dimensions = tr.querySelector(".sz-dim").value.trim();
          var mrpRaw = tr.querySelector(".sz-mrp").value.trim();
          target.mrp = mrpRaw === "" ? null : parseFloat(mrpRaw);
          target.refillPrice = parseFloat(tr.querySelector(".sz-refill").value) || 0;
          target.maxLines = parseInt(tr.querySelector(".sz-lines").value, 10) || 3;
          target.notes = tr.querySelector(".sz-notes").value.trim();
        });
        saveConfigOverrides(true);
      });
    }
    if (el("addProductRowBtn")) {
      el("addProductRowBtn").addEventListener("click", function () {
        window.RS_CONFIG.products.push({
          id: "prod-" + Date.now().toString(36),
          slug: "prod-" + Date.now().toString(36),
          name: "New Stamp Product",
          category: "Custom Pre-Ink Stamps",
          tagline: "",
          price: null,
          priceLabel: "Ask for price",
          image: "images/sun-stamper-hero.webp",
          enabled: true,
          stockQty: 10,
          lowStockThreshold: 5
        });
        renderCatalogueEditors();
        renderInventory();
      });
    }
    if (el("saveProductsBtn")) {
      el("saveProductsBtn").addEventListener("click", function () {
        document.querySelectorAll("#adminProductsEditor [data-prod-idx]").forEach(function (card) {
          var i = parseInt(card.getAttribute("data-prod-idx"), 10);
          var p = window.RS_CONFIG.products[i];
          if (!p) return;
          p.name = card.querySelector(".pr-name").value.trim();
          p.category = card.querySelector(".pr-cat").value.trim();
          var pr = card.querySelector(".pr-price").value.trim();
          p.price = pr === "" ? null : parseFloat(pr);
          p.image = card.querySelector(".pr-img").value;
          p.tagline = card.querySelector(".pr-tag").value.trim();
          p.enabled = card.querySelector(".pr-enabled").checked;
        });
        saveConfigOverrides(true);
        renderInventory();
      });
    }
    if (el("saveReadyMadeBtn")) {
      el("saveReadyMadeBtn").addEventListener("click", function () {
        document.querySelectorAll("#adminReadyMadeTable tbody tr").forEach(function (tr) {
          var i = parseInt(tr.getAttribute("data-rm-idx"), 10);
          var rm = window.RS_CONFIG.readyMadeStamps[i];
          if (!rm) return;
          rm.name = tr.querySelector(".rm-label").value.trim();
          var pv = tr.querySelector(".rm-price").value.trim();
          rm.mrp = pv === "" ? null : parseFloat(pv);
          rm.suggestedSizeId = tr.querySelector(".rm-size").value.trim();
        });
        saveConfigOverrides(true);
      });
    }
    if (el("saveInventoryBtn")) {
      el("saveInventoryBtn").addEventListener("click", function () {
        document.querySelectorAll("#adminInventoryTable tbody tr").forEach(function (tr) {
          var i = parseInt(tr.getAttribute("data-inv-idx"), 10);
          var p = window.RS_CONFIG.products[i];
          if (!p) return;
          p.stockQty = Math.max(0, parseInt(tr.querySelector(".inv-qty").value, 10) || 0);
          p.lowStockThreshold = Math.max(0, parseInt(tr.querySelector(".inv-thr").value, 10) || 0);
        });
        saveConfigOverrides(true);
        renderInventory();
        renderDashboard();
        renderNotifications();
      });
    }

    // Categories
    if (el("addCategoryBtn")) {
      el("addCategoryBtn").addEventListener("click", function () {
        if (!Array.isArray(window.RS_CONFIG.categories)) window.RS_CONFIG.categories = [];
        window.RS_CONFIG.categories.push({
          id: "cat-" + Date.now().toString(36),
          title: "New Category",
          subtitle: "Custom stamps & supplies",
          image: "images/sun-stamper-hero.webp",
          href: "products.html",
          enabled: true
        });
        renderCategoriesEditor();
      });
    }
    if (el("saveCategoriesBtn")) {
      el("saveCategoriesBtn").addEventListener("click", function () {
        document.querySelectorAll("#adminCategoriesEditor [data-cat-idx]").forEach(function (card) {
          var i = parseInt(card.getAttribute("data-cat-idx"), 10);
          var c = window.RS_CONFIG.categories[i];
          if (!c) return;
          c.title = card.querySelector(".cat-title").value.trim();
          c.id = c.title || c.id;
          c.subtitle = card.querySelector(".cat-sub").value.trim();
          c.href = card.querySelector(".cat-href").value.trim() || "products.html";
          c.image = card.querySelector(".cat-img").value;
          c.enabled = card.querySelector(".cat-enabled").checked;
        });
        saveConfigOverrides(true);
      });
    }

    // Media Manager + Drag & Drop
    if (el("mediaFilterSelect")) el("mediaFilterSelect").addEventListener("change", renderMediaGallery);
    var mForm = el("mediaUploadForm");
    if (mForm) {
      mForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var fileInp = el("mediaFileInput");
        if (fileInp && fileInp.files && fileInp.files[0]) uploadMediaFile(fileInp.files[0]);
      });
      mForm.addEventListener("dragover", function (e) { e.preventDefault(); mForm.classList.add("dragover"); });
      mForm.addEventListener("dragleave", function () { mForm.classList.remove("dragover"); });
      mForm.addEventListener("drop", function (e) {
        e.preventDefault();
        mForm.classList.remove("dragover");
        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
          uploadMediaFile(e.dataTransfer.files[0]);
        }
      });
    }

    // Website Editor
    if (el("saveHomepageBtn")) {
      el("saveHomepageBtn").addEventListener("click", function () {
        window.RS_CONFIG.homepage = {
          promoEnabled: el("hpPromoEnabled").checked,
          promoBadge: el("hpPromoBadge").value.trim(),
          promoText: el("hpPromoText").value.trim(),
          promoLinkText: el("hpPromoLinkText").value.trim(),
          promoLinkHref: el("hpPromoLinkHref").value.trim() || "creator.html",
          heroEyebrow: el("hpHeroEyebrow").value.trim(),
          heroTitle: el("hpHeroTitle").value.trim(),
          heroLead: el("hpHeroLead").value.trim(),
          heroCtaPrimary: el("hpHeroCta1").value.trim(),
          heroCtaSecondary: el("hpHeroCta2").value.trim()
        };
        saveConfigOverrides(true);
      });
    }
    if (el("addReviewBtn")) {
      el("addReviewBtn").addEventListener("click", function () {
        window.RS_CONFIG.reviews.push({ source: "Google Review", rating: 5, quote: "" });
        renderWebsiteEditors();
      });
    }
    if (el("saveReviewsBtn")) {
      el("saveReviewsBtn").addEventListener("click", function () {
        document.querySelectorAll("#adminReviewsEditor [data-rev-idx]").forEach(function (card) {
          var i = parseInt(card.getAttribute("data-rev-idx"), 10);
          window.RS_CONFIG.reviews[i].source = card.querySelector(".rev-author").value.trim();
          window.RS_CONFIG.reviews[i].quote = card.querySelector(".rev-quote").value.trim();
        });
        saveConfigOverrides(true);
      });
    }
    if (el("addFaqBtn")) {
      el("addFaqBtn").addEventListener("click", function () {
        window.RS_CONFIG.faqs.push({ q: "New question?", a: "" });
        renderWebsiteEditors();
      });
    }
    if (el("saveFaqsBtn")) {
      el("saveFaqsBtn").addEventListener("click", function () {
        document.querySelectorAll("#adminFaqsEditor [data-faq-idx]").forEach(function (card) {
          var i = parseInt(card.getAttribute("data-faq-idx"), 10);
          window.RS_CONFIG.faqs[i].q = card.querySelector(".faq-q").value.trim();
          window.RS_CONFIG.faqs[i].a = card.querySelector(".faq-a").value.trim();
        });
        saveConfigOverrides(true);
      });
    }

    // Reports & CSV Exports
    if (el("exportOrdersCsvBtn")) {
      el("exportOrdersCsvBtn").addEventListener("click", function () {
        var rows = [["Order ID", "Created", "Type", "Status", "Approval", "Payment", "Customer", "Phone", "Company", "Size", "Qty", "Total"]];
        state.orders.forEach(function (o) {
          rows.push([o.id, o.createdAt, o.type, o.status, o.approvalStatus, o.paymentStatus, o.name, o.phone, o.company, o.stampSize, o.quantity, o.totalPrice]);
        });
        downloadCsv("rs-enterprises-orders.csv", rows);
      });
    }
    if (el("exportB2BCsvBtn")) {
      el("exportB2BCsvBtn").addEventListener("click", function () {
        var rows = [["Quote ID", "Company", "Contact", "Phone", "Lead Status", "Follow Up", "Summary"]];
        state.b2bQuotes.forEach(function (q) {
          rows.push([q.id, q.company, q.contactName || q.person, q.phone, q.leadStatus, q.followUpDate, q.summary || q.notes]);
        });
        downloadCsv("rs-enterprises-b2b.csv", rows);
      });
    }
    if (el("exportCustomersCsvBtn")) {
      el("exportCustomersCsvBtn").addEventListener("click", function () {
        var rows = [["Customer Name", "Phone", "Company", "Email", "Orders", "Recorded Spend", "Notes"]];
        getCustomerDirectory().forEach(function (c) {
          rows.push([c.name, c.phone, c.company, c.email, c.count, c.total, state.customerNotes[c.phone] || ""]);
        });
        downloadCsv("rs-enterprises-customers.csv", rows);
      });
    }
    if (el("exportRevenueCsvBtn")) {
      el("exportRevenueCsvBtn").addEventListener("click", function () {
        var sizeRevenue = {};
        state.orders.forEach(function (o) {
          var key = o.stampSize || o.type || "Other";
          if (!sizeRevenue[key]) sizeRevenue[key] = { count: 0, value: 0 };
          sizeRevenue[key].count += parseInt(o.quantity, 10) || 1;
          sizeRevenue[key].value += getOrderValue(o);
        });
        var rows = [["Item / Size", "Total Units", "Recorded Value (INR)"]];
        Object.keys(sizeRevenue).forEach(function (k) { rows.push([k, sizeRevenue[k].count, sizeRevenue[k].value]); });
        downloadCsv("rs-enterprises-size-revenue.csv", rows);
      });
    }
    if (el("exportLogsCsvBtn")) {
      el("exportLogsCsvBtn").addEventListener("click", function () {
        var rows = [["Time", "Actor", "Action", "Detail"]];
        state.activityLogs.forEach(function (l) { rows.push([l.at, l.actor, l.action, l.detail]); });
        downloadCsv("rs-enterprises-audit-logs.csv", rows);
      });
    }
    if (el("printPdfReportBtn")) el("printPdfReportBtn").addEventListener("click", function () { window.print(); });

    // Security & Staff
    if (el("changePasswordForm")) {
      el("changePasswordForm").addEventListener("submit", async function (e) {
        e.preventDefault();
        var np = el("newAdminPwInput").value.trim();
        var st = el("pwChangeStatus");
        if (state.backendType === "local" || !state.token) {
          st.textContent = "Server password updates require an active Hostinger PHP login.";
          return;
        }
        var d = await apiPost({ action: "update_password", newPassword: np });
        st.textContent = d.ok ? "Owner password hash updated cleanly." : (d.error || "Failed to update password.");
        if (d.ok) el("newAdminPwInput").value = "";
      });
    }
    if (el("staffResetFormBtn")) {
      el("staffResetFormBtn").addEventListener("click", function () {
        if (el("staffForm")) el("staffForm").reset();
        if (el("stfActive")) el("stfActive").checked = true;
        if (el("staffFormStatus")) el("staffFormStatus").textContent = "";
      });
    }
    if (el("staffForm")) {
      el("staffForm").addEventListener("submit", async function (e) {
        e.preventDefault();
        var st = el("staffFormStatus");
        var d = await apiPost({
          action: "save_staff",
          username: el("stfUsername").value.trim(),
          fullName: el("stfFullName").value.trim(),
          role: el("stfRole").value,
          password: el("stfPassword").value.trim(),
          active: el("stfActive").checked
        });
        st.textContent = d.ok ? "Staff member saved." : (d.error || "Failed to save staff.");
        if (d.ok) {
          state.staff = d.staff || [];
          el("staffForm").reset();
          el("stfActive").checked = true;
          renderSecurity();
        }
      });
    }

    // Settings & Email
    if (el("adminBusinessForm")) {
      el("adminBusinessForm").addEventListener("submit", function (e) {
        e.preventDefault();
        var b = window.RS_CONFIG.business;
        b.name = el("bizNameInput").value.trim();
        b.owner = el("bizOwnerInput").value.trim();
        b.tagline = el("bizTaglineInput").value.trim();
        b.email = el("bizEmailInput").value.trim();
        b.phonePrimary = el("bizPhone1Input").value.trim();
        b.phonePrimaryRaw = b.phonePrimary.replace(/\D/g, "");
        b.whatsappNumberIntl = el("bizWhatsappIntlInput").value.trim() || normalizeWaPhone(b.phonePrimary);
        b.phoneSecondary = el("bizPhone2Input").value.trim();
        b.hours.monSat = el("bizHoursMonSat").value.trim();
        b.hours.sunday = el("bizHoursSun").value.trim();
        b.addressPrimary = el("bizAddressInput").value.trim();
        saveConfigOverrides(true);
      });
    }
    if (el("emailSettingsForm")) {
      el("emailSettingsForm").addEventListener("submit", async function (e) {
        e.preventDefault();
        var st = el("emailSettingsStatus");
        var d = await apiPost({
          action: "save_email_settings",
          enabled: el("emEnabled").checked,
          recipient_email: el("emRecipient").value.trim(),
          from_email: el("emFromEmail").value.trim(),
          from_name: el("emFromName").value.trim()
        });
        st.textContent = d.ok ? "Email settings saved." : (d.error || "Failed to save email settings.");
        if (d.ok && d.emailSettings) state.emailSettings = d.emailSettings;
      });
    }
    if (el("testEmailBtn")) {
      el("testEmailBtn").addEventListener("click", async function () {
        var st = el("emailSettingsStatus");
        st.textContent = "Sending test email...";
        var d = await apiPost({ action: "test_email" });
        st.textContent = d.ok ? "Test email sent! Check inbox/spam." : ("Test result: " + (d.message || d.error || "mail() unavailable"));
      });
    }
    if (el("razorpaySettingsForm")) {
      el("razorpaySettingsForm").addEventListener("submit", async function (e) {
        e.preventDefault();
        var st = el("rzpSettingsStatus");
        var d = await apiPost({
          action: "save_razorpay_settings",
          enabled: el("rzpEnabled").checked,
          key_id: el("rzpKeyId").value.trim(),
          key_secret: el("rzpKeySecret").value.trim()
        });
        if (d.ok) {
          state.razorpaySettings = d.razorpaySettings;
          el("rzpKeySecret").value = "";
          st.textContent = "Razorpay settings saved.";
          showToast("Razorpay settings saved");
        } else {
          st.textContent = d.error || "Failed to save Razorpay settings.";
        }
      });
    }

    if (el("exportBackupBtn")) {
      el("exportBackupBtn").addEventListener("click", function () {
        var blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), config: window.RS_CONFIG, orders: state.orders, b2bQuotes: state.b2bQuotes, designs: state.designs }, null, 2)], { type: "application/json" });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = "rs-enterprises-backup.json";
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      });
    }
    if (el("importBackupInput")) {
      el("importBackupInput").addEventListener("change", function (e) {
        var file = e.target.files && e.target.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          try {
            var data = JSON.parse(reader.result);
            if (data.config) Object.assign(window.RS_CONFIG, data.config);
            if (Array.isArray(data.orders)) saveLocalList("rs_enterprises_enquiries", data.orders);
            saveConfigOverrides(true);
            syncFromServer().then(renderAll);
            showToast("Backup restored");
          } catch (err) {
            showToast("Invalid backup JSON");
          }
        };
        reader.readAsText(file);
      });
    }
    if (el("resetOverridesBtn")) {
      el("resetOverridesBtn").addEventListener("click", function () {
        window.localStorage.removeItem(OVERRIDE_KEY);
        window.location.reload();
      });
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    bindUi();
    var existing = getSessionToken();
    if (existing && isHttp()) {
      window.fetch("api/orders.php?token=" + encodeURIComponent(existing), { headers: { Authorization: "Bearer " + existing } })
        .then(function (r) {
          if (r.ok) {
            state.token = existing;
            try {
              var u = window.sessionStorage.getItem(USER_KEY);
              if (u) state.user = JSON.parse(u);
            } catch (e) {}
            unlockWorkspace("php");
          }
        })
        .catch(function () {});
    }
  });
})();
