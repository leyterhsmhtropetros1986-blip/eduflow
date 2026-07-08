import { STORAGE_KEYS } from "../schema";

/** Keys synced to Supabase cloud storage */
export const CLOUD_SYNC_KEYS = [
  STORAGE_KEYS.students,
  STORAGE_KEYS.teachers,
  STORAGE_KEYS.classes,
  STORAGE_KEYS.courses,
  STORAGE_KEYS.lessons,
  STORAGE_KEYS.rooms,
  STORAGE_KEYS.schedule,
  STORAGE_KEYS.parents,
  STORAGE_KEYS.notifications,
  STORAGE_KEYS.branding,
  STORAGE_KEYS.navGroups,
  "eduflow_attendance",
  "eduflow_progress",
  "eduflow_exams",
  "eduflow_goals",
  "eduflow_library",
  "eduflow_crm_leads",
  "eduflow_holidays",
  "eduflow_changes",
  "eduflow_schools",
  "eduflow_notification_settings",
  "eduflow_payments",
  // legacy fallbacks still in use
  "eduflow_classes_data",
  "eduflow_students_data",
  "eduflow_teachers_data",
  "eduflow_rooms_data",
  "eduflow_lessons_data",
] as const;

export type CloudSyncKey = (typeof CLOUD_SYNC_KEYS)[number];

export const CLOUD_SYNC_KEY_SET = new Set<string>(CLOUD_SYNC_KEYS);

export const SYNC_META_KEY = "eduflow_sync_meta";
export const WORKSPACE_ID_KEY = "eduflow_workspace_id";

export function isCloudSyncKey(key: string): key is CloudSyncKey {
  return CLOUD_SYNC_KEY_SET.has(key);
}
