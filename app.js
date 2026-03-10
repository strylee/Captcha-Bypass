const express = require('express');
const session = require('express-session');
const axios = require('axios');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
    secret: 'captcha-lab-secret',
    resave: false,
    saveUninitialized: true
}));

// Google reCAPTCHA test keys (always validate)
const TEST_SITE_KEY = '6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI';
const TEST_SECRET_KEY = '6LeIxAcTAAAAAGG-vFI1TnRWxMZNFuojJ4WifJWe';

// Token storage for vulnerabilities
const usedTokens = new Set();
let tokenCounter = 0;

// ==================== HTML TEMPLATES ====================
const getHtmlTemplate = (content) => `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Captcha Bypass Lab</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Segoe UI', sans-serif; background: #0f172a; color: #e2e8f0; line-height: 1.6; }
        .container { max-width: 1200px; margin: 0 auto; padding: 20px; }
        h1 { color: #fbbf24; border-bottom: 3px solid #ef4444; padding-bottom: 10px; margin-bottom: 20px; }
        .warning { background: #451a1a; border: 1px solid #ef4444; color: #fecaca; padding: 15px; border-radius: 8px; margin-bottom: 20px; }
        .card { background: #1e293b; border: 1px solid #334155; border-radius: 8px; padding: 20px; margin: 15px 0; }
        .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px; }
        .btn { background: #3b82f6; color: white; padding: 10px 20px; border: none; border-radius: 5px; cursor: pointer; text-decoration: none; display: inline-block; margin: 5px; }
        .btn:hover { background: #2563eb; }
        .btn.danger { background: #ef4444; }
        .btn.danger:hover { background: #dc2626; }
        .btn.success { background: #10b981; }
        .btn.success:hover { background: #059669; }
        input, select { width: 100%; padding: 10px; margin: 10px 0; background: #0f172a; border: 1px solid #334155; color: white; border-radius: 5px; }
        .response { background: #0f172a; padding: 15px; border-radius: 5px; border-left: 4px solid #fbbf24; margin: 20px 0; }
        .vuln-badge { background: #ef4444; color: white; padding: 3px 10px; border-radius: 15px; font-size: 12px; display: inline-block; margin-left: 10px; }
        .tip { background: #1e293b; border-left: 4px solid #3b82f6; padding: 15px; margin: 10px 0; }
        .footer { margin-top: 40px; text-align: center; color: #64748b; }
    </style>
    <script src="https://www.google.com/recaptcha/api.js" async defer></script>
</head>
<body>
    <div class="container">
        ${content}
    </div>
</body>
</html>
`;

// ==================== ROUTES ====================

// Home Page - Dashboard
app.get('/', (req, res) => {
    const content = `
        <h1>🚀 Captcha Bypass Lab <span class="vuln-badge">7 Vulnerabilities</span></h1>
        
        <div class="warning">
            <strong>⚠️ EDUCATIONAL PURPOSE ONLY</strong>
            <p>This lab contains intentional vulnerabilities for security training. Never use these techniques on production systems.</p>
        </div>

        <div class="card">
            <h2>🎯 Available Vulnerabilities</h2>
            <div class="grid">
                <div class="card">
                    <h3>1. No Validation</h3>
                    <p>Complete CAPTCHA bypass - server doesn't validate at all</p>
                    <a href="/vuln/1" class="btn">Test →</a>
                </div>
                <div class="card">
                    <h3>2. Frontend Only</h3>
                    <p>CAPTCHA checked only in browser, not on server</p>
                    <a href="/vuln/2" class="btn">Test →</a>
                </div>
                <div class="card">
                    <h3>3. Weak Validation</h3>
                    <p>Only checks token format, not actual validation</p>
                    <a href="/vuln/3" class="btn">Test →</a>
                </div>
                <div class="card">
                    <h3>4. Token Reuse</h3>
                    <p>Same CAPTCHA token can be used multiple times</p>
                    <a href="/vuln/4" class="btn">Test →</a>
                </div>
                <div class="card">
                    <h3>5. Race Condition</h3>
                    <p>Multiple requests can use same token simultaneously</p>
                    <a href="/vuln/5" class="btn">Test →</a>
                </div>
                <div class="card">
                    <h3>6. API Bypass</h3>
                    <p>Development mode bypass vulnerability</p>
                    <a href="/vuln/6" class="btn">Test →</a>
                </div>
                <div class="card">
                    <h3>7. Token Prediction</h3>
                    <p>Weak token generation that can be predicted</p>
                    <a href="/vuln/7" class="btn">Test →</a>
                </div>
            </div>
        </div>

        <div class="card">
            <h2>📋 Quick Test Guide</h2>
            <div class="grid">
                <div class="tip">
                    <strong>🔨 Using curl:</strong>
                    <pre style="background: #0f172a; padding: 10px; margin-top: 10px;">curl -X POST http://localhost:3000/api/vuln/1 \\
  -d "username=admin&password=123"</pre>
                </div>
                <div class="tip">
                    <strong>🐍 Python script:</strong>
                    <pre style="background: #0f172a; padding: 10px; margin-top: 10px;">import requests
requests.post('http://localhost:3000/api/vuln/4', 
  data={'token':'same_token'})</pre>
                </div>
            </div>
        </div>

        <div class="footer">
            <p>Made for security researchers • Practice responsibly</p>
        </div>
    `;
    res.send(getHtmlTemplate(content));
});

// Vulnerability Test Pages
app.get('/vuln/:id', (req, res) => {
    const id = req.params.id;
    const vulnerabilities = {
        1: { name: 'No Validation', desc: 'Server doesn\'t validate CAPTCHA at all' },
        2: { name: 'Frontend Only', desc: 'CAPTCHA only checked in browser' },
        3: { name: 'Weak Validation', desc: 'Only checks if token exists' },
        4: { name: 'Token Reuse', desc: 'Same token can be used multiple times' },
        5: { name: 'Race Condition', desc: 'Parallel requests with same token' },
        6: { name: 'API Bypass', desc: 'Development mode backdoor' },
        7: { name: 'Token Prediction', desc: 'Weak token generation' }
    };
    
    const vuln = vulnerabilities[id] || { name: 'Unknown', desc: 'Unknown vulnerability' };
    
    const content = `
        <h1>${id}. ${vuln.name} <span class="vuln-badge">Vulnerable</span></h1>
        <p>${vuln.desc}</p>
        
        <div class="card">
            <h3>Test Form</h3>
            <form id="testForm" onsubmit="handleSubmit(event)">
                <input type="text" id="username" placeholder="Username" value="admin" required>
                <input type="password" id="password" placeholder="Password" value="password123" required>
                
                <div class="g-recaptcha" data-sitekey="${TEST_SITE_KEY}"></div>
                
                ${id === '6' ? `
                <label style="display: flex; align-items: center; gap: 10px;">
                    <input type="checkbox" id="devMode"> Enable Dev Mode
                </label>
                ` : ''}
                
                <button type="submit" class="btn success">Test Vulnerability</button>
            </form>
            
            <div class="response" id="response">
                <strong>Response will appear here...</strong>
            </div>
            
            <div class="tip">
                <strong>💡 Attack Tip:</strong>
                <span id="attackTip"></span>
            </div>
        </div>
        
        <a href="/" class="btn">← Back to Dashboard</a>
        
        <script>
            const attackTips = {
                1: 'Just submit the form without solving CAPTCHA - no validation at all!',
                2: 'Remove or modify the CAPTCHA token in request - server only checks if field exists',
                3: 'Send any string longer than 5 characters as token - format check only',
                4: 'Capture a valid token and reuse it for multiple requests',
                5: 'Send multiple requests simultaneously with the same token using Python threads',
                6: 'Add "dev_mode=true" parameter to bypass validation',
                7: 'Notice how tokens are sequential (token1, token2) - try to predict next token'
            };
            
            document.getElementById('attackTip').textContent = attackTips[${id}] || 'Try to bypass the CAPTCHA';
            
            async function handleSubmit(event) {
                event.preventDefault();
                
                const token = document.querySelector('#g-recaptcha-response')?.value || 'test-token';
                
                const formData = new URLSearchParams();
                formData.append('username', document.getElementById('username').value);
                formData.append('password', document.getElementById('password').value);
                formData.append('g-recaptcha-response', token);
                
                ${id === '6' ? `
                if (document.getElementById('devMode')?.checked) {
                    formData.append('dev_mode', 'true');
                }
                ` : ''}
                
                try {
                    const response = await fetch('/api/vuln/${id}', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                        body: formData
                    });
                    
                    const data = await response.json();
                    document.getElementById('response').innerHTML = 
                        '<strong>Response:</strong><pre>' + JSON.stringify(data, null, 2) + '</pre>';
                } catch (error) {
                    document.getElementById('response').innerHTML = 
                        '<strong>Error:</strong> ' + error.message;
                }
            }
        </script>
    `;
    
    res.send(getHtmlTemplate(content));
});

// ==================== VULNERABLE API ENDPOINTS ====================

// 1. No Validation - Complete bypass
app.post('/api/vuln/1', (req, res) => {
    res.json({ 
        success: true, 
        message: 'Login successful - NO CAPTCHA VALIDATION!',
        vulnerability: 'missing_validation'
    });
});

// 2. Frontend Only - Token not verified server-side
app.post('/api/vuln/2', (req, res) => {
    const { 'g-recaptcha-response': token } = req.body;
    
    if (token) {
        res.json({ 
            success: true, 
            message: 'Login successful - Frontend validation only!',
            vulnerability: 'frontend_only',
            token_received: token
        });
    } else {
        res.status(400).json({ error: 'Token missing' });
    }
});

// 3. Weak Validation - Only checks token format
app.post('/api/vuln/3', (req, res) => {
    const { 'g-recaptcha-response': token } = req.body;
    
    if (token && token.length > 5) {
        res.json({ 
            success: true, 
            message: 'Login successful - Weak validation!',
            vulnerability: 'weak_validation'
        });
    } else {
        res.status(400).json({ error: 'Invalid token format' });
    }
});

// 4. Token Reuse - No token invalidation
app.post('/api/vuln/4', async (req, res) => {
    const { 'g-recaptcha-response': token } = req.body;
    
    try {
        const verification = await axios.post(
            'https://www.google.com/recaptcha/api/siteverify',
            null,
            { params: { secret: TEST_SECRET_KEY, response: token } }
        );
        
        if (verification.data.success) {
            res.json({ 
                success: true, 
                message: 'Login successful - Token can be reused!',
                vulnerability: 'token_reuse'
            });
        } else {
            res.status(400).json({ error: 'Invalid token' });
        }
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// 5. Race Condition - No request locking
app.post('/api/vuln/5', async (req, res) => {
    const { 'g-recaptcha-response': token } = req.body;
    
    // Simulate delay for race condition
    setTimeout(async () => {
        try {
            const verification = await axios.post(
                'https://www.google.com/recaptcha/api/siteverify',
                null,
                { params: { secret: TEST_SECRET_KEY, response: token } }
            );
            
            if (verification.data.success) {
                res.json({ 
                    success: true, 
                    message: 'Login successful - Race condition possible!',
                    vulnerability: 'race_condition',
                    timestamp: Date.now()
                });
            } else {
                res.status(400).json({ error: 'Invalid token' });
            }
        } catch (error) {
            res.status(500).json({ error: 'Server error' });
        }
    }, Math.random() * 1000);
});

// 6. API Bypass - Dev mode backdoor
app.post('/api/vuln/6', (req, res) => {
    const { dev_mode } = req.body;
    
    if (dev_mode === 'true') {
        res.json({ 
            success: true, 
            message: 'Login successful - DEV MODE BYPASS!',
            vulnerability: 'dev_mode_backdoor'
        });
    } else {
        res.status(400).json({ error: 'CAPTCHA required' });
    }
});

// 7. Token Prediction - Weak token generation
app.post('/api/vuln/7', async (req, res) => {
    const { 'g-recaptcha-response': token } = req.body;
    
    tokenCounter++;
    const weakToken = `token_${tokenCounter}`;
    
    try {
        const verification = await axios.post(
            'https://www.google.com/recaptcha/api/siteverify',
            null,
            { params: { secret: TEST_SECRET_KEY, response: token } }
        );
        
        if (verification.data.success || token === weakToken) {
            res.json({ 
                success: true, 
                message: 'Login successful - Token can be predicted!',
                vulnerability: 'token_prediction',
                expected_format: 'token_X (where X increments)'
            });
        } else {
            res.status(400).json({ error: 'Invalid token' });
        }
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

// ==================== BONUS: Challenge Mode ====================
app.get('/challenge', (req, res) => {
    const content = `
        <h1>🏆 Challenge Mode</h1>
        
        <div class="card">
            <h2>Level 1: Basic Bypass</h2>
            <p>Bypass the CAPTCHA on /api/vuln/1 without any token</p>
            <div class="response" id="challenge1">Not completed</div>
        </div>
        
        <div class="card">
            <h2>Level 2: Token Reuse</h2>
            <p>Use the same token 3 times on /api/vuln/4</p>
            <div class="response" id="challenge2">Not completed</div>
        </div>
        
        <div class="card">
            <h2>Level 3: Race Condition</h2>
            <p>Send 5 parallel requests with the same token to /api/vuln/5</p>
            <div class="response" id="challenge3">Not completed</div>
        </div>
        
        <div class="card">
            <h2>Level 4: Token Prediction</h2>
            <p>Predict the next token on /api/vuln/7</p>
            <div class="response" id="challenge4">Not completed</div>
        </div>
        
        <div class="card">
            <h2>Level 5: Full Chain</h2>
            <p>Combine multiple vulnerabilities to bypass proper validation</p>
            <div class="response" id="challenge5">Not completed</div>
        </div>
        
        <a href="/" class="btn">← Back</a>
        
        <script>
            // Track challenge completion in session storage
            const challenges = ['challenge1', 'challenge2', 'challenge3', 'challenge4', 'challenge5'];
            challenges.forEach(c => {
                if(sessionStorage.getItem(c)) {
                    document.getElementById(c).innerHTML = '✅ Completed!';
                    document.getElementById(c).style.background = '#065f46';
                }
            });
        </script>
    `;
    
    res.send(getHtmlTemplate(content));
});

// ==================== START SERVER ====================
app.listen(PORT, () => {
    console.log('\n' + '='.repeat(50));
    console.log('🚀 CAPTCHA BYPASS LAB STARTED');
    console.log('='.repeat(50));
    console.log(`📌 Dashboard: http://localhost:${PORT}`);
    console.log(`🎯 Challenge Mode: http://localhost:${PORT}/challenge`);
    console.log('\n📚 Vulnerabilities:');
    console.log('1. No Validation      - POST /api/vuln/1');
    console.log('2. Frontend Only      - POST /api/vuln/2');
    console.log('3. Weak Validation    - POST /api/vuln/3');
    console.log('4. Token Reuse        - POST /api/vuln/4');
    console.log('5. Race Condition     - POST /api/vuln/5');
    console.log('6. API Bypass         - POST /api/vuln/6');
    console.log('7. Token Prediction   - POST /api/vuln/7');
    console.log('='.repeat(50));
    console.log('⚠️  FOR EDUCATIONAL USE ONLY');
    console.log('='.repeat(50));
});