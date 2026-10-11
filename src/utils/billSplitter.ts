export interface BillParticipant {
  id: string;
  name: string;
  isActive: boolean;
}

export interface ParticipantShare {
  participantId: string;
  name: string;
  amount: number;
  isActive: boolean;
}

export interface SplitResult {
  totalAmount: number;
  activeCount: number;
  amountPerPerson: number;
  remainder: number;
  shares: ParticipantShare[];
}

export interface BankInfo {
  bankId: string;
  accountNo: string;
  accountName: string;
}

export interface VietQRParams {
  bankId: string;
  accountNo: string;
  accountName: string;
  amount: number;
  description: string;
}

/**
 * Calculates equal split amount among active participants with rounding to nearest interval (default 1,000 VND).
 */
export function calculateSplitBill(
  totalAmount: number,
  participants: BillParticipant[],
  roundingTo: number = 1000
): SplitResult {
  const safeTotal = Math.max(0, Math.floor(totalAmount));
  const activeParticipants = participants.filter((p) => p.isActive);
  const activeCount = activeParticipants.length;

  if (safeTotal === 0 || activeCount === 0) {
    return {
      totalAmount: safeTotal,
      activeCount,
      amountPerPerson: 0,
      remainder: 0,
      shares: participants.map((p) => ({
        participantId: p.id,
        name: p.name,
        amount: 0,
        isActive: p.isActive,
      })),
    };
  }

  const rawShare = safeTotal / activeCount;
  // Round down to the nearest multiple of roundingTo
  const roundedShare = Math.floor(rawShare / roundingTo) * roundingTo;
  const distributedTotal = roundedShare * activeCount;
  const remainder = safeTotal - distributedTotal;

  const shares: ParticipantShare[] = participants.map((p) => ({
    participantId: p.id,
    name: p.name,
    amount: p.isActive ? roundedShare : 0,
    isActive: p.isActive,
  }));

  return {
    totalAmount: safeTotal,
    activeCount,
    amountPerPerson: roundedShare,
    remainder,
    shares,
  };
}

/**
 * Builds standard VietQR image link with amount, account info, and transfer note.
 */
export function buildVietQRUrl(params: VietQRParams): string {
  const { bankId, accountNo, accountName, amount, description } = params;
  const cleanBankId = bankId.trim().toUpperCase();
  const cleanAccountNo = accountNo.trim();
  const cleanAccountName = accountName.trim();
  const cleanDesc = description.trim();

  const baseUrl = `https://img.vietqr.io/image/${cleanBankId}-${cleanAccountNo}-compact2.png`;
  const query = [
    `amount=${Math.max(0, Math.round(amount))}`,
    `accountName=${encodeURIComponent(cleanAccountName)}`,
    `addInfo=${encodeURIComponent(cleanDesc)}`,
  ].join('&');

  return `${baseUrl}?${query}`;
}
