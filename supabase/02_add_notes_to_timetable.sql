-- Add notes column to the timetable table
ALTER TABLE public.timetable ADD COLUMN IF NOT EXISTS notes TEXT;
