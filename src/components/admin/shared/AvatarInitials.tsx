interface AvatarInitialsProps {
  firstName: string;
  lastName: string;
  profilePhotoUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeClasses = { sm: 'h-8 w-8 text-xs', md: 'h-10 w-10 text-sm', lg: 'h-12 w-12 text-base' };

const COLORS = [
  'bg-blue-500',
  'bg-green-500',
  'bg-purple-500',
  'bg-amber-500',
  'bg-rose-500',
  'bg-cyan-500',
];

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h << 5) - h + s.charCodeAt(i);
  return Math.abs(h);
}

export default function AvatarInitials({
  firstName,
  lastName,
  profilePhotoUrl,
  size = 'md',
  className = '',
}: AvatarInitialsProps) {
  const initials = `${(firstName || '').charAt(0)}${(lastName || '').charAt(0)}`.toUpperCase() || '?';
  const colorIndex = hash(firstName + lastName) % COLORS.length;
  const bgColor = COLORS[colorIndex];

  if (profilePhotoUrl) {
    return (
      <img
        src={profilePhotoUrl}
        alt={`${firstName} ${lastName}`}
        className={`inline-block rounded-full object-cover ${sizeClasses[size]} ${className}`}
      />
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full font-semibold text-white ${bgColor} ${sizeClasses[size]} ${className}`}
    >
      {initials}
    </span>
  );
}
