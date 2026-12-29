# Bản dựng thử trang công khai (ngày 1–2, TV2)

Wireframe các trang công khai và bản đồ Leaflet chạy trên dữ liệu giả, dùng để thống nhất bố cục trước khi làm bằng React trong `frontend/`. Không thuộc mã nguồn ứng dụng: không import từ `frontend/`, không build bằng Vite.

- `index.html`: khung trang, điều hướng theo hash (`#/`, `#/products`, `#/artisans`, `#/map`, `#/trace/<mã lô>`).
- `wireframes.js`: wireframe trang chủ, danh mục tác phẩm, danh sách xưởng.
- `app.js`: bản đồ Leaflet, hồ sơ xưởng, chi tiết tác phẩm, nhật ký lô.
- `data.js`: dữ liệu giả lấy theo `backend/prisma/seed.js`; ảnh đọc trực tiếp từ `backend/prisma/seed-assets/`.

Leaflet 1.9.4 và font Playfair Display, Be Vietnam Pro tải từ CDN (unpkg, Google Fonts), nên cần mạng. Khi mất mạng, bản đồ chuyển sang sơ đồ vị trí theo toạ độ mẫu.

## Mở bản dựng thử

Chạy một web server tĩnh ở thư mục gốc repo rồi mở trang (mở trực tiếp file sẽ không đọc được ảnh):

```bash
npx serve .
# mở http://localhost:3000/docs/prototypes/public-pages/#/map
```
