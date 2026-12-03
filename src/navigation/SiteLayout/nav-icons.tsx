import type { ReactNode } from 'react';

import { CalendarIcon, HomeIcon, PawIcon, SearchIcon, UserIcon } from '@/shared/components/Icon/icons';

import type { NavIconName } from '../nav-items';

export const NAV_ICONS: Record<NavIconName, ReactNode> = {
  home: <HomeIcon />,
  search: <SearchIcon />,
  calendar: <CalendarIcon />,
  paw: <PawIcon />,
  user: <UserIcon />,
};
