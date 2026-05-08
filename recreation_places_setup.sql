-- ══════════════════════════════════════════════════════════
-- MURSHID RECREATION PLACES SCHEMA
-- ══════════════════════════════════════════════════════════
-- Run this in your Supabase SQL Editor to enable full restaurant/recreation management.

CREATE TABLE IF NOT EXISTS public.recreation_places (
    id TEXT PRIMARY KEY,
    category TEXT NOT NULL, -- 'restaurants', 'cafes', 'sports'
    name_en TEXT NOT NULL,
    name_ar TEXT NOT NULL,
    description_en TEXT,
    description_ar TEXT,
    distance_en TEXT,
    distance_ar TEXT,
    price_level INTEGER DEFAULT 1, -- 1, 2, 3
    phone TEXT,
    map_url TEXT,
    image_url TEXT,
    icon_name TEXT, -- Lucide icon name (e.g., 'Coffee', 'Utensils')
    menu JSONB DEFAULT '[]'::jsonb, -- List of items {name, nameAr, price}
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::TEXT, NOW()) NOT NULL
);

-- Enable RLS
ALTER TABLE public.recreation_places ENABLE ROW LEVEL SECURITY;

-- Public Read Access
DROP POLICY IF EXISTS "Public Select Recreation" ON public.recreation_places;
CREATE POLICY "Public Select Recreation" ON public.recreation_places FOR SELECT USING (true);

-- Admin Manage Access (Example: allows if user is authenticated and marked as admin in profiles)
-- Note: Replace with your specific admin check logic if needed.
DROP POLICY IF EXISTS "Admin Manage Recreation" ON public.recreation_places;
CREATE POLICY "Admin Manage Recreation" ON public.recreation_places 
    FOR ALL 
    TO authenticated
    USING (EXISTS (
        SELECT 1 FROM public.profiles 
        WHERE profiles.id = auth.uid() AND profiles.is_admin = TRUE
    ));
