"use client";

import {
  ArrowLeftRight,
  Circle,
  CirclePlay,
  Copy,
  Database,
  Diamond,
  Download,
  LoaderCircle,
  MousePointer2,
  Redo2,
  Save,
  Spline,
  Square,
  StickyNote,
  Trash2,
  Undo2,
  Upload,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useTranslate } from "../../lib/i18n";
import {
  DEFAULT_TEMPLATE_ID,
  FLOW_CANVAS,
  FLOW_COLORS,
  FLOW_FONT,
  FLOW_TEMPLATES,
  NODE_KIND_ORDER,
  NODE_META,
  buildTemplate,
  clampValue,
  computeContentBounds,
  createId,
  createNode,
  edgePoints,
  parseFlowDocument,
  wrapLabel,
  type FlowDocument,
  type FlowNode,
  type FlowNodeKind,
  type FlowPalette,
  type FlowTemplateId,
  type FlowTool,
} from "./flow-types";
import {
  downloadFlowJson,
  exportFlowPng,
  slugifyFilename,
} from "./flow-export";

const STORAGE_KEY = "brekverse-flow-document-v1";

const KIND_ICONS: Record<FlowNodeKind, LucideIcon> = {
  start: CirclePlay,
  process: Square,
  decision: Diamond,
  io: ArrowLeftRight,
  actor: UserRound,
  usecase: Circle,
  database: Database,
  note: StickyNote,
};

const baseButton =
  "inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border px-3 text-[12px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] disabled:cursor-not-allowed disabled:opacity-45";
const neutralButton = `${baseButton} border-[var(--app-line-strong)] text-[var(--app-text)] hover:bg-[var(--app-hover)]`;
const activeButton = `${baseButton} border-[var(--app-text)] bg-[var(--app-active)] text-[var(--app-text-strong)]`;
const primaryButton = `${baseButton} border-transparent bg-[var(--app-contrast)] text-[var(--app-contrast-text)] hover:opacity-90`;
const fieldClass =
  "h-9 w-full rounded-lg border border-[var(--app-line-strong)] bg-[var(--app-bg)] px-3 text-[12.5px] text-[var(--app-text)] outline-none placeholder:text-[var(--app-muted)] focus:border-[var(--app-ring)]";
const panelHeading =
  "m-0 text-[11px] font-medium tracking-[0.06em] text-[var(--app-muted)] uppercase";

type SelectedItem = { kind: "node" | "edge"; id: string };
type Notice = { text: string; tone: "info" | "error" };

function NodeText({
  lines,
  cx,
  cy,
  palette,
  fontSize = 13,
  lineHeight = 16,
  weight = 500,
}: {
  lines: string[];
  cx: number;
  cy: number;
  palette: FlowPalette;
  fontSize?: number;
  lineHeight?: number;
  weight?: number;
}) {
  const firstBaseline = cy - ((lines.length - 1) * lineHeight) / 2 + fontSize * 0.35;
  return (
    <text
      x={cx}
      y={firstBaseline}
      textAnchor="middle"
      fontSize={fontSize}
      fontWeight={weight}
      fill={palette.text}
      fontFamily={FLOW_FONT}
    >
      {lines.map((line, index) => (
        <tspan key={index} x={cx} dy={index === 0 ? 0 : lineHeight}>
          {line}
        </tspan>
      ))}
    </text>
  );
}

function NodeVisual({ node, palette }: { node: FlowNode; palette: FlowPalette }) {
  const { x, y, width: w, height: h, kind } = node;
  const cx = x + w / 2;
  const cy = y + h / 2;

  switch (kind) {
    case "start": {
      const lines = wrapLabel(node.label, 16).slice(0, 3);
      return (
        <>
          <rect
            x={x}
            y={y}
            width={w}
            height={h}
            rx={h / 2}
            fill={palette.accentFill}
            stroke={palette.accent}
            strokeWidth={2}
          />
          <NodeText
            lines={lines}
            cx={cx}
            cy={cy}
            palette={palette}
            weight={600}
          />
        </>
      );
    }
    case "decision": {
      const lines = wrapLabel(node.label, 14).slice(0, 4);
      const points = `${cx},${y} ${x + w},${cy} ${cx},${y + h} ${x},${cy}`;
      return (
        <>
          <polygon
            points={points}
            fill={palette.nodeFill}
            stroke={palette.stroke}
            strokeWidth={2}
            strokeLinejoin="round"
          />
          <NodeText
            lines={lines}
            cx={cx}
            cy={cy}
            palette={palette}
            fontSize={12.5}
            lineHeight={15}
          />
        </>
      );
    }
    case "io": {
      const lines = wrapLabel(node.label, 19).slice(0, 3);
      const skew = 18;
      const points = `${x + skew},${y} ${x + w},${y} ${x + w - skew},${y + h} ${x},${y + h}`;
      return (
        <>
          <polygon
            points={points}
            fill={palette.nodeFill}
            stroke={palette.stroke}
            strokeWidth={2}
            strokeLinejoin="round"
          />
          <NodeText lines={lines} cx={cx} cy={cy} palette={palette} />
        </>
      );
    }
    case "actor": {
      const lines = wrapLabel(node.label, 13).slice(0, 2);
      const headY = y + 22;
      const firstLabelY = y + 114;
      return (
        <>
          <g
            fill="none"
            stroke={palette.actor}
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx={cx} cy={headY} r={12} fill={palette.nodeFill} />
            <path
              d={`M ${cx} ${headY + 12} V ${y + 76} M ${cx - 24} ${y + 46} H ${cx + 24} M ${cx} ${y + 76} L ${cx - 20} ${y + 100} M ${cx} ${y + 76} L ${cx + 20} ${y + 100}`}
            />
          </g>
          <text
            x={cx}
            y={firstLabelY}
            textAnchor="middle"
            fontSize={11.5}
            fontWeight={600}
            fill={palette.text}
            fontFamily={FLOW_FONT}
          >
            {lines.map((line, index) => (
              <tspan key={index} x={cx} dy={index === 0 ? 0 : 13}>
                {line}
              </tspan>
            ))}
          </text>
        </>
      );
    }
    case "usecase": {
      const lines = wrapLabel(node.label, 21).slice(0, 3);
      return (
        <>
          <ellipse
            cx={cx}
            cy={cy}
            rx={w / 2}
            ry={h / 2}
            fill={palette.accentFill}
            stroke={palette.stroke}
            strokeWidth={2}
          />
          <NodeText lines={lines} cx={cx} cy={cy} palette={palette} />
        </>
      );
    }
    case "database": {
      const lines = wrapLabel(node.label, 19).slice(0, 3);
      const ry = 14;
      return (
        <>
          <path
            d={`M ${x} ${y + ry} L ${x} ${y + h - ry} A ${w / 2} ${ry} 0 0 0 ${x + w} ${y + h - ry} L ${x + w} ${y + ry} Z`}
            fill={palette.nodeFill}
            stroke={palette.stroke}
            strokeWidth={2}
          />
          <ellipse
            cx={cx}
            cy={y + ry}
            rx={w / 2}
            ry={ry}
            fill={palette.nodeFillAlt}
            stroke={palette.stroke}
            strokeWidth={2}
          />
          <NodeText
            lines={lines}
            cx={cx}
            cy={cy + 8}
            palette={palette}
          />
        </>
      );
    }
    case "note": {
      const lines = wrapLabel(node.label, 19).slice(0, 4);
      const fold = 18;
      return (
        <>
          <path
            d={`M ${x} ${y} H ${x + w - fold} L ${x + w} ${y + fold} V ${y + h} H ${x} Z`}
            fill={palette.nodeFillAlt}
            stroke={palette.stroke}
            strokeWidth={2}
            strokeLinejoin="round"
          />
          <path
            d={`M ${x + w - fold} ${y} V ${y + fold} H ${x + w}`}
            fill="none"
            stroke={palette.stroke}
            strokeWidth={1.5}
          />
          <NodeText lines={lines} cx={cx} cy={cy + 3} palette={palette} fontSize={12.5} />
        </>
      );
    }
    case "process":
    default: {
      const lines = wrapLabel(node.label, 20).slice(0, 3);
      return (
        <>
          <rect
            x={x}
            y={y}
            width={w}
            height={h}
            rx={12}
            fill={palette.nodeFill}
            stroke={palette.stroke}
            strokeWidth={2}
          />
          <NodeText lines={lines} cx={cx} cy={cy} palette={palette} />
        </>
      );
    }
  }
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

export default function FlowDesigner() {
  const t = useTranslate();
  const palette = FLOW_COLORS.dark;
  const svgRef = useRef<SVGSVGElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [doc, setDoc] = useState<FlowDocument>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = parseFlowDocument(JSON.parse(raw) as unknown);
          if (parsed) return parsed;
        }
      } catch {
        // Data lokal rusak atau tidak bisa diakses: mulai dari template.
      }
    }
    return buildTemplate(DEFAULT_TEMPLATE_ID);
  });
  const [tool, setTool] = useState<FlowTool>("select");
  const [selected, setSelected] = useState<SelectedItem | null>(null);
  const [connectSource, setConnectSource] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [templateId, setTemplateId] = useState<FlowTemplateId>(DEFAULT_TEMPLATE_ID);
  const [exportTheme, setExportTheme] = useState<"dark" | "light">("dark");
  const [exporting, setExporting] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [past, setPast] = useState<FlowDocument[]>([]);
  const [future, setFuture] = useState<FlowDocument[]>([]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(doc));
        setSavedAt(
          new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }),
        );
      } catch {
        setNotice({
          text: "Diagram tidak bisa disimpan otomatis di browser ini.",
          tone: "error",
        });
      }
    }, 400);
    return () => window.clearTimeout(timer);
  }, [doc]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 5500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const commit = useCallback(
    (next: FlowDocument) => {
      setPast((stack) => [...stack.slice(-29), doc]);
      setFuture([]);
      setDoc(next);
    },
    [doc],
  );

  const nodeMap = useMemo(
    () => new Map(doc.nodes.map((node) => [node.id, node] as const)),
    [doc.nodes],
  );
  const selectedNode =
    selected?.kind === "node" ? (nodeMap.get(selected.id) ?? null) : null;
  const selectedEdge =
    selected?.kind === "edge"
      ? (doc.edges.find((edge) => edge.id === selected.id) ?? null)
      : null;

  const addNode = (kind: FlowNodeKind) => {
    const meta = NODE_META[kind];
    const container = scrollRef.current;
    let x = 180;
    let y = 150;
    if (container) {
      x = container.scrollLeft + container.clientWidth / 2 - meta.width / 2;
      y = container.scrollTop + container.clientHeight / 2 - meta.height / 2;
    }
    x = clampValue(Math.round(x / 10) * 10, 20, FLOW_CANVAS.width - meta.width - 20);
    y = clampValue(Math.round(y / 10) * 10, 20, FLOW_CANVAS.height - meta.height - 20);
    let attempts = 0;
    while (
      doc.nodes.some(
        (node) => Math.abs(node.x - x) < 32 && Math.abs(node.y - y) < 32,
      ) &&
      attempts < 14
    ) {
      x = clampValue(x + 30, 20, FLOW_CANVAS.width - meta.width - 20);
      y = clampValue(y + 30, 20, FLOW_CANVAS.height - meta.height - 20);
      attempts += 1;
    }
    const node = createNode(kind, x, y);
    commit({ ...doc, nodes: [...doc.nodes, node] });
    setSelected({ kind: "node", id: node.id });
    setTool("select");
    setConnectSource(null);
    setNotice(null);
  };

  const beginDrag = (event: ReactPointerEvent<SVGGElement>, node: FlowNode) => {
    if (tool !== "select" || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    setSelected({ kind: "node", id: node.id });
    setConnectSource(null);

    const startDoc = doc;
    const startX = event.clientX;
    const startY = event.clientY;
    const originX = node.x;
    const originY = node.y;
    let moved = false;

    const onMove = (moveEvent: PointerEvent) => {
      const dx = moveEvent.clientX - startX;
      const dy = moveEvent.clientY - startY;
      if (!moved && Math.hypot(dx, dy) < 3) return;
      if (!moved) {
        moved = true;
        setDraggingId(node.id);
      }
      if (moveEvent.cancelable) moveEvent.preventDefault();
      const x = clampValue(
        Math.round((originX + dx) / 10) * 10,
        0,
        FLOW_CANVAS.width - node.width,
      );
      const y = clampValue(
        Math.round((originY + dy) / 10) * 10,
        0,
        FLOW_CANVAS.height - node.height,
      );
      setDoc((current) => ({
        ...current,
        nodes: current.nodes.map((item) =>
          item.id === node.id ? { ...item, x, y } : item,
        ),
      }));
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      setDraggingId(null);
      if (moved) {
        setPast((stack) => [...stack.slice(-29), startDoc]);
        setFuture([]);
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const handleConnectClick = (node: FlowNode) => {
    if (!connectSource) {
      setConnectSource(node.id);
      setSelected({ kind: "node", id: node.id });
      return;
    }
    if (connectSource === node.id) {
      setConnectSource(null);
      return;
    }
    const sourceId = connectSource;
    const duplicate = doc.edges.some(
      (edge) =>
        (edge.from === sourceId && edge.to === node.id) ||
        (edge.from === node.id && edge.to === sourceId),
    );
    if (duplicate) {
      setNotice({
        text: "Hubungan antara kedua node ini sudah ada.",
        tone: "info",
      });
      setConnectSource(null);
      return;
    }
    const edge = {
      id: createId("edge"),
      from: sourceId,
      to: node.id,
      label: "",
    };
    commit({ ...doc, edges: [...doc.edges, edge] });
    setSelected({ kind: "edge", id: edge.id });
    setConnectSource(null);
    setNotice({
      text: "Hubungan ditambahkan. Klik node lain untuk menambah garis lagi.",
      tone: "info",
    });
  };

  const deleteSelected = useCallback(() => {
    if (!selected) return;
    if (selected.kind === "node") {
      commit({
        ...doc,
        nodes: doc.nodes.filter((node) => node.id !== selected.id),
        edges: doc.edges.filter(
          (edge) => edge.from !== selected.id && edge.to !== selected.id,
        ),
      });
      if (connectSource === selected.id) setConnectSource(null);
    } else {
      commit({
        ...doc,
        edges: doc.edges.filter((edge) => edge.id !== selected.id),
      });
    }
    setSelected(null);
  }, [commit, connectSource, doc, selected]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target)) return;
      if ((event.key === "Delete" || event.key === "Backspace") && selected) {
        event.preventDefault();
        deleteSelected();
      } else if (event.key === "Escape") {
        setSelected(null);
        setConnectSource(null);
        setTool("select");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [deleteSelected, selected]);

  const updateNodeLabel = (label: string) => {
    if (!selectedNode) return;
    setDoc((current) => ({
      ...current,
      nodes: current.nodes.map((node) =>
        node.id === selectedNode.id ? { ...node, label } : node,
      ),
    }));
  };

  const updateEdgeLabel = (label: string) => {
    if (!selectedEdge) return;
    setDoc((current) => ({
      ...current,
      edges: current.edges.map((edge) =>
        edge.id === selectedEdge.id ? { ...edge, label } : edge,
      ),
    }));
  };

  const duplicateSelectedNode = () => {
    if (!selectedNode) return;
    const copy: FlowNode = {
      ...selectedNode,
      id: createId("node"),
      x: clampValue(
        selectedNode.x + 32,
        0,
        FLOW_CANVAS.width - selectedNode.width,
      ),
      y: clampValue(
        selectedNode.y + 32,
        0,
        FLOW_CANVAS.height - selectedNode.height,
      ),
    };
    commit({ ...doc, nodes: [...doc.nodes, copy] });
    setSelected({ kind: "node", id: copy.id });
  };

  const undo = () => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setPast(past.slice(0, -1));
    setFuture([...future.slice(-29), doc]);
    setDoc(previous);
    setSelected(null);
    setConnectSource(null);
  };

  const redo = () => {
    if (future.length === 0) return;
    const next = future[future.length - 1];
    setFuture(future.slice(0, -1));
    setPast([...past.slice(-29), doc]);
    setDoc(next);
    setSelected(null);
    setConnectSource(null);
  };

  const applyTemplate = (nextId: FlowTemplateId) => {
    if (nextId === templateId && doc.nodes.length === 0 && doc.edges.length === 0) {
      return;
    }
    if (
      (doc.nodes.length > 0 || doc.edges.length > 0) &&
      !window.confirm(
        "Ganti diagram saat ini dengan template? Ekspor dulu bila perlu karena perubahan yang belum disimpan di file akan hilang.",
      )
    ) {
      return;
    }
    const template = buildTemplate(nextId);
    commit(template);
    setTemplateId(nextId);
    setSelected(null);
    setConnectSource(null);
    setTool("select");
    const label = FLOW_TEMPLATES.find((item) => item.id === nextId)?.label ?? nextId;
    setNotice({ text: `Template “${label}” dimuat.`, tone: "info" });
  };

  const saveNow = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(doc));
      const time = new Date().toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      });
      setSavedAt(time);
      setNotice({
        text: "Diagram tersimpan di browser ini. Gunakan Ekspor JSON untuk cadangan file.",
        tone: "info",
      });
    } catch {
      setNotice({
        text: "Diagram gagal disimpan di browser ini. Gunakan Ekspor JSON atau PNG.",
        tone: "error",
      });
    }
  };

  const handleExportPng = async () => {
    const svg = svgRef.current;
    if (!svg || exporting) return;
    setExporting(true);
    try {
      const filename = await exportFlowPng(svg, doc, {
        theme: exportTheme,
        scale: 2,
      });
      setNotice({ text: `PNG berhasil diekspor: ${filename}`, tone: "info" });
    } catch (reason) {
      setNotice({
        text:
          reason instanceof Error
            ? reason.message
            : "Diagram gagal diekspor sebagai PNG.",
        tone: "error",
      });
    } finally {
      setExporting(false);
    }
  };

  const handleExportJson = () => {
    const filename = downloadFlowJson(doc);
    setNotice({ text: `File JSON diagram diunduh: ${filename}`, tone: "info" });
  };

  const handleImportFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseFlowDocument(JSON.parse(text) as unknown);
      if (!parsed) {
        setNotice({
          text: "File JSON bukan diagram Flow yang valid.",
          tone: "error",
        });
        return;
      }
      if (
        (doc.nodes.length > 0 || doc.edges.length > 0) &&
        !window.confirm("Ganti diagram saat ini dengan isi file JSON?")
      ) {
        return;
      }
      commit(parsed);
      setSelected(null);
      setConnectSource(null);
      setTool("select");
      setNotice({ text: `Diagram diimpor dari ${file.name}.`, tone: "info" });
    } catch {
      setNotice({
        text: "File JSON tidak dapat dibaca. Periksa formatnya lalu coba lagi.",
        tone: "error",
      });
    }
  };

  const exportBaseName = slugifyFilename(doc.title || "flow-diagram");
  const contentBounds = computeContentBounds(doc);
  const cursorToolClass = tool === "connect" ? "cursor-crosshair" : "cursor-default";

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex flex-none flex-wrap items-center gap-2 border-b border-[var(--app-line)] bg-[var(--app-panel)] px-3 py-2">
        <label className="flex items-center gap-2 text-[11.5px] text-[var(--app-muted)]">
          <span className="whitespace-nowrap">{t("Template")}</span>
          <select
            value={templateId}
            onChange={(event) =>
              applyTemplate(event.currentTarget.value as FlowTemplateId)
            }
            aria-label={t("Pilih template diagram")}
            className="h-9 cursor-pointer rounded-lg border border-[var(--app-line-strong)] bg-[var(--app-bg)] px-2.5 text-[12px] text-[var(--app-text)] outline-none focus:border-[var(--app-ring)]"
          >
            {FLOW_TEMPLATES.map((item) => (
              <option key={item.id} value={item.id}>
                {t(item.label)}
              </option>
            ))}
          </select>
        </label>

        <div className="mx-1 hidden h-6 w-px bg-[var(--app-line)] sm:block" aria-hidden="true" />

        <button
          type="button"
          onClick={undo}
          disabled={past.length === 0}
          className={neutralButton}
          aria-label={t("Batalkan perubahan terakhir")}
          title={t("Batalkan (Ctrl+Z)")}
        >
          <Undo2 size={14} aria-hidden="true" />
          <span className="hidden sm:inline">{t("Batal")}</span>
        </button>
        <button
          type="button"
          onClick={redo}
          disabled={future.length === 0}
          className={neutralButton}
          aria-label={t("Ulangi perubahan")}
          title={t("Ulangi")}
        >
          <Redo2 size={14} aria-hidden="true" />
          <span className="hidden sm:inline">{t("Ulangi")}</span>
        </button>
        <button
          type="button"
          onClick={saveNow}
          className={neutralButton}
          aria-label={t("Simpan diagram di browser")}
        >
          <Save size={14} aria-hidden="true" />
          {t("Simpan")}
        </button>

        <span className="flex-1" />

        <label className="flex items-center gap-2 text-[11.5px] text-[var(--app-muted)]">
          <span className="whitespace-nowrap">{t("Latar PNG")}</span>
          <select
            value={exportTheme}
            onChange={(event) =>
              setExportTheme(event.currentTarget.value === "light" ? "light" : "dark")
            }
            aria-label={t("Pilih latar PNG")}
            className="h-9 cursor-pointer rounded-lg border border-[var(--app-line-strong)] bg-[var(--app-bg)] px-2.5 text-[12px] text-[var(--app-text)] outline-none focus:border-[var(--app-ring)]"
          >
            <option value="dark">{t("Gelap")}</option>
            <option value="light">{t("Terang")}</option>
          </select>
        </label>
        <button
          type="button"
          onClick={handleExportJson}
          className={neutralButton}
          aria-label={t("Ekspor diagram sebagai file JSON")}
        >
          <Upload size={14} className="rotate-180" aria-hidden="true" />
          <span className="hidden md:inline">{t("Ekspor JSON")}</span>
        </button>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className={neutralButton}
          aria-label={t("Impor diagram dari file JSON")}
        >
          <Upload size={14} aria-hidden="true" />
          <span className="hidden md:inline">{t("Impor JSON")}</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          onChange={(event) => {
            void handleImportFile(event);
          }}
          className="hidden"
          aria-hidden="true"
          tabIndex={-1}
        />
        <button
          type="button"
          onClick={() => {
            void handleExportPng();
          }}
          disabled={exporting}
          className={primaryButton}
          aria-label={t("Ekspor diagram sebagai PNG")}
          title={`${exportBaseName}.png`}
        >
          {exporting ? (
            <LoaderCircle size={14} className="animate-spin" aria-hidden="true" />
          ) : (
            <Download size={14} aria-hidden="true" />
          )}
          {exporting ? t("Mengekspor...") : t("Ekspor PNG")}
        </button>
      </div>

      {notice ? (
        <p
          className={`m-0 flex-none border-b border-[var(--app-line)] px-4 py-2 text-[12px] ${
            notice.tone === "error" ? "text-rose-400" : "text-[var(--app-text-soft)]"
          }`}
          role={notice.tone === "error" ? "alert" : "status"}
        >
          {t(notice.text)}
        </p>
      ) : null}

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
        <aside
          className="flex shrink-0 flex-row gap-2 overflow-x-auto border-b border-[var(--app-line)] bg-[var(--app-panel)] p-2 lg:w-[200px] lg:flex-col lg:overflow-x-visible lg:overflow-y-auto lg:border-r lg:border-b-0"
          aria-label={t("Panel alat dan node")}
        >
          <div className="flex shrink-0 flex-row gap-1.5 lg:flex-col">
            <p className={`${panelHeading} hidden px-1 lg:block`}>{t("Alat")}</p>
            <button
              type="button"
              onClick={() => {
                setTool("select");
                setConnectSource(null);
              }}
              aria-pressed={tool === "select"}
              className={`${tool === "select" ? activeButton : neutralButton} shrink-0 justify-start`}
              title={t("Pilih dan seret node")}
            >
              <MousePointer2 size={14} aria-hidden="true" />
              {t("Pilih & geser")}
            </button>
            <button
              type="button"
              onClick={() => {
                setTool("connect");
                setConnectSource(null);
              }}
              aria-pressed={tool === "connect"}
              className={`${tool === "connect" ? activeButton : neutralButton} shrink-0 justify-start`}
              title={t("Klik dua node untuk menghubungkannya")}
            >
              <Spline size={14} aria-hidden="true" />
              {t("Hubungkan")}
            </button>
          </div>

          <div className="flex shrink-0 flex-row gap-1.5 lg:mt-2 lg:flex-col">
            <p className={`${panelHeading} hidden px-1 lg:block`}>
              {t("Tambah node")}
            </p>
            {NODE_KIND_ORDER.map((kind) => {
              const Icon = KIND_ICONS[kind];
              return (
                <button
                  key={kind}
                  type="button"
                  onClick={() => addNode(kind)}
                  aria-label={`${t("Tambah node")} ${t(NODE_META[kind].label)}`}
                  className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-[var(--app-line)] px-2.5 text-left text-[12px] text-[var(--app-text-soft)] transition-colors hover:bg-[var(--app-hover)] hover:text-[var(--app-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)]"
                >
                  <Icon size={14} className="shrink-0" aria-hidden="true" />
                  <span className="whitespace-nowrap">{t(NODE_META[kind].label)}</span>
                </button>
              );
            })}
          </div>
        </aside>

        <div className="relative h-[520px] w-full shrink-0 bg-[#0b1016] lg:h-auto lg:min-h-0 lg:flex-1">
          <div
            ref={scrollRef}
            className="absolute inset-0 overflow-auto overscroll-contain"
          >
            <svg
              ref={svgRef}
              xmlns="http://www.w3.org/2000/svg"
              width={FLOW_CANVAS.width}
              height={FLOW_CANVAS.height}
              viewBox={`0 0 ${FLOW_CANVAS.width} ${FLOW_CANVAS.height}`}
              fontFamily={FLOW_FONT}
              className={`block select-none ${cursorToolClass}`}
              role="application"
              aria-label={t("Kanvas diagram Flow")}
              onPointerDown={(event) => {
                if (event.target === event.currentTarget) {
                  setSelected(null);
                  setConnectSource(null);
                }
              }}
            >
              <defs>
                <pattern
                  id="flow-grid"
                  width="20"
                  height="20"
                  patternUnits="userSpaceOnUse"
                  data-export="exclude"
                >
                  <path
                    d="M 20 0 L 0 0 0 20"
                    fill="none"
                    stroke={palette.grid}
                    strokeWidth="1"
                  />
                </pattern>
                <marker
                  id="flow-arrow"
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 0 L 10 5 L 0 10 z" fill={palette.edge} />
                </marker>
                <marker
                  id="flow-arrow-selected"
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 0 L 10 5 L 0 10 z" fill={palette.accent} />
                </marker>
              </defs>

              <rect
                data-export="exclude"
                x="0"
                y="0"
                width={FLOW_CANVAS.width}
                height={FLOW_CANVAS.height}
                fill={palette.bg}
                pointerEvents="none"
              />
              <rect
                data-export="exclude"
                x="0"
                y="0"
                width={FLOW_CANVAS.width}
                height={FLOW_CANVAS.height}
                fill="url(#flow-grid)"
                pointerEvents="none"
              />

              <g>
                {doc.edges.map((edge) => {
                  const from = nodeMap.get(edge.from);
                  const to = nodeMap.get(edge.to);
                  if (!from || !to) return null;
                  const points = edgePoints(from, to);
                  const isSelected =
                    selected?.kind === "edge" && selected.id === edge.id;
                  const label = edge.label.trim();
                  const labelWidth = label
                    ? Math.min(190, Math.max(34, label.length * 6.4 + 16))
                    : 0;
                  return (
                    <g key={edge.id}>
                      <g pointerEvents="none">
                        <line
                          x1={points.start.x}
                          y1={points.start.y}
                          x2={points.end.x}
                          y2={points.end.y}
                          stroke={palette.edge}
                          strokeWidth={2}
                          markerEnd="url(#flow-arrow)"
                        />
                        {label ? (
                          <>
                            <rect
                              x={points.mid.x - labelWidth / 2}
                              y={points.mid.y - 11}
                              width={labelWidth}
                              height={22}
                              rx={6}
                              fill={palette.edgeLabelBg}
                              stroke={palette.stroke}
                              strokeWidth={0.8}
                            />
                            <text
                              x={points.mid.x}
                              y={points.mid.y + 4}
                              textAnchor="middle"
                              fontSize={11}
                              fill={palette.muted}
                              fontFamily={FLOW_FONT}
                            >
                              {label}
                            </text>
                          </>
                        ) : null}
                      </g>
                      {isSelected ? (
                        <g data-export="exclude" pointerEvents="none">
                          <line
                            x1={points.start.x}
                            y1={points.start.y}
                            x2={points.end.x}
                            y2={points.end.y}
                            stroke={palette.accent}
                            strokeWidth={3}
                            strokeLinecap="round"
                            markerEnd="url(#flow-arrow-selected)"
                          />
                        </g>
                      ) : null}
                      <line
                        data-export="exclude"
                        x1={points.start.x}
                        y1={points.start.y}
                        x2={points.end.x}
                        y2={points.end.y}
                        stroke="transparent"
                        strokeWidth={16}
                        style={{ cursor: "pointer" }}
                        onPointerDown={(event) => {
                          if (tool !== "select") return;
                          event.stopPropagation();
                          setSelected({ kind: "edge", id: edge.id });
                          setConnectSource(null);
                        }}
                      />
                    </g>
                  );
                })}
              </g>

              <g>
                {doc.nodes.map((node) => {
                  const isSelected =
                    selected?.kind === "node" && selected.id === node.id;
                  const isSource = connectSource === node.id;
                  return (
                    <g
                      key={node.id}
                      data-node-id={node.id}
                      style={{
                        cursor:
                          tool === "connect"
                            ? "crosshair"
                            : draggingId === node.id
                              ? "grabbing"
                              : "grab",
                        touchAction: "none",
                      }}
                      onPointerDown={(event) => {
                        event.stopPropagation();
                        if (tool === "connect") {
                          handleConnectClick(node);
                          return;
                        }
                        beginDrag(event, node);
                      }}
                    >
                      <NodeVisual node={node} palette={palette} />
                      {isSelected || isSource ? (
                        <rect
                          data-export="exclude"
                          x={node.x - 7}
                          y={node.y - 7}
                          width={node.width + 14}
                          height={node.height + 14}
                          rx={16}
                          fill="none"
                          stroke={palette.accent}
                          strokeWidth={2}
                          strokeDasharray={isSource ? "7 5" : undefined}
                          pointerEvents="none"
                        />
                      ) : null}
                    </g>
                  );
                })}
              </g>
            </svg>
          </div>

          {doc.nodes.length === 0 ? (
            <div className="pointer-events-none absolute inset-0 grid place-items-center p-6 text-center">
              <div className="max-w-[320px] rounded-2xl border border-[#22303f] bg-[#0f1720]/95 px-5 py-4">
                <p className="m-0 text-[13px] font-medium text-[#eaf1f8]">
                  {t("Kanvas masih kosong")}
                </p>
                <p className="m-0 mt-1.5 text-[12px] leading-[1.6] text-[#9fb1c4]">
                  {t(
                    "Tambahkan node dari panel kiri, lalu aktifkan alat Hubungkan untuk menarik panah antar-node.",
                  )}
                </p>
              </div>
            </div>
          ) : null}
        </div>

        <aside
          className="flex w-full shrink-0 flex-col gap-3 border-t border-[var(--app-line)] bg-[var(--app-panel)] p-3 lg:w-[270px] lg:overflow-y-auto lg:border-t-0 lg:border-l"
          aria-label={t("Panel properti diagram")}
        >
          <div className="flex flex-col gap-1.5">
            <label className={panelHeading} htmlFor="flow-title">
              {t("Judul diagram")}
            </label>
            <input
              id="flow-title"
              value={doc.title}
              maxLength={120}
              onChange={(event) => {
                const title = event.currentTarget.value;
                setDoc((current) => ({ ...current, title }));
              }}
              className={fieldClass}
              placeholder={t("Contoh: Alur pengerjaan tugas")}
            />
          </div>

          <div className="h-px bg-[var(--app-line)]" aria-hidden="true" />

          {selectedNode ? (
            <div className="flex flex-col gap-2">
              <p className={`${panelHeading} m-0`}>
                {t("Node terpilih")} · {t(NODE_META[selectedNode.kind].label)}
              </p>
              <label className="text-[11.5px] text-[var(--app-muted)]" htmlFor="flow-node-label">
                {t("Label node")}
              </label>
              <textarea
                id="flow-node-label"
                value={selectedNode.label}
                maxLength={240}
                rows={3}
                onChange={(event) => updateNodeLabel(event.currentTarget.value)}
                className="w-full resize-y rounded-lg border border-[var(--app-line-strong)] bg-[var(--app-bg)] px-3 py-2 text-[12.5px] leading-[1.5] text-[var(--app-text)] outline-none placeholder:text-[var(--app-muted)] focus:border-[var(--app-ring)]"
                placeholder={t("Tulis label node")}
              />
              <p className="m-0 text-[11px] leading-[1.5] text-[var(--app-muted)]">
                {t("Tekan Enter untuk baris baru. Seret node di kanvas untuk memindahkannya.")}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={duplicateSelectedNode}
                  className={neutralButton}
                >
                  <Copy size={14} aria-hidden="true" />
                  {t("Duplikat")}
                </button>
                <button
                  type="button"
                  onClick={deleteSelected}
                  className={`${baseButton} border-[var(--app-line-strong)] text-rose-400 hover:bg-[var(--app-hover)]`}
                  aria-label={t("Hapus node terpilih")}
                >
                  <Trash2 size={14} aria-hidden="true" />
                  {t("Hapus")}
                </button>
              </div>
            </div>
          ) : selectedEdge ? (
            <div className="flex flex-col gap-2">
              <p className={`${panelHeading} m-0`}>{t("Hubungan terpilih")}</p>
              <label className="text-[11.5px] text-[var(--app-muted)]" htmlFor="flow-edge-label">
                {t("Label hubungan (opsional)")}
              </label>
              <input
                id="flow-edge-label"
                value={selectedEdge.label}
                maxLength={40}
                onChange={(event) => updateEdgeLabel(event.currentTarget.value)}
                className={fieldClass}
                placeholder={t("Contoh: Ya / Tidak")}
              />
              <button
                type="button"
                onClick={deleteSelected}
                className={`${baseButton} w-fit border-[var(--app-line-strong)] text-rose-400 hover:bg-[var(--app-hover)]`}
                aria-label={t("Hapus hubungan terpilih")}
              >
                <Trash2 size={14} aria-hidden="true" />
                {t("Hapus hubungan")}
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <p className={`${panelHeading} m-0`}>{t("Cara pakai")}</p>
              <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-[12px] leading-[1.55] text-[var(--app-muted)]">
                <li>{t("Pilih node atau garis untuk mengubah label dan menghapusnya.")}</li>
                <li>{t("Seret node untuk memindahkan posisi di kanvas.")}</li>
                <li>{t("Aktifkan Hubungkan, lalu klik node asal dan node tujuan untuk membuat panah.")}</li>
                <li>{t("Tekan Delete untuk menghapus item terpilih, Esc untuk batal memilih.")}</li>
              </ul>
            </div>
          )}

          <div className="h-px bg-[var(--app-line)]" aria-hidden="true" />

          <div className="flex flex-col gap-1.5 text-[11.5px] text-[var(--app-muted)]">
            <p className="m-0">
              {doc.nodes.length} {t("node")} · {doc.edges.length} {t("hubungan")} ·{" "}
              {t("kanvas")} {contentBounds.width}×{contentBounds.height}
            </p>
            <p className="m-0 leading-[1.5]" role="status" aria-live="polite">
              {savedAt
                ? `${t("Tersimpan otomatis di browser pukul")} ${savedAt}.`
                : t("Perubahan disimpan otomatis di browser ini.")}
            </p>
            <p className="m-0 leading-[1.5]">
              {t(
                "Ekspor PNG merender diagram ke gambar 2× resolusi. Ekspor JSON menyimpan diagram agar bisa diimpor kembali.",
              )}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
