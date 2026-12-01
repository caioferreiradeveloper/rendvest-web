import { useState } from 'react';
import { Cookie } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { cookiePolicyPath } from './cookiePolicy';
import './CookieNotice.scss';

const noticeStorageKey = 'rendvest.cookie-notice.v1';

function hasAcknowledgedNotice() {
  try {
    return window.localStorage.getItem(noticeStorageKey) === 'acknowledged';
  } catch {
    return false;
  }
}

export default function CookieNotice() {
  const [acknowledged, setAcknowledged] = useState(hasAcknowledgedNotice);
  const { pathname } = useLocation();
  const isPolicyPage = pathname.replace(/\/$/, '') === cookiePolicyPath;

  function acknowledgeNotice() {
    try {
      window.localStorage.setItem(noticeStorageKey, 'acknowledged');
    } catch {
      // Keep the notice dismissed during navigation when storage is unavailable.
    }
    setAcknowledged(true);
  }

  if (acknowledged) return null;

  return (
    <>
      {!isPolicyPage && <div className="cookie-notice-backdrop" aria-hidden="true" />}
      <aside className="cookie-notice" aria-labelledby="cookie-notice-title">
        <span className="cookie-notice__icon" aria-hidden="true">
          <Cookie size={23} />
        </span>
        <div className="cookie-notice__content">
          <h2 id="cookie-notice-title">Cookies no Rendvest</h2>
          <p>Usamos cookies essenciais para manter sua sessão e proteger suas ações no site.</p>
          <Link to={cookiePolicyPath}>Política de Cookies</Link>
        </div>
        <button type="button" onClick={acknowledgeNotice}>Entendi</button>
      </aside>
    </>
  );
}
