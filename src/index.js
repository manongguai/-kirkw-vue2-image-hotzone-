import ImageHotzone from './components/ImageHotzone.vue'

// 插件安装方法
ImageHotzone.install = function(Vue) {
  Vue.component(ImageHotzone.name, ImageHotzone)
}

// 支持标签引入
if (typeof window !== 'undefined' && window.Vue) {
  window.Vue.use(ImageHotzone)
}

export default ImageHotzone