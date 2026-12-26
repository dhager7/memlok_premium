/**
 * Created by delmarhager on 2/23/15.
 */

function setupSocial(content, title) {
	if (content.base64Image) {
		renderSocial(content.base64Image);
	} else {
		renderSocialMessage(content.text, title);
	}
}

function sendSocialMedia(base64Image) {
	var fillerText = property.socialFiller;
	if (app.desktop === false) {
		if (app.os === 'mac os x') {
			setupSocial({base64Image: base64Image});
		} else {
			var mailBody = fillerText;
			var options = {
				message: mailBody, // not supported on some apps (Facebook, Instagram)
				subject: property.sharingSubject, // fi. for email
				files: [base64Image], // an array of filenames either locally or remotely
				url: '',
				chooserTitle: '', // Android only, you can override the default share sheet title,
				appPackageName: '' // Android only, you can provide id of the App you want to share with
			};

			var onSuccess = function (result) {
				//console.log("Share completed? " + result.completed); // On Android apps mostly return false even while it's true
				//console.log("Shared to app: " + result.app); // On Android result.app since plugin version 5.4.0 this is no longer empty. On iOS it's empty when sharing is cancelled (result.completed=false)
			};

			var onError = function (msg) {
				//console.log("Sharing failed with message: " + msg);
			};
			//window.plugins.socialsharing.shareWithOptions(options, onSuccess, onError);
            const filename = "memlok_" + Date.now() + ".png";

            window.plugins.socialsharing.share(
                mailBody,
                filename,
                base64Image,
                null,
                function(result) {
                    console.log("Share successful", result);
                },
                function(error) {
                    console.log("Share error", error);
                }
            );
//			window.plugins.socialsharing.share(mailBody, null, base64Image, null);

//			window.plugins.socialsharing.share(mailBody, property.sharingSubject, app.shareVerse.base64Image, null);
		}
	} else {
		setupSocial({base64Image: base64Image});
	}
}

function renderSocialMessage(text, title) {
	var myTitle =  HTMLProperties.HTMLSocialSharing;
	var source = $("#social-sharing-template").html();
	var template = Handlebars.compile(source);
	var bodyText = text;
	var fillerText = property.socialFiller;
	var dataHeader = {};

	var data = _.clone(app.shareVerse);
	var socialHTML = template(data);

	dataHeader.title = myTitle;
	dataHeader.location = '#socialSharingHeader';
	dataHeader.template = '#nav-header-template';
	dataHeader.back = 'back';
	$('#social').empty().html(socialHTML);
	localizeHTML(sendVerseProperties);
	setFontSizeInHTML();
	displayHelps();
	if (app.desktop === true) {
		bodyText =  text  + '%0D%0Awww.memlok.com' + '%0D%0A%0D%0A' +  fillerText;
	} else {
		bodyText += fillerText;
	}

	renderNavHeader(dataHeader);
	iosDeviceFixes();
	closeNav();
	mlShowPage('socialSharing');
	updateAppCSS();
	$('.jsSocialMailTo').unbind().bind ( 'click', function () {
		//		<a id="mail2" class="social-font icomoonFont blue-anchor" href="mailto:someone@example.com?Subject={{reference}}&body={{cardVerse}}%0D%0A{{reference}}%0D%0Awww.memlok.com" target="{{targetPage}}">

		var url='mailto:someone@example.com?Subject=' + generateReference(app.shareVerse) + '&body=' + text;
		var ref = window.open(url, app.inappTarget, 'location=no,toolbar=yes');

	});

	$('.jsSocialTwitter').unbind().bind ( 'click', function () {
		var url='https://twitter.com/intent/tweet?text=' + text;
		var ref = window.open(url, app.inappTarget, 'location=no,toolbar=yes');

	});

	$('.jsSocialFB').unbind().bind ( 'click', function () {
		var url = 'https://www.facebook.com/sharer/sharer.php?u=www.memlok.com%2Fnone&picture=&title=Hi&caption=&quote=&description=' + text;
		var ref = window.open(url, app.inappTarget, 'location=no,toolbar=yes');
	});
	iosDeviceFixes();
	updateAppCSS();

}

function sendSocialMediaMessage(text, title) {
	var myTitle = HTMLProperties.HTMLSocialSharing;
	var source = $("#social-sharing-template").html();
	var template = Handlebars.compile(source);
	var bodyText = text;
	var fillerText = "";
	var dataHeader = {};
	var socialHTML = template();

	dataHeader.title = myTitle;
	dataHeader.location = '#socialSharingHeader';
	dataHeader.template = '#nav-header-template';
	dataHeader.back = 'back';
	$('#social').empty().html(socialHTML);
	localizeHTML(sendVerseProperties);
	setFontSizeInHTML();
	displayHelps();
	if (app.desktop === true) {
		bodyText =  text  + '%0D%0Awww.memlok.com' + '%0D%0A%0D%0A' +  fillerText;
	} else {
		bodyText += fillerText;
	}

	renderNavHeader(dataHeader);
	iosDeviceFixes();
	closeNav();
	mlShowPage('socialSharing');
	updateAppCSS();
	$('.jsSocialMailTo').unbind().bind ( 'click', function () {
		//		<a id="mail2" class="social-font icomoonFont blue-anchor" href="mailto:someone@example.com?Subject={{reference}}&body={{cardVerse}}%0D%0A{{reference}}%0D%0Awww.memlok.com" target="{{targetPage}}">

		var url='mailto:someone@example.com?Subject=' + title + '&body=' + text;
		var ref = window.open(url, app.inappTarget, 'location=no,toolbar=yes');

	});

	$('.jsSocialTwitter').unbind().bind ( 'click', function () {
		var url='https://twitter.com/intent/tweet?text=' + text;
		var ref = window.open(url, app.inappTarget, 'location=no,toolbar=yes');

	});

	$('.jsSocialFB').unbind().bind ( 'click', function () {
		var url = 'https://www.facebook.com/sharer/sharer.php?u=www.memlok.com%2Fnone&picture=&title=Hi&caption=&quote=&description=' + text;
		var ref = window.open(url, app.inappTarget, 'location=no,toolbar=yes');
	});
	iosDeviceFixes();
	updateAppCSS();

}

function renderSocial(base64Image) {

	var source = $("#social-sharing-template").html();
	var template = Handlebars.compile(source);
	var bodyText = app.shareVerse.scripture;
	var fillerText = property.socialFiller;

	var data = _.clone(app.shareVerse);
	app.shareVerse.versesImage = base64Image;
	data.verseImage = base64Image;
	var socialHTML = template(data);
	$('#social').empty().html(socialHTML);
	localizeHTML(sendVerseProperties);
	setFontSizeInHTML();
	displayHelps();
	if (app.desktop === true) {
		bodyText =  app.shareVerse.scripture + '%0D%0A'+ generateReference(app.shareVerse)  + '%0D%0Awww.memlok.com' + '%0D%0A%0D%0A' +  fillerText;
	} else {
		bodyText += fillerText;
	}
	closeNav();
	mlShowPage('socialSharing');
	updateAppCSS();
	$('.jsSocialMailTo').unbind().bind ( 'click', function () {
		//		<a id="mail2" class="social-font icomoonFont blue-anchor" href="mailto:someone@example.com?Subject={{reference}}&body={{cardVerse}}%0D%0A{{reference}}%0D%0Awww.memlok.com" target="{{targetPage}}">

		var url='mailto:someone@example.com?Subject=' + generateReference(app.shareVerse) + '&body=' + bodyText;
		var ref = window.open(url, app.inappTarget, 'location=no,toolbar=yes');

	});

	$('.jsSocialTwitter').unbind().bind ( 'click', function () {
		var url='https://twitter.com/intent/tweet?text=' + app.shareVerse.scripture + generateReference(app.shareVerse);
		var ref = window.open(url, app.inappTarget, 'location=no,toolbar=yes');

	});

	$('.jsSocialFB').unbind().bind ( 'click', function () {
		var url = 'https://www.facebook.com/sharer/sharer.php?u=www.memlok.com%2Fnone&picture=&title=' + encodeURIComponent(generateReference(app.shareVerse)) + '&caption=&quote=&description=' + encodeURIComponent(app.shareVerse.scripture);
		var ref = window.open(url, app.inappTarget, 'location=no,toolbar=yes');
	});


}

function renderVideoLinks (links) {

	var source = $("#memLokVideo-template").html();
	var template = Handlebars.compile(source);
	var data = {};
	data.links = links;
	var videoHTML = template(data);
//	$('#memLokVideos').empty().html(videoHTML);
	$('#memLokVideosList').empty().html(videoHTML);
	setFontSizeInHTML();
	updateAppCSS();
}

function shareWithFriendsColor(inStartColor) {
	var startColor = inStartColor || 'lightblue';
	if (!app.shareVerse) {
		app.shareVerse = _.clone(app.verse);
	}
	memlokServer.getShareCard(app.shareVerse, startColor,
		function (base64Image) {
			var source = $("#send-verse-content-template").html();
			var template = Handlebars.compile(source);
			var colors = [
				{color: '#FF8888', label: 'HTMLShareRed'},
				{color: 'lightblue', label: 'HTMLShareBlue'},
				{color: 'lightgreen', label: 'HTMLShareGreen'},
				{color: 'gold', label: 'HTMLShareGold'}
			];
			colors.forEach(function (item) {
				item.selected = item.color === startColor ? 'true' : 'false';
			});
			$('#template-send-verse-content').empty().html(template({colors: colors}));

			app.shareVerse.base64Image = base64Image;
			setupSendPage(base64Image);
			var data = {};
			data.title = 'SHARE';
			data.back = 'back';
			data.template = '#nav-header-template';
			data.location = '#sendUserVerse-header';
			mlShowPage('sendUserVerse');
			renderNavHeader(data);
		});
}

