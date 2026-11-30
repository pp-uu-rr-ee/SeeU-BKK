"use client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Trash2, GripVertical, Save, Clock, Edit, X } from "lucide-react";
import type { StopCategory, Trip, TripStop } from "@/types/trip";
import { useTranslation } from "@/contexts/language-context";
import { cn } from "@/lib/utils";

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { createContext, useContext, useEffect, useMemo, useState } from "react";

interface Props {
  trip: Trip | null;
  onEditTrip?: (tripId: string) => void;
  onSaveTrip?: (tripId: string, orderedStops: TripStop[]) => void;
  onAddStop?: (tripId: string) => void;
  onDeleteStop?: (tripId: string, stopId: string) => void;
  onSelectStop?: (stop: TripStop) => void;
  isLoading?: boolean;
  onReorderStops?: (tripId: string, orderedStopIds: string[]) => void;
  totalDurationMin?: number | null;
  totalDistanceKm?: number | null;
  mode?: "saved" | "draft";
  warnings?: string[];
  /** Saved trip has local edits (stops added/removed/reordered) not yet saved */
  hasUnsavedChanges?: boolean;
  /** Draft mode: take the chat's trip off the map */
  onClosePreview?: () => void;
}

const categoryColors: Record<StopCategory, string> = {
  temple: "bg-teal-soft text-primary border-primary/30",
  history: "bg-teal-soft text-primary border-primary/30",
  landmark: "bg-teal-soft text-primary border-primary/30",
  museum: "bg-teal-100 text-teal-800 border-teal-200",
  art: "bg-teal-100 text-teal-800 border-teal-200",
  community: "bg-accent text-accent-foreground border-saffron/40",
  park: "bg-green-100 text-green-800 border-green-200",
  cafe: "bg-accent text-accent-foreground border-saffron/40",
  food: "bg-orange-100 text-orange-800 border-orange-200",
  restaurant: "bg-orange-100 text-orange-800 border-orange-200",
  market: "bg-orange-100 text-orange-800 border-orange-200",
  shopping: "bg-pink-100 text-pink-800 border-pink-200",
  nightlife: "bg-pink-100 text-pink-800 border-pink-200",
  place: "bg-secondary text-secondary-foreground border-border",
};

export function ItineraryColumn({
  trip,
  onEditTrip,
  onSaveTrip,
  onAddStop,
  onDeleteStop,
  onSelectStop,
  isLoading = false,
  onReorderStops,
  totalDurationMin = null,
  totalDistanceKm = null,
  mode = "saved",
  warnings = [],
  hasUnsavedChanges = false,
  onClosePreview,
}: Props) {
  const { t, locale } = useTranslation();
  const [orderedStops, setOrderedStops] = useState<TripStop[]>(
    trip?.stops ?? []
  );

  useEffect(() => {
    setOrderedStops(trip?.stops ?? []);
  }, [trip]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const stopIds = useMemo(() => orderedStops.map((s) => s.id), [orderedStops]);

  const stopsSuggestedDuration = useMemo(() => {
    return orderedStops.reduce((sum, s) => sum + (s.suggestedDurationMin || 0), 0);
  }, [orderedStops]);

  const displayTotalDurationMin = totalDurationMin ?? trip?.totalDurationMin ?? stopsSuggestedDuration;
  const displayTotalDistanceKm = totalDistanceKm ?? trip?.totalDistanceKm ?? 0;

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const currentIndex = orderedStops.findIndex((s) => s.id === active.id);
    const overIndex = orderedStops.findIndex((s) => s.id === over.id);
    if (currentIndex === -1 || overIndex === -1) return;
    const newOrder = arrayMove(orderedStops, currentIndex, overIndex);
    setOrderedStops(newOrder);
    if (trip && onReorderStops)
      onReorderStops(
        trip.id,
        newOrder.map((s) => s.id)
      );
  }
  // Loading state
  if (isLoading) {
    return (
      <aside
        className="flex flex-col gap-4 h-full"
        role="complementary"
        aria-label={t("itinerary.label")}
      >
        <div className="flex items-center justify-between">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-9 w-20" />
        </div>
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      </aside>
    );
  }

  // Empty state - no trip selected
  if (!trip) {
    return (
      <aside
        className="flex flex-col gap-4 h-full"
        role="complementary"
        aria-label={t("itinerary.label")}
      >
        <div className="flex items-center justify-center h-full text-center p-8">
          <p className="text-muted-foreground">{t("itinerary.selectTrip")}</p>
        </div>
      </aside>
    );
  }

  const handleSaveTrip = () => {
    onSaveTrip?.(trip.id, orderedStops);
  };

  return (
    <aside
      className="flex flex-col gap-4 h-full"
      role="complementary"
      aria-label={t("itinerary.label")}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2
            className="font-display text-xl font-semibold text-foreground truncate pr-2"
            title={trip.name}
          >
            {trip.name}
          </h2>
          {mode === "draft" && (
            <p className="text-xs text-accent-foreground mt-1">{t("itinerary.draftPreview")}</p>
          )}
          {mode === "saved" && hasUnsavedChanges && (
            <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-accent-foreground" role="status">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-saffron" />
              {t("itinerary.unsaved")}
            </p>
          )}
        </div>
        <div className="flex gap-2 shrink-0">
          {onEditTrip && (
            <Button
              variant="outline"
              size="sm"
              className="max-md:h-11"
              onClick={() => onEditTrip(trip.id)}
              aria-label={t("itinerary.editDetails")}
            >
              <Edit className="w-4 h-4 mr-1" aria-hidden />
              {t("itinerary.edit")}
            </Button>
          )}
          {mode === "draft" && onClosePreview && (
            <Button
              variant="outline"
              size="sm"
              className="max-md:h-11"
              onClick={onClosePreview}
            >
              <X className="w-4 h-4 mr-1" aria-hidden />
              {t("itinerary.closePreview")}
            </Button>
          )}
          <Button
            size="sm"
            className="max-md:h-11"
            onClick={handleSaveTrip}
            disabled={mode === "saved" && !hasUnsavedChanges}
            aria-label={t("itinerary.saveChanges")}
          >
            <Save className="w-4 h-4 mr-1" aria-hidden />
            {mode === "draft" ? t("itinerary.saveDraft") : t("itinerary.save")}
          </Button>
        </div>
      </div>

      {/* Trip metadata */}
      <div className="flex items-center gap-4 text-sm text-muted-foreground pb-2 border-b border-border">
        <span className="flex items-center gap-1">
          <Clock className="w-4 h-4" aria-hidden="true" />
          {t("itinerary.duration", { h: String(Math.floor(displayTotalDurationMin / 60)), m: String(displayTotalDurationMin % 60) })}
        </span>
        <span>•</span>
        <span>{t("itinerary.stopsCount", { count: String(trip.stops.length) })}</span>
        <span>•</span>
        <span>{displayTotalDistanceKm.toFixed(1)} {t("common.km")}</span>
      </div>

      {warnings.length > 0 && (
        <div className="rounded-lg border border-saffron/40 bg-accent px-3 py-2 text-xs text-accent-foreground">
          {warnings[0]}
        </div>
      )}

      {/* Stops list with drag-and-drop */}
      <div
        className="flex-1 overflow-y-auto pr-2 -mr-2"
        role="list"
        aria-label={t("itinerary.stopsLabel")}
      >
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={stopIds}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-3">
              {orderedStops.map((stop, index) => (
                <SortableStopCard key={stop.id} id={stop.id}>
                  <Card
                    className="bg-card border border-border shadow-sm hover:shadow-md hover:cursor-pointer transition-shadow"
                    role="listitem"
                    onClick={() => onSelectStop?.(stop)}
                  >
                    <CardContent className="p-3 flex items-start gap-3">
                      {/* Stop number and drag handle */}
                      <div className="flex flex-col items-center gap-1 pt-1">
                        <span
                          className="font-bold text-lg text-foreground/80 w-6 h-6 flex items-center justify-center"
                          aria-label={t("itinerary.stopN", { n: String(index + 1) })}
                        >
                          {index + 1}
                        </span>
                        <DragHandle
                          label={t("itinerary.reorderStop", { name: (locale === "th" && stop.nameTh) || stop.name })}
                        />
                      </div>

                      {/* Stop details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start gap-2 mb-1">
                          <h4 className="font-semibold text-foreground text-sm leading-tight">
                            {(locale === "th" && stop.nameTh) || stop.name}
                          </h4>
                          <span
                            className={cn(
                              "text-xs font-medium px-2 py-0.5 rounded-full border shrink-0",
                              categoryColors[stop.category] ?? categoryColors.place
                            )}
                          >
                            {t(`stopCategory.${stop.category}`)}
                          </span>
                        </div>
                        {stop.address && (
                          <p
                            className="text-xs text-muted-foreground mt-1 line-clamp-1"
                            title={stop.address}
                          >
                            {stop.address}
                          </p>
                        )}
                        <div className="flex items-center gap-1 mt-2">
                          <Clock
                            className="w-3 h-3 text-muted-foreground"
                            aria-hidden="true"
                          />
                          <p className="text-xs text-muted-foreground">
                            {t("itinerary.suggestedMinutes", { n: String(stop.suggestedDurationMin) })}
                          </p>
                        </div>
                      </div>

                      {/* Delete button */}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="w-7 h-7 max-md:h-11 max-md:w-11 shrink-0 text-muted-foreground hover:text-destructive"
                        aria-label={t("itinerary.deleteStop", { name: (locale === "th" && stop.nameTh) || stop.name })}
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteStop?.(trip.id, stop.id);
                        }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </CardContent>
                  </Card>
                </SortableStopCard>
              ))}
            </div>
          </SortableContext>
        </DndContext>
      </div>

      {/* Add stop button */}
      <Button
        variant="outline"
        className="w-full max-md:h-11"
        onClick={() => onAddStop?.(trip.id)}
        disabled={!onAddStop || mode !== "saved"}
      >
        {t("itinerary.addStop")}
      </Button>
    </aside>
  );
}

interface SortableStopCardProps {
  id: string;
  children: React.ReactNode;
}

type SortableHandle = Pick<ReturnType<typeof useSortable>, "attributes" | "listeners" | "setActivatorNodeRef">;
const DragHandleContext = createContext<SortableHandle | null>(null);

// Only the grip starts a drag, so the rest of the card can be tapped (select stop) and the list scrolls normally on touch
function SortableStopCard({ id, children }: SortableStopCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  } as React.CSSProperties;

  return (
    <DragHandleContext.Provider value={{ attributes, listeners, setActivatorNodeRef }}>
      <div
        ref={setNodeRef}
        style={style}
        className={cn("relative", isDragging && "z-10 opacity-90 shadow-lg")}
      >
        {children}
      </div>
    </DragHandleContext.Provider>
  );
}

function DragHandle({ label }: { label: string }) {
  const handle = useContext(DragHandleContext);
  return (
    <button
      type="button"
      ref={handle?.setActivatorNodeRef}
      {...handle?.attributes}
      {...handle?.listeners}
      aria-label={label}
      // The card's own click selects the stop; grabbing the handle shouldn't
      onClick={(e) => e.stopPropagation()}
      className="touch-none cursor-grab active:cursor-grabbing focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded max-md:flex max-md:h-11 max-md:w-11 max-md:items-center max-md:justify-center"
    >
      <GripVertical className="w-5 h-5 text-muted-foreground hover:text-foreground" aria-hidden="true" />
    </button>
  );
}
