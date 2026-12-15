import { memo } from 'react';
import Svg, { G, Path, Defs, ClipPath, Circle, Rect, Text } from 'react-native-svg';
import { summary, type Place } from '../logic/occupancy';
import type { Camera } from '../logic/map';

// Stalna orientacija po posnetku IMG_0118. Podrobnosti streh so poravnane
// z boksi na IMG_0119 in IMG_0123. Posamezne enote prihajajo iz baze.
const barns = [
  [950, 964, -21, 94, 83],
  [875, 1001, -23, 76, 88],
  [638, 698, -19, 108, 52],
  [678, 760, -19, 96, 86],
  [699, 878, -19, 82, 58],
];
const track = 'M 714 955 L 1061 1345 A 385 385 0 0 1 485 1855 L 138 1465 A 385 385 0 0 1 714 955 Z';
// Loki zmehčajo le vogale. Za dotike še vedno uporabljamo izvirni poligon.
function outline(points: string, radius: number) {
  const vertices = points.split(' ').map((pair) => pair.split(',').map(Number));
  return (
    vertices
      .map(([x, y], i) => {
        function towards([a, b]: number[]) {
          const t = Math.min(0.25, radius / Math.max(1, Math.hypot(a - x, b - y)));
          return `${x + t * (a - x)} ${y + t * (b - y)}`;
        }
        const start = towards(vertices[(i + vertices.length - 1) % vertices.length]);
        const end = towards(vertices[(i + 1) % vertices.length]);
        return `${i ? 'L' : 'M'}${start} Q${x} ${y} ${end}`;
      })
      .join(' ') + 'Z'
  );
}

const trees = [
  [43, 776, 39],
  [102, 748, 51],
  [178, 727, 36],
  [148, 670, 44],
  [231, 661, 50],
  [303, 615, 34],
  [357, 562, 47],
  [424, 573, 29],
  [484, 520, 36],
  [1068, 1154, 34],
  [1118, 1205, 43],
  [1147, 1142, 31],
  [49, 1598, 30],
  [99, 1639, 40],
  [134, 1712, 33],
  [203, 1754, 45],
  [246, 1816, 31],
  [297, 1861, 36],
  [342, 1927, 27],
  [406, 1969, 41],
  [1076, 1956, 42],
  [1134, 1917, 37],
  [1142, 1990, 26],
];
const Ground = memo(function Ground({ clip }: { clip: string }) {
  return (
    <>
      <Rect x={0} y={450} width={1200} height={1600} fill="#f3f2e8" />
      <Path
        d="M0 450H600Q210 585 147 772L0 998Z M1200 1190Q1060 1170 1078 965L1200 867Z M0 1495L405 2050H0Z"
        fill="#dfe7d6"
      />
      <G fill="none" stroke="#fffefa" strokeLinecap="round" strokeLinejoin="round">
        <Path d="M620 420 Q1030 500 1042 675 T1090 1050 L1230 1350" strokeWidth={43} />
        <Path
          d="M1056 923 L762 929 651 814 786 745 M920 962L850 1010 1000 1180 M657 818L610 719"
          strokeWidth={24}
        />
      </G>
      {trees.map(([x, y, r], i) => (
        <G key={i}>
          <Circle cx={x + 4} cy={y + 6} r={r} fill="#b9c9ae" opacity={0.45} />
          <Circle
            cx={x}
            cy={y}
            r={r}
            fill={['#bed2b7', '#cdddc1', '#b2c8ae'][i % 3]}
            stroke="#f3f5ea"
            strokeWidth={3}
          />
          <Circle cx={x - r * 0.2} cy={y - r * 0.25} r={r * 0.57} fill="#f6f7e9" opacity={0.2} />
        </G>
      ))}
      <Defs>
        <ClipPath id={clip}>
          <Path d={track} />
        </ClipPath>
      </Defs>
      <Path d={track} fill="#d8e6ce" />
      <G clipPath={`url(#${clip})`}>
        {Array.from({ length: 10 }, (_, i) => (
          <Path key={i} d={`M${-1100 + i * 180} 800l1160 1300`} stroke="#e0ebd8" strokeWidth={90} />
        ))}
      </G>
      <G fill="none" strokeLinejoin="round">
        <Path d={track} stroke="#bfa88d" strokeWidth={66} />
        <Path d={track} stroke="#fffaf0" strokeWidth={60} />
        <Path d={track} stroke="#eed9bd" strokeWidth={49} />
        <Path d={track} stroke="#c6a988" strokeWidth={3} strokeDasharray="17 16" />
        <Path d="M993 1320 L794 1475 Q761 1540 789 1607" strokeWidth={14} stroke="#fffdf7" />
      </G>
      <G transform="translate(807 872) rotate(-8)">
        <Rect width={151} height={86} rx={12} fill="#cedbdc" stroke="#81989b" strokeWidth={3} />
        <Path
          d="M15 0V22M35 0V22M55 0V22M75 0V22M95 0V22M115 0V22M135 0V22"
          stroke="#f9faf7"
          strokeWidth={4}
        />
        <Text x={75} y={67} textAnchor="middle" fontSize={38} fill="#385858">
          P
        </Text>
      </G>
      <Text x={966} y={920} fontSize={25} fill="#485d4b">
        ← Vhod
      </Text>
      <Path
        d="M946 1102L1009 1074 1038 1136 975 1162Z M615 598L684 621 668 657 601 633Z M693 857L781 829 785 842 697 870Z"
        fill="#dacfc2"
        stroke="#ac9b89"
        strokeWidth={3}
        strokeLinejoin="round"
      />
      {barns.map(([x, y, a, w, h], i) => (
        <G key={i} transform={`translate(${x} ${y}) rotate(${a})`}>
          <Path
            d={i === 1 ? 'M0 0H76V88H34V53H0Z' : `M0 0H${w}V${h}H0Z`}
            fill="#d5a48e"
            stroke="#956b5a"
            strokeWidth={3}
            strokeLinejoin="round"
          />
        </G>
      ))}
      <G fill="#486453" textAnchor="middle">
        <Circle cx={86} cy={536} r={57} fill="#fffdf6" stroke="#c5d3c0" strokeWidth={3} />
        <Path d="M86 497L103 543 86 536 69 543Z" />
        <Text x={86} y={572} fontSize={25}>
          S
        </Text>
      </G>
    </>
  );
});

export function MapDrawing({
  places,
  index,
  camera,
}: {
  places: Place[];
  index: number;
  camera: Camera;
}) {
  const { x, y, zoom } = camera;
  return (
    <Svg
      width="100%"
      height="100%"
      pointerEvents="none"
      viewBox={`${x} ${y} ${1200 / zoom} ${1600 / zoom}`}
    >
      <G fontFamily="Bold">
        <Ground clip={zoom === 1 ? 'meadow' : 'meadow-detail'} />
        {places.map((p) => {
          const data = p.day.length ? summary(p, index) : null;
          const ink = data?.state.ink ?? '#593c30';
          const pen = p.kind === 'izpust';
          const arena = p.kind === 'maneza';
          const detail = zoom >= 2.6;
          const size = p.box ? 10 : arena ? 34 : pen ? (detail ? 16 : 22) : 24;
          const label = p.box ?? data?.short;
          const shape = {
            fill: data?.state.fill ?? '#fff5e9',
            stroke: ink,
            strokeOpacity: p.box ? 0.65 : 0.8,
            strokeWidth: p.box ? 1 : 3,
          };
          return (
            <G key={p.id}>
              {p.radius ? (
                <Circle cx={p.x} cy={p.y} r={p.radius} {...shape} />
              ) : (
                <Path d={outline(p.points!, p.box ? 2 : arena ? 14 : 7)} {...shape} />
              )}
              <G fill={ink} textAnchor="middle">
                {(!p.box || zoom >= 3) && (
                  <Text x={p.x} y={p.y + size * 0.35} fontSize={size}>
                    {label}
                  </Text>
                )}
                {pen && detail && (
                  <Text x={p.x} y={p.y - 11} fontSize={12}>
                    {p.name.replace('Izpust ', 'I')}
                  </Text>
                )}
                {arena && (
                  <Text x={p.x} y={p.y - 27} fontSize={p.name.length > 11 ? 19 : 16}>
                    {p.name}
                  </Text>
                )}
                {p.radius && (
                  <Text
                    x={p.kind === 'sprehajalka' ? p.x : p.x - 48}
                    y={p.y + (p.kind === 'sprehajalka' ? 58 : 6)}
                    textAnchor={p.kind === 'sprehajalka' ? 'middle' : 'end'}
                    fontSize={19}
                  >
                    {p.name}
                  </Text>
                )}
              </G>
            </G>
          );
        })}
      </G>
    </Svg>
  );
}
