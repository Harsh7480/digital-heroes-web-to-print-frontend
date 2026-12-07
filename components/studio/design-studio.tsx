"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Circle,
  Copy,
  Download,
  ImagePlus,
  Layers,
  LayoutTemplate,
  LoaderCircle,
  Minus,
  MousePointer2,
  Palette,
  Redo2,
  Save,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Type,
  Undo2,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { Button, buttonClasses } from "@/components/ui/button";
import { requestCartItemQuote } from "@/lib/pricing";
import type { PriceQuote } from "@/lib/pricing";
import { apiRequest, fetchPrivateFile, uploadFile } from "@/lib/api";
import {
  getDesignMetrics,
  getPersistedDesignMetrics,
  type DesignMetrics,
} from "@/lib/design-metrics";
import { loadPublicProducts } from "@/lib/product-catalogue";
import { createDesignFromTemplate, templatesForProduct } from "@/lib/template-workflow.js";
import { useAuth } from "@/lib/store/auth-context";
import { useCart } from "@/lib/store/cart-context";
import type {
  AdminDesignTemplate,
  DesignTemplateSummary,
  Product,
} from "@/lib/types";
import { cn, formatCurrency } from "@/lib/utils";

/* eslint-disable @typescript-eslint/no-explicit-any */

interface SelectedProps {
  uid: string;
  type: string;
  text: string;
  fill: string;
  fontSize: number;
  fontFamily: string;
  textAlign: string;
  opacity: number;
  rotation: number;
}

interface LayerInfo {
  uid: string;
  type: string;
  label: string;
}

interface DesignRecord {
  id: string;
  name: string;
  productId: string | null;
  productSlug?: string | null;
  productName?: string | null;
  canvasJson: Record<string, any>;
  canvasWidth: number | null;
  canvasHeight: number | null;
  printableArea: Record<string, any>;
  assets: string[];
  thumbnailUrl: string | null;
  updatedAt?: string;
}

interface UploadedAsset {
  id: string;
  downloadUrl: string;
}

const EMPTY_CANVAS_METRICS: DesignMetrics = {
  widthMm: 100,
  heightMm: 100,
  bleedMm: 3,
  safeMarginMm: 4,
  canvasWidth: 720,
  canvasHeight: 720,
  pixelsPerMm: 720 / 106,
  trimShape: "rectangle",
  approximate: true,
};

function configureArtboard(canvas: any, metrics: DesignMetrics, fabric: any): void {
  canvas.getObjects()
    .filter((object: any) => object.get("printGuide"))
    .forEach((object: any) => canvas.remove(object));
  canvas.setDimensions({ width: metrics.canvasWidth, height: metrics.canvasHeight });
  canvas.backgroundColor = "#ffffff";

  const scale = metrics.pixelsPerMm;
  const bleed = metrics.bleedMm * scale;
  const safe = (metrics.bleedMm + metrics.safeMarginMm) * scale;
  const trimWidth = metrics.widthMm * scale;
  const trimHeight = metrics.heightMm * scale;
  const guideOptions = {
    fill: "transparent",
    selectable: false,
    evented: false,
    excludeFromExport: true,
    printGuide: true,
    uid: "guide",
  };
  const makeGuide = (shape: "rect" | "circle", inset: number, color: string, dash: number[]) => {
    const options = {
      ...guideOptions,
      left: inset,
      top: inset,
      width: shape === "rect" ? trimWidth - (inset - bleed) * 2 : undefined,
      height: shape === "rect" ? trimHeight - (inset - bleed) * 2 : undefined,
      radius:
        shape === "circle"
          ? Math.max(0, Math.min(trimWidth, trimHeight) / 2 - (inset - bleed))
          : undefined,
      stroke: color,
      strokeWidth: 1.5,
      strokeDashArray: dash,
    };
    return shape === "circle"
      ? new fabric.Circle(options)
      : new fabric.Rect({
          ...options,
          rx: 0,
          ry: 0,
        });
  };

  const trimShape = metrics.trimShape === "circle" ? "circle" : "rect";
  canvas.add(makeGuide(trimShape, bleed, "#f97316", [4, 4]));
  canvas.add(makeGuide(trimShape, safe, "#6366f1", [7, 6]));
  canvas.requestRenderAll();
}

function constrainObject(canvas: any, object: any): void {
  let bounds = object.getBoundingRect();
  const scale = Math.min(
    1,
    canvas.getWidth() / Math.max(1, bounds.width),
    canvas.getHeight() / Math.max(1, bounds.height)
  );
  if (scale < 1) {
    object.scaleX = (object.scaleX ?? 1) * scale;
    object.scaleY = (object.scaleY ?? 1) * scale;
    object.setCoords();
    bounds = object.getBoundingRect();
  }
  const deltaX =
    bounds.left < 0
      ? -bounds.left
      : bounds.left + bounds.width > canvas.getWidth()
        ? canvas.getWidth() - bounds.left - bounds.width
        : 0;
  const deltaY =
    bounds.top < 0
      ? -bounds.top
      : bounds.top + bounds.height > canvas.getHeight()
        ? canvas.getHeight() - bounds.top - bounds.height
        : 0;
  if (deltaX || deltaY) {
    object.set({ left: (object.left ?? 0) + deltaX, top: (object.top ?? 0) + deltaY });
    object.setCoords();
  }
}

function rescaleDesignObjects(
  canvasJson: Record<string, any>,
  scaleX: number,
  scaleY: number
): void {
  if (!Array.isArray(canvasJson.objects)) return;
  const scaleUniform = (scaleX + scaleY) / 2;
  for (const object of canvasJson.objects) {
    if (!object || object.uid === "guide") continue;
    for (const key of ["left", "width", "x1", "x2", "rx"]) {
      if (typeof object[key] === "number") object[key] *= scaleX;
    }
    for (const key of ["top", "height", "y1", "y2", "ry"]) {
      if (typeof object[key] === "number") object[key] *= scaleY;
    }
    for (const key of ["radius", "fontSize", "strokeWidth"]) {
      if (typeof object[key] === "number") object[key] *= scaleUniform;
    }
  }
}

function uid(): string {
  return Math.random().toString(36).slice(2, 9);
}

function labelFor(type: string): string {
  if (type === "textbox" || type === "i-text" || type === "text") return "Text";
  if (type === "rect") return "Rectangle";
  if (type === "circle") return "Circle";
  if (type === "line") return "Line";
  if (type === "image") return "Image";
  return "Object";
}

export function DesignStudio({
  initialSlug,
  initialDesignId,
  initialProductId,
  initialTemplateId,
  initialTemplateName,
  templateMode = false,
}: {
  initialSlug?: string;
  initialDesignId?: string;
  initialProductId?: string;
  initialTemplateId?: string;
  initialTemplateName?: string;
  templateMode?: boolean;
}) {
  const canvasEl = useRef<HTMLCanvasElement>(null);
  const canvasStageRef = useRef<HTMLDivElement>(null);
  const resizePreviewRef = useRef<(activeMetrics: DesignMetrics) => void>(() => {});
  const fabricRef = useRef<any>(null);
  const fabricModuleRef = useRef<any>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const historyRef = useRef<string[]>([]);
  const historyIndexRef = useRef(-1);
  const restoringRef = useRef(false);
  const pendingFilesRef = useRef(new Map<string, File>());
  const objectUrlsRef = useRef<string[]>([]);
  const spacePressedRef = useRef(false);
  const panPositionRef = useRef<{ x: number; y: number } | null>(null);
  const designLoadStartedRef = useRef(false);

  const { user, ready: authReady } = useAuth();
  const { addItem } = useCart();
  const router = useRouter();

  const [availableProducts, setAvailableProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState<string | null>(null);
  const [productReloadKey, setProductReloadKey] = useState(0);
  const [slug, setSlug] = useState(initialSlug ?? "");
  const [sizeLabelState, setSizeLabelState] = useState("");
  const [designName, setDesignName] = useState(initialTemplateName ?? "Untitled design");
  const [designId, setDesignId] = useState<string | null>(null);
  const [designProductId, setDesignProductId] = useState<string | null>(null);
  const [designProductName, setDesignProductName] = useState<string | null>(null);
  const [savedDesignMetrics, setSavedDesignMetrics] = useState<DesignMetrics | null>(null);
  const [savedDesignSizeLabel, setSavedDesignSizeLabel] = useState("");
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadingDesign, setLoadingDesign] = useState(
    Boolean(initialDesignId || initialTemplateId)
  );
  const [selected, setSelected] = useState<SelectedProps | null>(null);
  const [layers, setLayers] = useState<LayerInfo[]>([]);
  const [objectCount, setObjectCount] = useState(0);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [fitScale, setFitScale] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [toast, setToast] = useState<string | null>(null);
  const [defaultPrice, setDefaultPrice] = useState<PriceQuote | null>(null);
  const [priceError, setPriceError] = useState<string | null>(null);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [availableTemplates, setAvailableTemplates] = useState<DesignTemplateSummary[]>([]);
  const [templatesLoading, setTemplatesLoading] = useState(false);
  const [templatesError, setTemplatesError] = useState<string | null>(null);
  const [templateReloadKey, setTemplateReloadKey] = useState(0);
  const [selectingTemplateId, setSelectingTemplateId] = useState<string | null>(null);
  const [savingTemplate, setSavingTemplate] = useState(false);

  const product = availableProducts.find((item) => item.slug === slug) ?? null;
  const sizeLabel =
    savedDesignSizeLabel ||
    product?.sizes.find((option) => option.label === sizeLabelState)?.label ||
    product?.sizes[0]?.label ||
    sizeLabelState;
  const metrics = useMemo(
    () =>
      product
        ? savedDesignMetrics ?? getDesignMetrics(product, sizeLabel)
        : savedDesignMetrics ?? EMPTY_CANVAS_METRICS,
    [product, savedDesignMetrics, sizeLabel]
  );
  const metricsRef = useRef(metrics);
  metricsRef.current = metrics;

  useEffect(() => {
    let active = true;
    setProductsLoading(true);
    setProductsError(null);
    loadPublicProducts()
      .then((products) => {
        if (!active) return;
        const activeProducts = products.filter((item) => item.active);
        setAvailableProducts(activeProducts);
        const initialProduct = activeProducts.find((item) => item.id === initialProductId);
        setSlug((current) => current || initialProduct?.slug || activeProducts[0]?.slug || "");
      })
      .catch((error: unknown) => {
        if (active) {
          setAvailableProducts([]);
          setProductsError(
            error instanceof Error ? error.message : "The product catalogue could not be loaded."
          );
        }
      })
      .finally(() => {
        if (active) setProductsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [initialProductId, productReloadKey]);

  const selectedProductId = product?.id ?? null;

  useEffect(() => {
    if (!templatesOpen || user?.role !== "customer" || !selectedProductId) {
      setAvailableTemplates([]);
      setTemplatesError(null);
      return;
    }

    let active = true;
    setTemplatesLoading(true);
    setTemplatesError(null);
    apiRequest<DesignTemplateSummary[]>(
      `/templates?productId=${encodeURIComponent(selectedProductId)}`
    )
      .then((templates) => {
        if (active) setAvailableTemplates(templatesForProduct(templates, selectedProductId));
      })
      .catch((error: unknown) => {
        if (active) {
          setTemplatesError(
            error instanceof Error ? error.message : "Could not load product templates."
          );
        }
      })
      .finally(() => {
        if (active) setTemplatesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedProductId, templateReloadKey, templatesOpen, user?.role]);

  useEffect(() => {
    if (productsLoading) return;
    const refreshCatalogue = () => setProductReloadKey((value) => value + 1);
    window.addEventListener("focus", refreshCatalogue);
    return () => window.removeEventListener("focus", refreshCatalogue);
  }, [productsLoading]);

  useEffect(() => {
    let cancelled = false;
    setDefaultPrice(null);
    setPriceError(null);
    if (!product) {
      setPriceError(
        productsError ??
          (designProductId
            ? "This saved design's product is not currently available for new orders."
            : "Select an active product to see its price.")
      );
      return () => {
        cancelled = true;
      };
    }

    requestCartItemQuote({
      id: "design-studio-quote",
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      from: product.from,
      to: product.to,
      icon: product.icon,
      size: sizeLabel,
      stock: product.stocks[0]?.label ?? "",
      finish: product.finishes[0]?.label ?? "",
      turnaround: product.turnaround[0]?.label ?? "",
      quantity: product.minQty,
      unitPrice: 0,
      total: 0,
    })
      .then((quote) => {
        if (!cancelled) setDefaultPrice(quote);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setPriceError(error instanceof Error ? error.message : "Unable to calculate this price.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [designProductId, product, productsError, sizeLabel]);

  const refreshLayers = useCallback(() => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const objects: any[] = canvas.getObjects();
    const list = objects
      .filter((obj) => obj.get("uid") !== "guide")
      .map((obj) => ({
        uid: String(obj.get("uid") ?? ""),
        type: obj.type,
        label:
          obj.type === "textbox"
            ? String(obj.text ?? "Text").slice(0, 22) || "Text"
            : labelFor(obj.type),
      }))
      .reverse();
    setLayers(list);
    setObjectCount(list.length);
  }, []);

  const syncSelection = useCallback(() => {
    const canvas = fabricRef.current;
    const obj = canvas?.getActiveObject();
    if (!obj) {
      setSelected(null);
      return;
    }
    setSelected({
      uid: String(obj.get("uid") ?? ""),
      type: obj.type,
      text: obj.type === "textbox" ? String(obj.text ?? "") : "",
      fill:
        typeof obj.fill === "string"
          ? obj.fill
          : typeof obj.stroke === "string"
            ? obj.stroke
            : "#4f46e5",
      fontSize: Number(obj.fontSize ?? 32),
      fontFamily: String(obj.fontFamily ?? "Arial"),
      textAlign: String(obj.textAlign ?? "left"),
      opacity: Math.round((obj.opacity ?? 1) * 100),
      rotation: Math.round(obj.angle ?? 0),
    });
  }, []);

  const pushHistory = useCallback(() => {
    const canvas = fabricRef.current;
    if (!canvas || restoringRef.current) return;
    const snapshot = JSON.stringify(canvas.toJSON(["uid", "assetUploadId", "assetPendingId"]));
    if (historyRef.current[historyIndexRef.current] === snapshot) return;
    historyRef.current = historyRef.current.slice(0, historyIndexRef.current + 1);
    historyRef.current.push(snapshot);
    if (historyRef.current.length > 40) historyRef.current.shift();
    historyIndexRef.current = historyRef.current.length - 1;
    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(false);
  }, []);

  useEffect(() => {
    let disposed = false;
    let canvas: any;

    (async () => {
      const fabric = await import("fabric");
      if (disposed || !canvasEl.current) return;
      fabricModuleRef.current = fabric;
      canvas = new fabric.Canvas(canvasEl.current, {
        backgroundColor: "#ffffff",
        preserveObjectStacking: true,
        selection: true,
      });
      fabricRef.current = canvas;
      restoringRef.current = true;
      configureArtboard(canvas, metricsRef.current, fabric);
      restoringRef.current = false;

      canvas.on("object:added", () => {
        refreshLayers();
        pushHistory();
      });
      canvas.on("object:removed", () => {
        refreshLayers();
        pushHistory();
      });
      canvas.on("object:modified", (event: any) => {
        if (event.target) constrainObject(canvas, event.target);
        syncSelection();
        pushHistory();
      });
      canvas.on("selection:created", syncSelection);
      canvas.on("selection:updated", syncSelection);
      canvas.on("selection:cleared", () => setSelected(null));
      canvas.on("mouse:down", (event: any) => {
        if (!spacePressedRef.current) return;
        const pointer = event.e as MouseEvent;
        panPositionRef.current = { x: pointer.clientX, y: pointer.clientY };
        canvas.selection = false;
        canvas.setCursor("grabbing");
      });
      canvas.on("mouse:move", (event: any) => {
        const position = panPositionRef.current;
        if (!position) return;
        const pointer = event.e as MouseEvent;
        const transform = canvas.viewportTransform;
        if (!transform) return;
        transform[4] += pointer.clientX - position.x;
        transform[5] += pointer.clientY - position.y;
        panPositionRef.current = { x: pointer.clientX, y: pointer.clientY };
        canvas.setViewportTransform(transform);
      });
      canvas.on("mouse:up", () => {
        panPositionRef.current = null;
        canvas.selection = true;
        canvas.setCursor(spacePressedRef.current ? "grab" : "default");
      });

      refreshLayers();
      pushHistory();
      setReady(true);
    })();

    return () => {
      disposed = true;
      if (canvas) canvas.dispose();
      fabricRef.current = null;
      fabricModuleRef.current = null;
    };
  }, [refreshLayers, pushHistory, syncSelection]);

  useEffect(() => {
    const canvas = fabricRef.current;
    const fabric = fabricModuleRef.current;
    if (!ready || !canvas || !fabric) return;
    restoringRef.current = true;
    configureArtboard(canvas, metrics, fabric);
    restoringRef.current = false;
    refreshLayers();
  }, [metrics, ready, refreshLayers]);

  useEffect(() => {
    const canvas = fabricRef.current;
    const stage = canvasStageRef.current;
    if (!ready || !canvas || !stage) return;

    const resizePreview = (activeMetrics = metrics) => {
      const availableWidth = Math.max(1, stage.clientWidth - 32);
      const fitScale = Math.min(
        availableWidth / activeMetrics.canvasWidth,
        720 / activeMetrics.canvasHeight
      );
      setFitScale(fitScale);
      const displayScale = fitScale * zoom;
      canvas.setDimensions(
        {
          width: `${Math.round(activeMetrics.canvasWidth * displayScale)}px`,
          height: `${Math.round(activeMetrics.canvasHeight * displayScale)}px`,
        },
        { cssOnly: true }
      );
    };

    resizePreviewRef.current = resizePreview;
    const observer = new ResizeObserver(() => resizePreview());
    observer.observe(stage);
    resizePreview();

    return () => {
      observer.disconnect();
      resizePreviewRef.current = () => {};
    };
  }, [metrics, ready, zoom]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(
    () => () => {
      objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      objectUrlsRef.current = [];
    },
    []
  );

  useEffect(() => {
    if (
      (!initialDesignId && !initialTemplateId) ||
      !authReady ||
      !ready ||
      productsLoading ||
      designLoadStartedRef.current
    ) return;
    if (!user) {
      setLoadingDesign(false);
      setToast("Sign in to reopen this saved design or template.");
      return;
    }
    if (initialTemplateId && user.role !== "admin") {
      setLoadingDesign(false);
      setToast("Only an administrator can edit reusable templates.");
      return;
    }

    designLoadStartedRef.current = true;
    void (async () => {
      try {
        let design: DesignRecord;
        if (initialTemplateId) {
          const template = await apiRequest<AdminDesignTemplate>(
            `/admin/templates/${initialTemplateId}`
          );
          design = {
            id: template.id,
            name: template.name,
            productId: template.productId,
            productSlug: template.productSlug,
            productName: template.productName,
            canvasJson: template.canvasJson,
            canvasWidth: template.canvasWidth,
            canvasHeight: template.canvasHeight,
            printableArea: template.printableArea,
            assets: [],
            thumbnailUrl: null,
          };
        } else {
          design = await apiRequest<DesignRecord>(`/designs/${initialDesignId}`);
        }
        const targetProduct = design.productId
          ? availableProducts.find((item) => item.id === design.productId) ?? null
          : availableProducts.find((item) => item.slug === design.productSlug) ?? null;
        const targetSize =
          typeof design.printableArea?.sizeLabel === "string"
            ? design.printableArea.sizeLabel
            : targetProduct?.sizes[0]?.label ?? "";
        const storedMetrics = getPersistedDesignMetrics(design.printableArea ?? {});
        const targetMetrics =
          storedMetrics ??
          (targetProduct ? getDesignMetrics(targetProduct, targetSize) : EMPTY_CANVAS_METRICS);
        const hydratedJson = JSON.parse(JSON.stringify(design.canvasJson)) as Record<string, any>;
        const legacyWidthMm = Number(design.printableArea?.widthMm);
        const legacyHeightMm = Number(design.printableArea?.heightMm);
        const recordedWidth = Number(design.canvasWidth);
        const recordedHeight = Number(design.canvasHeight);
        const savedWidth =
          recordedWidth > 0 &&
          (!Number.isFinite(legacyWidthMm) || Math.abs(recordedWidth - legacyWidthMm) > 0.01)
            ? recordedWidth
            : targetMetrics.canvasWidth;
        const savedHeight =
          recordedHeight > 0 &&
          (!Number.isFinite(legacyHeightMm) || Math.abs(recordedHeight - legacyHeightMm) > 0.01)
            ? recordedHeight
            : targetMetrics.canvasHeight;
        if (savedWidth > 0 && savedHeight > 0) {
          rescaleDesignObjects(
            hydratedJson,
            targetMetrics.canvasWidth / savedWidth,
            targetMetrics.canvasHeight / savedHeight
          );
        }

        for (const object of hydratedJson.objects ?? []) {
          const assetId =
            object.assetUploadId ??
            (typeof object.src === "string" && object.src.startsWith("dh-upload:")
              ? object.src.slice("dh-upload:".length)
              : null);
          if (!assetId) continue;
          const blob = await fetchPrivateFile(`/uploads/${assetId}/download`);
          const objectUrl = URL.createObjectURL(blob);
          objectUrlsRef.current.push(objectUrl);
          object.src = objectUrl;
          object.assetUploadId = assetId;
        }

        setDesignId(initialTemplateId ? null : design.id);
        setDesignProductId(design.productId);
        setDesignProductName(design.productName ?? design.productSlug ?? null);
        setDesignName(design.name);
        setSlug(targetProduct?.slug ?? "");
        setSizeLabelState(targetSize);
        setSavedDesignSizeLabel(targetSize);
        setSavedDesignMetrics(storedMetrics ?? (targetProduct ? null : EMPTY_CANVAS_METRICS));

        const canvas = fabricRef.current;
        if (!canvas || !fabricModuleRef.current) {
          throw new Error("The design canvas is not ready.");
        }
        restoringRef.current = true;
        await canvas.loadFromJSON(hydratedJson);
        configureArtboard(canvas, targetMetrics, fabricModuleRef.current);
        resizePreviewRef.current(targetMetrics);
        canvas.requestRenderAll();
        restoringRef.current = false;
        refreshLayers();
        pushHistory();
      } catch (error) {
        restoringRef.current = false;
        setToast(
          error instanceof Error
            ? error.message
            : "Could not reopen this saved design or template."
        );
      } finally {
        setLoadingDesign(false);
      }
    })();
  }, [
    authReady,
    initialDesignId,
    initialTemplateId,
    pushHistory,
    availableProducts,
    productsLoading,
    ready,
    refreshLayers,
    user,
    zoom,
  ]);

  const addText = useCallback(async () => {
    const fabric = await import("fabric");
    const canvas = fabricRef.current;
    if (!canvas) return;
    const text = new fabric.Textbox("Double-click to edit", {
      left: canvas.getWidth() / 2,
      top: canvas.getHeight() / 2,
      originX: "center",
      originY: "center",
      width: canvas.getWidth() * 0.85,
      fontSize: Math.min(240, Math.max(12, canvas.getHeight() * 0.3)),
      fontFamily: "Inter, ui-sans-serif, sans-serif",
      fontWeight: "700",
      fill: "#0f172a",
      textAlign: "center",
    });
    text.set("uid", uid());
    canvas.add(text);
    constrainObject(canvas, text);
    canvas.setActiveObject(text);
    canvas.requestRenderAll();
    syncSelection();
  }, [syncSelection]);

  const addShape = useCallback(
    async (kind: "rect" | "circle" | "line") => {
      const fabric = await import("fabric");
      const canvas = fabricRef.current;
      if (!canvas) return;
      const shape =
        kind === "line"
          ? new fabric.Line(
              (() => {
                const lineWidth = canvas.getWidth() * 0.85;
                return [
                  canvas.getWidth() / 2 - lineWidth / 2,
                  canvas.getHeight() / 2,
                  canvas.getWidth() / 2 + lineWidth / 2,
                  canvas.getHeight() / 2,
                ];
              })(),
              { stroke: "#4f46e5", strokeWidth: (4 / 3) * metricsRef.current.pixelsPerMm }
            )
          : kind === "rect"
          ? (() => {
              const width = canvas.getWidth() * 0.78;
              const height = canvas.getHeight() * 0.68;
              const strokeWidth = (2 / 3) * metricsRef.current.pixelsPerMm;
              return new fabric.Rect({
                left: (canvas.getWidth() - width) / 2,
                top: (canvas.getHeight() - height) / 2,
                width,
                height,
                rx: 4 * metricsRef.current.pixelsPerMm,
                ry: 4 * metricsRef.current.pixelsPerMm,
                fill: "#eef2ff",
                stroke: "#4f46e5",
                strokeWidth,
              });
            })()
          : new fabric.Circle({
              left: canvas.getWidth() / 2 - Math.min(
                (40 / 3) * metricsRef.current.pixelsPerMm,
                canvas.getWidth() * 0.28,
                canvas.getHeight() * 0.4
              ),
              top: canvas.getHeight() / 2 - Math.min(
                (40 / 3) * metricsRef.current.pixelsPerMm,
                canvas.getWidth() * 0.28,
                canvas.getHeight() * 0.4
              ),
              radius: Math.min(
                (40 / 3) * metricsRef.current.pixelsPerMm,
                canvas.getWidth() * 0.28,
                canvas.getHeight() * 0.4
              ),
              fill: "#fef3c7",
              stroke: "#f59e0b",
              strokeWidth: (2 / 3) * metricsRef.current.pixelsPerMm,
            });
      shape.set("uid", uid());
      canvas.add(shape);
      constrainObject(canvas, shape);
      canvas.setActiveObject(shape);
      canvas.requestRenderAll();
      syncSelection();
    },
    [syncSelection]
  );

  const handleImage = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;
      const extension = file.name.split(".").pop()?.toLowerCase();
      const allowedExtensions = ["png", "jpg", "jpeg", "svg"];
      if (!extension || !allowedExtensions.includes(extension) || file.size > 50 * 1024 * 1024) {
        setToast("Choose a PNG, JPG or SVG image under 50 MB.");
        event.target.value = "";
        return;
      }
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const fabric = await import("fabric");
          const canvas = fabricRef.current;
          if (!canvas) return;
          const imageId = uid();
          const image = await fabric.FabricImage.fromURL(String(reader.result));
          image.set({ uid: imageId, assetPendingId: imageId });
          pendingFilesRef.current.set(imageId, file);
          const maxWidth = canvas.getWidth() * 0.7;
          if ((image.width ?? 0) > maxWidth) image.scaleToWidth(maxWidth);
          canvas.add(image);
          canvas.centerObject(image);
          constrainObject(canvas, image);
          canvas.setActiveObject(image);
          canvas.requestRenderAll();
          refreshLayers();
          syncSelection();
        } catch (error) {
          setToast(error instanceof Error ? error.message : "Could not place that image.");
        }
      };
      reader.onerror = () => setToast("Could not read the selected image.");
      reader.readAsDataURL(file);
      event.target.value = "";
    },
    [refreshLayers, syncSelection]
  );

  const deleteSelected = useCallback(() => {
    const canvas = fabricRef.current;
    const obj = canvas?.getActiveObject();
    if (!canvas || !obj) return;
    canvas.remove(obj);
    canvas.discardActiveObject();
    canvas.requestRenderAll();
    setSelected(null);
  }, []);

  const duplicateSelected = useCallback(async () => {
    const canvas = fabricRef.current;
    const obj = canvas?.getActiveObject();
    if (!canvas || !obj) return;
    const clone = await obj.clone();
    clone.set({
      left: (obj.left ?? 0) + 24,
      top: (obj.top ?? 0) + 24,
      uid: uid(),
      assetUploadId: obj.assetUploadId,
      assetPendingId: obj.assetPendingId,
    });
    canvas.add(clone);
    canvas.setActiveObject(clone);
    canvas.requestRenderAll();
  }, []);

  const bringForward = useCallback(() => {
    const canvas = fabricRef.current;
    const obj = canvas?.getActiveObject();
    if (!canvas || !obj) return;
    canvas.bringObjectForward(obj);
    canvas.requestRenderAll();
    refreshLayers();
    pushHistory();
  }, [refreshLayers, pushHistory]);

  const sendBackward = useCallback(() => {
    const canvas = fabricRef.current;
    const obj = canvas?.getActiveObject();
    if (!canvas || !obj) return;
    canvas.sendObjectBackwards(obj);
    canvas.requestRenderAll();
    refreshLayers();
    pushHistory();
  }, [refreshLayers, pushHistory]);

  const undo = useCallback(async () => {
    const canvas = fabricRef.current;
    if (!canvas || historyIndexRef.current <= 0) return;
    historyIndexRef.current -= 1;
    const snapshot = historyRef.current[historyIndexRef.current];
    restoringRef.current = true;
    await canvas.loadFromJSON(snapshot);
    if (fabricModuleRef.current) {
      configureArtboard(canvas, metricsRef.current, fabricModuleRef.current);
    }
    canvas.requestRenderAll();
    refreshLayers();
    setSelected(null);
    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(historyIndexRef.current < historyRef.current.length - 1);
    window.setTimeout(() => {
      restoringRef.current = false;
    }, 60);
  }, [refreshLayers]);

  const redo = useCallback(async () => {
    const canvas = fabricRef.current;
    if (!canvas || historyIndexRef.current >= historyRef.current.length - 1) return;
    historyIndexRef.current += 1;
    const snapshot = historyRef.current[historyIndexRef.current];
    restoringRef.current = true;
    await canvas.loadFromJSON(snapshot);
    if (fabricModuleRef.current) {
      configureArtboard(canvas, metricsRef.current, fabricModuleRef.current);
    }
    canvas.requestRenderAll();
    refreshLayers();
    setSelected(null);
    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(historyIndexRef.current < historyRef.current.length - 1);
    window.setTimeout(() => {
      restoringRef.current = false;
    }, 60);
  }, [refreshLayers]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName ?? "";
      if (["INPUT", "TEXTAREA", "SELECT"].includes(tag)) return;
      if (event.code === "Space") {
        event.preventDefault();
        spacePressedRef.current = true;
        if (fabricRef.current) fabricRef.current.setCursor("grab");
        return;
      }
      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        deleteSelected();
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        void undo();
      }
      if (
        (event.ctrlKey || event.metaKey) &&
        (event.key.toLowerCase() === "y" ||
          (event.shiftKey && event.key.toLowerCase() === "z"))
      ) {
        event.preventDefault();
        void redo();
      }
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code !== "Space") return;
      spacePressedRef.current = false;
      panPositionRef.current = null;
      if (fabricRef.current) {
        fabricRef.current.selection = true;
        fabricRef.current.setCursor("default");
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [deleteSelected, undo, redo]);

  const updateSelected = (props: Record<string, unknown>) => {
    const canvas = fabricRef.current;
    const obj = canvas?.getActiveObject();
    if (!canvas || !obj) return;
    obj.set(props);
    canvas.requestRenderAll();
    syncSelection();
    pushHistory();
  };

  const selectLayer = (layerUid: string) => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const obj = canvas.getObjects().find((item: any) => item.get("uid") === layerUid);
    if (!obj) return;
    canvas.setActiveObject(obj);
    canvas.requestRenderAll();
    syncSelection();
  };

  const serializeCanvas = (canvas: any) => {
    const json = canvas.toJSON(["uid", "assetUploadId", "assetPendingId"]);
    for (const object of json.objects ?? []) {
      if (object.type !== "image") continue;
      if (object.assetUploadId) {
        object.src = `dh-upload:${object.assetUploadId}`;
      } else if (object.assetPendingId) {
        object.src = `dh-pending:${object.assetPendingId}`;
      } else {
        throw new Error("An image is missing its secure upload reference.");
      }
      delete object.crossOrigin;
    }
    return json;
  };

  const saveDesign = async (): Promise<DesignRecord | null> => {
    const canvas = fabricRef.current;
    if (!canvas) return null;
    if (!user) {
      setToast("Sign in or create an account to save designs to your library.");
      return null;
    }
    const productId = product?.id ?? designProductId;
    if (!productId) {
      setToast("Select an active product before saving a new design.");
      return null;
    }

    setSaving(true);
    try {
      const canvasJson = serializeCanvas(canvas);
      const payload = {
        name: designName.trim() || "Untitled design",
        productId,
        canvasJson,
        canvasWidth: metrics.canvasWidth,
        canvasHeight: metrics.canvasHeight,
        printableArea: {
          widthMm: metrics.widthMm,
          heightMm: metrics.heightMm,
          bleedMm: metrics.bleedMm,
          safeMarginMm: metrics.safeMarginMm,
          sizeLabel,
          trimShape: metrics.trimShape,
          pixelsPerMm: metrics.pixelsPerMm,
          dpi: 300,
          unit: "mm",
          approximate: metrics.approximate,
        },
        assets: [],
        thumbnailUrl: null,
      };

      let savedDesignId = designId;
      if (!savedDesignId) {
        const initialCanvasJson = {
          ...canvasJson,
          objects: (canvasJson.objects ?? []).filter((object: any) => object.type !== "image"),
        };
        const created = await apiRequest<DesignRecord>("/designs", {
          method: "POST",
          body: { ...payload, canvasJson: initialCanvasJson },
        });
        savedDesignId = created.id;
        setDesignId(created.id);
        setDesignProductId(productId);
      }

      const imageObjects = canvas.getObjects().filter((object: any) => object.assetPendingId);
      const assetIds = new Set<string>();
      for (const object of canvas.getObjects()) {
        if (object.assetUploadId) assetIds.add(String(object.assetUploadId));
      }

      const uploadedPending = new Map<string, string>();
      for (const object of imageObjects) {
        const pendingId = String(object.assetPendingId);
        const existingUploadId = uploadedPending.get(pendingId);
        if (existingUploadId) {
          object.set({ assetUploadId: existingUploadId, assetPendingId: undefined });
          assetIds.add(existingUploadId);
          continue;
        }
        const file = pendingFilesRef.current.get(pendingId);
        if (!file) throw new Error("An image needs to be selected again before saving.");
        const uploaded = await uploadFile<UploadedAsset>(
          "/uploads/images",
          file,
          undefined,
          { designId: savedDesignId }
        );
        if (!uploaded.id) throw new Error("The image upload did not return an asset ID.");
        object.set({ assetUploadId: uploaded.id, assetPendingId: undefined });
        pendingFilesRef.current.delete(pendingId);
        uploadedPending.set(pendingId, uploaded.id);
        assetIds.add(uploaded.id);
      }

      const previewBlob = await fetch(
        canvas.toDataURL({ format: "png", multiplier: 0.5 })
      ).then((response) => response.blob());
      const previewFile = new File([previewBlob], "design-preview.png", { type: "image/png" });
      const preview = await uploadFile<UploadedAsset>(
        "/uploads/images",
        previewFile,
        undefined,
        { designId: savedDesignId }
      );
      if (!preview?.id || !preview.downloadUrl) {
        throw new Error("The design preview could not be saved.");
      }
      assetIds.add(preview.id);

      const updated = await apiRequest<DesignRecord>(`/designs/${savedDesignId}`, {
        method: "PATCH",
        body: {
          ...payload,
          canvasJson: serializeCanvas(canvas),
          assets: [...assetIds],
          thumbnailUrl: preview.downloadUrl,
        },
      });
      setDesignProductId(updated.productId ?? productId);
      setToast("Design saved to your account.");
      return updated;
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Could not save this design.");
      return null;
    } finally {
      setSaving(false);
    }
  };

  const exportPng = () => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL({
      format: "png",
      multiplier: (300 / 25.4) / metrics.pixelsPerMm,
    });
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `${(designName.trim() || "design").replace(/\s+/g, "-").toLowerCase()}-preview.png`;
    link.click();
    setToast("PNG preview exported. Production files still require server-side preflight.");
  };

  const addToCart = async () => {
    if (!product) {
      setToast("Choose an active product before adding this design to your cart.");
      return;
    }
    if (!defaultPrice) {
      setToast(priceError ?? "Please wait for the product price to load.");
      return;
    }
    const saved = await saveDesign();
    if (!saved) return;
    addItem({
      productId: defaultPrice.productId,
      productSlug: product.slug,
      productName: product.name,
      from: product.from,
      to: product.to,
      icon: product.icon,
      size: sizeLabel,
      stock: product.stocks[0]?.label ?? "",
      finish: product.finishes[0]?.label ?? "",
      turnaround: product.turnaround[0]?.label ?? "",
      minQty: product.minQty,
      quantity: product.minQty,
      unitPrice: defaultPrice.unitPrice,
      total: defaultPrice.total,
      configuration: {
        size: sizeLabel,
        ...(product.stocks[0]?.label
          ? { material: product.stocks[0].label, stock: product.stocks[0].label }
          : {}),
        ...(product.finishes[0]?.label ? { finish: product.finishes[0].label } : {}),
        ...(product.turnaround[0]?.label
          ? { turnaround: product.turnaround[0].label }
          : {}),
      },
      artwork: `${(designName.trim() || "design").replace(/\s+/g, "-").toLowerCase()}.png`,
      designId: saved.id,
    });
    setToast(`${product.name} added to cart`);
  };

  const saveTemplate = async () => {
    if (user?.role !== "admin" || !templateMode) {
      setToast("Only an administrator can save reusable templates.");
      return;
    }
    const canvas = fabricRef.current;
    if (!canvas) return;
    if (canvas.getObjects().some((object: any) => object.type === "image")) {
      setToast("Remove image uploads before saving. Customers can add their own images to the template.");
      return;
    }
    const productId = product?.id ?? designProductId;
    if (!productId) {
      setToast("Choose an active product before saving this template.");
      return;
    }

    setSavingTemplate(true);
    try {
      const payload = {
        name: designName.trim() || "Untitled template",
        canvasJson: serializeCanvas(canvas),
        canvasWidth: metrics.canvasWidth,
        canvasHeight: metrics.canvasHeight,
        printableArea: {
          widthMm: metrics.widthMm,
          heightMm: metrics.heightMm,
          bleedMm: metrics.bleedMm,
          safeMarginMm: metrics.safeMarginMm,
          sizeLabel,
          trimShape: metrics.trimShape,
          pixelsPerMm: metrics.pixelsPerMm,
          dpi: 300,
          unit: "mm",
          approximate: metrics.approximate,
        },
        ...(!initialTemplateId ? { productId } : {}),
      };
      await apiRequest<AdminDesignTemplate>(
        initialTemplateId
          ? `/admin/templates/${initialTemplateId}`
          : "/admin/templates",
        {
          method: initialTemplateId ? "PATCH" : "POST",
          body: payload,
        }
      );
      router.push("/admin/templates");
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Could not save this template.");
    } finally {
      setSavingTemplate(false);
    }
  };

  const selectTemplate = async (template: DesignTemplateSummary) => {
    if (!product || user?.role !== "customer") return;
    setSelectingTemplateId(template.id);
    try {
      const newDesign = await createDesignFromTemplate<DesignRecord>(
        (path, options) => apiRequest<DesignRecord>(path, options),
        template.id,
        template.name
      );
      router.push(`/design-studio?designId=${encodeURIComponent(newDesign.id)}`);
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Could not create a design from this template.");
    } finally {
      setSelectingTemplateId(null);
    }
  };

  const canSave = Boolean(product || (designId && designProductId));
  const isTemplateAdmin = templateMode && user?.role === "admin";

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm lg:flex-row lg:flex-wrap lg:items-center">
        <div className="flex shrink-0 items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-gradient-to-br from-brand-600 to-accent-500 text-white">
            <Sparkles className="h-4 w-4" />
          </span>
          <input
            value={designName}
            onChange={(event) => setDesignName(event.target.value)}
            aria-label="Design name"
            className="h-9 w-44 rounded-lg border-0 bg-slate-50 px-3 text-sm font-semibold text-slate-900 ring-1 ring-inset ring-slate-200 focus:ring-2 focus:ring-brand-500"
          />
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <label className="text-xs font-medium text-slate-500" htmlFor="studio-product">
            Product
          </label>
          <select
            id="studio-product"
            value={product?.slug ?? ""}
            disabled={
              productsLoading ||
              availableProducts.length === 0 ||
              Boolean(initialTemplateId)
            }
            onChange={(event) => {
              const nextProduct = availableProducts.find(
                (item) => item.slug === event.target.value
              );
              if (!nextProduct) return;
              setSlug(nextProduct.slug);
              setSizeLabelState(nextProduct.sizes[0]?.label ?? "");
              setDesignProductId(nextProduct.id);
              setDesignProductName(nextProduct.name);
              setSavedDesignMetrics(null);
              setSavedDesignSizeLabel("");
            }}
            className="h-9 max-w-[220px] rounded-lg border-0 bg-slate-50 px-3 text-sm font-medium text-slate-700 ring-1 ring-inset ring-slate-200 focus:ring-2 focus:ring-brand-500"
          >
            <option value="" disabled>
              {productsLoading
                ? "Loading products…"
                : product
                  ? "Select a product"
                  : "Choose an active product"}
            </option>
            {availableProducts.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
        </div>

        {product ? (
          <div className="flex shrink-0 items-center gap-2">
            <label className="text-xs font-medium text-slate-500" htmlFor="studio-size">
              Size
            </label>
            <select
              id="studio-size"
              value={sizeLabel}
              onChange={(event) => {
                setSizeLabelState(event.target.value);
                setSavedDesignMetrics(null);
                setSavedDesignSizeLabel("");
              }}
              className="h-9 max-w-48 rounded-lg border-0 bg-slate-50 px-3 text-sm font-medium text-slate-700 ring-1 ring-inset ring-slate-200 focus:ring-2 focus:ring-brand-500"
            >
              {sizeLabel && !product.sizes.some((option) => option.label === sizeLabel) ? (
                <option value={sizeLabel} disabled>
                  {sizeLabel} (saved option)
                </option>
              ) : null}
              {product.sizes.map((option) => (
                <option key={option.label} value={option.label}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        ) : designId && savedDesignSizeLabel ? (
          <p className="text-xs text-slate-500">Saved size: {savedDesignSizeLabel}</p>
        ) : null}

        {!user && authReady ? (
          <div className="flex shrink-0 items-center gap-2 whitespace-nowrap text-xs">
            <Link href="/login?next=%2Fdesign-studio" className="font-semibold text-brand-700 hover:underline">
              Sign in
            </Link>
            <span className="text-slate-400">or</span>
            <Link href="/register?next=%2Fdesign-studio" className="font-semibold text-brand-700 hover:underline">
              Create account
            </Link>
            <span className="text-slate-400">to save</span>
          </div>
        ) : null}

        <div className="flex max-w-full shrink-0 flex-wrap items-center gap-1.5 lg:ml-auto">
          {user?.role === "customer" && product && !templateMode ? (
            <Button
              variant="outline"
              size="sm"
              className="whitespace-nowrap"
              onClick={() => setTemplatesOpen((open) => !open)}
            >
              <LayoutTemplate className="h-4 w-4" />
              {templatesOpen ? "Hide templates" : "Browse templates"}
            </Button>
          ) : null}
          <button
            type="button"
            onClick={undo}
            disabled={!canUndo}
            className={buttonClasses({ variant: "ghost", size: "icon" })}
            aria-label="Undo"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={!canRedo}
            className={buttonClasses({ variant: "ghost", size: "icon" })}
            aria-label="Redo"
          >
            <Redo2 className="h-4 w-4" />
          </button>
          {isTemplateAdmin ? (
            <Button
              size="sm"
              className="whitespace-nowrap"
              onClick={() => void saveTemplate()}
              disabled={savingTemplate || loadingDesign || !product}
            >
              <Save className="h-4 w-4" /> {savingTemplate ? "Saving…" : "Save template"}
            </Button>
          ) : !templateMode ? (
            <Button variant="outline" size="sm" className="whitespace-nowrap" onClick={() => void saveDesign()} disabled={saving || loadingDesign || !canSave}>
              <Save className="h-4 w-4" /> {saving ? "Saving…" : "Save"}
            </Button>
          ) : null}
          <Button variant="outline" size="sm" className="whitespace-nowrap" onClick={exportPng} disabled={!ready}>
            <Download className="h-4 w-4" /> Export preview
          </Button>
          {!templateMode ? (
            <Button size="sm" className="whitespace-nowrap" onClick={() => void addToCart()} disabled={saving || loadingDesign || !product || !defaultPrice}>
              <ShoppingBag className="h-4 w-4" /> Add to cart
            </Button>
          ) : null}
        </div>
      </div>

      {templateMode && user?.role === "admin" ? (
        <p role="status" className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-900">
          Template artwork is product-specific. Add text and shapes here; private image uploads are not shared across customer accounts.
        </p>
      ) : null}
      {templateMode && user && user.role !== "admin" ? (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          Reusable templates can only be created or edited by an administrator.
        </p>
      ) : null}

      {productsLoading ? (
        <p role="status" className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
          <LoaderCircle className="h-4 w-4 animate-spin" /> Loading active products…
        </p>
      ) : null}
      {productsError ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <span>Could not load active products: {productsError}</span>
          <Button variant="outline" size="sm" onClick={() => setProductReloadKey((value) => value + 1)}>
            Retry
          </Button>
        </div>
      ) : null}
      {!productsLoading && !productsError && availableProducts.length === 0 ? (
        <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          No active products are currently available for new designs.
        </p>
      ) : null}
      {!productsLoading && !productsError && initialSlug && !product ? (
        <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          This product is unavailable for new designs. Choose an active product to continue.
        </p>
      ) : null}
      {!productsLoading && designId && designProductId && !product ? (
        <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {productsError
            ? `Could not verify whether ${designProductName || "this design’s original product"} is active. The saved design remains editable, but it cannot be added to a new order until an active product is available.`
            : `${designProductName || "This design’s original product"} is no longer active. The saved design remains editable, but it cannot be added to a new order unless you select an active product.`}
        </p>
      ) : null}

      {templatesOpen && user?.role === "customer" && product ? (
        <section aria-label="Available design templates" className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Templates for {product.name}</h2>
              <p className="mt-1 text-xs text-slate-500">
                Starting from a template creates a separate saved design; your current design is unchanged.
              </p>
            </div>
          </div>
          {templatesLoading ? (
            <p role="status" className="flex items-center gap-2 text-sm text-slate-600">
              <LoaderCircle className="h-4 w-4 animate-spin" /> Loading published templates…
            </p>
          ) : null}
          {templatesError ? (
            <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
              <span>Could not load templates: {templatesError}</span>
              <Button variant="outline" size="sm" onClick={() => setTemplateReloadKey((value) => value + 1)}>
                Retry
              </Button>
            </div>
          ) : null}
          {!templatesLoading && !templatesError && availableTemplates.length === 0 ? (
            <p role="status" className="text-sm text-slate-500">No published templates are available for this product.</p>
          ) : null}
          {availableTemplates.length ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {availableTemplates.map((template) => (
                <article key={template.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{template.name}</p>
                    <p className="truncate text-xs text-slate-500">{template.productName}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void selectTemplate(template)}
                    disabled={Boolean(selectingTemplateId)}
                  >
                    {selectingTemplateId === template.id ? "Creating…" : "Use template"}
                  </Button>
                </article>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[68px_1fr_280px]">
        <div className="flex flex-row gap-1.5 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-sm xl:flex-col xl:overflow-visible">
          <ToolButton label="Select" icon={MousePointer2} active />
          <ToolButton label="Text" icon={Type} onClick={addText} />
          <ToolButton label="Rectangle" icon={Square} onClick={() => addShape("rect")} />
          <ToolButton label="Circle" icon={Circle} onClick={() => addShape("circle")} />
          <ToolButton label="Line" icon={Minus} onClick={() => addShape("line")} />
          <ToolButton
            label="Image"
            icon={ImagePlus}
            onClick={() => fileInput.current?.click()}
            disabled={templateMode}
          />
          <div className="mx-1 hidden h-px bg-slate-200 xl:my-1 xl:block" />
          <ToolButton
            label="Duplicate"
            icon={Copy}
            onClick={duplicateSelected}
            disabled={!selected}
          />
          <ToolButton
            label="Delete"
            icon={Trash2}
            onClick={deleteSelected}
            disabled={!selected}
            danger
          />
          <input
            ref={fileInput}
            type="file"
            accept=".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml"
            className="hidden"
            onChange={handleImage}
          />
        </div>

        <div className="min-w-0 rounded-2xl border border-slate-200 bg-slate-100 p-3 shadow-inner">
          <div className="mb-2 flex items-center justify-between px-1">
            <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Layers className="h-3.5 w-3.5" /> {metrics.widthMm} × {metrics.heightMm} mm ·{" "}
              {metrics.canvasWidth} × {metrics.canvasHeight} px
            </span>
            <div className="flex items-center gap-1">
              <button type="button" className={buttonClasses({ variant: "ghost", size: "icon" })} onClick={() => setZoom((value) => Math.max(0.5, Math.round((value - 0.1) * 10) / 10))} aria-label="Zoom out">
                −
              </button>
              <span className="min-w-12 text-center text-xs text-slate-500">
                {Math.round(fitScale * zoom * 100)}%
              </span>
              <button type="button" className={buttonClasses({ variant: "ghost", size: "icon" })} onClick={() => setZoom((value) => Math.min(2, Math.round((value + 0.1) * 10) / 10))} aria-label="Zoom in">
                +
              </button>
              <button type="button" className={buttonClasses({ variant: "ghost", size: "sm" })} onClick={() => setZoom(1)}>
                Fit
              </button>
            </div>
          </div>
          <div
            ref={canvasStageRef}
            style={{ height: `${metrics.canvasHeight * fitScale * zoom + 16}px` }}
            className="relative flex min-h-[360px] justify-center overflow-auto rounded-xl bg-white p-2 max-lg:min-h-[280px]"
          >
            <div className="relative shadow-sm">
              <canvas ref={canvasEl} className="max-w-full" />
              {ready && objectCount === 0 ? (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-brand-50">
                    <Sparkles className="h-5 w-5 text-brand-500" />
                  </span>
                  <p className="mt-3 text-sm font-semibold text-slate-500">
                    Your canvas is empty
                  </p>
                  <p className="text-xs text-slate-400">
                    Add text, a shape or an image to begin
                  </p>
                </div>
              ) : null}
            </div>
          </div>
          <p className="mt-2 px-1 text-center text-[11px] text-slate-400">
            Orange = trim · purple = safe margin · bleed surrounds trim. Hold Space and drag to pan.
          </p>
          {metrics.approximate ? (
            <p className="mt-1 px-1 text-center text-[11px] font-medium text-amber-700">
              Estimated artboard dimensions; confirm the exact printable size before production.
            </p>
          ) : null}
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <SlidersHorizontal className="h-4 w-4 text-brand-600" /> Properties
            </h3>
            {selected ? (
              <div className="mt-3 space-y-4">
                {selected.type === "textbox" ? (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-500">
                      Text
                    </label>
                    <textarea
                      value={selected.text}
                      onChange={(event) => updateSelected({ text: event.target.value })}
                      rows={2}
                      className="w-full rounded-lg border-0 bg-slate-50 px-3 py-2 text-sm ring-1 ring-inset ring-slate-200 focus:ring-2 focus:ring-brand-500"
                    />
                  </div>
                ) : null}

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">
                    Colour
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={/^#[0-9a-fA-F]{6}$/.test(selected.fill) ? selected.fill : "#4f46e5"}
                      onChange={(event) =>
                        updateSelected(
                          selected.type === "line"
                            ? { stroke: event.target.value }
                            : { fill: event.target.value }
                        )
                      }
                      className="h-9 w-12 cursor-pointer rounded-lg border border-slate-200 bg-white"
                    />
                    <span className="text-xs font-mono text-slate-500">{selected.fill}</span>
                  </div>
                </div>

                {selected.type === "textbox" ? (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-500">
                      Font size · {selected.fontSize}px
                    </label>
                    <input
                      type="range"
                      min={10}
                      max={96}
                      value={selected.fontSize}
                      onChange={(event) =>
                        updateSelected({ fontSize: Number(event.target.value) })
                      }
                      className="w-full accent-brand-600"
                    />
                  </div>
                ) : null}
                {selected.type === "textbox" ? (
                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-xs font-medium text-slate-500">
                      Font
                      <select
                        value={selected.fontFamily}
                        onChange={(event) => updateSelected({ fontFamily: event.target.value })}
                        className="mt-1 h-9 w-full rounded-lg border-0 bg-slate-50 px-2 text-xs text-slate-700 ring-1 ring-inset ring-slate-200"
                      >
                        {["Arial", "Inter", "Georgia", "Verdana", "Courier New"].map((font) => (
                          <option key={font} value={font}>{font}</option>
                        ))}
                      </select>
                    </label>
                    <label className="text-xs font-medium text-slate-500">
                      Align
                      <select
                        value={selected.textAlign}
                        onChange={(event) => updateSelected({ textAlign: event.target.value })}
                        className="mt-1 h-9 w-full rounded-lg border-0 bg-slate-50 px-2 text-xs text-slate-700 ring-1 ring-inset ring-slate-200"
                      >
                        {["left", "center", "right", "justify"].map((alignment) => (
                          <option key={alignment} value={alignment}>{alignment}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                ) : null}

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">
                    Opacity · {selected.opacity}%
                  </label>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={selected.opacity}
                    onChange={(event) =>
                      updateSelected({ opacity: Number(event.target.value) / 100 })
                    }
                    className="w-full accent-brand-600"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">
                    Rotation · {selected.rotation}°
                  </label>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    value={selected.rotation}
                    onChange={(event) =>
                      updateSelected({ angle: Number(event.target.value) })
                    }
                    className="w-full accent-brand-600"
                  />
                </div>

                <div className="flex gap-1.5 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={bringForward}
                    className={buttonClasses({ variant: "ghost", size: "sm", className: "flex-1" })}
                  >
                    <ArrowUp className="h-3.5 w-3.5" /> Front
                  </button>
                  <button
                    type="button"
                    onClick={sendBackward}
                    className={buttonClasses({ variant: "ghost", size: "sm", className: "flex-1" })}
                  >
                    <ArrowDown className="h-3.5 w-3.5" /> Back
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4 rounded-xl bg-slate-50 p-4 text-center">
                <MousePointer2 className="mx-auto h-5 w-5 text-slate-300" />
                <p className="mt-2 text-xs text-slate-500">
                  Select an object to edit its properties
                </p>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <Layers className="h-4 w-4 text-brand-600" /> Layers
              <span className="ml-auto text-xs font-normal text-slate-400">
                {layers.length}
              </span>
            </h3>
            <div className="mt-3 space-y-1">
              {layers.length === 0 ? (
                <p className="rounded-lg bg-slate-50 px-3 py-3 text-center text-xs text-slate-400">
                  No layers yet
                </p>
              ) : (
                layers.map((layer) => (
                  <button
                    key={layer.uid}
                    type="button"
                    onClick={() => selectLayer(layer.uid)}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition",
                      selected?.uid === layer.uid
                        ? "bg-brand-50 text-brand-700"
                        : "hover:bg-slate-50"
                    )}
                  >
                    {layer.type === "textbox" ? (
                      <Type className="h-3.5 w-3.5 text-slate-400" />
                    ) : layer.type === "image" ? (
                      <ImagePlus className="h-3.5 w-3.5 text-slate-400" />
                    ) : layer.type === "circle" ? (
                      <Circle className="h-3.5 w-3.5 text-slate-400" />
                    ) : layer.type === "line" ? (
                      <Minus className="h-3.5 w-3.5 text-slate-400" />
                    ) : (
                      <Square className="h-3.5 w-3.5 text-slate-400" />
                    )}
                    <span className="truncate font-medium text-slate-700">{layer.label}</span>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-brand-200 bg-brand-50/60 p-4">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-brand-800">
              <Palette className="h-3.5 w-3.5" /> Print summary
            </p>
            {product ? (
              <>
                <p className="mt-1 text-xs text-slate-600">
                  {product.minQty} {product.unit}s · {sizeLabel}
                </p>
                <p className="mt-1 text-lg font-black text-slate-900">
                  {defaultPrice
                    ? formatCurrency(defaultPrice.total)
                    : priceError ?? "Calculating price…"}
                </p>
                <Link
                  href={`/products/${product.slug}/configure`}
                  className="mt-1 inline-block text-xs font-semibold text-brand-700 hover:underline"
                >
                  Change options &amp; quantity →
                </Link>
              </>
            ) : (
              <p className="mt-2 text-sm text-slate-600">
                {designId && designProductId
                  ? `Saved product: ${designProductName ?? "unavailable"} · ${priceError ?? "No quote available"}`
                  : productsError ?? "Choose an active product to see its backend quote."}
              </p>
            )}
          </div>
        </div>
      </div>

      {toast ? (
        <div className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-xl">
          <Check className="h-4 w-4 text-emerald-400" /> {toast}
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-1 rounded p-0.5 text-slate-400 hover:text-white"
            aria-label="Dismiss"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}
    </div>
  );
}

function ToolButton({
  label,
  icon: Icon,
  onClick,
  active,
  disabled,
  danger,
}: {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  onClick?: () => void;
  active?: boolean;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className={cn(
        "grid h-11 w-11 shrink-0 place-items-center rounded-xl transition",
        active
          ? "bg-brand-600 text-white shadow-sm"
          : "text-slate-500 hover:bg-slate-100 hover:text-slate-900",
        danger && "hover:bg-rose-50 hover:text-rose-600",
        disabled && "cursor-not-allowed opacity-35 hover:bg-transparent"
      )}
    >
      <Icon className="h-[18px] w-[18px]" />
    </button>
  );
}
