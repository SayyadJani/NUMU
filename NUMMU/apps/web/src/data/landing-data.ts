export interface NavLink {
  label: string;
  href: string;
  isActive?: boolean;
  hasDropdown?: boolean;
}

export const NAV_LINKS: NavLink[] = [
  { label: 'Home', href: '/' },
  { label: 'DSA', href: '/dashboard/dsa' },
  { label: 'Development', href: '/dashboard/development' },
  { label: 'Tests', href: '/dashboard/tests' },
  { label: 'For Colleges', href: '/#colleges' },
  { label: 'Pricing', href: '/#pricing' },
  { label: 'Resources', href: '#resources', hasDropdown: true },
];

export const FOOTER_LINKS = [
  { label: 'About', href: '#' },
  { label: 'Features', href: '#' },
  { label: 'For Colleges', href: '#' },
  { label: 'Pricing', href: '#' },
  { label: 'Blog', href: '#' },
  { label: 'Contact', href: '#' },
];
