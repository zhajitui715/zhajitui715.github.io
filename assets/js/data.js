// ============================================================
// 作品数据 —— 以后加新作品，主要改这个文件
// ============================================================
//
// 【如何添加一部新作品】
// 1. 在 works/ 下复制一个文件夹，改成作品英文名（如 works/new-work/）
// 2. 把新视频文件命名为 video.mp4 放进去
// 3. 在 works/ 下找一个视频封面图，命名为 cover.jpg 放进去
//    （没有封面的话：选中视频按空格预览，右键封面图另存为 cover.jpg）
// 4. 在下面的 WORKS 数组里，复制其中一条对象，改好各项内容
// 5. 刷新 index.html 即可看到新作品
//
// 字段说明：
//   id       唯一标识（英文，不能重复）
//   title    作品名（显示为中文标题）
//   titleEn  英文标题（可留空字符串）
//   year     年份
//   duration 时长（分:秒）
//   ratio    画幅比例
//   format   格式 / 规格
//   tags     技术 / 类型标签
//   desc     一句话简介（可写可不写，留空则不显示）
//   video    视频相对路径
//   cover    封面相对路径
// ============================================================

window.WORKS = [
  {
    id: 'super-mage',
    title: '超神魔法师 · 起始设定',
    titleEn: 'The Overgod Mage — Opening',
    year: '2026',
    duration: '00:21',
    ratio: '2.35 : 1',
    format: 'MP4',
    tags: ['Unreal Engine', '角色设定', '暗黑幻想'],
    desc: '魔法师角色的开场设定展示，暗黑幻想氛围。',
    video: 'works/super-mage/video.mp4',
    cover: 'works/super-mage/cover.jpg'
  },
  {
    id: 'ruins-scene',
    title: '奇幻写实类废墟场景',
    titleEn: 'Fantasy Realistic Ruins',
    year: '2026',
    duration: '00:11',
    ratio: '2.35 : 1',
    format: 'MP4',
    tags: ['Unreal Engine', '环境场景', '写实'],
    desc: '冷调电影感的废墟环境展示。',
    video: 'works/ruins-scene/video-h264.mp4',
    cover: 'works/ruins-scene/cover.jpg'
  }
];
