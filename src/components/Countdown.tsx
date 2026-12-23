import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Timer, Beer, Rocket } from 'lucide-react';
import { Card } from './ui';

const SLOGANS_COUNT = 6; // khớp số câu trong countdown.slogans (locales)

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
  const { t } = useTranslation();
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() => calculateTimeLeft(targetDate));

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

  const slogans = t('countdown.slogans', { returnObjects: true }) as string[];
  const slogan = slogans[sloganIndex] || slogans[0];

  if (timeLeft.isOver) {
    return (
      <Card elevation="default" className="border-gold">
        <div className="mb-4 text-center text-gold-text uppercase tracking-wider text-sm font-bold flex items-center justify-center gap-2">
          <Beer className="w-5 h-5 text-primary" />
          <span>{t('countdown.over_title')}</span>
          <Beer className="w-5 h-5 text-primary" />
        </div>
        <div className="my-4 text-center text-xl font-extrabold text-gold-text">
          {t('countdown.over_cheer')}
        </div>
        <p className="pt-2 text-center text-[0.9rem] italic text-text-secondary border-t border-dashed border-glass flex items-center justify-center gap-1.5">
          <Rocket className="w-4 h-4 text-primary shrink-0" />
          <span>{t('countdown.over_hint')}</span>
        </p>
      </Card>
    );
  }

  return (
    <Card elevation="low">
      <div className="mb-4 text-center text-gold-text uppercase tracking-wider text-[0.85rem] font-bold flex items-center justify-center gap-1.5">
        <Timer className="w-4 h-4 text-primary" />
        <span>{t('countdown.title')}</span>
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
