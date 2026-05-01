import { NavLink } from 'react-router-dom';
import {
  Calendar,
  ClipboardList,
  Cog,
  Dumbbell,
  History,
  Home,
  LayoutDashboard,
  Tag,
  User,
  Users,
  Users2,
  type LucideIcon,
} from 'lucide-react';
import {
  CalendarFilled,
  ClipboardListFilled,
  CogFilled,
  DumbbellFilled,
  HistoryFilled,
  HomeFilled,
  LayoutDashboardFilled,
  TagFilled,
  UserFilled,
  UsersFilled,
  UsersTwoFilled,
} from './NavIconsFilled';
import type { Role } from '../types';

type FilledIcon = (props: { size?: number }) => React.JSX.Element;
type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  iconFilled: FilledIcon;
  end?: boolean;
};

const ITEMS_BY_ROLE: Record<Role, NavItem[]> = {
  student: [
    { to: '/aluno', label: 'Início', icon: Home, iconFilled: HomeFilled, end: true },
    { to: '/aluno/historico', label: 'Histórico', icon: History, iconFilled: HistoryFilled },
    { to: '/aluno/sobre', label: 'Academia', icon: Dumbbell, iconFilled: DumbbellFilled },
  ],
  trainer: [
    { to: '/trainer', label: 'Início', icon: Home, iconFilled: HomeFilled, end: true },
    { to: '/trainer/agenda', label: 'Agenda', icon: Calendar, iconFilled: CalendarFilled },
    { to: '/trainer/disponibilidade', label: 'Disponib.', icon: Cog, iconFilled: CogFilled },
    { to: '/trainer/perfil', label: 'Perfil', icon: User, iconFilled: UserFilled },
  ],
  admin: [
    { to: '/admin', label: 'Painel', icon: LayoutDashboard, iconFilled: LayoutDashboardFilled, end: true },
    { to: '/admin/alunos', label: 'Alunos', icon: Users, iconFilled: UsersFilled },
    { to: '/admin/trainers', label: 'Trainers', icon: Users2, iconFilled: UsersTwoFilled },
    { to: '/admin/planos', label: 'Planos', icon: Tag, iconFilled: TagFilled },
    { to: '/admin/configuracao', label: 'Config', icon: ClipboardList, iconFilled: ClipboardListFilled },
  ],
};

type Props = {
  role: Role;
  variant: 'bottom' | 'side';
  studioName?: string;
};

export function RoleNav({ role, variant, studioName }: Props) {
  const items = ITEMS_BY_ROLE[role];
  const isSide = variant === 'side';
  const navClass = isSide ? 'role-sidenav' : 'bottom-nav';
  const itemClass = isSide ? 'role-sidenav-item' : 'bottom-nav-item';
  const iconWrapClass = isSide
    ? 'role-sidenav-item-icon'
    : 'bottom-nav-item-icon';

  const renderedItems = items.map(item => {
    const Icon = item.icon;
    const IconFilled = item.iconFilled;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.end}
        className={({ isActive }) =>
          `${itemClass}${isActive ? ' is-active' : ''}`
        }
      >
        {({ isActive }) => (
          <>
            <span className={iconWrapClass}>
              {isActive ? <IconFilled size={20} /> : <Icon size={20} />}
            </span>
            <span>{item.label}</span>
          </>
        )}
      </NavLink>
    );
  });

  return (
    <nav className={navClass} aria-label="Navegação principal">
      {isSide ? (
        <>
          {studioName && (
            <div className="role-sidenav-header">
              <span className="role-sidenav-brand">{studioName}</span>
            </div>
          )}
          <div className="role-sidenav-list">{renderedItems}</div>
        </>
      ) : (
        renderedItems
      )}
    </nav>
  );
}
