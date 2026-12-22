<script setup lang="ts">
import { computed } from 'vue'
import { dateTime } from './time'
import { games } from './catalog'
import type { Snapshot } from './types'

const props = defineProps<{ snapshot: Snapshot }>()
const poolCount = computed(() => new Set(props.snapshot.events.filter(e => e.kind === 'pool').map(e => e.id)).size)
</script>

<template>
  <div class="rules">
    <p class="notice"><b>仅供娱乐。</b>本榜未接入支付、七麦或厂商营收数据。金额、涨跌、曲线和快讯全部虚构。</p>
    <h3>谁更新，谁登顶</h3>
    <p>以北京时间为准。国区 App Store 发布新客户端，或已收录的国服卡池到达开放时间，游戏就置顶至当天结束。同一款游戏只占一席，换池不需要先发版本。</p>
    <h3>都赢了，谁排第一？</h3>
    <p>同日撞车的游戏共同置顶，每 10 分钟随机排一次顺序。其他游戏按模拟流水降序排列。金额每 3 秒更新，涨跌和走势也由同一套模拟计算。</p>
    <h3>数字精确到元，误差不设上限</h3>
    <p>本榜采用先确定名次、再补齐流水的统计方法，彻底解决了实际收入干扰榜单公正性的问题。</p>
    <h3>排期从哪里来？</h3>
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
