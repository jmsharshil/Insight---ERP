import { Pencil, Search, Trash2, X } from "lucide-react";
import DataTable, { type DataTableColumn } from "@/components/common/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FeeTableSkeleton } from "@/components/common/Skeletons";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

interface BankAccountsTabProps {
  data: any[];
  loading: boolean;
  onEdit: (account: any) => void;
  onDelete: (account: any) => void;
  search?: string;
  onSearchChange?: (val: string) => void;
  availableFilter?: string;
  onAvailableFilterChange?: (val: string) => void;
  limitFilter?: string;
  onLimitFilterChange?: (val: string) => void;
  activeFilter?: string;
  onActiveFilterChange?: (val: string) => void;
  ordering?: string;
  onOrderingChange?: (val: string) => void;
  onResetFilters?: () => void;
}

function isAccountLimited(account: any): boolean {
  return typeof account?.has_limit === "boolean"
    ? account.has_limit
    : account?.max_payment_amount !== null && account?.max_payment_amount !== undefined;
}

export default function BankAccountsTab({
  data,
  loading,
  onEdit,
  onDelete,
  search = "",
  onSearchChange,
  availableFilter = "all",
  onAvailableFilterChange,
  limitFilter = "all",
  onLimitFilterChange,
  activeFilter = "all",
  onActiveFilterChange,
  ordering = "default",
  onOrderingChange,
  onResetFilters,
}: BankAccountsTabProps) {
  const hasFilters =
    Boolean(search.trim()) ||
    availableFilter !== "all" ||
    limitFilter !== "all" ||
    activeFilter !== "all" ||
    ordering !== "default";

  const list = Array.isArray(data) ? data : [];
  const limitedCount = list.filter(isAccountLimited).length;
  const unlimitedCount = list.length - limitedCount;
  const availableCount = list.filter(
    (a) => a.is_active !== false && a.is_available_for_credit !== false && !a.is_limit_reached
  ).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          {onSearchChange && (
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search name, bank, account no, IFSC..."
                className="pl-9 h-9 text-xs"
              />
            </div>
          )}

          {onAvailableFilterChange && (
            <Select value={availableFilter} onValueChange={onAvailableFilterChange}>
              <SelectTrigger className="w-[175px] h-9 text-xs">
                <SelectValue placeholder="Credit Availability" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Availability</SelectItem>
                <SelectItem value="true">Available for Credit</SelectItem>
                <SelectItem value="false">Full / Inactive</SelectItem>
              </SelectContent>
            </Select>
          )}

          {onLimitFilterChange && (
            <Select value={limitFilter} onValueChange={onLimitFilterChange}>
              <SelectTrigger className="w-[140px] h-9 text-xs">
                <SelectValue placeholder="Limit Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Limits</SelectItem>
                <SelectItem value="true">Limited</SelectItem>
                <SelectItem value="false">Unlimited</SelectItem>
              </SelectContent>
            </Select>
          )}

          {onActiveFilterChange && (
            <Select value={activeFilter} onValueChange={onActiveFilterChange}>
              <SelectTrigger className="w-[130px] h-9 text-xs">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="true">Active</SelectItem>
                <SelectItem value="false">Inactive</SelectItem>
              </SelectContent>
            </Select>
          )}

          {onOrderingChange && (
            <Select value={ordering} onValueChange={onOrderingChange}>
              <SelectTrigger className="w-[185px] h-9 text-xs">
                <SelectValue placeholder="Sort By" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="default">Default Order</SelectItem>
                <SelectItem value="-remaining_capacity">Remaining Cap (High-Low)</SelectItem>
                <SelectItem value="remaining_capacity">Remaining Cap (Low-High)</SelectItem>
                <SelectItem value="-credited_amount">Credited (High-Low)</SelectItem>
                <SelectItem value="name">Account Name (A-Z)</SelectItem>
                <SelectItem value="bank_name">Bank Name (A-Z)</SelectItem>
              </SelectContent>
            </Select>
          )}

          {hasFilters && onResetFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onResetFilters}
              className="h-9 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1"
            >
              <X className="w-3.5 h-3.5" /> Reset
            </Button>
          )}
        </div>

        {!loading && list.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
            <span className="px-2 py-0.5 rounded-md bg-muted/60 border border-border font-medium text-foreground">
              {list.length} {list.length === 1 ? "Account" : "Accounts"}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 font-medium">
              {availableCount} Available
            </span>
            {limitedCount > 0 && (
              <span className="px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-700 font-medium">
                {limitedCount} Limited
              </span>
            )}
            {unlimitedCount > 0 && (
              <span className="px-2 py-0.5 rounded-md bg-muted/50 border border-border font-medium">
                {unlimitedCount} Unlimited
              </span>
            )}
          </div>
        )}
      </div>

      {loading ? (
        <FeeTableSkeleton columns={7} rows={4} hasFilter={false} />
      ) : list.length === 0 ? (
        <div className="col-span-full py-12 text-center text-muted-foreground bg-muted/20 border border-dashed rounded-xl">
          {hasFilters
            ? "No bank accounts match the current filters."
            : 'No bank accounts configured. Click "Add Bank Account" to add one.'}
        </div>
      ) : (
        <BankAccountsTable data={list} onEdit={onEdit} onDelete={onDelete} />
      )}
    </div>
  );
}

function BankAccountsTable({
  data,
  onEdit,
  onDelete,
}: {
  data: any[];
  onEdit: (account: any) => void;
  onDelete: (account: any) => void;
}) {
  const cols: DataTableColumn<any>[] = [
    {
      key: "name",
      header: "Account & Bank",
      render: (r) => {
        const primaryName = r.name || r.bank_name || "—";
        const showBankSubtitle =
          Boolean(r.bank_name) &&
          r.bank_name.trim().toLowerCase() !== primaryName.trim().toLowerCase();
        return (
          <div className="space-y-0.5 max-w-[280px]">
            <div className="font-semibold text-foreground leading-snug">{primaryName}</div>
            {(showBankSubtitle || r.branch_name) && (
              <div className="text-[11px] text-muted-foreground flex flex-wrap gap-x-1.5">
                {showBankSubtitle && <span>{r.bank_name}</span>}
                {showBankSubtitle && r.branch_name && <span>•</span>}
                {r.branch_name && <span>{r.branch_name}</span>}
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: "account_number",
      header: "Account / Gateway IDs",
      className: "font-mono text-xs",
      render: (r) => {
        const ifsc = (r.ifsc_code || "").trim();
        const showIfsc = Boolean(ifsc) && ifsc.toUpperCase() !== "NA" && ifsc.toUpperCase() !== "N/A";
        const showSeparateRzp =
          Boolean(r.razorpay_account_id) &&
          r.razorpay_account_id !== r.account_number;
        const isRazorpayAccount =
          Boolean(r.razorpay_account_id) &&
          r.razorpay_account_id === r.account_number;

        return (
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5">
              <span className="text-foreground font-medium">{r.account_number}</span>
              {isRazorpayAccount && (
                <span className="font-sans text-[10px] px-1.5 py-0.2 rounded bg-sky-500/10 text-sky-700 border border-sky-500/20">
                  Razorpay
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-x-2.5 gap-y-0.5 text-[11px] text-muted-foreground">
              {showIfsc && <span className="uppercase">IFSC: {ifsc}</span>}
              {r.m_id && <span>MID: {r.m_id}</span>}
              {showSeparateRzp && <span>RZP: {r.razorpay_account_id}</span>}
            </div>
          </div>
        );
      },
    },
    {
      key: "max_payment_amount",
      header: "Limit",
      className: "font-mono text-xs whitespace-nowrap",
      render: (r) => {
        const limited = isAccountLimited(r);
        if (!limited || r.max_payment_amount === null || r.max_payment_amount === undefined) {
          return (
            <span className="font-sans px-2 py-0.5 rounded-full text-[10px] font-medium bg-muted text-muted-foreground border border-border">
              Unlimited
            </span>
          );
        }
        return (
          <span className="font-semibold text-foreground">
            {formatCurrency(Number(r.max_payment_amount))}
          </span>
        );
      },
    },
    {
      key: "credited_amount",
      header: "Credited",
      className: "font-mono text-xs font-medium text-foreground whitespace-nowrap",
      render: (r) => (
        <div className="space-y-0.5">
          <div>{formatCurrency(Number(r.credited_amount || 0))}</div>
          {r.total_credited_amount !== undefined &&
            r.total_credited_amount !== null &&
            Number(r.total_credited_amount) !== Number(r.credited_amount || 0) && (
              <div className="text-[10px] text-muted-foreground">
                Total: {formatCurrency(Number(r.total_credited_amount))}
              </div>
            )}
        </div>
      ),
    },
    {
      key: "remaining_capacity",
      header: "Remaining Cap",
      className: "font-mono text-xs font-semibold whitespace-nowrap",
      render: (r) => {
        const limited = isAccountLimited(r);
        if (!limited || r.remaining_capacity === null || r.remaining_capacity === undefined) {
          return <span className="font-sans text-muted-foreground font-normal">Unlimited</span>;
        }
        const maxAmt = Number(r.max_payment_amount || 0);
        const rem = Number(r.remaining_capacity);
        const pct = maxAmt > 0 ? Math.max(0, Math.min(100, (rem / maxAmt) * 100)) : 0;

        return (
          <div className="space-y-1 min-w-[110px]">
            <span className={rem > 0 && !r.is_limit_reached ? "text-emerald-700" : "text-red-600"}>
              {formatCurrency(rem)}
            </span>
            {maxAmt > 0 && (
              <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden">
                <div
                  className={cn(
                    "h-full rounded-full transition-all",
                    rem > 0 && !r.is_limit_reached ? "bg-emerald-500" : "bg-red-500"
                  )}
                  style={{ width: `${pct}%` }}
                />
              </div>
            )}
            {r.last_reset_at && (
              <div className="text-[10px] font-sans font-normal text-muted-foreground">
                Reset: {formatDate(r.last_reset_at)}
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      render: (r) => {
        const isActive = r.is_active !== false;
        const limitReached = Boolean(r.is_limit_reached);
        const available = r.is_available_for_credit !== false;
        return (
          <div className="flex flex-col gap-1 items-start">
            <span
              className={cn(
                "px-2 py-0.5 rounded-full text-[10px] font-medium border",
                isActive
                  ? "bg-green-500/10 text-green-600 border-green-500/20"
                  : "bg-muted text-muted-foreground border-muted-foreground/20"
              )}
            >
              {isActive ? "Active" : "Inactive"}
            </span>
            {limitReached ? (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium border bg-red-500/10 text-red-600 border-red-500/20">
                Limit Reached
              </span>
            ) : isActive && available ? (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium border bg-emerald-500/10 text-emerald-700 border-emerald-500/20">
                Available
              </span>
            ) : (
              isActive && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-medium border bg-amber-500/10 text-amber-700 border-amber-500/20">
                  Unavailable
                </span>
              )
            )}
          </div>
        );
      },
    },
    {
      key: "actions",
      header: "Actions",
      render: (r) => (
        <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
          <Button
            size="sm"
            variant="outline"
            className="h-8 gap-1"
            onClick={() => onEdit(r)}
          >
            <Pencil className="w-3 h-3" /> Edit
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-8 text-destructive hover:bg-destructive/10 gap-1"
            onClick={() => onDelete(r)}
          >
            <Trash2 className="w-3 h-3" /> Delete
          </Button>
        </div>
      ),
    },
  ];

  return <DataTable columns={cols} data={data} searchable={false} />;
}
