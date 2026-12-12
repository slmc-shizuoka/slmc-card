(() => {
  const STORAGE_KEY = "slmc_cert_printer_calibration_v1";
  const CERT_W = 2004;
  const CERT_H = 1398;
  const CERT_ASPECT = CERT_W / CERT_H;

  const PAPER_SPECS = {
    "a4": {
      key: "a4",
      shortLabel: "A4横",
      dimText: "297 × 210 mm",
      previewLabel: "📄 印刷プレビュー：A4横（297mm × 210mm）",
      dialogHint: "※印刷画面の用紙サイズも「A4」になっているかご確認ください。",
      fileTag: "A4",
      widthMm: 297,
      heightMm: 210,
      pageCssSize: "A4 landscape",
      safeMarginMm: 4,
      previewMaxWidthPx: 1060
    },
    "b5": {
      key: "b5",
      shortLabel: "B5横",
      dimText: "257 × 182 mm (JIS)",
      previewLabel: "📄 印刷プレビュー：B5横［国内標準 JIS］（257mm × 182mm）",
      dialogHint: "※印刷画面の用紙サイズも「B5」または「JIS B5」になっているかご確認ください。",
      fileTag: "B5",
      widthMm: 257,
      heightMm: 182,
      pageCssSize: "JIS-B5 landscape",
      safeMarginMm: 3.5,
      previewMaxWidthPx: 920
    },
    "iso-b5": {
      key: "iso-b5",
      shortLabel: "ISO B5横",
      dimText: "250 × 176 mm (ISO)",
      previewLabel: "📄 印刷プレビュー：ISO B5横［海外規格］（250mm × 176mm）",
      dialogHint: "※印刷画面の用紙サイズも「ISO B5」になっているかご確認ください。",
      fileTag: "ISO-B5",
      widthMm: 250,
      heightMm: 176,
      pageCssSize: "B5 landscape",
      safeMarginMm: 3.5,
      previewMaxWidthPx: 895
    }
  };

  const FONT_STACKS = {
    "mincho-std": '"Shippori Mincho", "Yu Mincho", "YuMincho", "Hiragino Mincho ProN", "Hiragino Mincho Pro", "BIZ UDPMincho", "MS PMincho", Georgia, serif',
    "mincho-classic": '"Noto Serif JP", "Hiragino Mincho ProN", "Yu Mincho", "MS PMincho", "Times New Roman", serif',
    "kaisho": '"HG正楷書体-PRO", "HGP正楷書体-PRO", "Yuji Syuku", "DFKai-SB", "BiauKai", "Hiragino Mincho ProN", "Yu Mincho", serif'
  };

  // Exact measured coordinates on 2004 x 1398 certificate image:
  // Underline: x = [542..1434], y = 658..662
  // Printed '殿': x = [1359..1404], y = [605..648]
  // Safe Name horizontal span: x = [550..1332] (max width = 782px)
  // Printed '№': x = [750..816], y = [1280..1337] (center_y = 1308.5)
  // Safe Number horizontal span inside capsule: x = [830..1214] (width = 384px)
  const DEFAULTS = {
    paperSize: "a4",     // "a4" | "b5" | "iso-b5"
    b5Variant: "b5",     // "b5" (JIS 257x182) | "iso-b5" (ISO 250x176)
    nameAlign: "center", // "center" -> x=962, "right" -> x=1316
    noAlign: "center",   // "center" -> x=1022, "left" -> x=848
    fontKey: "mincho-std",
    fontWeight: "500",
    inkColor: "#2c2724",
    nameSize: 72,
    nameDx: 0,
    nameDy: 0,
    noSize: 58,
    noTrack: 5,
    noDx: 0,
    noDy: 0,
    safeMargin: false
  };

  let state = { ...DEFAULTS };
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      state = { ...DEFAULTS, ...parsed };
      if (!PAPER_SPECS[state.paperSize]) state.paperSize = "a4";
      if (state.b5Variant !== "b5" && state.b5Variant !== "iso-b5") state.b5Variant = "b5";
    }
  } catch (_) {}

  // DOM Elements
  const dynamicPrintStyle = document.getElementById("dynamic-print-style");
  const certImg = document.getElementById("cert-img");
  const certSvg = document.getElementById("cert-svg");
  const certStage = document.getElementById("cert-stage");
  const svgName = document.getElementById("svg-name");
  const svgNo = document.getElementById("svg-no");

  const previewTitle = document.getElementById("preview-title");
  const paperDimPill = document.getElementById("paper-dim-pill");
  const btnPaperA4 = document.getElementById("btn-paper-a4");
  const btnPaperB5 = document.getElementById("btn-paper-b5");
  const b5BtnTitle = document.getElementById("b5-btn-title");
  const b5BtnDim = document.getElementById("b5-btn-dim");
  const safeMarginMmLabel = document.getElementById("safe-margin-mm-label");
  const paperPrintHint = document.getElementById("paper-print-hint");
  const btnPrintLabel = document.getElementById("btn-print-label");
  const selB5Variant = document.getElementById("sel-b5-variant");

  const inputName = document.getElementById("input-name");
  const inputNo = document.getElementById("input-no");
  const nameStatus = document.getElementById("name-status");
  const noStatus = document.getElementById("no-status");
  const donoAlert = document.getElementById("dono-alert");
  const btnStripDono = document.getElementById("btn-strip-dono");
  const padZeroBar = document.getElementById("pad-zero-bar");
  const padZeroMsg = document.getElementById("pad-zero-msg");
  const btnPadZero = document.getElementById("btn-pad-zero");

  const alignNameCenter = document.getElementById("align-name-center");
  const alignNameRight = document.getElementById("align-name-right");
  const alignNoCenter = document.getElementById("align-no-center");
  const alignNoLeft = document.getElementById("align-no-left");

  const chkSafeMargin = document.getElementById("chk-safe-margin");
  const btnPrint = document.getElementById("btn-print");
  const btnSavePng = document.getElementById("btn-save-png");
  const btnClear = document.getElementById("btn-clear");

  const selFont = document.getElementById("sel-font");
  const selWeight = document.getElementById("sel-weight");
  const selColor = document.getElementById("sel-color");

  const rngNameSize = document.getElementById("rng-name-size");
  const numNameSize = document.getElementById("num-name-size");
  const rngNameDx = document.getElementById("rng-name-dx");
  const numNameDx = document.getElementById("num-name-dx");
  const rngNameDy = document.getElementById("rng-name-dy");
  const numNameDy = document.getElementById("num-name-dy");

  const rngNoSize = document.getElementById("rng-no-size");
  const numNoSize = document.getElementById("num-no-size");
  const rngNoTrack = document.getElementById("rng-no-track");
  const numNoTrack = document.getElementById("num-no-track");
  const rngNoDx = document.getElementById("rng-no-dx");
  const numNoDx = document.getElementById("num-no-dx");
  const rngNoDy = document.getElementById("rng-no-dy");
  const numNoDy = document.getElementById("num-no-dy");

  const chkDrag = document.getElementById("chk-drag");
  const chkGuides = document.getElementById("chk-guides");
  const btnResetPos = document.getElementById("btn-reset-pos");

  // Offscreen canvas for accurate text width measurement
  const measureCanvas = document.createElement("canvas");
  const measureCtx = measureCanvas.getContext("2d");

  function saveCalibration() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function normalizeDigits(raw) {
    const half = raw.replace(/[０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0));
    return half.replace(/[^0-9]/g, "").slice(0, 8);
  }

  function applyPaperLayout() {
    const spec = PAPER_SPECS[state.paperSize] || PAPER_SPECS["a4"];
    const b5Spec = PAPER_SPECS[state.b5Variant] || PAPER_SPECS["b5"];
    const padMm = state.safeMargin ? spec.safeMarginMm : 0;

    // Calculate inner printable area aspect ratio so .cert-stage never clips vertically or horizontally
    const innerW = spec.widthMm - 2 * padMm;
    const innerH = spec.heightMm - 2 * padMm;
    const innerAspect = innerW / innerH;
    const stageWidthPct = innerAspect > CERT_ASPECT
      ? (((innerH * CERT_ASPECT) / innerW) * 100).toFixed(4) + "%"
      : "100%";

    // Update CSS custom properties for live screen preview
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty("--sheet-max-w", `${spec.previewMaxWidthPx}px`);
    rootStyle.setProperty("--sheet-aspect", `${spec.widthMm} / ${spec.heightMm}`);
    rootStyle.setProperty("--stage-width-pct", stageWidthPct);
    if (padMm > 0) {
      const pctV = ((padMm / spec.heightMm) * 100).toFixed(3);
      const pctH = ((padMm / spec.widthMm) * 100).toFixed(3);
      rootStyle.setProperty("--sheet-pad-screen", `${pctV}% ${pctH}%`);
    } else {
      rootStyle.setProperty("--sheet-pad-screen", "0px");
    }

    // Update @page and @media print rules dynamically for exact A4 or B5 output
    dynamicPrintStyle.textContent = `
      @page {
        size: ${spec.widthMm}mm ${spec.heightMm}mm;
        size: ${spec.pageCssSize};
        margin: 0;
      }
      @media print {
        html, body, .app-shell, .preview-workspace, .paper-sheet {
          width: ${spec.widthMm}mm !important;
          height: ${spec.heightMm}mm !important;
        }
        .paper-sheet {
          padding: ${padMm}mm !important;
        }
      }
    `;

    // Update UI labels & active button states
    const isB5Active = state.paperSize === "b5" || state.paperSize === "iso-b5";
    btnPaperA4.classList.toggle("active", state.paperSize === "a4");
    btnPaperB5.classList.toggle("active", isB5Active);

    b5BtnTitle.textContent = state.b5Variant === "iso-b5" ? "ISO B5 横" : "B5 横";
    b5BtnDim.textContent = b5Spec.dimText;

    paperDimPill.textContent = spec.dimText;
    safeMarginMmLabel.textContent = `${spec.safeMarginMm}mm`;
    paperPrintHint.textContent = spec.dialogHint;
    previewTitle.textContent = spec.previewLabel;
    btnPrintLabel.textContent = `🖨️ 証書を ${spec.shortLabel} で印刷する（PDF保存）`;
  }

  function syncControlsFromState() {
    alignNameCenter.classList.toggle("active", state.nameAlign === "center");
    alignNameRight.classList.toggle("active", state.nameAlign === "right");
    alignNoCenter.classList.toggle("active", state.noAlign === "center");
    alignNoLeft.classList.toggle("active", state.noAlign === "left");

    chkSafeMargin.checked = !!state.safeMargin;
    selB5Variant.value = state.b5Variant;

    selFont.value = state.fontKey;
    selWeight.value = state.fontWeight;
    selColor.value = state.inkColor;

    rngNameSize.value = numNameSize.value = state.nameSize;
    rngNameDx.value = numNameDx.value = state.nameDx;
    rngNameDy.value = numNameDy.value = state.nameDy;

    rngNoSize.value = numNoSize.value = state.noSize;
    rngNoTrack.value = numNoTrack.value = state.noTrack;
    rngNoDx.value = numNoDx.value = state.noDx;
    rngNoDy.value = numNoDy.value = state.noDy;

    applyPaperLayout();
  }

  function computeFittedNameFontSize(text, baseSize, fontFamily, fontWeight, anchorX, alignMode) {
    if (!text) return baseSize;
    const minLeft = 546;
    const maxRight = 1334;
    let maxAllowedWidth;
    if (alignMode === "right") {
      maxAllowedWidth = Math.max(200, Math.min(maxRight, anchorX) - minLeft);
    } else {
      const halfSpan = Math.min(anchorX - minLeft, maxRight - anchorX);
      maxAllowedWidth = Math.max(200, halfSpan * 2);
    }

    let size = baseSize;
    while (size > 26) {
      measureCtx.font = `${fontWeight} ${size}px ${fontFamily}`;
      const w = measureCtx.measureText(text).width;
      if (w <= maxAllowedWidth) break;
      size -= 1;
    }
    return size;
  }

  function renderOverlay() {
    const fontFamily = FONT_STACKS[state.fontKey] || FONT_STACKS["mincho-std"];
    const nameRaw = inputName.value;
    const nameTrimmed = nameRaw.trim();
    const noVal = inputNo.value;

    // Name status & duplicate '殿' check
    if (!nameTrimmed) {
      nameStatus.textContent = "未入力";
      nameStatus.className = "status-pill neutral";
      donoAlert.classList.remove("visible");
    } else {
      nameStatus.textContent = "入力済";
      nameStatus.className = "status-pill ok";
      if (/殿$/.test(nameTrimmed)) {
        donoAlert.classList.add("visible");
      } else {
        donoAlert.classList.remove("visible");
      }
    }

    // No. status & 8-digit check
    if (noVal.length === 0) {
      noStatus.textContent = "0 / 8 桁";
      noStatus.className = "status-pill neutral";
      padZeroBar.classList.remove("visible");
    } else if (noVal.length < 8) {
      noStatus.textContent = `${noVal.length} / 8 桁`;
      noStatus.className = "status-pill warn";
      padZeroMsg.textContent = `現在 ${noVal.length} 桁です（8桁推奨）`;
      padZeroBar.classList.add("visible");
    } else {
      noStatus.textContent = "✓ 8 / 8 桁 OK";
      noStatus.className = "status-pill ok";
      padZeroBar.classList.remove("visible");
    }

    // Compute Name coordinates (in 2004 x 1398 space — scales proportionally to both A4 and B5)
    const baseNameX = state.nameAlign === "right" ? 1316 : 962;
    const finalNameX = baseNameX + Number(state.nameDx);
    const finalNameY = 641 + Number(state.nameDy);
    const fittedNameSize = computeFittedNameFontSize(
      nameRaw,
      Number(state.nameSize),
      fontFamily,
      state.fontWeight,
      finalNameX,
      state.nameAlign
    );

    svgName.setAttribute("x", String(finalNameX));
    svgName.setAttribute("y", String(finalNameY));
    svgName.setAttribute("text-anchor", state.nameAlign === "right" ? "end" : "middle");
    svgName.setAttribute("font-family", fontFamily);
    svgName.setAttribute("font-weight", state.fontWeight);
    svgName.setAttribute("font-size", String(fittedNameSize));
    svgName.setAttribute("fill", state.inkColor);
    svgName.textContent = nameRaw;

    // Compute Number coordinates
    const baseNoX = state.noAlign === "left" ? 848 : 1022;
    const finalNoX = baseNoX + Number(state.noDx);
    const finalNoY = 1329 + Number(state.noDy);

    svgNo.setAttribute("x", String(finalNoX));
    svgNo.setAttribute("y", String(finalNoY));
    svgNo.setAttribute("text-anchor", state.noAlign === "left" ? "start" : "middle");
    svgNo.setAttribute("font-family", fontFamily);
    svgNo.setAttribute("font-weight", state.fontWeight);
    svgNo.setAttribute("font-size", String(state.noSize));
    svgNo.setAttribute("letter-spacing", `${state.noTrack}px`);
    svgNo.setAttribute("fill", state.inkColor);
    svgNo.textContent = noVal;
  }

  // Bind input events
  inputName.addEventListener("input", renderOverlay);

  btnStripDono.addEventListener("click", () => {
    inputName.value = inputName.value.replace(/[\s　]*殿[\s　]*$/, "");
    renderOverlay();
    inputName.focus();
  });

  inputNo.addEventListener("input", () => {
    const start = inputNo.selectionStart;
    const cleaned = normalizeDigits(inputNo.value);
    if (inputNo.value !== cleaned) {
      inputNo.value = cleaned;
      if (start !== null) {
        const pos = Math.min(start, cleaned.length);
        inputNo.setSelectionRange(pos, pos);
      }
    }
    renderOverlay();
  });

  btnPadZero.addEventListener("click", () => {
    if (inputNo.value.length > 0 && inputNo.value.length < 8) {
      inputNo.value = inputNo.value.padStart(8, "0");
      renderOverlay();
    }
  });

  // Paper size selection events
  btnPaperA4.addEventListener("click", () => {
    state.paperSize = "a4";
    applyPaperLayout();
    saveCalibration();
  });

  btnPaperB5.addEventListener("click", () => {
    state.paperSize = state.b5Variant || "b5";
    applyPaperLayout();
    saveCalibration();
  });

  selB5Variant.addEventListener("change", () => {
    state.b5Variant = selB5Variant.value === "iso-b5" ? "iso-b5" : "b5";
    if (state.paperSize === "b5" || state.paperSize === "iso-b5") {
      state.paperSize = state.b5Variant;
    }
    applyPaperLayout();
    saveCalibration();
  });

  // Alignment buttons
  alignNameCenter.addEventListener("click", () => {
    state.nameAlign = "center";
    syncControlsFromState();
    saveCalibration();
    renderOverlay();
  });
  alignNameRight.addEventListener("click", () => {
    state.nameAlign = "right";
    syncControlsFromState();
    saveCalibration();
    renderOverlay();
  });
  alignNoCenter.addEventListener("click", () => {
    state.noAlign = "center";
    syncControlsFromState();
    saveCalibration();
    renderOverlay();
  });
  alignNoLeft.addEventListener("click", () => {
    state.noAlign = "left";
    syncControlsFromState();
    saveCalibration();
    renderOverlay();
  });

  chkSafeMargin.addEventListener("change", () => {
    state.safeMargin = chkSafeMargin.checked;
    applyPaperLayout();
    saveCalibration();
  });

  // Pair range + number controls
  function bindPair(rangeEl, numEl, key) {
    const handler = (val) => {
      const parsed = Number(val);
      if (!Number.isNaN(parsed)) {
        state[key] = parsed;
        rangeEl.value = parsed;
        numEl.value = parsed;
        saveCalibration();
        renderOverlay();
      }
    };
    rangeEl.addEventListener("input", () => handler(rangeEl.value));
    numEl.addEventListener("input", () => handler(numEl.value));
  }

  bindPair(rngNameSize, numNameSize, "nameSize");
  bindPair(rngNameDx, numNameDx, "nameDx");
  bindPair(rngNameDy, numNameDy, "nameDy");
  bindPair(rngNoSize, numNoSize, "noSize");
  bindPair(rngNoTrack, numNoTrack, "noTrack");
  bindPair(rngNoDx, numNoDx, "noDx");
  bindPair(rngNoDy, numNoDy, "noDy");

  selFont.addEventListener("change", () => {
    state.fontKey = selFont.value;
    saveCalibration();
    renderOverlay();
  });
  selWeight.addEventListener("change", () => {
    state.fontWeight = selWeight.value;
    saveCalibration();
    renderOverlay();
  });
  selColor.addEventListener("change", () => {
    state.inkColor = selColor.value;
    saveCalibration();
    renderOverlay();
  });

  chkGuides.addEventListener("change", () => {
    certStage.classList.toggle("show-guides", chkGuides.checked);
  });

  chkDrag.addEventListener("change", () => {
    certSvg.classList.toggle("draggable", chkDrag.checked);
  });

  btnResetPos.addEventListener("click", () => {
    state = {
      ...DEFAULTS,
      paperSize: state.paperSize,
      b5Variant: state.b5Variant,
      safeMargin: state.safeMargin
    };
    syncControlsFromState();
    saveCalibration();
    renderOverlay();
  });

  // Optional direct drag on SVG preview
  let dragTarget = null;
  let dragStartPt = null;
  let dragOrigOffset = null;

  function clientToSvgPoint(evt) {
    const pt = certSvg.createSVGPoint();
    pt.x = evt.clientX;
    pt.y = evt.clientY;
    return pt.matrixTransform(certSvg.getScreenCTM().inverse());
  }

  function startDrag(evt, which) {
    if (!chkDrag.checked) return;
    evt.preventDefault();
    dragTarget = which;
    dragStartPt = clientToSvgPoint(evt);
    dragOrigOffset = which === "name"
      ? { dx: Number(state.nameDx), dy: Number(state.nameDy) }
      : { dx: Number(state.noDx), dy: Number(state.noDy) };
  }

  svgName.addEventListener("mousedown", e => startDrag(e, "name"));
  svgNo.addEventListener("mousedown", e => startDrag(e, "no"));

  window.addEventListener("mousemove", evt => {
    if (!dragTarget) return;
    const cur = clientToSvgPoint(evt);
    const dX = Math.round(cur.x - dragStartPt.x);
    const dY = Math.round(cur.y - dragStartPt.y);
    if (dragTarget === "name") {
      state.nameDx = Math.max(-250, Math.min(250, dragOrigOffset.dx + dX));
      state.nameDy = Math.max(-120, Math.min(120, dragOrigOffset.dy + dY));
    } else {
      state.noDx = Math.max(-180, Math.min(180, dragOrigOffset.dx + dX));
      state.noDy = Math.max(-80, Math.min(80, dragOrigOffset.dy + dY));
    }
    syncControlsFromState();
    renderOverlay();
  });

  window.addEventListener("mouseup", () => {
    if (dragTarget) {
      dragTarget = null;
      saveCalibration();
    }
  });

  // Clear inputs for next member
  btnClear.addEventListener("click", () => {
    inputName.value = "";
    inputNo.value = "";
    renderOverlay();
    inputName.focus();
  });

  // Print action (dynamically configured for A4 or B5)
  btnPrint.addEventListener("click", () => {
    const noVal = inputNo.value;
    if (noVal.length > 0 && noVal.length !== 8) {
      const ok = window.confirm(`会員番号（No.）が現在 ${noVal.length} 桁（"${noVal}"）です。\nこのまま印刷しますか？`);
      if (!ok) return;
    }
    applyPaperLayout();
    const spec = PAPER_SPECS[state.paperSize] || PAPER_SPECS["a4"];
    const prevTitle = document.title;
    const safeName = (inputName.value.trim() || "未入力").replace(/[\\/:*?"<>|]/g, "_");
    const safeNo = noVal || "番号未入力";
    document.title = `正会員証書_${spec.fileTag}_${safeName}_${safeNo}`;
    window.print();
    setTimeout(() => { document.title = prevTitle; }, 1000);
  });

  // High-resolution PNG export matching the selected paper aspect ratio (A4 / B5)
  btnSavePng.addEventListener("click", () => {
    if (!certImg.complete || certImg.naturalWidth === 0) {
      window.alert("証書画像の読み込みが完了してから再度お試しください。");
      return;
    }

    const spec = PAPER_SPECS[state.paperSize] || PAPER_SPECS["a4"];
    const padMm = state.safeMargin ? spec.safeMarginMm : 0;

    const outW = CERT_W;
    const outH = Math.round(outW * (spec.heightMm / spec.widthMm));
    const outCanvas = document.createElement("canvas");
    outCanvas.width = outW;
    outCanvas.height = outH;
    const ctx = outCanvas.getContext("2d");

    ctx.fillStyle = "#fbf9d1";
    ctx.fillRect(0, 0, outW, outH);

    const padX = (padMm / spec.widthMm) * outW;
    const padY = (padMm / spec.heightMm) * outH;
    const availW = outW - 2 * padX;
    const availH = outH - 2 * padY;

    let drawW, drawH;
    if (availW / availH <= CERT_ASPECT) {
      drawW = availW;
      drawH = availW / CERT_ASPECT;
    } else {
      drawH = availH;
      drawW = availH * CERT_ASPECT;
    }
    const offsetX = (outW - drawW) / 2;
    const offsetY = (outH - drawH) / 2;

    ctx.drawImage(certImg, offsetX, offsetY, drawW, drawH);

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(drawW / CERT_W, drawH / CERT_H);

    const fontFamily = FONT_STACKS[state.fontKey] || FONT_STACKS["mincho-std"];
    ctx.fillStyle = state.inkColor;
    ctx.textBaseline = "alphabetic";

    const nameRaw = inputName.value;
    if (nameRaw) {
      const baseNameX = state.nameAlign === "right" ? 1316 : 962;
      const finalNameX = baseNameX + Number(state.nameDx);
      const finalNameY = 641 + Number(state.nameDy);
      const fittedSize = Number(svgName.getAttribute("font-size")) || state.nameSize;
      ctx.font = `${state.fontWeight} ${fittedSize}px ${fontFamily}`;
      ctx.textAlign = state.nameAlign === "right" ? "right" : "center";
      ctx.fillText(nameRaw, finalNameX, finalNameY);
    }

    const noVal = inputNo.value;
    if (noVal) {
      const baseNoX = state.noAlign === "left" ? 848 : 1022;
      const finalNoX = baseNoX + Number(state.noDx);
      const finalNoY = 1329 + Number(state.noDy);
      const track = Number(state.noTrack);
      ctx.font = `${state.fontWeight} ${state.noSize}px ${fontFamily}`;
      ctx.textAlign = "left";

      const charWidths = Array.from(noVal).map(ch => ctx.measureText(ch).width);
      const totalWidth = charWidths.reduce((a, b) => a + b, 0) + track * Math.max(0, noVal.length - 1);
      let cursorX = state.noAlign === "left" ? finalNoX : (finalNoX - totalWidth / 2);

      Array.from(noVal).forEach((ch, idx) => {
        ctx.fillText(ch, cursorX, finalNoY);
        cursorX += charWidths[idx] + track;
      });
    }
    ctx.restore();

    const safeName = (nameRaw.trim() || "未入力").replace(/[\\/:*?"<>|]/g, "_");
    const safeNo = noVal || "番号未入力";

    try {
      outCanvas.toBlob(blob => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `正会員証書_${spec.fileTag}_${safeName}_${safeNo}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      }, "image/png");
    } catch (err) {
      window.alert(
        "ローカルファイルを直接開いているため、ブラウザのセキュリティ制限によりPNG書き出しがブロックされました。\n" +
        "・「証書を印刷する（PDF保存）」はそのままご利用いただけます。\n" +
        "・PNG保存を行う場合は、GitHub Pages またはローカルWebサーバー経由で開いてください。"
      );
    }
  });

  // Initial render & re-render once web fonts finish loading
  syncControlsFromState();
  renderOverlay();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(renderOverlay);
  }
})();
