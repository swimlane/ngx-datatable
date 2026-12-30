import { TableColumnGroup, TableColumnInternal } from '../types/internal.types';
import { columnsByPin, columnTotalWidth } from './column';

/**
 * Calculates the Total Flex Grow
 */
export const getTotalFlexGrow = (columns: TableColumnInternal[]) => {
  let totalFlexGrow = 0;

  for (const c of columns) {
    totalFlexGrow += c.flexGrow ?? 0;
  }

  return totalFlexGrow;
};

/**
 * Adjusts the column widths.
 * Inspired by: https://github.com/facebook/fixed-data-table/blob/master/src/FixedDataTableWidthHelper.js
 */
export const adjustColumnWidths = (allColumns: TableColumnInternal[], expectedWidth: number) => {
  const columnsWidth = columnTotalWidth(allColumns);
  if (
    columnsWidth !== expectedWidth ||
    allColumns.some(
      c => c.canAutoResize && (c.flexGrow ?? 0) > 0 && c.maxWidth && c.width() > c.maxWidth
    )
  ) {
    scaleColumns(columnsByPin(allColumns), expectedWidth);
  }
};

/**
 * Resizes columns based on the flexGrow property, while respecting manually set widths
 */
const scaleColumns = (colsByGroup: TableColumnGroup, maxWidth: number) => {
  const columns: TableColumnInternal[] = Object.values(colsByGroup).flat();
  let remainingWidth = maxWidth;

  let flexible: TableColumnInternal[] = [];
  for (const column of columns) {
    if (column.$$oldWidth) {
      // when manually resized, switch off auto-resize
      column.canAutoResize = false;
    }
    // flexGrow 0/undefined keeps its width (e.g. Age [width]="100" in flex mode).
    // Zeroing these left them invisible until consumers set canAutoResize=false.
    if (!column.canAutoResize || (column.flexGrow ?? 0) <= 0) {
      remainingWidth -= column.width();
    } else {
      flexible.push(column);
    }
  }

  while (flexible.length) {
    const widthPerFlexPoint = remainingWidth / getTotalFlexGrow(flexible);
    let adjustment = 0;

    for (const column of flexible) {
      const share = widthPerFlexPoint * column.flexGrow!;
      const width = Math.max(0, column.minWidth ?? 0, Math.min(share, column.maxWidth || Infinity));
      column.width.set(width);
      adjustment += width - share;
    }

    if (!adjustment) {
      break;
    }

    // When clamping leaves room, only freeze columns at their maximum.
    // When it causes overflow, only freeze minima. The opposite bound may
    // no longer apply after redistributing the remaining space.
    flexible = flexible.filter(column => {
      const share = widthPerFlexPoint * column.flexGrow!;
      if (adjustment < 0 ? column.width() < share : column.width() > share) {
        remainingWidth -= column.width();
        return false;
      }
      return true;
    });
  }

  // Adjust for any remaining offset in computed widths vs maxWidth
  const totalWidthAchieved = columns.reduce((acc, col) => acc + col.width(), 0);
  const delta = maxWidth - totalWidthAchieved;

  if (delta === 0) {
    return;
  }

  // Prefer flexGrow > 0 columns that can absorb delta; skip zero-width /
  // flexGrow-0 columns so leftover float/minWidth noise cannot go negative.
  for (const col of columns
    .filter(c => c.canAutoResize && (c.flexGrow ?? 0) > 0)
    .sort((a, b) => a.width() - b.width())) {
    if (
      (delta > 0 && (!col.maxWidth || col.width() + delta <= col.maxWidth)) ||
      (delta < 0 &&
        col.width() + delta >= 0 &&
        (!col.minWidth || col.width() + delta >= col.minWidth))
    ) {
      col.width.update(value => Math.max(0, value + delta));
      break;
    }
  }

  for (const col of columns) {
    if (col.width() < 0) {
      col.width.set(0);
    }
  }
};

/**
 * Forces the width of the columns to
 * distribute equally but overflowing when necessary
 *
 * Rules:
 *
 *  - If combined withs are less than the total width of the grid,
 *    proportion the widths given the min / max / normal widths to fill the width.
 *
 *  - If the combined widths, exceed the total width of the grid,
 *    use the standard widths.
 *
 *  - If a column is resized, it should always use that width
 *
 *  - The proportional widths should never fall below min size if specified.
 *
 *  - If the grid starts off small but then becomes greater than the size ( + / - )
 *    the width should use the original width; not the newly proportioned widths.
 */
export const forceFillColumnWidths = (
  allColumns: TableColumnInternal[],
  expectedWidth: number,
  startIdx: number,
  allowBleed: boolean,
  defaultColWidth: number = 150,
  verticalScrollWidth = 0
) => {
  const columnsToResize = allColumns
    .slice(startIdx + 1, allColumns.length)
    .filter(c => c.canAutoResize !== false);

  for (const column of columnsToResize) {
    if (!column.$$oldWidth) {
      column.$$oldWidth = column.width();
    }
  }

  let additionWidthPerColumn = 0;
  let exceedsWindow = false;
  let contentWidth = getContentWidth(allColumns, defaultColWidth);
  let remainingWidth = expectedWidth - contentWidth;
  const initialRemainingWidth = remainingWidth;
  const columnsProcessed: any[] = [];
  const remainingWidthLimit = 1; // when to stop

  // This loop takes care of the
  do {
    additionWidthPerColumn = remainingWidth / columnsToResize.length;
    exceedsWindow = contentWidth >= expectedWidth;

    for (const column of columnsToResize) {
      // don't bleed if the initialRemainingWidth is same as verticalScrollWidth
      if (exceedsWindow && allowBleed && initialRemainingWidth !== -1 * verticalScrollWidth) {
        column.width.update(value => value || defaultColWidth);
      } else {
        const newSize = (column.width() || defaultColWidth) + additionWidthPerColumn;

        if (column.minWidth && newSize < column.minWidth) {
          column.width.set(column.minWidth);
          columnsProcessed.push(column);
        } else if (column.maxWidth && newSize > column.maxWidth) {
          column.width.set(column.maxWidth);
          columnsProcessed.push(column);
        } else {
          column.width.set(newSize);
        }
      }

      column.width.update(value => Math.max(0, value));
    }

    contentWidth = getContentWidth(allColumns, defaultColWidth);
    remainingWidth = expectedWidth - contentWidth;
    removeProcessedColumns(columnsToResize, columnsProcessed);
  } while (remainingWidth > remainingWidthLimit && columnsToResize.length !== 0);

  // reset so we don't have stale values
  for (const column of columnsToResize) {
    column.$$oldWidth = 0;
  }
};

/**
 * Remove the processed columns from the current active columns.
 */
const removeProcessedColumns = (
  columnsToResize: TableColumnInternal[],
  columnsProcessed: TableColumnInternal[]
) => {
  for (const column of columnsProcessed) {
    const index = columnsToResize.indexOf(column);
    columnsToResize.splice(index, 1);
  }
};

/**
 * Gets the width of the columns
 */
const getContentWidth = (allColumns: TableColumnInternal[], defaultColWidth = 150): number => {
  let contentWidth = 0;

  for (const column of allColumns) {
    contentWidth += column.width() || defaultColWidth;
  }

  return contentWidth;
};
