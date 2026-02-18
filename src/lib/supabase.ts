import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: 'therapist' | 'patient';
  phone?: string;
  date_of_birth?: string;
  created_at: string;
  updated_at: string;
}

export interface Service {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: 'physiotherapy' | 'personal_training';
  order_index: number;
  created_at: string;
  detailed_description?: string;
  benefits?: string[];
  indications?: string[];
  typical_duration?: string;
  image_url?: string;
}

export interface Exercise {
  id: string;
  title: string;
  description: string;
  video_url: string;
  thumbnail_url?: string;
  duration_minutes?: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface PatientExercise {
  id: string;
  patient_id: string;
  exercise_id: string;
  assigned_by?: string;
  notes?: string;
  sets?: number;
  repetitions?: number;
  assigned_at: string;
  exercise?: Exercise;
}

export interface Appointment {
  id: string;
  patient_id: string;
  therapist_id: string;
  appointment_date: string;
  duration_minutes: number;
  service_type?: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  notes?: string;
  created_at: string;
  updated_at: string;
  patient?: Profile;
  therapist?: Profile;
}

export interface PatientRecord {
  id: string;
  patient_id: string;
  therapist_id: string;
  diagnosis: string;
  symptoms: string[];
  treatment_goals: string[];
  medical_history: string;
  current_medication: string;
  notes: string;
  status: 'active' | 'completed' | 'paused';
  created_at: string;
  updated_at: string;
  therapist?: Profile;
}
