/**
 * ============================================================================
 * R.S ENTERPRISES — INTERACTIVE 3D STAMP PRODUCT EXPERIENCE (Three.js)
 * ============================================================================
 * Modelled after the Sun Stamper pre-ink body (images/sun-stamper-hero.webp):
 * navy rounded grip, red collar band, clear acrylic lower skirt, black die
 * core, soft studio lighting, contact shadow, and 6-second stamping animation.
 * Includes a clean static fallback for reduced-motion or no-WebGL devices.
 * ============================================================================
 */

(function () {
  var cfg = window.RS_CONFIG;
  var state = {
    inkId: "blue",
    sampleText: "R.S ENTERPRISES",
    subText: "BADDI • H.P.",
    isAnimating: false,
    animStart: 0,
    impressionAlpha: 1,
    yaw: -0.45,
    pitch: 0.25,
    dragging: false,
    lastX: 0,
    lastY: 0
  };

  function getInk() {
    var list = cfg.inkColors || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === state.inkId) return list[i];
    }
    return list[0];
  }

  function paintImpressionCanvas(impCanvas, alpha) {
    var ctx = impCanvas.getContext("2d");
    var ink = getInk();
    impCanvas.width = 512;
    impCanvas.height = 256;

    // Crisp off-white paper card background
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, 512, 256);

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.strokeStyle = ink.hex;
    ctx.fillStyle = ink.hex;

    // Double border matching Sun Stamper hero reference
    ctx.lineWidth = 6;
    ctx.strokeRect(24, 34, 464, 188);
    ctx.lineWidth = 2.5;
    ctx.strokeRect(34, 44, 444, 168);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "800 38px 'Plus Jakarta Sans', Arial, sans-serif";
    ctx.fillText((state.sampleText || "R.S ENTERPRISES").slice(0, 26), 256, 110, 420);

    ctx.font = "700 22px 'Plus Jakarta Sans', Arial, sans-serif";
    ctx.fillText(state.subText || "BADDI • H.P.", 256, 162, 420);
    ctx.restore();
  }

  function updateContinueLink() {
    var btn = document.getElementById("heroContinueCreatorBtn");
    if (!btn) return;
    btn.href =
      "creator.html?text=" +
      encodeURIComponent(state.sampleText || "R.S ENTERPRISES") +
      "&ink=" +
      encodeURIComponent(state.inkId);
  }

  function showStaticFallback() {
    var fb = document.getElementById("hero3dFallback");
    var canvas = document.getElementById("heroStamp3dCanvas");
    if (fb) fb.style.display = "flex";
    if (canvas) canvas.style.display = "none";
  }

  function initControls(onChange) {
    var dotsHost = document.getElementById("hero3dInkDots");
    if (dotsHost) {
      dotsHost.innerHTML = cfg.inkColors
        .map(function (c) {
          var cls = c.id === state.inkId ? "ink-dot-btn active" : "ink-dot-btn";
          return (
            '<button type="button" class="' +
            cls +
            '" data-hero-ink="' +
            c.id +
            '" style="background:' +
            c.hex +
            '" title="' +
            c.name +
            ' Ink" aria-label="' +
            c.name +
            ' Ink"></button>'
          );
        })
        .join("");

      dotsHost.addEventListener("click", function (e) {
        var btn = e.target.closest("[data-hero-ink]");
        if (!btn) return;
        state.inkId = btn.getAttribute("data-hero-ink");
        dotsHost.querySelectorAll(".ink-dot-btn").forEach(function (b) {
          b.classList.toggle("active", b === btn);
        });
        updateContinueLink();
        if (onChange) onChange();
      });
    }

    var textInp = document.getElementById("hero3dTextInput");
    if (textInp) {
      textInp.addEventListener("input", function () {
        state.sampleText = textInp.value.trim() || "R.S ENTERPRISES";
        updateContinueLink();
        if (onChange) onChange();
      });
    }

    updateContinueLink();
  }

  async function init3D() {
    var canvasEl = document.getElementById("heroStamp3dCanvas");
    if (!canvasEl) return;

    var reducedMotion =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var fbEl = document.getElementById("hero3dFallback");

    if (reducedMotion) {
      initControls(null);
      showStaticFallback();
      return;
    }

    var THREE;
    try {
      THREE = await import("./vendor/three.module.js");
    } catch (err) {
      initControls(null);
      showStaticFallback();
      return;
    }

    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, alpha: true });
    } catch (e) {
      initControls(null);
      showStaticFallback();
      return;
    }

    if (fbEl) fbEl.style.display = "none";
    canvasEl.style.display = "block";

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(36, canvasEl.clientWidth / Math.max(1, canvasEl.clientHeight), 0.1, 100);
    camera.position.set(0, 3.1, 5.4);
    camera.lookAt(0, 0.45, 0);

    // Studio Lighting
    var hemi = new THREE.HemisphereLight(0xffffff, 0xdbeafe, 1.15);
    scene.add(hemi);

    var keyLight = new THREE.DirectionalLight(0xffffff, 1.45);
    keyLight.position.set(3.5, 6.2, 4.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 16;
    keyLight.shadow.camera.left = -3.5;
    keyLight.shadow.camera.right = 3.5;
    keyLight.shadow.camera.top = 3.5;
    keyLight.shadow.camera.bottom = -3.5;
    scene.add(keyLight);

    var fillLight = new THREE.DirectionalLight(0xeef4ff, 0.65);
    fillLight.position.set(-4, 3, -2);
    scene.add(fillLight);

    // Studio floor
    var floorGeo = new THREE.PlaneGeometry(16, 16);
    var floorMat = new THREE.ShadowMaterial({ opacity: 0.16 });
    var floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    scene.add(floor);

    // Paper sheet with live CanvasTexture
    var impCanvas = document.createElement("canvas");
    paintImpressionCanvas(impCanvas, 1);
    var paperTex = new THREE.CanvasTexture(impCanvas);
    paperTex.anisotropy = 4;

    var paperMesh = new THREE.Mesh(
      new THREE.BoxGeometry(3.1, 0.03, 1.65),
      new THREE.MeshStandardMaterial({ map: paperTex, roughness: 0.85, metalness: 0.0 })
    );
    paperMesh.position.set(0, 0.015, 0.35);
    paperMesh.receiveShadow = true;
    paperMesh.castShadow = true;
    scene.add(paperMesh);

    // Build Rounded Rectangle Extrude helper
    function makeRoundedRectShape(w, d, r) {
      var s = new THREE.Shape();
      var hw = w / 2;
      var hd = d / 2;
      s.moveTo(-hw + r, -hd);
      s.lineTo(hw - r, -hd);
      s.quadraticCurveTo(hw, -hd, hw, -hd + r);
      s.lineTo(hw, hd - r);
      s.quadraticCurveTo(hw, hd, hw - r, hd);
      s.lineTo(-hw + r, hd);
      s.quadraticCurveTo(-hw, hd, -hw, hd - r);
      s.lineTo(-hw, -hd + r);
      s.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
      return s;
    }

    // Main Stamp Group (modelled on Sun Stamper navy/red/clear-base photo)
    var stageGroup = new THREE.Group();
    scene.add(stageGroup);

    var stampGroup = new THREE.Group();
    stageGroup.add(stampGroup);

    // Clear Acrylic Lower Base
    var baseShape = makeRoundedRectShape(1.92, 0.92, 0.14);
    var acrylicGeo = new THREE.ExtrudeGeometry(baseShape, {
      depth: 0.42,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 3
    });
    acrylicGeo.rotateX(Math.PI / 2);
    var acrylicMat = new THREE.MeshPhysicalMaterial({
      color: 0xeff6ff,
      transparent: true,
      opacity: 0.42,
      roughness: 0.12,
      metalness: 0.05
    });
    var acrylicMesh = new THREE.Mesh(acrylicGeo, acrylicMat);
    acrylicMesh.position.y = 0.45;
    acrylicMesh.castShadow = true;
    stampGroup.add(acrylicMesh);

    // Inner Rubber Ink Pad Core (tinted subtly with chosen ink)
    var padGeo = new THREE.BoxGeometry(1.62, 0.32, 0.68);
    var padMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    var padMesh = new THREE.Mesh(padGeo, padMat);
    padMesh.position.y = 0.22;
    stampGroup.add(padMesh);

    // Red Signature Collar Ring
    var redShape = makeRoundedRectShape(1.94, 0.94, 0.15);
    var redGeo = new THREE.ExtrudeGeometry(redShape, {
      depth: 0.09,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2
    });
    redGeo.rotateX(Math.PI / 2);
    var redMesh = new THREE.Mesh(
      redGeo,
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3, metalness: 0.08 })
    );
    redMesh.position.y = 0.56;
    redMesh.castShadow = true;
    stampGroup.add(redMesh);

    // Deep Navy Ergonomic Top Body
    var topShape = makeRoundedRectShape(1.96, 0.96, 0.22);
    var topGeo = new THREE.ExtrudeGeometry(topShape, {
      depth: 0.72,
      bevelEnabled: true,
      bevelThickness: 0.12,
      bevelSize: 0.08,
      bevelSegments: 5
    });
    topGeo.rotateX(Math.PI / 2);
    var navyMat = new THREE.MeshStandardMaterial({
      color: 0x0b1f3a,
      roughness: 0.26,
      metalness: 0.12
    });
    var topMesh = new THREE.Mesh(topGeo, navyMat);
    topMesh.position.y = 1.32;
    topMesh.castShadow = true;
    stampGroup.add(topMesh);

    // Side Protective Cap resting on studio surface
    var capShape = makeRoundedRectShape(1.98, 0.98, 0.16);
    var capGeo = new THREE.ExtrudeGeometry(capShape, {
      depth: 0.28,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2
    });
    capGeo.rotateX(Math.PI / 2);
    var capMesh = new THREE.Mesh(capGeo, navyMat);
    capMesh.position.set(1.95, 0.28, -0.75);
    capMesh.rotation.y = -0.35;
    capMesh.castShadow = true;
    capMesh.receiveShadow = true;
    scene.add(capMesh);

    // Resting pose slightly behind paper so impression is visible
    stampGroup.position.set(0, 0.72, -0.35);

    function refreshMaterials() {
      var ink = getInk();
      padMat.color.set(ink.darkHex || ink.hex);
      paintImpressionCanvas(impCanvas, state.impressionAlpha);
      paperTex.needsUpdate = true;
    }

    initControls(refreshMaterials);
    refreshMaterials();

    // Pointer Drag Orbit
    canvasEl.addEventListener("pointerdown", function (e) {
      state.dragging = true;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
    });
    window.addEventListener("pointermove", function (e) {
      if (!state.dragging) return;
      var dx = e.clientX - state.lastX;
      var dy = e.clientY - state.lastY;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
      state.yaw += dx * 0.008;
      state.pitch = Math.max(-0.25, Math.min(0.45, state.pitch + dy * 0.005));
    });
    window.addEventListener("pointerup", function () {
      state.dragging = false;
    });

    function triggerStampAnimation() {
      state.isAnimating = true;
      state.animStart = performance.now();
      state.impressionAlpha = 0.05;
      refreshMaterials();
    }

    var tryBtn = document.getElementById("heroTryStampBtn");
    if (tryBtn) {
      tryBtn.addEventListener("click", triggerStampAnimation);
    }

    function resizeRenderer() {
      var w = canvasEl.clientWidth;
      var h = canvasEl.clientHeight;
      if (w > 0 && h > 0) {
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
    }
    resizeRenderer();
    window.addEventListener("resize", resizeRenderer);

    // Ease helper
    function easeInOut(t) {
      return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    }

    // Auto-run 1 welcoming stamp animation 700ms after load
    setTimeout(triggerStampAnimation, 700);

    function animate(now) {
      requestAnimationFrame(animate);

      if (!state.dragging && !state.isAnimating) {
        state.yaw += 0.0025;
      }

      if (state.isAnimating) {
        // 6-second physically believable stamping cycle
        var elapsed = (now - state.animStart) / 1000;
        var dur = 6.0;
        if (elapsed >= dur) {
          state.isAnimating = false;
          state.impressionAlpha = 1;
          stampGroup.position.set(0, 0.72, -0.35);
          stampGroup.rotation.x = 0;
          refreshMaterials();
        } else if (elapsed < 1.2) {
          // 1. Move smoothly above paper center
          var p1 = easeInOut(elapsed / 1.2);
          stampGroup.position.set(0, 0.72 + p1 * 0.35, -0.35 + p1 * 0.7);
          stampGroup.rotation.x = p1 * 0.04;
        } else if (elapsed < 2.2) {
          // 2. Press down onto paper
          var p2 = easeInOut((elapsed - 1.2) / 1.0);
          stampGroup.position.set(0, 1.07 - p2 * 1.03, 0.35);
          stampGroup.rotation.x = 0.04 * (1 - p2);
        } else if (elapsed < 2.9) {
          // 3. Firm contact + ink transfers onto paper
          var p3 = (elapsed - 2.2) / 0.7;
          stampGroup.position.set(0, 0.03 + Math.sin(p3 * Math.PI) * -0.015, 0.35);
          if (state.impressionAlpha < 1) {
            state.impressionAlpha = Math.min(1, 0.25 + p3 * 0.85);
            refreshMaterials();
          }
        } else if (elapsed < 4.5) {
          // 4. Lift smoothly up and back to showcase impression
          var p4 = easeInOut((elapsed - 2.9) / 1.6);
          stampGroup.position.set(0, 0.03 + p4 * 0.69, 0.35 - p4 * 0.7);
          state.impressionAlpha = 1;
        } else {
          // 5. Hold clean resting pose
          stampGroup.position.set(0, 0.72, -0.35);
        }
      } else {
        stampGroup.position.y = 0.72 + Math.sin(now * 0.002) * 0.03;
      }

      stageGroup.rotation.y = state.yaw * 0.38;
      stageGroup.rotation.x = state.pitch * 0.25;
      renderer.render(scene, camera);
    }

    requestAnimationFrame(animate);
  }

  document.addEventListener("DOMContentLoaded", init3D);
})();
