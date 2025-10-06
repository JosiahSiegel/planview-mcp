#!/usr/bin/env node

/**
 * Okta Passwordless SSO Login Automation for Planview
 *
 * This script automates the Okta passwordless login flow (Okta Verify only)
 * to Planview and extracts session cookies.
 *
 * Usage:
 *   OKTA_USERNAME=your@email.com PLANVIEW_BASE_URL=https://company.pvcloud.com/planview npm run okta-login
 *
 * Environment Variables (pass via command line):
 *   OKTA_USERNAME - Your Okta username/email (required)
 *   PLANVIEW_BASE_URL - Your Planview URL (required)
 *   HEADLESS - Set to 'true' to run browser in headless mode (optional, default: visible)
 */

import { chromium } from 'playwright';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuration from environment variables
const OKTA_USERNAME = process.env.OKTA_USERNAME;
const PLANVIEW_URL = process.env.PLANVIEW_BASE_URL;
const HEADLESS = process.env.HEADLESS === 'true'; // Default to visible unless explicitly set to 'true'

async function login() {
  console.log('🚀 Starting Okta Passwordless Login (Okta Verify)...\n');

  // Validate required environment variables
  if (!OKTA_USERNAME) {
    console.error('❌ Error: OKTA_USERNAME environment variable is required');
    console.error('\nUsage:');
    console.error('  OKTA_USERNAME=your@email.com PLANVIEW_BASE_URL=https://company.pvcloud.com/planview npm run okta-login');
    console.error('\nOptional:');
    console.error('  HEADLESS=true - Run browser in headless mode (default: visible)');
    process.exit(1);
  }

  if (!PLANVIEW_URL) {
    console.error('❌ Error: PLANVIEW_BASE_URL environment variable is required');
    console.error('\nUsage:');
    console.error('  OKTA_USERNAME=your@email.com PLANVIEW_BASE_URL=https://company.pvcloud.com/planview npm run okta-login');
    process.exit(1);
  }

  console.log('🔐 Passwordless Mode: Okta Verify only');
  console.log(`👤 Username: ${OKTA_USERNAME}\n`);

  let browser;
  try {
    // Launch browser
    console.log(`📱 Launching browser (headless: ${HEADLESS})...`);
    browser = await chromium.launch({
      headless: HEADLESS,
      slowMo: 100 // Slow down for visibility
    });

    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    });

    const page = await context.newPage();

    // Navigate to Planview
    console.log(`🌐 Navigating to ${PLANVIEW_URL}...`);
    await page.goto(PLANVIEW_URL, { waitUntil: 'networkidle' });

    // Wait for SSO redirect (could be Okta or Planview SSO)
    console.log('⏳ Waiting for SSO login page...');
    await page.waitForURL(/.*(?:okta|id\.planview).*/, { timeout: 10000 }).catch(() => {
      console.log('   Note: May not redirect to SSO if already logged in');
    });

    // Wait for all navigations to complete
    await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {
      console.log('   Note: Network not idle, continuing...');
    });

    // Check if we're already logged in or on Okta push notification page
    let currentUrl = page.url();
    console.log(`📍 Current URL: ${currentUrl}`);

    // Debug: Check page content
    const pageText = await page.textContent('body').catch(() => '');
    const hasMFASelection = pageText.toLowerCase().includes('verify') && pageText.toLowerCase().includes('security') && pageText.toLowerCase().includes('select');
    const hasPushSent = pageText.toLowerCase().includes('push notification sent') || (pageText.toLowerCase().includes('tap') && pageText.toLowerCase().includes('okta verify'));
    console.log(`🔍 Debug - MFA selection: ${hasMFASelection}, Push sent: ${hasPushSent}`);

    // Check if already on Planview
    if (currentUrl.includes('pvcloud.com/planview') && !currentUrl.includes('okta') && !currentUrl.includes('id.planview')) {
      console.log('✅ Already logged in to Planview!');
    }
    // Check if on Okta Verify push notification page (after push sent)
    else if (hasPushSent) {
      console.log('\n⚠️  Okta Verify push notification sent!');
      console.log('   📱 Please approve the push notification on your mobile device');
      console.log('   Or tap the number shown on this page in your Okta Verify app');
      console.log('   Waiting up to 120 seconds...\n');

      await page.waitForURL(/.*pvcloud\.com\/planview.*/, { timeout: 120000 }).catch(() => {
        throw new Error('MFA verification timeout. Please try again.');
      });

      console.log('✅ Successfully logged in to Planview!');
    }
    // Check if on MFA selection page
    else if (hasMFASelection) {
      console.log('📱 MFA method selection page detected');
      console.log('🔐 Selecting Okta Verify push notification...');

      // Click on Okta Verify option (first Select button)
      const oktaVerifyButton = page.locator('text=/Get a push notification/i').locator('..').locator('button:has-text("Select"), input[value="Select"]').first();
      await oktaVerifyButton.click();

      // Wait for push notification page
      await page.waitForTimeout(3000);

      console.log('\n⚠️  Okta Verify push notification sent!');
      console.log('   📱 Please approve the push notification on your mobile device');
      console.log('   Or tap the number shown on this page in your Okta Verify app');
      console.log('   Waiting up to 120 seconds...\n');

      await page.waitForURL(/.*pvcloud\.com\/planview.*/, { timeout: 120000 }).catch(() => {
        throw new Error('MFA verification timeout. Please try again.');
      });

      console.log('✅ Successfully logged in to Planview!');
    } else {
      // Need to enter username
      console.log('🔐 Entering username...');

      // Wait for username field
      await page.waitForSelector('input[name="username"], input[type="email"], input[name="loginfmt"], #okta-signin-username, #i0116', { timeout: 15000 });

      // Fill username
      const usernameField = await page.locator('input[name="username"], input[type="email"], input[name="loginfmt"], #okta-signin-username, #i0116').first();
      await usernameField.fill(OKTA_USERNAME);

      // Click Next/Continue/Submit
      console.log('🔑 Proceeding to authentication...');
      await page.click('input[type="submit"], button[type="submit"], button:has-text("Next"), button:has-text("Continue"), button:has-text("Sign in"), #okta-signin-submit, #idSIButton9');

      // Wait for redirect or MFA page
      console.log('⏳ Waiting for authentication...');
      await page.waitForTimeout(3000);

      // Check if we need to select Okta Verify
      const factorListExists = await page.locator('[data-se="factor-list"], .auth-factor, [role="list"]').count() > 0;

      if (factorListExists) {
        console.log('📱 Selecting Okta Verify...');
        const verifyOption = await page.locator('text=/Okta Verify/i').count();

        if (verifyOption > 0) {
          await page.locator('text=/Okta Verify/i').first().click();
          await page.waitForTimeout(2000);
        }
      }

      // Check if on push notification page now
      const nowOnPushPage = await page.locator('text=/Push notification sent/i, text=/tap.*in Okta Verify/i').count() > 0;

      if (nowOnPushPage) {
        console.log('\n⚠️  Okta Verify push notification sent!');
        console.log('   📱 Please approve the push notification on your mobile device');
        console.log('   Or tap the number shown on this page in your Okta Verify app');
        console.log('   Waiting up to 120 seconds...\n');

        await page.waitForURL(/.*pvcloud\.com\/planview.*/, { timeout: 120000 }).catch(() => {
          throw new Error('MFA verification timeout. Please try again.');
        });
      } else {
        // Wait for Planview
        await page.waitForURL(/.*pvcloud\.com\/planview.*/, { timeout: 30000 });
      }

      console.log('✅ Successfully logged in to Planview!');
    }

    // Wait a moment for cookies to be set
    await page.waitForTimeout(2000);

    // Extract cookies
    console.log('\n🍪 Extracting session cookies...');
    const cookies = await context.cookies();

    // Filter for Planview cookies
    const planviewCookies = cookies.filter(c =>
      c.domain.includes('pvcloud.com') || c.domain.includes('planview')
    );

    if (planviewCookies.length === 0) {
      throw new Error('No Planview cookies found. Login may have failed.');
    }

    // Format cookies for .env file
    const cookieString = planviewCookies
      .map(c => `${c.name}=${c.value}`)
      .join('; ');

    console.log(`   Found ${planviewCookies.length} Planview cookies`);
    console.log('\n📋 Cookie string for .env file:');
    console.log('━'.repeat(80));
    console.log(cookieString);
    console.log('━'.repeat(80));

    // Save to file
    const outputPath = path.join(__dirname, '..', 'planview-cookies.txt');
    await fs.writeFile(outputPath, cookieString, 'utf-8');
    console.log(`\n💾 Cookies saved to: ${outputPath}`);

    // Save storage state for Playwright persistence
    const storageStatePath = path.join(__dirname, '..', 'planview-auth.json');
    await context.storageState({ path: storageStatePath });
    console.log(`💾 Storage state saved to: ${storageStatePath}`);

    // Generate .env snippet
    const envSnippet = `
# Planview Passwordless Authentication (generated by okta-login.js)
PLANVIEW_BASE_URL=${PLANVIEW_URL}
PLANVIEW_STORAGE_STATE=planview-auth.json
OKTA_USERNAME=${OKTA_USERNAME}
`;

    const envPath = path.join(__dirname, '..', '.env.generated');
    await fs.writeFile(envPath, envSnippet.trim(), 'utf-8');
    console.log(`💾 .env snippet saved to: ${envPath}`);

    console.log('\n✅ Success! Authentication complete!');
    console.log('   Session saved to: planview-auth.json');
    console.log('   Configure your .mcp.json to use this server\n');

    // Keep browser open briefly if not headless
    if (!HEADLESS) {
      console.log('Browser will close in 5 seconds...');
      await page.waitForTimeout(5000);
    }

  } catch (error) {
    console.error('\n❌ Error during login:', error.message);
    console.error('\nTroubleshooting:');
    console.error('  - Verify OKTA_USERNAME is correct');
    console.error('  - Ensure Okta Verify is enabled for your account');
    console.error('  - Check if PLANVIEW_URL is correct');
    console.error('  - Ensure you have Okta Verify app installed on your device');
    console.error('  - Browser runs in visible mode by default - complete MFA manually\n');
    process.exit(1);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

// Run
login().catch(console.error);
