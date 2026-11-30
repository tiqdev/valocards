"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { Ban, Check, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { prepareBackgroundUpload } from "@/lib/wallpaper/upload";
import { useLanguage } from "@/components/i18n-provider";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { useTranslations } from "@/hooks/use-translations";
import { cn } from "@/lib/utils";
import { useWallpaperAssets } from "@/queries/wallpaper";
import { useWallpaperStore } from "@/stores/wallpaper-store";
import type { WallpaperAssets } from "@/types/wallpaper";

// Valorant paletinden ve oyunun tonlarından seçilmiş renkler.
const SWATCHES = [
  "#0f1923",
  "#000000",
  "#1f2e3b",
  "#ff4655",
  "#bd3944",
  "#ece8e1",
  "#433178",
  "#25607a",
  "#1a5f46",
  "#80451b",
];

const selectMaps = (assets: WallpaperAssets) => assets.maps;

const SectionLabel = ({ children, htmlFor }: { children: React.ReactNode; htmlFor?: string }) => (
  <Label
    htmlFor={htmlFor}
    className="font-display text-xs uppercase tracking-widest text-muted-foreground"
  >
    {children}
  </Label>
);

export const BackgroundTab = () => {
  const { lang } = useLanguage();
  const background = useWallpaperStore((state) => state.background);
  const setBackground = useWallpaperStore((state) => state.setBackground);
  const checkpoint = useWallpaperStore((state) => state.checkpoint);
  const { data: maps = [] } = useWallpaperAssets(lang, selectMaps);
  const t = useTranslations();
  const fileInput = useRef<HTMLInputElement>(null);
  const adjusting = useRef(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(false);
  const resetPosition = { positionX: 50, positionY: 50, zoom: 1 };

  const upload = async (file: File) => {
    setUploading(true);
    setUploadError(false);
    try {
      const customSrc = await prepareBackgroundUpload(file);
      // Check persistence before replacing the current background.
      const state = useWallpaperStore.getState();
      const nextBackground = { ...state.background, customSrc, mapId: null, mapSrc: null, ...resetPosition };
      localStorage.setItem("valocards-wallpaper", JSON.stringify({
        version: 1,
        state: { presetId: state.presetId, background: nextBackground, elements: state.elements },
      }));
      setBackground(nextBackground);
    } catch {
      setUploadError(true);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-4">
      <section className="flex flex-col gap-3">
        <SectionLabel>{t.bg_custom_image}</SectionLabel>
        <input
          ref={fileInput}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          aria-label={t.bg_upload}
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void upload(file);
          }}
        />
        <Button variant="outline" disabled={uploading} onClick={() => fileInput.current?.click()}>
          <Upload className="size-4" />
          {uploading ? t.bg_uploading : t.bg_upload}
        </Button>
        <p className="text-xs text-muted-foreground">{t.bg_upload_hint}</p>
        {uploadError && <p role="alert" className="text-sm text-destructive">{t.bg_upload_error}</p>}
        {background.customSrc && (
          <Button variant="ghost" onClick={() => setBackground({ customSrc: null, ...resetPosition })}>
            {t.bg_remove_image}
          </Button>
        )}
      </section>

      {(background.customSrc || background.mapSrc) && (
        <section className="flex flex-col gap-3">
          {([
            ["positionX", t.bg_position_x, 0, 100, 1, 50],
            ["positionY", t.bg_position_y, 0, 100, 1, 50],
            ["zoom", t.bg_zoom, 1, 3, 0.05, 1],
          ] as const).map(([key, label, min, max, step, fallback]) => (
            <div key={key} className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <SectionLabel htmlFor={`bg-${key}`}>{label}</SectionLabel>
                <span className="text-sm tabular-nums">{Math.round((background[key] ?? fallback) * (key === "zoom" ? 100 : 1))}%</span>
              </div>
              <Slider
                id={`bg-${key}`}
                aria-label={label}
                data-vaul-no-drag=""
                className="min-h-8"
                min={min} max={max} step={step}
                value={[background[key] ?? fallback]}
                onValueChange={([value]) => {
                  if (value === undefined) return;
                  if (!adjusting.current) { checkpoint(); adjusting.current = true; }
                  setBackground({ [key]: value }, { transient: true });
                }}
                onValueCommit={() => { adjusting.current = false; }}
                onBlur={() => { adjusting.current = false; }}
              />
            </div>
          ))}
          <Button variant="outline" onClick={() => setBackground(resetPosition)}>{t.bg_reset_position}</Button>
        </section>
      )}
      <section className="flex flex-col gap-3">
        <SectionLabel>{t.bg_colors}</SectionLabel>
        <div className="grid grid-cols-6 gap-2">
          {SWATCHES.map((color) => (
            <button
              key={color}
              type="button"
              aria-label={color}
              aria-pressed={background.color === color}
              onClick={() => setBackground({ color })}
              className={cn(
                "flex aspect-square items-center justify-center rounded-sm border outline-none transition focus-visible:ring-2 focus-visible:ring-ring",
                background.color === color
                  ? "ring-2 ring-primary ring-offset-2 ring-offset-card"
                  : "hover:scale-105"
              )}
              style={{ backgroundColor: color }}
            >
              {background.color === color && (
                <Check className="size-4 mix-blend-difference text-white" />
              )}
            </button>
          ))}
          <label
            title={t.bg_custom_color}
            className="relative flex aspect-square cursor-pointer items-center justify-center overflow-hidden rounded-sm border bg-[conic-gradient(red,yellow,lime,aqua,blue,magenta,red)]"
          >
            <span className="sr-only">{t.bg_custom_color}</span>
            <input
              type="color"
              value={background.color}
              onPointerDown={checkpoint}
              onChange={(event) =>
                setBackground({ color: event.target.value }, { transient: true })
              }
              className="absolute inset-0 cursor-pointer opacity-0"
            />
          </label>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <SectionLabel>{t.bg_maps}</SectionLabel>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            aria-pressed={!background.mapId && !background.customSrc}
            onClick={() => setBackground({ mapId: null, mapSrc: null, customSrc: null, ...resetPosition })}
            className={cn(
              "flex h-12 items-center gap-2 rounded-sm border px-3 font-display text-sm uppercase tracking-wider outline-none transition focus-visible:ring-2 focus-visible:ring-ring",
              !background.mapId && !background.customSrc
                ? "border-primary bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-muted"
            )}
          >
            <Ban className="size-4" />
            {t.bg_no_map}
          </button>
          {maps.map((map, index) => {
            const selected = map.id === background.mapId;

            return (
              <button
                key={map.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setBackground({ mapId: map.id, mapSrc: map.splash, customSrc: null, ...resetPosition })}
                className={cn(
                  "group relative aspect-[456/100] overflow-hidden rounded-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring",
                  selected
                    ? "ring-2 ring-primary ring-offset-2 ring-offset-card"
                    : "opacity-80 hover:opacity-100"
                )}
              >
                <Image
                  src={map.thumbnail}
                  alt=""
                  fill
                  unoptimized
                  // İlk görünenler hemen yüklensin (LCP).
                  loading={index < 4 ? "eager" : "lazy"}
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <span className="absolute inset-y-0 left-0 flex items-center bg-linear-to-r from-black/70 to-transparent pr-10 pl-3 font-display text-base font-bold uppercase tracking-widest text-white">
                  {map.name}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      </div>
      {(background.mapSrc || background.customSrc) && (
        <section className="flex shrink-0 flex-col gap-2 border-t bg-card px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="flex items-center justify-between">
            <SectionLabel htmlFor="dim">{t.bg_dim}</SectionLabel>
            <span className="font-display text-sm">
              {Math.round(background.dim * 100)}%
            </span>
          </div>
          <Slider
            id="dim"
            aria-label={t.bg_dim}
            className="min-h-8"
            // Mobil drawer içinde kaydırırken drawer sürüklenmesin.
            data-vaul-no-drag=""
            min={0}
            max={80}
            step={1}
            value={[Math.round(background.dim * 100)]}
            onValueChange={([dim]) => {
              if (dim === undefined) return;
              if (!adjusting.current) { checkpoint(); adjusting.current = true; }
              setBackground({ dim: dim / 100 }, { transient: true });
            }}
            onValueCommit={() => { adjusting.current = false; }}
            onBlur={() => { adjusting.current = false; }}
          />
        </section>
      )}
    </div>
  );
};
