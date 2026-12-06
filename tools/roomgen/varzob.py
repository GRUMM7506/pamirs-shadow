import os
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'world', 'rooms') + os.sep
from kit import Room
from emit import emit
R=[]
Z='varzob'
STD=[(14,3,5),(9,6,5),(15,9,5),(20,12,5)]   # проверенная лестница к двери 13-16
def stair_std(r, c=0, mirror=False):
    pts=[(c*30+(29-x-w+1 if mirror else x), y, w) for (x,y,w) in STD]
    r.stair(c, pts)

# v_foot: подножие, вход снизу из города
r=Room('v_foot',Z,2,3,w=2,name='Подножие',top=[0],bottom=[0],right=[0])
r.stair(0,[(13,3,5),(19,6,5),(14,9,5),(20,12,5)])
r.fill(1,2,8,14)
r.fill(30,15,44,15,'#')
for x in range(30,44): r.put(x,14,'w')
r.ent('current',30,14,w=14,h=1,flow=-0.6)
r.fill(50,11,55,14); r.plat(46,12,3); r.put(53,10,'$')
r.put(38,13,'h')
r.ent('sign',24,14,text='Ущелье Варзоб. Наверх — к реке.')
R.append(r.done())

# v_camp: стоянка рыбака, чайхана
r=Room('v_camp',Z,5,3,name='Стоянка у реки',top=[0],left=[0])
stair_std(r,0,mirror=True)
r.ent('save',5,14); r.ent('npc',22,14,id='baliqchi')
R.append(r.done())

# v_gorge: камнепад, святилище удара вниз
r=Room('v_gorge',Z,4,3,name='Камнепад',left=[0],right=[0])
r.fill(3,12,7,14); r.ent('shrine',5,11,ability='pogo')
r.fill(10,14,22,14,'^')
r.ent('rocks',10,1,w=12,every=70)
r.plat(9,11,3); r.plat(14,9,4); r.plat(20,11,3)
r.put(15,8,'$')
r.ent('sign',25,14,text='Удар вниз отталкивает от шипов.')
R.append(r.done())

# v_river: река с течением
r=Room('v_river',Z,2,2,w=2,name='Река',bottom=[0],right=[0])
r.fill(1,1,58,2)
for x in range(19,40): r.put(x,14,'w')
r.ent('current',19,14,w=21,h=1,flow=-0.9)
r.plat(26,12,4); r.plat(21,10,4); r.plat(32,9,4)
r.put(34,8,'$')
r.put(8,14,'x'); r.put(52,14,'h')
r.fill(1,3,3,14); r.ent('fresco',6,14,id='varzob_river')
R.append(r.done())

# v_falls: водопад
r=Room('v_falls',Z,4,2,name='Водопад',left=[0],right=[0])
r.fill(1,1,28,2)
for x in range(11,19): r.put(x,14,'w')
r.ent('current',11,14,w=8,h=1,flow=0.7)
r.plat(4,12,4); r.plat(9,9,4); r.plat(13,6,4); r.plat(20,9,4); r.plat(24,12,4)
r.put(15,5,'*')
r.put(25,4,'v')
R.append(r.done())

# v_cliff: подъём под камнями
r=Room('v_cliff',Z,5,2,name='Обрыв',top=[0],bottom=[0],left=[0])
r.stair(0,[(14,3,5),(20,6,5),(13,9,5),(4,12,6)])
r.fill(20,13,28,14)
r.ent('rocks',18,1,w=8,every=80)
r.put(24,12,'x')
R.append(r.done())

# v_ledge: карниз, налево — мост, наверх — только по стенам
r=Room('v_ledge',Z,5,1,name='Карниз',top=[0],bottom=[0],left=[(0,'bridge')])
r.fill(1,1,12,7); r.fill(17,1,28,7)
r.plat(20,12,5); r.plat(14,9,6)
r.fill(1,13,8,14); r.put(4,12,'$')
r.ent('sign',24,14,text='Скала гладкая. Нужны цепкие руки.')
R.append(r.done())

# v_bridge: арена Дева
r=Room('v_bridge',Z,3,1,w=2,name='Мост Дева',left=[(0,'bridge')],right=[(0,'bridge')],boss='dev',music='boss2')
r.fill(1,1,58,2)
r.fill(6,15,53,15,'^'); r.fill(1,15,5,15); r.fill(54,15,58,15)
r.fill(1,13,5,14); r.fill(54,13,58,14)
r.plat(6,13,48)
r.plat(14,9,6); r.plat(40,9,6); r.plat(27,6,6)
r.ent('boss',30,12,boss='dev')
r.ent('gate',1,9,h=4,flag='boss:dev'); r.ent('gate',58,9,h=4,flag='boss:dev')
R.append(r.done())

# v_wall: святилище цепких рук, шахта наверх
r=Room('v_wall',Z,2,1,name='Расщелина',top=[0],right=[(0,'bridge')])
r.fill(1,1,12,14); r.fill(17,1,28,8); r.fill(17,9,19,10)
r.fill(20,13,28,14)
r.ent('shrine',25,12,ability='wall')
r.ent('hint',13,9,w=4,h=5,text='Прыгай от стены к стене: {jump} у стены',need='wall')
R.append(r.done())

# v_pass: перевал (налево — озеро)
r=Room('v_pass',Z,2,0,name='Перевал',bottom=[0],left=[0],right=[0],sky=True)
r.fill(1,1,28,1,'.')
r.fill(4,12,9,14); r.fill(20,11,25,14)
r.plat(11,10,4)
r.put(22,10,'h')
r.ent('sign',6,11,text='Озеро Искандеркуль — на запад.')
R.append(r.done())

# v_spring: горячий источник
r=Room('v_spring',Z,3,0,name='Горячий ключ',left=[0],right=[0],sky=True)
for x in range(9,21): r.put(x,14,'w')
r.fill(7,13,8,14); r.fill(21,13,22,14)
r.ent('npc',4,14,id='chashma'); r.ent('fresco',25,14,id='varzob_spring')
r.plat(12,10,6); r.put(14,9,'$')
R.append(r.done())

# v_top: орлиные скалы
r=Room('v_top',Z,4,0,name='Орлиные скалы',left=[0],right=[0],sky=True)
r.fill(12,8,15,14)
r.put(13,7,'*')
r.plat(7,11,3); r.fill(19,12,22,14)
r.put(20,4,'e'); r.put(7,11,'h')
R.append(r.done())

# v_eagle: гнездо (вниз — карниз)
r=Room('v_eagle',Z,5,0,name='Гнездо',left=[0],bottom=[0],sky=True)
r.fill(18,10,28,14); r.put(24,9,'$')
r.plat(10,11,3)
r.put(12,4,'e')
R.append(r.done())

emit('VARZOB', R, OUT + 'varzob.ts')
print(len(R),'rooms')
