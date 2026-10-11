import { describe, it, expect } from 'vitest';
import {
  calculateSplitBill,
  buildVietQRUrl,
  type BillParticipant,
} from '../../src/utils/billSplitter';

describe('billSplitter - calculateSplitBill', () => {
  const sampleParticipants: BillParticipant[] = [
    { id: '1', name: 'Chiến Thần A', isActive: true },
    { id: '2', name: 'Bia Thủ B', isActive: true },
    { id: '3', name: 'Thánh Lẩu C', isActive: true },
    { id: '4', name: 'Tài Xế D', isActive: true },
  ];

  it('splits evenly among all 4 active participants', () => {
    const result = calculateSplitBill(1200000, sampleParticipants);

    expect(result.totalAmount).toBe(1200000);
    expect(result.activeCount).toBe(4);
    expect(result.amountPerPerson).toBe(300000);
    expect(result.shares).toHaveLength(4);
    result.shares.forEach((share) => {
      expect(share.amount).toBe(300000);
      expect(share.isActive).toBe(true);
    });
  });

  it('excludes inactive participants (non-drinkers / drivers) and recalculates fairly', () => {
    const participantsWithNonDrinker: BillParticipant[] = [
      { id: '1', name: 'Chiến Thần A', isActive: true },
      { id: '2', name: 'Bia Thủ B', isActive: true },
      { id: '3', name: 'Thánh Lẩu C', isActive: true },
      { id: '4', name: 'Tài Xế D (Không uống)', isActive: false },
    ];

    const result = calculateSplitBill(1200000, participantsWithNonDrinker);

    expect(result.activeCount).toBe(3);
    expect(result.amountPerPerson).toBe(400000);

    const nonDrinkerShare = result.shares.find((s) => s.participantId === '4');
    expect(nonDrinkerShare?.amount).toBe(0);
    expect(nonDrinkerShare?.isActive).toBe(false);

    const activeShares = result.shares.filter((s) => s.isActive);
    expect(activeShares).toHaveLength(3);
    activeShares.forEach((share) => {
      expect(share.amount).toBe(400000);
    });
  });

  it('handles rounding to the nearest 1,000 VND cleanly', () => {
    // 1,000,000 / 3 = 333,333.33 -> rounds to 333,000
    const threeDrinkers: BillParticipant[] = [
      { id: '1', name: 'A', isActive: true },
      { id: '2', name: 'B', isActive: true },
      { id: '3', name: 'C', isActive: true },
    ];

    const result = calculateSplitBill(1000000, threeDrinkers, 1000);

    expect(result.amountPerPerson).toBe(333000);
    expect(result.remainder).toBe(1000); // 1,000,000 - (333,000 * 3) = 1,000
  });

  it('safely handles edge cases like zero active participants or zero bill', () => {
    const allInactive: BillParticipant[] = [
      { id: '1', name: 'A', isActive: false },
      { id: '2', name: 'B', isActive: false },
    ];

    const zeroResult = calculateSplitBill(1000000, allInactive);
    expect(zeroResult.activeCount).toBe(0);
    expect(zeroResult.amountPerPerson).toBe(0);

    const emptyBillResult = calculateSplitBill(0, sampleParticipants);
    expect(emptyBillResult.amountPerPerson).toBe(0);
  });
});

describe('billSplitter - buildVietQRUrl', () => {
  it('generates standard VietQR quicklink format with encoded parameters', () => {
    const qrUrl = buildVietQRUrl({
      bankId: 'MB',
      accountNo: '0987654321',
      accountName: 'NGUYEN VAN A',
      amount: 350000,
      description: 'BEERVOTE PARTY 123',
    });

    expect(qrUrl).toContain('https://img.vietqr.io/image/MB-0987654321-compact2.png');
    expect(qrUrl).toContain('amount=350000');
    expect(qrUrl).toContain('accountName=NGUYEN%20VAN%20A');
    expect(qrUrl).toContain('addInfo=BEERVOTE%20PARTY%20123');
  });
});
