import { Component, EventEmitter, TemplateRef, viewChild } from '@angular/core';
import { ComponentFixture, ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { ScrollContainerDirective } from '../../directives/scroll-container.directive';
import { ScrollbarHelper } from '../../services/scrollbar-helper.service';
import { toInternalColumn } from '../../utils/column-helper';
import { DATATABLE_COMPONENT_TOKEN } from '../../utils/table-token';
import { DatatableRowDefComponent, DatatableRowDefDirective } from './body-row-def.component';
import { DataTableBodyRowComponent } from './body-row.component';
import { DataTableBodyComponent } from './body.component';
import { DataTableGhostLoaderComponent } from './ghost-loader/ghost-loader.component';
import { ScrollerComponent } from './scroller.component';

@Component({
  selector: 'row-def-template-host',
  imports: [DatatableRowDefDirective, DatatableRowDefComponent],
  template: `
    <ng-template #tpl rowDef>
      <datatable-row-def />
    </ng-template>
  `
})
class RowDefTemplateHost {
  readonly tpl = viewChild.required<TemplateRef<unknown>>('tpl');
}

/**
 * The body is rendered in isolation here, without the surrounding `role="table"`
 * grid that normally carries {@link ScrollContainerDirective}, so the scroller's
 * required injection is satisfied with a no-op stub.
 */
const scrollContainerStub: Partial<ScrollContainerDirective> = {
  scrollTop: 0,
  verticalScrollVisible: false,
  setScrollTop: () => {},
  scrollTo: () => {},
  listenToScroll: () => () => {}
};

describe('DataTableBodyComponent', () => {
  let fixture: ComponentFixture<DataTableBodyComponent>;
  let component: DataTableBodyComponent;

  // provide our implementations or mocks to the dependency injector
  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        ScrollbarHelper,
        { provide: DATATABLE_COMPONENT_TOKEN, useValue: {} },
        { provide: ScrollContainerDirective, useValue: scrollContainerStub },
        { provide: ComponentFixtureAutoDetect, useValue: false }
      ]
    });
    fixture = TestBed.createComponent(DataTableBodyComponent);
    fixture.componentRef.setInput('rowDragEvents', new EventEmitter<any>());
    fixture.componentRef.setInput('rowIdentity', (row: any) => row);
    fixture.componentRef.setInput('summaryPosition', 'top');
    fixture.componentRef.setInput('summaryHeight', 50);
    fixture.componentRef.setInput('ariaGroupHeaderCheckboxMessage', 'Select all rows');
    fixture.componentRef.setInput('ariaRowCheckboxMessage', 'Select row');
    fixture.componentRef.setInput('cssClasses', {});
    fixture.componentRef.setInput('rowHeight', 'auto');
    fixture.componentRef.setInput('offsetX', 0);
    fixture.componentRef.setInput('pageSize', 0);
    fixture.componentRef.setInput('rows', []);
    fixture.componentRef.setInput('columns', []);
    fixture.autoDetectChanges();
    component = fixture.componentInstance;
  });

  describe('fixture', () => {
    it('should have a component instance', () => {
      expect(component).toBeTruthy();
    });
  });

  describe('focusCell', () => {
    let row: HTMLElement;
    let cells: HTMLElement[];

    const pressOnMiddleCell = (key: string): number => {
      component.focusCell(cells[1], row, key, 1);
      return cells.indexOf(document.activeElement as HTMLElement);
    };

    beforeEach(() => {
      row = document.createElement('div');
      cells = [0, 1, 2].map(() => {
        const cell = document.createElement('div');
        cell.tabIndex = -1;
        return cell;
      });
      row.append(...cells);
      document.body.append(row);
    });

    afterEach(() => row.remove());

    it('should move to the previous cell on the left and the next cell on the right', () => {
      expect(pressOnMiddleCell('ArrowLeft')).toBe(0);
      expect(pressOnMiddleCell('ArrowRight')).toBe(2);
    });

    it('should move to the next cell on the left and the previous cell on the right in RTL', () => {
      row.dir = 'rtl';
      expect(pressOnMiddleCell('ArrowLeft')).toBe(2);
      expect(pressOnMiddleCell('ArrowRight')).toBe(0);
    });

    it('should follow the direction of the row when a cell has a different one', () => {
      row.dir = 'rtl';
      cells[1].dir = 'ltr';
      expect(pressOnMiddleCell('ArrowLeft')).toBe(2);
      expect(pressOnMiddleCell('ArrowRight')).toBe(0);
    });
  });

  describe('Paging', () => {
    it('should have correct indexes for normal paging with rows > pageSize', () => {
      fixture.componentRef.setInput('externalPaging', false);
      fixture.componentRef.setInput('rows', [
        { num: 1 },
        { num: 2 },
        { num: 3 },
        { num: 4 },
        { num: 5 },
        { num: 6 },
        { num: 7 },
        { num: 8 },
        { num: 9 },
        { num: 10 }
      ]);
      fixture.componentRef.setInput('pageSize', 10);
      fixture.componentRef.setInput('offset', 1);
      fixture.componentRef.setInput('rowCount', 20);
      const expectedIndexes = { first: 10, last: 20 };
      expect(component.indexes()).toEqual(expectedIndexes);
    });

    it('should have correct indexes for normal paging with rows < pageSize', () => {
      fixture.componentRef.setInput('externalPaging', false);
      fixture.componentRef.setInput('rows', [{ num: 1 }, { num: 2 }, { num: 3 }, { num: 4 }]);
      fixture.componentRef.setInput('pageSize', 5);
      fixture.componentRef.setInput('offset', 1);
      fixture.componentRef.setInput('rowCount', 9);
      const expectedIndexes = { first: 5, last: 9 };
      expect(component.indexes()).toEqual(expectedIndexes);
    });

    it('should have correct indexes for external paging with rows > pageSize', () => {
      fixture.componentRef.setInput('externalPaging', true);
      fixture.componentRef.setInput('rows', [
        { num: 1 },
        { num: 2 },
        { num: 3 },
        { num: 4 },
        { num: 5 },
        { num: 6 },
        { num: 7 },
        { num: 8 },
        { num: 9 },
        { num: 10 }
      ]);
      fixture.componentRef.setInput('pageSize', 10);
      fixture.componentRef.setInput('offset', 1);
      fixture.componentRef.setInput('rowCount', 20);
      const expectedIndexes = { first: 0, last: 10 };
      expect(component.indexes()).toEqual(expectedIndexes);
    });

    it('should have correct indexes for external paging with rows < pageSize', () => {
      fixture.componentRef.setInput('externalPaging', true);
      fixture.componentRef.setInput('rows', [{ num: 1 }, { num: 2 }, { num: 3 }, { num: 4 }]);
      fixture.componentRef.setInput('pageSize', 5);
      fixture.componentRef.setInput('offset', 1);
      fixture.componentRef.setInput('rowCount', 9);
      const expectedIndexes = { first: 0, last: 5 };
      expect(component.indexes()).toEqual(expectedIndexes);
    });

    it('should render ghost rows based rowCount', async () => {
      fixture.componentRef.setInput('trackByProp', 'num');
      fixture.componentRef.setInput('rows', [{ num: 1 }, { num: 2 }, { num: 3 }, { num: 4 }]);
      fixture.componentRef.setInput('columns', toInternalColumn([{ name: 'num', prop: 'num' }]));
      fixture.componentRef.setInput('externalPaging', true);
      fixture.componentRef.setInput('scrollbarV', true);
      fixture.componentRef.setInput('virtualization', true);
      fixture.componentRef.setInput('rowHeight', 50);
      fixture.componentRef.setInput('ghostLoadingIndicator', true);
      fixture.componentRef.setInput('bodyHeight', 200);
      fixture.componentRef.setInput('pageSize', 5);
      fixture.componentRef.setInput('rowCount', 10);
      fixture.componentRef.setInput('offset', 0);
      await fixture.whenStable();
      expect(component.indexes()).toEqual({ first: 0, last: 5 });
      fixture.debugElement
        .query(By.directive(ScrollerComponent))
        .triggerEventHandler('scroll', { scrollYPos: 250, scrollXPos: 0 });
      await fixture.whenStable();
      expect(component.indexes()).toEqual({ first: 5, last: 10 });
      expect(
        fixture.debugElement.queryAll(By.directive(DataTableGhostLoaderComponent))
      ).toHaveLength(5);
    });

    it('should pass auto height to ghost overlay when scrollbarV is false', async () => {
      fixture.componentRef.setInput('columns', toInternalColumn([{ name: 'num', prop: 'num' }]));
      fixture.componentRef.setInput('scrollbarV', false);
      fixture.componentRef.setInput('virtualization', false);
      fixture.componentRef.setInput('rowHeight', 50);
      fixture.componentRef.setInput('ghostLoadingIndicator', true);
      fixture.componentRef.setInput('pageSize', 5);
      fixture.componentRef.setInput('rowCount', 0);
      fixture.componentRef.setInput('rows', []);
      await fixture.whenStable();

      const overlay = fixture.debugElement.query(By.css('ghost-loader.ghost-overlay'));
      expect(overlay.componentInstance.ghostBodyHeight()).toBe('auto');
      expect(
        (overlay.nativeElement as HTMLElement).querySelector<HTMLElement>('.ghost-cell-container')!
          .style.height
      ).toBe('auto');
    });

    it('should pass pixel height to ghost overlay when scrollbarV is true', async () => {
      fixture.componentRef.setInput('columns', toInternalColumn([{ name: 'num', prop: 'num' }]));
      fixture.componentRef.setInput('scrollbarV', true);
      fixture.componentRef.setInput('virtualization', false);
      fixture.componentRef.setInput('rowHeight', 50);
      fixture.componentRef.setInput('ghostLoadingIndicator', true);
      fixture.componentRef.setInput('bodyHeight', 200);
      fixture.componentRef.setInput('pageSize', 5);
      fixture.componentRef.setInput('rowCount', 0);
      fixture.componentRef.setInput('rows', []);
      await fixture.whenStable();

      const overlay = fixture.debugElement.query(By.css('ghost-loader.ghost-overlay'));
      expect(overlay.componentInstance.ghostBodyHeight()).toBe('200px');
      expect(
        (overlay.nativeElement as HTMLElement).querySelector<HTMLElement>('.ghost-cell-container')!
          .style.height
      ).toBe('200px');
    });
  });

  describe('with disableCheck', () => {
    beforeEach(() => {
      fixture.componentRef.setInput(
        'columns',
        toInternalColumn([{ name: 'value', prop: 'value' }])
      );
      fixture.componentRef.setInput('disableRowCheck', (row: any) => row.disabled);
    });

    it('should disable rows', async () => {
      fixture.componentRef.setInput('rows', [
        { value: '1', disabled: false },
        { value: '2', disabled: true }
      ]);
      fixture.componentRef.setInput('rowCount', 2);
      fixture.componentRef.setInput('pageSize', 2);
      fixture.componentRef.setInput('offset', 0);
      await fixture.whenStable();
      let rows = fixture.debugElement.queryAll(By.directive(DataTableBodyRowComponent));
      expect(rows[0].classes['row-disabled']).toBeFalsy();
      expect(rows[1].classes['row-disabled']).toBe(true);
      fixture.componentRef.setInput('rows', [
        { value: '1', disabled: true },
        { value: '2', disabled: false }
      ]);
      await fixture.whenStable();
      rows = fixture.debugElement.queryAll(By.directive(DataTableBodyRowComponent));
      expect(rows[0].classes['row-disabled']).toBe(true);
      expect(rows[1].classes['row-disabled']).toBeFalsy();
    });

    it('should disable grouped rows', async () => {
      fixture.componentRef.setInput('groupedRows', [
        {
          key: 'g1',
          value: [
            { value: '1', disabled: false },
            { value: '2', disabled: true }
          ]
        }
      ]);
      fixture.componentRef.setInput('groupExpansionDefault', true);
      fixture.componentRef.setInput('rows', ['dummy']);
      fixture.componentRef.setInput('rowCount', 2);
      fixture.componentRef.setInput('pageSize', 2);
      fixture.componentRef.setInput('offset', 0);
      await fixture.whenStable();
      const rows = fixture.debugElement.queryAll(By.directive(DataTableBodyRowComponent));
      expect(rows[0].classes['row-disabled']).toBeFalsy();
      expect(rows[1].classes['row-disabled']).toBe(true);
    });
  });

  describe('with row grouping and row details', () => {
    it('should expand group and then expand row details within the group', async () => {
      const row1 = { value: '1', id: 1 };
      const row2 = { value: '2', id: 2 };
      const group = {
        key: 'g1',
        value: [row1, row2]
      };

      fixture.componentRef.setInput(
        'columns',
        toInternalColumn([{ name: 'value', prop: 'value' }])
      );
      fixture.componentRef.setInput('groupedRows', [group]);
      fixture.componentRef.setInput('groupExpansionDefault', false);
      fixture.componentRef.setInput('rows', ['dummy']);
      fixture.componentRef.setInput('rowCount', 2);
      fixture.componentRef.setInput('pageSize', 2);
      fixture.componentRef.setInput('offset', 0);
      fixture.componentRef.setInput('rowIdentity', (row: any) => row.id ?? row.key);

      await fixture.whenStable();

      // Initially, group should be collapsed
      expect(component.getGroupExpanded(group)).toBe(false);
      expect(component.rowExpansions()).toHaveLength(0);

      // Expand the group
      component.toggleGroupExpansion(group);
      await fixture.whenStable();

      expect(component.getGroupExpanded(group)).toBe(true);
      expect(component.groupExpansions()).toHaveLength(1);
      expect(component.groupExpansions()[0]).toBe(group);

      // Now expand row detail for the first row in the group
      component.toggleRowExpansion(row1);
      await fixture.whenStable();

      expect(component.getRowExpanded(row1)).toBe(true);
      expect(component.rowExpansions()).toHaveLength(1);
      expect(component.rowExpansions()[0]).toBe(row1);

      // Group should still be expanded
      expect(component.getGroupExpanded(group)).toBe(true);

      // Expand row detail for the second row as well
      component.toggleRowExpansion(row2);
      await fixture.whenStable();

      expect(component.getRowExpanded(row2)).toBe(true);
      expect(component.rowExpansions()).toHaveLength(2);
      expect(component.rowExpansions()).toContain(row1);
      expect(component.rowExpansions()).toContain(row2);

      // Collapse the first row detail
      component.toggleRowExpansion(row1);
      await fixture.whenStable();

      expect(component.getRowExpanded(row1)).toBe(false);
      expect(component.rowExpansions()).toHaveLength(1);
      expect(component.rowExpansions()[0]).toBe(row2);

      // Group should still be expanded
      expect(component.getGroupExpanded(group)).toBe(true);
    });
  });

  describe('selectRow', () => {
    const rows = [
      { id: 1, name: 'Ethel' },
      { id: 2, name: 'Claudine' },
      { id: 3, name: 'Beryl' },
      { id: 4, name: 'Wilder' },
      { id: 5, name: 'Georgina' }
    ];

    beforeEach(() => {
      fixture.componentRef.setInput('rows', rows);
      fixture.componentRef.setInput('rowCount', rows.length);
      fixture.componentRef.setInput('pageSize', rows.length);
      fixture.componentRef.setInput('offset', 0);
      fixture.componentRef.setInput('selectionType', 'multi');
      fixture.componentRef.setInput('selected', []);
    });

    it('should keep prior ctrl-selected rows when shift-clicking a range', () => {
      // Regression for https://github.com/swimlane/ngx-datatable/issues/582
      // 1. Click Georgina (idx 4)
      component.selectRow(new MouseEvent('click'), 4, rows[4]);
      expect(component.selected()).toEqual([rows[4]]);

      // 2. Ctrl-click Beryl (idx 2) - extends selection, becomes new anchor
      component.selectRow(new MouseEvent('click', { ctrlKey: true }), 2, rows[2]);
      expect(component.selected()).toEqual([rows[4], rows[2]]);

      // 3. Shift-click Ethel (idx 0) - range from last anchor (Beryl, idx 2) to Ethel (idx 0)
      component.selectRow(new MouseEvent('click', { shiftKey: true }), 0, rows[0]);

      const selected = component.selected();
      // Georgina must still be selected (the bug)
      expect(selected).toContain(rows[4]);
      // Range Beryl..Ethel must be selected
      expect(selected).toContain(rows[2]);
      expect(selected).toContain(rows[1]);
      expect(selected).toContain(rows[0]);
      // No duplicates (Beryl was already selected before shift-click)
      expect(selected.length).toBe(new Set(selected).size);
    });

    it('should not throw when shift is the very first click', () => {
      expect(() =>
        component.selectRow(new MouseEvent('click', { shiftKey: true }), 2, rows[2])
      ).not.toThrow();
      // First-ever shift-click without a prior anchor selects just the clicked row.
      expect(component.selected()).toEqual([rows[2]]);
    });
  });

  describe('rowDef virtualization index', () => {
    it('should pass absolute row index into custom rowDef rows after scroll', async () => {
      const rowDefHost = TestBed.createComponent(RowDefTemplateHost);
      rowDefHost.detectChanges();

      const rows = Array.from({ length: 20 }, (_, i) => ({ num: i }));
      fixture.componentRef.setInput('rowDefTemplate', rowDefHost.componentInstance.tpl());
      fixture.componentRef.setInput('rows', rows);
      fixture.componentRef.setInput('columns', toInternalColumn([{ name: 'num', prop: 'num' }]));
      fixture.componentRef.setInput('scrollbarV', true);
      fixture.componentRef.setInput('virtualization', true);
      fixture.componentRef.setInput('rowHeight', 50);
      fixture.componentRef.setInput('bodyHeight', 200);
      fixture.componentRef.setInput('pageSize', 5);
      fixture.componentRef.setInput('rowCount', rows.length);
      fixture.componentRef.setInput('offset', 0);
      await fixture.whenStable();

      fixture.debugElement
        .query(By.directive(ScrollerComponent))
        .triggerEventHandler('scroll', { scrollYPos: 250, scrollXPos: 0 });
      await fixture.whenStable();

      expect(component.indexes().first).toBe(5);

      const bodyRows = fixture.debugElement.queryAll(By.directive(DataTableBodyRowComponent));
      expect(bodyRows.length).toBeGreaterThan(0);
      // Same index is forwarded to onActivate → selectRow; viewport-local i=0 must be absolute 5.
      expect(bodyRows[0].componentInstance.rowIndex().index).toBe(5);
    });
  });
});
