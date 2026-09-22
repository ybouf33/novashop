'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Briefcase, MapPin, Sparkles, Wifi } from 'lucide-react';
import { ContentPage, ContentSectionBlock } from '@/components/ui/ContentPage';
import {
  CAREER_PERKS,
  JOB_OPENINGS,
  type JobOpening,
} from '@/lib/content';
import { cn } from '@/lib/utils';

const SECTIONS = [
  { id: 'openings', label: 'Open roles' },
  { id: 'perks', label: 'Perks' },
  { id: 'process', label: 'Hiring process' },
];

const TEAMS = ['All', ...new Set(JOB_OPENINGS.map((job) => job.team))] as const;
const TYPES = ['All', ...new Set(JOB_OPENINGS.map((job) => job.type))] as const;

const HERO_STATS = [
  { value: `${JOB_OPENINGS.length}`, label: 'Open roles' },
  { value: '5', label: 'Teams hiring' },
  { value: '180+', label: 'People at VegasTech' },
];

const PROCESS = [
  {
    title: 'Application',
    body: 'A real person reads it. You hear back within five working days either way — no silent rejections.',
  },
  {
    title: 'Intro call — 30 minutes',
    body: 'A conversation about what you want next and what the role actually involves. Ask us anything.',
  },
  {
    title: 'Craft interview — 90 minutes',
    body: 'Practical work in your discipline, based on problems we genuinely have. No whiteboard algorithm puzzles.',
  },
  {
    title: 'Team conversation',
    body: 'Meet two people you would work with daily, plus your future manager. We pay for take-home work.',
  },
  {
    title: 'Offer',
    body: 'Salary band shared up front, decision within 48 hours, and we will talk you through how we got to the number.',
  },
];

export function CareersView() {
  const [team, setTeam] = useState<(typeof TEAMS)[number]>('All');
  const [type, setType] = useState<(typeof TYPES)[number]>('All');
  const [remoteOnly, setRemoteOnly] = useState(false);

  const openings = useMemo(
    () =>
      JOB_OPENINGS.filter(
        (job) =>
          (team === 'All' || job.team === team) &&
          (type === 'All' || job.type === type) &&
          (!remoteOnly || job.remote)
      ),
    [team, type, remoteOnly]
  );

  return (
    <ContentPage
      title="Build the shop you would want to buy from"
      subtitle="We are 180 people across four cities, hiring in engineering, design, operations, marketing and support."
      eyebrow="About VegasTech"
      icon={Briefcase}
      breadcrumb="Careers"
      sections={SECTIONS}
      hero={
        <ul className="grid grid-cols-3 gap-2">
          {HERO_STATS.map((stat) => (
            <li
              key={stat.label}
              className="rounded-2xl bg-white/12 px-3 py-3.5 text-center backdrop-blur-sm"
            >
              <p className="text-lg font-black tracking-tight text-white sm:text-xl">
                {stat.value}
              </p>
              <p className="mt-0.5 text-[10.5px] font-bold leading-tight text-purple-100">
                {stat.label}
              </p>
            </li>
          ))}
        </ul>
      }
    >
      <div className="space-y-11">
        <ContentSectionBlock
          id="openings"
          title="Open roles"
          description="Every posting shows its salary band on the application page. If none of these fit, send a speculative note — we keep good ones on file."
        >
          {/* Filters: snap-scroll rows on phones so nothing wraps into a tall block */}
          <div className="space-y-2.5">
            <FilterRow label="Team">
              {TEAMS.map((option) => (
                <Chip
                  key={option}
                  active={team === option}
                  onClick={() => setTeam(option)}
                >
                  {option}
                </Chip>
              ))}
            </FilterRow>
            <FilterRow label="Type">
              {TYPES.map((option) => (
                <Chip
                  key={option}
                  active={type === option}
                  onClick={() => setType(option)}
                >
                  {option}
                </Chip>
              ))}
              <Chip active={remoteOnly} onClick={() => setRemoteOnly((v) => !v)}>
                <Wifi className="h-3.5 w-3.5" />
                Remote only
              </Chip>
            </FilterRow>
          </div>

          <p className="mt-4 text-[12px] font-bold text-slate-400">
            {openings.length} {openings.length === 1 ? 'role' : 'roles'}
          </p>

          {openings.length ? (
            <ul className="mt-3 space-y-3">
              {openings.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </ul>
          ) : (
            <div className="mt-3 rounded-3xl border border-slate-100 bg-slate-50/60 px-5 py-10 text-center">
              <p className="text-[13.5px] font-black tracking-tight text-slate-900">
                Nothing open with those filters
              </p>
              <p className="mx-auto mt-1 max-w-sm text-[12.5px] font-medium leading-relaxed text-slate-400">
                Clear the filters to see every role, or send us a speculative
                application and we will get in touch when something fits.
              </p>
              <button
                type="button"
                onClick={() => {
                  setTeam('All');
                  setType('All');
                  setRemoteOnly(false);
                }}
                className="mt-4 min-h-11 rounded-full bg-purple-600 px-5 text-[13px] font-bold text-white transition-colors hover:bg-purple-700"
              >
                Show all roles
              </button>
            </div>
          )}
        </ContentSectionBlock>

        <ContentSectionBlock
          id="perks"
          title="What you get"
          description="No ping-pong tables in the list, because nobody chooses a job for a ping-pong table."
        >
          <ul className="grid gap-3 sm:grid-cols-2">
            {CAREER_PERKS.map((perk) => (
              <li
                key={perk.title}
                className="rounded-3xl border border-slate-100 bg-white p-4 sm:p-5"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                  <Sparkles className="h-4 w-4" />
                </span>
                <h3 className="mt-3 text-[13.5px] font-black tracking-tight text-slate-900">
                  {perk.title}
                </h3>
                <p className="mt-1 text-[12.5px] font-medium leading-relaxed text-slate-400">
                  {perk.body}
                </p>
              </li>
            ))}
          </ul>
        </ContentSectionBlock>

        <ContentSectionBlock
          id="process"
          title="How hiring works"
          description="Five steps, about two and a half weeks end to end, and you always know which step you are on."
        >
          <ol className="relative space-y-6 pl-8">
            <span
              className="absolute left-[11px] top-2 bottom-2 w-0.5 rounded-full bg-slate-100"
              aria-hidden="true"
            />
            {PROCESS.map((step, index) => (
              <li key={step.title} className="relative">
                <span
                  className="absolute -left-8 top-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-purple-600 text-[11px] font-black text-white ring-4 ring-white"
                  aria-hidden="true"
                >
                  {index + 1}
                </span>
                <p className="text-[13.5px] font-black tracking-tight text-slate-900">
                  {step.title}
                </p>
                <p className="mt-0.5 text-[12.5px] font-medium leading-relaxed text-slate-400">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>

          <div className="mt-6 flex flex-col gap-3 rounded-3xl bg-purple-50/70 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div>
              <p className="text-[13.5px] font-black tracking-tight text-slate-900">
                Nothing quite right?
              </p>
              <p className="mt-0.5 text-[12.5px] font-medium text-slate-500">
                Tell us what you would want to work on. We read every note.
              </p>
            </div>
            <Link
              href="/contact"
              className="flex min-h-11 items-center justify-center rounded-xl bg-purple-600 px-5 text-[13px] font-bold text-white transition-colors hover:bg-purple-700"
            >
              Get in touch
            </Link>
          </div>
        </ContentSectionBlock>
      </div>
    </ContentPage>
  );
}

/* ------------------------------------------------------------------- pieces */

function FilterRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="hidden w-12 shrink-0 text-[11px] font-black uppercase tracking-wider text-slate-400 sm:block">
        {label}
      </span>
      <div className="-mx-4 flex flex-1 gap-2 overflow-x-auto no-scrollbar px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {children}
      </div>
    </div>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-[12.5px] font-bold transition-colors',
        active
          ? 'border-purple-600 bg-purple-600 text-white'
          : 'border-slate-200 bg-white text-slate-500 hover:border-purple-200 hover:text-purple-600'
      )}
    >
      {children}
    </button>
  );
}

function JobCard({ job }: { job: JobOpening }) {
  return (
    <li className="group rounded-3xl border border-slate-100 bg-white p-4 transition-shadow hover:shadow-md sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-purple-50 px-2.5 py-1 text-[11px] font-black text-purple-700">
          {job.team}
        </span>
        <span className="rounded-full bg-slate-50 px-2.5 py-1 text-[11px] font-black text-slate-500">
          {job.type}
        </span>
        {job.remote && (
          <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-black text-emerald-700">
            <Wifi className="h-3 w-3" />
            Remote
          </span>
        )}
      </div>

      <h3 className="mt-2.5 text-[15px] font-black tracking-tight text-slate-900">
        {job.title}
      </h3>
      <p className="mt-1 flex items-center gap-1.5 text-[12px] font-bold text-slate-400">
        <MapPin className="h-3.5 w-3.5" />
        {job.location}
      </p>
      <p className="mt-2 text-[12.5px] font-medium leading-relaxed text-slate-500">
        {job.summary}
      </p>

      <Link
        href={`/contact?role=${encodeURIComponent(job.title)}`}
        className="mt-3.5 flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-slate-50 text-[13px] font-bold text-slate-700 transition-colors group-hover:bg-purple-600 group-hover:text-white sm:inline-flex sm:min-h-10 sm:px-5"
      >
        Apply for this role
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </li>
  );
}
