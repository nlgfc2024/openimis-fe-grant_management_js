import flatten from 'flat';
import messages from './translations/en.json';

const DEFAULT_CONFIG = {
  translations: [{ key: 'en', messages: flatten(messages) }],
};

export const GrantManagementModule = (config = {}) => ({ ...DEFAULT_CONFIG, ...config });