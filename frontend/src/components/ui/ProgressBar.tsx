import React from 'react';
import { Progress } from './Progress';

interface ProgressBarProps {
  label: string;
  used: number;
  total: number;
  unit?: string;
  showPercent?: boolean;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  label,
  used,
  total,
  unit = '',
  showPercent = true,
}) => {
  const tbDisplay =
    unit === 'GB' && total >= 1000
      ? total >= 2400
        ? '2.5 TB'
        : `${(total / 1000).toFixed(1)} TB`
      : null;

  const detail = `${used} / ${total}${unit ? ` ${unit}` : ''}${tbDisplay ? ` (${tbDisplay})` : ''}`;

  return (
    <Progress
      label={label}
      value={used}
      max={total}
      detail={detail}
      showPercent={showPercent}
      tone="auto"
      size="sm"
    />
  );
};
