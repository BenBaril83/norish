import { storage } from "@/lib/storage/mmkv";
import { create } from "zustand";

import type { SyncLink } from "./reconcile";

const REMINDERS_SYNC_KEY = "preferences.remindersSync";

export type RemindersSyncState = {
  enabled: boolean;
  calendarId: string | null;
  calendarTitle: string | null;
  links: SyncLink[];
};

const EMPTY_STATE: RemindersSyncState = {
  enabled: false,
  calendarId: null,
  calendarTitle: null,
  links: [],
};

function load(): RemindersSyncState {
  try {
    const content = storage.getString(REMINDERS_SYNC_KEY);

    if (!content) return EMPTY_STATE;

    const parsed = JSON.parse(content) as Partial<RemindersSyncState>;

    return {
      enabled: parsed.enabled === true && typeof parsed.calendarId === "string",
      calendarId: typeof parsed.calendarId === "string" ? parsed.calendarId : null,
      calendarTitle: typeof parsed.calendarTitle === "string" ? parsed.calendarTitle : null,
      links: Array.isArray(parsed.links) ? parsed.links : [],
    };
  } catch {
    return EMPTY_STATE;
  }
}

function persist(state: RemindersSyncState) {
  storage.set(REMINDERS_SYNC_KEY, JSON.stringify(state));
}

type RemindersSyncStore = RemindersSyncState & {
  enable: (calendar: { id: string; title: string }) => void;
  disable: () => void;
  setLinks: (links: SyncLink[]) => void;
};

export const useRemindersSyncStore = create<RemindersSyncStore>((set, get) => ({
  ...load(),
  enable: (calendar) => {
    // Links belong to one Reminders list; switching lists starts a fresh pairing.
    const links = get().calendarId === calendar.id ? get().links : [];
    const next = { enabled: true, calendarId: calendar.id, calendarTitle: calendar.title, links };

    persist(next);
    set(next);
  },
  disable: () => {
    persist(EMPTY_STATE);
    set(EMPTY_STATE);
  },
  setLinks: (links) => {
    const { enabled, calendarId, calendarTitle } = get();

    persist({ enabled, calendarId, calendarTitle, links });
    set({ links });
  },
}));
