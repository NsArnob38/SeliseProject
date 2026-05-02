import { useState } from 'react';
import { VibeComponent, VibePage, VibeWebsiteState } from '../types';

type RendererProps = {
  component: VibeComponent;
  selected?: boolean;
  onSelect?: (id: string) => void;
  projectId?: string;
  pageSlug?: string;
};

const frameClass = (selected?: boolean) =>
  selected ? 'ring-2 ring-cyan-400 ring-offset-2 ring-offset-slate-100' : '';

const fontStyle = (fontFamily?: string) => (fontFamily ? { fontFamily } : undefined);

const runButtonAction = (component: VibeComponent, projectId?: string) => {
  const { buttonAction, buttonTarget, email } = component.props;
  const target = buttonTarget || '';

  if (buttonAction === 'page' && projectId && target) {
    window.location.href = `/vibe/${projectId}/${target.replace(/^\//, '')}`;
    return;
  }

  if (buttonAction === 'url' && target) {
    window.open(target.startsWith('http') ? target : `https://${target}`, '_blank', 'noopener,noreferrer');
    return;
  }

  if (buttonAction === 'email') {
    window.location.href = `mailto:${target || email || ''}`;
    return;
  }

  if (buttonAction === 'contact') {
    document.querySelector('[data-vibe-type="contact"]')?.scrollIntoView({ behavior: 'smooth' });
  }
};

const buttonHandler = (component: VibeComponent, onSelect?: (id: string) => void, projectId?: string) => (event: React.MouseEvent) => {
  event.stopPropagation();
  if (onSelect) {
    onSelect(component.id);
    return;
  }
  runButtonAction(component, projectId);
};

const slugFromLabel = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const runNavAction = (
  item: { label: string; action?: 'none' | 'page' | 'url' | 'email' | 'contact'; target?: string },
  projectId?: string
) => {
  const action = item.action || 'page';
  const target = item.target || slugFromLabel(item.label);

  if (action === 'contact') {
    document.querySelector('[data-vibe-type="contact"]')?.scrollIntoView({ behavior: 'smooth' });
    return;
  }

  if (action === 'page' && projectId && target) {
    window.location.href = `/vibe/${projectId}/${target.replace(/^\//, '')}`;
    return;
  }

  if (action === 'url' && target) {
    window.open(target.startsWith('http') ? target : `https://${target}`, '_blank', 'noopener,noreferrer');
    return;
  }

  if (action === 'email' && target) {
    window.location.href = `mailto:${target}`;
  }
};

const navItemHandler = (
  item: { label: string; action?: 'none' | 'page' | 'url' | 'email' | 'contact'; target?: string },
  onSelect: ((id: string) => void) | undefined,
  componentId: string,
  projectId?: string
) => (event: React.MouseEvent) => {
  event.stopPropagation();
  if (onSelect) {
    onSelect(componentId);
    return;
  }

  runNavAction(item, projectId);
};

export const VibeComponentRenderer = ({ component, selected, onSelect, projectId, pageSlug }: RendererProps) => {
  const p = component.props;
  const [contactState, setContactState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const style = {
    backgroundColor: p.backgroundColor,
    color: p.textColor,
  };
  const titleStyle = fontStyle(p.titleFont);
  const bodyStyle = fontStyle(p.bodyFont);
  const buttonStyle = (backgroundColor?: string) => ({
    ...(backgroundColor ? { backgroundColor } : {}),
    ...(p.buttonFont ? { fontFamily: p.buttonFont } : {}),
  });

  if (component.type === 'navbar') {
    const navItems = p.navItems || (p.items || []).map((label) => ({ label, action: slugFromLabel(label) === 'contact' ? 'contact' : 'page' as const, target: slugFromLabel(label) }));
    const hasContactItem = navItems.some((item) => slugFromLabel(item.label) === 'contact');

    return (
      <section className={`cursor-pointer rounded-[1.5rem] px-6 py-4 shadow-sm transition hover:shadow-md md:px-8 ${frameClass(selected)}`} style={style} onClick={() => onSelect?.(component.id)}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xl font-black" style={titleStyle}>{p.title}</div>
          <div className="flex flex-wrap items-center gap-3 text-sm font-semibold opacity-80" style={bodyStyle}>
            {navItems.map((item) => (
              <button key={`${item.label}-${item.target}`} className="rounded-full px-2 py-1 transition hover:bg-slate-100 hover:text-slate-950" onClick={navItemHandler(item, onSelect, component.id, projectId)}>
                {item.label}
              </button>
            ))}
          </div>
          {p.buttonText && !hasContactItem && (
            <button className="rounded-full px-4 py-2 text-sm font-bold text-white" style={buttonStyle(p.accentColor)} onClick={buttonHandler(component, onSelect, projectId)}>{p.buttonText}</button>
          )}
        </div>
      </section>
    );
  }

  if (component.type === 'hero') {
    return (
      <section
        className={`cursor-pointer rounded-[1.5rem] px-6 py-8 shadow-sm transition hover:shadow-md md:px-8 ${frameClass(selected)}`}
        style={style}
        onClick={() => onSelect?.(component.id)}
      >
        <p className="mb-4 text-xs font-semibold uppercase tracking-[0.35em]" style={{ color: p.accentColor, ...(p.bodyFont ? { fontFamily: p.bodyFont } : {}) }}>
          {p.eyebrow}
        </p>
        <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div>
            <h1 className="max-w-3xl text-4xl font-black leading-[0.98] md:text-5xl" style={titleStyle}>{p.title}</h1>
            <p className="mt-5 max-w-2xl text-base leading-7 opacity-85" style={bodyStyle}>{p.subtitle}</p>
            <button className="mt-7 rounded-full px-6 py-3 text-sm font-bold text-slate-950" style={buttonStyle(p.accentColor)} onClick={buttonHandler(component, onSelect, projectId)}>
              {p.buttonText}
            </button>
          </div>
          <div className="min-h-56 rounded-[1.75rem] border border-white/15 bg-white/10 p-4 backdrop-blur">
            {p.imageUrl ? (
              <img src={p.imageUrl} alt="Hero" className="h-56 w-full rounded-[1.25rem] object-cover" />
            ) : (
              <div className="flex h-56 items-center justify-center rounded-[1.25rem] bg-black/20 text-sm opacity-75">
                Upload a hero image
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }

  if (component.type === 'text') {
    return (
      <section className={`cursor-pointer rounded-[1.5rem] px-6 py-8 shadow-sm transition hover:shadow-md md:px-8 ${frameClass(selected)}`} style={style} onClick={() => onSelect?.(component.id)}>
        <h2 className="text-2xl font-black md:text-3xl" style={titleStyle}>{p.title}</h2>
        <p className="mt-4 max-w-3xl whitespace-pre-wrap text-base leading-7 opacity-80" style={bodyStyle}>{p.body}</p>
      </section>
    );
  }

  if (component.type === 'gallery') {
    const images = p.imageUrls || [];
    return (
      <section className={`cursor-pointer rounded-[1.5rem] px-6 py-8 shadow-sm transition hover:shadow-md md:px-8 ${frameClass(selected)}`} style={style} onClick={() => onSelect?.(component.id)}>
        <h2 className="text-2xl font-black md:text-3xl" style={titleStyle}>{p.title}</h2>
        <p className="mt-3 opacity-75" style={bodyStyle}>{p.body}</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {images.length ? (
            images.map((url) => <img key={url} src={url} alt="Gallery" className="h-48 w-full rounded-2xl object-cover" />)
          ) : (
            <div className="col-span-full rounded-2xl border border-dashed border-current/30 p-10 text-center text-sm opacity-70">
              Gallery images uploaded to SELISE Media Block will render here.
            </div>
          )}
        </div>
      </section>
    );
  }

  if (component.type === 'pricing') {
    const plans = p.plans?.length
      ? p.plans
      : [{
          id: 'default',
          name: p.title || 'Plan',
          price: p.price || '',
          description: p.body || '',
          features: p.items || [],
          buttonText: p.buttonText || 'Choose plan',
          buttonAction: p.buttonAction || 'contact',
          buttonTarget: p.buttonTarget,
          highlighted: true,
        }];

    return (
      <section className={`cursor-pointer rounded-[1.5rem] px-6 py-8 shadow-sm transition hover:shadow-md md:px-8 ${frameClass(selected)}`} style={style} onClick={() => onSelect?.(component.id)}>
        <div>
          <h2 className="text-3xl font-black" style={titleStyle}>{p.title}</h2>
          <p className="mt-3 max-w-2xl leading-7 opacity-75" style={bodyStyle}>{p.body}</p>
        </div>
        <div className="mt-7 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {plans.map((plan) => (
            <div key={plan.id} className={`rounded-3xl p-6 text-slate-950 shadow-sm ${plan.highlighted ? 'bg-slate-950 text-white ring-2 ring-offset-2' : 'bg-white/80'}`} style={plan.highlighted ? { borderColor: p.accentColor, boxShadow: `0 0 0 2px ${p.accentColor}` } : undefined}>
              <div className="text-sm font-black uppercase tracking-[0.25em] opacity-60" style={titleStyle}>{plan.name}</div>
              <div className="mt-4 text-4xl font-black" style={titleStyle}>{plan.price}</div>
              <p className="mt-3 text-sm leading-6 opacity-70" style={bodyStyle}>{plan.description}</p>
              <ul className="mt-5 grid gap-2 text-sm font-semibold opacity-85" style={bodyStyle}>
                {plan.features.map((feature) => feature.trim()).filter(Boolean).map((feature) => <li key={feature}>- {feature}</li>)}
              </ul>
              <button
                className="mt-6 w-full rounded-2xl px-5 py-3 text-sm font-black text-white"
                style={buttonStyle(p.accentColor)}
                onClick={(event) => {
                  event.stopPropagation();
                  if (onSelect) {
                    onSelect(component.id);
                    return;
                  }
                  runButtonAction({ ...component, props: { ...component.props, buttonAction: plan.buttonAction, buttonTarget: plan.buttonTarget, email: plan.buttonTarget } }, projectId);
                }}
              >
                {plan.buttonText}
              </button>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (component.type === 'testimonials') {
    return (
      <section className={`cursor-pointer rounded-[1.5rem] px-6 py-8 shadow-sm transition hover:shadow-md md:px-8 ${frameClass(selected)}`} style={style} onClick={() => onSelect?.(component.id)}>
        <p className="text-sm font-black uppercase tracking-[0.3em]" style={{ color: p.accentColor, ...(p.titleFont ? { fontFamily: p.titleFont } : {}) }}>{p.title}</p>
        <blockquote className="mt-4 text-2xl font-black leading-snug md:text-4xl" style={titleStyle}>“{p.body}”</blockquote>
        <p className="mt-5 text-sm font-bold opacity-70" style={bodyStyle}>{p.secondaryText}</p>
      </section>
    );
  }

  if (component.type === 'faq') {
    const rows = (p.body || '').split('\n\n').filter(Boolean);
    return (
      <section className={`cursor-pointer rounded-[1.5rem] px-6 py-8 shadow-sm transition hover:shadow-md md:px-8 ${frameClass(selected)}`} style={style} onClick={() => onSelect?.(component.id)}>
        <h2 className="text-2xl font-black md:text-3xl" style={titleStyle}>{p.title}</h2>
        <div className="mt-5 grid gap-3">
          {rows.map((row) => {
            const [question, ...answer] = row.split('\n');
            return <div key={row} className="rounded-2xl bg-slate-50 p-4 text-slate-950"><div className="font-black" style={titleStyle}>{question}</div><p className="mt-2 text-sm leading-6 text-slate-600" style={bodyStyle}>{answer.join(' ')}</p></div>;
          })}
        </div>
      </section>
    );
  }

  if (component.type === 'cta') {
    return (
      <section className={`cursor-pointer rounded-[1.5rem] px-6 py-8 text-center shadow-sm transition hover:shadow-md md:px-8 ${frameClass(selected)}`} style={style} onClick={() => onSelect?.(component.id)}>
        <p className="text-xs font-black uppercase tracking-[0.35em]" style={{ color: p.accentColor, ...(p.bodyFont ? { fontFamily: p.bodyFont } : {}) }}>{p.eyebrow}</p>
        <h2 className="mx-auto mt-4 max-w-3xl text-3xl font-black md:text-5xl" style={titleStyle}>{p.title}</h2>
        <p className="mx-auto mt-4 max-w-2xl opacity-75" style={bodyStyle}>{p.body}</p>
        <button className="mt-7 rounded-full px-6 py-3 text-sm font-black text-slate-950" style={buttonStyle(p.accentColor)} onClick={buttonHandler(component, onSelect, projectId)}>{p.buttonText}</button>
      </section>
    );
  }

  if (component.type === 'footer') {
    return (
      <section data-vibe-type="footer" className={`cursor-pointer rounded-[1.5rem] px-6 py-8 shadow-sm transition hover:shadow-md md:px-8 ${frameClass(selected)}`} style={style} onClick={() => onSelect?.(component.id)}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div><div className="text-xl font-black" style={titleStyle}>{p.title}</div><p className="mt-1 text-sm opacity-70" style={bodyStyle}>{p.body}</p></div>
          <div className="text-sm font-bold" style={{ color: p.accentColor }}>Powered by VibeBuilder</div>
        </div>
      </section>
    );
  }

  return (
      <section data-vibe-type="contact" className={`cursor-pointer rounded-[1.5rem] px-6 py-8 shadow-sm transition hover:shadow-md md:px-8 ${frameClass(selected)}`} style={style} onClick={() => onSelect?.(component.id)}>
      <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <h2 className="text-2xl font-black md:text-3xl" style={titleStyle}>{p.title}</h2>
          <p className="mt-4 leading-7 opacity-80" style={bodyStyle}>{p.body}</p>
          <p className="mt-5 text-sm font-semibold" style={{ color: p.accentColor, ...(p.bodyFont ? { fontFamily: p.bodyFont } : {}) }}>{p.email}</p>
        </div>
        <form className="grid gap-3 rounded-2xl bg-white/70 p-4 text-slate-900 shadow-sm" onSubmit={async (event) => {
          event.preventDefault();
          const form = event.currentTarget;
          setContactState('sending');

          try {
            const { saveContactSubmission } = await import('../services/vibe-builder.service');
            await saveContactSubmission({
              projectId: projectId || '',
              pageSlug: pageSlug || '',
              name: (form.elements.namedItem('name') as HTMLInputElement)?.value || '',
              email: (form.elements.namedItem('email') as HTMLInputElement)?.value || '',
              message: (form.elements.namedItem('message') as HTMLTextAreaElement)?.value || '',
            });
            form.reset();
            setContactState('sent');
          } catch {
            setContactState('error');
          }
        }}>
          <input name="name" className="rounded-xl border px-4 py-3" placeholder="Name" style={bodyStyle} />
          <input name="email" className="rounded-xl border px-4 py-3" placeholder="Email" style={bodyStyle} />
          <textarea name="message" className="min-h-28 rounded-xl border px-4 py-3" placeholder="Message" style={bodyStyle} />
          <button className="rounded-xl px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-70" style={buttonStyle(p.accentColor)} disabled={contactState === 'sending'}>
            {contactState === 'sending' ? 'Sending...' : 'Send message'}
          </button>
          {contactState === 'sent' && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
              Message sent successfully.
            </div>
          )}
          {contactState === 'error' && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
              Could not send the message. Please try again.
            </div>
          )}
        </form>
      </div>
    </section>
  );
};

export const VibePageRenderer = ({ page, projectId }: { page: VibePage; projectId?: string }) => (
  <main className="w-full px-4 py-8 md:px-8">
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6" style={{ backgroundColor: page.backgroundColor }}>
      {page.components.length ? (
        page.components.map((component) => (
          <VibeComponentRenderer key={component.id} component={component} projectId={projectId} pageSlug={page.slug} />
        ))
      ) : (
        <section className="rounded-[1.75rem] border border-slate-200 bg-white/90 px-8 py-16 text-center shadow-sm">
          <p className="text-xs font-black uppercase tracking-[0.35em] text-cyan-600">{page.slug}</p>
          <h1 className="mt-4 text-3xl font-black text-slate-950 md:text-5xl">{page.name}</h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-slate-500 md:text-base">
            This page is live, but it does not have any sections yet. Add blocks in the editor to publish full content here.
          </p>
        </section>
      )}
    </div>
  </main>
);

export const VibeSiteNav = ({ state, activeSlug, onNavigate }: { state: VibeWebsiteState; activeSlug: string; onNavigate: (slug: string) => void }) => (
  <header className="sticky top-0 z-20 border-b bg-white/90 backdrop-blur">
    <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 md:px-8">
      <div className="text-lg font-black text-slate-950">{state.name}</div>
      <nav className="flex flex-wrap gap-2">
        {state.pages.filter((page) => page.showInNavigation !== false).map((page) => (
          <button
            key={page.id}
            className={`rounded-full px-4 py-2 text-sm font-semibold ${activeSlug === page.slug ? 'bg-slate-950 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
            onClick={() => onNavigate(page.slug)}
          >
            {page.name}
          </button>
        ))}
      </nav>
    </div>
  </header>
);
