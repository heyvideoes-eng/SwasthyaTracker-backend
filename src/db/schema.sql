-- ═══════════════════════════════════════════════════════════════
-- SLUM HEALTH TRACKER — SUPABASE DATABASE SCHEMA
-- Run this in Supabase SQL Editor
-- ═══════════════════════════════════════════════════════════════

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── USERS ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  phone           VARCHAR(15) UNIQUE NOT NULL,
  name            VARCHAR(100),
  date_of_birth   DATE,
  gender          VARCHAR(10) CHECK (gender IN ('male', 'female', 'other')),
  aadhaar_last4   VARCHAR(4),
  ayushman_id     VARCHAR(30),
  village         VARCHAR(100),
  district        VARCHAR(100),
  state           VARCHAR(50),
  pincode         VARCHAR(6),
  language        VARCHAR(10) DEFAULT 'hindi' CHECK (language IN ('hindi', 'marathi', 'english')),
  blood_group     VARCHAR(5),
  expo_push_token TEXT,
  is_active       BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ─── OTP TABLE (temporary, cleaned by cron) ─────────────────────────────────
CREATE TABLE IF NOT EXISTS otp_codes (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  phone       VARCHAR(15) NOT NULL,
  code        VARCHAR(6) NOT NULL,
  expires_at  TIMESTAMPTZ NOT NULL,
  used        BOOLEAN DEFAULT FALSE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ─── HEALTH RECORDS ──────────────────────────────────────────────────────────
CREATE TYPE health_record_type AS ENUM (
  'blood_pressure', 'blood_sugar', 'weight', 'height',
  'temperature', 'pulse', 'oxygen_saturation', 'hemoglobin'
);

CREATE TABLE IF NOT EXISTS health_records (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type          health_record_type NOT NULL,
  value         NUMERIC(8,2) NOT NULL,
  value_second  NUMERIC(8,2),          -- for BP: systolic/diastolic
  unit          VARCHAR(20) NOT NULL,
  notes         TEXT,
  recorded_at   TIMESTAMPTZ DEFAULT NOW(),
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ─── VACCINATIONS ────────────────────────────────────────────────────────────
CREATE TYPE vaccination_status AS ENUM ('scheduled', 'completed', 'missed', 'upcoming');

CREATE TABLE IF NOT EXISTS vaccinations (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vaccine_name    VARCHAR(100) NOT NULL,
  dose_number     INT DEFAULT 1,
  total_doses     INT DEFAULT 1,
  scheduled_date  DATE,
  completed_date  DATE,
  facility_name   VARCHAR(200),
  batch_number    VARCHAR(50),
  administered_by VARCHAR(100),
  status          vaccination_status DEFAULT 'upcoming',
  notes           TEXT,
  certificate_url TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ─── GOVERNMENT SCHEMES ──────────────────────────────────────────────────────
CREATE TYPE scheme_category AS ENUM (
  'insurance', 'maternal', 'child', 'nutrition',
  'vaccination', 'mental_health', 'elderly', 'disability', 'general'
);

CREATE TABLE IF NOT EXISTS government_schemes (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name            VARCHAR(200) NOT NULL,
  short_name      VARCHAR(50),
  description     TEXT NOT NULL,
  description_hi  TEXT,                -- Hindi translation
  description_mr  TEXT,                -- Marathi translation
  category        scheme_category NOT NULL,
  eligibility     TEXT,
  benefits        TEXT,
  apply_url       TEXT,
  helpline        VARCHAR(20),
  icon_name       VARCHAR(50),
  is_active       BOOLEAN DEFAULT TRUE,
  launched_at     DATE,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ─── USER SCHEME ENROLLMENTS ─────────────────────────────────────────────────
CREATE TYPE enrollment_status AS ENUM ('eligible', 'applied', 'enrolled', 'rejected');

CREATE TABLE IF NOT EXISTS user_schemes (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scheme_id         UUID NOT NULL REFERENCES government_schemes(id),
  enrollment_status enrollment_status DEFAULT 'eligible',
  card_number       VARCHAR(50),
  enrolled_at       TIMESTAMPTZ,
  notes             TEXT,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, scheme_id)
);

-- ─── NOTIFICATIONS ───────────────────────────────────────────────────────────
CREATE TYPE notification_type AS ENUM (
  'vaccination_reminder', 'scheme_update', 'health_alert',
  'appointment', 'government_notice', 'general'
);

CREATE TABLE IF NOT EXISTS notifications (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID REFERENCES users(id) ON DELETE CASCADE,  -- NULL = broadcast
  title       VARCHAR(200) NOT NULL,
  body        TEXT NOT NULL,
  type        notification_type DEFAULT 'general',
  data        JSONB,
  read        BOOLEAN DEFAULT FALSE,
  sent_push   BOOLEAN DEFAULT FALSE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ─── ASHA WORKERS ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS asha_workers (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        VARCHAR(100) NOT NULL,
  phone       VARCHAR(15) UNIQUE NOT NULL,
  area_code   VARCHAR(20),
  village     VARCHAR(100),
  district    VARCHAR(100),
  state       VARCHAR(50),
  is_active   BOOLEAN DEFAULT TRUE,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ─── APPOINTMENTS ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS appointments (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  asha_worker_id  UUID REFERENCES asha_workers(id),
  title           VARCHAR(200) NOT NULL,
  facility_name   VARCHAR(200),
  appointment_date TIMESTAMPTZ NOT NULL,
  status          VARCHAR(20) DEFAULT 'scheduled',
  notes           TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ─── ROW LEVEL SECURITY ──────────────────────────────────────────────────────
ALTER TABLE users           ENABLE ROW LEVEL SECURITY;
ALTER TABLE health_records  ENABLE ROW LEVEL SECURITY;
ALTER TABLE vaccinations    ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_schemes    ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications   ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments    ENABLE ROW LEVEL SECURITY;

-- Users can only see/edit their own data
CREATE POLICY "users_own_data" ON users
  FOR ALL USING (id = auth.uid()::uuid);

CREATE POLICY "health_own_data" ON health_records
  FOR ALL USING (user_id = auth.uid()::uuid);

CREATE POLICY "vaccinations_own_data" ON vaccinations
  FOR ALL USING (user_id = auth.uid()::uuid);

CREATE POLICY "user_schemes_own" ON user_schemes
  FOR ALL USING (user_id = auth.uid()::uuid);

CREATE POLICY "notifications_own" ON notifications
  FOR ALL USING (user_id = auth.uid()::uuid OR user_id IS NULL);

CREATE POLICY "appointments_own" ON appointments
  FOR ALL USING (user_id = auth.uid()::uuid);

-- Government schemes are public readable
CREATE POLICY "schemes_public_read" ON government_schemes
  FOR SELECT USING (TRUE);

-- ASHA workers are public readable
CREATE POLICY "asha_public_read" ON asha_workers
  FOR SELECT USING (TRUE);

-- ─── INDEXES ─────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_health_records_user  ON health_records(user_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_vaccinations_user    ON vaccinations(user_id, scheduled_date);
CREATE INDEX IF NOT EXISTS idx_notifications_user   ON notifications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_otp_phone            ON otp_codes(phone, expires_at);

-- ─── UPDATED_AT TRIGGER ──────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER users_updated_at           BEFORE UPDATE ON users           FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER vaccinations_updated_at    BEFORE UPDATE ON vaccinations    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ─── SEED: GOVERNMENT SCHEMES ────────────────────────────────────────────────
INSERT INTO government_schemes (name, short_name, description, description_hi, category, eligibility, benefits, apply_url, helpline, icon_name) VALUES

('Ayushman Bharat Pradhan Mantri Jan Arogya Yojana', 'PMJAY',
 'World''s largest health insurance scheme providing coverage up to ₹5 lakh per family per year for secondary and tertiary hospitalization.',
 'आयुष्मान भारत — प्रति परिवार ₹5 लाख तक स्वास्थ्य बीमा।',
 'insurance', 'BPL families as per SECC 2011 data. No cap on family size.',
 '₹5 lakh health cover per family. Cashless treatment at empanelled hospitals.',
 'https://pmjay.gov.in', '14555', 'shield-check'),

('Janani Suraksha Yojana', 'JSY',
 'Safe motherhood intervention promoting institutional delivery among pregnant women from BPL households.',
 'जननी सुरक्षा योजना — संस्थागत प्रसव पर नकद सहायता।',
 'maternal', 'All pregnant women from BPL/SC/ST families.',
 'Cash assistance ₹1400 (rural) / ₹1000 (urban) on institutional delivery.',
 'https://nhm.gov.in/jsy', '104', 'heart'),

('Mission Indradhanush', 'MI',
 'Universal immunization programme targeting children and pregnant women with 12 vaccines.',
 'मिशन इंद्रधनुष — बच्चों और गर्भवती महिलाओं के लिए टीकाकरण।',
 'vaccination', 'Children 0-2 years and pregnant women.',
 'Free vaccination against 12 diseases at government health centers.',
 'https://nhm.gov.in/mission-indradhanush', '1800-180-1104', 'syringe'),

('POSHAN Abhiyaan', 'POSHAN',
 'National Nutrition Mission to reduce stunting, undernutrition, and anemia among children and women.',
 'पोषण अभियान — कुपोषण और एनीमिया को कम करने का राष्ट्रीय मिशन।',
 'nutrition', 'Children 0-6 years, pregnant women, lactating mothers.',
 'Nutritional supplements, growth monitoring, counseling at AWC centers.',
 'https://poshanabhiyaan.gov.in', '1800-11-8004', 'leaf'),

('Pradhan Mantri Surakshit Matritva Abhiyan', 'PMSMA',
 'Free antenatal care on the 9th of every month at government health facilities.',
 'पीएमएसएमए — हर महीने 9 तारीख को मुफ्त प्रसव पूर्व जाँच।',
 'maternal', 'All pregnant women.',
 'Free ANC checkup including blood tests, BP, weight on 9th of every month.',
 'https://pmsma.nhp.gov.in', '104', 'calendar-check'),

('Rashtriya Bal Swasthya Karyakram', 'RBSK',
 'Child health screening program for 4D conditions: Defects at birth, Deficiencies, Diseases, Developmental delays.',
 'आरबीएसके — 0-18 वर्ष बच्चों की स्वास्थ्य जाँच और उपचार।',
 'child', 'Children 0-18 years.',
 'Free screening, referral and treatment for 30+ conditions including heart defects, cleft lip.',
 'https://nhm.gov.in/rbsk', '104', 'baby'),

('PM Jan Aushadhi Yojana', 'PMJAY-Drug',
 'Affordable generic medicines at Jan Aushadhi Kendras across India.',
 'जन औषधि केंद्र — सस्ती जेनेरिक दवाइयाँ।',
 'general', 'All citizens.',
 'Up to 50-90% cheaper generic medicines at over 10,000 PM Jan Aushadhi Kendras.',
 'https://janaushadhi.gov.in', '1800-11-8040', 'pill');
