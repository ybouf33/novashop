'use client';

import React from 'react';
import * as LucideIcons from 'lucide-react';
import { LucideIcon } from 'lucide-react';

interface DynamicIconProps {
  name: string;
  className?: string;
  fallback?: string;
}

/**
 * Renders a Lucide icon by its string name or an image if the name is a URL.
 */
export function DynamicIcon({ name, className, fallback }: DynamicIconProps) {
  const iconName = name || fallback;

  if (!iconName) return null;

  // If it looks like a URL, render an image
  if (iconName.startsWith('http') || iconName.startsWith('/') || iconName.includes('.')) {
    return <img src={iconName} alt="" className={className} />;
  }

  // Otherwise try to find it in Lucide
  const Icon = (LucideIcons as any)[iconName];

  if (Icon) {
    return <Icon className={className} />;
  }

  return null;
}
