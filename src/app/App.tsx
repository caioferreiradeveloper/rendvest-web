import { BrowserRouter } from 'react-router-dom';
import CookieNotice from '@components/privacy/CookieNotice';
import { AuthProvider } from '../contexts/AuthContext';
import { ToastProvider } from '../contexts/ToastContext';
import AppRoutes from '../routes/AppRoutes';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ToastProvider>
          <AppRoutes />
          <CookieNotice />
        </ToastProvider>
      </BrowserRouter>
    </AuthProvider>
  );
}
