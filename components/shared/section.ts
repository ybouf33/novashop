/**
 * Shared prop for the home-page sections.
 *
 * Each section normally supplies its own page gutter
 * (`max-w-[1340px] mx-auto px-4 …`) because on the marketing home page it *is*
 * the page. Inside the signed-in dashboard the surrounding column already owns
 * the gutter, so `bare` drops it rather than nesting padding inside padding.
 */
export interface SectionProps {
  bare?: boolean;
}
