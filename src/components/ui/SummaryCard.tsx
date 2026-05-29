import type { UIVariant } from './types';
import { buttonVariants } from './types';

interface SummaryCardProps {
  variant?: UIVariant;
  title: string;
  summary: string;
  description: string;
  icon?: React.ReactNode;
}

const SummaryCard = ({ 
  variant = 'primary', 
  title, 
  summary, 
  description, 
  icon 
}: SummaryCardProps) => {
  
  return (
    <div className="group w-full h-full bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-all duration-300">
      <div className="flex items-start justify-between mb-4">
        {/* Label & Title */}
        <div className="space-y-1">
          <p className="text-[10px] sm:text-xs text-gray-400 uppercase font-extrabold tracking-widest">
            {title}
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-800 tracking-tight">
            {summary}
          </h2>
        </div>

        {/* Icon Container (Opsional) */}
        {icon && (
          <div className={`p-2.5 rounded-xl ${buttonVariants[variant]} transition-transform group-hover:scale-110`}>
            {icon}
          </div>
        )}
      </div>

      {/* Description / Trend Indicator */}
      <div className="flex items-center gap-1.5">
        <div className={`flex items-center px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-bold ${buttonVariants[variant]} border`}>
          {description}
        </div>
        <span className="text-[10px] sm:text-xs text-gray-400 font-medium">
          since last month
        </span>
      </div>
    </div>
  );
};

export default SummaryCard;