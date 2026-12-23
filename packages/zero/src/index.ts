// @sigx/zero — unstyled, accessible component foundation for SignalX.
//
// Components render a stable data-scope/data-part/data-state anatomy and no
// styling; design systems are pure tokens + CSS compiled by @sigx/zero-kit.

export * from './contract/index.js';
export * from './behaviors/index.js';
export * from './theme/index.js';

export { anatomies } from './anatomy.js';
export type { ZeroAnatomies, ZeroScope } from './anatomy.js';

export { Button, buttonAnatomy } from './components/button/index.js';
export type { ButtonRootProps } from './components/button/index.js';

export { Tabs, tabsAnatomy, useTabsContext } from './components/tabs/index.js';
export type { TabsRootProps, TabsListProps, TabsTabProps, TabsTabLabelProps, TabsPanelProps, TabsContext, TabsActivationMode } from './components/tabs/index.js';

export { Collapsible, collapsibleAnatomy, useCollapsibleContext } from './components/collapsible/index.js';
export type { CollapsibleRootProps, CollapsibleTriggerProps, CollapsiblePanelProps, CollapsibleIndicatorProps } from './components/collapsible/index.js';

export { Switch, switchAnatomy } from './components/switch/index.js';
export type { SwitchRootProps } from './components/switch/index.js';

export { Dialog, dialogAnatomy, useDialogContext } from './components/dialog/index.js';
export type {
    DialogRootProps,
    DialogTriggerProps,
    DialogPopupProps,
    DialogTitleProps,
    DialogDescriptionProps,
    DialogFooterProps,
    DialogCloseProps,
    DialogCancelProps,
    DialogCloseReason,
    DialogCloseDetail,
} from './components/dialog/index.js';

export { Popover, popoverAnatomy, usePopoverContext } from './components/popover/index.js';
export type {
    PopoverRootProps,
    PopoverTriggerProps,
    PopoverPopupProps,
    PopoverTitleProps,
    PopoverDescriptionProps,
    PopoverAnchorProps,
    PopoverArrowProps,
    PopoverCloseProps,
} from './components/popover/index.js';

export { Tooltip, tooltipAnatomy, useTooltipContext } from './components/tooltip/index.js';
export { HoverCard, hoverCardAnatomy, useHoverCardContext } from './components/hover-card/index.js';
export type {
    HoverCardRootProps,
    HoverCardTriggerProps,
    HoverCardPopupProps,
    HoverCardArrowProps,
} from './components/hover-card/index.js';
export type {
    TooltipRootProps,
    TooltipGroupProps,
    TooltipTriggerProps,
    TooltipPopupProps,
    TooltipArrowProps,
} from './components/tooltip/index.js';

export { Menu, menuAnatomy, useMenuContext, useMenuRadioGroupContext } from './components/menu/index.js';
export type {
    MenuRootProps,
    MenuTriggerProps,
    MenuContextTriggerProps,
    MenuPopupProps,
    MenuItemProps,
    MenuCheckboxItemProps,
    MenuRadioGroupProps,
    MenuRadioItemProps,
    MenuSubProps,
    MenuSubTriggerProps,
    MenuSubPopupProps,
    MenuGroupProps,
    MenuGroupLabelProps,
    MenuSeparatorProps,
    MenuArrowProps,
    MenuShortcutProps,
} from './components/menu/index.js';
export { Menubar, menubarAnatomy, useMenubarContext } from './components/menubar/index.js';
export type { MenubarRootProps, MenubarContext } from './components/menubar/index.js';

export { Field, fieldAnatomy } from './components/field/index.js';
export type { FieldRootProps, FieldLabelProps, FieldDescriptionProps, FieldErrorProps, FieldErrorMatch, FieldValidate, FieldValidateOn } from './components/field/index.js';

export { Fieldset, fieldsetAnatomy } from './components/fieldset/index.js';
export type { FieldsetRootProps, FieldsetLegendProps } from './components/fieldset/index.js';

export { Checkbox, checkboxAnatomy } from './components/checkbox/index.js';
export type { CheckboxRootProps } from './components/checkbox/index.js';
export { CheckboxGroup, checkboxGroupAnatomy, useCheckboxGroupContext } from './components/checkbox-group/index.js';
export type { CheckboxGroupRootProps, CheckboxGroupLabelProps, CheckboxGroupContext } from './components/checkbox-group/index.js';

export { RadioGroup, radioGroupAnatomy, useRadioGroupContext } from './components/radio-group/index.js';
export type { RadioGroupRootProps, RadioGroupItemProps, RadioGroupLabelProps } from './components/radio-group/index.js';

export { Progress, progressAnatomy, useProgressContext } from './components/progress/index.js';
export type {
    ProgressRootProps,
    ProgressLabelProps,
    ProgressTrackProps,
    ProgressRangeProps,
    ProgressValueTextProps,
    ProgressGetValueText,
    ProgressValueTextDetails,
} from './components/progress/index.js';

export { Slider, sliderAnatomy, useSliderContext } from './components/slider/index.js';
export type {
    SliderRootProps,
    SliderLabelProps,
    SliderControlProps,
    SliderTrackProps,
    SliderRangeProps,
    SliderThumbProps,
    SliderThumbValueProps,
    SliderValueTextProps,
    SliderMark,
} from './components/slider/index.js';

export { Accordion, accordionAnatomy, useAccordionContext } from './components/accordion/index.js';
export type { AccordionRootProps, AccordionItemProps, AccordionTriggerProps, AccordionPanelProps, AccordionIndicatorProps } from './components/accordion/index.js';

export { Select, selectAnatomy, useSelectContext, useSelectGroupContext } from './components/select/index.js';
export type {
    SelectRootProps,
    SelectTriggerProps,
    SelectValueProps,
    SelectIndicatorProps,
    SelectClearTriggerProps,
    SelectPopupProps,
    SelectGroupProps,
    SelectGroupLabelProps,
    SelectItemProps,
    SelectSeparatorProps,
} from './components/select/index.js';


export { Avatar, avatarAnatomy, useAvatarContext } from './components/avatar/index.js';
export type { AvatarStatus, AvatarRootProps, AvatarImageProps, AvatarFallbackProps } from './components/avatar/index.js';
export { AvatarGroup, avatarGroupAnatomy } from './components/avatar-group/index.js';
export type { AvatarGroupRootProps, AvatarGroupOverflowProps } from './components/avatar-group/index.js';

export {
    Toast, toastAnatomy, useToastViewportContext, useToastItemContext,
    createToaster, toaster, toast, useToaster,
} from './components/toast/index.js';
export type {
    ToastPlacement,
    ToastViewportProps,
    ToastRootProps,
    ToastTitleProps,
    ToastDescriptionProps,
    ToastIndicatorProps,
    ToastActionProps,
    ToastCloseProps,
    Toaster,
    ToasterOptions,
    ToastData,
    ToastOptions,
    ToastActionData,
    ToastRole,
    ToastStatus,
    ToastInput,
    ToastPromiseOptions,
    ToastDismissReason,
} from './components/toast/index.js';

export { Toggle, toggleAnatomy } from './components/toggle/index.js';
export type { ToggleRootProps } from './components/toggle/index.js';

export { ToggleGroup, toggleGroupAnatomy, useToggleGroupContext } from './components/toggle-group/index.js';
export type { ToggleGroupRootProps, ToggleGroupItemProps, ToggleGroupItemIndicatorProps } from './components/toggle-group/index.js';
export { Chip, chipAnatomy, useChipContext } from './components/chip/index.js';
export type { ChipRootProps, ChipActionProps, ChipSlotProps, ChipRemoveProps } from './components/chip/index.js';
export { ChipGroup, chipGroupAnatomy, useChipGroupContext } from './components/chip-group/index.js';
export type { ChipGroupRootProps, ChipGroupContext, ChipSelection } from './components/chip-group/index.js';

export { NumberInput, numberInputAnatomy, useNumberInputContext } from './components/number-input/index.js';
export type {
    NumberInputRootProps,
    NumberInputLabelProps,
    NumberInputControlProps,
    NumberInputInputProps,
    NumberInputTriggerProps,
} from './components/number-input/index.js';

export { RatingGroup, ratingGroupAnatomy, useRatingGroupContext } from './components/rating-group/index.js';
export type {
    RatingGroupRootProps,
    RatingGroupLabelProps,
    RatingGroupControlProps,
    RatingGroupItemProps,
    RatingItemSlotProps,
} from './components/rating-group/index.js';

export { TreeView, treeViewAnatomy, useTreeViewContext, useTreeBranchContext } from './components/tree-view/index.js';
export type {
    TreeViewRootProps,
    TreeViewLabelProps,
    TreeViewTreeProps,
    TreeViewItemProps,
    TreeViewBranchProps,
    TreeViewBranchTriggerProps,
    TreeViewBranchIndicatorProps,
    TreeViewBranchContentProps,
    TreeViewNodeCheckboxProps,
} from './components/tree-view/index.js';

export { Combobox, comboboxAnatomy, useComboboxContext, useComboboxGroupContext, useComboboxTagContext } from './components/combobox/index.js';
export type {
    ComboboxRootProps,
    ComboboxControlProps,
    ComboboxTagsProps,
    ComboboxTagProps,
    ComboboxTagLabelProps,
    ComboboxTagRemoveProps,
    ComboboxTagSlotProps,
    ComboboxInsertDetail,
    ComboboxItemInsertContext,
    ComboboxInputProps,
    ComboboxTriggerProps,
    ComboboxClearTriggerProps,
    ComboboxPopupProps,
    ComboboxGroupProps,
    ComboboxGroupLabelProps,
    ComboboxItemProps,
    ComboboxEmptyProps,
    ComboboxLoadingProps,
    ComboboxSeparatorProps,
} from './components/combobox/index.js';

// Windowing for Select/Combobox (`virtual`, #96) — its own entry too
// (`@sigx/zero/virtual-listbox`), so the component entries never carry it (#119).
export { virtualListbox } from './virtual-listbox/index.js';
export type { ListboxWindowing, ListboxWindowHost, VirtualListbox, VirtualListboxRow } from './virtual-listbox/index.js';

export { Input, inputAnatomy, useInputContext } from './components/input/index.js';
export type {
    InputRootProps,
    InputLabelProps,
    InputControlProps,
    InputInputProps,
    InputAdornmentProps,
    InputAffixProps,
    InputClearTriggerProps,
    InputVisibilityTriggerProps,
    InputOutlineProps,
    InputHandle,
    InputType,
    InputMode,
    EnterKeyHint,
    Autocapitalize,
} from './components/input/index.js';

export { Textarea, textareaAnatomy, useTextareaContext } from './components/textarea/index.js';
export type {
    TextareaRootProps,
    TextareaLabelProps,
    TextareaTextareaProps,
    TextareaHandle,
} from './components/textarea/index.js';

export { Card, cardAnatomy } from './components/card/index.js';
export type { CardRootProps, CardMediaProps, CardPartProps, CardTextProps } from './components/card/index.js';

export { Alert, alertAnatomy, useAlertContext } from './components/alert/index.js';
export type {
    AlertRootProps,
    AlertIconProps,
    AlertTitleProps,
    AlertDescriptionProps,
    AlertCloseProps,
} from './components/alert/index.js';

export { Badge, badgeAnatomy } from './components/badge/index.js';
export type { BadgeRootProps, BadgeDotProps } from './components/badge/index.js';

export { Divider, dividerAnatomy } from './components/divider/index.js';
export type { DividerLabelPlacement, DividerLabelProps, DividerRootProps } from './components/divider/index.js';

export { Skeleton, skeletonAnatomy } from './components/skeleton/index.js';
export type { SkeletonRootProps } from './components/skeleton/index.js';
export { Stack, Row, Col, stackAnatomy } from './components/stack/index.js';
export type { StackRootProps, StackItemProps } from './components/stack/index.js';
export { Spacer, spacerAnatomy } from './components/spacer/index.js';
export type { SpacerRootProps } from './components/spacer/index.js';
export { Grid, gridAnatomy } from './components/grid/index.js';
export type { GridRootProps, GridCellProps, GridJustify } from './components/grid/index.js';
export { Center, centerAnatomy } from './components/center/index.js';
export type { CenterRootProps } from './components/center/index.js';
export { Box, boxAnatomy } from './components/box/index.js';
export type { BoxRootProps } from './components/box/index.js';
export { Container, containerAnatomy } from './components/container/index.js';
export type { ContainerRootProps } from './components/container/index.js';
export { AppShell, appShellAnatomy } from './components/app-shell/index.js';
export type { AppShellRootProps, AppShellBodyProps, AppShellMainProps, AppShellRegionProps } from './components/app-shell/index.js';

export { Spinner, spinnerAnatomy } from './components/spinner/index.js';
export type { SpinnerRootProps } from './components/spinner/index.js';

export { Kbd, kbdAnatomy } from './components/kbd/index.js';
export type { KbdRootProps } from './components/kbd/index.js';

export { Status, statusAnatomy } from './components/status/index.js';
export type { StatusRootProps } from './components/status/index.js';
export { EmptyState, emptyStateAnatomy } from './components/empty-state/index.js';
export type {
    EmptyStateRootProps,
    EmptyStateIconProps,
    EmptyStateTitleProps,
    EmptyStateDescriptionProps,
    EmptyStateActionsProps,
} from './components/empty-state/index.js';

export { Indicator, indicatorAnatomy } from './components/indicator/index.js';
export type {
    IndicatorRootProps,
    IndicatorItemProps,
    IndicatorPlacement,
} from './components/indicator/index.js';

export { Stats, statsAnatomy, useStatsContext } from './components/stats/index.js';
export type { StatsRootProps, StatsItemProps, StatsPartProps } from './components/stats/index.js';

export { Timeline, timelineAnatomy, useTimelineContext } from './components/timeline/index.js';
export type {
    TimelineRootProps,
    TimelinePartProps,
    TimelineMarkerProps,
    TimelineContentProps,
    TimelineTitleProps,
    TimelinePlacement,
} from './components/timeline/index.js';

export { Chat, chatAnatomy } from './components/chat/index.js';
export type { ChatRootProps, ChatPartProps, ChatPlacement } from './components/chat/index.js';
export { ChatLog, chatLogAnatomy, useChatLogContext } from './components/chat-log/index.js';
export type { ChatLogRootProps, ChatLogContentProps, ChatLogJumpTriggerProps } from './components/chat-log/index.js';

export {
    RadialProgress,
    radialProgressAnatomy,
    useRadialProgressContext,
} from './components/radial-progress/index.js';
export type {
    RadialProgressRootProps,
    RadialProgressLabelProps,
    RadialProgressValueTextProps,
} from './components/radial-progress/index.js';

export { Join, joinAnatomy, useJoinContext } from './components/join/index.js';
export type { JoinRootProps, JoinItemProps } from './components/join/index.js';

export { Navbar, navbarAnatomy } from './components/navbar/index.js';
export { NavList, navListAnatomy } from './components/nav-list/index.js';
export type { NavListRootProps, NavListPartProps, NavListLinkProps } from './components/nav-list/index.js';
export type { NavbarRootProps, NavbarScrollContainer, NavbarSectionProps } from './components/navbar/index.js';

export { Breadcrumbs, breadcrumbsAnatomy, useBreadcrumbsContext } from './components/breadcrumbs/index.js';
export type {
    BreadcrumbsRootProps,
    BreadcrumbsPartProps,
    BreadcrumbsLinkProps,
    BreadcrumbsEllipsisTriggerProps,
    BreadcrumbsContext,
} from './components/breadcrumbs/index.js';

export { Pagination, paginationAnatomy, paginationRow } from './components/pagination/index.js';
export type { PaginationRootProps } from './components/pagination/index.js';

export { Steps, stepsAnatomy, useStepsContext, useStepsItemContext } from './components/steps/index.js';
export type {
    StepsRootProps,
    StepsItemProps,
    StepsPartProps,
    StepsTitleProps,
    StepsContentProps,
    StepsTriggerProps,
    StepsPhase,
} from './components/steps/index.js';

export { Drawer, drawerAnatomy, useDrawerContext } from './components/drawer/index.js';
export type {
    DrawerRootProps,
    DrawerTriggerProps,
    DrawerPanelProps,
    DrawerTitleProps,
    DrawerCloseProps,
    DrawerPlacement,
    DrawerCloseReason,
    DrawerCloseDetail,
    DrawerModalRange,
} from './components/drawer/index.js';
export { Table, tableAnatomy, useTableContext, nextTableSort } from './components/table/index.js';
export type { TableRootProps, TablePartProps, TableCaptionProps, TableRowProps, TableHeaderCellProps, TableCellProps, TableCellSpanProps, TableCellColumnProps, TableColumn, TableSort, TableSortDirection } from './components/table/index.js';

export { FileUpload, fileUploadAnatomy, acceptsFile, fileErrors, formatBytes, useFileUploadContext } from './components/file-upload/index.js';
export type {
    FileUploadRootProps,
    FileUploadLabelProps,
    FileUploadTriggerProps,
    FileUploadClearTriggerProps,
    FileUploadDropzoneProps,
    FileUploadItemGroupProps,
    FileUploadItemProps,
    FileUploadItemTextProps,
    FileUploadItemRemoveProps,
    FileRejection,
    FileRejectionCode,
    FileConstraints,
} from './components/file-upload/index.js';

export { Carousel, carouselAnatomy, useCarouselContext } from './components/carousel/index.js';
export type {
    CarouselRootProps,
    CarouselViewportProps,
    CarouselItemProps,
    CarouselTriggerProps,
    CarouselIndicatorGroupProps,
    CarouselIndicatorProps,
} from './components/carousel/index.js';

export { Swap, swapAnatomy, useSwapContext } from './components/swap/index.js';
export type { SwapRootProps, SwapFaceProps } from './components/swap/index.js';

export { Countdown, countdownAnatomy } from './components/countdown/index.js';
export type { CountdownRootProps, CountdownValueProps } from './components/countdown/index.js';

export { Diff, diffAnatomy, useDiffContext } from './components/diff/index.js';
export type { DiffRootProps, DiffPaneProps, DiffHandleProps } from './components/diff/index.js';

// Not a scope — no anatomy, nothing for a design system to style (see its module).
export { VisuallyHidden } from './components/visually-hidden/index.js';
export type { VisuallyHiddenProps, VisuallyHiddenBag } from './components/visually-hidden/index.js';

// Not a scope — renders nothing; `createHotkeys` as a component (see its module).
export { Hotkeys } from './components/hotkeys/index.js';
export type { HotkeysProps } from './components/hotkeys/index.js';
