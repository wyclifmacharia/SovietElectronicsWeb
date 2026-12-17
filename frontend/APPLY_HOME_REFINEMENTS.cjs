/*
 * Soviet Business public homepage refinements.
 * Run from C:\SovietElectronicsWeb\frontend with:
 *   node .\APPLY_HOME_REFINEMENTS.cjs
 * This script patches only src/App.jsx after validation and creates a backup.
 */
const fs = require('node:fs');
const path = require('node:path');
const root = process.cwd();
const appPath = path.join(root, 'src', 'App.jsx');
const cssPath = path.join(root, 'src', 'components', 'HomeRefinements.css');

const stop = (message) => {
  console.error(`NOT APPLIED: ${message}`);
  process.exit(1);
};
if (!fs.existsSync(appPath)) stop('src/App.jsx not found. Run from the frontend root.');
if (!fs.existsSync(cssPath)) stop('HomeRefinements.css not found. Extract the whole ZIP first.');
let text = fs.readFileSync(appPath, 'utf8');
if (!/import\s+BookingSection\s+from\s+['"].*BookingSection\.jsx['"]/.test(text)) {
  stop('Expected BookingSection import not found; current App.jsx structure differs.');
}
if (!/id=["']philosophy["']/.test(text) || !/className=["']philosophy-art["']/.test(text)) {
  stop('Expected Philosophy section not found; current App.jsx structure differs.');
}
const quoteAlready = text.includes('className="philosophy-quote"');
const importAlready = text.includes("'./components/HomeRefinements.css'") || text.includes('"./components/HomeRefinements.css"');
let revised = text;
if (!quoteAlready) {
  const marker = '<div className="philosophy-copy">';
  if (revised.split(marker).length !== 2) {
    stop('Could not uniquely identify Philosophy copy. No changes made.');
  }
  const quote = `
          {/* A self-contained quote CTA in the artwork's open left area. */}
          <aside className="philosophy-quote" aria-label="Request a quote">
            <span className="philosophy-quote-overline">HAVE A PROJECT IN MIND?</span>
            <span className="philosophy-quote-title">Let's bring it to life.</span>
            <a className="philosophy-quote-link" href="#booking">
              Get a Quote <span aria-hidden="true">↗</span>
            </a>
          </aside>

          `;
  revised = revised.replace(marker, quote + marker);
}
if (!importAlready) {
  const importMarker = "import './App.css'";
  if (!revised.includes(importMarker)) stop('App.css import not found; no changes made.');
  revised = revised.replace(importMarker, importMarker + "\nimport './components/HomeRefinements.css'");
}
if (revised === text) {
  console.log('Already applied. No changes needed.');
  process.exit(0);
}
// Back up first; safe for multiple runs.
const suffix = new Date().toISOString().replace(/[:.]/g, '-');
const backup = path.join(root, 'src', `App.jsx.before-layout-quote-${suffix}.txt`);
fs.copyFileSync(appPath, backup, fs.constants.COPYFILE_EXCL);
fs.writeFileSync(appPath, revised, 'utf8');
console.log('Applied booking compact CSS import and Philosophy Get a Quote CTA.');
console.log(`App.jsx backup: ${backup}`);
console.log('Next: npm run lint && npm run build');
