import { describe, expect, it } from "vitest";

import { groceryToReminderText } from "@/lib/reminders/grocery-text";

describe("groceryToReminderText", () => {
  it("keeps a bare item bare", () => {
    expect(groceryToReminderText({ name: "milk", amount: null, unit: null })).toBe("milk");
    expect(groceryToReminderText({ name: "milk", amount: 1, unit: null })).toBe("milk");
  });

  it("leads with the amount and unit", () => {
    expect(groceryToReminderText({ name: "flour", amount: 2, unit: "kg" })).toBe("2 kg flour");
    expect(groceryToReminderText({ name: "eggs", amount: 12, unit: null })).toBe("12 eggs");
    expect(groceryToReminderText({ name: "oil", amount: 0.5, unit: "l" })).toBe("0.5 l oil");
  });
});
