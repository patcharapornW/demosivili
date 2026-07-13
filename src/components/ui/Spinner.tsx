import React from 'react';

interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
}

export const Spinner: React.FC<SpinnerProps> = ({ size = 'md', label }) => {
  const sizeMap = { sm: '24px', md: '40px', lg: '56px' };
  return (
    <div className="spinner-container">
      <div
        className="spinner"
        style={{ width: sizeMap[size], height: sizeMap[size] }}
      />
      {label && <p className="spinner-label">{label}</p>}
    </div>
  );
};
