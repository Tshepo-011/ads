export type AdPlacementId =
  | 'homepage-top'
  | 'homepage-mid'
  | 'article-top'
  | 'article-in-content'
  | 'article-bottom'
  | 'sidebar-top'
  | 'sidebar-mid'
  | 'sidebar-sticky'
  | 'mobile-sticky-footer'
  | 'popunder-script'
  | 'social-bar-script';

export type AdPlacementType =
  | 'banner'
  | 'native'
  | 'sidebar'
  | 'mobile-sticky'
  | 'script';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
}

export interface Article {
  id: string;
  title: string;
  slug: string;
  description: string;
  content: string;
  featuredImage: string;
  imageCaption?: string;
  categorySlug: string;
  author: string;
  publishedAt: string;
  updatedAt: string;
  readTimeMinutes: number;
  status: 'published' | 'draft';
  isTrending: boolean;
  isFeatured: boolean;
  views: number;
  seoTitle: string;
  seoDescription: string;
  tags: string[];
}

export interface AdPlacement {
  id: AdPlacementId;
  name: string;
  description: string;
  placementType: AdPlacementType;
  dimensions: string;
  enabled: boolean;
  scriptUrl: string;
  atOptionsKey: string;
  width: number;
  height: number;
  containerId: string;
  rawCode: string;
  impressions: number;
}

export interface SiteSettings {
  siteName: string;
  tagline: string;
  siteDescription: string;
  googleAnalyticsId: string;
  contactEmail: string;
  twitterHandle: string;
  facebookUrl: string;
  instagramUrl: string;
  cookieConsentEnabled: boolean;
  cookieConsentText: string;
  adsTxtContent: string;
}

export interface DailyTrafficPoint {
  date: string;
  views: number;
  adImpressions: number;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface PublicBootstrapData {
  settings: SiteSettings;
  categories: Category[];
  articles: Article[];
  ads: AdPlacement[];
}

export interface AdminAnalyticsSummary {
  totalViews: number;
  todayViews: number;
  totalAdImpressions: number;
  publishedCount: number;
  draftCount: number;
  unreadMessages: number;
  dailyHistory: DailyTrafficPoint[];
  topArticles: Array<{
    id: string;
    title: string;
    slug: string;
    categorySlug: string;
    views: number;
    publishedAt: string;
  }>;
  categoryBreakdown: Array<{
    slug: string;
    name: string;
    articleCount: number;
    totalViews: number;
  }>;
}
