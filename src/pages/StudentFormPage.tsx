import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMadrasaData, useInvalidateMadrasa } from '../hooks/useMadrasaData';
import { useToast } from '../hooks/useToast';
import { madrasaApi, resolveStudentPhotoSignedUrl } from '../services/api';
import { PageHeader } from '../components/ui/PageHeader';
import { LoadingState } from '../components/ui/LoadingState';
import { Modal } from '../components/ui/Modal';
import { nextAdmissionNo, validateStudentInput, type StudentValidationErrors } from '../utils/studentRules';
import { calculatePayableFee, formatRs } from '../utils/finance';

export function StudentFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { data, isLoading } = useMadrasaData();
  const invalidate = useInvalidateMadrasa();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [classId, setClassId] = useState('');
  const [admissionNo, setAdmissionNo] = useState('');
  const [dob, setDob] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsappEnabled, setWhatsappEnabled] = useState(true);
  const [address, setAddress] = useState('');
  const [monthlyFee, setMonthlyFee] = useState('1500');
  const [discount, setDiscount] = useState('0');
  const [parasCompleted, setParasCompleted] = useState('0');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [errors, setErrors] = useState<StudentValidationErrors>({});
  const [saving, setSaving] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);

  useEffect(() => {
    if (!data) return;
    let active = true;
    if (isEdit && id) {
      const existing = data.students.find((s) => s.id === id);
      if (existing) {
        setFullName(existing.full_name);
        setFatherName(existing.father_name);
        setClassId(existing.class_id);
        setAdmissionNo(existing.admission_no);
        setDob(existing.date_of_birth || '');
        setPhone(existing.phone);
        setWhatsappEnabled(existing.whatsapp_enabled);
        setAddress(existing.address);
        setMonthlyFee(String(existing.monthly_fee));
        setDiscount(String(existing.discount));
        setParasCompleted(String(existing.paras_completed));
        if (existing.photo_url) {
          resolveStudentPhotoSignedUrl(existing.photo_url).then((url) => {
            if (active) setPhotoPreview(url);
          });
        }
      }
    } else {
      setAdmissionNo(nextAdmissionNo(data.students.map((s) => s.admission_no)));
      if (!classId && data.classes.length > 0) {
        setClassId(data.classes[0].id);
      }
    }
    return () => {
      active = false;
    };
  }, [data, isEdit, id]);

  if (isLoading || !data) return <LoadingState message="Form tayyar ho raha hai..." />;

  const payable = calculatePayableFee(Number(monthlyFee) || 0, Number(discount) || 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const valErrors = validateStudentInput({
      full_name: fullName,
      father_name: fatherName,
      class_id: classId,
      phone,
      monthly_fee: Number(monthlyFee),
      discount: Number(discount),
    });
    setErrors(valErrors);
    if (Object.keys(valErrors).length > 0) return;

    setSaving(true);
    try {
      const payload = {
        full_name: fullName.trim(),
        father_name: fatherName.trim(),
        class_id: classId,
        admission_no: admissionNo,
        date_of_birth: dob,
        phone: phone.trim(),
        whatsapp_enabled: whatsappEnabled,
        address: address.trim(),
        monthly_fee: Number(monthlyFee) || 0,
        discount: Number(discount) || 0,
        paras_completed: Number(parasCompleted) || 0,
      };
      if (isEdit && id) {
        let uploadedPhotoPath: string | undefined;
        if (photoFile) {
          uploadedPhotoPath = await madrasaApi.uploadStudentPhoto(id, photoFile);
        }
        await madrasaApi.updateStudent(id, {
          ...payload,
          ...(uploadedPhotoPath ? { photo_url: uploadedPhotoPath } : {}),
        });
        showToast('Talib ki maloomat update ho gayin');
        await invalidate();
        navigate(`/students/${id}`);
      } else {
        const created = await madrasaApi.createStudent(payload);
        if (photoFile) {
          const uploadedPhotoPath = await madrasaApi.uploadStudentPhoto(created.id, photoFile);
          await madrasaApi.updateStudent(created.id, { photo_url: uploadedPhotoPath });
        }
        showToast('Talib shamil ho gaya');
        await invalidate();
        navigate('/students');
      }
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Save karne mein kharabi aayi', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showToast('Tasveer 2MB se choti honi chahiye.', 'error');
      e.target.value = '';
      return;
    }
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleArchive = async () => {
    if (!id) return;
    try {
      await madrasaApi.archiveStudent(id);
      await invalidate();
      showToast('Talib ko archive kar diya gaya');
      navigate('/students');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Archive nahi ho saka', 'error');
    }
  };

  return (
    <div className="flex flex-col gap-gutter-lg">
      <PageHeader
        urduTitle={isEdit ? 'طالب علم کی معلومات بدلیں' : 'نیا طالب علم شامل کریں'}
        subtitle={isEdit ? `Edit Student (${admissionNo})` : 'Add New Student'}
        backTo={isEdit && id ? `/students/${id}` : '/students'}
      />

      <form
        onSubmit={handleSubmit}
        noValidate
        className="bg-surface rounded-lg border border-outline p-gutter-md md:p-gutter-xl noor-shadow-card flex flex-col gap-gutter-lg"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Talib ka naam *</span>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Masalan: Talha Zubair"
              className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline focus:border-primary-ink focus:outline-none font-body text-body-md"
            />
            {errors.full_name && <span className="text-error text-body-sm">{errors.full_name}</span>}
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Walid ka naam *</span>
            <input
              type="text"
              value={fatherName}
              onChange={(e) => setFatherName(e.target.value)}
              placeholder="Masalan: Zubair Akram"
              className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline focus:border-primary-ink focus:outline-none font-body text-body-md"
            />
            {errors.father_name && <span className="text-error text-body-sm">{errors.father_name}</span>}
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Class *</span>
            <select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline focus:border-primary-ink focus:outline-none font-body text-body-md"
            >
              {data.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {errors.class_id && <span className="text-error text-body-sm">{errors.class_id}</span>}
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Admission Number (Auto)</span>
            <input
              type="text"
              value={admissionNo}
              readOnly
              className="min-h-[44px] px-gutter-md rounded bg-surface-variant text-primary-ink border border-outline font-label text-label-lg tabular-nums"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Phone Number *</span>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0300-1234567"
              className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline focus:border-primary-ink focus:outline-none font-body text-body-md tabular-nums"
            />
            {errors.phone && <span className="text-error text-body-sm">{errors.phone}</span>}
          </label>

          <div className="flex items-end">
            <label className="w-full min-h-[44px] px-gutter-md rounded bg-surface-variant/60 border border-outline flex items-center justify-between gap-2 cursor-pointer">
              <span className="font-label text-label-md text-on-surface">Is number par WhatsApp hai</span>
              <input
                type="checkbox"
                checked={whatsappEnabled}
                onChange={(e) => setWhatsappEnabled(e.target.checked)}
                className="w-5 h-5 rounded-sm border-outline text-primary focus:ring-primary"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Tareekh-e-Paidaish</span>
            <input
              type="date"
              value={dob}
              onChange={(e) => setDob(e.target.value)}
              className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline focus:border-primary-ink focus:outline-none font-body text-body-md tabular-nums"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Mukammal Paras (0–30)</span>
            <input
              type="number"
              min={0}
              max={30}
              value={parasCompleted}
              onChange={(e) => setParasCompleted(e.target.value)}
              className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline focus:border-primary-ink focus:outline-none font-body text-body-md tabular-nums"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Mahana Fees (Rs)</span>
            <input
              type="number"
              min={0}
              value={monthlyFee}
              onChange={(e) => setMonthlyFee(e.target.value)}
              className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline focus:border-primary-ink focus:outline-none font-body text-body-md tabular-nums"
            />
            {errors.monthly_fee && <span className="text-error text-body-sm">{errors.monthly_fee}</span>}
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">Riaayat / Discount (Rs)</span>
            <input
              type="number"
              min={0}
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline focus:border-primary-ink focus:outline-none font-body text-body-md tabular-nums"
            />
            {errors.discount && <span className="text-error text-body-sm">{errors.discount}</span>}
          </label>

          <label className="flex flex-col gap-1 md:col-span-2">
            <span className="font-label text-label-md text-on-surface">Pata (Address)</span>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Mohalla / Shaher"
              className="min-h-[44px] px-gutter-md rounded bg-surface text-on-surface border border-outline focus:border-primary-ink focus:outline-none font-body text-body-md"
            />
          </label>

          <div className="flex items-center gap-gutter-md md:col-span-2">
            <div className="w-14 h-14 rounded-full bg-primary-container border border-outline flex items-center justify-center overflow-hidden text-primary-ink shrink-0">
              {photoPreview ? (
                <img src={photoPreview} alt="Talib tasveer" className="w-full h-full object-cover" />
              ) : (
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  school
                </span>
              )}
            </div>
            <label className="flex flex-col gap-1 flex-1">
              <span className="font-label text-label-md text-on-surface">Talib ki Tasveer (Ikhtiyari, max 2MB)</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handlePhotoChange}
                className="min-h-[44px] py-2 px-gutter-sm rounded bg-surface text-on-surface border border-outline font-body text-body-sm file:mr-3 file:py-1 file:px-3 file:rounded-sm file:border-0 file:bg-primary-container file:text-primary-ink file:font-label file:text-label-sm"
              />
            </label>
          </div>
        </div>

        <div className="rounded-md bg-primary-container/60 border border-outline p-gutter-md flex items-center justify-between">
          <span className="font-label text-label-md text-on-primary-container">
            Qabil-e-Ada Mahana Fees (Fees − Riaayat):
          </span>
          <span className="font-headline text-headline-sm text-primary-ink tabular-nums">{formatRs(payable)}</span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-outline">
          {isEdit ? (
            <button
              type="button"
              onClick={() => setArchiveOpen(true)}
              className="min-h-[44px] px-gutter-md rounded-md bg-error-container text-on-error-container border border-error/20 font-label text-label-md"
            >
              Talib Archive Karein
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => navigate(isEdit && id ? `/students/${id}` : '/students')}
              className="min-h-[44px] px-gutter-md rounded-md bg-surface text-on-surface border border-outline font-label text-label-md"
            >
              Mansookh
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-gutter-xl rounded-md bg-primary text-on-primary hover:bg-primary-dark font-label text-label-lg"
            >
              {saving ? 'Save ho raha hai...' : 'Save karein'}
            </button>
          </div>
        </div>
      </form>

      <Modal
        open={archiveOpen}
        title="Talib Archive Karein"
        onClose={() => setArchiveOpen(false)}
      >
        <p className="font-body text-body-md text-on-surface mb-gutter-md">
          Is talib ko hatana hai? Record mehfooz rahega lekin active fehrist se nikal diya jayega.
        </p>
        <div className="flex justify-end gap-gutter-sm">
          <button
            type="button"
            onClick={() => setArchiveOpen(false)}
            className="min-h-[44px] px-gutter-md rounded-md border border-outline font-label text-label-md"
          >
            Nahi
          </button>
          <button
            type="button"
            onClick={handleArchive}
            className="min-h-[44px] px-gutter-md rounded-md bg-error text-on-error font-label text-label-md"
          >
            Haan, Archive Karein
          </button>
        </div>
      </Modal>
    </div>
  );
}
