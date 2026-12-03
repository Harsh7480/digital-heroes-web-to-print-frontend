"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
import { Button, buttonClasses } from "@/components/ui/button";
import { products } from "@/lib/data";
import { computePrice } from "@/lib/pricing";
import { useCart } from "@/lib/store/cart-context";
import { useDesigns } from "@/lib/store/designs-context";
import { cn, formatCurrency } from "@/lib/utils";

/* eslint-disable @typescript-eslint/no-explicit-any */

interface SelectedProps {
  type: string;
  text: string;
  fill: string;
  fontSize: number;
  opacity: number;
  rotation: number;
}

interface LayerInfo {
  uid: string;
  type: string;
  label: string;
}

const CANVAS_WIDTH = 720;
const CANVAS_HEIGHT = 460;

function uid(): string {
  return Math.random().toString(36).slice(2, 9);
}

function labelFor(type: string): string {
  if (type === "textbox" || type === "i-text" || type === "text") return "Text";
  if (type === "rect") return "Rectangle";
  if (type === "circle") return "Circle";
  if (type === "image") return "Image";
  return "Object";
}

export function DesignStudio({ initialSlug }: { initialSlug?: string }) {
  const canvasEl = useRef<HTMLCanvasElement>(null);
  const fabricRef = useRef<any>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const historyRef = useRef<string[]>([]);
  const historyIndexRef = useRef(-1);
  const restoringRef = useRef(false);

  const { addItem } = useCart();
  const { saveDesign } = useDesigns();

  const [slug, setSlug] = useState(initialSlug ?? products[0].slug);
  const [designName, setDesignName] = useState("Untitled design");
  const [ready, setReady] = useState(false);
  const [selected, setSelected] = useState<SelectedProps | null>(null);
  const [layers, setLayers] = useState<LayerInfo[]>([]);
  const [objectCount, setObjectCount] = useState(0);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const product = products.find((item) => item.slug === slug) ?? products[0];
  const defaultPrice = computePrice(product, {
    size: product.sizes[0].label,
    stock: product.stocks[0].label,
    finish: product.finishes[0].label,
    turnaround: product.turnaround[0].label,
    quantity: product.minQty,
  });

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
      type: obj.type,
      text: obj.type === "textbox" ? String(obj.text ?? "") : "",
      fill: typeof obj.fill === "string" ? obj.fill : "#4f46e5",
      fontSize: Number(obj.fontSize ?? 32),
      opacity: Math.round((obj.opacity ?? 1) * 100),
      rotation: Math.round(obj.angle ?? 0),
    });
  }, []);

  const pushHistory = useCallback(() => {
    const canvas = fabricRef.current;
    if (!canvas || restoringRef.current) return;
    const snapshot = JSON.stringify(canvas.toJSON());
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
      canvas = new fabric.Canvas(canvasEl.current, {
        backgroundColor: "#ffffff",
        preserveObjectStacking: true,
        selection: true,
      });
      canvas.setDimensions({ width: CANVAS_WIDTH, height: CANVAS_HEIGHT });

      const guide = new fabric.Rect({
        left: 22,
        top: 22,
        width: CANVAS_WIDTH - 44,
        height: CANVAS_HEIGHT - 44,
        fill: "transparent",
        stroke: "#a5b4fc",
        strokeWidth: 1.5,
        strokeDashArray: [7, 6],
        selectable: false,
        evented: false,
        excludeFromExport: true,
      });
      guide.set("uid", "guide");
      canvas.add(guide);

      fabricRef.current = canvas;

      canvas.on("object:added", () => {
        refreshLayers();
        pushHistory();
      });
      canvas.on("object:removed", () => {
        refreshLayers();
        pushHistory();
      });
      canvas.on("object:modified", () => {
        syncSelection();
        pushHistory();
      });
      canvas.on("selection:created", syncSelection);
      canvas.on("selection:updated", syncSelection);
      canvas.on("selection:cleared", () => setSelected(null));

      refreshLayers();
      pushHistory();
      setReady(true);
    })();

    return () => {
      disposed = true;
      if (canvas) canvas.dispose();
      fabricRef.current = null;
    };
  }, [refreshLayers, pushHistory, syncSelection]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const addText = useCallback(async () => {
    const fabric = await import("fabric");
    const canvas = fabricRef.current;
    if (!canvas) return;
    const text = new fabric.Textbox("Double-click to edit", {
      left: CANVAS_WIDTH / 2,
      top: CANVAS_HEIGHT / 2,
      originX: "center",
      originY: "center",
      width: 280,
      fontSize: 32,
      fontFamily: "Inter, ui-sans-serif, sans-serif",
      fontWeight: "700",
      fill: "#0f172a",
      textAlign: "center",
    });
    text.set("uid", uid());
    canvas.add(text);
    canvas.setActiveObject(text);
    canvas.requestRenderAll();
    syncSelection();
  }, [syncSelection]);

  const addShape = useCallback(
    async (kind: "rect" | "circle") => {
      const fabric = await import("fabric");
      const canvas = fabricRef.current;
      if (!canvas) return;
      const shape =
        kind === "rect"
          ? new fabric.Rect({
              left: CANVAS_WIDTH / 2 - 80,
              top: CANVAS_HEIGHT / 2 - 55,
              width: 160,
              height: 110,
              rx: 12,
              ry: 12,
              fill: "#eef2ff",
              stroke: "#4f46e5",
              strokeWidth: 2,
            })
          : new fabric.Circle({
              left: CANVAS_WIDTH / 2 - 60,
              top: CANVAS_HEIGHT / 2 - 60,
              radius: 60,
              fill: "#fef3c7",
              stroke: "#f59e0b",
              strokeWidth: 2,
            });
      shape.set("uid", uid());
      canvas.add(shape);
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
      const reader = new FileReader();
      reader.onload = async () => {
        const fabric = await import("fabric");
        const canvas = fabricRef.current;
        if (!canvas) return;
        const image = await fabric.FabricImage.fromURL(String(reader.result));
        image.set("uid", uid());
        const maxWidth = 280;
        if ((image.width ?? 0) > maxWidth) image.scaleToWidth(maxWidth);
        canvas.add(image);
        canvas.centerObject(image);
        canvas.setActiveObject(image);
        canvas.requestRenderAll();
        refreshLayers();
        syncSelection();
      };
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
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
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

  const save = () => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const thumbnail = canvas.toDataURL({ format: "png", multiplier: 0.5 });
    saveDesign({
      name: designName.trim() || "Untitled design",
      product: product.name,
      from: product.from,
      to: product.to,
      thumbnail,
    });
    setToast("Design saved to your dashboard");
  };

  const exportPng = () => {
    const canvas = fabricRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL({ format: "png", multiplier: 2 });
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `${(designName.trim() || "design").replace(/\s+/g, "-").toLowerCase()}-print.png`;
    link.click();
    setToast("Print-ready PNG exported");
  };

  const addToCart = () => {
    addItem({
      productSlug: product.slug,
      productName: product.name,
      from: product.from,
      to: product.to,
      icon: product.icon,
      size: product.sizes[0].label,
      stock: product.stocks[0].label,
      finish: product.finishes[0].label,
      turnaround: product.turnaround[0].label,
      quantity: product.minQty,
      unitPrice: defaultPrice.unitPrice,
      total: defaultPrice.total,
      artwork: `${(designName.trim() || "design").replace(/\s+/g, "-").toLowerCase()}.png`,
      designId: null,
    });
    setToast(`${product.name} added to cart`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm lg:flex-row lg:items-center">
        <div className="flex items-center gap-2">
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

        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-slate-500" htmlFor="studio-product">
            Product
          </label>
          <select
            id="studio-product"
            value={slug}
            onChange={(event) => setSlug(event.target.value)}
            className="h-9 rounded-lg border-0 bg-slate-50 px-3 text-sm font-medium text-slate-700 ring-1 ring-inset ring-slate-200 focus:ring-2 focus:ring-brand-500"
          >
            {products.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5 lg:ml-auto">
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
          <Button variant="outline" size="sm" onClick={save}>
            <Save className="h-4 w-4" /> Save
          </Button>
          <Button variant="outline" size="sm" onClick={exportPng}>
            <Download className="h-4 w-4" /> Export
          </Button>
          <Button size="sm" onClick={addToCart}>
            <ShoppingBag className="h-4 w-4" /> Add to cart
          </Button>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[68px_1fr_280px]">
        <div className="flex flex-row gap-1.5 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-sm xl:flex-col xl:overflow-visible">
          <ToolButton label="Select" icon={MousePointer2} active />
          <ToolButton label="Text" icon={Type} onClick={addText} />
          <ToolButton label="Rectangle" icon={Square} onClick={() => addShape("rect")} />
          <ToolButton label="Circle" icon={Circle} onClick={() => addShape("circle")} />
          <ToolButton label="Image" icon={ImagePlus} onClick={() => fileInput.current?.click()} />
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
            accept="image/*"
            className="hidden"
            onChange={handleImage}
          />
        </div>

        <div className="min-w-0 rounded-2xl border border-slate-200 bg-slate-100 p-3 shadow-inner">
          <div className="mb-2 flex items-center justify-between px-1">
            <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Layers className="h-3.5 w-3.5" /> Printable area · {CANVAS_WIDTH} × {CANVAS_HEIGHT}px
            </span>
            <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-500 ring-1 ring-slate-200">
              {product.name}
            </span>
          </div>
          <div className="relative flex justify-center overflow-auto rounded-xl bg-white p-2">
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
            Dashed line = safe area · drag to move · drag handles to resize &amp; rotate
          </p>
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
                      onChange={(event) => updateSelected({ fill: event.target.value })}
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
                      selected && layer.label === selected.text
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
            <p className="mt-1 text-xs text-slate-600">
              {product.minQty} {product.unit}s · {product.sizes[0].label}
            </p>
            <p className="mt-1 text-lg font-black text-slate-900">
              {formatCurrency(defaultPrice.total)}
            </p>
            <Link
              href={`/products/${product.slug}/configure`}
              className="mt-1 inline-block text-xs font-semibold text-brand-700 hover:underline"
            >
              Change options &amp; quantity →
            </Link>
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
