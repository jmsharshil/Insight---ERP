import type {
  SalesActivityPhoto,
  SalesDailyActivityTiming,
} from "@/types/salesActivity";

export interface SalesCalendarQueryParams {
  month?: string | number;
  year?: number;
  type?: string;
  status?: string;
  include_cancelled?: boolean;
  user_id?: string;
  branch_id?: string;
  search?: string;
  date?: string;
}

export type SalesInventoryStatus = "pending" | "ready" | "not_ready" | string;

export interface SalesCalendarInventoryItem {
  allocation_id: string;
  item_id: string;
  item_name: string;
  item_category?: string;
  quantity: number;
  allocation_status?: string;
  notes?: string;
}

export interface SalesPlanInventoryStatusResponse {
  success: boolean;
  message: string;
  plan_id: string;
  plan_date?: string;
  type?: string;
  has_inventory: boolean;
  inventory_status: SalesInventoryStatus;
  inventory_status_display?: string;
  inventory_notes?: string;
  inventory_updated_by?: string | null;
  inventory_updated_by_name?: string;
  inventory_updated_at?: string | null;
  inventory_24h_reminder_sent?: boolean;
  inventory_items?: SalesCalendarInventoryItem[];
}

export interface SalesCalendarEventSummary {
  id: string;
  source: string;
  plan_id?: string;
  activity_id?: string;
  title: string;
  type: string;
  name: string;
  date: string;
  plan_date?: string;
  selected_date?: string;
  from_date?: string | null;
  to_date?: string | null;
  is_multi_day?: boolean;
  start_time?: string | null;
  end_time?: string | null;
  day_start_time?: string | null;
  day_end_time?: string | null;
  place?: string;
  location_link?: string;
  description?: string;
  status: string;
  activity_status?: string;
  user: string;
  user_name: string;
  user_email?: string;
  user_phone?: string;
  students_expected?: number | null;
  students_attended?: number | null;
  standard?: string;
  board?: string;
  medium?: string;
  seminar_given_by?: string;
  seminar_reference_by?: string;
  target_name?: string;
  self_vehicle?: boolean;
  can_view_details: boolean;
  can_view_inventory?: boolean;
  can_update_inventory?: boolean;
  has_inventory?: boolean;
  inventory_status?: SalesInventoryStatus;
  inventory_status_display?: string;
  inventory_notes?: string;
  inventory_updated_by?: string | null;
  inventory_updated_by_name?: string;
  inventory_updated_at?: string | null;
  inventory_24h_reminder_sent?: boolean;
  inventory_items?: SalesCalendarInventoryItem[];
  created_at?: string;
  updated_at?: string;
}

export interface SalesCalendarSeminarDetails {
  standard?: string;
  board?: string;
  medium?: string;
  seminar_reference_by?: string;
  seminar_given_by?: string;
  students_expected?: number | null;
  students_attended?: number | null;
  target_name?: string;
  target_number?: string;
  location_link?: string;
  notes?: string;
}

export interface SalesCalendarPhotoSlot {
  slot: number;
  type: string;
  photo_id: string | null;
  photo_url: string | null;
  is_filled: boolean;
  timing?: string;
}

export interface SalesCalendarPhotoSlotDay {
  date: string;
  slots: SalesCalendarPhotoSlot[];
}

export interface SalesCalendarActivity {
  id: string;
  name: string;
  user: string;
  user_name: string;
  plan?: string;
  activity_date?: string;
  status: string;
  notes?: string;
  students_expected?: number | null;
  students_attended?: number | null;
  standard?: string;
  board?: string;
  medium?: string;
  seminar_reference_by?: string;
  seminar_given_by?: string;
  target_name?: string;
  target_number?: string;
  location_link?: string;
  from_date?: string | null;
  to_date?: string | null;
  self_vehicle?: boolean;
  photos?: SalesActivityPhoto[];
  odometer_reading?: {
    start_km?: string | number | null;
    end_km?: string | number | null;
    total_km?: string | number | null;
    status?: string;
  } | null;
  timings?: SalesDailyActivityTiming[];
  event_photo_slots?: SalesCalendarPhotoSlotDay[];
  allocations?: unknown[];
  violations?: Array<{ id?: string; reason?: string; type?: string; message?: string }>;
  attendance?: Record<string, unknown> | null;
  attendance_approvals?: unknown[];
  is_checked_in?: boolean;
  check_in_method?: string | null;
  check_in_required?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface SalesCalendarCustomReminder {
  id: string;
  reminder_time: string;
  purpose: string;
  is_sent: boolean;
}

export interface SalesCalendarDayEvent extends SalesCalendarEventSummary {
  seminar_details?: SalesCalendarSeminarDetails;
  activities?: SalesCalendarActivity[];
  custom_reminders?: SalesCalendarCustomReminder[];
  photos?: SalesActivityPhoto[];
  attendance?: Record<string, unknown> | null;
  is_checked_in?: boolean;
  check_in_method?: string | null;
  check_in_required?: boolean;
  reminder_two_days_before_sent?: boolean;
  reminder_one_day_before_sent?: boolean;
  reminder_day_of_event_sent?: boolean;
}

export interface SalesCalendarDayGroup {
  date: string;
  event_count: number;
  events: SalesCalendarEventSummary[];
}

export interface SalesCalendarMonthResponse {
  year: number;
  month: number;
  month_name: string;
  start_date: string;
  end_date: string;
  can_view_details: boolean;
  can_view_inventory?: boolean;
  can_update_inventory?: boolean;
  total_events: number;
  total_event_days: number;
  dates_with_events: string[];
  calendar: SalesCalendarDayGroup[];
  days: Record<string, SalesCalendarDayGroup>;
}

export interface SalesCalendarDateResponse {
  date: string;
  day_of_week: string;
  can_view_details: boolean;
  can_view_inventory?: boolean;
  can_update_inventory?: boolean;
  total_events: number;
  events: SalesCalendarDayEvent[];
}
