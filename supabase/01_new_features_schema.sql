-- =========================================================================
-- Phase 1: New Database Schema Migration
-- =========================================================================

-- 1. Profiles Table (For TrackMate User ID System)
CREATE TABLE public.profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    trackmate_id TEXT UNIQUE NOT NULL, -- e.g., TM#XXXXX
    username TEXT UNIQUE NOT NULL,     -- e.g., @username
    display_name TEXT,
    study_streak INTEGER DEFAULT 0,
    college TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Timetable / Class Schedule
CREATE TABLE public.timetable (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    subject TEXT NOT NULL,
    day TEXT NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    location TEXT,
    color TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Bill Splits
CREATE TABLE public.bill_splits (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_by UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    total_amount DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Bill Split Members
CREATE TABLE public.bill_split_members (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    split_id UUID REFERENCES public.bill_splits(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    amount DECIMAL(10,2) NOT NULL,
    is_paid BOOLEAN DEFAULT FALSE
);

-- 5. Savings Goals
CREATE TABLE public.savings_goals (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    target_amount DECIMAL(10,2) NOT NULL,
    current_amount DECIMAL(10,2) DEFAULT 0,
    target_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Recurring Expenses (UPI Payment Reminders)
CREATE TABLE public.recurring_expenses (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    due_day INTEGER NOT NULL,
    is_paid BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =========================================================================
-- Row Level Security (RLS) & Policies
-- =========================================================================

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timetable ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bill_splits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bill_split_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.savings_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recurring_expenses ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
CREATE POLICY "Public profiles are viewable by everyone" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert their own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Timetable Policies
CREATE POLICY "Users can manage their own timetable" ON public.timetable FOR ALL USING (auth.uid() = user_id);

-- Bill Splits Policies (Viewable by creator or members)
CREATE POLICY "Users can manage their own bill splits" ON public.bill_splits FOR ALL USING (auth.uid() = created_by);
CREATE POLICY "Members can view bill splits they are part of" ON public.bill_splits FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.bill_split_members WHERE split_id = id AND user_id = auth.uid())
);

-- Bill Split Members Policies
CREATE POLICY "Users can view members of their splits" ON public.bill_split_members FOR SELECT USING (
    user_id = auth.uid() OR EXISTS (SELECT 1 FROM public.bill_splits WHERE id = split_id AND created_by = auth.uid())
);
CREATE POLICY "Creator can manage split members" ON public.bill_split_members FOR ALL USING (
    EXISTS (SELECT 1 FROM public.bill_splits WHERE id = split_id AND created_by = auth.uid())
);
CREATE POLICY "Members can update their own paid status" ON public.bill_split_members FOR UPDATE USING (auth.uid() = user_id);

-- Savings Goals Policies
CREATE POLICY "Users can manage their own savings goals" ON public.savings_goals FOR ALL USING (auth.uid() = user_id);

-- Recurring Expenses Policies
CREATE POLICY "Users can manage their own recurring expenses" ON public.recurring_expenses FOR ALL USING (auth.uid() = user_id);
