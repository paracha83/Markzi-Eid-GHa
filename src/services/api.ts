import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import type {
  AbsenceContact,
  Announcement,
  AppRole,
  AttendanceRecord,
  AttendanceStatus,
  ContactMethod,
  Donation,
  Exam,
  ExamResult,
  Expense,
  FeePayment,
  MadrasaClass,
  MadrasaDatabase,
  MadrasaSettings,
  PaymentMethod,
  SabaqRecord,
  Student,
  Teacher,
  TeacherAttendanceRecord,
  TimetableEntry,
  UserProfile,
} from '../types/database';

const DEFAULT_SETTINGS: MadrasaSettings = {
  id: 1,
  madrasa_name: 'Markazi Eidgah Sharif',
  logo_url: '/logo/logo-full-color.png',
  address: '',
  phone: '',
  country_code: '92',
  wa_absent_template:
    'Assalamu alaikum {father} sahab. Aap ka bacha {student} ({class}) aaj {date} ko {madrasa} mein ghair hazir hai. Barae meherbani khairiyat ki ittila dein.',
  wa_fee_template:
    'Assalamu alaikum {father} sahab. {student} ki {month} ki fees Rs {amount} baqaya hai. Barae meherbani ada farma dein. Jazakallah. - {madrasa}',
  language: 'ur',
  theme: 'light',
  updated_at: new Date().toISOString(),
};

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

function requireSupabase() {
  if (!isSupabaseConfigured()) {
    throw new Error('Database connect nahi hai');
  }
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Database connect nahi hai');
  }
  return client;
}

function throwIfError(error: { message: string } | null, fallbackMessage: string) {
  if (error) {
    throw new Error(error.message || fallbackMessage);
  }
}

export async function resolveStudentPhotoSignedUrl(photoPathOrUrl: string | null): Promise<string | null> {
  if (!photoPathOrUrl) return null;
  if (photoPathOrUrl.startsWith('http://') || photoPathOrUrl.startsWith('https://') || photoPathOrUrl.startsWith('/')) {
    return photoPathOrUrl;
  }
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const { data, error } = await supabase.storage
    .from('student-photos')
    .createSignedUrl(photoPathOrUrl, 3600);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}

export const madrasaApi = {
  async login(email: string, password: string): Promise<{ user: UserProfile; email: string | null }> {
    const supabase = requireSupabase();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error || !data.user) {
      throw new Error('Email ya password durust nahi');
    }

    const { data: profile, error: profileErr } = await supabase
      .from('profiles')
      .select('id, full_name, phone, role, is_active, created_at')
      .eq('id', data.user.id)
      .single();

    if (profileErr || !profile) {
      await supabase.auth.signOut();
      throw new Error('Aap ka account faal nahi hai. Mohtamim se rabta karein.');
    }

    const typedProfile = profile as UserProfile;
    if (!typedProfile.is_active) {
      await supabase.auth.signOut();
      throw new Error('Aap ka account faal nahi hai. Mohtamim se rabta karein.');
    }

    return {
      user: typedProfile,
      email: data.user.email ?? null,
    };
  },

  async signOut(): Promise<void> {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    await supabase.auth.signOut();
  },

  async getCurrentSessionProfile(): Promise<{ user: UserProfile | null; email: string | null; inactiveMessage: string | null }> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { user: null, email: null, inactiveMessage: null };
    }
    const { data: sessionData } = await supabase.auth.getSession();
    const sessionUser = sessionData.session?.user;
    if (!sessionUser) {
      return { user: null, email: null, inactiveMessage: null };
    }

    const { data: profile, error } = await supabase
      .from('profiles')
      .select('id, full_name, phone, role, is_active, created_at')
      .eq('id', sessionUser.id)
      .single();

    if (error || !profile) {
      await supabase.auth.signOut();
      return {
        user: null,
        email: null,
        inactiveMessage: 'Aap ka account faal nahi hai. Mohtamim se rabta karein.',
      };
    }

    const typedProfile = profile as UserProfile;
    if (!typedProfile.is_active) {
      await supabase.auth.signOut();
      return {
        user: null,
        email: null,
        inactiveMessage: 'Aap ka account faal nahi hai. Mohtamim se rabta karein.',
      };
    }

    return {
      user: typedProfile,
      email: sessionUser.email ?? null,
      inactiveMessage: null,
    };
  },

  async resetPassword(email: string): Promise<{ ok: boolean; message: string }> {
    const supabase = requireSupabase();
    const redirectTo = typeof window !== 'undefined' ? `${window.location.origin}/login` : undefined;
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
    if (error) {
      throw new Error(error.message || 'Reset link bhejne mein masla aaya');
    }
    return {
      ok: true,
      message: 'Reset link email par bhej diya gaya',
    };
  },

  async fetchAll(role?: AppRole): Promise<MadrasaDatabase> {
    const supabase = requireSupabase();
    const canSeeAcademicOps = role === 'admin' || role === 'teacher';
    const canSeeFinanceOps = role === 'admin' || role === 'accountant';
    const canSeeAbsenceContacts = role === 'admin' || role === 'teacher';

    const [
      profilesRes,
      settingsRes,
      teachersRes,
      classesRes,
      studentsRes,
      attendanceRes,
      teacherAttendanceRes,
      absenceContactsRes,
      sabaqRes,
      examsRes,
      examResultsRes,
      timetableRes,
      announcementsRes,
      feePaymentsRes,
      donationsRes,
      expensesRes,
    ] = await Promise.all([
      supabase.from('profiles').select('id, full_name, phone, role, is_active, created_at').order('created_at', { ascending: true }),
      supabase.from('madrasa_settings').select('*').eq('id', 1).maybeSingle(),
      supabase.from('teachers').select('*').order('full_name', { ascending: true }),
      supabase.from('classes').select('*').order('name', { ascending: true }),
      supabase.from('students').select('*').order('admission_no', { ascending: true }),
      supabase.from('attendance').select('*').order('attendance_date', { ascending: false }),
      canSeeAcademicOps
        ? supabase.from('teacher_attendance').select('*').order('attendance_date', { ascending: false })
        : Promise.resolve({ data: [], error: null }),
      canSeeAbsenceContacts
        ? supabase.from('absence_contacts').select('*').order('created_at', { ascending: false })
        : Promise.resolve({ data: [], error: null }),
      canSeeAcademicOps
        ? supabase.from('sabaq_records').select('*').order('record_date', { ascending: false })
        : Promise.resolve({ data: [], error: null }),
      canSeeAcademicOps
        ? supabase.from('exams').select('*').order('exam_date', { ascending: false })
        : Promise.resolve({ data: [], error: null }),
      canSeeAcademicOps
        ? supabase.from('exam_results').select('*')
        : Promise.resolve({ data: [], error: null }),
      canSeeAcademicOps
        ? supabase.from('timetable_entries').select('*').order('day_of_week', { ascending: true })
        : Promise.resolve({ data: [], error: null }),
      supabase.from('announcements').select('*').order('created_at', { ascending: false }),
      canSeeFinanceOps
        ? supabase.from('fee_payments').select('*').order('paid_at', { ascending: false })
        : Promise.resolve({ data: [], error: null }),
      canSeeFinanceOps
        ? supabase.from('donations').select('*').order('donation_date', { ascending: false })
        : Promise.resolve({ data: [], error: null }),
      canSeeFinanceOps
        ? supabase.from('expenses').select('*').order('expense_date', { ascending: false })
        : Promise.resolve({ data: [], error: null }),
    ]);

    throwIfError(profilesRes.error, 'Profiles load nahi ho sake');
    throwIfError(settingsRes.error, 'Settings load nahi ho sakeen');
    throwIfError(teachersRes.error, 'Asatiza load nahi ho sake');
    throwIfError(classesRes.error, 'Classes load nahi ho sakeen');
    throwIfError(studentsRes.error, 'Talba load nahi ho sake');
    throwIfError(attendanceRes.error, 'Hazri load nahi ho saki');
    throwIfError(announcementsRes.error, 'Elanat load nahi ho sake');

    const profiles = (profilesRes.data || []) as UserProfile[];
    const profileNameMap = new Map(profiles.map((p) => [p.id, p.full_name]));

    const feePayments = ((feePaymentsRes.data || []) as FeePayment[]).map((fp) => ({
      ...fp,
      received_by_name: fp.received_by ? profileNameMap.get(fp.received_by) : undefined,
    }));

    return {
      profiles,
      madrasa_settings: (settingsRes.data as MadrasaSettings | null) || DEFAULT_SETTINGS,
      teachers: (teachersRes.data || []) as Teacher[],
      classes: (classesRes.data || []) as MadrasaClass[],
      students: (studentsRes.data || []) as Student[],
      attendance: (attendanceRes.data || []) as AttendanceRecord[],
      teacher_attendance: (teacherAttendanceRes.data || []) as TeacherAttendanceRecord[],
      absence_contacts: (absenceContactsRes.data || []) as AbsenceContact[],
      sabaq_records: (sabaqRes.data || []) as SabaqRecord[],
      exams: (examsRes.data || []) as Exam[],
      exam_results: (examResultsRes.data || []) as ExamResult[],
      timetable_entries: (timetableRes.data || []) as TimetableEntry[],
      announcements: (announcementsRes.data || []) as Announcement[],
      fee_payments: feePayments,
      donations: (donationsRes.data || []) as Donation[],
      expenses: (expensesRes.data || []) as Expense[],
    };
  },

  async createStudent(payload: Partial<Student>): Promise<Student> {
    const supabase = requireSupabase();
    let admissionNo = payload.admission_no?.trim();
    const { data: rpcNo, error: rpcErr } = await supabase.rpc('next_admission_no');
    if (!rpcErr && typeof rpcNo === 'string' && rpcNo.trim()) {
      admissionNo = rpcNo.trim();
    }

    const row = {
      ...(admissionNo ? { admission_no: admissionNo } : {}),
      full_name: payload.full_name?.trim() || '',
      father_name: payload.father_name?.trim() || '',
      class_id: payload.class_id,
      phone: payload.phone?.trim() || '',
      whatsapp_enabled: payload.whatsapp_enabled ?? true,
      address: payload.address?.trim() || '',
      date_of_birth: payload.date_of_birth ? payload.date_of_birth : null,
      photo_url: payload.photo_url ?? null,
      monthly_fee: Number(payload.monthly_fee) || 0,
      discount: Number(payload.discount) || 0,
      paras_completed: Number(payload.paras_completed) || 0,
      is_active: true,
    };

    const { data, error } = await supabase.from('students').insert(row).select().single();
    throwIfError(error, 'Talib shamil karne mein masla aaya');
    return data as Student;
  },

  async updateStudent(id: string, payload: Partial<Student>): Promise<Student> {
    const supabase = requireSupabase();
    const patch: Record<string, unknown> = { ...payload };
    if ('date_of_birth' in patch && !patch.date_of_birth) {
      patch.date_of_birth = null;
    }
    const { data, error } = await supabase
      .from('students')
      .update(patch)
      .eq('id', id)
      .select()
      .single();
    throwIfError(error, 'Talib update karne mein masla aaya');
    return data as Student;
  },

  async archiveStudent(id: string): Promise<Student> {
    return this.updateStudent(id, { is_active: false });
  },

  async uploadStudentPhoto(studentId: string, file: File): Promise<string> {
    const supabase = requireSupabase();
    if (file.size > MAX_IMAGE_BYTES) {
      throw new Error('Tasveer 2MB se choti honi chahiye.');
    }
    const safeExt = (file.name.split('.').pop() || 'jpg').replace(/[^a-zA-Z0-9]/g, '');
    const storagePath = `${studentId}/${Date.now()}.${safeExt}`;
    const { error } = await supabase.storage.from('student-photos').upload(storagePath, file, {
      upsert: true,
      contentType: file.type || 'image/jpeg',
    });
    throwIfError(error, 'Talib ki tasveer upload nahi ho saki');
    return storagePath;
  },

  async uploadMadrasaLogo(file: File): Promise<string> {
    const supabase = requireSupabase();
    if (file.size > MAX_IMAGE_BYTES) {
      throw new Error('Logo image 2MB se choti honi chahiye.');
    }
    const safeExt = (file.name.split('.').pop() || 'png').replace(/[^a-zA-Z0-9]/g, '');
    const storagePath = `logo/madrasa-logo-${Date.now()}.${safeExt}`;
    const { error } = await supabase.storage.from('madrasa-assets').upload(storagePath, file, {
      upsert: true,
      contentType: file.type || 'image/png',
    });
    throwIfError(error, 'Logo upload nahi ho saka');
    const { data } = supabase.storage.from('madrasa-assets').getPublicUrl(storagePath);
    return data.publicUrl;
  },

  async upsertAttendance(
    records: Array<{ student_id: string; attendance_date: string; status: AttendanceStatus }>,
    marked_by: string | null,
  ): Promise<{ ok: boolean; count: number }> {
    const supabase = requireSupabase();
    const rows = records.map((r) => ({
      student_id: r.student_id,
      attendance_date: r.attendance_date,
      status: r.status,
      marked_by,
    }));
    const { error } = await supabase
      .from('attendance')
      .upsert(rows, { onConflict: 'student_id,attendance_date' });
    throwIfError(error, 'Hazri save nahi ho saki');
    return { ok: true, count: rows.length };
  },

  async upsertTeacherAttendance(
    teacher_id: string,
    attendance_date: string,
    status: AttendanceStatus,
  ): Promise<{ ok: boolean }> {
    const supabase = requireSupabase();
    const { error } = await supabase
      .from('teacher_attendance')
      .upsert(
        { teacher_id, attendance_date, status },
        { onConflict: 'teacher_id,attendance_date' },
      );
    throwIfError(error, 'Ustad ki hazri save nahi ho saki');
    return { ok: true };
  },

  async logAbsenceContact(
    student_id: string,
    contact_date: string,
    method: ContactMethod,
    contacted_by: string | null,
  ): Promise<AbsenceContact> {
    const supabase = requireSupabase();
    const { data, error } = await supabase
      .from('absence_contacts')
      .insert({ student_id, contact_date, method, contacted_by })
      .select()
      .single();
    throwIfError(error, 'Rabta darj nahi ho saka');
    return data as AbsenceContact;
  },

  async upsertSabaq(
    payload: {
      student_id: string;
      record_date: string;
      sabaq: string;
      sabqi: string;
      manzil: string;
      paras_completed?: number;
      recorded_by: string | null;
    },
    canUpdateStudentRow = false,
  ): Promise<SabaqRecord> {
    const supabase = requireSupabase();
    const { data, error } = await supabase
      .from('sabaq_records')
      .upsert(
        {
          student_id: payload.student_id,
          record_date: payload.record_date,
          sabaq: payload.sabaq,
          sabqi: payload.sabqi,
          manzil: payload.manzil,
          recorded_by: payload.recorded_by,
        },
        { onConflict: 'student_id,record_date' },
      )
      .select()
      .single();
    throwIfError(error, 'Sabaq save nahi ho saka');

    if (canUpdateStudentRow && payload.paras_completed !== undefined) {
      await supabase
        .from('students')
        .update({ paras_completed: Math.min(30, Math.max(0, payload.paras_completed)) })
        .eq('id', payload.student_id);
    }

    return data as SabaqRecord;
  },

  async recordFeePayment(payload: {
    student_id: string;
    fee_month: string;
    amount: number;
    payment_method: PaymentMethod;
    received_by: string | null;
    received_by_name?: string;
  }): Promise<FeePayment> {
    const supabase = requireSupabase();
    const { data: receiptNo, error: rpcErr } = await supabase.rpc('next_receipt_no', {
      prefix: 'R',
    });
    throwIfError(rpcErr, 'Rasid number tayyar nahi ho saka');

    const { data, error } = await supabase
      .from('fee_payments')
      .insert({
        student_id: payload.student_id,
        fee_month: payload.fee_month,
        amount: payload.amount,
        payment_method: payload.payment_method,
        receipt_no: String(receiptNo),
        received_by: payload.received_by,
      })
      .select()
      .single();
    throwIfError(error, 'Fees darj nahi ho saki');
    return {
      ...(data as FeePayment),
      received_by_name: payload.received_by_name,
    };
  },

  async undoFeePayment(paymentId: string): Promise<{ ok: boolean }> {
    const supabase = requireSupabase();
    const { error } = await supabase.from('fee_payments').delete().eq('id', paymentId);
    throwIfError(error, 'Fee payment wapas nahi li ja saki');
    return { ok: true };
  },

  async createTeacher(payload: Partial<Teacher>): Promise<Teacher> {
    const supabase = requireSupabase();
    const { data, error } = await supabase
      .from('teachers')
      .insert({
        full_name: payload.full_name?.trim() || '',
        phone: payload.phone?.trim() || '',
        subject: payload.subject?.trim() || '',
        monthly_salary: Number(payload.monthly_salary) || 0,
        profile_id: payload.profile_id ?? null,
        is_active: true,
      })
      .select()
      .single();
    throwIfError(error, 'Ustad shamil nahi ho saka');
    return data as Teacher;
  },

  async updateTeacher(id: string, payload: Partial<Teacher>): Promise<Teacher> {
    const supabase = requireSupabase();
    const { data, error } = await supabase
      .from('teachers')
      .update(payload)
      .eq('id', id)
      .select()
      .single();
    throwIfError(error, 'Ustad update nahi ho saka');
    return data as Teacher;
  },

  async createExam(payload: Partial<Exam>): Promise<Exam> {
    const supabase = requireSupabase();
    const { data, error } = await supabase
      .from('exams')
      .insert({
        name: payload.name?.trim() || '',
        exam_type: payload.exam_type || 'monthly',
        class_id: payload.class_id,
        exam_date: payload.exam_date,
      })
      .select()
      .single();
    throwIfError(error, 'Imtihan nahi ban saka');
    return data as Exam;
  },

  async upsertExamResults(
    results: Array<{
      exam_id: string;
      student_id: string;
      subject: string;
      marks_obtained: number;
      total_marks: number;
    }>,
  ): Promise<{ ok: boolean }> {
    const supabase = requireSupabase();
    const { error } = await supabase
      .from('exam_results')
      .upsert(results, { onConflict: 'exam_id,student_id,subject' });
    throwIfError(error, 'Results save nahi ho sake');
    return { ok: true };
  },

  async createTimetableEntry(payload: Partial<TimetableEntry>): Promise<TimetableEntry> {
    const supabase = requireSupabase();
    const { data, error } = await supabase
      .from('timetable_entries')
      .insert({
        class_id: payload.class_id,
        teacher_id: payload.teacher_id || null,
        day_of_week: payload.day_of_week ?? 0,
        period_label: payload.period_label || '',
        start_time: payload.start_time,
        end_time: payload.end_time,
        subject: payload.subject || '',
      })
      .select()
      .single();
    throwIfError(error, 'Period save nahi ho saka');
    return data as TimetableEntry;
  },

  async deleteTimetableEntry(id: string): Promise<{ ok: boolean }> {
    const supabase = requireSupabase();
    const { error } = await supabase.from('timetable_entries').delete().eq('id', id);
    throwIfError(error, 'Period delete nahi ho saka');
    return { ok: true };
  },

  async createAnnouncement(payload: Partial<Announcement>): Promise<Announcement> {
    const supabase = requireSupabase();
    const { data, error } = await supabase
      .from('announcements')
      .insert({
        title: payload.title?.trim() || '',
        message: payload.message?.trim() || '',
        audience: payload.audience || 'all',
        is_pinned: Boolean(payload.is_pinned),
        send_whatsapp: Boolean(payload.send_whatsapp),
        created_by: payload.created_by ?? null,
      })
      .select()
      .single();
    throwIfError(error, 'Elan shaya nahi ho saka');
    return data as Announcement;
  },

  async updateAnnouncement(id: string, payload: Partial<Announcement>): Promise<Announcement> {
    const supabase = requireSupabase();
    const { data, error } = await supabase
      .from('announcements')
      .update(payload)
      .eq('id', id)
      .select()
      .single();
    throwIfError(error, 'Elan update nahi ho saka');
    return data as Announcement;
  },

  async deleteAnnouncement(id: string): Promise<{ ok: boolean }> {
    const supabase = requireSupabase();
    const { error } = await supabase.from('announcements').delete().eq('id', id);
    throwIfError(error, 'Elan hazaf nahi ho saka');
    return { ok: true };
  },

  async createDonation(payload: Partial<Donation>): Promise<Donation> {
    const supabase = requireSupabase();
    const { data: receiptNo, error: rpcErr } = await supabase.rpc('next_receipt_no', {
      prefix: 'D',
    });
    throwIfError(rpcErr, 'Chanda rasid number tayyar nahi ho saka');

    const { data, error } = await supabase
      .from('donations')
      .insert({
        donor_name: payload.donor_name?.trim() || '',
        donation_type: payload.donation_type || 'general',
        amount: Number(payload.amount) || 0,
        donation_date: payload.donation_date,
        receipt_no: String(receiptNo),
        note: payload.note?.trim() || '',
        created_by: payload.created_by ?? null,
      })
      .select()
      .single();
    throwIfError(error, 'Chanda darj nahi ho saka');
    return data as Donation;
  },

  async createExpense(payload: Partial<Expense>): Promise<Expense> {
    const supabase = requireSupabase();
    const { data, error } = await supabase
      .from('expenses')
      .insert({
        category: payload.category || 'digar',
        amount: Number(payload.amount) || 0,
        expense_date: payload.expense_date,
        note: payload.note?.trim() || '',
        created_by: payload.created_by ?? null,
      })
      .select()
      .single();
    throwIfError(error, 'Kharcha darj nahi ho saka');
    return data as Expense;
  },

  async updateSettings(payload: Partial<MadrasaSettings>): Promise<MadrasaSettings> {
    const supabase = requireSupabase();
    const { data, error } = await supabase
      .from('madrasa_settings')
      .upsert({ id: 1, ...payload }, { onConflict: 'id' })
      .select()
      .single();
    throwIfError(error, 'Settings save nahi ho sakeen');
    return data as MadrasaSettings;
  },

  async inviteUser(payload: {
    full_name: string;
    email: string;
    role: AppRole;
  }): Promise<{ message: string }> {
    const supabase = requireSupabase();
    const { data, error } = await supabase.functions.invoke('invite-user', {
      body: {
        full_name: payload.full_name.trim(),
        email: payload.email.trim(),
        role: payload.role,
      },
    });

    if (error) {
      throw new Error(
        'User invite ke liye Supabase Edge Function "invite-user" deploy karein ya Supabase Dashboard > Authentication se user invite karein.',
      );
    }

    return {
      message:
        (data as { message?: string } | null)?.message ||
        'User ko email invite bhej diya gaya hai. Woh apna password khud set karega.',
    };
  },

  async updateUser(id: string, payload: Partial<UserProfile>): Promise<UserProfile> {
    const supabase = requireSupabase();
    const { data, error } = await supabase
      .from('profiles')
      .update(payload)
      .eq('id', id)
      .select('id, full_name, phone, role, is_active, created_at')
      .single();
    throwIfError(error, 'User update nahi ho saka');
    return data as UserProfile;
  },

  async exportBackup(): Promise<MadrasaDatabase> {
    return this.fetchAll('admin');
  },

  async restoreBackup(snapshot: MadrasaDatabase): Promise<MadrasaDatabase> {
    const supabase = requireSupabase();

    if (snapshot.madrasa_settings) {
      const { id: _id, ...settingsRest } = snapshot.madrasa_settings;
      const { error } = await supabase
        .from('madrasa_settings')
        .upsert({ id: 1, ...settingsRest }, { onConflict: 'id' });
      throwIfError(error, 'Settings restore nahi ho sakeen');
    }

    if (snapshot.teachers?.length) {
      const { error } = await supabase.from('teachers').upsert(snapshot.teachers, { onConflict: 'id' });
      throwIfError(error, 'Asatiza restore nahi ho sake');
    }

    if (snapshot.classes?.length) {
      const { error } = await supabase.from('classes').upsert(snapshot.classes, { onConflict: 'id' });
      throwIfError(error, 'Classes restore nahi ho sakeen');
    }

    if (snapshot.students?.length) {
      const { error } = await supabase.from('students').upsert(snapshot.students, { onConflict: 'id' });
      throwIfError(error, 'Talba restore nahi ho sake');
    }

    if (snapshot.attendance?.length) {
      const { error } = await supabase.from('attendance').upsert(snapshot.attendance, { onConflict: 'id' });
      throwIfError(error, 'Hazri restore nahi ho saki');
    }

    if (snapshot.teacher_attendance?.length) {
      const { error } = await supabase
        .from('teacher_attendance')
        .upsert(snapshot.teacher_attendance, { onConflict: 'id' });
      throwIfError(error, 'Ustad hazri restore nahi ho saki');
    }

    if (snapshot.absence_contacts?.length) {
      const { error } = await supabase
        .from('absence_contacts')
        .upsert(snapshot.absence_contacts, { onConflict: 'id' });
      throwIfError(error, 'Rabta records restore nahi ho sake');
    }

    if (snapshot.sabaq_records?.length) {
      const { error } = await supabase
        .from('sabaq_records')
        .upsert(snapshot.sabaq_records, { onConflict: 'id' });
      throwIfError(error, 'Sabaq records restore nahi ho sake');
    }

    if (snapshot.exams?.length) {
      const { error } = await supabase.from('exams').upsert(snapshot.exams, { onConflict: 'id' });
      throwIfError(error, 'Imtihanat restore nahi ho sake');
    }

    if (snapshot.exam_results?.length) {
      const { error } = await supabase
        .from('exam_results')
        .upsert(snapshot.exam_results, { onConflict: 'id' });
      throwIfError(error, 'Exam results restore nahi ho sake');
    }

    if (snapshot.timetable_entries?.length) {
      const { error } = await supabase
        .from('timetable_entries')
        .upsert(snapshot.timetable_entries, { onConflict: 'id' });
      throwIfError(error, 'Time table restore nahi ho saka');
    }

    if (snapshot.announcements?.length) {
      const { error } = await supabase
        .from('announcements')
        .upsert(snapshot.announcements, { onConflict: 'id' });
      throwIfError(error, 'Elanat restore nahi ho sake');
    }

    if (snapshot.fee_payments?.length) {
      const cleanFees = snapshot.fee_payments.map(({ received_by_name: _ignored, ...rest }) => rest);
      const { error } = await supabase.from('fee_payments').upsert(cleanFees, { onConflict: 'id' });
      throwIfError(error, 'Fee payments restore nahi ho sakeen');
    }

    if (snapshot.donations?.length) {
      const { error } = await supabase.from('donations').upsert(snapshot.donations, { onConflict: 'id' });
      throwIfError(error, 'Chanda records restore nahi ho sake');
    }

    if (snapshot.expenses?.length) {
      const { error } = await supabase.from('expenses').upsert(snapshot.expenses, { onConflict: 'id' });
      throwIfError(error, 'Kharchay restore nahi ho sake');
    }

    return this.fetchAll('admin');
  },
};
