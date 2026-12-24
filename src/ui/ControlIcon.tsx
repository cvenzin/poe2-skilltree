// Decorative only. The enclosing control supplies its accessible name.
const paths = {
  gem: 'M6 2h8l4 6-8 10L2 8zM2 8h16M6 2l1 6 3 10 3-10 1-6M7 8l3-6 3 6',
  close: 'M4 4l12 12M16 4 4 16',
  info: 'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM10 9v5M10 6v.5',
  more: 'M4 10h.1M10 10h.1M16 10h.1',
  down: 'm5 8 5 5 5-5',
  update: 'M10 17V4m-6 6 6-6 6 6',
  check: 'm3 10 5 5 9-10',
  previous: 'm12 5-5 5 5 5',
  next: 'm8 5 5 5-5 5',
  external: 'M4 16 16 4M6 4h10v10',
  search: 'M14 8.5a5.5 5.5 0 1 1-11 0 5.5 5.5 0 1 1 11 0ZM12.5 12.5 18 18',
  filters: 'M2 6h4m4 0h8M2 14h8m4 0h4M10 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM14 14a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  name: 'm3 17 1-4L15 2l3 3L7 16l-4 1ZM12 5l3 3',
  duplicate: 'M7 7h10v10H7zM3 13V3h10',
  delete: 'M3 5h14M8 5V2h4v3M5 5l1 12h8l1-12M8 9l.25 4M12 9l-.25 4',
};

export default function ControlIcon({ name, size = 18 }: Readonly<{ name: keyof typeof paths; size?: number }>) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 20 20" fill="none"
      stroke="currentColor" strokeWidth={name === 'more' ? 3 : 1.65} strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
}
