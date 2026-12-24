# NodeBB X SSO

NodeBB Plugin that allows users to login/register via their X (formerly Twitter) account.

This is a fork of [julianlam/nodebb-plugin-sso-twitter](https://github.com/julianlam/nodebb-plugin-sso-twitter) (MIT) updated for X's OAuth 2.0 Authorization Code flow with PKCE, as OAuth 1.0a is no longer available to newly created X apps.

## Installation

    npm install nodebb-plugin-sso-x

Or install directly from this repository:

    npm install git+https://github.com/AllinProgram/nodebb-plugin-sso-x.git

Then rebuild and restart NodeBB:

    ./nodebb build
    ./nodebb restart

## Configuration

1. Create an App in the [X Developer Portal](https://developer.x.com/).
2. Under **User authentication settings**, enable OAuth 2.0 with:
   - App permissions: `Read`
   - Type of App: `Web App, Automated App or Bot`
   - Callback URI: `https://your.domain/auth/x/callback`
   - Website URL: `https://your.domain`
3. From **Keys and tokens**, copy the **OAuth 2.0 Client ID** and **OAuth 2.0 Client Secret**.
4. In NodeBB ACP → Plugins → X SSO, paste the Client ID and Client Secret and save.

Login is exposed at `/auth/x` with the callback at `/auth/x/callback`; account association management uses `/deauth/x`.
