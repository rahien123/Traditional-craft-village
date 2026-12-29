// Dữ liệu giả cho bản dựng thử, lấy theo dữ liệu seed hiện tại (backend/prisma/seed.js + seed-trace-products.json).
const workshops = [
  {
    "name": "Gốm Sứ Minh Long",
    "slug": "gom-minh-long",
    "lat": 20.9738,
    "lng": 105.9115,
    "address": "Xóm 3, Làng gốm Bát Tràng, Gia Lâm, Hà Nội",
    "specialty": "Gốm men lam vẽ tay",
    "cover": "artisans/gom-minh-long-cover.jpg",
    "products": [
      {
        "name": "Đôi chén trà men ngọc",
        "price": 280000,
        "image": "products/chen-tra-men-ngoc.jpg",
        "batch": "VCRAFT-K7Q2M9XB",
        "slug": "sp-gom-minh-long-5",
        "description": "Đồ trà thủ công, thân mỏng, men phủ đều. Thuộc lô sản xuất có nhật ký truy xuất qua mã QR. Ảnh minh họa: hiện vật gốm Việt Nam tại Bảo tàng Mỹ thuật Việt Nam (Hà Nội).",
        "category": "Ấm chén trà",
        "isUnique": false
      },
      {
        "name": "Đĩa men ngọc khắc hoa sen",
        "price": 450000,
        "image": "products/dia-men-ngoc-hoa-sen.jpg",
        "batch": "VCRAFT-K7Q2M9XB",
        "slug": "sp-gom-minh-long-6",
        "description": "Bát đĩa gốm dùng hằng ngày hoặc trưng bày. Thuộc lô sản xuất có nhật ký truy xuất qua mã QR. Ảnh minh họa: hiện vật gốm Việt Nam tại Bảo tàng Mỹ thuật Việt Nam (Hà Nội).",
        "category": "Bát đĩa",
        "isUnique": false
      }
    ],
    "isOpenForVisit": true,
    "openingHours": "08:00 - 17:30",
    "history": "Trải qua 4 đời gắn bó với nghề chuốt gốm men lam truyền thống Bát Tràng.",
    "verified": true,
    "gallery": "artisans/gom-minh-long-gallery-1.jpg",
    "visitNote": "Xưởng đón khách tham quan 08:00 - 17:30. Có thể xem thợ làm gốm và hỏi về các tác phẩm trong gian trưng bày."
  },
  {
    "name": "Gốm Hương Giang",
    "slug": "gom-huong-giang",
    "lat": 20.9752,
    "lng": 105.913,
    "address": "Xóm 2, Làng gốm Bát Tràng, Gia Lâm, Hà Nội",
    "specialty": "Gốm men ngọc & men rạn",
    "cover": "artisans/gom-huong-giang-cover.jpg",
    "products": [
      {
        "name": "Bình men lam vẽ chim và mẫu đơn",
        "price": 3200000,
        "image": "products/binh-chim-mau-don-met.jpg",
        "batch": "VCRAFT-R3P8T1WY",
        "slug": "sp-gom-huong-giang-1",
        "description": "Bình lọ thủ công, tạo dáng và trang trí tại xưởng. Thuộc lô sản xuất có nhật ký truy xuất qua mã QR. Ảnh minh họa: hiện vật gốm Việt Nam trong bộ sưu tập The Metropolitan Museum of Art.",
        "category": "Bình – lọ",
        "isUnique": true,
        "featuredOrder": 1
      },
      {
        "name": "Ấm men rạn dáng bí",
        "price": 850000,
        "image": "products/am-men-ran-ly.jpg",
        "batch": null,
        "slug": "sp-gom-huong-giang-2",
        "description": "Đồ trà thủ công, thân mỏng, men phủ đều. Ảnh minh họa: hiện vật gốm Việt Nam tại Bảo tàng Mỹ thuật Việt Nam (Hà Nội).",
        "category": "Ấm chén trà",
        "isUnique": false
      },
      {
        "name": "Bát men ngọc khắc hoa",
        "price": 320000,
        "image": "products/sp-xuong-gom-dinh-do-3.jpg",
        "batch": "VCRAFT-B2C3D4E5",
        "slug": "sp-gom-huong-giang-3",
        "description": "Bát đĩa gốm dùng hằng ngày hoặc trưng bày. Thuộc lô sản xuất có nhật ký truy xuất qua mã QR. Ảnh minh họa: hiện vật gốm Việt Nam tại Bảo tàng Mỹ thuật Việt Nam (Hà Nội).",
        "category": "Bát đĩa",
        "isUnique": false
      },
      {
        "name": "Cóc ngậm tiền men màu",
        "price": 680000,
        "image": "products/coc-ngam-tien.jpg",
        "batch": null,
        "slug": "sp-gom-huong-giang-4",
        "description": "Đồ gốm trang trí làm thủ công, mỗi chiếc có nét riêng.",
        "category": "Đồ trang trí",
        "isUnique": false
      },
      {
        "name": "Ống bút men lam vẽ mây",
        "price": 350000,
        "image": "products/ong-but-men-lam.jpg",
        "batch": "VCRAFT-R3P8T1WY",
        "slug": "sp-gom-huong-giang-5",
        "description": "Quà tặng gốm nhỏ gọn, phù hợp làm lưu niệm. Thuộc lô sản xuất có nhật ký truy xuất qua mã QR. Ảnh minh họa: hiện vật gốm Việt Nam tại Bảo tàng Mỹ thuật Việt Nam (Hà Nội).",
        "category": "Quà tặng",
        "isUnique": false
      },
      {
        "name": "Lư hương men lam vẽ mây",
        "price": 1500000,
        "image": "products/lu-huong-men-lam-bat-trang.jpg",
        "batch": "VCRAFT-R3P8T1WY",
        "slug": "sp-gom-huong-giang-6",
        "description": "Đồ thờ gốm theo kiểu dáng truyền thống. Thuộc lô sản xuất có nhật ký truy xuất qua mã QR. Ảnh minh họa: hiện vật gốm Việt Nam tại Bảo tàng Mỹ thuật Việt Nam (Hà Nội).",
        "category": "Đồ thờ",
        "isUnique": false
      }
    ],
    "isOpenForVisit": true,
    "openingHours": "08:00 - 18:00",
    "history": "Gia đình gìn giữ kỹ thuật men rạn cổ phục chế từ thế kỷ 18.",
    "verified": true,
    "gallery": "artisans/gom-huong-giang-gallery-1.jpg",
    "visitNote": "Xưởng đón khách tham quan 08:00 - 18:00. Có thể xem thợ làm gốm và hỏi về các tác phẩm trong gian trưng bày."
  },
  {
    "name": "Xưởng Gốm Đình Đô",
    "slug": "xuong-gom-dinh-do",
    "lat": 20.9721,
    "lng": 105.9095,
    "address": "Xóm 1, Làng gốm Bát Tràng, Gia Lâm, Hà Nội",
    "specialty": "Gốm đất nung truyền thống",
    "cover": "artisans/xuong-gom-dinh-do-cover.jpg",
    "products": [
      {
        "name": "Bình gốm sành nâu dáng cao",
        "price": 950000,
        "image": "products/binh-gom-phu-lang.jpg",
        "batch": "VCRAFT-N4M6V8XZ",
        "slug": "sp-xuong-gom-dinh-do-1",
        "description": "Bình lọ thủ công, tạo dáng và trang trí tại xưởng. Thuộc lô sản xuất có nhật ký truy xuất qua mã QR. Ảnh minh họa: gốm sành nâu làng Phù Lãng (Bắc Ninh).",
        "category": "Bình – lọ",
        "isUnique": false
      },
      {
        "name": "Chén chân cao vẽ rồng",
        "price": 420000,
        "image": "products/chen-chan-cao-rong-cma.jpg",
        "batch": null,
        "slug": "sp-xuong-gom-dinh-do-2",
        "description": "Đồ trà thủ công, thân mỏng, men phủ đều. Ảnh minh họa: hiện vật gốm Việt Nam trong bộ sưu tập Cleveland Museum of Art.",
        "category": "Ấm chén trà",
        "isUnique": false
      },
      {
        "name": "Đĩa men lam vẽ hoa",
        "price": 650000,
        "image": "products/dia-men-lam-chu-dau.jpg",
        "batch": null,
        "slug": "sp-xuong-gom-dinh-do-3",
        "description": "Bát đĩa gốm dùng hằng ngày hoặc trưng bày. Ảnh minh họa: đĩa gốm Chu Đậu (Hải Dương).",
        "category": "Bát đĩa",
        "isUnique": false
      },
      {
        "name": "Nghê đất nung",
        "price": 2400000,
        "image": "products/nghe-dat-nung.jpg",
        "batch": null,
        "slug": "sp-xuong-gom-dinh-do-4",
        "description": "Đồ gốm trang trí làm thủ công, mỗi chiếc có nét riêng. Ảnh minh họa: hiện vật gốm Việt Nam tại Bảo tàng Mỹ thuật Việt Nam (Hà Nội).",
        "category": "Đồ trang trí",
        "isUnique": true,
        "featuredOrder": 2
      },
      {
        "name": "Heo đất tiết kiệm",
        "price": 150000,
        "image": "products/heo-dat-tiet-kiem.jpg",
        "batch": null,
        "slug": "sp-xuong-gom-dinh-do-5",
        "description": "Quà tặng gốm nhỏ gọn, phù hợp làm lưu niệm.",
        "category": "Quà tặng",
        "isUnique": false
      },
      {
        "name": "Lư hương đất nung chạm rồng",
        "price": 3800000,
        "image": "products/lu-huong-tho-ha.jpg",
        "batch": "VCRAFT-N4M6V8XZ",
        "slug": "sp-xuong-gom-dinh-do-6",
        "description": "Đồ thờ gốm theo kiểu dáng truyền thống. Thuộc lô sản xuất có nhật ký truy xuất qua mã QR. Ảnh minh họa: hiện vật gốm Việt Nam tại Bảo tàng Mỹ thuật Việt Nam (Hà Nội).",
        "category": "Đồ thờ",
        "isUnique": true,
        "featuredOrder": 3
      }
    ],
    "isOpenForVisit": true,
    "openingHours": "08:30 - 17:00",
    "history": "Chuyên các dòng lu hũ, chum đất nung không tráng men chịu nhiệt tốt.",
    "verified": true,
    "gallery": "artisans/xuong-gom-dinh-do-gallery-1.jpg",
    "visitNote": "Xưởng đón khách tham quan 08:30 - 17:00. Có thể xem thợ làm gốm và hỏi về các tác phẩm trong gian trưng bày."
  },
  {
    "name": "Gốm Mỹ Nghệ Mai Trang",
    "slug": "gom-my-nghe-mai-trang",
    "lat": 20.9765,
    "lng": 105.9142,
    "address": "Xóm 4, Làng gốm Bát Tràng",
    "specialty": "Ấm chén tử sa & gốm mộc",
    "cover": "artisans/gom-my-nghe-mai-trang-cover.jpg",
    "products": [
      {
        "name": "Hũ men lục có nắp",
        "price": 1100000,
        "image": "products/hu-men-luc-met.jpg",
        "batch": null,
        "slug": "sp-gom-my-nghe-mai-trang-1",
        "description": "Bình lọ thủ công, tạo dáng và trang trí tại xưởng. Ảnh minh họa: hiện vật gốm Việt Nam trong bộ sưu tập The Metropolitan Museum of Art.",
        "category": "Bình – lọ",
        "isUnique": false
      },
      {
        "name": "Ấm men ngọc dáng quả dưa",
        "price": 1250000,
        "image": "products/am-men-ngoc-ly.jpg",
        "batch": "VCRAFT-A2B3C4D5",
        "slug": "sp-gom-my-nghe-mai-trang-2",
        "description": "Đồ trà thủ công, thân mỏng, men phủ đều. Thuộc lô sản xuất có nhật ký truy xuất qua mã QR. Ảnh minh họa: hiện vật gốm Việt Nam tại Bảo tàng Mỹ thuật Việt Nam (Hà Nội).",
        "category": "Ấm chén trà",
        "isUnique": true,
        "featuredOrder": 4
      },
      {
        "name": "Bát men ngọc khắc hoa",
        "price": 320000,
        "image": "products/sp-xuong-gom-dinh-do-3.jpg",
        "batch": null,
        "slug": "sp-gom-my-nghe-mai-trang-3",
        "description": "Bát đĩa gốm dùng hằng ngày hoặc trưng bày. Ảnh minh họa: hiện vật gốm Việt Nam tại Bảo tàng Mỹ thuật Việt Nam (Hà Nội).",
        "category": "Bát đĩa",
        "isUnique": false
      },
      {
        "name": "Phù điêu gốm sành",
        "price": 1800000,
        "image": "products/phu-dieu-phu-lang.jpg",
        "batch": null,
        "slug": "sp-gom-my-nghe-mai-trang-4",
        "description": "Đồ gốm trang trí làm thủ công, mỗi chiếc có nét riêng. Ảnh minh họa: phù điêu gốm làng Phù Lãng (Bắc Ninh).",
        "category": "Đồ trang trí",
        "isUnique": true
      },
      {
        "name": "Chuông gió nón lá",
        "price": 180000,
        "image": "products/chuong-gio-non-la.jpg",
        "batch": null,
        "slug": "sp-gom-my-nghe-mai-trang-5",
        "description": "Quà tặng gốm nhỏ gọn, phù hợp làm lưu niệm.",
        "category": "Quà tặng",
        "isUnique": false
      },
      {
        "name": "Chân đèn thờ men lam",
        "price": 2200000,
        "image": "products/chan-den-tho-men-lam.jpg",
        "batch": null,
        "slug": "sp-gom-my-nghe-mai-trang-6",
        "description": "Đồ thờ gốm theo kiểu dáng truyền thống. Ảnh minh họa: hiện vật gốm Việt Nam tại Bảo tàng Mỹ thuật Việt Nam (Hà Nội).",
        "category": "Đồ thờ",
        "isUnique": false
      }
    ],
    "isOpenForVisit": false,
    "openingHours": "09:00 - 17:00",
    "history": null,
    "verified": true,
    "gallery": "artisans/gom-my-nghe-mai-trang-gallery-1.jpg",
    "visitNote": "Xưởng hiện chưa nhận khách tham quan, chỉ trưng bày tác phẩm trực tuyến."
  },
  {
    "name": "Gốm Cổ Hoàng Hưng",
    "slug": "gom-co-hoang-hung",
    "lat": 20.9715,
    "lng": 105.9125,
    "address": "Xóm 5, Làng gốm Bát Tràng",
    "specialty": "Bình lọ men hoàng lưu",
    "cover": "artisans/gom-co-hoang-hung-cover.jpg",
    "products": [
      {
        "name": "Hũ men lam vẽ phượng giữa mây",
        "price": 2800000,
        "image": "products/hu-phuong-may-cma.jpg",
        "batch": "VCRAFT-E6F7G8H9",
        "slug": "sp-gom-co-hoang-hung-1",
        "description": "Bình lọ thủ công, tạo dáng và trang trí tại xưởng. Thuộc lô sản xuất có nhật ký truy xuất qua mã QR. Ảnh minh họa: hiện vật gốm Việt Nam trong bộ sưu tập Cleveland Museum of Art.",
        "category": "Bình – lọ",
        "isUnique": true
      },
      {
        "name": "Ấm quai đồng men nâu",
        "price": 950000,
        "image": "products/am-quai-dong-nguyen.jpg",
        "batch": null,
        "slug": "sp-gom-co-hoang-hung-2",
        "description": "Đồ trà thủ công, thân mỏng, men phủ đều. Ảnh minh họa: hiện vật gốm Việt Nam tại Bảo tàng Mỹ thuật Việt Nam (Hà Nội).",
        "category": "Ấm chén trà",
        "isUnique": true
      },
      {
        "name": "Đĩa men lam vẽ cá chép",
        "price": 1200000,
        "image": "products/dia-men-lam-ca-chep.jpg",
        "batch": "VCRAFT-X6Y7Z8A1",
        "slug": "sp-gom-co-hoang-hung-3",
        "description": "Bát đĩa gốm dùng hằng ngày hoặc trưng bày. Thuộc lô sản xuất có nhật ký truy xuất qua mã QR. Ảnh minh họa: đĩa gốm men lam thời Lê sơ, vùng châu thổ sông Hồng.",
        "category": "Bát đĩa",
        "isUnique": false
      },
      {
        "name": "Tượng đất nung Thanh Hà",
        "price": 450000,
        "image": "products/tuong-dat-nung-thanh-ha.jpg",
        "batch": null,
        "slug": "sp-gom-co-hoang-hung-4",
        "description": "Đồ gốm trang trí làm thủ công, mỗi chiếc có nét riêng. Ảnh minh họa: sản phẩm làng gốm Thanh Hà (Hội An).",
        "category": "Đồ trang trí",
        "isUnique": false
      },
      {
        "name": "Ống bút men lam vẽ mây",
        "price": 350000,
        "image": "products/ong-but-men-lam.jpg",
        "batch": null,
        "slug": "sp-gom-co-hoang-hung-5",
        "description": "Quà tặng gốm nhỏ gọn, phù hợp làm lưu niệm. Ảnh minh họa: hiện vật gốm Việt Nam tại Bảo tàng Mỹ thuật Việt Nam (Hà Nội).",
        "category": "Quà tặng",
        "isUnique": false
      },
      {
        "name": "Lư hương Bát Tràng",
        "price": 1650000,
        "image": "products/sp-gom-co-hoang-hung-6.jpg",
        "batch": null,
        "slug": "sp-gom-co-hoang-hung-6",
        "description": "Đồ thờ gốm theo kiểu dáng truyền thống.",
        "category": "Đồ thờ",
        "isUnique": false
      }
    ],
    "isOpenForVisit": false,
    "openingHours": "08:00 - 17:00",
    "history": null,
    "verified": true,
    "gallery": "artisans/gom-co-hoang-hung-gallery-1.jpg",
    "visitNote": "Xưởng hiện chưa nhận khách tham quan, chỉ trưng bày tác phẩm trực tuyến."
  },
  {
    "name": "Xưởng Gốm Bảo Long",
    "slug": "xuong-gom-bao-long",
    "lat": 20.9745,
    "lng": 105.916,
    "address": "Khu công nghiệp vừa & nhỏ Bát Tràng",
    "specialty": "Gốm sứ trang trí hiện đại",
    "cover": "artisans/xuong-gom-bao-long-cover.jpg",
    "products": [
      {
        "name": "Hũ gốm muối dưa",
        "price": 380000,
        "image": "products/hu-gom-muoi-dua-1.jpg",
        "batch": "VCRAFT-J2K3L4M5",
        "slug": "sp-xuong-gom-bao-long-1",
        "description": "Bình lọ thủ công, tạo dáng và trang trí tại xưởng. Thuộc lô sản xuất có nhật ký truy xuất qua mã QR.",
        "category": "Bình – lọ",
        "isUnique": false
      },
      {
        "name": "Ấm men lam dáng tròn",
        "price": 780000,
        "image": "products/am-men-lam-tran.jpg",
        "batch": null,
        "slug": "sp-xuong-gom-bao-long-2",
        "description": "Đồ trà thủ công, thân mỏng, men phủ đều. Ảnh minh họa: hiện vật gốm Việt Nam tại Bảo tàng Mỹ thuật Việt Nam (Hà Nội).",
        "category": "Ấm chén trà",
        "isUnique": false
      },
      {
        "name": "Đĩa men ngọc khắc hoa sen",
        "price": 450000,
        "image": "products/dia-men-ngoc-hoa-sen.jpg",
        "batch": null,
        "slug": "sp-xuong-gom-bao-long-3",
        "description": "Bát đĩa gốm dùng hằng ngày hoặc trưng bày. Ảnh minh họa: hiện vật gốm Việt Nam tại Bảo tàng Mỹ thuật Việt Nam (Hà Nội).",
        "category": "Bát đĩa",
        "isUnique": false
      },
      {
        "name": "Cóc ngậm tiền men màu",
        "price": 680000,
        "image": "products/coc-ngam-tien.jpg",
        "batch": null,
        "slug": "sp-xuong-gom-bao-long-4",
        "description": "Đồ gốm trang trí làm thủ công, mỗi chiếc có nét riêng.",
        "category": "Đồ trang trí",
        "isUnique": false
      },
      {
        "name": "Chuông gió nón lá",
        "price": 180000,
        "image": "products/chuong-gio-non-la.jpg",
        "batch": null,
        "slug": "sp-xuong-gom-bao-long-5",
        "description": "Quà tặng gốm nhỏ gọn, phù hợp làm lưu niệm.",
        "category": "Quà tặng",
        "isUnique": false
      },
      {
        "name": "Đèn dầu sứ men lam",
        "price": 550000,
        "image": "products/den-dau-su-men-lam.jpg",
        "batch": null,
        "slug": "sp-xuong-gom-bao-long-6",
        "description": "Đồ thờ gốm theo kiểu dáng truyền thống.",
        "category": "Đồ thờ",
        "isUnique": false
      }
    ],
    "isOpenForVisit": false,
    "openingHours": "08:00 - 17:00",
    "history": null,
    "verified": true,
    "gallery": "artisans/xuong-gom-bao-long-gallery-1.jpg",
    "visitNote": "Xưởng hiện chưa nhận khách tham quan, chỉ trưng bày tác phẩm trực tuyến."
  },
  {
    "name": "Gốm Gia Tộc Bích Hợp",
    "slug": "gom-gia-toc-bich-hop",
    "lat": 20.9772,
    "lng": 105.9102,
    "address": "Xóm 2, Làng gốm Bát Tràng",
    "specialty": "Bộ đồ ăn & gốm gia dụng cao cấp",
    "cover": "artisans/gom-gia-toc-bich-hop-cover.jpg",
    "products": [
      {
        "name": "Bình vôi gốm",
        "price": 1500000,
        "image": "products/binh-voi-4.jpg",
        "batch": null,
        "slug": "sp-gom-gia-toc-bich-hop-1",
        "description": "Bình lọ thủ công, tạo dáng và trang trí tại xưởng.",
        "category": "Bình – lọ",
        "isUnique": true
      },
      {
        "name": "Ấm men rạn dáng bí",
        "price": 850000,
        "image": "products/am-men-ran-ly.jpg",
        "batch": null,
        "slug": "sp-gom-gia-toc-bich-hop-2",
        "description": "Đồ trà thủ công, thân mỏng, men phủ đều. Ảnh minh họa: hiện vật gốm Việt Nam tại Bảo tàng Mỹ thuật Việt Nam (Hà Nội).",
        "category": "Ấm chén trà",
        "isUnique": false
      },
      {
        "name": "Đĩa men lam vẽ hoa",
        "price": 650000,
        "image": "products/dia-men-lam-chu-dau.jpg",
        "batch": "VCRAFT-P6Q7R8S9",
        "slug": "sp-gom-gia-toc-bich-hop-3",
        "description": "Bát đĩa gốm dùng hằng ngày hoặc trưng bày. Thuộc lô sản xuất có nhật ký truy xuất qua mã QR. Ảnh minh họa: đĩa gốm Chu Đậu (Hải Dương).",
        "category": "Bát đĩa",
        "isUnique": false
      },
      {
        "name": "Tượng đất nung Thanh Hà",
        "price": 450000,
        "image": "products/tuong-dat-nung-thanh-ha.jpg",
        "batch": null,
        "slug": "sp-gom-gia-toc-bich-hop-4",
        "description": "Đồ gốm trang trí làm thủ công, mỗi chiếc có nét riêng. Ảnh minh họa: sản phẩm làng gốm Thanh Hà (Hội An).",
        "category": "Đồ trang trí",
        "isUnique": false
      },
      {
        "name": "Heo đất tiết kiệm",
        "price": 150000,
        "image": "products/heo-dat-tiet-kiem.jpg",
        "batch": null,
        "slug": "sp-gom-gia-toc-bich-hop-5",
        "description": "Quà tặng gốm nhỏ gọn, phù hợp làm lưu niệm.",
        "category": "Quà tặng",
        "isUnique": false
      },
      {
        "name": "Chân đèn thờ men lam",
        "price": 2200000,
        "image": "products/chan-den-tho-men-lam.jpg",
        "batch": null,
        "slug": "sp-gom-gia-toc-bich-hop-6",
        "description": "Đồ thờ gốm theo kiểu dáng truyền thống. Ảnh minh họa: hiện vật gốm Việt Nam tại Bảo tàng Mỹ thuật Việt Nam (Hà Nội).",
        "category": "Đồ thờ",
        "isUnique": true
      }
    ],
    "isOpenForVisit": false,
    "openingHours": "08:00 - 17:30",
    "history": null,
    "verified": true,
    "gallery": "artisans/gom-gia-toc-bich-hop-gallery-1.jpg",
    "visitNote": "Xưởng hiện chưa nhận khách tham quan, chỉ trưng bày tác phẩm trực tuyến."
  },
  {
    "name": "Gốm Điêu Khắc Tuấn Đặng",
    "slug": "gom-dieu-khac-tuan-dang",
    "lat": 20.973,
    "lng": 105.9155,
    "address": "Xóm 3, Làng gốm Bát Tràng",
    "specialty": "Tượng gốm & phù điêu phong thuỷ",
    "cover": "artisans/gom-dieu-khac-tuan-dang-cover.jpg",
    "products": [
      {
        "name": "Hũ gốm muối dưa",
        "price": 380000,
        "image": "products/hu-gom-muoi-dua-2.jpg",
        "batch": null,
        "slug": "sp-gom-dieu-khac-tuan-dang-1",
        "description": "Bình lọ thủ công, tạo dáng và trang trí tại xưởng.",
        "category": "Bình – lọ",
        "isUnique": false
      },
      {
        "name": "Ấm quai đồng men nâu",
        "price": 950000,
        "image": "products/am-quai-dong-nguyen.jpg",
        "batch": null,
        "slug": "sp-gom-dieu-khac-tuan-dang-2",
        "description": "Đồ trà thủ công, thân mỏng, men phủ đều. Ảnh minh họa: hiện vật gốm Việt Nam tại Bảo tàng Mỹ thuật Việt Nam (Hà Nội).",
        "category": "Ấm chén trà",
        "isUnique": false
      },
      {
        "name": "Bát men ngọc khắc hoa",
        "price": 320000,
        "image": "products/sp-xuong-gom-dinh-do-3.jpg",
        "batch": null,
        "slug": "sp-gom-dieu-khac-tuan-dang-3",
        "description": "Bát đĩa gốm dùng hằng ngày hoặc trưng bày. Ảnh minh họa: hiện vật gốm Việt Nam tại Bảo tàng Mỹ thuật Việt Nam (Hà Nội).",
        "category": "Bát đĩa",
        "isUnique": false
      },
      {
        "name": "Phù điêu gốm sành",
        "price": 1800000,
        "image": "products/phu-dieu-phu-lang.jpg",
        "batch": null,
        "slug": "sp-gom-dieu-khac-tuan-dang-4",
        "description": "Đồ gốm trang trí làm thủ công, mỗi chiếc có nét riêng. Ảnh minh họa: phù điêu gốm làng Phù Lãng (Bắc Ninh).",
        "category": "Đồ trang trí",
        "isUnique": true
      },
      {
        "name": "Cóc ngậm tiền men màu",
        "price": 680000,
        "image": "products/coc-ngam-tien.jpg",
        "batch": "VCRAFT-T2U3V4W5",
        "slug": "sp-gom-dieu-khac-tuan-dang-5",
        "description": "Quà tặng gốm nhỏ gọn, phù hợp làm lưu niệm. Thuộc lô sản xuất có nhật ký truy xuất qua mã QR.",
        "category": "Quà tặng",
        "isUnique": false
      },
      {
        "name": "Lư hương đất nung chạm rồng",
        "price": 3800000,
        "image": "products/lu-huong-tho-ha.jpg",
        "batch": null,
        "slug": "sp-gom-dieu-khac-tuan-dang-6",
        "description": "Đồ thờ gốm theo kiểu dáng truyền thống. Ảnh minh họa: hiện vật gốm Việt Nam tại Bảo tàng Mỹ thuật Việt Nam (Hà Nội).",
        "category": "Đồ thờ",
        "isUnique": true
      }
    ],
    "isOpenForVisit": false,
    "openingHours": "08:00 - 17:00",
    "history": null,
    "verified": true,
    "gallery": "artisans/gom-dieu-khac-tuan-dang-gallery-1.jpg",
    "visitNote": "Xưởng hiện chưa nhận khách tham quan, chỉ trưng bày tác phẩm trực tuyến."
  }
];
const lots = {
  "VCRAFT-K7Q2M9XB": {
    "title": "Lô chén trà men ngọc",
    "story": "Nhật ký mẫu theo dõi một mẻ chén và đĩa men ngọc từ khâu luyện đất đến khi ra lò. Ảnh minh họa chụp tại các xưởng gốm Bát Tràng.",
    "steps": [
      {
        "name": "Luyện đất & lọc tạp chất",
        "desc": "Đất sét được ngâm, lọc qua bể lắng rồi ủ cho dẻo trước khi lên bàn xoay.",
        "image": "batches/VCRAFT-K7Q2M9XB-step-1.jpg"
      },
      {
        "name": "Vuốt chén trên bàn xoay",
        "desc": "Người thợ giữ ngón tay làm cữ để thành chén mỏng đều khi bàn xoay quay.",
        "image": "batches/VCRAFT-K7Q2M9XB-step-2.jpg"
      },
      {
        "name": "Tiện chân & sửa dáng",
        "desc": "Khi phôi se mặt, thợ dùng dao tiện gọt chân và vành chén cho cân.",
        "image": "batches/VCRAFT-K7Q2M9XB-step-3.jpg"
      },
      {
        "name": "Tráng men ngọc",
        "desc": "Từng chiếc chén mộc được nhúng men, chân chén được lau sạch trước khi nung.",
        "image": "batches/VCRAFT-K7Q2M9XB-step-4.jpg"
      },
      {
        "name": "Xếp lò & nung",
        "desc": "Chén được xếp kín lò, nung ở nhiệt độ cao rồi để nguội tự nhiên trước khi ra lò.",
        "image": "batches/VCRAFT-K7Q2M9XB-step-5.jpg"
      }
    ]
  },
  "VCRAFT-R3P8T1WY": {
    "title": "Lô bình men lam đổ khuôn",
    "story": "Nhật ký mẫu cho một mẻ bình, ống bút và lư hương men lam tạo hình bằng khuôn thạch cao. Ảnh minh họa chụp tại các xưởng gốm Bát Tràng.",
    "steps": [
      {
        "name": "Chuẩn bị khuôn thạch cao",
        "desc": "Khuôn được lau sạch, ráp chặt và xếp thành hàng trước khi rót hồ.",
        "image": "batches/VCRAFT-R3P8T1WY-step-1.jpg"
      },
      {
        "name": "Rót hồ & tách phôi",
        "desc": "Hồ đất được rót đầy khuôn; khi thành phôi đủ dày thì đổ hồ thừa và tháo khuôn lấy phôi.",
        "image": "batches/VCRAFT-R3P8T1WY-step-2.jpg"
      },
      {
        "name": "Sửa mộc",
        "desc": "Thợ gọt đường ráp, khoét lỗ và làm nhẵn bề mặt phôi bằng dao và bọt biển ẩm.",
        "image": "batches/VCRAFT-R3P8T1WY-step-3.jpg"
      },
      {
        "name": "Vẽ men lam",
        "desc": "Họa tiết chim, mây và hoa được vẽ tay bằng màu lam trên nền mộc trước khi phủ men trong.",
        "image": "batches/VCRAFT-R3P8T1WY-step-4.jpg"
      },
      {
        "name": "Ra lò & đóng gói rơm",
        "desc": "Sản phẩm được bọc giấy, lót rơm và xếp vào sọt tre để vận chuyển.",
        "image": "batches/VCRAFT-R3P8T1WY-step-5.jpg"
      }
    ]
  },
  "VCRAFT-N4M6V8XZ": {
    "title": "Lô bình và lư hương đất nung",
    "story": "Nhật ký mẫu cho một mẻ bình và lư hương đất nung. Ảnh minh họa chụp tại Bát Tràng (Hà Nội) và làng gốm Phù Lãng (Bắc Ninh).",
    "steps": [
      {
        "name": "Tập kết đất nguyên liệu",
        "desc": "Đất và cao lanh được chở về bãi, phân loại theo màu trước khi đem ngâm.",
        "image": "batches/VCRAFT-N4M6V8XZ-step-1.jpg"
      },
      {
        "name": "Chuốt phôi trên bàn xoay",
        "desc": "Bàn tay vuốt theo vòng quay, nâng dần thân bình lên cao và đều.",
        "image": "batches/VCRAFT-N4M6V8XZ-step-2.jpg"
      },
      {
        "name": "Phơi mộc trong xưởng",
        "desc": "Phôi được xếp chồng trong xưởng cho se đều, tránh nắng gắt làm nứt.",
        "image": "batches/VCRAFT-N4M6V8XZ-step-3.jpg"
      },
      {
        "name": "Nung lò",
        "desc": "Sản phẩm xếp kín trong lò, lửa được tăng từ từ để đất chín đều.",
        "image": "batches/VCRAFT-N4M6V8XZ-step-4.jpg"
      },
      {
        "name": "Ra lò & phân loại",
        "desc": "Thợ lấy hàng ra lò, gõ nghe tiếng để loại bỏ sản phẩm nứt.",
        "image": "batches/VCRAFT-N4M6V8XZ-step-5.jpg"
      }
    ]
  },
  "VCRAFT-A2B3C4D5": {
    "title": "Lô ấm trà men ngọc dáng quả dưa",
    "story": null,
    "steps": [
      {
        "name": "Tạo dáng thân ấm",
        "desc": "Thân ấm mộc được xếp chồng, chờ gắn vòi và quai.",
        "image": "batches/VCRAFT-A2B3C4D5-step-1.jpg"
      },
      {
        "name": "Phơi ấm mộc",
        "desc": "Ấm đã gắn vòi, quai được xếp phơi cho khô đều trước khi tráng men.",
        "image": "batches/VCRAFT-A2B3C4D5-step-2.jpg"
      }
    ]
  },
  "VCRAFT-E6F7G8H9": {
    "title": "Lô hũ và lục bình men lam",
    "story": null,
    "steps": [
      {
        "name": "Chuốt phôi bình cao",
        "desc": "Ghép các đoạn thân bình và chuốt lại trên bàn xoay.",
        "image": "batches/VCRAFT-E6F7G8H9-step-1.jpg"
      },
      {
        "name": "Phơi phôi trong xưởng",
        "desc": "Phôi được đặt lên giá gỗ, phơi trong bóng râm để không bị nứt.",
        "image": "batches/VCRAFT-E6F7G8H9-step-2.jpg"
      }
    ]
  },
  "VCRAFT-J2K3L4M5": {
    "title": "Lô hũ sành và chậu gốm",
    "story": null,
    "steps": [
      {
        "name": "Sửa mộc chậu",
        "desc": "Thợ gọt mép và làm nhẵn thành chậu sau khi tháo khuôn.",
        "image": "batches/VCRAFT-J2K3L4M5-step-1.jpg"
      },
      {
        "name": "Ra lò & phân loại",
        "desc": "Hũ, chậu ra lò được gõ thử tiếng, chọn hàng đạt rồi bày bán.",
        "image": "batches/VCRAFT-J2K3L4M5-step-2.jpg"
      }
    ]
  },
  "VCRAFT-P6Q7R8S9": {
    "title": "Lô đĩa men lam vẽ hoa",
    "story": null,
    "steps": [
      {
        "name": "Nung sơ phôi",
        "desc": "Phôi được nung lần đầu cho cứng trước khi vẽ và tráng men.",
        "image": "batches/VCRAFT-P6Q7R8S9-step-1.jpg"
      },
      {
        "name": "Lót rơm đóng gói",
        "desc": "Thành phẩm được bọc giấy, lót rơm trong sọt tre trước khi giao.",
        "image": "batches/VCRAFT-P6Q7R8S9-step-2.jpg"
      }
    ]
  },
  "VCRAFT-T2U3V4W5": {
    "title": "Lô tượng cóc ngậm tiền",
    "story": null,
    "steps": [
      {
        "name": "Đổ khuôn tượng",
        "desc": "Khuôn thạch cao nhiều mảnh được ráp lại và rót hồ để tạo phôi tượng.",
        "image": "batches/VCRAFT-T2U3V4W5-step-1.jpg"
      },
      {
        "name": "Sửa mộc tượng",
        "desc": "Tượng mộc tháo khuôn được gọt đường ráp, chờ phơi khô rồi vẽ men màu.",
        "image": "batches/VCRAFT-T2U3V4W5-step-2.jpg"
      }
    ]
  },
  "VCRAFT-X6Y7Z8A1": {
    "title": "Lô đĩa men lam vẽ cá chép",
    "story": null,
    "steps": [
      {
        "name": "Lau mộc",
        "desc": "Phôi được lau bằng bọt biển ẩm cho mịn trước khi vẽ lam.",
        "image": "batches/VCRAFT-X6Y7Z8A1-step-1.jpg"
      },
      {
        "name": "Chở hàng đi giao",
        "desc": "Thành phẩm được xếp lên xe đạp thồ, chở ra cửa hàng trong làng.",
        "image": "batches/VCRAFT-X6Y7Z8A1-step-2.jpg"
      }
    ]
  },
  "VCRAFT-B2C3D4E5": {
    "title": "Lô bát men ngọc khắc hoa",
    "story": null,
    "steps": [
      {
        "name": "Sửa mộc bát",
        "desc": "Kiểm tra từng bát mộc và gọt sạch bavia trước khi tráng men.",
        "image": "batches/VCRAFT-B2C3D4E5-step-1.jpg"
      },
      {
        "name": "Xếp hàng lên xe",
        "desc": "Hàng được lót rơm dày và xếp lên xe tải để chuyển đi.",
        "image": "batches/VCRAFT-B2C3D4E5-step-2.jpg"
      }
    ]
  }
};
