import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import Chatbot from './Chatbot';
import { ToastContainer } from '@/context';

export default function Layout() {
  const location = useLocation();
  const isHome = location.pathname === '/';

  return (
    <div className="app-layout">
      <Navbar />
      <main className={isHome ? 'main-content-full' : 'main-content'}>
        <Outlet />
      </main>
      <Footer />
      <Chatbot />
      <ToastContainer />
    </div>
  );
}
