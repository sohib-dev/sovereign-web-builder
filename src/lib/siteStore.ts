export interface PublishedSiteRecord {
  slug: string;
  title: string;
  html: string;
  css: string;
  js: string;
  createdAt: string;
}

const globalForSiteStore = globalThis as unknown as {
  __publishedSitesStore?: Map<string, PublishedSiteRecord>;
};

export const publishedSitesStore: Map<string, PublishedSiteRecord> =
  globalForSiteStore.__publishedSitesStore ?? new Map<string, PublishedSiteRecord>();

if (process.env.NODE_ENV !== "production") {
  globalForSiteStore.__publishedSitesStore = publishedSitesStore;
}
