# -*- coding: utf-8 -*-
"""生成简历用的二维码（指向 GitHub Pages 网址）

用法：
    python make_qr.py https://<用户名>.github.io/portfolio/

输出：
    assets/qr.png          —— 干净版（放进简历）
    assets/qr_preview.png  —— 预览版（带白边，方便肉眼确认可扫）
"""
import sys
import os
import qrcode
from qrcode.constants import ERROR_CORRECT_H

OUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'assets')

# 二维码颜色：深蓝（与简历主色一致），提高可读性
QR_DARK = (0x1F, 0x5C, 0xA8)
QR_LIGHT = (255, 255, 255)


def make(url, out_dir=OUT_DIR):
    os.makedirs(out_dir, exist_ok=True)

    qr = qrcode.QRCode(
        version=None,
        error_correction=ERROR_CORRECT_H,   # 高容错，打印偏小也能扫
        box_size=40,                        # 高分辨率，插入简历后仍清晰
        border=2,
    )
    qr.add_data(url)
    qr.make(fit=True)

    img = qr.make_image(fill_color=QR_DARK, back_color=QR_LIGHT).convert('RGB')

    clean = os.path.join(out_dir, 'qr.png')
    img.save(clean)

    # 预览版：加白边，模拟实际打印效果
    from PIL import Image
    pad = 48
    canvas = Image.new('RGB', (img.width + pad * 2, img.height + pad * 2), QR_LIGHT)
    canvas.paste(img, (pad, pad))
    preview = os.path.join(out_dir, 'qr_preview.png')
    canvas.save(preview)

    print('URL     :', url)
    print('data    :', qr.version, 'version,', len(url), 'chars')
    print('clean   :', clean, img.size)
    print('preview :', preview, canvas.size)
    return clean


if __name__ == '__main__':
    if len(sys.argv) < 2:
        print('用法: python make_qr.py <网址>')
        print('例如: python make_qr.py https://chenpengyu.github.io/portfolio/')
        sys.exit(1)
    make(sys.argv[1])
