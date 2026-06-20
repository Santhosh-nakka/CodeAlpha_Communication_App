import React from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';
import { cn } from './Button';

interface GlassPanelProps extends HTMLMotionProps<"div"> {
  hoverEffect?: boolean;
}

export const GlassPanel = React.forwardRef<HTMLDivElement, GlassPanelProps>(
  ({ className, hoverEffect = false, children, ...props }, ref) => {
    return (
      <motion.div
        ref={ref}
        className={cn(
          'glass-panel rounded-2xl relative overflow-hidden',
          hoverEffect && 'transition-transform duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-nexus-purple/10',
          className
        )}
        {...props}
      >
        {/* Subtle top glare effect */}
        <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent" />
        
        <div className="relative z-10">
          {children as React.ReactNode}
        </div>
      </motion.div>
    );
  }
);

GlassPanel.displayName = 'GlassPanel';
