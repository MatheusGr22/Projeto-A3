import { useEffect, useState, type FC } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import {
  ArrowLeftRight,
  ChartNoAxesCombined,
  ChevronLeft,
  CircleHelp,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Sprout,
} from 'lucide-react';
import logoImage from '../assets/logo.svg';
import './Sidebar.css';

const navigationItems = [
  { label: 'Visão geral', href: '/#visao-geral', icon: LayoutDashboard },
  { label: 'Transações', href: '/transacoes', icon: ArrowLeftRight },
  { label: 'Histórico financeiro', href: '/historico', icon: ChartNoAxesCombined },
  { label: 'Investimentos', href: '/investimentos', icon: Sprout },
];

function getActiveHref(pathname: string) {
  if (pathname === '/historico') return '/historico';
  if (pathname === '/investimentos') return '/investimentos';
  if (pathname === '/transacoes') return '/transacoes';
  return '/#visao-geral';
}

interface SidebarProps {
  isMobileOpen: boolean;
  onMobileClose: () => void;
}

export const Sidebar: FC<SidebarProps> = ({ isMobileOpen, onMobileClose }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [isDesktopCollapsed, setIsDesktopCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem('lastro:sidebar-collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [isTabletExpanded, setIsTabletExpanded] = useState(() => {
    try {
      return window.localStorage.getItem('lastro:tablet-sidebar-expanded') === 'true';
    } catch {
      return false;
    }
  });
  const [logoutError, setLogoutError] = useState('');
  const activeHref = getActiveHref(location.pathname);
  const initials = user?.nome.trim().charAt(0).toLocaleUpperCase('pt-BR') ?? 'U';

  async function handleLogout() {
    setLogoutError('');
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch {
      setLogoutError('Não foi possível encerrar a sessão. Tente novamente.');
    }
  }

  useEffect(() => {
    if (!isMobileOpen) return undefined;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onMobileClose();
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMobileOpen, onMobileClose]);

  const isTabletViewport = window.matchMedia('(min-width: 641px) and (max-width: 1024px)').matches;
  const isMobileViewport = window.matchMedia('(max-width: 640px)').matches;
  const isExpanded = isTabletViewport ? isTabletExpanded : !isDesktopCollapsed;
  const sidebarClasses = [
    'lastro-sidebar',
    isDesktopCollapsed && !isTabletViewport && !isMobileViewport
      ? 'lastro-sidebar--desktop-collapsed'
      : '',
    isTabletExpanded ? 'lastro-sidebar--tablet-expanded' : '',
    isMobileOpen ? 'lastro-sidebar--mobile-open' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      {isMobileOpen && (
        <button
          className="lastro-sidebar__overlay"
          type="button"
          aria-label="Fechar menu"
          tabIndex={-1}
          onClick={onMobileClose}
        />
      )}
      <aside id="lastro-sidebar-panel" className={sidebarClasses} aria-label="Menu lateral">
        <button
          className="lastro-sidebar__collapse-toggle"
          type="button"
          aria-label={isExpanded ? 'Minimizar menu' : 'Expandir menu'}
          title={isExpanded ? 'Minimizar menu' : 'Expandir menu'}
          aria-expanded={isExpanded}
          aria-controls="lastro-sidebar-navigation"
          onClick={() => {
            if (window.matchMedia('(min-width: 641px) and (max-width: 1024px)').matches) {
              setIsTabletExpanded((expanded) => {
                const next = !expanded;
                try {
                  window.localStorage.setItem('lastro:tablet-sidebar-expanded', String(next));
                } catch {
                  // Preserve the state for this session if storage is unavailable.
                }
                return next;
              });
            } else {
              setIsDesktopCollapsed((collapsed) => {
                const next = !collapsed;
                try {
                  window.localStorage.setItem('lastro:sidebar-collapsed', String(next));
                } catch {
                  // Preserve the state for this session if storage is unavailable.
                }
                return next;
              });
            }
          }}
        >
          <ChevronLeft className="lastro-sidebar__collapse-icon" size={16} aria-hidden="true" />
        </button>
        <div className="lastro-sidebar__content">
          <div className="lastro-sidebar__menu">
            <div className="lastro-sidebar__brand-row">
              <Link className="lastro-sidebar__brand" to="/" aria-label="Lastro, início">
                <span className="lastro-sidebar__brand-mark" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <img src={logoImage} alt="lastro" />
              </Link>
            </div>

            <nav
              id="lastro-sidebar-navigation"
              className="lastro-sidebar__navigation"
              aria-label="Navegação principal"
            >
              <span className="lastro-sidebar__eyebrow">PRINCIPAL</span>
              <ul>
                {navigationItems.map(({ label, href, icon: Icon }) => {
                  const isActive = href === activeHref;

                  return (
                    <li key={label}>
                      <Link
                        className={`lastro-sidebar__nav-item${isActive ? ' lastro-sidebar__nav-item--active' : ''}`}
                        to={href}
                        aria-current={isActive ? 'page' : undefined}
                        aria-label={label}
                        title={!isExpanded ? label : undefined}
                        data-tooltip={!isExpanded ? label : undefined}
                        onClick={onMobileClose}
                      >
                        <Icon size={18} strokeWidth={1} aria-hidden="true" />
                        <span>{label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>

          <div className="lastro-sidebar__footer">
            <section className="lastro-sidebar__message" aria-label="Mensagem da Lastro">
              <ShieldCheck size={22} strokeWidth={1} aria-hidden="true" />
              <h2>Seu futuro tem base.</h2>
              <p>Um passo de cada vez. Uma vida mais tranquila.</p>
            </section>

            <Link className="lastro-sidebar__help" to="/#ajuda" onClick={onMobileClose}>
              <CircleHelp size={18} strokeWidth={1} aria-hidden="true" />
              <span>Central de ajuda</span>
            </Link>

            <div className="lastro-sidebar__profile">
              <div className="lastro-sidebar__avatar" aria-hidden="true">{initials}</div>
              <div className="lastro-sidebar__identity">
                <span>{user?.nome ?? 'Usuário'}</span>
                <span>{user?.ehDemonstracao ? 'Conta de demonstração' : user?.email}</span>
              </div>
              <button
                className="lastro-sidebar__logout"
                type="button"
                aria-label="Sair"
                onClick={() => void handleLogout()}
              >
                <LogOut size={16} strokeWidth={1} aria-hidden="true" />
              </button>
            </div>
            {logoutError && <p className="lastro-sidebar__logout-error" role="alert">{logoutError}</p>}
          </div>
        </div>
      </aside>
    </>
  );
};
