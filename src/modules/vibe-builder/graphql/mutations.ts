export const INSERT_VIBE_PROJECT_MUTATIONS = [
  `
  mutation InsertVibeBuilderProject($input: VibeBuilderProjectInsertInput!) {
    result: insertVibeBuilderProject(input: $input) {
      itemId
      totalImpactedData
      acknowledged
    }
  }
`,
  `
  mutation InsertVibeBuilderProjectItem($input: VibeBuilderProjectItemInsertInput!) {
    result: insertVibeBuilderProjectItem(input: $input) {
      itemId
      totalImpactedData
      acknowledged
    }
  }
`,
];

export const UPDATE_VIBE_PROJECT_MUTATIONS = [
  `
  mutation UpdateVibeBuilderProject($filter: String!, $input: VibeBuilderProjectUpdateInput!) {
    result: updateVibeBuilderProject(filter: $filter, input: $input) {
      itemId
      totalImpactedData
      acknowledged
    }
  }
`,
  `
  mutation UpdateVibeBuilderProjectItem($filter: String!, $input: VibeBuilderProjectItemUpdateInput!) {
    result: updateVibeBuilderProjectItem(filter: $filter, input: $input) {
      itemId
      totalImpactedData
      acknowledged
    }
  }
`,
];

export const INSERT_VIBE_PROJECT_MUTATION = INSERT_VIBE_PROJECT_MUTATIONS[0];
export const UPDATE_VIBE_PROJECT_MUTATION = UPDATE_VIBE_PROJECT_MUTATIONS[0];

export const INSERT_VIBE_CONTACT_SUBMISSION_MUTATIONS = [
  `
  mutation InsertVibeContactSubmission($input: VibeContactSubmissionInsertInput!) {
    result: insertVibeContactSubmission(input: $input) {
      itemId
      totalImpactedData
      acknowledged
    }
  }
`,
  `
  mutation InsertVibeContactSubmissionItem($input: VibeContactSubmissionItemInsertInput!) {
    result: insertVibeContactSubmissionItem(input: $input) {
      itemId
      totalImpactedData
      acknowledged
    }
  }
`,
];
