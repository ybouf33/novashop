import { ContentPage } from '@/components/ui/ContentPage';
import type { PageDraft } from '@/lib/managed-pages';
export function PageBody({ body }: { body: string }) {
  return <div className="space-y-4 break-words text-base leading-8 text-slate-600">{body.split(/\n\s*\n/).map((block, i) => block.startsWith('## ') ? <h2 key={i} className="pt-4 text-2xl font-bold text-slate-900">{block.slice(3)}</h2> : block.split('\n').every(line => line.startsWith('- ')) ? <ul key={i} className="list-disc space-y-2 ps-6">{block.split('\n').map((line, j) => <li key={j}>{line.slice(2)}</li>)}</ul> : <p key={i} className="whitespace-pre-line">{block}</p>)}</div>;
}
export function ManagedPage({ page }: { page: PageDraft }) {
  return <ContentPage title={page.title} subtitle={page.description}><article dir={page.locale === 'ar' ? 'rtl' : 'ltr'} className="mx-auto max-w-3xl py-10"><PageBody body={page.body} /></article></ContentPage>;
}
