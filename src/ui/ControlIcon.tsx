// Decorative only. The enclosing control supplies its accessible name.
const paths = {
  link: 'M8 6 11 3a4.25 4.25 0 016 6l-3 3M12 14l-3 3a4.25 4.25 0 01-6-6l3-3M7 13l6-6',
  map: 'M2 4l5-2 6 2 5-2v14l-5 2-6-2-5 2zM7 2v14M13 4v14',
  target: 'M10 1v4m0 10v4M1 10h4m10 0h4M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM9.5 10h1',
  gem: 'M6 2h8l4 6-8 10L2 8zM2 8h16M6 2l1 6 3 10 3-10 1-6M7 8l3-6 3 6',
  star: 'M10 2l2.3 5.6 6 .5-4.6 3.9 1.4 6L10 14.8 4.9 18l1.4-6-4.6-3.9 6-.5Z',
  add: 'M4 10h12M10 4v12',
  replace: 'M2 10h16M6 6l-4 4 4 4M14 6l4 4-4 4',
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
