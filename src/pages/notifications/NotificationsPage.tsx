import { useMemo, useEffect, useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, BellOff, CheckCheck, Loader2, ChevronLeft, ChevronRight, AlertCircle } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "@/store";
import { notificationActions } from "@/redux/actions";
import { setNotifications, setNotificationsLoading, markAllAsRead, AppNotification } from "@/redux/slices/notificationsSlice";
import PageHeader from "@/components/layout/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import BrowserNotificationSettings from "@/components/common/BrowserNotificationSettings";
import { NotificationsSkeleton } from "@/components/common/Skeletons";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { useUI } from "@/hooks/useUI";
import {
  getFilterStorageKey,
  loadPersistedFilters,
  savePersistedFilters,
} from "@/utils/persistedFilters";
import {
  NOTIFICATION_TYPES,
  SUPER_ADMIN_TYPE_VALUES,
  getVisibleNotificationTypes,
  resolveNotificationRoute,
} from "@/utils/notificationRoute";

function relative(ts: string) {
  const diff = Date.now() - new Date(ts).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "Just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function groupByDay(notifs: AppNotification[]) {
  const today = new Date().toDateString();
  const yest = new Date(Date.now() - 86400000).toDateString();
  return notifs.reduce((acc, n) => {
    const d = new Date(n.timestamp).toDateString();
    const key = d === today ? "Today" : d === yest ? "Yesterday" : "Earlier";
    (acc[key] = acc[key] || []).push(n);
    return acc;
  }, {} as Record<string, AppNotification[]>);
}

type NotificationTab = "unread" | "read" | "action_required";

export default function NotificationsPage() {
  const { notifications, loading } = useSelector((state: RootState) => state.notifications);
  const { user } = useAuth();
  const isSuperAdmin = user?.role === "super_admin";
  const { setPageTitle } = useUI();
  const storageKey = getFilterStorageKey("notifications_filters", user?.id);
  const initialFilters = loadPersistedFilters(storageKey, {
    activeTab: "all",
    page: 1,
  });

  const [readTab, setReadTab] = useState<NotificationTab>("unread");
  const [activeTab, setActiveTab] = useState(initialFilters.activeTab);
  const [page, setPage] = useState(initialFilters.page);

  useEffect(() => {
    savePersistedFilters(storageKey, { activeTab, page });
  }, [storageKey, activeTab, page]);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrev, setHasPrev] = useState(false);
  const [actionRequiredCount, setActionRequiredCount] = useState<number | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
  const toast = useToast();
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();

  const effectiveTab: NotificationTab =
    !isSuperAdmin && readTab === "action_required" ? "unread" : readTab;

  const visibleNotificationTypes = useMemo(
    () => getVisibleNotificationTypes(isSuperAdmin),
    [isSuperAdmin],
  );

  const effectiveTypeTab =
    isSuperAdmin && !SUPER_ADMIN_TYPE_VALUES.has(activeTab) ? "all" : activeTab;

  const fetchNotifications = useCallback((currentPage: number, typeFilter: string, statusFilter: NotificationTab) => {
    let endPoint = `/api/auth/notifications/?page=${currentPage}`;
    if (statusFilter === "action_required") {
      endPoint += `&action_required=true`;
    } else {
      endPoint += `&is_read=${statusFilter === "read" ? "true" : "false"}`;
    }
    if (typeFilter !== "all") {
      endPoint += `&notification_type=${typeFilter}&type=${typeFilter}`;
    }

    dispatch({
      type: notificationActions.GET_NOTIFICATIONS,
      method: "GET",
      endPoint,
      auth: true,
      setLoading: (val: boolean) => dispatch(setNotificationsLoading(val)),
      getResponse: (res: any) => {
        setHasNext(!!res?.next);
        setHasPrev(!!res?.previous);
        if (typeof res?.action_required_count === "number") {
          setActionRequiredCount(res.action_required_count);
        } else if (statusFilter === "action_required" && typeof res?.count === "number") {
          setActionRequiredCount(res.count);
        }
        const apiData = Array.isArray(res?.results)
          ? res.results
          : Array.isArray(res?.data)
            ? res.data
            : Array.isArray(res)
              ? res
              : [];
        const mapped: AppNotification[] = apiData.map((n: any) => ({
          id: n.id,
          title: n.title,
          body: n.body,
          timestamp: n.created_at,
          isRead: n.is_read,
          priority: n.data?.priority || "normal",
          notificationType: n.notification_type || "system",
          actionUrl:
            resolveNotificationRoute({
              route: n.route,
              notificationType: n.notification_type || "system",
              data: n.data,
            }) ?? undefined,
          actionRequired: Boolean(n.action_required),
          actionStatus: n.action_status,
          actionTakenAt: n.action_taken_at ?? null,
          data: n.data
        }));
        dispatch(setNotifications(mapped));
      },
      getError: (err: any) => {
        const msg = err?.response?.data?.message || err?.message || "Failed to load notifications";
        toast.error(msg);
      }
    });
  }, [dispatch, toast]);

    // 2. Auto-fetch notifications on mount
  useEffect(() => {
    setPageTitle("Notifications"); // Set header name
  }, [setPageTitle]);

  useEffect(() => {
    if (!isSuperAdmin && readTab === "action_required") {
      setReadTab("unread");
      setPage(1);
    }
  }, [isSuperAdmin, readTab]);

  useEffect(() => {
    if (isSuperAdmin && !SUPER_ADMIN_TYPE_VALUES.has(activeTab)) {
      setActiveTab("all");
      setPage(1);
    }
  }, [isSuperAdmin, activeTab]);

  useEffect(() => {
    fetchNotifications(page, effectiveTypeTab, effectiveTab);
  }, [fetchNotifications, page, effectiveTypeTab, effectiveTab]);

  useEffect(() => {
    const handleIncomingPush = () => {
      fetchNotifications(page, effectiveTypeTab, effectiveTab);
    };
    window.addEventListener("insight:fcm-received", handleIncomingPush);
    return () => window.removeEventListener("insight:fcm-received", handleIncomingPush);
  }, [fetchNotifications, page, effectiveTypeTab, effectiveTab]);

  const filtered = useMemo(() => notifications.filter((n) => {
    if (effectiveTab === "action_required") return Boolean(n.actionRequired);
    return effectiveTab === "unread" ? !n.isRead : n.isRead;
  }), [notifications, effectiveTab]);

  const unreadCount = useMemo(() => notifications.filter((n) => !n.isRead).length, [notifications]);

  const groups = groupByDay(filtered);

  const handleMarkAll = useCallback(() => {
    dispatch({
      type: notificationActions.MARK_NOTIFICATIONS_READ,
      method: "PATCH",
      endPoint: `/api/auth/notifications/`,
      auth: true,
      setLoading: setMarkingAll,
      getResponse: (res: any) => {
        if (res?.success !== false) {
          dispatch(markAllAsRead());
          if (page !== 1) {
            setPage(1);
          } else if (hasNext) {
            fetchNotifications(1, effectiveTypeTab, effectiveTab);
          }
          toast.success(res?.message || "All notifications marked as read.");
        } else {
          toast.error(res?.message || "Failed to mark notifications as read.");
        }
      },
      getError: (err: any) => {
        const msg = err?.response?.data?.message || err?.message || "Failed to mark as read";
        toast.error(msg);
      }
    });
  }, [dispatch, toast, page, hasNext, fetchNotifications, effectiveTypeTab, effectiveTab]);

  const activeTypeLabel = effectiveTypeTab !== "all" ? visibleNotificationTypes.find((t) => t.value === effectiveTypeTab)?.label : "";

  return (
    <div className="mx-auto pb-10">
      <PageHeader
        title="Notifications"
        subtitle={
          loading
            ? "Loading..."
            : effectiveTab === "unread"
              ? `${unreadCount} unread`
              : effectiveTab === "action_required"
                ? `${actionRequiredCount ?? filtered.length} action required`
                : `${filtered.length} read`
        }
        actions={
          effectiveTab === "unread" ? (
            <Button
              variant="default"
              size="sm"
              onClick={handleMarkAll}
              disabled={markingAll || loading || unreadCount === 0}
              className="gap-2"
            >
              {markingAll ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCheck className="w-4 h-4" />}
              Mark All as Read
            </Button>
          ) : undefined
        }
      />

      {/* <div className="mt-4">
        <BrowserNotificationSettings />
      </div> */}

      <Tabs
        value={effectiveTab}
        onValueChange={(v) => {
          setReadTab(v as NotificationTab);
          setPage(1);
        }}
        activationMode="manual"
        className="w-full mt-5"
      >
        <TabsList className={`grid w-full ${isSuperAdmin ? "max-w-xl grid-cols-3" : "max-w-md grid-cols-2"}`}>
          <TabsTrigger value="unread" className="gap-2">
            <span>Unread Notifications</span>
            {effectiveTab === "unread" && !loading && unreadCount > 0 && (
              <Badge variant="secondary" className="px-1.5 py-0 h-5 min-w-[20px] text-[10px]">
                {unreadCount}
              </Badge>
            )}
          </TabsTrigger>
          {isSuperAdmin && (
            <TabsTrigger value="action_required" className="gap-2">
              <span>Action Required</span>
              {typeof actionRequiredCount === "number" && actionRequiredCount > 0 && (
                <Badge variant="secondary" className="px-1.5 py-0 h-5 min-w-[20px] text-[10px] bg-amber-500/15 text-amber-700 border-amber-500/30">
                  {actionRequiredCount}
                </Badge>
              )}
            </TabsTrigger>
          )}
          <TabsTrigger value="read" className="gap-2">
            <span>Read Notifications</span>
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <Tabs
        value={effectiveTypeTab}
        onValueChange={(v) => {
          setActiveTab(v);
          setPage(1);
        }}
        activationMode="manual"
        className="w-full mt-4 mb-6"
      >
        <div className="bg-card rounded-lg border border-border p-1.5">
          <TabsList className="bg-transparent flex flex-wrap gap-1 justify-start h-auto w-full p-0">
            {visibleNotificationTypes.map((t) => (
              <TabsTrigger
                key={t.value}
                value={t.value}
                className="data-[state=active]:bg-primary/10 data-[state=active]:text-primary data-[state=active]:shadow-none rounded-md text-xs font-medium px-3 py-1.5 whitespace-nowrap transition-all"
              >
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
      </Tabs>

      {loading ? (
        <div className="mt-6">
          <NotificationsSkeleton />
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-10">
          <EmptyState
            icon={BellOff}
            title={
              effectiveTab === "unread"
                ? "You're all caught up! 🎉"
                : effectiveTab === "action_required"
                  ? "No actions required"
                  : "No read notifications"
            }
            description={
              effectiveTab === "action_required"
                ? `No ${activeTypeLabel ? `${activeTypeLabel} ` : ""}notifications requiring action.`
                : `No ${effectiveTab} ${activeTypeLabel ? `${activeTypeLabel} ` : ""}notifications to show.`
            }
          />
        </div>
      ) : (
        <div className="space-y-6">
          {["Today", "Yesterday", "Earlier"].map((day) => groups[day] && groups[day].length > 0 && (
              <div key={day} className="mb-6">
                <h3 className="font-heading font-semibold text-xs text-muted-foreground uppercase tracking-wider mb-3 px-1">{day}</h3>
                <div className="space-y-2">
                  <AnimatePresence>
                    {groups[day].map((n, i) => (
                      <motion.div key={n.id}
                        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ delay: i * 0.02, duration: 0.2 }}
                        role={n.actionUrl ? "button" : undefined}
                        tabIndex={n.actionUrl ? 0 : undefined}
                        onClick={() => n.actionUrl && navigate(n.actionUrl)}
                        onKeyDown={(e) => {
                          if (n.actionUrl && (e.key === "Enter" || e.key === " ")) {
                            e.preventDefault();
                            navigate(n.actionUrl);
                          }
                        }}
                        className={`w-full text-left rounded-lg border bg-card p-4 flex items-start gap-4 relative overflow-hidden group transition-colors
                          ${!n.isRead ? "border-l-4 border-l-primary bg-primary/5 shadow-sm" : "border-border shadow-sm"}
                          ${n.priority === "high" ? "border-l-4 border-l-warning bg-warning/5" : ""}
                          ${n.actionUrl ? "cursor-pointer hover:bg-muted/40" : ""}`}>
                        
                        <div className={`flex-shrink-0 rounded-full p-2.5 mt-0.5
                          ${n.priority === "high" ? "bg-warning/15 text-warning" : !n.isRead ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"}`}>
                          <Bell className="w-4 h-4" />
                        </div>
                        
                        <div className="flex-1 min-w-0 pr-6">
                          <div className="flex items-center justify-between mb-1.5 gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className={`font-semibold text-sm truncate ${!n.isRead ? "text-foreground" : "text-foreground/80"}`}>{n.title}</span>
                              {activeTab === 'all' && (
                                <Badge variant="outline" className="text-[9px] font-semibold uppercase tracking-wider px-2 py-0 h-4 shrink-0 bg-primary/10 text-primary border-primary/20">
                                  {NOTIFICATION_TYPES.find(t => t.value === (n.notificationType || "system"))?.label || n.notificationType}
                                </Badge>
                              )}
                            </div>
                            <span className="text-[11px] text-muted-foreground flex-shrink-0 whitespace-nowrap">{relative(n.timestamp)}</span>
                          </div>
                          <p className={`text-sm leading-relaxed whitespace-pre-wrap ${!n.isRead ? "text-muted-foreground" : "text-muted-foreground/80"}`}>{n.body}</p>
                          
                          {(n.actionRequired || (n.actionStatus && n.actionStatus !== "none") || n.priority === "high") && (
                            <div className="flex items-center gap-2 mt-3 flex-wrap">
                              {n.actionRequired && (
                                <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-amber-500/40 bg-amber-500/10 text-amber-700 gap-1">
                                  <AlertCircle className="w-3 h-3" />
                                  Action Required
                                </Badge>
                              )}
                              {n.actionStatus && n.actionStatus !== "none" && (
                                <Badge variant="outline" className="text-[10px] px-2 py-0.5 capitalize">
                                  {n.actionStatus.replace(/_/g, " ")}
                                </Badge>
                              )}
                              {n.priority === "high" && <Badge variant="outline" className="text-[10px] px-2 py-0.5 border-warning text-warning">Important</Badge>}
                            </div>
                          )}
                        </div>

                        {!n.isRead && (
                          <div className="absolute right-4 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-primary" />
                        )}
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            ))
          }

          {/* Pagination Controls */}
          <div className="flex items-center justify-between mt-6 pt-4 border-t border-border">
            <span className="text-sm text-muted-foreground">
              Page {page}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={!hasPrev || loading}
              >
                <ChevronLeft className="w-4 h-4 mr-1" /> Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(p => p + 1)}
                disabled={!hasNext || loading}
              >
                Next <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
