import { ActionSheetIOS, Alert } from "react-native";
import {
  createReminderList,
  ensureRemindersPermission,
  getWritableReminderLists,
  remindersSupported,
} from "@/lib/reminders/reminders-adapter";
import { useRemindersSyncStore } from "@/lib/reminders/sync-store";

const NEW_LIST_TITLE = "Norish Groceries";

/** Lets the user pick the Reminders list to sync with, or turn syncing off. */
export async function presentRemindersSyncPicker(): Promise<void> {
  if (!remindersSupported) return;

  const store = useRemindersSyncStore.getState();

  try {
    if (!(await ensureRemindersPermission())) {
      Alert.alert(
        "Reminders access needed",
        "Allow Norish to access Reminders in Settings to sync your grocery list."
      );

      return;
    }

    const lists = await getWritableReminderLists();
    const options = [
      ...lists.map((list) => (list.id === store.calendarId ? `${list.title} ✓` : list.title)),
      `New list "${NEW_LIST_TITLE}"`,
      ...(store.enabled ? ["Stop syncing"] : []),
      "Cancel",
    ];
    const createIndex = lists.length;
    const stopIndex = store.enabled ? lists.length + 1 : -1;
    const cancelButtonIndex = options.length - 1;

    ActionSheetIOS.showActionSheetWithOptions(
      {
        title: "Sync groceries with Reminders",
        message: "Items stay in step both ways. Changes made in Norish win if both change.",
        options,
        cancelButtonIndex,
        destructiveButtonIndex: stopIndex >= 0 ? stopIndex : undefined,
      },
      (index) => {
        if (index === cancelButtonIndex) return;

        if (index === stopIndex) {
          store.disable();
        } else if (index === createIndex) {
          void createReminderList(NEW_LIST_TITLE)
            .then((list) => useRemindersSyncStore.getState().enable(list))
            .catch(() =>
              Alert.alert("Could not create list", "Reminders refused to create a new list.")
            );
        } else if (lists[index]) {
          store.enable(lists[index]);
        }
      }
    );
  } catch {
    Alert.alert("Reminders unavailable", "Norish could not read your Reminders lists.");
  }
}
