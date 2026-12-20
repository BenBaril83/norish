import { formatAmountUnit } from "@/lib/groceries/grocery-utils";

import type { GroceryDto } from "@norish/shared/contracts";

/**
 * The single line a grocery is shown as in Reminders ("2 kg flour"). A bare
 * item with no real quantity ("milk") stays bare so it round-trips unchanged.
 */
export function groceryToReminderText(item: Pick<GroceryDto, "name" | "amount" | "unit">): string {
  const hasQuantity = !(item.unit == null && (item.amount == null || item.amount === 1));

  return hasQuantity
    ? [formatAmountUnit(item.amount, item.unit), item.name].filter(Boolean).join(" ")
    : (item.name ?? "");
}
