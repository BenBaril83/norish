import { useRemindersSync } from "@/hooks/groceries/use-reminders-sync";

/** Mounts the Apple Reminders sync inside the groceries provider. Renders nothing. */
export function RemindersSyncRunner() {
  useRemindersSync();

  return null;
}
