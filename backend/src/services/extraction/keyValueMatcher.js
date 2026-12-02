const getText = (elements) => {
  return elements
    .map(item => item.text)
    .join(" ")
    .trim();
};

const getAverageConfidence = (elements) => {
  const scores = elements
    .map(item => item.confidence)
    .filter(score => typeof score === "number");

  if (!scores.length) return 1;

  return scores.reduce((sum, score) => sum + score, 0)
    / scores.length;
};

export const matchKeyValuePairs = (analyzedPages) => {
  const results = [];

  for (const page of analyzedPages) {
    for (const row of page.rows) {
      const elements = row.elements;

      if (elements.length < 2) continue;

      let largestGap = -Infinity;
      let splitIndex = -1;

      // Find the largest horizontal gap
      for (let i = 0; i < elements.length - 1; i++) {
        const current = elements[i];
        const next = elements[i + 1];

        const gap = next.x - current.right;

        if (gap > largestGap) {
          largestGap = gap;
          splitIndex = i;
        }
      }

      const averageHeight =
        elements.reduce((sum, item) => sum + item.height, 0)
        / elements.length;

      // Ignore rows without a meaningful key-value separation
      if (
        splitIndex === -1 ||
        largestGap < Math.max(12, averageHeight * 1.2)
      ) {
        continue;
      }

      const keyElements = elements.slice(0, splitIndex + 1);
      const valueElements = elements.slice(splitIndex + 1);

      const key = getText(keyElements);
      const value = getText(valueElements);

      if (!key || !value) continue;

      results.push({
        key,
        value,
        pageNumber: page.pageNumber,
        confidence: Number(
          getAverageConfidence(elements).toFixed(2)
        )
      });
    }
  }

  return results;
};
