import React, { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Receipt, QrCode, Copy, Check, Users, Wallet } from 'lucide-react';
import {
  calculateSplitBill,
  buildVietQRUrl,
  type BillParticipant,
  type BankInfo,
} from '../utils/billSplitter';
import { Modal, Button, Card, Chip, EmptyState, TextField } from './ui';

export interface BillSplitterModalProps {
  isOpen: boolean;
  onClose: () => void;
  eventTitle: string;
  eventCode: string;
  participants: Array<{ id: string; name: string }>;
}

const PRESET_BILLS = [
  { label: '500.000đ', value: 500000 },
  { label: '1.000.000đ', value: 1000000 },
  { label: '2.000.000đ', value: 2000000 },
  { label: '5.000.000đ', value: 5000000 },
];

const POPULAR_BANKS = [
  { id: 'MB', name: 'MB Bank' },
  { id: 'VCB', name: 'Vietcombank' },
  { id: 'TCB', name: 'Techcombank' },
  { id: 'ICB', name: 'VietinBank' },
  { id: 'ACB', name: 'ACB' },
  { id: 'VPB', name: 'VPBank' },
  { id: 'BIDV', name: 'BIDV' },
  { id: 'TPB', name: 'TPBank' },
];

export const BillSplitterModal: React.FC<BillSplitterModalProps> = ({
  isOpen,
  onClose,
  eventTitle,
  eventCode,
  participants,
}) => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<'calculate' | 'qr'>('calculate');
  const [totalAmount, setTotalAmount] = useState<number>(0);
  const [excludedIds, setExcludedIds] = useState<Set<string>>(() => new Set());
  const [copiedField, setCopiedField] = useState<'acc' | 'desc' | null>(null);

  // Bank Info state persisted in localStorage
  const [bankInfo, setBankInfo] = useState<BankInfo>(() => {
    try {
      const saved = localStorage.getItem('beervote_bank_info');
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    return { bankId: 'MB', accountNo: '', accountName: '' };
  });

  const toggleParticipant = (id: string) => {
    setExcludedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const updateBankInfo = (field: keyof BankInfo, value: string) => {
    const updated = { ...bankInfo, [field]: value };
    setBankInfo(updated);
    try {
      localStorage.setItem('beervote_bank_info', JSON.stringify(updated));
    } catch {
      // ignore
    }
  };

  const participantList: BillParticipant[] = useMemo(() => {
    return participants.map((p) => ({
      id: p.id,
      name: p.name,
      isActive: !excludedIds.has(p.id),
    }));
  }, [participants, excludedIds]);

  const splitResult = useMemo(() => {
    return calculateSplitBill(totalAmount, participantList);
  }, [totalAmount, participantList]);

  const transferNote = `BEERVOTE ${eventCode || 'PARTY'}`.toUpperCase();

  const qrUrl = useMemo(() => {
    if (!bankInfo.bankId || !bankInfo.accountNo) return '';
    return buildVietQRUrl({
      bankId: bankInfo.bankId,
      accountNo: bankInfo.accountNo,
      accountName: bankInfo.accountName || 'CHU SONG',
      amount: splitResult.amountPerPerson,
      description: transferNote,
    });
  }, [bankInfo, splitResult.amountPerPerson, transferNote]);

  const copyToClipboard = (text: string, type: 'acc' | 'desc') => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(type);
    setTimeout(() => setCopiedField(null), 2000);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="lg"
      title={
        <span className="flex items-center justify-center gap-2">
          <Receipt className="w-5 h-5 text-gold-text shrink-0" />
          <span>{t('bill.title')}</span>
        </span>
      }
      description={<span className="truncate max-w-[280px] inline-block">{eventTitle}</span>}
    >
      <div className="space-y-4">
        {/* Chuyển tab */}
        <div className="flex gap-1 rounded-full border border-glass bg-bg-secondary p-1">
          <Button
            variant={activeTab === 'calculate' ? 'primary' : 'ghost'}
            size="sm"
            className="flex-1 !px-2 text-xs sm:text-sm"
            aria-pressed={activeTab === 'calculate'}
            onClick={() => setActiveTab('calculate')}
            leftIcon={<Receipt aria-hidden="true" className="h-4 w-4" />}
          >
            {t('bill.tab_calc', { amount: splitResult.amountPerPerson.toLocaleString('vi-VN') })}
          </Button>
          <Button
            variant={activeTab === 'qr' ? 'primary' : 'ghost'}
            size="sm"
            className="flex-1 !px-2 text-xs sm:text-sm"
            aria-pressed={activeTab === 'qr'}
            onClick={() => setActiveTab('qr')}
            leftIcon={<QrCode aria-hidden="true" className="h-4 w-4" />}
          >
            {t('bill.tab_qr')}
          </Button>
        </div>

        {/* Content Body */}
        {activeTab === 'calculate' ? (
          <div className="space-y-4">
            {/* Tổng bill */}
            <div className="space-y-2">
              <TextField
                type="number"
                min="0"
                step="10000"
                inputMode="numeric"
                placeholder="0"
                label={
                  <span className="flex items-center gap-1 text-xs uppercase tracking-wide">
                    <Wallet aria-hidden="true" className="h-3.5 w-3.5 text-gold-text" />
                    {t('bill.total_label')}
                  </span>
                }
                value={totalAmount === 0 ? '' : totalAmount}
                onChange={(e) => setTotalAmount(Number(e.target.value) || 0)}
              />

              {/* Preset Chips */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {PRESET_BILLS.map((preset) => (
                  <Chip
                    key={preset.value}
                    onClick={() => setTotalAmount(preset.value)}
                    selected={totalAmount === preset.value}
                  >
                    {preset.label}
                  </Chip>
                ))}
                <Chip onClick={() => setTotalAmount(0)}>{t('bill.clear')}</Chip>
              </div>
            </div>

            {/* Calculation Result Summary Card */}
            <Card elevation="low" className="!p-4 border-glass-active">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs text-text-secondary">{t('bill.per_person')}</span>
                  <div className="text-2xl font-black text-gold-text">
                    {splitResult.amountPerPerson.toLocaleString('vi-VN')}{' '}
                    <span className="text-sm font-semibold">VND</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs text-text-muted flex items-center gap-1 justify-end">
                    <Users aria-hidden="true" className="w-3.5 h-3.5" />{' '}
                    {t('bill.active_count', { count: splitResult.activeCount })}
                  </span>
                  {splitResult.remainder > 0 && (
                    <span className="text-[11px] text-text-muted block">
                      {t('bill.remainder', {
                        amount: splitResult.remainder.toLocaleString('vi-VN'),
                      })}
                    </span>
                  )}
                </div>
              </div>
            </Card>

            {/* Participant Toggles */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-text-muted">
                <span className="font-semibold text-text-secondary uppercase">
                  {t('bill.list_title')}
                </span>
                <span>{t('bill.list_hint')}</span>
              </div>
              {participants.length === 0 ? (
                <EmptyState
                  headingLevel={4}
                  title={t('bill.empty_title')}
                  description={t('bill.empty_desc')}
                  className="!py-6"
                />
              ) : (
                <ul className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
                  {participants.map((p) => {
                    const isActive = !excludedIds.has(p.id);
                    return (
                      <li key={p.id}>
                        <label
                          className={`flex min-h-11 cursor-pointer select-none items-center justify-between rounded-xl border p-2.5 transition-colors ${
                            isActive
                              ? 'border-glass bg-bg-secondary text-text-primary'
                              : 'border-glass bg-bg-card text-text-muted line-through opacity-60'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={isActive}
                              onChange={() => toggleParticipant(p.id)}
                              className="h-4 w-4 rounded accent-gold"
                            />
                            <span className="text-sm font-medium">{p.name}</span>
                          </span>
                          <span className="text-xs font-bold text-gold-text">
                            {isActive
                              ? `${splitResult.amountPerPerson.toLocaleString('vi-VN')}đ`
                              : t('bill.exempt')}
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        ) : (
          /* VietQR Tab */
          <div className="space-y-4">
            <Card elevation="low" className="!p-4 space-y-3">
              <span className="text-xs font-semibold text-gold-text uppercase tracking-wide block">
                {t('bill.bank_info')}
              </span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="bill-bank" className="text-sm font-semibold text-text-secondary">
                    {t('bill.bank')}
                  </label>
                  <select
                    id="bill-bank"
                    value={bankInfo.bankId}
                    onChange={(e) => updateBankInfo('bankId', e.target.value)}
                    className="w-full rounded-2xl border border-input bg-white px-3 py-3 text-base text-text-primary outline-none focus-visible:border-gold focus-visible:ring-2 focus-visible:ring-gold/25"
                  >
                    {POPULAR_BANKS.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.id} - {b.name}
                      </option>
                    ))}
                  </select>
                </div>
                <TextField
                  label={t('bill.account_no')}
                  placeholder={t('bill.account_no_ph')}
                  inputMode="numeric"
                  value={bankInfo.accountNo}
                  onChange={(e) => updateBankInfo('accountNo', e.target.value)}
                />
              </div>
              <TextField
                label={t('bill.account_name')}
                placeholder={t('bill.account_name_ph')}
                value={bankInfo.accountName}
                onChange={(e) => updateBankInfo('accountName', e.target.value.toUpperCase())}
              />
            </Card>

            {/* Rendered VietQR */}
            {bankInfo.accountNo ? (
              <Card
                elevation="high"
                className="!p-4 flex flex-col items-center text-center space-y-3"
              >
                <img
                  src={qrUrl}
                  alt={t('bill.qr_alt')}
                  className="w-56 h-auto rounded-xl shadow-md border border-glass bg-white p-1"
                />
                <div className="space-y-1">
                  <p className="text-xs text-text-muted">{t('bill.qr_hint')}</p>
                  <p className="text-base font-bold text-gold-text">
                    {t('bill.amount_line', {
                      amount: splitResult.amountPerPerson.toLocaleString('vi-VN'),
                    })}
                  </p>
                </div>

                <div className="flex gap-2 w-full pt-1">
                  <Button
                    variant="secondary"
                    size="sm"
                    className="flex-1"
                    onClick={() => copyToClipboard(bankInfo.accountNo, 'acc')}
                    leftIcon={
                      copiedField === 'acc' ? (
                        <Check className="w-3.5 h-3.5 text-green" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )
                    }
                  >
                    {copiedField === 'acc' ? t('bill.copied_acc') : t('bill.copy_acc')}
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="flex-1"
                    onClick={() => copyToClipboard(transferNote, 'desc')}
                    leftIcon={
                      copiedField === 'desc' ? (
                        <Check className="w-3.5 h-3.5 text-green" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )
                    }
                  >
                    {copiedField === 'desc' ? t('bill.copied_note') : t('bill.copy_note')}
                  </Button>
                </div>
              </Card>
            ) : (
              <div className="p-6 text-center text-text-muted bg-bg-secondary rounded-2xl border border-dashed border-glass text-xs">
                {t('bill.need_account')}
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="pt-2 flex justify-end">
          <Button variant="primary" size="sm" onClick={onClose}>
            {t('bill.close')}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
