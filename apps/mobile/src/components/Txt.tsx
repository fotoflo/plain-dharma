import { Text, type TextProps } from "react-native";

import { useTheme } from "@/theme/ThemeContext";
import { FONTS } from "@/theme/tokens";

/** Chrome text in the book face: ink by default, line height set from the size. */
export function Txt({
  size = 18,
  leading = 1.25,
  bold = false,
  italic = false,
  accent = false,
  color,
  dim,
  style,
  ...rest
}: TextProps & {
  size?: number;
  /** Line height as a multiple of the size. */
  leading?: number;
  bold?: boolean;
  italic?: boolean;
  /** The link colour, for things you can tap. */
  accent?: boolean;
  color?: string;
  /** Opacity for quieter text. */
  dim?: number;
}) {
  const { palette } = useTheme();
  return (
    <Text
      {...rest}
      style={[
        {
          color: color ?? (accent ? palette.link : palette.ink),
          fontFamily: bold ? FONTS.serifBold : italic ? FONTS.serifItalic : FONTS.serif,
          fontSize: size,
          lineHeight: Math.round(size * leading),
          opacity: dim ?? 1,
        },
        style,
      ]}
    />
  );
}
