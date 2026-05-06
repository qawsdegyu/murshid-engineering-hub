-- ══════════════════════════════════════════════════════════
-- MURSHID DATABASE RECOVERY & SYNC SCRIPT
-- ══════════════════════════════════════════════════════════
-- This script fixes missing tables (like 'ads') and ensures all schemas
-- match the latest Admin Dashboard requirements.
-- Run this in the Supabase SQL Editor.

-- 1. ADS TABLE (Missing in current schema)
CREATE TABLE IF NOT EXISTS public.ads (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  advertiser_name TEXT NOT NULL,
  banner_url TEXT NOT NULL,
  target_url TEXT NOT NULL,
  placement TEXT NOT NULL, -- 'top_banner', 'sidebar', 'vault_banner', etc.
  end_date DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::TEXT, NOW()) NOT NULL
);

-- 2. PROFESSORS TABLE
CREATE TABLE IF NOT EXISTS public.professors (
  id TEXT PRIMARY KEY,
  name_en TEXT NOT NULL,
  name_ar TEXT,
  rank_ar TEXT,
  department TEXT,
  office_hours TEXT,
  office_number TEXT,
  email TEXT,
  teams_link TEXT,
  image_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::TEXT, NOW()) NOT NULL
);

-- 3. BUILDINGS TABLE (Syncing with Admin CMS)
CREATE TABLE IF NOT EXISTS public.buildings (
  id TEXT PRIMARY KEY,
  name_en TEXT NOT NULL,
  name_ar TEXT,
  tag_en TEXT,
  tag_ar TEXT,
  image_url TEXT,
  map_url TEXT,
  is_featured BOOLEAN DEFAULT FALSE,
  tags TEXT[], -- Array of search keywords
  floors JSONB, -- Floor plans and room items
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::TEXT, NOW()) NOT NULL
);

-- 4. RECREATION PLACES (Restaurants/Cafes)
CREATE TABLE IF NOT EXISTS public.recreation_places (
  id TEXT PRIMARY KEY,
  name_en TEXT NOT NULL,
  name_ar TEXT,
  category TEXT DEFAULT 'restaurants',
  distance_en TEXT,
  distance_ar TEXT,
  price_level INTEGER DEFAULT 1,
  image_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::TEXT, NOW()) NOT NULL
);

-- 5. MAJORS TABLE
CREATE TABLE IF NOT EXISTS public.majors (
  id TEXT PRIMARY KEY,
  name_en TEXT NOT NULL,
  name_ar TEXT,
  price_competitive NUMERIC,
  price_parallel NUMERIC,
  image_url TEXT,
  study_plan_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::TEXT, NOW()) NOT NULL
);

-- 6. COURSES TABLE
CREATE TABLE IF NOT EXISTS public.courses (
  id TEXT PRIMARY KEY,
  name_en TEXT NOT NULL,
  name_ar TEXT,
  code TEXT,
  credit_hours INTEGER DEFAULT 3,
  major_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::TEXT, NOW()) NOT NULL
);

-- 7. RESOURCES TABLE (Study Materials)
CREATE TABLE IF NOT EXISTS public.resources (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  course_id TEXT,
  type TEXT, -- 'summary', 'book', 'exam', 'video'
  file_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::TEXT, NOW()) NOT NULL
);

-- 8. ENABLE RLS FOR ALL NEW TABLES
ALTER TABLE public.ads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.professors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.buildings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recreation_places ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.majors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;

-- 9. PUBLIC READ POLICIES
-- Anyone can view these contents
DO $$ 
BEGIN
    EXECUTE 'CREATE POLICY "Public Read Ads" ON public.ads FOR SELECT USING (TRUE)';
    EXECUTE 'CREATE POLICY "Public Read Professors" ON public.professors FOR SELECT USING (TRUE)';
    EXECUTE 'CREATE POLICY "Public Read Buildings" ON public.buildings FOR SELECT USING (TRUE)';
    EXECUTE 'CREATE POLICY "Public Read Recreation" ON public.recreation_places FOR SELECT USING (TRUE)';
    EXECUTE 'CREATE POLICY "Public Read Majors" ON public.majors FOR SELECT USING (TRUE)';
    EXECUTE 'CREATE POLICY "Public Read Courses" ON public.courses FOR SELECT USING (TRUE)';
    EXECUTE 'CREATE POLICY "Public Read Resources" ON public.resources FOR SELECT USING (TRUE)';
EXCEPTION WHEN OTHERS THEN 
    RAISE NOTICE 'Policies might already exist, skipping creation.';
END $$;

-- 10. ADMIN WRITE POLICIES (Example for Ads - repeat for others if needed)
-- Note: Replace the email list with ALLOWED_ADMINS from your admin.ts if you want specific email security
-- For now, we allow authenticated users to attempt writes, but RLS should be further refined in dashboard.
CREATE POLICY "Admins can manage ads" ON public.ads 
  FOR ALL USING (auth.jwt()->>'email' IN ('mocvskhfssr@gmail.com', 'mohammedsaqer151@gmail.com'));

-- Repeat for other tables to ensure Admin CMS works
CREATE POLICY "Admins can manage professors" ON public.professors 
  FOR ALL USING (auth.jwt()->>'email' IN ('mocvskhfssr@gmail.com', 'mohammedsaqer151@gmail.com'));

CREATE POLICY "Admins can manage buildings" ON public.buildings 
  FOR ALL USING (auth.jwt()->>'email' IN ('mocvskhfssr@gmail.com', 'mohammedsaqer151@gmail.com'));
