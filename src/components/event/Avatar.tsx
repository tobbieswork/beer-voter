// Màu nền avatar theo tên (cùng tên luôn cùng màu). Dùng class Tailwind, không dùng mã màu cứng.
const AVATAR_COLORS = [
  'bg-red-500',
  'bg-orange-500',
  'bg-amber-600',
  'bg-emerald-600',
  'bg-cyan-600',
  'bg-blue-600',
  'bg-indigo-600',
  'bg-violet-600',
  'bg-pink-600',
];

const colorFor = (name: string) => {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

const initialOf = (name: string) => {
  if (!name) return '?';
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .charAt(0)
    .toUpperCase();
};

interface AvatarProps {
  name: string;
  title?: string;
  size?: 'sm' | 'md';
  className?: string;
}

// Hình tròn chữ cái đầu của người dùng
export function Avatar({ name, title, size = 'sm', className = '' }: AvatarProps) {
  const dim = size === 'sm' ? 'h-6 w-6 text-[0.65rem]' : 'h-9 w-9 text-sm';
  return (
    <span
      title={title}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white ${dim} ${colorFor(name)} ${className}`}
    >
      {initialOf(name)}
    </span>
  );
}
