import React from 'react';

describe('Clinician Web App', () => {
  it('should have proper test environment setup', () => {
    expect(window.matchMedia).toBeDefined();
    expect(window.localStorage).toBeDefined();
    expect(global.fetch).toBeDefined();
  });

  it('should be able to create React elements', () => {
    const element = React.createElement('div', { 'data-testid': 'test' }, 'Hello World');
    expect(element).toBeDefined();
    expect(element.type).toBe('div');
  });
});
