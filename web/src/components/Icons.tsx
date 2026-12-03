import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function base({ size = 20, ...props }: IconProps): SVGProps<SVGSVGElement> {
  return {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.7,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
    focusable: false,
    ...props,
  };
}

export function IconOrders(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M8 4h8a1 1 0 0 1 1 1v15l-5-3-5 3V5a1 1 0 0 1 1-1Z" />
      <path d="M10 8h4M10 11.5h4" />
    </svg>
  );
}

export function IconBox(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3 4.5 7v10L12 21l7.5-4V7L12 3Z" />
      <path d="M4.5 7 12 11l7.5-4M12 11v10" />
    </svg>
  );
}

export function IconAlert(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 4 3.4 19h17.2L12 4Z" />
      <path d="M12 10v4.2M12 17.1h.01" />
    </svg>
  );
}

export function IconSearch(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="11" cy="11" r="6.2" />
      <path d="m15.6 15.6 4.1 4.1" />
    </svg>
  );
}

export function IconPlus(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function IconRefresh(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M20 12a8 8 0 1 1-2.4-5.7" />
      <path d="M20 4v4.5h-4.5" />
    </svg>
  );
}

export function IconChevronRight(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m9.5 5.5 6.5 6.5-6.5 6.5" />
    </svg>
  );
}

export function IconChevronLeft(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m14.5 5.5-6.5 6.5 6.5 6.5" />
    </svg>
  );
}

export function IconClose(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m6 6 12 12M18 6 6 18" />
    </svg>
  );
}

export function IconLogout(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M14 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4" />
      <path d="M10 8.5 6.5 12l3.5 3.5M6.5 12H15" />
    </svg>
  );
}

export function IconPhone(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M7 3.5H5.5A1.5 1.5 0 0 0 4 5c0 8.3 6.7 15 15 15a1.5 1.5 0 0 0 1.5-1.5V16l-4-1.4-1.7 1.9a12.2 12.2 0 0 1-5.3-5.3L11.4 9.5 10 5.5" />
    </svg>
  );
}

export function IconWhatsApp(props: IconProps) {
  return (
    <svg
      {...base(props)}
      fill="currentColor"
      stroke="none"
      viewBox="0 0 24 24"
    >
      <path d="M12.04 2.5a9.4 9.4 0 0 0-8 14.3L2.5 21.5l4.8-1.5a9.4 9.4 0 1 0 4.74-17.5Zm0 1.7a7.7 7.7 0 0 1 3.86 14.36l-.4.23-2.9.9.8-2.57-.3-.45a7.7 7.7 0 1 1-1.06-12.47Zm-2.3 3.4c-.2 0-.4.1-.56.26-.2.2-.65.64-.65 1.5 0 .9.66 1.75 1.14 2.33.5.6 1.86 2.06 4.02 2.84 1.68.6 2.02.48 2.38.45.37-.03 1.2-.49 1.37-.96.17-.48.17-.88.12-.97-.05-.08-.2-.13-.41-.23l-1.42-.7c-.2-.1-.34-.14-.48.08-.14.2-.55.7-.67.84-.12.14-.25.16-.46.06a5.9 5.9 0 0 1-1.74-1.07 6.5 6.5 0 0 1-1.2-1.5c-.13-.2 0-.31.08-.41l.33-.38c.1-.13.14-.22.2-.36.06-.14.03-.27-.02-.38l-.63-1.5c-.16-.38-.33-.34-.45-.34h-.4Z" />
    </svg>
  );
}

export function IconHistory(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" />
      <path d="M3.5 4v4.5H8" />
      <path d="M12 8v4.3l2.8 1.7" />
    </svg>
  );
}

export function IconUser(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="8.5" r="3.7" />
      <path d="M4.8 20a7.3 7.3 0 0 1 14.4 0" />
    </svg>
  );
}

export function IconClock(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="8.2" />
      <path d="M12 7.4V12l3 1.8" />
    </svg>
  );
}

export function IconCheck(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m5 12.5 4.5 4.5L19 7" />
    </svg>
  );
}
