import React from "react";
import { ShellMenu } from "@/components/shell/menu";
import { remindersSupported } from "@/lib/reminders/reminders-adapter";
import { useRemindersSyncStore } from "@/lib/reminders/sync-store";
import { Divider, Button as UIButton } from "@expo/ui/swift-ui";
import { useThemeColor } from "heroui-native";

import type { GroceryViewMode } from "./types";
import { presentRemindersSyncPicker } from "./reminders-sync-picker";

type GroceriesMenuProps = {
  viewMode: GroceryViewMode;
  onViewModeChange: (mode: GroceryViewMode) => void;
};

export function GroceriesMenu({ viewMode, onViewModeChange }: GroceriesMenuProps) {
  const [mutedColor] = useThemeColor(["muted"] as const);
  const syncList = useRemindersSyncStore((state) => (state.enabled ? state.calendarTitle : null));

  return (
    <ShellMenu label="Grocery options" systemImage="gearshape" color={mutedColor}>
      <UIButton
        label="Group by Store"
        systemImage={viewMode === "store" ? "checkmark.circle.fill" : "storefront"}
        onPress={() => onViewModeChange("store")}
      />
      <UIButton
        label="Group by Recipe"
        systemImage={viewMode === "recipe" ? "checkmark.circle.fill" : "fork.knife"}
        onPress={() => onViewModeChange("recipe")}
      />
      <Divider />
      {remindersSupported ? (
        <UIButton
          label={syncList ? `Reminders: ${syncList}` : "Sync with Reminders"}
          systemImage={syncList ? "checklist.checked" : "checklist"}
          onPress={() => void presentRemindersSyncPicker()}
        />
      ) : null}
      <UIButton
        label="New Store"
        systemImage="plus.circle"
        onPress={() => {
          // placeholder — store creation not yet implemented
        }}
      />
    </ShellMenu>
  );
}
