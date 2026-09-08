<template>
  <div 
    class="hotzone-wrapper" 
    ref="wrapper"
    @mousedown="onWrapperMouseDown"
    @touchstart.prevent="onWrapperTouchStart"
  >
    <img 
      :src="src" 
      ref="img" 
      @load="updateSize"
      draggable="false"
    />
    
    <!-- 绘制中的矩形 -->
    <div 
      v-if="drawing" 
      class="drawing-rect" 
      :style="drawingStyle"
    ></div>
    
    <!-- 已创建的热区 -->
    <div
      v-for="zone in localZones"
      :key="zone.id"
      class="zone-rect"
      :class="{ 
        active: activeZone === zone.id,
        hover: hoveredZone === zone.id && activeZone !== zone.id
      }"
      :style="getZoneStyle(zone)"
      @mousedown.stop="onZoneMouseDown($event, zone)"
      @mouseenter="onZoneMouseEnter(zone)"
      @mouseleave="onZoneMouseLeave(zone)"
      @touchstart.stop.prevent="onZoneTouchStart($event, zone)"
    >
      <!-- 标签居中显示 - 无背景 -->
      <span 
        v-if="mergedConfig.showLabel && (zone.label || zone.title)" 
        class="zone-label" 
        :style="getLabelStyle(zone)"
      >
        {{ zone.label || zone.title || '' }}
      </span>
      
      <!-- 8个拖拽手柄 -->
      <template v-if="mergedConfig.enableResize && mergedConfig.showHandles">
        <span
          v-for="handle in handles"
          :key="handle"
          :class="['handle', handle]"
          :style="getHandleStyle(zone)"
          @mousedown.stop="onHandleMouseDown($event, zone, handle)"
          @touchstart.stop.prevent="onHandleTouchStart($event, zone, handle)"
        ></span>
      </template>
    </div>
  </div>
</template>

<script>
export default {
  name: 'ImageHotzone',
  props: {
    // 图片地址
    src: {
      type: String,
      required: true
    },
    // 热区数据（支持.sync修饰符）
    zones: {
      type: Array,
      default: () => []
    },
    // 主题配置
    theme: {
      type: Object,
      default: () => ({})
    },
    // 功能配置
    config: {
      type: Object,
      default: () => ({})
    }
  },
  data() {
    return {
      localZones: [],
      wrapperWidth: 0,
      wrapperHeight: 0,
      drawing: false,
      drawStart: { x: 0, y: 0 },
      drawCurrent: { x: 0, y: 0 },
      activeZone: null,
      hoveredZone: null,
      dragData: null,
      handles: ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'],
      updatingFromParent: false,
      updatingFromLocal: false,
      drawEventsBound: false,
      dragEventsBound: false,
      // 性能优化：缓存计算
      resizeTimer: null,
      updateTimer: null,
      // requestAnimationFrame ID
      rafId: null
    }
  },
  computed: {
    // 合并默认主题和用户自定义主题
    themeConfig() {
      const defaultTheme = {
        // 绘制中虚线框
        drawingLineColor: '#4f6ef7',
        drawingLineWidth: 2,
        drawingFillColor: 'rgba(79, 110, 247, 0.15)',
        
        // 热区默认状态
        zoneBorderColor: '#4f6ef7',
        zoneBorderWidth: 2,
        zoneFillColor: 'rgba(79, 110, 247, 0.2)',
        zoneBorderStyle: 'solid',
        zoneOpacity: 1,
        
        // 热区激活状态
        zoneActiveBorderColor: '#e53e3e',
        zoneActiveFillColor: 'rgba(229, 62, 62, 0.15)',
        zoneActiveBorderStyle: 'solid',
        zoneActiveShadow: '0 0 0 2px rgba(229, 62, 62, 0.3)',
        
        // 热区悬停状态
        zoneHoverBorderColor: '#718096',
        zoneHoverFillColor: 'rgba(113, 128, 150, 0.2)',
        
        // 手柄样式
        handleSize: 10,
        handleColor: '#ffffff',
        handleBorderColor: '#4f6ef7',
        handleBorderWidth: 2,
        handleActiveBorderColor: '#e53e3e',
        handleHoverColor: '#4f6ef7',
        handleActiveHoverColor: '#e53e3e',
        handleBorderRadius: '3px',
        handleShadow: '0 1px 4px rgba(0,0,0,0.15)',
        
        // 标签样式 - 默认无背景
        labelColor: '#333333',
        labelFontSize: '12px',
        labelFontWeight: '600',
        labelBackgroundColor: 'transparent',
        labelPadding: '2px 4px',
        labelBorderRadius: '0px',
        labelMaxWidth: '90%',
        labelTextShadow: 'none',
        
        // 过渡动画
        transitionDuration: '0s',
        transitionTiming: 'ease'
      }
      
      return { ...defaultTheme, ...this.theme }
    },
    
    // 合并默认配置和用户配置
    mergedConfig() {
      const defaultConfig = {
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
        gridSize: 5,
        // 性能优化选项
        useAnimationFrame: true,
        debounceUpdate: true,
      }
      
      return { ...defaultConfig, ...this.config }
    },
    
    drawingStyle() {
      if (!this.drawing) return { display: 'none' }
      const x1 = this.drawStart.x
      const y1 = this.drawStart.y
      const x2 = this.drawCurrent.x
      const y2 = this.drawCurrent.y
      
      const theme = this.themeConfig
      
      return {
        left: Math.min(x1, x2) + 'px',
        top: Math.min(y1, y2) + 'px',
        width: Math.abs(x2 - x1) + 'px',
        height: Math.abs(y2 - y1) + 'px',
        border: `${theme.drawingLineWidth}px dashed ${theme.drawingLineColor}`,
        backgroundColor: theme.drawingFillColor
      }
    }
  },
  watch: {
    zones: {
      immediate: true,
      handler(val) {
        if (this.updatingFromLocal) {
          this.updatingFromLocal = false
          return
        }
        
        this.updatingFromParent = true
        
        if (val && Array.isArray(val)) {
          this.localZones = val.map(z => this.normalizeZone(z))
        }
        
        this.$nextTick(() => {
          this.updatingFromParent = false
        })
      }
    },
    localZones: {
      deep: true,
      handler(val) {
        if (this.updatingFromParent) {
          return
        }
        
        // 防抖更新
        if (this.mergedConfig.debounceUpdate) {
          clearTimeout(this.updateTimer)
          this.updateTimer = setTimeout(() => {
            this.emitZonesUpdate(val)
          }, 50)
        } else {
          this.emitZonesUpdate(val)
        }
      }
    }
  },
  mounted() {
    this.$nextTick(() => {
      this.updateSize()
    })
    window.addEventListener('resize', this.onResize)
    document.addEventListener('keydown', this.onKeyDown)
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.onResize)
    document.removeEventListener('keydown', this.onKeyDown)
    this.unbindDrawEvents()
    this.unbindDragEvents()
    clearTimeout(this.resizeTimer)
    clearTimeout(this.updateTimer)
    if (this.rafId) {
      cancelAnimationFrame(this.rafId)
    }
  },
  methods: {
    emitZonesUpdate(val) {
      this.updatingFromLocal = true
      const cleanZones = val.map(z => this.cleanZoneData(z))
      this.$emit('update:zones', cleanZones)
      this.$emit('change', cleanZones)
    },
    
    // ========== 数据标准化 ==========
    normalizeZone(zone) {
      return {
        id: zone.id || this.generateId(),
        x: Number(zone.x) || 0,
        y: Number(zone.y) || 0,
        width: Number(zone.width) || 0,
        height: Number(zone.height) || 0,
        label: zone.label || zone.title || '',
        title: zone.title || zone.label || '',
        data: zone.data || {},
        style: zone.style || {},
        disabled: zone.disabled || false,
        visible: zone.visible !== false,
        draggable: zone.draggable !== false,
        resizable: zone.resizable !== false,
      }
    },
    
    cleanZoneData(zone) {
      return {
        id: zone.id,
        x: Number(zone.x.toFixed(2)),
        y: Number(zone.y.toFixed(2)),
        width: Number(zone.width.toFixed(2)),
        height: Number(zone.height.toFixed(2)),
        label: zone.label,
        title: zone.title,
        data: zone.data,
        disabled: zone.disabled,
        visible: zone.visible,
        draggable: zone.draggable,
        resizable: zone.resizable,
        style: zone.style
      }
    },
    
    generateId() {
      return 'zone_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9)
    },
    
    // ========== 尺寸计算 ==========
    updateSize() {
      const wrapper = this.$refs.wrapper
      if (wrapper) {
        const oldWidth = this.wrapperWidth
        const oldHeight = this.wrapperHeight
        
        this.wrapperWidth = wrapper.offsetWidth
        this.wrapperHeight = wrapper.offsetHeight
        
        if (oldWidth !== this.wrapperWidth || oldHeight !== this.wrapperHeight) {
          this.$emit('resize', {
            width: this.wrapperWidth,
            height: this.wrapperHeight
          })
        }
      }
    },
    
    onResize() {
      clearTimeout(this.resizeTimer)
      this.resizeTimer = setTimeout(() => {
        this.updateSize()
      }, 100)
    },
    
    // ========== 坐标转换 ==========
    getMousePos(e) {
      const wrapper = this.$refs.wrapper
      if (!wrapper) return { x: 0, y: 0 }
      const rect = wrapper.getBoundingClientRect()
      const clientX = e.touches ? e.touches[0].clientX : e.clientX
      const clientY = e.touches ? e.touches[0].clientY : e.clientY
      return {
        x: clientX - rect.left,
        y: clientY - rect.top
      }
    },
    
    toPercent(px, py) {
      if (this.wrapperWidth === 0 || this.wrapperHeight === 0) {
        return { x: 0, y: 0 }
      }
      
      let x = (px / this.wrapperWidth) * 100
      let y = (py / this.wrapperHeight) * 100
      
      if (this.mergedConfig.snapToGrid) {
        const gridSize = this.mergedConfig.gridSize || 5
        x = Math.round(x / gridSize) * gridSize
        y = Math.round(y / gridSize) * gridSize
      }
      
      return { x, y }
    },
    
    getZoneStyle(zone) {
      const theme = this.themeConfig
      const isActive = this.activeZone === zone.id
      const isHovered = this.hoveredZone === zone.id && !isActive
      
      let borderColor, fillColor, borderStyle, shadow, opacity
      
      if (isActive) {
        borderColor = zone.style?.activeBorderColor || theme.zoneActiveBorderColor
        fillColor = zone.style?.activeFillColor || theme.zoneActiveFillColor
        borderStyle = theme.zoneActiveBorderStyle
        shadow = theme.zoneActiveShadow
        opacity = 1
      } else if (isHovered) {
        borderColor = theme.zoneHoverBorderColor
        fillColor = theme.zoneHoverFillColor
        borderStyle = theme.zoneBorderStyle
        shadow = 'none'
        opacity = 1
      } else {
        borderColor = zone.style?.borderColor || theme.zoneBorderColor
        fillColor = zone.style?.fillColor || theme.zoneFillColor
        borderStyle = theme.zoneBorderStyle
        shadow = 'none'
        opacity = theme.zoneOpacity
      }
      
      const baseStyle = {
        left: (zone.x / 100 * this.wrapperWidth) + 'px',
        top: (zone.y / 100 * this.wrapperHeight) + 'px',
        width: (zone.width / 100 * this.wrapperWidth) + 'px',
        height: (zone.height / 100 * this.wrapperHeight) + 'px',
        border: `${theme.zoneBorderWidth}px ${borderStyle} ${borderColor}`,
        backgroundColor: fillColor,
        boxShadow: shadow,
        opacity: zone.visible !== false ? opacity : 0,
        cursor: zone.disabled ? 'not-allowed' : (this.mergedConfig.enableMove && zone.draggable !== false ? 'move' : 'default'),
        pointerEvents: zone.disabled ? 'none' : 'auto',
        transition: isActive || isHovered ? `box-shadow ${theme.transitionDuration} ${theme.transitionTiming}` : 'none'
      }
      
      if (zone.style && typeof zone.style === 'object') {
        const { borderColor: bc, fillColor: fc, activeBorderColor: abc, activeFillColor: afc, ...restStyle } = zone.style
        return { ...baseStyle, ...restStyle }
      }
      
      return baseStyle
    },
    
    getHandleStyle(zone) {
      const theme = this.themeConfig
      const isActive = this.activeZone === zone.id
      const size = theme.handleSize
      
      if (!this.mergedConfig.showHandles) {
        return { display: 'none' }
      }
      
      return {
        width: size + 'px',
        height: size + 'px',
        backgroundColor: theme.handleColor,
        border: `${theme.handleBorderWidth}px solid ${isActive ? theme.handleActiveBorderColor : theme.handleBorderColor}`,
        borderRadius: theme.handleBorderRadius,
        boxShadow: theme.handleShadow,
        transition: 'none'
      }
    },
    
    getLabelStyle(zone) {
      const theme = this.themeConfig
      const isActive = this.activeZone === zone.id
      
      return {
        color: zone.style?.labelColor || theme.labelColor,
        fontSize: theme.labelFontSize,
        fontWeight: theme.labelFontWeight,
        backgroundColor: zone.style?.labelBackgroundColor || theme.labelBackgroundColor,
        padding: theme.labelPadding,
        borderRadius: theme.labelBorderRadius,
        maxWidth: theme.labelMaxWidth,
        textShadow: theme.labelTextShadow,
        // 居中定位
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        textAlign: 'center',
        pointerEvents: 'none',
        zIndex: 25,
        lineHeight: '1.2',
        // 激活状态加粗
        opacity: isActive ? 1 : 0.8
      }
    },
    
    // ========== 键盘事件 ==========
    onKeyDown(e) {
      if ((e.key === 'Delete' || e.key === 'Backspace') && this.activeZone) {
        if (this.mergedConfig.enableDelete) {
          e.preventDefault()
          this.removeZone(this.activeZone)
          this.$emit('zone-deleted-by-keyboard', this.activeZone)
        }
      }
      
      if (e.key === 'Escape') {
        this.activeZone = null
        this.unbindDragEvents()
        this.unbindDrawEvents()
        this.drawing = false
        this.dragData = null
        this.$emit('selection-cleared')
      }
    },
    
    // ========== 事件绑定/解绑管理 ==========
    bindDrawEvents() {
      if (this.drawEventsBound) return
      
      document.addEventListener('mousemove', this.onDrawMove)
      document.addEventListener('mouseup', this.onDrawEnd)
      document.addEventListener('touchmove', this.onDrawMove, { passive: false })
      document.addEventListener('touchend', this.onDrawEnd)
      
      this.drawEventsBound = true
    },
    
    unbindDrawEvents() {
      if (!this.drawEventsBound) return
      
      document.removeEventListener('mousemove', this.onDrawMove)
      document.removeEventListener('mouseup', this.onDrawEnd)
      document.removeEventListener('touchmove', this.onDrawMove)
      document.removeEventListener('touchend', this.onDrawEnd)
      
      this.drawEventsBound = false
    },
    
    bindDragEvents() {
      if (this.dragEventsBound) return
      
      document.addEventListener('mousemove', this.onDragMove)
      document.addEventListener('mouseup', this.onDragEnd)
      document.addEventListener('touchmove', this.onDragMove, { passive: false })
      document.addEventListener('touchend', this.onDragEnd)
      
      this.dragEventsBound = true
    },
    
    unbindDragEvents() {
      if (!this.dragEventsBound) return
      
      document.removeEventListener('mousemove', this.onDragMove)
      document.removeEventListener('mouseup', this.onDragEnd)
      document.removeEventListener('touchmove', this.onDragMove)
      document.removeEventListener('touchend', this.onDragEnd)
      
      this.dragEventsBound = false
    },
    
    // ========== 绘制新热区 ==========
    onWrapperMouseDown(e) {
      if (e.button !== 0) return
      if (!this.mergedConfig.enableDraw) return
      this.startDraw(e)
    },
    
    onWrapperTouchStart(e) {
      if (!this.mergedConfig.enableDraw) return
      this.startDraw(e)
    },
    
    startDraw(e) {
      this.unbindDragEvents()
      this.dragData = null
      
      if (this.localZones.length >= (this.mergedConfig.maxZones || 20)) {
        this.$emit('max-reached', this.mergedConfig.maxZones)
        return
      }
      
      const pos = this.getMousePos(e)
      this.drawing = true
      this.drawStart = pos
      this.drawCurrent = pos
      this.activeZone = null
      
      this.$emit('draw-start', { x: pos.x, y: pos.y })
      
      this.bindDrawEvents()
    },
    
    onDrawMove(e) {
      if (!this.drawing) {
        this.unbindDrawEvents()
        return
      }
      e.preventDefault()
      
      if (this.mergedConfig.useAnimationFrame) {
        if (this.rafId) return
        this.rafId = requestAnimationFrame(() => {
          this.rafId = null
          this.drawCurrent = this.getMousePos(e)
          
          const x1 = this.drawStart.x
          const y1 = this.drawStart.y
          const x2 = this.drawCurrent.x
          const y2 = this.drawCurrent.y
          
          const left = Math.min(x1, x2)
          const top = Math.min(y1, y2)
          const width = Math.abs(x2 - x1)
          const height = Math.abs(y2 - y1)
          
          this.$emit('drawing', { x: left, y: top, width, height })
        })
      } else {
        this.drawCurrent = this.getMousePos(e)
        
        const x1 = this.drawStart.x
        const y1 = this.drawStart.y
        const x2 = this.drawCurrent.x
        const y2 = this.drawCurrent.y
        
        const left = Math.min(x1, x2)
        const top = Math.min(y1, y2)
        const width = Math.abs(x2 - x1)
        const height = Math.abs(y2 - y1)
        
        this.$emit('drawing', { x: left, y: top, width, height })
      }
    },
    
    onDrawEnd() {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId)
        this.rafId = null
      }
      
      if (!this.drawing) {
        this.unbindDrawEvents()
        return
      }
      
      this.unbindDrawEvents()
      
      const x1 = this.drawStart.x
      const y1 = this.drawStart.y
      const x2 = this.drawCurrent.x
      const y2 = this.drawCurrent.y
      
      const left = Math.min(x1, x2)
      const top = Math.min(y1, y2)
      const width = Math.abs(x2 - x1)
      const height = Math.abs(y2 - y1)
      
      const minPx = (this.mergedConfig.minSize || 2) / 100 * Math.min(this.wrapperWidth, this.wrapperHeight)
      
      this.$emit('draw-end', {
        x: left, y: top, width, height,
        valid: width >= minPx && height >= minPx
      })
      
      if (width >= minPx && height >= minPx) {
        const percentPos = this.toPercent(left, top)
        const percentSize = this.toPercent(width, height)
        
        const newZone = {
          id: this.generateId(),
          x: percentPos.x,
          y: percentPos.y,
          width: percentSize.x,
          height: percentSize.y,
          label: `热区${this.localZones.length + 1}`,
          title: `热区${this.localZones.length + 1}`,
          data: {},
          disabled: false,
          visible: true,
          draggable: true,
          resizable: true,
          style: {}
        }
        
        this.localZones.push(newZone)
        this.activeZone = newZone.id
        this.$emit('zone-created', { ...newZone })
      }
      
      this.drawing = false
    },
    
    // ========== 热区交互事件 ==========
    onZoneMouseEnter(zone) {
      this.hoveredZone = zone.id
      this.$emit('zone-hover', { ...zone })
    },
    
    onZoneMouseLeave(zone) {
      if (this.hoveredZone === zone.id) {
        this.hoveredZone = null
        this.$emit('zone-leave', { ...zone })
      }
    },
    
    onZoneMouseDown(e, zone) {
      if (e.button !== 0) return
      if (!this.mergedConfig.enableMove) return
      if (zone.disabled || zone.draggable === false) return
      this.startDrag(e, zone, null)
      this.$emit('zone-click', { ...zone })
    },
    
    onZoneTouchStart(e, zone) {
      if (!this.mergedConfig.enableMove) return
      if (zone.disabled || zone.draggable === false) return
      this.startDrag(e, zone, null)
      this.$emit('zone-click', { ...zone })
    },
    
    onHandleMouseDown(e, zone, handle) {
      if (e.button !== 0) return
      if (!this.mergedConfig.enableResize) return
      if (zone.disabled || zone.resizable === false) return
      this.startDrag(e, zone, handle)
    },
    
    onHandleTouchStart(e, zone, handle) {
      if (!this.mergedConfig.enableResize) return
      if (zone.disabled || zone.resizable === false) return
      this.startDrag(e, zone, handle)
    },
    
    startDrag(e, zone, handle) {
      this.unbindDrawEvents()
      this.drawing = false
      if (this.rafId) {
        cancelAnimationFrame(this.rafId)
        this.rafId = null
      }
      
      const prevActiveZone = this.activeZone
      this.activeZone = zone.id
      
      if (prevActiveZone !== zone.id) {
        this.$emit('zone-focus', { ...zone })
      }
      
      const pos = this.getMousePos(e)
      
      this.dragData = {
        zoneId: zone.id,
        startMouse: pos,
        startZone: { ...zone },
        handle: handle
      }
      
      this.$emit('drag-start', {
        zone: { ...zone },
        handle: handle,
        type: handle ? 'resize' : 'move'
      })
      
      this.bindDragEvents()
    },
    
    onDragMove(e) {
      if (!this.dragData) {
        this.unbindDragEvents()
        return
      }
      e.preventDefault()
      
      if (this.mergedConfig.useAnimationFrame) {
        if (this.rafId) return
        this.rafId = requestAnimationFrame(() => {
          this.rafId = null
          this.processDrag(e)
        })
      } else {
        this.processDrag(e)
      }
    },
    
    processDrag(e) {
      if (!this.dragData) return
      const pos = this.getMousePos(e)
      const size = {
        width: this.wrapperWidth,
        height: this.wrapperHeight
      }
      const zoneIndex = this.localZones.findIndex(z => z.id === this.dragData.zoneId)
      if (zoneIndex === -1) {
        this.unbindDragEvents()
        this.dragData = null
        return
      }
      const start = this.dragData.startZone
      const minSize = this.mergedConfig.minSize || 2
      const handle = this.dragData.handle
      let zone = { ...this.localZones[zoneIndex] }

      if (handle) {
        // -------- 缩放逻辑：像素空间操作四条边，防止左右/上下交叉反向 --------
        const mousePxX = pos.x
        const mousePxY = pos.y

        // 起始热区 像素四边
        const startPxLeft = (start.x / 100) * size.width
        const startPxTop = (start.y / 100) * size.height
        const startPxRight = startPxLeft + (start.width / 100) * size.width
        const startPxBottom = startPxTop + (start.height / 100) * size.height

        let pxL = startPxLeft
        let pxT = startPxTop
        let pxR = startPxRight
        let pxB = startPxBottom

        // 根据手柄修改对应边
        if (handle.includes('w')) pxL = mousePxX
        if (handle.includes('e')) pxR = mousePxX
        if (handle.includes('n')) pxT = mousePxY
        if (handle.includes('s')) pxB = mousePxY

        const minPxW = (minSize / 100) * size.width
        const minPxH = (minSize / 100) * size.height

        // 防止左右交叉反向：宽度小于最小像素宽度时锁边
        if (pxR - pxL < minPxW) {
          if (handle.includes('w')) {
            // 拖动左边，固定右边不动，左边向内推
            pxL = pxR - minPxW
          } else {
            // 拖动右边，固定左边不动，右边向内收
            pxR = pxL + minPxW
          }
        }

        // 防止上下交叉反向：高度小于最小像素高度时锁边
        if (pxB - pxT < minPxH) {
          if (handle.includes('n')) {
            // 拖动上边，固定底边不动
            pxT = pxB - minPxH
          } else {
            // 拖动底边，固定顶边不动
            pxB = pxT + minPxH
          }
        }

        // 限制不能跑出容器
        pxL = Math.max(0, Math.min(pxL, size.width))
        pxR = Math.max(0, Math.min(pxR, size.width))
        pxT = Math.max(0, Math.min(pxT, size.height))
        pxB = Math.max(0, Math.min(pxB, size.height))

        // 兜底最小像素宽高
        const targetW = Math.max(pxR - pxL, minPxW)
        const targetH = Math.max(pxB - pxT, minPxH)

        // 转回百分比单位
        zone.x = (pxL / size.width) * 100
        zone.y = (pxT / size.height) * 100
        zone.width = (targetW / size.width) * 100
        zone.height = (targetH / size.height) * 100

        // 整体边界二次兜底
        zone.x = Math.max(0, Math.min(zone.x, 100 - zone.width))
        zone.y = Math.max(0, Math.min(zone.y, 100 - zone.height))

        this.$emit('resizing', {
          zone: { ...zone },
          handle: handle,
          originalZone: { ...start }
        })
      } else {
        // -------- 移动热区逻辑保持原有不变 --------
        const dx = (pos.x - this.dragData.startMouse.x) / size.width * 100
        const dy = (pos.y - this.dragData.startMouse.y) / size.height * 100
        let newX = start.x + dx
        let newY = start.y + dy
        newX = Math.max(0, Math.min(newX, 100 - zone.width))
        newY = Math.max(0, Math.min(newY, 100 - zone.height))
        zone.x = newX
        zone.y = newY
        this.$emit('moving', {
          zone: { ...zone },
          originalZone: { ...start }
        })
      }

      this.$set(this.localZones, zoneIndex, zone)
      this.$emit('zone-updated', { ...zone })
    },

    onDragEnd() {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId)
        this.rafId = null
      }
      
      if (this.dragData) {
        const zone = this.localZones.find(z => z.id === this.dragData.zoneId)
        if (zone) {
          this.$emit('drag-end', {
            zone: { ...zone },
            type: this.dragData.handle ? 'resize' : 'move'
          })
        }
      }
      
      this.unbindDragEvents()
      this.dragData = null
    },
    
    // ========== 公共方法 ==========
    addZone(zoneData) {
      if (this.localZones.length >= (this.mergedConfig.maxZones || 20)) {
        this.$emit('max-reached', this.mergedConfig.maxZones)
        return null
      }
      
      const newZone = this.normalizeZone({
        id: zoneData.id || this.generateId(),
        x: zoneData.x || 10,
        y: zoneData.y || 10,
        width: zoneData.width || 20,
        height: zoneData.height || 20,
        label: zoneData.label || `热区${this.localZones.length + 1}`,
        title: zoneData.title || zoneData.label || `热区${this.localZones.length + 1}`,
        data: zoneData.data || {},
        disabled: zoneData.disabled || false,
        visible: zoneData.visible !== false,
        draggable: zoneData.draggable !== false,
        resizable: zoneData.resizable !== false,
        style: zoneData.style || {}
      })
      
      newZone.x = Math.max(0, Math.min(newZone.x, 100 - newZone.width))
      newZone.y = Math.max(0, Math.min(newZone.y, 100 - newZone.height))
      
      this.localZones.push(newZone)
      this.activeZone = newZone.id
      this.$emit('zone-created', { ...newZone })
      
      return newZone
    },
    
    addZones(zonesData) {
      if (!Array.isArray(zonesData)) return []
      return zonesData.map(data => this.addZone(data)).filter(Boolean)
    },
    
    updateZone(zoneId, updates) {
      const index = this.localZones.findIndex(z => z.id === zoneId)
      if (index === -1) return false
      
      const zone = this.localZones[index]
      const updatedZone = { ...zone }
      
      if (updates.x !== undefined) updatedZone.x = Number(updates.x)
      if (updates.y !== undefined) updatedZone.y = Number(updates.y)
      if (updates.width !== undefined) updatedZone.width = Number(updates.width)
      if (updates.height !== undefined) updatedZone.height = Number(updates.height)
      if (updates.label !== undefined) updatedZone.label = updates.label
      if (updates.title !== undefined) updatedZone.title = updates.title
      if (updates.data !== undefined) updatedZone.data = { ...zone.data, ...updates.data }
      if (updates.disabled !== undefined) updatedZone.disabled = updates.disabled
      if (updates.visible !== undefined) updatedZone.visible = updates.visible
      if (updates.draggable !== undefined) updatedZone.draggable = updates.draggable
      if (updates.resizable !== undefined) updatedZone.resizable = updates.resizable
      if (updates.style !== undefined) updatedZone.style = { ...zone.style, ...updates.style }
      
      updatedZone.x = Math.max(0, Math.min(updatedZone.x, 100 - updatedZone.width))
      updatedZone.y = Math.max(0, Math.min(updatedZone.y, 100 - updatedZone.height))
      
      this.$set(this.localZones, index, updatedZone)
      this.$emit('zone-updated', { ...updatedZone })
      
      return true
    },
    
    setActiveZone(zoneId) {
      if (zoneId === null) {
        this.activeZone = null
        this.$emit('selection-cleared')
        return
      }
      const zone = this.localZones.find(z => z.id === zoneId)
      if (zone) {
        this.activeZone = zoneId
        this.$emit('zone-focus', { ...zone })
      }
    },
    
    getActiveZone() {
      if (!this.activeZone) return null
      const zone = this.localZones.find(z => z.id === this.activeZone)
      return zone ? { ...zone } : null
    },
    
    getZone(zoneId) {
      const zone = this.localZones.find(z => z.id === zoneId)
      return zone ? { ...zone } : null
    },
    
    getAllZones() {
      return this.localZones.map(z => ({ ...z }))
    },
    
    removeZone(zoneId) {
      const index = this.localZones.findIndex(z => z.id === zoneId)
      if (index !== -1) {
        const removed = this.localZones.splice(index, 1)[0]
        if (this.activeZone === zoneId) this.activeZone = null
        if (this.hoveredZone === zoneId) this.hoveredZone = null
        this.$emit('zone-deleted', removed)
        return true
      }
      return false
    },
    
    clearAll() {
      this.unbindDrawEvents()
      this.unbindDragEvents()
      this.drawing = false
      this.dragData = null
      this.activeZone = null
      this.hoveredZone = null
      if (this.rafId) {
        cancelAnimationFrame(this.rafId)
        this.rafId = null
      }
      this.localZones = []
      this.$emit('all-cleared')
    },
    
    exportZones() {
      return this.localZones.map(z => this.cleanZoneData(z))
    },
    
    importZones(zonesData) {
      if (!Array.isArray(zonesData)) return
      this.clearAll()
      this.addZones(zonesData)
      this.$emit('zones-imported', this.localZones.length)
    },
    
    getSize() {
      return { width: this.wrapperWidth, height: this.wrapperHeight }
    },
    
    disableZone(zoneId) { this.updateZone(zoneId, { disabled: true }) },
    enableZone(zoneId) { this.updateZone(zoneId, { disabled: false }) },
    hideZone(zoneId) { this.updateZone(zoneId, { visible: false }) },
    showZone(zoneId) { this.updateZone(zoneId, { visible: true }) }
  }
}
</script>

<style scoped>
.hotzone-wrapper {
  position: relative;
  display: inline-block;
  width: 100%;
  cursor: crosshair;
  line-height: 0;
  user-select: none;
}

.hotzone-wrapper img {
  width: 100%;
  height: auto;
  display: block;
  pointer-events: none;
  user-select: none;
}

.drawing-rect {
  position: absolute;
  top: 0;
  left: 0;
  pointer-events: none;
  z-index: 5;
}

.zone-rect {
  position: absolute;
  top: 0;
  left: 0;
  box-sizing: border-box;
  z-index: 10;
}

.zone-label {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  text-align: center;
  pointer-events: none;
  z-index: 25;
}

.handle {
  position: absolute;
  z-index: 20;
  box-sizing: border-box;
}

/* 手柄位置 */
.handle.nw { top: -5px; left: -5px; cursor: nw-resize; }
.handle.n  { top: -5px; left: calc(50% - 5px); cursor: n-resize; }
.handle.ne { top: -5px; right: -5px; cursor: ne-resize; }
.handle.e  { top: calc(50% - 5px); right: -5px; cursor: e-resize; }
.handle.se { bottom: -5px; right: -5px; cursor: se-resize; }
.handle.s  { bottom: -5px; left: calc(50% - 5px); cursor: s-resize; }
.handle.sw { bottom: -5px; left: -5px; cursor: sw-resize; }
.handle.w  { top: calc(50% - 5px); left: -5px; cursor: w-resize; }
</style>