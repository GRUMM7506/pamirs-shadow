import { launch, newPage, startServer } from './browser';
const { server, url } = await startServer(5202);
const b = await launch();
const page = await newPage(b);
await page.goto(url + '?play=1');
await page.waitForFunction(() => (window as unknown as { __dev?: unknown }).__dev);
const r = (await page.evaluate(`window.__dev.bot('zone1', 430).trace`)) as string[];
console.log(r.join('\n'));
await b.close(); await server.close();
