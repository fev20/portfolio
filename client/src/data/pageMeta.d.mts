import type { Locale } from "./catalog.mjs";
export type PageInfo = {
  href: string;
  title: string;
  summary: string;
  image: string;
  locale: Locale;
  alternate: string;
};
export const siteOrigin: string;
export const locales: Locale[];
export function publicPages(locale: Locale): PageInfo[];
export function pageMeta(pathname: string): PageInfo | undefined;
