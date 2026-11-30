import type { ExternalPluginConfig } from '@windy/interfaces';

const config: ExternalPluginConfig = {
    name: 'windy-plugin-live-tracking-example',
    version: '1.0.0',
    icon: '⛵',
    title: 'Live Tracking example',
    description: 'Live tracking of sailing races and other journeys on the Windy map.',
    author: 'Windyty, S.E.',
    repository: 'git+https://github.com/windycom/windy-plugin-template.git',
    desktopUI: 'rhpane',
    mobileUI: 'small',
    // The optional competitor ID selects a competitor, so their URL can be shared
    routerPath: '/live-tracking-example/:competitor?',
    private: true,
};

export default config;
