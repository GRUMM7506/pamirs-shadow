import os
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'world', 'rooms') + os.sep
from kit import Room
from emit import emit
R=[]
Z='caves'
W='~'
def stair_std(r, c=0):
    r.stair(c, [(c*30+14,3,5),(c*30+9,6,5),(c*30+15,9,5),(c*30+20,12,5)])

# k_entry: вход в пещеры
r=Room('k_entry',Z,-5,7,name='Устье пещер',top=[0],right=[0],bottom=[0])
stair_std(r,0)
r.fill(13,15,16,15,'=')
r.ent('save',5,14)
r.ent('sign',24,14,text='Фанские пещеры. Береги свет.')
R.append(r.done())

# k_crystal: кристальный ход
r=Room('k_crystal',Z,-4,7,w=2,name='Кристальный ход',left=[0],right=[0],bottom=[0])
r.fill(13,15,16,15,'=')
r.fill(22,12,26,14); r.fill(34,11,38,14); r.plat(28,8,4)
r.put(24,11,'C'); r.put(36,10,'C'); r.put(50,13,'C')
r.put(30,14,'q'); r.put(45,14,'q'); r.put(10,6,'v')
R.append(r.done())

# k_drip: капель
r=Room('k_drip',Z,-2,7,name='Капель',left=[0],right=[(0,(10,13))])
r.fill(10,14,19,14,'^'); r.fill(20,14,28,14)
r.plat(11,12,3); r.plat(14,9,3); r.plat(17,12,3)
r.put(15,8,'$'); r.put(5,14,'q')
r.ent('rocks',11,1,w=8,every=95)
R.append(r.done())

# k_pool: подземное озеро
r=Room('k_pool',Z,-1,7,w=2,name='Подземное озеро',left=[(0,(10,13))],right=[(0,(10,13))],bottom=[1])
r.fill(1,14,58,15); r.fill(8,14,40,15,W); r.fill(43,14,46,15,'.')
r.fill(20,13,24,15); r.fill(30,13,32,15)
r.plat(25,10,4); r.put(27,9,'*')
r.put(14,15,'f'); r.put(37,15,'j')
r.put(52,13,'q')
r.ent('sign',3,13,text='Вода чёрная, но не злая.')
R.append(r.done())

# k_exit: шахта наверх в депо — только с двойным прыжком
r=Room('k_exit',Z,1,7,name='Старая шахта',top=[0],left=[(0,(10,13))])
r.fill(1,14,8,14)
r.plat(13,1,4)
r.plat(14,4,4)
r.ent('lever',16,3,flag='k_hatch')
r.fill(16,10,28,14)
r.plat(10,12,4)
r.ent('sign',4,13,text='Наверху — город. Высоко. Люк заперт снизу.')
R.append(r.done())

# k_bats: гнездо летучих мышей
r=Room('k_bats',Z,-6,8,w=2,name='Мышиный зал',top=[1],right=[0])
r.stair(1,[(44,3,5),(39,6,5),(45,9,5),(50,12,5)])
r.fill(10,12,16,14); r.fill(24,12,28,14)
r.put(12,11,'$'); r.put(8,3,'v'); r.put(20,4,'v'); r.put(32,5,'v')
r.ent('npc',4,14,id='spelunker')
R.append(r.done())

# k_maze: развилка
r=Room('k_maze',Z,-4,8,name='Развилка',top=[0],left=[0],right=[0],bottom=[0])
stair_std(r,0)
r.fill(13,15,16,15,'=')
r.put(6,14,'u')
R.append(r.done())

# k_shrine: святилище двух крыльев
r=Room('k_shrine',Z,-3,8,name='Святилище крыльев',left=[0],right=[0])
r.fill(10,12,19,14); r.ent('shrine',14,11,ability='double')
r.ent('crystal',4,13)
r.ent('hint',20,11,w=4,h=4,text='В прыжке — ещё раз {jump}',need='double')
R.append(r.done())

# k_glow: светлячковый грот
r=Room('k_glow',Z,-2,8,w=2,name='Светлячковый грот',left=[0],right=[0],bottom=[1])
r.fill(43,15,46,15,'=')
r.fill(14,12,20,14); r.fill(30,12,34,14)
r.plat(22,9,5); r.put(24,8,'$')
r.put(10,14,'i'); r.put(40,14,'i')
r.ent('fresco',52,14,id='caves_glow')
R.append(r.done())

# k_chasm: расщелина (вверх — к озеру)
r=Room('k_chasm',Z,0,8,name='Расщелина',left=[0],top=[0])
r.stair(0,[(14,3,5),(9,6,5),(15,9,5),(20,12,5)])
r.put(24,14,'q')
R.append(r.done())

# k_boss: сердце тьмы
r=Room('k_boss',Z,-2,9,w=2,name='Сердце тьмы',top=[1],left=[0],boss='dark',music='boss5',dark=0.97)
r.stair(1,[(44,3,5),(39,6,5),(45,9,5),(50,12,5)])
r.plat(10,11,6); r.plat(24,8,6)
r.ent('boss',28,14,boss='dark')
r.ent('gate',1,11,h=4,flag='boss:dark')
R.append(r.done())

# k_root: корни гор
r=Room('k_root',Z,-4,9,w=2,name='Корни гор',top=[0],right=[0])
stair_std(r,0)
r.fill(30,12,35,14); r.plat(37,9,4); r.put(39,8,'+')
r.put(25,14,'u'); r.put(48,14,'q')
R.append(r.done())

emit('CAVES', R, OUT + 'caves.ts')
print(len(R),'rooms')
