"""Build a Pages edition and a self-contained offline edition."""
from pathlib import Path
import base64,json
base=Path(__file__).resolve().parents[1]
src=base/'src'
page=(src/'page.html').read_text().replace('/*CSS*/',(src/'style.css').read_text())
app='\n'.join((src/(s+'.js')).read_text() for s in ['player','parts','piano','display','app'])
score=(base/'Bohemian-Rhapsody.json').read_text()
files={'mix':'Bohemian-Rhapsody.mp3','midi':'Bohemian-Rhapsody.mid'}
files.update({name:'audio/'+name+'.mp3' for name in json.loads(score)['events']})
def uri(name):
    data=base64.b64encode((base/name).read_bytes()).decode()
    return 'data:audio/'+('midi' if name.endswith('.mid') else 'mpeg')+';base64,'+data
for standalone in [False,True]:
    sources={key:uri(f) if standalone else f for key,f in files.items()}
    lib='<script>'+(src/'three.min.js').read_text()+'</script>' if standalone else '<script src="src/three.min.js"></script>'
    data='const score='+score+'\nconst sources='+json.dumps(sources)+'\n'
    path=base/('Astra-Bohemian-Rhapsody-3D.html' if standalone else 'index.html')
    path.write_text(page.replace('<!--LIBRARY-->',lib).replace('/*APP*/',app).replace('/*DATA*/',data))
    print(path, path.stat().st_size)
