-- Murshid Engineering Hub - Database Schema and Data Migration
-- Run this script in the Supabase SQL Editor

-- 1. Create Courses Table
CREATE TABLE IF NOT EXISTS public.courses (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL,
    name_en TEXT NOT NULL,
    name_ar TEXT NOT NULL,
    credit_hours INTEGER DEFAULT 3,
    department TEXT,
    category TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Create Resources Table (Matching user's Supabase screenshot)
CREATE TABLE IF NOT EXISTS public.resources (
    id TEXT PRIMARY KEY,
    course_id TEXT REFERENCES public.courses(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    type TEXT NOT NULL, -- 'summary', 'book', 'exam', 'video'
    uploader TEXT DEFAULT 'Admin',
    size TEXT DEFAULT 'N/A',
    url TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Enable RLS
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;

-- 4. Create Policies (Public Read Access)
DROP POLICY IF EXISTS "Public Read Access for Courses" ON public.courses;
CREATE POLICY "Public Read Access for Courses" ON public.courses FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public Read Access for Resources" ON public.resources;
CREATE POLICY "Public Read Access for Resources" ON public.resources FOR SELECT USING (true);

-- 5. Insert Initial Courses Data from mockData.ts
INSERT INTO public.courses (id, code, name_en, name_ar, credit_hours, department, category) VALUES
('c6', 'MATH 101', 'Calculus I', 'تفاضل وتكامل 1', 3, 'General', 'math'),
('c2', 'MATH 102', 'Calculus II', 'تفاضل وتكامل 2', 3, 'General', 'math'),
('stat101', 'STAT 101', 'Probability & Statistics', 'الاحتمالات والإحصاء', 3, 'General', 'math'),
('numerical', 'MATH 301', 'Numerical Techniques', 'تقنيات عددية', 3, 'General', 'math'),
('linear_algebra', 'MATH 201', 'Linear Algebra', 'جبر خطي', 3, 'General', 'math'),
('diff_eq', 'MATH 203', 'Differential Equations I', 'معادلات تفاضلية 1', 3, 'General', 'math'),
('p101', 'PHYS 101', 'Physics I', 'فيزياء 1', 3, 'General', 'physics'),
('plab101', 'PHYS 111', 'Physics Lab I', 'مختبر فيزياء 1', 1, 'General', 'physics'),
('c4', 'CE 211', 'Statics', 'الاستاتيكا', 3, 'Civil Engineering', 'physics'),
('p102', 'PHYS 102', 'Physics II', 'فيزياء 2', 3, 'General', 'physics'),
('plab102', 'PHYS 112', 'Physics Lab 2', 'مختبر الفيزياء العامة 2', 1, 'General', 'physics'),
('chem101', 'CHEM 101', 'General Chemistry', 'كيمياء عامة', 3, 'General', 'chemistry'),
('chemlab101', 'CHEM 111', 'Chemistry Lab 1', 'مختبر الكيمياء العامة 1', 1, 'General', 'chemistry'),
('cs99', 'CS 99', 'Remedial Computer', 'حاسوب استدراكي', 0, 'General', 'computing'),
('cs101', 'CS 101', 'Computer Skills', 'مهارات الحاسوب', 3, 'General', 'computing'),
('engineering_drawing', 'ME 102', 'Engineering Drawing', 'رسم هندسي', 2, 'Mechanical Engineering', 'computing'),
('programming_cpp', 'CPE 150', 'Computer Programming for Engineers (C++)', 'البرمجة للمهندسين (C++)', 3, 'Computer Engineering', 'computing'),
('ee201', 'EE 201', 'Engineering Economy', 'الاقتصاد الهندسي', 3, 'Industrial Engineering', 'support'),
('national_studies', 'NS 101', 'National Studies', 'التربية الوطنية', 3, 'General', 'culture'),
('islamic_culture', 'IS 101', 'Islamic Culture', 'الثقافة الإسلامية', 3, 'General', 'culture'),
('caliphs', 'IS 102', 'Rightly Guided Caliphs', 'خلفاء راشدين', 3, 'General', 'culture'),
('isl101', 'ISL 101', 'Islam and Life', 'إسلام وحياة', 3, 'General', 'culture'),
('ar99', 'AR 99', 'Remedial Arabic', 'عربي استدراكي', 3, 'General', 'arabic'),
('applied_arabic', 'AR 101', 'Applied Arabic', 'اللغة العربية التطبيقية', 3, 'General', 'arabic'),
('entrepreneurship', 'ENT 101', 'Innovation & Entrepreneurship', 'الابتكار والريادة', 3, 'General', 'skills'),
('military_science', 'MIL 101', 'Military Science', 'العلوم العسكرية', 3, 'General', 'skills'),
('eng99', 'ENG 99', 'English 99', 'إنجليزي 99', 3, 'General', 'english'),
('english101', 'ENG 101', 'English Communication Skills I', 'اللغة الإنجليزية 1', 3, 'General', 'english'),
('english102', 'ENG 102', 'English Communication Skills II', 'اللغة الإنجليزية 2', 3, 'General', 'english'),
('technical_writing', 'ENG 201', 'Technical Writing & Prof. Ethics', 'الكتابة التقنية والأخلاقيات المهنية', 3, 'General', 'english'),
('engineering_workshop', 'ME 101', 'Engineering Workshops', 'المشاغل الهندسية', 1, 'Mechanical Engineering', 'computing')
ON CONFLICT (id) DO UPDATE SET 
    code = EXCLUDED.code, 
    name_en = EXCLUDED.name_en, 
    name_ar = EXCLUDED.name_ar, 
    credit_hours = EXCLUDED.credit_hours, 
    department = EXCLUDED.department, 
    category = EXCLUDED.category;

-- 6. Insert Initial Resources Data (Partial Sample)
-- Note: All resources from mockData.ts should be inserted here. 
-- I will provide the full resource list in a separate command or include it if not too long.

INSERT INTO public.resources (id, course_id, title, type, uploader, size, url) VALUES
('ar99-s1', 'ar99', 'ملخص مادة عربي 99', 'summary', 'Admin', 'N/A', 'https://drive.google.com/file/d/1UyIABN-iUlQPWh65p9BwA8pHuDtG8hXP/view'),
('ar99-s2', 'ar99', 'ملخص عربي 99 (1)', 'summary', 'Admin', 'N/A', 'https://drive.google.com/file/d/1NL9sXK87ARClPgX_cXwPq49x1O84ZYWG/view'),
('ar99-b1', 'ar99', 'كتاب عربي 99', 'book', 'Admin', 'N/A', 'https://drive.google.com/file/d/1mgvHBsozvFgj146jMNpWTaCrRKH-iwOD/view'),
('cal-s1', 'caliphs', 'مادة خلفاء راشدين', 'summary', 'Admin', 'N/A', 'https://drive.google.com/file/d/1MMBsyHdts_l78T1tAqyaAL5pndNUenmm/view'),
('cal-e1', 'caliphs', 'أسئلة سنوات ميد أونلاين', 'exam', 'Admin', 'N/A', 'https://drive.google.com/file/d/1cg4IyGc44ogBrxADCNtmrflLWuMm_2LF/view'),
('c2-v1', 'c2', 'شرح الدكتور كامل فليفل', 'video', 'د. كامل فليفل', 'Playlist', 'https://youtube.com/playlist?list=PLSr-OUj6vInu6gHD6q3LBd5jP-3LWuWtc'),
('p1-v1', 'p101', 'شرح الدكتور أحمد عوض الله', 'video', 'د. أحمد عوض الله', 'Playlist', 'https://youtube.com/playlist?list=PLxRkgs4bYI6_CQSgywl7YKsjI6HT_8blD')
ON CONFLICT (id) DO UPDATE SET 
    title = EXCLUDED.title, 
    type = EXCLUDED.type, 
    uploader = EXCLUDED.uploader, 
    size = EXCLUDED.size, 
    url = EXCLUDED.url;
