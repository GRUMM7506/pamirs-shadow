import os
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'world', 'rooms') + os.sep
from kit import Room
from emit import emit
R=[]
Z='lake'
W='~'
def stair_std(r, c=0):
    r.stair(c, [(c*30+14,3,5),(c*30+9,6,5),(c*30+15,9,5),(c*30+20,12,5)])

# l_shore: берег, чайхана (справа — перевал Варзоба)
r=Room('l_shore',Z,1,0,name='Берег',left=[(0,'mid')],right=[0],bottom=[0],sky=True)
r.fill(1,12,15,14,W); r.fill(13,15,16,16,W)
r.fill(16,12,18,14)
r.plat(1,11,15)
r.ent('save',24,14)
r.ent('sign',20,14,text='Искандеркуль. Вода тут холоднее тайны.')
R.append(r.done())

# l_cliffs: острова над водой
r=Room('l_cliffs',Z,0,0,name='Скалистый берег',left=[(0,'mid')],right=[(0,'mid')],sky=True)
r.fill(1,12,28,15,W)
for (a,b,top) in [(1,4,11),(9,11,11),(15,17,10),(21,22,11),(25,28,11)]:
    r.fill(a,top,b,15)
r.put(16,9,'$'); r.put(13,14,'f'); r.put(19,15,'f')
R.append(r.done())

# l_village: рыбацкая деревня
r=Room('l_village',Z,-1,0,name='Деревня',left=[(0,'mid')],right=[(0,'mid')],sky=True)
r.fill(1,11,28,15)
r.plat(10,7,6); r.put(12,6,'$')
r.ent('npc',7,10,id='kampir'); r.ent('npc',22,10,id='bolo')
R.append(r.done())

# l_pier: пирс и колодец вниз
r=Room('l_pier',Z,-2,0,name='Пирс',right=[(0,'mid')],bottom=[0],sky=True)
r.fill(1,11,12,14); r.fill(17,12,17,15); r.fill(18,12,28,14,W)
r.plat(17,11,12)
r.put(6,10,'r')
r.ent('sign',10,10,text='Под пирсом — старый грот.')
R.append(r.done())

# l_ruinsub: грот под пирсом (справа — затопленный проход)
r=Room('l_ruinsub',Z,-2,1,name='Грот',top=[0],left=[(0,'mid')],right=[0])
r.stair(0,[(14,3,5),(9,6,5),(15,9,5),(10,12,5)])
r.fill(1,11,8,14)
r.fill(20,11,20,14); r.fill(21,11,28,14,W)
for y in range(11,15): r.put(29,y,W)
r.put(4,10,'$')
R.append(r.done())

# l_cave: святилище пловца
r=Room('l_cave',Z,-3,1,name='Пещера пловца',right=[(0,'mid')],bottom=[0])
r.fill(1,11,8,14); r.fill(21,11,28,14)
r.fill(9,11,20,14,W); r.fill(13,15,16,16,W)
r.ent('shrine',25,10,ability='swim')
r.ent('sign',22,10,text='Озеро помнит пловцов.')
R.append(r.done())

# l_tunnel: подводный тоннель, выход к руинам (после Наҳанга)
r=Room('l_tunnel',Z,-3,2,name='Подводный ход',top=[0],left=[(0,(1,3))],right=[0])
r.fill(1,1,28,14)
r.fill(1,1,4,3,'.')
r.fill(5,1,24,4,'.'); r.fill(5,5,24,12,W)
r.fill(12,1,12,4); r.fill(17,1,17,4); r.fill(13,0,16,4,W)
r.fill(25,11,28,14,W)
for y in range(11,15): r.put(29,y,W)
r.fill(18,13,24,14,W)
r.ent('gate',2,1,h=3,flag='all:boss:nahang',style='stone')
r.put(8,3,'$')
R.append(r.done())

# l_wreck: затонувший катер
r=Room('l_wreck',Z,-2,2,name='Затонувший катер',left=[0],right=[0])
r.fill(1,4,28,14,W)
for y in range(11,15): r.put(0,y,W); r.put(29,y,W)
r.fill(9,10,20,10); r.fill(9,11,9,12); r.fill(20,11,20,14)
r.put(15,13,'*')
r.put(6,8,'j'); r.put(24,9,'f')
r.fill(1,1,28,1); r.fill(1,2,6,3); r.fill(23,2,28,3)
R.append(r.done())

# l_reeds: камыши
r=Room('l_reeds',Z,-1,1,name='Камыши',left=[0],right=[0])
r.fill(1,7,28,14,W)
for y in range(11,15): r.put(0,y,W); r.put(29,y,W)
r.plat(5,6,3); r.plat(13,6,3); r.plat(21,6,3)
r.put(14,5,'$'); r.put(9,11,'j'); r.put(20,12,'f')
R.append(r.done())

# l_shallows: отмели (сверху — берег, снизу — глубина)
r=Room('l_shallows',Z,0,1,w=2,name='Отмели',left=[0],top=[1],bottom=[0])
r.fill(1,6,58,14,W); r.fill(13,15,16,16,W)
for y in range(11,15): r.put(0,y,W)
r.fill(43,0,46,5,W); r.fill(42,1,42,5); r.fill(47,1,47,5)
r.fill(24,5,29,8); r.put(26,4,'+')
r.fill(50,5,56,8)
r.put(10,10,'j'); r.put(35,12,'f'); r.put(52,11,'j')
R.append(r.done())

# l_deep: глубина — арена Наҳанга
r=Room('l_deep',Z,-1,2,w=2,name='Глубина',left=[0],top=[1],boss='nahang',music='boss3')
r.fill(1,4,58,14,W)
for y in range(11,15): r.put(0,y,W)
r.fill(43,0,46,3,W); r.fill(42,1,42,3); r.fill(47,1,47,3)
r.fill(14,9,18,10); r.fill(40,8,44,9)
r.ent('boss',30,12,boss='nahang')
r.ent('gate',1,11,h=4,flag='boss:nahang')
R.append(r.done())

emit('LAKE', R, OUT + 'lake.ts')
print(len(R),'rooms')
