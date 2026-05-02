export type VibeComponentType =
  | 'navbar'
  | 'hero'
  | 'text'
  | 'gallery'
  | 'pricing'
  | 'testimonials'
  | 'faq'
  | 'cta'
  | 'contact'
  | 'footer';

export type VibeComponentProps = {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  body?: string;
  buttonText?: string;
  buttonAction?: 'none' | 'page' | 'url' | 'email' | 'contact';
  buttonTarget?: string;
  titleFont?: string;
  bodyFont?: string;
  buttonFont?: string;
  backgroundColor?: string;
  textColor?: string;
  accentColor?: string;
  imageUrl?: string;
  imageUrls?: string[];
  email?: string;
  items?: string[];
  navItems?: Array<{
    label: string;
    action: 'none' | 'page' | 'url' | 'email' | 'contact';
    target?: string;
  }>;
  plans?: Array<{
    id: string;
    name: string;
    price: string;
    description: string;
    features: string[];
    buttonText: string;
    buttonAction: 'none' | 'page' | 'url' | 'email' | 'contact';
    buttonTarget?: string;
    highlighted?: boolean;
  }>;
  price?: string;
  secondaryText?: string;
};

export type VibeComponent = {
  id: string;
  type: VibeComponentType;
  props: VibeComponentProps;
};

export type VibePage = {
  id: string;
  name: string;
  slug: string;
  seoTitle?: string;
  seoDescription?: string;
  backgroundColor?: string;
  showInNavigation?: boolean;
  components: VibeComponent[];
};

export type VibeWebsiteState = {
  schemaVersion: 1;
  projectId: string;
  ownerId: string;
  name: string;
  siteSlug: string;
  homepageId: string;
  pages: VibePage[];
  published: boolean;
  publishedAt?: string;
  updatedAt: string;
};

export type VibeProjectRecord = {
  ItemId?: string;
  itemId?: string;
  ProjectId?: string;
  OwnerId?: string;
  Name?: string;
  Slug?: string;
  SiteJson?: string;
  IsPublished?: boolean;
  CreatedBy?: string;
  LastUpdatedDate?: string;
};

export type VibeGatewayResult = {
  itemId?: string;
  totalImpactedData?: number;
  acknowledged?: boolean;
};

export type VibeContactSubmission = {
  id: string;
  projectId: string;
  pageSlug: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
};
