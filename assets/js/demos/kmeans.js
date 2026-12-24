// Plain k-means on 2D points, plus a measure of how repeatable its groups are.

const distance = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;

function nearest(point, centres) {
  let best = 0;
  centres.forEach((centre, i) => {
    if (distance(point, centre) < distance(point, centres[best])) best = i;
  });
  return best;
}

// Starting centres are spread out at random: far-away points are likelier picks.
function startCentres(points, k, random) {
  const centres = [points[Math.floor(random() * points.length)]];
  while (centres.length < k) {
    const gaps = points.map((p) => distance(p, centres[nearest(p, centres)]));
    let r = random() * gaps.reduce((a, b) => a + b, 0);
    const next = gaps.findIndex((gap) => (r -= gap) <= 0);
    centres.push(points[next === -1 ? 0 : next]);
  }
  return centres;
}

// Returns every step on the way to the final groups, so it can be animated.
export function kmeans(points, k, random) {
  let centres = startCentres(points, k, random);
  let labels = points.map((p) => nearest(p, centres));
  const steps = [{ centres, labels }];
  for (let i = 0; i < 40; i += 1) {
    centres = centres.map((old, c) => {
      const mine = points.filter((_, j) => labels[j] === c);
      if (!mine.length) return old;
      return [0, 1].map((axis) => mine.reduce((sum, p) => sum + p[axis], 0) / mine.length);
    });
    const next = points.map((p) => nearest(p, centres));
    const settled = next.every((label, j) => label === labels[j]);
    labels = next;
    steps.push({ centres, labels });
    if (settled) break;
  }
  return steps;
}

// Adjusted Rand index: 1 means two groupings are identical, 0 means no better than chance.
function agreement(a, b, k) {
  const pairs = (n) => (n * (n - 1)) / 2;
  const table = Array.from({ length: k }, () => Array(k).fill(0));
  a.forEach((label, i) => { table[label][b[i]] += 1; });
  const cells = table.flat().reduce((sum, n) => sum + pairs(n), 0);
  const rows = table.reduce((sum, row) => sum + pairs(row.reduce((x, y) => x + y, 0)), 0);
  const cols = table[0].reduce((sum, _, c) => sum + pairs(table.reduce((x, row) => x + row[c], 0)), 0);
  const expected = (rows * cols) / pairs(a.length);
  return (cells - expected) / ((rows + cols) / 2 - expected);
}

export function repeatability(points, k, tries, random) {
  const runs = Array.from({ length: tries }, () => kmeans(points, k, random).at(-1).labels);
  let sum = 0;
  let count = 0;
  runs.forEach((run, i) => runs.slice(i + 1).forEach((other) => {
    sum += agreement(run, other, k);
    count += 1;
  }));
  return sum / count;
}
