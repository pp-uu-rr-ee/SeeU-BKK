"use client";

import { useState, useRef, useEffect, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ChevronUp } from "lucide-react";
import { useTranslation } from "@/contexts/language-context";
import { clampSheetDrag, shouldToggleSheet } from "@/lib/sheet-drag";

interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  title?: string;
  className?: string;
  isDraggable?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
}

// Close to the real header height so the first paint before measuring doesn't jump
const INITIAL_HEADER_HEIGHT = 73;
// Movement (px) after which a touch counts as a drag rather than a tap
const TAP_SLOP = 6;

type DragState = {
  source: "header" | "content";
  startY: number;
  lastY: number;
  lastT: number;
  velocity: number;
  active: boolean;
};

export function BottomSheet({
  isOpen,
  onClose,
  children,
  title,
  className,
  isDraggable = true,
  onOpenChange,
}: BottomSheetProps) {
  const { t } = useTranslation();
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(INITIAL_HEADER_HEIGHT);
  const [travel, setTravel] = useState(0);
  const sheetRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef(false);

  const setOpen = (open: boolean) => {
    if (open === isOpen) return;
    if (open) onOpenChange?.(true);
    else {
      onClose();
      onOpenChange?.(false);
    }
  };

  // Collapsed, only the header peeks out, flush with the bottom edge (plus the iOS home-indicator inset)
  useEffect(() => {
    const header = headerRef.current;
    const sheet = sheetRef.current;
    if (!header || !sheet) return;
    const measure = () => {
      const h = header.offsetHeight;
      setHeaderHeight(h);
      setTravel(Math.max(0, sheet.offsetHeight - h));
      // Lets the map lift Mapbox's bottom controls (logo, attribution, scale) above the sheet
      document.documentElement.style.setProperty("--map-sheet-peek", `${h}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    observer.observe(sheet);
    return () => {
      observer.disconnect();
      document.documentElement.style.removeProperty("--map-sheet-peek");
    };
  }, []);

  useEffect(() => {
    if (!isOpen) setDragOffset(0);
    // Reopening starts at the top of the list
    if (isOpen && contentRef.current) contentRef.current.scrollTop = 0;
  }, [isOpen]);

  const beginDrag = (source: DragState["source"], y: number) => {
    // Browsers usually skip the click after a drag, so a stale flag must not swallow this new tap
    suppressClickRef.current = false;
    if (!isDraggable) return;
    dragRef.current = { source, startY: y, lastY: y, lastT: performance.now(), velocity: 0, active: false };
  };

  const handleTouchStart = (source: DragState["source"]) => (e: React.TouchEvent) => {
    beginDrag(source, e.touches[0].clientY);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const drag = dragRef.current;
    if (!drag) return;
    const y = e.touches[0].clientY;
    const diff = y - drag.startY;

    if (!drag.active) {
      if (Math.abs(diff) < TAP_SLOP) return;
      // Inside the list, a drag only moves the sheet when pulling down from the very top; otherwise it scrolls
      if (drag.source === "content" && (diff < 0 || (contentRef.current?.scrollTop ?? 0) > 0)) {
        dragRef.current = null;
        return;
      }
      drag.active = true;
      setIsDragging(true);
    }

    const now = performance.now();
    const dt = now - drag.lastT;
    if (dt > 0) drag.velocity = (y - drag.lastY) / dt;
    drag.lastY = y;
    drag.lastT = now;
    setDragOffset(clampSheetDrag(isOpen, diff, travel));
  };

  const handleTouchEnd = () => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag?.active) return;
    // The tap that follows a header drag shouldn't toggle the sheet again
    suppressClickRef.current = drag.source === "header";
    if (shouldToggleSheet(isOpen, dragOffset, drag.velocity, travel)) setOpen(!isOpen);
    setIsDragging(false);
    setDragOffset(0);
  };

  const handleHeaderClick = () => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    setOpen(!isOpen);
  };

  const collapsed = `calc(100% - ${headerHeight}px - env(safe-area-inset-bottom, 0px))`;
  const transform = isOpen
    ? `translateY(${dragOffset}px)`
    : `translateY(calc(${collapsed} + ${dragOffset}px))`;
  // Dim the map in step with how far the sheet is open
  const openness = travel > 0
    ? isOpen ? 1 - dragOffset / travel : -dragOffset / travel
    : isOpen ? 1 : 0;

  return (
    <>
      {/* Overlay */}
      <div
        className={cn(
          "fixed inset-0 z-30 bg-black/40 md:hidden",
          !isDragging && "transition-opacity duration-300",
          openness > 0 ? "pointer-events-auto" : "pointer-events-none"
        )}
        style={{ opacity: openness }}
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />

      {/* Bottom Sheet */}
      <div
        ref={sheetRef}
        className={cn(
          "fixed bottom-0 left-0 right-0 z-40 md:hidden",
          !isDragging && "transition-transform duration-300 ease-out motion-reduce:transition-none",
          className
        )}
        style={{ transform }}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
      >
        <div className="flex max-h-[80dvh] flex-col rounded-t-2xl bg-card pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_rgba(0,0,0,0.12)]">
          {/* Drag Handle & Peek Header */}
          <div
            ref={headerRef}
            className="flex shrink-0 cursor-grab touch-none select-none flex-col items-center justify-center gap-2 border-b border-border px-4 pb-3 pt-3 active:cursor-grabbing"
            onTouchStart={handleTouchStart("header")}
            onClick={handleHeaderClick}
            role="button"
            tabIndex={0}
            aria-expanded={isOpen}
            aria-label={isOpen ? t("map.sheet.collapse") : t("map.sheet.expand")}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setOpen(!isOpen);
              }
            }}
          >
            <div className="h-1 w-12 rounded-full bg-secondary" />
            <div className="flex w-full items-center justify-between text-sm">
              <div className="min-w-0">
                <p className="truncate font-semibold text-foreground">
                  {title || t("map.sheet.defaultTitle")}
                </p>
                <p className="text-xs text-muted-foreground">
                  {isOpen ? t("map.sheet.collapseHint") : t("map.sheet.expandHint")}
                </p>
              </div>
              <ChevronUp
                aria-hidden
                className={cn(
                  "h-5 w-5 text-muted-foreground transition-transform duration-200",
                  isOpen && "rotate-180"
                )}
              />
            </div>
          </div>

          {/* Content stays mounted so swiping up reveals it; hidden from focus/AT while collapsed */}
          <div
            ref={contentRef}
            inert={!isOpen}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-4"
            onTouchStart={handleTouchStart("content")}
          >
            {children}
          </div>
        </div>
      </div>
    </>
  );
}
