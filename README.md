# NodeBB X SSO

NodeBB Plugin that allows users to login/register via their X (formerly Twitter) account.

This is a fork of [julianlam/nodebb-plugin-sso-twitter](https://github.com/julianlam/nodebb-plugin-sso-twitter) (MIT) updated for X's OAuth 2.0 Authorization Code flow with PKCE, as OAuth 1.0a is no longer available to newly created X apps.

## Installation

    npm install nodebb-plugin-sso-twitter

Or install directly from this repository:

    npm install git+https://github.com/AllinProgram/nodebb-plugin-sso-twitter.git

Then rebuild and restart NodeBB:

    ./nodebb build
    ./nodebb restart

## Configuration

1. Create an App in the [X Developer Portal](https://developer.x.com/).
2. Under **User authentication settings**, enable OAuth 2.0 with:
   - App permissions: `Read`
   - Type of App: `Web App, Automated App or Bot`
   - Callback URI: `https://your.domain/auth/twitter/callback`
   - Website URL: `https://your.domain`
3. From **Keys and tokens**, copy the **OAuth 2.0 Client ID** and **OAuth 2.0 Client Secret**.
4. In NodeBB ACP → Plugins → X SSO, paste the Client ID and Client Secret and save.

Existing configuration stored under the `sso-twitter` settings key is reused, so upgrading from the upstream plugin keeps the plugin settings page/route intact. Note that the previously stored OAuth 1.0a API Key/Secret will not work and must be replaced with the OAuth 2.0 Client ID/Secret.
