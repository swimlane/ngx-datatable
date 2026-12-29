import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import {
  ChangeDetectionStrategy,
  Component,
  ComponentRef,
  computed,
  signal,
  TemplateRef,
  viewChild
} from '@angular/core';
import { ComponentFixture, ComponentFixtureAutoDetect, TestBed } from '@angular/core/testing';

import { toInternalColumn } from '../../utils/column-helper';
import { numericIndexGetter } from '../../utils/column-prop-getters';
import { DataTableBodyCellComponent } from './body-cell.component';
import { BodyCellHarness } from './testing/body-cell.harness';

@Component({
  selector: 'mock-cell-template',
  imports: [DataTableBodyCellComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<ng-template #template let-row="row">Custom Cell Template {{ row.id }} </ng-template>
    <datatable-body-cell
      ariaRowCheckboxMessage="checkbox message"
      [row]="row()"
      [column]="column()"
      [cssClasses]="{
        treeStatusLoading: 'icon datatable-icon-loading',
        treeStatusExpanded: 'icon datatable-icon-down',
        treeStatusCollapsed: 'icon datatable-icon-up'
      }"
    /> `
})
class MockCellTemplateComponent {
  readonly row = signal({ id: 1 });
  readonly column = computed(
    () => toInternalColumn([{ prop: 'id', cellTemplate: this.template() }])[0]
  );
  readonly template = viewChild('template', { read: TemplateRef<any> });
}

describe('DataTableBodyCellComponent', () => {
  let fixture: ComponentFixture<DataTableBodyCellComponent>;
  let component: ComponentRef<DataTableBodyCellComponent>;
  let harness: BodyCellHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [{ provide: ComponentFixtureAutoDetect, useValue: false }]
    });
    fixture = TestBed.createComponent(DataTableBodyCellComponent);
    component = fixture.componentRef;
    component.setInput('row', ['Hello']);
    component.setInput('column', { width: signal(0) });
    component.setInput('ariaRowCheckboxMessage', 'checkbox message');
    component.setInput('cssClasses', {
      treeStatusLoading: 'icon datatable-icon-loading',
      treeStatusExpanded: 'icon datatable-icon-down',
      treeStatusCollapsed: 'icon datatable-icon-up'
    });
    fixture.autoDetectChanges();
    harness = await TestbedHarnessEnvironment.harnessForFixture(fixture, BodyCellHarness);
  });

  it('should get value from zero-index prop', async () => {
    const columns = toInternalColumn([{ name: 'First Column', prop: 0 }]);
    expect(columns[0].$$valueGetter).toBe(numericIndexGetter);

    component.setInput('column', columns[0]);

    const cellText = await harness.getBodyCellText();
    expect(cellText).toEqual('Hello');
  });

  describe('checkboxable', () => {
    beforeEach(() => {
      component.setInput('row', { id: 1 });
      const columns = toInternalColumn([{ name: 'Checkbox', prop: 'id', checkboxable: true }]);
      component.setInput('column', columns[0]);
    });

    it('should rendder checkbox', async () => {
      expect(await harness.hasCheckbox()).toBe(true);
    });

    it('should emit activate event on checkbox click', async () => {
      expect(await harness.hasCheckbox()).not.toBeNull();

      const activateEventSpy = vi.spyOn(component.instance.activate, 'emit');

      await harness.toggleCheckbox();
      expect(activateEventSpy).toHaveBeenCalled();
    });

    it('should not emit activate event on checkbox click when disabled', async () => {
      component.setInput('disabled', true);
      expect(await harness.hasCheckbox()).toBe(true);

      const activateEventSpy = vi.spyOn(component.instance.activate, 'emit');

      await harness.toggleCheckbox();
      expect(activateEventSpy).not.toHaveBeenCalled();
    });
  });

  describe('treeToggle', () => {
    beforeEach(() => {
      component.setInput('row', { id: 1 });
      const columns = toInternalColumn([{ name: 'Tree', prop: 'id', isTreeColumn: true }]);
      component.setInput('column', columns[0]);
    });

    it('should render tree toggle button when isTreeColumn is true', async () => {
      const button = await harness.hasTreeToggleButton();
      expect(button).toBe(true);
    });

    it('should be collapsed by default', async () => {
      const isCollapsed = await harness.getTreeToggleButtonStatus();
      expect(isCollapsed).toBe('collapsed');
    });

    it('should emit treeAction event on button click', async () => {
      const button = await harness.hasTreeToggleButton();
      expect(button).toBe(true);

      const treeActionSpy = vi.spyOn(component.instance.treeAction, 'emit');

      await harness.clickTreeToggleButton();
      expect(treeActionSpy).toHaveBeenCalledWith({ id: 1 });
    });
  });

  describe('tree indentation', () => {
    const getIndentation = (direction: 'ltr' | 'rtl'): { left: string; right: string } => {
      const label = fixture.nativeElement.querySelector('.datatable-body-cell-label');
      fixture.nativeElement.dir = direction;
      const { marginLeft, marginRight } = getComputedStyle(label);
      return { left: marginLeft, right: marginRight };
    };

    beforeEach(async () => {
      component.setInput('row', { id: 1, level: 2 });
      const columns = toInternalColumn([
        { name: 'Tree', prop: 'id', isTreeColumn: true, treeLevelIndent: 10 }
      ]);
      component.setInput('column', columns[0]);
      await fixture.whenStable();
    });

    it('should indent from the left in LTR', () => {
      expect(getIndentation('ltr')).toEqual({ left: '20px', right: '0px' });
    });

    it('should indent from the right in RTL', () => {
      expect(getIndentation('rtl')).toEqual({ left: '0px', right: '20px' });
    });
  });

  describe('cell template', () => {
    let templateFixture: ComponentFixture<MockCellTemplateComponent>;
    beforeEach(async () => {
      templateFixture = TestBed.createComponent(MockCellTemplateComponent);
      harness = await TestbedHarnessEnvironment.harnessForFixture(templateFixture, BodyCellHarness);
      await templateFixture.whenStable();
    });

    it('should render custom cell template when provided along with cell context', async () => {
      const cellText = await harness.getBodyCellText();
      expect(cellText).toBe('Custom Cell Template 1'); // Assuming the template renders this text
    });
  });
});
