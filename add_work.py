#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""添加作品核心脚本（由「添加作品.command」调用，也可命令行直接使用）

用法:
  python3 add_work.py --video /path/to/video.mp4 --title "作品标题" [--cover /path/cover.jpg]

自动完成: 复制视频 -> 生成封面 -> 读取时长/画幅 -> 更新 data.js
"""
import argparse
import pathlib
import re
import shutil
import struct
import subprocess
import sys
import tempfile
import time


def js_str(s):
    """把字符串转成可安全放进单引号 JS 字符串的形式"""
    return (s.replace('\\', '\\\\')
             .replace("'", "\\'")
             .replace('\n', '\\n')
             .replace('\r', '\\r'))


def get_duration_mp4(path):
    """解析 MP4 的 mvhd 盒子获取时长（秒）"""
    try:
        data = pathlib.Path(path).read_bytes()
    except OSError:
        return None
    pos = 0
    while pos + 8 <= len(data):
        size, typ = struct.unpack('>I4s', data[pos:pos + 8])
        hdr = 8
        if size == 1:
            size = struct.unpack('>Q', data[pos + 8:pos + 16])[0]
            hdr = 16
        elif size == 0:
            size = len(data) - pos
        if typ == b'moov':
            sub = data[pos + hdr:pos + size]
            spos = 0
            while spos + 8 <= len(sub):
                ssize, styp = struct.unpack('>I4s', sub[spos:spos + 8])
                shdr = 8
                if ssize == 1:
                    ssize = struct.unpack('>Q', sub[spos + 8:spos + 16])[0]
                    shdr = 16
                if styp == b'mvhd':
                    ver = sub[spos + shdr]
                    if ver == 1:
                        ts = struct.unpack('>I', sub[spos + shdr + 20:spos + shdr + 24])[0]
                        dur = struct.unpack('>Q', sub[spos + shdr + 24:spos + shdr + 32])[0]
                    else:
                        ts = struct.unpack('>I', sub[spos + shdr + 12:spos + shdr + 16])[0]
                        dur = struct.unpack('>I', sub[spos + shdr + 16:spos + shdr + 20])[0]
                    return dur / ts if ts else None
                spos += ssize
        pos += size
    return None


def fmt_duration(seconds):
    if not seconds:
        return ''
    m = int(seconds // 60)
    s = int(seconds % 60)
    return '%02d:%02d' % (m, s)


def image_size(path):
    """用 sips 读取图片宽高"""
    try:
        r = subprocess.run(['sips', '-g', 'pixelWidth', '-g', 'pixelHeight', str(path)],
                           capture_output=True, text=True, timeout=30)
        w = h = None
        for line in r.stdout.splitlines():
            mw = re.match(r'\s*pixelWidth:\s*(\d+)', line)
            mh = re.match(r'\s*pixelHeight:\s*(\d+)', line)
            if mw:
                w = int(mw.group(1))
            if mh:
                h = int(mh.group(1))
        return (w, h) if w and h else (None, None)
    except Exception:
        return (None, None)


def main():
    ap = argparse.ArgumentParser(description='添加作品到作品集')
    ap.add_argument('--video', required=True, help='视频文件路径')
    ap.add_argument('--title', required=True, help='作品标题')
    ap.add_argument('--cover', help='封面图路径（可选，默认自动从视频生成）')
    args = ap.parse_args()

    root = pathlib.Path(__file__).resolve().parent
    works_dir = root / 'works'

    video_path = pathlib.Path(args.video).expanduser()
    if not video_path.is_file():
        print('错误：找不到视频文件：%s' % video_path)
        sys.exit(1)

    # 1) 计算下一个作品编号 work-N
    nums = []
    for d in works_dir.iterdir():
        if d.is_dir():
            m = re.fullmatch(r'work-(\d+)', d.name)
            if m:
                nums.append(int(m.group(1)))
    n = (max(nums) + 1) if nums else 1
    wid = 'work-%d' % n
    target = works_dir / wid
    target.mkdir(parents=True, exist_ok=False)

    # 2) 复制视频
    shutil.copy2(video_path, target / 'video.mp4')
    print('✓ 已复制视频 -> works/%s/video.mp4' % wid)

    # 3) 生成封面
    cover_ok = False
    if args.cover and pathlib.Path(args.cover).expanduser().is_file():
        shutil.copy2(pathlib.Path(args.cover).expanduser(), target / 'cover.jpg')
        cover_ok = True
        print('✓ 已复制封面 -> works/%s/cover.jpg' % wid)
    else:
        try:
            with tempfile.TemporaryDirectory() as td:
                r = subprocess.run(['qlmanage', '-t', '-s', '1920', '-o', td, str(video_path)],
                                   capture_output=True, timeout=60)
                pngs = list(pathlib.Path(td).glob('*.png'))
                if pngs:
                    out = target / 'cover.jpg'
                    subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '85',
                                    str(pngs[0]), '--out', str(out)],
                                   capture_output=True, timeout=60)
                    cover_ok = out.exists()
        except Exception as e:
            print('警告：封面生成异常：%s' % e)
        if cover_ok:
            print('✓ 已自动生成封面 -> works/%s/cover.jpg' % wid)
        else:
            print('警告：封面生成失败，请稍后手动放置 works/%s/cover.jpg' % wid)

    # 4) 读取时长 / 画幅
    dur = get_duration_mp4(video_path)
    duration = fmt_duration(dur)
    ratio = ''
    wpx, hpx = image_size(target / 'cover.jpg') if cover_ok else (None, None)
    if wpx and hpx:
        ratio = '%.2f : 1' % (wpx / hpx)
    print('时长: %s  画幅: %s' % (duration or '未知', ratio or '未知'))

    # 5) 格式
    ext = video_path.suffix.lower().lstrip('.')
    fmt = {'mp4': 'MP4', 'mov': 'MOV', 'm4v': 'M4V', 'mkv': 'MKV'}.get(ext, (ext or 'MP4').upper())

    # 6) 更新 data.js
    data_path = root / 'assets/js/data.js'
    text = data_path.read_text(encoding='utf-8')
    m = re.search(r'\n\];\s*$', text)
    if not m:
        print('错误：无法在 data.js 中定位 WORKS 数组结尾，未做任何修改')
        sys.exit(1)
    head = text[:m.start()]
    tail = text[m.end():]
    year = str(time.localtime().tm_year)
    new_block = (
        ",\n"
        "  {\n"
        "    id: '" + wid + "',\n"
        "    title: '" + js_str(args.title) + "',\n"
        "    titleEn: '',\n"
        "    year: '" + year + "',\n"
        "    duration: '" + duration + "',\n"
        "    ratio: '" + ratio + "',\n"
        "    format: '" + fmt + "',\n"
        "    tags: [],\n"
        "    desc: '',\n"
        "    video: 'works/" + wid + "/video.mp4',\n"
        "    cover: 'works/" + wid + "/cover.jpg'\n"
        "  }\n"
    )
    data_path.write_text(head + new_block + '];' + tail, encoding='utf-8')
    print('✓ 已更新 assets/js/data.js（添加作品：%s）' % args.title)

    # 7) 校验 data.js 语法
    r = subprocess.run(['node', '--check', str(data_path)], capture_output=True, text=True)
    if r.returncode != 0:
        print('错误：data.js 语法检查未通过：%s' % r.stderr)
        sys.exit(1)
    print('✓ data.js 语法检查通过')

    print('完成！作品已添加：%s' % args.title)


if __name__ == '__main__':
    main()
