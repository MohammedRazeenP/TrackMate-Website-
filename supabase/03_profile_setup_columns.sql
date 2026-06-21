-- Add new profile setup columns to the profiles table
-- These support the multi-step signup flow (Step 2: Profile Setup)

ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS display_name TEXT,
ADD COLUMN IF NOT EXISTS course TEXT,
ADD COLUMN IF NOT EXISTS year_of_study TEXT;

-- Add a comment for documentation
COMMENT ON COLUMN public.profiles.display_name IS 'User preferred display name or nickname';
COMMENT ON COLUMN public.profiles.course IS 'Academic course/stream e.g. B.Tech, BCA, MBA';
COMMENT ON COLUMN public.profiles.year_of_study IS 'Year of study e.g. 1st Year, 2nd Year';
