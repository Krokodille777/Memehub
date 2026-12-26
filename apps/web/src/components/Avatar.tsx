interface AvatarProps {
  user: { username: string; avatarUrl: string | null };
  className?: string;
}

export function Avatar({ user, className = 'size-9' }: AvatarProps) {
  if (user.avatarUrl) {
    return <img src={user.avatarUrl} alt="" className={`rounded-full object-cover ${className}`} />;
  }
  return (
    <span
      aria-hidden="true"
      className={`bg-cat text-ink grid shrink-0 place-items-center rounded-full font-bold uppercase ${className}`}
    >
      {user.username[0]}
    </span>
  );
}
