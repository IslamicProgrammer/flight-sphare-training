import React from 'react';
import companyLogo from '@/assets/company-logo.png';

interface CompanyHeaderProps {
  className?: string;
  title?: string;
  documentNumber?: string;
  onNumberChange?: (value: string) => void;
}

const CompanyHeader: React.FC<CompanyHeaderProps> = ({
  className = '',
  title = 'ЗАДАНИЯ НА ТРЕНИРОВКУ ППЧЛЭ',
  documentNumber = 'MF.FLT3-03-01',
  onNumberChange,
}) => (
  <div className={`${className}`}>
    <div className="flex items-center justify-between px-4 py-3">
      {/* Left: Document number (editable when handler provided) */}
      <div className="text-base font-bold tracking-wide whitespace-nowrap">
        {onNumberChange ? (
          <input
            value={documentNumber}
            onChange={(e) => onNumberChange(e.target.value)}
            className="bg-transparent border-b border-dashed border-gray-400 focus:border-primary outline-none text-base font-bold tracking-wide w-40 px-1"
            aria-label="Номер документа"
          />
        ) : (
          documentNumber
        )}
      </div>
      {/* Center: Logo */}
      <div className="flex items-center justify-center">
        <img src={companyLogo} alt="CentrumAir / My Freighter" className="h-12 object-contain" />
      </div>
      {/* Right: Title */}
      <div className="text-base font-bold tracking-wide text-right whitespace-nowrap">
        {title}
      </div>
    </div>
    {/* Red line */}
    <div className="h-[3px] bg-red-600 mx-2" />
  </div>
);

export default CompanyHeader;
