import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';

// Khung tối thiểu để chạy các trang của TV2; TV1 giữ bộ UI và sẽ thay bằng bản hoàn chỉnh.
const links = [['/', 'Trang chủ'], ['/products', 'Tác phẩm'], ['/artisans', 'Xưởng gốm'], ['/map', 'Bản đồ']];

export default function PublicLayout() {
  const [open, setOpen] = useState(false);
  const cls = ({ isActive }) => `flex min-h-[44px] items-center px-3 text-sm ${isActive ? 'font-semibold text-clay-600' : 'text-ink-900'}`;
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-paper-200 bg-paper-50/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4">
          <Link to="/" className="font-display text-xl font-bold text-clay-500">vCraft</Link>
          <button className="btn-ghost md:hidden" aria-expanded={open} aria-controls="main-nav" onClick={() => setOpen(!open)}>Menu</button>
          <nav id="main-nav" aria-label="Điều hướng chính" className={`${open ? 'flex' : 'hidden'} absolute left-0 right-0 top-full flex-col border-b border-paper-200 bg-paper-50 px-4 md:static md:flex md:flex-row md:border-0 md:bg-transparent md:px-0`}>
            {links.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'} className={cls} onClick={() => setOpen(false)}>{label}</NavLink>)}
            <NavLink to="/studio/products" className={cls} onClick={() => setOpen(false)}>Xưởng của tôi</NavLink>
          </nav>
        </div>
      </header>
      <main className="flex-1"><Outlet /></main>
      <footer className="border-t border-paper-200 bg-paper-100 py-6 text-center text-sm text-ink-600">
        <p className="font-display text-base text-ink-900">vCraft</p>
        <p>Tinh hoa làng nghề, muôn phương lan tỏa</p>
      </footer>
    </div>
  );
}
