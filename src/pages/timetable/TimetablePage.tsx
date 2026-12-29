import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { motion } from "framer-motion";

import PageHeader from "@/components/layout/PageHeader";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useUI } from "@/hooks/useUI";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { dropdownActions, subjectAction, batchAction, ClassroomAction, studentActions } from "@/redux/actions";
import { API } from "@/service/api";
import type { AppDispatch, RootState } from "@/store";
import { Button } from "@/components/ui/button";
import { Download, Loader2, CalendarIcon } from "lucide-react";
import { downloadExcel } from "@/lib/exportUtils";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import {
  getFilterStorageKey,
  loadPersistedFilters,
  savePersistedFilters,
} from "@/utils/persistedFilters";

// ── Tab Components ────────────────────────────────────────────────────────────
import SlotsTab           from "./tabs/SlotsTab";
import ExamTypesTab       from "./tabs/ExamTypesTab";
import PersonalTimetableTab from "./tabs/PersonalTimetableTab";

// ── Static Choice Maps ────────────────────────────────────────────────────────
const TABS = [
  { value: "grid",       label: "Weekly Grid"     },
  { value: "slots",      label: "All Slots"       },
  // { value: "exam_types", label: "Exam Types"      },
  // { value: "personal",   label: "Personal View"   },
] as const;

const DAY_TO_NUM: Record<string, string> = {
  Monday: "0", Tuesday: "1", Wednesday: "2",
  Thursday: "3", Friday: "4", Saturday: "5", Sunday: "6",
};

type TabValue = typeof TABS[number]["value"];

import { Input } from "@/components/ui/input";

export default function TimetablePage() {
  const { setPageTitle } = useUI();
  const { user } = useAuth();
  const dispatch = useDispatch<AppDispatch>();
  const toast = useToast();

  const storageKey = getFilterStorageKey("timetable_page", user?.id);
  const initialPersisted = loadPersistedFilters(storageKey, {
    activeTab: "grid" as string,
    selectedLinkedStudentId: "",
    exportDateFrom: "",
    exportDateTo: "",
  });

  const [activeTab, setActiveTab] = useState<TabValue>(
    TABS.some((t) => t.value === initialPersisted.activeTab)
      ? (initialPersisted.activeTab as TabValue)
      : "grid"
  );
  const isStudent = user?.role === "student" || user?.role === "parent" || user?.role === "parents";
  const { students } = useSelector((state: RootState) => state.students);
  const [selectedLinkedStudentId, setSelectedLinkedStudentId] = useState<string | null>(
    initialPersisted.selectedLinkedStudentId || null
  );
  const [studentDetail, setStudentDetail] = useState<any>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [slotFilters, setSlotFilters] = useState<Record<string, any>>({});
  const [exportDateFrom, setExportDateFrom] = useState<Date | undefined>(() => {
    if (!initialPersisted.exportDateFrom) return undefined;
    const d = new Date(initialPersisted.exportDateFrom);
    return isNaN(d.getTime()) ? undefined : d;
  });
  const [exportDateTo, setExportDateTo] = useState<Date | undefined>(() => {
    if (!initialPersisted.exportDateTo) return undefined;
    const d = new Date(initialPersisted.exportDateTo);
    return isNaN(d.getTime()) ? undefined : d;
  });

  useEffect(() => {
    savePersistedFilters(storageKey, {
      activeTab,
      selectedLinkedStudentId: selectedLinkedStudentId || "",
      exportDateFrom: exportDateFrom ? exportDateFrom.toISOString() : "",
      exportDateTo: exportDateTo ? exportDateTo.toISOString() : "",
    });
  }, [storageKey, activeTab, selectedLinkedStudentId, exportDateFrom, exportDateTo]);

  const handleExport = async () => {
    if (!slotFilters.batch_id) {
      toast.error("Please select a batch from the filters before exporting.");
      return;
    }
    
    setIsExporting(true);
    try {
      const payload: Record<string, any> = {
        branch_id: user?.branch || "",
        batch: slotFilters.batch_id || "",
        faculty_id: slotFilters.faculty_id || "",
        course_id: slotFilters.course_id || "",
        session_type: slotFilters.session_type || "",
        subject_id: slotFilters.subject_id || "",
        day_of_week: slotFilters.day_of_week || "",
        date_from: exportDateFrom ? format(exportDateFrom, "yyyy-MM-dd") : slotFilters.date_from || "",
        date_to: exportDateTo ? format(exportDateTo, "yyyy-MM-dd") : slotFilters.date_to || "",
      };

      // Remove empty string fields to prevent "" is not a valid choice errors
      Object.keys(payload).forEach((key) => {
        if (payload[key] === "") {
          delete payload[key];
        }
      });

      await downloadExcel("/api/v1/timetable/export/", payload, "timetable.xlsx", "GET");
      toast.success("Timetable exported successfully");
    } catch (err) {
      console.log(err)
      toast.error("Failed to export timetable");
    } finally {
      setIsExporting(false);
    }
  };

  useEffect(() => {
    if (user?.linked_students && user.linked_students.length > 0 && !selectedLinkedStudentId) {
      setSelectedLinkedStudentId(user.linked_students[0]);
    }
  }, [user?.linked_students, selectedLinkedStudentId]);

  useEffect(() => {
    const targetStudentId = selectedLinkedStudentId || user?.linked_students?.[0] || user?.id;
    if (isStudent && targetStudentId) {
      dispatch({
        type: studentActions.GET_STUDENT_DETAIL,
        method: "GET",
        endPoint: API.STUDENTS.GET(targetStudentId),
        auth: true,
        getResponse: (res: any) => {
          setStudentDetail(res?.data ?? res);
        },
        getError: () => {},
      } as any);
    }
  }, [isStudent, selectedLinkedStudentId, user?.linked_students, user?.id, dispatch]);

  // ── Shared dropdown data (loaded once, passed as props) ───────────────────
  const [dropdowns, setDropdowns] = useState<any>({
    branches: [],
    batches: [],
    subjects: [],
    courses: [],
    faculty: [],
  });
  const [classrooms,  setClassrooms]  = useState<{ id: string; name: string }[]>([]);
  const [chapters,    setChapters]    = useState<{ id: string; name: string; order: number; subject?: string }[]>([]);
  const [papers,      setPapers]      = useState<{ id: string; name: string; subject?: string; file?: string }[]>([]);

  const [examinersList, setExaminersList] = useState<{ id: string; name: string; employee_id?: string }[]>([]);
  const [paperCheckersList, setPaperCheckersList] = useState<{ id: string; name: string; employee_id?: string }[]>([]);

  useEffect(() => {
    setPageTitle("Timetable");
  }, [setPageTitle]);

  // ── Fetch all dropdown data on mount (attendance pattern) ─────────────────
  useEffect(() => {
    const batchesEndpoint = user && user.role === "branch_manager" && user.branch
      ? `/api/v1/batches/dropdowns/?branch_id=${user.branch}`
      : "/api/v1/batches/dropdowns/";

    // 1. Fetch common dropdowns (batches, subjects, courses) in one call
    dispatch({
      type: dropdownActions.GET_DROPDOWN,
      method: "GET",
      endPoint: batchesEndpoint,
      auth: true,
      getResponse: (res: any) => {
        const data = res?.data || res;
        if (data) {
          setDropdowns((prev: any) => ({
            ...prev,
            ...data,
          }));

          if (data.classrooms) {
            setClassrooms(data.classrooms);
          }

          if (data.subjects) {
            const flatChapters: any[] = [];
            const flatPapers: any[] = [];
            data.subjects.forEach((subj: any) => {
              if (subj.chapters && Array.isArray(subj.chapters)) {
                subj.chapters.forEach((ch: any) => {
                  flatChapters.push({
                    id: ch.id,
                    name: ch.name,
                    order: ch.order,
                    subject: subj.id,
                  });
                });
              }
              if (subj.papers && Array.isArray(subj.papers)) {
                subj.papers.forEach((p: any) => {
                  flatPapers.push({
                    id: p.id,
                    name: p.set_name,
                    subject: subj.id,
                    file: p.file,
                  });
                });
              }
            });
            setChapters(flatChapters);
            setPapers(flatPapers);
          }
        }
      },
      getError: () => {},
    });

    const facultyEndpoint = user && user.role === "branch_manager" && user.branch
      ? `/api/v1/faculty/?branch_id=${user.branch}`
      : "/api/v1/faculty/";

    // 2. Fetch faculty
    dispatch({
      type: dropdownActions.GET_DROPDOWN,
      method: "GET",
      endPoint: facultyEndpoint,
      auth: true,
      getResponse: (res: any) => {
        const list = res?.data || res;
        if (Array.isArray(list)) {
          setDropdowns((prev: any) => ({
            ...prev,
            faculty: list.map((item: any) => ({
              id: item.id,
              name: item.full_name || item.name || `${item.first_name || ""} ${item.last_name || ""}`.trim(),
              employee_id: item.employee_id,
              user_id: item.user || item.user_id,
              levels: item.levels || (item.level ? [item.level] : []),
            })),
          }));
        }
      },
      getError: () => {},
    });



    // 4. Exam Staff (Examiners)
    dispatch({
      type: dropdownActions.GET_DROPDOWN,
      method: "GET",
      endPoint: "/api/auth/users/?role=exam_supervisor",
      auth: true,
      getResponse: (res: any) => {
        const data = res?.data?.results || res?.results || res?.data || res;
        const list = Array.isArray(data) ? data : [];
        if (list.length > 0) {
          const parsed = list.map((item: any) => ({
            id: String(item.id),
            name: item.full_name || item.name || `${item.first_name || ""} ${item.last_name || ""}`.trim() || item.username || item.email || "Supervisor",
            employee_id: item.employee_id,
            role: item.role,
            roles: item.roles,
            levels: item.levels || (item.level ? [item.level] : []),
            levels_details: item.levels_details,
          }));
          setExaminersList(parsed);
        } else {
          // Fallback: fetch all users and filter by role or additional_roles
          dispatch({
            type: dropdownActions.GET_DROPDOWN,
            method: "GET",
            endPoint: "/api/auth/users/",
            auth: true,
            getResponse: (allRes: any) => {
              const allData = allRes?.data?.results || allRes?.results || allRes?.data || allRes;
              const allList = Array.isArray(allData) ? allData : [];
              const matched = allList.filter((item: any) => {
                const r = (item.role || "").toLowerCase();
                const addRoles = Array.isArray(item.additional_roles)
                  ? item.additional_roles.map((ar: any) => String(ar).toLowerCase())
                  : [];
                return r === "exam_supervisor" || r === "supervisor" || addRoles.includes("exam_supervisor") || addRoles.includes("supervisor");
              });
              if (matched.length > 0) {
                setExaminersList(matched.map((item: any) => ({
                  id: String(item.id),
                  name: item.full_name || item.name || `${item.first_name || ""} ${item.last_name || ""}`.trim() || item.username || item.email || "Supervisor",
                  employee_id: item.employee_id,
                  role: item.role,
                  roles: item.roles,
                  levels: item.levels || (item.level ? [item.level] : []),
                  levels_details: item.levels_details,
                })));
              }
            },
            getError: () => {},
          });
        }
      },
      getError: () => {},
    });

    // 5. Exam Staff (Paper Checkers)
    dispatch({
      type: dropdownActions.GET_DROPDOWN,
      method: "GET",
      endPoint: "/api/auth/users/?role=paper_checker",
      auth: true,
      getResponse: (res: any) => {
        const data = res?.data?.results || res?.results || res?.data || res;
        const list = Array.isArray(data) ? data : [];
        if (list.length > 0) {
          const parsed = list.map((item: any) => ({
            id: String(item.id),
            name: item.full_name || item.name || `${item.first_name || ""} ${item.last_name || ""}`.trim() || item.username || item.email || "Paper Checker",
            employee_id: item.employee_id,
            role: item.role,
            roles: item.roles,
            levels: item.levels || (item.level ? [item.level] : []),
            levels_details: item.levels_details,
          }));
          setPaperCheckersList(parsed);
        } else {
          // Fallback: fetch all users and filter by role or additional_roles
          dispatch({
            type: dropdownActions.GET_DROPDOWN,
            method: "GET",
            endPoint: "/api/auth/users/",
            auth: true,
            getResponse: (allRes: any) => {
              const allData = allRes?.data?.results || allRes?.results || allRes?.data || allRes;
              const allList = Array.isArray(allData) ? allData : [];
              const matched = allList.filter((item: any) => {
                const r = (item.role || "").toLowerCase();
                const addRoles = Array.isArray(item.additional_roles)
                  ? item.additional_roles.map((ar: any) => String(ar).toLowerCase())
                  : [];
                return r === "paper_checker" || addRoles.includes("paper_checker");
              });
              if (matched.length > 0) {
                setPaperCheckersList(matched.map((item: any) => ({
                  id: String(item.id),
                  name: item.full_name || item.name || `${item.first_name || ""} ${item.last_name || ""}`.trim() || item.username || item.email || "Paper Checker",
                  employee_id: item.employee_id,
                  role: item.role,
                  roles: item.roles,
                  levels: item.levels || (item.level ? [item.level] : []),
                  levels_details: item.levels_details,
                })));
              }
            },
            getError: () => {},
          });
        }
      },
      getError: () => {},
    });
  }, [dispatch]);

  // ── Derive flat arrays for child components ───────────────────────────────
  const batches = Array.isArray(dropdowns.batches) ? dropdowns.batches : [];

  const subjects = Array.isArray(dropdowns.subjects) ? dropdowns.subjects : [];
  const facultyList = Array.isArray(dropdowns.faculty) ? dropdowns.faculty : [];
  const levels = Array.isArray(dropdowns.levels) ? dropdowns.levels : [];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Timetable"
        subtitle="Manage and view schedules, exams, and classes."
        actions={
          <div className="flex items-center gap-2">
            {isStudent && user?.linked_students && user.linked_students.length > 1 && (
              <Select value={selectedLinkedStudentId || ""} onValueChange={setSelectedLinkedStudentId}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="Select Student" />
                </SelectTrigger>
                <SelectContent>
                  {user.linked_students.map((id) => {
                    const stu = students?.find((s: any) => s.id === id);
                    return (
                      <SelectItem key={id} value={id}>
                        {stu ? stu.full_name || stu.first_name : `Student (${id.slice(0, 4)})`}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            )}
            <div className="flex items-center gap-2">
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "h-9 w-[135px] justify-start text-left font-medium text-xs px-3 shadow-sm",
                      !exportDateFrom && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-3.5 w-3.5" />
                    {exportDateFrom ? format(exportDateFrom, "MMM d, yyyy") : "From Date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={exportDateFrom}
                    onSelect={setExportDateFrom}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>

              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "h-9 w-[135px] justify-start text-left font-medium text-xs px-3 shadow-sm",
                      !exportDateTo && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-3.5 w-3.5" />
                    {exportDateTo ? format(exportDateTo, "MMM d, yyyy") : "To Date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={exportDateTo}
                    onSelect={setExportDateTo}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
            <Button variant="outline" onClick={handleExport} disabled={isExporting} className="shadow-sm">
              {isExporting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Download className="w-4 h-4 mr-2" />}
              Export Excel
            </Button>
          </div>
        }
      />

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
        <Tabs value={activeTab} onValueChange={v => setActiveTab(v as TabValue)}>
          <TabsList className="mb-5">
            {TABS.map(tab => (
              <TabsTrigger key={tab.value} value={tab.value} className="text-sm">
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="grid" className="mt-0">
            <SlotsTab
               batches={batches}
               subjects={subjects}
               levels={levels}
               facultyList={facultyList}
               classrooms={classrooms}
               chapters={chapters}
               papers={papers}
               examinersList={examinersList}
               paperCheckersList={paperCheckersList}
               defaultView="grid"
               studentDetail={studentDetail}
               onFiltersChange={setSlotFilters}
            />
          </TabsContent>

          <TabsContent value="slots" className="mt-0">
            <SlotsTab
              batches={batches}
              subjects={subjects}
              levels={levels}
              facultyList={facultyList}
              classrooms={classrooms}
              chapters={chapters}
              papers={papers}
              examinersList={examinersList}
              paperCheckersList={paperCheckersList}
              defaultView="list"
              studentDetail={studentDetail}
              onFiltersChange={setSlotFilters}
            />
          </TabsContent>


          <TabsContent value="personal" className="mt-0">
            <PersonalTimetableTab facultyList={facultyList} />
          </TabsContent>
          <TabsContent value="exam_types" className="mt-0">
            <ExamTypesTab />
          </TabsContent>
        </Tabs>
      </motion.div>
    </div>
  );
}
