import { useEffect, useRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { createProduct, updateProduct } from '../../api/catalog.api.js';
import { errorMessage } from '../../api/client.js';
import ImageUploader from '../../components/shared/ImageUploader.jsx';

// Cùng giới hạn với backend (docs/06 mục 2): name 2–120, price 1..2.000.000.000, description ≤ 5000, ảnh 1–10.
const schema = z.object({
  name: z.string().trim().min(2, 'Tên sản phẩm từ 2 đến 120 ký tự').max(120, 'Tên sản phẩm từ 2 đến 120 ký tự'),
  categoryId: z.coerce.number({ invalid_type_error: 'Chọn phân loại' }).int('Chọn phân loại').positive('Chọn phân loại'),
  price: z.coerce.number({ invalid_type_error: 'Giá phải là số' }).int('Giá phải là số nguyên (VNĐ)').min(1, 'Giá phải lớn hơn 0').max(2_000_000_000, 'Giá tối đa 2.000.000.000 ₫'),
  description: z.string().trim().max(5000, 'Tối đa 5000 ký tự'),
  images: z.array(z.any()).min(1, 'Cần ít nhất 1 ảnh').max(10, 'Tối đa 10 ảnh'),
  isUnique: z.boolean(),
  batchId: z.string(),
});

function Field({ label, error, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      {children}
      {error && <span role="alert" className="mt-1 block text-sm text-danger-600">{error}</span>}
    </label>
  );
}

/** Tạo / sửa sản phẩm. `product` = bản ghi từ GET /products/me (đã đủ trường chỉnh sửa) hoặc null khi tạo mới. */
export default function ProductFormModal({ open, product, categories, batches, onClose, onSaved }) {
  const ref = useRef(null);
  const { register, handleSubmit, control, reset, setError, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: '', categoryId: '', price: '', description: '', images: [], isUnique: false, batchId: '' },
  });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      reset(product ? {
        name: product.name, categoryId: String(product.categoryId), price: product.price, description: product.description ?? '',
        images: product.images ?? [], isUnique: product.isUnique, batchId: product.batchId ? String(product.batchId) : '',
      } : { name: '', categoryId: '', price: '', description: '', images: [], isUnique: false, batchId: '' });
      el.showModal();
    }
    if (!open && el.open) el.close();
  }, [open, product, reset]);

  async function onSubmit(v) {
    const body = {
      name: v.name, categoryId: v.categoryId, price: v.price, images: v.images, isUnique: v.isUnique,
      description: v.description || null, batchId: v.batchId ? Number(v.batchId) : null,
    };
    try {
      const { data } = product ? await updateProduct(product.id, body) : await createProduct(body);
      onSaved(data, Boolean(product));
    } catch (e) {
      const list = e.response?.data?.errors;
      if (Array.isArray(list) && list.length) list.forEach((it) => setError(it.field, { message: it.message }));
      else setError('root', { message: errorMessage(e, 'Không lưu được sản phẩm') });
    }
  }

  return (
    <dialog ref={ref} onCancel={(e) => { e.preventDefault(); onClose(); }} className="w-[95vw] max-w-2xl rounded-lg p-0 shadow-md backdrop:bg-ink-900/50">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="max-h-[90vh] space-y-4 overflow-y-auto p-6">
        <h2 className="text-xl">{product ? 'Sửa sản phẩm' : 'Thêm sản phẩm'}</h2>
        <Field label="Tên sản phẩm *" error={errors.name?.message}><input className="input" {...register('name')} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Phân loại *" error={errors.categoryId?.message}>
            <select className="input" {...register('categoryId')}>
              <option value="">Chọn phân loại</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Giá (₫) *" error={errors.price?.message}><input inputMode="numeric" className="input" {...register('price')} /></Field>
        </div>
        <Field label="Mô tả" error={errors.description?.message}><textarea rows={4} className="input py-2" {...register('description')} /></Field>
        <Field label="Lô sản xuất (để khách truy xuất nguồn gốc)">
          <select className="input" {...register('batchId')}>
            <option value="">Không gắn lô</option>
            {batches.map((b) => <option key={b.id} value={b.id}>{b.title} · {b.batchCode}</option>)}
          </select>
        </Field>
        <label className="flex min-h-[44px] items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4" {...register('isUnique')} /> Sản phẩm độc bản</label>
        <div>
          <span className="mb-1 block text-sm font-medium">Ảnh sản phẩm * (tối đa 10)</span>
          <Controller name="images" control={control} render={({ field }) => <ImageUploader value={field.value} onChange={field.onChange} error={errors.images?.message} />} />
        </div>
        {errors.root && <p role="alert" className="text-sm text-danger-600">{errors.root.message}</p>}
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" className="btn-ghost" onClick={onClose} disabled={isSubmitting}>Huỷ</button>
          <button type="submit" className="btn-primary" disabled={isSubmitting}>{isSubmitting ? 'Đang lưu…' : 'Lưu sản phẩm'}</button>
        </div>
      </form>
    </dialog>
  );
}
