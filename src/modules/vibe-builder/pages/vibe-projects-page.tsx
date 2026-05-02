import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { createNewProject, deleteProject, listCurrentUserProjects } from '../services/vibe-builder.service';
import { VibeProjectRecord, VibeWebsiteState } from '../types';

type ProjectRow = { record: VibeProjectRecord; state: VibeWebsiteState };

export const VibeProjectsPage = () => {
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadProjects = () => {
    setIsLoading(true);
    listCurrentUserProjects()
      .then(setProjects)
      .finally(() => setIsLoading(false));
  };

  useEffect(loadProjects, []);

  const handleCreate = async () => {
    const name = window.prompt('Website name', 'New Vibe Site');
    if (!name?.trim()) return;
    await createNewProject(name);
    loadProjects();
  };

  const handleDelete = async (row: ProjectRow) => {
    const itemId = row.record.ItemId || row.record.itemId;
    if (!itemId || !window.confirm(`Delete ${row.state.name}?`)) return;
    await deleteProject(itemId);
    loadProjects();
  };

  return (
    <div className="min-h-[calc(100vh-74px)] bg-slate-100 p-5 text-slate-950">
      <div className="mb-5 flex flex-col gap-4 rounded-[1.75rem] border bg-white p-5 shadow-sm md:flex-row md:items-center md:justify-between">
        <div>
          <div className="text-xs font-black uppercase tracking-[0.3em] text-cyan-600">VibeBuilder SaaS</div>
          <h1 className="mt-2 text-3xl font-black">Websites</h1>
          <p className="mt-1 text-sm text-slate-500">Create and manage the sites scoped to your IAM account.</p>
        </div>
        <button className="rounded-full bg-slate-950 px-5 py-3 text-sm font-black text-white" onClick={handleCreate}>Create website</button>
      </div>

      {isLoading ? (
        <div className="rounded-3xl bg-white p-8 text-slate-500">Loading projects...</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((row) => (
            <article key={row.state.projectId} className="rounded-[1.5rem] border bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-black">{row.state.name}</h2>
                  <p className="mt-1 text-sm text-slate-500">/{row.state.siteSlug || row.state.projectId}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-black ${row.state.published ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                  {row.state.published ? 'Published' : 'Draft'}
                </span>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2 text-center text-xs font-bold text-slate-500">
                <div className="rounded-2xl bg-slate-50 p-3"><div className="text-lg font-black text-slate-950">{row.state.pages.length}</div>Pages</div>
                <div className="rounded-2xl bg-slate-50 p-3"><div className="text-lg font-black text-slate-950">{row.state.pages.reduce((sum, page) => sum + page.components.length, 0)}</div>Blocks</div>
                <div className="rounded-2xl bg-slate-50 p-3"><div className="text-lg font-black text-slate-950">{row.state.published ? 'Yes' : 'No'}</div>Live</div>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link className="rounded-full bg-slate-950 px-4 py-2 text-sm font-black text-white" to={`/vibe-builder/editor/${row.state.projectId}`}>Open editor</Link>
                <Link className="rounded-full border px-4 py-2 text-sm font-black" to={`/vibe/${row.state.projectId}`} target="_blank">View live</Link>
                <button className="rounded-full border border-rose-200 px-4 py-2 text-sm font-black text-rose-600" onClick={() => handleDelete(row)}>Delete</button>
              </div>
            </article>
          ))}
          {!projects.length && <div className="rounded-3xl bg-white p-8 text-slate-500">No projects yet. Create your first website.</div>}
        </div>
      )}
    </div>
  );
};
