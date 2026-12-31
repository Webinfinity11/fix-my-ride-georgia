// Rollup has resolved every literal import to a hashed file here. Bind the retry
// to that same file at build time. Never execute a URL parsed from an exception.
export function routeLoadingPlugin() {
  return {
    name: 'fixup-route-loading',
    apply: 'build',
    renderChunk(code, chunk, options) {
      if (options.format !== 'es' || options.sourcemap || !chunk.dynamicImports.length) return;
      const edits = [];
      function visit(node) {
        if (!node || typeof node !== 'object') return;
        if (node.type === 'ImportExpression') {
          const file = node.source.value;
          if (typeof file === 'string' && file.startsWith('./') && chunk.dynamicImports.includes('assets/' + file.slice(2))) {
            const url = JSON.stringify(file);
            edits.push([node.end, `.catch(error => {
              if (!window.__fixupRecovery?.retryChunk) throw error;
              return window.__fixupRecovery.retryChunk(error, new URL(${url}, import.meta.url));
            })`]);
          }
          return;
        }
        for (const value of Object.values(node)) {
          if (Array.isArray(value)) value.forEach(visit);
          else if (value?.type) visit(value);
        }
      }
      visit(this.parse(code));
      if (!edits.length) return;
      for (const [at, suffix] of edits.sort(([a], [b]) => b - a)) {
        code = code.slice(0, at) + suffix + code.slice(at);
      }
      return { code, map: null };
    },
  };
}
