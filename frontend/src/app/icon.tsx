import { VIRUS_PATH, VIRUS_VIEWBOX } from '@/components/icons';
import { ImageResponse } from 'next/og';

// Generated favicon: amber virus brand mark with a black outline. Code-generated
// (no static .ico/.svg asset) and served by Next at /icon.
export const size = { width: 32, height: 32 };
export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(
    <svg
      width={size.width}
      height={size.height}
      viewBox={VIRUS_VIEWBOX}
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d={VIRUS_PATH}
        fill="#e4b23c"
        stroke="black"
        strokeWidth="2px"
      />
    </svg>,
    { ...size },
  );
}
