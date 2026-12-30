import { EXPEDITION } from '../world/expedition';
import { allRooms } from '../world/world';
import { ZONES } from '../world/zones';

/** Optional DOM catalogue for the atlas document only. */
export function installAtlasPicker(): void {
  if (document.getElementById('atlas-picker')) return;
  const rooms = allRooms();
  const authored = new Set(EXPEDITION.map(room => room.id));
  const playable = authored.size;
  const style = document.createElement('style');
  style.textContent = `
    #atlas-picker,#atlas-catalogue{font:13px/1.45 system-ui,sans-serif;color:#eee6dc;box-sizing:border-box}
    #atlas-picker{position:fixed;top:max(5px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);z-index:30;border:1px solid #716253;border-radius:16px;padding:5px 12px;background:#231f2dec;cursor:pointer;touch-action:manipulation}
    #atlas-catalogue{width:min(680px,94vw);max-height:85dvh;padding:18px;border:1px solid #716253;border-radius:15px;background:#211d2b;box-shadow:0 18px 80px #0009;overflow:auto;overscroll-behavior:contain;touch-action:pan-y}
    #atlas-catalogue::backdrop{background:#080610ba}
    #atlas-catalogue header{display:flex;align-items:center;gap:12px;justify-content:space-between}
    #atlas-catalogue h2{font-size:19px;margin:0}#atlas-catalogue h3{font-size:14px;color:#d8ba93;margin:20px 0 8px}
    #atlas-catalogue p{color:#b8abbc;margin:8px 0 14px}
    #atlas-catalogue button,#atlas-catalogue input,#atlas-catalogue a{font:inherit;box-sizing:border-box;touch-action:manipulation}
    #atlas-catalogue button{min-width:44px;min-height:44px;border:1px solid #625365;border-radius:9px;color:#eee6dc;background:#302837;cursor:pointer}
    #atlas-catalogue input{display:block;width:100%;padding:12px;border:1px solid #625365;border-radius:9px;color:#fff;background:#171420;user-select:text;touch-action:auto}
    #atlas-catalogue a{color:#ead6b5;text-decoration:none}
    #atlas-catalogue .atlas-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(185px,1fr));gap:7px}
    #atlas-catalogue .atlas-room{display:block;min-height:61px;padding:9px 11px;border:1px solid #44384e;border-radius:8px;background:#292332}
    #atlas-catalogue .atlas-room small{display:block;color:#a89bae;font-size:11px;overflow-wrap:anywhere}
    #atlas-catalogue .atlas-room[data-playable=true]{border-color:#41675f}
    #atlas-catalogue .atlas-room[aria-current=page]{outline:2px solid #d2ad78;outline-offset:-2px}
    #atlas-catalogue :focus-visible,#atlas-picker:focus-visible{outline:2px solid #e7bf80;outline-offset:2px}
    #atlas-catalogue footer{margin-top:20px;padding-top:12px;border-top:1px solid #44384e}
    #atlas-catalogue a:hover{background:#3c3144}
  `;
  document.head.append(style);
  const trigger = document.createElement('button');
  trigger.id = 'atlas-picker';
  trigger.type = 'button';
  trigger.textContent = `Макет · ${rooms.length}`;
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.setAttribute('aria-controls', 'atlas-catalogue');
  const dialog = document.createElement('dialog');
  dialog.id = 'atlas-catalogue';
  dialog.setAttribute('aria-labelledby', 'atlas-heading');
  const header = document.createElement('header');
  const title = document.createElement('h2');
  title.id = 'atlas-heading';
  title.textContent = 'Атлас мира';
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = '×';
  close.setAttribute('aria-label', 'Закрыть каталог');
  header.append(title, close);
  const description = document.createElement('p');
  description.textContent = `${playable} игровых комнат · ${rooms.length - playable} заготовок. Выберите комнату для просмотра.`;
  const search = document.createElement('input');
  search.type = 'search';
  search.placeholder = 'Название или id комнаты';
  search.setAttribute('aria-label', 'Найти комнату');
  search.autocomplete = 'off';
  const results = document.createElement('div');
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  const footer = document.createElement('footer');
  const back = document.createElement('a');
  back.textContent = 'Вернуться в экспедицию →';
  // Discard atlas/debug room parameters when returning to the playable campaign.
  const expeditionURL = new URL(location.href);
  expeditionURL.search = '?world=expedition';
  expeditionURL.hash = '';
  back.href = expeditionURL.href;
  footer.append(back);
  dialog.append(header, description, search, status, results, footer);
  const params = new URLSearchParams(location.search);
  const current = params.get('room') ?? 'c_roof';
  function render(): void {
    const query = search.value.trim().toLocaleLowerCase();
    const filtered = rooms.filter(room => `${room.name ?? ''} ${room.id}`.toLocaleLowerCase().includes(query));
    results.replaceChildren();
    status.textContent = query ? `Найдено: ${filtered.length}` : '';
    const zones = [...new Set(filtered.map(room => room.zone))];
    for (const zone of zones) {
      const group = filtered.filter(room => room.zone === zone);
      const heading = document.createElement('h3');
      heading.textContent = `${ZONES[zone]?.name ?? zone} · ${group.length}`;
      const grid = document.createElement('div');
      grid.className = 'atlas-grid';
      for (const room of group) {
        const link = document.createElement('a');
        link.className = 'atlas-room';
        link.dataset.playable = String(authored.has(room.id));
        const url = new URL(location.href);
        url.search = new URLSearchParams({ world: 'atlas', room: room.id }).toString();
        if (import.meta.env.DEV && params.get('pack') === 'draft') url.searchParams.set('pack', 'draft');
        url.hash = '';
        link.href = url.href;
        link.textContent = room.name || room.id;
        if (current === room.id) link.setAttribute('aria-current', 'page');
        const detail = document.createElement('small');
        detail.textContent = `${room.id} · ${authored.has(room.id) ? 'Игровая' : 'Макет'}`;
        link.append(detail);
        grid.append(link);
      }
      results.append(heading, grid);
    }
  }
  search.addEventListener('input', render);
  // Keep typing, scrolling and touch interaction inside the native modal.
  for (const target of [trigger, dialog]) {
    for (const event of ['keydown', 'keyup', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'touchmove', 'wheel']) {
      target.addEventListener(event, e => e.stopPropagation());
    }
  }
  trigger.addEventListener('click', e => {
    e.stopPropagation();
    window.dispatchEvent(new Event('blur'));
    render();
    dialog.showModal();
    search.focus();
  });
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {
    e.stopPropagation();
    if (e.target === dialog) {
      const bounds = dialog.getBoundingClientRect();
      if (e.clientX < bounds.left || e.clientX > bounds.right || e.clientY < bounds.top || e.clientY > bounds.bottom) dialog.close();
    }
  });
  dialog.addEventListener('close', () => trigger.blur());
  document.body.append(trigger, dialog);
}
