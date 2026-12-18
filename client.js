/**
 * dsh-skill-manager — browser half.
 *
 * This is a self-contained dynamic Client plugin. It uses only React from the
 * shared browser table, copies the relevant host control patterns under its
 * own class prefix, and talks to the Host through authenticated same-origin
 * JSON routes.
 */
window.__ModuleLoader__.load({
  id: 'dsh-skill-manager',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } = React

    const NS = 'dshSkillManager'
    const API_BASE = '/dsh-skill-manager/api'
    const CLIENT_MAX_BYTES = 32 * 1024 * 1024
    const CLIENT_MAX_FILES = 1000
    const SKILL_MENU_ICON_PATH = 'M6 0h18v1H6zM35 0h17v1H35zM4 1h22v1H4zM32 1h22v1H32zM2 2h26v1H2zM30 2h26v1H30zM1 3h56v2H1zM0 5h7v1H0zM22 5h14v1H22zM51 5h7v1H51zM0 6h6v1H0zM24 6h10v1H24zM52 6h6v1H52zM0 7h5v29H0zM25 7h8v1H25zM53 7h5v14H53zM26 8h6v31H26zM41 26h18v4H41zM41 35h18v4H41zM0 36h6v1H0zM0 37h21v1H0zM1 38h24v1H1zM33 38h5v1H33zM1 39h37v1H1zM2 40h36v1H2zM4 41h34v1H4zM7 42h30v1H7zM24 43h10v1H24zM25 44h8v1H25zM41 44h12v4H41zM26 45h6v1H26zM27 46h4v1H27zM28 47h2v1H28z';
    const SKILL_CHIP_ICON_URL = `data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 59 48"><path fill="black" d="${SKILL_MENU_ICON_PATH}"/></svg>`,
    )}`

    const zh = {
      tab: '技能',
      heading: '已装技能',
      add: '添加技能',
      retry: '重试',
      loading: '正在读取技能…',
      installedList: '已安装的技能',
      loadFailed: '无法读取已安装技能：{message}',
      emptyTitle: '暂无已装技能',
      emptyBody: '添加已有技能，开启后按需自动加载',
      deleteLabel: '删除技能 {name}',
      switchOnLabel: '关闭技能 {name}',
      switchOffLabel: '开启技能 {name}',
      enabledNotice: '已开启“{name}”。之后的模型步骤和会话在任务相关时会自动加载它。',
      enabledNoticeManual: '已开启“{name}”。它已设置为不使用自动调用，因此不会由模型自动加载。',
      disabledNotice: '已关闭“{name}”。之后的模型步骤和会话不会再自动加载它。',
      deletedNotice: '已删除技能“{name}”。',
      deleteConfirmTitle: '删除“{name}”？',
      deleteConfirmBody: '技能文件会从本机永久删除，无法恢复。',
      cancel: '取消',
      delete: '删除',
      deleting: '正在删除…',
      deleteFailed: '删除失败：{message}',
      toggleFailed: '操作失败：{message}',
      manualOnly: '不会自动调用',
      manualOnlyHint: '此技能在 SKILL.md 中设置了 disable-model-invocation: true，因此不会被模型自动加载。',
      viewSkillLabel: '查看技能 {name}',
      detailLoading: '正在读取技能内容…',
      detailLoadFailed: '无法读取技能内容：{message}',
      detailContentLabel: 'SKILL.md 正文',
      detailActionsLabel: '技能操作',
      detailEmptyContent: 'SKILL.md 没有正文内容。',
      disable: '禁用',
      enable: '启用',
      processing: '处理中…',
      uninstall: '卸载',
      uninstalling: '正在卸载…',
      uninstallFailed: '卸载失败：{message}',
      uninstallConfirmTitle: '卸载“{name}”？',
      dialogTitle: '添加技能',
      dropTitle: '拖放或点击上传',
      dropActive: '松开以选择',
      dropSelectedArchive: '已选择：{name}',
      dropSelectedFolder: '已选择文件夹：{name}',
      dropReplace: '点击或拖放可更换',
      fileCount: '{count} 个文件',
      ruleArchive: '包含根级 SKILL.md 文件的 zip 或 .skill 文件',
      ruleFrontmatter: 'SKILL.md 包含以 YAML 格式编写的技能名称和描述',
      chooseFolderLink: '或选择包含根级 SKILL.md 的文件夹',
      archiveOnly: '请选择 .zip 或 .skill 文件，或选择包含 SKILL.md 的文件夹。',
      dropSingleOnly: '一次只能添加一个技能压缩包或文件夹。',
      dropUnsupported: '无法读取拖入的内容，请点击上传区域选择。',
      missingSkillMd: '选择的文件夹中未找到 SKILL.md。',
      confirm: '确认',
      trustHint: '技能会作为可信指令交给模型，并可能让模型调用工具或运行其中的脚本。请只添加你信任的 Skill。',
      readingFolder: '正在读取文件夹…',
      readingZip: '正在读取技能包…',
      importing: '正在添加技能…',
      importFailed: '添加失败：{message}',
      addedNotice: '已添加并开启技能：{names}。',
      addedPartial: '已添加：{names}。未添加：{reasons}',
      close: '关闭',
      maxSize: '所选文件过大。一次最多添加 32 MB 的技能文件。',
      tooMany: '所选文件过多。一次最多添加 1000 个文件。',
      emptyFolder: '所选文件夹中没有可添加的文件。',
      dismiss: '关闭提示',
      composerSkillLabel: '技能',
      skillPickerLabel: '技能列表',
      skillSearchPlaceholder: '搜索技能',
      skillSearchLabel: '按技能名搜索',
      skillListLabel: '已装技能',
      skillPickerEmpty: '暂无已装技能',
      skillPickerNoResults: '没有匹配的技能',
      pinSkill: '置顶技能 {name}',
      unpinSkill: '取消置顶技能 {name}',
      chooseSkillLabel: '选择技能 {name}',
    }

    const en = {
      tab: 'Skills',
      heading: 'Installed skills',
      add: 'Add skill',
      retry: 'Retry',
      loading: 'Reading skills…',
      installedList: 'Installed skills',
      loadFailed: 'Could not read installed skills: {message}',
      emptyTitle: 'No installed skills',
      emptyBody: 'Add an existing skill to load it automatically when needed',
      deleteLabel: 'Delete skill {name}',
      switchOnLabel: 'Turn off skill {name}',
      switchOffLabel: 'Turn on skill {name}',
      enabledNotice: '“{name}” is on. Later model steps and sessions can automatically load it when a task matches.',
      enabledNoticeManual: '“{name}” is on. It opts out of model invocation, so the model will not load it automatically.',
      disabledNotice: '“{name}” is off. Later model steps and sessions will no longer load it automatically.',
      deletedNotice: 'Deleted skill “{name}”.',
      deleteConfirmTitle: 'Delete “{name}”?',
      deleteConfirmBody: 'The skill files will be permanently removed from this computer. This cannot be undone.',
      cancel: 'Cancel',
      delete: 'Delete',
      deleting: 'Deleting…',
      deleteFailed: 'Delete failed: {message}',
      toggleFailed: 'Action failed: {message}',
      manualOnly: 'No auto-load',
      manualOnlyHint: 'This skill sets disable-model-invocation: true in SKILL.md, so the model will not load it automatically.',
      viewSkillLabel: 'View skill {name}',
      detailLoading: 'Reading skill content…',
      detailLoadFailed: 'Could not read the skill content: {message}',
      detailContentLabel: 'SKILL.md content',
      detailActionsLabel: 'Skill actions',
      detailEmptyContent: 'This SKILL.md has no body content.',
      disable: 'Disable',
      enable: 'Enable',
      processing: 'Working…',
      uninstall: 'Uninstall',
      uninstalling: 'Uninstalling…',
      uninstallFailed: 'Uninstall failed: {message}',
      uninstallConfirmTitle: 'Uninstall “{name}”?',
      dialogTitle: 'Add skill',
      dropTitle: 'Drop files here, or click to upload',
      dropActive: 'Release to select',
      dropSelectedArchive: 'Selected: {name}',
      dropSelectedFolder: 'Selected folder: {name}',
      dropReplace: 'Click or drop to replace',
      fileCount: '{count} file(s)',
      ruleArchive: 'A zip or .skill file with SKILL.md at its root',
      ruleFrontmatter: 'SKILL.md includes the skill name and description in YAML frontmatter',
      chooseFolderLink: 'Or choose a folder with SKILL.md at its root',
      archiveOnly: 'Choose a .zip or .skill file, or a folder containing SKILL.md.',
      dropSingleOnly: 'Add one skill archive or folder at a time.',
      dropUnsupported: 'Could not read the dropped item. Click the upload area to choose it.',
      missingSkillMd: 'No SKILL.md was found in the selected folder.',
      confirm: 'Confirm',
      trustHint: 'Skills are trusted instructions given to the model and may lead it to call tools or run scripts from the skill. Add only Skills you trust.',
      readingFolder: 'Reading folder…',
      readingZip: 'Reading skill package…',
      importing: 'Adding skill…',
      importFailed: 'Import failed: {message}',
      addedNotice: 'Added and turned on skill(s): {names}.',
      addedPartial: 'Added: {names}. Not added: {reasons}',
      close: 'Close',
      maxSize: 'The selection is too large. A single import can contain at most 32 MB of skill files.',
      tooMany: 'Too many files. A single import can contain at most 1000 files.',
      emptyFolder: 'The selected folder has no files to import.',
      dismiss: 'Dismiss notification',
      composerSkillLabel: 'Skill',
      skillPickerLabel: 'Skill list',
      skillSearchPlaceholder: 'Search skills',
      skillSearchLabel: 'Search by skill name',
      skillListLabel: 'Installed skills',
      skillPickerEmpty: 'No installed skills',
      skillPickerNoResults: 'No matching skills',
      pinSkill: 'Pin skill {name}',
      unpinSkill: 'Unpin skill {name}',
      chooseSkillLabel: 'Choose skill {name}',
    }

    const CSS = `
.dsm-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
}
.dsm-headingRow {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
}
.dsm-heading {
  margin: 0;
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
  color: var(--dsw-alias-label-secondary);
}
.dsm-headActions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  min-width: 0;
  margin-inline-start: auto;
}
.dsm-btn {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 28px;
  padding: 0 10px;
  border: none;
  border-radius: var(--dsw-radius-sm, 8px);
  cursor: pointer;
  font-family: inherit;
  font-size: 12px;
  font-weight: 400;
  line-height: 18px;
  color: var(--dsw-alias-label-primary);
  background: transparent;
  white-space: nowrap;
}
.dsm-btn:focus-visible,
.dsm-iconBtn:focus-visible,
.dsm-switch:focus-visible,
.dsm-rowOpen:focus-visible,
.dsm-detailBody:focus-visible,
.dsm-skillPickerMain:focus-visible,
.dsm-skillPin:focus-visible,
.dsm-uploadDropzone:focus-visible,
.dsm-folderPick:focus-visible,
.dsm-modalClose:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-brand-primary));
  outline-offset: 2px;
}
.dsm-btn:disabled { cursor: not-allowed; opacity: .4; }
.dsm-btnPrimary {
  background: var(--dsw-alias-button-primary-fill, var(--dsw-alias-label-primary));
  color: var(--dsw-alias-label-primary-foreground, var(--dsw-alias-bg-base));
}
.dsm-btnPrimary:disabled {
  opacity: 1;
  background: color-mix(in srgb, var(--dsw-alias-border-l2) 62%, var(--dsw-alias-bg-base));
  color: var(--dsw-alias-label-secondary);
}
.dsm-btnSubtle { background: color-mix(in srgb, var(--dsw-alias-border-l2) 78%, var(--dsw-alias-bg-base)); }
.dsm-addSkillBtn {
  height: 32px;
  padding: 0 12px;
  border-radius: var(--dsw-radius-md, 10px);
  font-size: 13px;
  line-height: 20px;
}
@media (hover: hover) {
  .dsm-btnPrimary:hover:not(:disabled) {
    background: var(--dsw-alias-button-primary-hover, var(--dsw-alias-label-primary));
  }
  .dsm-btnOutline:hover:not(:disabled), .dsm-iconBtn:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));
  }
  .dsm-iconBtn.dsm-dangerBtn:hover:not(:disabled) {
    background: var(--dsw-alias-bg-layer-2);
  }
  .dsm-btnSubtle:hover:not(:disabled) {
    background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2));
  }
}
.dsm-btnOutline {
  border: .5px solid transparent;
  background: transparent;
  box-shadow: inset 0 0 0 var(--dsh-hairline-width, .5px) var(--dsw-alias-border-l2);
}
.dsm-btnDanger {
  background: var(--dsw-alias-state-error-primary);
  color: var(--dsw-alias-label-primary-foreground, var(--dsw-alias-bg-base));
}
.dsm-plus { flex: none; display: inline-flex; }
.dsm-notice {
  box-sizing: border-box;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin: 0;
  padding: 8px 10px;
  border: .5px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-md, 10px);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
  line-height: 18px;
}
.dsm-noticeError { color: var(--dsw-alias-state-error-primary); }
.dsm-noticeText { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.dsm-toastLayer {
  pointer-events: none;
  position: fixed;
  left: 50%;
  bottom: 24px;
  z-index: 1100;
  display: flex;
  justify-content: center;
  width: min(640px, calc(100vw - 32px));
  transform: translateX(-50%);
}
.dsm-toastLayer .dsm-notice {
  pointer-events: auto;
  width: 100%;
  background: var(--dsw-alias-bg-layer-2);
  border-color: var(--dsw-alias-border-l2);
  box-shadow: var(--dsw-elevation-prominent);
}
.dsm-noticeClose {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  margin: -1px -2px 0 0;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: inherit;
  cursor: pointer;
  opacity: .75;
}
.dsm-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.dsm-row {
  display: flex;
  align-items: center;
  gap: 14px;
  margin: 0 -8px;
  padding: 8px;
  border-radius: var(--dsw-radius-xl, 14px);
}
.dsm-row:active { background: var(--dsw-alias-interactive-bg-active, var(--dsw-alias-bg-layer-2)); }
@media (hover: hover) {
  .dsm-row:hover { background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2)); }
}
.dsm-rowOpen {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 14px;
  min-width: 0;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-md, 10px);
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.dsm-skillIcon {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  border: .5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-lg, 12px);
  background: var(--dsw-alias-bg-layer-1);
  transition: opacity 120ms ease;
}
.dsm-rowMain {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  transition: opacity 120ms ease;
}
.dsm-nameRow {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.dsm-name {
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
  color: var(--dsw-alias-label-primary);
  overflow-wrap: anywhere;
}
.dsm-badge {
  display: inline-flex;
  align-items: center;
  height: 20px;
  padding: 0 7px;
  border: .5px solid var(--dsw-alias-border-l2);
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 19px;
  white-space: nowrap;
}
.dsm-desc {
  display: -webkit-box;
  overflow: hidden;
  margin: 0;
  font-size: 13px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary);
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
.dsm-row[data-enabled='false'] .dsm-skillIcon { opacity: .62; }
.dsm-rowActions {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 8px;
}
.dsm-iconBtn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm, 8px);
  background: transparent;
  cursor: pointer;
}
.dsm-iconBtn:disabled { cursor: not-allowed; opacity: .4; }
.dsm-dangerBtn { color: var(--dsw-alias-state-error-primary); }
.dsm-switch {
  box-sizing: border-box;
  position: relative;
  flex: 0 0 auto;
  width: 36px;
  height: 20px;
  padding: 2px;
  border: 0;
  border-radius: 999px;
  background: var(--dsw-alias-border-l3);
  cursor: pointer;
  transition: background 120ms ease;
}
.dsm-switch[aria-checked='true'] { background: var(--dsw-alias-brand-primary); }
.dsm-switch:disabled { cursor: default; opacity: .5; }
.dsm-switchThumb {
  display: block;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--dsw-alias-label-primary-foreground, var(--dsw-alias-bg-base));
  transition: transform 120ms ease;
}
.dsm-switch[aria-checked='false'] .dsm-switchThumb {
  background: var(--dsw-alias-switch-thumb, var(--dsw-alias-label-primary-foreground, var(--dsw-alias-bg-base)));
}
.dsm-switch[aria-checked='true'] .dsm-switchThumb { transform: translateX(16px); }
.dsm-switchBusy {
  width: 12px;
  height: 12px;
  margin: 2px auto;
  border: 1.5px solid currentColor;
  border-top-color: transparent;
  border-radius: 50%;
  animation: dsmSpin 700ms linear infinite;
}
.dsm-switch[aria-checked='true'] .dsm-switchBusy {
  color: var(--dsw-alias-label-primary-foreground, var(--dsw-alias-bg-base));
}
.dsm-switch[aria-checked='false'] .dsm-switchBusy { color: var(--dsw-alias-label-primary); }
.dsm-switch[aria-busy='true']:disabled { opacity: .8; }
.dsm-empty {
  display: flex;
  box-sizing: border-box;
  flex: 1 1 auto;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 0;
  padding: 24px;
  border: .5px dashed var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-xl, 14px);
  background: var(--dsw-alias-bg-layer-1);
  text-align: center;
}
.dsm-emptyIcon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  margin-bottom: 4px;
  border: .5px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-xl, 14px);
  background: var(--dsw-alias-bg-base);
}
.dsm-emptyTitle {
  margin: 0;
  font-size: 15px;
  font-weight: 500;
  line-height: 22px;
  color: var(--dsw-alias-label-primary);
}
.dsm-emptyBody {
  max-width: 440px;
  margin: 0 0 10px;
  font-size: 13px;
  line-height: 20px;
  color: var(--dsw-alias-label-secondary);
}
.dsm-errorState {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 10px;
  padding: 16px;
  border: .5px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-xl, 14px);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
  line-height: 18px;
}
.dsm-skeletonRow { pointer-events: none; }
.dsm-skeletonIcon, .dsm-skeletonLine {
  border-radius: 6px;
  background: var(--dsw-alias-bg-layer-2);
  animation: dsmPulse 1.4s ease-in-out infinite;
}
.dsm-skeletonIcon { flex: none; width: 48px; height: 48px; border-radius: var(--dsw-radius-lg, 12px); }
.dsm-skeletonMain { flex: 1; display: flex; flex-direction: column; gap: 7px; min-width: 0; }
.dsm-skeletonLine { height: 10px; }
.dsm-skeletonLineShort { width: 26%; }
.dsm-skeletonLineLong { width: 62%; }
.dsm-overlay {
  pointer-events: auto;
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: max(24px, var(--dsh-frame-overlay-top, 24px)) 24px;
}
.dsm-mask {
  position: absolute;
  inset: var(--dsh-frame-chrome-top, 0px) 0 0;
  background: var(--dsw-alias-bg-mask-1);
  backdrop-filter: var(--dsw-mask-blur);
  animation: dsmFade 140ms ease-out;
}
.dsm-modal {
  box-sizing: border-box;
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: min(480px, 100%);
  max-height: 100%;
  overflow: auto;
  padding: 22px 24px 24px;
  border-radius: var(--dsw-radius-panel, 16px);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  box-shadow: var(--dsw-elevation-prominent);
  animation: dsmDialogIn 140ms ease-out;
}
.dsm-modal:focus { outline: none; }
.dsm-modalSmall { width: min(380px, 100%); }
.dsm-modalHead {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}
.dsm-modalTitle {
  margin: 0;
  font-size: 16px;
  font-weight: 500;
  line-height: 24px;
  color: var(--dsw-alias-label-primary);
  overflow-wrap: anywhere;
}
.dsm-modalClose {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  margin: -2px -4px 0 0;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm, 8px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}
.dsm-modalClose:hover { background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-1)); }
.dsm-modalLead {
  margin: -8px 0 0;
  font-size: 14px;
  line-height: 22px;
  color: var(--dsw-alias-label-primary);
}
.dsm-modalBody {
  margin: 0;
  font-size: 14px;
  line-height: 22px;
  color: var(--dsw-alias-label-secondary);
}
.dsm-uploadDialog {
  width: min(640px, 100%);
  gap: 18px;
  padding: 24px 26px 22px;
}
.dsm-uploadDialog .dsm-modalHead { align-items: center; }
.dsm-uploadDialog .dsm-modalTitle {
  font-size: 20px;
  font-weight: 600;
  line-height: 28px;
}
.dsm-uploadDropzone {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 9px;
  width: 100%;
  min-height: 168px;
  padding: 22px 18px;
  border: 1px dashed var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-lg, 12px);
  background: color-mix(in srgb, var(--dsw-alias-border-l2) 68%, var(--dsw-alias-bg-base));
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
  text-align: center;
  cursor: pointer;
  transition: border-color 120ms ease, background 120ms ease;
}
.dsm-uploadDropzone:disabled { cursor: default; opacity: .55; }
.dsm-uploadDropzone[data-dragging='true'] {
  border-color: var(--dsw-alias-brand-primary);
  background: var(--dsw-alias-bg-base);
}
@media (hover: hover) {
  .dsm-uploadDropzone:hover:not(:disabled) {
    border-color: var(--dsw-alias-brand-primary);
    background: color-mix(in srgb, var(--dsw-alias-border-l2) 42%, var(--dsw-alias-bg-base));
  }
}
.dsm-dropText {
  font-size: 15px;
  font-weight: 500;
  line-height: 22px;
  overflow-wrap: anywhere;
}
.dsm-dropMeta {
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary);
}
.dsm-uploadRules {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: -2px 0 0;
  padding-left: 20px;
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  line-height: 21px;
}
.dsm-folderPick {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--dsw-alias-brand-primary);
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.dsm-folderPick:disabled { cursor: default; opacity: .5; }
.dsm-folderChoice { margin: -7px 0 0; }
@media (hover: hover) {
  .dsm-folderPick:hover:not(:disabled) { text-decoration: underline; }
}
.dsm-uploadTrust { margin: -2px 0 0; }
.dsm-trust {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin: 0;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary);
}
.dsm-trustMark {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 15px;
  height: 15px;
  margin-top: 1px;
  border: 1px solid var(--dsw-alias-state-warn-primary);
  border-radius: 50%;
  color: var(--dsw-alias-state-warn-primary);
  font-size: 10px;
  font-weight: 600;
  line-height: 1;
}
.dsm-busy {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  font-size: 13px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary);
}
.dsm-spinner {
  flex: none;
  width: 13px;
  height: 13px;
  border: 1.5px solid currentColor;
  border-top-color: transparent;
  border-radius: 50%;
  animation: dsmSpin 700ms linear infinite;
}
.dsm-errorText {
  margin: 0;
  font-size: 13px;
  line-height: 19px;
  color: var(--dsw-alias-state-error-primary);
  overflow-wrap: anywhere;
}
.dsm-modalFooter {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}
.dsm-modalFooter .dsm-btn {
  height: 36px;
  min-width: 64px;
  padding: 0 14px;
  border-radius: var(--dsw-radius-md, 10px);
  font-size: 14px;
  line-height: 22px;
}
.dsm-detailDialog {
  width: min(960px, 100%);
  height: min(820px, 100%);
  max-height: 100%;
  gap: 16px;
  padding: 24px 28px 22px;
  overflow: hidden;
}
.dsm-detailHead {
  display: flex;
  flex: none;
  align-items: flex-start;
  gap: 14px;
  min-width: 0;
}
.dsm-detailTitle {
  flex: 1;
  min-width: 0;
  margin: 6px 0 0;
  font-size: 20px;
  font-weight: 600;
  line-height: 28px;
  color: var(--dsw-alias-label-primary);
  overflow-wrap: anywhere;
}
.dsm-detailHead .dsm-modalClose { margin: 0 -4px 0 0; }
.dsm-detailDesc {
  flex: none;
  margin: 0;
  padding: 14px 18px;
  border-radius: var(--dsw-radius-lg, 12px);
  background: color-mix(in srgb, var(--dsw-alias-border-l2) 68%, var(--dsw-alias-bg-base));
  color: var(--dsw-alias-label-primary);
  font-size: 14px;
  line-height: 22px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.dsm-detailBody {
  box-sizing: border-box;
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  margin: 0 -2px;
  padding: 22px 24px;
  border: .5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-xl, 14px);
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font-size: 14px;
  line-height: 1.7;
}
.dsm-detailState {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 180px;
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
  line-height: 20px;
  text-align: center;
}
.dsm-detailFooter {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
}
.dsm-detailFooter .dsm-btn {
  height: 36px;
  min-width: 76px;
  padding: 0 18px;
  border-radius: var(--dsw-radius-md, 10px);
  font-size: 14px;
  line-height: 22px;
}
.dsm-btnDangerSoft {
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 12%, var(--dsw-alias-bg-base));
  color: var(--dsw-alias-state-error-primary);
}
@media (hover: hover) {
  .dsm-btnDangerSoft:hover:not(:disabled) {
    background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 18%, var(--dsw-alias-bg-base));
  }
}
.dsm-md { min-width: 0; overflow-wrap: anywhere; }
.dsm-md > :first-child { margin-top: 0; }
.dsm-md > :last-child { margin-bottom: 0; }
.dsm-md p { margin: 0 0 12px; white-space: pre-wrap; }
.dsm-md h1,
.dsm-md h2,
.dsm-md h3,
.dsm-md h4 {
  margin: 22px 0 10px;
  color: var(--dsw-alias-label-primary);
  font-weight: 600;
  line-height: 1.4;
}
.dsm-md h1 { font-size: 24px; }
.dsm-md h2 { font-size: 20px; }
.dsm-md h3 { font-size: 17px; }
.dsm-md h4 { font-size: 15px; }
.dsm-md strong { font-weight: 600; }
.dsm-md em { font-style: italic; }
.dsm-md del { color: var(--dsw-alias-label-secondary); }
.dsm-md-code {
  padding: 2px 5px;
  border-radius: 4px;
  background: var(--dsw-alias-bg-layer-1);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: .9em;
}
.dsm-md-pre {
  max-width: 100%;
  overflow-x: auto;
  margin: 12px 0;
  padding: 12px 14px;
  border: .5px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-md, 10px);
  background: var(--dsw-alias-bg-layer-1);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12.5px;
  line-height: 1.6;
  white-space: pre;
}
.dsm-md-list {
  margin: 8px 0 14px;
  padding: 0;
  list-style: none;
}
.dsm-md-listItem {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-width: 0;
}
.dsm-md-listItem + .dsm-md-listItem { margin-top: 5px; }
.dsm-md-listMark {
  flex: none;
  min-width: 1.5em;
  color: var(--dsw-alias-label-secondary);
  font-variant-numeric: tabular-nums;
}
.dsm-md-listText {
  flex: 1;
  min-width: 0;
  white-space: pre-wrap;
}
.dsm-md-quote {
  margin: 12px 0;
  padding: 2px 0 2px 14px;
  border-inline-start: 3px solid var(--dsw-alias-border-l3);
  color: var(--dsw-alias-label-secondary);
}
.dsm-md-quote > :last-child { margin-bottom: 0; }
.dsm-md-hr {
  margin: 18px 0;
  border: 0;
  border-top: .5px solid var(--dsw-alias-border-l2);
}
.dsm-md-link {
  color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
  text-decoration: underline;
  text-underline-offset: 2px;
}
.dsm-md-linkText {
  color: var(--dsw-alias-label-secondary);
  text-decoration: underline dotted;
  text-underline-offset: 2px;
}
.dsm-md-image { color: var(--dsw-alias-label-secondary); }
.dsm-md-tableWrap {
  max-width: 100%;
  overflow-x: auto;
  margin: 12px 0 16px;
  border: .5px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-md, 10px);
}
.dsm-md-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
  line-height: 20px;
}
.dsm-md-table th,
.dsm-md-table td {
  padding: 8px 12px;
  border-bottom: .5px solid var(--dsw-alias-border-l1);
  text-align: left;
  vertical-align: top;
  overflow-wrap: anywhere;
}
.dsm-md-table th {
  background: var(--dsw-alias-bg-layer-1);
  font-weight: 600;
  white-space: nowrap;
}
.dsm-md-table tr:last-child td { border-bottom: 0; }
.dsm-skillPickerOverlay { z-index: 1200; padding: 0; }
.dsm-skillPickerRegion {
  position: absolute;
  inset: 0;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}
.dsm-skillPickerOverlay .dsm-mask {
  inset: 0;
  -webkit-backdrop-filter: blur(14px) saturate(1.08);
  backdrop-filter: blur(14px) saturate(1.08);
}
.dsm-skillPicker {
  box-sizing: border-box;
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  width: min(648px, 100%);
  max-height: min(480px, 100%);
  overflow: hidden;
  border: .5px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-panel, 16px);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  box-shadow: var(--dsw-elevation-prominent);
  animation: dsmDialogIn 140ms ease-out;
}
.dsm-skillPickerSearch {
  display: flex;
  flex: none;
  align-items: center;
  gap: 10px;
  margin: 0 14px;
  padding: 14px 2px 12px;
  border-bottom: .5px solid var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-primary);
}
.dsm-skillPickerSearch:focus-within { border-bottom-color: var(--dsw-alias-brand-primary); }
.dsm-skillPickerSearchIcon { flex: none; display: inline-flex; color: var(--dsw-alias-label-primary); }
.dsm-skillPickerInput {
  flex: 1;
  min-width: 0;
  padding: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 14px;
  line-height: 22px;
}
.dsm-skillPickerInput::placeholder { color: var(--dsw-alias-label-tertiary); opacity: 1; }
.dsm-skillPickerList {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  margin: 0;
  padding: 8px;
  list-style: none;
}
.dsm-skillPickerRow {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  padding: 8px 8px 8px 10px;
  border-radius: var(--dsw-radius-md, 10px);
}
@media (hover: hover) {
  .dsm-skillPickerRow:hover {
    background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-1));
  }
}
.dsm-skillPickerMain {
  display: flex;
  flex: 1;
  align-items: flex-start;
  gap: 12px;
  min-width: 0;
  margin: 0;
  padding: 2px 0;
  border: 0;
  border-radius: var(--dsw-radius-md, 10px);
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.dsm-skillPickerIcon {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 24px;
  color: var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary));
}
.dsm-skillPickerText {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.dsm-skillPickerName {
  overflow: hidden;
  color: var(--dsw-alias-label-primary);
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dsm-skillPickerDesc {
  margin: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dsm-skillPin {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm, 8px);
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  cursor: pointer;
  transition: color 120ms ease, background 120ms ease;
}
@media (hover: hover) {
  .dsm-skillPickerRow:hover .dsm-skillPin,
  .dsm-skillPin:hover { color: var(--dsw-alias-label-primary); }
  .dsm-skillPin:hover { background: var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-1)); }
}
.dsm-skillPin[aria-pressed='true'] { color: var(--dsw-alias-label-primary); }
/* The selected skill is a real composer reference chip. Its codec serializes
   the chip back to "/name", so DSH's host-side skill loader invokes it. */
[data-composer-chip="dsmSkill"] > span,
[data-composer-chip="dsmSkill"] > span:hover {
  display: inline-flex !important;
  align-items: center;
  gap: 4px;
  max-width: 100%;
  padding: 0 8px 0 6px;
  border-radius: 7px;
  background: var(--dsw-alias-state-business-tertiary);
  color: var(--dsw-alias-state-business-primary);
  font-family: inherit;
  font-weight: 500;
  line-height: inherit;
  vertical-align: baseline;
  white-space: nowrap;
  box-decoration-break: clone;
  -webkit-box-decoration-break: clone;
}
[data-composer-chip="dsmSkill"] > span > [aria-hidden] { display: none; }
[data-composer-chip="dsmSkill"] > span::before {
  content: '';
  flex: none;
  align-self: center;
  width: 19px;
  height: 16px;
  background-color: currentColor;
  -webkit-mask: url("${SKILL_CHIP_ICON_URL}") center / contain no-repeat;
  mask: url("${SKILL_CHIP_ICON_URL}") center / contain no-repeat;
}
.dsm-srOnly {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
@keyframes dsmSpin { to { transform: rotate(360deg); } }
@keyframes dsmPulse { 0%, 100% { opacity: .55; } 50% { opacity: 1; } }
@keyframes dsmFade { from { opacity: 0; } to { opacity: 1; } }
@keyframes dsmDialogIn { from { opacity: 0; transform: translateY(4px) scale(.985); } to { opacity: 1; transform: translateY(0) scale(1); } }
@media (max-width: 520px) {
  .dsm-uploadDialog { padding: 22px 20px 20px; }
  .dsm-uploadDropzone { min-height: 140px; }
  .dsm-row { gap: 10px; }
  .dsm-rowOpen { gap: 10px; }
  .dsm-rowActions { gap: 2px; }
  .dsm-section { gap: 10px; }
  .dsm-detailDialog { width: 100%; height: 100%; gap: 12px; padding: 18px 16px 16px; }
  .dsm-detailBody { padding: 18px 16px; }
  .dsm-detailDesc { padding: 12px 14px; }
  .dsm-detailFooter .dsm-btn { flex: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .dsm-mask, .dsm-modal, .dsm-skillPicker, .dsm-skeletonIcon, .dsm-skeletonLine { animation: none; }
  .dsm-spinner, .dsm-switchBusy { animation-duration: 1400ms; }
  .dsm-switchThumb, .dsm-switch, .dsm-skillIcon, .dsm-rowMain, .dsm-uploadDropzone { transition: none; }
}
`

    function format(template, values) {
      if (!values) return template
      return template.replace(/\{(\w+)\}/g, (_, key) => {
        const value = values[key]
        return value === undefined ? `{${key}}` : String(value)
      })
    }

    function messageOf(error) {
      return error instanceof Error && error.message ? error.message : String(error)
    }

    function markdownLinkAt(text, start) {
      if (text[start] !== '[') return null
      let close = start + 1
      let depth = 1
      for (; close < text.length; close += 1) {
        const ch = text[close]
        if (ch === '\\') { close += 1; continue }
        if (ch === '[') depth += 1
        else if (ch === ']') {
          depth -= 1
          if (depth === 0) break
        }
      }
      if (close >= text.length || text[close + 1] !== '(') return null
      let end = close + 2
      let parens = 1
      for (; end < text.length; end += 1) {
        const ch = text[end]
        if (ch === '\\') { end += 1; continue }
        if (ch === '(') parens += 1
        else if (ch === ')') {
          parens -= 1
          if (parens === 0) break
        }
      }
      if (parens !== 0) return null
      let dest = text.slice(close + 2, end).trim()
      if (dest.startsWith('<')) {
        const gt = dest.indexOf('>')
        if (gt > 0) dest = dest.slice(1, gt)
      } else {
        const match = dest.match(/^(\S+)(?:\s+.*)?$/)
        if (match) dest = match[1]
      }
      return { label: text.slice(start + 1, close), dest, end: end + 1 }
    }

    function safeMarkdownHref(url) {
      const value = String(url).trim()
      return /^(https?:|mailto:)/i.test(value) ? value : null
    }

    function renderInlineMarkdown(text, prefix = 'i') {
      const nodes = []
      let plain = ''
      let i = 0
      let serial = 0
      const flush = () => {
        if (plain !== '') {
          nodes.push(plain)
          plain = ''
        }
      }
      while (i < text.length) {
        const ch = text[i]
        if (ch === '\\' && i + 1 < text.length) {
          plain += text[i + 1]
          i += 2
          continue
        }
        if (ch === '`') {
          let count = 1
          while (text[i + count] === '`') count += 1
          const fence = '`'.repeat(count)
          const end = text.indexOf(fence, i + count)
          if (end >= 0) {
            flush()
            const key = `${prefix}-c${serial++}`
            nodes.push(h('code', { key, className: 'dsm-md-code' }, text.slice(i + count, end)))
            i = end + count
            continue
          }
        }
        if (ch === '*' && text[i + 1] === '*') {
          const end = text.indexOf('**', i + 2)
          if (end > i + 2) {
            flush()
            const key = `${prefix}-b${serial++}`
            nodes.push(h('strong', { key }, renderInlineMarkdown(text.slice(i + 2, end), key)))
            i = end + 2
            continue
          }
        }
        if (ch === '!' && text[i + 1] === '[') {
          const link = markdownLinkAt(text, i + 1)
          if (link !== null) {
            flush()
            const key = `${prefix}-img${serial++}`
            nodes.push(h('span', { key, className: 'dsm-md-image', title: link.dest }, link.label === '' ? '[image]' : `[${link.label}]`))
            i = link.end
            continue
          }
        }
        if (ch === '[') {
          const link = markdownLinkAt(text, i)
          if (link !== null) {
            flush()
            const key = `${prefix}-l${serial++}`
            const label = renderInlineMarkdown(link.label, key)
            const href = safeMarkdownHref(link.dest)
            nodes.push(href === null
              ? h('span', { key, className: 'dsm-md-linkText', title: link.dest }, label)
              : h('a', { key, className: 'dsm-md-link', href, target: '_blank', rel: 'noreferrer noopener', title: link.dest }, label))
            i = link.end
            continue
          }
        }
        if (ch === '<') {
          const br = text.slice(i).match(/^<br\s*\/?>/i)
          if (br !== null) {
            flush()
            nodes.push(h('br', { key: `${prefix}-br${serial++}` }))
            i += br[0].length
            continue
          }
        }
        plain += ch
        i += 1
      }
      flush()
      return nodes
    }

    function splitMarkdownRow(line) {
      let value = line.trim()
      if (value.startsWith('|')) value = value.slice(1)
      if (value.endsWith('|')) value = value.slice(0, -1)
      const cells = []
      let current = ''
      for (let i = 0; i < value.length; i += 1) {
        const ch = value[i]
        if (ch === '\\' && value[i + 1] === '|') {
          current += '|'
          i += 1
          continue
        }
        if (ch === '|') {
          cells.push(current.trim())
          current = ''
          continue
        }
        current += ch
      }
      cells.push(current.trim())
      return cells
    }

    function isMarkdownTableSeparator(line) {
      const cells = splitMarkdownRow(line)
      return cells.length > 0 && cells.every(cell => /^:?-{2,}:?$/.test(cell.replace(/\s/g, '')))
    }

    function renderMarkdown(markdown) {
      const lines = String(markdown ?? '').replace(/\r\n?/g, '\n').replace(/\t/g, '    ').split('\n')
      const listPattern = /^([ \t]*)([-*+]|\d+[.)])[ \t]+(.*)$/

      const isBlockStart = (index) => {
        const line = lines[index]
        if (/^[ \t]*(`{3,}|~{3,})/.test(line)) return true
        if (/^[ \t]{0,3}#{1,6}[ \t]+/.test(line)) return true
        if (/^[ \t]{0,3}>/.test(line)) return true
        if (listPattern.test(line)) return true
        if (/^[ \t]{0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/.test(line)) return true
        return line.includes('|') && index + 1 < lines.length && isMarkdownTableSeparator(lines[index + 1])
      }

      const buildBlocks = (source, prefix) => {
        const nodes = []
        let index = 0
        let serial = 0
        const nextKey = (kind) => `${prefix}-${kind}-${serial++}`
        while (index < source.length) {
          const line = source[index]
          if (line.trim() === '') {
            index += 1
            continue
          }

          const fence = line.match(/^([ \t]*)(`{3,}|~{3,})/)
          if (fence !== null) {
            const indent = fence[1].length
            const marker = fence[2][0]
            const minMarker = fence[2].length
            index += 1
            const code = []
            while (index < source.length) {
              const close = source[index].match(/^[ \t]*(`{3,}|~{3,})[ \t]*$/)
              if (close !== null && close[1][0] === marker && close[1].length >= minMarker) {
                index += 1
                break
              }
              let value = source[index]
              let trim = 0
              while (trim < indent && value[trim] === ' ') trim += 1
              code.push(value.slice(trim))
              index += 1
            }
            nodes.push(h('pre', { key: nextKey('pre'), className: 'dsm-md-pre' }, h('code', null, code.join('\n'))))
            continue
          }

          const heading = line.match(/^[ \t]{0,3}(#{1,6})[ \t]+(.*?)[ \t]*#*[ \t]*$/)
          if (heading !== null) {
            const key = nextKey('h')
            const level = Math.min(4, heading[1].length)
            nodes.push(h(`h${level}`, { key, className: `dsm-md-h${level}` }, renderInlineMarkdown(heading[2], key)))
            index += 1
            continue
          }

          if (/^[ \t]{0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/.test(line)) {
            nodes.push(h('hr', { key: nextKey('hr'), className: 'dsm-md-hr' }))
            index += 1
            continue
          }

          if (/^[ \t]{0,3}>/.test(line)) {
            const quote = []
            while (index < source.length && /^[ \t]{0,3}>/.test(source[index])) {
              quote.push(source[index].replace(/^[ \t]{0,3}>[ \t]?/, ''))
              index += 1
            }
            const key = nextKey('quote')
            nodes.push(h('blockquote', { key, className: 'dsm-md-quote' }, buildBlocks(quote, key)))
            continue
          }

          if (line.includes('|') && index + 1 < source.length && isMarkdownTableSeparator(source[index + 1])) {
            const headers = splitMarkdownRow(line)
            const align = splitMarkdownRow(source[index + 1]).map((cell) => {
              const value = cell.replace(/\s/g, '')
              if (value.startsWith(':') && value.endsWith(':')) return 'center'
              if (value.endsWith(':')) return 'right'
              return 'left'
            })
            index += 2
            const rows = []
            while (index < source.length && source[index].trim() !== '' && source[index].includes('|')) {
              rows.push(splitMarkdownRow(source[index]))
              index += 1
            }
            const key = nextKey('table')
            const alignStyle = column => (align[column] === 'center' ? { textAlign: 'center' } : align[column] === 'right' ? { textAlign: 'right' } : undefined)
            nodes.push(h('div', { key, className: 'dsm-md-tableWrap' },
              h('table', { className: 'dsm-md-table' },
                h('thead', null,
                  h('tr', null, headers.map((cell, column) => h('th', { key: `${column}`, style: alignStyle(column) }, renderInlineMarkdown(cell, `${key}-h${column}`))))),
                rows.length === 0 ? null : h('tbody', null,
                  rows.map((row, rowIndex) => h('tr', { key: `${rowIndex}` },
                    headers.map((_, column) => h('td', { key: `${column}`, style: alignStyle(column) }, renderInlineMarkdown(row[column] ?? '', `${key}-${rowIndex}-${column}`)))))))))
            continue
          }

          const listItem = line.match(listPattern)
          if (listItem !== null) {
            const items = []
            const baseIndent = listItem[1].length
            while (index < source.length) {
              const item = source[index].match(listPattern)
              if (item === null) break
              const indent = item[1].length
              let text = item[3]
              index += 1
              while (index < source.length && source[index].trim() !== '') {
                const next = source[index]
                const nextIndent = (next.match(/^[ \t]*/) ?? [''])[0].length
                const nextIsBlock = /^[ \t]*(`{3,}|~{3,}|#{1,6}[ \t]|>)/.test(next)
                if (nextIndent > indent && !nextIsBlock) {
                  text += '\n' + next.trim()
                  index += 1
                  continue
                }
                break
              }
              items.push({ indent, marker: item[2], text })
              if (index < source.length && source[index].trim() === '') break
            }
            const key = nextKey('list')
            nodes.push(h('ul', { key, className: 'dsm-md-list' },
              items.map((item, itemIndex) => {
                const itemKey = `${key}-${itemIndex}`
                const relativeIndent = Math.max(0, item.indent - baseIndent)
                const mark = /^\d/.test(item.marker) ? item.marker : '•'
                return h('li', {
                  key: itemKey,
                  className: 'dsm-md-listItem',
                  style: relativeIndent > 0 ? { paddingInlineStart: `${relativeIndent * 0.55}em` } : undefined,
                },
                h('span', { className: 'dsm-md-listMark', 'aria-hidden': 'true' }, mark),
                h('div', { className: 'dsm-md-listText' }, renderInlineMarkdown(item.text, itemKey)))
              })))
            continue
          }

          const paragraph = []
          while (index < source.length && source[index].trim() !== '') {
            if (paragraph.length > 0 && isBlockStart(index)) break
            paragraph.push(source[index].trim())
            index += 1
          }
          const key = nextKey('p')
          nodes.push(h('p', { key }, renderInlineMarkdown(paragraph.join('\n'), key)))
        }
        return nodes
      }

      return h('div', { className: 'dsm-md' }, buildBlocks(lines, 'md'))
    }

    async function api(path, body) {
      const init = {
        method: body === undefined ? 'GET' : 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { accept: 'application/json' },
      }
      if (body !== undefined) {
        init.headers['content-type'] = 'application/json'
        init.body = JSON.stringify(body)
      }
      let response
      try {
        response = await fetch(`${API_BASE}/${path}`, init)
      } catch {
        throw new Error('网络连接失败，请重试。')
      }
      let data
      try {
        data = await response.json()
      } catch {
        data = undefined
      }
      if (!response.ok || data === undefined || data.ok !== true) {
        const error = new Error(data && typeof data.message === 'string' ? data.message : `HTTP ${response.status}`)
        error.code = data && data.code
        throw error
      }
      return data
    }

    function isIgnoredClientPath(path) {
      const parts = path.split('/')
      if (parts.includes('__MACOSX')) return true
      const name = parts[parts.length - 1]
      return name === '.DS_Store' || name === 'Thumbs.db' || name === 'desktop.ini'
    }

    function fileToBase64(file) {
      return new Promise((resolvePromise, rejectPromise) => {
        const reader = new FileReader()
        reader.onload = () => {
          const result = typeof reader.result === 'string' ? reader.result : ''
          const comma = result.indexOf(',')
          resolvePromise(comma < 0 ? '' : result.slice(comma + 1))
        }
        reader.onerror = () => rejectPromise(reader.error ?? new Error('无法读取文件'))
        reader.readAsDataURL(file)
      })
    }

    function focusableIn(root) {
      if (!root) return []
      return Array.from(root.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]):not([type="hidden"]):not([tabindex="-1"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )).filter((node) => node.getClientRects().length > 0)
    }

    function useDialogFocus(onClose) {
      const ref = useRef(null)
      const closeRef = useRef(onClose)
      closeRef.current = onClose
      useEffect(() => {
        const previous = document.activeElement
        const root = ref.current
        const target = root?.querySelector('[data-autofocus]') ?? focusableIn(root)[0] ?? root
        if (target && typeof target.focus === 'function') target.focus({ preventScroll: true })
        const onFocusIn = (event) => {
          if (root === null || root.contains(event.target)) return
          // Busy dialogs disable their autofocus target (the upload button or
          // Cancel). Fall back only to a control that can take focus now, or
          // to the dialog root when everything inside is temporarily disabled.
          const fallback = focusableIn(root)[0] ?? root
          if (typeof fallback.focus === 'function') fallback.focus({ preventScroll: true })
        }
        const onKeyDown = (event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            closeRef.current?.()
            return
          }
          if (event.key !== 'Tab') return
          const items = focusableIn(root)
          if (items.length === 0) {
            event.preventDefault()
            root?.focus()
            return
          }
          const first = items[0]
          const last = items[items.length - 1]
          if (event.shiftKey && (document.activeElement === first || document.activeElement === root)) {
            event.preventDefault()
            last.focus()
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault()
            first.focus()
          }
        }
        document.addEventListener('focusin', onFocusIn, true)
        document.addEventListener('keydown', onKeyDown, true)
        return () => {
          document.removeEventListener('focusin', onFocusIn, true)
          document.removeEventListener('keydown', onKeyDown, true)
          if (previous && typeof previous.focus === 'function' && document.contains(previous)) {
            previous.focus({ preventScroll: true })
          }
        }
      }, [])
      return ref
    }

    function PlusIcon({ size = 14 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 2, strokeLinecap: 'round', 'aria-hidden': true, focusable: 'false',
      }, h('path', { d: 'M12 5v14M5 12h14' }))
    }

    function CloseIcon({ size = 16 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.8, strokeLinecap: 'round', 'aria-hidden': true, focusable: 'false',
      }, h('path', { d: 'M6 6l12 12M18 6L6 18' }))
    }

    function SkillMenuIcon({ size = 14 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 59 48', fill: 'currentColor',
        'aria-hidden': true, focusable: 'false',
      }, h('path', { d: SKILL_MENU_ICON_PATH }))
    }

    function SearchIcon({ size = 18 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.8, strokeLinecap: 'round', 'aria-hidden': true, focusable: 'false',
      },
      h('circle', { cx: '10.5', cy: '10.5', r: '6.2' }),
      h('path', { d: 'M15.2 15.2L20 20' }))
    }

    function PinIcon({ size = 18, pressed = false }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24',
        fill: pressed ? 'currentColor' : 'none', stroke: 'currentColor',
        strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true, focusable: 'false',
      },
      h('path', { d: 'M12 17v5' }),
      h('path', { d: 'M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z' }))
    }

    function BookIcon({ size = 22 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true, focusable: 'false',
      },
      h('path', { d: 'M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z' }),
      h('path', { d: 'M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z' }))
    }

    function TrashIcon({ size = 18 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: 'false',
      },
      h('path', { d: 'M4 7h16' }),
      h('path', { d: 'M9 7V4.5h6V7' }),
      h('path', { d: 'M6.5 7l.8 12.5h9.4L17.5 7' }),
      h('path', { d: 'M10 11v5M14 11v5' }))
    }

    function FolderIcon({ size = 20 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: 'false',
      }, h('path', { d: 'M3.5 7.5A1.5 1.5 0 015 6h4l2 2h8a1.5 1.5 0 011.5 1.5v7A1.5 1.5 0 0119 18H5a1.5 1.5 0 01-1.5-1.5v-9z' }))
    }

    function ZipIcon({ size = 20 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: 'false',
      },
      h('path', { d: 'M6 3.5h9l3 3V20a.5.5 0 01-.5.5h-11A.5.5 0 016 20V4a.5.5 0 010-.5z' }),
      h('path', { d: 'M15 3.5v3h3' }),
      h('path', { d: 'M10 7v2M12 7v2M10 11v2M12 11v2M10 15h2v2h-2z' }))
    }

    function SkillGlyph({ size = 28 }) {
      const gradientId = `dsm-skill-gradient-${useId().replace(/:/g, '')}`
      return h('svg', {
        width: size, height: size, viewBox: '0 0 28 28', 'aria-hidden': true, focusable: 'false',
      },
      h('defs', null,
        h('linearGradient', { id: gradientId, x1: 3, y1: 2, x2: 25, y2: 27, gradientUnits: 'userSpaceOnUse' },
          h('stop', { stopColor: '#4F8DFF' }),
          h('stop', { offset: 1, stopColor: '#7B5CF5' }))),
      h('rect', { x: 2, y: 2, width: 24, height: 24, rx: 7, fill: `url(#${gradientId})` }),
      h('path', { d: 'M13.9 6.4l1.55 4.25 4.15 1.5-4.15 1.5-1.55 4.25-1.55-4.25-4.15-1.5 4.15-1.5L13.9 6.4z', fill: '#fff' }),
      h('path', { d: 'M8.2 20.4c2.3-1 4.6-1 6.9 0 1.5.65 3 .68 4.5.12', fill: 'none', stroke: '#fff', strokeOpacity: .85, strokeWidth: 1.4, strokeLinecap: 'round' }))
    }

    function Switch({ checked, disabled, busy = false, label, title, onChange }) {
      return h('button', {
        type: 'button',
        role: 'switch',
        'aria-checked': checked ? 'true' : 'false',
        'aria-busy': busy ? 'true' : undefined,
        'aria-label': label,
        title,
        disabled,
        'data-dsm-action': 'switch',
        className: 'dsm-switch',
        onClick: () => { if (!disabled) onChange(!checked) },
      }, busy
        ? h('span', { className: 'dsm-switchBusy', 'aria-hidden': true })
        : h('span', { className: 'dsm-switchThumb' }))
    }

    function ErrorNotice({ text, onDismiss, t }) {
      if (!text) return null
      return h('div', { className: 'dsm-notice dsm-noticeError', role: 'alert' },
        h('span', { className: 'dsm-noticeText' }, text),
        onDismiss
          ? h('button', { type: 'button', className: 'dsm-noticeClose', 'aria-label': t('dismiss'), title: t('dismiss'), onClick: onDismiss }, h(CloseIcon, { size: 13 }))
          : null)
    }

    function Notice({ notice, onDismiss, t }) {
      if (!notice) return null
      return h('div', {
        className: notice.kind === 'error' ? 'dsm-notice dsm-noticeError' : 'dsm-notice',
        role: notice.kind === 'error' ? 'alert' : 'status',
      },
      h('span', { className: 'dsm-noticeText' }, notice.text),
      h('button', { type: 'button', className: 'dsm-noticeClose', 'aria-label': t('dismiss'), title: t('dismiss'), onClick: onDismiss }, h(CloseIcon, { size: 13 })))
    }

    function UploadFileIcon({ size = 30 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: 'false',
      },
      h('path', { d: 'M7 3.5h7l4 4V20a.5.5 0 01-.5.5h-11A.5.5 0 016 20V4a.5.5 0 011-.5z' }),
      h('path', { d: 'M13.5 3.5v4.5H18' }),
      h('path', { d: 'M12 16.5v-5' }),
      h('path', { d: 'M9.5 13.5L12 11l2.5 2.5' }))
    }

    function isArchiveName(name) {
      return /\.(zip|skill)$/i.test(name)
    }

    function formatBytes(bytes) {
      if (bytes < 1024) return `${bytes} B`
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`
      return `${(bytes / 1024 / 1024).toFixed(1)} MB`
    }

    function entryFile(entry) {
      return new Promise((resolvePromise, rejectPromise) => entry.file(resolvePromise, rejectPromise))
    }

    function readAllDirectoryEntries(reader) {
      return new Promise((resolvePromise, rejectPromise) => {
        const all = []
        const next = () => reader.readEntries((batch) => {
          if (batch.length === 0) {
            resolvePromise(all)
            return
          }
          all.push(...batch)
          if (all.length > CLIENT_MAX_FILES * 2) {
            resolvePromise(all)
            return
          }
          next()
        }, rejectPromise)
        next()
      })
    }

    async function walkDirectoryEntry(entry, parentPath, out) {
      if (entry.isFile) {
        if (out.length >= CLIENT_MAX_FILES) {
          const error = new Error('tooMany')
          error.code = 'tooMany'
          throw error
        }
        const file = await entryFile(entry)
        out.push({ path: parentPath === '' ? file.name : `${parentPath}/${file.name}`, file })
        return
      }
      if (!entry.isDirectory) return
      const nextPath = parentPath === '' ? entry.name : `${parentPath}/${entry.name}`
      const children = await readAllDirectoryEntries(entry.createReader())
      for (const child of children) {
        if (child.name === '__MACOSX') continue
        await walkDirectoryEntry(child, nextPath, out)
      }
    }

    function AddSkillDialog({ t, onClose, onImported }) {
      const [busy, setBusy] = useState(false)
      const [phase, setPhase] = useState('idle')
      const [error, setError] = useState(null)
      const [selection, setSelection] = useState(null)
      const [dragActive, setDragActive] = useState(false)
      const folderInputRef = useRef(null)
      const archiveInputRef = useRef(null)
      const suppressClickRef = useRef(0)
      const titleId = useId()
      const rulesId = useId()
      const requestClose = useCallback(() => { if (!busy) onClose() }, [busy, onClose])
      const dialogRef = useDialogFocus(requestClose)

      useEffect(() => {
        const folder = folderInputRef.current
        if (folder) {
          folder.setAttribute('webkitdirectory', '')
          folder.setAttribute('directory', '')
        }
      }, [])

      const statusText = phase === 'folder'
        ? t('readingFolder')
        : phase === 'zip'
          ? t('readingZip')
          : phase === 'upload' ? t('importing') : ''

      function stageArchive(file) {
        if (!file) return
        if (!isArchiveName(file.name)) {
          setError(t('archiveOnly'))
          return
        }
        if (file.size > CLIENT_MAX_BYTES) {
          setError(t('maxSize'))
          return
        }
        setError(null)
        setSelection({ kind: 'archive', file, name: file.name, size: file.size })
      }

      function stageFolder(entries, displayName) {
        const files = []
        let total = 0
        for (const item of entries) {
          if (isIgnoredClientPath(item.path)) continue
          total += item.file.size
          if (total > CLIENT_MAX_BYTES) {
            setError(t('maxSize'))
            return
          }
          if (files.length >= CLIENT_MAX_FILES) {
            setError(t('tooMany'))
            return
          }
          files.push(item)
        }
        if (files.length === 0) {
          setError(t('emptyFolder'))
          return
        }
        const hasSkill = files.some(item => item.path.split('/').pop() === 'SKILL.md')
        if (!hasSkill) {
          setError(t('missingSkillMd'))
          return
        }
        const firstPath = files[0].path
        const name = displayName || (firstPath.includes('/') ? firstPath.split('/')[0] : files[0].file.name)
        setError(null)
        setSelection({ kind: 'folder', name, files, size: total })
      }

      function chooseArchiveFile(file) {
        stageArchive(file)
      }

      function chooseFolderFiles(rawFiles) {
        const entries = Array.from(rawFiles).map(file => ({
          file,
          path: file.webkitRelativePath || file.name,
        }))
        if (entries.length > 0) stageFolder(entries)
      }

      async function handleDrop(event) {
        event.preventDefault()
        setDragActive(false)
        if (busy) return
        suppressClickRef.current = Date.now()
        const transfer = event.dataTransfer
        if (!transfer) return
        setError(null)
        const pending = []
        for (const item of Array.from(transfer.items ?? [])) {
          if (item.kind !== 'file') continue
          const entry = typeof item.webkitGetAsEntry === 'function' ? item.webkitGetAsEntry() : null
          if (entry) {
            pending.push({ entry })
          } else {
            const file = typeof item.getAsFile === 'function' ? item.getAsFile() : null
            if (file) pending.push({ file })
          }
        }
        if (pending.length === 0) {
          const files = Array.from(transfer.files ?? [])
          if (files.length > 1) {
            setError(t('dropSingleOnly'))
            return
          }
          if (files.length === 1) stageArchive(files[0])
          else setError(t('dropUnsupported'))
          return
        }
        if (pending.length > 1) {
          setError(t('dropSingleOnly'))
          return
        }
        try {
          const first = pending[0]
          if (first.file) {
            stageArchive(first.file)
            return
          }
          if (first.entry.isFile) {
            stageArchive(await entryFile(first.entry))
            return
          }
          if (first.entry.isDirectory) {
            const files = []
            await walkDirectoryEntry(first.entry, '', files)
            stageFolder(files, first.entry.name)
            return
          }
          setError(t('dropUnsupported'))
        } catch (caught) {
          if (caught?.code === 'tooMany') setError(t('tooMany'))
          else if (caught?.code === 'maxSize') setError(t('maxSize'))
          else setError(t('dropUnsupported'))
        }
      }

      async function confirmUpload() {
        if (busy || selection === null) return
        setBusy(true)
        setError(null)
        try {
          if (selection.kind === 'folder') {
            const files = []
            setPhase('folder')
            for (const item of selection.files) {
              files.push({ path: item.path, data: await fileToBase64(item.file) })
            }
            setPhase('upload')
            const result = await api('import', { kind: 'folder', files })
            onImported(result)
          } else {
            setPhase('zip')
            const data = await fileToBase64(selection.file)
            setPhase('upload')
            const result = await api('import', { kind: 'zip', data })
            onImported(result)
          }
        } catch (caught) {
          setError(t('importFailed', { message: messageOf(caught) }))
        } finally {
          setBusy(false)
          setPhase('idle')
        }
      }

      let dropIcon = h(UploadFileIcon, { size: 30 })
      let dropText = t('dropTitle')
      let dropMeta = null
      if (dragActive) {
        dropText = t('dropActive')
      } else if (selection !== null) {
        if (selection.kind === 'folder') {
          dropIcon = h(FolderIcon, { size: 30 })
          dropText = t('dropSelectedFolder', { name: selection.name })
          dropMeta = `${t('fileCount', { count: selection.files.length })} · ${formatBytes(selection.size)} · ${t('dropReplace')}`
        } else {
          dropText = t('dropSelectedArchive', { name: selection.name })
          dropMeta = `${formatBytes(selection.size)} · ${t('dropReplace')}`
        }
      }

      return h('div', {
        className: 'dsm-overlay',
        onMouseDown: (event) => { if (event.target === event.currentTarget) requestClose() },
      },
      h('div', { className: 'dsm-mask', 'aria-hidden': true, onMouseDown: requestClose }),
      h('div', {
        ref: dialogRef, tabIndex: -1, className: 'dsm-modal dsm-uploadDialog', role: 'dialog', 'aria-modal': 'true',
        'aria-labelledby': titleId, 'aria-busy': busy ? 'true' : 'false',
      },
      h('div', { className: 'dsm-modalHead' },
        h('h2', { id: titleId, className: 'dsm-modalTitle' }, t('dialogTitle')),
        h('button', {
          type: 'button', className: 'dsm-modalClose', 'aria-label': t('close'), title: t('close'),
          disabled: busy, onClick: requestClose,
        }, h(CloseIcon))),
      h('button', {
        type: 'button',
        className: 'dsm-uploadDropzone',
        disabled: busy,
        'data-autofocus': '',
        'data-dsm-upload-dropzone': '',
        'data-dragging': dragActive ? 'true' : 'false',
        'data-selected': selection === null ? 'false' : 'true',
        'aria-describedby': rulesId,
        onClick: () => {
          if (busy || Date.now() - suppressClickRef.current < 350) return
          archiveInputRef.current?.click()
        },
        onDragEnter: (event) => { event.preventDefault(); if (!busy) setDragActive(true) },
        onDragOver: (event) => { event.preventDefault(); if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy' },
        onDragLeave: (event) => { if (!event.currentTarget.contains(event.relatedTarget)) setDragActive(false) },
        onDrop: (event) => { void handleDrop(event) },
      },
      dropIcon,
      h('span', { className: 'dsm-dropText' }, dropText),
      dropMeta === null ? null : h('span', { className: 'dsm-dropMeta' }, dropMeta)),
      h('ul', { id: rulesId, className: 'dsm-uploadRules' },
        h('li', null, t('ruleArchive')),
        h('li', null, t('ruleFrontmatter'))),
      h('div', { className: 'dsm-folderChoice' },
        h('button', {
          type: 'button', className: 'dsm-folderPick', disabled: busy, 'data-dsm-folder-pick': '',
          onClick: () => { if (!busy) folderInputRef.current?.click() },
        }, h(FolderIcon, { size: 14 }), t('chooseFolderLink'))),
      h('p', { className: 'dsm-trust dsm-uploadTrust' },
        h('span', { className: 'dsm-trustMark', 'aria-hidden': true }, '!'),
        h('span', null, t('trustHint'))),
      h('input', {
        ref: folderInputRef, type: 'file', multiple: true, 'data-dsm-folder-input': '', className: 'dsm-srOnly', tabIndex: -1,
        'aria-hidden': 'true', onChange: (event) => {
          chooseFolderFiles(event.target.files ?? [])
          event.target.value = ''
        },
      }),
      h('input', {
        ref: archiveInputRef, type: 'file', accept: '.zip,.skill,application/zip', 'data-dsm-zip-input': '', className: 'dsm-srOnly', tabIndex: -1,
        'aria-hidden': 'true', onChange: (event) => {
          chooseArchiveFile(event.target.files && event.target.files[0])
          event.target.value = ''
        },
      }),
      busy
        ? h('p', { className: 'dsm-busy', role: 'status' }, h('span', { className: 'dsm-spinner', 'aria-hidden': true }), statusText)
        : null,
      error ? h('p', { className: 'dsm-errorText', role: 'alert' }, error) : null,
      h('div', { className: 'dsm-modalFooter' },
        h('button', { type: 'button', className: 'dsm-btn dsm-btnSubtle', disabled: busy, onClick: requestClose }, t('cancel')),
        h('button', {
          type: 'button', className: 'dsm-btn dsm-btnPrimary', disabled: busy || selection === null,
          'data-dsm-confirm': '', onClick: () => { void confirmUpload() },
        }, busy ? t('importing') : t('confirm'))))
      )
    }

    function DeleteSkillDialog({ t, skill, mode = 'delete', onClose, onDeleted, onError }) {
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState(null)
      const titleId = useId()
      const uninstall = mode === 'uninstall'
      const requestClose = useCallback(() => { if (!busy) onClose() }, [busy, onClose])
      const dialogRef = useDialogFocus(requestClose)

      async function confirmDelete() {
        if (busy) return
        setBusy(true)
        setError(null)
        try {
          const result = await api('delete', { name: skill.name })
          onDeleted(result, skill.name)
        } catch (caught) {
          const message = t(uninstall ? 'uninstallFailed' : 'deleteFailed', { message: messageOf(caught) })
          setError(message)
          onError?.(message)
        } finally {
          setBusy(false)
        }
      }

      return h('div', {
        className: 'dsm-overlay',
        onMouseDown: (event) => { if (event.target === event.currentTarget) requestClose() },
      },
      h('div', { className: 'dsm-mask', 'aria-hidden': true, onMouseDown: requestClose }),
      h('div', {
        ref: dialogRef, tabIndex: -1, className: 'dsm-modal dsm-modalSmall', role: 'alertdialog', 'aria-modal': 'true',
        'aria-labelledby': titleId, 'aria-describedby': `${titleId}-body`, 'aria-busy': busy ? 'true' : 'false',
      },
      h('div', { className: 'dsm-modalHead' },
        h('h2', { id: titleId, className: 'dsm-modalTitle' }, t(uninstall ? 'uninstallConfirmTitle' : 'deleteConfirmTitle', { name: skill.name })),
        h('button', {
          type: 'button', className: 'dsm-modalClose', 'aria-label': t('close'), title: t('close'),
          disabled: busy, onClick: requestClose,
        }, h(CloseIcon))),
      h('p', { id: `${titleId}-body`, className: 'dsm-modalBody' }, t('deleteConfirmBody')),
      error ? h('p', { className: 'dsm-errorText', role: 'alert' }, error) : null,
      h('div', { className: 'dsm-modalFooter' },
        h('button', { type: 'button', className: 'dsm-btn dsm-btnOutline', disabled: busy, 'data-autofocus': '', onClick: requestClose }, t('cancel')),
        h('button', { type: 'button', className: 'dsm-btn dsm-btnDanger', disabled: busy, onClick: confirmDelete },
          busy ? t(uninstall ? 'uninstalling' : 'deleting') : t(uninstall ? 'uninstall' : 'delete'))))
      )
    }

    function SkillDetailDialog({ t, skill, busy, onClose, onToggle, onUninstall }) {
      const [state, setState] = useState({ status: 'loading', content: '', error: null })
      const [reloadToken, setReloadToken] = useState(0)
      const titleId = useId()
      const descId = useId()
      const dialogRef = useDialogFocus(onClose)

      useEffect(() => {
        let active = true
        setState({ status: 'loading', content: '', error: null })
        api('detail', { name: skill.name }).then((data) => {
          if (!active) return
          setState({ status: 'ready', content: typeof data.content === 'string' ? data.content : '', error: null })
        }).catch((caught) => {
          if (!active) return
          setState({ status: 'error', content: '', error: messageOf(caught) })
        })
        return () => { active = false }
      }, [skill.name, reloadToken])

      const content = useMemo(
        () => state.status === 'ready' && state.content.trim() !== '' ? renderMarkdown(state.content) : null,
        [state.status, state.content],
      )

      let body
      if (state.status === 'loading') {
        body = h('div', { className: 'dsm-detailState', role: 'status' },
          h('span', { className: 'dsm-spinner', 'aria-hidden': true }),
          h('span', null, t('detailLoading')))
      } else if (state.status === 'error') {
        body = h('div', { className: 'dsm-detailState', role: 'alert' },
          h('p', { className: 'dsm-errorText' }, t('detailLoadFailed', { message: state.error })),
          h('button', {
            type: 'button', className: 'dsm-btn dsm-btnOutline',
            onClick: () => { setReloadToken(value => value + 1) },
          }, t('retry')))
      } else if (content === null) {
        body = h('div', { className: 'dsm-detailState' }, t('detailEmptyContent'))
      } else {
        body = content
      }

      return h('div', {
        className: 'dsm-overlay',
        onMouseDown: (event) => { if (event.target === event.currentTarget) onClose() },
      },
      h('div', { className: 'dsm-mask', 'aria-hidden': true, onMouseDown: onClose }),
      h('div', {
        ref: dialogRef, tabIndex: -1, className: 'dsm-modal dsm-detailDialog', role: 'dialog', 'aria-modal': 'true',
        'aria-labelledby': titleId, 'aria-describedby': skill.description ? descId : undefined,
      },
      h('div', { className: 'dsm-detailHead' },
        h('span', { className: 'dsm-skillIcon', 'aria-hidden': true }, h(SkillGlyph, { size: 32 })),
        h('h2', { id: titleId, className: 'dsm-detailTitle' }, skill.name),
        h('button', {
          type: 'button', className: 'dsm-modalClose', 'aria-label': t('close'), title: t('close'),
          onClick: onClose,
        }, h(CloseIcon))),
      skill.description ? h('p', { id: descId, className: 'dsm-detailDesc' }, skill.description) : null,
      h('div', {
        className: 'dsm-detailBody', tabIndex: 0, role: 'region', 'aria-label': t('detailContentLabel'),
        'aria-busy': state.status === 'loading' ? 'true' : 'false',
      }, body),
      h('div', { className: 'dsm-detailFooter', role: 'group', 'aria-label': t('detailActionsLabel') },
        h('button', {
          type: 'button', className: 'dsm-btn dsm-btnSubtle', disabled: busy,
          'aria-busy': busy ? 'true' : undefined,
          onClick: () => { if (!busy) onToggle(skill) },
        }, busy ? t('processing') : skill.enabled ? t('disable') : t('enable')),
        h('button', {
          type: 'button', className: 'dsm-btn dsm-btnDangerSoft', disabled: busy,
          onClick: () => { if (!busy) onUninstall(skill) },
        }, t('uninstall'))))
      )
    }

    const SKILL_PIN_STORAGE_KEY = 'dsh-skill-manager.pinned-skills.v1'
    const SKILL_NAME_COLLATOR = (() => {
      try {
        return new Intl.Collator('zh-CN-u-co-pinyin', { numeric: true, sensitivity: 'base' })
      } catch {
        return new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })
      }
    })()
    const skillPickerStore = (() => {
      let snapshot = { open: false, sessionId: null }
      const listeners = new Set()
      const publish = (next) => {
        snapshot = next
        for (const listener of [...listeners]) listener()
      }
      return {
        subscribe(listener) {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
        getSnapshot() { return snapshot },
        show(sessionId) {
          if (snapshot.open && snapshot.sessionId === sessionId) return
          publish({ open: true, sessionId })
        },
        close() {
          if (!snapshot.open) return
          publish({ open: false, sessionId: null })
        },
      }
    })()

    function loadPinnedSkillNames() {
      try {
        const raw = window.localStorage.getItem(SKILL_PIN_STORAGE_KEY)
        if (raw === null) return []
        const parsed = JSON.parse(raw)
        if (!Array.isArray(parsed)) return []
        return [...new Set(parsed.filter(name => typeof name === 'string' && name !== ''))]
      } catch {
        return []
      }
    }

    function savePinnedSkillNames(names) {
      try {
        window.localStorage.setItem(SKILL_PIN_STORAGE_KEY, JSON.stringify(names))
      } catch {
        // A session without storage still gets in-memory pin ordering.
      }
    }

    function conversationPickerRegion(sessionId) {
      const roots = [...document.querySelectorAll('[data-conversation-content]')]
      const root = roots.find(node => node.getAttribute('data-conversation-session') === String(sessionId)
        && node.getBoundingClientRect().height > 0)
        ?? roots.find(node => node.getBoundingClientRect().height > 0)
      if (root === undefined) return null
      // The home screen is a centered hero, not an active transcript with a
      // docked composer. Its composer seat sits near the middle of the pane,
      // so using it as the bottom edge would squeeze the list into the top
      // half. Leave the region unset there: the overlay then centers in the
      // whole application window, which is the home page's true center.
      if (root.getAttribute('data-content-phase') !== 'active') return null
      const rootRect = root.getBoundingClientRect()
      const scroller = root.querySelector('[data-conversation-scroll]')
      const seat = root.querySelector('[data-composer-seat]')
      const scrollerRect = scroller?.getBoundingClientRect()
      const seatRect = seat?.getBoundingClientRect()
      const top = Math.max(rootRect.top, scrollerRect?.top ?? rootRect.top)
      const bottom = seatRect !== undefined && seatRect.height > 0 ? seatRect.top : rootRect.bottom
      const height = bottom - top
      if (rootRect.width < 200 || height < 160) return null
      return { left: rootRect.left, top, width: rootRect.width, height }
    }

    const skillChipBridge = {
      insert: () => false,
      focus: () => {},
    }

    function SkillPickerOverlay({ t, sessionId, useDocumentPortal, inputActions }) {
      const picker = useSyncExternalStore(skillPickerStore.subscribe, skillPickerStore.getSnapshot, skillPickerStore.getSnapshot)
      const open = picker.open && picker.sessionId === sessionId
      const DocumentPortal = typeof useDocumentPortal === 'function' ? useDocumentPortal() : null
      const [skills, setSkills] = useState([])
      const [status, setStatus] = useState('idle')
      const [error, setError] = useState(null)
      const [query, setQuery] = useState('')
      const [pinned, setPinned] = useState(loadPinnedSkillNames)
      const [reloadToken, setReloadToken] = useState(0)
      const inputRef = useRef(null)
      const rootRef = useRef(null)
      const previousFocus = useRef(null)
      const [contentRegion, setContentRegion] = useState(null)

      useEffect(() => {
        if (!open) return
        previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
        setQuery('')
        setStatus('loading')
        setError(null)
        let active = true
        api('list').then((data) => {
          if (!active) return
          setSkills(Array.isArray(data.skills) ? data.skills : [])
          setStatus('ready')
        }).catch((caught) => {
          if (!active) return
          setError(messageOf(caught))
          setStatus('error')
        })
        return () => { active = false }
      }, [open, reloadToken])

      useEffect(() => {
        if (!open) return
        const frame = window.requestAnimationFrame(() => {
          inputRef.current?.focus({ preventScroll: true })
        })
        return () => window.cancelAnimationFrame(frame)
      }, [open])

      useLayoutEffect(() => {
        if (!open) return
        let disposed = false
        let frame = 0
        const sameRegion = (left, right) => left !== null && right !== null
          && left.left === right.left && left.top === right.top
          && left.width === right.width && left.height === right.height
        const measure = () => {
          if (disposed) return
          const next = conversationPickerRegion(sessionId)
          setContentRegion(previous => sameRegion(previous, next) ? previous : next)
        }
        measure()
        const observer = new ResizeObserver(() => {
          if (frame !== 0) return
          frame = window.requestAnimationFrame(() => {
            frame = 0
            measure()
          })
        })
        const roots = [...document.querySelectorAll('[data-conversation-content]')]
        const root = roots.find(node => node.getAttribute('data-conversation-session') === String(sessionId)
          && node.getBoundingClientRect().height > 0) ?? roots.find(node => node.getBoundingClientRect().height > 0)
        if (root !== undefined) {
          observer.observe(root)
          for (const selector of ['[data-conversation-scroll]', '[data-composer-seat]']) {
            const target = root.querySelector(selector)
            if (target !== null) observer.observe(target)
          }
        }
        window.addEventListener('resize', measure)
        return () => {
          disposed = true
          if (frame !== 0) window.cancelAnimationFrame(frame)
          observer.disconnect()
          window.removeEventListener('resize', measure)
        }
      }, [open, sessionId])

      useEffect(() => () => {
        const current = skillPickerStore.getSnapshot()
        if (current.open && current.sessionId === sessionId) skillPickerStore.close()
      }, [sessionId])

      const dismiss = useCallback(() => {
        skillPickerStore.close()
        const previous = previousFocus.current
        if (previous !== null && document.contains(previous) && typeof previous.focus === 'function') {
          previous.focus({ preventScroll: true })
        }
      }, [])

      const togglePin = useCallback((name) => {
        setPinned((current) => {
          const next = current.includes(name)
            ? current.filter(item => item !== name)
            : [name, ...current]
          savePinnedSkillNames(next)
          return next
        })
      }, [])

      const chooseSkill = useCallback((skill) => {
        if (typeof skill?.name !== 'string' || skill.name === '') return
        let applied = skillChipBridge.insert(sessionId, skill.name)
        if (!applied && inputActions !== undefined) {
          applied = inputActions.insertText(`/${skill.name} `, inputActions.captureInsertion())
        }
        if (!applied) return
        skillPickerStore.close()
        window.requestAnimationFrame(() => { skillChipBridge.focus(sessionId) })
      }, [sessionId, inputActions])

      // Keep the plugin stylesheet mounted while the picker is closed too:
      // the selected skill's blue chip lives in the composer after the picker
      // disappears.
      if (!open) return h('style', null, CSS)
      const available = skills.filter(skill => typeof skill?.name === 'string' && skill.name !== '')
      const needle = query.trim().toLowerCase()
      const matches = needle === ''
        ? available
        : available.filter(skill => skill.name.toLowerCase().includes(needle))
      const pinOrder = new Map(pinned.map((name, index) => [name, index]))
      const visible = [...matches].sort((left, right) => {
        const leftPin = pinOrder.has(left.name) ? pinOrder.get(left.name) : Number.POSITIVE_INFINITY
        const rightPin = pinOrder.has(right.name) ? pinOrder.get(right.name) : Number.POSITIVE_INFINITY
        if (leftPin !== rightPin) return leftPin - rightPin
        return SKILL_NAME_COLLATOR.compare(left.name, right.name)
      })

      let body
      if (status === 'loading') {
        body = h('div', { className: 'dsm-detailState', role: 'status' },
          h('span', { className: 'dsm-spinner', 'aria-hidden': true }),
          h('span', null, t('loading')))
      } else if (status === 'error') {
        body = h('div', { className: 'dsm-detailState', role: 'alert' },
          h('p', { className: 'dsm-errorText' }, t('loadFailed', { message: error })),
          h('button', {
            type: 'button', className: 'dsm-btn dsm-btnOutline',
            onClick: () => { setReloadToken(value => value + 1) },
          }, t('retry')))
      } else if (visible.length === 0) {
        body = h('div', { className: 'dsm-detailState' }, t(available.length === 0 ? 'skillPickerEmpty' : 'skillPickerNoResults'))
      } else {
        body = h('ul', { className: 'dsm-skillPickerList', 'aria-label': t('skillListLabel') },
          visible.map((skill) => {
            const isPinned = pinOrder.has(skill.name)
            const pinLabel = t(isPinned ? 'unpinSkill' : 'pinSkill', { name: skill.name })
            return h('li', { key: skill.name, className: 'dsm-skillPickerRow', 'data-skill': skill.name },
              h('button', {
                type: 'button', className: 'dsm-skillPickerMain',
                'aria-label': t('chooseSkillLabel', { name: skill.name }),
                onClick: () => { chooseSkill(skill) },
              },
                h('span', { className: 'dsm-skillPickerIcon' }, h(BookIcon, { size: 22 })),
                h('div', { className: 'dsm-skillPickerText' },
                  h('span', { className: 'dsm-skillPickerName', title: skill.name }, skill.name),
                  skill.description
                    ? h('p', { className: 'dsm-skillPickerDesc', title: skill.description }, skill.description)
                    : null)),
              h('button', {
                type: 'button', className: 'dsm-skillPin',
                'aria-pressed': isPinned ? 'true' : 'false',
                'aria-label': pinLabel, title: pinLabel,
                onClick: () => { togglePin(skill.name) },
              }, h(PinIcon, { size: 18, pressed: isPinned })))
          }))
      }

      const panel = h('div', {
        ref: rootRef, className: 'dsm-skillPicker', role: 'dialog', 'aria-modal': 'true',
        'aria-label': t('skillPickerLabel'), 'data-dsm-skill-picker': '',
        onKeyDown: (event) => {
          if (event.key !== 'Escape') return
          event.preventDefault()
          event.stopPropagation()
          dismiss()
        },
      },
      h('div', { className: 'dsm-skillPickerSearch' },
        h('span', { className: 'dsm-skillPickerSearchIcon' }, h(SearchIcon, { size: 18 })),
        h('input', {
          ref: inputRef, className: 'dsm-skillPickerInput', type: 'search', value: query,
          placeholder: t('skillSearchPlaceholder'), 'aria-label': t('skillSearchLabel'),
          autoComplete: 'off', spellCheck: false,
          onChange: (event) => { setQuery(event.target.value) },
        })),
      body)

      const regionStyle = contentRegion === null
        ? undefined
        : {
          left: `${contentRegion.left}px`, top: `${contentRegion.top}px`,
          width: `${contentRegion.width}px`, height: `${contentRegion.height}px`,
          right: 'auto', bottom: 'auto',
        }
      const layer = h(React.Fragment, null,
        h('style', null, CSS),
        h('div', {
          className: 'dsm-overlay dsm-skillPickerOverlay',
          'data-dsm-skill-picker-backdrop': '',
          onClick: (event) => {
            const root = rootRef.current
            if (root !== null && root.contains(event.target)) return
            dismiss()
          },
        },
        h('div', { className: 'dsm-mask', 'aria-hidden': true }),
        h('div', { className: 'dsm-skillPickerRegion', style: regionStyle, 'data-dsm-skill-picker-region': '' },
          panel)))
      return DocumentPortal === null ? layer : h(DocumentPortal, null, layer)
    }

    function SkeletonRows() {
      return h('ul', { className: 'dsm-list', 'aria-hidden': 'true' },
        [0, 1, 2].map(index => h('li', { key: index, className: 'dsm-row dsm-skeletonRow' },
          h('span', { className: 'dsm-skeletonIcon' }),
          h('span', { className: 'dsm-skeletonMain' },
            h('span', { className: 'dsm-skeletonLine dsm-skeletonLineShort' }),
            h('span', { className: 'dsm-skeletonLine dsm-skeletonLineLong' })))))
    }

    function SkillsPage(props) {
      const { t } = props
      const [state, setState] = useState({ status: 'loading', skills: [], error: null })
      const [notice, setNotice] = useState(null)
      const [addOpen, setAddOpen] = useState(false)
      const [deleteTarget, setDeleteTarget] = useState(null)
      const [deleteMode, setDeleteMode] = useState('delete')
      const [detailName, setDetailName] = useState(null)
      const [busyNames, setBusyNames] = useState(() => new Set())
      const [focusRequest, setFocusRequest] = useState(null)
      const [emptyHeight, setEmptyHeight] = useState(null)
      const addButtonRef = useRef(null)
      const sectionRef = useRef(null)
      const mountedRef = useRef(true)

      useEffect(() => {
        mountedRef.current = true
        return () => { mountedRef.current = false }
      }, [])

      const load = useCallback(async () => {
        setState((current) => ({ ...current, status: current.skills.length > 0 ? 'refreshing' : 'loading', error: null }))
        try {
          const data = await api('list')
          if (!mountedRef.current) return
          setState({ status: 'ready', skills: data.skills, error: null })
        } catch (caught) {
          if (!mountedRef.current) return
          setState({ status: 'error', skills: [], error: messageOf(caught) })
        }
      }, [])

      useEffect(() => { void load() }, [load])

      useEffect(() => {
        if (!notice) return
        const timer = setTimeout(() => { setNotice(null) }, notice.kind === 'error' ? 8000 : 5000)
        return () => clearTimeout(timer)
      }, [notice])

      useEffect(() => {
        if (state.status !== 'ready' || state.skills.length !== 0) {
          setEmptyHeight(null)
          return
        }
        const findScroller = () => {
          let node = sectionRef.current?.parentElement ?? null
          while (node) {
            const style = window.getComputedStyle(node)
            if (node.clientHeight > 0 && /(auto|scroll)/.test(style.overflowY)) return node
            node = node.parentElement
          }
          return null
        }
        let scroller = findScroller()
        const measure = () => {
          const empty = sectionRef.current?.querySelector('.dsm-empty')
          if (!empty) return
          if (scroller !== null && !scroller.isConnected) scroller = findScroller()
          const top = empty.getBoundingClientRect().top
          const bottom = scroller === null
            ? window.innerHeight - 48
            : scroller.getBoundingClientRect().bottom - (Number.parseFloat(window.getComputedStyle(scroller).paddingBottom) || 0)
          const available = Math.floor(bottom - top)
          if (available > 0) setEmptyHeight((current) => current === available ? current : available)
        }
        measure()
        const frame = window.requestAnimationFrame(measure)
        const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
        observer?.observe(document.documentElement)
        if (scroller !== null) observer?.observe(scroller)
        window.addEventListener('resize', measure)
        return () => {
          window.cancelAnimationFrame(frame)
          observer?.disconnect()
          window.removeEventListener('resize', measure)
        }
      }, [state.status, state.skills.length])

      useEffect(() => {
        if (focusRequest === null) return
        const timer = setTimeout(() => {
          let target = null
          if (focusRequest.kind === 'skill' && focusRequest.name) {
            const rows = sectionRef.current?.querySelectorAll('[data-skill]') ?? []
            for (const row of rows) {
              if (row.getAttribute('data-skill') === focusRequest.name) {
                target = row.querySelector('[data-dsm-action="switch"]')
                break
              }
            }
          }
          if (!target) target = addButtonRef.current
          if (target && typeof target.focus === 'function') {
            target.focus({ preventScroll: true })
            target.scrollIntoView?.({ block: 'nearest' })
          }
          setFocusRequest(null)
        }, 0)
        return () => clearTimeout(timer)
      }, [focusRequest, state.skills])

      const setBusy = useCallback((name, busy) => {
        setBusyNames((current) => {
          const next = new Set(current)
          if (busy) next.add(name)
          else next.delete(name)
          return next
        })
      }, [])

      const openAdd = useCallback(() => {
        setNotice(null)
        setAddOpen(true)
      }, [])

      const handleImported = useCallback((result) => {
        setState({ status: 'ready', skills: result.skills, error: null })
        setAddOpen(false)
        const added = Array.isArray(result.added) ? result.added : []
        const rejected = Array.isArray(result.rejected) ? result.rejected : []
        setFocusRequest(added.length > 0 ? { kind: 'skill', name: added[0].name } : { kind: 'add' })
        const names = added.map(item => item.name).join('、')
        if (rejected.length > 0) {
          setNotice({ kind: 'error', text: t('addedPartial', { names, reasons: rejected.map(item => item.message).join('；') }) })
        } else {
          setNotice({ kind: 'success', text: t('addedNotice', { names }) })
        }
      }, [t])

      const handleToggle = useCallback(async (skill) => {
        if (busyNames.has(skill.name)) return
        setBusy(skill.name, true)
        setNotice(null)
        try {
          const result = await api('toggle', { name: skill.name, enabled: !skill.enabled })
          if (!mountedRef.current) return
          setState({ status: 'ready', skills: result.skills, error: null })
          if (skill.enabled) {
            setNotice({ kind: 'success', text: t('disabledNotice', { name: skill.name }) })
          } else {
            setNotice({
              kind: 'success',
              text: skill.invocation.modelInvocable
                ? t('enabledNotice', { name: skill.name })
                : t('enabledNoticeManual', { name: skill.name }),
            })
          }
        } catch (caught) {
          if (mountedRef.current) setNotice({ kind: 'error', text: t('toggleFailed', { message: messageOf(caught) }) })
        } finally {
          if (mountedRef.current) setBusy(skill.name, false)
        }
      }, [busyNames, setBusy, t])

      const handleDeleted = useCallback((result, name) => {
        const oldIndex = state.skills.findIndex(item => item.name === name)
        const remaining = result.skills
        const next = remaining[Math.max(0, Math.min(oldIndex < 0 ? 0 : oldIndex, remaining.length - 1))]
        setState({ status: 'ready', skills: result.skills, error: null })
        setDeleteTarget(null)
        setDeleteMode('delete')
        setDetailName(null)
        setFocusRequest(next === undefined ? { kind: 'add' } : { kind: 'skill', name: next.name })
        setNotice({ kind: 'success', text: t('deletedNotice', { name }) })
      }, [state.skills, t])

      const handleDeleteClose = useCallback(() => {
        setDeleteTarget(null)
        setDeleteMode('delete')
      }, [])
      const handleDeleteError = useCallback((message) => { setNotice({ kind: 'error', text: message }) }, [])
      const openDetail = useCallback((skill) => {
        setNotice(null)
        setDetailName(skill.name)
      }, [])
      const closeDetail = useCallback(() => { setDetailName(null) }, [])
      const uninstallFromDetail = useCallback((skill) => {
        setDetailName(null)
        setDeleteMode('uninstall')
        setDeleteTarget(skill)
      }, [])

      const loading = state.status === 'loading'
      const refreshing = state.status === 'refreshing'
      const skills = state.skills
      const detailSkill = detailName === null ? null : skills.find(item => item.name === detailName) ?? null

      let content
      if (loading) {
        content = h(React.Fragment, null,
          h('span', { className: 'dsm-srOnly', role: 'status' }, t('loading')),
          h(SkeletonRows))
      } else if (state.status === 'error') {
        content = h('div', { className: 'dsm-errorState', role: 'alert' },
          h('span', null, t('loadFailed', { message: state.error })),
          h('button', { type: 'button', className: 'dsm-btn dsm-btnOutline', onClick: () => { void load() } }, t('retry')))
      } else if (skills.length === 0) {
        content = h('div', {
          className: 'dsm-empty',
          'data-dsm-empty': '',
          style: emptyHeight === null ? undefined : { minHeight: `${emptyHeight}px` },
        },
          h('span', { className: 'dsm-emptyIcon' }, h(SkillGlyph, { size: 36 })),
          h('h4', { className: 'dsm-emptyTitle' }, t('emptyTitle')),
          h('p', { className: 'dsm-emptyBody' }, t('emptyBody')),
          h('button', { type: 'button', className: 'dsm-btn dsm-btnPrimary dsm-addSkillBtn', onClick: openAdd }, h(PlusIcon), t('add')))
      } else {
        content = h('ul', { className: 'dsm-list', 'aria-label': t('installedList'), 'aria-busy': refreshing ? 'true' : 'false' },
          skills.map((skill) => {
            const busy = busyNames.has(skill.name)
            return h('li', { key: skill.name, className: 'dsm-row', 'data-enabled': skill.enabled ? 'true' : 'false', 'data-skill': skill.name },
              h('button', {
                type: 'button',
                className: 'dsm-rowOpen',
                'aria-label': t('viewSkillLabel', { name: skill.name }),
                'aria-haspopup': 'dialog',
                'data-dsm-action': 'detail',
                onClick: () => { openDetail(skill) },
              },
                h('span', { className: 'dsm-skillIcon' }, h(SkillGlyph, { size: 30 })),
                h('div', { className: 'dsm-rowMain' },
                  h('div', { className: 'dsm-nameRow' },
                    h('span', { className: 'dsm-name' }, skill.name),
                    !skill.invocation.modelInvocable
                      ? h('span', { className: 'dsm-badge', title: t('manualOnlyHint') }, t('manualOnly'))
                      : null),
                  h('p', { className: 'dsm-desc', title: skill.description }, skill.description))),
              h('div', { className: 'dsm-rowActions' },
                h('button', {
                  type: 'button',
                  className: 'dsm-iconBtn dsm-dangerBtn',
                  disabled: busy,
                  'aria-label': t('deleteLabel', { name: skill.name }),
                  title: t('deleteLabel', { name: skill.name }),
                  'data-dsm-action': 'delete',
                  onClick: () => { setDeleteMode('delete'); setDeleteTarget(skill) },
                }, h(TrashIcon)),
                h(Switch, {
                  checked: skill.enabled,
                  disabled: busy,
                  busy,
                  label: skill.enabled ? t('switchOnLabel', { name: skill.name }) : t('switchOffLabel', { name: skill.name }),
                  title: skill.enabled ? t('switchOnLabel', { name: skill.name }) : t('switchOffLabel', { name: skill.name }),
                  onChange: () => { void handleToggle(skill) },
                })))
          }))
      }

      return h('section', {
        ref: sectionRef, className: 'dsm-section', 'data-dsh-skill-manager': '',
        'aria-busy': loading || refreshing ? 'true' : 'false',
      },
        h('style', null, CSS),
        h('div', { className: 'dsm-headingRow' },
          h('h3', { className: 'dsm-heading' }, t('heading')),
          h('div', { className: 'dsm-headActions' },
            h('button', {
              ref: addButtonRef, type: 'button', className: 'dsm-btn dsm-btnPrimary dsm-addSkillBtn', onClick: openAdd, 'data-dsh-add-skill': '',
            }, h('span', { className: 'dsm-plus' }, h(PlusIcon, { size: 13 })), t('add')))),
        notice
          ? h('div', { className: 'dsm-toastLayer' },
            h(Notice, { notice, onDismiss: () => { setNotice(null) }, t }))
          : null,
        content,
        addOpen
          ? h(AddSkillDialog, { t, onClose: () => { setAddOpen(false) }, onImported: handleImported })
          : null,
        detailSkill !== null
          ? h(SkillDetailDialog, {
            key: detailSkill.name, t, skill: detailSkill, busy: busyNames.has(detailSkill.name),
            onClose: closeDetail, onToggle: handleToggle, onUninstall: uninstallFromDetail,
          })
          : null,
        deleteTarget !== null
          ? h(DeleteSkillDialog, {
            t, skill: deleteTarget, mode: deleteMode,
            onClose: handleDeleteClose, onDeleted: handleDeleted, onError: handleDeleteError,
          })
          : null)
    }

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'dsh-skill-manager: dictionaries')
      const t = ctx.locale.bind(NS)
      ctx.slots.inject('plugins.tab', () => ctx.slots.register({
        name: 'plugins.tab',
        id: 'skills',
        order: 20,
        label: () => t('tab'),
        locale: NS,
      }, SkillsPage))

      ctx.slots.inject('conversation.input.overlay', () => ctx.slots.register({
        name: 'conversation.input.overlay',
        id: 'skill-picker',
        order: 2,
        locale: NS,
        inject: (sessionId) => ({ sessionId }),
      }, SkillPickerOverlay))

      // The plus menu's Add section in ui-commands is a closed list. Register
      // our client command normally, then place its empty-query candidate
      // directly after File and before the remaining Add rows. Typed search
      // keeps ui-commands' normal cross-source ranking.
        ctx.inject(['commandUi'], (scope) => {
        const commandUi = scope.get('commandUi') ?? scope.commandUi
        if (commandUi === undefined || typeof commandUi.register !== 'function') return
        scope.effect(() => {
          let unregister
          try {
            unregister = commandUi.register({
              name: 'skill',
              label: () => t('composerSkillLabel'),
              icon: SkillMenuIcon,
              available: () => true,
              ui: { kind: 'action', run: (session) => { skillPickerStore.show(session.sessionId) } },
            })
          } catch (error) {
            console.warn('[dsh-skill-manager] composer skill entry registration failed:', error)
            return () => {}
          }

          const hadOwnCandidates = Object.prototype.hasOwnProperty.call(commandUi, 'candidates')
          const originalCandidates = commandUi.candidates
          let candidateWrapper = null
          if (typeof originalCandidates === 'function') {
            candidateWrapper = async function candidatesWithSkillAddRow(session, request) {
              const rows = await originalCandidates.call(this, session, request)
              if (!Array.isArray(rows) || request?.query !== '') return rows
              const mineIndex = rows.findIndex(row => row?.name === 'skill')
              if (mineIndex < 0) return rows
              const mine = rows[mineIndex]
              const addAnchor = rows.find(row => row?.name === 'file')
                ?? rows.find(row => row?.name === 'goal' || row?.name === 'plan' || row?.name === 'feedback')
              if (addAnchor?.section === undefined) return rows
              const remaining = rows.filter((_, index) => index !== mineIndex)
              const anchorIndex = remaining.indexOf(addAnchor)
              const insertAt = addAnchor.name === 'file' ? anchorIndex + 1 : Math.max(0, anchorIndex)
              remaining.splice(insertAt, 0, { ...mine, section: addAnchor.section })
              return remaining
            }
            try {
              commandUi.candidates = candidateWrapper
            } catch (error) {
              candidateWrapper = null
              console.warn('[dsh-skill-manager] composer Add-section placement failed:', error)
            }
          }

          return () => {
            try { unregister?.() } catch {}
            if (candidateWrapper !== null && commandUi.candidates === candidateWrapper) {
              try {
                if (hadOwnCandidates) commandUi.candidates = originalCandidates
                else delete commandUi.candidates
              } catch {}
            }
          }
          }, 'dsh-skill-manager: composer skill entry')
        })

        const SKILL_CHIP_SOURCE = 'dsmSkill'
        ctx.inject(['inputTriggers'], (scope) => {
          const inputTriggers = scope.get('inputTriggers') ?? scope.inputTriggers
          if (inputTriggers === undefined || typeof inputTriggers.registerSource !== 'function') return
          scope.effect(() => inputTriggers.registerSource({
            trigger: '/',
            name: SKILL_CHIP_SOURCE,
            order: 1000,
            candidates: async () => [],
            onPick: () => undefined,
            codec: {
              clipboardText: (ref) => `/${ref}`,
              serialize: async (ref) => `/${ref}`,
            },
          }), 'dsh-skill-manager: skill chip reference codec')
        })

        ctx.inject(['conversation', 'sessions'], (scope) => {
          const conversation = scope.get('conversation') ?? scope.conversation
          const sessions = scope.get('sessions') ?? scope.sessions
          if (conversation?.input === undefined || sessions?.binding === undefined) return
          const inputFor = (sessionId) => {
            const binding = sessions.binding(sessionId)
            if (binding === undefined) return undefined
            return conversation.input.for(binding.ctx)
          }
          scope.effect(() => {
            skillChipBridge.insert = (sessionId, name) => {
              try {
                const input = inputFor(sessionId)
                if (input === undefined) return false
                return input.addReferences([{
                  source: SKILL_CHIP_SOURCE,
                  ref: name,
                  label: name,
                  clipboardText: `/${name}`,
                }])
              } catch (error) {
                console.warn('[dsh-skill-manager] skill chip insertion failed:', error)
                return false
              }
            }
            skillChipBridge.focus = (sessionId) => {
              try { inputFor(sessionId)?.focus() } catch {}
            }
            return () => {
              skillChipBridge.insert = () => false
              skillChipBridge.focus = () => {}
            }
          }, 'dsh-skill-manager: skill chip input bridge')
        })
      }

    return { inject: ['slots', 'locale'], apply }
  },
})
