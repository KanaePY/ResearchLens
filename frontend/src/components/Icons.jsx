const paths = {
  book: "M3 5c3-1 6-.7 9 1 3-1.7 6-2 9-1v13c-3-1-6-.7-9 1-3-1.7-6-2-9-1z M12 6v13",
  mail: "M3 5h18v14H3z M3 7l9 6 9-6",
  lock: "M5 10h14v11H5z M8 10V7a4 4 0 018 0v3 M12 15v1",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 9a3 3 0 100 6 3 3 0 000-6",
  user: "M12 4a4 4 0 100 8 4 4 0 000-8 M4 21c0-4 4-6 8-6s8 2 8 6",
  home: "M3 10l9-7 9 7v10a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z",
  folder: "M3 6h6l2 2h10v11H3z",
  file: "M6 3h9l5 5v13H6z M14 3v5h5",
  compare: "M4 6h6v12H4z M14 6h6v12h-6z M10 12h4",
  search: "M11 4a7 7 0 100 14 7 7 0 000-14z M20 20l-3.5-3.5",
  shield: "M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z",
  plus: "M12 5v14 M5 12h14",
  logout: "M9 4H4v16h5 M16 8l4 4-4 4 M9 12h11",
};

export function Icon({ name, size = 17 }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
