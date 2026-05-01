type IconProps = { size?: number };

const svgProps = (size: number) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'currentColor',
  xmlns: 'http://www.w3.org/2000/svg',
});

export const HomeFilled = ({ size = 20 }: IconProps) => (
  <svg {...svgProps(size)}>
    <path d="M11.13 2.42a1.5 1.5 0 0 1 1.74 0l8.25 5.84A1.5 1.5 0 0 1 21.75 9.5V20a1.5 1.5 0 0 1-1.5 1.5h-4.5a1 1 0 0 1-1-1V15a1 1 0 0 0-1-1h-3.5a1 1 0 0 0-1 1v5.5a1 1 0 0 1-1 1h-4.5A1.5 1.5 0 0 1 2.25 20V9.5a1.5 1.5 0 0 1 .63-1.24l8.25-5.84z" />
  </svg>
);

export const HistoryFilled = ({ size = 20 }: IconProps) => (
  <svg {...svgProps(size)}>
    <path d="M12 3a9 9 0 0 1 0 18 9 9 0 0 1-7.49-4 1 1 0 1 1 1.66-1.12A7 7 0 1 0 5.07 11H7.5a.5.5 0 0 1 .35.85l-3.5 3.5a.5.5 0 0 1-.7 0l-3.5-3.5A.5.5 0 0 1 .5 11h2.55A9 9 0 0 1 12 3zm.75 4.5a.75.75 0 0 0-1.5 0v5c0 .2.08.39.22.53l3 3a.75.75 0 1 0 1.06-1.06l-2.78-2.78V7.5z" />
  </svg>
);

export const DumbbellFilled = ({ size = 20 }: IconProps) => (
  <svg {...svgProps(size)}>
    <path d="M2 10.5A1.5 1.5 0 0 1 3.5 9H4v6h-.5A1.5 1.5 0 0 1 2 13.5v-3zm3 -2A1.5 1.5 0 0 1 6.5 7H7a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-.5A1.5 1.5 0 0 1 5 15.5v-7zM9 11h6v2H9v-2zm7-3a1 1 0 0 1 1-1h.5A1.5 1.5 0 0 1 19 8.5v7a1.5 1.5 0 0 1-1.5 1.5H17a1 1 0 0 1-1-1V8zm4 1h.5A1.5 1.5 0 0 1 22 10.5v3a1.5 1.5 0 0 1-1.5 1.5H20V9z" />
  </svg>
);

export const CalendarFilled = ({ size = 20 }: IconProps) => (
  <svg {...svgProps(size)}>
    <path d="M8 2a1 1 0 0 1 1 1v1h6V3a1 1 0 1 1 2 0v1h2a2 2 0 0 1 2 2v3H3V6a2 2 0 0 1 2-2h2V3a1 1 0 0 1 1-1zM3 11h18v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9zm4 3a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm4 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm4 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm-8 4a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm4 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm4 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2z" />
  </svg>
);

export const CogFilled = ({ size = 20 }: IconProps) => (
  <svg {...svgProps(size)}>
    <path fillRule="evenodd" clipRule="evenodd" d="M10.5 2a1 1 0 0 0-.97.76l-.45 1.8a8 8 0 0 0-1.7.99l-1.78-.55a1 1 0 0 0-1.16.45l-1.5 2.6a1 1 0 0 0 .19 1.22l1.36 1.27a8 8 0 0 0 0 1.96l-1.36 1.27a1 1 0 0 0-.19 1.22l1.5 2.6a1 1 0 0 0 1.16.45l1.78-.55a8 8 0 0 0 1.7.99l.45 1.8a1 1 0 0 0 .97.76h3a1 1 0 0 0 .97-.76l.45-1.8a8 8 0 0 0 1.7-.99l1.78.55a1 1 0 0 0 1.16-.45l1.5-2.6a1 1 0 0 0-.19-1.22l-1.36-1.27a8 8 0 0 0 0-1.96l1.36-1.27a1 1 0 0 0 .19-1.22l-1.5-2.6a1 1 0 0 0-1.16-.45l-1.78.55a8 8 0 0 0-1.7-.99l-.45-1.8A1 1 0 0 0 13.5 2h-3zM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z" />
  </svg>
);

export const UserFilled = ({ size = 20 }: IconProps) => (
  <svg {...svgProps(size)}>
    <path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm-8 9a8 8 0 0 1 16 0 1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" />
  </svg>
);

export const LayoutDashboardFilled = ({ size = 20 }: IconProps) => (
  <svg {...svgProps(size)}>
    <path d="M4 3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h5a1 1 0 0 0 1-1V4a1 1 0 0 0-1-1H4zm11 0a1 1 0 0 0-1 1v3a1 1 0 0 0 1 1h5a1 1 0 0 0 1-1V4a1 1 0 0 0-1-1h-5zm0 8a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h5a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-5zM4 15a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h5a1 1 0 0 0 1-1v-4a1 1 0 0 0-1-1H4z" />
  </svg>
);

export const UsersFilled = ({ size = 20 }: IconProps) => (
  <svg {...svgProps(size)}>
    <path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm7 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm-7 2c-3.31 0-8 1.66-8 5v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2c0-3.34-4.69-5-8-5zm7.5 0c-.45 0-.96.04-1.5.12 1.27.95 2 2.13 2 3.88v2h6a1 1 0 0 0 1-1v-1c0-2.78-3.91-4-7.5-4z" />
  </svg>
);

export const UsersTwoFilled = ({ size = 20 }: IconProps) => (
  <svg {...svgProps(size)}>
    <path d="M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm14 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm-7 2c-3 0-7 1.5-7 4v2a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2c0-2.5-4-4-7-4zm-7.5 0c-.4 0-.86.04-1.34.12C4.27 14.05 5 15.13 5 16.6V18H1a1 1 0 0 1-1-1v-1c0-2.04 2.99-3 4.5-3zm15 0c1.51 0 4.5.96 4.5 3v1a1 1 0 0 1-1 1h-4v-1.4c0-1.47.73-2.55 1.84-3.48-.48-.08-.94-.12-1.34-.12z" />
  </svg>
);

export const TagFilled = ({ size = 20 }: IconProps) => (
  <svg {...svgProps(size)}>
    <path fillRule="evenodd" clipRule="evenodd" d="M3 4a2 2 0 0 1 2-2h6.17a2 2 0 0 1 1.42.59l8 8a2 2 0 0 1 0 2.82l-7.18 7.18a2 2 0 0 1-2.82 0l-8-8A2 2 0 0 1 3 11.17V4zm4.5 4a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z" />
  </svg>
);

export const ClipboardListFilled = ({ size = 20 }: IconProps) => (
  <svg {...svgProps(size)}>
    <path fillRule="evenodd" clipRule="evenodd" d="M9 2a2 2 0 0 0-2 2H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-1a2 2 0 0 0-2-2H9zm0 2h6v2H9V4zM7.5 10a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm3 0a1 1 0 0 0 0 2h6a1 1 0 1 0 0-2h-6zm-3 4a1 1 0 1 0 0 2 1 1 0 0 0 0-2zm3 0a1 1 0 1 0 0 2h6a1 1 0 1 0 0-2h-6z" />
  </svg>
);
