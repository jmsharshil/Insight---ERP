import React, { useMemo } from "react";
import { AlertCircle, Info } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import type { FeesStructure } from "@/redux/slices/feesSlice";
import type { SchoFeeMonthPlan } from "@/types/finance";
import type { AdmissionFeeBreakdown, LeadScholarship } from "@/types/crm";

interface AdmissionFeeBreakdownSheetProps {
  matchedFee: FeesStructure;
  feeStructuresList: FeesStructure[];
  feeCandidates: FeesStructure[];
  course: string;
  groupModule: string;
  qualification: string;
  category: string;
  paymentType: string;
  paymentMode: string;
  icsiFeesPayment: string;
  isCombo: boolean;
  detectedModuleCount: number;
  instituteFee: number;
  regFee: number;
  examFeeTotal: number;
  monthPlans: SchoFeeMonthPlan[];
  tokenTermsNote: string | null;
  scholarship?: LeadScholarship | null;
  feeBreakdown?: AdmissionFeeBreakdown | null;
  getInstituteFee: (fee: FeesStructure | null, course: string, groupModule: string) => number;
  applyConcession: (amount: number) => number;
}

const getFirstPositive = (
  primary: FeesStructure | null | undefined,
  candidates: FeesStructure[],
  field: keyof FeesStructure
): number => {
  const pv = Number(primary?.[field] || 0);
  if (pv > 0) return pv;
  const fallback = candidates.find((c) => Number(c[field] || 0) > 0);
  return Number(fallback?.[field] || 0);
};

/**
 * Displays only the applicable payable fees with separate ICSI and Insight Institute
 * headers, grand total rows for both, and the after-24-hours & 15-day finance notices.
 */
export const AdmissionFeeBreakdownSheet: React.FC<AdmissionFeeBreakdownSheetProps> = ({
  matchedFee,
  feeStructuresList,
  feeCandidates,
  course,
  groupModule,
  qualification,
  category,
  paymentType,
  paymentMode,
  icsiFeesPayment,
  isCombo,
  detectedModuleCount,
  instituteFee,
  regFee,
  examFeeTotal,
  monthPlans,
  tokenTermsNote,
  scholarship,
  feeBreakdown,
  getInstituteFee,
  applyConcession,
}) => {
  const isScSt = category === "sc_st";
  const isFinance = paymentType === "finance";
  const isToken = paymentType === "token";
  const isFull = paymentType === "full_payment";
  const payIcsiThroughInstitute = !isFinance && icsiFeesPayment === "pay_through_institute";

  const scholarshipStatus = feeBreakdown?.scholarship_status ?? scholarship?.status ?? null;
  const isScholarshipApproved = scholarshipStatus === "approved";
  const isScholarshipPending = scholarshipStatus === "pending";
  const requestedScholarshipAmount = Number(
    feeBreakdown?.requested_scholarship_amount ?? scholarship?.total_scholarship_amount ?? 0
  );
  const approvedScholarshipAmount = isScholarshipApproved
    ? Number(feeBreakdown?.scholarship_amount ?? scholarship?.applied_scholarship_amount ?? scholarship?.total_scholarship_amount ?? 0)
    : 0;
  const scholarshipItems =
    (Array.isArray(feeBreakdown?.scholarship_items) && feeBreakdown.scholarship_items.length > 0
      ? feeBreakdown.scholarship_items
      : Array.isArray(scholarship?.items)
        ? scholarship.items
        : []);
  const scholarshipRefName =
    feeBreakdown?.student_reference_name || scholarship?.student_reference_name || null;

  const standaloneStructures = useMemo(() => {
    const activeNonCombo = feeStructuresList.filter(
      (fs) => fs.is_active !== false && !fs.is_combo && !/combo/i.test(fs.name || "")
    );
    const findByLevel = (keyword: string) =>
      activeNonCombo.find((fs) => {
        const lvl = (fs.level_name || "").toLowerCase();
        const crs = (fs.course_name || "").toLowerCase();
        return lvl.includes(keyword) || crs.includes(keyword);
      }) || null;

    return {
      cseet: findByLevel("cseet"),
      executive: findByLevel("executive"),
    };
  }, [feeStructuresList]);

  const tokenAmt = Number(matchedFee.token_amount || 0);
  const configuredAfter24hFee = Number(matchedFee.after_24_hours_till_15_days_amount || 0);
  const after24hBase = configuredAfter24hFee > 0 ? configuredAfter24hFee : instituteFee;
  const insightBaseForPayment = isToken ? after24hBase : instituteFee;
  const netInsightFee = Math.max(0, insightBaseForPayment - approvedScholarshipAmount);
  const effectiveTokenAmt = Math.min(tokenAmt, netInsightFee);
  const balanceAfterToken = Math.max(0, netInsightFee - effectiveTokenAmt);

  const paymentModeNote =
    paymentMode === "cash"
      ? "Cash payment at branch office"
      : paymentMode === "cheque"
        ? "Cheque payment at branch office"
        : paymentMode === "online"
          ? "Via Razorpay link sent to Email & WhatsApp"
          : "Select Cash, Cheque, or Online Payment";

  // Applicable ICSI Fee rows only
  const icsiRows = useMemo(() => {
    if (isCombo) {
      const cseetRef = standaloneStructures.cseet || matchedFee;
      const cseetReg = applyConcession(getFirstPositive(cseetRef, feeCandidates, "icsi_registration_fees"));
      const cseetExam = applyConcession(getFirstPositive(cseetRef, feeCandidates, "icsi_exam_fees"));
      const execRef = standaloneStructures.executive || matchedFee;
      const execViaCseet = applyConcession(
        getFirstPositive(execRef, feeCandidates, "icsi_registration_fees_via_cseet")
      );
      const rows: Array<{ label: string; sublabel?: string; amount: number }> = [];
      if (cseetReg > 0) {
        rows.push({ label: "CSEET Registration Fee", amount: cseetReg });
      }
      if (cseetExam > 0) {
        rows.push({ label: "CSEET Examination Fee", amount: cseetExam });
      }
      if (execViaCseet > 0) {
        rows.push({ label: "CS Executive Registration Fee (Via CSEET)", amount: execViaCseet });
      }
      return rows;
    }

    if (course === "cseet") {
      const rawReg = applyConcession(getFirstPositive(matchedFee, feeCandidates, "icsi_registration_fees"));
      const rawExam = applyConcession(getFirstPositive(matchedFee, feeCandidates, "icsi_exam_fees"));
      const rows: Array<{ label: string; sublabel?: string; amount: number }> = [];
      if (rawReg > 0) rows.push({ label: "ICSI Registration Fee", amount: rawReg });
      if (rawExam > 0) rows.push({ label: "ICSI Examination Fee", amount: rawExam });
      return rows;
    }

    const rows: Array<{ label: string; sublabel?: string; amount: number }> = [];
    if (regFee > 0) {
      const regLabel =
        course === "cs_executive"
          ? qualification === "cseet_pass"
            ? "ICSI Registration Fee (Via CSEET)"
            : "ICSI Registration Fee (Direct / Graduate)"
          : "ICSI Registration Fee";
      rows.push({ label: regLabel, amount: regFee });
    }
    if (examFeeTotal > 0) {
      rows.push({
        label: "ICSI Examination Fee",
        sublabel:
          groupModule === "both" || groupModule === "all"
            ? `(${detectedModuleCount} Modules)`
            : undefined,
        amount: examFeeTotal,
      });
    }
    return rows;
  }, [
    isCombo,
    standaloneStructures,
    matchedFee,
    feeCandidates,
    applyConcession,
    course,
    qualification,
    groupModule,
    detectedModuleCount,
    regFee,
    examFeeTotal,
  ]);

  const icsiGrandTotal = useMemo(
    () => icsiRows.reduce((sum, row) => sum + Number(row.amount || 0), 0),
    [icsiRows]
  );

  const comboIndividualFees = useMemo(() => {
    if (!isCombo) return null;
    const cseetFee = standaloneStructures.cseet
      ? getInstituteFee(standaloneStructures.cseet, "cseet", "full")
      : 0;
    const execFee = standaloneStructures.executive
      ? getInstituteFee(standaloneStructures.executive, "cs_executive", "both")
      : 0;
    if (cseetFee > 0 && execFee > 0) {
      return { cseetFee, execFee, total: cseetFee + execFee };
    }
    return null;
  }, [isCombo, standaloneStructures, getInstituteFee]);

  const singleFinancePlan = monthPlans.length === 1 ? monthPlans[0] : null;
  const insightGrandTotal = isFinance
    ? singleFinancePlan
      ? Number(singleFinancePlan.schofee_total_amount || 0)
      : netInsightFee
    : netInsightFee;

  const combinedTotal =
    !isFinance && payIcsiThroughInstitute ? netInsightFee + icsiGrandTotal : netInsightFee;
  const payableNowAmount = isToken ? effectiveTokenAmt : isFull ? combinedTotal : 0;

  const courseHeading = isCombo
    ? "CS CSEET + EXECUTIVE"
    : (matchedFee.level_name || course.replace(/_/g, " ")).toUpperCase();

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
        <div>
          <h3 className="font-heading font-extrabold text-base sm:text-lg tracking-wide text-foreground uppercase underline decoration-2 underline-offset-4 decoration-primary">
            {courseHeading}
          </h3>
          <p className="text-[11px] text-muted-foreground mt-1">
            Showing payable fees for{" "}
            <strong className="text-foreground">
              {isFull ? "Full Payment" : isToken ? "Token Payment" : "Installment / Finance"}
            </strong>
            {matchedFee.name ? ` • ${matchedFee.name}` : ""}
          </p>
        </div>
      </div>

      {/* ── Table 1: ICSI FEES ── */}
      {icsiRows.length > 0 && (
        <div className="rounded-lg border border-neutral-300 dark:border-border overflow-hidden bg-card">
          <table className="w-full text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="bg-slate-100 dark:bg-slate-800/70 border-b border-neutral-300 dark:border-border text-foreground">
                <th className="py-2.5 px-3 sm:px-4 text-left font-bold uppercase tracking-wide">
                  <div className="flex flex-wrap items-center gap-2">
                    <span>ICSI Fees</span>
                    {!isFinance && (
                      <span
                        className={
                          payIcsiThroughInstitute
                            ? "text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 normal-case"
                            : "text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 normal-case"
                        }
                      >
                        {payIcsiThroughInstitute ? "Via Insight Institute" : "Payable directly to ICSI"}
                      </span>
                    )}
                    {isScSt && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 normal-case">
                        SC/ST 50% ICSI Concession
                      </span>
                    )}
                  </div>
                </th>
                <th className="py-2.5 px-3 sm:px-4 text-right font-bold uppercase tracking-wide border-l border-neutral-300 dark:border-border w-32 sm:w-40">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 dark:divide-border">
              {icsiRows.map((row, idx) => (
                <tr key={idx}>
                  <td className="py-2.5 px-3 sm:px-4 text-foreground font-medium">
                    <span>{row.label}</span>
                    {row.sublabel && (
                      <span className="block sm:inline sm:ml-1.5 text-[11px] text-muted-foreground font-normal">
                        {row.sublabel}
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 sm:px-4 text-right font-semibold tabular-nums border-l border-neutral-300 dark:border-border">
                    {formatCurrency(row.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-slate-100/90 dark:bg-slate-800/60 border-t-2 border-neutral-300 dark:border-border">
                <td className="py-2.5 px-3 sm:px-4 font-bold uppercase tracking-wide text-foreground">
                  ICSI Grand Total
                </td>
                <td className="py-2.5 px-3 sm:px-4 text-right font-extrabold tabular-nums text-foreground border-l border-neutral-300 dark:border-border text-sm sm:text-base">
                  {formatCurrency(icsiGrandTotal)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {/* ── Table 2: INSIGHT INSTITUTE FEES ── */}
      <div className="rounded-lg border border-neutral-300 dark:border-border overflow-hidden bg-card">
        <table className="w-full text-xs sm:text-sm border-collapse">
          <thead>
            <tr className="bg-neutral-800 text-white">
              <th className="py-2.5 px-3 sm:px-4 text-left font-bold uppercase tracking-wide">
                Insight Institute Fees
              </th>
              <th className="py-2.5 px-3 sm:px-4 text-right font-bold uppercase tracking-wide border-l border-neutral-600 w-32 sm:w-40">
                Amount
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200 dark:divide-border">
            {isCombo && comboIndividualFees && (
              <>
                <tr className="text-muted-foreground">
                  <td className="py-2 px-3 sm:px-4 text-xs">
                    CSEET + CS Executive Individual Total ({formatCurrency(comboIndividualFees.cseetFee)} +{" "}
                    {formatCurrency(comboIndividualFees.execFee)})
                  </td>
                  <td className="py-2 px-3 sm:px-4 text-right text-xs line-through tabular-nums border-l border-neutral-300 dark:border-border">
                    {formatCurrency(comboIndividualFees.total)}
                  </td>
                </tr>
              </>
            )}

            {isFull && (
              <>
                <tr className="bg-amber-50/60 dark:bg-amber-950/25">
                  <td className="py-3 px-3 sm:px-4">
                    <span className="font-semibold text-foreground">
                      {isCombo ? "Combo Course Fee (Full Payment)" : "Course Fee (Full Payment)"}
                    </span>
                    <span className="text-[11px] text-muted-foreground block mt-0.5">
                      {paymentModeNote}
                    </span>
                  </td>
                  <td className="py-3 px-3 sm:px-4 text-right font-semibold tabular-nums border-l border-neutral-300 dark:border-border">
                    {formatCurrency(instituteFee)}
                  </td>
                </tr>
                {payIcsiThroughInstitute && icsiGrandTotal > 0 && (
                  <tr>
                    <td className="py-2.5 px-3 sm:px-4 font-medium text-foreground">
                      ICSI Fees (Paid Through Institute)
                    </td>
                    <td className="py-2.5 px-3 sm:px-4 text-right font-semibold tabular-nums border-l border-neutral-300 dark:border-border">
                      {formatCurrency(icsiGrandTotal)}
                    </td>
                  </tr>
                )}
              </>
            )}

            {isToken && (
              <>
                <tr>
                  <td className="py-2.5 px-3 sm:px-4">
                    <span className="font-semibold text-foreground">
                      {configuredAfter24hFee > 0
                        ? "Course Fee (After 24 Hours Till 15 Days)"
                        : isCombo
                          ? "Combo Course Fee"
                          : "Course Fee"}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 sm:px-4 text-right font-semibold tabular-nums border-l border-neutral-300 dark:border-border">
                    {formatCurrency(after24hBase)}
                  </td>
                </tr>
                <tr className="bg-amber-50/80 dark:bg-amber-950/35">
                  <td className="py-2.5 px-3 sm:px-4">
                    <span className="font-bold text-amber-950 dark:text-amber-100">
                      Token Amount (Payable Now)
                    </span>
                    <span className="text-[11px] text-amber-800/90 dark:text-amber-300/80 block mt-0.5">
                      {paymentModeNote}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 sm:px-4 text-right font-extrabold tabular-nums text-amber-900 dark:text-amber-200 border-l border-neutral-300 dark:border-border">
                    {formatCurrency(effectiveTokenAmt)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 sm:px-4">
                    <span className="font-medium text-foreground">Remaining Balance</span>
                    <span className="text-[11px] text-muted-foreground block mt-0.5">
                      Payable within 15 days
                    </span>
                  </td>
                  <td className="py-2.5 px-3 sm:px-4 text-right font-semibold tabular-nums border-l border-neutral-300 dark:border-border">
                    {formatCurrency(balanceAfterToken)}
                  </td>
                </tr>
              </>
            )}

            {isFinance && (
              <>
                <tr>
                  <td className="py-2.5 px-3 sm:px-4 font-medium text-foreground">
                    {isCombo ? "Base Combo Institute Fee" : "Base Institute Fee"}
                  </td>
                  <td className="py-2.5 px-3 sm:px-4 text-right font-semibold tabular-nums border-l border-neutral-300 dark:border-border">
                    {formatCurrency(instituteFee)}
                  </td>
                </tr>
                <tr>
                  <td className="p-0" colSpan={2}>
                    <div className="px-3 sm:px-4 py-2 bg-indigo-50/70 dark:bg-indigo-950/30 border-b border-indigo-200/70 text-[11px] font-bold uppercase tracking-wide text-indigo-900 dark:text-indigo-200">
                      SchoFee Installment Options (Includes ICSI Fees & Processing)
                    </div>
                    {monthPlans.length > 0 ? (
                      <table className="w-full text-xs sm:text-sm border-collapse">
                        <thead>
                          <tr className="border-b border-neutral-200 dark:border-border bg-muted/40 text-muted-foreground text-[11px]">
                            <th className="py-1.5 px-3 sm:px-4 text-left font-semibold uppercase">
                              No. of Months
                            </th>
                            <th className="py-1.5 px-3 sm:px-4 text-left font-semibold uppercase border-l border-neutral-200 dark:border-border">
                              Monthly Instalment
                            </th>
                            <th className="py-1.5 px-3 sm:px-4 text-right font-semibold uppercase border-l border-neutral-300 dark:border-border w-32 sm:w-40">
                              Total
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-200/70 dark:divide-border">
                          {monthPlans.map((plan) => (
                            <tr key={`${plan.months}-${plan.name || plan.id}`}>
                              <td className="py-2 px-3 sm:px-4 font-semibold text-foreground">
                                {plan.months} Months
                              </td>
                              <td className="py-2 px-3 sm:px-4 font-bold tabular-nums text-indigo-700 dark:text-indigo-300 border-l border-neutral-200 dark:border-border">
                                {formatCurrency(Number(plan.schofee_per_installment_amount || 0))}/mo
                              </td>
                              <td className="py-2 px-3 sm:px-4 text-right font-bold tabular-nums text-foreground border-l border-neutral-300 dark:border-border">
                                {formatCurrency(Number(plan.schofee_total_amount || 0))}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : (
                      <div className="px-3 sm:px-4 py-2.5 text-xs text-muted-foreground">
                        No month-wise installment plans configured for this structure.
                      </div>
                    )}
                  </td>
                </tr>
              </>
            )}

            {isScholarshipApproved && approvedScholarshipAmount > 0 && (
              <tr className="bg-emerald-50/80 dark:bg-emerald-950/30">
                <td className="py-2.5 px-3 sm:px-4">
                  <span className="font-semibold text-emerald-900 dark:text-emerald-200">
                    Less: Approved Scholarship
                  </span>
                  {scholarshipItems.length > 0 ? (
                    <div className="text-[11px] text-emerald-800/90 dark:text-emerald-300 mt-0.5 space-y-0.5">
                      {scholarshipItems.map((it, idx) => (
                        <div key={idx}>
                          {it.criteria_display || it.criteria}
                          {it.student_reference_name ? ` — ${it.student_reference_name}` : ""}:{" "}
                          {formatCurrency(Number(it.amount || 0))}
                        </div>
                      ))}
                    </div>
                  ) : scholarshipRefName ? (
                    <span className="text-[11px] text-emerald-800/90 block mt-0.5">
                      Ref: {scholarshipRefName}
                    </span>
                  ) : null}
                </td>
                <td className="py-2.5 px-3 sm:px-4 text-right font-bold tabular-nums text-emerald-700 dark:text-emerald-300 border-l border-neutral-300 dark:border-border">
                  - {formatCurrency(approvedScholarshipAmount)}
                </td>
              </tr>
            )}
          </tbody>
          <tfoot>
            <tr className="bg-muted/70 border-t-2 border-neutral-300 dark:border-border">
              <td className="py-2.5 px-3 sm:px-4 font-bold uppercase tracking-wide text-foreground">
                {payIcsiThroughInstitute && !isFinance
                  ? "Grand Total Payable (Insight + ICSI)"
                  : isFinance && !singleFinancePlan && monthPlans.length > 1
                    ? "Insight Institute Base Total"
                    : "Insight Institute Grand Total"}
              </td>
              <td className="py-2.5 px-3 sm:px-4 text-right font-extrabold tabular-nums text-foreground border-l border-neutral-300 dark:border-border text-sm sm:text-base">
                {formatCurrency(
                  payIcsiThroughInstitute && !isFinance ? combinedTotal : insightGrandTotal
                )}
              </td>
            </tr>
            {isToken && payableNowAmount > 0 && (
              <tr className="bg-amber-100/80 dark:bg-amber-950/50 border-t border-amber-300 dark:border-amber-800">
                <td className="py-2 px-3 sm:px-4 font-bold text-amber-950 dark:text-amber-100">
                  Payable Now (Token)
                </td>
                <td className="py-2 px-3 sm:px-4 text-right font-extrabold tabular-nums text-amber-950 dark:text-amber-100 border-l border-amber-300 dark:border-amber-800 text-sm sm:text-base">
                  {formatCurrency(payableNowAmount)}
                </td>
              </tr>
            )}
          </tfoot>
        </table>
      </div>

      {/* Pending Scholarship Notice */}
      {isScholarshipPending && requestedScholarshipAmount > 0 && (
        <div className="flex items-start gap-2 rounded-lg bg-amber-50/80 dark:bg-amber-950/30 border border-amber-300/70 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
          <Info className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
          <span>
            A scholarship request of <strong>{formatCurrency(requestedScholarshipAmount)}</strong> is{" "}
            <strong>Pending Super Admin Approval</strong>. It has not been deducted from the payable
            fees yet and will be applied automatically once approved.
          </span>
        </div>
      )}

      {/* ── After 24 Hours Fee Note + 15-Day Finance Notice ── */}
      {(isToken || (isFull && configuredAfter24hFee > 0)) && (
        <div className="rounded-xl border border-amber-400 bg-amber-50 dark:bg-amber-950/40 p-3.5 space-y-2">
          <div className="flex items-center gap-2 font-semibold text-amber-900 dark:text-amber-200 text-xs sm:text-sm">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>After 24 Hours Fee &amp; 15-Day Finance Notice</span>
          </div>
          {configuredAfter24hFee > 0 && (
            <p className="text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
              • <strong>After 24 Hours (Till 15 Days):</strong> Fees will be{" "}
              <strong>{formatCurrency(configuredAfter24hFee)}</strong>
              {configuredAfter24hFee > instituteFee ? (
                <>
                  {" "}
                  (instead of {formatCurrency(instituteFee)} for full payment within 24 hours).
                </>
              ) : (
                "."
              )}
            </p>
          )}
          <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
            • <strong>15-Day Policy:</strong>{" "}
            {isToken ? (
              tokenTermsNote || (
                <>
                  In 15 days you have to pay the remaining fees (
                  <strong>{formatCurrency(balanceAfterToken)}</strong>), otherwise it will be
                  considered as Installment/Finance.
                </>
              )
            ) : (
              <>
                If payment is not completed within 15 days, it will be considered as
                Installment/Finance.
              </>
            )}
          </p>
        </div>
      )}

      {isFinance && (
        <div className="flex items-start gap-2 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/60 px-3 py-2 text-xs text-indigo-900 dark:text-indigo-200">
          <Info className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
          <span>
            You will select your preferred installment month option in Step 2 (Loan Application) of
            the SchoFee form.
          </span>
        </div>
      )}

      {!isFinance && icsiFeesPayment === "pay_yourself" && icsiRows.length > 0 && (
        <div className="flex items-start gap-2 rounded-lg bg-amber-50/60 dark:bg-amber-950/20 border border-amber-300/60 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
          <Info className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
          <span>
            ICSI fees listed above (<strong>{formatCurrency(icsiGrandTotal)}</strong>) are payable
            directly to ICSI by you and are not included in the Insight Institute payable total.
          </span>
        </div>
      )}

      {qualification === "cseet_pass" && !isCombo && course === "cs_executive" && icsiRows.length === 0 && (
        <p className="text-[11px] text-muted-foreground">
          Contact branch office for ICSI registration details.
        </p>
      )}
    </div>
  );
};
