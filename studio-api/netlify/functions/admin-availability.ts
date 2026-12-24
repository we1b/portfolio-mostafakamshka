import { handleAdminAvailability } from "../../lib/handlers.ts";

export default async function handler(req: Request): Promise<Response> {
  return handleAdminAvailability(req);
}
