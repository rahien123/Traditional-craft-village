import { useEffect, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { getArtisan, updateMyArtisan } from '../../api/artisans.api.js';
import { errorMessage } from '../../api/client.js';
import { useAsync } from '../../hooks/useAsync.js';
import { useAuth } from '../../app/providers/AuthProvider.jsx';
import ImageUploader from '../../components/shared/ImageUploader.jsx';
import { ErrorState, Skeleton } from '../../components/ui/States.jsx';
import LocationPicker from './LocationPicker.jsx';

const coord = (min, max, label) =>
  z.preprocess((v) => (v === '' || v == null || Number.isNaN(v) ? null : Number(v)),
    z.number({ invalid_type_error: `${label} phải là số` }).min(min, `${label} từ ${min} đến ${max}`).max(max, `${label} từ ${min} đến ${max}`).nullable());

// Cùng giới hạn với backend (docs/06 mục 2).
const schema = z.object({
  shopName: z.string().trim().min(2, 'Tên xưởng từ 2 đến 120 ký tự').max(120, 'Tên xưởng từ 2 đến 120 ký tự'),
  craftSpecialty: z.string().trim().max(200, 'Tối đa 200 ký tự'),
  address: z.string().trim().max(200, 'Tối đa 200 ký tự'),
  openingHours: z.string().trim().max(200, 'Tối đa 200 ký tự'),
  familyHistory: z.string().trim().max(5000, 'Tối đa 5000 ký tự'),
  isOpenForVisit: z.boolean(),
  latitude: coord(-90, 90, 'Vĩ độ'),
  longitude: coord(-180, 180, 'Kinh độ'),
  coverImage: z.array(z.any()).max(1),
  galleryImages: z.array(z.any()).max(20, 'Tối đa 20 ảnh'),
}).refine((v) => (v.latitude == null) === (v.longitude == null), { message: 'Cần nhập cả vĩ độ và kinh độ, hoặc để trống cả hai', path: ['longitude'] });

const blankToNull = (s) => (s === '' ? null : s);

function Field({ label, error, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink-600">{hint}</span>}
      {error && <span role="alert" className="mt-1 block text-sm text-danger-600">{error}</span>}
    </label>
  );
}

export default function StudioProfilePage() {
  const { user } = useAuth();
  const slug = user?.artisanProfile?.slug;
  const { data, loading, error, reload } = useAsync(() => getArtisan(slug), [slug]);
  const [notice, setNotice] = useState(null);

  const { register, handleSubmit, control, reset, setValue, watch, setError, formState: { errors, isSubmitting, isDirty } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { shopName: '', craftSpecialty: '', address: '', openingHours: '', familyHistory: '', isOpenForVisit: false, latitude: null, longitude: null, coverImage: [], galleryImages: [] },
  });

  useEffect(() => {
    const a = data?.data;
    if (!a) return;
    reset({
      shopName: a.shopName, craftSpecialty: a.craftSpecialty ?? '', address: a.address ?? '', openingHours: a.openingHours ?? '',
      familyHistory: a.familyHistory ?? '', isOpenForVisit: a.isOpenForVisit, latitude: a.latitude ?? null, longitude: a.longitude ?? null,
      coverImage: a.coverImage ? [{ url: a.coverImage, thumbnailUrl: a.coverImage.replace('/uploads/full/', '/uploads/thumb/') }] : [],
      galleryImages: a.galleryImages ?? [],
    });
  }, [data, reset]);

  const lat = watch('latitude');
  const lng = watch('longitude');
  const setCoords = (la, ln) => { setValue('latitude', la, { shouldDirty: true, shouldValidate: true }); setValue('longitude', ln, { shouldDirty: true, shouldValidate: true }); };

  async function onSubmit(v) {
    setNotice(null);
    try {
      await updateMyArtisan({
        shopName: v.shopName,
        craftSpecialty: blankToNull(v.craftSpecialty), address: blankToNull(v.address),
        openingHours: blankToNull(v.openingHours), familyHistory: blankToNull(v.familyHistory),
        isOpenForVisit: v.isOpenForVisit, latitude: v.latitude, longitude: v.longitude,
        coverImage: v.coverImage[0]?.url ?? null, galleryImages: v.galleryImages,
      });
      setNotice({ ok: true, text: 'Đã lưu hồ sơ xưởng' });
      reload();
    } catch (e) {
      // Gắn lỗi errors[{field,message}] từ backend vào đúng ô.
      const list = e.response?.data?.errors;
      if (Array.isArray(list)) list.forEach((it) => setError(it.field, { message: it.message }));
      setNotice({ ok: false, text: errorMessage(e, 'Không lưu được hồ sơ') });
    }
  }

  if (!slug) return <div className="mx-auto max-w-3xl px-4 py-12"><ErrorState error={{ response: { data: { message: 'Tài khoản chưa có hồ sơ xưởng' } } }} /></div>;
  if (loading && !data) return <div className="mx-auto max-w-3xl space-y-3 px-4 py-8" role="status" aria-label="Đang tải"><Skeleton className="h-10" /><Skeleton className="h-40" /><Skeleton className="h-72" /></div>;
  if (error) return <div className="mx-auto max-w-3xl px-4 py-12"><ErrorState error={error} onRetry={reload} /></div>;

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <div><h1 className="text-2xl">Hồ sơ xưởng</h1><p className="mt-1 text-sm text-ink-600">Thông tin này hiển thị công khai trên trang xưởng và bản đồ.</p></div>

      <Field label="Tên xưởng *" error={errors.shopName?.message}><input className="input" {...register('shopName')} /></Field>
      <Field label="Chuyên môn" error={errors.craftSpecialty?.message}><input className="input" placeholder="Ví dụ: Gốm men lam vẽ tay" {...register('craftSpecialty')} /></Field>
      <Field label="Câu chuyện nghề" error={errors.familyHistory?.message}><textarea rows={5} className="input py-2" {...register('familyHistory')} /></Field>

      <fieldset className="space-y-4 rounded-lg bg-paper-100 p-4">
        <legend className="px-1 font-display text-lg">Đón khách tham quan</legend>
        <label className="flex min-h-[44px] items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4" {...register('isOpenForVisit')} /> Xưởng đang đón khách</label>
        <Field label="Giờ mở cửa" error={errors.openingHours?.message}><input className="input" placeholder="08:00 - 17:30" {...register('openingHours')} /></Field>
        <Field label="Địa chỉ" error={errors.address?.message}><input className="input" {...register('address')} /></Field>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="font-display text-lg">Vị trí trên bản đồ</legend>
        <p className="text-sm text-ink-600">Bấm lên bản đồ để đặt vị trí, kéo ghim để chỉnh lại.</p>
        <LocationPicker latitude={lat} longitude={lng} onChange={setCoords} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Vĩ độ" error={errors.latitude?.message}><input inputMode="decimal" className="input" {...register('latitude')} /></Field>
          <Field label="Kinh độ" error={errors.longitude?.message}><input inputMode="decimal" className="input" {...register('longitude')} /></Field>
        </div>
        {lat != null && <button type="button" className="text-sm underline" onClick={() => setCoords(null, null)}>Xoá vị trí (xưởng sẽ không hiện trên bản đồ)</button>}
      </fieldset>

      <div><span className="mb-1 block text-sm font-medium">Ảnh bìa</span>
        <Controller name="coverImage" control={control} render={({ field }) => <ImageUploader max={1} value={field.value} onChange={field.onChange} />} /></div>
      <div><span className="mb-1 block text-sm font-medium">Ảnh xưởng (tối đa 20)</span>
        <Controller name="galleryImages" control={control} render={({ field }) => <ImageUploader max={20} value={field.value} onChange={field.onChange} error={errors.galleryImages?.message} />} /></div>

      <div className="sticky bottom-0 -mx-4 flex items-center gap-3 border-t border-paper-200 bg-paper-50/95 px-4 py-3 backdrop-blur">
        <button type="submit" className="btn-primary" disabled={isSubmitting || !isDirty}>{isSubmitting ? 'Đang lưu…' : 'Lưu hồ sơ'}</button>
        {notice && <p role={notice.ok ? 'status' : 'alert'} className={`text-sm ${notice.ok ? 'text-success-600' : 'text-danger-600'}`}>{notice.text}</p>}
      </div>
    </form>
  );
}
