import json,glob,re,sys,collections
import os
GD=os.environ.get('WBM','where-builds-meet/'); WEB=os.environ.get('WEB','web/')
E=json.load(open(GD+'public/locales/en.json'))
sj=open(WEB+'js/spieldaten.js').read()
G=json.loads(re.search(r'const G=(\{.*?\});\n',sj,re.S).group(1))
STATG=re.search(r'const STATGROUPS=(\[.*?\]\]\]);',sj,re.S).group(1)
STATPOOL=[n for g in json.loads(STATG) for n in g[1]]
OURW={w for p in G['paths'] for w in p[1]}
OURIW={i for p in G['paths'] for i in p[2]}|set(G['iwAll'])
OURSET=set(re.findall(r'^"([^"]+)":\[',sj,re.M))
OURMS=set(G['mystic'])|{"Ghostly Steps: Shadow","Dragon's Breath: Smolder","Drunken Poet: Illusion","Leaping Toad - Fury"}
norm=lambda s:re.sub(r'[^a-z]','',s.lower())
def match(name,pool,what):
    for p in pool:
        if norm(p)==norm(name): return p
    raise KeyError(f'{what}: {name}')
STATFIX={'Mo Blade DMG Boost':'Mo Blade DMG Boost','Rope Dart DMG Boost':'Art of Rope Dart DMG Boost','Umbrella DMG Boost':'Art of Umbrella Boost','Fan DMG Boost':'Art of Fan Boost','Heng Blade DMG Boost':'Art of Heng Blade DMG Boost','Gauntlet DMG Boost':'Gauntlets Martial Art DMG Boost','Ribbon and Drum DMG Boost':'Waist Drum Martial Art DMG Boost','Max Void Attack':'Max Formless Attack','Min Void Attack':'Min Formless Attack'}
def statName(k):
    n=E.get('stat.'+k) or k
    n=STATFIX.get(n,n)
    try: return match(n,STATPOOL,'stat')
    except KeyError: return n
PCT=lambda k:E.get('stat.'+k,'') and re.search(r'Rate|Bonus|Boost|Reduction',E.get('stat.'+k,''))
# skills
SK={};SKW={}
MA={}  # martial art id -> file, name
for f in glob.glob(GD+'data/martial-art/*.json'):
    d=json.load(open(f));MA[f.split('/')[-1][:-5]]=d['name']
for f in glob.glob(GD+'data/skill/*.json'):
    base=f.split('/')[-1][:-5]
    for k,v in json.load(open(f)).items():
        if isinstance(v,dict): SK[k]=v;SKW[k]=base
WID={'thundercry':'thundercry-blade','stormbreaker':'stormbreaker-spear','everspring':'everspring-umbrella','unfettered':'unfettered-rope-dart','heavenwill':'heavenwill-gauntlets','skygrasp':'skygrasp-rope-dart','snowparting':'snowparting-blade','phalanxbane':'phalanxbane-blade'}
def wfile(mid): return WID.get(mid) or re.sub(r'([A-Z])',lambda m:'-'+m.group(1).lower(),mid)
def wname(mid):
    n=MA[wfile(mid)]; return match(n,OURW,'weapon')
GEN={'Defense':'defense','Deflect':'deflect','Dodge':'dodge'}
MSFIX={'GhostlyStepsUmbra':"Ghostly Steps: Shadow",'DragonsBreathSmolder':"Dragon's Breath: Smolder"}
FAM={'DrunkenPoet':'Drunken Poet','DragonsBreath':"Dragon's Breath",'GhostlySteps':'Ghostly Steps','LeapingToad':'Leaping Toad','FluteOfTheTides':'Flute of the Tides'}
unknown=collections.Counter()
def mysticName(sid):
    if sid in MSFIX: return MSFIX[sid]
    v=SK[sid];tags=[t for t in v.get('tags',[]) if t not in('DirectDamage','Mystic','SingleTargetMystic','AreaMystic','SubAction','Distance','Triggered')]
    for t in tags:
        if t in FAM: return FAM[t]
        try: return match(re.sub(r'([a-z])([A-Z])',r'\1 \2',t),OURMS,'ms')
        except KeyError: pass
    try: return match(re.sub(r'\s*-.*$','',v.get('name','')),OURMS,'ms')
    except KeyError: unknown['MS '+sid]+=1; return v.get('name',sid)
ALIAS=json.load(open(GD+'data/rotation-skill-alias.json'))
SKN={norm(v.get('name','')):k for k,v in SK.items() if v.get('name')}
def resolve(sid):
    if sid in SK: return sid
    c=[k for k in SK if sid.lower().startswith(k.lower())]
    if c: return max(c,key=len)
    al=ALIAS.get(sid)
    if al:
        n=norm(re.sub(r'\[.*?\]|\d+(st|nd|rd|th)? ?hits?|-hit','',al['name'],flags=re.I))
        if n in SKN: return SKN[n]
        c=[k for kn,k in SKN.items() if n.startswith(kn)]
        if c: return max(c,key=len)
    return sid
def action(sid):
    sid=resolve(sid)
    if sid in ('DeflectSuccessful',) or sid.endswith('Select'): return None,None
    v=SK.get(sid)
    if v is None: unknown['?'+sid]+=1; return None,None
    tags=set(v.get('tags',[])); f=SKW[sid]
    if f=='general':
        if sid in GEN: return GEN[sid],None
        if sid=='UseMedicine': return None,None
        unknown['GEN '+sid]+=1; return None,None
    if f=='mystic': return 'MS',None
    if f=='mechanism': unknown['MECH '+sid]+=1; return None,None
    w=f
    if tags&{'Tab','Conversion','DualWeapon'}: return 'swap',w
    if 'MartialArt' in tags: return 'martial',w
    if 'Special' in tags: return 'special',w
    if 'Light' in tags: return ('light:h' if 'Charged' in tags and 'VariedCombo' not in tags else 'light'),w
    if 'Heavy' in tags: return ('heavy:h' if 'Charged' in tags and 'VariedCombo' not in tags else 'heavy'),w
    if 'Dodge' in tags or 'PerfectDodge' in tags: return 'dodge',None
    if 'VariedCombo' in tags or 'VC' in sid: return 'heavy',w
    if 'Charged' in tags: return 'heavy:h',w
    unknown[f'W {sid} {sorted(tags)}']+=1; return None,None
def conv_rot(r,wids):
    files=[wfile(m) for m in wids]
    steps=[];ms=[];cur=None;first=None
    for st in r['steps']:
        if st['type']=='event':
            if st.get('event')=='MartialArt':
                t=wfile(st['martialArt'])
                if cur is None: cur=t;first=first or t
                elif t!=cur: steps.append('quick_swap');cur=t
            continue
        if st['type']!='skill': continue
        sid=st.get('skill');a,w=action(sid)
        if a is None: continue
        if a=='MS':
            n=mysticName(resolve(sid))
            if n not in ms: ms.append(n)
            steps.append(f'mystic_{ms.index(n)+1}' if ms.index(n)<8 else None); continue
        if w:
            if cur is None: cur=w;first=w
            if a=='swap':
                # Tab-Skill der anderen Waffe: wechselt zu ihr
                if w!=cur: cur=w
                else: cur=[x for x in files if x!=w][0] if len(files)>1 else w
                steps.append('swap');continue
            if w!=cur: steps.append('quick_swap');cur=w
        steps.append(a)
    steps=[s for s in steps if s]
    return steps,ms,first
SLOT={'leftWeapon':'lw','rightWeapon':'rw','helmet':'helmet','chestpiece':'chest','disc':'disc','pendant':'pendant','greaves':'greaves','bracer':'bracer'}
def fmt(k,v):
    if isinstance(v,(int,float)) and v<1 and v>0: return f'{v*100:.3f}'.rstrip('0').rstrip('.')+'%'
    return f'{v:g}'
def attName(k):
    n=E.get('system.attunement.'+k) or E.get('stat.'+k) or k
    return n
IWN={}
for f in glob.glob(GD+'data/innerway/*.json'):
    IWN[norm(f.split('/')[-1][:-5])]=json.load(open(f))['name']
def iwName(k):
    n=IWN.get(norm(re.sub(r'([a-z])([A-Z])',r'\1-\2',k)),k)
    try: return match(n,OURIW,'iw')
    except KeyError: unknown['IW '+n]+=1; return n
def conv_build(b):
    setup=b['setup']
    iw=[{"alt":"","name":iwName(x['innerWay']),"prio":"must","tier":int(x['tier'][1:])} for x in setup['innerWays']]
    sets=[]
    for grp,pre in (('weaponSets','gearSet'),('armorSets','armorSet')):
        for k,c in setup.get(grp,{}).items():
            if c: sets.append({"name":match(E.get(f'data.{pre}.{k}.name',k),OURSET,'set'),"teile":4 if c>=4 else 2})
    tiers=b['gearByTier'];t='100' if '100' in tiers else sorted(tiers,key=int)[-1]
    ausr=[]
    for slot,it in tiers[t].items():
        if slot not in SLOT: continue
        sub=[it['baseAffix']]+it.get('additionalAffixes',[]) if it.get('baseAffix') else it.get('additionalAffixes',[])
        x={"s":SLOT[slot],"sub":[{"n":statName(a['key']),"w":fmt(a['key'],a['value'])} for a in sub]}
        if it.get('attunement'): x['att']={"n":attName(it['attunement']['key']),"w":fmt(it['attunement']['key'],it['attunement']['value'])}
        ausr.append(x)
    return iw,sets,ausr,t,setup.get('bowRingSet')
# Nur Pure-Builds übernehmen, keine Mixed-Varianten (Wunsch Nastja, 20.12.)
CHOICE={
 'bamboocut-draught':('draught-full-max','draught-dummy-1-min-10ms'),
 'bamboocut-dust':('dust-full-min','dust-dummy-1-min'),
 'bamboocut-kite':('kite-full-min-bp','dummy-1-min-infinite-vitality'),
 'bamboocut-wind':('wind-full-min','wind-dummy-1-min-infinite-vitality'),
 'bellstrike-bolt':('bolt-full','bolt-dummy-1-min'),
 'bellstrike-splendor':('splendor-full','dummy-1-min-81-waves'),
 'bellstrike-umbra':('umbra-full','dummy-1-min-38-bb'),
 'silkbind-deluge':('deluge-full-max-ib','dummy-1-min-regular-fire'),
 'silkbind-jade':('jade-graduate','jade-grounded'),
 'silkbind-wings':('wings-graduate','wings-dummy-1-min-dawnsun'),
 'stonesplit-might':('might-full-max','dummy-1-min'),
 'stonesplit-strength':('pure-full-min','pure-dummy-1-min'),
}
PATHN={norm(p[0]):p[0] for p in G['paths']}
out=[]
for pk,(bf,rf) in CHOICE.items():
    b=json.load(open(f'{GD}data/build/{pk}/{bf}.json'));r=json.load(open(f'{GD}data/rotation/{pk}/{rf}.json'))
    path=PATHN[norm(pk)]
    steps,ms,first=conv_rot(r,b['martialArts'])
    ws=[wname(m) for m in b['martialArts']]
    if first and wfile(b['martialArts'][0])!=first: ws=ws[::-1]
    iw,sets,ausr,tier,bow=conv_build(b)
    msl=[{"alt":"","name":n,"prio":"must"} for n in ms[:8]]+[{"alt":"","name":"","prio":"must"}]*(8-min(8,len(ms)))
    out.append(dict(path=path,build=b['name'],rot=r['name'],ws=ws,iw=iw,sets=sets,ausr=ausr,tier=tier,bow=bow,steps=steps,ms=ms,pk=pk,bf=bf,rf=rf))
json.dump(out,open('./out.json','w'),ensure_ascii=False,indent=0)
for o in out: print(o['path'],'|',o['build'],'|',o['rot'],'|',o['ws'],'|',len(o['steps']),'Schritte |',o['ms'],'|',[s['name'] for s in o['sets']],'|',[i['name'] for i in o['iw']])
print(unknown.most_common())
