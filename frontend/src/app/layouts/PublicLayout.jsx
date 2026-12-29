import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import Brand from '../../components/shared/Brand.jsx';

const LINKS = [['/', 'Trang chủ'], ['/products', 'Tác phẩm'], ['/artisans', 'Xưởng gốm'], ['/map', 'Bản đồ'], ['/news', 'Tin làng nghề']];

const navClass = ({ isActive }) => `flex min-h-[44px] items-center border-b-2 px-1 text-[15px] transition ${isActive ? 'border-clay-500 font-semibold text-clay-600' : 'border-transparent text-ink-900 hover:text-clay-600'}`;

function Header() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <header className="sticky top-0 z-30 bg-paper-50 shadow-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link to="/" onClick={close} aria-label="vCraft, về trang chủ" className="rounded"><Brand /></Link>
        <button type="button" className="btn-ghost md:hidden" aria-expanded={open} aria-controls="main-nav" onClick={() => setOpen(!open)}>{open ? 'Đóng' : 'Menu'}</button>
        <nav id="main-nav" aria-label="Điều hướng chính" className={`${open ? 'flex' : 'hidden'} absolute inset-x-0 top-full flex-col gap-1 bg-paper-50 px-4 pb-4 pt-2 shadow-md md:static md:flex md:flex-row md:items-center md:gap-5 md:bg-transparent md:p-0 md:shadow-none`}>
          {LINKS.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'} className={navClass} onClick={close}>{label}</NavLink>)}
          <Link to="/studio/products" onClick={close} className="btn mt-2 bg-lam-700 text-white hover:bg-lam-900 md:mt-0">Xưởng của tôi</Link>
        </nav>
      </div>
      <div aria-hidden className="band-hoivan" />
    </header>
  );
}

function Footer() {
  const link = 'inline-flex min-h-[44px] items-center text-paper-100 underline-offset-4 hover:underline md:min-h-[32px]';
  return (
    <footer>
      <div aria-hidden className="band-sen" />
      <div className="bg-lam-900 text-paper-100">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-[2fr_1fr_1fr]">
          <div>
            <Brand tone="dark" />
            <p className="mt-5 max-w-sm font-display text-xl leading-snug text-paper-50">Tinh hoa làng nghề, muôn phương lan tỏa</p>
          </div>
          <nav aria-label="Khám phá">
            <p className="font-semibold text-paper-50">Khám phá</p>
            <ul className="mt-2 text-sm">
              {LINKS.slice(1).map(([to, label]) => <li key={to}><Link to={to} className={link}>{label}</Link></li>)}
            </ul>
          </nav>
          <div>
            <p className="font-semibold text-paper-50">Ghé làng</p>
            <p className="mt-3 text-sm leading-relaxed">Làng gốm Bát Tràng,<br />Gia Lâm, Hà Nội</p>
            <Link to="/map" className={`${link} mt-1 text-sm`}>Tìm xưởng đang mở cửa</Link>
          </div>
        </div>
        <p className="border-t border-white/15 px-4 py-4 text-center text-xs text-paper-200">Ảnh minh họa phần lớn từ Wikimedia Commons, đã cắt và chỉnh sửa. Tên xưởng và sản phẩm là dữ liệu mẫu.</p>
      </div>
    </footer>
  );
}

export default function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1"><Outlet /></main>
      <Footer />
    </div>
  );
}
