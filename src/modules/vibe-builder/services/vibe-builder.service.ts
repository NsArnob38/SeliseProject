import { graphqlClient } from '@/lib/graphql-client';
import { useAuthStore } from '@/state/store/auth';
import { GET_PUBLIC_VIBE_PROJECT_QUERIES, GET_VIBE_PROJECTS_QUERIES } from '../graphql/queries';
import {
  INSERT_VIBE_CONTACT_SUBMISSION_MUTATIONS,
  INSERT_VIBE_PROJECT_MUTATIONS,
  UPDATE_VIBE_PROJECT_MUTATIONS,
} from '../graphql/mutations';
import { VibeContactSubmission, VibeGatewayResult, VibeProjectRecord, VibeWebsiteState } from '../types';
import { createWebsiteState } from '../data/defaults';

const LOCAL_PROJECT_PREFIX = 'vibe-builder-project:';
const LOCAL_OWNER_PREFIX = 'vibe-builder-owner:';
const LOCAL_GATEWAY_ITEM_PREFIX = 'vibe-builder-gateway-item:';
const LOCAL_SUBMISSIONS_PREFIX = 'vibe-builder-submissions:';

const decodeToken = (token: string | null): Record<string, any> => {
  if (!token) return {};
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(decodeURIComponent(atob(base64).split('').map((c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`).join('')));
  } catch {
    return {};
  }
};

export const getAuthenticatedUserId = () => {
  const { accessToken, user, selectedOrgId } = useAuthStore.getState();
  const claims = decodeToken(accessToken);
  return (
    claims.sub ||
    claims.user_id ||
    claims.UserId ||
    claims.email ||
    (user as any)?.itemId ||
    (user as any)?.id ||
    selectedOrgId ||
    'anonymous-user'
  );
};

const serializeProject = (state: VibeWebsiteState) => ({
  ProjectId: state.projectId,
  OwnerId: state.ownerId,
  Name: state.name,
  Slug: state.projectId,
  SiteJson: JSON.stringify(state),
  IsPublished: state.published,
});

const normalizeState = (state: VibeWebsiteState): VibeWebsiteState => ({
  ...state,
  siteSlug: state.siteSlug || state.projectId,
  homepageId: state.homepageId || state.pages[0]?.id || '',
  pages: state.pages.map((page) => ({
    ...page,
    seoTitle: page.seoTitle || page.name,
    seoDescription: page.seoDescription || '',
    backgroundColor: page.backgroundColor || '#f8fafc',
    showInNavigation: page.showInNavigation ?? true,
  })),
});

const canUseLocalStorage = () => typeof window !== 'undefined' && Boolean(window.localStorage);

const localProjectKey = (projectId: string) => `${LOCAL_PROJECT_PREFIX}${projectId}`;
const localOwnerKey = (ownerId: string) => `${LOCAL_OWNER_PREFIX}${ownerId}`;
const localGatewayItemKey = (projectId: string) => `${LOCAL_GATEWAY_ITEM_PREFIX}${projectId}`;
const localSubmissionsKey = (projectId: string) => `${LOCAL_SUBMISSIONS_PREFIX}${projectId}`;

const saveProjectLocally = (state: VibeWebsiteState) => {
  if (!canUseLocalStorage()) return;

  const updatedState = {
    ...state,
    updatedAt: new Date().toISOString(),
  };

  window.localStorage.setItem(localProjectKey(updatedState.projectId), JSON.stringify(updatedState));
  window.localStorage.setItem(localOwnerKey(updatedState.ownerId), updatedState.projectId);
};

const getLocalProjectById = (projectId: string): VibeWebsiteState | null => {
  if (!canUseLocalStorage()) return null;

  const rawProject = window.localStorage.getItem(localProjectKey(projectId));
  if (!rawProject) return null;

  try {
    return normalizeState(JSON.parse(rawProject) as VibeWebsiteState);
  } catch {
    return null;
  }
};

const getLocalProjectByOwner = (ownerId: string): VibeWebsiteState | null => {
  if (!canUseLocalStorage()) return null;

  const projectId = window.localStorage.getItem(localOwnerKey(ownerId));
  return projectId ? getLocalProjectById(projectId) : null;
};

const getLocalGatewayItemId = (projectId: string) => {
  if (!canUseLocalStorage()) return undefined;
  return window.localStorage.getItem(localGatewayItemKey(projectId)) || undefined;
};

const setLocalGatewayItemId = (projectId: string, itemId?: string) => {
  if (!canUseLocalStorage() || !itemId) return;
  window.localStorage.setItem(localGatewayItemKey(projectId), itemId);
};

const parseProject = (record: VibeProjectRecord | undefined, ownerId?: string): VibeWebsiteState | null => {
  if (!record?.SiteJson) return null;
  try {
    const parsed = JSON.parse(record.SiteJson) as VibeWebsiteState;
    return normalizeState({
      ...parsed,
      ownerId: parsed.ownerId || record.OwnerId || ownerId || '',
      projectId: parsed.projectId || record.ProjectId || record.ItemId || record.itemId || '',
      published: Boolean(parsed.published ?? record.IsPublished),
    });
  } catch {
    return null;
  }
};

const queryProjects = async (queries: string[], input: Record<string, unknown>) => {
  let lastError: unknown;

  for (const query of queries) {
    try {
      return await graphqlClient.query<{ projects?: { items?: VibeProjectRecord[] } }>({
        query,
        variables: { input },
      });
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError;
};

const mutateProject = async (mutations: string[], variables: Record<string, unknown>) => {
  let lastError: unknown;

  for (const mutation of mutations) {
    try {
      return await graphqlClient.mutate<{ result: VibeGatewayResult }>({
        query: mutation,
        variables,
      });
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError;
};

const findProjectRecord = async (projectId: string, ownerId: string) => {
  const response = await queryProjects(GET_VIBE_PROJECTS_QUERIES, {
    filter: JSON.stringify({ ProjectId: projectId, OwnerId: ownerId, IsDeleted: false }),
    sort: JSON.stringify({ LastUpdatedDate: -1 }),
    pageNo: 1,
    pageSize: 1,
  });

  return response.projects?.items?.[0];
};

export const fetchCurrentUserProject = async (projectId?: string): Promise<{
  state: VibeWebsiteState;
  itemId?: string;
  syncSource: 'gateway' | 'local';
}> => {
  const ownerId = getAuthenticatedUserId();
  const localState = getLocalProjectByOwner(ownerId);

  try {
    const response = await queryProjects(GET_VIBE_PROJECTS_QUERIES, {
      filter: JSON.stringify({ OwnerId: ownerId, ...(projectId ? { ProjectId: projectId } : {}), IsDeleted: false }),
      sort: JSON.stringify({ LastUpdatedDate: -1 }),
      pageNo: 1,
      pageSize: 1,
    });

    const record = response.projects?.items?.[0];
    const state = parseProject(record, ownerId);
    const gatewayItemId = record?.ItemId || record?.itemId;
    setLocalGatewayItemId(state?.projectId || record?.ProjectId || '', gatewayItemId);
    return {
      state: state || localState || createWebsiteState(ownerId),
      itemId: gatewayItemId,
      syncSource: 'gateway' as const,
    };
  } catch {
    return { state: localState || createWebsiteState(ownerId), syncSource: 'local' as const };
  }
};

export const listCurrentUserProjects = async () => {
  const ownerId = getAuthenticatedUserId();
  const response = await queryProjects(GET_VIBE_PROJECTS_QUERIES, {
    filter: JSON.stringify({ OwnerId: ownerId, IsDeleted: false }),
    sort: JSON.stringify({ LastUpdatedDate: -1 }),
    pageNo: 1,
    pageSize: 50,
  });

  return (response.projects?.items || [])
    .map((record) => ({ record, state: parseProject(record, ownerId) }))
    .filter((item): item is { record: VibeProjectRecord; state: VibeWebsiteState } => Boolean(item.state));
};

export const createNewProject = async (name: string) => {
  const ownerId = getAuthenticatedUserId();
  const project = normalizeState({
    ...createWebsiteState(ownerId),
    name,
    siteSlug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'site',
    updatedAt: new Date().toISOString(),
  });
  const response = await saveProject(project);
  return { project, response };
};

export const deleteProject = async (itemId: string) => {
  return mutateProject(UPDATE_VIBE_PROJECT_MUTATIONS, {
    filter: JSON.stringify({ _id: itemId }),
    input: { IsDeleted: true },
  });
};

export const saveProject = async (state: VibeWebsiteState, itemId?: string) => {
  const scopedState = {
    ...state,
    ownerId: getAuthenticatedUserId(),
    updatedAt: new Date().toISOString(),
  };
  const payload = serializeProject(scopedState);

  saveProjectLocally(scopedState);

  try {
    const knownGatewayItemId = itemId || getLocalGatewayItemId(scopedState.projectId);

    if (knownGatewayItemId) {
      const updateByItemId = await mutateProject(UPDATE_VIBE_PROJECT_MUTATIONS, {
        filter: JSON.stringify({ _id: knownGatewayItemId }),
        input: payload,
      });

      if ((updateByItemId.result?.totalImpactedData ?? 0) > 0) {
        setLocalGatewayItemId(scopedState.projectId, knownGatewayItemId);
        return {
          ...updateByItemId,
          result: {
            ...updateByItemId.result,
            itemId: updateByItemId.result?.itemId || knownGatewayItemId,
          },
          syncSource: 'gateway' as const,
        };
      }
    }

    const existingRecord = await findProjectRecord(scopedState.projectId, scopedState.ownerId);
    const gatewayItemId = existingRecord?.ItemId || existingRecord?.itemId;

    if (gatewayItemId) {
      const result = await mutateProject(UPDATE_VIBE_PROJECT_MUTATIONS, {
        filter: JSON.stringify({ _id: gatewayItemId }),
        input: payload,
      });
      return {
        ...result,
        result: {
          ...result.result,
          itemId: result.result?.itemId || gatewayItemId,
        },
        syncSource: 'gateway' as const,
      };
    }

    const result = await mutateProject(INSERT_VIBE_PROJECT_MUTATIONS, { input: payload });
    setLocalGatewayItemId(scopedState.projectId, result.result?.itemId);
    return { ...result, syncSource: 'gateway' as const };
  } catch {
    const localResult: VibeGatewayResult = {
      itemId: scopedState.projectId,
      totalImpactedData: 1,
      acknowledged: true,
    };

    return itemId
      ? { updateVibeBuilderProject: localResult, syncSource: 'local' as const }
      : { insertVibeBuilderProject: localResult, syncSource: 'local' as const };
  }
};

export const fetchPublishedProject = async (projectId: string) => {
  try {
    const filters = [
      { ProjectId: projectId, IsPublished: true, IsDeleted: false },
      { ProjectId: projectId, IsPublished: true },
    ];

    for (const filter of filters) {
      const response = await queryProjects(GET_PUBLIC_VIBE_PROJECT_QUERIES, {
        filter: JSON.stringify(filter),
        sort: '{}',
        pageNo: 1,
        pageSize: 1,
      });

      const published = parseProject(response.projects?.items?.[0]) || getLocalProjectById(projectId);
      if (published?.published) {
        return published;
      }
    }

    return null;
  } catch {
    const localState = getLocalProjectById(projectId);
    return localState?.published ? localState : null;
  }
};

export const saveContactSubmission = async (submission: Omit<VibeContactSubmission, 'id' | 'createdAt'>) => {
  const nextSubmission: VibeContactSubmission = {
    ...submission,
    id: `submission-${Date.now()}`,
    createdAt: new Date().toISOString(),
  };

  if (canUseLocalStorage()) {
    const key = localSubmissionsKey(submission.projectId);
    const current = JSON.parse(window.localStorage.getItem(key) || '[]') as VibeContactSubmission[];
    window.localStorage.setItem(key, JSON.stringify([nextSubmission, ...current]));
  }

  try {
    await mutateProject(INSERT_VIBE_CONTACT_SUBMISSION_MUTATIONS, {
      input: {
        ProjectId: nextSubmission.projectId,
        PageSlug: nextSubmission.pageSlug,
        Name: nextSubmission.name,
        Email: nextSubmission.email,
        Message: nextSubmission.message,
        SubmittedAt: nextSubmission.createdAt,
      },
    });
  } catch {
    // Local fallback keeps public contact forms usable until the SELISE schema is created.
  }

  return nextSubmission;
};

export const listContactSubmissions = (projectId: string) => {
  if (!canUseLocalStorage()) return [];
  return JSON.parse(window.localStorage.getItem(localSubmissionsKey(projectId)) || '[]') as VibeContactSubmission[];
};
