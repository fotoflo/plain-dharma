import type { ComponentProps } from "react";

import { Sheet, SheetRow } from "@/components/Sheet";
import { useStrings } from "@/i18n/strings";

import { TextSettings } from "./TextSettings";

/**
 * The "•••" menu on a talk and on the Read tab: whatever rows apply there, then
 * the text settings. A row without a handler isn't shown.
 */
export function TalkMenu({
  visible,
  onClose,
  onClosed,
  onListen,
  onAsk,
  onShare,
  onNotes,
  notes = 0,
  onNarrate,
}: {
  visible: boolean;
  onClose: () => void;
  onClosed: () => void;
  onListen?: () => void;
  onAsk?: () => void;
  onShare?: () => void;
  onNotes?: () => void;
  /** How many notes and highlights this talk has. */
  notes?: number;
  onNarrate?: () => void;
}) {
  const s = useStrings();
  const rows: ComponentProps<typeof SheetRow>[] = [];
  const add = (row: Omit<ComponentProps<typeof SheetRow>, "onPress">, go?: () => void) => {
    if (go) rows.push({ ...row, onPress: go });
  };
  add({ icon: "volume-medium-outline", label: s.audio.listen }, onListen);
  add({ icon: "chatbubble-ellipses-outline", label: "Ask about this talk" }, onAsk);
  add({ icon: "share-outline", label: s.app.shareTalk }, onShare);
  add(
    { icon: "bookmark-outline", label: s.app.myNotes, value: notes ? String(notes) : undefined },
    onNotes,
  );
  add({ icon: "mic-outline", label: s.narrate.entry }, onNarrate);

  return (
    <Sheet visible={visible} label={s.app.menu} onClose={onClose} onClosed={onClosed} scroll>
      {rows.map((row, i) => (
        // The text settings draw the line under the last row.
        <SheetRow key={row.label} {...row} last={i === rows.length - 1} />
      ))}
      <TextSettings />
    </Sheet>
  );
}
