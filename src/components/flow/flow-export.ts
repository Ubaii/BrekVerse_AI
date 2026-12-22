import {
  FLOW_COLORS,
  FLOW_FONT,
  computeContentBounds,
  type FlowDocument,
} from "./flow-types";

const SVG_NS = "http://www.w3.org/2000/svg";

export function slugifyFilename(input: string): string {
  const slug = input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 60);
  return slug || "flow-diagram";
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadFlowJson(doc: FlowDocument): string {
  const filename = `${slugifyFilename(doc.title || "flow-diagram")}.flow.json`;
  const blob = new Blob([JSON.stringify(doc, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  downloadBlob(blob, filename);
  return filename;
}

function swapPaletteColors(root: Element): void {
  const replacements = new Map<string, string>();
  const dark = FLOW_COLORS.dark;
  const light = FLOW_COLORS.light;
  (Object.keys(dark) as Array<keyof typeof dark>).forEach((key) => {
    if (key === "bg" || key === "grid") return;
    replacements.set(dark[key].toLowerCase(), light[key]);
  });
  const attributes = ["fill", "stroke", "stop-color", "color"];
  const elements: Element[] = [root, ...Array.from(root.querySelectorAll("*"))];
  for (const element of elements) {
    for (const attribute of attributes) {
      const value = element.getAttribute(attribute);
      if (!value) continue;
      const replacement = replacements.get(value.trim().toLowerCase());
      if (replacement) element.setAttribute(attribute, replacement);
    }
  }
}

export type ExportFlowOptions = {
  theme: "dark" | "light";
  scale?: number;
};

export async function exportFlowPng(
  svg: SVGSVGElement,
  doc: FlowDocument,
  options: ExportFlowOptions,
): Promise<string> {
  const palette = options.theme === "light" ? FLOW_COLORS.light : FLOW_COLORS.dark;
  const scale = options.scale ?? 2;
  const bounds = computeContentBounds(doc);

  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone
    .querySelectorAll('[data-export="exclude"]')
    .forEach((element) => element.remove());
  clone.removeAttribute("class");
  clone.removeAttribute("style");
  clone.removeAttribute("data-export");
  if (options.theme === "light") {
    swapPaletteColors(clone);
  }

  clone.setAttribute("xmlns", SVG_NS);
  clone.setAttribute("width", String(bounds.width));
  clone.setAttribute("height", String(bounds.height));
  clone.setAttribute(
    "viewBox",
    `${bounds.x} ${bounds.y} ${bounds.width} ${bounds.height}`,
  );

  const background = document.createElementNS(SVG_NS, "rect");
  background.setAttribute("x", String(bounds.x));
  background.setAttribute("y", String(bounds.y));
  background.setAttribute("width", String(bounds.width));
  background.setAttribute("height", String(bounds.height));
  background.setAttribute("fill", palette.bg);
  clone.insertBefore(background, clone.firstChild);

  const title = doc.title.trim();
  if (title) {
    const titleElement = document.createElementNS(SVG_NS, "text");
    titleElement.setAttribute("x", String(bounds.x + 40));
    titleElement.setAttribute("y", String(bounds.y + 48));
    titleElement.setAttribute("fill", palette.text);
    titleElement.setAttribute("font-family", FLOW_FONT);
    titleElement.setAttribute("font-size", "22");
    titleElement.setAttribute("font-weight", "700");
    titleElement.textContent = title;
    clone.appendChild(titleElement);
  }

  const xml = new XMLSerializer().serializeToString(clone);
  const svgBlob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    const image = new Image();
    image.decoding = "async";
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () =>
        reject(new Error("Gambar diagram gagal dimuat untuk diekspor sebagai PNG."));
      image.src = svgUrl;
    });

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bounds.width * scale);
    canvas.height = Math.round(bounds.height * scale);
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Browser ini tidak menyediakan Canvas 2D untuk ekspor PNG.");
    }
    context.fillStyle = palette.bg;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("PNG gagal dibuat dari canvas."));
      }, "image/png");
    });

    const filename = `${slugifyFilename(doc.title || "flow-diagram")}.png`;
    downloadBlob(pngBlob, filename);
    return filename;
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}
