import { createBrowserRouter, Link } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';
import HomePage from '../../features/catalog/HomePage.jsx';
import CatalogPage from '../../features/catalog/CatalogPage.jsx';
import ProductDetailPage from '../../features/catalog/ProductDetailPage.jsx';
import StudioProductsPage from '../../features/catalog/StudioProductsPage.jsx';
import ArtisanListPage from '../../features/artisans/ArtisanListPage.jsx';
import ArtisanDetailPage from '../../features/artisans/ArtisanDetailPage.jsx';
import MapPage from '../../features/artisans/MapPage.jsx';
import StudioProfilePage from '../../features/artisans/StudioProfilePage.jsx';

// Trang thuộc thành viên khác (news, trace, login...) chưa có: giữ chỗ để link không rơi vào 404.
const Soon = ({ title }) => (
  <div className="mx-auto max-w-xl px-4 py-16 text-center"><h1 className="text-2xl">{title}</h1><p className="mt-2 text-ink-600">Trang này đang được hoàn thiện.</p><Link to="/" className="btn-primary mt-6">Về trang chủ</Link></div>
);

export const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/products', element: <CatalogPage /> },
      { path: '/products/:slug', element: <ProductDetailPage /> },
      { path: '/artisans', element: <ArtisanListPage /> },
      { path: '/artisans/:slug', element: <ArtisanDetailPage /> },
      { path: '/map', element: <MapPage /> },
      { path: '/news', element: <Soon title="Tin tức" /> },
      { path: '/trace/:batchCode', element: <Soon title="Truy xuất nguồn gốc" /> },
      { path: '/login', element: <Soon title="Đăng nhập" /> },
      {
        element: <ProtectedRoute roles={['ARTISAN']} />,
        children: [
          { path: '/studio/profile', element: <StudioProfilePage /> },
          { path: '/studio/products', element: <StudioProductsPage /> },
        ],
      },
      { path: '*', element: <Soon title="Không tìm thấy trang" /> },
    ],
  },
]);
