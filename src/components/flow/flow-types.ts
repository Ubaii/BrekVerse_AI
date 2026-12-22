export type FlowNodeKind =
  | "start"
  | "process"
  | "decision"
  | "io"
  | "actor"
  | "usecase"
  | "database"
  | "note";

export type FlowNode = {
  id: string;
  kind: FlowNodeKind;
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
};

export type FlowEdge = {
  id: string;
  from: string;
  to: string;
  label: string;
};

export type FlowDocument = {
  version: 1;
  title: string;
  nodes: FlowNode[];
  edges: FlowEdge[];
};

export type FlowTool = "select" | "connect";

export const FLOW_CANVAS = {
  width: 2000,
  height: 1400,
} as const;

export const FLOW_COLORS = {
  dark: {
    bg: "#0b1016",
    grid: "#141c26",
    nodeFill: "#131c27",
    nodeFillAlt: "#0f1720",
    stroke: "#5a7089",
    accent: "#8eeaf7",
    accentFill: "#12303a",
    text: "#eaf1f8",
    muted: "#9fb1c4",
    edge: "#8a9db3",
    edgeLabelBg: "#0f1720",
    actor: "#dbe6f1",
    variantBorder: "#74879c",
  },
  light: {
    bg: "#ffffff",
    grid: "#eef2f6",
    nodeFill: "#f7fafc",
    nodeFillAlt: "#eef3f8",
    stroke: "#475569",
    accent: "#0e7490",
    accentFill: "#e0f5f9",
    text: "#0f172a",
    muted: "#475569",
    edge: "#475569",
    edgeLabelBg: "#ffffff",
    actor: "#1e293b",
    variantBorder: "#64748b",
  },
} as const;

export type FlowPalette = (typeof FLOW_COLORS)["dark"] | (typeof FLOW_COLORS)["light"];

export const FLOW_FONT =
  "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";

type NodeMeta = {
  label: string;
  defaultLabel: string;
  width: number;
  height: number;
};

export const NODE_META: Record<FlowNodeKind, NodeMeta> = {
  start: {
    label: "Mulai / Selesai",
    defaultLabel: "Mulai",
    width: 150,
    height: 56,
  },
  process: {
    label: "Proses",
    defaultLabel: "Langkah baru",
    width: 170,
    height: 68,
  },
  decision: {
    label: "Keputusan",
    defaultLabel: "Kondisi?",
    width: 164,
    height: 108,
  },
  io: {
    label: "Input / Output",
    defaultLabel: "Data masuk",
    width: 172,
    height: 64,
  },
  actor: {
    label: "Aktor",
    defaultLabel: "Pengguna",
    width: 120,
    height: 136,
  },
  usecase: {
    label: "Use Case",
    defaultLabel: "Aksi pengguna",
    width: 184,
    height: 84,
  },
  database: {
    label: "Database",
    defaultLabel: "Data tersimpan",
    width: 164,
    height: 96,
  },
  note: {
    label: "Catatan",
    defaultLabel: "Tulis catatan",
    width: 164,
    height: 88,
  },
};

export const NODE_KIND_ORDER: FlowNodeKind[] = [
  "start",
  "process",
  "decision",
  "io",
  "actor",
  "usecase",
  "database",
  "note",
];

let idCounter = 0;

export function createId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter.toString(36)}`;
}

export function createNode(kind: FlowNodeKind, x: number, y: number, label?: string): FlowNode {
  const meta = NODE_META[kind];
  return {
    id: createId("node"),
    kind,
    x,
    y,
    width: meta.width,
    height: meta.height,
    label: label ?? meta.defaultLabel,
  };
}

export function clampValue(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function nodeCenter(node: FlowNode): { x: number; y: number } {
  return { x: node.x + node.width / 2, y: node.y + node.height / 2 };
}

function borderPoint(
  node: FlowNode,
  targetX: number,
  targetY: number,
): { x: number; y: number } {
  const { x: cx, y: cy } = nodeCenter(node);
  const dx = targetX - cx;
  const dy = targetY - cy;
  if (dx === 0 && dy === 0) return { x: cx, y: cy };
  const halfW = node.width / 2;
  const halfH = node.height / 2;
  const scaleX = dx === 0 ? Number.POSITIVE_INFINITY : halfW / Math.abs(dx);
  const scaleY = dy === 0 ? Number.POSITIVE_INFINITY : halfH / Math.abs(dy);
  const scale = Math.min(scaleX, scaleY);
  return { x: cx + dx * scale, y: cy + dy * scale };
}

export function edgePoints(
  from: FlowNode,
  to: FlowNode,
): { start: { x: number; y: number }; end: { x: number; y: number }; mid: { x: number; y: number } } {
  const fromCenter = nodeCenter(from);
  const toCenter = nodeCenter(to);
  const start = borderPoint(from, toCenter.x, toCenter.y);
  const end = borderPoint(to, fromCenter.x, fromCenter.y);
  return {
    start,
    end,
    mid: { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 },
  };
}

export function wrapLabel(label: string, maxChars: number): string[] {
  const source = label.trim().length > 0 ? label : " ";
  const paragraphs = source.split(/\r?\n/);
  const lines: string[] = [];
  for (const paragraph of paragraphs) {
    const words = paragraph.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push("");
      continue;
    }
    let current = "";
    for (const word of words) {
      if (!current) {
        if (word.length > maxChars) {
          let restWord = word;
          while (restWord.length > maxChars) {
            lines.push(restWord.slice(0, maxChars));
            restWord = restWord.slice(maxChars);
          }
          current = restWord;
        } else {
          current = word;
        }
      } else if ((`${current} ${word}`).length <= maxChars) {
        current = `${current} ${word}`;
      } else {
        lines.push(current);
        current = word.length > maxChars ? word.slice(0, maxChars) : word;
      }
    }
    if (current) lines.push(current);
  }
  const trimmed = lines.map((line) => line.length > 0 ? line : " ");
  return trimmed.slice(0, 6);
}

export function computeContentBounds(doc: FlowDocument): {
  x: number;
  y: number;
  width: number;
  height: number;
} {
  const padding = 64;
  const titleHeight = doc.title.trim().length > 0 ? 64 : 0;
  if (doc.nodes.length === 0) {
    return { x: 0, y: 0, width: 800, height: 480 };
  }
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const node of doc.nodes) {
    minX = Math.min(minX, node.x);
    minY = Math.min(minY, node.y);
    maxX = Math.max(maxX, node.x + node.width);
    maxY = Math.max(maxY, node.y + node.height);
  }
  const x = Math.floor(minX - padding);
  const y = Math.floor(minY - padding - titleHeight);
  const width = Math.max(560, Math.ceil(maxX - minX + padding * 2));
  const height = Math.max(320, Math.ceil(maxY - minY + padding * 2 + titleHeight));
  return { x, y, width, height };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNodeKind(value: unknown): value is FlowNodeKind {
  return typeof value === "string" && value in NODE_META;
}

export function parseFlowDocument(value: unknown): FlowDocument | null {
  if (!isRecord(value)) return null;
  if (!Array.isArray(value.nodes) || !Array.isArray(value.edges)) return null;

  const nodes: FlowNode[] = [];
  const nodeIds = new Set<string>();
  for (const raw of value.nodes) {
    if (!isRecord(raw)) return null;
    if (typeof raw.id !== "string" || !raw.id.trim() || nodeIds.has(raw.id)) return null;
    if (!isNodeKind(raw.kind)) return null;
    if (typeof raw.x !== "number" || typeof raw.y !== "number") return null;
    if (!Number.isFinite(raw.x) || !Number.isFinite(raw.y)) return null;
    const meta = NODE_META[raw.kind];
    const width =
      typeof raw.width === "number" && Number.isFinite(raw.width) && raw.width >= 40
        ? raw.width
        : meta.width;
    const height =
      typeof raw.height === "number" && Number.isFinite(raw.height) && raw.height >= 32
        ? raw.height
        : meta.height;
    const x = clampValue(raw.x, -200, FLOW_CANVAS.width);
    const y = clampValue(raw.y, -200, FLOW_CANVAS.height);
    nodes.push({
      id: raw.id,
      kind: raw.kind,
      x,
      y,
      width: Math.min(width, 480),
      height: Math.min(height, 320),
      label: typeof raw.label === "string" ? raw.label.slice(0, 240) : meta.defaultLabel,
    });
    nodeIds.add(raw.id);
  }

  const edges: FlowEdge[] = [];
  const edgeIds = new Set<string>();
  for (const raw of value.edges) {
    if (!isRecord(raw)) return null;
    if (typeof raw.id !== "string" || !raw.id.trim() || edgeIds.has(raw.id)) return null;
    if (typeof raw.from !== "string" || typeof raw.to !== "string") return null;
    if (!nodeIds.has(raw.from) || !nodeIds.has(raw.to) || raw.from === raw.to) continue;
    edges.push({
      id: raw.id,
      from: raw.from,
      to: raw.to,
      label: typeof raw.label === "string" ? raw.label.slice(0, 80) : "",
    });
    edgeIds.add(raw.id);
  }

  const title =
    typeof value.title === "string" && value.title.trim().length > 0
      ? value.title.slice(0, 120)
      : "Diagram tanpa judul";

  return { version: 1, title, nodes, edges };
}

export type FlowTemplateId = "flowchart-tugas" | "use-case-belajar" | "kosong";

export const FLOW_TEMPLATES: Array<{ id: FlowTemplateId; label: string }> = [
  { id: "flowchart-tugas", label: "Flowchart alur belajar" },
  { id: "use-case-belajar", label: "Use case belajar" },
  { id: "kosong", label: "Kanvas kosong" },
];

export const DEFAULT_TEMPLATE_ID: FlowTemplateId = "flowchart-tugas";

export function buildTemplate(id: FlowTemplateId): FlowDocument {
  if (id === "use-case-belajar") {
    return {
      version: 1,
      title: "Use case belajar",
      nodes: [
        {
          id: "uc-actor-mhs",
          kind: "actor",
          x: 250,
          y: 220,
          width: NODE_META.actor.width,
          height: NODE_META.actor.height,
          label: "Mahasiswa",
        },
        {
          id: "uc-actor-dosen",
          kind: "actor",
          x: 760,
          y: 340,
          width: NODE_META.actor.width,
          height: NODE_META.actor.height,
          label: "Dosen",
        },
        {
          id: "uc-lihat",
          kind: "usecase",
          x: 460,
          y: 110,
          width: NODE_META.usecase.width,
          height: NODE_META.usecase.height,
          label: "Lihat daftar tugas",
        },
        {
          id: "uc-kerja",
          kind: "usecase",
          x: 460,
          y: 230,
          width: NODE_META.usecase.width,
          height: NODE_META.usecase.height,
          label: "Kerjakan tugas",
        },
        {
          id: "uc-tanya",
          kind: "usecase",
          x: 460,
          y: 350,
          width: NODE_META.usecase.width,
          height: NODE_META.usecase.height,
          label: "Tanya ke Brexa",
        },
        {
          id: "uc-umpan",
          kind: "usecase",
          x: 460,
          y: 470,
          width: NODE_META.usecase.width,
          height: NODE_META.usecase.height,
          label: "Beri umpan balik",
        },
      ],
      edges: [
        { id: "uc-e1", from: "uc-actor-mhs", to: "uc-lihat", label: "" },
        { id: "uc-e2", from: "uc-actor-mhs", to: "uc-kerja", label: "" },
        { id: "uc-e3", from: "uc-actor-mhs", to: "uc-tanya", label: "" },
        { id: "uc-e4", from: "uc-actor-dosen", to: "uc-umpan", label: "" },
      ],
    };
  }
  if (id === "kosong") {
    return {
      version: 1,
      title: "Diagram baru",
      nodes: [],
      edges: [],
    };
  }
  return {
    version: 1,
    title: "Alur belajar",
    nodes: [
      {
        id: "flow-start",
        kind: "start",
        x: 330,
        y: 80,
        width: NODE_META.start.width,
        height: NODE_META.start.height,
        label: "Mulai",
      },
      {
        id: "flow-topic",
        kind: "process",
        x: 320,
        y: 190,
        width: NODE_META.process.width,
        height: NODE_META.process.height,
        label: "Tentukan topik belajar",
      },
      {
        id: "flow-plan",
        kind: "process",
        x: 320,
        y: 310,
        width: NODE_META.process.width,
        height: NODE_META.process.height,
        label: "Susun jadwal dan target",
      },
      {
        id: "flow-check",
        kind: "decision",
        x: 323,
        y: 430,
        width: NODE_META.decision.width,
        height: NODE_META.decision.height,
        label: "Target tercapai?",
      },
      {
        id: "flow-review",
        kind: "process",
        x: 600,
        y: 450,
        width: NODE_META.process.width,
        height: NODE_META.process.height,
        label: "Evaluasi dan perbaiki rencana",
      },
      {
        id: "flow-end",
        kind: "start",
        x: 330,
        y: 620,
        width: NODE_META.start.width,
        height: NODE_META.start.height,
        label: "Selesai",
      },
    ],
    edges: [
      { id: "flow-e1", from: "flow-start", to: "flow-topic", label: "" },
      { id: "flow-e2", from: "flow-topic", to: "flow-plan", label: "" },
      { id: "flow-e3", from: "flow-plan", to: "flow-check", label: "" },
      { id: "flow-e4", from: "flow-check", to: "flow-end", label: "Ya" },
      { id: "flow-e5", from: "flow-check", to: "flow-review", label: "Belum" },
      { id: "flow-e6", from: "flow-review", to: "flow-plan", label: "" },
    ],
  };
}
