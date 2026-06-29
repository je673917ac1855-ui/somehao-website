function copyText(el, text) {
  navigator.clipboard.writeText(text).then(function() {
    var orig = el.textContent;
    el.textContent = (typeof currentLang !== "undefined" && currentLang === "en") ? "Copied!" : "已复制";
    setTimeout(function() { el.textContent = orig; }, 1500);
  });
}

var allItems = [];
var allTimeline = [];
var _rawArticles = [];
var _rawShares = [];
var _rawSkills = [];
var _rawContact = [];

function pickLang(item, key) {
  if (!item) return "";
  if (typeof currentLang !== "undefined" && currentLang === "en") {
    return item[key + "_en"] || item[key] || "";
  }
  return item[key] || "";
}
document.addEventListener('DOMContentLoaded', async function() {
  try {
    var [articlesRes, portfolioRes, timelineRes, skillsRes, contactRes, sharesRes] = await Promise.all([
      fetch('content/data/articles.json'),
      fetch('content/data/portfolio.json'),
      fetch('content/data/timeline.json'),
      fetch('content/data/skills.json'),
      fetch('content/data/contact.json'),
      fetch('content/data/shares.json')
    ]);
    var articles = await articlesRes.json();
    var portfolio = await portfolioRes.json();
    allTimeline = await timelineRes.json();
    var skills = await skillsRes.json();
    var contact = await contactRes.json();
    var shares = await sharesRes.json();
    _rawArticles = articles;
    _rawSkills = skills.skills;
    _rawContact = contact.items;
    _rawShares = shares;

    allItems = [];
    shares.forEach(function(s) {
      allItems.push({
        id: s.id, title: s.title, desc: s.excerpt, type: 'article',
        tag: s.tag, period: '', date: s.date || '', readTime: s.readTime || '',
        cover: s.cover || ''
      });
    });

    renderSkills(skills.skills);
    renderProjects(articles);
    renderShare();
    renderContact(contact.items);
    setupNavScroll();
    setupScrollSpy();
    setupSmoothScroll();
    setupScrollAnimations();
  } catch(e) { console.error('Failed to load data:', e); }

  // Load saved language preference
  try {
    var savedLang = localStorage.getItem('lang');
    if (savedLang && savedLang !== 'zh') {
      currentLang = savedLang;
      var label = document.getElementById('langLabel');
      if (label) label.textContent = '中';
      document.querySelectorAll('.top-nav__links a').forEach(function(link) {
        var text = link.getAttribute('data-' + currentLang);
        if (text) link.textContent = text;
      });
      document.querySelectorAll('[data-zh][data-en]').forEach(function(el) {
        var text = el.getAttribute('data-' + currentLang);
        if (text) {
          if (text.indexOf('<') !== -1) { el.innerHTML = text; } else { el.textContent = text; }
        }
      });
      document.querySelectorAll('[data-i18n-text-zh][data-i18n-text-en]').forEach(function(el) {
        var key = 'data-i18n-text-' + currentLang;
        var text = el.getAttribute(key);
        if (text) {
          if (text.indexOf('<') !== -1 || text.indexOf('&lt;') !== -1) {
            el.innerHTML = text;
          } else {
            el.textContent = text;
          }
        }
      });
      renderSkillsFromData();
      renderProjectsFromData();
      renderShareFromData();
      renderContactFromData();
    }
  } catch(e) {}
});

function getTypeName(type) {
  var names = { article: '文章', project: '项目', image: '图片', video: '视频' };
  return names[type] || type;
}

// Nav scroll shadow
function setupNavScroll() {
  var nav = document.getElementById('topNav');
  if (!nav) return;
  window.addEventListener('scroll', function() {
    nav.classList.toggle('scrolled', window.scrollY > 20);
  });
}

// Skills
var _flipHintZh = "\u21bb \u70b9\u51fb\u7ffb\u8f6c";
var _flipHintEn = "\u21bb Click to flip";
function buildFlipCard(s, i) {
  var t = s.title || "";
  var sh = s.short || "";
  var dt = s.detail || "";
  var tg = s.tags || "";
  var au = s.audience || "";
  var hint = (typeof currentLang !== "undefined" && currentLang === "en") ? _flipHintEn : _flipHintZh;
  return '<div class="skill-card fade-in fade-in-delay-' + (i + 1) + '" onclick="this.classList.toggle(\'flipped\')">'+
    '<div class="skill-card__inner">'+
      '<div class="skill-card__front">'+
        '<div class="skill-card__front-title">'+t+'</div>'+
        '<div class="skill-card__front-desc">'+sh+'</div>'+
      '</div>'+
      '<div class="skill-card__back">'+
        '<div class="skill-card__back-title">'+t+'</div>'+
        '<div class="skill-card__back-detail">'+dt+'</div>'+
        '<div class="skill-card__back-tags">'+tg+'</div>'+
        '<div class="skill-card__back-audience">'+au+'</div>'+
        '<div class="skill-card__hint">'+hint+'</div>'+
      '</div>'+
    '</div>'+
  '</div>';
}

function renderSkills(skills) {
  var grid = document.getElementById("skillsGrid");
  if (!grid) return;
  window._skillsData = skills;
  grid.innerHTML = skills.map(function(s, i) {
    return buildFlipCard(s, i);
  }).join("");
}

// Projects — Auto-scroll Marquee
function renderProjects(articles) {
  var grid = document.getElementById('projectsGrid');
  if (!grid) return;
  // Build cards HTML (original set + duplicate for seamless loop)
  function cardHTML(a, i) {
    var periodLabel = '';
    var t = allTimeline.find(function(t) { return t.id === a.period; });
    if (t) periodLabel = t.period;
    return '<div class="pm__card" data-idx="' + i + '">' +
      '<div class="pm__num">' + String(i+1).padStart(2, '0') + '</div>' +
      '<div class="pm__tag">' + a.tag + '</div>' +
      '<h3 class="pm__title">' + a.title + '</h3>' +
      '<p class="pm__desc">' + a.excerpt + '</p>' +
      (periodLabel ? '<div class="pm__time"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>' + periodLabel + '</div>' : '') +
      '</div>';
  }
  var cards = articles.map(cardHTML).join('');
  grid.innerHTML = '<div class="pm" id="pmWrap"><div class="pm__track" id="pmTrack">' + cards + cards + '</div></div>';
  setupMarquee(articles);
}

function setupMarquee(articles) {
  var wrap = document.getElementById('pmWrap');
  var track = document.getElementById('pmTrack');
  if (!wrap || !track) return;
  var n = articles.length;
  var cardW = 320 + 28;
  var totalW = cardW * n;
  var offset = 0;
  var speed = 0.5;
  var dragging = false, startX = 0, startOffset = 0, moved = false;
  var hovered = false;
  var velocity = 0;
  var lastX = 0;

  function render() {
    track.style.transform = 'translateX(' + (-offset) + 'px)';
  }

  function tick() {
    if (!dragging) {
      if (hovered) {
        // Decelerate on hover
        velocity *= 0.94;
        if (Math.abs(velocity) < 0.05) velocity = 0;
        offset += velocity;
      } else {
        velocity = speed;
        offset += speed;
      }
      if (offset >= totalW) offset -= totalW;
      if (offset < 0) offset += totalW;
    }
    render();
    requestAnimationFrame(tick);
  }
  tick();

  // Hover pause
  wrap.addEventListener('mouseenter', function() { hovered = true; });
  wrap.addEventListener('mouseleave', function() {
    hovered = false;
    if (dragging) { dragging = false; }
  });

  // Drag
  wrap.addEventListener('mousedown', function(e) {
    e.preventDefault();
    dragging = true; moved = false; startX = e.clientX; lastX = e.clientX; startOffset = offset; velocity = 0;
    wrap.style.cursor = 'grabbing';
  });
  document.addEventListener('mousemove', function(e) {
    if (!dragging) return;
    var dx = startX - e.clientX;
    velocity = lastX - e.clientX;
    lastX = e.clientX;
    if (Math.abs(dx) > 3) moved = true;
    offset = startOffset + dx;
    while (offset < 0) offset += totalW;
    while (offset >= totalW) offset -= totalW;
    render();
  });
  document.addEventListener('mouseup', function() {
    if (dragging) { dragging = false; wrap.style.cursor = 'grab'; }
  });

  // Touch
  wrap.addEventListener('touchstart', function(e) {
    dragging = true; moved = false; startX = e.touches[0].clientX; lastX = startX; startOffset = offset; velocity = 0;
  }, { passive: true });
  wrap.addEventListener('touchmove', function(e) {
    if (!dragging) return;
    var dx = startX - e.touches[0].clientX;
    velocity = lastX - e.touches[0].clientX;
    lastX = e.touches[0].clientX;
    if (Math.abs(dx) > 3) moved = true;
    offset = startOffset + dx;
    while (offset < 0) offset += totalW;
    while (offset >= totalW) offset -= totalW;
    render();
  }, { passive: true });
  wrap.addEventListener('touchend', function() { dragging = false; });

  // Click
  wrap.addEventListener('click', function(e) {
    if (moved) return;
    var card = e.target.closest('.pm__card');
    if (card) previewArticle(articles[parseInt(card.getAttribute('data-idx'))].id);
  });
}



// Share
function renderShare() {
  var grid = document.getElementById('shareGrid');
  if (!grid) return;
  grid.innerHTML = allItems.map(function(item, i) {
    var clickAction = '';
    if (item.type === 'article') {
      clickAction = 'onclick="previewArticle(\'' + item.id + '\')"';
    }
    var periodLabel = '';
    if (item.period) {
      var t = allTimeline.find(function(t) { return t.id === item.period; });
      if (t) periodLabel = t.period;
    }
    return '<div class="share-card fade-in fade-in-delay-' + ((i%4)+1) + '" ' + clickAction + '>' +
      '<div class="share-card__body">' +
      '<div class="share-card__top"><span class="share-card__type">' + item.tag + '</span>' +
      (periodLabel ? '<span class="share-card__period">' + periodLabel + '</span>' : '') + '</div>' +
      '<h3 class="share-card__title">' + item.title + '</h3>' +
      '<p class="share-card__desc">' + (item.desc || '') + '</p>' +
      (item.date ? '<div class="share-card__meta"><span>' + formatDate(item.date) + '</span>' + (item.readTime ? '<span>' + item.readTime + '</span>' : '') + '</div>' : '') +
      '</div></div>';
  }).join('');
}

function getCoverIcon(type) {
  var icons = {
    article: '<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
    project: '<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>',
    image: '<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>',
    video: '<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>'
  };
  return icons[type] || '';
}

// Contact - use new structure with labels
function renderContact(items) {
  var track = document.getElementById('contactTrack');
  if (!track) return;
  function itemHTML(item) {
    var isWechat = item.icon === 'wechat';
    var isEmail = item.icon === 'email';
    var href = (isWechat || isEmail) ? 'javascript:void(0)' : item.url;
    var onclick = isWechat ? ' onclick="showWechatModal()"' : (isEmail ? ' onclick="showEmailModal()"' : '');
    return '<li class="logoloop__item"><a href="' + href + '"' + onclick + '>' +
      getContactIcon(item.icon) + '<span>' + item.label + '</span></a></li>';
  }
  var singleSet = items.map(itemHTML).join('');
  var copies = Math.ceil(window.innerWidth / (items.length * 180)) + 2;
  var html = '';
  for (var i = 0; i < copies; i++) {
    html += '<ul class="logoloop__list">' + singleSet + '</ul>';
  }
  track.innerHTML = html;
  // Adjust animation duration based on content width
  var seqW = track.querySelector('.logoloop__list').offsetWidth;
  var duration = seqW / 40;
  track.style.animationDuration = duration + 's';
}

function showWechatModal() {
  var modal = document.getElementById('wechatModal');
  if (modal) { modal.classList.add('open'); document.body.style.overflow = 'hidden'; }
}

function showEmailModal() {
  var modal = document.getElementById("emailModal");
  if (modal) { modal.classList.add("open"); document.body.style.overflow = "hidden"; }
}

function getContactIcon(icon) {
  var icons = {
    douyin: '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 00-.79-.05A6.34 6.34 0 003.15 15.2a6.34 6.34 0 007.04 6.3 6.34 6.34 0 005.14-6.22V9.56a8.28 8.28 0 004.8 1.52V7.63a4.83 4.83 0 01-.54-.94z"/></svg>',
    wechat: '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M8.691 2.188C3.891 2.188 0 5.476 0 9.53c0 2.212 1.17 4.203 3.002 5.55a.59.59 0 01.213.665l-.39 1.48c-.019.07-.048.141-.048.213 0 .163.13.295.29.295a.326.326 0 00.167-.054l1.903-1.114a.864.864 0 01.717-.098 10.16 10.16 0 002.837.403c.276 0 .543-.027.811-.05-.857-2.578.157-4.972 1.932-6.446 1.703-1.415 3.882-1.98 5.853-1.838-.576-3.583-4.196-6.348-8.596-6.348z"/><path d="M23.928 14.989c0-3.26-3.166-5.912-7.072-5.912-3.906 0-7.072 2.652-7.072 5.912 0 3.26 3.166 5.912 7.072 5.912.755 0 1.486-.1 2.175-.29a.684.684 0 01.566.076l1.518.888a.264.264 0 00.132.042.233.233 0 00.232-.236c0-.058-.023-.114-.039-.17l-.31-1.178a.469.469 0 01.168-.524c1.46-1.078 2.42-2.7 2.42-4.52z"/></svg>',
    github: '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg>',
    email: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>'
  };
  return icons[icon] || '';
}

var _readerPages = [];
var _readerCurrentPage = 0;
var _readerTitle = '';
var _readerTag = '';
var _readerDate = '';
var _readerReadTime = '';

// Article Preview// Article Preview
async function previewArticle(id) {
  var item = allItems.find(function(i) { return i.id === id; });
  if (!item) return;
  var overlay = document.getElementById('previewOverlay');
  var content = document.getElementById('previewContent');
  if (!overlay || !content) return;

  _readerTitle = item.title || '';
  _readerTag = item.tag || '';
  _readerDate = item.date || '';
  _readerReadTime = item.readTime || '';

  var bodyHtml = '<p>' + (item.desc || '') + '</p>';
  try {
    var res = await fetch('content/articles/' + id + '.md');
    if (res.ok) {
      var md = await res.text();
      md = md.replace(/^---[\s\S]*?---\n*/m, '');
      bodyHtml = renderMarkdown(md);
    }
  } catch(e) {}

  // Split into pages by <h2> or every ~6 paragraphs
  _readerPages = splitIntoPages(bodyHtml);
  _readerCurrentPage = 0;

  showPage(0);
  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function splitIntoPages(html) {
  // Split by <h2> tags, then break into chunks of ~5 paragraphs
  var parts = html.split(/(<h2[>][\\s\\S]*?<\/h2>)/);
  var pages = [];
  var buffer = '';
  var paraCount = 0;

  for (var i = 0; i < parts.length; i++) {
    var part = parts[i];
    if (part.match(/^<h2/)) {
      if (buffer.trim()) pages.push(buffer.trim());
      buffer = part;
      paraCount = 0;
    } else {
      var pParts = part.split(/(<p[>][\\s\\S]*?<\/p>)/);
      for (var j = 0; j < pParts.length; j++) {
        buffer += pParts[j];
        if (pParts[j].match(/^<p[>]/)) paraCount++;
        if (paraCount >= 5 && j < pParts.length - 1) {
          if (buffer.trim()) pages.push(buffer.trim());
          buffer = '';
          paraCount = 0;
        }
      }
    }
  }
  if (buffer.trim()) pages.push(buffer.trim());
    if (pages.length === 0) pages.push('<p>暂无内容</p>');
  return pages;
}

function showPage(idx) {
  var content = document.getElementById('previewContent');
  var numEl = document.getElementById('previewPageNum');
  var prevBtn = document.getElementById('previewPrev');
  var nextBtn = document.getElementById('previewNext');
  if (!content) return;

  content.classList.add('page-exit');
  setTimeout(function() {
    var page = _readerPages[idx] || '';
    var headerHtml = '';
    // Only show header on first page
    if (idx === 0) {
      headerHtml = '<div class="preview-header">' +
        '<div class="preview-tag">' + _readerTag + '</div>' +
        '<h1 class="preview-title">' + _readerTitle + '</h1>' +
        '<div class="preview-meta"><span>' + formatDate(_readerDate) + '</span>' +
        (_readerReadTime ? '<span>读时 ' + _readerReadTime + ' 分钟</span>' : '') +
        '</div></div>';
    }
    content.innerHTML = headerHtml + '<div class="preview-body">' + page + '</div>';
    content.classList.remove('page-exit');

    if (numEl) numEl.textContent = (idx + 1) + ' / ' + _readerPages.length;
    if (prevBtn) prevBtn.disabled = idx === 0;
    if (nextBtn) nextBtn.disabled = idx >= _readerPages.length - 1;
  }, 200);
}

function closePreview() {
  var overlay = document.getElementById('previewOverlay');
  if (overlay) overlay.classList.remove('open');
  document.body.style.overflow = '';
}

function nextPage() {
  if (_readerCurrentPage < _readerPages.length - 1) {
    _readerCurrentPage++;
    showPage(_readerCurrentPage);
  }
}

function prevPage() {
  if (_readerCurrentPage > 0) {
    _readerCurrentPage--;
    showPage(_readerCurrentPage);
  }
}

function renderMarkdown(md) {
  if (typeof marked !== 'undefined') {
    marked.setOptions({ gfm: true, breaks: true,
      highlight: function(code, lang) {
        if (typeof hljs !== 'undefined' && lang && hljs.getLanguage(lang)) {
          return hljs.highlight(code, { language: lang }).value;
        }
        return code;
      }
    });
    return marked.parse(md);
  }
  return md.replace(/\n/g, '<br>');
}

function playVideo(url) {
  var modal = document.getElementById('videoModal');
  var container = document.getElementById('videoContainer');
  if (!modal || !container) return;
  container.innerHTML = '<iframe src="' + url + '" style="width:100%;height:100%;border:none;border-radius:8px" allowfullscreen></iframe>';
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeVideoModal() {
  var modal = document.getElementById('videoModal');
  var container = document.getElementById('videoContainer');
  if (modal) modal.classList.remove('open');
  if (container) container.innerHTML = '';
  document.body.style.overflow = '';
}

function openLightbox(src) {
  var lb = document.getElementById('lightbox');
  var img = document.getElementById('lightboxImg');
  if (!lb || !img) return;
  img.src = src;
  lb.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeLightbox() {
  var lb = document.getElementById('lightbox');
  if (lb) lb.classList.remove('open');
  document.body.style.overflow = '';
}

// Scroll Spy with sliding indicator
function setupScrollSpy() {
  var sections = document.querySelectorAll('.section');
  var navLinks = document.querySelectorAll('.top-nav__links a');
  var indicator = document.getElementById('navIndicator');
  if (!sections.length || !navLinks.length) return;

  function moveIndicator(link) {
    if (!indicator || !link) return;
    var linksContainer = document.getElementById('topNavLinks');
    var containerRect = linksContainer.getBoundingClientRect();
    var linkRect = link.getBoundingClientRect();
    indicator.style.left = (linkRect.left - containerRect.left) + 'px';
    indicator.style.width = linkRect.width + 'px';
  }

  function setActive(id) {
    navLinks.forEach(function(link) {
      var isActive = link.getAttribute('data-section') === id;
      link.classList.toggle('active', isActive);
      if (isActive) moveIndicator(link);
    });
  }

  var observer = new IntersectionObserver(function(entries) {
    // Find the most visible section
    var best = null, bestRatio = 0;
    entries.forEach(function(entry) {
      if (entry.isIntersecting && entry.intersectionRatio > bestRatio) {
        best = entry.target;
        bestRatio = entry.intersectionRatio;
      }
    });
    if (best) setActive(best.id);
  }, { threshold: [0.2, 0.5], rootMargin: '-80px 0px -40% 0px' });

  sections.forEach(function(s) { observer.observe(s); });

  // Position indicator on first active link
  requestAnimationFrame(function() {
    var firstActive = document.querySelector('.top-nav__links a.active');
    if (firstActive) moveIndicator(firstActive);
  });

  // Reposition on resize
  window.addEventListener('resize', function() {
    var active = document.querySelector('.top-nav__links a.active');
    if (active) moveIndicator(active);
  });
}

// Smooth scroll
function setupSmoothScroll() {
  document.querySelectorAll('.top-nav__links a').forEach(function(link) {
    link.addEventListener('click', function(e) {
      e.preventDefault();
      var target = document.querySelector(link.getAttribute('href'));
      if (target) {
        var offset = 120;
        var top = target.getBoundingClientRect().top + window.pageYOffset - offset;
        window.scrollTo({ top: top, behavior: 'smooth' });
      }
    });
  });
}

// Scroll animations
function setupScrollAnimations() {
  var elements = document.querySelectorAll('.fade-in');
  if (!elements.length) return;
  var observer = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
  elements.forEach(function(el) { observer.observe(el); });
}

// Utilities
function formatDate(dateStr) {
  if (!dateStr) return '';
  var d = new Date(dateStr);
  return d.getFullYear() + '.' + String(d.getMonth()+1).padStart(2,'0') + '.' + String(d.getDate()).padStart(2,'0');
}

// Keyboard shortcuts
document.addEventListener('keydown', function(e) {
  if (e.key === 'Escape') {
    closePreview();
    closeLightbox();
    closeVideoModal();
    document.getElementById('wechatModal').classList.remove('open');
    document.body.style.overflow = '';
  }
});
// ========== Language Toggle ==========
var currentLang = 'zh';

function toggleLang() {
  currentLang = currentLang === 'zh' ? 'en' : 'zh';
  var label = document.getElementById('langLabel');
  if (label) label.textContent = currentLang === 'zh' ? 'EN' : '中';
  // Update nav links
  document.querySelectorAll('.top-nav__links a').forEach(function(link) {
    var text = link.getAttribute('data-' + currentLang);
    if (text) link.textContent = text;
  });

  // Update all elements with data-zh/data-en
  document.querySelectorAll('[data-zh][data-en]').forEach(function(el) {
    var text = el.getAttribute('data-' + currentLang);
    if (text) {
      if (text.indexOf('<') !== -1) {
        el.innerHTML = text;
      } else {
        el.textContent = text;
      }
    }
  });
  // Update data-i18n-text elements (hero, bio, buttons, modals)
  document.querySelectorAll('[data-i18n-text-zh][data-i18n-text-en]').forEach(function(el) {
    var key = 'data-i18n-text-' + currentLang;
    var text = el.getAttribute(key);
    if (text) {
      if (text.indexOf('<') !== -1 || text.indexOf('&lt;') !== -1) {
        el.innerHTML = text;
      } else {
        el.textContent = text;
      }
    }
  });
  // Update skills from data
  renderSkillsFromData();
  // Update projects from data
  renderProjectsFromData();
  // Update share cards from data
  renderShareFromData();
  // Update contact labels
  renderContactFromData();
  // Save preference
  try { localStorage.setItem('lang', currentLang); } catch(e) {}
}

// Re-render skills with current language
function renderSkillsFromData() {
  var grid = document.getElementById("skillsGrid");
  if (!grid || !_rawSkills.length) return;
  var skills = _rawSkills.map(function(s) {
    return {
      title: pickLang(s, 'title'),
      short: pickLang(s, 'short'),
      detail: pickLang(s, 'detail'),
      tags: pickLang(s, 'tags'),
      audience: pickLang(s, 'audience'),
      icon: s.icon
    };
  });
  grid.innerHTML = skills.map(function(s, i) {
    return buildFlipCard(s, i);
  }).join("");
}

function renderProjectsFromData() {
  if (!_rawArticles.length) return;
  var articles = _rawArticles.map(function(a) {
    return {
      id: a.id,
      title: pickLang(a, 'title'),
      excerpt: pickLang(a, 'excerpt'),
      tag: pickLang(a, 'tag'),
      period: a.period || '',
      date: a.date || '',
      readTime: pickLang(a, 'readTime'),
      cover: a.cover || ''
    };
  });
  renderProjects(articles);
}

function renderShareFromData() {
  if (!_rawShares.length) return;
  allItems = [];
  _rawShares.forEach(function(s) {
    allItems.push({
      id: s.id,
      title: pickLang(s, 'title'),
      desc: pickLang(s, 'excerpt'),
      type: 'article',
      tag: pickLang(s, 'tag'),
      period: '',
      date: s.date || '',
      readTime: pickLang(s, 'readTime'),
      cover: s.cover || ''
    });
  });
  renderShare();
}
function renderContactFromData() {
  if (!_rawContact.length) return;
  var items = _rawContact.map(function(c) {
    return {
      label: pickLang(c, 'label'),
      icon: c.icon,
      url: c.url,
      value: c.value
    };
  });
  renderContact(items);
}

// Avatar lightbox
function openAvatarLightbox() {
  var lb = document.getElementById('avatarLightbox');
  if (lb) { lb.classList.add('open'); document.body.style.overflow = 'hidden'; }
}

function closeAvatarLightbox() {
  var lb = document.getElementById('avatarLightbox');
  if (lb) { lb.classList.remove('open'); document.body.style.overflow = ''; }
}




// ========== DotField Background ==========
(function() {
  var canvas = document.getElementById('dotFieldCanvas');
  if (!canvas) return;
  var ctx = canvas.getContext('2d', { alpha: true });
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var TWO_PI = Math.PI * 2;

  var dotRadius = 1.5;
  var dotSpacing = 18;
  var cursorRadius = 250;
  var bulgeStrength = 21;
  var glowRadius = 160;
  var gradientFrom = 'rgba(0, 0, 0, 0)';
  var gradientTo = 'rgba(0, 0, 0, 0)';
  var glowColor = 'rgba(0, 0, 0, 0)';

  var dots = [];
  var mouse = { x: -9999, y: -9999, prevX: -9999, prevY: -9999, speed: 0 };
  var engagement = 0;
  var w = 0, h = 0, offsetX = 0, offsetY = 0;
  var raf;

  function buildDots() {
    var step = dotRadius + dotSpacing;
    var cols = Math.floor(w / step);
    var rows = Math.floor(h / step);
    var padX = (w % step) / 2;
    var padY = (h % step) / 2;
    dots = [];
    for (var row = 0; row < rows; row++) {
      for (var col = 0; col < cols; col++) {
        var ax = padX + col * step + step / 2;
        var ay = padY + row * step + step / 2;
        dots.push({ ax: ax, ay: ay, sx: ax, sy: ay });
      }
    }
  }

  function doResize() {
    var rect = canvas.parentElement.getBoundingClientRect();
    w = rect.width;
    h = rect.height;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    offsetX = rect.left + window.scrollX;
    offsetY = rect.top + window.scrollY;
    buildDots();
  }

  function onMouseMove(e) {
    mouse.x = e.pageX - offsetX;
    mouse.y = e.pageY - offsetY;
  }

  function updateSpeed() {
    var dx = mouse.prevX - mouse.x;
    var dy = mouse.prevY - mouse.y;
    var dist = Math.sqrt(dx * dx + dy * dy);
    mouse.speed += (dist - mouse.speed) * 0.5;
    if (mouse.speed < 0.001) mouse.speed = 0;
    mouse.prevX = mouse.x;
    mouse.prevY = mouse.y;
  }

  var speedInterval = setInterval(updateSpeed, 20);

  function tick() {
    var len = dots.length;
    var targetEngagement = Math.min(mouse.speed / 5, 1);
    engagement += (targetEngagement - engagement) * 0.06;
    if (engagement < 0.001) engagement = 0;

    ctx.clearRect(0, 0, w, h);

    var grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, gradientFrom);
    grad.addColorStop(1, gradientTo);
    ctx.fillStyle = grad;

    var crSq = cursorRadius * cursorRadius;
    var rad = dotRadius / 2;

    ctx.beginPath();
    for (var i = 0; i < len; i++) {
      var d = dots[i];
      var dx = mouse.x - d.ax;
      var dy = mouse.y - d.ay;
      var distSq = dx * dx + dy * dy;

      if (distSq < crSq && engagement > 0.01) {
        var dist = Math.sqrt(distSq);
        var t = 1 - dist / cursorRadius;
        var push = t * t * bulgeStrength * engagement;
        var angle = Math.atan2(dy, dx);
        d.sx += (d.ax - Math.cos(angle) * push - d.sx) * 0.15;
        d.sy += (d.ay - Math.sin(angle) * push - d.sy) * 0.15;
      } else {
        d.sx += (d.ax - d.sx) * 0.1;
        d.sy += (d.ay - d.sy) * 0.1;
      }

      ctx.moveTo(d.sx + rad, d.sy);
      ctx.arc(d.sx, d.sy, rad, 0, TWO_PI);
    }
    ctx.fill();

    // Glow effect
    if (engagement > 0.01) {
      var glowGrad = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, glowRadius);
      glowGrad.addColorStop(0, glowColor);
      glowGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = glowGrad;
      ctx.globalAlpha = engagement * 0.6;
      ctx.fillRect(mouse.x - glowRadius, mouse.y - glowRadius, glowRadius * 2, glowRadius * 2);
      ctx.globalAlpha = 1;
    }

    raf = requestAnimationFrame(tick);
  }

  // Init on next frame so layout is ready
  requestAnimationFrame(function() {
    doResize();
    window.addEventListener('resize', function() { clearTimeout(window._dotFieldResize); window._dotFieldResize = setTimeout(doResize, 100); });
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    raf = requestAnimationFrame(tick);
  });
})();



















// ========== 3D Tilt on Hero Title ==========
(function() {
  var nameEl = document.querySelector('.intro__name');
  var section = document.getElementById('intro');
  if (!nameEl || !section) return;

  section.addEventListener('mousemove', function(e) {
    var rect = nameEl.getBoundingClientRect();
    var centerX = rect.left + rect.width / 2;
    var centerY = rect.top + rect.height / 2;
    var maxTilt = 15; // max degrees

    var dx = (e.clientX - centerX) / (rect.width / 2);
    var dy = (e.clientY - centerY) / (rect.height / 2);

    dx = Math.max(-1, Math.min(1, dx));
    dy = Math.max(-1, Math.min(1, dy));

    var rotateY = dx * maxTilt;
    var rotateX = -dy * maxTilt;

    nameEl.style.transform = 'rotateX(' + rotateX + 'deg) rotateY(' + rotateY + 'deg)';
  });

  section.addEventListener('mouseleave', function() {
    nameEl.style.transform = 'rotateX(0deg) rotateY(0deg)';
  });
})();



// ========== Bio Section Scroll Animations ==========
(function() {
  var bioSection = document.getElementById('introBio');
  if (!bioSection) return;
  var animElements = bioSection.querySelectorAll('.anim-slide-up, .anim-reveal');
  if (!animElements.length) return;

  // Pause all animations initially
  animElements.forEach(function(el) { el.style.animationPlayState = 'paused'; });

  function playAnimations() {
    animElements.forEach(function(el) { el.style.animationPlayState = 'running'; });
  }

  // Check if already visible (e.g. page refreshed mid-scroll)
  var rect = bioSection.getBoundingClientRect();
  if (rect.top < window.innerHeight && rect.bottom > 0) {
    playAnimations();
    return;
  }

  var observer = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (entry.isIntersecting) {
        playAnimations();
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.05, rootMargin: '0px 0px -10% 0px' });
  observer.observe(bioSection);
})();

// ========== Intro Bio Typewriter ==========
(function() {
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var section = document.getElementById('introBio');
  if (!section) return;

  var typeEl = section.querySelector('.intro-typewriter-text');
  var secondaryEl = section.querySelector('.intro-secondary');
  var actionsEl = section.querySelector('.intro-actions');
  if (!typeEl) return;

  // Store the full text (strip existing children)
  var fullText = "我对 AI、内容创作和数字化工具保持长期好奇，正在通过 AI Agent、业务自动化、视频内容和个人项目，把想法一步步变成文字、作品、工具和真实经历。";

  // Reduced motion: show everything immediately
  if (reducedMotion) {
    typeEl.textContent = fullText;
    typeEl.classList.add('is-complete');
    if (secondaryEl) secondaryEl.classList.add('is-visible');
    if (actionsEl) actionsEl.classList.add('is-visible');
    return;
  }

  // Initial state: empty typewriter, hidden secondary/actions
  typeEl.textContent = '';
  // Override progress-driven opacity
  typeEl.style.opacity = '1';
  typeEl.style.transform = 'none';
  typeEl.style.filter = 'none';
  if (secondaryEl) {
    secondaryEl.style.opacity = '0';
    secondaryEl.style.transform = 'translateY(14px)';
    secondaryEl.style.filter = 'blur(4px)';
  }
  if (actionsEl) {
    actionsEl.style.opacity = '0';
    actionsEl.style.transform = 'translateY(14px)';
    actionsEl.style.filter = 'blur(4px)';
  }

  var started = false;
  var charIndex = 0;
  var baseDelay = 48;
  var punctuationPause = 150;

  function typeNext() {
    if (charIndex >= fullText.length) {
      typeEl.classList.add('is-complete');
      // Show secondary after a short pause
      setTimeout(function() {
        if (secondaryEl) secondaryEl.classList.add('is-visible');
        // Show actions after secondary
        setTimeout(function() {
          if (actionsEl) actionsEl.classList.add('is-visible');
        }, 180);
      }, 200);
      return;
    }
    var ch = fullText[charIndex];
    typeEl.textContent += ch;
    charIndex++;

    // Punctuation pause
    var delay = baseDelay;
    if (ch === '\u3002' || ch === '\uff0c' || ch === '\uff0c' || ch === '\u3001') {
      delay = baseDelay + punctuationPause;
    }

    setTimeout(typeNext, delay);
  }

  var observer = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (entry.isIntersecting && !started) {
        started = true;
        observer.unobserve(entry.target);
        // Small delay so the section is comfortably in view
        setTimeout(typeNext, 280);
      }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -5% 0px' });

  observer.observe(section);
})();

// ========== Skill Card Mouse Follow (hero-title style) ==========
(function() {
  var grid = document.querySelector('.skills-grid');
  if (!grid) return;
  var cards = grid.querySelectorAll('.skill-card');

  grid.addEventListener('mousemove', function(e) {
    cards.forEach(function(card) {
      if (card.classList.contains('flipped')) return;
      var rect = card.getBoundingClientRect();
      var centerX = rect.left + rect.width / 2;
      var dx = (e.clientX - centerX) / (rect.width / 2);
      dx = Math.max(-1, Math.min(1, dx));
      var angle = dx * 12;
      card.style.transform = 'rotateY(' + angle + 'deg)';
    });
  });

  grid.addEventListener('mouseleave', function() {
    cards.forEach(function(card) {
      card.style.transform = '';
    });
  });
})();

// ========== Scroll Reveal (IntersectionObserver) ==========
(function() {
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Target selectors for reveal
// Per-section reveal groups: line — heading — content (staggered)
  var sectionGroups = [
// #introBio removed — now driven by --home-progress in CSS
    { section: '#skills', line: '.section--skills .section__divider', heading: '.section--skills .section__heading', content: ['.skill-card'], perElementDelays: [200, 290, 380, 470], revealDir: 'scale' },
    { section: '#projects', line: '.section--projects .section__divider', heading: '.section--projects .section__heading', content: ['.project-card', '.pm__card'] },
    { section: '#share', line: '.section--share .section__divider', heading: '.section--share .section__heading', content: ['.share-card'] }
  ];

  var selectors = [];

  sectionGroups.forEach(function(g) {
    // Line: delay 0ms
    if (g.line) selectors.push({ sel: g.line, dir: 'fade', delay: 0 });
    // Heading: delay 120ms after line
    if (g.heading) selectors.push({ sel: g.heading, dir: 'fade', delay: 120 });
    // Content: delay 280ms after line, then stagger within group
    if (g.content) {
      g.content.forEach(function(sel, ci) {
        var d = (g.contentDelays && g.contentDelays[ci] !== undefined) ? g.contentDelays[ci] : 280;
        var useStagger = !(g.contentDelays);
        selectors.push({ sel: sel, dir: g.revealDir || '', delay: d, stagger: useStagger });
      });
    }
  });

  var allReveals = [];

  selectors.forEach(function(config) {
    var els = document.querySelectorAll(config.sel);
    els.forEach(function(el, i) {
      el.classList.add('reveal');
      if (config.dir) el.setAttribute('data-reveal', config.dir);
      var delay = 0;
      if (config.perElementDelays && config.perElementDelays[i] !== undefined) {
        // Per-element delays (e.g. skill cards)
        delay = config.perElementDelays[i];
      } else if (config.stagger) {
        delay = (config.delay || 0) + i * 90;
      } else if (config.delay > 0) {
        delay = config.delay;
      }
      if (delay > 0) el.style.setProperty('--reveal-delay', delay + 'ms');
      allReveals.push(el);
    });
  });

  if (reducedMotion || allReveals.length === 0) {
    allReveals.forEach(function(el) { el.classList.add('is-visible'); });
    return;
  }

  var observer = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -10% 0px' });

  allReveals.forEach(function(el) { observer.observe(el); });
})();
// ========== Hero Scroll Transition ==========
(function() {
  var scene = document.getElementById("homeScene");
  if (!scene) return;

  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion) {
    document.documentElement.style.setProperty("--home-progress", "1");
    return;
  }

  var progressBar = document.createElement("div");
  progressBar.className = "scroll-progress";
  document.body.appendChild(progressBar);

  var ticking = false;
  var root = document.documentElement;

  function update() {
    var rect = scene.getBoundingClientRect();
    var total = scene.offsetHeight - window.innerHeight;
    var progress = Math.max(0, Math.min(1, -rect.top / total));
    root.style.setProperty("--home-progress", progress.toFixed(3));
    progressBar.style.transform = "scaleX(" + progress + ")";
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function() {
      ticking = false;
      update();
    });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  update();
})();

// ========== Falling Leaves ==========
(function() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (window.matchMedia('(max-width: 768px)').matches) return;

  var ambient = document.querySelector('.ambient-layer');
  if (!ambient) return;

  var MAX_LEAVES = 4;
  var activeLeaves = 0;

  function spawnLeaf() {
    if (activeLeaves >= MAX_LEAVES) return;

    var leaf = document.createElement('div');
    leaf.className = 'falling-leaf';

    // Spawn from right side (70%-90% from left), top area (5%-25% from top)
    var startX = 70 + Math.random() * 20;
    var startY = 5 + Math.random() * 20;
    leaf.style.left = startX + '%';
    leaf.style.top = startY + '%';

    // Randomize animation parameters via CSS custom properties
    var dur = 8 + Math.random() * 6; // 8-14s fall duration
    var dx = -(20 + Math.random() * 60); // drift left 20-80px
    var dy = 200 + Math.random() * 200; // fall 200-400px
    var startRot = Math.random() * 360;
    var endRot = startRot + 120 + Math.random() * 240;

    leaf.style.setProperty('--leaf-dur', dur + 's');
    leaf.style.setProperty('--leaf-dx', dx + 'px');
    leaf.style.setProperty('--leaf-dy', dy + 'px');
    leaf.style.setProperty('--leaf-rot', startRot + 'deg');
    leaf.style.setProperty('--leaf-end-rot', endRot + 'deg');

    // Slight size variation
    var size = 6 + Math.random() * 5;
    leaf.style.width = size + 'px';
    leaf.style.height = (size * 1.2) + 'px';

    // Slight color variation (tea-brown range)
    var r = 145 + Math.floor(Math.random() * 30);
    var g = 125 + Math.floor(Math.random() * 25);
    var b = 85 + Math.floor(Math.random() * 20);

    leaf.style.setProperty('--leaf-color', 'rgb(' + r + ',' + g + ',' + b + ')');

    activeLeaves++;
    ambient.appendChild(leaf);

    // Trigger animation on next frame
    requestAnimationFrame(function() {
      leaf.classList.add('falling-leaf--drift');
    });

    leaf.addEventListener('animationend', function() {
      if (leaf.parentNode) leaf.parentNode.removeChild(leaf);
      activeLeaves--;
    });

    // Safety cleanup if animationend doesn't fire
    setTimeout(function() {
      if (leaf.parentNode) leaf.parentNode.removeChild(leaf);
      if (activeLeaves > 0) activeLeaves--;
    }, (dur + 2) * 1000);
  }

  // Spawn 2-5 leaves per minute = one every 12-30s
  function scheduleNext() {
    var delay = 12000 + Math.random() * 18000;
    setTimeout(function() {
      spawnLeaf();
      scheduleNext();
    }, delay);
  }

  // Start after a short delay so page loads first
  setTimeout(function() {
    spawnLeaf();
    scheduleNext();
  }, 3000);
})();
