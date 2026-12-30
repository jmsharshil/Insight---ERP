import React from "react";
import {
  Calendar as CalendarIcon,
  Clock,
  ExternalLink,
  Eye,
  Lock,
  MapPin,
  RefreshCw,
  User,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type {
  SalesCalendarDateResponse,
  SalesCalendarDayEvent,
  SalesPlanInventoryStatusResponse,
} from "@/types/salesCalendar";
import { SalesCalendarInventorySection } from "./SalesCalendarInventorySection";
import {
  formatShortDate,
  formatTimeRange,
  getEventChipAccent,
  getEventStatusBadge,
} from "./salesCalendarUtils";

interface SalesCalendarDayPanelProps {
  selectedDate: string;
  dayData: SalesCalendarDateResponse | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onSelectEvent: (event: SalesCalendarDayEvent) => void;
  onInventoryUpdated?: (res: SalesPlanInventoryStatusResponse) => void;
}

/**
 * Displays events for the selected calendar date.
 * Automatically switches between full detail cards (`can_view_details: true`)
 * and restricted read-only schedule cards (`can_view_details: false`).
 */
export const SalesCalendarDayPanel: React.FC<SalesCalendarDayPanelProps> = ({
  selectedDate,
  dayData,
  loading,
  error,
  onRetry,
  onSelectEvent,
  onInventoryUpdated,
}) => {
  const canViewDetails = dayData?.can_view_details ?? false;
  const canViewInventory = dayData?.can_view_inventory ?? false;
  const events = dayData?.events || [];

  return (
    <div className="rounded-2xl border border-border bg-card shadow-sm flex flex-col h-full">
      <div className="p-4 border-b border-border flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-4 h-4 text-primary shrink-0" />
            <h3 className="font-heading font-bold text-base text-foreground">
              {formatShortDate(dayData?.date || selectedDate)}
            </h3>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            {dayData?.day_of_week ? `${dayData.day_of_week} • ` : ""}
            {loading
              ? "Loading events..."
              : `${dayData?.total_events ?? events.length} scheduled event${
                  (dayData?.total_events ?? events.length) === 1 ? "" : "s"
                }`}
          </p>
        </div>

        {!loading && dayData && (
          <Badge
            variant="outline"
            className={
              canViewDetails
                ? "text-[10px] border-emerald-200 bg-emerald-50 text-emerald-700 shrink-0"
                : "text-[10px] border-amber-200 bg-amber-50 text-amber-800 shrink-0"
            }
          >
            {canViewDetails ? (
              <>
                <Eye className="w-3 h-3 mr-1" /> Full Details
              </>
            ) : canViewInventory ? (
              <>
                <Lock className="w-3 h-3 mr-1" /> Timing + Inventory
              </>
            ) : (
              <>
                <Lock className="w-3 h-3 mr-1" /> Timing Only
              </>
            )}
          </Badge>
        )}
      </div>

      <div className="p-4 flex-1 space-y-3 overflow-y-auto max-h-[650px]">
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
        ) : error ? (
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-center space-y-2">
            <p className="text-xs text-destructive font-medium">{error}</p>
            <Button type="button" size="sm" variant="outline" onClick={onRetry} className="h-8 text-xs">
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Retry
            </Button>
          </div>
        ) : events.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <div className="w-11 h-11 rounded-full bg-muted/60 mx-auto flex items-center justify-center">
              <CalendarIcon className="w-5 h-5 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium text-foreground">No events scheduled</p>
            <p className="text-xs text-muted-foreground">
              Click another highlighted date on the calendar to inspect events.
            </p>
          </div>
        ) : (
          events.map((ev) => {
            const statusMeta = getEventStatusBadge(ev.status);
            const showFull = ev.can_view_details;
            const timeLabel = formatTimeRange(
              ev.day_start_time ?? ev.start_time,
              ev.day_end_time ?? ev.end_time
            );

            return (
              <div
                key={`${ev.id}-${ev.date}`}
                className="rounded-xl border border-border bg-background p-3.5 space-y-2.5 transition-shadow hover:shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold ${getEventChipAccent(
                        ev.type,
                        ev.status
                      )}`}
                    >
                      {ev.type || "Event"}
                    </span>
                    {ev.is_multi_day && (
                      <Badge variant="secondary" className="text-[10px]">
                        Multi-day
                      </Badge>
                    )}
                  </div>
                  <Badge variant="outline" className={`text-[10px] border shrink-0 ${statusMeta.className}`}>
                    {statusMeta.label}
                  </Badge>
                </div>

                <div>
                  <h4 className="text-sm font-semibold text-foreground leading-snug">
                    {ev.title || ev.name}
                  </h4>
                  {ev.name && ev.title && ev.name !== ev.title && (
                    <p className="text-xs text-muted-foreground mt-0.5">{ev.name}</p>
                  )}
                </div>

                <div className="space-y-1 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span className="font-medium text-foreground">{timeLabel}</span>
                    {ev.is_multi_day && ev.from_date && ev.to_date && (
                      <span className="text-[11px]">
                        ({formatShortDate(ev.from_date)} – {formatShortDate(ev.to_date)})
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 shrink-0" />
                    <span>{ev.user_name || "Unknown"}</span>
                  </div>

                  {showFull && ev.place && (
                    <div className="flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span className="break-words">{ev.place}</span>
                    </div>
                  )}
                </div>

                <SalesCalendarInventorySection
                  event={ev}
                  compact
                  onUpdated={onInventoryUpdated}
                />

                {showFull && (
                  <div className="pt-2 border-t border-border/60 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                      {ev.seminar_details?.students_expected != null && (
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3 h-3" /> {ev.seminar_details.students_expected} expected
                        </span>
                      )}
                      {(ev.location_link || ev.seminar_details?.location_link) && (
                        <a
                          href={ev.location_link || ev.seminar_details?.location_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-primary hover:underline font-medium"
                        >
                          Map <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs ml-auto"
                      onClick={() => onSelectEvent(ev)}
                    >
                      View Details
                    </Button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
