module.exports = {
  ci: {
    collect: {
      staticDistDir: './dist',
      numberOfRuns: 1,
      settings: { chromeFlags: '--headless --no-sandbox --disable-dev-shm-usage' },
    },
    assert: {
      assertions: {
        'categories:performance': ['error', { minScore: 0.95 }],
        'categories:accessibility': ['error', { minScore: 1 }],
        'categories:best-practices': ['error', { minScore: 0.95 }],
        'resource-summary:script:size': ['error', { maxNumericValue: 25000 }],
        'resource-summary:total:size': ['error', { maxNumericValue: 80000 }],
      },
    },
    upload: { target: 'filesystem', outputDir: './.lighthouseci/reports' },
  },
};
