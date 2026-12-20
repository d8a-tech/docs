// Synced pages keep the links of the site they were written for: root-relative
// ones (/articles/x, /nl/articles/x) and relative ones to pages that may not be
// copied to the same section. This points them at the page in the current
// section, or at its Open Source version when the section has no such page.

const fs = require('node:fs');
const path = require('node:path');

const FILE = /^(?:i18n\/([^/]+)\/docusaurus-plugin-content-docs(-cloud)?\/current|(oss|cloud))\/(.*)$/;

module.exports = function docLinks({ siteDir, locales }) {
  const localePrefix = new RegExp(`^/(?:${locales.join('|')})(?=/)`);

  const hasDoc = (section, doc) =>
    [doc, `${doc}/index`, `${doc}/${path.posix.basename(doc)}`].some((candidate) =>
      ['.md', '.mdx'].some((ext) => fs.existsSync(path.join(siteDir, section, candidate + ext))),
    );

  function findDoc(section, doc) {
    // Cloud pages live one level up: /oss/articles/x is /cloud/x.
    const inCloud = doc.replace(/^articles\//, '');
    if (section === 'cloud' && hasDoc('cloud', inCloud)) return `/cloud/${inCloud}`;
    return [doc, `articles/${doc}`].filter((d) => hasDoc('oss', d)).map((d) => `/oss/${d}`)[0];
  }

  function rewrite(url, file) {
    const [, target, suffix] = url.match(/^([^?#]*)(.*)$/);
    const [, locale, cloudId, dir, page] = file;
    const section = dir || (cloudId ? 'cloud' : 'oss');

    if (target.startsWith('/')) {
      const doc = target.replace(localePrefix, '').replace(/^\/|\/$/g, '');
      const found = doc && findDoc(section, doc);
      return found ? found + suffix : url;
    }
    if (/^[a-z][a-z+.-]*:/i.test(target) || !/\.mdx?$/.test(target)) return url;
    const relative = path.posix.join(path.posix.dirname(page), target);
    const roots = [section, locale && file[0].slice(0, -page.length)].filter(Boolean);
    if (roots.some((root) => fs.existsSync(path.join(siteDir, root, relative)))) return url;
    const found = findDoc(section, relative.replace(/\.mdx?$/, '').replace(/\/index$/, ''));
    return found ? found + suffix : url;
  }

  return (tree, vfile) => {
    const file = path.relative(siteDir, vfile.path).split(path.sep).join('/').match(FILE);
    if (!file) return;
    (function visit(node) {
      if (node.type === 'link' || node.type === 'definition') node.url = rewrite(node.url, file);
      node.children?.forEach(visit);
    })(tree);
  };
};
