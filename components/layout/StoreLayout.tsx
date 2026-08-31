'use client';

import React from 'react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';

interface StoreLayoutProps {
  children: React.ReactNode;
}

export function StoreLayout({ children }: StoreLayoutProps) {
  return (
    <div className="min-h-screen bg-white flex flex-col antialiased selection:bg-purple-500 selection:text-white">
      <Navbar />
      <main className="flex-grow">
        {children}
      </main>
      <Footer />
    </div>
  );
}
