import { signal } from '@angular/core';

import { TableColumnInternal } from '../types/internal.types';
import { toInternalColumn } from './column-helper';
import { emptyStringGetter } from './column-prop-getters';
import { adjustColumnWidths, forceFillColumnWidths } from './math';
import { orderByComparator } from './sort';

describe('Math function', () => {
  describe('forceFillColumnWidths', () => {
    describe('when column expanded', () => {
      it('should resize only columns right to the resized column', () => {
        const columns = toInternalColumn([
          { prop: 'id', width: 250, canAutoResize: true },
          { prop: 'name', width: 400, canAutoResize: true },
          { prop: 'email', width: 250, canAutoResize: true }
        ]);

        forceFillColumnWidths(columns as any, 750, 1, true); // Column 2 expanded from 250 to 400

        expect(columns[0].width()).toBe(250); // Not changed
        expect(columns[1].width()).toBe(400);
        expect(columns[2].width()).toBe(250);
      });
    });

    describe('when column compressed', () => {
      it('should resize only columns right to the resized column', () => {
        const columns = toInternalColumn([
          { prop: 'id', width: 250, canAutoResize: true },
          { prop: 'name', width: 180, canAutoResize: true },
          { prop: 'email', width: 250, canAutoResize: true }
        ]);

        forceFillColumnWidths(columns as any, 750, 1, true); // Column 2 contracted from 250 to 180

        expect(columns[0].width()).toBe(250); // Not changed
        expect(columns[1].width()).toBe(180);
        expect(columns[2].width()).toBe(320);
      });
    });
  });

  describe('adjustColumnWidths', () => {
    describe('flex mode', () => {
      it('should redistribute a capped share in proportion to the remaining flex weights', () => {
        const cols = toInternalColumn([
          { prop: 'fixed', width: 40, flexGrow: 0 },
          { prop: 'short', maxWidth: 80, flexGrow: 2 },
          { prop: 'name', flexGrow: 1 },
          { prop: 'title', flexGrow: 3 }
        ]);

        adjustColumnWidths(cols, 600);

        expect(cols.map(c => c.width())).toEqual([40, 80, 120, 360]);
      });

      it('should reconsider the minimum when a capped column releases space', () => {
        const cols = toInternalColumn([
          { prop: 'short', maxWidth: 40, flexGrow: 1 },
          { prop: 'name', minWidth: 110, flexGrow: 1 },
          { prop: 'title', flexGrow: 1 }
        ]);

        adjustColumnWidths(cols, 300);

        expect(cols.map(c => c.width())).toEqual([40, 130, 130]);
      });

      it('should stop at the maximum widths and shrink again on resize', () => {
        const cols = toInternalColumn([
          { prop: 'title', minWidth: 80, maxWidth: 320, flexGrow: 1 },
          { prop: 'date', maxWidth: 100, flexGrow: 1 }
        ]);

        adjustColumnWidths(cols, 500);
        expect(cols.map(c => c.width())).toEqual([320, 100]);

        adjustColumnWidths(cols, 180);
        expect(cols.map(c => c.width())).toEqual([90, 90]);
      });

      it('should respect maxWidth even when initial widths add up to the table width', () => {
        const cols = toInternalColumn([
          { prop: 'date', width: 150, maxWidth: 100, flexGrow: 1 },
          { prop: 'title', width: 150, flexGrow: 1 }
        ]);

        adjustColumnWidths(cols, 300);

        expect(cols.map(c => c.width())).toEqual([100, 200]);
      });

      it('should not go over/under compared to given max width', () => {
        const cols = toInternalColumn([
          {
            prop: 'id1',
            width: 287,
            minWidth: 175,
            flexGrow: 2,
            canAutoResize: true
          },
          {
            prop: 'id2',
            width: 215,
            minWidth: 200,
            flexGrow: 1.5,
            canAutoResize: true
          },
          {
            prop: 'id3',
            width: 287,
            minWidth: 150,
            flexGrow: 2,
            canAutoResize: true
          },
          {
            prop: 'id4',
            width: 175,
            minWidth: 175,
            flexGrow: 1,
            canAutoResize: true
          },
          {
            prop: 'id5',
            width: 143,
            minWidth: 120,
            flexGrow: 1,
            canAutoResize: true
          }
        ]);

        const givenTableWidth = 1180;

        adjustColumnWidths(cols, givenTableWidth);

        const totalAdjustedColumnWidths = cols.map(c => c.width()).reduce((p, c) => p + c, 0);
        expect(totalAdjustedColumnWidths).toBeCloseTo(givenTableWidth, 0.001);
      });

      it('should overflow if the total of given min widths is bigger than given max width', () => {
        const cols = toInternalColumn([
          {
            prop: 'id1',
            width: 100,
            minWidth: 100,
            flexGrow: 1,
            canAutoResize: true
          },
          {
            prop: 'id2',
            width: 100,
            minWidth: 100,
            flexGrow: 1,
            canAutoResize: true
          }
        ]);
        const maxWidth = 199;

        adjustColumnWidths(cols, maxWidth);

        const totalAdjustedColumnWidths = cols.map(c => c.width()).reduce((p, c) => p + c, 0);
        expect(totalAdjustedColumnWidths).toBeGreaterThan(maxWidth);
      });

      it('should respect min widths', () => {
        const cols = toInternalColumn([
          {
            prop: 'id1',
            width: 0,
            minWidth: 10,
            flexGrow: 3.0000000000000075,
            canAutoResize: true
          },
          {
            prop: 'id2',
            width: 0,
            minWidth: 10,
            flexGrow: 1,
            canAutoResize: true
          }
        ]);

        adjustColumnWidths(cols, 40);

        for (const col of cols) {
          expect(col.width() - col.minWidth!).toBeGreaterThanOrEqual(0);
        }
      });

      it('should scale columns after resizing', () => {
        const cols: TableColumnInternal[] = [
          {
            $$id: 'id1',
            $$valueGetter: emptyStringGetter,
            $$originalColumn: {},
            comparator: orderByComparator,
            prop: 'id1',
            sortable: false,
            name: 'Column 1',
            canAutoResize: true,
            width: signal(100),
            flexGrow: 1
          },
          {
            $$id: 'id2',
            $$valueGetter: emptyStringGetter,
            $$originalColumn: {},
            $$oldWidth: 100,
            comparator: orderByComparator,
            prop: 'id2',
            sortable: false,
            name: 'Column 2',
            canAutoResize: true,
            width: signal(200)
          },
          {
            $$id: 'id3',
            $$valueGetter: emptyStringGetter,
            $$originalColumn: {},
            comparator: orderByComparator,
            prop: 'id3',
            sortable: false,
            name: 'Column 3',
            canAutoResize: true,
            width: signal(100),
            flexGrow: 2
          }
        ];

        adjustColumnWidths(cols, 500);
        expect(cols.map(c => c.width())).toEqual([100, 200, 200]);
      });

      it('should never produce negative widths for flexGrow 0 + canAutoResize true', () => {
        const cols = toInternalColumn([
          { prop: 'expand', width: 58, canAutoResize: false },
          { prop: 'status', flexGrow: 1.5, minWidth: 160, canAutoResize: true },
          { prop: 'name', flexGrow: 1, canAutoResize: true },
          { prop: 'duration', width: 100, flexGrow: 0, canAutoResize: true }
        ]);

        adjustColumnWidths(cols, 500);

        for (const col of cols) {
          expect(col.width()).toBeGreaterThanOrEqual(0);
        }
        expect(cols[3].width()).toBe(100);
        expect(cols.reduce((sum, c) => sum + c.width(), 0)).toBeCloseTo(500, 5);
      });

      it('should not produce negative widths when minWidths exceed available space', () => {
        const cols = toInternalColumn([
          { prop: 'expand', width: 58, canAutoResize: false },
          { prop: 'status', flexGrow: 1.5, minWidth: 160, canAutoResize: true },
          { prop: 'name', flexGrow: 1, canAutoResize: true },
          { prop: 'duration', width: 100, flexGrow: 0, canAutoResize: true }
        ]);

        adjustColumnWidths(cols, 200);

        for (const col of cols) {
          expect(col.width()).toBeGreaterThanOrEqual(0);
        }
        expect(cols[3].width()).toBe(100);
      });

      it('should distribute remaining width across flexGrow columns with locked siblings', () => {
        const cols = toInternalColumn([
          { prop: 'locked', width: 100, canAutoResize: false },
          { prop: 'flexA', width: 50, flexGrow: 1, canAutoResize: true },
          { prop: 'flexB', width: 50, flexGrow: 3, canAutoResize: true }
        ]);

        adjustColumnWidths(cols, 500);

        expect(cols[0].width()).toBe(100);
        expect(cols[1].width()).toBeCloseTo(100, 5);
        expect(cols[2].width()).toBeCloseTo(300, 5);
        expect(cols.reduce((sum, c) => sum + c.width(), 0)).toBeCloseTo(500, 5);
      });

      it('should keep width when flexGrow is unset (flex column demo Age case)', () => {
        const cols = toInternalColumn([
          { prop: 'name', flexGrow: 3, canAutoResize: true },
          { prop: 'gender', flexGrow: 1, canAutoResize: true },
          { prop: 'age', width: 100, canAutoResize: true }
        ]);

        adjustColumnWidths(cols, 500);

        expect(cols[2].width()).toBe(100);
        expect(cols[0].width()).toBeCloseTo(300, 5);
        expect(cols[1].width()).toBeCloseTo(100, 5);
        expect(cols.reduce((sum, c) => sum + c.width(), 0)).toBeCloseTo(500, 5);
      });
    });
  });
});
