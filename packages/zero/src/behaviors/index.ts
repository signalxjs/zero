// Headless behavior layer — plain setup-time factories over signals.

export type { IdGenerator } from './create-id.js';
export { createId, idToken, useIdGenerator, zeroPlugin } from './create-id.js';

export type { ControllableState, ControllableOptions } from './controllable.js';
export { createControllableState, createInertState, namedModel } from './controllable.js';
export { derivedModel } from './derived-model.js';
export { triState, toggleTriState } from './tri-state.js';
export type { TriState } from './tri-state.js';
export { mountScope } from './mount-scope.js';
export { timingModifiers } from './model-modifiers.js';

export type { ListItem, ListController, HighlightStep } from './list.js';
export { createListController, moveHighlight, optionText } from './list.js';

export type { RovingOptions } from './roving.js';
export { createRovingKeydown } from './roving.js';

export { isFocusVisible } from './focus-visible.js';

export { createAxisMirror, INERT_AXIS_MIRROR } from './axis-mirror.js';
export type { AxisMirror, AxisAttrs } from './axis-mirror.js';

export { createHoverIntent } from './hover-intent.js';
export type { HoverIntent } from './hover-intent.js';

export { createPressFeedback } from './press.js';
export type { PressFeedbackOptions, PressFeedbackHandlers } from './press.js';

export { createSwipe } from './swipe.js';
export type { Swipe, SwipeDirection, SwipeOptions } from './swipe.js';

export { createDismissable } from './dismiss.js';
export type { DismissableOptions, InteractOutsideEvent } from './dismiss.js';
export { createSpinPress } from './spin.js';
export type { SpinPressOptions, SpinPressHandlers } from './spin.js';
export { createTreeController } from './tree.js';
export type { TreeItem, TreeController } from './tree.js';

export { createFocusRestore, focusFirst, getTabbables, isFocusable } from './focus.js';
export type { FocusRestoreOptions } from './focus.js';

export { createTypeahead } from './typeahead.js';
export type { Typeahead, TypeaheadOptions } from './typeahead.js';

export { createAnchorPosition, fixedPositionStrategy, pointAnchor } from './position.js';
export type {
    Placement, PositionOptions, PositionStrategy, AnchorPositionInput,
    AnchorPositionHandle, PositionAnchor, VirtualAnchor,
} from './position.js';
export { caretAnchor, measureCaret } from './caret-anchor.js';
export type { CaretPoint, TextAnchor } from './caret-anchor.js';

export { useFieldContext, provideFieldContext, useFieldsetContext, provideFieldsetContext } from './field.js';
export type { FieldContext, FieldsetContext, FieldValidity, FieldValidityReport, ValidatableElement, ValidityKey } from './field.js';

export { createFormControl, settleHiddenSelect } from './form-control.js';
export type { FormControl, FormControlOptions, FormControlProps, FormControlFlags } from './form-control.js';
export { onFormReset } from './form-reset.js';
export type { FormOwned } from './form-reset.js';
export { VISUALLY_HIDDEN_STYLE } from './visually-hidden.js';
export { createAutosize } from './autosize.js';
export { useTextControlBinding } from './text-control-binding.js';
export type { TextControlBinding, TextControlClaim } from './text-control-binding.js';
export { triggerTokenAt, replaceToken } from './trigger-token.js';
export type { TriggerToken } from './trigger-token.js';
export type { Autosize } from './autosize.js';

export { createCollection, defaultItemKey, defaultItemLabel, segmentBy } from './collection.js';
export type { Collection, CollectionEntry, CollectionOptions, CollectionSegment } from './collection.js';
export { createListbox, createListboxCore, createListboxItem, createGroupPresence, announceGroupLabel, defaultFilter, stepKeys } from './listbox.js';
export type { Listbox, ListboxCore, ListboxOptions, WebListboxOptions, ListboxItem, ListboxItemOptions, GroupPresence } from './listbox.js';
export { syncPopover } from './popover-sync.js';
export { useMediaQuery, breakpointQuery } from './media-query.js';
export { createVirtualList } from './virtual-list.js';
export type { VirtualList, VirtualListOptions, VirtualRow } from './virtual-list.js';
export { createStickToBottom } from './stick-to-bottom.js';
export type { StickToBottom, StickToBottomOptions } from './stick-to-bottom.js';
export type { BreakpointRange, MediaQueryInput, MediaQueryMatch, MediaQueryOptions } from './media-query.js';
export { createHotkeys, parseHotkey, matchesHotkey, matchesKeyCombo, isEditableTarget, keyboardOwnedElsewhere } from './hotkeys.js';
export type { HotkeyBindings, HotkeyHandler, HotkeysOptions, ParsedHotkey } from './hotkeys.js';
