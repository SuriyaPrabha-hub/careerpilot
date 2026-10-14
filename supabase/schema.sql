-- ============================================================================
-- CareerPilot AI - Supabase Database Schema
-- Paste this script into your Supabase Dashboard -> SQL Editor and hit 'RUN'
-- ============================================================================

-- 1. Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Table: API Usage Logs (Tracks per-token expenditure and $5 budget telemetry)
CREATE TABLE IF NOT EXISTS api_usage_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    feature VARCHAR(100) NOT NULL,
    provider VARCHAR(50) DEFAULT 'claude',
    model VARCHAR(100) NOT NULL,
    input_tokens INTEGER DEFAULT 0,
    output_tokens INTEGER DEFAULT 0,
    total_tokens INTEGER DEFAULT 0,
    cost_usd NUMERIC(10, 6) DEFAULT 0.000000,
    latency_ms INTEGER DEFAULT 0,
    status VARCHAR(50) DEFAULT 'SUCCESS',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Index for fast aggregation & real-time analytics
CREATE INDEX IF NOT EXISTS idx_api_usage_logs_created ON api_usage_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_api_usage_logs_provider ON api_usage_logs (provider, model);

-- 3. Table: Resumes (Stores analyzed candidate profiles & ATS scores)
CREATE TABLE IF NOT EXISTS resumes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    candidate_name VARCHAR(255),
    detected_role VARCHAR(255),
    ats_score INTEGER CHECK (ats_score >= 0 AND ats_score <= 100),
    ats_rating VARCHAR(100),
    summary TEXT,
    skills JSONB,
    strengths JSONB,
    improvements JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Table: Job Matches (Stores multi-job rankings and keyword gaps)
CREATE TABLE IF NOT EXISTS job_matches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    resume_id UUID REFERENCES resumes(id) ON DELETE CASCADE,
    job_title VARCHAR(255) NOT NULL,
    company VARCHAR(255),
    match_percentage INTEGER CHECK (match_percentage >= 0 AND match_percentage <= 100),
    fit_badge VARCHAR(50),
    matched_skills JSONB,
    missing_skills JSONB,
    tailoring_recommendation TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. Table: Interview Sessions (Stores practice mock questions and AI grades)
CREATE TABLE IF NOT EXISTS interview_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    target_role VARCHAR(255),
    question TEXT NOT NULL,
    candidate_answer TEXT,
    score_out_of_10 INTEGER CHECK (score_out_of_10 >= 0 AND score_out_of_10 <= 10),
    feedback JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable Row Level Security (RLS)
ALTER TABLE api_usage_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE resumes ENABLE ROW LEVEL SECURITY;
ALTER TABLE job_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE interview_sessions ENABLE ROW LEVEL SECURITY;

-- Allow public read/write for demo (or configure authenticated user policies)
CREATE POLICY "Allow public read/insert on api_usage_logs" ON api_usage_logs FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public read/insert on resumes" ON resumes FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public read/insert on job_matches" ON job_matches FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow public read/insert on interview_sessions" ON interview_sessions FOR ALL USING (true) WITH CHECK (true);
