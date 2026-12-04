// Renders docs/asyncapi.yaml into docs/api/ (the MQTT API reference page).
// Run after any change to asyncapi.yaml:  npm install  (once), then  npm run api
const path = require('path');
const Generator = require('@asyncapi/generator');

const root = path.resolve(__dirname, '..');
const spec = path.join(root, 'docs', 'asyncapi.yaml');
const out = path.join(root, 'docs', 'api');

(async () => {
  const generator = new Generator('@asyncapi/html-template@3', out, {
    forceWrite: true,
    install: true,
    templateParams: { singleFile: 'false', sidebarOrganization: 'byTagsNoRoot' },
  });
  try {
    await generator.generateFromFile(spec);
    console.log('MQTT API reference written to docs/api/');
  } catch (err) {
    console.error('Failed to build the API reference:', err.message);
    process.exit(1);
  }
})();
