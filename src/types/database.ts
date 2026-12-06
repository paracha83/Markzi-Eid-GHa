export type AppRole = 'admin' | 'teacher' | 'accountant';
export type AttendanceStatus = 'present' | 'absent' | 'leave';
export type ContactMethod = 'call' | 'whatsapp';
export type ExamType = 'monthly' | 'quarterly' | 'annual';
export type PaymentMethod = 'cash' | 'bank' | 'jazzcash' | 'easypaisa';
export type DonationType = 'zakat' | 'sadqat' | 'atiyat' | 'general';
export type ExpenseCategory = 'tankhwah' | 'khana' | 'utilities' | 'imarat' | 'kitaben' | 'digar';
export type AnnouncementAudience = 'all' | 'parents' | 'teachers';
export type LanguageCode = 'ur' | 'en';
export type ThemeMode = 'light' | 'dark';

export interface UserProfile {
  id: string;
  full_name: string;
  phone: string | null;
  role: AppRole;
  is_active: boolean;
  created_at: string;
}

export interface MadrasaSettings {
  id: 1;
  madrasa_name: string;
  logo_url: string;
  address: string;
  phone: string;
  country_code: string;
  wa_absent_template: string;
  wa_fee_template: string;
  language: LanguageCode;
  theme: ThemeMode;
  updated_at: string;
}

export interface Teacher {
  id: string;
  full_name: string;
  phone: string;
  subject: string;
  monthly_salary: number;
  profile_id: string | null;
  is_active: boolean;
  joined_on: string;
  created_at: string;
}

export interface MadrasaClass {
  id: string;
  name: string;
  teacher_id: string | null;
  created_at: string;
}

export interface Student {
  id: string;
  admission_no: string;
  full_name: string;
  father_name: string;
  class_id: string;
  phone: string;
  whatsapp_enabled: boolean;
  address: string;
  date_of_birth: string | null;
  photo_url: string | null;
  monthly_fee: number;
  discount: number;
  paras_completed: number;
  is_active: boolean;
  created_at: string;
}

export interface AttendanceRecord {
  id: string;
  student_id: string;
  attendance_date: string;
  status: AttendanceStatus;
  marked_by: string | null;
  created_at: string;
}

export interface TeacherAttendanceRecord {
  id: string;
  teacher_id: string;
  attendance_date: string;
  status: AttendanceStatus;
  created_at: string;
}

export interface AbsenceContact {
  id: string;
  student_id: string;
  contact_date: string;
  method: ContactMethod;
  contacted_by: string | null;
  created_at: string;
}

export interface SabaqRecord {
  id: string;
  student_id: string;
  record_date: string;
  sabaq: string;
  sabqi: string;
  manzil: string;
  recorded_by: string | null;
  created_at: string;
}

export interface Exam {
  id: string;
  name: string;
  exam_type: ExamType;
  class_id: string;
  exam_date: string;
  created_at: string;
}

export interface ExamResult {
  id: string;
  exam_id: string;
  student_id: string;
  subject: string;
  marks_obtained: number;
  total_marks: number;
  created_at: string;
}

export interface TimetableEntry {
  id: string;
  class_id: string;
  teacher_id: string | null;
  day_of_week: number; // 0 = Saturday ... 5 = Thursday
  period_label: string;
  start_time: string;
  end_time: string;
  subject: string;
  created_at: string;
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  audience: AnnouncementAudience;
  is_pinned: boolean;
  send_whatsapp: boolean;
  created_by: string | null;
  created_at: string;
}

export interface FeePayment {
  id: string;
  student_id: string;
  fee_month: string; // YYYY-MM-01
  amount: number;
  payment_method: PaymentMethod;
  receipt_no: string;
  received_by: string | null;
  received_by_name?: string;
  paid_at: string;
  created_at: string;
}

export interface Donation {
  id: string;
  donor_name: string;
  donation_type: DonationType;
  amount: number;
  donation_date: string;
  receipt_no: string;
  note: string;
  created_by: string | null;
  created_at: string;
}

export interface Expense {
  id: string;
  category: ExpenseCategory;
  amount: number;
  expense_date: string;
  note: string;
  created_by: string | null;
  created_at: string;
}

export interface MadrasaDatabase {
  profiles: UserProfile[];
  madrasa_settings: MadrasaSettings;
  teachers: Teacher[];
  classes: MadrasaClass[];
  students: Student[];
  attendance: AttendanceRecord[];
  teacher_attendance: TeacherAttendanceRecord[];
  absence_contacts: AbsenceContact[];
  sabaq_records: SabaqRecord[];
  exams: Exam[];
  exam_results: ExamResult[];
  timetable_entries: TimetableEntry[];
  announcements: Announcement[];
  fee_payments: FeePayment[];
  donations: Donation[];
  expenses: Expense[];
}
