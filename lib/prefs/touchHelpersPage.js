import Adw from 'gi://Adw';

import { buildFeatureRow } from './demoMedia.js';
import { buildEnumToggle, buildPageHeader } from './widgets.js';

const TRIGGER_OPTIONS = [
    {name: 'button', label: 'Corner button'},
    {name: 'three-finger-tap', label: 'Three-finger tap'},
];

export function build(settings) {
    const page = new Adw.PreferencesPage({
        title: 'Touch helpers',
        icon_name: 'touchshell-symbolic',
        name: 'touch-helpers',
    });

    page.add(buildPageHeader(
        'Touch-specific affordances that make GNOME usable without a ' +
        'pointer or keyboard.'
    ));

    page.add(_notifsGroup(settings));
    page.add(_textActionGroup(settings));

    return page;
}

function _notifsGroup(settings) {
    const group = new Adw.PreferencesGroup({
        title: 'Swipe to dismiss notifications',
    });

    group.add(buildFeatureRow(
        'notif-dismiss.webm', 'Notification dismiss',
        settings, 'swipe-to-dismiss-notifications-activation',
        'Swipe up on a banner, or left on a list notification, to dismiss it.'));

    return group;
}

function _textActionGroup(settings) {
    const group = new Adw.PreferencesGroup({
        title: 'Touch text-action FAB',
    });

    group.add(buildFeatureRow(
        'text-action-fab.webm', 'Text-action FAB',
        settings, 'text-action-fab-activation',
        'A Cut / Copy / Paste / Select All bar for touch. Open it from ' +
        'a floating corner button, or with a three-finger tap anywhere.'));

    const triggerRow = new Adw.ActionRow({
        title: 'Open the bar with',
        subtitle:
            'Three-finger tap hides the corner button. The tap is only ' +
            'watched for in that mode.',
    });
    triggerRow.add_suffix(buildEnumToggle(
        settings, 'text-action-fab-trigger', TRIGGER_OPTIONS, triggerRow));
    group.add(triggerRow);

    return group;
}
