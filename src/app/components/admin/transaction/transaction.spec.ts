import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Transaction } from './transaction';

describe('Transaction', () => {
  let component: Transaction;
  let fixture: ComponentFixture<Transaction>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Transaction],
    }).compileComponents();

    fixture = TestBed.createComponent(Transaction);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should toggle showMoreFilters signal', () => {
    expect(component.showMoreFilters()).toBe(false);
    component.showMoreFilters.set(true);
    expect(component.showMoreFilters()).toBe(true);
  });

  it('should compute hasAdvancedFilters correctly', () => {
    expect(component.hasAdvancedFilters()).toBe(false);
    component.transactionIdFilter.set('TX-1234');
    expect(component.hasAdvancedFilters()).toBe(true);
    component.transactionIdFilter.set('');
    expect(component.hasAdvancedFilters()).toBe(false);
    component.minAmount.set('100');
    expect(component.hasAdvancedFilters()).toBe(true);
  });

  it('should render summary cards and mobile listing when transactions exist', async () => {
    component.loading.set(false);
    component.transactions.set([
      {
        id: 'tx-1',
        bankAccountId: 'acc-1',
        bankName: 'HDFC Bank',
        accountNumberMasked: '•••• 1234',
        transactionType: 'Credit',
        amount: 5000,
        category: 'Customer Deposit',
        description: 'Policy payment deposit',
        transactionDate: '2026-03-31T10:00:00Z',
        policyPaymentId: 'pay-123',
        createdAt: '2026-03-31T10:00:00Z',
      },
    ]);
    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.summary-card')).toBeTruthy();
    expect(compiled.querySelector('.mobile-listing')).toBeTruthy();
    expect(compiled.querySelector('.desktop-table-wrap')).toBeTruthy();
    expect(compiled.querySelector('.mobile-tx-card')).toBeTruthy();
  });
});
