import { handleBookingAutoReply } from "../../lib/booking-auto-reply.ts";

export default async function handler(req: Request): Promise<Response> {
  return handleBookingAutoReply(req);
}
