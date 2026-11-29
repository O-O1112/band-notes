'use strict';

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'docs', 'store');
const RAW_DIR = path.join(OUT_DIR, 'raw');
const UPLOAD_MEDIA_DIR = path.join(ROOT, 'dist', 'upload', 'media');
fs.mkdirSync(RAW_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_MEDIA_DIR, { recursive: true });

const BROWSER = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
].find((p) => fs.existsSync(p));

if (!BROWSER) throw new Error('Headless Edge/Chrome not found');

function toDataUri(filePath, mime = 'image/png') {
  return `data:${mime};base64,${fs.readFileSync(filePath).toString('base64')}`;
}

const FONT_SMILEY = 'C:\\Users\\liguo\\.gemini\\antigravity\\scratch\\cosmic-merge-band\\docs\\store\\fonts\\SmileySans-Oblique.ttf';
const fontSmileyUri = fs.existsSync(FONT_SMILEY) ? toDataUri(FONT_SMILEY, 'font/ttf') : '';

const VELA_SKINS = path.join(os.homedir(), '.vela', 'sdk', 'skins', 'builtin');
const EMU_SHOTS = 'C:\\Users\\liguo\\.gemini\\antigravity\\brain\\ac0edf9f-ac04-4114-976e-828569e9ce8f\\scratch\\bandnotes_emu_v2';

const ASSETS = {
  logo: toDataUri(path.join(ROOT, 'src', 'common', 'logo.png')),
  proWhite: toDataUri('C:\\Users\\liguo\\.gemini\\antigravity\\scratch\\band-level\\docs\\store\\assets\\band_pro_frame_white.png'),
  proBlack: toDataUri('C:\\Users\\liguo\\.gemini\\antigravity\\scratch\\band-level\\docs\\store\\assets\\band_pro_frame.png'),
  pillBg: toDataUri(path.join(VELA_SKINS, 'xiaomi_band_10', 'background.png')),
  pillFg: toDataUri(path.join(VELA_SKINS, 'xiaomi_band_10', 'foreground.png')),
  sqBg: toDataUri(path.join(VELA_SKINS, 'redmi_watch', 'background.png')),
  sqFg: toDataUri(path.join(VELA_SKINS, 'redmi_watch', 'foreground.png')),
  roundBg: toDataUri(path.join(VELA_SKINS, 'xiaomi_s4', 'background.png')),
  roundFg: toDataUri(path.join(VELA_SKINS, 'xiaomi_s4', 'foreground.png')),
  shotPillT9: toDataUri(path.join(EMU_SHOTS, '08_pill_edit_t9_ni.png')),
  shotPillSym: toDataUri(path.join(EMU_SHOTS, '09_pill_edit_sym9_fixed.png')),
  shotProPaperHome: toDataUri(path.join(EMU_SHOTS, '04_pro_home_paper.png')),
  shotProEdit: toDataUri(path.join(EMU_SHOTS, '02_pro_edit_clean.png')),
  shotSquareEdit: toDataUri(path.join(EMU_SHOTS, '13_square_detail_dark.png')),
  shotRoundEmpty: toDataUri(path.join(EMU_SHOTS, '14_round_empty_clean.png')),
  backIcon: toDataUri(path.join(ROOT, 'src', 'common', 'images', 'back_rect.png')),
  moreIcon: toDataUri(path.join(ROOT, 'src', 'common', 'images', 'more_rect.png')),
  addIcon: toDataUri(path.join(ROOT, 'src', 'common', 'images', 'add_rect.png')),
};

function renderHtmlToPng(html, outPath) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bandnotes-art-'));
  const htmlPath = path.join(tmpDir, 'index.html');
  fs.writeFileSync(htmlPath, html, 'utf8');
  try {
    execFileSync(
      BROWSER,
      [
        '--headless=new',
        '--disable-gpu',
        '--hide-scrollbars',
        `--screenshot=${outPath}`,
        '--window-size=1200,800',
        '--force-device-scale-factor=1',
        `file:///${htmlPath.replace(/\\/g, '/')}`,
      ],
      { stdio: 'pipe' }
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function bandProDetailHtml(themeKey = 'sepia') {
  const palettes = {
    dark: {
      bg: '#000000', card: '#181a20', border: '#2a2d37', swatch: '#1e293b',
      text: '#f8fafc', sub: '#94a3b8', accent: '#3b82f6', accentText: '#ffffff',
      chipBg: '#22252e', chipText: '#cbd5e1', doneText: '#64748b', doneRowBg: 'rgba(30,41,59,0.55)',
      dangerBg: '#3b1620', dangerText: '#fda4af',
      themeName: '极简黑',
    },
    sepia: {
      bg: '#f3e7ce', card: '#faf1dd', border: '#dbc39b', swatch: '#f3e7ce',
      text: '#2d2114', sub: '#6e563d', accent: '#b45309', accentText: '#ffffff',
      chipBg: '#e9d6b3', chipText: '#4a3723', doneText: '#8c7256', doneRowBg: 'rgba(45,33,20,0.05)',
      dangerBg: '#f5d0c5', dangerText: '#991b1b',
      themeName: '护眼暖纸',
    },
    light: {
      bg: '#f3f5f8', card: '#ffffff', border: '#dbe2ea', swatch: '#ffffff',
      text: '#0f172a', sub: '#475569', accent: '#2563eb', accentText: '#ffffff',
      chipBg: '#e2e8f0', chipText: '#334155', doneText: '#94a3b8', doneRowBg: 'rgba(15,23,42,0.04)',
      dangerBg: '#fee2e2', dangerText: '#b91c1c',
      themeName: '晨光白',
    },
  };
  const p = palettes[themeKey];
  return `
  <div style="width:336px;height:480px;background:${p.bg};color:${p.text};position:relative;font-family:'Microsoft YaHei UI',sans-serif;overflow:hidden;">
    <img src="${ASSETS.backIcon}" style="position:absolute;left:10px;top:10px;width:62px;height:62px;" />
    <img src="${ASSETS.moreIcon}" style="position:absolute;right:10px;top:10px;width:62px;height:62px;" />
    <div style="position:absolute;left:76px;right:76px;top:10px;text-align:center;">
      <div style="font-size:20px;font-weight:700;color:${p.sub};line-height:24px;">10:18</div>
      <div style="font-size:25px;font-weight:700;color:${p.text};line-height:30px;">便签详情</div>
    </div>
    <div style="position:absolute;left:12px;right:12px;top:84px;display:flex;flex-direction:column;gap:10px;">
      <div style="background:${p.card};border:1.5px solid ${p.border};border-radius:22px;padding:13px 14px;">
        <div style="font-size:24px;font-weight:700;color:${p.text};">下班清单与取件</div>
        <div style="font-size:16px;color:${p.sub};margin-top:4px;">待办 · 刚刚 · 28字</div>
        <div style="height:1px;background:${p.border};margin-top:10px;"></div>
        <div style="display:flex;justify-content:space-between;margin-top:10px;">
          <div style="width:88px;height:38px;border-radius:14px;background:${p.accent};color:${p.accentText};font-size:17px;font-weight:700;display:flex;align-items:center;justify-content:center;">编辑</div>
          <div style="width:88px;height:38px;border-radius:14px;background:${p.accent};color:${p.accentText};font-size:17px;font-weight:700;display:flex;align-items:center;justify-content:center;">已置顶</div>
          <div style="width:88px;height:38px;border-radius:14px;background:${p.chipBg};color:${p.chipText};font-size:17px;font-weight:700;display:flex;align-items:center;justify-content:center;">26字</div>
        </div>
      </div>
      <div style="background:${p.card};border:1.5px solid ${p.border};border-radius:22px;padding:13px 14px;display:flex;flex-direction:column;gap:8px;">
        <div style="display:flex;align-items:flex-start;gap:9px;padding:3px 6px;">
          <div style="width:22px;height:22px;margin-top:5px;border-radius:6px;border:2px solid ${p.accent};flex-shrink:0;"></div>
          <div style="font-size:23px;line-height:31px;font-weight:600;color:${p.text};">菜鸟驿站 12-3-408</div>
        </div>
        <div style="display:flex;align-items:flex-start;gap:9px;padding:3px 6px;">
          <div style="width:22px;height:22px;margin-top:5px;border-radius:6px;border:2px solid ${p.accent};flex-shrink:0;"></div>
          <div style="font-size:23px;line-height:31px;font-weight:600;color:${p.text};">周三下午三点开会</div>
        </div>
        <div style="display:flex;align-items:flex-start;gap:9px;padding:4px 6px;border-radius:10px;background:${p.doneRowBg};">
          <div style="width:22px;height:22px;margin-top:5px;border-radius:6px;background:${p.doneText};display:flex;align-items:center;justify-content:center;flex-shrink:0;">
            <div style="width:10px;height:10px;border-radius:3px;background:${p.card};"></div>
          </div>
          <div style="font-size:23px;line-height:31px;font-weight:600;color:${p.doneText};">带门禁卡与钥匙</div>
        </div>
      </div>
      <div style="display:flex;justify-content:space-between;">
        <div style="width:150px;height:42px;border-radius:15px;background:${p.chipBg};color:${p.chipText};font-size:16px;font-weight:700;display:flex;align-items:center;justify-content:center;gap:8px;"><span style="width:12px;height:12px;border-radius:6px;background:${p.swatch};border:1px solid ${p.border};"></span>${p.themeName}</div>
        <div style="width:150px;height:42px;border-radius:15px;background:${p.dangerBg};color:${p.dangerText};font-size:16px;font-weight:700;display:flex;align-items:center;justify-content:center;">删除便签</div>
      </div>
    </div>
  </div>`;
}

function roundWatchHtml() {
  return `
  <div style="width:466px;height:466px;background:#000000;color:#f8fafc;position:relative;font-family:'Microsoft YaHei UI',sans-serif;overflow:hidden;border-radius:233px;">
    <img src="${ASSETS.moreIcon}" style="position:absolute;left:78px;top:48px;width:46px;height:46px;" />
    <img src="${ASSETS.addIcon}" style="position:absolute;right:78px;top:48px;width:46px;height:46px;" />
    <div style="position:absolute;left:130px;right:130px;top:14px;text-align:center;">
      <div style="font-size:18px;font-weight:700;color:#94a3b8;line-height:24px;">10:18</div>
      <div style="font-size:22px;font-weight:700;color:#f8fafc;line-height:28px;">腕上便签</div>
    </div>
    <div style="position:absolute;left:61px;top:104px;width:344px;display:flex;flex-direction:column;gap:10px;">
      <div style="display:flex;gap:8px;overflow:hidden;">
        <span style="padding:6px 14px;border-radius:18px;background:#2563eb;color:#fff;font-size:18px;font-weight:700;">全部 2</span>
        <span style="padding:6px 14px;border-radius:18px;background:#22252e;color:#cbd5e1;font-size:18px;font-weight:700;">随记 1</span>
        <span style="padding:6px 14px;border-radius:18px;background:#22252e;color:#cbd5e1;font-size:18px;font-weight:700;">待办 1</span>
      </div>
      <div style="background:#1b2234;border:1.5px solid #3b82f6;border-radius:20px;padding:13px 14px;">
        <div style="display:flex;align-items:center;gap:6px;">
          <span style="background:#3b82f6;color:#fff;font-size:14px;font-weight:700;padding:2px 7px;border-radius:7px;">顶</span>
          <span style="font-size:22px;font-weight:700;">下班清单与取件</span>
        </div>
        <div style="font-size:18px;color:#94a3b8;margin-top:6px;">- [ ] 菜鸟驿站 12-3-408 · 开会</div>
        <div style="display:flex;justify-content:space-between;margin-top:8px;font-size:15px;">
          <span style="color:#3b82f6;font-weight:700;">待办</span><span style="color:#64748b;">刚刚</span>
        </div>
      </div>
      <div style="background:#181a20;border:1.5px solid #2a2d37;border-radius:20px;padding:13px 14px;">
        <div style="font-size:22px;font-weight:700;">周三项目备忘</div>
        <div style="font-size:18px;color:#94a3b8;margin-top:6px;">确认 Vela 全系列包签名与上传</div>
        <div style="display:flex;justify-content:space-between;margin-top:8px;font-size:15px;">
          <span style="color:#3b82f6;font-weight:700;">随记</span><span style="color:#64748b;">10分钟前</span>
        </div>
      </div>
    </div>
  </div>`;
}

function baseStyle() {
  return `
    ${fontSmileyUri ? `@font-face { font-family: 'SmileySans'; src: url('${fontSmileyUri}') format('truetype'); }` : ''}
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 1200px; height: 800px; overflow: hidden;
      font-family: 'Microsoft YaHei UI', 'PingFang SC', sans-serif;
      position: relative;
      -webkit-font-smoothing: antialiased;
    }
  `;
}

function buildCoverHtml() {
  return `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>
    ${baseStyle()}
    .bg {
      position: absolute; inset: 0;
      background:
        radial-gradient(circle at 82% 48%, rgba(217, 119, 6, 0.24) 0%, rgba(180, 83, 9, 0.08) 42%, transparent 70%),
        radial-gradient(circle at 12% 16%, rgba(255, 255, 255, 0.92) 0%, transparent 50%),
        linear-gradient(135deg, #FFFDF8 0%, #F8EBD4 52%, #EAD2AE 100%);
    }
    .grid-bg {
      position: absolute; inset: 0;
      background-image:
        linear-gradient(rgba(120, 72, 24, 0.055) 1.5px, transparent 1.5px),
        linear-gradient(90deg, rgba(120, 72, 24, 0.055) 1.5px, transparent 1.5px);
      background-size: 48px 48px;
    }
    .left {
      position: absolute; left: 72px; top: 82px; width: 540px; z-index: 4;
      display: flex; flex-direction: column;
    }
    .brand-row {
      display: flex; align-items: center; gap: 20px; margin-bottom: 34px;
    }
    .logo {
      width: 96px; height: 96px; border-radius: 50%;
      box-shadow: 0 14px 30px rgba(45, 33, 20, 0.22);
      border: 3px solid #FFFFFF;
    }
    .tag-chip {
      padding: 10px 24px; border-radius: 999px;
      background: #1F160E; color: #FDE68A;
      font-size: 28px; font-weight: 800; letter-spacing: 1px;
    }
    .mega-title {
      font-family: 'Microsoft YaHei UI', 'PingFang SC', sans-serif;
      font-size: 168px; font-weight: 900; line-height: 1.04;
      color: #1A120B; letter-spacing: 6px;
      text-shadow: 0 8px 24px rgba(45, 33, 20, 0.08);
    }
    .accent-bar {
      width: 168px; height: 14px; border-radius: 999px;
      background: linear-gradient(90deg, #D97706 0%, #B45309 100%);
      margin: 28px 0 26px;
    }
    .subtitle {
      font-size: 42px; font-weight: 800; color: #7C2D12;
      letter-spacing: 1.5px; line-height: 1.25;
    }

    /* Oversized macro watch display so internal checklist UI stays razor-clear even at 280px card thumbnail */
    .macro-watch {
      position: absolute; right: 54px; top: 58px; width: 496px; height: 684px;
      border-radius: 98px; padding: 20px;
      background: linear-gradient(145deg, #3F3F46 0%, #18181B 52%, #09090B 100%);
      box-shadow: 0 38px 72px rgba(45, 28, 10, 0.34), inset 0 3px 6px rgba(255, 255, 255, 0.24);
      transform: rotate(-2.5deg); z-index: 3;
    }
    .macro-screen {
      width: 100%; height: 100%; border-radius: 80px; overflow: hidden;
      background: #F6EBD7; padding: 38px 34px;
      display: flex; flex-direction: column; gap: 22px;
      box-shadow: inset 0 0 0 2px rgba(45, 33, 20, 0.08);
    }
    .scr-head {
      display: flex; align-items: center; justify-content: space-between;
      padding: 0 8px 14px; border-bottom: 3px solid #DEC8A4;
    }
    .scr-title { font-size: 40px; font-weight: 900; color: #2D2114; }
    .scr-badge {
      padding: 8px 18px; border-radius: 16px;
      background: #B45309; color: #FFFFFF; font-size: 26px; font-weight: 800;
    }
    .todo-card {
      background: #FFF9EE; border: 2.5px solid #DFC9A6; border-radius: 30px;
      padding: 24px 26px; display: flex; align-items: center; gap: 20px;
      box-shadow: 0 10px 22px rgba(120, 72, 24, 0.08);
    }
    .todo-card.done { background: #EFE2CA; border-color: #D7BF98; }
    .box {
      width: 44px; height: 44px; border-radius: 14px; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center;
      font-size: 28px; font-weight: 900;
    }
    .box.open { border: 4.5px solid #B45309; background: #FFFFFF; }
    .box.checked { background: #B45309; color: #FFFFFF; }
    .todo-txt { font-size: 32px; font-weight: 800; color: #1E150C; white-space: nowrap; }
    .todo-card.done .todo-txt { color: #785E42; text-decoration: line-through; }
    .kbd-pill {
      margin-top: auto; background: #1E1B4B; color: #FFFFFF;
      border-radius: 28px; padding: 20px 24px;
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
      font-size: 26px; font-weight: 800; white-space: nowrap;
    }
    .kbd-pill span.hi { color: #FDE68A; }
  </style></head><body>
    <div class="bg"></div>
    <div class="grid-bg"></div>

    <div class="left">
      <div class="brand-row">
        <img class="logo" src="${ASSETS.logo}" />
        <div class="tag-chip">纯离线 · 免费开源</div>
      </div>
      <div class="mega-title">腕上<br/>便签</div>
      <div class="accent-bar"></div>
      <div class="subtitle">九宫格拼音 · 护眼待办清单</div>
    </div>

    <div class="macro-watch">
      <div class="macro-screen">
        <div class="scr-head">
          <div class="scr-title">今日待办</div>
          <div class="scr-badge">护眼暖纸</div>
        </div>
        <div class="todo-card">
          <div class="box open"></div>
          <div class="todo-txt">取件码 12-3-408</div>
        </div>
        <div class="todo-card">
          <div class="box open"></div>
          <div class="todo-txt">下午三点项目会</div>
        </div>
        <div class="todo-card done">
          <div class="box checked">✓</div>
          <div class="todo-txt">带门禁卡与钥匙</div>
        </div>
        <div class="kbd-pill">
          <span>T9 九宫格</span>
          <span class="hi">6,763 词库</span>
        </div>
      </div>
    </div>
  </body></html>`;
}

function buildPreview1Html() {
  return `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>
    ${baseStyle()}
    .bg {
      position: absolute; inset: 0;
      background:
        radial-gradient(circle at 24% 25%, rgba(99, 102, 241, 0.16) 0%, transparent 50%),
        radial-gradient(circle at 80% 72%, rgba(59, 130, 246, 0.14) 0%, transparent 52%),
        linear-gradient(135deg, #F8FAFC 0%, #EEF2FF 55%, #E2E8F0 100%);
    }
    .left { position: absolute; left: 64px; top: 70px; width: 570px; z-index: 4; }
    .badge {
      display: inline-flex; align-items: center; gap: 10px;
      padding: 9px 22px; border-radius: 999px;
      background: rgba(79, 70, 229, 0.12); color: #3730A3;
      font-size: 22px; font-weight: 800; margin-bottom: 20px;
    }
    .h1 {
      font-family: 'SmileySans', 'Microsoft YaHei UI', sans-serif;
      font-size: 74px; line-height: 1.08; color: #0F172A; margin-bottom: 18px;
    }
    .lead { font-size: 24px; line-height: 1.55; color: #334155; font-weight: 600; margin-bottom: 28px; }
    .cards { display: flex; flex-direction: column; gap: 16px; }
    .card {
      background: rgba(255, 255, 255, 0.88);
      border: 1.5px solid rgba(255, 255, 255, 0.98);
      border-radius: 26px; padding: 20px 24px;
      box-shadow: 0 18px 40px rgba(15, 23, 42, 0.08);
    }
    .ct { font-size: 23px; font-weight: 800; color: #0F172A; margin-bottom: 8px; display: flex; align-items: center; gap: 10px; }
    .dot { width: 10px; height: 22px; border-radius: 5px; background: #4F46E5; display: inline-block; }
    .cp { font-size: 19px; line-height: 1.55; color: #475569; font-weight: 600; }

    .right { position: absolute; right: 48px; top: 64px; width: 520px; height: 672px; z-index: 4; }
    /* Official xiaomi_band_10 skin: 272x563, display 212x520 @ (30, 22), radius 104 */
    .pill-wrap {
      position: absolute; left: 10px; top: 10px; width: 272px; height: 563px;
      transform: scale(1.12); transform-origin: top left;
      filter: drop-shadow(0 26px 46px rgba(15, 23, 42, 0.28));
    }
    .pill-wrap.second {
      left: 256px; top: 82px; transform: scale(1.0);
      opacity: 0.98;
    }
    .pill-bg { position: absolute; inset: 0; width: 272px; height: 563px; z-index: 1; }
    .pill-scr { position: absolute; left: 30px; top: 22px; width: 212px; height: 520px; border-radius: 104px; overflow: hidden; z-index: 2; }
    .pill-fg { position: absolute; inset: 0; width: 272px; height: 563px; z-index: 3; pointer-events: none; }
  </style></head><body>
    <div class="bg"></div>
    <div class="left">
      <div class="badge">跑道屏 212×520 专属输入架构</div>
      <div class="h1">九宫格拼音 × 全键盘</div>
      <div class="lead">针对小米手环 9 / 10 / 11 跑道窄屏深度重做 3×4 九宫格输入法；Band Pro 与手表同步保留经典横滑全键盘。</div>
      <div class="cards">
        <div class="card">
          <div class="ct"><span class="dot"></span>3×4 九宫格拼音 · 内置 6,763 汉字词库</div>
          <div class="cp">支持 T9 数字键连续匹配拼音音节与常用汉字候选条，顶部「+」一键展开四列更多候选字。</div>
        </div>
        <div class="card">
          <div class="ct"><span class="dot" style="background:#0EA5E9;"></span>英文 900ms 连击 · 三栏标点 · 数字模式</div>
          <div class="cp">支持英文点按/同键连击（aa / Aa / AA）、取件码数字九宫格，以及中英文双页竖滑标点面板。</div>
        </div>
        <div class="card">
          <div class="ct"><span class="dot" style="background:#10B981;"></span>光标微调与待办快捷芯片</div>
          <div class="cp">编辑卡片支持「‹ 左 / 右 ›」移动光标、一键插入「- [ ]」待办行与切换标题／正文。</div>
        </div>
      </div>
    </div>

    <div class="right">
      <div class="pill-wrap second">
        <img class="pill-bg" src="${ASSETS.pillBg}" />
        <img class="pill-scr" src="${ASSETS.shotPillSym}" />
        <img class="pill-fg" src="${ASSETS.pillFg}" />
      </div>
      <div class="pill-wrap">
        <img class="pill-bg" src="${ASSETS.pillBg}" />
        <img class="pill-scr" src="${ASSETS.shotPillT9}" />
        <img class="pill-fg" src="${ASSETS.pillFg}" />
      </div>
    </div>
  </body></html>`;
}

function buildPreview2Html() {
  return `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>
    ${baseStyle()}
    .bg {
      position: absolute; inset: 0;
      background:
        radial-gradient(circle at 20% 20%, rgba(217, 119, 6, 0.14) 0%, transparent 45%),
        radial-gradient(circle at 82% 80%, rgba(37, 99, 235, 0.12) 0%, transparent 48%),
        linear-gradient(135deg, #FAF6EE 0%, #F1E7D5 52%, #EAECEF 100%);
    }
    .head { position: absolute; left: 60px; top: 46px; right: 60px; display: flex; justify-content: space-between; align-items: flex-end; }
    .h1 {
      font-family: 'SmileySans', 'Microsoft YaHei UI', sans-serif;
      font-size: 66px; color: #1E150C; line-height: 1.06;
    }
    .pills { display: flex; gap: 12px; margin-bottom: 8px; }
    .p {
      padding: 10px 20px; border-radius: 999px; font-size: 20px; font-weight: 800;
      box-shadow: 0 8px 20px rgba(0,0,0,0.08);
    }
    .stage {
      position: absolute; left: 52px; right: 52px; top: 150px; height: 610px;
      display: flex; align-items: center; justify-content: space-between;
    }
    .col { width: 350px; display: flex; flex-direction: column; align-items: center; gap: 16px; }
    .device-box {
      width: 344px; height: 500px; border-radius: 44px; overflow: hidden;
      box-shadow: 0 26px 52px rgba(15, 23, 42, 0.20);
      border: 8px solid #1E293B;
      background: #000000;
      display: flex; align-items: center; justify-content: center;
    }
    .device-box.light-bezel { border-color: #CBD5E1; background: #FFFFFF; }
    .device-box.amber-bezel { border-color: #B45309; background: #F3E7CE; }
    .cap {
      padding: 10px 24px; border-radius: 999px;
      background: rgba(255, 255, 255, 0.90);
      border: 1.5px solid rgba(15, 23, 42, 0.10);
      font-size: 21px; font-weight: 800; color: #1E293B;
    }
  </style></head><body>
    <div class="bg"></div>
    <div class="head">
      <div>
        <div style="font-size:21px;font-weight:800;color:#B45309;margin-bottom:8px;">三套高对比阅读皮肤 · 偏好本地记忆</div>
        <div class="h1">护眼暖纸 × 待办直击勾选</div>
      </div>
      <div class="pills">
        <span class="p" style="background:#181a20;color:#f8fafc;">极简黑</span>
        <span class="p" style="background:#f3e7ce;color:#2d2114;border:1.5px solid #dbc39b;">护眼暖纸</span>
        <span class="p" style="background:#ffffff;color:#0f172a;">晨光白</span>
      </div>
    </div>

    <div class="stage">
      <div class="col">
        <div class="device-box">${bandProDetailHtml('dark')}</div>
        <div class="cap">OLED 极简黑 · 26px 大字清晰可读</div>
      </div>
      <div class="col">
        <div class="device-box amber-bezel">${bandProDetailHtml('sepia')}</div>
        <div class="cap">护眼暖纸 · 点击方框直接勾选待办</div>
      </div>
      <div class="col">
        <div class="device-box light-bezel">${bandProDetailHtml('light')}</div>
        <div class="cap">晨光白 · 22 / 26 / 30px 三段字号</div>
      </div>
    </div>
  </body></html>`;
}

function buildPreview3Html() {
  return `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>
    ${baseStyle()}
    .bg {
      position: absolute; inset: 0;
      background:
        radial-gradient(circle at 82% 22%, rgba(37, 99, 235, 0.14) 0%, transparent 45%),
        linear-gradient(135deg, #F8FAFC 0%, #EFF6FF 55%, #E2E8F0 100%);
    }
    .head { position: absolute; left: 60px; top: 46px; right: 60px; }
    .tag {
      display: inline-block; padding: 8px 20px; border-radius: 999px;
      background: #DCFCE7; color: #166534; font-size: 21px; font-weight: 800; margin-bottom: 12px;
    }
    .h1 {
      font-family: 'SmileySans', 'Microsoft YaHei UI', sans-serif;
      font-size: 66px; color: #0F172A; line-height: 1.06; margin-bottom: 10px;
    }
    .sub { font-size: 23px; color: #475569; font-weight: 600; }

    .grid {
      position: absolute; left: 60px; right: 60px; top: 235px;
      display: flex; gap: 26px;
    }
    .panel {
      flex: 1; background: rgba(255, 255, 255, 0.92);
      border: 1.5px solid #FFFFFF; border-radius: 30px; padding: 26px 28px;
      box-shadow: 0 20px 46px rgba(15, 23, 42, 0.08);
      display: flex; flex-direction: column; gap: 14px;
    }
    .pt { font-size: 27px; font-weight: 800; color: #0F172A; }
    .pp { font-size: 20px; line-height: 1.55; color: #475569; font-weight: 600; }
    .list { display: flex; flex-direction: column; gap: 10px; margin-top: 4px; }
    .li {
      padding: 12px 16px; border-radius: 16px; background: #F1F5F9;
      font-size: 19px; font-weight: 700; color: #1E293B;
      display: flex; justify-content: space-between;
    }
    .li span.val { color: #2563EB; }

    .devices {
      position: absolute; left: 60px; right: 60px; bottom: 42px; height: 158px;
      background: #0F172A; border-radius: 28px; padding: 22px 32px; color: #FFFFFF;
      display: flex; align-items: center; justify-content: space-between; gap: 28px;
      box-shadow: 0 22px 44px rgba(15, 23, 42, 0.22);
    }
    .dev-item { flex: 1; display: flex; flex-direction: column; gap: 6px; }
    .dev-name { font-size: 20px; font-weight: 800; color: #F8FAFC; white-space: nowrap; }
    .dev-spec { font-size: 16px; color: #93C5FD; font-weight: 700; white-space: nowrap; }
  </style></head><body>
    <div class="bg"></div>
    <div class="head">
      <div class="tag">100% 纯离线独立运行 · 零 API Key · 零强制插件</div>
      <div class="h1">单机极简记事 × 可选长文推送</div>
      <div class="sub">开箱即用的干净笔记本（无预置罐头数据），支持全系列 16 款小米手环／手表</div>
    </div>

    <div class="grid">
      <div class="panel">
        <div class="pt">离线核心能力（无需插件）</div>
        <div class="pp">本地 @system.storage 持久化保存最多 60 条便签，断网／飞行模式均可完整使用。</div>
        <div class="list">
          <div class="li"><span>置顶排序 & 分类筛选</span><span class="val">全部 / 随记 / 待办 / 取件</span></div>
          <div class="li"><span>待办列表点按勾选</span><span class="val">- [ ] ⇌ - [x]</span></div>
          <div class="li"><span>误触返回防丢保护</span><span class="val">二次右滑放弃确认</span></div>
        </div>
      </div>

      <div class="panel">
        <div class="pt">选配：AstroBox 长文同步插件</div>
        <div class="pp">长段备忘或快递短信太长？可选安装 Band-Notes 同步插件，电脑端一键直推手环。</div>
        <div class="list">
          <div class="li"><span>电脑长文输入框推送</span><span class="val">单条至多 8,000 字</span></div>
          <div class="li"><span>系统剪贴板 & TXT/MD 导入</span><span class="val">即点即传</span></div>
          <div class="li"><span>反向拉取与 Markdown 导出</span><span class="val">.md 归档保存</span></div>
        </div>
      </div>
    </div>

    <div class="devices">
      <div class="dev-item">
        <div class="dev-name">Band Pro 系列</div>
        <div class="dev-spec">336px · 全键盘 + 快捷短语</div>
      </div>
      <div class="dev-item">
        <div class="dev-name">Band 9 / 10 / 11 跑道屏</div>
        <div class="dev-spec">212px · 专属九宫格拼音</div>
      </div>
      <div class="dev-item">
        <div class="dev-name">REDMI Watch 4 / 5 / 6</div>
        <div class="dev-spec">432px · 大字阅读视图</div>
      </div>
      <div class="dev-item">
        <div class="dev-name">Xiaomi Watch S3 / S4 / S5</div>
        <div class="dev-spec">466px · 圆形居中适配</div>
      </div>
    </div>
  </body></html>`;
}

renderHtmlToPng(buildCoverHtml(), path.join(RAW_DIR, 'astrobox_cover.png'));
renderHtmlToPng(buildPreview1Html(), path.join(RAW_DIR, 'astrobox_preview_1.png'));
renderHtmlToPng(buildPreview2Html(), path.join(RAW_DIR, 'astrobox_preview_2.png'));
renderHtmlToPng(buildPreview3Html(), path.join(RAW_DIR, 'astrobox_preview_3.png'));
console.log('Rendered 4 raw 1200x800 PNGs into', RAW_DIR);
