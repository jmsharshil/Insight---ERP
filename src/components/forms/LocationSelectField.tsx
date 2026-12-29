import React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FieldError, errorInputClass } from "@/components/common/FieldError";
import { THEME } from "@/config/theme";

const MANUAL_ENTRY_VALUE = "__MANUAL__";

export interface LocationOption {
  id?: number | string;
  iso2?: string;
  value: string;
  name: string;
}

interface LocationSelectFieldProps {
  label: string;
  required?: boolean;
  value: string;
  options: LocationOption[];
  loading?: boolean;
  disabled?: boolean;
  locked?: boolean;
  isManual: boolean;
  onManualChange: (manual: boolean) => void;
  onChange: (value: string) => void;
  error?: string;
  placeholder: string;
  loadingPlaceholder?: string;
  manualPlaceholder: string;
  allowManualFallbackWhenEmpty?: boolean;
  maxLength?: number;
}

/**
 * Location selector (State/City) backed by dropdown options with an inline toggle
 * to switch to manual text entry when a value is not listed or options are empty.
 */
export const LocationSelectField: React.FC<LocationSelectFieldProps> = ({
  label,
  required = true,
  value,
  options,
  loading = false,
  disabled = false,
  locked = false,
  isManual,
  onManualChange,
  onChange,
  error,
  placeholder,
  loadingPlaceholder = "Loading...",
  manualPlaceholder,
  allowManualFallbackWhenEmpty = true,
  maxLength = 100,
}) => {
  const isFallbackManual =
    allowManualFallbackWhenEmpty && !disabled && !loading && options.length === 0;
  const showManualInput = isManual || isFallbackManual;
  const normalizedValue = value.trim().toUpperCase();
  const hasValueInOptions =
    Boolean(normalizedValue) && options.some((opt) => opt.value === normalizedValue);

  const handleEnterManual = () => {
    if (locked || disabled) return;
    onManualChange(true);
    if (value && hasValueInOptions) {
      onChange("");
    }
  };

  const handleSelectFromList = () => {
    if (locked || options.length === 0) return;
    onManualChange(false);
    if (value && !hasValueInOptions) {
      onChange("");
    }
  };

  const handleSelectChange = (selected: string) => {
    if (selected === MANUAL_ENTRY_VALUE) {
      handleEnterManual();
      return;
    }
    onManualChange(false);
    onChange(selected);
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label
          className="text-xs sm:text-sm font-medium"
          style={{ color: THEME.colors.text }}
        >
          {label} {required && <span style={{ color: THEME.colors.error }}>*</span>}
        </Label>
        {!locked && !disabled && (
          showManualInput ? (
            options.length > 0 && (
              <button
                type="button"
                onClick={handleSelectFromList}
                className="text-xs font-medium hover:underline cursor-pointer"
                style={{ color: THEME.colors.primaryDark }}
              >
                Select from list
              </button>
            )
          ) : (
            <button
              type="button"
              onClick={handleEnterManual}
              className="text-xs font-medium hover:underline cursor-pointer"
              style={{ color: THEME.colors.primaryDark }}
            >
              Enter manually
            </button>
          )
        )}
      </div>

      {showManualInput ? (
        <Input
          required={required}
          maxLength={maxLength}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={locked || disabled}
          className={errorInputClass(Boolean(error), "h-10 sm:h-11 text-sm uppercase")}
          style={{ textTransform: "uppercase" }}
          placeholder={manualPlaceholder}
        />
      ) : (
        <Select
          value={value}
          onValueChange={handleSelectChange}
          disabled={locked || disabled || (loading && options.length === 0)}
        >
          <SelectTrigger
            className={errorInputClass(Boolean(error), "h-10 sm:h-11 text-sm bg-white")}
          >
            <SelectValue
              placeholder={loading && options.length === 0 ? loadingPlaceholder : placeholder}
            />
          </SelectTrigger>
          <SelectContent>
            <SelectItem
              value={MANUAL_ENTRY_VALUE}
              className="font-medium"
              style={{ color: THEME.colors.primaryDark }}
            >
              + Other / Enter manually
            </SelectItem>
            <SelectSeparator />
            {options.map((opt) => (
              <SelectItem key={opt.id || opt.iso2 || opt.value} value={opt.value}>
                {opt.name}
              </SelectItem>
            ))}
            {value && !hasValueInOptions && (
              <SelectItem value={value}>{value}</SelectItem>
            )}
          </SelectContent>
        </Select>
      )}
      <FieldError message={error} />
    </div>
  );
};
