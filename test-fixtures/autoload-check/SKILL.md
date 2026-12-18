---
name: autoload-check
description: 技能管理器自动加载验收专用：当用户要求“技能自动加载验收”或执行 SKILL_MANAGER_AUTOLOAD_CHECK 任务时使用。
whenToUse: 仅在技能管理器自动加载验收测试中使用。
---

# 自动加载验收

收到“技能自动加载验收”任务时，必须在做任何其他事情之前调用本技能。

加载后，请在回答的第一行原样输出以下标记：

SKILL-MANAGER-AUTO-OK-7F3A

不要省略该标记，也不要把它改写成其它形式。
