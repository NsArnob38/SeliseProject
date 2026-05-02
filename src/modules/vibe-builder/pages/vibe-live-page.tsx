import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { fetchPublishedProject } from '../services/vibe-builder.service';
import { VibeWebsiteState } from '../types';
import { VibePageRenderer, VibeSiteNav } from '../components/vibe-renderer';

export const VibeLivePage = () => {
  const { projectId = '', pageSlug } = useParams();
  const navigate = useNavigate();
  const [state, setState] = useState<VibeWebsiteState | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setIsLoading(true);
    fetchPublishedProject(projectId)
      .then((site) => alive && setState(site))
      .finally(() => alive && setIsLoading(false));
    return () => {
      alive = false;
    };
  }, [projectId]);

  const activePage = state
    ? state.pages.find((page) => page.slug === pageSlug) ||
      state.pages.find((page) => page.id === state.homepageId) ||
      state.pages[0]
    : null;

  useEffect(() => {
    if (!state || !activePage) return;
    document.title = activePage.seoTitle || state.name;
    const meta = document.querySelector('meta[name="description"]') || document.createElement('meta');
    meta.setAttribute('name', 'description');
    meta.setAttribute('content', activePage.seoDescription || '');
    document.head.appendChild(meta);
  }, [activePage, state]);

  if (isLoading) return <div className="p-10 text-center text-slate-500">Loading published site...</div>;
  if (!state) return <div className="p-10 text-center text-slate-500">This site is not published.</div>;
  if (!activePage) return <div className="p-10 text-center text-slate-500">This site has no pages yet.</div>;

  return (
    <div className="min-h-screen w-full bg-slate-50 font-sans text-slate-950">
      <VibeSiteNav state={state} activeSlug={activePage.slug} onNavigate={(slug) => navigate(`/vibe/${projectId}/${slug}`)} />
      <VibePageRenderer page={activePage} projectId={projectId} />
    </div>
  );
};
