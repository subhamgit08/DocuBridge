const NUMERIC_VALUE =
  /^(?:\(?-?\d+(?:\.\d+)?\)?%?|-|–|—)$/;

const CODE_VALUE = /^[A-Za-z]{0,4}[-#]?\d[\d./:-]*$/;

const DEFAULT_HEIGHT = 10;

export const isNumericValue = (text) => {
  const trimmed = String(text ?? "").trim();

  if (!trimmed) return false;
  if (["-", "–", "—"].includes(trimmed)) return true;

  const compact = trimmed.replace(/[$€£¥\s,]/g, "");

  return NUMERIC_VALUE.test(compact);
};

const isDataRow = (row) => {
  const elements = row.elements;

  if (!elements.length) return false;

  const numericCount = elements.filter(
    element => isNumericValue(element.text)
  ).length;

  if (numericCount >= 2 && elements.length >= 3) {
    return true;
  }

  return (
    numericCount >= 1 &&
    CODE_VALUE.test(elements[0].text.trim())
  );
};

const numericEdges = (elements) => {
  return elements
    .filter(element => isNumericValue(element.text))
    .map(element => element.right);
};

const sharesColumn = (left, right) => {
  const leftEdges = numericEdges(left);
  const rightEdges = numericEdges(right);

  return leftEdges.some(leftEdge =>
    rightEdges.some(rightEdge =>
      Math.abs(leftEdge - rightEdge) <= 10
    )
  );
};

const groupCandidateRows = (candidates, lineHeight) => {
  const maxGap = Math.max(32, lineHeight * 3.2);
  const groups = [];

  for (const row of candidates) {
    const current = groups[groups.length - 1];
    const previous = current?.[current.length - 1];

    if (
      previous &&
      previous.y - row.y <= maxGap &&
      sharesColumn(previous.elements, row.elements)
    ) {
      current.push(row);
    } else {
      groups.push([row]);
    }
  }

  return groups;
};

const clusterValues = (values, tolerance) => {
  const sorted = [...values].sort((a, b) => a - b);
  const clusters = [];

  for (const value of sorted) {
    const current = clusters[clusters.length - 1];

    if (current && value - current.max <= tolerance) {
      current.sum += value;
      current.count += 1;
      current.max = value;
    } else {
      clusters.push({ sum: value, count: 1, max: value });
    }
  }

  return clusters.map(cluster => ({
    anchor: cluster.sum / cluster.count,
    support: cluster.count
  }));
};

const getLineHeight = (page) => {
  const heights = (page.elements ?? [])
    .map(element => element.height)
    .filter(height => typeof height === "number" && height > 0)
    .sort((a, b) => a - b);

  if (!heights.length) return DEFAULT_HEIGHT;

  return heights[Math.floor(heights.length / 2)];
};

const getTableSpan = (group) => {
  const elements = group.flatMap(row => row.elements);

  return {
    left: Math.min(...elements.map(element => element.x)),
    right: Math.max(...elements.map(element => element.right))
  };
};

const getHeaderRows = (rows, firstIndex, span, lineHeight) => {
  const headerRows = [];
  const maxGap = Math.max(30, lineHeight * 3.2);

  let previousY = rows[firstIndex].y;

  for (let index = firstIndex - 1; index >= 0; index--) {
    const row = rows[index];

    if (row.y - previousY > maxGap) break;
    if (isDataRow(row)) break;

    const overlaps = row.elements.some(element => {
      const centerX = element.x + element.width / 2;

      return centerX >= span.left - 8 && centerX <= span.right + 8;
    });

    if (!overlaps) break;

    headerRows.unshift(row);
    previousY = row.y;
  }

  return headerRows;
};

const getColumns = (group) => {
  const numericCells = [];
  const textCells = [];

  for (const row of group) {
    for (const element of row.elements) {
      if (isNumericValue(element.text)) {
        numericCells.push(element);
      } else {
        textCells.push(element);
      }
    }
  }

  const required = Math.max(2, Math.ceil(group.length * 0.4));

  const numericColumns = clusterValues(
    numericCells.map(element => element.right),
    8
  )
    .filter(cluster => cluster.support >= required)
    .map(cluster => ({
      type: "numeric",
      anchor: cluster.anchor,
      cells: numericCells.filter(
        element => Math.abs(element.right - cluster.anchor) <= 8
      )
    }));

  const textColumns = clusterValues(
    textCells.map(element => element.x),
    7
  )
    .filter(cluster => cluster.support >= required)
    .map(cluster => ({
      type: "text",
      anchor: cluster.anchor,
      cells: textCells.filter(
        element => Math.abs(element.x - cluster.anchor) <= 7
      )
    }));

  const columns = [...textColumns, ...numericColumns].sort(
    (a, b) => a.anchor - b.anchor
  );

  for (const column of columns) {
    const positions = column.cells.flatMap(element => [
      element.x,
      element.right
    ]);

    column.left = Math.min(...positions);
    column.right = Math.max(...positions);
    column.header = "";
  }

  columns.forEach((column, index) => {
    const previous = columns[index - 1];

    if (column.type === "numeric" && previous) {
      column.matchLeft = (previous.anchor + column.anchor) / 2;
      column.matchRight = column.anchor;
    } else {
      column.matchLeft = column.left;
      column.matchRight = column.right;
    }
  });

  return columns;
};

const assignHeaderLabels = (columns, headerRows) => {
  const headerCells = headerRows.flatMap(row => row.elements);

  for (const column of columns) {
    const labels = [];

    for (const cell of headerCells) {
      const overlap =
        Math.min(cell.right, column.matchRight) -
        Math.max(cell.x, column.matchLeft);

      if (overlap <= 0) continue;

      const width = Math.min(
        cell.right - cell.x,
        column.matchRight - column.matchLeft
      );

      if (width <= 0) continue;
      if (overlap / width < 0.4) continue;

      const text = cell.text.trim();

      if (text && !labels.some(label => label.text === text)) {
        labels.push({ text, y: cell.y });
      }
    }

    labels.sort((a, b) => b.y - a.y);

    column.header = labels.map(label => label.text).join(" / ");
  }
};

const buildBands = (group, headerRows, lineHeight) => {
  const headerBottom = headerRows.length
    ? Math.min(...headerRows.map(row => row.y))
    : group[0].y + lineHeight * 2;

  return group.map((row, index) => {
    const previousY = index === 0 ? headerBottom : group[index - 1].y;
    const nextY =
      index === group.length - 1 ? null : group[index + 1].y;

    return {
      anchorY: row.y,
      top: (previousY + row.y) / 2,
      bottom:
        nextY === null
          ? row.y - lineHeight * 1.8
          : (row.y + nextY) / 2,
      elements: []
    };
  });
};

const findColumn = (element, columns) => {
  if (isNumericValue(element.text)) {
    let best = null;

    for (const column of columns) {
      if (column.type !== "numeric") continue;

      const distance = Math.abs(element.right - column.anchor);

      if (!best || distance < best.distance) {
        best = { column, distance };
      }
    }

    if (best && best.distance <= 16) {
      return best.column;
    }
  } else {
    let best = null;

    for (const column of columns) {
      if (column.type !== "text") continue;

      const distance = Math.abs(element.x - column.anchor);

      if (!best || distance < best.distance) {
        best = { column, distance };
      }
    }

    if (best && best.distance <= 18) {
      return best.column;
    }
  }

  const centerX = element.x + element.width / 2;

  return (
    columns.find(
      column =>
        centerX >= column.left &&
        centerX <= column.right
    ) ?? null
  );
};

const sortReadingOrder = (elements) => {
  return [...elements].sort((a, b) => b.y - a.y || a.x - b.x);
};

const joinText = (elements) => {
  return sortReadingOrder(elements)
    .map(element => element.text)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
};

const averageConfidence = (elements) => {
  const scores = elements
    .map(element => element.confidence)
    .filter(score => typeof score === "number");

  if (!scores.length) return 1;

  return (
    scores.reduce((sum, score) => sum + score, 0) /
    scores.length
  );
};

const buildTablePairs = (group, rows, page, lineHeight, consumed) => {
  const pairs = [];
  const firstIndex = rows.indexOf(group[0]);

  if (firstIndex === -1) return pairs;

  const span = getTableSpan(group);
  const headerRows = getHeaderRows(
    rows,
    firstIndex,
    span,
    lineHeight
  );
  const columns = getColumns(group);

  const numericColumns = columns.filter(
    column => column.type === "numeric"
  );

  if (!numericColumns.length) return pairs;

  assignHeaderLabels(columns, headerRows);

  const bands = buildBands(group, headerRows, lineHeight);

  for (const element of page.elements ?? []) {
    const centerX = element.x + element.width / 2;

    if (centerX < span.left - 8 || centerX > span.right + 8) {
      continue;
    }

    const band = bands.find(
      item => element.y > item.bottom && element.y <= item.top
    );

    if (band) {
      band.elements.push(element);
    }
  }

  for (const row of headerRows) {
    for (const element of row.elements) {
      consumed.add(element);
    }
  }

  bands.forEach((band, bandIndex) => {
    const cellElements = new Map();

    for (const element of band.elements) {
      const column = findColumn(element, columns);

      if (!column) continue;

      if (!cellElements.has(column)) {
        cellElements.set(column, []);
      }

      cellElements.get(column).push(element);
    }

    const labelParts = columns
      .filter(column => column.type === "text")
      .map(column => joinText(cellElements.get(column) ?? []))
      .filter(Boolean);

    const label =
      labelParts.join(" ").trim() || `Row ${bandIndex + 1}`;

    for (const column of numericColumns) {
      const elements = cellElements.get(column) ?? [];
      const value = joinText(elements);

      if (!value) continue;

      const header =
        column.header || `Column ${columns.indexOf(column) + 1}`;

      pairs.push({
        key: `${label} | ${header}`,
        value,
        pageNumber: page.pageNumber,
        confidence: Number(
          averageConfidence(elements).toFixed(2)
        ),
        _y: band.anchorY,
        _x: column.anchor
      });
    }

    for (const element of band.elements) {
      consumed.add(element);
    }
  });

  return pairs;
};

export const extractTablePairs = (page) => {
  const rows = page.rows ?? [];
  const consumed = new Set();
  const pairs = [];

  if (rows.length < 3) {
    return { pairs, consumed };
  }

  const lineHeight = getLineHeight(page);

  const candidates = rows.filter(isDataRow);

  if (candidates.length < 2) {
    return { pairs, consumed };
  }

  const groups = groupCandidateRows(candidates, lineHeight);

  for (const group of groups) {
    if (group.length < 2) continue;

    pairs.push(
      ...buildTablePairs(group, rows, page, lineHeight, consumed)
    );
  }

  return { pairs, consumed };
};
