import Clutter from 'gi://Clutter';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

import { ActivationBinding } from './activation.js';
import { monitorForPoint } from './utils.js';

const DEFAULT_MIN_DISTANCE_PX = 60;

// Base for the screen-edge swipe gestures (top-right, top-center,
// bottom-edge, left-edge). Each one is a Clutter.PanGesture in CAPTURE
// phase on global.stage so that bezel-originating sequences reach us
// before Mutter's EdgeDragAction can grab them. See
// project_pan_gesture_pattern.md.
//
// Two modes:
//   - Default (fire-on-threshold): subclass overrides _isInZone()/_fire(),
//     passes direction + minDistance. Used by TopRight/TopCenter — these
//     just need a one-shot trigger when the swipe crosses a threshold.
//   - Streaming (opts.stream === true): subclass overrides _isInZone() and
//     the four hooks _streamBegin/_streamUpdate/_streamEnd/_streamCancel
//     to drive a per-frame animation (e.g. 1:1 overview reveal) or to run
//     their own tracking (left-edge swipe and hold). direction and
//     minDistance are not used.
//
// Optionally override _canStart(event) in either mode to add a
// pre-condition; it receives the sequence's begin event. Pass
// opts.gestureProps to set extra Clutter.PanGesture construct properties
// on the stage gesture (e.g. begin_threshold, max_n_points).
//
// Swipes that start on the panel: panel buttons open their menus from a
// Clutter.ClickGesture that recognizes on press (so does the panel's own
// window-drag gesture on bare panel). A finger landing on one would open
// the menu before the swipe moved far enough to recognize, and the menu's
// grab then captures the rest of the touch sequence, so the stage gesture
// never sees the swipe. When the stage gesture claims a touch sequence
// that starts on Main.panel, it turns off recognize_on_press on the
// ClickGestures between the touched actor and Main.panel until the
// sequence is over: a swipe cancels them when it recognizes, and a tap
// still reaches them on release. Mouse presses are left alone, so panel
// buttons keep their own click handling for the mouse.
export class EdgeSwipeGestureBase {
    constructor(settings, tabletMode, opts) {
        // Store everything on `this` BEFORE constructing the
        // ActivationBinding. The binding's internal _sync runs
        // synchronously during construction; if activation is on, it
        // immediately calls onEnable → _setup, before the subclass's own
        // constructor body (and its `this._settings = settings` line) runs.
        this._settings = settings;

        this._actionName = opts.actionName;
        this._direction = opts.direction;
        this._minDistance = opts.minDistance ?? DEFAULT_MIN_DISTANCE_PX;
        this._stream = !!opts.stream;
        this._panAxis = opts.panAxis ?? null;
        this._gestureProps = opts.gestureProps ?? {};
        this._stageGesture = null;
        // Panel ClickGestures whose recognize_on_press we turned off for
        // the current touch sequence; see _deferPanelPresses.
        this._deferredPresses = [];
        this._startX = 0;
        this._startY = 0;
        this._fired = false;

        this._activation = new ActivationBinding(
            settings, tabletMode, opts.activationKey,
            {
                onEnable: () => this._setup(),
                onDisable: () => this._teardown(),
            }
        );
    }

    destroy() {
        this._activation?.destroy();
        this._activation = null;
    }

    // Subclass hooks (default mode).
    _isInZone(_x, _y, _monitor) { return false; }
    _fire() { /* no-op */ }
    _canStart(_event) { return true; }

    // Subclass hooks (stream mode). Each receives the Clutter.PanGesture.
    _streamBegin(_g) { /* no-op */ }
    _streamUpdate(_g) { /* no-op */ }
    _streamEnd(_g) { /* no-op */ }
    _streamCancel(_g) { /* no-op */ }

    _setup() {
        this._stageGesture = this._buildStageGesture();
        global.stage.add_action_full(
            this._actionName,
            Clutter.EventPhase.CAPTURE,
            this._stageGesture
        );
    }

    _buildStageGesture() {
        // Restricting pan_axis when the subclass is single-axis (e.g.
        // bottom-edge upward swipe) lets other gestures on the same
        // surface coexist on the orthogonal axis without recognition
        // races. Without this, an unrestricted PanGesture in CAPTURE
        // would steal horizontal swipes inside the same zone — see
        // the action bar's PanAxis.X gesture in lib/actionBar.js.
        const props = { ...this._gestureProps };
        if (this._panAxis !== null)
            props.pan_axis = this._panAxis;
        const gesture = new Clutter.PanGesture(props);
        gesture.connect('should-handle-sequence', (_g, event) =>
            this._stageShouldHandleSequence(event));
        // Hand panel presses back as soon as the sequence is over, however
        // it ended: a tap (the gesture fails on release), a swipe that
        // recognized, or a grab that cancelled it. Read the `state`
        // property: PanGesture.get_state() is clutter_pan_gesture_get_state,
        // which returns the event's modifier mask, not the gesture state.
        gesture.connect('notify::state', g => {
            const state = g.state;
            if (state !== Clutter.GestureState.POSSIBLE &&
                state !== Clutter.GestureState.RECOGNIZING)
                this._restorePanelPresses();
        });
        if (this._stream) {
            gesture.connect('recognize', g => this._streamBegin(g));
            gesture.connect('pan-update', g => this._streamUpdate(g));
            gesture.connect('end', g => this._streamEnd(g));
            gesture.connect('cancel', g => this._streamCancel(g));
        } else {
            gesture.connect('pan-update', () => this._onPanUpdate());
        }
        return gesture;
    }

    _teardown() {
        if (this._stageGesture) {
            global.stage.remove_action(this._stageGesture);
            this._stageGesture = null;
        }
        this._restorePanelPresses();
        this._fired = false;
    }

    _stageShouldHandleSequence(event) {
        if (!this._canStart(event))
            return false;
        const [x, y] = event.get_coords();
        // Don't claim touches that started on a touchshell overlay
        // actor (the text-action FAB and bar). Those actors set
        // _touchshellOverlay = true and handle their own touches.
        const picked = global.stage.get_actor_at_pos(
            Clutter.PickMode.REACTIVE, x, y);
        if (picked && this._isMarkedOverlay(picked))
            return false;
        const monitor = monitorForPoint(x, y);
        if (!monitor)
            return false;
        if (!this._isInZone(x, y, monitor))
            return false;
        this._startX = x;
        this._startY = y;
        this._fired = false;
        if (event.type() === Clutter.EventType.TOUCH_BEGIN)
            this._deferPanelPresses(picked);
        return true;
    }

    // If the touch started on Main.panel, stop the ClickGestures between
    // the touched actor and the panel from recognizing on press, so a
    // button can't open its menu (and grab the rest of the sequence)
    // before the swipe has had a chance to recognize. See the comment at
    // the top of this file.
    _deferPanelPresses(actor) {
        const found = [];
        for (let a = actor; a; a = a.get_parent()) {
            for (const action of a.get_actions()) {
                if (action instanceof Clutter.ClickGesture &&
                    action.get_recognize_on_press())
                    found.push(action);
            }
            if (a === Main.panel) {
                for (const g of found) {
                    g.set_recognize_on_press(false);
                    this._deferredPresses.push(g);
                }
                return;
            }
        }
    }

    _restorePanelPresses() {
        for (const g of this._deferredPresses)
            g.set_recognize_on_press(true);
        this._deferredPresses = [];
    }

    _isMarkedOverlay(actor) {
        let a = actor;
        while (a) {
            if (a._touchshellOverlay)
                return true;
            a = a.get_parent();
        }
        return false;
    }

    _onPanUpdate() {
        if (this._fired)
            return;
        const event = Clutter.get_current_event();
        if (!event)
            return;
        const [x, y] = event.get_coords();
        const dx = x - this._startX;
        const dy = y - this._startY;
        const projected = this._direction === 'up' ? -dy : dy;
        if (projected >= this._minDistance && projected > Math.abs(dx)) {
            this._fired = true;
            this._fire();
        }
    }
}
