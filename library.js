'use strict';

const querystring = require('querystring');

const X = module.exports;

const passport = nodebb.require('passport');
const { Strategy: OAuth2Strategy } = require('passport-oauth2');

const nconf = nodebb.require('nconf');
const user = nodebb.require('./src/user');
const meta = nodebb.require('./src/meta');
const db = nodebb.require('./src/database');

const constants = Object.freeze({
	name: 'X',
	admin: {
		route: '/plugins/sso-twitter',
		icon: 'fa-brands fa-x-twitter',
	},
});

const endpoints = Object.freeze({
	authorizationURL: 'https://x.com/i/oauth2/authorize',
	tokenURL: 'https://api.x.com/2/oauth2/token',
	userProfileURL: 'https://api.x.com/2/users/me?user.fields=profile_image_url',
	scope: ['tweet.read', 'users.read'],
});

X.init = async function (data) {
	const hostHelpers = nodebb.require('./src/routes/helpers');

	hostHelpers.setupAdminPageRoute(data.router, '/admin/plugins/sso-twitter', (req, res) => {
		res.render('admin/plugins/sso-twitter', {
			title: constants.name,
			baseUrl: nconf.get('url'),
		});
	});

	hostHelpers.setupPageRoute(data.router, '/deauth/twitter', [data.middleware.requireUser], (req, res) => {
		res.render('plugins/sso-twitter/deauth', {
			service: constants.name,
		});
	});

	data.router.post('/deauth/twitter', [data.middleware.requireUser, data.middleware.applyCSRF], async (req, res, next) => {
		try {
			await X.deleteUserData(req.user.uid);
			res.redirect(`${nconf.get('relative_path')}/me/edit`);
		} catch (err) {
			next(err);
		}
	});
};

// X expects confidential clients to authenticate with HTTP Basic auth at the
// token endpoint. passport-oauth2's underlying oauth client would otherwise
// also post client_id/client_secret in the request body, so send only the
// Authorization header, together with the PKCE code_verifier added by
// passport-oauth2.
function useBasicAuthForTokenExchange(strategy) {
	const oauth2 = strategy._oauth2;

	oauth2.getOAuthAccessToken = function (code, params, callback) {
		const body = querystring.stringify({
			...params,
			code,
			grant_type: params.grant_type || 'authorization_code',
		});
		const headers = {
			'Content-Type': 'application/x-www-form-urlencoded',
			Authorization: `Basic ${Buffer.from(`${this._clientId}:${this._clientSecret}`).toString('base64')}`,
		};

		this._request('POST', this._getAccessTokenUrl(), headers, body, null, (err, data, response) => {
			if (err) {
				return callback(err);
			}

			let results;
			try {
				results = JSON.parse(data);
			} catch (e) {
				results = querystring.parse(data);
			}

			if (!results.access_token) {
				const tokenError = new Error('Failed to obtain access token');
				tokenError.statusCode = response && response.statusCode;
				tokenError.data = data;
				return callback(tokenError);
			}

			callback(null, results.access_token, results.refresh_token, results);
		});
	};
}

// X's GET /2/users/me returns { data: { id, username, name, profile_image_url } },
// which does not match the OAuth 2.0 userinfo format passport-oauth2 expects,
// so fetch and normalize the profile here.
function setUserProfile(strategy) {
	strategy.userProfile = function (accessToken, done) {
		this._oauth2._useAuthorizationHeaderForGET = true;
		this._oauth2.get(endpoints.userProfileURL, accessToken, (err, body) => {
			if (err) {
				return done(err);
			}

			let profile;
			try {
				({ data: profile } = JSON.parse(body));
			} catch (e) {
				return done(e);
			}

			if (!profile || !profile.id || !profile.username) {
				return done(new Error('Failed to parse X user profile'));
			}

			done(null, {
				provider: 'twitter',
				id: String(profile.id),
				username: profile.username,
				displayName: profile.name || profile.username,
				photos: profile.profile_image_url ? [{ value: profile.profile_image_url }] : [],
			});
		});
	};
}

X.filterAuthInit = async function (strategies) {
	const { key, secret } = await meta.settings.get('sso-twitter');
	if (key && secret) {
		const strategy = new OAuth2Strategy({
			authorizationURL: endpoints.authorizationURL,
			tokenURL: endpoints.tokenURL,
			clientID: key,
			clientSecret: secret,
			callbackURL: `${nconf.get('url')}/auth/twitter/callback`,
			state: true,
			pkce: true,
			scope: endpoints.scope,
			passReqToCallback: true,
		}, async (req, accessToken, refreshToken, profile, done) => {
			try {
				if (req.hasOwnProperty('user') && req.user.hasOwnProperty('uid') && req.user.uid > 0) {
					// Save X-specific information to the user
					await Promise.all([
						user.setUserField(req.user.uid, 'twid', profile.id),
						db.setObjectField('twid:uid', profile.id, req.user.uid),
					]);
					return done(null, req.user);
				}

				const { queued, uid, message } = await X.login(req, profile.id, profile.username, profile.photos);
				if (queued) {
					return done(null, false, { message });
				}
				done(null, { uid });
			} catch (err) {
				done(err);
			}
		});

		useBasicAuthForTokenExchange(strategy);
		setUserProfile(strategy);
		passport.use('twitter', strategy);

		strategies.push({
			name: 'twitter',
			url: '/auth/twitter',
			callbackURL: '/auth/twitter/callback',
			icon: constants.admin.icon,
			icons: {
				normal: 'fa-brands fa-x-twitter',
				square: 'fa-brands fa-x-twitter-square',
			},
			labels: {
				login: '[[social:sign-in-with-x]]',
				register: '[[social:sign-up-with-x]]',
			},
			color: '#000000',
			scope: endpoints.scope.join(' '),
			// passport-oauth2 manages both OAuth 2.0 state and the PKCE code
			// verifier in the session, so opt out of NodeBB's own state check
			checkState: false,
		});
	}

	return strategies;
};

X.filterAuthList = async function (data) {
	const twitterId = await user.getUserField(data.uid, 'twid');
	if (twitterId) {
		data.associations.push({
			associated: true,
			url: `https://x.com/i/user/${twitterId}`,
			deauthUrl: `${nconf.get('url')}/deauth/twitter`,
			name: constants.name,
			icon: constants.admin.icon,
		});
	} else {
		data.associations.push({
			associated: false,
			url: `${nconf.get('url')}/auth/twitter`,
			name: constants.name,
			icon: constants.admin.icon,
		});
	}

	return data;
};

X.addMenuItem = function (custom_header) {
	custom_header.authentication.push({
		route: constants.admin.route,
		icon: constants.admin.icon,
		name: constants.name,
	});

	return custom_header;
};

X.deleteUserData = async function (data) {
	const twid = await user.getUserField(data.uid, 'twid');
	if (twid) {
		await db.deleteObjectField('twid:uid', twid);
		await db.deleteObjectField(`user:${data.uid}`, 'twid');
	}
};

X.filterUserWhitelistFields = function (data) {
	data.whitelist.push('twid');
	return data;
};

X.login = async function (req, twid, handle, photos) {
	const { disableRegistration } = await meta.settings.get('sso-twitter');

	const uid = await X.getUidByTwitterId(twid);
	if (uid) { // Existing User
		return { uid };
	}

	// Abort user creation if registration via SSO is restricted
	if (disableRegistration === 'on') {
		throw new Error('[[error:sso-registration-disabled, X]]');
	}
	let picture = '';
	// Save their photo, if present
	if (photos && photos.length > 0) {
		// X returns a "_normal" sized avatar; request a larger one
		picture = photos[0].value.replace(/_normal(\.[a-z0-9]+)?$/i, '_400x400$1');
	}

	// create or queue
	return await user.createOrQueue(req, {
		twid: twid,
		username: handle,
		picture: picture,
	});
};

X.addToApprovalQueue = async (hookData) => {
	await saveXSpecificData(hookData.data, hookData.userData);
	return hookData;
};

X.filterUserCreate = async (hookData) => {
	await saveXSpecificData(hookData.user, hookData.data);
	return hookData;
};

async function saveXSpecificData(targetObj, sourceObj) {
	const { twid, picture } = sourceObj;
	if (twid) {
		const uid = await X.getUidByTwitterId(twid);
		if (uid) {
			throw new Error('[[error:sso-account-exists, X]]');
		}
		targetObj.twid = twid;
		if (picture) {
			targetObj.picture = picture;
			targetObj.uploadedpicture = picture;
		}
	}
}

X.actionUserCreate = async (hookData) => {
	const { uid } = hookData.user;
	const twid = await user.getUserField(uid, 'twid');
	if (twid) {
		await db.setObjectField('twid:uid', twid, uid);
	}
};

X.filterUserGetRegistrationQueue = async (hookData) => {
	const { users } = hookData;
	users.forEach((user) => {
		if (user?.twid) {
			user.sso = {
				icon: 'fa-brands fa-x-twitter',
				name: constants.name,
			};
		}
	});
	return hookData;
};

X.getUidByTwitterId = async function (twid) {
	return await db.getObjectField('twid:uid', twid);
};
