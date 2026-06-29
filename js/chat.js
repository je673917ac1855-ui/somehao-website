// AI Chat Widget
(function() {
  var currentRole = 'ai';
  var isOpen = false;

  document.addEventListener('DOMContentLoaded', function() {
    var fab = document.getElementById('chatFab');
    var panel = document.getElementById('chatPanel');
    var closeBtn = document.getElementById('chatCloseBtn');
    var input = document.getElementById('chatInput');
    var sendBtn = document.getElementById('chatSendBtn');
    var body = document.getElementById('chatMessages');
    var badge = document.getElementById('chatBadge');
    if (!fab || !panel) return;

    fab.addEventListener('click', function() { toggleChat(); });
    closeBtn.addEventListener('click', function() { toggleChat(); });

    function toggleChat() {
      isOpen = !isOpen;
      panel.classList.toggle('is-open', isOpen);
      fab.classList.toggle('is-open', isOpen);
      badge.style.display = 'none';
      if (isOpen) { setTimeout(function() { input.focus(); }, 300); }
    }

    // Mode switch
    var modeBtns = panel.querySelectorAll('.chat-mode-btn');
    modeBtns.forEach(function(btn) {
      btn.addEventListener('click', function() {
        modeBtns.forEach(function(b) { b.classList.remove('active'); });
        btn.classList.add('active');
        currentRole = btn.getAttribute('data-role');
        var s = panel.querySelector('.chat-panel__status');
        if (s) { s.innerHTML = '<span class="chat-panel__status-dot"></span>' + (currentRole === 'xiaoice' ? 'Xiaoice mode' : 'Online'); }
      });
    });

    // Quick action buttons
    panel.querySelectorAll('.chat-quick-btn').forEach(function(btn) {
      btn.addEventListener('click', function() {
        var msg = btn.getAttribute('data-msg');
        if (msg) sendMessage(msg);
      });
    });

    // Input handling
    input.addEventListener('keydown', function(e) {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
    });
    input.addEventListener('input', function() {
      input.style.height = 'auto';
      input.style.height = Math.min(input.scrollHeight, 80) + 'px';
      sendBtn.disabled = input.value.trim().length === 0;
    });
    sendBtn.addEventListener('click', function() { handleSend(); });

    function handleSend() {
      var text = input.value.trim();
      if (!text) return;
      sendMessage(text);
      input.value = '';
      input.style.height = 'auto';
      sendBtn.disabled = true;
    }

    function sendMessage(text) {
      var welcome = document.getElementById('chatWelcome');
      if (welcome) welcome.style.display = 'none';
      appendMessage('user', text);
      var thinking = showThinking();
      var delay = 800 + Math.random() * 1200;
      setTimeout(function() {
        thinking.remove();
        appendMessage('ai', getResponse(text, currentRole));
      }, delay);
    }

    function appendMessage(role, text) {
      var div = document.createElement('div');
      div.className = 'chat-msg chat-msg--' + role;
      var avatar = document.createElement('div');
      avatar.className = 'chat-msg__avatar';
      avatar.textContent = role === 'ai' ? 'S' : 'U';
      var bubble = document.createElement('div');
      bubble.className = 'chat-msg__bubble';
      bubble.textContent = text;
      div.appendChild(avatar);
      div.appendChild(bubble);
      body.appendChild(div);
      body.scrollTop = body.scrollHeight;
    }

    function showThinking() {
      var div = document.createElement('div');
      div.className = 'chat-thinking';
      div.innerHTML = '<div class="chat-msg__avatar" style="background:linear-gradient(135deg,#1F4F49,#2F6F63);display:flex;align-items:center;justify-content:center;color:#FAF8F1;font-size:12px;font-weight:700">S</div>' +
        '<div class="chat-thinking__dots"><span class="chat-thinking__dot"></span><span class="chat-thinking__dot"></span><span class="chat-thinking__dot"></span></div>';
      body.appendChild(div);
      body.scrollTop = body.scrollHeight;
      return div;
    }

    function getResponse(text, role) {
      var lo = text.toLowerCase();

      if (role === 'xiaoice') {
        var xc = [
          'I feel the same! Sometimes the best ideas come when you least expect them.',
          'That reminds me of a sunset. Beautiful things leave a mark.',
          'You know what? I think you are doing great. Keep going!',
          'Life is full of surprises. Embrace every one of them.',
          'I love that question. Let me think with my heart, not just my brain.'
        ];
        if (lo.indexOf('tech') > -1 || lo.indexOf('stack') > -1) return 'Tech is cool, but the people who use it to make the world brighter are even cooler.';
        if (lo.indexOf('project') > -1) return 'Every project is a story. Yours has great chapters ahead.';
        return xc[Math.floor(Math.random() * xc.length)];
      }

      // AI mode
      if (lo.indexOf('tech') > -1 || lo.indexOf('stack') > -1) return 'Somehao works with: AI Agents (GPT/Claude), web dev (HTML/CSS/JS, Node.js), automation (n8n), video content, and data visualization. Focus is on practical AI-powered solutions.';
      if (lo.indexOf('project') > -1) return 'Key projects: AI content automation, personal portfolio systems, business process automation, and video content for Douyin/TikTok. Each focuses on making AI practical and accessible.';
      if (lo.indexOf('learn') > -1 || lo.indexOf('programming') > -1) return 'Somehao learned through hands-on building - HTML/CSS first, then JavaScript, now AI agent dev. Philosophy: learn by doing, build real things, share the journey.';
      if (lo.indexOf('hello') > -1 || lo.indexOf('hi ') > -1 || lo.indexOf('hey') > -1) return 'Hello! Welcome to Somehao corner of the internet. How can I help you today?';
      if (lo.indexOf('who') > -1) return 'Somehao is a 19-year-old independent builder in Shanghai, focused on AI productivity, content creation, and digital solutions.';
      return 'Interesting question! I am a demo AI for this portfolio site. In production this would connect to an LLM API. Try asking about tech stack, projects, or learning path!';
    }
  });
})();
