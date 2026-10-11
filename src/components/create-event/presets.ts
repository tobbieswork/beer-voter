export const VI_TITLE_PRESETS = [
  'Họp mặt cuối tuần 🍻',
  'Mừng lương về 🎉',
  'Giải nhiệt mùa hè 🌞',
  'Thứ Sáu bùng nổ 🚀',
  'Bàn mưu tính kế 🧠',
];

export const EN_TITLE_PRESETS = [
  'Weekend Gathering 🍻',
  'Salary Celebration 🎉',
  'Summer Cooldown 🌞',
  'TGIF Blast 🚀',
  'Plotting & Planning 🧠',
];

export const VI_LOCATION_PRESETS = [
  'Bia Hơi Vỉa Hè Bờ Sông 🌊',
  'Quán Lẩu Dê Đồng Quê 🐐',
  'Beer Club Sôi Động 🎶',
  'Nướng & Beer Gió Lộng 💨',
  'Quán Ốc Đêm Ấm Cúng 🐚',
];

export const EN_LOCATION_PRESETS = [
  'Riverside Draft Beer 🌊',
  'Countryside Goat Hotpot 🐐',
  'Vibrant Beer Club 🎶',
  'Windy BBQ & Beer 💨',
  'Cozy Late-night Snail Bar 🐚',
];

export const VI_BEER_PRESETS = [
  'Bia hơi Hà Nội mát lạnh cổ điển 🍺',
  'Bia thủ công IPA thơm nồng, chill chill 🌾',
  'Bia tháp Tiger Bạc kéo pháo 🐯',
  'Bia tươi Tiệp thơm đậm vị 🇨🇿',
  'Bia úp ngược đa sắc màu 🍹',
];

export const EN_BEER_PRESETS = [
  'Classic Cold Hanoi Draft Beer 🍺',
  'Aromatic IPA Craft Beer 🌾',
  'Silver Tiger Beer Tower 🐯',
  'Rich Czech Fresh Beer 🇨🇿',
  'Colorful Upside-down Beer 🍹',
];

export const getDynamicDatePresets = (lang: string) => {
  const getQuickDate = (daysAhead: number, hourStr = '19:30') => {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}T${hourStr}`;
  };

  const getUpcomingDay = (dayOfWeek: number, hourStr = '19:30') => {
    const d = new Date();
    const currentDay = d.getDay();
    let daysAhead = (dayOfWeek - currentDay + 7) % 7;
    if (daysAhead === 0) daysAhead = 7;
    d.setDate(d.getDate() + daysAhead);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}T${hourStr}`;
  };

  if (lang === 'en') {
    return [
      { label: 'Today (19:30) 🕒', value: getQuickDate(0) },
      { label: 'Tomorrow (19:30) 🌅', value: getQuickDate(1) },
      { label: 'This Friday (19:30) ⚡', value: getUpcomingDay(5) },
      { label: 'This Saturday (18:00) 🥳', value: getUpcomingDay(6, '18:00') },
    ];
  }

  return [
    { label: 'Hôm nay (19:30) 🕒', value: getQuickDate(0) },
    { label: 'Ngày mai (19:30) 🌅', value: getQuickDate(1) },
    { label: 'Thứ Sáu này (19:30) ⚡', value: getUpcomingDay(5) },
    { label: 'Thứ Bảy này (18:00) 🥳', value: getUpcomingDay(6, '18:00') },
  ];
};
