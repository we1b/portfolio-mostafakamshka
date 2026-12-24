import { handleBookings } from "../../lib/handlers.ts";

export default async function handler(req: Request): Promise<Response> {
  return handleBookings(req);
}
