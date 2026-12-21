const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Add support for additional file extensions
config.resolver.sourceExts.push('cjs');

// Suppress WebSocket warnings in production
config.transformer = {
  ...config.transformer,
  minifierConfig: {
    keep_classnames: true,
    keep_fnames: true,
    mangle: {
      keep_classnames: true,
      keep_fnames: true,
    },
  },
};

// Suppress specific warnings
config.resolver.resolverMainFields = ['react-native', 'browser', 'main'];

// The website, the admin dashboard and the backend are separate projects that live in this folder,
// each with its own node_modules (and .next builds). The app never imports them, so keep Metro from
// crawling and watching them: on Windows, watching all those files makes Metro time out with
// "Failed to start watch mode".
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const separateProjects = ['website', 'admin', 'backend'].map(
  (dir) => new RegExp(`^${escape(path.join(__dirname, dir))}[\\\\/].*`)
);
const existing = config.resolver.blockList;
config.resolver.blockList = [
  ...(Array.isArray(existing) ? existing : existing ? [existing] : []),
  ...separateProjects,
];

module.exports = config;