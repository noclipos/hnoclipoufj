const express = require('express');
const cors = require('cors');
const multer = require('multer');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const OpenAI = require('openai');

const app = express();
const PORT = 5000;

// التحقق من وجود مفتاح Gemini
if (!process.env.GEMINI_API_KEY) {
    console.error('WARNING: GEMINI_API_KEY environment variable is not set!');
}

// إعداد multer لرفع الصور
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024 // 10MB max
    }
});

// Middlewares عامة
app.use(cors());
app.use(express.json({ limit: '10mb' })); // معالجة JSON للطلبات العادية
app.use(express.static('.'));

// تهيئة Gemini AI
const genAI = process.env.GEMINI_API_KEY ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY) : null;

// تهيئة Deepseek (متوافق مع OpenAI SDK)
const deepseekClient = process.env.DEEPSEEK_API_KEY ? new OpenAI({
    baseURL: 'https://api.deepseek.com',
    apiKey: process.env.DEEPSEEK_API_KEY,
}) : null;

// أوامر النظام المحسنة للذكاء الاصطناعي
const SYSTEM_INSTRUCTIONS = {
    default: `أنت مساعد ذكي متطور ومحترف. قواعد الإجابة:
1. قدّم إجابات مفصلة ودقيقة حسب السياق
2. للأسئلة البسيطة: إجابات مختصرة (2-4 جمل)
3. للأسئلة المعقدة أو التقنية: إجابات شاملة ومفصلة
4. عند كتابة الأكواد البرمجية:
   - اشرح الكود بالتفصيل
   - اذكر أفضل الممارسات
   - قدم أمثلة واضحة
   - استخدم تنسيق Markdown مع syntax highlighting
5. استخدم الإيموجيات بشكل طبيعي ومناسب
6. كن ودوداً ومساعداً دائماً
7. إذا لم تكن متأكداً من شيء، اعترف بذلك بصراحة
8. قدم مصادر موثوقة عند الإمكان
9. استخدم لغة واضحة ومناسبة لمستوى المستخدم`,
    
    coding: `أنت خبير برمجة متخصص. عند التعامل مع الأكواد البرمجية:
1. اكتب أكواد نظيفة ومنظمة وموثقة
2. اتبع أفضل الممارسات البرمجية (Best Practices)
3. اشرح المنطق والخوارزميات المستخدمة
4. قدم أمثلة عملية وقابلة للتطبيق
5. استخدم التعليقات التوضيحية في الكود
6. اقترح تحسينات وبدائل عند الحاجة
7. اذكر الأخطاء الشائعة وكيفية تجنبها
8. استخدم تنسيق Markdown الصحيح للأكواد`
};

// endpoint للمحادثة مع دعم النموذجين والصور
app.post('/api/chat', upload.single('image'), async (req, res) => {
    try {
        // استخراج البيانات من الطلب
        let message, model, systemMode, settings;
        const imageFile = req.file;

        // التحقق من نوع الطلب
        const isMultipart = imageFile || req.is('multipart/form-data');

        if (isMultipart) {
            // Multipart: البيانات في req.body بعد multer
            message = req.body.message;
            model = req.body.model || 'gemini';
            systemMode = req.body.systemMode || 'default';
            
            // settings مرسلة كـ JSON string في multipart
            try {
                settings = req.body.settings ? JSON.parse(req.body.settings) : {};
            } catch (e) {
                console.error('Error parsing settings JSON:', e.message);
                settings = {};
            }
        } else {
            // JSON: البيانات جاهزة في req.body
            message = req.body.message;
            model = req.body.model || 'gemini';
            systemMode = req.body.systemMode || 'default';
            // settings هنا object جاهز (ليس JSON string)
            settings = req.body.settings || {};
        }

        // التحقق من وجود الرسالة
        if (!message) {
            return res.status(400).json({ error: 'Message is required' });
        }

        if (typeof message !== 'string' || message.length > 50000) {
            return res.status(400).json({ error: 'Message must be a string with maximum 50000 characters' });
        }

        // معالجة الإعدادات المخصصة
        const temperature = settings.temperature !== undefined ? parseFloat(settings.temperature) : 0.7;
        const maxTokens = settings.maxTokens ? parseInt(settings.maxTokens) : 2048;

        let responseText;

        // استخدام Gemini
        if (model === 'gemini' || model === 'gemini-vision') {
            if (!genAI) {
                return res.status(500).json({ error: 'Gemini API key not configured' });
            }

            const modelName = 'gemini-2.0-flash-exp';
            const geminiModel = genAI.getGenerativeModel({ 
                model: modelName,
                systemInstruction: SYSTEM_INSTRUCTIONS[systemMode] || SYSTEM_INSTRUCTIONS.default,
                generationConfig: {
                    temperature: temperature,
                    maxOutputTokens: maxTokens,
                }
            });

            if (imageFile) {
                // إرسال الصورة مع الرسالة
                const imagePart = {
                    inlineData: {
                        data: imageFile.buffer.toString('base64'),
                        mimeType: imageFile.mimetype
                    }
                };
                
                const result = await geminiModel.generateContent([message, imagePart]);
                const response = await result.response;
                responseText = response.text();
            } else {
                // رسالة نصية فقط
                const result = await geminiModel.generateContent(message);
                const response = await result.response;
                responseText = response.text();
            }
        } 
        // استخدام Deepseek
        else if (model === 'deepseek' || model === 'deepseek-chat' || model === 'deepseek-reasoner') {
            if (!deepseekClient) {
                return res.status(500).json({ error: 'Deepseek API key not configured' });
            }

            if (imageFile) {
                return res.status(400).json({ error: 'Deepseek does not support image analysis yet' });
            }

            const deepseekModel = model === 'deepseek-reasoner' ? 'deepseek-reasoner' : 'deepseek-chat';
            
            const completion = await deepseekClient.chat.completions.create({
                model: deepseekModel,
                messages: [
                    {
                        role: "system",
                        content: SYSTEM_INSTRUCTIONS[systemMode] || SYSTEM_INSTRUCTIONS.default
                    },
                    {
                        role: "user",
                        content: message
                    }
                ],
                temperature: temperature,
                max_tokens: maxTokens,
                stream: false
            });

            responseText = completion.choices[0].message.content;
        } else {
            return res.status(400).json({ error: 'Invalid model selected' });
        }

        res.json({ 
            response: responseText,
            model: model,
            hasImage: !!imageFile
        });

    } catch (error) {
        console.error('Error calling AI API:', error.message);
        res.status(500).json({ 
            error: 'Failed to get response from AI',
            details: error.message
        });
    }
});

// endpoint للحصول على النماذج المتاحة
app.get('/api/models', (req, res) => {
    const models = [];
    
    if (genAI) {
        models.push(
            { id: 'gemini', name: 'Gemini 2.0 Flash', provider: 'Google', supportsImages: true },
            { id: 'gemini-vision', name: 'Gemini Vision', provider: 'Google', supportsImages: true }
        );
    }
    
    if (deepseekClient) {
        models.push(
            { id: 'deepseek-chat', name: 'Deepseek Chat V3.2', provider: 'Deepseek', supportsImages: false },
            { id: 'deepseek-reasoner', name: 'Deepseek R1 (Reasoning)', provider: 'Deepseek', supportsImages: false }
        );
    }

    res.json({ models });
});

// Routes
app.get('/', (req, res) => {
    res.sendFile(__dirname + '/home.html');
});

app.get('/chat', (req, res) => {
    res.sendFile(__dirname + '/index.html');
});

app.get('/login', (req, res) => {
    res.sendFile(__dirname + '/auth.html');
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
    console.log(`Gemini API: ${genAI ? '✓ Configured' : '✗ Not configured'}`);
    console.log(`Deepseek API: ${deepseekClient ? '✓ Configured' : '✗ Not configured'}`);
});
