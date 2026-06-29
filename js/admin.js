// ========== Admin Panel ==========
var ADMIN_PASSWORD_HASH = '5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8'; // SHA256 of "admin123"
var isAdminMode = false;
var adminData = { skills: [], articles: [], portfolio: [], contact: [], profile: {} };

// Init admin
document.addEventListener('DOMContentLoaded', function() {
  loadAdminData();
  injectAdminUI();
});

function loadAdminData() {
  try {
    var saved = localStorage.getItem('somehao_admin_data');
    if (saved) adminData = JSON.parse(saved);
  } catch(e) {}
}

function saveAdminData() {
  try {
    localStorage.setItem('somehao_admin_data', JSON.stringify(adminData));
  } catch(e) {}
}

// Inject gear button, password modal, toolbar, article editor
function injectAdminUI() {
  // Gear button
  var gear = document.createElement('button');
  gear.className = 'admin-gear';
  gear.id = 'adminGear';
  gear.title = '管理后台';
  gear.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';
  gear.onclick = function() { showPasswordModal(); };
  document.body.appendChild(gear);

  // Password modal
  var modal = document.createElement('div');
  modal.className = 'admin-modal';
  modal.id = 'passwordModal';
  modal.innerHTML = '<div class="admin-modal__box">' +
    '<div class="admin-modal__title">管理后台</div>' +
    '<div class="admin-modal__desc">请输入编辑密码</div>' +
    '<input type="password" class="admin-modal__input" id="passwordInput" placeholder="输入密码" onkeydown="if(event.key===\'Enter\')verifyPassword()">' +
    '<div class="admin-modal__error" id="passwordError"></div>' +
    '<button class="admin-modal__btn" onclick="verifyPassword()">确认</button>' +
    '</div>';
  modal.onclick = function(e) { if (e.target === modal) closeModal('passwordModal'); };
  document.body.appendChild(modal);

  // Edit toolbar
  var toolbar = document.createElement('div');
  toolbar.className = 'admin-toolbar';
  toolbar.id = 'adminToolbar';
  toolbar.innerHTML = '<span class="admin-toolbar__status">编辑模式</span>' +
    '<button class="admin-toolbar__btn admin-toolbar__btn--add" onclick="showArticleEditor()">+ 添加文章</button>' +
    '<button class="admin-toolbar__btn admin-toolbar__btn--save" onclick="saveAll()">保存</button>' +
    '<button class="admin-toolbar__btn admin-toolbar__btn--export" onclick="exportFiles()">导出文件</button>' +
    '<button class="admin-toolbar__btn admin-toolbar__btn--exit" onclick="exitEditMode()">退出编辑</button>';
  document.body.appendChild(toolbar);

  // Article editor
  var editor = document.createElement('div');
  editor.className = 'article-editor';
  editor.id = 'articleEditor';
  editor.innerHTML = '<div class="article-editor__box">' +
    '<div class="article-editor__header">' +
    '<span class="article-editor__title">添加/编辑文章</span>' +
    '<button class="article-editor__close" onclick="closeModal(\'articleEditor\')">&times;</button>' +
    '</div>' +
    '<div class="article-editor__body">' +
    '<div class="article-editor__field"><label class="article-editor__label">标题</label><input class="article-editor__input" id="editorTitle" placeholder="文章标题"></div>' +
    '<div class="article-editor__field"><label class="article-editor__label">标签</label><input class="article-editor__input" id="editorTag" placeholder="如：思考、技术、经历"></div>' +
    '<div class="article-editor__field"><label class="article-editor__label">时期</label><select class="article-editor__select" id="editorPeriod"><option value="recent">现阶段</option><option value="growth">成长期</option><option value="early">起步阶段</option></select></div>' +
    '<div class="article-editor__field"><label class="article-editor__label">日期</label><input class="article-editor__input" id="editorDate" type="date"></div>' +
    '<div class="article-editor__field"><label class="article-editor__label">摘要</label><input class="article-editor__input" id="editorExcerpt" placeholder="文章摘要"></div>' +
    '<div class="article-editor__field"><label class="article-editor__label">正文 (Markdown)</label><textarea class="article-editor__textarea" id="editorContent" placeholder="在这里写文章内容，支持 Markdown 语法..."></textarea></div>' +
    '</div>' +
    '<div class="article-editor__footer">' +
    '<button class="btn btn--outline" onclick="closeModal(\'articleEditor\')">取消</button>' +
    '<button class="btn btn--primary" onclick="saveArticle()">保存文章</button>' +
    '</div></div>';
  editor.onclick = function(e) { if (e.target === editor) closeModal('articleEditor'); };
  document.body.appendChild(editor);
}

// Password verification
function showPasswordModal() {
  if (isAdminMode) { exitEditMode(); return; }
  document.getElementById('passwordModal').classList.add('open');
  document.getElementById('passwordInput').value = '';
  document.getElementById('passwordError').textContent = '';
  setTimeout(function() { document.getElementById('passwordInput').focus(); }, 100);
}

function verifyPassword() {
  var input = document.getElementById('passwordInput').value;
  var hash = sha256(input);
  if (hash === ADMIN_PASSWORD_HASH) {
    closeModal('passwordModal');
    enterEditMode();
  } else {
    document.getElementById('passwordError').textContent = '密码错误，请重试';
    document.getElementById('passwordInput').value = '';
    document.getElementById('passwordInput').focus();
  }
}

function enterEditMode() {
  isAdminMode = true;
  document.body.classList.add('editing-mode');
  document.getElementById('adminToolbar').classList.add('open');
  document.getElementById('adminGear').classList.add('editing');
  document.getElementById('adminGear').title = '退出编辑';
  makeElementsEditable();
  showAdminStatus('编辑模式已开启 — 点击文字即可修改');
}

function exitEditMode() {
  isAdminMode = false;
  document.body.classList.remove('editing-mode');
  document.getElementById('adminToolbar').classList.remove('open');
  document.getElementById('adminGear').classList.remove('editing');
  document.getElementById('adminGear').title = '管理后台';
  removeEditable();
  showAdminStatus('');
}

// Make elements editable
function makeElementsEditable() {
  // Section headings
  document.querySelectorAll('.section__heading, .section__subheading').forEach(function(el) {
    el.setAttribute('contenteditable', 'true');
    el.setAttribute('data-field', el.className);
  });
  // Intro text
  document.querySelectorAll('.intro__tagline, .intro__bio, .intro__detail').forEach(function(el) {
    el.setAttribute('contenteditable', 'true');
  });
}

function removeEditable() {
  document.querySelectorAll('[contenteditable]').forEach(function(el) {
    el.removeAttribute('contenteditable');
  });
}

// Save all editable content
function saveAll() {
  // Save editable text
  document.querySelectorAll('.section__heading, .section__subheading, .intro__tagline, .intro__bio, .intro__detail').forEach(function(el) {
    var key = el.getAttribute('data-field') || el.className;
    adminData['text_' + key] = el.textContent;
  });
  saveAdminData();
  showAdminStatus('已保存到本地');
  setTimeout(function() { showAdminStatus('编辑模式'); }, 2000);
}

// Export files as downloads
function exportFiles() {
  // Export skills.json
  downloadFile('skills.json', JSON.stringify({ skills: adminData.skills.length ? adminData.skills : getSkillsFromPage() }, null, 2));
  // Export articles.json
  downloadFile('articles.json', JSON.stringify(adminData.articles.length ? adminData.articles : getArticlesFromPage(), null, 2));
  // Export contact.json
  downloadFile('contact.json', JSON.stringify({ items: adminData.contact.length ? adminData.contact : getContactFromPage() }, null, 2));
  showAdminStatus('文件已导出，请将文件放到 content/data/ 目录');
}

function downloadFile(filename, content) {
  var blob = new Blob([content], { type: 'application/json' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Get data from current page
function getSkillsFromPage() {
  var skills = [];
  document.querySelectorAll('.skill-card').forEach(function(card) {
    skills.push({
      name: card.querySelector('.skill-card__name').textContent,
      desc: card.querySelector('.skill-card__desc').textContent,
      icon: ['edit','brain','share','learn'][skills.length % 4]
    });
  });
  return skills;
}

function getArticlesFromPage() {
  return adminData.articles.length ? adminData.articles : [];
}

function getContactFromPage() {
  return adminData.contact.length ? adminData.contact : [];
}

// Article editor
function showArticleEditor(articleId) {
  document.getElementById('articleEditor').classList.add('open');
  if (articleId) {
    var item = allItems.find(function(i) { return i.id === articleId; });
    if (item) {
      document.getElementById('editorTitle').value = item.title;
      document.getElementById('editorTag').value = item.tag;
      document.getElementById('editorPeriod').value = item.period || 'recent';
      document.getElementById('editorDate').value = item.date || '';
      document.getElementById('editorExcerpt').value = item.desc || '';
    }
  } else {
    document.getElementById('editorTitle').value = '';
    document.getElementById('editorTag').value = '';
    document.getElementById('editorPeriod').value = 'recent';
    document.getElementById('editorDate').value = new Date().toISOString().split('T')[0];
    document.getElementById('editorExcerpt').value = '';
    document.getElementById('editorContent').value = '';
  }
}

function saveArticle() {
  var title = document.getElementById('editorTitle').value.trim();
  var tag = document.getElementById('editorTag').value.trim();
  var period = document.getElementById('editorPeriod').value;
  var date = document.getElementById('editorDate').value;
  var excerpt = document.getElementById('editorExcerpt').value.trim();
  var content = document.getElementById('editorContent').value;

  if (!title) { alert('请输入标题'); return; }

  var id = 'article-' + Date.now();
  var article = { id: id, title: title, excerpt: excerpt, tag: tag || '未分类', period: period, date: date, readTime: Math.max(1, Math.ceil(content.length / 500)) + ' 分钟', cover: '' };

  if (!adminData.articles) adminData.articles = [];
  adminData.articles.push(article);
  saveAdminData();

  // Also save markdown content
  var mdContent = '---\ntitle: "' + title + '"\ntag: "' + (tag || '未分类') + '"\nperiod: "' + period + '"\ndate: "' + date + '"\n---\n\n' + content;
  try { localStorage.setItem('somehao_article_' + id, mdContent); } catch(e) {}

  closeModal('articleEditor');
  showAdminStatus('文章已保存: ' + title);
  // Re-render share section
  if (typeof renderShare === 'function') renderShare();
}

// Utilities
function closeModal(id) {
  var el = document.getElementById(id);
  if (el) el.classList.remove('open');
}

function showAdminStatus(msg) {
  var el = document.querySelector('.admin-toolbar__status');
  if (el) el.textContent = msg || '编辑模式';
}

// Simple SHA256 (for password check)
function sha256(str) {
  var buffer = new TextEncoder().encode(str);
  return crypto.subtle.digest('SHA-256', buffer).then(function(hash) {
    return Array.from(new Uint8Array(hash)).map(function(b) { return b.toString(16).padStart(2, '0'); }).join('');
  });
}

// Override verifyPassword to be async
var _origVerify = verifyPassword;
verifyPassword = async function() {
  var input = document.getElementById('passwordInput').value;
  var hash = await sha256(input);
  if (hash === ADMIN_PASSWORD_HASH) {
    closeModal('passwordModal');
    enterEditMode();
  } else {
    document.getElementById('passwordError').textContent = '密码错误，请重试';
    document.getElementById('passwordInput').value = '';
    document.getElementById('passwordInput').focus();
  }
};