/* =========================================================
   AI Smart Energy Guardian — Continuous 30fps Zig-Zag Canvas
   ========================================================= */

const ANIMATION_CONFIG = {
  totalFrames: 241, // Matches Enhanced_4K_Frames (241 RGBA 4K WebP frames)
  framePath: (i) => `frames/frame_${String(i).padStart(4, '0')}.webp`,
  frameLerp: 0.22,
  positionLerp: 0.18,
  rightAnchorX: 0.75, // Right stage with generous center clearance
  leftAnchorX: 0.25,  // Left stage with generous center clearance
};

(function initScrollAnimation() {
  const canvas = document.getElementById('hardware-canvas');
  const preloaderEl = document.getElementById('preloader');
  const preloaderBrand = document.getElementById('preloader-brand');
  const homeCalloutEl = document.getElementById('home-product-callout');
  const mobileHudTag = document.getElementById('mobile-hud-tag');
  const mobileHudName = document.getElementById('mobile-hud-name');
  let lastMobileHudKey = '';

  if (!canvas) return;
  const ctx =
    canvas.getContext('2d', { alpha: false, desynchronized: true }) ||
    canvas.getContext('2d', { alpha: false });
  if (!ctx) return;

  const SECTION_SPECS = [
    { id: 'home', title: 'Product Reveal' },
    { id: 'about', title: 'Enclosure Disassembly' },
    { id: 'experience', title: 'Internal Hardware Separation' },
    { id: 'education', title: 'PCB Component Disassembly' },
    { id: 'services', title: 'Bare PCB Showcase' },
    { id: 'project', title: 'Complete Product Reassembly' },
    { id: 'contact', title: 'Final Power-On & Hero Shot' },
  ];

  const sectionEls = SECTION_SPECS.map((s) => document.getElementById(s.id)).filter(Boolean);
  if (sectionEls.length === 0) return;

  const TOTAL_FRAMES = ANIMATION_CONFIG.totalFrames;
  const loadedFrames = new Array(TOTAL_FRAMES + 1).fill(null);

  let cssWidth = window.innerWidth;
  let cssHeight = window.innerHeight;
  let sectionAnchors = [];
  let sectionTops = [];
  let maxScroll = 1;

  let targetFrame = 1;
  let currentFrame = 1;
  let lastDrawnFrame = -1;

  let targetX = getInitialAnchorX();
  let currentX = targetX;
  let lastDrawnX = -1;

  let globalProgress = 0;
  let lastDrawnProgress = -1;

  let needsRedraw = true;
  let fallbackMode = false;
  let fallbackImage = null;
  let lenisInstance = null;
  let lastHudX = -1;
  let lastHudY = -1;

  const staticTraceCanvas =
    typeof document.createElement === 'function' ? document.createElement('canvas') : null;
  const staticTraceCtx = staticTraceCanvas ? staticTraceCanvas.getContext('2d') : null;
  let activeTraces = [];

  const prefersReducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FAN_RAD_PER_MS = (Math.PI * 2) / 7200; // Smooth slow 1 rev / 7.2s idle rotation
  const fanSpec = {
    cx: 2733 / 3840,
    cy: 1062 / 2160,
    rx: 78.5 / 3840,
    ry: 253 / 2160,
    hubCx: 2729 / 3840,
    hubCy: 1068 / 2160,
    hubRx: 40.5 / 3840,
    hubRy: 124.5 / 2160,
  };

  // Synchronized Iron Man HUD layer annotations across disassembly/reassembly stages
  const LAYER_HUD_STAGES = [
    {
      // Stage 1 (#home mobile): Exact same Iron Man callout content as desktop
      fStart: 1,
      fEnd: 21,
      mobileOnly: true,
      layers: [
        { u: 0.272, v: 0.155, dx: 0.10, dy: -0.11, dir: 1, w: 0.56, tag: 'MARK-I // 1-NODE EDGE METER', name: "World's First Appliance-Level Monitoring Energy Meter from 1 Node" },
      ],
    },
    {
      // Stage 2 (#about): Front bezel unscrewing & opening
      fStart: 22,
      fEnd: 49,
      layers: [
        { u: 0.28, v: 0.16, dx: 0.04, dy: -0.14, dir: 1, w: 0.24, tag: 'L1 // FRONT CHASSIS', name: 'Matte Industrial Bezel' },
        { u: 0.45, v: 0.78, dx: -0.05, dy: 0.14, dir: -1, w: 0.25, tag: 'L2 // TOUCH DISPLAY', name: 'Live Overview HMI Screen' },
        { u: 0.72, v: 0.47, dx: -0.04, dy: -0.22, dir: 1, w: 0.24, tag: 'THERMAL // EXHAUST', name: 'Active Side Cooling Fan' },
      ],
    },
    {
      // Stage 3 (#experience): Full 5-layer internal stack explosion
      fStart: 50,
      fEnd: 88,
      layers: [
        { u: 0.17, v: 0.15, dx: 0.04, dy: -0.13, dir: 1, w: 0.19, tag: 'L1 // FRONT BEZEL', name: 'Enclosure & 4x Bolts' },
        { u: 0.36, v: 0.80, dx: -0.04, dy: 0.14, dir: -1, w: 0.24, tag: 'L2 // TOUCH DISPLAY', name: 'Capacitive HMI Layer' },
        { u: 0.52, v: 0.21, dx: -0.08, dy: -0.28, dir: 1, w: 0.25, tag: 'L3 // CUSTOM PCB', name: 'High-Precision Circuit Board' },
        { u: 0.66, v: 0.64, dx: 0.03, dy: 0.27, dir: 1, w: 0.27, tag: 'L4 // OPTIMIZED FW', name: 'Edge AI Compute Architecture' },
        { u: 0.86, v: 0.16, dx: 0.04, dy: -0.14, dir: -1, w: 0.19, tag: 'L5 // REAR SHELL', name: 'Ventilated Thermal Case' },
      ],
    },
    {
      // Stage 4 (#education / #services): Bare PCB research architecture & optimized firmware
      fStart: 94,
      fEnd: 158,
      layers: [
        { u: 0.24, v: 0.34, dx: -0.02, dy: -0.27, dir: 1, w: 0.25, tag: 'ISOLATION // SAFETY', name: 'Galvanic Barrier & SMD' },
        { u: 0.50, v: 0.45, dx: 0.04, dy: -0.33, dir: 1, w: 0.30, tag: 'ENGINEERED PCB // R&D', name: 'Research-Based Engineered Board' },
        { u: 0.17, v: 0.72, dx: -0.01, dy: 0.19, dir: 1, w: 0.26, tag: 'CUSTOM HIGH-PRECISION', name: '3-Phase A / B / C & Neutral' },
        { u: 0.49, v: 0.88, dx: 0.04, dy: 0.08, dir: 1, w: 0.31, tag: 'FIRMWARE // OPTIMIZED ARCH', name: 'Deterministic Signal & DSP Stack' },
      ],
    },
    {
      // Stage 5 (#project transition): Stacked Compute & Custom Board reassembly
      fStart: 162,
      fEnd: 192,
      layers: [
        { u: 0.54, v: 0.14, dx: 0.03, dy: -0.11, dir: 1, w: 0.29, tag: 'TOP LAYER // FIRMWARE', name: 'Optimized Compute Architecture' },
        { u: 0.72, v: 0.74, dx: 0.02, dy: 0.17, dir: -1, w: 0.29, tag: 'BASE LAYER // CUSTOM PCB', name: 'High-Precision Circuit Board' },
      ],
    },
    {
      // Stage 6 (#project / #contact): Final housing lock & powered-on hero state
      fStart: 196,
      fEnd: 241,
      layers: [
        { u: 0.36, v: 0.16, dx: 0.04, dy: -0.14, dir: 1, w: 0.30, tag: 'FULL ASSEMBLY // OPTIMIZED', name: 'Custom Board + Real-Time Firmware' },
        { u: 0.23, v: 0.50, dx: 0.02, dy: 0.34, dir: 1, w: 0.25, tag: 'COOLING // ACTIVE', name: 'Side Exhaust Thermal Flow' },
      ],
    },
  ];

  // Normalized 45-degree PCB circuit trace blueprints matching diagonal corner cascade
  const RIGHT_TRACE_SPECS = [
    { y0: 0.17, x1: 0.87, dx: -0.04, x2: 0.72, alpha: 0.12, lw: 1.0, r: 2.0 },
    { y0: 0.21, x1: 0.89, dx: -0.03, x2: 0.67, alpha: 0.22, lw: 1.2, r: 2.8, pulse: true },
    { y0: 0.24, x1: 0.85, dx: 0.025, x2: 0.62, alpha: 0.10, lw: 1.0, r: 1.8 },
    { y0: 0.28, x1: 0.90, dx: -0.045, x2: 0.73, alpha: 0.26, lw: 1.4, r: 3.4, pulse: true },
    { y0: 0.31, x1: 0.83, dx: 0.035, x2: 0.56, alpha: 0.11, lw: 1.0, r: 1.6 },
    { y0: 0.36, x1: 0.92, dx: -0.06, x2: 0.78, alpha: 0.16, lw: 1.1, r: 2.2 },
    { y0: 0.39, x1: 0.86, dx: -0.035, x2: 0.51, dx2: -0.055, x3: 0.39, alpha: 0.24, lw: 1.35, r: 3.0, pulse: true },
    { y0: 0.43, x1: 0.89, dx: -0.045, x2: 0.68, alpha: 0.14, lw: 1.0, r: 2.2 },
    { y0: 0.47, x1: 0.84, dx: 0.03, x2: 0.53, alpha: 0.10, lw: 1.0, r: 1.8 },
    { y0: 0.52, x1: 0.88, dx: -0.065, x2: 0.69, alpha: 0.25, lw: 1.35, r: 3.2, pulse: true },
    { y0: 0.56, x1: 0.91, dx: -0.04, x2: 0.70, alpha: 0.12, lw: 1.0, r: 2.0 },
    { y0: 0.60, x1: 0.81, dx: 0.04, x2: 0.46, dx2: -0.04, x3: 0.33, alpha: 0.18, lw: 1.15, r: 2.4 },
    { y0: 0.64, x1: 0.87, dx: -0.05, x2: 0.62, alpha: 0.12, lw: 1.0, r: 1.8 },
    { y0: 0.69, x1: 0.90, dx: -0.055, x2: 0.48, dx2: 0.025, x3: 0.25, alpha: 0.28, lw: 1.45, r: 3.0, pulse: true },
    { y0: 0.74, x1: 0.84, dx: -0.04, x2: 0.58, alpha: 0.13, lw: 1.0, r: 2.0 },
    { y0: 0.79, x1: 0.88, dx: -0.065, x2: 0.52, dx2: -0.045, x3: 0.18, alpha: 0.22, lw: 1.25, r: 3.2, pulse: true },
    { y0: 0.84, x1: 0.82, dx: 0.045, x2: 0.64, dx2: -0.04, x3: 0.10, alpha: 0.28, lw: 1.5, r: 3.8, pulse: true },
    { y0: 0.89, x1: 0.86, dx: -0.055, x2: 0.62, dx2: 0.035, x3: 0.18, alpha: 0.22, lw: 1.3, r: 3.6, pulse: true },
    { y0: 0.93, x1: 0.79, dx: -0.045, x2: 0.34, alpha: 0.14, lw: 1.05, r: 2.0 },
  ];

  const LEFT_TRACE_SPECS = [
    { y0: 0.16, x1: 0.12, dx: 0.045, x2: 0.31, alpha: 0.12, lw: 1.0, r: 2.0 },
    { y0: 0.22, x1: 0.09, dx: 0.05, x2: 0.27, alpha: 0.20, lw: 1.25, r: 2.8, pulse: true },
    { y0: 0.29, x1: 0.15, dx: -0.03, x2: 0.36, alpha: 0.10, lw: 1.0, r: 1.8 },
    { y0: 0.38, x1: 0.08, dx: 0.045, x2: 0.24, alpha: 0.15, lw: 1.1, r: 2.2 },
    { y0: 0.72, x1: 0.11, dx: -0.04, x2: 0.29, alpha: 0.16, lw: 1.15, r: 2.4 },
    { y0: 0.81, x1: 0.14, dx: -0.05, x2: 0.37, alpha: 0.22, lw: 1.3, r: 3.0, pulse: true },
    { y0: 0.88, x1: 0.10, dx: -0.035, x2: 0.26, alpha: 0.13, lw: 1.0, r: 2.0 },
  ];

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeInOutCubic = (t) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  function isMobileLayout() {
    return window.innerWidth <= 900;
  }

  function getSectionAnchorX(index) {
    if (isMobileLayout()) return 0.5;
    return index % 2 === 0 ? ANIMATION_CONFIG.rightAnchorX : ANIMATION_CONFIG.leftAnchorX;
  }

  function getInitialAnchorX() {
    return isMobileLayout() ? 0.5 : ANIMATION_CONFIG.rightAnchorX;
  }

  function measureSections() {
    cssWidth = window.innerWidth;
    cssHeight = window.innerHeight;

    const docHeight = Math.max(
      document.body.scrollHeight,
      document.documentElement.scrollHeight
    );
    maxScroll = Math.max(1, docHeight - cssHeight);

    const count = sectionEls.length;
    const rawAnchors = sectionEls.map((el, i) => {
      if (i === 0) return 0;
      return Math.max(0, el.offsetTop - cssHeight * 0.15);
    });

    sectionAnchors = [];
    sectionTops = [];
    for (let i = 0; i < count; i++) {
      const minBound = i === 0 ? 0 : sectionAnchors[i - 1] + 40;
      const maxBound = Math.max(minBound, maxScroll - (count - i) * 40);
      sectionAnchors.push(Math.min(maxBound, Math.max(minBound, rawAnchors[i])));
      sectionTops.push(i === 0 ? 0 : Math.min(maxScroll, sectionEls[i].offsetTop));
    }

    updateTargetsFromScroll();
  }

  function updateTargetsFromScroll() {
    if (sectionAnchors.length === 0) return;

    const scrollY = Math.max(0, Math.min(maxScroll, window.scrollY));
    const count = sectionAnchors.length;

    let idx = 0;
    for (let i = count - 1; i >= 0; i--) {
      if (scrollY >= sectionAnchors[i]) {
        idx = i;
        break;
      }
    }

    const s0 = sectionAnchors[idx];
    const s1 = idx < count - 1 ? sectionAnchors[idx + 1] : maxScroll;
    const u = clamp01((scrollY - s0) / Math.max(1, s1 - s0));

    globalProgress = clamp01((idx + u) / count);
    targetFrame = 1 + globalProgress * (TOTAL_FRAMES - 1);

    if (homeCalloutEl) {
      const fadeEnd = Math.max(120, cssHeight * 0.22);
      const op = clamp01(1 - scrollY / fadeEnd);
      homeCalloutEl.style.opacity = String(op);
      homeCalloutEl.style.visibility = op <= 0.01 ? 'hidden' : 'visible';
      if (isMobileLayout() && (lastHudX !== -1 || lastHudY !== -1)) {
        homeCalloutEl.style.transform = '';
        lastHudX = -1;
        lastHudY = -1;
      }
    }

    if (isMobileLayout()) {
      targetX = 0.5;
      return;
    }

    // Complete Right <-> Left glide across section entry so text columns stay clear when section lands
    let chosenX = getSectionAnchorX(0);
    for (let i = 1; i < count; i++) {
      const prevTop = sectionTops[i - 1];
      const curTop = sectionTops[i];
      const transEnd = Math.max(prevTop + 60, curTop - cssHeight * 0.06);
      const transStart = Math.max(prevTop + 20, Math.min(transEnd - 20, curTop - cssHeight * 0.58));

      if (scrollY >= transStart && scrollY <= transEnd) {
        const t = clamp01((scrollY - transStart) / Math.max(1, transEnd - transStart));
        chosenX = lerp(getSectionAnchorX(i - 1), getSectionAnchorX(i), easeInOutCubic(t));
        break;
      }
      if (scrollY > transEnd) {
        chosenX = getSectionAnchorX(i);
      }
    }
    targetX = chosenX;
  }

  if (typeof window.Lenis === 'function') {
    lenisInstance = new window.Lenis({
      lerp: 0.15,
      smoothWheel: true,
      wheelMultiplier: 1.05,
    });

    if (window.gsap && window.ScrollTrigger) {
      window.gsap.registerPlugin(window.ScrollTrigger);
      lenisInstance.on('scroll', () => {
        window.ScrollTrigger.update();
        updateTargetsFromScroll();
      });
      window.gsap.ticker.add((time) => {
        lenisInstance.raf(time * 1000);
      });
      window.gsap.ticker.lagSmoothing(0);
    } else {
      lenisInstance.on('scroll', updateTargetsFromScroll);
      const lenisRaf = (time) => {
        lenisInstance.raf(time);
        requestAnimationFrame(lenisRaf);
      };
      requestAnimationFrame(lenisRaf);
    }
  }

  window.addEventListener('scroll', updateTargetsFromScroll, { passive: true });

  function scrollToElement(selector) {
    const el = document.querySelector(selector);
    if (!el) return;

    if (lenisInstance) {
      lenisInstance.scrollTo(el, { duration: 1.25 });
    } else {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }

  document.addEventListener('click', (e) => {
    const anchor = e.target.closest('a[href^="#"]');
    if (!anchor) return;
    const href = anchor.getAttribute('href');
    if (!href || href === '#') return;
    if (!document.querySelector(href)) return;

    e.preventDefault();
    scrollToElement(href);

    const menuIcon = document.querySelector('#menu-icon');
    const navbar = document.querySelector('.navbar');
    if (menuIcon && navbar) {
      menuIcon.classList.remove('bx-x');
      navbar.classList.remove('active');
    }
  });

  function resizeCanvas() {
    cssWidth = window.innerWidth;
    cssHeight = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);

    canvas.width = Math.max(1, Math.round(cssWidth * dpr));
    canvas.height = Math.max(1, Math.round(cssHeight * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (staticTraceCanvas && staticTraceCtx) {
      staticTraceCanvas.width = canvas.width;
      staticTraceCanvas.height = canvas.height;
      staticTraceCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      rebuildBgCircuitTraces();
    }

    measureSections();
    needsRedraw = true;
  }

  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('load', () => {
    measureSections();
    currentX = targetX;
    currentFrame = targetFrame;
    needsRedraw = true;
  });

  if (typeof ResizeObserver === 'function') {
    let measureRafPending = false;
    const bodyObserver = new ResizeObserver(() => {
      if (measureRafPending) return;
      measureRafPending = true;
      requestAnimationFrame(() => {
        measureRafPending = false;
        measureSections();
      });
    });
    bodyObserver.observe(document.body);
  }

  resizeCanvas();
  currentX = targetX;
  currentFrame = targetFrame;

  function isFrameReady(f) {
    if (!f) return false;
    if (typeof f.naturalWidth === 'number') {
      return f.complete && f.naturalWidth > 0;
    }
    return typeof f.width === 'number' && f.width > 0;
  }

  function findBestLoadedFrame(targetIdx) {
    const direct = loadedFrames[targetIdx];
    if (isFrameReady(direct)) return direct;

    for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
      const lower = targetIdx - offset;
      if (lower >= 1 && isFrameReady(loadedFrames[lower])) {
        return loadedFrames[lower];
      }
      const upper = targetIdx + offset;
      if (upper <= TOTAL_FRAMES && isFrameReady(loadedFrames[upper])) {
        return loadedFrames[upper];
      }
    }
    return null;
  }

  function featherEdges(drawX, drawY, drawW, drawH) {
    const edgeX = drawW * 0.06;
    const edgeY = drawH * 0.08;

    const leftGrad = ctx.createLinearGradient(drawX, 0, drawX + edgeX, 0);
    leftGrad.addColorStop(0, '#000000');
    leftGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = leftGrad;
    ctx.fillRect(drawX - 1, drawY - 1, edgeX + 2, drawH + 2);

    const rightGrad = ctx.createLinearGradient(drawX + drawW - edgeX, 0, drawX + drawW, 0);
    rightGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    rightGrad.addColorStop(1, '#000000');
    ctx.fillStyle = rightGrad;
    ctx.fillRect(drawX + drawW - edgeX - 1, drawY - 1, edgeX + 2, drawH + 2);

    const topGrad = ctx.createLinearGradient(0, drawY, 0, drawY + edgeY);
    topGrad.addColorStop(0, '#000000');
    topGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(drawX - 1, drawY - 1, drawW + 2, edgeY + 2);

    const bottomGrad = ctx.createLinearGradient(0, drawY + drawH - edgeY, 0, drawY + drawH);
    bottomGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    bottomGrad.addColorStop(1, '#000000');
    ctx.fillStyle = bottomGrad;
    ctx.fillRect(drawX - 1, drawY + drawH - edgeY - 1, drawW + 2, edgeY + 2);
  }

  function drawHomeExhaustFan(drawX, drawY, drawW, drawH, fanAngle, fanAlpha) {
    if (fanAlpha <= 0.005) return;

    const cx = drawX + fanSpec.cx * drawW;
    const cy = drawY + fanSpec.cy * drawH;
    const rx = fanSpec.rx * drawW;
    const ry = fanSpec.ry * drawH;
    const hcx = drawX + fanSpec.hubCx * drawW;
    const hcy = drawY + fanSpec.hubCy * drawH;
    const hrx = fanSpec.hubRx * drawW;
    const hry = fanSpec.hubRy * drawH;

    if (rx < 4 || ry < 10) return;

    ctx.save();
    ctx.globalAlpha = fanAlpha;

    // Annular clip: outer fan cavity squircle minus protruding stationary center hub
    const k = 0.64; // Matches the subtle rounded-aperture inner shroud wall without touching screws
    ctx.beginPath();
    ctx.moveTo(cx, cy - ry);
    ctx.bezierCurveTo(cx + rx * k, cy - ry, cx + rx, cy - ry * k, cx + rx, cy);
    ctx.bezierCurveTo(cx + rx, cy + ry * k, cx + rx * k, cy + ry, cx, cy + ry);
    ctx.bezierCurveTo(cx - rx * k, cy + ry, cx - rx, cy + ry * k, cx - rx, cy);
    ctx.bezierCurveTo(cx - rx, cy - ry * k, cx - rx * k, cy - ry, cx, cy - ry);
    ctx.closePath();

    // Inner stationary hub hole (explicit moveTo + counterclockwise so evenodd cuts cleanly)
    ctx.moveTo(hcx + hrx, hcy);
    ctx.ellipse(hcx, hcy, hrx, hry, 0, Math.PI * 2, 0, true);
    ctx.clip('evenodd');

    // Deep dark cavity backing so frozen static blades underneath disappear
    ctx.fillStyle = '#040506';
    ctx.fillRect(cx - rx - 2, cy - ry - 2, rx * 2 + 4, ry * 2 + 4);

    // Draw 7 slowly spinning swept matte blades inside perspective-foreshortened rotor plane
    const bladeCount = 7;
    const R = 100;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.transform(rx / R, -0.02 * (ry / R), 0, ry / R, 0, 0);

    for (let i = 0; i < bladeCount; i++) {
      const a0 = fanAngle + (i * Math.PI * 2) / bladeCount;
      // Studio key light comes from upper-right; adjust shading per blade orientation
      const midA = a0 + 0.25;
      const light = 0.5 + 0.5 * Math.cos(midA + 0.65);
      const baseTone = Math.round(14 + light * 28);
      const edgeTone = Math.round(32 + light * 52);

      ctx.save();
      ctx.rotate(a0);

      const bladeGrad = ctx.createLinearGradient(34, -8, 96, 38);
      bladeGrad.addColorStop(0, `rgb(${baseTone}, ${baseTone + 1}, ${baseTone + 3})`);
      bladeGrad.addColorStop(0.7, `rgb(${baseTone + 10}, ${baseTone + 10}, ${baseTone + 12})`);
      bladeGrad.addColorStop(1, `rgb(${edgeTone}, ${edgeTone}, ${edgeTone + 2})`);

      ctx.beginPath();
      ctx.moveTo(42, -11);
      ctx.quadraticCurveTo(72, -10, 102, 14);
      ctx.quadraticCurveTo(106, 28, 95, 42);
      ctx.quadraticCurveTo(68, 22, 42, 14);
      ctx.closePath();
      ctx.fillStyle = bladeGrad;
      ctx.fill();

      // Crisp matte leading-edge catchlight matching studio rim
      ctx.beginPath();
      ctx.moveTo(46, -9);
      ctx.quadraticCurveTo(74, -8, 101, 16);
      ctx.strokeStyle = `rgba(${edgeTone + 24}, ${edgeTone + 25}, ${edgeTone + 28}, ${0.22 + light * 0.42})`;
      ctx.lineWidth = 2.0;
      ctx.stroke();

      ctx.restore();
    }
    ctx.restore();

    // Inner bezel rim & protruding hub drop-shadow occlusion so blades sit naturally inside housing
    const outerVignette = ctx.createRadialGradient(
      cx,
      cy,
      ry * 0.55,
      cx,
      cy,
      ry * 1.05
    );
    outerVignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    outerVignette.addColorStop(0.84, 'rgba(0, 0, 0, 0.25)');
    outerVignette.addColorStop(1, 'rgba(0, 0, 0, 0.85)');
    ctx.fillStyle = outerVignette;
    ctx.fillRect(cx - rx - 2, cy - ry - 2, rx * 2 + 4, ry * 2 + 4);

    ctx.restore();
  }

  function getActiveHudStage(frameFloat) {
    const mobile = isMobileLayout();
    for (let i = 0; i < LAYER_HUD_STAGES.length; i++) {
      const st = LAYER_HUD_STAGES[i];
      if (st.mobileOnly && !mobile) continue;
      if (frameFloat >= st.fStart && frameFloat <= st.fEnd) {
        const fade = st.fStart === 1 ? 1 : 3.5;
        const inA = st.fStart === 1 ? 1 : clamp01((frameFloat - st.fStart) / fade);
        const outA = st.fEnd === TOTAL_FRAMES ? 1 : clamp01((st.fEnd - frameFloat) / fade);
        const alpha = Math.min(inA, outA);
        return alpha > 0.01 ? { stage: st, alpha } : null;
      }
    }
    return null;
  }

  function drawLayerHudOverlay(drawX, drawY, drawW, drawH, hudInfo, now) {
    if (!hudInfo || hudInfo.alpha <= 0.01 || drawW < 220) return;

    const { stage, alpha } = hudInfo;
    const mobile = isMobileLayout();
    const t = now || 0;
    const spin = prefersReducedMotion ? 0 : (t * 0.0011) % (Math.PI * 2);
    const pulsePos = prefersReducedMotion ? 0.5 : (t * 0.00055) % 1;

    ctx.save();
    ctx.globalAlpha = alpha;

    const tagSize = mobile ? 9.5 : Math.max(9.5, Math.min(11.5, drawW * 0.0155));
    const nameSize = mobile ? 11.2 : Math.max(11.5, Math.min(14, drawW * 0.019));
    const padX = 12;

    for (let i = 0; i < stage.layers.length; i++) {
      const l = stage.layers[i];
      const ax = drawX + l.u * drawW;
      const ay = drawY + l.v * drawH;
      let ex = ax + l.dx * drawW;
      let ey = ay + l.dy * drawH;
      const barW = mobile ? Math.max(112, Math.min(cssWidth * 0.44, l.w * drawW * 1.45)) : l.w * drawW;
      const isUp = l.dy < 0;

      if (mobile) {
        if (isUp) ey = Math.max(88, ey);
        else ey = Math.min(drawY + drawH + 34, ey);
        ex = Math.max(padX, Math.min(cssWidth - padX, ex));
      }

      let endX = ex + l.dir * barW;
      if (mobile) {
        endX = Math.max(padX, Math.min(cssWidth - padX, endX));
      }

      // Target lock reticle on hardware layer
      ctx.save();
      ctx.translate(ax, ay);
      ctx.beginPath();
      ctx.arc(0, 0, mobile ? 2.2 : 2.6, 0, Math.PI * 2);
      ctx.fillStyle = '#0ef';
      ctx.fill();

      ctx.rotate(spin * (i % 2 === 0 ? 1 : -1));
      ctx.setLineDash([6, 4.5]);
      ctx.beginPath();
      ctx.arc(0, 0, mobile ? 6.5 : 8.5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(0, 238, 255, 0.85)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Sharp angular Stark-HUD leader elbow + underline rule
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ex, ey);
      ctx.lineTo(endX, ey);
      ctx.strokeStyle = 'rgba(0, 238, 255, 0.56)';
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // Animated data pulse moving smoothly from reticle along the elbow to text terminal
      const len1 = Math.hypot(ex - ax, ey - ay);
      const len2 = Math.abs(endX - ex);
      const totalLen = len1 + len2;
      if (totalLen > 1 && !prefersReducedMotion) {
        const phase = (pulsePos + i * 0.19) % 1;
        const d = phase * totalLen;
        let px, py;
        if (d <= len1) {
          const r = d / Math.max(1, len1);
          px = ax + (ex - ax) * r;
          py = ay + (ey - ay) * r;
        } else {
          const r = (d - len1) / Math.max(1, len2);
          px = ex + (endX - ex) * r;
          py = ey;
        }
        ctx.beginPath();
        ctx.arc(px, py, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 238, 255, 0.25)';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(px, py, 1.8, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
      }

      // Diamond elbow joint + terminal cap tick
      ctx.fillStyle = '#0ef';
      ctx.fillRect(ex - 2, ey - 2, 4, 4);
      ctx.fillRect(endX - 1.5, ey - 1.5, 3, 3);

      // Fast crisp halo outline + sharp HUD typography (wrap cleanly on mobile so full text stays readable)
      const dirSign = endX >= ex ? 1 : -1;
      const shelfSpan = Math.abs(endX - ex);
      const textX = dirSign > 0 ? ex + 5 : ex - 5;
      const maxW = Math.max(40, shelfSpan - 6);
      ctx.textAlign = dirSign > 0 ? 'left' : 'right';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.92)';
      ctx.lineWidth = 3;

      ctx.font = `600 ${nameSize}px "Poppins", sans-serif`;
      let nameLines = [l.name];
      if (mobile && typeof ctx.measureText === 'function' && ctx.measureText(l.name).width > maxW) {
        const words = l.name.split(' ');
        const lines = [];
        let line = '';
        for (let wi = 0; wi < words.length; wi++) {
          const test = line ? `${line} ${words[wi]}` : words[wi];
          if (ctx.measureText(test).width > maxW && line) {
            lines.push(line);
            line = words[wi];
          } else {
            line = test;
          }
        }
        if (line) lines.push(line);
        nameLines = lines.slice(0, 3);
      }

      const lineH = nameSize + 2.5;
      if (isUp) {
        const bottomY = ey - 5;
        ctx.font = `600 ${nameSize}px "Poppins", sans-serif`;
        ctx.fillStyle = '#f8fafc';
        ctx.textBaseline = 'bottom';
        for (let li = 0; li < nameLines.length; li++) {
          const yPos = bottomY - (nameLines.length - 1 - li) * lineH;
          ctx.strokeText(nameLines[li], textX, yPos, maxW);
          ctx.fillText(nameLines[li], textX, yPos, maxW);
        }

        ctx.font = `700 ${tagSize}px ui-monospace, Consolas, monospace`;
        ctx.fillStyle = '#0ef';
        const tagY = bottomY - nameLines.length * lineH - 2;
        ctx.strokeText(l.tag, textX, tagY, maxW);
        ctx.fillText(l.tag, textX, tagY, maxW);
      } else {
        ctx.font = `700 ${tagSize}px ui-monospace, Consolas, monospace`;
        ctx.fillStyle = '#0ef';
        ctx.textBaseline = 'top';
        ctx.strokeText(l.tag, textX, ey + 6, maxW);
        ctx.fillText(l.tag, textX, ey + 6, maxW);

        ctx.font = `600 ${nameSize}px "Poppins", sans-serif`;
        ctx.fillStyle = '#f8fafc';
        for (let li = 0; li < nameLines.length; li++) {
          const yPos = ey + tagSize + 9 + li * lineH;
          ctx.strokeText(nameLines[li], textX, yPos, maxW);
          ctx.fillText(nameLines[li], textX, yPos, maxW);
        }
      }
    }

    ctx.restore();
  }

  function compileTrace(spec, fromLeft, w, h) {
    const pts = [];
    let curY = spec.y0 * h;
    if (fromLeft) {
      pts.push({ x: -6, y: curY });
      const x1 = spec.x1 * w;
      pts.push({ x: x1, y: curY });
      const d1 = spec.dx * w;
      const xElbow = x1 + Math.abs(d1);
      curY += d1;
      pts.push({ x: xElbow, y: curY });
      pts.push({ x: Math.max(xElbow + 24, spec.x2 * w), y: curY });
    } else {
      pts.push({ x: w + 6, y: curY });
      const x1 = spec.x1 * w;
      pts.push({ x: x1, y: curY });
      const d1 = spec.dx * w;
      const xElbow = x1 - Math.abs(d1);
      curY += d1;
      pts.push({ x: xElbow, y: curY });
      const x2 = Math.min(xElbow - 20, spec.x2 * w);
      pts.push({ x: x2, y: curY });
      if (typeof spec.dx2 === 'number' && typeof spec.x3 === 'number') {
        const d2 = spec.dx2 * w;
        const xElbow2 = x2 - Math.abs(d2);
        curY += d2;
        pts.push({ x: xElbow2, y: curY });
        pts.push({ x: Math.min(xElbow2 - 20, spec.x3 * w), y: curY });
      }
    }

    // Precompute polyline segment lengths for zero-allocation pulse travel
    const segs = [];
    let totalLen = 0;
    for (let i = 1; i < pts.length; i++) {
      const len = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      segs.push(len);
      totalLen += len;
    }

    return {
      pts,
      segs,
      totalLen,
      alpha: spec.alpha,
      lw: spec.lw,
      r: spec.r,
      pulse: !!spec.pulse,
      reverse: !fromLeft,
    };
  }

  function rebuildBgCircuitTraces() {
    if (!staticTraceCtx || !cssWidth || !cssHeight) return;
    activeTraces = [];

    for (let i = 0; i < RIGHT_TRACE_SPECS.length; i++) {
      activeTraces.push(compileTrace(RIGHT_TRACE_SPECS[i], false, cssWidth, cssHeight));
    }
    if (!isMobileLayout()) {
      for (let i = 0; i < LEFT_TRACE_SPECS.length; i++) {
        activeTraces.push(compileTrace(LEFT_TRACE_SPECS[i], true, cssWidth, cssHeight));
      }
    }

    staticTraceCtx.clearRect(0, 0, cssWidth, cssHeight);
    staticTraceCtx.lineCap = 'round';
    staticTraceCtx.lineJoin = 'round';

    for (let i = 0; i < activeTraces.length; i++) {
      const tr = activeTraces[i];
      const pts = tr.pts;
      if (pts.length < 2) continue;

      staticTraceCtx.beginPath();
      staticTraceCtx.moveTo(pts[0].x, pts[0].y);
      for (let j = 1; j < pts.length; j++) {
        staticTraceCtx.lineTo(pts[j].x, pts[j].y);
      }
      staticTraceCtx.strokeStyle = `rgba(0, 238, 255, ${tr.alpha})`;
      staticTraceCtx.lineWidth = tr.lw;
      staticTraceCtx.stroke();

      // Solder-pad terminal node dot
      const end = pts[pts.length - 1];
      const dotAlpha = Math.min(0.82, tr.alpha * 2.5);
      staticTraceCtx.beginPath();
      staticTraceCtx.arc(end.x, end.y, tr.r, 0, Math.PI * 2);
      staticTraceCtx.fillStyle = `rgba(0, 238, 255, ${dotAlpha})`;
      staticTraceCtx.fill();
    }
  }

  function drawBgCircuitTraces() {
    if (!staticTraceCanvas || activeTraces.length === 0) return;

    // Render crisp static pre-baked PCB traces behind the transparent-background product frame
    ctx.drawImage(staticTraceCanvas, 0, 0, cssWidth, cssHeight);
  }

  function drawHardwareImage(
    img,
    centerXRatio,
    scaleMultiplier,
    fanAngle,
    fanAlpha,
    frameIndex,
    hudInfo,
    now
  ) {
    const imgW = img.naturalWidth || img.width;
    const imgH = img.naturalHeight || img.height;
    if (!imgW || !imgH) return;

    const aspect = imgH / imgW;
    let drawW;

    if (isMobileLayout()) {
      drawW = Math.min(cssWidth * 0.96, (cssHeight * 0.44) / aspect);
    } else {
      drawW = Math.min(cssWidth * 0.5, (cssHeight * 0.84) / aspect);
    }

    drawW *= scaleMultiplier || 1;
    const drawH = drawW * aspect;

    const centerX = centerXRatio * cssWidth;
    const mobileCenterY = lerp(0.27, 0.36, clamp01((frameIndex - 1) / 24));
    const centerY = (isMobileLayout() ? mobileCenterY : 0.51) * cssHeight;

    const drawX = centerX - drawW * 0.5;
    const drawY = centerY - drawH * 0.5;

    ctx.drawImage(img, drawX, drawY, drawW, drawH);
    if (fanAlpha > 0.005) {
      drawHomeExhaustFan(drawX, drawY, drawW, drawH, fanAngle, fanAlpha);
    }
    if (homeCalloutEl && !isMobileLayout() && frameIndex <= 2) {
      const hx = Math.round(drawX + 0.272 * drawW);
      const hy = Math.round(drawY + 0.155 * drawH);
      if (hx !== lastHudX || hy !== lastHudY) {
        homeCalloutEl.style.transform = `translate3d(${hx}px, ${hy}px, 0)`;
        lastHudX = hx;
        lastHudY = hy;
      }
    }
    if (fallbackMode) {
      featherEdges(drawX, drawY, drawW, drawH);
    }
    if (hudInfo) {
      drawLayerHudOverlay(drawX, drawY, drawW, drawH, hudInfo, now);
    }
  }

  function drawFrame(roundedFrame, xRatio, progress, fanAngle, fanAlpha, hudInfo, now) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, cssWidth, cssHeight);

    // Draw static background PCB traces BEFORE rendering the transparent 3D product on top
    drawBgCircuitTraces();

    if (fallbackMode) {
      if (fallbackImage && fallbackImage.complete && fallbackImage.naturalWidth > 0) {
        const subtleScale = 0.95 + progress * 0.1;
        drawHardwareImage(fallbackImage, xRatio, subtleScale, 0, 0, roundedFrame, null, now);
      }
      return;
    }

    const img = findBestLoadedFrame(roundedFrame);
    if (img) {
      drawHardwareImage(img, xRatio, 1, fanAngle, fanAlpha, roundedFrame, hudInfo, now);
    }
  }

  function tick(now) {
    currentFrame += (targetFrame - currentFrame) * ANIMATION_CONFIG.frameLerp;
    if (Math.abs(targetFrame - currentFrame) < 0.002) {
      currentFrame = targetFrame;
    }

    currentX += (targetX - currentX) * ANIMATION_CONFIG.positionLerp;
    if (Math.abs(targetX - currentX) <= 0.0005) {
      currentX = targetX;
    }

    const roundedFrame = Math.min(TOTAL_FRAMES, Math.max(1, Math.round(currentFrame)));
    const xMoved =
      Math.abs(targetX - currentX) > 0.0005 || Math.abs(currentX - lastDrawnX) > 0.0003;

    // Continuous slow exhaust fan spin on #home hero state only (strictly locked to frame 1 alignment)
    const fanSpinActive =
      !prefersReducedMotion &&
      !fallbackMode &&
      !document.hidden &&
      roundedFrame === 1 &&
      currentFrame < 1.48;
    const fanAlpha = fanSpinActive
      ? currentFrame <= 1.08
        ? 1
        : Math.max(0, 1 - (currentFrame - 1.08) / 0.4)
      : 0;
    const fanAngle = ((now || 0) * FAN_RAD_PER_MS) % (Math.PI * 2);

    const hudInfo = !fallbackMode ? getActiveHudStage(currentFrame) : null;
    const hudAnimating = !!(hudInfo && !prefersReducedMotion && !document.hidden);

    if (isMobileLayout() && mobileHudTag && mobileHudName) {
      let mTag = 'MARK-I // 1-NODE EDGE METER';
      let mName = "World's First Appliance-Level Monitoring Energy Meter from 1 Node";
      const stInfo = !fallbackMode ? getActiveHudStage(currentFrame) : null;
      if (stInfo && stInfo.stage.layers.length > 0) {
        const idx = Math.min(
          stInfo.stage.layers.length - 1,
          Math.floor(
            clamp01((currentFrame - stInfo.stage.fStart) / Math.max(1, stInfo.stage.fEnd - stInfo.stage.fStart)) *
              stInfo.stage.layers.length
          )
        );
        mTag = stInfo.stage.layers[idx].tag;
        mName = stInfo.stage.layers[idx].name;
      }
      const key = `${mTag}|${mName}`;
      if (key !== lastMobileHudKey) {
        mobileHudTag.textContent = mTag;
        mobileHudName.textContent = mName;
        lastMobileHudKey = key;
      }
    }

    if (fallbackMode) {
      if (
        needsRedraw ||
        xMoved ||
        Math.abs(globalProgress - lastDrawnProgress) > 0.001
      ) {
        drawFrame(roundedFrame, currentX, globalProgress, 0, 0, null, now);
        lastDrawnX = currentX;
        lastDrawnProgress = globalProgress;
        needsRedraw = false;
      }
    } else if (
      roundedFrame !== lastDrawnFrame ||
      xMoved ||
      needsRedraw ||
      fanAlpha > 0.005 ||
      hudAnimating
    ) {
      drawFrame(roundedFrame, currentX, globalProgress, fanAngle, fanAlpha, hudInfo, now);
      lastDrawnFrame = roundedFrame;
      lastDrawnX = currentX;
      needsRedraw = false;
    }

    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);

  function buildCriticalFrames() {
    const set = new Set([1, TOTAL_FRAMES]);
    for (let i = 12; i <= TOTAL_FRAMES; i += 12) set.add(i);
    const firstLimit = Math.min(20, TOTAL_FRAMES);
    for (let i = 1; i <= firstLimit; i++) set.add(i);
    return Array.from(set);
  }

  function loadFrame(index) {
    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = async () => {
        let readyFrame = img;
        if (typeof createImageBitmap === 'function') {
          try {
            readyFrame = await createImageBitmap(img);
          } catch {
            readyFrame = img;
          }
        }
        loadedFrames[index] = readyFrame;
        if (Math.abs(lastDrawnFrame - index) <= 3 || index === 1) {
          needsRedraw = true;
        }
        resolve(true);
      };
      img.onerror = () => resolve(false);
      img.src = ANIMATION_CONFIG.framePath(index);
    });
  }

  async function runLoadPool(indices, concurrency, onStep, yieldMs) {
    let cursor = 0;
    let completed = 0;
    const workers = Array.from({ length: Math.min(concurrency, indices.length) }, async () => {
      while (cursor < indices.length) {
        const idx = indices[cursor++];
        await loadFrame(idx);
        completed++;
        if (onStep) onStep(completed);
        if (yieldMs) {
          await new Promise((r) => setTimeout(r, yieldMs));
        }
      }
    });
    await Promise.all(workers);
  }

  function updatePreloaderUI(pct) {
    const safe = Math.max(0, Math.min(100, pct));
    if (preloaderBrand) preloaderBrand.style.setProperty('--load-pct', `${safe.toFixed(2)}%`);
  }

  const getNow = () =>
    typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? performance.now()
      : Date.now();
  const preloaderStartMs = getNow();
  const MIN_SWEEP_MS = prefersReducedMotion ? 0 : 3000;

  let loadedCriticalCount = 0;
  let criticalTotal = 1;
  let criticalFramesFinished = false;
  let windowLoaded = document.readyState === 'complete';
  let preloaderDismissed = false;
  let visualLoadPct = 0;

  if (!windowLoaded) {
    window.addEventListener('load', () => {
      windowLoaded = true;
    }, { once: true });
    // Safety cap so slow third-party CDNs don't stall the 3s entrance
    setTimeout(() => {
      windowLoaded = true;
    }, 4500);
  }

  function dismissPreloader() {
    if (preloaderDismissed) return;
    preloaderDismissed = true;
    updatePreloaderUI(100);
    if (!preloaderEl) return;
    requestAnimationFrame(() => {
      preloaderEl.classList.add('is-hidden');
    });
  }

  function runPreloaderAnimation() {
    if (preloaderDismissed) return;

    const elapsed = Math.max(0, getNow() - preloaderStartMs);
    const elapsedNorm = MIN_SWEEP_MS > 0 ? Math.min(1, elapsed / MIN_SWEEP_MS) : 1;
    const elapsedPct = easeInOutCubic(elapsedNorm) * 100;

    const framesWeightPct = fallbackMode
      ? criticalFramesFinished
        ? 90
        : 35
      : (loadedCriticalCount / Math.max(1, criticalTotal)) * 90;
    const realPct = Math.min(100, framesWeightPct + (windowLoaded ? 10 : 0));

    const targetPct = Math.min(realPct, elapsedPct);
    visualLoadPct += (targetPct - visualLoadPct) * (prefersReducedMotion ? 1 : 0.28);
    if (targetPct >= 99.9 && visualLoadPct >= 98.8) {
      visualLoadPct = 100;
    }

    updatePreloaderUI(visualLoadPct);

    if (criticalFramesFinished && windowLoaded && elapsed >= MIN_SWEEP_MS && visualLoadPct >= 99.8) {
      needsRedraw = true;
      dismissPreloader();
      return;
    }

    requestAnimationFrame(runPreloaderAnimation);
  }

  requestAnimationFrame(runPreloaderAnimation);

  function activateFallbackMode() {
    fallbackMode = true;
    console.info(
      '[AI Smart Energy Guardian] frames/frame_0001.webp not found — using image/ai_main.png fallback for Right-Left-Right zig-zag motion. Drop 30fps .webp frames into frames/ (see frames/README.md).'
    );
    const img = new Image();
    img.onload = () => {
      fallbackImage = img;
      criticalFramesFinished = true;
      needsRedraw = true;
    };
    img.onerror = () => {
      criticalFramesFinished = true;
    };
    img.src = 'image/ai_main.png';
  }

  async function startPreloading() {
    const critical = buildCriticalFrames();
    criticalTotal = critical.length;
    const criticalSet = new Set(critical);
    const remaining = [];
    for (let i = 1; i <= TOTAL_FRAMES; i++) {
      if (!criticalSet.has(i)) remaining.push(i);
    }

    const probeSecond = Math.min(12, TOTAL_FRAMES);
    const [ok1, ok2] = await Promise.all([loadFrame(1), loadFrame(probeSecond)]);
    loadedCriticalCount += 2;

    if (!ok1 && !ok2) {
      activateFallbackMode();
      return;
    }

    const restCritical = critical.filter((i) => i !== 1 && i !== probeSecond);
    await runLoadPool(restCritical, 8, () => {
      loadedCriticalCount++;
    });

    criticalFramesFinished = true;
    needsRedraw = true;

    // Stream remaining frames gently in the background so scrolling stays lag-free
    if (remaining.length > 0) {
      setTimeout(() => runLoadPool(remaining, 3, null, 8), 350);
    }
  }

  startPreloading();
})();
