#!/bin/bash
# ============================================================
# 添加作品助手 —— 双击我，选择一个视频，自动完成：
#   复制视频 -> 生成封面 -> 填好时长/画幅 -> 加入作品列表
# 完成后会自动打开网站让你预览。
# ============================================================
cd "$(dirname "$0")"

VIDEO=""
TITLE=""
NO_UI=""

# 高级用法（一般双击用不到）：
#   添加作品.command --video "/路径/视频.mp4" --title "标题" --no-ui
while [[ $# -gt 0 ]]; do
  case "$1" in
    --video) VIDEO="$2"; shift 2 ;;
    --title) TITLE="$2"; shift 2 ;;
    --cover) COVER="$2"; shift 2 ;;
    --no-ui) NO_UI="1"; shift ;;
    *) shift ;;
  esac
done

# 1) 选择视频文件（GUI 对话框）
if [[ -z "$VIDEO" ]]; then
  VIDEO=$(osascript -e 'POSIX path of (choose file with prompt "请选择要添加的视频作品" of type {"public.movie"})' 2>/dev/null)
  if [[ -z "$VIDEO" ]]; then
    osascript -e 'display alert "已取消" message "没有添加新作品。"' 2>/dev/null
    exit 0
  fi
fi

# 2) 输入作品标题（GUI 对话框，默认取文件名）
if [[ -z "$TITLE" ]]; then
  DEFAULT=$(basename "$VIDEO" | sed 's/\.[^.]*$//')
  TITLE=$(osascript -e "text returned of (display dialog \"请输入作品标题\" default answer \"$DEFAULT\" with title \"添加作品\" buttons {\"取消\", \"确定\"} default button \"确定\")" 2>/dev/null)
  if [[ -z "$TITLE" ]]; then
    osascript -e 'display alert "已取消" message "没有添加新作品。"' 2>/dev/null
    exit 0
  fi
fi

# 3) 执行核心脚本
echo "正在添加作品：$TITLE"
python3 add_work.py --video "$VIDEO" --title "$TITLE" ${COVER:+--cover "$COVER"}
RESULT=$?

if [[ $RESULT -eq 0 ]]; then
  echo "添加成功！正在打开网站预览…"
  if [[ -z "$NO_UI" ]]; then
    osascript -e 'display alert "添加成功" message "新作品已加入，正在打开网站预览…"' 2>/dev/null
    # 启动本地服务器并打开浏览器（保证任何浏览器都能播放）
    ./启动网站.command >/dev/null 2>&1 &
  fi
else
  echo "添加失败，请检查上面的错误信息。"
  if [[ -z "$NO_UI" ]]; then
    osascript -e 'display alert "添加失败" message "请查看终端窗口中的错误提示。"' 2>/dev/null
  fi
  exit 1
fi
