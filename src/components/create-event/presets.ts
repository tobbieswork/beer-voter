// Gợi ý nhanh cho form tạo kèo. Văn bản nằm trong src/locales (create_event.presets.*).

const pad = (n: number) => String(n).padStart(2, '0');

const toLocalInput = (d: Date, hourStr: string) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${hourStr}`;

const getQuickDate = (daysAhead: number, hourStr = '19:30') => {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return toLocalInput(d, hourStr);
};

// Ngày thứ `dayOfWeek` gần nhất sau hôm nay (không tính hôm nay)
const getUpcomingDay = (dayOfWeek: number, hourStr = '19:30') => {
  const d = new Date();
  let daysAhead = (dayOfWeek - d.getDay() + 7) % 7;
  if (daysAhead === 0) daysAhead = 7;
  d.setDate(d.getDate() + daysAhead);
  return toLocalInput(d, hourStr);
};

export interface DatePresetLabels {
  today: string;
  tomorrow: string;
  friday: string;
  saturday: string;
}

export const getDynamicDatePresets = (labels: DatePresetLabels) => [
  { label: labels.today, value: getQuickDate(0) },
  { label: labels.tomorrow, value: getQuickDate(1) },
  { label: labels.friday, value: getUpcomingDay(5) },
  { label: labels.saturday, value: getUpcomingDay(6, '18:00') },
];
