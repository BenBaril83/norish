import type { GroceryDto } from "@norish/shared/contracts";

/** "2 kg flour" for a counted or measured grocery; a bare item ("milk") stays bare. */
export function groceryToReminderText(item: Pick<GroceryDto, "name" | "amount" | "unit">): string {
  const name = item.name ?? "";
  const hasQuantity = !(item.unit == null && (item.amount == null || item.amount === 1));

  if (!hasQuantity) return name;

  const amount = item.amount == null ? null : String(Number(item.amount.toFixed(3)));

  return [amount, item.unit, name].filter(Boolean).join(" ");
}
