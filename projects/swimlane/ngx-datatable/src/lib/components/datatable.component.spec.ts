import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { ColumnMode, SortPropDir } from '../types/public.types';
import { TableColumn } from '../types/table-column.type';
import { DataTableBodyCellComponent } from './body/body-cell.component';
import { DataTableBodyRowComponent } from './body/body-row.component';
import { DataTableColumnCellDirective } from './columns/column-cell.directive';
import { DataTableColumnHeaderDirective } from './columns/column-header.directive';
import { DataTableColumnDirective } from './columns/column.directive';
import { DatatableComponent } from './datatable.component';
import { DataTableHeaderCellComponent } from './header/header-cell.component';

describe('DatatableComponent', () => {
  let fixture: ComponentFixture<TestFixtureComponent>;
  let component: TestFixtureComponent;

  @Component({
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [DatatableComponent],
    template: `
      <ngx-datatable
        [columns]="columns()"
        [rows]="rows()"
        [sorts]="sorts()"
        [columnMode]="columnMode()"
      />
    `,
    host: {
      '[style.inline-size.px]': 'size()'
    }
  })
  class TestFixtureComponent {
    readonly columns = signal<TableColumn[]>([]);
    readonly rows = signal<Record<string, any>[]>([]);
    readonly sorts = signal<any[]>([]);
    readonly columnMode = signal<ColumnMode>('standard');
    readonly size = signal<number>(400);
  }

  beforeEach(() => {
    fixture = TestBed.createComponent(TestFixtureComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should sort date values', async () => {
    const initialRows = [
      { birthDate: new Date(1980, 11, 1) },
      { birthDate: new Date(1978, 8, 5) },
      { birthDate: new Date(1995, 4, 3) }
    ];

    const columns = [
      {
        prop: 'birthDate'
      }
    ];

    component.rows.set(initialRows);
    component.columns.set(columns);
    await fixture.whenStable();

    // sort by `birthDate` ascending
    sortBy({ column: 1 }, fixture);
    await fixture.whenStable();

    expect(textContent({ row: 1, column: 1 }, fixture)).toContain('1978');
    expect(textContent({ row: 2, column: 1 }, fixture)).toContain('1980');
    expect(textContent({ row: 3, column: 1 }, fixture)).toContain('1995');

    // sort by `birthDate` descending
    sortBy({ column: 1 }, fixture);
    await fixture.whenStable();

    expect(textContent({ row: 1, column: 1 }, fixture)).toContain('1995');
    expect(textContent({ row: 2, column: 1 }, fixture)).toContain('1980');
    expect(textContent({ row: 3, column: 1 }, fixture)).toContain('1978');
  });

  it('should sort number values', async () => {
    const initialRows = [{ id: 5 }, { id: 20 }, { id: 12 }];

    const columns = [
      {
        prop: 'id'
      }
    ];

    component.rows.set(initialRows);
    component.columns.set(columns);
    await fixture.whenStable();

    // sort by `id` ascending
    sortBy({ column: 1 }, fixture);
    await fixture.whenStable();

    expect(textContent({ row: 1, column: 1 }, fixture)).toContain('5');
    expect(textContent({ row: 2, column: 1 }, fixture)).toContain('12');
    expect(textContent({ row: 3, column: 1 }, fixture)).toContain('20');

    // sort by `id` descending
    sortBy({ column: 1 }, fixture);
    await fixture.whenStable();

    expect(textContent({ row: 1, column: 1 }, fixture)).toContain('20');
    expect(textContent({ row: 2, column: 1 }, fixture)).toContain('12');
    expect(textContent({ row: 3, column: 1 }, fixture)).toContain('5');
  });

  it('should sort string values', async () => {
    const initialRows = [
      { product: 'Computers' },
      { product: 'Bikes' },
      { product: 'Smartphones' }
    ];

    const columns = [
      {
        prop: 'product'
      }
    ];

    component.rows.set(initialRows);
    component.columns.set(columns);
    await fixture.whenStable();

    // sort by `product` ascending
    sortBy({ column: 1 }, fixture);
    await fixture.whenStable();

    expect(textContent({ row: 1, column: 1 }, fixture)).toContain('Bikes');
    expect(textContent({ row: 2, column: 1 }, fixture)).toContain('Computers');
    expect(textContent({ row: 3, column: 1 }, fixture)).toContain('Smartphones');

    // sort by `product` descending
    sortBy({ column: 1 }, fixture);
    await fixture.whenStable();

    expect(textContent({ row: 1, column: 1 }, fixture)).toContain('Smartphones');
    expect(textContent({ row: 2, column: 1 }, fixture)).toContain('Computers');
    expect(textContent({ row: 3, column: 1 }, fixture)).toContain('Bikes');
  });

  it('should sort with a custom comparator', async () => {
    const initialRows = [{ product: 'Smartphones' }, { product: 'Cars' }, { product: 'Bikes' }];

    const columns = [
      {
        prop: 'product',
        comparator: (productA: string, productB: string) => productA.length - productB.length
      }
    ];

    component.rows.set(initialRows);
    component.columns.set(columns);
    await fixture.whenStable();

    // sort by `product` ascending
    sortBy({ column: 1 }, fixture);
    await fixture.whenStable();

    expect(textContent({ row: 1, column: 1 }, fixture)).toContain('Cars');
    expect(textContent({ row: 2, column: 1 }, fixture)).toContain('Bikes');
    expect(textContent({ row: 3, column: 1 }, fixture)).toContain('Smartphones');

    // sort by `product` descending
    sortBy({ column: 1 }, fixture);
    await fixture.whenStable();

    expect(textContent({ row: 1, column: 1 }, fixture)).toContain('Smartphones');
    expect(textContent({ row: 2, column: 1 }, fixture)).toContain('Bikes');
    expect(textContent({ row: 3, column: 1 }, fixture)).toContain('Cars');
  });

  it('should sort using a stable sorting algorithm', async () => {
    const initialRows = [
      { name: 'sed', state: 'CA' },
      { name: 'dolor', state: 'NY' },
      { name: 'ipsum', state: 'NY' },
      { name: 'foo', state: 'CA' },
      { name: 'bar', state: 'CA' },
      { name: 'cat', state: 'CA' },
      { name: 'sit', state: 'CA' },
      { name: 'man', state: 'CA' },
      { name: 'lorem', state: 'NY' },
      { name: 'amet', state: 'NY' },
      { name: 'maecennas', state: 'NY' }
    ];

    /**
     * assume the following sort operations take place on `initialRows`:
     * 1) initialRows.sort(byLengthOfNameProperty) (Ascending)
     * 2) initialRows.sort(byState)                (Descending)
     *
     * in browsers that do not natively implement stable sort (such as Chrome),
     * the result could be:
     *
     *  [
     *    { name: 'maecennas',  state: 'NY' },
     *    { name: 'amet',       state: 'NY' },
     *    { name: 'dolor',      state: 'NY' },
     *    { name: 'ipsum',      state: 'NY' },
     *    { name: 'lorem',      state: 'NY' },
     *    { name: 'sed',        state: 'CA' },
     *    { name: 'cat',        state: 'CA' },
     *    { name: 'man',        state: 'CA' },
     *    { name: 'foo',        state: 'CA' },
     *    { name: 'bar',        state: 'CA' },
     *    { name: 'sit',        state: 'CA' }
     *  ]
     *
     * in browsers that natively implement stable sort the result is guaranteed
     * to be:
     *
     *  [
     *    { name: 'amet',       state: 'NY' },
     *    { name: 'dolor',      state: 'NY' },
     *    { name: 'ipsum',      state: 'NY' },
     *    { name: 'lorem',      state: 'NY' },
     *    { name: 'maecennas',  state: 'NY' },
     *    { name: 'sed',        state: 'CA' },
     *    { name: 'foo',        state: 'CA' },
     *    { name: 'bar',        state: 'CA' },
     *    { name: 'cat',        state: 'CA' },
     *    { name: 'sit',        state: 'CA' },
     *    { name: 'man',        state: 'CA' }
     *  ]
     */

    const columns = [
      {
        prop: 'name',
        comparator: (nameA: string, nameB: string) => nameA.length - nameB.length
      },
      {
        prop: 'state'
      }
    ];

    component.rows.set(initialRows);
    component.columns.set(columns);
    await fixture.whenStable();

    // sort by `name` ascending
    sortBy({ column: 1 }, fixture);
    await fixture.whenStable();

    // sort by `state` descending
    sortBy({ column: 2 }, fixture);
    await fixture.whenStable();
    sortBy({ column: 2 }, fixture);
    await fixture.whenStable();

    expect(textContent({ row: 1, column: 1 }, fixture)).toContain('dolor');
    expect(textContent({ row: 2, column: 1 }, fixture)).toContain('ipsum');
    expect(textContent({ row: 3, column: 1 }, fixture)).toContain('lorem');
    expect(textContent({ row: 4, column: 1 }, fixture)).toContain('amet');
    expect(textContent({ row: 5, column: 1 }, fixture)).toContain('maecennas');
    expect(textContent({ row: 6, column: 1 }, fixture)).toContain('sed');
    expect(textContent({ row: 7, column: 1 }, fixture)).toContain('foo');
    expect(textContent({ row: 8, column: 1 }, fixture)).toContain('bar');
    expect(textContent({ row: 9, column: 1 }, fixture)).toContain('cat');
    expect(textContent({ row: 10, column: 1 }, fixture)).toContain('sit');
    expect(textContent({ row: 11, column: 1 }, fixture)).toContain('man');
  });

  it('should sort correctly after push events', async () => {
    const initialRows = [
      { name: 'sed', state: 'CA' },
      { name: 'dolor', state: 'NY' },
      { name: 'ipsum', state: 'NY' },
      { name: 'foo', state: 'CA' },
      { name: 'bar', state: 'CA' },
      { name: 'cat', state: 'CA' },
      { name: 'sit', state: 'CA' },
      { name: 'man', state: 'CA' },
      { name: 'lorem', state: 'NY' },
      { name: 'amet', state: 'NY' },
      { name: 'maecennas', state: 'NY' }
    ];
    const additionalRows = [...initialRows];

    const columns = [
      {
        prop: 'name',
        comparator: (nameA: string, nameB: string) => nameA.length - nameB.length
      },
      {
        prop: 'state'
      }
    ];

    component.rows.set(initialRows);
    component.columns.set(columns);
    await fixture.whenStable();

    // sort by `state` descending
    sortBy({ column: 2 }, fixture);
    await fixture.whenStable();
    sortBy({ column: 2 }, fixture);
    await fixture.whenStable();

    // sort by `name` ascending
    sortBy({ column: 1 }, fixture);
    await fixture.whenStable();

    // mimic new `rows` data pushed to component
    component.rows.set(additionalRows);

    // sort by `state` descending
    sortBy({ column: 2 }, fixture);
    await fixture.whenStable();
    sortBy({ column: 2 }, fixture);
    await fixture.whenStable();

    expect(textContent({ row: 1, column: 1 }, fixture)).toContain('dolor');
    expect(textContent({ row: 2, column: 1 }, fixture)).toContain('ipsum');
    expect(textContent({ row: 3, column: 1 }, fixture)).toContain('lorem');
    expect(textContent({ row: 4, column: 1 }, fixture)).toContain('amet');
    expect(textContent({ row: 5, column: 1 }, fixture)).toContain('maecennas');
    expect(textContent({ row: 6, column: 1 }, fixture)).toContain('sed');
    expect(textContent({ row: 7, column: 1 }, fixture)).toContain('foo');
    expect(textContent({ row: 8, column: 1 }, fixture)).toContain('bar');
    expect(textContent({ row: 9, column: 1 }, fixture)).toContain('cat');
    expect(textContent({ row: 10, column: 1 }, fixture)).toContain('sit');
    expect(textContent({ row: 11, column: 1 }, fixture)).toContain('man');
  });

  it('should set offset to 0 when sorting by a column', async () => {
    const initialRows = [{ id: 1 }, { id: 2 }, { id: 3 }];

    const columns = [
      {
        prop: 'id'
      }
    ];

    component.rows.set(initialRows);
    component.columns.set(columns);
    await fixture.whenStable();

    const datatableComponent: DatatableComponent = fixture.debugElement.query(
      By.directive(DatatableComponent)
    ).componentInstance;
    datatableComponent.offset.set(1);

    // sort by `id` descending
    sortBy({ column: 1 }, fixture);
    await fixture.whenStable();
    sortBy({ column: 1 }, fixture);
    await fixture.whenStable();

    expect(datatableComponent.offset()).toBe(0);
  });

  it('should support array data', async () => {
    const initialRows = [['Hello', 123]];

    const columns = [{ prop: 0 }, { prop: 1 }];

    // previously, an exception was thrown from column-helper.ts setColumnDefaults()
    component.rows.set(initialRows);
    component.columns.set(columns);
    await fixture.whenStable();

    expect(textContent({ row: 1, column: 1 }, fixture)).toContain('Hello');
    expect(textContent({ row: 1, column: 2 }, fixture)).toContain('123');
  });

  it('should keep custom column properties', async () => {
    const initialRows = [{ id: 1 }, { id: 2 }];

    const columns: (TableColumn & { customProp?: string })[] = [
      {
        prop: 'id',
        customProp: 'myCustomValue'
      }
    ];

    component.rows.set(initialRows);
    component.columns.set(columns);
    await fixture.whenStable();

    const headerCell: any = fixture.debugElement.query(
      By.directive(DataTableHeaderCellComponent)
    ).componentInstance;
    expect(headerCell.cellContext().column.customProp).toBe('myCustomValue');

    const bodyCell: any = fixture.debugElement.query(
      By.directive(DataTableBodyCellComponent)
    ).componentInstance;
    expect(bodyCell.publicColumn().customProp).toBe('myCustomValue');
  });

  it('should maintain proportional column sizes on window resize after column resize', async () => {
    component.columns.set([
      { prop: 'A', width: 100 },
      { prop: 'B', width: 100 },
      { prop: 'C', width: 100 },
      { prop: 'D', width: 100 }
    ]);
    component.columnMode.set('force');
    await fixture.whenStable();
    const datatable = fixture.debugElement.query(By.directive(DatatableComponent))
      .componentInstance as DatatableComponent;
    const headerCells = fixture.debugElement.queryAll(By.directive(DataTableHeaderCellComponent));
    const cellSizes = () => headerCells.map(cell => cell.nativeElement.clientWidth);
    // The ResizeObserver measures the host asynchronously; wait for it before
    // resizing, since the resize handler distributes using the measured width.
    await expect.poll(() => datatable._innerWidth()).toBe(400);

    headerCells[1].triggerEventHandler('resize', {
      width: 150,
      column: headerCells[1].componentInstance.column()
    });
    await fixture.whenStable();
    expect(cellSizes()).toEqual([100, 150, 75, 75]);

    component.size.set(300);
    await expect.poll(cellSizes).toEqual([75, 125, 50, 50]);
  });

  it('should distribute initial column widths by flexGrow in flex mode', async () => {
    component.columns.set([
      { prop: 'A', width: 100, flexGrow: 1 },
      { prop: 'B', width: 100, flexGrow: 2 },
      { prop: 'C', width: 100, flexGrow: 1 }
    ]);
    component.columnMode.set('flex');
    await fixture.whenStable();
    const headerCells = fixture.debugElement.queryAll(By.directive(DataTableHeaderCellComponent));
    const cellSizes = () => headerCells.map(cell => cell.nativeElement.clientWidth);

    // 400px split across flexGrow [1, 2, 1] => 100 / 200 / 100
    await expect.poll(cellSizes).toEqual([100, 200, 100]);
  });

  it('should redistribute remaining width across the other flex columns after a column resize', async () => {
    component.columns.set([
      { prop: 'A', width: 100, flexGrow: 1 },
      { prop: 'B', width: 100, flexGrow: 2 },
      { prop: 'C', width: 100, flexGrow: 1 }
    ]);
    component.columnMode.set('flex');
    await fixture.whenStable();
    const headerCells = fixture.debugElement.queryAll(By.directive(DataTableHeaderCellComponent));
    const cellSizes = () => headerCells.map(cell => cell.nativeElement.clientWidth);

    await expect.poll(cellSizes).toEqual([100, 200, 100]);

    // Resize the second column to 160. The resized column is pinned to its new
    // width and the remaining 240px is split across A/C by flexGrow (1:1).
    headerCells[1].triggerEventHandler('resize', {
      width: 160,
      column: headerCells[1].componentInstance.column()
    });
    await fixture.whenStable();
    expect(cellSizes()).toEqual([120, 160, 120]);
  });

  it('should keep a manually resized column fixed while rescaling the rest on window resize in flex mode', async () => {
    component.columns.set([
      { prop: 'A', width: 100, flexGrow: 1 },
      { prop: 'B', width: 100, flexGrow: 2 },
      { prop: 'C', width: 100, flexGrow: 1 }
    ]);
    component.columnMode.set('flex');
    await fixture.whenStable();
    const headerCells = fixture.debugElement.queryAll(By.directive(DataTableHeaderCellComponent));
    const cellSizes = () => headerCells.map(cell => cell.nativeElement.clientWidth);

    headerCells[1].triggerEventHandler('resize', {
      width: 160,
      column: headerCells[1].componentInstance.column()
    });
    await expect.poll(cellSizes).toEqual([120, 160, 120]);

    // Shrink the table to 280px. Unlike force mode, the manually resized
    // column stays at 160px and only the flex columns rescale: the remaining
    // 120px is split across A/C by flexGrow (1:1).
    component.size.set(280);
    await expect.poll(cellSizes).toEqual([60, 160, 60]);
  });
});

describe('DatatableComponent with Tree', () => {
  @Component({
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [DatatableComponent],
    template: `
      <ngx-datatable
        [treeFromRelation]="treeFromRelation()"
        [treeToRelation]="treeToRelation()"
        [columns]="columns()"
        [rows]="rows()"
        (treeAction)="onTreeAction($event)"
      />
    `
  })
  class TestFixtureWithTreeComponent {
    readonly columns = signal<TableColumn[]>([]);
    readonly rows = signal<Record<string, any>[]>([]);
    readonly treeFromRelation = signal('manager');
    readonly treeToRelation = signal('name');

    onTreeAction(event: { row: Record<string, any> }) {
      const row = event.row;
      if (row.treeStatus === 'collapsed') {
        row.treeStatus = 'expanded';
      } else {
        row.treeStatus = 'collapsed';
      }
    }
  }

  let fixture: ComponentFixture<TestFixtureWithTreeComponent>;
  let component: TestFixtureWithTreeComponent;

  beforeEach(() => {
    fixture = TestBed.createComponent(TestFixtureWithTreeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should expand and collapse tree rows on user click', async () => {
    const treeFromRelation = 'manager' as const;
    const treeToRelation = 'name' as const;
    const initialRows = [
      { [treeToRelation]: 'Boss', [treeFromRelation]: null, treeStatus: 'collapsed' },
      { [treeToRelation]: 'Alice', [treeFromRelation]: 'Boss' },
      { [treeToRelation]: 'Bob', [treeFromRelation]: 'Boss' },
      { [treeToRelation]: 'Lead', [treeFromRelation]: null, treeStatus: 'collapsed' },
      { [treeToRelation]: 'Evan', [treeFromRelation]: 'Lead' }
    ];
    const columns = [{ prop: 'name', name: 'Name', isTreeColumn: true }];

    component.treeFromRelation.set(treeFromRelation);
    component.treeToRelation.set(treeToRelation);
    component.rows.set(initialRows);
    component.columns.set(columns);
    await fixture.whenStable();

    expect(bodyRowCount(fixture)).toBe(2);
    expect(textContent({ row: 1, column: 1 }, fixture)).toContain('Boss');
    expect(textContent({ row: 2, column: 1 }, fixture)).toContain('Lead');

    toggleTreeRow(1, fixture);
    await fixture.whenStable();

    expect(bodyRowCount(fixture)).toBe(4);
    expect(textContent({ row: 2, column: 1 }, fixture)).toContain('Alice');
    expect(textContent({ row: 3, column: 1 }, fixture)).toContain('Bob');

    toggleTreeRow(1, fixture);
    await fixture.whenStable();

    expect(bodyRowCount(fixture)).toBe(2);
    expect(textContent({ row: 2, column: 1 }, fixture)).toContain('Lead');
  });
});

describe('DatatableComponent With Custom Templates', () => {
  @Component({
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [
      DatatableComponent,
      DataTableColumnDirective,
      DataTableColumnCellDirective,
      DataTableColumnHeaderDirective
    ],
    template: `
      <ngx-datatable [rows]="rows()" [sorts]="sorts()">
        <ngx-datatable-column name="Id" prop="id">
          <ng-template let-column="column" ngx-datatable-header-template>
            {{ column.name }}
          </ng-template>
          <ng-template let-row="row" ngx-datatable-cell-template>
            {{ row.id }}
          </ng-template>
        </ngx-datatable-column>
        <ngx-datatable-column [prop]="columnTwoProp()">
          <ng-template let-column="column" ngx-datatable-header-template>
            {{ column.name }}
          </ng-template>
          <ng-template let-row="row" let-column="column" ngx-datatable-cell-template>
            {{ row[column.prop!] }}
          </ng-template>
        </ngx-datatable-column>
      </ngx-datatable>
    `
  })
  class TestFixtureWithCustomTemplatesComponent {
    readonly rows = signal<Record<string, any>[]>([]);
    readonly sorts = signal<SortPropDir[]>([]);
    readonly columnTwoProp = signal<string | undefined>(undefined);
  }

  let fixture: ComponentFixture<TestFixtureWithCustomTemplatesComponent>;
  let component: TestFixtureWithCustomTemplatesComponent;

  beforeEach(() => {
    fixture = TestBed.createComponent(TestFixtureWithCustomTemplatesComponent);
    fixture.detectChanges();
    component = fixture.componentRef.instance;
  });

  it('should sort when the table is initially rendered if `sorts` are provided', async () => {
    component.rows.set([{ id: 5 }, { id: 20 }, { id: 12 }]);
    component.sorts.set([
      {
        prop: 'id',
        dir: 'asc' as const
      }
    ]);
    await fixture.whenStable();

    expect(textContent({ row: 1, column: 1 }, fixture)).toContain('5');
    expect(textContent({ row: 2, column: 1 }, fixture)).toContain('12');
    expect(textContent({ row: 3, column: 1 }, fixture)).toContain('20');
  });

  it('should reflect changes to input bindings of `ngx-datatable-column`', async () => {
    /**
     * initially display `user` column as the second column in the table
     */
    component.rows.set([
      { id: 5, user: 'Sam', age: 35 },
      { id: 20, user: 'Bob', age: 50 },
      { id: 12, user: 'Joe', age: 60 }
    ]);
    component.columnTwoProp.set('user');
    await fixture.whenStable();

    expect(textContent({ row: 1, column: 2 }, fixture)).toContain('Sam');
    expect(textContent({ row: 2, column: 2 }, fixture)).toContain('Bob');
    expect(textContent({ row: 3, column: 2 }, fixture)).toContain('Joe');

    /**
     * switch to displaying `age` column as the second column in the table
     */
    component.columnTwoProp.set('age');
    await fixture.whenStable();

    expect(textContent({ row: 1, column: 2 }, fixture)).toContain('35');
    expect(textContent({ row: 2, column: 2 }, fixture)).toContain('50');
    expect(textContent({ row: 3, column: 2 }, fixture)).toContain('60');
  });
});

describe('DatatableComponent With Ghost Loading', () => {
  @Component({
    imports: [DatatableComponent],
    template: `
      <ngx-datatable
        columnMode="force"
        [rows]="rows()"
        [columns]="columns()"
        [scrollbarV]="scrollbarV()"
        [ghostLoadingIndicator]="ghostLoadingIndicator()"
        [rowHeight]="rowHeight()"
        [headerHeight]="headerHeight()"
      />
    `,
    host: {
      '[style.inline-size.px]': 'size()',
      '[style.block-size.px]': 'height()'
    }
  })
  class TestFixtureWithGhostLoadingComponent {
    readonly columns = signal<TableColumn[]>([{ prop: 'name' }]);
    readonly rows = signal<Record<string, any>[]>([]);
    readonly scrollbarV = signal(true);
    readonly ghostLoadingIndicator = signal(false);
    readonly rowHeight = signal(50);
    readonly headerHeight = signal(50);
    readonly size = signal(400);
    readonly height = signal(600);
  }

  let fixture: ComponentFixture<TestFixtureWithGhostLoadingComponent>;
  let component: TestFixtureWithGhostLoadingComponent;
  let datatable: DatatableComponent;

  beforeEach(() => {
    fixture = TestBed.createComponent(TestFixtureWithGhostLoadingComponent);
    component = fixture.componentInstance;
    datatable = fixture.debugElement.query(By.directive(DatatableComponent)).componentInstance;
  });

  it('should push enough undefined rows to fill pageSize when ghost loading with no data', async () => {
    component.ghostLoadingIndicator.set(true);
    component.scrollbarV.set(true);
    component.rows.set([]);
    await fixture.whenStable();

    const internalRows = datatable._internalRows();
    const pageSize = datatable.pageSize();
    const undefinedCount = internalRows.filter(r => r === undefined).length;

    expect(undefinedCount).toBe(Math.max(pageSize, 1));
  });

  it('should push only one undefined row when data already fills the viewport', async () => {
    const rows = Array.from({ length: 20 }, (_, i) => ({ name: `Row ${i}` }));
    component.rows.set(rows);
    await fixture.whenStable();

    component.ghostLoadingIndicator.set(true);
    await fixture.whenStable();

    const internalRows = datatable._internalRows();
    const undefinedCount = internalRows.filter(r => r === undefined).length;

    expect(undefinedCount).toBe(1);
    expect(internalRows.length).toBe(rows.length + 1);
  });

  it('should push enough undefined rows to fill remaining viewport when partial data is loaded', async () => {
    component.ghostLoadingIndicator.set(true);
    component.scrollbarV.set(true);
    await fixture.whenStable();

    const pageSize = datatable.pageSize();
    const partialRows = Array.from({ length: 3 }, (_, i) => ({ name: `Row ${i}` }));
    component.rows.set(partialRows);
    await fixture.whenStable();

    const internalRows = datatable._internalRows();
    const undefinedCount = internalRows.filter(r => r === undefined).length;

    expect(undefinedCount).toBe(Math.max(pageSize - partialRows.length, 1));
    expect(internalRows.length).toBe(partialRows.length + undefinedCount);
  });

  it('should not add undefined rows when ghostLoadingIndicator is false', async () => {
    component.ghostLoadingIndicator.set(false);
    await fixture.whenStable();

    const internalRows = datatable._internalRows();
    const undefinedCount = internalRows.filter(r => r === undefined).length;

    expect(undefinedCount).toBe(0);
  });

  it('should not add undefined rows when scrollbarV is false', async () => {
    component.ghostLoadingIndicator.set(true);
    component.scrollbarV.set(false);
    await fixture.whenStable();

    const internalRows = datatable._internalRows();
    const undefinedCount = internalRows.filter(r => r === undefined).length;

    expect(undefinedCount).toBe(0);
  });
});

describe('DatatableComponent in RTL', () => {
  @Component({
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [DatatableComponent, DataTableColumnDirective],
    template: `
      <ngx-datatable [rows]="rows()" [scrollbarH]="true">
        <ngx-datatable-column name="Name" [width]="150" [frozenLeft]="true" />
        <ngx-datatable-column name="Gender" [width]="300" />
        <ngx-datatable-column name="Age" [width]="300" />
        <ngx-datatable-column name="State" [width]="150" [frozenRight]="true" />
      </ngx-datatable>
    `,
    host: {
      'dir': 'rtl',
      '[style.display]': '"block"',
      '[style.inline-size.px]': '500'
    }
  })
  class TestFixtureRtlComponent {
    readonly rows = signal([{ name: 'Ramsey', gender: 'male', age: 52, state: 'Ohio' }]);
  }

  it('should keep frozen columns at the edges while scrolling horizontally', async () => {
    const fixture = TestBed.createComponent(TestFixtureRtlComponent);
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const grid = element.querySelector<HTMLElement>('.datatable-grid')!;
    const { left: gridLeft, right: gridRight } = grid.getBoundingClientRect();
    expect(grid.scrollWidth).toBeGreaterThan(grid.clientWidth);

    for (const scrollLeft of [0, -200]) {
      grid.scrollLeft = scrollLeft;

      const startGroups = element.querySelectorAll('.datatable-row-left');
      const endGroups = element.querySelectorAll('.datatable-row-right');
      expect(startGroups.length).toBe(2);
      expect(endGroups.length).toBe(2);
      startGroups.forEach(group =>
        expect(group.getBoundingClientRect().right).toBeCloseTo(gridRight, 0)
      );
      endGroups.forEach(group =>
        expect(group.getBoundingClientRect().left).toBeCloseTo(gridLeft, 0)
      );
    }
  });
});

describe('DatatableComponent With Frozen columns', () => {
  @Component({
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [DatatableComponent, DataTableColumnDirective],
    template: `
      <ngx-datatable [rows]="rows()">
        <ngx-datatable-column name="Name" [width]="300" [frozenLeft]="true" />
        <ngx-datatable-column name="Gender" />
        <ngx-datatable-column name="Age" />
        <ngx-datatable-column name="City" prop="address.city" [width]="150" />
        <ngx-datatable-column
          name="State"
          prop="address.state"
          [width]="300"
          [frozenRight]="true"
        />
      </ngx-datatable>
    `
  })
  class TestFixtureWithFrozenColumnsComponent {
    readonly rows = signal([
      {
        'id': 0,
        'name': 'Ramsey Cummings',
        'gender': 'male',
        'age': 52,
        'address': {
          'state': 'South Carolina',
          'city': 'Glendale'
        }
      },
      {
        'id': 1,
        'name': 'Stefanie Huff',
        'gender': 'female',
        'age': 70,
        'address': {
          'state': 'Arizona',
          'city': 'Beaverdale'
        }
      }
    ]);
  }

  let fixture: ComponentFixture<TestFixtureWithFrozenColumnsComponent>;

  beforeEach(async () => {
    fixture = TestBed.createComponent(TestFixtureWithFrozenColumnsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should not allow frozen left column to be moved to non frozen groups', async () => {
    const datatableComponent = fixture.debugElement.query(
      By.directive(DatatableComponent)
    ).componentInstance;

    const column = datatableComponent.columnTemplates()[0];
    vi.spyOn(datatableComponent.reorder, 'emit');

    // Try to move 'Name' (frozenLeft) to index 2
    datatableComponent.onColumnReorder({ prevValue: 0, newValue: 2, column });
    await fixture.whenStable();
    expect(datatableComponent.reorder.emit).not.toHaveBeenCalled();
  });

  it('should not allow frozen right column to be moved to non frozen groups', async () => {
    const datatableComponent = fixture.debugElement.query(
      By.directive(DatatableComponent)
    ).componentInstance;

    const column = datatableComponent.columnTemplates()[4];
    vi.spyOn(datatableComponent.reorder, 'emit');

    // Try to move 'State' (frozenRight) to index 0 (should not move out of frozenRight group)
    datatableComponent.onColumnReorder({ prevValue: 4, newValue: 0, column });
    await fixture.whenStable();
    expect(datatableComponent.reorder.emit).not.toHaveBeenCalled();
  });

  it('should not allow moving non-frozen columns into frozenLeft or frozenRight groups', async () => {
    const datatableComponent = fixture.debugElement.query(By.directive(DatatableComponent))
      .componentInstance as DatatableComponent;

    const genderColumn = datatableComponent.columnTemplates()[1];
    const cityColumn = datatableComponent.columnTemplates()[3];
    vi.spyOn(datatableComponent.reorder, 'emit');

    // Try to move 'Gender' (non-frozen) to index 0 (frozenLeft group)
    datatableComponent.onColumnReorder({
      prevValue: 1,
      newValue: 0,
      column: genderColumn.column() as any
    });
    await fixture.whenStable();
    expect(datatableComponent.reorder.emit).not.toHaveBeenCalled();

    // Try to move 'City' (non-frozen) to index 4 (frozenRight group)
    datatableComponent.onColumnReorder({
      prevValue: 3,
      newValue: 4,
      column: cityColumn.column() as any
    });
    await fixture.whenStable();
    expect(datatableComponent.reorder.emit).not.toHaveBeenCalled();
  });
});
/**
 * mimics the act of a user clicking a column to sort it
 */
const sortBy = (
  {
    column
  }: {
    column: number;
  },
  fixture: ComponentFixture<unknown>
) => {
  const columnIndex = column - 1;
  const headerCellDe = fixture.debugElement.queryAll(By.css('datatable-header-cell'))[columnIndex];
  const de = headerCellDe.query(By.css('span:last-child'));
  de.triggerEventHandler('click', null);
};

/**
 * test helper function to return text content of a cell within the
 * body of the ngx-datatable component
 */
const textContent = (
  {
    row,
    column
  }: {
    row: number;
    column: number;
  },
  fixture: ComponentFixture<unknown>
) => {
  const [rowIndex, columnIndex] = [row - 1, column - 1];
  const bodyRowDe = fixture.debugElement.queryAll(By.directive(DataTableBodyRowComponent))[
    rowIndex
  ];
  const bodyCellDe = bodyRowDe.queryAll(By.directive(DataTableBodyCellComponent))[columnIndex];

  return bodyCellDe.nativeElement.textContent;
};

const bodyRowCount = (fixture: ComponentFixture<unknown>) =>
  fixture.debugElement.queryAll(By.directive(DataTableBodyRowComponent)).length;

const toggleTreeRow = (row: number, fixture: ComponentFixture<unknown>) => {
  const rowIndex = row - 1;
  const bodyRow = fixture.debugElement.queryAll(By.directive(DataTableBodyRowComponent))[rowIndex];
  const treeButton = bodyRow.query(By.css('.datatable-tree-button'));
  treeButton.triggerEventHandler('click', null);
};
