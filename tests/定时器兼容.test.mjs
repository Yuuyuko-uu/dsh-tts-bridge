// ⭐ 1.3.5（DSH 0.4）：timer 服务改名成 `std:timer`。
//   还写 `inject: ['timer']` 的插件会一直 pending（等一个不存在的服务），整个插件不激活 ——
//   0.4.0-rc.1 上实测：`pending (waiting for service: timer)`。
//   这里要的只是「每 1.5 秒扫一次」—— 改成 Node 自带的 setInterval，不依赖宿主的服务键，
//   0.2 / 0.3 / 0.4 都能跑。清理仍然交给 ctx.effect。
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const 源 = fs.readFileSync(new URL('../lib/index.js', import.meta.url), 'utf8')
const 代码 = 源.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n')

test('inject 里不再有 timer，也不写 std:timer（两个版本都认）', () => {
  const m = /export const inject\s*=\s*\[([^\]]*)\]/.exec(代码)
  assert.ok(m, '没找到 export const inject')
  assert.ok(!/['"]timer['"]/.test(m[1]), '还注入 timer → DSH 0.4 上会一直 pending')
  assert.ok(!/['"]std:timer['"]/.test(m[1]), '别写 std:timer → 0.3 及以前没有这个服务')
  for (const s of ['webServer', 'sessions', 'sessionTitle', 'workspaceRegistry']) {
    assert.ok(m[1].includes(s), '少了 ' + s)
  }
})

test('源码里不再调用 ctx.interval / ctx.timer；扫描用 setInterval', () => {
  assert.ok(!/ctx\.interval\s*\(/.test(代码), '还有 ctx.interval(')
  assert.ok(!/ctx\.timer\b/.test(代码), '还有 ctx.timer')
  assert.ok(/setInterval\(scan,\s*1500\)/.test(代码), 'scan 应该用 setInterval 起')
})
