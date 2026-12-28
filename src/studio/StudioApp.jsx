import { useEffect, useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Cloud,
  CloudUpload,
  ExternalLink,
  Music,
  Plus,
  RotateCcw,
  Save,
  Settings,
  Trash2,
  Upload,
} from 'lucide-react'
import {
  LOCAL_SANITY_SANDBOX_KEY,
  buildSeedProjectsFromLocal,
  deleteSanityProject,
  fetchAllStudioDocuments,
  getSanityConnectionConfig,
  normalizeProjectDoc,
  saveSanityConnectionConfig,
  saveSanityGlobalSettings,
  seedAllProjectsToSanity,
  uploadAssetToSanity,
  upsertSanityProject,
} from '../cms/sanityClient'
import { usePortfolioData } from '../cms/PortfolioDataContext'
import './StudioApp.css'

function loadInitialStudioState() {
  try {
    const raw = window.localStorage.getItem(LOCAL_SANITY_SANDBOX_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed?.projects) && parsed.projects.length > 0) {
        return {
          projects: parsed.projects
            .sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0))
            .map((d, idx) => normalizeProjectDoc(d, idx)),
          settings: {
            bgmEnabled: Boolean(parsed.settings?.bgmEnabled),
            bgmUrl: parsed.settings?.bgmUrl || '',
            bgmTitle: parsed.settings?.bgmTitle || '',
            bgmAssetRef: parsed.settings?.bgmAssetRef || '',
          },
        }
      }
    }
  } catch {
    // 忽略解析异常
  }

  return {
    projects: buildSeedProjectsFromLocal().map((d, idx) => normalizeProjectDoc(d, idx)),
    settings: { bgmEnabled: false, bgmUrl: '', bgmTitle: '', bgmAssetRef: '' },
  }
}

function persistLocalSandbox(projectsList, settingsObj) {
  try {
    window.localStorage.setItem(
      LOCAL_SANITY_SANDBOX_KEY,
      JSON.stringify({ projects: projectsList, settings: settingsObj })
    )
  } catch {
    // 忽略存储配额异常
  }
}

export default function StudioApp({ onExitStudio }) {
  const { reloadPortfolioData } = usePortfolioData()
  const initial = useMemo(() => loadInitialStudioState(), [])

  const [conn, setConn] = useState(() => getSanityConnectionConfig())
  const [projects, setProjects] = useState(initial.projects)
  const [globalSettings, setGlobalSettings] = useState(initial.settings)
  const [selectedId, setSelectedId] = useState(() => initial.projects[0]?._id || '')
  const [filterStatus, setFilterStatus] = useState('all') // 'all' | 'published' | 'draft'
  const [openDrawer, setOpenDrawer] = useState(null) // null | 'sanity' | 'bgm'
  const [busyText, setBusyText] = useState('')
  const [toast, setToast] = useState(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)

  const isCloudReady = Boolean(conn.projectId && conn.token)

  const notify = (msg, isError = false) => {
    setToast({ msg, isError })
    window.clearTimeout(notify._t)
    notify._t = window.setTimeout(() => setToast(null), 3600)
  }

  /* 若已配置 Sanity Project ID，进入后台时自动从云端拉取最新文档（含草稿） */
  useEffect(() => {
    if (!conn.projectId) return
    let cancelled = false
    setBusyText('正在从 Sanity 云端同步...')
    fetchAllStudioDocuments(conn)
      .then((res) => {
        if (cancelled) return
        if (res.projects.length > 0) {
          setProjects(res.projects)
          setGlobalSettings(res.settings)
          setSelectedId((prev) =>
            res.projects.some((p) => p._id === prev) ? prev : res.projects[0]._id
          )
          persistLocalSandbox(res.projects, res.settings)
        }
      })
      .catch(() => {
        if (!cancelled) {
          notify('未能连接 Sanity 云端，当前展示本地兜底数据', true)
        }
      })
      .finally(() => {
        if (!cancelled) setBusyText('')
      })
    return () => {
      cancelled = true
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const sortedProjects = useMemo(() => {
    return [...projects]
      .sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0))
      .map((p, idx) => ({ ...p, id: String(idx + 1).padStart(2, '0') }))
  }, [projects])

  const filteredProjects = useMemo(() => {
    if (filterStatus === 'published') {
      return sortedProjects.filter((p) => p.status !== 'draft')
    }
    if (filterStatus === 'draft') {
      return sortedProjects.filter((p) => p.status === 'draft')
    }
    return sortedProjects
  }, [sortedProjects, filterStatus])

  const currentProject = useMemo(
    () => sortedProjects.find((p) => p._id === selectedId) || sortedProjects[0] || null,
    [sortedProjects, selectedId]
  )

  const updateCurrent = (patch) => {
    if (!currentProject) return
    setProjects((prev) =>
      prev.map((item) => (item._id === currentProject._id ? { ...item, ...patch } : item))
    )
  }

  /* 新增作品 */
  const handleCreateProject = () => {
    const maxOrder = sortedProjects.reduce(
      (max, p) => Math.max(max, Number(p.sortOrder) || 0),
      0
    )
    const stamp = Date.now().toString(36).slice(-5)
    const newDoc = normalizeProjectDoc(
      {
        _id: `project-new-${stamp}`,
        status: 'draft',
        sortOrder: maxOrder + 10,
        slug: `new-work-${stamp}`,
        monogram: 'NW',
        title: '新建作品项目',
        year: '2026.01',
        categoryLabel: '文旅视觉设计',
        location: '湖北 · 武汉',
        role: '主视觉与空间视觉统筹',
        brief: '在此填写项目一句话核心摘要...',
        fullIntro: '在此填写详情页完整项目背景、空间尺度与设计理念说明...',
        contributions: ['完成核心主视觉构图与色彩规范', '推进空间效果图渲染与现场落地执行'],
        tags: ['文旅视觉', '空间展陈'],
        coverMediaType: 'image',
        coverImageUrl: '/assets/projects/wenbo-2023-cover.jpg',
        coverIsBanner: false,
        images: [
          {
            _key: `m-${stamp}`,
            mediaType: 'image',
            src: '/assets/projects/wenbo-2023-cover.jpg',
            stage: '项目主视觉',
            caption: '项目主视觉展示',
          },
        ],
      },
      sortedProjects.length
    )
    const nextList = [...sortedProjects, newDoc]
    setProjects(nextList)
    setSelectedId(newDoc._id)
    persistLocalSandbox(nextList, globalSettings)
    notify('已创建新作品草稿，编辑完成后点击右上角「保存」生效')
  }

  /* 删除作品 */
  const handleDeleteProject = async (targetId) => {
    const nextList = sortedProjects.filter((p) => p._id !== targetId)
    setProjects(nextList)
    setConfirmDeleteId(null)
    if (selectedId === targetId) {
      setSelectedId(nextList[0]?._id || '')
    }
    persistLocalSandbox(nextList, globalSettings)

    if (isCloudReady) {
      try {
        setBusyText('正在从 Sanity 云端删除...')
        await deleteSanityProject(targetId, conn)
        await reloadPortfolioData()
        notify('作品已从 Sanity 云端及前台移除')
      } catch (err) {
        notify(`云端删除失败：${err.message}`, true)
      } finally {
        setBusyText('')
      }
    } else {
      await reloadPortfolioData()
      notify('作品已从本地预览列表删除')
    }
  }

  /* 快捷上下移动调整 sortOrder */
  const handleQuickMove = async (indexInSorted, direction) => {
    const targetIdx = indexInSorted + direction
    if (targetIdx < 0 || targetIdx >= sortedProjects.length) return
    const list = sortedProjects.map((p, i) => ({ ...p, sortOrder: (i + 1) * 10 }))
    const tempOrder = list[indexInSorted].sortOrder
    list[indexInSorted].sortOrder = list[targetIdx].sortOrder
    list[targetIdx].sortOrder = tempOrder

    setProjects(list)
    persistLocalSandbox(list, globalSettings)

    if (isCloudReady) {
      try {
        setBusyText('正在同步排序至 Sanity...')
        await Promise.all([
          upsertSanityProject(list[indexInSorted], conn),
          upsertSanityProject(list[targetIdx], conn),
        ])
        await reloadPortfolioData()
        notify('作品排序已同步至 Sanity 云端')
      } catch (err) {
        notify(`排序同步失败：${err.message}`, true)
      } finally {
        setBusyText('')
      }
    } else {
      await reloadPortfolioData()
      notify('排序已更新')
    }
  }

  /* 保存当前作品 */
  const handleSaveCurrent = async () => {
    if (!currentProject) return
    persistLocalSandbox(sortedProjects, globalSettings)

    if (isCloudReady) {
      try {
        setBusyText('正在保存至 Sanity 云端...')
        await upsertSanityProject(currentProject, conn)
        await reloadPortfolioData()
        notify(
          currentProject.status === 'draft'
            ? '草稿已保存至 Sanity 云端（公开前台不展示）'
            : '作品已发布并同步至 Sanity 云端！'
        )
      } catch (err) {
        notify(`Sanity 保存失败：${err.message}`, true)
      } finally {
        setBusyText('')
      }
    } else {
      await reloadPortfolioData()
      notify(
        currentProject.status === 'draft'
          ? '已保存为草稿（当前浏览器本地预览已生效；配置 Sanity 后可全网同步）'
          : '已保存并发布至当前浏览器预览（配置 Sanity 后可全网同步）'
      )
    }
  }

  /* 保存全局背景音乐设置 */
  const handleSaveGlobalBgm = async () => {
    persistLocalSandbox(sortedProjects, globalSettings)
    if (isCloudReady) {
      try {
        setBusyText('正在同步背景音乐设置...')
        await saveSanityGlobalSettings(globalSettings, conn)
        await reloadPortfolioData()
        notify('全站背景音乐设置已同步至 Sanity 云端')
      } catch (err) {
        notify(`同步失败：${err.message}`, true)
      } finally {
        setBusyText('')
      }
    } else {
      await reloadPortfolioData()
      notify('背景音乐设置已在本地预览生效')
    }
  }

  /* 连接测试并拉取 Sanity 云端数据 */
  const handleConnectSanity = async () => {
    const saved = saveSanityConnectionConfig(conn)
    setConn({ ...conn, ...saved })
    if (!saved.projectId) {
      notify('请先填写 Sanity Project ID', true)
      return
    }
    try {
      setBusyText('正在连接 Sanity 云端...')
      const res = await fetchAllStudioDocuments(saved)
      if (res.projects.length > 0) {
        setProjects(res.projects)
        setGlobalSettings(res.settings)
        setSelectedId(res.projects[0]._id)
        persistLocalSandbox(res.projects, res.settings)
        await reloadPortfolioData()
        notify(`连接成功！已加载云端 ${res.projects.length} 个作品`)
      } else {
        notify('连接成功！云端暂无作品，可点击「一键导入当前 11 个作品至 Sanity」初始化')
      }
    } catch (err) {
      notify(`连接失败（请检查 Project ID 与 CORS 白名单）：${err.message}`, true)
    } finally {
      setBusyText('')
    }
  }

  /* 一键将当前作品集批量写入 Sanity 云端 */
  const handleSeedToCloud = async () => {
    const saved = saveSanityConnectionConfig(conn)
    if (!saved.projectId || !saved.token) {
      notify('批量写入云端需要先填写 Project ID 与具有 Editor 权限的 Token', true)
      return
    }
    try {
      setBusyText('正在批量导入全部作品至 Sanity...')
      await seedAllProjectsToSanity(sortedProjects, globalSettings, saved)
      await reloadPortfolioData()
      notify(`已成功将 ${sortedProjects.length} 个作品同步至 Sanity 云端！`)
    } catch (err) {
      notify(`导入失败：${err.message}`, true)
    } finally {
      setBusyText('')
    }
  }

  /* 恢复本地默认 portfolioData.js 数据 */
  const handleResetLocal = async () => {
    window.localStorage.removeItem(LOCAL_SANITY_SANDBOX_KEY)
    const fresh = buildSeedProjectsFromLocal().map((d, idx) => normalizeProjectDoc(d, idx))
    const freshSettings = { bgmEnabled: false, bgmUrl: '', bgmTitle: '', bgmAssetRef: '' }
    setProjects(fresh)
    setGlobalSettings(freshSettings)
    setSelectedId(fresh[0]?._id || '')
    await reloadPortfolioData()
    notify('已恢复为本地默认 11 个作品档案')
  }

  /* 通用文件上传（上传至 Sanity CDN；未配置 Sanity 时生成本地 ObjectURL 供即时预览测试） */
  const handleFileUpload = async (file, kind, onResolved) => {
    if (!file) return
    if (isCloudReady) {
      try {
        setBusyText(`正在上传 ${file.name} 至 Sanity CDN...`)
        const uploaded = await uploadAssetToSanity(file, kind, conn)
        onResolved({ url: uploaded.url, assetId: uploaded.assetId })
        notify(`上传成功：${uploaded.originalFilename}`)
      } catch (err) {
        notify(err.message, true)
      } finally {
        setBusyText('')
      }
    } else {
      const blobUrl = URL.createObjectURL(file)
      onResolved({ url: blobUrl, assetId: '' })
      notify('已载入本地临时媒体预览（配置 Sanity Token 后可永久上传至云端 CDN）')
    }
  }

  /* 详情页画册增删排改 */
  const updateGalleryItem = (idx, patch) => {
    if (!currentProject) return
    const nextImages = currentProject.images.map((m, i) =>
      i === idx ? { ...m, ...patch } : m
    )
    updateCurrent({ images: nextImages })
  }

  const addGalleryItem = () => {
    if (!currentProject) return
    const nextImages = [
      ...currentProject.images,
      {
        _key: `media-${Date.now()}`,
        mediaType: 'image',
        src: '/assets/projects/wenbo-2023-01.jpg',
        videoUrl: '',
        posterUrl: '',
        stage: '展示画面',
        caption: '在此填写画面图注说明',
        isBanner: false,
      },
    ]
    updateCurrent({ images: nextImages })
  }

  const moveGalleryItem = (idx, dir) => {
    if (!currentProject) return
    const target = idx + dir
    if (target < 0 || target >= currentProject.images.length) return
    const nextImages = [...currentProject.images]
    const [picked] = nextImages.splice(idx, 1)
    nextImages.splice(target, 0, picked)
    updateCurrent({ images: nextImages })
  }

  const removeGalleryItem = (idx) => {
    if (!currentProject) return
    const nextImages = currentProject.images.filter((_, i) => i !== idx)
    updateCurrent({ images: nextImages })
  }

  const publishedCount = sortedProjects.filter((p) => p.status !== 'draft').length
  const draftCount = sortedProjects.length - publishedCount

  return (
    <div className="studio-shell">
      {/* 顶部瑞士导航工作条 */}
      <header className="studio-topbar">
        <div className="studio-brand">
          <span className="studio-brand-mark">STUDIO</span>
          <span className="studio-brand-title">夏炜作品集 · Sanity 内容管理后台</span>
          <span className={`studio-conn-pill ${isCloudReady ? 'is-cloud' : ''}`}>
            <Cloud size={12} />
            {isCloudReady
              ? `Sanity 云端已就绪 (${conn.projectId}/${conn.dataset})`
              : '本地数据兜底 / 预览模式'}
          </span>
          {busyText && <span className="studio-conn-pill is-cloud">{busyText}</span>}
        </div>

        <div className="studio-top-actions">
          <button
            type="button"
            className="st-btn"
            onClick={() => setOpenDrawer((d) => (d === 'bgm' ? null : 'bgm'))}
          >
            <Music size={13} />
            <span>全局背景音乐</span>
          </button>

          <button
            type="button"
            className="st-btn"
            onClick={() => setOpenDrawer((d) => (d === 'sanity' ? null : 'sanity'))}
          >
            <Settings size={13} />
            <span>Sanity 云端连接</span>
          </button>

          <button type="button" className="st-btn" onClick={onExitStudio}>
            <span>返回作品集前台</span>
            <ExternalLink size={13} />
          </button>
        </div>
      </header>

      {/* 抽屉 1：Sanity 云端配置与一键初始化 */}
      {openDrawer === 'sanity' && (
        <section className="studio-drawer" aria-label="Sanity 云端配置">
          <div className="studio-drawer-inner">
            <div className="studio-drawer-head">
              <h2>Sanity Headless CMS 云端直连与初始化</h2>
              <button
                type="button"
                className="st-btn is-sm"
                onClick={() => setOpenDrawer(null)}
              >
                收起
              </button>
            </div>

            <p className="studio-guide-steps">
              1. 前往 <code>https://www.sanity.io/manage</code> 创建免费项目，复制{' '}
              <code>Project ID</code>；在 <strong>API → CORS origins</strong> 添加{' '}
              <code>https://silence-design-portfolio.netlify.app</code> 与{' '}
              <code>http://127.0.0.1:5173</code>（勾选 Allow credentials）。
              <br />
              2. 在 <strong>API → Tokens</strong> 点击 Add API token（权限选{' '}
              <code>Editor</code>），粘贴至下方即可直接在浏览器上传图片/视频/音频并增删改作品。
              <br />
              3. 在 Netlify 后台 <strong>Environment variables</strong> 添加{' '}
              <code>VITE_SANITY_PROJECT_ID</code>（填入同一个 Project ID）并触发一次构建，全网访客即自动读取 Sanity 云端最新内容；未配置或网络异常时前端 100% 自动使用本地默认数据兜底。
            </p>

            <div className="studio-grid-4">
              <div className="st-field">
                <label htmlFor="st-pid">Sanity Project ID</label>
                <input
                  id="st-pid"
                  className="st-input"
                  placeholder="例如：a1b2c3d4"
                  value={conn.projectId}
                  onChange={(e) => setConn({ ...conn, projectId: e.target.value })}
                />
              </div>

              <div className="st-field">
                <label htmlFor="st-ds">Dataset 数据集</label>
                <input
                  id="st-ds"
                  className="st-input"
                  placeholder="production"
                  value={conn.dataset}
                  onChange={(e) => setConn({ ...conn, dataset: e.target.value })}
                />
              </div>

              <div className="st-field" style={{ gridColumn: 'span 2' }}>
                <label htmlFor="st-tok">Sanity API Editor Token（仅存于本机浏览器）</label>
                <input
                  id="st-tok"
                  type="password"
                  className="st-input"
                  placeholder="sk..."
                  value={conn.token}
                  onChange={(e) => setConn({ ...conn, token: e.target.value })}
                />
              </div>
            </div>

            <div className="studio-top-actions">
              <button
                type="button"
                className="st-btn is-primary"
                onClick={handleConnectSanity}
              >
                <Cloud size={14} />
                <span>保存连接并从 Sanity 拉取</span>
              </button>

              <button type="button" className="st-btn" onClick={handleSeedToCloud}>
                <CloudUpload size={14} />
                <span>一键将当前 {sortedProjects.length} 个作品导入 Sanity 云端</span>
              </button>

              <button type="button" className="st-btn" onClick={handleResetLocal}>
                <RotateCcw size={13} />
                <span>重置本地预览为初始默认数据</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 抽屉 2：全局可选背景音乐配置 */}
      {openDrawer === 'bgm' && (
        <section className="studio-drawer" aria-label="全局背景音乐设置">
          <div className="studio-drawer-inner">
            <div className="studio-drawer-head">
              <h2>可选全站背景音乐 (Global BGM)</h2>
              <button
                type="button"
                className="st-btn is-sm"
                onClick={() => setOpenDrawer(null)}
              >
                收起
              </button>
            </div>

            <label className="st-checkbox-row">
              <input
                type="checkbox"
                checked={Boolean(globalSettings.bgmEnabled)}
                onChange={(e) =>
                  setGlobalSettings({ ...globalSettings, bgmEnabled: e.target.checked })
                }
              />
              <span>启用全站悬浮背景音乐开关（开启且填有音频地址时，前台右上角自动出现毛玻璃声波圆钮）</span>
            </label>

            <div className="studio-grid-2">
              <div className="st-field">
                <label>音频文件直链或上传（MP3 / M4A / WAV）</label>
                <div className="st-inline-upload">
                  <input
                    className="st-input"
                    placeholder="https://cdn.sanity.io/files/... 或音频 URL"
                    value={globalSettings.bgmUrl}
                    onChange={(e) =>
                      setGlobalSettings({ ...globalSettings, bgmUrl: e.target.value })
                    }
                  />
                  <label className="st-btn st-file-label">
                    <Upload size={13} />
                    <span>上传音频</span>
                    <input
                      type="file"
                      accept="audio/*"
                      onChange={(e) =>
                        handleFileUpload(e.target.files?.[0], 'file', ({ url, assetId }) =>
                          setGlobalSettings((s) => ({
                            ...s,
                            bgmEnabled: true,
                            bgmUrl: url,
                            bgmAssetRef: assetId || s.bgmAssetRef,
                          }))
                        )
                      }
                    />
                  </label>
                </div>
              </div>

              <div className="st-field">
                <label>音乐曲名提示（可选）</label>
                <input
                  className="st-input"
                  placeholder="例如：Ambient Exhibition Soundscape"
                  value={globalSettings.bgmTitle}
                  onChange={(e) =>
                    setGlobalSettings({ ...globalSettings, bgmTitle: e.target.value })
                  }
                />
              </div>
            </div>

            {globalSettings.bgmUrl && (
              <audio controls src={globalSettings.bgmUrl} style={{ height: 34 }} />
            )}

            <div className="studio-top-actions">
              <button
                type="button"
                className="st-btn is-primary"
                onClick={handleSaveGlobalBgm}
              >
                <Save size={14} />
                <span>保存背景音乐配置</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 主工作区：左侧作品排序目录 × 右侧全字段可视化编辑器 */}
      <div className="studio-body">
        <aside className="studio-sidebar">
          <div className="studio-sidebar-head">
            <button
              type="button"
              className="st-btn is-primary"
              style={{ width: '100%' }}
              onClick={handleCreateProject}
            >
              <Plus size={15} />
              <span>新增作品项目</span>
            </button>

            <div className="studio-filter-tabs" role="tablist">
              <button
                type="button"
                className={`studio-filter-tab ${filterStatus === 'all' ? 'is-active' : ''}`}
                onClick={() => setFilterStatus('all')}
              >
                全部 ({sortedProjects.length})
              </button>
              <button
                type="button"
                className={`studio-filter-tab ${
                  filterStatus === 'published' ? 'is-active' : ''
                }`}
                onClick={() => setFilterStatus('published')}
              >
                已发布 ({publishedCount})
              </button>
              <button
                type="button"
                className={`studio-filter-tab ${filterStatus === 'draft' ? 'is-active' : ''}`}
                onClick={() => setFilterStatus('draft')}
              >
                草稿 ({draftCount})
              </button>
            </div>
          </div>

          <div className="studio-project-list">
            {filteredProjects.map((item) => {
              const sortedIdx = sortedProjects.findIndex((p) => p._id === item._id)
              const isSelected = currentProject?._id === item._id
              const isVideo = item.coverMediaType === 'video' && item.coverVideoUrl

              return (
                <div
                  key={item._id}
                  className={`studio-project-row ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => setSelectedId(item._id)}
                >
                  <div className="studio-row-thumb">
                    {isVideo ? (
                      <>
                        <video
                          src={item.coverVideoUrl}
                          poster={item.coverPosterUrl || item.coverImageUrl || undefined}
                          muted
                          playsInline
                        />
                        <span className="studio-video-tag">VIDEO</span>
                      </>
                    ) : (
                      <img
                        src={item.coverImageUrl || item.images?.[0]?.src}
                        alt={item.title}
                        loading="lazy"
                      />
                    )}
                  </div>

                  <div className="studio-row-info">
                    <div className="studio-row-meta">
                      <span>#{item.sortOrder}</span>
                      <span>·</span>
                      <span>{item.year}</span>
                      <span
                        className={`studio-status-badge ${
                          item.status === 'draft' ? 'is-draft' : ''
                        }`}
                      >
                        {item.status === 'draft' ? '草稿' : '已发布'}
                      </span>
                    </div>
                    <div className="studio-row-title">{item.title}</div>
                  </div>

                  <div
                    className="studio-row-order-btns"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      className="studio-icon-btn"
                      disabled={sortedIdx <= 0}
                      title="上移顺序"
                      onClick={() => handleQuickMove(sortedIdx, -1)}
                    >
                      <ArrowUp size={12} />
                    </button>
                    <button
                      type="button"
                      className="studio-icon-btn"
                      disabled={sortedIdx >= sortedProjects.length - 1}
                      title="下移顺序"
                      onClick={() => handleQuickMove(sortedIdx, 1)}
                    >
                      <ArrowDown size={12} />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </aside>

        <main className="studio-editor">
          {currentProject ? (
            <div className="studio-editor-inner">
              {/* 顶部状态切换、sortOrder 与保存删除栏 */}
              <div className="studio-editor-bar">
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                  <div className="studio-status-toggle" role="group" aria-label="发布状态">
                    <button
                      type="button"
                      className={`studio-status-opt ${
                        currentProject.status !== 'draft' ? 'is-published-active' : ''
                      }`}
                      onClick={() => updateCurrent({ status: 'published' })}
                    >
                      ● 已发布（公开展示）
                    </button>
                    <button
                      type="button"
                      className={`studio-status-opt ${
                        currentProject.status === 'draft' ? 'is-draft-active' : ''
                      }`}
                      onClick={() => updateCurrent({ status: 'draft' })}
                    >
                      ○ 草稿（仅后台可见）
                    </button>
                  </div>

                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 12, color: 'rgba(242,244,241,0.72)' }}>
                      sortOrder 排序权重：
                    </span>
                    <input
                      type="number"
                      className="st-input"
                      style={{ width: 78, padding: '5px 8px' }}
                      value={currentProject.sortOrder}
                      onChange={(e) =>
                        updateCurrent({ sortOrder: Number(e.target.value) || 0 })
                      }
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {confirmDeleteId === currentProject._id ? (
                    <>
                      <button
                        type="button"
                        className="st-btn is-danger"
                        onClick={() => handleDeleteProject(currentProject._id)}
                      >
                        确认永久删除
                      </button>
                      <button
                        type="button"
                        className="st-btn"
                        onClick={() => setConfirmDeleteId(null)}
                      >
                        取消
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="st-btn is-danger"
                      onClick={() => setConfirmDeleteId(currentProject._id)}
                    >
                      <Trash2 size={14} />
                      <span>删除作品</span>
                    </button>
                  )}

                  <button
                    type="button"
                    className="st-btn is-primary"
                    onClick={handleSaveCurrent}
                  >
                    <Save size={14} />
                    <span>
                      {currentProject.status === 'draft' ? '保存草稿' : '保存并发布更新'}
                    </span>
                  </button>
                </div>
              </div>

              {/* 卡片 1：基础标题、年份、分类与详情文案 */}
              <section className="studio-card">
                <h3 className="studio-card-title">
                  <span>01 / 作品标题、年份、分类与文案</span>
                  <span style={{ fontFamily: 'JetBrains Mono', fontSize: 11, opacity: 0.7 }}>
                    P.{currentProject.id} · {currentProject.monogram}
                  </span>
                </h3>

                <div className="studio-grid-2">
                  <div className="st-field">
                    <label>作品标题 (title)</label>
                    <input
                      className="st-input"
                      value={currentProject.title}
                      onChange={(e) => updateCurrent({ title: e.target.value })}
                    />
                  </div>

                  <div className="st-field">
                    <label>作品分类标签 (categoryLabel)</label>
                    <input
                      className="st-input"
                      value={currentProject.categoryLabel}
                      onChange={(e) => updateCurrent({ categoryLabel: e.target.value })}
                    />
                  </div>
                </div>

                <div className="studio-grid-4">
                  <div className="st-field">
                    <label>年份 (year)</label>
                    <input
                      className="st-input"
                      placeholder="2025.09"
                      value={currentProject.year}
                      onChange={(e) => updateCurrent({ year: e.target.value })}
                    />
                  </div>

                  <div className="st-field">
                    <label>右上双字母代号</label>
                    <input
                      className="st-input"
                      maxLength={3}
                      value={currentProject.monogram}
                      onChange={(e) =>
                        updateCurrent({ monogram: e.target.value.toUpperCase() })
                      }
                    />
                  </div>

                  <div className="st-field">
                    <label>项目地点 (location)</label>
                    <input
                      className="st-input"
                      value={currentProject.location}
                      onChange={(e) => updateCurrent({ location: e.target.value })}
                    />
                  </div>

                  <div className="st-field">
                    <label>URL 标识 (slug)</label>
                    <input
                      className="st-input"
                      value={currentProject.slug}
                      onChange={(e) => updateCurrent({ slug: e.target.value })}
                    />
                  </div>
                </div>

                <div className="st-field">
                  <label>担任角色 (ROLE)</label>
                  <input
                    className="st-input"
                    value={currentProject.role}
                    onChange={(e) => updateCurrent({ role: e.target.value })}
                  />
                </div>

                <div className="st-field">
                  <label>详情页项目介绍 (INFO)</label>
                  <textarea
                    rows={4}
                    className="st-textarea"
                    value={currentProject.fullIntro}
                    onChange={(e) => updateCurrent({ fullIntro: e.target.value })}
                  />
                </div>

                <div className="studio-grid-2">
                  <div className="st-field">
                    <label>核心工作贡献清单 (WORK，每行一条)</label>
                    <textarea
                      rows={3}
                      className="st-textarea"
                      value={(currentProject.contributions || []).join('\n')}
                      onChange={(e) =>
                        updateCurrent({
                          contributions: e.target.value
                            .split('\n')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                    />
                  </div>

                  <div className="st-field">
                    <label>项目标签 (#Tags，用逗号分隔)</label>
                    <textarea
                      rows={3}
                      className="st-textarea"
                      value={(currentProject.tags || []).join(', ')}
                      onChange={(e) =>
                        updateCurrent({
                          tags: e.target.value
                            .split(/[,，]/)
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                    />
                  </div>
                </div>
              </section>

              {/* 卡片 2：3D 海报封面（图片 / 视频切换 + 视频 Poster） */}
              <section className="studio-card">
                <div className="studio-card-title">
                  <span>02 / 封面媒体：图片 · 视频类型切换 & 视频 Poster</span>
                  <div className="studio-status-toggle">
                    <button
                      type="button"
                      className={`studio-status-opt ${
                        currentProject.coverMediaType !== 'video'
                          ? 'is-published-active'
                          : ''
                      }`}
                      onClick={() => updateCurrent({ coverMediaType: 'image' })}
                    >
                      图片封面
                    </button>
                    <button
                      type="button"
                      className={`studio-status-opt ${
                        currentProject.coverMediaType === 'video'
                          ? 'is-published-active'
                          : ''
                      }`}
                      onClick={() => updateCurrent({ coverMediaType: 'video' })}
                    >
                      动态视频封面
                    </button>
                  </div>
                </div>

                <div className="studio-cover-preview-grid">
                  <div className="studio-cover-box">
                    {currentProject.coverMediaType === 'video' &&
                    currentProject.coverVideoUrl ? (
                      <video
                        src={currentProject.coverVideoUrl}
                        poster={
                          currentProject.coverPosterUrl ||
                          currentProject.coverImageUrl ||
                          undefined
                        }
                        autoPlay
                        muted
                        loop
                        playsInline
                      />
                    ) : (
                      <img
                        src={
                          currentProject.coverImageUrl ||
                          currentProject.images?.[0]?.src ||
                          ''
                        }
                        alt="封面预览"
                      />
                    )}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {currentProject.coverMediaType === 'video' ? (
                      <>
                        <div className="st-field">
                          <label>封面视频地址（MP4 / WebM，自动静音循环内联播放）</label>
                          <div className="st-inline-upload">
                            <input
                              className="st-input"
                              placeholder="上传视频或粘贴 MP4 视频链接"
                              value={currentProject.coverVideoUrl}
                              onChange={(e) =>
                                updateCurrent({ coverVideoUrl: e.target.value })
                              }
                            />
                            <label className="st-btn st-file-label">
                              <Upload size={13} />
                              <span>上传视频</span>
                              <input
                                type="file"
                                accept="video/*"
                                onChange={(e) =>
                                  handleFileUpload(
                                    e.target.files?.[0],
                                    'file',
                                    ({ url, assetId }) =>
                                      updateCurrent({
                                        coverMediaType: 'video',
                                        coverVideoUrl: url,
                                        coverVideoAssetRef: assetId,
                                      })
                                  )
                                }
                              />
                            </label>
                          </div>
                        </div>

                        <div className="st-field">
                          <label>视频 Poster 首帧封面图（视频加载前与省流模式展示）</label>
                          <div className="st-inline-upload">
                            <input
                              className="st-input"
                              placeholder="上传 Poster 图片或输入图片地址"
                              value={currentProject.coverPosterUrl}
                              onChange={(e) =>
                                updateCurrent({ coverPosterUrl: e.target.value })
                              }
                            />
                            <label className="st-btn st-file-label">
                              <Upload size={13} />
                              <span>上传 Poster</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) =>
                                  handleFileUpload(
                                    e.target.files?.[0],
                                    'image',
                                    ({ url, assetId }) =>
                                      updateCurrent({
                                        coverPosterUrl: url,
                                        coverPosterAssetRef: assetId,
                                      })
                                  )
                                }
                              />
                            </label>
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="st-field">
                          <label>封面图片地址</label>
                          <div className="st-inline-upload">
                            <input
                              className="st-input"
                              placeholder="/assets/projects/... 或 Sanity CDN URL"
                              value={currentProject.coverImageUrl}
                              onChange={(e) =>
                                updateCurrent({ coverImageUrl: e.target.value })
                              }
                            />
                            <label className="st-btn st-file-label">
                              <Upload size={13} />
                              <span>更换封面图</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) =>
                                  handleFileUpload(
                                    e.target.files?.[0],
                                    'image',
                                    ({ url, assetId }) =>
                                      updateCurrent({
                                        coverImageUrl: url,
                                        coverImageAssetRef: assetId,
                                      })
                                  )
                                }
                              />
                            </label>
                          </div>
                        </div>

                        <label className="st-checkbox-row">
                          <input
                            type="checkbox"
                            checked={Boolean(currentProject.coverIsBanner)}
                            onChange={(e) =>
                              updateCurrent({ coverIsBanner: e.target.checked })
                            }
                          />
                          <span>
                            横版主视觉 KV 丝带叠放模式（以画册第 2 张图为海报底图，封面居中横幅悬浮）
                          </span>
                        </label>
                      </>
                    )}
                  </div>
                </div>
              </section>

              {/* 卡片 3：详情页媒体流管理（图片 / 视频混排） */}
              <section className="studio-card">
                <div className="studio-card-title">
                  <span>
                    03 / 详情页媒体画册（共 {currentProject.images.length} 项，支持图片与视频混排）
                  </span>
                  <button
                    type="button"
                    className="st-btn is-sm is-primary"
                    onClick={addGalleryItem}
                  >
                    <Plus size={13} />
                    <span>添加详情媒体</span>
                  </button>
                </div>

                <div className="studio-gallery-list">
                  {currentProject.images.map((media, idx) => {
                    const isVid = media.mediaType === 'video'
                    return (
                      <div
                        className="studio-gallery-item"
                        key={media._key || `g-${idx}`}
                      >
                        <div className="studio-gallery-preview">
                          {isVid && (media.videoUrl || media.src) ? (
                            <video
                              src={media.videoUrl || media.src}
                              poster={media.posterUrl || undefined}
                              controls
                              playsInline
                            />
                          ) : (
                            <img src={media.src} alt={media.caption || ''} loading="lazy" />
                          )}
                        </div>

                        <div>
                          <div className="studio-gallery-item-bar">
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <strong
                                style={{
                                  fontFamily: 'JetBrains Mono',
                                  fontSize: 11.5,
                                  color: '#63ff54',
                                }}
                              >
                                #{String(idx + 1).padStart(2, '0')}
                              </strong>

                              <div className="studio-status-toggle">
                                <button
                                  type="button"
                                  className={`studio-status-opt ${
                                    !isVid ? 'is-published-active' : ''
                                  }`}
                                  style={{ padding: '3px 9px', fontSize: 11 }}
                                  onClick={() =>
                                    updateGalleryItem(idx, { mediaType: 'image' })
                                  }
                                >
                                  图片
                                </button>
                                <button
                                  type="button"
                                  className={`studio-status-opt ${
                                    isVid ? 'is-published-active' : ''
                                  }`}
                                  style={{ padding: '3px 9px', fontSize: 11 }}
                                  onClick={() =>
                                    updateGalleryItem(idx, { mediaType: 'video' })
                                  }
                                >
                                  视频
                                </button>
                              </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                              <button
                                type="button"
                                className="studio-icon-btn"
                                disabled={idx === 0}
                                onClick={() => moveGalleryItem(idx, -1)}
                              >
                                <ArrowUp size={12} />
                              </button>
                              <button
                                type="button"
                                className="studio-icon-btn"
                                disabled={idx === currentProject.images.length - 1}
                                onClick={() => moveGalleryItem(idx, 1)}
                              >
                                <ArrowDown size={12} />
                              </button>
                              <button
                                type="button"
                                className="studio-icon-btn"
                                title="移除该媒体"
                                onClick={() => removeGalleryItem(idx)}
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>

                          {isVid ? (
                            <div className="studio-grid-2" style={{ marginBottom: 8 }}>
                              <div className="st-field">
                                <label>视频地址</label>
                                <div className="st-inline-upload">
                                  <input
                                    className="st-input"
                                    placeholder="上传或输入 MP4 地址"
                                    value={media.videoUrl || ''}
                                    onChange={(e) =>
                                      updateGalleryItem(idx, {
                                        videoUrl: e.target.value,
                                        src: e.target.value,
                                      })
                                    }
                                  />
                                  <label className="st-btn is-sm st-file-label">
                                    <Upload size={12} />
                                    <span>上传</span>
                                    <input
                                      type="file"
                                      accept="video/*"
                                      onChange={(e) =>
                                        handleFileUpload(
                                          e.target.files?.[0],
                                          'file',
                                          ({ url, assetId }) =>
                                            updateGalleryItem(idx, {
                                              mediaType: 'video',
                                              videoUrl: url,
                                              src: url,
                                              videoAssetRef: assetId,
                                            })
                                        )
                                      }
                                    />
                                  </label>
                                </div>
                              </div>

                              <div className="st-field">
                                <label>视频 Poster 图</label>
                                <div className="st-inline-upload">
                                  <input
                                    className="st-input"
                                    placeholder="可选 Poster 首帧图"
                                    value={media.posterUrl || ''}
                                    onChange={(e) =>
                                      updateGalleryItem(idx, { posterUrl: e.target.value })
                                    }
                                  />
                                  <label className="st-btn is-sm st-file-label">
                                    <Upload size={12} />
                                    <span>Poster</span>
                                    <input
                                      type="file"
                                      accept="image/*"
                                      onChange={(e) =>
                                        handleFileUpload(
                                          e.target.files?.[0],
                                          'image',
                                          ({ url, assetId }) =>
                                            updateGalleryItem(idx, {
                                              posterUrl: url,
                                              posterAssetRef: assetId,
                                            })
                                        )
                                      }
                                    />
                                  </label>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="st-field" style={{ marginBottom: 8 }}>
                              <div className="st-inline-upload">
                                <input
                                  className="st-input"
                                  placeholder="图片路径或 URL"
                                  value={media.src || ''}
                                  onChange={(e) =>
                                    updateGalleryItem(idx, { src: e.target.value })
                                  }
                                />
                                <label className="st-btn is-sm st-file-label">
                                  <Upload size={12} />
                                  <span>上传图片</span>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) =>
                                      handleFileUpload(
                                        e.target.files?.[0],
                                        'image',
                                        ({ url, assetId }) =>
                                          updateGalleryItem(idx, {
                                            src: url,
                                            imageAssetRef: assetId,
                                          })
                                      )
                                    }
                                  />
                                </label>
                              </div>
                            </div>
                          )}

                          <div className="studio-grid-2">
                            <div className="st-field">
                              <label>阶段标签 (stage)</label>
                              <input
                                className="st-input"
                                placeholder="现场照片 / 展馆效果图"
                                value={media.stage || ''}
                                onChange={(e) =>
                                  updateGalleryItem(idx, { stage: e.target.value })
                                }
                              />
                            </div>

                            <div className="st-field">
                              <label>图注说明 (caption)</label>
                              <input
                                className="st-input"
                                placeholder="媒体画面说明文案"
                                value={media.caption || ''}
                                onChange={(e) =>
                                  updateGalleryItem(idx, { caption: e.target.value })
                                }
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>

              {/* 卡片 4：可选单作品专属背景音乐 */}
              <section className="studio-card">
                <h3 className="studio-card-title">
                  <span>04 / 可选：该作品详情页专属背景音乐（留空则不启用）</span>
                </h3>

                <div className="studio-grid-2">
                  <div className="st-field">
                    <label>音频地址或上传（MP3 / M4A）</label>
                    <div className="st-inline-upload">
                      <input
                        className="st-input"
                        placeholder="留空默认无专属音乐"
                        value={currentProject.bgmUrl || ''}
                        onChange={(e) => updateCurrent({ bgmUrl: e.target.value })}
                      />
                      <label className="st-btn st-file-label">
                        <Upload size={13} />
                        <span>上传音频</span>
                        <input
                          type="file"
                          accept="audio/*"
                          onChange={(e) =>
                            handleFileUpload(
                              e.target.files?.[0],
                              'file',
                              ({ url, assetId }) =>
                                updateCurrent({
                                  bgmUrl: url,
                                  bgmAssetRef: assetId,
                                })
                            )
                          }
                        />
                      </label>
                    </div>
                  </div>

                  <div className="st-field">
                    <label>音乐名称标识（可选）</label>
                    <input
                      className="st-input"
                      placeholder="例如：长江光影现场环境音"
                      value={currentProject.bgmTitle || ''}
                      onChange={(e) => updateCurrent({ bgmTitle: e.target.value })}
                    />
                  </div>
                </div>

                {currentProject.bgmUrl && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <audio controls src={currentProject.bgmUrl} style={{ height: 34 }} />
                    <button
                      type="button"
                      className="st-btn is-sm is-danger"
                      onClick={() => updateCurrent({ bgmUrl: '', bgmAssetRef: '' })}
                    >
                      清空音乐
                    </button>
                  </div>
                )}
              </section>
            </div>
          ) : (
            <p>暂无作品，请点击左上角「新增作品项目」。</p>
          )}
        </main>
      </div>

      {toast && (
        <div className={`studio-toast ${toast.isError ? 'is-error' : ''}`} role="status">
          {toast.msg}
        </div>
      )}
    </div>
  )
}
