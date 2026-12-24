'use strict';

define('admin/plugins/sso-x', ['settings'], function (Settings) {
	const ACP = {};

	ACP.init = function () {
		Settings.load('sso-x', $('.sso-x-settings'));

		$('#save').on('click', function () {
			Settings.save('sso-x', $('.sso-x-settings'));
		});
	};

	return ACP;
});
