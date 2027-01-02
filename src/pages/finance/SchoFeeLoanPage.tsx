import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Landmark, Loader2, AlertCircle, GraduationCap, User } from "lucide-react";
import logo from "@/assets/logo.png";
import { THEME } from "@/config/theme";
import { API } from "@/service/api";
import { axiosRequest } from "@/service/axiosRequest";
import { financeService } from "@/service/financeService";
import { FinanceLoanFlow } from "@/components/finance/FinanceLoanFlow";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/useToast";
import { FieldError, errorInputClass } from "@/components/common/FieldError";
import { validateRequired } from "@/utils/formValidation";
import type {
  FinanceApplication,
  FinanceKYCData,
  FinanceOfferItem,
  SchoFeeCourse,
  SchoFeeMonthPlan,
} from "@/types/finance";

const T = {
  ...THEME.colors,
  headingFont: THEME.fontFamily.heading,
  bodyFont: THEME.fontFamily.body,
};

const normalizeGender = (val: unknown): "M" | "F" | "O" => {
  const g = String(val || "").trim().toLowerCase();
  if (g === "f" || g === "female") return "F";
  if (g === "o" || g === "other") return "O";
  return "M";
};

const extractKycFromApplication = (
  app: FinanceApplication | null,
  admData?: any
): Partial<FinanceKYCData> => {
  const studentInfo = app?.schofee_details?.studentInfo;
  const applicant = app?.schofee_details?.applicants?.[0];
  const fallbackName = `${admData?.father_name || ""} ${admData?.surname || ""}`.trim();

  return {
    ...(studentInfo?.gender ? { studentGender: normalizeGender(studentInfo.gender) } : {}),
    ...(applicant?.name || fallbackName
      ? { applicantName: String(applicant?.name || fallbackName).trim() }
      : {}),
    ...(applicant?.mobileNumber || admData?.phone_father
      ? { applicantPhone: String(applicant?.mobileNumber || admData?.phone_father || "") }
      : {}),
    ...(applicant?.emailAddress || admData?.email_parent
      ? { applicantEmail: String(applicant?.emailAddress || admData?.email_parent || "") }
      : {}),
    ...(applicant?.pan ? { applicantPan: String(applicant.pan).toUpperCase() } : {}),
    ...(applicant?.dateOfBirth ? { applicantDob: String(applicant.dateOfBirth).slice(0, 10) } : {}),
    ...(applicant?.gender ? { applicantGender: normalizeGender(applicant.gender) } : {}),
  };
};

const createInitialKYC = (admission?: any): FinanceKYCData => ({
  studentAadhaar: "",
  studentGender: "M",
  studentAadhaarFile: null,
  studentPhotoFile: null,
  applicantType: "parent",
  applicantName: admission
    ? `${admission.father_name || ""} ${admission.surname || ""}`.trim()
    : "",
  applicantEmail: admission?.email_parent || "",
  applicantPhone: admission?.phone_father || "",
  applicantDob: "",
  applicantGender: "M",
  applicantPan: "",
  applicantAadhaar: "",
  applicantPanFile: null,
  applicantAadhaarFile: null,
  applicantPhotoFile: null,
  includeCoApplicant: false,
  coApplicantName: "",
  coApplicantEmail: "",
  coApplicantPhone: "",
  coApplicantDob: "",
  coApplicantGender: "M",
  coApplicantPan: "",
  coApplicantAadhaar: "",
  coApplicantPanFile: null,
  coApplicantAadhaarFile: null,
  coApplicantPhotoFile: null,
});

export default function SchoFeeLoanPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();

  const admissionIdParam =
    searchParams.get("admissionId") || searchParams.get("id") || searchParams.get("admission_id") || "";
  const tenureParam = Number(searchParams.get("tenure") || 12) || 12;
  const advanceEmisParam = Number(searchParams.get("advanceEmis") || 0) || 0;
  const downPaymentParam = Number(searchParams.get("downPayment") || 0) || 0;
  const discountAmountParam = Number(searchParams.get("discountAmount") || 0) || 0;

  const [lookupInput, setLookupInput] = useState(admissionIdParam);
  const [lookupError, setLookupError] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(Boolean(admissionIdParam));
  const [loadError, setLoadError] = useState<string | null>(null);
  const [admission, setAdmission] = useState<any>(null);
  const [financeCourses, setFinanceCourses] = useState<SchoFeeCourse[]>([]);
  const [application, setApplication] = useState<FinanceApplication | null>(null);
  const [selectedOffer, setSelectedOffer] = useState<FinanceOfferItem | null>(null);
  const [kycData, setKycData] = useState<FinanceKYCData>(() => createInitialKYC());
  const [tenure, setTenure] = useState<number>(tenureParam);
  const [advanceEmis, setAdvanceEmis] = useState<number>(advanceEmisParam);
  const [downPayment, setDownPayment] = useState<number>(downPaymentParam);
  const [discountAmount, setDiscountAmount] = useState<number>(discountAmountParam);

  useEffect(() => {
    financeService
      .getCourses()
      .then((list) => setFinanceCourses(list))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!admissionIdParam) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const admRes = await axiosRequest({
          baseURL: import.meta.env.VITE_APP_BASE_URL,
          url: API.ADMISSIONS.GET(admissionIdParam),
          method: "GET",
        });
        const admData = admRes?.data?.data || admRes?.data || admRes;
        const admMonthPlans: SchoFeeMonthPlan[] = Array.isArray(admData?.schofee_month_plans)
          ? admData.schofee_month_plans
          : [];
        const embeddedApp: FinanceApplication | null = admData?.finance_application || null;

        if (!cancelled) {
          setAdmission(admData);
          if (embeddedApp) {
            setApplication(embeddedApp);
          }
          if (embeddedApp?.number_of_emis) {
            setTenure(Number(embeddedApp.number_of_emis));
          } else if (
            admMonthPlans.length > 0 &&
            !searchParams.get("tenure") &&
            !admMonthPlans.some((p) => Number(p.months) === Number(tenureParam))
          ) {
            setTenure(Number(admMonthPlans[0].months));
          }
          setKycData((prev) => ({
            ...prev,
            ...extractKycFromApplication(embeddedApp, admData),
          }));
        }

        const lookupPk = admData?.admission_code || admData?.id || admData?.admission_id || admissionIdParam;
        const app = await financeService.getApplication(lookupPk).catch(() => embeddedApp);
        if (!cancelled && app) {
          setApplication(app);
          if (app.number_of_emis) setTenure(Number(app.number_of_emis));
          setKycData((prev) => ({
            ...prev,
            ...extractKycFromApplication(app, admData),
          }));
        }
      } catch (err: any) {
        if (!cancelled) {
          setLoadError(
            err?.response?.data?.message ||
              err?.message ||
              `Failed to load Admission #${admissionIdParam}`
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [admissionIdParam]);

  const resolvedAdmissionId = String(
    admission?.admission_id || admission?.id || admissionIdParam || ""
  );

  const schofeeMonthPlans: SchoFeeMonthPlan[] = Array.isArray(admission?.schofee_month_plans)
    ? admission.schofee_month_plans
    : [];

  const matchedFinanceCourse = financeCourses.find(
    (c) =>
      c.is_active &&
      c.local_course_slug?.toLowerCase() === String(admission?.course || "").toLowerCase()
  ) || financeCourses[0] || null;

  const activeMonthPlans = schofeeMonthPlans
    .filter((p) => p && Number(p.months) > 0 && p.is_active !== false)
    .sort((a, b) => Number(a.months) - Number(b.months));

  const effectiveTenure = Number(
    application?.number_of_emis ||
      (activeMonthPlans.length > 0 && !activeMonthPlans.some((p) => Number(p.months) === Number(tenure))
        ? activeMonthPlans[0].months
        : tenure) ||
      activeMonthPlans[0]?.months ||
      12
  );
  const matchedMonthPlan =
    application?.matched_month_plan ||
    schofeeMonthPlans.find((p) => Number(p.months) === effectiveTenure) ||
    null;

  const totalCourseFees = Number(
    matchedMonthPlan?.schofee_total_amount ??
      admission?.total_fees ??
      matchedFinanceCourse?.schofee_course_fees ??
      0
  );

  const effectiveAdvanceEmis = Number(application?.number_of_advance_emi ?? advanceEmis ?? 0);
  const effectiveDownPayment = Number(application?.downpayment_amount ?? downPayment ?? 0);
  const effectiveDiscountAmount = Number(application?.discount_amount ?? discountAmount ?? 0);

  const handleLoadManualId = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = lookupInput.trim();
    const err = validateRequired(cleaned, "Admission ID");
    if (err) {
      setLookupError(err);
      toast.error(err);
      return;
    }
    setLookupError(undefined);
    setSearchParams({
      admissionId: cleaned,
      tenure: String(tenureParam),
      advanceEmis: String(advanceEmisParam),
      downPayment: String(downPaymentParam),
    });
  };

  return (
    <div
      className="min-h-screen py-6 sm:py-10 px-4 sm:px-6"
      style={{ background: T.surface, fontFamily: T.bodyFont }}
    >
      <div className="max-w-4xl mx-auto space-y-6">
        {/* ── Top Branded Header ── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card border border-border rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-center gap-3.5">
            <img src={logo} alt="Insight Institute" className="h-10 sm:h-12 w-auto object-contain" />
            <div>
              <div className="flex items-center gap-2">
                <h1
                  className="text-lg sm:text-xl font-bold"
                  style={{ color: T.black, fontFamily: T.headingFont }}
                >
                  SchoFee Education Loan
                </h1>
              </div>
              <p className="text-xs text-muted-foreground">
                Complete KYC, OTP verification, credit &amp; bank assessment, and NBFC offer submission.
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              navigate(
                resolvedAdmissionId
                  ? `/insight/student/admission-form?id=${resolvedAdmissionId}`
                  : "/insight/student/admission-form"
              )
            }
            className="gap-1.5 shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Admission Form
          </Button>
        </div>

        {/* ── Missing Admission ID Lookup ── */}
        {!admissionIdParam ? (
          <form
            onSubmit={handleLoadManualId}
            className="rounded-2xl border border-border bg-card p-6 space-y-4 max-w-lg mx-auto"
          >
            <div className="flex items-center gap-2.5">
              <Landmark className="w-5 h-5 text-indigo-600" />
              <h2 className="font-bold text-base">Resume SchoFee Loan Application</h2>
            </div>
            <p className="text-xs text-muted-foreground">
              Enter your Admission ID to start or continue your SchoFee education loan process.
            </p>
            <div className="space-y-1.5">
              <div className="flex gap-2">
                <Input
                  value={lookupInput}
                  maxLength={50}
                  onChange={(e) => {
                    setLookupInput(e.target.value);
                    if (lookupError) setLookupError(undefined);
                  }}
                  placeholder="e.g. 14 or IIPS-000014"
                  className={errorInputClass(Boolean(lookupError), "h-10 font-mono")}
                />
                <Button type="submit" className="bg-primary text-black hover:bg-primary/90 font-semibold">
                  Load Application
                </Button>
              </div>
              <FieldError message={lookupError} />
            </div>
          </form>
        ) : loading ? (
          <div className="rounded-2xl border border-border bg-card p-12 flex flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
            <span>Loading admission &amp; SchoFee loan details...</span>
          </div>
        ) : loadError ? (
          <div className="rounded-2xl border border-destructive/40 bg-destructive/5 p-6 space-y-3 text-sm">
            <div className="flex items-center gap-2 font-semibold text-destructive">
              <AlertCircle className="w-5 h-5" />
              <span>Unable to load Admission</span>
            </div>
            <p className="text-xs text-muted-foreground">{loadError}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => navigate("/insight/student/admission-form")}
            >
              Return to Admission Form
            </Button>
          </div>
        ) : (
          <>
            {/* ── Student & Course Summary Strip ── */}
            {admission && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl border border-border bg-card p-4 text-xs">
                <div className="flex items-center gap-2.5">
                  <User className="w-4 h-4 text-primary shrink-0" />
                  <div className="min-w-0">
                    <span className="text-muted-foreground block">Student</span>
                    <span className="font-semibold text-foreground truncate block">
                      {`${admission.first_name || ""} ${admission.surname || ""}`.trim() || "—"}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <GraduationCap className="w-4 h-4 text-primary shrink-0" />
                  <div className="min-w-0">
                    <span className="text-muted-foreground block">Course &amp; Admission</span>
                    <span className="font-semibold text-foreground uppercase truncate block">
                      {admission.course?.replace(/_/g, " ") || "—"} • #{resolvedAdmissionId}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <Landmark className="w-4 h-4 text-indigo-600 shrink-0" />
                  <div>
                    <span className="text-muted-foreground block">Configured EMI Plan</span>
                    <span className="font-semibold text-foreground">
                      {effectiveTenure} Months • Down Payment ₹{effectiveDownPayment.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* ── Full SchoFee Education Loan Flow (Steps 2–11) ── */}
            <FinanceLoanFlow
              admissionId={resolvedAdmissionId}
              formData={admission || {}}
              tenureMonths={effectiveTenure}
              advanceEmis={effectiveAdvanceEmis}
              downPayment={effectiveDownPayment}
              discountAmount={effectiveDiscountAmount}
              onTenureChange={setTenure}
              onAdvanceEmisChange={setAdvanceEmis}
              onDownPaymentChange={setDownPayment}
              onDiscountAmountChange={setDiscountAmount}
              totalCourseFees={totalCourseFees}
              maxTenureMonths={matchedFinanceCourse?.max_emi_months || 24}
              schofeeMonthPlans={schofeeMonthPlans}
              existingDocs={{
                doc_id_card: admission?.doc_id_card || null,
                doc_pan_card: admission?.doc_pan_card || null,
              }}
              kycData={kycData}
              onKycChange={(upd) => setKycData((prev) => ({ ...prev, ...upd }))}
              application={application}
              onApplicationChange={setApplication}
              onBackToCourse={() =>
                navigate(`/insight/student/admission-form?id=${resolvedAdmissionId}`)
              }
              onEnrolled={(_sub, app) => {
                if (app) {
                  setApplication({
                    ...app,
                    status: "ENROLLED",
                    resume_step: "COMPLETED",
                    is_completed: true,
                    next_action: undefined,
                  });
                }
              }}
              onNextDocuments={() =>
                navigate(`/insight/student/admission-form?id=${resolvedAdmissionId}&step=4`)
              }
              selectedOffer={selectedOffer}
              onSelectedOfferChange={setSelectedOffer}
            />
          </>
        )}
      </div>
    </div>
  );
}
