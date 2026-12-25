# -*- coding: utf-8 -*-
"""解压 MLT 数据集 zip（修正 CP932 文件名），供 build-aa-lib2.cjs 使用。
用法: python tools/extract-aa-dataset.py [zip目录] [输出目录]
"""
import os, sys, zipfile

src_dir = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'aa-dataset')
out_dir = sys.argv[2] if len(sys.argv) > 2 else os.path.join(src_dir, 'raw')

def fix_name(info):
    raw = info.filename
    try:
        name = raw.encode('cp437').decode('cp932')
    except Exception:
        name = raw
    bad = '<>:"|?*'
    out = []
    for ch in name:
        if ord(ch) < 32 or ch in bad:
            out.append('_')
        else:
            out.append(ch)
    name = ''.join(out)
    if name.endswith('.mlt'):
        name = name[:-4] + '.mlt'
    return name

os.makedirs(out_dir, exist_ok=True)
zips = sorted(f for f in os.listdir(src_dir) if f.lower().endswith('.zip'))
if not zips:
    print('未找到 zip，先运行: node tools/fetch-aa-dataset.cjs')
    sys.exit(1)

for z in zips:
    zp = os.path.join(src_dir, z)
    part = os.path.splitext(z)[0]
    print('解压', z)
    with zipfile.ZipFile(zp) as zf:
        for info in zf.infolist():
            if info.is_dir():
                continue
            name = fix_name(info)
            dest = os.path.join(out_dir, part, name)
            dest = os.path.abspath(dest)
            if not dest.startswith(os.path.abspath(out_dir)):
                continue
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            try:
                with zf.open(info) as src, open(dest, 'wb') as dst:
                    dst.write(src.read())
            except OSError as e:
                print('  跳过', name, e)
    print('完成', z)
print('全部完成，下一步: node tools/build-aa-lib2.cjs aa-dataset/raw aa-lib')
