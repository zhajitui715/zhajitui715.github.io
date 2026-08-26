#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成单文件分享版：把 CSS/JS/视频/封面全部内嵌到一个 HTML"""
import base64, pathlib

root = pathlib.Path(__file__).resolve().parent
index = (root / 'index.html').read_text(encoding='utf-8')
style = (root / 'assets/css/style.css').read_text(encoding='utf-8')
config = (root / 'assets/js/config.js').read_text(encoding='utf-8')
data = (root / 'assets/js/data.js').read_text(encoding='utf-8')
main = (root / 'assets/js/main.js').read_text(encoding='utf-8')

index = index.replace(
    '  <link rel="stylesheet" href="assets/css/style.css">',
    '  <style>\n' + style + '\n  </style>'
)
for src in ['assets/js/config.js', 'assets/js/data.js', 'assets/js/main.js']:
    index = index.replace('  <script src="%s"></script>' % src, '')

def to_uri(path, mime):
    raw = (root / path).read_bytes()
    return 'data:%s;base64,%s' % (mime, base64.b64encode(raw).decode('ascii'))

# 从 data.js 读取 video/cover 路径并替换为 data URI
import re
for vid, cover in re.findall(r"video: '([^']+)'.*?cover: '([^']+)'", data, re.S):
    data = data.replace("video: '%s'" % vid, 'video: "%s"' % to_uri(vid, 'video/mp4'))
    data = data.replace("cover: '%s'" % cover, 'cover: "%s"' % to_uri(cover, 'image/jpeg'))

scripts = config + '\n' + data + '\n' + main
index = index.replace('</body>', '<script>\n' + scripts + '\n</script>\n</body>')

selfcheck = """
<script>
window.addEventListener('error', function (e) {
  var t = e.target;
  if (t && t.tagName === 'VIDEO') { document.title = '视频加载失败：请换用 zip 版并用 Safari 打开'; }
}, true);
</script>
"""
index = index.replace('</body>', selfcheck + '</body>')

out = root / '作品集网站-分享版.html'
out.write_text(index, encoding='utf-8')
print('written:', out.name, '%.1f MB' % (out.stat().st_size / 1048576))
