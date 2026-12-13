// The five AI features. `key` is used in URLs (POST /projects/:id/ai/:key) and stored in MongoDB.
export const FEATURES = {
  'clarity-map': {
    label: 'Project Clarity Map',
    // Does the prompt include the project's existing analysis (items)? The map itself must not be anchored on it.
    useAnalysis: false,
    activity: name => `Generated clarity map for ${name}`
  },
  'clarity-lens': {
    label: 'Clarity Lens',
    useAnalysis: false,
    activity: name => `Ran Clarity Lens on ${name}`
  },
  'scope-boundary': {
    label: 'Scope Boundary',
    useAnalysis: true,
    activity: name => `Generated scope boundary for ${name}`
  },
  'project-grief': {
    label: 'Project Grief',
    useAnalysis: true,
    activity: name => `Generated risk analysis for ${name}`
  },
  'client-questions': {
    label: 'Client Questions',
    useAnalysis: true,
    activity: name => `Generated client questions for ${name}`
  }
}

export const FEATURE_KEYS = Object.keys(FEATURES)
