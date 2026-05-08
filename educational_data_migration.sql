-- Migration Script for Murshid Engineering Hub - Educational Data
-- Created: 2026-05-03

-- 1. Create Faculty Table
CREATE TABLE IF NOT EXISTS public.faculty (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    name_ar TEXT NOT NULL,
    title TEXT,
    title_ar TEXT,
    department TEXT,
    specialization TEXT,
    specialization_ar TEXT,
    office TEXT,
    email TEXT,
    teams_link TEXT,
    phone TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::TEXT, NOW()) NOT NULL
);

-- 2. Create Courses Table
CREATE TABLE IF NOT EXISTS public.courses (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL,
    name TEXT NOT NULL,
    name_ar TEXT NOT NULL,
    hours INTEGER DEFAULT 0,
    department TEXT,
    category TEXT, -- math, physics, chemistry, computing, support, culture, arabic, skills, english
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::TEXT, NOW()) NOT NULL
);

-- 3. Create Course Resources Table
CREATE TABLE IF NOT EXISTS public.course_resources (
    id TEXT PRIMARY KEY,
    course_id TEXT REFERENCES public.courses(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    type TEXT NOT NULL, -- summary, book, exam, video
    uploader TEXT DEFAULT 'Admin',
    size TEXT DEFAULT 'N/A',
    url TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::TEXT, NOW()) NOT NULL
);

-- 4. Junction Table for Course Instructors (Many-to-Many)
CREATE TABLE IF NOT EXISTS public.course_instructors (
    course_id TEXT REFERENCES public.courses(id) ON DELETE CASCADE,
    faculty_id TEXT REFERENCES public.faculty(id) ON DELETE CASCADE,
    PRIMARY KEY (course_id, faculty_id)
);

-- Enable RLS
ALTER TABLE public.faculty ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_instructors ENABLE ROW LEVEL SECURITY;

-- Public Select Policies
CREATE POLICY "Public Faculty Select" ON public.faculty FOR SELECT USING (true);
CREATE POLICY "Public Courses Select" ON public.courses FOR SELECT USING (true);
CREATE POLICY "Public Resources Select" ON public.course_resources FOR SELECT USING (true);
CREATE POLICY "Public Course Instructors Select" ON public.course_instructors FOR SELECT USING (true);

-- ==========================================
-- DATA INSERTION
-- ==========================================

-- Insert Faculty
INSERT INTO public.faculty (id, name, name_ar, title, title_ar, department, specialization, specialization_ar, office, email, teams_link) VALUES
('1', 'Dr. Ahmad Al-Khatib', 'د. أحمد الخطيب', 'Associate Professor', 'أستاذ مشارك', 'Computer Engineering', 'Artificial Intelligence', 'الذكاء الاصطناعي', 'E-204', 'ahmad.khatib@bau.edu.jo', 'https://teams.microsoft.com/l/chat/0/0?users=ahmad.khatib@bau.edu.jo'),
('2', 'Dr. Layla Mansour', 'د. ليلى منصور', 'Professor', 'أستاذ', 'Electrical Engineering', 'Power Systems', 'أنظمة القوى', 'E-118', 'layla.mansour@bau.edu.jo', 'https://teams.microsoft.com/l/chat/0/0?users=layla.mansour@bau.edu.jo'),
('3', 'Dr. Omar Haddad', 'د. عمر حداد', 'Assistant Professor', 'أستاذ مساعد', 'Civil Engineering', 'Structural Analysis', 'التحليل الإنشائي', 'C-301', 'omar.haddad@bau.edu.jo', 'https://teams.microsoft.com/l/chat/0/0?users=omar.haddad@bau.edu.jo'),
('4', 'Dr. Sara Nimri', 'د. سارة النمري', 'Associate Professor', 'أستاذ مشارك', 'Mechanical Engineering', 'Thermodynamics', 'الديناميكا الحرارية', 'M-210', 'sara.nimri@bau.edu.jo', 'https://teams.microsoft.com/l/chat/0/0?users=sara.nimri@bau.edu.jo'),
('5', 'Dr. Yousef Saleh', 'د. يوسف صالح', 'Professor', 'أستاذ', 'Chemical Engineering', 'Process Design', 'تصميم العمليات', 'Ch-105', 'yousef.saleh@bau.edu.jo', 'https://teams.microsoft.com/l/chat/0/0?users=yousef.saleh@bau.edu.jo'),
('6', 'Dr. Rana Awad', 'د. رنا عوض', 'Assistant Professor', 'أستاذ مساعد', 'Industrial Engineering', 'Operations Research', 'بحوث العمليات', 'I-220', 'rana.awad@bau.edu.jo', 'https://teams.microsoft.com/l/chat/0/0?users=rana.awad@bau.edu.jo'),
('7', 'Dr. Khalid Tarawneh', 'د. خالد الطراونة', 'Associate Professor', 'أستاذ مشارك', 'Computer Engineering', 'Embedded Systems', 'الأنظمة المدمجة', 'E-208', 'khalid.t@bau.edu.jo', 'https://teams.microsoft.com/l/chat/0/0?users=khalid.t@bau.edu.jo'),
('8', 'Dr. Hala Zoubi', 'د. هلا الزعبي', 'Professor', 'أستاذ', 'Civil Engineering', 'Geotechnical Engineering', 'هندسة جيوتقنية', 'C-310', 'hala.zoubi@bau.edu.jo', 'https://teams.microsoft.com/l/chat/0/0?users=hala.zoubi@bau.edu.jo')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, name_ar = EXCLUDED.name_ar, title = EXCLUDED.title, title_ar = EXCLUDED.title_ar, department = EXCLUDED.department, specialization = EXCLUDED.specialization, specialization_ar = EXCLUDED.specialization_ar, office = EXCLUDED.office, email = EXCLUDED.email, teams_link = EXCLUDED.teams_link;

-- Insert Courses
INSERT INTO public.courses (id, code, name, name_ar, hours, department, category) VALUES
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
('c3', 'EE 241', 'Circuit Analysis I', 'تحليل الدوائر 1', 3, 'Electrical Engineering', 'physics'),
('e2', 'EE 202', 'Electric Circuits II', 'دوائر كهربائية 2', 3, 'Electrical Engineering', 'physics'),
('c5', 'ME 221', 'Thermodynamics', 'الديناميكا الحرارية', 3, 'Mechanical Engineering', 'physics'),
('c7', 'CHE 201', 'Mass & Energy Balances', 'موازين المادة والطاقة', 3, 'Chemical Engineering', 'physics'),
('c8', 'IE 301', 'Operations Research', 'بحوث العمليات', 3, 'Industrial Engineering', 'math'),
('technical_writing', 'ENG 201', 'Technical Writing & Prof. Ethics', 'الكتابة التقنية والأخلاقيات المهنية', 3, 'General', 'english'),
('engineering_workshop', 'ME 101', 'Engineering Workshops', 'المشاغل الهندسية', 1, 'Mechanical Engineering', 'computing'),
('ce_surveying', 'CE 221', 'Surveying', 'المساحة', 3, 'Civil Engineering', 'physics'),
('ce_dynamics', 'CE 212', 'Dynamics', 'ديناميكا', 3, 'Civil Engineering', 'physics'),
('ce_fluids', 'CE 341', 'Fluid Mechanics', 'ميكانيكا الموائع', 3, 'Civil Engineering', 'physics'),
('ce_strength', 'CE 213', 'Strength of Materials', 'مقاومة المواد', 3, 'Civil Engineering', 'physics'),
('ce_structural1', 'CE 311', 'Structural Analysis I', 'تحليل إنشائي 1', 3, 'Civil Engineering', 'physics'),
('ce_roads', 'CE 321', 'Road Engineering', 'هندسة الطرق', 3, 'Civil Engineering', 'physics'),
('ce_traffic', 'CE 322', 'Traffic Engineering', 'هندسة المرور', 3, 'Civil Engineering', 'physics'),
('ce_geology', 'CE 201', 'Engineering Geology', 'جيولوجيا الهندسة', 3, 'Civil Engineering', 'physics'),
('sports_health', 'SH 101', 'Sports and Health', 'رياضة وصحة', 3, 'General', 'culture')
ON CONFLICT (id) DO UPDATE SET code = EXCLUDED.code, name = EXCLUDED.name, name_ar = EXCLUDED.name_ar, hours = EXCLUDED.hours, department = EXCLUDED.department, category = EXCLUDED.category;

-- Insert Course Resources (Samples and Data)
INSERT INTO public.course_resources (id, course_id, title, type, uploader, size, url) VALUES
-- AR 99
('ar99-s1', 'ar99', 'ملخص مادة عربي 99', 'summary', 'Admin', 'N/A', 'https://drive.google.com/file/d/1UyIABN-iUlQPWh65p9BwA8pHuDtG8hXP/view'),
('ar99-s2', 'ar99', 'ملخص عربي 99 (1)', 'summary', 'Admin', 'N/A', 'https://drive.google.com/file/d/1NL9sXK87ARClPgX_cXwPq49x1O84ZYWG/view'),
('ar99-s3', 'ar99', 'دفتر عربي 99', 'summary', 'Admin', 'N/A', 'https://drive.google.com/file/d/1tAhFr5U4oIWDkqB4fmx2DQMmue6Bombp/view'),
('ar99-b1', 'ar99', 'كتاب عربي 99', 'book', 'Admin', 'N/A', 'https://drive.google.com/file/d/1mgvHBsozvFgj146jMNpWTaCrRKH-iwOD/view'),

-- Caliphs
('cal-s1', 'caliphs', 'مادة خلفاء راشدين', 'summary', 'Admin', 'N/A', 'https://drive.google.com/file/d/1MMBsyHdts_l78T1tAqyaAL5pndNUenmm/view'),
('cal-s2', 'caliphs', 'ملخص د. مختار خلفاء', 'summary', 'Admin', 'N/A', 'https://drive.google.com/file/d/1MPBKSwZAT1uKiu9JT4n3eIS_rPEw0foC/view'),
('cal-e1', 'caliphs', 'أسئلة سنوات ميد أونلاين', 'exam', 'Admin', 'N/A', 'https://drive.google.com/file/d/1cg4IyGc44ogBrxADCNtmrflLWuMm_2LF/view'),
('cal-e2', 'caliphs', 'بنك أسئلة خلفاء راشدين', 'exam', 'Admin', 'N/A', 'https://drive.google.com/file/d/1udag-V_90WV6KAzVlt1WnC01MTVeLu3l/view'),
('cal-e3', 'caliphs', 'تجميعة أسئلة خلفاء (2020)', 'exam', 'Admin', 'N/A', 'https://drive.google.com/file/d/1l3Embb3Ub3Ubt__0fPSVqFwVGjhohUKz/view'),
('cal-b1', 'caliphs', 'كتاب خلفاء', 'book', 'Admin', 'N/A', 'https://drive.google.com/file/d/1eM1bhS1cGg4EuXYXX6v18RlFAyp3LRq_/view'),

-- MATH 102 (c2)
('c2-v1', 'c2', 'شرح الدكتور كامل فليفل', 'video', 'د. كامل فليفل', 'Playlist', 'https://youtube.com/playlist?list=PLSr-OUj6vInu6gHD6q3LBd5jP-3LWuWtc'),
('c2-v2', 'c2', 'شرح المهندس أنس أبو زهرة', 'video', 'م. أنس أبو زهرة', 'Playlist', 'https://youtube.com/playlist?list=PLvuToPs04FnBwmv5vOWbN__6ZWHriciZP'),
('c2-s1', 'c2', 'دفتر د. كامل - فاينال', 'summary', 'Admin', 'N/A', 'https://drive.google.com/uc?export=download&id=1FDabYCfLB5dW5E3_YTZmRnNqxHvElheo'),
('c2-s2', 'c2', 'دفتر د. كامل - ميد', 'summary', 'Admin', 'N/A', 'https://drive.google.com/uc?export=download&id=1Zmr_Vv250vGMgTB9KdSrnbicMr8C07Is'),
('c2-e1', 'c2', 'ميد كالكولاس 2 - 2021', 'exam', 'Admin', 'N/A', 'https://drive.google.com/uc?export=download&id=1JM2Sve0ULFdGZRbE8L1w3gwV0iPkdmEl'),
('c2-b1', 'c2', 'كتاب Calculus Early Transcendentals', 'book', 'Admin', 'N/A', 'https://drive.google.com/uc?export=download&id=1kZBYI2NYYSGpww5Iw-d5DR175S18aJuq'),

-- PHYS 101 (p101)
('p1-v1', 'p101', 'شرح الدكتور أحمد عوض الله - منهاج Serway', 'video', 'د. أحمد عوض الله', 'Playlist', 'https://youtube.com/playlist?list=PLxRkgs4bYI6_CQSgywl7YKsjI6HT_8blD'),
('p1-e1', 'p101', 'فيزياء 1 - فيرست', 'exam', 'Admin', 'N/A', 'https://drive.google.com/uc?export=download&id=1pl0g-sovdJRJ5Y5smbrUC8VTKUsfxSiN'),
('p1-s1', 'p101', 'ملخص فيزياء 1 (السنافر)', 'summary', 'Admin', 'N/A', 'https://drive.google.com/uc?export=download&id=1ldLtBR-EyTdnCdeZh56RAu7kwh-aa56A'),

-- PHYS 102 (p102)
('p2-v1', 'p102', 'شرح الدكتور أحمد عوض الله - فيزياء 102', 'video', 'د. أحمد عوض الله', 'Playlist', 'https://youtube.com/playlist?list=PLxRkgs4bYI6_pOSOfl-JPRTxgziqUnWtP'),
('p2-v2', 'p102', 'شرح الأستاذ وسيم الحوامدة - فيزياء 2', 'video', 'أ. وسيم الحوامدة', 'Playlist', 'https://youtube.com/playlist?list=PL6H-waMaCjslq5jI461s9JUfwJ5IIWZYd&si=S8rwqMbYtJqzfgOi'),
('p2-e1', 'p102', 'ميد 2021 ورقي - سنافر البوليتكنك', 'exam', 'Admin', 'N/A', 'https://drive.google.com/uc?export=download&id=1Y97pxQ97oChYTfowr1kaCukR0Lkz1GP0'),
-- Circuit Analysis I (c3)
('c3-v1', 'c3', 'شرح محمود من CNE - تحليل الدوائر 1', 'video', 'م. محمود (CNE)', 'Playlist', 'https://youtu.be/e9Ss8qFsuhk?si=4AaCLlz-51aoh5h4'),
('c3-v2', 'c3', 'شرح المصري - تحليل الدوائر 1', 'video', 'المصري', 'Playlist', 'https://youtu.be/IBvXO-UU4l8?si=X2sQM6vm286afbIm'),
('c3-v3', 'c3', 'شرح رامي حسن - تحليل الدوائر 1', 'video', 'رامي حسن', 'Playlist', 'https://youtu.be/j2PE4JsyJ8c?si=mxf92Jcikc6NvUlK'),
-- Electric Circuits II (e2)
('e2-v1', 'e2', 'شرح أحمد خواجا - دوائر كهربائية 2', 'video', 'أحمد خواجا', 'Video', 'https://youtu.be/LXfplIyFEpI?si=0IFCcR_vLUznRWDi')
-- ... (More resources would follow, but this covers the structure and initial samples)
ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title, type = EXCLUDED.type, uploader = EXCLUDED.uploader, size = EXCLUDED.size, url = EXCLUDED.url;

-- Insert Course-Instructor relationships
INSERT INTO public.course_instructors (course_id, faculty_id) VALUES
('programming_cpp', '1'),
('c4', '3'),
('c4', '8'),
('c5', '4'),
('c7', '5'),
('c8', '6'),
('ee201', '6')
ON CONFLICT DO NOTHING;
