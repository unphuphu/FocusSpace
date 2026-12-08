import { cn } from '../../components/ui';

const CSS = `@keyframes fs-music-eq{0%{transform:scaleY(.3)}50%{transform:scaleY(1)}100%{transform:scaleY(.45)}}`;
const BARS = [
  { delay: '0ms', rest: 'scale-y-50' },
  { delay: '-450ms', rest: 'scale-y-75' },
  { delay: '-200ms', rest: 'scale-y-[0.35]' },
  { delay: '-650ms', rest: 'scale-y-[0.6]' },
];

/** Animated mint equalizer bars (static when not playing). Decorative. */
export function Equalizer({ playing, className }: { playing: boolean; className?: string }) {
  return (
    <span aria-hidden className={cn('inline-flex h-4 items-end gap-[2px]', className)}>
      <style href="fs-music-eq" precedence="default">
        {CSS}
      </style>
      {BARS.map((b, i) => (
        <span
          key={i}
          className={cn('h-full w-[3px] origin-bottom rounded-full bg-accent', !playing && b.rest)}
          style={playing ? { animation: `fs-music-eq 0.9s ease-in-out ${b.delay} infinite alternate` } : undefined}
        />
      ))}
    </span>
  );
}
