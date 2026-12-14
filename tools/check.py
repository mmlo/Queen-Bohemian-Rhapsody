from pathlib import Path
from playwright.sync_api import sync_playwright
import sys
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required'])
    page=b.new_page(viewport={'width':1366,'height':865})
    page.set_default_timeout(20000)
    err=[]
    def log(e):
        if len(err)<3:print('error',str(e)[:190],e.stack[:280],flush=True)
        err.append(e)
    page.on('pageerror',log)
    page.on('console',lambda m:print(m.type,m.text[:170],flush=True) if m.type in ('warning','error') else None)
    def load(route):
        path=(root/route.request.url.split('astra.test/')[-1]).resolve()
        if root not in path.parents or not path.is_file():return route.abort()
        route.fulfill(path=path)
    if 'offline' in sys.argv:
        page.context.set_offline(True)
        page.set_content((root/'Astra-Bohemian-Rhapsody-3D.html').read_text())
    else:
        page.route('**/*',load)
        page.goto('https://astra.test/index.html')
    e=page.evaluate
    wait=page.wait_for_timeout
    def snap(name):
        wait(420)
        page.screenshot(path='/tmp/queen-'+name+'.jpg',quality=92,full_page=True)
        assert not err
    print('Loaded',e('[typeof renderScene,mode,voices.length,duration,player.title,document.documentElement.scrollWidth]'),flush=True)
    snap('intro')
    e('seek(3.15)');snap('choir');e('seek(2.08)')
    e("$('play').click()");page.wait_for_function('playing && !waiting && pos()>2.25')
    print('Play',e('[playing,pos(),ctx.state,original.readyState]'),flush=True)
    e("$('play').click();seek(168.35);choose(tracks[2])")
    snap('solo')
    e("$('cam').click()")
    snap('frets')
    e("tracks[2].s.click();$('play').click()");page.wait_for_function('playing && !waiting && pos()>168.55')
    print('Stems',e('[mode,playing,pos(),waiting,tracks.map(m=>[m.audio?.currentTime,m.bus.gain.value,m.audio?.readyState])]'),flush=True)
    assert e('Math.max(...tracks.map(m=>Math.abs(m.audio.currentTime-pos())))<.09 && tracks[2].bus.gain.value>.9')
    e("pause();$('clear').click();setMode('synth');go()");wait(900)
    print('Synth',e('[mode,playing,pos(),scheduled.size]'),flush=True)
    e("pause();follow(true);seek(53.5)")
    snap('bass')
    e('seek(186.24)')
    snap('piano')
    e('seek(85.46)')
    snap('drums')
    e("choose(tracks[5]);seek(290)")
    snap('deck')
    e("follow(true);seek(349.6)")
    snap('gong')
    e("seek(203);$('map').click()")
    snap('map')
    e("$('map').click();seek(3.15);setMode('original')")
    page.set_viewport_size({'width':390,'height':844})
    snap('mobile')
    print(e('[document.documentElement.scrollWidth,document.documentElement.scrollHeight,mode,pos()]'),flush=True)
    e("seek(170.2);$('frameView').click();$('angle').click();$('zoomIn').click()")
    snap('wire')
    e("setMode('synth');setLoop(5,5.5);seek(5.4);go()")
    wait(840)
    print('loop',e('[pos(),loopA,loopB]'),flush=True)
    assert not err
    b.close()
