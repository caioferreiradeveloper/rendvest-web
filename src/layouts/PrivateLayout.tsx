import { ArrowUpRight, LogOut, Settings, Sprout, UserRound } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  privateModules,
  privateNavigationGroups,
} from '@config/privateModules';
import { administrationLinks } from '@config/administration';
import Notifications from '@components/private/notifications/Notifications';
import { Button, ButtonLink, IconButton } from '@components/ui/buttons';
import { useToast } from '@contexts/ToastContext';
import { useAuth } from '@hooks/useAuth';
import { toApiAlert } from '@services/api/apiFeedback';
import './PrivateLayout.scss';

export default function PrivateLayout() {
  const { pathname } = useLocation();
  const { user, logout } = useAuth();
  const isStaff = user?.is_staff === true;
  const areaLabel = isStaff ? 'Administrador' : 'Área financeira';
  const dashboardPath = isStaff ? administrationLinks.dashboard.path : privateModules.dashboard.path;
  const { showToast } = useToast();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const settingsPopup = useRef<HTMLDivElement>(null);
  const isTablePage = [
    privateModules.transactions.path,
    privateModules.payables.path,
    privateModules.debtors.path,
    privateModules.monthlies.path,
    privateModules.wishlist.path,
    privateModules.goals.path,
    administrationLinks.users.path,
    administrationLinks.pending.path,
    administrationLinks.messages.path,
  ].some((path) => pathname.replace(/\/$/, '') === path);

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await logout();
    } catch (error) {
      showToast(
        toApiAlert(error, 'Não foi possível encerrar a sessão. Tente novamente.'),
      );
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <div
      className={`private-shell${isTablePage ? ' private-shell--table-page' : ''}`}
    >
      <aside className="private-sidebar">
        <Link className="brand private-sidebar__brand" to={dashboardPath}>
          <span className="brand__mark" aria-hidden="true">
            <Sprout size="var(--icon-size-19)" strokeWidth={2.2} />
          </span>
          <span>rendvest</span>
        </Link>

        <div className="private-sidebar__workspace">
          <span className="private-sidebar__workspace-dot" />
          {areaLabel}
        </div>

        <nav className="private-nav" aria-label={isStaff ? 'Menu do administrador' : 'Menu da área financeira'}>
          {isStaff ? (
            <div className="private-nav__group">
              <span className="private-nav__title">Administrador</span>
              {Object.values(administrationLinks).map(({ path, title, icon: Icon }) => (
                <NavLink
                  className={({ isActive }) => `private-nav__link${isActive ? ' is-active' : ''}`}
                  key={path}
                  to={path}
                >
                  <Icon size="var(--icon-size-17)" strokeWidth={1.8} aria-hidden="true" />
                  <span>{title}</span>
                </NavLink>
              ))}
            </div>
          ) : (
            privateNavigationGroups.map((group) => (
              <div className="private-nav__group" key={group.title}>
                <span className="private-nav__title">{group.title}</span>
                {group.modules.map((moduleKey) => {
                  const module = privateModules[moduleKey];
                  const ModuleIcon = module.icon;

                  return (
                    <NavLink
                      className={({ isActive }) =>
                        `private-nav__link${isActive ? ' is-active' : ''}`
                      }
                      end={moduleKey !== 'fiis'}
                      key={moduleKey}
                      to={module.path}
                    >
                      <ModuleIcon size="var(--icon-size-17)" strokeWidth={1.8} aria-hidden="true" />
                      <span>{module.title}</span>
                    </NavLink>
                  );
                })}
              </div>
            ))
          )}
        </nav>

        <div className="private-sidebar__bottom">
          <ButtonLink
            className="private-sidebar__public-link"
            icon={<ArrowUpRight size="var(--icon-size-15)" />}
            size="small"
            to="/"
            variant="text"
          >
            Voltar ao site
          </ButtonLink>
        </div>
      </aside>

      <div className="private-main">
        <header className="private-topbar">
          <span className="private-topbar__breadcrumb">
            Rendvest <span>/</span> {areaLabel}
          </span>
          <div className="private-topbar__actions">
            <Notifications />
            <IconButton
              className="private-topbar__settings"
              icon={<Settings size={18} />}
              label="Configurações"
              popoverTarget="account-settings"
              variant="text"
            />
            <div className="private-topbar__popup" id="account-settings" popover="auto" ref={settingsPopup}>
              <ButtonLink
                icon={<UserRound size={16} />}
                onClick={() => settingsPopup.current?.hidePopover()}
                to="/app/perfil"
                variant="text"
              >
                Perfil
              </ButtonLink>
              <Button
                disabled={isLoggingOut}
                icon={<LogOut size={16} />}
                onClick={handleLogout}
                variant="text"
              >
                {isLoggingOut ? 'Saindo…' : 'Sair'}
              </Button>
            </div>
          </div>
        </header>
        <Outlet />
      </div>
    </div>
  );
}
