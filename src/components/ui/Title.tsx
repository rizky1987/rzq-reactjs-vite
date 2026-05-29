import type { UIVariant } from './types';
import { buttonVariants } from './types';

interface TitleProps {
  variants?: UIVariant;
  title: string;
  subtitle?: string;
}

const Title = ({ variants = 'primary', title, subtitle }: TitleProps) => {

  return (
    <div className={`
      mb-6 p-2 rounded-xl border flex flex-col items-center justify-center text-center transition-all
      ${buttonVariants[variants]} 
    `}>
      <h2 className="text-sm sm:text-base font-extrabold uppercase tracking-[0.2em]">
        {title}
      </h2>
      
      {subtitle && (
        <p className={`mt-1 text-[10px] sm:text-xs font-medium opacity-80 uppercase tracking-wider`}>
          {subtitle}
        </p>
      )}

    </div> 
  );
};

export default Title;