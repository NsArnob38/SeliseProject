import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { DndContext, DragEndEvent, PointerSensor, closestCenter, useDraggable, useDroppable, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  FileText,
  GalleryVerticalEnd,
  ImageIcon,
  LayoutGrid,
  LayoutPanelTop,
  Megaphone,
  MessageSquareQuote,
  Paintbrush,
  PanelBottom,
  Pointer,
  Settings2,
  ShieldQuestion,
  Sparkles,
  Type,
  Upload,
  type LucideIcon,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { createComponent, createPage, componentLabels, createWebsiteState, slugify, vibeFontOptions } from '../data/defaults';
import { fetchCurrentUserProject, getAuthenticatedUserId, listContactSubmissions, saveProject } from '../services/vibe-builder.service';
import { uploadVibeImage } from '../services/media.service';
import { VibeComponent, VibeComponentProps, VibeComponentType, VibePage, VibeWebsiteState } from '../types';
import { VibeComponentRenderer } from '../components/vibe-renderer';

const libraryTypes: VibeComponentType[] = ['navbar', 'hero', 'text', 'gallery', 'pricing', 'testimonials', 'faq', 'cta', 'contact', 'footer'];

const statusText = {
  idle: 'Saved',
  dirty: 'Unsaved changes',
  saving: 'Saving...',
  error: 'Local draft',
};

const componentIcons: Record<VibeComponentType, LucideIcon> = {
  navbar: LayoutPanelTop,
  hero: Sparkles,
  text: Type,
  gallery: ImageIcon,
  pricing: LayoutGrid,
  testimonials: MessageSquareQuote,
  faq: ShieldQuestion,
  cta: Megaphone,
  contact: FileText,
  footer: PanelBottom,
};

const stopEditorKeyPropagation = (event: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
  event.stopPropagation();
};

const friendlyGatewayError = (message: string) => {
  if (message.includes('getVibeBuilderProjects') || message.includes('VibeBuilderProject')) {
    return 'Using local browser storage until the VibeBuilderProject schema is added to Data Gateway.';
  }

  if (message.includes('timed out')) {
    return 'Data Gateway took too long to respond, so this draft is saved locally in your browser.';
  }

  return 'Could not connect to SELISE Data Gateway, so this draft is saved locally in your browser.';
};

const ensureWebsiteHasPages = (website: VibeWebsiteState): VibeWebsiteState => {
  if (website.pages.length) return website;

  const homePage = createPage('Home');
  return {
    ...website,
    pages: [homePage],
    homepageId: website.homepageId || homePage.id,
    updatedAt: new Date().toISOString(),
  };
};

const PanelSection = ({
  title,
  description,
  icon: Icon,
  children,
}: {
  title: string;
  description?: string;
  icon: LucideIcon;
  children: React.ReactNode;
}) => (
  <section className="rounded-2xl border border-slate-200 bg-slate-50/75 p-4">
    <div className="mb-4 flex items-start gap-3 border-b border-slate-200/80 pb-3">
      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white text-slate-500 shadow-sm">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <h4 className="text-sm font-black text-slate-900">{title}</h4>
        {description && <p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>}
      </div>
    </div>
    <div className="grid gap-3">{children}</div>
  </section>
);

const LibraryTile = ({ type }: { type: VibeComponentType }) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `library-${type}`,
    data: { kind: 'library', type },
  });
  const Icon = componentIcons[type];

  return (
    <button
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform) }}
      className={`group w-full rounded-2xl border border-slate-200/80 bg-white/95 p-4 text-left shadow-[0_8px_24px_rgba(15,23,42,0.04)] transition hover:-translate-y-0.5 hover:border-cyan-200 hover:bg-cyan-50/40 hover:shadow-[0_14px_30px_rgba(34,211,238,0.08)] ${isDragging ? 'opacity-50' : ''}`}
      {...listeners}
      {...attributes}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-500 transition group-hover:bg-cyan-100 group-hover:text-cyan-700">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-black text-slate-950">{componentLabels[type]}</div>
            <div className="mt-1 text-xs text-slate-500">Drag into canvas</div>
          </div>
        </div>
        <div className="grid h-9 w-9 place-items-center rounded-xl bg-slate-100 text-sm font-black text-slate-400 transition group-hover:bg-cyan-100 group-hover:text-cyan-700">+</div>
      </div>
    </button>
  );
};

const CanvasDropZone = ({ children }: { children: React.ReactNode }) => {
  const { setNodeRef, isOver } = useDroppable({ id: 'canvas-dropzone' });
  return (
    <div ref={setNodeRef} className={`min-h-[calc(100vh-230px)] rounded-[1.75rem] border border-dashed p-3 transition md:p-5 ${isOver ? 'border-cyan-300 bg-cyan-50/70 shadow-inner' : 'border-slate-200 bg-slate-50/80'}`}>
      {children}
    </div>
  );
};

const SortableCanvasItem = ({ component, selected, onSelect, onDelete }: { component: VibeComponent; selected: boolean; onSelect: (id: string) => void; onDelete: (id: string) => void }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: component.id,
    data: { kind: 'canvas' },
  });

  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={`group relative ${isDragging ? 'z-10 opacity-60' : ''}`}>
      <div className="absolute right-4 top-4 z-10 flex gap-2 opacity-0 transition group-hover:opacity-100">
        <button className="rounded-full border border-slate-200 bg-white/95 px-3 py-1 text-xs font-bold text-slate-600 shadow-sm backdrop-blur" {...attributes} {...listeners}>Move</button>
        <button className="rounded-full border border-rose-200 bg-white/95 px-3 py-1 text-xs font-bold text-rose-600 shadow-sm backdrop-blur" onClick={() => onDelete(component.id)}>Delete</button>
      </div>
      <VibeComponentRenderer component={component} selected={selected} onSelect={onSelect} />
    </div>
  );
};

const Field = ({ label, value, onChange, multiline, type = 'text' }: { label: string; value?: string; onChange: (value: string) => void; multiline?: boolean; type?: string }) => (
  <label className="grid gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500">
    {label}
    {multiline ? (
      <textarea className="min-h-24 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium normal-case tracking-normal text-slate-900 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100" value={value || ''} onKeyDown={stopEditorKeyPropagation} onChange={(event) => onChange(event.target.value)} />
    ) : (
      <input type={type} className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium normal-case tracking-normal text-slate-900 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100" value={value || ''} onKeyDown={stopEditorKeyPropagation} onChange={(event) => onChange(event.target.value)} />
    )}
  </label>
);

const FontField = ({
  label,
  value,
  onChange,
}: {
  label: string;
  value?: string;
  onChange: (value: string) => void;
}) => (
  <label className="grid gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500">
    {label}
    <select
      className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium normal-case tracking-normal text-slate-900 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
      value={value || 'Nunito Sans, sans-serif'}
      onKeyDown={stopEditorKeyPropagation}
      onChange={(event) => onChange(event.target.value)}
    >
      {vibeFontOptions.map((option) => (
        <option key={option.value} value={option.value}>{option.label}</option>
      ))}
    </select>
  </label>
);

const ButtonActionFields = ({ props, pages, onChange }: { props: VibeComponentProps; pages: VibePage[]; onChange: (props: Partial<VibeComponentProps>) => void }) => (
  <div className="grid gap-3 rounded-2xl bg-slate-50 p-3">
    <label className="grid gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">
      Button Action
      <select
        className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium normal-case tracking-normal text-slate-900 outline-none focus:border-cyan-400"
        value={props.buttonAction || 'none'}
        onKeyDown={stopEditorKeyPropagation}
        onChange={(event) => onChange({ buttonAction: event.target.value as VibeComponentProps['buttonAction'] })}
      >
        <option value="none">Do nothing</option>
        <option value="contact">Scroll to contact</option>
        <option value="page">Go to page slug</option>
        <option value="url">Open URL</option>
        <option value="email">Send email</option>
      </select>
    </label>
    {props.buttonAction && props.buttonAction !== 'none' && props.buttonAction !== 'contact' && (
      props.buttonAction === 'page' ? (
        <label className="grid gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">
          Page
          <select
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium normal-case tracking-normal text-slate-900 outline-none focus:border-cyan-400"
            value={props.buttonTarget || ''}
            onKeyDown={stopEditorKeyPropagation}
            onChange={(event) => onChange({ buttonTarget: event.target.value })}
          >
            <option value="">Select a page</option>
            {pages.map((page) => (
              <option key={page.id} value={page.slug}>{page.name} (/{page.slug})</option>
            ))}
          </select>
        </label>
      ) : (
        <Field
          label={props.buttonAction === 'email' ? 'Target email' : 'Target URL'}
          value={props.buttonTarget}
          onChange={(value) => onChange({ buttonTarget: value })}
        />
      )
    )}
    <p className="text-xs leading-5 text-slate-500">
      In the editor, button clicks select the block. On the published site, this action runs for visitors.
    </p>
  </div>
);

const NavbarItemsEditor = ({
  props,
  pages,
  onChange,
}: {
  props: VibeComponentProps;
  pages: VibePage[];
  onChange: (props: Partial<VibeComponentProps>) => void;
}) => {
  const navItems = props.navItems || (props.items || []).map((label) => ({
    label,
    action: label.trim().toLowerCase() === 'contact' ? 'contact' as const : 'page' as const,
    target: slugify(label),
  }));

  const updateItem = (index: number, item: (typeof navItems)[number]) => {
    const next = navItems.map((current, currentIndex) => (currentIndex === index ? item : current));
    onChange({ navItems: next, items: next.map((navItem) => navItem.label) });
  };

  const removeItem = (index: number) => {
    const next = navItems.filter((_, currentIndex) => currentIndex !== index);
    onChange({ navItems: next, items: next.map((navItem) => navItem.label) });
  };

  const addItem = () => {
    const next = [...navItems, { label: 'New Link', action: 'page' as const, target: 'new-link' }];
    onChange({ navItems: next, items: next.map((navItem) => navItem.label) });
  };

  return (
    <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-3">
      <div className="flex items-center justify-between">
        <div className="text-xs font-bold uppercase tracking-wide text-slate-500">Navbar Buttons</div>
        <button className="rounded-full bg-slate-950 px-3 py-1 text-xs font-black text-white" onClick={addItem}>Add</button>
      </div>
      {navItems.map((item, index) => (
        <div key={`${item.label}-${index}`} className="grid gap-2 rounded-2xl border border-slate-200 bg-white p-3">
          <Field label="Label" value={item.label} onChange={(value) => updateItem(index, { ...item, label: value })} />
          <label className="grid gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">
            Click Action
            <select
        className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium normal-case tracking-normal text-slate-900 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
              value={item.action || 'none'}
              onKeyDown={stopEditorKeyPropagation}
              onChange={(event) => updateItem(index, { ...item, action: event.target.value as NonNullable<VibeComponentProps['navItems']>[number]['action'] })}
            >
              <option value="none">Do nothing</option>
              <option value="page">Go to page slug</option>
              <option value="url">Open URL</option>
              <option value="email">Send email</option>
              <option value="contact">Scroll to contact</option>
            </select>
          </label>
          {item.action !== 'none' && item.action !== 'contact' && (
            item.action === 'page' ? (
              <label className="grid gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">
                Page
                <select
            className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium normal-case tracking-normal text-slate-900 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
                  value={item.target || ''}
                  onKeyDown={stopEditorKeyPropagation}
                  onChange={(event) => updateItem(index, { ...item, target: event.target.value })}
                >
                  <option value="">Select a page</option>
                  {pages.map((page) => (
                    <option key={page.id} value={page.slug}>{page.name} (/{page.slug})</option>
                  ))}
                </select>
              </label>
            ) : (
              <Field
                label={item.action === 'email' ? 'Email' : 'URL'}
                value={item.target}
                onChange={(value) => updateItem(index, { ...item, target: value })}
              />
            )
          )}
          <button className="justify-self-start rounded-full border border-rose-200 px-3 py-1 text-xs font-black text-rose-600" onClick={() => removeItem(index)}>Remove</button>
        </div>
      ))}
    </div>
  );
};

const PricingPlansEditor = ({ props, pages, onChange }: { props: VibeComponentProps; pages: VibePage[]; onChange: (props: Partial<VibeComponentProps>) => void }) => {
  const plans = props.plans?.length
    ? props.plans
    : [{
        id: `plan-${Date.now()}`,
        name: 'Growth',
        price: props.price || '$49/mo',
        description: props.body || 'Everything you need to launch.',
        features: props.items || [],
        buttonText: props.buttonText || 'Choose plan',
        buttonAction: props.buttonAction || 'page',
        buttonTarget: props.buttonTarget || 'pricing',
        highlighted: true,
      }];

  const updatePlan = (index: number, plan: (typeof plans)[number]) => {
    onChange({ plans: plans.map((current, currentIndex) => (currentIndex === index ? plan : current)) });
  };

  const addPlan = () => {
    onChange({
      plans: [
        ...plans,
        {
          id: `plan-${Date.now()}`,
          name: 'New Plan',
          price: '$99/mo',
          description: 'Describe this plan.',
          features: ['Feature one', 'Feature two'],
          buttonText: 'Choose plan',
          buttonAction: 'page',
          buttonTarget: 'pricing',
        },
      ],
    });
  };

  const removePlan = (index: number) => {
    onChange({ plans: plans.filter((_, currentIndex) => currentIndex !== index) });
  };

  return (
    <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-3">
      <div className="flex items-center justify-between">
        <div className="text-xs font-bold uppercase tracking-wide text-slate-500">Plan Options</div>
        <button className="rounded-full bg-slate-950 px-3 py-1 text-xs font-black text-white" onClick={addPlan}>Add plan</button>
      </div>
      {plans.map((plan, index) => (
        <div key={plan.id} className="grid gap-2 rounded-2xl border border-slate-200 bg-white p-3">
          <Field label="Plan Name" value={plan.name} onChange={(value) => updatePlan(index, { ...plan, name: value })} />
          <Field label="Price" value={plan.price} onChange={(value) => updatePlan(index, { ...plan, price: value })} />
          <Field label="Description" value={plan.description} onChange={(value) => updatePlan(index, { ...plan, description: value })} multiline />
          <Field label="Features (comma separated)" value={plan.features.join(',')} onChange={(value) => updatePlan(index, { ...plan, features: value.split(',') })} />
          <Field label="Button Text" value={plan.buttonText} onChange={(value) => updatePlan(index, { ...plan, buttonText: value })} />
          <label className="grid gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">
            Button Action
            <select
               className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium normal-case tracking-normal text-slate-900 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
              value={plan.buttonAction}
              onKeyDown={stopEditorKeyPropagation}
              onChange={(event) => updatePlan(index, { ...plan, buttonAction: event.target.value as NonNullable<VibeComponentProps['plans']>[number]['buttonAction'] })}
            >
              <option value="none">Do nothing</option>
              <option value="page">Go to page slug</option>
              <option value="url">Open URL</option>
              <option value="email">Send email</option>
              <option value="contact">Scroll to contact</option>
            </select>
          </label>
          {plan.buttonAction !== 'none' && plan.buttonAction !== 'contact' && (
            plan.buttonAction === 'page' ? (
              <label className="grid gap-1 text-xs font-bold uppercase tracking-wide text-slate-500">
                Page
                <select
                  className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium normal-case tracking-normal text-slate-900 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
                  value={plan.buttonTarget || ''}
                  onKeyDown={stopEditorKeyPropagation}
                  onChange={(event) => updatePlan(index, { ...plan, buttonTarget: event.target.value })}
                >
                  <option value="">Select a page</option>
                  {pages.map((page) => (
                    <option key={page.id} value={page.slug}>{page.name} (/{page.slug})</option>
                  ))}
                </select>
              </label>
            ) : (
              <Field
                label={plan.buttonAction === 'email' ? 'Target email' : 'Target URL'}
                value={plan.buttonTarget}
                onChange={(value) => updatePlan(index, { ...plan, buttonTarget: value })}
              />
            )
          )}
          <label className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm font-bold text-slate-600">
            Highlight plan
            <input type="checkbox" checked={Boolean(plan.highlighted)} onChange={(event) => updatePlan(index, { ...plan, highlighted: event.target.checked })} />
          </label>
          <button className="justify-self-start rounded-full border border-rose-200 px-3 py-1 text-xs font-black text-rose-600" onClick={() => removePlan(index)}>Remove plan</button>
        </div>
      ))}
    </div>
  );
};

const PropertiesPanel = ({ component, pages, onChange, onUpload, isUploading }: { component?: VibeComponent; pages: VibePage[]; onChange: (props: Partial<VibeComponentProps>) => void; onUpload: (file: File) => void; isUploading: boolean }) => {
  if (!component) {
    return (
      <div className="flex min-h-[calc(100vh-220px)] flex-col justify-between rounded-[1.5rem] border border-slate-200/80 bg-white/95 p-5 text-sm text-slate-500 shadow-[0_10px_32px_rgba(15,23,42,0.05)] backdrop-blur">
        <div>
          <div className="text-xs font-black uppercase tracking-[0.25em] text-cyan-600">Inspector</div>
          <h3 className="mt-2 text-lg font-black text-slate-950">Select a block</h3>
          <p className="mt-2 leading-6">Click a component on the canvas to edit copy, colors, media, and contact details instantly.</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 text-xs font-semibold text-slate-400">Canvas changes are stored as JSON and autosaved through SELISE Data Gateway when available.</div>
      </div>
    );
  }

  const props = component.props;
  return (
    <aside className="max-h-[calc(100vh-220px)] overflow-y-auto rounded-[1.5rem] border border-slate-200/80 bg-white/95 p-5 shadow-[0_10px_32px_rgba(15,23,42,0.05)] backdrop-blur">
      <div className="mb-4 border-b border-slate-100 pb-4">
        <div className="text-xs font-bold uppercase tracking-wide text-cyan-600">Properties</div>
        <h3 className="text-lg font-black text-slate-950">{componentLabels[component.type]}</h3>
      </div>
      <div className="grid gap-4">
        <PanelSection title="Content" description="Edit the visible copy and descriptive content for this block." icon={FileText}>
          {component.type === 'hero' && <Field label="Eyebrow" value={props.eyebrow} onChange={(value) => onChange({ eyebrow: value })} />}
          <Field label="Title" value={props.title} onChange={(value) => onChange({ title: value })} />
          {component.type === 'hero' && <Field label="Subtitle" value={props.subtitle} onChange={(value) => onChange({ subtitle: value })} multiline />}
          {component.type !== 'hero' && <Field label="Body" value={props.body} onChange={(value) => onChange({ body: value })} multiline />}
          {component.type === 'contact' && <Field label="Contact Email" value={props.email} onChange={(value) => onChange({ email: value })} />}
          {component.type === 'testimonials' && <Field label="Attribution" value={props.secondaryText} onChange={(value) => onChange({ secondaryText: value })} />}
        </PanelSection>

        {(component.type === 'hero' || component.type === 'cta') && (
          <PanelSection title="Primary Action" description="Choose what happens when visitors click this block's main button." icon={Pointer}>
            <Field label="Button Text" value={props.buttonText} onChange={(value) => onChange({ buttonText: value })} />
            <ButtonActionFields props={props} pages={pages} onChange={onChange} />
          </PanelSection>
        )}

        {component.type === 'navbar' && (
          <PanelSection title="Navigation Links" description="Manage the labels and actions shown in the navbar." icon={LayoutPanelTop}>
            <NavbarItemsEditor props={props} pages={pages} onChange={onChange} />
          </PanelSection>
        )}

        {component.type === 'pricing' && (
          <PanelSection title="Pricing Plans" description="Add, remove, and configure plan cards and their actions." icon={LayoutGrid}>
            <PricingPlansEditor props={props} pages={pages} onChange={onChange} />
          </PanelSection>
        )}

        <PanelSection title="Visual Style" description="Adjust colors while keeping the block consistent with your theme." icon={Paintbrush}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Background" type="color" value={props.backgroundColor} onChange={(value) => onChange({ backgroundColor: value })} />
            <Field label="Text" type="color" value={props.textColor} onChange={(value) => onChange({ textColor: value })} />
          </div>
          {(component.type === 'hero' || component.type === 'contact') && <Field label="Accent" type="color" value={props.accentColor} onChange={(value) => onChange({ accentColor: value })} />}
        </PanelSection>

        <PanelSection title="Typography" description="Use different fonts for headings, body copy, and buttons or links in this block." icon={Settings2}>
          <FontField label="Title Font" value={props.titleFont} onChange={(value) => onChange({ titleFont: value })} />
          <FontField label="Body Font" value={props.bodyFont} onChange={(value) => onChange({ bodyFont: value })} />
          <FontField label="Button or Link Font" value={props.buttonFont} onChange={(value) => onChange({ buttonFont: value })} />
        </PanelSection>

        {(component.type === 'hero' || component.type === 'gallery') && (
          <PanelSection title="Media" description="Upload images to the SELISE Media Block and attach them to this section." icon={Upload}>
            <label className="grid gap-2 rounded-2xl border border-dashed border-slate-300 bg-white p-4 text-sm font-semibold text-slate-600 transition hover:border-cyan-300 hover:bg-cyan-50/40">
              {isUploading ? 'Uploading to SELISE Media Block...' : 'Upload image'}
              <input type="file" accept="image/*" className="text-xs" disabled={isUploading} onChange={(event) => event.target.files?.[0] && onUpload(event.target.files[0])} />
            </label>
          </PanelSection>
        )}
      </div>
    </aside>
  );
};

export const VibeBuilderPage = () => {
  const { projectId } = useParams();
  const [state, setState] = useState<VibeWebsiteState | null>(null);
  const [itemId, setItemId] = useState<string | undefined>();
  const [loadError, setLoadError] = useState('');
  const [syncSource, setSyncSource] = useState<'gateway' | 'local'>('local');
  const [activePageId, setActivePageId] = useState('');
  const [selectedComponentId, setSelectedComponentId] = useState('');
  const [previewMode, setPreviewMode] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [showSubmissions, setShowSubmissions] = useState(false);
  const [saveStatus, setSaveStatus] = useState<keyof typeof statusText>('idle');
  const [isUploading, setIsUploading] = useState(false);
  const [isAddingPage, setIsAddingPage] = useState(false);
  const [newPageName, setNewPageName] = useState('');
  const [isPending, startTransition] = useTransition();
  const loadedRef = useRef(false);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  useEffect(() => {
    let alive = true;
    const loadWorkspace = async () => {
      try {
        const result = await Promise.race([
          fetchCurrentUserProject(projectId),
          new Promise<never>((_, reject) =>
            window.setTimeout(() => reject(new Error('SELISE Data Gateway load timed out')), 5000)
          ),
        ]);

        if (!alive) return;
        const nextState = ensureWebsiteHasPages(result.state);
        setState(nextState);
        setItemId(result.itemId);
        setActivePageId(nextState.pages[0]?.id || '');
        setSyncSource(result.syncSource);
        setLoadError(
          result.syncSource === 'local'
            ? 'Could not connect to SELISE Data Gateway, so this draft is saved locally in your browser.'
            : ''
        );
      } catch (error) {
        if (!alive) return;
        const fallbackState = ensureWebsiteHasPages(createWebsiteState(getAuthenticatedUserId()));
        setLoadError(friendlyGatewayError(error instanceof Error ? error.message : ''));
        setState(fallbackState);
        setActivePageId(fallbackState.pages[0]?.id || '');
      } finally {
        if (alive) loadedRef.current = true;
      }
    };

    loadWorkspace();
    return () => {
      alive = false;
    };
  }, [projectId]);

  useEffect(() => {
    if (!state || !loadedRef.current) return;
    setSaveStatus('dirty');
    const timeout = window.setTimeout(() => {
      setSaveStatus('saving');
      saveProject(state, itemId)
        .then((response: any) => {
          const newItemId =
            response?.result?.itemId ||
            response?.insertVibeBuilderProject?.itemId ||
            response?.updateVibeBuilderProject?.itemId;
          if (newItemId) setItemId(newItemId);
          setSyncSource(response?.syncSource || 'local');
          setLoadError(
            response?.syncSource === 'gateway'
              ? ''
              : 'Could not connect to SELISE Data Gateway, so this draft is saved locally in your browser.'
          );
          setSaveStatus(response?.syncSource === 'gateway' ? 'idle' : 'error');
        })
        .catch((error) => {
          setLoadError(friendlyGatewayError(error instanceof Error ? error.message : ''));
          setSaveStatus('error');
        });
    }, 800);
    return () => window.clearTimeout(timeout);
  }, [state, itemId]);

  const activePage = useMemo(() => state?.pages.find((page) => page.id === activePageId) || state?.pages[0], [activePageId, state]);
  const selectedComponent = activePage?.components.find((component) => component.id === selectedComponentId);
  const submissions = state ? listContactSubmissions(state.projectId) : [];

  const updateActivePage = (updater: (page: VibePage) => VibePage) => {
    setState((current) => {
      if (!current || !activePage) return current;
      return {
        ...current,
        pages: current.pages.map((page) => (page.id === activePage.id ? updater(page) : page)),
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const updateSelectedComponent = (props: Partial<VibeComponentProps>) => {
    updateActivePage((page) => ({
      ...page,
      components: page.components.map((component) => (component.id === selectedComponentId ? { ...component, props: { ...component.props, ...props } } : component)),
    }));
  };

  const updateActivePageSettings = (updates: Partial<VibePage>) => {
    updateActivePage((page) => ({ ...page, ...updates }));
  };

  const moveComponent = (componentId: string, direction: -1 | 1) => {
    updateActivePage((page) => {
      const index = page.components.findIndex((component) => component.id === componentId);
      const nextIndex = index + direction;
      if (index < 0 || nextIndex < 0 || nextIndex >= page.components.length) return page;
      return { ...page, components: arrayMove(page.components, index, nextIndex) };
    });
  };

  const duplicateComponent = (componentId: string) => {
    updateActivePage((page) => {
      const index = page.components.findIndex((component) => component.id === componentId);
      if (index < 0) return page;
      const source = page.components[index];
      const copy = { ...source, id: `${source.type}-${Date.now()}`, props: { ...source.props } };
      const components = [...page.components];
      components.splice(index + 1, 0, copy);
      setSelectedComponentId(copy.id);
      return { ...page, components };
    });
  };

  const exportJson = () => {
    if (!state) return;
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${state.siteSlug || state.projectId}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const importJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = ensureWebsiteHasPages({ ...JSON.parse(String(reader.result)) as VibeWebsiteState, ownerId: getAuthenticatedUserId(), updatedAt: new Date().toISOString() });
        setState(imported);
        setActivePageId(imported.pages[0]?.id || '');
      } catch {
        window.alert('Invalid VibeBuilder JSON file.');
      }
    };
    reader.readAsText(file);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!activePage || !over) return;

    const activeKind = active.data.current?.kind;
    startTransition(() => {
      if (activeKind === 'library') {
        const component = createComponent(active.data.current?.type as VibeComponentType);
        const overIndex = activePage.components.findIndex((item) => item.id === over.id);
        updateActivePage((page) => {
          const next = [...page.components];
          next.splice(overIndex >= 0 ? overIndex : next.length, 0, component);
          return { ...page, components: next };
        });
        setSelectedComponentId(component.id);
        return;
      }

      if (active.id !== over.id) {
        const oldIndex = activePage.components.findIndex((item) => item.id === active.id);
        const newIndex = activePage.components.findIndex((item) => item.id === over.id);
        if (oldIndex >= 0 && newIndex >= 0) {
          updateActivePage((page) => ({ ...page, components: arrayMove(page.components, oldIndex, newIndex) }));
        }
      }
    });
  };

  const addPage = () => {
    const name = newPageName.trim();
    if (!name) return;
    const page = createPage(name);
    setState((current) => current && { ...current, pages: [...current.pages, page] });
    setActivePageId(page.id);
    setSelectedComponentId('');
    setNewPageName('');
    setIsAddingPage(false);
  };

  const deletePage = (pageId: string) => {
    setState((current) => {
      if (!current || current.pages.length <= 1) return current;
      const pages = current.pages.filter((page) => page.id !== pageId);
      setActivePageId(pages[0]?.id || '');
      setSelectedComponentId('');
      return { ...current, pages };
    });
  };

  const publish = async () => {
    if (!state) return;
    const published = { ...state, published: true, publishedAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    setSaveStatus('saving');
    const response: any = await saveProject(published, itemId);
    const newItemId = response?.insertVibeBuilderProject?.itemId || response?.updateVibeBuilderProject?.itemId;
    if (newItemId) setItemId(newItemId);
    setState(published);
    setSaveStatus('idle');
  };

  const unpublish = async () => {
    if (!state) return;
    const draft = { ...state, published: false, updatedAt: new Date().toISOString() };
    setSaveStatus('saving');
    const response: any = await saveProject(draft, itemId);
    const newItemId = response?.result?.itemId || response?.insertVibeBuilderProject?.itemId || response?.updateVibeBuilderProject?.itemId;
    if (newItemId) setItemId(newItemId);
    setState(draft);
    setSaveStatus('idle');
  };

  const uploadImage = async (file: File) => {
    if (!selectedComponent) return;
    setIsUploading(true);
    try {
      const { imageUrl } = await uploadVibeImage(file);
      if (selectedComponent.type === 'gallery') {
        updateSelectedComponent({ imageUrls: [...(selectedComponent.props.imageUrls || []), imageUrl] });
      } else {
        updateSelectedComponent({ imageUrl });
      }
    } finally {
      setIsUploading(false);
    }
  };

  if (!state || !activePage) {
    return <div className="p-8 text-slate-500">Loading VibeBuilder workspace...</div>;
  }

  return (
    <div className="min-h-[calc(100vh-74px)] bg-gradient-to-b from-slate-100 via-slate-50 to-slate-100 p-4 text-slate-950 md:p-6">
      <div className="mx-auto max-w-[1700px]">
      <div className="mb-5 overflow-hidden rounded-[1.75rem] border border-slate-200/80 bg-white/90 shadow-[0_14px_40px_rgba(15,23,42,0.06)] backdrop-blur">
        <div className="flex flex-col gap-4 border-b border-slate-100 px-6 py-5 md:flex-row md:items-center md:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-slate-950 text-sm font-black text-cyan-300 shadow-sm">VB</div>
            <div className="min-w-0">
              <div className="text-xs font-black uppercase tracking-[0.3em] text-cyan-600">VibeBuilder</div>
              <input className="mt-0.5 w-full min-w-0 bg-transparent text-2xl font-black outline-none" value={state.name} onChange={(event) => setState({ ...state, name: event.target.value })} />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-3 py-2 text-xs font-black ${syncSource === 'local' || saveStatus === 'error' ? 'bg-amber-100 text-amber-800' : saveStatus === 'idle' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
              {syncSource === 'gateway' ? statusText[saveStatus] : 'Local draft'}
            </span>
            <button className="rounded-full bg-slate-950 px-5 py-2.5 text-sm font-black text-white shadow-sm transition hover:bg-slate-800" onClick={publish}>Publish</button>
            {state.published && <button className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-black shadow-sm transition hover:border-slate-300" onClick={unpublish}>Unpublish</button>}
            <Link className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-black text-slate-950 shadow-sm transition hover:border-cyan-300 hover:text-cyan-700" to={`/vibe/${state.projectId}/${activePage.slug}`} target="_blank">Preview</Link>
            <button className="rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-black shadow-sm transition hover:border-slate-300" onClick={() => navigator.clipboard?.writeText(`${window.location.origin}/vibe/${state.projectId}/${activePage.slug}`)}>Copy URL</button>
          </div>
        </div>
        <div className="flex flex-col gap-2 bg-slate-50/70 px-6 py-3 text-sm text-slate-500 md:flex-row md:items-center md:justify-between">
          <span>Drag components, edit props, and publish each page as a JSON-powered website.</span>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-500">
            {syncSource === 'gateway' ? 'Gateway synced + owner scoped' : 'Saved in this browser'}
          </span>
        </div>
      </div>

      {loadError && (
        <div className="mb-4 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <div className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-amber-200 text-xs font-black">!</div>
          <div>
            <div className="font-black">Local draft mode active</div>
            <div className="mt-0.5">{loadError}</div>
          </div>
        </div>
      )}

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <div className="grid gap-5 xl:grid-cols-[280px_minmax(0,1fr)_340px]">
          <aside className="grid max-h-[calc(100vh-220px)] content-start gap-4 overflow-y-auto pr-1">
          <div className="rounded-[1.5rem] border border-slate-200/80 bg-white/95 p-4 shadow-[0_10px_28px_rgba(15,23,42,0.05)]">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-black">Workspace</h3>
              <Link className="text-xs font-black text-cyan-700" to="/vibe-builder/projects">Projects</Link>
            </div>
            <div className="grid gap-2">
              <button className="rounded-2xl bg-slate-950 px-4 py-2 text-sm font-black text-white" onClick={exportJson}>Export JSON</button>
              <label className="cursor-pointer rounded-2xl border px-4 py-2 text-center text-sm font-black">
                Import JSON
                <input type="file" accept="application/json" className="hidden" onChange={(event) => event.target.files?.[0] && importJson(event.target.files[0])} />
              </label>
              <button className="rounded-2xl border px-4 py-2 text-sm font-black" onClick={() => setShowSubmissions((value) => !value)}>Submissions ({submissions.length})</button>
            </div>
          </div>

          <div className="rounded-[1.5rem] border border-slate-200/80 bg-white/95 p-4 shadow-[0_10px_28px_rgba(15,23,42,0.05)]">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="grid h-8 w-8 place-items-center rounded-xl bg-slate-100 text-slate-500">
                  <FileText className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="font-black">Pages</h3>
              </div>
              <button className="rounded-full bg-slate-950 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-cyan-600" onClick={() => setIsAddingPage(true)}>Add</button>
            </div>
            <div className="grid gap-2">
              {isAddingPage && (
                <div className="rounded-2xl border border-cyan-200 bg-cyan-50/60 p-3">
                  <label className="grid gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500">
                    Page Name
                    <input
                      className="h-11 rounded-xl border border-cyan-200 bg-white px-3 text-sm font-medium text-slate-900 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100"
                      value={newPageName}
                      onChange={(event) => setNewPageName(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault();
                          addPage();
                        }
                        if (event.key === 'Escape') {
                          setIsAddingPage(false);
                          setNewPageName('');
                        }
                      }}
                      placeholder="Services"
                      autoFocus
                    />
                  </label>
                  <div className="mt-3 flex gap-2">
                    <button className="rounded-xl bg-slate-950 px-4 py-2 text-sm font-black text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50" onClick={addPage} disabled={!newPageName.trim()}>
                      Add Page
                    </button>
                    <button
                      className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-black text-slate-600 transition hover:border-slate-300"
                      onClick={() => {
                        setIsAddingPage(false);
                        setNewPageName('');
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
              {state.pages.map((page) => (
                <div key={page.id} className={`rounded-2xl border p-3 transition ${page.id === activePage.id ? 'border-cyan-200 bg-cyan-50/70 shadow-sm ring-1 ring-cyan-100' : 'border-slate-200 bg-slate-50/50 hover:border-slate-300 hover:bg-white'}`}>
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white text-slate-500 shadow-sm">
                      <FileText className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <input className="w-full bg-transparent text-sm font-bold outline-none" value={page.name} onChange={(event) => setState({ ...state, pages: state.pages.map((item) => item.id === page.id ? { ...item, name: event.target.value, slug: slugify(event.target.value) } : item) })} onFocus={() => setActivePageId(page.id)} />
                      <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
                        <button onClick={() => setActivePageId(page.id)}>{page.slug}</button>
                        <button className="text-rose-500" onClick={() => deletePage(page.id)} disabled={state.pages.length <= 1}>Delete</button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[1.5rem] border border-slate-200/80 bg-white/95 p-4 shadow-[0_10px_28px_rgba(15,23,42,0.05)]">
            <div className="mb-3 flex items-center gap-2">
              <div className="grid h-8 w-8 place-items-center rounded-xl bg-slate-100 text-slate-500">
                <GalleryVerticalEnd className="h-4 w-4" aria-hidden="true" />
              </div>
              <h3 className="font-black">Vibe Components</h3>
            </div>
            <div className="grid gap-3">
              {libraryTypes.map((type) => <LibraryTile key={type} type={type} />)}
            </div>
          </div>
          <div className="rounded-[1.5rem] border border-slate-200/80 bg-white/95 p-4 shadow-[0_10px_28px_rgba(15,23,42,0.05)]">
            <h3 className="mb-3 font-black">Page Settings</h3>
            <div className="grid gap-3">
              <Field label="SEO Title" value={activePage.seoTitle} onChange={(value) => updateActivePageSettings({ seoTitle: value })} />
              <Field label="SEO Description" value={activePage.seoDescription} onChange={(value) => updateActivePageSettings({ seoDescription: value })} multiline />
              <Field label="Background" type="color" value={activePage.backgroundColor} onChange={(value) => updateActivePageSettings({ backgroundColor: value })} />
              <label className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm font-bold text-slate-600">
                Show in navigation
                <input type="checkbox" checked={activePage.showInNavigation !== false} onChange={(event) => updateActivePageSettings({ showInNavigation: event.target.checked })} />
              </label>
              <button className="rounded-xl border px-3 py-2 text-sm font-black" onClick={() => setState((current) => current && { ...current, homepageId: activePage.id })}>Set as homepage</button>
            </div>
          </div>
          {showSubmissions && (
            <div className="rounded-[1.5rem] border border-slate-200/80 bg-white/95 p-4 shadow-[0_10px_28px_rgba(15,23,42,0.05)]">
              <h3 className="mb-3 font-black">Contact Submissions</h3>
              <div className="grid gap-2 text-xs">
                {submissions.map((submission) => <div key={submission.id} className="rounded-xl border border-slate-200 bg-slate-50/80 p-3"><div className="font-black">{submission.name || 'Anonymous'}</div><div>{submission.email}</div><p className="mt-1 text-slate-500">{submission.message}</p></div>)}
                {!submissions.length && <p className="text-slate-500">No submissions yet.</p>}
              </div>
            </div>
          )}
          </aside>

          <section className="min-w-0 rounded-[1.5rem] border border-slate-200/80 bg-white/95 p-5 shadow-[0_12px_36px_rgba(15,23,42,0.06)]">
            <div className="mb-5 flex items-center justify-between border-b border-slate-100 px-1 pb-4">
              <div>
                <h2 className="text-xl font-black">{activePage.name}</h2>
                <p className="text-sm text-slate-500">Drag, reorder, select, and edit. {isPending ? 'Updating canvas...' : 'Canvas ready.'}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(['desktop', 'tablet', 'mobile'] as const).map((mode) => <button key={mode} className={`rounded-full px-3 py-2 text-xs font-black ${previewMode === mode ? 'bg-slate-950 text-white' : 'bg-slate-100 text-slate-500'}`} onClick={() => setPreviewMode(mode)}>{mode}</button>)}
                <div className="rounded-full bg-slate-100 px-3 py-2 text-xs font-bold text-slate-500">/{activePage.slug}</div>
              </div>
            </div>
            <div className={`mx-auto transition-all ${previewMode === 'mobile' ? 'max-w-[390px]' : previewMode === 'tablet' ? 'max-w-[760px]' : 'max-w-full'}`}>
            <CanvasDropZone>
              <SortableContext items={activePage.components.map((component) => component.id)} strategy={verticalListSortingStrategy}>
                <div className="grid gap-4">
                  {activePage.components.map((component) => (
                    <SortableCanvasItem key={component.id} component={component} selected={component.id === selectedComponentId} onSelect={setSelectedComponentId} onDelete={(id) => updateActivePage((page) => ({ ...page, components: page.components.filter((component) => component.id !== id) }))} />
                  ))}
                </div>
              </SortableContext>
              {!activePage.components.length && <div className="flex min-h-80 items-center justify-center rounded-3xl bg-white text-center text-sm font-semibold text-slate-400">Drop a Vibe Component here to start this page.</div>}
            </CanvasDropZone>
            </div>
          </section>

          <div className="grid content-start gap-4">
            {selectedComponent && (
              <div className="rounded-[1.5rem] border border-slate-200/80 bg-white/95 p-4 shadow-[0_10px_28px_rgba(15,23,42,0.05)]">
                <h3 className="mb-3 font-black">Block Actions</h3>
                <div className="grid grid-cols-2 gap-2">
                  <button className="rounded-xl border px-3 py-2 text-sm font-black" onClick={() => moveComponent(selectedComponent.id, -1)}>Move up</button>
                  <button className="rounded-xl border px-3 py-2 text-sm font-black" onClick={() => moveComponent(selectedComponent.id, 1)}>Move down</button>
                  <button className="rounded-xl border px-3 py-2 text-sm font-black" onClick={() => duplicateComponent(selectedComponent.id)}>Duplicate</button>
                  <button className="rounded-xl border border-rose-200 px-3 py-2 text-sm font-black text-rose-600" onClick={() => updateActivePage((page) => ({ ...page, components: page.components.filter((component) => component.id !== selectedComponent.id) }))}>Delete</button>
                </div>
              </div>
            )}
            <PropertiesPanel component={selectedComponent} pages={state.pages} onChange={updateSelectedComponent} onUpload={uploadImage} isUploading={isUploading} />
          </div>
        </div>
      </DndContext>
      </div>
    </div>
  );
};
