import { useEffect, useState, useMemo } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Bell, MessageSquare, AlertTriangle } from "lucide-react";
import { format } from "date-fns";
import { useNavigate } from "react-router-dom";
import { axiosRequest } from "@/service/axiosRequest";
import { Badge } from "@/components/ui/badge";
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { resolveNotificationRoute } from "@/utils/notificationRoute";

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  notification_type: string;
  route: string;
  is_read: boolean;
  created_at: string;
  data?: any;
}

const NOTIFICATION_TYPES = [
  { value: "all", label: "All Types" },
  { value: "system", label: "System" },
  { value: "authentication", label: "Authentication" },
  { value: "admission", label: "Admission" },
  { value: "attendance", label: "Attendance" },
  { value: "timetable", label: "Timetable" },
  { value: "chat", label: "Chat" },
  { value: "exam", label: "Exam" },
  { value: "fees", label: "Fees" },
  { value: "inventory", label: "Inventory" },
  { value: "leads", label: "Leads" },
  { value: "leave", label: "Leave" },
  { value: "payroll", label: "Payroll" },
  { value: "results", label: "Results" },
  { value: "support", label: "Support" },
];

export function NotificationPopup() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [totalUnread, setTotalUnread] = useState(0);
  const [activeTab, setActiveTab] = useState("all");
  const navigate = useNavigate();

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const raw = localStorage.getItem("Insight_Login_Data");
        const token = raw ? JSON.parse(raw)?.access : "";
        const baseUrl = import.meta.env.VITE_APP_BASE_URL || "";

        const res = await axiosRequest({
          method: "GET",
          url: `${baseUrl}/api/auth/notifications/popup/`,
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.data?.success && res.data?.total_unread > 0) {
          setNotifications(res.data.data);
          setTotalUnread(res.data.total_unread);
          setOpen(true);
        }
      } catch (err) {
        console.error("Failed to fetch notification popup", err);
      }
    };
    
    // Slight delay to allow dashboard to mount smoothly before popping up
    const timer = setTimeout(fetchNotifications, 1000);
    return () => clearTimeout(timer);
  }, []);

  const handleClose = async (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen) {
      try {
        const raw = localStorage.getItem("Insight_Login_Data");
        const token = raw ? JSON.parse(raw)?.access : "";
        const baseUrl = import.meta.env.VITE_APP_BASE_URL || "";

        await axiosRequest({
          method: "POST",
          url: `${baseUrl}/api/auth/notifications/popup/`,
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch (err) {
        console.error("Failed to mark notifications as read", err);
      }
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'new_message': return <MessageSquare className="w-5 h-5 text-blue-500" />;
      case 'general': return <AlertTriangle className="w-5 h-5 text-amber-500" />;
      default: return <Bell className="w-5 h-5 text-primary" />;
    }
  };

  const handleNotificationClick = (route: string) => {
    if (route) {
      navigate(route);
      handleClose(false);
    }
  };

  const tabFiltered = useMemo(() => {
    if (activeTab === "all") return notifications;
    return notifications.filter(n => (n.notification_type || "system") === activeTab);
  }, [notifications, activeTab]);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px] p-0 overflow-hidden flex flex-col shadow-xl gap-0 rounded-xl">
        <VisuallyHidden>
          <DialogTitle>Unread Notifications</DialogTitle>
        </VisuallyHidden>

        <div className="bg-muted/40 p-4 border-b border-border flex flex-col gap-3 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="bg-primary/10 p-1.5 rounded-full">
                <Bell className="w-4 h-4 text-primary" />
              </div>
              <h2 className="font-semibold text-sm">Notifications</h2>
              <Badge variant="secondary" className="px-1.5 py-0 min-w-[20px] h-5 flex items-center justify-center text-[10px]">
                {totalUnread > 99 ? '99+' : totalUnread} new
              </Badge>
            </div>
          </div>
          <div className="pt-1">
            <Tabs value={activeTab} onValueChange={setActiveTab} activationMode="manual" className="w-full">
              <div className="w-full overflow-x-auto pb-1">
                <TabsList className="bg-background/80 border border-border/70 p-1 gap-1 justify-start h-auto w-max min-w-full">
                  {NOTIFICATION_TYPES.map((t) => {
                    const count =
                      t.value === "all"
                        ? notifications.length
                        : notifications.filter((n) => (n.notification_type || "system") === t.value).length;
                    return (
                      <TabsTrigger
                        key={t.value}
                        value={t.value}
                        className="data-[state=active]:bg-primary/10 data-[state=active]:text-primary data-[state=active]:shadow-none rounded-md text-xs font-medium px-2.5 py-1 flex items-center gap-1.5 whitespace-nowrap transition-all"
                      >
                        <span>{t.label}</span>
                        {count > 0 && (
                          <span className="text-[10px] px-1.5 py-0 rounded-full bg-muted text-muted-foreground font-semibold">
                            {count}
                          </span>
                        )}
                      </TabsTrigger>
                    );
                  })}
                </TabsList>
              </div>
            </Tabs>
          </div>
        </div>

        <div className="flex-1 max-h-[60vh] overflow-y-auto bg-background p-2 space-y-1 custom-scrollbar">
            {tabFiltered.length === 0 ? (
               <div className="py-8 text-center text-sm text-muted-foreground">
                 No {activeTab !== 'all' ? NOTIFICATION_TYPES.find(t => t.value === activeTab)?.label : ''} notifications
               </div>
            ) : tabFiltered.map((notif) => {
              const resolvedRoute = resolveNotificationRoute({
                route: notif.route,
                notificationType: notif.notification_type,
                data: notif.data,
              });
              return (
              <div
                key={notif.id}
                role={resolvedRoute ? "button" : undefined}
                tabIndex={resolvedRoute ? 0 : undefined}
                onClick={() => resolvedRoute && handleNotificationClick(resolvedRoute)}
                onKeyDown={(e) => {
                  if (resolvedRoute && (e.key === "Enter" || e.key === " ")) {
                    e.preventDefault();
                    handleNotificationClick(resolvedRoute);
                  }
                }}
                className={`flex gap-3 p-3 rounded-lg transition-colors ${resolvedRoute ? 'cursor-pointer hover:bg-muted/60' : 'hover:bg-muted/40'}`}
              >
                <div className="flex-shrink-0 mt-0.5">
                  <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                    {getIcon(notif.notification_type)}
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start gap-2">
                    <div className="flex items-center gap-2 flex-wrap min-w-0">
                      <h4 className="font-medium text-sm text-foreground truncate">{notif.title}</h4>
                      {activeTab === 'all' && (
                        <Badge variant="outline" className="text-[9px] font-semibold uppercase tracking-wider px-2 py-0 h-4 shrink-0 bg-primary/10 text-primary border-primary/20">
                          {NOTIFICATION_TYPES.find(t => t.value === (notif.notification_type || "system"))?.label || notif.notification_type}
                        </Badge>
                      )}
                    </div>
                    <span className="text-[10px] text-muted-foreground flex-shrink-0 whitespace-nowrap pt-0.5">
                      {format(new Date(notif.created_at), "MMM d, HH:mm")}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed whitespace-normal break-words">
                    {notif.body}
                  </p>
                  {(notif.data?.is_targeted || resolvedRoute) && (
                    <div className="flex items-center gap-2 mt-2">
                      {resolvedRoute && (
                        <Badge variant="secondary" className="text-[10px] px-2 py-0.5">
                          View Details
                        </Badge>
                      )}
                      {notif.data?.is_targeted && (
                        <Badge variant="outline" className="text-[9px] uppercase tracking-wider bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800 px-1.5 py-0">
                          Targeted
                        </Badge>
                      )}
                    </div>
                  )}
                </div>
              </div>
              );
            })}
        </div>

        <div className="p-3 border-t border-border bg-muted/20 shrink-0">
          <Button variant="outline" size="sm" onClick={() => handleClose(false)} className="w-full text-xs font-medium">
            Mark all as read
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
