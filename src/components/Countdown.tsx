import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Timer, Beer, Rocket } from 'lucide-react';
import { Card } from './ui';

const VI_SLOGANS = [
  'Gan của bạn đã sẵn sàng chưa? 🔥',
  'Nhớ đến đúng giờ, trễ 1 phút phạt 1 ly! ⏰',
  'Lên đồ đẹp, chuẩn bị cạn ly tới bến! 🍻',
  'Kèo này không say không về nha anh em! 🤫',
  'Đứa nào bàn lùi hoặc bùng kèo làm cún! 🐶',
  'Họp mặt đông đủ, cạn ly rực rỡ! 🥂',
];

const EN_SLOGANS = [
  'Is your liver ready? 🔥',
  'Be on time, 1 minute late = 1 penalty drink! ⏰',
  'Dress up, get ready to bottom up! 🍻',
  'No drunk, no home! 🤫',
  'Whoever backs out now is a chicken! 🐔',
  'Party fully assembled, cheers! 🥂',
];

const SLOGANS_COUNT = 6;

interface TimeLeft {
  days?: number;
  hours?: number;
  minutes?: number;
  seconds?: number;
  isOver?: boolean;
}

function calculateTimeLeft(targetDate: string): TimeLeft {
  const difference = +new Date(targetDate) - +new Date();

  if (difference > 0) {
    return {
      days: Math.floor(difference / (1000 * 60 * 60 * 24)),
      hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
      minutes: Math.floor((difference / 1000 / 60) % 60),
      seconds: Math.floor((difference / 1000) % 60),
    };
  }

  return { isOver: true };
}

interface CountdownProps {
  targetDate: string;
}

export default function Countdown({ targetDate }: CountdownProps) {
  const { t, i18n } = useTranslation();
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() => calculateTimeLeft(targetDate));

  const getSlogans = () => (i18n.language === 'en' ? EN_SLOGANS : VI_SLOGANS);

  const [sloganIndex, setSloganIndex] = useState(() => {
    return Math.floor(Math.random() * SLOGANS_COUNT);
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft(targetDate));
    }, 1000);

    const sloganTimer = setInterval(() => {
      setSloganIndex((prevIndex) => {
        let nextIndex = Math.floor(Math.random() * SLOGANS_COUNT);
        if (nextIndex === prevIndex) {
          nextIndex = (nextIndex + 1) % SLOGANS_COUNT;
        }
        return nextIndex;
      });
    }, 10000);

    return () => {
      clearInterval(timer);
      clearInterval(sloganTimer);
    };
  }, [targetDate]);

  const padZero = (num: number) => {
    return String(num).padStart(2, '0');
  };

  const slogans = getSlogans();
  const slogan = slogans[sloganIndex] || slogans[0];

  if (timeLeft.isOver) {
    return (
      <Card elevation="default" className="border-gold">
        <div className="mb-4 text-center text-gold-text uppercase tracking-wider text-sm font-bold flex items-center justify-center gap-2">
          <Beer className="w-5 h-5 text-primary" />
          <span>{i18n.language === 'en' ? 'IT IS PARTY TIME!' : 'ĐÃ ĐẾN GIỜ NHẬU!'}</span>
          <Beer className="w-5 h-5 text-primary" />
        </div>
        <div className="my-4 text-center text-xl font-extrabold text-gold-text">
          {i18n.language === 'en'
            ? "LET'S GO! DRESS UP AND CLINK GLASSES!"
            : 'ZÔ ZÔ ZÔ! ANH EM LÊN ĐỒ VÀ CẠN LY THÔI!'}
        </div>
        <p className="pt-2 text-center text-[0.9rem] italic text-text-secondary border-t border-dashed border-glass flex items-center justify-center gap-1.5">
          <Rocket className="w-4 h-4 text-primary shrink-0" />
          <span>
            {i18n.language === 'en'
              ? "Whoever hasn't arrived, hurry them up!"
              : 'Chưa ai đến thì giục giã mau lên nha!'}
          </span>
        </p>
      </Card>
    );
  }

  return (
    <Card elevation="low">
      <div className="mb-4 text-center text-gold-text uppercase tracking-wider text-[0.85rem] font-bold flex items-center justify-center gap-1.5">
        <Timer className="w-4 h-4 text-primary" />
        <span>{i18n.language === 'en' ? 'Countdown to Party' : 'Đếm Ngược Đến Giờ Nhậu'}</span>
      </div>

      <div className="grid grid-cols-4 gap-2 mb-4">
        {[
          { val: timeLeft.days, label: t('countdown.days') },
          { val: timeLeft.hours, label: t('countdown.hours') },
          { val: timeLeft.minutes, label: t('countdown.minutes') },
          { val: timeLeft.seconds, label: t('countdown.seconds') },
        ].map((item, idx) => (
          <div key={idx} className="flex flex-col items-center">
            <div className="flex items-center justify-center w-full aspect-square text-2xl font-extrabold text-text-primary border border-glass border-b-2 border-b-gold rounded-xl bg-white shadow-sm">
              {padZero(item.val || 0)}
            </div>
            <span className="mt-1.5 text-[0.7rem] font-semibold uppercase text-text-secondary">
              {item.label}
            </span>
          </div>
        ))}
      </div>

      <p className="pt-2 text-center text-[0.9rem] italic text-text-secondary border-t border-dashed border-glass">
        {slogan}
      </p>
    </Card>
  );
}
