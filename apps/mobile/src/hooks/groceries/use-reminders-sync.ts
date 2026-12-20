import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { useGroceriesContext } from "@/context/groceries-context";
import { sharedConfigHooks } from "@/hooks/config/shared-config-hooks";
import { groceryToReminderText } from "@/lib/reminders/grocery-text";
import { reconcile } from "@/lib/reminders/reconcile";
import {
  createReminder,
  deleteReminder,
  ensureRemindersPermission,
  listReminders,
  remindersSupported,
  updateReminder,
} from "@/lib/reminders/reminders-adapter";
import { useRemindersSyncStore } from "@/lib/reminders/sync-store";

import { parseIngredientWithDefaults } from "@norish/shared/lib/helpers";

/** Coalesce bursts of grocery changes into one sync. */
const DEBOUNCE_MS = 1_500;

type Latest = Pick<
  ReturnType<typeof useGroceriesContext>,
  | "groceries"
  | "isLoading"
  | "createGroceriesFromData"
  | "toggleGroceries"
  | "toggleRecurringGrocery"
  | "updateGrocery"
  | "deleteGroceries"
  | "deleteRecurringGrocery"
> & { units: ReturnType<typeof sharedConfigHooks.useUnitsQuery>["units"] };

const state = { running: false, rerun: false };

async function runSync(latest: { current: Latest }): Promise<void> {
  const { enabled: isEnabled, calendarId: listId, links } = useRemindersSyncStore.getState();

  if (!remindersSupported || !isEnabled || !listId) return;

  if (state.running) {
    state.rerun = true;
    return;
  }

  state.running = true;

  try {
    if (!(await ensureRemindersPermission())) return;

    const current = latest.current;

    // Never reconcile against a list that has not loaded: an empty cache would
    // read as "every grocery was deleted".
    if (current.isLoading) return;

    const byId = new Map(current.groceries.map((grocery) => [grocery.id, grocery]));
    const reminders = await listReminders(listId);

    const plan = reconcile({
      groceries: current.groceries.map((grocery) => ({
        id: grocery.id,
        text: groceryToReminderText(grocery),
        isDone: grocery.isDone,
      })),
      reminders,
      links,
    });

    const nextLinks = [...plan.links];

    for (const op of plan.reminderOps) {
      if (op.type === "create") {
        const reminderId = await createReminder(listId, op.title, op.completed);

        nextLinks.push({
          groceryId: op.groceryId,
          reminderId,
          text: op.title,
          isDone: op.completed,
        });
      } else if (op.type === "update") {
        await updateReminder(op.reminderId, { title: op.title, completed: op.completed });
      } else {
        await deleteReminder(op.reminderId);
      }
    }

    for (const op of plan.groceryOps) {
      if (op.type === "create") {
        const parsed = parseIngredientWithDefaults(op.text, current.units)[0];
        const [groceryId] = await current.createGroceriesFromData([
          {
            name: parsed?.description || op.text,
            amount: parsed?.quantity ?? null,
            unit: parsed?.unitOfMeasure ?? null,
            isDone: op.isDone,
          },
        ]);

        if (groceryId) {
          nextLinks.push({
            groceryId,
            reminderId: op.reminderId,
            text: op.text,
            isDone: op.isDone,
          });
        }
      } else if (op.type === "update") {
        current.updateGrocery(op.groceryId, op.text);
      } else if (op.type === "toggle") {
        const grocery = byId.get(op.groceryId);

        if (grocery?.recurringGroceryId) {
          current.toggleRecurringGrocery(grocery.recurringGroceryId, grocery.id, op.isDone);
        } else {
          current.toggleGroceries([op.groceryId], op.isDone);
        }
      } else {
        const grocery = byId.get(op.groceryId);

        if (grocery?.recurringGroceryId) {
          current.deleteRecurringGrocery(grocery.recurringGroceryId);
        } else {
          current.deleteGroceries([op.groceryId]);
        }
      }
    }

    useRemindersSyncStore.getState().setLinks(nextLinks);
  } catch {
    // Reminders access can fail transiently (list removed, permission revoked);
    // the next foreground or list change retries.
  } finally {
    state.running = false;

    if (state.rerun) {
      state.rerun = false;
      setTimeout(() => void runSync(latest), DEBOUNCE_MS);
    }
  }
}

/**
 * Keeps the grocery list and the chosen Apple Reminders list in step (iOS only).
 * Runs when the app returns to the foreground and shortly after the grocery
 * list changes. Mount once inside the groceries provider.
 */
export function useRemindersSync() {
  const {
    groceries,
    isLoading,
    createGroceriesFromData,
    toggleGroceries,
    toggleRecurringGrocery,
    updateGrocery,
    deleteGroceries,
    deleteRecurringGrocery,
  } = useGroceriesContext();
  const { units } = sharedConfigHooks.useUnitsQuery();
  const enabled = useRemindersSyncStore((state) => state.enabled);
  const calendarId = useRemindersSyncStore((state) => state.calendarId);

  const latest = useRef({
    groceries,
    isLoading,
    units,
    createGroceriesFromData,
    toggleGroceries,
    toggleRecurringGrocery,
    updateGrocery,
    deleteGroceries,
    deleteRecurringGrocery,
  });
  useEffect(() => {
    latest.current = {
      groceries,
      isLoading,
      units,
      createGroceriesFromData,
      toggleGroceries,
      toggleRecurringGrocery,
      updateGrocery,
      deleteGroceries,
      deleteRecurringGrocery,
    };
  });

  const sync = () => void runSync(latest);

  useEffect(() => {
    if (!enabled || !calendarId) return;

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") sync();
    });

    return () => subscription.remove();
  }, [enabled, calendarId]);

  useEffect(() => {
    if (!enabled || !calendarId || isLoading) return;

    const timer = setTimeout(() => sync(), DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [enabled, calendarId, isLoading, groceries]);
}
