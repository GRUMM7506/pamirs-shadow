"""From game root: python3 tools/rebuild/build.py [raw-source.json]"""
from pathlib import Path
import json,sys,subprocess,collections,itertools
P=Path(__file__).resolve().parent
D=P.parents[1]/'docs'
def rd(p):return json.loads(Path(p).read_text())
def lines(name):return [s for s in (P/(name+'.txt')).read_text().splitlines() if s and not s.startswith('#')]
def dump(x):return json.dumps(x,ensure_ascii=False,separators=(',',':'))
B=rd(sys.argv[1]) if len(sys.argv)>1 else json.loads(subprocess.check_output(['node','--experimental-transform-types',P/'source.mjs']))
M=dict(branch='world/4.0-expanded-map',sha='0aab6906125719cbc4a37b836fab442d273fcdfd',main='5d323e011bc5a20dc51a1dff05eb4dec3d4db351',ahead=32,editor='ab4409fcd5be3150bf2bfe6c186d99a2ff10ae40',cell=[30,17],tilePx=16,unit='x вправо, y вниз, этаж = −y. Входы в клетках относительно левого верхнего угла. Ключи AND. sim: условная модель, design: проект. Граф без телепорта.')
Z=dict(c='city',v='varzob',l='lake',r='ruins',k='caves',p='pamir',h='hisor',a='asht',t='tugai',x='under')
SIX=['boss:'+b for b in 'serpent dev nahang bronze dark leopard'.split()]
def keys(s):return s.replace('SIX',' '.join(SIX)).split()
R={r['id']:r for r in B.pop('rooms')}
O=set(R)
brief=dict(l.split('|')for l in lines('briefs'))
for i,r in R.items():
 r.update(shape=r.get('footprint',['1'*r['w']]*r['h']),status='keep',floor=-r['y'],retain='ID, мировая клетка, маска, тайлы и игровые сущности'+(' · авторский город, без правки' if i.startswith('c_') else ''),geometry='Исходная сетка. Полный проход вручную не проверен')
for l in lines('rooms'):
 a,n,t,v=l.split('|');x,y,s,d,i=a.split();s=s.split('/')
 assert i not in R
 R[i]=dict(id=i,x=int(x),y=int(y),floor=-int(y),shape=s,w=len(s[0]),h=len(s),name=n,zone=Z[i[0]],skill=int(d[:-1]),puzzle=int(d[-1]),task=t,reward=v,status='new',geometry='Геометрия не проверена',ents=[],save=False,secret=i[0]in'xa')
cells={}
for i,r in R.items():
 mask={(x,y) for y,row in enumerate(r['shape'])for x,t in enumerate(row) if t=='1'}
 group={min(mask)}
 while True:
  more={a for a in mask if any(abs(a[0]-x)+abs(a[1]-y)==1 for x,y in group)}-group
  if not more:break
  group|=more
 assert group==mask,i
 for x,y in mask:
  k=(r['x']+x,r['y']+y);assert k not in cells,(k,i,cells.get(k));cells[k]=i
actions=[]
for l in lines('rules'):
 i,key,needs,t=l.split('|');assert i in R,i
 actions.append(dict(room=i,key=key,need=keys(needs),text=t,project=key.startswith('design:')))
for a in actions:
 if a['key']=='ab:hook':a['additionalProject']=['boss:dark']
A={a['key']:a for a in actions}
assert len(A)==len(actions)
locks={}
for l in lines('locks'):
 a,b,c,f=l.split(' ',3)
 locks[a,b]=keys(f)
 if c=='*':locks[b,a]=keys(f)
E=[]
op=dict(l='r',r='l',u='d',d='u')
def add(a,b,s,x,y,need,note='',new=False,hidden=False,kind='door',**extra):
 r=R[a];n=R[b];p=[round(x,5),round(y,5)];q=[round(r['x']+x-n['x'],5),round(r['y']+y-n['y'],5)]
 e=dict(id='d%03d'%(len(E)+1),a=a,b=b,side=s,at=p,entry=op[s],landing=q,need=need,source='project' if new else 'roomInfos',kind=kind,**extra)
 if note:e['note']=note
 if hidden:e['hidden']=True
 if new:
  for h in (r,n):
   if h['status']=='keep':
    assert h['zone']!='city'
    h.update(status='revise',retain='ID, мировая клетка, маска, предметы и старые входы. Новый проём сверить с коллизиями',geometry='Геометрия не проверена')
 E.append(e);return e
for a,r in R.items():
 if a not in O:continue
 for hide in [False,True]:
  for d in r['hidden' if hide else 'doors']:
   b,s,t,j=d['to'],d['side'],d['pos'],d['edge']
   x,y=(j,t*r['h']) if s in 'lr' else (t*r['w'],j)
   mismatch=a=='c_boss' and hide
   h=hide or any(m['to']==a for m in R[b]['hidden'])and (a,b)!=('c_underpass','c_boss')
   e=add(a,b,s,x,y,locks.get((a,b),[]),hidden=h)
   if 'key'in d:e['passKey']=d['key']
   if mismatch:e.update(blocked=True,note='Несогласованная граница 59,4. Исключено из расчёта')
   if {a,b}=={'k_sharif_shop','k_sharif_arch'}:
    if r['x']+x== -8:e.update(need=['fj_sharif_open'],note='Западная дверь мастерской, нижний срез')
    else:e.update(note='Восточная дверь мастерской, первый вход сверху')
   if {a,b}in [{'p_shrine','p_glacier'},{'p_shrine','p_wind'}]:e.update(additionalProject=['boss:dark'],note='Новая страховка сюжета на двух входах только в проекте')
   if (a,b)==('p_watch_board','p_watch_gully'):e.update(orProject=['design:rear'],note='Тыльная полка допускает спуск к чеке, обратный ход после удара')
   if (a,b)==('t_survey_lookout','t_camp'):e.update(orProject=['design:post'],note='Почтовая калитка позволяет пройти к кордону без задания Арзу')
assert not set(locks)-{(e['a'],e['b'])for e in E},set(locks)-{(e['a'],e['b'])for e in E}
def seam(a,b,need,note,kind='door',one=False,off=0):
 r,n=R[a],R[b];opts=[]
 for (x,y),id in cells.items():
  if id!=a:continue
  for s,dx,dy in [('l',-1,0),('r',1,0),('d',0,1),('u',0,-1)]:
   if cells.get((x+dx,y+dy))==b:opts.append((s,x-r['x']+(1+dx)/2+(off if dy else 0),y-r['y']+(1+dy)/2+((.18+off) if dx else 0)))
 assert opts,(a,b)
 s,x,y=sorted(opts)[0]
 e=add(a,b,s,x,y,need,note,True,kind=kind)
 if one:e['oneWay']=True
 else:add(b,a,op[s],*e['landing'],need,note,True,kind=kind)
 return e
for l in lines('paths'):
 chain,need,note=(l.split('|')+['',''])[:3]
 for a,b in itertools.pairwise(chain.split()):seam(a,b,keys(need),note)
seam('l_crown','l_ladder',['design:net'],'Сброс на палубу, обратный путь по соседней лестнице','drop',True,.25)
seam('p_turn','p_scree',['boss:leopard','ab:hook'],'Короткая осыпь вниз. Подъём рядом по кольцам','drop',True,-.24)
seam('t_cotton','t_moor',['ab:double'],'Попутная лодка, 6 монет. Верхний невод бесплатный, платный рейс в расчёт не входит','fare',True,-.32)['cost']=6
for i in 'k_bucket l_crown p_shelter r_market k_root p_relief_shelter t_basket'.split():
 r=R[i];r['plannedSave']=True
 if i in O:r.update(status='revise',geometry='Геометрия не проверена',retain='Исходный ID, положение, действия и старые входы. Проверить место под самовар')
for i in ['p_watch_gully','p_shrine']:
 R[i].update(status='revise',geometry='Геометрия не проверена',retain='Сохранить выдачу и тайлы опор. Проверить заслонку и тыльную посадку')
out=collections.defaultdict(list)
for e in E:out[e['a']].append(e)
for e in E:
 assert all(k in A for k in e['need']),e
 e['entryId']=e['b']+'@'+e['entry']+':'+','.join(map(str,e['landing']))
 if e.get('blocked'):continue
 rev=[p for p in out[e['b']] if p['b']==e['a'] and not p.get('blocked')]
 assert rev,e
 p=min(rev,key=lambda p:sum(abs(a-b) for a,b in zip(e['landing'],p['at'])))
 e['reverse']=p['id']
 if e['source']=='roomInfos':e['landing']=p['at']
 e['entryId']=e['b']+'@'+e['entry']+':'+','.join(map(str,e['landing']))
for i,r in R.items():
 if i in O:
  a=[a['text'] for a in actions if a['room']==i and not a['project']]
  r['task']=brief.get(i,' · '.join(a))
  assert r['task'],i
  prizes=[str(e.get('id',dict(heart='Осколок сердца',vessel='Сосуд',coins='Тайник монет').get(e['type'],''))) for e in r['ents'] if e['type'] in ('heart','vessel','coins','qitem','fresco')]
  r['reward']=' · '.join(prizes) or ('Отдых и обратный рейс' if r['save'] else ' · '.join(a[-1:]) or 'Связь с локацией «'+R[out[i][-1]['b']]['name']+'»')
 r['obstacle']=' · '.join(dict.fromkeys([e['flag'] for e in r['ents']if e['type']=='gate'])) or r['task']
 if i.startswith('p_track_'):r.update(retry='Ловчий настил под всей серией, рычаг повтора на своей стороне. В обход препятствия ведёт только назад',trial='Тропа без следов')
 if i.endswith('_waves') or i=='p_watch_saddle':r['trial']='Волны · по согласию'
 if i in ('x_stage','t_den','a_fold','t_heart'):r['optionalBoss']=True
 r['exitIds']=[e['id'] for e in out[i]]
J=[]
for l in lines('journeys'):
 title,path,early,locked,impact,back,mins=l.split('|')
 J.append(dict(title=title,rooms=path.split(),early=early,locked=locked,impact=impact,back=back,minutes=mins))
Q={q['id']:q for q in B.pop('quests')}
for line in lines('quests'):
 row,*etc=line.split('|');i,*steps=row.split();assert set(steps)<=R.keys()
 if etc:Q[i]=dict(id=i,name=etc[0],task=etc[1],reward=etc[2],project=True)
 Q[i].update(steps=steps,start=steps[0],end=steps[-1])
for i,ends in dict(letters='c_bazaar v_camp l_shore k_entry p_kishlak h_gate',fann_trail='k_bats c_teahouse',float='v_camp l_pier',flags='p_camp p_star',chain='c_teahouse h_gate',edge='l_village p_camp',parcel='p_kishlak h_gate',song='c_teahouse h_gate').items():Q[i]['ends']=ends.split()
for q in Q.values():
 for i in set([q['start']]+q.get('ends',[q['end']])):R[i].setdefault('quests',[]).append(q['id'])
prod=D/'first-journey'/'production'
for key,v in rd(prod/'story.json').items():R[v['room']].setdefault('scenes',[]).append(key)
for v in rd(prod/'views.json'):R[v['room']]['view']={k:v[k] for k in ['wide','close','revisit'] if k in v}
for t,arr in rd(prod/'extras.json').items():
 for v in arr:R[v['room']][t]={k:x for k,x in v.items() if k!='lines'}
for i,person in dict(c_dispatch_room='seda',c_last_call='signmaker',v_foot='nasiba',l_guide_inlet='zebo',l_guide_bell='gulchehra',t_camp='arzu',r_market='zarrina',k_sharif_shop='Усто Шариф',p_watch_board='alpinist',h_watch_change='bobo').items():R[i]['storyNPC']=person
moves=dict(rafik='c_bazaar v_camp l_shore k_entry p_kishlak h_gate',bobo='c_teahouse h_gate',baliqchi='v_camp l_pier',spelunker='k_bats c_teahouse',alpinist='p_camp p_star',bolo='l_village p_camp')
for who,chain in moves.items():
 for i in chain.split()[1:]:R[i].setdefault('laterNPC',[]).append(who)
B.update(meta=M,rooms=list(R.values()),edges=E,actions=actions,journeys=J,quests=list(Q.values()),movers=moves)
print('raw',len(O),'plan',len(R),'directed',len(E),'quests',len(Q))
def allowed(e,f,project=True,noSecrets=False):
 if e.get('blocked') or e.get('cost') or noSecrets and (e.get('hidden') or R[e['b']].get('secret')):return False
 if not project and e['source']=='project':return False
 return (set(e['need'])<=f or (project and bool(set(e.get('orProject',[]))&f))) and (not project or set(e.get('additionalProject',[]))<=f)
def walk(i,f,goal=None,project=True,noSecrets=False):
 prev={i:None};q=[i]
 for x in q:
  if x==goal:
   path=[]
   while x:path.append(x);x=prev[x]
   return path[::-1]
  for e in out[x]:
   b=e['b']
   if b not in prev and allowed(e,f,project,noSecrets):prev[b]=x;q.append(b)
 return set(prev) if goal is None else []
def closure(block=None,project=True,noSecrets=False):
 f=set();stages=[]
 while True:
  got=walk('c_roof',f,project=project,noSecrets=noSecrets)
  more={a['key'] for a in actions if (project or not a['project']) and a['room'] in got and a['key']!=block and set(a['need'])<=f and (not project or set(a.get('additionalProject',[]))<=f)}-f
  if not more:return f,got,stages
  stages.append(sorted(more));f|=more
f,got,stages=closure()
print('closure',len(got),len(f),'missing',R.keys()-got,A.keys()-f)
assert got==set(R) and set(A)==f
assert 'ending:duty' in closure(noSecrets=True)[0]
base,old,_=closure(project=False);assert old==O and 'ending:duty' in base,(O-old,base)
# play an explicit walk, applying only the declared interactions at the selected room
path=[];have=set();prev=None
for j,m in enumerate(J):
 for i in m['rooms']:
  if i==prev:continue
  e=next((e for e in out[prev]if e['b']==i and allowed(e,have,True,True)),None) if prev else None
  assert e or not prev,(prev,i,[e for e in out[prev] if e['b']==i])
  unlock=[]
  for a in actions:
   k=a['key']
   if a['room']!=i or k in have or k.startswith(('q:','sim:')) or k in ['design:bag','design:post'] and i=='p_watch_saddle':continue
   if set(a['need']+a.get('additionalProject',[]))<=have:unlock.append(k);have.add(k)
  path.append(dict(room=i,chapter=j+1,via=e['id'] if e else None,add=unlock))
  prev=i
assert 'ending:duty' in have
forbidden={}
for key in [k for k in sorted(have) if not k.startswith('design:')]+['crypt:open','well:open']:
 k,g,_=closure(block=key)
 if 'ending:duty' not in k:forbidden[key]=len(g)
checks={'c_caller_met':'c_boss','c_dispatch_done':'c_boss','v_road_done':'v_gorge','v_river_crossing':'v_bridge','boss:dev':'v_wall','v_upper_lantern':'l_cave','l_guide_done':'l_deep','boss:nahang':'r_stair','r_threshold_witnessed':'r_shrine','r_sogd_shutters':'r_boss','boss:bronze':'r_deep','sogd_public:open':'k_entry','fann_echo_addressed':'k_boss','boss:dark':'p_shrine','p_watch_route_ready':'p_shrine','pamir_rope_set':'p_relief_winch','pamir_relief_done':'p_peak','p_return_report_sent':'p_peak','boss:leopard':'h_gate','hisor_watch_kept':'h_throne','h_ledger_witnessed':'h_throne','hall:open':'h_throne'}
for k,i in checks.items():
 assert i not in closure(block=k)[1],(k,i)
assert set(SIX+['ab:'+k for k in B['abilities']]+list(checks))<=forbidden.keys(),forbidden.keys()
# Exit proofs at FIRST access, before collecting any items from the new room.
def returns(project):
 f=set();proof={};risks=[]
 for _ in range(150):
  got=walk('c_roof',f,project=project)
  reverse={'c_roof':None};q=['c_roof']
  incoming=collections.defaultdict(list)
  for id in sorted(got):
   for e in out[id]:
    if allowed(e,f,project):incoming[e['b']].append(id)
  for b in q:
   for a in incoming[b]:
    if a not in reverse:reverse[a]=b;q.append(a)
  if got-reverse.keys():risks.append(sorted(got-reverse.keys()))
  for i in sorted(got-proof.keys()):
   if i not in reverse:continue
   route=[i]
   while route[-1]!='c_roof':route.append(reverse[route[-1]])
   proof[i]=route
  old=len(f)
  f|={a['key'] for a in actions if (project or not a['project']) and a['room'] in got and set(a['need']+(a.get('additionalProject',[]) if project else []))<=f}
  if old==len(f):break
 return proof,risks
exits,risks=returns(True);print('risks',risks[:3]);assert not risks
assert not returns(False)[1]
print('route',len(path),'essential',len(forbidden),len(checks),'keys',len(have),'state waves',len(stages))
def cycle(project):
 pairs={tuple(sorted((e['a'],e['b']))) for e in E if project or e['source']!='project'}
 bridges=[]
 for a,b in sorted(pairs):
  seen={a};q=[a]
  for i in q:
   for e in out[i]:
    h=e['b']
    if (project or e['source']!='project')and {i,h}!={a,b} and h not in seen:seen.add(h);q.append(h)
  if b not in seen:bridges.append([a,b])
 return dict(pairs=len(pairs),rank=len(pairs)-len(R if project else O)+1,bridges=bridges)
B.update(walk=path,validation=dict(stages=stages,noFinalIfMissing=forbidden,closedBefore=checks,returnAtFirstReach=exits,base=cycle(False),project=cycle(True),sourceWarnings='validateWorld (1.0) · 169/169, 14759, 70 ошибок, 5 предупреждений. Подробности в отчёте.'))
print([(v['pairs'],v['rank'],len(v['bridges']))for v in (B['validation']['base'],B['validation']['project'])])
# All directed witnesses are topology only. Paid routes and fast travel never enter search.
import re
rawfoes=(P.parents[1]/'src/game/rushrules.ts').read_text()
foes=dict(re.findall(r"id: '([a-z]+)', room: '([a-z_]+)'",rawfoes))
assert foes=={r['boss']:i for i,r in R.items() if r.get('boss')}
hero="""dash c_shrine c_dispatch_practice c_dispatch_yard c_antenna|От «Сомона» к реле. В рамке ошибка оставляет на полу
pogo v_gorge v_gorge v_cliff v_mill_drive|Отскок от шипов и троса, заслонка на твёрдой площадке. Удар вниз как атака доступен раньше
wall v_wall v_wall v_upper_channel v_ledge|Шахта над знаком. Без хвата не подняться к верхнему фонарю
swim l_cave l_cave l_guide_current l_reeds|Первый вдох у кромки, затем расход воздуха в потоке и обратный карман
light r_shrine r_temple r_sogd_rail r_well|Одна чаша перед непрерывной жилкой. Без света не открыть ставни
double k_shrine k_shrine k_fann_ascent c_tower|Второй импульс с низкой полки, затем сломанный трап. Возврат на тракт
hook p_shrine p_shrine p_relief_ledge p_star_eaves|Первое кольцо в пределах видимости. Затем страховка и пара колец над настилом"""
B['skills']={}
for l in hero.splitlines():
 s,t=l.split('|');k,i,learn,test,back=s.split()
 e,=[e for e in R[i]['ents']if e['type']=='shrine'and e['ability']==k]
 B['skills'][k]=dict(room=i,xy=[e['x'],e['y']],learn=learn,test=test,back=back,text=t,status='Существует · выдачу сохранить',need=A['ab:'+k]['need'],projectExtra=A['ab:'+k].get('additionalProject',[]))
assert set(B['skills'])==B['abilities'].keys()
bossText="""serpent c_underpass c_teahouse c_teahouse c_depot|Два сигнала Седы, подход с востока. За победой нужно отдельно нажать рычаг депо. Насиба доступна
dev v_ledge v_camp v_camp v_wall|Настил закреплён. Запад ведёт к святилищу рук
nahang l_wreck l_shore l_shore l_wreck|Белый флаг у обоих входов. От катера через тоннель к Ступеням
bronze r_crypt l_shore r_market r_deep|Дневные ставни и две лампы склепа либо чаша колодца. Провал ведёт к приказу, имена ещё закрыты
dark k_root k_entry k_root k_root|Путник назван. Можно вернуться к шахте, в проекте включается нижняя клеть
leopard p_bridge p_camp p_relief_shelter p_star|Спасение и доклад. Открываются спуск к лагерю, обсерватория и шестая печать
shadow h_dungeon h_gate h_gate h_gate|Шесть печатей, смена, архив и три чаши. Хранитель и люк активны до выбора
boar t_poplars t_camp t_camp t_poplars|Ветка рощи. Дальний тайник за камнем, выход обратно на восток
albasty t_oxbow t_camp t_camp t_oxbow|Из Старицы. Открывается дальняя часть логова. Назад на запад
khurshed a_orchard a_camp a_camp a_orchard|Из сада. После боя появляется собеседник с чаем и доступ за каменную створку
tigran x_hall x_hall x_hall x_hall|От самовара за кулисы. Освобождение сцены, в проекте проход в монтажную через дубль"""
B['arenas']={}
for l in bossText.splitlines():
 s,t=l.split('|');k,en,save,new,ex=s.split();i=foes[k];e,=[e for e in R[i]['ents']if e['type']=='boss'and e['boss']==k]
 assert R[save]['save'] and (R[new]['save'] or R[new].get('plannedSave'))
 B['arenas'][k]=dict(room=i,xy=[e['x'],e['y']],entry=en,safe=save,projectSafe=new,exit=ex,result=t,key='boss:'+k,status='Существует · сохранить',required=not R[i].get('optionalBoss'),need=A['boss:'+k]['need'])
assert len([r for r in R.values()if r['save']])==12
assert len([e for i in O for e in R[i]['ents'] if e['type']=='gate'])==104
assert len([e for r in R.values()for e in r['ents']if e['type']=='fresco'])==9
for l in B['song']:
 l['rooms']=moves[l['who']].split() if l['who']in moves else [r['id'] for r in R.values() if any(e.get('id')==l['who']and e['type']=='npc'for e in r['ents'])]
for k in R:
 if R[k]['zone']=='city':assert R[k]['status']=='keep'
for r in R.values():
 if not r.get('reward'):print('Missing',r['id'])
# Test bypassing all selected side regions, side-quest actions and secrets.
def noSide():
 s=set();seen={'c_roof'}
 while True:
  before=(len(seen),len(s))
  for e in E:
   if e['a'] in seen and allowed(e,s,True,True) and R[e['b']]['zone'] not in ('asht','under','tugai') and not R[e['b']].get('trial'):seen.add(e['b'])
  for a in actions:
   if not a['key'].startswith(('q:','design:','sim:')) and a['room'] in seen and set(a['need']+a.get('additionalProject',[]))<=s:s.add(a['key'])
  if before==(len(seen),len(s)):break
 assert 'ending:duty' in s
noSide()
# Independent travel before the cave guardian, and a control case for its new double lock.
early,frontier,_=closure('boss:dark')
assert 'p_watch_route_ready' in early and 'p_shrine' not in frontier
assert 'ab:hook' in closure('boss:dark',False)[0]
B['validation']['earlyWithoutDark']=sorted(frontier)
B['validation']['baseRouteOrder']=['c_shrine','c_boss','v_gorge','v_bridge','v_wall','l_cave','l_deep','r_shrine','r_boss','k_shrine','k_boss','p_shrine','p_peak','h_throne']
B['validation']['altAfterPeak']='p_peak p_camp p_glacier p_ice p_road c_tower c_market c_antenna c_roof c_alley h_gate'.split()
for i,j in itertools.pairwise(B['validation']['altAfterPeak']):assert any(e['b']==j and allowed(e,have) for e in out[i])
for i in ['p_watch_saddle','x_waves','t_waves','r_kiln','k_waves']:assert i not in [v['room'] for v in path]
B['zones']['caves']='Фанские пещеры'
B['topologies']=rd(P/'ideas.json')
B['links']=rd(P/'links.json')
for a,b,*info in B['links']:
 assert R[a]['zone']!=R[b]['zone'] and any(e['b']==b and e['source']=='project' for e in out[a])
for r in R.values():
 r['hub']=r['id'] in ('l_crown','c_teahouse','k_entry','p_turn')
 r['chapter']=next((s['chapter'] for s in path if s['room']==r['id']),None)
 if r.get('trial') and r['id']!='p_watch_saddle':r['optional']=True
 if r['status']=='new':
  r['retry']=r.get('retry') or ('Показать опору с разбега. Срыв на страховку, возврат до 4 с, обход по полу исключить в прототипе' if r['skill']>=5 else 'Дать повтор от ближней опоры, без перезагрузки')
  r['condition']=[e['id']for e in E if e['b']==r['id']]
B['travel']={'stops':[r['id'] for r in R.values() if r['save']],'proposed':[r['id']for r in R.values() if r.get('plannedSave')],'rule':'save && visited. Меню от двух посещённых остановок. Отдых записывает room и saveId. К телепортам пешие доказательства не обращаются.'}
sav=D/'WORLD_4_REBUILD' 
sav.with_suffix('.json').write_text(dump(B))
if (P/'atlas.html').exists():
 (D/'WORLD_4_REBUILD_ATLAS.html').write_text((P/'atlas.html').read_text().replace('/*ATLAS*/',dump(B).replace('<',r'\u003c')))
