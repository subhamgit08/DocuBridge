import { extractTablePairs } from "./tableDetector.js";

const DEFAULT_HEIGHT = 10;

const getLineHeight = (page) => {
  const heights = (page.elements ?? [])
    .map(element => element.height)
    .filter(height => typeof height === "number" && height > 0)
    .sort((a, b) => a - b);

  if (!heights.length) return DEFAULT_HEIGHT;

  return heights[Math.floor(heights.length / 2)];
};

const joinText = (elements) => {
  return elements
    .map(element => element.text)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
};

const getAverageConfidence = (elements) => {
  const scores = elements
    .map(element => element.confidence)
    .filter(score => typeof score === "number");

  if (!scores.length) return 1;

  return (
    scores.reduce((sum, score) => sum + score, 0) /
    scores.length
  );
};

const splitAtGutters = (elements, lineHeight) => {
  const gutter = Math.max(35, lineHeight * 3);
  const segments = [[]];

  for (let index = 0; index < elements.length; index++) {
    const previous = elements[index - 1];

    if (
      previous &&
      elements[index].x - previous.right >= gutter
    ) {
      segments.push([]);
    }

    segments[segments.length - 1].push(elements[index]);
  }

  return segments.filter(segment => segment.length > 0);
};

const buildPair = (segment, pageNumber, rowY, lineHeight) => {
  if (segment.length < 2) return null;

  let keyEnd = 0;

  if (!segment[0].text.trim().endsWith(":")) {
    let widestGap = -Infinity;
    let widestIndex = -1;

    for (let index = 0; index < segment.length - 1; index++) {
      const gap = segment[index + 1].x - segment[index].right;

      if (gap > widestGap) {
        widestGap = gap;
        widestIndex = index;
      }
    }

    if (
      widestIndex !== -1 &&
      widestGap >= Math.max(8, lineHeight * 0.9)
    ) {
      keyEnd = widestIndex;
    }
  }

  const key = joinText(segment.slice(0, keyEnd + 1));
  const value = joinText(segment.slice(keyEnd + 1));

  if (!key || !value) return null;

  return {
    key,
    value,
    pageNumber,
    confidence: Number(
      getAverageConfidence(segment).toFixed(2)
    ),
    _x: segment[0].x,
    _y: rowY,
    _elements: [...segment]
  };
};

const extractTextPairs = (page, consumed) => {
  const rows = (page.rows ?? [])
    .map(row => ({
      y: row.y,
      elements: row.elements.filter(
        element => !consumed.has(element)
      )
    }))
    .filter(row => row.elements.length > 0);

  if (!rows.length) return [];

  const lineHeight = getLineHeight(page);
  const leftMargin = Math.min(
    ...rows.flatMap(row =>
      row.elements.map(element => element.x)
    )
  );

  const entries = [];
  let lastEntry = null;

  for (const row of rows) {
    const elements = row.elements;

    if (elements.length === 1) {
      const element = elements[0];

      if (
        lastEntry &&
        lastEntry._y - row.y <= lineHeight * 2.4 &&
        lastEntry.key.trim().endsWith(":") &&
        element.x <= leftMargin + 10
      ) {
        lastEntry.value =
          `${lastEntry.value} ${element.text}`
            .replace(/\s+/g, " ")
            .trim();

        lastEntry._elements.push(element);
        lastEntry._y = row.y;

        lastEntry.confidence = Number(
          getAverageConfidence(lastEntry._elements).toFixed(2)
        );
      }

      continue;
    }

    const segments = splitAtGutters(elements, lineHeight);

    const usableSegments =
      segments.length > 1 &&
      segments.every(segment => segment.length >= 2)
        ? segments
        : [elements];

    for (const segment of usableSegments) {
      const entry = buildPair(
        segment,
        page.pageNumber,
        row.y,
        lineHeight
      );

      if (entry) {
        entries.push(entry);
        lastEntry = entry;
      }
    }
  }

  return entries;
};

export const matchKeyValuePairs = (analyzedPages) => {
  const results = [];

  for (const page of analyzedPages) {
    const { pairs: tablePairs, consumed } =
      extractTablePairs(page);

    results.push(...tablePairs);
    results.push(...extractTextPairs(page, consumed));
  }

  return results
    .sort(
      (a, b) =>
        a.pageNumber - b.pageNumber ||
        b._y - a._y ||
        a._x - b._x
    )
    .map(({ _x, _y, _elements, ...pair }) => pair);
};
