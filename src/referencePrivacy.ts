// Older versions and some current tools retain editable drafts on this origin.
// Do not start optional scripts when one of these workspaces is present.
const draftKeys = new Set([
  'json-prettify:raw-json', 'yaml-prettify:raw-yaml', 'html-wysiwyg-editor--html',
  'regex-tester:regex', 'benchmark-builder:suites', 'benchmark-builder:unit',
  'ipv4-range-expander:startAddress', 'ipv4-range-expander:endAddress',
  'ipv4-converter:ip', 'ipv4-subnet-calculator:ip', 'mac-address-generator-prefix',
]);

export function referenceScriptsAllowed() {
  const guide = document.querySelector<HTMLElement>('#site-guide[data-reference-path]');
  if (location.search || location.hash || guide?.dataset.referencePath !== location.pathname) {
    return false;
  }
  try {
    return !Object.keys(localStorage).some(key => draftKeys.has(key));
  }
  catch {
    return false;
  }
}

export function watchReferenceDrafts() {
  window.addEventListener('storage', (event) => {
    if (event.key && draftKeys.has(event.key) && event.newValue !== null) {
      location.reload();
    }
  });
}
