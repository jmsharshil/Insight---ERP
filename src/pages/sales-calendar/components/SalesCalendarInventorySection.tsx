import React, { useState } from "react";
import {
  BellRing,
  CheckCircle2,
  Loader2,
  Package,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/useToast";
import { salesCalendarService } from "@/service/salesCalendarService";
import type {
  SalesCalendarDayEvent,
  SalesPlanInventoryStatusResponse,
} from "@/types/salesCalendar";
import {
  formatFlexibleDateTime,
  getInventoryStatusBadge,
} from "./salesCalendarUtils";

interface SalesCalendarInventorySectionProps {
  event: SalesCalendarDayEvent;
  onUpdated?: (res: SalesPlanInventoryStatusResponse) => void;
  compact?: boolean;
}

/**
 * Displays requested event inventory items, readiness status, and
 * Ready / Not Ready actions for Front Desk and managers.
 * Shown whenever `event.can_view_inventory && event.has_inventory`,
 * even if full event details (`can_view_details`) are hidden.
 */
export const SalesCalendarInventorySection: React.FC<SalesCalendarInventorySectionProps> = ({
  event,
  onUpdated,
  compact = false,
}) => {
  const toast = useToast();
  const [targetStatus, setTargetStatus] = useState<"ready" | "not_ready" | null>(null);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!event.can_view_inventory || !event.has_inventory) {
    return null;
  }

  const statusMeta = getInventoryStatusBadge(event.inventory_status);
  const items = event.inventory_items || [];
  const planId = event.plan_id || event.id;
  const eventStatusLower = (event.status || "").toLowerCase();
  const canTakeAction =
    Boolean(event.can_update_inventory) &&
    event.has_inventory &&
    event.source === "plan" &&
    eventStatusLower !== "cancelled" &&
    eventStatusLower !== "rejected";

  const openActionDialog = (status: "ready" | "not_ready") => {
    setTargetStatus(status);
    setNotes(event.inventory_notes || "");
  };

  const handleConfirmUpdate = async () => {
    if (!targetStatus || !planId) return;
    setSubmitting(true);
    try {
      const res = await salesCalendarService.updatePlanInventoryStatus(planId, {
        inventory_status: targetStatus,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      });
      toast.success(
        res?.message ||
          `Inventory status marked as ${targetStatus === "ready" ? "Ready" : "Not Ready"}.`
      );
      setTargetStatus(null);
      setNotes("");
      onUpdated?.(res);
    } catch (err: any) {
      const msg =
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        "Failed to update inventory readiness.";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div
        className={`rounded-xl border border-border/80 bg-muted/20 ${
          compact ? "p-3 space-y-2.5" : "p-4 space-y-3"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <Package className="w-3.5 h-3.5 text-primary shrink-0" />
            <span>Inventory Readiness</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {event.inventory_24h_reminder_sent && (
              <Badge
                variant="outline"
                className="text-[10px] border-orange-200 bg-orange-50 text-orange-700"
              >
                <BellRing className="w-3 h-3 mr-1" /> 24h Reminded
              </Badge>
            )}
            <Badge
              variant="outline"
              className={`text-[10px] border ${statusMeta.className}`}
            >
              {event.inventory_status_display || statusMeta.label}
            </Badge>
          </div>
        </div>

        {items.length > 0 && (
          <div className="space-y-1.5">
            {items.map((item) => (
              <div
                key={item.allocation_id || item.item_id}
                className="flex items-start justify-between gap-2 rounded-lg border border-border/60 bg-background px-2.5 py-1.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-medium text-foreground truncate">
                    {item.item_name}
                  </p>
                  {(item.item_category || item.allocation_status || item.notes) && (
                    <p className="text-[10px] text-muted-foreground truncate">
                      {[
                        item.item_category,
                        item.allocation_status
                          ? item.allocation_status.replace(/_/g, " ")
                          : "",
                        item.notes,
                      ]
                        .filter(Boolean)
                        .join(" • ")}
                    </p>
                  )}
                </div>
                <span className="font-mono font-semibold text-foreground shrink-0 text-[11px] bg-muted px-1.5 py-0.5 rounded">
                  ×{item.quantity}
                </span>
              </div>
            ))}
          </div>
        )}

        {(event.inventory_notes || event.inventory_updated_by_name) && (
          <div className="rounded-lg bg-background/80 border border-border/50 px-2.5 py-2 text-[11px] space-y-1">
            {event.inventory_notes && (
              <p className="text-foreground whitespace-pre-wrap">
                <span className="font-semibold text-muted-foreground">Note: </span>
                {event.inventory_notes}
              </p>
            )}
            {event.inventory_updated_by_name && (
              <p className="text-muted-foreground">
                Updated by{" "}
                <strong className="text-foreground">
                  {event.inventory_updated_by_name}
                </strong>
                {event.inventory_updated_at
                  ? ` • ${formatFlexibleDateTime(event.inventory_updated_at)}`
                  : ""}
              </p>
            )}
          </div>
        )}

        {canTakeAction && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button
              type="button"
              size="sm"
              variant={event.inventory_status === "ready" ? "default" : "outline"}
              className={`h-7 text-xs gap-1 flex-1 min-w-[110px] ${
                event.inventory_status === "ready"
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                  : "border-emerald-300 text-emerald-700 hover:bg-emerald-50"
              }`}
              onClick={() => openActionDialog("ready")}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Mark Ready
            </Button>
            <Button
              type="button"
              size="sm"
              variant={event.inventory_status === "not_ready" ? "destructive" : "outline"}
              className={`h-7 text-xs gap-1 flex-1 min-w-[120px] ${
                event.inventory_status === "not_ready"
                  ? ""
                  : "border-rose-300 text-rose-700 hover:bg-rose-50"
              }`}
              onClick={() => openActionDialog("not_ready")}
            >
              <XCircle className="w-3.5 h-3.5" />
              Mark Not Ready
            </Button>
          </div>
        )}
      </div>

      <Dialog
        open={Boolean(targetStatus)}
        onOpenChange={(open) => {
          if (!open && !submitting) {
            setTargetStatus(null);
            setNotes("");
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              Mark Inventory as {targetStatus === "ready" ? "Ready" : "Not Ready"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {event.title || event.name} ({event.user_name}) — this will notify the
              salesperson via in-app notification and WhatsApp.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor={`inv-notes-${event.id}`} className="text-xs font-medium">
              Remarks / Notes (Optional)
            </Label>
            <Textarea
              id={`inv-notes-${event.id}`}
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                targetStatus === "ready"
                  ? "e.g. All brochures and standees packed at reception desk"
                  : "e.g. Brochures are still at the printer, expected by 5 PM"
              }
              className="text-xs sm:text-sm"
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={() => {
                setTargetStatus(null);
                setNotes("");
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={submitting}
              onClick={handleConfirmUpdate}
              className={
                targetStatus === "ready"
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                  : "bg-rose-600 hover:bg-rose-700 text-white"
              }
            >
              {submitting && <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />}
              Confirm {targetStatus === "ready" ? "Ready" : "Not Ready"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
