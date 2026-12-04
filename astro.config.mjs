import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { remarkObsidianColor } from './remark-obsidian-color.mjs';
import { remarkObsidianHighlight } from './remark-obsidian-highlight.mjs';
import { remarkLabeledBlockquote } from './remark-labeled-blockquote.mjs';
import { remarkCodeLanguageAliases } from './remark-code-language-aliases.mjs';
import { remarkCjkSpacing } from './remark-cjk-spacing.mjs';
import { remarkPreserveParagraphBreaks } from './remark-preserve-paragraph-breaks.mjs';
import { rehypeMermaid } from './rehype-mermaid.mjs';
import { notesSearchIndex } from './scripts/search-index.mjs';

function mermaidClient() {
    return {
        name: 'mermaid-client',
        hooks: {
            'astro:config:setup': ({ injectScript }) => {
                injectScript(
                    'page',
                    `import mermaid from 'mermaid';
let mermaidDiagramId = 0;

mermaid.initialize({ startOnLoad: false, theme: document.documentElement.dataset.theme === 'dark' ? 'dark' : 'default' });

async function renderMermaidDiagrams() {
    const diagrams = document.querySelectorAll('.mermaid:not([data-mermaid-rendered])');
    if (diagrams.length === 0) return;

    const scratch = document.createElement('div');
    scratch.style.cssText = 'position:absolute;top:0;left:0;visibility:hidden;pointer-events:none;';
    document.body.append(scratch);

    for (const diagram of diagrams) {
        const source = diagram.textContent ?? '';
        diagram.setAttribute('aria-busy', 'true');

        try {
            const { svg, bindFunctions } = await mermaid.render(
                'mermaid-diagram-' + ++mermaidDiagramId,
                source,
                scratch
            );
            diagram.innerHTML = svg;
            bindFunctions?.(diagram);
            diagram.dataset.mermaidRendered = 'true';
        } catch (error) {
            console.error('Mermaid diagram failed to render.', error);
        } finally {
            diagram.removeAttribute('aria-busy');
        }
    }

    scratch.remove();
}

void renderMermaidDiagrams();`
                );
            },
        },
    };
}

export default defineConfig({
    site: 'https://gravis-home-xi.vercel.app',
    build: {
        inlineStylesheets: 'always',
    },
    integrations: [
        starlight({
            title: 'My Docs',
            pagefind: false,
            components: {
                Search: './src/components/NotesSearch.astro',
                PageTitle: './src/components/PageTitle.astro',
                Hero: './src/components/Hero.astro',
                Footer: './src/components/Footer.astro',
                TwoColumnContent: './src/components/ResizableTwoColumnContent.astro',
            },
            tableOfContents: {
                minHeadingLevel: 1,
                maxHeadingLevel: 3,
            },
            customCss: [
                './src/styles/custom.css',
                './src/styles/home-entry.css',
                './src/styles/collapsible-headings.css',
                './src/styles/mobile-reading.css',
                './src/styles/notes-atlas.css',
                './src/styles/baiyun-articles.css',
            ],
            head: [
                { tag: 'script', attrs: { type: 'module', src: '/seasonal-world.js' } },
                { tag: 'script', attrs: { type: 'module', src: '/collapsible-headings.js' } },
                { tag: 'script', attrs: { type: 'module', src: '/mobile-reading.js' } },
                {
                    tag: 'script',
                    attrs: { type: 'module' },
                    content: `const bindSkyToggle = () => {
  let btn = document.getElementById('sky-toggle');

  if (!btn) {
    btn = document.createElement('button');
    btn.id = 'sky-toggle';
    btn.type = 'button';
    btn.setAttribute('aria-label', '切换深浅色模式');
    btn.innerHTML = '<span class="moon" aria-hidden="true"></span><span class="sun" aria-hidden="true"></span>';
    document.body.appendChild(btn);
  }

  if (btn.dataset.bound === 'true') return;
  btn.dataset.bound = 'true';

  btn.addEventListener('click', () => {
    const root = document.documentElement;
    const current = root.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';

    root.setAttribute('data-theme', next);
    localStorage.setItem('starlight-theme', next);
    window.StarlightThemeProvider?.updatePickers?.(next);
  });
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bindSkyToggle, { once: true });
} else {
  bindSkyToggle();
}`,
                },
                {
                    tag: 'script',
                    attrs: { type: 'module' },
                    content: `const bindDarkModeAction = () => {
  const links = document.querySelectorAll('a[href="/#dark"], a[href="#dark"]');

  links.forEach((link) => {
    if (link.dataset.darkModeBound === 'true') return;
    link.dataset.darkModeBound = 'true';

    link.addEventListener('click', (event) => {
      event.preventDefault();
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('starlight-theme', 'dark');
      window.StarlightThemeProvider?.updatePickers?.('dark');
    });
  });
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bindDarkModeAction, { once: true });
} else {
  bindDarkModeAction();
}`,
                },
                {
                    tag: 'script',
                    attrs: { type: 'module' },
                    content: String.raw`const visitorKey = 'gravis-home-visitor-id';
const formatVisitorNumber = (value) => new Intl.NumberFormat('zh-CN').format(Number(value) || 0);
const getVisitorId = () => {
  try {
    const existing = localStorage.getItem(visitorKey);
    if (existing) return existing;
    const next = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem(visitorKey, next);
    return next;
  } catch {
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
  }
};
const mountVisitorStats = async () => {
  if (document.getElementById('visitor-stats')) return;
  const stats = document.createElement('section');
  stats.id = 'visitor-stats';
  stats.className = 'visitor-stats';
  stats.setAttribute('aria-label', '访客统计');
  stats.innerHTML = '<span>访客统计</span><strong id="visitor-views">--</strong><span>人次</span><strong id="visitor-people">--</strong><span>人数</span>';
  document.body.appendChild(stats);
  try {
    const response = await fetch('/api/visitors', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ visitorId: getVisitorId(), path: location.pathname }),
    });
    if (!response.ok) throw new Error('Visitor counter unavailable.');
    const data = await response.json();
    document.getElementById('visitor-views').textContent = formatVisitorNumber(data.totalViews);
    document.getElementById('visitor-people').textContent = formatVisitorNumber(data.uniqueVisitors);
  } catch {
    stats.classList.add('is-muted');
    stats.innerHTML = '<span>访客统计暂不可用</span>';
  }
};
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountVisitorStats, { once: true });
} else {
  mountVisitorStats();
}`,
                },
            ],
            locales: {
                root: {
                    label: '简体中文',
                    lang: 'zh-CN',
                },
            },
            sidebar: [
                {
                    label: '📚 读书札记',
                    link: 'https://gravi-lamplight-reading.pijathamil1.chatgpt.site/',
                },
                {
                    label: '🎬 观影记录',
                    link: 'https://gravi-lamplight-movies.pijathamil1.chatgpt.site/',
                },
                {
                    label: 'My Notes',
                    items: [
                        {
                            label: '导航',
                            link: '/my-notes/',
                        },
                        {
                            label: '计算机系统',
                            collapsed: true,
                            items: [
                                {
                                    label: 'Overview',
                                    link: '/computer-systems/',
                                },
                                {
                                    label: 'CMU: CSAPP',
                                    collapsed: true,
                                    items: [
                                        {
                                            label: 'Overview',
                                            link: '/computer-systems/csapp/',
                                        },
                                        {
                                            label: 'Lecture 01',
                                            link: '/notes/lecture-01/',
                                        },
                                        {
                                            label: 'Lecture 02',
                                            link: '/notes/lecture-02/',
                                        },
                                        {
                                            label: 'Lecture 03',
                                            link: '/notes/lecture-03/',
                                        },
                                        {
                                            label: 'Lecture 04',
                                            link: '/notes/lecture-04/',
                                        },
                                        {
                                            label: 'Lecture 05',
                                            link: '/notes/lecture-05/',
                                        },
                                        {
                                            label: 'Lecture 06',
                                            link: '/notes/lecture-06/',
                                        },
                                        {
                                            label: 'Lecture 07',
                                            link: '/notes/lecture-07/',
                                        },
                                        {
                                            label: 'Lecture 08',
                                            link: '/notes/lecture-08/',
                                        },
                                        {
                                            label: 'Lecture 09',
                                            link: '/notes/lecture-09/',
                                        },
                                        {
                                            label: 'Lecture 10',
                                            link: '/notes/lecture-10/',
                                        },
                                        {
                                            label: 'Lecture 11',
                                            link: '/notes/lecture-11/',
                                        },
                                        {
                                            label: 'Lecture 12',
                                            link: '/notes/lecture-12/',
                                        },
                                        {
                                            label: 'Lecture 13',
                                            link: '/notes/lecture-13/',
                                        },
                                    ],
                                },
                            ],
                        },
                        {
                            label: '计算机导论',
                            collapsed: true,
                            items: [
                                {
                                    label: 'Overview',
                                    link: '/intro-computer/',
                                },
                                {
                                    label: 'Havard: CS50x',
                                    collapsed: true,
                                    items: [
                                        {
                                            label: 'Overview',
                                            link: '/intro-computer/cs50x/',
                                        },
                                        {
                                            label: '00 CS50x Scratch',
                                            link: '/intro-computer/cs50x/scratch/',
                                        },
                                        {
                                            label: '01 CS50x C',
                                            link: '/intro-computer/cs50x/c/',
                                        },
                                        {
                                            label: '02 CS50x Arrays',
                                            link: '/intro-computer/cs50x/arrays/',
                                        },
                                        {
                                            label: '03 CS50x Algorithms',
                                            link: '/intro-computer/cs50x/algorithms/',
                                        },
                                        {
                                            label: '04 CS50x Memory',
                                            link: '/intro-computer/cs50x/memory/',
                                        },
                                        {
                                            label: '05 CS50x Data Structures',
                                            link: '/intro-computer/cs50x/data-structures/',
                                        },
                                        {
                                            label: '06 CS50x Python',
                                            link: '/intro-computer/cs50x/python/',
                                        },
                                        {
                                            label: '07 CS50x SQL',
                                            link: '/intro-computer/cs50x/sql/',
                                        },
                                        {
                                            label: 'SQL 专用笔记',
                                            link: '/intro-computer/cs50x/sql-notes/',
                                        },
                                        {
                                            label: 'Artificial Intelligence',
                                            link: '/intro-computer/cs50x/artificial-intelligence/',
                                        },
                                    ],
                                },
                            ],
                        },
                        {
                            label: '编程语言',
                            collapsed: true,
                            items: [
                                {
                                    label: 'Overview',
                                    link: '/programming-languages/',
                                },
                                {
                                    label: 'C',
                                    link: '/programming-languages/c/',
                                },
                            ],
                        },
                        {
                            label: '数据结构与算法',
                            collapsed: true,
                            items: [
                                {
                                    label: 'Overview',
                                    link: '/data-structures-algorithms/',
                                },
                                {
                                    label: 'ADS: 高级数据结构与算法分析',
                                    collapsed: true,
                                    items: [
                                        {
                                            label: 'Overview',
                                            link: '/data-structures-algorithms/ads/',
                                        },
                                        {
                                            label: 'AVL Tree',
                                            link: '/data-structures-algorithms/ads/avl-tree/',
                                        },
                                        {
                                            label: 'Splay Tree',
                                            link: '/data-structures-algorithms/ads/splay-tree/',
                                        },
                                        {
                                            label: 'Red-Black Tree',
                                            link: '/data-structures-algorithms/ads/red-black-tree/',
                                        },
                                        {
                                            label: 'B-Tree',
                                            link: '/data-structures-algorithms/ads/b-tree/',
                                        },
                                        {
                                            label: 'B+ Tree',
                                            link: '/data-structures-algorithms/ads/b-plus-tree/',
                                        },
                                    ],
                                },
                            ],
                        },
                        {
                            label: '计算机体系结构',
                            collapsed: true,
                            items: [
                                {
                                    label: 'Overview',
                                    link: '/computer-architecture/',
                                },
                                {
                                    label: 'UCB: CS61C',
                                    collapsed: true,
                                    items: [
                                        {
                                            label: 'Overview',
                                            link: '/computer-architecture/cs61c/',
                                        },
                                        {
                                            label: 'Datapath',
                                            collapsed: false,
                                            items: [
                                                {
                                                    label: '18 Datapath I',
                                                    link: '/computer-architecture/cs61c/18-single-cycle-cpu-datapath-i/',
                                                },
                                                {
                                                    label: '19 Datapath II',
                                                    link: '/computer-architecture/cs61c/19-single-cycle-cpu-datapath-ii/',
                                                },
                                                {
                                                    label: '20 Single-Cycle CPU Control',
                                                    link: '/computer-architecture/cs61c/20-single-cycle-cpu-control/',
                                                },
                                            ],
                                        },
                                        {
                                            label: 'Pipelining',
                                            collapsed: false,
                                            items: [
                                                {
                                                    label: '21 Pipelining I',
                                                    link: '/computer-architecture/cs61c/21-pipelining-i/',
                                                },
                                                {
                                                    label: '22 Pipelining II',
                                                    link: '/computer-architecture/cs61c/22-pipelining-ii/',
                                                },
                                                {
                                                    label: '23 Pipelining III',
                                                    link: '/computer-architecture/cs61c/23-pipelining-iii/',
                                                },
                                            ],
                                        },
                                        {
                                            label: 'Caches',
                                            collapsed: false,
                                            items: [
                                                {
                                                    label: '24 Caches I',
                                                    link: '/computer-architecture/cs61c/24-caches-i/',
                                                },
                                                {
                                                    label: '25 Caches II',
                                                    link: '/computer-architecture/cs61c/25-cache-ii/',
                                                },
                                            ],
                                        },
                                    ],
                                },
                            ],
                        },
                        {
                            label: '人工智能',
                            collapsed: true,
                            items: [
                                {
                                    label: 'Overview',
                                    link: '/artificial-intelligence/',
                                },
                                {
                                    label: 'Essay Reading',
                                    link: '/artificial-intelligence/essay-reading/',
                                },
                            ],
                        },
                        {
                            label: '白鱼n',
                            items: [
                                {
                                    label: 'Overview',
                                    link: '/baiyun/',
                                },
                                {
                                    label: '游苍山记',
                                    link: '/baiyun/you-cangshan-ji/',
                                },
                                {
                                    label: '触山',
                                    link: '/baiyun/chu-shan/',
                                },
                                {
                                    label: '不懂杭州',
                                    link: '/baiyun/bu-dong-hangzhou/',
                                },
                                {
                                    label: '逢秋满陇',
                                    link: '/baiyun/feng-qiu-man-long/',
                                },
                                {
                                    label: '写给海宁站的短文',
                                    link: '/baiyun/xie-gei-haining-zhan/',
                                },
                                {
                                    label: '我的2025｜我的2025½',
                                    link: '/baiyun/wo-de-2025/',
                                },
                                {
                                    label: '东西南北风',
                                    link: '/baiyun/dong-xi-nan-bei-feng/',
                                },
                                {
                                    label: '填海',
                                    link: '/baiyun/tian-hai/',
                                },
                                {
                                    label: '大学无聊',
                                    link: '/baiyun/da-xue-wu-liao/',
                                },
                                {
                                    label: '如何在火车上度过一天',
                                    link: '/baiyun/ru-he-zai-huo-che-shang-du-guo-yi-tian/',
                                },
                                {
                                    label: '九月二十七日雨',
                                    link: '/baiyun/jiu-yue-er-shi-qi-ri-yu/',
                                },
                                {
                                    label: '扬州快',
                                    link: '/baiyun/yang-zhou-kuai/',
                                },
                                {
                                    label: '2013',
                                    link: '/baiyun/2013/',
                                },
                            ],
                        },
                    ],
                },
            ],
        }),
        mermaidClient(),
        notesSearchIndex(),
    ],
    markdown: {
        gfm: false,
        remarkPlugins: [
            [remarkGfm, { singleTilde: false }],
            remarkMath,
            remarkObsidianColor,
            remarkObsidianHighlight,
            remarkLabeledBlockquote,
            remarkCodeLanguageAliases,
            remarkCjkSpacing,
            remarkPreserveParagraphBreaks,
        ],
        rehypePlugins: [rehypeKatex, rehypeMermaid],
    },
});
