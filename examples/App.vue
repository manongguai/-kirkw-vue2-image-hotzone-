<template>
  <div class="demo">
    <h2>图片热区编辑器 - 完整调试面板</h2>
    
    <!-- 主题选择器 -->
    <div class="panel">
      <h3>🎨 主题切换</h3>
      <div class="theme-selector">
        <button 
          v-for="theme in themes" 
          :key="theme.name"
          :class="{ active: currentThemeName === theme.name }"
          @click="switchTheme(theme.name)"
        >
          <span class="theme-color" :style="{ background: theme.preview }"></span>
          {{ theme.label }}
        </button>
      </div>
    </div>
    
    <!-- 工具栏 -->
    <div class="panel">
      <h3>🔧 热区操作</h3>
      <div class="toolbar">
        <button @click="addHotzone">➕ 添加热区(中心)</button>
        <button @click="addHotzoneRandom">🎲 随机添加热区</button>
        <button @click="addMultipleHotzones">📦 批量添加(3个)</button>
        <button @click="updateActiveHotzone">✏️ 更新激活热区</button>
        <button @click="duplicateActiveZone">📋 复制激活热区</button>
        <button @click="resetActiveZoneStyle">🔄 重置激活样式</button>
      </div>
    </div>
    
    <!-- 状态控制 -->
    <div class="panel">
      <h3>🎮 状态控制</h3>
      <div class="toolbar">
        <button @click="disableActiveHotzone">🚫 禁用激活</button>
        <button @click="enableActiveHotzone">✅ 启用激活</button>
        <button @click="hideActiveHotzone">👁️ 隐藏激活</button>
        <button @click="showActiveHotzone">👁️‍🗨️ 显示激活</button>
        <button @click="toggleAllDisable">🔒 切换全部禁用</button>
        <button @click="toggleAllVisibility">👀 切换全部显示</button>
        <button @click="clearSelection">❌ 清除选择</button>
      </div>
    </div>
    
    <!-- 数据操作 -->
    <div class="panel">
      <h3>💾 数据操作</h3>
      <div class="toolbar">
        <button @click="exportData">📤 导出数据</button>
        <button @click="importData">📥 导入数据</button>
        <button @click="copyActiveZoneData">📋 复制激活热区数据</button>
        <button @click="showAllZonesData">📊 查看所有数据</button>
        <button @click="undoLastZone">↩️ 撤销最后一个</button>
        <button @click="clearAll">🗑️ 清除全部</button>
      </div>
    </div>
    
    <!-- 配置调整 -->
    <div class="panel">
      <h3>⚙️ 实时配置</h3>
      <div class="config-grid">
        <div class="config-item">
          <label>最小尺寸(%)</label>
          <input type="range" v-model.number="hotzoneConfig.minSize" min="1" max="10" step="0.5">
          <span>{{ hotzoneConfig.minSize }}</span>
        </div>
        <div class="config-item">
          <label>最大数量</label>
          <input type="range" v-model.number="hotzoneConfig.maxZones" min="1" max="50" step="1">
          <span>{{ hotzoneConfig.maxZones }}</span>
        </div>
        <div class="config-item">
          <label>网格吸附</label>
          <input type="checkbox" v-model="hotzoneConfig.snapToGrid">
        </div>
        <div class="config-item" v-if="hotzoneConfig.snapToGrid">
          <label>网格大小(%)</label>
          <input type="range" v-model.number="hotzoneConfig.gridSize" min="1" max="20" step="1">
          <span>{{ hotzoneConfig.gridSize }}</span>
        </div>
        <div class="config-item">
          <label>显示标签</label>
          <input type="checkbox" v-model="hotzoneConfig.showLabel">
        </div>
        <div class="config-item">
          <label>显示手柄</label>
          <input type="checkbox" v-model="hotzoneConfig.showHandles">
        </div>
        <div class="config-item">
          <label>允许绘制</label>
          <input type="checkbox" v-model="hotzoneConfig.enableDraw">
        </div>
        <div class="config-item">
          <label>允许移动</label>
          <input type="checkbox" v-model="hotzoneConfig.enableMove">
        </div>
        <div class="config-item">
          <label>允许调整</label>
          <input type="checkbox" v-model="hotzoneConfig.enableResize">
        </div>
        <div class="config-item">
          <label>允许删除</label>
          <input type="checkbox" v-model="hotzoneConfig.enableDelete">
        </div>
      </div>
    </div>
    
    <!-- 热区组件 -->
    <div class="panel">
      <h3>🖼️ 图片编辑区域</h3>
      <image-hotzone
        ref="hotzone"
        :src="imageUrl"
        :zones.sync="zones"
        :theme="currentTheme"
        :config="hotzoneConfig"
        @zone-created="onZoneCreated"
        @zone-updated="onZoneUpdated"
        @zone-deleted="onZoneDeleted"
        @zone-click="onZoneClick"
        @zone-focus="onZoneFocus"
        @zone-hover="onZoneHover"
        @zone-leave="onZoneLeave"
        @draw-start="onDrawStart"
        @drawing="onDrawing"
        @draw-end="onDrawEnd"
        @drag-start="onDragStart"
        @moving="onMoving"
        @resizing="onResizing"
        @drag-end="onDragEnd"
        @max-reached="onMaxReached"
        @selection-cleared="onSelectionCleared"
        @all-cleared="onAllCleared"
        @zones-imported="onZonesImported"
        @resize="onResize"
      />
    </div>
    
    <!-- 激活热区详情 -->
    <div class="panel" v-if="activeZoneData">
      <h3>📌 激活热区详情</h3>
      <div class="zone-detail">
        <div class="detail-row">
          <span class="detail-label">ID:</span>
          <span class="detail-value">{{ activeZoneData.id }}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">标签:</span>
          <span class="detail-value">{{ activeZoneData.label }}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">位置:</span>
          <span class="detail-value">X: {{ activeZoneData.x.toFixed(2) }}%, Y: {{ activeZoneData.y.toFixed(2) }}%</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">尺寸:</span>
          <span class="detail-value">{{ activeZoneData.width.toFixed(2) }}% × {{ activeZoneData.height.toFixed(2) }}%</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">状态:</span>
          <span class="detail-value">
            {{ activeZoneData.disabled ? '禁用' : '启用' }} | 
            {{ activeZoneData.visible ? '可见' : '隐藏' }} |
            {{ activeZoneData.draggable ? '可拖拽' : '不可拖拽' }} |
            {{ activeZoneData.resizable ? '可调整' : '不可调整' }}
          </span>
        </div>
        <div class="detail-row" v-if="activeZoneData.data && Object.keys(activeZoneData.data).length">
          <span class="detail-label">自定义数据:</span>
          <span class="detail-value">{{ JSON.stringify(activeZoneData.data) }}</span>
        </div>
        <div class="detail-actions">
          <input v-model="editLabel" placeholder="修改标签" @keyup.enter="saveLabel">
          <button @click="saveLabel">保存标签</button>
          <button @click="updateZonePosition">设置位置</button>
          <button @click="updateZoneSize">设置尺寸</button>
        </div>
      </div>
    </div>
    
    <!-- 热区列表 -->
    <div class="panel">
      <h3>📋 热区列表 ({{ zones.length }})</h3>
      <div v-if="zones.length === 0" class="empty">暂无热区，请在图片上拖动鼠标绘制</div>
      <div class="zone-list">
        <div 
          v-for="zone in zones" 
          :key="zone.id" 
          class="zone-item"
          :class="{ 
            active: activeZoneData && activeZoneData.id === zone.id,
            disabled: zone.disabled, 
            hidden: !zone.visible 
          }"
          @click="selectZone(zone.id)"
        >
          <div class="zone-item-header">
            <span class="zone-name">{{ zone.label }}</span>
            <span class="zone-badges">
              <span v-if="zone.disabled" class="badge badge-disabled">禁用</span>
              <span v-if="!zone.visible" class="badge badge-hidden">隐藏</span>
            </span>
          </div>
          <div class="zone-item-info">
            位置: ({{ zone.x.toFixed(1) }}%, {{ zone.y.toFixed(1) }}%) 
            | 尺寸: {{ zone.width.toFixed(1) }}% × {{ zone.height.toFixed(1) }}%
          </div>
          <div class="zone-item-actions">
            <button @click.stop="selectZone(zone.id)">选择</button>
            <button @click.stop="toggleZoneDisable(zone.id)">
              {{ zone.disabled ? '启用' : '禁用' }}
            </button>
            <button @click.stop="toggleZoneVisibility(zone.id)">
              {{ zone.visible ? '隐藏' : '显示' }}
            </button>
            <button @click.stop="duplicateZone(zone.id)">复制</button>
            <button @click.stop="removeZone(zone.id)" class="btn-danger">删除</button>
          </div>
        </div>
      </div>
    </div>
    
    <!-- 事件日志 -->
    <div class="panel">
      <h3>📜 事件日志 (最近50条)</h3>
      <div class="log-controls">
        <button @click="clearLogs">清空日志</button>
        <label>
          <input type="checkbox" v-model="showAllLogs"> 显示所有事件
        </label>
      </div>
      <div class="log-list">
        <div 
          v-for="(log, index) in filteredLogs" 
          :key="index" 
          class="log-item"
          :class="'log-' + log.type"
        >
          <span class="log-time">{{ log.time }}</span>
          <span class="log-message">{{ log.message }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import ImageHotzone from '@/index.js'
export default {
  name: 'App',
  components: { ImageHotzone },
  data() {
    return {
      imageUrl: 'https://picsum.photos/id/1015/800/500',
      zones: [
        // 预设一些示例热区
        {
          id: 'demo_1',
          x: 15,
          y: 20,
          width: 25,
          height: 30,
          label: '山峰区域',
          title: '山峰区域',
          data: { type: 'mountain', altitude: '2000m' },
          disabled: false,
          visible: true,
          draggable: true,
          resizable: true,
          style: {}
        },
        {
          id: 'demo_2',
          x: 55,
          y: 45,
          width: 20,
          height: 25,
          label: '湖泊区域',
          title: '湖泊区域',
          data: { type: 'lake', depth: '50m' },
          disabled: false,
          visible: true,
          draggable: true,
          resizable: true,
          style: {}
        }
      ],
      
      // 主题配置
      currentThemeName: 'default',
      currentTheme: {},
      themes: {
        default: {
          name: 'default',
          label: '默认蓝色',
          preview: '#4f6ef7',
          config: {
            drawingLineColor: '#4f6ef7',
            drawingFillColor: 'rgba(79, 110, 247, 0.15)',
            zoneBorderColor: '#4f6ef7',
            zoneFillColor: 'rgba(79, 110, 247, 0.2)',
            zoneActiveBorderColor: '#e53e3e',
            zoneActiveFillColor: 'rgba(229, 62, 62, 0.15)',
            handleBorderColor: '#4f6ef7',
            handleActiveBorderColor: '#e53e3e',
            handleHoverColor: '#4f6ef7',
            handleActiveHoverColor: '#e53e3e'
          }
        },
        dark: {
          name: 'dark',
          label: '暗色主题',
          preview: '#718096',
          config: {
            drawingLineColor: '#a0aec0',
            drawingFillColor: 'rgba(160, 174, 192, 0.15)',
            zoneBorderColor: '#718096',
            zoneFillColor: 'rgba(113, 128, 150, 0.2)',
            zoneActiveBorderColor: '#fbd38d',
            zoneActiveFillColor: 'rgba(251, 211, 141, 0.15)',
            zoneActiveShadow: '0 0 0 2px rgba(251, 211, 141, 0.3)',
            handleBorderColor: '#718096',
            handleActiveBorderColor: '#fbd38d',
            handleHoverColor: '#718096',
            handleActiveHoverColor: '#fbd38d',
            labelColor: '#e2e8f0'
          }
        },
        green: {
          name: 'green',
          label: '绿色主题',
          preview: '#48bb78',
          config: {
            drawingLineColor: '#48bb78',
            drawingFillColor: 'rgba(72, 187, 120, 0.15)',
            zoneBorderColor: '#38a169',
            zoneFillColor: 'rgba(56, 161, 105, 0.2)',
            zoneActiveBorderColor: '#f56565',
            zoneActiveFillColor: 'rgba(245, 101, 101, 0.15)',
            handleBorderColor: '#38a169',
            handleActiveBorderColor: '#f56565',
            handleHoverColor: '#38a169',
            handleActiveHoverColor: '#f56565'
          }
        },
        ocean: {
          name: 'ocean',
          label: '海洋主题',
          preview: '#00b4d8',
          config: {
            drawingLineColor: '#00b4d8',
            drawingFillColor: 'rgba(0, 180, 216, 0.15)',
            zoneBorderColor: '#0077b6',
            zoneFillColor: 'rgba(0, 119, 182, 0.2)',
            zoneActiveBorderColor: '#ff6b6b',
            zoneActiveFillColor: 'rgba(255, 107, 107, 0.15)',
            zoneActiveShadow: '0 0 0 2px rgba(255, 107, 107, 0.3)',
            handleBorderColor: '#0077b6',
            handleActiveBorderColor: '#ff6b6b',
            handleHoverColor: '#0077b6',
            handleActiveHoverColor: '#ff6b6b',
            handleBorderRadius: '50%',
            handleSize: 12
          }
        },
        sunset: {
          name: 'sunset',
          label: '日落主题',
          preview: '#f6ad55',
          config: {
            drawingLineColor: '#f6ad55',
            drawingFillColor: 'rgba(246, 173, 85, 0.15)',
            zoneBorderColor: '#ed8936',
            zoneFillColor: 'rgba(237, 137, 54, 0.2)',
            zoneActiveBorderColor: '#9f7aea',
            zoneActiveFillColor: 'rgba(159, 122, 234, 0.15)',
            zoneActiveShadow: '0 0 0 3px rgba(159, 122, 234, 0.3)',
            zoneBorderWidth: 3,
            handleBorderColor: '#ed8936',
            handleActiveBorderColor: '#9f7aea',
            handleHoverColor: '#ed8936',
            handleActiveHoverColor: '#9f7aea',
            handleBorderRadius: '2px',
            handleShadow: '0 2px 8px rgba(0,0,0,0.2)',
            labelColor: '#744210',
            labelFontWeight: 'bold',
            labelFontSize: '14px',
            transitionDuration: '0.3s'
          }
        },
        neon: {
          name: 'neon',
          label: '霓虹主题',
          preview: '#00ff00',
          config: {
            drawingLineColor: '#00ff00',
            drawingFillColor: 'rgba(0, 255, 0, 0.1)',
            zoneBorderColor: '#00ff00',
            zoneFillColor: 'rgba(0, 255, 0, 0.1)',
            zoneActiveBorderColor: '#ff00ff',
            zoneActiveFillColor: 'rgba(255, 0, 255, 0.15)',
            zoneActiveShadow: '0 0 10px rgba(255, 0, 255, 0.5)',
            zoneBorderWidth: 2,
            handleBorderColor: '#00ff00',
            handleActiveBorderColor: '#ff00ff',
            handleHoverColor: '#00ff00',
            handleActiveHoverColor: '#ff00ff',
            handleBorderRadius: '50%',
            handleSize: 10,
            labelColor: '#00ff00',
            labelFontWeight: 'bold',
            transitionDuration: '0.1s'
          }
        }
      },
      
      // 功能配置
      hotzoneConfig: {
        minSize: 2,
        maxZones: 20,
        showLabel: true,
        enableResize: true,
        enableMove: true,
        enableDraw: true,
        enableDelete: true,
        showHandles: true,
        allowOverlap: true,
        snapToGrid: false,
        gridSize: 5
      },
      
      // 日志
      logs: [],
      showAllLogs: false,
      
      // 编辑
      editLabel: ''
    }
  },
  computed: {
    activeZoneData() {
      const comp = this.$refs.hotzone
      return comp ? comp.getActiveZone() : null
    },
    filteredLogs() {
      if (this.showAllLogs) return this.logs
      return this.logs.filter(log => log.type !== 'drawing' && log.type !== 'moving' && log.type !== 'resizing')
    }
  },
  mounted() {
    // 应用默认主题
    this.switchTheme('default')
  },
  methods: {
    // ========== 主题切换 ==========
    switchTheme(themeName) {
      const theme = this.themes[themeName]
      if (theme) {
        this.currentThemeName = themeName
        this.currentTheme = { ...theme.config }
        this.addLog('info', `切换主题: ${theme.label}`)
      }
    },
    
    // ========== 热区操作 ==========
    addHotzone() {
      const comp = this.$refs.hotzone
      if (!comp) return
      
      comp.addZone({
        x: 35,
        y: 35,
        width: 30,
        height: 30,
        label: `热区-${Date.now() % 1000}`,
        data: {
          created: new Date().toISOString(),
          type: 'manual'
        }
      })
    },
    
    addHotzoneRandom() {
      const comp = this.$refs.hotzone
      if (!comp) return
      
      const x = Math.random() * 70
      const y = Math.random() * 70
      const w = 10 + Math.random() * 20
      const h = 10 + Math.random() * 20
      
      comp.addZone({
        x: x,
        y: y,
        width: w,
        height: h,
        label: `随机-${Math.floor(Math.random() * 100)}`,
        data: {
          created: new Date().toISOString(),
          type: 'random'
        },
        style: {
          borderColor: `hsl(${Math.random() * 360}, 70%, 50%)`,
          fillColor: `hsla(${Math.random() * 360}, 70%, 50%, 0.2)`
        }
      })
    },
    
    addMultipleHotzones() {
      const comp = this.$refs.hotzone
      if (!comp) return
      
      comp.addZones([
        { x: 10, y: 10, width: 15, height: 15, label: '区域A', data: { group: 'batch' } },
        { x: 40, y: 40, width: 20, height: 20, label: '区域B', data: { group: 'batch' } },
        { x: 70, y: 60, width: 18, height: 22, label: '区域C', data: { group: 'batch' } }
      ])
    },
    
    updateActiveHotzone() {
      const comp = this.$refs.hotzone
      if (!comp) return
      
      const activeZone = comp.getActiveZone()
      if (!activeZone) {
        alert('请先选择一个热区')
        return
      }
      
      comp.updateZone(activeZone.id, {
        label: '已更新-' + Date.now() % 100,
        data: {
          ...activeZone.data,
          updated: new Date().toISOString(),
          updateCount: (activeZone.data?.updateCount || 0) + 1
        },
        style: {
          borderColor: '#f6ad55',
          fillColor: 'rgba(246, 173, 85, 0.3)',
          activeBorderColor: '#e53e3e',
          activeFillColor: 'rgba(229, 62, 62, 0.2)'
        }
      })
    },
    
    duplicateActiveZone() {
      const comp = this.$refs.hotzone
      if (!comp) return
      
      const activeZone = comp.getActiveZone()
      if (!activeZone) {
        alert('请先选择一个热区')
        return
      }
      
      comp.addZone({
        x: Math.min(activeZone.x + 5, 80),
        y: Math.min(activeZone.y + 5, 80),
        width: activeZone.width,
        height: activeZone.height,
        label: `${activeZone.label}-副本`,
        data: { ...activeZone.data, duplicated: true },
        style: { ...activeZone.style }
      })
    },
    
    resetActiveZoneStyle() {
      const comp = this.$refs.hotzone
      if (!comp) return
      
      const activeZone = comp.getActiveZone()
      if (!activeZone) {
        alert('请先选择一个热区')
        return
      }
      
      comp.updateZone(activeZone.id, {
        style: {}
      })
    },
    
    // ========== 状态控制 ==========
    disableActiveHotzone() {
      const comp = this.$refs.hotzone
      if (!comp) return
      
      const activeZone = comp.getActiveZone()
      if (!activeZone) {
        alert('请先选择一个热区')
        return
      }
      
      comp.disableZone(activeZone.id)
    },
    
    enableActiveHotzone() {
      const comp = this.$refs.hotzone
      if (!comp) return
      
      const activeZone = comp.getActiveZone()
      if (!activeZone) {
        alert('请先选择一个热区')
        return
      }
      
      comp.enableZone(activeZone.id)
    },
    
    hideActiveHotzone() {
      const comp = this.$refs.hotzone
      if (!comp) return
      
      const activeZone = comp.getActiveZone()
      if (!activeZone) {
        alert('请先选择一个热区')
        return
      }
      
      comp.hideZone(activeZone.id)
    },
    
    showActiveHotzone() {
      const comp = this.$refs.hotzone
      if (!comp) return
      
      const activeZone = comp.getActiveZone()
      if (!activeZone) {
        alert('请先选择一个热区')
        return
      }
      
      comp.showZone(activeZone.id)
    },
    
    toggleAllDisable() {
      const comp = this.$refs.hotzone
      if (!comp) return
      
      const allZones = comp.getAllZones()
      if (allZones.length === 0) return
      
      const allDisabled = allZones.every(z => z.disabled)
      
      allZones.forEach(zone => {
        if (allDisabled) {
          comp.enableZone(zone.id)
        } else {
          comp.disableZone(zone.id)
        }
      })
      
      this.addLog('info', allDisabled ? '启用所有热区' : '禁用所有热区')
    },
    
    toggleAllVisibility() {
      const comp = this.$refs.hotzone
      if (!comp) return
      
      const allZones = comp.getAllZones()
      if (allZones.length === 0) return
      
      const allHidden = allZones.every(z => !z.visible)
      
      allZones.forEach(zone => {
        if (allHidden) {
          comp.showZone(zone.id)
        } else {
          comp.hideZone(zone.id)
        }
      })
      
      this.addLog('info', allHidden ? '显示所有热区' : '隐藏所有热区')
    },
    
    clearSelection() {
      const comp = this.$refs.hotzone
      if (comp) {
        comp.setActiveZone(null)
      }
    },
    
    // ========== 数据操作 ==========
    exportData() {
      const comp = this.$refs.hotzone
      if (!comp) return
      
      const data = comp.exportZones()
      const jsonStr = JSON.stringify(data, null, 2)
      
      console.log('导出数据:', jsonStr)
      
      // 创建下载文件
      const blob = new Blob([jsonStr], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `hotzones-${Date.now()}.json`
      a.click()
      URL.revokeObjectURL(url)
      
      this.addLog('info', `导出 ${data.length} 个热区数据`)
    },
    
    importData() {
      const comp = this.$refs.hotzone
      if (!comp) return
      
      // 创建文件选择器
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = '.json'
      input.onchange = (e) => {
        const file = e.target.files[0]
        if (!file) return
        
        const reader = new FileReader()
        reader.onload = (event) => {
          try {
            const data = JSON.parse(event.target.result)
            comp.importZones(data)
            this.addLog('info', `导入 ${data.length} 个热区`)
          } catch (error) {
            alert('JSON解析失败: ' + error.message)
          }
        }
        reader.readAsText(file)
      }
      input.click()
    },
    
    copyActiveZoneData() {
      const comp = this.$refs.hotzone
      if (!comp) return
      
      const activeZone = comp.getActiveZone()
      if (!activeZone) {
        alert('请先选择一个热区')
        return
      }
      
      const jsonStr = JSON.stringify(activeZone, null, 2)
      navigator.clipboard.writeText(jsonStr).then(() => {
        alert('激活热区数据已复制到剪贴板')
        this.addLog('info', '复制激活热区数据')
      }).catch(() => {
        console.log(jsonStr)
        alert('数据已输出到控制台')
      })
    },
    
    showAllZonesData() {
      const comp = this.$refs.hotzone
      if (!comp) return
      
      const data = comp.getAllZones()
      console.table(data)
      alert(`所有热区数据已输出到控制台，共 ${data.length} 个`)
      this.addLog('info', `查看所有热区数据: ${data.length} 个`)
    },
    
    undoLastZone() {
      const comp = this.$refs.hotzone
      if (!comp) return
      
      const allZones = comp.getAllZones()
      if (allZones.length > 0) {
        const lastZone = allZones[allZones.length - 1]
        comp.removeZone(lastZone.id)
        this.addLog('info', `撤销热区: ${lastZone.label}`)
      }
    },
    
    clearAll() {
      if (confirm('确定要清除所有热区吗？此操作不可恢复！')) {
        const comp = this.$refs.hotzone
        if (comp) {
          comp.clearAll()
          this.addLog('warning', '清除所有热区')
        }
      }
    },
    
    // ========== 列表操作 ==========
    selectZone(zoneId) {
      const comp = this.$refs.hotzone
      if (comp) {
        comp.setActiveZone(zoneId)
        const zone = comp.getZone(zoneId)
        if (zone) {
          this.editLabel = zone.label
        }
      }
    },
    
    toggleZoneDisable(zoneId) {
      const comp = this.$refs.hotzone
      if (!comp) return
      
      const zone = comp.getZone(zoneId)
      if (zone) {
        if (zone.disabled) {
          comp.enableZone(zoneId)
        } else {
          comp.disableZone(zoneId)
        }
      }
    },
    
    toggleZoneVisibility(zoneId) {
      const comp = this.$refs.hotzone
      if (!comp) return
      
      const zone = comp.getZone(zoneId)
      if (zone) {
        if (zone.visible) {
          comp.hideZone(zoneId)
        } else {
          comp.showZone(zoneId)
        }
      }
    },
    
    duplicateZone(zoneId) {
      const comp = this.$refs.hotzone
      if (!comp) return
      
      const zone = comp.getZone(zoneId)
      if (zone) {
        comp.addZone({
          x: Math.min(zone.x + 5, 80),
          y: Math.min(zone.y + 5, 80),
          width: zone.width,
          height: zone.height,
          label: `${zone.label}-副本`,
          data: { ...zone.data, duplicated: true },
          style: { ...zone.style }
        })
      }
    },
    
    removeZone(zoneId) {
      const comp = this.$refs.hotzone
      if (comp) {
        comp.removeZone(zoneId)
      }
    },
    
    saveLabel() {
      const comp = this.$refs.hotzone
      if (!comp || !this.editLabel) return
      
      const activeZone = comp.getActiveZone()
      if (activeZone) {
        comp.updateZone(activeZone.id, {
          label: this.editLabel,
          title: this.editLabel
        })
      }
    },
    
    updateZonePosition() {
      const comp = this.$refs.hotzone
      if (!comp) return
      
      const activeZone = comp.getActiveZone()
      if (!activeZone) {
        alert('请先选择一个热区')
        return
      }
      
      const x = prompt('X坐标 (0-100):', activeZone.x.toFixed(1))
      const y = prompt('Y坐标 (0-100):', activeZone.y.toFixed(1))
      
      if (x !== null && y !== null) {
        comp.updateZone(activeZone.id, {
          x: parseFloat(x),
          y: parseFloat(y)
        })
      }
    },
    
    updateZoneSize() {
      const comp = this.$refs.hotzone
      if (!comp) return
      
      const activeZone = comp.getActiveZone()
      if (!activeZone) {
        alert('请先选择一个热区')
        return
      }
      
      const width = prompt('宽度 (0-100):', activeZone.width.toFixed(1))
      const height = prompt('高度 (0-100):', activeZone.height.toFixed(1))
      
      if (width !== null && height !== null) {
        comp.updateZone(activeZone.id, {
          width: parseFloat(width),
          height: parseFloat(height)
        })
      }
    },
    
    // ========== 日志 ==========
    addLog(type, message) {
      const time = new Date().toLocaleTimeString()
      this.logs.unshift({ time, type, message })
      if (this.logs.length > 50) {
        this.logs.pop()
      }
    },
    
    clearLogs() {
      this.logs = []
    },
    
    // ========== 事件处理 ==========
    onZoneCreated(zone) { this.addLog('create', `创建热区: ${zone.label}`) },
    onZoneUpdated(zone) { this.addLog('update', `更新热区: ${zone.label}`) },
    onZoneDeleted(zone) { this.addLog('delete', `删除热区: ${zone.label}`) },
    onZoneClick(zone) { this.addLog('click', `点击热区: ${zone.label}`) },
    onZoneFocus(zone) { 
      this.addLog('focus', `激活热区: ${zone.label}`)
      this.editLabel = zone.label
    },
    onZoneHover(zone) { this.addLog('hover', `悬停热区: ${zone.label}`) },
    onZoneLeave(zone) { this.addLog('leave', `离开热区: ${zone.label}`) },
    onDrawStart(pos) { this.addLog('draw', `开始绘制`) },
    onDrawing(data) { /* 频繁触发，不记录 */ },
    onDrawEnd(data) { 
      this.addLog('draw', `绘制结束: ${data.valid ? '成功' : '太小'}`) 
    },
    onDragStart(data) { this.addLog('drag', `开始拖拽: ${data.type}`) },
    onMoving(data) { /* 频繁触发，不记录 */ },
    onResizing(data) { /* 频繁触发，不记录 */ },
    onDragEnd(data) { this.addLog('drag', `拖拽结束: ${data.type}`) },
    onMaxReached(max) { 
      this.addLog('warning', `达到最大数量: ${max}`)
      alert(`最多只能添加 ${max} 个热区`) 
    },
    onSelectionCleared() { this.addLog('info', '清除选择') },
    onAllCleared() { this.addLog('warning', '清除所有热区') },
    onZonesImported(count) { this.addLog('info', `导入 ${count} 个热区`) },
    onResize(size) { this.addLog('info', `容器尺寸: ${size.width}x${size.height}`) }
  }
}
</script>

<style scoped>
.demo {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif;
  background: #f5f7fa;
  min-height: 100vh;
}

h2 {
  margin-bottom: 24px;
  color: #1a202c;
  font-size: 24px;
}

h3 {
  margin-bottom: 12px;
  color: #4a5568;
  font-size: 16px;
}

.panel {
  background: white;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 20px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.06);
}

/* 主题选择器 */
.theme-selector {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.theme-selector button {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: #edf2f7;
  color: #4a5568;
  border: 2px solid #e2e8f0;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s;
}

.theme-selector button:hover {
  background: #e2e8f0;
  border-color: #cbd5e0;
}

.theme-selector button.active {
  background: #ebf4ff;
  border-color: #4f6ef7;
  color: #4f6ef7;
  font-weight: 600;
}

.theme-color {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 2px solid rgba(0,0,0,0.1);
}

/* 工具栏 */
.toolbar {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.toolbar button {
  padding: 8px 14px;
  background: #4f6ef7;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  transition: all 0.2s;
  white-space: nowrap;
}

.toolbar button:hover {
  background: #3b5de7;
  transform: translateY(-1px);
  box-shadow: 0 2px 6px rgba(79, 110, 247, 0.3);
}

.toolbar button:active {
  transform: translateY(0);
}

/* 配置网格 */
.config-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 12px;
}

.config-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  background: #f7fafc;
  border-radius: 6px;
}

.config-item label {
  font-size: 13px;
  color: #4a5568;
  min-width: 80px;
}

.config-item input[type="range"] {
  flex: 1;
}

.config-item input[type="checkbox"] {
  width: 18px;
  height: 18px;
}

.config-item span {
  font-size: 13px;
  color: #718096;
  min-width: 30px;
}

/* 热区详情 */
.zone-detail {
  background: #f7fafc;
  padding: 16px;
  border-radius: 8px;
}

.detail-row {
  display: flex;
  margin-bottom: 8px;
  font-size: 14px;
}

.detail-label {
  min-width: 100px;
  color: #718096;
  font-weight: 500;
}

.detail-value {
  color: #2d3748;
}

.detail-actions {
  display: flex;
  gap: 8px;
  margin-top: 12px;
  flex-wrap: wrap;
}

.detail-actions input {
  flex: 1;
  min-width: 150px;
  padding: 6px 12px;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  font-size: 14px;
}

.detail-actions button {
  padding: 6px 12px;
  background: #4f6ef7;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
}

.detail-actions button:hover {
  background: #3b5de7;
}

/* 热区列表 */
.zone-list {
  max-height: 400px;
  overflow-y: auto;
}

.zone-item {
  padding: 12px;
  background: white;
  border: 2px solid #e2e8f0;
  border-radius: 8px;
  margin-bottom: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.zone-item:hover {
  border-color: #cbd5e0;
  box-shadow: 0 2px 6px rgba(0,0,0,0.05);
}

.zone-item.active {
  border-color: #4f6ef7;
  background: #ebf4ff;
}

.zone-item.disabled {
  opacity: 0.6;
  background: #f7fafc;
}

.zone-item.hidden {
  opacity: 0.3;
  border-style: dashed;
}

.zone-item-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.zone-name {
  font-weight: 600;
  color: #2d3748;
}

.zone-badges {
  display: flex;
  gap: 4px;
}

.badge {
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 11px;
  font-weight: 600;
}

.badge-disabled {
  background: #fed7d7;
  color: #c53030;
}

.badge-hidden {
  background: #fefcbf;
  color: #975a16;
}

.zone-item-info {
  color: #718096;
  font-size: 12px;
  margin-bottom: 8px;
}

.zone-item-actions {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.zone-item-actions button {
  padding: 4px 10px;
  background: #edf2f7;
  color: #4a5568;
  border: 1px solid #e2e8f0;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  transition: all 0.2s;
}

.zone-item-actions button:hover {
  background: #e2e8f0;
}

.zone-item-actions button.btn-danger {
  background: #fff5f5;
  color: #e53e3e;
  border-color: #fed7d7;
}

.zone-item-actions button.btn-danger:hover {
  background: #fed7d7;
}

.empty {
  color: #a0aec0;
  font-style: italic;
  padding: 20px;
  text-align: center;
}

/* 事件日志 */
.log-controls {
  display: flex;
  gap: 16px;
  margin-bottom: 12px;
  align-items: center;
}

.log-controls button {
  padding: 6px 12px;
  background: #edf2f7;
  color: #4a5568;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
}

.log-controls label {
  font-size: 13px;
  color: #4a5568;
  display: flex;
  align-items: center;
  gap: 6px;
}

.log-list {
  max-height: 250px;
  overflow-y: auto;
  background: #1a202c;
  border-radius: 8px;
  padding: 12px;
  font-family: 'SF Mono', 'Monaco', 'Inconsolata', 'Fira Code', monospace;
}

.log-item {
  padding: 3px 0;
  font-size: 12px;
  display: flex;
  gap: 10px;
}

.log-time {
  color: #718096;
  min-width: 70px;
}

.log-message {
  flex: 1;
}

.log-create { color: #68d391; }
.log-update { color: #63b3ed; }
.log-delete { color: #fc8181; }
.log-click { color: #fbd38d; }
.log-focus { color: #b794f4; }
.log-hover { color: #81e6d9; }
.log-leave { color: #a0aec0; }
.log-draw { color: #f687b3; }
.log-drag { color: #4fd1c5; }
.log-info { color: #e2e8f0; }
.log-warning { color: #fbd38d; }
</style>