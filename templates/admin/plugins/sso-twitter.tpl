<div class="acp-page-container">
	<!-- IMPORT admin/partials/settings/header.tpl -->

	<div class="row m-0">
		<div id="spy-container" class="col-12 px-0 mb-4" tabindex="0">
			<div class="alert alert-info">
				<ol>
					<li>
						Create a new App via the <a href="https://developer.x.com/" target="_blank">X Developer Portal</a>.
					</li>
					<li>
						In the App's <strong>User authentication settings</strong>, enable OAuth 2.0 and configure:
						App permissions = <code>Read</code>, Type of App = <code>Web App, Automated App or Bot</code>,
						Callback URI = <code>{baseUrl}/auth/twitter/callback</code>, Website URL = <code>{baseUrl}</code>.
					</li>
					<li>
						In the <strong>Keys and tokens</strong> tab, copy the <strong>OAuth 2.0 Client ID</strong> and
						<strong>OAuth 2.0 Client Secret</strong> and paste them into the fields below.
					</li>
					<li>
						Save your changes.
					</li>
				</ol>
			</div>
			<form role="form" class="sso-twitter-settings">
				<div class="mb-3">
					<label for="key">OAuth 2.0 Client ID</label>
					<input type="text" name="key" id="key" title="OAuth 2.0 Client ID" class="form-control" placeholder="OAuth 2.0 Client ID" autocomplete="off">
				</div>
				<div class="mb-3">
					<label for="secret">OAuth 2.0 Client Secret</label>
					<input type="password" name="secret" id="secret" title="OAuth 2.0 Client Secret" class="form-control" placeholder="OAuth 2.0 Client Secret" autocomplete="off">
				</div>
				<div class="form-check">
					<input type="checkbox" class="form-check-input" id="disableRegistration" name="disableRegistration" />
					<label for="disableRegistration" class="form-check-label">
						Disable user registration via SSO
					</label>
				</div>
				<p class="form-text">
					Restricting registration means that only registered users can associate their account with this SSO strategy.
					This restriction is useful if you have users bypassing registration controls by using social media accounts, or
					if you wish to use the NodeBB registration queue.
				</p>
			</form>
		</div>
	</div>
</div>
