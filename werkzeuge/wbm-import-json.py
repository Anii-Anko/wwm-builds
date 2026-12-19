import json
o=json.load(open('./out.json'))
SRC='https://greydust.github.io/where-builds-meet/'
TAGS={'Stonesplit - Might':['PvE','Tank'],'Silkbind - Deluge':['PvE','Heal']}
def roll(a):
    g=lambda s:next((x.get('att',{}).get('n','') for x in a if x['s']==s),'')
    return {"waffe":g('lw').replace(' - ',' '),"ruestung":g('helmet').replace(' - ',' ')}
stmts=[]
for x in o:
    ms=[{"alt":"","name":n,"prio":"must"} for n in x['ms'][:8]]+[{"alt":"","name":"","prio":"must"} for _ in range(8-min(8,len(x['ms'])))]
    txt=f"#Rotation\nAutomatisch übersetzt aus „{x['rot']}“ (Where Builds Meet). {{quick_swap}} = Mausrad; wo die Seite ohne Scroll die Waffe wechselt, steht ein zusätzlicher {{quick_swap}}. Bitte im Spiel gegenprüfen."
    d={"waffen":x['ws'],"iw":[dict(i,prio="must") for i in x['iw']],"ms":ms,"sets":x['sets'],
       "stats":{"liste":[],"nicht":[],"werte":[],"special":[]},"roll":roll(x['ausr']),"ausr":x['ausr'],
       "rot":[{"name":x['rot'],"lv":"a","s":[txt]+x['steps']}],
       "tipp":f"Beispiel aus dem Simulator Where Builds Meet: Build „{x['build']}“, Rotation „{x['rot']}“, Ausrüstung Stufe {x['tier']}.\n{SRC}\n\nAutomatisch übernommen (Inner Ways, Sets, Ausrüstung, Mystics, Rotation). Bow/Ring-Set laut Seite: {x['bow'] or '–'}.",
       "video":"","link":"","kb":None}
    js=json.dumps(d,ensure_ascii=False,separators=(",",":"))
    if x['path']=='Stonesplit - Might':
        stmts.append(f"update builds set daten=daten||jsonb_build_object('ausr',$j${json.dumps(x["ausr"],ensure_ascii=False,separators=(",",":"))}$j$::jsonb,'roll',$j${json.dumps(roll(x['ausr']))}$j$::jsonb,'stats',$j${json.dumps({'liste':[],'nicht':[],'werte':[],'special':[]})}$j$::jsonb), geaendert_am=now() where id='b13989e8-0c08-4d73-81fb-e0017383dbd3' returning id,titel;")
    else:
        t=f"{x['path'].split(' - ')[1]} – {x['build']} (Sim-Beispiel)"
        tags="array["+",".join(f"'{a}'" for a in TAGS.get(x['path'],['PvE']))+"]"
        stmts.append(f"insert into builds(owner,autor,titel,martial_path,tags,patch,quelle,entwurf,daten) values ('b11fa23a-e72a-4b33-a637-d18ef3ec0865','Anii',$t${t}$t$,'{x['path']}',{tags},'2.4','user',true,$j${js}$j$::jsonb) returning id,titel;")
open('./all.sql','w').write("\n".join(stmts))
print(len(stmts), sum(len(s) for s in stmts))
