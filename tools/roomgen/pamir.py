import os
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'world', 'rooms') + os.sep
from kit import Room
from emit import emit
R=[]
Z='pamir'
def stair_std(r, c=0):
    r.stair(c, [(c*30+14,3,5),(c*30+9,6,5),(c*30+15,9,5),(c*30+20,12,5)])

# p_road: начало тракта (слева — башня города)
r=Room('p_road',Z,6,4,name='Памирский тракт',left=[(0,(1,6))],right=[0],top=[0])
r.fill(1,7,6,14)
r.plat(8,10,4)
stair_std(r,0)
r.put(22,14,'y')
r.ent('sign',3,6,text='Памирский тракт. Дальше — только небо.')
R.append(r.done())

# p_kishlak: кишлак, чайхана
r=Room('p_kishlak',Z,7,4,name='Кишлак Мургаб',left=[0])
r.ent('save',8,14); r.ent('npc',20,14,id='chopon')
r.fill(24,11,28,14); r.put(26,10,'$')
R.append(r.done())

# p_ice: ледяной склон
r=Room('p_ice',Z,6,3,w=2,name='Ледяной склон',bottom=[0],right=[0],top=[1])
r.stair(1,[(44,3,5),(39,6,5),(45,9,5),(50,12,5)])
r.fill(18,13,40,14,'I'); r.fill(18,12,22,12,'I'); r.fill(30,11,34,12,'I')
r.put(26,12,'y'); r.put(48,14,'y')
r.ent('hint',20,9,w=4,h=3,text='Лёд скользкий. Тормози заранее.')
R.append(r.done())

# p_wind: ветреный уступ (ветер дует влево)
r=Room('p_wind',Z,8,3,name='Ветреный уступ',left=[0],top=[0],wind=-0.35)
stair_std(r,0)
r.put(6,3,'e')
R.append(r.done())

# p_shrine: святилище крюка
r=Room('p_shrine',Z,8,2,name='Святилище крюка',bottom=[0],left=[0])
r.fill(13,15,16,15,'=')
r.fill(20,12,26,14); r.ent('shrine',23,11,ability='hook')
r.ent('anchor',8,5)
r.ent('hint',4,9,w=6,h=5,text='{dash} у светящейся точки — крюк',need='hook')
r.fill(1,1,4,8); r.put(2,9,'$')
R.append(r.done())

# p_glacier: ледник
r=Room('p_glacier',Z,6,2,w=2,name='Ледник',right=[0],bottom=[1],top=[0])
stair_std(r,0)
r.fill(43,15,46,15,'=')
r.fill(30,13,40,14,'I'); r.plat(34,9,5)
r.put(36,8,'*')
r.put(24,14,'y'); r.put(50,6,'e')
R.append(r.done())

# p_camp: лагерь альпинистов
r=Room('p_camp',Z,6,1,name='Лагерь',bottom=[0],right=[0])
r.fill(13,15,16,15,'=')
r.ent('save',6,14); r.ent('npc',22,14,id='alpinist')
R.append(r.done())

# p_bridge: пропасть с точками для крюка
r=Room('p_bridge',Z,7,1,name='Пропасть',left=[0],top=[0])
r.fill(5,15,26,15,'^'); r.fill(5,11,26,14,'.')
r.fill(1,11,4,14,'.'); r.fill(1,15,4,15)
r.fill(27,4,28,14)
r.plat(13,1,4)
for x,y in [(7,9),(12,7),(16,3)]: r.ent('anchor',x,y)
r.put(14,10,'e')
R.append(r.done())

# p_peak: вершина — арена Барса
r=Room('p_peak',Z,6,0,w=2,name='Пик',bottom=[1],right=[0],sky=True,boss='leopard',music='boss6',wind=-0.2)
r.fill(43,15,46,15,'=')
r.plat(12,10,6); r.plat(40,10,6); r.plat(26,7,8)
r.ent('boss',30,14,boss='leopard')
r.ent('gate',58,11,h=4,flag='boss:leopard')
R.append(r.done())

# p_star: обсерватория
r=Room('p_star',Z,8,0,name='Обсерватория',left=[0],sky=True)
r.fill(18,9,28,14); r.plat(10,11,4)
r.ent('npc',22,8,id='astronom'); r.ent('fresco',26,8,id='pamir_star')
r.put(4,14,'*')
R.append(r.done())

emit('PAMIR', R, OUT + 'pamir.ts')
print(len(R),'rooms')
