const { defineConfig } = require('@vue/cli-service');
const webpack = require('webpack');

module.exports = defineConfig({
  // 公共路径配置
  publicPath: process.env.NODE_ENV === 'production' ? './' : '/',
  
  // 输出目录
  outputDir: 'dist',
  
  // 静态资源目录
  assetsDir: 'static',
  // 开发服务器配置
  devServer: {
    port: 8080,
    open: true,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        ws: true,
      },
    },
    // 抑制 webpack-dev-server 的错误覆盖层中的 ResizeObserver 错误
    client: {
      overlay: {
        errors: true,
        warnings: false,
        runtimeErrors: (error) => {
          const ignoreErrors = [
            'ResizeObserver loop completed with undelivered notifications',
            'ResizeObserver loop limit exceeded',
          ];
          if (ignoreErrors.some(e => error.message.includes(e))) {
            return false;
          }
          return true;
        },
      },
    },
  },

  // 生产构建配置
  productionSourceMap: false,

  // 禁用ESLint
  lintOnSave: false,

  // Webpack 配置
  configureWebpack: {
    resolve: {
      extensions: ['.ts', '.js', '.vue', '.json'],
      alias: {
        '@': require('path').resolve(__dirname, 'src'),
      },
    },
    plugins: [
      new webpack.DefinePlugin({
        // Vue 3 特性标志
        __VUE_OPTIONS_API__: JSON.stringify(true),
        __VUE_PROD_DEVTOOLS__: JSON.stringify(false),
        __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: JSON.stringify(false),
      }),
    ],
  },

  // CSS 配置
  css: {
    // 是否提取CSS到单独文件
    extract: process.env.NODE_ENV === 'production',
    // 是否开启CSS source map
    sourceMap: process.env.NODE_ENV !== 'production',
    loaderOptions: {
      less: {
        lessOptions: {
          javascriptEnabled: true,
        },
      },
      // PostCSS 配置已移至 postcss.config.js
    },
  },
  
  // 性能优化配置
  chainWebpack: config => {
    // 移动端适配
    config.module
      .rule('vue')
      .use('vue-loader')
      .tap(options => {
        options.compilerOptions = {
          ...options.compilerOptions,
          // 保留空白字符
          preserveWhitespace: false
        }
        return options
      })
    
    // 图片优化 - 暂时移除image-webpack-loader配置
    // config.module
    //   .rule('images')
    //   .test(/\.(gif|png|jpe?g|svg)(\?.*)?$/)
    //   .use('image-webpack-loader')
    //   .loader('image-webpack-loader')
    //   .options({
    //     disable: process.env.NODE_ENV !== 'production'
    //   })
    //   .end()
    
    // 预加载优化 - 检查插件是否存在
    if (config.plugins.has('preload')) {
      config.plugin('preload').tap(options => {
        options[0] = {
          rel: 'preload',
          include: 'initial',
          fileBlacklist: [/\.map$/, /hot-update\.js$/]
        }
        return options
      })
    }
    
    // 预取优化 - 检查插件是否存在
    if (config.plugins.has('prefetch')) {
      config.plugin('prefetch').tap(options => {
        options[0].fileBlacklist = options[0].fileBlacklist || []
        options[0].fileBlacklist.push(/\.map$/, /hot-update\.js$/)
        return options
      })
    }
  },
});
