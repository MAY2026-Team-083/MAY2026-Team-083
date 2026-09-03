from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page()
    page.on('console', lambda msg: print('[CONSOLE]', msg.type, msg.text))
    page.on('response', lambda res: print('[NET]', res.request.method, res.url, res.status))
    
    page.goto('http://localhost:5173/login')
    page.wait_for_load_state('networkidle')
    print('Initial URL:', page.url)
    
    page.fill('#login-email', 'citizen.test@civicsaathi.gov.in')
    page.fill('#login-password', 'TestPass123!')
    page.locator('button[type="submit"]').click()
    
    page.wait_for_timeout(3000)
    print('After submit URL:', page.url)
    browser.close()
