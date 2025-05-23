import type { SVGProps } from 'react';

export function AppLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M10 18h4" />
      <path d="M12 14v4" />
      <path d="M18 10h4" />
      <path d="M20 8v4" />
      <path d="M6 10H2" />
      <path d="M4 8v4" />
      <path d="m14 6-4-4-4 4" />
      <path d="m10 22 4 4 4-4" />
      <path d="M12 2v2" />
      <path d="M12 20v2" />
      <path d="M2 14h2" />
      <path d="M20 14h2" />
      <path d="M2 10h2" />
      <path d="M20 10h2" />
    </svg>
  );
}
