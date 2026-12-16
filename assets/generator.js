qrcode.stringToBytes = (str) => Array.from(new TextEncoder().encode(str));

let currentType = "url";
let currentEC = "Q";
let lastQrMatrix = null;

const errorPanel = document.getElementById("errorPanel");
function showError(msg) {
  errorPanel.style.display = "block";
  errorPanel.textContent = msg;
}
function hideError() {
  errorPanel.style.display = "none";
}

document.querySelectorAll(".type-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".type-tab").forEach((t) => {
      t.classList.remove("active");
      t.setAttribute("aria-pressed", "false");
    });
    tab.classList.add("active");
    tab.setAttribute("aria-pressed", "true");
    currentType = tab.dataset.type;
    document
      .querySelectorAll(".type-fields")
      .forEach((f) => (f.style.display = "none"));
    const map = {
      url: "fieldsUrl",
      text: "fieldsText",
      wifi: "fieldsWifi",
      vcard: "fieldsVcard",
      email: "fieldsEmail",
      phone: "fieldsPhone",
    };
    document.getElementById(map[currentType]).style.display = "block";
    generateQR();
  });
});

document.querySelectorAll(".ec-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".ec-tab").forEach((t) => {
      t.classList.remove("active");
      t.setAttribute("aria-pressed", "false");
    });
    tab.classList.add("active");
    tab.setAttribute("aria-pressed", "true");
    currentEC = tab.dataset.ec;
    generateQR();
  });
});

function escapeWifiValue(str) {
  return str
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/"/g, '\\"')
    .replace(/:/g, "\\:");
}

function buildPayload() {
  switch (currentType) {
    case "url": {
      let url = document.getElementById("urlInput").value.trim();
      if (!url) return null;
      if (!/^https?:\/\//i.test(url)) url = "https://" + url;
      let parsed;
      try {
        parsed = new URL(url);
      } catch {
        showError("Enter a valid website address.");
        return null;
      }
      if (
        !/^https?:\/\/[^/]/i.test(url) ||
        /\s/.test(url) ||
        url.includes("\\") ||
        parsed.username ||
        parsed.password ||
        /^https?:\/\/[^/]+:\/\//i.test(url)
      ) {
        showError("Enter a valid HTTP or HTTPS address without credentials.");
        return null;
      }
      return url;
    }
    case "text": {
      const t = document.getElementById("textInput").value;
      return t.trim() ? t : null;
    }
    case "wifi": {
      const ssid = document.getElementById("wifiSsid").value;
      if (!ssid) return null;
      const security = document.getElementById("wifiSecurity").value;
      const password = document.getElementById("wifiPassword").value;
      const hidden = document.getElementById("wifiHidden").checked;
      let str = `WIFI:T:${security};S:${escapeWifiValue(ssid)};`;
      if (security !== "nopass" && !password) {
        showError("Enter the network password or select an open network.");
        return null;
      }
      if (security !== "nopass") {
        str += `P:${escapeWifiValue(password)};`;
      }
      if (hidden) str += "H:true;";
      str += ";";
      return str;
    }
    case "vcard": {
      const escapeField = (value) =>
        value.replace(/[\\;,]/g, (ch) => "\\" + ch);
      const first = escapeField(document.getElementById("vFirst").value.trim());
      const last = escapeField(document.getElementById("vLast").value.trim());
      if (!first && !last) return null;
      const org = escapeField(document.getElementById("vOrg").value.trim());
      const title = escapeField(document.getElementById("vTitle").value.trim());
      const phone = document.getElementById("vPhone").value.trim();
      const email = document.getElementById("vEmail").value.trim();
      const url = document.getElementById("vUrl").value.trim();

      let lines = ["BEGIN:VCARD", "VERSION:3.0"];
      lines.push(`N:${last};${first};;;`);
      lines.push(`FN:${[first, last].filter(Boolean).join(" ")}`);
      if (org) lines.push(`ORG:${org}`);
      if (title) lines.push(`TITLE:${title}`);
      if (phone) lines.push(`TEL;TYPE=CELL,VOICE:${phone}`);
      if (email) lines.push(`EMAIL;TYPE=INTERNET:${email}`);
      if (url) lines.push(`URL:${url}`);
      lines.push("END:VCARD");
      return lines.join("\r\n") + "\r\n";
    }
    case "email": {
      const addr = document.getElementById("eAddress").value.trim();
      if (!addr) return null;
      if (!/^[^@?#\s]+@[^@?#\s]+$/.test(addr)) {
        showError("Enter a single email address.");
        return null;
      }
      const subject = document.getElementById("eSubject").value;
      const body = document.getElementById("eBody").value;
      let str = `mailto:${addr}`;
      const params = [];
      if (subject) params.push("subject=" + encodeURIComponent(subject));
      if (body) params.push("body=" + encodeURIComponent(body));
      if (params.length) str += "?" + params.join("&");
      return str;
    }
    case "phone": {
      const num = document.getElementById("pNumber").value.trim();
      if (!num) return null;
      if (!/^\+?\d+$/.test(num.replace(/[ ().-]/g, ""))) {
        showError("Check the phone number.");
        return null;
      }
      return "tel:" + num.replace(/[^\d+]/g, "");
    }
  }
  return null;
}

function ecLevelToByteLimit(ec) {
  // Version 40 maximum byte-mode payload by correction level.
  return { L: 2953, M: 2331, Q: 1663, H: 1273 }[ec];
}

function generateQR() {
  hideError();
  document.getElementById("wifiPassword").disabled =
    document.getElementById("wifiSecurity").value === "nopass";
  const payload = buildPayload();
  const previewWrap = document.getElementById("previewWrap");
  const downloadPngBtn = document.getElementById("downloadPngBtn");
  const downloadSvgBtn = document.getElementById("downloadSvgBtn");

  if (!payload) {
    previewWrap.innerHTML =
      '<span class="preview-empty">Fill in the fields to generate your QR code</span>';
    downloadPngBtn.disabled = true;
    downloadSvgBtn.disabled = true;
    lastQrMatrix = null;
    return;
  }

  try {
    const brightness = (id) =>
      document
        .getElementById(id)
        .value.slice(1)
        .match(/../g)
        .reduce(
          (sum, hex, i) => sum + parseInt(hex, 16) * [0.299, 0.587, 0.114][i],
          0,
        );
    if (brightness("bgColor") - brightness("fgColor") < 100)
      showError(
        "Low or reversed contrast. Try darker ink and a lighter background before sharing.",
      );
    const maxBytes = ecLevelToByteLimit(currentEC);
    const payloadBytes = new TextEncoder().encode(payload).length;
    if (payloadBytes > maxBytes) {
      throw new Error(
        `This content is too long to encode at error correction level ${currentEC}. Try a lower error correction level or shorter content.`,
      );
    }

    const qr = qrcode(0, currentEC);
    qr.addData(payload);
    qr.make();

    const moduleCount = qr.getModuleCount();

    const matrix = [];
    for (let r = 0; r < moduleCount; r++) {
      const row = [];
      for (let c = 0; c < moduleCount; c++) {
        row.push(qr.isDark(r, c));
      }
      matrix.push(row);
    }
    lastQrMatrix = matrix;

    renderToCanvas(
      matrix,
      (moduleCount + 8) * Math.ceil(480 / (moduleCount + 8)),
    );
    downloadPngBtn.disabled = false;
    downloadSvgBtn.disabled = false;
  } catch (err) {
    showError(err.message || "Could not generate a QR code from this input.");
    previewWrap.innerHTML =
      '<span class="preview-empty">Could not generate code</span>';
    downloadPngBtn.disabled = true;
    downloadSvgBtn.disabled = true;
    lastQrMatrix = null;
  }
}

function renderToCanvas(matrix, size) {
  const previewWrap = document.getElementById("previewWrap");
  previewWrap.innerHTML = '<canvas id="qrCanvas"></canvas>';
  const canvas = document.getElementById("qrCanvas");
  drawQrToCanvas(canvas, matrix, size);
}

function drawQrToCanvas(canvas, matrix, size) {
  const moduleCount = matrix.length;
  const quietZoneModules = 4;
  const totalModules = moduleCount + quietZoneModules * 2;
  const moduleSize = Math.floor(size / totalModules);
  const offset = Math.floor((size - moduleSize * totalModules) / 2);

  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  const fg = document.getElementById("fgColor").value;
  const bg = document.getElementById("bgColor").value;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = fg;
  for (let r = 0; r < moduleCount; r++) {
    for (let c = 0; c < moduleCount; c++) {
      if (matrix[r][c]) {
        const x = (c + quietZoneModules) * moduleSize;
        const y = (r + quietZoneModules) * moduleSize;
        ctx.fillRect(offset + x, offset + y, moduleSize, moduleSize);
      }
    }
  }
}

function buildSvgString(matrix, size) {
  const moduleCount = matrix.length;
  const quietZoneModules = 4;
  const totalModules = moduleCount + quietZoneModules * 2;

  const fg = document.getElementById("fgColor").value;
  const bg = document.getElementById("bgColor").value;

  let rects = "";
  for (let r = 0; r < moduleCount; r++) {
    for (let c = 0; c < moduleCount; c++) {
      if (matrix[r][c]) {
        const x = c + quietZoneModules;
        const y = r + quietZoneModules;
        rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${fg}"/>`;
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" viewBox="0 0 ${totalModules} ${totalModules}" width="${size}" height="${size}"><rect width="100%" height="100%" fill="${bg}"/>${rects}</svg>`;
}

document.getElementById("downloadPngBtn").addEventListener("click", () => {
  if (!lastQrMatrix) return;
  const exportSize = parseInt(document.getElementById("exportSize").value, 10);
  const exportCanvas = document.createElement("canvas");
  drawQrToCanvas(exportCanvas, lastQrMatrix, exportSize);
  exportCanvas.toBlob((blob) => {
    if (!blob) {
      showError("Could not export. Try a smaller image.");
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "qrcode.png";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, "image/png");
});

document.getElementById("downloadSvgBtn").addEventListener("click", () => {
  if (!lastQrMatrix) return;
  const exportSize = parseInt(document.getElementById("exportSize").value, 10);
  const svgStr = buildSvgString(lastQrMatrix, exportSize);
  const blob = new Blob([svgStr], { type: "image/svg+xml" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "qrcode.svg";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

// Live regeneration on any input change
document.querySelectorAll("input, textarea, select").forEach((el) => {
  el.addEventListener("input", generateQR);
});
