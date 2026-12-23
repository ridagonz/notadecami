const PATHS = {
  globe: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18M4.5 7.5h15M4.5 16.5h15",
  search: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM15.5 15.5 21 21",
  share: "M12 15V3M7.5 7 12 3l4.5 4M5 12v8h14v-8",
  menu: "M3 7h18M3 12h18M3 17h18",
  close: "M5 5l14 14M19 5 5 19",
  pause: "M8 5v14M16 5v14",
  play: "M7 4.5v15l12-7.5z",
  prev: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
  instagram: "M7.5 3h9A4.5 4.5 0 0 1 21 7.5v9a4.5 4.5 0 0 1-4.5 4.5h-9A4.5 4.5 0 0 1 3 16.5v-9A4.5 4.5 0 0 1 7.5 3ZM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM17 6.9v.1",
  whatsapp: "M4 20l1.3-4A8.5 8.5 0 1 1 8.3 19ZM9 8.5c-.3 3.500 3 6.800 6.500 6.500l.500-1.800-2-1-1 1c-1.200-.500-2.200-1.500-2.700-2.700l1-1-1-2Z",
  facebook: "M14 21v-8h3l.5-3.500H14V7.500c0-1.200.6-1.800 1.800-1.800h1.900V3h-2.700c-2.600 0-4 1.600-4 4v2.500H8V13h3v8",
  x: "M4 4l16 16M20 4 4 20",
  telegram: "M21 4 3 11l6 2.500L11.500 20l3-4 4.500 3zM9 13.500 21 4",
  link: "M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1",
  tiktok: "M13.5 3v12.3a3.7 3.7 0 1 1-3.7-3.7M13.5 3c.3 3 2.3 5 5.5 5.2",
};

export function Icon({ name, size = 22 }: { name: keyof typeof PATHS; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={name === "play" ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
