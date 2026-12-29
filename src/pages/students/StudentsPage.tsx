import { useEffect, useState, useMemo, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { RootState, AppDispatch } from "@/store";
import { studentActions, admissionActions } from "@/redux/actions";
import { setStudents, setStudentsLoading } from "@/redux/slices/studentSlice";
import { setAdmissions, setAdmissionsLoading } from "@/redux/slices/admissionSlice";
import { API } from "@/service/api";
import { Plus } from "lucide-react";
import { z } from "zod";
import { motion } from "framer-motion";

import PageHeader from "@/components/layout/PageHeader";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useUI } from "@/hooks/useUI";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import {
  getFilterStorageKey,
  loadPersistedFilters,
  savePersistedFilters,
} from "@/utils/persistedFilters";
import { COURSE_LIST, BATCH_LIST } from "@/constants/dummy/students";

import AdmissionsTab from "./AdmissionsTab";
import StudentsTab from "./StudentsTab";
import BranchesTab from "./BranchesTab";

export default function StudentsPage() {
  const { setPageTitle } = useUI();
  const { user } = useAuth();
  const dispatch = useDispatch<AppDispatch>();
  const [params, setParams] = useSearchParams();

  const tabStorageKey = getFilterStorageKey("students_active_tab", user?.id);
  const urlTab = params.get("tab");
  const [persistedTab, setPersistedTab] = useState<string>(
    () => loadPersistedFilters(tabStorageKey, { tab: "admissions" }).tab
  );
  const activeTab = urlTab || (user?.role === "counsellor" ? "admissions" : persistedTab);
  const [addOpen, setAddOpen] = useState(false);

  useEffect(() => {
    if (urlTab) {
      setPersistedTab(urlTab);
    }
  }, [urlTab]);

  useEffect(() => {
    savePersistedFilters(tabStorageKey, { tab: activeTab });
  }, [tabStorageKey, activeTab]);

  const { admissions, count: rawAdmissionsCount, loading: admissionsLoading } = useSelector((state: RootState) => state.admissions);
  const { students, count: rawStudentsCount, loading: studentsLoading } = useSelector((state: RootState) => state.students);

  const attemptedStudentsBgFetchRef = useRef(false);
  const attemptedAdmissionsBgFetchRef = useRef(false);

  // Background fetch for students if not active tab and not loaded yet (at most once)
  useEffect(() => {
    if (activeTab === "students") {
      attemptedStudentsBgFetchRef.current = true;
      return;
    }
    if (
      user?.role !== "counsellor" &&
      !attemptedStudentsBgFetchRef.current &&
      students.length === 0 &&
      !studentsLoading
    ) {
      attemptedStudentsBgFetchRef.current = true;
      const endPoint = user && user.role === "branch_manager" && user.branch
        ? `${API.STUDENTS.LIST}${API.STUDENTS.LIST.includes('?') ? '&' : '?'}branch_id=${user.branch}`
        : API.STUDENTS.LIST;

      dispatch({
        type: studentActions.GET_STUDENTS,
        method: "GET",
        endPoint: endPoint,
        auth: true,
        setLoading: (val: boolean) => dispatch(setStudentsLoading(val)),
        getResponse: (res: any) => {
          if (res?.success && res?.data) {
            dispatch(setStudents({ data: res.data, count: res.count ?? res.data?.length ?? 0 }));
          }
        },
        getError: () => {},
      });
    }
  }, [dispatch, user?.role, user?.branch, activeTab]);

  // Background fetch for admissions if not active tab and not loaded yet (at most once)
  useEffect(() => {
    if (activeTab === "admissions") {
      attemptedAdmissionsBgFetchRef.current = true;
      return;
    }
    if (!attemptedAdmissionsBgFetchRef.current && admissions.length === 0 && !admissionsLoading) {
      attemptedAdmissionsBgFetchRef.current = true;
      const qParams = new URLSearchParams();
      qParams.append("page", "1");
      qParams.append("page_size", "50");
      if (user && user.role === "branch_manager" && user.branch) {
        qParams.append("branch", user.branch);
      }
      const endPoint = `${API.ADMISSIONS.LIST}?${qParams.toString()}`;

      dispatch({
        type: admissionActions.GET_ADMISSIONS,
        method: "GET",
        endPoint: endPoint,
        auth: true,
        setLoading: (val: boolean) => dispatch(setAdmissionsLoading(val)),
        getResponse: (res: any) => {
          if (res?.success && res?.data) {
            dispatch(setAdmissions({ data: res.data, count: res.count ?? res.data?.length ?? 0 }));
          }
        },
        getError: () => {},
      });
    }
  }, [dispatch, user?.role, user?.branch, activeTab]);

  // Total admissions count from paginated API response
  const admissionsCount = useMemo(() => {
    return rawAdmissionsCount || admissions.length;
  }, [rawAdmissionsCount, admissions.length]);

  // Total students count from paginated API response
  const studentsTotalCount = useMemo(() => {
    return rawStudentsCount || students.length;
  }, [rawStudentsCount, students.length]);

  const setActiveTab = (tab: string) => {
    setPersistedTab(tab);
    setParams((prev) => {
      prev.set("tab", tab);
      return prev;
    }, { replace: true });
  };

  const canManage = user && !["student", "parent", "parents", "faculty"].includes(user.role);

  useEffect(() => {
    setPageTitle("Students & Admissions");
  }, [setPageTitle]);

  const prefillLeadId = params.get("prefill");
  const prefillLead = null; // Mock prefill logic
  useEffect(() => {
    if (prefillLeadId) setAddOpen(true);
  }, [prefillLeadId]);

  return (
    <div>
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="mb-4">
          <TabsTrigger value="admissions" className="gap-2">
            <span>Admissions</span>
            <span className="inline-flex items-center justify-center rounded-full bg-muted-foreground/15 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-foreground">
              {admissionsLoading && admissions.length === 0 ? "..." : admissionsCount}
            </span>
          </TabsTrigger>
          {user?.role !== "counsellor" && (
            <>
              <TabsTrigger value="students" className="gap-2">
                <span>Students</span>
                <span className="inline-flex items-center justify-center rounded-full bg-muted-foreground/15 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-foreground">
                  {studentsLoading && students.length === 0 ? "..." : studentsTotalCount}
                </span>
              </TabsTrigger>
              <TabsTrigger value="branches">Branch</TabsTrigger>
            </>
          )}
        </TabsList>

        {user?.role !== "counsellor" && (
          <TabsContent value="branches" className="mt-0">
            <BranchesTab />
          </TabsContent>
        )}

        <TabsContent value="admissions" className="mt-0">
          <AdmissionsTab />
        </TabsContent>

        {user?.role !== "counsellor" && (
          <TabsContent value="students" className="mt-0">
            <StudentsTab />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
