export const groupElementsIntoRows = (elements, tolerance = 5) => {
  const sorted = [...elements].sort((a, b) => {
    return b.y - a.y || a.x - b.x;
  });

  const rows = [];

  for (const element of sorted) {
    let matchedRow = null;

    for (const row of rows) {
      const averageY =
        row.reduce((sum, item) => sum + item.y, 0) / row.length;

      if (Math.abs(averageY - element.y) <= tolerance) {
        matchedRow = row;
        break;
      }
    }

    if (matchedRow) {
      matchedRow.push(element);
    } else {
      rows.push([element]);
    }
  }

  return rows.map(row => {
    const sortedRow = row.sort((a, b) => a.x - b.x);

    return {
      y: sortedRow.reduce((sum, item) => sum + item.y, 0)
        / sortedRow.length,

      elements: sortedRow,

      text: sortedRow.map(item => item.text).join(" ")
    };
  });
};

export const analyzePages = (pages) => {
  return pages.map(page => ({
    pageNumber: page.pageNumber,
    width: page.width,
    height: page.height,
    elements: page.elements,
    rows: groupElementsIntoRows(page.elements)
  }));
};
