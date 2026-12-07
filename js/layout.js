/**
 * ============================================================================
 * R.S ENTERPRISES — SHARED HEADER, MEGA MENU, MONOGRAM LOGO & FOOTER
 * ============================================================================
 */

window.RS_UTILS = (function () {
  function cfg() {
    return window.RS_CONFIG;
  }

  function formatMRP(amount) {
    if (amount === null || amount === undefined || amount === "") {
      return "Ask for price";
    }
    return cfg().priceLabel + " " + cfg().currency + amount;
  }

  function formatMoney(amount) {
    if (amount === null || amount === undefined || amount === "") {
      return "Ask for price";
    }
    return cfg().currency + amount;
  }

  function buildWhatsAppUrl(message) {
    var phone = cfg().business.whatsappNumberIntl;
    return "https://wa.me/" + phone + "?text=" + encodeURIComponent(message);
  }

  function buildMailtoUrl(subject, body) {
    return (
      "mailto:" +
      encodeURIComponent(cfg().business.email) +
      "?subject=" +
      encodeURIComponent(subject) +
      "&body=" +
      encodeURIComponent(body)
    );
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getBrandMarkSvg(isDarkBg) {
    var fill = isDarkBg ? "#38BDF8" : "#0072B5";
    return (
      '<svg width="38" height="46" viewBox="0 0 42 50" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<ellipse cx="30" cy="9.5" rx="7.8" ry="3.8" transform="rotate(-14 30 9.5)" fill="' + fill + '"/>' +
      '<ellipse cx="18.5" cy="13.2" rx="5.5" ry="3.0" transform="rotate(-28 18.5 13.2)" fill="' + fill + '"/>' +
      '<ellipse cx="11.5" cy="18.8" rx="4.2" ry="2.4" transform="rotate(-44 11.5 18.8)" fill="' + fill + '"/>' +
      '<ellipse cx="8.0" cy="25.4" rx="3.3" ry="2.0" transform="rotate(-60 8.0 25.4)" fill="' + fill + '"/>' +
      '<ellipse cx="7.4" cy="32.0" rx="2.7" ry="1.7" transform="rotate(-74 7.4 32.0)" fill="' + fill + '"/>' +
      '<ellipse cx="9.6" cy="37.8" rx="2.2" ry="1.4" transform="rotate(-42 9.6 37.8)" fill="' + fill + '"/>' +
      '<ellipse cx="13.8" cy="42.0" rx="1.8" ry="1.2" transform="rotate(-18 13.8 42.0)" fill="' + fill + '"/>' +
      '<ellipse cx="18.8" cy="44.7" rx="1.4" ry="1.0" transform="rotate(-6 18.8 44.7)" fill="' + fill + '"/>' +
      '<circle cx="23.6" cy="46.2" r="1.15" fill="' + fill + '"/>' +
      '<circle cx="27.8" cy="47.0" r="0.95" fill="' + fill + '"/>' +
      '<circle cx="31.5" cy="47.4" r="0.75" fill="' + fill + '"/>' +
      "</svg>"
    );
  }

  function getCurrentPageFile() {
    var path = window.location.pathname || "";
    var file = path.split("/").pop();
    if (!file || file === "") return "index.html";
    return file;
  }

  function renderInkSwatchesHTML() {
    return (
      '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">' +
      cfg().inkColors
        .map(function (c) {
          return (
            '<span class="badge badge-navy" style="gap:7px;padding:5px 11px;">' +
            '<span style="width:12px;height:12px;border-radius:50%;background:' +
            c.hex +
            ';display:inline-block;border:1px solid rgba(0,0,0,0.2);"></span>' +
            escapeHtml(c.name) +
            "</span>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function saveEnquiryRecord(record) {
    if (window.RS_API) {
      return window.RS_API.saveOrderLocally(record);
    }
    return null;
  }

  function submitOrderToServer(payload) {
    if (window.RS_API) {
      return window.RS_API.submitOrder(payload);
    }
    return Promise.resolve({ ok: false, localOnly: true });
  }

  function injectHeaderAndFooter() {
    var b = cfg().business;
    var current = getCurrentPageFile();

    var megaItems = [
      { title: "Pre-Ink Stamps", desc: "Taiyo Sun Stamper Japan (15 sizes)", href: "products.html?cat=Custom+Pre-Ink+Stamps" },
      { title: "Rubber Stamps", desc: "Custom office, school & handle stamps", href: "products.html?cat=Rubber+Stamps" },
      { title: "Ready-Made Stamps", desc: "Office Copy (₹190), Cash Paid, Duplicate", href: "products.html#ready-made" },
      { title: "Pocket Stamps", desc: "Portable 21x63mm pre-ink (₹430)", href: "creator.html?size=Pocket" },
      { title: "Pharma & Coding Products", desc: "Brass Dies, Rubber Stereos, Blister Mats", href: "pharma-b2b.html" },
      { title: "Industrial Consumables", desc: "Inks, Ink Reducer, Roller Cleaner, Tapes", href: "pharma-b2b.html#consumables" },
      { title: "Stamp Refilling", desc: "In-shop refill from ₹50 in 5 ink colours", href: "refilling.html" },
      { title: "View All Products", desc: "Search & compare complete catalogue", href: "products.html" }
    ];

    var headerHost = document.getElementById("site-header-mount");
    if (headerHost) {
      var hp = cfg().homepage || {};
      var promoHtml = hp.promoEnabled && current !== "admin.html"
        ? '<div style="background:var(--royal);color:#fff;font-size:12.5px;padding:7px 16px;text-align:center;font-weight:600;">' +
          (hp.promoBadge ? '<span style="background:rgba(255,255,255,0.2);padding:2px 8px;border-radius:999px;margin-right:8px;font-size:11px;">' + escapeHtml(hp.promoBadge) + '</span>' : '') +
          '<span>' + escapeHtml(hp.promoText || '') + '</span>' +
          (hp.promoLinkText ? ' <a href="' + escapeHtml(hp.promoLinkHref || 'creator.html') + '" style="color:#fff;text-decoration:underline;margin-left:8px;font-weight:700;">' + escapeHtml(hp.promoLinkText) + ' &rarr;</a>' : '') +
          '</div>'
        : '';
      var utilityItemsHtml =
        '<span class="utility-item">' +
        '  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>' +
        "  Opp. S P Office, Baddi-Brotiwala Rd, Baddi 174103" +
        "</span>" +
        '<span class="utility-sep" aria-hidden="true">&bull;</span>' +
        '<a class="utility-item" href="tel:' + b.phonePrimaryRaw + '">Call / WhatsApp: ' + b.phonePrimary + "</a>" +
        '<span class="utility-sep" aria-hidden="true">&bull;</span>' +
        '<a class="utility-item" href="tel:' + (b.phoneSecondaryRaw || "+919501868925") + '">Call: ' + b.phoneSecondary + "</a>" +
        '<span class="utility-sep" aria-hidden="true">&bull;</span>' +
        '<a class="utility-item" href="mailto:' + escapeHtml(b.email) + '">' + escapeHtml(b.email) + "</a>" +
        '<span class="utility-sep" aria-hidden="true">&bull;</span>';

      headerHost.innerHTML =
        '<a class="skip-link" href="#main-content">Skip to main content</a>' + promoHtml +
        '<div class="utility-bar">' +
        '  <div class="utility-marquee-track">' +
        '    <div class="utility-marquee-group">' + utilityItemsHtml + "</div>" +
        '    <div class="utility-marquee-group" aria-hidden="true">' + utilityItemsHtml + "</div>" +
        "  </div>" +
        "</div>" +
        '<header class="site-header">' +
        '  <div class="container header-inner">' +
        '    <a class="brand" href="index.html" aria-label="R.S.Enterprises Home">' +
        '      <div class="brand-monogram">' + getBrandMarkSvg(false) + "</div>" +
        '      <div class="brand-text">' +
        '        <strong class="rs-logo-wordmark">R.S.Enterprises</strong>' +
        '        <span class="rs-logo-tagline">(Solutions of Marking, Coding &amp; Printing)</span>' +
        "      </div>" +
        "    </a>" +
        '    <nav class="desktop-nav" aria-label="Main navigation">' +
        '      <a class="nav-link' + (current === "index.html" ? " active" : "") + '" href="index.html">Home</a>' +
        '      <div class="nav-dropdown-wrap">' +
        '        <button type="button" class="nav-dropdown-btn' + (current === "products.html" || current === "product.html" || current === "refilling.html" ? " active" : "") + '" id="productsMegaBtn" aria-expanded="false" aria-controls="productsMegaMenu">' +
        "          Products" +
        '          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>' +
        "        </button>" +
        '        <div class="mega-menu" id="productsMegaMenu" role="region" aria-label="Products Menu">' +
        '          <form class="mega-search-row" id="megaSearchForm">' +
        '            <label class="sr-only" for="megaSearchInput">Search products</label>' +
        '            <input class="input" id="megaSearchInput" type="search" placeholder="Search stamps, sizes, brass dies, inks..." />' +
        '            <button type="submit" class="btn btn-primary btn-sm">Search</button>' +
        "          </form>" +
        '          <div class="mega-grid">' +
        megaItems
          .map(function (m) {
            return (
              '<a class="mega-item" href="' + m.href + '">' +
              "  <div><strong>" + escapeHtml(m.title) + "</strong><span>" + escapeHtml(m.desc) + "</span></div>" +
              "</a>"
            );
          })
          .join("") +
        "          </div>" +
        "        </div>" +
        "      </div>" +
        '      <a class="nav-link' + (current === "creator.html" ? " active" : "") + '" href="creator.html">Stamp Creator</a>' +
        '      <a class="nav-link' + (current === "pharma-b2b.html" ? " active" : "") + '" href="pharma-b2b.html">Industrial Solutions</a>' +
        '      <a class="nav-link' + (current === "contact.html" ? " active" : "") + '" href="contact.html">Contact</a>' +
        "    </nav>" +
        '    <div class="header-actions">' +
        '      <a class="btn btn-primary btn-sm header-cta-desktop" href="creator.html">Design Your Stamp</a>' +
        '      <button type="button" class="menu-toggle" id="openMobileNavBtn" aria-label="Open menu" aria-expanded="false">' +
        '        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>' +
        "      </button>" +
        "    </div>" +
        "  </div>" +
        "</header>" +
        '<div class="mobile-drawer" id="mobileDrawer" aria-hidden="true">' +
        '  <div class="mobile-drawer-panel">' +
        '    <div class="mobile-drawer-head">' +
        "      <strong>" + escapeHtml(b.name) + "</strong>" +
        '      <button type="button" class="menu-toggle" id="closeMobileNavBtn" aria-label="Close menu">&times;</button>' +
        "    </div>" +
        '    <nav class="mobile-nav-list" aria-label="Mobile navigation">' +
        '      <a class="' + (current === "index.html" ? "active" : "") + '" href="index.html">Home<span>&rsaquo;</span></a>' +
        '      <a class="' + (current === "products.html" ? "active" : "") + '" href="products.html">Products Catalogue<span>&rsaquo;</span></a>' +
        '      <a class="' + (current === "creator.html" ? "active" : "") + '" href="creator.html">Stamp Creator<span>&rsaquo;</span></a>' +
        '      <a class="' + (current === "pharma-b2b.html" ? "active" : "") + '" href="pharma-b2b.html">Industrial Solutions<span>&rsaquo;</span></a>' +
        '      <a class="' + (current === "refilling.html" ? "active" : "") + '" href="refilling.html">Stamp Refilling<span>&rsaquo;</span></a>' +
        '      <a class="' + (current === "contact.html" ? "active" : "") + '" href="contact.html">Contact &amp; Map<span>&rsaquo;</span></a>' +
        "    </nav>" +
        '    <div class="mt-2" style="display:grid;gap:8px;">' +
        '      <a class="btn btn-primary" href="creator.html">Design Your Stamp</a>' +
        '      <a class="btn btn-whatsapp" target="_blank" rel="noopener" href="' +
        buildWhatsAppUrl("Hello R.S Enterprises, I would like to enquire about a stamp.") +
        '">WhatsApp: ' + b.phonePrimary + "</a>" +
        '      <a class="btn btn-outline" href="tel:' + b.phonePrimaryRaw + '">Call: ' + b.phonePrimary + "</a>" +
        '      <a class="btn btn-outline" href="tel:' + (b.phoneSecondaryRaw || "+919501868925") + '">Call: ' + b.phoneSecondary + "</a>" +
        "    </div>" +
        "  </div>" +
        "</div>";

      // Mega menu toggle + outside click + Escape
      var megaBtn = document.getElementById("productsMegaBtn");
      var megaMenu = document.getElementById("productsMegaMenu");
      if (megaBtn && megaMenu) {
        megaBtn.addEventListener("click", function (e) {
          e.stopPropagation();
          var open = megaMenu.classList.toggle("open");
          megaBtn.setAttribute("aria-expanded", open ? "true" : "false");
        });
        document.addEventListener("click", function (e) {
          if (!megaMenu.contains(e.target) && e.target !== megaBtn) {
            megaMenu.classList.remove("open");
            megaBtn.setAttribute("aria-expanded", "false");
          }
        });
        document.addEventListener("keydown", function (e) {
          if (e.key === "Escape") {
            megaMenu.classList.remove("open");
            megaBtn.setAttribute("aria-expanded", "false");
          }
        });
      }

      var megaSearchForm = document.getElementById("megaSearchForm");
      if (megaSearchForm) {
        megaSearchForm.addEventListener("submit", function (e) {
          e.preventDefault();
          var q = document.getElementById("megaSearchInput").value.trim();
          window.location.href = "products.html" + (q ? "?q=" + encodeURIComponent(q) : "");
        });
      }

      var openBtn = document.getElementById("openMobileNavBtn");
      var closeBtn = document.getElementById("closeMobileNavBtn");
      var drawer = document.getElementById("mobileDrawer");
      function openDrawer() {
        drawer.classList.add("open");
        drawer.setAttribute("aria-hidden", "false");
        openBtn.setAttribute("aria-expanded", "true");
      }
      function closeDrawer() {
        drawer.classList.remove("open");
        drawer.setAttribute("aria-hidden", "true");
        openBtn.setAttribute("aria-expanded", "false");
      }
      if (openBtn) openBtn.addEventListener("click", openDrawer);
      if (closeBtn) closeBtn.addEventListener("click", closeDrawer);
      if (drawer) {
        drawer.addEventListener("click", function (e) {
          if (e.target === drawer) closeDrawer();
        });
      }
    }

    var footerHost = document.getElementById("site-footer-mount");
    if (footerHost) {
      footerHost.innerHTML =
        '<footer class="site-footer">' +
        '  <div class="container">' +
        '    <div class="footer-grid">' +
        "      <div>" +
        '        <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">' +
        getBrandMarkSvg(true) +
        '          <div><h3 style="margin:0;color:#38BDF8;font-style:italic;font-weight:800;font-size:1.15rem;letter-spacing:-0.01em;">R.S.Enterprises</h3><span class="text-xs" style="color:#CBD5E1;">(Solutions of Marking, Coding &amp; Printing)</span></div>' +
        "        </div>" +
        '        <p>Owner: ' + escapeHtml(b.owner) + " &middot; " + escapeHtml(b.category) + "</p>" +
        "        <p>" + b.rating.stars + " / 5 from " + b.rating.reviewCount + ' Google Reviews &middot; &ldquo;' + escapeHtml(b.rating.summary) + "&rdquo;</p>" +
        "      </div>" +
        "      <div>" +
        "        <h4>Products &amp; Studio</h4>" +
        '        <ul class="footer-links">' +
        '          <li><a href="creator.html">Stamp Creator Studio</a></li>' +
        '          <li><a href="products.html">All Products &amp; Sizes</a></li>' +
        '          <li><a href="pharma-b2b.html">Pharma &amp; Industrial B2B</a></li>' +
        '          <li><a href="refilling.html">Stamp Refilling Service</a></li>' +
        "        </ul>" +
        "      </div>" +
        "      <div>" +
        "        <h4>Customer Resources</h4>" +
        '        <ul class="footer-links">' +
        '          <li><a href="how-it-works.html">How Ordering Works</a></li>' +
        '          <li><a href="reviews.html">Customer Reviews</a></li>' +
        '          <li><a href="faq.html">Frequently Asked Questions</a></li>' +
        '          <li><a href="contact.html">Contact &amp; Directions</a></li>' +
        '          <li><a href="admin.html">Admin Dashboard</a></li>' +
        "        </ul>" +
        "      </div>" +
        "      <div>" +
        "        <h4>Visit &amp; Contact</h4>" +
        "        <p>" + escapeHtml(b.addressPrimary) + "<br><span class='text-xs'>Maps: " + escapeHtml(b.addressMapsAlt) + " (" + escapeHtml(b.plusCode) + ")</span><br>" +
        '        <a href="' + b.googleMapsUrl + '" target="_blank" rel="noopener" style="color:#93C5FD;text-decoration:underline;">View on Google Maps</a></p>' +
        '        <p><a href="tel:' + b.phonePrimaryRaw + '">Call / WhatsApp: ' + b.phonePrimary + "</a><br>" +
        '        <a href="tel:' + (b.phoneSecondaryRaw || "+919501868925") + '">Call: ' + b.phoneSecondary + "</a><br>" +
        '        <a href="mailto:' + b.email + '">' + b.email + "</a></p>" +
        "        <p>" + escapeHtml(b.hours.monSat) + "<br>" + escapeHtml(b.hours.sunday) + "</p>" +
        "      </div>" +
        "    </div>" +
        '    <div class="footer-bottom">' +
        "      <span>&copy; " + new Date().getFullYear() + " " + escapeHtml(b.name) + ", Baddi, Himachal Pradesh. All M.R.P. prices in ₹ INR.</span>" +
        '      <span>Solutions of Marking, Coding &amp; Printing</span>' +
        "    </div>" +
        "  </div>" +
        "</footer>" +
        (current !== "creator.html" && current !== "admin.html"
          ? '<div class="mobile-sticky-bar">' +
            '  <a class="btn btn-primary" href="creator.html">Design Your Stamp</a>' +
            '  <a class="btn btn-whatsapp" target="_blank" rel="noopener" href="' +
            buildWhatsAppUrl("Hello R.S Enterprises, I would like to enquire about a stamp.") +
            '">WhatsApp</a>' +
            "</div>"
          : "");
    }
  }

  return {
    formatMRP: formatMRP,
    formatMoney: formatMoney,
    formatRefill: formatMoney,
    buildWhatsAppUrl: buildWhatsAppUrl,
    buildMailtoUrl: buildMailtoUrl,
    escapeHtml: escapeHtml,
    renderInkSwatchesHTML: renderInkSwatchesHTML,
    getBrandMarkSvg: getBrandMarkSvg,
    injectHeaderAndFooter: injectHeaderAndFooter,
    saveEnquiryRecord: saveEnquiryRecord,
    submitOrderToServer: submitOrderToServer
  };
})();

document.addEventListener("DOMContentLoaded", function () {
  window.RS_UTILS.injectHeaderAndFooter();
});
