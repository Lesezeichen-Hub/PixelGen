"use strict";

const palettes = {
  island: "141226 1d203b 2c2d50 3c3b66 584c7b 785686 a16b93 c086a0 e2a8b2 f7ceb6 ffe4ba fff2dc 172737 243c52 315766 37747c 4e9694 77b9ab a3d7bd d3ead1 2a302c 3e4935 54633f 748454 9ba760 c3c77a 37263a 53303d 754043 9e554c c67154 df915f f3b16d 483844 64505a 86656a a98378 c1a090 dcc2a8",
  sunset: "1c152d 2d203b 47304f 5e3b59 844866 a95c70 c9787a e39186 f1ae8d fcc491 ffe3ad fff0d2 23283e 343c54 4b5270 616d88 718c9c 8cabb1 b5c9c6 daebd9 2c382e 43513a 626f48 85935d aab371 d1cb85 412739 633645 8a4548 ad5546 ce7149 e78e4f f5a861 57403f 785649 a27556 bc946a d8b383 f1d1a0",
  lagoon: "111c29 1a2c3c 243950 324b62 485e78 66728c 8b86a0 af9cb4 c6b8c5 e0d5da 142e38 1d4350 255b63 2d7477 3b8f89 59ada1 7ac8ae a1dac1 d4edda 2c392d 3e503a 56704a 6b8c56 8da365 b2bc79 48303c 663e48 865353 a96756 c68565 e2a978 f5c286 ffe2ad 655352 8b746e aa9386 c4b099 dccab0 f4e7ca",
};

for (const name of Object.keys(palettes)) {
  palettes[name] = palettes[name].split(" ").map(hex => ({
    hex,
    rgb: hex.match(/../g).map(channel => Number.parseInt(channel, 16)),
  }));
}

const bayer = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

const get = id => document.getElementById(id);
const sourcePreview = get("source-preview");
const pixelPreview = get("pixel-preview");
const sourceSize = get("source-size");
const pixelSize = get("pixel-size");
const resolution = get("resolution");
const dither = get("dither");
const palette = get("palette");
const scale = get("scale");
const fileInput = get("file");
const fileStatus = get("file-status");
const exportStatus = get("export-status");
const demoButton = get("demo-button");
const dropzone = get("dropzone");
const editor = document.querySelector(".editor");
const formatButtons = [...document.querySelectorAll("[data-format]")];

let source;
let fileName = "pixelgen-hafen";
let loadSequence = 0;
let renderFrame = 0;
let exporting = false;

if (/^\/modules\/\d+\//.test(location.pathname)) {
  get("hub-link").hidden = false;
}

function fitDimensions(width, height, longSide) {
  const ratio = longSide / Math.max(width, height);
  return [Math.max(1, Math.round(width * ratio)), Math.max(1, Math.round(height * ratio))];
}

function setStatus(element, message, error = false) {
  element.textContent = message;
  element.dataset.error = String(error);
}

function showSource(image, name, description, isDemo = false) {
  source = image;
  fileName = name;
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  const [previewWidth, previewHeight] = fitDimensions(width, height, Math.min(1400, Math.max(width, height)));
  sourcePreview.width = previewWidth;
  sourcePreview.height = previewHeight;
  const context = sourcePreview.getContext("2d");
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, previewWidth, previewHeight);
  sourceSize.textContent = width + " × " + height;
  demoButton.hidden = isDemo;
  setStatus(fileStatus, description);
  setStatus(exportStatus, "");
  queueRender();
}

function showDemo() {
  loadSequence++;
  showSource(createDemo(), "pixelgen-hafen", "Beispielmotiv · Hafen in der Abenddämmerung", true);
}

async function loadFile(file) {
  const sequence = ++loadSequence;
  const objectURL = URL.createObjectURL(file);
  const image = new Image();
  setStatus(fileStatus, "Bild wird geladen …");
  try {
    image.src = objectURL;
    await image.decode();
    if (sequence !== loadSequence) return;
    if (!image.naturalWidth || !image.naturalHeight) throw new Error("Bildgröße fehlt.");
    showSource(image, file.name.replace(/\.[^.]+$/, "") || "pixelgen", file.name);
  } catch {
    if (sequence === loadSequence) {
      setStatus(fileStatus, "Die Datei konnte nicht als Bild geöffnet werden. Wähle eine Bilddatei wie PNG, JPG oder WebP.", true);
    }
  } finally {
    URL.revokeObjectURL(objectURL);
  }
}

function quantize(image, colors, strength) {
  const { data, width } = image;
  for (let index = 0; index < data.length; index += 4) {
    if (data[index + 3] === 0) continue;
    const pixel = index / 4;
    const x = pixel % width;
    const y = Math.floor(pixel / width);
    const offset = (bayer[(y % 4) * 4 + x % 4] - 7.5) * strength * 2.7;
    const red = data[index] + offset;
    const green = data[index + 1] + offset;
    const blue = data[index + 2] + offset;
    if (!colors) {
      data[index] = Math.round(red / 17) * 17;
      data[index + 1] = Math.round(green / 17) * 17;
      data[index + 2] = Math.round(blue / 17) * 17;
      continue;
    }
    let nearest = colors[0].rgb;
    let shortest = Infinity;
    for (const { rgb } of colors) {
      const dr = red - rgb[0];
      const dg = green - rgb[1];
      const db = blue - rgb[2];
      const distance = dr * dr * 2 + dg * dg * 4 + db * db * 3;
      if (distance < shortest) {
        shortest = distance;
        nearest = rgb;
      }
    }
    data[index] = nearest[0];
    data[index + 1] = nearest[1];
    data[index + 2] = nearest[2];
  }
}

function updateExportSize() {
  get("export-size").textContent = pixelPreview.width * scale.value + " × " + pixelPreview.height * scale.value + " px";
}

function renderPixelImage() {
  renderFrame = 0;
  if (!source) return;
  const width = source.naturalWidth || source.width;
  const height = source.naturalHeight || source.height;
  const [pixelWidth, pixelHeight] = fitDimensions(width, height, Number(resolution.value));
  pixelPreview.width = pixelWidth;
  pixelPreview.height = pixelHeight;
  const context = pixelPreview.getContext("2d", { willReadFrequently: true });
  context.imageSmoothingQuality = "high";
  context.drawImage(source, 0, 0, pixelWidth, pixelHeight);
  const pixels = context.getImageData(0, 0, pixelWidth, pixelHeight);
  quantize(pixels, palettes[palette.value], dither.value / 100);
  context.putImageData(pixels, 0, 0);
  pixelSize.textContent = pixelWidth + " × " + pixelHeight;
  updateExportSize();
  for (const button of formatButtons) button.disabled = exporting;
}

function queueRender() {
  if (!renderFrame) renderFrame = requestAnimationFrame(renderPixelImage);
}

function showPalette() {
  const swatches = get("swatches");
  const colors = palettes[palette.value];
  swatches.hidden = !colors;
  swatches.replaceChildren();
  if (!colors) return;
  for (let index = 0; index < 12; index++) {
    const swatch = document.createElement("span");
    swatch.style.backgroundColor = "#" + colors[Math.round(index * (colors.length - 1) / 11)].hex;
    swatches.append(swatch);
  }
}

function canvasBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Bildexport fehlgeschlagen.")), type, quality);
  });
}

function exportRaster(format) {
  const canvas = document.createElement("canvas");
  canvas.width = pixelPreview.width * scale.value;
  canvas.height = pixelPreview.height * scale.value;
  const context = canvas.getContext("2d");
  if (format === "jpg") {
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  context.imageSmoothingEnabled = false;
  context.drawImage(pixelPreview, 0, 0, canvas.width, canvas.height);
  return canvasBlob(canvas, format === "jpg" ? "image/jpeg" : "image/png", 0.96);
}

function exportPdf() {
  const { width, height } = pixelPreview;
  const pixels = pixelPreview.getContext("2d").getImageData(0, 0, width, height).data;
  const rgb = new Uint8Array(width * height * 3);
  for (let input = 0, output = 0; input < pixels.length; input += 4, output += 3) {
    const alpha = pixels[input + 3] / 255;
    for (let channel = 0; channel < 3; channel++) {
      rgb[output + channel] = Math.round(pixels[input + channel] * alpha + 255 * (1 - alpha));
    }
  }

  const [pageWidth, pageHeight] = width > height ? [841.89, 595.28] : [595.28, 841.89];
  const fit = Math.min((pageWidth - 64) / width, (pageHeight - 64) / height);
  const drawWidth = width * fit;
  const drawHeight = height * fit;
  const drawing = "q\n" + drawWidth.toFixed(3) + " 0 0 " + drawHeight.toFixed(3) + " " +
    ((pageWidth - drawWidth) / 2).toFixed(3) + " " + ((pageHeight - drawHeight) / 2).toFixed(3) + " cm\n/Pixelbild Do\nQ\n";

  const encoder = new TextEncoder();
  const parts = [];
  const offsets = [];
  let length = 0;
  function append(value) {
    const bytes = typeof value === "string" ? encoder.encode(value) : value;
    parts.push(bytes);
    length += bytes.length;
  }
  function object(...body) {
    offsets.push(length);
    append(offsets.length + " 0 obj\n");
    for (const part of body) append(part);
    append("\nendobj\n");
  }

  append("%PDF-1.4\n");
  append(Uint8Array.of(37, 226, 227, 207, 211, 10));
  object("<< /Type /Catalog /Pages 2 0 R >>");
  object("<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  object("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + pageWidth + " " + pageHeight +
    "] /Resources << /XObject << /Pixelbild 4 0 R >> >> /Contents 5 0 R >>");
  object("<< /Type /XObject /Subtype /Image /Width " + width + " /Height " + height +
    " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Interpolate false /Length " + rgb.length + " >>\nstream\n",
    rgb, "\nendstream");
  object("<< /Length " + drawing.length + " >>\nstream\n", drawing, "endstream");

  const xref = length;
  append("xref\n0 " + (offsets.length + 1) + "\n0000000000 65535 f \n");
  for (const offset of offsets) append(String(offset).padStart(10, "0") + " 00000 n \n");
  append("trailer\n<< /Size " + (offsets.length + 1) + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF\n");
  return new Blob(parts, { type: "application/pdf" });
}

async function download(format) {
  const name = fileName + "-pixel." + format;
  if (renderFrame) {
    cancelAnimationFrame(renderFrame);
    renderPixelImage();
  }
  exporting = true;
  for (const button of formatButtons) button.disabled = true;
  setStatus(exportStatus, "");
  try {
    const blob = format === "pdf" ? exportPdf() : await exportRaster(format);
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    setStatus(exportStatus, format.toUpperCase() + " heruntergeladen.");
  } catch {
    setStatus(exportStatus, "Die Datei konnte nicht erstellt werden.", true);
  } finally {
    exporting = false;
    for (const button of formatButtons) button.disabled = false;
  }
}

dropzone.addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", () => {
  const file = fileInput.files[0];
  if (file) loadFile(file);
  fileInput.value = "";
});
function isFileDrag(event) {
  return event.dataTransfer?.types.includes("Files");
}
window.addEventListener("dragover", event => {
  if (!isFileDrag(event)) return;
  event.preventDefault();
  const inside = editor.contains(event.target);
  event.dataTransfer.dropEffect = inside ? "copy" : "none";
  editor.classList.toggle("dragging", inside);
});
editor.addEventListener("dragleave", event => {
  if (!editor.contains(event.relatedTarget)) editor.classList.remove("dragging");
});
window.addEventListener("drop", event => {
  if (!isFileDrag(event)) return;
  event.preventDefault();
  editor.classList.remove("dragging");
  const file = event.dataTransfer.files[0];
  if (file && editor.contains(event.target)) loadFile(file);
});
demoButton.addEventListener("click", showDemo);
resolution.addEventListener("input", () => {
  get("resolution-value").value = resolution.value + " px";
  queueRender();
});
dither.addEventListener("input", () => {
  get("dither-value").value = dither.value + " %";
  queueRender();
});
palette.addEventListener("change", () => {
  showPalette();
  queueRender();
});
scale.addEventListener("change", updateExportSize);
for (const button of formatButtons) {
  button.addEventListener("click", () => download(button.dataset.format));
}

showPalette();
showDemo();
