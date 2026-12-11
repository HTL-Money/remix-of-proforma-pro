// The recap payload and the send call live in @htl/proforma-core (recap/).
// This module keeps the app's import path and binds the send to the app's
// Supabase client.

import { sendRecap as sendRecapWith, type RecapExtras, type RecapPayload } from "@htl/proforma-core";
import { requireTransport } from "@/lib/proformaClient";

export type { RecapPayload, RecapExtras } from "@htl/proforma-core";
export { isValidEmail, buildRecapPayload } from "@htl/proforma-core";

export const sendRecap = (to: string, recap: RecapPayload, chartPng?: string, extras?: RecapExtras): Promise<void> =>
  sendRecapWith(requireTransport(), to, recap, chartPng, extras);
