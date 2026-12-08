-- Qari Online Initial PostgreSQL Schema
-- Custom Auth (NO Supabase Auth), UUID PKs, UTC timestamptz, Exclusion constraints, Partial indexes

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "btree_gist";

-- Enums
CREATE TYPE user_role AS ENUM ('STUDENT', 'TEACHER', 'SUPER_ADMIN');
CREATE TYPE user_status AS ENUM ('PENDING_VERIFICATION', 'ACTIVE', 'SUSPENDED', 'DELETED');
CREATE TYPE teacher_status AS ENUM ('PENDING_KYC', 'KYC_REVIEW', 'RETEST_REQUIRED', 'ACTIVE', 'REJECTED', 'SUSPENDED');
CREATE TYPE gender_type AS ENUM ('MALE', 'FEMALE');
CREATE TYPE booking_status AS ENUM ('SCHEDULED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'NO_SHOW');
CREATE TYPE subscription_status AS ENUM ('TRIALING', 'ACTIVE', 'PAST_DUE', 'CANCELLED', 'EXPIRED');
CREATE TYPE payment_status AS ENUM ('PENDING', 'SUCCEEDED', 'FAILED', 'REFUNDED', 'DISPUTED');
CREATE TYPE payout_status AS ENUM ('PENDING', 'PROCESSING', 'PAID', 'FAILED');
CREATE TYPE kyc_attempt_status AS ENUM ('IN_PROGRESS', 'SUBMITTED', 'APPROVED', 'REJECTED', 'RETEST_REQUESTED', 'EXPIRED');
CREATE TYPE kyc_question_type AS ENUM ('AUDIO_RECITATION', 'PRONUNCIATION_MCQ', 'TAJWEED_MCQ');
CREATE TYPE document_type AS ENUM ('IJAZAH', 'HAFIZ_CERT', 'TAJWEED_CERT', 'ID_VERIFICATION', 'OTHER');
CREATE TYPE ticket_status AS ENUM ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED');
CREATE TYPE custom_plan_status AS ENUM ('PENDING', 'QUOTED', 'ACCEPTED', 'DECLINED');
CREATE TYPE dispute_status AS ENUM ('OPEN', 'INVESTIGATING', 'RESOLVED', 'CLOSED');

-- 1. Users & Custom Auth Sessions
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'STUDENT',
  status user_status NOT NULL DEFAULT 'PENDING_VERIFICATION',
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  email_verified_at TIMESTAMPTZ,
  timezone TEXT NOT NULL DEFAULT 'UTC',
  preferred_currency TEXT NOT NULL DEFAULT 'USD' CHECK (preferred_currency IN ('USD', 'GBP', 'CAD', 'AUD', 'AED')),
  locale TEXT NOT NULL DEFAULT 'en-US',
  avatar_url TEXT,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  refresh_token_hash TEXT NOT NULL UNIQUE,
  family_id UUID NOT NULL DEFAULT gen_random_uuid(),
  user_agent TEXT,
  ip_address TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE auth_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  purpose TEXT NOT NULL CHECK (purpose IN ('EMAIL_VERIFY', 'PASSWORD_RESET')),
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE rate_limits (
  key TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL DEFAULT 1,
  window_start TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  blocked_until TIMESTAMPTZ
);

-- 2. Students & Children (Parent-managed profiles + COPPA/UK Children's Code consent)
CREATE TABLE students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  account_type TEXT NOT NULL DEFAULT 'ADULT' CHECK (account_type IN ('ADULT', 'PARENT')),
  phone TEXT,
  country TEXT,
  parental_consent_accepted BOOLEAN NOT NULL DEFAULT FALSE,
  parental_consent_at TIMESTAMPTZ,
  parental_consent_ip TEXT,
  trial_used BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE children (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  age INTEGER NOT NULL CHECK (age >= 3 AND age <= 18),
  level TEXT NOT NULL DEFAULT 'Beginner' CHECK (level IN ('Beginner', 'Nazra', 'Tajweed', 'Hifz', 'Arabic')),
  goal TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Teachers & KYC
CREATE TABLE teachers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  gender gender_type NOT NULL,
  bio TEXT NOT NULL DEFAULT '',
  headline TEXT NOT NULL DEFAULT '',
  languages TEXT[] NOT NULL DEFAULT ARRAY['English', 'Arabic'],
  specialties TEXT[] NOT NULL DEFAULT ARRAY['Nazra', 'Tajweed'],
  qualifications TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  hourly_rate_usd_cents INTEGER NOT NULL DEFAULT 1500 CHECK (hourly_rate_usd_cents >= 500 AND hourly_rate_usd_cents <= 20000),
  years_experience INTEGER NOT NULL DEFAULT 1 CHECK (years_experience >= 0 AND years_experience <= 60),
  teaches_kids BOOLEAN NOT NULL DEFAULT TRUE,
  teaches_adults BOOLEAN NOT NULL DEFAULT TRUE,
  status teacher_status NOT NULL DEFAULT 'PENDING_KYC',
  kyc_rejection_reason TEXT,
  kyc_approved_at TIMESTAMPTZ,
  kyc_approved_by UUID REFERENCES users(id),
  rating_avg NUMERIC(3,2) NOT NULL DEFAULT 0.00,
  rating_count INTEGER NOT NULL DEFAULT 0,
  cover_image_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE teacher_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  doc_type document_type NOT NULL,
  title TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size_bytes INTEGER NOT NULL CHECK (file_size_bytes > 0 AND file_size_bytes <= 10485760),
  virus_scan_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (virus_scan_status IN ('PENDING', 'CLEAN', 'INFECTED')),
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE kyc_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_type kyc_question_type NOT NULL,
  topic TEXT NOT NULL,
  prompt_en TEXT NOT NULL,
  arabic_text TEXT,
  highlighted_segment TEXT,
  audio_sample_url TEXT,
  options JSONB, -- array of { id, label } for MCQs; null for AUDIO_RECITATION
  correct_option_id TEXT, -- never sent to client
  difficulty TEXT NOT NULL DEFAULT 'STANDARD' CHECK (difficulty IN ('FOUNDATION', 'STANDARD', 'ADVANCED')),
  is_placeholder BOOLEAN NOT NULL DEFAULT TRUE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE kyc_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  attempt_number INTEGER NOT NULL CHECK (attempt_number BETWEEN 1 AND 3),
  question_ids UUID[] NOT NULL,
  status kyc_attempt_status NOT NULL DEFAULT 'IN_PROGRESS',
  mcq_score INTEGER,
  mcq_total INTEGER,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  submitted_at TIMESTAMPTZ,
  reviewed_by UUID REFERENCES users(id),
  reviewed_at TIMESTAMPTZ,
  reviewer_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (teacher_id, attempt_number)
);

CREATE TABLE kyc_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES kyc_attempts(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES kyc_questions(id) ON DELETE CASCADE,
  selected_option_id TEXT,
  is_correct BOOLEAN,
  audio_storage_path TEXT,
  audio_duration_seconds INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (attempt_id, question_id)
);

-- 4. Plans, Subscriptions, Custom Plans
CREATE TABLE plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  monthly_price_usd_cents INTEGER NOT NULL CHECK (monthly_price_usd_cents >= 0),
  country_prices JSONB NOT NULL DEFAULT '{}'::JSONB, -- { "GBP": 1200, "CAD": 2000, "AUD": 2300, "AED": 5500 }
  classes_per_month INTEGER NOT NULL CHECK (classes_per_month >= 1),
  class_duration_minutes INTEGER NOT NULL DEFAULT 30 CHECK (class_duration_minutes IN (25, 30, 45, 60)),
  features JSONB NOT NULL DEFAULT '[]'::JSONB,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_custom BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  plan_id UUID NOT NULL REFERENCES plans(id),
  status subscription_status NOT NULL DEFAULT 'ACTIVE',
  currency TEXT NOT NULL DEFAULT 'USD',
  amount_cents INTEGER NOT NULL,
  classes_remaining INTEGER NOT NULL DEFAULT 0,
  current_period_start TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  current_period_end TIMESTAMPTZ NOT NULL,
  cancel_at_period_end BOOLEAN NOT NULL DEFAULT FALSE,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE custom_plan_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES students(id) ON DELETE SET NULL,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  contact_name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  children_count INTEGER NOT NULL CHECK (children_count >= 1 AND children_count <= 20),
  classes_per_week INTEGER NOT NULL CHECK (classes_per_week >= 1 AND classes_per_week <= 21),
  subjects TEXT[] NOT NULL,
  monthly_budget_usd INTEGER,
  timezone TEXT NOT NULL,
  notes TEXT,
  status custom_plan_status NOT NULL DEFAULT 'PENDING',
  admin_quote_usd_cents INTEGER,
  admin_quote_notes TEXT,
  activated_plan_id UUID REFERENCES plans(id),
  reviewed_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Availability, Bookings, LiveKit Class Sessions
CREATE TABLE availability (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6), -- 0 = Sunday
  start_minute INTEGER NOT NULL CHECK (start_minute >= 0 AND start_minute < 1440),
  end_minute INTEGER NOT NULL CHECK (end_minute > start_minute AND end_minute <= 1440),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE class_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  child_id UUID REFERENCES children(id) ON DELETE SET NULL,
  subscription_id UUID REFERENCES subscriptions(id) ON DELETE SET NULL,
  is_trial BOOLEAN NOT NULL DEFAULT FALSE,
  subject TEXT NOT NULL DEFAULT 'Tajweed',
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 30 CHECK (duration_minutes IN (20, 25, 30, 45, 60)),
  status booking_status NOT NULL DEFAULT 'SCHEDULED',
  livekit_room_name TEXT NOT NULL UNIQUE,
  cancellation_reason TEXT,
  cancelled_by UUID REFERENCES users(id),
  reminder_24h_sent BOOLEAN NOT NULL DEFAULT FALSE,
  reminder_1h_sent BOOLEAN NOT NULL DEFAULT FALSE,
  reminder_10m_sent BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (end_time > start_time),
  -- Prevent double booking per teacher on active bookings
  EXCLUDE USING gist (
    teacher_id WITH =,
    tstzrange(start_time, end_time, '[)') WITH &&
  ) WHERE (status IN ('SCHEDULED', 'CONFIRMED', 'IN_PROGRESS'))
);

CREATE TABLE class_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL UNIQUE REFERENCES class_bookings(id) ON DELETE CASCADE,
  livekit_room_name TEXT NOT NULL,
  teacher_joined_at TIMESTAMPTZ,
  student_joined_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  attendance_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (attendance_status IN ('PENDING', 'PRESENT', 'STUDENT_ABSENT', 'TEACHER_ABSENT')),
  teacher_notes TEXT,
  recording_consent_given BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Student Progress, Homework, Reviews
CREATE TABLE student_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  child_id UUID REFERENCES children(id) ON DELETE CASCADE,
  teacher_id UUID REFERENCES teachers(id) ON DELETE SET NULL,
  booking_id UUID REFERENCES class_bookings(id) ON DELETE SET NULL,
  surah_number INTEGER NOT NULL CHECK (surah_number BETWEEN 1 AND 114),
  ayah_number INTEGER NOT NULL CHECK (ayah_number >= 1),
  page_number INTEGER NOT NULL DEFAULT 1 CHECK (page_number BETWEEN 1 AND 604),
  tajweed_topic TEXT,
  lesson_notes TEXT,
  rating_score INTEGER CHECK (rating_score BETWEEN 1 AND 5),
  is_checkpoint BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE homework (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  child_id UUID REFERENCES children(id) ON DELETE CASCADE,
  teacher_id UUID NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES class_bookings(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  instructions TEXT NOT NULL,
  surah_number INTEGER,
  ayah_range TEXT,
  due_date TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  student_submission_notes TEXT,
  teacher_feedback TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL UNIQUE REFERENCES class_bookings(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  teacher_id UUID NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Payments, Payouts, Disputes
CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  subscription_id UUID REFERENCES subscriptions(id) ON DELETE SET NULL,
  amount_cents INTEGER NOT NULL CHECK (amount_cents >= 0),
  currency TEXT NOT NULL DEFAULT 'USD',
  status payment_status NOT NULL DEFAULT 'PENDING',
  provider TEXT NOT NULL DEFAULT 'stripe',
  provider_payment_id TEXT,
  refunded_amount_cents INTEGER NOT NULL DEFAULT 0,
  refund_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE payouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  currency TEXT NOT NULL DEFAULT 'USD',
  period_start TIMESTAMPTZ NOT NULL,
  period_end TIMESTAMPTZ NOT NULL,
  status payout_status NOT NULL DEFAULT 'PENDING',
  reference_note TEXT,
  paid_at TIMESTAMPTZ,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE disputes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID REFERENCES class_bookings(id) ON DELETE SET NULL,
  payment_id UUID REFERENCES payments(id) ON DELETE SET NULL,
  raised_by_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  status dispute_status NOT NULL DEFAULT 'OPEN',
  resolution_notes TEXT,
  resolved_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Notifications & Push Tokens
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  action_url TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  read_at TIMESTAMPTZ,
  sent_push BOOLEAN NOT NULL DEFAULT FALSE,
  sent_email BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE notification_preferences (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  class_reminders BOOLEAN NOT NULL DEFAULT TRUE,
  homework_updates BOOLEAN NOT NULL DEFAULT TRUE,
  booking_updates BOOLEAN NOT NULL DEFAULT TRUE,
  billing_alerts BOOLEAN NOT NULL DEFAULT TRUE,
  marketing_updates BOOLEAN NOT NULL DEFAULT FALSE,
  push_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  email_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE push_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  platform TEXT NOT NULL DEFAULT 'web',
  user_agent TEXT,
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Help Bot Chat, Support Tickets, Contact Messages, Audit Log, Learn Sync
CREATE TABLE chat_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  anonymous_id TEXT NOT NULL,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  visitor_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
  sender TEXT NOT NULL CHECK (sender IN ('USER', 'BOT', 'AGENT')),
  content TEXT NOT NULL,
  matched_faq_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  chat_session_id UUID REFERENCES chat_sessions(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  contact TEXT NOT NULL,
  topic TEXT NOT NULL,
  message TEXT NOT NULL,
  status ticket_status NOT NULL DEFAULT 'OPEN',
  assigned_admin_id UUID REFERENCES users(id),
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW', 'READ', 'REPLIED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE learn_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id TEXT NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  score INTEGER,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, lesson_id)
);

CREATE TABLE cms_faq_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_table TEXT NOT NULL,
  target_id TEXT,
  details JSONB NOT NULL DEFAULT '{}'::JSONB,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes on every FK + query composite indexes + partial indexes for pending items
CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_auth_tokens_user_id ON auth_tokens(user_id);
CREATE INDEX idx_children_student_id ON children(student_id);
CREATE INDEX idx_teachers_status ON teachers(status);
CREATE INDEX idx_teachers_pending_kyc ON teachers(created_at) WHERE status IN ('PENDING_KYC', 'KYC_REVIEW');
CREATE INDEX idx_teacher_docs_teacher_id ON teacher_documents(teacher_id);
CREATE INDEX idx_kyc_attempts_teacher_id ON kyc_attempts(teacher_id);
CREATE INDEX idx_kyc_attempts_pending ON kyc_attempts(submitted_at) WHERE status = 'SUBMITTED';
CREATE INDEX idx_kyc_answers_attempt_id ON kyc_answers(attempt_id);
CREATE INDEX idx_kyc_answers_question_id ON kyc_answers(question_id);
CREATE INDEX idx_subscriptions_student_id ON subscriptions(student_id);
CREATE INDEX idx_subscriptions_plan_id ON subscriptions(plan_id);
CREATE INDEX idx_subscriptions_status_created ON subscriptions(status, created_at);
CREATE INDEX idx_custom_plans_student_id ON custom_plan_requests(student_id);
CREATE INDEX idx_custom_plans_pending ON custom_plan_requests(created_at) WHERE status = 'PENDING';
CREATE INDEX idx_availability_teacher_id ON availability(teacher_id);
CREATE INDEX idx_bookings_teacher_start ON class_bookings(teacher_id, start_time);
CREATE INDEX idx_bookings_student_start ON class_bookings(student_id, start_time);
CREATE INDEX idx_bookings_child_id ON class_bookings(child_id);
CREATE INDEX idx_bookings_subscription_id ON class_bookings(subscription_id);
CREATE INDEX idx_bookings_status_created ON class_bookings(status, created_at);
CREATE INDEX idx_bookings_upcoming_reminders ON class_bookings(start_time) WHERE status IN ('SCHEDULED', 'CONFIRMED');
CREATE INDEX idx_progress_student_child ON student_progress(student_id, child_id, created_at DESC);
CREATE INDEX idx_progress_teacher_id ON student_progress(teacher_id);
CREATE INDEX idx_homework_student_id ON homework(student_id);
CREATE INDEX idx_homework_teacher_id ON homework(teacher_id);
CREATE INDEX idx_reviews_teacher_id ON reviews(teacher_id);
CREATE INDEX idx_reviews_student_id ON reviews(student_id);
CREATE INDEX idx_payments_student_id ON payments(student_id);
CREATE INDEX idx_payments_subscription_id ON payments(subscription_id);
CREATE INDEX idx_payments_status_created ON payments(status, created_at);
CREATE INDEX idx_payouts_teacher_id ON payouts(teacher_id);
CREATE INDEX idx_payouts_pending ON payouts(created_at) WHERE status = 'PENDING';
CREATE INDEX idx_disputes_status_created ON disputes(status, created_at);
CREATE INDEX idx_notifications_user_unread ON notifications(user_id, created_at DESC) WHERE read_at IS NULL;
CREATE INDEX idx_push_tokens_user_id ON push_tokens(user_id);
CREATE INDEX idx_chat_sessions_anon ON chat_sessions(anonymous_id);
CREATE INDEX idx_chat_sessions_user_id ON chat_sessions(user_id);
CREATE INDEX idx_chat_messages_session ON chat_messages(session_id, created_at);
CREATE INDEX idx_support_tickets_open ON support_tickets(created_at) WHERE status IN ('OPEN', 'IN_PROGRESS');
CREATE INDEX idx_contact_messages_new ON contact_messages(created_at) WHERE status = 'NEW';
CREATE INDEX idx_audit_log_actor ON audit_log(actor_user_id, created_at DESC);
CREATE INDEX idx_audit_log_created ON audit_log(created_at DESC);
