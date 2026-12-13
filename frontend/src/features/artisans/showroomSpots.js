// Ảnh riêng cho tour, giữ ảnh bìa khu sản xuất trong hồ sơ.
export const TOUR_IMAGES = {
  'gom-minh-long': {
    src: new URL('./bat-trang-men-lam.jpg', import.meta.url).href,
    alt: 'Gian gốm men lam tại Bát Tràng',
    author: '松岡明芳',
    source: 'Xã_Bát_Tràng、鉢塲社_バチャン村_DSCF2647.JPG',
    license: '3.0',
  },
  'gom-my-nghe-mai-trang': {
    src: new URL('./bat-trang-hoa-vang.jpg', import.meta.url).href,
    alt: 'Kệ chén, đĩa và bình gốm vẽ hoa vàng tại Bát Tràng',
    author: 'Donald Trung',
    source: 'Ceramics_shop_in_Bát_Tràng,_Hanoi_(1_March_2018)_63.jpg',
    license: '4.0',
  },
  'xuong-gom-bao-long': {
    src: new URL('./bat-trang-hu-gom.jpg', import.meta.url).href,
    alt: 'Hũ gốm Bát Tràng vẽ cá, hoa sen và trái cây',
    author: 'Hungda',
    source: 'Vase_by_Bat_Trang_ceramic_for_pickling.JPG',
    license: '3.0',
    // Ảnh dọc được đặt giữa hai dải nền mờ trong tệp seed.
    aspect: 3 / 4,
  },
};

// Tọa độ (%) trên ảnh tham quan. related chỉ gợi ý một mẫu khác cùng chủ đề ở xưởng.
export const SHOWROOM_SPOTS = {
  'gom-co-hoang-hung': [
    { x: 75, y: 53, title: 'Phong cảnh trên nền men rạn', note: 'Những đường rạn nhỏ chạy qua cả mái nhà và cành thông vẽ bằng nét lam.', related: 1 },
    { x: 41, y: 47, title: 'Bình hoa nhiều màu', note: 'Trên chiếc bình bên cạnh, những bông hoa trắng nổi bật giữa lá xanh và nền xanh nhạt.' },
    { x: 20, y: 66, title: 'Hàng bình có vòi', note: 'Nhìn dọc theo kệ, bạn sẽ thấy những chiếc vòi xanh được gắn sát chân bình.' },
  ],
  'gom-dieu-khac-tuan-dang': [
    { x: 53, y: 19, title: 'Ông lão áo xanh', note: 'Ông lão ngồi nghiêng, một chân co lên sát người. Bên chân ông là chiếc giỏ nhỏ màu vàng.', related: 5 },
    { x: 60, y: 85, title: 'Những dáng ngồi trên kệ dưới', note: 'Ba pho tượng ngồi cạnh nhau, mỗi người nghiêng đầu và đặt tay theo một cách riêng.' },
    { x: 12, y: 53, title: 'Kệ tượng thu nhỏ', note: 'Dọc lối đi bên trái, từng hàng tượng nhỏ nối nhau vào sâu trong gian trưng bày.' },
  ],
  'gom-gia-toc-bich-hop': [
    { x: 29, y: 64, title: 'Bát hoa lam', note: 'Những dải hoa văn xanh chạy quanh thành bát. Khi xếp chồng, các dải hoa văn tạo thành từng vòng nối tiếp.' },
    { x: 57, y: 38, title: 'Bộ trà trên kệ kính', note: 'Chiếc ấm màu sáng nằm giữa những chén có quai, mỗi chén đặt trên một đĩa lót.' },
    { x: 51, y: 77, title: 'Đĩa vuông cạnh bát tròn', note: 'Ở góc kệ, những chồng đĩa vuông viền lam nằm xen giữa các dãy bát tròn.' },
  ],
  'gom-huong-giang': [
    { x: 67, y: 59, title: 'Dãy bình phía cuối sân', note: 'Qua khoảng sân lát gạch là những chiếc bình cao, thân trắng với hoa văn xanh lam.', related: 1 },
    { x: 38, y: 78, title: 'Những con vật bằng gốm', note: 'Ở mép kệ, những con vật thân tròn, chân ngắn đứng thành hàng. Các đốm đen trên nền trắng tạo cho mỗi con một vẻ riêng.' },
    { x: 21, y: 77, title: 'Chậu gốm dưới gốc cây', note: 'Những chiếc chậu màu nâu đỏ được lồng vào nhau. Bạn có thể thấy cả miệng tròn lẫn miệng đa giác.' },
  ],
  'gom-minh-long': [
    { x: 43, y: 57, title: 'Bát hoa lam giữa gian', note: 'Trên kệ giữa, những chiếc bát vẽ lam được xếp cạnh bát trắng. Nhìn dọc theo miệng bát, bạn sẽ thấy các nét vẽ nối nhau thành từng dải.' },
    { x: 12, y: 31, title: 'Đôi rồng trên nền men trắng', note: 'Trên chiếc bình hình trụ bên trái, hai con rồng hướng về viên ngọc ở giữa. Dải hoa văn gấp khúc ôm quanh miệng bình.' },
    { x: 56, y: 19, title: 'Bộ tranh phía cuối gian', note: 'Phía trên kệ bát đĩa là bốn bức tranh dọc. Cành cây và dáng chim hiện lên trên nền sáng trong từng khung gỗ sẫm màu.' },
    { x: 79, y: 35, title: 'Phong cảnh trên thân lọ', note: 'Ở kệ bên phải, những mái nhà nằm giữa các tán cây. Nét lam đậm nhạt trải theo đường cong của thân lọ, ngay dưới phần cổ thắt và miệng loe.', related: 1 },
  ],
  'gom-my-nghe-mai-trang': [
    { x: 68, y: 61, title: 'Đĩa hoa vàng', note: 'Những cành hoa uốn quanh vòng tròn giữa lòng đĩa. Viền đĩa lượn nhẹ như một hàng cánh hoa.', related: 3 },
    { x: 22, y: 47, title: 'Chén nhỏ trên khay dài', note: 'Trên kệ kính bên trái, chén được xếp thành từng hàng. Nét vẽ màu vàng trên thân chén lặp lại ở thành khay.' },
    { x: 35, y: 78, title: 'Bình hoa miệng loe', note: 'Ngay dưới kệ chén là những chiếc bình bụng tròn, cổ thắt. Cành hoa trải rộng ở phần thân phình nhất.' },
    { x: 86, y: 37, title: 'Hai chiếc chén trên đĩa lớn', note: 'Ở góc phải, hai chiếc chén nằm gọn trong lòng đĩa. Hãy nhìn sát mép đĩa để thấy đường viền lượn sóng.' },
  ],
  'xuong-gom-bao-long': [
    { x: 55, y: 59, title: 'Cá trắng trên nền lam', note: 'Ở giữa gian, từng hàng cá trắng bơi ngang thân hũ. Chỉ vài nét lam mảnh đã gợi ra mắt và vây cá.', related: 1 },
    { x: 26, y: 58, title: 'Cá lam trên nền trắng', note: 'Chiếc hũ bên trái đảo ngược hai màu. Những con cá nhỏ được vẽ bằng nét lam, nằm giữa hai dải sóng ở nắp và chân hũ.' },
    { x: 81, y: 58, title: 'Những lát dưa hấu', note: 'Những miếng dưa đỏ viền xanh xuất hiện trên cả thân và nắp hũ. Các chấm đen nhỏ là hạt dưa.' },
    { x: 67, y: 36, title: 'Hoa sen và dây lá', note: 'Nhìn lên hàng sau, bạn sẽ thấy những bông sen vẽ lam xen giữa các nhánh lá cuộn tròn trên nền trắng.' },
  ],
  'xuong-gom-dinh-do': [
    { x: 43, y: 23, title: 'Bình trang trí hoa sen', note: 'Hoa sen vàng vươn lên từ những chiếc lá sẫm màu trên thân bình nâu đỏ.', related: 1 },
    { x: 25, y: 10, title: 'Đèn gốm mái đình', note: 'Dưới phần mái cong, các khe hình lá được trổ xuyên qua thân đèn.' },
    { x: 9, y: 61, title: 'Tranh gốm trước cửa xưởng', note: 'Những bức tranh nhỏ tựa sát nhau dưới chân kệ. Nền đất đỏ làm nổi bật các mảng màu vàng, xanh và trắng.' },
    { x: 41, y: 82, title: 'Nhóm tượng gốm đội nón', note: 'Ba nhân vật đứng sát nhau dưới những vành nón rộng. Mỗi bộ áo có một kiểu trang trí riêng.' },
  ],
};

export function spotsFor(artisanSlug, products = []) {
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  return (SHOWROOM_SPOTS[artisanSlug] ?? []).map((spot) => ({
    ...spot,
    item: spot.related ? bySlug.get(`sp-${artisanSlug}-${spot.related}`) : undefined,
  }));
}
