'use strict';
// Non-destructive, repeat-safe integration into the two existing React components.
// Run from C:\SovietElectronicsWeb. The scripts are deliberately strict: no guessing.
const fs = require('fs');
const path = require('path');
const root = process.cwd();
const changes = [];

function insertOnce(source, needle, addition, label) {
  if (source.includes(addition)) return source;
  const count = source.split(needle).length - 1;
  if (count !== 1) throw new Error(`${label}: expected exactly one integration anchor, found ${count}. No application files have been modified.`);
  return source.replace(needle, addition + needle);
}
function replaceOnce(source, needle, replacement, label) {
  if (source.includes(replacement)) return source;
  const count = source.split(needle).length - 1;
  if (count !== 1) throw new Error(`${label}: expected exactly one integration anchor, found ${count}. No application files have been modified.`);
  return source.replace(needle, replacement);
}

function patchAdmin(s) {
  s = insertOnce(s,
    "import ServiceControlsModal from './ServiceControlsModal.jsx'",
    "import ServiceOfferingsModal from './ServiceOfferingsModal.jsx'\n",
    'Admin offerings import');
  s = insertOnce(s,
    "  const [serviceControls, setServiceControls] = useState(null)",
    "  const [offeringsService, setOfferingsService] = useState(null)\n",
    'Admin offerings state');
  // Match the stable actions container, not a whitespace-sensitive button fragment.
  // This preserves Manage Service and Visibility/Delete in their existing order.
  if (!s.includes('onClick={() => setOfferingsService(service)}')) {
    const actionHost = '<div className="asc-service-row-actions">';
    const offeringButton = `
                            <button
                              type="button"
                              className="asc-quick-controls asc-offerings-action"
                              onClick={() => setOfferingsService(service)}
                            >
                              Offerings ↗
                            </button>`;
    s = replaceOnce(s, actionHost, actionHost + offeringButton, 'Per-service offerings action');
  }
  // The serviceDialog expression may appear in multiple UI branches on customized
  // versions of the page. Select a UNIQUE sibling modal anchor instead.
  // Do not modify either existing serviceDialog branch.
  if (!s.includes('<ServiceOfferingsModal')) {
    const modalAnchors = [
      '      {categoryDialog !== null && (',
      '      {serviceControls !== null && (',
    ];
    const matchingAnchors = modalAnchors.filter((candidate) =>
      s.split(candidate).length - 1 === 1
    );
    if (matchingAnchors.length === 0) {
      const counts = modalAnchors.map((candidate) =>
        `${candidate.trim()} => ${s.split(candidate).length - 1}`
      ).join('; ');
      throw new Error(`Admin offerings modal: no unique safe insertion anchor (${counts}). No application files have been modified.`);
    }
    s = insertOnce(s,
      matchingAnchors[0],
      '      {offeringsService !== null && (\n        <ServiceOfferingsModal\n          key={`service-offerings-${offeringsService.id}`}\n          service={offeringsService}\n          token={token}\n          onClose={() => setOfferingsService(null)}\n          onUnauthorized={onLogout}\n        />\n      )}\n\n',
      'Admin offerings modal');
  }
  return s;
}

function patchPublic(s) {
  s = insertOnce(s,
    "import './ServicesSection.css'",
    "import ServiceOfferingsPreview from './ServiceOfferingsPreview.jsx'\n",
    'Public offerings import');
  s = replaceOnce(s,
    'function ServiceCard({ service, index }) {\n  const [imageFailed, setImageFailed] = useState(false)',
    'function ServiceCard({ service, index, offerings }) {\n  const [imageFailed, setImageFailed] = useState(false)',
    'ServiceCard props');
  s = replaceOnce(s,
    '        <div className="sv-card-top">\n          <span>',
    '        <ServiceOfferingsPreview offerings={offerings} serviceName={service.name} />\n\n        <div className="sv-card-top">\n          <span>',
    'ServiceCard offerings preview');
  s = insertOnce(s,
    "  const [status, setStatus] = useState('loading')",
    "  const [offerings, setOfferings] = useState([])\n",
    'Public offerings state');
  s = insertOnce(s,
    '  const visibleServices = services.slice(0, 9)',
    "  // Load all active sub-offerings once; failures must never hide the service cards.\n" +
    "  useEffect(() => {\n" +
    "    const controller = new AbortController()\n" +
    "    async function loadOfferings() {\n" +
    "      try {\n" +
    "        const response = await fetch('/api/service-offerings', {\n" +
    "          cache: 'no-store', signal: controller.signal,\n" +
    "        })\n" +
    "        if (!response.ok) throw new Error(`Offerings API returned ${response.status}`)\n" +
    "        const payload = await response.json()\n" +
    "        if (payload.success !== true || !Array.isArray(payload.offerings)) {\n" +
    "          throw new Error('Unexpected service offerings response')\n" +
    "        }\n" +
    "        if (!controller.signal.aborted) setOfferings(payload.offerings)\n" +
    "      } catch (error) {\n" +
    "        if (!controller.signal.aborted) console.warn('Service offerings unavailable:', error)\n" +
    "      }\n" +
    "    }\n" +
    "    loadOfferings()\n" +
    "    return () => controller.abort()\n" +
    "  }, [])\n\n",
    'Public offerings fetch');
  s = insertOnce(s,
    '                      <ServiceCard\n',
    '',
    'Service card mapping anchor'); // strict existence validation; actual prop injected below
  s = insertOnce(s,
    '                      service={service}\n                      index={index}',
    '                      offerings={offerings.filter((item) => Number(item.service_id) === Number(service.id))}\n',
    'Per-service public offerings');
  return s;
}

const tasks = [
  { rel: 'frontend/src/admin/AdminServicesCategories.jsx', fn: patchAdmin },
  { rel: 'frontend/src/components/ServicesSection.jsx', fn: patchPublic },
];
try {
  for (const item of tasks) {
    const file = path.join(root, item.rel);
    if (!fs.existsSync(file)) throw new Error(`Missing ${item.rel}. Extract the ZIP into the project root first.`);
    const original = fs.readFileSync(file, 'utf8');
    // The project's Windows files may use CRLF. Match anchors in a temporary
    // LF-normalized copy, then restore each original file's newline format.
    // This avoids changing existing formatting merely to integrate a feature.
    const lineEnding = original.includes('\r\n') ? '\r\n' : '\n';
    const normalized = original.replace(/\r\n?/g, '\n');
    const patched = item.fn(normalized);
    const next = lineEnding === '\r\n'
      ? patched.replace(/\n/g, '\r\n')
      : patched;
    changes.push({ file, original, next, rel: item.rel });
  }
  for (const name of [
    'frontend/src/admin/ServiceOfferingsModal.jsx',
    'frontend/src/admin/ServiceOfferingsModal.css',
    'frontend/src/components/ServiceOfferingsPreview.jsx',
    'frontend/src/components/ServiceOfferingsPreview.css',
  ]) {
    if (!fs.existsSync(path.join(root, name))) throw new Error(`Missing ${name}. Extract the ZIP first.`);
  }
} catch (error) {
  console.error('SAFE STOP:', error.message);
  process.exitCode = 1;
  return;
}
for (const { file, original, next, rel } of changes) {
  if (original === next) {
    console.log(`Already integrated: ${rel}`);
    continue;
  }
  const backup = `${file}.before-service-offerings-b2.txt`;
  if (!fs.existsSync(backup)) fs.writeFileSync(backup, original);
  fs.writeFileSync(file, next);
  console.log(`Integrated: ${rel}`);
  console.log(`Backup: ${backup}`);
}
console.log('SUCCESS: Service offerings admin editor and public hover preview installed.');
console.log('Next: cd frontend && npm run lint && npm run build');
