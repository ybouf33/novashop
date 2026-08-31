'use client';

import React, { useState } from 'react';
import { Camera, Check, Sparkles, Upload, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useT } from '@/context/LocaleContext';

export const AVATAR_PRESETS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=250',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=250',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=250',
  'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=250',
  'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=250',
  'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&q=80&w=250',
  'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=250',
];

interface AvatarPickerProps {
  currentAvatar?: string;
  initials?: string;
  onSelect: (avatarUrl: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

export function AvatarPicker({
  currentAvatar = '',
  initials = 'NS',
  onSelect,
  isOpen,
  onClose,
}: AvatarPickerProps) {
  const t = useT();
  const [customUrl, setCustomUrl] = useState('');
  const [selected, setSelected] = useState(currentAvatar);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        alert('File size must be under 2MB');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setSelected(result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = () => {
    const finalAvatar = customUrl.trim() ? customUrl.trim() : selected;
    onSelect(finalAvatar);
    onClose();
  };

  const handleClear = () => {
    setSelected('');
    setCustomUrl('');
    onSelect('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-md rounded-[2.5rem] p-6 sm:p-8 shadow-2xl border border-slate-100 space-y-6 relative overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center">
              <Camera className="w-4 h-4" />
            </div>
            <h3 className="text-lg font-black text-slate-900 tracking-tight">
              {t('profile.chooseAvatar')}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current Preview */}
        <div className="flex items-center gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100">
          <div className="relative w-16 h-16 rounded-2xl overflow-hidden shrink-0 ring-2 ring-purple-500/20 shadow-sm">
            {selected || customUrl ? (
              <img
                src={customUrl || selected}
                alt="Avatar preview"
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-500 to-indigo-600 text-white font-black text-xl">
                {initials}
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-slate-900">{t('profile.preview')}</p>
            <p className="text-xs text-slate-400 font-medium">
              {selected || customUrl ? t('profile.customAvatarSelected') : t('profile.defaultInitials')}
            </p>
          </div>
          {(selected || currentAvatar) && (
            <button
              type="button"
              onClick={handleClear}
              className="text-xs font-bold text-rose-500 hover:underline px-2"
            >
              {t('profile.removeAvatar')}
            </button>
          )}
        </div>

        {/* Preset Options */}
        <div className="space-y-2.5">
          <label className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-purple-600" />
            {t('profile.presetAvatars')}
          </label>
          <div className="grid grid-cols-4 gap-3">
            {AVATAR_PRESETS.map((preset, idx) => {
              const isChosen = selected === preset && !customUrl;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setSelected(preset);
                    setCustomUrl('');
                  }}
                  className={cn(
                    'relative aspect-square rounded-2xl overflow-hidden border-2 transition-all group',
                    isChosen
                      ? 'border-purple-600 ring-4 ring-purple-100 scale-105 shadow-md'
                      : 'border-slate-100 hover:border-purple-200'
                  )}
                >
                  <img src={preset} alt="" className="w-full h-full object-cover group-hover:scale-110 transition-transform" />
                  {isChosen && (
                    <div className="absolute inset-0 bg-purple-600/30 flex items-center justify-center">
                      <div className="w-6 h-6 rounded-full bg-purple-600 text-white flex items-center justify-center shadow-sm">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Upload or URL */}
        <div className="space-y-3 pt-2">
          <label className="text-xs font-bold text-slate-600 flex items-center justify-between">
            <span>{t('profile.uploadOrUrl')}</span>
            <label className="text-xs font-bold text-purple-600 hover:underline cursor-pointer flex items-center gap-1">
              <Upload className="w-3 h-3" />
              {t('profile.uploadImage')}
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </label>
          <input
            type="url"
            placeholder="https://example.com/avatar.jpg"
            value={customUrl}
            onChange={(e) => {
              setCustomUrl(e.target.value);
              if (e.target.value) setSelected(e.target.value);
            }}
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-600/20 focus:border-purple-600 transition-all"
          />
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 px-4 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition-colors"
          >
            {t('ui.cancel')}
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex-1 py-3 px-4 rounded-xl bg-purple-600 text-white font-bold text-xs hover:bg-purple-700 transition-all shadow-md shadow-purple-200 active:scale-95"
          >
            {t('profile.applyAvatar')}
          </button>
        </div>
      </div>
    </div>
  );
}
