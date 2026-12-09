import { NextResponse } from "next/server";
import { requireApiUser, recordAuditLog } from "@/lib/auth/guards";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { paymentAdapter } from "@/lib/payments/adapter";
import { dispatchNotification } from "@/lib/notifications/dispatch";

export async function POST(req: Request) {
  const auth = await requireApiUser(["SUPER_ADMIN"], { allowDuringImpersonation: false });
  if ("error" in auth) return auth.error;

  const body = (await req.json()) as Record<string, unknown>;
  const action = String(body.action || "");
  const admin = getSupabaseAdmin();

  if (action === "USER_STATUS") {
    const userId = String(body.userId || "");
    const status = String(body.status || "SUSPENDED");
    await admin.from("users").update({ status }).eq("id", userId);
    await recordAuditLog({
      actorUserId: auth.user.id,
      action: `USER_STATUS_${status}`,
      targetTable: "users",
      targetId: userId,
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "UPDATE_PLAN") {
    const planId = String(body.planId || "");
    await admin
      .from("plans")
      .update({
        monthly_price_usd_cents: Number(body.monthlyPriceUsdCents),
        classes_per_month: Number(body.classesPerMonth),
        class_duration_minutes: Number(body.classDurationMinutes),
        country_prices: body.countryPrices || {},
        updated_at: new Date().toISOString(),
      })
      .eq("id", planId);
    await recordAuditLog({
      actorUserId: auth.user.id,
      action: "PLAN_UPDATED",
      targetTable: "plans",
      targetId: planId,
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "QUOTE_CUSTOM_PLAN") {
    const requestId = String(body.requestId || "");
    const quoteUsdCents = Number(body.quoteUsdCents || 0);
    const quoteNotes = String(body.quoteNotes || "");
    const classesPerMonth = Number(body.classesPerMonth || 12);

    const { data: reqRow } = await admin
      .from("custom_plan_requests")
      .select("*")
      .eq("id", requestId)
      .single();

    if (!reqRow) return NextResponse.json({ error: "Custom request not found" }, { status: 404 });

    // Create custom plan and activate subscription if requested
    const { data: plan } = await admin
      .from("plans")
      .insert({
        slug: `custom-${requestId.slice(0, 8)}`,
        name: `Custom Family Plan (${reqRow.contact_name})`,
        description: quoteNotes || "Tailored multi-child schedule",
        monthly_price_usd_cents: quoteUsdCents,
        country_prices: { USD: quoteUsdCents },
        classes_per_month: classesPerMonth,
        class_duration_minutes: 30,
        features: [`${classesPerMonth} classes/month`, "Custom family schedule"],
        is_custom: true,
        is_active: true,
      })
      .select("id")
      .single();

    await admin
      .from("custom_plan_requests")
      .update({
        status: "QUOTED",
        admin_quote_usd_cents: quoteUsdCents,
        admin_quote_notes: quoteNotes,
        activated_plan_id: plan?.id || null,
        reviewed_by: auth.user.id,
      })
      .eq("id", requestId);

    if (body.activateNow && reqRow.student_id && plan?.id) {
      await admin.from("subscriptions").insert({
        student_id: reqRow.student_id,
        plan_id: plan.id,
        status: "ACTIVE",
        currency: "USD",
        amount_cents: quoteUsdCents,
        classes_remaining: classesPerMonth,
        current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      });
    }

    if (reqRow.user_id) {
      await dispatchNotification({
        userId: reqRow.user_id,
        type: "CUSTOM_PLAN_QUOTED",
        title: "Your Custom Plan Quote is Ready",
        body: `Quote: $${(quoteUsdCents / 100).toFixed(2)}/mo (${classesPerMonth} classes/mo). ${quoteNotes}`,
        actionUrl: "/app/student/plans",
      });
    }

    await recordAuditLog({
      actorUserId: auth.user.id,
      action: "CUSTOM_PLAN_QUOTED",
      targetTable: "custom_plan_requests",
      targetId: requestId,
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "REFUND_PAYMENT") {
    const paymentId = String(body.paymentId || "");
    const { data: pay } = await admin.from("payments").select("*").eq("id", paymentId).single();
    if (!pay) return NextResponse.json({ error: "Payment missing" }, { status: 404 });

    if (pay.provider_payment_id) {
      await paymentAdapter.refundPayment(pay.provider_payment_id, pay.amount_cents);
    }

    await admin
      .from("payments")
      .update({
        status: "REFUNDED",
        refunded_amount_cents: pay.amount_cents,
        refund_reason: String(body.reason || "Admin refund"),
      })
      .eq("id", paymentId);

    await recordAuditLog({
      actorUserId: auth.user.id,
      action: "PAYMENT_REFUNDED",
      targetTable: "payments",
      targetId: paymentId,
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "CREATE_PAYOUT") {
    const teacherId = String(body.teacherId || "");
    const amountCents = Number(body.amountCents || 0);
    const { data: teacher } = await admin
      .from("teachers")
      .select("user_id")
      .eq("id", teacherId)
      .single();
    if (!teacher || amountCents <= 0) {
      return NextResponse.json({ error: "Invalid payout" }, { status: 400 });
    }

    const { data: payout } = await admin
      .from("payouts")
      .insert({
        teacher_id: teacherId,
        amount_cents: amountCents,
        currency: "USD",
        period_start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
        period_end: new Date().toISOString(),
        status: "PAID",
        paid_at: new Date().toISOString(),
        reference_note: String(body.note || "Monthly payout"),
        created_by: auth.user.id,
      })
      .select("id")
      .single();

    await dispatchNotification({
      userId: teacher.user_id,
      type: "PAYOUT_SENT",
      title: `Payout Sent: $${(amountCents / 100).toFixed(2)}`,
      body: "Your monthly teaching payout has been processed.",
      actionUrl: "/app/teacher/earnings",
    });

    await recordAuditLog({
      actorUserId: auth.user.id,
      action: "TEACHER_PAYOUT_PAID",
      targetTable: "payouts",
      targetId: payout?.id,
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "RESOLVE_TICKET") {
    const ticketId = String(body.ticketId || "");
    await admin
      .from("support_tickets")
      .update({
        status: String(body.status || "RESOLVED"),
        admin_notes: String(body.adminNotes || ""),
        assigned_admin_id: auth.user.id,
      })
      .eq("id", ticketId);
    await recordAuditLog({
      actorUserId: auth.user.id,
      action: "TICKET_UPDATED",
      targetTable: "support_tickets",
      targetId: ticketId,
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "RESOLVE_DISPUTE") {
    const disputeId = String(body.disputeId || "");
    await admin
      .from("disputes")
      .update({
        status: String(body.status || "RESOLVED"),
        resolution_notes: String(body.notes || ""),
        resolved_by: auth.user.id,
      })
      .eq("id", disputeId);
    await recordAuditLog({
      actorUserId: auth.user.id,
      action: "DISPUTE_UPDATED",
      targetTable: "disputes",
      targetId: disputeId,
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "BROADCAST_ALERT") {
    const targetRole = String(body.targetRole || "ALL");
    const title = String(body.title || "Platform Announcement");
    const message = String(body.message || "");

    let q = admin.from("users").select("id, email").eq("status", "ACTIVE");
    if (targetRole === "STUDENT" || targetRole === "TEACHER") {
      q = q.eq("role", targetRole);
    }
    const { data: recipients } = await q.limit(500);
    if (recipients && recipients.length > 0) {
      await Promise.all(
        recipients.map((r) =>
          dispatchNotification({
            userId: r.id,
            type: "BROADCAST_ALERT",
            title,
            body: message,
            emailAddress: r.email,
          })
        )
      );
    }
    await recordAuditLog({
      actorUserId: auth.user.id,
      action: "BROADCAST_ALERT",
      targetTable: "notifications",
      details: { targetRole, count: recipients?.length || 0 },
    });
    return NextResponse.json({ ok: true, count: recipients?.length || 0 });
  }

  if (action === "MARK_CONTACT") {
    const contactId = String(body.contactId || "");
    await admin
      .from("contact_messages")
      .update({ status: String(body.status || "READ") })
      .eq("id", contactId);
    await recordAuditLog({
      actorUserId: auth.user.id,
      action: "CONTACT_MARKED",
      targetTable: "contact_messages",
      targetId: contactId,
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "UPSERT_FAQ") {
    const slug = String(body.slug || `faq-${Date.now()}`);
    await admin.from("cms_faq_items").upsert(
      {
        slug,
        category: String(body.category || "Getting Started"),
        question: String(body.question || ""),
        answer: String(body.answer || ""),
        is_published: true,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "slug" }
    );
    await recordAuditLog({
      actorUserId: auth.user.id,
      action: "CMS_FAQ_UPSERT",
      targetTable: "cms_faq_items",
      targetId: slug,
    });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unsupported admin action" }, { status: 400 });
}
