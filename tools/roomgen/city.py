import os
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'world', 'rooms') + os.sep
from emit import emit
D='.'; H='#'
def box(): return H+D*28+H
R=[]
# ── c_roof: старт на крышах
rows=[]
for i in range(9): rows.append(H+D*55+H*4)
rows.append(H+D*39+'$'+D*15+H*4)                 # 9
rows.append(H+D*23+'c'+D*8+H*12+D*11+H*4)        # 10
rows.append(H+D*16+H*12+D*4+H*12+D*15)           # 11  (дверь справа 11-14)
rows.append(H+D*2+'P'+D*4+'S'+D*4+D*4+H*12+D*4+H*12+D*15)  # 12
rows.append(H*13+'===='+H*12+D*4+H*12+D*15)      # 13
rows.append(H*13+D*4+H*12+D*4+H*12+D*15)         # 14
rows.append(H*13+D*4+H*12+'^^^^'+H*12+'^^^^^'+H*10)  # 15
rows.append(H*13+D*4+H*12+H*4+H*12+H*5+H*10)     # 16
R.append(dict(id='c_roof',zone='city',name='Крыши',x=0,y=4,w=2,h=1,rows=rows,ents=[
  dict(type='neon',x=46,y=11,w=3,word='ЧОЙ',color='#ff3d8b',period=200),
  dict(type='hint',x=4,y=10,w=4,h=3,text='{left} {right} — идти, {jump} — прыжок'),
  dict(type='hint',x=24,y=7,w=3,h=4,text='{attack} — удар. Вниз в прыжке — удар вниз'),
  dict(type='sign',x=10,y=12,text='Чайхана «Крыша». Самовар не остывает.'),
]))
# ── c_antenna: телебашня, наверх — только рывком
rows=[H*13+D*4+H*13, H+D*12+'===='+D*12+H, box(), H+D*9+'====='+D*14+H, box(),
 H+D*6+'$'+D*21+H, H+D*5+H*10+D*7+'====='+D+H, box(), box(), H+D*21+'====='+D*2+H, H+D*9+'d'+D*18+H,
 D*30, D*25+'===='+D, D*30, D*30, H*30, H*30]
R.append(dict(id='c_antenna',zone='city',name='Телебашня',x=2,y=4,indoor=True,rows=rows,ents=[
  dict(type='sign',x=20,y=14,text='Наверху — ущелье Варзоб. Дотянуться бы рывком...'),
]))
# ── c_market: улица с навесами
rows=[H*60,H*60,H+D*58+H,H+D*58+H,H+D*58+H,H+D*39+'$'+D*18+H,H+D*37+H*5+D*16+H,
 H+D*58+H,H+D*58+H,H+D*58+H,H+D*58+H, D*60,
 D*6+'===='+D*14+'====='+D*10+'====='+D*16, D*60, D*20+'c'+D*29+'c'+D*9,
 H*13+D*4+H*43, H*13+D*4+H*43]
R.append(dict(id='c_market',zone='city',name='Ночной рынок',x=3,y=4,w=2,h=1,rows=rows,ents=[
  dict(type='neon',x=31,y=9,w=4,word='ОШ',color='#3fe0d0',period=240),
  dict(type='neon',x=48,y=10,w=3,word='НОН',color='#ffd23f',period=180,offset=60),
]))
# ── c_tower: башня, справа тракт на Памир (нужен двойной прыжок)
rows=[H*30]+[H+D*29]*5
rows.append(H+D*23+'*'+D*5)
rows.append(H+D*16+H*13)
for i in range(3): rows.append(H+D*16+'^'+H*12)
rows.append(D*17+'^'+H*12)
rows.append(D+D*9+'====='+D*2+'^'+H*12)
rows.append(D*17+'^'+H*12)
rows.append(D*17+H*13)
rows += [H*30,H*30]
R.append(dict(id='c_tower',zone='city',name='Старая башня',x=5,y=4,rows=rows,ents=[
  dict(type='sign',x=5,y=14,text='Наверху — тракт на Памир. Отсюда не допрыгнуть.'),
]))
# ── c_alley: переулок, ворота Хисора
rows=[H*13+D*4+H*13, H+D*12+'===='+D*12+H, box(), H+D*13+'====='+D*10+H, box(), box(),
 H+D*8+'====='+D*15+H, box(), box(), H+D*14+'====='+D*9+H, box(),
 D*30, D*20+'====='+D*5, D*30, D*8+'c'+D*21, H*13+D*4+H*13, H*13+D*4+H*13]
R.append(dict(id='c_alley',zone='city',name='Переулок',x=0,y=5,rows=rows,ents=[
  dict(type='gate',x=1,y=11,h=4,flag='all:boss:serpent,boss:dev,boss:nahang,boss:bronze,boss:dark,boss:leopard',style='light'),
  dict(type='sign',x=4,y=14,text='Ворота Хисора. Шесть печатей. Шесть стражей.'),
]))
# ── c_metro: тоннель метро
rows=[H*60,H*60]+[H+D*58+H]*4
rows.append(H+D*24+'d'+D*33+H)
rows.append(H+D*58+H)
rows.append(H+D*32+'$'+D*25+H)
rows.append(H+D*29+H*7+D*12+'d'+D*9+H)
rows.append(H+D*58+H)
rows.append(D*60)
rows.append(D+D*21+'======='+D*30+D)
rows += [D*60, D*10+'c'+D*35+'c'+D*13]
rows.append(H*18+'^^^^'+H*16+'^^^^'+H*18)
rows.append(H*60)
R.append(dict(id='c_metro',zone='city',name='Заброшенное метро',x=1,y=5,w=2,h=1,indoor=True,rows=rows))
# ── c_bazaar: подземный базар (торговец)
rows=[H*13+D*4+H*13, H+D*12+'===='+D*12+H, box(), H+D*7+'====='+D*16+H, box(), box(),
 H+D*2+'====='+D*21+H, box(), box(), H+D*6+'====='+D*17+H, box(),
 D*30, D+D*11+'====='+D*13, D*30, D*30, H*30, H*30]
R.append(dict(id='c_bazaar',zone='city',name='Подземный базар',x=3,y=5,indoor=True,rows=rows,ents=[
  dict(type='merchant',x=22,y=14),
  dict(type='npc',x=6,y=14,id='rafik'),
]))
# ── c_shrine: святилище рывка
rows=[H*30,H*30,H*30]+[box()]*8+[D*30]*4+[H*12+'^'*7+H*11, H*30]
R.append(dict(id='c_shrine',zone='city',name='Святилище рывка',x=4,y=5,indoor=True,rows=rows,ents=[
  dict(type='shrine',x=5,y=14,ability='dash'),
]))
# ── c_teahouse: чайхана
rows=[H*30,H*30,H*30]+[box()]*8+[D+D*28+H]*4+[H*13+D*4+H*13]*2
R.append(dict(id='c_teahouse',zone='city',name='Чайхана «Сомон»',x=5,y=5,indoor=True,rows=rows,ents=[
  dict(type='save',x=6,y=14),
  dict(type='npc',x=22,y=14,id='bobo'),
]))
# ── c_underpass: подземный переход
rows=[H*43+D*4+H*13, H+D*42+'===='+D*12+H, H+D*58+H, H+D*47+'====='+D*6+H, H+D*58+H, H+D*58+H,
 H+D*39+'====='+D*14+H, H+D*58+H, H+D*58+H, H+D*46+'====='+D*7+H, H+D*58+H,
 D+D*58+H, D+D*38+'====='+D*15+H, D+D*58+H, D+D*15+'c'+D*14+'h'+D*27+H, H*60, H*60]
R.append(dict(id='c_underpass',zone='city',name='Подземный переход',x=4,y=6,w=2,h=1,indoor=True,rows=rows,ents=[
  dict(type='neon',x=20,y=10,w=4,word='ВЫХОД',color='#3fe0d0',period=150),
]))
# ── c_boss: арена Аждаҳо
rows=[H*60]*3+[H+D*58+H]*5
rows.append(H+D*26+'======'+D*26+H)
rows += [H+D*58+H]*2
rows.append(D+D*9+'====='+D*30+'====='+D*9+D)
rows += [D*60]*3+[H*60]*2
R.append(dict(id='c_boss',zone='city',name='Площадь вывесок',x=2,y=6,w=2,h=1,boss='serpent',music='boss1',rows=rows,ents=[
  dict(type='boss',x=30,y=14,boss='serpent'),
  dict(type='gate',x=58,y=11,h=4,flag='boss:serpent'),
  dict(type='gate',x=1,y=11,h=4,flag='c_depot_gate'),
  dict(type='lever',x=4,y=14,flag='c_depot_gate'),
]))
# ── c_depot: автобусное депо
rows=[H*30]*3+[box()]*7+[H+D*5+'$'+D*22+H, D*4+'====='+D*21, D*30, D*30, D*22+'c'+D*7, H*13+D*4+H*13, H*13+D*4+H*13]
# fix: строка 10 — монеты, 11 — платформа
R.append(dict(id='c_depot',zone='city',name='Депо',x=1,y=6,indoor=True,rows=rows,ents=[
  dict(type='gate',x=13,y=15,w=4,h=1,flag='k_hatch',style='bars'),
]))
# ── c_sewer: коллектор
rows=[H*13+D*4+H*13, H+D*12+'===='+D*12+H, box(), H+D*14+'====='+D*9+H, box(), box(),
 H+D*21+'====='+D*2+H, box(), box(), H+D*16+'====='+D*7+H, box(),
 H+D*29, H+D*21+'====='+D*2+D, H+D*29, H+D*4+'wwwwww'+D*19, H*30, H*30]
R.append(dict(id='c_sewer',zone='city',name='Коллектор',x=0,y=6,indoor=True,rows=rows,ents=[
  dict(type='enemy',kind='bat',x=8,y=3),
]))
emit('CITY', R, OUT + 'city.ts')
print(len(R),'rooms')
