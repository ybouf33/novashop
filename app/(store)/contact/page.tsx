'use client';

import React from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { NewsletterBanner } from '@/components/shared/NewsletterBanner';
import { TrustBadges } from '@/components/shared/TrustBadges';
import {
  ChevronRight,
  Mail,
  Phone,
  MapPin,
  Clock,
  Send,
  MessageSquare,
  Headphones,
  ArrowRight
} from 'lucide-react';
import { motion } from 'motion/react';

export default function ContactPage() {
  return (
    <div className="flex flex-col min-h-screen bg-white">
      <Navbar minimal={false} />

      <main className="flex-grow">

        {/* Simple Header */}
        <section className="bg-slate-50 py-16 sm:py-24">
          <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
             <motion.div
               initial={{ opacity: 0, scale: 0.9 }}
               animate={{ opacity: 1, scale: 1 }}
               className="w-16 h-16 bg-purple-100 text-purple-600 rounded-3xl flex items-center justify-center mx-auto mb-6"
             >
                <Headphones className="w-8 h-8" />
             </motion.div>
             <h1 className="text-4xl sm:text-5xl font-black text-slate-900 tracking-tight">How Can We Help?</h1>
             <p className="text-slate-400 text-lg font-medium max-w-2xl mx-auto">
                Whether you have a question about an order, a product, or just want to say hi, our team is always here for you.
             </p>
          </div>
        </section>

        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 -mt-12 mb-32">
           <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">

              {/* Sidebar Info */}
              <div className="space-y-6">
                 {[
                   { icon: Mail, title: 'Email Us', val: 'support@novashop.id', desc: 'Response within 24 hours' },
                   { icon: Phone, title: 'Call Us', val: '+62 800 123 4567', desc: 'Mon - Fri, 9am - 6pm' },
                   { icon: MapPin, title: 'Visit Us', val: 'Nova Tower, Jakarta', desc: '10th Floor, Kuningan District' }
                 ].map((item, i) => (
                   <div key={i} className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-md transition-all space-y-4">
                      <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-purple-600">
                         <item.icon className="w-6 h-6" />
                      </div>
                      <div>
                         <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest">{item.title}</h3>
                         <p className="text-lg font-bold text-slate-900 mt-1">{item.val}</p>
                         <p className="text-xs text-slate-400 font-medium mt-1">{item.desc}</p>
                      </div>
                   </div>
                 ))}
              </div>

              {/* Contact Form */}
              <div className="lg:col-span-2">
                 <div className="bg-white p-8 sm:p-12 rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-100/50 space-y-10">
                    <div className="flex items-center gap-4 border-b border-slate-50 pb-8">
                       <div className="w-12 h-12 bg-emerald-50 text-emerald-500 rounded-2xl flex items-center justify-center">
                          <MessageSquare className="w-6 h-6" />
                       </div>
                       <div>
                          <h2 className="text-2xl font-bold text-slate-900">Send a Message</h2>
                          <p className="text-sm text-slate-400 font-medium">We usually respond in less than 12 hours.</p>
                       </div>
                    </div>

                    <form className="space-y-6">
                       <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                          <div className="space-y-2">
                             <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Full Name</label>
                             <input type="text" placeholder="John Doe" className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-purple-600/10 focus:bg-white transition-all" />
                          </div>
                          <div className="space-y-2">
                             <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Email Address</label>
                             <input type="email" placeholder="john@example.com" className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-purple-600/10 focus:bg-white transition-all" />
                          </div>
                       </div>

                       <div className="space-y-2">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Subject</label>
                          <select className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-purple-600/10 focus:bg-white transition-all appearance-none cursor-pointer">
                             <option>General Inquiry</option>
                             <option>Order Status</option>
                             <option>Returns & Refunds</option>
                             <option>Partnership</option>
                          </select>
                       </div>

                       <div className="space-y-2">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Message</label>
                          <textarea rows={5} placeholder="How can we help you today?" className="w-full bg-slate-50 border border-slate-100 rounded-2xl px-6 py-4 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-purple-600/10 focus:bg-white transition-all resize-none"></textarea>
                       </div>

                       <button className="w-full sm:w-auto bg-purple-600 text-white px-10 py-4 rounded-[2rem] font-bold text-base shadow-xl shadow-purple-200 hover:bg-purple-700 transition-all flex items-center justify-center gap-3 group active:scale-95">
                          <span>Send Message</span>
                          <Send className="w-5 h-5 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                       </button>
                    </form>
                 </div>
              </div>
           </div>

           {/* FAQ Quick Link */}
           <div className="mt-20 bg-slate-900 rounded-[3rem] p-8 sm:p-12 flex flex-col md:flex-row items-center justify-between gap-8 overflow-hidden relative">
              <div className="absolute left-0 top-0 w-64 h-64 bg-purple-600/10 rounded-full blur-[80px]" />
              <div className="relative z-10 space-y-2 text-center md:text-left">
                 <h2 className="text-2xl sm:text-3xl font-black text-white">Have a quick question?</h2>
                 <p className="text-slate-400 font-medium">Check our frequently asked questions for instant answers.</p>
              </div>
              <Link href="/help" className="relative z-10 bg-white text-slate-900 px-8 py-4 rounded-full font-bold text-sm hover:bg-slate-50 transition-all flex items-center gap-2 group">
                 <span>Go to Help Center</span>
                 <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
           </div>

           <div className="mt-32">
              <TrustBadges />
           </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
