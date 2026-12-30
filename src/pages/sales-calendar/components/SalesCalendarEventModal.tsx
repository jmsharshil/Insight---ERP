import React, { useState } from "react";
import {
  AlertTriangle,
  Bell,
  Calendar,
  Camera,
  Car,
  CheckCircle2,
  Clock,
  ExternalLink,
  Gauge,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  User,
  Users,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type {
  SalesCalendarDayEvent,
  SalesPlanInventoryStatusResponse,
} from "@/types/salesCalendar";
import { SalesCalendarInventorySection } from "./SalesCalendarInventorySection";
import {
  formatFlexibleDateTime,
  formatShortDate,
  formatTimeRange,
  getEventStatusBadge,
} from "./salesCalendarUtils";

interface SalesCalendarEventModalProps {
  event: SalesCalendarDayEvent | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInventoryUpdated?: (res: SalesPlanInventoryStatusResponse) => void;
}

/**
 * Full-detail event inspection dialog rendered only when `event.can_view_details` is true.
 */
export const SalesCalendarEventModal: React.FC<SalesCalendarEventModalProps> = ({
  event,
  open,
  onOpenChange,
  onInventoryUpdated,
}) => {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  if (!event || !event.can_view_details) return null;

  const statusMeta = getEventStatusBadge(event.status);
  const seminar = event.seminar_details;
  const activities = event.activities || [];
  const reminders = event.custom_reminders || [];

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-3xl max-h-[88vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <Badge variant="outline" className="text-xs font-semibold">
                {event.type || "Sales Event"}
              </Badge>
              <Badge variant="outline" className={`text-xs border ${statusMeta.className}`}>
                {statusMeta.label}
              </Badge>
              {event.is_multi_day && (
                <Badge variant="secondary" className="text-xs">
                  Multi-day ({formatShortDate(event.from_date)} – {formatShortDate(event.to_date)})
                </Badge>
              )}
              {event.is_checked_in && (
                <Badge className="text-xs bg-emerald-600 text-white hover:bg-emerald-600">
                  Checked In{event.check_in_method ? ` (${event.check_in_method})` : ""}
                </Badge>
              )}
            </div>
            <DialogTitle className="text-lg font-bold leading-snug">
              {event.title || event.name}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Created {formatFlexibleDateTime(event.created_at)}
              {event.source ? ` • Source: ${event.source}` : ""}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 pt-2">
            {/* Core schedule & venue */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-border bg-muted/25 p-4 text-xs">
              <div className="flex items-start gap-2">
                <Calendar className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="text-muted-foreground">Event Date</p>
                  <p className="font-semibold text-foreground">
                    {formatShortDate(event.selected_date || event.date)}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="text-muted-foreground">Day Timing</p>
                  <p className="font-semibold text-foreground">
                    {formatTimeRange(
                      event.day_start_time ?? event.start_time,
                      event.day_end_time ?? event.end_time
                    )}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <User className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-muted-foreground">Assigned Salesperson</p>
                  <p className="font-semibold text-foreground truncate">{event.user_name}</p>
                  {(event.user_phone || event.user_email) && (
                    <div className="flex flex-wrap gap-3 mt-1 text-[11px] text-muted-foreground">
                      {event.user_phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3 h-3" /> {event.user_phone}
                        </span>
                      )}
                      {event.user_email && (
                        <span className="inline-flex items-center gap-1 truncate">
                          <Mail className="w-3 h-3" /> {event.user_email}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-muted-foreground">Venue / Place</p>
                  <p className="font-semibold text-foreground break-words">
                    {event.place || "Not specified"}
                  </p>
                  {(event.location_link || seminar?.location_link) && (
                    <a
                      href={event.location_link || seminar?.location_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline mt-1"
                    >
                      Open in Maps <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
              {event.self_vehicle !== undefined && (
                <div className="flex items-center gap-2 sm:col-span-2 pt-1 border-t border-border/50 text-[11px] text-muted-foreground">
                  <Car className="w-3.5 h-3.5 text-primary" />
                  <span>Self Vehicle: {event.self_vehicle ? "Yes" : "No"}</span>
                </div>
              )}
            </div>

            {event.description && (
              <div className="rounded-xl border border-border p-3.5 text-xs space-y-1">
                <p className="font-semibold text-foreground">Description</p>
                <p className="text-muted-foreground whitespace-pre-wrap">{event.description}</p>
              </div>
            )}

            {/* Inventory Readiness & Actions */}
            <SalesCalendarInventorySection
              event={event}
              onUpdated={onInventoryUpdated}
            />

            {/* Seminar / Target Details */}
            {seminar && (
              <div className="rounded-xl border border-border p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-primary" />
                  <h4 className="text-sm font-semibold text-foreground">Seminar &amp; Target Details</h4>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <p className="text-muted-foreground">Standard / Board</p>
                    <p className="font-medium">
                      {[seminar.standard, seminar.board?.toUpperCase(), seminar.medium]
                        .filter(Boolean)
                        .join(" • ") || "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Students (Attended / Expected)</p>
                    <p className="font-medium inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-muted-foreground" />
                      {seminar.students_attended ?? "—"} / {seminar.students_expected ?? "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Seminar Given By</p>
                    <p className="font-medium">{seminar.seminar_given_by || "—"}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Reference By</p>
                    <p className="font-medium">{seminar.seminar_reference_by || "—"}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Target Contact</p>
                    <p className="font-medium">{seminar.target_name || "—"}</p>
                    {seminar.target_number && (
                      <p className="text-[11px] text-muted-foreground">{seminar.target_number}</p>
                    )}
                  </div>
                  {seminar.notes && (
                    <div className="col-span-2 sm:col-span-3">
                      <p className="text-muted-foreground">Notes</p>
                      <p className="font-medium whitespace-pre-wrap">{seminar.notes}</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(previewUrl)} onOpenChange={(v) => !v && setPreviewUrl(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Event Photo</DialogTitle>
          </DialogHeader>
          {previewUrl && (
            <img
              src={previewUrl}
              alt="Sales activity"
              className="w-full max-h-[70vh] object-contain rounded-lg border border-border"
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};
