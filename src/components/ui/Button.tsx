import type { UIVariant } from './types';
import { buttonVariants } from './types';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: UIVariant;
  buttonType?: 'submit' | 'cancel' | 'add' | 'default' | 'close' | 'delete' | 'download';
  children: React.ReactNode;
}

const Button = ({ variant = 'primary', buttonType = 'default', children, ...props }: ButtonProps) => {
  const ButtonIcon = {
    submit: 'fa-check',
    cancel:  'fa-times',
    add: 'fa-plus',
    close : 'fa-minus-circle',
    delete : 'fa-trash',
    download : 'fa-download',
    'default': ''
  };

  return (
        <div className="flex flex-col md:flex-row justify-end">
          <button 
            className={`px-3 py-2 rounded shadow-sm font-medium transition-colors cursor-pointer ${buttonVariants[variant]}`}
            {...props}>
            <i className={`pr-1 fas ${ButtonIcon[buttonType]}`}></i>
            {children}
          </button>
             
        </div>
    
  );
};

export default Button;