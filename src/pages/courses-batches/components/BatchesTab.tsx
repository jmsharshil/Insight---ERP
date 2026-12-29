import { useState, useMemo, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { Users, Calendar, Clock, MapPin, Pencil, Trash2, Search, BookOpen, AlertTriangle, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2 } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import {
  getFilterStorageKey,
  loadPersistedFilters,
  savePersistedFilters,
} from "@/utils/persistedFilters";

interface Course {
  id: string;
  name: string;
}

interface Batch {
  id: string;
  name: string;
  course: string; // UUID
  course_name?: string;
  batch_code: string;
  group_module: "all" | "full" | "both" | "module_1" | "module_2" | "module_3" | "module_4" | "module_5" | string;
  group_module_display?: string;
  batch_attempt: "june" | "oct" | "dec" | "feb";
  branch?: string;
  branch_name?: string;
  start_date: string;
  end_date: string;
  max_students: number;
  timing: string;
  is_active: boolean;
}

const TruncatedTooltip = ({ 
  text, 
  className, 
  as: Component = "p", 
  side = "top" 
}: { 
  text: string; 
  className?: string; 
  as?: any; 
  side?: "top" | "bottom" | "left" | "right" 
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isTruncated, setIsTruncated] = useState(false);

  useEffect(() => {
    const checkTruncation = () => {
      if (containerRef.current) {
        const el = containerRef.current.firstElementChild as HTMLElement;
        if (el) {
          setIsTruncated(el.scrollWidth > el.clientWidth);
        }
      }
    };
    checkTruncation();
    window.addEventListener("resize", checkTruncation);
    return () => window.removeEventListener("resize", checkTruncation);
  }, [text]);

  const innerContent = <Component className={className}>{text}</Component>;

  if (!isTruncated) {
    return <div ref={containerRef} className="min-w-0">{innerContent}</div>;
  }

  return (
    <div ref={containerRef} className="min-w-0">
      <TooltipProvider>
        <Tooltip delayDuration={300}>
          <TooltipTrigger asChild>
            {innerContent}
          </TooltipTrigger>
          <TooltipContent side={side} className="max-w-[300px] break-words bg-gray-800 text-white border-gray-700">
            {text}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );
};

interface BatchesTabProps {
  batches: Batch[];
  loading: boolean;
  error: string | null;
  courses: Course[];
  canEdit: boolean;
  canDelete?: boolean;
  openEditBatchModal: (b: Batch) => void;
  openDeleteBatchConfirm: (b: Batch) => void;
  onViewTimetable: (batchName: string) => void;
  onViewBatchDetails: (id: string) => void;
  onRetry: () => void;
}

export default function BatchesTab({
  batches,
  loading,
  error,
  courses,
  canEdit,
  canDelete,
  openEditBatchModal,
  openDeleteBatchConfirm,
  onViewTimetable,
  onViewBatchDetails,
  onRetry,
}: BatchesTabProps) {
  const { user } = useAuth();
  const storageKey = getFilterStorageKey("courses_batches_batches", user?.id);
  const initialPersisted = loadPersistedFilters(storageKey, {
    searchQuery: "",
    statusFilter: "all",
  });

  const [searchQuery, setSearchQuery] = useState(initialPersisted.searchQuery);
  const [statusFilter, setStatusFilter] = useState(initialPersisted.statusFilter);

  useEffect(() => {
    savePersistedFilters(storageKey, { searchQuery, statusFilter });
  }, [storageKey, searchQuery, statusFilter]);

  const courseMap = useMemo(() => {
    const map = new Map<string, string>();
    courses.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [courses]);

  const filteredBatches = useMemo(() => {
    return batches.filter((b) => {
      const courseName = b.course_name || courseMap.get(b.course) || "";
      const matchesSearch =
        b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        b.batch_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        courseName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (b.branch_name || b.branch || "").toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && b.is_active) ||
        (statusFilter === "inactive" && !b.is_active);

      return matchesSearch && matchesStatus;
    });
  }, [batches, searchQuery, statusFilter, courseMap]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row gap-4 items-center bg-card p-4 rounded-xl border border-border">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full sm:w-[180px]" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-xl border border-border bg-card shadow-sm flex flex-col justify-between overflow-hidden">
              <div className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                  <Skeleton className="h-5 w-16 rounded-full" />
                </div>
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full col-span-2" />
                  <div className="col-span-2 pt-1 border-t border-border/50 flex justify-between">
                    <Skeleton className="h-3 w-1/3" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                </div>
              </div>
              <div className="bg-muted/30 px-5 py-3 border-t border-border flex items-center justify-between gap-2">
                <Skeleton className="h-8 w-24 rounded-md" />
                <div className="flex items-center gap-2">
                  <Skeleton className="h-8 w-8 rounded-md" />
                  <Skeleton className="h-8 w-8 rounded-md" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/5 shadow-sm p-8 min-h-[400px] flex flex-col items-center justify-center">
        <AlertTriangle className="w-8 h-8 text-destructive mb-2" />
        <p className="text-sm text-destructive font-medium">{error}</p>
        <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-4 items-center bg-card p-4 rounded-xl border border-border">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search batches, codes, courses, or rooms..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 bg-muted/20"
          />
        </div>
        <div className="w-full sm:w-[180px]">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="bg-muted/20">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="active">Active Only</SelectItem>
              <SelectItem value="inactive">Inactive Only</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {filteredBatches.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredBatches.map((b) => {
            const courseName = b.course_name || courseMap.get(b.course) || "Unknown Course";
            return (
              <motion.div
                key={b.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-xl border border-border bg-card shadow-sm hover:shadow-md transition-all flex flex-col justify-between overflow-hidden group cursor-pointer"
                onClick={() => onViewBatchDetails(b.id)}
              >
                <div className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                      <TruncatedTooltip
                        text={b.name}
                        as="h4"
                        side="top"
                        className="font-semibold text-lg text-text-primary group-hover:text-primary transition-colors truncate"
                      />
                      <TruncatedTooltip
                        text={courseName}
                        as="p"
                        side="bottom"
                        className="text-xs text-muted-foreground truncate"
                      />
                    </div>
                    <span
                      className={cn(
                        "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium shrink-0",
                        b.is_active
                          ? "bg-green-500/10 text-green-600"
                          : "bg-destructive/10 text-destructive",
                      )}
                    >
                      {b.is_active ? "Active" : "Inactive"}
                    </span>
                  </div>

                  <div className="flex flex-col gap-3 pt-2 text-xs text-muted-foreground">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="flex items-start gap-1.5 min-w-0">
                        <BookOpen className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                        <span className="break-words leading-tight">Code: {b.batch_code}</span>
                      </div>
                      <div className="flex items-start gap-1.5 min-w-0">
                        <Users className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                        <span className="break-words leading-tight">{b.max_students} Max Students</span>
                      </div>
                      <div className="flex items-start gap-1.5 min-w-0">
                        <Calendar className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                        <span className="break-words leading-tight capitalize">{b.batch_attempt} Attempt</span>
                      </div>
                      <div className="flex items-start gap-1.5 min-w-0">
                        <MapPin className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                        <span className="break-words leading-tight">{b.branch_name || b.branch || "N/A"}</span>
                      </div>
                      {(b.group_module_display || b.group_module) && (
                        <div className="flex items-start gap-1.5 min-w-0">
                          <Layers className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                          <span className="break-words leading-tight capitalize">
                            {b.group_module_display || (
                              b.group_module === "module_1"
                                ? "Module 1"
                                : b.group_module === "module_2"
                                ? "Module 2"
                                : b.group_module === "module_3"
                                ? "Module 3"
                                : b.group_module === "module_4"
                                ? "Module 4"
                                : b.group_module === "module_5"
                                ? "Module 5"
                                : b.group_module === "both"
                                ? "Both Modules"
                                : "All Modules"
                            )}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="pt-2 border-t border-border/50 text-[10px] text-muted-foreground flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-2">
                      <span className="break-words">Start: {b.start_date}</span>
                      <span className="break-words">End: {b.end_date}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-muted/30 px-5 py-3 border-t border-border flex items-center justify-between gap-2">
                  {canEdit && (
                    <div className="flex items-center gap-2">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-muted-foreground hover:text-primary cursor-pointer relative z-10"
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditBatchModal(b);
                        }}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      {canDelete && (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive cursor-pointer relative z-10"
                          onClick={(e) => {
                            e.stopPropagation();
                            openDeleteBatchConfirm(b);
                          }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-border bg-card py-16 flex flex-col items-center justify-center text-center">
          <Users className="w-12 h-12 text-muted-foreground opacity-50 mb-3" />
          <h3 className="font-semibold text-lg text-text-primary">No Batches Found</h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-sm">
            No batches match your query or filters.
          </p>
        </div>
      )}
    </div>
  );
}
