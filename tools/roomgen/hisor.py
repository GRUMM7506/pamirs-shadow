import os
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'world', 'rooms') + os.sep
from kit import Room
from emit import emit
R=[]
Z='hisor'
def stair_std(r, c=0):
    r.stair(c, [(c*30+14,3,5),(c*30+9,6,5),(c*30+15,9,5),(c*30+20,12,5)])

# h_gate: ворота крепости
r=Room('h_gate',Z,-1,5,name='Ворота Хисора',right=[0],left=[0],bottom=[0],sky=True)
r.ent('gate',13,15,w=4,h=1,flag='h_hatch',style='bars')
r.ent('save',22,14); r.ent('npc',6,14,id='guard')
r.ent('sign',25,14,text='Хисор. Здесь тень ждёт хозяина.')
R.append(r.done())

# h_wall: крепостная стена — крюк и рывок над шипами
r=Room('h_wall',Z,-2,5,name='Крепостная стена',right=[0],left=[(0,'high')],sky=True)
r.fill(1,14,22,14,'^')
r.fill(17,6,18,13); r.fill(9,4,10,13)
r.fill(1,7,5,13)
r.ent('anchor',22,6); r.ent('anchor',14,3)
r.put(25,10,'e')
R.append(r.done())

# h_tower: башня (вниз — зал)
r=Room('h_tower',Z,-3,5,name='Башня',right=[(0,'high')],bottom=[0],sky=True)
r.fill(22,7,28,8)
r.stair(0,[(14,3,5),(19,6,3),(15,9,5),(20,12,5)])
r.fill(13,1,16,1,'.')
r.fill(13,15,16,15,'=')
r.put(8,14,'K'); r.put(24,6,'$')
R.append(r.done())

# h_hall: тёмный зал с тремя лампами и големом
r=Room('h_hall',Z,-3,6,name='Тёмный зал',top=[0],right=[0],dark=0.92)
stair_std(r,0)
r.ent('lamp',3,13,flag='hall',need=3); r.ent('lamp',26,5,flag='hall',need=3); r.ent('lamp',4,5,flag='hall',need=3)
r.plat(1,6,5); r.plat(24,6,5)
r.ent('gate',28,11,h=4,flag='hall:open',style='light')
r.put(20,14,'G')
R.append(r.done())

# h_dungeon: подземелье — вода и шипы
r=Room('h_dungeon',Z,-2,6,name='Подземелье',left=[0],right=[0])
r.fill(6,12,23,14,'~'); r.fill(6,11,23,11,'.')
r.fill(12,8,13,11); r.fill(18,8,19,11)
r.fill(12,7,19,7,'^')
r.put(10,13,'f'); r.put(21,13,'j')
r.ent('fresco',3,14,id='hisor_dungeon')
R.append(r.done())

# h_throne: тронный зал — Тень Памира
r=Room('h_throne',Z,-1,6,name='Тронный зал',left=[0],top=[0],boss='shadow',music='final',dark=0.6)
r.stair(0,[(14,3,5),(19,6,5),(13,9,5),(19,12,4)])
r.ent('lever',15,0,flag='h_hatch')
r.plat(4,10,4)
r.ent('boss',10,14,boss='shadow')
r.ent('gate',1,11,h=4,flag='boss:shadow')
R.append(r.done())

emit('HISOR', R, OUT + 'hisor.ts')
print(len(R),'rooms')
