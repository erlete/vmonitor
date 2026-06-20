import localFont from 'next/font/local';

// Monaspace Argon (GitHub Next) - self-hosted woff2. Used as the single typeface
// for the entire app: both the sans (`--font-sans`, body default) and the
// mono/signage layer (`--font-mono`: labels, nav, tags, tables) resolve to it.
// next/font requires the options to be inline literals, so the src list is
// repeated in each call rather than shared via a variable.
export const fontSans = localFont({
  src: [
    {
      path: '../fonts/monaspace-argon-latin-300-normal.woff2',
      weight: '300',
      style: 'normal',
    },
    {
      path: '../fonts/monaspace-argon-latin-400-normal.woff2',
      weight: '400',
      style: 'normal',
    },
    {
      path: '../fonts/monaspace-argon-latin-500-normal.woff2',
      weight: '500',
      style: 'normal',
    },
    {
      path: '../fonts/monaspace-argon-latin-700-normal.woff2',
      weight: '700',
      style: 'normal',
    },
    {
      path: '../fonts/monaspace-argon-latin-800-normal.woff2',
      weight: '800',
      style: 'normal',
    },
  ],
  variable: '--font-sans',
  display: 'swap',
});

export const fontMono = localFont({
  src: [
    {
      path: '../fonts/monaspace-argon-latin-300-normal.woff2',
      weight: '300',
      style: 'normal',
    },
    {
      path: '../fonts/monaspace-argon-latin-400-normal.woff2',
      weight: '400',
      style: 'normal',
    },
    {
      path: '../fonts/monaspace-argon-latin-500-normal.woff2',
      weight: '500',
      style: 'normal',
    },
    {
      path: '../fonts/monaspace-argon-latin-700-normal.woff2',
      weight: '700',
      style: 'normal',
    },
    {
      path: '../fonts/monaspace-argon-latin-800-normal.woff2',
      weight: '800',
      style: 'normal',
    },
  ],
  variable: '--font-mono',
  display: 'swap',
});
