const path = require('path')
const { VueLoaderPlugin } = require('vue-loader')

// 基础配置
const baseConfig = {
  mode: 'production',
  entry: './src/index.js',
  externals: {
    vue: {
      commonjs: 'vue',
      commonjs2: 'vue',
      amd: 'vue',
      root: 'Vue'
    }
  },
  module: {
    rules: [
      {
        test: /\.vue$/,
        loader: 'vue-loader'
      },
      {
        test: /\.js$/,
        loader: 'babel-loader',
        exclude: /node_modules/
      },
      {
        test: /\.css$/,
        use: ['vue-style-loader', 'css-loader']
      }
    ]
  },
  plugins: [
    new VueLoaderPlugin()
  ],
  resolve: {
    extensions: ['.js', '.vue', '.json'],
    alias: {
      '@': path.resolve(__dirname, 'src')
    }
  }
}

// CommonJS 格式（用于 Node.js require）
const commonConfig = {
  ...baseConfig,
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: 'vue2-image-hotzone.common.js',
    library: {
      type: 'commonjs2'
    }
  }
}

// ESM 格式（用于 import）
const esmConfig = {
  ...baseConfig,
  experiments: {
    outputModule: true
  },
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: 'vue2-image-hotzone.esm.js',
    library: {
      type: 'module'
    }
  }
}

// UMD 格式（用于浏览器 script 标签）
const umdConfig = {
  ...baseConfig,
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: 'vue2-image-hotzone.umd.js',
    library: {
      name: 'Vue2ImageHotzone',
      type: 'umd',
      export: 'default'
    },
    globalObject: 'this'
  }
}

// 导出所有配置，webpack会并行构建
module.exports = [commonConfig, esmConfig, umdConfig]