function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function toHex(value: number) {
  return value.toString(16).padStart(2, "0");
}

function interpolateColor(from: [number, number, number], to: [number, number, number], t: number) {
  const ratio = clamp(t, 0, 1);
  const rgb = from.map((start, index) => Math.round(start + (to[index] - start) * ratio)) as [
    number,
    number,
    number,
  ];
  return `#${toHex(rgb[0])}${toHex(rgb[1])}${toHex(rgb[2])}`;
}

export function buildColorScale(values: number[]): (value: number | string | null) => string {
  const numericValues = values.filter((value) => Number.isFinite(value));

  if (numericValues.length === 0) {
    return () => "#CBD5E1";
  }

  const min = Math.min(...numericValues);
  const max = Math.max(...numericValues);

  if (min === max) {
    return () => "#2563EB";
  }

  return (value: number | string | null) => {
    const numericValue = typeof value === "number" ? value : Number(value);
    if (!Number.isFinite(numericValue)) {
      return "#CBD5E1";
    }

    return interpolateColor([226, 232, 240], [37, 99, 235], (numericValue - min) / (max - min));
  };
}

export function buildLegendBuckets(values: number[], n = 5): Array<{ range: string; color: string }> {
  const numericValues = values.filter((value) => Number.isFinite(value));
  if (numericValues.length === 0) {
    return [];
  }

  const min = Math.min(...numericValues);
  const max = Math.max(...numericValues);
  const colorScale = buildColorScale(numericValues);

  if (min === max) {
    return [{ range: `${min}`, color: colorScale(min) }];
  }

  const width = (max - min) / n;
  return Array.from({ length: n }, (_, index) => {
    const start = min + width * index;
    const end = index === n - 1 ? max : start + width;
    const midpoint = start + (end - start) / 2;

    return {
      range: `${start.toFixed(0)} - ${end.toFixed(0)}`,
      color: colorScale(midpoint),
    };
  });
}
