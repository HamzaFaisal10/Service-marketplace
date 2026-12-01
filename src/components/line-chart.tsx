/** Two-series line chart (GMV and commission), server-rendered SVG. */
export function LineChart({ data, format, label }: { data: { label: string; a: number; b: number }[]; format: (v: number) => string; label: string }) {
  const w = 620;
  const h = 230;
  const left = 46;
  const top = 18;
  const bottom = 24;
  const max = Math.max(1, ...data.map((d) => d.a));
  const step = Math.pow(10, Math.floor(Math.log10(max)));
  const nice = Math.ceil(max / step) * step;
  const x = (i: number) => left + (i * (w - left - 10)) / Math.max(1, data.length - 1);
  const y = (v: number) => top + (h - top - bottom) * (1 - v / nice);
  const path = (k: "a" | "b") => data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(d[k]).toFixed(1)}`).join(" ");
  const last = data[data.length - 1];
  return (
    <svg width="100%" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label}>
      {[0, 0.5, 1].map((t) => (
        <g key={t}>
          <line x1={left} x2={w} y1={y(nice * t)} y2={y(nice * t)} stroke="#EEF3F1" />
          <text x={0} y={y(nice * t) + 4} fontSize="11" fill="#5C6E66">
            {format(nice * t)}
          </text>
        </g>
      ))}
      <path d={`${path("a")} L${x(data.length - 1)} ${y(0)} L${x(0)} ${y(0)}Z`} fill="#0B6E4F" fillOpacity=".07" />
      <path d={path("a")} fill="none" stroke="#0B6E4F" strokeWidth="3" strokeLinejoin="round" />
      <path d={path("b")} fill="none" stroke="#D99A00" strokeWidth="3" strokeLinejoin="round" />
      {data.map((d, i) => (
        <circle key={d.label} cx={x(i)} cy={y(d.a)} r="9" fill="transparent">
          <title>{`${d.label}: GMV ${format(d.a)}, commission ${format(d.b)}`}</title>
        </circle>
      ))}
      {last && (
        <>
          <circle cx={x(data.length - 1)} cy={y(last.a)} r="5" fill="#0B6E4F" />
          <text x={x(data.length - 1) - 4} y={y(last.a) - 10} fontSize="12" fontWeight="700" textAnchor="end" fill="#10201A">
            {format(last.a)}
          </text>
        </>
      )}
      <text x={left} y={h - 4} fontSize="11" fill="#5C6E66">
        {data[0]?.label}
      </text>
      <text x={w - 10} y={h - 4} fontSize="11" textAnchor="end" fill="#5C6E66">
        {last?.label}
      </text>
    </svg>
  );
}
