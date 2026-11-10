import React from 'react';

export interface SnippetBoxProps {
  className?: string;
  children: React.ReactNode;
}

/**
 * Stage layout wrapper for Storybook `DocVariantItem.render()`.
 * `extractVariantCode` extracts the inner JSX between `<SnippetBox>` and `</SnippetBox>`.
 */
export const SnippetBox: React.FC<SnippetBoxProps> = ({ className, children }) =>
  className ? <div className={className}>{children}</div> : <>{children}</>;
