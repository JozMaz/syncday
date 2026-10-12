import type { SVGProps } from 'react';

/** A few plain glyphs for the mock widgets and screens, drawn for this site. */
const paths = {
  people: (
    <>
      <circle cx="9" cy="7.5" r="3.5" />
      <circle cx="17" cy="8.5" r="2.8" />
      <path d="M2.5 19c0-3.3 2.9-5.5 6.5-5.5s6.5 2.2 6.5 5.5c0 .6-.4 1-1 1h-11c-.6 0-1-.4-1-1zM15.9 13.7c3 .2 5.6 2 5.6 4.8 0 .5-.4 1-.9 1h-3.4c.1-.3.1-.6.1-.9 0-1.9-.5-3.6-1.4-4.9z" />
    </>
  ),
  fork: <path d="M5 3h1.3v6h.8V3h1.3v6h.8V3h1.3v7a2.3 2.3 0 0 1-1.6 2.2V21H7.2v-8.8A2.3 2.3 0 0 1 5 10zM17.5 3v18h-1.8v-8.6c-1.3-.5-2.2-2-2.2-4C13.5 5.3 15.2 3 17.5 3z" />,
  drop: <path d="M12 2.6c.3 0 .6.2.8.4 2.5 3.1 5.7 7.3 5.7 11a6.5 6.5 0 0 1-13 0c0-3.7 3.2-7.9 5.7-11 .2-.2.5-.4.8-.4z" />,
  walk: (
    <>
      <circle cx="13.5" cy="4" r="2.1" />
      <path d="M11.4 7.4c.6-.4 1.4-.5 2.1-.2.5.2.9.6 1.2 1.1l1.4 2.5 2.4.8-.6 1.8-3-1-.9-1.5-.6 2.9 2.3 2.6V21h-1.9v-4.9l-2-2.3-.9 2.3-2.6 4.9-1.7-.9 2.5-4.8 1-5-1.2.9V13H6.6V8.9z" />
    </>
  ),
  book: <path d="M3.5 5A1.5 1.5 0 0 1 5 3.5h5.2c.7 0 1.3.4 1.8.9.5-.5 1.1-.9 1.8-.9H19A1.5 1.5 0 0 1 20.5 5v12.5A1.5 1.5 0 0 1 19 19h-5.4c-.6 0-1.1.3-1.4.7h-.4c-.3-.4-.8-.7-1.4-.7H5a1.5 1.5 0 0 1-1.5-1.5z" />,
  timer: (
    <path
      fillRule="evenodd"
      d="M9 1.5h6v2H9zM12 4.5a8.2 8.2 0 1 1 0 16.4 8.2 8.2 0 0 1 0-16.4zm0 2.1a6.1 6.1 0 1 0 0 12.2 6.1 6.1 0 0 0 0-12.2zm-1 1.4h2v4.6l3.1 1.9-1 1.7-4.1-2.5z"
    />
  ),
  torch: <path d="M8 2.5h8v3.3l-2.2 3.4V21a1 1 0 0 1-1 1h-1.6a1 1 0 0 1-1-1V9.2L8 5.8z" />,
  camera: (
    <path
      fillRule="evenodd"
      d="M4 7h3l1.5-2h7L17 7h3a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 19H4a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 4 7zm8 2.4a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6z"
    />
  ),
} as const;

export type IconName = keyof typeof paths;

export function Icon({ name, ...props }: { name: IconName } & SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      {paths[name]}
    </svg>
  );
}
