import { handleGameApiRequest } from '../_lib/handlers.mjs';

export function onRequest(context) {
  return handleGameApiRequest(context);
}
