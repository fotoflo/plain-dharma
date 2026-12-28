import { useWindowDimensions } from "react-native";

/** True at iOS's accessibility text sizes, where side-by-side text breaks mid-word. */
export function useBigText(): boolean {
  return useWindowDimensions().fontScale > 1.5;
}
