/**
 * ============================================================================
 * R.S ENTERPRISES — HOSTINGER BACKEND & STORAGE ADAPTER
 * ============================================================================
 * Connects directly to Hostinger PHP (api/orders.php & api/designs.php)
 * backed by Hostinger MySQL (with automatic JSON fallback) and local browser
 * persistence when previewed offline.
 * ============================================================================
 */

window.RS_API = (function () {
  var LOCAL_ORDERS_KEY = "rs_enterprises_enquiries";
  var LOCAL_DESIGNS_KEY = "rs_enterprises_saved_designs";
  var LOCAL_DRAFT_KEY = "rs_enterprises_studio_draft";
  var LOCAL_B2B_KEY = "rs_enterprises_b2b_quotes";
  var LOCAL_ACTIVITY_KEY = "rs_enterprises_activity_log";

  function isHttp() {
    var p = (window.location && window.location.protocol) || "";
    return typeof window.fetch === "function" && (p === "http:" || p === "https:");
  }

  function readLocal(key, fallback) {
    try {
      var raw = window.localStorage && window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeLocal(key, val) {
    try {
      if (window.localStorage) {
        window.localStorage.setItem(key, JSON.stringify(val));
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  function logActivity(action, detail) {
    var logs = readLocal(LOCAL_ACTIVITY_KEY, []);
    if (!Array.isArray(logs)) logs = [];
    logs.unshift({
      at: new Date().toISOString(),
      action: action,
      detail: detail
    });
    writeLocal(LOCAL_ACTIVITY_KEY, logs.slice(0, 120));
  }

  function getActivityLogs() {
    return readLocal(LOCAL_ACTIVITY_KEY, []);
  }

  function saveOrderLocally(record) {
    var list = readLocal(LOCAL_ORDERS_KEY, []);
    if (!Array.isArray(list)) list = [];
    var entry = Object.assign(
      {
        id: record.id || "RS-" + Date.now().toString(36).toUpperCase(),
        createdAt: new Date().toISOString(),
        status: record.status || "New Enquiry",
        approvalStatus: record.approvalStatus || "Pending",
        paymentStatus: record.paymentStatus || "Unpaid"
      },
      record
    );
    list.unshift(entry);
    var ok = writeLocal(LOCAL_ORDERS_KEY, list.slice(0, 100));
    if (!ok) {
      for (var i = 1; i < list.length; i++) {
        delete list[i].stampImage;
      }
      writeLocal(LOCAL_ORDERS_KEY, list.slice(0, 30));
    }
    logActivity("Order Created", (entry.type || "Stamp Order") + " — " + (entry.name || "Customer"));
    return entry;
  }

  function saveB2BQuoteLocally(record) {
    var list = readLocal(LOCAL_B2B_KEY, []);
    if (!Array.isArray(list)) list = [];
    var entry = Object.assign(
      {
        id: record.id || "QT-" + Date.now().toString(36).toUpperCase(),
        createdAt: new Date().toISOString(),
        leadStatus: "New Lead"
      },
      record
    );
    list.unshift(entry);
    writeLocal(LOCAL_B2B_KEY, list.slice(0, 100));
    logActivity("B2B Quote", (entry.company || "Company") + " — " + entry.id);

    if (isHttp()) {
      window
        .fetch("api/orders.php", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(Object.assign({ action: "create_b2b" }, entry))
        })
        .catch(function () {});
    }

    return entry;
  }

  function submitOrder(payload) {
    var localEntry = saveOrderLocally(payload);
    if (!isHttp()) {
      return Promise.resolve({ ok: false, localOnly: true, order: localEntry });
    }

    var body = JSON.stringify(Object.assign({ action: "create_order" }, localEntry));
    return window
      .fetch("api/orders.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: body
      })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .catch(function () {
        return { ok: false, localOnly: true, order: localEntry };
      });
  }

  function saveDesignRecord(designObj) {
    var list = readLocal(LOCAL_DESIGNS_KEY, []);
    if (!Array.isArray(list)) list = [];
    var id = designObj.designRef || "DES-" + Date.now().toString(36).toUpperCase();
    var rec = Object.assign({}, designObj, {
      designRef: id,
      updatedAt: new Date().toISOString()
    });
    var idx = list.findIndex(function (d) {
      return d.designRef === id;
    });
    if (idx >= 0) list[idx] = rec;
    else list.unshift(rec);
    writeLocal(LOCAL_DESIGNS_KEY, list.slice(0, 40));
    logActivity("Design Saved", id);

    if (isHttp()) {
      window
        .fetch("api/designs.php", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "save_design", design: rec })
        })
        .catch(function () {});
    }
    return rec;
  }

  function loadSavedDesigns() {
    return readLocal(LOCAL_DESIGNS_KEY, []);
  }

  function getDesignByRef(refId) {
    var local = loadSavedDesigns().find(function (d) {
      return d.designRef === refId;
    });
    if (local) return Promise.resolve(local);
    if (!isHttp()) return Promise.resolve(null);
    return window
      .fetch("api/designs.php?design=" + encodeURIComponent(refId))
      .then(function (r) {
        return r.ok ? r.json() : null;
      })
      .then(function (d) {
        return d && d.design ? d.design : null;
      })
      .catch(function () {
        return null;
      });
  }

  function saveDraft(draft) {
    writeLocal(LOCAL_DRAFT_KEY, draft);
  }

  function loadDraft() {
    return readLocal(LOCAL_DRAFT_KEY, null);
  }

  function applyConfigPatch(parsed) {
    if (!parsed || typeof parsed !== "object" || !window.RS_CONFIG) return false;
    var changed = false;
    Object.keys(parsed).forEach(function (key) {
      if (key === "business" && parsed.business && typeof parsed.business === "object") {
        window.RS_CONFIG.business = Object.assign({}, window.RS_CONFIG.business, parsed.business);
        changed = true;
      } else if (key === "homepage" && parsed.homepage && typeof parsed.homepage === "object") {
        window.RS_CONFIG.homepage = Object.assign({}, window.RS_CONFIG.homepage, parsed.homepage);
        changed = true;
      } else if (parsed[key] !== undefined) {
        window.RS_CONFIG[key] = parsed[key];
        changed = true;
      }
    });
    if (changed) {
      writeLocal("rs_enterprises_config_override", parsed);
    }
    return changed;
  }

  function fetchSiteConfig() {
    if (!isHttp()) return Promise.resolve(false);
    return window
      .fetch("api/site-config.php", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (d && d.ok && d.config && Object.keys(d.config).length) {
          return applyConfigPatch(d.config);
        }
        return false;
      })
      .catch(function () { return false; });
  }

  function getRazorpayConfig() {
    if (!isHttp()) return Promise.resolve({ ok: false, enabled: false, keyId: "" });
    return window
      .fetch("api/razorpay.php", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : { ok: false, enabled: false }; })
      .catch(function () { return { ok: false, enabled: false }; });
  }

  function createRazorpayOrder(orderId, amountInr) {
    return window
      .fetch("api/razorpay.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create_razorpay_order", orderId: orderId, amountInr: amountInr })
      })
      .then(function (r) { return r.json(); });
  }

  function verifyRazorpayPayment(payload) {
    return window
      .fetch("api/razorpay.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.assign({ action: "verify_payment" }, payload))
      })
      .then(function (r) { return r.json(); });
  }

  return {
    readLocal: readLocal,
    writeLocal: writeLocal,
    logActivity: logActivity,
    getActivityLogs: getActivityLogs,
    saveOrderLocally: saveOrderLocally,
    saveB2BQuoteLocally: saveB2BQuoteLocally,
    submitOrder: submitOrder,
    saveDesignRecord: saveDesignRecord,
    loadSavedDesigns: loadSavedDesigns,
    getDesignByRef: getDesignByRef,
    saveDraft: saveDraft,
    loadDraft: loadDraft,
    applyConfigPatch: applyConfigPatch,
    fetchSiteConfig: fetchSiteConfig,
    getRazorpayConfig: getRazorpayConfig,
    createRazorpayOrder: createRazorpayOrder,
    verifyRazorpayPayment: verifyRazorpayPayment
  };
})();
