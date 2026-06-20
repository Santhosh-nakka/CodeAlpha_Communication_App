
import { cn } from './Button';

interface AvatarProps {
  url?: string;
  name: string;
  isOnline?: boolean;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const Avatar = ({ url, name, isOnline, className, size = 'md' }: AvatarProps) => {
  const sizeClasses = {
    sm: 'w-8 h-8 text-sm',
    md: 'w-10 h-10 text-lg',
    lg: 'w-14 h-14 text-2xl',
  };

  const indicatorClasses = {
    sm: 'w-2.5 h-2.5 -bottom-0.5 -right-0.5',
    md: 'w-3.5 h-3.5 -bottom-1 -right-1',
    lg: 'w-4 h-4 -bottom-1 -right-1 border-3',
  };

  return (
    <div className={cn("relative inline-block shrink-0", className)}>
      <div className={cn(
        "rounded-xl bg-gradient-to-br from-nexus-blue/80 to-nexus-purple/80 flex items-center justify-center shadow-[0_0_15px_rgba(59,130,246,0.2)] overflow-hidden border border-white/10",
        sizeClasses[size]
      )}>
        {url ? (
          <img src={url} alt={name} className="w-full h-full object-cover" />
        ) : (
          <span className="text-white font-bold tracking-tight">
            {name.charAt(0).toUpperCase()}
          </span>
        )}
      </div>
      {isOnline !== undefined && (
        <div 
          className={cn(
            "absolute rounded-full border-2 border-nexus-darker",
            isOnline ? "bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]" : "bg-gray-500",
            indicatorClasses[size]
          )}
        />
      )}
    </div>
  );
};
