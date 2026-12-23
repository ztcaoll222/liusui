<script setup lang="ts">
import { computed } from 'vue'
import { dateTime } from './time'
import { benchmarks, games, kugou } from './catalog'
import { SINGLE_CHANCE, FIRST_RENEWAL } from './lottery'
import type { Snapshot } from './types'

const props = defineProps<{ snapshot: Snapshot }>()
const poolCount = computed(() => new Set(props.snapshot.events.filter(e => e.kind === 'pool').map(e => e.id)).size)
</script>

<template>
  <div class="rules">
    <p class="notice"><b>欢迎光临世界尽头的酒馆。</b>这本账由假面愚者轮流记。左桌负责报喜，右桌负责唱衰。你问谁当裁判？等我换张面具。</p>
    <h3>今晚谁演主角？</h3>
    <p>以北京时间为准。国区 App Store 发版、已确认的国服大版本上线，或收录的卡池开放，都会触发冲榜。每天首次发版、首次换池各算一次，同款游戏只占一席。</p>
    <h3>超抖了吗？没超就往下看</h3>
    <p>抖音默认第一。单独发版或换池有 {{ SINGLE_CHANCE * 100 }}% 的机会超抖 3 小时。同日两项凑齐，过了酷狗就能超抖。已经在超的，秒表接着走。</p>
    <p>满 3 小时，有 {{ FIRST_RENEWAL * 100 }}% 的机会续到 6 小时。接着挑战 12、24 小时，每次先从上次的概率里随机扣掉一部分，再抽一次。阿哈只减不加，刷新也不给重掷。</p>
    <table class="duels thresholds">
      <thead><tr><th>守榜应用</th><th>默认</th><th>单项</th><th>两项</th></tr></thead>
      <tbody>
        <tr v-for="app in benchmarks" :key="app.id">
          <td>{{ app.name }}<small>{{ app.tag }}</small></td><td>#{{ app.baseRank }}</td>
          <td>{{ app === kugou ? '到零点' : app.singleHours + ' 小时' }}</td>
          <td>{{ app === kugou ? '到零点' : app.comboHours + ' 小时' }}</td>
        </tr>
      </tbody>
    </table>
    <p>表中是起步时长。其他应用从第二项发生时重新算，通常到零点结算。只要还在超抖，就一定排在它们前面。榜上只标最高一档，点开详情能看各档计时。</p>
    <h3>两桌都赢了，谁坐主位？</h3>
    <p>同档的游戏每 10 分钟抽签排一次，守榜应用依次顺延。金额每 3 秒更新，涨跌和走势由同一套模拟计算。守榜应用自己更新不冲榜，也不飞榜。</p>
    <h3>没人上台，酒馆也得开门</h3>
    <p>当天还没有游戏更新或换池时，原神、崩坏：星穹铁道、绝区零和鸣潮轮流坐前排的游戏席，不计超车。昨日冲榜的照常飞榜。首个更新一到，值班结束。</p>
    <h3>买量一停，连夜飞榜</h3>
    <p>昨天冲榜的游戏，今天按昨收回落 10 位。零点还在超抖就先续杯，等这轮结束再掉。只有昨晚冲上榜首并守到收盘，今天掉到第 11 名，酒保才挂出「即将飞榜」。今天再发版或换池就撤牌，重新冲榜。箭头对比昨收，买量纯属玩笑。</p>
    <h3>数字精确到元，误差不设上限</h3>
    <p>本酒馆先排座次，再填账单。至于谁付的钱，按惯例，记在下一位开拓者账上。</p>
    <p>本站是《崩坏：星穹铁道》玩家同人作品，仅供娱乐。金额、涨跌、曲线和快讯均为虚构，未接入支付、七麦或厂商营收数据。</p>
    <h3>账是编的，戏单从哪儿来？</h3>
    <p>跟踪 {{ games.length }} 款游戏的 iOS 版本，当前 {{ poolCount }} 款有近期或未来卡池记录。卡池来自公告、社区 Wiki 和日历，可能漏收或延迟。维护后开启的卡池时间可能是推算值。未收录的游戏内热更新不触发榜单。</p>
    <p>GitHub Actions 每半小时检查汇总数据，约两小时检查各家公告与 Wiki，约六小时补查 TapTap。下方为最近成功同步时间。</p>
    <ul class="sources">
      <li><a href="https://performance-partners.apple.com/search-api" target="_blank" rel="noreferrer">国区 App Store</a><time>{{ snapshot.versionsAt ? dateTime(snapshot.versionsAt) : '待更新' }}</time></li>
      <li><a href="https://www.gameg.site/" target="_blank" rel="noreferrer">二游版本活动时间表</a><time>{{ snapshot.timelineAt ? dateTime(snapshot.timelineAt) : '待更新' }}</time></li>
      <li><a href="https://github.com/EastMG/dsh-gacha-calendar" target="_blank" rel="noreferrer">游戏公告与 Wiki</a><time>{{ snapshot.calendarAt ? dateTime(snapshot.calendarAt) : '待更新' }}</time></li>
      <li><a href="https://www.taptap.cn/" target="_blank" rel="noreferrer">TapTap 官方公告</a><time>{{ snapshot.officialAt ? dateTime(snapshot.officialAt) : '待更新' }}</time></li>
    </ul>
  </div>
</template>
