/**
 * Điểm bấm trên ảnh bìa từng xưởng cho phần "tham quan gian trưng bày".
 * x, y: vị trí theo % chiều rộng / chiều cao ảnh bìa (gốc ở góc trên trái).
 * product: hậu tố slug sản phẩm trong seed (`sp-<slug xưởng>-<n>`); sản phẩm bị ẩn hoặc không có thì điểm đó tự ẩn.
 * note: điểm chỉ có lời giới thiệu, không dẫn tới sản phẩm.
 * Chỉ dùng cho dữ liệu mẫu: hộ tự đăng ký sau này chưa có điểm bấm, trang hiện ảnh bìa như bình thường.
 */
export const SHOWROOM_SPOTS = {
  'gom-co-hoang-hung': [
    { x: 70, y: 46, product: 1 },
    { x: 38, y: 42, note: 'Men rạn: lớp men co lại khi nguội nên nứt thành vân nhỏ, mỗi chiếc rạn một kiểu khác nhau.' },
    { x: 18, y: 86, product: 2 },
  ],
  'gom-dieu-khac-tuan-dang': [
    { x: 58, y: 14, product: 5 },
    { x: 55, y: 88, note: 'Tượng ông câu cá được nặn tay từng chiếc rồi mới phủ men nhiều màu.' },
    { x: 14, y: 62, product: 6 },
  ],
  'gom-gia-toc-bich-hop': [
    { x: 30, y: 62, product: 3 },
    { x: 55, y: 33, note: 'Ấm chén vẽ lam được bày theo bộ, khách chọn mẫu hoa văn rồi hộ đóng hộp làm quà.' },
    { x: 86, y: 78, note: 'Bát đĩa xếp chồng theo màu men để khách dễ so sánh các mẫu với nhau.' },
  ],
  'gom-huong-giang': [
    { x: 66, y: 58, product: 1 },
    { x: 40, y: 76, product: 4 },
    { x: 15, y: 80, note: 'Chậu đất nung bày ngoài sân để khách chọn cỡ, hộ nhận đặt theo kích thước riêng.' },
  ],
  'gom-minh-long': [
    { x: 7, y: 82, note: 'Phôi mộc vừa tạo dáng được xếp hàng chờ khô hẳn rồi mới tráng men và vào lò.' },
    { x: 85, y: 64, product: 5 },
    { x: 60, y: 48, product: 6 },
  ],
  'gom-my-nghe-mai-trang': [
    { x: 45, y: 50, product: 3 },
    { x: 66, y: 28, note: 'Máy tạo hình bát: tay đòn ép đất lên khuôn đang quay để các bát trong một bộ đều nhau.' },
    { x: 86, y: 14, note: 'Khuôn thạch cao treo trên tường, mỗi khuôn dùng cho một mẫu bát hoặc đĩa.' },
  ],
  'xuong-gom-bao-long': [
    { x: 27, y: 55, product: 1 },
    { x: 52, y: 22, note: 'Phôi mộc chưa tráng men, màu trắng ngà của đất sét Bát Tràng.' },
    { x: 42, y: 78, product: 6 },
  ],
  'xuong-gom-dinh-do': [
    { x: 42, y: 30, product: 1 },
    { x: 28, y: 8, product: 6 },
    { x: 9, y: 62, note: 'Tranh gốm đắp nổi: đất được đắp thành hình trên tấm nền rồi nung, không vẽ phẳng.' },
    { x: 44, y: 80, product: 4 },
  ],
};

/** Ghép điểm bấm với sản phẩm thật của xưởng; bỏ các điểm trỏ tới sản phẩm không còn hiển thị. */
export function spotsFor(artisanSlug, products = []) {
  const spots = SHOWROOM_SPOTS[artisanSlug];
  if (!spots) return [];
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  return spots
    .map((s) => (s.product ? { ...s, item: bySlug.get(`sp-${artisanSlug}-${s.product}`) } : s))
    .filter((s) => s.note || s.item);
}
