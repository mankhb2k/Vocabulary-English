import { ArrowLeft } from 'lucide-react';
import { Button } from './Button.jsx';

export function BackButton({ children = 'Back', ...props }) {
  return <Button variant="ghost" size="small" icon={<ArrowLeft size={16} aria-hidden="true" />} {...props}>{children}</Button>;
}
