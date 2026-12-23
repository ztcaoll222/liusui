<script setup lang="ts">
import { computed } from 'vue'
import { dateTime } from './time'
import { benchmarks, games, kugou } from './catalog'
import { SINGLE_CHANCE } from './board'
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
    <p>抖音默认第一。单独发版或换池，有 {{ SINGLE_CHANCE * 100 }}% 的机会超抖。同日两项凑齐，改按右栏，从第二项发生时重新算。下表各档同时计时，最迟到北京时间零点。</p>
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
    <p>比如上午 10 点发版又换池，13 点前超抖音，14 点前超腾讯视频，18 点前超网易云，22 点前超爱奇艺，零点前超酷狗。榜上只标最高一档，点开详情能看各档计时。</p>
    <h3>两桌都赢了，谁坐主位？</h3>
    <p>同档的游戏每 10 分钟抽签排一次，守榜应用依次顺延。金额每 3 秒更新，涨跌和走势由同一套模拟计算。守榜应用自己更新不冲榜，也不飞榜。</p>
    <h3>没人上台，酒馆也得开门</h3>
    <p>当天还没有游戏更新或换池时，原神、崩坏：星穹铁道、绝区零和鸣潮轮流坐前排的游戏席，不计超车。昨日冲榜的照常飞榜。首个更新一到，值班结束。</p>
    <h3>买量一停，连夜飞榜</h3>
    <p>「即将飞榜」表示明日零点会较今晚收盘下滑 10 位。昨天第一，今天第十一。当天再更新就重新冲榜。名次旁的箭头表示相对昨收的变化。此为娱乐规则，不代表实际投放情况。</p>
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
