const VIBE_PROJECT_FIELDS = `
      hasNextPage
      hasPreviousPage
      totalCount
      totalPages
      pageSize
      pageNo
      items {
        ItemId
        ProjectId
        OwnerId
        Name
        Slug
        SiteJson
        IsPublished
        CreatedBy
        LastUpdatedDate
      }
`;

const PUBLIC_VIBE_PROJECT_FIELDS = `
      totalCount
      items {
        ItemId
        ProjectId
        OwnerId
        Name
        Slug
        SiteJson
        IsPublished
      }
`;

export const GET_VIBE_PROJECTS_QUERIES = [
  `
  query VibeBuilderProjects($input: DynamicQueryInput) {
    projects: getVibeBuilderProjects(input: $input) {
${VIBE_PROJECT_FIELDS}
    }
  }
`,
  `
  query VibeBuilderProjectItems($input: DynamicQueryInput) {
    projects: getVibeBuilderProjectItems(input: $input) {
${VIBE_PROJECT_FIELDS}
    }
  }
`,
  `
  query VibeBuilderProject($input: DynamicQueryInput) {
    projects: getVibeBuilderProject(input: $input) {
${VIBE_PROJECT_FIELDS}
    }
  }
`,
];

export const GET_PUBLIC_VIBE_PROJECT_QUERIES = [
  `
  query PublicVibeBuilderProjects($input: DynamicQueryInput) {
    projects: getVibeBuilderProjects(input: $input) {
${PUBLIC_VIBE_PROJECT_FIELDS}
    }
  }
`,
  `
  query PublicVibeBuilderProjectItems($input: DynamicQueryInput) {
    projects: getVibeBuilderProjectItems(input: $input) {
${PUBLIC_VIBE_PROJECT_FIELDS}
    }
  }
`,
  `
  query PublicVibeBuilderProject($input: DynamicQueryInput) {
    projects: getVibeBuilderProject(input: $input) {
${PUBLIC_VIBE_PROJECT_FIELDS}
    }
  }
`,
];

export const GET_VIBE_PROJECTS_QUERY = GET_VIBE_PROJECTS_QUERIES[0];
export const GET_PUBLIC_VIBE_PROJECT_QUERY = GET_PUBLIC_VIBE_PROJECT_QUERIES[0];
