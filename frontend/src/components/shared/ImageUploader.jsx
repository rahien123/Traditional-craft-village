import { useRef, useState } from 'react';
import { uploadImages } from '../../api/media.api.js';
import { errorMessage } from '../../api/client.js';

/**
 * Chọn tối đa `max` ảnh; tải lên ngay (POST /uploads/images) và giữ mảng Image { url, thumbnailUrl }.
 * `value`/`onChange` là mảng Image (ảnh đầu tiên là ảnh đại diện).
 */
export default function ImageUploader({ value = [], onChange, max = 10, error }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  async function pick(event) {
    const files = [...event.target.files];
    event.target.value = '';
    if (!files.length) return;
    if (value.length + files.length > max) return setProblem(`Tối đa ${max} ảnh`);
    if (files.some((f) => f.size > 5 * 1024 * 1024)) return setProblem('Mỗi ảnh tối đa 5MB');
    setBusy(true); setProblem('');
    try {
      const { data } = await uploadImages(files);
      onChange([...value, ...data]);
    } catch (e) {
      setProblem(errorMessage(e, 'Không tải được ảnh'));
    } finally { setBusy(false); }
  }

  const remove = (i) => onChange(value.filter((_, k) => k !== i));
  const makeCover = (i) => onChange([value[i], ...value.filter((_, k) => k !== i)]);

  return (
    <div>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {value.map((img, i) => (
          <li key={img.url} className="relative">
            <img src={img.thumbnailUrl} alt={`Ảnh ${i + 1}`} className="aspect-square w-full rounded-lg object-cover" />
            {i === 0 && <span className="badge absolute left-1 top-1 bg-gold-500 text-ink-900">Ảnh đại diện</span>}
            <div className="mt-1 flex gap-1 text-xs">
              {i > 0 && <button type="button" className="underline" onClick={() => makeCover(i)}>Đặt đại diện</button>}
              <button type="button" className="ml-auto text-danger-600 underline" onClick={() => remove(i)}>Xoá</button>
            </div>
          </li>
        ))}
        {value.length < max && (
          <li>
            <button type="button" onClick={() => input.current.click()} disabled={busy}
              className="flex aspect-square w-full items-center justify-center rounded-lg border-2 border-dashed border-paper-200 text-sm text-ink-600 hover:bg-paper-100">
              {busy ? 'Đang tải…' : '+ Thêm ảnh'}
            </button>
          </li>
        )}
      </ul>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={pick} />
      {(problem || error) && <p role="alert" className="mt-1 text-sm text-danger-600">{problem || error}</p>}
    </div>
  );
}
