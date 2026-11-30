# 视频动效组件库

用于口播、教程和产品演示的 Canvas 动效。公开源码提供逐帧渲染接口，可传入自己的文字、颜色和媒体。

## 全部效果演示

61 个效果逐个实渲染，全片 4 分 04 秒。示例文字、数值和媒体均为演示内容。

https://github.com/user-attachments/assets/f63ee476-aae1-4fef-aff0-c6dc829cd290

[下载完整 MP4](https://github.com/zhuyusong/video-motion-components/releases/download/v0.2.0/video-motion-components-full-demo.mp4)

## 调用渲染器

将 `renderer.js` 放在网页的同一目录，用浏览器通过 HTTP 打开页面。

```html
<canvas id="scene" width="960" height="540"></canvas>
<script type="module">
  import {renderFrame} from './renderer.js';

  const canvas = document.querySelector('#scene');
  const scene = {
    layout: 'pipeline',
    title: '制作流程',
    labels: ['准备素材', '检查结果', '输出'],
    theme: {accent: '#73e1c9'},
  };
  const start = performance.now();

  function animate(now) {
    const progress = Math.min(1, (now - start) / 3600);
    renderFrame(canvas.getContext('2d'), scene, progress);
    if (progress < 1) requestAnimationFrame(animate);
  }

  requestAnimationFrame(animate);
</script>
```

`progress` 从 0 到 1，建议使用 16∶9 画布。有画面槽的布局可用 `scene.media` 传入已加载的图片、视频或 Canvas。调用方负责视频播放与定位。

## 许可证

原创渲染源码采用 [MIT 许可证](LICENSE)。
