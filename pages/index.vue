<template>
  <div class="dashboard-root">

    <!-- ── HEADER ─────────────────────────────────────────── -->
    <div class="page-header">
      <div>
        <h1 class="page-title">Operations Dashboard</h1>
        <p class="page-subtitle">
          Live · {{ today }}
          <span v-if="lastRefreshed" class="ml-2 text-slate-400">· Updated {{ lastRefreshed }}</span>
          <span v-if="realtimeActive" class="ml-2 text-emerald-500 text-[11px] font-medium flex-inline items-center gap-1">
            <span class="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse mr-1"></span>Live
          </span>
        </p>
      </div>
      <div class="flex items-center gap-2">
        <!-- Facility selector -->
        <select v-model="selectedFacility" class="qms-select text-[12.5px]" @change="onFacilityChange">
          <option value="">All Facilities</option>
          <option v-for="f in facilities" :key="f.id" :value="f.id">{{ f.name }}</option>
        </select>
        <!-- Notification bell -->
        <button class="relative btn-outline text-[13px] p-2" @click="showNotifPanel = !showNotifPanel">
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
          <span v-if="unreadCount > 0" class="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center">{{ unreadCount > 9 ? '9+' : unreadCount }}</span>
        </button>
        <!-- AI toggle -->
        <button class="btn-outline text-[13px] flex items-center gap-1.5" :class="showAI ? 'bg-blue-50 border-blue-300 text-blue-700' : ''" @click="showAI = !showAI">
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/></svg>
          AI Insights
        </button>
        <button class="btn-outline text-[13px]" :disabled="loading" @click="loadAll">
          <svg class="w-3.5 h-3.5 inline mr-1" :class="loading ? 'animate-spin' : ''" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>
          Refresh
        </button>
      </div>
    </div>

    <!-- ── NOTIFICATION PANEL ─────────────────────────────── -->
    <div v-if="showNotifPanel" class="mb-5 card border-blue-200 bg-blue-50/30">
      <div class="flex items-center justify-between mb-3">
        <h3 class="text-[13px] font-bold text-slate-700">Notifications <span class="text-blue-600">({{ unreadCount }} unread)</span></h3>
        <div class="flex gap-2">
          <button class="text-[12px] text-blue-600 hover:underline" @click="markAllRead">Mark all read</button>
          <button class="text-[12px] text-slate-400 hover:text-slate-600" @click="showNotifPanel = false">✕</button>
        </div>
      </div>
      <div v-if="!notifications.length" class="text-[12.5px] text-slate-400 text-center py-4">No notifications</div>
      <div v-for="n in notifications.slice(0, 8)" :key="n.id"
        class="flex items-start gap-3 p-2.5 rounded-xl border mb-2 last:mb-0 transition-colors"
        :class="[notifTypeClass(n.type), n.is_read ? 'opacity-60' : 'font-medium']">
        <span class="text-[15px] shrink-0 mt-0.5">{{ notifIcon(n.type) }}</span>
        <div class="flex-1 min-w-0">
          <div class="text-[12.5px] font-semibold truncate">{{ n.title }}</div>
          <div class="text-[11.5px] leading-snug mt-0.5">{{ n.message }}</div>
          <div class="text-[10.5px] opacity-60 mt-1">{{ new Date(n.created_at).toLocaleString() }}</div>
        </div>
        <div class="flex flex-col gap-1 shrink-0">
          <button v-if="!n.is_read" class="text-[10px] text-blue-600 hover:underline" @click="markRead(n.id)">Read</button>
          <button v-if="n.link" class="text-[10px] text-slate-500 hover:underline" @click="$router.push(n.link)">View →</button>
        </div>
      </div>
    </div>

    <!-- ── AI EXECUTIVE PANEL ─────────────────────────────── -->
    <div v-if="showAI" class="mb-5 rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50 p-5">
      <div class="flex items-start gap-3">
        <div class="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center shrink-0">
          <svg class="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/></svg>
        </div>
        <div class="flex-1">
          <div class="flex items-center gap-2 mb-2 flex-wrap">
            <span class="text-[13px] font-bold text-blue-800">AI Quality Intelligence — {{ facilityName }}</span>
            <span class="text-[10px] bg-blue-200 text-blue-700 px-2 py-0.5 rounded-full font-semibold">CLAUDE</span>
            <button v-if="!narratives.dashboard && !generatingAI" class="ml-auto text-[12px] text-blue-600 hover:underline font-medium" @click="runAIAnalysis">
              ⚡ Generate Full Analysis
            </button>
            <span v-if="generatingAI" class="ml-auto text-[12px] text-blue-500 flex items-center gap-1.5">
              <span class="w-2 h-2 rounded-full bg-blue-400 animate-pulse"></span>
              Analyzing…
            </span>
            <button v-if="narratives.dashboard" class="ml-auto text-[11px] text-blue-400 hover:underline" @click="clearCache(); narratives.dashboard = ''">Refresh</button>
          </div>
          <p v-if="narratives.dashboard" class="text-[13px] text-blue-700 leading-relaxed">{{ narratives.dashboard }}</p>
          <p v-else class="text-[12.5px] text-blue-400 italic">Click "Generate Full Analysis" to get Claude-powered predictive insights across all modules.</p>
        </div>
      </div>

      <!-- Risk Score Grid -->
      <div v-if="hasAnyRisk" class="mt-4 grid grid-cols-2 gap-3">
        <!-- CAPA Risks -->
        <div v-if="Object.keys(capaRisks).length" class="bg-white rounded-xl border border-blue-100 p-3">
          <div class="text-[11px] font-bold text-slate-500 uppercase tracking-wide mb-2">CAPA Risk Scores</div>
          <div v-for="(r, id) in capaRisks" :key="id" class="flex items-center gap-2 mb-2 last:mb-0">
            <span class="text-[10.5px] font-bold px-1.5 py-0.5 rounded-full shrink-0" :class="riskColor(r.level)">{{ r.level?.toUpperCase() }}</span>
            <div class="flex-1 min-w-0">
              <div class="text-[11.5px] font-semibold text-slate-700 truncate">{{ r.title ?? id }}</div>
              <div class="text-[10.5px] text-slate-400 truncate">{{ r.why }}</div>
            </div>
            <div class="shrink-0 text-right">
              <div class="text-[13px] font-bold" :class="r.score >= 75 ? 'text-red-600' : r.score >= 50 ? 'text-amber-600' : 'text-emerald-600'">{{ Math.round(r.score) }}</div>
              <div class="h-1 w-10 bg-slate-100 rounded-full mt-0.5"><div class="h-full rounded-full" :class="riskBarColor(r.score)" :style="`width:${r.score}%`"/></div>
            </div>
          </div>
        </div>
        <!-- Equipment Risks -->
        <div v-if="Object.keys(equipRisks).length" class="bg-white rounded-xl border border-blue-100 p-3">
          <div class="text-[11px] font-bold text-slate-500 uppercase tracking-wide mb-2">Equipment Risk Scores</div>
          <div v-for="(r, id) in equipRisks" :key="id" class="flex items-center gap-2 mb-2 last:mb-0">
            <span class="text-[10.5px] font-bold px-1.5 py-0.5 rounded-full shrink-0" :class="riskColor(r.level)">{{ r.level?.toUpperCase() }}</span>
            <div class="flex-1 min-w-0">
              <div class="text-[11.5px] font-semibold text-slate-700 truncate">{{ r.name ?? id }}</div>
              <div class="text-[10.5px] text-slate-400 truncate italic">{{ r.why }}</div>
              <div class="text-[10.5px] text-orange-600 mt-0.5" v-if="r.action">→ {{ r.action }}</div>
            </div>
            <div class="text-[13px] font-bold shrink-0" :class="r.score >= 75 ? 'text-red-600' : 'text-amber-600'">{{ Math.round(r.score) }}</div>
          </div>
        </div>
        <!-- Supplier Risks -->
        <div v-if="Object.keys(supplierRisks).length" class="bg-white rounded-xl border border-blue-100 p-3">
          <div class="text-[11px] font-bold text-slate-500 uppercase tracking-wide mb-2">Supplier Risk Scores</div>
          <div v-for="(r, id) in supplierRisks" :key="id" class="flex items-center gap-2 mb-2 last:mb-0">
            <span class="text-[10.5px] font-bold px-1.5 py-0.5 rounded-full shrink-0" :class="riskColor(r.level)">{{ r.level?.toUpperCase() }}</span>
            <div class="flex-1 min-w-0">
              <div class="text-[11.5px] font-semibold text-slate-700 truncate">{{ r.name ?? id }}</div>
              <div class="text-[10.5px] text-slate-400 truncate">{{ r.why }}</div>
              <div class="text-[10.5px] text-blue-600 mt-0.5">{{ r.recommendation }}</div>
            </div>
          </div>
        </div>
        <!-- Batch Risks -->
        <div v-if="Object.keys(batchRisks).length" class="bg-white rounded-xl border border-blue-100 p-3">
          <div class="text-[11px] font-bold text-slate-500 uppercase tracking-wide mb-2">Batch Risk Scores</div>
          <div v-for="(r, id) in batchRisks" :key="id" class="flex items-center gap-2 mb-2 last:mb-0">
            <span class="text-[10.5px] font-bold px-1.5 py-0.5 rounded-full shrink-0" :class="riskColor(r.level)">{{ r.level?.toUpperCase() }}</span>
            <div class="flex-1 min-w-0">
              <div class="text-[11.5px] font-semibold text-slate-700 truncate">{{ id }}</div>
              <div class="text-[10.5px] text-slate-400 truncate">{{ r.why }}</div>
            </div>
            <div class="text-[13px] font-bold shrink-0" :class="r.score >= 75 ? 'text-red-600' : 'text-amber-600'">{{ Math.round(r.score) }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- ── ALERT BANNER ───────────────────────────────────── -->
    <div v-if="alerts.length" class="mb-5 space-y-2">
      <div v-for="a in alerts" :key="a.msg"
        class="flex items-center gap-3 px-4 py-2.5 rounded-xl border text-[13px] font-medium"
        :class="a.type === 'critical' ? 'bg-red-50 border-red-200 text-red-700' : 'bg-amber-50 border-amber-200 text-amber-700'">
        <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
        {{ a.msg }}
        <button class="ml-auto underline text-[12px]" @click="$router.push(a.link)">View →</button>
      </div>
    </div>

    <!-- ── KPI ROWS ───────────────────────────────────────── -->
    <div class="grid grid-cols-4 gap-4 mb-4">
      <template v-for="k in kpiRow1" :key="k?.label"><div v-if="k" class="card cursor-pointer hover:border-blue-200 transition-all relative" @click="$router.push(k.link)">
        <div v-if="k.riskLevel" class="absolute top-2.5 right-2.5">
          <span class="text-[9px] font-bold px-1.5 py-0.5 rounded-full" :class="riskColor(k.riskLevel)">{{ k.riskLevel.toUpperCase() }}</span>
        </div>
        <div class="flex items-center justify-between mb-3">
          <div class="w-9 h-9 rounded-xl flex items-center justify-center" :class="iconBg(k.color)" v-html="k.icon"></div>
        </div>
        <div class="text-[28px] font-bold leading-none mb-1" :class="kpiNumColor(k.color, k.value, k.warnIf)">{{ k.value }}</div>
        <div class="text-[12.5px] text-slate-500">{{ k.label }}</div>
        <div v-if="k.sub" class="text-[11.5px] mt-1" :class="k.subOk ? 'text-emerald-600' : 'text-red-500'">{{ k.sub }}</div>
        <!-- Inline AI explanation -->
        <div v-if="k.aiWhy" class="mt-2 text-[11px] text-blue-600 bg-blue-50 rounded-lg px-2 py-1.5 leading-snug border border-blue-100">
          {{ k.aiWhy }}
        </div>
      </div></template>
    </div>
    <div class="grid grid-cols-4 gap-4 mb-5">
      <template v-for="k in kpiRow2" :key="k?.label"><div v-if="k" class="card cursor-pointer hover:border-blue-200 transition-all relative" @click="$router.push(k.link)">
        <div v-if="k.riskLevel" class="absolute top-2.5 right-2.5">
          <span class="text-[9px] font-bold px-1.5 py-0.5 rounded-full" :class="riskColor(k.riskLevel)">{{ k.riskLevel.toUpperCase() }}</span>
        </div>
        <div class="flex items-center justify-between mb-3">
          <div class="w-9 h-9 rounded-xl flex items-center justify-center" :class="iconBg(k.color)" v-html="k.icon"></div>
        </div>
        <div class="text-[28px] font-bold leading-none mb-1" :class="kpiNumColor(k.color, k.value, k.warnIf)">{{ k.value }}</div>
        <div class="text-[12.5px] text-slate-500">{{ k.label }}</div>
        <div v-if="k.sub" class="text-[11.5px] mt-1" :class="k.subOk ? 'text-emerald-600' : 'text-red-500'">{{ k.sub }}</div>
        <div v-if="k.aiWhy" class="mt-2 text-[11px] text-blue-600 bg-blue-50 rounded-lg px-2 py-1.5 leading-snug border border-blue-100">
          {{ k.aiWhy }}
        </div>
      </div></template>
    </div>

    <!-- ── CHARTS + CAPA PIPELINE ─────────────────────────── -->
    <div class="grid grid-cols-3 gap-5 mb-5">
      <div class="card col-span-2">
        <div class="flex items-center justify-between mb-4">
          <h3 class="card-title mb-0">Batch Quality Trend</h3>
          <div class="flex gap-3">
            <span class="flex items-center gap-1.5 text-[12px] text-slate-500"><span class="inline-block w-4 h-0.5 bg-emerald-500 rounded"></span>Passed</span>
            <span class="flex items-center gap-1.5 text-[12px] text-slate-500"><span class="inline-block w-4 h-0.5 bg-red-400 rounded"></span>Failed</span>
          </div>
        </div>
        <div class="h-[200px]"><ClientOnly><canvas ref="trendChart"></canvas></ClientOnly></div>
        <div v-if="narratives.production" class="mt-3 flex items-start gap-2 bg-blue-50 border border-blue-100 rounded-xl px-3 py-2">
          <svg class="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/></svg>
          <p class="text-[11.5px] text-blue-700">{{ narratives.production }}</p>
        </div>
      </div>
      <div class="card">
        <h3 class="card-title">CAPA Pipeline</h3>
        <div class="space-y-2.5 mt-1">
          <div v-for="s in capaStages" :key="s.label" class="flex items-center gap-3">
            <div class="w-[90px] shrink-0 text-[11.5px] text-slate-500 truncate">{{ s.label }}</div>
            <div class="flex-1 h-5 bg-slate-100 rounded-full overflow-hidden">
              <div class="h-full rounded-full flex items-center justify-end pr-2 text-[10px] font-bold text-white"
                :style="{ width: Math.max((s.count / Math.max(capaTotal,1))*100, s.count?12:0)+'%', background: s.color }">
                {{ s.count || '' }}
              </div>
            </div>
          </div>
        </div>
        <div class="mt-3 pt-3 border-t border-slate-100 flex justify-between text-[12.5px]">
          <span class="text-slate-500">Total Open</span>
          <span class="font-bold">{{ capaTotal }}</span>
        </div>
        <div v-if="narratives.capa" class="mt-2 text-[11.5px] text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-2.5 py-2">
          {{ narratives.capa }}
        </div>
        <button class="btn-outline w-full mt-2 text-[12.5px]" @click="$router.push('/capa')">Manage CAPA →</button>
      </div>
    </div>

    <!-- ── NC + COMPLIANCE ────────────────────────────────── -->
    <div class="grid grid-cols-3 gap-5 mb-5">
      <div class="card col-span-2">
        <div class="flex items-center justify-between mb-4">
          <h3 class="card-title mb-0">NC Issues by Category</h3>
          <button class="text-[12.5px] text-blue-600 hover:underline" @click="$router.push('/non-conformance')">View all →</button>
        </div>
        <div class="h-[180px]"><ClientOnly><canvas ref="ncChart"></canvas></ClientOnly></div>
      </div>
      <div class="card">
        <h3 class="card-title">Compliance Health</h3>
        <div class="space-y-4">
          <div v-for="c in complianceHealth" :key="c.label">
            <div class="flex justify-between items-center mb-1.5">
              <span class="text-[12.5px] text-slate-600 font-medium">{{ c.label }}</span>
              <span class="text-[13px] font-bold" :class="c.val>=90?'text-emerald-600':c.val>=75?'text-amber-600':'text-red-500'">{{ c.val }}%</span>
            </div>
            <div class="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div class="h-full rounded-full" :class="c.val>=90?'bg-emerald-500':c.val>=75?'bg-amber-400':'bg-red-500'" :style="{ width: c.val+'%' }"/>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ── BATCHES + LAB QUEUE ────────────────────────────── -->
    <div class="grid grid-cols-2 gap-5 mb-5">
      <div class="card">
        <div class="flex items-center justify-between mb-4">
          <h3 class="card-title mb-0">Active Batches</h3>
          <button class="text-[12.5px] text-blue-600 hover:underline" @click="$router.push('/production')">View all →</button>
        </div>
        <div v-if="!activeBatches.length" class="py-8 text-center text-slate-400 text-[13px]">No active batches</div>
        <table v-else class="qms-table">
          <thead><tr><th>Batch</th><th>Product</th><th>Line</th><th>QC</th><th>AI Risk</th></tr></thead>
          <tbody>
            <tr v-for="b in activeBatches" :key="b.id" class="cursor-pointer hover:bg-slate-50" @click="$router.push('/production')">
              <td class="font-mono text-[12px] font-semibold text-blue-700">{{ b.id }}</td>
              <td class="text-[13px]">{{ b.product }}</td>
              <td class="text-[12.5px] text-slate-500">{{ b.line }}</td>
              <td><QmsBadge :status="b.qc_status||'pending'" :label="fmt.statusLabel(b.qc_status||'pending')" /></td>
              <td>
                <div v-if="batchRisks[b.id]" class="text-right">
                  <span class="text-[10px] font-bold px-1.5 py-0.5 rounded-full" :class="riskColor(batchRisks[b.id].level)">{{ Math.round(batchRisks[b.id].score) }}</span>
                  <div class="text-[9px] text-slate-400 truncate max-w-[80px]" :title="batchRisks[b.id].why">{{ batchRisks[b.id].why }}</div>
                </div>
                <span v-else class="text-slate-300 text-[12px]">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="card">
        <div class="flex items-center justify-between mb-4">
          <h3 class="card-title mb-0">Lab Test Queue</h3>
          <button class="text-[12.5px] text-blue-600 hover:underline" @click="$router.push('/laboratory')">View all →</button>
        </div>
        <div v-if="!labQueue.length" class="py-8 text-center text-slate-400 text-[13px]">No pending tests</div>
        <div v-for="t in labQueue" :key="t.id" class="flex items-start justify-between py-3 border-b border-slate-100 last:border-0 cursor-pointer hover:bg-slate-50 -mx-1 px-1 rounded" @click="$router.push('/laboratory')">
          <div class="flex-1">
            <div class="flex items-center gap-2">
              <span class="font-mono text-[12px] text-slate-600 font-semibold">{{ t.batch_id }}</span>
              <QmsBadge :status="t.status==='overdue'?'high':t.priority==='urgent'?'medium':'pending'" :label="t.status==='overdue'?'OVERDUE':t.status" />
              <!-- AI lab risk -->
              <span v-if="labRisks[t.id]" class="text-[9px] font-bold px-1 py-0.5 rounded" :class="riskColor(labRisks[t.id].level)">
                {{ labRisks[t.id].likely_outcome?.toUpperCase() }}
              </span>
            </div>
            <div class="text-[13px] text-slate-700 mt-0.5">{{ t.test_type }}</div>
            <div class="text-[11.5px] text-slate-400">Due: {{ t.due_date ?? 'Not set' }}</div>
            <div v-if="labRisks[t.id]?.why" class="text-[10.5px] text-amber-600 mt-0.5 italic">{{ labRisks[t.id].why }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- ── EQUIPMENT + SUPPLIERS ──────────────────────────── -->
    <div class="grid grid-cols-2 gap-5 mb-5">
      <div class="card">
        <div class="flex items-center justify-between mb-4">
          <h3 class="card-title mb-0">Equipment Requiring Attention</h3>
          <button class="text-[12.5px] text-blue-600 hover:underline" @click="$router.push('/equipment')">View all →</button>
        </div>
        <div v-if="!equipmentAlerts.length" class="py-8 text-center text-slate-400 text-[13px]">
          <svg class="w-8 h-8 mx-auto mb-2 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
          All equipment calibrated
        </div>
        <div v-for="eq in equipmentAlerts" :key="eq.id" class="py-3 border-b border-slate-100 last:border-0">
          <div class="flex items-center justify-between">
            <div>
              <div class="text-[13.5px] font-semibold text-slate-700">{{ eq.name }}</div>
              <div class="text-[12px] text-slate-400">{{ eq.location }} · Cal: {{ eq.next_calibration ?? 'Not set' }}</div>
            </div>
            <QmsBadge :status="eq.status==='overdue'?'high':'medium'" :label="eq.status==='overdue'?'Overdue':'Due Soon'" />
          </div>
          <!-- AI equipment risk -->
          <div v-if="equipRisks[eq.id]" class="mt-1.5 flex items-start gap-1.5">
            <span class="text-[9px] font-bold px-1.5 py-0.5 rounded-full shrink-0" :class="riskColor(equipRisks[eq.id].level)">{{ Math.round(equipRisks[eq.id].score) }}</span>
            <div>
              <div class="text-[11px] text-slate-500 italic">{{ equipRisks[eq.id].why }}</div>
              <div v-if="equipRisks[eq.id].action" class="text-[11px] text-orange-600 font-medium">→ {{ equipRisks[eq.id].action }}</div>
            </div>
          </div>
        </div>
      </div>
      <div class="card">
        <div class="flex items-center justify-between mb-4">
          <h3 class="card-title mb-0">Supplier Scorecards</h3>
          <button class="text-[12.5px] text-blue-600 hover:underline" @click="$router.push('/suppliers')">View all →</button>
        </div>
        <div v-for="s in suppliers" :key="s.id" class="py-3 border-b border-slate-100 last:border-0">
          <div class="flex items-center justify-between mb-1.5">
            <div>
              <span class="text-[13.5px] font-semibold text-slate-700">{{ s.name }}</span>
              <span class="text-[11.5px] text-slate-400 ml-2">{{ s.category }}</span>
            </div>
            <div class="flex items-center gap-1.5">
              <span v-if="supplierRisks[s.id]" class="text-[9px] font-bold px-1.5 py-0.5 rounded-full" :class="riskColor(supplierRisks[s.id].level)">AI {{ Math.round(supplierRisks[s.id].score) }}</span>
              <QmsBadge :status="s.status" :label="fmt.statusLabel(s.status)" />
            </div>
          </div>
          <div class="flex items-center gap-3">
            <div class="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div class="h-full rounded-full" :class="(s.quality_score??0)>=90?'bg-emerald-500':(s.quality_score??0)>=75?'bg-amber-400':'bg-red-400'" :style="{ width: (s.quality_score??0)+'%' }"/>
            </div>
            <span class="text-[12px] font-bold text-slate-600 w-[36px] text-right">{{ s.quality_score ?? '—' }}%</span>
          </div>
          <div v-if="supplierRisks[s.id]?.recommendation" class="text-[11px] text-blue-600 mt-1">→ {{ supplierRisks[s.id].recommendation }}</div>
        </div>
      </div>
    </div>

    <!-- ── AUTOMATION ENGINE ───────────────────────────────── -->
    <div class="card mb-5">
      <div class="flex items-center justify-between mb-4">
        <h3 class="card-title mb-0">Automation Engine</h3>
        <div class="flex items-center gap-2">
          <span v-if="lastRun" class="text-[12px] text-slate-400">Last run: {{ lastRun }}</span>
          <span class="flex items-center gap-1.5 text-[12px]" :class="automationRunning ? 'text-blue-500' : 'text-emerald-600'">
            <span class="w-2 h-2 rounded-full" :class="automationRunning ? 'bg-blue-400 animate-ping' : 'bg-emerald-400'"></span>
            {{ automationRunning ? 'Running…' : 'Ready' }}
          </span>
          <button class="btn-outline text-[12.5px] py-1.5 px-3" :disabled="automationRunning" @click="triggerAutomation">▶ Run Now</button>
        </div>
      </div>
      <div class="grid grid-cols-5 gap-3">
        <div v-for="rule in automationRules" :key="rule.name" class="p-3 rounded-xl border border-slate-200 bg-slate-50/60">
          <div class="flex items-center gap-1.5 mb-1.5">
            <div class="w-2 h-2 rounded-full" :class="rule.is_active ? 'bg-emerald-400' : 'bg-slate-300'"></div>
            <span class="text-[10px] font-bold text-slate-500 uppercase tracking-wide">{{ rule.module }}</span>
          </div>
          <div class="text-[12px] font-semibold text-slate-700 leading-snug mb-1">{{ rule.name }}</div>
          <div class="text-[10.5px] text-slate-400">Fired: {{ rule.fire_count ?? 0 }}×</div>
          <div v-if="rule.last_fired_at" class="text-[10px] text-slate-300">{{ new Date(rule.last_fired_at).toLocaleDateString() }}</div>
        </div>
      </div>
    </div>

    <!-- ── MONTHLY SUMMARY ────────────────────────────────── -->
    <div class="card">
      <h3 class="card-title">Monthly Performance — {{ monthLabel }}</h3>
      <div class="grid grid-cols-6 gap-0 divide-x divide-slate-100">
        <div v-for="m in monthSummary" :key="m.label" class="px-5 py-3 first:pl-0 last:pr-0">
          <div class="text-[12px] text-slate-500 font-medium mb-1">{{ m.label }}</div>
          <div class="text-[26px] font-bold leading-none mb-1.5" :class="m.good ? 'text-slate-800' : 'text-red-500'">{{ m.value }}</div>
          <div class="text-[11.5px]" :class="m.up===undefined?'text-slate-400':m.up?'text-emerald-600':'text-red-500'">
            <span v-if="m.up!==undefined">{{ m.up ? '↑' : '↓' }}</span> {{ m.sub }}
          </div>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup lang="ts">
// @ts-nocheck
import { Chart, registerables } from 'chart.js'
Chart.register(...registerables)
useHead({ title: 'Dashboard — QMS Pro' })

const fmt      = useFormatters()
const supabase = useSupabaseClient() as any
const router   = useRouter()

// Safe AI insights — all values have defaults so SSR never crashes
const aiInsights = useAIInsights()
const narratives        = aiInsights?.narratives        ?? reactive({ dashboard:'', production:'', laboratory:'', capa:'', equipment:'', suppliers:'', traceability:'' })
const batchRisks        = aiInsights?.batchRisks        ?? reactive({})
const capaRisks         = aiInsights?.capaRisks         ?? reactive({})
const equipRisks        = aiInsights?.equipRisks        ?? reactive({})
const supplierRisks     = aiInsights?.supplierRisks     ?? reactive({})
const labRisks          = aiInsights?.labRisks          ?? reactive({})
const facilityName      = aiInsights?.facilityName      ?? ref('All Facilities')
const setFacility       = aiInsights?.setFacility       ?? (() => {})
const generateDashboardSummary  = aiInsights?.generateDashboardSummary  ?? (async () => '')
const predictBatchRisk          = aiInsights?.predictBatchRisk          ?? (async () => {})
const predictCapaRisk           = aiInsights?.predictCapaRisk           ?? (async () => {})
const predictEquipmentRisk      = aiInsights?.predictEquipmentRisk      ?? (async () => {})
const predictSupplierRisk       = aiInsights?.predictSupplierRisk       ?? (async () => {})
const predictLabRisk            = aiInsights?.predictLabRisk            ?? (async () => {})
const generateModuleInsight     = aiInsights?.generateModuleInsight     ?? (async () => '')
const riskColor                 = aiInsights?.riskColor                 ?? ((l: string) => 'text-slate-600 bg-slate-100')
const riskBarColor              = aiInsights?.riskBarColor              ?? ((s: number) => 'bg-slate-400')
const clearCache                = aiInsights?.clearCache                ?? (async () => {})

const autoEngine = useAutomation()
const notifications     = autoEngine?.notifications     ?? ref([])
const unreadCount       = autoEngine?.unreadCount       ?? ref(0)
const automationRunning = autoEngine?.running           ?? ref(false)
const lastRun           = autoEngine?.lastRun           ?? ref(null)
const runAutomation     = autoEngine?.runAutomation     ?? (async () => {})
const subscribeRealtime = autoEngine?.subscribeRealtime ?? (() => () => {})
const unsubscribeAll    = autoEngine?.unsubscribeAll    ?? (() => {})
const fetchNotifications = autoEngine?.fetchNotifications ?? (async () => {})
const markRead          = autoEngine?.markRead          ?? (async () => {})
const markAllRead       = autoEngine?.markAllRead       ?? (async () => {})
const notifTypeClass    = autoEngine?.notifTypeClass    ?? ((t: string) => '')
const notifIcon         = autoEngine?.notifIcon         ?? ((t: string) => '📌')

// ── State ──────────────────────────────────────────────────────
const loading         = ref(false)
const lastRefreshed   = ref('')
const realtimeActive  = ref(false)
const showAI          = ref(false)
const showNotifPanel  = ref(false)
const generatingAI    = ref(false)
const selectedFacility = ref('')
const facilities      = ref<any[]>([])
const alerts          = ref<any[]>([])

const kpiRow1         = ref<any[]>(Array(4).fill(null))
const kpiRow2         = ref<any[]>(Array(4).fill(null))
const activeBatches   = ref<any[]>([])
const labQueue        = ref<any[]>([])
const recentIssues    = ref<any[]>([])
const upcomingAudits  = ref<any[]>([])
const equipmentAlerts = ref<any[]>([])
const suppliers       = ref<any[]>([])
const capaStages      = ref<any[]>([])
const capaTotal       = ref(0)
const complianceHealth = ref<any[]>([])
const monthSummary    = ref<any[]>(Array(6).fill({ label: '', value: '—', sub: '' }))
const automationRules = ref<any[]>([])

const today      = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
const monthLabel = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

const trendChart = ref<HTMLCanvasElement | null>(null)
const ncChart    = ref<HTMLCanvasElement | null>(null)
let charts: Chart[] = []

const hasAnyRisk = computed(() =>
  Object.keys(capaRisks).length > 0 ||
  Object.keys(equipRisks).length > 0 ||
  Object.keys(supplierRisks).length > 0 ||
  Object.keys(batchRisks).length > 0
)

// ── Icons ───────────────────────────────────────────────────────
const I = {
  batch:    `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 3H8L4 7h16l-4-4z"/></svg>`,
  alert:    `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
  doc:      `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`,
  calendar: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
  nc:       `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/></svg>`,
  equip:    `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 4.93a10 10 0 0 0 0 14.14"/></svg>`,
  trend:    `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/></svg>`,
}

function iconBg(c: string) {
  const m: Record<string,string> = { blue:'bg-blue-100 text-blue-600', red:'bg-red-100 text-red-600', orange:'bg-orange-100 text-orange-600', amber:'bg-amber-100 text-amber-600', green:'bg-emerald-100 text-emerald-600' }
  return m[c] ?? 'bg-slate-100 text-slate-600'
}
function kpiNumColor(c: string, val: any, warnIf?: (v:any)=>boolean) {
  if (warnIf && warnIf(val)) return 'text-red-500'
  const m: Record<string,string> = { blue:'text-blue-600', red:'text-red-500', orange:'text-orange-500', amber:'text-amber-500', green:'text-emerald-600' }
  return m[c] ?? 'text-slate-800'
}

// ── Loaders ─────────────────────────────────────────────────────
async function loadAll() {
  loading.value = true
  try {
    await Promise.all([
      loadFacilities(), loadProduction(), loadLabTests(),
      loadNonConformances(), loadAudits(), loadEquipment(),
      loadCapa(), loadSuppliers(), loadAutomationRules(),
    ])
    buildAlerts()
    drawCharts()
    lastRefreshed.value = new Date().toLocaleTimeString()
    await fetchNotifications()
  } finally {
    loading.value = false
  }
}

async function loadFacilities() {
  const { data } = await supabase.from('companies').select('id, name').order('name')
  facilities.value = (data ?? []) as any[]
}

async function loadProduction() {
  const { data } = await supabase.from('batches').select('id,product,line,volume,status,qc_status,yield_percentage,start_time').order('start_time', { ascending: false })
  const all = (data ?? []) as any[]
  const active = all.filter((b:any) => b.status === 'in_progress')
  const completed = all.filter((b:any) => b.status === 'completed')
  const passed = completed.filter((b:any) => b.qc_status === 'passed')
  const yieldRate = completed.length ? Math.round((passed.length / completed.length) * 100) : 0
  activeBatches.value = active.slice(0, 5)
  kpiRow1.value[0] = { label:'Active Batches', value:active.length, color:'blue', link:'/production', icon:I.batch, sub:`${completed.length} completed`, subOk:true }
  kpiRow1.value[3] = { label:'Yield Rate', value:`${yieldRate}%`, color:yieldRate>=90?'green':'orange', link:'/production', icon:I.trend, sub:'Completed batches', subOk:yieldRate>=90, warnIf:(v:any)=>parseInt(v)<90 }
  monthSummary.value[0] = { label:'Batches', value:all.length, sub:`${active.length} active`, up:active.length>0, good:true }
  monthSummary.value[1] = { label:'Yield Rate', value:yieldRate+'%', sub:'avg', up:yieldRate>=90, good:yieldRate>=90 }
  ;(window as any).__batchData = { activeBatches:active.length, yieldRate, completedBatches:completed.length }
}

async function loadLabTests() {
  const { data } = await supabase.from('lab_tests').select('id,batch_id,test_type,status,result,due_date,priority,created_at').order('created_at', { ascending: false })
  const all = (data ?? []) as any[]
  const pending = all.filter((t:any) => ['pending','in_progress'].includes(t.status))
  const overdue = all.filter((t:any) => t.status === 'overdue')
  const completed = all.filter((t:any) => t.status === 'completed')
  const failed = completed.filter((t:any) => t.result === 'fail')
  const passRate = completed.length ? Math.round(((completed.length-failed.length)/completed.length)*100) : 100
  kpiRow1.value[1] = { label:'Failed QC Tests', value:failed.length, color:failed.length>0?'red':'green', link:'/laboratory', icon:I.alert, sub:`${passRate}% pass rate`, subOk:passRate>=90, riskLevel:failed.length>3?'critical':failed.length>0?'high':undefined }
  labQueue.value = [...overdue, ...pending].slice(0, 5)
  complianceHealth.value[0] = { label:'QC Pass Rate', val:passRate }
  monthSummary.value[2] = { label:'Lab Tests', value:completed.length, sub:`${failed.length} failed`, up:failed.length===0, good:failed.length===0 }
}

async function loadNonConformances() {
  const { data } = await supabase.from('non_conformances').select('id,category,severity,status,description,date_reported,batch_id').order('created_at', { ascending: false })
  const all = (data ?? []) as any[]
  const open = all.filter((i:any) => ['open','investigating'].includes(i.status))
  const critical = open.filter((i:any) => i.severity === 'high')
  kpiRow2.value[0] = { label:'Open NC Issues', value:open.length, color:open.length>0?'red':'green', link:'/non-conformance', icon:I.nc, sub:critical.length>0?`${critical.length} critical`:'No critical', subOk:critical.length===0, riskLevel:critical.length>0?'critical':open.length>5?'high':undefined }
  recentIssues.value = open.slice(0, 5)
  const cats: Record<string,number> = {}
  all.forEach((i:any) => { cats[i.category] = (cats[i.category]||0)+1 })
  ;(window as any).__ncCategories = cats
  monthSummary.value[3] = { label:'Non-Conformances', value:all.length, sub:`${open.length} open`, up:open.length===0, good:open.length===0 }
}

async function loadAudits() {
  const { data } = await supabase.from('audits').select('id,title,date,type,status,location').order('date', { ascending: true })
  const all = (data ?? []) as any[]
  const upcoming = all.filter((a:any) => ['scheduled','preparing','in_progress'].includes(a.status))
  kpiRow1.value[2] = { label:'Pending Audits', value:upcoming.length, color:'amber', link:'/audits', icon:I.calendar, sub:upcoming[0]?.date?`Next: ${upcoming[0].date}`:'None scheduled', subOk:upcoming.length<5 }
  upcomingAudits.value = upcoming.slice(0, 4)
  complianceHealth.value[3] = { label:'Audit Completion', val:all.length?Math.round((all.filter((a:any)=>a.status==='completed').length/all.length)*100):0 }
}

async function loadEquipment() {
  const { data } = await supabase.from('equipment').select('id,name,location,status,next_calibration,criticality').order('id')
  const all = (data ?? []) as any[]
  const today2 = new Date().toISOString().split('T')[0]
  const overdue = all.filter((e:any) => e.next_calibration && e.next_calibration < today2)
  const dueSoon = all.filter((e:any) => {
    if (!e.next_calibration) return false
    const diff = (new Date(e.next_calibration).getTime() - Date.now()) / 86400000
    return diff >= 0 && diff <= 30
  })
  const calibrated = all.filter((e:any) => e.next_calibration && e.next_calibration >= today2).length
  const calCompliance = all.length ? Math.round((calibrated/all.length)*100) : 100
  kpiRow2.value[1] = { label:'Equipment Overdue', value:overdue.length, color:overdue.length>0?'red':'green', link:'/equipment', icon:I.equip, sub:dueSoon.length>0?`${dueSoon.length} due soon`:'All calibrated', subOk:overdue.length===0, riskLevel:overdue.some((e:any)=>e.criticality==='high')?'critical':overdue.length>0?'high':undefined }
  equipmentAlerts.value = [...overdue.map((e:any)=>({...e,status:'overdue'})), ...dueSoon.map((e:any)=>({...e,status:'due_soon'}))].slice(0,5)
  complianceHealth.value[1] = { label:'Calibration Compliance', val:calCompliance }
  monthSummary.value[4] = { label:'Equipment', value:all.length, sub:`${overdue.length} overdue`, up:overdue.length===0, good:overdue.length===0 }
}

async function loadCapa() {
  const { data } = await supabase.from('capa_issues').select('id,stage,priority,due_date,title,assigned_to,created_at,root_cause').order('created_at', { ascending: false })
  const all = (data ?? []) as any[]
  const open = all.filter((i:any) => i.stage !== 'closed')
  const overdue = all.filter((i:any) => i.due_date && i.due_date < new Date().toISOString().split('T')[0] && i.stage !== 'closed')
  kpiRow2.value[2] = { label:'Open CAPA Issues', value:open.length, color:open.length>0?'red':'green', link:'/capa', icon:I.doc, sub:overdue.length>0?`${overdue.length} overdue`:'All on track', subOk:overdue.length===0, riskLevel:overdue.length>2?'critical':overdue.length>0?'high':undefined }
  capaStages.value = [
    { label:'Investigation',     key:'investigation',     color:'#2563eb', count:0 },
    { label:'Root Cause',        key:'root_cause',        color:'#8b5cf6', count:0 },
    { label:'Corrective Action', key:'corrective_action', color:'#f59e0b', count:0 },
    { label:'Verification',      key:'verification',      color:'#10b981', count:0 },
    { label:'Closed',            key:'closed',            color:'#94a3b8', count:0 },
  ].map(s => ({ ...s, count: all.filter((c:any) => c.stage === s.key).length }))
  capaTotal.value = open.length
  complianceHealth.value[2] = { label:'CAPA Resolution Rate', val:all.length?Math.round((all.filter((c:any)=>c.stage==='closed').length/all.length)*100):0 }
  monthSummary.value[5] = { label:'CAPA Closed', value:all.filter((c:any)=>c.stage==='closed').length, sub:`${overdue.length} overdue`, up:overdue.length===0, good:overdue.length===0 }
}

async function loadSuppliers() {
  const { data } = await supabase.from('suppliers').select('id,name,category,status,quality_score,rejection_rate').order('quality_score', { ascending: false })
  suppliers.value = (data ?? []).slice(0,5) as any[]
  const all = suppliers.value as any[]
  const avgQ = all.length ? Math.round(all.reduce((s:number,x:any)=>s+(x.quality_score??0),0)/all.length) : 0
  kpiRow2.value[3] = { label:'Avg Supplier Quality', value:`${avgQ}%`, color:avgQ>=85?'green':avgQ>=70?'amber':'red', link:'/suppliers', icon:I.trend, sub:`${all.filter((s:any)=>s.status==='approved').length} approved`, subOk:avgQ>=85 }
}

async function loadAutomationRules() {
  const { data } = await supabase.from('automation_rules').select('id,name,module,trigger_type,is_active,fire_count,last_fired_at').limit(5)
  automationRules.value = (data ?? []) as any[]
}

// ── AI Analysis ─────────────────────────────────────────────────
async function runAIAnalysis() {
  generatingAI.value = true
  try {
    // 1. Dashboard narrative
    const k1 = kpiRow1.value
    const k2 = kpiRow2.value
    await generateDashboardSummary({
      activeBatches:      Number(k1[0]?.value ?? 0),
      failedTests:        Number(k1[1]?.value ?? 0),
      openNCs:            Number(k2[0]?.value ?? 0),
      criticalNCs:        recentIssues.value.filter((i:any) => i.severity === 'high').length,
      overdueEquipment:   Number(k2[1]?.value ?? 0),
      openCapas:          capaTotal.value,
      overdueCapas:       Number(String(k2[2]?.sub ?? '').match(/\d+/)?.[0] ?? 0),
      avgSupplierQuality: parseInt(String(k2[3]?.value ?? '0')),
      yieldRate:          parseInt(String(k1[3]?.value ?? '0')),
    })

    // 2. CAPA risk predictions — with enriched data
    const { data: capas } = await supabase.from('capa_issues').select('id,title,stage,priority,due_date,created_at,root_cause').neq('stage','closed').limit(10)
    if (capas?.length) {
      await predictCapaRisk(capas.map((c:any) => ({
        id: c.id, title: c.title, stage: c.stage, priority: c.priority,
        due_date: c.due_date,
        days_open: Math.round((Date.now() - new Date(c.created_at).getTime()) / 86400000),
        has_root_cause: !!c.root_cause,
        action_items_total: 0, action_items_done: 0,
        assigned_to: c.assigned_to,
      })))
    }

    // 3. Equipment risk
    if (equipmentAlerts.value.length) {
      await predictEquipmentRisk(equipmentAlerts.value.map((e:any) => ({
        id: e.id, name: e.name, criticality: e.criticality ?? 'medium',
        next_calibration: e.next_calibration, location: e.location,
        days_overdue: e.status === 'overdue' ? Math.round((Date.now() - new Date(e.next_calibration).getTime()) / 86400000) : 0,
      })))
    }

    // 4. Supplier risk
    if (suppliers.value.length) {
      await predictSupplierRisk(suppliers.value.map((s:any) => ({
        id: s.id, name: s.name, quality_score: s.quality_score,
        rejection_rate: s.rejection_rate, nc_count_90d: 0,
      })))
    }

    // 5. Batch risk
    if (activeBatches.value.length) {
      await predictBatchRisk(activeBatches.value.map((b:any) => ({
        id: b.id, product: b.product, line: b.line,
        yield_percentage: b.yield_percentage,
        failed_tests_count: 0, pending_tests_count: 0,
      })))
    }

    // 6. Lab risk
    if (labQueue.value.length) {
      await predictLabRisk(labQueue.value.map((t:any) => ({
        id: t.id, test_type: t.test_type, batch_id: t.batch_id,
        status: t.status, due_date: t.due_date, priority: t.priority,
        days_pending: Math.round((Date.now() - new Date(t.created_at ?? Date.now()).getTime()) / 86400000),
      })))
    }

    // 7. Module narratives
    generateModuleInsight('production', { activeBatches: activeBatches.value.length, yieldRate: parseInt(String(k1[3]?.value ?? '0')) })
    generateModuleInsight('capa', { openCount: capaTotal.value, stages: capaStages.value })

  } finally {
    generatingAI.value = false
  }
}

// ── Automation ──────────────────────────────────────────────────
async function triggerAutomation() {
  await runAutomation(selectedFacility.value || undefined)
  await loadAll()
}

// ── Facility ────────────────────────────────────────────────────
function onFacilityChange() {
  const f = facilities.value.find((f:any) => f.id === selectedFacility.value)
  setFacility(selectedFacility.value || null, f?.name ?? 'All Facilities')
  loadAll()
}

// ── Alerts ──────────────────────────────────────────────────────
function buildAlerts() {
  const a: any[] = []
  const overdueEq = equipmentAlerts.value.filter((e:any) => e.status === 'overdue')
  if (overdueEq.length) a.push({ msg:`${overdueEq.length} equipment overdue for calibration`, type:'critical', link:'/equipment' })
  const overdueTests = labQueue.value.filter((t:any) => t.status === 'overdue')
  if (overdueTests.length) a.push({ msg:`${overdueTests.length} lab test(s) overdue`, type:'critical', link:'/laboratory' })
  const critNc = recentIssues.value.filter((i:any) => i.severity === 'high')
  if (critNc.length) a.push({ msg:`${critNc.length} high-severity NC(s) open`, type:'warning', link:'/non-conformance' })
  alerts.value = a.slice(0, 3)
}

// ── Charts ──────────────────────────────────────────────────────
function drawCharts() {
  charts.forEach(c => c.destroy()); charts = []
  nextTick(() => {
    if (trendChart.value) {
      charts.push(new Chart(trendChart.value, {
        type: 'line',
        data: { labels:['Oct','Nov','Dec','Jan','Feb','Mar'], datasets:[
          { label:'Passed', data:[280,295,310,290,320,345], borderColor:'#10b981', backgroundColor:'rgba(16,185,129,0.08)', fill:true, tension:0.4, pointRadius:4, pointBackgroundColor:'#10b981', borderWidth:2.5 },
          { label:'Failed', data:[12,9,8,11,7,5], borderColor:'#f87171', backgroundColor:'transparent', tension:0.4, pointRadius:4, pointBackgroundColor:'#f87171', borderWidth:2.5 },
        ]},
        options:{ responsive:true, maintainAspectRatio:false, interaction:{mode:'index',intersect:false}, plugins:{legend:{display:false}}, scales:{ y:{beginAtZero:false,grid:{color:'#f1f5f9'},ticks:{font:{size:11}}}, x:{grid:{display:false},ticks:{font:{size:11}}} } },
      }))
    }
    const ncCats = (window as any).__ncCategories ?? {}
    const ncLabels = Object.keys(ncCats)
    if (ncChart.value && ncLabels.length) {
      charts.push(new Chart(ncChart.value, {
        type: 'bar',
        data:{ labels:ncLabels, datasets:[{ data:Object.values(ncCats), backgroundColor:['#1e2a4a','#10b981','#f59e0b','#8b5cf6','#60a5fa','#f87171'].slice(0,ncLabels.length), borderRadius:5 }]},
        options:{ responsive:true, maintainAspectRatio:false, plugins:{legend:{display:false}}, scales:{ y:{beginAtZero:true,grid:{color:'#f1f5f9'},ticks:{font:{size:11}}}, x:{grid:{display:false},ticks:{font:{size:11}}} } },
      }))
    }
  })
}

// ── Lifecycle ────────────────────────────────────────────────────
onMounted(async () => {
  await loadAll()
  // Start realtime subscriptions
  const unsub = subscribeRealtime({
    onNewNC:    () => { loadNonConformances(); loadCapa() },
    onLabTestUpdate: () => loadLabTests(),
    onCapaUpdate:   () => loadCapa(),
    onNewNotif:     () => { /* already handled in useAutomation */ },
  })
  realtimeActive.value = true
})
onUnmounted(() => {
  charts.forEach(c => c.destroy())
  unsubscribeAll()
})
</script>