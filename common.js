// ملف JavaScript مشترك لجميع الصفحات
// يحتوي على الوظائف الأساسية: الوضع المظلم، الترجمة، اللغة

// تطبيق الوضع المظلم
function initTheme() {
    const savedDarkMode = localStorage.getItem('darkMode') === 'true';
    if (savedDarkMode) {
        document.body.classList.add('dark-theme');
    }
    
    // تحميل ثيمة الألوان المحفوظة
    const savedColorTheme = localStorage.getItem('colorTheme') || 'purple';
    document.body.setAttribute('data-color-theme', savedColorTheme);
}

// تحميل اللغة
function initLanguage() {
    const currentLanguage = localStorage.getItem('language') || 'ar';
    document.documentElement.lang = currentLanguage;
    document.documentElement.dir = currentLanguage === 'ar' ? 'rtl' : 'ltr';
    return currentLanguage;
}

// الحصول على اللغة الحالية
function getCurrentLanguage() {
    return localStorage.getItem('language') || 'ar';
}

// تغيير اللغة
function changeLanguage(newLanguage) {
    localStorage.setItem('language', newLanguage);
    document.documentElement.lang = newLanguage;
    document.documentElement.dir = newLanguage === 'ar' ? 'rtl' : 'ltr';
    
    // استدعاء updateUITexts إذا كانت موجودة
    if (typeof updateUITexts === 'function') {
        updateUITexts();
    }
}

// تحميل الصورة الشخصية
function loadUserAvatar() {
    const savedAvatar = localStorage.getItem('userAvatar');
    const avatarElements = document.querySelectorAll('#user-avatar, .user-avatar-img, #profile-avatar');
    
    if (savedAvatar && avatarElements.length > 0) {
        avatarElements.forEach(el => {
            if (el.tagName === 'IMG') {
                el.src = savedAvatar;
            }
        });
    }
}

// تحميل اسم المستخدم
function loadUsername() {
    const username = localStorage.getItem('username') || 'المستخدم';
    const usernameElements = document.querySelectorAll('#user-name, .user-name-text');
    
    usernameElements.forEach(el => {
        el.textContent = username;
    });
    
    return username;
}

// تطبيق الوضع المظلم ديناميكياً
function toggleDarkMode(enabled) {
    if (enabled) {
        document.body.classList.add('dark-theme');
    } else {
        document.body.classList.remove('dark-theme');
    }
    localStorage.setItem('darkMode', enabled);
}

// تهيئة الصفحة عند التحميل
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initLanguage();
    loadUserAvatar();
    loadUsername();
    
    // تتبع أول استخدام
    if (!localStorage.getItem('firstUseDate')) {
        localStorage.setItem('firstUseDate', new Date().toISOString());
    }
    
    // استدعاء updateUITexts إذا كانت موجودة
    if (typeof updateUITexts === 'function') {
        updateUITexts();
    }
});
