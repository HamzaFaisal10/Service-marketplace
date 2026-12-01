/** Small server-rendered bar chart: no client JS, readable in light mode. */
export function BarChart({ data, height = 190, highlightLast = true, format, label }: { data: { label: string; value: number }[]; height?: number; highlightLast?: boolean; format: (v: number) => string; label: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const nice = Math.ceil(max / 10000) * 10000 || max;
  const w = 340;
  const left = 40;
  const bottom = 22;
  const plotH = height - bottom - 16;
  const bw = (w - left) / data.length;
  return (
    <svg width="100%" viewBox={`0 0 ${w} ${height}`} role="img" aria-label={label} className="overflow-visible">
      {[0, 0.5, 1].map((t) => (
        <g key={t}>
          <line x1={left} x2={w} y1={16 + plotH * (1 - t)} y2={16 + plotH * (1 - t)} stroke="#E1E9E5" />
          <text x={0} y={20 + plotH * (1 - t)} fontSize="10" fill="#5C6E66">
            {format(nice * t)}
          </text>
        </g>
      ))}
      {data.map((d, i) => {
        const h = (d.value / nice) * plotH;
        const last = highlightLast && i === data.length - 1;
        return (
          <g key={d.label}>
            <rect x={left + i * bw + bw * 0.18} y={16 + plotH - h} width={bw * 0.64} height={Math.max(h, d.value ? 2 : 0)} rx="4" fill={last ? "#FFC93C" : "#0B6E4F"}>
              <title>{`${d.label}: ${format(d.value)}`}</title>
            </rect>
            {last && d.value > 0 && (
              <text x={left + i * bw + bw / 2} y={10 + plotH - h} fontSize="11" fontWeight="700" textAnchor="middle" fill="#10201A">
                {format(d.value)}
              </text>
            )}
            {(i === 0 || i === data.length - 1) && (
              <text x={left + i * bw + bw / 2} y={height - 4} fontSize="10" textAnchor="middle" fill="#5C6E66">
                {d.label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
