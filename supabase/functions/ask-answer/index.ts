// Keeps an Ask answer for a reader who has left the app, and hands it over once. See _shared/waiting.ts.
// Callers have no account, so deploy without the JWT check:
//   supabase functions deploy ask-answer --no-verify-jwt

import { serve } from "../_shared/server.ts";
import { waiting } from "../_shared/waiting.ts";

serve(waiting);
