import {
  generateManageToken,
  hashManageToken,
  requireAdmin,
  signAdminToken,
  verifyAdminCredentials,
} from "./auth.ts";
import { computeAvailableSlotsForDate } from "./availability.ts";
import {
  BookingConflictError,
  getDefaultRepository,
  type StudioRepository,
} from "./db.ts";
import {
  renderBookingCancelledEmail,
  renderBookingConfirmationEmail,
  renderBookingRescheduledEmail,
  renderInquiryConfirmationEmail,
  renderNewInquiryAdminEmail,
} from "./email-templates.ts";
import {
  getClientIp,
  handleCorsPreflight,
  hashIp,
  jsonResponse,
  parseJsonBody,
} from "./http.ts";
import {
  queueAndSendEmail,
  retryDueOutboxEmails,
  type EmailTransportFn,
} from "./outbox.ts";
import { checkRateLimit } from "./rate-limit.ts";
import { STUDIO_TIMEZONE, utcToLocalDateAndTime } from "./time.ts";
import {
  AdminAvailabilityBlockCreateSchema,
  AdminAvailabilityPutSchema,
  AdminBookingPatchSchema,
  AdminInquiryPatchSchema,
  AdminLoginSchema,
  isHoneypotTriggered,
  ManageBookingActionSchema,
  PublicBookingSchema,
  PublicInquirySchema,
} from "./validation.ts";
import { sendViaZeptoMail } from "./zeptomail.ts";

export interface HandlerDeps {
  repo?: StudioRepository;
  emailTransport?: EmailTransportFn;
  now?: () => Date;
}

function getDeps(deps: HandlerDeps = {}) {
  return {
    repo: deps.repo ?? getDefaultRepository(),
    emailTransport: deps.emailTransport ?? sendViaZeptoMail,
    now: deps.now ?? (() => new Date()),
  };
}

function buildManageUrl(rawToken: string, locale: "en" | "ar"): string {
  const base = (
    process.env.SITE_URL || "https://portfolio.mostafakamshka.online"
  ).replace(/\/+$/, "");
  const prefix = locale === "ar" ? "/ar" : "/en";
  return `${base}${prefix}/start-a-project/?manage=${encodeURIComponent(rawToken)}`;
}

// ============================================================================
// 1. PUBLIC: GET /api/availability?date=YYYY-MM-DD
// ============================================================================
export async function handleAvailability(
  req: Request,
  deps: HandlerDeps = {}
): Promise<Response> {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  if (req.method !== "GET") {
    return jsonResponse(req, 405, { error: "Method not allowed" });
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit(`avail:${ip}`, 30, 60 * 1000);
  if (!rl.allowed) {
    return jsonResponse(
      req,
      429,
      { error: "Too many requests" },
      { "Retry-After": String(rl.retryAfterSeconds) }
    );
  }

  const url = new URL(req.url);
  const dateStr = url.searchParams.get("date") || "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return jsonResponse(req, 400, {
      error: "Query parameter 'date' (YYYY-MM-DD) is required",
    });
  }

  const { repo, now } = getDeps(deps);
  const [rules, blocks, bookings] = await Promise.all([
    repo.getAvailabilityRules(),
    repo.listAvailabilityBlocks(dateStr),
    repo.listActiveBookings(),
  ]);

  const slots = computeAvailableSlotsForDate(
    dateStr,
    rules,
    blocks,
    bookings,
    now()
  );

  return jsonResponse(req, 200, {
    date: dateStr,
    timezone: rules.timezone || STUDIO_TIMEZONE,
    durationMinutes: rules.durationMinutes,
    allowedMeetingTypes: rules.allowedMeetingTypes,
    slots,
  });
}

// ============================================================================
// 2. PUBLIC: POST /api/inquiries
// ============================================================================
export async function handleInquiries(
  req: Request,
  deps: HandlerDeps = {}
): Promise<Response> {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  if (req.method !== "POST") {
    return jsonResponse(req, 405, { error: "Method not allowed" });
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit(`inq:${ip}`, 5, 10 * 60 * 1000);
  if (!rl.allowed) {
    return jsonResponse(
      req,
      429,
      { error: "Too many inquiry submissions. Please try again later." },
      { "Retry-After": String(rl.retryAfterSeconds) }
    );
  }

  const parsedBody = await parseJsonBody(req);
  if (!parsedBody.ok) {
    return jsonResponse(req, parsedBody.status, { error: parsedBody.error });
  }

  const validated = PublicInquirySchema.safeParse(parsedBody.data);
  if (!validated.success) {
    return jsonResponse(req, 400, {
      error: "Validation failed",
      issues: validated.error.flatten().fieldErrors,
    });
  }

  const data = validated.data;

  // Honeypot check: silently return 202 without persisting or emailing
  if (isHoneypotTriggered(data.website)) {
    return jsonResponse(req, 202, { ok: true });
  }

  const { repo, emailTransport } = getDeps(deps);
  const inquiry = await repo.createInquiry({
    fullName: data.fullName,
    email: data.email,
    companyOrBrand: data.companyOrBrand,
    country: data.country,
    preferredContact: data.preferredContact,
    services: data.services,
    projectDescription: data.projectDescription,
    budgetRange: data.budgetRange,
    expectedStartDate: data.expectedStartDate,
    conditionalAnswers: data.conditionalAnswers,
    attachmentNames: data.attachmentNames,
    wantsMeeting: data.wantsMeeting,
    locale: data.locale,
    sourceIpHash: hashIp(ip),
  });

  const studioInbox =
    process.env.STUDIO_INBOX_EMAIL || process.env.ADMIN_EMAIL || "";

  const emailPromises: Promise<unknown>[] = [
    queueAndSendEmail(
      repo,
      {
        rendered: renderInquiryConfirmationEmail({
          fullName: inquiry.fullName,
          services: inquiry.services,
          locale: inquiry.locale,
        }),
        recipientEmail: inquiry.email,
        recipientName: inquiry.fullName,
        relatedInquiryId: inquiry.id,
        payload: { inquiryId: inquiry.id },
      },
      emailTransport
    ),
  ];

  if (studioInbox) {
    emailPromises.push(
      queueAndSendEmail(
        repo,
        {
          rendered: renderNewInquiryAdminEmail({
            inquiryId: inquiry.id,
            fullName: inquiry.fullName,
            email: inquiry.email,
            companyOrBrand: inquiry.companyOrBrand,
            preferredContact: inquiry.preferredContact,
            services: inquiry.services,
            budgetRange: inquiry.budgetRange,
            projectDescription: inquiry.projectDescription,
            locale: inquiry.locale,
          }),
          recipientEmail: studioInbox,
          recipientName: "Mustafa Kamshka Studio",
          replyToEmail: inquiry.email,
          relatedInquiryId: inquiry.id,
          payload: { inquiryId: inquiry.id },
        },
        emailTransport
      )
    );
  }

  await Promise.all(emailPromises);

  return jsonResponse(req, 201, {
    ok: true,
    inquiryId: inquiry.id,
  });
}

// ============================================================================
// 3. PUBLIC: POST /api/bookings
// ============================================================================
export async function handleBookings(
  req: Request,
  deps: HandlerDeps = {}
): Promise<Response> {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  if (req.method !== "POST") {
    return jsonResponse(req, 405, { error: "Method not allowed" });
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit(`book:${ip}`, 5, 10 * 60 * 1000);
  if (!rl.allowed) {
    return jsonResponse(
      req,
      429,
      { error: "Too many booking requests. Please try again later." },
      { "Retry-After": String(rl.retryAfterSeconds) }
    );
  }

  const parsedBody = await parseJsonBody(req);
  if (!parsedBody.ok) {
    return jsonResponse(req, parsedBody.status, { error: parsedBody.error });
  }

  const validated = PublicBookingSchema.safeParse(parsedBody.data);
  if (!validated.success) {
    return jsonResponse(req, 400, {
      error: "Validation failed",
      issues: validated.error.flatten().fieldErrors,
    });
  }

  const data = validated.data;
  if (isHoneypotTriggered(data.website)) {
    return jsonResponse(req, 202, { ok: true });
  }

  const { repo, emailTransport, now } = getDeps(deps);
  const [rules, blocks, activeBookings] = await Promise.all([
    repo.getAvailabilityRules(),
    repo.listAvailabilityBlocks(data.date),
    repo.listActiveBookings(),
  ]);

  if (!rules.allowedMeetingTypes.includes(data.meetingType)) {
    return jsonResponse(req, 400, {
      error: "Selected meeting type is not currently enabled",
    });
  }

  const availableSlots = computeAvailableSlotsForDate(
    data.date,
    rules,
    blocks,
    activeBookings,
    now()
  );
  const matchingSlot = availableSlots.find(
    (s) => s.startLocal === data.startTime
  );

  if (!matchingSlot) {
    return jsonResponse(req, 409, {
      error: "Selected time slot is no longer available",
    });
  }

  const { rawToken, tokenHash } = generateManageToken();

  try {
    const booking = await repo.createBooking({
      inquiryId: data.inquiryId ?? null,
      clientName: data.clientName,
      clientEmail: data.clientEmail,
      locale: data.locale,
      meetingType: data.meetingType,
      startAtUtc: matchingSlot.startAtUtc,
      endAtUtc: matchingSlot.endAtUtc,
      bufferMinutes: rules.bufferMinutes,
      displayTimezone: rules.timezone || STUDIO_TIMEZONE,
      notes: data.notes,
      manageTokenHash: tokenHash,
    });

    const manageUrl = buildManageUrl(rawToken, booking.locale);
    await queueAndSendEmail(
      repo,
      {
        rendered: renderBookingConfirmationEmail({
          clientName: booking.clientName,
          startAtUtc: booking.startAtUtc,
          meetingType: booking.meetingType,
          manageUrl,
          locale: booking.locale,
        }),
        recipientEmail: booking.clientEmail,
        recipientName: booking.clientName,
        relatedBookingId: booking.id,
        relatedInquiryId: booking.inquiryId,
        payload: { bookingId: booking.id },
      },
      emailTransport
    );

    const localDisplay = utcToLocalDateAndTime(
      booking.startAtUtc,
      booking.displayTimezone
    );

    return jsonResponse(req, 201, {
      ok: true,
      booking: {
        id: booking.id,
        status: booking.status,
        meetingType: booking.meetingType,
        startAtUtc: booking.startAtUtc,
        endAtUtc: booking.endAtUtc,
        displayTimezone: booking.displayTimezone,
        localDate: localDisplay.date,
        localStartTime: localDisplay.time,
      },
      manageToken: rawToken,
    });
  } catch (err) {
    if (err instanceof BookingConflictError) {
      return jsonResponse(req, 409, {
        error: "This time slot was just booked by someone else.",
      });
    }
    throw err;
  }
}

// ============================================================================
// 4. PUBLIC: GET/POST /api/bookings-manage (token-based cancel / reschedule)
// ============================================================================
export async function handleBookingsManage(
  req: Request,
  deps: HandlerDeps = {}
): Promise<Response> {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  const ip = getClientIp(req);
  const rl = checkRateLimit(`manage:${ip}`, 15, 10 * 60 * 1000);
  if (!rl.allowed) {
    return jsonResponse(
      req,
      429,
      { error: "Too many requests" },
      { "Retry-After": String(rl.retryAfterSeconds) }
    );
  }

  const { repo, emailTransport, now } = getDeps(deps);

  if (req.method === "GET") {
    const url = new URL(req.url);
    const token = url.searchParams.get("token")?.trim() || "";
    if (token.length < 16) {
      return jsonResponse(req, 400, { error: "Invalid manage token" });
    }
    const booking = await repo.findBookingByTokenHash(hashManageToken(token));
    if (!booking) {
      return jsonResponse(req, 404, { error: "Booking not found" });
    }
    const local = utcToLocalDateAndTime(
      booking.startAtUtc,
      booking.displayTimezone
    );
    return jsonResponse(req, 200, {
      booking: {
        id: booking.id,
        clientName: booking.clientName,
        meetingType: booking.meetingType,
        status: booking.status,
        startAtUtc: booking.startAtUtc,
        endAtUtc: booking.endAtUtc,
        displayTimezone: booking.displayTimezone,
        localDate: local.date,
        localStartTime: local.time,
      },
    });
  }

  if (req.method !== "POST") {
    return jsonResponse(req, 405, { error: "Method not allowed" });
  }

  const parsedBody = await parseJsonBody(req);
  if (!parsedBody.ok) {
    return jsonResponse(req, parsedBody.status, { error: parsedBody.error });
  }

  const validated = ManageBookingActionSchema.safeParse(parsedBody.data);
  if (!validated.success) {
    return jsonResponse(req, 400, {
      error: "Validation failed",
      issues: validated.error.flatten().fieldErrors,
    });
  }

  const actionData = validated.data;
  const tokenHash = hashManageToken(actionData.token);

  if (actionData.action === "cancel") {
    const cancelled = await repo.cancelBookingByTokenHash(
      tokenHash,
      actionData.reason
    );
    if (!cancelled) {
      return jsonResponse(req, 404, {
        error: "Active booking not found for this token",
      });
    }

    await queueAndSendEmail(
      repo,
      {
        rendered: renderBookingCancelledEmail({
          clientName: cancelled.clientName,
          startAtUtc: cancelled.startAtUtc,
          locale: cancelled.locale,
        }),
        recipientEmail: cancelled.clientEmail,
        recipientName: cancelled.clientName,
        relatedBookingId: cancelled.id,
        payload: { bookingId: cancelled.id, action: "cancel" },
      },
      emailTransport
    );

    return jsonResponse(req, 200, {
      ok: true,
      status: cancelled.status,
    });
  }

  // Reschedule
  const existing = await repo.findBookingByTokenHash(tokenHash);
  if (
    !existing ||
    (existing.status !== "UPCOMING" && existing.status !== "CONFIRMED")
  ) {
    return jsonResponse(req, 404, {
      error: "Active booking not found for this token",
    });
  }

  const [rules, blocks, activeBookings] = await Promise.all([
    repo.getAvailabilityRules(),
    repo.listAvailabilityBlocks(actionData.date),
    repo.listActiveBookings(),
  ]);

  const otherBookings = activeBookings.filter((b) => b.id !== existing.id);
  const availableSlots = computeAvailableSlotsForDate(
    actionData.date,
    rules,
    blocks,
    otherBookings,
    now()
  );
  const matchingSlot = availableSlots.find(
    (s) => s.startLocal === actionData.startTime
  );
  if (!matchingSlot) {
    return jsonResponse(req, 409, {
      error: "Requested new slot is not available",
    });
  }

  try {
    const updated = await repo.rescheduleBookingByTokenHash(
      tokenHash,
      matchingSlot.startAtUtc,
      matchingSlot.endAtUtc,
      rules.bufferMinutes
    );
    if (!updated) {
      return jsonResponse(req, 404, {
        error: "Active booking not found for this token",
      });
    }

    const manageUrl = buildManageUrl(actionData.token, updated.locale);
    await queueAndSendEmail(
      repo,
      {
        rendered: renderBookingRescheduledEmail({
          clientName: updated.clientName,
          startAtUtc: updated.startAtUtc,
          meetingType: updated.meetingType,
          manageUrl,
          locale: updated.locale,
        }),
        recipientEmail: updated.clientEmail,
        recipientName: updated.clientName,
        relatedBookingId: updated.id,
        payload: { bookingId: updated.id, action: "reschedule" },
      },
      emailTransport
    );

    const local = utcToLocalDateAndTime(
      updated.startAtUtc,
      updated.displayTimezone
    );
    return jsonResponse(req, 200, {
      ok: true,
      booking: {
        id: updated.id,
        status: updated.status,
        startAtUtc: updated.startAtUtc,
        endAtUtc: updated.endAtUtc,
        displayTimezone: updated.displayTimezone,
        localDate: local.date,
        localStartTime: local.time,
      },
    });
  } catch (err) {
    if (err instanceof BookingConflictError) {
      return jsonResponse(req, 409, {
        error: "Requested new slot conflicts with another booking",
      });
    }
    throw err;
  }
}

// ============================================================================
// 5. ADMIN: POST/GET /api/admin-auth
// ============================================================================
export async function handleAdminAuth(req: Request): Promise<Response> {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  if (req.method === "GET") {
    const auth = requireAdmin(req);
    if (!auth.ok) {
      return jsonResponse(req, auth.status, { error: auth.error });
    }
    return jsonResponse(req, 200, {
      authenticated: true,
      email: auth.session.email,
      exp: auth.session.exp,
    });
  }

  if (req.method !== "POST") {
    return jsonResponse(req, 405, { error: "Method not allowed" });
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit(`admin-auth:${ip}`, 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return jsonResponse(
      req,
      429,
      { error: "Too many login attempts. Please wait." },
      { "Retry-After": String(rl.retryAfterSeconds) }
    );
  }

  const parsedBody = await parseJsonBody(req);
  if (!parsedBody.ok) {
    return jsonResponse(req, parsedBody.status, { error: parsedBody.error });
  }

  const validated = AdminLoginSchema.safeParse(parsedBody.data);
  if (!validated.success) {
    return jsonResponse(req, 400, { error: "Invalid credentials format" });
  }

  if (
    !verifyAdminCredentials(validated.data.email, validated.data.password)
  ) {
    return jsonResponse(req, 401, { error: "Invalid email or password" });
  }

  const token = signAdminToken(validated.data.email);
  return jsonResponse(req, 200, {
    ok: true,
    token,
    email: validated.data.email.trim().toLowerCase(),
  });
}

// ============================================================================
// 6. ADMIN: GET/PATCH /api/admin-inquiries
// ============================================================================
export async function handleAdminInquiries(
  req: Request,
  deps: HandlerDeps = {}
): Promise<Response> {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  const auth = requireAdmin(req);
  if (!auth.ok) {
    return jsonResponse(req, auth.status, { error: auth.error });
  }

  const { repo } = getDeps(deps);

  if (req.method === "GET") {
    const inquiries = await repo.listInquiries(100);
    return jsonResponse(req, 200, { inquiries });
  }

  if (req.method === "PATCH") {
    const parsedBody = await parseJsonBody(req);
    if (!parsedBody.ok) {
      return jsonResponse(req, parsedBody.status, { error: parsedBody.error });
    }
    const validated = AdminInquiryPatchSchema.safeParse(parsedBody.data);
    if (!validated.success) {
      return jsonResponse(req, 400, {
        error: "Validation failed",
        issues: validated.error.flatten().fieldErrors,
      });
    }
    const updated = await repo.updateInquiry(validated.data.id, {
      status: validated.data.status,
      internalNotes: validated.data.internalNotes,
    });
    if (!updated) {
      return jsonResponse(req, 404, { error: "Inquiry not found" });
    }
    return jsonResponse(req, 200, { inquiry: updated });
  }

  return jsonResponse(req, 405, { error: "Method not allowed" });
}

// ============================================================================
// 7. ADMIN: GET/PATCH /api/admin-bookings
// ============================================================================
export async function handleAdminBookings(
  req: Request,
  deps: HandlerDeps = {}
): Promise<Response> {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  const auth = requireAdmin(req);
  if (!auth.ok) {
    return jsonResponse(req, auth.status, { error: auth.error });
  }

  const { repo } = getDeps(deps);

  if (req.method === "GET") {
    const bookings = await repo.listAllBookings(100);
    return jsonResponse(req, 200, { bookings });
  }

  if (req.method === "PATCH") {
    const parsedBody = await parseJsonBody(req);
    if (!parsedBody.ok) {
      return jsonResponse(req, parsedBody.status, { error: parsedBody.error });
    }
    const validated = AdminBookingPatchSchema.safeParse(parsedBody.data);
    if (!validated.success) {
      return jsonResponse(req, 400, {
        error: "Validation failed",
        issues: validated.error.flatten().fieldErrors,
      });
    }
    const updated = await repo.updateBookingAdmin(validated.data.id, {
      status: validated.data.status,
      internalNotes: validated.data.internalNotes,
    });
    if (!updated) {
      return jsonResponse(req, 404, { error: "Booking not found" });
    }
    return jsonResponse(req, 200, { booking: updated });
  }

  return jsonResponse(req, 405, { error: "Method not allowed" });
}

// ============================================================================
// 8. ADMIN: GET/PUT/POST/DELETE /api/admin-availability
// ============================================================================
export async function handleAdminAvailability(
  req: Request,
  deps: HandlerDeps = {}
): Promise<Response> {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  const auth = requireAdmin(req);
  if (!auth.ok) {
    return jsonResponse(req, auth.status, { error: auth.error });
  }

  const { repo } = getDeps(deps);

  if (req.method === "GET") {
    const [rules, blocks] = await Promise.all([
      repo.getAvailabilityRules(),
      repo.listAvailabilityBlocks(),
    ]);
    return jsonResponse(req, 200, { rules, blocks });
  }

  if (req.method === "PUT") {
    const parsedBody = await parseJsonBody(req);
    if (!parsedBody.ok) {
      return jsonResponse(req, parsedBody.status, { error: parsedBody.error });
    }
    const validated = AdminAvailabilityPutSchema.safeParse(parsedBody.data);
    if (!validated.success) {
      return jsonResponse(req, 400, {
        error: "Validation failed",
        issues: validated.error.flatten().fieldErrors,
      });
    }
    const rules = await repo.updateAvailabilityRules(validated.data);
    return jsonResponse(req, 200, { rules });
  }

  if (req.method === "POST") {
    const parsedBody = await parseJsonBody(req);
    if (!parsedBody.ok) {
      return jsonResponse(req, parsedBody.status, { error: parsedBody.error });
    }
    const validated = AdminAvailabilityBlockCreateSchema.safeParse(
      parsedBody.data
    );
    if (!validated.success) {
      return jsonResponse(req, 400, {
        error: "Validation failed",
        issues: validated.error.flatten().fieldErrors,
      });
    }
    const block = await repo.createAvailabilityBlock(validated.data);
    return jsonResponse(req, 201, { block });
  }

  if (req.method === "DELETE") {
    const url = new URL(req.url);
    const id = url.searchParams.get("id") || "";
    if (!id) {
      return jsonResponse(req, 400, { error: "Query param 'id' is required" });
    }
    const deleted = await repo.deleteAvailabilityBlock(id);
    if (!deleted) {
      return jsonResponse(req, 404, { error: "Block not found" });
    }
    return jsonResponse(req, 200, { ok: true });
  }

  return jsonResponse(req, 405, { error: "Method not allowed" });
}

// ============================================================================
// 9. ADMIN: GET/POST /api/admin-outbox
// ============================================================================
export async function handleAdminOutbox(
  req: Request,
  deps: HandlerDeps = {}
): Promise<Response> {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  const auth = requireAdmin(req);
  if (!auth.ok) {
    return jsonResponse(req, auth.status, { error: auth.error });
  }

  const { repo, emailTransport } = getDeps(deps);

  if (req.method === "GET") {
    const outbox = await repo.listOutboxEmails(50);
    return jsonResponse(req, 200, { outbox });
  }

  if (req.method === "POST") {
    const summary = await retryDueOutboxEmails(repo, emailTransport);
    return jsonResponse(req, 200, { ok: true, ...summary });
  }

  return jsonResponse(req, 405, { error: "Method not allowed" });
}
