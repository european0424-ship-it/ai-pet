'use strict';
// 美化（主題）系統：內建配色、自訂顏色、進階 CSS。面板與桌寵視窗共用。
(function () {
  const COMMON = { '--ok': '#3fb26b', '--err': '#e5484d' };
  // 每組主題：dark = 是否深色（影響捲軸、日期選擇器等原生元件）
  const T = (id, name, dark, v, pet) => ({ id, name, dark, vars: Object.assign({}, COMMON, v), pet: pet || null });

  const BUILTIN = [
    T('pinkdark', '黑粉（預設）', true, { '--bg': '#1b1a22', '--panel': '#24222e', '--panel2': '#2d2a3a', '--line': '#3a3649', '--text': '#ece8f2', '--mute': '#9a94ad', '--accent': '#ff7aa8', '--accent2': '#ffb3cc', '--on-accent': '#ffffff', '--input': '#17161d' },
      { '--pet-bg': '#fffafc', '--pet-text': '#3a2a35', '--pet-border': '#ffd3e1', '--pet-accent': '#ff7aa8', '--pet-hover': '#ffe3ee', '--pet-em': '#a05b78' }),
    T('cream', '奶油粉（淺色）', false, { '--bg': '#fff5f8', '--panel': '#ffffff', '--panel2': '#ffeaf1', '--line': '#f3cfdb', '--text': '#3a2a35', '--mute': '#9c7a88', '--accent': '#f0608f', '--accent2': '#c93f6e', '--on-accent': '#ffffff' }),
    T('midnight', '午夜藍', true, { '--bg': '#12161f', '--panel': '#1a2030', '--panel2': '#232b40', '--line': '#303a55', '--text': '#e6ebf5', '--mute': '#8d99b5', '--accent': '#5b9dff', '--accent2': '#9cc4ff', '--on-accent': '#ffffff' }),
    T('sky', '天空藍（淺色）', false, { '--bg': '#f2f7fd', '--panel': '#ffffff', '--panel2': '#e6effb', '--line': '#c9daf0', '--text': '#25324a', '--mute': '#7088aa', '--accent': '#4f8ff0', '--accent2': '#2c6bd1', '--on-accent': '#ffffff' }),
    T('mint', '薄荷綠（淺色）', false, { '--bg': '#f1faf6', '--panel': '#ffffff', '--panel2': '#e2f4ec', '--line': '#c3e3d4', '--text': '#23382f', '--mute': '#6f9283', '--accent': '#2fb585', '--accent2': '#1f8a65', '--on-accent': '#ffffff' }),
    T('lavender', '薰衣草紫', true, { '--bg': '#1c1826', '--panel': '#26203a', '--panel2': '#302848', '--line': '#433a62', '--text': '#eee9fb', '--mute': '#a59dc4', '--accent': '#a78bfa', '--accent2': '#cdbdff', '--on-accent': '#1c1826' }),
    T('latte', '咖啡奶茶', true, { '--bg': '#1f1a17', '--panel': '#2a231f', '--panel2': '#352c27', '--line': '#4a3d35', '--text': '#f0e6dd', '--mute': '#a8978a', '--accent': '#d08a5b', '--accent2': '#edb990', '--on-accent': '#1f1a17' }),
    T('wine', '暗紅酒', true, { '--bg': '#1a1214', '--panel': '#251a1d', '--panel2': '#302126', '--line': '#47303a', '--text': '#f3e7ea', '--mute': '#b09aa1', '--accent': '#e0526b', '--accent2': '#f2a0ae', '--on-accent': '#ffffff' }),
    T('graphite', '石墨極簡', true, { '--bg': '#0f0f10', '--panel': '#18181a', '--panel2': '#222225', '--line': '#333338', '--text': '#ececee', '--mute': '#8e8e96', '--accent': '#e8e8ee', '--accent2': '#b9b9c6', '--on-accent': '#111114' }),
  ];

  // 色盤裡可調的變數（順序＝畫面順序）
  const PALETTE = [
    ['--bg', '背景'], ['--panel', '側欄／卡片底色'], ['--panel2', '次要底色（按鈕、對方泡泡）'], ['--line', '線條／邊框'],
    ['--text', '文字'], ['--mute', '次要文字'], ['--accent', '主色（按鈕、我的泡泡）'], ['--accent2', '副色（標題、強調）'], ['--on-accent', '主色上的文字'],
  ];
  const PET_PALETTE = [
    ['--pet-bg', '桌寵：泡泡／輸入框底色'], ['--pet-text', '桌寵：泡泡文字'], ['--pet-border', '桌寵：邊框'], ['--pet-accent', '桌寵：送出鈕'], ['--pet-hover', '桌寵：按鈕按下色'], ['--pet-em', '桌寵：斜體心聲'],
  ];
  const ALL_VARS = PALETTE.concat(PET_PALETTE).map((x) => x[0]).concat(['--ok', '--err', '--input']);

  const hex2rgb = (h) => { const m = /^#([0-9a-f]{6})$/i.exec(String(h).trim()); if (!m) return null; const n = parseInt(m[1], 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const mixHex = (a, b, t) => { const x = hex2rgb(a), y = hex2rgb(b); if (!x || !y) return a; return '#' + x.map((v, i) => Math.round(v * (1 - t) + y[i] * t).toString(16).padStart(2, '0')).join(''); };

  const byId = (id) => BUILTIN.find((t) => t.id === id) || BUILTIN[0];
  const VAR_RE = /^--[a-z0-9-]{1,40}$/;
  const VAL_RE = /^[#a-zA-Z0-9(),.%\s/-]{1,60}$/; // 顏色／數值用，不允許 ; { } url( 之類

  /** 清掉不安全或格式不對的自訂內容 */
  function cleanCustom(raw) {
    const o = raw && typeof raw === 'object' ? raw : {};
    const vars = {};
    if (o.vars && typeof o.vars === 'object') {
      for (const k of Object.keys(o.vars)) {
        const v = String(o.vars[k]).trim();
        if (VAR_RE.test(k) && VAL_RE.test(v) && !/url\s*\(/i.test(v)) vars[k] = v;
      }
    }
    let css = typeof o.css === 'string' ? o.css.slice(0, 60000) : '';
    css = css.replace(/@import[^;]*;?/gi, '').replace(/<\/?style[^>]*>/gi, '');
    return { name: String(o.name || '我的美化').slice(0, 40), base: BUILTIN.some((t) => t.id === o.base) ? o.base : 'pinkdark', vars, css };
  }

  function parseCustom(str) {
    if (!str) return null;
    try { return cleanCustom(JSON.parse(str)); } catch (_) { return null; }
  }

  /** 由 settings.theme 算出最後要套用的 { dark, vars, css } */
  function resolve(theme) {
    const th = theme || {};
    const custom = th.id === 'custom' ? parseCustom(th.custom) : null;
    const base = byId(custom ? custom.base : th.id);
    const vars = Object.assign({}, base.vars, custom ? custom.vars : {});
    // 桌寵視窗的顏色：沒特別指定時跟著主題走
    const derived = { '--pet-bg': vars['--panel'], '--pet-text': vars['--text'], '--pet-border': vars['--line'], '--pet-accent': vars['--accent'], '--pet-hover': vars['--panel2'], '--pet-em': vars['--accent2'] };
    const petBase = base.pet || derived;
    for (const k of Object.keys(derived)) if (!(custom && custom.vars[k])) vars[k] = petBase[k] || derived[k];
    if (!(custom && custom.vars['--input']) && !vars['--input']) vars['--input'] = base.dark ? mixHex(vars['--bg'], '#000000', 0.25) : vars['--panel'];
    // 使用者若改了面板顏色但這組主題有固定的桌寵色，維持桌寵固定色（想連動就到色盤改桌寵色）
    return { dark: base.dark, vars, css: custom ? custom.css : '' };
  }

  function apply(theme) {
    const r = resolve(theme);
    const root = document.documentElement;
    for (const k of ALL_VARS) root.style.removeProperty(k);
    for (const k of Object.keys(r.vars)) root.style.setProperty(k, r.vars[k]);
    root.style.colorScheme = r.dark ? 'dark' : 'light';
    let st = document.getElementById('user-theme-css');
    if (!st) { st = document.createElement('style'); st.id = 'user-theme-css'; document.head.appendChild(st); }
    if (st.textContent !== r.css) st.textContent = r.css;
    return r;
  }

  /** 給使用者下載的範本（JSON） */
  function template() {
    const base = BUILTIN[0];
    const vars = Object.assign({}, base.vars, base.pet);
    delete vars['--ok']; delete vars['--err'];
    return {
      spec: 'ai-desktop-pet/theme',
      version: 1,
      name: '我的美化',
      說明: [
        'vars：各種顏色，用 #RRGGBB 色碼（例如 #ff7aa8）。只想改某幾個顏色的話，其他行刪掉也可以。',
        'base：沒寫到的顏色會用這組內建主題補上（pinkdark / cream / midnight / sky / mint / lavender / latte / wine / graphite）。',
        'css：進階樣式（CSS），可以留空 ""。需要換行請寫成 \\n。',
        '完成後到「設定 → 美化」按「匯入美化檔」。',
      ],
      base: 'pinkdark',
      vars,
      css: '/* 範例：把聊天泡泡改得更圓 */\n.bubble { border-radius: 20px; }\n/* 範例：桌寵的對話泡泡字體放大 */\n#bubble-text { font-size: 16px; }\n',
    };
  }

  window.Themes = { BUILTIN, PALETTE, PET_PALETTE, ALL_VARS, byId, resolve, apply, template, cleanCustom, parseCustom };
})();
