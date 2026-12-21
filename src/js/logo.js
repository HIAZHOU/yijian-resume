/**
 * Logo module (school/brand logo, top-right of the header).
 * Mirrors photo.js: upload, compression, drag, zoom, delete, reset, print freeze.
 * Difference: compression always outputs PNG to preserve transparency.
 */

const LOGO_MAX_FILE_MB = 10;
const LOGO_MAX_EDGE_PX = 800;
/* 校徽画框的等比适配盒：宽校徽（校名横排）不再被塞进 18mm 正方形 */
const LOGO_FIT_MAX_W_MM = 26;
const LOGO_FIT_MAX_H_MM = 18;

/**
 * Fit a logo's frame box to its own aspect ratio.
 * Wide school lockups become wide frames; square emblems stay square.
 * @param {number} width original pixel width
 * @param {number} height original pixel height
 * @returns {{w:number,h:number}|null} frame size in mm
 */
function computeLogoFrameBase(width, height) {
  const w = Number(width) || 0;
  const h = Number(height) || 0;
  if (w <= 0 || h <= 0) return null;
  const scale = Math.min(LOGO_FIT_MAX_W_MM / w, LOGO_FIT_MAX_H_MM / h);
  return {
    w: Math.max(6, Number((w * scale).toFixed(2))),
    h: Math.max(4, Number((h * scale).toFixed(2))),
  };
}

/**
 * Initialize logo upload, zoom controls, frame movement, and frame sizing.
 */
function initLogo() {
  const btnUpload = document.getElementById("btn-logo-upload");
  const btnDelete = document.getElementById("btn-logo-delete");
  const btnReset = document.getElementById("btn-logo-reset");
  const scaleInput = document.getElementById("logo-scale");
  const sizeInput = document.getElementById("logo-size-slider");
  const logoInput = document.getElementById("file-input-logo");
  const container = document.getElementById("logo-container");

  if (btnUpload && logoInput) btnUpload.addEventListener("click", () => logoInput.click());

  if (logoInput) {
    logoInput.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      logoInput.value = "";
      handleLogoFile(file);
    });
  }

  if (btnDelete) btnDelete.addEventListener("click", clearLogo);

  if (scaleInput) {
    scaleInput.addEventListener("input", () => {
      const state = getState();
      state.logo.scale = parseFloat(scaleInput.value);
      applyLogoTransform(state.logo);
      markDirty();
    });
  }

  if (btnReset) {
    btnReset.addEventListener("click", () => {
      const state = getState();
      state.logo.scale = 1;
      state.logo.frameOffsetX = 0;
      state.logo.frameOffsetY = 0;
      state.logo.offsetX = 0;
      state.logo.offsetY = 0;
      if (scaleInput) scaleInput.value = "1";
      applyLogoFramePosition(state.logo);
      applyLogoTransform(state.logo);
      markDirty();
    });
  }

  if (sizeInput) {
    sizeInput.addEventListener("input", () => {
      const state = getState();
      state.logo.frameScale = parseFloat(sizeInput.value) / 100;
      applyLogoFrameSize(state.logo);
      renderLogo(state);
      markDirty();
      requestAnimationFrame(() => updateA4Status());
    });
  }

  if (container && logoInput) {
    container.addEventListener("click", (event) => {
      if (event.target.closest(".logo-delete-btn")) {
        event.stopPropagation();
        clearLogo();
      } else if (event.target.closest(".logo-frame-handle")) {
        event.stopPropagation();
      } else if (container.dataset.empty === "true") {
        logoInput.click();
      }
    });
    container.addEventListener("keydown", (event) => {
      if (container.dataset.empty !== "true" || (event.key !== "Enter" && event.key !== " ")) return;
      event.preventDefault();
      logoInput.click();
    });
  }

  initLogoDrag();
  initLogoFrameDrag();
  updateLogoControls();
  applyLogoFrameSize(getState().logo);
  applyLogoFramePosition(getState().logo);
}

/**
 * Handle a logo File object: validate, compress, store in state, render.
 * @param {File} file
 */
function handleLogoFile(file) {
  buildLogoStateFromFile(file, getState().logo)
    .then((logo) => {
      const state = getState();
      state.logo = logo;
      renderLogo(state);
      updateLogoControls();
      markDirty();
    })
    .catch((error) => showToast(error.message || "图片读取失败。", "error"));
}

/** Convert an image File into the persisted logo state. */
function buildLogoStateFromFile(file, previousLogo = {}) {
  const supported = ["image/jpeg", "image/png", "image/webp"];
  if (!supported.includes(file.type)) {
    return Promise.reject(new Error("不支持的图片格式，请上传 JPEG、PNG 或 WebP。透明底 LOGO 请使用 PNG。"));
  }
  if (file.size > LOGO_MAX_FILE_MB * 1024 * 1024) {
    return Promise.reject(new Error(`图片超过 ${LOGO_MAX_FILE_MB}MB，请压缩后再上传。`));
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        compressLogo(
          e.target.result,
          (compressed, w, h) => {
            resolve({
              source: "",
              dataUrl: compressed,
              mimeType: "image/png",
              originalWidth: w,
              originalHeight: h,
              scale: 1,
              frameScale: previousLogo.frameScale || 1,
              frameOffsetX: Number(previousLogo.frameOffsetX) || 0,
              frameOffsetY: Number(previousLogo.frameOffsetY) || 0,
              offsetX: 0,
              offsetY: 0,
            });
          },
          (message) => reject(new Error(message || "图片处理失败。")),
        );
      } catch (error) {
        reject(new Error("图片处理失败，请换一张图片重试。"));
      }
    };
    reader.onerror = () => reject(new Error("图片读取失败。"));
    reader.readAsDataURL(file);
  });
}

/**
 * Compress a logo via Canvas. Always outputs PNG so transparency is preserved.
 * @param {string} dataUrl
 * @param {Function} callback (compressedDataUrl, width, height)
 * @param {Function} [onError] called with a message when decoding/encoding fails
 */
function compressLogo(dataUrl, callback, onError) {
  const fail = (message) => {
    if (typeof onError === "function") onError(message);
  };
  const img = new Image();
  img.onload = () => {
    try {
      let { width, height } = img;
      const maxEdge = LOGO_MAX_EDGE_PX;

      if (width > maxEdge || height > maxEdge) {
        if (width >= height) {
          height = Math.round(height * maxEdge / width);
          width = maxEdge;
        } else {
          width = Math.round(width * maxEdge / height);
          height = maxEdge;
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, width, height);
      callback(canvas.toDataURL("image/png"), width, height);
    } catch (error) {
      fail("图片处理失败，请换一张图片重试。");
    }
  };
  img.onerror = () => fail("图片解码失败，请换一张图片重试。");
  img.src = dataUrl;
}

/**
 * Apply CSS transform to the logo img element from logo state.
 * @param {object} logo
 */
function applyLogoTransform(logo) {
  const container = document.getElementById("logo-container");
  if (!container) return;
  const img = container.querySelector("img");
  if (!img) return;
  const offsetX = pxToMm(Number(logo && logo.offsetX) || 0);
  const offsetY = pxToMm(Number(logo && logo.offsetY) || 0);
  const scale = Math.max(0.1, Number(logo && logo.scale) || 1);
  img.style.setProperty("--logo-image-offset-x", `${offsetX.toFixed(4)}mm`);
  img.style.setProperty("--logo-image-offset-y", `${offsetY.toFixed(4)}mm`);
  img.style.setProperty("--logo-image-scale", String(scale));
}

function applyLogoFrameSize(logo) {
  const page = document.getElementById("resume-page");
  if (!page) return;
  const cs = getComputedStyle(page);
  // 有原图尺寸时按图片比例定画框，旧存档（含 embedded state）也能自动生效
  const fit = computeLogoFrameBase(logo && logo.originalWidth, logo && logo.originalHeight);
  const baseWidth = fit ? fit.w : (parseFloat(cs.getPropertyValue("--logo-base-w")) || 18);
  const baseHeight = fit ? fit.h : (parseFloat(cs.getPropertyValue("--logo-base-h")) || 18);
  const frameScale = Math.max(0.4, Math.min(2, Number(logo && logo.frameScale) || 1));
  page.style.setProperty("--logo-w", `${(baseWidth * frameScale).toFixed(2)}mm`);
  page.style.setProperty("--logo-h", `${(baseHeight * frameScale).toFixed(2)}mm`);

  const input = document.getElementById("logo-size-slider");
  const output = document.getElementById("logo-size-value");
  const percent = Math.round(frameScale * 100);
  if (input) input.value = String(percent);
  if (output) output.textContent = `${percent}%`;
}

function applyLogoFramePosition(logo) {
  const page = document.getElementById("resume-page");
  if (!page) return;
  const x = Number(logo && logo.frameOffsetX) || 0;
  const y = Number(logo && logo.frameOffsetY) || 0;
  page.style.setProperty("--logo-frame-offset-x", `${x}mm`);
  page.style.setProperty("--logo-frame-offset-y", `${y}mm`);
}

/** Freeze the on-screen logo frame geometry for the print layout. */
function prepareLogoForPrint() {
  const page = document.getElementById("resume-page");
  const container = document.getElementById("logo-container");
  if (!page || !container || container.dataset.empty === "true") return;

  const pageRect = page.getBoundingClientRect();
  const frameRect = container.getBoundingClientRect();
  page.classList.add("logo-print-prepared");
  page.style.setProperty("--logo-print-x", `${pxToMm(frameRect.left - pageRect.left).toFixed(4)}mm`);
  page.style.setProperty("--logo-print-y", `${pxToMm(frameRect.top - pageRect.top).toFixed(4)}mm`);
  page.style.setProperty("--logo-print-w", `${pxToMm(frameRect.width).toFixed(4)}mm`);
  page.style.setProperty("--logo-print-h", `${pxToMm(frameRect.height).toFixed(4)}mm`);
}

function updateLogoControls() {
  const state = getState();
  const hasLogo = !!(state.logo && state.logo.dataUrl);
  const btnDelete = document.getElementById("btn-logo-delete");
  const controls = document.querySelector(".logo-controls");
  const scaleInput = document.getElementById("logo-scale");
  if (btnDelete) btnDelete.hidden = !hasLogo;
  if (controls) controls.hidden = !hasLogo;
  if (scaleInput) scaleInput.value = String((state.logo && state.logo.scale) || 1);
}

function clearLogo() {
  const state = getState();
  const frameScale = state.logo && state.logo.frameScale ? state.logo.frameScale : 1;
  const frameOffsetX = Number(state.logo && state.logo.frameOffsetX) || 0;
  const frameOffsetY = Number(state.logo && state.logo.frameOffsetY) || 0;
  state.logo = {
    source: "",
    dataUrl: "", mimeType: "", originalWidth: 0, originalHeight: 0,
    scale: 1, frameScale, frameOffsetX, frameOffsetY, offsetX: 0, offsetY: 0,
  };
  renderLogo(state);
  updateLogoControls();
  markDirty();
}

/**
 * Initialize logo drag via Pointer Events (crop-level, inside the frame).
 */
function initLogoDrag() {
  const container = document.getElementById("logo-container");
  if (!container) return;

  let dragging = false;
  let startX = 0, startY = 0;
  let startOffsetX = 0, startOffsetY = 0;

  container.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".logo-delete-btn, .logo-frame-handle")) return;
    const img = container.querySelector("img");
    if (!img) return;
    e.preventDefault();
    dragging = true;
    startX = e.clientX;
    startY = e.clientY;
    const state = getState();
    startOffsetX = state.logo.offsetX;
    startOffsetY = state.logo.offsetY;
    container.setPointerCapture(e.pointerId);
  });

  container.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    const state = getState();
    state.logo.offsetX = startOffsetX + dx;
    state.logo.offsetY = startOffsetY + dy;
    applyLogoTransform(state.logo);
  });

  container.addEventListener("pointerup", () => {
    if (dragging) markDirty();
    dragging = false;
  });
  container.addEventListener("pointercancel", () => { dragging = false; });
}

/** Move the entire logo frame without changing its internal crop. */
function initLogoFrameDrag() {
  const container = document.getElementById("logo-container");
  if (!container) return;

  let dragging = false;
  let startX = 0, startY = 0;
  let startOffsetX = 0, startOffsetY = 0;
  let pxPerMm = 1;

  container.addEventListener("pointerdown", (event) => {
    const handle = event.target.closest(".logo-frame-handle");
    if (!handle || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const logo = getState().logo;
    dragging = true;
    startX = event.clientX;
    startY = event.clientY;
    startOffsetX = Number(logo.frameOffsetX) || 0;
    startOffsetY = Number(logo.frameOffsetY) || 0;
    pxPerMm = getPxPerMm();
    handle.classList.add("dragging");
    handle.setPointerCapture(event.pointerId);
  });

  container.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    const logo = getState().logo;
    logo.frameOffsetX = Math.round((startOffsetX + (event.clientX - startX) / pxPerMm) * 2) / 2;
    logo.frameOffsetY = Math.round((startOffsetY + (event.clientY - startY) / pxPerMm) * 2) / 2;
    applyLogoFramePosition(logo);
  });

  const finishDrag = (event) => {
    if (!dragging) return;
    dragging = false;
    const handle = event && event.target.closest(".logo-frame-handle");
    if (handle) handle.classList.remove("dragging");
    markDirty();
    updateA4Status();
  };
  container.addEventListener("pointerup", finishDrag);
  container.addEventListener("pointercancel", finishDrag);

  container.addEventListener("dblclick", (event) => {
    if (!event.target.closest(".logo-frame-handle")) return;
    event.preventDefault();
    const logo = getState().logo;
    logo.frameOffsetX = 0;
    logo.frameOffsetY = 0;
    applyLogoFramePosition(logo);
    markDirty();
  });

  container.addEventListener("keydown", (event) => {
    if (!event.target.closest(".logo-frame-handle") || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home"].includes(event.key)) return;
    event.preventDefault();
    const logo = getState().logo;
    const amount = event.shiftKey ? 2 : 0.5;
    if (event.key === "Home") {
      logo.frameOffsetX = 0;
      logo.frameOffsetY = 0;
    } else {
      logo.frameOffsetX = (Number(logo.frameOffsetX) || 0) + (event.key === "ArrowLeft" ? -amount : event.key === "ArrowRight" ? amount : 0);
      logo.frameOffsetY = (Number(logo.frameOffsetY) || 0) + (event.key === "ArrowUp" ? -amount : event.key === "ArrowDown" ? amount : 0);
    }
    applyLogoFramePosition(logo);
    markDirty();
  });
}
