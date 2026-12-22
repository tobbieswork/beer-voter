import React, { useState, useMemo } from 'react';
import { Receipt, QrCode, Copy, Check, Users, Wallet } from 'lucide-react';
import {
  calculateSplitBill,
  buildVietQRUrl,
  type BillParticipant,
  type BankInfo,
} from '../utils/billSplitter';
import { Modal, Button, Card, Chip } from './ui';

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
          <span>Chia Tiền Sòng Nhậu</span>
        </span>
      }
      description={<span className="truncate max-w-[280px] inline-block">{eventTitle}</span>}
    >
      <div className="space-y-4">
        {/* Tab Switcher */}
        <div className="flex border border-glass bg-bg-secondary p-1 rounded-full gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('calculate')}
            className={`flex-1 py-2 px-3 rounded-full text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-all select-none ${
              activeTab === 'calculate'
                ? 'bg-gold text-white shadow-gold font-bold'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            <Receipt className="w-4 h-4" />
            Tính Tiền ({splitResult.amountPerPerson.toLocaleString('vi-VN')}đ)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('qr')}
            className={`flex-1 py-2 px-3 rounded-full text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-all select-none ${
              activeTab === 'qr'
                ? 'bg-gold text-white shadow-gold font-bold'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            <QrCode className="w-4 h-4" />
            Quét Mã VietQR
          </button>
        </div>

        {/* Content Body */}
        {activeTab === 'calculate' ? (
          <div className="space-y-4">
            {/* Total Input */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-text-secondary uppercase tracking-wide flex items-center gap-1">
                <Wallet className="w-3.5 h-3.5 text-gold-text" /> Tổng Bill Bàn Nhậu (VND)
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="0"
                  step="10000"
                  placeholder="0"
                  value={totalAmount === 0 ? '' : totalAmount}
                  onChange={(e) => setTotalAmount(Number(e.target.value) || 0)}
                  className="w-full bg-white border border-input rounded-xl px-4 py-3 text-lg font-bold text-text-primary focus:outline-none focus:border-gold focus:ring-2 focus:ring-[rgba(184,98,0,0.15)] transition-all"
                />
                <span className="absolute right-4 top-3.5 text-sm text-text-muted font-semibold">
                  VND
                </span>
              </div>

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
                <Chip onClick={() => setTotalAmount(0)}>Xoá</Chip>
              </div>
            </div>

            {/* Calculation Result Summary Card */}
            <Card elevation="low" className="!p-4 border-glass-active">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs text-text-secondary">Mỗi người góp:</span>
                  <div className="text-2xl font-black text-gold-text">
                    {splitResult.amountPerPerson.toLocaleString('vi-VN')}{' '}
                    <span className="text-sm font-semibold">VND</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs text-text-muted flex items-center gap-1 justify-end">
                    <Users className="w-3.5 h-3.5" /> {splitResult.activeCount} người uống
                  </span>
                  {splitResult.remainder > 0 && (
                    <span className="text-[11px] text-text-muted block">
                      Dư lẻ: {splitResult.remainder.toLocaleString('vi-VN')}đ
                    </span>
                  )}
                </div>
              </div>
            </Card>

            {/* Participant Toggles */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-text-muted">
                <span className="font-semibold text-text-secondary uppercase">
                  Danh sách anh em
                </span>
                <span>Tick chọn người chia tiền</span>
              </div>
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {participants.map((p) => {
                  const isActive = !excludedIds.has(p.id);
                  return (
                    <div
                      key={p.id}
                      onClick={() => toggleParticipant(p.id)}
                      className={`flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer select-none ${
                        isActive
                          ? 'bg-bg-secondary border-glass text-text-primary'
                          : 'bg-bg-card opacity-60 border-glass text-text-muted line-through'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={isActive}
                          onChange={() => {}}
                          className="w-4 h-4 rounded text-gold-text accent-gold pointer-events-none"
                        />
                        <span className="text-sm font-medium">{p.name}</span>
                      </div>
                      <span className="text-xs font-bold text-gold-text">
                        {isActive
                          ? `${splitResult.amountPerPerson.toLocaleString('vi-VN')}đ`
                          : '0đ (Tài xế/Miễn)'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          /* VietQR Tab */
          <div className="space-y-4">
            <Card elevation="low" className="!p-4 space-y-3">
              <span className="text-xs font-semibold text-gold-text uppercase tracking-wide block">
                Thông tin nhận chuyển khoản (Chủ Sòng)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] text-text-secondary block mb-1">Ngân hàng</label>
                  <select
                    value={bankInfo.bankId}
                    onChange={(e) => updateBankInfo('bankId', e.target.value)}
                    className="w-full bg-white border border-input rounded-lg px-2.5 py-2 text-xs text-text-primary focus:outline-none focus:border-gold"
                  >
                    {POPULAR_BANKS.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.id} - {b.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-text-secondary block mb-1">Số tài khoản</label>
                  <input
                    type="text"
                    placeholder="VD: 0987654321"
                    value={bankInfo.accountNo}
                    onChange={(e) => updateBankInfo('accountNo', e.target.value)}
                    className="w-full bg-white border border-input rounded-lg px-2.5 py-2 text-xs text-text-primary focus:outline-none focus:border-gold"
                  />
                </div>
              </div>
              <div>
                <label className="text-[11px] text-text-secondary block mb-1">
                  Tên chủ tài khoản (Không dấu)
                </label>
                <input
                  type="text"
                  placeholder="VD: NGUYEN VAN A"
                  value={bankInfo.accountName}
                  onChange={(e) => updateBankInfo('accountName', e.target.value.toUpperCase())}
                  className="w-full bg-white border border-input rounded-lg px-2.5 py-2 text-xs text-text-primary focus:outline-none focus:border-gold"
                />
              </div>
            </Card>

            {/* Rendered VietQR */}
            {bankInfo.accountNo ? (
              <Card
                elevation="high"
                className="!p-4 flex flex-col items-center text-center space-y-3"
              >
                <img
                  src={qrUrl}
                  alt="VietQR Code"
                  className="w-56 h-auto rounded-xl shadow-md border border-glass bg-white p-1"
                />
                <div className="space-y-1">
                  <p className="text-xs text-text-muted">Quét mã bằng bất kỳ App Ngân Hàng nào</p>
                  <p className="text-base font-bold text-gold-text">
                    Số tiền: {splitResult.amountPerPerson.toLocaleString('vi-VN')} VND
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
                    {copiedField === 'acc' ? 'Đã chép STK!' : 'Chép STK'}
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
                    {copiedField === 'desc' ? 'Đã chép ND!' : 'Chép nội dung'}
                  </Button>
                </div>
              </Card>
            ) : (
              <div className="p-6 text-center text-text-muted bg-bg-secondary rounded-2xl border border-dashed border-glass text-xs">
                Vui lòng nhập Số tài khoản ở trên để tạo mã QR thanh toán nhanh.
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="pt-2 flex justify-end">
          <Button variant="primary" size="sm" onClick={onClose}>
            Đóng
          </Button>
        </div>
      </div>
    </Modal>
  );
};
