#!/bin/bash
# ============================================================
# 更新网站 —— 双击我，自动把本地改动推送到线上
# 适合在「添加作品」之后使用：双击 → 等几秒 → 完成
# 线上地址：https://zhajitui715.github.io/
# ============================================================
cd "$(dirname "$0")"

NO_UI=""
[[ "$1" == "--no-ui" ]] && NO_UI="1"

URL="https://zhajitui715.github.io/"

# 1) 提交本地改动（没有改动也不报错）
if git status --porcelain | grep -q .; then
  echo "发现改动，正在提交…"
  git add -A
  git commit -m "更新作品集网站 $(date '+%Y-%m-%d %H:%M')" -q
else
  echo "没有本地改动，直接检查线上状态…"
fi

# 2) 推送到 GitHub
echo "正在推送到 GitHub，请稍候…"
if git push -q 2>push_err.log; then
  rm -f push_err.log
  echo "推送成功！"
  if [[ -z "$NO_UI" ]]; then
    osascript -e "display alert \"更新成功\" message \"网站已更新，约 1 分钟后线上生效。\\n${URL}\""
    open "$URL"
  fi
else
  echo "推送失败，错误信息："
  cat push_err.log 2>/dev/null
  rm -f push_err.log
  if [[ -z "$NO_UI" ]]; then
    osascript -e 'display alert "更新失败" message "请检查网络连接，或把终端窗口里的错误信息发给我。"'
  fi
  exit 1
fi
