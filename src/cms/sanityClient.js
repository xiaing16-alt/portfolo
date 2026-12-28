import { showcaseProjects as localProjects } from '../data/portfolioData'

export const SANITY_CONFIG_STORAGE_KEY = 'xiawei-sanity-studio-config'
export const LOCAL_SANITY_SANDBOX_KEY = 'xiawei-sanity-local-sandbox-v1'

const DEFAULT_API_VERSION = '2025-02-19'

/* 默认双字母代号映射，供本地数据转换及新建作品缺省使用 */
export const DEFAULT_MONOGRAMS = {
  'wenbo-2023': 'WB',
  'wenbo-2025': 'CT',
  'hubei-archives': 'DA',
  'zhuxi-health-exhibition': 'ZX',
  'changjiang-lightshow': 'CJ',
  'wuhan-newyear': 'XG',
  'dongfeng-yellow-crane-tower': 'DF',
  'yangtze-dance-drama': 'JZ',
  'concept-proposals': 'KC',
  'graphic-collection': 'VI',
  'photography-works': 'PH',
}

/**
 * 读取当前生效的 Sanity 连接配置：
 * 优先使用环境变量（生产环境全员可见），其次读取当前浏览器 /studio 保存的本地连接参数。
 */
export function getSanityConnectionConfig() {
  const envProjectId = (import.meta.env.VITE_SANITY_PROJECT_ID || '').trim()
  const envDataset = (import.meta.env.VITE_SANITY_DATASET || 'production').trim()
  const envVersion = (import.meta.env.VITE_SANITY_API_VERSION || DEFAULT_API_VERSION).trim()

  let stored = {}
  try {
    const raw = window.localStorage.getItem(SANITY_CONFIG_STORAGE_KEY)
    if (raw) stored = JSON.parse(raw) || {}
  } catch {
    // 忽略无痕/受限环境
  }

  return {
    projectId: (stored.projectId || envProjectId || '').trim(),
    dataset: (stored.dataset || envDataset || 'production').trim(),
    apiVersion: envVersion || DEFAULT_API_VERSION,
    token: (stored.token || '').trim(),
    envConfigured: Boolean(envProjectId),
  }
}

export function saveSanityConnectionConfig(nextConfig) {
  try {
    const prev = getSanityConnectionConfig()
    const merged = {
      projectId: (nextConfig.projectId ?? prev.projectId ?? '').trim(),
      dataset: (nextConfig.dataset ?? prev.dataset ?? 'production').trim() || 'production',
      token: (nextConfig.token ?? prev.token ?? '').trim(),
    }
    window.localStorage.setItem(SANITY_CONFIG_STORAGE_KEY, JSON.stringify(merged))
    return merged
  } catch {
    return nextConfig
  }
}

/**
 * 为 Sanity CDN 图片自动附加自适应尺寸与 WebP/AVIF 格式转换参数
 */
export function optimizeSanityImageUrl(url, width = 1680) {
  if (!url || typeof url !== 'string') return ''
  if (!url.includes('cdn.sanity.io/images/')) return url
  if (url.includes('?')) return url
  return `${url}?w=${width}&auto=format&q=82&fit=max`
}

/**
 * 将本地 portfolioData.js 项目结构标准化为统一 CMS 文档格式（作为兜底与初始化种子）
 */
export function buildSeedProjectsFromLocal() {
  return localProjects.map((p, index) => {
    const rawItems = p.images || p.gallery || []
    const first = rawItems[0] || {}
    const catParts = String(p.category || '').split('·').map((s) => s.trim())
    const gallery = rawItems.map((img, gIdx) => ({
      _key: `media-${index}-${gIdx}`,
      mediaType: img.mediaType === 'video' ? 'video' : 'image',
      src: img.src || '',
      videoUrl: img.videoUrl || '',
      posterUrl: img.posterUrl || '',
      stage: img.stage || '',
      caption: img.caption || img.title || '',
      isBanner: Boolean(img.isBanner),
    }))

    return {
      _id: `project-${p.slug}`,
      _type: 'portfolioProject',
      status: 'published',
      sortOrder: (index + 1) * 10,
      id: String(index + 1).padStart(2, '0'),
      slug: p.slug,
      monogram: DEFAULT_MONOGRAMS[p.slug] || p.slug.slice(0, 2).toUpperCase() || 'XW',
      chapter: p.chapter || 'exhibition',
      chapterLabel: p.chapterLabel || '01 / 文化展陈',
      categoryLabel: p.categoryLabel || catParts[0] || '视觉设计',
      year: p.year || catParts[1] || '2025',
      location: p.location || '湖北 · 武汉',
      title: p.title,
      role: p.role || '',
      brief: p.brief || p.summary || '',
      fullIntro: p.fullIntro || p.summary || '',
      contributions: Array.isArray(p.contributions) ? [...p.contributions] : [],
      tags: Array.isArray(p.tags) ? [...p.tags] : [],
      coverMediaType: 'image',
      coverImageUrl: p.cover || first.src || '',
      coverIsBanner: Boolean(first.isBanner),
      coverVideoUrl: '',
      coverPosterUrl: '',
      bgmUrl: '',
      bgmTitle: '',
      images: gallery,
    }
  })
}

/**
 * 将 Sanity 远端返回或本地沙盒保存的原始文档规整为前端渲染所需结构
 */
export function normalizeProjectDoc(doc, sortedIndex = 0) {
  const slugVal =
    typeof doc.slug === 'string'
      ? doc.slug
      : doc.slug?.current || `work-${sortedIndex + 1}`

  const rawGallery = Array.isArray(doc.gallery)
    ? doc.gallery
    : Array.isArray(doc.images)
      ? doc.images
      : []

  const normalizedImages = rawGallery
    .map((item, idx) => {
      const mediaType = item.mediaType === 'video' ? 'video' : 'image'
      const imgSrc = optimizeSanityImageUrl(
        item.resolvedImageUrl || item.imageUrl || item.src || ''
      )
      const vidSrc = item.resolvedVideoUrl || item.videoUrl || (mediaType === 'video' ? item.src : '') || ''
      const posterSrc = optimizeSanityImageUrl(
        item.resolvedPosterUrl || item.posterUrl || imgSrc || ''
      )

      return {
        _key: item._key || `m-${idx}`,
        mediaType,
        src: mediaType === 'video' ? vidSrc || imgSrc : imgSrc,
        videoUrl: vidSrc,
        posterUrl: posterSrc,
        stage: item.stage || '',
        caption: item.caption || '',
        isBanner: Boolean(item.isBanner),
        imageAssetRef: item.image?.asset?._ref || item.imageAssetRef || '',
        videoAssetRef: item.video?.asset?._ref || item.videoAssetRef || '',
        posterAssetRef: item.poster?.asset?._ref || item.posterAssetRef || '',
      }
    })
    .filter((m) => Boolean(m.src || m.videoUrl))

  const coverImageUrl = optimizeSanityImageUrl(
    doc.resolvedCoverImageUrl ||
      doc.coverImageUrl ||
      normalizedImages[0]?.src ||
      '/assets/projects/wenbo-2023-cover.jpg'
  )
  const coverVideoUrl = doc.resolvedCoverVideoUrl || doc.coverVideoUrl || ''
  const coverPosterUrl = optimizeSanityImageUrl(
    doc.resolvedCoverPosterUrl || doc.coverPosterUrl || coverImageUrl
  )
  const coverMediaType =
    doc.coverMediaType === 'video' && coverVideoUrl ? 'video' : 'image'
  const coverIsBanner = Boolean(
    doc.coverIsBanner ?? normalizedImages[0]?.isBanner ?? false
  )

  /* 确保 images[0] 始终可用，防止任何视图组件读取 images[0] 越界 */
  const safeImages =
    normalizedImages.length > 0
      ? normalizedImages
      : [
          {
            _key: 'fallback-cover',
            mediaType: coverMediaType,
            src: coverMediaType === 'video' ? coverVideoUrl : coverImageUrl,
            videoUrl: coverVideoUrl,
            posterUrl: coverPosterUrl,
            stage: '项目主视觉',
            caption: doc.title || '项目视觉展示',
            isBanner: coverIsBanner,
          },
        ]

  return {
    _id: doc._id || `project-${slugVal}`,
    status: doc.status === 'draft' ? 'draft' : 'published',
    sortOrder: Number.isFinite(Number(doc.sortOrder))
      ? Number(doc.sortOrder)
      : (sortedIndex + 1) * 10,
    id: String(sortedIndex + 1).padStart(2, '0'),
    slug: slugVal,
    monogram: (
      doc.monogram ||
      DEFAULT_MONOGRAMS[slugVal] ||
      slugVal.slice(0, 2) ||
      'XW'
    )
      .toUpperCase()
      .slice(0, 3),
    chapter: doc.chapter || 'exhibition',
    chapterLabel: doc.chapterLabel || '01 / 文化展陈',
    categoryLabel: doc.categoryLabel || '视觉设计',
    year: doc.year || '2025',
    location: doc.location || '湖北 · 武汉',
    title: doc.title || '未命名作品',
    role: doc.role || '',
    brief: doc.brief || '',
    fullIntro: doc.fullIntro || doc.brief || '',
    contributions: Array.isArray(doc.contributions)
      ? doc.contributions.filter(Boolean)
      : [],
    tags: Array.isArray(doc.tags) ? doc.tags.filter(Boolean) : [],
    coverMediaType,
    coverImageUrl,
    coverIsBanner,
    coverVideoUrl,
    coverPosterUrl,
    coverImageAssetRef: doc.coverImage?.asset?._ref || doc.coverImageAssetRef || '',
    coverVideoAssetRef: doc.coverVideo?.asset?._ref || doc.coverVideoAssetRef || '',
    coverPosterAssetRef: doc.coverPoster?.asset?._ref || doc.coverPosterAssetRef || '',
    bgmUrl: doc.resolvedBgmUrl || doc.bgmUrl || '',
    bgmTitle: doc.bgmTitle || '',
    bgmAssetRef: doc.bgmFile?.asset?._ref || doc.bgmAssetRef || '',
    images: safeImages,
  }
}

const PUBLIC_GROQ_QUERY = `{
  "projects": *[
    _type == "portfolioProject" &&
    !(_id in path("drafts.**")) &&
    coalesce(status, "published") == "published"
  ] | order(coalesce(sortOrder, 9999) asc, year desc, _createdAt asc) {
    _id,
    status,
    sortOrder,
    title,
    "slug": coalesce(slug.current, slug),
    monogram,
    year,
    categoryLabel,
    location,
    role,
    brief,
    fullIntro,
    contributions,
    tags,
    coverMediaType,
    coverImage,
    "resolvedCoverImageUrl": coalesce(coverImage.asset->url, coverImageUrl),
    coverIsBanner,
    coverVideo,
    "resolvedCoverVideoUrl": coalesce(coverVideo.asset->url, coverVideoUrl),
    coverPoster,
    "resolvedCoverPosterUrl": coalesce(coverPoster.asset->url, coverPosterUrl),
    bgmFile,
    "resolvedBgmUrl": coalesce(bgmFile.asset->url, bgmUrl),
    bgmTitle,
    gallery[] {
      _key,
      mediaType,
      stage,
      caption,
      isBanner,
      image,
      "resolvedImageUrl": coalesce(image.asset->url, imageUrl, src),
      video,
      "resolvedVideoUrl": coalesce(video.asset->url, videoUrl),
      poster,
      "resolvedPosterUrl": coalesce(poster.asset->url, posterUrl)
    }
  },
  "settings": *[_type == "portfolioSettings" && _id == "portfolioSettings"][0] {
    bgmEnabled,
    "resolvedBgmUrl": coalesce(bgmFile.asset->url, bgmUrl),
    bgmTitle,
    bgmFile
  }
}`

const STUDIO_ALL_GROQ_QUERY = `{
  "projects": *[
    _type == "portfolioProject" &&
    !(_id in path("drafts.**"))
  ] | order(coalesce(sortOrder, 9999) asc, year desc, _createdAt asc) {
    _id,
    status,
    sortOrder,
    title,
    "slug": coalesce(slug.current, slug),
    monogram,
    year,
    categoryLabel,
    location,
    role,
    brief,
    fullIntro,
    contributions,
    tags,
    coverMediaType,
    coverImage,
    "resolvedCoverImageUrl": coalesce(coverImage.asset->url, coverImageUrl),
    coverIsBanner,
    coverVideo,
    "resolvedCoverVideoUrl": coalesce(coverVideo.asset->url, coverVideoUrl),
    coverPoster,
    "resolvedCoverPosterUrl": coalesce(coverPoster.asset->url, coverPosterUrl),
    bgmFile,
    "resolvedBgmUrl": coalesce(bgmFile.asset->url, bgmUrl),
    bgmTitle,
    gallery[] {
      _key,
      mediaType,
      stage,
      caption,
      isBanner,
      image,
      "resolvedImageUrl": coalesce(image.asset->url, imageUrl, src),
      video,
      "resolvedVideoUrl": coalesce(video.asset->url, videoUrl),
      poster,
      "resolvedPosterUrl": coalesce(poster.asset->url, posterUrl)
    }
  },
  "settings": *[_type == "portfolioSettings" && _id == "portfolioSettings"][0] {
    bgmEnabled,
    "resolvedBgmUrl": coalesce(bgmFile.asset->url, bgmUrl),
    bgmTitle,
    bgmFile
  }
}`

async function sanityFetchJson(url, options = {}, timeoutMs = 4800) {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, { ...options, signal: controller.signal })
    if (!res.ok) {
      const errText = await res.text().catch(() => '')
      throw new Error(`HTTP ${res.status}: ${errText.slice(0, 180)}`)
    }
    return await res.json()
  } finally {
    window.clearTimeout(timer)
  }
}

/**
 * 公开前端拉取已发布作品与全局设置（支持本地沙盒与 Sanity 云端 CDN，失败 100% 静默回退本地数据）
 */
export async function fetchPublishedPortfolioData() {
  const cfg = getSanityConnectionConfig()

  /* 1. 若配置了 Sanity Project ID，优先从 Sanity Edge CDN 拉取已发布数据 */
  if (cfg.projectId) {
    const encodedQuery = encodeURIComponent(PUBLIC_GROQ_QUERY)
    const cdnUrl = `https://${cfg.projectId}.apicdn.sanity.io/v${cfg.apiVersion}/data/query/${cfg.dataset}?query=${encodedQuery}`
    const apiUrl = `https://${cfg.projectId}.api.sanity.io/v${cfg.apiVersion}/data/query/${cfg.dataset}?query=${encodedQuery}`

    try {
      let payload
      try {
        payload = await sanityFetchJson(cdnUrl, {}, 4200)
      } catch {
        payload = await sanityFetchJson(apiUrl, {}, 4500)
      }

      const rawList = payload?.result?.projects
      const rawSettings = payload?.result?.settings
      if (Array.isArray(rawList) && rawList.length > 0) {
        const projects = rawList.map((doc, idx) => normalizeProjectDoc(doc, idx))
        return {
          source: 'sanity',
          projects,
          settings: {
            bgmEnabled: Boolean(rawSettings?.bgmEnabled),
            bgmUrl: rawSettings?.resolvedBgmUrl || '',
            bgmTitle: rawSettings?.bgmTitle || 'Ambient Soundscape',
          },
        }
      }
    } catch {
      // 网络受限或尚未初始化文档时，静默回退至本地沙盒或默认数据
    }
  }

  /* 2. 检查当前浏览器是否在 /studio 本地预览沙盒中保存过编辑数据 */
  try {
    const rawSandbox = window.localStorage.getItem(LOCAL_SANITY_SANDBOX_KEY)
    if (rawSandbox) {
      const parsed = JSON.parse(rawSandbox)
      if (Array.isArray(parsed?.projects)) {
        const published = parsed.projects
          .filter((p) => p.status !== 'draft')
          .sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0))
          .map((doc, idx) => normalizeProjectDoc(doc, idx))

        if (published.length > 0) {
          return {
            source: 'local-studio',
            projects: published,
            settings: {
              bgmEnabled: Boolean(parsed.settings?.bgmEnabled),
              bgmUrl: parsed.settings?.bgmUrl || '',
              bgmTitle: parsed.settings?.bgmTitle || 'Ambient Soundscape',
            },
          }
        }
      }
    }
  } catch {
    // 忽略解析异常
  }

  /* 3. 终极兜底：100% 使用 src/data/portfolioData.js 静态作品档案 */
  return {
    source: 'local-fallback',
    projects: buildSeedProjectsFromLocal().map((doc, idx) => normalizeProjectDoc(doc, idx)),
    settings: {
      bgmEnabled: false,
      bgmUrl: '',
      bgmTitle: '',
    },
  }
}

/**
 * /studio 后台专用：拉取包含草稿在内的全部文档
 */
export async function fetchAllStudioDocuments(customCfg) {
  const cfg = customCfg || getSanityConnectionConfig()
  if (!cfg.projectId) {
    throw new Error('尚未填写 Sanity Project ID')
  }
  const encodedQuery = encodeURIComponent(STUDIO_ALL_GROQ_QUERY)
  const apiUrl = `https://${cfg.projectId}.api.sanity.io/v${cfg.apiVersion || DEFAULT_API_VERSION}/data/query/${cfg.dataset || 'production'}?query=${encodedQuery}`
  const headers = cfg.token ? { Authorization: `Bearer ${cfg.token}` } : {}
  const payload = await sanityFetchJson(apiUrl, { headers }, 8000)
  const rawList = payload?.result?.projects || []
  const rawSettings = payload?.result?.settings || {}

  return {
    projects: rawList.map((doc, idx) => normalizeProjectDoc(doc, idx)),
    settings: {
      bgmEnabled: Boolean(rawSettings.bgmEnabled),
      bgmUrl: rawSettings.resolvedBgmUrl || '',
      bgmTitle: rawSettings.bgmTitle || '',
      bgmAssetRef: rawSettings.bgmFile?.asset?._ref || '',
    },
  }
}

/**
 * 将标准化作品对象转换为写入 Sanity Mutate API 的文档载荷
 */
function toSanityProjectDocument(project) {
  const slugStr =
    (project.slug || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '') || `work-${Date.now()}`

  const doc = {
    _id: project._id || `project-${slugStr}`,
    _type: 'portfolioProject',
    status: project.status === 'draft' ? 'draft' : 'published',
    sortOrder: Number.isFinite(Number(project.sortOrder)) ? Number(project.sortOrder) : 10,
    title: project.title || '未命名作品',
    slug: { _type: 'slug', current: slugStr },
    monogram: (project.monogram || 'XW').toUpperCase().slice(0, 3),
    year: project.year || '',
    categoryLabel: project.categoryLabel || '',
    location: project.location || '',
    role: project.role || '',
    brief: project.brief || '',
    fullIntro: project.fullIntro || '',
    contributions: Array.isArray(project.contributions)
      ? project.contributions.filter(Boolean)
      : [],
    tags: Array.isArray(project.tags) ? project.tags.filter(Boolean) : [],
    coverMediaType: project.coverMediaType === 'video' ? 'video' : 'image',
    coverImageUrl: project.coverImageUrl || '',
    coverIsBanner: Boolean(project.coverIsBanner),
    coverVideoUrl: project.coverVideoUrl || '',
    coverPosterUrl: project.coverPosterUrl || '',
    bgmUrl: project.bgmUrl || '',
    bgmTitle: project.bgmTitle || '',
    gallery: (project.images || []).map((m, idx) => {
      const entry = {
        _key: m._key || `media-${idx}-${Date.now()}`,
        _type: 'mediaItem',
        mediaType: m.mediaType === 'video' ? 'video' : 'image',
        imageUrl: m.mediaType === 'video' ? '' : m.src || '',
        videoUrl: m.mediaType === 'video' ? m.videoUrl || m.src || '' : m.videoUrl || '',
        posterUrl: m.posterUrl || '',
        stage: m.stage || '',
        caption: m.caption || '',
        isBanner: Boolean(m.isBanner),
      }
      if (m.imageAssetRef) {
        entry.image = { _type: 'image', asset: { _type: 'reference', _ref: m.imageAssetRef } }
      }
      if (m.videoAssetRef) {
        entry.video = { _type: 'file', asset: { _type: 'reference', _ref: m.videoAssetRef } }
      }
      if (m.posterAssetRef) {
        entry.poster = { _type: 'image', asset: { _type: 'reference', _ref: m.posterAssetRef } }
      }
      return entry
    }),
  }

  if (project.coverImageAssetRef) {
    doc.coverImage = {
      _type: 'image',
      asset: { _type: 'reference', _ref: project.coverImageAssetRef },
    }
  }
  if (project.coverVideoAssetRef) {
    doc.coverVideo = {
      _type: 'file',
      asset: { _type: 'reference', _ref: project.coverVideoAssetRef },
    }
  }
  if (project.coverPosterAssetRef) {
    doc.coverPoster = {
      _type: 'image',
      asset: { _type: 'reference', _ref: project.coverPosterAssetRef },
    }
  }
  if (project.bgmAssetRef) {
    doc.bgmFile = {
      _type: 'file',
      asset: { _type: 'reference', _ref: project.bgmAssetRef },
    }
  }

  return doc
}

/**
 * 执行 Sanity Mutations（新增/修改/删除作品、批量导入、更新背景音乐设置）
 */
export async function mutateSanityDocuments(mutations, customCfg) {
  const cfg = customCfg || getSanityConnectionConfig()
  if (!cfg.projectId || !cfg.token) {
    throw new Error('请先配置 Sanity Project ID 与具有 Editor 权限的 API Token')
  }
  const url = `https://${cfg.projectId}.api.sanity.io/v${cfg.apiVersion || DEFAULT_API_VERSION}/data/mutate/${cfg.dataset || 'production'}`
  return sanityFetchJson(
    url,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.token}`,
      },
      body: JSON.stringify({ mutations }),
    },
    15000
  )
}

export async function upsertSanityProject(project, customCfg) {
  const doc = toSanityProjectDocument(project)
  await mutateSanityDocuments([{ createOrReplace: doc }], customCfg)
  return doc._id
}

export async function deleteSanityProject(docId, customCfg) {
  await mutateSanityDocuments([{ delete: { id: docId } }], customCfg)
}

export async function saveSanityGlobalSettings(settings, customCfg) {
  const doc = {
    _id: 'portfolioSettings',
    _type: 'portfolioSettings',
    bgmEnabled: Boolean(settings.bgmEnabled),
    bgmUrl: settings.bgmUrl || '',
    bgmTitle: settings.bgmTitle || '',
  }
  if (settings.bgmAssetRef) {
    doc.bgmFile = {
      _type: 'file',
      asset: { _type: 'reference', _ref: settings.bgmAssetRef },
    }
  }
  await mutateSanityDocuments([{ createOrReplace: doc }], customCfg)
}

export async function seedAllProjectsToSanity(projectsList, settings, customCfg) {
  const mutations = projectsList.map((p) => ({
    createOrReplace: toSanityProjectDocument(p),
  }))
  if (settings) {
    mutations.push({
      createOrReplace: {
        _id: 'portfolioSettings',
        _type: 'portfolioSettings',
        bgmEnabled: Boolean(settings.bgmEnabled),
        bgmUrl: settings.bgmUrl || '',
        bgmTitle: settings.bgmTitle || '',
      },
    })
  }
  return mutateSanityDocuments(mutations, customCfg)
}

/**
 * 直接从 /studio 上传图片、视频或背景音乐音频文件到 Sanity Assets CDN
 */
export async function uploadAssetToSanity(file, kind = 'image', customCfg) {
  const cfg = customCfg || getSanityConnectionConfig()
  if (!cfg.projectId || !cfg.token) {
    throw new Error('上传媒体文件至 Sanity CDN 需要先填写 Project ID 与 Editor Token')
  }
  const assetBucket = kind === 'image' ? 'images' : 'files'
  const filename = encodeURIComponent(file.name || `upload-${Date.now()}`)
  const url = `https://${cfg.projectId}.api.sanity.io/v${cfg.apiVersion || DEFAULT_API_VERSION}/assets/${assetBucket}/${cfg.dataset || 'production'}?filename=${filename}`

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      'Content-Type': file.type || 'application/octet-stream',
    },
    body: file,
  })
  if (!res.ok) {
    const errText = await res.text().catch(() => '')
    throw new Error(`上传失败 (HTTP ${res.status}): ${errText.slice(0, 160)}`)
  }
  const data = await res.json()
  const doc = data?.document
  if (!doc?._id || !doc?.url) {
    throw new Error('Sanity 未返回有效的媒体资源地址')
  }
  return {
    assetId: doc._id,
    url: doc.url,
    originalFilename: doc.originalFilename || file.name,
  }
}
