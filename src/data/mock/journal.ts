import type { JournalEntry } from "@/types";

/** SAMPLE DATA — one starter entry. New entries are stored in this browser only. */
export const journalSeed: JournalEntry[] = [
  {
    id: "j-2026-11-26",
    title: "Choosing a direction for the workspace",
    date: "2026-11-26",
    tags: ["workspace", "planning"],
    body: `Sample entry. Replace it with your own writing.

The workspace should be a place I return to every day rather than a site I update once a semester. That means the private side comes first: notes, projects and the work log. The public portfolio can be a view onto the same material later.

**Next:** decide which notes are worth publishing, and how a note grows from seed to evergreen.`,
  },
];
