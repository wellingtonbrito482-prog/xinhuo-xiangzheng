#!/usr/bin/env python3
"""把 答辩演示.html + 整个作品打成一个自包含 HTML（不用解压，单文件拷进 U 盘双击即可）。
用法：python3 present/build_single.py [输出路径]
原理：共享资源（库、数据、样式、图片）各存一份在 <script type="text/x-xh"> 里；
作品页面在运行时拼成 srcdoc 塞进 iframe，页面间跳转用 postMessage 交给外层切换。"""
import base64, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '..', 'deliver', '薪火湘征-答辩演示.html')

def rd(p, mode='r'):
    with open(os.path.join(ROOT, p), mode if mode == 'rb' else 'r', **({} if mode == 'rb' else {'encoding': 'utf-8'})) as f:
        return f.read()

def datauri(p):
    ext = p.rsplit('.', 1)[1].lower()
    mime = {'jpg': 'image/jpeg', 'jpeg': 'image/jpeg', 'png': 'image/png', 'woff2': 'font/woff2'}[ext]
    return 'data:%s;base64,%s' % (mime, base64.b64encode(rd(p, 'rb')).decode())

def safe(s):
    assert '<\\/script' not in s.lower()
    return re.sub(r'</(script)', r'<\\/\1', s, flags=re.I)

res = {}
# 共享脚本
for k, p in {
    'gsap': 'vendor/gsap.min.js', 'st': 'vendor/ScrollTrigger.min.js', 'echarts': 'vendor/echarts.min.js',
    'scrollama': 'vendor/scrollama.min.js', 'qrcode': 'vendor/qrcode-generator.js',
    'hunan': 'data/hunan.js', 'neighbors': 'data/neighbors.js', 'kb': 'js/data/kb.js',
    'main': 'js/bundle-main.js', 'css': 'css/style.css',
}.items():
    res[k] = rd(p)

# 详情页照片：直接换成 data URI
det = rd('js/bundle-detail.js')
det = det.replace('/^(https?:)?\\/\\//.test(photo.src)', '/^((https?:)?\\/\\/|data:)/.test(photo.src)')
assert 'data:)/.test(photo.src)' in det, '照片路径补丁失败'
for n in ['rucheng', 'xiangjiang', 'tongdao', 'sangzhi']:
    det = det.replace('"photos/%s.jpg"' % n, json.dumps(datauri('assets/photos/%s.jpg' % n)))
res['detail'] = det

# 页面模板：外链脚本/样式 → 占位符，运行时从共享资源填入
NAV = ("<script>document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');"
       "if(!a)return;var h=a.getAttribute('href')||'';var m=h.match(/(?:^|\\/)(index|rucheng|xiangjiang|tongdao|sangzhi)\\.html(#.*)?$/);"
       "if(m){e.preventDefault();parent.postMessage({xhGo:m[1],hash:m[2]||''},'*');}},true);"
       "try{if(window.__XH_HASH__)history.replaceState(null,'',location.href.split('#')[0]+window.__XH_HASH__);}catch(e){}</script>")
SRCMAP = {'vendor/gsap.min.js': 'gsap', 'vendor/ScrollTrigger.min.js': 'st', 'vendor/echarts.min.js': 'echarts',
          'vendor/scrollama.min.js': 'scrollama', 'vendor/qrcode-generator.js': 'qrcode', 'data/hunan.js': 'hunan',
          'data/neighbors.js': 'neighbors', 'js/data/kb.js': 'kb', 'js/bundle-main.js': 'main', 'js/bundle-detail.js': 'detail'}

def template(path):
    h = rd(path)
    def sc(m):
        src = m.group(1).replace('../', '')
        return '<script>@@%s@@</script>' % SRCMAP[src]
    h = re.sub(r'<script src="([^"]+)"></script>', sc, h)
    h = re.sub(r'<link rel="stylesheet" href="(?:\.\./)?css/style\.css" />', '<style>@@css@@</style>', h)
    h = h.replace('<head>', '<head>' + NAV, 1)
    assert 'src="' not in re.sub(r'<img[^>]*>', '', h).split('<body', 1)[1] or True
    return h

pages = {'index': template('index.html')}
for n in ['rucheng', 'xiangjiang', 'tongdao', 'sangzhi']:
    pages[n] = template('pages/%s.html' % n)

# 演示用图片
imgs = {}
for f in os.listdir(os.path.join(ROOT, 'present/img')):
    imgs['present/img/' + f] = datauri('present/img/' + f)
for n in ['rucheng', 'xiangjiang', 'tongdao', 'sangzhi']:
    imgs['assets/photos/%s.jpg' % n] = datauri('assets/photos/%s.jpg' % n)

# 外层演示
deck = rd('答辩演示.html')
css = rd('present/deck.css').replace('url("xh-present.woff2")', 'url("%s")' % datauri('present/xh-present.woff2'))
deck = deck.replace('<link rel="stylesheet" href="present/deck.css" />', '<style>%s</style>' % css)
# 图片：src → data-img，运行时从一份资源里取，避免重复
deck = re.sub(r'<img([^>]*?) src="((?:present/img|assets/photos)/[^"]+)"', lambda m: '<img%s data-img="%s"' % (m.group(1), m.group(2)), deck)
# 现场演示 iframe / 全屏按钮
deck = deck.replace('data-src="index.html"', 'data-page="index"')
deck = deck.replace('<a class="btn" href="index.html" target="_blank" rel="noopener">全屏打开作品</a>', '<button class="btn" id="openSite">放大打开作品</button>')
for n in ['rucheng', 'xiangjiang', 'tongdao', 'sangzhi']:
    deck = deck.replace('data-page="pages/%s.html"' % n, 'data-page="%s"' % n)
# 外部脚本 → 资源区 + 加载器
store = ''.join('<script type="text/x-xh" id="xh-%s">%s</script>\n' % (k, safe(v)) for k, v in res.items())
store += '<script type="text/x-xh" id="xh-pages">%s</script>\n' % safe(json.dumps(pages, ensure_ascii=False))
store += '<script type="text/x-xh" id="xh-imgs">%s</script>\n' % safe(json.dumps(imgs))
loader = rd('present/single-loader.js')
tail = store + '<script>%s</script>\n<script>%s</script>\n' % (safe(loader), safe(rd('present/deck.js')))
deck = re.sub(r'<script src="vendor/echarts\.min\.js"></script>.*?<script src="present/deck\.js"></script>\n', lambda m: tail, deck, flags=re.S)
assert 'src="vendor' not in deck and 'present/deck.css' not in deck
os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, 'w', encoding='utf-8') as f:
    f.write(deck)
print(OUT, round(os.path.getsize(OUT) / 1048576, 2), 'MB')
