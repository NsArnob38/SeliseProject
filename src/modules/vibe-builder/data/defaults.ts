import { VibeComponent, VibeComponentType, VibePage, VibeWebsiteState } from '../types';

export const newId = (prefix = 'vibe') => {
  const random = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Date.now();
  return `${prefix}-${random}`;
};

export const slugify = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'page';

export const componentLabels: Record<VibeComponentType, string> = {
  navbar: 'Navbar',
  hero: 'Hero Section',
  text: 'Text Block',
  gallery: 'Image Gallery',
  pricing: 'Pricing',
  testimonials: 'Testimonials',
  faq: 'FAQ',
  cta: 'Call to Action',
  contact: 'Contact Form',
  footer: 'Footer',
};

export const vibeFontOptions = [
  { label: 'Sans', value: 'Nunito Sans, sans-serif' },
  { label: 'Serif', value: 'Georgia, serif' },
  { label: 'Mono', value: 'Consolas, monospace' },
  { label: 'Modern', value: 'Arial, sans-serif' },
  { label: 'Classic', value: 'Trebuchet MS, sans-serif' },
  { label: 'Elegant', value: 'Times New Roman, serif' },
];

export const createComponent = (type: VibeComponentType): VibeComponent => {
  const base = {
    id: newId(type),
    type,
  };

  if (type === 'navbar') {
    return {
      ...base,
      props: {
        title: 'Vibe Studio',
        buttonText: 'Contact',
        buttonAction: 'contact',
        buttonTarget: 'contact',
        titleFont: 'Nunito Sans, sans-serif',
        bodyFont: 'Nunito Sans, sans-serif',
        buttonFont: 'Nunito Sans, sans-serif',
        backgroundColor: '#ffffff',
        textColor: '#0f172a',
        accentColor: '#06b6d4',
        items: ['Home', 'About', 'Services', 'Contact'],
        navItems: [
          { label: 'Home', action: 'page', target: 'home' },
          { label: 'About', action: 'page', target: 'about' },
          { label: 'Services', action: 'page', target: 'services' },
          { label: 'Contact', action: 'contact', target: 'contact' },
        ],
      },
    };
  }

  if (type === 'hero') {
    return {
      ...base,
      props: {
        eyebrow: 'VibeBuilder Launch',
        title: 'Build a polished website without code',
        subtitle: 'Drag blocks, tune the content, publish the JSON-powered site instantly.',
        buttonText: 'Start building',
        buttonAction: 'contact',
        buttonTarget: 'contact',
        titleFont: 'Nunito Sans, sans-serif',
        bodyFont: 'Nunito Sans, sans-serif',
        buttonFont: 'Nunito Sans, sans-serif',
        backgroundColor: '#111827',
        textColor: '#ffffff',
        accentColor: '#38bdf8',
      },
    };
  }

  if (type === 'text') {
    return {
      ...base,
      props: {
        title: 'Tell your story',
        body: 'Use this space for service details, company values, product benefits, or page copy.',
        titleFont: 'Nunito Sans, sans-serif',
        bodyFont: 'Nunito Sans, sans-serif',
        backgroundColor: '#ffffff',
        textColor: '#111827',
      },
    };
  }

  if (type === 'gallery') {
    return {
      ...base,
      props: {
        title: 'Gallery',
        body: 'Upload images to the SELISE Media Block and show them here.',
        imageUrls: [],
        titleFont: 'Nunito Sans, sans-serif',
        bodyFont: 'Nunito Sans, sans-serif',
        backgroundColor: '#f8fafc',
        textColor: '#0f172a',
      },
    };
  }

  if (type === 'pricing') {
    return {
      ...base,
      props: {
        title: 'Simple pricing',
        body: 'Everything you need to launch a polished online presence.',
        price: '$49/mo',
        buttonText: 'Choose plan',
        buttonAction: 'page',
        buttonTarget: 'pricing',
        titleFont: 'Nunito Sans, sans-serif',
        bodyFont: 'Nunito Sans, sans-serif',
        buttonFont: 'Nunito Sans, sans-serif',
        backgroundColor: '#ffffff',
        textColor: '#0f172a',
        accentColor: '#7c3aed',
        items: ['Unlimited pages', 'Media hosting', 'Contact forms', 'Fast publishing'],
        plans: [
          {
            id: 'starter',
            name: 'Starter',
            price: '$19/mo',
            description: 'For simple landing pages and portfolios.',
            features: ['3 pages', 'Media uploads', 'Contact form'],
            buttonText: 'Choose Starter',
            buttonAction: 'page',
            buttonTarget: 'pricing',
          },
          {
            id: 'growth',
            name: 'Growth',
            price: '$49/mo',
            description: 'For growing teams that need more sections.',
            features: ['Unlimited pages', 'Media hosting', 'Contact submissions', 'Priority publishing'],
            buttonText: 'Choose Growth',
            buttonAction: 'page',
            buttonTarget: 'pricing',
            highlighted: true,
          },
        ],
      },
    };
  }

  if (type === 'testimonials') {
    return {
      ...base,
      props: {
        title: 'Loved by teams',
        body: 'VibeBuilder helped us ship a campaign site in one afternoon.',
        secondaryText: 'Alex Morgan, Founder',
        titleFont: 'Nunito Sans, sans-serif',
        bodyFont: 'Nunito Sans, sans-serif',
        backgroundColor: '#f8fafc',
        textColor: '#0f172a',
        accentColor: '#f97316',
      },
    };
  }

  if (type === 'faq') {
    return {
      ...base,
      props: {
        title: 'Frequently asked questions',
        body: 'How fast can I publish?\nYou can publish as soon as your pages are ready.\n\nCan I upload images?\nYes, images are sent to the SELISE Media Block.',
        titleFont: 'Nunito Sans, sans-serif',
        bodyFont: 'Nunito Sans, sans-serif',
        backgroundColor: '#ffffff',
        textColor: '#111827',
        accentColor: '#0891b2',
      },
    };
  }

  if (type === 'cta') {
    return {
      ...base,
      props: {
        eyebrow: 'Ready when you are',
        title: 'Launch your next site today',
        body: 'Turn ideas into a live multi-page website with a few clicks.',
        buttonText: 'Get started',
        buttonAction: 'contact',
        buttonTarget: 'contact',
        titleFont: 'Nunito Sans, sans-serif',
        bodyFont: 'Nunito Sans, sans-serif',
        buttonFont: 'Nunito Sans, sans-serif',
        backgroundColor: '#0f172a',
        textColor: '#ffffff',
        accentColor: '#22d3ee',
      },
    };
  }

  if (type === 'footer') {
    return {
      ...base,
      props: {
        title: 'Vibe Studio',
        body: 'Built with VibeBuilder and SELISE Blocks.',
        titleFont: 'Nunito Sans, sans-serif',
        bodyFont: 'Nunito Sans, sans-serif',
        backgroundColor: '#020617',
        textColor: '#e2e8f0',
        accentColor: '#38bdf8',
      },
    };
  }

  return {
    ...base,
    props: {
      title: 'Contact us',
      body: 'Ready to work together? Send us a message and we will respond soon.',
      email: 'hello@example.com',
      titleFont: 'Nunito Sans, sans-serif',
      bodyFont: 'Nunito Sans, sans-serif',
      buttonFont: 'Nunito Sans, sans-serif',
      backgroundColor: '#ecfeff',
      textColor: '#164e63',
      accentColor: '#0891b2',
    },
  };
};

export const createPage = (name: string): VibePage => ({
  id: newId('page'),
  name,
  slug: slugify(name),
  seoTitle: name,
  seoDescription: `${name} page built with VibeBuilder`,
  backgroundColor: '#f8fafc',
  showInNavigation: true,
  components: name.toLowerCase() === 'home' ? [createComponent('hero'), createComponent('text')] : [],
});

export const createWebsiteState = (ownerId: string): VibeWebsiteState => {
  const projectId = newId('project');
  const pages = [createPage('Home'), createPage('About')];
  return {
    schemaVersion: 1,
    projectId,
    ownerId,
    name: 'My Vibe Site',
    siteSlug: slugify('My Vibe Site'),
    pages,
    homepageId: pages[0].id,
    published: false,
    updatedAt: new Date().toISOString(),
  };
};
