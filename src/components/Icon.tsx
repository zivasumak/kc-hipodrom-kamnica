import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { color } from '../theme';
const icons = {
  home: (
    <>
      <Path d="M3 11.5 12 4l9 7.5" />
      <Path d="M5.5 10v10h13V10M9 20v-6h6v6" />
    </>
  ),
  tasks: (
    <>
      <Path d="M9 5h11M9 12h11M9 19h11" />
      <Path d="m3.5 5 1.5 1.5L7.5 3.8M3.5 12 5 13.5l2.5-2.7M3.5 19 5 20.5l2.5-2.7" />
    </>
  ),
  todo: (
    <>
      <Rect x="4" y="3" width="16" height="18" rx="3" />
      <Path d="M9 3v3h6V3M8 11l2 2 4-4M8 17h8" />
    </>
  ),
  messages: (
    <>
      <Path d="M21 12a8 8 0 0 1-8 8H5l-3 2 1.2-5A9 9 0 1 1 21 12Z" />
      <Path d="M8 12h.01M12 12h.01M16 12h.01" />
    </>
  ),
  profile: (
    <>
      <Circle cx="12" cy="8" r="4" />
      <Path d="M4.5 21a7.5 7.5 0 0 1 15 0" />
    </>
  ),
  school: (
    <>
      <Path d="M4 19V8l8-4 8 4v11" />
      <Path d="M2 19h20M8 19v-6h8v6M9 9h.01M15 9h.01" />
    </>
  ),
  employees: (
    <>
      <Circle cx="9" cy="8" r="3" />
      <Circle cx="17" cy="9" r="2.5" />
      <Path d="M3 20a6 6 0 0 1 12 0M14 16a5 5 0 0 1 7 4" />
    </>
  ),
  horses: (
    <>
      <Path d="M6 20v-7l2-6 5-3 5 2-2 4 2 3-3 1-2-2-2 3v5" />
      <Path d="M7 10 3 8l2 5M13 4l-1-2" />
    </>
  ),
  club: (
    <>
      <Path d="M3 21h18M5 21V8l7-5 7 5v13M9 21v-5h6v5" />
      <Path d="M9 10h.01M15 10h.01" />
    </>
  ),
  bell: (
    <>
      <Path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
    </>
  ),
  map: (
    <>
      <Path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3Z" />
      <Path d="M9 3v15M15 6v15" />
    </>
  ),
  calendar: (
    <>
      <Rect x="3" y="5" width="18" height="16" rx="3" />
      <Path d="M16 3v4M8 3v4M3 10h18" />
    </>
  ),
  clock: (
    <>
      <Circle cx="12" cy="12" r="9" />
      <Path d="M12 7v5l3 2" />
    </>
  ),
  edit: (
    <>
      <Path d="m4 16-1 5 5-1L19 9l-4-4Z" />
      <Path d="m13.5 6.5 4 4" />
    </>
  ),
  chevron: <Path d="m9 18 6-6-6-6" />,
  close: <Path d="M6 6l12 12M18 6 6 18" />,
  check: <Path d="m5 12 4 4L19 6" />,
  plus: <Path d="M12 5v14M5 12h14" />,
  shield: (
    <>
      <Path d="M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10Z" />
      <Path d="m9 12 2 2 4-4" />
    </>
  ),
  arrow: <Path d="m9 18 6-6-6-6" />,
};
export type SymbolName = keyof typeof icons;
export function Icon({
  name,
  size = 21,
  ink = color.ink,
}: {
  name: SymbolName;
  size?: number;
  ink?: string;
}) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={ink}
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {icons[name]}
    </Svg>
  );
}
