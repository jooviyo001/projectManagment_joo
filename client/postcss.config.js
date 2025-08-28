module.exports = {
  plugins: [
    // 自动添加浏览器前缀
    require('autoprefixer')({
      overrideBrowserslist: [
        '> 1%',
        'last 2 versions',
        'not dead',
        'not ie 11',
        'iOS >= 9',
        'Android >= 4.4',
        'Chrome >= 60',
        'Firefox >= 60',
        'Safari >= 10',
        'Edge >= 79'
      ],
      // 网格布局支持
      grid: 'autoplace',
      // Flexbox 支持
      flexbox: 'no-2009'
    }),
    
    // CSS 压缩（仅在生产环境）
    ...(process.env.NODE_ENV === 'production' ? [
      require('cssnano')({
        preset: [
          'default',
          {
            // 保留重要注释
            discardComments: {
              removeAll: false,
            },
            // 标准化显示值
            normalizeDisplayValues: false,
            // 减少变换
            reduceTransforms: false,
          },
        ],
      })
    ] : []),
  ],
};