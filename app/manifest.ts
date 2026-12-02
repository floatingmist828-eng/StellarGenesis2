import type { MetadataRoute } from 'next';

// Web app manifest: lets the site install as a standalone app and gives
// Android WebView wrappers (e.g. PakePlus) a name, icon and colors to use.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: '星衍 EduAgent',
    short_name: '星衍',
    description: '面向高校课程的个性化资源生成与学习多智能体系统。',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'any',
    background_color: '#070a16',
    theme_color: '#070a16',
    lang: 'zh-CN',
    icons: [
      { src: '/stellargenesis-mark.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ],
  };
}
