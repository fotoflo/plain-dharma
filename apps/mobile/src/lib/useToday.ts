import { useEffect, useState } from "react";
import { AppState } from "react-native";

/** Today, brought up to date when the reader comes back to the app. */
export function useToday(): Date {
  const [today, setToday] = useState(() => new Date());
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => {
      if (s !== "active") return;
      const now = new Date();
      setToday((t) => (t.toDateString() === now.toDateString() ? t : now));
    });
    return () => sub.remove();
  }, []);
  return today;
}
