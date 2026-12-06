import os
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'src', 'world', 'rooms') + os.sep
from kit import Room
from emit import emit
R=[]
Z='ruins'
def stair_std(r, c=0):
    r.stair(c, [(c*30+14,3,5),(c*30+9,6,5),(c*30+15,9,5),(c*30+20,12,5)])

# r_stair: спуск от подводного хода
r=Room('r_stair',Z,-4,2,name='Ступени',right=[(0,(1,3))],left=[0],bottom=[0],sky=True)
r.fill(1,0,28,0,'.'); r.put(29,0,'#')
r.fill(19,4,28,5)
r.plat(13,6,5); r.plat(7,9,5); r.plat(3,12,5)
r.put(23,3,'c')
r.ent('sign',25,3,text='Панджакент. Город, который помнит огонь.')
R.append(r.done())

# r_watch: дозорная башня
r=Room('r_watch',Z,-5,2,name='Дозорная башня',right=[0],sky=True)
r.fill(1,0,28,0,'.')
r.fill(1,1,3,14)
r.plat(20,12,5); r.plat(13,9,5); r.plat(7,6,5); r.plat(13,3,4)
r.put(14,2,'+'); r.ent('fresco',9,5,id='ruins_watch')
r.put(16,8,'v'); r.put(9,5,'.')
R.append(r.done())

# r_hall1: колонный зал
r=Room('r_hall1',Z,-5,3,w=2,name='Колонный зал',top=[1],left=[0],bottom=[0,1])
stair_std(r,1)
for cx in (6,22,36,54):
    r.fill(cx,4,cx+1,9)
r.fill(1,1,58,2)
r.vdoor(1,1); r.vdoor(1,2)
r.put(28,14,'a'); r.put(8,14,'c')
R.append(r.done())

# r_shrine: святилище огня (чирог)
r=Room('r_shrine',Z,-4,4,name='Святилище огня',top=[0],bottom=[0])
stair_std(r,0)
r.fill(4,12,9,14); r.ent('shrine',6,11,ability='light')
r.ent('sign',22,14,text='Свет чирога будит старые лампы.')
R.append(r.done())

# r_well: тёмный колодец (лампа открывает дверь налево)
r=Room('r_well',Z,-4,5,name='Колодец',top=[0],left=[0],dark=0.85)
stair_std(r,0)
r.ent('lamp',24,13,flag='well',need=1)
r.ent('gate',1,11,h=4,flag='well:open',style='light')
r.ent('hint',20,11,w=6,h=4,text='Зажги лампу: держи {light}',need='light')
R.append(r.done())

# r_court: двор
r=Room('r_court',Z,-6,3,name='Двор',right=[0],left=[0],bottom=[0],sky=True)
r.fill(1,0,28,0,'.')
r.fill(5,10,9,14); r.fill(20,10,24,14)
r.plat(11,8,8); r.put(14,7,'$')
r.put(22,9,'h'); r.put(7,9,'x')
R.append(r.done())

# r_temple: храм огня, тайник за стеной
r=Room('r_temple',Z,-7,3,name='Храм огня',right=[0],sky=True)
r.fill(1,0,28,0,'.')
r.fill(1,1,8,14)
r.fill(4,11,8,14,'.'); r.put(5,14,'*')
r.ent('gate',8,11,h=4,flag='temple:open',style='light')
r.fill(12,12,16,14); r.plat(19,9,4)
r.ent('fresco',14,11,id='ruins_temple')
r.ent('lamp',21,8,flag='temple',need=1)
R.append(r.done())

# r_market: рынок согдийцев
r=Room('r_market',Z,-7,4,w=2,name='Согдийский рынок',right=[0],top=[1],bottom=[0])
r.stair(1,[(44,3,5),(39,6,5),(45,9,5),(50,12,5)])
r.plat(20,11,6); r.plat(28,8,5); r.put(30,7,'$')
r.put(24,14,'g'); r.put(35,14,'c')
r.ent('npc',6,14,id='sogdian')
R.append(r.done())

# r_frescoes: зал фресок
r=Room('r_frescoes',Z,-5,4,name='Зал фресок',top=[0],left=[0])
stair_std(r,0)
r.ent('fresco',5,14,id='ruins_hall_a'); r.ent('fresco',25,14,id='ruins_hall_b')
r.put(20,14,'a')
R.append(r.done())

# r_crypt: склеп (две лампы — дверь к арене)
r=Room('r_crypt',Z,-7,5,name='Склеп',top=[0],right=[0],dark=0.9)
stair_std(r,0)
r.ent('lamp',4,13,flag='crypt',need=2); r.ent('lamp',25,6,flag='crypt',need=2)
r.plat(22,7,6)
r.ent('gate',28,11,h=4,flag='crypt:open',style='light')
r.put(10,14,'i')
R.append(r.done())

# r_boss: арена Бронзового стража
r=Room('r_boss',Z,-6,5,w=2,name='Зал стража',left=[0],right=[0],bottom=[1],boss='bronze',music='boss4')
r.fill(43,15,46,15,'=')
r.plat(10,11,6); r.plat(44,11,6); r.plat(26,8,8)
r.ent('boss',30,14,boss='bronze')
r.ent('gate',1,11,h=4,flag='boss:bronze'); r.ent('gate',58,11,h=4,flag='boss:bronze')
R.append(r.done())

# r_deep: спуск к пещерам
r=Room('r_deep',Z,-5,6,name='Провал',top=[0],bottom=[0],dark=0.6)
r.stair(0,[(14,3,5),(19,6,5),(12,9,5),(18,12,5)])
r.fill(1,1,8,14); r.fill(23,1,28,14)
r.put(20,5,'v')
R.append(r.done())

emit('RUINS', R, OUT + 'ruins.ts')
print(len(R),'rooms')
