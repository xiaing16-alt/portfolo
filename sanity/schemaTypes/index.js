/**
 * 标准 Sanity v3 / v4 作品文档 Schema (portfolioProject)
 * 完整覆盖：标题/年份/分类/文案、图片与视频类型切换、封面/视频/Poster、详情页媒体流、sortOrder、草稿/发布状态、可选背景音乐
 */
export const portfolioProjectSchema = {
  name: 'portfolioProject',
  title: '作品档案 (Project)',
  type: 'document',
  fields: [
    {
      name: 'status',
      title: '发布状态',
      type: 'string',
      options: {
        list: [
          { title: '已发布（公开展示）', value: 'published' },
          { title: '草稿（仅后台可见）', value: 'draft' },
        ],
        layout: 'radio',
      },
      initialValue: 'published',
    },
    {
      name: 'sortOrder',
      title: '排序权重 (sortOrder，数字越小越靠前)',
      type: 'number',
      initialValue: 10,
    },
    {
      name: 'title',
      title: '作品标题',
      type: 'string',
      validation: (Rule) => Rule.required(),
    },
    {
      name: 'slug',
      title: 'URL 唯一标识 (Slug)',
      type: 'slug',
      options: { source: 'title', maxLength: 96 },
    },
    {
      name: 'monogram',
      title: '详情页右上双字母代号（如 WB / CT）',
      type: 'string',
    },
    {
      name: 'year',
      title: '项目年份（如 2025.09）',
      type: 'string',
    },
    {
      name: 'categoryLabel',
      title: '作品分类标签（如 国家级文旅展会）',
      type: 'string',
    },
    {
      name: 'location',
      title: '项目地点',
      type: 'string',
    },
    {
      name: 'role',
      title: '担任角色',
      type: 'string',
    },
    {
      name: 'brief',
      title: '一句话摘要',
      type: 'text',
      rows: 2,
    },
    {
      name: 'fullIntro',
      title: '详情页完整项目介绍 (INFO)',
      type: 'text',
      rows: 5,
    },
    {
      name: 'contributions',
      title: '核心工作内容清单 (WORK)',
      type: 'array',
      of: [{ type: 'string' }],
    },
    {
      name: 'tags',
      title: '项目标签 (#Tags)',
      type: 'array',
      of: [{ type: 'string' }],
    },
    {
      name: 'coverMediaType',
      title: '3D 海报封面媒体类型',
      type: 'string',
      options: {
        list: [
          { title: '图片封面', value: 'image' },
          { title: '动态视频封面', value: 'video' },
        ],
        layout: 'radio',
      },
      initialValue: 'image',
    },
    {
      name: 'coverImage',
      title: '封面图片',
      type: 'image',
      options: { hotspot: true },
    },
    {
      name: 'coverImageUrl',
      title: '封面图片外部/本地路径（可选兜底）',
      type: 'string',
    },
    {
      name: 'coverIsBanner',
      title: '横版主视觉 KV 丝带模式（叠放于第二张场景底图之上）',
      type: 'boolean',
      initialValue: false,
    },
    {
      name: 'coverVideo',
      title: '封面视频文件（MP4 / WebM）',
      type: 'file',
      options: { accept: 'video/*' },
    },
    {
      name: 'coverVideoUrl',
      title: '封面视频直链（可选）',
      type: 'url',
    },
    {
      name: 'coverPoster',
      title: '封面视频 Poster 首帧图',
      type: 'image',
      options: { hotspot: true },
    },
    {
      name: 'coverPosterUrl',
      title: '封面视频 Poster 外部/本地路径（可选）',
      type: 'string',
    },
    {
      name: 'gallery',
      title: '详情页媒体画册（支持图片与视频混排）',
      type: 'array',
      of: [
        {
          type: 'object',
          name: 'mediaItem',
          fields: [
            {
              name: 'mediaType',
              title: '媒体类型',
              type: 'string',
              options: {
                list: [
                  { title: '图片', value: 'image' },
                  { title: '视频', value: 'video' },
                ],
              },
              initialValue: 'image',
            },
            { name: 'image', title: '图片文件', type: 'image', options: { hotspot: true } },
            { name: 'imageUrl', title: '图片路径/直链', type: 'string' },
            {
              name: 'video',
              title: '视频文件',
              type: 'file',
              options: { accept: 'video/*' },
            },
            { name: 'videoUrl', title: '视频直链', type: 'string' },
            { name: 'poster', title: '视频 Poster 图', type: 'image' },
            { name: 'posterUrl', title: '视频 Poster 直链', type: 'string' },
            { name: 'stage', title: '阶段标签（如 现场照片 / 动态演示）', type: 'string' },
            { name: 'caption', title: '媒体图注说明', type: 'string' },
            { name: 'isBanner', title: '是否为横版主视觉横幅', type: 'boolean' },
          ],
        },
      ],
    },
    {
      name: 'bgmFile',
      title: '可选：该作品专属背景音乐文件',
      type: 'file',
      options: { accept: 'audio/*' },
    },
    {
      name: 'bgmUrl',
      title: '可选：该作品专属背景音乐直链',
      type: 'string',
    },
    {
      name: 'bgmTitle',
      title: '可选：背景音乐曲名标识',
      type: 'string',
    },
  ],
}

export const portfolioSettingsSchema = {
  name: 'portfolioSettings',
  title: '站点全局设置（背景音乐等）',
  type: 'document',
  fields: [
    {
      name: 'bgmEnabled',
      title: '启用全站背景音乐开关',
      type: 'boolean',
      initialValue: false,
    },
    {
      name: 'bgmFile',
      title: '全站背景音乐音频文件（MP3 / M4A）',
      type: 'file',
      options: { accept: 'audio/*' },
    },
    {
      name: 'bgmUrl',
      title: '全站背景音乐外部直链（可选）',
      type: 'string',
    },
    {
      name: 'bgmTitle',
      title: '背景音乐名称',
      type: 'string',
    },
  ],
}

export const schemaTypes = [portfolioProjectSchema, portfolioSettingsSchema]
