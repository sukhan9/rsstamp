/**
 * ============================================================================
 * R.S ENTERPRISES — CANVAS-STYLE STAMP DESIGN STUDIO
 * ============================================================================
 *   - Supports multi-element drag & drop, resize/rotate handles, snap guides,
 *   - undo/redo, layers, 22 visual templates, Hindi/Punjabi Devanagari/Gurmukhi,
 *   - PNG/JPG/sanitised SVG logo upload with monochrome & background removal,
 *   - auto-warnings, PNG + exact-mm PDF + vector SVG export, saved drafts,
 *   - share links & structured WhatsApp + Backend order review.
 * ============================================================================
 */

window.RS_STAMP_STUDIO = (function () {
  var cfg = window.RS_CONFIG;
  var u = window.RS_UTILS;
  var api = window.RS_API;

  var FONTS = [
    { id: "Plus Jakarta Sans", label: "Plus Jakarta Sans", css: "'Plus Jakarta Sans', Arial, sans-serif" },
    { id: "Inter", label: "Inter Clean", css: "'Inter', Arial, sans-serif" },
    { id: "Merriweather", label: "Classic Serif", css: "'Merriweather', Georgia, serif" },
    { id: "Oswald", label: "Bold Condensed", css: "'Oswald', Arial Narrow, sans-serif" },
    { id: "Courier Prime", label: "Typewriter Mono", css: "'Courier Prime', monospace" },
    { id: "Roboto Slab", label: "Slab Stamp", css: "'Roboto Slab', serif" },
    { id: "Noto Sans Devanagari", label: "Hindi (Devanagari)", css: "'Noto Sans Devanagari', sans-serif" },
    { id: "Noto Sans Gurmukhi", label: "Punjabi (Gurmukhi)", css: "'Noto Sans Gurmukhi', sans-serif" }
  ];

  var SYMBOLS = ["★", "✔", "✦", "❖", "☎", "✉", "✚", "⚖", "●", "◆", "▶", "■"];

  var PX_PER_MM = 11.811; // ~300 DPI equivalent for crisp canvas & production PNG
  var LOGO_CACHE = {}; // id -> HTMLImageElement

  var doc = {
    designRef: "DES-" + Date.now().toString(36).toUpperCase().slice(-6),
    sizeId: "Type-A",
    kindId: "pre-ink",
    inkColorId: "blue",
    quantity: 1,
    borderStyle: "single",
    borderThickness: 2.5,
    marginMm: 2,
    innerRing: false,
    isDistributionTable: false,
    elements: []
  };

  var ui = {
    selectedId: null,
    showGuides: true,
    zoom: 1,
    snapX: false,
    snapY: false,
    dragMode: null, // move | resize | rotate
    dragStartX: 0,
    dragStartY: 0,
    dragOrig: null,
    history: [],
    historyIdx: -1
  };

  function getSize(id) {
    return cfg.stampSizes.find(function (s) { return s.id === (id || doc.sizeId); }) || cfg.stampSizes[0];
  }

  function getInk() {
    return cfg.inkColors.find(function (c) { return c.id === doc.inkColorId; }) || cfg.inkColors[0];
  }

  function getKind() {
    return cfg.stampKinds.find(function (k) { return k.id === doc.kindId; }) || cfg.stampKinds[0];
  }

  function getSelectedElement() {
    return doc.elements.find(function (el) { return el.id === ui.selectedId; }) || null;
  }

  function makeId(prefix) {
    return (prefix || "el") + "-" + Math.random().toString(36).slice(2, 8);
  }

  function pushHistory() {
    var snap = JSON.stringify(doc);
    if (ui.historyIdx >= 0 && ui.history[ui.historyIdx] === snap) return;
    ui.history = ui.history.slice(0, ui.historyIdx + 1);
    ui.history.push(snap);
    if (ui.history.length > 40) ui.history.shift();
    ui.historyIdx = ui.history.length - 1;
    if (api) api.saveDraft(doc);
  }

  function undo() {
    if (ui.historyIdx <= 0) return;
    ui.historyIdx -= 1;
    doc = JSON.parse(ui.history[ui.historyIdx]);
    ui.selectedId = doc.elements[0] ? doc.elements[0].id : null;
    syncAllUI();
    render();
  }

  function redo() {
    if (ui.historyIdx >= ui.history.length - 1) return;
    ui.historyIdx += 1;
    doc = JSON.parse(ui.history[ui.historyIdx]);
    ui.selectedId = doc.elements[0] ? doc.elements[0].id : null;
    syncAllUI();
    render();
  }

  function loadTemplate(tplId, skipPush) {
    var tpl = cfg.creatorTemplates.find(function (t) { return t.id === tplId; }) || cfg.creatorTemplates[0];
    if (!tpl) return;
    doc.sizeId = tpl.sizeId || "Type-A";
    doc.inkColorId = tpl.inkColor || "blue";
    doc.borderStyle = tpl.border === "none" ? "none" : tpl.border === "double" ? "double" : "single";
    doc.isDistributionTable = !!tpl.isDistributionTable;
    var sz = getSize();
    var isCircular = sz.shape === "round" || sz.shape === "oval";
    doc.innerRing = isCircular && (tpl.lines || []).length >= 2;
    doc.elements = [];

    var lines = (tpl.lines || []).filter(function (l) { return String(l).trim() !== ""; });
    if (lines.length === 0) lines = ["YOUR TEXT HERE"];

    if (isCircular && lines.length >= 2) {
      doc.elements.push({
        id: makeId("arc"),
        type: "curved-text",
        text: lines[0],
        arcPosition: "top",
        fontFamily: "Plus Jakarta Sans",
        fontSizePt: 11,
        bold: true,
        letterSpacing: 1,
        locked: false,
        visible: true
      });
      doc.elements.push({
        id: makeId("arc"),
        type: "curved-text",
        text: lines[lines.length - 1],
        arcPosition: "bottom",
        fontFamily: "Plus Jakarta Sans",
        fontSizePt: 10.5,
        bold: true,
        letterSpacing: 1,
        locked: false,
        visible: true
      });
      doc.elements.push({ id: makeId("sym"), type: "shape", shapeKind: "star", xMm: -(sz.widthMm * 0.34), yMm: 0, widthMm: 3.5, heightMm: 3.5, strokeWidth: 1, locked: false, visible: true });
      doc.elements.push({ id: makeId("sym"), type: "shape", shapeKind: "star", xMm: sz.widthMm * 0.34, yMm: 0, widthMm: 3.5, heightMm: 3.5, strokeWidth: 1, locked: false, visible: true });
      var mid = lines.slice(1, lines.length - 1);
      if (mid.length > 0) {
        doc.elements.push({
          id: makeId("txt"),
          type: "text",
          text: mid.join("\n"),
          xMm: 0,
          yMm: 0,
          fontFamily: "Inter",
          fontSizePt: 9.5,
          bold: true,
          italic: false,
          underline: false,
          align: "center",
          letterSpacing: 0.3,
          lineHeight: 1.25,
          rotation: 0,
          locked: false,
          visible: true
        });
      }
    } else if (!doc.isDistributionTable) {
      var usableH = Math.max(8, sz.heightMm - doc.marginMm * 2 - 2);
      var stepY = usableH / Math.max(1, lines.length);
      var startY = -usableH / 2 + stepY / 2;
      lines.forEach(function (ln, idx) {
        doc.elements.push({
          id: makeId("txt"),
          type: "text",
          text: ln,
          xMm: 0,
          yMm: Number((startY + idx * stepY).toFixed(2)),
          fontFamily: idx === 0 ? "Plus Jakarta Sans" : "Inter",
          fontSizePt: idx === 0 ? Math.min(13, Math.max(8, sz.heightMm * 0.32)) : Math.min(10, Math.max(7, sz.heightMm * 0.24)),
          bold: idx === 0 || !!tpl.bold,
          italic: false,
          underline: false,
          align: tpl.align || "center",
          letterSpacing: idx === 0 ? 0.6 : 0.2,
          lineHeight: 1.2,
          rotation: 0,
          locked: false,
          visible: true
        });
      });
    }

    ui.selectedId = doc.elements[0] ? doc.elements[0].id : null;
    if (!skipPush) pushHistory();
    syncAllUI();
    render();
  }

  function sanitizeSvg(svgText) {
    return svgText
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
      .replace(/<foreignObject[\s\S]*?>[\s\S]*?<\/foreignObject>/gi, "")
      .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]*)/gi, "")
      .replace(/javascript:/gi, "");
  }

  function getProcessedLogoCanvas(el, inkRgb) {
    var img = LOGO_CACHE[el.id];
    if (!img && el.dataUrl) {
      img = new Image();
      img.onload = function () { render(); };
      img.src = el.dataUrl;
      LOGO_CACHE[el.id] = img;
    }
    if (!img || !img.complete || !img.width) return null;

    var w = Math.max(32, Math.round(el.widthMm * PX_PER_MM));
    var h = Math.max(32, Math.round(el.heightMm * PX_PER_MM));
    var off = document.createElement("canvas");
    off.width = w;
    off.height = h;
    var octx = off.getContext("2d");

    if (el.cropMode === "circle") {
      octx.beginPath();
      octx.arc(w / 2, h / 2, Math.min(w, h) / 2, 0, Math.PI * 2);
      octx.clip();
    }

    var sx = 0, sy = 0, sw = img.width, sh = img.height;
    if (el.cropMode === "square" || el.cropMode === "circle") {
      var side = Math.min(img.width, img.height);
      sx = (img.width - side) / 2;
      sy = (img.height - side) / 2;
      sw = side;
      sh = side;
    }
    octx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);

    if (el.tintInk) {
      try {
        var imgData = octx.getImageData(0, 0, w, h);
        var d = imgData.data;
        var threshold = Number(el.bgThreshold || 220);
        var contrastFactor = Number(el.contrast || 120) / 100;
        for (var i = 0; i < d.length; i += 4) {
          if (d[i + 3] < 20) continue;
          var lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          if (lum > threshold) {
            d[i + 3] = 0;
          } else {
            var norm = Math.max(0, Math.min(1, (1 - lum / 255) * contrastFactor));
            d[i] = inkRgb[0];
            d[i + 1] = inkRgb[1];
            d[i + 2] = inkRgb[2];
            d[i + 3] = Math.round(d[i + 3] * Math.min(1, 0.2 + norm));
          }
        }
        octx.putImageData(imgData, 0, 0);
      } catch (err) {}
    }
    return off;
  }

  function ptToPx(pt) {
    // 1 pt = 0.352778 mm
    return pt * 0.352778 * PX_PER_MM;
  }

  function drawCurvedElement(ctx, el, sz, cx, cy, inkHex) {
    var text = String(el.text || "");
    if (!text) return;
    var fontObj = FONTS.find(function (f) { return f.id === el.fontFamily; }) || FONTS[0];
    var px = ptToPx(el.fontSizePt || 10);
    var weight = el.bold ? "700" : "500";
    var isTop = el.arcPosition !== "bottom";

    var outerRx = (sz.widthMm / 2 - doc.marginMm) * PX_PER_MM;
    var outerRy = (sz.heightMm / 2 - doc.marginMm) * PX_PER_MM;
    var rScale = doc.innerRing ? 0.78 : 0.85;
    var rx = outerRx * rScale;
    var ry = outerRy * rScale;

    var chars = text.split("");
    var tracking = Number(el.letterSpacing || 0.8) * 1.4;
    ctx.font = weight + " " + px + "px " + fontObj.css;

    function measureArc(fpx) {
      ctx.font = weight + " " + fpx + "px " + fontObj.css;
      var sum = 0;
      for (var i = 0; i < chars.length; i++) {
        sum += ctx.measureText(chars[i]).width + (i < chars.length - 1 ? tracking : 0);
      }
      return sum;
    }

    var maxArc = ((rx + ry) / 2) * 2.55;
    var totalPx = measureArc(px);
    while (totalPx > maxArc && px > ptToPx(5.5)) {
      px -= 0.8;
      totalPx = measureArc(px);
    }

    function stepAngle(t, pxDelta, dir) {
      var ds = Math.sqrt(Math.pow(rx * Math.sin(t), 2) + Math.pow(ry * Math.cos(t), 2)) || 1;
      return t + (dir * pxDelta) / ds;
    }

    var midT = isTop ? -Math.PI / 2 : Math.PI / 2;
    var dir = isTop ? 1 : -1;
    var t = midT;
    var halfSteps = Math.max(1, Math.round(totalPx / 2));
    var micro = totalPx / 2 / halfSteps;
    for (var s = 0; s < halfSteps; s++) t = stepAngle(t, micro, -dir);

    ctx.fillStyle = inkHex;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = weight + " " + px + "px " + fontObj.css;

    for (var c = 0; c < chars.length; c++) {
      var cw = ctx.measureText(chars[c]).width;
      t = stepAngle(t, cw / 2, dir);
      var x = cx + rx * Math.cos(t);
      var y = cy + ry * Math.sin(t);
      var ang = isTop ? Math.atan2(ry * Math.cos(t), -rx * Math.sin(t)) : Math.atan2(-ry * Math.cos(t), rx * Math.sin(t));
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.fillText(chars[c], 0, 0);
      ctx.restore();
      t = stepAngle(t, cw / 2 + tracking, dir);
    }
  }

  /**
   * Renders stamp artwork onto any target canvas cleanly.
   * forProduction = true suppresses guides and selection boxes.
   */
  function renderStampArtwork(targetCanvas, forProduction) {
    var ctx = targetCanvas.getContext("2d");
    var sz = getSize();
    var ink = getInk();

    var padPx = forProduction ? Math.round(2 * PX_PER_MM) : Math.round(9 * PX_PER_MM);
    var stampW = Math.round(sz.widthMm * PX_PER_MM);
    var stampH = Math.round(sz.heightMm * PX_PER_MM);

    targetCanvas.width = stampW + padPx * 2;
    targetCanvas.height = stampH + padPx * 2;

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, targetCanvas.width, targetCanvas.height);

    var x0 = padPx;
    var y0 = padPx;
    var cx = x0 + stampW / 2;
    var cy = y0 + stampH / 2;

    // Measurement rulers in Clean Editor mode
    if (!forProduction && ui.showGuides) {
      ctx.save();
      ctx.fillStyle = "#64748B";
      ctx.strokeStyle = "#CBD5E1";
      ctx.lineWidth = 1;
      ctx.font = "600 " + Math.round(2.4 * PX_PER_MM) + "px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(sz.widthMm + " mm", cx, y0 - 3.2 * PX_PER_MM);
      ctx.save();
      ctx.translate(x0 - 3.6 * PX_PER_MM, cy);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText(sz.heightMm + " mm", 0, 0);
      ctx.restore();
      ctx.restore();
    }

    function shapePath(insetPx) {
      ctx.beginPath();
      if (sz.shape === "round") {
        ctx.arc(cx, cy, Math.max(8, Math.min(stampW, stampH) / 2 - insetPx), 0, Math.PI * 2);
      } else if (sz.shape === "oval") {
        ctx.ellipse(cx, cy, Math.max(8, stampW / 2 - insetPx), Math.max(8, stampH / 2 - insetPx), 0, 0, Math.PI * 2);
      } else {
        ctx.roundRect(x0 + insetPx, y0 + insetPx, stampW - insetPx * 2, stampH - insetPx * 2, 4);
      }
    }

    // Outer Border
    ctx.save();
    ctx.strokeStyle = ink.hex;
    ctx.fillStyle = ink.hex;
    var bw = Number(doc.borderThickness || 2.5) * (PX_PER_MM / 6);

    if (doc.borderStyle === "dashed") {
      ctx.setLineDash([bw * 3, bw * 2]);
      ctx.lineWidth = bw;
      shapePath(bw);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (doc.borderStyle === "single") {
      ctx.lineWidth = bw;
      shapePath(bw);
      ctx.stroke();
    } else if (doc.borderStyle === "double") {
      ctx.lineWidth = bw;
      shapePath(bw);
      ctx.stroke();
      ctx.lineWidth = Math.max(1.2, bw * 0.52);
      shapePath(bw * 3.2);
      ctx.stroke();
    }

    // Inner circular/oval divider ring
    if (doc.innerRing && (sz.shape === "round" || sz.shape === "oval")) {
      ctx.lineWidth = Math.max(1.5, bw * 0.65);
      ctx.beginPath();
      var irx = (sz.widthMm / 2 - doc.marginMm) * PX_PER_MM * 0.56;
      var iry = (sz.heightMm / 2 - doc.marginMm) * PX_PER_MM * 0.56;
      if (sz.shape === "round") ctx.arc(cx, cy, Math.min(irx, iry), 0, Math.PI * 2);
      else ctx.ellipse(cx, cy, irx, iry, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Safe boundary guide
    if (!forProduction && ui.showGuides) {
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = "rgba(21, 94, 239, 0.35)";
      ctx.lineWidth = 1.2;
      shapePath(doc.marginMm * PX_PER_MM);
      ctx.stroke();
      ctx.restore();
    }

    // Clip artwork inside outer stamp shape
    ctx.save();
    shapePath(bw);
    ctx.clip();

    if (doc.isDistributionTable) {
      var headers = ["Distribution", "Action", "Date", "Initials", "Remarks"];
      var rows = ["General Manager", "Personal Manager", "Site Manager", "Procurement Manager", "Production Manager", "Accountant", "Storekeeper"];
      var tx = x0 + doc.marginMm * PX_PER_MM;
      var ty = y0 + doc.marginMm * PX_PER_MM;
      var tw = stampW - doc.marginMm * 2 * PX_PER_MM;
      var th = stampH - doc.marginMm * 2 * PX_PER_MM;
      var cols = [tw * 0.34, tw * 0.16, tw * 0.16, tw * 0.16, tw * 0.18];
      var rowH = th / (rows.length + 1);
      ctx.lineWidth = 1.6;
      ctx.strokeRect(tx, ty, tw, th);
      var cxLine = tx;
      for (var c = 0; c < cols.length - 1; c++) {
        cxLine += cols[c];
        ctx.beginPath(); ctx.moveTo(cxLine, ty); ctx.lineTo(cxLine, ty + th); ctx.stroke();
      }
      for (var r = 0; r <= rows.length; r++) {
        var ryPos = ty + r * rowH;
        if (r > 0) { ctx.beginPath(); ctx.moveTo(tx, ryPos); ctx.lineTo(tx + tw, ryPos); ctx.stroke(); }
        ctx.textBaseline = "middle";
        if (r === 0) {
          ctx.font = "700 " + ptToPx(8.5) + "px Inter, sans-serif";
          ctx.textAlign = "center";
          var hx = tx;
          for (var h = 0; h < headers.length; h++) {
            ctx.fillText(headers[h], hx + cols[h] / 2, ryPos + rowH / 2, cols[h] - 6);
            hx += cols[h];
          }
        } else {
          ctx.font = "600 " + ptToPx(8) + "px Inter, sans-serif";
          ctx.textAlign = "left";
          ctx.fillText(rows[r - 1], tx + 8, ryPos + rowH / 2, cols[0] - 12);
        }
      }
    }

    // Draw all elements
    doc.elements.forEach(function (el) {
      if (el.visible === false) return;
      if (el.type === "curved-text") {
        drawCurvedElement(ctx, el, sz, cx, cy, ink.hex);
        return;
      }

      var ex = cx + (el.xMm || 0) * PX_PER_MM;
      var ey = cy + (el.yMm || 0) * PX_PER_MM;
      ctx.save();
      ctx.translate(ex, ey);
      ctx.rotate(((el.rotation || 0) * Math.PI) / 180);

      if (el.type === "text") {
        var fObj = FONTS.find(function (f) { return f.id === el.fontFamily; }) || FONTS[0];
        var fpx = ptToPx(el.fontSizePt || 10);
        var styleStr = (el.italic ? "italic " : "") + (el.bold ? "700 " : "500 ") + fpx + "px " + fObj.css;
        ctx.font = styleStr;
        ctx.fillStyle = ink.hex;
        ctx.textAlign = el.align || "center";
        ctx.textBaseline = "middle";

        var lines = String(el.text || "").split("\n");
        var lh = fpx * (el.lineHeight || 1.2);
        var startY = -((lines.length - 1) * lh) / 2;
        var maxW = 0;

        lines.forEach(function (ln, li) {
          var ly = startY + li * lh;
          // Letter spacing support
          if (el.letterSpacing && Math.abs(el.letterSpacing) > 0.05 && ctx.letterSpacing !== undefined) {
            ctx.letterSpacing = el.letterSpacing + "px";
          }
          ctx.fillText(ln, 0, ly);
          var w = ctx.measureText(ln).width;
          if (w > maxW) maxW = w;
          if (el.underline) {
            ctx.lineWidth = Math.max(1.2, fpx * 0.07);
            ctx.beginPath();
            var ux = el.align === "left" ? 0 : el.align === "right" ? -w : -w / 2;
            ctx.moveTo(ux, ly + fpx * 0.55);
            ctx.lineTo(ux + w, ly + fpx * 0.55);
            ctx.stroke();
          }
        });
        el._boxW = Math.max(24, maxW + 12);
        el._boxH = Math.max(18, lines.length * lh + 8);
      } else if (el.type === "logo") {
        var logoCanvas = getProcessedLogoCanvas(el, ink.rgb);
        var lw = el.widthMm * PX_PER_MM;
        var lh2 = el.heightMm * PX_PER_MM;
        if (logoCanvas) {
          ctx.drawImage(logoCanvas, -lw / 2, -lh2 / 2, lw, lh2);
        }
        el._boxW = lw;
        el._boxH = lh2;
      } else if (el.type === "shape") {
        ctx.strokeStyle = ink.hex;
        ctx.fillStyle = ink.hex;
        var sw = (el.widthMm || 10) * PX_PER_MM;
        var sh = (el.heightMm || 4) * PX_PER_MM;
        ctx.lineWidth = (el.strokeWidth || 1.5) * (PX_PER_MM / 6);
        if (el.shapeKind === "line") {
          ctx.beginPath(); ctx.moveTo(-sw / 2, 0); ctx.lineTo(sw / 2, 0); ctx.stroke();
        } else if (el.shapeKind === "rect") {
          ctx.strokeRect(-sw / 2, -sh / 2, sw, sh);
        } else if (el.shapeKind === "circle") {
          ctx.beginPath(); ctx.arc(0, 0, Math.min(sw, sh) / 2, 0, Math.PI * 2); ctx.stroke();
        } else if (el.shapeKind === "star") {
          ctx.font = "700 " + Math.max(12, sh) + "px sans-serif";
          ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.fillText(el.glyph || "★", 0, 0);
        }
        el._boxW = sw;
        el._boxH = Math.max(14, sh);
      }
      ctx.restore();
    });

    ctx.restore(); // end clip

    // Selection bounding box & snap guides in editor
    if (!forProduction && ui.showGuides) {
      if (ui.snapX) {
        ctx.save();
        ctx.strokeStyle = "#155EEF";
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(cx, y0); ctx.lineTo(cx, y0 + stampH); ctx.stroke();
        ctx.restore();
      }
      if (ui.snapY) {
        ctx.save();
        ctx.strokeStyle = "#155EEF";
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(x0, cy); ctx.lineTo(x0 + stampW, cy); ctx.stroke();
        ctx.restore();
      }

      var sel = getSelectedElement();
      if (sel && sel.type !== "curved-text") {
        var sx = cx + (sel.xMm || 0) * PX_PER_MM;
        var sy = cy + (sel.yMm || 0) * PX_PER_MM;
        var bwSel = sel._boxW || 60;
        var bhSel = sel._boxH || 24;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(((sel.rotation || 0) * Math.PI) / 180);
        ctx.strokeStyle = "#155EEF";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 3]);
        ctx.strokeRect(-bwSel / 2, -bhSel / 2, bwSel, bhSel);
        ctx.setLineDash([]);
        // Corner resize handle
        ctx.fillStyle = "#155EEF";
        ctx.fillRect(bwSel / 2 - 7, bhSel / 2 - 7, 14, 14);
        ctx.restore();
      }
    }

    ctx.restore();
  }

  function render() {
    var canvas = document.getElementById("studioCanvas");
    if (!canvas) return;
    renderStampArtwork(canvas, false);
    canvas.style.transform = ui.zoom !== 1 ? "scale(" + ui.zoom + ")" : "";
    checkDesignWarnings();
  }

  function checkDesignWarnings() {
    var stack = document.getElementById("studioWarningsStack");
    if (!stack) return;
    var sz = getSize();
    var warnings = [];
    var recommendLarger = false;

    var textCount = 0;
    doc.elements.forEach(function (el) {
      if (el.visible === false) return;
      if (el.type === "text") {
        textCount += String(el.text || "").split("\n").length;
        if ((el.fontSizePt || 10) < 6.5) {
          warnings.push("Text \"" + String(el.text).slice(0, 18) + "\" is under 6.5 pt and may appear faint on ink pads.");
        }
        var halfW = ((el._boxW || 0) / PX_PER_MM) / 2;
        var halfH = ((el._boxH || 0) / PX_PER_MM) / 2;
        if (Math.abs(el.xMm || 0) + halfW > sz.widthMm / 2 - doc.marginMm + 0.5 || Math.abs(el.yMm || 0) + halfH > sz.heightMm / 2 - doc.marginMm + 0.5) {
          warnings.push("Text extends close to or outside the " + doc.marginMm + "mm safe printable boundary.");
          recommendLarger = true;
        }
      } else if (el.type === "logo") {
        if ((el.origW && el.origW < 180) || (el.origH && el.origH < 180)) {
          warnings.push("Uploaded logo has low pixel resolution (" + el.origW + "×" + el.origH + "px). High-contrast vector/300px+ PNG recommended.");
        }
      }
    });

    if (sz.maxLines && textCount > sz.maxLines) {
      warnings.push("This stamp size (" + sz.dimensions + ") is recommended for up to " + sz.maxLines + " lines.");
      recommendLarger = true;
    }

    var recSize = null;
    if (recommendLarger) {
      recSize = cfg.stampSizes.find(function (s) {
        return s.id !== sz.id && s.widthMm >= sz.widthMm && s.heightMm >= sz.heightMm && s.shape === sz.shape;
      }) || cfg.stampSizes.find(function (s) { return s.id === "Type-X"; });
    }

    stack.innerHTML = warnings
      .map(function (w) {
        return '<div class="alert-warn">' + u.escapeHtml(w) + "</div>";
      })
      .join("") +
      (recSize
        ? '<div class="alert-info" style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;"><span>Recommended larger size: <strong>' +
          u.escapeHtml(recSize.sizeName + " (" + recSize.dimensions + ") — " + u.formatMRP(recSize.mrp)) +
          '</strong></span><button type="button" class="btn btn-primary btn-sm" id="switchRecSizeBtn">Switch to ' +
          u.escapeHtml(recSize.typeName) +
          "</button></div>"
        : "");

    var swBtn = document.getElementById("switchRecSizeBtn");
    if (swBtn && recSize) {
      swBtn.addEventListener("click", function () {
        doc.sizeId = recSize.id;
        pushHistory();
        syncAllUI();
        render();
      });
    }
  }

  function renderInspector() {
    var box = document.getElementById("elementInspectorContent");
    if (!box) return;
    var el = getSelectedElement();
    if (!el) {
      box.innerHTML = '<span class="text-xs text-muted">Click an element on the canvas or in Layers to edit.</span>';
      return;
    }

    var commonBtns =
      '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">' +
      '  <button type="button" class="btn btn-outline btn-sm" id="insCenterBtn">Snap Centre</button>' +
      '  <button type="button" class="btn btn-outline btn-sm" id="insDupBtn">Duplicate</button>' +
      '  <button type="button" class="btn btn-outline btn-sm" id="insLockBtn">' + (el.locked ? "Unlock" : "Lock") + "</button>" +
      '  <button type="button" class="btn btn-outline btn-sm" id="insFwdBtn">Forward</button>' +
      '  <button type="button" class="btn btn-outline btn-sm" id="insBackBtn">Back</button>' +
      '  <button type="button" class="btn btn-red btn-sm" id="insDelBtn">Delete</button>' +
      "</div>";

    if (el.type === "text" || el.type === "curved-text") {
      box.innerHTML =
        '<div class="form-grid" style="gap:8px;">' +
        '  <div class="field"><label>Text</label><textarea class="textarea" id="insTextVal" style="min-height:56px;">' + u.escapeHtml(el.text) + "</textarea></div>" +
        '  <div class="form-grid form-grid-2" style="gap:8px;">' +
        '    <div class="field"><label>Font</label><select class="select" id="insFontSel">' +
        FONTS.map(function (f) { return '<option value="' + f.id + '"' + (el.fontFamily === f.id ? " selected" : "") + ">" + u.escapeHtml(f.label) + "</option>"; }).join("") +
        "    </select></div>" +
        '    <div class="field"><label>Size (pt)</label><input class="input" id="insFontSize" type="number" step="0.5" min="5" max="36" value="' + (el.fontSizePt || 10) + '" /></div>' +
        "  </div>" +
        '  <div style="display:flex;gap:6px;flex-wrap:wrap;">' +
        '    <button type="button" class="pill-btn' + (el.bold ? " active" : "") + '" id="insBoldBtn">Bold</button>' +
        (el.type === "text"
          ? '<button type="button" class="pill-btn' + (el.italic ? " active" : "") + '" id="insItalicBtn">Italic</button>' +
            '<button type="button" class="pill-btn' + (el.underline ? " active" : "") + '" id="insUnderBtn">Underline</button>' +
            '<button type="button" class="pill-btn" id="insAutoFitBtn">Auto-Fit</button>'
          : "") +
        "  </div>" +
        '  <div class="form-grid form-grid-2" style="gap:8px;">' +
        '    <div class="field"><label>Letter Spacing</label><input class="input" id="insTrack" type="number" step="0.2" min="-1" max="8" value="' + (el.letterSpacing || 0) + '" /></div>' +
        (el.type === "text"
          ? '<div class="field"><label>Rotation (°)</label><input class="input" id="insRot" type="number" step="5" min="-180" max="180" value="' + (el.rotation || 0) + '" /></div>'
          : '<div class="field"><label>Arc</label><select class="select" id="insArcPos"><option value="top"' + (el.arcPosition === "top" ? " selected" : "") + '>Top Arc</option><option value="bottom"' + (el.arcPosition === "bottom" ? " selected" : "") + '>Bottom Arc</option></select></div>') +
        "  </div>" +
        (el.type === "text"
          ? '<div class="form-grid form-grid-2" style="gap:8px;">' +
            '  <div class="field"><label>Align</label><select class="select" id="insAlign"><option value="center"' + (el.align === "center" ? " selected" : "") + '>Center</option><option value="left"' + (el.align === "left" ? " selected" : "") + '>Left</option><option value="right"' + (el.align === "right" ? " selected" : "") + '>Right</option></select></div>' +
            '  <div class="field"><label>Line Spacing</label><input class="input" id="insLH" type="number" step="0.05" min="0.9" max="2" value="' + (el.lineHeight || 1.2) + '" /></div>' +
            "</div>"
          : "") +
        commonBtns +
        "</div>";

      document.getElementById("insTextVal").addEventListener("input", function (e) { el.text = e.target.value; render(); });
      document.getElementById("insTextVal").addEventListener("change", pushHistory);
      document.getElementById("insFontSel").addEventListener("change", function (e) { el.fontFamily = e.target.value; pushHistory(); render(); });
      document.getElementById("insFontSize").addEventListener("input", function (e) { el.fontSizePt = Number(e.target.value) || 10; render(); });
      document.getElementById("insBoldBtn").addEventListener("click", function () { el.bold = !el.bold; pushHistory(); renderInspector(); render(); });
      document.getElementById("insTrack").addEventListener("input", function (e) { el.letterSpacing = Number(e.target.value) || 0; render(); });

      if (el.type === "text") {
        document.getElementById("insItalicBtn").addEventListener("click", function () { el.italic = !el.italic; pushHistory(); renderInspector(); render(); });
        document.getElementById("insUnderBtn").addEventListener("click", function () { el.underline = !el.underline; pushHistory(); renderInspector(); render(); });
        document.getElementById("insRot").addEventListener("input", function (e) { el.rotation = Number(e.target.value) || 0; render(); });
        document.getElementById("insAlign").addEventListener("change", function (e) { el.align = e.target.value; pushHistory(); render(); });
        document.getElementById("insLH").addEventListener("input", function (e) { el.lineHeight = Number(e.target.value) || 1.2; render(); });
        document.getElementById("insAutoFitBtn").addEventListener("click", function () {
          var sz = getSize();
          var maxW = (sz.widthMm - doc.marginMm * 2 - 2) * PX_PER_MM;
          var tmp = document.createElement("canvas").getContext("2d");
          var fObj = FONTS.find(function (f) { return f.id === el.fontFamily; }) || FONTS[0];
          while (el.fontSizePt > 6) {
            tmp.font = (el.bold ? "700 " : "500 ") + ptToPx(el.fontSizePt) + "px " + fObj.css;
            var longest = Math.max.apply(null, String(el.text).split("\n").map(function (ln) { return tmp.measureText(ln).width; }));
            if (longest <= maxW) break;
            el.fontSizePt = Number((el.fontSizePt - 0.5).toFixed(1));
          }
          el.xMm = 0;
          pushHistory(); renderInspector(); render();
        });
      } else {
        document.getElementById("insArcPos").addEventListener("change", function (e) { el.arcPosition = e.target.value; pushHistory(); render(); });
      }
    } else {
      box.innerHTML =
        '<div class="form-grid" style="gap:8px;">' +
        '  <div class="form-grid form-grid-2" style="gap:8px;">' +
        '    <div class="field"><label>Width (mm)</label><input class="input" id="insW" type="number" step="0.5" min="2" max="80" value="' + (el.widthMm || 10) + '" /></div>' +
        '    <div class="field"><label>Rotation (°)</label><input class="input" id="insRot" type="number" step="5" min="-180" max="180" value="' + (el.rotation || 0) + '" /></div>' +
        "  </div>" +
        commonBtns +
        "</div>";
      document.getElementById("insW").addEventListener("input", function (e) {
        var nw = Number(e.target.value) || 10;
        var ratio = el.heightMm && el.widthMm ? el.heightMm / el.widthMm : 1;
        el.widthMm = nw;
        el.heightMm = Number((nw * ratio).toFixed(2));
        render();
      });
      document.getElementById("insRot").addEventListener("input", function (e) { el.rotation = Number(e.target.value) || 0; render(); });
    }

    document.getElementById("insCenterBtn").addEventListener("click", function () {
      if (el.type !== "curved-text") { el.xMm = 0; el.yMm = 0; pushHistory(); render(); }
    });
    document.getElementById("insDupBtn").addEventListener("click", function () {
      var copy = JSON.parse(JSON.stringify(el));
      copy.id = makeId("dup");
      if (copy.xMm !== undefined) copy.yMm = (copy.yMm || 0) + 3;
      doc.elements.push(copy);
      ui.selectedId = copy.id;
      pushHistory(); syncAllUI(); render();
    });
    document.getElementById("insLockBtn").addEventListener("click", function () {
      el.locked = !el.locked; pushHistory(); syncAllUI();
    });
    document.getElementById("insFwdBtn").addEventListener("click", function () {
      var idx = doc.elements.indexOf(el);
      if (idx >= 0 && idx < doc.elements.length - 1) {
        doc.elements.splice(idx, 1);
        doc.elements.splice(idx + 1, 0, el);
        pushHistory(); syncAllUI(); render();
      }
    });
    document.getElementById("insBackBtn").addEventListener("click", function () {
      var idx = doc.elements.indexOf(el);
      if (idx > 0) {
        doc.elements.splice(idx, 1);
        doc.elements.splice(idx - 1, 0, el);
        pushHistory(); syncAllUI(); render();
      }
    });
    document.getElementById("insDelBtn").addEventListener("click", function () {
      doc.elements = doc.elements.filter(function (x) { return x.id !== el.id; });
      ui.selectedId = doc.elements[0] ? doc.elements[0].id : null;
      pushHistory(); syncAllUI(); render();
    });
  }

  function renderLayersList() {
    var host = document.getElementById("studioLayersList");
    if (!host) return;
    if (doc.elements.length === 0) {
      host.innerHTML = '<span class="text-xs text-muted">No elements on canvas yet.</span>';
      return;
    }
    host.innerHTML = doc.elements
      .slice()
      .reverse()
      .map(function (el) {
        var label = el.type === "logo" ? "Logo Artwork" : el.type === "shape" ? "Shape: " + (el.glyph || el.shapeKind) : String(el.text || "").split("\n")[0].slice(0, 22);
        return (
          '<div class="layer-row' + (el.id === ui.selectedId ? " active" : "") + '" data-layer-id="' + el.id + '">' +
          '  <span><strong>' + u.escapeHtml(label) + '</strong> <span class="text-xs text-muted">(' + el.type + ")</span></span>" +
          '  <span class="text-xs">' + (el.locked ? "Locked" : "") + "</span>" +
          "</div>"
        );
      })
      .join("");
  }

  function syncEasyUI() {
    var sz = getSize();
    var easySize = document.getElementById("easySizeSelect");
    if (easySize) easySize.value = doc.sizeId;
    var easyKind = document.getElementById("easyKindSelect");
    if (easyKind) easyKind.value = doc.kindId;
    var easyBorder = document.getElementById("easyBorderSelect");
    if (easyBorder) easyBorder.value = doc.borderStyle === "none" ? "none" : (doc.borderStyle === "double" ? "double" : "single");

    document.querySelectorAll("[data-easy-ink]").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-easy-ink") === doc.inkColorId);
    });

    var qVal = document.getElementById("easyQtyValue");
    var rEl = document.getElementById("easyRefillPrice");
    var tEl = document.getElementById("easyTotalPrice");
    if (qVal) qVal.textContent = String(doc.quantity);
    if (rEl) rEl.textContent = u.formatMoney(sz.refillPrice);
    if (tEl) tEl.textContent = sz.mrp === null || sz.mrp === undefined ? "Ask for price" : cfg.currency + sz.mrp * doc.quantity;

    var textEls = doc.elements.filter(function (e) { return e.type === "text" || e.type === "curved-text"; });
    var easyFont = document.getElementById("easyFontSelect");
    if (easyFont && textEls[0] && textEls[0].fontFamily) {
      var hasOpt = Array.prototype.some.call(easyFont.options, function (o) { return o.value === textEls[0].fontFamily; });
      if (hasOpt) easyFont.value = textEls[0].fontFamily;
    }

    var host = document.getElementById("easyTextLinesHost");
    if (host) {
      if (!textEls.length) {
        host.innerHTML = '<div class="text-xs text-muted">No text lines yet. Click "+ Add Line" above.</div>';
      } else {
        host.innerHTML = textEls.map(function (el, idx) {
          var lbl = el.type === "curved-text"
            ? (el.arcPosition === "bottom" ? "Bottom Curved Ring" : "Top Curved Ring")
            : (idx === 0 ? "Line 1 (Main Heading)" : "Line " + (idx + 1));
          var isMulti = String(el.text || "").indexOf("\n") !== -1;
          var ctrl = isMulti
            ? '<textarea class="textarea easy-line-inp" rows="2" data-easy-el="' + el.id + '" placeholder="' + u.escapeHtml(lbl) + '">' + u.escapeHtml(el.text || "") + '</textarea>'
            : '<input class="input easy-line-inp" type="text" data-easy-el="' + el.id + '" value="' + u.escapeHtml(el.text || "") + '" placeholder="' + u.escapeHtml(lbl) + '" />';
          var delBtn = textEls.length > 1
            ? '<button type="button" class="btn btn-outline-danger btn-sm easy-line-del" data-easy-del="' + el.id + '" title="Remove line" style="min-height:36px;padding:0 10px;">&times;</button>'
            : '';
          return (
            '<div class="field">' +
            '<label class="text-xs" style="margin-bottom:3px;">' + u.escapeHtml(lbl) + '</label>' +
            '<div class="easy-line-row">' + ctrl + delBtn + '</div>' +
            '</div>'
          );
        }).join("");

        host.querySelectorAll(".easy-line-inp").forEach(function (inp) {
          inp.addEventListener("input", function () {
            var target = doc.elements.find(function (x) { return x.id === inp.getAttribute("data-easy-el"); });
            if (!target) return;
            target.text = inp.value;
            ui.selectedId = target.id;
            render();
          });
          inp.addEventListener("change", function () { pushHistory(); });
        });

        host.querySelectorAll(".easy-line-del").forEach(function (btn) {
          btn.addEventListener("click", function () {
            var id = btn.getAttribute("data-easy-del");
            doc.elements = doc.elements.filter(function (x) { return x.id !== id; });
            relayoutStraightTextLines();
            pushHistory(); syncAllUI(); render();
          });
        });
      }
    }

    var hasLogo = doc.elements.some(function (e) { return e.type === "logo"; });
    var rmLogoBtn = document.getElementById("easyRemoveLogoBtn");
    var logoSt = document.getElementById("easyLogoStatus");
    if (rmLogoBtn) rmLogoBtn.style.display = hasLogo ? "inline-flex" : "none";
    if (logoSt) logoSt.textContent = hasLogo ? "Logo added (drag on preview to adjust)" : "";
  }

  function relayoutStraightTextLines() {
    var sz = getSize();
    var straight = doc.elements.filter(function (e) { return e.type === "text"; });
    if (!straight.length) return;
    if (sz.shape === "round" || sz.shape === "oval") {
      straight.forEach(function (e, i) { e.xMm = 0; e.yMm = i === 0 ? 0 : i * 4.5; });
      return;
    }
    var usableH = Math.max(8, sz.heightMm - doc.marginMm * 2 - 2);
    var stepY = usableH / Math.max(1, straight.length);
    var startY = -usableH / 2 + stepY / 2;
    straight.forEach(function (e, idx) {
      e.xMm = 0;
      e.yMm = Number((startY + idx * stepY).toFixed(2));
    });
  }

  function handleLogoUploadFile(file, replaceExisting) {
    if (!file) return;
    var isSvg = file.type === "image/svg+xml" || /\.svg$/i.test(file.name);
    var reader = new FileReader();
    reader.onload = function (ev) {
      var srcData = ev.target.result;
      if (isSvg) {
        srcData = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(sanitizeSvg(String(srcData)));
      }
      var img = new Image();
      img.onload = function () {
        var warnBox = document.getElementById("logoWarningBox");
        if (warnBox) {
          if (!isSvg && (img.width < 180 || img.height < 180)) {
            warnBox.style.display = "block";
            warnBox.textContent = "Low resolution (" + img.width + "×" + img.height + "px). Artwork may print softly.";
          } else {
            warnBox.style.display = "none";
          }
        }
        if (replaceExisting) {
          doc.elements = doc.elements.filter(function (e) { return e.type !== "logo"; });
        }
        var sz = getSize();
        var targetH = Math.min(14, sz.heightMm * 0.65);
        var targetW = Number((targetH * (img.width / Math.max(1, img.height))).toFixed(2));
        var cropEl = document.getElementById("logoCropSelect");
        var contEl = document.getElementById("logoContrastRange");
        var bgEl = document.getElementById("logoBgThresholdRange");
        var tintEl = document.getElementById("logoTintInkCheck");
        var logoEl = {
          id: makeId("logo"),
          type: "logo",
          dataUrl: srcData,
          origW: img.width,
          origH: img.height,
          xMm: -(sz.widthMm * 0.25),
          yMm: 0,
          widthMm: targetW,
          heightMm: Number(targetH.toFixed(2)),
          rotation: 0,
          cropMode: cropEl ? cropEl.value : "none",
          contrast: contEl ? Number(contEl.value) : 120,
          bgThreshold: bgEl ? Number(bgEl.value) : 220,
          tintInk: tintEl ? tintEl.checked : true,
          locked: false,
          visible: true
        };
        LOGO_CACHE[logoEl.id] = img;
        doc.elements.push(logoEl);
        ui.selectedId = logoEl.id;
        pushHistory(); syncAllUI(); render();
      };
      img.src = srcData;
    };
    if (isSvg) reader.readAsText(file);
    else reader.readAsDataURL(file);
  }

  function syncAllUI() {
    var sz = getSize();
    var ink = getInk();

    var refBadge = document.getElementById("studioDesignRefBadge");
    var modBadge = document.getElementById("studioModelBadge");
    if (refBadge) refBadge.textContent = doc.designRef;
    if (modBadge) modBadge.textContent = sz.sizeName + " (" + sz.typeName + ") • " + sz.dimensions;

    var kindSel = document.getElementById("studioKindSelect");
    if (kindSel) kindSel.value = doc.kindId;
    var sizeSel = document.getElementById("studioSizeSelect");
    if (sizeSel) sizeSel.value = doc.sizeId;
    var qtyInp = document.getElementById("studioQtyInput");
    if (qtyInp) qtyInp.value = String(doc.quantity);

    var bStyle = document.getElementById("borderStyleSelect");
    if (bStyle) bStyle.value = doc.borderStyle;
    var bThick = document.getElementById("borderThicknessRange");
    var bThickVal = document.getElementById("borderThicknessVal");
    if (bThick) bThick.value = String(doc.borderThickness);
    if (bThickVal) bThickVal.textContent = String(doc.borderThickness);
    var mRange = document.getElementById("stampMarginRange");
    var mVal = document.getElementById("stampMarginVal");
    if (mRange) mRange.value = String(doc.marginMm);
    if (mVal) mVal.textContent = String(doc.marginMm);
    var innerChk = document.getElementById("innerRingCheckbox");
    if (innerChk) innerChk.checked = !!doc.innerRing;

    document.querySelectorAll("[data-studio-ink]").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-studio-ink") === doc.inkColorId);
    });

    var unitEl = document.getElementById("studioUnitPrice");
    var refEl = document.getElementById("studioRefillPrice");
    var totEl = document.getElementById("studioTotalPrice");
    if (unitEl) unitEl.textContent = u.formatMRP(sz.mrp);
    if (refEl) refEl.textContent = u.formatMoney(sz.refillPrice);
    if (totEl) totEl.textContent = sz.mrp === null || sz.mrp === undefined ? "Ask for price" : cfg.currency + sz.mrp * doc.quantity;

    renderLayersList();
    renderInspector();
    renderSavedDesignsList();
    syncEasyUI();
  }

  function renderSavedDesignsList() {
    var host = document.getElementById("studioSavedDesignsList");
    if (!host || !api) return;
    var list = api.loadSavedDesigns();
    if (list.length === 0) {
      host.innerHTML = '<span class="text-xs text-muted">No saved designs yet. Click "Save Design" above.</span>';
      return;
    }
    host.innerHTML = list
      .slice(0, 8)
      .map(function (d) {
        var sz = getSize(d.sizeId);
        return (
          '<div class="layer-row" style="cursor:default;">' +
          '  <div><strong>' + u.escapeHtml(d.designRef) + '</strong><br><span class="text-xs text-muted">' + u.escapeHtml(sz.typeName + " · " + sz.dimensions) + "</span></div>" +
          '  <div style="display:flex;gap:4px;">' +
          '    <button type="button" class="btn btn-outline btn-sm" data-load-design="' + u.escapeHtml(d.designRef) + '">Load</button>' +
          '    <button type="button" class="btn btn-ghost btn-sm" data-dup-design="' + u.escapeHtml(d.designRef) + '">Copy</button>' +
          "  </div>" +
          "</div>"
        );
      })
      .join("");
  }

  function exportProductionPng() {
    var off = document.createElement("canvas");
    renderStampArtwork(off, true, "clean");
    var sz = getSize();
    var link = document.createElement("a");
    link.download = "RS-Stamp-" + sz.id + "-" + doc.designRef + ".png";
    link.href = off.toDataURL("image/png");
    link.click();
  }

  function asciiBytes(str) {
    var arr = new Uint8Array(str.length);
    for (var i = 0; i < str.length; i++) arr[i] = str.charCodeAt(i) & 0xff;
    return arr;
  }

  /**
   * Builds PDF with EXACT physical dimensions (1mm = 2.83464567 PDF pt).
   */
  function exportProductionPdf() {
    var off = document.createElement("canvas");
    renderStampArtwork(off, true, "clean");
    var sz = getSize();
    var dataUrl = off.toDataURL("image/jpeg", 0.96);
    var binStr = atob(dataUrl.split(",")[1] || "");
    var jpgBytes = new Uint8Array(binStr.length);
    for (var i = 0; i < binStr.length; i++) jpgBytes[i] = binStr.charCodeAt(i);

    // Exact physical mm -> PDF pt (1mm = 2.83464567 pt), plus 2mm production bleed border
    var physWpt = ((sz.widthMm + 4) * 2.83464567).toFixed(2);
    var physHpt = ((sz.heightMm + 4) * 2.83464567).toFixed(2);

    // Place exact 1:1 physical stamp artwork on clean A4 sheet (595 x 842 pt)
    var pageW = 595;
    var pageH = 842;
    var drawX = ((pageW - Number(physWpt)) / 2).toFixed(2);
    var drawY = ((pageH - Number(physHpt)) / 2).toFixed(2);
    var streamContent = "q\n" + physWpt + " 0 0 " + physHpt + " " + drawX + " " + drawY + " cm\n/Im0 Do\nQ\n";

    var chunks = [], offset = 0, offsets = [0];
    function pushB(u8) { chunks.push(u8); offset += u8.length; }
    function pushT(t) { pushB(asciiBytes(t)); }
    function obj(n) { offsets[n] = offset; pushT(n + " 0 obj\n"); }

    pushT("%PDF-1.4\n%\xFF\xFF\xFF\xFF\n");
    obj(1); pushT("<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
    obj(2); pushT("<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");
    obj(3); pushT("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + pageW + " " + pageH + "] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n");
    obj(4); pushT("<< /Type /XObject /Subtype /Image /Width " + off.width + " /Height " + off.height + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + jpgBytes.length + " >>\nstream\n");
    pushB(jpgBytes);
    pushT("\nendstream\nendobj\n");
    obj(5); pushT("<< /Length " + streamContent.length + " >>\nstream\n" + streamContent + "endstream\nendobj\n");

    var xrefOff = offset;
    pushT("xref\n0 6\n0000000000 65535 f \n");
    for (var o = 1; o <= 5; o++) pushT(String(offsets[o]).padStart(10, "0") + " 00000 n \n");
    pushT("trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" + xrefOff + "\n%%EOF");

    var blob = new Blob(chunks, { type: "application/pdf" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "RS-Stamp-" + sz.id + "-" + sz.dimensions + ".pdf";
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
  }

  function exportProductionSvg() {
    var sz = getSize();
    var ink = getInk();
    var w = sz.widthMm;
    var h = sz.heightMm;
    var cx = w / 2;
    var cy = h / 2;
    var bw = Math.max(0.3, Number(doc.borderThickness || 2.5) * 0.22);

    var parts = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + 'mm" height="' + h + 'mm" viewBox="0 0 ' + w + " " + h + '">'
    ];

    if (doc.borderStyle !== "none") {
      var dash = doc.borderStyle === "dashed" ? ' stroke-dasharray="1.5 1"' : "";
      if (sz.shape === "round") {
        parts.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + (Math.min(w, h) / 2 - bw) + '" fill="none" stroke="' + ink.hex + '" stroke-width="' + bw + '"' + dash + "/>");
        if (doc.borderStyle === "double") parts.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + (Math.min(w, h) / 2 - bw * 3) + '" fill="none" stroke="' + ink.hex + '" stroke-width="' + bw * 0.55 + '"/>');
      } else if (sz.shape === "oval") {
        parts.push('<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + (w / 2 - bw) + '" ry="' + (h / 2 - bw) + '" fill="none" stroke="' + ink.hex + '" stroke-width="' + bw + '"' + dash + "/>");
      } else {
        parts.push('<rect x="' + bw + '" y="' + bw + '" width="' + (w - bw * 2) + '" height="' + (h - bw * 2) + '" rx="0.8" fill="none" stroke="' + ink.hex + '" stroke-width="' + bw + '"' + dash + "/>");
        if (doc.borderStyle === "double") parts.push('<rect x="' + bw * 3 + '" y="' + bw * 3 + '" width="' + (w - bw * 6) + '" height="' + (h - bw * 6) + '" rx="0.5" fill="none" stroke="' + ink.hex + '" stroke-width="' + bw * 0.55 + '"/>');
      }
    }

    doc.elements.forEach(function (el) {
      if (el.visible === false) return;
      if (el.type === "text") {
        var fontMm = (el.fontSizePt || 10) * 0.352778;
        var lines = String(el.text || "").split("\n");
        var lh = fontMm * (el.lineHeight || 1.2);
        var sy = cy + (el.yMm || 0) - ((lines.length - 1) * lh) / 2;
        var anchor = el.align === "left" ? "start" : el.align === "right" ? "end" : "middle";
        lines.forEach(function (ln, idx) {
          parts.push(
            '<text x="' + (cx + (el.xMm || 0)).toFixed(2) + '" y="' + (sy + idx * lh).toFixed(2) +
            '" fill="' + ink.hex + '" font-family="' + u.escapeHtml(el.fontFamily || "Inter") + ', sans-serif" font-size="' + fontMm.toFixed(2) +
            '" font-weight="' + (el.bold ? "700" : "500") + '" text-anchor="' + anchor + '" dominant-baseline="central">' +
            u.escapeHtml(ln) + "</text>"
          );
        });
      } else if (el.type === "curved-text") {
        var rx = (w / 2 - doc.marginMm) * 0.8;
        var ry = (h / 2 - doc.marginMm) * 0.8;
        var pid = "arc-" + el.id;
        var dAttr = el.arcPosition === "bottom"
          ? "M " + (cx - rx) + "," + cy + " A " + rx + "," + ry + " 0 0,0 " + (cx + rx) + "," + cy
          : "M " + (cx - rx) + "," + cy + " A " + rx + "," + ry + " 0 0,1 " + (cx + rx) + "," + cy;
        parts.push('<defs><path id="' + pid + '" d="' + dAttr + '"/></defs>');
        parts.push('<text fill="' + ink.hex + '" font-family="' + u.escapeHtml(el.fontFamily || "Inter") + '" font-size="' + ((el.fontSizePt || 10) * 0.352778).toFixed(2) + '" font-weight="700"><textPath href="#' + pid + '" startOffset="50%" text-anchor="middle">' + u.escapeHtml(el.text) + "</textPath></text>");
      } else if (el.type === "shape" && el.shapeKind === "star") {
        parts.push('<text x="' + (cx + (el.xMm || 0)).toFixed(2) + '" y="' + (cy + (el.yMm || 0)).toFixed(2) + '" fill="' + ink.hex + '" font-size="3.5" text-anchor="middle" dominant-baseline="central">' + u.escapeHtml(el.glyph || "★") + "</text>");
      }
    });

    parts.push("</svg>");
    var blob = new Blob([parts.join("\n")], { type: "image/svg+xml" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "RS-Stamp-" + sz.id + "-" + doc.designRef + ".svg";
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
  }

  function renderTemplateGallery(filterCat, searchQ) {
    var host = document.getElementById("studioTemplatesGrid");
    if (!host) return;
    var q = (searchQ || "").trim().toLowerCase();
    var cat = filterCat || "All";
    var list = cfg.creatorTemplates.filter(function (t) {
      var mCat = cat === "All" || t.category === cat;
      var mQ = !q || (t.label + " " + t.category + " " + (t.lines || []).join(" ")).toLowerCase().indexOf(q) !== -1;
      return mCat && mQ;
    });
    host.innerHTML = list
      .map(function (t) {
        var previewText = (t.lines || []).filter(Boolean).slice(0, 2).join("<br>") || t.label;
        return (
          '<button type="button" class="template-thumb-card" data-tpl-id="' + u.escapeHtml(t.id) + '">' +
          '  <div class="template-mini-preview">' + previewText + "</div>" +
          '  <strong class="text-xs">' + u.escapeHtml(t.label) + "</strong>" +
          '  <span class="text-xs text-muted">' + u.escapeHtml(t.sizeId) + "</span>" +
          "</button>"
        );
      })
      .join("");
  }

  function bindCanvasInteractions() {
    var canvas = document.getElementById("studioCanvas");
    if (!canvas) return;

    function getCanvasMmPos(e) {
      var rect = canvas.getBoundingClientRect();
      var scaleX = canvas.width / Math.max(1, rect.width);
      var scaleY = canvas.height / Math.max(1, rect.height);
      var px = (e.clientX - rect.left) * scaleX;
      var py = (e.clientY - rect.top) * scaleY;
      var sz = getSize();
      var cx = canvas.width / 2;
      var cy = canvas.height / 2;
      return { xMm: (px - cx) / PX_PER_MM, yMm: (py - cy) / PX_PER_MM, sz: sz };
    }

    canvas.addEventListener("pointerdown", function (e) {
      var pos = getCanvasMmPos(e);
      // Check resize handle on selected element first
      var cur = getSelectedElement();
      if (cur && !cur.locked && cur.type !== "curved-text") {
        var hx = (cur.xMm || 0) + ((cur._boxW || 40) / PX_PER_MM) / 2;
        var hy = (cur.yMm || 0) + ((cur._boxH || 20) / PX_PER_MM) / 2;
        if (Math.abs(pos.xMm - hx) < 3 && Math.abs(pos.yMm - hy) < 3) {
          ui.dragMode = "resize";
          ui.dragStartX = pos.xMm;
          ui.dragStartY = pos.yMm;
          ui.dragOrig = JSON.parse(JSON.stringify(cur));
          return;
        }
      }

      // Hit test elements top-to-bottom
      var hit = null;
      for (var i = doc.elements.length - 1; i >= 0; i--) {
        var el = doc.elements[i];
        if (el.visible === false || el.type === "curved-text") continue;
        var hw = ((el._boxW || 40) / PX_PER_MM) / 2;
        var hh = ((el._boxH || 20) / PX_PER_MM) / 2;
        if (Math.abs(pos.xMm - (el.xMm || 0)) <= hw + 2 && Math.abs(pos.yMm - (el.yMm || 0)) <= hh + 2) {
          hit = el;
          break;
        }
      }
      if (hit) {
        ui.selectedId = hit.id;
        if (!hit.locked) {
          ui.dragMode = "move";
          ui.dragStartX = pos.xMm;
          ui.dragStartY = pos.yMm;
          ui.dragOrig = { xMm: hit.xMm || 0, yMm: hit.yMm || 0 };
        }
        syncAllUI();
        render();
      }
    });

    window.addEventListener("pointermove", function (e) {
      if (!ui.dragMode) return;
      var el = getSelectedElement();
      if (!el || el.locked) return;
      var pos = getCanvasMmPos(e);
      var dx = pos.xMm - ui.dragStartX;
      var dy = pos.yMm - ui.dragStartY;

      if (ui.dragMode === "move") {
        var nx = ui.dragOrig.xMm + dx;
        var ny = ui.dragOrig.yMm + dy;
        ui.snapX = Math.abs(nx) < 1.2;
        ui.snapY = Math.abs(ny) < 1.2;
        el.xMm = ui.snapX ? 0 : Number(nx.toFixed(2));
        el.yMm = ui.snapY ? 0 : Number(ny.toFixed(2));
        render();
      } else if (ui.dragMode === "resize") {
        if (el.type === "text") {
          el.fontSizePt = Math.max(5.5, Math.min(34, Number(((ui.dragOrig.fontSizePt || 10) + dy * 0.4).toFixed(1))));
        } else {
          var nw = Math.max(3, (ui.dragOrig.widthMm || 10) + dx * 1.5);
          var ratio = ui.dragOrig.heightMm && ui.dragOrig.widthMm ? ui.dragOrig.heightMm / ui.dragOrig.widthMm : 1;
          el.widthMm = Number(nw.toFixed(2));
          el.heightMm = Number((nw * ratio).toFixed(2));
        }
        render();
      }
    });

    window.addEventListener("pointerup", function () {
      if (ui.dragMode) {
        ui.dragMode = null;
        ui.snapX = false;
        ui.snapY = false;
        pushHistory();
        renderInspector();
        render();
      }
    });
  }

  function init() {
    if (!document.getElementById("stampStudioRoot")) return;

    // Populate Stamp Kind, Size, Ink Dots, Symbols, Template Categories
    var kindSel = document.getElementById("studioKindSelect");
    if (kindSel) {
      kindSel.innerHTML = cfg.stampKinds.map(function (k) {
        return '<option value="' + k.id + '">' + u.escapeHtml(k.name) + "</option>";
      }).join("");
      kindSel.addEventListener("change", function () { doc.kindId = kindSel.value; pushHistory(); syncAllUI(); render(); });
    }

    var sizeSel = document.getElementById("studioSizeSelect");
    if (sizeSel) {
      sizeSel.innerHTML = cfg.stampSizes.map(function (s) {
        return '<option value="' + s.id + '">' + u.escapeHtml(s.sizeName + " (" + s.typeName + ") · " + s.dimensions + " — " + u.formatMRP(s.mrp)) + "</option>";
      }).join("");
      sizeSel.addEventListener("change", function () {
        doc.sizeId = sizeSel.value;
        var sz = getSize();
        doc.isDistributionTable = !!sz.isDistributionTable;
        doc.innerRing = sz.shape === "round" || sz.shape === "oval";
        pushHistory(); syncAllUI(); render();
      });
    }

    var inkHost = document.getElementById("studioInkDots");
    if (inkHost) {
      inkHost.innerHTML = cfg.inkColors.map(function (c) {
        return '<button type="button" class="ink-dot-btn" data-studio-ink="' + c.id + '" style="background:' + c.hex + '" title="' + c.name + '"></button>';
      }).join("");
      inkHost.addEventListener("click", function (e) {
        var b = e.target.closest("[data-studio-ink]");
        if (!b) return;
        doc.inkColorId = b.getAttribute("data-studio-ink");
        pushHistory(); syncAllUI(); render();
      });
    }

    // Left Sidebar Tabs
    document.querySelectorAll("[data-studio-tab]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var t = btn.getAttribute("data-studio-tab");
        document.querySelectorAll("[data-studio-tab]").forEach(function (b) { b.classList.toggle("active", b === btn); });
        document.querySelectorAll(".studio-tool-pane").forEach(function (p) { p.classList.toggle("active", p.id === "tool-" + t); });
      });
    });

    // Template Category Pills & Search
    var catSet = ["All"];
    cfg.creatorTemplates.forEach(function (t) { if (t.category && catSet.indexOf(t.category) === -1) catSet.push(t.category); });
    var catHost = document.getElementById("templateCatFilters");
    var activeTplCat = "All";
    var tplSearch = document.getElementById("templateSearchInput");
    if (catHost) {
      catHost.innerHTML = catSet.map(function (c, i) {
        return '<button type="button" class="pill-btn' + (i === 0 ? " active" : "") + '" style="min-height:30px;padding:4px 10px;font-size:0.75rem;" data-tpl-cat="' + c + '">' + u.escapeHtml(c) + "</button>";
      }).join("");
      catHost.addEventListener("click", function (e) {
        var b = e.target.closest("[data-tpl-cat]");
        if (!b) return;
        activeTplCat = b.getAttribute("data-tpl-cat");
        catHost.querySelectorAll(".pill-btn").forEach(function (x) { x.classList.toggle("active", x === b); });
        renderTemplateGallery(activeTplCat, tplSearch ? tplSearch.value : "");
      });
    }
    if (tplSearch) {
      tplSearch.addEventListener("input", function () { renderTemplateGallery(activeTplCat, tplSearch.value); });
    }
    renderTemplateGallery("All", "");

    document.getElementById("studioTemplatesGrid").addEventListener("click", function (e) {
      var card = e.target.closest("[data-tpl-id]");
      if (card) loadTemplate(card.getAttribute("data-tpl-id"));
    });

    // Saved Designs load / copy
    document.getElementById("studioSavedDesignsList").addEventListener("click", function (e) {
      var ld = e.target.closest("[data-load-design]");
      var dp = e.target.closest("[data-dup-design]");
      var ref = ld ? ld.getAttribute("data-load-design") : dp ? dp.getAttribute("data-dup-design") : null;
      if (!ref || !api) return;
      api.getDesignByRef(ref).then(function (found) {
        if (!found) return;
        doc = JSON.parse(JSON.stringify(found));
        if (dp) doc.designRef = "DES-" + Date.now().toString(36).toUpperCase().slice(-6);
        ui.selectedId = doc.elements[0] ? doc.elements[0].id : null;
        pushHistory(); syncAllUI(); render();
      });
    });

    // Add Straight / Curved Text
    function addTextEl(curvedPos) {
      var inp = document.getElementById("addTextInput");
      var lang = document.getElementById("addTextLangSelect").value;
      var txt = (inp && inp.value.trim()) || (lang === "hi" ? "आर.एस एंटरप्राइजेज" : lang === "pa" ? "ਆਰ.ਐਸ ਐਂਟਰਪ੍ਰਾਈਜ਼" : "NEW STAMP LINE");
      var font = lang === "hi" ? "Noto Sans Devanagari" : lang === "pa" ? "Noto Sans Gurmukhi" : "Plus Jakarta Sans";
      var newEl = curvedPos
        ? { id: makeId("arc"), type: "curved-text", text: txt, arcPosition: curvedPos, fontFamily: font, fontSizePt: 10.5, bold: true, letterSpacing: 1, locked: false, visible: true }
        : { id: makeId("txt"), type: "text", text: txt, xMm: 0, yMm: 0, fontFamily: font, fontSizePt: 10, bold: true, italic: false, underline: false, align: "center", letterSpacing: 0.3, lineHeight: 1.2, rotation: 0, locked: false, visible: true };
      doc.elements.push(newEl);
      ui.selectedId = newEl.id;
      if (inp) inp.value = "";
      pushHistory(); syncAllUI(); render();
    }
    document.getElementById("addTextBtn").addEventListener("click", function () { addTextEl(null); });
    document.getElementById("addCurvedTopBtn").addEventListener("click", function () { addTextEl("top"); });
    document.getElementById("addCurvedBottomBtn").addEventListener("click", function () { addTextEl("bottom"); });

    // Borders & Shapes
    document.getElementById("borderStyleSelect").addEventListener("change", function (e) { doc.borderStyle = e.target.value; pushHistory(); render(); });
    document.getElementById("borderThicknessRange").addEventListener("input", function (e) { doc.borderThickness = Number(e.target.value); syncAllUI(); render(); });
    document.getElementById("stampMarginRange").addEventListener("input", function (e) { doc.marginMm = Number(e.target.value); syncAllUI(); render(); });
    document.getElementById("innerRingCheckbox").addEventListener("change", function (e) { doc.innerRing = e.target.checked; pushHistory(); render(); });
    document.getElementById("addShapeLineBtn").addEventListener("click", function () {
      var el = { id: makeId("shp"), type: "shape", shapeKind: "line", xMm: 0, yMm: 0, widthMm: 36, heightMm: 2, strokeWidth: 1.5, locked: false, visible: true };
      doc.elements.push(el); ui.selectedId = el.id; pushHistory(); syncAllUI(); render();
    });
    document.getElementById("addShapeRectBtn").addEventListener("click", function () {
      var el = { id: makeId("shp"), type: "shape", shapeKind: "rect", xMm: 0, yMm: 0, widthMm: 24, heightMm: 10, strokeWidth: 1.5, locked: false, visible: true };
      doc.elements.push(el); ui.selectedId = el.id; pushHistory(); syncAllUI(); render();
    });
    document.getElementById("addShapeCircleBtn").addEventListener("click", function () {
      var el = { id: makeId("shp"), type: "shape", shapeKind: "circle", xMm: 0, yMm: 0, widthMm: 14, heightMm: 14, strokeWidth: 1.5, locked: false, visible: true };
      doc.elements.push(el); ui.selectedId = el.id; pushHistory(); syncAllUI(); render();
    });

    // Logo Upload (PNG, JPG, WebP, Sanitised SVG)
    var logoInput = document.getElementById("studioLogoInput");
    if (logoInput) {
      logoInput.addEventListener("change", function () {
        handleLogoUploadFile(logoInput.files && logoInput.files[0], false);
      });
    }

    // Mode Toggle (Easy Mode vs Advance Mode)
    var shellEl = document.querySelector(".studio-shell");
    var rootEl = document.getElementById("stampStudioRoot");
    var modeEasyBtn = document.getElementById("modeEasyBtn");
    var modeAdvBtn = document.getElementById("modeAdvancedBtn");
    var modeBadge = document.getElementById("studioActiveModeBadge");
    var hintTitle = document.getElementById("studioModeHintTitle");
    var hintDesc = document.getElementById("studioModeHintDesc");
    var quickToggle = document.getElementById("studioModeQuickToggleBtn");
    var currentStudioMode = "easy";

    function setStudioMode(mode) {
      var isEasy = mode !== "advanced" && mode !== "advance";
      currentStudioMode = isEasy ? "easy" : "advance";
      if (shellEl) shellEl.classList.toggle("is-easy-mode", isEasy);
      if (rootEl) rootEl.classList.toggle("studio-easy-mode", isEasy);
      if (modeEasyBtn) modeEasyBtn.classList.toggle("active", isEasy);
      if (modeAdvBtn) modeAdvBtn.classList.toggle("active", !isEasy);
      if (modeBadge) {
        modeBadge.textContent = isEasy ? "⚡ Easy Mode" : "🛠️ Advance Mode";
        modeBadge.className = "badge " + (isEasy ? "mode-badge-easy" : "mode-badge-advance");
      }
      if (hintTitle) hintTitle.textContent = isEasy ? "⚡ Easy Mode Active:" : "🛠️ Advance Mode Active:";
      if (hintDesc) {
        hintDesc.textContent = isEasy
          ? "Just pick a template, type your stamp text, and order in 3 quick steps."
          : "Full Canvas-Style Studio with drag-drop, curved text, borders, symbols, layers & PNG/PDF/SVG export.";
      }
      if (quickToggle) quickToggle.textContent = isEasy ? "Switch to Advance Mode →" : "← Back to Easy Mode";
      ui.showGuides = !isEasy;
      try { window.localStorage && window.localStorage.setItem("rs_studio_mode", currentStudioMode); } catch (e) {}
      render();
    }
    if (modeEasyBtn) modeEasyBtn.addEventListener("click", function () { setStudioMode("easy"); });
    if (modeAdvBtn) modeAdvBtn.addEventListener("click", function () { setStudioMode("advance"); });
    if (quickToggle) quickToggle.addEventListener("click", function () {
      setStudioMode(currentStudioMode === "easy" ? "advance" : "easy");
    });

    var urlMode = new URLSearchParams(window.location.search).get("mode");
    var savedMode = null;
    try { savedMode = window.localStorage && window.localStorage.getItem("rs_studio_mode"); } catch (e) {}
    if (urlMode === "advance" || urlMode === "advanced") setStudioMode("advance");
    else if (urlMode === "easy") setStudioMode("easy");
    else if (savedMode === "advance") setStudioMode("advance");
    else setStudioMode("easy");

    // Easy Mode Controls
    var easyTplSel = document.getElementById("easyTemplateSelect");
    if (easyTplSel) {
      easyTplSel.innerHTML = cfg.creatorTemplates.map(function (t) {
        return '<option value="' + u.escapeHtml(t.id) + '">' + u.escapeHtml(t.label + " (" + t.sizeId + ")") + "</option>";
      }).join("");
      easyTplSel.addEventListener("change", function () { loadTemplate(easyTplSel.value); });
    }
    var easyPills = document.getElementById("easyQuickTemplatePills");
    if (easyPills) {
      var quickIds = ["rs-enterprises-default", "doctor", "proprietor", "company-seal", "authorised-signatory", "custom-blank"];
      var quickTpls = quickIds.map(function (qid) {
        return cfg.creatorTemplates.find(function (t) { return t.id === qid; });
      }).filter(Boolean);
      easyPills.innerHTML = quickTpls.map(function (t) {
        return '<button type="button" class="pill-btn" style="min-height:28px;padding:4px 10px;font-size:0.74rem;" data-easy-tpl="' + u.escapeHtml(t.id) + '">' + u.escapeHtml(t.label.replace("R.S Enterprises — ", "")) + "</button>";
      }).join("");
      easyPills.addEventListener("click", function (e) {
        var b = e.target.closest("[data-easy-tpl]");
        if (!b) return;
        var tid = b.getAttribute("data-easy-tpl");
        if (easyTplSel) easyTplSel.value = tid;
        loadTemplate(tid);
      });
    }

    var easySizeSel = document.getElementById("easySizeSelect");
    if (easySizeSel) {
      easySizeSel.innerHTML = cfg.stampSizes.map(function (s) {
        return '<option value="' + s.id + '">' + u.escapeHtml(s.sizeName + " · " + s.dimensions + " (" + u.formatMRP(s.mrp) + ")") + "</option>";
      }).join("");
      easySizeSel.addEventListener("change", function () {
        doc.sizeId = easySizeSel.value;
        var sz = getSize();
        doc.isDistributionTable = !!sz.isDistributionTable;
        doc.innerRing = sz.shape === "round" || sz.shape === "oval";
        relayoutStraightTextLines();
        pushHistory(); syncAllUI(); render();
      });
    }
    var easyKindSel = document.getElementById("easyKindSelect");
    if (easyKindSel) {
      easyKindSel.innerHTML = cfg.stampKinds.map(function (k) {
        return '<option value="' + k.id + '">' + u.escapeHtml(k.shortName || k.name) + "</option>";
      }).join("");
      easyKindSel.addEventListener("change", function () { doc.kindId = easyKindSel.value; pushHistory(); syncAllUI(); render(); });
    }
    var easyInkGrid = document.getElementById("easyInkGrid");
    if (easyInkGrid) {
      easyInkGrid.innerHTML = cfg.inkColors.map(function (c) {
        return '<button type="button" class="easy-ink-pill" data-easy-ink="' + c.id + '"><span style="width:12px;height:12px;border-radius:50%;background:' + c.hex + ';display:inline-block;"></span>' + u.escapeHtml(c.name) + "</button>";
      }).join("");
      easyInkGrid.addEventListener("click", function (e) {
        var b = e.target.closest("[data-easy-ink]");
        if (!b) return;
        doc.inkColorId = b.getAttribute("data-easy-ink");
        pushHistory(); syncAllUI(); render();
      });
    }

    var easyAddLine = document.getElementById("easyAddLineBtn");
    if (easyAddLine) {
      easyAddLine.addEventListener("click", function () {
        var easyFont = document.getElementById("easyFontSelect");
        var font = (easyFont && easyFont.value) || "Plus Jakarta Sans";
        var sz = getSize();
        var newEl = {
          id: makeId("txt"),
          type: "text",
          text: "NEW LINE",
          xMm: 0,
          yMm: 0,
          fontFamily: font,
          fontSizePt: Math.min(10, Math.max(7.5, sz.heightMm * 0.24)),
          bold: true,
          italic: false,
          underline: false,
          align: "center",
          letterSpacing: 0.2,
          lineHeight: 1.2,
          rotation: 0,
          locked: false,
          visible: true
        };
        doc.elements.push(newEl);
        relayoutStraightTextLines();
        ui.selectedId = newEl.id;
        pushHistory(); syncAllUI(); render();
      });
    }

    var easyFontSel = document.getElementById("easyFontSelect");
    if (easyFontSel) {
      easyFontSel.addEventListener("change", function () {
        var f = easyFontSel.value;
        doc.elements.forEach(function (el) {
          if (el.type === "text" || el.type === "curved-text") el.fontFamily = f;
        });
        pushHistory(); syncAllUI(); render();
      });
    }

    var easyBorderSel = document.getElementById("easyBorderSelect");
    if (easyBorderSel) {
      easyBorderSel.addEventListener("change", function () {
        doc.borderStyle = easyBorderSel.value;
        pushHistory(); syncAllUI(); render();
      });
    }

    var easyLogoInp = document.getElementById("easyLogoInput");
    if (easyLogoInp) {
      easyLogoInp.addEventListener("change", function () {
        handleLogoUploadFile(easyLogoInp.files && easyLogoInp.files[0], true);
        easyLogoInp.value = "";
      });
    }
    var easyRmLogo = document.getElementById("easyRemoveLogoBtn");
    if (easyRmLogo) {
      easyRmLogo.addEventListener("click", function () {
        doc.elements = doc.elements.filter(function (e) { return e.type !== "logo"; });
        pushHistory(); syncAllUI(); render();
      });
    }

    var easyQtyMinus = document.getElementById("easyQtyMinusBtn");
    var easyQtyPlus = document.getElementById("easyQtyPlusBtn");
    if (easyQtyMinus) easyQtyMinus.addEventListener("click", function () { doc.quantity = Math.max(1, doc.quantity - 1); pushHistory(); syncAllUI(); });
    if (easyQtyPlus) easyQtyPlus.addEventListener("click", function () { doc.quantity = Math.min(500, doc.quantity + 1); pushHistory(); syncAllUI(); });

    var easyOrderBtn = document.getElementById("easyOrderBtn");
    if (easyOrderBtn) easyOrderBtn.addEventListener("click", function () {
      var revBtn = document.getElementById("openOrderReviewBtn");
      if (revBtn) revBtn.click();
    });
    var easyDlPng = document.getElementById("easyDownloadPngBtn");
    if (easyDlPng) easyDlPng.addEventListener("click", exportProductionPng);
    var easySizeChart = document.getElementById("easySizeChartBtn");
    if (easySizeChart) easySizeChart.addEventListener("click", function () {
      var scM = document.getElementById("sizeChartModal");
      if (scM) scM.classList.add("open");
    });
    var easyShareBtn = document.getElementById("easyShareBtn");
    if (easyShareBtn) easyShareBtn.addEventListener("click", function () {
      var rec = api ? api.saveDesignRecord(doc) : doc;
      var shareUrl = window.location.origin + window.location.pathname + "?design=" + encodeURIComponent(rec.designRef);
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(shareUrl).catch(function () {});
      var toast = document.getElementById("easyShareToast");
      if (toast) {
        toast.style.display = "block";
        toast.innerHTML = "Design Link Copied: <code>" + u.escapeHtml(shareUrl) + "</code>";
      }
    });

    // Start in Easy Mode (guides off for clean preview)
    ui.showGuides = false;

    ["logoCropSelect", "logoContrastRange", "logoBgThresholdRange", "logoTintInkCheck"].forEach(function (cid) {
      var el = document.getElementById(cid);
      if (!el) return;
      el.addEventListener("input", function () {
        document.getElementById("logoContrastVal").textContent = document.getElementById("logoContrastRange").value;
        document.getElementById("logoBgThresholdVal").textContent = document.getElementById("logoBgThresholdRange").value;
        var sel = getSelectedElement();
        if (sel && sel.type === "logo") {
          sel.cropMode = document.getElementById("logoCropSelect").value;
          sel.contrast = Number(document.getElementById("logoContrastRange").value);
          sel.bgThreshold = Number(document.getElementById("logoBgThresholdRange").value);
          sel.tintInk = document.getElementById("logoTintInkCheck").checked;
          render();
        }
      });
    });

    // Symbols Grid
    var symHost = document.getElementById("studioSymbolsGrid");
    if (symHost) {
      symHost.innerHTML = SYMBOLS.map(function (s) {
        return '<button type="button" class="btn btn-outline btn-sm" data-sym="' + s + '">' + s + "</button>";
      }).join("");
      symHost.addEventListener("click", function (e) {
        var b = e.target.closest("[data-sym]");
        if (!b) return;
        var el = { id: makeId("sym"), type: "shape", shapeKind: "star", glyph: b.getAttribute("data-sym"), xMm: 0, yMm: 0, widthMm: 5, heightMm: 5, strokeWidth: 1, locked: false, visible: true };
        doc.elements.push(el); ui.selectedId = el.id; pushHistory(); syncAllUI(); render();
      });
    }

    // Layers Selection
    document.getElementById("studioLayersList").addEventListener("click", function (e) {
      var row = e.target.closest("[data-layer-id]");
      if (!row) return;
      ui.selectedId = row.getAttribute("data-layer-id");
      syncAllUI(); render();
    });

    // Guides, Zoom, Undo/Redo, Save, Share, Export
    document.getElementById("showGuidesCheck").addEventListener("change", function (e) { ui.showGuides = e.target.checked; render(); });
    document.getElementById("zoomInBtn").addEventListener("click", function () { ui.zoom = Math.min(1.6, Number((ui.zoom + 0.15).toFixed(2))); document.getElementById("zoomLevelLabel").textContent = Math.round(ui.zoom * 100) + "%"; render(); });
    document.getElementById("zoomOutBtn").addEventListener("click", function () { ui.zoom = Math.max(0.6, Number((ui.zoom - 0.15).toFixed(2))); document.getElementById("zoomLevelLabel").textContent = Math.round(ui.zoom * 100) + "%"; render(); });
    document.getElementById("studioQtyInput").addEventListener("input", function (e) { doc.quantity = Math.max(1, Math.min(500, parseInt(e.target.value, 10) || 1)); syncAllUI(); });
    document.getElementById("studioUndoBtn").addEventListener("click", undo);
    document.getElementById("studioRedoBtn").addEventListener("click", redo);
    document.getElementById("studioResetBtn").addEventListener("click", function () { loadTemplate("rs-enterprises-default"); });

    document.getElementById("studioSaveDesignBtn").addEventListener("click", function () {
      var rec = api ? api.saveDesignRecord(doc) : doc;
      var toast = document.getElementById("studioShareToast");
      if (toast) {
        toast.style.display = "block";
        toast.textContent = "Saved design reference: " + rec.designRef;
      }
      renderSavedDesignsList();
    });

    document.getElementById("studioShareBtn").addEventListener("click", function () {
      var rec = api ? api.saveDesignRecord(doc) : doc;
      var shareUrl = window.location.origin + window.location.pathname + "?design=" + encodeURIComponent(rec.designRef);
      var toast = document.getElementById("studioShareToast");
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(shareUrl).catch(function () {});
      }
      if (toast) {
        toast.style.display = "block";
        toast.innerHTML = "Shareable Design Link (copied): <br><code>" + u.escapeHtml(shareUrl) + "</code>";
      }
    });

    document.getElementById("exportPngBtn").addEventListener("click", exportProductionPng);
    document.getElementById("exportPdfBtn").addEventListener("click", exportProductionPdf);
    document.getElementById("exportSvgBtn").addEventListener("click", exportProductionSvg);

    // Size Chart Modal
    var scBtn = document.getElementById("openSizeChartBtn");
    var scModal = document.getElementById("sizeChartModal");
    var scClose = document.getElementById("closeSizeChartModalBtn");
    if (scBtn && scModal) scBtn.addEventListener("click", function () { scModal.classList.add("open"); });
    if (scClose && scModal) scClose.addEventListener("click", function () { scModal.classList.remove("open"); });

    // Order Review Modal + Razorpay Checkout
    var revModal = document.getElementById("orderReviewModal");
    var openRevBtn = document.getElementById("openOrderReviewBtn");
    var closeRevBtn = document.getElementById("closeOrderReviewBtn");
    var rzpPayBtn = document.getElementById("revRazorpayPayBtn");
    var rzpState = { enabled: false, keyId: "" };

    if (api && typeof api.getRazorpayConfig === "function") {
      api.getRazorpayConfig().then(function (rz) {
        if (rz && rz.enabled && rz.keyId) {
          rzpState.enabled = true;
          rzpState.keyId = rz.keyId;
        }
      });
    }

    function loadRazorpayCheckoutScript() {
      return new Promise(function (resolve, reject) {
        if (window.Razorpay) { resolve(window.Razorpay); return; }
        var s = document.createElement("script");
        s.src = "https://checkout.razorpay.com/v1/checkout.js";
        s.onload = function () { resolve(window.Razorpay); };
        s.onerror = function () { reject(new Error("Failed to load Razorpay Checkout")); };
        document.head.appendChild(s);
      });
    }

    function buildReviewOrderPayload() {
      var name = document.getElementById("revCustName").value.trim();
      var phone = document.getElementById("revCustPhone").value.trim();
      var company = document.getElementById("revCustCompany").value.trim();
      var delivery = document.getElementById("revDelivery").value;
      var notes = document.getElementById("revNotes").value.trim();

      var savedDesign = api ? api.saveDesignRecord(doc) : doc;
      var off = document.createElement("canvas");
      renderStampArtwork(off, true, "clean");
      var pngDataUrl = off.toDataURL("image/png");

      var sz = getSize(), ink = getInk(), kind = getKind();
      var amountNum = sz.mrp === null || sz.mrp === undefined ? null : sz.mrp * doc.quantity;
      var totalStr = amountNum === null ? "Ask for price" : cfg.currency + amountNum;
      var clientOrderId = "ORD-" + Date.now().toString(36).toUpperCase();
      var secureLink = window.location.origin + window.location.pathname + "?design=" + encodeURIComponent(savedDesign.designRef);
      var textLines = doc.elements.filter(function (el) { return el.type === "text" || el.type === "curved-text"; }).map(function (el) { return el.text; });

      var waMsg = [
        "Hello R.S Enterprises,",
        "",
        "I would like to order a customised stamp.",
        "",
        "Order ID: " + clientOrderId,
        "Stamp Model: " + kind.name + " (" + sz.sizeName + " / " + sz.typeName + ")",
        "Size: " + sz.dimensions,
        "Ink Colour: " + ink.name,
        "Quantity: " + doc.quantity,
        "Total: " + totalStr,
        "",
        "Stamp Text: " + textLines.join(" | "),
        "Customer Name: " + name,
        "Customer Phone: " + phone,
        "Fulfilment: " + delivery,
        "Design Preview: " + secureLink,
        "Additional Instructions: " + (notes || "None"),
        "",
        "Please confirm availability and preparation time."
      ].join("\n");

      return {
        savedDesign: savedDesign,
        amountNum: amountNum,
        totalStr: totalStr,
        waMsg: waMsg,
        orderData: {
          id: clientOrderId,
          designRef: savedDesign.designRef,
          type: "Stamp Order",
          status: "New Enquiry",
          approvalStatus: "Customer Checked",
          name: name,
          phone: phone,
          company: company,
          delivery: delivery,
          stampSize: sz.sizeName + " (" + sz.typeName + ")",
          dimensions: sz.dimensions,
          inkColor: ink.name,
          stampKind: kind.name,
          quantity: doc.quantity,
          unitPrice: u.formatMRP(sz.mrp),
          totalPrice: totalStr,
          textLines: textLines,
          stampImage: pngDataUrl,
          designUrl: secureLink,
          summary: sz.typeName + " (" + sz.dimensions + ") · " + ink.name + " · Qty " + doc.quantity + " · " + totalStr,
          details: waMsg
        }
      };
    }

    if (openRevBtn && revModal) {
      openRevBtn.addEventListener("click", function () {
        var off = document.createElement("canvas");
        renderStampArtwork(off, true, "clean");
        document.getElementById("reviewPreviewImg").src = off.toDataURL("image/png");
        var sz = getSize(), ink = getInk(), kind = getKind();
        var totalStr = sz.mrp === null || sz.mrp === undefined ? "Ask for price" : cfg.currency + sz.mrp * doc.quantity;
        var enteredTexts = doc.elements.filter(function (e) { return e.type === "text" || e.type === "curved-text"; }).map(function (e) { return e.text; });
        document.getElementById("reviewSpecsSummary").innerHTML =
          "<strong>Design Ref:</strong> " + u.escapeHtml(doc.designRef) + "<br>" +
          "<strong>Model:</strong> " + u.escapeHtml(kind.name) + "<br>" +
          "<strong>Size:</strong> " + u.escapeHtml(sz.sizeName + " (" + sz.typeName + " — " + sz.dimensions + ")") + "<br>" +
          "<strong>Ink:</strong> " + u.escapeHtml(ink.name) + " &middot; <strong>Qty:</strong> " + doc.quantity + "<br>" +
          "<strong>Unit M.R.P.:</strong> " + u.formatMRP(sz.mrp) + " &middot; <strong>Total:</strong> <strong>" + u.escapeHtml(totalStr) + "</strong><br>" +
          "<strong>Text:</strong> " + u.escapeHtml(enteredTexts.join(" / "));
        document.getElementById("reviewOrderResult").style.display = "none";
        if (rzpPayBtn) {
          var canPayOnline = rzpState.enabled && sz.mrp !== null && sz.mrp !== undefined;
          rzpPayBtn.style.display = canPayOnline ? "inline-flex" : "none";
          if (canPayOnline) rzpPayBtn.textContent = "Pay " + totalStr + " via Razorpay (UPI / Card)";
        }
        revModal.classList.add("open");
      });
    }
    if (closeRevBtn && revModal) closeRevBtn.addEventListener("click", function () { revModal.classList.remove("open"); });

    // Razorpay Online Payment Handler
    var revForm = document.getElementById("reviewOrderForm");
    if (rzpPayBtn && revForm) {
      rzpPayBtn.addEventListener("click", async function () {
        if (!revForm.reportValidity()) return;
        var resEl = document.getElementById("reviewOrderResult");
        rzpPayBtn.disabled = true;
        rzpPayBtn.textContent = "Preparing Razorpay Checkout...";
        try {
          var built = buildReviewOrderPayload();
          var submitRes = await api.submitOrder(built.orderData);
          var serverOrderId = (submitRes && submitRes.orderId) || built.orderData.id;
          var rzpOrder = await api.createRazorpayOrder(serverOrderId, built.amountNum);
          if (!rzpOrder || !rzpOrder.ok) {
            throw new Error((rzpOrder && rzpOrder.error) || "Could not initialize Razorpay order.");
          }
          var RazorpayCtor = await loadRazorpayCheckoutScript();
          var waUrlPaid = u.buildWhatsAppUrl(built.waMsg + "\n\nPayment Status: Paid Online via Razorpay");
          var rzp = new RazorpayCtor({
            key: rzpOrder.keyId,
            amount: rzpOrder.amountPaise,
            currency: rzpOrder.currency || "INR",
            name: cfg.business.name,
            description: built.orderData.stampSize + " x " + built.orderData.quantity,
            order_id: rzpOrder.razorpayOrderId,
            prefill: {
              name: built.orderData.name,
              contact: built.orderData.phone
            },
            theme: { color: "#0B1F3A" },
            handler: async function (response) {
              var ver = await api.verifyRazorpayPayment({
                orderId: serverOrderId,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature
              });
              if (resEl) {
                resEl.style.display = "block";
                resEl.className = ver && ver.ok ? "alert-success mt-2" : "alert-warn mt-2";
                resEl.innerHTML = (ver && ver.ok
                  ? "<strong>Payment Confirmed (" + u.escapeHtml(serverOrderId) + ")</strong><p class='text-sm mt-1 mb-2'>Razorpay Payment ID: <code>" + u.escapeHtml(response.razorpay_payment_id) + "</code>. Your order is approved for production.</p>"
                  : "<strong>Payment verification issue</strong><p class='text-sm mt-1 mb-2'>" + u.escapeHtml((ver && ver.error) || "Contact +917814432355") + "</p>") +
                  '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
                  '  <a class="btn btn-whatsapp btn-sm" target="_blank" rel="noopener" href="' + waUrlPaid + '">Notify on WhatsApp (+917814432355)</a>' +
                  '  <button type="button" class="btn btn-outline btn-sm" id="revDownloadPngPaidBtn">Download Artwork PNG</button>' +
                  "</div>";
                var dlPaid = document.getElementById("revDownloadPngPaidBtn");
                if (dlPaid) dlPaid.addEventListener("click", exportProductionPng);
              }
            }
          });
          rzp.open();
        } catch (err) {
          if (resEl) {
            resEl.style.display = "block";
            resEl.className = "alert-warn mt-2";
            resEl.textContent = err.message || "Razorpay checkout unavailable. You can use WhatsApp Order below.";
          }
        } finally {
          rzpPayBtn.disabled = false;
          var sz = getSize();
          var totalStr = sz.mrp == null ? "" : cfg.currency + sz.mrp * doc.quantity;
          rzpPayBtn.textContent = "Pay " + totalStr + " via Razorpay (UPI / Card)";
        }
      });
    }

    // Order Review Submission -> Save Design + Backend Order + WhatsApp Message
    if (revForm) {
      revForm.addEventListener("submit", function (e) {
        e.preventDefault();
        var built = buildReviewOrderPayload();
        if (!built.orderData.name || !built.orderData.phone) return;
        var waUrl = u.buildWhatsAppUrl(built.waMsg);
        if (api) api.submitOrder(built.orderData);

        var resEl = document.getElementById("reviewOrderResult");
        if (resEl) {
          resEl.style.display = "block";
          resEl.className = "alert-success mt-2";
          resEl.innerHTML =
            "<strong>Order Saved (" + u.escapeHtml(built.orderData.id) + ") — Status: Awaiting Confirmation</strong>" +
            "<p class='text-sm mt-1 mb-2'>Your design reference (" + u.escapeHtml(built.savedDesign.designRef) + ") has been recorded. Send the order details on WhatsApp below to confirm ready time with R.S Enterprises.</p>" +
            '<div style="display:flex;flex-wrap:wrap;gap:8px;">' +
            '  <a class="btn btn-whatsapp btn-sm" target="_blank" rel="noopener" href="' + waUrl + '">Open WhatsApp (+917814432355)</a>' +
            '  <button type="button" class="btn btn-outline btn-sm" id="revDownloadPngBtn">Download Artwork PNG</button>' +
            "</div>";
          document.getElementById("revDownloadPngBtn").addEventListener("click", exportProductionPng);
        }

        if (window.open) window.open(waUrl, "_blank", "noopener");
      });
    }

    // Keyboard shortcuts
    document.addEventListener("keydown", function (e) {
      var tag = document.activeElement && document.activeElement.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); undo(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); redo(); }
      else if (e.key === "Delete" || e.key === "Backspace") {
        var sel = getSelectedElement();
        if (sel && !sel.locked) {
          doc.elements = doc.elements.filter(function (x) { return x.id !== sel.id; });
          ui.selectedId = null; pushHistory(); syncAllUI(); render();
        }
      } else if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].indexOf(e.key) !== -1) {
        var el = getSelectedElement();
        if (el && !el.locked && el.type !== "curved-text") {
          e.preventDefault();
          if (e.key === "ArrowUp") el.yMm -= 0.5;
          if (e.key === "ArrowDown") el.yMm += 0.5;
          if (e.key === "ArrowLeft") el.xMm -= 0.5;
          if (e.key === "ArrowRight") el.xMm += 0.5;
          render();
        }
      }
    });

    bindCanvasInteractions();

    // Load initial state from URL params or draft
    var params = new URLSearchParams(window.location.search);
    var qDesign = params.get("design");
    var qTpl = params.get("template");
    var qSize = params.get("size");
    var qText = params.get("text");
    var qInk = params.get("ink");

    if (qDesign && api) {
      api.getDesignByRef(qDesign).then(function (found) {
        if (found) {
          doc = found;
          ui.selectedId = doc.elements[0] ? doc.elements[0].id : null;
          pushHistory(); syncAllUI(); render();
        } else {
          loadTemplate("rs-enterprises-default");
        }
      });
    } else if (qTpl) {
      loadTemplate(qTpl);
    } else {
      loadTemplate("rs-enterprises-default");
      if (qSize && cfg.stampSizes.some(function (s) { return s.id === qSize; })) doc.sizeId = qSize;
      if (qInk && cfg.inkColors.some(function (c) { return c.id === qInk; })) doc.inkColorId = qInk;
      if (qText && doc.elements[0]) doc.elements[0].text = qText;
      syncAllUI(); render();
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(render);
    }
  }

  return { init: init };
})();

document.addEventListener("DOMContentLoaded", function () {
  window.RS_STAMP_STUDIO.init();
});
