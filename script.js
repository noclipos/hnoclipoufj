// العناصر الرئيسية
const messageForm = document.getElementById('message-form');
const userInput = document.getElementById('user-input');
const messagesContainer = document.getElementById('messages');
const sendButton = document.getElementById('send-btn');
const themeToggle = document.getElementById('theme-toggle');
const newChatButton = document.querySelector('.new-chat-btn');
const suggestionItems = document.querySelectorAll('.suggestion-item');
const languageSelect = document.getElementById('language-select');
const imageInput = document.getElementById('image-input');
const attachBtn = document.getElementById('attach-btn');
const imagePreviewContainer = document.getElementById('image-preview-container');
const imagePreview = document.getElementById('image-preview');
const removeImageBtn = document.getElementById('remove-image-btn');
const voiceBtn = document.getElementById('voice-btn');

// متغيرات عامة
let conversations = [];
let currentConversationId = 'new-chat';
let isWaitingForResponse = false;
let currentLanguage = 'ar';
let selectedImage = null;
let recognition = null;
let isRecording = false;

// تهيئة الصفحة
document.addEventListener('DOMContentLoaded', () => {
    // التحقق من تسجيل الدخول
    if (localStorage.getItem('isLoggedIn') !== 'true') {
        window.location.href = '/auth.html';
        return;
    }
    
    // تحديث اسم المستخدم والصورة
    const username = localStorage.getItem('username') || 'المستخدم';
    const userNameElem = document.getElementById('user-name');
    if (userNameElem) {
        userNameElem.textContent = username;
    }
    
    // تحميل الصورة الشخصية المحفوظة
    const savedAvatar = localStorage.getItem('userAvatar');
    if (savedAvatar) {
        document.getElementById('user-avatar').src = savedAvatar;
    }
    
    // معالجة تغيير الصورة الشخصية
    const avatarInput = document.getElementById('avatar-input');
    const changeAvatarBtn = document.getElementById('change-avatar-btn');
    
    if (changeAvatarBtn && avatarInput) {
        changeAvatarBtn.addEventListener('click', () => {
            avatarInput.click();
        });
        
        avatarInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file && file.type.startsWith('image/')) {
                const reader = new FileReader();
                reader.onload = (e) => {
                    const avatarUrl = e.target.result;
                    document.getElementById('user-avatar').src = avatarUrl;
                    localStorage.setItem('userAvatar', avatarUrl);
                };
                reader.readAsDataURL(file);
            }
        });
    }
    
    // تحميل المحادثات المحفوظة
    loadConversations();
    
    // تهيئة الوضع المظلم
    initTheme();
    
    // تهيئة اللغة
    initLanguage();
    
    // تعديل ارتفاع حقل الإدخال تلقائيًا
    userInput.addEventListener('input', autoResizeTextarea);
    
    // إضافة مستمع حدث لتغيير اللغة
    if (languageSelect) {
        languageSelect.addEventListener('change', changeLanguage);
    }
    
    // معالجة رفع الصور
    attachBtn.addEventListener('click', () => {
        imageInput.click();
    });
    
    imageInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file && file.type.startsWith('image/')) {
            selectedImage = file;
            const reader = new FileReader();
            reader.onload = (e) => {
                imagePreview.src = e.target.result;
                imagePreviewContainer.style.display = 'block';
            };
            reader.readAsDataURL(file);
        }
    });
    
    if (removeImageBtn) {
        removeImageBtn.addEventListener('click', () => {
            selectedImage = null;
            if (imageInput) imageInput.value = '';
            if (imagePreviewContainer) imagePreviewContainer.style.display = 'none';
        });
    }
    
    // تهيئة التسجيل الصوتي
    initVoiceRecognition();
    
    // زر الإعدادات
    const settingsBtn = document.getElementById('settings-btn');
    if (settingsBtn) {
        settingsBtn.addEventListener('click', () => {
            window.location.href = '/settings.html';
        });
    }
});

// تهيئة اللغة من الإعدادات المحفوظة
function initLanguage() {
    const savedLanguage = localStorage.getItem('language') || 'ar';
    currentLanguage = savedLanguage;
    if (languageSelect) {
        languageSelect.value = savedLanguage;
    }
    document.documentElement.lang = savedLanguage;
    document.documentElement.dir = savedLanguage === 'ar' ? 'rtl' : 'ltr';
    updateUITexts();
}

// تغيير اللغة
function changeLanguage() {
    if (!languageSelect) return;
    const newLanguage = languageSelect.value;
    currentLanguage = newLanguage;
    localStorage.setItem('language', newLanguage);
    document.documentElement.lang = newLanguage;
    document.documentElement.dir = newLanguage === 'ar' ? 'rtl' : 'ltr';
    updateUITexts();
}

// تحديث نصوص واجهة المستخدم
function updateUITexts() {
    const lang = translations[currentLanguage];
    
    // تحديث العناصر الثابتة
    const appLogo = document.querySelector('.sidebar-header .app-logo');
    if (appLogo) {
        appLogo.innerHTML = `<i class="fas fa-robot"></i> Noclip <span class="ai-text">ai</span>`;
    }
    
    const newChatBtn = document.querySelector('.new-chat-btn');
    if (newChatBtn) {
        newChatBtn.innerHTML = `<i class="fas fa-plus"></i> ${lang.newChat}`;
    }
    
    if (themeToggle) {
        const themeIcon = themeToggle.querySelector('i');
        const isDarkMode = document.body.classList.contains('dark-theme');
        themeToggle.innerHTML = themeIcon.outerHTML;
    }
    
    // الحفاظ على اسم المستخدم المخزن
    const storedUsername = localStorage.getItem('username');
    const userNameElem = document.getElementById('user-name');
    if (userNameElem && storedUsername) {
        userNameElem.textContent = storedUsername;
    }
    
    if (userInput) {
        userInput.placeholder = lang.placeholder;
    }
    
    // تحديث رسالة الترحيب إذا كانت ظاهرة
    const welcomeMessage = document.querySelector('.welcome-message');
    if (welcomeMessage) {
        welcomeMessage.querySelector('h2').textContent = lang.welcome;
        welcomeMessage.querySelector('p').textContent = lang.welcomeMessage;
        
        // تحديث الاقتراحات
        const suggestions = welcomeMessage.querySelectorAll('.suggestion-item p');
        suggestions.forEach((suggestion, index) => {
            suggestion.textContent = `"${lang.suggestions[index]}"`;
        });
    }
}

// تبديل الوضع المظلم/الفاتح
if (themeToggle) {
    themeToggle.addEventListener('click', () => {
        document.body.classList.toggle('dark-theme');
        const isDarkMode = document.body.classList.contains('dark-theme');
        localStorage.setItem('darkMode', isDarkMode);
        
        // تغيير أيقونة الزر
        const themeIcon = themeToggle.querySelector('i');
        themeIcon.className = isDarkMode ? 'fas fa-sun' : 'fas fa-moon';
        themeToggle.innerHTML = themeIcon.outerHTML;
    });
}

// تهيئة الوضع المظلم من الإعدادات المحفوظة
function initTheme() {
    const savedDarkMode = localStorage.getItem('darkMode') === 'true';
    if (savedDarkMode) {
        document.body.classList.add('dark-theme');
        if (themeToggle) {
            const themeIcon = themeToggle.querySelector('i');
            themeIcon.className = 'fas fa-sun';
            themeToggle.innerHTML = themeIcon.outerHTML;
        }
    }
}

// إنشاء محادثة جديدة
newChatButton.addEventListener('click', () => {
    currentConversationId = 'new-chat-' + Date.now();
    clearMessages();
    document.querySelector('.chat-header h2').textContent = 'محادثة جديدة';
    
    // إضافة المحادثة الجديدة إلى القائمة
    const newConversation = {
        id: currentConversationId,
        title: 'محادثة جديدة',
        messages: []
    };
    
    conversations.unshift(newConversation);
    saveConversations();
    updateConversationsList();
    
    // إظهار رسالة الترحيب
    showWelcomeMessage();
});

// إرسال رسالة المستخدم
messageForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const message = userInput.value.trim();
    if ((!message && !selectedImage) || isWaitingForResponse) return;
    
    // إضافة رسالة المستخدم إلى المحادثة
    if (selectedImage) {
        const reader = new FileReader();
        reader.onload = async (e) => {
            const imageDataUrl = e.target.result;
            addMessage(message || 'صورة', 'user', false, imageDataUrl);
            
            // الحصول على رد من الذكاء الاصطناعي
            await getAIResponse(message || 'ما هذا في الصورة؟', selectedImage);
            
            // إزالة الصورة المحددة
            selectedImage = null;
            if (imageInput) imageInput.value = '';
            if (imagePreviewContainer) imagePreviewContainer.style.display = 'none';
        };
        reader.readAsDataURL(selectedImage);
    } else {
        addMessage(message, 'user');
        // الحصول على رد من الذكاء الاصطناعي
        await getAIResponse(message);
    }
    
    // مسح حقل الإدخال
    userInput.value = '';
    autoResizeTextarea();
});

// اقتراحات المحادثة
suggestionItems.forEach(item => {
    item.addEventListener('click', async () => {
        if (isWaitingForResponse) return;
        
        const message = item.querySelector('p').textContent.replace(/"/g, '');
        userInput.value = message;
        
        // إرسال الرسالة تلقائيًا
        addMessage(message, 'user');
        await getAIResponse(message);
    });
});

// إضافة رسالة إلى المحادثة
function addMessage(content, sender, skipSave = false, imageUrl = null) {
    // إزالة رسالة الترحيب إذا كانت موجودة
    const welcomeMessage = document.querySelector('.welcome-message');
    if (welcomeMessage) {
        welcomeMessage.remove();
    }
    
    // إنشاء عنصر الرسالة
    const messageElement = document.createElement('div');
    messageElement.className = `message ${sender}-message`;
    
    // صورة المرسل
    const userAvatar = localStorage.getItem('userAvatar') || 'https://ui-avatars.com/api/?name=User&background=random';
    const avatarSrc = sender === 'user' 
        ? userAvatar
        : 'https://ui-avatars.com/api/?name=AI&background=6c5ce7&color=fff';
    
    // استخدام اسم المستخدم المناسب للغة الحالية
    const senderName = sender === 'user' 
        ? translations[currentLanguage].user 
        : 'AI';
    
    const imageHTML = imageUrl ? `<img src="${imageUrl}" alt="صورة مرسلة" style="max-width: 300px; border-radius: 10px; margin-bottom: 10px;">` : '';
    
    messageElement.innerHTML = `
        <div class="message-avatar">
            <img src="${avatarSrc}" alt="${senderName} avatar">
        </div>
        <div class="message-content">
            ${imageHTML}
            <p>${content}</p>
        </div>
        <div class="message-actions">
            <button class="msg-btn copy-btn" title="نسخ" onclick="copyMessage(this)">
                <i class="fas fa-copy"></i>
            </button>
            <button class="msg-btn share-btn" title="مشاركة" onclick="shareMessage(this)">
                <i class="fas fa-share"></i>
            </button>
        </div>
    `;
    
    // إضافة الرسالة إلى الحاوية
    messagesContainer.appendChild(messageElement);
    
    // التمرير إلى أسفل
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
    
    // حفظ الرسالة في المحادثة الحالية (إلا إذا كنا نحمّل محادثة قديمة)
    if (!skipSave) {
        saveMessageToConversation(content, sender);
        // تحديث عنوان المحادثة إذا كانت أول رسالة
        updateConversationTitle(content);
    }
}

// إضافة مؤشر الكتابة
function addTypingIndicator() {
    isWaitingForResponse = true;
    
    const typingElement = document.createElement('div');
    typingElement.className = 'message ai-message';
    typingElement.innerHTML = `
        <div class="message-avatar">
            <img src="https://ui-avatars.com/api/?name=AI&background=6c5ce7&color=fff" alt="AI avatar">
        </div>
        <div class="typing-indicator">
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
        </div>
    `;
    
    messagesContainer.appendChild(typingElement);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
    
    return typingElement;
}

// إزالة مؤشر الكتابة
function removeTypingIndicator(element) {
    if (element && element.parentNode) {
        element.parentNode.removeChild(element);
    }
    isWaitingForResponse = false;
}

// الحصول على رد من الذكاء الاصطناعي
async function getAIResponse(message, imageFile = null) {
    const typingIndicator = addTypingIndicator();
    isWaitingForResponse = true;
    
    try {
        const response = await askAIAPI(message, imageFile);
        
        removeTypingIndicator(typingIndicator);
        addMessage(response, 'ai');
        
    } catch (error) {
        console.error('Error getting AI response:', error);
        removeTypingIndicator(typingIndicator);
        
        const errorMessages = {
            'ar': 'عذراً، حدث خطأ أثناء معالجة طلبك. يرجى المحاولة مرة أخرى.',
            'en': 'Sorry, an error occurred while processing your request. Please try again.',
            'fr': 'Désolé, une erreur s\'est produite lors du traitement de votre demande. Veuillez réessayer.'
        };
        
        addMessage(errorMessages[currentLanguage] || errorMessages['ar'], 'ai');
    } finally {
        isWaitingForResponse = false;
    }
}

// إرسال الرسالة إلى backend مع دعم الصور والإعدادات
async function askAIAPI(message, imageFile = null) {
    // تحميل الإعدادات المحفوظة
    const settings = JSON.parse(localStorage.getItem('aiSettings') || '{}');
    const model = settings.model || 'gemini';
    const systemMode = settings.systemMode || 'default';
    
    const formData = new FormData();
    formData.append('message', message);
    formData.append('model', model);
    formData.append('systemMode', systemMode);
    formData.append('settings', JSON.stringify({
        temperature: settings.temperature || 0.7,
        maxTokens: settings.maxTokens || 2048
    }));
    
    if (imageFile) {
        formData.append('image', imageFile);
    }
    
    const response = await fetch('/api/chat', {
        method: 'POST',
        body: formData
    });
    
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || `API error: ${response.status}`);
    }
    
    const data = await response.json();
    return data.response;
}

// تعديل ارتفاع حقل الإدخال تلقائيًا
function autoResizeTextarea() {
    userInput.style.height = 'auto';
    userInput.style.height = (userInput.scrollHeight) + 'px';
}

// حفظ رسالة في المحادثة الحالية
function saveMessageToConversation(content, sender) {
    const conversation = conversations.find(conv => conv.id === currentConversationId);
    
    if (conversation) {
        conversation.messages.push({
            content,
            sender,
            timestamp: new Date().toISOString()
        });
        
        saveConversations();
    }
}

// تحديث عنوان المحادثة
function updateConversationTitle(content) {
    const conversation = conversations.find(conv => conv.id === currentConversationId);
    
    if (conversation && conversation.messages.length === 1 && conversation.title === 'محادثة جديدة') {
        // استخدام أول 30 حرف من أول رسالة كعنوان
        const newTitle = content.length > 30 ? content.substring(0, 30) + '...' : content;
        conversation.title = newTitle;
        
        document.querySelector('.chat-header h2').textContent = newTitle;
        saveConversations();
        updateConversationsList();
    }
}

// تحديث قائمة المحادثات
function updateConversationsList() {
    const conversationsContainer = document.querySelector('.conversations');
    conversationsContainer.innerHTML = '';
    
    conversations.forEach(conv => {
        const convElement = document.createElement('div');
        convElement.className = `conversation-item ${conv.id === currentConversationId ? 'active' : ''}`;
        convElement.dataset.id = conv.id;
        
        convElement.innerHTML = `
            <i class="fas fa-comment"></i>
            <span>${conv.title}</span>
        `;
        
        convElement.addEventListener('click', () => {
            loadConversation(conv.id);
        });
        
        conversationsContainer.appendChild(convElement);
    });
}

// تحميل محادثة
function loadConversation(conversationId) {
    const conversation = conversations.find(conv => conv.id === conversationId);
    
    if (conversation) {
        currentConversationId = conversationId;
        clearMessages();
        
        document.querySelector('.chat-header h2').textContent = conversation.title;
        
        // إضافة جميع الرسائل (مع skipSave=true لتجنب حفظها مرة أخرى)
        conversation.messages.forEach(msg => {
            addMessage(msg.content, msg.sender, true);
        });
        
        // تحديث قائمة المحادثات
        updateConversationsList();
    }
}

// مسح جميع الرسائل
function clearMessages() {
    messagesContainer.innerHTML = '';
    showWelcomeMessage();
}

// إظهار رسالة الترحيب
function showWelcomeMessage() {
    const lang = translations[currentLanguage];
    messagesContainer.innerHTML = `
        <div class="welcome-message">
            <h2>${lang.welcome}</h2>
            <p>${lang.welcomeMessage}</p>
            <div class="suggestions">
                <div class="suggestion-item">
                    <i class="fas fa-lightbulb"></i>
                    <p>"${lang.suggestions[0]}"</p>
                </div>
                <div class="suggestion-item">
                    <i class="fas fa-code"></i>
                    <p>"${lang.suggestions[1]}"</p>
                </div>
                <div class="suggestion-item">
                    <i class="fas fa-brain"></i>
                    <p>"${lang.suggestions[2]}"</p>
                </div>
                <div class="suggestion-item">
                    <i class="fas fa-globe"></i>
                    <p>"${lang.suggestions[3]}"</p>
                </div>
            </div>
        </div>
    `;
    
    // إعادة تعيين مستمعي الأحداث للاقتراحات
    document.querySelectorAll('.suggestion-item').forEach(item => {
        item.addEventListener('click', async () => {
            if (isWaitingForResponse) return;
            
            const message = item.querySelector('p').textContent.replace(/"/g, '');
            userInput.value = message;
            
            // إرسال الرسالة تلقائيًا
            addMessage(message, 'user');
            await getAIResponse(message);
        });
    });
}

// حفظ المحادثات في التخزين المحلي
function saveConversations() {
    localStorage.setItem('conversations', JSON.stringify(conversations));
}

// تحميل المحادثات من التخزين المحلي
function loadConversations() {
    const savedConversations = localStorage.getItem('conversations');
    
    if (savedConversations) {
        conversations = JSON.parse(savedConversations);
        updateConversationsList();
    } else {
        // إنشاء محادثة افتراضية جديدة
        currentConversationId = 'new-chat-' + Date.now();
        conversations = [{
            id: currentConversationId,
            title: 'محادثة جديدة',
            messages: []
        }];
        updateConversationsList();
    }
}


// التحكم في القائمة الجانبية
const menuToggleBtn = document.getElementById('menu-toggle-btn');
const sidebar = document.getElementById('sidebar');

// إنشاء overlay للقائمة
let sidebarOverlay = document.querySelector('.sidebar-overlay');
if (!sidebarOverlay) {
    sidebarOverlay = document.createElement('div');
    sidebarOverlay.className = 'sidebar-overlay';
    document.body.appendChild(sidebarOverlay);
}

// فتح/إغلاق القائمة الجانبية
if (menuToggleBtn) {
    menuToggleBtn.addEventListener('click', () => {
        sidebar.classList.toggle('active');
        sidebarOverlay.classList.toggle('active');
    });
}

// إغلاق القائمة عند الضغط على overlay
sidebarOverlay.addEventListener('click', () => {
    sidebar.classList.remove('active');
    sidebarOverlay.classList.remove('active');
});

// نظام تغيير الألوان
const colorThemeBtn = document.getElementById('color-theme-btn');
const colorThemeModal = document.getElementById('color-theme-modal');
const closeThemeModal = document.getElementById('close-theme-modal');
const themeOptions = document.querySelectorAll('.theme-option');

// تحميل اللون المحفوظ
const savedTheme = localStorage.getItem('colorTheme') || 'purple';
document.body.setAttribute('data-color-theme', savedTheme);

// فتح modal الألوان
if (colorThemeBtn) {
    colorThemeBtn.addEventListener('click', () => {
        colorThemeModal.classList.add('active');
    });
}

// إغلاق modal الألوان
if (closeThemeModal) {
    closeThemeModal.addEventListener('click', () => {
        colorThemeModal.classList.remove('active');
    });
}

// إغلاق modal عند الضغط خارجها
if (colorThemeModal) {
    colorThemeModal.addEventListener('click', (e) => {
        if (e.target === colorThemeModal) {
            colorThemeModal.classList.remove('active');
        }
    });
}

// تطبيق اللون المختار
themeOptions.forEach(option => {
    option.addEventListener('click', () => {
        const theme = option.getAttribute('data-theme');
        document.body.setAttribute('data-color-theme', theme);
        localStorage.setItem('colorTheme', theme);
        
        // إضافة تأثير بصري
        option.style.transform = 'scale(0.95)';
        setTimeout(() => {
            option.style.transform = 'scale(1)';
        }, 150);
        
        // إغلاق modal بعد التحديد
        setTimeout(() => {
            colorThemeModal.classList.remove('active');
        }, 300);
    });
});

// نسخ الرسالة
function copyMessage(btn) {
    const messageContent = btn.closest('.message').querySelector('.message-content p').textContent;
    const icon = btn.querySelector('i');
    const originalIcon = icon.className;
    
    navigator.clipboard.writeText(messageContent).then(() => {
        icon.className = 'fas fa-check';
        btn.classList.add('pulse');
        setTimeout(() => {
            icon.className = originalIcon;
            btn.classList.remove('pulse');
        }, 2000);
    });
}


// مشاركة الرسالة
function shareMessage(btn) {
    const messageContent = btn.closest('.message').querySelector('.message-content p').textContent;
    
    if (navigator.share) {
        navigator.share({
            title: 'ذكاء - رسالة من الذكاء الاصطناعي',
            text: messageContent
        }).catch(err => console.log('Error sharing:', err));
    } else {
        navigator.clipboard.writeText(messageContent).then(() => {
            const icon = btn.querySelector('i');
            const originalIcon = icon.className;
            icon.className = 'fas fa-check';
            btn.classList.add('pulse');
            setTimeout(() => {
                icon.className = originalIcon;
                btn.classList.remove('pulse');
            }, 2000);
        });
    }
}


// حذف المحادثة الحالية
const deleteChatBtn = document.getElementById('delete-chat-btn');
if (deleteChatBtn) {
    deleteChatBtn.addEventListener('click', () => {
        if (confirm('هل أنت متأكد من حذف هذه المحادثة؟')) {
            const index = conversations.findIndex(conv => conv.id === currentConversationId);
            if (index > -1) {
                conversations.splice(index, 1);
                saveConversations();
                updateConversationsList();
                
                if (conversations.length > 0) {
                    loadConversation(conversations[0].id);
                } else {
                    currentConversationId = 'new-chat-' + Date.now();
                    conversations = [{
                        id: currentConversationId,
                        title: 'محادثة جديدة',
                        messages: []
                    }];
                    clearMessages();
                    saveConversations();
                    updateConversationsList();
                }
            }
        }
    });
}

// مشاركة المحادثة الكاملة
const shareChatBtn = document.getElementById('share-chat-btn');
if (shareChatBtn) {
    shareChatBtn.addEventListener('click', () => {
        const conversation = conversations.find(conv => conv.id === currentConversationId);
        if (conversation && conversation.messages.length > 0) {
            let text = `${conversation.title}\n\n`;
            conversation.messages.forEach(msg => {
                text += `${msg.sender === 'user' ? '👤' : '🤖'}: ${msg.content}\n\n`;
            });
            
            if (navigator.share) {
                navigator.share({
                    title: conversation.title,
                    text: text
                });
            } else {
                navigator.clipboard.writeText(text).then(() => {
                    alert('تم نسخ المحادثة!');
                });
            }
        }
    });
}

// عرض الإحصائيات
const statsBtn = document.getElementById('stats-btn');
const statsModal = document.getElementById('stats-modal');
const closeModal = document.querySelector('.close-modal');

if (statsBtn) {
    statsBtn.addEventListener('click', () => {
        updateStats();
        statsModal.style.display = 'block';
    });
}

if (closeModal) {
    closeModal.addEventListener('click', () => {
        statsModal.style.display = 'none';
    });
}

window.addEventListener('click', (e) => {
    if (e.target === statsModal) {
        statsModal.style.display = 'none';
    }
});

function updateStats() {
    const totalChats = conversations.length;
    let totalMessages = 0;
    
    conversations.forEach(conv => {
        totalMessages += conv.messages.length;
    });
    
    const firstUseDate = localStorage.getItem('firstUseDate');
    if (!firstUseDate) {
        localStorage.setItem('firstUseDate', new Date().toISOString());
    }
    
    const daysUsing = firstUseDate 
        ? Math.floor((new Date() - new Date(firstUseDate)) / (1000 * 60 * 60 * 24)) + 1
        : 1;
    
    const lastUseDate = localStorage.getItem('lastUseDate') || new Date().toISOString();
    const today = new Date().toDateString();
    const lastUse = new Date(lastUseDate).toDateString();
    
    let streakDays = parseInt(localStorage.getItem('streakDays') || '0');
    
    if (today !== lastUse) {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        if (yesterday.toDateString() === lastUse) {
            streakDays++;
        } else {
            streakDays = 1;
        }
        localStorage.setItem('streakDays', streakDays);
    }
    
    localStorage.setItem('lastUseDate', new Date().toISOString());
    
    document.getElementById('total-chats').textContent = totalChats;
    document.getElementById('total-messages').textContent = totalMessages;
    document.getElementById('days-using').textContent = daysUsing;
    document.getElementById('streak-days').textContent = streakDays;
}

// تهيئة التسجيل الصوتي (Speech-to-Text)
function initVoiceRecognition() {
    if (!voiceBtn) return;
    
    // التحقق من دعم المتصفح للـ Speech Recognition API
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
        voiceBtn.style.display = 'none';
        console.log('المتصفح لا يدعم التسجيل الصوتي');
        return;
    }
    
    recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    
    // تحديد اللغة بناءً على اللغة المختارة
    function updateRecognitionLanguage() {
        if (currentLanguage === 'ar') {
            recognition.lang = 'ar-SA';
        } else if (currentLanguage === 'fr') {
            recognition.lang = 'fr-FR';
        } else {
            recognition.lang = 'en-US';
        }
    }
    
    updateRecognitionLanguage();
    
    // عند بدء التسجيل
    recognition.onstart = () => {
        isRecording = true;
        voiceBtn.classList.add('recording');
        voiceBtn.innerHTML = '<i class="fas fa-stop"></i>';
        voiceBtn.title = 'إيقاف التسجيل';
    };
    
    // عند استقبال النتائج
    recognition.onresult = (event) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
            transcript += event.results[i][0].transcript;
        }
        
        // تحديث حقل النص بالنص المنطوق
        userInput.value = transcript;
        autoResizeTextarea();
    };
    
    // عند انتهاء التسجيل
    recognition.onend = () => {
        isRecording = false;
        voiceBtn.classList.remove('recording');
        voiceBtn.innerHTML = '<i class="fas fa-microphone"></i>';
        voiceBtn.title = 'تسجيل صوتي';
    };
    
    // عند حدوث خطأ
    recognition.onerror = (event) => {
        console.error('خطأ في التسجيل الصوتي:', event.error);
        isRecording = false;
        voiceBtn.classList.remove('recording');
        voiceBtn.innerHTML = '<i class="fas fa-microphone"></i>';
        voiceBtn.title = 'تسجيل صوتي';
        
        if (event.error === 'not-allowed') {
            alert('يرجى السماح بالوصول إلى الميكروفون');
        }
    };
    
    // عند الضغط على زر الميكروفون
    voiceBtn.addEventListener('click', () => {
        if (isRecording) {
            recognition.stop();
        } else {
            updateRecognitionLanguage();
            recognition.start();
        }
    });
    
    // تحديث اللغة عند تغيير اللغة
    if (languageSelect) {
        languageSelect.addEventListener('change', () => {
            updateRecognitionLanguage();
        });
    }
}

// وظيفة تسجيل الخروج
function logout() {
    if (confirm('هل تريد تسجيل الخروج؟')) {
        localStorage.removeItem('isLoggedIn');
        localStorage.removeItem('username');
        localStorage.removeItem('userEmail');
        localStorage.removeItem('userAvatar');
        window.location.href = '/home.html';
    }
}

// إضافة مستمع للزر logout
document.addEventListener('DOMContentLoaded', () => {
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
    }
});

