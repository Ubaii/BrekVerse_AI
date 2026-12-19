export const settingsStyles = {
  page: "min-h-0 flex-1 overflow-y-auto",
  layout:
    "mx-auto flex max-w-[1040px] flex-col items-start gap-[18px] px-[14px] pt-5 pb-11 min-[901px]:flex-row min-[901px]:gap-9 min-[901px]:px-5 min-[901px]:pt-7 min-[901px]:pb-[52px]",
  sideNav:
    "w-full min-[901px]:sticky min-[901px]:top-6 min-[901px]:w-[168px] min-[901px]:shrink-0 min-[901px]:pt-1",
  sideNavTitle:
    "mb-2 hidden px-[9px] text-[10.5px] font-medium tracking-[0.07em] text-[var(--app-muted)] uppercase min-[901px]:block",
  sideNavLink:
    "flex w-auto shrink-0 cursor-pointer items-center gap-2 rounded-lg border-0 bg-transparent px-[9px] py-[7px] text-left text-[12.5px] leading-[1.5] whitespace-nowrap text-[var(--app-muted)] transition-colors hover:bg-[var(--app-hover)] hover:text-[var(--app-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] aria-[current=page]:bg-[var(--app-active)] aria-[current=page]:text-[var(--app-text-strong)] min-[901px]:w-full min-[901px]:whitespace-normal [&_svg]:shrink-0",
  sideNavFoot:
    "mt-[14px] hidden border-t border-[var(--app-line)] px-[9px] pt-3 text-[11px] leading-[1.5] text-[var(--app-muted)] min-[901px]:block",
  inner: "w-full min-w-0 max-w-[760px] min-[901px]:flex-1",
  pageHead:
    "mb-6 flex items-start gap-4 max-[640px]:flex-wrap max-[640px]:gap-2",
  pageHeadText: "min-w-0 flex-1",
  pageTitle:
    "mb-1.5 text-[22px] font-semibold tracking-[-0.015em] text-[var(--app-text-strong)] max-[640px]:text-xl",
  pageDesc:
    "m-0 max-w-[62ch] text-[13.5px] leading-[1.6] text-[var(--app-muted)]",
  pageBadge:
    "mt-0.5 flex-none rounded-full border border-[var(--app-line)] bg-[var(--app-hover)] px-[9px] py-[3px] text-[11px] leading-[1.5] whitespace-nowrap text-[var(--app-muted)]",
  section: "mb-[26px]",
  sectionHead: "mb-2.5",
  card:
    "overflow-hidden rounded-[14px] border border-[var(--app-line)] bg-[var(--app-surface)]",
  row: "flex items-center gap-4 px-4 py-[14px]",
  rowStack: "flex-wrap",
  rowText: "flex min-w-0 flex-1 flex-col gap-[3px]",
  rowTitle: "text-[13.5px] leading-[1.4] font-medium text-[var(--app-text)]",
  rowDesc: "text-[12.5px] leading-[1.55] text-[var(--app-muted)]",
  divider: "h-px bg-[var(--app-line)]",
  themeGroup:
    "grid grid-cols-1 gap-2.5 px-4 pt-[14px] pb-1 min-[641px]:grid-cols-3",
  themeCard:
    "group relative flex cursor-pointer flex-col gap-2 rounded-xl border border-[var(--app-line)] bg-transparent p-[7px] transition-colors hover:border-[var(--app-line-strong)] hover:bg-[var(--app-hover)] data-[active=true]:border-[var(--app-text-strong)] data-[active=true]:shadow-[inset_0_0_0_1px_var(--app-text-strong)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--app-ring)]",
  srOnly: "sr-only",
  themePreview:
    "group flex h-[58px] overflow-hidden rounded-lg border border-[var(--app-line)] data-[mode=light]:bg-[#f7f7f5] data-[mode=dark]:bg-[#0d0d0d] data-[mode=system]:bg-[linear-gradient(90deg,#f7f7f5_50%,#0d0d0d_50%)]",
  themePreviewSide:
    "w-[30%] shrink-0 border-r group-data-[mode=light]:border-[#e4e4e0] group-data-[mode=dark]:border-[#1f1f1f] group-data-[mode=system]:border-[#6b6b66] group-data-[mode=light]:bg-[#f1f1ee] group-data-[mode=dark]:bg-[#0d0d0d] group-data-[mode=system]:bg-[linear-gradient(90deg,#f1f1ee_50%,#0d0d0d_50%)]",
  themePreviewMain:
    "flex min-w-0 flex-1 flex-col justify-center gap-1 px-2",
  themePreviewBar:
    "h-1 w-[72%] rounded-[2px] group-data-[mode=light]:bg-[#dcdcd7] group-data-[mode=dark]:bg-[#2a2a2a] group-data-[mode=system]:bg-[linear-gradient(90deg,#dcdcd7_50%,#2a2a2a_50%)]",
  themePreviewBarShort: "w-[46%]",
  themePreviewBubble:
    "mt-[3px] h-[11px] w-[56%] self-end rounded bg-[#e4e4df] group-data-[mode=dark]:bg-[#232323] group-data-[mode=system]:bg-[linear-gradient(90deg,#e4e4df_50%,#232323_50%)]",
  themeLabel:
    "flex items-center gap-1.5 px-0.5 pb-0.5 text-[12.5px] text-[var(--app-text)]",
  themeCheck:
    "ml-auto text-[var(--app-text-strong)] opacity-0 group-data-[active=true]:opacity-100",
  themeSummary:
    "m-0 px-4 pt-2 pb-[14px] text-[12px] leading-[1.5] text-[var(--app-muted)]",
  preview: "px-4 pb-[14px]",
  previewLabel:
    "mb-1.5 block text-[10.5px] tracking-[0.05em] text-[var(--app-muted)] uppercase",
  previewBubble:
    "m-0 inline-block max-w-full wrap-anywhere rounded-xl bg-[var(--app-active)] px-3 py-2 leading-[1.6] text-[var(--app-text)] whitespace-pre-wrap",
  segment:
    "inline-flex flex-none gap-0.5 rounded-[10px] border border-[var(--app-line)] bg-[var(--app-hover)] p-[3px] max-[640px]:w-full",
  segmentOption:
    "relative inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-[11px] py-1.5 text-[12.5px] leading-[1.3] whitespace-nowrap text-[var(--app-muted)] transition-colors hover:text-[var(--app-text)] data-[active=true]:bg-[var(--app-contrast)] data-[active=true]:text-[var(--app-contrast-text)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--app-ring)] max-[640px]:flex-1 max-[640px]:justify-center max-[640px]:px-1.5 max-[640px]:py-[7px]",
  statusRow: "flex flex-wrap items-center gap-3 px-4 py-[14px]",
  statusIcon:
    "grid size-8 flex-none place-items-center rounded-[9px] bg-[var(--app-hover)] text-[var(--app-text-soft)]",
  badge:
    "ml-auto inline-flex flex-none items-center gap-1 rounded-full border border-[var(--app-line)] bg-[var(--app-hover)] px-2 py-[3px] text-[11px] leading-[1.5] whitespace-nowrap text-[var(--app-muted)]",
  badgeOk: "text-[var(--app-text-soft)]",
  dataRow: "flex items-center gap-4 px-4 py-3",
  sizeValue:
    "ml-auto flex-none text-[12px] leading-[1.5] text-[var(--app-muted)] tabular-nums",
  integrationAction: "ml-auto flex flex-wrap items-center gap-2 [&_.badge]:ml-0",
  note:
    "m-0 flex items-start gap-[7px] px-4 py-[14px] text-[12px] leading-[1.6] text-[var(--app-muted)] [&_svg]:mt-px [&_svg]:shrink-0",
  shortcuts:
    "m-0 flex items-start gap-2 px-4 py-[14px] text-[12px] leading-[1.9] text-[var(--app-muted)] [&_svg]:mt-1 [&_svg]:shrink-0",
  kbd:
    "inline-block rounded-[5px] border border-[var(--app-line-strong)] border-b-2 bg-[var(--app-hover)] px-[5px] text-[10.5px] leading-[1.6] text-[var(--app-text-soft)] font-mono",
  shortcutList: "m-0 list-none p-0",
  shortcutRow:
    "flex items-center gap-3 border-b border-[var(--app-line)] px-4 py-2.5 last:border-b-0",
  keyGroup: "flex min-w-[104px] flex-none gap-1 max-[640px]:min-w-[86px]",
  shortcutAction: "text-[12.5px] leading-[1.5] text-[var(--app-muted)]",
  actionRow: "flex flex-wrap items-center gap-2 px-4 pt-[14px]",
  actionText:
    "min-w-[180px] flex-1 text-[12px] leading-[1.5] text-[var(--app-muted)] max-[640px]:min-w-full [&_b]:font-semibold [&_b]:text-[var(--app-text)]",
  actionBtn:
    "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[9px] border border-[var(--app-line-strong)] bg-transparent px-[11px] py-[7px] text-[12.5px] leading-[1.3] text-[var(--app-text)] transition-colors hover:enabled:bg-[var(--app-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] disabled:cursor-not-allowed disabled:opacity-50 max-[640px]:flex-1",
  actionDanger: "text-[var(--destructive)]",
  actionHint:
    "m-0 px-4 pt-2 text-[11.5px] leading-[1.5] text-[var(--app-muted)]",
  inlineNote:
    "m-0 px-4 pt-2 pb-[14px] text-[12px] leading-[1.5] text-[var(--app-muted)]",
  notice:
    "m-0 px-4 pt-2 pb-[14px] text-[12px] leading-[1.5] text-[var(--app-muted)]",
  steps:
    "m-0 flex list-none flex-col gap-2.5 pr-4 pt-[14px] pb-[14px] pl-10 text-[12.5px] leading-[1.6] text-[var(--app-text-soft)] [&_li]:relative",
  stepNumber:
    "absolute top-px left-[-26px] grid size-[18px] place-items-center rounded-full bg-[var(--app-hover)] text-[10.5px] leading-none text-[var(--app-text-soft)]",
  ruleList:
    "m-0 flex list-none flex-col gap-2.5 px-4 py-[14px] [&_li]:flex [&_li]:items-start [&_li]:gap-2 [&_li]:text-[12.5px] [&_li]:leading-[1.6] [&_li]:text-[var(--app-text-soft)] [&_svg]:mt-0.5 [&_svg]:shrink-0 [&_svg]:text-[var(--app-muted)]",
  aboutRow: "flex items-center gap-3 px-4 py-[14px]",
  aboutGrid:
    "grid grid-cols-1 gap-[10px] px-4 py-[14px] min-[641px]:grid-cols-3 min-[641px]:gap-[14px]",
  aboutLabel:
    "mb-[3px] block text-[11px] tracking-[0.05em] text-[var(--app-muted)] uppercase",
  aboutValue: "text-[13px] text-[var(--app-text)]",
  techGrid: "grid grid-cols-1 min-[641px]:grid-cols-2",
  techItem:
    "flex items-center justify-between gap-2.5 border-b border-[var(--app-line)] px-4 py-2.5 [&:nth-child(odd)]:border-r max-[640px]:[&:nth-child(odd)]:border-r-0 [&:nth-last-child(-n+2)]:border-b-0 max-[640px]:[&:nth-last-child(-n+2)]:border-b max-[640px]:last:border-b-0",
  techName:
    "inline-flex min-w-0 items-center gap-1.5 text-[12.5px] text-[var(--app-text-soft)] [&_svg]:shrink-0 [&_svg]:text-[var(--app-muted)]",
  techVersion:
    "flex-none text-[11px] text-[var(--app-muted)] font-mono",
};
