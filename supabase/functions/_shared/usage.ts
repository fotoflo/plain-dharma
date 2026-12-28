// Token counts in the form Claude and Puku give them. No network, so scripts can load it.

export type Tokens = { in: number | null; out: number | null };

export type Usage = Partial<Record<"input_tokens" | "cache_creation_input_tokens" | "cache_read_input_tokens" | "output_tokens", number | null>>;

/** Everything sent counts as "in", cached or not. */
export const tokens = (u?: Usage | null): Tokens => u
  ? { in: (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0), out: u.output_tokens ?? 0 }
  : { in: null, out: null };
