import { themes as prismThemes } from 'prism-react-renderer';
import type { Config } from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

const locales = ['en', 'nl'];

// Must run before Docusaurus resolves links between markdown files.
const beforeDefaultRemarkPlugins = [
  [require('./src/remark/doc-links'), { siteDir: __dirname, locales }],
];

const config: Config = {
  title: 'd8a.tech - Documentation',
  tagline: 'Own your analytics with d8a: open-source clickstream analytics compatible with GA4 and Matomo.',
  favicon: 'img/favicon.ico',

  // Set the production url of your site here
  url: process.env.SITE_URL || 'https://docs.d8a.tech/',
  // Set the /<baseUrl>/ pathname under which your site is served
  // For GitHub pages deployment, it is often '/<projectName>/'
  baseUrl: process.env.BASE_URL || '/',

  // GitHub pages deployment config.
  // If you aren't using GitHub pages, you don't need these.
  organizationName: 'd8a-tech', // Usually your GitHub org/user name.
  projectName: 'docs', // Usually your repo name.

  onBrokenLinks: 'throw',

  // Even if you don't use internationalization, you can use this field to set
  // useful metadata like html lang. For example, if your site is Chinese, you
  // may want to replace "en" with "zh-Hans".
  i18n: {
    defaultLocale: 'en',
    locales,
    localeConfigs: {
      en: { label: 'English' },
      nl: { label: 'Nederlands' },
    },
  },

  // Enable mermaid support
  themes: ['@docusaurus/theme-mermaid'],

  // Enable mermaid code blocks in markdown
  markdown: {
    mermaid: true,
    hooks: {
      onBrokenMarkdownLinks: 'warn',
    },
  },

  presets: [
    [
      'classic',
      {
        docs: {
          path: 'oss',
          routeBasePath: 'oss',
          sidebarPath: './sidebars.ts',
          // The pages are synced from the d8a repository, edits made here would be overwritten.
          editUrl: ({ docPath }) => `https://github.com/d8a-tech/d8a/tree/master/docs/docs/${docPath}`,
          beforeDefaultRemarkPlugins,
        },
        theme: {
          customCss: './src/css/custom.css',
        },
        googleTagManager: {
          containerId: 'GTM-NNRBG2HH',
        },
      } satisfies Preset.Options,
    ],
  ],

  plugins: [
    [
      '@docusaurus/plugin-content-docs',
      {
        id: 'cloud',
        path: 'cloud',
        routeBasePath: 'cloud',
        sidebarPath: './sidebarsCloud.ts',
        beforeDefaultRemarkPlugins,
      },
    ],
    [
      '@docusaurus/plugin-client-redirects',
      {
        // Old URLs: from the root of docs.d8a.tech, and from before the pages moved out of articles/.
        createRedirects: (path: string) => {
          if (!path.startsWith('/oss/') || path === '/oss/') return undefined;
          const page = path.slice('/oss/'.length);
          return page === 'getting-started' ? ['/getting-started'] : [`/articles/${page}`, `/oss/articles/${page}`];
        },
        redirects: [
          { from: '/articles/destinations/bigquery', to: '/oss/warehouses/bigquery' },
          { from: '/oss', to: '/oss/getting-started' },
          { from: '/cloud', to: '/cloud/getting-started' },
          // Cloud-only pages that used to be in the Open Source section.
          { from: ['/articles/mcp', '/oss/articles/mcp'], to: '/cloud/mcp' },
          { from: ['/articles/bot-detection', '/oss/articles/bot-detection'], to: '/cloud/bot-detection' },
          // Open Source pages that used to be in the Cloud section too.
          { from: '/cloud/traffic-filtering', to: '/oss/traffic-filtering' },
        ],
      },
    ],
  ],

  clientModules: [
    require.resolve('./plugins/spa-tracking'),
    require.resolve('./plugins/klaro'),
  ],

  themeConfig: {
    // Replace with your project's social card
    image: 'img/d8a-social-card-2026.jpg',
    navbar: {
      title: 'd8a.tech',
      logo: {
        alt: 'd8a.tech logo',
        src: 'img/d8a-logo.svg',
        srcDark: 'img/d8a-logo-dark.svg',
      },
      items: [
        {
          type: 'docSidebar',
          sidebarId: 'defaultSidebar',
          position: 'left',
          label: 'Open Source',
        },
        {
          type: 'docSidebar',
          docsPluginId: 'cloud',
          sidebarId: 'defaultSidebar',
          position: 'left',
          label: 'Cloud',
        },
        {
          href: 'https://d8a.tech/',
          label: 'Website',
          position: 'right',
        },
        {
          href: 'https://github.com/d8a-tech/d8a',
          label: 'GitHub',
          position: 'right',
        },
        {
          type: 'localeDropdown',
          position: 'right',
        },
      ],
    },
    footer: {
      style: 'dark',
      links: [
        {
          title: 'Community',
          items: [
            {
              label: 'Discord',
              href: 'https://discord.gg/EegbcdsWUc',
            },
          ],
        },
      ],
      copyright: `Copyright © 2024-${new Date().getFullYear()} d8a-tech. Built with Docusaurus.`,
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
