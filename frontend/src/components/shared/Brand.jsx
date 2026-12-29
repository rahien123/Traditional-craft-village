/** Logo vCraft: chiếc bình men lam, trên thân có dải hoa văn sóng nước. `tone="dark"` dùng trên nền tối. */
export function BrandMark({ className = 'h-10 w-10', tone = 'light' }) {
  const [body, line] = tone === 'dark' ? ['fill-paper-50', 'stroke-lam-700'] : ['fill-lam-700', 'stroke-paper-50'];
  return (
    <svg aria-hidden viewBox="0 0 48 48" className={className}>
      <path className={body} d="M18 4h12a1.6 1.6 0 0 1 1.5 2.2C30.6 8.6 30.5 10.5 31.5 12.5 37 16 41 21 41 27.5c0 7-4.5 12-9.5 14.5h-15C11.5 39.5 7 34.5 7 27.5 7 21 11 16 16.5 12.5c1-2 .9-3.9 0-6.300A1.6 1.6 0 0 1 18 4z" />
      <rect className={body} x="15" y="42.8" width="18" height="2.4" rx="1.2" />
      <g className={line} fill="none" strokeWidth="1.9" strokeLinecap="round">
        <path d="M17.5 13.5h13" />
        <path d="M8.2 23.5c2.6-3.2 5.3-3.2 7.9 0s5.3 3.2 7.9 0 5.3-3.2 7.9 0 5.3 3.2 7.9 0" />
        <path d="M8 30c2.7-3.2 5.3-3.2 8 0s5.3 3.2 8 0 5.3-3.2 8 0 5.3 3.2 8 0" />
        <path d="M15 37.5h18" />
      </g>
    </svg>
  );
}

export default function Brand({ tone = 'light' }) {
  return (
    <span className="flex items-center gap-2.5">
      <BrandMark tone={tone} />
      <span className="leading-none">
        <span className={`block font-display text-2xl font-bold ${tone === 'dark' ? 'text-paper-50' : 'text-lam-700'}`}>vCraft</span>
        <span className={`mt-1 block text-xs ${tone === 'dark' ? 'text-paper-200' : 'text-ink-600'}`}>Làng gốm Bát Tràng</span>
      </span>
    </span>
  );
}
