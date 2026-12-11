import React from 'react';
import { HelpCircle, LucideProps } from 'lucide-react';
import { ICON_MAP } from '../utils/icons';

interface IconRendererProps extends LucideProps {
  name: string;
}

export const IconRenderer: React.FC<IconRendererProps> = ({ name, ...props }) => {
  const IconComponent = ICON_MAP[name] || HelpCircle;
  return <IconComponent {...props} />;
};
