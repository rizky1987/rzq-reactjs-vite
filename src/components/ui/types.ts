export type UIVariant = 'primary' | 'secondary' | 'danger' | 'success' | 'warning';
export type AlertVariant = Extract<UIVariant, 'success' | 'danger' | 'warning'>;

export const buttonVariants: Record<UIVariant, string> = {
  primary:   'bg-blue-500 hover:bg-blue-700 text-white',
  secondary: 'bg-gray-500 hover:bg-gray-600 text-white',
  danger:    'bg-red-600 hover:bg-red-700 text-white',
  success:   'bg-green-600 hover:bg-green-700 text-white',
  warning:   'bg-yellow-500 hover:bg-yellow-600 text-white',
};



  export const SequenceColor = [
    '#3b82f6', '#ef4444', '#f59e0b', '#22c55e', '#6366f1', 
    '#a855f7', '#ec4899', '#f97316', '#06b6d4', '#14b8a6', 
    '#10b981', '#84cc16', '#f43f5e', '#8b5cf6', '#0ea5e9', 
    '#d946ef', '#64748b', '#71717a', '#78350f', '#000000'
  ];