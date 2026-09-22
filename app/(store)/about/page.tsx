'use client';

import React from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { NewsletterBanner } from '@/components/shared/NewsletterBanner';
import { TrustBadges } from '@/components/shared/TrustBadges';
import { ChevronRight, Sparkles, Heart, Globe, Award, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';

export default function AboutPage() {
   return (
      <div className="flex flex-col min-h-screen bg-white">
         <Navbar minimal={false} />

         <main className="flex-grow">

            {/* Hero Section */}
            <section className="relative h-[60vh] min-h-[400px] flex items-center justify-center overflow-hidden">
               <div className="absolute inset-0 z-0">
                  <img
                     src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&q=80&w=2000"
                     alt="Shop"
                     className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
               </div>

               <div className="relative z-10 max-w-4xl mx-auto px-4 text-center space-y-6">
                  <motion.div
                     initial={{ opacity: 0, y: 20 }}
                     animate={{ opacity: 1, y: 0 }}
                  >
                     <span className="inline-flex items-center gap-2 px-4 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs font-bold text-white uppercase tracking-widest border border-white/20 mb-4">
                        Since 2024
                     </span>
                     <h1 className="text-4xl sm:text-6xl font-black text-white tracking-tight leading-[1.1]">
                        Redefining the Way <br />
                        You Experience <span className="text-purple-400">Shopping.</span>
                     </h1>
                  </motion.div>
                  <motion.p
                     initial={{ opacity: 0, y: 20 }}
                     animate={{ opacity: 1, y: 0 }}
                     transition={{ delay: 0.1 }}
                     className="text-slate-200 text-lg sm:text-xl font-medium max-w-2xl mx-auto leading-relaxed"
                  >
                     VegasTech is more than just an e-commerce platform. We are a community of style enthusiasts, tech lovers, and trend-setters.
                  </motion.p>
               </div>
            </section>

            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-32">

               {/* Mission & Story */}
               <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-24 items-center mb-32">
                  <div className="space-y-8">
                     <div className="space-y-4">
                        <h2 className="text-sm font-black text-purple-600 uppercase tracking-[0.3em]">Our Story</h2>
                        <h3 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight leading-tight">
                           Crafted for Excellence, Built for You.
                        </h3>
                     </div>
                     <div className="space-y-6 text-slate-500 font-medium leading-relaxed text-lg">
                        <p>
                           Founded in the heart of Jakarta, VegasTech started with a simple idea: that high-quality fashion, beauty, and tech should be accessible to everyone, everywhere.
                        </p>
                        <p>
                           We've spent thousands of hours sourcing the finest products from global brands to ensure that every click you make on our platform leads to a package that sparks joy.
                        </p>
                     </div>
                     <div className="grid grid-cols-2 gap-8 pt-4">
                        <div>
                           <p className="text-3xl font-black text-slate-900">50k+</p>
                           <p className="text-sm font-bold text-slate-400">Happy Customers</p>
                        </div>
                        <div>
                           <p className="text-3xl font-black text-slate-900">200+</p>
                           <p className="text-sm font-bold text-slate-400">Premium Brands</p>
                        </div>
                     </div>
                  </div>

                  <div className="relative">
                     <div className="aspect-[4/5] rounded-[3rem] overflow-hidden shadow-2xl">
                        <img src="https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&q=80&w=1000" className="w-full h-full object-cover" alt="Service" />
                     </div>
                     <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-purple-600 rounded-[2.5rem] p-8 flex flex-col justify-end text-white shadow-2xl shadow-purple-200">
                        <Sparkles className="w-10 h-10 mb-4" />
                        <p className="font-bold text-sm leading-snug">Premium Quality Standards</p>
                     </div>
                  </div>
               </div>

               {/* Our Values */}
               <div className="space-y-16">
                  <div className="text-center max-w-2xl mx-auto space-y-4">
                     <h2 className="text-sm font-black text-purple-600 uppercase tracking-[0.3em]">Our Values</h2>
                     <h3 className="text-3xl sm:text-4xl font-black text-slate-900">What Drives VegasTech Every Day</h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                     {[
                        { icon: Heart, title: 'Customer Obsession', desc: 'We put our customers at the center of everything we do, ensuring a seamless experience from browsing to unboxing.' },
                        { icon: Globe, title: 'Global Sourcing', desc: "Our team travels the world to find the most innovative and stylish products that you won't find anywhere else." },
                        { icon: Award, title: 'Uncompromising Quality', desc: 'Every item on VegasTech goes through a rigorous quality check to meet our high standards for durability and design.' }
                     ].map((v, i) => (
                        <div key={i} className="bg-slate-50 p-10 rounded-[2.5rem] border border-slate-100 hover:bg-white hover:shadow-xl hover:shadow-slate-100 transition-all group">
                           <div className="w-16 h-16 bg-white rounded-3xl flex items-center justify-center text-purple-600 mb-8 shadow-sm group-hover:bg-purple-600 group-hover:text-white transition-all">
                              <v.icon className="w-8 h-8" />
                           </div>
                           <h4 className="text-xl font-bold text-slate-900 mb-4">{v.title}</h4>
                           <p className="text-slate-500 font-medium leading-relaxed">{v.desc}</p>
                        </div>
                     ))}
                  </div>
               </div>

               {/* Join Our Community CTA */}
               <div className="mt-32 relative rounded-[3rem] bg-slate-900 p-10 sm:p-20 text-center overflow-hidden">
                  <div className="absolute top-0 right-0 w-80 h-80 bg-purple-600/20 rounded-full blur-[100px]" />
                  <div className="relative z-10 space-y-8">
                     <h2 className="text-3xl sm:text-5xl font-black text-white leading-tight">Ready to Find Your Next <br /> Favorite Item?</h2>
                     <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                        <Link href="/deals" className="bg-purple-600 text-white px-10 py-4 rounded-full font-bold text-base shadow-xl shadow-purple-900/40 hover:bg-purple-700 transition-all flex items-center gap-2 group">
                           <span>Start Shopping Now</span>
                           <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                        </Link>
                        <Link href="/contact" className="text-white font-bold hover:text-purple-400 transition-colors py-4 px-8">Contact Our Team</Link>
                     </div>
                  </div>
               </div>

               {/* Trust Badges */}
               <div className="mt-32">
                  <TrustBadges />
               </div>

               {/* Newsletter */}
               <div className="mt-20">
                  <NewsletterBanner />
               </div>

            </div>
         </main>

         <Footer />
      </div>
   );
}
