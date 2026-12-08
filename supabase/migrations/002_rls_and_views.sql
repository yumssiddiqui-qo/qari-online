-- Row-Level Security (RLS) & Admin KPI Materialized View
-- Custom JWT claims signed with SUPABASE_JWT_SECRET: { "user_id": "<uuid>", "role": "STUDENT|TEACHER|SUPER_ADMIN" }

CREATE OR REPLACE FUNCTION public.current_user_id() RETURNS UUID AS $$
  SELECT NULLIF(current_setting('request.jwt.claims', true)::jsonb ->> 'user_id', '')::UUID;
$$ LANGUAGE SQL STABLE;

CREATE OR REPLACE FUNCTION public.current_user_role() RETURNS TEXT AS $$
  SELECT COALESCE(current_setting('request.jwt.claims', true)::jsonb ->> 'role', 'ANON');
$$ LANGUAGE SQL STABLE;

-- Enable RLS on ALL tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE auth_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE children ENABLE ROW LEVEL SECURITY;
ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE teacher_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE kyc_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE kyc_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE kyc_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_plan_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE class_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE class_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE student_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE homework ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE payouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE disputes ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE learn_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE cms_faq_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

-- Public read policies for non-sensitive catalog/marketing data
CREATE POLICY "plans_public_read" ON plans FOR SELECT USING (is_active = TRUE);
CREATE POLICY "teachers_public_verified_read" ON teachers FOR SELECT USING (status = 'ACTIVE');
CREATE POLICY "availability_public_read" ON availability FOR SELECT USING (
  is_active = TRUE AND EXISTS (SELECT 1 FROM teachers t WHERE t.id = availability.teacher_id AND t.status = 'ACTIVE')
);
CREATE POLICY "reviews_public_read" ON reviews FOR SELECT USING (is_published = TRUE);
CREATE POLICY "faq_public_read" ON cms_faq_items FOR SELECT USING (is_published = TRUE);

-- User self policies (service role handles privileged writes)
CREATE POLICY "users_self_select" ON users FOR SELECT USING (id = public.current_user_id() OR public.current_user_role() = 'SUPER_ADMIN');
CREATE POLICY "students_self_select" ON students FOR SELECT USING (user_id = public.current_user_id() OR public.current_user_role() = 'SUPER_ADMIN');
CREATE POLICY "children_parent_select" ON children FOR SELECT USING (
  EXISTS (SELECT 1 FROM students s WHERE s.id = children.student_id AND s.user_id = public.current_user_id())
  OR public.current_user_role() = 'SUPER_ADMIN'
);

CREATE POLICY "teacher_self_select" ON teachers FOR SELECT USING (user_id = public.current_user_id() OR public.current_user_role() = 'SUPER_ADMIN');
CREATE POLICY "teacher_docs_self_select" ON teacher_documents FOR SELECT USING (
  EXISTS (SELECT 1 FROM teachers t WHERE t.id = teacher_documents.teacher_id AND t.user_id = public.current_user_id())
  OR public.current_user_role() = 'SUPER_ADMIN'
);
CREATE POLICY "kyc_attempts_self_select" ON kyc_attempts FOR SELECT USING (
  EXISTS (SELECT 1 FROM teachers t WHERE t.id = kyc_attempts.teacher_id AND t.user_id = public.current_user_id())
  OR public.current_user_role() = 'SUPER_ADMIN'
);
CREATE POLICY "kyc_answers_self_select" ON kyc_answers FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM kyc_attempts ka
    JOIN teachers t ON t.id = ka.teacher_id
    WHERE ka.id = kyc_answers.attempt_id AND t.user_id = public.current_user_id()
  )
  OR public.current_user_role() = 'SUPER_ADMIN'
);

-- Bookings & sessions: only booked student, booked teacher, or super admin
CREATE POLICY "bookings_participant_select" ON class_bookings FOR SELECT USING (
  EXISTS (SELECT 1 FROM students s WHERE s.id = class_bookings.student_id AND s.user_id = public.current_user_id())
  OR EXISTS (SELECT 1 FROM teachers t WHERE t.id = class_bookings.teacher_id AND t.user_id = public.current_user_id())
  OR public.current_user_role() = 'SUPER_ADMIN'
);

CREATE POLICY "class_sessions_participant_select" ON class_sessions FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM class_bookings cb
    LEFT JOIN students s ON s.id = cb.student_id
    LEFT JOIN teachers t ON t.id = cb.teacher_id
    WHERE cb.id = class_sessions.booking_id
      AND (s.user_id = public.current_user_id() OR t.user_id = public.current_user_id())
  )
  OR public.current_user_role() = 'SUPER_ADMIN'
);

CREATE POLICY "progress_participant_select" ON student_progress FOR SELECT USING (
  EXISTS (SELECT 1 FROM students s WHERE s.id = student_progress.student_id AND s.user_id = public.current_user_id())
  OR EXISTS (SELECT 1 FROM teachers t WHERE t.id = student_progress.teacher_id AND t.user_id = public.current_user_id())
  OR public.current_user_role() = 'SUPER_ADMIN'
);

CREATE POLICY "homework_participant_select" ON homework FOR SELECT USING (
  EXISTS (SELECT 1 FROM students s WHERE s.id = homework.student_id AND s.user_id = public.current_user_id())
  OR EXISTS (SELECT 1 FROM teachers t WHERE t.id = homework.teacher_id AND t.user_id = public.current_user_id())
  OR public.current_user_role() = 'SUPER_ADMIN'
);

CREATE POLICY "subscriptions_self_select" ON subscriptions FOR SELECT USING (
  EXISTS (SELECT 1 FROM students s WHERE s.id = subscriptions.student_id AND s.user_id = public.current_user_id())
  OR public.current_user_role() = 'SUPER_ADMIN'
);

CREATE POLICY "payments_self_select" ON payments FOR SELECT USING (
  EXISTS (SELECT 1 FROM students s WHERE s.id = payments.student_id AND s.user_id = public.current_user_id())
  OR public.current_user_role() = 'SUPER_ADMIN'
);

CREATE POLICY "payouts_teacher_select" ON payouts FOR SELECT USING (
  EXISTS (SELECT 1 FROM teachers t WHERE t.id = payouts.teacher_id AND t.user_id = public.current_user_id())
  OR public.current_user_role() = 'SUPER_ADMIN'
);

CREATE POLICY "notifications_self_select" ON notifications FOR SELECT USING (
  user_id = public.current_user_id() OR public.current_user_role() = 'SUPER_ADMIN'
);
CREATE POLICY "notification_prefs_self_select" ON notification_preferences FOR SELECT USING (
  user_id = public.current_user_id() OR public.current_user_role() = 'SUPER_ADMIN'
);
CREATE POLICY "push_tokens_self_select" ON push_tokens FOR SELECT USING (
  user_id = public.current_user_id() OR public.current_user_role() = 'SUPER_ADMIN'
);
CREATE POLICY "learn_progress_self_select" ON learn_progress FOR SELECT USING (
  user_id = public.current_user_id() OR public.current_user_role() = 'SUPER_ADMIN'
);

-- Admin-only tables (service role bypasses RLS; explicit admin read policies)
CREATE POLICY "audit_admin_select" ON audit_log FOR SELECT USING (public.current_user_role() = 'SUPER_ADMIN');
CREATE POLICY "contact_admin_select" ON contact_messages FOR SELECT USING (public.current_user_role() = 'SUPER_ADMIN');
CREATE POLICY "tickets_owner_or_admin" ON support_tickets FOR SELECT USING (
  user_id = public.current_user_id() OR public.current_user_role() = 'SUPER_ADMIN'
);
CREATE POLICY "custom_plans_owner_or_admin" ON custom_plan_requests FOR SELECT USING (
  user_id = public.current_user_id() OR public.current_user_role() = 'SUPER_ADMIN'
);
CREATE POLICY "disputes_owner_or_admin" ON disputes FOR SELECT USING (
  raised_by_user_id = public.current_user_id() OR public.current_user_role() = 'SUPER_ADMIN'
);

-- Materialized View for Admin KPI Dashboard
CREATE MATERIALIZED VIEW admin_kpi_summary AS
SELECT
  COALESCE((
    SELECT SUM(p.monthly_price_usd_cents)
    FROM subscriptions sub
    JOIN plans p ON p.id = sub.plan_id
    WHERE sub.status = 'ACTIVE'
  ), 0)::BIGINT AS mrr_usd_cents,
  (SELECT COUNT(*) FROM subscriptions WHERE status = 'ACTIVE')::INTEGER AS active_subscriptions,
  (SELECT COUNT(DISTINCT student_id) FROM class_bookings WHERE created_at >= NOW() - INTERVAL '30 days')::INTEGER AS active_students_30d,
  (SELECT COUNT(*) FROM class_bookings WHERE start_time >= DATE_TRUNC('week', NOW()) AND start_time < DATE_TRUNC('week', NOW()) + INTERVAL '7 days' AND status != 'CANCELLED')::INTEGER AS classes_this_week,
  (SELECT COUNT(*) FROM teachers WHERE status IN ('PENDING_KYC', 'KYC_REVIEW'))::INTEGER AS pending_kyc_count,
  (SELECT COUNT(*) FROM custom_plan_requests WHERE status = 'PENDING')::INTEGER AS pending_custom_plans,
  (SELECT COUNT(*) FROM support_tickets WHERE status IN ('OPEN', 'IN_PROGRESS'))::INTEGER AS open_support_tickets,
  NOW() AS refreshed_at;

CREATE OR REPLACE FUNCTION refresh_admin_kpis() RETURNS VOID AS $$
BEGIN
  REFRESH MATERIALIZED VIEW admin_kpi_summary;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
